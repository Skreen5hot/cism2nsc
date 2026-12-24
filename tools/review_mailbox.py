#!/usr/bin/env python3
"""Validate the internal review mailbox, derive its state, deliver messages and scan for new ones.

Implements review/PROTOCOL.md v0.3 sections 3 to 8 and the Phase 2A scanner assessed in
BLD-2026-12-22-004. Only `deliver` writes in review/: it stages a validated message beside its
destination and publishes it without overwriting. The scanner writes only to a runtime folder
outside the repository. The tool never commits and never starts an agent.

Usage:
  python tools/review_mailbox.py validate                  check every message
  python tools/review_mailbox.py status                    derived threads, findings, pending work
  python tools/review_mailbox.py check DRAFT --folder F    validate a draft before delivery
  python tools/review_mailbox.py deliver DRAFT --folder F  validate, then publish without overwrite
      check and deliver take --assigned ID:SHA256 --trigger-runtime DIR: refuse unless the draft
      answers that message and it is still the one its thread waits on, unchanged, and still eligible
      under the trigger's hold list and digest history (used by unattended reviewer runs)
  python tools/review_mailbox.py scan [--loop] [--runtime DIR] [--interval S] [--reseed]

Output never repeats text taken from a message that fails validation. Problems are reported as
reason codes against a safe reference: a well-formed id, or the folder and a digest prefix.

Exit codes: 0 clean, 1 problems found, 2 usage error.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

import yaml

# ---------- protocol tables (v0.3) ----------

FOLDERS = ("builder-to-reviewer", "reviewer-to-builder", "decisions")
# §4: who may write in each folder, and to whom.
FOLDER_SENDERS = {
    "builder-to-reviewer": {"BLD": {"REV", "ARCH", "ALL"}, "ARCH": {"REV"}},
    "reviewer-to-builder": {"REV": {"BLD", "ARCH", "ALL"}, "ARCH": {"BLD"}},
    "decisions": {"ARCH": {"BLD", "REV", "ALL"}},
}
# §5: which sender may use each type.
TYPE_SENDERS = {
    "review-request": {"BLD", "REV", "ARCH"},
    "review-findings": {"REV", "ARCH"},
    "revision-complete": {"BLD"},
    "review-accepted": {"REV"},
    "clarification": {"BLD", "REV", "ARCH"},
    "decision-required": {"BLD", "REV"},
    "architect-decision": {"ARCH"},
    "withdrawn": {"BLD", "REV", "ARCH"},
    "header-correction": {"BLD", "REV", "ARCH"},
}
# §7: who may close findings, and in which types.
CLOSERS = {"REV": {"review-findings", "review-accepted"},
           "ARCH": {"review-findings", "architect-decision"}}
EMPTY_REFS_OK = {"clarification", "decision-required", "architect-decision", "withdrawn"}
# Types that change a thread's state, refused once the thread has ended.
TRANSITIONS = {"review-findings", "revision-complete", "review-accepted",
               "decision-required", "architect-decision"}
REQUIRED = ("id", "from", "to", "date", "type", "subject", "in_reply_to", "closes",
            "refs", "author", "requires_architect")

ID_RE = re.compile(r"(BLD|REV|ARCH)-(\d{4}-\d{2}-\d{2})-(\d{3})")
NAME_RE = re.compile(r"(\d{4}-\d{2}-\d{2})-(BLD|REV|ARCH)-(\d{3})-[a-z0-9-]+\.md")
FINDING_ID_RE = re.compile(r"[A-Z]{2,5}-\d{2}")
HEX64 = re.compile(r"[0-9a-f]{64}")
HEX40 = re.compile(r"[0-9a-f]{40}")
REPO_RE = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
# §5 transition: the four names written under v0.1. They predate §6 snapshots and quoting.
LEGACY_NAMES = {
    "builder-to-reviewer/2026-12-22-001-protocol-review-request.md",
    "builder-to-reviewer/2026-12-22-002-evidence-graph-reply-revision.md",
    "reviewer-to-builder/2026-12-22-001-evidence-graph-reply-review-001.md",
    "reviewer-to-builder/2026-12-22-002-protocol-review-findings.md",
}
YAML_BLOCK_RE = re.compile(r"^```ya?ml\n(.*?)^```", re.M | re.S)
# §3 screen for private filesystem paths. It supplements, never replaces, the sender's own review.
# Separators may be escaped (C:\\Users in YAML or JSON), so runs of them are matched.
# A drive letter must stand alone, so a URL scheme such as "https://" is not one.
PRIVATE_PATH_RE = re.compile(r"(?<![A-Za-z])[A-Za-z]:[\\/]+\w|[\\/]+Users[\\/]+\w|[\\/]+home[\\/]+\w|OneDrive[\\/]|AppData[\\/]",
                             re.I)


# ---------- records ----------

@dataclass
class Record:
    folder: str
    name: str
    data: bytes
    header: dict | None = None
    raw_header: str = ""
    body: str = ""
    parse_error: bool = False
    corrected_by: str | None = None
    corrector: object = None         # the header-correction Record supplying the header
    problems: list = field(default_factory=list)   # reason codes; never contain file text
    warnings: list = field(default_factory=list)   # likewise

    @property
    def rel(self):
        return f"{self.folder}/{self.name}"

    @property
    def sha256(self):
        return hashlib.sha256(self.data).hexdigest()

    @property
    def legacy(self):
        return self.rel in LEGACY_NAMES

    @property
    def id(self):
        v = (self.header or {}).get("id")
        return v if isinstance(v, str) and ID_RE.fullmatch(v) else None

    @property
    def safe_ref(self):
        """An identifier safe to print: a well-formed id, or folder and digest prefix."""
        if self.id and "data-rule" not in self.problems:
            return self.id
        return f"{self.folder}/sha256:{self.sha256[:12]}"

    def h(self, key, default=None):
        return (self.header or {}).get(key, default)

    def fail(self, code):
        if code not in self.problems:
            self.problems.append(code)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def as_date(v):
    if isinstance(v, dt.date) and not isinstance(v, dt.datetime):
        return v.isoformat()
    if isinstance(v, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
        return v
    return None


def parse(folder: str, name: str, data: bytes) -> Record:
    r = Record(folder=folder, name=name, data=data)
    if data.startswith(b"\xef\xbb\xbf"):
        r.fail("bom")
    if b"\r" in data:
        r.fail("cr-line-endings")
    try:
        text = data.decode("utf-8")
        parts = re.split(r"^---[ \t]*$", text, maxsplit=2, flags=re.M)
        if len(parts) < 3 or parts[0].strip():
            raise ValueError
        r.raw_header, r.body = parts[1], parts[2]
        h = yaml.safe_load(r.raw_header)
        if not isinstance(h, dict):
            raise ValueError
        r.header = h
    except (UnicodeDecodeError, ValueError, yaml.YAMLError):
        r.parse_error = True
    return r


def type_problems(h: dict, legacy: bool) -> list:
    """§5 value types, checked before any value is used (MB-05)."""
    p = []
    missing = [k for k in REQUIRED if k not in h]
    if missing:
        p.append("missing-fields")
    if not (isinstance(h.get("id"), str) and ID_RE.fullmatch(h["id"])):
        p.append("bad-id")
    # A value is checked to be a string before any membership test, because a YAML list or mapping
    # is unhashable and would raise in a dictionary or set lookup (MB-05).
    def one_of(v, choices):
        return isinstance(v, str) and v in choices
    if not one_of(h.get("from"), ("BLD", "REV", "ARCH")):
        p.append("bad-from")
    if not one_of(h.get("to"), ("BLD", "REV", "ARCH", "ALL")):
        p.append("bad-to")
    if as_date(h.get("date")) is None:
        p.append("bad-date")
    if not one_of(h.get("type"), TYPE_SENDERS):
        p.append("bad-type")
    for k in ("subject", "author"):
        if k in h and not (isinstance(h[k], str) and h[k].strip()):
            p.append(f"bad-{k}")
    irt = h.get("in_reply_to")
    if irt is not None and not (isinstance(irt, str) and ID_RE.fullmatch(irt)):
        p.append("bad-in_reply_to")
    for k in ("closes", "reopens"):
        v = h.get(k, [])
        if not (isinstance(v, list) and all(isinstance(x, str) and FINDING_ID_RE.fullmatch(x) for x in v)):
            p.append(f"bad-{k}")
    if not isinstance(h.get("requires_architect"), bool):
        p.append("bad-requires_architect")
    if "ends_thread" in h and not isinstance(h["ends_thread"], bool):
        p.append("bad-ends_thread")
    if not isinstance(h.get("refs"), list):
        p.append("bad-refs")
    return p


def quoting_problems(raw: str) -> list:
    """§5: free text is always quoted (new messages only)."""
    p = []
    for key in ("subject", "author"):
        m = re.search(rf"^{key}:[ \t]*(\S)", raw, re.M)
        if m and m.group(1) != '"':
            p.append(f"unquoted-{key}")
    return p


# ---------- references (§5, §6) ----------

def clean_path(p) -> bool:
    return (isinstance(p, str) and p and not p.startswith(("/", "\\")) and "\\" not in p
            and not re.match(r"[A-Za-z]:", p) and ".." not in p.split("/"))


def git_show(repo: Path, commit: str, path: str):
    try:
        out = subprocess.run(["git", "-C", str(repo), "show", f"{commit}:{path}"],
                             capture_output=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return out.stdout if out.returncode == 0 else None


def check_refs(r: Record, repo: Path, ids: set, at_delivery: bool):
    refs = r.h("refs")
    if not isinstance(refs, list):
        return
    if not refs and r.h("type") not in EMPTY_REFS_OK:
        r.fail("refs-required")
    for i, ref in enumerate(refs, 1):
        if not (isinstance(ref, dict) and clean_path(ref.get("path"))
                and isinstance(ref.get("sha256"), str) and HEX64.fullmatch(ref["sha256"])
                and isinstance(ref.get("commit"), str)):
            r.fail(f"ref{i}-malformed")
            continue
        commit, want, path = ref["commit"], ref["sha256"], ref["path"]
        role = ref.get("role")
        if role is not None and role not in ("base", "revised"):
            r.fail(f"ref{i}-bad-role")
        if "repo" in ref:
            if not (isinstance(ref["repo"], str) and REPO_RE.fullmatch(ref["repo"])) or not HEX40.fullmatch(commit):
                r.fail(f"ref{i}-external-malformed")      # §6: another repository needs a full commit hash
            else:
                r.warnings.append(f"ref{i}-external-not-verified-offline")
            continue
        if commit == "working-tree":
            snap = ref.get("snapshot")
            if snap is None:
                if not r.legacy:
                    r.fail(f"ref{i}-snapshot-required")
                elif not (repo / path).is_file() or sha256_file(repo / path) != want:
                    r.warnings.append(f"ref{i}-legacy-changed-no-snapshot")
                continue
            m = re.fullmatch(r"review/snapshots/([^/]+)/(.+)", snap) if isinstance(snap, str) else None
            own = r.id
            if not m or m.group(2) != path or not (
                    m.group(1) == own or (role == "base" and m.group(1) in ids)):
                r.fail(f"ref{i}-snapshot-location")
                continue
            sp = repo / snap
            if not sp.is_file():
                r.fail(f"ref{i}-snapshot-missing")
            elif sha256_file(sp) != want:
                r.fail(f"ref{i}-snapshot-digest")
            if at_delivery and role != "base":
                lp = repo / path
                if not lp.is_file() or sha256_file(lp) != want:
                    r.fail(f"ref{i}-source-differs-from-snapshot")
        elif HEX40.fullmatch(commit):
            data = git_show(repo, commit, path)
            if data is None:
                r.fail(f"ref{i}-not-at-commit")
            elif hashlib.sha256(data).hexdigest() != want:
                r.fail(f"ref{i}-commit-digest")
        else:
            r.fail(f"ref{i}-bad-commit")


# ---------- findings (§7, MB-08) ----------

DECL_HEADING = re.compile(rf"^#{{2,6}}[ \t]+\**({FINDING_ID_RE.pattern})\**[ \t]*\((required|advisory)\)", re.M)
DECL_BULLET = re.compile(rf"^[ \t]*[-*][ \t]+\**({FINDING_ID_RE.pattern})\**[ \t]*\((required|advisory)\)", re.M)
DECL_BOLD = re.compile(rf"^\*\*({FINDING_ID_RE.pattern})[ \t]*[—–-][ \t]+[^*\n]+\*\*[ \t]*$", re.M)
# The heading and bullet shapes with any token in the id's place, so that an id the mailbox cannot read
# (such as `R9-01`) is noticed instead of passing silently (REV-2026-12-24-016).
DECL_SHAPE = re.compile(r"^(?:#{2,6}|[ \t]*[-*])[ \t]+\**([^\s*()]+?)\**[ \t]*\((required|advisory)\)", re.M)
SECTION = re.compile(r"^#{1,6}[ \t]+(.*)$", re.M)


def declared_findings(body: str):
    """Return ({id: severity}, ambiguous) from the declaration styles in use.

    Declarations: a heading or bullet "XX-01 (required|advisory)", or a bold line "**XX-01 — title**"
    whose severity comes from its section heading. Other mentions (such as a requirement number in
    prose) are not findings. `ambiguous` is true when a declaration has no stated severity, when
    ids appear but none is declared, or when a heading or bullet declares a severity for a token that
    is not a finding id, so that a person checks the extraction.
    """
    found = {}
    for m in list(DECL_HEADING.finditer(body)) + list(DECL_BULLET.finditer(body)):
        found.setdefault(m.group(1), m.group(2))
    ambiguous = any(not FINDING_ID_RE.fullmatch(m.group(1)) for m in DECL_SHAPE.finditer(body))
    for m in DECL_BOLD.finditer(body):
        if m.group(1) in found:
            continue
        sections = [s.group(1).lower() for s in SECTION.finditer(body, 0, m.start())]
        sev = None
        if sections:
            last = sections[-1]
            sev = "required" if "required" in last else "advisory" if "advisory" in last else None
        if sev is None:
            ambiguous = True
            sev = "unspecified"
        found[m.group(1)] = sev
    if not found and FINDING_ID_RE.search(body):
        ambiguous = True
    return found, ambiguous


# ---------- loading and validation ----------

def message_files(review: Path):
    for folder in FOLDERS:
        d = review / folder
        if d.is_dir():
            yield from sorted(p for p in d.iterdir() if p.is_file() and not p.name.startswith("."))


def staging_leftovers(review: Path):
    return [p for f in FOLDERS if (review / f).is_dir()
            for p in (review / f).iterdir() if p.name.startswith(".") and ".staging-" in p.name]


def static_checks(r: Record, repo: Path, ids: set, at_delivery: bool):
    """Everything that can be judged from one record and the set of ids."""
    if r.header is None:
        return
    tp = type_problems(r.header, r.legacy or bool(r.corrected_by))
    for c in tp:
        r.fail(c)
    if tp:
        return
    h = r.header
    nm = NAME_RE.fullmatch(r.name)
    if nm:
        if h["id"] != f"{nm[2]}-{nm[1]}-{nm[3]}":
            r.fail("id-not-filename")
        if as_date(h["date"]) != nm[1]:
            r.fail("date-not-filename")
        if h["from"] != nm[2]:
            r.fail("from-not-filename")
    elif not r.legacy:
        r.fail("bad-filename")
    if ID_RE.fullmatch(h["id"]).group(2) != as_date(h["date"]):
        r.fail("id-date-not-date")
    allowed = FOLDER_SENDERS.get(r.folder, {})
    if h["from"] not in allowed:
        r.fail("sender-not-allowed-in-folder")
    elif h["to"] not in allowed[h["from"]]:
        r.fail("recipient-not-allowed-from-folder")
    if h["from"] not in TYPE_SENDERS[h["type"]]:
        r.fail("sender-may-not-use-type")
    if h["type"] == "decision-required" and not (h["to"] == "ARCH" and h["requires_architect"] is True):
        r.fail("decision-required-not-routed-to-architect")
    if h["type"] in ("withdrawn", "header-correction") and h["in_reply_to"] is None:
        r.fail("must-reply")
    if h.get("ends_thread") is True and not (h["from"] == "ARCH" and h["type"] == "architect-decision"):
        r.fail("ends_thread-not-allowed")
    if (h["closes"] or h.get("reopens")) and h["type"] not in CLOSERS.get(h["from"], set()):
        r.fail("may-not-close-or-reopen")
    if not r.legacy and not r.corrected_by:
        for c in quoting_problems(r.raw_header):
            r.fail(c)
    if h["in_reply_to"] == h["id"]:
        r.fail("replies-to-itself")
    check_refs(r, repo, ids, at_delivery)


def screen(r: Record):
    if PRIVATE_PATH_RE.search(r.data.decode("utf-8", "replace")):
        r.fail("data-rule")


def apply_corrections(records):
    """§5: a valid header-correction supplies the header of the exact bytes it names."""
    by_rel = {r.rel: r for r in records}
    for c in records:
        if c.header is None or c.h("type") != "header-correction" or c.problems:
            continue
        block = YAML_BLOCK_RE.search(c.body)
        try:
            fixed = yaml.safe_load(block.group(1)) if block else None
        except yaml.YAMLError:
            fixed = None
        refs = c.h("refs")
        if not isinstance(fixed, dict) or not isinstance(refs, list) or len(refs) != 1 \
                or not isinstance(refs[0], dict):
            c.fail("correction-malformed")
            continue
        path, sha = refs[0].get("path"), refs[0].get("sha256")
        target = by_rel.get(path[len("review/"):]) if isinstance(path, str) and path.startswith("review/") else None
        if target is None or not target.parse_error or target.sha256 != sha \
                or fixed.get("id") != c.h("in_reply_to") or type_problems(fixed, True) \
                or target.corrected_by:
            c.fail("correction-does-not-apply")
            continue
        target.header, target.corrected_by, target.corrector = fixed, c.id, c
        target.warnings.append("header-from-correction")


def parent_of(r: Record):
    """The parent id, only when it is a well-formed string. Every graph walk uses this (MB-05)."""
    v = r.h("in_reply_to") if r.header else None
    return v if isinstance(v, str) and ID_RE.fullmatch(v) else None


def load_all(review: Path, repo: Path, files=None, extra: Record | None = None, at_delivery=False,
             breached_rels=frozenset()):
    """Parse and validate to a fixed point. On return, `problems` is final for every record."""
    # `files` holds paths, or (folder, name, bytes) already captured by a scan (MB-02).
    files = list(message_files(review)) if files is None else files
    records = [parse(*f) if isinstance(f, tuple) else parse(f.parent.name, f.name, f.read_bytes())
               for f in files]
    if extra is not None:
        records.append(extra)
    # Breaches first (MB-02): a file whose bytes changed after delivery takes part in nothing,
    # neither as a correction, nor as a corrected record, nor as a withdrawal.
    for r in records:
        if r.rel in breached_rels:
            r.fail("breach")
        screen(r)
    # Duplicate ids before corrections (MB-02): a correction that shares its id is rejected and
    # supplies no header. Duplicates created by a correction are caught again below.
    raw = {}
    for r in records:
        if r.id:
            raw.setdefault(r.id, []).append(r)
    for group in raw.values():
        if len(group) > 1:
            for r in group:
                r.fail("duplicate-id")
    ids_pre = {r.id for r in records if r.id}
    # Header-corrections are checked on their own first; only a clean one may supply a header.
    prechecked = set()
    for c in records:
        if c.header is not None and c.h("type") == "header-correction" and not c.problems:
            static_checks(c, repo, ids_pre, at_delivery=at_delivery and c is extra)
            prechecked.add(id(c))
    apply_corrections(records)
    for r in records:
        if r.header is None:
            r.fail("header-does-not-parse")
    # Duplicate ids make every holder invalid.
    seen = {}
    for r in records:
        if r.id:
            seen.setdefault(r.id, []).append(r)
    for group in seen.values():
        if len(group) > 1:
            for r in group:
                r.fail("duplicate-id")
    ids = set(seen)
    for r in records:
        if r.header is not None and id(r) not in prechecked:
            static_checks(r, repo, ids, at_delivery=at_delivery and r is extra)
    find_cycles(records)
    # Fixed point (MB-02): an invalid parent invalidates its replies, and a thread walk may refuse a
    # transition, which in turn invalidates its replies. Problems are only ever added, so this ends.
    while True:
        before = sum(len(r.problems) for r in records)
        revert_failed_corrections(records)
        resolve_parents(records)
        for rid, members in thread_members(records).items():
            walk_thread(rid, members)
        if sum(len(r.problems) for r in records) == before:
            return records


def revert_failed_corrections(records):
    """A header supplied by a correction that is no longer valid is withdrawn: the record returns to
    unparsed and leaves active state (MB-02)."""
    for r in records:
        c = r.corrector
        if c is not None and c.problems:
            r.header, r.corrected_by, r.corrector = None, None, None
            r.warnings = [w for w in r.warnings if w != "header-from-correction"]
            r.fail("header-does-not-parse")
            r.fail("correction-invalid")


def index(records):
    return {r.id: r for r in records if r.id and "duplicate-id" not in r.problems}


def find_cycles(records):
    by_id = index(records)
    for r in records:
        if not r.id or not parent_of(r):
            continue
        seen, cur = {r.id}, r
        while parent_of(cur):
            nxt = by_id.get(parent_of(cur))
            if nxt is None:
                break
            if nxt.id in seen:
                r.fail("reply-cycle")
                break
            seen.add(nxt.id)
            cur = nxt


def resolve_parents(records):
    """A reply needs a parent that exists and is valid."""
    by_id = index(records)
    changed = True
    while changed:
        changed = False
        for r in records:
            p = parent_of(r)
            if p is None:
                continue
            parent = by_id.get(p)
            code = "parent-missing" if parent is None else "parent-invalid" if parent.problems else None
            if code and code not in r.problems:
                r.fail(code)
                changed = True


def chain_root(r: Record, by_id):
    seen, cur = set(), r
    while parent_of(cur) in by_id and cur.id not in seen:
        seen.add(cur.id)
        cur = by_id[parent_of(cur)]
    return cur


def thread_members(records):
    """Valid records grouped by root, in reply order: a reply always follows what it answers."""
    valid = {i: r for i, r in index(records).items() if not r.problems}

    def depth(r):
        d, seen, cur = 0, set(), r
        while parent_of(cur) in valid and cur.id not in seen:
            seen.add(cur.id)
            cur = valid[parent_of(cur)]
            d += 1
        return d

    threads = {}
    for r in valid.values():
        threads.setdefault(chain_root(r, valid).id, []).append(r)
    return {rid: sorted(ms, key=lambda r: (depth(r), as_date(r.h("date")), r.id))
            for rid, ms in sorted(threads.items())}


# ---------- derived state (§7, §8 rule 2) ----------

def walk_thread(rid, members):
    """Apply §7 to one thread in reply order. Refuses invalid transitions by recording a problem on
    the message; a refused message has no effect. Returns the thread's state."""
    by_id = {m.id: m for m in members}
    withdrawn = set()
    for m in members:
        if m.problems or m.h("type") != "withdrawn":
            continue
        t = by_id.get(parent_of(m))
        if t is None or t.problems or t.h("from") != m.h("from") or t.h("type") == "withdrawn":
            m.fail("withdrawal-not-by-original-sender")
        else:
            withdrawn.add(t.id)
    declared, closed, ambiguous = {}, set(), []
    ended = None
    for m in members:
        if m.problems or m.id in withdrawn:            # no effect (MB-02, MB-06)
            continue
        t = m.h("type")
        closes, reopens = m.h("closes") or [], m.h("reopens") or []
        if ended and t in TRANSITIONS:
            m.fail("after-thread-ended")
        if set(closes) & set(reopens):
            m.fail("closes-and-reopens-same-finding")
        if any(f not in declared or f in closed for f in closes):
            m.fail("closes-undeclared-or-closed-finding")
        if any(f not in closed for f in reopens):
            m.fail("reopens-finding-not-closed")
        new_decl = {}
        if t == "review-findings":
            new_decl, amb = declared_findings(m.body)
            if amb:
                ambiguous.append(m.id)
            if any(f in closed and f not in reopens for f in new_decl):
                m.fail("raises-closed-finding-without-reopens")
        # The state this message would leave, judged before it takes effect (MB-01).
        after = (closed | set(closes)) - set(reopens)
        if t == "review-accepted" and any(f not in after for f in declared):
            m.fail("premature-acceptance")
        if m.problems:
            continue
        for f, sev in new_decl.items():
            declared.setdefault(f, sev)
        closed = after
        if t == "review-accepted":
            ended = "accepted"
        if t == "architect-decision" and m.h("ends_thread") is True:
            ended = "ended by the architect"
    void = set()
    if rid in withdrawn:                               # §7: the thread ends and open findings are void
        ended = "root withdrawn"
        void = {f for f in declared if f not in closed}
    live = [m for m in members if not m.problems and m.id not in withdrawn]
    turn_from = [m for m in live if m.h("type") not in ("header-correction", "withdrawn")]
    awaiting = [m.id for m in live if m.h("requires_architect") is True
                and not any(a.h("from") == "ARCH" and parent_of(a) == m.id for a in live)]
    return {
        "root": rid,
        "subject": by_id[rid].h("subject", "") if rid in by_id else "",
        "messages": [m.id for m in members],
        "withdrawn": sorted(withdrawn),
        "ended": ended,
        "turn": None if ended or not turn_from else turn_from[-1].h("to"),
        "latest": turn_from[-1].id if turn_from else None,   # the message the turn is waiting on
        "findings_open": [f"{f} ({declared[f]})" for f in declared if f not in closed and f not in void],
        "findings_closed": [f for f in declared if f in closed],
        "findings_void": sorted(void),
        "ambiguous": ambiguous,
        "awaiting_architect": awaiting,
    }


