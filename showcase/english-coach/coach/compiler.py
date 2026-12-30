"""Shared multi-chunk 1:1 interactive compiler and single-worker background PrecompileManager."""
from __future__ import annotations

import base64
import collections
import os
import threading
import time
from typing import Any, Callable

from coach import ai, interactive
from coach.learner import LearnerStore
from coach.library import Library


def _chat_json(
    client: ai.AIClient,
    messages: list[dict[str, Any]],
    model: str,
    cleaner: Callable[[Any], dict[str, Any]],
    max_tokens: int = 4096,
) -> tuple[dict[str, Any], dict[str, Any]]:
    last: Exception | None = None
    msgs = list(messages)
    for _ in range(2):
        raw, stats = client.chat(msgs, model=model, json_schema="json", max_tokens=max_tokens)
        try:
            return cleaner(ai.extract_json(raw)), stats
        except (ValueError, TypeError, AttributeError) as e:
            last = e
            msgs = msgs + [
                {"role": "assistant", "content": raw[:3000]},
                {
                    "role": "user",
                    "content": "That was not valid JSON with the required keys. Return only the corrected JSON object.",
                },
            ]
    raise ai.AIUnavailable(f"Model trả về dữ liệu không hợp lệ ({last}). Thử lại hoặc đổi model.")


def compile_unit_full(
    lib: Library,
    store: LearnerStore,
    ai_cfg: dict[str, Any],
    unit_id: str,
    *,
    refresh: bool = False,
    offline_only: bool = False,
    lang: str | None = None,
    profile: dict[str, Any] | None = None,
    on_chunk: Callable[[int, int], None] | None = None,
) -> dict[str, Any]:
    """Compile any unit (1..12+ pages) into one merged 1:1 interactive lesson and cache it."""
    u = lib.unit(unit_id)
    if not u:
        raise KeyError(f"Không tìm thấy bài học: {unit_id}")
    book = lib.books.get(u["book_id"]) or {}
    prof = dict(profile) if profile is not None else store.profile()
    explain_lang = lang or prof.get("explain_lang") or "vi"
    pref_accent = prof.get("preferred_accent") or "all"
    key = f"interactive:{u['id']}:{explain_lang}"
    audio_map = lib.map_section_audio(u)
    cached = store.cache_get(key)

    if cached and not refresh and isinstance(cached.get("content"), dict):
        lesson = interactive.attach_audio_to_lesson(dict(cached["content"]), audio_map, preferred_accent=pref_accent)
        return {"interactive": lesson, "model": cached["model"], "cached": True, "offline": False}

    pair = lib.pair_unit(u)
    ans = lib.answer_text(u, 4000, pair_unit=pair)
    if offline_only:
        full_ocr = lib.unit_text(u, 14000)
        lesson = interactive.offline_compile_unit(u, full_ocr, ans, audio_map, prof, book=book)
        return {
            "interactive": lesson,
            "model": "offline-book",
            "cached": False,
            "offline": True,
            "offline_fallback": True,
        }

    chunks = interactive.page_chunks(int(u["start_page"]), int(u["end_page"]), interactive.CHUNK_PAGES)
    model = str(ai_cfg.get("model_content") or ai_cfg.get("model_chat") or "gemma4:31b-cloud")
    client = ai.AIClient(ai.AIConfig.from_dict(ai_cfg))
    chunk_lessons: list[dict[str, Any]] = []
    seen_sections: list[str] = []
    total_stats: dict[str, Any] = {"chunks": len(chunks), "seconds": 0.0}
    partial_error: str | None = None

    for idx, (p_start, p_end) in enumerate(chunks, start=1):
        if on_chunk:
            on_chunk(idx, len(chunks))
        slice_ocr = lib.pages_text(u["book_id"], p_start, p_end, max_chars=5500)
        imgs_b64: list[str] = []
        for pno in range(p_start, p_end + 1):
            try:
                imgs_b64.append(base64.b64encode(lib.page_image(u["book_id"], pno, 720)).decode("ascii"))
            except (KeyError, FileNotFoundError):
                break
        msgs = interactive.compile_messages(
            u,
            imgs_b64,
            slice_ocr,
            ans,
            sorted(audio_map["by_section"]),
            prof,
            book=book,
            chunk_idx=idx,
            chunk_total=len(chunks),
            page_range=(p_start, p_end),
            seen_sections=seen_sections,
        )
        try:
            ch_lesson, stats = _chat_json(
                client,
                msgs,
                model,
                lambda d: interactive.clean_interactive_lesson(d, u, audio_map, preferred_accent=pref_accent),
                max_tokens=4096,
            )
            chunk_lessons.append(ch_lesson)
            total_stats["seconds"] = round(total_stats["seconds"] + float(stats.get("seconds") or 0.0), 2)
            for c in ch_lesson.get("concepts") or []:
                s = str(c.get("section") or "").strip()
                if s and s not in seen_sections:
                    seen_sections.append(s)
            for ex in ch_lesson.get("exercises") or []:
                s = str(ex.get("section") or "").strip()
                if s and s not in seen_sections:
                    seen_sections.append(s)
        except ai.AIUnavailable as e:
            if not chunk_lessons:
                if cached and isinstance(cached.get("content"), dict):
                    lesson = interactive.attach_audio_to_lesson(dict(cached["content"]), audio_map, preferred_accent=pref_accent)
                    return {"interactive": lesson, "model": cached["model"], "cached": True, "offline": True}
                full_ocr = lib.unit_text(u, 14000)
                lesson = interactive.offline_compile_unit(u, full_ocr, ans, audio_map, prof, book=book)
                return {
                    "interactive": lesson,
                    "model": "offline-book",
                    "cached": False,
                    "offline": True,
                    "offline_fallback": True,
                    "error": str(e),
                }
            partial_error = str(e)
            break

    merged = interactive.merge_compiled_chunks(chunk_lessons, u, audio_map, book=book, preferred_accent=pref_accent)
    if partial_error:
        merged["meta"]["partial"] = True
        merged["meta"]["chunks_expected"] = len(chunks)
        return {
            "interactive": merged,
            "model": model,
            "cached": False,
            "offline": False,
            "partial": True,
            "error": partial_error,
            "stats": total_stats,
        }

    store.cache_put(key, "interactive", u["id"], model, merged)
    return {
        "interactive": merged,
        "model": model,
        "cached": False,
        "offline": False,
        "stats": total_stats,
    }


