#!/usr/bin/env python3
"""Verify accessible SVG contract, connector geometry, overlaps, and WCAG contrast.

Standard library only. Usage:
    python3 verify_primer_svg.py <path-to-html-or-svg> [optional-css-file ...]
Exits 0 on pass (zero errors), 1 on failure.
"""
from __future__ import annotations
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def parse_hex(color: str) -> tuple[int, int, int] | None:
    c = color.strip().lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    if len(c) != 6 or not re.fullmatch(r"[0-9a-fA-F]{6}", c):
        return None
    return int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)


def rel_luminance(rgb: tuple[int, int, int]) -> float:
    def ch(v: int) -> float:
        s = v / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4
    r, g, b = rgb
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast_ratio(c1: str, c2: str) -> float | None:
    a, b = parse_hex(c1), parse_hex(c2)
    if not a or not b:
        return None
    l1, l2 = sorted((rel_luminance(a), rel_luminance(b)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def local_tag(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def rect_tuple(el: ET.Element) -> tuple[float, float, float, float, str] | None:
    try:
        x = float(el.attrib.get("x", 0))
        y = float(el.attrib.get("y", 0))
        w = float(el.attrib.get("width", 0))
        h = float(el.attrib.get("height", 0))
    except ValueError:
        return None
    if w <= 0 or h <= 0:
        return None
    label = el.attrib.get("data-label") or el.attrib.get("id") or f"rect({int(x)},{int(y)})"
    return (x, y, w, h, label)


def overlap_area(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> tuple[float, float]:
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    ox = max(0.0, min(ax + aw, bx + bw) - max(ax, bx))
    oy = max(0.0, min(ay + ah, by + bh) - max(ay, by))
    return ox, oy


def contains(outer: tuple[float, float, float, float], inner: tuple[float, float, float, float]) -> bool:
    ox, oy, ow, oh = outer
    ix, iy, iw, ih = inner
    return ix >= ox - 1 and iy >= oy - 1 and ix + iw <= ox + ow + 1 and iy + ih <= oy + oh + 1


def extract_svgs(text: str, is_svg_file: bool) -> list[str]:
    if is_svg_file:
        return [text]
    return re.findall(r"<svg\b[^>]*>.*?</svg>", text, flags=re.S | re.I)


def verify_svg_block(svg_text: str, idx: int, errors: list[str], warnings: list[str]) -> None:
    # Skip purely decorative aria-hidden SVGs
    head = svg_text.split(">", 1)[0]
    if re.search(r'aria-hidden\s*=\s*["\']true["\']', head, re.I):
        return
    # Skip template-literal JS SVG strings containing ${...}
    if "${" in svg_text:
        warnings.append(f"SVG #{idx}: contains JS template expression; inspect built output for full geometry check.")
        return

    cleaned = re.sub(r'xmlns\s*=\s*"[^"]*"', "", svg_text, count=1)
    try:
        root = ET.fromstring(cleaned)
    except ET.ParseError as exc:
        errors.append(f"SVG #{idx}: XML parse error: {exc}")
        return

    # 1. Accessible SVG contract
    if root.attrib.get("role") != "img":
        errors.append(f"SVG #{idx}: missing role=\"img\" on <svg>.")
    labelled = root.attrib.get("aria-labelledby", "").split()
    children = list(root)
    if not children or local_tag(children[0].tag) != "title":
        errors.append(f"SVG #{idx}: <title> must be the first child of <svg> before <defs>.")
    else:
        title_id = children[0].attrib.get("id", "")
        title_text = (children[0].text or "").strip()
        if not title_text:
            errors.append(f"SVG #{idx}: <title> text is empty.")
        elif len(title_text) > 60:
            warnings.append(f"SVG #{idx}: <title> is {len(title_text)} chars (target <= 60).")
        if title_id and title_id not in labelled:
            errors.append(f"SVG #{idx}: aria-labelledby does not reference <title id=\"{title_id}\">.")
    desc = next((c for c in children if local_tag(c.tag) == "desc"), None)
    if desc is None or not (desc.text or "").strip():
        errors.append(f"SVG #{idx}: missing non-empty <desc> element.")
    elif desc.attrib.get("id") and desc.attrib["id"] not in labelled:
        errors.append(f"SVG #{idx}: aria-labelledby does not reference <desc id=\"{desc.attrib['id']}\">.")

    # 2. Connector rules: flag diagonal <line> connectors unless marked axis/iso
    for el in root.iter():
        tag = local_tag(el.tag)
        if tag == "line" and el.attrib.get("data-axis") not in ("iso", "tick", "dial"):
            try:
                x1, y1 = float(el.attrib.get("x1", 0)), float(el.attrib.get("y1", 0))
                x2, y2 = float(el.attrib.get("x2", 0)), float(el.attrib.get("y2", 0))
                if abs(x1 - x2) > 1.5 and abs(y1 - y2) > 1.5:
                    errors.append(
                        f"SVG #{idx}: diagonal <line> ({x1},{y1})->({x2},{y2}); use orthogonal <path> with r=8 elbow or mark data-axis=\"iso\"."
                    )
            except ValueError:
                pass

    # 3. Node overlap & mask-before-later-node checks
    # Identify primary node boxes: <rect> with w>=60, h>=40 inside [data-node] or class containing node
    node_rects: list[tuple[int, tuple[float, float, float, float], str]] = []
    mask_rects: list[tuple[int, tuple[float, float, float, float], str]] = []

    order = 0
    for parent in root.iter():
        p_is_node = bool(parent.attrib.get("data-node")) or "node" in parent.attrib.get("class", "").split()
        for child in list(parent):
            order += 1
            if local_tag(child.tag) != "rect":
                continue
            rt = rect_tuple(child)
            if not rt:
                continue
            x, y, w, h, lbl = rt
            if child.attrib.get("data-mask") == "true" or (18 <= w <= 220 and 8 <= h <= 20 and child.attrib.get("data-role") == "label-mask"):
                mask_rects.append((order, (x, y, w, h), lbl))
            elif p_is_node and w >= 60 and h >= 40:
                node_name = parent.attrib.get("data-node") or lbl
                node_rects.append((order, (x, y, w, h), node_name))

    # Box-to-box overlap
    for i in range(len(node_rects)):
        for j in range(i + 1, len(node_rects)):
            _, ra, na = node_rects[i]
            _, rb, nb = node_rects[j]
            ox, oy = overlap_area(ra, rb)
            if ox > 0.5 and oy > 0.5:
                errors.append(f"SVG #{idx}: node '{na}' overlaps '{nb}' by {ox:.0f}x{oy:.0f}px.")

    # Label mask clipped by a node declared later in DOM
    for mo, mr, ml in mask_rects:
        for no, nr, nn in node_rects:
            if no <= mo:
                continue
            ox, oy = overlap_area(mr, nr)
            if ox > 0.5 and oy > 0.5 and not contains(nr, mr):
                errors.append(f"SVG #{idx}: label mask '{ml}' overlaps later node '{nn}' by {ox:.0f}x{oy:.0f}px (paint-order clip).")


def verify_css_contrast(css_text: str, label: str, errors: list[str], warnings: list[str]) -> None:
    # Split theme blocks so light and dark are checked independently
    blocks = re.findall(r"([^{}]+)\{([^{}]+)\}", css_text)
    for selector, body in blocks:
        if "--paper" not in body:
            continue
        tokens = dict(re.findall(r"(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,6})", body))
        bg = tokens.get("--paper")
        if not bg:
            continue
        sel = " ".join(selector.split())[:48]
        for key in ("--ink", "--ink-2", "--ink-muted", "--accent", "--link", "--ok", "--warn", "--brass"):
            fg = tokens.get(key)
            if not fg:
                continue
            ratio = contrast_ratio(fg, bg)
            if ratio is None:
                continue
            if ratio < 4.5:
                errors.append(f"CSS ({label} | {sel}): {key} ({fg}) vs --paper ({bg}) contrast is {ratio:.2f}:1 (< 4.5:1 AA).")
            elif ratio < 4.8:
                warnings.append(f"CSS ({label} | {sel}): {key} ({fg}) vs --paper ({bg}) contrast is {ratio:.2f}:1 (tight margin).")


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 verify_primer_svg.py <html-or-svg-file> [css-file ...]", file=sys.stderr)
        return 2

    errors: list[str] = []
    warnings: list[str] = []
    svg_count = 0

    for arg in sys.argv[1:]:
        path = Path(arg)
        if not path.exists():
            errors.append(f"File not found: {path}")
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        if path.suffix.lower() == ".css":
            verify_css_contrast(text, path.name, errors, warnings)
        else:
            svgs = extract_svgs(text, path.suffix.lower() == ".svg")
            for svg in svgs:
                svg_count += 1
                verify_svg_block(svg, svg_count, errors, warnings)
            styles = re.findall(r"<style\b[^>]*>(.*?)</style>", text, flags=re.S | re.I)
            for st in styles:
                verify_css_contrast(st, path.name, errors, warnings)

    report = {
        "ok": len(errors) == 0,
        "svgs_checked": svg_count,
        "errors": errors,
        "warnings": warnings,
    }
    print(json.dumps(report, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
