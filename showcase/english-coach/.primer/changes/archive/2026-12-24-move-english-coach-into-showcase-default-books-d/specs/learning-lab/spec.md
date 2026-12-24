# Delta for learning-lab

## MODIFIED Requirements

### Requirement: Offline safety
The system MUST keep books, search, roadmap, review, lesson briefs, quizzes, and writing checks usable when no AI provider answers. If a unit lacks a cached AI brief or quiz, it SHALL generate book-grounded offline content from `library.db` with 3-tier Socratic hints.

#### Scenario: AI offline without a saved set
- **GIVEN** a unit with no cached AI brief or quiz
- **WHEN** the AI provider is unreachable and the learner requests a brief or practice quiz
- **THEN** the server returns book-grounded offline content flagged `offline_fallback: true` with 3 Socratic hints per quiz item

#### Scenario: AI offline during writing check
- **WHEN** the learner submits writing while the AI provider is unreachable
- **THEN** the server returns deterministic ESL heuristic feedback flagged `offline_fallback: true` without polluting the weak-skills error table

## ADDED Requirements

### Requirement: Interactive mastery feedback and navigation
The system SHALL render an accessible 5-beat Khan Mastery Arc SVG and a 14-day study goal SVG chart, provide a `Cmd+K` native `<dialog>` search across all 21 books, allow streaming AI responses to be aborted cleanly with a Stop button, support muted-by-default WebAudio and deterministic Juice cues, and expose all 8 views on mobile (`<= 760px`).

#### Scenario: Streaming chat abort
- **WHEN** the learner clicks Stop while the AI tutor is streaming a reply
- **THEN** the fetch is aborted cleanly and the partial response remains visible

#### Scenario: Mobile utility bar access
- **WHEN** the viewport width is `390px`
- **THEN** the mobile top bar exposes Search, Writing, Progress, and Theme controls with `>= 48px` tap targets and zero horizontal overflow
