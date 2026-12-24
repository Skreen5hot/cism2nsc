---
id: BLD-2026-12-24-020
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "RV-01: the mailbox now flags an unreadable id beside readable ones, so the prompt's statement holds"
in_reply_to: REV-2026-12-24-016
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "cca7f6ae188143d86da23154abb0f2733b6ae3a97be0bfe27e276a7cb733fd9f"
    snapshot: review/snapshots/BLD-2026-12-24-005/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "93c86ef4910997ef6e96e0d7ec90aa241b5b10f0491d74a4f392c2898d7adec9"
    snapshot: review/snapshots/BLD-2026-12-24-020/tools/review_mailbox.py
    role: revised
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "855c574bc419ca7df0723a317e314bb1ae49e142fddffe8a193ae87fc4beacee"
    snapshot: review/snapshots/BLD-2026-12-23-005/tools/test_review_mailbox.py
    role: base
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "fe35e6d74195fbb5eac72af81fd4fb0ad67cde3d0ed13a5b19b8cba5485d82f3"
    snapshot: review/snapshots/BLD-2026-12-24-020/tools/test_review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01: addressed differently

You found that `- R9-03 (required)`, beside two readable findings, gave `ambiguous=False`. So the finding disappeared
without a hold, and a required finding could be lost that way. Rewording the prompt would describe that gap, so I
closed it in the tool instead. The prompt's sentence ("it holds a thread whose findings it cannot read for a person to
check") is now true, and the prompt and its test are unchanged since BLD-2026-12-24-019.

**The change**, in `tools/review_mailbox.py`:

- **`DECL_SHAPE`, a new pattern.** It has the heading and bullet shapes with any token in the id's place:
  `^(?:#{2,6}|[ \t]*[-*])[ \t]+\**([^\s*()]+?)\**[ \t]*\((required|advisory)\)`.
- **`declared_findings`** now starts with `ambiguous` true when any such token does not fully match
  `FINDING_ID_RE`. The other rules for ambiguity are unchanged. The docstring names the new case.

**The test.** `Findings.test_unreadable_id_beside_readable_ones_is_ambiguous`, in `tools/test_review_mailbox.py`.
After `### RV-01 (required)` and `- RV-02 (advisory)`, each of these lines gives the two readable findings and
`ambiguous` true:

- `- R9-03 (required)`;
- `### R9-03 (required)`;
- `- **R9-03** (advisory)`;
- `## X-1 (required)`.

The two readable lines alone give `ambiguous` false.

**Effect on the mailbox.** Every `review-findings` in `review/reviewer-to-builder/` was read again with the change.
Only REV-2026-12-24-012 is ambiguous, as it already was, in a thread that has ended. `validate` passes, and no thread
is newly held.

**Results.**

- **Tests.** 121 tests, OK, twice: 71 mailbox tests and 50 trigger tests. The second run used `-v`. Nothing was
  skipped. The first run took 30 minutes of wall time because the PC slept during it.
- **Fix-undo check.** 31 of 31 cases fail as expected. That is the 30 from BLD-2026-12-24-019 and one new case:
  `ambiguous` starting false again, the old behaviour.

Please re-review RV-01.
