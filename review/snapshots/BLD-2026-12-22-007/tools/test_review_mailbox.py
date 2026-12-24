"""Tests for tools/review_mailbox.py, on synthetic mailboxes in temporary folders.

Run: python -m unittest tools/test_review_mailbox.py
"""

import hashlib
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import review_mailbox as rm  # noqa: E402


def header(**kw):
    base = {
        "id": "BLD-2026-12-22-001", "from": "BLD", "to": "REV", "date": "2026-12-22",
        "type": "review-request", "subject": '"A request"', "in_reply_to": "null",
        "closes": "[]", "refs": "[]", "author": '"Builder, an agent"',
        "requires_architect": "false",
    }
    base.update(kw)
    return "---\n" + "".join(f"{k}: {v}\n" for k, v in base.items()) + "---\n\nBody.\n"


class Mailbox(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.repo = self.tmp / "repo"
        self.review = self.repo / "review"
        for f in rm.FOLDERS:
            (self.review / f).mkdir(parents=True)
        (self.review / "PROTOCOL.md").write_text("protocol\n", newline="\n")
        self.runtime = self.tmp / "runtime"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def put(self, folder, name, text=None, data=None):
        p = self.review / folder / name
        p.write_bytes(data if data is not None else text.encode())
        return p

    def problems(self, name):
        for m in rm.load_all(self.review, self.repo):
            if m.rel.endswith(name):
                return m.problems
        raise AssertionError(name + " not loaded")

    def scan(self):
        return rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=lambda s: None)

    # ----- validation (§5) -----

    def test_valid_message(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.assertEqual(self.problems("BLD-001-a.md"), [])

    def test_bom_and_crlf(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md",
                 data=b"\xef\xbb\xbf" + header().replace("\n", "\r\n").encode())
        p = self.problems("BLD-001-a.md")
        self.assertTrue(any("BOM" in x for x in p))
        self.assertTrue(any("CR" in x for x in p))

    def test_unquoted_colon_fails_to_parse(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md",
                 header(subject="Review 001, reply: changes requested"))
        self.assertTrue(any("does not parse" in x for x in self.problems("BLD-001-a.md")))

    def test_id_date_from_must_match_filename_and_folder(self):
        self.put("reviewer-to-builder", "2026-12-23-BLD-002-a.md", header())
        p = self.problems("BLD-002-a.md")
        self.assertTrue(any("id" in x for x in p))
        self.assertTrue(any("date" in x for x in p))
        self.assertTrue(any("may not write in reviewer-to-builder" in x for x in p))

    def test_bad_filename(self):
        self.put("builder-to-reviewer", "notes.md", header())
        self.assertTrue(any("filename" in x for x in self.problems("notes.md")))

    def test_conflict_copy_is_rejected(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a-LAPTOP.md", header())
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a-LAPTOP (1).md", header())
        self.assertTrue(any("filename" in x for x in self.problems("a-LAPTOP (1).md")))

    def test_missing_field_and_unknown_type(self):
        text = header(type="memo").replace("closes: []\n", "")
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", text)
        p = self.problems("BLD-001-a.md")
        self.assertTrue(any("missing fields: closes" in x for x in p))
        self.assertTrue(any("unknown type" in x for x in p))

    def test_in_reply_to_must_exist(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header(in_reply_to="REV-2026-12-22-009"))
        self.assertTrue(any("names no message" in x for x in self.problems("BLD-001-a.md")))

    def test_duplicate_id(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-b.md", header())
        self.assertTrue(any("used by" in x for x in self.problems("BLD-001-b.md")))

    def snapshot_ref(self, digest, snap="review/snapshots/BLD-2026-12-22-001/review/PROTOCOL.md"):
        return ("\n  - path: review/PROTOCOL.md\n    commit: working-tree\n"
                f'    sha256: "{digest}"\n    snapshot: {snap}')

    def test_snapshot_digest_checked(self):
        snap = self.repo / "review/snapshots/BLD-2026-12-22-001/review/PROTOCOL.md"
        snap.parent.mkdir(parents=True)
        snap.write_text("protocol\n", newline="\n")
        good = hashlib.sha256(b"protocol\n").hexdigest()
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header(refs=self.snapshot_ref(good)))
        self.assertEqual(self.problems("BLD-001-a.md"), [])
        snap.write_text("tampered\n", newline="\n")
        self.assertTrue(any("snapshot digest mismatch" in x for x in self.problems("BLD-001-a.md")))

    def test_missing_snapshot(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header(refs=self.snapshot_ref("0" * 64)))
        self.assertTrue(any("snapshot missing" in x for x in self.problems("BLD-001-a.md")))

    def test_private_path_screened(self):
        text = header().replace("Body.", "See C:\\Users\\someone\\file.txt")
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", text)
        self.assertTrue(any("data rule" in x for x in self.problems("BLD-001-a.md")))

    # ----- header-correction (§5) -----

    def malformed_and_correction(self, digest=None):
        bad = header(id="REV-2026-12-22-001", **{"from": "REV", "to": "BLD"},
                     subject="Review 001, reply: changes requested")
        p = self.put("reviewer-to-builder", "2026-12-22-REV-001-r.md", bad)
        sha = digest or hashlib.sha256(p.read_bytes()).hexdigest()
        fixed = header(id="REV-2026-12-22-001", **{"from": "REV", "to": "BLD"},
                       subject='"Review 001, reply: changes requested"').split("---\n")[1]
        snap = self.repo / "review/snapshots/BLD-2026-12-22-001/review/reviewer-to-builder/2026-12-22-REV-001-r.md"
        snap.parent.mkdir(parents=True)
        snap.write_bytes(p.read_bytes())
        ref = ("\n  - path: review/reviewer-to-builder/2026-12-22-REV-001-r.md\n    commit: working-tree\n"
               f'    sha256: "{sha}"\n    snapshot: review/snapshots/BLD-2026-12-22-001/review/'
               "reviewer-to-builder/2026-12-22-REV-001-r.md")
        corr = header(type="header-correction", to="ALL", in_reply_to="REV-2026-12-22-001", refs=ref)
        corr = corr.replace("Body.", "```yaml\n" + fixed + "```")
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-c.md", corr)

    def test_malformed_without_correction_fails(self):
        self.put("reviewer-to-builder", "2026-12-22-REV-001-r.md",
                 header(id="REV-2026-12-22-001", **{"from": "REV", "to": "BLD"}, subject="a: b"))
        self.assertTrue(any("does not parse" in x for x in self.problems("REV-001-r.md")))

    def test_correction_supplies_header(self):
        self.malformed_and_correction()
        msgs = {m.rel: m for m in rm.load_all(self.review, self.repo)}
        orig = msgs["reviewer-to-builder/2026-12-22-REV-001-r.md"]
        self.assertEqual(orig.problems, [])
        self.assertEqual(orig.corrected_by, "BLD-2026-12-22-001")
        self.assertEqual(orig.header["subject"], "Review 001, reply: changes requested")
        self.assertEqual(msgs["builder-to-reviewer/2026-12-22-BLD-001-c.md"].problems, [])

    def test_correction_binds_exact_bytes(self):
        self.malformed_and_correction(digest="0" * 64)
        self.assertTrue(any("does not parse" in x for x in self.problems("REV-001-r.md")))

    def test_correction_does_not_pass_the_turn(self):
        self.malformed_and_correction()
        [t] = rm.derive([m for m in rm.load_all(self.review, self.repo) if m.header])
        self.assertEqual(t["turn"], "BLD")

    # ----- check and deliver -----

    def draft(self, name, text):
        d = self.tmp / "drafts"
        d.mkdir(exist_ok=True)
        p = d / name
        p.write_bytes(text.encode())
        return p

    def test_deliver_valid_draft(self):
        p = self.draft("2026-12-22-BLD-001-a.md", header())
        m = rm.deliver(self.review, self.repo, p, "builder-to-reviewer")
        self.assertEqual(m.problems, [])
        self.assertEqual((self.review / "builder-to-reviewer" / p.name).read_bytes(), p.read_bytes())

    def test_deliver_never_overwrites(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        p = self.draft("2026-12-22-BLD-001-a.md", header(subject='"Other"'))
        m = rm.deliver(self.review, self.repo, p, "builder-to-reviewer")
        self.assertTrue(any("already exists" in x for x in m.problems))
        self.assertIn(b"A request", (self.review / "builder-to-reviewer" / p.name).read_bytes())

    def test_deliver_refuses_invalid_draft(self):
        p = self.draft("2026-12-22-BLD-001-a.md", header(in_reply_to="REV-2026-12-22-009"))
        m = rm.deliver(self.review, self.repo, p, "builder-to-reviewer")
        self.assertTrue(m.problems)
        self.assertFalse((self.review / "builder-to-reviewer" / p.name).exists())

    def test_deliver_checks_sender_against_folder(self):
        p = self.draft("2026-12-22-BLD-001-a.md", header())
        m = rm.deliver(self.review, self.repo, p, "reviewer-to-builder")
        self.assertTrue(any("may not write" in x for x in m.problems))

    # ----- derived state (§7) -----

    def test_threads_follow_reply_order_and_closure(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.put("reviewer-to-builder", "2026-12-22-REV-001-f.md",
                 header(id="REV-2026-12-22-001", **{"from": "REV", "to": "BLD"}, type="review-findings",
                        in_reply_to="BLD-2026-12-22-001").replace("Body.", "### XX-01 (required)\n### XX-02 (advisory)"))
        msgs = rm.load_all(self.review, self.repo)
        [t] = rm.derive(msgs)
        self.assertEqual(t["turn"], "BLD")
        self.assertEqual(t["findings_open"], ["XX-01", "XX-02"])
        self.put("builder-to-reviewer", "2026-12-22-BLD-002-r.md",
                 header(id="BLD-2026-12-22-002", type="revision-complete", in_reply_to="REV-2026-12-22-001"))
        self.put("reviewer-to-builder", "2026-12-22-REV-002-ok.md",
                 header(id="REV-2026-12-22-002", **{"from": "REV", "to": "BLD"}, type="review-accepted",
                        in_reply_to="BLD-2026-12-22-002", closes="[XX-01, XX-02]"))
        [t] = rm.derive(rm.load_all(self.review, self.repo))
        self.assertEqual(t["ended"], "accepted")
        self.assertEqual(t["findings_open"], [])

    def test_reply_sorts_after_request_whatever_the_ids(self):
        # A builder reply with a lower id than the request it answers is still later.
        self.put("reviewer-to-builder", "2026-12-22-REV-003-q.md",
                 header(id="REV-2026-12-22-003", **{"from": "REV", "to": "BLD"}))
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md",
                 header(type="clarification", in_reply_to="REV-2026-12-22-003"))
        [t] = rm.derive(rm.load_all(self.review, self.repo))
        self.assertEqual(t["messages"], ["REV-2026-12-22-003", "BLD-2026-12-22-001"])
        self.assertEqual(t["turn"], "REV")

    def test_awaiting_architect(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md",
                 header(to="ARCH", type="decision-required", requires_architect="true"))
        [t] = rm.derive(rm.load_all(self.review, self.repo))
        self.assertEqual(t["awaiting_architect"], ["BLD-2026-12-22-001"])
        self.put("decisions", "2026-12-22-ARCH-001-d.md",
                 header(id="ARCH-2026-12-22-001", **{"from": "ARCH", "to": "ALL"},
                        type="architect-decision", in_reply_to="BLD-2026-12-22-001"))
        [t] = rm.derive(rm.load_all(self.review, self.repo))
        self.assertEqual(t["awaiting_architect"], [])

    # ----- scanner (Phase 2A) -----

    def test_first_scan_replays_nothing(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        notes = self.scan()
        self.assertEqual([n for n in notes if " NEW " in n], [])
        self.assertTrue(any(" START " in n for n in notes))

    def test_new_message_once_then_suppressed(self):
        self.scan()
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 1)
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 0)

    def test_changed_bytes_is_a_breach(self):
        p = self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.scan()
        p.write_text(header(subject='"Edited after delivery"'), newline="\n")
        self.assertTrue(any(" BREACH " in n for n in self.scan()))

    def test_invalid_new_message_is_flagged(self):
        self.scan()
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header(in_reply_to="REV-2026-12-22-009"))
        self.assertTrue(any(" INVALID " in n for n in self.scan()))

    def test_unsettled_file_waits(self):
        self.scan()
        p = self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        def writer(_):  # the file changes between the two readings
            p.write_text(header(subject='"Still being written"'), newline="\n")
        notes = rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=writer)
        self.assertTrue(any(" UNSETTLED " in n for n in notes))
        self.assertFalse(any(" NEW " in n for n in notes))
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 1)

    def test_restart_keeps_ledger(self):
        self.put("builder-to-reviewer", "2026-12-22-BLD-001-a.md", header())
        self.scan()
        self.assertEqual([n for n in self.scan() if " NEW " in n or " START " in n], [])

    def test_runtime_files_only_outside_review(self):
        self.scan()
        self.assertTrue((self.runtime / "ledger.json").is_file())
        self.assertTrue((self.runtime / "status.txt").is_file())
        written = {p.relative_to(self.review).as_posix() for p in self.review.rglob("*") if p.is_file()}
        self.assertEqual(written, {"PROTOCOL.md"})

    def test_runtime_inside_repo_is_refused(self):
        code = rm.main(["--repo", str(self.repo), "scan", "--runtime", str(self.repo / "state")])
        self.assertEqual(code, 2)

    def test_single_scanner_lock(self):
        lock = rm.acquire_lock(self.runtime, stale_after=300)
        self.assertIsNotNone(lock)
        self.assertIsNone(rm.acquire_lock(self.runtime, stale_after=300))
        lock.unlink()


if __name__ == "__main__":
    unittest.main()
