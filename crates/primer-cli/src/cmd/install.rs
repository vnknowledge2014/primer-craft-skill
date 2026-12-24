use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use crate::cli;
use crate::json::Json;

const MANAGED_MARKER: &str = "<!-- primer-install-managed -->";
const ALL_TARGETS: &[&str] = &[
    "omni", "agents", "claude", "codex", "cursor", "copilot", "qwen",
];
const HOST_TARGETS: &[&str] = &["agents", "claude", "codex", "cursor", "copilot", "qwen"];

fn home_dir() -> Option<PathBuf> {
    env::var_os("HOME")
        .or_else(|| env::var_os("USERPROFILE"))
        .map(PathBuf::from)
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("mkdir {}: {e}", dst.display()))?;
    let entries = fs::read_dir(src).map_err(|e| format!("readdir {}: {e}", src.display()))?;
    for entry in entries.filter_map(Result::ok) {
        let sp = entry.path();
        let dp = dst.join(entry.file_name());
        if sp.is_dir() {
            copy_dir_recursive(&sp, &dp)?;
        } else {
            fs::copy(&sp, &dp)
                .map_err(|e| format!("copy {} -> {}: {e}", sp.display(), dp.display()))?;
        }
    }
    Ok(())
}

fn expand_targets<'a>(raw: &[&'a str]) -> Vec<&'a str> {
    let mut out = Vec::new();
    for t in raw {
        let items: &[&'a str] = match *t {
            "all" => ALL_TARGETS,
            "hosts" => HOST_TARGETS,
            other => {
                if !out.contains(&other) {
                    out.push(other);
                }
                continue;
            }
        };
        for item in items {
            if !out.contains(item) {
                out.push(item);
            }
        }
    }
    out
}

fn base_dir(project_dir: Option<&Path>) -> Result<PathBuf, String> {
    match project_dir {
        Some(p) => Ok(p.to_path_buf()),
        None => home_dir().ok_or_else(|| "HOME not set".to_string()),
    }
}

fn target_root(target: &str, project_dir: Option<&Path>) -> Result<PathBuf, String> {
    match target {
        "omni" => {
            let h = home_dir().ok_or_else(|| "HOME not set".to_string())?;
            Ok(h.join(".config/_skills_"))
        }
        "agents" => Ok(base_dir(project_dir)?.join(".agents/skills")),
        "claude" => Ok(base_dir(project_dir)?.join(".claude/skills")),
        "codex" => Ok(base_dir(project_dir)?.join(".codex/skills")),
        "cursor" => Ok(base_dir(project_dir)?.join(".cursor/skills")),
        "copilot" => Ok(base_dir(project_dir)?.join(".github/skills")),
        "qwen" => Ok(base_dir(project_dir)?.join(".qwen/skills")),
        other => Err(format!(
            "Unknown target '{other}'. Use omni|agents|claude|codex|cursor|copilot|qwen|hosts|all."
        )),
    }
}

fn write_managed_command(
    path: &Path,
    content: &str,
    dry_run: bool,
    commands_installed: &mut Vec<Json>,
) -> Result<(), String> {
    if !dry_run {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("mkdir {}: {e}", parent.display()))?;
        }
        fs::write(path, content).map_err(|e| format!("write {}: {e}", path.display()))?;
    }
    commands_installed.push(Json::s(path.display().to_string()));
    Ok(())
}

