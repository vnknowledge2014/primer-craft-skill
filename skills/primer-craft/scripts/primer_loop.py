#!/usr/bin/env python3
"""Token-efficient persistent build-playtest journal for primer-craft v2.0.

Inspired by gamedev-skills/game-loop. Standard library only.
Hot context stays tiny: `.primer/journal.json` holds only the latest 3 passes;
full history appends to `.primer/history.jsonl` (cold log).

Usage:
  primer_loop.py init <dir> --topic "<name>" --effort quick|arcade|overdrive --brief "<goal>"
  primer_loop.py keep <dir> --change "<what>" --evidence "<proof>" --next "<next>" [--metrics '{"perf":100}']
  primer_loop.py discard <dir> --change "<what>" --evidence "<why>" --next "<next>"
  primer_loop.py brief <dir>
  primer_loop.py finish <dir> --play "<...>" --replay "<...>" --presentation "<...>" --challenge "<...>" --health "<...>"
"""
from __future__ import annotations
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

EFFORT_CAPS = {"quick": 3, "arcade": 8, "overdrive": 16}


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def paths(root: Path) -> tuple[Path, Path]:
    pdir = root / ".primer"
    pdir.mkdir(parents=True, exist_ok=True)
    return pdir / "journal.json", pdir / "history.jsonl"


def read_journal(jpath: Path) -> dict:
    if not jpath.exists():
        print(json.dumps({"ok": False, "error": f"No journal found at {jpath}. Run init first."}))
        raise SystemExit(1)
    return json.loads(jpath.read_text(encoding="utf-8"))


def save_journal(jpath: Path, data: dict) -> None:
    jpath.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def append_history(hpath: Path, entry: dict) -> None:
    with hpath.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def cmd_init(args: argparse.Namespace) -> int:
    root = Path(args.dir).resolve()
    jpath, hpath = paths(root)
    max_passes = EFFORT_CAPS[args.effort]
    journal = {
        "schema_version": 1,
        "topic": args.topic,
        "brief": args.brief[:200],
        "effort": args.effort,
        "max_passes": max_passes,
        "passes_used": 0,
        "best_pass": 0,
        "consecutive_discards": 0,
        "phase": "improve",
        "next_step": "Define DESIGN.md and first playable vertical slice.",
        "latest_metrics": {},
        "recent_passes": [],
        "signoff": None,
        "updated_at": now_iso(),
    }
    save_journal(jpath, journal)
    append_history(hpath, {"event": "init", "ts": journal["updated_at"], "topic": args.topic, "effort": args.effort})
    print(json.dumps({"ok": True, "journal": str(jpath), "max_passes": max_passes}))
    return 0


def record_pass(args: argparse.Namespace, kept: bool) -> int:
    root = Path(args.dir).resolve()
    jpath, hpath = paths(root)
    j = read_journal(jpath)
    j["passes_used"] += 1
    pass_num = j["passes_used"]
    metrics = json.loads(args.metrics) if args.metrics else {}
    entry = {
        "pass": pass_num,
        "status": "keep" if kept else "discard",
        "change": args.change[:140],
        "evidence": args.evidence[:180],
        "metrics": metrics,
        "ts": now_iso(),
    }
    append_history(hpath, entry)

    if kept:
        j["best_pass"] = pass_num
        j["consecutive_discards"] = 0
        if metrics:
            j["latest_metrics"] = metrics
        j["phase"] = "review" if j["passes_used"] >= j["max_passes"] else "improve"
    else:
        j["consecutive_discards"] += 1
        if j["consecutive_discards"] >= 2:
            j["phase"] = "rethink"
        elif j["passes_used"] >= j["max_passes"]:
            j["phase"] = "review"

    j["next_step"] = args.next[:160]
    j["recent_passes"] = (j["recent_passes"] + [entry])[-3:]  # rolling window keeps context tiny!
    j["updated_at"] = entry["ts"]
    save_journal(jpath, j)
    print(json.dumps({"ok": True, "pass": pass_num, "status": entry["status"], "phase": j["phase"], "remaining": max(0, j["max_passes"] - j["passes_used"])}))
    return 0


