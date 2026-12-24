"""Tests for tools/review_mailbox.py, on synthetic mailboxes in temporary folders.

Run: python -B -m unittest tools/test_review_mailbox.py
Each class names the review finding it covers (REV-2026-12-22-006).
"""

import contextlib
import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import review_mailbox as rm  # noqa: E402

DAY = "2026-12-22"
MARKER = "C:\\Users\\someone\\private.txt"


def hdr(id_, frm="BLD", to="REV", type_="clarification", irt=None, closes="[]", refs="[]",
        subject='"A subject"', requires="false", extra="", body="Body.\n"):
    return (f"---\nid: {id_}\nfrom: {frm}\nto: {to}\ndate: {id_.split('-', 1)[1][:10]}\n"
            f"type: {type_}\nsubject: {subject}\nin_reply_to: {irt or 'null'}\ncloses: {closes}\n"
            f"refs: {refs}\nauthor: \"An agent\"\nrequires_architect: {requires}\n{extra}---\n\n{body}")


def fname(id_, slug="m"):
    code, date, n = id_.split("-", 1)[0], id_.split("-", 1)[1][:10], id_[-3:]
    return f"{date}-{code}-{n}-{slug}.md"


FOLDER_OF = {"BLD": "builder-to-reviewer", "REV": "reviewer-to-builder", "ARCH": "decisions"}


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.repo = self.tmp / "repo"
        self.review = self.repo / "review"
        for f in rm.FOLDERS:
            (self.review / f).mkdir(parents=True)
        (self.review / "PROTOCOL.md").write_bytes(b"protocol\n")
        self.runtime = self.tmp / "runtime"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def put(self, id_, text, folder=None, slug="m"):
        folder = folder or FOLDER_OF[id_.split("-")[0]]
        p = self.review / folder / fname(id_, slug)
        p.write_bytes(text.encode())
        return p

    def artifact(self, owner, path="work/a.txt", content=b"artifact\n", snapshot=True, role=None):
        """A working-tree artifact with its §6 snapshot under `owner`; returns the refs YAML."""
        live = self.repo / path
        live.parent.mkdir(parents=True, exist_ok=True)
        live.write_bytes(content)
        sha = hashlib.sha256(content).hexdigest()
        snap = f"review/snapshots/{owner}/{path}"
        if snapshot:
            (self.repo / snap).parent.mkdir(parents=True, exist_ok=True)
            (self.repo / snap).write_bytes(content)
        return (f"\n  - path: {path}\n    commit: working-tree\n    sha256: \"{sha}\"\n"
                f"    snapshot: {snap}" + (f"\n    role: {role}" if role else ""))

    def evaluate(self):
        recs, threads, orphans = rm.evaluate(self.review, self.repo)
        return {r.id or r.rel: r for r in recs}, {t["root"]: t for t in threads}, orphans

    def scan(self, **kw):
        notes, _ = rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=lambda s: None, **kw)
        return notes

    def request(self, n=1):
        i = f"BLD-{DAY}-{n:03d}"
        self.put(i, hdr(i, type_="review-request", refs=self.artifact(i, path=f"work/{n}.txt")))
        return i

    def findings(self, n, irt, body="### XX-01 (required) A\n\n### XX-02 (advisory) B\n"):
        i = f"REV-{DAY}-{n:03d}"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="review-findings", irt=irt, body=body,
                        refs=self.artifact(i, path=f"work/r{n}.txt")))
        return i


# ---------- §5 basics ----------

class Basics(Base):
    def test_valid_clarification(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i))
        recs, _, _ = self.evaluate()
        self.assertEqual(recs[i].problems, [])

    def test_bom_crlf_filename_and_folder(self):
        i = f"BLD-{DAY}-001"
        p = self.review / "reviewer-to-builder" / fname(i)
        p.write_bytes(b"\xef\xbb\xbf" + hdr(i).replace("\n", "\r\n").encode())
        (self.review / "builder-to-reviewer" / "notes.md").write_bytes(hdr(f"BLD-{DAY}-002").encode())
        recs, _, _ = self.evaluate()
        bad = [r for r in recs.values() if r.folder == "reviewer-to-builder"][0]
        self.assertIn("bom", bad.problems)
        self.assertIn("cr-line-endings", bad.problems)
        self.assertIn("bad-filename", recs[f"BLD-{DAY}-002"].problems)

    def test_conflict_copy_name_rejected(self):
        i = f"BLD-{DAY}-001"
        (self.review / "builder-to-reviewer" / f"{fname(i)[:-3]}-LAPTOP.md").write_bytes(hdr(i).encode())
        recs, _, _ = self.evaluate()
        self.assertIn("bad-filename", recs[i].problems)


# ---------- MB-01 authority ----------

