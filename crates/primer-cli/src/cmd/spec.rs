use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

use crate::cli;
use crate::json::{self, Json};
use crate::time::now_iso_utc;

const DELTA_HEADERS: &[&str] = &[
    "## ADDED Requirements",
    "## MODIFIED Requirements",
    "## REMOVED Requirements",
    "## RENAMED Requirements",
];

fn has_any(hay: &str, terms: &[&str]) -> bool {
    terms.iter().any(|t| hay.contains(t))
}

fn spec_roots(dir: &Path) -> (PathBuf, PathBuf, PathBuf, PathBuf) {
    let base = dir.join(".primer");
    let specs = base.join("specs");
    let changes = base.join("changes");
    let archive = changes.join("archive");
    let deferred = base.join("deferred.jsonl");
    (specs, changes, archive, deferred)
}

pub fn init_dirs(dir: &Path) -> Result<(PathBuf, PathBuf, PathBuf, PathBuf), String> {
    let (specs, changes, archive, deferred) = spec_roots(dir);
    for p in [&specs, &changes, &archive] {
        fs::create_dir_all(p).map_err(|e| format!("mkdir {}: {e}", p.display()))?;
    }
    if !deferred.exists() {
        fs::write(&deferred, "").map_err(|e| format!("create {}: {e}", deferred.display()))?;
    }
    Ok((specs, changes, archive, deferred))
}

pub fn slugify_ascii(text: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in text.chars() {
        let mapped = match ch {
            'a'..='z' | '0'..='9' => Some(ch),
            'A'..='Z' => Some(ch.to_ascii_lowercase()),
            'à' | 'á' | 'ạ' | 'ả' | 'ã' | 'â' | 'ầ' | 'ấ' | 'ậ' | 'ẩ' | 'ẫ' | 'ă' | 'ằ' | 'ắ'
            | 'ặ' | 'ẳ' | 'ẵ' | 'À' | 'Á' | 'Ạ' | 'Ả' | 'Ã' | 'Â' | 'Ầ' | 'Ấ' | 'Ậ' | 'Ẩ' | 'Ẫ'
            | 'Ă' | 'Ằ' | 'Ắ' | 'Ặ' | 'Ẳ' | 'Ẵ' => Some('a'),
            'è' | 'é' | 'ẹ' | 'ẻ' | 'ẽ' | 'ê' | 'ề' | 'ế' | 'ệ' | 'ể' | 'ễ' | 'È' | 'É' | 'Ẹ'
            | 'Ẻ' | 'Ẽ' | 'Ê' | 'Ề' | 'Ế' | 'Ệ' | 'Ể' | 'Ễ' => Some('e'),
            'ì' | 'í' | 'ị' | 'ỉ' | 'ĩ' | 'Ì' | 'Í' | 'Ị' | 'Ỉ' | 'Ĩ' => Some('i'),
            'ò' | 'ó' | 'ọ' | 'ỏ' | 'õ' | 'ô' | 'ồ' | 'ố' | 'ộ' | 'ổ' | 'ỗ' | 'ơ' | 'ờ' | 'ớ'
            | 'ợ' | 'ở' | 'ỡ' | 'Ò' | 'Ó' | 'Ọ' | 'Ỏ' | 'Õ' | 'Ô' | 'Ồ' | 'Ố' | 'Ộ' | 'Ổ' | 'Ỗ'
            | 'Ơ' | 'Ờ' | 'Ớ' | 'Ợ' | 'Ở' | 'Ỡ' => Some('o'),
            'ù' | 'ú' | 'ụ' | 'ủ' | 'ũ' | 'ư' | 'ừ' | 'ứ' | 'ự' | 'ử' | 'ữ' | 'Ù' | 'Ú' | 'Ụ'
            | 'Ủ' | 'Ũ' | 'Ư' | 'Ừ' | 'Ứ' | 'Ự' | 'Ử' | 'Ữ' => Some('u'),
            'ỳ' | 'ý' | 'ỵ' | 'ỷ' | 'ỹ' | 'Ỳ' | 'Ý' | 'Ỵ' | 'Ỷ' | 'Ỹ' => {
                Some('y')
            }
            'đ' | 'Đ' => Some('d'),
            _ => None,
        };
        if let Some(c) = mapped {
            out.push(c);
            prev_dash = false;
        } else if !out.is_empty() && !prev_dash {
            out.push('-');
            prev_dash = true;
        }
        if out.len() >= 48 {
            break;
        }
    }
    let trimmed = out.trim_matches('-').to_string();
    if trimmed.is_empty() {
        "primer-change".to_string()
    } else {
        trimmed
    }
}

pub fn classify_risk_tier(lower: &str) -> &'static str {
    if has_any(
        lower,
        &[
            "security",
            "auth",
            "token",
            "api key",
            "byok",
            "secret",
            "password",
            "privacy",
            "payment",
            "xss",
            "injection",
            "bảo mật",
            "mật khẩu",
            "khóa api",
            "thanh toán",
        ],
    ) {
        "P0"
    } else if has_any(
        lower,
        &[
            "sqlite",
            "wasm",
            "database",
            "model",
            "ollama",
            "ai tutor",
            "gia sư ai",
            "local ai",
            "tauri",
            "capacitor",
            "tvos",
            "android tv",
            "webos",
            "tizen",
            "persist",
            "sync",
            "export",
            "import",
        ],
    ) {
        "P1"
    } else if has_any(
        lower,
        &[
            "svg",
            "diagram",
            "contrast",
            "theme",
            "dark mode",
            "mobile",
            "a11y",
            "accessibility",
            "seo",
            "lighthouse",
            "ste",
            "copy",
            "ui",
            "layout",
            "typography",
            "font",
        ],
    ) {
        "P2"
    } else {
        "P3"
    }
}

pub fn classify_track(intent: &str) -> (&'static str, bool) {
    match intent {
        "fix_bug" | "upgrade_design" | "verify_only" | "book_compile" => ("fast-lane", true),
        _ => ("full-depth", false),
    }
}

fn collect_spec_files(base: &Path, cur: &Path, out: &mut Vec<String>) {
    let Ok(entries) = fs::read_dir(cur) else {
        return;
    };
    for entry in entries.filter_map(Result::ok) {
        let p = entry.path();
        if p.is_dir() {
            collect_spec_files(base, &p, out);
        } else if p.file_name().and_then(|n| n.to_str()) == Some("spec.md")
            && let Ok(rel) = p.strip_prefix(base)
            && let Some(parent) = rel.parent()
        {
            let cap = parent.to_string_lossy().replace('\\', "/");
            if !cap.is_empty() {
                out.push(cap);
            }
        }
    }
}

pub fn list_living_specs(dir: &Path) -> Vec<String> {
    let (specs_dir, _, _, _) = spec_roots(dir);
    let mut caps = Vec::new();
    collect_spec_files(&specs_dir, &specs_dir, &mut caps);
    caps.sort();
    caps
}

