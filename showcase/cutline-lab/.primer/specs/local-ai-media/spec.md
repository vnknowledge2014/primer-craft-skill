# local-ai-media Specification

## Purpose

Deliver optional, lazy-loaded on-device AI media capabilities—Whisper word-timed auto-captions and ONNX WebGPU background cutout—without inflating initial page load or blocking offline editing.

## Requirements

### Requirement: Lazy Local ONNX Background Cutout With Chroma Fallback
The application MUST load ONNX background-removal weights strictly on explicit user action and SHALL keep real-time WebGL2 chroma key available instantly offline.

#### Scenario: Switching between chroma key and AI cutout
- **GIVEN** the user opens the Color, Transitions, and Cutout controls
- **WHEN** the user enables chroma key mode
- **THEN** matching background pixels key out immediately in real time without fetching ML model files

### Requirement: Lazy Local Whisper Auto-Captions With Offline Aligner Fallback
The application MUST load Whisper speech-to-text strictly on explicit user action, prefer WebGPU with WASM fallback, and provide an instant offline speech-energy word aligner and SRT import/export.

#### Scenario: Aligning captions offline without downloading models
- **GIVEN** the user has not downloaded the Whisper model
- **WHEN** the user triggers fast offline auto-captions or imports an `.srt` file
- **THEN** word-timed caption cues update immediately on the timeline and frame monitor without network access
