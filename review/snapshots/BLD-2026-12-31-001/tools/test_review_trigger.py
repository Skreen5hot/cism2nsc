"""Tests for tools/review_trigger.py, with a stand-in reviewer in a temporary git repository.

Run: python -B -m unittest tools/test_review_trigger.py
"""

import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import textwrap
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import review_mailbox as rm  # noqa: E402
import review_trigger as rt  # noqa: E402

DAY = "2026-12-22"
MISSING = object()

# The stand-in reviewer. Arguments: run_dir repo. It reads the assignment from stdin, as Codex would,
# and replies through the real `deliver --assigned`. Behaviour comes from environment variables.
STANDIN = textwrap.dedent(r'''
    import contextlib, io, json, os, re, subprocess, sys, time
    from pathlib import Path
    run_dir, repo = Path(sys.argv[1]), Path(sys.argv[2])
    data = sys.stdin.buffer.read()
    (run_dir / "received.txt").write_bytes(data)
    text = data.decode("utf-8")
    assigned = re.findall(r"root (\S+), message (\S+), sha256 ([0-9a-f]{64})", text)
    runtime = re.search(r'--trigger-runtime "([^"]+)"', text).group(1)     # as the prompt gives it
    mode = os.environ.get("STANDIN_MODE", "reply")
    sys.path.insert(0, os.environ["TOOLS_DIR"])
    import review_mailbox as rm
    print(json.dumps({"type": "thread.started"}), flush=True)

    def message(rid, frm, to, irt):
        day = rid.split("-", 1)[1][:10]
        return (f"---\nid: {rid}\nfrom: {frm}\nto: {to}\ndate: {day}\ntype: clarification\n"
                f"subject: \"A reply\"\nin_reply_to: {irt}\ncloses: []\nrefs: []\n"
                f"author: \"Stand-in, unattended run started by the review trigger\"\n"
                f"requires_architect: false\n---\n\nReply.\n")

    def reply(irt=None, check=True):
        rid = os.environ["STANDIN_ID"]
        root, mid, sha = assigned[0]
        draft = run_dir / "drafts" / f"{rid.split('-', 1)[1][:10]}-REV-{rid[-3:]}-reply.md"
        draft.write_text(message(rid, "REV", "BLD", irt or mid), encoding="utf-8", newline="\n")
        args = ["--repo", str(repo), "deliver", str(draft), "--folder", "reviewer-to-builder"]
        if check:
            args += ["--assigned", f"{mid}:{sha}", "--trigger-runtime", runtime]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = rm.main(args)
        (run_dir / "deliver.txt").write_text(str(code))
        (run_dir / "deliver-out.txt").write_text(out.getvalue())
        return code

    if mode == "reply":
        if reply():
            sys.exit(5)
    elif mode == "fail":
        sys.exit(3)
    elif mode == "hang":
        child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(120)"])
        (run_dir / "child.pid").write_text(str(child.pid))
        time.sleep(120)
    elif mode == "commit":
        reply()
        subprocess.run(["git", "-C", str(repo), "add", "-A"], check=True)
        subprocess.run(["git", "-C", str(repo), "commit", "-q", "-m", "x"], check=True)
    elif mode == "outside":
        reply()
        (repo / "src.txt").write_text("changed\n")
    elif mode == "stale":
        # The builder sends a newer message while the reviewer works; delivery must be refused.
        bid, mid = os.environ["STANDIN_BUILDER_ID"], assigned[0][0]
        day = bid.split("-", 1)[1][:10]
        (repo / "review" / "builder-to-reviewer" / f"{day}-BLD-{bid[-3:]}-newer.md").write_text(
            message(bid, "BLD", "REV", mid), encoding="utf-8", newline="\n")
        reply()
    elif mode == "stray":
        reply(irt=os.environ["STANDIN_REPLY_TO"], check=False)
    elif mode == "hold":
        # The operator holds the root while the run works; delivery must be refused.
        Path(runtime, "hold.json").write_text(json.dumps([assigned[0][0]]))
        reply()
    elif mode == "delete":
        os.remove(os.environ["STANDIN_DELETE"])
        reply()
    elif mode == "edit":
        # A message earlier in the thread is edited while the run works; delivery must be refused.
        with open(os.environ["STANDIN_EDIT"], "a", encoding="utf-8", newline="\n") as fh:
            fh.write("Appended after delivery.\n")
        reply()
    print(json.dumps({"type": "turn.completed"}), flush=True)
''')


def hdr(id_, frm="BLD", to="REV", type_="clarification", irt=None, requires="false", refs="[]", body="Body."):
    return (f"---\nid: {id_}\nfrom: {frm}\nto: {to}\ndate: {DAY}\ntype: {type_}\n"
            f"subject: \"A subject\"\nin_reply_to: {irt or 'null'}\ncloses: []\nrefs: {refs}\n"
            f"author: \"An agent\"\nrequires_architect: {requires}\n---\n\n{body}\n")


def pid_alive(pid: int) -> bool:
    if os.name == "nt":
        out = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/NH"], capture_output=True, text=True)
        return str(pid) in out.stdout
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def remove_tree(path: Path):
    """Delete a test folder. Git writes its object files read-only, and Windows will not delete a read-only
    file, so clear the flag and try again. A folder that still cannot be deleted is an error, not ignored."""
    def again(func, p, _exc):
        os.chmod(p, stat.S_IWRITE)
        func(p)
    if sys.version_info >= (3, 12):
        shutil.rmtree(path, onexc=again)
    else:
        shutil.rmtree(path, onerror=again)


