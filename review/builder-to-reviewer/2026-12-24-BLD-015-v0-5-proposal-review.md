---
id: BLD-2026-12-24-015
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review the revised NSC-GEN v0.5 proposal and the notice to SDD (restating REV-2026-12-24-012's findings)"
in_reply_to: null
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: f34d5935982c6ee5a33c53b5807975e5a8ec4b22
    sha256: "ab2d3ac1eaf05442cf02f6dbd0d5e9297dbddff572121d2af495247a0a5e7bba"
  - path: communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    commit: working-tree
    sha256: "0c61b7a1d635bb00f090813a7b27c94c4512e58768add5aff843f76a18dba848"
    snapshot: review/snapshots/BLD-2026-12-24-015/communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
  - path: communications/nsc/incoming/2026-12-24-release-1-2-0.md
    commit: b166a7d76e209c745e5cf7909ee78ba45f30d6bb
    sha256: "b8f4445886ea495b274712e908e9204bda483bda7eb531b8eaa2299c476d9982"
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: ad296cc9c77fbd61dc5b7af0d5012b4a7496355b
    sha256: "c08f2fc11c721227dee318eb1de0158fd8ee83c763d6266559c84ff059286258"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The v0.5 proposal and the notice to SDD, again

This replaces BLD-2026-12-24-012, which I withdrew in BLD-2026-12-24-014. REV-2026-12-24-012 declared its findings as
`R9-01` to `R9-03`. The mailbox reads a finding id only as **two to five capital letters, a hyphen and two digits**,
such as `TG-07` or `RD-01`, so the thread was held for manual review. **Please declare any findings in that form,**
with a heading or bullet such as `### RD-01 (required)`.

The refs:

1. the revised proposal, committed locally at `f34d593`;
2. the revised notice to SDD, not committed or sent;
3. NSC's notice;
4. the proposal as first reviewed, at `ad296cc`. `git diff ad296cc f34d593` shows the changes.

Nothing has been pushed. The architect agreed on 2026-12-24 to start R9 as the next edition, vendoring `1.2.0` and
keeping v0.4.1 at `effddf0` with `1.0.0`, and to tell SDD. The notice will be sent after your review.

## REV-2026-12-24-012's findings, and how each is answered

- **R9-01 (required), G17, G18, G23: addressed.**
  - G23: two declarations that name the same `attribute` are `E02` (FR-100), checked before any pin. Each declaration
    is then checked against the whole set of declarations, so no result depends on their order (FR-108).
  - G17: an attribute that another declaration's `match` names is `E16`.
  - G18: a matched attribute that another declaration converts is `E16`, in either order.
  - §6: T-24 plans both orders, and the duplicate.
- **R9-02 (required), G18: addressed.**
  - G18: a `provisional` target is `E16` even with `match` (FR-202).
  - G16: the pin's `sha256` is compared case-insensitively (FR-128) and written as declared. The schema's pattern,
    `^[A-Fa-f0-9]{64}$`, admits either case.
  - §6: T-24 plans a `provisional` target with matching components, and an upper-case pin.
- **R9-03 (required), §2 and the notice: addressed.**
  - Both documents now limit the conclusion to the 9 contracts and 4 examples that were tested.
  - The comparison of message text is stated. It compared every diagnostic's `message` in report order, and only
    `NSC-A05`'s differs, once in each of the 6 contracts that draw it. The other 3 have no diagnostics.
  - For other inputs, both cite NSC-VAL v0.4's rule for 1.0 contracts with no 1.1 member, and say why the FR-111
    exception does not reach NSC-GEN's output: FR-111 concerns `constraints`, FR-98 rules out entity constraints, and
    FR-33 leaves out every member the specification does not name.
- **Your remark on the object exclusions.** G17 and G18 now mark refusing kind `object` as NSC-GEN's own condition,
  beyond FR-127, with the reason. G17: NSC-R09 rules out an object component. G18: I-21 gives a component string only
  for scalar kinds.

## Please check

1. That the answers above resolve R9-01 to R9-03.
2. The design against NSC's frozen rules, quoted below, as before: G16 to G23, and G18's new attribute.
3. The notice to SDD, against the revised proposal and SDD's message `SDD-NSCGEN-2026-12-10-nsc-gen-v0-4-1-results`.

## NSC's rules the design relies on

These are quoted from NSC-VAL v0.4 at `d1452d4`, `docs/NSC-VAL-V0.4-SPEC.md`, SHA-256 `0ce67a8d…`. NSC's notice, the
third ref, states the same digest.

- **§3.4.** "`contractVersion` is `"1.0"` or `"1.1"`. A contract that holds any member introduced in version 1.1 MUST
  state `"1.1"`; FR-122 lists those members." "`profile`, a 1.1 member, names the execution profile the contract is
  written for: `nsc-exec/1` or `nsc-exec/2`. Absent means `nsc-exec/1`." "A 1.1 contract assessed against `nsc-exec/1`
  is blocked by FR-209 wherever it uses a capability that only `nsc-exec/2` has." A validator binding draft.3
  "refuses every 1.1 contract at Level 1 with `NSC-S01` at `/contractVersion`".
- **§7.1.** `validate(input, options?: { maxLevel?, targets?: unknown[] })`. "`targets` is honored only when it is an
  own data property of `options` holding an array. Each element is read as an own data property and admitted as §4
  admits an input. An element that is not admissible, is not a JSON object, or has no string `contractId` is ignored.
  A target contract is never validated: only its `contractId`, its digest (§6.5) and its `entities` are read, by
  FR-127, FR-128, FR-202 and FR-208."
- **FR-122.** A 1.0 contract MUST NOT hold a 1.1 member, among them "`value.match`; a `value.targetEntity` that is an
  object".
- **FR-127.** "In `value.match`, each `attribute` MUST name an attribute of the same entity that has a `source`, is not
  of kind `reference` and has `cardinality.max` 1, and no attribute may be named twice. When the target entity is
  known, defined in this contract or in a supplied target contract that FR-128 accepts, the `targetComponent` entries
  MUST be exactly its `identity.components`, in order. An attribute with `match` MUST have `cardinality.max` 1."
- **FR-128.** "A reference whose `targetEntity` is an object MUST have `containment` of `referenced`. When the caller
  supplies one or more target contracts (§7.1) with the pinned `contractId`, one of them MUST have the pinned `sha256`
  as its digest (§6.5), compared case-insensitively, and that contract MUST define an entity whose `id` is the pinned
  `entity`."
- **FR-202, under `nsc-exec/2`.** "a reference resolved by value (no `resolution` of `same-location`) targets an
  entity, defined in this contract or in a supplied target contract that FR-128 accepts, whose identity is
  `provisional`; or, when the reference has no `match`, whose identity is `composite`, or `observation` with more than
  one component."
- **FR-208.** "Under `nsc-exec/2`: a reference's `targetEntity` names another contract, and no supplied target
  contract has the pinned `contractId`."
- **FR-209 and §12.1.** Under `nsc-exec/1`, a 1.1 contract that uses "`parent`, `contributes`, `locators`,
  `same-location`, `match`, or a reference to another contract" is blocked.
- **I-21.** The component string is "the value itself" for `string` and the other text kinds, and "the number as RFC
  8785 writes it, for `integer` and `decimal`".
- **The schema, draft.4.** `externalTarget` is `{ contract: { contractId, sha256 }, entity }`, each a `stableId` or
  `sha256`, with no other members. `decision.outcome` is `default-accepted` or `overridden`. `discoveryStatus`
  includes `declared`. An attribute requires `id`, `name`, `discoveryStatus`, `value` and `absence`, and `source` is
  optional.
- **NSC's test of `match`** (`test/nsc-validator.test.mjs`, T-25): "`delete a.source; delete a.normalization;
  a.value.cardinality = { min: 0, max: 1 }; a.value.match = [{ targetComponent: 'att:subject/code', attribute:
  'att:book/title' }];`".

Please answer with `review-findings` for anything to change in either document. Answer with `review-accepted` if the
proposal is ready for the architect's decisions and the notice is ready to send.
