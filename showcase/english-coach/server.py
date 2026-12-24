#!/usr/bin/env python3
"""English Coach — local learning server.

Run:   python3 server.py            -> http://127.0.0.1:8765
Env:   PORT=8765  BOOKS_DIR=..  OLLAMA_HOST=http://127.0.0.1:11434

Loopback only. Pure stdlib + PyMuPDF. AI is optional: every AI route falls
back to cached content or returns 503 with a friendly message.
"""
from __future__ import annotations

import json
import mimetypes
import os
import random
import re
import shutil
import sqlite3
import sys
import time
import traceback
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

APP = Path(__file__).resolve().parent
sys.path.insert(0, str(APP))

from coach import ai, offline  # noqa: E402
from coach.learner import GOALS, LEVELS, LearnerStore, build_roadmap, plan_today, rank, skill_to_query, today  # noqa: E402
from coach.library import Library, resolve_books_dir  # noqa: E402

HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8765"))
BOOKS_DIR = resolve_books_dir(APP)
DATA = APP / "data"
WEB = APP / "web"
ALLOWED_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
ALLOWED_ORIGINS = {f"http://{h}" for h in ALLOWED_HOSTS}
MAX_BODY = 50 * 1024 * 1024

DEFAULT_AI = {
    "provider": "ollama",
    "base_url": os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434"),
    "model_chat": "gemma4:31b-cloud",
    "model_content": "gemma4:31b-cloud",
    "api_key": "",
    "temperature": 0.4,
}
FOCUS = {"grammar", "vocab", "speaking", "writing", "listening"}
TRACK_LABEL = {"core": "Giáo trình chính", "grammar": "Ngữ pháp", "vocabulary": "Từ vựng", "idioms": "Thành ngữ & cụm động từ",
               "business": "Tiếng Anh công việc", "junior": "Thiếu nhi", "guide": "Tài liệu giáo viên"}

if not (DATA / "library.db").exists():
    sys.exit("Thiếu data/library.db — chạy trước: python3 tools/build_library.py")

lib = Library(DATA / "library.db", BOOKS_DIR, DATA / "cache")
store = LearnerStore(Path(os.environ.get("COACH_LEARNER_DB", DATA / "learner.db")))


class HTTPError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


# ----------------------------------------------------------------- helpers
def ai_settings() -> dict:
    return {**DEFAULT_AI, **(store.get("ai_config", {}) or {})}


def ai_client() -> ai.AIClient:
    return ai.AIClient(ai.AIConfig.from_dict(ai_settings()))


def masked_ai() -> dict:
    cfg = ai_settings()
    key = cfg.get("api_key") or ""
    cfg["api_key"] = (key[:3] + "…" + key[-3:]) if len(key) > 8 else ("•••" if key else "")
    return cfg


def profile_for_ai() -> dict:
    p = store.profile()
    weak = store.weak_skills()
    if weak:
        p["weak_areas"] = ", ".join(w["skill"] for w in weak)
    return p


def ai_json(messages: list[dict], schema: dict, model: str, cleaner, max_tokens: int = 3000):
    client = ai_client()
    last: Exception | None = None
    for _ in range(2):
        raw, stats = client.chat(messages, model=model, json_schema=schema, max_tokens=max_tokens)
        try:
            return cleaner(ai.extract_json(raw)), stats
        except (ValueError, TypeError, AttributeError) as e:
            last = e
            messages = messages + [{"role": "assistant", "content": raw[:3000]},
                                   {"role": "user", "content": "That was not valid JSON with the required keys. "
                                                               "Return only the corrected JSON object."}]
    raise ai.AIUnavailable(f"Model trả về dữ liệu không hợp lệ ({last}). Thử lại hoặc đổi model.")


def unit_or_404(unit_id: str) -> dict:
    u = lib.unit(unit_id)
    if not u:
        raise HTTPError(404, "Không tìm thấy bài học")
    return u


def gap_units(skill: str, limit: int = 1) -> list[dict]:
    q = skill_to_query(skill)
    vocab_books = ["vocab", "dict", "idioms", "phrasal"]
    if skill.startswith("vocab"):
        ids = lib.match_titles(q, vocab_books, limit)
    else:
        ids = lib.match_titles(q, ["gram"], limit) or lib.match_titles(q, vocab_books, limit)
    return [lib.unit_brief(uid) for uid in ids]


