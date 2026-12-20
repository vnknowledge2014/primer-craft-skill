# Token Optimization & Persistent Context Budget

Without strict token hygiene, combining 9 skills + design specs + playtest logs burns 15,000–35,000 tokens per turn. `primer-craft` v2.0 enforces a **3-tier budget** so cold resumes cost **under 1,500 tokens**.

## 1. Hard Budget Per Layer

| Tier | Artifact | Max Budget | Load Rule |
|---|---|---|---|
| **Tier 0** | Skill frontmatter index | ~60 tokens / skill | Always present |
| **Tier 1** | Active specialist `SKILL.md` | **<= 1,150 tokens** (`<= 4,600 chars`) | Load **1–2 skills max** per step via router |
| **Tier 1b** | Reference file (`references/*.md`) | ~700–1,200 tokens | Open **on demand** only for active step |
| **Tier 2a** | Project `DESIGN.md` | **<= 600 tokens** (`<= 2,400 chars`) | Verified by `check_design_md.py` |
| **Tier 2b** | `.primer/journal.json` digest | **<= 450 tokens** | Printed by `primer_loop.py brief .` (last 3 passes only) |
| **Tier 2c** | `docs/adr-001-*.md` | **<= 450 tokens** | Summarized 1-line decision in `brief` |

## 2. Rolling-Window Journal Rotation (Why Context Never Grows)
- Every `primer_loop.py keep` / `discard` appends the full record to `.primer/history.jsonl` (cold audit log — **never** loaded wholesale into prompts!).
- `.primer/journal.json` retains **only**: `topic`, `brief`, `effort`, `passes_used`, `max_passes`, `best_pass`, `phase`, `next_step`, and the **last 3 passes**.
- Even after 30 passes in an `overdrive` session, `primer_loop.py brief .` stays flat at **~250–400 tokens**.

## 3. Anti-Token-Burn Habits
1. **Run linters externally via CLI**, not by asking the model to manually scan 400 lines of JSON or CSS. (`lint_ste_copy.py`, `verify_primer_svg.py`, `check_design_md.py` return tiny JSON reports.)
2. **Never dump raw Lighthouse JSON** (~400 KB) into chat — always use `run_lighthouse.sh` (compact ~1 KB median summary).
3. **Never copy raw 20–44 KB `awesome-design-md` files** into prompts — distill once into project-root `DESIGN.md` (`<= 2,400 chars`).
4. **Update `primer_loop.py keep` at the end of each pass**, so compaction or a new chat resumes cleanly from `brief` with zero guesswork.
