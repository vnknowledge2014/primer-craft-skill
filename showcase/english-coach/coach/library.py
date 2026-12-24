"""Read-only access to data/library.db plus on-demand PDF page rendering."""
from __future__ import annotations

import os
import re
import sqlite3
import threading
import urllib.parse
from functools import lru_cache
from pathlib import Path

import pymupdf

DEFAULT_STUDY_BOOKS_DIR = Path.home() / "Documents" / "study-english" / "Books"
AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".ogg"}


def resolve_books_dir(app_dir: Path) -> Path:
    """Resolve PDF corpus root: BOOKS_DIR env -> ~/Documents/study-english/Books -> app parent."""
    env_dir = (os.environ.get("BOOKS_DIR") or "").strip()
    if env_dir:
        return Path(env_dir).expanduser().resolve()
    if DEFAULT_STUDY_BOOKS_DIR.is_dir():
        return DEFAULT_STUDY_BOOKS_DIR.resolve()
    return app_dir.parent.resolve()


def resolve_audio_dir(books_dir: Path) -> Path:
    """Resolve optional local MP3/M4A/WAV/OGG folder: AUDIO_DIR env -> <books_dir>/Audio."""
    env_dir = (os.environ.get("AUDIO_DIR") or "").strip()
    if env_dir:
        return Path(env_dir).expanduser().resolve()
    return (books_dir / "Audio").resolve()

STOP = set("""a an the to of and or in on at for with by from is are be been was were it its this that these
those you your i my me we our they their he she his her do does did not no yes can could will would should
using use talking about how what when where which who why more most some any other things thing""".split())


GENERIC = set("the a an using use with and of for in on about talking how what things more other your my".split())


def _stem(w: str) -> str:
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


def title_tokens(text: str) -> set[str]:
    return {_stem(w) for w in re.findall(r"[a-z]+", (text or "").lower()) if w not in GENERIC}


def fts_query(text: str, max_terms: int = 8) -> str:
    words = [w for w in re.findall(r"[a-zA-Z']+", (text or "").lower()) if len(w) > 2 and w not in STOP]
    words = list(dict.fromkeys(w.strip("'") for w in words if w.strip("'")))[:max_terms]
    return " OR ".join(f'"{w}"' for w in words)


