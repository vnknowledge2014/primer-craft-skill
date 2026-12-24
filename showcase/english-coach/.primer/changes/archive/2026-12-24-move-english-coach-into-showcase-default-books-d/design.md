# Design: move-english-coach-into-showcase-default-books-d

## Context
`english-coach` moved from `~/Documents/study-english/Books/english-coach` to `showcase/english-coach` (`brownfield`, `P2`). All 21 PDFs remain untouched inside `~/Documents/study-english/Books`.

## Goals / Non-Goals
- Goal: Decouple app location from `BOOKS_DIR`, guarantee 100% offline book-grounded learning without Ollama, and deliver `primer` skill upgrades (3-tier Socratic hints, 5-beat SVG arc, 14-day SVG chart, `Cmd+K` dialog, `AbortController` Stop, WebAudio/Juice, mobile top bar).
- Non-Goal: Rebuilding into Vite/React, moving the 1.9 GB PDF corpus, or committing `.db`/cache artifacts to Git.

## Decisions
- `resolve_books_dir(app_dir)` centralizes PDF path lookup for `server.py`, `tools/build_library.py`, and `tools/eval_ai.py`.
- `coach/offline.py` stays pure Python stdlib and validates every generated quiz item through `ai.clean_quiz`.
- Offline writing checks do not insert heuristic errors into `learner.db`'s `errors` table.
- WebAudio starts muted (`localStorage.sound === '1'`) and creates `AudioContext` strictly inside user gesture handlers.

## Risks / Trade-offs
- [Sparse OCR units] -> `offline_quiz` synthesizes grounded title/vocabulary MCQ items if extracted prose yields fewer than 3 items.
- [Mobile header crowding] -> Mobile utility bar uses concise `48px` icon buttons with `aria-label`s.
