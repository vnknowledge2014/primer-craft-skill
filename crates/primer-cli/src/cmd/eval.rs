use std::fs;
use std::path::Path;

use crate::cli;
use crate::cmd::plan::build_plan;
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

fn check_frontmatter(txt: &str) -> (bool, bool) {
    let Some(rest) = txt.strip_prefix("---\n") else {
        return (false, false);
    };
    let Some((fm, _)) = rest.split_once("\n---") else {
        return (false, false);
    };
    let has_name = fm.lines().any(|l| l.starts_with("name:") && l.len() > 6);
    let has_desc = fm
        .lines()
        .any(|l| l.starts_with("description:") && l.len() > 13);
    (has_name, has_desc)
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
}

fn routing_cases() -> Vec<RouteCase> {
    vec![
        RouteCase {
            prompt: "dạy vật lý lượng tử cho học sinh cấp 3",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: true,
            expect_skill: "primer-zero-cost",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "giúp tôi làm web học lịch sử",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: true,
            expect_skill: "primer-architect",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "build me a primer about coffee roasting",
            tier: "frontier",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: true,
            expect_skill: "primer-diagrams",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "tạo web song ngữ pwa dạy toán không cần ai nhanh",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-play",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "dạy tiếng anh bằng web pwa song ngữ có ollama local mvp",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-local-ai",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "làm app học hóa học 3d cutaway",
            tier: "flash",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-sim-3d",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "make a smart tv app on apple tv tvos to learn chess",
            tier: "flash",
            mode: "agent",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: true,
        },
        RouteCase {
            prompt: "single file html chat-lite lesson about fractions",
            tier: "flash",
            mode: "chat-lite",
            quick: true,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-diagrams",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "tạo desktop app tauri học nhạc lý song ngữ có ollama overdrive",
            tier: "frontier",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "fix bug svg overlap in lesson 3",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "fix_bug",
            expect_grill: false,
            expect_skill: "primer-diagrams",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "sửa lỗi contrast màu chữ trong dark mode",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "fix_bug",
            expect_grill: false,
            expect_skill: "primer-design-md",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "fix bug copy slop warnings in lessons.json",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "fix_bug",
            expect_grill: false,
            expect_skill: "primer-copy-ste",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "đổi màu theme và typography trong DESIGN.md",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "upgrade_design",
            expect_grill: false,
            expect_skill: "primer-design-md",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "restyle dark mode palette",
            tier: "frontier",
            mode: "agent",
            quick: false,
            expect_intent: "upgrade_design",
            expect_grill: false,
            expect_skill: "primer-taste",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "add ollama local ai tutor to my site",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "add_local_ai",
            expect_grill: false,
            expect_skill: "primer-local-ai",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "gắn gia sư ai byok chạy cục bộ",
            tier: "frontier",
            mode: "agent",
            quick: false,
            expect_intent: "add_local_ai",
            expect_grill: false,
            expect_skill: "primer-zero-cost",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "port to tauri desktop app",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "port_platform",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "port this primer to android tv smart tv",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "port_platform",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "support apple tv tvos native",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "port_platform",
            expect_grill: false,
            expect_skill: "primer-platforms",
            expect_tvos_warn: true,
        },
        RouteCase {
            prompt: "run lighthouse audit and verify",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "verify_only",
            expect_grill: false,
            expect_skill: "primer-verify",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "compile book pdf book en/vi",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "book_compile",
            expect_grill: false,
            expect_skill: "primer-copy-ste",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "xuất sách markdown từ json",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "book_compile",
            expect_grill: false,
            expect_skill: "primer-copy-ste",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "add undo and 3-tier hints to lesson 5",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "add_feature",
            expect_grill: false,
            expect_skill: "primer-play",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "thêm webaudio sound và quiz",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "add_feature",
            expect_grill: false,
            expect_skill: "primer-play",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "add 3d cutaway view to turbine lesson",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "add_feature",
            expect_grill: false,
            expect_skill: "primer-sim-3d",
            expect_tvos_warn: false,
        },
        RouteCase {
            prompt: "hi",
            tier: "flash",
            mode: "agent",
            quick: false,
            expect_intent: "new_project",
            expect_grill: true,
            expect_skill: "primer-architect",
            expect_tvos_warn: false,
        },
    ]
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

    // 1. Ensure 0 non-Rust scripts exist under skills/
    let mut non_rust = Vec::new();
    walk_for_non_rust_scripts(skills_dir, &mut non_rust);
    if !non_rust.is_empty() {
        errors.push(format!("Non-Rust scripts found in skills/: {non_rust:?}"));
    }

    // 2. Audit all primer-*/SKILL.md files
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
    }

    for sd in &skill_dirs {
        let name = sd.file_name().and_then(|s| s.to_str()).unwrap_or("unknown");
        let path = sd.join("SKILL.md");
        let Ok(txt) = fs::read_to_string(&path) else {
            errors.push(format!("Cannot read {}", path.display()));
            continue;
        };
        let bytes = txt.len();
        let (has_name, has_desc) = check_frontmatter(&txt);
        let mut s_errs = Vec::new();
        if !has_name || !has_desc {
            s_errs.push("missing frontmatter name/description".to_string());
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

    // 3. Run deterministic routing benchmark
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

        if intent == c.expect_intent
            && grill == c.expect_grill
            && has_skill
            && flash_ok
            && has_tvos_warn == c.expect_tvos_warn
        {
            passed_cases += 1;
        } else {
            errors.push(format!(
                "Route case #{i} failed for '{}': intent={intent} (exp {}), grill={grill} (exp {}), skill={} ({has_skill}), flash_ok={flash_ok}, tvos_warn={has_tvos_warn} (exp {})",
                c.prompt, c.expect_intent, c.expect_grill, c.expect_skill, c.expect_tvos_warn
            ));
        }
    }

    let ok = errors.is_empty();
    let rep = Json::obj(vec![
        ("ok", Json::Bool(ok)),
        ("skills_audited", Json::usize_val(skill_dirs.len())),
        ("non_rust_scripts_found", Json::usize_val(non_rust.len())),
        ("routing_cases_passed", Json::usize_val(passed_cases)),
        ("routing_cases_total", Json::usize_val(total_cases)),
        ("skill_checks", Json::Array(skill_checks)),
        (
            "errors",
            Json::Array(errors.into_iter().map(Json::s).collect()),
        ),
    ]);
    println!("{}", rep.to_pretty_string());
    if ok { 0 } else { 1 }
}
