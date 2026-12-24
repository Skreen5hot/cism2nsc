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

# The stand-in reviewer. Arguments: run_dir repo. Behaviour from environment variables.
STANDIN = textwrap.dedent(r'''
    import os, subprocess, sys, time
    from pathlib import Path
    run_dir, repo = Path(sys.argv[1]), Path(sys.argv[2])
    (run_dir / "received.txt").write_bytes(sys.stdin.buffer.read())
    mode = os.environ.get("STANDIN_MODE", "reply")
    sys.path.insert(0, os.environ["TOOLS_DIR"])
    import review_mailbox as rm
    def reply():
        rid, irt = os.environ["STANDIN_ID"], os.environ["STANDIN_REPLY_TO"]
        n = rid[-3:]
        draft = run_dir / "drafts" / f"{rid.split('-', 1)[1][:10]}-REV-{n}-reply.md"
        draft.write_text(
            f"---\nid: {rid}\nfrom: REV\nto: BLD\ndate: {rid.split('-', 1)[1][:10]}\n"
            f"type: clarification\nsubject: \"A reply\"\nin_reply_to: {irt}\ncloses: []\nrefs: []\n"
            f"author: \"Stand-in reviewer, unattended run started by the review trigger\"\n"
            f"requires_architect: false\n---\n\nReply.\n", encoding="utf-8", newline="\n")
        code = rm.main(["--repo", str(repo), "deliver", str(draft), "--folder", "reviewer-to-builder"])
        if code:
            sys.exit(5)
    if mode == "reply":
        reply()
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
''')


def hdr(id_, frm="BLD", to="REV", type_="clarification", irt=None, requires="false", refs="[]"):
    return (f"---\nid: {id_}\nfrom: {frm}\nto: {to}\ndate: {DAY}\ntype: {type_}\n"
            f"subject: \"A subject\"\nin_reply_to: {irt or 'null'}\ncloses: []\nrefs: {refs}\n"
            f"author: \"An agent\"\nrequires_architect: {requires}\n---\n\nBody.\n")


def pid_alive(pid: int) -> bool:
    if os.name == "nt":
        out = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/NH"], capture_output=True, text=True)
        return str(pid) in out.stdout
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


