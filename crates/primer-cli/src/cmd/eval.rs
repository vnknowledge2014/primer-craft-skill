use std::fs;
use std::path::Path;

use crate::cli;
use crate::cmd::{check_design, lint_ste, plan::build_plan, spec, verify_svg};
use crate::json::Json;

const BANNED_EXTS: &[&str] = &["py", "sh", "js", "mjs", "ts"];
const STALE_REFS: &[&str] = &[
    "primer_loop.py",
    "check_design_md.py",
    "lint_ste_copy.py",
    "verify_primer_svg.py",
    "run_lighthouse.sh",
];
const REQUIRED_HEADINGS: &[&str] = &[
    "## Prerequisites",
    "## Error Handling",
    "## Anti-Patterns",
    "## Examples",
];

fn walk_for_non_rust_scripts(dir: &Path, found: &mut Vec<String>) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.filter_map(Result::ok) {
        let p = entry.path();
        if p.is_dir() {
            walk_for_non_rust_scripts(&p, found);
        } else if let Some(ext) = p.extension().and_then(|s| s.to_str())
            && BANNED_EXTS.contains(&ext.to_ascii_lowercase().as_str())
        {
            found.push(p.display().to_string());
        }
    }
}

struct FrontmatterInfo<'a> {
    name: Option<&'a str>,
    has_desc: bool,
    has_argument_hint: bool,
    has_user_invocable_false: bool,
}

fn check_frontmatter(txt: &str) -> FrontmatterInfo<'_> {
    let empty = FrontmatterInfo {
        name: None,
        has_desc: false,
        has_argument_hint: false,
        has_user_invocable_false: false,
    };
    let Some(rest) = txt.strip_prefix("---\n") else {
        return empty;
    };
    let Some((fm, _)) = rest.split_once("\n---") else {
        return empty;
    };
    let name = fm.lines().find_map(|l| {
        l.strip_prefix("name:")
            .map(str::trim)
            .filter(|v| !v.is_empty())
    });
    let has_desc = fm.lines().any(|l| {
        l.strip_prefix("description:")
            .is_some_and(|v| !v.trim().is_empty())
    });
    let has_argument_hint = fm.lines().any(|l| {
        l.strip_prefix("argument-hint:")
            .is_some_and(|v| !v.trim().is_empty())
    });
    let has_user_invocable_false = fm.lines().any(|l| {
        l.strip_prefix("user-invocable:")
            .is_some_and(|v| v.trim() == "false")
    });
    FrontmatterInfo {
        name,
        has_desc,
        has_argument_hint,
        has_user_invocable_false,
    }
}

fn check_internal_file_refs(skill_dir: &Path, skill_md: &str, broken: &mut Vec<String>) {
    for prefix in ["references/", "assets/"] {
        let mut cursor = 0usize;
        while let Some(rel) = skill_md[cursor..].find(prefix) {
            let start = cursor + rel;
            let rest = &skill_md[start..];
            let mut end_len = 0usize;
            for ch in rest.chars() {
                if ch.is_ascii_alphanumeric() || matches!(ch, '/' | '-' | '_' | '.') {
                    end_len += ch.len_utf8();
                } else {
                    break;
                }
            }
            let cand = rest[..end_len].trim_end_matches('.');
            // Only validate concrete file paths (not bare directory mentions like `references/`)
            if cand.len() > prefix.len()
                && !cand.ends_with('/')
                && cand.contains('.')
                && !skill_dir.join(cand).exists()
            {
                broken.push(cand.to_string());
            }
            cursor = start + prefix.len();
        }
    }
}

struct RouteCase {
    prompt: &'static str,
    tier: &'static str,
    mode: &'static str,
    quick: bool,
    expect_intent: &'static str,
    expect_grill: bool,
    expect_skill: &'static str,
    expect_tvos_warn: bool,
    expect_lang: Option<&'static str>,
    expect_track: Option<&'static str>,
    expect_risk: Option<&'static str>,
    expect_stack_tier: Option<&'static str>,
    expect_effect_flash_warn: bool,
}

