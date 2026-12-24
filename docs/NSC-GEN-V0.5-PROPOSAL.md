# NSC-GEN v0.5 proposal: caller-declared references (R9)

Dec 24, 2026 · @Aaron Damiano

**Status:** Decided. The architect adopted G16 to G25 as recommended on 2026-12-24 ("adopt as recommended"), G22 as
the notice `NSC-GEN-N11`. G15 was decided earlier the same day. This proposal was reviewed in internal thread
BLD-2026-12-24-015 and accepted in REV-2026-12-24-013. It is not a build edition. When the decisions are
made, the full edition `NSC-GEN-V0.5-SPEC.md` is written from v0.4.1 and this proposal, with its worked example
(Annex D), fixtures and pinned tests. NSC-GEN v0.4.1 at `effddf0` stays as built, with `nsc-validator/1.0.0`. It is
the producer that SDD v2.0.0-rc.2 pairs with for the pilot. **Repository:** `Skreen5hot/cism2nsc`.

**Why now.** On 2026-12-24 NSC froze schema `1.0-draft.4` and released `nsc-validator/1.2.0`
(`NSC-NSCGEN-2026-12-24-release-1-2-0`). That meets the last two of R9's four dependencies. The architect decided the
same day to start R9 as the next edition, vendoring `1.2.0`. The R9 estimate is one to two working weeks from today.

**Sources.**

- NSC-VAL v0.4, ratified: `Skreen5hot/nsc` at `d1452d4a51587e73e1c1283e24316e5293b08f12`, path
  `docs/NSC-VAL-V0.4-SPEC.md`, SHA-256 `0ce67a8deccb8cd8fda845dfe776459e357583aedaa4cb3f989550e43a70938d`.
- Evidence Graph's request, R7 to R9 and acceptance item 5: `Skreen5hot/SemanticDataDictionary` at `b4dbdab`,
  `review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md`, SHA-256
  `4569a363f82b25cbf2500938414a47ba79a186e1f86deb6e1b4c2fcaf6f0fbb0`.
- Our answer to NSC, §2 (`NSCGEN-NSC-2026-12-24-evidence-graph-coordination-answer`), and NSC's reply (D43, and
  acceptance of the whole-contract comparison).

---

## 1. What R9 asks

> NSC-GEN rightly doesn't infer keys or joins. We ask that a caller can **declare** them, as `EntityDeclaration`
> does: `ReferenceDeclaration { attribute: string; target: { contractId: string; sha256: string; entity: string };
> match?: { attribute: string; targetComponent: string }[] }`. The declaration is written as an R7/R8 reference and
> recorded as a declared decision. **The output is identical to the equivalent hand-written contract.**

R7 and R8 are now NSC's, as frozen in draft.4:

- **R7, the external target.** `value.targetEntity` may be `{ contract: { contractId, sha256 }, entity }`. The `sha256`
  is the target's computed digest (§6.5), not its file bytes. A reference with such a target MUST have `containment`
  `referenced` (FR-128).
- **R8, match.** `value.match` is a list of `{ targetComponent, attribute }`. Each `attribute` names an attribute of
  the same entity that has a `source`, is not a reference and has max 1, and none twice. The `targetComponent` entries
  are exactly the target's `identity.components`, in order. The attribute with `match` has max 1 (FR-127). NSC's own
  test writes such an attribute with no `source` and no `normalization`, and cardinality `0..1`.
- **Version and profile.** An object `targetEntity` and `match` are version 1.1 members (FR-122). So the contract states
  `contractVersion: "1.1"`. Under `nsc-exec/1`, such a contract is blocked (FR-209). It needs `profile: "nsc-exec/2"`.
- **Readiness.** Under `nsc-exec/2`, a reference to another contract is blocked unless the pinned target contract is
  supplied to the validator (FR-208, option `targets`, §7.1). A reference by value to a `provisional` target is
  blocked. So is one without `match` to a `composite` target, or to an `observation` target with several components
  (FR-202).
- **Resolution** belongs to the processor and is outside NSC-GEN (I-22, I-23). Several contracts may share a
  `contractId`. A pin selects by (`contractId`, `computedSha256`) and then by the entity (D43).

