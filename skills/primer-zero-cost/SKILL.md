---
name: primer-zero-cost
user-invocable: false
description: Design interactive learning apps that launch and survive at $0/month cloud cost before scaling. Standardizes Tier 0 static hosting (Cloudflare Pages, GitHub Pages, Vercel Hobby), client-side SQLite WASM (sql.js + IndexedDB) with .db export/import, chunked <=16 MiB WASM sandboxes cached via Cache API, zero-egress SVG/procedural media, and explicit graduation triggers to Tier 1/2.
---

# Primer Zero Cost — $0/Month Survival & Graduation Architecture

Help indie educators and builders ship serious interactive labs—even in-browser compilers and AI tutors—at **$0/month** until real usage justifies paying for servers. Distilled from `learn-rs` and `nixus-survival`.

## Prerequisites

- Architecture intent from `primer-architect` (or `primer plan`).
- Read `references/zero-cost-stack-and-graduation.md` for limits and graduation metrics.

## Usage

### Step 1: Default Every Project to Tier 0 ($0/mo Survival)

Commit to zero paid servers, databases, or auth on day 1:
- **Static Hosting**: Cloudflare Pages (unlimited bandwidth, 100k Workers/day free) or GitHub Pages (100 GB/mo free via Actions) or Vercel Hobby.
- **Database & Progress**: Browser **SQLite WASM (`sql.js`) + IndexedDB**. Debounce writes (`350ms`), flush on `visibilitychange` (`hidden`) and `pagehide`, and ship 1-click **Export / Import `.db`** validating the 16-byte header `"SQLite format 3\0"`.
- **Media (Zero Egress)**: Inline SVG schematics, procedural 3D (`three` lazy-loaded), and synthesized WebAudio instead of heavy MP4/MP3/PNG packs.
- **AI Tutor**: Local Ollama + optional BYOK edge proxy + 100% offline fallback (`primer-local-ai`).

### Step 2: Apply WASM Sandbox Chunking for Heavy Tools

When embedding real runtimes (e.g., `rustc.wasm`, `nix-eval.wasm`, `v86`) or a Tier L/XL Rust Pure Core (`wasm-bindgen`, `opt-level = "z"`, shared with Tauri v2):
- Split binaries into chunks **`<= 16 MiB`** (safely under Cloudflare's 25 MiB per-asset cap).
- Serve a tiny `manifest.json` (`rawBytes`, `gzBytes`, `sha256`, `chunks[]`) with `Cache-Control: public, max-age=300`.
- Serve immutable chunks with `Cache-Control: public, max-age=31536000, immutable` and persist locally in the **Cache API**.
- Run execution strictly inside a **Web Worker** so the main UI stays responsive (`CLS <= 0.1`, `TBT <= 300ms`).

### Step 3: Gate Upgrades With Explicit Graduation Triggers

Never move to Tier 1 (`$0–$5/mo`) or Tier 2 (paid cloud) by habit. Record concrete triggers inside `docs/adr-001-architecture.md`:
- Stay on **Tier 0 (`$0/mo`)** for solo learning, books, labs, and local-first tools.
- Upgrade to **Tier 1 (`$0–$5/mo`)** only when `>= 500` returning learners need cross-device sync (Cloudflare Workers + D1 Free 5 GB + R2 Free 10 GB `$0` egress).
- Upgrade to **Tier 2 (Paid)** only when revenue/sponsorship covers infra cost at `>= 3x` margin.

### Step 4: Ship With Zero-Ops CI

Use GitHub Actions static deploy (`.github/workflows/deploy-pages.yml`) or `wrangler` static assets (`run_worker_first` only for `/api/ollama-cloud/*` and `/rustc/*`).

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Deploy fails on >25 MiB asset | Unsplit `.wasm` binary | Chunk into `<= 16 MiB` parts + `manifest.json` + Cache API |
| Lost learner progress on tab close | Debounced write not flushed | Attach `visibilitychange` and `pagehide` handlers calling `saveSqliteBlob` |
| Corrupt `.db` import crashes app | Missing header/schema check | Validate `"SQLite format 3\0"` + test-open on temp DB before swapping `activeDb` |
| Surprise cloud egress bill | Hosted MP4s or uncached API proxy | Replace video with SVG/WebAudio; use BYOK + `no-store` proxy + offline fallback |

## Anti-Patterns

- Do NOT provision Postgres, Redis, Docker clusters, or Auth0 for a learning primer before product-market fit.
- Do NOT pay for Apple Developer ($99/yr) on day 1 when a responsive PWA covers initial mobile validation.
- Do NOT store large binary blobs inside `localStorage` (`~5 MB` limit); use IndexedDB / Cache API.
- Do NOT silently proxy creator-paid LLM keys through public serverless endpoints without rate limits or auth.
- Do NOT skip 1-click `.db` export/import when storing learner notes or roadmaps client-side.

## Examples

### Basic Example

A 5-lesson SQL primer runs as a static GitHub Pages site (`$0/mo`): `sql.js` executes real queries in-browser, saves progress to IndexedDB with `.db` backup, and passes Lighthouse `100/100` without any backend.

### Advanced Example

Mirror **learn-rs** / **nixus-survival**: Cloudflare Pages + `worker.mjs` serving a chunked `<= 16 MiB` `rustc.wasm` toolchain (`immutable` 1-year cache), `sql.js` + IndexedDB persistence, BYOK `/api/ollama-cloud/*` edge route, and ADR trigger to add Cloudflare D1 sync only after `500+` returning weekly learners.
