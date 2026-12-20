# ADR-001: Horology Lab Architecture & Visual Lineage

- **Status:** Proposed
- **Date:** 2026-12-20
- **Lineage:** Lineage C (Hybrid: Instant 2D Editorial SVG + Lazy 3D Procedural Cutaway + Fault Lab)

## Context
Build **Horology Lab — How a Mechanical Watch Works** to validate the 7-skill `primer-craft` suite end-to-end on a brand-new topic. Hard constraints: bilingual (`EN` + `VI`), zero backend, fast initial paint (`LCP <= 2.5 s`, `CLS <= 0.1`), desktop `1440×900` and mobile `390×844` responsiveness, ASD-STE100 micro-copy, and real horological ratios checked by hand.

## Facts, Assumptions, and Unknowns
- **Confirmed:** Local Node.js, npm, Python 3, and Google Chrome are available; `primer-craft` skills are installed under `~/.config/_skills_/primer-*`.
- **Assumed (reversible):** Learners study a classic 4 Hz (`28,800 vph`) Swiss lever caliber with 42 h power reserve; progress is stored locally in `localStorage`.
- **Unknown:** Target learner GPU capability; mitigated by DPR capping (`<= 2`), lightweight procedural geometry, and automatic 2D SVG fallback if WebGL fails.

## Options Considered

| Option | Pros | Cons | When to Pick |
|---|---|---|---|
| **Option 1 (Recommended): Vite + Vanilla ESM + Lazy Three.js** | Tiny initial entry bundle *(estimate — not measured: < 60 KB)*; instant inline 2D SVG Lesson 1; zero framework hydration overhead; clean pure `watchModel.js` | Manual DOM view rendering requires disciplined module boundaries | 3–12 lessons in Hybrid 2D+3D lineage |
| **Option 2: Single-file Static HTML + Inline SVG/Three** | Zero build, one shareable file | Inline Three.js bloats initial HTML *(estimate — not measured: > 700 KB)* and slows LCP/crawlers | 1–2 lesson 2D-only explainers |
| **Option 3: Vite + React + Three Fiber** | Strong component composition for large courses | Higher initial JS overhead *(estimate — not measured: > 180 KB)* before 3D loads; unnecessary for 5 focused lessons | 15+ lessons with shared authoring suite |

## Decision & Single-Source Model
Choose **Option 1**: Vite + Vanilla ESM + lazy `import('three')`.
- **Single-source physics (`src/model/watchModel.js`)**: zero DOM or Three.js imports. Hand-checked gear train: `72T barrel -> 12L/64T center -> 8L/60T third -> 8L/60T fourth (1 rev/min) -> 15T escape wheel (4 Hz = 8 ticks/sec = 125 ms half-swing)`.
- **5 Lessons**: `01 Energy Chain` (2D SVG), `02 Gear Train` (3D cutaway + exploded `E` + synced 2D ratio schematic), `03 Escapement` (4-phase ms timing inspector + live zoom + optional WebAudio tick), `04 Fault & Regulation Lab` (interactive sliders + 4 faults + Warning/Cause/Fix + harmonic wave), `05 Watchmaker's Bench` (3 diagnostic missions evaluated against `watchModel.js`).

## Risks & Mitigations
- **Headless WebGL unavailable / low GPU** → Catch WebGL failure and render an interactive 2D SVG movement schematic driven by `watchModel.js`.
- **Font layout shift (`CLS`)** → Use `display=swap` + matched system fallbacks + explicit stage `min-height`.

## Revisit Triggers
- Revisit Option 3 (React/Preact) if the curriculum grows beyond `15` lessons or requires collaborative lesson authoring.
- Revisit procedural geometry detail if mobile frame times exceed `33 ms` *(estimate — not measured)*.