fn list_active_change_dirs(dir: &Path) -> Vec<PathBuf> {
    let (_, changes_dir, _, _) = spec_roots(dir);
    let Ok(entries) = fs::read_dir(&changes_dir) else {
        return Vec::new();
    };
    let mut out: Vec<PathBuf> = entries
        .filter_map(Result::ok)
        .map(|e| e.path())
        .filter(|p| p.is_dir() && p.file_name().and_then(|n| n.to_str()) != Some("archive"))
        .collect();
    out.sort();
    out
}

pub fn detect_repo_mode(dir: &Path, living_specs: &[String]) -> &'static str {
    if !living_specs.is_empty()
        || dir.join("src").is_dir()
        || dir.join("package.json").exists()
        || dir.join("Cargo.toml").exists()
    {
        "brownfield"
    } else {
        "greenfield"
    }
}

fn infer_capabilities(
    lower: &str,
    living_specs: &[String],
    change_slug: &str,
) -> Vec<(String, bool)> {
    let mut matched: Vec<(String, bool)> = Vec::new();
    for cap in living_specs {
        let cap_words: Vec<&str> = cap
            .split(['/', '-', '_'])
            .filter(|w| w.len() >= 3)
            .collect();
        if cap_words.iter().any(|w| lower.contains(w)) {
            matched.push((cap.clone(), true));
        }
    }
    if !matched.is_empty() {
        return matched;
    }
    let guesses: &[(&[&str], &str)] = &[
        (
            &["dark mode", "theme", "color", "design.md", "bảng màu"],
            "ui-theme",
        ),
        (
            &["ollama", "local ai", "ai tutor", "gia sư ai", "byok"],
            "local-ai-tutor",
        ),
        (
            &["para", "notebook", "markdown", "sổ tay"],
            "knowledge-vault",
        ),
        (
            &[
                "ielts",
                "listening",
                "speaking",
                "reading",
                "writing",
                "tiếng anh",
            ],
            "learning-lab",
        ),
        (
            &["sm-2", "spaced", "pomodoro", "chunk", "flashcard"],
            "cognitive-coach",
        ),
        (
            &[
                "tauri",
                "capacitor",
                "smart tv",
                "android tv",
                "webos",
                "tizen",
                "tvos",
            ],
            "platform-shell",
        ),
        (
            &["sqlite", "indexeddb", "export", "import", "offline"],
            "local-persistence",
        ),
        (
            &["auth", "login", "permission", "security"],
            "access-control",
        ),
    ];
    for (terms, cap) in guesses {
        if has_any(lower, terms) && !matched.iter().any(|(c, _)| c == *cap) {
            let exists = living_specs.iter().any(|s| s == *cap);
            matched.push(((*cap).to_string(), exists));
        }
    }
    if matched.is_empty() {
        let fallback = if change_slug.len() >= 3 {
            change_slug.to_string()
        } else {
            "core-experience".to_string()
        };
        let exists = living_specs.iter().any(|s| s == &fallback);
        matched.push((fallback, exists));
    }
    matched.truncate(3);
    matched
}

fn find_collisions(
    dir: &Path,
    proposed_caps: &[(String, bool)],
    current_slug: &str,
) -> Vec<String> {
    let mut collisions = Vec::new();
    for ch_dir in list_active_change_dirs(dir) {
        let slug = ch_dir
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_string();
        if slug == current_slug {
            continue;
        }
        let mut active_caps = Vec::new();
        let sp = ch_dir.join("specs");
        collect_spec_files(&sp, &sp, &mut active_caps);
        for (cap, _) in proposed_caps {
            if active_caps.contains(cap) {
                collisions.push(format!("{cap} (also touched by active change '{slug}')"));
            }
        }
    }
    collisions
}

pub fn analyze_change(dir: &Path, prompt: &str, intent: &str, explicit_slug: Option<&str>) -> Json {
    let lower = prompt.to_ascii_lowercase();
    let living = list_living_specs(dir);
    let repo_mode = detect_repo_mode(dir, &living);
    let (track, skip_specs) = classify_track(intent);
    let risk_tier = classify_risk_tier(&lower);
    let slug = explicit_slug
        .map(slugify_ascii)
        .unwrap_or_else(|| slugify_ascii(prompt));
    let caps = infer_capabilities(&lower, &living, &slug);
    let collisions = find_collisions(dir, &caps, &slug);
    let has_rules = dir.join(".primer/rules.md").exists();

    let cap_json: Vec<Json> = caps
        .iter()
        .map(|(name, is_existing)| {
            Json::obj(vec![
                ("path", Json::s(name)),
                (
                    "operation",
                    Json::s(if *is_existing { "MODIFIED" } else { "ADDED" }),
                ),
            ])
        })
        .collect();

    Json::obj(vec![
        ("ok", Json::Bool(true)),
        ("change_slug", Json::s(&slug)),
        ("repo_mode", Json::s(repo_mode)),
        ("track", Json::s(track)),
        ("risk_tier", Json::s(risk_tier)),
        ("skip_specs", Json::Bool(skip_specs)),
        ("has_custom_rules", Json::Bool(has_rules)),
        ("living_specs_count", Json::usize_val(living.len())),
        ("capabilities", Json::Array(cap_json)),
        (
            "collisions",
            Json::Array(collisions.into_iter().map(Json::s).collect()),
        ),
    ])
}

