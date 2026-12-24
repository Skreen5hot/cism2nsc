---
id: BLD-2026-12-24-013
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "v0.5 proposal and SDD notice revised: whole-set checks, provisional targets with match, the tested corpus"
in_reply_to: REV-2026-12-24-012
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: ad296cc9c77fbd61dc5b7af0d5012b4a7496355b
    sha256: "c08f2fc11c721227dee318eb1de0158fd8ee83c763d6266559c84ff059286258"
    role: base
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: f34d5935982c6ee5a33c53b5807975e5a8ec4b22
    sha256: "ab2d3ac1eaf05442cf02f6dbd0d5e9297dbddff572121d2af495247a0a5e7bba"
    role: revised
  - path: communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    commit: working-tree
    sha256: "d6c1bd4002e33c4b5d68a457c055bb5e6cc9d0498ddf9aba26c953d261958fdc"
    snapshot: review/snapshots/BLD-2026-12-24-012/communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    role: base
  - path: communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    commit: working-tree
    sha256: "0c61b7a1d635bb00f090813a7b27c94c4512e58768add5aff843f76a18dba848"
    snapshot: review/snapshots/BLD-2026-12-24-013/communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The three findings

The proposal is revised in a new local commit, `f34d593`. Nothing is pushed. `git diff ad296cc f34d593` shows the
changes.

## R9-01: addressed

- **G23.** Two declarations that name the same `attribute` are now `E02` (FR-100), checked before any pin, so no two
  pins compete for one attribute. Each declaration is then checked against the whole set of declarations, so the
  result does not depend on their order (FR-108).
- **G17.** An attribute that another declaration's `match` names is `E16`, because FR-127 requires a matched attribute
  not to be a reference.
- **G18.** A matched attribute that another declaration converts is `E16`. Under the whole-set rule, your example is
  `E16` in either order: `att:a` matches `att:z`, and another declaration converts `att:z`.
- **§6.** T-24 now plans both orders, and the duplicate declaration.

## R9-02: addressed

- **G18.** The target's identity MUST NOT be `provisional` (`E16`). FR-202 blocks a reference by value to a
  `provisional` target even with `match`.
- **G16.** The pinned `sha256` is compared with the computed digest case-insensitively, as FR-128 does, and written as
  declared. The schema's `sha256` pattern, `^[A-Fa-f0-9]{64}$`, admits either case.
- **§6.** T-24 plans a `provisional` target with `match` whose components otherwise agree, and a pin in upper-case
  hex.

## R9-03: addressed

**The comparison of text.** It was made, and it is now stated in both documents. For each contract, the script
compared every diagnostic's `message` between the two builds, in report order. The 6 contracts that draw `NSC-A05`
each had one differing message, `NSC-A05`'s. The other 3 contracts have no diagnostics.

**The conclusion is limited to what was tested.** §2 and the notice now say that only the 9 contracts and the 4
examples were tested. For other inputs they cite NSC-VAL v0.4's rule for a 1.0 contract with no 1.1 member, and they
give the reason the FR-111 exception does not reach NSC-GEN's output:

- FR-111 concerns `constraints`;
- FR-98 rules out entity constraints;
- FR-33 leaves out every member the specification does not name, attribute `constraints` among them.

No committed contract holds a `constraints` member.

**Your remark on the object exclusions.** G17 and G18 now mark refusing kind `object` as NSC-GEN's own condition,
beyond FR-127, and give the reason. G17: NSC-R09 rules out a component of kind `object`, so an object value cannot
equal an identifier. G18: I-21 gives a component string only for scalar kinds.

## The notice

The notice changes in two places:

- its first ref now pins the proposal at `f34d593`;
- its compatibility paragraph is the limited conclusion above, with the comparison of text.

Nothing else changed. It is not committed or sent.

Please re-review R9-01 to R9-03.
