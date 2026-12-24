#!/usr/bin/env python3
"""Build data/library.db from the English for Everyone PDFs.

Why OCR: DK draws many example sentences ("Hello! I am Lyla.") as vector
paths, so the PDF text layer misses the most useful content. We keep the
native text (accurate) and append only the OCR lines it lacks.

Stages (all resumable, safe to re-run):
  catalog  books + units (from PDF outlines) + native page text
  ocr      tesseract on every page, in parallel
  index    merge text, FTS5 search tables, answer-page mapping

Usage:
  python3 tools/build_library.py                    # all stages
  python3 tools/build_library.py --stage ocr --workers 6
  python3 tools/build_library.py --only l1,l1p      # subset of books
"""
from __future__ import annotations

import argparse
import multiprocessing as mp
import os
import re
import sqlite3
import subprocess
import sys
import time
from pathlib import Path

import pymupdf

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))
from coach.library import resolve_books_dir  # noqa: E402

DEFAULT_BOOKS_DIR = resolve_books_dir(APP_DIR)
DB_PATH = APP_DIR / "data" / "library.db"

# id, relative file, display title, Vietnamese title, track, CEFR, kind, pair
BOOKS = [
    ("jr", "Junior/Junior Beginner.pdf", "Junior Beginner", "Thiếu nhi – Giáo trình", "junior", "Pre-A1", "course", "jrp"),
    ("jrp", "Junior/Junior Beginners Practice Book.pdf", "Junior Beginner Practice", "Thiếu nhi – Bài tập", "junior", "Pre-A1", "practice", "jr"),
    ("jr5", "Junior/Junior 5 Words A Day.pdf", "Junior 5 Words a Day", "Thiếu nhi – 5 từ mỗi ngày", "junior", "Pre-A1", "vocab", None),
    ("jrdict", "Junior/English Dictionary.pdf", "Junior English Dictionary", "Từ điển thiếu nhi", "junior", "Pre-A1", "reference", None),
    ("l1", "Beginner Lv 1 - 2/Level 1 Beginner.pdf", "Level 1 Beginner", "Cấp 1 – Giáo trình", "core", "A1", "course", "l1p"),
    ("l1p", "Beginner Lv 1 - 2/Practice Book Level 1.pdf", "Practice Book Level 1", "Cấp 1 – Bài tập", "core", "A1", "practice", "l1"),
    ("l2", "Beginner Lv 1 - 2/Level 2 Beginner.pdf", "Level 2 Beginner", "Cấp 2 – Giáo trình", "core", "A2", "course", "l2p"),
    ("l2p", "Beginner Lv 1 - 2/Practice Book Level 2.pdf", "Practice Book Level 2", "Cấp 2 – Bài tập", "core", "A2", "practice", "l2"),
    ("l3", "Intermediate/Level 3 Intermediate.pdf", "Level 3 Intermediate", "Cấp 3 – Giáo trình", "core", "B1", "course", "l3p"),
    ("l3p", "Intermediate/Practice Book Level 3.pdf", "Practice Book Level 3", "Cấp 3 – Bài tập", "core", "B1", "practice", "l3"),
    ("l4", "Advanced/Level 4 Advance.pdf", "Level 4 Advanced", "Cấp 4 – Giáo trình", "core", "B2", "course", "l4p"),
    ("l4p", "Advanced/Practice Book Level 4.pdf", "Practice Book Level 4", "Cấp 4 – Bài tập", "core", "B2", "practice", "l4"),
    ("gram", "Grammar/Grammar.pdf", "Grammar Guide", "Ngữ pháp – Lý thuyết", "grammar", "A1-C1", "course", "gramp"),
    ("gramp", "Grammar/Grammar Practice.pdf", "Grammar Practice", "Ngữ pháp – Bài tập", "grammar", "A1-C1", "practice", "gram"),
    ("vocab", "Vocabulary Builder/Vocabulary Builder.pdf", "Vocabulary Builder", "Xây dựng từ vựng", "vocabulary", "A2-B2", "vocab", None),
    ("dict", "Vocabulary Builder/Illustrated English Dictionary.pdf", "Illustrated English Dictionary", "Từ điển hình ảnh", "vocabulary", "A1-B2", "reference", None),
    ("idioms", "Idioms & Phrasal Verbs/Idioms.pdf", "Idioms", "Thành ngữ", "idioms", "B1-C1", "vocab", None),
    ("phrasal", "Idioms & Phrasal Verbs/Phrasal Verbs.pdf", "Phrasal Verbs", "Cụm động từ", "idioms", "B1-C1", "vocab", None),
    ("biz1p", "Bussiness/Business Practice 1.pdf", "Business English Practice 1", "Tiếng Anh thương mại 1 – Bài tập", "business", "A2-B1", "practice", None),
    ("biz2", "Bussiness/Business 2.pdf", "Business English 2", "Tiếng Anh thương mại 2", "business", "B1-B2", "course", None),
    ("teach", "Teachers.pdf", "Teacher's Guide", "Hướng dẫn cho giáo viên", "guide", "-", "reference", None),
]