impl RouteCase {
    #[allow(clippy::too_many_arguments)]
    const fn basic(
        prompt: &'static str,
        tier: &'static str,
        mode: &'static str,
        quick: bool,
        expect_intent: &'static str,
        expect_grill: bool,
        expect_skill: &'static str,
        expect_tvos_warn: bool,
    ) -> Self {
        Self {
            prompt,
            tier,
            mode,
            quick,
            expect_intent,
            expect_grill,
            expect_skill,
            expect_tvos_warn,
            expect_lang: None,
            expect_track: None,
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        }
    }
}

fn routing_cases() -> Vec<RouteCase> {
    vec![
        RouteCase::basic(
            "dạy vật lý lượng tử cho học sinh cấp 3",
            "flash",
            "agent",
            false,
            "new_project",
            true,
            "primer-zero-cost",
            false,
        ),
        RouteCase::basic(
            "giúp tôi làm web học lịch sử",
            "flash",
            "agent",
            false,
            "new_project",
            true,
            "primer-architect",
            false,
        ),
        RouteCase::basic(
            "build me a primer about coffee roasting",
            "frontier",
            "agent",
            false,
            "new_project",
            true,
            "primer-diagrams",
            false,
        ),
        RouteCase::basic(
            "tạo web song ngữ pwa dạy toán không cần ai nhanh",
            "flash",
            "agent",
            false,
            "new_project",
            false,
            "primer-play",
            false,
        ),
        RouteCase::basic(
            "dạy tiếng anh bằng web pwa song ngữ có ollama local mvp",
            "flash",
            "agent",
            false,
            "new_project",
            false,
            "primer-local-ai",
            false,
        ),
        RouteCase::basic(
            "làm app học hóa học 3d cutaway",
            "flash",
            "agent",
            true,
            "new_project",
            false,
            "primer-sim-3d",
            false,
        ),
        RouteCase::basic(
            "make a smart tv app on apple tv tvos to learn chess",
            "flash",
            "agent",
            true,
            "new_project",
            false,
            "primer-platforms",
            true,
        ),
        RouteCase::basic(
            "single file html chat-lite lesson about fractions",
            "flash",
            "chat-lite",
            true,
            "new_project",
            false,
            "primer-diagrams",
            false,
        ),
        RouteCase::basic(
            "tạo desktop app tauri học nhạc lý song ngữ có ollama overdrive",
            "frontier",
            "agent",
            false,
            "new_project",
            false,
            "primer-platforms",
            false,
        ),
        RouteCase::basic(
            "fix bug svg overlap in lesson 3",
            "flash",
            "agent",
            false,
            "fix_bug",
            false,
            "primer-diagrams",
            false,
        ),
        RouteCase::basic(
            "sửa lỗi contrast màu chữ trong dark mode",
            "flash",
            "agent",
            false,
            "fix_bug",
            false,
            "primer-design-md",
            false,
        ),
        RouteCase::basic(
            "fix bug copy slop warnings in lessons.json",
            "flash",
            "agent",
            false,
            "fix_bug",
            false,
            "primer-copy-ste",
            false,
        ),
        RouteCase::basic(
            "đổi màu theme và typography trong DESIGN.md",
            "flash",
            "agent",
            false,
            "upgrade_design",
            false,
            "primer-design-md",
            false,
        ),
        RouteCase::basic(
            "restyle dark mode palette",
            "frontier",
            "agent",
            false,
            "upgrade_design",
            false,
            "primer-taste",
            false,
        ),
        RouteCase::basic(
            "add ollama local ai tutor to my site",
            "flash",
            "agent",
            false,
            "add_local_ai",
            false,
            "primer-local-ai",
            false,
        ),
        RouteCase::basic(
            "gắn gia sư ai byok chạy cục bộ",
            "frontier",
            "agent",
            false,
            "add_local_ai",
            false,
            "primer-zero-cost",
            false,
        ),
        RouteCase::basic(
            "port to tauri desktop app",
            "flash",
            "agent",
            false,
            "port_platform",
            false,
            "primer-platforms",
            false,
        ),
        RouteCase::basic(
            "port this primer to android tv smart tv",
            "flash",
            "agent",
            false,
            "port_platform",
            false,
            "primer-platforms",
            false,
        ),
        RouteCase::basic(
            "support apple tv tvos native",
            "flash",
            "agent",
            false,
            "port_platform",
            false,
            "primer-platforms",
            true,
        ),
        RouteCase::basic(
            "run lighthouse audit and verify",
            "flash",
            "agent",
            false,
            "verify_only",
            false,
            "primer-verify",
            false,
        ),
        RouteCase::basic(
            "compile book pdf book en/vi",
            "flash",
            "agent",
            false,
            "book_compile",
            false,
            "primer-copy-ste",
            false,
        ),
        RouteCase::basic(
            "xuất sách markdown từ json",
            "flash",
            "agent",
            false,
            "book_compile",
            false,
            "primer-copy-ste",
            false,
        ),
        RouteCase::basic(
            "add undo and 3-tier hints to lesson 5",
            "flash",
            "agent",
            false,
            "add_feature",
            false,
            "primer-play",
            false,
        ),
        RouteCase::basic(
            "thêm webaudio sound và quiz",
            "flash",
            "agent",
            false,
            "add_feature",
            false,
            "primer-play",
            false,
        ),
        RouteCase::basic(
            "add 3d cutaway view to turbine lesson",
            "flash",
            "agent",
            false,
            "add_feature",
            false,
            "primer-sim-3d",
            false,
        ),
        RouteCase::basic(
            "hi",
            "flash",
            "agent",
            false,
            "new_project",
            true,
            "primer-architect",
            false,
        ),
        // Regression & OpenSpec + BMAD v7 cases
        RouteCase {
            prompt: "xây dựng ứng dụng học tiếng Anh chuẩn IELTS",
            tier: "frontier",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: Some("bilingual"),
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "tạo web học english only cho người bản ngữ",
            tier: "flash",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: Some("en"),
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "fix bug broken button spacing",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "fix_bug",
            expect_grill: false,
            expect_skill: "primer-verify",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("fast-lane"),
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "new app with BYOK api key security and xss protection",
            tier: "flash",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("full-depth"),
            expect_risk: Some("P0"),
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "add dark mode theme toggle to existing primer",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "add_feature",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("full-depth"),
            expect_risk: Some("P2"),
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "tạo ứng dụng web học tập tương tác trực quan về dựng video bằng Concat app nối với gemma4:31b-cloud trên Ollama local/cloud song ngữ",
            tier: "frontier",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: Some("bilingual"),
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "tạo ứng dụng web dựng video đầy đủ tính năng chạy trực tiếp trong trình duyệt không cần cài desktop app, có AI gemma4:31b-cloud chỉnh sửa video trực tiếp song ngữ",
            tier: "frontier",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-spec",
            expect_tvos_warn: false,
            expect_lang: Some("bilingual"),
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: None,
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "build an interactive DSP audio engine lab with rust wasm and tauri desktop",
            tier: "frontier",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: Some("tier-l-rust-wasm"),
            expect_effect_flash_warn: false,
        },
        RouteCase {
            prompt: "build an offline-first local AI lab with effect-ts and ollama",
            tier: "flash",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-local-ai",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: Some("tier-l-effect-ts"),
            expect_effect_flash_warn: true,
        },
        RouteCase {
            prompt: "build an in-browser compiler workbench with rust wasm and effect-ts",
            tier: "frontier",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-architect",
            expect_tvos_warn: false,
            expect_lang: None,
            expect_track: Some("full-depth"),
            expect_risk: None,
            expect_stack_tier: Some("tier-xl-rust-wasm-effect-ts"),
            expect_effect_flash_warn: false,
        },
    ]
}

