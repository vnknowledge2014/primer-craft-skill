# Cel-Shaded Procedural 3D Kit (Dilum + Teardown Synthesis)

## 1. Studio Lighting & Ink Outline Pattern
```js
export function addInkOutline(mesh, color = 0x1e222b, threshold = 24, opacity = 0.72) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  mesh.add(line);
  return line;
}
```
- **Light Rig (Pale Studio)**:
  - `HemisphereLight(0xfffaf0, 0xd8d0c0, 1.15)` for soft sky/bounce fill.
  - Key `DirectionalLight(0xfff5e4, 1.35)` from upper-front-left `(6, 9, 7)` casting `1024×1024` soft shadows.
  - Rim `DirectionalLight(0xc9dcf5, 0.45)` from back-right `(-6, 4, -5)` to separate metal edges cleanly against warm paper.
- **Materials**:
  - Brass: `color: 0xd9a845`, `roughness: 0.48`, `metalness: 0.35` (low enough to avoid black reflections without an HDRI).
  - Steel / Plate: `color: 0xbcc4ce`, `roughness: 0.52`, `metalness: 0.25`.
  - Blued Screws: `color: 0x24559c`, `roughness: 0.38`, `metalness: 0.45`.
  - Ruby Jewels / Focal Accent: `color: 0xc23828`, `roughness: 0.32`, `metalness: 0.08`.
  - Cutaway Bridge: `color: 0xe6dfd0`, `transparent: true`, `opacity: 0.32` (toggled solid vs cutaway vs exploded).

## 2. Procedural Toothed Gear Shape
Build real tooth counts (`barrel = 72`, `center = 64`, `escape = 15`) with `THREE.Shape` + `THREE.ExtrudeGeometry({ bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, depth })` so silhouettes look unmistakably machined even in close-up zooms.

## 3. Projected HTML Callout Pins
Project 3D anchor vectors (`anchor.clone().project(camera)`) into CSS percentages `(x * 0.5 + 0.5) * width`, `(-y * 0.5 + 0.5) * height`. Render pins as real `<button>` elements (keyboard-focusable, crisp at any DPR, translatable for EN/VI!). Clicking a pin lerps the camera toward its zoom preset and opens the part explanation.

## 4. Subtle WebAudio Procedural Feedback
- Create `AudioContext` **only** inside a user gesture handler (never on load).
- Default sound **off** (explicit Mute/Tick toggle button).
- For a mechanical watch tick: pair a short bandpass-filtered noise click (`~3.8 kHz`, `12 ms` decay) with a tiny damped ping (`~1.6 kHz`, `22 ms` decay) fired on each `phase === 'unlock'` transition from `watchModel.js`.

## 5. Graceful Non-WebGL Fallback
Wrap `new THREE.WebGLRenderer(...)` in `try/catch`. If context creation fails (restricted hardware or disabled WebGL), display a crisp 2D interactive SVG schematic driven by the exact same `computeState(params, t)` loop and show a subtle status note.
