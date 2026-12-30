#!/usr/bin/env python3
"""Organize locally downloaded DK English for Everyone audio into Books/Audio/.

Idempotent and safe on APFS: defaults to macOS copy-on-write `clonefile` so
the raw download remains untouched while consuming negligible extra disk space.

Usage:
  python3 tools/import_audio.py --src ~/Downloads/e4e_audio
  python3 tools/import_audio.py --src ~/Downloads/e4e_audio --dry-run
  python3 tools/import_audio.py --src ~/Downloads/e4e_audio --mode copy
"""
from __future__ import annotations

import argparse
import ctypes
import errno
import os
import re
import shutil
import sys
import time
from collections import defaultdict
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP_DIR))

from coach.library import AUDIO_EXTS, resolve_audio_dir, resolve_books_dir  # noqa: E402

SKIP_TOP = {
    "_pre_tts_fallbacks",
    "_tts_pack",
    "_proof_omni_accessdenied.png",
    "ADULT_FALLBACK_SOURCES.txt",
    "TTS_MERGED_SOURCES.txt",
    ".DS_Store",
}

NUMBERED_BOOKS = {
    "Level 1 Beginner Course Book": "l1",
    "Level 1 Beginner Practice Book": "l1p",
    "Level 2 Beginner Course Book": "l2",
    "Level 2 Beginner Practice Book": "l2p",
    "Level 3 Intermediate Course Book": "l3",
    "Level 3 Intermediate Practice Book": "l3p",
    "Level 4 Advanced Course Book": "l4",
    "Level 4 Advanced Practice Book": "l4p",
    "English Vocabulary Builder": "vocab",
    "English Idioms": "idioms",
    "Level 1 Business Practice Book": "biz1p",
    "Level 2 Business Course Book": "biz2",
}

FLAT_PREFIX_BOOKS = {
    "English Phrasal Verbs": ("phrasal", re.compile(r"^pv_(\d+)_", re.I)),
    "Illustrated Dictionary": ("dict", re.compile(r"^efeidic_(\d+)[._]", re.I)),
}

JUNIOR_SUBBOOKS = {
    "Beginner's Course": "jr",
    "Beginner's Practice Book": "jrp",
    "English Dictionary": "jrdict",
}

EXTRA_BOOKS = [
    "Everyday English",
    "Level 1 Business Course Book",
    "Level 2 Business Practice Book",
]

LOOSE_UNIT_RE = re.compile(
    r"^(?:vb|b2_p|b1_[cp]|b2_c|i_[cp]|a_[cp]|bus[12]_[cp]|id)_(\d+)_",
    re.I,
)

_LIBSYSTEM = None
_CLONEFILE_READY = False


def _get_clonefile():
    global _LIBSYSTEM, _CLONEFILE_READY
    if _CLONEFILE_READY:
        return _LIBSYSTEM
    _CLONEFILE_READY = True
    if sys.platform != "darwin":
        return None
    try:
        lib = ctypes.CDLL("/usr/lib/libSystem.B.dylib", use_errno=True)
        fn = lib.clonefile
        fn.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint32]
        fn.restype = ctypes.c_int
        _LIBSYSTEM = fn
    except OSError:
        _LIBSYSTEM = None
    return _LIBSYSTEM


def _is_audio(path: Path) -> bool:
    return path.name != ".DS_Store" and not path.name.startswith("._") and path.suffix.lower() in AUDIO_EXTS


def _iter_audio_files(root: Path):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and d != "__MACOSX")
        dp = Path(dirpath)
        for fn in sorted(filenames):
            if fn == ".DS_Store" or fn.startswith("._"):
                continue
            p = dp / fn
            if p.suffix.lower() in AUDIO_EXTS:
                yield p


