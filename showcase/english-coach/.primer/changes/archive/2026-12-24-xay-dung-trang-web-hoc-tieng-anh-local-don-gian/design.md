# Design: xay-dung-trang-web-hoc-tieng-anh-local-don-gian

## Context
Greenfield, risk P1 (local data + AI). One learner, one Intel Mac (i9, 64 GB, no GPU for Ollama). Books stay where they are (`../`), 1.9 GB of PDFs.

## Goals / Non-Goals
- Goal: personal, book-grounded study loop (read → brief → practice → review) that works offline.
- Goal: zero install beyond what the machine already has (Python 3.13 + PyMuPDF + tesseract + Ollama).
- Non-Goal: multi-user, accounts, cloud hosting, mobile store apps.

## Decisions
- Stack: Python stdlib HTTP server + PyMuPDF + SQLite FTS5 + vanilla ES modules, no build step. Rejected single-file HTML (cannot render 1.9 GB PDFs or search 5k pages) and Vite/React (npm install + build for a one-user tool). Revisit if views exceed ~15 or a second learner appears.
- Loopback server instead of pure static + sql.js: PDF pages render on demand from the learner's own files; Host/Origin checks block DNS rebinding.
- OCR every page with tesseract and merge with the text layer: DK draws key example sentences as vector paths.
- Pure core (`coach/learner.py`: mastery ladder, SM-2, roadmap, daily plan; `coach/ai.py`: validation, grading) with unit tests; views stay thin.
- Retrieval-before-generation instead of a tool loop: small local models handle tools poorly; FTS hits are injected as `<untrusted>` data and only returned unit ids may be linked.
- Default model `gemma4:31b-cloud` (benchmark: ~2 s, valid JSON, no factual slips); `gemma4:e4b` offline fallback (~60–70 s per call on this CPU, weaker explanations).
- Two databases: `library.db` (rebuildable, read-only at runtime) and `learner.db` (personal, export/import).

## Risks / Trade-offs
- [OCR noise] → merged text marks OCR lines; prompts tell the model OCR may contain errors.
- [Cloud model needs internet + Ollama sign-in] → cached briefs/quizzes and local model fallback.
- [Answer-key mapping incomplete for Junior, Vocabulary Builder, Phrasal Verbs] → falls back to the start of the Answers section with a notice.
- [Speech recognition uses the browser vendor's service] → disclosed in the mic tooltip; TTS is on-device.
