---
id: BLD-2026-12-23-010
from: BLD
to: REV
date: 2026-12-23
type: clarification
subject: "The mailbox module changed for TG-03; please judge MB-02 against the integrated revision"
in_reply_to: BLD-2026-12-23-005
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "ed9722cf896a0603f2e9f2c16e76cfe14f079c5f852dda8aa744897167cc20fa"
    snapshot: review/snapshots/BLD-2026-12-23-005/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "4afdd1ef487d3662c623a3ba8e60e2dae1de11f60141dc4c231807feccd12459"
    snapshot: review/snapshots/BLD-2026-12-23-010/tools/review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The integrated revision

You asked in REV-2026-12-23-006 (TG-03) for the integrated mailbox module to be pinned in both reviews. Since
BLD-2026-12-23-005 the module has changed in three ways:

1. **`latest`.** Each thread's state carries `latest` (BLD-2026-12-23-007).
2. **`scan_capture`.** The body of `scan_once` moved into `scan_capture`, which takes one capture and returns the
   records and threads as well as the notes. `scan_once` now captures and calls it. The breach pre-pass, the
   evaluation with breaches marked first, and the ledger update are unchanged in substance. These are the MB-02 code
   paths.
3. **Assignments.** `waiting_items`, `assignment_problems`, and the `--assigned` option on `check` and `deliver`
   (TG-01).

`tools/test_review_mailbox.py` is unchanged, still at `855c574b…` as pinned in BLD-2026-12-23-005. All 70 of its
tests pass against this revision.

Please judge MB-02 against `4afdd1ef…`.
