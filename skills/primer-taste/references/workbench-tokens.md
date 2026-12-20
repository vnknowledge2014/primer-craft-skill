# Workbench Color Tokens & Typography Specification

All text-on-surface contrast ratios below are pre-verified for **WCAG 2.1 AA (≥ 4.5:1 regular text, ≥ 3.0:1 large text & essential marks)**.

## 1. Light Theme — Archival Watchmaker / Engineering Paper (Default)
```css
:root, [data-theme="light"] {
  color-scheme: light;
  --paper: #f6f1e6;          /* Main canvas ground */
  --paper-raised: #fbf8f0;   /* Cards, sidebars, dialogs */
  --paper-sunk: #eae2d2;     /* Inset tracks, metric chips, code wells */
  --ink: #1e222b;            /* 13.7:1 on --paper */
  --ink-2: #434956;          /* 7.9:1 on --paper — secondary prose */
  --ink-muted: #596070;      /* 5.5:1 on --paper — labels, captions */
  --rule: rgba(30, 34, 43, 0.14);
  --rule-strong: rgba(30, 34, 43, 0.28);
  --accent: #b83b1d;         /* 5.1:1 on --paper — ruby / terracotta focal */
  --accent-tint: rgba(184, 59, 29, 0.09);
  --link: #1f4f8f;           /* 7.2:1 on --paper — signal / flow / external */
  --brass: #7d5612;          /* 5.6:1 on --paper — mechanical / energy accent */
  --ok: #1b6445;             /* 6.2:1 on --paper — verified / passed */
  --warn: #8f4700;           /* 5.7:1 on --paper — caution / warning */
  --grid-dot: rgba(30, 34, 43, 0.11);
}
```

## 2. Dark Theme — Blueprint / Telemetry Mode
```css
[data-theme="dark"] {
  color-scheme: dark;
  --paper: #101624;          /* Deep engineering navy */
  --paper-raised: #161f33;   /* Raised panels */
  --paper-sunk: #0b101b;     /* Wells, console, code */
  --ink: #edf1f7;            /* 15.6:1 on --paper */
  --ink-2: #c4cddc;          /* 11.1:1 on --paper */
  --ink-muted: #8f9db5;      /* 6.4:1 on --paper */
  --rule: rgba(237, 241, 247, 0.12);
  --rule-strong: rgba(237, 241, 247, 0.26);
  --accent: #f08a59;         /* 7.1:1 on --paper */
  --accent-tint: rgba(240, 138, 89, 0.14);
  --link: #7eb0f5;           /* 7.9:1 on --paper */
  --brass: #e0b354;          /* 9.0:1 on --paper */
  --ok: #5dd39e;             /* 9.4:1 on --paper */
  --warn: #f4b266;           /* 9.6:1 on --paper */
  --grid-dot: rgba(237, 241, 247, 0.08);
}
```

## 3. Alternate Domain Focal Accents (Pick One Per Primer)
| Domain | Light `--accent` | Dark `--accent` | Stage Backdrop Texture |
|---|---|---|---|
| Electronics / PCB | `#0f6e78` (teal) | `#5ecad4` | Faint copper PCB traces (`opacity: 0.06`) |
| Embedded / Maker | `#b8470e` (burnt orange) | `#f6925c` | Faint dot-grid cutting mat (`24px` step) |
| Survival / Ecology | `#255d3c` (forest green) | `#74c994` | Topographic contour arcs (`opacity: 0.08`) |
| Networking / Security | `#1f4f8f` (blueprint blue) | `#7eb0f5` | Isometric `30°` blueprint lines |
| Mechanical / Horology | `#b83b1d` (ruby jewel) | `#f08a59` | Watchmaker's subtle circular + dot mat |

## 4. Typography Ramp & Rules
```css
:root {
  --font-display: "Barlow Condensed", "Arial Narrow", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Barlow", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
```
- `h1` / app title: `--font-display`, `clamp(1.25rem, 1.8vw, 1.5rem)`, weight `700`, tight tracking.
- Step headings: `--font-display`, `clamp(1.35rem, 2.2vw, 1.75rem)`, weight `700`, line-height `1.15`.
- Body prose: `--font-sans`, `0.95rem–1rem` (`15–16px`), line-height `1.5`, max-width `60ch`.
- Telemetry, ratios, ms, hex, code, keycaps: `--font-mono`, `0.8rem–0.92rem`, `font-variant-numeric: tabular-nums`.
- **Rule**: Never put paragraphs in monospace. Always load Google Fonts with `display=swap` (or system fonts for offline mode).

## 5. Geometry & Surface Rules
- Border radius: `10px` cards, `8px` controls/buttons, `4px` tags/keycaps, `999px` only on progress/status pills.
- Borders: `1px solid var(--rule-strong)` on cards; `1.5px solid var(--ink)` only on the single active step or primary button.
- Zero blurred `box-shadow` on cards; use `--paper` / `--paper-raised` / `--paper-sunk` tonal contrast instead.
- Touch targets on mobile (`390px`): minimum `44×44 px` interactive area on step buttons and tabs.