class PrecompileManager:
    """Single serial background worker for precompiling interactive lessons without overloading Ollama."""

    def __init__(
        self,
        lib: Library,
        store: LearnerStore,
        ai_cfg_fn: Callable[[], dict[str, Any]],
        profile_fn: Callable[[], dict[str, Any]],
    ):
        self.lib = lib
        self.store = store
        self.ai_cfg_fn = ai_cfg_fn
        self.profile_fn = profile_fn
        self._cond = threading.Condition()
        self._queue: collections.deque[dict[str, Any]] = collections.deque()
        self._queued_ids: set[str] = set()
        self._worker: threading.Thread | None = None
        self._stop_flag = False
        self._state: dict[str, Any] = {
            "running": False,
            "source": "idle",
            "total": 0,
            "done": 0,
            "cached_skipped": 0,
            "failed": 0,
            "current_unit_id": None,
            "current_title": "",
            "current_chunk": 0,
            "current_chunks_total": 0,
            "last_error": "",
        }

    def _ensure_worker(self) -> None:
        if self._worker is None or not self._worker.is_alive():
            self._worker = threading.Thread(target=self._run, name="precompile-worker", daemon=True)
            self._worker.start()

    def _current_lang(self) -> str:
        return str((self.profile_fn() or {}).get("explain_lang") or "vi")

    def enqueue(
        self,
        unit_ids: list[str],
        *,
        refresh: bool = False,
        offline_only: bool = False,
        source: str = "manual",
        reset_progress: bool = False,
    ) -> int:
        if not unit_ids:
            return 0
        lang = self._current_lang()
        cached = set() if refresh else self.store.cached_unit_ids("interactive", lang)
        added = 0
        skipped = 0
        with self._cond:
            self._stop_flag = False
            if reset_progress or (not self._state["running"] and not self._queue):
                self._state.update({
                    "source": source,
                    "total": 0,
                    "done": 0,
                    "cached_skipped": 0,
                    "failed": 0,
                    "last_error": "",
                })
            elif source == "manual":
                self._state["source"] = "manual"

            valid_jobs: list[dict[str, Any]] = []
            for uid in dict.fromkeys(unit_ids):
                if not uid or not self.lib.unit(uid):
                    continue
                if uid in cached and not refresh:
                    skipped += 1
                    continue
                if uid in self._queued_ids or uid == self._state["current_unit_id"]:
                    continue
                valid_jobs.append({"unit_id": uid, "refresh": refresh, "offline_only": offline_only, "source": source})
                self._queued_ids.add(uid)
            if source == "manual":
                for job in reversed(valid_jobs):
                    self._queue.appendleft(job)
            else:
                self._queue.extend(valid_jobs)
            added = len(valid_jobs)
            self._state["cached_skipped"] += skipped
            self._state["total"] += added
            if self._queue:
                self._state["running"] = True
                self._ensure_worker()
                self._cond.notify()
        return added

    def auto_enqueue(self, unit_ids: list[str]) -> int:
        if os.environ.get("PRECOMPILE_AUTO") == "0":
            return 0
        return self.enqueue(unit_ids, refresh=False, offline_only=False, source="auto", reset_progress=False)

    def stop(self) -> None:
        with self._cond:
            self._stop_flag = True
            self._queue.clear()
            self._queued_ids.clear()
            self._state["running"] = False
            self._state["current_unit_id"] = None
            self._state["current_title"] = ""
            self._state["current_chunk"] = 0
            self._state["current_chunks_total"] = 0
            self._cond.notify()

    def status(self, roadmap_ids: list[str] | None = None) -> dict[str, Any]:
        lang = self._current_lang()
        cached_ids = self.store.cached_unit_ids("interactive", lang)
        units_total = sum(len(items) for items in self.lib.units_by_book().values())
        rm_ids = list(roadmap_ids or [])
        rm_cached = sum(1 for uid in rm_ids if uid in cached_ids)
        with self._cond:
            return {
                **self._state,
                "queue_len": len(self._queue),
                "cached_total": len(cached_ids),
                "units_total": units_total,
                "roadmap_cached": rm_cached,
                "roadmap_total": len(rm_ids),
            }

    def _run(self) -> None:
        while True:
            with self._cond:
                while not self._queue and not self._stop_flag:
                    self._state["running"] = False
                    self._state["current_unit_id"] = None
                    self._state["current_title"] = ""
                    self._state["current_chunk"] = 0
                    self._state["current_chunks_total"] = 0
                    self._cond.wait(timeout=30.0)
                    if not self._queue:
                        return
                if self._stop_flag or not self._queue:
                    self._state["running"] = False
                    return
                job = self._queue.popleft()
                uid = job["unit_id"]
                self._queued_ids.discard(uid)
                u = self.lib.unit(uid)
                self._state["running"] = True
                self._state["current_unit_id"] = uid
                self._state["current_title"] = (u or {}).get("title") or uid
                self._state["current_chunk"] = 1
                self._state["current_chunks_total"] = len(
                    interactive.page_chunks(int((u or {}).get("start_page") or 1), int((u or {}).get("end_page") or 1))
                )

            def _on_chunk(ci: int, ct: int) -> None:
                with self._cond:
                    self._state["current_chunk"] = ci
                    self._state["current_chunks_total"] = ct

            try:
                res = compile_unit_full(
                    self.lib,
                    self.store,
                    self.ai_cfg_fn(),
                    uid,
                    refresh=job["refresh"],
                    offline_only=job["offline_only"],
                    profile=self.profile_fn(),
                    on_chunk=_on_chunk,
                )
                with self._cond:
                    if job["offline_only"] and res.get("offline"):
                        self._state["done"] += 1
                    elif res.get("cached") and not res.get("offline"):
                        self._state["cached_skipped"] += 1
                    elif res.get("offline") or res.get("partial"):
                        self._state["failed"] += 1
                        self._state["last_error"] = str(res.get("error") or "offline_fallback")
                    else:
                        self._state["done"] += 1
            except Exception as e:  # noqa: BLE001 — keep worker alive on single bad unit
                with self._cond:
                    self._state["failed"] += 1
                    self._state["last_error"] = str(e)[:200]
            finally:
                with self._cond:
                    self._state["current_unit_id"] = None
                    self._state["current_title"] = ""
                    self._state["current_chunk"] = 0
                    self._state["current_chunks_total"] = 0
                    if not self._queue:
                        self._state["running"] = False
            if not job["offline_only"]:
                time.sleep(0.15)