fn scaffold_change(dir: &Path, prompt: &str, analysis: &Json) -> Result<PathBuf, String> {
    let (_, changes_dir, _, _) = init_dirs(dir)?;
    let slug = analysis
        .get("change_slug")
        .and_then(Json::as_str)
        .unwrap_or("primer-change");
    let track = analysis
        .get("track")
        .and_then(Json::as_str)
        .unwrap_or("full-depth");
    let repo_mode = analysis
        .get("repo_mode")
        .and_then(Json::as_str)
        .unwrap_or("greenfield");
    let risk_tier = analysis
        .get("risk_tier")
        .and_then(Json::as_str)
        .unwrap_or("P2");
    let skip_specs = analysis
        .get("skip_specs")
        .and_then(Json::as_bool)
        .unwrap_or(false);

    let ch_dir = changes_dir.join(slug);
    fs::create_dir_all(&ch_dir).map_err(|e| format!("mkdir {}: {e}", ch_dir.display()))?;

    let cap_items = analysis
        .get("capabilities")
        .and_then(Json::as_array)
        .unwrap_or(&[]);

    let meta = Json::obj(vec![
        ("schema", Json::s("primer-spec-v1")),
        ("slug", Json::s(slug)),
        ("prompt", Json::s(prompt)),
        ("repo_mode", Json::s(repo_mode)),
        ("track", Json::s(track)),
        ("risk_tier", Json::s(risk_tier)),
        ("skip_specs", Json::Bool(skip_specs)),
        ("retire_capabilities", Json::Bool(false)),
        ("capabilities", Json::Array(cap_items.to_vec())),
        ("created_at", Json::s(now_iso_utc())),
    ]);
    fs::write(
        ch_dir.join(".primer-change.json"),
        format!("{}\n", meta.to_pretty_string()),
    )
    .map_err(|e| format!("write meta: {e}"))?;

    let mut new_caps = Vec::new();
    let mut mod_caps = Vec::new();
    for item in cap_items {
        let p = item.get("path").and_then(Json::as_str).unwrap_or("");
        let op = item
            .get("operation")
            .and_then(Json::as_str)
            .unwrap_or("ADDED");
        if op == "MODIFIED" {
            mod_caps.push(p.to_string());
        } else {
            new_caps.push(p.to_string());
        }
    }

    let proposal = format!(
        "# Proposal: {slug}\n\n## Why\n{prompt}\n\n## What Changes\n- Implement the requested `{track}` change under risk tier `{risk_tier}` (`{repo_mode}`).\n\n## Capabilities\n### New Capabilities\n{}\n### Modified Capabilities\n{}\n\n## Impact\n- Zero-cost `$0/mo` architecture preserved unless explicitly approved.\n- Verified via `primer spec validate --strict` and `primer spec verify`.\n",
        if new_caps.is_empty() {
            "- None".to_string()
        } else {
            new_caps
                .iter()
                .map(|c| format!("- `{c}`"))
                .collect::<Vec<_>>()
                .join("\n")
        },
        if mod_caps.is_empty() {
            "- None".to_string()
        } else {
            mod_caps
                .iter()
                .map(|c| format!("- `{c}`"))
                .collect::<Vec<_>>()
                .join("\n")
        },
    );
    fs::write(ch_dir.join("proposal.md"), proposal).map_err(|e| format!("write proposal: {e}"))?;

    if !skip_specs {
        for item in cap_items {
            let cap = item
                .get("path")
                .and_then(Json::as_str)
                .unwrap_or("core-experience");
            let op = item
                .get("operation")
                .and_then(Json::as_str)
                .unwrap_or("ADDED");
            let spec_dir = ch_dir.join("specs").join(cap);
            fs::create_dir_all(&spec_dir)
                .map_err(|e| format!("mkdir {}: {e}", spec_dir.display()))?;
            let spec_path = spec_dir.join("spec.md");
            if !spec_path.exists() {
                let body = if op == "MODIFIED" {
                    format!(
                        "# Delta for {cap}\n\n## MODIFIED Requirements\n\n### Requirement: {cap} core behavior\nThe system SHALL fulfill the updated `{slug}` contract reliably across desktop and mobile viewports.\n\n#### Scenario: Primary user action succeeds\n- **WHEN** the user performs the main `{cap}` action\n- **THEN** the system updates visible state and persists progress without errors\n"
                    )
                } else {
                    format!(
                        "# Delta for {cap}\n\n## Purpose\nProvides observable, testable `{cap}` behavior aligned with the `$0/month` local-first primer architecture.\n\n## ADDED Requirements\n\n### Requirement: {cap} primary flow\nThe system SHALL deliver the requested `{slug}` behavior with accessible controls and clear feedback.\n\n#### Scenario: Happy path interaction\n- **WHEN** a learner opens the `{cap}` view and completes the core action\n- **THEN** the interface reflects the updated state with zero console errors\n\n#### Scenario: Offline fallback remains usable\n- **WHEN** external AI or network services are unavailable\n- **THEN** the system degrades gracefully and keeps core learning interactive\n"
                    )
                };
                fs::write(&spec_path, body).map_err(|e| format!("write spec: {e}"))?;
            }
        }
    }

    let design = format!(
        "# Design: {slug}\n\n## Context\nSee `proposal.md` — Why. Repo mode: `{repo_mode}`. Risk tier: `{risk_tier}`.\n\n## Goals / Non-Goals\n- Goal: Ship observable `{slug}` behavior with minimal complexity and `$0/mo` defaults.\n- Non-Goal: Paid backend servers, speculative abstractions, or unrequested refactors.\n\n## Decisions\n- Pure Core + Thin Shell: keep domain state independent from DOM/platform views.\n- Bounded verification: enforce `primer` Rust gates and RALPH retry cap (`max 3`).\n\n## Risks / Trade-offs\n- [Scope creep] -> Enforce checklist in `tasks.md` and defer extras to `.primer/deferred.jsonl`.\n"
    );
    fs::write(ch_dir.join("design.md"), design).map_err(|e| format!("write design: {e}"))?;

    let tasks = format!(
        "# Tasks: {slug}\n\n## 1. Core Implementation\n- [ ] 1.1 Implement `{slug}` pure logic and UI flow — verify: relevant unit test or browser action succeeds\n- [ ] 1.2 Confirm `$0/mo` offline-first behavior and zero secret leakage — verify: offline check & secret grep pass\n\n## 2. Verification & Closeout\n- [ ] 2.1 Run `primer` static gates (`check-design` / `lint-ste` / `verify-svg` as applicable) — verify: all return `ok: true`\n- [ ] 2.2 Run `primer spec verify . --change {slug}` — verify: verdict is `PASS` or documented `WAIVED`\n"
    );
    fs::write(ch_dir.join("tasks.md"), tasks).map_err(|e| format!("write tasks: {e}"))?;

    Ok(ch_dir)
}

#[derive(Debug, Clone)]
struct ParsedReq {
    name: String,
    section: String,
    description: String,
    scenarios: Vec<(String, String)>,
}

#[derive(Debug, Clone, Default)]
struct ParsedSpec {
    purpose: String,
    has_purpose: bool,
    delta_headers_found: Vec<String>,
    three_hash_scenarios: Vec<String>,
    requirements: Vec<ParsedReq>,
}

fn normalize_req_name(raw: &str) -> String {
    let trimmed = raw.trim();
    if let Some(idx) = trimmed.rfind([' ', '\t']) {
        let tail = trimmed[idx..].trim_start();
        if !tail.is_empty() && tail.chars().all(|c| c == '#') {
            return trimmed[..idx].trim_end().to_string();
        }
    }
    trimmed.to_string()
}