def plan_mappings(src: Path, dest: Path) -> list[tuple[str, Path, Path]]:
    """Return list of (bucket, src_file, dst_file) tuples."""
    tasks: list[tuple[str, Path, Path]] = []

    # 1. Numbered-folder books (route loose root files into <unit_num>/)
    for folder, bid in NUMBERED_BOOKS.items():
        sdir = src / folder
        if not sdir.is_dir():
            continue
        # Process subfolders first so loose duplicates are skipped cleanly.
        subdir_files: list[tuple[str, Path, Path]] = []
        root_files: list[tuple[str, Path, Path]] = []
        for f in _iter_audio_files(sdir):
            rel = f.relative_to(sdir)
            if len(rel.parts) == 1:
                m = LOOSE_UNIT_RE.match(f.name)
                if m:
                    unit_num = str(int(m.group(1)))
                    dst = dest / bid / unit_num / f.name
                else:
                    dst = dest / bid / f.name
                root_files.append((bid, f, dst))
            else:
                subdir_files.append((bid, f, dest / bid / rel))
        tasks.extend(subdir_files)
        tasks.extend(root_files)

    # 2. Flat prefix-based books -> <dest>/<bid>/<unit_num>/<name>
    for folder, (bid, pat) in FLAT_PREFIX_BOOKS.items():
        sdir = src / folder
        if not sdir.is_dir():
            continue
        for f in _iter_audio_files(sdir):
            m = pat.match(f.name)
            if m:
                unit_num = str(int(m.group(1)))
                dst = dest / bid / unit_num / f.name
            else:
                dst = dest / bid / f.name
            tasks.append((bid, f, dst))

    # 3. Dual UK/US Junior books
    jr_root = src / "English for Everyone Junior"
    if jr_root.is_dir():
        for accent in ("UK", "US"):
            adir = jr_root / accent
            if not adir.is_dir():
                continue
            for sub_name, bid in JUNIOR_SUBBOOKS.items():
                sdir = adir / sub_name
                if not sdir.is_dir():
                    continue
                for f in _iter_audio_files(sdir):
                    rel = f.relative_to(sdir)
                    tasks.append((bid, f, dest / bid / accent / rel))

    w5_root = src / "5 Words A Day"
    if w5_root.is_dir():
        for accent in ("UK", "US"):
            adir = w5_root / accent
            if not adir.is_dir():
                continue
            for f in _iter_audio_files(adir):
                rel = f.relative_to(adir)
                tasks.append(("jr5", f, dest / "jr5" / accent / rel))

    # 4. Extra books without PDFs in Books/
    for folder in EXTRA_BOOKS:
        sdir = src / folder
        if not sdir.is_dir():
            continue
        bucket = f"_extra/{folder}"
        for f in _iter_audio_files(sdir):
            rel = f.relative_to(sdir)
            tasks.append((bucket, f, dest / "_extra" / folder / rel))

    return tasks


def transfer_file(src: Path, dst: Path, mode: str) -> str:
    """Transfer src -> dst. Returns status: 'cloned' | 'copied' | 'moved' | 'skipped'."""
    if dst.exists():
        return "skipped"
    dst.parent.mkdir(parents=True, exist_ok=True)
    if mode == "move":
        shutil.move(str(src), str(dst))
        return "moved"
    if mode == "clone":
        clonefn = _get_clonefile()
        if clonefn is not None:
            ret = clonefn(os.fsencode(src), os.fsencode(dst), 0)
            if ret == 0:
                return "cloned"
            err = ctypes.get_errno()
            if err == errno.EEXIST:
                return "skipped"
            if err == errno.EXDEV:
                raise OSError(errno.EXDEV, f"clonefile cross-device error (EXDEV): {src} -> {dst}")
        shutil.copy2(src, dst)
        return "copied"
    shutil.copy2(src, dst)
    return "copied"


def main() -> int:
    parser = argparse.ArgumentParser(description="Import DK English for Everyone audio into Books/Audio/")
    parser.add_argument("--src", type=Path, default=Path.home() / "Downloads" / "e4e_audio", help="Source audio root")
    parser.add_argument(
        "--dest",
        type=Path,
        default=resolve_audio_dir(resolve_books_dir(APP_DIR)),
        help="Destination Books/Audio directory",
    )
    parser.add_argument("--mode", choices=("clone", "copy", "move"), default="clone", help="Transfer mode")
    parser.add_argument("--dry-run", action="store_true", help="Plan and print counts without writing files")
    args = parser.parse_args()

    src = args.src.expanduser().resolve()
    dest = args.dest.expanduser().resolve()
    if not src.is_dir():
        sys.exit(f"Source directory not found: {src}")

    t0 = time.perf_counter()
    ignored_present = sorted(x.name for x in src.iterdir() if x.name in SKIP_TOP)
    tasks = plan_mappings(src, dest)
    counts: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    seen_dst: set[Path] = set()

    for bucket, sfile, dfile in tasks:
        if dfile in seen_dst or dfile.exists():
            counts[bucket]["skipped"] += 1
            continue
        seen_dst.add(dfile)
        if args.dry_run:
            counts[bucket]["planned"] += 1
        else:
            status = transfer_file(sfile, dfile, args.mode)
            counts[bucket][status] += 1

    elapsed = time.perf_counter() - t0
    action_label = "DRY-RUN" if args.dry_run else args.mode.upper()
    print(f"[{action_label}] {src} -> {dest} ({elapsed:.2f}s)")
    if ignored_present:
        print(f"Skipped helper entries: {', '.join(ignored_present)}")

    totals: dict[str, int] = defaultdict(int)
    for bucket in sorted(counts):
        c = counts[bucket]
        parts = [f"{k}={v}" for k, v in sorted(c.items())]
        for k, v in c.items():
            totals[k] += v
        print(f"  {bucket:38s} " + "  ".join(parts))

    print("TOTAL: " + "  ".join(f"{k}={v}" for k, v in sorted(totals.items())))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
