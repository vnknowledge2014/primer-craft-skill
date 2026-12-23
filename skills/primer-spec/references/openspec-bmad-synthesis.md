# OpenSpec × All 17 `bmad-code-org` Repositories — Synthesis Matrix

Distilled directly from `Fission-AI/OpenSpec` and all **17** repositories in `github.com/orgs/bmad-code-org/repositories?type=all` (evaluated 2026-12-23). Everything runs silently behind **`/primer <prompt>`** in pure-`std` Rust (`primer`).

## 1. OpenSpec (`Fission-AI/OpenSpec`) — What We Kept vs. Cut
- **Kept:**
  - Fluid, brownfield-first philosophy (living `.primer/specs/` + isolated `.primer/changes/<slug>/`).
  - Delta spec grammar (`ADDED`, `MODIFIED`, `REMOVED`, `RENAMED`, `## Purpose >= 50 chars`, `### Requirement:` `SHALL`/`MUST` `<= 500 chars`, 4-hash `#### Scenario:` with `WHEN`/`GIVEN` + `THEN`).
  - 3-dimension advisory verification (**Completeness · Correctness · Coherence**).
  - Atomic archive merge into living specs + date-prefixed `archive/YYYY-MM-DD-<slug>/`.
  - Parallel-change capability collision warnings.
- **Cut (Zero Friction):** Node CLI dependency, 12 separate `/opsx:*` commands users must memorize, and mandatory setup ceremonies.

## 2. All 17 `bmad-code-org` Repos — Audit & Distillation

| # | Repository | Stars | Status | Distilled Into `primer-craft` |
|---:|---|---:|---|---|
| 1 | `BMAD-METHOD` (v7) | 57,237 | Active | One front door (`/primer`), Fast-Lane vs. Full-Depth auto-sizing, `.primer/rules.md` customization without forking |
| 2 | `bmad-module-game-dev-studio` | 306 | Active | Reinforced playful prototype pacing & game-feel loops (already in `primer-play`) |
| 3 | `bmad-builder` | 227 | Archived | Skipped (replaced by Toolsmith inside BMAD v7) |
| 4 | `bmad-loop` | 215 | Active | Deterministic non-LLM loop control (`primer loop retry` max 3) + `.primer/deferred.jsonl` deferred-work ledger + fresh-context verifier |
| 5 | `bmad-module-creative-intelligence-suite` | 214 | Active | Structured analogy/ideation discipline (feeds `primer-architect` & `/grill-me` 1-question clarity) |
| 6 | `bmad-method-test-architecture-enterprise` (TEA) | 127 | Active | Risk tiers `P0–P3`, requirements-to-evidence tracing, 4-state release verdict (`PASS` / `CONCERNS` / `WAIVED` / `FAIL`) |
| 7 | `bmad-method-wds-expansion` | 92 | Archived | Skipped (merged into BMAD v7 UX agent; we use `primer-design-md` + `primer-taste`) |
| 8 | `bmad-method-ui` | 31 | Active | Compact status snapshot inspiration (`primer spec status` < 300 tokens) |
| 9 | `bmad-module-template` | 18 | Active | Clean modular skill folder layout (`SKILL.md` + `references/` + `assets/`) |
| 10 | `bmad-animotion` | 14 | Active | Deterministic programmatic motion over black-box video (matches SVG + procedural 3D + gated Juice) |
| 11 | `bmad-manticore` | 9 | Active | Loud-fail script verification & virtual preview before final export |
| 12 | `bmad-utility-skills` | 8 | Active | File-reference audit (`check_internal_file_refs` inside `primer eval`) + Diataxis/STE clarity |
| 13 | `bmad-eval-quality` | 6 | Active | **Planted-defect mutation sensitivity testing** (11 live mutation probes in `primer eval`) |
| 14 | `bmad-plugins` | 5 | Active | Multi-platform target expansion (`omni`, `agents`, `claude`, `codex`, `cursor`, `copilot`, `qwen`) |
| 15 | `bmad-method-sample-data` | 2 | Active | Expanded greenfield/brownfield/regression prompt benchmark (`31` cases in `primer eval`) |
| 16 | `bmad-installer` | 2 | Active | Single-command idempotent `primer install` syncing clean skill copies |
| 17 | `.github` | 0 | Active | Org metadata only — no workflow logic needed |
