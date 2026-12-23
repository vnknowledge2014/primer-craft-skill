# Cutline Lab — `primer-craft v3.1.0` (OpenSpec × BMAD v7) Evaluation Report

## 1. Cutline Lab v2.0 — Standalone Clean-Room Web NLE (Phương án B)
- **Upgrade Objective**: Remove the desktop Concat TCP bridge (`bridge/`) completely and build a **100% standalone, clean-room MIT, `$0/month` in-browser Web NLE** supporting real media import/OPFS storage, WebGL2 shaders/transitions/chroma key, WebAudio voice isolation/ducking, client-side WebCodecs MP4 export, lazy-loaded Whisper STT & ONNX WebGPU cutout, and direct **`gemma4:31b-cloud` Vision (`preview_frame`) + 16-tool editing**.
- **OpenSpec Brownfield Lifecycle**:
  - Physically deleted `showcase/cutline-lab/bridge/` and ran `primer spec analyze --intent add_feature --scaffold` (auto-detected **`repo_mode: "brownfield"`**, `risk_tier: P1`).
  - Applied `## REMOVED Requirements` (**`Authenticated Loopback Bridge to Concat Desktop`** with Reason & Migration), `## ADDED Requirements` (`Direct Sixteen-Tool and Vision Frame Editing`), plus 2 new living specs (`webcodecs-nle-engine`, `local-ai-media`).
  - Verified **`primer spec validate --strict`** (`3` specs, `8` reqs, `7` scenarios, `0/0`), **`primer spec verify`** (`verdict: PASS`), and archived cleanly into `.primer/specs/` + `.primer/changes/archive/2026-12-23-remove-desktop-concat-tcp-bridge-and-upgrade-cut/` with **0 residual delta headers**.

## 2. Dogfooding Fixes Caught & Fixed in `primer-cli`
1. **v1.0**: Vietnamese `"tạo ứng dụng ... Ollama ..."` matched `add_local_ai` -> added new-app exclusions + **RouteCase #32**.
2. **v2.0**: Vietnamese `"không cần cài desktop app"` matched `desktop-tauri` -> guarded `desktop-tauri` with negation checks (`"không cần cài desktop"`, `"không cần desktop"`, `"bỏ desktop"`, `"no desktop"`, `"without desktop"`) and added `"gemma4"` / `"31b-cloud"` to `local_ai` detection + **RouteCase #33**.
- **Result**: `primer eval --skills-dir skills` passes **`33/33` routing cases**, **`11/11` mutation probes**, **`13/13` skills**, `0` non-Rust scripts, `0` broken references.

## 3. Static, Core & Bundle Gates (v2.0)
| Gate | Measured Result |
|---|---|
| `primer check-design DESIGN.md` | **PASS** (`2,212` chars / `553` tokens, `9/9` sections, `2/2` palettes, `0/0` errors/warnings) |
| `primer lint-ste src/content/lessons.json` | **PASS** (`119` English strings, `0` errors, `0` warnings, `0` bridge references) |
| `primer verify-svg` (3 dynamic SVGs + `tokens.css`) | **PASS** (`svgs_checked: 3`, `css_blocks_checked: 2`, `0` errors, `0` warnings) |
| `primer spec validate --strict` | **PASS** (`3` specs, `8` reqs, `7` scenarios, `0` errors, `0` warnings) |
| `primer book` | **PASS** (`6` bilingual chapters: `BOOK.en.md`, `BOOK.vi.md`, `book-en.html`, `book-vi.html`) |
| `node --test tests/core.test.mjs` | **7/7 PASS** (Split/Undo, Cases 1–4 + stars, all 16 NLE tools, SRT roundtrip, offline director LUT/transition/cutout/voice, v2 MIT JSON, `<untrusted>` escape) |
| `vite build` chunk isolation | `index-*.js` **`120.89 kB` (`39.89 kB` gzip)**, `lazy-mp4-muxer` `31.18 kB`, `lazy-local-ai` `579.47 kB` (strictly dynamic), `sql-wasm` `688.28 kB` (lazy) |
| `public/_headers` | Verified live: `Cross-Origin-Opener-Policy: same-origin` & `Cross-Origin-Embedder-Policy: credentialless` |