fn parse_spec_doc(text: &str) -> ParsedSpec {
    let mut parsed = ParsedSpec::default();
    let mut cur_h2 = String::new();
    let mut cur_req: Option<ParsedReq> = None;
    let mut cur_scen: Option<(String, String)> = None;
    let mut purpose_buf = Vec::new();

    let flush_scen = |req: &mut Option<ParsedReq>, scen: &mut Option<(String, String)>| {
        if let Some(sc) = scen.take()
            && let Some(r) = req.as_mut()
        {
            r.scenarios.push(sc);
        }
    };
    let flush_req = |out: &mut Vec<ParsedReq>,
                     req: &mut Option<ParsedReq>,
                     scen: &mut Option<(String, String)>| {
        flush_scen(req, scen);
        if let Some(r) = req.take() {
            out.push(r);
        }
    };

    for line in text.lines() {
        let t = line.trim_end();
        if let Some(rest) = t.strip_prefix("## ") {
            flush_req(&mut parsed.requirements, &mut cur_req, &mut cur_scen);
            let h = rest.trim().to_string();
            cur_h2 = h.clone();
            if h.eq_ignore_ascii_case("purpose") {
                parsed.has_purpose = true;
            }
            let full = format!("## {h}");
            if DELTA_HEADERS
                .iter()
                .any(|dh| dh.eq_ignore_ascii_case(&full))
            {
                parsed.delta_headers_found.push(full);
            }
            continue;
        }
        if let Some(rest) = t.strip_prefix("#### Scenario:") {
            flush_scen(&mut cur_req, &mut cur_scen);
            cur_scen = Some((rest.trim().to_string(), String::new()));
            continue;
        }
        if let Some(rest) = t.strip_prefix("### Scenario:") {
            parsed.three_hash_scenarios.push(rest.trim().to_string());
            continue;
        }
        if let Some(rest) = t.strip_prefix("### Requirement:") {
            flush_req(&mut parsed.requirements, &mut cur_req, &mut cur_scen);
            cur_req = Some(ParsedReq {
                name: normalize_req_name(rest),
                section: cur_h2.clone(),
                description: String::new(),
                scenarios: Vec::new(),
            });
            continue;
        }
        if cur_h2.eq_ignore_ascii_case("purpose") {
            let trimmed = t.trim();
            if !trimmed.is_empty() {
                purpose_buf.push(trimmed.to_string());
            }
        } else if let Some((_, body)) = cur_scen.as_mut() {
            body.push_str(t);
            body.push('\n');
        } else if let Some(req) = cur_req.as_mut() {
            if !req.description.is_empty() {
                req.description.push('\n');
            }
            req.description.push_str(t);
        }
    }
    flush_req(&mut parsed.requirements, &mut cur_req, &mut cur_scen);
    parsed.purpose = purpose_buf.join(" ").trim().to_string();
    parsed
}

fn parse_tasks(tasks_md: &str) -> (usize, usize, Vec<String>, Vec<String>) {
    let mut done = 0usize;
    let mut total = 0usize;
    let mut incomplete = Vec::new();
    let mut invalid = Vec::new();

    for line in tasks_md.lines() {
        let trimmed = line.trim_start();
        if let Some(after) = trimmed.strip_prefix("- [") {
            let Some(close_idx) = after.find(']') else {
                continue;
            };
            let marker = after[..close_idx].trim();
            let desc = after[close_idx + 1..].trim().to_string();
            match marker {
                "x" | "X" => {
                    done += 1;
                    total += 1;
                }
                "" if after.starts_with(" ]") => {
                    total += 1;
                    incomplete.push(desc);
                }
                "" => {
                    total += 1;
                    invalid.push(format!(
                        "Empty checkbox '- [] {desc}' (use '- [ ]' or '- [x]')"
                    ));
                    incomplete.push(desc);
                }
                other => {
                    total += 1;
                    invalid.push(format!("Invalid checkbox marker '[{other}]' in '{desc}'"));
                    incomplete.push(desc);
                }
            }
        }
    }
    (done, total, incomplete, invalid)
}

fn parse_renames(section_text: &str) -> Vec<(String, String)> {
    let mut pairs = Vec::new();
    let mut in_renamed = false;
    let mut pending_from: Option<String> = None;

    for line in section_text.lines() {
        let t = line.trim();
        if let Some(h) = t.strip_prefix("## ") {
            in_renamed = h.trim().eq_ignore_ascii_case("RENAMED Requirements");
            pending_from = None;
            continue;
        }
        if !in_renamed {
            continue;
        }
        let clean = t.trim_start_matches('-').trim();
        if let Some(f) = clean.strip_prefix("FROM:") {
            pending_from = Some(f.trim().trim_matches('`').to_string());
        } else if let Some(to) = clean.strip_prefix("TO:")
            && let Some(from) = pending_from.take()
        {
            pairs.push((from, to.trim().trim_matches('`').to_string()));
        }
    }
    pairs
}

fn extract_section_text(doc: &str, section_header: &str) -> String {
    let mut capturing = false;
    let mut buf = Vec::new();
    for line in doc.lines() {
        let t = line.trim_end();
        if t.starts_with("## ") {
            capturing = t.eq_ignore_ascii_case(section_header);
            continue;
        }
        if capturing {
            buf.push(t);
        }
    }
    buf.join("\n").trim().to_string()
}

fn extract_raw_req_blocks(doc: &str, section_filter: Option<&str>) -> Vec<(String, String)> {
    let mut blocks = Vec::new();
    let mut cur_h2 = String::new();
    let mut cur_name: Option<String> = None;
    let mut buf: Vec<String> = Vec::new();

    let flush =
        |out: &mut Vec<(String, String)>, name: &mut Option<String>, b: &mut Vec<String>| {
            if let Some(n) = name.take() {
                out.push((n, b.join("\n").trim_end().to_string()));
            }
            b.clear();
        };

    for line in doc.lines() {
        if line.starts_with("## ") {
            flush(&mut blocks, &mut cur_name, &mut buf);
            cur_h2 = line.trim_end().to_string();
            continue;
        }
        if let Some(rest) = line.strip_prefix("### Requirement:") {
            flush(&mut blocks, &mut cur_name, &mut buf);
            let include = match section_filter {
                Some(f) => cur_h2.eq_ignore_ascii_case(f),
                None => true,
            };
            if include {
                cur_name = Some(normalize_req_name(rest));
                buf.push(line.trim_end().to_string());
            }
            continue;
        }
        if cur_name.is_some() {
            buf.push(line.trim_end().to_string());
        }
    }
    flush(&mut blocks, &mut cur_name, &mut buf);
    blocks
}