class Authority(Base):
    def test_builder_may_not_accept_or_close(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"BLD-{DAY}-002"
        self.put(i, hdr(i, type_="review-accepted", irt=f, closes="[XX-01, XX-02]",
                        refs=self.artifact(i, path="work/b2.txt")))
        recs, threads, _ = self.evaluate()
        self.assertIn("sender-may-not-use-type", recs[i].problems)
        self.assertIn("may-not-close-or-reopen", recs[i].problems)
        self.assertIsNone(threads[req]["ended"])
        self.assertIn(i, threads[req]["blocked_by"])

    def test_acceptance_with_open_finding_is_premature(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"REV-{DAY}-002"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="review-accepted", irt=f, closes="[XX-02]",
                        refs=self.artifact(i, path="work/r2.txt")))
        recs, threads, _ = self.evaluate()
        self.assertIn("premature-acceptance", recs[i].problems)
        self.assertIsNone(threads[req]["ended"])
        self.assertEqual(threads[req]["findings_closed"], [])

    def test_acceptance_after_all_closed(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"REV-{DAY}-002"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="review-accepted", irt=f, closes="[XX-01, XX-02]",
                        refs=self.artifact(i, path="work/r2.txt")))
        _, threads, _ = self.evaluate()
        self.assertEqual(threads[req]["ended"], "accepted")

    def test_closing_an_undeclared_finding(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"REV-{DAY}-002"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="review-findings", irt=f, closes="[ZZ-09]",
                        body="### XX-03 (required) C\n", refs=self.artifact(i, path="work/r2.txt")))
        recs, _, _ = self.evaluate()
        self.assertIn("closes-undeclared-or-closed-finding", recs[i].problems)

    def test_decision_required_must_go_to_architect(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, to="REV", type_="decision-required", requires="false"))
        recs, _, _ = self.evaluate()
        self.assertIn("decision-required-not-routed-to-architect", recs[i].problems)

    def test_ends_thread_only_by_architect_decision(self):
        req = self.request(1)
        i = f"REV-{DAY}-001"
        self.put(i, hdr(i, frm="REV", to="BLD", irt=req, extra="ends_thread: true\n"))
        a = f"ARCH-{DAY}-001"
        self.put(a, hdr(a, frm="ARCH", to="ALL", type_="architect-decision", irt=req,
                        extra="ends_thread: true\n"))
        recs, threads, _ = self.evaluate()
        self.assertIn("ends_thread-not-allowed", recs[i].problems)
        self.assertEqual(recs[a].problems, [])
        self.assertEqual(threads[req]["ended"], "ended by the architect")

    def test_withdrawal_only_by_original_sender(self):
        req = self.request(1)
        i = f"REV-{DAY}-001"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="withdrawn", irt=req))
        recs, threads, _ = self.evaluate()
        self.assertIn("withdrawal-not-by-original-sender", recs[i].problems)
        self.assertEqual(threads[req]["withdrawn"], [])

    def test_architect_routing_by_folder(self):
        a = f"ARCH-{DAY}-001"
        self.put(a, hdr(a, frm="ARCH", to="BLD"), folder="builder-to-reviewer")
        recs, _, _ = self.evaluate()
        self.assertIn("recipient-not-allowed-from-folder", recs[a].problems)


# ---------- MB-02 authoritative state ----------

class AuthoritativeState(Base):
    def test_acceptance_missing_snapshot_does_not_end_thread(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"REV-{DAY}-002"
        self.put(i, hdr(i, frm="REV", to="BLD", type_="review-accepted", irt=f, closes="[XX-01, XX-02]",
                        refs=self.artifact(i, path="work/r2.txt", snapshot=False)))
        recs, threads, _ = self.evaluate()
        self.assertIn("ref1-snapshot-missing", recs[i].problems)
        self.assertIsNone(threads[req]["ended"])
        self.assertIn(i, threads[req]["blocked_by"])

    def test_edit_into_acceptance_is_breach_not_acceptance(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"REV-{DAY}-002"
        p = self.put(i, hdr(i, frm="REV", to="BLD", irt=f))
        self.scan()
        p.write_bytes(hdr(i, frm="REV", to="BLD", type_="review-accepted", irt=f, closes="[XX-01, XX-02]",
                          refs=self.artifact(i, path="work/r2.txt")).encode())
        notes = self.scan()
        self.assertTrue(any(" BREACH " in n for n in notes))
        status = (self.runtime / "status.txt").read_text()
        self.assertIn("BLOCKED", status)
        self.assertNotIn("[accepted", status)

    def test_duplicate_ids_are_all_invalid_and_kept_out(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i), slug="a")
        self.put(i, hdr(i, subject='"Other"'), slug="b")
        recs, threads, orphans = rm.evaluate(self.review, self.repo)
        self.assertTrue(all("duplicate-id" in r.problems for r in recs))
        self.assertEqual(threads, [])
        self.assertEqual(len(orphans), 2)

    def test_unrelated_thread_stays_available(self):
        req1, req2 = self.request(1), self.request(2)
        i = f"REV-{DAY}-001"
        self.put(i, hdr(i, frm="REV", to="BLD", irt=req1, type_="review-findings", body="### XX-01 (required)\n",
                        refs=self.artifact(i, snapshot=False)))
        _, threads, _ = self.evaluate()
        self.assertTrue(threads[req1]["blocked_by"])
        self.assertEqual(threads[req2]["blocked_by"], [])
        self.assertEqual(threads[req2]["turn"], "REV")

    def test_reply_to_invalid_parent_changes_nothing(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, type_="review-request"))          # invalid: refs required
        j = f"REV-{DAY}-001"
        self.put(j, hdr(j, frm="REV", to="BLD", irt=i))
        recs, threads, _ = self.evaluate()
        self.assertIn("parent-invalid", recs[j].problems)
        self.assertEqual(threads, {})

    def test_scan_uses_only_stable_records(self):
        self.scan()
        i = f"BLD-{DAY}-001"
        p = self.put(i, hdr(i))
        def writer(_):
            p.write_bytes(hdr(i, subject='"Still being written"').encode())
        notes, _ = rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=writer)
        self.assertTrue(any(" UNSETTLED 1 file(s) in builder-to-reviewer" in n for n in notes))
        self.assertFalse(any(" NEW " in n for n in notes))
        self.assertNotIn(i, (self.runtime / "status.txt").read_text())
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 1)


