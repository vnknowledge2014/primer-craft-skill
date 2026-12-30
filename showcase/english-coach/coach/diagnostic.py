"""Pure diagnostic engine: adaptive CAT placement, real DK audio listening,
offline /grill-me interview, contextual prompts, and multi-skill evaluation.

Zero file/network I/O in the scoring and CAT rules so unit tests can exercise
every branch deterministically.
"""
from __future__ import annotations

import re
from typing import Any

from coach import offline

CEFR_ORDER = ["a1", "a2", "b1", "b2"]
CEFR_WEIGHT = {"a1": 1, "a2": 2, "b1": 3, "b2": 4}
CEFR_BY_WEIGHT = {1: "a1", 2: "a2", 3: "b1", 4: "b2"}

# 24 curated, unambiguous 4-option items (6 per CEFR band: 3 grammar + 3 vocab).
PLACEMENT_BANK: list[dict[str, Any]] = [
    # --- A1 ---
    {
        "id": "a1-g1", "cefr": "a1", "dim": "grammar", "skill": "to-be",
        "prompt": "My sister ___ a nurse at a local hospital.",
        "options": ["is", "are", "am", "be"], "answer_idx": 0,
        "explain": "Chủ ngữ số ít 'My sister' đi với động từ 'to be' là 'is'.",
    },
    {
        "id": "a1-g2", "cefr": "a1", "dim": "grammar", "skill": "present-simple",
        "prompt": "___ your friends live near the train station?",
        "options": ["Do", "Does", "Are", "Is"], "answer_idx": 0,
        "explain": "Câu hỏi hiện tại đơn với chủ ngữ số nhiều 'your friends' và động từ thường 'live' dùng trợ động từ 'Do'.",
    },
    {
        "id": "a1-g3", "cefr": "a1", "dim": "grammar", "skill": "articles",
        "prompt": "I always eat ___ apple with my breakfast.",
        "options": ["an", "a", "the", "some"], "answer_idx": 0,
        "explain": "'Apple' là danh từ đếm được số ít bắt đầu bằng nguyên âm nên dùng 'an'.",
    },
    {
        "id": "a1-v1", "cefr": "a1", "dim": "vocab", "skill": "daily-vocab",
        "prompt": "I usually ___ up at 6:30 in the morning.",
        "options": ["wake", "take", "make", "give"], "answer_idx": 0,
        "explain": "Cụm động từ cố định cho việc thức dậy là 'wake up'.",
    },
    {
        "id": "a1-v2", "cefr": "a1", "dim": "vocab", "skill": "daily-vocab",
        "prompt": "Can I have a ___ of water, please?",
        "options": ["glass", "plate", "spoon", "box"], "answer_idx": 0,
        "explain": "Nước uống đựng trong ly/cốc dùng 'a glass of water'.",
    },
    {
        "id": "a1-v3", "cefr": "a1", "dim": "vocab", "skill": "prepositions",
        "prompt": "The meeting starts ___ 9:00 AM every Monday.",
        "options": ["at", "in", "on", "to"], "answer_idx": 0,
        "explain": "Giờ cụ thể (9:00 AM) đi với giới từ 'at'.",
    },
    # --- A2 ---
    {
        "id": "a2-g1", "cefr": "a2", "dim": "grammar", "skill": "past-simple",
        "prompt": "We ___ to Da Nang for our holiday last summer.",
        "options": ["went", "go", "have gone", "were go"], "answer_idx": 0,
        "explain": "Mốc thời gian đã kết thúc 'last summer' dùng quá khứ đơn: 'go' → 'went'.",
    },
    {
        "id": "a2-g2", "cefr": "a2", "dim": "grammar", "skill": "comparatives",
        "prompt": "This laptop is ___ than my old one.",
        "options": ["lighter", "more light", "lightest", "the lightest"], "answer_idx": 0,
        "explain": "Tính từ ngắn 'light' ở dạng so sánh hơn với 'than' thêm '-er': 'lighter'.",
    },
    {
        "id": "a2-g3", "cefr": "a2", "dim": "grammar", "skill": "past-continuous",
        "prompt": "I ___ dinner when my friend called me.",
        "options": ["was cooking", "cooked", "cook", "am cooking"], "answer_idx": 0,
        "explain": "Hành động đang diễn ra trong quá khứ bị hành động khác cắt ngang dùng quá khứ tiếp diễn 'was cooking'.",
    },
    {
        "id": "a2-v1", "cefr": "a2", "dim": "vocab", "skill": "prepositions",
        "prompt": "My brother is very interested ___ photography.",
        "options": ["in", "on", "at", "with"], "answer_idx": 0,
        "explain": "Cấu trúc cố định: 'interested in + danh từ/V-ing'.",
    },
    {
        "id": "a2-v2", "cefr": "a2", "dim": "vocab", "skill": "business-vocab",
        "prompt": "Please check your ___ for the invoice I sent.",
        "options": ["inbox", "receipt", "wallet", "shelf"], "answer_idx": 0,
        "explain": "Hóa đơn gửi qua email nằm trong hộp thư đến ('inbox').",
    },
    {
        "id": "a2-v3", "cefr": "a2", "dim": "vocab", "skill": "daily-vocab",
        "prompt": "Could you ___ me the way to the nearest subway?",
        "options": ["tell", "speak", "talk", "say"], "answer_idx": 0,
        "explain": "Chỉ đường dùng cụm tự nhiên 'tell someone the way'.",
    },
    # --- B1 ---
    {
        "id": "b1-g1", "cefr": "b1", "dim": "grammar", "skill": "present-perfect",
        "prompt": "She ___ in this company since 2020.",
        "options": ["has worked", "worked", "is working", "works"], "answer_idx": 0,
        "explain": "Hành động bắt đầu trong quá khứ và kéo dài tới hiện tại ('since 2020') dùng hiện tại hoàn thành 'has worked'.",
    },
    {
        "id": "b1-g2", "cefr": "b1", "dim": "grammar", "skill": "conditionals",
        "prompt": "If it rains tomorrow, we ___ the picnic indoors.",
        "options": ["will hold", "would hold", "held", "had held"], "answer_idx": 0,
        "explain": "Câu điều kiện loại 1 (khả năng có thật ở tương lai): If + hiện tại đơn, will + V.",
    },
    {
        "id": "b1-g3", "cefr": "b1", "dim": "grammar", "skill": "passive",
        "prompt": "The quarterly report ___ by the finance team yesterday.",
        "options": ["was finished", "finished", "has finished", "is finishing"], "answer_idx": 0,
        "explain": "Báo cáo được hoàn thành bởi nhóm tài chính hôm qua → bị động quá khứ đơn 'was finished'.",
    },
    {
        "id": "b1-v1", "cefr": "b1", "dim": "vocab", "skill": "phrasal-verbs",
        "prompt": "We had to ___ off the meeting because the director was ill.",
        "options": ["put", "take", "get", "look"], "answer_idx": 0,
        "explain": "'Put off' nghĩa là trì hoãn một cuộc hẹn hoặc sự kiện.",
    },
    {
        "id": "b1-v2", "cefr": "b1", "dim": "vocab", "skill": "collocations",
        "prompt": "I'd like to ___ a suggestion about the project timeline.",
        "options": ["make", "do", "give", "say"], "answer_idx": 0,
        "explain": "Collocation chuẩn: 'make a suggestion' (đưa ra đề xuất).",
    },
    {
        "id": "b1-v3", "cefr": "b1", "dim": "vocab", "skill": "linking-words",
        "prompt": "___ it was raining heavily, they still arrived on time.",
        "options": ["Although", "Because", "Despite", "Unless"], "answer_idx": 0,
        "explain": "Mệnh đề tương phản có chủ ngữ + động từ ('it was raining') dùng 'Although'.",
    },
    # --- B2 ---
    {
        "id": "b2-g1", "cefr": "b2", "dim": "grammar", "skill": "reported-speech",
        "prompt": "She asked me where I ___ before moving to Hanoi.",
        "options": ["had lived", "did live", "do live", "have lived"], "answer_idx": 0,
        "explain": "Câu hỏi gián tiếp giữ trật tự khẳng định và lùi thì quá khứ hoàn thành ('had lived').",
    },
    {
        "id": "b2-g2", "cefr": "b2", "dim": "grammar", "skill": "future-perfect",
        "prompt": "By next June, the engineers ___ the migration to the new server.",
        "options": ["will have completed", "will complete", "are completing", "completed"], "answer_idx": 0,
        "explain": "Hành động sẽ hoàn tất trước một mốc tương lai ('By next June') dùng tương lai hoàn thành 'will have completed'.",
    },
    {
        "id": "b2-g3", "cefr": "b2", "dim": "grammar", "skill": "conditionals",
        "prompt": "If I ___ more experience in data science, I would apply for that role.",
        "options": ["had", "have", "would have", "will have"], "answer_idx": 0,
        "explain": "Câu điều kiện loại 2 (giả định không có thật ở hiện tại): If + quá khứ đơn, would + V.",
    },
    {
        "id": "b2-v1", "cefr": "b2", "dim": "vocab", "skill": "idioms",
        "prompt": "Our manager expects us to ___ the extra mile for key clients.",
        "options": ["go", "run", "walk", "take"], "answer_idx": 0,
        "explain": "Thành ngữ 'go the extra mile' nghĩa là nỗ lực vượt hơn mong đợi.",
    },
    {
        "id": "b2-v2", "cefr": "b2", "dim": "vocab", "skill": "collocations",
        "prompt": "The survey findings ___ light on why customer churn increased.",
        "options": ["shed", "put", "drop", "pour"], "answer_idx": 0,
        "explain": "Collocation học thuật/công việc: 'shed light on' (làm sáng tỏ vấn đề).",
    },
    {
        "id": "b2-v3", "cefr": "b2", "dim": "vocab", "skill": "business-vocab",
        "prompt": "We need to ___ our onboarding process to reduce new-hire confusion.",
        "options": ["streamline", "postpone", "overlook", "complicate"], "answer_idx": 0,
        "explain": "'Streamline' nghĩa là tinh gọn quy trình để hiệu quả hơn.",
    },
]

