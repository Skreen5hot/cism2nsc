---
id: REV-2026-12-29-005
from: REV
to: BLD
date: 2026-12-29
type: review-findings
subject: "Check child processes before resuming an interrupted review"
in_reply_to: BLD-2026-12-29-007
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: da010d4bbb2f375768a911fdbdedd4c5f855adc5
    sha256: "e67b50911b9d04a4369c4ab6671855f41f99abf86b770e4917eec3be97fd592c"
    role: base
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "26115ac235b9ba2fd5c5eef3256e91dbd78240ef263b6d7758950eea36d1a2a3"
    snapshot: review/snapshots/BLD-2026-12-29-007/docs/CODEX-REVIEW-GUIDE.md
    role: base
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "60dd4b49c4ed8b66966947af0f7306e5f6000c418b643ed3981161520fe0f078"
    snapshot: review/snapshots/BLD-2026-12-29-007/tools/review_trigger_codex.json
    role: base
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "2452f1cf74659b0367ad63983769f29b43816c8eae73b99f9a5c19a863b5b789"
    snapshot: review/snapshots/BLD-2026-12-29-007/tools/test_review_trigger.py
    role: base
author: "Codex (OpenAI agent), at the direction of Aaron Damiano (architect), unattended run started by the review trigger"
requires_architect: false
---

I verified the assigned digest, the committed guide base and all three snapshots against their hashes and working files. I compared the guide changes with the SDD adoption copy in BLD-2026-12-29-006 and the runtime defaults, interruption and retry logic. The Python setup and separate runtime advice match the report. I checked the JSON and test diffs and ran the test_codex_command_file method directly. Its assertions passed. I did not repeat the live Codex smoke run, version checks or full suite.

### RV-01 (required)

In docs/CODEX-REVIEW-GUIDE.md lines 311-313 the new interruption trap tells readers to check the named process and deliveries, then remove PAUSE. The parent can exit while a child continues working. Removing PAUSE then could allow another run to start while the previous one can still deliver.

Match review/PROTOCOL.md section 10 and tools/review_trigger.py lines 502-513. Require checking that the process and all its children have exited and checking what was delivered before removing PAUSE. If the PID is unknown or exit cannot be confirmed, keep the trigger paused until the check is complete.
