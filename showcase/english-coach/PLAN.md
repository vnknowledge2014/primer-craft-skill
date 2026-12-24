# PLAN.md — primer-craft SOTA Injected Workflow (BMAD v7 × OpenSpec)

- **Prompt:** Xây dựng trang web học tiếng Anh local đơn giản từ 21 PDF English for Everyone, tích hợp AI gia sư Ollama local/cloud, cá nhân hóa lộ trình học
- **Intent:** `add_local_ai` | **Model Tier:** `frontier` | **Mode:** `agent`
- **Config:** lang=`bilingual`, platform=`web-pwa`, local_ai=`ollama-local-plus-offline`, effort=`arcade`

## Self-Critique Gate
- [ ] Zero paid backend required at launch ($0/mo static host + SQLite WASM + local AI / offline fallback)?
- [ ] Target platform is technically honest (no WKWebView on Apple TV tvOS)?
- [ ] Lesson 1 launches straight into an interactive stage or SVG (no marketing hero wall)?
- [ ] Each step stays inside token budget (max 1 skill/step in flash-strict, <=2 in frontier)?

## Execution Steps (Bounded RALPH Retry: max 3/gate)

1. **[local_ai]** Wire Ollama local + BYOK proxy + offline fallback — Load: `primer-local-ai` | Gate: `primer eval --skills-dir skills` | Budget: `~2200t` | Skip if: none
2. **[zero_cost]** Confirm $0 hosting + SQLite WASM persistence — Load: `primer-zero-cost` | Gate: `primer loop keep .` | Budget: `~1500t` | Skip if: none
