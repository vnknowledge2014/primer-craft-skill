"""100% offline, book-grounded fallback generators when Ollama is unavailable.

Pure Python stdlib. Every lesson brief, quiz item, and writing check matches
the exact schema consumed by the web UI, with 3-tier Socratic hints on every
quiz question and zero external network calls.
"""
from __future__ import annotations

import re
from typing import Any

from coach import ai

STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by", "from",
    "is", "are", "am", "was", "were", "be", "been", "being", "it", "its", "this", "that", "these",
    "those", "you", "your", "my", "our", "their", "his", "her", "we", "they", "he", "she", "i",
    "not", "no", "yes", "do", "does", "did", "can", "will", "would", "should", "could", "have",
    "has", "had", "very", "too", "also", "then", "than", "here", "there", "more", "some", "any",
}

DISTRACTORS = {
    "is": ["are", "am", "be"],
    "are": ["is", "am", "was"],
    "am": ["is", "are", "be"],
    "was": ["were", "is", "are"],
    "were": ["was", "is", "are"],
    "do": ["does", "did", "are"],
    "does": ["do", "did", "is"],
    "did": ["do", "does", "was"],
    "have": ["has", "had", "do"],
    "has": ["have", "had", "does"],
    "a": ["an", "the", "some"],
    "an": ["a", "the", "some"],
    "the": ["a", "an", "this"],
    "in": ["on", "at", "to"],
    "on": ["in", "at", "for"],
    "at": ["in", "on", "by"],
    "to": ["for", "at", "in"],
    "for": ["to", "with", "at"],
}

ESL_RULES: list[tuple[re.Pattern[str], str, str, str]] = [
    (re.compile(r"(?<![A-Za-z'])i(?![A-Za-z'])"), "I", "spelling",
     "Đại từ ngôi thứ nhất 'I' luôn viết hoa."),
    (re.compile(r"\b(he|she|it)\s+don't\b", re.I), r"\1 doesn't", "agreement",
     "Ngôi thứ ba số ít (he/she/it) dùng 'doesn't', không dùng 'don't'."),
    (re.compile(r"\bI\s+am\s+agree\b", re.I), "I agree", "word-choice",
     "'Agree' là động từ thường, không đi với 'am'."),
    (re.compile(r"\bmore\s+better\b", re.I), "better", "word-choice",
     "'Better' đã là dạng so sánh hơn của 'good', bỏ 'more'."),
    (re.compile(r"\binformations\b", re.I), "information", "plural",
     "'Information' là danh từ không đếm được, không thêm 's'."),
    (re.compile(r"\badvices\b", re.I), "advice", "plural",
     "'Advice' là danh từ không đếm được, không thêm 's'."),
    (re.compile(r"\b([A-Za-z]+)\s+\1\b", re.I), r"\1", "other",
     "Có từ bị lặp liên tiếp, hãy bỏ một từ."),
]


def _clean_text(text: str) -> str:
    out_lines = []
    for raw in (text or "").splitlines():
        line = raw.strip()
        if not line or line.startswith("--- page") or line == "[OCR]":
            continue
        if re.match(r"^(key language|new language|new skill|vocabulary|listen to|read the|match the|fill in)\b",
                    line, re.I):
            continue
        if re.match(r"^\d+[\.)\s]*$", line):
            continue
        line = re.sub(r"^\s*\d{1,2}\.\d{1,2}\s*", "", line)
        line = re.sub(r"\s+", " ", line.replace("’", "'").replace("“", '"').replace("”", '"')).strip()
        if line:
            out_lines.append(line)
    return "\n".join(out_lines)


def _extract_sentences(text: str, limit: int = 16) -> list[str]:
    cleaned = _clean_text(text)
    candidates: list[str] = []
    seen: set[str] = set()
    for chunk in re.split(r"\n+|(?<=[.!?])\s+", cleaned):
        s = chunk.strip(" -•*\"'")
        if not re.match(r"^[A-Z][A-Za-z0-9 ,'\-]{8,120}[.?]$", s):
            continue
        if any(bad in s for bad in ("___", "page ", "DK", "©", "www.", "http")):
            continue
        words = s.split()
        if not (4 <= len(words) <= 15):
            continue
        if sum(ch.isdigit() for ch in s) > 2:
            continue
        key = s.lower()
        if key not in seen:
            seen.add(key)
            candidates.append(s)
        if len(candidates) >= limit:
            break
    return candidates