class Trigger(unittest.TestCase):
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
        standin = self.tmp / "standin.py"
        standin.write_text(STANDIN, encoding="utf-8")
        self.command = [sys.executable, "-B", str(standin), "{run_dir}", "{repo}"]
        self.env = {"TOOLS_DIR": str(HERE), "STANDIN_MODE": "reply"}
        self.old_env = {k: os.environ.get(k) for k in ("TOOLS_DIR", "STANDIN_MODE", "STANDIN_ID", "STANDIN_REPLY_TO")}

    def tearDown(self):
        for k, v in self.old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(self.tmp, ignore_errors=True)

    def put(self, id_, text):
        code, n = id_.split("-")[0], id_[-3:]
        folder = {"BLD": "builder-to-reviewer", "REV": "reviewer-to-builder", "ARCH": "decisions"}[code]
        (self.review / folder / f"{DAY}-{code}-{n}-m.md").write_bytes(text.encode())

    def poll(self, mode="reply", reply_id=None, reply_to=None, timeout=60, retry=None):
        os.environ.update(self.env, STANDIN_MODE=mode)
        if reply_id:
            os.environ["STANDIN_ID"], os.environ["STANDIN_REPLY_TO"] = reply_id, reply_to
        return rt.poll_once(self.repo, self.runtime, self.command, timeout, retry=retry)

    def ledger(self):
        return json.loads((self.runtime / "trigger-ledger.json").read_text())

    def logtext(self):
        p = self.runtime / "trigger.log"
        return p.read_text() if p.exists() else ""

    def waiting(self, n=1):
        i = f"BLD-{DAY}-{n:03d}"
        self.put(i, hdr(i))
        return i

    def test_one_run_then_idle(self):
        b = self.waiting()
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-001", reply_to=b), "ok")
        self.assertEqual(self.ledger()[b]["state"], "replied")
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(len(list((self.runtime / "runs").iterdir())), 1)

    def test_prompt_on_stdin_and_placeholders(self):
        b = self.waiting()
        self.poll(reply_id=f"REV-{DAY}-001", reply_to=b)
        [run] = list((self.runtime / "runs").iterdir())
        received = (run / "received.txt").read_text(encoding="utf-8")
        self.assertIn("You are Codex, the independent reviewer", received)
        self.assertIn(str(run / "drafts"), received)
        self.assertNotIn("{draft_dir}", received)
        argv = json.loads((run / "meta.json").read_text())["argv"]
        self.assertIn(str(run), argv)
        self.assertIn(str(self.repo), argv)

    def test_no_reply_is_recorded_and_not_rerun(self):
        self.waiting()
        self.assertEqual(self.poll(mode="none"), "ok")
        self.assertEqual(self.ledger()[f"BLD-{DAY}-001"]["state"], "no-reply")
        self.assertEqual(self.poll(mode="none"), "idle")

    def test_failure_is_recorded_and_not_rerun(self):
        self.waiting()
        self.assertEqual(self.poll(mode="fail"), "failed")
        e = self.ledger()[f"BLD-{DAY}-001"]
        self.assertEqual((e["state"], e["exit"]), ("failed", 3))
        self.assertEqual(self.poll(mode="fail"), "idle")

    def test_timeout_ends_the_process_tree(self):
        self.waiting()
        start = time.monotonic()
        self.assertEqual(self.poll(mode="hang", timeout=3), "timeout")
        self.assertLess(time.monotonic() - start, 60)
        [run] = list((self.runtime / "runs").iterdir())
        child = int((run / "child.pid").read_text())
        time.sleep(1)
        self.assertFalse(pid_alive(child), "the reviewer's child process survived")
        self.assertEqual(self.ledger()[f"BLD-{DAY}-001"]["state"], "timeout")
        self.assertEqual(self.poll(mode="hang", timeout=3), "idle")

    def test_new_builder_message_triggers_again(self):
        b1 = self.waiting(1)
        self.poll(reply_id=f"REV-{DAY}-001", reply_to=b1)
        b2 = f"BLD-{DAY}-002"
        self.put(b2, hdr(b2, irt=f"REV-{DAY}-001"))
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-002", reply_to=b2), "ok")
        self.assertEqual(self.ledger()[b2]["state"], "replied")

    def test_pause(self):
        self.waiting()
        (self.runtime / "PAUSE").write_text("")
        self.assertEqual(self.poll(), "paused")
        self.assertFalse((self.runtime / "runs").exists())
        (self.runtime / "PAUSE").unlink()
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-001", reply_to=f"BLD-{DAY}-001"), "ok")

    def test_interrupted_run_is_not_rerun_silently(self):
        b = self.waiting()
        rm.write_json_atomic(self.runtime / "trigger-ledger.json",
                             {b: {"state": "started", "root": b, "run": "crashed", "started": "t"}})
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(self.ledger()[b]["state"], "interrupted")
        self.assertIn(f"INTERRUPTED {b}", self.logtext())
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-001", reply_to=b, retry=b), "ok")

    def test_architect_wait_is_held_then_runs(self):
        d = f"BLD-{DAY}-001"
        self.put(d, hdr(d, to="ARCH", type_="decision-required", requires="true"))
        self.assertEqual(self.poll(), "idle")             # turn is ARCH, not REV
        b = f"BLD-{DAY}-002"
        self.put(b, hdr(b, irt=d))                        # a message to REV while the decision waits
        self.assertEqual(self.poll(), "idle")
        self.assertEqual(self.ledger()[b]["state"], "held")
        self.assertIn("HELD", self.logtext())
        a = f"ARCH-{DAY}-001"
        self.put(a, hdr(a, frm="ARCH", to="ALL", type_="architect-decision", irt=d))
        self.assertEqual(self.poll(reply_id=f"REV-{DAY}-001", reply_to=b), "ok")
        self.assertEqual(self.ledger()[b]["state"], "replied")

    def test_unsettled_file_defers(self):
        self.waiting()
        real = rm.stable_files
        rm.stable_files = lambda review, settle, sleep=None: (real(review, 0)[0], [Path("x")])
        try:
            self.assertEqual(self.poll(), "unsettled")
        finally:
            rm.stable_files = real
        self.assertFalse((self.runtime / "runs").exists())

    def test_commit_is_detected(self):
        b = self.waiting()
        self.poll(mode="commit", reply_id=f"REV-{DAY}-001", reply_to=b)
        self.assertIn("COMMIT-DETECTED", self.logtext())

    def test_change_outside_review_is_detected(self):
        b = self.waiting()
        self.poll(mode="outside", reply_id=f"REV-{DAY}-001", reply_to=b)
        self.assertIn("CHANGED-OUTSIDE-REVIEW", self.logtext())

    def test_reply_inside_review_is_not_flagged(self):
        b = self.waiting()
        self.poll(reply_id=f"REV-{DAY}-001", reply_to=b)
        self.assertNotIn("CHANGED-OUTSIDE-REVIEW", self.logtext())
        self.assertNotIn("COMMIT-DETECTED", self.logtext())

    def test_command_file_required_and_checked(self):
        bad = self.tmp / "cmd.json"
        bad.write_text('"codex exec"')
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(bad),
                                  "--runtime", str(self.runtime), "--once"]), 1)
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(self.tmp / "missing.json"),
                                  "--runtime", str(self.runtime), "--once"]), 1)

    def test_runtime_inside_repo_refused(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps(self.command))
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                  "--runtime", str(self.repo / "state"), "--once"]), 2)

    def test_damaged_ledger_stops_the_trigger(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps(self.command))
        (self.runtime / "trigger-ledger.json").write_text("{not json")
        self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                  "--runtime", str(self.runtime), "--once"]), 1)

    def test_lock_excludes_a_second_trigger(self):
        good = self.tmp / "cmd.json"
        good.write_text(json.dumps(self.command))
        lock = rm.ScannerLock(self.runtime)
        self.assertTrue(lock.acquire())
        try:
            self.assertEqual(rt.main(["--repo", str(self.repo), "--command-file", str(good),
                                      "--runtime", str(self.runtime), "--once"]), 1)
        finally:
            lock.release()


if __name__ == "__main__":
    unittest.main()
