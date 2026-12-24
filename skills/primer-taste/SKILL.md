---
name: primer-taste
user-invocable: false
description: Art direction, Friendly Treehouse Campus (teamtreehouse.com inspired), archival paper and dark blueprint CSS tokens, typography hierarchy, tactile Track cards, 14-point visual craft rubric, and 1440px/390px inspection. Use when styling or fixing primer UIs.
---

# Primer Taste — Visual Craft & Friendly Campus Direction

Give every primer an inviting, calm aesthetic—never dark neon SaaS slop. Supports **Archival Paper**, **Dark Blueprint**, and **Friendly Treehouse Campus** (`teamtreehouse.com` inspired).

## Prerequisites

- Topic and lineage (`2D`, `3D`, or `Hybrid`) from `primer-architect`.
- Read `references/treehouse-playful-ui.md`, `references/workbench-tokens.md`, and `references/craft-checklist.json`.
- Headless browser preview for desktop (`1440x900`) and mobile (`390x844`) inspection.

## Usage

### Step 1: Anchor to `DESIGN.md` & Pick Theme Archetype

Check `DESIGN.md` first (`<= 2,400 chars`). Otherwise match the audience:
- **Friendly Treehouse Campus** (`#f7faf8` / `#157a3d` Leaf Green; dark `#16202a` / `#34d399`): beginner tracks, coding, languages, K-12, mastery hubs (`references/treehouse-playful-ui.md`).
- **Archival Warm Paper** (`#f6f1e6` / `#b83b1d`): mechanical, science, reference books.
- **Dark Blueprint** (`#101624` / `#f08a59`): packets, telemetry, shaders, night mode.

Keep **one** focal accent darkened for WCAG AA `>= 4.5:1` (at most 1–2 active elements/view). For Treehouse **Track cards**, use 1 topic color per card top cap (`6–8px` bar).

### Step 2: Enforce Typography Hierarchy

- Friendly rounded (`Quicksand 600–700`) + readable body (`Work Sans`) for Treehouse Campus; OR condensed (`Barlow Condensed`) + `Barlow`/`Inter` for Archival/Blueprint.
- Monospace (`JetBrains Mono`) **strictly** for telemetry (`tabular-nums`), code, timings, and keycaps.

### Step 3: Build Flat Tactile Workbench or Track Cards

Use tonal surface steps (`--paper`, `--paper-raised`, `--paper-sunk`) and `1px` borders. In Campus mode, give Track cards `12–16px` radius, `6–8px` topic top strip, stage progress dots (`● ◐ ○`), duration pill (`5 min`), and `2px` tactile bottom-lip primary buttons. **Zero-Emoji UI Chrome**: use one cohesive `1.75px` `currentColor` SVG icon set (zero OS emojis in nav, buttons, badges, or empty states). Skip heavy blurred shadows and neon glow.

### Step 4: Audit With the 14-Point Craft Checklist

Open `references/craft-checklist.json` and check rendered crops at `1440x900` and `390x844`:
- Subject fills 60–70% of the stage viewport with purposeful margin.
- Every drawn form shares one light direction and 3 tonal values (light, mid, dark).
- Zero toy sliders outside real engineering controls; every control visibly changes the stage.
- Recompose layout for `390px` phones (stack stage above inspector, horizontal-scroll lesson strip, minimum `48px` tap targets) and Smart TV 10-foot UI (`padding: 5vh 5vw` overscan, `>=24px` body copy, `4px` focus ring).

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Accent fails text contrast | Bright brand orange used directly as text | Darken to `#b83b1d` (light) or lighten to `#f08a59` (dark) |
| Cluttered card soup | Equal-width 3-card summaries with shadows | Replace with tonal hairline panels and varied widths |
| Mobile horizontal overflow | Fixed SVG width without scroll container | Wrap SVG in `overflow-x: auto` or use responsive `viewBox` |
| Font flash or CLS jump | Web fonts loaded without `display=swap` | Set `display=swap` and matched system fallback stack |

## Anti-Patterns

- Do NOT default to dark purple gradients, cyan glow, or SaaS bento cards.
- Do NOT use monospace as the blanket body font for long explanations.
- Do NOT scatter 3+ competing accent colors across one diagram or toolbar.
- Do NOT add fake badges, marketing counters, decorative rules, or glowing hover effects.
- Do NOT approve a UI from code alone; always inspect real rendered desktop and mobile views.
- Do NOT use OS color emojis in UI chrome (nav, buttons, headings, empty states); ship crisp `stroke="currentColor"` SVG icons verified by `primer verify-svg`.

## Examples

### Basic Example

```css
:root {
  --paper: #f6f1e6;
  --paper-raised: #fbf8f0;
  --ink: #1e222b;
  --accent: #b83b1d; /* 5.3:1 on #f6f1e6 */
}
.metric-val { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
```

### Advanced Example

For **Horology Lab**, define both Light Archival Paper (watchmaker's cream mat `#f6f1e6` + ruby accent `#b83b1d` + brass secondary `#8a5e14`) and Dark Blueprint (`#101624` + `#f08a59`), toggled via `[data-theme="dark"]` with `color-scheme: light dark` and persisted in `localStorage`. Verify every token pair passes WCAG `4.5:1` via `primer verify-svg`.
