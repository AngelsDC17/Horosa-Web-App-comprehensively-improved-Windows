#!/usr/bin/env python3
"""The product source is the shared source of one version (named in BASE) plus the Windows changes kept here, byte for byte.

overlay.py check              exit 1 where that is not so
overlay.py save               after editing the product source: writes patches/ and files/ from it
overlay.py update <version>   moves the product source to another version, merges the Windows changes into it, then saves
"""
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SOURCE = os.path.join(REPO, "local", "workspace", "Horosa-Web-55c75c5b088252fbd718afeffa6d5bcb59254a0c")
SHARED = os.environ.get("HOROSA_SHARED_SOURCE") or os.path.join(REPO, "tmp", "mac-sync-2.6.7")
BASE = os.path.join(HERE, "BASE")
FOLDER = "Horosa-Web/"
ELSEWHERE = {"THIRD_PARTY_NOTICES.md": "THIRD_PARTY_NOTICES.md", "docs/AI_AGENT_RUNTIME.md": "../docs/AI_AGENT_RUNTIME.md", "docs/HEADLESS.md": "../docs/HEADLESS.md"}


def git(*arguments, folder=SHARED, **options):
    return subprocess.run(["git", "-c", "core.autocrlf=false", "-c", "core.quotepath=false", *arguments], cwd=folder, capture_output=True, **options)


def full(path, top=SOURCE):
    return "\\\\?\\" + os.path.normpath(os.path.join(top, path))


def read(path, top=SOURCE):
    with open(full(path, top), "rb") as handle:
        return handle.read()


def write(path, data, top=SOURCE):
    os.makedirs(os.path.dirname(full(path, top)), exist_ok=True)
    with open(full(path, top), "wb") as handle:
        handle.write(data)