# ---------- MB-03 restricted content ----------

class RestrictedContent(Base):
    def assert_absent(self):
        for p in self.runtime.iterdir():
            self.assertNotIn("someone", p.read_text(encoding="utf-8"), p.name)

    def test_marker_never_repeated_on_first_or_later_scans(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, subject=json.dumps(MARKER)))
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            rm.main(["--repo", str(self.repo), "scan", "--runtime", str(self.runtime), "--settle", "0"])
        self.assertNotIn("someone", out.getvalue())
        self.assert_absent()
        j = f"BLD-{DAY}-002"
        self.put(j, hdr(j, subject=json.dumps(MARKER)), slug=MARKER.replace("\\", "-").replace(":", "").lower()[:20])
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            rm.main(["--repo", str(self.repo), "scan", "--runtime", str(self.runtime), "--settle", "0"])
        self.assertNotIn("someone", out.getvalue())
        self.assertIn("INVALID", out.getvalue())
        self.assert_absent()

    def test_screen_variants(self):
        for s in ("C:\\Users\\x", "C:\\\\Users\\\\x", "d:/work/x", "/home/x/y", "/Users/x", "a\\AppData\\b"):
            self.assertTrue(rm.PRIVATE_PATH_RE.search(s), s)
        for s in ("https://developers.openai.com/codex", "http://example.com/a", "file: review/PROTOCOL.md",
                  "an OneDrive-synced folder", "ratio 3:1"):
            self.assertFalse(rm.PRIVATE_PATH_RE.search(s), s)

    def test_validate_and_status_do_not_echo(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, subject=json.dumps(MARKER)))
        for cmd in ("validate", "status"):
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                rm.main(["--repo", str(self.repo), cmd])
            self.assertNotIn("someone", out.getvalue(), cmd)
            self.assertIn("data-rule", out.getvalue(), cmd)


# ---------- MB-04 reference evidence ----------

class References(Base):
    def test_empty_refs_only_for_listed_types(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, type_="review-request"))
        recs, _, _ = self.evaluate()
        self.assertIn("refs-required", recs[i].problems)

    def test_working_tree_ref_needs_snapshot(self):
        i = f"BLD-{DAY}-001"
        ref = self.artifact(i).split("\n    snapshot:")[0]
        self.put(i, hdr(i, type_="review-request", refs=ref))
        recs, _, _ = self.evaluate()
        self.assertIn("ref1-snapshot-required", recs[i].problems)

    def test_snapshot_location_and_digest(self):
        i = f"BLD-{DAY}-001"
        ref = self.artifact("BLD-2026-12-22-999")
        self.put(i, hdr(i, type_="review-request", refs=ref))
        recs, _, _ = self.evaluate()
        self.assertIn("ref1-snapshot-location", recs[i].problems)
        j = f"BLD-{DAY}-002"
        ref = self.artifact(j, path="work/j.txt")
        (self.repo / f"review/snapshots/{j}/work/j.txt").write_bytes(b"tampered\n")
        self.put(j, hdr(j, type_="review-request", refs=ref))
        recs, _, _ = self.evaluate()
        self.assertIn("ref1-snapshot-digest", recs[j].problems)

    def test_base_snapshot_may_belong_to_an_earlier_message(self):
        req = self.request(1)
        f = self.findings(1, req)
        i = f"BLD-{DAY}-002"
        base = self.artifact(req, path="work/1.txt")
        revised = self.artifact(i, path="work/1.txt", content=b"revised\n", role="revised")
        self.put(i, hdr(i, type_="revision-complete", irt=f, refs=base + "\n    role: base" + revised))
        recs, _, _ = self.evaluate()
        self.assertEqual(recs[i].problems, [])

    def test_external_ref_shape_and_report(self):
        i = f"BLD-{DAY}-001"
        bad = '\n  - repo: owner/name\n    commit: working-tree\n    path: a.md\n    sha256: "' + "0" * 64 + '"'
        self.put(i, hdr(i, type_="review-request", refs=bad))
        j = f"BLD-{DAY}-002"
        good = '\n  - repo: owner/name\n    commit: ' + "a" * 40 + '\n    path: a.md\n    sha256: "' + "0" * 64 + '"'
        self.put(j, hdr(j, type_="review-request", refs=good))
        recs, _, _ = self.evaluate()
        self.assertIn("ref1-external-malformed", recs[i].problems)
        self.assertEqual(recs[j].problems, [])
        self.assertIn("ref1-external-not-verified-offline", recs[j].warnings)

    def test_bad_paths_and_commits(self):
        i = f"BLD-{DAY}-001"
        refs = ('\n  - path: /abs/a.md\n    commit: working-tree\n    sha256: "' + "0" * 64 + '"'
                '\n  - path: a.md\n    commit: main\n    sha256: "' + "0" * 64 + '"')
        self.put(i, hdr(i, type_="review-request", refs=refs))
        recs, _, _ = self.evaluate()
        self.assertIn("ref1-malformed", recs[i].problems)
        self.assertIn("ref2-bad-commit", recs[i].problems)

    def test_delivery_checks_live_source_against_snapshot(self):
        i = f"BLD-{DAY}-001"
        ref = self.artifact(i)
        (self.repo / "work/a.txt").write_bytes(b"changed after the snapshot\n")
        d = self.tmp / fname(i)
        d.write_bytes(hdr(i, type_="review-request", refs=ref).encode())
        r = rm.check_draft(self.review, self.repo, d, "builder-to-reviewer")
        self.assertIn("ref1-source-differs-from-snapshot", r.problems)

    def test_historical_record_keeps_its_exception(self):
        p = self.review / "builder-to-reviewer" / "2026-12-22-001-protocol-review-request.md"
        ref = '\n  - path: review/PROTOCOL.md\n    commit: working-tree\n    sha256: "' + "0" * 64 + '"'
        p.write_bytes(hdr("BLD-2026-12-22-001", type_="review-request", refs=ref, subject="Unquoted").encode())
        recs, _, _ = self.evaluate()
        r = recs["BLD-2026-12-22-001"]
        self.assertEqual(r.problems, [])
        self.assertIn("ref1-legacy-changed-no-snapshot", r.warnings)


