# Single-Source State Machine Contract

Every primer separates **domain truth** (`src/model/<topic>Model.js`) from **presentation** (`views/*.js`, `diagrams/*.js`, `three/*.js`). Nothing on screen is allowed to invent its own number.

## 1. Pure Model Module Contract (`src/model/<topic>Model.js`)
- **Zero imports** from DOM (`document`, `window`), UI frameworks, or `three`.
- Exposes pure deterministic functions:
  - `createDefaultParams()` → baseline operating parameters.
  - `computeState(params, timeSec)` → derived physical poses, telemetry numbers, active phase, fault status, warning flag, and formatted readouts.
  - `evaluateChallenge(challengeId, params)` → `{ passed: boolean, checks: [{ id, ok, actual, target }] }`.

Example shape:
```js
export const CONSTANTS = { /* real units, tooth counts, ratios, timings */ };
export const FAULTS = ['none', 'unwound', 'magnetized', 'dry_jewel', 'broken_pallet'];

export function computeState(params, t = 0) {
  // 1. Apply fault modifiers deterministically
  // 2. Compute core physical outputs (torque, speed, phase, angles)
  // 3. Return structured snapshot consumed by 2D SVG, 3D scene, gauges, audio, and challenges
  return {
    running: true,
    phase: 'impulse',
    metrics: { /* raw numbers + units */ },
    poses: { /* radians / normalized 0..1 */ },
    faultInfo: null, // or { id, severity: 'warning' | 'caution' }
  };
}
```

## 2. Curriculum JSON Contract (`src/content/lessons.json`)
Store bilingual (`en`, `vi`, …) copy separately from physics so `lint_ste_copy.py` can validate every string automatically:

```json
{
  "meta": { "id": "topic-slug", "defaultLang": "en", "languages": ["en", "vi"] },
  "lessons": [
    {
      "id": "energy-chain",
      "index": 1,
      "mode": "2d-steps",
      "title": { "en": "The Energy Chain", "vi": "Chuỗi Năng Lượng" },
      "summary": { "en": "Follow torque from mainspring to hands.", "vi": "Theo dõi lực xoắn từ dây cót tới kim." },
      "objectives": [
        { "id": "wind", "en": "Trace mainspring energy release." }
      ],
      "steps": [
        {
          "id": "wind-spring",
          "label": { "en": "Wind", "vi": "Lên cót" },
          "heading": { "en": "Wind the mainspring", "vi": "Lên dây cót chính" },
          "procedure": { "en": "Turn the crown to tighten the mainspring coil.", "vi": "Xoay núm vặn để cuộn chặt dây cót." },
          "description": { "en": "A coiled steel strip stores mechanical energy safely inside the barrel.", "vi": "Dải thép cuộn tròn tích trữ năng lượng cơ học trong ổ cót." },
          "changed": ["+Mainspring tension", "+Barrel torque"],
          "modelPreset": { "activeNode": "barrel", "windPct": 85 }
        }
      ]
    }
  ]
}
```

## 3. Auto-Checking Mastery Rules
- A lesson objective ticks `true` only when a verified event occurs (`stepVisited`, `partInspected`, `faultTriggered`, or `evaluateChallenge().passed === true`).
- Persist progress safely in `localStorage` wrapped in `try/catch` (private browsing / restricted storage safe).
- Never mutate `lessons.json` at runtime.
