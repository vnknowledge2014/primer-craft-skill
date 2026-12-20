# `primer-craft` v2.0 — Playful Interactive Visual Primer Skill Suite

A complete, token-efficient **9-skill suite** that turns **any topic** into a tactile, playful, fast interactive visual learning web app (**"học mà chơi, chơi mà học"**) surpassing [`https://dilum.dev/primers`](https://dilum.dev/primers).

Synthesized from **11 live Dilum primers** + **8 upstream frameworks**:
- **`diagram-design`** (`cathrynlavery/diagram-design`) — editorial 2D SVG rigor & geometric checks
- **`tech-me`** (`L4ncelotz/tech-me-skills`) — unbiased architecture discovery & ADRs
- **`taste-skill` + `taste-copywriting`** (`Leonxlnx/taste-skill`) — anti-slop craft & plain language
- **`ASD-STE100`** — 9 sections of Simplified Technical English
- **`teardown`** (`elvarofficial/teardown`) — real-dimensions procedural 3D cutaways
- **`lighthouse-skill`** (`nimajafari/lighthouse-skill`) — median-of-3 Lighthouse v13 verification
- **`VoltAgent/awesome-design-md`** — compact 9-section `DESIGN.md` (`<= 2,400 chars` / `~600 tokens`)
- **`gamedev-skills/awesome-gamedev-agent-skills`** — token-smart router, persistent loop journal, Nintendo 4-step pacing, Undo/Hints, tiered trauma-squared juice, adaptive WebAudio, and `before -> input -> after` playtesting

## All 9 Skills (v2.0)

| Skill | Role | Executable Tooling |
|---|---|---|
| `skills/primer-craft/` | Token-smart intent router + persistent loop manager | `scripts/primer_loop.py` |
| `skills/primer-architect/` | Lineage selector (2D/3D/Hybrid), ADR, pure `applyAction()`, versioned saves | — |
| `skills/primer-design-md/` | Compact 9-section `DESIGN.md` (`<= 2,400 chars`) & 5 archetypes | `scripts/check_design_md.py` |
| `skills/primer-taste/` | Visual tokens anchored to `DESIGN.md`, typography, 14-pt craft rubric | — |
| `skills/primer-diagrams/` | Accessible static-first 2D SVG system + 6 connector rules | `scripts/verify_primer_svg.py` |
| `skills/primer-sim-3d/` | Procedural cel-shaded 3D, Exploded (`E`), framing & 2-pass pin separation | — |
| `skills/primer-play/` | 4-step Nintendo curve, Undo/Hints, stars, tiered juice, adaptive WebAudio | — |
| `skills/primer-copy-ste/` | ASD-STE100 (9 sections) + anti-slop banlist + EN/VI parity | `scripts/lint_ste_copy.py` |
| `skills/primer-verify/` | Closed-loop gate (`DESIGN.md`, STE, SVG, Lighthouse v13, playtest) | `scripts/run_lighthouse.sh` |

## Persistent Context & Token Budget (< 1,500 tokens cold resume)
- **`DESIGN.md`**: `<= 600 tokens` (`<= 2,400 chars`) instead of 20–44 KB raw dumps.
- **`.primer/journal.json`**: `<= 450 tokens` (rolling last 3 passes; full history in `.primer/history.jsonl`).
- **Router rule**: Load **1–2 specialist skills max** per task.

## Docs & Showcase
- **[RESEARCH_ANALYSIS.md](./RESEARCH_ANALYSIS.md)** — Full analysis of 11 Dilum apps + 8 frameworks + v2.0 architecture.
- **[showcase/horology-lab/](./showcase/horology-lab/)** — Live **Horology Lab v2.0** (Watchmaker's Timegrapher, 4-step Bench Cases, Undo, 3-tier Hints, `1–3★` precision ratings, tiered juice, adaptive WebAudio, EN/VI, Dark/Light).
