"""Learner model: profile, Khan-style mastery, SM-2 cards, roadmap, today plan.

Pure functions (``next_state``, ``sm2``, ``build_roadmap``, ``plan_today``) hold
the rules and have no I/O, so tests can check them directly. ``LearnerStore``
persists state in data/learner.db (separate from the rebuildable library).
"""
from __future__ import annotations

import contextlib
import datetime as dt
import json
import re
import sqlite3
from pathlib import Path
from typing import Any, Iterable

SCHEMA_VERSION = 1
STATES = ["not_started", "attempted", "familiar", "proficient", "mastered"]

SCHEMA = """
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS mastery(
  unit_id TEXT PRIMARY KEY, state TEXT, attempts INT DEFAULT 0, best_score REAL,
  last_score REAL, opened_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS attempts(
  id INTEGER PRIMARY KEY, unit_id TEXT, kind TEXT, score REAL, total INT, correct INT,
  hints INT, seconds INT, created_at TEXT);
CREATE TABLE IF NOT EXISTS answers(
  id INTEGER PRIMARY KEY, attempt_id INT, unit_id TEXT, skill TEXT, qtype TEXT, prompt TEXT,
  expected TEXT, given TEXT, correct INT, hints INT, created_at TEXT);
CREATE TABLE IF NOT EXISTS cards(
  id INTEGER PRIMARY KEY, front TEXT, back TEXT, example TEXT, ipa TEXT, unit_id TEXT,
  source TEXT, ease REAL DEFAULT 2.5, interval INT DEFAULT 0, reps INT DEFAULT 0,
  lapses INT DEFAULT 0, due TEXT, created_at TEXT, UNIQUE(front, unit_id));
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, card_id INT, grade INT, created_at TEXT);
CREATE TABLE IF NOT EXISTS writings(
  id INTEGER PRIMARY KEY, task TEXT, text TEXT, feedback TEXT, cefr TEXT, errors INT, created_at TEXT);
CREATE TABLE IF NOT EXISTS errors(id INTEGER PRIMARY KEY, source TEXT, category TEXT, detail TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS ai_cache(
  key TEXT PRIMARY KEY, kind TEXT, unit_id TEXT, model TEXT, content TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS chats(
  id INTEGER PRIMARY KEY, mode TEXT, unit_id TEXT, title TEXT, messages TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS activity(day TEXT PRIMARY KEY, seconds INT DEFAULT 0);
"""

LEVELS = {
    "junior": {"label": "Thiếu nhi / mới bắt đầu", "spine": ["jr"]},
    "a1": {"label": "A1 – Mới bắt đầu (Cấp 1)", "spine": ["l1", "l2", "l3", "l4"]},
    "a2": {"label": "A2 – Sơ cấp (Cấp 2)", "spine": ["l2", "l3", "l4"]},
    "b1": {"label": "B1 – Trung cấp (Cấp 3)", "spine": ["l3", "l4"]},
    "b2": {"label": "B2 – Khá (Cấp 4)", "spine": ["l4"]},
}
GOALS = {
    "general": "Giao tiếp hằng ngày",
    "work": "Tiếng Anh công việc",
    "exam": "Thi chứng chỉ (IELTS/TOEIC)",
    "travel": "Du lịch",
}


# ------------------------------------------------------------ pure rules
def now() -> str:
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def today(offset_days: int = 0) -> str:
    return (dt.date.today() + dt.timedelta(days=offset_days)).isoformat()


def rank(state: str | None) -> int:
    return STATES.index(state) if state in STATES else 0


def next_state(current: str | None, score: float, hints: int, kind: str) -> str:
    """Khan ladder. Mastered needs an interleaved check after Proficient."""
    if kind == "mastery" and score >= 0.8 and rank(current) >= rank("proficient"):
        target = "mastered"
    elif score >= 0.8 and hints == 0:
        target = "proficient"
    elif score >= 0.6:
        target = "familiar"
    else:
        target = "attempted"
    return target if rank(target) > rank(current) else (current or "attempted")