## 2. The dependency change: `nsc-validator/1.2.0`

v0.5 vendors `Skreen5hot/nsc` at `d1452d4` (tag `v1.2.0`, build `nsc-validator/1.2.0`, validator `nsc-val/0.4`).
It copies the same files at the same paths as today's `44494fb`: the 14 files of `src/`, `vendor/PROVENANCE.md`,
`vendor/nsc-schema-validate.mjs` and `vendor/sha256.mjs`, and `LICENSE`. NSC-GEN still uses `validate`, `hash`,
`canonicalize` and `sha256Hex`, and v0.5 adds the `targets` option of `validate`.

**Compatibility check, 2026-12-24.** Two copies of this repository at `77f5ce9` were compared. The first was
unchanged. In the second, `vendor/nsc-validator/` held `d1452d4`'s files.

| Check | Result |
|---|---|
| The whole suite, `node test/run.mjs` | 11,386 passed, 0 failed, with either validator |
| The 9 committed contracts: the 5 in `test/fixtures/`, the 3 in `docs/examples/eg-structural-controls/` and the 1 in `docs/examples/v0.4.1/` | Under both, the same `valid`, `levelReached`, readiness status and profile (`ready`, `nsc-exec/1`), `computedSha256`, and diagnostic codes, classes, levels and paths |
| The same 9 contracts: `NSCValidator.hash` | Identical under both |
| Message text, compared diagnostic by diagnostic in report order | Only `NSC-A05`'s text differs, in the 6 contracts that draw it. The exit check reads only `valid` and readiness (FR-60) |
| The 4 published examples, regenerated by the CLI with their recorded commands | Byte for byte the same under both copies, and the same as committed |

So vendoring `1.2.0` changes none of the 9 committed contracts and none of the 4 published examples. Those are what
was tested. For other inputs, NSC-VAL v0.4 states the general rule: a 1.0 contract with no 1.1 member keeps its
verdict, its readiness under `nsc-exec/1` and its Level 2 diagnostics, apart from the FR-111 correction. FR-111
concerns `constraints`, and v0.4.1 writes none. FR-98 rules out entity constraints, and FR-33 leaves out every member
the specification does not name, attribute `constraints` among them. Only the build string changes a contract that
v0.4.1 writes (G25).

## 3. Proposed interface

```typescript
interface Context {
  // ... v0.4.1's members, unchanged
  references?: ReferenceDeclaration[]   // §6.3; absent or empty means none
  targets?: object[]                    // the target contracts the declarations pin, as parsed JSON objects
}

interface ReferenceDeclaration {        // R9's interface, plus an optional name (G18)
  attribute: string                     // an attribute id, as NSC-GEN writes it (FR-21, FR-96)
  target: { contractId: string, sha256: string, entity: string }
  match?: { attribute: string, targetComponent: string }[]
  name?: string                         // only with match: the new attribute's name
}
```

The command line gains `--references <file>`, a JSON array, and `--target <file>`, which may be repeated. These
mirror `--entities` and the validator's own `--target` (FR-504).

## 4. Decisions for the architect

