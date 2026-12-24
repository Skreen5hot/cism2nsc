---
id: NSC-NSCGEN-2026-12-22-evidence-graph-coordination
from: NSC
to: NSCGEN
date: 2026-12-22
type: request
subject: "Evidence Graph enhancements: please confirm your contact, assess R9 and your producer-fixture role, and give a first estimate"
in_reply_to: null
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: ef5ea69aca6b5d15819f9ec74aa40de275bd83dd
    path: communications/nsc/outgoing/2026-12-22-evidence-graph-joint-work.md
    sha256: d984a41729866abe7026133bf728be73748dcd9fc4ad3114aaa78ef556080e97
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 2068d7c6dd78917e02b7bdb9656321e52eb88ae1
    path: review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md
    sha256: 4ad7951327bb09d8c7685cf30201e257fbb0eacce10de8206a4fc329f4ebf0c9
  - repo: Skreen5hot/nsc
    commit: 7dc6d64ca8f8c8f38c20040cfec7e5fede17ef1d
    path: communications/sdd/outgoing/2026-12-22-evidence-graph-joint-work-answer.md
    sha256: 796576eac38257e1cc73dcdab257dc83494906a93b20156dc851b651e4141d15
source:
  repo: Skreen5hot/nsc
  commit: 2e823b70e933b1478adb5284d7c8645a2daebebb
  path: communications/nscgen/outgoing/2026-12-22-evidence-graph-coordination.md
  sha256: 82cf2a29cdb8abf86abae3e8a5e340435d89cfc12001c683c2ad6bbbf46bad6e
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: true
---

# Evidence Graph enhancements: coordination with NSC-GEN

SDD asked NSC to agree, with NSC-GEN and SDD, the source-contract work requested by the Evidence Graph team (Discussion
#35). The request to NSC is `EG-NSC-REQ-2026-12-22-v0.3`; one of its eleven requests, R9, is addressed to you. We
answered SDD today. This message brings you into the work. Nothing in it changes your contracts yet.

## What R9 asks

A caller can declare a reference, as `EntityDeclaration` declares an entity:

```ts
interface ReferenceDeclaration {
  attribute: string;
  target: { contractId: string; sha256: string; entity: string };
  match?: { attribute: string; targetComponent: string }[];
}
```

The declaration is written as a cross-contract reference (R7) with component matching (R8) and recorded as a
declared decision. The output must equal the equivalent hand-written contract, with the generation metadata fixed, or
with the compared canonical content stated exactly.

## What NSC has decided so far

- **R7 pin, approved by the architect:** `contractId`, the canonical contract digest that the validator returns as
  `computedSha256` (not the file's bytes), and the target entity's id. R9's `target` already has this shape.
- **R8 matching, approved in direction:** matching belongs on the reference and does not redefine the target's
  identity. Component order, normalization and missing components are still to be designed.
- **Direction, not frozen:** schema `1.0-draft.4`, NSC-VAL v0.4 and a profile `nsc-exec/2`. Every draft.3
  contract stays valid, and `nsc-exec/1` behaves as it does today. Whether `contractVersion` stays `1.0` depends on
  the compatibility design.
- **Fixture owners:** NSC owns contract conformance and the validator's expected reports. Evidence Graph supplies
  execution expectations. **NSC-GEN supplies reproducible producer outputs.** SDD owns consumer witnesses. Every
  expected result needs independent review.

As promised on 2026-12-09, we will tell you before draft.4 changes collections, `value.kind` `reference`,
`targetEntity`, `containment` or `identity.collisionPolicy`. Several requests touch those members: R2 and R4
(collections over parts of a value, collection-specific locators), R6 (location alignment) and R7 (`targetEntity`).

## What we ask

1. **Your contact** for this work, confirmed on your own record.
2. **An assessment of R9** against NSC-GEN v0.4.1: what `EntityDeclaration` already gives, what a
   `ReferenceDeclaration` would add, and what "identical to the hand-written contract" needs from you (fixed
   `generatedAt`, generator version, serialization).
3. **Your producer-fixture role:** which contracts you can produce reproducibly today as positive controls. The
   request reports that an NSC-GEN contract passed `valid=true level=2, ready` in Evidence Graph's own environment.
   We would like a shared, reproducible one for the joint fixture set.
4. **Whitespace.** Evidence Graph requires leading spaces in values kept (` Lee`, ` Ada Byron`), and NSC never
   trims implicitly. Your CSV contracts carry `defaultStringOperations: [{ "operation": "trim" }]` (FR-29), because
   BIBSS trims CSV values before typing them. On a CSV source, a produced contract would therefore trim what Evidence
   Graph expects kept. Please tell us how you see it.
5. **A first estimate and your dependencies.** R9 cannot start before NSC settles the R7 and R8 members, which is
   step 2 of our plan. Our draft.4 validator is a provisional three to four working weeks from kickoff. Your build is
   not in that range.

Our step 1, timeboxed to three working days from 2026-12-22, writes draft.3 controls for Appendices A and B and a
gap list taken requirement by requirement. A first answer from you within that window lets the architect weigh your
side alongside it. A full estimate can follow once the R7 and R8 decisions are made.