def derive(records):
    """Threads from records already validated to a fixed point by load_all. Invalid records do not
    take part; each is listed against the thread it would belong to, or on its own."""
    by_id = index(records)
    members = thread_members(records)
    blocked, orphans = {}, []
    for r in records:
        if not r.problems:
            continue
        root = chain_root(r, by_id) if r.id in by_id else None
        if root is not None and root.id != r.id and root.id in members:
            blocked.setdefault(root.id, []).append(r.safe_ref)
        else:
            orphans.append(r)
    out = []
    for rid, ms in members.items():
        state = walk_thread(rid, ms)
        state["blocked_by"] = sorted(set(blocked.get(rid, [])))
        out.append(state)
    return out, orphans


def render_status(records, threads, orphans) -> str:
    """Safe by construction: only validated ids, codes and subjects of valid records."""
    lines = []
    for t in threads:
        state = t["ended"] or (f"open, with {t['turn']}" if t["turn"] else "open")
        if t["blocked_by"]:
            state += "; BLOCKED"
        lines.append(f"{t['root']}  [{state}]  {t['subject']}")
        lines.append(f"  messages: {', '.join(t['messages'])}")
        if t["withdrawn"]:
            lines.append(f"  withdrawn: {', '.join(t['withdrawn'])}")
        if t["findings_open"] or t["findings_closed"] or t["findings_void"]:
            lines.append(f"  findings open: {', '.join(t['findings_open']) or 'none'}; "
                         f"closed: {', '.join(t['findings_closed']) or 'none'}"
                         + (f"; void: {', '.join(t['findings_void'])}" if t["findings_void"] else ""))
        if t["ambiguous"]:
            lines.append(f"  findings need manual review in: {', '.join(t['ambiguous'])}")
        if t["awaiting_architect"]:
            lines.append(f"  AWAITING THE ARCHITECT: {', '.join(t['awaiting_architect'])}")
        if t["blocked_by"]:
            lines.append(f"  blocked by: {', '.join(t['blocked_by'])}")
    for r in orphans:
        lines.append(f"INVALID {r.safe_ref}: {', '.join(r.problems)}")
    return "\n".join(lines)


