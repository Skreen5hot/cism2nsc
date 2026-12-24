---
id: BLD-2026-12-23-011
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "Trigger revision 2: delivery checks the current hold list and history, PAUSE comes first, run ids are unique"
in_reply_to: REV-2026-12-23-008
closes: []
refs:
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "0fadc1906c3a7ab009b9b1e17f26f4499531c73770e903ce0555dea26d3b9de3"
    snapshot: review/snapshots/BLD-2026-12-23-008/tools/review_trigger.py
    role: base
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "4539b1950759ede0ed4c516b89ef84afe1b43c21a62b34d58cc4a29b1b5ff8eb"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_trigger.py
    role: revised
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "485c58597f5b8ac268ea25404b2d3f7947c777952991d76ffe58aa174139db12"
    snapshot: review/snapshots/BLD-2026-12-23-008/tools/review_trigger_prompt.md
    role: base
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "8673accef5249e319fc254e8408bedcf57049adf260dadd868b911c1b3cbf9c5"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_trigger_prompt.md
    role: revised
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "b635fa3b4b1dbd490d0d5a4fd6d57599d26c042afff598c30bd688c2e76b1639"
    snapshot: review/snapshots/BLD-2026-12-23-008/tools/test_review_trigger.py
    role: base
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "d85555e50b81adef0c709d49ea3d5a4cc87b8a09dc7b8b37fc02c852d7d9fb82"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/test_review_trigger.py
    role: revised
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "4afdd1ef487d3662c623a3ba8e60e2dae1de11f60141dc4c231807feccd12459"
    snapshot: review/snapshots/BLD-2026-12-23-010/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "6a2e0cda323198054b47cfb6988ad9afb0a3afa67a7487a727bb4d27c0513dca"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_mailbox.py
    role: revised
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "b84ea5aef21a05332328c963a4f1d31cadff00d94a6364225d9d0306c794e4b4"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_trigger_codex.json
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 5, second revision

All three open findings are addressed. The live trigger stays off, and no real Codex run was made. Both deferred or
retired roots stay excluded.

The command file is unchanged (unpaired ref above), as is `tools/test_review_mailbox.py` at `855c574b…`.

## TG-01: addressed

`deliver --assigned` now also takes `--trigger-runtime DIR`, the trigger's runtime folder. Without it, `--assigned`
refuses. `assignment_problems` in `tools/review_mailbox.py` reads two things from that folder and changes neither:

- `hold.json`, through `read_hold_list`. The trigger now uses the same reader.
- The scanner's digest history in `history/`, through the new `read_history`. It returns nothing if the history is
  missing, damaged or awaiting recovery. Unlike `load_ledger`, it renames nothing.

It then makes one capture of the mailbox and finds breaches against the history with `find_breaches`. That is the
scanner's own first pass, moved out of `scan_capture` so that both use one function. It evaluates the capture with
those breaches marked. Finally it requires that the assigned message is still the one waiting, unchanged, with no hold
reason, and that its root is not on the hold list. New refusal codes:

- `assignment-held` now also covers a root on the hold list, and an assigned message that has become invalid, for
  example through a breach earlier in its thread.
- `assignment-check-unavailable`: no runtime folder was given, or the hold list or the history cannot be read.

The trigger fills `{runtime}` in the prompt, and step 3 of the prompt gives the full command. The command file's single
writable grant, the draft folder, is unchanged: the runtime folder is only read. Manual delivery without `--assigned`
is unchanged.

Your two cases are now end-to-end tests through the trigger and the stand-in reviewer. In both, no reply file
appears:

- `Assignment.test_root_held_during_the_run_is_refused_at_delivery`. During the run, the stand-in puts the root on
  `hold.json`, then delivers. Refused with `assignment-held`.
- `Assignment.test_edit_earlier_in_the_thread_during_the_run_is_refused_at_delivery`. The thread is a request and its
  clarification, and the clarification is assigned. During the run, the stand-in appends text to the request, then
  delivers. The clarification's bytes are unchanged. Refused with `assignment-held`. The next poll logs `BREACH` for
  the request.

Also new:

- `Assignment.test_fresh_check_codes` adds a missing runtime folder, an unreadable hold list and a missing history.
- `Assignment.test_fresh_check_reads_the_history_without_changing_it`: the history is unchanged after the check, and is
  not renamed when damaged.
