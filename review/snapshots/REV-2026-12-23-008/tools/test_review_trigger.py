"""Tests for tools/review_trigger.py, with a stand-in reviewer in a temporary git repository.

Run: python -B -m unittest tools/test_review_trigger.py
"""

import json
import os
import shutil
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

# The stand-in reviewer. Arguments: run_dir repo. It reads the assignment from stdin, as Codex would,
# and replies through the real `deliver --assigned`. Behaviour comes from environment variables.
STANDIN = textwrap.dedent(r'''
    import json, os, re, subprocess, sys, time
    from pathlib import Path
    run_dir, repo = Path(sys.argv[1]), Path(sys.argv[2])
    data = sys.stdin.buffer.read()
    (run_dir / "received.txt").write_bytes(data)
    assigned = re.findall(r"message (\S+), sha256 ([0-9a-f]{64})", data.decode("utf-8"))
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
        mid, sha = assigned[0]
        draft = run_dir / "drafts" / f"{rid.split('-', 1)[1][:10]}-REV-{rid[-3:]}-reply.md"
        draft.write_text(message(rid, "REV", "BLD", irt or mid), encoding="utf-8", newline="\n")
        args = ["--repo", str(repo), "deliver", str(draft), "--folder", "reviewer-to-builder"]
        if check:
            args += ["--assigned", f"{mid}:{sha}"]
        code = rm.main(args)
        (run_dir / "deliver.txt").write_text(str(code))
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
        for args in (["init", "-q"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"],
                     ["config", "core.autocrlf", "false"], ["add", "-A"], ["commit", "-q", "-m", "init"]):
            subprocess.run(["git", "-C", str(self.repo), *args], check=True)
        self.runtime = self.tmp / "runtime"
        self.runtime.mkdir()
        self.hold([])
        standin = self.tmp / "standin.py"
        standin.write_text(STANDIN, encoding="utf-8")
        self.command = {"run": [sys.executable, "-B", str(standin), "{run_dir}", "{repo}"], "preflight": None}
        self.keys = ("TOOLS_DIR", "STANDIN_MODE", "STANDIN_ID", "STANDIN_REPLY_TO", "STANDIN_BUILDER_ID")
        self.old_env = {k: os.environ.get(k) for k in self.keys}

    def tearDown(self):
        for k, v in self.old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(self.tmp, ignore_errors=True)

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
        self.assertIn(f"- root {b}, message {b}, sha256 {self.sha(b)}", received)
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
        self.assertEqual(list((self.review / "reviewer-to-builder").iterdir()), [])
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

    def check(self, draft, assigned):
        return rm.check_draft(self.review, self.repo, draft, "reviewer-to-builder", assigned=assigned).problems

    def test_fresh_check_codes(self):
        b1, b2 = self.waiting(1), self.waiting(2)
        r = f"REV-{DAY}-001"
        self.assertEqual(self.check(self.draft(r, b1), f"{b1}:{self.sha(b1)}"), [])
        self.assertEqual(self.check(self.draft(r, b1), "nonsense"), ["assignment-malformed"])
        self.assertEqual(self.check(self.draft(r, b2), f"{b1}:{self.sha(b1)}"), ["assignment-not-answered"])
        self.assertEqual(self.check(self.draft(r, b1), f"{b1}:{'0' * 64}"), ["assignment-changed"])
        bad = f"REV-{DAY}-009"                 # an invalid reply blocks the thread
        self.put(bad, hdr(bad, frm="REV", to="BLD", type_="no-such-type", irt=b2))
        self.assertEqual(self.check(self.draft(r, b2), f"{b2}:{self.sha(b2)}"), ["assignment-held"])

    def test_deliver_cli_refuses_a_stale_assignment(self):
        b1 = self.waiting(1)
        sha = self.sha(b1)
        b2 = f"BLD-{DAY}-002"
        self.put(b2, hdr(b2, irt=b1))
        draft = self.draft(f"REV-{DAY}-001", b1)
        code = rm.main(["--repo", str(self.repo), "deliver", str(draft), "--folder", "reviewer-to-builder",
                        "--assigned", f"{b1}:{sha}"])
        self.assertEqual(code, 1)
        self.assertEqual(list((self.review / "reviewer-to-builder").iterdir()), [])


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
        rm.write_json_atomic(self.runtime / "trigger-ledger.json", {
            "version": 2, "retired": [],
            "attempts": {b1: {"state": "started", "root": b1, "sha256": "0" * 64, "run": "crashed", "started": "t"}},
            "runs": {"crashed": {"items": [b1], "started": "t", "rev_before": [], "pid": 4242}}})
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
        real = rt.kill_tree
        rt.kill_tree = lambda proc: (real(proc), False)[1]       # the tree is ended, but not confirmed
        try:
            self.assertEqual(self.poll(mode="hang", timeout=3), "timeout-unconfirmed")
        finally:
            rt.kill_tree = real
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
        self.assertLess(run.index("--ask-for-approval"), run.index("exec"))
        self.assertEqual(run[run.index("--sandbox") + 1], "workspace-write")
        self.assertEqual(run[run.index("--add-dir") + 1], "{draft_dir}")      # the architect's grant
        self.assertLess(run.index("--add-dir"), run.index("--ephemeral"))
        self.assertEqual(run.count("--add-dir"), 1)
        self.assertIn("sandbox_workspace_write.network_access=false", run)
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


if __name__ == "__main__":
    unittest.main()
