use std::fs;
use std::path::Path;

use crate::contrast::contrast_ratio;
use crate::json::Json;

const MAX_CHARS_WARN: usize = 2400;
const MAX_CHARS_ERROR: usize = 2600;

const REQUIRED_SECTIONS: &[&str] = &[
    "overview",
    "colors",
    "typography",
    "layout",
    "elevation",
    "shapes",
    "components",
    "motion",
    "dos_and_donts",
];

fn heading_matches(section: &str, h2_lower: &str) -> bool {
    let first_word = h2_lower.split_whitespace().next().unwrap_or("");
    if section == "dos_and_donts" {
        let norm = h2_lower.replace(['\'', '’'], "");
        norm.starts_with("dos and donts")
    } else {
        first_word == section
    }
}

fn parse_palette_lines(colors_block: &str) -> Vec<(String, Vec<(String, String)>)> {
    let mut palettes = Vec::new();
    for line in colors_block.lines() {
        let trimmed = line.trim_start();
        let Some(rest) = trimmed.strip_prefix('-') else {
            continue;
        };
        let Some((mode_raw, body)) = rest.split_once(':') else {
            continue;
        };
        let mode = mode_raw.trim();
        if mode.is_empty() || !mode.chars().all(|c| c.is_ascii_alphabetic()) {
            continue;
        }
        let tokens: Vec<&str> = body.split_whitespace().collect();
        let mut pairs = Vec::new();
        let mut i = 0usize;
        while i + 1 < tokens.len() {
            let role = tokens[i].trim_matches(|c: char| !c.is_ascii_alphanumeric() && c != '-');
            let raw_val = tokens[i + 1]
                .trim_matches(|c: char| matches!(c, '`' | ',' | ';' | '.' | '(' | ')'));
            if !role.is_empty()
                && raw_val.starts_with('#')
                && matches!(raw_val.len(), 4 | 7)
                && raw_val[1..].chars().all(|c| c.is_ascii_hexdigit())
            {
                pairs.push((role.to_string(), raw_val.to_string()));
                i += 2;
            } else {
                i += 1;
            }
        }
        if pairs.iter().any(|(k, _)| k == "canvas") {
            palettes.push((mode.to_string(), pairs));
        }
    }
    palettes
}