# ---------- MB-05 malformed headers and cycles ----------

class Malformed(Base):
    def test_wrong_types_do_not_stop_a_scan(self):
        self.scan()
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i).replace("to: REV", "to: [REV, BLD]"))
        good = self.request(2)
        notes = self.scan()
        self.assertTrue(any(" INVALID " in n and "bad-to" in n for n in notes))
        self.assertTrue(any(f" NEW {good} " in n for n in notes))

    def test_string_requires_architect_and_unquoted_subject(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, requires='"true"', subject="Unquoted subject"))
        recs, _, _ = self.evaluate()
        self.assertIn("bad-requires_architect", recs[i].problems)
        j = f"BLD-{DAY}-002"
        self.put(j, hdr(j, subject="Unquoted subject"))
        recs, _, _ = self.evaluate()
        self.assertIn("unquoted-subject", recs[j].problems)

    def test_unparseable_header(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i, subject="a: b"))
        recs, _, orphans = self.evaluate()
        self.assertEqual(len(orphans), 1)
        self.assertIn("header-does-not-parse", orphans[0].problems)

    def test_self_reply_and_cycle(self):
        a, b, c = (f"BLD-{DAY}-001", f"REV-{DAY}-001", f"BLD-{DAY}-002")
        self.put(a, hdr(a, irt=a))
        self.put(b, hdr(b, frm="REV", to="BLD", irt=c))
        self.put(c, hdr(c, irt=b))
        recs, threads, _ = self.evaluate()
        self.assertIn("replies-to-itself", recs[a].problems)
        self.assertIn("reply-cycle", recs[b].problems)
        self.assertIn("reply-cycle", recs[c].problems)
        self.assertEqual(threads, {})

    def test_long_chain_stays_one_thread(self):
        prev = None
        for n in range(1, 151):
            frm = "BLD" if n % 2 else "REV"
            i = f"{frm}-{DAY}-{n:03d}"
            self.put(i, hdr(i, frm=frm, to="REV" if frm == "BLD" else "BLD", irt=prev))
            prev = i
        _, threads, _ = self.evaluate()
        self.assertEqual(len(threads), 1)
        self.assertEqual(len(next(iter(threads.values()))["messages"]), 150)


# ---------- MB-06 withdrawals ----------

class Withdrawals(Base):
    def test_withdrawn_decision_request_is_not_awaiting(self):
        d = f"BLD-{DAY}-001"
        self.put(d, hdr(d, to="ARCH", type_="decision-required", requires="true"))
        _, threads, _ = self.evaluate()
        self.assertEqual(threads[d]["awaiting_architect"], [d])
        w = f"BLD-{DAY}-002"
        self.put(w, hdr(w, to="ARCH", type_="withdrawn", irt=d))
        _, threads, _ = self.evaluate()
        self.assertEqual(threads[d]["awaiting_architect"], [])

    def test_withdrawn_clarification_leaves_request_open(self):
        req = self.request(1)
        c = f"REV-{DAY}-001"
        self.put(c, hdr(c, frm="REV", to="BLD", irt=req))
        w = f"REV-{DAY}-002"
        self.put(w, hdr(w, frm="REV", to="BLD", type_="withdrawn", irt=c))
        _, threads, _ = self.evaluate()
        t = threads[req]
        self.assertEqual(t["withdrawn"], [c])
        self.assertIsNone(t["ended"])
        self.assertEqual(t["turn"], "REV")

    def test_withdrawn_root_voids_open_findings(self):
        req = self.request(1)
        self.findings(1, req)
        w = f"BLD-{DAY}-002"
        self.put(w, hdr(w, type_="withdrawn", irt=req))
        _, threads, _ = self.evaluate()
        t = threads[req]
        self.assertEqual(t["ended"], "root withdrawn")
        self.assertEqual(t["findings_open"], [])
        self.assertEqual(t["findings_void"], ["XX-01", "XX-02"])


# ---------- MB-07 notifications across delays and ledger damage ----------

