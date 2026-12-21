use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::cli;
use crate::json::{self, Json};

const DEFAULT_CATEGORIES: &str = "performance,accessibility,seo,best-practices,agentic-browsing";

struct TempDirGuard(PathBuf);

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn find_on_path(bin: &str) -> Option<PathBuf> {
    let path_var = env::var_os("PATH")?;
    for dir in env::split_paths(&path_var) {
        let cand = dir.join(bin);
        if cand.is_file() {
            return Some(cand);
        }
    }
    None
}

fn detect_chrome() -> Option<String> {
    if let Ok(p) = env::var("CHROME_PATH")
        && !p.trim().is_empty()
        && Path::new(&p).exists()
    {
        return Some(p);
    }
    let candidates = [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ];
    for c in candidates {
        if Path::new(c).exists() {
            return Some(c.to_string());
        }
    }
    for bin in [
        "chromium",
        "chromium-browser",
        "google-chrome",
        "brave-browser",
    ] {
        if let Some(p) = find_on_path(bin) {
            return Some(p.display().to_string());
        }
    }
    None
}

fn num_audit(med: &Json, id: &str) -> f64 {
    med.get("audits")
        .and_then(|a| a.get(id))
        .and_then(|i| i.get("numericValue"))
        .and_then(Json::as_f64)
        .unwrap_or(0.0)
}

fn display_audit(med: &Json, id: &str) -> Json {
    med.get("audits")
        .and_then(|a| a.get(id))
        .and_then(|i| i.get("displayValue"))
        .cloned()
        .unwrap_or(Json::Null)
}