def roadmap_steps(limit: int = 40) -> list[dict]:
    profile = store.profile()
    if not profile.get("level"):
        return []
    return build_roadmap(profile, lib.units_by_book(), store.mastery_map(), lib.grammar_links(), limit=limit)


# ------------------------------------------------------------------ routes
ROUTES: list[tuple[str, re.Pattern, object]] = []


def route(method: str, pattern: str):
    def deco(fn):
        ROUTES.append((method, re.compile(f"^{pattern}$"), fn))
        return fn
    return deco


@route("GET", r"/api/health")
def r_health(h, m, body):
    return {"ok": True, "time": time.time(), **lib.books_status(), **lib.audio_status()}


@route("GET", r"/api/bootstrap")
def r_bootstrap(h, m, body):
    mastery = store.mastery_map()
    books = []
    for b in lib.books.values():
        units = lib.units_by_book().get(b["id"], [])
        done = sum(1 for u in units if rank(mastery.get(u["id"])) >= rank("proficient"))
        books.append({k: b[k] for k in ("id", "title", "title_vi", "track", "cefr", "kind", "page_count")} |
                     {"units": len(units), "done": done, "track_label": TRACK_LABEL.get(b["track"], b["track"])})
    profile = store.profile()
    return {"profile": profile, "onboarded": bool(profile.get("level")), "ai": masked_ai(), "books": books,
            "levels": {k: v["label"] for k, v in LEVELS.items()}, "goals": GOALS,
            "due": store.count_due(), "minutes_today": store.minutes_today(),
            **lib.books_status(), **lib.audio_status()}


@route("GET", r"/api/books/(?P<bid>[\w-]+)")
def r_book(h, m, body):
    bid = m["bid"]
    if bid not in lib.books:
        raise HTTPError(404, "Không có sách này")
    mastery = store.mastery_map()
    units = [u | {"state": mastery.get(u["id"], "not_started")} for u in lib.units(bid)]
    return {"book": lib.books[bid], "units": units}


@route("GET", r"/api/units/(?P<uid>[\w-]+)")
def r_unit(h, m, body):
    u = unit_or_404(m["uid"])
    book = lib.books[u["book_id"]]
    prev_id, next_id = lib.neighbors(u)
    pair = lib.pair_unit(u)
    if book["kind"] == "practice":
        answers = ({"book_id": u["book_id"], "start": u["answer_start"], "end": u["answer_end"]}
                   if u.get("answer_start") else
                   ({"book_id": u["book_id"], "start": book["answers_start"], "end": book["answers_end"], "section": True}
                    if book.get("answers_start") else None))
    elif pair and pair.get("answer_start"):
        answers = {"book_id": pair["book_id"], "start": pair["answer_start"], "end": pair["answer_end"]}
    elif u.get("answer_start"):
        answers = {"book_id": u["book_id"], "start": u["answer_start"], "end": u["answer_end"]}
    else:
        answers = None
    grammar = []
    if u.get("new_language") and u["book_id"] not in ("gram", "gramp"):
        grammar = [lib.unit_brief(uid) for uid in lib.match_titles(u["new_language"], ["gram"], limit=2)]
    lang = store.profile().get("explain_lang", "vi")
    brief = store.cache_get(f"lesson:{u['id']}:{lang}")
    mastery = store.mastery_map()
    return {"unit": u, "book": book, "state": mastery.get(u["id"], "not_started"), "pair": pair,
            "answers": answers, "grammar": grammar, "prev": prev_id, "next": next_id,
            "brief": brief["content"] if brief else None, "brief_model": brief["model"] if brief else None,
            "quiz_cached": len(store.cache_like(f"quiz:{u['id']}:")),
            "audio_url": "https://www.dkefe.com/en/audio/" if book["track"] != "guide" else None,
            "audio": lib.unit_audio_tracks(u)}


@route("POST", r"/api/units/(?P<uid>[\w-]+)/open")
def r_open(h, m, body):
    unit_or_404(m["uid"])
    store.mark_opened(m["uid"])
    return {"ok": True}


@route("GET", r"/api/search")
def r_search(h, m, body):
    q = (h.query.get("q") or [""])[0][:200]
    return {"units": lib.search_units(q, limit=12), "pages": lib.search_pages(q, limit=12)}