class Notifications(Base):
    def test_invalid_then_recovered_once_across_restarts(self):
        self.scan()
        i = f"BLD-{DAY}-001"
        ref = self.artifact(i, snapshot=False)
        self.put(i, hdr(i, type_="review-request", refs=ref))
        self.assertTrue(any(" INVALID " in n for n in self.scan()))
        snap = self.repo / f"review/snapshots/{i}/work/a.txt"
        snap.parent.mkdir(parents=True)
        snap.write_bytes(b"artifact\n")
        self.assertEqual(sum(" RECOVERED " in n for n in self.scan()), 1)
        self.assertEqual([n for n in self.scan() if i in n], [])

    def test_new_message_once_then_suppressed(self):
        self.scan()
        self.request(1)
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 1)
        self.assertEqual(sum(" NEW " in n for n in self.scan()), 0)

    def test_first_scan_replays_nothing(self):
        self.request(1)
        notes = self.scan()
        self.assertFalse(any(" NEW " in n for n in notes))
        self.assertTrue(any(" START " in n for n in notes))

    def test_damaged_ledger_is_kept_and_not_trusted(self):
        self.scan()
        (self.runtime / "ledger.json").write_text("{not json", encoding="utf-8")
        self.request(1)
        notes = self.scan()
        self.assertTrue(any(" RECOVERY-NEEDED " in n for n in notes))
        self.assertFalse(any(" NEW " in n or " START " in n for n in notes))
        kept = list(self.runtime.glob("ledger.damaged-*.json"))
        self.assertEqual(len(kept), 1)
        self.assertEqual(kept[0].read_text(encoding="utf-8"), "{not json")
        self.assertFalse((self.runtime / "ledger.json").exists())
        self.assertEqual(self.scan(), [])                       # still paused, no new baseline
        self.assertIn("RECOVERY NEEDED", (self.runtime / "status.txt").read_text())
        notes = self.scan(reseed=True)
        self.assertTrue(any(" START " in n for n in notes))
        self.assertEqual(len(list(self.runtime.glob("ledger.damaged-*.json"))), 1)

    def test_runtime_only_outside_review(self):
        self.scan()
        files = {p.relative_to(self.review).as_posix() for p in self.review.rglob("*") if p.is_file()}
        self.assertEqual(files, {"PROTOCOL.md"})
        self.assertEqual(rm.main(["--repo", str(self.repo), "scan", "--runtime", str(self.repo / "state")]), 2)


# ---------- MB-08 findings ----------

class Findings(Base):
    def test_heading_bullet_and_bold_styles(self):
        body = textwrap.dedent("""\
            ### Required corrections

            **EG-01 — First**

            Text mentioning FR-29 and another requirement, FR-45.

            ### AA-02 (required) Heading style

            ## Advisory findings

            - AA-03 (advisory) Bullet style
            **EG-04 — Under advisory**
            """)
        found, amb = rm.declared_findings(body)
        self.assertEqual(found, {"AA-02": "required", "AA-03": "advisory",
                                 "EG-01": "required", "EG-04": "advisory"})
        self.assertFalse(amb)

    def test_undeclared_ids_are_flagged_for_manual_review(self):
        found, amb = rm.declared_findings("Please look at XY-01 and XY-02.\n")
        self.assertEqual(found, {})
        self.assertTrue(amb)

    def test_bold_without_severity_section_is_ambiguous(self):
        found, amb = rm.declared_findings("**QQ-01 — No section**\n")
        self.assertEqual(found, {"QQ-01": "unspecified"})
        self.assertTrue(amb)

    def test_unreadable_id_beside_readable_ones_is_ambiguous(self):
        # REV-2026-12-24-016: `R9-03` beside two readable ids was dropped without a hold.
        for bad in ("- R9-03 (required)", "### R9-03 (required)", "- **R9-03** (advisory)", "## X-1 (required)"):
            found, amb = rm.declared_findings(f"### RV-01 (required)\n- RV-02 (advisory)\n{bad}\n")
            self.assertEqual(found, {"RV-01": "required", "RV-02": "advisory"}, bad)
            self.assertTrue(amb, bad)
        found, amb = rm.declared_findings("### RV-01 (required)\n- **RV-02** (advisory)\n")
        self.assertEqual(found, {"RV-01": "required", "RV-02": "advisory"})
        self.assertFalse(amb)

    def test_status_shows_only_declared_findings(self):
        req = self.request(1)
        self.findings(1, req, body="### Required corrections\n\n**EG-01 — A**\n\nKeep FR-29 as is.\n")
        _, threads, _ = self.evaluate()
        self.assertEqual(threads[req]["findings_open"], ["EG-01 (required)"])


# ---------- header-correction (§5) ----------

