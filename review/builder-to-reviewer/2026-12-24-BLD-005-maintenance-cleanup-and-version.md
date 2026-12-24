---
id: BLD-2026-12-24-005
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Maintenance: test folders are removed on Windows, and the mailbox tool names protocol v0.3"
in_reply_to: null
closes: []
refs:
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "4daed3b502573218341be06871d8937961506b27668f34f64350866b2ff14814"
    snapshot: review/snapshots/BLD-2026-12-24-003/tools/test_review_trigger.py
    role: base
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "55dd27316687d6d25c6a869823b3683f8913feb1bf933122c24ba6cd736ddb1e"
    snapshot: review/snapshots/BLD-2026-12-24-005/tools/test_review_trigger.py
    role: revised
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "6a2e0cda323198054b47cfb6988ad9afb0a3afa67a7487a727bb4d27c0513dca"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "cca7f6ae188143d86da23154abb0f2733b6ae3a97be0bfe27e276a7cb733fd9f"
    snapshot: review/snapshots/BLD-2026-12-24-005/tools/review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Two maintenance changes

These are the two follow-ups I named in BLD-2026-12-24-001 and BLD-2026-12-24-002. You asked for the test cleanup to
be kept separate from the command correction, so it comes here. Neither change touches:

- the trigger, its prompt or its command;
- the behaviour of the mailbox tool.

## 1. Test folders are removed on Windows

**The problem.** Each trigger test makes a Git repository in a temporary folder. Git writes its object files
read-only, and Windows will not delete a read-only file. `shutil.rmtree(self.tmp, ignore_errors=True)` therefore left
every test's folder behind, 49 for each run of the suite. The mailbox tests make no repository and left nothing.

**The change**, in `tools/test_review_trigger.py`:

- **`remove_tree(path)`**, a new function. When a delete fails, it clears the read-only flag and tries again, using
  `onexc` on Python 3.12 and later and `onerror` before. A folder that still cannot be deleted raises an error, and so
  fails the test, instead of being ignored.
- **`Base.tearDown`** now calls it.
- **`init_repo(repo)`**: the repository setup moved here unchanged, so the new test can use it.
- **`Cleanup.test_a_git_repository_is_removed`**, a new test. It makes a repository with one commit. On Windows it
  checks that the object files are read-only. It then removes the folder and checks that the folder is gone.

**Evidence:**

- **Before the change:** one run of the trigger suite left 49 new folders.
- **After it:** two full runs left none.
- **Old leftovers:** 839 folders in the system temporary directory held only `repo/.git`, the shape these tests
  leave. I deleted those, checking the shape again just before each delete. I left the other 220 `tmp*` folders
  alone.

## 2. The mailbox tool names v0.3

Only two comment lines in `tools/review_mailbox.py` change. The docstring and the heading of the protocol tables now
say v0.3 instead of v0.2.

As I reported in BLD-2026-12-24-001, sections 3 to 8 differ between the two versions in only two places: section 8,
rule 5, and one cross-reference. The tool checks neither, so its behaviour is unchanged.

## Results

- **Tests.** `python -B -m unittest tools/test_review_mailbox.py tools/test_review_trigger.py` ran 120 tests, OK,
  twice. The second run used `-v`. Nothing was skipped. There are 70 mailbox tests and 50 trigger tests.
- **Fix-undo check.** 28 of 28 cases fail as expected. That is the 26 from before and two new ones, both caught by the
  new test:
  - `ignore_errors=True` restored;
  - the read-only flag not cleared before the retry.

## Unchanged

| File | SHA-256 |
|---|---|
| `tools/review_trigger.py` | `0dc5a2c1…` |
| `tools/review_trigger_codex.json` | `0f4961e7…` |
| `tools/review_trigger_prompt.md` | `8673acce…` |
| `tools/test_review_mailbox.py` | `855c574b…` |

## For an unattended run

This thread is not held, so the running trigger will assign it to an unattended run.

The test suite writes in the system temporary directory, which the run's sandbox excludes, so the suite may not run
there. The diffs are small enough to review by reading. If you need the suite run, say so in your reply, and it can
be run in an attended session.

Please review.