fn validate_spec_file(
    label: &str,
    text: &str,
    is_living: bool,
    baseline_exists: bool,
    strict: bool,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) -> (usize, usize) {
    let parsed = parse_spec_doc(text);

    if is_living {
        for dh in &parsed.delta_headers_found {
            errors.push(format!(
                "[{label}] Living spec contains residual delta header '{dh}'"
            ));
        }
    } else if !baseline_exists {
        if !parsed.has_purpose || parsed.purpose.chars().count() < 50 {
            let msg =
                format!("[{label}] New capability delta should include '## Purpose' (>= 50 chars)");
            if strict {
                errors.push(msg);
            } else {
                warnings.push(msg);
            }
        }
        let renames = parse_renames(text);
        if !renames.is_empty() {
            errors.push(format!(
                "[{label}] RENAMED Requirements target missing baseline spec"
            ));
        }
    }

    for bad_sc in &parsed.three_hash_scenarios {
        errors.push(format!(
            "[{label}] Scenario '{bad_sc}' uses '### Scenario:' — OpenSpec requires 4 hashes ('#### Scenario:')"
        ));
    }

    let mut req_count = 0usize;
    let mut scen_count = 0usize;
    for req in &parsed.requirements {
        req_count += 1;
        let is_removed = req.section.eq_ignore_ascii_case("REMOVED Requirements");
        let is_modified = req.section.eq_ignore_ascii_case("MODIFIED Requirements");

        if !is_living && is_modified && !baseline_exists {
            errors.push(format!(
                "[{label}] MODIFIED requirement '{}' has no baseline living spec",
                req.name
            ));
        }

        if is_removed {
            let dl = req.description.to_ascii_lowercase();
            if !dl.contains("reason") || !dl.contains("migration") {
                warnings.push(format!(
                    "[{label}] REMOVED requirement '{}' should state both Reason and Migration",
                    req.name
                ));
            }
            continue;
        }

        let desc_len = req.description.trim().chars().count();
        if desc_len > 500 {
            let msg = format!(
                "[{label}] Requirement '{}' description is {desc_len} chars (max 500)",
                req.name
            );
            if strict {
                errors.push(msg);
            } else {
                warnings.push(msg);
            }
        }

        let du = req.description.to_ascii_uppercase();
        if !du.contains("SHALL") && !du.contains("MUST") {
            let msg = format!(
                "[{label}] Requirement '{}' should use SHALL or MUST",
                req.name
            );
            if strict {
                errors.push(msg);
            } else {
                warnings.push(msg);
            }
        }

        if req.scenarios.is_empty() {
            errors.push(format!(
                "[{label}] Requirement '{}' must have at least one '#### Scenario:'",
                req.name
            ));
        }

        for (sc_name, sc_body) in &req.scenarios {
            scen_count += 1;
            let su = sc_body.to_ascii_uppercase();
            let has_trigger = su.contains("WHEN") || su.contains("GIVEN");
            let has_then = su.contains("THEN");
            if !has_trigger || !has_then {
                let msg = format!(
                    "[{label}] Scenario '{sc_name}' under '{}' must contain WHEN/GIVEN and THEN",
                    req.name
                );
                if strict {
                    errors.push(msg);
                } else {
                    warnings.push(msg);
                }
            }
        }
    }

    (req_count, scen_count)
}

pub fn validate_workspace(dir: &Path, change_filter: Option<&str>, strict: bool) -> Json {
    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let mut specs_checked = 0usize;
    let mut changes_checked = 0usize;
    let mut reqs_checked = 0usize;
    let mut scens_checked = 0usize;
    let mut tasks_done = 0usize;
    let mut tasks_total = 0usize;

    let (specs_dir, changes_dir, _, _) = spec_roots(dir);
    let living_caps = list_living_specs(dir);
    if change_filter.is_none() {
        for cap in &living_caps {
            let p = specs_dir.join(cap).join("spec.md");
            if let Ok(txt) = fs::read_to_string(&p) {
                specs_checked += 1;
                let (r, s) = validate_spec_file(
                    &format!("specs/{cap}/spec.md"),
                    &txt,
                    true,
                    true,
                    strict,
                    &mut errors,
                    &mut warnings,
                );
                reqs_checked += r;
                scens_checked += s;
            }
        }
    }

    let targets: Vec<PathBuf> = match change_filter {
        Some(slug) => vec![changes_dir.join(slug)],
        None => list_active_change_dirs(dir),
    };

    for ch_dir in targets {
        let slug = ch_dir
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("unknown");
        if !ch_dir.exists() {
            errors.push(format!("Change not found: {}", ch_dir.display()));
            continue;
        }
        changes_checked += 1;
        let skip_specs = fs::read_to_string(ch_dir.join(".primer-change.json"))
            .ok()
            .and_then(|s| json::parse(&s).ok())
            .and_then(|j| j.get("skip_specs").and_then(Json::as_bool))
            .unwrap_or(false);

        let mut delta_caps = Vec::new();
        let ch_specs = ch_dir.join("specs");
        collect_spec_files(&ch_specs, &ch_specs, &mut delta_caps);
        delta_caps.sort();

        if !skip_specs && delta_caps.is_empty() {
            errors.push(format!(
                "[change:{slug}] Zero delta specs found while skip_specs is false"
            ));
        }

        for cap in delta_caps {
            let p = ch_specs.join(&cap).join("spec.md");
            if let Ok(txt) = fs::read_to_string(&p) {
                specs_checked += 1;
                let baseline_exists = specs_dir.join(&cap).join("spec.md").exists();
                let (r, s) = validate_spec_file(
                    &format!("changes/{slug}/specs/{cap}/spec.md"),
                    &txt,
                    false,
                    baseline_exists,
                    strict,
                    &mut errors,
                    &mut warnings,
                );
                reqs_checked += r;
                scens_checked += s;
            }
        }

        let tasks_path = ch_dir.join("tasks.md");
        if let Ok(t_txt) = fs::read_to_string(&tasks_path) {
            let (d, tot, _, invalid) = parse_tasks(&t_txt);
            tasks_done += d;
            tasks_total += tot;
            for inv in invalid {
                errors.push(format!("[change:{slug}/tasks.md] {inv}"));
            }
        }
    }

    Json::obj(vec![
        ("ok", Json::Bool(errors.is_empty())),
        ("strict", Json::Bool(strict)),
        ("specs_checked", Json::usize_val(specs_checked)),
        ("changes_checked", Json::usize_val(changes_checked)),
        ("requirements_checked", Json::usize_val(reqs_checked)),
        ("scenarios_checked", Json::usize_val(scens_checked)),
        ("tasks_done", Json::usize_val(tasks_done)),
        ("tasks_total", Json::usize_val(tasks_total)),
        (
            "errors",
            Json::Array(errors.into_iter().map(Json::s).collect()),
        ),
        (
            "warnings",
            Json::Array(warnings.into_iter().map(Json::s).collect()),
        ),
    ])
}