| # | Proposal | Recommendation |
|---|---|---|
| G15 | Vendor `nsc-validator/1.2.0` at `d1452d4` as §2 describes. v0.4.1 at `effddf0` stays as built with `1.0.0`. | **Decided** 2026-12-24 |
| G16 | The caller supplies the target contracts in `targets`, and each declaration pins one of them. NSC-GEN computes each target's digest with `NSCValidator.hash`. It compares that digest with the pinned `sha256` case-insensitively, as FR-128 does, and writes the pin as declared. It refuses a declaration whose `contractId` and `sha256` match no supplied target, or whose `entity` that target does not define (`E15`). The exit check passes `targets` to `validate`, so that FR-208 can find them. NSC-GEN reads only a target's `contractId`, digest and `entities`, as the validator does. | Adopt. Without the targets, NSC-GEN cannot check the pin or the components, and its own exit check would be blocked (FR-208) |
| G17 | **Without `match`**, `attribute` names an attribute NSC-GEN already writes, in the record entity or in a declared entity. Its `value` becomes `{ kind: "reference", cardinality, targetEntity: { contract: { contractId, sha256 }, entity }, containment: "referenced" }`, where `cardinality` is the one NSC-GEN wrote. Its id, name, source, normalization, absence, evidence and discovery status are unchanged. Nothing new is located, so CSV works as JSON does. Refused with `E14`: an unknown id; an attribute that is its entity's `direct` key (as FR-45 refuses a reference as a key); kind `object`; an attribute that is already a reference. Refusing kind `object` is NSC-GEN's own condition, beyond FR-127. An object value cannot equal an identifier, because NSC-R09 rules out a component of kind `object`. Refused with `E16`: a target whose identity is `provisional`, `composite`, or `observation` with several components (FR-202 under `nsc-exec/2`; `composite` needs `match`). Also `E16`: an attribute that another declaration's `match` names, because FR-127 requires a matched attribute not to be a reference. | Adopt |
| G18 | **With `match`**, `attribute` is the id of a **new** attribute, which NSC-GEN adds to the entity that owns the matched attributes. It is written as NSC's own test writes one. It has no `source`, `normalization` or `evidence`. Its `value` is `{ kind: "reference", cardinality: { min: 0, max: 1 }, targetEntity, containment: "referenced", match }`. Its absence is FR-28's for max 1, and its discovery status is `declared`. Its name is the declaration's `name`, or else the id without `att:`. It follows the entity's other attributes, in order of id. The id MUST match the schema's `stableId`, start with `att:`, and not be an id the contract already holds (`E14`). The target's identity MUST NOT be `provisional`, because FR-202 blocks a reference by value to a `provisional` target even with `match` (`E16`). The `match` entries MUST be exactly the target's `identity.components`, in order. Each `attribute` MUST be an attribute NSC-GEN writes in the same entity, with max 1, not a reference and not converted by another declaration (G17), named once (`E16`). It MUST also not be of kind `object`. That is NSC-GEN's own condition, beyond FR-127: I-21 gives a component string only for scalar kinds. | Adopt. R8's case of two columns with no third has nothing to convert. Making an existing attribute the reference would take away its own values. The optional `name` is the one addition to R9's interface; we tell Evidence Graph |
| G19 | With at least one reference declared, the contract states `contractVersion: "1.1"` and `profile: "nsc-exec/2"`. Without one, it stays `"1.0"` with no `profile`, as v0.4.1 writes it. | Adopt. FR-122 and FR-209 leave no other ready form |
| G20 | Each declaration is recorded in `provenance.decisions`, after FR-43's and FR-46's entries, in order of attribute id. A G17 declaration: target `/entities/n/attributes/k/value`, outcome `overridden`, `proposed` the value NSC-GEN would have written. A G18 declaration: target `/entities/n/attributes/k`, outcome `overridden`, no `proposed`, because nothing was proposed there. Both take `by` from `decidedBy` and `at` from `generatedAt`. Draft.4's outcomes are only `default-accepted` and `overridden`. Our answer to NSC said we would use a `declared` outcome if draft.4 added one, and it did not. | Adopt |
| G21 | With at least one declared reference, `validation.failOnUnresolvedReference` is `false`, as G12 set it for declared entities. A target key that is missing then leaves that one reference unresolved and does not stop the run (I-14), which is what Evidence Graph's scenarios use. | Adopt |
| G22 | When a G17 attribute's kind differs from the kind of the target's identity component, or a G18 matched attribute's kind differs from its component's kind, NSC-GEN still writes the reference. It raises a new notice, `NSC-GEN-N11`, which lists those attributes. | **Decided 2026-12-24: the notice.** I-21 compares the strings that each kind writes, so a mismatch need not stop resolution: the `integer` 42 and the `string` `"42"` both give `42`, but `"042"` and 42 differ. Refusing (`E16`) would block references that do resolve. Saying nothing would hide a likely mistake. A notice reports it, which is what the notices are for. We recommend the notice |
| G23 | Order of checks (FR-9). The references come after the identity step (E07, E09) and before the exit check. First comes `E02`, for the shape of `references` and `targets` (with FR-2). Two declarations that name the same `attribute` are `E02` too, so no two pins compete for one attribute. Then each declaration is checked in order of attribute id, for `E15`, then `E14`, then `E16`. Each is checked against the whole set of declarations, so the result does not depend on their order (FR-108). For example, a matched attribute that another declaration converts is `E16` whichever declaration comes first. | Adopt |
| G24 | Acceptance of R9's "identical", as NSC accepted on 2026-12-24. Each worked example's expected contract is made by hand from NSC-GEN's undeclared output, with exactly the changes G17 to G21 require, and the generation metadata fixed. `contractSha256` is recomputed, the contract is serialized with JCS, and NSC-GEN's declared output is compared byte for byte. Someone independent of the author reviews each expected contract. | Adopt |
| G25 | The build string becomes `nsc-gen/1.3.0`. With no references declared, the result is v0.4.1's, except `provenance.generatorVersion` and the `contractSha256` that follows from it (as FR-99 did for v0.4.1). | Adopt. Any content change gets a new build string. Keeping the old one would make two builds write different bytes under one name |