def evaluate(review: Path, repo: Path, files=None, extra=None, at_delivery=False, breached_rels=frozenset()):
    records = load_all(review, repo, files=files, extra=extra, at_delivery=at_delivery,
                       breached_rels=breached_rels)
    threads, orphans = derive(records)
    return records, threads, orphans


def waiting_items(records, threads, to="REV"):
    """Open threads whose turn is `to`, one item each: the root, the message the turn waits on, that
    message's digest, and `hold`, a reason code when the thread must not be worked on unattended.
    Shared by the review trigger and the assignment check at delivery (TG-01)."""
    by_id = index(records)
    items = []
    for t in threads:
        if t["ended"] or t["turn"] != to or not t["latest"] or t["latest"] not in by_id:
            continue
        hold = ("blocked" if t["blocked_by"] else
                "awaiting-architect" if t["awaiting_architect"] else
                "ambiguous-findings" if t["ambiguous"] else None)
        items.append({"root": t["root"], "id": t["latest"], "sha256": by_id[t["latest"]].sha256,
                      "hold": hold})
    return items


def read_hold_list(path: Path):
    """The review trigger's hold list: thread roots never worked on unattended. None if the file is
    missing or is not a JSON list of well-formed ids."""
    try:
        v = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not (isinstance(v, list) and all(isinstance(x, str) and ID_RE.fullmatch(x) for x in v)):
        return None
    return set(v)


