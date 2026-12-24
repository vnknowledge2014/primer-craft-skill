use std::fs;
use std::path::Path;

use crate::contrast::contrast_ratio;
use crate::json::Json;
use crate::xml::{self, XmlNode};

type Rect = (f64, f64, f64, f64);

fn rect_info(el: &XmlNode) -> Option<(Rect, String)> {
    let x: f64 = el.attr("x").unwrap_or("0").parse().ok()?;
    let y: f64 = el.attr("y").unwrap_or("0").parse().ok()?;
    let w: f64 = el.attr("width").unwrap_or("0").parse().ok()?;
    let h: f64 = el.attr("height").unwrap_or("0").parse().ok()?;
    if w <= 0.0 || h <= 0.0 {
        return None;
    }
    let lbl = el
        .attr("data-label")
        .or_else(|| el.attr("id"))
        .map(String::from)
        .unwrap_or_else(|| format!("rect({},{})", x as i64, y as i64));
    Some(((x, y, w, h), lbl))
}

fn overlap(a: Rect, b: Rect) -> (f64, f64) {
    let ox = (a.0 + a.2).min(b.0 + b.2) - a.0.max(b.0);
    let oy = (a.1 + a.3).min(b.1 + b.3) - a.1.max(b.1);
    (ox.max(0.0), oy.max(0.0))
}

fn contains(outer: Rect, inner: Rect) -> bool {
    inner.0 >= outer.0 - 1.0
        && inner.1 >= outer.1 - 1.0
        && inner.0 + inner.2 <= outer.0 + outer.2 + 1.0
        && inner.1 + inner.3 <= outer.1 + outer.3 + 1.0
}

fn extract_tag_blocks<'a>(text: &'a str, tag: &str) -> Vec<&'a str> {
    let lower = text.to_ascii_lowercase();
    let open = format!("<{tag}");
    let close = format!("</{tag}>");
    let mut blocks = Vec::new();
    let mut cursor = 0usize;
    while let Some(rel) = lower[cursor..].find(&open) {
        let start = cursor + rel;
        let after = start + open.len();
        if let Some(next_b) = lower.as_bytes().get(after)
            && !next_b.is_ascii_whitespace()
            && *next_b != b'>'
            && *next_b != b'/'
        {
            cursor = after;
            continue;
        }
        let Some(end_rel) = lower[start..].find(&close) else {
            break;
        };
        let end = start + end_rel + close.len();
        blocks.push(&text[start..end]);
        cursor = end;
    }
    blocks
}

fn is_aria_hidden_true(head: &str) -> bool {
    let lower = head.to_ascii_lowercase();
    if let Some(pos) = lower.find("aria-hidden") {
        let rest = lower[pos + 11..].trim_start();
        if let Some(after_eq) = rest.strip_prefix('=') {
            let val = after_eq.trim_start();
            return val.starts_with("\"true\"") || val.starts_with("'true'");
        }
    }
    false
}

fn strip_first_xmlns(svg_text: &str) -> String {
    if let Some(pos) = svg_text.find("xmlns=") {
        let quote_start = pos + 6;
        if let Some(q) = svg_text[quote_start..].chars().next()
            && (q == '"' || q == '\'')
            && let Some(end_rel) = svg_text[quote_start + 1..].find(q)
        {
            let end = quote_start + 1 + end_rel + 1;
            let mut s = String::with_capacity(svg_text.len());
            s.push_str(&svg_text[..pos]);
            s.push_str(&svg_text[end..]);
            return s;
        }
    }
    svg_text.to_string()
}