def sm2(ease: float, interval: int, reps: int, grade: int) -> tuple[float, int, int]:
    """grade: 0 again, 1 hard, 2 good, 3 easy -> (ease, interval_days, reps)."""
    if grade <= 0:
        return max(1.3, ease - 0.2), 0, 0
    q = {1: 3, 2: 4, 3: 5}[min(grade, 3)]
    ease = max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    if reps == 0:
        interval = 1 if grade < 3 else 2
    elif reps == 1:
        interval = {1: 2, 2: 3, 3: 5}[grade]
    else:
        factor = {1: 0.8, 2: 1.0, 3: 1.3}[grade]
        interval = max(interval + 1, round(interval * ease * factor))
    return round(ease, 3), interval, reps + 1


SUPPLEMENTS = {
    # goal -> list of (book_id, every_n_core_units)
    "general": [("gram", 3), ("idioms", 6)],
    "work": [("biz1p", 3), ("gram", 4)],
    "exam": [("gram", 2), ("vocab", 4)],
    "travel": [("vocab", 3), ("phrasal", 6)],
}


def build_roadmap(profile: dict, units_by_book: dict[str, list[dict]], mastery: dict[str, str],
                  grammar_links: dict[str, str] | None = None, limit: int = 40,
                  priority_units: list[dict] | None = None) -> list[dict]:
    """Deterministic personal path: course spine + diagnostic gaps/topics + goal supplements + grammar links.

    units_by_book: book_id -> ordered units (dicts with id, kind, title).
    grammar_links: course unit id -> best grammar unit id.
    priority_units: optional list of {"unit_id", "phase": "gap"|"topic", "reason"} placed early.
    Returns upcoming steps (done ones skipped, at most `limit`).
    """
    level = profile.get("level") or "a1"
    goal = profile.get("goal") or "general"
    focus = set(profile.get("focus") or [])
    spine_books = LEVELS.get(level, LEVELS["a1"])["spine"]
    supplements = list(SUPPLEMENTS.get(goal, SUPPLEMENTS["general"]))
    if goal == "work" and level in ("b1", "b2"):
        supplements = [("biz2", 3), ("gram", 4)]
    if "vocab" in focus and all(b != "vocab" for b, _ in supplements):
        supplements.append(("vocab", 5))
    grammar_links = grammar_links or {}
    done = lambda uid: rank(mastery.get(uid)) >= rank("proficient")  # noqa: E731
    cursors = {b: 0 for b, _ in supplements}
    used: set[str] = set()
    steps: list[dict] = []
    core_count = 0
    valid_ids = {u["id"] for items in units_by_book.values() for u in items}
    prio_queue: list[dict] = []
    prio_seen: set[str] = set()
    for p in (priority_units or []):
        if not isinstance(p, dict):
            continue
        uid = str(p.get("unit_id") or "")
        if uid and uid in valid_ids and uid not in prio_seen and not done(uid):
            prio_seen.add(uid)
            prio_queue.append({
                "unit_id": uid,
                "phase": "topic" if p.get("phase") == "topic" else "gap",
                "reason": str(p.get("reason") or "Ưu tiên từ bài chẩn đoán"),
            })
        if len(prio_queue) >= 6:
            break
    prio_idx = 0

    def pop_priority() -> dict | None:
        nonlocal prio_idx
        while prio_idx < len(prio_queue):
            cand = prio_queue[prio_idx]
            prio_idx += 1
            if cand["unit_id"] not in used and not done(cand["unit_id"]):
                return cand
        return None

    def take_supplement(book: str) -> dict | None:
        items = units_by_book.get(book, [])
        while cursors[book] < len(items):
            u = items[cursors[book]]
            cursors[book] += 1
            if u["id"] not in used and not done(u["id"]) and u.get("kind") != "review":
                return u
        return None

    for book in spine_books:
        for u in units_by_book.get(book, []):
            if len(steps) >= limit:
                return steps
            core_count += 1
            if not done(u["id"]):
                steps.append({"unit_id": u["id"], "phase": "core", "reason": "Bài chính của giáo trình"})
                used.add(u["id"])
                if core_count == 1 or (core_count > 1 and core_count % 2 == 1):
                    pr = pop_priority()
                    if pr and len(steps) < limit:
                        used.add(pr["unit_id"])
                        steps.append(pr)
                g = grammar_links.get(u["id"])
                if g and g not in used and not done(g) and ("grammar" in focus or goal == "exam"):
                    steps.append({"unit_id": g, "phase": "grammar",
                                  "reason": f"Đào sâu ngữ pháp của bài “{u['title']}”"})
                    used.add(g)
            for book_s, every in supplements:
                if core_count % every == 0:
                    s = take_supplement(book_s)
                    if s and len(steps) < limit:
                        used.add(s["id"])
                        steps.append({"unit_id": s["id"], "phase": "supplement",
                                      "reason": f"Bổ trợ cho mục tiêu: {GOALS.get(goal, goal)}"})
    while prio_idx < len(prio_queue) and len(steps) < limit:
        pr = pop_priority()
        if pr:
            used.add(pr["unit_id"])
            steps.append(pr)
    return steps[:limit]


