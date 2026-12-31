#!/usr/bin/env python3
"""Start the reviewer when a builder message is assigned to it.

Polls the review mailbox. When an open thread's turn is REV, the thread is not held, and the message
it waits on has never been attempted, runs one reviewer command (`codex exec`, from a JSON command
file) in the repository. The fixed prompt and the exact assignment (thread root, message id and
SHA-256 of each item) go on stdin. See BLD-2026-12-23-006 and the findings in REV-2026-12-23-006.

Usage:
  python -B tools/review_trigger.py --command-file CMD.json [--program PATH] [--once] [--runtime DIR]
                                    [--interval S] [--timeout S] [--retry MESSAGE-ID] [--reseed]

CMD.json is a JSON object:
  "run"        the reviewer's argument vector (required)
  "preflight"  an argument vector run before any work is claimed, such as a login check (optional)
Placeholders replaced in "run": {repo}, {run_dir} (this run's private folder) and {draft_dir} (the
folder the reviewer writes drafts in, inside {run_dir}). --program replaces the first element of both
vectors, for an executable that is not on PATH, so its location stays out of the repository. The
prompt has {draft_dir} and {runtime} (the runtime folder, for the check at delivery) filled in.

The runtime folder, which must be outside the repository, holds:
  hold.json            set by the operator: a JSON list of thread roots never worked on unattended.
                       Required; it may be an empty list.
  PAUSE                once a poll sees it, no further run starts. It does not stop a run already
                       started. The trigger writes it itself, with the reason inside, when it cannot
                       confirm how a run ended, or when the preflight check fails.
  trigger-ledger.json  every attempt, recorded before launch; holds never overwrite it.
  notices.json         the holds and conditions last logged, so each is logged once.
  history/             the mailbox scanner's digest history and notifications, kept by its own code.
  trigger.log          one line per event.
  runs/<run>/          argv, prompt, stdout (the JSON events), stderr, last message and drafts. Each
                       run has its own id and folder; none is reused or replaced.

Rules:
  - One run at a time (an operating-system lock). A ceiling per run; at the ceiling the process tree
    is ended and the result of ending it is checked. No automatic retry.
  - A run's items are recorded before launch. A run with no recorded end pauses the trigger, and PAUSE
    is written before that record is cleared: the operator inspects, removes PAUSE, and may rerun one
    item with --retry.
  - A delivery counts only as a new, valid REV message whose in_reply_to names the assigned message.
  - Blocked, ambiguous, architect-waiting and hold-listed threads are never assigned, nor any thread
    touched by a message whose bytes changed after delivery. The reviewer's `deliver --assigned
    --trigger-runtime` repeats this check, against the same hold list and history, at delivery.
  - After each run, git is compared with before it: a new commit, or a change outside the review
    mailbox's four folders that `git status` shows, review/PROTOCOL.md included, is reported, and so is a
    comparison that could not be made in whole or in part, such as a listed file whose content could not
    be read. Ignored files,
    changes undone before the second reading and files outside the repository are not seen.

Exit codes: 0 normal, 1 refused (lock held, bad configuration), 2 usage error.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

sys.dont_write_bytecode = True          # no __pycache__ beside the tools
sys.path.insert(0, str(Path(__file__).resolve().parent))
import review_mailbox as rm  # noqa: E402

PROMPT_FILE = Path(__file__).resolve().parent / "review_trigger_prompt.md"
SETTLE = 1.0                  # seconds between the two readings of the stability check
LEDGER_VERSION = 2
EVENT_TYPES = ("turn.completed", "turn.failed", "error")


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def default_runtime() -> Path:
    base = os.environ.get("LOCALAPPDATA") or os.path.join(Path.home(), ".local", "state")
    return Path(base) / "nscgen-review-trigger"


# ---------- configuration ----------

def load_command(path: Path, program: str | None = None):
    """Return {"run": argv, "preflight": argv or None}, or None if the file is not valid."""
    try:
        cfg = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None

    def argv_ok(v):
        return isinstance(v, list) and bool(v) and all(isinstance(a, str) and a for a in v)

    if not (isinstance(cfg, dict) and set(cfg) <= {"run", "preflight"} and argv_ok(cfg.get("run"))):
        return None
    if "preflight" in cfg and not argv_ok(cfg["preflight"]):
        return None
    out = {"run": list(cfg["run"]), "preflight": list(cfg["preflight"]) if "preflight" in cfg else None}
    if program:
        for argv in out.values():
            if argv:
                argv[0] = program
    return out


def load_hold(runtime: Path):
    """The operator's hold list (TG-01): thread roots never worked on unattended. None if missing or
    not a JSON list of well-formed ids. The same reader serves the check at delivery."""
    return rm.read_hold_list(runtime / "hold.json")


# ---------- ledger, log and notices ----------

def empty_ledger():
    return {"version": LEDGER_VERSION, "attempts": {}, "runs": {}, "retired": []}


def load_ledger(runtime: Path):
    p = runtime / "trigger-ledger.json"
    if not p.exists():
        return empty_ledger()
    data = json.loads(p.read_text(encoding="utf-8"))     # damage raises ValueError: main refuses
    if not (isinstance(data, dict) and data.get("version") == LEDGER_VERSION
            and isinstance(data.get("attempts"), dict) and isinstance(data.get("runs"), dict)
            and isinstance(data.get("retired"), list)):
        raise ValueError("the ledger has an unknown shape")
    return data


def save_ledger(runtime: Path, ledger):
    rm.write_json_atomic(runtime / "trigger-ledger.json", ledger)


def log(runtime: Path, line: str):
    line = f"{now()} {line}"
    print(line, flush=True)
    with open(runtime / "trigger.log", "a", encoding="utf-8", newline="\n") as fh:
        fh.write(line + "\n")


def emit_notices(runtime: Path, current: dict):
    """Log each standing notice (a hold, a breach, a pause) once, when it appears or changes. Kept
    apart from the attempts, so a hold never overwrites run history (TG-02)."""
    p = runtime / "notices.json"
    try:
        before = json.loads(p.read_text(encoding="utf-8"))
        before = before if isinstance(before, dict) else {}
    except (OSError, ValueError):
        before = {}
    for key, line in current.items():
        if before.get(key) != line:
            log(runtime, line)
    if current != before:
        rm.write_json_atomic(p, current)


def pause(runtime: Path, reason: str):
    """Block later launches until the operator removes the file. The reason is written into it, so the
    operator has it even if the log cannot be written."""
    (runtime / "PAUSE").write_text(reason + "\n", encoding="utf-8", newline="\n")


# ---------- the mailbox, judged by the scanner's own code ----------

def mailbox_state(repo: Path, runtime: Path, reseed: bool = False):
    """One capture of the mailbox, judged by the scanner's code against the trigger's digest history
    (TG-03): breaches are marked before anything takes effect. Returns
    (records, threads, unsettled_count, history_state)."""
    review = repo / "review"
    stable, unstable = rm.stable_files(review, settle=SETTLE)
    _, records, threads, _, state = rm.scan_capture(review, repo, runtime / "history", stable, unstable,
                                                     now(), reseed=reseed)
    return records, threads, len(unstable), state


def verify_pending(runtime: Path, ledger, records):
    """Settle each attempt whose delivery is unchecked. Confirmed only by a new, valid REV message
    whose in_reply_to names the assigned message; an id leaving the turn proves nothing (TG-02)."""
    changed = False
    for run_id, run in ledger["runs"].items():
        pending = [m for m in run.get("items", [])
                   if ledger["attempts"].get(m, {}).get("run") == run_id
                   and ledger["attempts"][m].get("delivery") == "pending"]
        if not pending:
            continue
        changed = True
        known = set(run.get("rev_before", []))
        fresh = [r for r in records if r.folder == "reviewer-to-builder" and r.rel not in known]
        for m in pending:
            a = ledger["attempts"][m]
            replies = sorted(r.id for r in fresh
                             if not r.problems and r.h("from") == "REV" and rm.parent_of(r) == m)
            a["delivery"], a["replies"] = ("confirmed" if replies else "none"), replies
            if replies:
                log(runtime, f"DELIVERED {m}: answered by {', '.join(replies)} (run {run_id})")
            else:
                log(runtime, f"NO-DELIVERY {m}: no new valid reviewer message answers it "
                             f"(run {run_id}, {describe(run)})")
        assigned = set(run.get("items", []))
        stray = sorted(r.safe_ref for r in fresh if r.problems or rm.parent_of(r) not in assigned)
        if stray and run.get("unexpected") != stray:
            run["unexpected"] = stray
            log(runtime, f"UNEXPECTED-DELIVERY run {run_id}: {len(stray)} new reviewer message(s) are "
                         f"invalid or answer no assigned message: {', '.join(stray)}. "
                         "The architect is to be told.")
    if changed:
        save_ledger(runtime, ledger)


def describe(run) -> str:
    p = run.get("process", "unknown")
    text = f"process exit {run['exit']}" if p == "exited" else f"process {p}"
    events = run.get("events") or {}
    return text + (", events " + " ".join(f"{k}={v}" for k, v in sorted(events.items())) if events
                   else ", no events")


def read_events(path: Path):
    """Count the codex JSONL events that tell how a turn ended. Nothing else is read."""
    counts = {}
    try:
        with open(path, "rb") as fh:
            for line in fh:
                try:
                    t = json.loads(line).get("type")
                except (ValueError, AttributeError):
                    continue
                if t in EVENT_TYPES:
                    counts[t] = counts.get(t, 0) + 1
    except OSError:
        pass
    return counts


# ---------- git guard ----------

def git(repo: Path, *args):
    try:
        out = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, timeout=60,
                             encoding="utf-8", errors="surrogateescape")
    except (OSError, subprocess.TimeoutExpired):
        return None
    return out.stdout if out.returncode == 0 else None


# What a reading records for a path outside the review mailbox (TG-07). A digest, or one of these markers.
# A path that git status does not list counts as CLEAN, the same as HEAD.
CLEAN, DELETED, UNREADABLE = "clean", "deleted", "unreadable"

# The mailbox: its three message folders and its snapshots. Only these are left out of the comparison, so
# a change anywhere else under review/, PROTOCOL.md included, is seen. (From NSC, cb4cef2.)
MAILBOX_PATHS = tuple(f"review/{f}/" for f in (*rm.FOLDERS, "snapshots"))


def mailbox_matcher(repo: Path):
    """A test for whether a path git lists is inside the mailbox. When git says the repository ignores case
    (core.ignorecase, as on Windows), `review/Snapshots/x` is the same folder as `review/snapshots/x`, so the
    test ignores case too. If git cannot say, case counts: a false warning is safer than a hidden change."""
    ignorecase = git(repo, "config", "--bool", "core.ignorecase")
    if ignorecase is not None and ignorecase.strip() == "true":
        folded = tuple(p.lower() for p in MAILBOX_PATHS)
        return lambda path: path.lower().startswith(folded)
    return lambda path: path.startswith(MAILBOX_PATHS)


def file_digest(p: Path):
    """The content digest; DELETED if the file is not there; UNREADABLE if it is there but cannot be
    read (locked, or no permission). A failed read is never taken for a deletion or for no change."""
    try:
        h = hashlib.sha256()
        with open(p, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()
    except (FileNotFoundError, NotADirectoryError):
        return DELETED
    except OSError:
        return UNREADABLE


def git_snapshot(repo: Path):
    """HEAD, and every changed or untracked path outside the review mailbox with its content digest, so an
    edit to a path that was already dirty is seen too."""
    head = git(repo, "rev-parse", "HEAD")
    status = git(repo, "status", "--porcelain", "-z", "--untracked-files=all")
    outside = None
    if status is not None:
        outside = {}
        in_mailbox = mailbox_matcher(repo)
        tokens, i = status.split("\0"), 0
        while i < len(tokens):
            entry = tokens[i]
            i += 1
            if len(entry) < 4:
                continue
            if entry[0] in "RC" or entry[1] in "RC":
                # With -z the original path follows a rename or copy, in the index (X) or the work tree (Y,
                # after git add -N). A rename's source is gone, so it counts as a change outside the mailbox
                # when it lies there; a copy leaves its source as it was. (NSC-NSCGEN-2026-12-29-codex-review-adopted)
                source = tokens[i] if i < len(tokens) else ""
                i += 1
                if "R" in entry[:2] and source and not in_mailbox(source):
                    outside[source] = file_digest(repo / source)
            path = entry[3:]
            if not in_mailbox(path):
                outside[path] = file_digest(repo / path)
    return {"head": head.strip() if head else None, "outside": outside}


def compare_outside(before, after):
    """(changed, unreadable): the paths outside the review mailbox that changed, and those whose content could not
    be compared. (None, None) if git status could not be read. A path is unreadable when both readings
    found the file and at least one could not read it; any other difference, including a deletion or a
    file git now lists or no longer lists, is a change. Changes on readable paths are always kept."""
    if before["outside"] is None or after["outside"] is None:
        return None, None
    changed, unreadable = [], []
    for p in sorted(set(before["outside"]) | set(after["outside"])):
        a, b = before["outside"].get(p, CLEAN), after["outside"].get(p, CLEAN)
        if UNREADABLE in (a, b) and CLEAN not in (a, b) and DELETED not in (a, b):
            unreadable.append(p)
        elif a != b:
            changed.append(p)
    return changed, unreadable


def guard_result(before, after):
    """What the comparison found. None for a part that could not be checked at all, and `unreadable`
    for paths whose content could not be compared (PR-02, TG-07): a quiet result is not proof that
    nothing changed, so an incomplete check is reported, never treated as clean."""
    commit = None if before["head"] is None or after["head"] is None else before["head"] != after["head"]
    changed, unreadable = compare_outside(before, after)
    return {"commit": commit, "outside": changed, "unreadable": unreadable}


def report_guard(runtime: Path, run_id: str, guard):
    if guard["commit"]:
        log(runtime, f"COMMIT-DETECTED run {run_id}: HEAD moved during the run. The architect is to be told.")
    if guard["outside"]:
        log(runtime, f"CHANGED-OUTSIDE-REVIEW run {run_id}: {len(guard['outside'])} path(s) outside the review "
                     "mailbox changed. The architect is to be told.")
    missing = [name for name, v in (("HEAD", guard["commit"]), ("git status", guard["outside"])) if v is None]
    if guard["unreadable"]:
        missing.append(f"the content of {len(guard['unreadable'])} path(s) outside the review mailbox")
    if missing:
        parts = missing[0] if len(missing) == 1 else ", ".join(missing[:-1]) + " and " + missing[-1]
        log(runtime, f"GUARD-UNAVAILABLE run {run_id}: {parts} could not be read before or after the run, so "
                     "that part was not checked. The architect is to be told.")


# ---------- running the reviewer ----------

def kill_tree(proc: subprocess.Popen) -> bool:
    """Ask the system to end the process and its children. True if it reports success (TG-04)."""
    if os.name == "nt":
        r = subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)
        return r.returncode == 0
    try:
        os.killpg(proc.pid, signal.SIGKILL)
        return True
    except ProcessLookupError:
        return True
    except OSError:
        return False


def end_tree(proc: subprocess.Popen) -> bool:
    """End the tree; True only when the tree kill succeeded and the process is confirmed exited."""
    killed = kill_tree(proc)
    try:
        proc.wait(timeout=30)
    except subprocess.TimeoutExpired:
        return False
    return killed


def preflight(argv, repo: Path):
    """Run the check before any work is claimed. Its output is discarded unread, except to tell a
    signed-out state from a failed check. Returns None or a reason code."""
    try:
        p = subprocess.run(argv, cwd=str(repo), stdin=subprocess.DEVNULL, capture_output=True, timeout=120)
    except FileNotFoundError:
        return "program-not-found"
    except (OSError, subprocess.TimeoutExpired):
        return "check-failed"
    if p.returncode == 0:
        return None
    return "not-logged-in" if b"not logged in" in (p.stdout + p.stderr).lower() else "check-failed"


def run_stamp() -> str:
    return dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + f"-{os.getpid()}"


def new_run_dir(runtime: Path, ledger) -> str:
    """A run id no earlier run has used, with its folder newly created (TG-06). Two launches in the same
    second by the same process get distinct ids; an earlier record or folder is never replaced."""
    base = run_stamp()
    (runtime / "runs").mkdir(parents=True, exist_ok=True)
    n = 1
    while True:
        run_id = base if n == 1 else f"{base}-{n}"
        n += 1
        if run_id in ledger["runs"]:
            continue
        try:
            (runtime / "runs" / run_id).mkdir()           # exclusive: an existing folder is skipped
        except FileExistsError:
            continue
        return run_id


def run_reviewer(repo: Path, runtime: Path, command, timeout: float, run_id: str, assignment: str, on_start):
    run_dir = runtime / "runs" / run_id                     # created by new_run_dir
    draft_dir = run_dir / "drafts"
    draft_dir.mkdir()
    fill = {"{repo}": str(repo), "{run_dir}": str(run_dir), "{draft_dir}": str(draft_dir)}
    argv = []
    for a in command:
        for k, v in fill.items():
            a = a.replace(k, v)
        argv.append(a)
    prompt = (PROMPT_FILE.read_text(encoding="utf-8").replace("{draft_dir}", str(draft_dir))
              .replace("{runtime}", str(runtime)) + assignment)
    (run_dir / "prompt.txt").write_text(prompt, encoding="utf-8", newline="\n")
    rm.write_json_atomic(run_dir / "meta.json", {"argv": argv, "started": now()})
    kwargs = {"cwd": str(repo), "stdin": subprocess.PIPE}
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True
    with open(run_dir / "stdout.jsonl", "wb") as out, open(run_dir / "stderr.txt", "wb") as err:
        try:
            proc = subprocess.Popen(argv, stdout=out, stderr=err, **kwargs)
        except OSError:
            return {"process": "launch-failed", "exit": None}
        on_start(proc.pid)

        def feed(data=prompt.encode("utf-8")):      # a reviewer that never reads cannot block the ceiling
            try:
                proc.stdin.write(data)
                proc.stdin.close()
            except OSError:
                pass

        threading.Thread(target=feed, daemon=True).start()
        try:
            code = proc.wait(timeout=timeout)
            return {"process": "exited", "exit": code}
        except subprocess.TimeoutExpired:
            return {"process": "timeout" if end_tree(proc) else "timeout-unconfirmed", "exit": None}
        except BaseException:
            end_tree(proc)          # the operator stopped the trigger: end the tree, record no end
            raise


def launch(repo: Path, runtime: Path, command, timeout: float, ledger, items, records):
    run_id = new_run_dir(runtime, ledger)
    ledger["runs"][run_id] = {
        "items": [i["id"] for i in items], "started": now(),
        "rev_before": sorted(r.rel for r in records if r.folder == "reviewer-to-builder")}
    for i in items:                                            # recorded before launch
        ledger["attempts"][i["id"]] = {"state": "started", "root": i["root"], "sha256": i["sha256"],
                                       "run": run_id, "started": now()}
    save_ledger(runtime, ledger)
    log(runtime, f"RUN {run_id} for {', '.join(i['id'] for i in items)}")
    assignment = ("\n## Assignment\n\n"
                  + "".join(f"- root {i['root']}, message {i['id']}, sha256 {i['sha256']}\n" for i in items))

    def started(pid):
        ledger["runs"][run_id]["pid"] = pid
        save_ledger(runtime, ledger)

    before = git_snapshot(repo)
    result = run_reviewer(repo, runtime, command["run"], timeout, run_id, assignment, started)
    unconfirmed = result["process"] == "timeout-unconfirmed"
    if unconfirmed:
        # TG-04: PAUSE is on disk before the started marker is cleared. If this write fails, the marker
        # stays, and the next poll finds a run with no recorded end and pauses.
        pid = ledger["runs"][run_id].get("pid", "unknown")
        pause(runtime, f"run {run_id} timed out and the end of its process tree (process {pid}) was not "
                       "confirmed: check that it has exited and what it delivered, then remove this file")
    after = git_snapshot(repo)
    run = ledger["runs"][run_id]
    run.update(result, ended=now(), events=read_events(runtime / "runs" / run_id / "stdout.jsonl"),
               guard=guard_result(before, after))
    for i in items:
        ledger["attempts"][i["id"]].update(state="ended", ended=now(), delivery="pending")
    save_ledger(runtime, ledger)                # the end and the git comparison are on disk before any log line
    log(runtime, f"ENDED run {run_id}: {describe(run)}")
    if unconfirmed:
        log(runtime, f"STOP-UNCONFIRMED run {run_id}: the process tree did not confirm its end. "
                     "PAUSE written; no further runs until the operator checks.")
    report_guard(runtime, run_id, run["guard"])

    records_after, _, unsettled, history = mailbox_state(repo, runtime)
    if unsettled or history not in ("ok", "first"):
        log(runtime, f"CHECK-DEFERRED run {run_id}: the mailbox is not settled; delivery is checked on a "
                     "later poll, and the reviewer is not run again")
    else:
        verify_pending(runtime, ledger, records_after)
    if result["process"] == "exited":
        return "ok" if result["exit"] == 0 else "failed"
    return result["process"]


# ---------- one poll ----------

def poll_once(repo: Path, runtime: Path, command, timeout: float, retry: str | None = None,
              reseed: bool = False):
    """One poll. Returns a short outcome word, for tests and the console."""
    ledger = load_ledger(runtime)
    attempts = ledger["attempts"]

    # TG-04: a run with no recorded end may still be running, or may have delivered. Pause until the
    # operator has inspected it, and launch nothing else meanwhile.
    open_runs = sorted({a.get("run") for a in attempts.values() if a.get("state") == "started"})
    if open_runs:
        described = "; ".join(f"run {r} (process {ledger['runs'].get(r, {}).get('pid', 'unknown')})"
                              for r in open_runs)
        # PAUSE first: if it cannot be written, the started markers stay and the next poll tries again.
        pause(runtime, f"no end was recorded for {described}: check that each process and its children "
                       "have exited and what was delivered, then remove this file")
        for a in attempts.values():
            if a.get("state") == "started":
                a.update(state="interrupted", ended=now(), delivery="unknown")
        save_ledger(runtime, ledger)
        for run_id in open_runs:
            run = ledger["runs"].get(run_id, {})
            log(runtime, f"INTERRUPTED run {run_id} for {', '.join(run.get('items', []))}: no end was "
                         f"recorded. Check that process {run.get('pid', 'unknown')} and its children have "
                         "exited and what was delivered, then remove PAUSE. Nothing is rerun; "
                         "--retry ID reruns one item.")
        return "paused"

    if retry:
        if (runtime / "PAUSE").exists():
            log(runtime, f"RETRY {retry} refused: PAUSE exists. Inspect, remove PAUSE, then retry.")
            return "paused"
        a = attempts.pop(retry, None)
        if a is None:
            log(runtime, f"RETRY {retry}: no attempt is recorded for it")
        else:
            ledger["retired"].append({**a, "id": retry, "retired": now()})
            save_ledger(runtime, ledger)
            log(runtime, f"RETRY {retry}: the earlier attempt is kept in the ledger; it may run again")

    notices = {}
    try:
        hold = load_hold(runtime)
        if hold is None:
            notices["condition"] = ("HOLD-UNREADABLE hold.json is missing or is not a JSON list of "
                                    "thread roots; nothing runs")
            return "hold-unreadable"
        records, threads, unsettled, history = mailbox_state(repo, runtime, reseed=reseed)
        if history in ("damaged", "recovery"):
            notices["condition"] = ("RECOVERY-NEEDED the digest history in history/ cannot be trusted; "
                                    "nothing runs until the operator inspects it and restarts with --reseed")
            return "recovery"
        for r in records:
            if "breach" in r.problems:
                notices[f"breach:{r.safe_ref}"] = (f"BREACH {r.safe_ref}: bytes changed after delivery; "
                                                   "its thread is held. The architect is to be told.")
        if not unsettled:
            verify_pending(runtime, ledger, records)
        eligible = []
        for item in rm.waiting_items(records, threads):
            reason = item["hold"] or ("on-hold-list" if item["root"] in hold else None)
            if reason:
                notices[f"held:{item['id']}"] = f"HELD {item['id']} in {item['root']}: {reason}; not assigned"
            else:
                eligible.append(item)
        new = [i for i in eligible if i["id"] not in attempts]
        if not new:
            return "idle"
        if unsettled:
            return "unsettled"           # a file is still being written; judge again next poll
        if (runtime / "PAUSE").exists():
            notices["condition"] = f"PAUSED {len(new)} item(s) waiting; no run while PAUSE exists"
            return "paused"
        if command.get("preflight"):
            problem = preflight(command["preflight"], repo)
            if problem:
                log(runtime, f"PREFLIGHT {problem}: no work claimed. PAUSE written; fix it (for example, "
                             "sign in to Codex), then remove PAUSE.")
                pause(runtime, f"preflight {problem}")
                return "preflight-failed"
        return launch(repo, runtime, command, timeout, ledger, new, records)
    finally:
        emit_notices(runtime, notices)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", type=Path)
    ap.add_argument("--command-file", type=Path, required=True)
    ap.add_argument("--program", help="the reviewer executable, replacing the first element of each vector")
    ap.add_argument("--runtime", type=Path, default=None)
    ap.add_argument("--interval", type=float, default=60.0)
    ap.add_argument("--timeout", type=float, default=1200.0, help="ceiling per run, seconds (default 20 min)")
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--retry", metavar="MESSAGE-ID")
    ap.add_argument("--reseed", action="store_true", help="after inspecting damaged history, start a new one")
    a = ap.parse_args(argv)
    repo = (a.repo or rm.find_repo(Path.cwd())).resolve()
    command = load_command(a.command_file, a.program)
    if command is None:
        print("the command file must hold a JSON object with \"run\" (and optionally \"preflight\"), "
              "each a list of non-empty strings", file=sys.stderr)
        return 1
    runtime = (a.runtime or default_runtime()).resolve()
    if runtime == repo or repo in runtime.parents:
        print("the runtime folder must be outside the repository", file=sys.stderr)
        return 2
    runtime.mkdir(parents=True, exist_ok=True)
    try:
        load_ledger(runtime)
    except (OSError, ValueError):
        print("the trigger ledger cannot be read; inspect it before starting again", file=sys.stderr)
        return 1
    if load_hold(runtime) is None:
        print(f"{runtime / 'hold.json'} must exist: a JSON list of thread roots never worked on "
              "unattended (it may be empty)", file=sys.stderr)
        return 1
    lock = rm.ScannerLock(runtime)
    if not lock.acquire():
        print("another trigger holds the lock", file=sys.stderr)
        return 1
    try:
        retry, reseed = a.retry, a.reseed
        while True:
            poll_once(repo, runtime, command, a.timeout, retry=retry, reseed=reseed)
            retry, reseed = None, False
            if a.once:
                return 0
            time.sleep(a.interval)
    except KeyboardInterrupt:
        return 0
    finally:
        lock.release()


if __name__ == "__main__":
    sys.exit(main())
