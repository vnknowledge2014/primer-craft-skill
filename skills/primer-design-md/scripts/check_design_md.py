#!/usr/bin/env python3
"""Validate a compact 9-section DESIGN.md (token budget + WCAG AA contrast).

Standard library only. Usage:
    python3 check_design_md.py <path-to-DESIGN.md>
Exits 0 on pass, 1 on error.
"""
from __future__ import annotations
import json
import re
import sys
from pathlib import Path

REQUIRED_SECTIONS = [
    ("overview", r"^##\s+overview\b"),
    ("colors", r"^##\s+colors\b"),
    ("typography", r"^##\s+typography\b"),
    ("layout", r"^##\s+layout\b"),
    ("elevation", r"^##\s+elevation\b"),
    ("shapes", r"^##\s+shapes\b"),
    ("components", r"^##\s+components\b"),
    ("motion", r"^##\s+motion\b"),
    ("dos_and_donts", r"^##\s+do['’]?s\s+and\s+don['’]?ts\b"),
]

MAX_CHARS_WARN = 2400
MAX_CHARS_ERROR = 2600


def parse_hex(c: str) -> tuple[int, int, int] | None:
    s = c.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    if len(s) != 6 or not re.fullmatch(r"[0-9a-fA-F]{6}", s):
        return None
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def rel_lum(rgb: tuple[int, int, int]) -> float:
    def ch(v: int) -> float:
        x = v / 255.0
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    r, g, b = rgb
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(c1: str, c2: str) -> float | None:
    a, b = parse_hex(c1), parse_hex(c2)
    if not a or not b:
        return None
    l1, l2 = sorted((rel_lum(a), rel_lum(b)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def extract_palette_lines(colors_block: str) -> list[tuple[str, dict[str, str]]]:
    palettes = []
    for line in colors_block.splitlines():
        m = re.match(r"^\s*-\s*([A-Za-z]+)\s*:\s*(.+)$", line)
        if not m:
            continue
        mode = m.group(1)
        pairs = dict(re.findall(r"([a-zA-Z0-9-]+)\s+`?(#[0-9a-fA-F]{3,6})`?", m.group(2)))
        if "canvas" in pairs:
            palettes.append((mode, pairs))
    return palettes


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 check_design_md.py <DESIGN.md>", file=sys.stderr)
        return 2

    path = Path(sys.argv[1])
    if not path.exists():
        print(json.dumps({"ok": False, "errors": [f"File not found: {path}"], "warnings": []}))
        return 1

    text = path.read_text(encoding="utf-8")
    chars = len(text)
    est_tokens = (chars + 3) // 4
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Token budget check
    if chars > MAX_CHARS_ERROR:
        errors.append(f"DESIGN.md is {chars} chars (~{est_tokens} tokens); max allowed is {MAX_CHARS_ERROR} chars.")
    elif chars > MAX_CHARS_WARN:
        warnings.append(f"DESIGN.md is {chars} chars (~{est_tokens} tokens); target <= {MAX_CHARS_WARN} chars.")

    # 2. Required 9 sections
    missing = []
    for name, pat in REQUIRED_SECTIONS:
        if not re.search(pat, text, flags=re.I | re.M):
            missing.append(name)
            errors.append(f"Missing required section: {name}")

    # 3. Colors hex contrast check
    colors_match = re.search(r"^##\s+colors\b.*?(?=^##\s+|\Z)", text, flags=re.I | re.M | re.S)
    palettes_checked = 0
    if colors_match:
        palettes = extract_palette_lines(colors_match.group(0))
        if not palettes:
            warnings.append("No '- Light: canvas #...' or '- Dark: canvas #...' lines parsed in ## Colors.")
        for mode, p in palettes:
            palettes_checked += 1
            bg = p["canvas"]
            for role in ("ink", "ink-2", "muted", "accent", "link", "ok", "warn"):
                fg = p.get(role)
                if not fg:
                    continue
                ratio = contrast(fg, bg)
                if ratio is not None and ratio < 4.5:
                    errors.append(f"[{mode}] {role} ({fg}) vs canvas ({bg}) = {ratio:.2f}:1 (< 4.5:1 AA).")
    else:
        errors.append("Cannot check colors without ## Colors section.")

    report = {
        "ok": len(errors) == 0,
        "file": str(path),
        "chars": chars,
        "est_tokens": est_tokens,
        "sections_present": len(REQUIRED_SECTIONS) - len(missing),
        "palettes_checked": palettes_checked,
        "errors": errors,
        "warnings": warnings,
    }
    print(json.dumps(report, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