pub fn check_text(path_label: &str, text: &str) -> Json {
    let chars = text.chars().count();
    let est_tokens = chars.div_ceil(4);
    let mut errors: Vec<String> = Vec::new();
    let mut warnings: Vec<String> = Vec::new();

    if chars > MAX_CHARS_ERROR {
        errors.push(format!(
            "DESIGN.md is {chars} chars (~{est_tokens} tokens); max allowed is {MAX_CHARS_ERROR} chars."
        ));
    } else if chars > MAX_CHARS_WARN {
        warnings.push(format!(
            "DESIGN.md is {chars} chars (~{est_tokens} tokens); target <= {MAX_CHARS_WARN} chars."
        ));
    }

    let mut headings: Vec<String> = Vec::new();
    let mut colors_block: Option<String> = None;
    let mut in_colors = false;
    let mut buf = String::new();

    for line in text.lines() {
        let trimmed = line.trim_end();
        if let Some(after) = trimmed.strip_prefix("## ") {
            if in_colors {
                colors_block = Some(buf.clone());
                buf.clear();
                in_colors = false;
            }
            let h_lower = after.trim().to_ascii_lowercase();
            if h_lower.split_whitespace().next() == Some("colors") {
                in_colors = true;
            }
            headings.push(h_lower);
        } else if in_colors {
            buf.push_str(line);
            buf.push('\n');
        }
    }
    if in_colors {
        colors_block = Some(buf);
    }

    let mut missing = 0usize;
    for section in REQUIRED_SECTIONS {
        if !headings.iter().any(|h| heading_matches(section, h)) {
            missing += 1;
            errors.push(format!("Missing required section: {section}"));
        }
    }

    let mut palettes_checked = 0usize;
    if let Some(block) = colors_block {
        let palettes = parse_palette_lines(&block);
        if palettes.is_empty() {
            warnings.push(
                "No '- Light: canvas #...' or '- Dark: canvas #...' lines parsed in ## Colors."
                    .to_string(),
            );
        }
        for (mode, pairs) in palettes {
            palettes_checked += 1;
            let Some((_, bg)) = pairs.iter().find(|(k, _)| k == "canvas") else {
                continue;
            };
            for role in ["ink", "ink-2", "muted", "accent", "link", "ok", "warn"] {
                if let Some((_, fg)) = pairs.iter().find(|(k, _)| k == role)
                    && let Some(ratio) = contrast_ratio(fg, bg)
                    && ratio < 4.5
                {
                    errors.push(format!(
                        "[{mode}] {role} ({fg}) vs canvas ({bg}) = {ratio:.2}:1 (< 4.5:1 AA)."
                    ));
                }
            }
        }
    } else {
        errors.push("Cannot check colors without ## Colors section.".to_string());
    }

    Json::obj(vec![
        ("ok", Json::Bool(errors.is_empty())),
        ("file", Json::s(path_label)),
        ("chars", Json::usize_val(chars)),
        ("est_tokens", Json::usize_val(est_tokens)),
        (
            "sections_present",
            Json::usize_val(REQUIRED_SECTIONS.len() - missing),
        ),
        ("palettes_checked", Json::usize_val(palettes_checked)),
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

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!("Usage: primer check-design <path-to-DESIGN.md>");
        return if args.is_empty() { 2 } else { 0 };
    }

    let path = Path::new(&args[0]);
    if !path.exists() {
        let rep = Json::obj(vec![
            ("ok", Json::Bool(false)),
            (
                "errors",
                Json::Array(vec![Json::s(format!("File not found: {}", path.display()))]),
            ),
            ("warnings", Json::Array(vec![])),
        ]);
        println!("{}", rep.to_pretty_string());
        return 1;
    }

    match fs::read_to_string(path) {
        Ok(text) => {
            let report = check_text(&args[0], &text);
            let ok = report.get("ok").and_then(Json::as_bool).unwrap_or(false);
            println!("{}", report.to_pretty_string());
            if ok { 0 } else { 1 }
        }
        Err(err) => {
            let rep = Json::obj(vec![
                ("ok", Json::Bool(false)),
                (
                    "errors",
                    Json::Array(vec![Json::s(format!("Read error: {err}"))]),
                ),
                ("warnings", Json::Array(vec![])),
            ]);
            println!("{}", rep.to_pretty_string());
            1
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_design_md_passes() {
        let sample = "# DESIGN.md\n\n## Overview\nTest.\n## Colors\n- Light: canvas `#f6f1e6`, ink `#1e222b`, accent `#b83b1d`.\n## Typography\nInter.\n## Layout\n4px.\n## Elevation\nFlat.\n## Shapes\n8px.\n## Components\nTabs.\n## Motion\n160ms.\n## Do's and Don'ts\n- Do contrast.\n";
        let rep = check_text("DESIGN.md", sample);
        assert_eq!(rep.get("ok").and_then(Json::as_bool), Some(true));
        assert_eq!(rep.get("sections_present").and_then(Json::as_u64), Some(9));
        assert_eq!(rep.get("palettes_checked").and_then(Json::as_u64), Some(1));
    }

    #[test]
    fn rejects_low_contrast_and_missing_section() {
        let sample = "## Overview\nBad.\n## Colors\n- Light: canvas `#ffffff`, accent `#cccccc`.\n";
        let rep = check_text("DESIGN.md", sample);
        assert_eq!(rep.get("ok").and_then(Json::as_bool), Some(false));
        let errs = rep.get("errors").and_then(Json::as_array).expect("errs");
        assert!(errs.len() >= 8);
    }
}
