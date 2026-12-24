# Tasks: enforce-zero-emoji-studio-svg-icons-3-tab-unit-w

## 1. Core Implementation
- [x] 1.1 Enforce Zero-Emoji UI Chrome in `primer verify-svg`, Mutation Probe #12 in `primer eval`, `primer-taste`, and `primer-verify` — verify: `cargo test` and `primer eval` pass (`12/12` probes)
- [x] 1.2 Add `resolve_audio_dir`, `unit_audio_tracks`, `resolve_audio_file`, and HTTP Range `206` `/api/audio/` route — verify: unit tests and Range curl/python check pass
- [x] 1.3 Replace all 89 OS emojis with `icons.js` `1.75px` SVGs, redesign `styles.css`, and build 3-tab Unit Workbench + A–B Audio Player — verify: `primer verify-svg` reports `ui_emojis_found: 0`

## 2. Verification & Closeout
- [x] 2.1 Run unit tests, `primer` static gates across all 4 showcases, `omni skill validate`, and `primer install` — verify: all pass
- [x] 2.2 Run Lighthouse median-of-3 and desktop/mobile Chrome visual QA, archive OpenSpec, and push to GitHub — verify: `Perf 96`, `A11y/BP/SEO 100`, `CLS 0`, `0` emojis in DOM (`37` SVGs on unit view)
