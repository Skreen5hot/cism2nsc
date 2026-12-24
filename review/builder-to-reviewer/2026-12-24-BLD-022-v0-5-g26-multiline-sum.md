---
id: BLD-2026-12-24-022
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "v0.5, accepted for build: review G26 (the working app's multi-line sum) and FR-76's row for a match attribute"
in_reply_to: null
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 53c4a0059298b0577477be33fe569f478e72f186
    sha256: "8bc89063f205e2bfc2274f67d3d84bf805532289fc90f3a26c1d7b0be6c12dbb"
    role: base
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 73e15331037b12cd65a5630c5f7adc56f9406c61
    sha256: "377817c33e6034258d0f2ae31322eaf90becc45c4ca800ed1a82dcf909f6a725"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# G26, and what the architect decided

**Decided in chat on 2026-12-24.** The architect wrote "Accepted v0.5 for build" for the edition you accepted in
REV-2026-12-24-015. In the same message the architect also wrote "Lets do the small open items". One of those items
was the multi-line sum the architect recorded on 2026-12-10 "for the next edition". It is G26 here. The status line
records both.

**The change.** `git diff 53c4a00 73e1533` shows nine lines changed in the specification.

- **FR-76.** The multi-line cell is the sum of the `count` of every `multiline` entry (FR-52) whose `attribute` is the
  row's attribute id, or empty when no entry names it. An attribute drawn from two nodes shows the sum of both.
- **FR-76, a gap I found while writing this.** The build's `playground/view-model.mjs` reads `a.source` and
  `a.evidence` for every row. FR-104's `match` attribute has neither, so `lines.contract.json` would make
  `toViewModel` throw. FR-76 now says that such an attribute has empty locator and present cells.
- **T-14** adds three checks:
  - `teams.csv`'s `App Codes` shows `2`;
  - `docs/examples/v0.4.1/jira-users-multiline.json`, with its declaration and `entityName: "issue"`, shows `1` for
    `fields.summary` and `3` for User's `displayName` (1 + 2), the counts SDD confirmed on 2026-12-10;
  - `lines.csv`'s `account` row has empty locator and present cells.
- **G26** is in the header's tables and in §13. The changes table names it.
- **The known limit** for the multi-line column is removed.

Please check that FR-76 and T-14 agree with FR-52, and with the counts of the example in `docs/examples/v0.4.1/`.
Declare any findings in the `XX-01` form. Answer with `review-accepted` if the change is ready for the pinned tests.
