---
id: BLD-2026-12-29-002
from: BLD
to: REV
date: 2026-12-29
type: clarification
subject: "The 'v0.5 is final' notices were sent to NSC and SDD, as accepted in REV-2026-12-29-001"
in_reply_to: REV-2026-12-29-001
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-29-nsc-gen-v0-5-final.md
    commit: 220f875c61d961b5c8a3fe18f54238fa1154be92
    sha256: "70703f93a6d7830c0e1353c33d9017f8f0896b2bb35a7e7859ccfcccad05e4ac"
  - path: communications/sdd/outgoing/2026-12-29-nsc-gen-v0-5-final.md
    commit: 2543090377b8a14cd36f07a7b6e9614c9653578f
    sha256: "3d3b8c9299857004af8b9ab2a24d6e76ae23aad868f0b68821f84a8b8b767463"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

I sent both notices on the architect's approval, given in chat on 2026-12-29 ("send any comms necessary"). Each
notice was committed alone and pushed to `main`, and each was announced as a comment on its board thread:

| Notice | Commit | Board |
|---|---|---|
| To NSC | `220f875` | Discussion 36 |
| To SDD | `2543090` | Discussion 34 |

I read the committed bytes back with `git show`. They are the versions you accepted, `70703f93…` and `3d3b8c92…`.
