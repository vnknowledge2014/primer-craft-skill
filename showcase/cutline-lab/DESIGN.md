# DESIGN.md — Cutline Lab

## Overview
Editorial cutting-desk workbench for learning Concat video editing, MCP JSON-RPC automation, and `gemma4:31b-cloud` AI direction. Warm archival paper by default, crisp dark editing suite toggle, flat tonal panels, zero neon slop.

## Colors
- Light: canvas `#f6f1e6`, surface `#fbf8f0`, sunk `#eae3d2`, ink `#1e222b`, ink-2 `#4a5160`, accent `#9e2f14`, ok `#1d5a42`, warn `#8a5200`, link `#1f4f8a`
- Dark: canvas `#101624`, surface `#172033`, sunk `#0b101b`, ink `#eef2f7`, ink-2 `#b4c0d2`, accent `#f08a59`, ok `#5cd6a0`, warn `#f2be5c`, link `#7cb4ff`

## Typography
- Display: `Barlow Condensed`, sans-serif (700) for headers and lesson titles.
- Body: `Barlow`, system-ui, sans-serif (400/500/600) for prose, controls, and pills.
- Mono: `JetBrains Mono`, monospace ONLY for timecodes, FPS, JSON-RPC lines, and keycaps (`tabular-nums`).

## Layout
- 4px base grid; max width 1400px.
- Desktop `>= 1024px`: 2-column workbench (stage + timeline left ~62%, lesson/inspector/AI right ~38%).
- Mobile `< 1024px`: stacked single column, horizontal scroll lesson strip, `>= 48px` tap targets, zero x-overflow.

## Elevation & Depth
- Flat tonal surface steps (`sunk` < `canvas` < `surface`) with crisp `1px` ink-alpha hairlines.
- No heavy blurred shadows or glassmorphism; active playhead uses sharp 2px crimson line.

## Shapes
- Panels: `8px` radius. Clips & buttons: `6px` radius. Badges/pills: `999px`. SVG elbows: `r=8`.

## Components
- Lesson strip tabs, aspect ratio switch (`16:9`/`9:16`), transport bar, timeline track lanes (`V2`/`V1`/`A1`/`A2`), `Cmd+K` dialog, Hint 1–3 ladder, AI Director drawer, JSON-RPC log.

## Motion & Game-Feel
- Curves: `cubic-bezier(0.22, 1, 0.36, 1)`. Pop: `160ms`. Trauma-squared kick uses layered sines (zero `Math.random()`).
- Gate behind `prefers-reduced-motion: no-preference` and user `Juice` toggle. Audio muted until clicked.

## Do's and Don'ts
- Do keep primary crimson accent on 1–2 focal items (playhead / active cut) per view.
- Do keep every English procedure `<= 20w` and description `<= 25w`.
- Don't use monospace for long prose or fake XP/badge spam.
- Don't ship hard-coded tokens, low-contrast disabled text, or diagonal SVG arrows.