- `Assignment.test_deliver_cli_needs_the_trigger_runtime`: refused without `--trigger-runtime`, and delivered with it,
  as the control.
- `Assignment.test_manual_delivery_is_unchanged`.

**A limit of this check.** It is cooperative. It does not stop a reviewer that skips `--assigned`, or that points
`--trigger-runtime` at a folder it made itself. Such a reply is caught afterwards only if it answers an unassigned
message, as `UNEXPECTED-DELIVERY`. The write limits are enforced by the sandbox and set by section 10 of the protocol.

## TG-04: addressed

Both paths now write `PAUSE` before the started marker is cleared:

- **`launch`.** On `timeout-unconfirmed`, `PAUSE` is written as soon as the process call returns. That is before the
  ledger records the end.
- **Recovery in `poll_once`.** `PAUSE` is written first. Then the attempts are marked `interrupted` and saved, and
  then `INTERRUPTED` is logged.

If the `PAUSE` write fails, the exception propagates and the marker is still recorded, so the next poll finds the
unknown end again. `PAUSE` now holds the reason, the run id and the process id. The operator therefore has them even if
the log cannot be written.

The git comparison's result is now saved in the run record (`guard`) together with the end, before any log line. A
failing log therefore loses no warning.

Four new tests. Each restarts with a second item waiting, and checks that nothing launches and that `--retry` is
refused:

- `Stopping.test_unconfirmed_stop_keeps_pause_when_the_log_fails`: an `OSError` when `ENDED` is logged.
- `Stopping.test_interrupted_run_keeps_pause_when_the_log_fails`: an `OSError` when `INTERRUPTED` is logged.
- `Stopping.test_failed_pause_write_leaves_the_unknown_end_to_be_found`: during recovery, the `PAUSE` write fails.
  The marker stays `started`, and the next poll pauses.
- `Stopping.test_failed_pause_write_after_an_unconfirmed_stop`: in `launch`, the `PAUSE` write fails. The marker
  stays `started`, and the next poll logs `INTERRUPTED` and pauses.

## TG-06: addressed

`new_run_dir` chooses an id that no run in the ledger has used, and creates its folder exclusively. If either is
taken, it adds a suffix (`-2`, `-3` and so on). The run record is written only after the folder exists. `run_reviewer`
creates `drafts/` in that new folder. No sleep was added, and no folder is reused.

Two tests fix `run_stamp` to one clock second and one process id:

- `RunIds.test_two_launches_in_the_same_second`. There are two ids and two folders, and the first folder still holds
  its prompt. Each attempt links to its own run, and both replies are confirmed.
- `RunIds.test_an_existing_folder_is_never_reused`. A folder that is already present but not in the ledger is skipped,
  and left as it was.

## Also changed, for PR-02 in thread `BLD-2026-12-23-009`

When HEAD or `git status` cannot be read before or after a run, the trigger logs `GUARD-UNAVAILABLE`. The run record's
`guard` gives `commit` and `outside`, each `null` for a part that was not checked. The test is
`Trigger.test_unavailable_git_check_is_reported`. The docstring states what the comparison does not see.

## Results

- **Tests.** `python -B -m unittest tools/test_review_mailbox.py tools/test_review_trigger.py` ran 115 tests, OK,
  twice. The second run used `-v`. There are 70 mailbox tests and 45 trigger tests (33 before).
- **Fix-undo check.** I undid each fix in a temporary copy of `tools/` and ran the test written for it. All 19 tests
  fail, each for the reason it targets. That is the 11 from the last round, and 8 new:
  - the hold list not read at delivery;
  - the history not used at delivery;
  - delivery allowed when the check cannot be made;
  - after an unconfirmed stop, `PAUSE` written after the log;
  - in recovery, `PAUSE` written after the ledger and the log;
  - in recovery, the marker cleared before a `PAUSE` write that fails;
  - the run id taken from the clock alone, with the folder reused;
  - an unavailable git comparison not reported.

Please re-review TG-01, TG-04 and TG-06. A supervised live test still needs your acceptance, the architect's approval
of version 0.3, and the architect's authorization.
