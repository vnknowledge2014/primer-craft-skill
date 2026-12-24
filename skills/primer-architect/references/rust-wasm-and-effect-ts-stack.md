# Opt-In Tier L/XL Stack: Rust WASM Pure Core & Effect-TS Shell

Default ~80% of learning primers stay on **Tier S** (single-file HTML / Vanilla ESM) or **Tier M** (Vite + TypeScript + Pure JS/TS Core). Adopt **Rust WASM** and/or **Effect-TS** only when concrete complexity triggers fire.

## 1. Tiered Opt-In Matrix

| Tier | `stack_tier` | Core + Orchestration | Use When |
|------|-------------|----------------------|----------|
| **S** | `tier-s-chat-lite` | Single-file HTML + inline JS/SVG | 1–5 lessons, Chat-Lite, zero build tools |
| **M** | `tier-m-standard` | Vite + TS + Pure JS/TS Core *(default)* | Interactive books, SVG labs, 4-skill apps |
| **L-Compute** | `tier-l-rust-wasm` | **Rust Pure Core -> `.wasm` Worker** + TS | CPU-bound (>8 ms/frame physics, DSP, compiler, typechecker, circuit/chess solver) or shared Web + Tauri v2 core |
| **L-Orch** | `tier-l-effect-ts` | Pure JS/TS Core + **Effect-TS (`effect` v3)** | Complex async I/O: 4-mode AI failover, Worker lifecycle, chunked WASM loader, typed SQLite errors, `Schema` validation *(Frontier recommended)* |
| **XL** | `tier-xl-rust-wasm-effect-ts` | **Rust WASM Core (Worker)** + **Effect-TS Shell** | Both triggers active (browser IDE/studio with AI tutor + Tauri desktop) |

## 2. Rust WASM Pure Core Contract

- **Workspace split**:
  - `crates/core`: `#![forbid(unsafe_code)]`, **0** `web-sys`/DOM imports, owns domain math, mastery state, `prerequisites[]`, and `enum ActionIntent`. Tested with `cargo test` and reused natively inside **Tauri v2** without duplicating logic.
  - `crates/wasm`: thin `wasm-bindgen` adapter converting coarse snapshots to/from JS.
- **Worker-only execution**: Run `.wasm` strictly inside a dedicated Web Worker so main-thread UI keeps `TBT <= 300ms` and `CLS <= 0.1`.
- **Coarse boundary**: Exchange typed arrays (`Float32Array`/`Uint8Array`) or step snapshots—never call WASM per particle/node per frame.
- **Bundle & `$0/mo` chunking**: Build release with `opt-level = "z"`, `lto = true`, `codegen-units = 1`, `wasm-opt -Oz`. If the compiled `.wasm` exceeds `16 MiB` (e.g., bundled toolchain), apply `primer-zero-cost` chunking (`<= 16 MiB` parts + `manifest.json` + Cache API).
- **Never** bundle Rust WASM into `chat-lite` single-file HTML.

## 3. Effect-TS Orchestration Shell Contract

- **Pin one major version**: Lock `effect` v3 stable in `package.json`. Never mix deprecated `@effect/schema` packages or unreleased v4 APIs.
- **Tree-shakable imports**: Import from `effect/Effect`, `effect/Layer`, `effect/Schema`, `effect/Schedule`, `effect/Data`, and `effect/Context` (avoid barrel `import * as E from "effect"` in small apps).
- **Canonical 5-Layer topology**:
  1. `WorkerRuntime` — `Scope` + `acquireRelease` guarantees clean Worker termination on unmount/reset.
  2. `WasmLoader` — chunk fetch, SHA-256 verification, Cache API persistence, retry via `Schedule`.
  3. `PersistenceService` — `sql.js` + IndexedDB debounced flush with tagged errors (`Data.TaggedError`) and `"SQLite format 3\0"` import validation.
  4. `AiTutorService` — 4-mode failover (`Ollama Local -> BYOK Proxy -> OpenAI-Compat -> Offline 100%`), `Fiber` cancel on Stop, and `Effect.Schema` validation for lessons & `<tool_call>` payloads.
  5. `PlatformBridge` — swaps `WebBrowserLayer`, `TauriNativeLayer` (direct localhost Ollama, no CORS), and `OfflineTestLayer` cleanly.
- **Flash-tier guardrail**: On `--model-tier flash`, `primer plan` warns against Effect-TS due to higher `Effect<A, E, R>` type-error retry risk (RALPH max 3). Default to plain TypeScript discriminated unions + `AbortController` unless running a Frontier model or explicitly requested.

## 4. ADR-001 Revisit Triggers

Record explicit thresholds before adopting or dropping either layer:
- **Adopt Rust WASM** if JS simulation exceeds `8 ms/frame` on mid-range laptop, requires deterministic native parity with Tauri v2, or embeds a compiler/solver.
- **Adopt Effect-TS** if the app coordinates `>= 3` stateful async boundaries (AI streaming + Workers + WASM cache + SQLite) on a Frontier model.
- **Downgrade back to Tier M** if `.wasm` glue overhead or Effect bundle (`~30–60 KB+` gzip, *estimate — not measured*) hurts mobile LCP/TBT or slows iteration without removing real bugs.