@route("GET", r"/api/profile")
def r_profile_get(h, m, body):
    return store.profile()


@route("PUT", r"/api/profile")
def r_profile_put(h, m, body):
    p = store.get("profile", {}) or {}
    if "level" in body:
        if body["level"] not in LEVELS:
            raise HTTPError(400, "Trình độ không hợp lệ")
        p["level"] = body["level"]
    if "goal" in body:
        if body["goal"] not in GOALS:
            raise HTTPError(400, "Mục tiêu không hợp lệ")
        p["goal"] = body["goal"]
    if "daily_minutes" in body:
        p["daily_minutes"] = max(5, min(180, int(body["daily_minutes"])))
    if "focus" in body:
        p["focus"] = [f for f in body["focus"] if f in FOCUS]
    if "explain_lang" in body:
        p["explain_lang"] = body["explain_lang"] if body["explain_lang"] in ("vi", "en", "mix") else "vi"
    for key, n in (("name", 40), ("interests", 200), ("job", 100)):
        if key in body:
            p[key] = str(body[key] or "")[:n]
    store.put("profile", p)
    return store.profile()


@route("GET", r"/api/roadmap")
def r_roadmap(h, m, body):
    mastery = store.mastery_map()
    steps = []
    for s in roadmap_steps(60):
        b = lib.unit_brief(s["unit_id"])
        if b:
            steps.append(s | {"unit": b, "state": mastery.get(s["unit_id"], "not_started")})
    done = [lib.unit_brief(uid) | {"state": st} for uid, st in mastery.items()
            if rank(st) >= rank("proficient") and lib.unit_brief(uid)]
    return {"profile": store.profile(), "steps": steps, "done": done[-30:]}


@route("GET", r"/api/today")
def r_today(h, m, body):
    profile = store.profile()
    weak = store.weak_skills()
    for w in weak:
        hit = gap_units(w["skill"])
        w["unit_id"] = hit[0]["id"] if hit else None
        w["unit"] = hit[0] if hit else None
    steps = roadmap_steps(6)
    tasks = plan_today(profile, store.count_due(), steps, weak, store.minutes_today())
    for t in tasks:
        if t.get("unit_id"):
            t["unit"] = lib.unit_brief(t["unit_id"])
    return {"tasks": tasks, "due": store.count_due(), "minutes_today": store.minutes_today(),
            "daily_minutes": profile.get("daily_minutes", 20), "weak": weak, "profile": profile,
            "insight": (store.cache_get("insight:latest") or {}).get("content")}


@route("GET", r"/api/stats")
def r_stats(h, m, body):
    s = store.stats()
    mastery = store.mastery_map()
    tracks: dict[str, dict] = {}
    for b in lib.books.values():
        t = tracks.setdefault(b["track"], {"track": b["track"], "label": TRACK_LABEL.get(b["track"], b["track"]),
                                           "units": 0, "done": 0, "started": 0})
        for u in lib.units_by_book().get(b["id"], []):
            t["units"] += 1
            st = mastery.get(u["id"])
            t["done"] += rank(st) >= rank("proficient")
            t["started"] += st is not None
    s["tracks"] = list(tracks.values())
    return s


# ------------------------------------------------------------- AI routes
@route("POST", r"/api/ai/lesson/(?P<uid>[\w-]+)")
def r_ai_lesson(h, m, body):
    u = unit_or_404(m["uid"])
    profile = profile_for_ai()
    key = f"lesson:{u['id']}:{profile.get('explain_lang', 'vi')}"
    cached = store.cache_get(key)
    if cached and not body.get("refresh"):
        return {"brief": cached["content"], "model": cached["model"], "cached": True}
    model = ai_settings()["model_content"]
    try:
        brief, stats = ai_json(ai.lesson_messages(u, lib.unit_text(u), profile), ai.LESSON_SCHEMA, model,
                               ai.clean_lesson)
    except ai.AIUnavailable:
        if cached:
            return {"brief": cached["content"], "model": cached["model"], "cached": True, "offline": True}
        return {
            "brief": offline.offline_lesson(u, lib.unit_text(u), profile),
            "model": "offline-book",
            "cached": False,
            "offline": True,
            "offline_fallback": True,
        }
    store.cache_put(key, "lesson", u["id"], model, brief)
    return {"brief": brief, "model": model, "cached": False, "stats": stats}


