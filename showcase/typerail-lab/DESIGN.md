# DESIGN.md — TypeRail Lab

## Overview
Archival research book & workbench for PureScript, FP, and Functional DDD: calm drafting paper, crisp hairlines, cobalt focal accent, green/crimson railway tracks, Book/Lab modes, and tactile play.

## Colors
- Light: canvas `#f8f7f3`, surface `#ffffff`, sunk `#eceae2`, ink `#161b26`, ink-2 `#3d4659`, muted `#525d73`, accent `#0f4c81`, link `#0f4c81`, ok `#136844`, warn `#9a4700`, err `#b3261e`.
- Dark: canvas `#0d1320`, surface `#141d2f`, sunk `#080d17`, ink `#eef2f8`, ink-2 `#c4cfdf`, muted `#8f9fb8`, accent `#6db3f8`, link `#6db3f8`, ok `#5cd69d`, warn `#f4b362`, err `#ff8a80`.

## Typography
- Display: Space Grotesk 700 (`1.2–1.65rem`, tight tracking).
- Body: Inter 400–600 (`15–16px`, `1.55` line-height, `<= 62ch` in Book Mode).
- Mono: JetBrains Mono 500–600 ONLY for PureScript code, type signatures, counts, and keycaps (`tabular-nums`).

## Layout
- 4px grid. Lab (`>1040px`): 3-column (`256px / 1fr / 336px`). Book (`>1040px`): 2-column (`256px / minmax(0,820px)` centered), live SVG above the fold.
- Mobile (`<=600px`): single column, horizontal chapter strip, `2x2` metrics, `>=40px` tap targets, zero horizontal page overflow.

## Elevation & Depth
- Flat tonal steps (`canvas -> surface -> sunk`) plus `1px` hairline borders. Zero blurred drop shadows or neon glows.

## Shapes
- Cards `10px`, controls `8px`, code tags/keycaps `4px`, pills `999px`. Active stroke `1.5px` solid.

## Components
- Sticky topbar with Book/Lab switch, 18-Ch Outline button, EN/VI, theme, Juice, Audio, `Cmd+K`, `?`.
- Native `<dialog closedby="any">` for Concept Lookup, 18-Ch Outline, Search, and Shortcuts.
- Book Mode: `62ch` prose, Metaphor callout, Concept chips, embedded SVG figure, Mini-Check card. Print HTML reuses exact light SVGs.

## Motion & Game-Feel
- Ease-out `160ms` settle; overshoot `cubic-bezier(0.34,1.56,0.64,1)` pops (`light`).
- Layered sine trauma-squared kick (`medium`/`major`) on crashes; 6-dot radial burst on Case solve.
- Gate ALL motion behind `prefers-reduced-motion: no-preference` AND the Juice toggle.

## Do's and Don'ts
- Do: cobalt accent on 1–2 focal nodes, green `Right` vs crimson `Left` tracks, WCAG `>=4.5:1` contrast, orthogonal SVG elbows.
- Don't: Three.js bloat, blanket mono prose, fake XP/streak spam, or marketing hero walls above the stage.