SKIP_TITLE = re.compile(
    r"^(contents|how the course works|how to use this book|about (the|this) (course|book)|"
    r"answers|index|acknowledg|word list|common subjects|handwriting guide|grammar index|"
    r"transcripts?)",
    re.I,
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS books(
  id TEXT PRIMARY KEY, file TEXT, title TEXT, title_vi TEXT, track TEXT,
  cefr TEXT, kind TEXT, pair_id TEXT, page_count INT, sort INT,
  answers_start INT, answers_end INT);
CREATE TABLE IF NOT EXISTS units(
  id TEXT PRIMARY KEY, book_id TEXT, seq INT, num INT, title TEXT,
  section TEXT, kind TEXT, start_page INT, end_page INT,
  new_language TEXT, vocabulary TEXT, new_skill TEXT,
  answer_start INT, answer_end INT);
CREATE INDEX IF NOT EXISTS units_book ON units(book_id, seq);
CREATE TABLE IF NOT EXISTS pages(
  book_id TEXT, page INT, native TEXT, ocr TEXT, merged TEXT,
  PRIMARY KEY(book_id, page));
CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5(
  merged, book_id UNINDEXED, page UNINDEXED, tokenize='porter unicode61');
CREATE VIRTUAL TABLE IF NOT EXISTS units_fts USING fts5(
  title, header, body, unit_id UNINDEXED, book_id UNINDEXED,
  tokenize='porter unicode61');
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
"""


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.execute("PRAGMA journal_mode=WAL")
    con.executescript(SCHEMA)
    return con


# ---------------------------------------------------------------- catalog
def clean_title(title: str) -> str:
    return re.sub(r"\s+", " ", title.replace(" ", " ")).strip()


def vocab_builder_entries(doc: pymupdf.Document) -> list[tuple[int, str, int]]:
    """Vocabulary Builder's outline stops at p.148; read its printed contents."""
    entries: dict[int, str] = {}
    for idx in range(5, 10):
        lines = [l.strip() for l in doc[idx].get_text().splitlines() if l.strip()]
        for prev, cur in zip(lines, lines[1:]):
            if re.fullmatch(r"\d{2,3}", cur) and not re.fullmatch(r"[\d\s]+", prev):
                if prev.isupper() or len(prev) > 60 or "©" in prev:
                    continue
                printed = int(cur)
                if 8 < printed < doc.page_count:
                    entries.setdefault(printed + 2, clean_title(prev))
    out = [(1, t, p) for p, t in sorted(entries.items())]
    if out:
        out.append((1, "Word list", doc.page_count))
    return out


def header_fields(text: str) -> tuple[str | None, str | None, str | None]:
    def grab(pattern: str) -> str | None:
        m = re.search(pattern, text)
        return clean_title(m.group(1)) if m else None

    if "New language" not in text:
        return None, None, None
    return (
        grab(r"New language\s+([^\n]+)"),
        grab(r"\nVocabulary\s+([^\n]+)"),
        grab(r"New skill\s+([^\n]+)"),
    )


def build_units(book_id: str, doc: pymupdf.Document) -> tuple[list[dict], tuple[int, int] | None]:
    toc = vocab_builder_entries(doc) if book_id == "vocab" else doc.get_toc(simple=True)
    toc = [(lvl, clean_title(t), max(1, min(p, doc.page_count))) for lvl, t, p in toc if p > 0]
    units: list[dict] = []
    answers: tuple[int, int] | None = None
    section = None
    for i, (lvl, title, page) in enumerate(toc):
        nxt = toc[i + 1] if i + 1 < len(toc) else None
        next_page = nxt[2] if nxt else doc.page_count + 1
        if title.lower().startswith("answers"):
            answers = (page, max(page, next_page - 1))
            continue
        if nxt and nxt[0] > lvl:  # section header
            section = title.title() if title.isupper() else title
            continue
        if SKIP_TITLE.match(title):
            continue
        if lvl == 1 and book_id in ("idioms", "phrasal", "dict", "teach"):
            section = None
        if book_id == "vocab":
            title = re.sub(r"\s+\d+$", "", title)
        m = re.match(r"^(\d{1,3})\s*(.*)$", title)
        num = int(m.group(1)) if m and book_id != "teach" else None
        name = clean_title(m.group(2)) if m and m.group(2) else title
        kind = "lesson"
        if re.match(r"^vocabulary\b", name, re.I):
            kind = "vocab"
        elif re.match(r"^review\b", name, re.I):
            kind = "review"
        end = max(page, next_page - 1)
        units.append(dict(book_id=book_id, num=num, title=name, section=section,
                          kind=kind, start_page=page, end_page=min(end, page + 11)))
    return units, answers


def stage_catalog(con: sqlite3.Connection, books_dir: Path, only: set[str] | None) -> None:
    for sort, (bid, rel, title, title_vi, track, cefr, kind, pair) in enumerate(BOOKS):
        if only and bid not in only:
            continue
        path = books_dir / rel
        if not path.exists():
            log(f"skip {bid}: missing {path}")
            continue
        doc = pymupdf.open(path)
        units, answers = build_units(bid, doc)
        con.execute("DELETE FROM units WHERE book_id=?", (bid,))
        con.execute(
            "INSERT OR REPLACE INTO books VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            (bid, rel, title, title_vi, track, cefr, kind, pair, doc.page_count, sort,
             answers[0] if answers else None, answers[1] if answers else None),
        )
        have = {r[0] for r in con.execute("SELECT page FROM pages WHERE book_id=?", (bid,))}
        for pno in range(1, doc.page_count + 1):
            if pno not in have:
                con.execute("INSERT INTO pages(book_id,page,native) VALUES(?,?,?)",
                            (bid, pno, doc[pno - 1].get_text()))
        for seq, u in enumerate(units, 1):
            first = doc[u["start_page"] - 1].get_text()
            nl, voc, skill = header_fields(first)
            uid = f"{bid}-{seq:03d}"
            con.execute(
                "INSERT INTO units(id,book_id,seq,num,title,section,kind,start_page,end_page,"
                "new_language,vocabulary,new_skill) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                (uid, bid, seq, u["num"], u["title"], u["section"], u["kind"],
                 u["start_page"], u["end_page"], nl, voc, skill),
            )
        con.commit()
        log(f"catalog {bid}: {doc.page_count} pages, {len(units)} units, answers={answers}")


