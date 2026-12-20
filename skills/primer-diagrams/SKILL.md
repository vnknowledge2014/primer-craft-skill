---
name: primer-diagrams
description: Build editorial and isometric 2D SVG diagrams for interactive primers with semantic pattern routing, 4px grid, 6 mandatory connector rules, complexity budgets, accessible static-first SVG markup, and automated geometric/contrast verification. Use when creating SVG flowcharts, architecture maps, timing bars, schematics, or step walkthroughs.
---

# Primer Diagrams — Editorial & Isometric 2D SVG System

Draw crisp, zero-slop inline SVGs that communicate faster than prose. Synthesized from `diagram-design` (`54` visual types + ADRs `0001/0003/0005/0019`) and Dilum Primers `01–04`.

## Prerequisites

- Python 3 (standard library only) to run `scripts/verify_primer_svg.py`.
- Semantic color tokens from `primer-taste` (`--paper`, `--ink`, `--accent`, `--link`).
- Read `references/connector-and-budget-rules.md` and `references/svg-primitives.md`.

## Usage

### Step 1: Select Semantic Pattern and Visual Type

Confirm a diagram beats a 3-column table or short paragraph. Pick one primary type from `references/connector-and-budget-rules.md` (e.g., `Architecture`, `Flowchart`, `Sequence`, `State machine`, `Steps`, `Packet structure`, `Exploded axonometric`, `Layer stack`).

### Step 2: Enforce the Complexity Budget

- At most **9 nodes**, **12 arrows**, **2 focal accents**, and **2 annotation callouts** per diagram.
- If a lesson exceeds the budget, split into an **Overview** and a **Detail** step.
- Place node origins, widths, heights, gaps, and padding on a **4px grid**.

### Step 3: Draw Static-First Accessible Markup

Start from `references/svg-primitives.md`:
- Add `role="img"` and `aria-labelledby="slug-title slug-desc"` on `<svg>`.
- Put `<title id="slug-title">` (short name, <= 60 chars) as the **first** child before `<defs>`.
- Add `<desc id="slug-desc">` summarizing meaning, not coordinates.
- Draw paint order strictly: background -> zones -> arrows -> label masks -> nodes.

### Step 4: Follow the Six Connector Rules

1. Orthogonal connectors only (rounded elbows `r=8`, never diagonal `<line>`).
2. Opaque label mask with 6–10 px gap from its connector stroke.
3. No overlapping strokes (offset parallel runs >= 12 px).
4. Separate attach points along shared edges (`L * k / (N + 1)`).
5. Never route an arrow behind a non-endpoint box.
6. Declare label masks before any box they might touch (paint-order safe).

### Step 5: Verify Automatically

```bash
python3 ~/.config/_skills_/primer-diagrams/scripts/verify_primer_svg.py dist/index.html
```

Inspect every reported line, overlap, or contrast failure and fix coordinates before shipping.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Missing `<title>` or `role="img"` | SVG lacks accessible contract | Put `<title>` first child and add `aria-labelledby` |
| Diagonal connector flagged | Line endpoints differ in both x and y | Replace with orthogonal `<path>` using `r=8` elbows |
| Box overlap detected | Two node rects intersect | Shift target node to next 4px grid slot (>= 24 px gap) |
| Label mask clipped | Mask rect intersects a later node | Move label outside box edge or reorder before node |

## Anti-Patterns

- Do NOT reproduce automatic Mermaid layouts or scatter shadows across SVG boxes.
- Do NOT highlight 4+ nodes in the focal accent color; 1–2 max preserves signal.
- Do NOT put vertical `writing-mode` text on arrows or float legends inside the node field.
- Do NOT hide required facts behind hover tooltips or JS-only animations.
- Do NOT leave `<svg>` without `overflow-x: auto` or responsive `viewBox` on phones.

## Examples

### Basic Example

A 4-node `Steps` horizontal flow (`Wind -> Train -> Escapement -> Hands`) inside a `viewBox="0 0 760 220"` SVG with orthogonal arrows, opaque paper masks, and `1` accent focal node (`Escapement`).

### Advanced Example

For **Horology Lab** Lesson 1, render a 5-stage isometric/editorial energy-chain SVG (`data-node="barrel"`, `center`, `escapement`, `balance`, `hands`) plus live step highlights that stay fully readable with JavaScript off or `prefers-reduced-motion: reduce`. Pair Lesson 3 with a stacked **Packet-Structure-style** 4-phase millisecond timing bar (`Unlock 18 ms | Impulse 34 ms | Drop 10 ms | Lock 63 ms`).