fn install_host_command(
    target: &str,
    project_dir: Option<&Path>,
    dry_run: bool,
    commands_installed: &mut Vec<Json>,
    cleaned: &mut Vec<Json>,
) -> Result<(), String> {
    if target == "omni" || target == "agents" {
        return Ok(());
    }
    let base = base_dir(project_dir)?;
    match target {
        "claude" => {
            // Claude Code v2 unifies skills and commands; `.claude/skills/primer/SKILL.md`
            // is the canonical `/primer` trigger and takes precedence over `.claude/commands/`.
            let legacy_cmd = base.join(".claude/commands/primer.md");
            if legacy_cmd.is_file()
                && fs::read_to_string(&legacy_cmd).is_ok_and(|txt| txt.contains(MANAGED_MARKER))
            {
                if !dry_run {
                    fs::remove_file(&legacy_cmd)
                        .map_err(|e| format!("remove {}: {e}", legacy_cmd.display()))?;
                }
                cleaned.push(Json::s(legacy_cmd.display().to_string()));
            }
        }
        "cursor" => {
            let path = base.join(".cursor/commands/primer.md");
            let content = format!(
                "{MANAGED_MARKER}\n\
# /primer — Unified Interactive Learning Primer Workflow\n\n\
Load and follow the `primer` skill lifecycle (`.cursor/skills/primer/SKILL.md`) for this request.\n\
Auto-run `primer plan` / `primer spec`, ask at most 1 smart `/grill-me` question per turn when needed,\n\
and load only the 1-2 specialist `primer-*` skills required for the active step.\n\n\
Request:\n$ARGUMENTS\n"
            );
            write_managed_command(&path, &content, dry_run, commands_installed)?;
        }
        "codex" => {
            let path = base.join(".codex/prompts/primer.md");
            let content = format!(
                "---\n\
description: Single-command /primer workflow (BMAD v7 x OpenSpec) for interactive learning primers and apps.\n\
argument-hint: \"<idea, book/PDF, or change request>\"\n\
---\n\
{MANAGED_MARKER}\n\
Load and follow the `primer` skill lifecycle (`.codex/skills/primer/SKILL.md`, also callable via `$primer`).\n\
Auto-run `primer plan` / `primer spec`, ask at most 1 smart `/grill-me` question per turn when needed,\n\
and load only the 1-2 specialist `primer-*` skills required for the active step.\n\n\
Request:\n$ARGUMENTS\n"
            );
            write_managed_command(&path, &content, dry_run, commands_installed)?;
        }
        "copilot" => {
            let path = base.join(".github/prompts/primer.prompt.md");
            let content = format!(
                "---\n\
name: primer\n\
agent: agent\n\
description: Single-command /primer workflow (BMAD v7 x OpenSpec) for interactive learning primers and apps.\n\
argument-hint: \"<idea, book/PDF, or change request>\"\n\
---\n\
{MANAGED_MARKER}\n\
Load and follow the `primer` skill lifecycle (`.github/skills/primer/SKILL.md`).\n\
Auto-run `primer plan` / `primer spec`, ask at most 1 smart `/grill-me` question per turn when needed,\n\
and load only the 1-2 specialist `primer-*` skills required for the active step.\n\n\
Request:\n${{argument}}\n"
            );
            write_managed_command(&path, &content, dry_run, commands_installed)?;
        }
        "qwen" => {
            let path = base.join(".qwen/commands/primer.md");
            let content = format!(
                "---\n\
description: \"Single-command /primer workflow (BMAD v7 x OpenSpec) for interactive learning primers and apps.\"\n\
---\n\
{MANAGED_MARKER}\n\
Load and follow the `primer` skill lifecycle (`.qwen/skills/primer/SKILL.md`).\n\
Auto-run `primer plan` / `primer spec`, ask at most 1 smart `/grill-me` question per turn when needed,\n\
and load only the 1-2 specialist `primer-*` skills required for the active step.\n\n\
Request:\n{{{{args}}}}\n"
            );
            write_managed_command(&path, &content, dry_run, commands_installed)?;
        }
        _ => {}
    }
    Ok(())
}

