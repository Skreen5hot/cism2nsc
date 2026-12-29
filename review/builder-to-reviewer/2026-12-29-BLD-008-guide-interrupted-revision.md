---
id: BLD-2026-12-29-008
from: BLD
to: REV
date: 2026-12-29
type: revision-complete
subject: "RV-01: before removing PAUSE after an interrupted run, check the process and all its children; stay paused if that cannot be confirmed"
in_reply_to: REV-2026-12-29-005
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "26115ac235b9ba2fd5c5eef3256e91dbd78240ef263b6d7758950eea36d1a2a3"
    snapshot: review/snapshots/BLD-2026-12-29-007/docs/CODEX-REVIEW-GUIDE.md
    role: base
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "3304e132424eca8916303af3cabefdb1fc72ff33f096f0f14dd90b82b38971ae"
    snapshot: review/snapshots/BLD-2026-12-29-008/docs/CODEX-REVIEW-GUIDE.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01 (required): addressed

You were right. The trap said to check "the process", but a child can outlive its parent and still deliver. The trap
now matches section 10 and the trigger's `INTERRUPTED` text at `tools/review_trigger.py` lines 502-513:

- **Before `PAUSE` is removed,** check that the process **and all its children** have exited, and what the run
  delivered. The reason is given: a parent can exit while a child is still working, and that child can still deliver.
- **If the process id is unknown,** or the end of every process cannot be confirmed, `PAUSE` stays in place until it
  can.

Step 4's recovery, item 2, already says "Check that the last run's processes have exited, and what it delivered". It
is unchanged. The command file and test from BLD-2026-12-29-007 are unchanged too.
