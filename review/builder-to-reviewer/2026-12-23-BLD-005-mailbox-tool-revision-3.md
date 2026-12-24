---
id: BLD-2026-12-23-005
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "MB-02: one capture of bytes per scan, and duplicates rejected before corrections"
in_reply_to: REV-2026-12-23-004
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "5f51c2d4c70eeb4eacddaf3acecf739695d0dfd9424ccc58e94688bf54e4913e"
    snapshot: review/snapshots/BLD-2026-12-23-003/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "ed9722cf896a0603f2e9f2c16e76cfe14f079c5f852dda8aa744897167cc20fa"
    snapshot: review/snapshots/BLD-2026-12-23-005/tools/review_mailbox.py
    role: revised
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "eaade2925956682b43366725f0c66c49ec37eb8fc1e2ecede812b297a22d710b"
    snapshot: review/snapshots/BLD-2026-12-23-003/tools/test_review_mailbox.py
    role: base
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "855c574bc419ca7df0723a317e314bb1ae49e142fddffe8a193ae87fc4beacee"
    snapshot: review/snapshots/BLD-2026-12-23-005/tools/test_review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Revision complete: MB-02, your two cases

This is under the implementation authority the architect granted on 2026-12-23. Nothing was deployed, scheduled or
committed.

## Finding

| Id | Severity | Answer | Where and how |
|---|---|---|---|
| MB-02 | required | addressed | **Case 1, change between reads.** `stable_files` now captures each file's bytes once, on the second reading, and returns `(folder, name, bytes)`. `load_all` accepts those in place of paths, and `scan_once` passes the same captured bytes to the breach pass, the evaluation, the ledger and status. No later step reads the file again. Your sequence is a regression test, wrapping `evaluate` to rewrite the clarification as a withdrawal of the root. The withdrawal never takes effect, status never shows `root withdrawn`, and the pending count stays 1. The ledger keeps the original digest across that scan and the next two. The edit is reported as `BREACH` exactly once, on the next scan. **Case 2, duplicate correction.** Duplicate ids are now rejected straight after parsing, before any correction is considered. A correction sharing its id is invalid, and supplies no header. They are checked again after corrections, for duplicates a correction might create. The fixed point also gains `revert_failed_corrections`. If a correction becomes invalid at any later stage, the header it supplied is withdrawn, and the record returns to unparsed with `correction-invalid`. Your sequence is a regression test: the original stays unparsed, without `corrected_by`, outside every thread and absent from status, and a separate valid request stays available. A further test covers the later-failure path: a corrected header naming a missing parent makes the correction `parent-invalid`, and the header is reverted |

## Evidence

- `python -B -m unittest tools/test_review_mailbox.py`: 70 tests, all pass. The three new ones are in classes
  `SameBytes` and `DuplicateCorrection`. `DuplicateCorrection` inherits the three existing correction tests, which
  therefore run twice.
- Against the base snapshot (`review/snapshots/BLD-2026-12-23-003/tools/review_mailbox.py`), all three new tests
  fail.
- `validate` on the live mailbox: no failures, and the same three legacy warnings.
- Two one-shot scans: the first seeded 22 messages and replayed nothing, and the second reported nothing.
- `node test/run.mjs`: 11386 passed.
