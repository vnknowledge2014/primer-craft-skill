use std::fs;
use std::path::Path;

use crate::json::{self, Json};

const SLOP_WORDS: &[&str] = &[
    "delve",
    "tapestry",
    "realm",
    "embark",
    "beacon",
    "multifaceted",
    "paradigm",
    "myriad",
    "plethora",
    "meticulous",
    "intricate",
    "interplay",
    "garner",
    "boasts",
    "elevate",
    "unlock",
    "unleash",
    "empower",
    "supercharge",
    "turbocharge",
    "seamless",
    "effortless",
    "cutting-edge",
    "revolutionary",
    "transformative",
    "holistic",
    "next-level",
    "next-generation",
    "world-class",
    "best-in-class",
    "game-changer",
    "game-changing",
    "state-of-the-art",
    "bespoke",
    "synergy",
    "leverage",
    "reimagine",
    "powerful",
    "robust",
    "nestled",
    "unparalleled",
    "unrivalled",
    "utilize",
    "commence",
    "initiate",
    "terminate",
];

const UNLOCK_ALLOW_WORDS: &[&str] = &[
    "escapement",
    "pallet",
    "fork",
    "tooth",
    "teeth",
    "phase",
    "phases",
    "watch",
    "pin",
    "door",
    "lock",
    "mutex",
    "latch",
    "18ms",
];

const SKIP_KEYS: &[&str] = &[
    "id",
    "mode",
    "modelPreset",
    "fault",
    "icon",
    "changed",
    "languages",
    "defaultLang",
    "key",
    "shortcut",
];

const ABBREVS: &[&str] = &[
    "e.g.", "i.e.", "vs.", "dr.", "mr.", "ms.", "no.", "sec.", "ms.", "hz.", "vph.", "etc.",
];

fn is_word_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_'
}

fn contains_word_ci(haystack: &str, needle: &str) -> bool {
    let h = haystack.to_ascii_lowercase();
    let n = needle.to_ascii_lowercase();
    let hb = h.as_bytes();
    let nb = n.as_bytes();
    if nb.is_empty() || nb.len() > hb.len() {
        return false;
    }
    let mut start = 0usize;
    while let Some(rel) = h[start..].find(&n) {
        let pos = start + rel;
        let end = pos + nb.len();
        let left_ok = pos == 0 || !is_word_char(hb[pos - 1]);
        let right_ok = end == hb.len() || !is_word_char(hb[end]);
        if left_ok && right_ok {
            return true;
        }
        start = pos + 1;
    }
    false
}

fn unlock_allowed(text: &str, path_label: &str) -> bool {
    for hay in [text, path_label] {
        for word in UNLOCK_ALLOW_WORDS {
            if contains_word_ci(hay, word) {
                return true;
            }
        }
        let lower = hay.to_ascii_lowercase();
        if let Some(idx) = lower.find("18") {
            let after = lower[idx + 2..].trim_start();
            if after.starts_with("ms") {
                return true;
            }
        }
    }
    false
}

fn protect_abbrevs(text: &str) -> String {
    let mut out = text.trim().to_string();
    let mut i = 0usize;
    let lower = out.to_ascii_lowercase();
    let mut replacements: Vec<(usize, usize)> = Vec::new();
    while i < lower.len() {
        let mut matched = false;
        for abbr in ABBREVS {
            let ab = abbr.as_bytes();
            let alen = ab.len();
            if lower.as_bytes().get(i..i + alen) == Some(ab) {
                let left_ok = i == 0 || !is_word_char(lower.as_bytes()[i - 1]);
                if left_ok {
                    replacements.push((i, i + alen));
                    i += alen;
                    matched = true;
                    break;
                }
            }
        }
        if !matched {
            let ch = lower[i..].chars().next().expect("utf8 boundary");
            i += ch.len_utf8();
        }
    }
    // Replace dots inside matched abbreviations with ASCII RS sentinel (0x1E)
    let bytes = out.as_bytes().to_vec();
    let mut mut_bytes = bytes;
    for (s, e) in replacements {
        for b in &mut mut_bytes[s..e] {
            if *b == b'.' {
                *b = 0x1E;
            }
        }
    }
    out = String::from_utf8(mut_bytes).unwrap_or(out);
    out
}

