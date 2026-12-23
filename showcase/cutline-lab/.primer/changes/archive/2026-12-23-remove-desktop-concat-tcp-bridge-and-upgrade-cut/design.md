# Design — Cutline Lab v2.0 (Clean-Room Standalone Web NLE)

- **Clean-room MIT architecture**: Zero AGPL crates copied from `jub0t/Concat`.
- **Media Vault** (`src/engine/opfsVault.js`): OPFS storage + Blob fallback + metadata prober + procedural animated studio clips (no large bundled MP4s).
- **WebGL2 Compositor** (`src/engine/compositor.js`): Fragment shader pipeline (5 LUTs, exposure/contrast/sat/vignette, 5 transitions, chroma key, ONNX alpha mask) + Canvas2D fallback + clean-feed export pass + `capturePreviewPngBase64()` for Vision.
- **WebAudio Mixer** (`src/engine/audioMixer.js`): Voice isolation filter chain (`highpass 85Hz -> peaking 3kHz -> lowpass 7.5kHz -> compressor`), sidechain ducking, and instant RMS speech-energy word aligner.
- **Exporter** (`src/engine/exporter.js`): Primary WebCodecs `VideoEncoder` + `mp4-muxer` MP4 (H.264 + AAC/Opus audio when supported); automatic `MediaRecorder` WebM fallback.
- **Lazy Local Media AI** (`src/ai/localMediaAi.js`): Dynamic `import('@huggingface/transformers')` strictly on button click (`Xenova/whisper-tiny` STT & `Xenova/modnet` cutout, WebGPU preferred -> WASM fallback).
- **AI Director** (`src/ai/directorAgent.js`): 16-tool In-Browser Tool Bus + live `preview_frame` PNG Vision (`gemma4:31b-cloud`, `think: false`, `<untrusted>` firewall, `MAX_TOOL_ROUNDS = 5`, deterministic offline fallback).
- **Static Hosting Headers** (`public/_headers`): `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: credentialless` (`$0/mo` Cloudflare Pages ready).
