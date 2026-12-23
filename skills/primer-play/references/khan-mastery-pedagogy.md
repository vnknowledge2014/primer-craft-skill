# Khan Academy Mastery Pedagogy — Zero "Swiss Cheese" Gaps

Adapted from Khan Academy's Mastery Learning philosophy, Cognitive Load Theory (worked & faded examples), and Khanmigo's Socratic tutoring guardrails. Pair with `references/playful-pedagogy-patterns.md` (Nintendo 4-step pacing) for interactive primers.

## 1. No "Swiss Cheese" Gaps
In traditional lock-step courses, learners move forward at 70% understanding and carry hidden holes into harder topics.
- **Fix mastery; let time vary.** Never mark a lesson `Mastered` just because the learner scrolled past or clicked `Next`.
- **Declare `prerequisites[]` per micro-concept** in curriculum JSON and ADR-001 (`4–7 min` atomic unit, 1 core idea per unit).
- **"Patch the Gap" Detour**: If a learner misses the same dependent check **twice**, surface a 1-click jump card straight to the exact missing prerequisite micro-skill, then bring them right back to the original step.

## 2. Four-State Mastery Ladder
Track real competence cleanly inside `localStorage` or SQLite WASM (`schemaVersion`):

| State | Meaning | How Earned | Visual Indicator (Treehouse-Friendly) |
|---|---|---|---|
| **Not started** | Unopened unit | Default | Open ring `○` (`var(--ink-muted)`) |
| **Attempted** | Opened or tried once | Interactive input logged | Soft blue/amber dot `◔` |
| **Familiar** | Understands with hints/scaffolding | Solves Guided Practice | Half-filled ring `◐` |
| **Proficient** | Solves unaided on current concept | Solves standalone check, `0` hints | Solid Leaf Green dot `●` |
| **Mastered** | Retains under mixed recall | Passes **interleaved** Mastery Challenge mixing current + 1–2 prior skills | Solid dot + subtle star/crest badge |

*(Avoid empty XP bars or streaks for clicking tabs; award `Proficient`/`Mastered` only on verified performance.)*

## 3. Five-Beat Atomic Lesson Arc (`4–7 min` per unit)
Every interactive lesson follows one predictable cognitive-load ramp:
1. **Intuition First** (`~45s`): One concrete physical analogy and live interactive visual **before** symbols, formulas, or jargon.
2. **Worked Example** (`~60s`): Full step-by-step demonstration showing *why* each move works so novices see clean structure without overload.
3. **Faded Example** (`~60s`): ~70% already solved; the learner completes only the final critical step safely.
4. **Guided Practice** (`~2m`): 2–3 low-stakes interactive attempts with immediate, specific feedback and the 3-tier Hint ladder.
5. **Interleaved Mastery Challenge** (`~2m`): Mixes the new skill with 1–2 earlier prerequisite skills; passing unlocks `Mastered`.

## 4. Khanmigo-Style Socratic Guardrails (AI Tutor & Hints)
Never let an embedded AI tutor blurt out the final answer on turn 1:
- **Turn 1**: Acknowledge effort warmly + ask **1 short guiding question** pointing to the key clue.
- **Turn 2**: Offer a worked micro-analogy or highlight the exact variable/line to check.
- **Turn 3**: Co-solve the step together and offer a 1-click **"Patch the Gap"** link to the prerequisite unit if needed.

## 5. Growth-Mindset Feedback Copy (`EN` + `VI`)
Replace harsh, final-judgment feedback with specific, actionable, warm coaching:

| Avoid (Fixed-Mindset / Harsh) | Use Instead (EN — Growth Mindset) | Use Instead (VI — Đồng hành & Rõ ràng) |
|---|---|---|
| `Wrong!` / `Failed!` | `Not quite yet — check the arrow direction on step 2.` | `Gần đúng rồi — thử kiểm tra hướng mũi tên ở bước 2.` |
| `Error: Invalid answer` | `Close! Try adjusting the gain lower and watch the peak.` | `Sắp tới rồi! Thử giảm gain xuống và nhìn đỉnh sóng.` |
| `Obviously, X equals Y.` | `Notice how X changes when we double Y.` | `Hãy để ý X thay đổi thế nào khi ta nhân đôi Y.` |
| `You must review Basics.` | `Want a 2-minute refresh on [Basics]? That unlocks this step.` | `Muốn ôn nhanh 2 phút bài [Cơ bản]? Nó giúp bước này rất dễ.` |
| `Level Complete! +500 XP` | `Mastered! You solved 3 mixed checks with zero hints.` | `Đã thành thạo! Bạn tự giải 3 câu trộn không cần gợi ý.` |
