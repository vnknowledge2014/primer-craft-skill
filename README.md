# Primer Craft v3.0 — SOTA Visual Learning Primer Suite

> **English** | [Tiếng Việt](README.vi.md)

**One command (`/primer <idea>`), 100% pure-`std` Rust CLI (`primer`, 11 subcommands), 13 Grade-A skills (distilling OpenSpec × all 17 `bmad-code-org` repos), `$0/month` survival stack, local-first AI tutors, and cross-platform delivery.**

Primer Craft v3.0 turns any book, PDF, technical concept, or idea into an interactive, playful learning app (*"học mà chơi, chơi mà học"*) that goes beyond static explainers and [dilum.dev/primers](https://dilum.dev/primers)—without asking non-technical creators to memorize sub-skills or pay for cloud servers before traction.

---

## Why v3.0 (Single Unified SOTA)

- **Zero Non-Rust Scripts**: All legacy Python/Bash/Node skill scripts are gone. One compiled **Rust 2024 (`#![forbid(unsafe_code)]`, 0 external crates)** binary `primer` powers routing, gap detection, linting, SVG checks, Lighthouse median audits, book compilation, chat-pack builds, evals, and multi-host installation.
- **Single-Command `/primer` + Smart `/grill-me`**: Non-technical users only invoke `/primer <idea>`. `primer plan` scans the workspace first, skips interviews when context is clear, and asks **1 decision-splitting question per turn** (max 3–4, recommended default first) only when architecture-changing gaps exist.
- **BMAD v7 × OpenSpec Auto-Analysis (Invisible to Users)**: Behind `/primer <prompt>`, `primer spec` auto-detects `brownfield` vs `greenfield`, routes **Fast-Lane** (`skip_specs: true`) vs **Full-Depth** (`proposal`, delta `specs/`, `design`, `tasks`), tags TEA `P0–P3` risk tiers, runs 3-dimension verification (`PASS | CONCERNS | WAIVED | FAIL`), logs warnings to `.primer/deferred.jsonl`, and merges deltas into living specs on archive.
- **BMAD-Inspired Discipline (No Bloat)**: Signal-based routing, `.primer/rules.md` customization without forking, **Flash-Strict** (1 skill/step max) vs **Frontier** (up to 2 skills/step) execution rails, and bounded **RALPH retry (`max 3` → `halt`)** via `primer loop retry`.
- **Local-First AI Tutor (`$0` Creator API Cost)**: Distilled from `learn-rs` and `nixus-survival`—Ollama Local (`:cloud` tags on static hosts), allowlisted 5-path BYOK `/api/ollama-cloud` edge proxy, mandatory 100% offline fallback, `<untrusted>` prompt-injection firewall, L0/L1/L2 SQLite disclosure, and runtime `/grill-me` AG-UI roadmap interviews.
- **`$0/month` Survival Stack**: Tier 0 static hosting (Cloudflare Pages / GitHub Pages / Vercel Hobby), client-side SQLite WASM (`sql.js` + IndexedDB + `.db` export/import), chunked `<= 16 MiB` WASM sandboxes cached via Cache API, zero-egress SVG/procedural 3D/WebAudio, and explicit graduation triggers before spending `$1`.
- **One Pure Core → Five Shells**: Web/PWA (`$0` default), Chat-Lite single-file HTML (`packs/primer-chat-pack.md`, `< 2,500` tokens), Desktop (**Tauri v2** Rust ~5 MB, no Ollama CORS), Mobile (PWA-first → Capacitor/Tauri v2), and Smart TV **10-foot UI** (D-pad spatial nav for Android TV / LG webOS / Samsung Tizen; honest **Flutter** branch for Apple TV `tvOS`).

---

## Install (1 Command)

```bash
# 1. Build & install the 100% pure-std Rust CLI
cargo install --path crates/primer-cli

# 2. Install all 13 skills into Omni (~/.config/_skills_/) and/or other hosts
primer install --skills-dir skills --targets omni
# Or project-local for Claude Code / Codex / Cursor / Copilot / Qwen / .agents:
primer install --skills-dir skills --targets agents,claude,codex,cursor,copilot,qwen --project-dir /path/to/app
```

**No IDE / Chat-only user?** Paste [`packs/primer-chat-pack.md`](packs/primer-chat-pack.md) (`< 2,500 tokens`) into ChatGPT Custom GPT, Claude Projects, or Gemini Gems and type `/primer <your idea>`.

---

## 11 Rust CLI Subcommands (`primer`)

| Command | Purpose |
|---|---|
| `primer plan` | Deterministic router, workspace scanner, `/grill-me` gap detector, `PLAN.md` + `.primer/workflow.json` injector (bilingual VI fix + Fast-Lane/Full-Depth) |
| `primer spec` | Silent OpenSpec × BMAD v7 engine: `init`, `analyze --scaffold`, `validate --strict`, `verify --record-deferred` (`PASS/CONCERNS/WAIVED/FAIL`), `archive`, `status` |
| `primer loop` | Persistent journal (`.primer/journal.json` rolling window) + **RALPH bounded retry** (`max 3` → `halt`) |
| `primer check-design` | Validates 9-section `DESIGN.md` (`<= 2,400 chars` target, WCAG AA `>= 4.5:1`) |
| `primer lint-ste` | ASD-STE100 linter (`<= 20w` proc, `<= 25w` desc, 46 banned slop words, contextual `unlock` exception) |
| `primer verify-svg` | Accessible SVG contract, orthogonal connector check, node overlap, label-mask clip, nested CSS WCAG contrast (`--paper`/`--canvas`/`--bg`) |
| `primer audit` | Headless Chrome Lighthouse N-run median aggregator in pure Rust (zero Bash/`jq`/Node helper) |
| `primer book` | Compiles bilingual JSON (`en`/`vi`) into `BOOK.<lang>.md` + print-ready `book-<lang>.html` |
| `primer pack-chat` | Compiles `< 2,500t` Chat-Ready Pack (`packs/primer-chat-pack.md`) |
| `primer eval` | Audits all 13 skills (**0 non-Rust scripts**, **0 broken file refs**), **33 routing tests**, and **11 planted-defect mutation probes** |
| `primer install` | Syncs `skills/primer-*` cleanly to `omni`, `agents`, `claude`, `codex`, `cursor`, `copilot`, `qwen` |

---

## The 13 SOTA Skills

| Skill | Role |
|---|---|
| `primer-craft` | Unified `/primer` Chief-of-Staff front door (BMAD v7 × OpenSpec + `/grill-me` + Flash/Frontier) |
| `primer-spec` | Automated OpenSpec delta specs, brownfield collision checks, TEA `P0–P3` verify, deferred ledger, archive |
| `primer-architect` | Lineage (`2D`/`3D`/`Hybrid`), Pure Core + `ActionIntent`, stack trade-offs, ADR-001 |
| `primer-zero-cost` | `$0/mo` survival stack, SQLite WASM + IndexedDB, `<= 16 MiB` WASM chunks, graduation triggers |
| `primer-local-ai` | Local Ollama + 5-path BYOK proxy + offline fallback + `<untrusted>` firewall + runtime `/grill-me` |
| `primer-platforms` | Web/PWA, Chat-Lite, Tauri v2 Desktop, Mobile, Smart TV 10-ft (Flutter branch for `tvOS`) |
| `primer-design-md` | Compact 9-section `DESIGN.md` (`<= 2,400 chars` / `~600 tokens`) |
| `primer-taste` | Archival Paper & Dark Blueprint tokens, typography hierarchy, mobile (`>=48px`) & TV (`>=24px`) rules |
| `primer-diagrams` | Editorial & isometric 2D accessible SVGs on a 4px grid with 6 connector rules |
| `primer-sim-3d` | Lazy procedural Three.js cutaways, ink outlines, exploded view, low-power/TV 2D fallback |
| `primer-play` | Nintendo 4-step teaching curve, `ActionIntent`, Undo, 3-tier Hints, Juice, adaptive WebAudio |
| `primer-copy-ste` | 80% ASD-STE100 bilingual EN/VI micro-copy, slop banlist, print book compilation |
| `primer-verify` | Static Rust gates, Lighthouse median-of-3, `before -> input -> after` browser playtest, RALPH signoff |

---

## Showcases Built With `primer-craft`

- **[`showcase/horology-lab/`](showcase/horology-lab/)** — Mechanical 4 Hz watch primer (Lineage C Hybrid: 2D energy chain + lazy 3D cutaway + Witschi-style Timegrapher + 4 Bench Cases, Undo, 3-tier Hints, Juice, adaptive WebAudio).
- **[`showcase/typerail-lab/`](showcase/typerail-lab/)** — Bilingual EN/VI PureScript + FP + Functional DDD **19-chapter interactive Book & Lab** (76 static-first SVGs, 25 glossary terms, 3 Boss Arenas, Lighthouse `100/100/100/100`).
- **[`showcase/fluent-orbit/`](showcase/fluent-orbit/)** — Novice→IELTS Master 4-Skill English workbench grounded in **21 *English for Everyone* books** (`5,136` pages, `1,390` TOC units): Listening/Speaking/Reading/Writing labs, PARA Method AI Markdown notebook (`sql.js` WASM + IndexedDB), *Learning How to Learn* cockpit (Focused/Diffuse, SM-2, Chunking, Interleaving), Orbi mascot, live local Ollama `gemma4:31b-cloud` + offline fallback, Lighthouse `95/100/100/100/75`, and [`SKILL_EVALUATION_REPORT.md`](showcase/fluent-orbit/SKILL_EVALUATION_REPORT.md).
- **[`showcase/cutline-lab/`](showcase/cutline-lab/)** — **v2.0 Standalone Clean-Room Web NLE (MIT, 0 desktop apps)** built with `primer-craft v3.1.0`: real media import + OPFS vault, lazy **WebGL2 shader compositor** (5 LUTs, 5 transitions, chroma key), **WebAudio** voice isolation/ducking, **hardware WebCodecs H.264 MP4 export** (`mp4-muxer`, verified `930 KB · avc1.42001f`) with `MediaRecorder` WebM fallback, strictly lazy local **Whisper STT & ONNX WebGPU cutout**, and direct **`gemma4:31b-cloud` Vision (`preview_frame`) + 16-tool editing** (`1362 ms`, 1-Undo batches). Verified `7/7` unit tests, `0` console errors, `390×844` mobile `overflow: false`, Lighthouse **`A11y 100 / BP 100 / SEO 100 / Agentic 75 / LCP 0.8 s / CLS 0.051`** (`Perf 91` on Pass 2; Pass 3 idle `73` under host CPU cache-timeout warning), OpenSpec brownfield `REMOVED` (`bridge/`) + `ADDED` living specs archived cleanly, and [`SKILL_EVALUATION_REPORT.md`](showcase/cutline-lab/SKILL_EVALUATION_REPORT.md).

---

## Verify Everything

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
primer eval --skills-dir skills
primer check-design showcase/horology-lab/DESIGN.md
primer check-design showcase/typerail-lab/DESIGN.md
primer lint-ste showcase/typerail-lab/src/content/lessons.json
primer check-design showcase/fluent-orbit/DESIGN.md
primer lint-ste showcase/fluent-orbit/src/content/lessons.json
primer check-design showcase/cutline-lab/DESIGN.md
primer lint-ste showcase/cutline-lab/src/content/lessons.json
primer verify-svg showcase/horology-lab/dist/index.html
primer verify-svg showcase/typerail-lab/dist/index.html
primer verify-svg showcase/fluent-orbit/src/styles/tokens.css
primer verify-svg showcase/cutline-lab/src/styles/tokens.css
```

## License

MIT — see [LICENSE](LICENSE).