pub fn verify_change(
    dir: &Path,
    slug: &str,
    record_deferred: bool,
    waive_reason: Option<&str>,
) -> Json {
    let (_, changes_dir, _, deferred_path) = spec_roots(dir);
    let ch_dir = changes_dir.join(slug);
    let mut criticals: Vec<String> = Vec::new();
    let mut warnings: Vec<String> = Vec::new();
    let mut suggestions: Vec<String> = Vec::new();

    if !ch_dir.exists() {
        criticals.push(format!(
            "Change '{slug}' does not exist at {}",
            ch_dir.display()
        ));
        return Json::obj(vec![
            ("ok", Json::Bool(false)),
            ("change", Json::s(slug)),
            ("verdict", Json::s("FAIL")),
            (
                "criticals",
                Json::Array(criticals.into_iter().map(Json::s).collect()),
            ),
            ("warnings", Json::Array(vec![])),
            ("suggestions", Json::Array(vec![])),
        ]);
    }

    let meta = fs::read_to_string(ch_dir.join(".primer-change.json"))
        .ok()
        .and_then(|s| json::parse(&s).ok());
    let risk_tier = meta
        .as_ref()
        .and_then(|m| m.get("risk_tier").and_then(Json::as_str))
        .unwrap_or("P2")
        .to_string();
    let track = meta
        .as_ref()
        .and_then(|m| m.get("track").and_then(Json::as_str))
        .unwrap_or("full-depth");

    // 1. Completeness
    let val = validate_workspace(dir, Some(slug), false);
    if let Some(errs) = val.get("errors").and_then(Json::as_array) {
        for e in errs {
            criticals.push(e.as_str().unwrap_or("").to_string());
        }
    }
    if let Some(ws) = val.get("warnings").and_then(Json::as_array) {
        for w in ws {
            warnings.push(w.as_str().unwrap_or("").to_string());
        }
    }

    let mut completeness = "PASS".to_string();
    if let Ok(tasks_txt) = fs::read_to_string(ch_dir.join("tasks.md")) {
        let (done, total, incomplete, _) = parse_tasks(&tasks_txt);
        if done < total {
            completeness = format!("FAIL ({done}/{total} tasks done)");
            for inc in incomplete {
                criticals.push(format!("Incomplete task: {inc}"));
            }
        } else {
            completeness = format!("PASS ({done}/{total} tasks done)");
        }
    } else {
        suggestions.push("No tasks.md found — add verifiable checklist items.".to_string());
    }

    // 2. Correctness
    let reqs = val
        .get("requirements_checked")
        .and_then(Json::as_u64)
        .unwrap_or(0);
    let scens = val
        .get("scenarios_checked")
        .and_then(Json::as_u64)
        .unwrap_or(0);
    let has_code =
        dir.join("src").is_dir() || dir.join("crates").is_dir() || dir.join("index.html").exists();
    let correctness = if reqs == 0 && track == "fast-lane" {
        "Not applicable (fast-lane skip_specs)".to_string()
    } else if !has_code && reqs > 0 {
        warnings.push(
            "No src/, crates/, or index.html detected for code-to-scenario evidence check."
                .to_string(),
        );
        format!("CONCERNS ({reqs} reqs, {scens} scenarios — no code evidence yet)")
    } else {
        format!("PASS ({reqs} reqs, {scens} scenarios checked)")
    };

    // 3. Coherence
    let coherence = if track == "full-depth"
        && !ch_dir.join("design.md").exists()
        && !dir.join("DESIGN.md").exists()
    {
        warnings.push("Missing design.md / DESIGN.md for full-depth change.".to_string());
        "CONCERNS (missing design doc)".to_string()
    } else {
        "PASS".to_string()
    };

    if risk_tier == "P0" && !warnings.is_empty() && waive_reason.is_none() {
        suggestions
            .push("P0 risk tier: resolve warnings or pass explicit --waive reason.".to_string());
    }

    let verdict = if !criticals.is_empty() {
        "FAIL"
    } else if !warnings.is_empty() {
        if waive_reason.is_some() {
            "WAIVED"
        } else {
            "CONCERNS"
        }
    } else {
        "PASS"
    };

    if record_deferred && !warnings.is_empty() {
        let _ = init_dirs(dir);
        if let Ok(mut f) = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&deferred_path)
        {
            let ts = now_iso_utc();
            for w in &warnings {
                let rec = Json::obj(vec![
                    ("ts", Json::s(&ts)),
                    ("change", Json::s(slug)),
                    ("severity", Json::s("warning")),
                    ("message", Json::s(w)),
                ]);
                let _ = writeln!(f, "{}", rec.to_compact_string());
            }
        }
    }

    Json::obj(vec![
        ("ok", Json::Bool(verdict != "FAIL")),
        ("change", Json::s(slug)),
        ("verdict", Json::s(verdict)),
        ("risk_tier", Json::s(risk_tier)),
        ("waiver", waive_reason.map_or(Json::Null, Json::s)),
        (
            "dimensions",
            Json::obj(vec![
                ("completeness", Json::s(completeness)),
                ("correctness", Json::s(correctness)),
                ("coherence", Json::s(coherence)),
            ]),
        ),
        (
            "criticals",
            Json::Array(criticals.into_iter().map(Json::s).collect()),
        ),
        (
            "warnings",
            Json::Array(warnings.into_iter().map(Json::s).collect()),
        ),
        (
            "suggestions",
            Json::Array(suggestions.into_iter().map(Json::s).collect()),
        ),
    ])
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("mkdir {}: {e}", dst.display()))?;
    for entry in fs::read_dir(src).map_err(|e| format!("readdir {}: {e}", src.display()))? {
        let entry = entry.map_err(|e| format!("dir entry: {e}"))?;
        let sp = entry.path();
        let dp = dst.join(entry.file_name());
        if sp.is_dir() {
            copy_dir_recursive(&sp, &dp)?;
        } else {
            fs::copy(&sp, &dp).map_err(|e| format!("copy {}: {e}", sp.display()))?;
        }
    }
    Ok(())
}

fn has_date_prefix(slug: &str) -> bool {
    let b = slug.as_bytes();
    b.len() >= 11
        && b[0..4].iter().all(u8::is_ascii_digit)
        && b[4] == b'-'
        && b[5..7].iter().all(u8::is_ascii_digit)
        && b[7] == b'-'
        && b[8..10].iter().all(u8::is_ascii_digit)
        && b[10] == b'-'
}

