"""Read-only access to data/library.db plus on-demand PDF page rendering."""
from __future__ import annotations

import os
import re
import sqlite3
import threading
import unicodedata
import urllib.parse
from functools import lru_cache
from pathlib import Path

import pymupdf

DEFAULT_STUDY_BOOKS_DIR = Path.home() / "Documents" / "study-english" / "Books"
AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".ogg"}
_NATURAL_RE = re.compile(r"(\d+)")
_PURE_NUM_RE = re.compile(r"^\d+$")
_DK_PREFIX_RE = re.compile(
    r"^(?:updated_)?(?:b[12]_[cp]|i_[cp]|a_[cp]|bus[12]_[cp]|vb|id|pv|jbc|jbpb|efeidic|efejdic|5we)_",
    re.I,
)
_ACCENT_SUFFIX_RE = re.compile(r"[_-](usuk|ukus|uk|us)(?:_(\d+))?$", re.I)
_ACCENT_DISPLAY = {"uk": "UK", "us": "US", "both": "UK/US"}
_PREFIX_UNIT_TMPL = r"^(?:updated_)?(?:b[12]_[cp]|i_[cp]|a_[cp]|bus[12]_[cp]|vb|id|pv|jbc|jbpb|efeidic)_0*{n}(?:[._]|$)"
_JR_DICT_TITLE_RE = re.compile(r"^\d+\s+")
_WEEK_RE = re.compile(r"^week\s+(\d+)$", re.I)
_W5_DAY_RE = re.compile(r"^wk(\d+)_day(\d+)_(\d+)$", re.I)


def _natural_key(text: str) -> tuple:
    return tuple(int(p) if p.isdigit() else p.lower() for p in _NATURAL_RE.split(text))


