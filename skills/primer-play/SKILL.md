---
name: primer-play
description: Design playful "learn-by-playing / play-by-learning" interactive primers surpassing dilum.dev/primers. Applies the Nintendo 4-step teaching curve, pure event-driven Undo/Retry state, 3-tier progressive hints, live diagnostic instruments, tiered trauma-squared game-feel juice, and adaptive WebAudio SFX. Use when making a lesson feel tactile, rewarding, and replayable.
---

# Primer Play — "Học Mà Chơi, Chơi Mà Học" Loop

Turn static explainers into tactile learning toys where learners *discover* rules by poking, breaking, undoing, and solving escalating puzzles—zero empty XP or badge spam. Adapted from `awesome-gamedev-agent-skills` (`level-design`, `game-feel`, `puzzle`, `audio-design`, `save-systems`).

## Prerequisites

- Pure domain model (`src/model/<topic>Model.js`) exposing `computeState(params, t)`.
- Root `DESIGN.md` with `## Motion & Game-Feel` rules.
- Read `references/playful-pedagogy-patterns.md` and `references/adaptive-audio-and-undo.md`.

## Usage

### Step 1: Pace Challenges With the Nintendo 4-Step Curve

Order every challenge track in a rising sawtooth—never drop a beginner into a combined test first:
1. **Introduce** (1 safe fault/control, impossible to fail).
2. **Develop** (1 new instrument readout + clear target band).
3. **Twist** (combine two interacting variables learned earlier).
4. **Mastery** (tighter tolerance, dual faults, optional 3-star precision rating).

### Step 2: Build Pure Event-Driven State + Exact Undo

Model actions as `applyAction(state, action) -> { state, events }` mapped from shared `ActionIntent` commands (`NEXT`, `PREV`, `ADJUST_UP`, `ADJUST_DOWN`, `CONFIRM`, `UNDO`, `HINT`, `RESET`) so mouse, touch, keyboard, and TV D-pad share identical state transitions. Push a snapshot before every user edit so **Undo (`Ctrl+Z`)** and **Reset** are instant and exact. Persist mastery inside a **versioned** `localStorage` or SQLite WASM record (`schemaVersion: 2`) with safe migration.

### Step 3: Ship a 3-Tier Progressive Hint Ladder

Never leave a learner stuck or auto-solve on click 1:
- **Hint 1**: Point to the symptom (*"Rate line slopes upward"*).
- **Hint 2**: Point to the instrument/cause (*"Magnetized coils stick together"*).
- **Hint 3**: Give the exact minimal fix (*"Click Fix fault, then trim regulator to 0"*).

### Step 4: Fire Tiered Game-Feel ("Juice") From Real Events

Bundle feedback into one `triggerJuice(tier, el)` call (zero `Math.random()`, zero jitter on physics):
- `light`: `160ms` overshoot pop on step switch or pin click.
- `medium`: detent snap + highlight pulse on slider threshold or hint reveal.
- `major`: trauma-squared kick (`0.6*sin(11t) + 0.4*sin(23t)`) on fault injection, or crisp SVG sparks on case clear.

Always gate motion behind `prefers-reduced-motion: no-preference` **and** a user-facing `Juice` toggle. Outcome clarity must survive with juice off and audio muted.

### Step 5: Add Optional Adaptive WebAudio

Map volume quadratically (`gain = level * level`) to mimic decibels. Add `±3%` pitch variation on repeated ticks so steady rhythms feel physical. Shift timbre between healthy and faulty states, and play a quiet triad chime on solve. Default **muted** until a user gesture.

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
