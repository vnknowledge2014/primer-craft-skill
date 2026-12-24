# learning-lab Specification

## Purpose

Let one Vietnamese learner study the 21 English for Everyone books on their own computer, with a personal roadmap, Khan-style mastery, spaced review and offline-safe practice.

## Requirements

### Requirement: Book-grounded units
The system MUST show every unit from all 21 books with its original page images, the matching practice-book unit, and the answer-key pages when the book has them.

#### Scenario: Course unit links to practice and answers
- **WHEN** the learner opens Level 3 unit 01
- **THEN** the page shows the course pages, a tab with the practice-book unit 01 and a tab with its answer pages

### Requirement: Mastery ladder
The system MUST move a unit through Attempted, Familiar, Proficient and Mastered only on verified results: Proficient needs at least 80% with zero hints; Mastered needs an interleaved challenge after Proficient. It MUST never lower a state.

#### Scenario: Hints block Proficient
- **WHEN** the learner scores 100% but used hints
- **THEN** the unit becomes Familiar, not Proficient

### Requirement: Offline safety
The system MUST keep books, search, roadmap, review, lesson briefs, quizzes, and writing checks usable when no AI provider answers. If a unit lacks a cached AI brief or quiz, it SHALL generate book-grounded offline content from `library.db` with 3-tier Socratic hints.

#### Scenario: AI offline without a saved set
- **GIVEN** a unit with no cached AI brief or quiz
- **WHEN** the AI provider is unreachable and the learner requests a brief or practice quiz
- **THEN** the server returns book-grounded offline content flagged `offline_fallback: true` with 3 Socratic hints per quiz item

#### Scenario: AI offline during writing check
- **WHEN** the learner submits writing while the AI provider is unreachable
- **THEN** the server returns deterministic ESL heuristic feedback flagged `offline_fallback: true` without polluting the weak-skills error table

### Requirement: Personal onboarding
The system SHALL ask at most four profile questions (level, goal, daily minutes, focus), one per screen, with a recommended default selected, and SHALL offer an optional 12-question placement check that suggests a level.

#### Scenario: Placement suggests a level
- **GIVEN** a new learner with no profile
- **WHEN** the learner answers 8 of 12 placement questions correctly
- **THEN** the level step preselects B1 and shows the score

### Requirement: Personal roadmap and daily plan
The system SHALL build an ordered roadmap from the learner's level and goal, insert related grammar units, skip units already Proficient, and fit today's tasks into the learner's daily minutes.

#### Scenario: Daily plan respects the budget
- **GIVEN** a 30-minute goal, 2 due cards and no weak skills
- **WHEN** the learner opens Today
- **THEN** the plan lists the card review first and at most two new units

### Requirement: Spaced review and gap patching
The system SHALL turn every wrong answer into a review card, schedule cards with SM-2, and after two misses on the same skill SHALL link the matching grammar unit.

#### Scenario: Two misses suggest a grammar unit
- **WHEN** the learner misses two present-simple-negative questions
- **THEN** the result links Grammar Guide unit "The present simple negative"

### Requirement: Interactive mastery feedback and navigation
The system SHALL render an accessible 5-beat Khan Mastery Arc SVG and a 14-day study goal SVG chart, provide a `Cmd+K` native `<dialog>` search across all 21 books, allow streaming AI responses to be aborted cleanly with a Stop button, support muted-by-default WebAudio and deterministic Juice cues, and expose all 8 views on mobile (`<= 760px`).

#### Scenario: Streaming chat abort
- **WHEN** the learner clicks Stop while the AI tutor is streaming a reply
- **THEN** the fetch is aborted cleanly and the partial response remains visible

#### Scenario: Mobile utility bar access
- **WHEN** the viewport width is `390px`
- **THEN** the mobile top bar exposes Search, Writing, Progress, and Theme controls with `>= 48px` tap targets and zero horizontal overflow