def _ascii_slug(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(ch for ch in norm if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]", "", stripped.lower())


def _detect_accent(rel_parts: tuple[str, ...], stem: str) -> str:
    m = _ACCENT_SUFFIX_RE.search(stem)
    if m:
        tag = m.group(1).lower()
        return "both" if tag in ("usuk", "ukus") else tag
    if rel_parts and rel_parts[0] in ("uk", "us"):
        return rel_parts[0]
    return ""


def _format_audio_label(stem: str, accent: str) -> str:
    s = _DK_PREFIX_RE.sub("", stem)
    variant = ""
    m = _ACCENT_SUFFIX_RE.search(s)
    if m:
        variant = m.group(2) or ""
        s = s[: m.start()]
    s = s.strip("_- ")
    wm = _W5_DAY_RE.match(s)
    if wm:
        body = f"Wk {int(wm.group(1))} · Day {int(wm.group(2))} · #{int(wm.group(3))}"
    elif re.fullmatch(r"day_(\d+)", s, re.I):
        body = f"Day {int(s.split('_', 1)[1])}"
    elif re.fullmatch(r"mon_(\d+)", s, re.I):
        body = f"Month {int(s.split('_', 1)[1])}"
    elif re.fullmatch(r"num_(\d+)", s, re.I):
        body = f"Number {int(s.split('_', 1)[1])}"
    else:
        body = s
        while True:
            nxt = re.sub(r"(^|[\s.])(\d+)_(\d+)", r"\1\2.\3", body)
            if nxt == body:
                break
            body = nxt
        body = re.sub(r"_+", " ", body).strip()
    if variant:
        body = f"{body} ({variant})"
    if not body:
        body = stem
    acc = _ACCENT_DISPLAY.get(accent, "")
    return f"{body} · {acc}" if acc else body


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
        self._con_lock = threading.Lock()
        self._cons: list[sqlite3.Connection] = []
        self._render_lock = threading.Lock()
        self._docs: dict[str, pymupdf.Document] = {}
        self.books = {b["id"]: b for b in self._rows("SELECT * FROM books ORDER BY sort")}
        self._grammar_links: dict[str, str] | None = None
        self._audio_lock = threading.Lock()
        self._audio_book_cache: dict[str, list[dict]] = {}
        self._audio_status_cache: dict | None = None

    # -- db helpers -------------------------------------------------------
    def _con(self) -> sqlite3.Connection:
        con = getattr(self._local, "con", None)
        if con is None:
            con = sqlite3.connect(f"file:{self.db_path}?mode=ro", uri=True)
            con.row_factory = sqlite3.Row
            self._local.con = con
            with self._con_lock:
                self._cons.append(con)
        return con

    def close(self) -> None:
        with self._con_lock:
            cons = list(self._cons)
            self._cons.clear()
        for con in cons:
            try:
                con.close()
            except sqlite3.Error:
                pass
        if hasattr(self._local, "con"):
            delattr(self._local, "con")
        with self._render_lock:
            docs = list(self._docs.values())
            self._docs.clear()
        for doc in docs:
            try:
                doc.close()
            except Exception:
                pass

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

    def pages_text(self, book_id: str, start_page: int, end_page: int, max_chars: int = 5500) -> str:
        rows = self._rows("SELECT page, merged FROM pages WHERE book_id=? AND page BETWEEN ? AND ? ORDER BY page",
                          (book_id, int(start_page), int(end_page)))
        text = "\n".join(f"--- page {r['page']} ---\n{r['merged'] or ''}" for r in rows)
        return text[:max_chars]

    def unit_text(self, unit: dict, max_chars: int = 9000) -> str:
        return self.pages_text(unit["book_id"], unit["start_page"], unit["end_page"], max_chars)

    def answer_text(self, unit: dict, max_chars: int = 5000, pair_unit: dict | None = None) -> str:
        """Extract printed official answer-key text for a unit (up to 4 pages)."""
        target = unit
        if not unit.get("answer_start") and pair_unit and pair_unit.get("answer_start"):
            target = pair_unit
        start = target.get("answer_start")
        end = target.get("answer_end") or start
        if not start:
            return ""
        end = min(int(end), int(start) + 3)
        bid = target.get("book_id") or unit["book_id"]
        rows = self._rows("SELECT page, merged FROM pages WHERE book_id=? AND page BETWEEN ? AND ? ORDER BY page",
                          (bid, int(start), end))
        text = "\n".join(f"--- answer page {r['page']} ---\n{r['merged'] or ''}" for r in rows)
        return text[:max_chars]

    def map_section_audio(self, unit: dict) -> dict:
        """Map matched DK audio tracks deterministically by section, item, and vocab word."""
        matched = self.unit_audio_tracks(unit)["matched"]
        by_section: dict[str, list[dict]] = {}
        by_item: dict[str, list[dict]] = {}
        by_word: dict[str, list[dict]] = {}
        std_re = re.compile(
            r"^(?:updated_)?(?:b[12]_[cp]|i_[cp]|a_[cp]|bus[12]_[cp]|vb|id|pv|jbc|jbpb)_(\d+)_(\d+)(?:_([a-z0-9]+))?",
            re.I,
        )
        dict_re = re.compile(r"^efeidic_(\d+)\.(\d+)(?:\.(\d+))?", re.I)
        jrdict_re = re.compile(r"^efejdic_([a-z0-9]+)_(.+)", re.I)
        jr5_re = re.compile(r"^5we_wk(\d+)_day(\d+)_(\d+)", re.I)
        jr5_misc_re = re.compile(r"^5we_(num|day|mon)_(\d+)", re.I)
        misc_label = {"num": "Numbers", "day": "Days", "mon": "Months"}
        for tr in matched:
            stem = Path(tr["name"]).stem.lower()
            stem = re.sub(r"[_-](?:usuk|ukus|uk|us)(?:_\d+)?$", "", stem)
            m = std_re.match(stem)
            if m:
                sec_key = f"{int(m.group(1))}.{int(m.group(2))}"
                by_section.setdefault(sec_key, []).append(tr)
                tok = (m.group(3) or "").lower()
                if tok:
                    if tok.isdigit():
                        by_item.setdefault(f"{sec_key}#{int(tok)}", []).append(tr)
                    elif tok == "eg":
                        by_item.setdefault(f"{sec_key}#eg", []).append(tr)
                    elif tok not in ("a", "b", "c", "d"):
                        slug = _ascii_slug(tok)
                        if slug:
                            by_word.setdefault(slug, []).append(tr)
                continue
            md = dict_re.match(stem)
            if md:
                sec_key = f"{int(md.group(1))}.{int(md.group(2))}"
                by_section.setdefault(sec_key, []).append(tr)
                tok = (md.group(3) or "").lower()
                if tok.isdigit():
                    num = int(tok)
                    by_item.setdefault(f"{sec_key}#{num}", []).append(tr)
                    by_item.setdefault(f"#{num}", []).append(tr)
                continue
            mjd = jrdict_re.match(stem)
            if mjd:
                letter_key = mjd.group(1).upper()
                by_section.setdefault(letter_key, []).append(tr)
                slug = _ascii_slug(mjd.group(2))
                if slug:
                    by_word.setdefault(slug, []).append(tr)
                continue
            m5 = jr5_re.match(stem)
            if m5:
                w, d, n = int(m5.group(1)), int(m5.group(2)), int(m5.group(3))
                by_section.setdefault(f"Day {d}", []).append(tr)
                by_section.setdefault(f"{w}.{d}", []).append(tr)
                by_item.setdefault(f"day{d}#{n}", []).append(tr)
                by_item.setdefault(f"{w}.{d}#{n}", []).append(tr)
                continue
            m5m = jr5_misc_re.match(stem)
            if m5m:
                kind = m5m.group(1).lower()
                n = int(m5m.group(2))
                label = misc_label.get(kind, kind)
                by_section.setdefault(label, []).append(tr)
                by_item.setdefault(f"#{n}", []).append(tr)
                by_item.setdefault(f"{kind}#{n}", []).append(tr)
        return {
            "by_section": by_section,
            "by_item": by_item,
            "by_word": by_word,
            "all": matched,
        }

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
                if child.is_dir() and not child.name.startswith("_") and child.name.strip().lower() in (book_id.lower(), title_l):
                    candidates.append(child)
        parent_dir = Path(book["file"]).parent
        if parent_dir != Path("."):
            parent_audio = self.books_dir / parent_dir / "Audio"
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

    def refresh_audio_index(self, book_id: str | None = None) -> None:
        with self._audio_lock:
            if book_id:
                self._audio_book_cache.pop(book_id, None)
            else:
                self._audio_book_cache.clear()
            self._audio_status_cache = None

    def _count_audio_dir(self, root_str: str) -> int:
        count = 0
        stack = [root_str]
        while stack:
            cur = stack.pop()
            try:
                with os.scandir(cur) as it:
                    for entry in it:
                        name = entry.name
                        if name.startswith("."):
                            continue
                        if entry.is_dir(follow_symlinks=False):
                            stack.append(entry.path)
                        elif entry.is_file(follow_symlinks=False):
                            dot_idx = name.rfind(".")
                            if dot_idx >= 0 and name[dot_idx:].lower() in AUDIO_EXTS:
                                count += 1
            except OSError:
                continue
        return count

    def _count_book_tracks(self, book_id: str) -> int:
        with self._audio_lock:
            cached = self._audio_book_cache.get(book_id)
            if cached is not None:
                return len(cached)
        total = 0
        for root in self._audio_roots_for_book(book_id):
            total += self._count_audio_dir(str(root))
        return total

    def _scan_book_tracks(self, book_id: str) -> list[dict]:
        with self._audio_lock:
            cached = self._audio_book_cache.get(book_id)
            if cached is not None:
                return cached
        tracks: list[dict] = []
        seen_rel: set[str] = set()
        for root in self._audio_roots_for_book(book_id):
            root_str = str(root)
            for dirpath, dirnames, filenames in os.walk(root_str):
                dirnames[:] = sorted((d for d in dirnames if not d.startswith(".")), key=_natural_key)
                rel_dir = os.path.relpath(dirpath, root_str)
                rel_dir_posix = "" if rel_dir == "." else rel_dir.replace(os.sep, "/")
                dir_parts = () if not rel_dir_posix else tuple(p.lower() for p in rel_dir_posix.split("/"))
                dir_num = int(dir_parts[0]) if dir_parts and _PURE_NUM_RE.fullmatch(dir_parts[0]) else None
                for fn in sorted(filenames, key=_natural_key):
                    if fn.startswith(".") or fn == ".DS_Store":
                        continue
                    dot_idx = fn.rfind(".")
                    if dot_idx < 0 or fn[dot_idx:].lower() not in AUDIO_EXTS:
                        continue
                    rel = f"{rel_dir_posix}/{fn}" if rel_dir_posix else fn
                    if rel in seen_rel:
                        continue
                    seen_rel.add(rel)
                    stem = fn[:dot_idx]
                    tracks.append({
                        "name": fn,
                        "rel": rel,
                        "_parts": dir_parts,
                        "_stem": stem,
                        "_stem_l": stem.lower(),
                        "_dir_num": dir_num,
                    })
        with self._audio_lock:
            self._audio_book_cache[book_id] = tracks
        return tracks

    def audio_status(self) -> dict:
        with self._audio_lock:
            if self._audio_status_cache is not None:
                return dict(self._audio_status_cache)
        by_book: dict[str, int] = {}
        total = 0
        ready = 0
        for bid in self.books:
            count = self._count_book_tracks(bid)
            by_book[bid] = count
            total += count
            if count > 0:
                ready += 1
        status = {
            "audio_dir": str(self.audio_dir),
            "audio_files_found": total,
            "audio_books_ready": ready,
            "audio_by_book": by_book,
        }
        with self._audio_lock:
            self._audio_status_cache = status
        return dict(status)

    def _public_track(self, book_id: str, t: dict) -> dict:
        parts = t["_parts"] + (t["name"].lower(),)
        accent = _detect_accent(parts, t["_stem"])
        return {
            "name": t["name"],
            "rel": t["rel"],
            "url": f"/api/audio/{book_id}/{urllib.parse.quote(t['rel'], safe='/')}",
            "accent": accent,
            "label": _format_audio_label(t["_stem"], accent),
        }

    def unit_audio_tracks(self, unit: dict, rescan: bool = False) -> dict:
        bid = unit["book_id"]
        if rescan:
            self.refresh_audio_index(bid)
        all_tracks = self._scan_book_tracks(bid)
        title = (unit.get("title") or "").strip()
        title_l = title.lower()
        seq = int(unit.get("seq") or 0)
        matched_raw: list[dict] = []
        target_num: int | None = None

        if bid == "jr5":
            wm = _WEEK_RE.match(title)
            if wm:
                wpat = re.compile(rf"^week\s*0*{int(wm.group(1))}$", re.I)
                matched_raw = [t for t in all_tracks if any(wpat.fullmatch(p) for p in t["_parts"])]
            elif title_l == "numbers":
                matched_raw = [t for t in all_tracks if "numbers" in t["_parts"]]
            elif "day" in title_l or "month" in title_l:
                matched_raw = [t for t in all_tracks if any(p in ("days", "months") for p in t["_parts"])]
        elif bid == "jrdict":
            if title_l == "the alphabet":
                matched_raw = [
                    t for t in all_tracks if any(p.startswith(("01 ", "02 ")) for p in t["_parts"])
                ]
            elif len(title) == 1 and title.isascii() and title.isalpha():
                pref = f"efejdic_{title_l}_"
                matched_raw = [t for t in all_tracks if t["_stem_l"].startswith(pref)]
            else:
                matched_raw = [
                    t for t in all_tracks if any(_JR_DICT_TITLE_RE.sub("", p) == title_l for p in t["_parts"])
                ]
        elif bid in ("jr", "jrp"):
            max_seq = 27 if bid == "jr" else 26
            if 1 <= seq <= max_seq:
                pref = f"{seq:02d} "
                matched_raw = [t for t in all_tracks if any(p.startswith(pref) for p in t["_parts"])]
        elif bid == "vocab":
            target_num = int(unit["num"]) if unit.get("num") is not None else (seq if seq > 0 else None)
        elif bid == "phrasal":
            if unit.get("num") is not None:
                target_num = int(unit["num"])
            elif 2 <= seq <= 57:
                target_num = seq - 1
            else:
                target_num = None
        else:
            target_num = int(unit["num"]) if unit.get("num") is not None else None

        if target_num is not None:
            n = int(target_num)
            pref_pat = re.compile(_PREFIX_UNIT_TMPL.format(n=n), re.I)
            legacy_pat = re.compile(rf"(?:(?:unit|u)[\s_-]*0*{n}|(?<![0-9._-])0*{n})(?![0-9])")
            for t in all_tracks:
                if t["_dir_num"] is not None:
                    if t["_dir_num"] == n:
                        matched_raw.append(t)
                    continue
                if pref_pat.search(t["_stem_l"]):
                    matched_raw.append(t)
                    continue
                cleaned = re.sub(r"(?:^|[^a-z0-9])(?:level|lv|book|grade)[\s_-]*\d+(?![0-9])", " ", t["_stem_l"])
                if legacy_pat.search(cleaned):
                    matched_raw.append(t)

        matched = [self._public_track(bid, t) for t in matched_raw]
        fallback = [] if matched else [self._public_track(bid, t) for t in all_tracks[:40]]
        accent_source = matched if matched else fallback
        accents = sorted({t["accent"] for t in accent_source if t["accent"]})
        return {
            "matched": matched,
            "fallback_book_tracks": fallback,
            "book_tracks_total": len(all_tracks),
            "audio_dir": str(self.audio_dir / bid),
            "accents": accents,
        }

    def resolve_audio_file(self, book_id: str, rel_path: str) -> Path:
        if book_id not in self.books or not rel_path or rel_path.startswith("/") or "\\" in rel_path:
            raise FileNotFoundError("Đường dẫn audio không hợp lệ")
        variants = list(dict.fromkeys((
            rel_path,
            unicodedata.normalize("NFC", rel_path),
            unicodedata.normalize("NFD", rel_path),
        )))
        valid_rels: list[Path] = []
        for v in variants:
            rel = Path(v)
            if ".." in rel.parts or rel.suffix.lower() not in AUDIO_EXTS:
                continue
            valid_rels.append(rel)
        if not valid_rels:
            raise FileNotFoundError("File audio không hợp lệ")
        for root in self._audio_roots_for_book(book_id):
            for rel in valid_rels:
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
            tmp = path.with_suffix(f".{threading.get_ident()}.tmp")
            tmp.write_bytes(data)
            os.replace(tmp, path)
        return data
