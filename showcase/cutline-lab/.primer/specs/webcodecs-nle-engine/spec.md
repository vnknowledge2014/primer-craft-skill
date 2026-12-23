# webcodecs-nle-engine Specification

## Purpose

Provide a clean-room, client-side multi-track video editing engine running 100% in the browser with OPFS media storage, real-time WebGL2 shaders and transitions, WebAudio voice isolation and ducking, and downloadable MP4 or WebM video export.

## Requirements

### Requirement: Client-Side WebCodecs MP4 Export with WebM Fallback
The exporter MUST render clean-feed frames with shaders, keyframes, transitions, and word-timed captions into a downloadable `.mp4` via WebCodecs and `mp4-muxer`, falling back automatically to `MediaRecorder` `.webm` when H.264 WebCodecs encoding is unavailable.

#### Scenario: Rendering a downloadable video file locally
- **GIVEN** a valid timeline of one or more tracks exists in the studio
- **WHEN** the user clicks Export Video
- **THEN** the browser reports progress from `0%` to `100%` and outputs a non-empty downloadable `.mp4` or `.webm` file with zero server uploads

### Requirement: Real Media Import and OPFS Vault with Procedural Demo Footage
The engine MUST import local video, audio, and image files into Origin Private File System storage (with Blob fallback) and provide built-in procedural animated footage so editing and export work immediately offline.

#### Scenario: Exporting without external uploads
- **GIVEN** the user opens the studio with no local files imported yet
- **WHEN** the user plays or previews the timeline
- **THEN** animated procedural video and audio tracks render immediately at `16:9`, `9:16`, or `1:1` without network requests

### Requirement: Real-Time WebGL2 Color Grading, Transitions, and Cutout
The compositor SHALL render color LUTs, exposure, contrast, saturation, vignette, cut transitions, chroma key, and foreground cutout masks in real time using WebGL2 with automatic Canvas2D fallback.

#### Scenario: Applying a color LUT and dissolve transition
- **GIVEN** the live monitor displays the active timeline frame
- **WHEN** the user or AI Director applies a `teal-orange` or `noir` LUT and a `dissolve` transition
- **THEN** the preview frame updates immediately and clean-feed export frames preserve the same look without UI guides

### Requirement: WebAudio Voice Isolation and Sidechain Ducking
The audio mixer SHALL support real-time voice-isolation filtering and automatic music-bed ducking aligned with voiceover segments during playback.

#### Scenario: Enabling voice isolation and ducking during playback
- **GIVEN** both voiceover and music bed tracks exist on the timeline
- **WHEN** the user enables voice isolation and sidechain ducking
- **THEN** speech passes through high-pass/presence filtering while music volume ducks smoothly beneath spoken sections