def init_repo(repo: Path):
    for args in (["init", "-q"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"],
                 ["config", "core.autocrlf", "false"], ["add", "-A"], ["commit", "-q", "-m", "init"]):
        subprocess.run(["git", "-C", str(repo), *args], check=True)


class Base(unittest.TestCase):
    def setUp(self):
        rt.SETTLE = 0
        self.tmp = Path(tempfile.mkdtemp())
        self.repo = self.tmp / "repo"
        self.review = self.repo / "review"
        for f in rm.FOLDERS:
            (self.review / f).mkdir(parents=True)
        (self.review / "PROTOCOL.md").write_bytes(b"protocol\n")
        (self.repo / "src.txt").write_text("original\n")
        init_repo(self.repo)
        self.runtime = self.tmp / "runtime"
        self.runtime.mkdir()
        self.hold([])
        standin = self.tmp / "standin.py"
        standin.write_text(STANDIN, encoding="utf-8")
        self.command = {"run": [sys.executable, "-B", str(standin), "{run_dir}", "{repo}"], "preflight": None}
        self.keys = ("TOOLS_DIR", "STANDIN_MODE", "STANDIN_ID", "STANDIN_REPLY_TO", "STANDIN_BUILDER_ID",
                     "STANDIN_EDIT", "STANDIN_DELETE")
        self.patched = []
        self.old_env = {k: os.environ.get(k) for k in self.keys}

    def patch(self, owner, name, value):
        self.patched.append((owner, name, getattr(owner, name, MISSING)))
        setattr(owner, name, value)

    @staticmethod
    def restore(owner, name, value):
        if value is MISSING:
            delattr(owner, name)
        else:
            setattr(owner, name, value)

    def unpatch(self, owner, name):
        for i in range(len(self.patched) - 1, -1, -1):
            o, n, v = self.patched[i]
            if o is owner and n == name:
                self.restore(o, n, v)
                del self.patched[i]
                return

    def tearDown(self):
        for owner, name, value in reversed(self.patched):
            self.restore(owner, name, value)
        for k, v in self.old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        remove_tree(self.tmp)

    def hold(self, roots):
        (self.runtime / "hold.json").write_text(json.dumps(roots))

    def path_of(self, id_):
        code, n = id_.split("-")[0], id_[-3:]
        folder = {"BLD": "builder-to-reviewer", "REV": "reviewer-to-builder", "ARCH": "decisions"}[code]
        return self.review / folder / f"{DAY}-{code}-{n}-m.md"

    def put(self, id_, text):
        self.path_of(id_).write_bytes(text.encode())

    def poll(self, mode="reply", reply_id=f"REV-{DAY}-001", timeout=60, retry=None, reseed=False, **env):
        os.environ.update(TOOLS_DIR=str(HERE), STANDIN_MODE=mode, STANDIN_ID=reply_id, **env)
        return rt.poll_once(self.repo, self.runtime, self.command, timeout, retry=retry, reseed=reseed)

    def ledger(self):
        return rt.load_ledger(self.runtime)

    def attempt(self, id_):
        return self.ledger()["attempts"][id_]

    def runs(self):
        d = self.runtime / "runs"
        return sorted(d.iterdir()) if d.exists() else []

    def received(self, n=-1):
        return (self.runs()[n] / "received.txt").read_text(encoding="utf-8")

    def logtext(self):
        p = self.runtime / "trigger.log"
        return p.read_text() if p.exists() else ""

    def waiting(self, n=1):
        i = f"BLD-{DAY}-{n:03d}"
        self.put(i, hdr(i))
        return i

    def sha(self, id_):
        return rm.sha256_file(self.path_of(id_))

    def delivered(self):
        return sorted(p.name for p in (self.review / "reviewer-to-builder").iterdir())

    def delivery_output(self, n=-1):
        return (self.runs()[n] / "deliver-out.txt").read_text()

    def crashed(self, b, pid=4242):
        rm.write_json_atomic(self.runtime / "trigger-ledger.json", {
            "version": 2, "retired": [],
            "attempts": {b: {"state": "started", "root": b, "sha256": "0" * 64, "run": "crashed", "started": "t"}},
            "runs": {"crashed": {"items": [b], "started": "t", "rev_before": [], "pid": pid}}})

    def failing_log(self, prefix):
        real = rt.log

        def log(runtime, line):
            if line.startswith(prefix):
                raise OSError("the log cannot be written")
            real(runtime, line)
        self.patch(rt, "log", log)

    def pause_fails(self):
        def pause(runtime, reason):
            raise OSError("PAUSE cannot be written")
        self.patch(rt, "pause", pause)

    def kill_unconfirmed(self):
        real = rt.kill_tree
        self.patch(rt, "kill_tree", lambda proc: (real(proc), False)[1])   # ended, but not confirmed


class Trigger(Base):
    def test_one_run_then_idle(self):
        b = self.waiting()
        self.assertEqual(self.poll(), "ok")
        a = self.attempt(b)
        self.assertEqual((a["state"], a["delivery"], a["replies"]), ("ended", "confirmed", [f"REV-{DAY}-001"]))
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(len(self.runs()), 1)

    def test_prompt_and_assignment_on_stdin(self):
        b = self.waiting()
        self.poll()
        [run] = self.runs()
        received = self.received()
        self.assertIn("You are Codex, the independent reviewer", received)
        self.assertIn(str(run / "drafts"), received)
        self.assertNotIn("{draft_dir}", received)
        self.assertIn(f'--trigger-runtime "{self.runtime}"', received)
        self.assertNotIn("{runtime}", received)
        self.assertIn(f"- root {b}, message {b}, sha256 {self.sha(b)}", received)
        # the finding-id form the mailbox reads (rm.FINDING_ID_RE), stated to the reviewer
        self.assertIn("two to five capital letters, a hyphen and two digits", " ".join(received.split()))
        for example in ("### RV-01 (required)", "- RV-02 (advisory)"):
            ident = example.split()[1]
            self.assertTrue(rm.FINDING_ID_RE.fullmatch(ident), ident)
            self.assertIn(example, received)
            self.assertEqual(rm.declared_findings(example + "\n")[0], {ident: example.split("(")[1].rstrip(")")})
        argv = json.loads((run / "meta.json").read_text())["argv"]
        self.assertIn(str(run), argv)
        self.assertIn(str(self.repo), argv)

    def test_events_are_counted(self):
        b = self.waiting()
        self.poll()
        run = next(iter(self.ledger()["runs"].values()))
        self.assertEqual(run["events"], {"turn.completed": 1})
        self.assertIn("events turn.completed=1", self.logtext())

    def test_no_reply_is_recorded_and_not_rerun(self):
        b = self.waiting()
        self.assertEqual(self.poll(mode="none"), "ok")
        self.assertEqual(self.attempt(b)["delivery"], "none")
        self.assertIn(f"NO-DELIVERY {b}", self.logtext())
        self.assertEqual(self.poll(mode="none"), "idle")

    def test_failure_is_recorded_and_not_rerun(self):
        b = self.waiting()
        self.assertEqual(self.poll(mode="fail"), "failed")
        run = self.ledger()["runs"][self.attempt(b)["run"]]
        self.assertEqual((run["process"], run["exit"]), ("exited", 3))
        self.assertEqual(self.attempt(b)["delivery"], "none")
        self.assertEqual(self.poll(mode="fail"), "idle")

    def test_timeout_ends_the_process_tree(self):
        b = self.waiting()
        start = time.monotonic()
        self.assertEqual(self.poll(mode="hang", timeout=3), "timeout")
        self.assertLess(time.monotonic() - start, 60)
        child = int((self.runs()[0] / "child.pid").read_text())
        time.sleep(1)
        self.assertFalse(pid_alive(child), "the reviewer's child process survived")
        self.assertEqual(self.ledger()["runs"][self.attempt(b)["run"]]["process"], "timeout")
        self.assertFalse((self.runtime / "PAUSE").exists())
        self.assertEqual(self.poll(mode="hang", timeout=3), "idle")

    def test_new_builder_message_triggers_again(self):
        b1 = self.waiting(1)
        self.poll()
        b2 = f"BLD-{DAY}-002"
        self.put(b2, hdr(b2, irt=f"REV-{DAY}-001"))
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-002"), "ok")
        self.assertEqual(self.attempt(b2)["delivery"], "confirmed")

    def test_pause(self):
        self.waiting()
        (self.runtime / "PAUSE").write_text("")
        self.assertEqual(self.poll(), "paused")
        self.assertEqual(self.runs(), [])
        (self.runtime / "PAUSE").unlink()
        self.assertEqual(self.poll(), "ok")

    def test_architect_wait_is_held_then_runs(self):
        d = f"BLD-{DAY}-001"
        self.put(d, hdr(d, to="ARCH", type_="decision-required", requires="true"))
        self.assertEqual(self.poll(), "idle")             # turn is ARCH, not REV
        b = f"BLD-{DAY}-002"
        self.put(b, hdr(b, irt=d))                        # a message to REV while the decision waits
        self.assertEqual(self.poll(), "idle")
        self.assertIn(f"HELD {b} in {d}: awaiting-architect", self.logtext())
        self.assertNotIn(b, self.ledger()["attempts"])    # a hold is not an attempt
        a = f"ARCH-{DAY}-001"
        self.put(a, hdr(a, frm="ARCH", to="ALL", type_="architect-decision", irt=d))
        self.assertEqual(self.poll(), "ok")
        self.assertEqual(self.attempt(b)["delivery"], "confirmed")

    def test_unsettled_file_defers(self):
        self.waiting()
        real = rm.stable_files
        rm.stable_files = lambda review, settle, sleep=None: (real(review, 0)[0], [Path("x")])
        try:
            self.assertEqual(self.poll(), "unsettled")
        finally:
            rm.stable_files = real
        self.assertEqual(self.runs(), [])

    def test_commit_is_detected(self):
        self.waiting()
        self.poll(mode="commit")
        self.assertIn("COMMIT-DETECTED", self.logtext())

    def test_change_outside_review_is_detected(self):
        self.waiting()
        self.poll(mode="outside")
        self.assertIn("CHANGED-OUTSIDE-REVIEW", self.logtext())

    def test_change_to_an_already_dirty_file_is_detected(self):
        (self.repo / "src.txt").write_text("dirty before the run\n")
        self.waiting()
        self.poll(mode="outside")
        self.assertIn("CHANGED-OUTSIDE-REVIEW", self.logtext())

    def test_reply_inside_review_is_not_flagged(self):
        self.waiting()
        self.poll()
        self.assertNotIn("CHANGED-OUTSIDE-REVIEW", self.logtext())
        self.assertNotIn("COMMIT-DETECTED", self.logtext())
        self.assertNotIn("GUARD-UNAVAILABLE", self.logtext())
        run = next(iter(self.ledger()["runs"].values()))
        self.assertEqual(run["guard"], {"commit": False, "outside": [], "unreadable": []})

    def test_unavailable_git_check_is_reported(self):
        # PR-02: a comparison that could not be made is reported, never taken as clean.
        self.waiting()
        self.patch(rt, "git", lambda repo, *args: None)
        self.assertEqual(self.poll(), "ok")
        self.assertIn("GUARD-UNAVAILABLE", self.logtext())
        self.assertIn("HEAD and git status could not be read", self.logtext())
        run = next(iter(self.ledger()["runs"].values()))
        self.assertEqual(run["guard"], {"commit": None, "outside": None, "unreadable": None})

    def git(self, *args):
        subprocess.run(["git", "-C", str(self.repo), *args], check=True, capture_output=True)

    def test_rename_in_the_work_tree_does_not_shift_the_entries(self):
        # NSC-NSCGEN-2026-12-29-codex-review-adopted: git writes the original path after a rename in the work
        # tree too (Y = R, after git add -N). Read as an entry, it was cut to a path such as "txt".
        (self.repo / "z.txt").write_text("z\n")
        self.git("add", "z.txt")
        self.git("commit", "-q", "-m", "z")
        os.rename(self.repo / "src.txt", self.repo / "moved.txt")
        self.git("add", "-N", "moved.txt")
        (self.repo / "z.txt").write_text("z edited\n")
        outside = rt.git_snapshot(self.repo)["outside"]
        self.assertEqual(sorted(outside), ["moved.txt", "src.txt", "z.txt"])
        self.assertEqual(outside["src.txt"], rt.DELETED)

    def committed(self, rel):
        (self.repo / rel).parent.mkdir(parents=True, exist_ok=True)
        (self.repo / rel).write_text(f"tracked: {rel}\n")
        self.git("add", rel)
        self.git("commit", "-q", "-m", rel)

    def fake_git(self, status, ignorecase=None):
        # git status and core.ignorecase as given; every other git command runs for real.
        real = rt.git

        def fake(repo, *args):
            if args[:1] == ("status",):
                return "".join(e + "\0" for e in status)
            if args[:2] == ("config", "--bool"):
                return ignorecase
            return real(repo, *args)
        self.patch(rt, "git", fake)

    def test_rename_into_the_mailbox_records_its_source(self):
        # A tracked file moved into a mailbox folder: the move hides the destination, but the source is gone
        # from outside the mailbox, and that is a change. review/PROTOCOL.md is outside the mailbox.
        for src, dst in (("src.txt", "review/snapshots/X/src.txt"),
                         ("review/PROTOCOL.md", "review/builder-to-reviewer/moved.md")):
            with self.subTest(src=src):
                before = rt.git_snapshot(self.repo)
                (self.repo / dst).parent.mkdir(parents=True, exist_ok=True)
                self.git("mv", src, dst)
                after = rt.git_snapshot(self.repo)
                self.assertEqual(after["outside"], {src: rt.DELETED})
                self.assertEqual(rt.guard_result(before, after)["outside"], [src])
                self.git("mv", dst, src)

    def test_rename_inside_the_mailbox_is_not_flagged(self):
        # Before the fix, a work-tree rename inside review/ cut its source to a path outside it, a false warning.
        self.committed("review/snapshots/OLD/a.md")
        before = rt.git_snapshot(self.repo)
        (self.review / "snapshots" / "NEW").mkdir(parents=True)
        os.rename(self.review / "snapshots" / "OLD" / "a.md", self.review / "snapshots" / "NEW" / "a.md")
        self.git("add", "-N", "review/snapshots/NEW/a.md")
        after = rt.git_snapshot(self.repo)
        self.assertEqual(after["outside"], {})
        self.assertEqual(rt.guard_result(before, after)["outside"], [])

    def test_rename_of_the_protocol_is_flagged_at_both_ends(self):
        # review/PROTOCOL.md is outside the mailbox, so a work-tree rename of it is a change at both paths.
        before = rt.git_snapshot(self.repo)
        os.rename(self.review / "PROTOCOL.md", self.review / "PROTOCOL-old.md")
        self.git("add", "-N", "review/PROTOCOL-old.md")
        after = rt.git_snapshot(self.repo)
        self.assertEqual(rt.guard_result(before, after)["outside"], ["review/PROTOCOL-old.md", "review/PROTOCOL.md"])

    def test_only_the_mailbox_folders_are_left_out(self):
        # From NSC: only the mailbox's four folders are left out. The protocol and anything else under
        # review/ are compared like any other path.
        before = rt.git_snapshot(self.repo)
        mailbox = ["review/builder-to-reviewer/m.md", "review/reviewer-to-builder/m.md",
                   "review/decisions/m.md", "review/snapshots/X/m.md"]
        seen = ["review/PROTOCOL.md", "review/other/A.json", "review/new.md"]
        for rel in mailbox + seen:
            (self.repo / rel).parent.mkdir(parents=True, exist_ok=True)
            (self.repo / rel).write_text("written during the run\n")
        after = rt.git_snapshot(self.repo)
        changed = rt.guard_result(before, after)["outside"]
        for rel in seen:
            self.assertIn(rel, changed)
        for rel in mailbox:
            self.assertNotIn(rel, changed)

    def test_a_rename_out_of_the_mailbox_is_seen_at_its_destination(self):
        self.committed("review/snapshots/OLD/a.md")
        before = rt.git_snapshot(self.repo)
        (self.repo / "review/other").mkdir(parents=True, exist_ok=True)
        self.git("mv", "review/snapshots/OLD/a.md", "review/other/a.md")
        after = rt.git_snapshot(self.repo)
        self.assertEqual(rt.guard_result(before, after)["outside"], ["review/other/a.md"])

    def test_a_copy_into_the_mailbox_leaves_its_source_unchanged(self):
        # git lists a copy with its source, which the copy did not change. A rename in the work tree (Y is R)
        # still records its source.
        self.committed("review/other/A.json")
        before = rt.git_snapshot(self.repo)
        self.fake_git(["C  review/snapshots/P/A.json", "review/other/A.json"])
        self.assertEqual(rt.guard_result(before, rt.git_snapshot(self.repo))["outside"], [])
        self.unpatch(rt, "git")
        self.fake_git([" R review/snapshots/P/B.md", "review/PROTOCOL.md"])
        self.assertEqual(rt.guard_result(before, rt.git_snapshot(self.repo))["outside"], ["review/PROTOCOL.md"])

    def test_mailbox_case_follows_core_ignorecase(self):
        # With core.ignorecase, review/Snapshots is the mailbox's review/snapshots. Without it, or when git
        # cannot say, case counts. A sibling and a file named like a folder stay outside either way.
        alias, others = "review/Snapshots/X/a.md", ["review/snapshots-extra/a.md", "review/snapshots"]
        for ignorecase, alias_inside in (("true\n", True), ("false\n", False), (None, False)):
            with self.subTest(ignorecase=ignorecase):
                self.fake_git(["?? " + alias] + ["?? " + p for p in others], ignorecase)
                outside = rt.git_snapshot(self.repo)["outside"]
                self.unpatch(rt, "git")
                self.assertEqual(alias not in outside, alias_inside)
                for p in others:
                    self.assertIn(p, outside)

    @unittest.skipUnless(os.name == "nt", "folders ignore case on Windows")
    def test_a_snapshot_written_through_another_case_is_in_the_mailbox(self):
        # As NSC reproduced it: the folder exists as review/Snapshots, and a run writes review/snapshots/X/a.md.
        before = rt.git_snapshot(self.repo)
        (self.review / "Snapshots" / "X").mkdir(parents=True)
        (self.repo / "review/snapshots/X/a.md").write_text("a snapshot\n")
        after = rt.git_snapshot(self.repo)
        self.assertEqual(rt.guard_result(before, after)["outside"], [])

    def test_unreadable_dirty_file_beside_a_readable_change(self):
        # TG-07: a file git lists but whose content cannot be read is reported; the readable change is kept.
        (self.repo / "locked.txt").write_text("dirty before the run\n")      # untracked, so git lists it
        self.waiting()
        real = open

        def guarded_open(path, *args, **kwargs):
            if Path(path).name == "locked.txt":
                raise PermissionError(13, "locked by another process")
            return real(path, *args, **kwargs)
        self.patch(rt, "open", guarded_open)
        self.assertEqual(self.poll(mode="outside"), "ok")                    # the stand-in changes src.txt
        run = next(iter(self.ledger()["runs"].values()))
        self.assertEqual(run["guard"], {"commit": False, "outside": ["src.txt"], "unreadable": ["locked.txt"]})
        self.assertIn("CHANGED-OUTSIDE-REVIEW", self.logtext())
        self.assertIn("1 path(s) outside the review mailbox changed", self.logtext())
        self.assertIn("GUARD-UNAVAILABLE", self.logtext())
        self.assertIn("the content of 1 path(s) outside the review mailbox could not be read", self.logtext())

    def test_deletion_is_a_change_not_a_failed_read(self):
        # TG-07 control: a deletion during the run is a change; one before the run, still deleted, is none.
        for name in ("gone.txt", "other.txt"):
            (self.repo / name).write_text("tracked\n")
        self.git("add", "gone.txt", "other.txt")
        self.git("commit", "-q", "-m", "two tracked files")
        (self.repo / "gone.txt").unlink()
        self.waiting()
        self.assertEqual(self.poll(mode="delete", STANDIN_DELETE=str(self.repo / "other.txt")), "ok")
        run = next(iter(self.ledger()["runs"].values()))
        self.assertEqual(run["guard"], {"commit": False, "outside": ["other.txt"], "unreadable": []})
        self.assertIn("CHANGED-OUTSIDE-REVIEW", self.logtext())
        self.assertNotIn("GUARD-UNAVAILABLE", self.logtext())

    def test_comparison_of_each_pair_of_readings(self):
        c, d, u, x, y = rt.CLEAN, rt.DELETED, rt.UNREADABLE, "a" * 64, "b" * 64
        cases = [((x, u), "unreadable"), ((u, u), "unreadable"), ((u, x), "unreadable"),
                 ((c, u), "changed"), ((u, c), "changed"), ((u, d), "changed"), ((d, u), "changed"),
                 ((x, d), "changed"), ((c, d), "changed"), ((x, y), "changed"), ((c, x), "changed"),
                 ((d, d), "same"), ((x, x), "same")]
        for (a, b), want in cases:
            before = {"outside": {} if a == c else {"f": a}}
            after = {"outside": {} if b == c else {"f": b}}
            changed, unreadable = rt.compare_outside(before, after)
            got = "unreadable" if unreadable else "changed" if changed else "same"
            self.assertEqual(got, want, (a, b))
        self.assertEqual(rt.compare_outside({"outside": None}, {"outside": {}}), (None, None))

    @unittest.skipUnless(os.name == "nt", "a byte-range lock, as in the reported reproduction on Windows")
    def test_locked_file_is_reported_not_taken_as_unchanged(self):
        # TG-07, as reproduced: a dirty tracked file, locked across both readings, written in between.
        import msvcrt
        src = self.repo / "src.txt"
        src.write_text("modified before the first reading\n")
        with open(src, "r+b") as fh:
            msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
            try:
                before = rt.git_snapshot(self.repo)
                fh.seek(1)
                fh.write(b"different bytes")
                fh.flush()
                after = rt.git_snapshot(self.repo)
            finally:
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
        self.assertIn("src.txt", before["outside"])                 # git listed it both times
        self.assertEqual((before["outside"]["src.txt"], after["outside"]["src.txt"]), (rt.UNREADABLE, rt.UNREADABLE))
        self.assertEqual(rt.guard_result(before, after), {"commit": False, "outside": [], "unreadable": ["src.txt"]})


class Assignment(Base):
    """TG-01: only assigned messages, a hold list, and a fresh check at delivery."""

    def test_batch_with_one_eligible_and_one_held_item(self):
        b1, b2 = self.waiting(1), self.waiting(2)
        self.hold([b1])
        self.assertEqual(self.poll(), "ok")
        received = self.received()
        self.assertIn(f"message {b2},", received)
        self.assertNotIn(f"message {b1},", received)
        self.assertEqual(set(self.ledger()["attempts"]), {b2})
        self.assertIn(f"HELD {b1} in {b1}: on-hold-list", self.logtext())
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(self.logtext().count(f"HELD {b1}"), 1)       # logged once, not every poll
        self.assertEqual(len(self.runs()), 1)

    def test_hold_list_required(self):
        (self.runtime / "hold.json").unlink()
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps({"run": self.command["run"]}))
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                  "--runtime", str(self.runtime), "--once"]), 1)
        self.waiting()
        (self.runtime / "hold.json").write_text('{"not": "a list"}')
        self.assertEqual(self.poll(), "hold-unreadable")
        self.assertEqual(self.runs(), [])

    def test_newer_builder_message_during_the_run_is_not_a_reply(self):
        # TG-02, second sequence, and the fresh check: the reply is refused as stale.
        b1, b2 = self.waiting(1), f"BLD-{DAY}-002"
        self.assertEqual(self.poll(mode="stale", STANDIN_BUILDER_ID=b2), "ok")
        self.assertEqual((self.runs()[0] / "deliver.txt").read_text(), "1")
        self.assertIn("assignment-stale", self.delivery_output(0))
        self.assertEqual(self.delivered(), [])
        self.assertEqual(self.attempt(b1)["delivery"], "none")
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-001"), "ok")      # the newer message is assigned
        self.assertIn(f"message {b2},", self.received())
        self.assertEqual(self.attempt(b2)["delivery"], "confirmed")

    def test_unassigned_delivery_is_reported(self):
        b1, b2 = self.waiting(1), self.waiting(2)
        self.hold([b1])
        self.assertEqual(self.poll(mode="stray", STANDIN_REPLY_TO=b1), "ok")
        self.assertEqual(self.attempt(b2)["delivery"], "none")
        self.assertIn(f"UNEXPECTED-DELIVERY", self.logtext())
        self.assertIn(f"REV-{DAY}-001", self.logtext().split("UNEXPECTED-DELIVERY", 1)[1])

    def draft(self, rid, irt):
        d = self.tmp / "drafts"
        d.mkdir(exist_ok=True)
        p = d / f"{DAY}-REV-{rid[-3:]}-reply.md"
        p.write_text(hdr(rid, frm="REV", to="BLD", irt=irt), encoding="utf-8", newline="\n")
        return p

    def check(self, draft, assigned, runtime="default"):
        runtime = self.runtime if runtime == "default" else runtime
        return rm.check_draft(self.review, self.repo, draft, "reviewer-to-builder", assigned=assigned,
                              trigger_runtime=runtime).problems

    def seed_history(self):
        rt.mailbox_state(self.repo, self.runtime)           # the trigger's own scan, as before a run

    def test_fresh_check_codes(self):
        b1, b2 = self.waiting(1), self.waiting(2)
        self.seed_history()
        r = f"REV-{DAY}-001"
        ok = f"{b1}:{self.sha(b1)}"
        self.assertEqual(self.check(self.draft(r, b1), ok), [])
        self.assertEqual(self.check(self.draft(r, b1), "nonsense"), ["assignment-malformed"])
        self.assertEqual(self.check(self.draft(r, b2), ok), ["assignment-not-answered"])
        self.assertEqual(self.check(self.draft(r, b1), f"{b1}:{'0' * 64}"), ["assignment-changed"])
        self.assertEqual(self.check(self.draft(r, b1), ok, runtime=None), ["assignment-check-unavailable"])
        self.hold([b1])                                      # the current hold list is read
        self.assertEqual(self.check(self.draft(r, b1), ok), ["assignment-held"])
        (self.runtime / "hold.json").write_text("not json")
        self.assertEqual(self.check(self.draft(r, b1), ok), ["assignment-check-unavailable"])
        self.hold([])
        bad = f"REV-{DAY}-009"                               # an invalid reply blocks the thread
        self.put(bad, hdr(bad, frm="REV", to="BLD", type_="no-such-type", irt=b2))
        self.assertEqual(self.check(self.draft(r, b2), f"{b2}:{self.sha(b2)}"), ["assignment-held"])
        shutil.rmtree(self.runtime / "history")             # no history: the check cannot be made
        self.assertEqual(self.check(self.draft(r, b1), ok), ["assignment-check-unavailable"])

    def test_fresh_check_reads_the_history_without_changing_it(self):
        b1 = self.waiting(1)
        self.seed_history()
        before = {p.name: p.read_bytes() for p in (self.runtime / "history").iterdir()}
        self.check(self.draft(f"REV-{DAY}-001", b1), f"{b1}:{self.sha(b1)}")
        (self.runtime / "history" / "ledger.json").write_text("{damaged")     # damaged: refuse, rename nothing
        before["ledger.json"] = b"{damaged"
        self.assertEqual(self.check(self.draft(f"REV-{DAY}-001", b1), f"{b1}:{self.sha(b1)}"),
                         ["assignment-check-unavailable"])
        after = {p.name: p.read_bytes() for p in (self.runtime / "history").iterdir()}
        self.assertEqual(after, before)

    def test_root_held_during_the_run_is_refused_at_delivery(self):
        b = self.waiting()
        self.assertEqual(self.poll(mode="hold"), "ok")
        self.assertEqual((self.runs()[0] / "deliver.txt").read_text(), "1")
        self.assertIn("assignment-held", self.delivery_output())
        self.assertEqual(self.delivered(), [])
        self.assertEqual(self.attempt(b)["delivery"], "none")

    def test_edit_earlier_in_the_thread_during_the_run_is_refused_at_delivery(self):
        b1, b2 = f"BLD-{DAY}-001", f"BLD-{DAY}-002"
        self.put(b1, hdr(b1))
        self.put(b2, hdr(b2, irt=b1))                        # the request and its clarification
        sha2 = self.sha(b2)
        self.assertEqual(self.poll(mode="edit", STANDIN_EDIT=str(self.path_of(b1))), "ok")
        self.assertIn(f"root {b1}, message {b2}, sha256 {sha2}", self.received())
        self.assertEqual(self.sha(b2), sha2)                 # the assigned message itself is unchanged
        self.assertEqual((self.runs()[0] / "deliver.txt").read_text(), "1")
        self.assertIn("assignment-held", self.delivery_output())
        self.assertEqual(self.delivered(), [])
        self.assertEqual(self.poll(), "idle")
        self.assertIn(f"BREACH {b1}", self.logtext())

    def test_deliver_cli_refuses_a_stale_assignment(self):
        b1 = self.waiting(1)
        self.seed_history()
        sha = self.sha(b1)
        b2 = f"BLD-{DAY}-002"
        self.put(b2, hdr(b2, irt=b1))
        draft = self.draft(f"REV-{DAY}-001", b1)
        code = rm.main(["--repo", str(self.repo), "deliver", str(draft), "--folder", "reviewer-to-builder",
                        "--assigned", f"{b1}:{sha}", "--trigger-runtime", str(self.runtime)])
        self.assertEqual(code, 1)
        self.assertEqual(self.delivered(), [])

    def test_deliver_cli_needs_the_trigger_runtime(self):
        b1 = self.waiting(1)
        self.seed_history()
        draft = self.draft(f"REV-{DAY}-001", b1)
        base = ["--repo", str(self.repo), "deliver", str(draft), "--folder", "reviewer-to-builder",
                "--assigned", f"{b1}:{self.sha(b1)}"]
        self.assertEqual(rm.main(base), 1)
        self.assertEqual(self.delivered(), [])
        self.assertEqual(rm.main(base + ["--trigger-runtime", str(self.runtime)]), 0)       # the control
        self.assertEqual(self.delivered(), [draft.name])

    def test_manual_delivery_is_unchanged(self):
        b1 = self.waiting(1)
        draft = self.draft(f"REV-{DAY}-001", b1)
        self.assertEqual(rm.main(["--repo", str(self.repo), "deliver", str(draft),
                                  "--folder", "reviewer-to-builder"]), 0)
        self.assertEqual(self.delivered(), [draft.name])


