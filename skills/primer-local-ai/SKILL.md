---
name: primer-local-ai
description: Embed a zero-API-cost, local-first AI Tutor inside interactive learning apps using proven patterns from learn-rs and nixus-survival. Supports Local Ollama (with CORS hints and :cloud tags), allowlisted BYOK same-origin edge proxy, OpenAI-compat gateways, mandatory 100% offline fallback, <untrusted> prompt-injection firewall, L0/L1/L2 SQLite progressive disclosure, and runtime /grill-me AG-UI interview roadmaps.
---

# Primer Local AI — Zero-Cost Embedded AI Tutor

Give learners a personal tutor inside the browser while keeping creator API bills at **$0/month**. Distilled from production patterns in `learn-rs` and `nixus-survival`.

## Prerequisites

- Read `references/local-ai-harness-and-proxy.md` and `references/embedded-micro-skills.md`.
- Client-side SQLite WASM (`sql.js` + IndexedDB) or JSON curriculum index from `primer-zero-cost`.
- Optional: local Ollama (`http://127.0.0.1:11434`) for live inference testing.

## Usage

### Step 1: Wire the 4-Mode Zero-API Provider Matrix

Never put a creator-paid API key in client bundles or proxy env vars by default:
1. **Ollama Local** (`http://127.0.0.1:11434`): Works on static GitHub Pages, incl. `:cloud` models. Show OS `OLLAMA_ORIGINS="*"` hints on failure.
2. **BYOK Edge Proxy** (`/api/ollama-cloud`): Vercel/Cloudflare Functions; allowlist **5 paths only** (`/api/tags`, `/api/chat`, `/api/generate`, `/v1/models`, `/v1/chat/completions`), forward learner `Authorization`, `Cache-Control: no-store`.
3. **OpenAI-Compat**: LM Studio, `llama.cpp`, vLLM, or OpenRouter free tier.
4. **100% Offline Fallback**: Lessons, 3-tier Hints, SQLite search, and WASM sandboxes MUST work with AI off.

### Step 2: Implement the Safe In-Browser Agent Harness

- Cap tool loops at `MAX_TOOL_ROUNDS = 5`.
- On HTTP `400` (local models lacking native tool calling), retry with inline `<tool_call>{"name":"...","arguments":{...}}</tool_call>` parsing.
- Enforce progressive disclosure over curriculum data:
  - `get_sitemap{overview:true}` (L0 ~500t)
  - `search_knowledge{query, budget_tokens}` (L1 SQLite search)
  - `get_lesson_detail{lesson_id, budget_tokens}` (L2 lesson steps)
- Wrap untrusted tool payloads (shell output, search hits, profile text) in `<untrusted source="...">...</untrusted>` with closing-tag escaping and `trimToTokenBudget()`.

### Step 3: Embed 6 Micro-Skills + Socratic Guardrail

Load compact summaries on demand (`references/embedded-micro-skills.md`):
- `site-curriculum`: verify IDs via `get_sitemap`/`search_knowledge`; never fabricate.
- `ste100-clarity`: 80% ASD-STE100 (`<=20w` proc, `<=25w` desc, 1 analogy, 0 filler).
- `socratic-tutor`: Khanmigo 3-turn rule—never blurt answers on turn 1; ask 1 guiding question, then micro-analogy, then co-solve + prerequisite detour.
- `grill-me`: AG-UI `interrupt` (`ask_learner_question`, 1 Q/turn) saving SQLite roadmap.
- `diagram-design`: `render_diagram` SVG (`<=9` nodes, `<=12` edges, `<=2` focal).
- `tech-me`: explicit options, trade-offs, and revisit triggers.

### Step 4: Optional Loopback System-1 Router (`GapClient`)

For power users running a local gateway (`http://127.0.0.1:8787`), validate loopback-or-HTTPS only, call non-generative `decide()` with `800ms` timeout (`0` output tokens), and fall back silently when offline.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| CORS error to `127.0.0.1:11434` | `OLLAMA_ORIGINS` unset | Display OS-specific hint (`OLLAMA_ORIGINS="*" ollama serve`) or Tauri v2 shell |
| HTTP 405/HTML from `/api/ollama-cloud` | Static host lacks edge proxy | Switch UI to Ollama Local + `:cloud` model or detect `text/html` content-type |
| Local model HTTP 400 on `tools` | Model lacks native tool calling | Auto-retry with `tools: undefined` and parse `<tool_call>` tags |
| Prompt breakout from shell output | Unescaped `</untrusted>` | Escape `/<\/\s*untrusted\b/gi` before wrapping |

## Anti-Patterns

- Do NOT embed creator API keys or pay-per-token SaaS billing into a free primer app.
- Do NOT allow direct browser calls to `https://ollama.com` without a same-origin proxy.
- Do NOT let an AI tutor gate core lessons; offline mode must remain 100% playable.
- Do NOT skip `trimToTokenBudget()` on tool returns sent to 4k–8k local models.
- Do NOT send unvalidated non-loopback `http://` bearer tokens to a local gateway.

## Examples

### Basic Example

A static GitHub Pages primer connects to `http://127.0.0.1:11434` (`qwen2.5:7b`), injects `ste100-clarity`, caps tool rounds at `5`, and drops cleanly to pre-authored 3-tier Hints when Ollama is stopped.

### Advanced Example

Mirror **nixus-survival** + **learn-rs**: deploy static Vite bundle + Cloudflare Pages Function `/api/ollama-cloud/[[path]].ts` (5 allowlisted paths, BYOK, `no-store`), `sql.js` + IndexedDB knowledge index, `<untrusted>` firewall, and runtime `/grill-me` `ask_learner_question` cards that persist personalized learning roadmaps right inside the browser.
