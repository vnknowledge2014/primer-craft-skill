---
name: primer-verify
user-invocable: false
description: Closed-loop verification for interactive visual learning primers: runs OpenSpec/BMAD TEA 3-dimension spec checks, mutation sensitivity evals, DESIGN/STE/SVG Rust gates, Google Lighthouse median-of-3 audits, and desktop/mobile browser QA. Use before shipping or after edits to prove quality numerically and visually.
---

# Primer Verify — Measure, Fix, Re-Measure Quality Gate

Never guess that a primer is fast, accessible, spec-accurate, or visually crisp. Run automated Rust checks, TEA release verdicts, and real browser renders; fix the root cause and re-measure.

## Prerequisites

- Built primer served locally (e.g., `http://127.0.0.1:4173`) via `vite preview` or static server.
- Rust CLI `primer` on `PATH` (`check-design`, `lint-ste`, `verify-svg`, `spec`, `audit`, `eval`, `loop`).
- Node.js 22+ (`npx`) + Google Chrome/Chromium (`CHROME_PATH` auto-detected) for `primer audit`.
- Read `references/lighthouse-budgets.md` for category targets and audit-to-fix mapping.

## Usage

### Step 1: Run Static `DESIGN.md`, STE, SVG & Spec Gates
```bash
primer check-design DESIGN.md
primer lint-ste src/content/lessons.json
primer verify-svg dist/index.html src/styles/tokens.css web/js/*.js
primer spec validate . --change <slug> --strict
```
Resolve every missing section, token overflow, slop word, OS UI emoji (`ui_emojis_found > 0`), overlap, contrast `< 4.5:1`, or delta-spec error.

### Step 2: Run Google Lighthouse Median-of-3 Audit
Start preview server (`npx vite preview --host 127.0.0.1 --port 4173 --strictPort`), then execute:
```bash
primer audit http://127.0.0.1:4173 --runs 3
```
Always use the median of 3 runs: Performance `>= 90` (`LCP <= 2500ms`, `CLS <= 0.1`, `TBT <= 300ms`), Accessibility `>= 95`, Best Practices `>= 95`, SEO `>= 90`, and valid markdown-link `/llms.txt`.

### Step 3: Run Browser Playtest & Fix Root Cause
Check `1440x900` and `390x844` with **0** console errors and **0** horizontal overflow:
- Assert `before -> input -> after` on every lesson, fault, Undo/Reset, Hint ladder, and challenge solve.
- Test `Cmd+K` dialog, `EN/VI` toggle, Light/Dark theme, and non-overlapping 3D/SVG pins.
- On failure, run `primer loop retry . --gate <name> --error "<msg>"` (max 3: `direct_fix -> alternative -> simplify -> halt`).

### Step 4: TEA 3-Dimension Verdict, Deferred Ledger & Archive
```bash
primer spec verify . --change <slug> --record-deferred
primer spec archive . --change <slug>
primer eval --skills-dir skills
primer loop keep . --change "<what>" --evidence "<proof>" --next "<next>"
```
Verdicts: `PASS` | `CONCERNS` (warnings logged to `.primer/deferred.jsonl`) | `WAIVED` (`--waive "<reason>"`) | `FAIL` (must fix). Stop all background preview servers afterward.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Chrome not found | Non-standard Chrome path | Export `CHROME_PATH` |
| `llms-txt` audit fails | Missing link list or SPA fallback | Ship `public/llms.txt` with `- [Title](url): desc` |
| `verdict: FAIL` | Incomplete `[ ]` task or spec error | Complete task or repair delta spec before archiving |
| Mutation blind spot in `eval` | Checker failed to catch planted defect | Fix validator logic immediately; never ignore |

## Anti-Patterns

- Do NOT trust a single Lighthouse run; always run median of 3.
- Do NOT confuse lab TBT with real-user INP; label lab vs field explicitly.
- Do NOT claim visual quality without opening rendered screenshots at `1440px` and `390px`.
- Do NOT ship with `P0` security/key/XSS failures waived silently.
- Do NOT leave background preview servers running after verification finishes.

## Examples

### Basic Example

```bash
primer audit http://127.0.0.1:4173 --runs 3 --categories performance,accessibility
```

### Advanced Example

Full **Fluent Orbit** gate: `primer check-design DESIGN.md`, `primer lint-ste src/content/lessons.json`, `primer verify-svg src/styles/tokens.css`, `primer audit http://127.0.0.1:4175 --runs 3` (`95/100/100/100/75`), Chrome QA at `1440x900` + `390x844`, `primer spec verify --record-deferred`, `primer spec archive`, and `primer loop finish`.
