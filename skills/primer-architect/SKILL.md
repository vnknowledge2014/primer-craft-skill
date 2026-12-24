---
name: primer-architect
user-invocable: false
description: Constraint-first architecture, Khan-style prerequisite DAG, visual lineage, and stack advisor for interactive primers. Decides 2D vs 3D vs Hybrid, compares 2-3 stacks without bias, isolates pure state, and drafts a Proposed ADR.
---

# Primer Architect — Curriculum & Stack Advisor

Pick the simplest architecture that delivers clarity with zero "Swiss cheese" curriculum gaps. Adapted from `tech-me`, Khan Academy mastery design, and `dilum.dev/primers`.

## Prerequisites

- Clear topic or learning goal (plus optional audience, language, or offline constraints).
- Read `references/lineage-decision-matrix.md`, `references/state-machine-contract.md`, and (for Tier L/XL only) `references/rust-wasm-and-effect-ts-stack.md`.

## Usage

### Step 1: Orient on Constraints

- **Default**: Ask **1** decision-changing question/turn (2-path preview). Stop when unknowns cannot flip architecture.
- **Quick**: Ask **0** questions; pick minimal reversible defaults and tag estimates `estimate — not measured`.

### Step 2: Select Visual Lineage & Prerequisite DAG

Match domain (`references/lineage-decision-matrix.md`): Abstract logic/protocols -> **Lineage A (2D SVG)**; Mechanisms/hardware -> **Lineage C (Hybrid 3D + 2D)**; Spatial assembly -> **Lineage B (3D)**. Organize curriculum into **4–7 min** atomic units declaring `prerequisites[]` + `trackId` so learners can patch missing gaps cleanly (Khan mastery order).

### Step 3: Compare 2–3 Viable Web Stacks

Compare complete options against hard constraints: (1) Single-file HTML + SVG, (2) Vite + Vanilla ESM + lazy `import('three')`, (3) Vite + React/Preact (>20 stateful lessons), (4) **Opt-in Tier L/XL**: Rust WASM Pure Core (Web Worker + Tauri v2 reuse) and/or Effect-TS shell (Frontier only; see `references/rust-wasm-and-effect-ts-stack.md`). Run bias check: *Would this win if familiarity were equal?*

### Step 4: Isolate Pure Core & Draft ADR

Copy `references/state-machine-contract.md`. Keep domain math, mastery states, and `prerequisites[]` inside `src/model/<topic>Model.js` (0 DOM/Three imports) behind `ActionIntent` (`NEXT`/`PREV`/`ADJUST_UP`/`ADJUST_DOWN`/`CONFIRM`/`UNDO`/`HINT`/`RESET`). Draft `docs/adr-001-architecture.md` (`Status: Proposed`) with `$0` triggers, then run `primer loop init . --topic "<name>" --effort arcade --brief "<goal>"`.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Premature stack lock-in | Defaulted to React + Next.js without checking scope | Compare Vanilla ESM + Vite and Single-file HTML first |
| Coupled physics and view | Domain math written inside Three.js render loop | Extract pure `computeState(params)` into `src/model/` |
| Over-engineered backend | Added database/auth for client-side primer | Persist progress in `localStorage` unless sync is required |
| Missing revisit trigger | ADR gives verdict with no migration signal | Add measurable trigger (bundle size, lesson count, FPS) |

## Anti-Patterns

- Do NOT bundle 3 questions into one discovery turn; ask one decision-splitting question.
- Do NOT pick 3D WebGL solely for visual flash when a 2D SVG diagram explains the concept clearer.
- Do NOT invent exact traffic, RAM, or latency budgets without tagging `estimate — not measured`.
- Do NOT mark an ADR `Accepted` before explicit user sign-off; always start at `Status: Proposed`.
- Do NOT add backend servers, Docker, or databases for static client-side learning primers.
- Do NOT default to Rust WASM or Effect-TS for simple SVG/book primers or on Flash-tier models.

## Examples

### Basic Example

Topic: `DNS Resolution Walkthrough` (1 lesson, 5 steps, offline shareable).
Decision: Lineage A (2D blueprint SVG), single-file static HTML (`index.html`), pure state array of 5 phases, `Status: Proposed`.

### Advanced Example

Topic: `Horology Lab — How a Mechanical Watch Works` (5 lessons, bilingual EN/VI, 2D energy chain + 3D cutaway + faults + challenges).
Decision: Lineage C (Hybrid). Compare Single-file HTML (rejected: bulky Three.js inline), Vite + Vanilla ESM + lazy Three.js (recommended: fast SVG first paint, zero hydration overhead), and Vite + React (runner-up: revisit if > 15 lessons). Model isolated in `src/model/watchModel.js`.
