# ADR-001: Fluent Orbit Architecture & Zero-Cost Stack

- **Status:** Proposed
- **Date:** 2026-12-22
- **Topic:** Fluent Orbit — Novice (Pre-A1) to Master (C1–C2) IELTS 4-Skill Workbench, PARA Markdown Notebook, *Learning How to Learn* Coach & Local-First AI Tutor
- **Curriculum Grounding:** 21 *English for Everyone* books (`5,136` pages, `1,390` extracted units) indexed locally in `src/content/bookCatalog.json`.

## Context & Constraints
- Must teach Listening, Speaking, Reading, and Writing with bilingual `EN`/`VI` support and ASD-STE100 plain-language clarity (`<=20w` procedures, `<=25w` descriptions).
- Must launch directly into interactive Lesson 1 above the fold with zero marketing hero wall, instant SVG paint, keyboard Undo (`Ctrl+Z`), and accessible contrast (`>=4.5:1`) in Light and Dark themes.
- Must persist learner progress, PARA Markdown notes, SM-2 spaced-repetition cards, chat history, and optional BYOK config fully in the browser with zero required paid backend.
- Must run AI tutoring against local Ollama (`gemma4:31b-cloud`), same-origin BYOK cloud proxy (`/api/ollama-cloud/*`), OpenAI-compatible endpoints, or deterministic offline fallback.

## Visual Lineage Decision
- **Chosen:** **Lineage A — 2D Editorial Workbench + Expressive SVG Mascot (Orbi)**.
- **Skipped:** 3D WebGL (`Three.js`). Grammar timelines, IELTS Writing Task 1 charts, 4-skill radars, roadmaps, and Focused/Diffuse neural pathways are far crisper as accessible 2D orthographic SVGs. Skipping WebGL eliminates heavy runtime JS (`estimate — not measured`) and keeps mobile paint instant.

## Stack Comparison (3 Viable Options)
| Option | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| Static HTML without bundler | Zero build step | Poor module structure for SQLite WASM, 21-book JSON, and BYOK edge routes | Rejected |
| **Vite 6 + Vanilla ESM + `sql.js` WASM + Inline SVG** | Fast static build, zero UI framework runtime, real browser SQLite + IndexedDB, clean module boundaries | Manual DOM binding helpers | **Recommended** |
| Vite + React/Next.js SSR | Rich component ecosystem | Hydration overhead, unnecessary server dependency against `$0/mo` static goal | Runner-up |

Bias check: Even with equal React familiarity, pure ES modules (`src/model/*.js`) plus lightweight view renderers keep the architecture auditable, DOM-free for unit tests (`node --test`), and tiny over static CDNs.

## `$0/mo` Survival Stack & Graduation Triggers
- **Tier 0 (`$0/mo` Launch Stack):**
  - Static hosting: Cloudflare Pages / Vercel Hobby / GitHub Pages (`base: './'`).
  - Database: Browser `sql.js` WASM SQLite persisted to IndexedDB (graceful `localStorage` fallback), plus `.db` / `.md` export & import.
  - AI Inference: Learner-owned Ollama local (`127.0.0.1:11434`), allowlisted 5-path BYOK edge proxy (`/api/ollama-cloud/*`), or deterministic offline fallback.
  - Audio & Speech: Zero-cost browser Web Audio API (muted default), Web Speech TTS, and Web Speech Recognition with typed fallback.
- **Tier 1 Graduation Trigger:** Add Cloudflare D1 / R2 encrypted cross-device sync only after **>=500 weekly returning learners** request multi-device note sync beyond `.db` export/import.
- **Tier 2 Graduation Trigger:** Add managed server-side speech grading (Whisper/pronunciation API) and paid rate-limited AI gateway only after **>=5,000 monthly active learners** or paid institutional cohort demand justifies recurring GPU/API spend.

## Security & Pure-Core Boundaries
- Domain models (`src/model/ieltsModel.js`, `src/model/lhtlEngine.js`) contain **zero DOM imports** and run directly under `node --test`.
- Same-origin proxies (`api/ollama-cloud/[...path].ts`, `functions/api/ollama-cloud/[[path]].ts`) enforce a strict 5-path allowlist, forward only `Authorization`, `Content-Type`, and `Accept`, return `Cache-Control: no-store`, and hold zero server secrets.
- All untrusted AI/tool payloads and learner Markdown preview are escaped before DOM rendering; tool outputs are wrapped in `<untrusted source="...">...</untrusted>`.