def _extract_vocab(unit: dict, sentences: list[str], limit: int = 8) -> list[dict]:
    items: list[dict] = []
    seen: set[str] = set()
    raw_vocab = unit.get("vocabulary") or ""
    for part in re.split(r"[,;·|]+", raw_vocab):
        term = part.strip(" .:")
        if 2 <= len(term) <= 40 and term.lower() not in seen:
            seen.add(term.lower())
            ex = next((s for s in sentences if term.lower() in s.lower()), f"Look at this term: {term}.")
            items.append({
                "word": term,
                "ipa": "",
                "pos": "phrase" if " " in term else "vocab",
                "meaning": "Từ vựng trọng tâm của bài (bật AI để dịch & giải thích chi tiết)",
                "example": ex,
            })
            if len(items) >= limit:
                return items
    for s in sentences:
        for w in re.findall(r"[A-Za-z][A-Za-z'\-]{3,}", s):
            wl = w.lower()
            if wl in STOPWORDS or wl in seen:
                continue
            seen.add(wl)
            items.append({
                "word": w,
                "ipa": "",
                "pos": "word",
                "meaning": "Xuất hiện trong trang sách bài này (xem ngữ cảnh câu ví dụ)",
                "example": s,
            })
            if len(items) >= limit:
                return items
    return items


def _socratic_hints(answer: str, skill: str, qtype: str) -> list[str]:
    first = answer.split()[0] if answer.split() else answer
    if qtype == "order":
        head = " ".join(answer.split()[:2])
        return [
            "Xác định chủ ngữ và động từ chính của câu trước khi ghép.",
            f"Thử đọc to từng cụm liên quan đến '{skill}'.",
            f"Câu hoàn chỉnh bắt đầu bằng: \"{head}…\".",
        ]
    return [
        "Đọc kỹ các từ đứng ngay trước và sau chỗ trống để tìm manh mối.",
        f"Kiểm tra mẫu câu trọng tâm '{skill}' trên trang sách gốc.",
        f"Từ đúng có {len(answer)} ký tự và bắt đầu bằng chữ '{first[0]}'.",
    ]


def _pick_distractors(word: str, pool: list[str]) -> list[str]:
    wl = word.lower()
    if wl in DISTRACTORS:
        cands = DISTRACTORS[wl]
    else:
        cands = [w for w in pool if w.lower() != wl and abs(len(w) - len(word)) <= 4]
    out: list[str] = [word]
    for c in cands:
        if all(c.lower() != x.lower() for x in out):
            out.append(c)
        if len(out) == 4:
            break
    for filler in ("time", "work", "good", "make", "today", "house"):
        if len(out) == 4:
            break
        if all(filler.lower() != x.lower() for x in out):
            out.append(filler)
    return out


def _pick_target_word(sentence: str) -> str | None:
    words = [w.strip(".,?!'\"") for w in sentence.split()]
    for w in words:
        if w.lower() in DISTRACTORS and w.islower():
            return w
    for w in words:
        if len(w) >= 4 and w.isalpha() and w.islower() and w.lower() not in STOPWORDS:
            return w
    return None


def offline_lesson(unit: dict, text: str, profile: dict | None = None) -> dict:
    """Build a structured study brief straight from unit metadata and book text."""
    title = unit.get("title") or "Bài học"
    sentences = _extract_sentences(text, limit=12)
    nl = unit.get("new_language") or title
    ns = unit.get("new_skill") or "Đọc hiểu và lặp lại các mẫu câu trong trang sách."
    summary = (
        f"Chế độ offline trích trực tiếp từ sách gốc: bài \"{title}\" tập trung vào {nl}. "
        "Hãy đọc to các câu ví dụ bên dưới kết hợp xem trang sách bên trái."
    )
    key_points: list[dict[str, Any]] = [
        {
            "point": f"Trọng tâm bài học: {nl}",
            "pattern": unit.get("book_title") or "English for Everyone",
            "examples": sentences[:3] or [f"Unit focus: {title}."],
        },
        {
            "point": f"Kỹ năng thực hành: {ns}",
            "pattern": "Đọc → Nhắc lại → Tự đặt 1 câu của riêng bạn",
            "examples": sentences[3:6] or sentences[:2] or [f"Practice speaking about: {title}."],
        },
    ]
    if unit.get("vocabulary"):
        key_points.append({
            "point": "Chủ điểm từ vựng trong sách",
            "pattern": str(unit["vocabulary"]),
            "examples": sentences[6:8] or sentences[:2],
        })
    vocab = _extract_vocab(unit, sentences, limit=8)
    mistakes = [{
        "wrong": "Chỉ đọc lướt qua mà không đọc to mẫu câu",
        "right": "Đọc to từng ví dụ 2 lần và tự thay 1 từ mới",
        "why": "Lặp lại chủ động giúp não chuyển kiến thức từ trí nhớ ngắn hạn sang dài hạn.",
    }]
    goal = (profile or {}).get("goal_label") or "mục tiêu cá nhân"
    tip = (
        f"Bạn đang ở chế độ offline nên nội dung lấy 100% từ sách gốc. "
        f"Hãy đặt 2 câu về {goal} theo mẫu \"{nl}\"; khi bật Ollama, bấm 'Tạo lại' để nhận giải thích AI."
    )
    brief = ai.clean_lesson({
        "summary": summary,
        "key_points": key_points,
        "vocabulary": vocab,
        "common_mistakes": mistakes,
        "personal_tip": tip,
    })
    brief["offline_fallback"] = True
    return brief