class Library:
    def __init__(self, db_path: Path, books_dir: Path, cache_dir: Path):
        self.db_path = db_path
        self.books_dir = books_dir
        self.audio_dir = resolve_audio_dir(books_dir)
        self.cache_dir = cache_dir
        self._local = threading.local()
        self._render_lock = threading.Lock()
        self._docs: dict[str, pymupdf.Document] = {}
        self.books = {b["id"]: b for b in self._rows("SELECT * FROM books ORDER BY sort")}
        self._grammar_links: dict[str, str] | None = None

    # -- db helpers -------------------------------------------------------
    def _con(self) -> sqlite3.Connection:
        con = getattr(self._local, "con", None)
        if con is None:
            con = sqlite3.connect(f"file:{self.db_path}?mode=ro", uri=True)
            con.row_factory = sqlite3.Row
            self._local.con = con
        return con

    def _rows(self, sql: str, args: tuple = ()) -> list[dict]:
        return [dict(r) for r in self._con().execute(sql, args)]

    # -- catalog ------------------------------------------------------------
    def units(self, book_id: str) -> list[dict]:
        return self._rows("SELECT id, book_id, seq, num, title, section, kind, start_page, end_page, new_language, "
                          "vocabulary, new_skill FROM units WHERE book_id=? ORDER BY seq", (book_id,))

    @lru_cache(maxsize=1)
    def units_by_book(self) -> dict[str, list[dict]]:
        out: dict[str, list[dict]] = {}
        for u in self._rows("SELECT id, book_id, seq, num, title, kind, new_language FROM units ORDER BY book_id, seq"):
            out.setdefault(u["book_id"], []).append(u)
        return out

    def unit(self, unit_id: str) -> dict | None:
        rows = self._rows("SELECT * FROM units WHERE id=?", (unit_id,))
        if not rows:
            return None
        u = rows[0]
        u["book_title"] = self.books[u["book_id"]]["title"]
        return u

    def unit_brief(self, unit_id: str) -> dict | None:
        u = self.unit(unit_id)
        if not u:
            return None
        b = self.books[u["book_id"]]
        return {"id": u["id"], "title": u["title"], "num": u["num"], "kind": u["kind"], "book_id": u["book_id"],
                "book_title": b["title"], "track": b["track"], "cefr": b["cefr"], "new_language": u["new_language"]}

    def neighbors(self, unit: dict) -> tuple[str | None, str | None]:
        prev = self._rows("SELECT id FROM units WHERE book_id=? AND seq<? ORDER BY seq DESC LIMIT 1",
                          (unit["book_id"], unit["seq"]))
        nxt = self._rows("SELECT id FROM units WHERE book_id=? AND seq>? ORDER BY seq LIMIT 1",
                         (unit["book_id"], unit["seq"]))
        return (prev[0]["id"] if prev else None), (nxt[0]["id"] if nxt else None)

    def pair_unit(self, unit: dict) -> dict | None:
        """Course unit <-> matching practice-book unit (same number, same title)."""
        pair = self.books[unit["book_id"]].get("pair_id")
        if not pair:
            return None
        if unit["num"] is not None:
            rows = self._rows("SELECT id, title, start_page, end_page, answer_start, answer_end FROM units "
                              "WHERE book_id=? AND num=?", (pair, unit["num"]))
        else:
            rows = self._rows("SELECT id, title, start_page, end_page, answer_start, answer_end FROM units "
                              "WHERE book_id=? AND lower(title)=lower(?)", (pair, unit["title"]))
        if not rows:
            return None
        return {**rows[0], "book_id": pair, "book_title": self.books[pair]["title"]}

    def unit_text(self, unit: dict, max_chars: int = 9000) -> str:
        rows = self._rows("SELECT page, merged FROM pages WHERE book_id=? AND page BETWEEN ? AND ? ORDER BY page",
                          (unit["book_id"], unit["start_page"], unit["end_page"]))
        text = "\n".join(f"--- page {r['page']} ---\n{r['merged'] or ''}" for r in rows)
        return text[:max_chars]

    # -- search -------------------------------------------------------------
    def search_units(self, query: str, book_ids: list[str] | None = None, limit: int = 8) -> list[dict]:
        q = fts_query(query)
        if not q:
            return []
        sql = ("SELECT unit_id, book_id, title, snippet(units_fts, 2, '[', ']', '…', 12) AS snip, "
               "bm25(units_fts, 6.0, 3.0, 0.4) AS score FROM units_fts WHERE units_fts MATCH ?")
        args: list = [q]
        if book_ids:
            sql += f" AND book_id IN ({','.join('?' * len(book_ids))})"
            args += book_ids
        sql += " ORDER BY score LIMIT ?"
        args.append(limit)
        try:
            rows = self._rows(sql, tuple(args))
        except sqlite3.OperationalError:
            return []
        for r in rows:
            b = self.books[r["book_id"]]
            r["book_title"], r["track"], r["cefr"] = b["title"], b["track"], b["cefr"]
        return rows

    def search_pages(self, query: str, limit: int = 12) -> list[dict]:
        q = fts_query(query)
        if not q:
            return []
        try:
            rows = self._rows("SELECT book_id, page, snippet(pages_fts, 0, '[', ']', '…', 14) AS snip "
                              "FROM pages_fts WHERE pages_fts MATCH ? ORDER BY rank LIMIT ?", (q, limit))
        except sqlite3.OperationalError:
            return []
        for r in rows:
            r["book_title"] = self.books[r["book_id"]]["title"]
            unit = self._rows("SELECT id, title FROM units WHERE book_id=? AND ? BETWEEN start_page AND end_page "
                              "LIMIT 1", (r["book_id"], r["page"]))
            r["unit_id"] = unit[0]["id"] if unit else None
            r["unit_title"] = unit[0]["title"] if unit else None
        return rows

    def match_titles(self, query: str, book_ids: list[str], limit: int = 2) -> list[str]:
        """Rank unit titles by query coverage, then title specificity (fewest extra words)."""
        q = title_tokens(query)
        if not q:
            return []
        scored = []
        for b in book_ids:
            for u in self.units_by_book().get(b, []):
                t = title_tokens(u["title"])
                hit = len(q & t)
                if not t or not hit:
                    continue
                cover, specific = hit / len(q), hit / len(t)
                if cover > 0.5 or (cover == 0.5 and specific == 1.0):
                    scored.append((2 * cover + specific, -u["seq"], u["id"]))
        scored.sort(reverse=True)
        return [uid for *_, uid in scored[:limit]]

    def best_units(self, query: str, book_ids: list[str], limit: int = 2) -> list[str]:
        ids = self.match_titles(query, book_ids, limit)
        if len(ids) < limit:
            for h in self.search_units(query, book_ids, limit=limit + 2):
                if h["unit_id"] not in ids:
                    ids.append(h["unit_id"])
        return ids[:limit]

    def grammar_links(self) -> dict[str, str]:
        """Course unit -> closest Grammar Guide unit, matched on its 'New language' line."""
        if self._grammar_links is None:
            links: dict[str, str] = {}
            for u in self._rows("SELECT id, new_language FROM units WHERE new_language IS NOT NULL "
                                "AND book_id IN ('l1','l2','l3','l4','biz2')"):
                hit = self.match_titles(u["new_language"], ["gram"], limit=1)
                if hit:
                    links[u["id"]] = hit[0]
            self._grammar_links = links
        return self._grammar_links

    def books_status(self) -> dict:
        missing = [b["file"] for b in self.books.values() if not (self.books_dir / b["file"]).is_file()]
        return {
            "books_dir": str(self.books_dir),
            "books_found": len(self.books) - len(missing),
            "books_total": len(self.books),
            "missing_books": missing,
        }

    def _audio_roots_for_book(self, book_id: str) -> list[Path]:
        book = self.books.get(book_id)
        if not book:
            return []
        candidates: list[Path] = [self.audio_dir / book_id]
        title_l = (book.get("title") or "").strip().lower()
        if self.audio_dir.is_dir():
            for child in self.audio_dir.iterdir():
                if child.is_dir() and child.name.strip().lower() in (book_id.lower(), title_l):
                    candidates.append(child)
        parent_audio = self.books_dir / Path(book["file"]).parent / "Audio"
        candidates.append(parent_audio / book_id)
        if not (parent_audio / book_id).is_dir():
            candidates.append(parent_audio)
        seen: set[Path] = set()
        roots: list[Path] = []
        for c in candidates:
            if c.is_dir():
                r = c.resolve()
                if r not in seen:
                    seen.add(r)
                    roots.append(r)
        return roots

    def audio_status(self) -> dict:
        seen_files: set[Path] = set()
        scan_dirs: set[Path] = set()
        if self.audio_dir.is_dir():
            scan_dirs.add(self.audio_dir.resolve())
        for b in self.books.values():
            pa = self.books_dir / Path(b["file"]).parent / "Audio"
            if pa.is_dir():
                scan_dirs.add(pa.resolve())
        for d in scan_dirs:
            for p in d.rglob("*"):
                if p.is_file() and p.suffix.lower() in AUDIO_EXTS:
                    seen_files.add(p.resolve())
        return {"audio_dir": str(self.audio_dir), "audio_files_found": len(seen_files)}

    def unit_audio_tracks(self, unit: dict) -> dict:
        bid = unit["book_id"]
        roots = self._audio_roots_for_book(bid)
        all_tracks: list[dict] = []
        seen_rel: set[str] = set()
        for root in roots:
            files = sorted(
                (p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in AUDIO_EXTS),
                key=lambda p: p.relative_to(root).as_posix().lower(),
            )
            for p in files:
                rel = p.relative_to(root).as_posix()
                if rel in seen_rel:
                    continue
                seen_rel.add(rel)
                all_tracks.append({
                    "name": p.name,
                    "rel": rel,
                    "url": f"/api/audio/{bid}/{urllib.parse.quote(rel, safe='/')}",
                })
        num = unit.get("num")
        matched: list[dict] = []
        if num is not None:
            n = int(num)
            pat = re.compile(rf"(?:(?:unit|u)[\s_-]*0*{n}|(?<![0-9._-])0*{n})(?![0-9])")
            for t in all_tracks:
                stem = Path(t["name"]).stem.lower()
                stem = re.sub(r"(?:^|[^a-z0-9])(?:level|lv|book|grade)[\s_-]*\d+(?![0-9])", " ", stem)
                if pat.search(stem):
                    matched.append(t)
        return {
            "matched": matched,
            "fallback_book_tracks": all_tracks[:40],
            "book_tracks_total": len(all_tracks),
            "audio_dir": str(self.audio_dir / bid),
        }

    def resolve_audio_file(self, book_id: str, rel_path: str) -> Path:
        if book_id not in self.books or not rel_path or rel_path.startswith("/") or "\\" in rel_path:
            raise FileNotFoundError("Đường dẫn audio không hợp lệ")
        rel = Path(rel_path)
        if ".." in rel.parts or rel.suffix.lower() not in AUDIO_EXTS:
            raise FileNotFoundError("File audio không hợp lệ")
        for root in self._audio_roots_for_book(book_id):
            cand = (root / rel).resolve()
            if cand.is_relative_to(root) and cand.is_file():
                return cand
        raise FileNotFoundError(f"Không tìm thấy file audio: {rel_path}")

    # -- rendering ------------------------------------------------------------
    def page_image(self, book_id: str, page: int, width: int = 900) -> bytes:
        book = self.books.get(book_id)
        if not book or not (1 <= page <= book["page_count"]):
            raise KeyError(f"{book_id}:{page}")
        pdf_path = self.books_dir / book["file"]
        if not pdf_path.is_file():
            raise FileNotFoundError(f"Thiếu file PDF: {book['file']} trong {self.books_dir}")
        width = max(300, min(int(width), 1800)) // 100 * 100
        path = self.cache_dir / "pages" / book_id / f"{page}-{width}.jpg"
        if path.exists():
            return path.read_bytes()
        with self._render_lock:
            doc = self._docs.get(book_id)
            if doc is None:
                doc = pymupdf.open(pdf_path)
                self._docs[book_id] = doc
            pg = doc[page - 1]
            zoom = width / pg.rect.width
            pix = pg.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
            data = pix.tobytes("jpeg", jpg_quality=82)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return data
