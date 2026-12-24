# DESIGN.md — English Coach

## Overview
Friendly Treehouse Campus for one Vietnamese adult learner: calm mint paper, original PDF book pages as the stage, one leaf-green action per view.

## Colors
- Light: canvas `#f7faf8`, surface `#ffffff`, sunk `#ebf2ee`, ink `#1e293b`, ink-2 `#475569`, accent `#157a3d`, link `#0b6699`, ok `#157a3d`, warn `#8c4f00`, bad `#b42b58`.
- Dark: canvas `#16202a`, surface `#1e2b38`, sunk `#0f1720`, ink `#eef4f8`, ink-2 `#b8c7d6`, accent `#34d399`, link `#56b4e9`, ok `#34d399`, warn `#ffd247`, bad `#ff82ab`.
- Track caps: core green, grammar `#0b6699`, words `#6a42a3`, business `#8c4f00`, junior `#b42b58`.

## Typography
- Display: Quicksand/Nunito/ui-rounded 700. Body: Work Sans/system-ui 400–600, 16px, 1.55 lh.
- Mono only for counts, IPA and keycaps (`tabular-nums`).

## Layout
- 4px grid. Desktop: 232px nav (with `⌘K` search, theme, sound) + fluid main (max 1240px). Unit view: book page left, coach panel right (`1fr` / `430px`).
- <= 760px: sticky utility top bar + bottom tab bar, single column, >= 48px taps, zero horizontal overflow.

## Elevation & Depth
- Flat tonal steps canvas -> surface -> sunk with 1px hairlines. No blurred shadows.

## Shapes
- Cards 14px, controls 10px, chips 999px, tiles 8px. Track cap strip 6px with 5 progress dots.

## Components
- Tactile primary button (2px bottom lip); mastery dots; 5-beat Khan Mastery Arc SVG; 14-day study chart SVG; quiz tiles + Undo/Reset; 3-tier Socratic hints; native `<dialog>` `⌘K` search; streaming Stop button.

## Motion & Game-Feel
- 160ms ease-out settle; light `pop`, medium `detent`, major `shake`; muted-by-default WebAudio cues (gesture-gated). Respect `prefers-reduced-motion` and user toggles.

## Do's and Don'ts
- Do: book page first, warm growth-mindset copy, WCAG >= 4.5:1, 100% offline book-grounded fallback.
- Don't: XP bars, confetti, streak guilt, neon glow, more than one accent per view.
