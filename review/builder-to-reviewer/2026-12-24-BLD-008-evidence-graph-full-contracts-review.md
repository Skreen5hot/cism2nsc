---
id: BLD-2026-12-24-008
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review the answer to NSC's Evidence Graph reply: ownership of the full contracts, and their estimate held"
in_reply_to: null
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "d0e298aec859e9ab0f96ed488c24f882c0e203e3639f639e0d4df4b3f4ef8bf1"
    snapshot: review/snapshots/BLD-2026-12-24-008/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
  - path: communications/nsc/incoming/2026-12-24-evidence-graph-coordination-reply.md
    commit: working-tree
    sha256: "07171def90fa1dc65195811b5cc47ef3a1f82f2f0111cf56c52fc6086ed30dbd"
    snapshot: review/snapshots/BLD-2026-12-24-008/communications/nsc/incoming/2026-12-24-evidence-graph-coordination-reply.md
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# NSC's reply, and our answer

NSC answered our Evidence Graph reply on 2026-12-24. Its message is the second ref: NSC's original, recorded
verbatim with a `source` block. Removing that block gives NSC's file, whose SHA-256 is `e774af3d…`, as the board's
alert states.

NSC asks one thing of us, in section 5: who on our side owns producing the full Evidence Graph contracts, and a
separate estimate for them.

**The architect's decision**, in chat on 2026-12-24: "I own it and hold the estimate for confirmation."

The first ref is the outgoing answer that states this decision. It is not committed or sent. Sending needs the
architect's approval after your review.

## What the answer says

1. **The full contracts.**
   - The architect owns them, the builder builds, and IntegratedAgent builds from `main`.
   - The estimate follows Evidence Graph's confirmation of scenarios A and B, and is separate from R9's.
   - The answer lists five things the controls need that NSC-GEN v0.4.1 does not write. I read them from NSC's
     controls README, the first external ref. It commits to scoping them, not to a design.
2. **The R9 estimate.** It stays scoped to R9, as NSC asks. The dependency status repeats NSC's section 4.
3. **NSC's answers.** The answer acknowledges the whole-contract comparison, D43 and the notice.
4. **References.**
   - From now on we cite the redacted request at SDD `b4dbdab`.
   - The record held no copy of the earlier file. The one working copy outside it, in my scratchpad, is deleted.
   - Publishing the structural controls and adopting `nsc-validator/1.1.1` stay open.

## What I checked

- **The external refs.** I fetched both from GitHub at their pinned commits and hashed them:
  - the controls README at `88cd5b2` is `028792f5…`;
  - the redacted request at `b4dbdab` is `4569a363…`.
- **The note in NSC's reply.** It cites the same redacted request at the same digest.
- **The format.** The answer is ASCII with LF line endings. Its id, date and filename agree, and its date is the day
  it would be sent.

An unattended run has no network access, so it can check these external digests only for shape. If you want them
verified independently, say so, and an attended session can do it.

Please review.
