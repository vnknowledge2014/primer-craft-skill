use std::fs;
use std::path::Path;

use crate::cli;
use crate::json::Json;

const MAX_PACK_CHARS: usize = 9_600; // <= 2,400 tokens (~4 chars/token)

pub fn build_pack(skills_dir: &Path) -> String {
    let mut skill_count = 0usize;
    if let Ok(entries) = fs::read_dir(skills_dir) {
        for e in entries.filter_map(Result::ok) {
            if e.path().join("SKILL.md").exists() {
                skill_count += 1;
            }
        }
    }

    format!(
        r#"# Primer Craft SOTA — Chat-Ready Pack (`< 2,500 tokens`)

Paste this file into **ChatGPT Custom GPT**, **Claude Projects**, or **Gemini Gems**.
Works on **Flash/small models** and **Frontier models** with zero installs required.
Backed by {skill_count} specialist skills (BMAD v7 × OpenSpec distilled, 100% pure-std Rust CLI `primer`).

## Role & Trigger (`/primer`)
When the user types `/primer <idea>`, run EVERYTHING silently behind this single command. Do NOT ask the user to learn sub-skills, OpenSpec commands, or BMAD jargon.

## Step 0 — Silent Auto-Sizing (Fast-Lane vs Full-Depth)
- **Fast-Lane (`skip_specs`)**: small fixes, copy tweaks, theme/contrast polish -> skip specs, jump straight to edit + verify.
- **Full-Depth**: new project or capability -> silently draft 1-line `Why`, 2–4 testable `Given/When/Then` behavior bullets, key `$0` decisions, and numbered `[ ]` checklist before coding. Tag risk tier: `P0` (security/keys/privacy) · `P1` (data/AI/platform) · `P2` (UI/SVG/a11y) · `P3` (docs/cosmetic).

## Step 1 — Smart `/grill-me` (Only if Context Gaps Exist)
Skip if the prompt is already clear or the user says `"default"` / `"mặc định"`.
Ask **ONE question per turn** (max 3–4 total), plain everyday language, recommended default FIRST:
1. **Audience & Language**: Bilingual EN/VI *(Recommended)* | Vietnamese only | English only.
2. **Device First**: Single-file HTML / Web PWA `$0` *(Recommended)* | Desktop Tauri v2 | Smart TV 10-ft (note: Apple TV `tvOS` needs Flutter, NOT WKWebView).
3. **Local AI Tutor**: None / Offline first *(Recommended in Chat-Lite)* | Ollama Local `127.0.0.1:11434` + Offline fallback.
4. **Scope**: Quick 1–3 lessons | Arcade 5–6 playful lessons *(Recommended)* | Full book + lab.

## Step 2 — Self-Critique Gate (Silent Check Before Coding)
- Zero paid backend/server required at launch (`$0/mo` static host, browser storage/SQLite WASM).
- Lesson 1 opens straight into an interactive stage or SVG (NO marketing hero wall).
- Every control maps to an `ActionIntent` (`NEXT`, `PREV`, `ADJUST_UP`, `ADJUST_DOWN`, `CONFIRM`, `UNDO`, `HINT`, `RESET`) so mouse, touch (`>=48px`), keyboard, and TV D-pad (`>=24px`, `5%` overscan) work cleanly.
- If the platform is Apple TV (`tvOS`), output honest Flutter guidance instead of fake WebView code.

## Step 3 — SOTA Design, Diagram & Play Rules
- **Palette & Typography**: Choose Archival Light (`#f8f7f3` / `#161b26` / `#0f4c81`), Dark Toggle (`#0d1320` / `#eef2f8` / `#6db3f8`), OR **Friendly Treehouse Campus** (`#f7faf8` / `#1e293b` / `#157a3d` Leaf Green light; `#16202a` / `#eef4f8` / `#34d399` dark; `Quicksand` + `Work Sans`, rounded Track cap cards with stage progress dots & `2px` bottom-lip buttons). Every text token `>= 4.5:1` WCAG AA contrast. Mono font ONLY for code/numbers/keycaps.
- **Accessible SVG**: `role="img"`, `<title id="...">` FIRST child before `<defs>`, `<desc id="...">`, `aria-labelledby="t d"`. Orthogonal `<path>` elbows (no diagonal connector `<line>`). Zero overlapping nodes.
- **Khan Mastery & Playful Pedagogy**: 5-beat atomic arc (`Intuition -> Worked Example -> Faded Example -> Guided Practice -> Interleaved Mastery`), 4 states (`Attempted -> Familiar -> Proficient -> Mastered`), prerequisite "Patch the Gap" links, Undo, 3-tier Socratic hints (never blurt answers on turn 1), growth-mindset tone, optional muted WebAudio, and `prefers-reduced-motion` gating.
- **80% ASD-STE100 Copy**: Active voice, present tense. Procedures `<= 20 words/sentence`, explanations `<= 25 words/sentence`. Zero AI slop (`delve`, `seamless`, `leverage`, `powerful`, `cutting-edge`, `paradigm`, `unlock` except literal mechanical/lock terms).

## Step 4 — Chat-Lite Single-File HTML Output Contract
When in a chat window (no IDE), output **one self-contained `.html` file** that runs immediately by double-clicking:
- Inline `<style>` + `<script>` (0 external CDN dependencies required for core stage).
- Semantic `<main>`, live SVG instrument above the fold, `<noscript>` lesson outline.
- `localStorage` save/load + 1-click Reset + Undo + EN/VI switch + Light/Dark switch.
- Include a 3-line `$0` deploy note: *Double-click locally, or upload `index.html` to GitHub Pages / Cloudflare Pages Free.*

## Step 5 — 3-Dimension Verify & Bounded Retry (Max 3 Rounds)
Check **Completeness** (all checklist items done), **Correctness** (every `When/Then` scenario works), and **Coherence** (design + contrast + zero leaks):
1. Contrast `>= 4.5:1` in both themes.
2. Every `<svg>` has `role="img"`, `<title>`, `<desc>`, zero overlaps.
3. Copy passes `<=20w` proc / `<=25w` desc / 0 slop words.
4. State trace `before -> user input -> after` works with Undo and Keyboard.
Report verdict (`PASS` | `CONCERNS` | `FAIL`). On failure: Round 1 direct fix -> Round 2 alternative -> Round 3 simplify -> stop and report clearly.

## Optional Local-First AI Tutor Snippet (`$0` API Cost)
Connect learner's own `http://127.0.0.1:11434` (Ollama) with OS CORS hint (`OLLAMA_ORIGINS="*"`). Wrap tool outputs in `<untrusted source="...">...</untrusted>`. Keep 100% offline fallback active when AI is disconnected.
"#
    )
}

