# Design — Cutline Lab

## Architecture
- **Pure Core** (`src/model/cutlineModel.js`): Zero DOM imports. Immutable state transitions behind shared `ActionIntent` (`NEXT`, `PREV`, `ADJUST_UP`, `ADJUST_DOWN`, `CONFIRM`, `UNDO`, `HINT`, `RESET`) plus domain actions (`SPLIT_AT_PLAYHEAD`, `TRIM_LEFT_Q`, `TRIM_RIGHT_W`, `RIPPLE_DELETE`, `MOVE_CLIP`, `SET_ASPECT`, `SET_KEYFRAME`, `SET_CAPTION_SAFE`, `SET_AUDIO_DUCK`, `APPLY_EDIT_BATCH`).
- **Editorial 2D SVGs** (`src/components/svgDiagrams.js`): Multi-Track Timeline, Live Frame Monitor, Easing Curve, and Concat MCP Architecture diagrams following the 6 orthogonal connector rules and WCAG AA `4.5:1` contrast.
- **Persistence** (`src/storage/db.js`): `sql.js` WASM + IndexedDB (`cutline_lab_sqlite_v1`), 350ms debounced flush + `visibilitychange`/`pagehide`, `.db` export/import with 16-byte SQLite header check. Only patches small status badges on hydration so initial `<h1>` LCP stays `< 1.2s`.
- **AI Director** (`src/ai/directorAgent.js`): Ollama `127.0.0.1:11434` (`gemma4:31b-cloud`, `thinking: false`), BYOK edge route (`functions/api/ollama-cloud/[[path]].ts`), OpenAI-compat, and deterministic offline fallback. Capped at `MAX_TOOL_ROUNDS = 5` with `<tool_call>` retry on HTTP `400`.
- **Optional Local Bridge** (`bridge/src/main.rs`): Pure-`std` Rust 2024 (`#![forbid(unsafe_code)]`, 0 crates) on `127.0.0.1:7421` forwarding authenticated JSON-RPC 2.0 to Concat (`127.0.0.1:7420`).
- **Tactile Feedback** (`src/ui/juiceAudio.js`): Deterministic trauma-squared sines + quadratic WebAudio muted by default.