@route("POST", r"/api/ai/quiz/(?P<uid>[\w-]+)")
def r_ai_quiz(h, m, body):
    u = unit_or_404(m["uid"])
    mode = "mastery" if body.get("mode") == "mastery" else "practice"
    difficulty = body.get("difficulty") if body.get("difficulty") in ai.DIFFICULTY else "normal"
    prefix = f"quiz:{u['id']}:{mode}:"
    cached = store.cache_like(prefix)
    if body.get("reuse") and cached:
        pick = random.choice(cached)
        return {"questions": pick["content"], "model": pick["model"], "cached": True}
    mixed = []
    if mode == "mastery":
        mastery = store.mastery_map()
        same_book = [x for x in lib.units_by_book().get(u["book_id"], []) if x["seq"] < u["seq"]
                     and rank(mastery.get(x["id"])) >= rank("familiar") and x["kind"] == "lesson"]
        pool = same_book[-6:] or [x for x in lib.units_by_book().get(u["book_id"], []) if x["seq"] < u["seq"]
                                  and x["kind"] == "lesson"][-4:]
        mixed = [lib.unit(x["id"]) for x in random.sample(pool, min(2, len(pool)))] if pool else []
    profile = profile_for_ai()
    model = ai_settings()["model_content"]
    msgs = ai.quiz_messages(u, lib.unit_text(u), profile, difficulty, 8 if mode == "mastery" else 6, mixed)
    try:
        questions, stats = ai_json(msgs, ai.QUIZ_SCHEMA, model, lambda d: _nonempty(ai.clean_quiz(d)))
    except ai.AIUnavailable as e:
        if cached:
            pick = random.choice(cached)
            return {"questions": pick["content"], "model": pick["model"], "cached": True, "offline": True,
                    "note": f"AI chưa sẵn sàng ({e}). Dùng lại bộ câu hỏi đã lưu."}
        mixed_texts = {x["id"]: lib.unit_text(x, 3000) for x in mixed}
        qs = offline.offline_quiz(u, lib.unit_text(u), 8 if mode == "mastery" else 6, mixed, mixed_texts)
        return {
            "questions": qs,
            "model": "offline-book",
            "cached": False,
            "offline": True,
            "offline_fallback": True,
            "note": "Ollama chưa bật — đang dùng bài luyện offline trích trực tiếp từ sách gốc.",
            "mixed_with": [{"id": x["id"], "title": x["title"]} for x in mixed],
        }
    store.cache_put(prefix + str(int(time.time())), "quiz", u["id"], model, questions)
    return {"questions": questions, "model": model, "cached": False, "stats": stats,
            "mixed_with": [{"id": x["id"], "title": x["title"]} for x in mixed]}


def _nonempty(qs: list) -> list:
    if len(qs) < 3:
        raise ValueError("too few valid questions")
    return qs


@route("POST", r"/api/quiz/submit")
def r_quiz_submit(h, m, body):
    unit_id = str(body.get("unit_id") or "")
    unit_or_404(unit_id)
    items = [i for i in (body.get("items") or []) if isinstance(i, dict)][:20]
    if not items:
        raise HTTPError(400, "Không có câu trả lời")
    kind = "mastery" if body.get("kind") == "mastery" else "quiz"
    result = store.record_attempt(unit_id, kind, items, int(body.get("seconds") or 0))
    weak = {w["skill"] for w in store.weak_skills(min_misses=2, limit=10)}
    gaps, seen = [], set()
    for i in items:
        sk = i.get("skill") or ""
        if not i.get("correct") and sk in weak and sk not in seen:
            seen.add(sk)
            for g in gap_units(sk):
                if g and g["id"] != unit_id:
                    gaps.append({"skill": sk, "unit": g})
    result["gaps"] = gaps[:2]
    return result


@route("POST", r"/api/units/(?P<uid>[\w-]+)/cards")
def r_unit_cards(h, m, body):
    unit_or_404(m["uid"])
    cards = [{"front": str(w.get("word", ""))[:120], "back": str(w.get("meaning", ""))[:200],
              "example": str(w.get("example", ""))[:300], "ipa": str(w.get("ipa", ""))[:60]}
             for w in (body.get("words") or []) if isinstance(w, dict)]
    return {"added": store.add_cards(cards, m["uid"], "vocab")}