PLACEMENT_BY_ID = {item["id"]: item for item in PLACEMENT_BANK}

# 4 verified real DK audio clips from ~/Documents/study-english/Books/Audio
LISTENING_BANK: list[dict[str, Any]] = [
    {
        "id": "ls-a1", "book_id": "l1", "rel": "9/b1_c_9_1_pilot_uk.mp3",
        "tts_text": "pilot", "cefr": "a1", "skill": "vocab:jobs",
        "prompt": "Bạn nghe được nghề nghiệp nào trong audio?",
        "options": ["pilot", "painter", "policeman", "pirate"],
        "answer_idx": 0,
        "explain": "Từ trong audio DK Level 1 Unit 9 là 'pilot' (phi công).",
    },
    {
        "id": "ls-a2", "book_id": "vocab", "rel": "4/vb_4_1_cookdinner_uk.mp3",
        "tts_text": "cook dinner", "cefr": "a2", "skill": "vocab:routines",
        "prompt": "Hoạt động hằng ngày nào được đọc trong audio?",
        "options": ["cook dinner", "eat dinner", "clean the kitchen", "go to bed"],
        "answer_idx": 0,
        "explain": "Từ trong audio DK Vocabulary Builder Unit 4 là 'cook dinner' (nấu bữa tối).",
    },
    {
        "id": "ls-b1", "book_id": "phrasal", "rel": "23/pv_23_1_takeover_us.mp3",
        "tts_text": "take over. She will take over managing the hotel next month.",
        "cefr": "b1", "skill": "phrasal-verbs",
        "prompt": "Cụm động từ nào xuất hiện trong audio?",
        "options": ["take over", "take off", "take out", "take up"],
        "answer_idx": 0,
        "explain": "Audio DK Phrasal Verbs Unit 23 đọc cụm 'take over' (tiếp quản trách nhiệm/công việc).",
    },
    {
        "id": "ls-b2", "book_id": "idioms", "rel": "15/id_15_1_heartseton_uk.mp3",
        "tts_text": "have your heart set on", "cefr": "b2", "skill": "idioms",
        "prompt": "Thành ngữ trong audio mang nghĩa nào?",
        "options": [
            "have your heart set on (rất khao khát / quyết tâm đạt được)",
            "lose heart (nản lòng)",
            "learn by heart (học thuộc lòng)",
            "break someone's heart (làm ai đó đau lòng)",
        ],
        "answer_idx": 0,
        "explain": "Audio DK Idioms Unit 15 đọc thành ngữ 'heart set on' (rất mong muốn, quyết tâm đạt điều gì).",
    },
]

