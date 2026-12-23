## REMOVED Requirements

### Requirement: Authenticated Loopback Bridge to Concat Desktop
**Reason**: Cutline Lab v2.0 runs as a 100% standalone in-browser Web NLE with no dependency on a local desktop editor or TCP loopback bridge.
**Migration**: Execute all edits, previews, captions, effects, and MP4/WebM exports natively in the browser through the in-browser tool bus, WebGL2 compositor, OPFS vault, and WebCodecs exporter.

## ADDED Requirements

### Requirement: Direct Sixteen-Tool and Vision Frame Editing
The AI Director MUST execute edits directly against the browser timeline via a unified 16-tool contract and SHALL support attaching a live rendered preview frame PNG for vision-aware `gemma4:31b-cloud` editing.

#### Scenario: Vision-guided AI edit applied as one undo step
- **GIVEN** the live canvas renders a frame with `preview_frame` Vision enabled
- **WHEN** the user requests a grading, framing, caption, or cut edit from the AI Director
- **THEN** the harness attaches a base64 PNG frame, parses the returned tool batch, and applies it atomically with one Undo restoring the prior state
