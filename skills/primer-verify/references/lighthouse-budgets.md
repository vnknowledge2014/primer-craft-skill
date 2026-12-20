# Lighthouse v13 Budgets & Audit-to-Fix Reference

## 1. Category Targets for Interactive Primers
| Category | Minimum Target | Notes |
|---|---|---|
| **Performance** | `>= 90` | Mobile simulated throttling (default) |
| **Accessibility** | `>= 95` | Target `100` on static shell + SVG `<title>`/`<desc>` |
| **Best Practices** | `>= 95` | Clean console, valid charset, modern APIs |
| **SEO** | `>= 90` | `<meta name="description">`, `<noscript>` syllabus, valid title |
| **Agentic Browsing** (v13.6+) | Informational | Check `agent-accessibility-tree`, `llms-txt`, `cumulative-layout-shift` |

## 2. Core Web Vitals Weights (Lighthouse v13.x)
| Metric | Weight | Budget Target |
|---|---|---|
| Total Blocking Time (`TBT`, lab proxy for INP) | **30%** | `<= 300 ms` |
| Largest Contentful Paint (`LCP`) | **25%** | `<= 2500 ms` |
| Cumulative Layout Shift (`CLS`) | **25%** | `<= 0.1` |
| First Contentful Paint (`FCP`) | **10%** | `<= 1800 ms` |
| Speed Index (`SI`) | **10%** | `<= 3400 ms` |

## 3. Audit-to-Fix Mapping
| Failing Audit | Root Cause in Primers | Fix |
|---|---|---|
| `largest-contentful-paint` | Eager Three.js or blocking fonts | Make Lesson 1 inline 2D SVG; lazy `import('three')`; `font-display: swap` |
| `total-blocking-time` | Heavy startup physics or DOM thrash | Compute only active step; defer shader warmup to 3D tab open |
| `cumulative-layout-shift` | Unsized SVG/canvas or late font swap | Give explicit `aspect-ratio` / `min-height` on stage & `viewBox` on SVG |
| `color-contrast` | Faint muted labels on warm cream | Run `verify_primer_svg.py` and keep every text token `>= 4.5:1` |
| `svg-img-alt` / `image-alt` | Inline SVG missing accessible name | Add `role="img"`, `aria-labelledby`, `<title>` first, `<desc>` |
| `llms-txt` | Missing file or SPA HTML returned | Add plain Markdown `public/llms.txt` summarizing lessons and URLs |
| `agent-accessibility-tree` | Icon-only buttons missing labels | Add `aria-label` on icon buttons, native `<dialog>`, ARIA tab roles |
| `errors-in-console` | Missing favicon or WebGL error | Ship `public/favicon.svg` and wrap WebGL init in `try/catch` |

## 4. Lab vs Field Reminder
Lighthouse measures **synthetic lab** load on one emulated device. Note real-user variance (`±5–10` pts per single run → always take the **median of 3**). Real-user INP requires field telemetry (`web-vitals` / CrUX).
