# Design: enforce-zero-emoji-studio-svg-icons-3-tab-unit-w

## Context
Follow-up studio polish in `showcase/english-coach/` (`brownfield`, `P2`). All 21 PDFs stay untouched in `~/Documents/study-english/Books/`.

## Goals / Non-Goals
- Goal: Zero OS emojis in UI chrome (`primer verify-svg`), cohesive `1.75px` SVG icons, calm 3-tab Unit Workbench, and local HTTP Range Book Audio player with A–B loop.
- Non-Goal: Downloading or bypassing login on `dkefe.com/en/audio/`, adding npm build steps, or committing `.mp3`/`.wav` assets.

## Decisions
- Use inline `stroke="currentColor"` SVG icon helper (`icons.js`) for instant zero-network load and crisp Light/Dark parity.
- Keep all 3 workbench panel DOM nodes mounted and toggle `.hidden` so quiz progress and playing `<audio>` survive tab switches.
- Guard `/api/audio/<bid>/<file>` with extension allowlist and `Path.resolve().is_relative_to(root)`.
