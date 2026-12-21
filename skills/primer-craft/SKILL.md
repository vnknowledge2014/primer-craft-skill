---
name: primer-craft
description: Single-command /primer master orchestrator for interactive learning primers, books, local-AI labs, and cross-platform apps ($0/mo survival stack). Combines BMAD-inspired routing, 1-question /grill-me gap closure, pure-std Rust CLI plan injection (Flash-Strict & Frontier), bounded RALPH retries (max 3), and 11 specialist skills.
---

# Primer Craft v3.0 — Unified `/primer` Orchestrator

Non-tech users invoke **one** command (`/primer <idea>`) without learning sub-skills. A pure-`std` Rust CLI (`primer`) handles routing, gap detection, plan injection, verification, and bounded retries across Flash and Frontier models.

## Prerequisites

- Rust CLI `primer` on `PATH` (`cargo install --path crates/primer-cli`).
- All 12 `primer-*` skills in `~/.config/_skills_/` (or `.agents/skills/`, `.claude/skills/`, `.codex/skills/`).
- Zero Python/Bash/Node scripts required. Read `references/token-and-context-budget.md` for long runs.

## 5-Phase `/primer` Workflow

### Phase 0 — Scan & Route (`primer plan`)
Inspect existing files first (`DESIGN.md`, `*.pdf`, `*.md`, `Cargo.toml`, `package.json`), then run:
```bash
primer plan --prompt "<user request>" --dir . --model-tier flash
```
Focused intents (`fix_bug`, `upgrade_design`, `verify_only`, `book_compile`, `add_feature`) skip interviews and route straight to 1–2 skills.

### Phase 1 — Smart `/grill-me` (Only on Gaps)
If `needs_grill_me: true`, ask **ONE question per turn** (max 3–4), plain language, **(Recommended)** first. Skip facts already in the prompt/workspace. On `"default"` / `"mặc định"`, rerun with `--quick`.

### Phase 2 — Plan Injection & Self-Critique
```bash
primer plan --prompt "<req>" --dir . --answers '<json>' --write
primer loop init . --topic "<topic>" --effort arcade --brief "<goal>"
```
Self-critique before coding: *(a) $0/mo backend-free? (b) honest platform (no WKWebView on tvOS)? (c) live Lesson 1 above the fold? (d) token budget capped?*

### Phase 3 — Execute (Flash-Strict vs Frontier)
- **Flash-Strict** (`--model-tier flash`): load **1 skill/step max**, pass its `rust_gate` before advancing.
- **Frontier** (`--model-tier frontier`): up to **2 skills/step**, same Rust gates.
- Resume in `< 1,500 tokens` via `primer loop brief .` + `DESIGN.md` + `PLAN.md`.

### Phase 4 — Bounded RALPH Verify (Max 3) & `$0` Ship
Run `primer check-design`, `primer lint-ste`, `primer verify-svg`, `primer audit`, and browser playtest. On failure, call `primer loop retry . --gate <g> --error "<e>"` (`1: direct_fix -> 2: alternative -> 3: simplify -> 4: HALT`). Close with `primer loop finish .`.

## 12-Skill Routing Map

| Intent | Load Max 1–2 Skills |
|---|---|
| Topic, lineage, Pure Core, `ActionIntent`, ADR | `primer-architect` |
| `$0/mo` host, SQLite WASM, `<=16 MiB` chunks | `primer-zero-cost` |
| Ollama local, BYOK proxy, `<untrusted>`, runtime `/grill-me` | `primer-local-ai` |
| Web/PWA, Chat-Lite, Tauri v2, Mobile, TV / tvOS Flutter | `primer-platforms` |
| `DESIGN.md` (`<=2,400 chars`) & craft tokens | `primer-design-md` + `primer-taste` |
| 2D accessible SVGs / lazy 3D cutaways | `primer-diagrams` / `primer-sim-3d` |
| Play loop, Undo, 3-tier Hints, Juice, WebAudio | `primer-play` |
| EN/VI STE100 copy, print book build | `primer-copy-ste` |
| Rust gates, Lighthouse median-of-3, playtest QA | `primer-verify` |

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Context bloat | Loaded all 12 skills | Route 1–2 skills/step; read `primer loop brief .` |
| `phase: rethink` / `halted` | 2 discards or 4th RALPH retry | Simplify design or report blocker |
| Non-tech friction | Asked stack jargon | Use plain `/grill-me` choices + `$0` defaults |
| Chat-only user | No IDE/CLI | Paste `packs/primer-chat-pack.md` (`<2,500t`) |

## Anti-Patterns

- Do NOT load all 12 `SKILL.md` files for a focused edit.
- Do NOT bundle multiple `/grill-me` questions in one turn or fake `tvOS` WebViews.
- Do NOT add paid backends, Python scripts, or Bash wrappers to `primer-craft`.
- Do NOT retry past 3 RALPH attempts without halting and reporting.

## Examples

### Basic Example

Prompt: `/primer sửa lỗi contrast chữ dark mode`.
`primer plan` routes `fix_bug` (`needs_grill_me: false`), loads `primer-design-md`, runs `primer check-design DESIGN.md`, and logs `primer loop keep .`.

### Advanced Example

Prompt: `/primer tạo web + app dạy lập trình hàm song ngữ có gia sư AI chạy cục bộ`.
`primer plan` asks 1–2 `/grill-me` questions, injects `PLAN.md` + `.primer/workflow.json`, runs specialist skills with bounded RALPH gates, and ships `$0/mo` to Cloudflare Pages.
