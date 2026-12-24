---
name: primer-spec
user-invocable: false
description: Automated OpenSpec x BMAD v7 delta-spec lifecycle running silently behind /primer. Auto-detects brownfield vs greenfield, sizes Fast-Lane (skip_specs) vs Full-Depth, assigns TEA P0-P3 risk tiers, validates behavior-first specs, runs 3-dimension verification (PASS/CONCERNS/WAIVED/FAIL) with deferred-work ledger, and merges living specs on archive.
---

# Primer Spec — Silent OpenSpec × BMAD v7 Lifecycle

Run spec-driven discipline **automatically behind `/primer <prompt>`**. Non-technical users never learn `/opsx:*` or `/bmad-*` commands; the Rust CLI (`primer spec`) scaffolds, checks, verifies, and archives everything in pure `std` Rust.

## Prerequisites

- Rust CLI `primer` on `PATH` (`primer spec` subcommand).
- Read `references/openspec-bmad-synthesis.md` for the distilled OpenSpec + 17-repo BMAD v7 rules.

## Automated Workflow

### Step 1: Auto-Analyze & Scaffold (`primer spec analyze`)
```bash
primer spec analyze . --prompt "<user request>" --intent <intent> --scaffold
```
Determines automatically without interrogating the user:
- **`repo_mode`**: `brownfield` (existing `.primer/specs/`, `src/`, `package.json`, or `Cargo.toml`) vs `greenfield`.
- **`track`**: `fast-lane` (`skip_specs: true` for small fixes/theme tweaks/audits) vs `full-depth` (`skip_specs: false`).
- **`risk_tier`** (BMAD TEA): `P0` (security/keys/BYOK/XSS) · `P1` (data/SQLite/AI/platform) · `P2` (UI/SVG/a11y/copy) · `P3` (docs/cosmetic).
- **Parallel-change safety**: detects capability collisions across active `.primer/changes/*` folders.

When `full-depth`, creates `.primer/changes/<slug>/` with `proposal.md`, `specs/<cap>/spec.md`, `design.md`, and `tasks.md`.

### Step 2: Author Behavior-First Delta Specs
Keep `spec.md` free of internal function names or library choices — describe observable behavior only:
- New capabilities start with `## Purpose` (`>= 50` chars).
- Delta sections: `## ADDED Requirements`, `## MODIFIED Requirements` (requires existing baseline), `## REMOVED Requirements` (`Reason` + `Migration`), `## RENAMED Requirements` (`FROM:` / `TO:`).
- Every `### Requirement: <name>` uses `SHALL`/`MUST`, stays `<= 500` chars, and has `>= 1` **`#### Scenario:`** (strictly 4 hashes!) with `WHEN`/`GIVEN` and `THEN`.

### Step 3: Validate Strictly (`primer spec validate`)
```bash
primer spec validate . --change <slug> --strict
```
Flags 3-hash `### Scenario:`, missing `THEN`, `> 500`-char requirements, invalid `- [~]` task markers, and residual delta headers in living `.primer/specs/`.

### Step 4: Verify 3 Dimensions & Archive (`verify` -> `archive`)
```bash
primer spec verify . --change <slug> --record-deferred
primer spec archive . --change <slug>
```
Scores **Completeness** (tasks + spec deltas), **Correctness** (requirements + scenarios), and **Coherence** (`design.md` + living spec cleanliness) into TEA verdicts: `PASS` | `CONCERNS` | `WAIVED` | `FAIL`. Warnings append to `.primer/deferred.jsonl`. On archive, deltas merge atomically into `.primer/specs/<cap>/spec.md` and the change moves to `.primer/changes/archive/YYYY-MM-DD-<slug>/`.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| `uses '### Scenario:'` | Wrong heading level | Change to `#### Scenario:` (4 hashes) |
| `MODIFIED has no baseline` | Editing nonexistent cap | Switch delta header to `## ADDED Requirements` |
| `verdict: FAIL` | Unchecked `[ ]` task or validation error | Complete task or fix spec error before archiving |
| `Archive collision` | Target date folder exists | Rename change slug or inspect existing archive |

## Anti-Patterns

- Do NOT expose OpenSpec or BMAD CLI flags to non-technical users; invoke silently behind `/primer`.
- Do NOT put internal class names, CSS selectors, or library picks inside `spec.md` (use `design.md`).
- Do NOT force heavy delta specs onto tiny `fast-lane` fixes (`skip_specs: true` handles them).
- Do NOT leave delta headers (`## ADDED Requirements`) inside living `.primer/specs/` files.
- Do NOT waive `P0` security/key/XSS failures silently — fix root causes first.

## Examples

### Basic Example

Small fix (`/primer sửa lỗi màu nút dark mode`): `primer spec analyze` sets `track: "fast-lane"`, `skip_specs: true`, and skips delta spec boilerplate entirely.

### Advanced Example

New capability (`/primer thêm gia sư AI BYOK chạy cục bộ`): `primer spec analyze --scaffold` sets `track: "full-depth"`, `risk_tier: "P0"`, writes delta spec + tasks, passes `validate --strict` and `verify` (`PASS`), then merges cleanly into `.primer/specs/local-ai-tutor/spec.md`.
