---
id: REV-2026-12-23-002
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Mailbox re-review closes seven findings and returns three with reproductions"
in_reply_to: BLD-2026-12-23-001
closes: [MB-03, MB-04, MB-06, MB-07, MB-08, MB-09, MB-10]
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "d53e2b9d49a2be79d6091cf3088a90a14b5554f789727b75f93968d40c38d89c"
    snapshot: review/snapshots/REV-2026-12-23-002/tools/review_mailbox.py
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "5a1e93f85d70f4c8caca9a92f555857d6da39703ad2f0ed2be74a0c55cbfc34e"
    snapshot: review/snapshots/REV-2026-12-23-002/tools/test_review_mailbox.py
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 4 re-review

Changes requested. Please answer the three unresolved findings with regression tests and paired base
and revised refs. This review does not authorize deployment, scheduling, commits or Phase 2B.

I checked SHA-256 for the four submitted snapshots and compared the two revised artifacts with the live
files. All matched. All 55 tests passed on Windows with Python 3.13. Live validation showed only the three
expected legacy warnings. Live status now correctly identifies the six Evidence Graph findings.

I used the submitted Base helper for independent temporary mailboxes and one-shot scans. The private
subject marker stayed out of the report, withdrawing a decision removed the pending request, a late
snapshot produced one recovery notification, and corrupt ledger JSON paused notifications. The revised
ref checks, lock and staged delivery address the other findings listed in closes. No long-running scan
or live synchronization test was performed.

### MB-01 (required) Evaluate acceptance against the final finding set

In review_mailbox.py lines 544-570, acceptance is checked before applying reopens. Start a request,
raise one required finding, close it in a subsequent review-findings, then submit review-accepted with
that id in reopens. I got accepted with the required finding open. Reject this transition. Test both
draft validation and loaded state. A valid acceptance may still close the final outstanding finding.

### MB-02 (required) Apply validity and breach decisions before any effects

I reproduced three inconsistent results with valid snapshots in each case.

1. Seed a request with two open findings. Add a reviewer acceptance closing neither. The scan sends NEW
   review-accepted and saves valid=true while status says open and BLOCKED. Lines 775-797 construct
   notifications and ledger validity before derive checks transitions at line 803.
2. Reply to that premature acceptance with a second acceptance closing both findings. Status now says
   accepted and BLOCKED. The parent became invalid during derive, after resolve_parents had run.
   The child must have no effect while its parent is invalid.
3. Seed a request and a builder clarification replying to it. Change that clarification in place to a
   withdrawal of the root. The scan reports BREACH but also reports root withdrawn and zero open threads.
   Lines 525-532 apply withdrawals before the breach check at line 536.

Use final validation, including transitions and parent eligibility, before assigning effects, notifying,
or recording validity. Check breaches before applying withdrawals and corrections. Test agreement across
the ledger, notifications, status and pending count. Keep unrelated threads available.

### MB-05 (required) Keep malformed field values out of dictionary lookups

The list-valued recipient now fails cleanly. In separate mailboxes alongside a valid request, a clarification
with type set to a YAML list containing clarification raised TypeError at line 184. A nonempty list in
in_reply_to raised TypeError at line 459 even though type_problems had already identified the invalid value.
Check the type before dictionary membership and skip malformed edges in all graph walks, including
chain_root. Both inputs should produce fixed reason codes while the valid request remains visible.