pub fn verify_svg_block(
    svg_text: &str,
    idx: usize,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) {
    let head = svg_text.split_once('>').map_or(svg_text, |(h, _)| h);
    if is_aria_hidden_true(head) {
        return;
    }
    if svg_text.contains("${") {
        warnings.push(format!(
            "SVG #{idx}: contains JS template expression; inspect built output for full geometry check."
        ));
        return;
    }

    let cleaned = strip_first_xmlns(svg_text);
    let root = match xml::parse_xml(&cleaned) {
        Ok(r) => r,
        Err(err) => {
            errors.push(format!("SVG #{idx}: XML parse error: {err}"));
            return;
        }
    };

    // 1. Accessible SVG contract
    if root.attr("role") != Some("img") {
        errors.push(format!("SVG #{idx}: missing role=\"img\" on <svg>."));
    }
    let labelled: Vec<&str> = root
        .attr("aria-labelledby")
        .unwrap_or("")
        .split_whitespace()
        .collect();
    if root.children.first().map(XmlNode::local_tag) != Some("title") {
        errors.push(format!(
            "SVG #{idx}: <title> must be the first child of <svg> before <defs>."
        ));
    } else {
        let title = &root.children[0];
        let t_txt = title.text.trim();
        if t_txt.is_empty() {
            errors.push(format!("SVG #{idx}: <title> text is empty."));
        } else if t_txt.chars().count() > 60 {
            warnings.push(format!(
                "SVG #{idx}: <title> is {} chars (target <= 60).",
                t_txt.chars().count()
            ));
        }
        if let Some(tid) = title.attr("id")
            && !tid.is_empty()
            && !labelled.contains(&tid)
        {
            errors.push(format!(
                "SVG #{idx}: aria-labelledby does not reference <title id=\"{tid}\">."
            ));
        }
    }

    match root.children.iter().find(|c| c.local_tag() == "desc") {
        None => errors.push(format!("SVG #{idx}: missing non-empty <desc> element.")),
        Some(desc) if desc.text.trim().is_empty() => {
            errors.push(format!("SVG #{idx}: missing non-empty <desc> element."));
        }
        Some(desc) => {
            if let Some(did) = desc.attr("id")
                && !did.is_empty()
                && !labelled.contains(&did)
            {
                errors.push(format!(
                    "SVG #{idx}: aria-labelledby does not reference <desc id=\"{did}\">."
                ));
            }
        }
    }

    // 2. Diagonal <line> check
    for el in root.iter_all() {
        if el.local_tag() == "line"
            && !matches!(el.attr("data-axis"), Some("iso" | "tick" | "dial"))
            && let (Ok(x1), Ok(y1), Ok(x2), Ok(y2)) = (
                el.attr("x1").unwrap_or("0").parse::<f64>(),
                el.attr("y1").unwrap_or("0").parse::<f64>(),
                el.attr("x2").unwrap_or("0").parse::<f64>(),
                el.attr("y2").unwrap_or("0").parse::<f64>(),
            )
            && (x1 - x2).abs() > 1.5
            && (y1 - y2).abs() > 1.5
        {
            errors.push(format!(
                "SVG #{idx}: diagonal <line> ({x1},{y1})->({x2},{y2}); use orthogonal <path> with r=8 elbow or mark data-axis=\"iso\"."
            ));
        }
    }

    // 3. Node overlap & mask paint-order clip check
    let mut node_rects: Vec<(usize, Rect, String)> = Vec::new();
    let mut mask_rects: Vec<(usize, Rect, String)> = Vec::new();
    let mut order = 0usize;

    for parent in root.iter_all() {
        let p_is_node = parent.attr("data-node").is_some_and(|v| !v.is_empty())
            || parent
                .attr("class")
                .unwrap_or("")
                .split_whitespace()
                .any(|c| c == "node");
        for child in &parent.children {
            order += 1;
            if child.local_tag() != "rect" {
                continue;
            }
            let Some((rect, lbl)) = rect_info(child) else {
                continue;
            };
            let (_, _, w, h) = rect;
            if child.attr("data-mask") == Some("true")
                || ((18.0..=220.0).contains(&w)
                    && (8.0..=20.0).contains(&h)
                    && child.attr("data-role") == Some("label-mask"))
            {
                mask_rects.push((order, rect, lbl));
            } else if p_is_node && w >= 60.0 && h >= 40.0 {
                let name = parent.attr("data-node").unwrap_or(&lbl).to_string();
                node_rects.push((order, rect, name));
            }
        }
    }

    for i in 0..node_rects.len() {
        for j in (i + 1)..node_rects.len() {
            let (ox, oy) = overlap(node_rects[i].1, node_rects[j].1);
            if ox > 0.5 && oy > 0.5 {
                errors.push(format!(
                    "SVG #{idx}: node '{}' overlaps '{}' by {ox:.0}x{oy:.0}px.",
                    node_rects[i].2, node_rects[j].2
                ));
            }
        }
    }

    for (mo, mr, ml) in &mask_rects {
        for (no, nr, nn) in &node_rects {
            if no <= mo {
                continue;
            }
            let (ox, oy) = overlap(*mr, *nr);
            if ox > 0.5 && oy > 0.5 && !contains(*nr, *mr) {
                errors.push(format!(
                    "SVG #{idx}: label mask '{ml}' overlaps later node '{nn}' by {ox:.0}x{oy:.0}px (paint-order clip)."
                ));
            }
        }
    }
}