pub fn split_sentences(text: &str) -> Vec<String> {
    let safe = protect_abbrevs(text);
    let chars: Vec<char> = safe.chars().collect();
    let mut parts = Vec::new();
    let mut start = 0usize;
    let mut i = 0usize;
    while i < chars.len() {
        if matches!(chars[i], '.' | '!' | '?')
            && i + 1 < chars.len()
            && chars[i + 1].is_whitespace()
        {
            let seg: String = chars[start..=i].iter().collect();
            let restored = seg.replace('\u{1e}', ".").trim().to_string();
            if !restored.is_empty() {
                parts.push(restored);
            }
            i += 1;
            while i < chars.len() && chars[i].is_whitespace() {
                i += 1;
            }
            start = i;
            continue;
        }
        i += 1;
    }
    if start < chars.len() {
        let seg: String = chars[start..].iter().collect();
        let restored = seg.replace('\u{1e}', ".").trim().to_string();
        if !restored.is_empty() {
            parts.push(restored);
        }
    }
    parts
}

pub fn count_words(sentence: &str) -> usize {
    let mut count = 0usize;
    let mut in_tok = false;
    for ch in sentence.chars() {
        let is_start = ch.is_ascii_alphanumeric();
        let is_cont = is_start || matches!(ch, '\'' | '’' | '±' | '−' | '.' | '-');
        if !in_tok {
            if is_start {
                in_tok = true;
                count += 1;
            }
        } else if !is_cont {
            in_tok = false;
        }
    }
    count
}

fn has_passive_voice(sentence: &str) -> bool {
    let aux = ["is", "are", "was", "were", "be", "been", "being"];
    let tokens: Vec<String> = sentence
        .split_whitespace()
        .map(|w| {
            w.trim_matches(|c: char| !c.is_ascii_alphabetic())
                .to_ascii_lowercase()
        })
        .filter(|w| !w.is_empty())
        .collect();
    for pair in tokens.windows(2) {
        if aux.contains(&pair[0].as_str()) && pair[1].len() > 2 && pair[1].ends_with("ed") {
            return true;
        }
    }
    false
}

pub fn check_text(
    path_label: &str,
    text: &str,
    kind: &str,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
) {
    if text.is_empty() {
        return;
    }
    for word in SLOP_WORDS {
        if contains_word_ci(text, word) {
            if *word == "unlock" && unlock_allowed(text, path_label) {
                continue;
            }
            errors.push(format!(
                "[{path_label}] Banned/unapproved word '{word}': {text}"
            ));
        }
    }
    let limit = if kind == "procedure" { 20 } else { 25 };
    for sent in split_sentences(text) {
        let wc = count_words(&sent);
        if wc > limit {
            errors.push(format!(
                "[{path_label}] {kind} sentence has {wc} words (max {limit}): \"{sent}\""
            ));
        }
        if kind == "procedure" && has_passive_voice(&sent) {
            warnings.push(format!(
                "[{path_label}] Possible passive voice in procedure: \"{sent}\""
            ));
        }
    }
}

fn walk_json(
    val: &Json,
    trail: &str,
    errors: &mut Vec<String>,
    warnings: &mut Vec<String>,
    checked: &mut usize,
) {
    match val {
        Json::Object(entries) => {
            if let Some((_, Json::String(en))) = entries.iter().find(|(k, _)| k == "en") {
                let leaf_key = trail
                    .rsplit('.')
                    .next()
                    .unwrap_or(trail)
                    .to_ascii_lowercase();
                let kind = if ["procedure", "action", "fix", "instruction", "task"]
                    .iter()
                    .any(|k| leaf_key.contains(k))
                {
                    "procedure"
                } else {
                    "description"
                };
                *checked += 1;
                check_text(trail, en, kind, errors, warnings);
                return;
            }
            for (k, v) in entries {
                if SKIP_KEYS.contains(&k.as_str()) {
                    continue;
                }
                let next = if trail.is_empty() {
                    k.clone()
                } else {
                    format!("{trail}.{k}")
                };
                walk_json(v, &next, errors, warnings, checked);
            }
        }
        Json::Array(items) => {
            for (i, item) in items.iter().enumerate() {
                walk_json(item, &format!("{trail}[{i}]"), errors, warnings, checked);
            }
        }
        _ => {}
    }
}