pub fn run(args: &[String]) -> i32 {
    if args.iter().any(|a| a == "-h" || a == "--help") {
        eprintln!("Usage: primer pack-chat [--skills-dir skills] --out <path.md>");
        return 0;
    }
    let parsed = match cli::parse(args, &["help"]) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let skills_dir = Path::new(parsed.opt("skills-dir").unwrap_or("skills"));
    let out = parsed.opt("out").unwrap_or("packs/primer-chat-pack.md");
    let content = build_pack(skills_dir);
    let chars = content.chars().count();
    let est_tokens = chars.div_ceil(4);
    if chars > MAX_PACK_CHARS {
        eprintln!("Pack exceeds limit: {chars} chars (max {MAX_PACK_CHARS})");
        return 1;
    }
    let out_path = Path::new(out);
    if let Some(parent) = out_path.parent()
        && !parent.as_os_str().is_empty()
        && let Err(e) = fs::create_dir_all(parent)
    {
        eprintln!("Cannot create parent dir: {e}");
        return 1;
    }
    if let Err(e) = fs::write(out_path, &content) {
        eprintln!("Write error: {e}");
        return 1;
    }
    println!(
        "{}",
        Json::obj(vec![
            ("ok", Json::Bool(true)),
            ("file", Json::s(out)),
            ("chars", Json::usize_val(chars)),
            ("est_tokens", Json::usize_val(est_tokens)),
        ])
        .to_pretty_string()
    );
    0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pack_fits_under_2500_tokens() {
        let content = build_pack(Path::new("skills"));
        let est_tokens = content.chars().count().div_ceil(4);
        assert!(est_tokens < 2500, "pack too large: {est_tokens} tokens");
    }
}