class History(Base):
    """TG-02 (run history and proof of delivery) and TG-03 (the scanner's breach decision)."""

    def test_no_reply_then_blocked_then_cleared_is_not_rerun(self):
        b = self.waiting()
        self.assertEqual(self.poll(mode="none"), "ok")
        bad = f"REV-{DAY}-009"
        self.put(bad, hdr(bad, frm="REV", to="BLD", type_="no-such-type", irt=b))
        self.assertEqual(self.poll(), "idle")
        self.assertIn(f"HELD {b} in {b}: blocked", self.logtext())
        self.assertEqual(self.attempt(b)["delivery"], "none")          # the hold did not overwrite it
        self.path_of(bad).unlink()
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(len(self.runs()), 1)

    def test_unsettled_output_is_checked_later_without_rerun(self):
        b = self.waiting()
        real, calls = rm.stable_files, [0]

        def second_capture_unsettled(review, settle, sleep=None):
            calls[0] += 1
            stable, unstable = real(review, 0)
            return (stable, [Path("x")]) if calls[0] == 2 else (stable, unstable)

        rm.stable_files = second_capture_unsettled
        try:
            self.assertEqual(self.poll(), "ok")
        finally:
            rm.stable_files = real
        self.assertEqual(self.attempt(b)["delivery"], "pending")
        self.assertIn("CHECK-DEFERRED", self.logtext())
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(self.attempt(b)["delivery"], "confirmed")
        self.assertEqual(len(self.runs()), 1)

    def test_message_edited_while_paused_stays_blocked(self):
        b1, r1, b2 = f"BLD-{DAY}-001", f"REV-{DAY}-001", f"BLD-{DAY}-002"
        self.put(b1, hdr(b1))
        self.put(r1, hdr(r1, frm="REV", to="BLD", irt=b1))
        self.put(b2, hdr(b2, irt=r1))
        (self.runtime / "PAUSE").write_text("")
        self.assertEqual(self.poll(), "paused")                  # the history is kept while paused
        self.put(r1, hdr(r1, frm="REV", to="BLD", irt=b1, body="Edited after delivery."))
        records, threads, _ = rm.evaluate(self.review, self.repo)
        self.assertIn(b2, [i["id"] for i in rm.waiting_items(records, threads) if not i["hold"]],
                      "without the history the edit would go unseen")
        (self.runtime / "PAUSE").unlink()
        self.assertEqual(self.poll(), "idle")
        self.assertIn(f"BREACH {r1}", self.logtext())
        self.assertIn("blocked; not assigned", self.logtext())
        self.assertEqual(self.runs(), [])

    def test_damaged_history_holds_everything(self):
        self.waiting()
        (self.runtime / "history").mkdir()
        (self.runtime / "history" / "ledger.json").write_text("{damaged")
        self.assertEqual(self.poll(), "recovery")
        self.assertEqual(self.poll(), "recovery")
        self.assertIn("RECOVERY-NEEDED", self.logtext())
        self.assertEqual(self.runs(), [])
        self.assertEqual(self.poll(reseed=True), "ok")


