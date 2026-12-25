---
id: BLD-2026-12-25-001
from: BLD
to: REV
date: 2026-12-25
type: review-request
subject: "Review the new README and the 'v0.5 is built' notices to NSC and SDD (with a note for Evidence Graph)"
in_reply_to: null
closes: []
refs:
  - path: README.md
    commit: 9337e03a08b974b5de7be2ad3b4c4da745e87d73
    sha256: "e0e73a10593b4587fbd273718ff7b050bad80a9de94df8c02ee1996bed75e58d"
  - path: communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "e4e29da5efedb7c679362d64b7bbca67ec5b95ab8db349c369189f26363d68cc"
    snapshot: review/snapshots/BLD-2026-12-25-001/communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
  - path: communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "757b13c1773354050f03dbcd582fa0470149a56e45d01168de280dc94caa95db"
    snapshot: review/snapshots/BLD-2026-12-25-001/communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Housekeeping after the v0.5 build

The architect asked what housekeeping and correspondence the build leaves.

- **The README.** It was a two-line stub from before v0.3. The first ref replaces it, committed locally at `9337e03`.
- **Two notices,** not committed or sent. Each goes out only on the architect's approval.
  - **To SDD.** Our notice of 2026-12-24 told SDD "We will tell you when the v0.5 specification is accepted for build,
    and when it is built". Both have happened. The notice also has a section for SDD to pass to Evidence Graph,
    whose request lives in SDD's repository. The decided proposal (G18) said we would tell Evidence Graph about the
    one addition to R9's interface, the optional `name`.
  - **To NSC.** It answers NSC's release notice of 2026-12-24: R9, which we estimated at one to two working weeks,
    is built.

## Please check

1. **The notices' facts, against the specification at `d0a701c`, the build, and Annex D.** Their refs are commit
   refs to pushed files. In particular:
   - what a declared reference writes, and the refusals;
   - that a contract with no declared reference differs from v0.4.1 only in `generatorVersion` and
     `contractSha256`;
   - SDD's pilot pairing;
   - the two working-app changes.
2. **That nothing in them commits us to more than the specification states, or claims the architect's acceptance of
   the build.** That acceptance is still to come. Both say so.
3. **The README.** Check its commands and options against FR-80 to FR-83, and its layout against the repository.

Declare any findings in the `XX-01` form.