/// Planted-defect mutation sensitivity probes (inspired by bmad-eval-quality).
fn run_mutation_probes(errors: &mut Vec<String>) -> (usize, usize) {
    let mut probes: Vec<(&str, bool)> = Vec::new();

    // 1. Low-contrast DESIGN.md
    let m1 = check_design::check_text(
        "m1.md",
        "## Overview\nX.\n## Colors\n- Light: canvas `#ffffff`, ink `#dddddd`.\n## Typography\nA.\n## Layout\nA.\n## Elevation\nA.\n## Shapes\nA.\n## Components\nA.\n## Motion\nA.\n## Do's and Don'ts\nA.\n",
    );
    probes.push((
        "low_contrast_design_md",
        m1.get("ok").and_then(Json::as_bool) == Some(false),
    ));

    // 2. Over-budget DESIGN.md (>2600 chars)
    let filler = "x".repeat(2700);
    let m2 = check_design::check_text(
        "m2.md",
        &format!(
            "## Overview\n{filler}\n## Colors\n- Light: canvas `#ffffff`, ink `#111111`.\n## Typography\nA.\n## Layout\nA.\n## Elevation\nA.\n## Shapes\nA.\n## Components\nA.\n## Motion\nA.\n## Do's and Don'ts\nA.\n"
        ),
    );
    probes.push((
        "over_budget_design_md",
        m2.get("ok").and_then(Json::as_bool) == Some(false),
    ));

    // 3. Banned AI slop word
    let (mut e3, mut w3) = (Vec::new(), Vec::new());
    lint_ste::check_text(
        "s.desc",
        "This offers a seamless workflow.",
        "description",
        &mut e3,
        &mut w3,
    );
    probes.push(("slop_word_seamless", !e3.is_empty()));

    // 4. Over-20-word procedure sentence
    let (mut e4, mut w4) = (Vec::new(), Vec::new());
    lint_ste::check_text(
        "s.procedure",
        "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone.",
        "procedure",
        &mut e4,
        &mut w4,
    );
    probes.push(("long_procedure_sentence", !e4.is_empty()));

    // 5. Diagonal SVG line
    let (mut e5, mut w5) = (Vec::new(), Vec::new());
    verify_svg::verify_svg_block(
        r#"<svg role="img" aria-labelledby="t d"><title id="t">X</title><desc id="d">Y</desc><line x1="0" y1="0" x2="40" y2="40"/></svg>"#,
        1,
        &mut e5,
        &mut w5,
    );
    probes.push((
        "diagonal_svg_line",
        e5.iter().any(|m| m.contains("diagonal")),
    ));

    // 6. Overlapping SVG nodes
    let (mut e6, mut w6) = (Vec::new(), Vec::new());
    verify_svg::verify_svg_block(
        r#"<svg role="img" aria-labelledby="t d"><title id="t">X</title><desc id="d">Y</desc><g data-node="a"><rect x="0" y="0" width="80" height="50"/></g><g data-node="b"><rect x="40" y="10" width="80" height="50"/></g></svg>"#,
        1,
        &mut e6,
        &mut w6,
    );
    probes.push((
        "overlapping_svg_nodes",
        e6.iter().any(|m| m.contains("overlaps")),
    ));

    // 7. Nested dark CSS contrast defect
    let (mut e7, mut w7) = (Vec::new(), Vec::new());
    verify_svg::verify_css_contrast(
        ":root { --canvas: #ffffff; --ink: #111111; @media (prefers-color-scheme: dark) { --canvas: #0f1523; --ink: #141a28; } }",
        "m7.css",
        &mut e7,
        &mut w7,
    );
    probes.push(("nested_dark_css_contrast", !e7.is_empty()));

    // 8–11. OpenSpec mutation probes in isolated temp dir
    let tdir = std::env::temp_dir().join(format!("primer_eval_mut_{}", std::process::id()));
    let _ = fs::remove_dir_all(&tdir);
    if spec::init_dirs(&tdir).is_ok() {
        let ch = tdir.join(".primer/changes/mut-ch");
        let sp = ch.join("specs/cap");
        let _ = fs::create_dir_all(&sp);
        let _ = fs::write(
            ch.join(".primer-change.json"),
            r#"{"slug":"mut-ch","track":"full-depth","risk_tier":"P1","skip_specs":false}"#,
        );

        // 8. 3-hash scenario
        let _ = fs::write(
            sp.join("spec.md"),
            "## Purpose\nProvides a valid purpose string exceeding fifty characters easily.\n## ADDED Requirements\n### Requirement: X\nThe system SHALL work.\n### Scenario: Bad\n- WHEN a\n- THEN b\n",
        );
        let v8 = spec::validate_workspace(&tdir, Some("mut-ch"), true);
        probes.push((
            "spec_three_hash_scenario",
            v8.get("ok").and_then(Json::as_bool) == Some(false),
        ));

        // 9. Missing THEN under --strict
        let _ = fs::write(
            sp.join("spec.md"),
            "## Purpose\nProvides a valid purpose string exceeding fifty characters easily.\n## ADDED Requirements\n### Requirement: X\nThe system SHALL work.\n#### Scenario: No then\n- WHEN a\n- AND waiting\n",
        );
        let v9 = spec::validate_workspace(&tdir, Some("mut-ch"), true);
        probes.push((
            "spec_missing_then_strict",
            v9.get("ok").and_then(Json::as_bool) == Some(false),
        ));

        // 10. Residual delta header in living spec
        let liv = tdir.join(".primer/specs/bad-living");
        let _ = fs::create_dir_all(&liv);
        let _ = fs::write(
            liv.join("spec.md"),
            "# Bad Living\n## ADDED Requirements\n### Requirement: Z\nThe system SHALL fail.\n#### Scenario: S\n- WHEN a\n- THEN b\n",
        );
        let v10 = spec::validate_workspace(&tdir, None, false);
        probes.push((
            "living_spec_residual_delta",
            v10.get("ok").and_then(Json::as_bool) == Some(false),
        ));

        // 11. Unchecked task triggers FAIL verdict on verify
        let _ = fs::write(
            sp.join("spec.md"),
            "## Purpose\nProvides a valid purpose string exceeding fifty characters easily.\n## ADDED Requirements\n### Requirement: X\nThe system SHALL work.\n#### Scenario: Ok\n- WHEN a\n- THEN b\n",
        );
        let _ = fs::write(ch.join("tasks.md"), "- [ ] 1.1 Unfinished task\n");
        let v11 = spec::verify_change(&tdir, "mut-ch", false, None);
        probes.push((
            "spec_verify_incomplete_task_fails",
            v11.get("verdict").and_then(Json::as_str) == Some("FAIL"),
        ));
    }
    let _ = fs::remove_dir_all(&tdir);

    // 12. OS color emoji in UI chrome
    let mut e12 = Vec::new();
    verify_svg::check_ui_emojis("<button>🔍 Search</button>", "m12.html", false, &mut e12);
    probes.push(("ui_chrome_emoji_banned", !e12.is_empty()));

    let total = probes.len();
    let mut passed = 0usize;
    for (name, caught) in probes {
        if caught {
            passed += 1;
        } else {
            errors.push(format!(
                "Mutation probe BLIND SPOT: '{name}' was not caught!"
            ));
        }
    }
    (passed, total)
}

