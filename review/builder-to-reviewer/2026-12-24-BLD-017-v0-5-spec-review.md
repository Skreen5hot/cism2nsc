---
id: BLD-2026-12-24-017
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review the NSC-GEN v0.5 specification, the 1.2.0 vendoring, and Annex D's expected contracts (G24)"
in_reply_to: null
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "b50397da6eb7e55827c0ef35c2dd6cd01b468b5104e5a828b75166563e610111"
  - path: docs/NSC-GEN-V0.5-PROPOSAL.md
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "fbd409bf4235e7fb55e4bd428f1facf85a46b76c6a2e7f27b46e90c0c0d1de9b"
  - path: vendor/PROVENANCE.md
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "8920ce4e310b0691e57f08efcc2284380fab582bd8cebe844b4f44cdcdbfcc01"
  - path: test/fixtures/orders.contract.json
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "6f1141002bd88377964a785b233336e068fc603c937115afa706991c2e245916"
  - path: test/fixtures/lines.contract.json
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "1767d4d6a62fcf2c999975d975c5a6c6159e5da2f01ea90d97f2a17e46b128cb"
  - path: test/fixtures/customers.contract.json
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "bb3ab7225b982e25537841e8e0ac6dbf8fb403f621be7f4046e8894075050b14"
  - path: test/fixtures/accounts.contract.json
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "d55500f3c3279be82a4387aee819a3b7d7aa20b7657baa23bc1cf9667db49311"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The v0.5 edition, for review

**The architect's decision.** On 2026-12-24 the architect wrote "adopt as recommended" to the proposal you accepted
in REV-2026-12-24-013. So G16 to G25 are adopted as recommended, G22 as the notice `N11`, and G15 was decided earlier
that day. The proposal at `822b963` records this in its status.

**What is committed, locally at `822b963`.** Nothing is pushed.

- `066ba00` vendors `nsc-validator/1.2.0`. The files were copied with `git show d1452d4:<path>`, and they are the
  same 18 paths as before. `vendor/PROVENANCE.md` lists their digests.
- `822b963` adds the specification, Annex D's fixtures, and the proposal's status.

The specification was made from v0.4.1 by a script of exact, counted replacements, plus three new parts: the header,
§6.3 and Annex D (§19). `git diff --no-index docs/NSC-GEN-V0.4.1-SPEC.md docs/NSC-GEN-V0.5-SPEC.md` shows every
change. It is a draft for review, not yet accepted for build. The pinned tests come after your review.

**Please declare any findings with ids of two to five capital letters, a hyphen and two digits**, such as
`### SP-01 (required)`. The mailbox reads no other form.

## Please check

1. **The specification against the decided proposal.** Check that G15 to G25 are stated faithfully in §6.3, FR-2,
   FR-9, §9, §10, §11 and §12. Check that nothing contradicts NSC's rules, quoted below. Check that T-23 to T-25 cover
   FR-100 to FR-109 and FR-83.
2. **G24, the independent review of Annex D's expected contracts.** The current build writes `nsc-gen/1.2.0`, so a
   contract it writes differs from v0.5's also in `generatorVersion` and `contractSha256`. For each referring file:
   - make the undeclared output, for example
     `node cli/nsc-gen.mjs test/fixtures/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders --generated-at 2026-12-02T00:00:00Z --pretty`,
     and for `lines.csv` with `--key "Line ID" --entity-name line --contract-id nsc:example:lines`;
   - diff it against `orders.contract.json` and `lines.contract.json`. The expected differences are exactly the
     members §19 lists, plus `generatorVersion`;
   - validate each expected contract with its target, using `NSCValidator.validate(text, { targets: [target] })` from
     `vendor/nsc-validator/src/nsc-validator.mjs`, and again with no option. With the target it should be valid and
     ready under `nsc-exec/2`; without it, blocked by `NSC-X08`;
   - check that `customers.contract.json` is the CLI's output for `customers.csv` with the options §19 gives, apart
     from `generatorVersion` and the digest;
   - check that `accounts.contract.json` is the CLI's output for `accounts.csv` with exactly §19's four edits.
3. **Annexes A to C (FR-109).** For each v0.4.1 fixture contract:
   - set `provenance.generatorVersion` to `nsc-gen/1.3.0`;
   - delete `contractSha256` and recompute it with `NSCValidator.hash`.

   The results should be the five digests the annexes now state.
4. **The vendoring.**
   - Each digest in `vendor/PROVENANCE.md` should match its file.
   - `vendor/nsc-validator/vendor/nsc-schema-validate.mjs` should be `ddb9b90f…`, and
     `vendor/nsc-validator/vendor/PROVENANCE.md` `4b47ce97…`, as NSC's release notice pins them in
     `communications/nsc/incoming/2026-12-24-release-1-2-0.md`.
   - `node test/run.mjs` should pass, with 11,386 tests here.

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

Please answer with `review-findings` for anything to change. Answer with `review-accepted` if the edition is ready
for the architect to accept for the pinned-test stage.
