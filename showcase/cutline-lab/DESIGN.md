# DESIGN.md — Cutline Lab v2.0

## Overview
Standalone `$0/mo` in-browser Web NLE and learning studio (clean-room MIT). Archival warm editing desk by default, dark editing suite toggle, flat tonal panels, zero desktop bridge, zero neon slop.

## Colors
- Light: canvas `#f6f1e6`, surface `#fbf8f0`, sunk `#eae3d2`, ink `#1e222b`, ink-2 `#4a5160`, accent `#9e2f14`, ok `#1d5a42`, warn `#8a5200`, link `#1f4f8a`
- Dark: canvas `#101624`, surface `#172033`, sunk `#0b101b`, ink `#eef2f7`, ink-2 `#b4c0d2`, accent `#f08a59`, ok `#5cd6a0`, warn `#f2be5c`, link `#7cb4ff`

## Typography
- Display: `Barlow Condensed`, sans-serif (700) for headers and lesson titles.
- Body: `Barlow`, system-ui, sans-serif (400/500/600) for prose, controls, and pills.
- Mono: `JetBrains Mono`, monospace ONLY for timecodes, FPS, tool calls, and keycaps (`tabular-nums`).

## Layout
- 4px base grid; max width 1400px.
- Desktop `>= 1024px`: 2-column workbench (WebGL2 monitor + timeline + studio left ~62%, guide/AI/export right ~38%).
- Mobile `< 1024px`: `minmax(0, 1fr)` single column, horizontal scroll lesson strip, `>= 48px` tap targets, zero x-overflow.

## Elevation & Depth
- Flat tonal surface steps (`sunk` < `canvas` < `surface`) with crisp `1px` ink-alpha hairlines.
- No heavy blurred shadows or glassmorphism; playhead uses sharp 2px crimson line.

## Shapes
- Panels: `8px` radius. Clips & buttons: `6px` radius. Badges/pills: `999px`. SVG elbows: `r=8`.

## Components
- Lesson strip, live WebGL2 `<canvas>` monitor, OPFS media bin, color/transition/cutout studio, WebAudio/SRT controls, MP4/WebM export bar, 4-lane SVG timeline, Vision AI Director, `Cmd+K` dialog.

## Motion & Game-Feel
- Curves: `cubic-bezier(0.22, 1, 0.36, 1)`. Pop: `160ms`. Trauma-squared kick uses layered sines (zero `Math.random()`).
- Gate behind `prefers-reduced-motion: no-preference` and `Juice` toggle. Audio muted until clicked.

## Do's and Don'ts
- Do keep crimson accent on 1–2 focal items (playhead / active action) per view.
- Do keep English procedures `<= 20w` and descriptions `<= 25w`.
- Don't eagerly bundle ML weights or break `COOP`/`COEP` headers.
- Don't reference desktop bridges, hardcoded keys, or diagonal SVG arrows.
