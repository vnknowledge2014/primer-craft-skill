# Research Analysis: `dilum.dev/primers` (All 11 Apps) + 6 Source Skill Frameworks

> Compiled from live inspection of `https://dilum.dev/primers`, all 11 linked interactive web applications (desktop `1440×900` visual walkthrough + bundle/CSS inspection), and primary source repositories (`diagram-design`, `tech-me-skills`, `taste-skill`, `ASD-STE100`, `teardown`, `lighthouse-skill`).

---

## 1. Index Architecture: `https://dilum.dev/primers`

- **Surface & Grid**: Soft light architectural-grid canvas (`theme-color: #e2e6e9`) with subtle warm ambient gradients and a frosted top nav pill (`Home`, `Primers`, `AI Lab`, `Handcrafted`, `Posts`, `Art`, `EN` switcher).
- **Catalog Pattern**: 11 numbered horizontal cards (`01`–`11`), each pairing a domain tag, preview WebP thumbnail, crisp 2-sentence active-verb summary, and a direct `Start learning` link.
- **Two Distinct Engineering Lineages**:
  1. **Lineage A — 2D Isometric / Editorial SVG Step-Walkthrough Workbenches (`01–04`)**: Instant-load vector diagrams on warm paper (or dark blueprint for Protocol Explorer), `2px` ink-bordered tactile cards, `⌘K` search, live telemetry tiles, `What changed` diff pills, `You’ll learn` checklists, and `21+` languages.
  2. **Lineage B — 3D Procedural Cel-Shaded Three.js Workbenches (`05–11`)**: Crisp dark ink-outlined procedural 3D models on domain-textured mats (PCB traces, topographic contours, cutting mat), floating HUD inspectors, illustrated bottom lesson strips, click-to-zoom callouts, live schematics or code editors, and fault/sandbox simulation.

---

## 2. Empirical Breakdown of All 11 Live Primer Apps

