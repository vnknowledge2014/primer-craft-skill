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

### Requirement: Authenticated Loopback Bridge to Concat Desktop
The optional local Rust bridge MUST bind strictly to `127.0.0.1`, validate loopback origins, and send an `auth` JSON-RPC frame using a runtime-provided token before forwarding commands.

#### Scenario: Rejecting a non-loopback origin or missing token
- **GIVEN** the optional bridge receives a request with a foreign `Origin` header or no runtime token
- **WHEN** the bridge validates the request
- **THEN** the bridge refuses to forward the command and returns no stored secret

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