fn merge_delta_into_living(
    cap: &str,
    delta_text: &str,
    living_path: &Path,
    retire_capabilities: bool,
) -> Result<Option<String>, String> {
    let parsed_delta = parse_spec_doc(delta_text);
    let added = extract_raw_req_blocks(delta_text, Some("## ADDED Requirements"));
    let modified = extract_raw_req_blocks(delta_text, Some("## MODIFIED Requirements"));
    let removed = extract_raw_req_blocks(delta_text, Some("## REMOVED Requirements"));
    let renames = parse_renames(delta_text);

    if !living_path.exists() {
        if !modified.is_empty() || !renames.is_empty() {
            return Err(format!(
                "Cannot merge MODIFIED/RENAMED into missing living spec '{cap}'"
            ));
        }
        if added.is_empty() {
            return Ok(None);
        }
        let purpose = if parsed_delta.purpose.is_empty() {
            format!("Specification for `{cap}` capability.")
        } else {
            parsed_delta.purpose.clone()
        };
        let mut req_blocks: Vec<String> = added.into_iter().map(|(_, b)| b).collect();
        req_blocks.sort();
        let merged = format!(
            "# {cap} Specification\n\n## Purpose\n\n{purpose}\n\n## Requirements\n\n{}\n",
            req_blocks.join("\n\n")
        );
        if let Some(parent) = living_path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("mkdir {}: {e}", parent.display()))?;
        }
        fs::write(living_path, merged)
            .map_err(|e| format!("write {}: {e}", living_path.display()))?;
        return Ok(Some(cap.to_string()));
    }

    let existing = fs::read_to_string(living_path)
        .map_err(|e| format!("read {}: {e}", living_path.display()))?;
    let title = existing
        .lines()
        .find(|l| l.starts_with("# "))
        .unwrap_or("# Specification")
        .to_string();
    let purpose = extract_section_text(&existing, "## Purpose");
    let mut current_reqs = extract_raw_req_blocks(&existing, None);

    // Apply RENAMED
    for (from, to) in renames {
        for (name, block) in &mut current_reqs {
            if *name == from {
                let first_nl = block.find('\n');
                let tail = first_nl.map_or("", |i| &block[i..]);
                *block = format!("### Requirement: {to}{tail}");
                *name = to.clone();
            }
        }
    }
    // Apply REMOVED
    for (rem_name, _) in removed {
        current_reqs.retain(|(n, _)| n != &rem_name);
    }
    // Apply MODIFIED
    for (mod_name, mod_block) in modified {
        if let Some((_, existing_block)) = current_reqs.iter_mut().find(|(n, _)| n == &mod_name) {
            *existing_block = mod_block;
        } else {
            current_reqs.push((mod_name, mod_block));
        }
    }
    // Apply ADDED
    for (add_name, add_block) in added {
        if let Some((_, existing_block)) = current_reqs.iter_mut().find(|(n, _)| n == &add_name) {
            *existing_block = add_block;
        } else {
            current_reqs.push((add_name, add_block));
        }
    }

    if current_reqs.is_empty() && retire_capabilities {
        fs::remove_file(living_path)
            .map_err(|e| format!("remove {}: {e}", living_path.display()))?;
        return Ok(Some(format!("{cap} (retired)")));
    }

    let rendered_reqs = current_reqs
        .into_iter()
        .map(|(_, b)| b)
        .collect::<Vec<_>>()
        .join("\n\n");
    let out = if purpose.is_empty() {
        format!("{title}\n\n## Requirements\n\n{rendered_reqs}\n")
    } else {
        format!("{title}\n\n## Purpose\n\n{purpose}\n\n## Requirements\n\n{rendered_reqs}\n")
    };
    fs::write(living_path, out).map_err(|e| format!("write {}: {e}", living_path.display()))?;
    Ok(Some(cap.to_string()))
}

pub fn archive_change(dir: &Path, slug: &str) -> Result<Json, String> {
    let val = validate_workspace(dir, Some(slug), false);
    if !val.get("ok").and_then(Json::as_bool).unwrap_or(false) {
        return Err(format!(
            "Cannot archive '{slug}': validation failed ({})",
            val.get("errors").unwrap_or(&Json::Null).to_compact_string()
        ));
    }

    let (specs_dir, changes_dir, archive_dir, _) = init_dirs(dir)?;
    let ch_dir = changes_dir.join(slug);
    let today = &now_iso_utc()[..10];
    let target_name = if has_date_prefix(slug) {
        slug.to_string()
    } else {
        format!("{today}-{slug}")
    };
    let target_dir = archive_dir.join(&target_name);
    if target_dir.exists() {
        return Err(format!(
            "Archive collision: {} already exists",
            target_dir.display()
        ));
    }

    let meta = fs::read_to_string(ch_dir.join(".primer-change.json"))
        .ok()
        .and_then(|s| json::parse(&s).ok());
    let skip_specs = meta
        .as_ref()
        .and_then(|m| m.get("skip_specs").and_then(Json::as_bool))
        .unwrap_or(false);
    let retire = meta
        .as_ref()
        .and_then(|m| m.get("retire_capabilities").and_then(Json::as_bool))
        .unwrap_or(false);

    let mut synced = Vec::new();
    if !skip_specs {
        let mut delta_caps = Vec::new();
        let ch_specs = ch_dir.join("specs");
        collect_spec_files(&ch_specs, &ch_specs, &mut delta_caps);
        delta_caps.sort();
        for cap in delta_caps {
            let delta_text = fs::read_to_string(ch_specs.join(&cap).join("spec.md"))
                .map_err(|e| format!("read delta {cap}: {e}"))?;
            let living_path = specs_dir.join(&cap).join("spec.md");
            if let Some(synced_name) =
                merge_delta_into_living(&cap, &delta_text, &living_path, retire)?
            {
                synced.push(Json::s(synced_name));
            }
        }
    }

    if fs::rename(&ch_dir, &target_dir).is_err() {
        copy_dir_recursive(&ch_dir, &target_dir)?;
        fs::remove_dir_all(&ch_dir).map_err(|e| format!("cleanup {}: {e}", ch_dir.display()))?;
    }

    Ok(Json::obj(vec![
        ("ok", Json::Bool(true)),
        ("change", Json::s(slug)),
        ("archived_to", Json::s(target_dir.display().to_string())),
        ("synced_specs", Json::Array(synced)),
    ]))
}

