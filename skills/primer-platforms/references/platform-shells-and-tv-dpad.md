# Platform Shells & Smart TV 10-Foot UI Reference

## 1. Shared `ActionIntent` Mapping Table

| Intent | Desktop Keyboard | Mouse | Mobile Touch | Smart TV Remote |
|---|---|---|---|---|
| `NEXT` | `ArrowRight` / `J` | Next button | Swipe left / Tap | D-pad Right |
| `PREV` | `ArrowLeft` / `K` | Prev button | Swipe right / Tap | D-pad Left |
| `ADJUST_UP` | `ArrowUp` / `+` | Slider + | Stepper `+` | D-pad Up |
| `ADJUST_DOWN` | `ArrowDown` / `-` | Slider - | Stepper `-` | D-pad Down |
| `CONFIRM` | `Enter` / `Space` | Click | Tap | Select / OK |
| `UNDO` | `Ctrl+Z` / `Cmd+Z` | Undo button | Undo chip | Yellow / Undo key |
| `HINT` | `H` | Hint button | Hint chip | Blue / Info key |
| `RESET` | `R` | Reset button | Reset chip | Back (long/confirm) |

## 2. Smart TV Platform Reality Matrix

| TV OS | HTML5 / WebView? | Recommended Path |
|---|---|---|
| **LG webOS** | Yes (native Chromium app) | Package static web build directly |
| **Samsung Tizen** | Yes (native WGT web app) | Package static web build directly |
| **Android TV / Google TV** | Yes (WebView) or Flutter | WebView thin shell or Flutter |
| **Apple TV (`tvOS`)** | **NO (`WKWebView` unavailable)** | **Flutter** native app reusing Pure Core JSON + test vectors |

## 3. 10-Foot Readability Tokens (TV CSS)
- Overscan safe zone: `padding: 5vh 5vw`.
- Base body text: `>= 24px` (titles `40–56px`).
- Focus ring: `outline: 4px solid var(--accent); outline-offset: 4px;`.
- Max interactive items per row: `3–4` large tiles (`min-height: 72px`).
- Disable heavy WebGL/3D by default on TV GPUs; fall back cleanly to crisp 2D SVG schematics.

## 4. Tauri v2 Desktop Advantage for Local AI
When bundled via Tauri v2 (Rust shell, ~5 MB), route Ollama calls through a tiny Rust command or allowlisted HTTP client (`http://127.0.0.1:11434`). Learners never have to configure `OLLAMA_ORIGINS="*"`.
