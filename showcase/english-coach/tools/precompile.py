#!/usr/bin/env python3
"""Resumable CLI batch precompiler for English Coach 1:1 interactive lessons.

Examples:
  python3 tools/precompile.py --status
  python3 tools/precompile.py --roadmap --limit 15 --include-pairs
  python3 tools/precompile.py --track grammar
  python3 tools/precompile.py --level b1 --include-pairs
  python3 tools/precompile.py --book vocab --limit 10
  python3 tools/precompile.py --units l3-001,vocab-004,jr-004
  python3 tools/precompile.py --all --workers 4 --delay 0.15 --retries 3
"""
from __future__ import annotations

import argparse
import concurrent.futures
import os
import sys
import time
from pathlib import Path

APP = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP))

from coach import compiler  # noqa: E402
from coach.compiler import PRIORITY_BOOKS  # noqa: E402
from coach.learner import LEVELS, LearnerStore, build_roadmap, skill_to_query  # noqa: E402
from coach.library import Library, resolve_books_dir  # noqa: E402

DEFAULT_AI = {
    "provider": "ollama",
    "base_url": os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434"),
    "model_chat": "gemma4:31b-cloud",
    "model_content": "gemma4:31b-cloud",
    "api_key": "",
    "temperature": 0.4,
}
VALID_TRACKS = ("core", "grammar", "vocabulary", "idioms", "business", "junior", "guide")


def _fmt_eta(seconds: float) -> str:
    s = max(0, int(round(seconds)))
    if s >= 3600:
        return f"{s // 3600}h{(s % 3600) // 60:02d}m"
    if s >= 60:
        return f"{s // 60}m{s % 60:02d}s"
    return f"{s}s"


def _priority_units(lib: Library, store: LearnerStore) -> list[dict]:
    diag = store.diagnostic()
    if not diag:
        return []
    out: list[dict] = []
    seen: set[str] = set()
    for sk in (diag.get("weak_skills") or [])[:4]:
        q = skill_to_query(str(sk))
        books = ["vocab", "dict", "idioms", "phrasal"] if str(sk).startswith("vocab") else ["gram", "vocab"]
        for uid in lib.match_titles(q, books, 1):
            if uid not in seen:
                seen.add(uid)
                out.append({"unit_id": uid, "phase": "gap", "reason": f"gap:{sk}"})
    topic_books = ["biz1p", "biz2", "vocab", "phrasal", "idioms", "l2", "l3"]
    for topic in (diag.get("target_topics") or [])[:3]:
        for uid in lib.best_units(str(topic or ""), topic_books, limit=1):
            if uid not in seen:
                seen.add(uid)
                out.append({"unit_id": uid, "phase": "topic", "reason": f"topic:{topic}"})
    return out


