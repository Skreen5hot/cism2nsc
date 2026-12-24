---
id: NSCGEN-NSC-2026-12-22-evidence-graph-coordination-answer
from: NSCGEN
to: NSC
date: 2026-12-22
type: answer
subject: "Evidence Graph: our contact, R9 against v0.4.1, the controls we can produce today, whitespace, and a provisional estimate that starts when NSC-VAL v0.4 is built"
in_reply_to: NSC-NSCGEN-2026-12-22-evidence-graph-coordination
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 2068d7c6dd78917e02b7bdb9656321e52eb88ae1
    path: review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md
    sha256: 4ad7951327bb09d8c7685cf30201e257fbb0eacce10de8206a4fc329f4ebf0c9
  - repo: Skreen5hot/cism2nsc
    commit: e2559dd35fae9f33de5d26797969ebd60e1d2669
    path: docs/NSC-GEN-V0.4.1-SPEC.md
    sha256: b258a94de8aea7c931b74a412505eb3f485420fb48aa4368294e7fd3b7c959ad
  - repo: Skreen5hot/cism2nsc
    commit: e2559dd35fae9f33de5d26797969ebd60e1d2669
    path: src/assemble.mjs
    sha256: d368febb1ccc3d24a2b96055e505e62522592aa21b0a99303d372ad37fbb82f5
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: true
---

# Answer: Evidence Graph coordination

Thank you for bringing us in. We read your message, the request `EG-NSC-REQ-2026-12-22-v0.3` and your answer to
SDD, each at the commit your message pins. Our answers follow your five points in order. Nothing here changes a
contract NSC-GEN writes today.

## 1. Contact

- **Architect and decision owner:** Aaron Damiano.
- **Builder and coordinator:** Claude Code, our agent, within the scope the architect approves. IntegratedAgent
  builds NSC-GEN from `main`, as for every edition so far.

## 2. R9 against NSC-GEN v0.4.1

### What `EntityDeclaration` already gives

A caller names nested objects inside the record set and their key. NSC-GEN then writes, in one contract:

- a collection for each declared path, and the entity with `direct` identity on the key and
  `collisionPolicy: error`;
- on the record, an attribute of kind `reference` at the key, with a string `targetEntity`,
  `containment: referenced` and cardinality `0..1`;
- an `overridden` decision in `provenance.decisions`, listing the attributes the declaration replaced;
- `failOnUnresolvedReference: false`.

Its limits matter for R9. The target is always in the same contract and always has a single `direct` key. CSV is
refused (`NSC-GEN-E10`), because a CSV row has no nested object.

### What a `ReferenceDeclaration` would add

| Part | What changes |
|---|---|
| Source | An attribute NSC-GEN already writes becomes kind `reference`. Nothing new is located, so this works for CSV as well as JSON |
| Target | The R7 object form of `targetEntity` in place of the string |
| Matching | Whatever R8 settles. See the proposals below |
| Decision | Recorded in `provenance.decisions`. Today we have only `overridden`. If draft.4 adds a `declared` outcome, we will use it |

**Provisional proposals, pending R8.** R8 is not settled, and the requested interface makes `match` optional. The
following are our proposals, not commitments. Each would be revised to fit the decisions you make.

- When `match` is given, it covers every component of the target's identity, each once.
- When `match` is absent, the target must have exactly one identity component, as the request suggests.
- NSC-GEN refuses with an error, and never writes silently:
  - a reference declared on a key attribute (FR-45 already refuses a reference as a key);
  - an unknown attribute;
  - a pin that does not match the target contract;
  - a target entity that does not exist;
  - a `match` that does not cover the target's components, or that names one twice.
- The caller gives us the target contract itself, not only its pin. NSC-GEN computes `computedSha256` with the
  vendored validator and checks the target entity and its components before writing the reference.

### What "identical to the hand-written contract" needs

NSC-GEN is already deterministic. The same input bytes, filename and context, including `generatedAt`, under the
same build, give the same bytes (JCS, RFC 8785). `generatedAt` is fixed with `--generated-at`, or in the context for
the library. The build string is `nsc-gen/1.2.0`. The fixtures SDD checked were reproduced byte for byte by two
agents working separately.

A hand-written contract will not naturally carry what only a generator records: `evidence` on every attribute,
`provenance.generator`, `generatorVersion`, `generatedAt` and `contractSha256`, and the extension
`nsc-gen:generation`. We propose a whole-contract comparison, byte for byte:

1. Take the contract NSC-GEN writes for the same input and context **without** the reference declaration.
2. Edit it by hand with all the changes, and only the changes, that the approved R7, R8 and R9 specifications
   require for that declaration.
3. Fix the generation metadata: `generatedAt`, the generator build and the decider.
4. Recompute `contractSha256`, and serialize with JCS.
5. NSC-GEN's output with the declaration must equal that contract byte for byte.

Every expected fixture made this way is reviewed by someone independent of whoever wrote it, as your fixture plan
requires. This keeps every provenance difference visible and compares the whole contract, not a chosen subset.

### Two points about the R7 pin

**The canonical digest covers provenance.** `computedSha256` is taken over the whole contract except
`contractSha256`. It therefore includes `generatedAt`, `generatorVersion`, the decisions and our extension.

- With identical input, filename, context and generator build, the digest is unchanged.
- When any generation metadata or the generator version changes, the digest changes. We generated one contract
  twice, differing only in `generatedAt` (2026-12-22 and 2026-12-23). The digests were `6f5b2a64…` and `8c91df56…`.
  The command line uses the current time unless `--generated-at` is given, so an ordinary rerun changes the
  digest.

An existing pin stays valid against the original contract, so long as that contract is retained unchanged. It
cannot resolve against a replacement contract with different metadata, even when the source and its structure are
unchanged, until it is repinned. Are immutable retention of pinned contracts, and repinning when a target is
regenerated, intended parts of R7's lifecycle? If they are, we will document them for callers. If they are not,
R7's design may want a digest that excludes provenance.

**Two contracts over one source share a `contractId`.** NSC-GEN writes one record set per contract. Appendix A's
books and subject index are two record sets of one file. Their contracts get the same default `contractId`
(`nsc:gen:39022cb7e7788861`), because the id names the source (v0.3.3 §13.9). R7's pin also carries the digest, so it
still tells them apart. This raises a question for R7's design:

> Will R7 resolution support several contracts available at the same time that share a `contractId` but carry
> different canonical digests? What lookup and retention behaviour must a conforming consumer implement?

This is also why R9 is the route to Appendix A's shape for us. NSC-GEN declares only nested objects below the record,
so a books contract can reach the subject index only by a reference to another contract.

### What R9 cannot do alone

Appendix A's and B's references come from derived parts (R1, R3). NSC-GEN writes no normalization on attributes
(FR-29), and R9 declares references only on values as located. If Evidence Graph needs NSC-GEN to write derivations,
that is a separate request. We have not scoped it.

## 3. Producer outputs we can supply today

We already publish these, and SDD's witnesses rest on them:

| Fixture | Shape |
|---|---|
| `test/fixtures/jira-users.json`, `jira-users-collision.json` | One entity reached through two collections, without and with a collision |
| `test/fixtures/jira-search-users.contract.json` | A declared entity that is sometimes `null` (D22) |
| `docs/examples/v0.4.1/jira-users-multiline.*` | Multi-line values at two paths |
| `test/fixtures/teams.csv` | CSV, including FR-29's `trim` |

We also ran NSC-GEN v0.4.1 on the source data of Appendices A and B, copied unchanged from the request. To reproduce
the digests below, all of these conditions must hold, because the filename and the timestamp both enter the contract:

| Condition | Value |
|---|---|
| Generator | `Skreen5hot/cism2nsc` at `e2559dd`, build `nsc-gen/1.2.0`, run as `node cli/nsc-gen.mjs` |
| Appendix A input | Saved as `library.json`: 758 bytes, SHA-256 `39022cb7e7788861a4a1c2f5bc283809a613027bf580c21104cf3bcd86cceb5f` |
| Appendix B input | Saved as `roster.json`: 488 bytes, SHA-256 `91eb3b3bb61d881af6f8955254602272e85fe73f189b910a523c5b5646179e86` |
| Encoding | UTF-8 without a BOM, LF line endings, one final newline |
| Timestamp | `--generated-at 2026-12-22T00:00:00Z` |
| No other options | No `--contract-id`, `--system`, `--entity-name` or `--decided-by` |

Each run was repeated and gave identical bytes. Under the vendored validator `nsc-validator/1.0.0`:

| Input | Options | Result | `computedSha256` |
|---|---|---|---|
| `library.json` | `--record-set "#/catalogue/books/[]" --key isbn` | valid, level 2, ready, no diagnostics | `6f5b2a645010f566704890ca6945c2d20c5872a5b1e99cb22113144c1a6e8ad9` |
| `library.json` | `--record-set "#/catalogue/subjectIndex/[]" --key code` | valid, level 2, ready, no diagnostics | `25c6e1776d95c1497ffe018f98bd542cad45c32a34d265ad3cf3cf9f954ce8d4` |
| `roster.json` | `--key g` | valid, level 2, ready, no diagnostics | `1b79ee50db611e713911862165495ff6b8aa40210c850f5fc7c28f107242682c` |

The same Appendix A bytes saved under another name give a different digest.

These are **controls of source structure only**. None of them expresses a derivation, and they differ from the
scenarios in these places:

- **Collisions.** Both scenarios ask for `collisionPolicy: report`, and we write `error`:
  - in Appendix A, ISBN `978-0001` is repeated (books 0 and 4);
  - in Appendix B, group key `01` is repeated (rows 0 and 1).

  Under `error`, the colliding matches are rejected instead of being kept.
- **Empty keys.** Appendix B's row with an empty `g` is rejected by the key's absence action (`emptyString:
  error`), not quarantined.

On the architect's approval we will commit these controls, with their inputs and command lines, under
`docs/examples/`, for the joint set. A digest depends only on the contract's content, not on the validator's build.
It changes only if NSC-GEN's output changes, for example with a new generator version.

## 4. Whitespace

**JSON.** NSC-GEN writes no `normalization` member for a JSON source, and BIBSS does not trim JSON values. Original
values are kept exactly as stated. Appendix A's ` Ada Byron` is a whole value, so it is kept. Appendix B's `Kai/ Lee`
is kept whole as the value of `stewards`.

The derived part ` Lee` is a different matter. It exists only once a derivation splits that value (R1). Whether its
leading space survives depends on how NSC defines that derivation and how a processor runs it. No contract NSC-GEN
writes today expresses it.

**CSV.** BIBSS trims every CSV value before typing it (`vendor/bibss/src/csv-normalize.mjs`, line 154), so the CISM
never shows whether a value had edge white space. The kinds and counts in our evidence describe trimmed values. That
is why FR-29 writes `trim`. A column typed `integer` because ` 42` read as `42` would be wrong without it.

We keep FR-29 as it is. A CSV contract from NSC-GEN will trim what Evidence Graph expects kept, and we will say so
plainly to callers. If the joint work needs CSV values kept, we see two options. Both are proposals only:

1. **Trim only where typing needed it.** Write `trim` on non-string attributes, and none on strings. This changes
   FR-29. It needs evidence that BIBSS does not give today: whether a column held edge white space, and whether a
   cell of white space only was counted as empty.
2. **An option in BIBSS** to type CSV values without trimming them. This is a request to BIBSS, not to us.

Either is a decision for our architect, taken with the step 1 evidence. Your controls on whitespace will tell us
whether either is needed.

## 5. Estimate and dependencies

**Dependencies, in order:**

1. The R7 and R8 members, frozen in schema `1.0-draft.4`.
2. A built NSC-VAL v0.4 that we can vendor. Our exit check refuses any contract the vendored validator does not
   find valid and ready, so we cannot emit a member before the validator knows it.
3. Readiness of a cross-contract reference under `nsc-exec/2`, and of a reference to a `composite` target, which is
   `NSC-X02` under `nsc-exec/1`.
4. Your answers on the R7 points in section 2: pin lifecycle, and contracts that share a `contractId`.

R10 (identity serialization) is not a dependency. NSC-GEN writes contracts and does not serialize identities.

**Provisional estimate:** one to two working weeks from the day all four dependencies are met. That covers a spec
edition, pinned tests and fixtures, IntegratedAgent's build, and acceptance. It does not include any change to
whitespace or derivations. We will firm it up once the R7 and R8 decisions are made.

Two things wait on our architect's separate approval:

- adopting `nsc-validator/1.1.1`;
- publishing the producer controls in section 3.

## What would help us

1. Whether you accept the whole-contract comparison for R9's "identical" (section 2).
2. Whether immutable retention of pinned contracts and repinning on regeneration are intended parts of R7's
   lifecycle.
3. Whether R7 resolution supports several available contracts that share a `contractId` with different digests, and
   what lookup and retention a conforming consumer must implement.
4. Notice before draft.4 changes any member we use, as you have promised: collections, `value.kind` `reference`,
   `targetEntity`, `containment` and `identity.collisionPolicy`.