class Stopping(Base):
    """TG-04: unknown completion pauses before any further launch."""

    def test_restart_with_two_waiting_items_pauses(self):
        b1, b2 = self.waiting(1), self.waiting(2)
        self.crashed(b1)
        self.assertEqual(self.poll(), "paused")
        self.assertTrue((self.runtime / "PAUSE").exists())
        self.assertEqual(self.attempt(b1)["state"], "interrupted")
        self.assertNotIn(b2, self.ledger()["attempts"])
        self.assertIn("INTERRUPTED run crashed", self.logtext())
        self.assertIn("process 4242", self.logtext())
        self.assertEqual(self.poll(), "paused")
        self.assertEqual(self.poll(retry=b1), "paused")         # no retry before inspection
        self.assertEqual(self.runs(), [])
        (self.runtime / "PAUSE").unlink()                        # the operator has inspected
        self.assertEqual(self.poll(), "ok")
        self.assertIn(f"message {b2},", self.received())
        self.assertNotIn(f"message {b1},", self.received())
        self.assertEqual(self.poll(retry=b1, reply_id=f"REV-{DAY}-002"), "ok")
        self.assertEqual(self.attempt(b1)["delivery"], "confirmed")
        self.assertEqual([e["id"] for e in self.ledger()["retired"]], [b1])

    def test_failed_tree_termination_pauses(self):
        self.waiting(1)
        self.kill_unconfirmed()
        self.assertEqual(self.poll(mode="hang", timeout=3), "timeout-unconfirmed")
        self.assertTrue((self.runtime / "PAUSE").exists())
        self.assertIn("STOP-UNCONFIRMED", self.logtext())
        self.waiting(2)
        self.assertEqual(self.poll(), "paused")
        self.assertEqual(len(self.runs()), 1)

    def test_preflight_failure_pauses_without_claiming(self):
        self.waiting()
        for script, code in (("print('Not logged in'); sys.exit(1)", "not-logged-in"),
                             ("sys.exit(1)", "check-failed")):
            self.command["preflight"] = [sys.executable, "-c", f"import sys; {script}"]
            self.assertEqual(self.poll(), "preflight-failed")
            self.assertIn(f"PREFLIGHT {code}", self.logtext())
            self.assertTrue((self.runtime / "PAUSE").exists())
            ledger = rt.load_ledger(self.runtime)
            self.assertEqual(ledger["attempts"], {})                       # nothing was claimed
            (self.runtime / "PAUSE").unlink()
        self.assertEqual(self.runs(), [])
        self.command["preflight"] = [sys.executable, "-c", "pass"]
        self.assertEqual(self.poll(), "ok")

    def assert_blocked_after_restart(self, b1, runs):
        b2 = self.waiting(2)
        self.assertEqual(self.poll(), "paused")                  # a restart launches nothing
        self.assertEqual(self.poll(retry=b1), "paused")          # nor does a retry
        self.assertEqual(len(self.runs()), runs)
        self.assertNotIn(b2, self.ledger()["attempts"])

    def test_unconfirmed_stop_keeps_pause_when_the_log_fails(self):
        b1 = self.waiting(1)
        self.kill_unconfirmed()
        self.failing_log("ENDED")
        with self.assertRaises(OSError):
            self.poll(mode="hang", timeout=3)
        self.unpatch(rt, "log")
        self.assertIn("was not confirmed", (self.runtime / "PAUSE").read_text())
        self.assertEqual(self.attempt(b1)["state"], "ended")    # the marker went, and PAUSE was already there
        self.assert_blocked_after_restart(b1, runs=1)

    def test_interrupted_run_keeps_pause_when_the_log_fails(self):
        b1 = self.waiting(1)
        self.crashed(b1)
        self.failing_log("INTERRUPTED")
        with self.assertRaises(OSError):
            self.poll()
        self.unpatch(rt, "log")
        self.assertIn("process 4242", (self.runtime / "PAUSE").read_text())
        self.assertEqual(self.attempt(b1)["state"], "interrupted")
        self.assert_blocked_after_restart(b1, runs=0)

    def test_failed_pause_write_leaves_the_unknown_end_to_be_found(self):
        b1 = self.waiting(1)
        self.crashed(b1)
        self.pause_fails()
        with self.assertRaises(OSError):
            self.poll()
        self.unpatch(rt, "pause")
        self.assertEqual(self.attempt(b1)["state"], "started")  # not cleared without PAUSE
        self.assertFalse((self.runtime / "PAUSE").exists())
        self.assertEqual(self.poll(), "paused")
        self.assertTrue((self.runtime / "PAUSE").exists())
        self.assert_blocked_after_restart(b1, runs=0)

    def test_failed_pause_write_after_an_unconfirmed_stop(self):
        b1 = self.waiting(1)
        self.kill_unconfirmed()
        self.pause_fails()
        with self.assertRaises(OSError):
            self.poll(mode="hang", timeout=3)
        self.unpatch(rt, "pause")
        self.assertEqual(self.attempt(b1)["state"], "started")
        self.assertFalse((self.runtime / "PAUSE").exists())
        self.assertEqual(self.poll(), "paused")                  # the unknown end is found
        self.assertIn(f"INTERRUPTED run {self.attempt(b1)['run']}", self.logtext())
        self.assert_blocked_after_restart(b1, runs=1)


