# Proposal: move-english-coach-into-showcase-default-books-d

## Why
Move `english-coach` out of `~/Documents/study-english/Books` into `showcase/english-coach` while keeping 100% of learning content grounded in `~/Documents/study-english/Books`, and elevate pedagogy, offline reliability, SVG visuals, audio feedback, streaming controls, and mobile usability using the `primer` skill suite.

## What Changes
- Move `english-coach` into `showcase/english-coach` with `.gitignore` excluding local `.db`, cache, eval, and log artifacts.
- Default `BOOKS_DIR` in `coach/library.py`, `server.py`, `tools/build_library.py`, and `tools/eval_ai.py` to `~/Documents/study-english/Books` (with env-var override) and expose `books_status()` in `/api/health` and `/api/bootstrap`.
- Add `coach/offline.py` for 100% offline, book-grounded lesson briefs, 3-hint quizzes, and ESL heuristic writing checks when Ollama is unavailable and no cached AI result exists.
- Upgrade `coach/ai.py` to request and preserve 3-tier Socratic hints (`[:3]`).
- Upgrade `web/` with muted-by-default WebAudio + deterministic Juice (`feedback.js`), accessible 5-beat Khan Mastery Arc SVG and 14-day study chart SVG, global `Cmd+K` native `<dialog>` quick search, `AbortController` streaming Stop button, writing draft persistence, Undo/Reset/keyboard shortcuts, and mobile top bar reaching all 8 views.

## Capabilities
### New Capabilities
- `local-persistence`
### Modified Capabilities
- `learning-lab`

## Impact
- Zero-cost `$0/mo` local architecture preserved. All 21 PDF books in `~/Documents/study-english/Books` remain untouched.
