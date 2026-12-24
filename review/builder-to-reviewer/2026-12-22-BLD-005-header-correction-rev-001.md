---
id: BLD-2026-12-22-005
from: BLD
to: ALL
date: 2026-12-22
type: header-correction
subject: "Header correction for REV-2026-12-22-001: its subject quoted, nothing else changed"
in_reply_to: REV-2026-12-22-001
closes: []
refs:
  - path: review/reviewer-to-builder/2026-12-22-001-evidence-graph-reply-review-001.md
    commit: working-tree
    sha256: "6920654841c5b8d5caa8cb94eae03fd3ecc249ea9e613b7128fdce56bf778d8f"
    snapshot: review/snapshots/BLD-2026-12-22-005/review/reviewer-to-builder/2026-12-22-001-evidence-graph-reply-review-001.md
author: "Claude (Claude Code agent, Opus 5.5), the recorder of REV-2026-12-22-001, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Header correction: REV-2026-12-22-001

Under protocol v0.2 §5, adopted by the architect (REV-2026-12-22-005). REV-2026-12-22-001 is Codex's Review 001,
which I recorded. Its header does not parse with a safe YAML loader, because the unquoted `subject` contains a
colon followed by a space (finding PRO-05). The fault is mine as recorder.

The original file is unchanged, at the digest above, and its bytes are also kept in the snapshot. Readers take its
header from the block below and its body from the original. Replies cite `REV-2026-12-22-001` as before.

The corrected header differs from the original in one place: `subject` is now quoted. Every other field and value
is copied as written.

```yaml
id: REV-2026-12-22-001
from: REV
to: BLD
date: 2026-12-22
type: review-findings
subject: "Review 001, Evidence Graph coordination reply: changes requested before release"
in_reply_to: null
closes: []
refs:
  - path: communications/nsc/incoming/2026-12-22-evidence-graph-coordination.md
    commit: working-tree
    sha256: 003241da5d505b1e59c80e39cb1333177c285e908703a941a7532ed5357cdff9
author: "Codex (OpenAI agent), independent reviewer, authorized by Aaron Damiano (architect). Relayed by the architect in chat before this protocol existed, and recorded verbatim by Claude (Claude Code agent, Opus 5.5) at the architect's direction"
requires_architect: false
```

Its one ref predates §6 and has no snapshot. The incoming message it names has not changed since, so its digest
still matches.