| # | Primer | URL | Curriculum Scale | Entry JS / CSS | Palette & Typography | Renderer & Stack Signals | Verified Signature Pattern |
|---|---|---|---|---|---|---|---|
| 01 | **Algo Lab** | https://byte-sized-algorithms.vercel.app | 14 units / 86 lessons | 248 KB / 54 KB | Warm stone `#f7f4ee`, ink `#2a2b2f`, coral ink `#7c2717`; `Inter Variable`, `JetBrains Mono Variable` | Isometric SVG, React, KeyboardNav, i18n, Quiz/Challenges | Isometric block stacks synced to live `Steps taken` counters across `O(1)`, `O(log n)`, `O(n)`, `O(n²)`; `Learn / Practice / Cheatsheets / Challenges / Progress` tabs |
| 02 | **System Design** | https://designed-to-scale.vercel.app | 9 units / 40 lessons | 767 KB / 50 KB | Warm cream `#f4ebe0` / dark `#0b0c11`, ink `#1d1b18`; `JetBrains Mono`, Tailwind | Isometric SVG, React, code-split chunks (`blueprints`, `cheatsheets`, `practice`) | Live hop-by-hop **latency budget tiles** (`DNS lookup`, `Connect`, `Request + server`, `Download`, `Total`) + `What changed` diff pills + `You’ll learn` checklist |
| 03 | **Protocol Explorer** | https://protocol-explorer-alpha.vercel.app | 39 protocols (4–6 phases each) | 492 KB / 70 KB | Dark blueprint `#0c111d`, indigo/teal/emerald accents; `Noto Sans Mono` + CJK/RTL stacks | Isometric SVG topology, React, 21+ locales (incl. VI, AR, HE, JA, ZH, KO) | **Byte-by-byte Packet Inspector** with stacked header bar (`Ethernet 14 / IPv4 20 / TCP 20 / HTTP 430`), OSI Layer 1–7 bar, `PACKET FLOW` table, hex + ASCII dump |
| 04 | **Well-Kept Secrets** | https://well-kept-secrets.vercel.app | 14 units / 80 lessons | 1,476 KB / 56 KB | Warm cream `#f4ebe0` / dark `#111929`, ink `#1d1b18`; `JetBrains Mono`, Tailwind | Isometric city-mesh SVG, React, `Learn / Challenges / Sandbox / Case Files` | **Security telemetry counters** (`Locked connections`, `Eve can read`, `Stones intact`) + narrativeAlice/Eve diagrams + `Case Files` investigation mode |
| 05 | **Electronics 101** | https://electronics-101-six.vercel.app | 10 modules / 68 lessons | 680 KB / 282 KB | Warm cream `#f6eddd`, ink `#4f535b`; `Barlow`, `Barlow Semi Condensed`, `JetBrains Mono` | Procedural 3D Three.js cel-shaded + inline 2D SVG schematic, WebAudio | Synchronized **3D circuit + live 2D schematic**: opening 3D knife switch stops animated wire ticks, drops `300 mA` badge to `off`, updates schematic & `Circuit / Maths` tabs |
| 06 | **Backcountry 101** | https://backcountry-101.vercel.app | 7 topics / 19 lessons (14 build + 5 explore) | 10 KB / 53 KB | Topo parchment `#f2e8d5`, forest-green rail, ink `#1f2421`; `Barlow Condensed`, `Barlow` | Procedural 3D Three.js (lazy-loaded), SVG, keyboard/playback bar | **Dual-mode pedagogy**: animated multi-stage physical builds (`Step by step`) + specimen/kit identification (`Explore`: plants, mushrooms, tracks) |
| 07 | **Learn ESP32** | https://learn-esp32.vercel.app | 20 progressive lessons | 161 KB / 53 KB | Warm PCB cream `#f8f1e6`, terracotta `#f86b1d`; `Barlow`, `Barlow Semi Condensed`, `JetBrains Mono` | Procedural 3D Three.js, WebAudio, SVG leader callouts | **Live simulated C++ IDE + `esptool.py` Serial Monitor** with executing-line highlight directly driving 3D board LEDs and `Pinout / Example / Specifications` |
| 08 | **Learn Arduino** | https://learn-arduino-red.vercel.app | 16 beginner lessons | 6 KB / 60 KB | Warm cream `#f6eddd`, deep blue PCB Uno; `Asap` (incl. Vietnamese), `JetBrains Mono` | Procedural 3D Three.js (lazy-loaded), SVG leader callouts | **Pin-state Serial Monitor trace** (`pinMode(13, OUTPUT)`, `D13 → HIGH`) synced to 3D ATmega328P Uno built-in LED + code editor line highlight |
| 09 | **How It’s Wired** | https://how-its-wired.vercel.app | 7 modules / 37 lessons | 8 KB / 78 KB | Warm cream `#f6eddd`, teal accents; `Sofia Sans`, `JetBrains Mono` | Procedural 3D Three.js (`three` lazy chunk!), inline 2D schematic | **Interactive domestic AC wire-assembly & fault-trip lab**: adding live (brown) & neutral (blue) cables powers lamp (`0.26 A · 60 W`), faults trip fuses/RCDs/earthing |
| 10 | **Spark to Wheels** | https://spark-to-wheels.vercel.app | 8 chapters / 32 lessons | 596 KB / 81 KB | Manila manual `#faf0da`, crimson accent, ink `#24211d`; `Barlow`, `Barlow Condensed`, `JetBrains Mono` | Procedural 3D Three.js cutaway + section hatching + custom 2D timing SVGs | **Click-to-zoom 3D mechanical cutaways** with diagonal section hatching, `Stop each stroke` slow-motion toggle, live crank/cam angle telemetry & essay-style manual |
| 11 | **RoverKit** | https://roverkit.vercel.app | 10 end-to-end project steps | 290 KB / 86 KB | Warm paper `#f6f3e8`, navy ink `#0e1932`, cutting-mat green; `Oswald`, `Roboto Condensed`, `JetBrains Mono` | Procedural 3D Three.js + OrbitControls + WebAudio + SVG flowchart | **Full maker lifecycle**: `UNO`/`ESP32` board toggle, green cutting-mat knolling BOM with amber marker ovals, `Exploded view (E)`, live `3×3 m` autonomous 3D arena + flowchart |

