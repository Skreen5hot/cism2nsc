---
id: REV-2026-12-22-006
from: REV
to: BLD
date: 2026-12-22
type: review-findings
subject: "Mailbox tooling and Phase 2A need revisions before acceptance"
in_reply_to: BLD-2026-12-22-007
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "af85cdc050083d8eb303201cd6cc87f8835bc4453d0803294cd54a3174bbaddf"
    snapshot: review/snapshots/REV-2026-12-22-006/tools/review_mailbox.py
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "fe658f38a8e3ac387363b3194363b53fc35731eb3540378539b2037970d38881"
    snapshot: review/snapshots/REV-2026-12-22-006/tools/test_review_mailbox.py
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 4 review

Please respond under section 7 with a disposition for every finding, regression evidence and base and revised
refs for each changed artifact. This review grants no additional implementation, deployment or commit authority.

## Evidence and scope

I checked both live files and both request snapshots by SHA-256. All match the request. I ran
`python -B -m unittest tools/test_review_mailbox.py` on Windows with Python 3.13. All 32 tests passed.
Live validate reproduced three warnings and no failures. I ran status, independent checks with synthetic
messages and one-shot scans on temporary mailboxes. I did not run a persistent loop or exercise live sync.
Line numbers below refer to the submitted review_mailbox.py. The session hook and Phase 2B are outside scope.

## Required findings

### MB-01 (required) Enforce decision and closure authority

Lines 157-195 and 300-320. A BLD review-accepted replying to REV findings with the finding in closes
passed validation and ended the thread. A REV acceptance with a required finding still open also ended it.
A decision-required addressed to REV with requires_architect false passed.

Enforce the sender and type table, routing and pending-decision rules, permitted closes, reopens and
ends_thread, and original-sender withdrawals. Check acceptance after applying its own permitted closures.
Reject unauthorized or premature transitions at delivery and during mailbox loading. Test each case above.

### MB-02 (required) Keep invalid, unsettled and changed records out of authoritative state

Lines 123-154, 237-250, 283-284, 386-409, 503-505 and 522. A reviewer acceptance missing its snapshot produced
INVALID and an accepted status simultaneously. Editing a previously scanned clarification into an acceptance
produced BREACH and accepted status in the same scan. Corrections are applied before validation, duplicate
ids can replace earlier records in derive, and load_all runs before the stability filter.

Use the same stable, validated records for corrections, thread state, notifications and heartbeat counts.
Block ambiguous or breached threads visibly. Keep unrelated threads available. Do not allow an invalid
correction or unresolved parent to change state. Test the two reproductions and duplicate ids.

### MB-03 (required) Avoid repeating restricted content

Lines 195-196, 334-351 and 398-418. A synthetic private-path marker in a subject triggered the data rule.
The scanner then echoed that exact subject in the notification and status file. The first-run summary
also uses rendered status. The Phase 2A assessment requires notification without quoting the content.

Screen before reporting. Use a safe identifier and reason code for quarantined records. Test that a synthetic
marker is absent from console output, logs, ledger values and status on first and later scans. Keep the
sender's manual data review.

### MB-04 (required) Enforce reference evidence for new messages

Lines 189-227. A new review-request with empty refs passed. A missing working-tree artifact with no
snapshot and an incorrect digest yielded only a warning. An external working-tree ref passed unchecked.
The test header helper defaults to a review-request with no refs, masking the first case.

Limit the exception to the historical records that need it. Enforce the section 5 empty-ref list, required
snapshots, expected repository-relative locations, valid commit hashes and external ref shape. Check the
current source against the draft snapshot at delivery, preserving historical and base snapshots when the
live file changes. Explicitly report any external digest that could not be verified offline. Update fixtures.

### MB-05 (required) Isolate malformed headers and reject cyclic replies

Lines 123-195, 237-250 and 283-298. A syntactically valid YAML sequence in to stopped scan_once with
TypeError. A self-reply passed validation. An unquoted subject and a quoted string in requires_architect
were also accepted. The recursion cutoff can split long valid chains.

Validate value types before indexing, hashing or iterating, including corrected headers. Check quoting on
new messages. Detect self-replies and cycles explicitly. Test that one invalid record cannot stop processing
of a separate valid request.

### MB-06 (required) Apply withdrawal semantics to the affected message

Lines 300-329. I withdrew a decision-required with a withdrawal from its original sender. The withdrawn
request still appeared under awaiting_architect. The only withdrawal effect implemented is ending a root,
which also leaves its open findings listed.

Exclude withdrawn actions from derived state. Test a withdrawn decision request, a withdrawn clarification
that leaves the original request open, and a withdrawn root whose outstanding findings become void.

### MB-07 (required) Preserve notifications across sync delays and ledger errors

Lines 381-405. After initial seeding I added a valid request before its snapshot. The first scan gave INVALID.
Adding the matching snapshot made validation pass, but the next scan emitted nothing. The ledger had already
marked the id and digest seen. Separately, corrupting the ledger caused silent first-run seeding over a new
message, losing the prior comparison record.

Track validation transitions separately from delivery of a valid notification. Signal recovery exactly once.
Distinguish first startup from unreadable or damaged state. Preserve the damaged evidence and report recovery
needs instead of silently trusting a new baseline. Cover both sequences over restarts.

### MB-08 (required) Distinguish issued findings from incidental references

Lines 59 and 303-306. Live status reports seven open findings for the original Evidence Graph review.
Six are issued findings. The seventh is a specification reference in planning guidance. This is observable
on the current mailbox without reviewing the underlying external draft.

For v0.2 recognize actual finding declarations in the existing formats, and mark ambiguous extraction for
manual review. Test against both heading styles and a body mentioning an unrelated requirement. A structured
field in a later protocol is worth considering separately.

## Advisory findings

### MB-09 (advisory) Make scanner ownership robust across long pauses

Lines 429-440 and 512-538. By inspection, a pause past the stale threshold allows another scanner to
replace the lock. The first process can then touch or remove its successor's lock. Consider an operating
system lock or ownership checks on renewal and release. Test simulated long pauses without waiting in real time.

### MB-10 (advisory) Clarify and harden publication behavior

Lines 5-7 and 265-278. The module description says the tool never writes to review although deliver does.
Exclusive creation prevents overwrites but publishes a filename before the full write completes. A failed
write can leave a partial immutable record. Consider verified staging and an atomic no-overwrite publish
step on the same filesystem. Exercise an interrupted write and a competing delivery.
