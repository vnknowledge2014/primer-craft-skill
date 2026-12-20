# Verification Report — Horology Lab v2.0 (`primer-craft` v2.0 Live Test)

> Built and upgraded end-to-end with the **9-skill `primer-craft` v2.0 suite**, integrating `VoltAgent/awesome-design-md` (compact 9-section `DESIGN.md`), `gamedev-skills/awesome-gamedev-agent-skills` (token-smart routing, persistent loop journal, Nintendo 4-step curve, Undo, progressive hints, tiered trauma-squared juice, adaptive WebAudio, `before -> input -> after` playtesting), and all v1.0 pillars.

---

## 1. Omni 9-Skill Suite Validation (`omni skill validate`)

| Skill | Role | Score | Grade | Security | Chars |
|---|---|---|---|---|---|
| `primer-craft` *(v2.0)* | Token-smart router + `scripts/primer_loop.py` | **30/30** | **A** | PASS (0 findings) | 4,513 |
| `primer-architect` *(v2.0)* | Lineage, ADR, `applyAction()`, versioned saves | **30/30** | **A** | PASS (0 findings) | 4,810 |
| `primer-design-md` *(NEW)* | Compact 9-section `DESIGN.md` + `scripts/check_design_md.py` | **30/30** | **A** | PASS (0 findings) | 4,043 |
| `primer-taste` *(v2.0)* | Visual tokens anchored to root `DESIGN.md` | **30/30** | **A** | PASS (0 findings) | 4,371 |
| `primer-diagrams` | Accessible 2D SVG + `scripts/verify_primer_svg.py` | **30/30** | **A** | PASS (0 findings) | 4,247 |
| `primer-sim-3d` *(v2.0)* | Lazy Three.js + Exploded framing + 2-pass pin separation | **30/30** | **A** | PASS (0 findings) | 4,623 |
| `primer-play` *(NEW)* | 4-step curve, Undo, Hints, Juice, adaptive WebAudio | **30/30** | **A** | PASS (0 findings) | 4,506 |
| `primer-copy-ste` | ASD-STE100 + anti-slop + `scripts/lint_ste_copy.py` | **30/30** | **A** | PASS (0 findings) | 3,916 |
| `primer-verify` *(v2.0)* | Closed-loop gates + playtest + `scripts/run_lighthouse.sh` | **30/30** | **A** | PASS (0 findings) | 4,136 |

Omni index updated: `omni build-index` → **2,981 unique skills indexed**.

---

## 2. Token Budget & Persistent Context Proof

| Artifact | Measured Size | Est. Tokens | Budget Ceiling |
|---|---|---|---|
| `showcase/horology-lab/DESIGN.md` | `2,070 chars` (9/9 sections, 2 WCAG AA palettes) | **`~518 tokens`** | `<= 600 tokens` |
| `primer_loop.py brief` digest (`.primer/journal.json`) | `914 chars` (rolling last 3 passes + metrics + signoff) | **`~229 tokens`** | `<= 450 tokens` |
| **Total Cold Session Resume** | `2,984 chars` | **`~747 tokens`** | **`<= 1,500 tokens`** |

*(Raw `VoltAgent/awesome-design-md` brand files average 24–44 KB / ~6,000–12,000 tokens — a **~10–15× token reduction** while preserving all 9 canonical sections.)*

---

## 3. Production Build & Automated Gates (v2.0)

- **`vite build`**: `index.html 3.10 kB` (`1.32 kB` gz), CSS `14.97 kB` (`3.66 kB` gz), entry JS `73.04 kB` (`22.58 kB` gz); lazy `watch3d 10.37 kB` (`4.41 kB` gz) + `three-engine 688.39 kB` (`177.02 kB` gz).
- **`check_design_md.py DESIGN.md`**: **PASS** (`9/9` sections, `2` palettes WCAG AA, `0` errors, `0` warnings).
- **`lint_ste_copy.py src/content/lessons.json`**: **PASS** (`156` EN strings checked, `0` errors, `0` warnings).
- **`verify_primer_svg.py`** (Energy Chain + Escapement + Harmonic + **Timegrapher** + `tokens.css`): **PASS** (`4` SVGs, `0` errors, `0` warnings).
- **Pure Model Test**: Undo round-trip exact; all **4 Nintendo-paced Bench Cases** pass `faulty=false -> fixed=true`, `stars(0 hints)=3`, `stars(2 hints)=1`.

---

## 4. Google Lighthouse v13.9.1 (Median of 3 Runs, Mobile)

| Metric / Category | v1.0 Final | v2.0 Final | Target |
|---|---|---|---|
| **Performance** | 100 | **99** | `>= 90` |
| **Accessibility** | 100 | **100** | `>= 95` |
| **Best Practices** | 100 | **100** | `>= 95` |
| **SEO** | 100 | **100** | `>= 90` |
| **Agentic Browsing** | 75 | **75** | Informational (`ard-schema` experimental) |
| **LCP** | 1.3 s (1,274 ms) | **1.2 s (1,200 ms)** | `<= 2.5 s` |
| **FCP** | 1.3 s | **1.2 s** | `<= 1.8 s` |
| **CLS** | 0 | **0.002** | `<= 0.1` |
| **TBT** | 10 ms | **97 ms** | `<= 300 ms` |

*(Lab scores reflect median of 3 emulated mobile runs; real-user INP requires field data such as CrUX/`web-vitals`.)*

---

## 5. Browser Playtest (`before → input → after`) — `1440×900` & `390×844`

- **Console / Page Errors**: **0** across all 43 steps.
- **Desktop `1440×900` Lesson 2 Exploded View**: **0 overlaps** across all 10 pin pairs (`Pallet` right `504.21` vs `Barrel` left `510.71`, vertical gap `16.72 px`); `Balance` stays cleanly inside canvas (`top margin 67.36 px`).
- **Mobile `390×844` Lesson 2 Exploded View**: **0 overlaps** across all 10 pin pairs, all 5 pins inside `319×288` canvas, **0 horizontal page overflow**.
- **Lesson 5 Playful Loop**:
  - Case 2: `TIMEGRAPHER · +48 s/d · FAST` → Hints `1/3` & `2/3` → `Fix fault` → `ON TARGET +0 s/d` (`★☆☆`, `1 moves`) → `↶ Undo` exact rollback (`magnetized`, `+48 s/d`, `0 moves`) → re-solve OK.
  - Case 3 (`3. Dry jewel + drift`): scattered downward trace `-42 s/d` → `Fix fault` + Regulator `0` → solved with **`★★★` (3/3 stars, 0 hints, 2 moves)**.
- **Vietnamese (`VI`) Mode**: Disabled repair button reads **`Đã ổn`** (zero `(none)`!), Timegrapher states localize cleanly (`ĐÃ DỪNG`, `CHẠY NHANH`, `ĐẠT CHUẨN`), Undo/Hint/Stars translate cleanly.
- **Juice Toggle (`✦`)**: Verified toggle `true -> false -> true` cleanly.
- *Minor non-blocking polish note*: In EN mode, raw fault IDs (`magnetized`, `dry_jewel`) still appear inside the check row pill (`Jewel serviced dry_jewel (target none)`), whereas VI mode already displays localized labels.
