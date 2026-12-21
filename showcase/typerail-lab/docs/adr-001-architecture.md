# ADR-001: TypeRail Lab Architecture & Visual Lineage

- **Status:** Proposed
- **Date:** 2026-12-21
- **Topic:** TypeRail Lab — PureScript + Functional Programming + Functional DDD (Novice -> Master)
- **Sources:**
  - Book 1: *Functional Programming Made Easier* (Charles Scalfani, Ch 1–30, PureScript)
  - Book 2: *Domain Modeling Made Functional* (Scott Wlaschin, Ch 1–13, F# ideas adapted to idiomatic PureScript)

## Context & Constraints
- Abstract software architecture, type systems, monadic pipelines, and bounded contexts — zero physical 3D mechanisms.
- Bilingual (`EN` + `VI`) with ASD-STE100 simplified English (`<= 20w` procedures, `<= 25w` descriptions).
- Must launch directly into an interactive visual stage with zero marketing wall, zero runtime framework bloat, exact Undo (`Ctrl+Z`), and fast mobile LCP.
- Offline-friendly client-side progress persisted locally (`schemaVersion: 2`, safe `v1 -> v2` migration).

## Visual Lineage Decision
- **Chosen:** **Lineage A — 2D Editorial SVG + Pure State Simulator**.
- **Skipped:** `primer-sim-3d` / Three.js. FP pipelines, algebraic state spaces, two-track railroads, and onion rings are clearer on a flat 4px orthographic grid. Skipping WebGL avoids ~500 KB (`estimate — not measured` before build) of unused runtime JS and keeps mobile paint instant.

## Stack Comparison (3 Viable Options)
| Option | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| Single-file static HTML | Zero build step | Hard to organize 6 lessons, live PureScript snippets, bilingual JSON, and Undo engine | Rejected |
| **Vite 6 + Vanilla ESM + Inline 2D SVG** | Zero runtime dependencies, instant SVG paint, clean module isolation, tiny bundle | Manual DOM binding helpers | **Recommended** |
| Vite + React / Preact | Component ecosystem | Extra runtime JS and hydration overhead for 6 self-contained lessons | Runner-up |

Bias check: Would Vite + Vanilla ESM still win if framework familiarity were equal? Yes — 6 deterministic SVG views driven by a single pure `applyAction()` store need no virtual DOM reconciler.

## State Model Contract
- Domain logic lives exclusively in `src/model/fpDddModel.js` (**zero DOM imports**).
- Pure transition signature: `applyAction(state, action) -> { state, events }`.
- Events drive optional visual juice (`light` / `medium` / `major`) and optional WebAudio chimes without coupling physics to rendering.
- Versioned persistence under `localStorage["typerail_lab_v2"]` (`schemaVersion: 2`) with safe fallback migration from `v1`.

## Revisit Triggers
- Re-evaluate Preact/React if lesson count exceeds `15` or external interactive editors are embedded.
- Re-evaluate Web Worker offloading if real PureScript compiler execution (not deterministic simulation) is later added.
