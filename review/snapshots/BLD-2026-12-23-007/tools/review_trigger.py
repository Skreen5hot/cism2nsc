#!/usr/bin/env python3
"""Start the reviewer when a builder message is waiting for it.

Polls the review mailbox and, when a valid open thread's turn is REV and its latest message has not
triggered a run before, runs one reviewer command (`codex exec`, configured in a JSON file) in the
repository with the fixed prompt on stdin. See BLD-2026-12-23-006.

Usage:
  python tools/review_trigger.py --command-file CMD.json [--once] [--runtime DIR] [--interval S]
                                 [--timeout S] [--retry MESSAGE-ID]

CMD.json is a JSON list of strings: the argument vector. These placeholders are replaced:
  {repo}       the repository root
  {run_dir}    this run's private folder in the runtime folder
  {draft_dir}  the folder the reviewer writes drafts in (inside {run_dir})

Rules:
  - One run at a time (an operating-system lock). A fixed ceiling per run; the process tree is
    ended at the ceiling. No automatic retry.
  - Each message that triggers a run is recorded as `started` in the ledger before the run begins,
    so a crash never causes a silent rerun. `--retry ID` lets the operator rerun one message.
  - Threads that are blocked, or that wait on the architect, never trigger a run.
  - A file named PAUSE in the runtime folder stops new runs.
  - After each run, git is checked: a new commit, or a change outside review/, is reported.
  - The trigger writes only in the runtime folder, which must be outside the repository. It never
    writes in review/ itself; the reviewer delivers its replies through review_mailbox.py.

Exit codes: 0 normal, 1 refused (lock held, bad configuration), 2 usage error.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import review_mailbox as rm  # noqa: E402

PROMPT_FILE = Path(__file__).resolve().parent / "review_trigger_prompt.md"
SETTLE = 1.0          # seconds between the two readings of the stability check


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def default_runtime() -> Path:
    base = os.environ.get("LOCALAPPDATA") or os.path.join(Path.home(), ".local", "state")
    return Path(base) / "nscgen-review-trigger"


def load_command(path: Path):
    try:
        cmd = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not (isinstance(cmd, list) and cmd and all(isinstance(a, str) and a for a in cmd)):
        return None
    return cmd


def load_ledger(runtime: Path):
    p = runtime / "trigger-ledger.json"
    if not p.exists():
        return {}
    data = json.loads(p.read_text(encoding="utf-8"))   # a damaged ledger stops the trigger: see main
    if not isinstance(data, dict):
        raise ValueError("ledger is not a mapping")
    return data


def save_ledger(runtime: Path, ledger):
    rm.write_json_atomic(runtime / "trigger-ledger.json", ledger)


def log(runtime: Path, line: str):
    line = f"{now()} {line}"
    print(line, flush=True)
    with open(runtime / "trigger.log", "a", encoding="utf-8", newline="\n") as fh:
        fh.write(line + "\n")


def mailbox_state(repo: Path):
    """Evaluate the mailbox from bytes captured once (as the scanner does)."""
    stable, unstable = rm.stable_files(repo / "review", settle=SETTLE)
    records, threads, orphans = rm.evaluate(repo / "review", repo, files=stable)
    return threads, len(unstable)


def waiting_for_reviewer(threads):
    """Threads whose turn is REV. Returns (eligible, held), each a list of (root, latest)."""
    eligible, held = [], []
    for t in threads:
        if t["ended"] or t["turn"] != "REV" or not t["latest"]:
            continue
        if t["blocked_by"] or t["awaiting_architect"]:
            held.append((t["root"], t["latest"]))
        else:
            eligible.append((t["root"], t["latest"]))
    return eligible, held


def git(repo: Path, *args):
    try:
        out = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return out.stdout if out.returncode == 0 else None


def git_snapshot(repo: Path):
    head = git(repo, "rev-parse", "HEAD")
    status = git(repo, "status", "--porcelain", "--untracked-files=all")
    outside = None
    if status is not None:
        outside = sorted(l[3:] for l in status.splitlines() if l[3:] and not l[3:].startswith("review/"))
    return {"head": head.strip() if head else None, "outside": outside}


def end_tree(proc: subprocess.Popen):
    """End the process and its children; return True once the process is confirmed exited."""
    if os.name == "nt":
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)
    else:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
    try:
        proc.wait(timeout=30)
        return True
    except subprocess.TimeoutExpired:
        return False


def run_reviewer(repo: Path, runtime: Path, command, timeout: float, run_id: str):
    run_dir = runtime / "runs" / run_id
    draft_dir = run_dir / "drafts"
    draft_dir.mkdir(parents=True)
    fill = {"{repo}": str(repo), "{run_dir}": str(run_dir), "{draft_dir}": str(draft_dir)}
    argv = []
    for a in command:
        for k, v in fill.items():
            a = a.replace(k, v)
        argv.append(a)
    prompt = PROMPT_FILE.read_text(encoding="utf-8").replace("{draft_dir}", str(draft_dir))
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
            return "launch-failed", None
        try:
            proc.stdin.write(prompt.encode("utf-8"))
            proc.stdin.close()
        except OSError:
            pass
        try:
            code = proc.wait(timeout=timeout)
            return ("ok" if code == 0 else "failed"), code
        except subprocess.TimeoutExpired:
            confirmed = end_tree(proc)
            return ("timeout" if confirmed else "timeout-unconfirmed"), None


def poll_once(repo: Path, runtime: Path, command, timeout: float, retry: str | None = None):
    """One poll. Returns a short outcome word, for tests and the console."""
    ledger = load_ledger(runtime)
    if retry:
        ledger.pop(retry, None)
        save_ledger(runtime, ledger)
    # Restart recovery: a run recorded as started but never ended is never rerun silently.
    for mid, e in ledger.items():
        if e.get("state") == "started":
            e["state"], e["ended"] = "interrupted", now()
            log(runtime, f"INTERRUPTED {mid}: a run was started and never recorded as ended; "
                         f"not rerun. Use --retry {mid} after checking.")
    save_ledger(runtime, ledger)

    threads, unsettled = mailbox_state(repo)
    eligible, held = waiting_for_reviewer(threads)
    for root, latest in held:
        if ledger.get(latest, {}).get("state") != "held":
            ledger[latest] = {"state": "held", "root": root, "at": now()}
            log(runtime, f"HELD {root}: blocked or waiting on the architect; no run")
    # A held thread is judged afresh on every poll, so it runs once its hold clears.
    new = [(root, latest) for root, latest in eligible
           if latest not in ledger or ledger[latest].get("state") == "held"]
    if not new:
        save_ledger(runtime, ledger)
        return "idle"
    if unsettled:
        save_ledger(runtime, ledger)
        return "unsettled"           # a file is still being written; try on the next poll
    if (runtime / "PAUSE").exists():
        log(runtime, f"PAUSED {len(new)} thread(s) waiting for the reviewer; no run while PAUSE exists")
        return "paused"

    run_id = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + f"-{os.getpid()}"
    for root, latest in new:                                  # recorded before launch
        ledger[latest] = {"state": "started", "root": root, "run": run_id, "started": now()}
    save_ledger(runtime, ledger)
    log(runtime, f"RUN {run_id} for {', '.join(latest for _, latest in new)}")
    before = git_snapshot(repo)
    outcome, code = run_reviewer(repo, runtime, command, timeout, run_id)
    after = git_snapshot(repo)

    if before["head"] != after["head"]:
        log(runtime, f"COMMIT-DETECTED {run_id}: HEAD moved during the run. The architect is to be told.")
    if before["outside"] is not None and after["outside"] is not None:
        added = sorted(set(after["outside"]) - set(before["outside"]))
        if added:
            log(runtime, f"CHANGED-OUTSIDE-REVIEW {run_id}: {len(added)} path(s) changed outside review/. "
                         "The architect is to be told.")

    threads, _ = mailbox_state(repo)
    eligible_after, held_after = waiting_for_reviewer(threads)
    still = {latest for _, latest in eligible_after + held_after}
    for root, latest in new:
        e = ledger[latest]
        e["ended"], e["exit"] = now(), code
        if outcome in ("ok", "failed") and latest not in still:
            e["state"] = "replied"
        elif outcome == "ok":
            e["state"] = "no-reply"
        elif outcome == "timeout-unconfirmed":
            e["state"] = "timeout"
            e["unconfirmed"] = True
        else:
            e["state"] = outcome
    save_ledger(runtime, ledger)
    for root, latest in new:
        state = ledger[latest]["state"]
        log(runtime, f"{state.upper()} {latest} (run {run_id}, exit {code})")
    if outcome == "timeout-unconfirmed":
        log(runtime, f"STOP-UNCONFIRMED {run_id}: the reviewer process did not confirm exit. "
                     "No further runs until the operator checks.")
        (runtime / "PAUSE").write_text("process exit unconfirmed\n", encoding="utf-8")
    return outcome


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", type=Path)
    ap.add_argument("--command-file", type=Path, required=True)
    ap.add_argument("--runtime", type=Path, default=None)
    ap.add_argument("--interval", type=float, default=60.0)
    ap.add_argument("--timeout", type=float, default=1200.0, help="ceiling per run, seconds (default 20 min)")
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--retry", metavar="MESSAGE-ID")
    a = ap.parse_args(argv)
    repo = (a.repo or rm.find_repo(Path.cwd())).resolve()
    command = load_command(a.command_file)
    if command is None:
        print("the command file must hold a JSON list of non-empty strings", file=sys.stderr)
        return 1
    runtime = (a.runtime or default_runtime()).resolve()
    if runtime == repo or repo in runtime.parents:
        print("the runtime folder must be outside the repository", file=sys.stderr)
        return 2
    runtime.mkdir(parents=True, exist_ok=True)
    try:
        load_ledger(runtime)
    except ValueError:
        print("the trigger ledger cannot be read; inspect it before starting again", file=sys.stderr)
        return 1
    lock = rm.ScannerLock(runtime)
    if not lock.acquire():
        print("another trigger holds the lock", file=sys.stderr)
        return 1
    try:
        retry = a.retry
        while True:
            poll_once(repo, runtime, command, a.timeout, retry=retry)
            retry = None
            if a.once:
                return 0
            time.sleep(a.interval)
    except KeyboardInterrupt:
        return 0
    finally:
        lock.release()


if __name__ == "__main__":
    sys.exit(main())
