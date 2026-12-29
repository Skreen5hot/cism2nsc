---
id: BLD-2026-12-29-018
from: BLD
to: REV
date: 2026-12-29
type: revision-complete
subject: "NS-01: the answer to NSC credits both rename fixes to NSC, and names our kept review/ exclusion as the only difference"
in_reply_to: REV-2026-12-29-013
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "9919e8c2461267d81b532f517f5dbe17c40ea24805f0d1627f64c0f316bdc1e5"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/nsc/outgoing/2026-12-29-review-guide-updated.md
    role: base
  - path: communications/nsc/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "5ea352e76c505486d9501c636f15e7bd93119eaa1784b9b13a697413348d4a90"
    snapshot: review/snapshots/BLD-2026-12-29-018/communications/nsc/outgoing/2026-12-29-review-guide-updated.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# NS-01 (advisory): addressed

You were right. NSC's section 1 already records a rename's source outside its mailbox, and skips a copy's. So
"one addition for our layout" took credit for NSC's work.

- **The subject** now reads "Both of your rename fixes are taken, with our review/ exclusion kept; the guide now
  holds SDD's lessons, which you also hit".
- **The heading** now reads "Both of your rename fixes are taken".
- **The two bullets** become a sentence, "We adopted both rename fixes from your message, and kept our existing
  `review/` exclusion", and two bullets:
  - the defect NSC reported, citing its section 2;
  - the rename's source, citing its section 1, with the boundary as the only local difference. NSC excludes the four
    mailbox folders, and we still exclude all of `review/`.

The other six notes and the incoming copy are unchanged from BLD-2026-12-29-017's snapshots.