class Corrections(Base):
    def make(self, digest=None, fixed_id="REV-2026-12-22-001"):
        p = self.review / "reviewer-to-builder" / "2026-12-22-001-evidence-graph-reply-review-001.md"
        p.write_bytes(hdr("REV-2026-12-22-001", frm="REV", to="BLD", subject="Review: changes").encode())
        sha = digest or hashlib.sha256(p.read_bytes()).hexdigest()
        c = f"BLD-{DAY}-005"
        rel = "review/reviewer-to-builder/" + p.name
        snap = self.repo / f"review/snapshots/{c}/{rel}"
        snap.parent.mkdir(parents=True)
        snap.write_bytes(p.read_bytes())
        ref = (f"\n  - path: {rel}\n    commit: working-tree\n    sha256: \"{sha}\"\n"
               f"    snapshot: review/snapshots/{c}/{rel}")
        fixed = hdr(fixed_id, frm="REV", to="BLD", subject='"Review: changes"').split("---\n")[1]
        self.put(c, hdr(c, to="ALL", type_="header-correction", irt="REV-2026-12-22-001", refs=ref,
                        body="```yaml\n" + fixed + "```\n"))
        return c

    def test_correction_supplies_header(self):
        c = self.make()
        recs, threads, _ = self.evaluate()
        r = recs["REV-2026-12-22-001"]
        self.assertEqual(r.problems, [])
        self.assertEqual(r.corrected_by, c)
        self.assertEqual(recs[c].problems, [])
        self.assertEqual(threads["REV-2026-12-22-001"]["turn"], "BLD")

    def test_correction_binds_exact_bytes(self):
        c = self.make(digest="0" * 64)
        recs, _, orphans = self.evaluate()
        self.assertTrue(recs[c].problems)
        self.assertTrue(any("header-does-not-parse" in o.problems for o in orphans))

    def test_correction_id_must_match(self):
        c = self.make(fixed_id="REV-2026-12-22-009")
        recs, _, _ = self.evaluate()
        self.assertIn("correction-does-not-apply", recs[c].problems)


# ---------- MB-09 scanner lock ----------

class Lock(Base):
    def test_lock_excludes_regardless_of_age(self):
        a = rm.ScannerLock(self.runtime)
        self.assertTrue(a.acquire())
        os.utime(a.path, (0, 0))                      # a simulated long pause: the file looks ancient
        b = rm.ScannerLock(self.runtime)
        self.assertFalse(b.acquire())
        a.release()
        self.assertTrue(b.acquire())
        b.release()

    def test_lock_excludes_another_process(self):
        a = rm.ScannerLock(self.runtime)
        self.assertTrue(a.acquire())
        code = ("import sys; sys.path.insert(0, sys.argv[1]); import review_mailbox as rm; "
                "from pathlib import Path; sys.exit(0 if rm.ScannerLock(Path(sys.argv[2])).acquire() else 3)")
        out = subprocess.run([sys.executable, "-B", "-c", code, str(HERE), str(self.runtime)])
        self.assertEqual(out.returncode, 3)
        a.release()
        out = subprocess.run([sys.executable, "-B", "-c", code, str(HERE), str(self.runtime)])
        self.assertEqual(out.returncode, 0)


# ---------- MB-10 publication ----------

class Delivery(Base):
    def draft(self, id_, text):
        d = self.tmp / "drafts"
        d.mkdir(exist_ok=True)
        p = d / fname(id_)
        p.write_bytes(text.encode())
        return p

    def test_deliver_valid(self):
        i = f"BLD-{DAY}-001"
        p = self.draft(i, hdr(i))
        r = rm.deliver(self.review, self.repo, p, "builder-to-reviewer")
        self.assertEqual(r.problems, [])
        self.assertEqual((self.review / "builder-to-reviewer" / p.name).read_bytes(), p.read_bytes())
        self.assertEqual(rm.staging_leftovers(self.review), [])

    def test_never_overwrites(self):
        i = f"BLD-{DAY}-001"
        self.put(i, hdr(i))
        p = self.draft(i, hdr(i, subject='"Other"'))
        r = rm.deliver(self.review, self.repo, p, "builder-to-reviewer")
        self.assertIn("name-taken", r.problems)
        self.assertIn(b"A subject", (self.review / "builder-to-reviewer" / p.name).read_bytes())

    def test_refuses_invalid_and_wrong_folder(self):
        i = f"BLD-{DAY}-001"
        p = self.draft(i, hdr(i, type_="review-request"))
        self.assertIn("refs-required", rm.deliver(self.review, self.repo, p, "builder-to-reviewer").problems)
        p = self.draft(i, hdr(i))
        self.assertIn("sender-not-allowed-in-folder",
                      rm.deliver(self.review, self.repo, p, "reviewer-to-builder").problems)
        self.assertEqual(list((self.review / "builder-to-reviewer").iterdir()), [])

    def test_interrupted_write_leaves_nothing(self):
        i = f"BLD-{DAY}-001"
        p = self.draft(i, hdr(i))
        calls = []
        def failing(fd, data):
            if calls:
                raise OSError("disk full")
            calls.append(1)
            return os.write(fd, data[:10])
        r = rm.deliver(self.review, self.repo, p, "builder-to-reviewer", _write=failing)
        self.assertIn("write-failed", r.problems)
        self.assertEqual([x.name for x in (self.review / "builder-to-reviewer").iterdir()], [])

    def test_competing_delivery_keeps_the_first(self):
        i = f"BLD-{DAY}-001"
        p = self.draft(i, hdr(i, subject='"Second"'))
        target = self.review / "builder-to-reviewer" / p.name
        def racing(fd, data):
            if not target.exists():
                target.write_bytes(hdr(i, subject='"First"').encode())
            return os.write(fd, data)
        r = rm.deliver(self.review, self.repo, p, "builder-to-reviewer", _write=racing)
        self.assertIn("name-taken", r.problems)
        self.assertIn(b"First", target.read_bytes())
        self.assertEqual(rm.staging_leftovers(self.review), [])


# ---------- re-review REV-2026-12-23-002 ----------

