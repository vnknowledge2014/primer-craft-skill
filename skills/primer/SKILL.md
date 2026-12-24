---
name: primer
argument-hint: "<idea, book/PDF, or change request>"
description: Single-command /primer front door (BMAD v7 x OpenSpec) for building interactive learning primers, books, local-AI labs, and cross-platform apps ($0/mo survival). Auto-runs brownfield/greenfield sizing, silent delta specs, /grill-me gap closure, TEA P0-P3 verification, RALPH retries (max 3), and 12 specialist skills.
---

# Primer Craft — Unified `/primer` Front Door

Users type **one** command (`/primer <idea>`) and never learn sub-skills, OpenSpec, or BMAD jargon. One pure-`std` Rust CLI (`primer`) automates sizing, delta specs, verification, mutation evals, and retries.

## Prerequisites

- `primer` CLI on `PATH` (`cargo install --path crates/primer-cli`).
- 13 skills (`primer` + 12 `primer-*` specialists) in `~/.config/_skills_/` (or `.agents`, `.claude`, `.codex`, `.cursor`, `.github`, `.qwen`).
- Optional `.primer/rules.md` overrides (no skill forks). Zero Python/Bash/Node scripts. See `references/token-and-context-budget.md`.

## Automated Lifecycle (BMAD v7 × OpenSpec)

### Phase 0 — Auto-Analysis (`plan` + `spec`)
When invoked via `/primer <req>`, treat `$ARGUMENTS` (or the latest user message) as `<req>`.
```bash
primer plan --prompt "<req>" --dir . --model-tier flash
```
- **Fast-Lane (`skip_specs: true`)**: fixes, contrast, copy, audits -> skip specs, route to 1–2 skills.
- **Full-Depth (`skip_specs: false`)**: new apps/features -> run `primer spec analyze . --prompt "<req>" --intent <intent> --scaffold` (`brownfield`/`greenfield`, TEA `P0–P3`, collision check).

### Phase 1 — Smart `/grill-me`
If `needs_grill_me: true`, ask **ONE** plain question/turn (max 3–4), **(Recommended)** first. Skip known facts. On `"default"`/`"mặc định"`, rerun with `--quick`.

### Phase 2 — Plan & Strict Spec Check
```bash
primer plan --prompt "<req>" --dir . --answers '<json>' --write
primer spec validate . --change <slug> --strict
primer loop init . --topic "<topic>" --effort arcade --brief "<goal>"
```
Self-critique: *(a) `$0/mo`? (b) honest platform (no WKWebView on tvOS)? (c) live Lesson 1 first? (d) clean delta specs?*

### Phase 3 — Execute
- **Flash-Strict**: **1 skill/step**, finish its `rust_gate` first. **Frontier**: up to **2 skills/step**.
- Resume in `<1,500t` via `primer loop brief .` + `primer spec status .` + `DESIGN.md`.

### Phase 4 — TEA Verify, RALPH (Max 3) & Archive
Run `check-design`, `lint-ste`, `verify-svg`, `audit`, browser QA, then `primer spec verify . --change <slug> --record-deferred` (`PASS|CONCERNS|WAIVED|FAIL`). On fail: `primer loop retry . --gate <g> --error "<e>"` (`1: fix -> 2: alt -> 3: simplify -> 4: HALT`). Close with `primer spec archive . --change <slug>` and `primer loop finish .`.

## 13-Skill Routing Map

| Intent | Load Max 1–2 Skills |
|---|---|
| Auto delta specs, TEA verify, deferred ledger, archive | `primer-spec` |
| Topic, lineage, Khan prerequisite DAG, `ActionIntent`, ADR | `primer-architect` |
| `$0/mo` host, SQLite WASM, `<=16 MiB` chunks | `primer-zero-cost` |
| Ollama local, BYOK proxy, `<untrusted>`, runtime `/grill-me` | `primer-local-ai` |
| Web/PWA, Chat-Lite, Tauri v2, Mobile, TV / tvOS Flutter | `primer-platforms` |
| `DESIGN.md` (6 archetypes incl. Treehouse) & tokens | `primer-design-md` + `primer-taste` |
| 2D accessible SVGs / lazy 3D cutaways | `primer-diagrams` / `primer-sim-3d` |
| Khan 5-beat mastery arc, Undo, Socratic hints, WebAudio | `primer-play` |
| EN/VI STE100 + growth-mindset copy, print book | `primer-copy-ste` |
| Rust gates, Lighthouse median-of-3, playtest QA | `primer-verify` |

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Context bloat | Loaded all 13 skills | Route 1–2 skills/step; read `primer loop brief .` |
| `verdict: FAIL` / `halted` | Unchecked tasks or 4th retry | Complete tasks or halt and report exact blocker |
| Spec collision warning | Parallel change edits same cap | Serialize or rename capability delta cleanly |
| Chat-only user | No IDE/CLI | Paste `packs/primer-chat-pack.md` (`<2,500t`) |

## Anti-Patterns

- Do NOT ask users to memorize OpenSpec, BMAD, or specialist skill names.
- Do NOT load all 13 `SKILL.md` files into context for a focused edit.
- Do NOT force heavy delta specs on `fast-lane` fixes (`skip_specs: true`).
- Do NOT fake `tvOS` WebViews or add paid backends before graduation triggers.

## Examples

### Basic Example
`/primer sửa lỗi contrast chữ dark mode` -> `fast-lane` (`skip_specs: true`), loads `primer-design-md`, runs `primer check-design DESIGN.md`, logs `keep`.

### Advanced Example
`/primer tạo web + app dạy IELTS song ngữ có gia sư AI chạy cục bộ` -> `full-depth` (`P1`), scaffolds delta specs (`primer-spec`), runs 1–2 `/grill-me` checks, verifies TEA `PASS`, archives specs, ships `$0/mo`.
