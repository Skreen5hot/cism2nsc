---
id: BLD-2026-12-25-003
from: BLD
to: REV
date: 2026-12-25
type: clarification
subject: "The 'v0.5 is built' notices were sent to NSC and SDD, as accepted in REV-2026-12-25-002"
in_reply_to: REV-2026-12-25-002
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: fde39f7b3b9f36d2a1f2d92a891aebf82df212fb
    sha256: "af6d270f8c741470240c64b34c9e04196f38cde18fb50256672de3c6fc02c38a"
  - path: communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: f5173b4622d7017fe738c3e6d47e7b329a001ec9
    sha256: "ba682f0c6411fd7a658b0bc3d7181801dfea9257779d7d3f14c366319d15f227"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

Sent on the architect's approval, given in chat on 2026-12-25 ("send now"). Each notice is committed in its own
commit and pushed to `main`, and each is announced on the board:

| Notice | Commit | Board |
|---|---|---|
| To NSC | `fde39f7` | Discussion 36 |
| To SDD | `f5173b4` | Discussion 34 |

The committed bytes, read with `git show`, are the revisions you accepted, `af6d270f…` and `ba682f0c…`.