class RunIds(Base):
    """TG-06: a unique id and folder for every run."""
    STAMP = "20261222T000000Z-1"

    def test_two_launches_in_the_same_second(self):
        self.patch(rt, "run_stamp", lambda: self.STAMP)          # the same clock second and process id
        b1 = self.waiting(1)
        self.assertEqual(self.poll(), "ok")
        b2 = f"BLD-{DAY}-002"
        self.put(b2, hdr(b2, irt=f"REV-{DAY}-001"))
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-002"), "ok")
        first, second = self.STAMP, f"{self.STAMP}-2"
        runs = self.ledger()["runs"]
        self.assertEqual(sorted(runs), [first, second])
        self.assertEqual((runs[first]["items"], runs[second]["items"]), ([b1], [b2]))
        self.assertEqual((self.attempt(b1)["run"], self.attempt(b2)["run"]), (first, second))
        self.assertEqual([p.name for p in self.runs()], [first, second])
        self.assertIn(f"message {b1},", self.received(0))       # the first run's folder is kept as it was
        self.assertIn(f"message {b2},", self.received(1))
        self.assertEqual((self.attempt(b1)["delivery"], self.attempt(b2)["delivery"]), ("confirmed", "confirmed"))

    def test_an_existing_folder_is_never_reused(self):
        self.patch(rt, "run_stamp", lambda: self.STAMP)
        old = self.runtime / "runs" / self.STAMP
        old.mkdir(parents=True)
        (old / "kept.txt").write_text("an earlier run")
        b = self.waiting(1)
        self.assertEqual(self.poll(), "ok")
        self.assertEqual(self.attempt(b)["run"], f"{self.STAMP}-2")
        self.assertEqual([p.name for p in old.iterdir()], ["kept.txt"])