def assignment_problems(review: Path, repo: Path, r: Record, assigned: str, trigger_runtime: Path | None) -> list:
    """TG-01: a fresh check at delivery. The draft must answer the assigned message, and that message
    must still be the one its thread waits on, unchanged and not held. It is judged as the trigger
    judges it: against the trigger's current hold list and digest history in `trigger_runtime`, both
    read without being changed. If either cannot be read the check cannot be made, and it refuses.
    Returns reason codes."""
    mid, _, sha = assigned.partition(":")
    if not (ID_RE.fullmatch(mid) and HEX64.fullmatch(sha)):
        return ["assignment-malformed"]
    if parent_of(r) != mid:
        return ["assignment-not-answered"]
    hold = read_hold_list(trigger_runtime / "hold.json") if trigger_runtime else None
    history = read_history(trigger_runtime / "history") if trigger_runtime else None
    if hold is None or history is None:
        return ["assignment-check-unavailable"]
    try:                                   # one capture, judged twice, as the scanner does (MB-02)
        files = [(f.parent.name, f.name, f.read_bytes()) for f in message_files(review)]
    except OSError:
        return ["assignment-check-unavailable"]
    breached = find_breaches(history, load_all(review, repo, files=files))
    records, threads, _ = evaluate(review, repo, files=files, breached_rels=frozenset(breached))
    for item in waiting_items(records, threads, to=r.h("from")):
        if item["id"] == mid:
            if item["sha256"] != sha:
                return ["assignment-changed"]
            return ["assignment-held"] if item["hold"] or item["root"] in hold else []
    m = index(records).get(mid)
    if m is None:
        return ["assignment-unknown"]
    return ["assignment-held" if m.problems else "assignment-stale"]     # problems: e.g. its thread breached