pub fn status_snapshot(dir: &Path) -> Json {
    let (_, _, archive_dir, deferred_path) = spec_roots(dir);
    let living = list_living_specs(dir);
    let mut active = Vec::new();
    for ch_dir in list_active_change_dirs(dir) {
        let slug = ch_dir
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_string();
        let meta = fs::read_to_string(ch_dir.join(".primer-change.json"))
            .ok()
            .and_then(|s| json::parse(&s).ok());
        let (done, total) = fs::read_to_string(ch_dir.join("tasks.md"))
            .ok()
            .map(|t| {
                let (d, tot, _, _) = parse_tasks(&t);
                (d, tot)
            })
            .unwrap_or((0, 0));
        active.push(Json::obj(vec![
            ("slug", Json::s(slug)),
            (
                "track",
                Json::s(
                    meta.as_ref()
                        .and_then(|m| m.get("track").and_then(Json::as_str))
                        .unwrap_or("full-depth"),
                ),
            ),
            (
                "risk_tier",
                Json::s(
                    meta.as_ref()
                        .and_then(|m| m.get("risk_tier").and_then(Json::as_str))
                        .unwrap_or("P2"),
                ),
            ),
            ("tasks_done", Json::usize_val(done)),
            ("tasks_total", Json::usize_val(total)),
        ]));
    }
    let archived_count = fs::read_dir(&archive_dir)
        .ok()
        .map(|it| {
            it.filter_map(Result::ok)
                .filter(|e| e.path().is_dir())
                .count()
        })
        .unwrap_or(0);
    let deferred_count = fs::read_to_string(&deferred_path)
        .ok()
        .map(|s| s.lines().filter(|l| !l.trim().is_empty()).count())
        .unwrap_or(0);

    Json::obj(vec![
        ("ok", Json::Bool(true)),
        (
            "living_specs",
            Json::Array(living.into_iter().map(Json::s).collect()),
        ),
        ("active_changes", Json::Array(active)),
        ("archived_count", Json::usize_val(archived_count)),
        ("deferred_count", Json::usize_val(deferred_count)),
    ])
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!(
            "Usage: primer spec <init|analyze|validate|verify|archive|status> <dir> [options...]"
        );
        return if args.is_empty() { 2 } else { 0 };
    }

    let sub = args[0].as_str();
    let parsed = match cli::parse(
        &args[1..],
        &["scaffold", "strict", "record-deferred", "help"],
    ) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let dir = Path::new(
        parsed
            .positionals
            .first()
            .map(String::as_str)
            .unwrap_or("."),
    );

    match sub {
        "init" => match init_dirs(dir) {
            Ok((specs, changes, archive, _)) => {
                println!(
                    "{}",
                    Json::obj(vec![
                        ("ok", Json::Bool(true)),
                        ("root", Json::s(dir.join(".primer").display().to_string())),
                        ("specs_dir", Json::s(specs.display().to_string())),
                        ("changes_dir", Json::s(changes.display().to_string())),
                        ("archive_dir", Json::s(archive.display().to_string())),
                    ])
                    .to_pretty_string()
                );
                0
            }
            Err(e) => {
                eprintln!("{e}");
                1
            }
        },
        "analyze" => {
            let Some(prompt) = parsed.opt("prompt") else {
                eprintln!("Missing --prompt");
                return 2;
            };
            let intent = parsed.opt("intent").unwrap_or("new_project");
            let mut analysis = analyze_change(dir, prompt, intent, parsed.opt("change"));
            if parsed.has_flag("scaffold") {
                match scaffold_change(dir, prompt, &analysis) {
                    Ok(p) => analysis.set("scaffolded_dir", Json::s(p.display().to_string())),
                    Err(e) => {
                        eprintln!("{e}");
                        return 1;
                    }
                }
            }
            println!("{}", analysis.to_pretty_string());
            0
        }
        "validate" => {
            let rep = validate_workspace(dir, parsed.opt("change"), parsed.has_flag("strict"));
            let ok = rep.get("ok").and_then(Json::as_bool).unwrap_or(false);
            println!("{}", rep.to_pretty_string());
            if ok { 0 } else { 1 }
        }
        "verify" => {
            let Some(slug) = parsed.opt("change") else {
                eprintln!("Missing --change <slug>");
                return 2;
            };
            let rep = verify_change(
                dir,
                slug,
                parsed.has_flag("record-deferred"),
                parsed.opt("waive"),
            );
            let ok = rep.get("ok").and_then(Json::as_bool).unwrap_or(false);
            println!("{}", rep.to_pretty_string());
            if ok { 0 } else { 1 }
        }
        "archive" => {
            let Some(slug) = parsed.opt("change") else {
                eprintln!("Missing --change <slug>");
                return 2;
            };
            match archive_change(dir, slug) {
                Ok(rep) => {
                    println!("{}", rep.to_pretty_string());
                    0
                }
                Err(e) => {
                    println!(
                        "{}",
                        Json::obj(vec![("ok", Json::Bool(false)), ("error", Json::s(e))])
                            .to_pretty_string()
                    );
                    1
                }
            }
        }
        "status" => {
            println!("{}", status_snapshot(dir).to_pretty_string());
            0
        }
        other => {
            eprintln!("Unknown spec subcommand: {other}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(tag: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("primer_spec_{tag}_{}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(&p).expect("create temp");
        p
    }

    #[test]
    fn full_lifecycle_init_analyze_validate_verify_archive() {
        let dir = temp_dir("lifecycle");
        fs::create_dir_all(dir.join("src")).expect("src dir");
        fs::write(dir.join("DESIGN.md"), "# DESIGN.md\n").expect("design");

        let analysis = analyze_change(
            &dir,
            "add dark mode toggle",
            "add_feature",
            Some("add-dark-mode"),
        );
        assert_eq!(
            analysis.get("repo_mode").and_then(Json::as_str),
            Some("brownfield")
        );
        assert_eq!(
            analysis.get("track").and_then(Json::as_str),
            Some("full-depth")
        );
        scaffold_change(&dir, "add dark mode toggle", &analysis).expect("scaffold");

        let val = validate_workspace(&dir, Some("add-dark-mode"), true);
        assert_eq!(val.get("ok").and_then(Json::as_bool), Some(true), "{val:?}");

        // Before ticking tasks, verify MUST return FAIL
        let v_fail = verify_change(&dir, "add-dark-mode", false, None);
        assert_eq!(v_fail.get("verdict").and_then(Json::as_str), Some("FAIL"));

        // Complete tasks
        let tasks_path = dir.join(".primer/changes/add-dark-mode/tasks.md");
        let checked = fs::read_to_string(&tasks_path)
            .expect("tasks")
            .replace("- [ ]", "- [x]");
        fs::write(&tasks_path, checked).expect("write tasks");

        let v_ok = verify_change(&dir, "add-dark-mode", false, None);
        assert_eq!(
            v_ok.get("verdict").and_then(Json::as_str),
            Some("PASS"),
            "{v_ok:?}"
        );

        let arch = archive_change(&dir, "add-dark-mode").expect("archive");
        assert_eq!(arch.get("ok").and_then(Json::as_bool), Some(true));

        let living =
            fs::read_to_string(dir.join(".primer/specs/ui-theme/spec.md")).expect("living spec");
        assert!(living.contains("## Requirements"));
        assert!(!living.contains("## ADDED Requirements"));
        assert_eq!(
            validate_workspace(&dir, None, true)
                .get("ok")
                .and_then(Json::as_bool),
            Some(true)
        );
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn validator_catches_three_hash_scenario_missing_then_and_long_req() {
        let mut errs = Vec::new();
        let mut warns = Vec::new();
        let long_desc = "a".repeat(520);
        let bad = format!(
            "# Delta\n\n## ADDED Requirements\n\n### Requirement: Bad req\n{long_desc}\n\n### Scenario: Wrong hash\n- WHEN x\n- THEN y\n\n#### Scenario: Missing then\n- WHEN x\n- AND wait\n"
        );
        validate_spec_file("x.md", &bad, false, false, true, &mut errs, &mut warns);
        assert!(errs.iter().any(|e| e.contains("4 hashes")));
        assert!(errs.iter().any(|e| e.contains("max 500")));
        assert!(errs.iter().any(|e| e.contains("THEN")));
        assert!(errs.iter().any(|e| e.contains("SHALL or MUST")));
    }

    #[test]
    fn validator_catches_invalid_task_marker_and_missing_baseline_modified() {
        let (_, _, _, invalid) = parse_tasks("- [x] done\n- [~] fuzzy\n");
        assert_eq!(invalid.len(), 1);
        let mut errs = Vec::new();
        let mut warns = Vec::new();
        let bad_mod = "## MODIFIED Requirements\n\n### Requirement: Foo\nThe system SHALL work.\n\n#### Scenario: Ok\n- WHEN a\n- THEN b\n";
        validate_spec_file("m.md", bad_mod, false, false, true, &mut errs, &mut warns);
        assert!(errs.iter().any(|e| e.contains("no baseline living spec")));
    }
}
