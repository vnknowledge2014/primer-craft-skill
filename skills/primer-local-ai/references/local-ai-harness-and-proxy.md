# Local AI Harness & Zero-Cost Edge Proxy Reference

Distilled directly from `nixus-survival` and `learn-rs`.

## 1. Allowlisted Same-Origin Proxy (`/api/ollama-cloud`)
- Upstream: `https://ollama.com`
- Allowed subpaths (**strict allowlist**, reject everything else with HTTP `403`):
  1. `/api/tags`
  2. `/api/chat`
  3. `/api/generate`
  4. `/v1/models`
  5. `/v1/chat/completions`
- Methods: `GET`, `POST`, `HEAD`, and `OPTIONS` (`204` with `Allow: GET, POST, OPTIONS`).
- Forward headers: **only** `Authorization` (learner BYOK) and `Content-Type` (plus `Accept`).
- Response header: always set `Cache-Control: no-store`.
- Detect proxy absence on static hosts (GitHub Pages): reject `Content-Type: text/html` / `application/xhtml+xml` on `/api/tags` and guide learner to Ollama Local + `:cloud` tag.

## 2. Harness Safety & Token-Trimming Contract
- `MAX_TOOL_ROUNDS = 5`
- History window: keep last `12` messages (`recentHistory = history.slice(-12)`).
- Untrusted tool names: `run_virtual_shell`, `search_knowledge`, `get_lesson_detail`, `get_learner_context`, `gap_local_exec`.
- Escape closing fence before wrapping:
  ```ts
  const escaped = rawBody.replace(/<\/\s*untrusted\b/gi, '&lt;/untrusted');
  return `<untrusted source="${safeSource}">\n${escaped}\n</untrusted>`;
  ```
- Token budget clamping: `clampTokenBudget(raw, 1200)` in `[120, 8000]`, estimating `Math.ceil(text.length / 4)`.

## 3. Native-to-Inline Tool Call Fallback
When a local Ollama model returns HTTP `400` while `tools.length > 0`, immediately retry without `tools` and parse `<tool_call>{"name":"...","arguments":{...}}</tool_call>` blocks out of streamed content. Buffer chunks once `<tool_call>` appears so raw XML never flashes in chat UI.

## 4. Opt-In Loopback Gateway (`GapClient`)
- Default URL: `http://127.0.0.1:8787`.
- Validate protocol: permit only `https://` OR `http://` targeting `127.0.0.1`, `localhost`, `[::1]`, `::1`.
- Non-generative System-1 route (`Query.gap.decide`): `timeoutMs: 800`, `outputTokens: 0`, silent fallback on network error.