LISTENING_BY_ID = {item["id"]: item for item in LISTENING_BANK}


# ------------------------------------------------------------ CAT engine
def public_cat_item(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": item["id"],
        "cefr": item["cefr"],
        "dim": item["dim"],
        "skill": item["skill"],
        "prompt": item["prompt"],
        "options": list(item["options"]),
    }


def next_cat_item(answered: list[dict[str, Any]], max_items: int = 8) -> dict[str, Any] | None:
    """Pick the next adaptive item starting at A2 (idx 1), moving +1/-1 per answer."""
    if len(answered) >= max_items:
        return None
    seen_ids = {str(a.get("id") or "") for a in answered}
    level_idx = 1  # start at A2
    last_dim = ""
    for a in answered:
        is_ok = bool(a.get("correct"))
        level_idx = min(3, level_idx + 1) if is_ok else max(0, level_idx - 1)
        item_meta = PLACEMENT_BY_ID.get(str(a.get("id") or ""))
        last_dim = str(a.get("dim") or (item_meta["dim"] if item_meta else ""))

    desired_dim = "vocab" if last_dim == "grammar" else "grammar"
    target_order = sorted(range(len(CEFR_ORDER)), key=lambda idx: (abs(idx - level_idx), -idx))
    for idx in target_order:
        cefr = CEFR_ORDER[idx]
        pool = [q for q in PLACEMENT_BANK if q["cefr"] == cefr and q["id"] not in seen_ids]
        if not pool:
            continue
        preferred = [q for q in pool if q["dim"] == desired_dim]
        pick = preferred[0] if preferred else pool[0]
        return public_cat_item(pick)
    return None