@route("GET", r"/api/cards")
def r_cards(h, m, body):
    if (h.query.get("due") or ["0"])[0] == "1":
        return {"cards": store.due_cards(), "due": store.count_due()}
    return {"cards": store.list_cards(), "due": store.count_due()}


@route("POST", r"/api/cards")
def r_card_add(h, m, body):
    card = {k: str(body.get(k, ""))[:300] for k in ("front", "back", "example", "ipa")}
    if not card["front"].strip() or not card["back"].strip():
        raise HTTPError(400, "Cần cả mặt trước và mặt sau")
    return {"added": store.add_cards([card], body.get("unit_id"), "manual")}


@route("POST", r"/api/cards/(?P<cid>\d+)/review")
def r_card_review(h, m, body):
    grade = int(body.get("grade", 2))
    if grade not in (0, 1, 2, 3):
        raise HTTPError(400, "grade 0..3")
    try:
        return store.review_card(int(m["cid"]), grade)
    except KeyError:
        raise HTTPError(404, "Không có thẻ này") from None


@route("DELETE", r"/api/cards/(?P<cid>\d+)")
def r_card_delete(h, m, body):
    store.delete_card(int(m["cid"]))
    return {"ok": True}


@route("POST", r"/api/ai/writing")
def r_ai_writing(h, m, body):
    text = str(body.get("text") or "").strip()
    if len(text) < 3:
        raise HTTPError(400, "Hãy viết ít nhất một câu")
    if len(text) > 4000:
        raise HTTPError(400, "Bài viết quá dài (tối đa 4000 ký tự)")
    task = str(body.get("task") or "")[:300]

    def clean(d):
        if not isinstance(d, dict) or "corrected" not in d:
            raise ValueError("missing corrected")
        d["errors"] = [e for e in (d.get("errors") or []) if isinstance(e, dict) and e.get("original")]
        return d

    try:
        fb, stats = ai_json(ai.writing_messages(text, task, profile_for_ai()), ai.WRITING_SCHEMA,
                            ai_settings()["model_content"], clean)
    except ai.AIUnavailable:
        return {
            "id": None,
            "feedback": offline.offline_writing_check(text, task),
            "offline": True,
            "offline_fallback": True,
        }
    wid = store.save_writing(task, text, fb)
    return {"id": wid, "feedback": fb, "stats": stats}


@route("GET", r"/api/writings")
def r_writings(h, m, body):
    return {"items": store.writings()}


@route("POST", r"/api/ai/insight")
def r_ai_insight(h, m, body):
    s = store.stats()
    mastery = store.mastery_map()
    lines = [f"Daily goal: {store.profile().get('daily_minutes', 20)} min. Minutes last 14 days: "
             + ", ".join(str(d["minutes"]) for d in s["days"]),
             f"Units by state: {s['states']}",
             f"Quiz answers last 14 days: {s['answers_14d']}, accuracy: {s['accuracy_14d']}",
             "Quiz accuracy by skill (30 days): " + "; ".join(
                 f"{x['skill']} {x['correct']}/{x['total']}" for x in s["skills"]),
             "Writing error types: " + "; ".join(f"{x['category']} x{x['n']}" for x in s["writing_errors"]),
             f"Flashcards: {s['cards']}", f"Writings: {s['writings']}",
             "Recently studied: " + "; ".join(
                 f"{lib.unit_brief(uid)['title']} ({st})" for uid, st in list(mastery.items())[-8:]
                 if lib.unit_brief(uid))]
    if not s["answers_14d"] and not s["writings"]["count"]:
        raise HTTPError(400, "Chưa đủ dữ liệu. Hãy làm vài bài luyện tập hoặc bài viết trước.")

    def clean(d):
        if not isinstance(d, dict) or not d.get("summary"):
            raise ValueError("missing summary")
        return d

    data, _ = ai_json(ai.insight_messages("\n".join(lines), profile_for_ai()), ai.INSIGHT_SCHEMA,
                      ai_settings()["model_content"], clean)
    for f in data.get("focus") or []:
        q = str(f.get("search", ""))
        ids = lib.match_titles(q, ["gram"], 2) or [
            h["unit_id"] for h in lib.search_units(q, ["gram", "vocab", "phrasal", "idioms"], limit=1)]
        f["units"] = [lib.unit_brief(uid) for uid in ids]
    store.cache_put("insight:latest", "insight", None, ai_settings()["model_content"], data)
    return data