# ---------- delivery (§5, §8 rule 1, MB-10) ----------

def check_draft(review: Path, repo: Path, draft: Path, folder: str, assigned: str | None = None,
                trigger_runtime: Path | None = None) -> Record:
    if folder not in FOLDERS:
        raise SystemExit("unknown folder")
    r = parse(folder, draft.name, draft.read_bytes())
    if not NAME_RE.fullmatch(draft.name):
        r.fail("bad-filename")
    if (review / folder / draft.name).exists():
        r.fail("name-taken")
    evaluate(review, repo, extra=r, at_delivery=True)
    if assigned is not None and r.header is not None:
        for code in assignment_problems(review, repo, r, assigned, trigger_runtime):
            r.fail(code)
    return r


def publish(staging: Path, target: Path):
    """Atomic and never overwriting: rename refuses an existing target on Windows; link elsewhere."""
    if os.name == "nt":
        os.rename(staging, target)
    else:
        os.link(staging, target)
        os.unlink(staging)


def deliver(review: Path, repo: Path, draft: Path, folder: str, _write=os.write,
            assigned: str | None = None, trigger_runtime: Path | None = None) -> Record:
    r = check_draft(review, repo, draft, folder, assigned=assigned, trigger_runtime=trigger_runtime)
    if r.problems:
        return r
    target = review / folder / draft.name
    staging = target.with_name(f".{draft.name}.staging-{os.getpid()}")
    try:
        fd = os.open(staging, os.O_CREAT | os.O_EXCL | os.O_WRONLY | getattr(os, "O_BINARY", 0))
        try:
            view = memoryview(r.data)
            while view:
                n = _write(fd, view)
                view = view[n:]
            os.fsync(fd)
        finally:
            os.close(fd)
        if sha256_file(staging) != r.sha256:
            r.fail("staging-digest")
            return r
        try:
            publish(staging, target)
        except FileExistsError:
            r.fail("name-taken")
    except OSError:
        r.fail("write-failed")
    finally:
        try:
            staging.unlink()
        except FileNotFoundError:
            pass
    if not r.problems and sha256_file(target) != r.sha256:
        r.fail("published-digest")
    return r


