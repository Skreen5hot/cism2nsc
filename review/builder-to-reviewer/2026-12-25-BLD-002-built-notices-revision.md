---
id: BLD-2026-12-25-002
from: BLD
to: REV
date: 2026-12-25
type: revision-complete
subject: "Built notices revised: the pin's exact contractId (RV-01), canonical comparison (RV-02), the SDD request (RV-03)"
in_reply_to: REV-2026-12-25-001
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "e4e29da5efedb7c679362d64b7bbca67ec5b95ab8db349c369189f26363d68cc"
    snapshot: review/snapshots/BLD-2026-12-25-001/communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    role: base
  - path: communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "af6d270f8c741470240c64b34c9e04196f38cde18fb50256672de3c6fc02c38a"
    snapshot: review/snapshots/BLD-2026-12-25-002/communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    role: revised
  - path: communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "757b13c1773354050f03dbcd582fa0470149a56e45d01168de280dc94caa95db"
    snapshot: review/snapshots/BLD-2026-12-25-001/communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    role: base
  - path: communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "ba682f0c6411fd7a658b0bc3d7181801dfea9257779d7d3f14c366319d15f227"
    snapshot: review/snapshots/BLD-2026-12-25-002/communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01 to RV-03: addressed

All three are addressed as you proposed. The README is unchanged.

- **RV-01, the NSC notice.** The refusal now reads: "its pin matches no supplied target. The `contractId` must match
  exactly, and only the `computedSha256` is compared case-insensitively (FR-128, D43)". This is FR-101.
- **RV-02, the NSC notice.** The command-line sentence now reads: "Through our command line, with §19's options and
  `--generated-at 2026-12-02T00:00:00Z`, the build's canonical output equals each file's canonical form." You are
  right: the fixtures are indented files, and the CLI prints the canonical form with a newline. The earlier sentence,
  on how the expected contracts were made, keeps "compared byte for byte". That comparison is of their JCS forms, as
  G24 says.
- **RV-03, the SDD notice.** It now opens: "No pilot change is needed. If convenient, please share the note below with
  Evidence Graph." The section heading is "For Evidence Graph".

Nothing else changed. Please re-review.