# -------------------------------------------------------------------- ocr
def _ocr_chunk(args: tuple[str, str, list[int]]) -> list[tuple[str, int, str]]:
    bid, path, pages = args
    doc = pymupdf.open(path)
    out = []
    for pno in pages:
        pix = doc[pno - 1].get_pixmap(dpi=200, colorspace=pymupdf.csGRAY)
        res = subprocess.run(
            ["tesseract", "stdin", "stdout", "-l", "eng", "--psm", "3"],
            input=pix.tobytes("png"), capture_output=True, timeout=120,
            env={**os.environ, "OMP_THREAD_LIMIT": "1"},
        )
        out.append((bid, pno, res.stdout.decode("utf-8", "replace")))
    return out


def stage_ocr(con: sqlite3.Connection, books_dir: Path, workers: int, only: set[str] | None) -> None:
    files = {bid: str(books_dir / rel) for bid, rel, *_ in BOOKS}
    todo = con.execute("SELECT book_id, page FROM pages WHERE ocr IS NULL ORDER BY book_id, page").fetchall()
    todo = [t for t in todo if not only or t[0] in only]
    if not todo:
        log("ocr: nothing to do")
        return
    chunks: list[tuple[str, str, list[int]]] = []
    for bid, pno in todo:
        if chunks and chunks[-1][0] == bid and len(chunks[-1][2]) < 12:
            chunks[-1][2].append(pno)
        else:
            chunks.append((bid, files[bid], [pno]))
    log(f"ocr: {len(todo)} pages in {len(chunks)} chunks, {workers} workers")
    done, t0 = 0, time.time()
    with mp.Pool(workers) as pool:
        for result in pool.imap_unordered(_ocr_chunk, chunks):
            con.executemany("UPDATE pages SET ocr=? WHERE book_id=? AND page=?",
                            [(txt, bid, pno) for bid, pno, txt in result])
            con.commit()
            done += len(result)
            if done % 120 < len(result):
                rate = done / (time.time() - t0)
                log(f"ocr: {done}/{len(todo)} pages, {rate:.1f} p/s, eta {(len(todo) - done) / rate / 60:.1f} min")
    log("ocr: done")


# ------------------------------------------------------------------ index
WORD = re.compile(r"[a-z0-9']+")


def _norm_words(s: str) -> list[str]:
    return WORD.findall(s.lower().replace("’", "'"))