### Cross-Cutting Excellence Observed Across All 11 Apps
1. **Immediate Visual Proof Before Prose**: Every app opens directly into the live diagram or 3D workbench — never a marketing hero wall.
2. **Code-Splitting & Fast Boot**: Newer primers (`06`, `08`, `09`) ship `6–10 KB` entry JS bundles and lazy-load Three.js, plus meaningful `<noscript>` syllabi (notably `05`, `07`, `08`, `09`, `10` include full lesson catalogs in `<noscript>`).
3. **One Master State Driving Multiple Views**: Toggling a switch or stepping forward updates 3D geometry, animated flow ticks, 2D schematic/timing diagrams, numeric telemetry badges, `What changed` diff pills, and progress ticks simultaneously.
4. **Physical & Safety-First Copywriting**: Concrete second-person verbs (*"Count steps, not seconds"*, *"one wire out, one wire home"*), ~20–55 words per step, zero hype adjectives.
5. **Multilingual & Accessibility Readiness**: `EN` + up to `21` languages (including Vietnamese, CJK, Arabic/Hebrew RTL), keyboard shortcuts (`← →`, `Space`, `R`, `E`, `⌘K`), light/dark themes, and reduced-motion awareness.

---

## 3. Synthesis of the 6 Source Frameworks

| Framework | Core Contribution Adopted Into `primer-craft` | Key Rules / Artifacts Extracted |
|---|---|---|
| **`diagram-design`** (`cathrynlavery/diagram-design`) | Editorial 2D SVG rigor, semantic pattern routing, complexity budgets, geometric verification | 54 visual types + 10 semantic patterns; 4px structural grid; ≤9 nodes / ≤12 arrows / ≤2 focal accents; 6 mandatory connector rules (orthogonal `r=8`, opaque label mask 6–10px gap, ≥12px parallel offset/hop, fanned attach points, no box transit, mask-before-later-node paint order); ADR-0001/0003/0019 static-first & no hidden disclosure; accessible SVG contract (`role="img"`, `<title>` first, `<desc>`). |
| **`tech-me`** (`L4ncelotz/tech-me-skills`) | Constraint-first architecture discovery & unbiased stack selection | Adaptive 1-question/turn interview or `quick` 0-question mode; separate hard constraints vs priorities vs preferences; compare 2–3 genuinely viable alternatives (defeating default-stack bias); label unmeasured numbers `estimate — not measured`; explicit facts/assumptions/unknowns; `ADR` template (`Status: Proposed`) with observable revisit triggers. |
| **`taste-skill` + `taste-copywriting`** (`Leonxlnx/taste-skill`) | Art direction, anti-slop craft, plain-language copy, visual inspection loop | Warm archival/blueprint light grounds; 14-point `craft-checklist.json` (light direction, 3-tone shading, material honesty, 3-scale detail, focal accent ≤ 2, edge consistency); zero toy sliders; `three.md` rule (3D only for real engineered/physical objects, never decorative blobs); `copy-tells.md` banned slop word list; 2–4 word action+object buttons; inspect rendered app at `1440px` and `390px`. |
| **`ASD-STE100`** (Simplified Technical English, 9 sections) | Zero-ambiguity, low-cognitive-load, easily translatable instructional prose | **Sec 1** Words (one word = one meaning, approved verbs); **Sec 2** Noun phrases (≤3 nouns); **Sec 3** Verbs (active voice, imperative procedures, simple tenses); **Sec 4** Sentences (1 topic/sentence); **Sec 5** Procedures (≤20 words, condition before command, 1 instruction/sentence); **Sec 6** Descriptive (≤25 words, ≤6 sentences/paragraph); **Sec 7** Warnings/Cautions before actions; **Sec 8** Punctuation/Vertical lists; **Sec 9** Literal, idiom-free writing for global translation. |
| **`teardown`** (`elvarofficial/teardown`) | Real-dimensions procedural 3D simulation & review loop | Pure-math model (`kin.js`) separated from Three.js; one input drives pose, gauges & sound; real units & dimensions checked by hand; cutaway/isolate/x-ray camera inside the mechanism; light studio + one accent; `EdgesGeometry` / roughness ≥ 0.45 / shader warmup / integrated-GPU quality tiers; pure `render(t)`; real Three.js traps (`smoothstep` on ANGLE, `polygonOffset`, `DoubleSide`, clamped `pow()`, clipping planes on AO); `< 1 MB` initial page budget. |
| **`lighthouse-skill`** (`nimajafari/lighthouse-skill`) | Closed-loop measurable web quality verification | `Measure → Fix → Re-measure`; median-of-3 Lighthouse CLI runs (`scripts/run-lighthouse.sh`); v13 Performance weights (`TBT 30%`, `LCP 25%`, `CLS 25%`, `FCP 10%`, `SI 10%`); modern budget assertions (`LCP ≤ 2500ms`, `CLS ≤ 0.1`, `TBT ≤ 300ms`, Perf ≥ 90, A11y ≥ 95); Agentic Browsing category (`agent-accessibility-tree`, `llms-txt`, `cumulative-layout-shift`). |

