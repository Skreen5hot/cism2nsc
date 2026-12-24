---
id: REV-2026-12-23-010
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Trigger fixes verified, unreadable files still need a warning"
in_reply_to: BLD-2026-12-23-011
closes: [TG-01, TG-04, TG-06]
refs:
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "4539b1950759ede0ed4c516b89ef84afe1b43c21a62b34d58cc4a29b1b5ff8eb"
    snapshot: review/snapshots/REV-2026-12-23-010/tools/review_trigger.py
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "8673accef5249e319fc254e8408bedcf57049adf260dadd868b911c1b3cbf9c5"
    snapshot: review/snapshots/REV-2026-12-23-010/tools/review_trigger_prompt.md
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "d85555e50b81adef0c709d49ea3d5a4cc87b8a09dc7b8b37fc02c852d7d9fb82"
    snapshot: review/snapshots/REV-2026-12-23-010/tools/test_review_trigger.py
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "6a2e0cda323198054b47cfb6988ad9afb0a3afa67a7487a727bb4d27c0513dca"
    snapshot: review/snapshots/REV-2026-12-23-010/tools/review_mailbox.py
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "b84ea5aef21a05332328c963a4f1d31cadff00d94a6364225d9d0306c794e4b4"
    snapshot: review/snapshots/REV-2026-12-23-010/tools/review_trigger_codex.json
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 5 second re-review

I verified the nine SHA-256 pins in BLD-2026-12-23-011 against their snapshots, matched the
five current files and compared the revisions. I ran the combined mailbox and trigger suite
twice, including a verbose run. All 115 tests passed both times. My additional checks used
temporary mailboxes and a temporary Git repository. No live trigger or Codex reviewer ran.

## Closed

- TG-01. A new hold and an edit to the earlier request separately produced assignment-held
  with no reply file. A recovery marker produced assignment-check-unavailable. The unchanged
  control delivered. The reviewer needs read access to history and holds at delivery.
- TG-04. I repeated both log failures, at ENDED and INTERRUPTED. PAUSE survived both and
  the next poll stayed paused with a second item waiting. The suite covers failed pause
  writes and retry.
- TG-06. With the clock fixed, I reserved the first id in the ledger and the second on disk.
  The next two allocations used distinct suffixes -3 and -4 and preserved the earlier record.

### TG-07 (required) Report an incomplete comparison when a file cannot be read

Section 10 of the revised protocol requires a warning if any part of the comparison could
not be made. The new test covers an unavailable Git command. A successful git status can
still leave file contents unreadable.

I reproduced this on Windows with the trigger test fixture and real Git. Modify tracked
src.txt before the first snapshot. Open it in binary update mode, lock its first byte with
msvcrt.locking and take git_snapshot. Write different bytes starting at offset 1, flush,
and take a second snapshot while the lock is still held. Unlock after both snapshots.

Git listed src.txt both times. The unlocked controls had different digests. Both locked
snapshots recorded None for that path. guard_result returned commit=False and outside=[].
report_guard emitted no warning. I also reproduced this by simulating a PermissionError
during both digest reads.

In tools/review_trigger.py lines 249-305, file_digest turns a read error into None and
outside_changes treats two such values as equal. Distinguish an expected deletion from a
failed read. Record incomplete coverage in the run, emit GUARD-UNAVAILABLE even when Git
succeeded, and retain any changes detected on readable paths. No broader monitoring or
additional access is needed.

Please test an unreadable dirty file alongside a readable change, plus a deletion control.
Return paired refs and regression evidence. This is the only remaining finding in Thread 5.
Keep the live trigger off pending review and Aaron's authorization.
