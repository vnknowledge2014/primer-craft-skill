# Zero-Cost Survival Stack & Graduation Matrix

## 1. 3-Tier Cloud Spend Ladder

| Tier | Monthly Cost | Stack | When to Use |
|---|---|---|---|
| **Tier 0: Survival (Default)** | **$0 / mo** | Cloudflare Pages (unlimited bandwidth) or GitHub Pages (100 GB/mo) or Vercel Hobby + `sql.js` (SQLite WASM) + IndexedDB + Web Worker WASM + Local Ollama / BYOK Edge Proxy + SVG/WebAudio | Default for 100% of new learning primers, books, and interactive labs. |
| **Tier 1: Micro-Growth** | **$0 – $5 / mo** | Add Cloudflare Workers Free (100k req/day), D1 Free (5 GB, 5M reads/day), R2 Free (10 GB, **$0 egress**) ONLY for lightweight cross-device progress sync or shared class links. | Trigger: `>= 500` returning learners/week explicitly requesting laptop <-> phone sync. |
| **Tier 2: Scale & Monetize** | **Revenue-funded** | Managed API gateway (cache common Qs, route small/Flash model before Frontier, per-seat rate limits), Auth, team billing. | Trigger: paying seats/sponsorship cover infra at `>= 3x` margin. |

## 2. Client-Side SQLite (`sql.js`) Durability Checklist
- Reject imports smaller than `100` bytes or missing exact header `SQLite format 3\0`.
- Open imported bytes in a candidate `SQL.Database(bytes)` and run `initSchema(candidate)` + smoke `SELECT` before closing the active DB.
- Debounce runtime writes (`350ms`) to IndexedDB and flush immediately on `visibilitychange` (`hidden`) and `pagehide`.
- Keep schema migrations idempotent (`PRAGMA table_info(...)` check before `ALTER TABLE`, store `schema_version` in `meta`).

## 3. WASM Asset Chunking Budget
- Max chunk size: `16 MiB` (`16 * 1024 * 1024` bytes) — safe margin below Cloudflare Pages' `25 MiB` static file cap.
- `manifest.json`: `Cache-Control: public, max-age=300` (5 min refresh).
- Chunk payloads: `Cache-Control: public, max-age=31536000, immutable` (1 year browser/edge cache).
- Decompress + verify SHA-256 inside a Web Worker; show phase progress (`manifest -> download -> decompress -> compile-module -> ready`).
