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

pub fn verify_css_contrast(
    css_text: &str,
    label: &str,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) {
    let mut cursor = 0usize;
    while let Some(open_rel) = css_text[cursor..].find('{') {
        let open = cursor + open_rel;
        let sel_raw = css_text[cursor..open].trim();
        let Some(close_rel) = css_text[open + 1..].find('}') else {
            break;
        };
        let body = &css_text[open + 1..open + 1 + close_rel];
        cursor = open + 1 + close_rel + 1;

        if !body.contains("--paper") {
            continue;
        }
        let mut tokens: Vec<(String, String)> = Vec::new();
        for decl in body.split(';') {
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
        let Some((_, bg)) = tokens.iter().find(|(k, _)| k == "--paper") else {
            continue;
        };
        let sel_clean: String = sel_raw.split_whitespace().collect::<Vec<_>>().join(" ");
        let sel_short: String = sel_clean.chars().take(48).collect();
        for key in [
            "--ink",
            "--ink-2",
            "--ink-muted",
            "--accent",
            "--link",
            "--ok",
            "--warn",
            "--brass",
        ] {
            if let Some((_, fg)) = tokens.iter().find(|(k, _)| k == key)
                && let Some(ratio) = contrast_ratio(fg, bg)
            {
                if ratio < 4.5 {
                    errors.push(format!(
                        "CSS ({label} | {sel_short}): {key} ({fg}) vs --paper ({bg}) contrast is {ratio:.2}:1 (< 4.5:1 AA)."
                    ));
                } else if ratio < 4.8 {
                    warnings.push(format!(
                        "CSS ({label} | {sel_short}): {key} ({fg}) vs --paper ({bg}) contrast is {ratio:.2}:1 (tight margin)."
                    ));
                }
            }
        }
    }
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!("Usage: primer verify-svg <html-or-svg-or-css-file> [more-files...]");
        return if args.is_empty() { 2 } else { 0 };
    }

    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let mut svg_count = 0usize;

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
        if ext == "css" {
            verify_css_contrast(&text, name, &mut errors, &mut warnings);
        } else {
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
                    verify_css_contrast(css, name, &mut errors, &mut warnings);
                }
            }
        }
    }

    let ok = errors.is_empty();
    let report = Json::obj(vec![
        ("ok", Json::Bool(ok)),
        ("svgs_checked", Json::usize_val(svg_count)),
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
}
