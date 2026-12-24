#!/usr/bin/env python3
"""Benchmark the app's real prompts against local/cloud Ollama models.

Measures: success, seconds, tokens/s, JSON validity, usable quiz questions.
Outputs go to data/eval/<timestamp>/ for human review.

Usage:
  python3 tools/eval_ai.py --ping                       # which models answer at all
  python3 tools/eval_ai.py --models gemma4:e4b,gemma4:31b-cloud --units l1-001,gram-007
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import sys
import time
from pathlib import Path

APP = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP))
sys.path.insert(0, str(APP / "tools"))

from coach import ai  # noqa: E402
from coach.library import resolve_books_dir  # noqa: E402
from build_library import BOOKS, _ocr_chunk, merge_text  # noqa: E402

BOOKS_DIR = resolve_books_dir(APP)

PROFILE = {"level_label": "A2 (Cấp 2)", "goal_label": "Giao tiếp công việc (IT)", "interests": "software, coffee, travel",
           "job": "software engineer", "explain_lang": "vi", "daily_minutes": 30}


def unit_with_text(con: sqlite3.Connection, uid: str) -> tuple[dict, str]:
    cols = ["id", "book_id", "num", "title", "new_language", "vocabulary", "new_skill", "start_page", "end_page"]
    row = con.execute(f"SELECT {','.join(cols)} FROM units WHERE id=?", (uid,)).fetchone()
    unit = dict(zip(cols, row))
    unit["book_title"] = con.execute("SELECT title FROM books WHERE id=?", (unit["book_id"],)).fetchone()[0]
    books = {b[0]: b[1] for b in BOOKS}
    parts = []
    for pno in range(unit["start_page"], unit["end_page"] + 1):
        native, ocr = con.execute("SELECT native, ocr FROM pages WHERE book_id=? AND page=?",
                                  (unit["book_id"], pno)).fetchone()
        if ocr is None:
            ocr = _ocr_chunk((unit["book_id"], str(BOOKS_DIR / books[unit["book_id"]]), [pno]))[0][2]
        parts.append(merge_text(native, ocr))
    return unit, "\n".join(parts)


def run(client: ai.AIClient, model: str, kind: str, unit: dict, text: str) -> dict:
    if kind == "lesson":
        msgs, schema = ai.lesson_messages(unit, text, PROFILE), ai.LESSON_SCHEMA
    else:
        msgs, schema = ai.quiz_messages(unit, text, PROFILE), ai.QUIZ_SCHEMA
    rec: dict = {"model": model, "kind": kind, "unit": unit["id"]}
    t0 = time.time()
    try:
        raw, stats = client.chat(msgs, model=model, json_schema=schema, max_tokens=3000)
        rec.update(stats)
        rec["raw"] = raw
        data = ai.extract_json(raw)
        rec["json_ok"] = True
        rec["data"] = data
        if kind == "quiz":
            qs = ai.clean_quiz(data)
            rec["questions_raw"] = len(data.get("questions", [])) if isinstance(data, dict) else 0
            rec["questions_ok"] = len(qs)
        else:
            brief = ai.clean_lesson(data)
            rec["vocab"] = len(brief["vocabulary"])
            rec["points"] = len(brief["key_points"])
            rec["mistakes_ok"] = sum(1 for m in brief["common_mistakes"] if m["right"])
    except Exception as e:  # noqa: BLE001 — benchmark records every failure
        rec["error"] = f"{type(e).__name__}: {e}"[:300]
        rec["json_ok"] = False
    rec.setdefault("seconds", round(time.time() - t0, 1))
    return rec


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", default="")
    ap.add_argument("--units", default="l1-001")
    ap.add_argument("--kinds", default="lesson,quiz")
    ap.add_argument("--ping", action="store_true")
    a = ap.parse_args()
    client = ai.AIClient(ai.AIConfig())
    models = [m for m in a.models.split(",") if m] or [m["name"] for m in client.list_models()]
    if a.ping:
        for m in models:
            t0 = time.time()
            try:
                txt, st = client.chat([{"role": "user", "content": "Reply with the single word: OK"}],
                                      model=m, max_tokens=20)
                print(f"{m:32s} ok   {time.time() - t0:6.1f}s  tps={st.get('tps')}  -> {txt.strip()[:30]!r}")
            except Exception as e:  # noqa: BLE001
                print(f"{m:32s} FAIL {time.time() - t0:6.1f}s  {str(e)[:90]}")
        return 0
    con = sqlite3.connect(APP / "data" / "library.db")
    out_dir = APP / "data" / "eval" / time.strftime("%Y%m%d-%H%M%S")
    out_dir.mkdir(parents=True, exist_ok=True)
    units = [unit_with_text(con, u) for u in a.units.split(",")]
    rows = []
    for m in models:
        for unit, text in units:
            for kind in a.kinds.split(","):
                rec = run(client, m, kind, unit, text)
                rows.append(rec)
                (out_dir / f"{m.replace(':', '_').replace('/', '_')}__{unit['id']}__{kind}.json").write_text(
                    json.dumps(rec, ensure_ascii=False, indent=2))
                print(f"{m:30s} {unit['id']:9s} {kind:6s} ok={rec['json_ok']!s:5s} "
                      f"t={rec.get('seconds')}s tps={rec.get('tps')} "
                      f"q={rec.get('questions_ok', '-')}/{rec.get('questions_raw', '-')} "
                      f"vocab={rec.get('vocab', '-')} {rec.get('error', '')[:80]}", flush=True)
    (out_dir / "summary.json").write_text(json.dumps(
        [{k: v for k, v in r.items() if k not in ("raw", "data")} for r in rows], ensure_ascii=False, indent=2))
    print(f"saved -> {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
