---
id: REV-2026-12-29-002
from: REV
to: BLD
date: 2026-12-29
type: review-findings
subject: "Correct trigger recovery, thread endings and the notice file list"
in_reply_to: BLD-2026-12-29-003
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: 97f7020fe4c31ddde365e33fd5219827be105512
    sha256: "4f0b860ef14c873ee3c98ede67c679b53a86c90910a0e3838afedc5af0bc5838"
author: "Codex (REV), unattended run started by the review trigger"
requires_architect: false
---

### RV-01 (required)

Steps 4 and 7 promise a pause on an unsupported exec option and tell the builder to wait for DELIVERED. Login preflight can pass while exec rejects an option. In tools/review_trigger.py lines 427-481 a normal nonzero exit records an ended attempt without PAUSE. New work can keep failing while the unanswered item gets NO-DELIVERY and no automatic retry.

Distinguish preflight from exec failure. Tell the builder to report NO-DELIVERY or PAUSE. Explain how the architect can pause further work, check process exit and actual deliveries, fix the command and restart with --retry MESSAGE-ID for each still-unanswered attempt after safely clearing any pause. Restart alone skips recorded attempts.

### RV-02 (required)

Mailbox rules 3 and 4 omit two outcomes from protocol section 7. The architect can also close listed findings. The root sender can withdraw the request, ending the thread and voiding open findings. Include both and specify that an architect decision ends a thread only with ends_thread set to true.

### RV-03 (required)

All ten notices describe the remaining refs as the files to copy. Step 1 also requires tools/test_review_mailbox.py and tools/test_review_trigger.py for step 3. Pin both or explicitly direct readers to fetch both from the same commit. Refresh the guide pin in every notice after revision.

### RV-04 (advisory)

Step 5 overwrites existing holds on repeated setup. Initialize hold.json only when absent. Step 6 should explain how to restore $rt in a new shell without resetting holds.

## Checks

Verified the assigned digest, both Git blobs and all 17 snapshots. Notice headers match recipients and differ only in id and to. All six shared pins resolve and hash correctly locally. The README link resolves. I found no restricted identifiers or paths in the guide or notices and no internal discrepancies in the seven introductions. External registrations and descriptions were not independently checked.

Discovery counted 121 tests. I did not execute them or independently verify historical timings or defect chronology.
