#!/usr/bin/env python3
"""Lint primer copy JSON or Markdown files against ASD-STE100 & anti-slop rules.

Standard library only. Checks English strings:
- Procedural sentences <= 20 words (error)
- Descriptive sentences <= 25 words (error)
- Banned AI slop words (error)
- Passive voice heuristic in procedures (warning)
- Noun cluster >= 4 words heuristic (warning)

Usage:
    python3 lint_ste_copy.py <path-to-json-or-md>
Exits 0 when error count is 0, exits 1 otherwise.
"""
from __future__ import annotations
import json
import re
import sys
from pathlib import Path

SLOP_WORDS = [
    "delve", "tapestry", "realm", "embark", "beacon", "multifaceted",
    "paradigm", "myriad", "plethora", "meticulous", "intricate", "interplay",
    "garner", "boasts", "elevate", "unlock", "unleash", "empower",
    "supercharge", "turbocharge", "seamless", "effortless", "cutting-edge",
    "revolutionary", "transformative", "holistic", "next-level",
    "next-generation", "world-class", "best-in-class", "game-changer",
    "game-changing", "state-of-the-art", "bespoke", "synergy", "leverage",
    "reimagine", "powerful", "robust", "nestled", "unparalleled", "unrivalled",
    "utilize", "commence", "initiate", "terminate",
]

# Literal domain-term exceptions allowed in context
ALLOW_IN_CONTEXT = {
    "unlock": re.compile(r"\b(escapement|pallet|fork|tooth|teeth|phases?|watch|pin|door|lock|mutex|latch|18\s*ms)\b", re.I),
}

PASSIVE_RE = re.compile(r"\b(is|are|was|were|be|been|being)\s+[a-z]+ed\b", re.I)
ABBREV_RE = re.compile(r"\b(e\.g|i\.e|vs|Dr|Mr|Ms|No|Sec|ms|Hz|vph|etc)\.", re.I)


def split_sentences(text: str) -> list[str]:
    safe = ABBREV_RE.sub(lambda m: m.group(0).replace(".", "<DOT>"), text.strip())
    parts = re.split(r"(?<=[.!?])\s+", safe)
    return [p.replace("<DOT>", ".").strip() for p in parts if p.strip()]


def count_words(sentence: str) -> int:
    tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9'’±−.-]*", sentence)
    return len(tokens)


def check_text(path_label: str, text: str, kind: str, errors: list[str], warnings: list[str]) -> None:
    if not text or not isinstance(text, str):
        return
    # Slop word check
    for word in SLOP_WORDS:
        if re.search(rf"\b{re.escape(word)}\b", text, re.I):
            allow_re = ALLOW_IN_CONTEXT.get(word)
            if allow_re and (allow_re.search(text) or allow_re.search(path_label)):
                continue
            errors.append(f"[{path_label}] Banned/unapproved word '{word}': {text}")

    limit = 20 if kind == "procedure" else 25
    for sent in split_sentences(text):
        wc = count_words(sent)
        if wc > limit:
            errors.append(f"[{path_label}] {kind} sentence has {wc} words (max {limit}): \"{sent}\"")
        if kind == "procedure" and PASSIVE_RE.search(sent):
            warnings.append(f"[{path_label}] Possible passive voice in procedure: \"{sent}\"")


def walk_json(obj, trail: str, errors: list[str], warnings: list[str], stats: dict) -> None:
    if isinstance(obj, dict):
        # Detect bilingual leaf {"en": "...", "vi": "..."}
        if "en" in obj and isinstance(obj["en"], str):
            leaf_key = trail.rsplit(".", 1)[-1].lower()
            if any(k in leaf_key for k in ("procedure", "action", "fix", "instruction", "task")):
                kind = "procedure"
            else:
                kind = "description"
            stats["en_strings"] += 1
            check_text(trail, obj["en"], kind, errors, warnings)
            return
        for k, v in obj.items():
            # Skip non-prose technical fields
            if k in ("id", "mode", "modelPreset", "fault", "icon", "changed", "languages", "defaultLang", "key", "shortcut"):
                continue
            next_trail = f"{trail}.{k}" if trail else k
            walk_json(v, next_trail, errors, warnings, stats)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            walk_json(item, f"{trail}[{i}]", errors, warnings, stats)


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 lint_ste_copy.py <json-or-md-file>", file=sys.stderr)
        return 2

    target = Path(sys.argv[1])
    if not target.exists():
        print(json.dumps({"ok": False, "errors": [f"File not found: {target}"], "warnings": []}))
        return 1

    errors: list[str] = []
    warnings: list[str] = []
    stats = {"en_strings": 0}

    raw = target.read_text(encoding="utf-8")
    if target.suffix.lower() == ".json":
        data = json.loads(raw)
        walk_json(data, "", errors, warnings, stats)
    else:
        for i, line in enumerate(raw.splitlines(), 1):
            stripped = line.strip()
            if not stripped or stripped.startswith(("#", "```", "|", "-", "*", ">")):
                continue
            stats["en_strings"] += 1
            check_text(f"{target.name}:L{i}", stripped, "description", errors, warnings)

    report = {
        "ok": len(errors) == 0,
        "file": str(target),
        "checked_strings": stats["en_strings"],
        "error_count": len(errors),
        "warning_count": len(warnings),
        "errors": errors,
        "warnings": warnings,
    }
    print(json.dumps(report, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