---

## 4. Conflict Resolution Matrix

Some source frameworks pull in opposite directions. `primer-craft` resolves every conflict explicitly:

| Tension | Conflicting Sources | Resolution Adopted in `primer-craft` |
|---|---|---|
| **Monospace Typography** | Primers `02/03/04` use mono heavily vs `diagram-design` + `taste-skill` ban blanket mono body text | **Adopt `diagram-design` + `taste-skill`**: Geometric/condensed sans for titles, UI, and prose; monospace **strictly** for telemetry numbers, gear ratios, timings, code, hex dumps, ports, and keycaps. |
| **Static-First vs Interactive Live App** | `diagram-design` ADR-0001/0019 forbid JS-dependent meaning vs Dilum primers are interactive apps | **Reconcile via Progressive Enhancement**: Every diagram and page starts complete, readable, and semantically accurate without JS (`<noscript>` syllabus + static SVG default frame) and under `prefers-reduced-motion: reduce`; explicit user controls drive live steps & simulations. |
| **3D Scenes vs 2D Diagrams** | Primers `05–11` use 3D vs `taste-skill/three.md` limits 3D to engineered objects | **Domain-Matched Lineage Rule**: Use **procedural 3D** only for real physical/engineered mechanisms, circuits, hardware, or terrain with true dimensions. Use **2D editorial/isometric SVG** for abstract algorithms, distributed systems, cryptography, protocols, finance, or logic. Use **Hybrid** (3D + synced 2D schematic) when both spatial form and exact math/topology matter. |
| **STE Strictness vs Engaging Tone** | `ASD-STE100` enforces strict aerospace brevity vs Dilum uses warm analogies (*"think of a wire as a pipe"*) | **Structural STE + Concrete Analogies**: Enforce STE rules on sentence length (≤20 proc / ≤25 desc), active voice, ≤3-noun clusters, consistent terminology, warnings-before-action, and zero AI slop — while preserving concise, literal physical analogies and second-person framing. |
| **Neo-Brutalist `01/02` Borders vs Clean Minimal `taste-skill`** | `diagram-design` bans shadows (`0` shadow, `1px` border) vs Dilum `02/04` use tactile `2px` borders + hard offset shadow | **Flat Hairline Default**: Use crisp `1–1.5px` ink borders, 6–12px radii, surface tonal elevation (`paper` / `paper-raised` / `paper-sunk`), and **zero** soft/blurry drop shadows or neon glows. Allow subtle 2px solid edge only on primary active step controls. |
| **Single-File HTML vs Code-Split Vite** | `diagram-design` / `teardown` prefer offline single-file HTML vs Primers `08/09` ship 6–8 KB entry + lazy `three` chunk | **Budget-Driven Choice**: Use single-file HTML for 2D-only single-lesson primers (< 200 KB). Use Vite + Vanilla ESM + lazy `import('three')` for multi-lesson 2D+3D workbenches so initial LCP stays fast and Three.js loads only when a 3D lesson opens. |

---

## 5. Resulting Modular Skill Architecture (`primer-craft`)

