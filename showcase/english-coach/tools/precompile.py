#!/usr/bin/env python3
"""Resumable CLI batch precompiler for English Coach 1:1 interactive lessons.

Examples:
  python3 tools/precompile.py --status
  python3 tools/precompile.py --roadmap --limit 15 --include-pairs
  python3 tools/precompile.py --book vocab --limit 10
  python3 tools/precompile.py --units l3-001,vocab-004,jr-004
  python3 tools/precompile.py --all --workers 1 --delay 0.2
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
from coach.learner import LearnerStore, build_roadmap, skill_to_query  # noqa: E402
from coach.library import Library, resolve_books_dir  # noqa: E402

PRIORITY_BOOKS = [
    "l1", "l2", "l3", "l4",
    "l1p", "l2p", "l3p", "l4p",
    "gram", "gramp",
    "vocab", "idioms", "phrasal",
    "biz1p", "biz2",
    "jr", "jrp", "jr5", "dict", "jrdict",
    "teach",
]

DEFAULT_AI = {
    "provider": "ollama",
    "base_url": os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434"),
    "model_chat": "gemma4:31b-cloud",
    "model_content": "gemma4:31b-cloud",
    "api_key": "",
    "temperature": 0.4,
}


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
    print(f"=== Interactive Cache Status (lang={lang}) ===")
    for bid in PRIORITY_BOOKS:
        if bid not in lib.books:
            continue
        units = lib.units_by_book().get(bid, [])
        n_c = sum(1 for u in units if u["id"] in cached)
        total_units += len(units)
        total_cached += n_c
        if n_c > 0 or bid in ("l1", "l2", "l3", "l4", "gram", "vocab", "biz2", "jr"):
            print(f"  {bid:8s} {n_c:3d}/{len(units):3d} cached | {lib.books[bid]['title']}")
    print(f"TOTAL: {total_cached}/{total_units} units compiled ({round(total_cached / max(1, total_units) * 100, 1)}%)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Precompile English Coach units into 1:1 interactive lessons.")
    target = parser.add_mutually_exclusive_group()
    target.add_argument("--roadmap", action="store_true", help="Precompile top units from learner roadmap (default)")
    target.add_argument("--book", metavar="BOOK_ID", help="Precompile units in one book (e.g. l3, vocab, jr5)")
    target.add_argument("--units", metavar="IDS", help="Comma-separated unit IDs (e.g. l3-001,vocab-004)")
    target.add_argument("--all", action="store_true", help="Precompile all 1,387 units in priority order")
    target.add_argument("--status", action="store_true", help="Show cache coverage and exit")
    parser.add_argument("--limit", type=int, default=-1, help="Max units (default 20 for --roadmap, 0=all otherwise)")
    parser.add_argument("--include-pairs", action="store_true", help="Also compile paired practice/course units")
    parser.add_argument("--refresh", action="store_true", help="Recompile even if already cached")
    parser.add_argument("--offline", action="store_true", help="Use deterministic offline compiler only (no Ollama)")
    parser.add_argument("--lang", choices=("vi", "en", "mix"), default="", help="Override explain_lang")
    parser.add_argument("--workers", type=int, default=1, help="Parallel workers (1..3, default 1)")
    parser.add_argument("--delay", type=float, default=0.2, help="Pause seconds between units (default 0.2)")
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
        workers = max(1, min(3, args.workers))
        is_roadmap = args.roadmap or not (args.book or args.units or args.all)
        limit = args.limit if args.limit >= 0 else (20 if is_roadmap else 0)

        if args.units:
            targets = [x.strip() for x in args.units.split(",") if x.strip()]
        elif args.book:
            if args.book not in lib.books:
                sys.exit(f"Không có sách: {args.book}")
            targets = [u["id"] for u in lib.units(args.book)]
        elif args.all:
            targets = []
            seen_b: set[str] = set()
            for bid in PRIORITY_BOOKS + list(lib.books.keys()):
                if bid in lib.books and bid not in seen_b:
                    seen_b.add(bid)
                    targets.extend(u["id"] for u in lib.units(bid))
        else:
            if not profile.get("level"):
                profile = {**profile, "level": "a1", "goal": "general", "focus": ["grammar", "speaking"]}
            steps = build_roadmap(
                profile,
                lib.units_by_book(),
                store.mastery_map(),
                lib.grammar_links(),
                limit=limit if limit > 0 else 60,
                priority_units=_priority_units(lib, store),
            )
            targets = [s["unit_id"] for s in steps]

        if limit > 0 and not args.units:
            targets = targets[:limit]
        if args.include_pairs:
            targets = _expand_pairs(lib, targets)

        cached = set() if args.refresh else store.cached_unit_ids("interactive", lang)
        pending = [uid for uid in dict.fromkeys(targets) if lib.unit(uid) and (args.refresh or uid not in cached)]
        skipped = len(dict.fromkeys(targets)) - len(pending)
        print(f"Targets: {len(targets)} | Already cached (skip): {skipped} | To compile: {len(pending)} | lang={lang} | offline={args.offline}")
        if not pending:
            _print_status(lib, store, lang)
            return 0

        ok_n = 0
        fail_n = 0
        offline_n = 0
        t_start = time.perf_counter()

        def run_one(uid: str) -> tuple[str, dict]:
            t0 = time.perf_counter()
            res = compiler.compile_unit_full(
                lib,
                store,
                ai_cfg,
                uid,
                refresh=args.refresh,
                offline_only=args.offline,
                lang=lang,
                profile={**profile, "explain_lang": lang},
            )
            res["_elapsed"] = round(time.perf_counter() - t0, 2)
            return uid, res

        try:
            if workers == 1:
                for i, uid in enumerate(pending, start=1):
                    u = lib.unit(uid)
                    _, res = run_one(uid)
                    ic = res.get("interactive") or {}
                    meta = ic.get("meta") or {}
                    tag = "OFFLINE" if res.get("offline") else ("PARTIAL" if res.get("partial") else "OK")
                    if tag == "OK":
                        ok_n += 1
                    elif tag == "OFFLINE":
                        offline_n += 1
                    else:
                        fail_n += 1
                    print(
                        f"[{i:3d}/{len(pending)}] {tag:7s} {uid:12s} "
                        f"{meta.get('pages_total', '?')}p/{meta.get('chunks', 1)}c "
                        f"labs={len(ic.get('concepts') or [])} ex={len(ic.get('exercises') or [])} "
                        f"({res['_elapsed']:.1f}s) | {(u or {}).get('title', '')[:42]}",
                        flush=True,
                    )
                    if args.delay > 0 and i < len(pending):
                        time.sleep(args.delay)
            else:
                with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
                    futs = {ex.submit(run_one, uid): uid for uid in pending}
                    for i, fut in enumerate(concurrent.futures.as_completed(futs), start=1):
                        uid = futs[fut]
                        try:
                            _, res = fut.result()
                            ic = res.get("interactive") or {}
                            meta = ic.get("meta") or {}
                            tag = "OFFLINE" if res.get("offline") else ("PARTIAL" if res.get("partial") else "OK")
                            if tag == "OK":
                                ok_n += 1
                            elif tag == "OFFLINE":
                                offline_n += 1
                            else:
                                fail_n += 1
                            print(
                                f"[{i:3d}/{len(pending)}] {tag:7s} {uid:12s} "
                                f"{meta.get('pages_total', '?')}p/{meta.get('chunks', 1)}c "
                                f"labs={len(ic.get('concepts') or [])} ex={len(ic.get('exercises') or [])} "
                                f"({res['_elapsed']:.1f}s)",
                                flush=True,
                            )
                        except Exception as e:
                            fail_n += 1
                            print(f"[{i:3d}/{len(pending)}] ERROR   {uid:12s} {e}", flush=True)
        except KeyboardInterrupt:
            print("\nĐã dừng theo yêu cầu (tiến độ đã biên dịch được lưu trong learner.db).")

        elapsed = round(time.perf_counter() - t_start, 1)
        print(f"\nSummary: ok={ok_n}, offline={offline_n}, partial_or_err={fail_n}, skipped={skipped}, elapsed={elapsed}s")
        _print_status(lib, store, lang)
        return 0 if fail_n == 0 else 1
    finally:
        lib.close()


if __name__ == "__main__":
    raise SystemExit(main())
