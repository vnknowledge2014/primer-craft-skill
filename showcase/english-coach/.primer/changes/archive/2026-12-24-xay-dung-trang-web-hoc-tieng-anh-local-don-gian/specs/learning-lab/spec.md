# Delta for learning-lab

## Purpose
Let one Vietnamese learner study the 21 English for Everyone books on their own computer, with a personal roadmap, Khan-style mastery, spaced review and offline-safe practice.

## ADDED Requirements

### Requirement: Personal onboarding
The system SHALL ask at most four profile questions (level, goal, daily minutes, focus), one per screen, with a recommended default selected, and SHALL offer an optional 12-question placement check that suggests a level.

#### Scenario: Placement suggests a level
- **GIVEN** a new learner with no profile
- **WHEN** the learner answers 8 of 12 placement questions correctly
- **THEN** the level step preselects B1 and shows the score

### Requirement: Book-grounded units
The system MUST show every unit from all 21 books with its original page images, the matching practice-book unit, and the answer-key pages when the book has them.

#### Scenario: Course unit links to practice and answers
- **WHEN** the learner opens Level 3 unit 01
- **THEN** the page shows the course pages, a tab with the practice-book unit 01 and a tab with its answer pages

### Requirement: Personal roadmap and daily plan
The system SHALL build an ordered roadmap from the learner's level and goal, insert related grammar units, skip units already Proficient, and fit today's tasks into the learner's daily minutes.

#### Scenario: Daily plan respects the budget
- **GIVEN** a 30-minute goal, 2 due cards and no weak skills
- **WHEN** the learner opens Today
- **THEN** the plan lists the card review first and at most two new units

### Requirement: Mastery ladder
The system MUST move a unit through Attempted, Familiar, Proficient and Mastered only on verified results: Proficient needs at least 80% with zero hints; Mastered needs an interleaved challenge after Proficient. It MUST never lower a state.

#### Scenario: Hints block Proficient
- **WHEN** the learner scores 100% but used hints
- **THEN** the unit becomes Familiar, not Proficient

### Requirement: Spaced review and gap patching
The system SHALL turn every wrong answer into a review card, schedule cards with SM-2, and after two misses on the same skill SHALL link the matching grammar unit.

#### Scenario: Two misses suggest a grammar unit
- **WHEN** the learner misses two present-simple-negative questions
- **THEN** the result links Grammar Guide unit "The present simple negative"

### Requirement: Offline safety
The system MUST keep books, search, roadmap, review and saved practice sets usable when no AI provider answers.

#### Scenario: AI offline with a saved set
- **GIVEN** a unit with a saved practice set
- **WHEN** the AI provider is unreachable and the learner starts practice
- **THEN** the saved set opens with a short notice
