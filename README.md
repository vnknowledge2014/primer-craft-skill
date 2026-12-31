# Primer Craft v3.1.0 — SOTA Visual Learning Primer Suite

> **English** | [Tiếng Việt](README.vi.md) | [Live Website, Launch Film & Demos](https://vnknowledge2014.github.io/omni-primer-craft-skill/) | [Releases](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases)

[![CI](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/ci.yml)
[![Pages](https://github.com/vnknowledge2014/omni-primer-craft-skill/actions/workflows/pages.yml/badge.svg)](https://vnknowledge2014.github.io/omni-primer-craft-skill/)
[![Release](https://img.shields.io/github/v/release/vnknowledge2014/omni-primer-craft-skill)](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**One command (`/primer <idea>`), 100% pure-`std` Rust CLI (`primer`, 11 subcommands), 13 Grade-A skills (distilling OpenSpec × all 17 `bmad-code-org` repos), `$0/month` survival stack, local-first AI tutors, and cross-platform delivery.**

Primer Craft v3.1.0 turns any book, PDF, technical concept, or idea into an interactive, playful learning app (*"học mà chơi, chơi mà học"*) that goes beyond static explainers and [dilum.dev/primers](https://dilum.dev/primers)—without asking non-technical creators to memorize sub-skills or pay for cloud servers before traction.

---

## Why v3.1 (Single Unified SOTA)

- **Zero Non-Rust Scripts**: All legacy Python/Bash/Node skill scripts are gone. One compiled **Rust 2024 (`#![forbid(unsafe_code)]`, 0 external crates)** binary `primer` powers routing, gap detection, linting, SVG checks, Lighthouse median audits, book compilation, chat-pack builds, evals, and multi-host installation.
- **Single-Command `/primer` + Smart `/grill-me`**: Non-technical users only invoke `/primer <idea>`. `primer plan` scans the workspace first, skips interviews when context is clear, and asks **1 decision-splitting question per turn** (max 3–4, recommended default first) only when architecture-changing gaps exist.
- **BMAD v7 × OpenSpec Auto-Analysis (Invisible to Users)**: Behind `/primer <prompt>`, `primer spec` auto-detects `brownfield` vs `greenfield`, routes **Fast-Lane** (`skip_specs: true`) vs **Full-Depth** (`proposal`, delta `specs/`, `design`, `tasks`), tags TEA `P0–P3` risk tiers, runs 3-dimension verification (`PASS | CONCERNS | WAIVED | FAIL`), logs warnings to `.primer/deferred.jsonl`, and merges deltas into living specs on archive.
- **BMAD-Inspired Discipline (No Bloat)**: Signal-based routing, `.primer/rules.md` customization without forking, **Flash-Strict** (1 skill/step max) vs **Frontier** (up to 2 skills/step) execution rails, and bounded **RALPH retry (`max 3` → `halt`)** via `primer loop retry`.
- **Khan Academy Mastery Pedagogy**: 5-beat atomic arc (`Intuition -> Worked -> Faded -> Guided -> Interleaved Mastery`), `Attempted -> Familiar -> Proficient -> Mastered`, prerequisite DAG + "Patch the Gap" detours, Khanmigo 3-turn Socratic AI guardrail (never blurt answers on turn 1), and warm growth-mindset feedback.
- **Friendly Treehouse Campus UI (`teamtreehouse.com` Inspired)**: Optional welcoming theme (`Quicksand` + `Work Sans`, Leaf Green `#157a3d`/`#34d399` WCAG AA `>= 5.15:1`, topic-coded Track cap cards with stage progress dots, and tactile `2px` bottom-lip buttons) alongside Archival Paper & Dark Blueprint.
- **Local-First AI Tutor (`$0` Creator API Cost)**: Distilled from `learn-rs` and `nixus-survival`—Ollama Local (`:cloud` tags on static hosts), allowlisted 5-path BYOK `/api/ollama-cloud` edge proxy, mandatory 100% offline fallback, `<untrusted>` prompt-injection firewall, L0/L1/L2 SQLite disclosure, and runtime `/grill-me` AG-UI roadmap interviews.
- **`$0/month` Survival Stack**: Tier 0 static hosting (Cloudflare Pages / GitHub Pages / Vercel Hobby), client-side SQLite WASM (`sql.js` + IndexedDB + `.db` export/import), chunked `<= 16 MiB` WASM sandboxes cached via Cache API, zero-egress SVG/procedural 3D/WebAudio, and explicit graduation triggers before spending `$1`.
- **One Pure Core → Five Shells**: Web/PWA (`$0` default), Chat-Lite single-file HTML (`packs/primer-chat-pack.md`, `< 2,500` tokens), Desktop (**Tauri v2** Rust ~5 MB, no Ollama CORS), Mobile (PWA-first → Capacitor/Tauri v2), and Smart TV **10-foot UI** (D-pad spatial nav for Android TV / LG webOS / Samsung Tizen; honest **Flutter** branch for Apple TV `tvOS`).
- **Opt-In Tier L/XL Stack (`Rust WASM` + `Effect-TS`)**: Keep ~80% of primers light on Tier S/M (`HTML/SVG` or `Vite + TS`). For CPU-bound sims/compilers or shared Web + Tauri v2 cores, opt into **Rust Pure Core -> `.wasm` Worker**; on Frontier models with heavy async I/O (4-mode AI failover, Workers, chunked WASM, SQLite `Schema`), optionally add **Effect-TS** (`effect` v3 stable). `primer plan` warns automatically on `--model-tier flash` and `chat-lite`.

---

## Install (1 Command)

**Option A — Prebuilt Binary (No Rust Required):** Download `primer` for Linux (`x86_64`), macOS (`aarch64` / `x86_64`), or Windows (`x86_64`) from [GitHub Releases](https://github.com/vnknowledge2014/omni-primer-craft-skill/releases/latest), verify with `SHA256SUMS.txt`, and place it on your `PATH`.

**Option B — Build From Source:**

```bash
# 1. Clone and install the 100% pure-std Rust CLI
git clone https://github.com/vnknowledge2014/omni-primer-craft-skill.git && cd omni-primer-craft-skill
cargo install --path crates/primer-cli --force

# 2. Install globally across Omni + Claude Code + Cursor + Codex + Qwen + .agents
primer install --skills-dir skills --targets omni,claude,cursor,codex,qwen,agents
# Or project-local across all 6 host targets (incl. Copilot .github/prompts/primer.prompt.md):
primer install --skills-dir skills --targets hosts --project-dir /path/to/app
```

`/primer` is the single visible slash command across hosts; the 12 specialist skills (`user-invocable: false`) load automatically behind the scenes.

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
| `primer verify-svg` | Accessible SVG contract, orthogonal connectors, overlap, nested CSS WCAG contrast, and **Zero-Emoji UI Chrome** check across `.html`/`.css`/`.js`/`.ts` |
| `primer audit` | Headless Chrome Lighthouse N-run median aggregator in pure Rust (zero Bash/`jq`/Node helper) |
| `primer book` | Compiles bilingual JSON (`en`/`vi`) into `BOOK.<lang>.md` + print-ready `book-<lang>.html` |
| `primer pack-chat` | Compiles `< 2,500t` Chat-Ready Pack (`packs/primer-chat-pack.md`) |
| `primer eval` | Audits all 13 skills (**0 non-Rust scripts**, **0 broken file refs**), **36 routing tests**, and **12 planted-defect mutation probes** (incl. UI emoji ban) |
| `primer install` | Syncs `/primer` + 12 hidden specialists (`user-invocable: false`), cleans legacy `primer-craft/`, and writes native `/primer` wrappers for `cursor`, `codex`, `copilot`, `qwen` (`hosts`/`all`) |

---

## The 13 SOTA Skills

| Skill | Role |
|---|---|
| `primer` (`skills/primer/`) | Unified `/primer` Chief-of-Staff front door (BMAD v7 × OpenSpec + `/grill-me` + Flash/Frontier) |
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

- **[`site/`](site/) & [`video/`](video/)** — GitHub Pages product site (`GSAP 3.15 + ScrollTrigger + Lenis 1.3.26 + Taste Skill Stage.js`) featuring a 28s Apple-style **Launch Film** (`video/launch-film/`) and a 36s 4-chapter **Feature Demo** (`video/feature-demo/`) authored in HTML/CSS/GSAP and rendered deterministically with [**HyperFrames**](https://github.com/heygen-com/hyperframes).
- **[`showcase/horology-lab/`](showcase/horology-lab/)** — Mechanical 4 Hz watch primer (Lineage C Hybrid: 2D energy chain + lazy 3D cutaway + Witschi-style Timegrapher + 4 Bench Cases, Undo, 3-tier Hints, Juice, adaptive WebAudio).
- **[`showcase/typerail-lab/`](showcase/typerail-lab/)** — Bilingual EN/VI PureScript + FP + Functional DDD **19-chapter interactive Book & Lab** (76 static-first SVGs, 25 glossary terms, 3 Boss Arenas, Lighthouse `100/100/100/100`).
- **[`showcase/fluent-orbit/`](showcase/fluent-orbit/)** — Novice→IELTS Master 4-Skill English workbench grounded in **21 *English for Everyone* books** (`5,136` pages, `1,390` TOC units): Listening/Speaking/Reading/Writing labs, PARA Method AI Markdown notebook (`sql.js` WASM + IndexedDB), *Learning How to Learn* cockpit (Focused/Diffuse, SM-2, Chunking, Interleaving), Orbi mascot, live local Ollama `gemma4:31b-cloud` + offline fallback, Lighthouse `95/100/100/100/75`, and [`SKILL_EVALUATION_REPORT.md`](showcase/fluent-orbit/SKILL_EVALUATION_REPORT.md).
- **[`showcase/english-coach/`](showcase/english-coach/)** — Local-first personal English tutor powered by Python stdlib + PyMuPDF + SQLite FTS5 over the **21 *English for Everyone* PDFs** kept in `~/Documents/study-english/Books` (`1,387` units, `5,136` OCR pages): **1:1 Interactive Lesson Studio** with **4-page chunked multi-page compilation + auto-bisection on truncation** (`num_ctx=24576`, `max_tokens=8192`, backoff retry), **full/partial precompile options** (`all`, `roadmap`, `track`, `level`, `book`, `units`) across API, UI (`#/roadmap`, `#/book`, `#/settings` with ETA & `by_book`/`by_track` telemetry), and resumable `tools/precompile.py`, **5 animated Concept Labs + 6 directly solvable exercise types** + secondary PDF reference tab, **AI `/grill-me` interview + multi-skill adaptive placement**, **APFS local DK audio importer & complete 18/18-book audio mapping** (`49,102` tracks, NFKD & phrase matching, UK/US filter, Range `206`, A–B shadowing), Friendly Treehouse Campus UI (**0 OS emojis**), **ARD v0.9**, **`39/39` unit tests**, and `qa_site.py` **`100.0/100`** (`F1`–`F13`, `63/63`).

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
primer verify-svg showcase/horology-lab/dist/index.html
primer verify-svg showcase/typerail-lab/dist/index.html
primer verify-svg showcase/fluent-orbit/src/styles/tokens.css
primer check-design showcase/english-coach/DESIGN.md
primer verify-svg showcase/english-coach/web/index.html showcase/english-coach/web/styles-*.css showcase/english-coach/web/js/*.js
```

## License

MIT — see [LICENSE](LICENSE).
