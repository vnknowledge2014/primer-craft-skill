---
name: primer-craft
description: Token-smart router and 6-stage orchestrator for building interactive, playful visual learning primers ("học mà chơi, chơi mà học") that surpass dilum.dev/primers. Integrates compact DESIGN.md specs, Nintendo-paced play loops, 2D editorial SVGs, procedural 3D cutaways, ASD-STE100 copy, persistent loop journals, and Lighthouse verification. Use when building or upgrading any interactive learning web app.
---

# Primer Craft v2.0 — Playful Primer Router & Orchestrator

Route focused tasks to **1–2 specialist skills max** to prevent token burn, and keep project state persistent in **< 1,500 tokens** via `DESIGN.md` + `.primer/journal.json`.

## Prerequisites

- Node.js 22+, Python 3 (stdlib only), and local Google Chrome/Chromium.
- Companion skills installed under `~/.config/_skills_/primer-*`.
- Read `references/token-and-context-budget.md` before long multi-session runs.

## Token-Smart Intent Router

Load **only** the skill(s) required for the current task—never load all 9 at once:

| User Request | Load Max 1–2 Skills |
|---|---|
| New topic, stack choice, ADR, or save schema | `primer-architect` |
| Brand skin, colors, typography, or `DESIGN.md` | `primer-design-md` + `primer-taste` |
| Flowcharts, isometric diagrams, or timing bars | `primer-diagrams` |
| 3D cutaway, exploded view, or pin callouts | `primer-sim-3d` |
| Challenges, hints, undo, juice, or WebAudio | `primer-play` |
| Lesson copy, EN/VI i18n, warnings, or slop lint | `primer-copy-ste` |
| Lighthouse, contrast, playtest, or final QA | `primer-verify` |
| Full end-to-end primer from scratch | Run Stages 1–6 sequentially |

## Persistent Context & Effort Loop

Before starting or resuming **any** primer project, run `scripts/primer_loop.py`:

```bash
python3 ~/.config/_skills_/primer-craft/scripts/primer_loop.py init . --topic "Topic" --effort arcade --brief "Goal"
python3 ~/.config/_skills_/primer-craft/scripts/primer_loop.py brief .
```

Effort pass caps: `quick` (3), `arcade` (8, default), `overdrive` (16). Two consecutive `discard` passes flip `phase` to `rethink` so the agent simplifies instead of looping. Read `primer_loop.py brief .` + `DESIGN.md` instead of re-reading entire codebases on resume.

## 6-Stage End-to-End Pipeline

1. **Architect** (`primer-architect`): Lineage (`2D`/`3D`/`Hybrid`), pure `model.js`, `ADR-001`.
2. **Design System** (`primer-design-md` + `primer-taste`): Compact 9-section `DESIGN.md` (`<= 2,400 chars`), verify with `check_design_md.py`.
3. **Visual Stage** (`primer-diagrams` / `primer-sim-3d`): Instant 2D SVG Lesson 1; lazy `import('three')` 3D cutaways.
4. **Play Loop** (`primer-play`): 4-step teaching curve, live instrument, Undo, 3-tier hints, tiered juice, adaptive WebAudio.
5. **STE Copy** (`primer-copy-ste`): `<= 20w` proc, `<= 25w` desc, 0 slop words, EN/VI parity, `<noscript>` syllabus.
6. **Verify & Log** (`primer-verify`): `check_design_md.py`, `lint_ste_copy.py`, `verify_primer_svg.py`, Lighthouse median-of-3, `before -> input -> after` browser playtest, then `primer_loop.py keep` / `finish`.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Context window bloating | Loaded all 9 skills or raw 30 KB `DESIGN.md` | Route 1–2 skills max; compress `DESIGN.md <= 2,400 chars` |
| `phase: rethink` in journal | 2 consecutive discarded passes | Simplify design or fix root cause before next pass |
| Bundle > 250 KB entry | Eager Three.js import | Lazy-load via `import('three')` on 3D lessons |
| Contrast or STE lint fail | Pale token or long sentence | Run checker and fix flagged line before building |

## Anti-Patterns

- Do NOT read all 9 `SKILL.md` files into context for a single focused fix.
- Do NOT paste raw `awesome-design-md` dumps (20–44 KB) into prompts.
- Do NOT lose progress between sessions by skipping `primer_loop.py keep`.
- Do NOT ship quizzes without hands-on instruments, Undo, or safe teaching steps.
- Do NOT open with a marketing hero wall; launch directly into the live stage.

## Examples

### Basic Example

Task: `Add undo and hints to Lesson 5.`
Route: Load **only** `primer-play` + `primer_loop.py brief .`. Keeps turn context under `~1,800 tokens`.

### Advanced Example

Task: `Upgrade Horology Lab to v2.0.`
Route: Author `DESIGN.md` (`primer-design-md`), add Timegrapher + 4-step Bench + Undo + Hints + Juice + adaptive WebAudio (`primer-play`), fix pin collisions (`primer-sim-3d`), verify all gates (`primer-verify`), and log via `primer_loop.py finish`.