pub fn install_with_options(
    skills_dir: &Path,
    project_dir: Option<&Path>,
    raw_targets: &[&str],
    dry_run: bool,
) -> Result<Json, (i32, String)> {
    let targets = expand_targets(raw_targets);
    let mut skill_dirs = Vec::new();
    match fs::read_dir(skills_dir) {
        Ok(entries) => {
            for e in entries.filter_map(Result::ok) {
                let p = e.path();
                if p.is_dir() && p.join("SKILL.md").exists() {
                    skill_dirs.push(p);
                }
            }
        }
        Err(e) => {
            return Err((
                1,
                format!(
                    "Cannot read skills dir '{}': {e}\nHint: run this inside the primer-craft repo or pass --skills-dir /path/to/primer-craft/skills",
                    skills_dir.display()
                ),
            ));
        }
    }
    skill_dirs.sort();

    let has_primer = skill_dirs
        .iter()
        .any(|p| p.file_name().and_then(|s| s.to_str()) == Some("primer"));
    let has_primer_craft = skill_dirs
        .iter()
        .any(|p| p.file_name().and_then(|s| s.to_str()) == Some("primer-craft"));

    let mut installed = Vec::new();
    let mut commands_installed = Vec::new();
    let mut cleaned = Vec::new();
    let mut omni_reindexed = false;

    for target in &targets {
        let dest_root = target_root(target, project_dir).map_err(|e| (2, e))?;

        if has_primer && !has_primer_craft {
            let legacy = dest_root.join("primer-craft");
            if legacy.exists() {
                if !dry_run {
                    fs::remove_dir_all(&legacy)
                        .map_err(|e| (1, format!("Cannot clean {}: {e}", legacy.display())))?;
                }
                cleaned.push(Json::s(legacy.display().to_string()));
            }
        }

        for sd in &skill_dirs {
            let name = sd.file_name().expect("dir name");
            let dest = dest_root.join(name);
            if !dry_run {
                if dest.exists()
                    && let Err(e) = fs::remove_dir_all(&dest)
                {
                    return Err((1, format!("Cannot clean {}: {e}", dest.display())));
                }
                copy_dir_recursive(sd, &dest).map_err(|e| (1, e))?;
            }
            installed.push(Json::s(dest.display().to_string()));
        }

        if has_primer {
            install_host_command(
                target,
                project_dir,
                dry_run,
                &mut commands_installed,
                &mut cleaned,
            )
            .map_err(|e| (1, e))?;
        }

        if *target == "omni"
            && !dry_run
            && let Ok(status) = Command::new("omni").arg("build-index").status()
            && status.success()
        {
            omni_reindexed = true;
        }
    }

    Ok(Json::obj(vec![
        ("ok", Json::Bool(true)),
        ("dry_run", Json::Bool(dry_run)),
        ("skills_count", Json::usize_val(skill_dirs.len())),
        ("omni_reindexed", Json::Bool(omni_reindexed)),
        ("installed", Json::Array(installed)),
        ("commands_installed", Json::Array(commands_installed)),
        ("cleaned", Json::Array(cleaned)),
    ]))
}

