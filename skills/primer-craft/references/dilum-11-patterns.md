# Distilled Patterns from All 11 `dilum.dev/primers` Apps

## 1. Two Proven Layout Archetypes

### Archetype A — 3-Column Step Workbench (Primers `01–04`)
- **Top bar**: Title · Mode tabs (`Learn`, `Lab`, `Challenges`) · Module progress pill · `⌘K` Search · `EN`/`VI` · Light/Dark · Shortcuts (`?`).
- **Left rail** (`240–272 px`, drawer on mobile): Collapsible unit/lesson tree with completion dots.
- **Center stage**: Main 2D SVG diagram on faint architectural/isometric grid + bottom horizontal step scrubber (`IN THIS LESSON` — dot/step pills + `Back` / `Next: <verb phrase>` + `Replay`/`Pause`).
- **Right inspector** (`300–360 px`): Live telemetry tiles (`tabular-nums` monospace), `What changed` diff pills (`+node`, `~value`), concise STE step card (`Step N / M`), and `You'll learn` auto-checking objectives.

### Archetype B — Full-Bleed 3D Stage + Floating HUD (Primers `05–11`)
- **Backdrop**: Domain-matched tactile ground (warm cream PCB traces, topographic contours, watchmaker's mat, green cutting mat).
- **Stage**: Cel-shaded procedural Three.js canvas filling the viewport, bold ink outlines (`EdgesGeometry`), clickable callout pins projected from 3D world coords.
- **Bottom center toolbar**: Orbit/Zoom/Reset (`R`), Exploded view (`E`), Slow-motion (`0.25×` / `1×`), Cutaway toggle.
- **Right floating tabbed panel**: `Overview` / `Parts` / `Schematic` / `Maths` (or `Controls` / `Faults` / `Challenges`).
- **Bottom lesson strip**: Numbered lesson pills/thumbnails (`01 Energy Chain` → `05 Bench Challenges`) so jumping across the course takes one click.

## 2. Signature Micro-Mechanics Worth Reusing
- **`What changed` diff pills**: After every step transition, show 1–3 compact pills summarizing exact additions/updates (`+Escape wheel`, `~Torque: 840 µN·m`, `−Lock`).
- **Auto-checking `You'll learn` checklist**: Check off an objective the moment the learner visits the step, clicks the part, triggers the fault, or solves the challenge — zero fake completion buttons.
- **Live Synced Schematic**: In 3D hardware/mechanical primers, keep a lightweight 2D SVG schematic in the side tab driven by the exact same `model.js` state.
- **Fault Injection Lab**: Every great primer lets you *break* the system (short circuit, unwound spring, magnetized coil, dropped packet) and displays Warning → Cause → Fix in plain language.
- **Real `<noscript>` Syllabus**: Ship the full lesson list and 1-sentence descriptions inside `<noscript>` so crawlers, AI agents, and no-JS readers get immediate value.

## 3. Standard Keyboard Shortcuts
| Key | Action |
|---|---|
| `←` / `→` | Previous / Next step inside current lesson |
| `1`–`5` | Jump directly to Lesson 1–5 |
| `Space` | Play / Pause animation or simulation |
| `E` | Toggle Exploded view (3D lessons) |
| `R` | Reset camera orbit / Replay step animation |
| `Cmd+K` / `Ctrl+K` | Open Quick Search native `<dialog>` |
| `?` | Open keyboard shortcuts help `<dialog>` |
| `Esc` | Close active `<dialog>` or cancel inspection |

## 4. Code-Splitting Strategy (From Primers `06`, `08`, `09`)
- Initial entry HTML + JS renders Lesson 1 as **instant 2D inline SVG** (no WebGL boot penalty).
- `three` is imported dynamically (`const THREE = await import('three')`) only when the learner enters a 3D lesson (or starts idle prefetch after first paint).
- Keep initial JS small so mobile Lighthouse LCP stays well under `2.5 s` and TBT under `300 ms`.
