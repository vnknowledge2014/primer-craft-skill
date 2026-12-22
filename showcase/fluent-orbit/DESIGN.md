# DESIGN.md — Fluent Orbit

## Overview
Editorial English-to-IELTS workbench built on 21 *English for Everyone* books, PARA notes, *Learning How to Learn*, and Orbi SVG mascot. Calm paper meets crisp tactile play.

## Colors
- Light: canvas `#f8f6ef`, surface `#ffffff`, sunk `#ece8dc`, ink `#17202a`, ink-2 `#3d4856`, muted `#536070`, accent `#0f4c81`, leaf `#176b45`, warm `#9a4700`, err `#b3261e`.
- Dark: canvas `#0f1523`, surface `#162033`, sunk `#090e18`, ink `#eef2f8`, ink-2 `#c4cfdf`, muted `#8f9fb8`, accent `#6eb6ff`, leaf `#5cd69d`, warm `#f5b661`, err `#ff8a80`.

## Typography
- Display: Space Grotesk 700 (`1.2–1.65rem`, tight tracking).
- Body: Inter 400–600 (`15–16px`, `1.55` line-height, `<= 64ch` reading prose).
- Mono: JetBrains Mono 500–600 ONLY for band scores, timers, keycaps, counts, and Markdown frontmatter (`tabular-nums`).

## Layout
- 4px grid. Desktop (`>1040px`): calm multi-pane workbench; Lesson 1 launches live above the fold with zero hero wall.
- Mobile (`<=600px`): single column, horizontal pill navigation scroll, `>=48px` tap targets, zero horizontal page overflow.

## Elevation & Depth
- Flat tonal steps (`canvas -> surface -> sunk`) paired with `1px` hairline borders. Zero blurred drop shadows or neon glows.

## Shapes
- Cards `12px`, buttons/inputs `8px`, keycaps/tags `4px`, pills/status chips `999px`. Focus rings `2px` solid accent with `2px` offset.

## Components
- Sticky topbar: `4-Skill Lab`, `21-Book Roadmap`, `PARA Notebook`, `Learn How to Learn`, AI Tutor, `EN/VI`, theme, Juice, Audio (muted), `Cmd+K`, `?`.
- Native `<dialog closedby="any">` for Search/Shortcuts. Accessible SVGs (`role="img"`, `<title>`, `<desc>`).
- 4-step lesson bar, Undo (`Ctrl+Z`), 3-tier Hints, SM-2 deck, Pomodoro timer, BYOK Ollama tutor with `/grill-me` cards.

## Motion & Game-Feel
- Ease-out `160ms` settles; overshoot `cubic-bezier(0.34,1.56,0.64,1)` pops for Orbi and snaps.
- Gentle trauma-squared shake on mistakes; 6-dot spark burst on streaks and mastered chunks.
- Gate ALL motion behind `prefers-reduced-motion: no-preference` AND `[data-juice="on"]`.

## Do's and Don'ts
- Do: WCAG `>=4.5:1` contrast, cobalt accent on 1–2 focal controls, leaf green for mastery, warm amber for hints/diffuse mode, Active Recall lock before reveals.
- Don't: marketing hero walls, Three.js bloat, blanket mono prose, neon glow, or hardcoded API keys.
