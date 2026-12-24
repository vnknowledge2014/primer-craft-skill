---
name: primer-platforms
user-invocable: false
description: Ship one pure-core interactive learning app across 5 targets: Web/PWA ($0 default), Chat-Lite single-file HTML, Desktop (Tauri v2 Rust ~5 MB, no Ollama CORS), Mobile (PWA-first then Capacitor/Tauri v2 Mobile), and Smart TV 10-foot UI (D-pad spatial nav for Android TV, LG webOS, Samsung Tizen; honest Flutter branch for Apple TV tvOS). Uses normalized ActionIntent input mapping.
---

# Primer Platforms — One Pure Core, Five Learning Shells

Write simulation math, bilingual content, and input semantics **once** as a DOM-free core, then mount thin platform shells only when users need them.

## Prerequisites

- Pure domain model (`src/model/<topic>Model.js`) from `primer-architect`.
- Zero-cost default confirmed via `primer-zero-cost`.
- Read `references/platform-shells-and-tv-dpad.md` before configuring Tauri, Mobile, or Smart TV targets.

## Usage

### Step 1: Isolate the Core Behind `ActionIntent`

Never scatter raw mouse, touch, or keyboard listeners inside physics code. Map every input source to 8 shared intents:
`NEXT` | `PREV` | `ADJUST_UP` | `ADJUST_DOWN` | `CONFIRM` | `UNDO` | `HINT` | `RESET`

This single contract drives Web mouse/keyboard, Mobile touch/swipe, and Smart TV D-pad remote without rewriting lesson logic.

### Step 2: Pick the Right Shell (Start Lightest!)

1. **Web / PWA (Default — $0/mo)**: Responsive desktop + mobile + Service Worker offline cache. Ship this first for 95% of projects.
2. **Chat-Lite (Single-File HTML — $0)**: Self-contained `.html` generated via `primer pack-chat` workflows for non-tech ChatGPT/Claude/Gemini users (double-click to open, zero build tools).
3. **Desktop (Tauri v2 — Rust Shell, $0)**: Wraps the web build in `~5 MB` (20x smaller than Electron) with **native localhost Ollama (zero CORS)** and SQLite; Tier L/XL CPU-heavy apps can write `crates/core` once (native Tauri + `.wasm` Worker).
4. **Mobile (PWA First -> Capacitor / Tauri v2 Mobile)**: Validate via installable PWA at `$0` first (skip the `$99/yr` Apple Developer fee until traction). Only wrap natively when store presence, push, or haptics are required (`>= 48px` touch targets, `env(safe-area-inset-*)`).
5. **Smart TV (10-Foot UI & D-Pad)**:
   - Apply `5%` overscan safe margin (`padding: 5vh 5vw`), body font `>= 24px`, `4px` high-contrast focus ring, zero hover dependencies, and full `Arrow` + `Enter` + `Back` spatial navigation.
   - **LG webOS & Samsung Tizen**: native HTML5 packaging of the web build.
   - **Android TV**: WebView wrapper or Flutter.
   - **Apple TV (`tvOS`) — Honest Branch**: `tvOS` does **NOT** support `WKWebView`! Tauri v2 and Capacitor CANNOT wrap web UIs on Apple TV. Branch to **Flutter** reusing the exact JSON content and state test vectors from the Pure Core.

### Step 3: Validate Platform Constraints Early

Run `primer plan --prompt "..."` — if the prompt mentions `tvOS` or `Apple TV`, it automatically emits the Flutter branch warning so agents never generate broken WebView configs.

## Error Handling

| Error | Cause | Fix |
|-------|-------|-----|
| Blank or rejected `tvOS` build | Tried wrapping HTML in `WKWebView` | Switch Apple TV target to Flutter sharing Pure Core JSON |
| Text clipped on TV edges | Missing overscan margin | Add `padding: 5vh 5vw` (`5%` safe zone) |
| Remote D-pad gets trapped | `hover`-only menus or missing `tabindex` | Give all controls explicit roving focus + `4px` focus ring |
| Tiny buttons on phones | Reused desktop `32px` controls | Enforce `min-height: 48px` + `env(safe-area-inset-bottom)` |

## Anti-Patterns

- Do NOT claim Tauri v2 or Capacitor deploys HTML5 apps to Apple TV (`tvOS`).
- Do NOT wrap a simple primer in a `120 MB` Electron shell when Tauri v2 (`~5 MB`) or PWA works better.
- Do NOT require drag-and-drop or hover tooltips on Smart TV or mobile touch lessons.
- Do NOT duplicate lesson prose per platform; compile from one bilingual JSON source.
- Do NOT ship 3D heavy WebGL shaders onto low-power TVs without a 2D SVG fallback.

## Examples

### Basic Example

An interactive fractions lab starts as a `$0` Web/PWA with `ActionIntent`, so parents install it on iPad/Android home screens immediately with `48px` tap targets and zero app-store fees.

### Advanced Example

A local-first coding lab ships simultaneously as: (1) `$0` Cloudflare Pages Web/PWA, (2) `~5 MB` Tauri v2 Desktop app calling local Ollama with zero CORS friction, and (3) LG webOS / Android TV 10-foot quiz view using `Arrow` D-pad navigation (plus a documented Flutter track if Apple TV `tvOS` is added later).
