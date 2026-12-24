---
name: primer-design-md
user-invocable: false
description: Author, compress, and verify a portable 9-section DESIGN.md specification (under 2,400 chars / ~600 tokens) distilled from VoltAgent/awesome-design-md brand systems. Gives interactive learning primers consistent visual authority across sessions without context bloat. Use when defining a primer visual system, adapting a brand aesthetic, or persisting design tokens.
---

# Primer Design MD — Token-Compact Visual Authority

Drop one tight `DESIGN.md` at the root of every primer project so any coding agent resumes with the exact palette, typography, elevation, shapes, and game-feel rules in **~600 tokens** instead of re-reading 30 KB stylesheets.

## Prerequisites

- Rust CLI `primer` on `PATH` (`primer check-design DESIGN.md`).
- Topic and tone selected via `primer-architect`.
- Read `references/design-md-schema.md` for the 9-section template and 6 primer archetypes.

## Usage

### Step 1: Pick One Archetype From `references/design-md-schema.md`

Choose the closest match instead of inventing random colors:
- **Friendly Treehouse Campus** (`teamtreehouse.com` inspired: soft `#f7faf8` canvas, Leaf Green `#157a3d`, `Quicksand` + `Work Sans`, topic-coded Track cap cards)
- **Archival Research Lab** (warm ivory paper, quiet editorial ink, ruby/oat pills)
- **Precision Dark Telemetry** (deep navy canvas, `1px` hairlines, one sharp accent)
- **Watchmaker / Hardware Instrument** (cream drafting mat, brass + ruby, tabular mono)
- **Financial / Systems Clarity** (crisp white, deep navy ink, calm semantic hues)
- **Playful Modular Studio** (tactile color blocks, clean geometric focus rings)

### Step 2: Author `DESIGN.md` Inside the 2,400-Char Budget

Write all 9 canonical sections concisely using bullets and compact hex tables (no essays or copied marketing prose):
1. `## Overview`
2. `## Colors` (light + dark canvas, surface, ink, ink-2, accent, ok, warn)
3. `## Typography` (display, body, mono-only rules)
4. `## Layout` (4px grid, breakpoints, tap targets)
5. `## Elevation & Depth` (tonal steps vs borders)
6. `## Shapes` (radius scale)
7. `## Components` (buttons, tabs, pills, dialogs)
8. `## Motion & Game-Feel` (easing curves, juice caps, reduced-motion)
9. `## Do's and Don'ts` (3–4 concrete bullets each)

### Step 3: Validate Sections, Token Budget, and WCAG AA Contrast

```bash
primer check-design DESIGN.md
```

Fix every missing section, contrast ratio `< 4.5:1`, or length overflow (`> 2,600 chars` error; target `<= 2,400 chars`).

### Step 4: Resume With `DESIGN.md`, Not Raw Brand Dumps

On future sessions, read `DESIGN.md` alongside `primer loop brief .` to restore visual and project context in under `1,500 tokens`.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Missing section warning/error | One of the 9 headings omitted or renamed | Add exact `##` heading from schema |
| Size > 2,600 chars | Copied verbose brand prose verbatim | Replace paragraphs with compact bullet tokens |
| Contrast ratio < 4.5:1 | Pale accent or muted hex on cream/dark | Darken light accent or brighten dark ink |
| No hex tokens detected | Color roles written as names only | Include `#rrggbb` values for canvas, ink, accent |

## Anti-Patterns

- Do NOT paste a 25–44 KB raw `awesome-design-md` file straight into project context.
- Do NOT write CSS hex values in components that contradict `DESIGN.md`.
- Do NOT omit `## Motion & Game-Feel` or `## Do's and Don'ts` when saving tokens.
- Do NOT use low-contrast aesthetic greys for body prose or numeric telemetry.
- Do NOT duplicate full component markup inside `DESIGN.md`; keep it declarative.

## Examples

### Basic Example

A 1-lesson HTTP Caching primer uses the **Precision Dark Telemetry** archetype in a `1,450`-char `DESIGN.md` (`~360 tokens`), verified clean with `primer check-design`.

### Advanced Example

For **Horology Lab v2.0**, `showcase/horology-lab/DESIGN.md` defines the **Watchmaker / Hardware Instrument** palette in both Light (`#f6f1e6`) and Dark (`#101624`), condensed display + sans + mono-only rules, ruby `#b83b1d` accent (`5.1:1`), and tiered juice bounds in under `2,200 chars`.
