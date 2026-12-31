#!/usr/bin/env python3
"""Screen every file under review/ for private filesystem paths (review/PROTOCOL.md section 3).

The mailbox (tools/review_mailbox.py) screens each message when it is delivered. This tool screens all of
review/, snapshots included. Run it before committing anything under review/.

What it screens, for each file under review/:
  - the bytes staged in git's index, which are what the next commit holds;
  - the working-copy bytes, where the file exists and differs from the index;
  - with --untracked, the working-copy bytes of each file git would add.

It uses the mailbox's own pattern. Environment variables that stand for a folder ($env:NAME\\, %NAME%\\) are
generic, not private, and are set aside first. A file on the exceptions list passes only while its bytes match
the digest recorded there. Staged bytes are checked against the list as it is staged, and working copies against
the list in the working copy, so an exception counts for a commit only when that commit holds it. Text is decoded
as UTF-8, or as UTF-16 where it has a byte-order mark or the shape of UTF-16. Other content holding NUL bytes is
binary: it is reported, and not screened.

Output names files and versions only. It never repeats the text that matched.

Adapted from SDD's tools/review_data_check.py (Skreen5hot/SemanticDataDictionary), which its reviewer accepted
in REV-2026-12-29-017, without SDD's read limits, which NSC-GEN does not have.

Usage:
  python -B tools/review_data_check.py [--untracked] [--exceptions FILE]

Exit codes: 0 clean, 1 a file failed, 2 usage error.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from review_mailbox import PRIVATE_PATH_RE  # noqa: E402

# An environment variable that stands for a folder, such as the start command's $env:LOCALAPPDATA\. Each is
# replaced by a space, not removed, so that a path written right after one keeps the boundary the pattern needs.
ENV_FOLDER_RE = re.compile(r"\$env:[A-Za-z_]+[\\/]|%[A-Za-z_]+%[\\/]", re.I)

DEFAULT_EXCEPTIONS = "tools/review_data_exceptions.json"


def decode(data: bytes) -> str | None:
    """The text of a file, or None if it is binary."""
    for bom, enc in ((b"\xef\xbb\xbf", "utf-8"), (b"\xff\xfe", "utf-16-le"), (b"\xfe\xff", "utf-16-be")):
        if data.startswith(bom):
            return data[len(bom):].decode(enc, "replace")
    if b"\0" not in data:
        return data.decode("utf-8", "replace")
    if len(data) >= 4 and len(data) % 2 == 0:
        even, odd = data[0::2], data[1::2]
        if odd.count(0) > 0.9 * len(odd) and even.count(0) < 0.1 * len(even):
            return data.decode("utf-16-le", "replace")
        if even.count(0) > 0.9 * len(even) and odd.count(0) < 0.1 * len(odd):
            return data.decode("utf-16-be", "replace")
    return None


def private_path_in(text: str) -> bool:
    return PRIVATE_PATH_RE.search(ENV_FOLDER_RE.sub(" ", text)) is not None


def _git(repo: Path, *args: str, stdin: bytes | None = None) -> bytes:
    return subprocess.run(["git", "-C", str(repo), *args], input=stdin, capture_output=True, check=True).stdout


def _split(out: bytes) -> list[str]:
    return [p for p in out.decode("utf-8").split("\0") if p]


def index_entries(repo: Path) -> dict[str, str]:
    """path -> blob id for every file staged under review/."""
    entries = {}
    for line in _split(_git(repo, "ls-files", "-s", "-z", "--", "review/")):
        meta, path = line.split("\t", 1)
        mode, blob, _stage = meta.split()
        if mode != "160000":                                    # not a submodule
            entries[path] = blob
    return entries


def untracked_files(repo: Path) -> list[str]:
    return sorted(_split(_git(repo, "ls-files", "-z", "--others", "--exclude-standard", "--", "review/")))


def read_blobs(repo: Path, blobs: list[str]) -> dict[str, bytes]:
    if not blobs:
        return {}
    out = _git(repo, "cat-file", "--batch", stdin=("\n".join(blobs) + "\n").encode())
    result, pos = {}, 0
    for blob in blobs:
        nl = out.index(b"\n", pos)
        fields = out[pos:nl].decode().split()
        if len(fields) != 3:
            raise ValueError("git cat-file: a staged blob could not be read")
        start = nl + 1
        result[blob] = out[start:start + int(fields[2])]
        pos = start + int(fields[2]) + 1
    return result


def parse_exceptions(data: bytes) -> dict[str, str]:
    doc = json.loads(data.decode("utf-8"))
    files = doc.get("files") if isinstance(doc, dict) else None
    if not isinstance(files, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in files.items()):
        raise ValueError("exceptions list: 'files' must map paths to SHA-256 digests")
    return files


def load_exceptions(path: Path) -> dict[str, str]:
    """The exceptions list in the working copy; empty if there is none."""
    return parse_exceptions(path.read_bytes()) if path.is_file() else {}


def load_staged_exceptions(repo: Path, rel: str) -> dict[str, str]:
    """The exceptions list as it is staged in git's index; empty if the index holds none."""
    entries = [line.split("\t", 1)[0].split() for line in _split(_git(repo, "ls-files", "-s", "-z", "--",
                                                                       f":(literal){rel}"))]
    if not entries:
        return {}
    merged = [blob for _mode, blob, stage in entries if stage == "0"]
    if not merged:
        raise ValueError("exceptions list: the index holds it unmerged")
    return parse_exceptions(read_blobs(repo, merged)[merged[0]])