pub fn lint_file(path: &Path) -> Result<(usize, Vec<String>, Vec<String>), String> {
    let raw =
        fs::read_to_string(path).map_err(|e| format!("Read error {}: {e}", path.display()))?;
    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let mut checked = 0usize;

    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext == "json" {
        let data = json::parse(&raw).map_err(|e| format!("JSON parse error: {e}"))?;
        walk_json(&data, "", &mut errors, &mut warnings, &mut checked);
    } else {
        let fname = path.file_name().and_then(|s| s.to_str()).unwrap_or("file");
        for (idx, line) in raw.lines().enumerate() {
            let trimmed = line.trim();
            if trimmed.is_empty()
                || ["#", "```", "|", "-", "*", ">"]
                    .iter()
                    .any(|p| trimmed.starts_with(p))
            {
                continue;
            }
            checked += 1;
            check_text(
                &format!("{fname}:L{}", idx + 1),
                trimmed,
                "description",
                &mut errors,
                &mut warnings,
            );
        }
    }
    Ok((checked, errors, warnings))
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!("Usage: primer lint-ste <json-or-md-file> [more-files...]");
        return if args.is_empty() { 2 } else { 0 };
    }

    let mut total_checked = 0usize;
    let mut all_errors: Vec<String> = Vec::new();
    let mut all_warnings: Vec<String> = Vec::new();

    for arg in args {
        let path = Path::new(arg);
        if !path.exists() {
            all_errors.push(format!("File not found: {}", path.display()));
            continue;
        }
        match lint_file(path) {
            Ok((c, errs, warns)) => {
                total_checked += c;
                all_errors.extend(errs);
                all_warnings.extend(warns);
            }
            Err(e) => all_errors.push(e),
        }
    }

    let file_label = if args.len() == 1 {
        args[0].clone()
    } else {
        format!("{} files", args.len())
    };
    let ok = all_errors.is_empty();
    let report = Json::obj(vec![
        ("ok", Json::Bool(ok)),
        ("file", Json::s(file_label)),
        ("checked_strings", Json::usize_val(total_checked)),
        ("error_count", Json::usize_val(all_errors.len())),
        ("warning_count", Json::usize_val(all_warnings.len())),
        (
            "errors",
            Json::Array(all_errors.into_iter().map(Json::s).collect()),
        ),
        (
            "warnings",
            Json::Array(all_warnings.into_iter().map(Json::s).collect()),
        ),
    ]);
    println!("{}", report.to_pretty_string());
    if ok { 0 } else { 1 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slop_and_unlock_exception_work() {
        let mut e = Vec::new();
        let mut w = Vec::new();
        check_text(
            "a.desc",
            "Let us delve into this cutting-edge paradigm.",
            "description",
            &mut e,
            &mut w,
        );
        assert_eq!(e.len(), 3);

        let mut e2 = Vec::new();
        check_text(
            "b.desc",
            "The fork unlocks the escape tooth at 18 ms.",
            "description",
            &mut e2,
            &mut w,
        );
        assert!(e2.is_empty());
    }

    #[test]
    fn procedure_limit_and_passive_warning() {
        let mut e = Vec::new();
        let mut w = Vec::new();
        check_text(
            "step.procedure",
            "The lever is pushed left right now.",
            "procedure",
            &mut e,
            &mut w,
        );
        assert!(e.is_empty());
        assert_eq!(w.len(), 1);

        let long = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone.";
        check_text("step.procedure", long, "procedure", &mut e, &mut w);
        assert_eq!(e.len(), 1);
    }

    #[test]
    fn handles_multibyte_utf8_without_panicking() {
        let sents = split_sentences(
            "Book 1: Ch 1–5 (Purity, e.g. pure pipe). Same input gives same output — always.",
        );
        assert_eq!(sents.len(), 2);
        assert!(sents[0].contains("e.g."));
    }
}
