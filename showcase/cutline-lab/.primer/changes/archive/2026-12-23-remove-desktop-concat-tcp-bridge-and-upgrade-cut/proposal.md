# Proposal — Cutline Lab v2.0 (Standalone In-Browser Web NLE + Local AI Media)

## Why
Users want full Concat-style video editing directly inside the browser with zero desktop app installation, zero TCP bridge setup, and direct AI editing with Vision feedback (`preview_frame` -> `gemma4:31b-cloud` -> atomic `edit_apply` tool batch). Shipping a clean-room Web NLE under MIT also avoids AGPL network-distribution obligations from compiling Concat crates directly.

## What Changes
- **Removed**: Delete `bridge/` and all desktop Concat TCP (`127.0.0.1:7420` / `:7421`) references and auth-token fields.
- **Added (`webcodecs-nle-engine`)**: Real media import + OPFS vault, procedural animated demo footage, real-time WebGL2 shader compositor (5 LUTs, exposure/contrast/saturation/vignette, 5 transitions, chroma key, Canvas2D fallback), real WebAudio mixer (voice isolation + sidechain music ducking + offline speech-energy aligner), and client-side WebCodecs H.264 MP4 export (`mp4-muxer`) with `MediaRecorder` WebM fallback.
- **Added (`local-ai-media`)**: Strictly lazy-loaded local Whisper word-timed auto-captions and ONNX WebGPU/WASM background cutout (`@huggingface/transformers`), cached client-side with zero initial bundle bloat.
- **Modified (`concat-ai-director`)**: Upgrade to a direct 16-tool In-Browser Tool Bus with optional `preview_frame` base64 PNG Vision attached straight to `gemma4:31b-cloud`.

## Capabilities
- `concat-ai-director` (MODIFIED: `REMOVED` desktop bridge + `ADDED` 16-tool & Vision frame editing)
- `webcodecs-nle-engine` (ADDED)
- `local-ai-media` (ADDED)

## Non-Goals
- No paid cloud rendering servers, account walls, watermarks, or AGPL code copied from `jub0t/Concat`.
- No eager loading of multi-megabyte ML models during initial page load.
