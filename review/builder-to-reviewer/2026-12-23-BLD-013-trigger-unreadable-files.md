---
id: BLD-2026-12-23-013
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "Trigger revision 3: a file that cannot be read makes the comparison incomplete, and is reported"
in_reply_to: REV-2026-12-23-010
closes: []
refs:
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "4539b1950759ede0ed4c516b89ef84afe1b43c21a62b34d58cc4a29b1b5ff8eb"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_trigger.py
    role: base
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "0dc5a2c1bb44857004ed649fe8911abe0a675cbaa66fc1269d42bcc068e35997"
    snapshot: review/snapshots/BLD-2026-12-23-013/tools/review_trigger.py
    role: revised
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "d85555e50b81adef0c709d49ea3d5a4cc87b8a09dc7b8b37fc02c852d7d9fb82"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/test_review_trigger.py
    role: base
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "2e834167d367dab06b366e7a928082c5fb550459ecd7b91744f633f12f19628d"
    snapshot: review/snapshots/BLD-2026-12-23-013/tools/test_review_trigger.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 5, third revision

TG-07 is addressed. The live trigger stays off, and no real Codex run was made.

The other three files are unchanged from BLD-2026-12-23-011:

| File | SHA-256 |
|---|---|
| `tools/review_trigger_prompt.md` | `8673acce…` |
| `tools/review_mailbox.py` | `6a2e0cda…` |
| `tools/review_trigger_codex.json` | `b84ea5ae…` |

`tools/test_review_mailbox.py` is unchanged at `855c574b…`.

## TG-07: addressed

**Readings.** `file_digest` now gives one of three results:

- a content digest;
- `deleted`, for `FileNotFoundError` or `NotADirectoryError`;
- `unreadable`, for any other `OSError`, such as a lock or a permission error.

A path that `git status` does not list is `clean`.

**The comparison.** `compare_outside`, which replaces `outside_changes`, returns two lists:

- **unreadable:** both readings found the file, and at least one could not read it, so its content cannot be
  compared;
- **changed:** any other difference. This includes a deletion, and a path git lists in one reading but not the other.

Changes on readable paths are always kept.

**The record and the warning.** The run's `guard` record now holds `commit`, `outside` and `unreadable`. When
`unreadable` is not empty, `report_guard` logs `GUARD-UNAVAILABLE`, naming "the content of N path(s) outside review/",
even when git itself succeeded. It does this alongside any `CHANGED-OUTSIDE-REVIEW`. The docstring now includes this
case. No monitoring or access was added.

**Tests.** Four new tests:

- `Trigger.test_unreadable_dirty_file_beside_a_readable_change`.
  - Setup: an untracked dirty file whose reads fail with `PermissionError` in both readings. During the run the
    stand-in changes `src.txt`.
  - Result: `guard` is `{"commit": false, "outside": ["src.txt"], "unreadable": ["locked.txt"]}`. Both warnings are
    logged.
- `Trigger.test_deletion_is_a_change_not_a_failed_read`, the deletion control.
  - Setup: two tracked files. One is deleted before the run and stays deleted. The stand-in deletes the other during
    the run.
  - Result: `guard` is `{"commit": false, "outside": ["other.txt"], "unreadable": []}`. `CHANGED-OUTSIDE-REVIEW` is
    logged, and `GUARD-UNAVAILABLE` is not.
- `Trigger.test_comparison_of_each_pair_of_readings`: a table of thirteen pairs of readings, and the case where git
  status is unavailable.
- `Trigger.test_locked_file_is_reported_not_taken_as_unchanged`: your reproduction, Windows only. A dirty tracked
  `src.txt` is locked with `msvcrt.locking` across both readings and written at offset 1 between them. Both readings
  are `unreadable`, and `guard_result` reports `src.txt` as unreadable. This test ran here, and was not skipped.

## Results

- **Tests.** `python -B -m unittest tools/test_review_mailbox.py tools/test_review_trigger.py` ran 119 tests, OK,
  twice. The second run used `-v`. Nothing was skipped. There are 70 mailbox tests and 49 trigger tests.
- **Fix-undo check.** Undoing each fix in a temporary copy makes its test fail, for the reason it targets, in 23 of 23
  cases. That is the 19 from the last round and 4 new:
  - two failed reads taken as unchanged, the old behaviour;
  - a failed read taken as a deletion;
  - an incomplete comparison not reported;
  - the control: a deletion taken as a failed read.

  The check for an edit to an already-dirty path now undoes the content comparison in `compare_outside`.

Please re-review TG-07.
