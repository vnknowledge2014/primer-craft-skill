# timeline-editor-sim Specification

## Purpose

Provide an interactive, non-destructive multi-track video editing simulator aligned with Concat project files, keyboard shortcuts, Undo batches, safe-zone overlays, and 4 progressive Cut Bench mastery cases.

## Requirements

### Requirement: Aspect Ratio Safe Zones and Word-Timed Captions
The simulator SHALL let learners switch between `16:9` and `9:16` frame previews and verify whether word-timed captions remain inside the active safe zone.

#### Scenario: Switching to vertical 9:16 safe-zone review
- **GIVEN** a lesson preview displaying a caption overlay
- **WHEN** the learner switches the canvas aspect ratio from `16:9` to `9:16`
- **THEN** the frame monitor updates its safe-zone boundary and reports caption safe-zone compliance immediately

### Requirement: Non-Destructive Multi-Track Editing and Exact Undo
The simulator MUST represent edits on separate video and audio lanes (`V2`, `V1`, `A1`, `A2`) using source offsets without mutating media metadata, and MUST restore prior states via Undo.

#### Scenario: Splitting and undoing a clip at the playhead
- **GIVEN** a clip on `V1` spanning from `0.0s` to `8.0s` and playhead at `3.0s`
- **WHEN** the learner triggers Split at Playhead
- **THEN** two adjacent clips exist sharing the cut boundary at `3.0s` with continuous source offsets
- **AND** triggering Undo restores the original single clip exactly

### Requirement: Progressive Cut Bench Challenges and Hint Ladder
The simulator SHALL provide four escalating Cut Bench challenges with live telemetry, deterministic star ratings from 1 to 3, and a three-tier progressive Hint ladder.

#### Scenario: Solving the opening hook challenge with hints
- **GIVEN** Case 1 loads with intro dead air greater than `0.5s`
- **WHEN** the learner opens Hint 1 through Hint 3 and trims dead air below `0.5s`
- **THEN** the challenge check passes with a star rating between `1` and `3`
- **AND** mastery progress persists inside local browser storage across reloads

### Requirement: Real Concat Project and JSON-RPC Export
The simulator SHALL emit valid Concat `version: 1` project JSON and newline-delimited JSON-RPC 2.0 commands for user edits so learners can inspect or replay timelines in Concat.

#### Scenario: Inspecting exported Concat artifacts
- **GIVEN** a timeline edited with a trim, J-cut offset, or keyframe
- **WHEN** the learner opens or downloads the Concat export artifacts
- **THEN** the exported JSON includes `video`, `tracks`, `media`, `clips`, and `timelines` fields
- **AND** the JSON-RPC log records matching edit commands in execution order