pub fn run(args: &[String]) -> i32 {
    if args.iter().any(|a| a == "-h" || a == "--help") {
        eprintln!("Usage: primer eval [--skills-dir skills]");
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
    let mut errors = Vec::new();
    let mut skill_checks = Vec::new();
    let mut broken_refs_total = 0usize;

    // 1. Ensure 0 non-Rust scripts exist under skills/
    let mut non_rust = Vec::new();
    walk_for_non_rust_scripts(skills_dir, &mut non_rust);
    if !non_rust.is_empty() {
        errors.push(format!("Non-Rust scripts found in skills/: {non_rust:?}"));
    }

    // 2. Audit all primer-*/SKILL.md files + internal file refs
    let mut skill_dirs = Vec::new();
    if let Ok(entries) = fs::read_dir(skills_dir) {
        for e in entries.filter_map(Result::ok) {
            let p = e.path();
            if p.is_dir() && p.join("SKILL.md").exists() {
                skill_dirs.push(p);
            }
        }
    }
    skill_dirs.sort();
    if skill_dirs.is_empty() {
        errors.push(format!(
            "No SKILL.md directories found under {}",
            skills_dir.display()
        ));
    } else if !skill_dirs
        .iter()
        .any(|sd| sd.file_name().and_then(|s| s.to_str()) == Some("primer"))
    {
        errors.push("Missing required entry skill directory 'primer'".to_string());
    }

    for sd in &skill_dirs {
        let name = sd.file_name().and_then(|s| s.to_str()).unwrap_or("unknown");
        let path = sd.join("SKILL.md");
        let Ok(txt) = fs::read_to_string(&path) else {
            errors.push(format!("Cannot read {}", path.display()));
            continue;
        };
        let bytes = txt.len();
        let fm = check_frontmatter(&txt);
        let mut s_errs = Vec::new();
        if fm.name.is_none() || !fm.has_desc {
            s_errs.push("missing frontmatter name/description".to_string());
        } else if fm.name != Some(name) {
            s_errs.push(format!(
                "frontmatter name {:?} != directory name '{name}'",
                fm.name
            ));
        }
        if name == "primer" && !fm.has_argument_hint {
            s_errs.push("entry skill 'primer' missing frontmatter argument-hint".to_string());
        }
        if name != "primer" && !fm.has_user_invocable_false {
            s_errs.push("specialist skill missing 'user-invocable: false'".to_string());
        }
        if !(500..=5000).contains(&bytes) {
            s_errs.push(format!("size {bytes} bytes outside 500..=5000"));
        }
        for h in REQUIRED_HEADINGS {
            if !txt.contains(h) {
                s_errs.push(format!("missing heading {h}"));
            }
        }
        for stale in STALE_REFS {
            if txt.contains(stale) {
                s_errs.push(format!("stale legacy script ref: {stale}"));
            }
        }
        let mut broken = Vec::new();
        check_internal_file_refs(sd, &txt, &mut broken);
        broken_refs_total += broken.len();
        for br in broken {
            s_errs.push(format!("broken internal ref: {br}"));
        }
        if let Ok(ref_entries) = fs::read_dir(sd.join("references")) {
            for re in ref_entries.filter_map(Result::ok) {
                if let Ok(rtxt) = fs::read_to_string(re.path()) {
                    for stale in STALE_REFS {
                        if rtxt.contains(stale) {
                            s_errs.push(format!(
                                "stale ref '{stale}' in {}",
                                re.file_name().to_string_lossy()
                            ));
                        }
                    }
                }
            }
        }
        let ok = s_errs.is_empty();
        if !ok {
            for se in &s_errs {
                errors.push(format!("[{name}] {se}"));
            }
        }
        skill_checks.push(Json::obj(vec![
            ("skill", Json::s(name)),
            ("bytes", Json::usize_val(bytes)),
            ("ok", Json::Bool(ok)),
            (
                "errors",
                Json::Array(s_errs.into_iter().map(Json::s).collect()),
            ),
        ]));
    }

    // 3. Deterministic routing benchmark
    let cases = routing_cases();
    let total_cases = cases.len();
    let mut passed_cases = 0usize;
    let dummy_dir = Path::new("/nonexistent_eval_dir");
    for (i, c) in cases.iter().enumerate() {
        let plan = build_plan(c.prompt, dummy_dir, c.tier, c.mode, None, c.quick);
        let intent = plan.get("intent").and_then(Json::as_str).unwrap_or("");
        let grill = plan
            .get("needs_grill_me")
            .and_then(Json::as_bool)
            .unwrap_or(false);
        let steps = plan.get("steps").and_then(Json::as_array).unwrap_or(&[]);
        let has_skill = steps.iter().any(|s| {
            s.get("skills")
                .and_then(Json::as_array)
                .is_some_and(|arr| arr.iter().any(|sk| sk.as_str() == Some(c.expect_skill)))
        });
        let flash_ok = c.tier != "flash"
            || steps.iter().all(|s| {
                s.get("skills")
                    .and_then(Json::as_array)
                    .is_some_and(|arr| arr.len() <= 1)
            });
        let has_tvos_warn = plan
            .get("warnings")
            .and_then(Json::as_array)
            .is_some_and(|w| {
                w.iter()
                    .any(|x| x.as_str().is_some_and(|s| s.contains("tvOS")))
            });
        let lang_ok = match c.expect_lang {
            Some(exp) => {
                plan.get("resolved")
                    .and_then(|r| r.get("audience_lang"))
                    .and_then(Json::as_str)
                    == Some(exp)
            }
            None => true,
        };
        let track_ok = match c.expect_track {
            Some(exp) => plan.get("track").and_then(Json::as_str) == Some(exp),
            None => true,
        };
        let risk_ok = match c.expect_risk {
            Some(exp) => plan.get("risk_tier").and_then(Json::as_str) == Some(exp),
            None => true,
        };
        let stack_ok = match c.expect_stack_tier {
            Some(exp) => {
                plan.get("resolved")
                    .and_then(|r| r.get("stack_tier"))
                    .and_then(Json::as_str)
                    == Some(exp)
            }
            None => true,
        };
        let has_effect_flash_warn =
            plan.get("warnings")
                .and_then(Json::as_array)
                .is_some_and(|w| {
                    w.iter()
                        .any(|x| x.as_str().is_some_and(|s| s.contains("Effect-TS")))
                });

        if intent == c.expect_intent
            && grill == c.expect_grill
            && has_skill
            && flash_ok
            && has_tvos_warn == c.expect_tvos_warn
            && lang_ok
            && track_ok
            && risk_ok
            && stack_ok
            && has_effect_flash_warn == c.expect_effect_flash_warn
        {
            passed_cases += 1;
        } else {
            errors.push(format!(
                "Route case #{i} failed for '{}': intent={intent} (exp {}), grill={grill} (exp {}), skill={} ({has_skill}), flash_ok={flash_ok}, tvos_warn={has_tvos_warn} (exp {}), lang_ok={lang_ok}, track_ok={track_ok}, risk_ok={risk_ok}, stack_ok={stack_ok}, effect_warn={has_effect_flash_warn} (exp {})",
                c.prompt,
                c.expect_intent,
                c.expect_grill,
                c.expect_skill,
                c.expect_tvos_warn,
                c.expect_effect_flash_warn
            ));
        }
    }

    // 4. Planted-defect mutation sensitivity probes
    let (mut_passed, mut_total) = run_mutation_probes(&mut errors);

    let ok = errors.is_empty();
    let rep = Json::obj(vec![
        ("ok", Json::Bool(ok)),
        ("skills_audited", Json::usize_val(skill_dirs.len())),
        ("non_rust_scripts_found", Json::usize_val(non_rust.len())),
        ("broken_refs_found", Json::usize_val(broken_refs_total)),
        ("routing_cases_passed", Json::usize_val(passed_cases)),
        ("routing_cases_total", Json::usize_val(total_cases)),
        ("mutation_probes_passed", Json::usize_val(mut_passed)),
        ("mutation_probes_total", Json::usize_val(mut_total)),
        ("skill_checks", Json::Array(skill_checks)),
        (
            "errors",
            Json::Array(errors.into_iter().map(Json::s).collect()),
        ),
    ]);
    println!("{}", rep.to_pretty_string());
    if ok { 0 } else { 1 }
}