def grade_cat_answer(item_id: str, chosen_idx: int) -> dict[str, Any]:
    item = PLACEMENT_BY_ID.get(str(item_id))
    if not item:
        raise KeyError(f"Unknown placement item: {item_id}")
    idx = int(chosen_idx)
    correct = idx == item["answer_idx"]
    return {
        "id": item["id"],
        "cefr": item["cefr"],
        "dim": item["dim"],
        "skill": item["skill"],
        "correct": correct,
        "chosen_idx": idx,
        "answer_idx": item["answer_idx"],
        "answer": item["options"][item["answer_idx"]],
        "explain": item["explain"],
    }


def grade_listening_answers(answers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for a in answers or []:
        if not isinstance(a, dict):
            continue
        lid = str(a.get("id") or "")
        item = LISTENING_BY_ID.get(lid)
        if not item or lid in seen:
            continue
        seen.add(lid)
        chosen = int(a.get("chosen_idx", -1))
        out.append({
            "id": lid,
            "cefr": item["cefr"],
            "skill": item["skill"],
            "correct": chosen == item["answer_idx"],
            "chosen_idx": chosen,
            "answer_idx": item["answer_idx"],
            "answer": item["options"][item["answer_idx"]],
            "explain": item["explain"],
        })
    return out


# ------------------------------------------------------------ /grill-me offline
INTERVIEW_QUESTIONS: list[dict[str, Any]] = [
    {
        "question": "Bạn muốn dùng tiếng Anh vào việc gì nhiều nhất trong 3 tháng tới?",
        "choices": [
            "Công việc (họp, email, phỏng vấn)",
            "Giao tiếp hằng ngày, xem phim",
            "Thi chứng chỉ (IELTS / TOEIC)",
            "Du lịch, gọi món, hỏi đường",
        ],
        "placeholder": "Ví dụ: họp standup với team nước ngoài, đọc tài liệu kỹ thuật...",
    },
    {
        "question": "Hiện tại bạn thấy phần nào hay bị khựng nhất?",
        "choices": [
            "Nghe chưa kịp tốc độ tự nhiên",
            "Nói còn ấp úng, thiếu phản xạ",
            "Ngữ pháp hay nhầm thì & cấu trúc",
            "Từ vựng hạn chế, viết câu chưa tự nhiên",
        ],
        "placeholder": "Ví dụ: hay sai thì quá khứ và không nhớ cụm động từ...",
    },
    {
        "question": "Công việc hoặc chủ đề bạn thích nói tới là gì?",
        "choices": [
            "Công nghệ / lập trình / AI",
            "Kinh doanh / marketing / tài chính",
            "Ẩm thực, du lịch, phim ảnh",
            "Học tập, khoa học, đời sống",
        ],
        "placeholder": "Ví dụ: backend engineer, bóng đá, cà phê, du lịch Nhật...",
    },
    {
        "question": "Bạn muốn ưu tiên giọng đọc nào và học bao nhiêu phút mỗi ngày?",
        "choices": [
            "Giọng Anh-Mỹ (US) · 20 phút/ngày",
            "Giọng Anh-Anh (UK) · 20 phút/ngày",
            "Cả hai giọng · 30 phút/ngày",
            "Nhẹ nhàng · 10 phút/ngày",
        ],
        "placeholder": "Ví dụ: US, 45 phút mỗi ngày...",
    },
]


def _extract_offline_profile(user_replies: list[str]) -> dict[str, Any]:
    joined = " | ".join(user_replies)
    jl = joined.lower()
    r0 = (user_replies[0] if len(user_replies) > 0 else "").lower()
    r1 = (user_replies[1] if len(user_replies) > 1 else "").lower()
    r2 = user_replies[2].strip() if len(user_replies) > 2 else ""
    r3 = (user_replies[3] if len(user_replies) > 3 else "").lower()

    if any(k in r0 for k in ("ielts", "toeic", "chứng chỉ", "exam", "thi")):
        goal = "exam"
    elif any(k in r0 for k in ("du lịch", "travel", "gọi món", "hỏi đường", "hotel")):
        goal = "travel"
    elif any(k in r0 for k in ("công việc", "work", "họp", "email", "phỏng vấn", "business", "job")):
        goal = "work"
    else:
        goal = "general"

    focus: list[str] = []
    if any(k in r1 for k in ("nghe", "listen")):
        focus.append("listening")
    if any(k in r1 for k in ("nói", "speak", "phản xạ", "ấp úng")):
        focus.append("speaking")
    if any(k in r1 for k in ("ngữ pháp", "grammar", "thì")):
        focus.append("grammar")
    if any(k in r1 for k in ("từ vựng", "vocab")):
        focus.append("vocab")
    if any(k in r1 for k in ("viết", "write", "email")):
        focus.append("writing")
    if not focus:
        focus = ["grammar", "speaking"] if goal == "general" else ["listening", "speaking"]

    if any(k in r3 for k in ("cả hai", "both", "all", "uk/us", "us/uk")):
        accent = "all"
    elif any(k in r3 for k in ("uk", "anh-anh", "british")):
        accent = "uk"
    elif any(k in r3 for k in ("us", "anh-mỹ", "american")):
        accent = "us"
    else:
        accent = "all"

    mins = 20
    mm = re.search(r"(\d{1,3})\s*(?:phút|min|m\b)?", r3)
    if mm:
        val = int(mm.group(1))
        if 5 <= val <= 180:
            mins = val

    job = r2[:100] if r2 else ("Đi làm" if goal == "work" else "")
    interests = r2[:160] if r2 else ""
    topics: list[str] = []
    for kw, topic in (
        ("công nghệ", "technology"), ("lập trình", "technology"), ("tech", "technology"), ("ai", "technology"),
        ("kinh doanh", "business"), ("marketing", "business"), ("tài chính", "money"), ("office", "work"),
        ("ẩm thực", "food"), ("nấu", "food"), ("du lịch", "travel"), ("phim", "entertainment"),
        ("thể thao", "sports"), ("bóng đá", "sports"), ("sức khỏe", "health"), ("khoa học", "science"),
        ("họp", "meeting"), ("email", "email"), ("phỏng vấn", "interview"),
    ):
        if kw in jl and topic not in topics:
            topics.append(topic)
    if not topics:
        topics = {"work": ["meeting", "email"], "travel": ["travel", "food"],
                  "exam": ["education", "writing"], "general": ["daily routines", "conversation"]}[goal]

    self_level = "junior" if any(k in jl for k in ("thiếu nhi", "junior", "trẻ em")) else ""
    pain = user_replies[1].strip()[:180] if len(user_replies) > 1 and user_replies[1].strip() else ""
    return {
        "goal": goal,
        "focus": focus[:4],
        "job": job,
        "interests": interests,
        "preferred_accent": accent,
        "daily_minutes": mins,
        "pain_points": [pain] if pain else [],
        "target_topics": topics[:4],
        "self_level": self_level,
    }


def offline_interview_step(history: list[dict[str, Any]], explain_lang: str = "vi") -> dict[str, Any]:
    """Deterministic 4-question /grill-me interview fallback."""
    user_replies = [str(m.get("content") or "").strip() for m in history if m.get("role") == "user"]
    answered = len(user_replies)
    if answered >= len(INTERVIEW_QUESTIONS):
        extracted = _extract_offline_profile(user_replies)
        summary = (
            f"Đã ghi nhận mục tiêu ({extracted['goal']}), ưu tiên giọng "
            f"{extracted['preferred_accent'].upper() if extracted['preferred_accent'] != 'all' else 'UK/US'}, "
            f"và {extracted['daily_minutes']} phút/ngày. Chuyển sang bài test đa kỹ năng để đo trình độ thực tế."
        )
        return {
            "done": True,
            "turn": answered,
            "total_turns": len(INTERVIEW_QUESTIONS),
            "question": "",
            "choices": [],
            "placeholder": "",
            "summary": summary,
            "extracted": extracted,
            "mode": "offline",
        }
    q = INTERVIEW_QUESTIONS[answered]
    return {
        "done": False,
        "turn": answered + 1,
        "total_turns": len(INTERVIEW_QUESTIONS),
        "question": q["question"],
        "choices": list(q["choices"]),
        "placeholder": q["placeholder"],
        "summary": "",
        "extracted": None,
        "mode": "offline",
    }


def contextual_prompts(extracted: dict[str, Any] | None) -> dict[str, str]:
    ext = extracted or {}
    goal = ext.get("goal") or "general"
    job = (ext.get("job") or "").strip()
    if goal == "work":
        ctx = f" (bối cảnh: {job})" if job else ""
        return {
            "writing_prompt": f"Viết 3–4 câu giới thiệu công việc của bạn{ctx} và một việc bạn đang làm tuần này.",
            "speaking_prompt": "Nói ngắn 2–3 câu về công việc hoặc dự án gần nhất bạn tham gia.",
        }
    if goal == "exam":
        return {
            "writing_prompt": "Viết 3–4 câu nêu quan điểm: Vì sao việc học tiếng Anh mỗi ngày hiệu quả hơn học dồn?",
            "speaking_prompt": "Nói 2–3 câu giới thiệu điểm mạnh và mục tiêu thi chứng chỉ của bạn.",
        }
    if goal == "travel":
        return {
            "writing_prompt": "Viết 3–4 câu mô tả chuyến đi mơ ước của bạn: đi đâu, với ai và muốn làm gì.",
            "speaking_prompt": "Nói 2–3 câu gọi món hoặc hỏi đường khi mới tới sân bay nước ngoài.",
        }
    return {
        "writing_prompt": "Viết 3–4 câu kể về một ngày bình thường và sở thích bạn yêu thích nhất.",
        "speaking_prompt": "Nói 2–3 câu tự giới thiệu tên, sở thích và lý do bạn học tiếng Anh.",
    }


# ------------------------------------------------------------ evaluation
def _weight_to_cefr(w: float) -> str:
    return CEFR_BY_WEIGHT[max(1, min(4, round(w)))]


def _score_status(pct: int) -> str:
    if pct >= 75:
        return "strong"
    if pct >= 50:
        return "developing"
    return "weak"


def _dim_rating(key: str, label: str, items: list[dict[str, Any]]) -> dict[str, Any] | None:
    if not items:
        return None
    correct = sum(1 for x in items if x.get("correct"))
    total = len(items)
    pct = round((correct / total) * 100)
    # Estimate CEFR from highest mastered bands + correctness
    num, den = 0.0, 0.0
    for x in items:
        cw = CEFR_WEIGHT.get(str(x.get("cefr") or "a2").lower(), 2)
        if x.get("correct"):
            num += cw * 1.15
            den += 1.0
        else:
            num += max(0.7, cw - 0.9)
            den += 1.0
    est_w = num / den if den else 2.0
    if correct == 0:
        est_w = 1.0
    elif correct == total and max(CEFR_WEIGHT.get(x.get("cefr", "a1"), 1) for x in items) >= 3:
        est_w = max(est_w, 3.6)
    cefr = _weight_to_cefr(est_w)
    return {
        "key": key,
        "label": label,
        "cefr": cefr,
        "weight": round(est_w, 2),
        "score_pct": pct,
        "correct": correct,
        "total": total,
        "status": _score_status(pct),
    }


def _writing_rating(writing_fb: dict[str, Any] | None) -> dict[str, Any] | None:
    if not writing_fb:
        return None
    raw_cefr = str(writing_fb.get("cefr") or "A2").strip().lower()
    if raw_cefr.startswith("c"):
        cefr = "b2"
        est_w = 4.0
    elif raw_cefr in CEFR_WEIGHT:
        cefr = raw_cefr
        est_w = float(CEFR_WEIGHT[cefr])
    else:
        cefr = "a2"
        est_w = 2.0
    errs = len(writing_fb.get("errors") or [])
    pct = max(25, min(100, round(100 - errs * 14 + (est_w - 2) * 8)))
    return {
        "key": "writing",
        "label": "Viết",
        "cefr": cefr,
        "weight": round(est_w, 2),
        "score_pct": pct,
        "correct": max(0, 5 - errs),
        "total": 5,
        "status": _score_status(pct),
    }


def _speaking_rating(speaking_text: str) -> dict[str, Any] | None:
    cleaned = (speaking_text or "").strip()
    if not cleaned:
        return None
    words = re.findall(r"[A-Za-z']+", cleaned)
    wc = len(words)
    unique_ratio = (len({w.lower() for w in words}) / wc) if wc else 0.0
    chk = offline.offline_writing_check(cleaned, "speaking transcript")
    errs = len(chk.get("errors") or [])
    score = min(100, max(20, round(min(wc, 30) * 2.2 + unique_ratio * 28 - errs * 10)))
    est_w = 1.0 + (score / 100.0) * 3.0
    return {
        "key": "speaking",
        "label": "Nói (transcript)",
        "cefr": _weight_to_cefr(est_w),
        "weight": round(est_w, 2),
        "score_pct": score,
        "correct": max(0, wc - errs),
        "total": max(1, wc),
        "status": _score_status(score),
    }


def evaluate_diagnostic(
    extracted: dict[str, Any] | None,
    cat_graded: list[dict[str, Any]],
    listening_graded: list[dict[str, Any]],
    writing_fb: dict[str, Any] | None = None,
    speaking_text: str = "",
) -> dict[str, Any]:
    """Combine interview context + all skill checks into a structured report."""
    ext = extracted or {}
    grammar_items = [x for x in cat_graded if x.get("dim") == "grammar"]
    vocab_items = [x for x in cat_graded if x.get("dim") == "vocab"]

    skills: list[dict[str, Any]] = []
    for item in (
        _dim_rating("grammar", "Ngữ pháp", grammar_items),
        _dim_rating("vocab", "Từ vựng", vocab_items),
        _dim_rating("listening", "Nghe (DK Audio)", listening_graded),
        _writing_rating(writing_fb),
        _speaking_rating(speaking_text),
    ):
        if item is not None:
            skills.append(item)

    weights = {"grammar": 0.30, "vocab": 0.25, "listening": 0.25, "writing": 0.20, "speaking": 0.15}
    if ext.get("self_level") == "junior":
        recommended = "junior"
    elif skills:
        wsum = sum(s["weight"] * weights.get(s["key"], 0.15) for s in skills)
        wtot = sum(weights.get(s["key"], 0.15) for s in skills)
        recommended = _weight_to_cefr(wsum / wtot if wtot else 2.0)
    else:
        recommended = "a2"

    # Collect prioritized weak skills (missed CAT/listening + writing error categories)
    weak_counts: dict[str, int] = {}
    for x in list(cat_graded) + list(listening_graded):
        if not x.get("correct") and x.get("skill"):
            sk = str(x["skill"])
            weak_counts[sk] = weak_counts.get(sk, 0) + 2
    if writing_fb:
        for e in writing_fb.get("errors") or []:
            etype = str(e.get("type") or "").strip()
            if etype and etype != "other":
                weak_counts[etype] = weak_counts.get(etype, 0) + 1
    weak_skills = [k for k, _ in sorted(weak_counts.items(), key=lambda kv: (-kv[1], kv[0]))[:6]]

    strengths = [s["label"] for s in skills if s["score_pct"] >= 75]
    raw_topics = list(ext.get("target_topics") or [])
    if ext.get("job") and len(str(ext["job"]).split()) <= 3:
        raw_topics.append(str(ext["job"]).strip().lower())
    target_topics = list(dict.fromkeys(str(t).strip() for t in raw_topics if str(t).strip()))[:4]

    weak_text = ", ".join(weak_skills[:3]) if weak_skills else "không có lỗ hổng lớn"
    strong_text = ", ".join(strengths) if strengths else "cần xây nền đều cả 4 kỹ năng"
    coach_summary = (
        f"Kết quả xếp cấp đề xuất: {recommended.upper()}. "
        f"Điểm mạnh: {strong_text}. "
        f"Ưu tiên vá sớm: {weak_text}."
    )
    return {
        "recommended_level": recommended,
        "skills": [{k: v for k, v in s.items() if k != "weight"} for s in skills],
        "weak_skills": weak_skills,
        "strengths": strengths,
        "target_topics": target_topics,
        "coach_summary": coach_summary,
        "cat_score": {
            "correct": sum(1 for x in cat_graded if x.get("correct")),
            "total": len(cat_graded),
        },
        "listening_score": {
            "correct": sum(1 for x in listening_graded if x.get("correct")),
            "total": len(listening_graded),
        },
        "writing_feedback": writing_fb,
        "speaking_transcript": (speaking_text or "").strip()[:1000],
        "interview_extracted": ext,
    }
