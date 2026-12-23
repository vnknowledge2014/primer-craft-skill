use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use crate::cli;
use crate::json::Json;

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

fn target_root(target: &str, project_dir: Option<&Path>) -> Result<PathBuf, String> {
    match target {
        "omni" => {
            let h = home_dir().ok_or_else(|| "HOME not set".to_string())?;
            Ok(h.join(".config/_skills_"))
        }
        "agents" => {
            if let Some(p) = project_dir {
                Ok(p.join(".agents/skills"))
            } else {
                let h = home_dir().ok_or_else(|| "HOME not set".to_string())?;
                Ok(h.join(".agents/skills"))
            }
        }
        "claude" => {
            let base = match project_dir {
                Some(p) => p.to_path_buf(),
                None => home_dir().ok_or_else(|| "HOME not set".to_string())?,
            };
            Ok(base.join(".claude/skills"))
        }
        "codex" => {
            let base = match project_dir {
                Some(p) => p.to_path_buf(),
                None => home_dir().ok_or_else(|| "HOME not set".to_string())?,
            };
            Ok(base.join(".codex/skills"))
        }
        "cursor" => {
            let base = match project_dir {
                Some(p) => p.to_path_buf(),
                None => home_dir().ok_or_else(|| "HOME not set".to_string())?,
            };
            Ok(base.join(".cursor/skills"))
        }
        "copilot" => {
            let base = match project_dir {
                Some(p) => p.to_path_buf(),
                None => home_dir().ok_or_else(|| "HOME not set".to_string())?,
            };
            Ok(base.join(".github/skills"))
        }
        "qwen" => {
            let base = match project_dir {
                Some(p) => p.to_path_buf(),
                None => home_dir().ok_or_else(|| "HOME not set".to_string())?,
            };
            Ok(base.join(".qwen/skills"))
        }
        other => Err(format!(
            "Unknown target '{other}'. Use omni|agents|claude|codex|cursor|copilot|qwen."
        )),
    }
}

pub fn run(args: &[String]) -> i32 {
    if args.iter().any(|a| a == "-h" || a == "--help") {
        eprintln!(
            "Usage: primer install [--skills-dir skills] [--targets omni,agents,claude,codex,cursor,copilot,qwen] [--project-dir <dir>] [--dry-run]"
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
    let targets: Vec<&str> = parsed
        .opt("targets")
        .unwrap_or("omni")
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();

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
            eprintln!("Cannot read skills dir {}: {e}", skills_dir.display());
            return 1;
        }
    }
    skill_dirs.sort();

    let mut installed = Vec::new();
    let mut omni_reindexed = false;

    for target in &targets {
        let dest_root = match target_root(target, project_dir) {
            Ok(r) => r,
            Err(e) => {
                eprintln!("{e}");
                return 2;
            }
        };
        for sd in &skill_dirs {
            let name = sd.file_name().expect("dir name");
            let dest = dest_root.join(name);
            if !dry_run {
                if dest.exists()
                    && let Err(e) = fs::remove_dir_all(&dest)
                {
                    eprintln!("Cannot clean {}: {e}", dest.display());
                    return 1;
                }
                if let Err(e) = copy_dir_recursive(sd, &dest) {
                    eprintln!("{e}");
                    return 1;
                }
            }
            installed.push(Json::s(dest.display().to_string()));
        }

        if *target == "omni"
            && !dry_run
            && let Ok(status) = Command::new("omni").arg("build-index").status()
            && status.success()
        {
            omni_reindexed = true;
        }
    }

    println!(
        "{}",
        Json::obj(vec![
            ("ok", Json::Bool(true)),
            ("dry_run", Json::Bool(dry_run)),
            ("skills_count", Json::usize_val(skill_dirs.len())),
            ("omni_reindexed", Json::Bool(omni_reindexed)),
            ("installed", Json::Array(installed)),
        ])
        .to_pretty_string()
    );
    0
}
