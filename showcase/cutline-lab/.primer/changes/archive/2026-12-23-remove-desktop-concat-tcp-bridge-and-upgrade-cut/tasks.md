# Tasks — Cutline Lab v2.0

- [x] Fix `plan.rs` negated-desktop bug + add RouteCase #33 in `eval.rs` and reinstall `primer`
- [x] Delete `bridge/` and scaffold/validate brownfield OpenSpec v2.0 delta
- [x] Update `DESIGN.md`, `docs/adr-001-architecture.md`, `public/_headers`, `public/llms.txt`, and `vite.config.js`
- [x] Upgrade bilingual `src/content/lessons.json` (zero bridge mentions) passing `primer lint-ste`
- [x] Upgrade pure zero-DOM `src/model/cutlineModel.js` (16 tools, SRT, effects, audioMix, offline director) + `tests/core.test.mjs`
- [x] Build `src/engine/opfsVault.js` (OPFS + procedural animated clips + media prober)
- [x] Build `src/engine/compositor.js` (WebGL2 shader LUTs/transitions/chroma/matte + Canvas2D fallback + Vision PNG capture)
- [x] Build `src/engine/audioMixer.js` (voice isolation, sidechain ducking, offline speech-energy aligner)
- [x] Build `src/engine/exporter.js` (WebCodecs `mp4-muxer` MP4 + `MediaRecorder` WebM fallback)
- [x] Build `src/ai/localMediaAi.js` (strictly lazy Whisper STT & ONNX WebGPU cutout)
- [x] Upgrade `src/ai/directorAgent.js` (direct 16-tool + Vision `preview_frame`, zero bridge code) and `src/components/svgDiagrams.js`
- [x] Wire full standalone NLE workbench UI in `index.html`, `src/styles/main.css`, and `src/main.js`
- [x] Verify static gates (`npm test`, `npm run build` chunk isolation, `check-design`, `lint-ste`, `verify-svg`, `primer book`, `spec validate --strict`)
- [x] Verify Lighthouse median-of-3, real MP4/WebM export, live `gemma4:31b-cloud` Vision+Tools, desktop/mobile screenshots, archive OpenSpec & push
