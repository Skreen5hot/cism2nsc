"""Tests for tools/review_data_check.py. Run: python -B -m unittest tools/test_review_data_check.py

Every repository here is a temporary one with synthetic files. Adapted from SDD's tests
(Skreen5hot/SemanticDataDictionary, tools/test_review_data_check.py), without its read-limit cases.
"""

import contextlib
import hashlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import review_data_check as dc  # noqa: E402
import review_mailbox as rm  # noqa: E402

MARKER = "C:\\Users\\someone\\private.txt"


class Repo:
    def __init__(self, root: Path):
        self.root = root
        subprocess.run(["git", "init", "-q", str(root)], check=True)
        subprocess.run(["git", "-C", str(root), "config", "core.autocrlf", "false"], check=True)

    def write(self, rel: str, data, add: bool = True):
        p = self.root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data.encode("utf-8") if isinstance(data, str) else data)
        if add:
            subprocess.run(["git", "-C", str(self.root), "add", "--", rel], check=True)
        return p


class ReviewDataCheckTest(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.repo = Repo(Path(self._tmp.name))

    def tearDown(self):
        self._tmp.cleanup()

    def failed(self, **kw):
        return dc.check(self.repo.root, **kw)["failed"]

    def run_main(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = dc.main(["--repo", str(self.repo.root), *args])
        return code, out.getvalue()

    # --- the pattern -------------------------------------------------------------------------------------------

    def test_clean_files_pass(self):
        self.repo.write("review/snapshots/X/spec.md", "Runs were made in a scratch folder outside the repository.\n")
        self.assertEqual(self.run_main()[0], 0)

    def test_private_paths_fail(self):
        texts = [MARKER, "C:/Users/x/y", "C:\\\\Users\\\\x", "/home/x/y", "/Users/x", "a\\AppData\\b",
                 "file:///C:/work/x", "OneDrive/Documents"]
        for i, text in enumerate(texts):
            self.repo.write(f"review/f{i}.md", f"see {text}\n")
        r = dc.check(self.repo.root)
        self.assertEqual(r["screened"], len(texts))
        self.assertEqual(len(r["failed"]), len(texts))

    def test_output_names_the_file_never_the_text(self):
        self.repo.write("review/a.md", f"path {MARKER}\n")
        code, out = self.run_main()
        self.assertEqual(code, 1)
        self.assertIn("private-path  review/a.md  (index)", out)
        self.assertNotIn("someone", out)
        self.assertNotIn("Users", out)

    def test_urls_and_environment_variables_pass(self):
        self.repo.write("review/a.md", "https://github.com/x/y and $env:LOCALAPPDATA\\nscgen-review-trigger and "
                        "%LOCALAPPDATA%\\Programs and $env:USERPROFILE\\.vscode\n")
        self.assertEqual(self.run_main()[0], 0)

    def test_a_path_after_an_environment_variable_is_still_found(self):
        # SDD's RV-03: removing the variable outright joined a word to the drive letter and hid the path.
        text = "word$env:TEMP\\" + "C:\\Users\\someone\\x"
        self.assertTrue(dc.PRIVATE_PATH_RE.search(text))
        self.assertTrue(dc.private_path_in(text))
        self.assertTrue(dc.private_path_in("x%TEMP%\\C:/Users/someone/x"))
        self.assertFalse(dc.private_path_in("word$env:TEMP\\folder"))

    def test_the_pattern_is_the_mailbox_pattern(self):
        self.assertIs(dc.PRIVATE_PATH_RE, rm.PRIVATE_PATH_RE)

    # --- encodings ---------------------------------------------------------------------------------------------

    def test_utf16_text_is_screened(self):
        self.repo.write("review/bom.log", b"\xff\xfe" + f"see {MARKER}\r\n".encode("utf-16-le"))
        self.repo.write("review/nobom.log", f"see {MARKER}\r\n".encode("utf-16-le"))
        self.repo.write("review/be.log", b"\xfe\xff" + f"see {MARKER}\n".encode("utf-16-be"))
        self.assertEqual(sorted(p for p, _ in self.failed()), ["review/be.log", "review/bom.log", "review/nobom.log"])

    def test_binary_files_are_reported_not_screened(self):
        self.repo.write("review/a.bin", b"\x89PNG\0\x01\x02" + MARKER.encode())
        r = dc.check(self.repo.root)
        self.assertEqual(r["failed"], [])
        self.assertEqual(r["binary"], [("review/a.bin", "index")])
        self.assertIn("binary, not screened  review/a.bin", self.run_main()[1])

    # --- what is screened --------------------------------------------------------------------------------------

    def test_only_review_is_screened(self):
        self.repo.write("tools/x.py", f"# {MARKER}\n")
        self.repo.write("reviewer/x.md", f"{MARKER}\n")
        self.assertEqual(self.failed(untracked=True), [])

    def test_staged_bytes_are_screened_when_the_working_copy_is_clean(self):
        p = self.repo.write("review/a.md", f"{MARKER}\n")
        p.write_text("clean now\n", encoding="utf-8")                  # only the working copy changes
        self.assertEqual(self.failed(), [("review/a.md", "index")])

    def test_working_copy_is_screened_when_it_differs_from_the_index(self):
        p = self.repo.write("review/a.md", "clean\n")
        p.write_text(f"{MARKER}\n", encoding="utf-8")
        self.assertEqual(self.failed(), [("review/a.md", "working-tree")])

    def test_staged_file_missing_from_the_working_copy_is_screened(self):
        p = self.repo.write("review/a.md", f"{MARKER}\n")
        p.unlink()
        self.assertEqual(self.failed(), [("review/a.md", "index")])

    def test_untracked_files_need_the_flag(self):
        self.repo.write("review/new.md", f"{MARKER}\n", add=False)
        self.assertEqual(self.failed(), [])
        self.assertEqual(self.failed(untracked=True), [("review/new.md", "untracked")])

    def test_ignored_files_are_not_screened(self):
        self.repo.write(".gitignore", "*.tmp\n")
        self.repo.write("review/a.tmp", f"{MARKER}\n", add=False)
        self.assertEqual(self.failed(untracked=True), [])

    # --- the exceptions list -----------------------------------------------------------------------------------

    def excepted_file(self):
        p = self.repo.write("review/snapshots/X/tools/review_mailbox.py", f"# {MARKER}\n")
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        self.repo.write(dc.DEFAULT_EXCEPTIONS,
                        json.dumps({"files": {"review/snapshots/X/tools/review_mailbox.py": digest}}), add=False)
        return p

    def test_an_excepted_file_passes_only_while_unchanged(self):
        p = self.excepted_file()
        code, out = self.run_main()
        self.assertEqual(code, 0)
        self.assertIn("1 excepted version(s) unchanged", out)
        p.write_text(f"# {MARKER}\nmore\n", encoding="utf-8")
        self.assertEqual(self.run_main()[0], 1)

    def test_an_exception_covers_only_its_own_path(self):
        self.excepted_file()
        p = self.repo.root / "review/snapshots/X/tools/review_mailbox.py"
        self.repo.write("review/snapshots/Y/tools/review_mailbox.py", p.read_bytes())   # the same bytes elsewhere
        self.assertEqual(self.run_main()[0], 1)

    def test_a_staged_change_is_not_hidden_by_restoring_the_working_copy(self):
        p = self.excepted_file()
        original = p.read_bytes()
        self.repo.write("review/snapshots/X/tools/review_mailbox.py", f"# {MARKER}\nchanged\n")   # staged
        p.write_bytes(original)                                                             # working copy restored
        self.assertEqual(self.failed(exceptions=dc.load_exceptions(self.repo.root / dc.DEFAULT_EXCEPTIONS)),
                         [("review/snapshots/X/tools/review_mailbox.py", "index")])

    def test_a_malformed_exceptions_list_is_a_usage_error(self):
        for bad in ({"files": ["review/a.md"]}, ["review/a.md"], {"files": {"review/a.md": 1}}):
            with self.subTest(bad=bad):
                self.repo.write(dc.DEFAULT_EXCEPTIONS, json.dumps(bad), add=False)
                self.assertEqual(self.run_main()[0], 2)

    # --- the repository's own exceptions list ------------------------------------------------------------------

    def test_the_repository_list_names_only_snapshots_that_hold_the_pattern_or_test_markers(self):
        # Each exception is a snapshot of a file that holds the pattern's own text (the mailbox tool) or synthetic
        # markers (the tests of the mailbox and of this screen).
        own = Path(__file__).resolve().parent.parent / dc.DEFAULT_EXCEPTIONS
        for rel, digest in dc.load_exceptions(own).items():
            with self.subTest(rel=rel):
                self.assertRegex(rel, r"^review/snapshots/[A-Z]{3,4}-\d{4}-\d{2}-\d{2}-\d{3}/tools/"
                                      r"(review_mailbox|test_review_mailbox|test_review_data_check)\.py$")
                self.assertRegex(digest, r"^[0-9a-f]{64}$")


if __name__ == "__main__":
    unittest.main()
