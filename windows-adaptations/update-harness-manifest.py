#!/usr/bin/env python3
"""Writes HARNESS_MANIFEST.md: every build and shell file that git does not keep, with its hash.

A lost or changed file is then noticed by release_selfcheck.py; backup_local_only.py makes the copies to restore from.
python windows-adaptations/update-harness-manifest.py [--check]
"""
import hashlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "HARNESS_MANIFEST.md")
FOLDERS = [f"desktop_installer_bundle/{name}" for name in ("assets", "electron", "resources", "scripts")] + [".claude/skills/horosa-dev"]
FILES = ["CLAUDE.md", "desktop_installer_bundle/package.json"]


def rows():
    paths = list(FILES)
    for top in FOLDERS:
        for folder, folders, names in os.walk(os.path.join(ROOT, top)):
            folders[:] = [name for name in folders if name != "__pycache__"]
            paths += [os.path.relpath(os.path.join(folder, name), ROOT).replace(os.sep, "/") for name in names]
    for path in sorted(paths):
        with open(os.path.join(ROOT, path), "rb") as handle:
            data = handle.read()
        yield f"| `{path}` | {len(data)} | `{hashlib.sha256(data).hexdigest()}` |"


def main():
    text = "# Files of the desktop build that are kept outside git\n\nWritten by `update-harness-manifest.py`.\n\n| file | bytes | sha256 |\n|---|---|---|\n" + "\n".join(rows()) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    changed = sorted({line.split("`")[1] for line in set(old.splitlines()) ^ set(text.splitlines()) if line.startswith("| `")})
    if "--check" in sys.argv:
        print("; ".join(changed[:6]) or "up to date")
        return 1 if changed else 0
    with open(OUT, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)
    print(f"{len(text.splitlines()) - 6} files, {len(changed)} changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
