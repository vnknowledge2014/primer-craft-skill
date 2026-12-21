use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, Default)]
pub struct ParsedArgs {
    pub positionals: Vec<String>,
    pub options: BTreeMap<String, String>,
    pub flags: BTreeSet<String>,
}

impl ParsedArgs {
    pub fn opt(&self, name: &str) -> Option<&str> {
        self.options.get(name).map(String::as_str)
    }

    pub fn has_flag(&self, name: &str) -> bool {
        self.flags.contains(name)
    }
}

pub fn parse(args: &[String], bool_flags: &[&str]) -> Result<ParsedArgs, String> {
    let mut out = ParsedArgs::default();
    let mut i = 0usize;
    let mut stop_flags = false;

    while i < args.len() {
        let arg = &args[i];
        if !stop_flags && arg == "--" {
            stop_flags = true;
            i += 1;
            continue;
        }
        if !stop_flags && let Some(rest) = arg.strip_prefix("--") {
            if let Some((k, v)) = rest.split_once('=') {
                out.options.insert(k.to_string(), v.to_string());
                i += 1;
                continue;
            }
            if bool_flags.contains(&rest) {
                out.flags.insert(rest.to_string());
                i += 1;
                continue;
            }
            if i + 1 >= args.len() {
                return Err(format!("Missing value for option --{rest}"));
            }
            out.options.insert(rest.to_string(), args[i + 1].clone());
            i += 2;
            continue;
        }
        if !stop_flags && arg == "-h" {
            out.flags.insert("help".to_string());
            i += 1;
            continue;
        }
        out.positionals.push(arg.clone());
        i += 1;
    }

    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_mixed_flags_and_positionals() {
        let raw = vec![
            "init".into(),
            ".".into(),
            "--topic".into(),
            "Watch".into(),
            "--effort=quick".into(),
            "--write".into(),
            "--".into(),
            "--literal".into(),
        ];
        let parsed = parse(&raw, &["write"]).expect("parse ok");
        assert_eq!(parsed.positionals, vec!["init", ".", "--literal"]);
        assert_eq!(parsed.opt("topic"), Some("Watch"));
        assert_eq!(parsed.opt("effort"), Some("quick"));
        assert!(parsed.has_flag("write"));
    }

    #[test]
    fn errors_on_missing_option_value() {
        let raw = vec!["--topic".into()];
        assert!(parse(&raw, &[]).is_err());
    }
}
