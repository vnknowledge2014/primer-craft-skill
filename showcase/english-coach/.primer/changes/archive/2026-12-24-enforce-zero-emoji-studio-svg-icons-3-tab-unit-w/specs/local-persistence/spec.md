# Delta for local-persistence

## ADDED Requirements

### Requirement: Local book audio scanning and HTTP Range streaming
The system SHALL scan `AUDIO_DIR` (default `~/Documents/study-english/Books/Audio/<book_id>/`) for `.mp3`, `.m4a`, `.wav`, and `.ogg` files, match tracks to unit numbers safely, reject path traversal, and stream audio with HTTP `Range` (`206 Partial Content`) support for seeking and A–B shadowing loops.

#### Scenario: Range request returns partial audio bytes
- **WHEN** the client sends `Range: bytes=0-15` to `/api/audio/<book_id>/<file>`
- **THEN** the server responds with HTTP `206`, `Accept-Ranges: bytes`, and exactly 16 bytes

#### Scenario: Traversal path is rejected
- **WHEN** a client requests `/api/audio/l1/../../secret.mp3`
- **THEN** the server rejects the request with HTTP `404`