class ReReview(Base):
    def ledger(self):
        return json.loads((self.runtime / "ledger.json").read_text(encoding="utf-8"))["records"]

    def status(self):
        return (self.runtime / "status.txt").read_text(encoding="utf-8")

    def scan2(self):
        return rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=lambda s: None)

    def one_required_closed(self):
        req = self.request(1)
        f1 = self.findings(1, req, body="### XX-01 (required) A\n")
        f2 = f"REV-{DAY}-002"
        self.put(f2, hdr(f2, frm="REV", to="BLD", type_="review-findings", irt=f1, closes="[XX-01]",
                         body="Closing XX-01.\n", refs=self.artifact(f2, path="work/r2.txt")))
        return req, f2

    # MB-01: acceptance judged against the final finding set
    def test_acceptance_that_reopens_is_premature_on_load(self):
        req, f2 = self.one_required_closed()
        a = f"REV-{DAY}-003"
        self.put(a, hdr(a, frm="REV", to="BLD", type_="review-accepted", irt=f2,
                        extra="reopens: [XX-01]\n", refs=self.artifact(a, path="work/r3.txt")))
        recs, threads, _ = self.evaluate()
        self.assertIn("premature-acceptance", recs[a].problems)
        self.assertIsNone(threads[req]["ended"])
        self.assertEqual(threads[req]["findings_closed"], ["XX-01"])

    def test_acceptance_that_reopens_is_refused_as_draft(self):
        _, f2 = self.one_required_closed()
        a = f"REV-{DAY}-003"
        ref = self.artifact(a, path="work/r3.txt")
        d = self.tmp / fname(a)
        d.write_bytes(hdr(a, frm="REV", to="BLD", type_="review-accepted", irt=f2,
                          extra="reopens: [XX-01]\n", refs=ref).encode())
        r = rm.check_draft(self.review, self.repo, d, "reviewer-to-builder")
        self.assertIn("premature-acceptance", r.problems)

    def test_acceptance_may_close_the_last_finding(self):
        req = self.request(1)
        f1 = self.findings(1, req, body="### XX-01 (required) A\n")
        a = f"REV-{DAY}-002"
        self.put(a, hdr(a, frm="REV", to="BLD", type_="review-accepted", irt=f1, closes="[XX-01]",
                        refs=self.artifact(a, path="work/r2.txt")))
        _, threads, _ = self.evaluate()
        self.assertEqual(threads[req]["ended"], "accepted")

    # MB-02: validity and breach decided before any effect
    def premature(self):
        req = self.request(1)
        f1 = self.findings(1, req)
        self.scan2()
        a = f"REV-{DAY}-002"
        self.put(a, hdr(a, frm="REV", to="BLD", type_="review-accepted", irt=f1,
                        refs=self.artifact(a, path="work/r2.txt")))
        return req, a

    def test_premature_acceptance_agrees_everywhere(self):
        req, a = self.premature()
        notes, pending = self.scan2()
        self.assertFalse(any(" NEW " in n for n in notes))
        self.assertTrue(any(f" INVALID {a}: " in n and "premature-acceptance" in n for n in notes))
        self.assertFalse(self.ledger()[a]["valid"])
        self.assertIn(f"{req}  [open, with BLD; BLOCKED]", self.status())
        self.assertEqual(pending, 1)

    def test_reply_to_premature_acceptance_has_no_effect(self):
        req, a = self.premature()
        b = f"REV-{DAY}-003"
        self.put(b, hdr(b, frm="REV", to="BLD", type_="review-accepted", irt=a, closes="[XX-01, XX-02]",
                        refs=self.artifact(b, path="work/r3.txt")))
        notes, pending = self.scan2()
        recs, threads, _ = self.evaluate()
        self.assertIn("parent-invalid", recs[b].problems)
        self.assertIsNone(threads[req]["ended"])
        self.assertNotIn("[accepted", self.status())
        self.assertFalse(self.ledger()[b]["valid"])
        self.assertEqual(pending, 1)

    def test_breach_is_found_before_a_withdrawal_applies(self):
        req = self.request(1)
        c = f"BLD-{DAY}-002"
        p = self.put(c, hdr(c, irt=req))
        self.scan2()
        p.write_bytes(hdr(c, type_="withdrawn", irt=req).encode())
        notes, pending = self.scan2()
        self.assertTrue(any(f" BREACH {c}:" in n for n in notes))
        _, threads, _ = rm.evaluate(self.review, self.repo, breached_rels=frozenset({f"builder-to-reviewer/{p.name}"}))
        [t] = threads
        self.assertIsNone(t["ended"])
        self.assertEqual(t["withdrawn"], [])
        self.assertIn("BLOCKED", self.status())
        self.assertNotIn("root withdrawn", self.status())
        self.assertEqual(pending, 1)

    def test_breach_keeps_original_ledger_digest(self):
        req = self.request(1)
        c = f"BLD-{DAY}-002"
        p = self.put(c, hdr(c, irt=req))
        self.scan2()
        original = self.ledger()[c]["sha256"]
        p.write_bytes(hdr(c, subject='"Edited"', irt=req).encode())
        self.scan2()
        self.assertEqual(self.ledger()[c]["sha256"], original)
        self.assertEqual(sum(" BREACH " in n for n in self.scan2()[0]), 0)    # reported once

    # MB-05: malformed values never reach a dictionary lookup
    def test_list_type_and_list_parent_fail_cleanly(self):
        self.scan2()
        good = self.request(1)
        x = f"BLD-{DAY}-002"
        self.put(x, hdr(x).replace("type: clarification", "type: [clarification]"))
        y = f"BLD-{DAY}-003"
        self.put(y, hdr(y, irt=f"[{good}]"))
        notes, _ = self.scan2()
        self.assertTrue(any(f" INVALID {x}: " in n and "bad-type" in n for n in notes))
        self.assertTrue(any(f" INVALID {y}: " in n and "bad-in_reply_to" in n for n in notes))
        self.assertTrue(any(f" NEW {good} " in n for n in notes))
        recs, threads, _ = self.evaluate()
        self.assertIn(good, threads)
        for cmd in ("validate", "status"):
            with contextlib.redirect_stdout(io.StringIO()):
                rm.main(["--repo", str(self.repo), cmd])

    def test_mapping_values_fail_cleanly(self):
        good = self.request(1)
        x = f"BLD-{DAY}-002"
        self.put(x, hdr(x).replace("from: BLD", "from: {a: 1}").replace("to: REV", "to: {b: 2}"))
        recs, threads, _ = self.evaluate()
        self.assertIn("bad-from", recs[x].problems)
        self.assertIn(good, threads)


