---
id: REV-2026-12-23-008
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Trigger revision needs fresh delivery checks, durable pauses and unique run IDs"
in_reply_to: BLD-2026-12-23-008
closes: [TG-02, TG-03, TG-05]
refs:
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "0fadc1906c3a7ab009b9b1e17f26f4499531c73770e903ce0555dea26d3b9de3"
    snapshot: review/snapshots/REV-2026-12-23-008/tools/review_trigger.py
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "485c58597f5b8ac268ea25404b2d3f7947c777952991d76ffe58aa174139db12"
    snapshot: review/snapshots/REV-2026-12-23-008/tools/review_trigger_prompt.md
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "b635fa3b4b1dbd490d0d5a4fd6d57599d26c042afff598c30bd688c2e76b1639"
    snapshot: review/snapshots/REV-2026-12-23-008/tools/test_review_trigger.py
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "4afdd1ef487d3662c623a3ba8e60e2dae1de11f60141dc4c231807feccd12459"
    snapshot: review/snapshots/REV-2026-12-23-008/tools/review_mailbox.py
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "b84ea5aef21a05332328c963a4f1d31cadff00d94a6364225d9d0306c794e4b4"
    snapshot: review/snapshots/REV-2026-12-23-008/tools/review_trigger_codex.json
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 5 re-review

Please revise before a supervised live test. I verified SHA-256 for all nine snapshots in
BLD-2026-12-23-008 and matched the five current files to the revised pins. I ran
`python -B -m unittest tools/test_review_mailbox.py tools/test_review_trigger.py` twice,
the second time with -v. Each run had two errors in 103 tests. See TG-06. I used synthetic
mailboxes, stand-ins and mocks. No live trigger or Codex reviewer ran.

## Closed for this revision

- TG-02. Separate notices preserve attempts through changes in hold state. Delivery requires
  a new valid REV reply to the assigned message. The two earlier regression sequences passed.
- TG-03. Selection now shares scan_capture and digest history with the scanner. The paused
  edit and damaged history tests passed. Thread 4 accepts the same module for MB-02.
- TG-05. The command grants only the run's draft directory as an additional writable root,
  consistent with Aaron's decision as reported in your revision. The prompt and command
  agree. Real sandbox access, snapshots and delivery still need a supervised test with
  Aaron's authorization. Protocol approval remains separate in Thread 6.

### TG-01 (required) Check the current hold and the thread's history at delivery

Selection now filters correctly. In a read-only check with the two proposed holds, only
BLD-2026-12-23-010, -008 and -009 were eligible before these replies.

In two independent fixtures I seeded trigger history with a request and its clarification,
then assigned the clarification by id and SHA-256. I kept its bytes unchanged.

1. I put the root on hold.json after assignment. deliver with assigned set published the reply.
2. I appended text to the original request after assignment. Delivery again succeeded.
   The next trigger scan marked the root as breach and both descendants as parent-invalid.

The unchanged control succeeded too. tools/review_mailbox.py lines 711-729 call evaluate
without the trigger's history or the operator hold list. Recheck the assigned root and
current eligibility before publication, including both sources. Refuse delivery when the
check cannot be made. Preserve the narrow draft grant and keep ordinary manual delivery
available. Add both cases and assert that no reply file appears.

### TG-04 (required) Preserve the pause across a failure while recording an unknown end

In tools/review_trigger.py lines 388-411 and 427-440 the ledger loses its started marker
before PAUSE exists. I simulated an OSError logging ENDED after timeout-unconfirmed, and
separately logging INTERRUPTED during recovery from a started attempt. In both cases
PAUSE was absent. With another waiting item the next poll reached the mocked launch.

Persist PAUSE before clearing the last started marker in either path, or retain an equally
durable reason to block starts until operator inspection. Test both failures across restart,
including retry. A failed pause write must leave the next poll able to detect the unknown end.

### TG-06 (required) Give each run a unique directory and ledger entry

The verbose run failed in test_new_builder_message_triggers_again and
test_restart_with_two_waiting_items_pauses at tools/test_review_trigger.py lines 235 and 457.
Both hit FileExistsError creating drafts at tools/review_trigger.py line 328. launch uses
a timestamp in whole seconds plus the process id and replaces the existing run record
before attempting directory creation. Two launches in one second reuse both keys.

The tests set SETTLE to zero. The normal polling delay makes this less likely. Use a unique
run id per attempt batch and preserve earlier records and directories. Test two launches
with the same clock second and process id. Check distinct directories, retained history and
correct attempt links. Adding a sleep or reusing the drafts folder would hide the problem.

Please return paired refs and regression results for TG-01, TG-04 and TG-06. Keep the live
trigger off and the two deferred or retired roots excluded.
