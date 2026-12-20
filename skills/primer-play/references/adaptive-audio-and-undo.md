# Adaptive WebAudio, Pure Undo Stack & Versioned Saves

## 1. Pure Undo Stack (From `puzzle`)
Always clone plain data before mutations so `Undo` (`Ctrl+Z`) restores the exact prior parameters:
```js
export function pushHistory(history, currentParams, maxDepth = 30) {
  const next = [...history, { ...currentParams }];
  return next.length > maxDepth ? next.slice(next.length - maxDepth) : next;
}

export function popHistory(history) {
  if (history.length === 0) return { prev: null, history };
  return { prev: history[history.length - 1], history: history.slice(0, -1) };
}
```

## 2. Versioned `localStorage` Save Migration (From `save-systems`)
Always wrap storage access in `try/catch` (Safari private mode / iframe safe) and migrate old saves cleanly:
```js
const SAVE_KEY = 'horology-lab-save-v2';
const LEGACY_V1_KEY = 'horology-lab-progress-v1';

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.schemaVersion === 2) return parsed;
    }
    const old = localStorage.getItem(LEGACY_V1_KEY);
    if (old) {
      const oldObjectives = JSON.parse(old);
      return { schemaVersion: 2, objectives: oldObjectives, stars: {}, juiceOn: true };
    }
  } catch {}
  return { schemaVersion: 2, objectives: ['visit-barrel'], stars: {}, juiceOn: true };
}
```

## 3. Adaptive WebAudio Micro-SFX (From `audio-design`)
- **Create `AudioContext` strictly inside a user click gesture** (default **muted**).
- **Perceptual dB volume curve**: map slider `0..1` via `gain = level * level`.
- **Anti-fatigue micro-variation**: shift tick pitch deterministically (`±3%`) by `beatIndex` so loops feel mechanical and alive rather than robotic.
- **State-reactive timbre**: healthy tick is crisp (`1780 Hz` / `1660 Hz`), magnetized runs tighter/sharper (`2180 Hz`), dry jewel sounds muffled/lower (`980 Hz`).
- **Solve chime**: quiet 3-note triad (`C5-E5-G5` staggered by `65 ms`) on case clear.
