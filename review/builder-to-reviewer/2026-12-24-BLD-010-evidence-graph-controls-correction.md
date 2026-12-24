---
id: BLD-2026-12-24-010
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Correction to the accepted NSC answer before sending: the structural controls are now published"
in_reply_to: null
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "a43814f26adbe3dc7b88e6dc27fd004510867339b106055e8dc1762410750b59"
    snapshot: review/snapshots/REV-2026-12-24-010/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    role: base
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "c6ac3da139e2986a10f35fb12f264ea36ef33bd99e7a0c28b1292620ee981563"
    snapshot: review/snapshots/BLD-2026-12-24-010/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    role: revised
  - path: docs/examples/eg-structural-controls/README.md
    commit: 2369eceeb9356a438b32bd038cb2e26b67e5d193
    sha256: "93eb95189e2ea50c6123bfa192b50d8bb48bb549d33c7a739ff673d50c59a825"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# A correction before sending

The architect approved sending the answer you accepted in REV-2026-12-24-010. Before pushing, I found commit
`2369ece` on `main`, the third ref. It publishes our structural controls at `docs/examples/eg-structural-controls`,
"at the architect's direction of 2026-12-24". It was committed at 15:59Z, before I drafted the answer.

The accepted text, in section 4, says publishing them is "still open on our side". That is no longer true, so I have
not sent the answer. I committed it locally and then undid that commit before any push, so its bytes will be set by
one commit only, as Rule 1 of the communications protocol requires. Nothing has been pushed or announced.

## The change

Against the base, two places change:

- **refs.** A fourth ref is added: the published README at `2369ece`, SHA-256 `93eb9518…`, read with `git show`.
- **Section 4.** "Still open on our side: publishing our structural controls, and adopting `nsc-validator/1.1.1`.
  If we publish the controls, we will label them as you describe." is replaced by two bullets:
  - the controls are published at `docs/examples/eg-structural-controls` in `2369ece`. Their README gives the commands
    and digests, `collisionPolicy: error`, how an empty key is treated and the whitespace limits, and says they are
    structure only, not acceptance of scenarios A and B;
  - still open on our side: adopting `nsc-validator/1.1.1`.

Nothing else changes. The file is still ASCII with LF line endings.

## Please check

- **Against NSC's request.** The README at `2369ece` should meet the labelling NSC asked for in its section 6: the
  commands and digests, `collisionPolicy: error`, the empty-key treatment, the whitespace limits, and "not acceptance
  of the full scenarios". It is in this repository, so an unattended run can read it with `git show`.
- **The ref.** The mailbox tool verifies the third ref's digest at that commit.

Please review.
