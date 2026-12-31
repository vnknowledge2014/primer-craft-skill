# Changelog

All notable changes to Primer Craft are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.1.0] - 2026-12-30

### Added
- **Product Website & GitHub Pages (`site/`)**: Static showcase designed with Taste Skill v2.1.5 (`product-performs`, `Work Sans`, Cool grey + cobalt), live `/primer` router preview, 5 real product screenshots, comparison grid, exclusive FAQ accordion, and automated deployment of `horology-lab`, `typerail-lab`, and `fluent-orbit` live demos to `https://vnknowledge2014.github.io/omni-primer-craft-skill/`.
- **CI/CD & Cross-Platform Release Workflows (`.github/workflows/`)**:
  - `ci.yml`: Runs `cargo fmt`, `clippy`, Rust unit tests, `primer eval`, `check-design`, `lint-ste`, `verify-svg`, showcase Vite builds, `fluent-orbit` Node tests, and `english-coach` Python unit tests.
  - `pages.yml`: Builds and deploys `site/`, `packs/primer-chat-pack.md`, and 3 live Vite demos to GitHub Pages.
  - `release.yml`: Verifies tag matches `crates/primer-cli/Cargo.toml`, builds `primer` binaries for `x86_64-unknown-linux-gnu`, `aarch64-apple-darwin`, `x86_64-apple-darwin`, and `x86_64-pc-windows-msvc`, emits `SHA256SUMS.txt`, attaches `primer-chat-pack.md`, and publishes the GitHub Release.
- **English Coach 1:1 Interactive Studio & Full Precompile Engine (`showcase/english-coach/`)**:
  - 4-page chunked multi-page compilation with recursive auto-bisection on truncation (`num_ctx=24576`, `max_tokens=8192`, backoff retry).
  - Full/partial precompile scopes (`all`, `roadmap`, `track`, `level`, `book`, `units`) across REST API, UI (`#/roadmap`, `#/book`, `#/settings`), and resumable `tools/precompile.py`.
  - Complete 18/18-book DK audio mapping (`49,102` local tracks), AI `/grill-me` interview + multi-skill adaptive placement, Zero-Emoji Treehouse Campus UI, and `100.0/100` QA (`F1`–`F13`, `63/63`).
- **Zero-Emoji UI Chrome Enforcement**: Added `primer verify-svg` checks across `.html`, `.css`, `.js`, and `.ts` plus a mutation probe in `primer eval`.

## [3.0.0] - 2026-12-23

### Added
- **Unified `/primer` SOTA Architecture (100% pure-`std` Rust CLI + 13 skills)**: Replaced legacy non-Rust helper scripts with zero-dependency Rust 2024 CLI (`#![forbid(unsafe_code)]`, 11 subcommands).
- **OpenSpec × BMAD v7 Integration (`primer spec`)**: Auto-sizing (`Fast-Lane` vs `Full-Depth`), delta specs, TEA `P0–P3` verification, deferred-work ledger, and archive merging.
- **Khan Academy Mastery Pedagogy & Friendly Treehouse Campus Theme**: 5-beat atomic arc, prerequisite DAG, Socratic 3-turn AI guardrail, and optional Treehouse-inspired design tokens.
- **Opt-In Tier L/XL Stack (`Rust WASM` + `Effect-TS`)**: Guidance and Flash/Chat-Lite warnings in `primer plan`.
- **Native Multi-Host Installer (`primer install`)**: Single `/primer` entry point across Omni, Claude Code, Cursor, Codex, GitHub Copilot, Qwen Code, and `.agents`.
- **Showcases**: `horology-lab`, `typerail-lab`, and `fluent-orbit` (with SQLite WASM + local Ollama tutor + offline fallback).
