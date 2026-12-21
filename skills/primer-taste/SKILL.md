---
name: primer-taste
description: Art direction, archival paper and dark blueprint CSS tokens, typography hierarchy, tactile flat workbench layout, 14-point visual craft rubric, and responsive 1440px/390px inspection for interactive learning primers. Use when styling, critiquing, or fixing generic AI-looking primer UIs.
---

# Primer Taste — Visual Craft & Workbench Direction

Give every primer an unmistakable, calm engineering-manual aesthetic—never dark neon SaaS slop or generic card grids. Synthesized from `taste-skill` and the visual DNA of all 11 `dilum.dev/primers` apps.

## Prerequisites

- A chosen topic and lineage (`2D`, `3D`, or `Hybrid`) from `primer-architect`.
- Access to `references/workbench-tokens.md` and `references/craft-checklist.json`.
- Headless browser preview available for desktop (`1440x900`) and mobile (`390x844`) inspection.

## Usage

### Step 1: Anchor to `DESIGN.md` & Pick Focal Accent

Check for project-root `DESIGN.md` first (authored via `primer-design-md`, `<= 2,400 chars`). Otherwise read `references/workbench-tokens.md`. Match the ground to the subject:
- **Archival Warm Paper** (`#f6f1e6`): mechanical, electronics, algorithms, systems, survival, science.
- **Dark Blueprint** (`#101624`): network packets, wireframes, low-level telemetry, night mode toggle.

Pick **one** focal accent color (`#b83b1d` terracotta/ruby, `#1d5a42` forest, or `#205295` steel blue) darkened to pass WCAG AA `4.5:1` as text. Use it on at most 1–2 active focal elements per view.

### Step 2: Enforce Typography Hierarchy

- Condensed display font (`Barlow Condensed` or `Oswald`) for titles and panel headers.
- Clean geometric sans (`Barlow` or `Inter`) for prose, buttons, and lesson labels.
- Monospace (`JetBrains Mono`) **strictly** for telemetry numbers (`tabular-nums`), gear ratios, ms timings, code, hex dumps, and keycaps.

### Step 3: Build Flat Tactile Workbench Chrome

Use tonal surface steps (`--paper`, `--paper-raised`, `--paper-sunk`) and crisp `1–1.5px` ink borders (`6–12px` radius). Skip blurred drop shadows, glassmorphism overload, and neon glow. Domain-texture the stage subtly (isometric dots, faint PCB traces, topo contours, or cutting-mat grid).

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