def blob_id(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def shared(version):
    listing = git("ls-tree", "-r", "-z", version, check=True).stdout.decode("utf-8")
    files = {}
    for line in filter(None, listing.split("\0")):
        meta, path = line.split("\t", 1)
        target = path[len(FOLDER):] if path.startswith(FOLDER) else ELSEWHERE.get(path)
        if target and not target.endswith(".gitignore"):
            files[target] = meta.split()[2]
    return files


def blobs(ids):
    ids = list(ids)
    output = git("cat-file", "--batch", input="".join(name + "\n" for name in ids).encode(), check=True).stdout
    found, at = {}, 0
    for name in ids:
        end = output.index(b"\n", at)
        size = int(output[at:end].split()[2])
        found[name] = output[end + 1:end + 1 + size]
        at = end + size + 2
    return found


def product():
    listing = git("ls-files", "-z", "--cached", "--others", "--exclude-standard", ".", folder=SOURCE, check=True).stdout.decode("utf-8")
    paths = set(filter(None, listing.split("\0"))) | {target for target in ELSEWHERE.values() if target.startswith("../")}
    return {path: read(path) for path in paths if os.path.isfile(full(path))}


def stored(kind):
    top = os.path.join(HERE, kind)
    return {os.path.relpath(os.path.join(folder, name), top).replace(os.sep, "/") for folder, _, names in os.walk(top) for name in names}


def patched(base):
    """What the shared files become once every patch is applied."""
    targets = sorted(path[:-len(".patch")] for path in stored("patches"))
    with tempfile.TemporaryDirectory(prefix="ov") as room:
        originals = blobs({base[path] for path in targets if path in base})
        for path in targets:
            if path in base:
                write(path, originals[base[path]], room)
        result = git("apply", "--whitespace=nowarn", "-", folder=room, input=b"".join(read(f"patches/{path}.patch", HERE) for path in targets))
        if result.returncode:
            raise SystemExit("the patches do not fit the shared source:\n" + result.stderr.decode("utf-8", "replace"))
        return {path: read(path, room) for path in targets}


def check(version):
    base, ours = shared(version), product()
    expected = {path: blob_id(data) for path, data in patched(base).items()}
    expected.update({path: blob_id(read(path, os.path.join(HERE, "files"))) for path in stored("files")})
    wrong = sorted(path for path in base.keys() | ours.keys() | expected.keys() if (blob_id(ours[path]) if path in ours else None) != expected.get(path, base.get(path)))
    print(f"{len(ours)} files = shared source {version} + {len(expected)} Windows changes" if not wrong else f"{len(wrong)} files differ from shared source {version} + Windows changes: {', '.join(wrong[:12])}")
    return 1 if wrong else 0


def added(patch):
    return [line[1:].strip() for line in patch.decode("utf-8", "replace").split("\n") if line.startswith("+") and not line.startswith("+++")]


def save(version):
    base, ours = shared(version), product()
    changed = [path for path, data in ours.items() if path in base and blob_id(data) != base[path]]
    own = [path for path in ours if path not in base]
    gone = [path for path in base if path not in ours]
    if gone:
        raise SystemExit(f"missing from the product source: {', '.join(gone[:12])}")
    before = {path: added(read(path, os.path.join(HERE, "patches"))) for path in stored("patches")}
    with tempfile.TemporaryDirectory(prefix="ov") as room:
        originals = blobs({base[path] for path in changed})
        for path in changed:
            write(path, originals[base[path]], os.path.join(room, "a"))
            write(path, ours[path], os.path.join(room, "b"))
        difference = git("diff", "--no-index", "--no-prefix", "--no-color", "--histogram", "a", "b", folder=room).stdout
    for kind in ("patches", "files"):
        shutil.rmtree(full(kind, HERE), ignore_errors=True)
    for part in re.split(rb"(?m)^(?=diff --git )", difference)[1:]:
        path = re.search(rb"(?m)^\+\+\+ b/(.*?)\t?$", part).group(1).decode("utf-8")
        write(f"patches/{path}.patch", part[part.index(b"--- a/"):], HERE)
    for path in own:
        write(f"files/{path}", ours[path], HERE)
    for path, lines in sorted(before.items()):
        now = ours.get(path[:-len(".patch")], b"").decode("utf-8", "replace")
        lost = [line for line in lines if len(line) > 12 and line not in now]
        if lost:
            print(f"no longer in {path[:-len('.patch')]}: {len(lost)} lines, e.g. {lost[0][:100]}")
    print(f"saved {len(changed)} patches and {len(own)} files against {version}")
    return 0


def update(old, new):
    if check(old):
        raise SystemExit("save or undo these edits first")
    before, after = shared(old), shared(new)
    if git("merge-base", "--is-ancestor", old, new).returncode:
        print(f"note: {new} does not descend from {old}")
    moved = {path for path in after if before.get(path) != after[path]}
    content = blobs({after[path] for path in moved} | {before[path] for path in moved if path in before})
    changes = {path[:-len(".patch")] for path in stored("patches")}
    own, by_hand = stored("files"), []
    for path in sorted(moved):
        data = content[after[path]]
        if path in own:
            by_hand.append(f"{path}: the shared source now has this file too")
            continue
        if path in changes:
            with tempfile.TemporaryDirectory(prefix="ov") as room:
                for name, text in (("ours", read(path)), ("base", content[before[path]] if path in before else b""), ("theirs", data)):
                    write(name, text, room)
                merged = git("merge-file", "-p", "--diff3", "ours", "base", "theirs", folder=room)
            data = merged.stdout
            if merged.returncode:
                by_hand.append(f"{path}: {merged.returncode} conflicts")
        write(path, data)
    for path in sorted(before.keys() - after.keys()):
        if path in changes:
            by_hand.append(f"{path}: removed from the shared source, but changed here")
        elif os.path.isfile(full(path)):
            os.remove(full(path))
    with open(BASE, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(new + "\n")
    print(f"{len(moved)} files moved to {new}")
    if by_hand:
        print("to settle by hand, then run save:\n  " + "\n  ".join(by_hand))
        return 1
    return save(new)


def main(argv):
    with open(BASE, encoding="utf-8") as handle:
        version = handle.read().strip()
    if argv == ["check"]:
        return check(version)
    if argv == ["save"]:
        return save(version)
    if len(argv) == 2 and argv[0] == "update":
        return update(version, argv[1])
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
