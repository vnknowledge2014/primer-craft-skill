# DESIGN.md — English Coach

## Overview
Studio Friendly Treehouse Campus for one Vietnamese adult learner: calm mint paper, original PDF book pages as the stage, zero OS emojis, one leaf-green action per view.

## Colors
- Light: canvas `#f7faf8`, surface `#ffffff`, sunk `#ebf2ee`, ink `#1e293b`, ink-2 `#475569`, accent `#157a3d`, link `#0b6699`, ok `#157a3d`, warn `#8c4f00`, bad `#b42b58`.
- Dark: canvas `#16202a`, surface `#1e2b38`, sunk `#0f1720`, ink `#eef4f8`, ink-2 `#b8c7d6`, accent `#34d399`, link `#56b4e9`, ok `#34d399`, warn `#ffd247`, bad `#ff82ab`.
- Track caps: core green, grammar `#0b6699`, words `#6a42a3`, business `#8c4f00`, junior `#b42b58`.

## Typography
- Display: Quicksand/Nunito/ui-rounded 700 (`-0.02em`). Body: Work Sans/system-ui 400–600, 15.5px, 1.55 lh.
- Mono strictly for counts, IPA, audio time, and keycaps (`tabular-nums`).

## Layout
- 4px grid. Desktop: 236px tinted nav (`⌘K`, theme, sound) + fluid main (max 1260px). Unit view: book page left, compact Khan arc + 3-tab Coach Workbench right (`1fr` / `440px`).
- <= 760px: sticky 56px top bar + bottom tab bar, `grid-template-rows: auto 1fr` (`CLS = 0`), >= 48px taps, zero overflow.

## Elevation & Depth
- Flat tonal steps canvas -> surface -> sunk with 1px hairlines. Zero blurred shadows.

## Shapes
- Cards 14px, controls 10px, chips 999px, tiles 8px. Track cap strip 6px with 5 progress dots.

## Components
- Unified 1.75px `currentColor` SVG icons (`icons.js`); geometric SVG spot illustrations; tactile buttons; 5-beat Khan Arc SVG; 14-day study chart SVG; 3-tab Coach Workbench (`Tóm tắt | Luyện tập | Audio & Mở rộng`); Studio Audio Player (HTTP Range, ±5s, speed, A–B loop); `⌘K` `<dialog>`.

## Motion & Game-Feel
- 160ms ease-out settle; light `pop`, medium `detent`, major `shake`; muted-by-default WebAudio. Respect `prefers-reduced-motion`.

## Do's and Don'ts
- Do: book page first, zero OS emojis, WCAG >= 4.5:1, offline-safe fallback, local A–B audio loop.
- Don't: OS color emojis in UI chrome, XP bars, confetti, neon glow, stacked 4-card sidebars.
