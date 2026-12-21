use std::fs;
use std::path::Path;

use crate::cli;
use crate::json::{self, Json};

fn pick_lang(val: &Json, lang: &str) -> String {
    match val {
        Json::String(s) => s.clone(),
        Json::Object(_) => val
            .get(lang)
            .and_then(Json::as_str)
            .or_else(|| val.get("en").and_then(Json::as_str))
            .unwrap_or("")
            .to_string(),
        _ => String::new(),
    }
}

fn escape_html(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn extract_items(root: &Json) -> &[Json] {
    if let Some(arr) = root.get("lessons").and_then(Json::as_array) {
        arr
    } else if let Some(arr) = root.get("chapters").and_then(Json::as_array) {
        arr
    } else if let Some(arr) = root.as_array() {
        arr
    } else {
        &[]
    }
}

fn render_markdown(title: &str, subtitle: &str, items: &[Json], lang: &str) -> String {
    let mut md = format!("# {title}\n\n");
    if !subtitle.is_empty() {
        md.push_str(&format!("{subtitle}\n\n"));
    }
    md.push_str(if lang == "vi" {
        "## Mục lục\n\n"
    } else {
        "## Table of Contents\n\n"
    });
    for (idx, item) in items.iter().enumerate() {
        let num = item
            .get("num")
            .and_then(Json::as_str)
            .map(String::from)
            .unwrap_or_else(|| format!("{:02}", idx + 1));
        let heading = item
            .get("title")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        md.push_str(&format!("- {num}. {heading}\n"));
    }
    md.push('\n');

    for (idx, item) in items.iter().enumerate() {
        let num = item
            .get("num")
            .and_then(Json::as_str)
            .map(String::from)
            .unwrap_or_else(|| format!("{:02}", idx + 1));
        let heading = item
            .get("title")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        let level = item
            .get("level")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        md.push_str(&format!("## {num} — {heading}"));
        if !level.is_empty() {
            md.push_str(&format!(" ({level})"));
        }
        md.push_str("\n\n");

        if let Some(summary) = item.get("summary").map(|v| pick_lang(v, lang))
            && !summary.is_empty()
        {
            md.push_str(&format!("{summary}\n\n"));
        }
        if let Some(svg) = item.get("svg").and_then(Json::as_str)
            && svg.contains("<svg")
        {
            md.push_str(svg);
            md.push_str("\n\n");
        }
        if let Some(steps) = item.get("steps").and_then(Json::as_array) {
            for (si, st) in steps.iter().enumerate() {
                let st_title = st
                    .get("title")
                    .map(|v| pick_lang(v, lang))
                    .unwrap_or_default();
                md.push_str(&format!("### {}.{} {st_title}\n\n", idx + 1, si + 1));
                if let Some(warn) = st.get("warning").map(|v| pick_lang(v, lang))
                    && !warn.is_empty()
                {
                    md.push_str(&format!("> **Warning:** {warn}\n\n"));
                }
                if let Some(proc_txt) = st.get("procedure").map(|v| pick_lang(v, lang))
                    && !proc_txt.is_empty()
                {
                    let lbl = if lang == "vi" { "Thao tác" } else { "Action" };
                    md.push_str(&format!("- **{lbl}:** {proc_txt}\n"));
                }
                if let Some(desc) = st.get("description").map(|v| pick_lang(v, lang))
                    && !desc.is_empty()
                {
                    let lbl = if lang == "vi" { "Giải thích" } else { "Why" };
                    md.push_str(&format!("- **{lbl}:** {desc}\n"));
                }
                md.push('\n');
            }
        }
    }
    md
}

fn render_html(title: &str, subtitle: &str, items: &[Json], lang: &str) -> String {
    let mut body = String::new();
    body.push_str(&format!(
        "<header><h1>{}</h1><p class=\"sub\">{}</p></header>\n",
        escape_html(title),
        escape_html(subtitle)
    ));
    body.push_str("<nav aria-label=\"Table of contents\"><h2>");
    body.push_str(if lang == "vi" {
        "Mục lục"
    } else {
        "Table of Contents"
    });
    body.push_str("</h2><ol>\n");
    for (idx, item) in items.iter().enumerate() {
        let num = item
            .get("num")
            .and_then(Json::as_str)
            .map(String::from)
            .unwrap_or_else(|| format!("{:02}", idx + 1));
        let heading = item
            .get("title")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        body.push_str(&format!(
            "<li><a href=\"#ch-{num}\">{num} — {}</a></li>\n",
            escape_html(&heading)
        ));
    }
    body.push_str("</ol></nav>\n<main>\n");

    for (idx, item) in items.iter().enumerate() {
        let num = item
            .get("num")
            .and_then(Json::as_str)
            .map(String::from)
            .unwrap_or_else(|| format!("{:02}", idx + 1));
        let heading = item
            .get("title")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        let level = item
            .get("level")
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        body.push_str(&format!(
            "<section id=\"ch-{num}\" class=\"chapter\"><h2>{num} — {}",
            escape_html(&heading)
        ));
        if !level.is_empty() {
            body.push_str(&format!(
                " <span class=\"badge\">{}</span>",
                escape_html(&level)
            ));
        }
        body.push_str("</h2>\n");
        if let Some(summary) = item.get("summary").map(|v| pick_lang(v, lang))
            && !summary.is_empty()
        {
            body.push_str(&format!(
                "<p class=\"summary\">{}</p>\n",
                escape_html(&summary)
            ));
        }
        if let Some(svg) = item.get("svg").and_then(Json::as_str)
            && svg.contains("<svg")
        {
            body.push_str(&format!("<figure class=\"svg-fig\">{svg}</figure>\n"));
        }
        if let Some(steps) = item.get("steps").and_then(Json::as_array) {
            for (si, st) in steps.iter().enumerate() {
                let st_title = st
                    .get("title")
                    .map(|v| pick_lang(v, lang))
                    .unwrap_or_default();
                body.push_str(&format!(
                    "<article class=\"step\"><h3>{}.{} {}</h3>\n",
                    idx + 1,
                    si + 1,
                    escape_html(&st_title)
                ));
                if let Some(warn) = st.get("warning").map(|v| pick_lang(v, lang))
                    && !warn.is_empty()
                {
                    body.push_str(&format!("<p class=\"warn\">{}</p>\n", escape_html(&warn)));
                }
                if let Some(proc_txt) = st.get("procedure").map(|v| pick_lang(v, lang))
                    && !proc_txt.is_empty()
                {
                    body.push_str(&format!(
                        "<p><strong>{}:</strong> {}</p>\n",
                        if lang == "vi" { "Thao tác" } else { "Action" },
                        escape_html(&proc_txt)
                    ));
                }
                if let Some(desc) = st.get("description").map(|v| pick_lang(v, lang))
                    && !desc.is_empty()
                {
                    body.push_str(&format!("<p>{}</p>\n", escape_html(&desc)));
                }
                body.push_str("</article>\n");
            }
        }
        body.push_str("</section>\n");
    }
    body.push_str("</main>\n");

    format!(
        "<!doctype html>\n<html lang=\"{lang}\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>{}</title>\n<style>\n:root{{--paper:#f8f7f3;--ink:#161b26;--muted:#525d73;--accent:#0f4c81;--line:#d8d5cc;--warn:#9a4700}}\nbody{{margin:0 auto;max-width:68ch;padding:2rem 1.25rem;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,-apple-system,sans-serif}}\nh1{{font-size:1.9rem;margin:0 0 .25rem}}\nh2{{font-size:1.35rem;border-bottom:1px solid var(--line);padding-bottom:.25rem;margin-top:2rem}}\nh3{{font-size:1.05rem;margin:1rem 0 .25rem}}\n.sub,.summary{{color:var(--muted)}}\n.badge{{font-size:.75rem;border:1px solid var(--accent);color:var(--accent);border-radius:999px;padding:.1rem .5rem;vertical-align:middle}}\n.warn{{border-left:3px solid var(--warn);padding-left:.75rem;color:var(--warn)}}\n.svg-fig svg{{max-width:100%;height:auto}}\na{{color:var(--accent)}}\n@media print{{body{{background:#fff;max-width:none}}.chapter{{break-inside:avoid-page}}}}\n</style>\n</head>\n<body>\n{body}</body>\n</html>\n",
        escape_html(title)
    )
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!(
            "Usage: primer book --input <json> --out-dir <dir> [--title <t>] [--langs en,vi]"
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
    let (Some(input), Some(out_dir)) = (parsed.opt("input"), parsed.opt("out-dir")) else {
        eprintln!("Missing --input or --out-dir");
        return 2;
    };
    let raw = match fs::read_to_string(input) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("Read error: {e}");
            return 1;
        }
    };
    let root = match json::parse(&raw) {
        Ok(v) => v,
        Err(e) => {
            eprintln!("JSON error: {e}");
            return 1;
        }
    };
    let items = extract_items(&root);
    let out_path = Path::new(out_dir);
    if let Err(e) = fs::create_dir_all(out_path) {
        eprintln!("Cannot create out dir: {e}");
        return 1;
    }

    let langs: Vec<&str> = parsed
        .opt("langs")
        .unwrap_or("en,vi")
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();
    let mut written = Vec::new();
    for lang in langs {
        let title = parsed
            .opt("title")
            .map(String::from)
            .or_else(|| {
                root.get("meta")
                    .and_then(|m| m.get("title"))
                    .map(|v| pick_lang(v, lang))
            })
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Primer Book".to_string());
        let subtitle = root
            .get("meta")
            .and_then(|m| m.get("subtitle"))
            .map(|v| pick_lang(v, lang))
            .unwrap_or_default();
        let md_file = out_path.join(format!("BOOK.{lang}.md"));
        let html_file = out_path.join(format!("book-{lang}.html"));
        if let Err(e) = fs::write(&md_file, render_markdown(&title, &subtitle, items, lang))
            .and_then(|()| fs::write(&html_file, render_html(&title, &subtitle, items, lang)))
        {
            eprintln!("Write error: {e}");
            return 1;
        }
        written.push(Json::s(md_file.display().to_string()));
        written.push(Json::s(html_file.display().to_string()));
    }

    println!(
        "{}",
        Json::obj(vec![
            ("ok", Json::Bool(true)),
            ("chapters", Json::usize_val(items.len())),
            ("files", Json::Array(written)),
        ])
        .to_pretty_string()
    );
    0
}
