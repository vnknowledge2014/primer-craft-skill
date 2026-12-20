# Lineage Decision Matrix — 2D SVG vs 3D Procedural vs Hybrid

| Criterion | Lineage A: 2D Editorial / Isometric SVG | Lineage B: 3D Procedural Workbench | Lineage C: Hybrid (2D SVG + Lazy 3D) |
|---|---|---|---|
| **Best for** | Algorithms, system design, networking, crypto, finance, logic, cooking curves, grammar | Spatial assembly, terrain/survival builds, knolling BOMs, camera-inside-machine tours | Mechanisms, electronics, microcontrollers, horology, engines, physiology, climate |
| **Dilum reference** | `01 Algo Lab`, `02 System Design`, `03 Protocol Explorer`, `04 Well-Kept Secrets` | `06 Backcountry 101`, `11 RoverKit` | `05 Electronics 101`, `07 ESP32`, `08 Arduino`, `09 How It's Wired`, `10 Spark to Wheels` |
| **Hard rule (`taste-skill`)** | Default choice whenever spatial depth is NOT required to explain the mechanism | Only when real dimensions, occlusions, or 3D linkages carry the lesson | Instant 2D Lesson 1 + lazy `import('three')` for physical cutaway lessons |
| **Typical entry bundle** *(estimate — not measured)* | 20–120 KB HTML/JS/CSS | 150–400 KB (entry + lazy Three.js chunk) | 25–80 KB entry + lazy ~500 KB Three.js chunk |
| **LCP strategy** | Inline SVG renders on first paint (< 1.2 s target) | Show crisp SVG/poster frame immediately while shaders warm | Lesson 1 is pure 2D SVG; prefetch 3D chunk on idle or hover |
| **No-JS fallback** | Full static SVG + `<noscript>` syllabus | Poster image + `<noscript>` step descriptions | Complete Lesson 1 SVG + `<noscript>` full syllabus |
| **Offline single-file viability** | Excellent (`< 200 KB`) | Heavy (`~800 KB` max per `teardown` rule) | Prefer Vite code-split multi-file build |

## Decision Shortcut
1. Does the learner need to *look inside*, *rotate around*, or *explode* a real 3D physical object?
   - **No** → Pick **Lineage A (2D SVG)**. Do not add Three.js.
   - **Yes, and there are exact schematics, timing charts, or math formulas** → Pick **Lineage C (Hybrid)**.
   - **Yes, and the lesson is purely assembly/spatial navigation** → Pick **Lineage B (3D Workbench)** with a lightweight 2D mini-map or progress diagram.

## Stack Comparison Checklist (Avoid Default-Stack Bias)
Always compare at least 2 of these 3 credible options:
1. **Single-file Static HTML + Inline SVG + ES Module**: Zero build step, instant sharing, ideal for 1–2 lessons in Lineage A.
2. **Vite + Vanilla ESM + Lazy Three.js**: Minimal entry bundle, zero framework overhead, clean pure-JS `model.js`, ideal for 3–12 lessons in Lineage A/B/C.
3. **Vite + React/Preact + Code-Split Routes**: Higher initial overhead, justified when lesson count > ~15, shared complex authoring widgets exist, or a team already maintains a React design system.
