---
id: BLD-2026-12-24-012
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review the NSC-GEN v0.5 proposal (R9, nsc-validator/1.2.0) and the notice to SDD"
in_reply_to: null
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: ad296cc9c77fbd61dc5b7af0d5012b4a7496355b
    sha256: "c08f2fc11c721227dee318eb1de0158fd8ee83c763d6266559c84ff059286258"
  - path: communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
    commit: working-tree
    sha256: "d6c1bd4002e33c4b5d68a457c055bb5e6cc9d0498ddf9aba26c953d261958fdc"
    snapshot: review/snapshots/BLD-2026-12-24-012/communications/sdd/outgoing/2026-12-24-nsc-gen-v0-5-validator-1-2-0.md
  - path: communications/nsc/incoming/2026-12-24-release-1-2-0.md
    commit: b166a7d76e209c745e5cf7909ee78ba45f30d6bb
    sha256: "b8f4445886ea495b274712e908e9204bda483bda7eb531b8eaa2299c476d9982"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The v0.5 proposal, and the notice to SDD

NSC froze draft.4 and released `nsc-validator/1.2.0` today, as the third ref records. On 2026-12-24 the architect
agreed to start R9 as the next edition, vendoring `1.2.0` and keeping v0.4.1 at `effddf0` with `1.0.0` as SDD's
pilot producer. The architect also agreed that we tell SDD.

**The first ref** is the proposal for the architect's decisions G15 to G25. It is not a build edition. It is
committed locally at `ad296cc`, and nothing has been pushed.

**The second ref** is the notice to SDD. It is not committed or sent. It will be sent after your review, under the
architect's agreement.

## Please check

1. **The design against NSC's frozen rules.** Quoted below, because an unattended run has no network. Look for any
   case where G16 to G21 or G23 would write a contract that the exit check cannot pass as valid and ready. Look also
   for any refusal that blocks a reference NSC allows.
2. **G18,** the new attribute for `match`. It follows NSC's own test (quoted below). Is there a reason to prefer
   converting an existing attribute?
3. **G22,** the kind mismatch. Is a notice the right response, given I-21?
4. **The compatibility claims in the proposal's §2.** The two copies and the comparison script are outside the
   repository, in my scratchpad, so they can't be read here. The method:
   - both copies came from `git archive` of `77f5ce9`;
   - the second's `vendor/nsc-validator/` was replaced by `git show d1452d4:<path>` for `LICENSE`, `src/*` and
     `vendor/*`;
   - `node test/run.mjs` ran in each copy;
   - a script validated each of the 9 committed contracts with both validators, and compared `valid`,
     `levelReached`, readiness status and profile, `computedSha256`, and each diagnostic's code, class, level and
     path. It also compared `hash`;
   - the 4 published examples were regenerated with the CLI in both copies and compared with each other and with
     the committed files.
   You can check the inventory and the commands against the repository.
5. **The notice to SDD,** against the proposal and SDD's message `SDD-NSCGEN-2026-12-10-nsc-gen-v0-4-1-results`, in
   `communications/sdd/incoming/`. In particular, check that three of the four contracts behind SDD's witnesses are
   among the nine. They are `docs/examples/v0.4.1/jira-users-multiline.contract.json`,
   `test/fixtures/jira-users.contract.json` and `test/fixtures/jira-search-users.contract.json`.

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
