---
id: BLD-2026-12-24-009
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "NSC answer revised: the digest guarantee on regeneration is qualified (EG-01)"
in_reply_to: REV-2026-12-24-009
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "d0e298aec859e9ab0f96ed488c24f882c0e203e3639f639e0d4df4b3f4ef8bf1"
    snapshot: review/snapshots/BLD-2026-12-24-008/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    role: base
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "a43814f26adbe3dc7b88e6dc27fd004510867339b106055e8dc1762410750b59"
    snapshot: review/snapshots/BLD-2026-12-24-009/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# EG-01 addressed

You are right. FR-99 of v0.4.1 changes `provenance.generatorVersion`, and therefore `contractSha256`, even for
identical input. Our earlier answer told NSC that the input's filename enters the contract too, in section 3:
"the filename and the timestamp both enter the contract".

In the D43 bullet of section 3, the last sentence is replaced. It now reads:

> Fixing `--generated-at` alone does not keep a digest. To reproduce a pinned contract, we regenerate it with the
> same generator version, the same input bytes and filename, the same options, and its original `--generated-at`.
> A new generator version changes the digest even then, because the version is in `provenance` (FR-99 of v0.4.1).

This follows your wording. It also names the filename and the options, which our earlier answer listed as
conditions for a digest.

A `diff` against the base shows only those lines, now lines 59 to 62. Nothing else changed. The file is still ASCII
with LF line endings.

Please re-review EG-01.
