# PLAN.md — primer-craft SOTA Injected Workflow (BMAD v7 × OpenSpec)

- **Prompt:** tạo ứng dụng web học tập tương tác trực quan về dựng video bằng Concat app kết nối MCP và gia sư AI gemma4:31b-cloud trên Ollama local/cloud song ngữ
- **Intent:** `new_project` | **Model Tier:** `frontier` | **Mode:** `agent`
- **Config:** lang=`bilingual`, platform=`web-pwa`, local_ai=`ollama-local-plus-offline`, effort=`arcade`

## Self-Critique Gate
- [ ] Zero paid backend required at launch ($0/mo static host + SQLite WASM + local AI / offline fallback)?
- [ ] Target platform is technically honest (no WKWebView on Apple TV tvOS)?
- [ ] Lesson 1 launches straight into an interactive stage or SVG (no marketing hero wall)?
- [ ] Each step stays inside token budget (max 1 skill/step in flash-strict, <=2 in frontier)?

## Execution Steps (Bounded RALPH Retry: max 3/gate)

1. **[spec_analyze]** Auto-scaffold OpenSpec proposal, delta specs, design & tasks — Load: `primer-spec` | Gate: `primer spec validate . --change tao-ung-dung-web-hoc-tap-tuong-tac-truc-quan-ve --strict` | Budget: `~1600t` | Skip if: fast-lane skip_specs
2. **[architect]** Define lineage, Pure Core + ActionIntent, ADR-001 — Load: `primer-architect` | Gate: `primer loop init . --topic ... --effort ... --brief ...` | Budget: `~1800t` | Skip if: ADR already exists
3. **[zero_cost]** Lock $0/mo survival stack (static host, SQLite WASM, WASM chunks) — Load: `primer-zero-cost` | Gate: `primer loop brief .` | Budget: `~1600t` | Skip if: chat-lite single file
4. **[design_system]** Write DESIGN.md + apply visual craft tokens — Load: `primer-design-md`, `primer-taste` | Gate: `primer check-design DESIGN.md` | Budget: `~2400t` | Skip if: DESIGN.md verified
5. **[diagrams]** Build instant 2D accessible SVG Lesson 1 — Load: `primer-diagrams` | Gate: `primer verify-svg dist/index.html` | Budget: `~1700t` | Skip if: none
6. **[play]** Build 4-step teaching curve, Undo, 3-tier Hints, Juice, WebAudio — Load: `primer-play` | Gate: `primer loop brief .` | Budget: `~1800t` | Skip if: none
7. **[local_ai]** Embed local-first Ollama tutor + <untrusted> firewall + offline fallback — Load: `primer-local-ai` | Gate: `primer eval --skills-dir skills` | Budget: `~2200t` | Skip if: local_ai == none
8. **[copy_ste]** Write STE100 EN/VI copy & compile print book if needed — Load: `primer-copy-ste` | Gate: `primer lint-ste src/content/lessons.json` | Budget: `~1700t` | Skip if: none
9. **[verify]** Run Rust gates, TEA verify, archive specs, Lighthouse & $0 ship — Load: `primer-verify` | Gate: `primer spec verify . --change tao-ung-dung-web-hoc-tap-tuong-tac-truc-quan-ve --record-deferred && primer spec archive . --change tao-ung-dung-web-hoc-tap-tuong-tac-truc-quan-ve` | Budget: `~1600t` | Skip if: chat-lite offline file