```
primer-craft (Master Orchestrator — 6-Stage End-to-End Pipeline)
 ├── Stage 1: primer-architect   → Discovery, Lineage Matrix (2D/3D/Hybrid), Stack ADR, Single-Source State Schema
 ├── Stage 2: primer-taste       → Archival/Blueprint Tokens (WCAG AA), Type Ramp, Responsive Workbench, 14-Pt Craft Gate
 ├── Stage 3a: primer-diagrams   → Accessible 2D Editorial/Isometric SVG + verify_primer_svg.py
 ├── Stage 3b: primer-sim-3d     → Procedural Cel-Shaded Three.js + Cutaway/Explode/Fault Lab + Three.js Traps
 ├── Stage 4: primer-copy-ste    → ASD-STE100 (9 Sections) + Anti-Slop Banlist + EN/VI i18n + lint_ste_copy.py
 └── Stage 5: primer-verify      → STE + SVG + Lighthouse Median-of-3 (run_lighthouse.sh) + Desktop/Mobile Browser QA
```

---

## 6. v2.0 Upgrade Synthesis: `awesome-design-md` + `awesome-gamedev-agent-skills` + Token-Efficient Persistent Context

v1.0 matched `dilum.dev/primers` in visual clarity, real physics, and Lighthouse 100s. **v2.0 pushes beyond static explainers into playable learning systems ("học mà chơi, chơi mà học")** while cutting agent token burn across multi-session builds.

### 6.1 Integrating `VoltAgent/awesome-design-md` (134 Brand Systems) Without Token Burn
- **Empirical Finding**: Raw `DESIGN.md` files in `VoltAgent/awesome-design-md` average **20–44 KB (~6,000–12,000 tokens)** per brand (`anthropic` 30.5 KB, `linear.app` 24.2 KB, `stripe` 24.4 KB). Loading a raw file on every turn burns context fast.
- **v2.0 Solution (`primer-design-md`)**: Keep the exact portable **9-section `DESIGN.md` contract** (`Overview`, `Colors`, `Typography`, `Layout`, `Elevation & Depth`, `Shapes`, `Components`, `Motion & Game-Feel`, `Do's and Don'ts`) as the single visual authority at the project root, but **compress it to `<= 2,400 chars (~600 tokens)`** — a **~10–15× token reduction** enforced automatically by `scripts/check_design_md.py` (which also validates WCAG AA `>= 4.5:1` contrast on light/dark color tokens).
- **Five Distilled Archetypes**: Archival Research Lab (Anthropic-inspired), Precision Dark Telemetry (Linear-inspired), Watchmaker / Hardware Instrument, Financial / Systems Clarity (Stripe-inspired), and Playful Modular Studio (Figma-inspired).

### 6.2 Integrating `gamedev-skills/awesome-gamedev-agent-skills` (Playful Learning Engine)
| Upstream Skill | What `primer-craft` v2.0 Adopts | Why It Beats `dilum.dev/primers` |
|---|---|---|
| **`router`** | Token-smart intent routing table: focused edits load **1–2 skills max** instead of all 9 | Stops prompt bloat while picking the exact specialist |
| **`game-loop`** | Effort tiers (`quick` 3 / `arcade` 8 / `overdrive` 16), rolling `.primer/journal.json`, `rethink` flag after 2 consecutive discards, 5-gate `finish` | Persistent build-playtest-improve memory across sessions/compactions |
| **`level-design`** | **Nintendo 4-step teaching curve** (*Introduce safely → Develop → Twist → Mastery*) with sawtooth pacing | Every mechanic is met where failure is harmless before a combined diagnostic test |
| **`game-feel`** | Tiered feedback bundles (`light` / `medium` / `major`), overshoot pops, trauma-squared micro-kick (`0.6*sin(11t)+0.4*sin(23t)`), zero `Math.random()`, `prefers-reduced-motion` + Juice toggle | Every click, detent, fault, and solve feels physically tactile |
| **`puzzle`** | Pure `apply(state, move) -> (state, events)` + exact **Undo** stack + zero-friction Retry + **3-tier Progressive Hint Ladder** | Learners experiment boldly without fear of soft-locks or dead ends |
| **`audio-design`** | Quadratic dB-mapped gain bus (`gain = level^2`), `±3%` pitch variation on repeated ticks, state-reactive timbre, soft solve chord (muted by default) | Repetitive ticks feel organic; faults sound audibly distinct |
| **`save-systems`** | Versioned `localStorage` save schema (`v1 -> v2`) wrapped in `try/catch` | Upgrades preserve learner mastery cleanly without crashes |
| **`web-game-playtest`** | Structured `before → input → after` browser playtests (incl. Undo/Reset, rapid repeat, `1440×900` + `390×844`) | Proves real playability and visual accuracy rather than assuming |

