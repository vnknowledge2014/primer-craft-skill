# Delta for local-persistence

## Purpose
Keep `english-coach` decoupled from the PDF folder location while keeping 100% of book data grounded in `~/Documents/study-english/Books` and preventing local databases from entering Git.

## ADDED Requirements

### Requirement: Default external books directory resolution
The system SHALL resolve `BOOKS_DIR` from the `BOOKS_DIR` environment variable if set, otherwise `~/Documents/study-english/Books` when present, falling back to the app parent directory. Health and bootstrap endpoints SHALL report `books_dir`, `books_found`, `books_total`, and `missing_books`.

#### Scenario: Moved showcase app finds all 21 PDFs
- **GIVEN** the app resides in `showcase/english-coach` with no `BOOKS_DIR` env var
- **WHEN** the server starts and responds to `/api/health`
- **THEN** `books_dir` resolves to `~/Documents/study-english/Books`, `books_found` equals `21`, and `/api/page/l1/14.jpg` returns a valid JPEG

### Requirement: Draft persistence and clean repository hygiene
The system SHALL persist unfinished writing drafts in `localStorage` across reloads and ignore local `.db`, cache, backup, eval, and log files in `.gitignore`.

#### Scenario: Writing draft survives reload
- **WHEN** the learner types into the Writing editor and reloads before checking
- **THEN** the saved draft text is restored automatically