fn strip_css_comments(css: &str) -> String {
    let mut out = String::with_capacity(css.len());
    let mut rest = css;
    while let Some(start) = rest.find("/*") {
        out.push_str(&rest[..start]);
        let after = &rest[start + 2..];
        if let Some(end) = after.find("*/") {
            rest = &after[end + 2..];
        } else {
            return out;
        }
    }
    out.push_str(rest);
    out
}

fn check_css_block(
    selector_chain: &[String],
    decls: &[String],
    label: &str,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) -> bool {
    let mut tokens: Vec<(String, String)> = Vec::new();
    for decl in decls {
        let Some((k, v)) = decl.split_once(':') else {
            continue;
        };
        let key = k.trim();
        let val = v.trim();
        if key.starts_with("--")
            && val.starts_with('#')
            && matches!(val.len(), 4 | 7)
            && val[1..].chars().all(|c| c.is_ascii_hexdigit())
        {
            tokens.push((key.to_string(), val.to_string()));
        }
    }

    let bg_entry = ["--paper", "--canvas", "--bg"]
        .into_iter()
        .find_map(|bg_key| tokens.iter().find(|(k, _)| k == bg_key));
    let Some((bg_key, bg)) = bg_entry else {
        return false;
    };

    let sel_joined = selector_chain
        .iter()
        .filter(|s| !s.is_empty())
        .map(String::as_str)
        .collect::<Vec<_>>()
        .join(" > ");
    let sel_short: String = sel_joined.chars().take(64).collect();

    for key in [
        "--ink",
        "--ink-2",
        "--ink-muted",
        "--muted",
        "--accent",
        "--link",
        "--ok",
        "--warn",
        "--err",
        "--brass",
    ] {
        if let Some((_, fg)) = tokens.iter().find(|(k, _)| k == key)
            && let Some(ratio) = contrast_ratio(fg, bg)
        {
            if ratio < 4.5 {
                errors.push(format!(
                    "CSS ({label} | {sel_short}): {key} ({fg}) vs {bg_key} ({bg}) contrast is {ratio:.2}:1 (< 4.5:1 AA)."
                ));
            } else if ratio < 4.8 {
                warnings.push(format!(
                    "CSS ({label} | {sel_short}): {key} ({fg}) vs {bg_key} ({bg}) contrast is {ratio:.2}:1 (tight margin)."
                ));
            }
        }
    }
    true
}

pub fn verify_css_contrast(
    css_text: &str,
    label: &str,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) -> usize {
    let cleaned = strip_css_comments(css_text);
    let mut stack: Vec<(String, Vec<String>)> = Vec::new();
    let mut pending = String::new();
    let mut blocks_checked = 0usize;

    for ch in cleaned.chars() {
        match ch {
            '{' => {
                let header = pending.split_whitespace().collect::<Vec<_>>().join(" ");
                pending.clear();
                stack.push((header, Vec::new()));
            }
            ';' => {
                let decl = pending.trim();
                if !decl.is_empty()
                    && let Some((_, decls)) = stack.last_mut()
                {
                    decls.push(decl.to_string());
                }
                pending.clear();
            }
            '}' => {
                let tail = pending.trim();
                if !tail.is_empty()
                    && let Some((_, decls)) = stack.last_mut()
                {
                    decls.push(tail.to_string());
                }
                pending.clear();
                if let Some((header, decls)) = stack.pop() {
                    let mut chain: Vec<String> = stack.iter().map(|(h, _)| h.clone()).collect();
                    chain.push(header);
                    if check_css_block(&chain, &decls, label, errors, warnings) {
                        blocks_checked += 1;
                    }
                }
            }
            _ => pending.push(ch),
        }
    }
    blocks_checked
}