@route("GET", r"/api/ai/models")
def r_ai_models(h, m, body):
    try:
        models = ai_client().list_models()
        return {"ok": True, "models": models, "config": masked_ai()}
    except ai.AIUnavailable as e:
        return {"ok": False, "error": str(e), "models": [], "config": masked_ai()}


@route("PUT", r"/api/ai/config")
def r_ai_config(h, m, body):
    cfg = store.get("ai_config", {}) or {}
    if body.get("provider") in ("ollama", "openai"):
        cfg["provider"] = body["provider"]
    if "base_url" in body:
        url = str(body["base_url"]).strip().rstrip("/")
        if not re.match(r"^https?://", url):
            raise HTTPError(400, "URL phải bắt đầu bằng http:// hoặc https://")
        cfg["base_url"] = url
    for k in ("model_chat", "model_content"):
        if k in body:
            cfg[k] = str(body[k])[:120]
    if "temperature" in body:
        cfg["temperature"] = max(0.0, min(1.2, float(body["temperature"])))
    if body.get("api_key") is not None and "…" not in str(body["api_key"]) and body["api_key"] != "•••":
        cfg["api_key"] = str(body["api_key"])[:300]
    store.put("ai_config", cfg)
    return masked_ai()


@route("POST", r"/api/ai/test")
def r_ai_test(h, m, body):
    model = str(body.get("model") or ai_settings()["model_chat"])
    text, stats = ai_client().chat([{"role": "user", "content": "Say hello to an English learner in one short "
                                                                "sentence."}], model=model, max_tokens=60)
    return {"reply": text.strip(), "stats": stats, "model": model}


@route("GET", r"/api/chats")
def r_chats(h, m, body):
    return {"items": store.list_chats()}


@route("GET", r"/api/chats/(?P<cid>\d+)")
def r_chat(h, m, body):
    c = store.get_chat(int(m["cid"]))
    if not c:
        raise HTTPError(404, "Không có cuộc trò chuyện này")
    return c


@route("DELETE", r"/api/chats/(?P<cid>\d+)")
def r_chat_delete(h, m, body):
    store.delete_chat(int(m["cid"]))
    return {"ok": True}


@route("POST", r"/api/ai/chat")
def r_ai_chat(h, m, body):
    message = str(body.get("message") or "").strip()[:4000]
    if not message:
        raise HTTPError(400, "Tin nhắn trống")
    mode = body.get("mode") if body.get("mode") in ai.CHAT_MODES else "tutor"
    unit_id = body.get("unit_id") or None
    chat = store.get_chat(int(body["chat_id"])) if body.get("chat_id") else None
    history = chat["messages"] if chat else []
    history.append({"role": "user", "content": message})
    unit_ctx, allowed = "", []
    if unit_id and (u := lib.unit(unit_id)):
        unit_ctx = ai.unit_context(u, lib.unit_text(u), 900)
        allowed.append(u["id"])
    hits = lib.search_units(message, limit=4) if mode == "tutor" else []
    lib_ctx = ""
    if hits:
        allowed += [x["unit_id"] for x in hits]
        lib_ctx = ai.untrusted("library", "\n".join(
            f"unit:{x['unit_id']} | {x['book_title']} — {x['title']}" for x in hits), 400)
    msgs = ai.chat_messages(history, mode, profile_for_ai(), unit_ctx, lib_ctx)
    model = ai_settings()["model_chat"]
    stream = ai_client().stream(msgs, model=model, max_tokens=1200)
    first = next(stream, "")  # surface connection errors before headers are sent
    chat_id = store.save_chat(chat["id"] if chat else None, mode, unit_id, history)
    h.send_response(200)
    h.send_header("Content-Type", "text/plain; charset=utf-8")
    h.send_header("Cache-Control", "no-store")
    h.send_header("X-Chat-Id", str(chat_id))
    h.send_header("X-Units", ",".join(dict.fromkeys(allowed)))
    h.send_header("X-Model", urllib.parse.quote(model))
    h.end_headers()
    reply = [first]
    try:
        h.wfile.write(first.encode())
        h.wfile.flush()
        for piece in stream:
            reply.append(piece)
            h.wfile.write(piece.encode())
            h.wfile.flush()
    except (BrokenPipeError, ConnectionResetError):
        pass
    except ai.AIUnavailable as e:
        msg = f"\n\nKết nối AI bị gián đoạn: {e}"
        reply.append(msg)
        try:
            h.wfile.write(msg.encode())
        except OSError:
            pass
    history.append({"role": "assistant", "content": "".join(reply), "units": list(dict.fromkeys(allowed))})
    store.save_chat(chat_id, mode, unit_id, history)
    return None  # response already written


