# Proposal — Cutline Lab (Concat Video Editing + Ollama `gemma4:31b-cloud`)

## Why
Video editing tools hide non-destructive timeline mechanics, audio-video cuts, safe frames, and programmatic automation behind cluttered UIs and cloud subscriptions. Cutline Lab teaches these concepts interactively using the real **Concat** (`jub0t/Concat`) mental model, MCP/JSON-RPC API, and local-first **`gemma4:31b-cloud`** AI direction at **$0/month**.

## What Changes
- Add a bilingual (**EN/VI**) 6-lesson interactive video editing workbench in `showcase/cutline-lab/`.
- Provide a pure zero-DOM timeline engine matching Concat's `version: 1` project JSON and JSON-RPC 2.0 command model.
- Add accessible 2D editorial SVGs for the Multi-Track Timeline, Live Composited Frame Monitor, Keyframe Easing Curve, and MCP + AI Director Architecture.
- Embed a 4-mode AI Director (Local Ollama `gemma4:31b-cloud`, BYOK Edge Proxy allowlist, OpenAI-compat gateway, and 100% offline deterministic fallback) with `<untrusted>` prompt firewall.
- Add SQLite WASM (`sql.js` + IndexedDB) persistence with 1-click `.db` export/import and a runtime `/grill-me` Video Brief wizard.
- Include an optional zero-dependency pure-`std` Rust local TCP bridge (`bridge/`) for forwarding authenticated JSON-RPC 2.0 lines to a running `/Applications/Concat.app` instance.

## Capabilities
- `timeline-editor-sim` (ADDED)
- `concat-ai-director` (ADDED)

## Non-Goals
- No browser-side FFmpeg/4K video transcoding binary uploads or paid cloud rendering servers.
- No hardcoded API keys or personal Concat RPC tokens anywhere in source or build artifacts.
- No fake XP bars, loot boxes, or account walls.