pub fn is_ui_emoji(ch: char) -> bool {
    let cp = ch as u32;
    matches!(
        cp,
        0x1F300..=0x1FAFF
            | 0x231A..=0x231B
            | 0x23E9..=0x23F3
            | 0x23F8..=0x23FA
            | 0x2600
            | 0x2601
            | 0x2699
            | 0x26A0
            | 0x26A1
            | 0x2705
            | 0x2708
            | 0x270D
            | 0x270F
            | 0x2728
            | 0x274C
            | 0x274E
            | 0x2753
            | 0x2757
            | 0x2764
            | 0x2795
            | 0x2796
    )
}

fn strip_js_line_comment(line: &str) -> &str {
    let bytes = line.as_bytes();
    for i in 0..bytes.len().saturating_sub(1) {
        if bytes[i] == b'/'
            && bytes[i + 1] == b'/'
            && (i == 0 || bytes[i - 1].is_ascii_whitespace())
        {
            return &line[..i];
        }
    }
    line
}

pub fn check_ui_emojis(
    text: &str,
    label: &str,
    strip_line_comments: bool,
    errors: &mut Vec<String>,
) -> usize {
    let cleaned = strip_css_comments(text);
    let mut count = 0usize;
    let mut first_line = 0usize;
    let mut samples: Vec<char> = Vec::new();
    for (idx, raw_line) in cleaned.lines().enumerate() {
        let line = if strip_line_comments {
            strip_js_line_comment(raw_line)
        } else {
            raw_line
        };
        for ch in line.chars() {
            if is_ui_emoji(ch) {
                if count == 0 {
                    first_line = idx + 1;
                }
                count += 1;
                if !samples.contains(&ch) && samples.len() < 8 {
                    samples.push(ch);
                }
            }
        }
    }
    if count > 0 {
        let sample_str: String = samples.iter().map(|c| format!("{c} ")).collect();
        errors.push(format!(
            "UI emoji violation ({label}:{first_line}): found {count} OS emoji(s) [{}]; use cohesive stroke=\"currentColor\" SVG icons instead.",
            sample_str.trim()
        ));
    }
    count
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!("Usage: primer verify-svg <html|svg|css|js|ts-file> [more-files...]");
        return if args.is_empty() { 2 } else { 0 };
    }

    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let mut svg_count = 0usize;
    let mut css_blocks_checked = 0usize;
    let mut ui_emojis_found = 0usize;

    for arg in args {
        let path = Path::new(arg);
        if !path.exists() {
            errors.push(format!("File not found: {}", path.display()));
            continue;
        }
        let Ok(text) = fs::read_to_string(path) else {
            errors.push(format!("Could not read file: {}", path.display()));
            continue;
        };
        let ext = path
            .extension()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        let name = path.file_name().and_then(|s| s.to_str()).unwrap_or(arg);
        let is_script = matches!(ext.as_str(), "js" | "mjs" | "ts" | "tsx" | "jsx");
        ui_emojis_found += check_ui_emojis(&text, name, is_script, &mut errors);

        if ext == "css" {
            css_blocks_checked += verify_css_contrast(&text, name, &mut errors, &mut warnings);
        } else if !is_script {
            let svgs = if ext == "svg" {
                vec![text.as_str()]
            } else {
                extract_tag_blocks(&text, "svg")
            };
            for s in svgs {
                svg_count += 1;
                verify_svg_block(s, svg_count, &mut errors, &mut warnings);
            }
            for st in extract_tag_blocks(&text, "style") {
                if let Some((_, inner)) = st.split_once('>') {
                    let css = inner.rsplit_once('<').map_or(inner, |(c, _)| c);
                    css_blocks_checked +=
                        verify_css_contrast(css, name, &mut errors, &mut warnings);
                }
            }
        }
    }

    let ok = errors.is_empty();
    let report = Json::obj(vec![
        ("ok", Json::Bool(ok)),
        ("svgs_checked", Json::usize_val(svg_count)),
        ("css_blocks_checked", Json::usize_val(css_blocks_checked)),
        ("ui_emojis_found", Json::usize_val(ui_emojis_found)),
        (
            "errors",
            Json::Array(errors.into_iter().map(Json::s).collect()),
        ),
        (
            "warnings",
            Json::Array(warnings.into_iter().map(Json::s).collect()),
        ),
    ]);
    println!("{}", report.to_pretty_string());
    if ok { 0 } else { 1 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_accessible_svg_passes() {
        let svg = r#"<svg role="img" aria-labelledby="t d"><title id="t">Pipe</title><desc id="d">Flow</desc><g data-node="a"><rect x="10" y="10" width="80" height="50"/></g><g data-node="b"><rect x="120" y="10" width="80" height="50"/></g><line x1="90" y1="35" x2="120" y2="35"/></svg>"#;
        let mut e = Vec::new();
        let mut w = Vec::new();
        verify_svg_block(svg, 1, &mut e, &mut w);
        assert!(e.is_empty(), "{e:?}");
    }

    #[test]
    fn catches_diagonal_line_and_node_overlap() {
        let svg = r#"<svg role="img" aria-labelledby="t d"><title id="t">Bad</title><desc id="d">Bad</desc><g data-node="a"><rect x="10" y="10" width="80" height="50"/></g><g data-node="b"><rect x="60" y="20" width="80" height="50"/></g><line x1="0" y1="0" x2="50" y2="50"/></svg>"#;
        let mut e = Vec::new();
        let mut w = Vec::new();
        verify_svg_block(svg, 1, &mut e, &mut w);
        assert!(e.iter().any(|m| m.contains("diagonal")));
        assert!(e.iter().any(|m| m.contains("overlaps")));
    }

    #[test]
    fn checks_nested_media_blocks_and_catches_dark_failure() {
        let css = r#"
        /* comment with fake brace { --paper: #fff; --ink: #fff; } */
        :root {
            --canvas: #f8f7f3;
            --ink: #161b26;
            --muted: #525d73;
            @media (prefers-color-scheme: dark) {
                --canvas: #0d1320;
                --ink: #111622;
                --muted: #8f9fb8;
            }
        }
        "#;
        let mut e = Vec::new();
        let mut w = Vec::new();
        let blocks = verify_css_contrast(css, "nested.css", &mut e, &mut w);
        assert_eq!(blocks, 2);
        assert_eq!(e.len(), 1, "{e:?}");
        assert!(e[0].contains("prefers-color-scheme: dark"));
        assert!(e[0].contains("--canvas"));
    }

    #[test]
    fn checks_wrapped_media_block_and_bg_alias() {
        let css = r#"
        :root { --bg: #ffffff; --ink: #111111; --err: #b3261e; }
        @media (prefers-color-scheme: dark) {
            :root { --bg: #101624; --ink: #edf1f7; --err: #ff8a80; }
        }
        "#;
        let mut e = Vec::new();
        let mut w = Vec::new();
        let blocks = verify_css_contrast(css, "wrapped.css", &mut e, &mut w);
        assert_eq!(blocks, 2);
        assert!(e.is_empty(), "{e:?}");
    }

    #[test]
    fn catches_os_emojis_in_ui_html_and_js() {
        let mut e = Vec::new();
        let n = check_ui_emojis("<button>🔍 ☀️ ✨ 🎯</button>", "ui.html", false, &mut e);
        assert_eq!(n, 4);
        assert_eq!(e.len(), 1);

        let mut ok_e = Vec::new();
        let clean = check_ui_emojis(
            "const s = '★ ✓ ✗ ✕ ○ ◔ ◐ ● ← → ↑ ↓ ⌘ ′ × ·'; // 🔍 comment ignored\nconst u = 'https://example.com';",
            "app.js",
            true,
            &mut ok_e,
        );
        assert_eq!(clean, 0);
        assert!(ok_e.is_empty(), "{ok_e:?}");
    }
}