def check(repo: Path, untracked: bool = False, staged_exceptions: dict[str, str] | None = None,
          working_exceptions: dict[str, str] | None = None) -> dict:
    """Screen review/. Staged bytes are checked against `staged_exceptions`, and working copies against
    `working_exceptions` (REV-2026-12-31-001, DS-01). Returns failures as (path, version) pairs, and counts."""
    lists = {"index": staged_exceptions or {}, "working-tree": working_exceptions or {},
             "untracked": working_exceptions or {}}
    result = {"failed": [], "screened": 0, "excepted": 0, "binary": []}

    def screen(rel: str, version: str, data: bytes):
        if lists[version].get(rel) == hashlib.sha256(data).hexdigest():
            result["excepted"] += 1
            return
        text = decode(data)
        if text is None:
            result["binary"].append((rel, version))
            return
        result["screened"] += 1
        if private_path_in(text):
            result["failed"].append((rel, version))

    staged = index_entries(repo)
    blobs = read_blobs(repo, sorted(set(staged.values())))
    for rel, blob in sorted(staged.items()):
        data = blobs[blob]
        screen(rel, "index", data)
        p = repo / rel
        if p.is_file():
            wt = p.read_bytes()
            if wt != data:
                screen(rel, "working-tree", wt)
    if untracked:
        for rel in untracked_files(repo):
            if rel not in staged and (repo / rel).is_file():
                screen(rel, "untracked", (repo / rel).read_bytes())
    return result


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--untracked", action="store_true", help="also screen files git would add")
    ap.add_argument("--exceptions", default=DEFAULT_EXCEPTIONS,
                    help=f"exceptions list (default {DEFAULT_EXCEPTIONS})")
    ap.add_argument("--repo", default=".", help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    repo = Path(a.repo).resolve()
    try:
        working = load_exceptions(repo / a.exceptions)
        staged = load_staged_exceptions(repo, Path(a.exceptions).as_posix())
        r = check(repo, a.untracked, staged, working)
    except (OSError, ValueError, subprocess.CalledProcessError) as e:
        print(f"error: {type(e).__name__}", file=sys.stderr)
        return 2
    if staged != working:
        print(f"note: {Path(a.exceptions).as_posix()} differs between the index and the working copy. Staged bytes "
              "were checked against the staged list, and working copies against the working list")
    for rel, version in r["failed"]:
        print(f"private-path  {rel}  ({version})")
    for rel, version in r["binary"]:
        print(f"binary, not screened  {rel}  ({version})")
    status = "FAIL" if r["failed"] else "ok"
    print(f"{status}: {r['screened']} version(s) screened, {r['excepted']} excepted version(s) unchanged, "
          f"{len(r['binary'])} binary, {len(r['failed'])} with a private path")
    return 1 if r["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
