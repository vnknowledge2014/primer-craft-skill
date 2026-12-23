# Cutline Lab — `primer-craft v3.1.0` (OpenSpec × BMAD v7) Dogfooding Report

## 1. Run Overview
- **Prompt**: *"tạo ứng dụng web học tập tương tác trực quan về dựng video bằng Concat app kết nối MCP và gia sư AI gemma4:31b-cloud trên Ollama local/cloud song ngữ"*
- **Pipeline**: Single-command `/primer` v3.1.0 (`new_project`, `greenfield`, `full-depth`, TEA risk tier `P1`, `bilingual`, `web-pwa`, `ollama-local-plus-offline`).
- **OpenSpec Lifecycle**: Auto-scaffolded `timeline-editor-sim` + `concat-ai-director` (**8 requirements, 8 scenarios**), passed `primer spec validate --strict` (`0` errors, `0` warnings), verified TEA `PASS`, and archived cleanly into `.primer/specs/` + `.primer/changes/archive/`.
- **Real Target Grounding**: Aligned directly with `jub0t/Concat` (`v0.2.14` GitHub docs + local `/Applications/Concat.app v0.2.7` config) — real `version: 1` project JSON schema, MCP/JSON-RPC 2.0 command names (`clips_split`, `clip_trim`, `clips_move`, `keyframe_set`, `captions_add`, `edit_apply`, `edit_undo`), and official keyboard shortcuts (`Space`, `←/→`, `B`, `Q`, `W`, `N`, `⌘Z`).

## 2. Dogfooding Bug Caught & Fixed in `primer-cli`
- **Issue**: Vietnamese prompts beginning with `"tạo ứng dụng ... Ollama ..."` matched `add_local_ai` instead of `new_project` in `crates/primer-cli/src/cmd/plan.rs`.
- **Fix**: Added `"tạo ứng dụng"`, `"xây dựng ứng dụng"`, `"xây dựng web"`, `"ứng dụng mới"`, `"build an app"`, `"create an app"` to the exclusion lists for `add_local_ai` and `port_platform`, and added **RouteCase #32** in `crates/primer-cli/src/cmd/eval.rs`.
- **Result**: `primer eval --skills-dir skills` passes **`32/32` routing cases**, **`11/11` mutation probes**, **`13/13` skills**, `0` non-Rust scripts, `0` broken references.

## 3. Static, Core & Build Gates
| Gate | Measured Result |
|---|---|
| `primer check-design DESIGN.md` | **PASS** (`2,231` chars / `558` tokens, `9/9` sections, `2/2` palettes, `0/0` errors/warnings, light accent `#9e2f14` >= `5.69:1` on `accent-soft`) |
| `primer lint-ste src/content/lessons.json` | **PASS** (`119` English strings checked, `0` errors, `0` warnings) |
| `primer verify-svg` (4 dynamic SVGs + `tokens.css`) | **PASS** (`svgs_checked: 4`, `css_blocks_checked: 2`, `0` errors, `0` warnings) |
| `primer spec validate --strict` | **PASS** (`2` specs, `8` reqs, `8` scenarios, `0` errors, `0` warnings) |
| `primer book` | **PASS** (`6` bilingual chapters: `BOOK.en.md`, `BOOK.vi.md`, `book-en.html`, `book-vi.html`) |
| `node --test tests/core.test.mjs` | **5/5 PASS** (Split/Undo, Cases 1–4 + hint star math, Concat v1 JSON, `<untrusted>` escape & token trim) |
| `bridge/` pure-`std` Rust 2024 (`0` crates) | **PASS** (`cargo fmt --check`, `clippy -D warnings`, `2/2` unit tests) |
| `vite build` | `index.html 5.89 kB`, CSS `9.95 kB`, JS `89.47 kB` (`29.56 kB` gzip), `sql-wasm 688.28 kB` (lazy on gesture / 5.5s idle) |

## 4. Google Lighthouse Mobile Optimization (RALPH Bounded Loop)
| Pass | Strategy | Perf | A11y | BP | SEO | Agentic | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Pass 1** | Initial build | 69 | 96 | 100 | 91 | 51 | `1.3 s` | `0.828` | `315 ms` |
| **Pass 2** | `direct_fix`: locked layout heights, `#9e2f14` accent, `robots.txt`, fixed header `aria-label`s, idle `sql.js` | 89 | 100 | 100 | 100 | 75 | `1.4 s` | `0.048` | `419 ms` |
| **Pass 3** | `alternative_approach`: lazy `sql.js` on first gesture / `5.5 s`, fixed transport button labels | **93** | **100** | **100** | **100** | **75** | `1.8 s` | `0.051` | `256 ms` |
| **Final** | Post-UI polish (`frameY=32`, desktop wrap, 2/3 Chrome launches succeeded) | **91** | **100** | **100** | **100** | **75** | **`1.4 s`** | **`0`** | `383 ms` |

## 5. Browser QA & Live Ollama `gemma4:31b-cloud` Verification
- **Desktop (`1440×900`) — `0` console errors**:
  - Lesson 01: `Split (B)` (`4 -> 5` clips, `Undo (1)`, `clips.split` logged), `Trim Dead Air` (`DeadAir 0.0s`, `Pace 100`), `Undo ×2` restored cleanly.
  - Dark Suite & EN/VI toggles: verified crisp contrast and bilingual labels.
  - Lesson 03 SVG Easing Curve: flipped `ease-out` cubic Bezier (`M 60 128 C ...`) to `linear` (`M 60 128 L 500 28`).
  - Lesson 05 6-Node Architecture SVG: rendered cleanly; `SAFE: OK` & `1920×1080 · 60fps` verified `10.45px` above Frame Monitor inner border.
  - **Live Local Ollama `gemma4:31b-cloud` (`think: false`, direct CORS)**:
    - `Test Connect`: **`Connected (27 models) · gemma4:31b-cloud ✓`** (curl smoke probe: `217.7 ms`).
    - `Ask AI Director`: **`gemma4:31b-cloud · 930 ms`** — *"Optimizing for 9:16 shorts: removing dead air, adjusting J-cut, enabling caption safety, and applying a 1.12x push-in."*
    - `Apply Batch (1 Undo)`: updated telemetry live from `16:9 · DeadAir 1.4s · J-Cut 0.70s · Pace 66` to **`9:16 · DeadAir 0.0s · J-Cut 0.75s · Safe OK · Pace 100`** (`Undo (1)`).
  - Lesson 06 Cut Bench Case 1 (`Hint 1/3` -> `Trim Dead Air` -> `Check Cut`): **`Cut Passed! ★★☆`**, **`SQLite: saved (28 KB)`**.
  - Quick Jump (`⌘K`): `#cmd-dialog` opened and `#cmd-close` closed cleanly.
- **Mobile (`390×844` via Chrome CDP `Emulation.setDeviceMetricsOverride`)**:
  - Caught & fixed CSS Grid blowout (`1fr` -> `minmax(0, 1fr)`) and `DEAD AIR` safe-frame label spacing.
  - Verified exact metrics: `innerW: 390`, `scrollW: 390`, `bodyW: 390`, `headerW: 390`, `mainW: 390`, `monitorW: 368`, `tabs: 6`, **`overflow: false`**.

## 6. Next Upgrade Suggestions
- Bundle `source-maps` optionally only if deep production error tracking is needed.
- Expose a live preview of `bridge/src/main.rs` pushing directly into an open Concat Desktop project once Concat ships live-window editing ([#337](https://github.com/jub0t/Concat/issues/337)).
- Note: `ARD manifest` (`agentic-browsing: 75`) stays matched with Fluent Orbit until the emerging spec stabilizes.
