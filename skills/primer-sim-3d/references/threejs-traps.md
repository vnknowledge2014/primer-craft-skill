# Real Three.js Traps (Distilled from `teardown`)

1. **`smoothstep(a, b, x)` with `a > b`**: Returns `0` silently on Windows ANGLE/D3D. Always write `1.0 - smoothstep(b, a, x)`.
2. **Floor decals losing depth test**: A flat mat or shadow quad `0.001` above the floor z-fights. Set `polygonOffset: true`, `polygonOffsetFactor: -1`, `polygonOffsetUnits: -1` (or lift cleanly by `0.02`).
3. **Mirrored ground quad culled**: Back-face culling hides negative-scaled or flipped quads. Use `side: THREE.DoubleSide` only where needed.
4. **One `NaN` pixel blacks out bloom**: Clamp every `pow(max(v, 0.0), k)` base in custom shaders.
5. **Cutaway clipping ghosts**: When using `renderer.localClippingEnabled = true` with post-processing (GTAO/normal pass), copy the exact same `clippingPlanes` onto auxiliary materials or the clipped half reappears as a pale ghost.
6. **Glossy metal streaks under low light**: Keep `roughness >= 0.45` and `envMapIntensity <= 0.6` on large metal surfaces without a studio PMREM environment map.
7. **Near-white parts disappearing on pale paper**: Add crisp dark ink `EdgesGeometry` outlines (`#1e222b`, opacity `0.55–0.75`) or darken the part surface slightly so silhouettes never wash out.
8. **Integrated GPU stalls**: Cap pixel ratio (`Math.min(dpr, 2)`), prefer `1024` shadow maps, dispose geometries/materials/listeners on view teardown, and pause `requestAnimationFrame` when hidden (`document.hidden`).
9. **Heavy single-page boot**: Never import `three` eagerly at the root when a 2D SVG Lesson 1 can paint immediately. Use `const THREE = await import('three')` inside the 3D view loader.
10. **Pure `render(t)` discipline**: Never call `Math.random()` or `Date.now()` inside frame updates. Precompute particles/noise once with a seeded PRNG at setup.