def merge_text(native: str, ocr: str | None) -> str:
    native = native or ""
    if not ocr:
        return native.strip()
    nat = _norm_words(native)
    tri = {tuple(nat[i:i + 3]) for i in range(len(nat) - 2)}
    bi = {tuple(nat[i:i + 2]) for i in range(len(nat) - 1)}
    extra = []
    for line in ocr.splitlines():
        line = line.strip()
        letters = sum(ch.isalpha() for ch in line)
        words = [w for w in _norm_words(line) if len(w) > 1 or w in ("i", "a")]
        if len(words) < 2 or letters < 5 or letters / max(1, len(line)) < 0.6:
            continue
        grams = [tuple(words[i:i + 3]) for i in range(len(words) - 2)] or [tuple(words)]
        pool = tri if len(words) >= 3 else bi
        covered = sum(g in pool for g in grams) / len(grams)
        if covered < 0.5:
            extra.append(line)
    merged = native.strip()
    if extra:
        merged += "\n[OCR]\n" + "\n".join(extra)
    return merged


def stage_index(con: sqlite3.Connection, only: set[str] | None) -> None:
    rows = con.execute("SELECT book_id, page, native, ocr FROM pages").fetchall()
    rows = [r for r in rows if not only or r[0] in only]
    con.executemany("UPDATE pages SET merged=? WHERE book_id=? AND page=?",
                    [(merge_text(n, o), b, p) for b, p, n, o in rows])
    con.execute("DELETE FROM pages_fts")
    con.execute("INSERT INTO pages_fts(merged, book_id, page) SELECT merged, book_id, page FROM pages")
    con.execute("DELETE FROM units_fts")
    for uid, bid, title, s, e, nl, voc, sk, section in con.execute(
        "SELECT id, book_id, title, start_page, end_page, new_language, vocabulary, new_skill, section FROM units"
    ).fetchall():
        body = "\n".join(r[0] or "" for r in con.execute(
            "SELECT merged FROM pages WHERE book_id=? AND page BETWEEN ? AND ? ORDER BY page", (bid, s, e)))
        header = " | ".join(x for x in (section, nl, voc, sk) if x)
        con.execute("INSERT INTO units_fts(title, header, body, unit_id, book_id) VALUES(?,?,?,?,?)",
                    (title, header, body[:20000], uid, bid))
    map_answers(con)
    con.execute("INSERT OR REPLACE INTO meta VALUES('built_at', ?)", (time.strftime("%Y-%m-%d %H:%M"),))
    con.commit()
    log(f"index: {len(rows)} pages merged, FTS rebuilt")


def map_answers(con: sqlite3.Connection) -> None:
    """Find the answer-key page(s) for each numbered unit (exercise ids like 12.3)."""
    for bid, a0, a1 in con.execute(
        "SELECT id, answers_start, answers_end FROM books WHERE answers_start IS NOT NULL").fetchall():
        pages = con.execute("SELECT page, coalesce(ocr,'') || ' ' || coalesce(native,'') FROM pages "
                            "WHERE book_id=? AND page BETWEEN ? AND ? ORDER BY page", (bid, a0, a1)).fetchall()
        units = con.execute("SELECT id, num FROM units WHERE book_id=? AND num IS NOT NULL ORDER BY seq",
                            (bid,)).fetchall()
        firsts: dict[str, int] = {}
        for uid, num in units:
            pat = re.compile(rf"(?<![\d.]){num}\.\d{{1,2}}(?!\d)")
            for page, text in pages:
                if pat.search(text):
                    firsts[uid] = page
                    break
        ordered = [(uid, firsts.get(uid)) for uid, _ in units]
        for i, (uid, start) in enumerate(ordered):
            if not start:
                continue
            nxt = next((p for _, p in ordered[i + 1:] if p), start)
            end = min(max(start, nxt), start + 2)
            con.execute("UPDATE units SET answer_start=?, answer_end=? WHERE id=?", (start, end, uid))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--books-dir", default=str(DEFAULT_BOOKS_DIR))
    ap.add_argument("--stage", default="all", choices=["all", "catalog", "ocr", "index"])
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 4) // 2 - 1))
    ap.add_argument("--only", default="", help="comma-separated book ids")
    a = ap.parse_args()
    only = {x.strip() for x in a.only.split(",") if x.strip()} or None
    books_dir = Path(a.books_dir).resolve()
    con = connect()
    if a.stage in ("all", "catalog"):
        stage_catalog(con, books_dir, only)
    if a.stage in ("all", "ocr"):
        stage_ocr(con, books_dir, a.workers, only)
    if a.stage in ("all", "index"):
        stage_index(con, only)
    return 0


if __name__ == "__main__":
    sys.exit(main())