# ---------- re-review REV-2026-12-23-004 (MB-02) ----------

class SameBytes(Base):
    def test_change_between_reads_never_takes_effect(self):
        req = self.request(1)
        c = f"BLD-{DAY}-002"
        p = self.put(c, hdr(c, irt=req))
        self.scan()
        original = json.loads((self.runtime / "ledger.json").read_text())["records"][c]["sha256"]
        real = rm.evaluate
        def sync_update(*a, **kw):            # a sync rewrites the file after the stability check
            p.write_bytes(hdr(c, type_="withdrawn", irt=req).encode())
            return real(*a, **kw)
        from unittest import mock
        with mock.patch.object(rm, "evaluate", sync_update):
            notes, pending = rm.scan_once(self.review, self.repo, self.runtime, settle=0, sleep=lambda s: None)
        status = (self.runtime / "status.txt").read_text()
        self.assertNotIn("root withdrawn", status)
        self.assertEqual(pending, 1)
        led = json.loads((self.runtime / "ledger.json").read_text())["records"]
        self.assertEqual(led[c]["sha256"], original)
        later = self.scan() + self.scan()
        self.assertEqual(sum(f" BREACH {c}:" in n for n in notes + later), 1)
        self.assertNotIn("root withdrawn", (self.runtime / "status.txt").read_text())
        self.assertEqual(json.loads((self.runtime / "ledger.json").read_text())["records"][c]["sha256"], original)


class DuplicateCorrection(Corrections):
    def test_duplicate_correction_supplies_no_header(self):
        c = self.make()
        self.put(c, hdr(c), slug="other")                  # a second holder of the correction's id
        good = self.request(1)
        recs, threads, orphans = rm.evaluate(self.review, self.repo)
        orig = [r for r in recs if r.folder == "reviewer-to-builder"][0]
        self.assertIsNone(orig.header)
        self.assertIsNone(orig.corrected_by)
        self.assertIn("header-does-not-parse", orig.problems)
        self.assertTrue(all("duplicate-id" in r.problems for r in recs if r.id == c))
        roots = {t["root"] for t in threads}
        self.assertNotIn("REV-2026-12-22-001", roots)
        self.assertIn(good, roots)
        notes = self.scan()
        status = (self.runtime / "status.txt").read_text()
        self.assertNotIn("REV-2026-12-22-001", status.split("INVALID")[0])
        self.assertIn(good, status)

    def test_correction_invalid_later_reverts_header(self):
        # The corrected header names a missing parent, so the original fails, the correction
        # (its reply) becomes parent-invalid, and the header it supplied is withdrawn.
        p = self.review / "reviewer-to-builder" / "2026-12-22-001-evidence-graph-reply-review-001.md"
        p.write_bytes(hdr("REV-2026-12-22-001", frm="REV", to="BLD", subject="Review: changes").encode())
        sha = hashlib.sha256(p.read_bytes()).hexdigest()
        c = f"BLD-{DAY}-005"
        rel = "review/reviewer-to-builder/" + p.name
        snap = self.repo / f"review/snapshots/{c}/{rel}"
        snap.parent.mkdir(parents=True)
        snap.write_bytes(p.read_bytes())
        ref = (f"\n  - path: {rel}\n    commit: working-tree\n    sha256: \"{sha}\"\n"
               f"    snapshot: review/snapshots/{c}/{rel}")
        fixed = hdr("REV-2026-12-22-001", frm="REV", to="BLD", irt="BLD-2026-12-22-099",
                    subject='"Review: changes"').split("---\n")[1]
        self.put(c, hdr(c, to="ALL", type_="header-correction", irt="REV-2026-12-22-001", refs=ref,
                        body="```yaml\n" + fixed + "```\n"))
        recs, threads, _ = rm.evaluate(self.review, self.repo)
        orig = [r for r in recs if r.folder == "reviewer-to-builder"][0]
        self.assertIsNone(orig.header)
        self.assertIn("correction-invalid", orig.problems)
        self.assertEqual(threads, [])


if __name__ == "__main__":
    unittest.main()