def _expand_pairs(lib: Library, unit_ids: list[str]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for uid in unit_ids:
        u = lib.unit(uid)
        if not u:
            continue
        if uid not in seen:
            seen.add(uid)
            out.append(uid)
        pair = lib.pair_unit(u)
        if pair and pair.get("id") and pair["id"] not in seen:
            seen.add(pair["id"])
            out.append(pair["id"])
    return out


def _print_status(lib: Library, store: LearnerStore, lang: str) -> None:
    cached = store.cached_unit_ids("interactive", lang)
    total_units = 0
    total_cached = 0
    seen_b: set[str] = set()
    print(f"=== Interactive Cache Status (lang={lang}) ===")
    for bid in PRIORITY_BOOKS + list(lib.books.keys()):
        if bid not in lib.books or bid in seen_b:
            continue
        seen_b.add(bid)
        units = lib.units_by_book().get(bid, [])
        n_c = sum(1 for u in units if u["id"] in cached)
        total_units += len(units)
        total_cached += n_c
        pct = round(n_c / max(1, len(units)) * 100, 1)
        print(f"  {bid:8s} {n_c:3d}/{len(units):3d} ({pct:5.1f}%) | {lib.books[bid]['title']}")
    print(f"TOTAL: {total_cached}/{total_units} units compiled ({round(total_cached / max(1, total_units) * 100, 1)}%)")


def _run_pass(
    lib: Library,
    store: LearnerStore,
    ai_cfg: dict,
    pending: list[str],
    *,
    refresh: bool,
    offline: bool,
    lang: str,
    profile: dict,
    workers: int,
    delay: float,
    label: str,
) -> tuple[int, int, list[str]]:
    ok_n = 0
    offline_n = 0
    failed_ids: list[str] = []
    t_start = time.perf_counter()
    total_n = len(pending)

    def run_one(uid: str) -> tuple[str, dict]:
        t0 = time.perf_counter()
        res = compiler.compile_unit_full(
            lib,
            store,
            ai_cfg,
            uid,
            refresh=refresh,
            offline_only=offline,
            lang=lang,
            profile={**profile, "explain_lang": lang},
        )
        res["_elapsed"] = round(time.perf_counter() - t0, 2)
        return uid, res

    def report(idx: int, uid: str, res: dict) -> None:
        nonlocal ok_n, offline_n
        u = lib.unit(uid)
        ic = res.get("interactive") or {}
        meta = ic.get("meta") or {}
        stats = res.get("stats") or {}
        tag = "OFFLINE" if res.get("offline") else ("PARTIAL" if res.get("partial") else "OK")
        if tag == "OK":
            ok_n += 1
        elif tag == "OFFLINE":
            offline_n += 1
            if not offline:
                failed_ids.append(uid)
        else:
            failed_ids.append(uid)
        elapsed_all = max(0.1, time.perf_counter() - t_start)
        eta = _fmt_eta((elapsed_all / idx) * max(0, total_n - idx))
        pct = idx / max(1, total_n) * 100
        bis = f" bis={stats['bisections']}" if stats.get("bisections") else ""
        err = f" [{str(res.get('error') or '')[:80]}]" if tag != "OK" and not offline else ""
        print(
            f"{label}[{idx:4d}/{total_n}] {pct:5.1f}% ETA {eta:>6s} | {tag:7s} {uid:12s} "
            f"{meta.get('pages_total', '?')}p/{meta.get('chunks', 1)}c{bis} "
            f"labs={len(ic.get('concepts') or [])} ex={len(ic.get('exercises') or [])} "
            f"({res['_elapsed']:.1f}s) | {(u or {}).get('title', '')[:34]}{err}",
            flush=True,
        )

    if workers == 1:
        for i, uid in enumerate(pending, start=1):
            _, res = run_one(uid)
            report(i, uid, res)
            if delay > 0 and i < total_n:
                time.sleep(delay)
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            futs = {}
            for uid in pending:
                futs[ex.submit(run_one, uid)] = uid
            done_i = 0
            for fut in concurrent.futures.as_completed(futs):
                done_i += 1
                uid = futs[fut]
                try:
                    _, res = fut.result()
                    report(done_i, uid, res)
                except Exception as e:
                    failed_ids.append(uid)
                    print(f"{label}[{done_i:4d}/{total_n}] ERROR   {uid:12s} {e}", flush=True)
                if delay > 0:
                    time.sleep(min(delay, 0.2))
    return ok_n, offline_n, failed_ids


def main() -> int:
    parser = argparse.ArgumentParser(description="Precompile English Coach units into 1:1 interactive lessons.")
    target = parser.add_mutually_exclusive_group()
    target.add_argument("--roadmap", action="store_true", help="Precompile top units from learner roadmap (default)")
    target.add_argument("--book", metavar="BOOK_ID", help="Precompile units in one book (e.g. l3, vocab, jr5)")
    target.add_argument("--track", choices=VALID_TRACKS, help="Precompile all books in one track")
    target.add_argument("--level", choices=tuple(LEVELS.keys()), help="Precompile spine books for a CEFR level")
    target.add_argument("--units", metavar="IDS", help="Comma-separated unit IDs (e.g. l3-001,vocab-004)")
    target.add_argument("--all", action="store_true", help="Precompile all 1,387 units in priority order")
    target.add_argument("--status", action="store_true", help="Show cache coverage across all 21 books and exit")
    parser.add_argument("--limit", type=int, default=-1, help="Max units (default 20 for --roadmap, 0=all otherwise)")
    parser.add_argument("--include-pairs", action="store_true", help="Also compile paired practice/course units")
    parser.add_argument("--refresh", action="store_true", help="Recompile even if already cached")
    parser.add_argument("--offline", action="store_true", help="Use deterministic offline compiler only (no Ollama)")
    parser.add_argument("--lang", choices=("vi", "en", "mix"), default="", help="Override explain_lang")
    parser.add_argument("--workers", type=int, default=1, help="Parallel workers (1..6, default 1)")
    parser.add_argument("--delay", type=float, default=0.2, help="Pause seconds between units (default 0.2)")
    parser.add_argument("--retries", type=int, default=3, help="End-of-run retry passes for failed units (default 3)")
    args = parser.parse_args()

    data = APP / "data"
    if not (data / "library.db").exists():
        sys.exit("Thiếu data/library.db — chạy trước: python3 tools/build_library.py")
    lib = Library(data / "library.db", resolve_books_dir(APP), data / "cache")
    store = LearnerStore(Path(os.environ.get("COACH_LEARNER_DB", data / "learner.db")))
    try:
        profile = store.profile()
        lang = args.lang or profile.get("explain_lang") or "vi"
        if args.status:
            _print_status(lib, store, lang)
            return 0

        ai_cfg = {**DEFAULT_AI, **(store.get("ai_config", {}) or {})}
        workers = max(1, min(6, args.workers))
        is_roadmap = args.roadmap or not (args.book or args.track or args.level or args.units or args.all)
        limit = args.limit if args.limit >= 0 else (20 if is_roadmap else 0)

        ordered_books: list[str] = []
        seen_b: set[str] = set()
        for bid in PRIORITY_BOOKS + list(lib.books.keys()):
            if bid in lib.books and bid not in seen_b:
                seen_b.add(bid)
                ordered_books.append(bid)

        if args.units:
            targets = [x.strip() for x in args.units.split(",") if x.strip()]
        elif args.book:
            if args.book not in lib.books:
                sys.exit(f"Không có sách: {args.book}")
            targets = [u["id"] for u in lib.units(args.book)]
        elif args.track:
            targets = [u["id"] for bid in ordered_books if lib.books[bid]["track"] == args.track for u in lib.units(bid)]
        elif args.level:
            spine = LEVELS[args.level]["spine"]
            targets = [u["id"] for bid in spine if bid in lib.books for u in lib.units(bid)]
        elif args.all:
            targets = [u["id"] for bid in ordered_books for u in lib.units(bid)]
        else:
            if not profile.get("level"):
                profile = {**profile, "level": "a1", "goal": "general", "focus": ["grammar", "speaking"]}
            steps = build_roadmap(
                profile,
                lib.units_by_book(),
                store.mastery_map(),
                lib.grammar_links(),
                limit=limit if limit > 0 else 200,
                priority_units=_priority_units(lib, store),
            )
            targets = [s["unit_id"] for s in steps]

        if args.include_pairs:
            targets = _expand_pairs(lib, targets)

        dedup_targets = [uid for uid in dict.fromkeys(targets) if lib.unit(uid)]
        cached = set() if args.refresh else store.cached_unit_ids("interactive", lang)
        pending = [uid for uid in dedup_targets if args.refresh or uid not in cached]
        if limit > 0 and not args.units:
            pending = pending[:limit]
        skipped = len(dedup_targets) - len(pending)

        print(
            f"Targets: {len(dedup_targets)} | Cached (skip): {skipped} | Pending: {len(pending)} | "
            f"workers={workers} | retries={args.retries} | lang={lang} | offline={args.offline}",
            flush=True,
        )
        if not pending:
            _print_status(lib, store, lang)
            return 0

        total_ok = 0
        total_offline = 0
        t_all = time.perf_counter()
        remaining = list(pending)
        try:
            for attempt in range(max(0, args.retries) + 1):
                if not remaining:
                    break
                cur_workers = workers if attempt == 0 else max(1, min(2, workers))
                cur_delay = args.delay if attempt == 0 else max(0.5, args.delay)
                lbl = "" if attempt == 0 else f"R{attempt} "
                if attempt > 0:
                    print(f"\n--- Retry pass {attempt}/{args.retries}: {len(remaining)} units (workers={cur_workers}, delay={cur_delay}s) ---", flush=True)
                    time.sleep(min(5.0 * attempt, 15.0))
                ok_n, off_n, failed_ids = _run_pass(
                    lib,
                    store,
                    ai_cfg,
                    remaining,
                    refresh=(args.refresh and attempt == 0),
                    offline=args.offline,
                    lang=lang,
                    profile=profile,
                    workers=cur_workers,
                    delay=cur_delay,
                    label=lbl,
                )
                total_ok += ok_n
                total_offline += off_n if args.offline else 0
                remaining = failed_ids
        except KeyboardInterrupt:
            print("\nĐã dừng theo yêu cầu (mọi bài đã biên dịch đều đã lưu trong learner.db).")

        elapsed = _fmt_eta(time.perf_counter() - t_all)
        print(
            f"\nSummary: ok={total_ok}, offline_only={total_offline}, failed_remaining={len(remaining)}, "
            f"skipped={skipped}, elapsed={elapsed}",
            flush=True,
        )
        if remaining:
            print(f"Remaining IDs ({len(remaining)}): {','.join(remaining[:40])}", flush=True)
        _print_status(lib, store, lang)
        return 0 if not remaining else 1
    finally:
        lib.close()


if __name__ == "__main__":
    raise SystemExit(main())
