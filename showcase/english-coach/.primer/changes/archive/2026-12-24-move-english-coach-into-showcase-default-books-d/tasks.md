# Tasks: move-english-coach-into-showcase-default-books-d

## 1. Core Implementation
- [x] 1.1 Resolve `BOOKS_DIR` cleanly to `~/Documents/study-english/Books` in `coach/library.py`, `server.py`, `tools/build_library.py`, `tools/eval_ai.py`, and `start.command` — verify: `/api/health` reports `books_found: 21` and `/api/page/l1/14.jpg` returns JPEG
- [x] 1.2 Create pure-stdlib `coach/offline.py` and wire offline brief, 3-hint quiz, and writing fallbacks in `server.py`; upgrade `coach/ai.py` hints to `[:3]` — verify: unit tests cover offline fallbacks and 3-hint retention
- [x] 1.3 Create `web/js/feedback.js` (WebAudio + deterministic Juice) and upgrade `index.html`, `styles.css`, `core.js`, `app.js`, `unit.js`, `coach.js`, `views.js`, `llms.txt` — verify: SVGs, `Cmd+K`, Stop button, draft persistence, and mobile bar pass browser QA

## 2. Verification & Closeout
- [x] 2.1 Expand `tests/test_core.py` and update `DESIGN.md`, `docs/adr-001-architecture.md`, `README.md`, and root showcase READMEs — verify: all unit tests pass and `primer check-design` / `verify-svg` return `ok: true`
- [x] 2.2 Run Lighthouse median-of-3, desktop `1440x900` + mobile `390x844` browser QA, and `primer spec verify --record-deferred` — verify: budgets met and verdict is `PASS`