### 6.3 Three-Tier Token Budget & Persistent Context Pack
```
Tier 0 — Skill Index (always loaded): ~60 tokens/skill (YAML frontmatter only)
Tier 1 — Active Specialist SKILL.md (1–2 per task): <= 1,150 tokens each (<= 4,600 chars)
Tier 2 — Project Persistent Context Pack (cold session resume):
         • DESIGN.md            <= 600 tokens  (<= 2,400 chars, verified by check_design_md.py)
         • .primer/journal.json <= 450 tokens  (rolling last 3 passes; full log archived in history.jsonl)
         • docs/adr-001-*.md    <= 450 tokens  (architecture decision + revisit triggers)
         ───────────────────────────────────────────────────────────────────────────────
         Total Cold Resume      <= 1,500 tokens (no codebase re-read needed!)
```

### 6.4 Upgraded 9-Skill Modular Architecture (v2.0)
```
primer-craft (v2.0 Token-Smart Router + primer_loop.py Persistent Journal)
 ├── primer-architect   → Discovery, Lineage (2D/3D/Hybrid), ADR, applyAction(), versioned saves
 ├── primer-design-md   → NEW: Compact 9-section DESIGN.md (<=2,400 chars) + check_design_md.py
 ├── primer-taste       → Archival/blueprint craft rubric anchored to root DESIGN.md
 ├── primer-diagrams    → Accessible static-first 2D SVG + verify_primer_svg.py
 ├── primer-sim-3d      → Procedural cel-shaded 3D + Exploded (E) + 2-pass pin separation
 ├── primer-play        → NEW: 4-step pacing, Undo/Hints, tiered Juice, adaptive WebAudio
 ├── primer-copy-ste    → ASD-STE100 (9 sections) + anti-slop + lint_ste_copy.py
 └── primer-verify      → check_design_md + STE + SVG + Lighthouse v13 + playtest + journal log
```


---

## OpenSpec × All 17 `bmad-code-org` Repositories Synthesis (2026-12-23)

Distilled into `primer-craft` behind **one single front door (`/primer <prompt>`)** and the pure-`std` Rust `primer spec` subcommand — zero extra commands for non-technical users:

1. **`Fission-AI/OpenSpec`**: Living `.primer/specs/` + isolated `.primer/changes/<slug>/`, delta grammar (`ADDED`/`MODIFIED`/`REMOVED`/`RENAMED`, `## Purpose >= 50 chars`, `SHALL`/`MUST` `<= 500 chars`, 4-hash `#### Scenario:` with `WHEN`/`GIVEN` + `THEN`), parallel-change collision checks, 3-dimension advisory verification (`Completeness · Correctness · Coherence`), and atomic merge-on-archive to `archive/YYYY-MM-DD-<slug>/`.
2. **All 17 `bmad-code-org` repositories audited**:
   - `BMAD-METHOD` (v7, ★57k): single Chief-of-Staff front door, Fast-Lane (`skip_specs: true`) vs Full-Depth sizing, `.primer/rules.md` customization without forking.
   - `bmad-loop` (★215): deterministic non-LLM loop control (`primer loop retry` max 3), `.primer/deferred.jsonl` deferred-work ledger, fresh-context review separation.
   - `bmad-method-test-architecture-enterprise` (TEA, ★127): risk tiers `P0–P3`, requirements-to-evidence tracing, 4-state verdict (`PASS | CONCERNS | WAIVED | FAIL`).
   - `bmad-eval-quality` (★6): **11 planted-defect mutation sensitivity probes** inside `primer eval`.
   - `bmad-utility-skills` (★8): internal file-reference audit (`check_internal_file_refs` in `primer eval`).
   - `bmad-plugins` (★5) & `bmad-installer` (★2): 7-host idempotent `primer install` (`omni`, `agents`, `claude`, `codex`, `cursor`, `copilot`, `qwen`).
   - `bmad-method-sample-data` (★2): expanded `31`-case greenfield/brownfield/regression routing benchmark.
   - `bmad-module-game-dev-studio` (★306), `bmad-module-creative-intelligence-suite` (★214), `bmad-method-ui` (★31), `bmad-module-template` (★18), `bmad-animotion` (★14), `bmad-manticore` (★9): pedagogy/play loop, structured ideation, compact status snapshot, modular skill layout, programmatic motion, and loud-fail verification.
   - Archived/meta repos skipped cleanly: `bmad-builder` (replaced by Toolsmith), `bmad-method-wds-expansion` (merged into BMAD v7 UX), and `.github`.

