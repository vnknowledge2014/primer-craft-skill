use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

use crate::cli;
use crate::json::{self, Json};
use crate::time::now_iso_utc;

fn effort_cap(effort: &str) -> Option<u64> {
    match effort {
        "quick" => Some(3),
        "arcade" => Some(8),
        "overdrive" => Some(16),
        _ => None,
    }
}

fn paths(dir: &Path) -> Result<(PathBuf, PathBuf), String> {
    let pdir = dir.join(".primer");
    fs::create_dir_all(&pdir).map_err(|e| format!("Cannot create {}: {e}", pdir.display()))?;
    Ok((pdir.join("journal.json"), pdir.join("history.jsonl")))
}

fn read_journal(jpath: &Path) -> Result<Json, String> {
    if !jpath.exists() {
        return Err(format!(
            "No journal found at {}. Run init first.",
            jpath.display()
        ));
    }
    let raw = fs::read_to_string(jpath).map_err(|e| format!("Read error: {e}"))?;
    json::parse(&raw)
}

fn save_journal(jpath: &Path, data: &Json) -> Result<(), String> {
    fs::write(jpath, format!("{}\n", data.to_pretty_string()))
        .map_err(|e| format!("Write error: {e}"))
}

fn append_history(hpath: &Path, entry: &Json) -> Result<(), String> {
    let mut f = OpenOptions::new()
        .create(true)
        .append(true)
        .open(hpath)
        .map_err(|e| format!("Open history error: {e}"))?;
    writeln!(f, "{}", entry.to_compact_string()).map_err(|e| format!("Write history error: {e}"))
}

fn trunc(s: &str, max_chars: usize) -> String {
    s.chars().take(max_chars).collect()
}

fn first_adr_summary(root: &Path) -> String {
    let docs = root.join("docs");
    let Ok(entries) = fs::read_dir(docs) else {
        return "none".to_string();
    };
    let mut adrs: Vec<PathBuf> = entries
        .filter_map(Result::ok)
        .map(|e| e.path())
        .filter(|p| {
            p.file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.starts_with("adr-") && n.ends_with(".md"))
        })
        .collect();
    adrs.sort();
    let Some(first) = adrs.first() else {
        return "none".to_string();
    };
    let fname = first
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("adr.md");
    let Ok(txt) = fs::read_to_string(first) else {
        return fname.to_string();
    };
    let line = txt
        .lines()
        .map(str::trim)
        .find(|ln| ln.contains("Lineage:") || ln.contains("Status:"))
        .map(|ln| ln.trim_start_matches('-').trim())
        .unwrap_or(fname);
    format!("{fname} ({})", trunc(line, 80))
}

