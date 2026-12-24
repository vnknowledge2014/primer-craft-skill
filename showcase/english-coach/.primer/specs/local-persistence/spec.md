# local-persistence Specification

## Purpose

Keep `english-coach` decoupled from the PDF folder location while keeping 100% of book data grounded in `~/Documents/study-english/Books` and preventing local databases from entering Git.

## Requirements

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

### Requirement: Local book audio scanning and HTTP Range streaming
The system SHALL scan `AUDIO_DIR` (default `~/Documents/study-english/Books/Audio/<book_id>/`) for `.mp3`, `.m4a`, `.wav`, and `.ogg` files, match tracks to unit numbers safely, reject path traversal, and stream audio with HTTP `Range` (`206 Partial Content`) support for seeking and A–B shadowing loops.

#### Scenario: Range request returns partial audio bytes
- **WHEN** the client sends `Range: bytes=0-15` to `/api/audio/<book_id>/<file>`
- **THEN** the server responds with HTTP `206`, `Accept-Ranges: bytes`, and exactly 16 bytes

#### Scenario: Traversal path is rejected
- **WHEN** a client requests `/api/audio/l1/../../secret.mp3`
- **THEN** the server rejects the request with HTTP `404`