def cmd_brief(args: argparse.Namespace) -> int:
    root = Path(args.dir).resolve()
    jpath, _ = paths(root)
    j = read_journal(jpath)

    # Pull 1-line summary from DESIGN.md if present (never dumps full file)
    design_path = root / "DESIGN.md"
    design_line = "missing"
    if design_path.exists():
        dtxt = design_path.read_text(encoding="utf-8")
        lines = [ln.strip() for ln in dtxt.splitlines() if ln.strip() and not ln.strip().startswith("#")]
        first = lines[0][:110] if lines else ""
        design_line = f"present ({len(dtxt)} chars, ~{(len(dtxt)+3)//4}t) — {first}"

    # Pull Status + Lineage from ADR if present
    adr_line = "none"
    adrs = sorted((root / "docs").glob("adr-*.md")) if (root / "docs").exists() else []
    if adrs:
        atxt = adrs[0].read_text(encoding="utf-8")
        lin = next((ln.strip().lstrip("- ") for ln in atxt.splitlines() if "Lineage:" in ln or "Status:" in ln), adrs[0].name)
        adr_line = f"{adrs[0].name} ({lin[:80]})"

    out_lines = [
        f"# Primer Resume Brief — {j['topic']}",
        f"- Phase: `{j['phase']}` | Effort: `{j['effort']}` ({j['passes_used']}/{j['max_passes']} passes, best `#{j['best_pass']}`, discards `{j['consecutive_discards']}`)",
        f"- Brief: {j['brief']}",
        f"- DESIGN.md: {design_line}",
        f"- ADR: {adr_line}",
    ]
    if j.get("latest_metrics"):
        out_lines.append(f"- Metrics: `{json.dumps(j['latest_metrics'], separators=(',', ':'))}`")
    out_lines.append(f"- Next: {j['next_step']}")
    if j["recent_passes"]:
        out_lines.append("- Recent (last 3):")
        for p in j["recent_passes"]:
            out_lines.append(f"  - `#{p['pass']} {p['status']}`: {p['change']} — {p['evidence']}")
    if j.get("signoff"):
        out_lines.append("- Signoff: complete (all 5 gates logged)")

    digest = "\n".join(out_lines)
    est_tokens = (len(digest) + 3) // 4
    print(digest)
    print(f"\n<!-- digest_chars={len(digest)} est_tokens={est_tokens} -->")
    return 0


def cmd_finish(args: argparse.Namespace) -> int:
    root = Path(args.dir).resolve()
    jpath, hpath = paths(root)
    j = read_journal(jpath)
    gates = {
        "play": args.play[:140],
        "replay": args.replay[:140],
        "presentation": args.presentation[:140],
        "challenge": args.challenge[:140],
        "health": args.health[:140],
    }
    j["signoff"] = gates
    j["phase"] = "done"
    j["next_step"] = "Delivered and verified across all 5 gates."
    j["updated_at"] = now_iso()
    save_journal(jpath, j)
    append_history(hpath, {"event": "finish", "ts": j["updated_at"], "gates": gates})
    print(json.dumps({"ok": True, "phase": "done", "gates_verified": 5}))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="primer-craft persistent loop journal")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_init = sub.add_parser("init")
    p_init.add_argument("dir")
    p_init.add_argument("--topic", required=True)
    p_init.add_argument("--effort", choices=list(EFFORT_CAPS.keys()), default="arcade")
    p_init.add_argument("--brief", required=True)

    for cname in ("keep", "discard"):
        p = sub.add_parser(cname)
        p.add_argument("dir")
        p.add_argument("--change", required=True)
        p.add_argument("--evidence", required=True)
        p.add_argument("--next", required=True)
        p.add_argument("--metrics", default="")

    p_brief = sub.add_parser("brief")
    p_brief.add_argument("dir")

    p_fin = sub.add_parser("finish")
    p_fin.add_argument("dir")
    p_fin.add_argument("--play", required=True)
    p_fin.add_argument("--replay", required=True)
    p_fin.add_argument("--presentation", required=True)
    p_fin.add_argument("--challenge", required=True)
    p_fin.add_argument("--health", required=True)

    args = parser.parse_args()
    if args.cmd == "init":
        return cmd_init(args)
    if args.cmd == "keep":
        return record_pass(args, True)
    if args.cmd == "discard":
        return record_pass(args, False)
    if args.cmd == "brief":
        return cmd_brief(args)
    if args.cmd == "finish":
        return cmd_finish(args)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