def plan_today(profile: dict, due_cards: int, roadmap: list[dict], weak: list[dict],
               minutes_done: int) -> list[dict]:
    """Fit today's tasks into the learner's daily minutes (estimates, not measured)."""
    budget = int(profile.get("daily_minutes") or 20)
    left = max(5, budget - minutes_done)
    tasks: list[dict] = []
    if due_cards:
        mins = max(2, min(10, round(due_cards * 0.4)))
        tasks.append({"kind": "review", "title": f"Ôn {due_cards} thẻ đến hạn", "minutes": mins})
        left -= mins
    if weak:
        w = weak[0]
        tasks.append({"kind": "gap", "title": f"Vá lỗ hổng: {w['skill']}", "minutes": 5,
                      "unit_id": w.get("unit_id"), "detail": f"Sai {w['misses']} lần gần đây"})
        left -= 5
    for step in roadmap:
        if left < 8 and any(t["kind"] == "unit" for t in tasks):
            break
        tasks.append({"kind": "unit", "title": "Học bài tiếp theo", "minutes": 15, "unit_id": step["unit_id"],
                      "detail": step["reason"]})
        left -= 15
        if len([t for t in tasks if t["kind"] == "unit"]) >= 3:
            break
    if "writing" in (profile.get("focus") or []):
        tasks.append({"kind": "writing", "title": "Viết 5 câu dùng cấu trúc vừa học", "minutes": 5})
    return tasks


def skill_to_query(skill: str) -> str:
    s = re.sub(r"^(vocab|grammar|skill):", "", skill or "")
    return re.sub(r"[-_/]+", " ", s).strip()


