# PLAN.md — primer-craft v3.0 Injected Workflow

- **Prompt:** xây dựng ứng dụng học tiếng Anh từ novice tới master 4 kỹ năng nghe nói đọc viết chuẩn IELTS có notebook PARA Method hỗ trợ AI theo triết lý Learning How to Learn và hoạt họa Duolingo từ bộ sách English for Everyone dùng Ollama gemma4:31b-cloud
- **Intent:** `new_project` | **Model Tier:** `frontier` | **Mode:** `agent`
- **Config:** lang=`bilingual`, platform=`web-pwa`, local_ai=`ollama-local-plus-offline`, effort=`overdrive`

## Self-Critique Gate
- [ ] Zero paid backend required at launch ($0/mo static host + SQLite WASM + local AI / offline fallback)?
- [ ] Target platform is technically honest (no WKWebView on Apple TV tvOS)?
- [ ] Lesson 1 launches straight into an interactive stage or SVG (no marketing hero wall)?
- [ ] Each step stays inside token budget (max 1 skill/step in flash-strict, <=2 in frontier)?

## Execution Steps (Bounded RALPH Retry: max 3/gate)

1. **[architect]** Define lineage, Pure Core + ActionIntent, ADR-001 — Load: `primer-architect` | Gate: `primer loop init . --topic ... --effort ... --brief ...` | Budget: `~1800t` | Skip if: ADR already exists
2. **[zero_cost]** Lock $0/mo survival stack (static host, SQLite WASM, WASM chunks) — Load: `primer-zero-cost` | Gate: `primer loop brief .` | Budget: `~1600t` | Skip if: chat-lite single file
3. **[design_system]** Write DESIGN.md + apply visual craft tokens — Load: `primer-design-md`, `primer-taste` | Gate: `primer check-design DESIGN.md` | Budget: `~2400t` | Skip if: DESIGN.md verified
4. **[diagrams]** Build instant 2D accessible SVG Lesson 1 — Load: `primer-diagrams` | Gate: `primer verify-svg dist/index.html` | Budget: `~1700t` | Skip if: none
5. **[play]** Build 4-step teaching curve, Undo, 3-tier Hints, Juice, WebAudio — Load: `primer-play` | Gate: `primer loop brief .` | Budget: `~1800t` | Skip if: none
6. **[local_ai]** Embed local-first Ollama tutor + <untrusted> firewall + offline fallback — Load: `primer-local-ai` | Gate: `primer eval --skills-dir skills` | Budget: `~2200t` | Skip if: local_ai == none
7. **[copy_ste]** Write STE100 EN/VI copy & compile print book if needed — Load: `primer-copy-ste` | Gate: `primer lint-ste src/content/lessons.json` | Budget: `~1700t` | Skip if: none
8. **[verify]** Run Rust gates, median Lighthouse, playtest, and $0 ship — Load: `primer-verify` | Gate: `primer audit http://127.0.0.1:4173 3` | Budget: `~1600t` | Skip if: chat-lite offline file