# ---------- scanner (Phase 2A) ----------

def default_runtime() -> Path:
    base = os.environ.get("LOCALAPPDATA") or os.path.join(Path.home(), ".local", "state")
    return Path(base) / "nscgen-review"


def stable_files(review: Path, settle: float, sleep=time.sleep):
    """Return (stable, unstable). `stable` holds (folder, name, bytes) captured once, on the second
    reading; every later step of a scan uses these bytes and never reads the file again (MB-02)."""
    def reading():
        out = {}
        for f in message_files(review):
            try:
                st = f.stat()
                data = f.read_bytes()
                out[f] = ((len(data), st.st_mtime_ns, hashlib.sha256(data).hexdigest()), data)
            except OSError:
                pass
        return out
    first = reading()
    sleep(settle)
    second = reading()
    stable = [(f.parent.name, f.name, data) for f, (sig, data) in second.items()
              if f in first and first[f][0] == sig]
    names = {(folder, name) for folder, name, _ in stable}
    return stable, [f for f in second if (f.parent.name, f.name) not in names]


def ledger_key(r: Record):
    return r.id if (r.id and "duplicate-id" not in r.problems and "data-rule" not in r.problems) \
        else f"{r.folder}/sha256:{r.sha256}"


def history_shape_ok(led) -> bool:
    return (isinstance(led, dict) and led.get("version") == 1 and isinstance(led.get("records"), dict)
            and all(isinstance(v, dict) and isinstance(v.get("sha256"), str) for v in led["records"].values()))