pub fn run(args: &[String]) -> i32 {
    if args.iter().any(|a| a == "-h" || a == "--help") {
        eprintln!(
            "Usage: primer install [--skills-dir skills] [--targets omni,agents,claude,codex,cursor,copilot,qwen|hosts|all] [--project-dir <dir>] [--dry-run]\n\
             Installs `primer` as the unified /primer entry skill, hides 12 specialist skills (`user-invocable: false`),\n\
             cleans legacy `primer-craft/` installs, and writes native /primer command/prompt wrappers for cursor, codex, copilot, and qwen."
        );
        return 0;
    }
    let parsed = match cli::parse(args, &["dry-run", "help"]) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let skills_dir = Path::new(parsed.opt("skills-dir").unwrap_or("skills"));
    let project_dir = parsed.opt("project-dir").map(Path::new);
    let dry_run = parsed.has_flag("dry-run");
    let raw_targets: Vec<&str> = parsed
        .opt("targets")
        .unwrap_or("omni")
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();

    match install_with_options(skills_dir, project_dir, &raw_targets, dry_run) {
        Ok(rep) => {
            println!("{}", rep.to_pretty_string());
            0
        }
        Err((code, msg)) => {
            eprintln!("{msg}");
            code
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process;

    fn repo_skills_dir() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../skills")
    }

    fn temp_project_dir(label: &str) -> PathBuf {
        let dir = env::temp_dir().join(format!("primer-install-test-{label}-{}", process::id()));
        if dir.exists() {
            let _ = fs::remove_dir_all(&dir);
        }
        fs::create_dir_all(&dir).expect("create temp project dir");
        dir
    }

    #[test]
    fn installs_unified_primer_and_cleans_legacy_primer_craft() {
        let tmp = temp_project_dir("unified");
        let legacy_dir = tmp.join(".claude/skills/primer-craft");
        fs::create_dir_all(&legacy_dir).expect("create legacy dir");
        fs::write(
            legacy_dir.join("SKILL.md"),
            "---\nname: primer-craft\n---\n",
        )
        .expect("seed legacy SKILL.md");

        let managed_claude_cmd = tmp.join(".claude/commands/primer.md");
        fs::create_dir_all(managed_claude_cmd.parent().expect("parent")).expect("mkdir cmds");
        fs::write(
            &managed_claude_cmd,
            format!("{MANAGED_MARKER}\nold wrapper\n"),
        )
        .expect("seed managed claude cmd");

        let rep = install_with_options(&repo_skills_dir(), Some(&tmp), &["hosts"], false)
            .expect("install hosts");
        assert_eq!(rep.get("ok").and_then(Json::as_bool), Some(true));
        assert_eq!(rep.get("skills_count").and_then(Json::as_u64), Some(13));

        let primer_md =
            fs::read_to_string(tmp.join(".claude/skills/primer/SKILL.md")).expect("claude primer");
        assert!(primer_md.contains("name: primer\n"));
        assert!(primer_md.contains("argument-hint:"));
        assert!(!legacy_dir.exists());
        assert!(!managed_claude_cmd.exists());

        let cleaned = rep
            .get("cleaned")
            .and_then(Json::as_array)
            .expect("cleaned array");
        assert!(
            cleaned
                .iter()
                .any(|v| v.as_str().is_some_and(|s| s.ends_with("primer-craft")))
        );
        assert!(cleaned.iter().any(|v| {
            v.as_str()
                .is_some_and(|s| s.ends_with("commands/primer.md"))
        }));

        let specialist_md =
            fs::read_to_string(tmp.join(".claude/skills/primer-architect/SKILL.md"))
                .expect("specialist");
        assert!(specialist_md.contains("user-invocable: false"));

        let cursor_cmd =
            fs::read_to_string(tmp.join(".cursor/commands/primer.md")).expect("cursor cmd");
        assert!(cursor_cmd.contains("$ARGUMENTS"));

        let codex_cmd =
            fs::read_to_string(tmp.join(".codex/prompts/primer.md")).expect("codex prompt");
        assert!(codex_cmd.contains("$ARGUMENTS"));

        let copilot_cmd = fs::read_to_string(tmp.join(".github/prompts/primer.prompt.md"))
            .expect("copilot prompt");
        assert!(copilot_cmd.contains("${argument}"));

        let qwen_cmd = fs::read_to_string(tmp.join(".qwen/commands/primer.md")).expect("qwen cmd");
        assert!(qwen_cmd.contains("{{args}}"));

        let _ = fs::remove_dir_all(&tmp);
    }

    #[test]
    fn dry_run_does_not_write_or_clean() {
        let tmp = temp_project_dir("dry-run");
        let legacy_dir = tmp.join(".claude/skills/primer-craft");
        fs::create_dir_all(&legacy_dir).expect("create legacy dir");
        fs::write(
            legacy_dir.join("SKILL.md"),
            "---\nname: primer-craft\n---\n",
        )
        .expect("seed legacy SKILL.md");

        let rep = install_with_options(&repo_skills_dir(), Some(&tmp), &["hosts"], true)
            .expect("dry-run install");
        assert_eq!(rep.get("dry_run").and_then(Json::as_bool), Some(true));
        assert!(legacy_dir.exists());
        assert!(!tmp.join(".claude/skills/primer").exists());
        assert!(!tmp.join(".cursor/commands/primer.md").exists());

        let _ = fs::remove_dir_all(&tmp);
    }
}
