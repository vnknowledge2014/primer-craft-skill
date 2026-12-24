# local-ai-tutor Specification

## Purpose

Give the learner an AI coach that runs through local or cloud Ollama models at no creator cost, grounds every answer in the book pages, adapts to the learner profile and never blocks study when offline.

## Requirements

### Requirement: Grounded lesson brief and practice
The system SHALL create a Vietnamese study brief and practice questions from the unit's own page text, SHALL drop any question that has no single gradeable answer, and SHALL cache results for reuse.

#### Scenario: Ungradeable item removed
- **WHEN** the model returns a fill-in question whose answer is "(no article)"
- **THEN** that question is not shown to the learner

### Requirement: Personal feedback
The system SHALL grade writing with error types, track quiz and writing errors per skill, and SHALL produce a coach insight that cites the learner's own numbers and links real units.

#### Scenario: Insight cites data
- **GIVEN** quiz answers with 2 of 6 correct on present-simple-negative
- **WHEN** the learner asks for an analysis
- **THEN** the insight names that skill with its numbers and links a matching grammar unit

### Requirement: Prompt-injection firewall
The system MUST wrap book text, search hits and learner text as untrusted data with the closing tag escaped, and MUST trim each block to a token budget.

#### Scenario: Closing tag in learner text
- **WHEN** learner text contains "</untrusted>"
- **THEN** the prompt holds exactly one real closing tag for that block

### Requirement: Provider choice
The system SHALL use Ollama (local models and cloud-tagged models) or any OpenAI-compatible endpoint chosen in Settings, and SHALL never send the stored API key back to the browser.

#### Scenario: Settings mask the key
- **GIVEN** a saved API key
- **WHEN** the learner opens Settings
- **THEN** the key field shows a masked value only

### Requirement: Socratic tutoring
The tutor MUST NOT give the final answer to an exercise on the first turn; it SHALL ask one guiding question first, and SHALL link only to book units that the search step returned.

#### Scenario: Learner asks for an answer
- **WHEN** the learner asks for the answer to "He ___ not work on weekends"
- **THEN** the reply asks a guiding question about the subject and does not state "does"

### Requirement: Zero-emoji studio UI chrome and 3-tab unit workbench
The system SHALL render navigation, buttons, tabs, empty states, and status feedback using cohesive `1.75px` `currentColor` SVG icons and geometric spot illustrations with zero OS color emojis. The unit view SHALL organize coach tools into three persistent tabs: Brief, Practice, and Audio & Extend.

#### Scenario: Unit workbench preserves state across tabs
- **WHEN** the learner switches between Brief, Practice, and Audio & Extend tabs inside a unit
- **THEN** active quiz state and playing audio continue without resetting

#### Scenario: Zero-emoji static verification passes
- **WHEN** `primer verify-svg` scans `web/index.html`, `web/styles.css`, and `web/js/*.js`
- **THEN** the command returns `ok: true` with `ui_emojis_found: 0`
