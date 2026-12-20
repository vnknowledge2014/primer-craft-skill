# DESIGN.md — Horology Lab

## Overview
Watchmaker's archival workbench for a 4 Hz mechanical watch primer: calm drafting paper, crisp ink outlines, ruby focal accent, and tactile diagnostic play.

## Colors
- Light: canvas `#f6f1e6`, surface `#fbf8f0`, sunk `#eae2d2`, ink `#1e222b`, ink-2 `#434956`, muted `#596070`, accent `#b83b1d`, link `#1f4f8f`, brass `#7d5612`, ok `#1b6445`, warn `#8f4700`.
- Dark: canvas `#101624`, surface `#161f33`, sunk `#0b101b`, ink `#edf1f7`, ink-2 `#c4cddc`, muted `#8f9db5`, accent `#f08a59`, link `#7eb0f5`, brass `#e0b354`, ok `#5dd39e`, warn `#f4b266`.

## Typography
- Display: Barlow Condensed 700 (`1.25–1.75rem`, tight tracking).
- Body: Barlow 400–600 (`15–16px`, `1.5` line-height, `<= 60ch`).
- Mono: JetBrains Mono ONLY for telemetry, ratios, ms timings, keycaps (`tabular-nums`).

## Layout
- 4px grid. Desktop (`>1040px`): 3-column workbench (`224px / 1fr / 340px`, `16px` gap).
- Mobile (`<=600px`): single column, horizontal lesson strip, `2x2` metrics, `>=40px` tap targets, zero horizontal page overflow.

## Elevation & Depth
- Flat tonal surface hierarchy (`canvas -> surface -> sunk`) paired with `1px` hairline borders. Zero blurred drop shadows.

## Shapes
- Cards `10px`, controls `8px`, tags/keycaps `4px`, pills `999px`. Primary/active stroke `1.5px` solid.

## Components
- Sticky topbar with live progress pill, native `<dialog closedby="any">` search & shortcuts, ARIA underline tabs, proportional 4-phase bar, scrolling Timegrapher SVG, Undo + 3-tier Hint controls.

## Motion & Game-Feel
- Ease-out `160ms` settle; overshoot `cubic-bezier(0.34,1.56,0.64,1)` pops (`light`).
- Trauma-squared sine kick (`medium`/`major`) on fault injection; 6-dot radial burst on Case solve.
- Gate ALL motion behind `prefers-reduced-motion: no-preference` AND the Juice toggle.

## Do's and Don'ts
- Do: keep ruby accent on 1–2 focal items, real horological ratios, WCAG `>=4.5:1` contrast, instant 2D SVG Lesson 1.
- Don't: neon glows, blanket mono prose, fake XP/streak spam, or eager Three.js imports on initial paint.