@route("POST", r"/api/activity")
def r_activity(h, m, body):
    store.add_activity(int(body.get("seconds") or 0))
    return {"minutes_today": store.minutes_today()}


@route("GET", r"/api/export")
def r_export(h, m, body):
    tmp = DATA / "cache" / "export.db"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    tmp.unlink(missing_ok=True)
    src, dst = sqlite3.connect(store.path), sqlite3.connect(tmp)
    with dst:
        src.backup(dst)
    src.close()
    dst.close()
    data = tmp.read_bytes()
    h.send_response(200)
    h.send_header("Content-Type", "application/vnd.sqlite3")
    h.send_header("Content-Disposition", f'attachment; filename="english-coach-{today()}.db"')
    h.send_header("Content-Length", str(len(data)))
    h.end_headers()
    h.wfile.write(data)
    return None


@route("POST", r"/api/import")
def r_import(h, m, body):
    raw = h.raw_body
    if not raw.startswith(b"SQLite format 3\x00"):
        raise HTTPError(400, "File không phải cơ sở dữ liệu SQLite")
    tmp = DATA / "cache" / "import.db"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    tmp.write_bytes(raw)
    try:
        con = sqlite3.connect(tmp)
        names = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        con.close()
    except sqlite3.DatabaseError as e:
        raise HTTPError(400, f"File hỏng: {e}") from e
    if not {"settings", "mastery", "cards"} <= names:
        raise HTTPError(400, "File không phải bản sao lưu của English Coach")
    backup = DATA / "backups" / f"learner-{time.strftime('%Y%m%d-%H%M%S')}.db"
    backup.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(store.path, backup)
    src, dst = sqlite3.connect(tmp), sqlite3.connect(store.path)
    with dst:
        src.backup(dst)
    src.close()
    dst.close()
    LearnerStore(store.path)  # apply schema to older backups
    return {"ok": True, "backup": backup.name}


@route("GET", r"/api/page/(?P<bid>[\w-]+)/(?P<page>\d+)\.jpg")
def r_page(h, m, body):
    width = int((h.query.get("w") or ["900"])[0])
    try:
        data = lib.page_image(m["bid"], int(m["page"]), width)
    except KeyError:
        raise HTTPError(404, "Không có trang này") from None
    except FileNotFoundError as e:
        raise HTTPError(404, str(e)) from None
    h.send_response(200)
    h.send_header("Content-Type", "image/jpeg")
    h.send_header("Content-Length", str(len(data)))
    h.send_header("Cache-Control", "public, max-age=604800")
    h.end_headers()
    h.wfile.write(data)
    return None


