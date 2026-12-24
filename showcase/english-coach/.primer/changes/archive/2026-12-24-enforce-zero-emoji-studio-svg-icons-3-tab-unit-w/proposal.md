# Proposal: enforce-zero-emoji-studio-svg-icons-3-tab-unit-w

## Why
Eliminate OS color emojis across the entire `english-coach` UI (`89 -> 0`) and enforce a Zero-Emoji UI Chrome gate inside `primer verify-svg`, streamline the unit view into a compact Khan arc + 3-tab Coach Workbench, and add full local Book Audio support (`Books/Audio/<book_id>/`) with HTTP Range `206` streaming and A–B shadowing loops.

## What Changes
- Add unified `1.75px` `currentColor` SVG icon helper and geometric spot illustrations in `web/js/icons.js`.
- Redesign `web/index.html`, `web/styles.css`, and all 6 JS modules with zero OS emojis and refined typographic hierarchy.
- Reorganize `unit.js` into a compact 5-beat Khan Arc + 3-tab Coach Workbench (`Tóm tắt | Luyện tập | Audio & Mở rộng`).
- Add `resolve_audio_dir()`, `audio_status()`, `unit_audio_tracks()`, and path-traversal-guarded `resolve_audio_file()` in `coach/library.py`, plus HTTP Range `206` `/api/audio/<bid>/<file>` streaming in `server.py`.

## Capabilities
### Modified Capabilities
- `local-ai-tutor`
- `local-persistence`

## Impact
- Zero-cost `$0/mo` local architecture preserved. No copyrighted audio downloaded or committed.