def offline_quiz(unit: dict, text: str, count: int = 6,
                 mixed_with: list[dict] | None = None,
                 mixed_texts: dict[str, str] | None = None) -> list[dict]:
    """Generate book-grounded practice items with 3-tier Socratic hints."""
    skill = re.sub(r"[^a-z0-9]+", "-", (unit.get("new_language") or unit.get("title") or "unit").lower()).strip("-")
    skill = (skill or "unit")[:36]
    unit_sents = _extract_sentences(text, limit=14)
    pool_words = list(dict.fromkeys(
        w for s in unit_sents for w in re.findall(r"[A-Za-z]{4,}", s) if w.lower() not in STOPWORDS
    ))
    raw_items: list[dict[str, Any]] = []

    sources: list[tuple[str, str, list[str]]] = [(unit.get("title") or "unit", skill, unit_sents)]
    if mixed_with and mixed_texts:
        for mu in mixed_with:
            mt = mixed_texts.get(mu["id"], "")
            mskill = re.sub(r"[^a-z0-9]+", "-", (mu.get("title") or "review").lower()).strip("-")[:32] or "review"
            sources.append((mu.get("title") or "review", mskill, _extract_sentences(mt, limit=4)))

    sent_idx = 0
    for src_title, src_skill, sents in sources:
        for s in sents:
            if len(raw_items) >= count:
                break
            target = _pick_target_word(s)
            slot = sent_idx % 3
            sent_idx += 1
            if slot == 0 and target:
                prompt = re.sub(rf"\b{re.escape(target)}\b", "___", s, count=1)
                opts = _pick_distractors(target, pool_words)
                # Deterministic rotation so answer isn't always first option
                rot = sent_idx % len(opts)
                opts = opts[rot:] + opts[:rot]
                raw_items.append({
                    "type": "mcq",
                    "prompt": prompt,
                    "options": opts,
                    "answer": target,
                    "hints": _socratic_hints(target, src_skill, "mcq"),
                    "explain": f"Câu gốc trong sách ({src_title}): \"{s}\"",
                    "skill": src_skill,
                })
            elif slot == 1 and target:
                prompt = re.sub(rf"\b{re.escape(target)}\b", "___", s, count=1)
                raw_items.append({
                    "type": "cloze",
                    "prompt": prompt,
                    "answer": target,
                    "accept": [target, target.lower()],
                    "hints": _socratic_hints(target, src_skill, "cloze"),
                    "explain": f"Câu gốc trong sách ({src_title}): \"{s}\"",
                    "skill": src_skill,
                })
            else:
                words = [w.strip(".,?!") for w in s.split() if w.strip(".,?!")]
                if 4 <= len(words) <= 10:
                    scrambled = list(reversed(words[1:])) + [words[0]]
                    if scrambled == words and len(words) >= 2:
                        scrambled[0], scrambled[-1] = scrambled[-1], scrambled[0]
                    raw_items.append({
                        "type": "order",
                        "prompt": " / ".join(scrambled),
                        "answer": s,
                        "hints": _socratic_hints(s, src_skill, "order"),
                        "explain": f"Trật tự câu đúng từ sách ({src_title}): \"{s}\"",
                        "skill": src_skill,
                    })

    # Sparse-unit safeguard: synthesize grounded metadata MCQ items so clean_quiz yields >= 3 items
    title = unit.get("title") or "This unit"
    fallback_bank = [
        {
            "type": "mcq",
            "prompt": f"Which topic does Unit \"{title}\" focus on?",
            "options": [
                unit.get("new_language") or title,
                "Ancient Roman history",
                "Quantum mechanics equations",
                "Marine biology taxonomy",
            ],
            "answer": unit.get("new_language") or title,
            "hints": _socratic_hints(unit.get("new_language") or title, skill, "mcq"),
            "explain": f"Bài \"{title}\" trong sách {unit.get('book_title', '')} dạy chủ điểm này.",
            "skill": skill,
        },
        {
            "type": "mcq",
            "prompt": "Which habit turns passive reading into active mastery?",
            "options": [
                "Read aloud and build your own sentence",
                "Close the book without checking",
                "Skip all practice questions",
                "Copy text without reading",
            ],
            "answer": "Read aloud and build your own sentence",
            "hints": [
                "Cách nào buộc não phải tự nhớ và tạo ra ngôn ngữ?",
                "Chọn hành động chủ động thay vì chỉ nhìn thụ động.",
                "Đáp án bắt đầu bằng cụm 'Read aloud'.",
            ],
            "explain": "Đọc to và tự đặt câu là thực hành chủ động giúp ghi nhớ lâu hơn.",
            "skill": "study-habit",
        },
        {
            "type": "mcq",
            "prompt": "When should a learner use hints during practice?",
            "options": [
                "After thinking first, step by step",
                "Before reading the prompt",
                "Never read the book pages",
                "Guess randomly ten times",
            ],
            "answer": "After thinking first, step by step",
            "hints": [
                "Nên tự suy nghĩ trước hay xem gợi ý ngay lập tức?",
                "Gợi ý giúp bạn tự tìm ra đáp án theo từng bước.",
                "Đáp án bắt đầu bằng từ 'After'.",
            ],
            "explain": "Thử tự trả lời trước khi mở gợi ý giúp não củng cố đường mòn ghi nhớ.",
            "skill": "study-habit",
        },
    ]
    for fb in fallback_bank:
        if len(ai.clean_quiz({"questions": raw_items}, limit=count)) >= min(3, count):
            break
        raw_items.append(fb)

    return ai.clean_quiz({"questions": raw_items}, limit=count)


