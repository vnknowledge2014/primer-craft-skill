# Compact 9-Section `DESIGN.md` Schema & 5 Primer Archetypes

Raw brand files in `VoltAgent/awesome-design-md` run 20–44 KB (~6,000–12,000 tokens). Always compress into this **<= 2,400-char (~600-token)** 9-section contract.

## 1. Canonical 9-Section Template

```markdown
# DESIGN.md — <App Name>

## Overview
One sentence naming domain, mood, and primary visual metaphor.

## Colors
- Light: canvas `#f6f1e6`, surface `#fbf8f0`, sunk `#eae2d2`, ink `#1e222b`, ink-2 `#434956`, muted `#596070`, accent `#b83b1d`, link `#1f4f8f`, ok `#1b6445`, warn `#8f4700`.
- Dark: canvas `#101624`, surface `#161f33`, sunk `#0b101b`, ink `#edf1f7`, ink-2 `#c4cddc`, muted `#8f9db5`, accent `#f08a59`, link `#7eb0f5`, ok `#5dd39e`, warn `#f4b266`.

## Typography
- Display: Barlow Condensed 700. Body: Barlow 400–600 (15–16 px, 1.5 lh).
- Mono: JetBrains Mono ONLY for telemetry, ratios, ms, code, keycaps (`tabular-nums`).

## Layout
- 4px grid. Desktop: 3-col workbench (224 / 1fr / 340). Mobile (<= 600px): single stack, 2x2 metrics, >= 40px taps.

## Elevation & Depth
- Flat tonal layers (`canvas -> surface -> sunk`) + 1px hairline borders. Zero blurred shadows.

## Shapes
- Cards `10px`, controls `8px`, tags/keycaps `4px`, pills `999px`. Active edge `1.5px`.

## Components
- Primary button, segmented pill steps, native `<dialog closedby="any">`, ARIA underline tabs, proportional phase bar.

## Motion & Game-Feel
- Ease-out `160ms` settle; overshoot `cubic-bezier(0.34,1.56,0.64,1)` pops. Trauma-squared kick on fault. Respect `prefers-reduced-motion` + Juice toggle.

## Do's and Don'ts
- Do: one focal accent, WCAG >= 4.5:1, real units.
- Don't: neon glow, blanket mono prose, toy sliders, blurred shadows.
```

## 2. Six Ready-to-Use Primer Archetypes

| Archetype (Inspired By) | Light Canvas / Ink / Accent | Dark Canvas / Ink / Accent | Best Domains |
|---|---|---|---|
| **Archival Research Lab** (`anthropic`) | `#faf9f5` / `#141413` / `#b44c2d` | `#141413` / `#f5f4ed` / `#e88c67` | Philosophy, history, policy, essays, science |
| **Precision Dark Telemetry** (`linear.app`) | `#f5f6f8` / `#12141a` / `#3f4eb8` | `#0b0e17` / `#f2f4f8` / `#828fff` | Networking, protocols, cloud, dev tools |
| **Watchmaker / Hardware** (custom) | `#f6f1e6` / `#1e222b` / `#b83b1d` | `#101624` / `#edf1f7` / `#f08a59` | Horology, engines, electronics, robotics |
| **Systems & Financial Clarity** (`stripe`) | `#f6f9fc` / `#0d253d` / `#4434d4` | `#0b1220` / `#eef2f8` / `#8f88ff` | Economics, math, order books, algorithms |
| **Playful Modular Studio** (`figma`) | `#f7f5f2` / `#1a1a1a` / `#c93b1a` | `#18191e` / `#f2f2f2` / `#ff7a59` | Music theory, food science, creative coding |
| **Friendly Treehouse Campus** (`teamtreehouse.com`) | `#f7faf8` / `#1e293b` / `#157a3d` | `#16202a` / `#eef4f8` / `#34d399` | Beginner tracks, coding, languages, K-12, mastery hubs (`Quicksand` + `Work Sans`) |

*(All accents above are darkened/lightened variants to hold >= 4.5:1 contrast against their canvas; always verify with `primer check-design`.)*
