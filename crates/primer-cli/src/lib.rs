#![forbid(unsafe_code)]

pub mod cli;
pub mod cmd;
pub mod contrast;
pub mod json;
pub mod time;
pub mod xml;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");

pub fn help_text() -> &'static str {
    "\
primer 3.1.0 — 100% pure-std Rust CLI for primer-craft SOTA (BMAD v7 + OpenSpec)

USAGE:
    primer <subcommand> [args...]
    primer --version | --help

SUBCOMMANDS:
    plan           Deterministic router, /grill-me gap detector, and PLAN.md injector
    spec           OpenSpec + BMAD v7 auto-analyze, validate, TEA verify, archive
    loop           Persistent build-playtest journal with RALPH bounded retry (max 3)
    check-design   Validate compact 9-section DESIGN.md (token budget + WCAG AA)
    lint-ste       Lint EN/VI primer JSON or Markdown against ASD-STE100 & slop rules
    verify-svg     Verify accessible SVG contract, connectors, overlaps, and CSS contrast
    audit          Run headless Chrome Lighthouse N times and report median JSON
    book           Compile bilingual primer JSON into BOOK.<lang>.md + print HTML
    pack-chat      Compile a <2,500-token Chat-Ready Pack for ChatGPT/Claude/Gemini
    eval           Audit all skills (0 non-Rust scripts, refs) + routing + mutation probes
    install        Sync skills to omni, agents, claude, codex, cursor, copilot, qwen
"
}

pub fn run(args: &[String]) -> i32 {
    let Some(first) = args.first() else {
        eprint!("{}", help_text());
        return 2;
    };

    match first.as_str() {
        "-V" | "--version" | "version" => {
            println!("primer {VERSION}");
            0
        }
        "-h" | "--help" | "help" => {
            print!("{}", help_text());
            0
        }
        "plan" => cmd::plan::run(&args[1..]),
        "spec" => cmd::spec::run(&args[1..]),
        "loop" => cmd::loop_cmd::run(&args[1..]),
        "check-design" => cmd::check_design::run(&args[1..]),
        "lint-ste" => cmd::lint_ste::run(&args[1..]),
        "verify-svg" => cmd::verify_svg::run(&args[1..]),
        "audit" => cmd::audit::run(&args[1..]),
        "book" => cmd::book::run(&args[1..]),
        "pack-chat" => cmd::pack_chat::run(&args[1..]),
        "eval" => cmd::eval::run(&args[1..]),
        "install" => cmd::install::run(&args[1..]),
        other => {
            eprintln!("Unknown subcommand: {other}\n");
            eprint!("{}", help_text());
            2
        }
    }
}