AUDIO_MIME = {".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".ogg": "audio/ogg"}


@route("GET", r"/api/audio/(?P<bid>[\w-]+)/(?P<file>.+)")
def r_audio(h, m, body):
    rel = urllib.parse.unquote(m["file"])
    try:
        path = lib.resolve_audio_file(m["bid"], rel)
    except FileNotFoundError as e:
        raise HTTPError(404, str(e)) from None
    size = path.stat().st_size
    ctype = AUDIO_MIME.get(path.suffix.lower(), "application/octet-stream")
    range_hdr = h.headers.get("Range")
    start, end = 0, size - 1
    status = 200
    if range_hdr and range_hdr.startswith("bytes="):
        spec = range_hdr[6:].split(",")[0].strip()
        rm = re.match(r"^(\d*)-(\d*)$", spec)
        if not rm:
            raise HTTPError(416, "Range không hợp lệ")
        s_str, e_str = rm.groups()
        if s_str:
            start = int(s_str)
            end = int(e_str) if e_str else size - 1
        elif e_str:
            length = int(e_str)
            start = max(0, size - length)
            end = size - 1
        if start >= size or start > end:
            h.send_response(416)
            h.send_header("Content-Range", f"bytes */{size}")
            h.end_headers()
            return None
        end = min(end, size - 1)
        status = 206
    chunk_len = end - start + 1
    h.send_response(status)
    h.send_header("Content-Type", ctype)
    h.send_header("Accept-Ranges", "bytes")
    h.send_header("Content-Length", str(chunk_len))
    if status == 206:
        h.send_header("Content-Range", f"bytes {start}-{end}/{size}")
    h.send_header("Cache-Control", "public, max-age=86400")
    h.end_headers()
    with path.open("rb") as f:
        f.seek(start)
        remaining = chunk_len
        while remaining > 0:
            buf = f.read(min(65536, remaining))
            if not buf:
                break
            h.wfile.write(buf)
            remaining -= len(buf)
    return None


# ----------------------------------------------------------------- server
SECURITY_HEADERS = {
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
                               "script-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; "
                               "base-uri 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}


class Handler(BaseHTTPRequestHandler):
    server_version = "EnglishCoach/1.0"

    def end_headers(self):
        for k, v in SECURITY_HEADERS.items():
            self.send_header(k, v)
        super().end_headers()

    def log_message(self, fmt, *args):
        if os.environ.get("COACH_DEBUG"):
            super().log_message(fmt, *args)

    def _json(self, status: int, payload) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _guard(self) -> bool:
        if self.headers.get("Host", "") not in ALLOWED_HOSTS:
            self._json(403, {"error": "Host không hợp lệ"})
            return False
        origin = self.headers.get("Origin")
        if self.command != "GET" and origin and origin not in ALLOWED_ORIGINS:
            self._json(403, {"error": "Origin không hợp lệ"})
            return False
        return True

    def _dispatch(self) -> None:
        if not self._guard():
            return
        parsed = urllib.parse.urlparse(self.path)
        self.query = urllib.parse.parse_qs(parsed.query)
        path = parsed.path
        if not path.startswith("/api/"):
            return self._static(path)
        for method, pattern, fn in ROUTES:
            if method != self.command:
                continue
            m = pattern.match(path)
            if not m:
                continue
            try:
                length = int(self.headers.get("Content-Length") or 0)
                if length > MAX_BODY:
                    raise HTTPError(413, "Dữ liệu quá lớn")
                self.raw_body = self.rfile.read(length) if length else b""
                body = {}
                if self.raw_body and "json" in (self.headers.get("Content-Type") or ""):
                    body = json.loads(self.raw_body)
                result = fn(self, m, body if isinstance(body, dict) else {})
                if result is not None:
                    self._json(200, result)
            except HTTPError as e:
                self._json(e.status, {"error": str(e)})
            except ai.AIUnavailable as e:
                self._json(503, {"error": str(e), "offline": True})
            except (ValueError, json.JSONDecodeError) as e:
                self._json(400, {"error": f"Dữ liệu không hợp lệ: {e}"})
            except (BrokenPipeError, ConnectionResetError):
                pass
            except Exception as e:  # noqa: BLE001 — last-resort 500 with log
                traceback.print_exc()
                self._json(500, {"error": f"Lỗi máy chủ: {type(e).__name__}"})
            return
        self._json(404, {"error": "Không có API này"})

    def _static(self, path: str) -> None:
        rel = "index.html" if path in ("", "/") else urllib.parse.unquote(path).lstrip("/")
        target = (WEB / rel).resolve()
        if not str(target).startswith(str(WEB.resolve())) or not target.is_file():
            target = WEB / "index.html"
        data = target.read_bytes()
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if target.suffix in (".js", ".mjs"):
            ctype = "text/javascript"
        self.send_response(200)
        self.send_header("Content-Type", ctype + ("; charset=utf-8" if ctype.startswith("text") else ""))
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    do_GET = do_POST = do_PUT = do_DELETE = _dispatch


def main() -> None:
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    srv.daemon_threads = True
    print(f"English Coach đang chạy: http://{HOST}:{PORT}  (Ctrl+C để dừng)", flush=True)
    print(f"Sách: {BOOKS_DIR}  |  AI: {ai_settings()['base_url']} · {ai_settings()['model_chat']}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng.")


if __name__ == "__main__":
    main()
