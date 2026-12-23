# concat-ai-director Specification

## Purpose

Enable safe, local-first AI editing direction powered by Ollama `gemma4:31b-cloud` with strict untrusted-input wrapping, mandatory offline fallback, BYOK proxy allowlisting, and optional authenticated loopback bridging to Concat.

## Requirements

### Requirement: Allowlisted Edge Proxy Without Caching
Any optional cloud proxy route MUST forward only the five permitted inference paths and MUST disable caching while forwarding only the learner's authorization header.

#### Scenario: Requesting a disallowed proxy path
- **GIVEN** a request targeting a path outside the five allowlisted endpoints
- **WHEN** the proxy handles the request
- **THEN** the proxy rejects the request with HTTP `403` and `Cache-Control: no-store`

### Requirement: Four-Mode Zero-API AI Director Provider Matrix
The application MUST support local Ollama (`gemma4:31b-cloud`), an allowlisted BYOK same-origin edge proxy, an OpenAI-compatible gateway, and a deterministic offline director without bundling creator API keys.

#### Scenario: Using the AI Director while offline
- **GIVEN** no local Ollama daemon or cloud endpoint is reachable
- **WHEN** the learner submits a natural-language editing request in English or Vietnamese
- **THEN** the offline deterministic director returns a previewable batch of timeline edits
- **AND** applying the batch updates the timeline as one undoable action

### Requirement: Prompt-Injection Firewall and Tool Round Limit
The AI harness SHALL wrap untrusted text payloads with escaped boundary tags, trim payloads to a token budget, and limit tool-calling loops to five rounds maximum.

#### Scenario: Handling malicious closing tags in user text
- **GIVEN** an input payload containing a literal `</untrusted>` sequence
- **WHEN** the payload is wrapped for model context
- **THEN** the closing tag is neutralized so prompt boundaries remain intact

### Requirement: Direct Sixteen-Tool and Vision Frame Editing
The AI Director MUST execute edits directly against the browser timeline via a unified 16-tool contract and SHALL support attaching a live rendered preview frame PNG for vision-aware `gemma4:31b-cloud` editing.

#### Scenario: Vision-guided AI edit applied as one undo step
- **GIVEN** the live canvas renders a frame with `preview_frame` Vision enabled
- **WHEN** the user requests a grading, framing, caption, or cut edit from the AI Director
- **THEN** the harness attaches a base64 PNG frame, parses the returned tool batch, and applies it atomically with one Undo restoring the prior state
