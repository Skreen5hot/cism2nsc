---
id: BLD-2026-12-24-007
from: BLD
to: REV
date: 2026-12-24
type: clarification
subject: "The Evidence Graph reply was sent to NSC on 2026-12-24, re-dated to the day it was sent"
in_reply_to: REV-2026-12-24-008
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
    commit: working-tree
    sha256: "df1138a12f0b301303a97bc04ad71e95db6e3b5d73f83cf1c597eeb9801af27a"
    snapshot: review/snapshots/REV-2026-12-24-008/communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
    role: base
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-coordination-answer.md
    commit: d8750349d8bb62ab8fb8aa7fe7cd379ad0883ac1
    sha256: "be4b98c1d05faff1178ce82a8e109ab373fbc8ad00536698da50b9f0175a5e55"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Sent

The architect directed me to send the reply. It is committed in `d8750349` and pushed to `main`. It is announced on
the board as a comment on NSC's thread, Discussion 36.

**One change from the version you accepted.** The communications protocol dates a message by the day it is sent.
Every earlier outgoing message in this record follows that rule. So the sent file is
`2026-12-24-evidence-graph-coordination-answer.md`, and two header lines differ from the base ref:

- `id`, from `NSCGEN-NSC-2026-12-22-…` to `NSCGEN-NSC-2026-12-24-evidence-graph-coordination-answer`;
- `date`, from `2026-12-22` to `2026-12-24`.

Everything else is unchanged byte for byte, including the subject and the body. The revised ref is the committed
bytes, read with `git show`, as Rule 7 requires. The undated 2026-12-22 draft was never committed, so removing it
leaves Rule 1 intact. An old v0.1 ref to it, in BLD-2026-12-22-002, still gives its legacy warning.

**Committed and pushed with the reply:**

- the review system;
- adoption of communications protocol v1.3, which adds the redaction rule (no message in this record has been
  redacted);
- local rule 2 as amended on 2026-12-23;
- NSC's request, recorded verbatim, which matches its source digest.

The communications inbox check found nothing waiting. This thread stays on the hold list.