def offline_writing_check(text: str, task: str = "") -> dict:
    """Deterministic ESL heuristic writing check when Ollama is offline."""
    src = (text or "").strip()
    corrected = src
    errors: list[dict[str, str]] = []

    for pat, repl, cat, explain in ESL_RULES:
        for m in list(pat.finditer(corrected))[:4]:
            orig = m.group(0)
            fixed = pat.sub(repl, orig)
            if fixed != orig:
                errors.append({"original": orig, "fix": fixed, "type": cat, "explain": explain})
        corrected = pat.sub(repl, corrected)

    # Capitalize sentence starts after . ! ?
    def _cap_after(m: re.Match[str]) -> str:
        ch = m.group(2)
        errors.append({
            "original": m.group(0),
            "fix": m.group(1) + ch.upper(),
            "type": "punctuation",
            "explain": "Viết hoa chữ cái đầu câu mới sau dấu chấm/hỏi/chấm than.",
        })
        return m.group(1) + ch.upper()

    corrected = re.sub(r"([.!?]\s+)([a-z])", _cap_after, corrected)
    if corrected and corrected[0].islower():
        errors.append({
            "original": corrected[0],
            "fix": corrected[0].upper(),
            "type": "punctuation",
            "explain": "Viết hoa chữ cái đầu tiên của câu.",
        })
        corrected = corrected[0].upper() + corrected[1:]
    if corrected and corrected[-1] not in ".!?":
        errors.append({
            "original": corrected[-8:],
            "fix": corrected[-8:] + ".",
            "type": "punctuation",
            "explain": "Thêm dấu chấm (.) hoặc dấu hỏi (?) kết thúc câu.",
        })
        corrected += "."

    words = corrected.split()
    sents = [s for s in re.split(r"[.!?]+", corrected) if s.strip()]
    avg_len = len(words) / max(1, len(sents))
    if len(words) < 15:
        cefr = "A1 (ước lượng offline)"
    elif avg_len < 10:
        cefr = "A2 (ước lượng offline)"
    elif avg_len < 16:
        cefr = "B1 (ước lượng offline)"
    else:
        cefr = "B2 (ước lượng offline)"

    return {
        "cefr": cefr,
        "corrected": corrected,
        "errors": errors[:12],
        "better_version": corrected,
        "praise": f"Bạn đã viết {len(words)} từ cho đề bài \"{task or 'tự do'}\". Rất tốt khi duy trì luyện tập ngay cả khi offline!",
        "next_step": "Kiểm tra nhanh lỗi cơ bản xong rồi bật Ollama để nhận sửa ngữ pháp chuyên sâu và câu viết tự nhiên hơn.",
        "offline_fallback": True,
    }