fn one_line_md_summary(path: &Path) -> String {
    let Ok(txt) = fs::read_to_string(path) else {
        return "missing".to_string();
    };
    let chars = txt.chars().count();
    let est = chars.div_ceil(4);
    let first = txt
        .lines()
        .map(str::trim)
        .find(|ln| !ln.is_empty() && !ln.starts_with('#'))
        .unwrap_or("");
    format!("present ({chars} chars, ~{est}t) — {}", trunc(first, 110))
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!("Usage: primer loop <init|keep|discard|retry|brief|finish> <dir> [options...]");
        return if args.is_empty() { 2 } else { 0 };
    }

    let sub = args[0].as_str();
    let parsed = match cli::parse(&args[1..], &["help"]) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let dir_str = parsed
        .positionals
        .first()
        .map(String::as_str)
        .unwrap_or(".");
    let root = Path::new(dir_str);

    match sub {
        "init" => {
            let Some(topic) = parsed.opt("topic") else {
                eprintln!("Missing --topic");
                return 2;
            };
            let Some(brief) = parsed.opt("brief") else {
                eprintln!("Missing --brief");
                return 2;
            };
            let effort = parsed.opt("effort").unwrap_or("arcade");
            let Some(max_passes) = effort_cap(effort) else {
                eprintln!("Invalid --effort '{effort}'. Use quick|arcade|overdrive.");
                return 2;
            };
            let (jpath, hpath) = match paths(root) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("{e}");
                    return 1;
                }
            };
            let ts = now_iso_utc();
            let journal = Json::obj(vec![
                ("schema_version", Json::int(2)),
                ("topic", Json::s(topic)),
                ("brief", Json::s(trunc(brief, 200))),
                ("effort", Json::s(effort)),
                ("max_passes", Json::num(max_passes as f64)),
                ("passes_used", Json::int(0)),
                ("best_pass", Json::int(0)),
                ("consecutive_discards", Json::int(0)),
                ("ralph_retries", Json::int(0)),
                ("phase", Json::s("improve")),
                (
                    "next_step",
                    Json::s("Run primer plan, author DESIGN.md, and build first playable slice."),
                ),
                ("latest_metrics", Json::obj(vec![])),
                ("recent_passes", Json::Array(vec![])),
                ("signoff", Json::Null),
                ("updated_at", Json::s(&ts)),
            ]);
            if let Err(e) = save_journal(&jpath, &journal).and_then(|()| {
                append_history(
                    &hpath,
                    &Json::obj(vec![
                        ("event", Json::s("init")),
                        ("ts", Json::s(&ts)),
                        ("topic", Json::s(topic)),
                        ("effort", Json::s(effort)),
                    ]),
                )
            }) {
                eprintln!("{e}");
                return 1;
            }
            println!(
                "{}",
                Json::obj(vec![
                    ("ok", Json::Bool(true)),
                    ("journal", Json::s(jpath.display().to_string())),
                    ("max_passes", Json::num(max_passes as f64)),
                ])
                .to_compact_string()
            );
            0
        }
        "keep" | "discard" => {
            let kept = sub == "keep";
            let (Some(change), Some(evidence), Some(next)) = (
                parsed.opt("change"),
                parsed.opt("evidence"),
                parsed.opt("next"),
            ) else {
                eprintln!(
                    "Usage: primer loop {sub} <dir> --change ... --evidence ... --next ... [--metrics '<json>']"
                );
                return 2;
            };
            let metrics = match parsed.opt("metrics") {
                Some(m) if !m.trim().is_empty() => match json::parse(m) {
                    Ok(v) => v,
                    Err(e) => {
                        eprintln!("Invalid --metrics JSON: {e}");
                        return 2;
                    }
                },
                _ => Json::obj(vec![]),
            };
            let (jpath, hpath) = match paths(root) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("{e}");
                    return 1;
                }
            };
            let mut j = match read_journal(&jpath) {
                Ok(v) => v,
                Err(e) => {
                    println!(
                        "{}",
                        Json::obj(vec![("ok", Json::Bool(false)), ("error", Json::s(e))])
                            .to_compact_string()
                    );
                    return 1;
                }
            };
            let pass_num = j.get("passes_used").and_then(Json::as_u64).unwrap_or(0) + 1;
            let max_passes = j.get("max_passes").and_then(Json::as_u64).unwrap_or(8);
            let ts = now_iso_utc();
            let entry = Json::obj(vec![
                ("pass", Json::num(pass_num as f64)),
                ("status", Json::s(if kept { "keep" } else { "discard" })),
                ("change", Json::s(trunc(change, 140))),
                ("evidence", Json::s(trunc(evidence, 180))),
                ("metrics", metrics.clone()),
                ("ts", Json::s(&ts)),
            ]);
            j.set("passes_used", Json::num(pass_num as f64));
            if kept {
                j.set("best_pass", Json::num(pass_num as f64));
                j.set("consecutive_discards", Json::int(0));
                j.set("ralph_retries", Json::int(0));
                if metrics.as_object().is_some_and(|o| !o.is_empty()) {
                    j.set("latest_metrics", metrics);
                }
                j.set(
                    "phase",
                    Json::s(if pass_num >= max_passes {
                        "review"
                    } else {
                        "improve"
                    }),
                );
            } else {
                let d = j
                    .get("consecutive_discards")
                    .and_then(Json::as_u64)
                    .unwrap_or(0)
                    + 1;
                j.set("consecutive_discards", Json::num(d as f64));
                if d >= 2 {
                    j.set("phase", Json::s("rethink"));
                } else if pass_num >= max_passes {
                    j.set("phase", Json::s("review"));
                }
            }
            j.set("next_step", Json::s(trunc(next, 160)));
            let mut recent = j
                .get("recent_passes")
                .and_then(Json::as_array)
                .map(<[Json]>::to_vec)
                .unwrap_or_default();
            recent.push(entry.clone());
            if recent.len() > 3 {
                let keep_from = recent.len() - 3;
                recent = recent.into_iter().skip(keep_from).collect();
            }
            j.set("recent_passes", Json::Array(recent));
            j.set("updated_at", Json::s(&ts));

            if let Err(e) = append_history(&hpath, &entry).and_then(|()| save_journal(&jpath, &j)) {
                eprintln!("{e}");
                return 1;
            }
            let phase = j.get("phase").and_then(Json::as_str).unwrap_or("improve");
            println!(
                "{}",
                Json::obj(vec![
                    ("ok", Json::Bool(true)),
                    ("pass", Json::num(pass_num as f64)),
                    ("status", Json::s(if kept { "keep" } else { "discard" })),
                    ("phase", Json::s(phase)),
                    (
                        "remaining",
                        Json::num(max_passes.saturating_sub(pass_num) as f64)
                    ),
                ])
                .to_compact_string()
            );
            0
        }
        "retry" => {
            let Some(gate) = parsed.opt("gate") else {
                eprintln!("Usage: primer loop retry <dir> --gate <name> --error <msg>");
                return 2;
            };
            let err_msg = parsed.opt("error").unwrap_or("gate failed");
            let (jpath, hpath) = match paths(root) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("{e}");
                    return 1;
                }
            };
            let mut j = match read_journal(&jpath) {
                Ok(v) => v,
                Err(e) => {
                    println!(
                        "{}",
                        Json::obj(vec![("ok", Json::Bool(false)), ("error", Json::s(e))])
                            .to_compact_string()
                    );
                    return 1;
                }
            };
            let retries = j.get("ralph_retries").and_then(Json::as_u64).unwrap_or(0) + 1;
            let (strategy, action, code) = match retries {
                1 => ("direct_fix", "continue", 0),
                2 => ("alternative_approach", "continue", 0),
                3 => ("scope_reduction_or_fallback", "continue", 0),
                _ => ("halt", "halt", 1),
            };
            let ts = now_iso_utc();
            j.set("ralph_retries", Json::num(retries as f64));
            if retries >= 4 {
                j.set("phase", Json::s("halted"));
            }
            j.set(
                "next_step",
                Json::s(trunc(
                    &format!("RALPH {strategy} for {gate}: {err_msg}"),
                    160,
                )),
            );
            j.set("updated_at", Json::s(&ts));
            let hist = Json::obj(vec![
                ("event", Json::s("retry")),
                ("ts", Json::s(&ts)),
                ("attempt", Json::num(retries as f64)),
                ("gate", Json::s(gate)),
                ("strategy", Json::s(strategy)),
                ("error", Json::s(trunc(err_msg, 180))),
            ]);
            if let Err(e) = append_history(&hpath, &hist).and_then(|()| save_journal(&jpath, &j)) {
                eprintln!("{e}");
                return 1;
            }
            println!(
                "{}",
                Json::obj(vec![
                    ("ok", Json::Bool(retries < 4)),
                    ("attempt", Json::num(retries as f64)),
                    ("max_retries", Json::int(3)),
                    ("gate", Json::s(gate)),
                    ("strategy", Json::s(strategy)),
                    ("action", Json::s(action)),
                ])
                .to_compact_string()
            );
            code
        }
        "brief" => {
            let (jpath, _) = match paths(root) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("{e}");
                    return 1;
                }
            };
            let j = match read_journal(&jpath) {
                Ok(v) => v,
                Err(e) => {
                    println!(
                        "{}",
                        Json::obj(vec![("ok", Json::Bool(false)), ("error", Json::s(e))])
                            .to_compact_string()
                    );
                    return 1;
                }
            };
            let topic = j.get("topic").and_then(Json::as_str).unwrap_or("Untitled");
            let phase = j.get("phase").and_then(Json::as_str).unwrap_or("improve");
            let effort = j.get("effort").and_then(Json::as_str).unwrap_or("arcade");
            let used = j.get("passes_used").and_then(Json::as_u64).unwrap_or(0);
            let maxp = j.get("max_passes").and_then(Json::as_u64).unwrap_or(8);
            let best = j.get("best_pass").and_then(Json::as_u64).unwrap_or(0);
            let discards = j
                .get("consecutive_discards")
                .and_then(Json::as_u64)
                .unwrap_or(0);
            let retries = j.get("ralph_retries").and_then(Json::as_u64).unwrap_or(0);
            let brief = j.get("brief").and_then(Json::as_str).unwrap_or("");
            let next = j.get("next_step").and_then(Json::as_str).unwrap_or("");

            let mut lines = vec![
                format!("# Primer Resume Brief — {topic}"),
                format!(
                    "- Phase: `{phase}` | Effort: `{effort}` ({used}/{maxp} passes, best `#{best}`, discards `{discards}`, ralph `{retries}/3`)"
                ),
                format!("- Brief: {brief}"),
                format!(
                    "- DESIGN.md: {}",
                    one_line_md_summary(&root.join("DESIGN.md"))
                ),
                format!("- PLAN.md: {}", one_line_md_summary(&root.join("PLAN.md"))),
                format!("- ADR: {}", first_adr_summary(root)),
            ];
            if let Some(m) = j.get("latest_metrics")
                && m.as_object().is_some_and(|o| !o.is_empty())
            {
                lines.push(format!("- Metrics: `{}`", m.to_compact_string()));
            }
            lines.push(format!("- Next: {next}"));
            if let Some(recent) = j.get("recent_passes").and_then(Json::as_array)
                && !recent.is_empty()
            {
                lines.push("- Recent (last 3):".to_string());
                for p in recent {
                    lines.push(format!(
                        "  - `#{} {}`: {} — {}",
                        p.get("pass").and_then(Json::as_u64).unwrap_or(0),
                        p.get("status").and_then(Json::as_str).unwrap_or(""),
                        p.get("change").and_then(Json::as_str).unwrap_or(""),
                        p.get("evidence").and_then(Json::as_str).unwrap_or("")
                    ));
                }
            }
            if j.get("signoff").is_some_and(|s| !matches!(s, Json::Null)) {
                lines.push("- Signoff: complete (all 5 gates logged)".to_string());
            }
            let digest = lines.join("\n");
            let chars = digest.chars().count();
            println!(
                "{digest}\n\n<!-- digest_chars={chars} est_tokens={} -->",
                chars.div_ceil(4)
            );
            0
        }
        "finish" => {
            let (Some(play), Some(replay), Some(pres), Some(chal), Some(health)) = (
                parsed.opt("play"),
                parsed.opt("replay"),
                parsed.opt("presentation"),
                parsed.opt("challenge"),
                parsed.opt("health"),
            ) else {
                eprintln!(
                    "Usage: primer loop finish <dir> --play ... --replay ... --presentation ... --challenge ... --health ..."
                );
                return 2;
            };
            let (jpath, hpath) = match paths(root) {
                Ok(p) => p,
                Err(e) => {
                    eprintln!("{e}");
                    return 1;
                }
            };
            let mut j = match read_journal(&jpath) {
                Ok(v) => v,
                Err(e) => {
                    println!(
                        "{}",
                        Json::obj(vec![("ok", Json::Bool(false)), ("error", Json::s(e))])
                            .to_compact_string()
                    );
                    return 1;
                }
            };
            let gates = Json::obj(vec![
                ("play", Json::s(trunc(play, 140))),
                ("replay", Json::s(trunc(replay, 140))),
                ("presentation", Json::s(trunc(pres, 140))),
                ("challenge", Json::s(trunc(chal, 140))),
                ("health", Json::s(trunc(health, 140))),
            ]);
            let ts = now_iso_utc();
            j.set("signoff", gates.clone());
            j.set("phase", Json::s("done"));
            j.set("ralph_retries", Json::int(0));
            j.set(
                "next_step",
                Json::s("Delivered and verified across all 5 gates."),
            );
            j.set("updated_at", Json::s(&ts));
            if let Err(e) = save_journal(&jpath, &j).and_then(|()| {
                append_history(
                    &hpath,
                    &Json::obj(vec![
                        ("event", Json::s("finish")),
                        ("ts", Json::s(&ts)),
                        ("gates", gates),
                    ]),
                )
            }) {
                eprintln!("{e}");
                return 1;
            }
            println!(
                "{}",
                Json::obj(vec![
                    ("ok", Json::Bool(true)),
                    ("phase", Json::s("done")),
                    ("gates_verified", Json::int(5)),
                ])
                .to_compact_string()
            );
            0
        }
        other => {
            eprintln!("Unknown loop subcommand: {other}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ralph_retry_escalates_and_halts_at_four() {
        let dir = std::env::temp_dir().join(format!("primer_ralph_test_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let d = dir.display().to_string();
        assert_eq!(
            run(&[
                "init".into(),
                d.clone(),
                "--topic".into(),
                "T".into(),
                "--effort".into(),
                "quick".into(),
                "--brief".into(),
                "B".into()
            ]),
            0
        );
        assert_eq!(
            run(&[
                "retry".into(),
                d.clone(),
                "--gate".into(),
                "svg".into(),
                "--error".into(),
                "overlap".into()
            ]),
            0
        );
        assert_eq!(
            run(&[
                "retry".into(),
                d.clone(),
                "--gate".into(),
                "svg".into(),
                "--error".into(),
                "overlap".into()
            ]),
            0
        );
        assert_eq!(
            run(&[
                "retry".into(),
                d.clone(),
                "--gate".into(),
                "svg".into(),
                "--error".into(),
                "overlap".into()
            ]),
            0
        );
        assert_eq!(
            run(&[
                "retry".into(),
                d.clone(),
                "--gate".into(),
                "svg".into(),
                "--error".into(),
                "overlap".into()
            ]),
            1
        );
        let j = read_journal(&dir.join(".primer/journal.json")).expect("journal");
        assert_eq!(j.get("phase").and_then(Json::as_str), Some("halted"));
        let _ = fs::remove_dir_all(&dir);
    }
}