class Configuration(Base):
    def test_command_file_required_and_checked(self):
        bad = self.tmp / "cmd.json"
        for text in ('"codex exec"', '["codex"]', '{"run": []}', '{"run": ["x"], "other": 1}',
                     '{"run": ["x"], "preflight": "login"}'):
            bad.write_text(text)
            self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(bad),
                                      "--runtime", str(self.runtime), "--once"]), 1, text)
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(self.tmp / "missing.json"),
                                  "--runtime", str(self.runtime), "--once"]), 1)

    def test_codex_command_file(self):
        path = HERE / "review_trigger_codex.json"
        cmd = rt.load_command(path)
        self.assertIsNotNone(cmd)
        run = cmd["run"]
        self.assertEqual(cmd["preflight"], ["codex.exe", "login", "status"])
        # ST-01: exec drops an approval flag given before it, so the policy is set inside exec
        self.assertEqual(run[:4], ["codex.exe", "exec", "-c", 'approval_policy="never"'])
        self.assertNotIn("--ask-for-approval", run)
        self.assertEqual(sum(a.startswith("approval_policy=") for a in run), 1)
        self.assertEqual(run[run.index("--sandbox") + 1], "workspace-write")
        self.assertEqual(run[run.index("--add-dir") + 1], "{draft_dir}")      # the architect's grant
        self.assertLess(run.index("--add-dir"), run.index("--ephemeral"))
        self.assertEqual(run.count("--add-dir"), 1)
        self.assertIn("sandbox_workspace_write.network_access=false", run)
        # Web search is off, by the option Codex 0.180 asks for: the web_search config key is deprecated
        self.assertEqual(run[run.index("--web-search") + 1], "disabled")
        self.assertEqual(run.count("--web-search"), 1)
        self.assertFalse(any(a.startswith("web_search=") for a in run))
        self.assertEqual(run[-1], "-")
        other = rt.load_command(path, program="elsewhere.exe")
        self.assertEqual((other["run"][0], other["preflight"][0]), ("elsewhere.exe", "elsewhere.exe"))

    def test_runtime_inside_repo_refused(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps({"run": self.command["run"]}))
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                  "--runtime", str(self.repo / "state"), "--once"]), 2)

    def test_damaged_ledger_stops_the_trigger(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps({"run": self.command["run"]}))
        for text in ("{not json", json.dumps({"b": {"state": "started"}})):     # damaged, or the old shape
            (self.runtime / "trigger-ledger.json").write_text(text)
            self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                      "--runtime", str(self.runtime), "--once"]), 1)

    def test_lock_excludes_a_second_trigger(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps({"run": self.command["run"]}))
        lock = rm.ScannerLock(self.runtime)
        self.assertTrue(lock.acquire())
        try:
            self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                      "--runtime", str(self.runtime), "--once"]), 1)
        finally:
            lock.release()

    def test_main_runs_one_poll(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps({"run": self.command["run"]}))
        self.waiting()
        os.environ.update(TOOLS_DIR=str(HERE), STANDIN_MODE="reply", STANDIN_ID=f"REV-{DAY}-001")
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                  "--runtime", str(self.runtime), "--once"]), 0)
        self.assertEqual(self.attempt(f"BLD-{DAY}-001")["delivery"], "confirmed")


class Cleanup(unittest.TestCase):
    def test_a_git_repository_is_removed(self):
        # Each test's folder holds a Git repository, whose object files are read-only. On Windows,
        # rmtree with ignore_errors=True left every such folder behind.
        tmp = Path(tempfile.mkdtemp())
        (tmp / "repo").mkdir()
        (tmp / "repo" / "f.txt").write_text("x\n")
        init_repo(tmp / "repo")
        objects = [p for p in (tmp / "repo" / ".git" / "objects").rglob("*") if p.is_file()]
        self.assertTrue(objects)
        if os.name == "nt":
            self.assertFalse(os.access(objects[0], os.W_OK))      # the case being fixed: read-only
        remove_tree(tmp)
        self.assertFalse(tmp.exists())


if __name__ == "__main__":
    unittest.main()
