# ADR-001: Cutline Lab Architecture ($0/mo Survival Stack)

- **Status**: Proposed
- **Date**: 2026-12-23
- **Topic**: Cutline Lab — Interactive Video Editing Primer with Concat App + Ollama `gemma4:31b-cloud`
- **Lineage**: Lineage A (Editorial 2D SVG Timeline + Live Composited Frame Monitor + Architecture Schematics)

## Context & Constraints
Learners need an approachable, bilingual (**EN/VI**) interactive lab to master non-destructive timeline editing, J-cuts/L-cuts, normalized keyframes, word-timed captions, `16:9` vs `9:16` safe zones, and programmatic **Concat (`jub0t/Concat`)** editing via MCP / JSON-RPC and **`gemma4:31b-cloud`** on Ollama local/cloud — with **$0/month** creator cloud bills, zero watermarks, zero accounts, and 100% offline playability.

## Stack Comparison (Unbiased, Equal Familiarity Check)

| Option | Build & Bundle | Pros | Cons | Verdict |
|---|---|---|---|---|
| **1. Single-file HTML + Inline SVG** | Zero build | Instant open | Hard to organize 6 lessons, SQLite WASM, AI harness, and `node --test` | Rejected |
| **2. Vite + Vanilla ESM + `sql.js` + Pure-`std` Rust Bridge (optional)** | Fast static bundle, zero framework hydration overhead (`estimate — not measured`, target LCP < 1.2s) | Tiny JS payload, direct SVG DOM updates, clean zero-DOM pure core model, optional loopback Rust bridge to `/Applications/Concat.app` | Manual DOM template hygiene required | **Recommended** |
| **3. Vite + React** | Larger runtime JS | Familiar component reuse | Extra hydration cost for 6 self-contained lessons | Runner-up (revisit if > 20 lessons) |

## Key Design Decisions
1. **Pure Zero-DOM Core**: All editing math, undo snapshots, challenge checks, Concat `project.json` v1 export, JSON-RPC 2.0 emission, `<untrusted>` sanitizer, and offline director rules live in `src/model/cutlineModel.js` (0 DOM imports, tested via `node --test`).
2. **Client-Side Persistence**: `sql.js` + IndexedDB (`cutline_lab_sqlite_v1`) stores lesson progress, saved AI edit recipes, and `/grill-me` video briefs with 1-click `.db` export/import validating `"SQLite format 3\0"`.
3. **Zero-API AI Matrix**: Local Ollama (`http://127.0.0.1:11434`, default `gemma4:31b-cloud`, `thinking: false`), optional BYOK Cloudflare Pages proxy (`functions/api/ollama-cloud/[[path]].ts`, 5 allowlisted paths, `Cache-Control: no-store`), OpenAI-compat endpoint, and mandatory 100% offline deterministic director fallback.
4. **Honest Local Concat Bridge**: Browsers cannot open raw TCP sockets to Concat's automation server (`127.0.0.1:7420`). An optional zero-dependency pure-`std` Rust bridge (`bridge/`, `127.0.0.1:7421`) validates loopback `Origin`, sends the `auth` line from runtime header/env (never hardcoded), and relays JSON-RPC 2.0 lines.

## $0/mo Graduation Triggers
- **Stay Tier 0 ($0/mo)**: Static Cloudflare/GitHub Pages + IndexedDB SQLite + local Ollama/BYOK + offline fallback.
- **Move to Tier 1 ($0–$5/mo)**: Add Cloudflare Workers + D1 (5 GB free) only when >= 500 weekly returning learners request cross-device recipe sync.
- **Move to Tier 2 (Paid)**: Only when sponsorship/revenue covers infra at >= 3x margin.

---

## ADR-002 Addendum (2026-12-23): Clean-Room Standalone Web NLE (Phương án B)
- **Status**: Accepted for Cutline Lab v2.0
- **Decision**: Remove the optional desktop Concat TCP bridge (`bridge/`) entirely and run editing, grading, transitions, chroma/AI cutout, voice isolation, ducking, auto-captions, and MP4/WebM export **100% natively in the browser**.
- **Licensing**: Clean-room MIT implementation (zero code copied from AGPL-3.0 `jub0t/Concat`). Users own 100% of exported media.
- **Key Technologies (`$0/mo` Tier 0)**:
  - **Media Vault**: OPFS (`navigator.storage.getDirectory()`) with Blob fallback + instant procedural demo footage.
  - **Compositor**: Real-time WebGL2 fragment shader pipeline (5 LUTs, exposure/contrast/sat/vignette, 5 transitions, chroma key, ONNX alpha mask) + automatic Canvas2D fallback.
  - **Export**: Hardware **WebCodecs** `VideoEncoder` + `mp4-muxer` (`5.2.2`, 155 KB unpacked) -> downloadable `.mp4`, automatic `MediaRecorder` `.webm` fallback.
  - **Local AI Media (Mốc 2, strictly lazy)**: Dynamic `import('@huggingface/transformers')` (`4.3.2`) only on explicit click (`Xenova/whisper-tiny` STT & `Xenova/modnet` cutout, WebGPU preferred -> WASM fallback), cached in browser Cache API.
  - **Direct Vision AI Editing**: `gemma4:31b-cloud` receives live `preview_frame` PNG + `timeline_read` and applies atomic 16-tool `edit_apply` batches (1 Undo).
  - **Headers**: Cloudflare Pages `public/_headers` sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` for optional multi-threaded WASM.
