# Playful Pedagogy Patterns (From `awesome-gamedev-agent-skills`)

## 1. The Nintendo 4-Step Teaching Curve
Every primer challenge track follows one proven rhythm (`level-design/pacing-and-flow.md`):
1. **Introduce safely**: 1 variable, harmless outcome, immediate visual cause-and-effect.
2. **Develop**: Same variable plus one live instrument (e.g., Timegrapher, Packet Table, Latency Waterfall).
3. **Twist**: Pair two previously learned variables that pull against each other (e.g., dry jewel + misaligned regulator).
4. **Mastery**: Tight tolerance, combined fault, precision `1–3★` rating (`3★` = tight accuracy + 0 hints).

## 2. Live Diagnostic Instruments Beat Quizzes
Instead of multiple-choice trivia, put a **real domain instrument** beside the controls so learners *play* until the trace matches target:
- **Horology / Mechanics** → Scrolling Timegrapher (rate slope `s/d` + `±5 s/d` green band)
- **Networking / Protocols** → Live Packet Loss / RTT Waterfall
- **Electronics / Audio** → Live Oscilloscope / FFT Spectrum
- **Algorithms / Systems** → Step Counter Race (`O(n log n)` vs `O(n²)`)
- **Finance / Economics** → Spread / Compounding Projection Band

## 3. Tiered Game-Feel ("Juice") Specification
Keep **one** dispatcher `triggerJuice(tier, el, opts)`. Never attach physics/scoring state to animations.

| Tier | Trigger Example | Visual Effect | Duration | Reduced-Motion Result |
|---|---|---|---|---|
| `light` | Step pill, part pin, tab switch | Scale overshoot `0.96 → 1.03 → 1.0` | `160 ms` | Instant border/color swap |
| `medium` | Fault cleared, Undo, Hint reveal | Crisp border pulse + subtle `1px` detent | `240 ms` | Instant text/status update |
| `major` (fault) | Fault injected, limit hit | Trauma-squared spring kick on stage card | `320 ms` | Instant warning frame |
| `major` (win) | Bench case solved | Minimal radial 6-dot burst + ok ring | `480 ms` | Instant green check + stars |

### Deterministic Trauma-Squared Kick (Zero `Math.random()`)
```js
// Layered incommensurate sines give organic mechanical kick, never random buzz
function shakeAxis(seed, t) {
  return 0.6 * Math.sin(t * 11.0 + seed) + 0.4 * Math.sin(t * 23.0 + seed * 2.0);
}
// Actual offset = maxPx * (trauma * trauma) * shakeAxis(seed, elapsedSec)
// Linear trauma decay: trauma = Math.max(0, trauma - decay * dt)
```

## 4. 3-Tier Progressive Hint Ladder
Store hints cleanly as bilingual arrays inside `lessons.json`:
```json
"hints": [
  { "en": "Check the red slope on the Timegrapher.", "vi": "Xem đường dốc đỏ trên máy đo nhịp." },
  { "en": "Magnetized coils run fast. Clear magnetization first.", "vi": "Dây tóc nhiễm từ chạy nhanh. Hãy khử từ trước." },
  { "en": "Click Fix fault, then trim regulator near 0 s/d.", "vi": "Nhấn Sửa lỗi, rồi chỉnh cần về gần 0 giây/ngày." }
]
```

## 5. Honest Precision Star Rating (Anti-Slop Gamification)
- `3★`: Solved with tight precision (e.g. `|rate| <= 2 s/d`) AND `hintsUsed === 0`.
- `2★`: Solved with `hintsUsed <= 1`.
- `1★`: Solved (any hints, any clean repair).
Never award points for opening tabs or spam streaks.