# ----------------------------------------------------------------- store
class LearnerStore:
    def __init__(self, path: Path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with self._tx() as con:
            con.executescript(SCHEMA)
            con.execute("INSERT OR IGNORE INTO settings VALUES('schema_version', ?)", (str(SCHEMA_VERSION),))

    def connect(self) -> sqlite3.Connection:
        con = sqlite3.connect(self.path, timeout=30)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA journal_mode=WAL")
        con.execute("PRAGMA busy_timeout=30000")
        return con

    @contextlib.contextmanager
    def _tx(self):
        con = self.connect()
        try:
            with con:
                yield con
        finally:
            con.close()

    # settings ----------------------------------------------------------
    def get(self, key: str, default: Any = None) -> Any:
        with self._tx() as con:
            row = con.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
        return json.loads(row[0]) if row else default

    def put(self, key: str, value: Any) -> None:
        with self._tx() as con:
            con.execute("INSERT OR REPLACE INTO settings VALUES(?,?)", (key, json.dumps(value, ensure_ascii=False)))

    def profile(self) -> dict:
        p = self.get("profile", {}) or {}
        if p.get("level"):
            p["level_label"] = LEVELS.get(p["level"], {}).get("label", p["level"])
        if p.get("goal"):
            p["goal_label"] = GOALS.get(p["goal"], p["goal"])
        return p

    def diagnostic(self) -> dict | None:
        d = self.get("diagnostic")
        return d if isinstance(d, dict) else None

    # mastery -----------------------------------------------------------
    def mastery_map(self) -> dict[str, str]:
        with self._tx() as con:
            return {r["unit_id"]: r["state"] for r in con.execute("SELECT unit_id, state FROM mastery")}

    def mark_opened(self, unit_id: str) -> None:
        with self._tx() as con:
            con.execute("INSERT INTO mastery(unit_id, state, opened_at, updated_at) VALUES(?,?,?,?) "
                        "ON CONFLICT(unit_id) DO UPDATE SET opened_at=excluded.opened_at",
                        (unit_id, "attempted", now(), now()))

    def record_attempt(self, unit_id: str, kind: str, items: list[dict], seconds: int) -> dict:
        total = len(items)
        correct = sum(1 for i in items if i.get("correct"))
        hints = sum(int(i.get("hints") or 0) for i in items)
        score = correct / total if total else 0.0
        with self._tx() as con:
            row = con.execute("SELECT state FROM mastery WHERE unit_id=?", (unit_id,)).fetchone()
            prev = row["state"] if row else None
            new = next_state(prev, score, hints, kind)
            cur = con.execute("INSERT INTO attempts(unit_id,kind,score,total,correct,hints,seconds,created_at) "
                              "VALUES(?,?,?,?,?,?,?,?)", (unit_id, kind, score, total, correct, hints, seconds, now()))
            aid = cur.lastrowid
            for i in items:
                con.execute("INSERT INTO answers(attempt_id,unit_id,skill,qtype,prompt,expected,given,correct,hints,"
                            "created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
                            (aid, unit_id, i.get("skill", ""), i.get("type", ""), i.get("prompt", "")[:400],
                             i.get("answer", "")[:200], str(i.get("given", ""))[:200], int(bool(i.get("correct"))),
                             int(i.get("hints") or 0), now()))
                if not i.get("correct"):
                    con.execute("INSERT INTO errors(source,category,detail,created_at) VALUES('quiz',?,?,?)",
                                (i.get("skill", "general"), i.get("prompt", "")[:200], now()))
                    front = i.get("prompt", "")[:300]
                    if i.get("type") == "order":
                        front = "Sắp xếp: " + front
                    self._add_card(con, front=front, back=i.get("answer", "")[:200],
                                   example=i.get("explain", "")[:300], ipa="", unit_id=unit_id, source="mistake")
            con.execute(
                "INSERT INTO mastery(unit_id,state,attempts,best_score,last_score,updated_at) VALUES(?,?,1,?,?,?) "
                "ON CONFLICT(unit_id) DO UPDATE SET state=excluded.state, attempts=mastery.attempts+1, "
                "best_score=max(coalesce(mastery.best_score,0), excluded.best_score), "
                "last_score=excluded.last_score, updated_at=excluded.updated_at",
                (unit_id, new, score, score, now()))
        return {"prev_state": prev or "not_started", "state": new, "score": score, "correct": correct,
                "total": total, "hints": hints}

    def weak_skills(self, days: int = 14, min_misses: int = 2, limit: int = 3) -> list[dict]:
        since = (dt.datetime.now() - dt.timedelta(days=days)).strftime("%Y-%m-%d %H:%M:%S")
        with self._tx() as con:
            rows = con.execute("SELECT category, count(*) n FROM errors WHERE created_at>=? AND category!='' "
                               "GROUP BY category HAVING n>=? ORDER BY n DESC LIMIT ?",
                               (since, min_misses, limit)).fetchall()
        return [{"skill": r["category"], "misses": r["n"]} for r in rows]

    # cards -------------------------------------------------------------
    def _add_card(self, con: sqlite3.Connection, front: str, back: str, example: str, ipa: str,
                  unit_id: str | None, source: str) -> bool:
        if not front.strip() or not back.strip():
            return False
        cur = con.execute("INSERT OR IGNORE INTO cards(front,back,example,ipa,unit_id,source,due,created_at) "
                          "VALUES(?,?,?,?,?,?,?,?)", (front.strip(), back.strip(), example, ipa, unit_id or "",
                                                      source, today(), now()))
        return cur.rowcount > 0

    def add_cards(self, cards: Iterable[dict], unit_id: str | None, source: str) -> int:
        added = 0
        with self._tx() as con:
            for c in cards:
                added += self._add_card(con, c.get("front", ""), c.get("back", ""), c.get("example", ""),
                                        c.get("ipa", ""), unit_id, source)
        return added

    def due_cards(self, limit: int = 50) -> list[dict]:
        with self._tx() as con:
            rows = con.execute("SELECT * FROM cards WHERE due<=? ORDER BY due, id LIMIT ?", (today(), limit))
            return [dict(r) for r in rows]

    def count_due(self) -> int:
        with self._tx() as con:
            return con.execute("SELECT count(*) FROM cards WHERE due<=?", (today(),)).fetchone()[0]

    def review_card(self, card_id: int, grade: int) -> dict:
        with self._tx() as con:
            c = con.execute("SELECT * FROM cards WHERE id=?", (card_id,)).fetchone()
            if not c:
                raise KeyError(card_id)
            ease, interval, reps = sm2(c["ease"], c["interval"], c["reps"], grade)
            lapses = c["lapses"] + (1 if grade == 0 else 0)
            due = today(interval)
            con.execute("UPDATE cards SET ease=?, interval=?, reps=?, lapses=?, due=? WHERE id=?",
                        (ease, interval, reps, lapses, due, card_id))
            con.execute("INSERT INTO reviews(card_id,grade,created_at) VALUES(?,?,?)", (card_id, grade, now()))
        return {"id": card_id, "due": due, "interval": interval}

    def list_cards(self) -> list[dict]:
        with self._tx() as con:
            return [dict(r) for r in con.execute("SELECT * FROM cards ORDER BY id DESC LIMIT 1000")]

    def delete_card(self, card_id: int) -> None:
        with self._tx() as con:
            con.execute("DELETE FROM cards WHERE id=?", (card_id,))

    # cache / writing / chats / activity --------------------------------
    def cache_get(self, key: str) -> dict | None:
        with self._tx() as con:
            r = con.execute("SELECT content, model, created_at FROM ai_cache WHERE key=?", (key,)).fetchone()
        return {"content": json.loads(r[0]), "model": r[1], "created_at": r[2]} if r else None

    def cached_unit_ids(self, kind: str = "interactive", lang: str | None = None) -> set[str]:
        with self._tx() as con:
            if lang:
                rows = con.execute(
                    "SELECT unit_id FROM ai_cache WHERE kind=? AND unit_id IS NOT NULL AND key LIKE ?",
                    (kind, f"{kind}:%:{lang}"),
                ).fetchall()
            else:
                rows = con.execute(
                    "SELECT unit_id FROM ai_cache WHERE kind=? AND unit_id IS NOT NULL",
                    (kind,),
                ).fetchall()
        return {r[0] for r in rows if r[0]}

    def cache_like(self, prefix: str) -> list[dict]:
        with self._tx() as con:
            rows = con.execute("SELECT key, content, model FROM ai_cache WHERE key LIKE ? ORDER BY created_at DESC",
                               (prefix + "%",)).fetchall()
        return [{"key": r[0], "content": json.loads(r[1]), "model": r[2]} for r in rows]

    def cache_put(self, key: str, kind: str, unit_id: str | None, model: str, content: Any) -> None:
        with self._tx() as con:
            con.execute("INSERT OR REPLACE INTO ai_cache VALUES(?,?,?,?,?,?)",
                        (key, kind, unit_id, model, json.dumps(content, ensure_ascii=False), now()))

    def save_writing(self, task: str, text: str, feedback: dict) -> int:
        errs = feedback.get("errors") or []
        with self._tx() as con:
            cur = con.execute("INSERT INTO writings(task,text,feedback,cefr,errors,created_at) VALUES(?,?,?,?,?,?)",
                              (task, text, json.dumps(feedback, ensure_ascii=False), feedback.get("cefr", ""),
                               len(errs), now()))
            for e in errs:
                con.execute("INSERT INTO errors(source,category,detail,created_at) VALUES('writing',?,?,?)",
                            (e.get("type", "other"), f"{e.get('original', '')} -> {e.get('fix', '')}"[:200], now()))
            return cur.lastrowid

    def writings(self, limit: int = 20) -> list[dict]:
        with self._tx() as con:
            rows = con.execute("SELECT * FROM writings ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        return [{**dict(r), "feedback": json.loads(r["feedback"] or "{}")} for r in rows]

    def save_chat(self, chat_id: int | None, mode: str, unit_id: str | None, messages: list[dict]) -> int:
        title = next((m["content"][:60] for m in messages if m["role"] == "user"), "Cuộc trò chuyện")
        with self._tx() as con:
            if chat_id:
                con.execute("UPDATE chats SET messages=?, updated_at=? WHERE id=?",
                            (json.dumps(messages, ensure_ascii=False), now(), chat_id))
                return chat_id
            cur = con.execute("INSERT INTO chats(mode,unit_id,title,messages,updated_at) VALUES(?,?,?,?,?)",
                              (mode, unit_id, title, json.dumps(messages, ensure_ascii=False), now()))
            return cur.lastrowid

    def get_chat(self, chat_id: int) -> dict | None:
        with self._tx() as con:
            r = con.execute("SELECT * FROM chats WHERE id=?", (chat_id,)).fetchone()
        return {**dict(r), "messages": json.loads(r["messages"])} if r else None

    def list_chats(self, limit: int = 30) -> list[dict]:
        with self._tx() as con:
            rows = con.execute("SELECT id, mode, unit_id, title, updated_at FROM chats ORDER BY updated_at DESC "
                               "LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]

    def delete_chat(self, chat_id: int) -> None:
        with self._tx() as con:
            con.execute("DELETE FROM chats WHERE id=?", (chat_id,))

    def add_activity(self, seconds: int) -> None:
        seconds = max(0, min(int(seconds), 300))
        with self._tx() as con:
            con.execute("INSERT INTO activity(day, seconds) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET "
                        "seconds=activity.seconds+excluded.seconds", (today(), seconds))

    def minutes_today(self) -> int:
        with self._tx() as con:
            r = con.execute("SELECT seconds FROM activity WHERE day=?", (today(),)).fetchone()
        return (r[0] if r else 0) // 60

    # stats ---------------------------------------------------------------
    def stats(self) -> dict:
        with self._tx() as con:
            days = [{"day": today(-i), "minutes": 0} for i in range(13, -1, -1)]
            act = {r[0]: r[1] for r in con.execute("SELECT day, seconds FROM activity WHERE day>=?", (today(-13),))}
            for d in days:
                d["minutes"] = act.get(d["day"], 0) // 60
            states = {r[0]: r[1] for r in con.execute("SELECT state, count(*) FROM mastery GROUP BY state")}
            acc = con.execute("SELECT count(*), sum(correct) FROM answers WHERE created_at>=?",
                              ((dt.datetime.now() - dt.timedelta(days=14)).strftime("%Y-%m-%d"),)).fetchone()
            skills = [dict(r) for r in con.execute(
                "SELECT skill, count(*) total, sum(correct) correct FROM answers WHERE created_at>=? AND skill!='' "
                "GROUP BY skill ORDER BY total DESC LIMIT 12",
                ((dt.datetime.now() - dt.timedelta(days=30)).strftime("%Y-%m-%d"),))]
            werr = [dict(r) for r in con.execute(
                "SELECT category, count(*) n FROM errors WHERE source='writing' GROUP BY category ORDER BY n DESC "
                "LIMIT 6")]
            cards = con.execute("SELECT count(*), sum(reps>0), sum(interval>=21) FROM cards").fetchone()
            reviews7 = con.execute("SELECT count(*) FROM reviews WHERE created_at>=?", (today(-6),)).fetchone()[0]
            writings = con.execute("SELECT count(*), group_concat(cefr) FROM (SELECT cefr FROM writings "
                                   "ORDER BY id DESC LIMIT 5)").fetchone()
        return {"days": days, "states": states,
                "answers_14d": acc[0] or 0, "accuracy_14d": round((acc[1] or 0) / acc[0], 2) if acc[0] else None,
                "skills": skills, "writing_errors": werr,
                "cards": {"total": cards[0] or 0, "learned": cards[1] or 0, "mature": cards[2] or 0,
                          "reviews_7d": reviews7},
                "writings": {"count": writings[0] or 0, "recent_cefr": (writings[1] or "").split(",")
                             if writings[1] else []}}
