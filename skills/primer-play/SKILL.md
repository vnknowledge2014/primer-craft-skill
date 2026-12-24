---
name: primer-play
user-invocable: false
description: Design playful "learn-by-playing" primers combining Khan Academy Mastery Learning (5-beat atomic arc, Attempted-to-Mastered ladder, prerequisite "Patch the Gap") with Nintendo 4-step pacing, Undo, 3-tier Socratic hints, live instruments, tiered juice, and adaptive WebAudio.
---

# Primer Play — Mastery Learning & Tactile Play Loop

Turn explainers into welcoming toys where learners *master* prerequisites with zero "Swiss cheese" gaps—never empty XP or badge spam. Combines **Khan Academy Mastery Learning**, worked/faded examples, and `awesome-gamedev-agent-skills`.

## Prerequisites

- Pure domain model (`src/model/<topic>Model.js`) exposing `computeState(params, t)` and `prerequisites[]`.
- Root `DESIGN.md` with `## Motion & Game-Feel` rules.
- Read `references/khan-mastery-pedagogy.md`, `references/playful-pedagogy-patterns.md`, and `references/adaptive-audio-and-undo.md`.

## Usage

### Step 1: Structure Every Unit With the 5-Beat Khan Mastery Arc

Chunk each concept into **4–7 min** with zero prerequisite holes:
1. **Intuition First** (concrete visual/analogy before jargon).
2. **Worked Example** (complete step-by-step demo).
3. **Faded Example** (~70% solved; learner completes the key final step).
4. **Guided Practice** (Nintendo 4-step curve: safe -> instrument -> twist -> mastery).
5. **Interleaved Mastery Challenge** (mix current + 1–2 prior skills).

Track 4 real states: `Attempted -> Familiar -> Proficient -> Mastered`. After **2 misses** on a dependent step, offer a 1-click **"Patch the Gap"** detour to its prerequisite.

### Step 2: Build Pure Event-Driven State + Exact Undo

Model actions as `applyAction(state, action) -> { state, events }` mapped from shared `ActionIntent` commands (`NEXT`, `PREV`, `ADJUST_UP`, `ADJUST_DOWN`, `CONFIRM`, `UNDO`, `HINT`, `RESET`) so mouse, touch, keyboard, and TV D-pad share identical state transitions. Push a snapshot before every user edit so **Undo (`Ctrl+Z`)** and **Reset** are instant and exact. Persist mastery inside a **versioned** `localStorage` or SQLite WASM record (`schemaVersion: 2`) with safe migration.

### Step 3: Ship a 3-Tier Socratic Hint Ladder

Never auto-solve on click 1:
- **Hint 1**: Warm check + symptom question (*"What happens to the slope?"*).
- **Hint 2**: Instrument/cause analogy (*"Magnetized coils stick together"*).
- **Hint 3**: Co-solved minimal fix + optional prerequisite detour.

### Step 4: Fire Tiered Juice & Adaptive WebAudio

Bundle feedback into `triggerJuice(tier, el)` (zero `Math.random()`): `light` (`160ms` pop), `medium` (detent pulse), `major` (trauma-squared `0.6*sin(11t)+0.4*sin(23t)` or solve dots). Gate behind `prefers-reduced-motion` + `Juice` toggle. WebAudio uses quadratic gain (`level*level`), `±3%` pitch variation, and starts **muted** until a gesture.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Undo misses a field | Mutated `params` object in place | Clone immutable snapshot before each edit |
| Jarring screen shake | Used `Math.random()` per frame | Use layered sines with linear trauma decay |
| Audio fails silently | `AudioContext` created before click | Create and resume strictly inside gesture handler |
| Learners get soft-locked | Mystery fault with no visual clue | Pair live instrument (e.g. Timegrapher) + Hint 1–3 |

## Anti-Patterns

- Do NOT bolt on fake XP bars, streaks, loot boxes, or confetti spam unrelated to mastery.
- Do NOT introduce two new concepts in Case 1 before teaching each safely.
- Do NOT let animations freeze inputs or delay Undo/Reset responsiveness.
- Do NOT require sound or motion to understand pass/fail feedback.
- Do NOT mutate saved `localStorage` schemas without a version check and migration fallback.

## Examples

### Basic Example

A 4-level TCP Window puzzle: Level 1 tunes flow control with zero loss; Level 2 introduces 1 dropped packet; Level 3 adds high RTT; Level 4 requires sustaining throughput without collapse—with Undo and 3 hints.

### Advanced Example

**Horology Lab v2.0** upgrades Lesson 5 into 4 Nintendo-paced Bench Cases above a live **Witschi-style Timegrapher SVG**, with exact **Undo (`Ctrl+Z`)**, **Hint 1/3 → 3/3**, `1–3★` precision ratings, tiered trauma-squared juice, and state-reactive WebAudio ticks/solve chords.
