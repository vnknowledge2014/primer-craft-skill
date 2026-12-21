---
name: primer-verify
description: Closed-loop verification for interactive visual learning primers: runs STE copy lint, SVG geometry and WCAG contrast checks, Google Lighthouse median-of-3 audits with v13 budgets and Agentic Browsing checks, and desktop/mobile browser QA. Use before shipping or after edits to prove quality numerically and visually.
---

# Primer Verify — Measure, Fix, Re-Measure Quality Gate

Never guess that a primer is fast, accessible, or visually crisp. Run automated checks plus real browser renders, fix the root cause, and re-measure. Adapted from `lighthouse-skill` and `modern-web-guidance`.

## Prerequisites

- Built primer served locally (e.g., `http://127.0.0.1:4173`) via `vite preview` or static server.
- Rust CLI `primer` on `PATH` (`primer check-design`, `primer lint-ste`, `primer verify-svg`, `primer audit`, `primer loop`).
- Node.js 22+ (`npx`) + Google Chrome/Chromium (`CHROME_PATH` auto-detected on macOS/Linux/Windows) for `primer audit`.
- Read `references/lighthouse-budgets.md` for category targets and audit-to-fix mapping.

## Usage

### Step 1: Run Static `DESIGN.md`, STE Copy & SVG Gates

```bash
primer check-design DESIGN.md
primer lint-ste src/content/lessons.json
primer verify-svg dist/index.html src/styles/tokens.css
```

Resolve every missing section, token overflow, slop word, overlap, or contrast `< 4.5:1`.

### Step 2: Run Google Lighthouse Median-of-3 Audit

Start preview server (`npx vite preview --host 127.0.0.1 --port 4173 --strictPort`), then execute:

```bash
primer audit http://127.0.0.1:4173 --runs 3
```

Single runs swing 5–10 points; always use the median of 3 runs. Confirm targets:
- Performance `>= 90` (`LCP <= 2500 ms`, `CLS <= 0.1`, `TBT <= 300 ms`)
- Accessibility `>= 95`, Best Practices `>= 95`, SEO `>= 90`
- `/llms.txt` returns plain text (not SPA HTML fallback) for Agentic Browsing.

### Step 3: Fix One Root Cause and Re-Measure

Map failing audits using `references/lighthouse-budgets.md`, check modern native platform fixes via `npx -y modern-web-guidance@latest search`, rebuild, and re-run Step 2 to record the before/after delta.

### Step 4: Verify Live Playtest (`before -> input -> after`) & Log Pass

Check `1440x900` and `390x844` with **0** console errors:
- Assert `before -> action -> after` on every lesson, fault, Undo/Reset, Hint ladder, and challenge solve.
- Test `Cmd+K` dialog (single `Escape` close), `EN/VI` toggle, Light/Dark theme, and non-overlapping 3D pins.
- On any gate failure, run `primer loop retry . --gate <name> --error "<msg>"` (max 3 attempts: `direct_fix -> alternative -> simplify -> halt`).
- Record kept pass via `primer loop keep .` (or 5-gate `primer loop finish .`) and stop preview servers.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Chrome not found | Non-standard Chrome path | Export `CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` |
| `PROTOCOL_TIMEOUT` | Missing sandbox/shm flags | Script passes `--no-sandbox --disable-dev-shm-usage` automatically |
| `llms-txt` audit fails | SPA rewrite serves HTML for `/llms.txt` | Place real `public/llms.txt` text file |
| `unused-javascript` / high TBT | Heavy library loaded on initial paint | Lazy-load `three` on 3D lessons only |

## Anti-Patterns

- Do NOT trust a single Lighthouse run; always run median of 3.
- Do NOT confuse lab TBT with real-user INP; note lab vs field explicitly.
- Do NOT claim visual quality without opening actual rendered screenshots at `1440px` and `390px`.
- Do NOT skip `llms.txt`, `<noscript>` syllabus, or `<meta name="description">` on interactive apps.
- Do NOT leave background preview servers running after verification finishes.

## Examples

### Basic Example

```bash
primer audit http://127.0.0.1:4173 --runs 3 --categories performance,accessibility
```

### Advanced Example

Full **Horology Lab** gate: run `npm run build`, `primer lint-ste`, `primer verify-svg`, `primer audit` (all 5 categories incl. `agentic-browsing`), record median scores in `VERIFICATION_REPORT.md`, then confirm all 5 interactive lessons, 3D exploded view, and mobile layout in Chrome.