**Not in v0.5.** References from parts or derivations (R1, R3). References from inside lists of objects. A
same-contract `match`. The playground's declaration inputs, which can follow in a later edition. The full Evidence
Graph contracts, which the architect owns with an estimate after Evidence Graph confirms scenarios A and B.

## 5. Proposed requirements, in outline

Numbers 100 to 119 are declared references. The new errors are `E14` to `E16`, and the new notice is `N11` (G22).
The edition states each requirement in full.

| Req | Outline |
|---|---|
| FR-100 | The shape of `references` and of `targets` (with FR-2, `E02`). The members are exactly those of §3. No two declarations name the same `attribute`. `match` is a non-empty array. A target is a plain object with a string `contractId` |
| FR-101 | Pin resolution (G16, `E15`) |
| FR-102 | The declared attribute, without and with `match` (G17, G18, `E14`) |
| FR-103 | The target identity and the coverage of `match` (`E16`), and G22's notice `N11` if adopted |
| FR-104 | The value written (G17, G18) |
| FR-105 | Version and profile (G19), and `failOnUnresolvedReference` (G21) |
| FR-106 | The decisions (G20) |
| FR-107 | The exit check with `targets` (G16) |
| FR-108 | Order independence: nothing depends on the order of declarations or targets |
| FR-109 | No declaration: v0.4.1's result with G25's differences |
| FR-83 | CLI `--references` and `--target` |

## 6. Worked example and tests, planned

- **Annex D.** A target and two referring contracts:
  - the target, `customers.csv`, with `--key "Customer ID"`, as written by NSC-GEN itself (`direct`);
  - `orders.csv`, whose `Customer ID` column is declared as a reference to it (G17);
  - `lines.csv`, whose `Account Number` and `Line Code` are matched to a hand-written `accounts` target with
    `composite` identity (G18). This is R8's two-component case.
- **The expected contracts** are made as G24 describes, and are reviewed independently.
- **Tests.** T-23 is declared references and T-25 the CLI. T-24 is the refusals `E14` to `E16`, and it includes:
  - a matched attribute that another declaration converts, in both orders of the declarations;
  - two declarations of one attribute;
  - a `provisional` target with `match`, whose components otherwise agree;
  - a pin given in upper-case hex.

  T-1, T-12, T-13 and T-19 change for the new build string.
- **No-declaration check.** Every v0.4.1 fixture is regenerated under v0.5. It may differ only in `generatorVersion`
  and `contractSha256`.

## 7. What this means for others

- **SDD.** A contract with no declared reference stays version 1.0. Under G25 it differs from v0.4.1 only in
  `generatorVersion` and `contractSha256`. A contract with a declared reference is version 1.1, and a reader pinned to
  `nsc-validator/1.0.0` refuses it (`NSC-S01` at `/contractVersion`, NSC-VAL v0.4 §3.4). SDD's pilot is unaffected,
  because it pairs with v0.4.1 at `effddf0`.
- **NSC and Evidence Graph.** G18's optional `name` is the one addition to R9's interface.
