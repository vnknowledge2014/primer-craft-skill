# Verification Report — TypeRail Lab v4 (Complete Edition: 19/19 Chapters Live)

- **Project:** `/Users/mike/.gemini/antigravity/scratch/primer-craft/showcase/typerail-lab/`
- **Date:** 2026-12-21
- **Status:** **Milestones 1, 2, and 3 Complete (`19/19` chapters LIVE)**
- **Architecture:** `docs/adr-002-interactive-book.md` (Single-Source Web + Compiled Print Book, Vite lazy chunks, zero runtime deps)
- **Effort:** `arcade` (5 / 8 passes kept, 0 discards, 5 / 5 signoff gates verified)

## 1. Static Quality Gates

| Gate | Script | Result | Details |
|---|---|---|---|
| Design System | `check_design_md.py DESIGN.md` | **PASS** | `2,339 chars` (`~585 tokens`), `9/9` sections, `2` palettes (Light + Dark), `0` errors, `0` warnings |
| Copy & Anti-Slop | `lint_ste_copy.py` (7 JSON files) | **PASS** | `glossary` (`75`), `act1` (`124`), `act2` (`69`), `act3` (`101`), `act4` (`66`), `act2to4Book` (`42`), `lessons` (`144`) → **`621` English strings, `0` errors, `0` warnings** |
| SVG Geometry & Contrast | `verify_primer_svg.py` on EN + VI HTML books + `tokens.css` | **PASS** | **`76` embedded SVGs checked** (`38` EN + `38` VI), `0` errors, `0` warnings |
| Pure Model Unit Tests | `node --input-type=module` | **PASS** | `v3 -> v4` migration + all Act I–IV models (`Ch 01..Ch 19`) + 3 Boss Arenas & Undo |
| Compiled Offline Books | `npm run build:book` | **PASS** | `TypeRail-Book-EN.{md,html}` (`5,326w`, `38` SVGs, `182.6 kB` HTML) & `TypeRail-Book-VI.{md,html}` (`6,279w`, `38` SVGs, `188.8 kB` HTML) |

## 2. Production Bundle (`vite build`, 414 ms)

- **Initial entry load:** `index.html` (`2.01 kB` gzip) + `style.css` (`4.25 kB` gzip) + `index.js` (`40.05 kB` gzip) = **`46.31 kB` gzip** (`ch01` eager for instant LCP / `CLS = 0`).
- **18 separate lazy chapter chunks (`ch02..ch19`):** `0.55 kB` to `2.19 kB` gzip each.
- **4 shared lazy diagram/book chunks:** `diagramsAct2` (`7.20 kB`), `diagramsAct4` (`7.18 kB`), `diagrams2d` (`7.51 kB`), `diagramsAct3` (`8.52 kB`), `act2to4Book` (`9.91 kB`).
- Zero runtime npm dependencies.

## 3. Google Lighthouse v13.9.1 (Mobile, Median of 3)

| Category | Score |
|---|---|
| **Performance** | **`100`** |
| **Accessibility** | **`100`** |
| **Best Practices** | **`100`** |
| **SEO** | **`100`** |
| **Agentic Browsing** | **`75`** |

**Lab Core Web Vitals (median of 3):** `LCP 1,171 ms` (`1.2 s`), `FCP 1.2 s`, `CLS 0` (`0.0001`), `TBT 68 ms` (`70 ms` rounded display), `Speed Index 1.2 s`. Zero `runWarnings`.

## 4. Browser Playtest (`before -> input -> after`)

- **Console / uncaught errors:** **`0` / `0`**.
- **Desktop `1440×900`:**
  - `Outline (19)`: **19/19 chapters LIVE**, zero `M2`/`M3` badges; `Escape` closes dialog.
  - **Ch 06**: `"G12"` rejected; `Address Edited` → Entity `True` vs Value Object `False`.
  - **Ch 07**: `payCart` on `EmptyCart` → `COMPILER BLOCKED`; `addItem` → `payCart` → `paid`.
  - **Ch 08**: Monoid `Max` (`mempty: -∞`), `Text` (`""`), `Law Holds: TRUE`; Foldable `foldr` → `60`.
  - **Ch 09**: `OOP Container` (`3 mocks`) vs `Partial App DI` (`0 mocks`, `Ready`).
  - **Ch 10**: `Either` + `Faulty` + `lmap` → `Left (ValErr "bad")`.
  - **Ch 12**: `Nested Pyramid` (`Depth 3`) vs `Transformer Stack` (`Depth 1`).
  - **Ch 13 (Act III Boss)**: Case 1 cleared (`★★★`, `3/12★ -> 4/12★`), `Undo` reverted (`25%`, `Moves: 0`), `Hint 1/3` displayed.
  - **Ch 14**: `Shared Kernel` + `Rename Field` (`9 files broken`) vs `ACL Adapter` (`0 broken`); `Anti-Corruption Layer` Concept Lookup dialog opened and closed with single `Escape`.
  - **Ch 16**: `4x Orders` `Effect+CRUD` (`480 ms`, `180 ms lock`) vs `Aff+CQRS` (`120 ms`, `0 ms lock`).
  - **Ch 17**: `Guarded FFI` off (`HIGH`) vs on + `Rename Field` (`0%` risk, `2` compiler flags, `0` silent drift).
  - **EN / VI & Dark Mode**: Verified on Ch 17 cleanly.
- **Mobile `390×844` (Light theme, Ch 13):**
  - Zero horizontal page scroll (`body` `375px` inside `390px` viewport).
  - Stacked Act headings cleanly inside `<nav>` (`Act I..IV`).
  - Ch 13 4-bar Analyzer SVG fits cleanly (`327px` inside `355px` card).