def read_history(runtime: Path):
    """The digest history, read without changing anything (TG-01). None when it cannot be trusted:
    missing, damaged, or awaiting recovery."""
    if (runtime / "recovery-needed.json").exists():
        return None
    try:
        led = json.loads((runtime / "ledger.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return led["records"] if history_shape_ok(led) else None


def find_breaches(ledger, records):
    """Pass 1 (MB-02): the rels whose bytes differ from the digest history. A delivered file is known
    by its id and by its path; new bytes under either are a breach."""
    by_rel = {v["rel"]: v for v in ledger.values() if isinstance(v.get("rel"), str)}
    out = set()
    for r in records:
        prev = ledger.get(ledger_key(r)) if r.id else None
        prev = prev or by_rel.get(r.rel)
        if prev is not None and prev["sha256"] != r.sha256:
            out.add(r.rel)
    return out


def load_ledger(runtime: Path, now_stamp: str):
    """Return (ledger, state): state is 'ok', 'first' or 'damaged' (MB-07)."""
    path = runtime / "ledger.json"
    if not path.exists():
        return {}, ("recovery" if (runtime / "recovery-needed.json").exists() else "first")
    try:
        led = json.loads(path.read_text(encoding="utf-8"))
        if not history_shape_ok(led):
            raise ValueError
        return led["records"], "ok"
    except (OSError, ValueError):
        kept = runtime / f"ledger.damaged-{now_stamp.replace(':', '')}.json"
        os.replace(path, kept)
        (runtime / "recovery-needed.json").write_text(
            json.dumps({"damaged": kept.name, "since": now_stamp}), encoding="utf-8", newline="\n")
        return {}, "damaged"


def write_json_atomic(path: Path, obj):
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(obj, indent=1, sort_keys=True), encoding="utf-8", newline="\n")
    os.replace(tmp, path)


def scan_once(review: Path, repo: Path, runtime: Path, settle: float = 3.0, sleep=time.sleep,
              now=lambda: dt.datetime.now(dt.timezone.utc), reseed: bool = False):
    """One scan. Returns (notes, open_thread_count). Writes only in `runtime`."""
    runtime.mkdir(parents=True, exist_ok=True)
    stamp = now().isoformat(timespec="seconds")
    stable, unstable = stable_files(review, settle, sleep)
    notes, records, threads, orphans, state = scan_capture(review, repo, runtime, stable, unstable,
                                                            stamp, reseed=reseed)
    return notes, sum(1 for t in threads if not t["ended"])


def scan_capture(review: Path, repo: Path, runtime: Path, stable, unstable, stamp: str, reseed: bool = False):
    """The scanner's decision over one capture (MB-02), shared with the review trigger (TG-03).

    Compares the captured bytes with the digest history kept in `runtime`, evaluates them with
    breaches marked first, then updates the history, status and notifications. Returns
    (notes, records, threads, orphans, history_state); history_state is 'ok', 'first', 'damaged' or
    'recovery'. With 'damaged' or 'recovery' no baseline is trusted, breaches cannot be seen, and a
    caller must not act on the threads."""
    runtime.mkdir(parents=True, exist_ok=True)
    if reseed:
        for p in ("recovery-needed.json", "ledger.json"):
            try:
                (runtime / p).unlink()
            except FileNotFoundError:
                pass
    ledger, state = load_ledger(runtime, stamp)
    notes = []

    if state in ("damaged", "recovery"):
        records, threads, orphans = evaluate(review, repo, files=stable)
        if state == "damaged":
            notes.append(f"{stamp} RECOVERY-NEEDED the ledger could not be read; it is kept as "
                         f"{json.loads((runtime / 'recovery-needed.json').read_text())['damaged']}. "
                         "No baseline is trusted and nothing is notified until the operator inspects it "
                         "and runs: scan --reseed")
        status = render_status(records, threads, orphans)
        (runtime / "status.txt").write_text(f"as of {stamp}\nRECOVERY NEEDED: notifications paused\n{status}\n",
                                            encoding="utf-8", newline="\n")
        append_notes(runtime, notes)
        return notes, records, threads, orphans, state

    first = state == "first"
    # Pass 1 (MB-02): find breaches before anything takes effect.
    by_rel = {v["rel"]: v for v in ledger.values() if isinstance(v.get("rel"), str)}
    breached_rels = find_breaches(ledger, load_all(review, repo, files=stable))
    # Pass 2: final validity, with breaches marked first. Everything below reads only this result.
    records, threads, orphans = evaluate(review, repo, files=stable, breached_rels=frozenset(breached_rels))
    by_sha = {v["sha256"]: k for k, v in ledger.items() if "/sha256:" in k}
    for r in records:
        if r.rel in breached_rels:
            prev = ledger.get(ledger_key(r)) or by_rel.get(r.rel)
            if prev.get("breach_sha256") != r.sha256:
                prev["breach_sha256"] = r.sha256
                notes.append(f"{stamp} BREACH {r.safe_ref}: bytes changed after delivery. "
                             "Its thread is blocked; the architect is to be told.")
            continue
        key = ledger_key(r)
        valid = not r.problems
        safe_rel = r.rel if (NAME_RE.fullmatch(r.name) or r.legacy) and "data-rule" not in r.problems else None
        prev = ledger.get(key)
        if prev is None and valid and r.sha256 in by_sha:          # header supplied by a correction
            prev = ledger.pop(by_sha[r.sha256])
        if prev is None:
            ledger[key] = {"sha256": r.sha256, "valid": valid, **({"rel": safe_rel} if safe_rel else {})}
            if not first:
                notes.append(note(stamp, "NEW" if valid else "INVALID", r))
            continue
        ledger[key] = {**prev, "sha256": r.sha256, "valid": valid, **({"rel": safe_rel} if safe_rel else {})}
        if valid and not prev.get("valid"):
            notes.append(note(stamp, "RECOVERED", r))
        elif not valid and prev.get("valid"):
            notes.append(note(stamp, "NOW-INVALID", r))
    counts = {}
    for f in unstable:
        counts[f.parent.name] = counts.get(f.parent.name, 0) + 1
    for folder, n in sorted(counts.items()):
        notes.append(f"{stamp} UNSETTLED {n} file(s) in {folder} still changing; rescanning later")
    status = render_status(records, threads, orphans)
    if first:
        notes.append(f"{stamp} START ledger seeded with {len(records)} message(s); nothing replayed. "
                     f"Pending work:\n{status}")
    write_json_atomic(runtime / "ledger.json", {"version": 1, "records": ledger})
    (runtime / "status.txt").write_text(f"as of {stamp}\n{status}\n", encoding="utf-8", newline="\n")
    append_notes(runtime, notes)
    return notes, records, threads, orphans, state


def note(stamp, kind, r: Record):
    if r.problems:
        return f"{stamp} {kind} {r.safe_ref}: {', '.join(r.problems)}"
    return f"{stamp} {kind} {r.id} {r.h('type')} from {r.h('from')} to {r.h('to')}: {r.h('subject')}"


def append_notes(runtime: Path, notes):
    if notes:
        with open(runtime / "notifications.log", "a", encoding="utf-8", newline="\n") as fh:
            for n in notes:
                fh.write(n + "\n")


def heartbeat(runtime: Path, pending: int):
    write_json_atomic(runtime / "heartbeat.json", {
        "agent": "scanner", "state": "running", "pid": os.getpid(), "openThreads": pending,
        "lastHeartbeat": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")})


class ScannerLock:
    """An operating-system lock, released by the OS if the process dies (MB-09).

    Ownership never depends on a timestamp, so a long pause cannot let a second scanner in, and a
    process never removes a lock file another process might hold.
    """

    def __init__(self, runtime: Path):
        runtime.mkdir(parents=True, exist_ok=True)
        self.path = runtime / "scanner.lock"
        self.fd = None

    def acquire(self) -> bool:
        fd = os.open(self.path, os.O_RDWR | os.O_CREAT)
        try:
            if os.name == "nt":
                import msvcrt
                os.lseek(fd, 0, os.SEEK_SET)
                msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            os.close(fd)
            return False
        self.fd = fd
        return True

    def release(self):
        if self.fd is None:
            return
        try:
            if os.name == "nt":
                import msvcrt
                os.lseek(self.fd, 0, os.SEEK_SET)
                msvcrt.locking(self.fd, msvcrt.LK_UNLCK, 1)
        finally:
            os.close(self.fd)
            self.fd = None


# ---------- command line ----------

def find_repo(start: Path) -> Path:
    for p in [start, *start.parents]:
        if (p / "review" / "PROTOCOL.md").is_file():
            return p
    raise SystemExit("review/PROTOCOL.md not found above the current directory")


def print_record(r: Record):
    tag = "FAIL" if r.problems else ("warn" if r.warnings else "ok")
    print(f"{tag:4}  {r.safe_ref if r.problems else r.rel}")
    for c in r.problems:
        print(f"        problem: {c}")
    for c in r.warnings:
        print(f"        warning: {c}")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", type=Path, help="repository root (default: found from cwd)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("validate")
    sub.add_parser("status")
    for name in ("check", "deliver"):
        d = sub.add_parser(name)
        d.add_argument("draft", type=Path)
        d.add_argument("--folder", required=True, choices=FOLDERS)
        d.add_argument("--assigned", metavar="MESSAGE-ID:SHA256",
                       help="refuse unless the draft answers this message and it still waits, unchanged")
        d.add_argument("--trigger-runtime", type=Path, metavar="DIR",
                       help="with --assigned: the review trigger's runtime folder, whose hold list and digest "
                            "history are read (never changed); without it --assigned refuses")
    s = sub.add_parser("scan")
    s.add_argument("--loop", action="store_true", help="scan until interrupted")
    s.add_argument("--runtime", type=Path, default=None)
    s.add_argument("--interval", type=float, default=60.0)
    s.add_argument("--settle", type=float, default=3.0)
    s.add_argument("--reseed", action="store_true", help="after inspecting a damaged ledger, start a new baseline")
    a = ap.parse_args(argv)
    repo = (a.repo or find_repo(Path.cwd())).resolve()
    review = repo / "review"

    if a.cmd == "validate":
        records, threads, orphans = evaluate(review, repo)
        for r in records:
            print_record(r)
        left = staging_leftovers(review)
        if left:
            print(f"warn  {len(left)} leftover staging file(s) from an interrupted delivery")
        return 1 if any(r.problems for r in records) else 0

    if a.cmd == "status":
        records, threads, orphans = evaluate(review, repo)
        print(render_status(records, threads, orphans))
        return 0

    if a.cmd in ("check", "deliver"):
        r = (deliver if a.cmd == "deliver" else check_draft)(review, repo, a.draft, a.folder,
                                                              assigned=a.assigned,
                                                              trigger_runtime=a.trigger_runtime)
        print_record(r)
        if r.problems:
            print("not delivered" if a.cmd == "deliver" else "draft fails validation")
            return 1
        print(f"{'delivered' if a.cmd == 'deliver' else 'ok'}: review/{a.folder}/{a.draft.name}  sha256 {r.sha256}")
        return 0

    runtime = (a.runtime or default_runtime()).resolve()
    if runtime == repo or repo in runtime.parents:
        print("the runtime folder must be outside the repository", file=sys.stderr)
        return 2
    lock = ScannerLock(runtime)
    if not lock.acquire():
        print("another scanner holds the lock", file=sys.stderr)
        return 1
    try:
        reseed = a.reseed
        while True:
            notes, pending = scan_once(review, repo, runtime, settle=a.settle, reseed=reseed)
            reseed = False
            for n in notes:
                print(n, flush=True)
            if not a.loop:
                return 0
            heartbeat(runtime, pending)
            waited = 0.0
            while waited < a.interval:
                step = min(30.0, a.interval - waited)
                time.sleep(step)
                waited += step
                heartbeat(runtime, pending)
    except KeyboardInterrupt:
        return 0
    finally:
        lock.release()


if __name__ == "__main__":
    sys.exit(main())
