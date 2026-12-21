---
name: primer-architect
description: Constraint-first architecture, visual lineage, and curriculum advisor for interactive visual learning primers. Decides 2D SVG vs 3D procedural vs Hybrid, compares 2-3 viable web stacks without bias, designs a single-source state model, and drafts a Proposed ADR. Use when planning a new primer app or choosing its stack and curriculum shape.
---

# Primer Architect — Curriculum & Stack Decision Advisor

Choose the simplest architecture that delivers Dilum-level clarity without over-engineering or default-stack bias. Adapted from `tech-me` and empirically grounded in `dilum.dev/primers`.

## Prerequisites

- A clear topic or learning goal (plus optional audience, language, or offline constraints).
- Read access to `references/lineage-decision-matrix.md` and `references/state-machine-contract.md`.
- Optional project folder if inspecting an existing repo before recommending changes.

## Usage

### Step 1: Orient on Constraints and Modes

Pick a mode before advising:
- **Default mode**: Ask **one** high-impact, decision-changing question per turn (include a 2-path preview like "if offline single-file -> Path A; if multi-lesson 3D -> Path B"). Stop asking once unknowns cannot flip the architecture.
- **Quick mode**: Ask **0** questions. Adopt minimal reversible defaults, record assumptions, and label unmeasured numbers `estimate — not measured`.

### Step 2: Select Visual Lineage (2D, 3D, or Hybrid)

Open `references/lineage-decision-matrix.md`. Match the domain:
- Abstract logic, algorithms, protocols, crypto, finance -> **Lineage A (2D Editorial/Isometric SVG)**.
- Physical mechanisms, circuits, hardware, anatomy -> **Lineage C (Hybrid: lazy 3D cutaway + synced 2D schematic)**.
- Pure spatial exploration or assembly -> **Lineage B (3D procedural workbench)**.

### Step 3: Compare 2–3 Viable Web Stacks

Evaluate complete options (architecture + build + deploy) against hard constraints:
- Option 1: Single-file static HTML + inline SVG (zero build, best for 1-lesson 2D explainers).
- Option 2: Vite + Vanilla ESM + lazy `import('three')` (tiny initial JS, zero framework overhead).
- Option 3: Vite + React/Preact + SVG/Three (worth it only for 20+ stateful lessons or shared component library).

Run the bias check: *Would this stack still win if familiarity were held equal?* Never quote unmeasured KB or ms figures without marking them `estimate — not measured`.

### Step 4: Design the Single-Source State Model

Copy `references/state-machine-contract.md`. Keep domain math, faults, and challenge checks in `src/model/<topic>Model.js` with **zero DOM/Three.js imports**. Expose pure `applyAction(state, action)` behind `ActionIntent` (`NEXT`/`PREV`/`ADJUST_UP`/`ADJUST_DOWN`/`CONFIRM`/`UNDO`/`HINT`/`RESET`) for Undo and multi-platform shells (`primer-platforms`). Persist via versioned `localStorage` or SQLite WASM (`primer-zero-cost`).

### Step 5: Draft the ADR & Init Persistent Journal

Use `assets/adr-template.md` for `docs/adr-001-architecture.md` (`Status: Proposed`), add `$0` triggers (`primer-zero-cost`), and run `primer loop init . --topic "<name>" --effort arcade --brief "<goal>"`.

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

## Examples

### Basic Example

Topic: `DNS Resolution Walkthrough` (1 lesson, 5 steps, offline shareable).
Decision: Lineage A (2D blueprint SVG), single-file static HTML (`index.html`), pure state array of 5 phases, `Status: Proposed`.

### Advanced Example

Topic: `Horology Lab — How a Mechanical Watch Works` (5 lessons, bilingual EN/VI, 2D energy chain + 3D cutaway + faults + challenges).
Decision: Lineage C (Hybrid). Compare Single-file HTML (rejected: bulky Three.js inline), Vite + Vanilla ESM + lazy Three.js (recommended: fast SVG first paint, zero hydration overhead), and Vite + React (runner-up: revisit if > 15 lessons). Model isolated in `src/model/watchModel.js`.
