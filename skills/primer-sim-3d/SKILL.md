---
name: primer-sim-3d
user-invocable: false
description: Build interactive procedural 3D cel-shaded simulations and cutaway workbenches using Three.js with real physical units, pure-JS kinematics decoupled from rendering, ink EdgesGeometry outlines, exploded view (E), fault injection, shader warmup, and integrated-GPU quality tiers. Use when teaching real physical machines, circuits, hardware, or anatomy in 3D.
---

# Primer Sim 3D — Procedural Cutaway & Workbench Simulator

Turn real physical mechanisms into tactile, light-studio 3D workbenches that learners can rotate, explode, slow down, and break. Synthesized from `teardown` and Dilum Primers `05–11`.

## Prerequisites

- `three` package installed (loaded lazily via `import('three')` in hybrid apps).
- Pure domain model module (`src/model/<topic>Model.js`) built via `primer-architect`.
- Read `references/cel-shaded-kit.md` and `references/threejs-traps.md` before writing shaders or geometry.

## Usage

### Step 1: Anchor in Real Dimensions and One Input

Gather actual measurements (tooth counts, bore/stroke, voltage/ohms, focal lengths). Check one ratio by hand. Keep all math in `src/model/<topic>Model.js` with **zero Three.js imports** so the 3D scene, 2D schematic, gauges, and optional sound never disagree.

### Step 2: Build Procedural Cel-Shaded Geometry

Follow `references/cel-shaded-kit.md`:
- Warm pale studio background (`#f6f1e6` light, `#101624` dark) matching the page tokens.
- Matte/satin materials (`roughness >= 0.45`, `envMapIntensity <= 0.6`).
- Add subtle dark `EdgesGeometry` ink outlines for Dilum/technical-manual crispness.
- Group moving sub-assemblies with explicit rest and `explodeOffset` vectors for **Exploded View (`E`)**.

### Step 3: Wire Cutaway, Slow-Mo, Framing, and Pin Separation

- Expose `Cutaway` (translucent bridge or clipping plane) so the working interior opens up.
- Auto-pull camera distance back on **Exploded View (`E`)** so top parts and pins stay inside the viewport on desktop and `390px` phones.
- Run a 2-pass collision-separation nudge on projected HTML callout pins (`dx < 82 && dy < 30`) so pills never overlap.
- Add `0.25x` / `1x` speed toggle and Fault Injection hooks driven directly by `model.js`.

### Step 4: Protect Frame Rate and Bundle Size

- Warm shaders on load before first frame; keep entry chunk light by lazy-loading Three.js.
- Cap pixel ratio at `Math.min(devicePixelRatio, 2)` (drop to `1.25` under low-tier GPU fallback).
- Pause `requestAnimationFrame` when the tab is hidden or the 3D lesson is inactive.
- Provide a clean 2D SVG schematic fallback for Smart TVs and low-power mobile GPUs (`primer-platforms`).
- Avoid post-processing bloom on pale backgrounds unless emissive stays `< 1.0`.

### Step 5: Verify Visually and Mechanically

Test with a real browser (and WebGL check). Confirm: touching parts actually mesh, nothing clips awkwardly, callout pins never bury the focal part, and `R` resets orbit cleanly.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Blank or black canvas | WebGL context failed or `NaN` in shader | Clamp `pow()` bases and render a 2D SVG fallback if WebGL is unavailable |
| Ghost half on cutaway | Clipping plane missing on secondary material | Apply shared `clippingPlanes` array across all clipped meshes |
| Ground decal flickers | Z-fighting inside depth buffer | Enable `polygonOffset: true` and `polygonOffsetFactor: -1` |
| Stuttering on laptops | High pixel ratio or heavy shadows | Cap DPR at 1.5–2, use 1024px shadow map, pause offscreen RAF loops |

## Anti-Patterns

- Do NOT place physics math inside Three.js animation callbacks; always read `computeState()`.
- Do NOT paint text labels into WebGL canvas textures when crisp HTML pins work better.
- Do NOT put 3D scenes behind dark neon glow; pale studio grounds read sharper and faster.
- Do NOT import `three` eagerly in the entry bundle when Lesson 1 is a 2D SVG overview.
- Do NOT hide geometry intersections by locking the camera angle; fix the coordinate math.

## Examples

### Basic Example

A rotating brass spur gear extruded from a parametric involute-like tooth path (`teeth = 15`, `module = 0.08`) with an `EdgesGeometry(geo, 22)` dark ink outline sitting on a cream studio plane.

### Advanced Example

In **Horology Lab** Lesson 2–4, `src/views/watch3d.js` lazy-imports `three`, builds the brushed mainplate, mainspring barrel (`72T`), center wheel (`64T`), third (`60T`), fourth (`60T`), escape wheel (`15T`), ruby pallet fork, balance wheel + coiled hairspring, and cutaway bridge. Every frame reads angles from `watchModel.computeState(params, t)`, smoothly lerps `explodeOffset` on key `E`, projects HTML callout buttons, and disposes cleanly on unmount.
