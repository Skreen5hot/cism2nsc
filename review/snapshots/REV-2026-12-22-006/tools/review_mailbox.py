#!/usr/bin/env python3
"""Validate the internal review mailbox, list derived state, and scan for new messages.

Implements review/PROTOCOL.md v0.2 sections 5 to 8 (validation, derived state) and the
Phase 2A scanner assessed in BLD-2026-12-22-004. The tool only reads the mailbox. It never
writes in review/, never commits, and never starts an agent. The scanner writes only to a
runtime folder outside the repository.

Usage:
  python tools/review_mailbox.py validate [FILE ...]   check messages (all when none given)
  python tools/review_mailbox.py status                derived threads, findings, pending work
  python tools/review_mailbox.py check DRAFT --folder F    validate a draft before delivery
  python tools/review_mailbox.py deliver DRAFT --folder F  validate, then create without overwrite
  python tools/review_mailbox.py scan [--loop] [--runtime DIR] [--interval S]

Exit codes: 0 clean, 1 problems found, 2 usage error.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import yaml

FOLDERS = {
    "builder-to-reviewer": {"BLD", "ARCH"},
    "reviewer-to-builder": {"REV", "ARCH"},
    "decisions": {"ARCH"},
}
CODES = {"BLD", "REV", "ARCH"}
TYPES = {
    "review-request", "review-findings", "revision-complete", "review-accepted",
    "clarification", "decision-required", "architect-decision", "withdrawn",
    "header-correction",
}
REQUIRED = ["id", "from", "to", "date", "type", "subject", "in_reply_to", "closes",
            "refs", "author", "requires_architect"]
NAME_RE = re.compile(r"(\d{4}-\d{2}-\d{2})-(BLD|REV|ARCH)-(\d{3})-[a-z0-9-]+\.md")
# §5 transition: the four v0.1 names, without the sender's code.
LEGACY_NAMES = {
    "builder-to-reviewer/2026-12-22-001-protocol-review-request.md",
    "builder-to-reviewer/2026-12-22-002-evidence-graph-reply-revision.md",
    "reviewer-to-builder/2026-12-22-001-evidence-graph-reply-review-001.md",
    "reviewer-to-builder/2026-12-22-002-protocol-review-findings.md",
}
YAML_BLOCK_RE = re.compile(r"^```ya?ml\n(.*?)^```", re.M | re.S)
# Data rule (§3): private filesystem paths. Names are not screened here.
PRIVATE_PATH_RE = re.compile(r"[A-Za-z]:[\\/]\w|/Users/\w|/home/\w|OneDrive[\\/]|AppData[\\/]")
FINDING_RE = re.compile(r"\b([A-Z]{2,5}-\d{2})\b")
ENDS = {"review-accepted", "withdrawn"}


@dataclass
class Message:
    rel: str                      # path relative to review/, with forward slashes
    data: bytes
    header: dict | None = None
    body: str = ""
    problems: list = field(default_factory=list)
    warnings: list = field(default_factory=list)
    parse_error: str | None = None   # set when the header does not parse
    corrected_by: str | None = None  # id of the header-correction supplying the header

    @property
    def id(self):
        return (self.header or {}).get("id")

    @property
    def sha256(self):
        return hashlib.sha256(self.data).hexdigest()


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def split(data: bytes):
    """Return (header_text, body_text), or raise ValueError."""
    text = data.decode("utf-8")
    parts = re.split(r"^---[ \t]*$", text, maxsplit=2, flags=re.M)
    if len(parts) < 3 or parts[0].strip():
        raise ValueError("no header between --- lines")
    return parts[1], parts[2]


def git_show(repo: Path, commit: str, path: str):
    try:
        out = subprocess.run(["git", "-C", str(repo), "show", f"{commit}:{path}"],
                             capture_output=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return out.stdout if out.returncode == 0 else None


def load(review: Path, file: Path, rel: str | None = None) -> Message:
    rel = rel or file.relative_to(review).as_posix()
    m = Message(rel=rel, data=file.read_bytes())
    if m.data.startswith(b"\xef\xbb\xbf"):
        m.problems.append("starts with a BOM")
    if b"\r" in m.data:
        m.problems.append("has CR line endings")
    try:
        htext, m.body = split(m.data)
        h = yaml.safe_load(htext)
        if not isinstance(h, dict):
            raise ValueError("header is not a mapping")
        m.header = h
    except (UnicodeDecodeError, ValueError, yaml.YAMLError) as e:
        m.parse_error = str(e).splitlines()[0]
    return m


def corrections(msgs):
    """§5: map (review-relative path, sha256) of a malformed message to (correction id, header)."""
    out = {}
    for c in msgs:
        h = c.header or {}
        if h.get("type") != "header-correction":
            continue
        block = YAML_BLOCK_RE.search(c.body)
        try:
            fixed = yaml.safe_load(block.group(1)) if block else None
        except yaml.YAMLError:
            fixed = None
        if not isinstance(fixed, dict):
            c.problems.append("header-correction has no parseable fenced YAML header")
            continue
        for r in h.get("refs") or []:
            if isinstance(r, dict) and str(r.get("path", "")).startswith("review/"):
                out[(r["path"][len("review/"):], str(r.get("sha256")))] = (h.get("id"), fixed)
    return out


def apply_corrections(msgs):
    fixes = corrections(msgs)
    for m in msgs:
        if m.parse_error is None:
            continue
        hit = fixes.get((m.rel, m.sha256))
        if hit:
            m.corrected_by, m.header = hit
            m.warnings.append(f"header does not parse ({m.parse_error}); header taken from {hit[0]}")
        else:
            m.problems.append(f"header does not parse: {m.parse_error}")


def check(m: Message, review: Path, repo: Path, ids: set):
    """Section 5 checks on one parsed message. Appends to m.problems."""
    h = m.header
    if h is None:
        return
    folder, name = m.rel.split("/", 1) if "/" in m.rel else ("", m.rel)
    missing = [k for k in REQUIRED if k not in h]
    if missing:
        m.problems.append("missing fields: " + ", ".join(missing))
    nm = NAME_RE.fullmatch(name)
    if nm:
        want = f"{nm[2]}-{nm[1]}-{nm[3]}"
        if h.get("id") != want:
            m.problems.append(f"id {h.get('id')!r} does not match filename ({want})")
        if str(h.get("date")) != nm[1]:
            m.problems.append("date does not match filename")
        if h.get("from") != nm[2]:
            m.problems.append("from does not match the code in the filename")
    elif m.rel not in LEGACY_NAMES:
        m.problems.append("filename does not follow YYYY-MM-DD-CODE-NNN-slug.md")
    if folder in FOLDERS and h.get("from") not in FOLDERS[folder]:
        m.problems.append(f"from {h.get('from')!r} may not write in {folder}/")
    if h.get("to") not in CODES | {"ALL"}:
        m.problems.append(f"unknown to {h.get('to')!r}")
    if h.get("type") not in TYPES:
        m.problems.append(f"unknown type {h.get('type')!r}")
    irt = h.get("in_reply_to")
    if irt is not None and irt not in ids:
        m.problems.append(f"in_reply_to {irt!r} names no message")
    for key in ("subject", "author"):
        if key in h and not isinstance(h[key], str):
            m.problems.append(f"{key} is not a string")
    refs = h.get("refs")
    if refs is None or not isinstance(refs, list):
        m.problems.append("refs is not a list")
        refs = []
    for r in refs:
        check_ref(m, r, review, repo)
    if PRIVATE_PATH_RE.search(m.data.decode("utf-8", "replace")):
        m.problems.append("data rule: contains a private filesystem path (§3)")


def check_ref(m: Message, r, review: Path, repo: Path):
    if not isinstance(r, dict) or "path" not in r or "sha256" not in r:
        m.problems.append(f"malformed ref: {r!r}")
        return
    want = str(r["sha256"])
    if not re.fullmatch(r"[0-9a-f]{64}", want):
        m.problems.append(f"ref {r['path']}: sha256 is not 64 hex")
        return
    if r.get("repo"):
        return                      # another repository: not checked offline
    commit = str(r.get("commit", ""))
    if commit == "working-tree":
        snap = r.get("snapshot")
        if snap:
            p = repo / snap
            if not p.is_file():
                m.problems.append(f"snapshot missing: {snap}")
            elif sha256_file(p) != want:
                m.problems.append(f"snapshot digest mismatch: {snap}")
        else:
            p = repo / r["path"]
            if not p.is_file() or sha256_file(p) != want:
                m.warnings.append(f"working-tree ref {r['path']} has changed and has no snapshot")
    else:
        data = git_show(repo, commit, r["path"])
        if data is None:
            m.problems.append(f"ref {r['path']} not found at {commit}")
        elif hashlib.sha256(data).hexdigest() != want:
            m.problems.append(f"ref {r['path']} at {commit}: digest mismatch")


def message_files(review: Path):
    for folder in FOLDERS:
        d = review / folder
        if d.is_dir():
            yield from sorted(p for p in d.iterdir() if p.is_file())


def load_all(review: Path, repo: Path, extra: Message | None = None):
    msgs = [load(review, f) for f in message_files(review)]
    if extra is not None:
        msgs.append(extra)
    apply_corrections(msgs)
    ids = {m.id for m in msgs if m.id}
    seen = {}
    for m in msgs:
        if m.id in seen:
            m.problems.append(f"id {m.id} is used by {seen[m.id]} too")
        elif m.id:
            seen[m.id] = m.rel
        check(m, review, repo, ids)
    return msgs


def check_draft(review: Path, repo: Path, draft: Path, folder: str) -> Message:
    """Validate a draft as if delivered to review/<folder>/<its name>, against the mailbox."""
    if folder not in FOLDERS:
        raise SystemExit(f"unknown folder {folder!r}")
    rel = f"{folder}/{draft.name}"
    m = load(review, draft, rel=rel)
    if (review / rel).exists():
        m.problems.append(f"review/{rel} already exists; take the next number (§5)")
    load_all(review, repo, extra=m)
    return m


def deliver(review: Path, repo: Path, draft: Path, folder: str) -> Message:
    """Check a draft, then create it in the folder without overwriting (§5, §8 rule 1)."""
    m = check_draft(review, repo, draft, folder)
    if m.problems:
        return m
    target = review / folder / draft.name
    fd = os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY | getattr(os, "O_BINARY", 0))
    try:
        os.write(fd, m.data)
    finally:
        os.close(fd)
    if sha256_file(target) != m.sha256:
        m.problems.append("delivered bytes differ from the draft")
    return m


# ---------- derived state (§7, §8 rule 2) ----------

def derive(msgs):
    by_id = {m.id: m for m in msgs if m.header and m.id}
    def root(mid, guard=0):
        h = by_id[mid].header
        p = h.get("in_reply_to")
        return mid if (not p or p not in by_id or guard > 100) else root(p, guard + 1)
    threads = {}
    for mid in by_id:
        threads.setdefault(root(mid), []).append(mid)
    out = []
    def depth(mid, guard=0):
        p = by_id[mid].header.get("in_reply_to")
        return 0 if (not p or p not in by_id or guard > 100) else 1 + depth(p, guard + 1)
    for rid, members in sorted(threads.items()):
        # Reply order, not id order: a reply always follows what it answers.
        members.sort(key=lambda i: (depth(i), str(by_id[i].header.get("date", "")), i))
        heads = [by_id[i].header for i in members]
        raised, closed = [], set()
        for i in members:
            h = by_id[i].header
            if h.get("type") == "review-findings":
                for f in FINDING_RE.findall(by_id[i].body):
                    if f not in raised and not f.startswith(("BLD-", "REV-")):
                        raised.append(f)
            closed |= set(h.get("closes") or [])
            for f in h.get("reopens") or []:
                closed.discard(f)
        ended = None
        for h in heads:
            if h.get("type") == "review-accepted":
                ended = "accepted"
            if h.get("type") == "architect-decision" and h.get("ends_thread") is True:
                ended = "ended by the architect"
            if h.get("type") == "withdrawn" and h.get("in_reply_to") == rid:
                ended = "root withdrawn"
        waiting_arch = [i for i in members if by_id[i].header.get("requires_architect") is True
                        and not any(by_id[j].header.get("from") == "ARCH"
                                    and by_id[j].header.get("in_reply_to") == i for j in members)]
        # A header-correction repairs a record; it does not pass the turn.
        last = ([h for h in heads if h.get("type") != "header-correction"] or heads)[-1]
        out.append({
            "root": rid, "subject": by_id[rid].header.get("subject", ""),
            "messages": members, "ended": ended,
            "turn": None if ended else last.get("to"),
            "findings_open": [f for f in raised if f not in closed],
            "findings_closed": [f for f in raised if f in closed],
            "awaiting_architect": waiting_arch,
        })
    return out


def render_status(msgs, threads) -> str:
    lines = []
    for t in threads:
        state = t["ended"] or f"open, with {t['turn']}"
        lines.append(f"{t['root']}  [{state}]  {t['subject']}")
        lines.append(f"  messages: {', '.join(t['messages'])}")
        if t["findings_open"] or t["findings_closed"]:
            lines.append(f"  findings open: {', '.join(t['findings_open']) or 'none'}"
                         f"; closed: {', '.join(t['findings_closed']) or 'none'} (ids detected in bodies)")
        if t["awaiting_architect"]:
            lines.append(f"  AWAITING THE ARCHITECT: {', '.join(t['awaiting_architect'])}")
    bad = [m for m in msgs if m.problems]
    warn = [m for m in msgs if m.warnings]
    if bad:
        lines.append(f"{len(bad)} message(s) fail validation; run: validate")
    if warn:
        lines.append(f"{len(warn)} message(s) with warnings; run: validate")
    return "\n".join(lines)


# ---------- scanner (Phase 2A) ----------

def default_runtime() -> Path:
    base = os.environ.get("LOCALAPPDATA") or os.path.join(Path.home(), ".local", "state")
    return Path(base) / "nscgen-review"


def stable_snapshot(review: Path, settle: float, sleep=time.sleep):
    """Files whose size, mtime and digest agree on two readings `settle` seconds apart."""
    def reading():
        r = {}
        for f in message_files(review):
            try:
                st = f.stat()
                r[f] = (st.st_size, st.st_mtime_ns, sha256_file(f))
            except OSError:
                pass
        return r
    first = reading()
    sleep(settle)
    second = reading()
    return {f for f in second if first.get(f) == second[f]}, set(second) - {f for f in second if first.get(f) == second[f]}


def scan_once(review: Path, repo: Path, runtime: Path, settle: float = 3.0, sleep=time.sleep,
              now=lambda: datetime.now(timezone.utc)):
    runtime.mkdir(parents=True, exist_ok=True)
    ledger_path = runtime / "ledger.json"
    try:
        ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        ledger = None
    stable, unsettled = stable_snapshot(review, settle, sleep)
    msgs = [m for m in load_all(review, repo) if (review / m.rel) in stable]
    stamp = now().isoformat(timespec="seconds")
    notes = []
    first_run = ledger is None
    ledger = ledger or {}
    for m in msgs:
        key = m.id or ("file:" + m.rel)
        prev = ledger.get(key)
        if prev is None:
            ledger[key] = {"sha256": m.sha256, "rel": m.rel}
            if not first_run:
                kind = "INVALID" if m.problems else "NEW"
                h = m.header or {}
                notes.append(f"{stamp} {kind} {key} from {h.get('from')} to {h.get('to')}: "
                             f"{h.get('subject', '')}" + (f" ({'; '.join(m.problems)})" if m.problems else ""))
        elif prev["sha256"] != m.sha256:
            notes.append(f"{stamp} BREACH {key}: bytes changed after delivery ({m.rel}). "
                         "Nothing should proceed on this thread; the architect is to be told.")
            prev["breach"] = True
    for f in sorted(unsettled):
        notes.append(f"{stamp} UNSETTLED {f.relative_to(review).as_posix()}: still changing; rescanning later")
    threads = derive(msgs)
    status = render_status(msgs, threads)
    if first_run:
        notes.append(f"{stamp} START ledger seeded with {len(msgs)} message(s); nothing replayed. Pending work:\n{status}")
    with open(runtime / "notifications.log", "a", encoding="utf-8", newline="\n") as fh:
        for n in notes:
            fh.write(n + "\n")
    tmp = runtime / "ledger.json.tmp"
    tmp.write_text(json.dumps(ledger, indent=1, sort_keys=True), encoding="utf-8", newline="\n")
    os.replace(tmp, ledger_path)
    (runtime / "status.txt").write_text(f"as of {stamp}\n{status}\n", encoding="utf-8", newline="\n")
    return notes


def heartbeat(runtime: Path, pending: int):
    hb = {"agent": "scanner", "state": "running",
          "lastHeartbeat": datetime.now(timezone.utc).isoformat(timespec="seconds"),
          "pid": os.getpid(), "pendingThreads": pending}
    (runtime / "heartbeat.json").write_text(json.dumps(hb), encoding="utf-8", newline="\n")


def acquire_lock(runtime: Path, stale_after: float):
    runtime.mkdir(parents=True, exist_ok=True)
    lock = runtime / "scanner.lock"
    try:
        if lock.exists() and time.time() - lock.stat().st_mtime > stale_after:
            lock.unlink()
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, str(os.getpid()).encode())
        os.close(fd)
        return lock
    except FileExistsError:
        return None


# ---------- command line ----------

def find_repo(start: Path) -> Path:
    for p in [start, *start.parents]:
        if (p / "review" / "PROTOCOL.md").is_file():
            return p
    raise SystemExit("review/PROTOCOL.md not found above the current directory")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", type=Path, help="repository root (default: found from cwd)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("validate")
    v.add_argument("files", nargs="*", type=Path)
    sub.add_parser("status")
    for name in ("check", "deliver"):
        d = sub.add_parser(name)
        d.add_argument("draft", type=Path)
        d.add_argument("--folder", required=True, choices=sorted(FOLDERS))
    s = sub.add_parser("scan")
    s.add_argument("--loop", action="store_true", help="scan until interrupted")
    s.add_argument("--runtime", type=Path, default=None)
    s.add_argument("--interval", type=float, default=60.0)
    s.add_argument("--settle", type=float, default=3.0)
    a = ap.parse_args(argv)
    repo = (a.repo or find_repo(Path.cwd())).resolve()
    review = repo / "review"

    if a.cmd == "validate":
        msgs = load_all(review, repo)
        if a.files:
            wanted = {f.resolve() for f in a.files}
            msgs = [m for m in msgs if (review / m.rel).resolve() in wanted]
            if len(msgs) != len(wanted):
                print("some files are not messages in review/", file=sys.stderr)
                return 2
        failed = 0
        for m in msgs:
            tag = "FAIL" if m.problems else ("warn" if m.warnings else "ok")
            print(f"{tag:4}  {m.rel}")
            for p in m.problems:
                print(f"        problem: {p}")
            for w in m.warnings:
                print(f"        warning: {w}")
            failed += bool(m.problems)
        return 1 if failed else 0

    if a.cmd in ("check", "deliver"):
        m = (deliver if a.cmd == "deliver" else check_draft)(review, repo, a.draft, a.folder)
        for p in m.problems:
            print(f"problem: {p}")
        for w in m.warnings:
            print(f"warning: {w}")
        if m.problems:
            print("not delivered" if a.cmd == "deliver" else "draft fails validation")
            return 1
        print(f"{'delivered' if a.cmd == 'deliver' else 'ok'}: review/{a.folder}/{a.draft.name}  sha256 {m.sha256}")
        return 0

    if a.cmd == "status":
        msgs = load_all(review, repo)
        print(render_status(msgs, derive([m for m in msgs if m.header])))
        return 0

    runtime = (a.runtime or default_runtime()).resolve()
    if runtime == repo or repo in runtime.parents:
        print("the runtime folder must be outside the repository", file=sys.stderr)
        return 2
    lock = acquire_lock(runtime, stale_after=max(3 * a.interval, 300))
    if lock is None:
        print(f"another scanner holds {runtime / 'scanner.lock'}", file=sys.stderr)
        return 1
    try:
        while True:
            for n in scan_once(review, repo, runtime, settle=a.settle):
                print(n, flush=True)
            if not a.loop:
                return 0
            pending = sum(1 for t in derive([m for m in load_all(review, repo) if m.header])
                          if not t["ended"])
            heartbeat(runtime, pending)
            os.utime(lock)
            slept = 0.0
            while slept < a.interval:
                time.sleep(min(30.0, a.interval - slept))
                slept += 30.0
                heartbeat(runtime, pending)
                os.utime(lock)
    except KeyboardInterrupt:
        return 0
    finally:
        try:
            lock.unlink()
        except OSError:
            pass


if __name__ == "__main__":
    sys.exit(main())