pub fn summarize_median(url: &str, reports: Vec<Json>) -> Result<Json, String> {
    if reports.is_empty() {
        return Err("No Lighthouse reports loaded.".to_string());
    }
    let mut ranked: Vec<(f64, Json)> = reports
        .into_iter()
        .map(|r| {
            let perf = r
                .get("categories")
                .and_then(|c| c.get("performance"))
                .and_then(|p| p.get("score"))
                .and_then(Json::as_f64)
                .unwrap_or(0.0);
            (perf, r)
        })
        .collect();
    ranked.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let runs = ranked.len();
    let med = &ranked[runs / 2].1;

    let mut scores = Vec::new();
    if let Some(cats) = med.get("categories").and_then(Json::as_object) {
        for (k, v) in cats {
            let sc = v
                .get("score")
                .and_then(Json::as_f64)
                .map_or(Json::Null, |s| Json::num((s * 100.0).round()));
            scores.push((k.clone(), sc));
        }
    }

    let cls_raw = num_audit(med, "cumulative-layout-shift");
    let cls_num = (cls_raw * 10_000.0).round() / 10_000.0;
    let vitals = Json::obj(vec![
        (
            "LCP_ms",
            Json::num(num_audit(med, "largest-contentful-paint").round()),
        ),
        ("LCP", display_audit(med, "largest-contentful-paint")),
        ("FCP", display_audit(med, "first-contentful-paint")),
        ("CLS", display_audit(med, "cumulative-layout-shift")),
        ("CLS_num", Json::num(cls_num)),
        (
            "TBT_ms",
            Json::num(num_audit(med, "total-blocking-time").round()),
        ),
        ("TBT", display_audit(med, "total-blocking-time")),
        ("SI", display_audit(med, "speed-index")),
    ]);

    let mut failing: Vec<(f64, Json)> = Vec::new();
    if let Some(audits) = med.get("audits").and_then(Json::as_object) {
        for (id, a) in audits {
            if let Some(sc) = a.get("score").and_then(Json::as_f64)
                && sc < 0.9
            {
                let sc_round = (sc * 100.0).round() / 100.0;
                failing.push((
                    sc_round,
                    Json::obj(vec![
                        ("id", Json::s(id)),
                        ("score", Json::num(sc_round)),
                        ("title", a.get("title").cloned().unwrap_or(Json::Null)),
                        (
                            "displayValue",
                            a.get("displayValue").cloned().unwrap_or(Json::Null),
                        ),
                    ]),
                ));
            }
        }
    }
    failing.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let failing_top: Vec<Json> = failing.into_iter().take(20).map(|(_, v)| v).collect();

    Ok(Json::obj(vec![
        ("success", Json::Bool(true)),
        ("url", Json::s(url)),
        ("runs", Json::usize_val(runs)),
        (
            "lighthouseVersion",
            med.get("lighthouseVersion").cloned().unwrap_or(Json::Null),
        ),
        (
            "formFactor",
            med.get("configSettings")
                .and_then(|c| c.get("formFactor"))
                .cloned()
                .unwrap_or_else(|| Json::s("mobile")),
        ),
        ("scores", Json::Object(scores)),
        ("vitals", vitals),
        ("failingAudits", Json::Array(failing_top)),
        (
            "runWarnings",
            med.get("runWarnings")
                .cloned()
                .unwrap_or_else(|| Json::Array(vec![])),
        ),
    ]))
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!(
            "Usage: primer audit <url> [--runs 3] [--categories performance,accessibility,seo,best-practices,agentic-browsing]"
        );
        return if args.is_empty() { 2 } else { 0 };
    }
    let parsed = match cli::parse(args, &["help"]) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let Some(url) = parsed.positionals.first() else {
        eprintln!("Missing <url>");
        return 2;
    };
    let runs: usize = parsed
        .opt("runs")
        .or_else(|| parsed.positionals.get(1).map(String::as_str))
        .and_then(|s| s.parse().ok())
        .filter(|n| *n >= 1)
        .unwrap_or(3);
    let categories = parsed
        .opt("categories")
        .or_else(|| parsed.positionals.get(2).map(String::as_str))
        .unwrap_or(DEFAULT_CATEGORIES);

    let Some(chrome) = detect_chrome() else {
        println!(
            "{}",
            Json::obj(vec![
                ("success", Json::Bool(false)),
                (
                    "error",
                    Json::s("Chrome/Chromium binary not found. Set CHROME_PATH.")
                ),
            ])
            .to_compact_string()
        );
        return 1;
    };

    let lh_pkg = match env::var("LIGHTHOUSE_VERSION") {
        Ok(v) if !v.trim().is_empty() => format!("lighthouse@{}", v.trim()),
        _ => "lighthouse".to_string(),
    };

    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let tmp =
        TempDirGuard(env::temp_dir().join(format!("primer_lh_{}_{stamp}", std::process::id())));
    if let Err(e) = fs::create_dir_all(&tmp.0) {
        eprintln!("Cannot create temp dir: {e}");
        return 1;
    }

    eprintln!("Running {lh_pkg} ({runs} runs) on {url} using {chrome} ...");
    let mut loaded = Vec::new();
    for i in 1..=runs {
        let out_path = tmp.0.join(format!("run-{i}.json"));
        eprintln!("  run {i}/{runs} ...");
        let status = Command::new(if cfg!(windows) { "npx.cmd" } else { "npx" })
            .env("CHROME_PATH", &chrome)
            .args([
                "--yes",
                &lh_pkg,
                url.as_str(),
                "--quiet",
                "--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage",
                &format!("--only-categories={categories}"),
                "--output=json",
                &format!("--output-path={}", out_path.display()),
            ])
            .stdout(Stdio::null())
            .stderr(Stdio::inherit())
            .status();
        match status {
            Ok(s) if s.success() && out_path.exists() => {
                if let Ok(raw) = fs::read_to_string(&out_path)
                    && let Ok(parsed_json) = json::parse(&raw)
                {
                    loaded.push(parsed_json);
                }
            }
            _ => eprintln!("  run {i} failed"),
        }
    }

    if loaded.is_empty() {
        println!(
            "{}",
            Json::obj(vec![
                ("success", Json::Bool(false)),
                ("error", Json::s("All Lighthouse runs failed.")),
            ])
            .to_compact_string()
        );
        return 1;
    }

    match summarize_median(url, loaded) {
        Ok(summary) => {
            println!("{}", summary.to_pretty_string());
            0
        }
        Err(e) => {
            eprintln!("{e}");
            1
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_median_performance_run() {
        let r = |perf: f64| {
            json::parse(&format!(
                r#"{{"lighthouseVersion":"12.0","categories":{{"performance":{{"score":{perf}}}}},"audits":{{"largest-contentful-paint":{{"numericValue":1200,"displayValue":"1.2 s"}},"bad":{{"score":0.4,"title":"Bad audit"}}}}}}"#
            ))
            .expect("json")
        };
        let med =
            summarize_median("http://127.0.0.1", vec![r(0.99), r(0.70), r(0.91)]).expect("ok");
        assert_eq!(
            med.get("scores")
                .and_then(|s| s.get("performance"))
                .and_then(Json::as_u64),
            Some(91)
        );
        assert_eq!(med.get("runs").and_then(Json::as_u64), Some(3));
        assert_eq!(
            med.get("failingAudits")
                .and_then(Json::as_array)
                .map(<[Json]>::len),
            Some(1)
        );
    }
}