---

## Khan Academy Mastery Pedagogy × Team Treehouse Friendly Campus UI (2026-12-23)

### 1. Khan Academy Instructional Design Distillation
- **No "Swiss Cheese" Gaps**: Fix mastery (`100%` target), let time vary. Declare `prerequisites[]` per atomic `4–7 min` unit; after 2 consecutive misses on a dependent check, offer a 1-click **"Patch the Gap"** detour straight to the missing prerequisite.
- **4-State Mastery Ladder**: `Attempted -> Familiar -> Proficient -> Mastered` (unlocking `Mastered` strictly through **interleaved** checks mixing current + 1–2 prior skills, never by clicking `Next`).
- **5-Beat Atomic Lesson Arc**: `Intuition First -> Worked Example -> Faded Example (~70% solved) -> Guided Practice -> Interleaved Mastery Challenge`.
- **Khanmigo Socratic AI Guardrail (`socratic-tutor`)**: Never blurt the final answer on turn 1. Turn 1: warm check + 1 guiding question; Turn 2: worked micro-analogy; Turn 3: co-solve + prerequisite detour.
- **Growth-Mindset Micro-Copy**: Replace `"Wrong! / Failed! / Obviously"` with encouraging, specific nudges (`"Not quite yet — check..."` / `"Gần đúng rồi — thử kiểm tra..."`).

### 2. Team Treehouse (`teamtreehouse.com`) Live Design Signals (Verified 2026-12-23)
- **Live extracted fonts**: `Quicksand` (variable `300..700`, rounded friendly display headings) + `Work Sans` (clean readable body) paired with `JetBrains Mono` strictly for code/telemetry.
- **WCAG 2.1 AA-Adapted Color Palette** (`>= 5.15:1` verified):
  - *Light Friendly Campus*: canvas `#f7faf8`, surface `#ffffff`, sunk `#ebf2ee`, ink `#1e293b` (`13.92:1`), ink-2 `#475569` (`7.21:1`), Leaf Green `#157a3d` (`5.15:1`; `#fff` on `#157a3d` `5.41:1`).
  - *Dark Evening Slate*: canvas `#16202a`, surface `#1e2b38`, sunk `#0f1720`, ink `#eef4f8` (`14.86:1`), ink-2 `#b8c7d6` (`9.56:1`), Leaf Green `#34d399` (`8.57:1`).
  - *Topic-Coded Track Caps* (1 hue/card cap): Leaf Green (`#157a3d`/`#34d399`), Ocean Blue (`#0b6699`/`#56b4e9`), Violet (`#6a42a3`/`#c09cf5`), Coral Berry (`#b42b58`/`#ff82ab`), Marigold Amber (`#8c4f00`/`#ffd247`).
- **Component Patterns**: Rounded `12–16px` Track cards with `6–8px` solid topic top strip, stage progress dots (`● ● ◐ ○ ○`), duration pill (`5 min`), tactile `2px` darker bottom-lip primary buttons, and calm milestone celebrations tied only to real `Mastered` states.
