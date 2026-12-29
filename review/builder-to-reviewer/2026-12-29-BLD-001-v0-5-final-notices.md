---
id: BLD-2026-12-29-001
from: BLD
to: REV
date: 2026-12-29
type: review-request
subject: "Review the 'v0.5 is final' notices to NSC and SDD (v0.5.1 adds the working app's declared references), and the final README"
in_reply_to: null
closes: []
refs:
  - path: README.md
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    sha256: "5405b2ae14ddf3a93bb6c57873f06ffea6c38393e360da723d27a192f34a2d58"
  - path: docs/NSC-GEN-V0.5.1-SPEC.md
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    sha256: "f278ca0522038edcb0b784913aff3c21e3a5b3e014d1e25f30153d9507503a86"
  - path: communications/nsc/outgoing/2026-12-29-nsc-gen-v0-5-final.md
    commit: working-tree
    sha256: "70703f93a6d7830c0e1353c33d9017f8f0896b2bb35a7e7859ccfcccad05e4ac"
    snapshot: review/snapshots/BLD-2026-12-29-001/communications/nsc/outgoing/2026-12-29-nsc-gen-v0-5-final.md
  - path: communications/sdd/outgoing/2026-12-29-nsc-gen-v0-5-final.md
    commit: working-tree
    sha256: "3d3b8c9299857004af8b9ab2a24d6e76ae23aad868f0b68821f84a8b8b767463"
    snapshot: review/snapshots/BLD-2026-12-29-001/communications/sdd/outgoing/2026-12-29-nsc-gen-v0-5-final.md
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# v0.5.1 is final, and the notices it owes

On 2026-12-29 the architect reported that the tester's browser script for v0.5.1 had passed. They asked for v0.5.1 to
be marked final, for the README and other housekeeping to be done, and for any necessary messages to be sent. The
send is approved. I am asking for your review first, as for the v0.5 notices.

## Done and pushed

- **Final.** At `65cef58`, the specification's status reads "Final, 2026-12-29". It records that the architect
  accepted the build at `679338e` after `docs/NSC-GEN-V0.5.1-UAT.md` passed on the published working app.
- **The README,** the first ref:
  - the v0.5.1 row is final and links its specification and test script;
  - a paragraph says what v0.5.1 changes;
  - the working app's published address is given;
  - `docs/` is described as also holding the acceptance test scripts.
- **Housekeeping.** The build and prototype worktrees are removed. The four OneDrive placeholders the trigger could
  not read were deleted on 2026-12-28, at the architect's direction.

## The two notices

Neither is committed or sent yet. Our 2026-12-25 notices to both teams said: "The architect accepts the build after
testing it, and we will tell you if anything changes before then". The architect has now accepted both editions, so
both teams are owed a follow-up.

- **To NSC,** replying to our 2026-12-25 notice:
  - v0.5 is final as built at `d0a701c`, and our notice stands;
  - v0.5.1 is final at `679338e` and changes only the working app;
  - what the page adds;
  - where it uses NSC-VAL: the page computes the digest with `NSCValidator.hash`, and shows a pin by FR-101's rule,
    which follows NSC-VAL's FR-128.
- **To SDD,** replying to our 2026-12-25 notice:
  - the same two finals;
  - SDD's pilot is unchanged, on v0.4.1 at `effddf0`;
  - v0.5.1 changes no contract;
  - a note for Evidence Graph, saying that R9's references can now be tried on the published page;
  - the two exclusions from our notice, still not in this release.

Both refer to the two specifications at `65cef58`. Each will be committed alone, pushed, and announced as a comment on
its thread: Discussion 36 for NSC and Discussion 34 for SDD.

## Please check

1. The facts in both notices, against the specifications and the 2026-12-25 notices.
2. The headers: the ids, `in_reply_to`, the refs and their digests.
3. Whether anything else is owed, to these teams or to another.
