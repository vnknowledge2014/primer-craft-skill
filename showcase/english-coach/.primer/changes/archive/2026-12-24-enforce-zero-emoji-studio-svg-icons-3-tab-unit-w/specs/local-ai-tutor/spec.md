# Delta for local-ai-tutor

## ADDED Requirements

### Requirement: Zero-emoji studio UI chrome and 3-tab unit workbench
The system SHALL render navigation, buttons, tabs, empty states, and status feedback using cohesive `1.75px` `currentColor` SVG icons and geometric spot illustrations with zero OS color emojis. The unit view SHALL organize coach tools into three persistent tabs: Brief, Practice, and Audio & Extend.

#### Scenario: Unit workbench preserves state across tabs
- **WHEN** the learner switches between Brief, Practice, and Audio & Extend tabs inside a unit
- **THEN** active quiz state and playing audio continue without resetting

#### Scenario: Zero-emoji static verification passes
- **WHEN** `primer verify-svg` scans `web/index.html`, `web/styles.css`, and `web/js/*.js`
- **THEN** the command returns `ok: true` with `ui_emojis_found: 0`