> **Honest Cloudflare Pages `$0/mo` Deployment Note**: `@huggingface/transformers` emits `ort-wasm-simd-threaded.asyncify-*.wasm` at **`26.86 MB` (`25.6 MiB`)** inside gitignored `dist/assets/`, slightly above Cloudflare Pages' **`25 MiB`** per-asset static cap. When deploying to Cloudflare Pages, configure `env.backends.onnx.wasm.wasmPaths` to a CDN URL or upload the WASM asset to Cloudflare R2 (`10 GB` free, `$0` egress) / split into `<= 16 MiB` chunks per `primer-zero-cost`.

## 4. Chrome CDP End-to-End Verification (v2.0 — `0` Console Errors)
| Check | Exact Result |
|---|---|
| Initial render (`1440×900`) | `CANVAS2D · studio · dissolve`, `6` tabs, `overflow: false` |
| WebGL2 shader upgrade (`teal-orange`) | Switched to **`WEBGL2 · teal-orange · dissolve`**, `Undo (1)` |
| Non-destructive Split (`B`) + Undo | `5 clips · 9.0s`, `Undo (2)` -> clean restore |
| **Real Client-Side Video Export** | **`Exported cutline-export-16x9.mp4 (930 KB · avc1.42001f)`** (hardware WebCodecs H.264 + `mp4-muxer`, zero uploads!) |
| **Live Ollama `gemma4:31b-cloud` Vision + 16 Tools** | `Connected (27 models) · gemma4:31b-cloud ✓` -> **`Vision · 1362 ms`** -> `Apply Batch (1 Undo)` applied `clip_trim`, `project_set_video (9:16)`, `teal-orange` LUT, `voiceIsolation` -> **`9:16 · DeadAir 0.0s · J-Cut 0.70s · Safe OK · Pace 100`** (`Undo (1)`) |
| Cut Bench Case 1 + SQLite | **`Cut Passed! ★★☆`**, `SQLite: saved (28 KB)` |
| Quick Jump (`⌘K`) | `dlgOpen: true`, `dlgClosed: true` |
| Mobile (`390×844` CDP) | `innerW: 390`, `scrollW: 390`, `bodyW: 390`, **`overflow: false`** |

## 5. Google Lighthouse Mobile Results (Honest Log)
### v2.0 (Standalone Web NLE)
| Pass | Strategy | Perf | A11y | BP | SEO | Agentic | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Pass 1** | Initial v2.0 build | 69 | 100 | 100 | 100 | 54 | `0.8 s` | `0.487` | `412 ms` |
| **Pass 2** | `direct_fix`: lazy WebGL2 + mobile height reservations | **91** | **100** | **100** | **100** | 71 | **`0.8 s`** | `0.116` | **`247 ms`** |
| **Pass 3** | `scope_reduction`: `.topbar min-height: 208px`, `.lesson-strip height: 70px` *(during host CPU spike)* | 70 | 100 | 100 | 100 | 72 | `1.0 s` | `0.109` | `1,700 ms` *(warn: slow CPU / cache timeout)* |
| **Pass 3 (Idle)** | Unchanged Pass 3 build, no concurrent Vite build | 73 | **100** | **100** | **100** | **75** | **`0.8 s`** | **`0.051`** | `1,610 ms` *(warn: slow CPU / cache timeout)* |

### v1.0 Baseline (Archived History — Commit `49cbd91`)
- Peak Pass 3 (3 runs median): **`93 / 100 / 100 / 100 / 75`** (`LCP 1.8 s`, `CLS 0.051`, `TBT 256 ms`).
- Final v1.0 (2/3 launches): **`91 / 100 / 100 / 100 / 75`** (`LCP 1.4 s`, `CLS 0`).
