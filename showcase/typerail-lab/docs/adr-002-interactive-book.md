# ADR-002: Single-Source Bilingual Interactive Book Edition

- **Status:** Proposed
- **Date:** 2026-12-21
- **Trigger:** `ADR-001` revisit threshold (`> 15` lessons / dual Web + Print Book output) fired when expanding TypeRail Lab into an 18-chapter bilingual interactive book covering *Functional Programming Made Easier* (Scalfani, Ch 1–30) and *Domain Modeling Made Functional* (Wlaschin, Ch 1–13).

## Context & Constraints
- One source of truth must feed both the interactive **Web App** (Book Mode + Lab Mode) and an offline **Print-Ready Book** (Markdown + `@media print` HTML/PDF) in **English (ASD-STE100)** and **Vietnamese**.
- Initial web paint must stay lean (`CLS = 0`, `LCP <= 1.3s`, zero runtime framework deps).
- Existing `typerail_lab_v2` (and `v1`) learner progress must migrate safely to `typerail_lab_v3` (`schemaVersion: 3`).

## Options Compared
| Option | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| Monolithic single-bundle SPA | Simple wiring | All 18 chapters + prose bloat initial JS bundle | Rejected |
| **Vite 6 Dynamic-Import Chapter Factory + Node Book Compiler** | Zero runtime deps, eager `ch01` + lazy per-chapter chunks, single-source static-first SVGs reused in both Web and Print Book | Requires small chapter loader contract | **Recommended** |
| Astro + MDX | Great static book tooling | Adds framework/build toolchain; weaker shared live state engine | Runner-up |

Bias check: Vite + Vanilla ESM + Node compiler still wins over Astro/MDX because every book chapter embeds live stateful PureScript simulations driven by one pure `applyAction()` store.

## Contract
- `src/chapters/chXX.js`: exports `{ id, num, act, renderSvg, renderCode, buildTelemetry, buildControls, beforeAfter }`.
- `src/chapters/loader.js`: eager-imports `ch01` (instant LCP / `CLS = 0`), dynamic-`import()`s all other chapters so Vite splits them into separate chunks.
- `scripts/compile_book.mjs`: runs via `npm run build:book`, compiles `book-dist/TypeRail-Book-{EN,VI}.{md,html}` directly from the same JSON prose, glossary, and static-first SVG renderers.
- Persistence: `localStorage["typerail_lab_v3"]` (`schemaVersion: 3`) with fallback read & migration from `typerail_lab_v2`.

## Revisit Triggers
- Re-evaluate Astro/MDX if external authors submit raw prose PRs without interactive simulations.
- Re-evaluate Web Worker compilation if an embedded live PureScript compiler is added.
