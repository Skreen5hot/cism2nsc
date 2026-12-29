# CISM-to-NSC Service Specification (NSC-GEN) v0.5.1

Dec 28, 2026 · @Aaron Damiano

**Status:** Final, 2026-12-29. The architect accepted the build on 2026-12-29 at commit `679338e220c9075a2b6d1032841d71b059c76488` (`679338e`), after the browser test `docs/NSC-GEN-V0.5.1-UAT.md` passed on the published working app. Its steps 1 to 12 are v0.5's, and steps 13 to 18 are new. The specification, pinned test and plan were reviewed and accepted in internal thread BLD-2026-12-28-001. IntegratedAgent built the playground, and the build was reviewed and accepted in internal thread BLD-2026-12-28-003, which added FR-114's rule for values a target cannot write as text. Decisions G27 to G30 were made by the architect on 2026-12-28, after testing the v0.5 build: the working app must declare references to other contracts, and show the contracts they refer to, before v0.5 is announced to other teams. v0.5 is final at `d0a701c` (`NSC-GEN-V0.5-SPEC.md`), and its decisions G15 to G26 stand. It pins NSC-VAL v0.4, with NSC decisions D21 to D23 and D43 (see "Reference" below). **Edition:** build edition, prepared for an IntegratedAgent build loop of the playground module only. **Repository:** `Skreen5hot/cism2nsc`. NSC-GEN v0.4.1 at `effddf0` stays as built, with `nsc-validator/1.0.0`.

NSC-GEN turns a BIBSS structural model (CISM) into a Normalized Source Contract that is valid and ready for execution, with no human input required. It does not change BIBSS, the NSC validator or SchemaAlignment.

**What v0.5.1 changes from v0.5.** The working app, and nothing else. v0.5 let a caller declare a reference to an entity of another contract (§6.3), but its working app had no input for one. A person testing the build could see references only on the command line, and the table named a reference's target only by the pin, `reference to ent:# in nsc:example:customers`. v0.5.1 lets the page declare references and hold their targets, names the target's entity and key in the table, and lists each target with its digest. The library, the command line and every contract are v0.5's.

| Change | Where | Why |
| --- | --- | --- |
| The page declares references: a References box, a Target contracts file chooser that takes several files, and a button that clears them | FR-71, FR-73, FR-78, FR-110 | G27 |
| Two sample buttons, `orders.csv` and `lines.csv`, load Annex D's source, declaration and target | FR-72 | G27 |
| The kind column names the target's entity and key, read from the supplied target | FR-76, FR-111, FR-112 | G28 |
| A Target contracts list: each target's contract id, digest, entities with their keys, and the attributes that pin it | FR-113, FR-114 | G29 |
| The build string stays `nsc-gen/1.3.0` | §4, FR-109 | G30. No contract changes |
| Test group T-26, in the playground's pinned test | §12 | The changes above |

v0.5's own changes from v0.4.1 are listed in `NSC-GEN-V0.5-SPEC.md`. In short, v0.5 lets a caller declare that an attribute refers to an entity of another contract, pinned by that contract's id and digest, as Evidence Graph's R9 asked (§6.3), and vendors `nsc-validator/1.2.0`.

**What G27 to G30 decide.** Decided by the architect on 2026-12-28.

| # | Decision | Where |
| --- | --- | --- |
| G27 | The working app declares references with a References box (JSON, as for entities) and a Target contracts file chooser, and two sample buttons load Annex D | FR-71 to FR-73, FR-110 |
| G28 | The kind column names the target's entity and key, read from the supplied target | FR-76, FR-111, FR-112 |
| G29 | A Target contracts list shows each target's contract id, digest, entities with their keys, and what pins it | FR-113, FR-114 |
| G30 | The build string stays `nsc-gen/1.3.0`: only the working app changes | §4 |

**Reference.** NSC-VAL v0.4, ratified by NSC's architect and released as `nsc-validator/1.2.0`: `Skreen5hot/nsc`, commit `d1452d4a51587e73e1c1283e24316e5293b08f12`, path `docs/NSC-VAL-V0.4-SPEC.md`, sha256 `0ce67a8deccb8cd8fda845dfe776459e357583aedaa4cb3f989550e43a70938d`. §6.3 writes for its FR-122, FR-127, FR-128, FR-202, FR-208 and FR-209, its §3.4 (contract versions and profiles), its §7.1 (the `targets` option), and its I-21 to I-23 and D43 (§13.7). It restates D21 to D23 in §13.7, I-1 to I-16.

The pins of v0.4.1 stay for D21 to D23 as first decided. NSC decision D21, amending NSC-VAL v0.3 Annex B.7 and its build edition §13.7: `Skreen5hot/nsc`, commit `ae2faae6c677b7de6965b2b9ae395c6e8a549307`, path `docs/NSC-D21-IDENTITY.md`, sha256 `065e1e0cff340a53d29e04c949d3419d54255f3db653ea45eb71f2b3ca177476`. NSC decisions D22 (a `null` node at a collection's path is not a match; Annex B.7 I-15 and B.2) and D23 (a reference with max `*` resolves value by value; I-16): `Skreen5hot/nsc`, commit `8806da9adf017de517ec055b74d67f9b876bd299`, path `docs/NSC Validator Specification (NSC-VAL) v0.3.md`, sha256 `1f007d3f966c0db5138a018898d6b76fe343cf5c391463d742cbf9d35bb67c38`. Where these decisions and this specification differ on what a contract means when it is run, NSC's text governs.

Earlier changes are listed in the versions they belong to: v0.5 in `NSC-GEN-V0.5-SPEC.md`, v0.4.1 in `NSC-GEN-V0.4.1-SPEC.md`, v0.4 in `NSC-GEN-V0.4-SPEC.md`, v0.3.6 in `NSC-GEN-V0.3.6-SPEC.md`, v0.3.5 in `NSC-GEN-V0.3.5-SPEC.md`, v0.3.4 in `NSC-GEN-V0.3.4-SPEC.md`, v0.3.3 in `NSC-GEN-V0.3.3-SPEC.md`, v0.3.2 in `NSC-GEN-V0.3.2-SPEC.md`, v0.3.1 in `NSC-GEN-V0.3.1-SPEC.md`, v0.3 in `NSC-GEN-V0.3-SPEC.md`.

**How to read identifiers.**

| Form | Means | Example |
| --- | --- | --- |
| `§N.M` | Section N.M of this document | `§5` |
| `FR-n` | One atomic requirement | `FR-40` |
| `T-n` | One conformance test group (§12) | `T-6` |
| `NSC-GEN-Enn`, `NSC-GEN-Nnn` | An error or notice code in a result (§9) | `NSC-GEN-N08` |
| `NSC-Xnn` | A diagnostic of the NSC validator | `NSC-R09` |

§16 to §19 are the worked examples (Annexes A to D). They are numbered so that a module can cover them.

Requirement numbers: 1 to 9 the interface, 10 to 18 record sets, 20 to 35 mapping, 40 to 46 identity, 50 to 57 evidence and provenance, 60 to 63 the result, 70 to 79 the playground, 80 to 83 the command line, 90 to 99 declared entities, 100 to 109 declared references, 110 to 114 the working app's references.

**What is already in the workspace and MUST NOT be rebuilt.**

| Path | What it is |
| --- | --- |
| `src/`, `cli/nsc-gen.mjs` | The library and the command line of v0.5, built at `d0a701c` and accepted by the architect on 2026-12-28. v0.5.1 changes neither (G30). Only the playground module is built for v0.5.1 |
| `vendor/bibss/` | BIBSS v1.7, copied unchanged from `Skreen5hot/BIBS` at commit `1e5bdc6`: the 17 files of `src/` and `vendor/papaparse.mjs`, at the same relative paths. `vendor/bibss/src/bibss.mjs` exports `BIBSS`, with `infer(input: string \| Uint8Array, config?: object) -> { cism: object \| null, diagnostics: object[] }` |
| `vendor/nsc-validator/` | The NSC validator, NSC-VAL v0.4, build `nsc-validator/1.2.0`, copied unchanged from `Skreen5hot/nsc` at commit `d1452d4` (tag `v1.2.0`): `LICENSE`, the 14 files of `src/`, and `vendor/PROVENANCE.md`, `vendor/nsc-schema-validate.mjs` and `vendor/sha256.mjs`, at the same relative paths. Used exports: `NSCValidator` from `src/nsc-validator.mjs`, with `validate(input, options?: { targets?: object[] }) -> ValidationReport` and `hash(contract: object) -> string`; `canonicalize(value) -> string` from `src/jcs.mjs`; `admit(input) -> object` from `src/admission.mjs`, which throws `Inadmissible` for a value NSC-VAL v0.4 §4.2 does not admit; `sha256Hex(bytes: Uint8Array) -> string` from `vendor/sha256.mjs` |
| `vendor/PROVENANCE.md` | The source, commit and SHA-256 of every vendored file |
| `test/run.mjs`, `test/_assert.mjs` | The test runner, copied from `Skreen5hot/nsc`. It runs every `test/*.test.mjs` |
| `test/jsonpath-eval.mjs` | A test-only evaluator of the NSC JSONPath profile, used by T-12. Not part of the library |
| `test/fixtures/` | `teams.csv`, `jira-search.json`, `jira-users.json`, `jira-users-collision.json`, the declaration files `jira-users.entities.json` and `jira-search.entities.json`, and the expected contracts `teams.contract.json`, `jira-search.contract.json`, `jira-users.contract.json`, `jira-users-collision.contract.json` and `jira-search-users.contract.json`; and for Annex D, `customers.csv`, `accounts.csv`, `orders.csv`, `lines.csv`, the declaration files `orders.references.json` and `lines.references.json`, the targets `customers.contract.json` and `accounts.contract.json`, and the expected contracts `orders.contract.json` and `lines.contract.json` (§12.1). The expected contracts at build `nsc-gen/1.3.0` are written with the v0.5 pinned tests, before the build |
| `test/<module>.test.mjs` | One pinned test per module of §11, `test/entities.test.mjs` and `test/references.test.mjs` included. Read-only |
| `test/acceptance.test.mjs` | The pinned acceptance test (§12.3). Read-only |

The library code imports only from `vendor/` and `src/`. It does not import from `test/`.

---

## 1. Purpose and scope

NSC-GEN is a mechanical transcription. It writes down what BIBSS observed in the form the NSC schema requires, and it decides nothing about meaning.

| In scope | Out of scope |
| --- | --- |
| One source artifact: one CSV file or one JSON document | Several artifacts in one contract |
| One record set, one entity, its attributes | Deciding which nested objects are entities of their own |
| Entities the caller declares inside the record set, each with its key, and references to them, including objects that are sometimes `null` (§6.2) | Lists of objects and nested declarations as entities (§14) |
| References the caller declares from an attribute to an entity of another contract, pinned by that contract's id and digest (§6.3) | References from the parts of a value or from inside a list of objects, and any reference NSC-GEN would have to infer (§14) |
| Paths become locators, type counts become evidence | Detecting dates, URIs, keys or references |
| Safe defaults for identity, absence and cardinality | Renaming, labelling or mapping to an ontology |
| Reporting what a person may want to refine, such as multi-line cells | Making that refinement, such as a `split` |
| A self-check with the NSC validator before returning | Reading declared schemas such as the Jira fields call |

The output is a starting contract. A person or a later service may sharpen it: name the key, split a multi-valued cell, mark a date. Each of those is a recorded decision on top of this contract, not part of generating it. Declaring an entity (§6.2) or a reference (§6.3) is the same kind of decision, made by the caller before generation and recorded in the contract (FR-46, FR-106).

## 2. Place in the pipeline

NSC-GEN sits between BIBSS and the Semantic Data Dictionary, and it calls the NSC validator on its own output.

1. Raw data (CSV or JSON) goes to BIBSS, which returns a CISM.
2. **NSC-GEN** takes the CISM and facts about the source file, and returns an NSC.
3. The NSC validator checks that NSC. NSC-GEN runs this itself as its exit check.
4. The Semantic Data Dictionary service takes the NSC.

| Dependency | Version | How it is used |
| --- | --- | --- |
| BIBSS | v1.7 (`Skreen5hot/BIBS` commit `1e5bdc6`), vendored | Called in-process by `fromSource`. `generate` uses only its widening lattice, `foldResolve` from `vendor/bibss/src/primitive-resolve.mjs`, to give a shared attribute one kind (FR-96) |
| NSC validator | NSC-VAL v0.4, build `nsc-validator/1.2.0` (`Skreen5hot/nsc` commit `d1452d4`), vendored | `validate` for the exit check, with the supplied targets (FR-107); `hash` for the contract digest and for each target's (FR-101); `canonicalize` for `serialize`; `sha256Hex` for the source digest |
| NSC schema | v1.0 draft 4, frozen on 2026-12-24 | Bound through the validator. NSC-GEN holds no copy |

NSC-GEN reads a CISM as `BIBSS.infer` returns it, or as BIBSS's `cism` adapter writes it out. Since v1.7 both carry every member NSC-GEN reads: `version`, `root`, `sampling`, `inputSource`, and for CSV `csv`. They give the same contract (T-9).

The library runs on Node.js 20 and 22 and in current browsers.

## 3. Principles

| # | Principle | Consequence |
| --- | --- | --- |
| P1 | **Transcribe, do not judge.** | Kinds come from BIBSS's resolved type and nothing else. A column of ZIP codes that BIBSS typed as string stays a string. A cell with line breaks stays one string. A nested object is an entity only when the caller says so: a CISM holds no count of distinct values, so it cannot show that an object repeats or which member is its key |
| P2 | **Never assert an obligation from an observation.** | A field present in every sampled record is still `min: 0`. The evidence carries the count |
| P3 | **Never drop data silently.** | Nested structure the contract cannot express flat is carried whole. Anything left out is listed in the result and in the contract |
| P4 | **Default acceptance reaches the end.** | With no options, any contract returned is valid and ready (decision D9 of the validator spec) |
| P5 | **Deterministic and pure.** | Same CISM and context give the same bytes. No clock, no randomness, no network, no file access in the library |
| P6 | **Edge-canonical.** | The library runs unchanged in a browser and in Node.js, with no runtime dependency beyond the vendored files |

## 4. Interface

`src/nsc-gen.mjs` exports one object. Every function is synchronous and never throws.

```typescript
export const NSCGen: {
  generate(cism: object, context: Context): Result
  fromSource(input: Uint8Array | string, options: SourceOptions): Result
  serialize(contract: object): string   // RFC 8785 canonical form (FR-55)
  readonly build: "nsc-gen/1.3.0"
}

interface Context {
  name: string          // file name of the source artifact
  sha256: string        // SHA-256 of the complete source bytes, 64 lower-case hex characters
  generatedAt: string   // RFC 3339 date-time, supplied by the caller
  system?: string       // default "unknown"
  contractId?: string   // default "nsc:gen:" + first 16 hex characters of sha256
  entityName?: string   // default "row" for CSV, "record" for JSON
  recordSet?: string    // CISM node id as NSC-GEN writes it (FR-57); overrides section 5
  key?: string          // attribute name; overrides section 7
  decidedBy?: string    // recorded with an override; default "caller"
  entities?: EntityDeclaration[]   // section 6.2; absent or empty means none
  references?: ReferenceDeclaration[]   // section 6.3; absent or empty means none
  targets?: object[]    // the target contracts the references pin, as parsed JSON objects (FR-100)
}

interface EntityDeclaration {      // FR-90
  id: string            // the entity's logical id, e.g. "user"; the entity id is "ent:" + id
  name?: string         // the entity's name; default: id
  key: string           // the name of a member of the declared objects, as the CISM names it
  paths: string[]       // the declared objects: CISM node ids as NSC-GEN writes them (FR-57)
}

interface ReferenceDeclaration {   // FR-100; Evidence Graph's R9, with an optional name
  attribute: string     // without match: an attribute id NSC-GEN writes (FR-21, FR-96); with match: a new id
  target: { contractId: string, sha256: string, entity: string }   // the pin: the target's contractId and computedSha256
  match?: { attribute: string, targetComponent: string }[]       // one entry per identity component of the target, in order
  name?: string         // only with match: the new attribute's name; default: attribute without "att:"
}

type SourceOptions = Omit<Context, "sha256"> & { sample?: boolean, delimiter?: string }

interface Notice { code: string, message: string, items?: string[] }

interface Result {
  ok: boolean
  contract: object | null        // null whenever ok is false
  report: object | null          // the validator's report on the contract, when the exit check ran
  notices: Notice[]              // section 9
  error: { code: string, message: string } | null
  bibssDiagnostics?: object[]    // fromSource only
}
```

| Req | Requirement |
| --- | --- |
| FR-1 | `generate` MUST be a pure function of its two arguments. It MUST NOT read the clock; `generatedAt` comes from the context. It MUST NOT modify either argument. |
| FR-2 | `generate` MUST return error `NSC-GEN-E02` when the context is not a plain object, or `name` is not a non-empty string, or `sha256` does not match `^[0-9a-f]{64}$`, or `generatedAt` is not a date-time as defined below, or an optional member other than `entities`, `references` and `targets` is present and is not a non-empty string, or `entities` is present and does not meet FR-90, or `references` or `targets` is present and does not meet FR-100, or any string member holds an unpaired surrogate (a UTF-16 code unit from U+D800 to U+DFFF that is not half of a surrogate pair, which the vendored validator refuses to admit), or `contractId` is present and does not match the schema's `stableId` pattern `^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$`. |
| FR-3 | `generate` MUST return `NSC-GEN-E01` when the CISM is not an object, or its `version` is not `"1.7"`, or it has no `root` node, no `inputSource`, or no `sampling` member. Supporting a later CISM version is a change to this specification. The CISM may be the object `BIBSS.infer` returns or the one the `cism` adapter writes out. |
| FR-4 | The source format is `csv` when `cism.inputSource` is `"csv"`, otherwise `json`. |
| FR-5 | `fromSource` MUST compute the SHA-256 of the complete input bytes with `sha256Hex` (a string is encoded as UTF-8 first), call `BIBSS.infer`, and pass the CISM to `generate` with the options as context, `sample` and `delimiter` removed and `sha256` added. |
| FR-6 | `fromSource` MUST disable BIBSS sampling by passing `sampleSize: Number.MAX_SAFE_INTEGER`, unless `sample` is `true`, in which case BIBSS's default applies. When `delimiter` is given, it passes it as BIBSS's `delimiter` setting, which skips detection; BIBSS rejects a delimiter it cannot split on, which gives `E08` (FR-7). It passes no other BIBSS configuration. |
| FR-7 | When BIBSS returns no CISM, `fromSource` MUST return `NSC-GEN-E08` and pass BIBSS's diagnostics through in `bibssDiagnostics`. When it returns a CISM, `bibssDiagnostics` holds its diagnostics too. |
| FR-8 | Neither function may throw. An unexpected exception is returned as `NSC-GEN-E99`. |
| FR-9 | `generate` checks in this order and stops at the first error: the context (E02); the CISM (E01); the record set (E03, E04, and E01 under FR-18); the declared entities (E10, E12, E11, E13, in that order: FR-91, FR-92, FR-93, FR-96); the attributes (E06, E05); the identity (E07, E09); the declared references, each declaration in order of its `attribute` and for each `E15`, then `E14`, then `E16` (FR-101 to FR-103, FR-108); the exit check (E99). With no declared entity the fourth step does nothing, and with no declared reference the seventh does nothing. |

**Date-time (FR-2).** `generatedAt` is a date-time when it matches `^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$` and its fields are in range: the month 01 to 12; the day 01 to the last day of that month, with February 29 only in a leap year of the Gregorian calendar; the hour 00 to 23; the minute 00 to 59; the second 00 to 60; an offset's hour 00 to 23 and minute 00 to 59. `T` and `Z` are upper case.

Every value this accepts, the NSC schema's `date-time` format accepts too, so a context that passes FR-2 never fails the exit check on `generatedAt`. The rule is stricter than the schema's check in three places, on purpose: the schema's check accepts `2026-04-31` and `2026-02-30`, and a lower-case `t` and `z`.

## 5. Record-set selection

The record set is the one CISM object node whose instances are the records. It becomes the contract's single collection and single entity.

| Source shape | Record node | Collection locator |
| --- | --- | --- |
| CSV | The root | `rows`, `*` |
| JSON array of objects | The root | `jsonpath`, `$[*]` |
| JSON object holding one array of objects (a Jira search response) | That array's item node | `jsonpath`, `$.issues[*]` |
| JSON object with no array of objects | The root, as a single record | `jsonpath`, `$` |

| Req | Requirement |
| --- | --- |
| FR-10 | For CSV the record node is the root. A root that is not an object node is `NSC-GEN-E03`. |
| FR-11 | For JSON with `inputSource` of `json-array` and no `recordSet`, the record node is the root. A root that is not an object node is `NSC-GEN-E03`. A scalar root (`json-value`) is `NSC-GEN-E03`. |
| FR-12 | For JSON with `inputSource` of `json-object` and no `recordSet`, the candidates are the root's properties whose target is an array with an object item node. With no candidate, the root is the record node. With one, its item node is. With several, the candidate with the most items (`itemType.occurrences`) is chosen, the first in CISM order on a tie, and notice `NSC-GEN-N03` lists the item node ids of them all. |
| FR-13 | `recordSet`, when given, names a node by its id as NSC-GEN writes it (FR-57): it selects the node whose id, written by FR-57, is exactly `recordSet`, so an id copied from `N03`, `recordNode` or a notice can be passed back. That node MUST be an object node reached from the root through properties and array items only. Anything else is `NSC-GEN-E04`, including a raw id holding `%`, which names no node. A raw id holding an unpaired surrogate is refused earlier, with `NSC-GEN-E02` (FR-2, FR-9). It is not available for CSV: a `recordSet` with a CSV CISM is `NSC-GEN-E04`. |
| FR-14 | The collection expression is `$`, then `[*]` when `inputSource` is `json-array`, then one step per edge on the path to the record node: a property step (FR-15) or `[*]` for an array item. |
| FR-15 | A property step is `.name` when the name matches the `name` rule of the NSC JSONPath profile (NSC-VAL v0.4 §13.1, unchanged since v0.3.2: a first character that is an ASCII letter, `_` or at or above U+0080, then those or ASCII digits), otherwise `['name']` with `\` and `'` each escaped by a backslash. A name holding a character from U+0000 to U+001F, or an unpaired surrogate, cannot be written in the profile: on the path to the record node that is `NSC-GEN-E04`. |
| FR-16 | When the record node is not the root, notice `NSC-GEN-N01` MUST list the members off the path: for every object node on the path from the root to the record node, the record node excluded, the ids of its properties' target nodes that are not on the path. These are envelope members at any depth: `startAt` and `total` in a Jira search response, and `#/payload/next` in `{"payload": {"items": [...], "next": "n"}}` with record set `#/payload/items/[]`. |
| FR-17 | The sample size is the record node's `occurrences` minus its `nullCount`. |
| FR-18 | When the record node is the root, its `occurrences` MUST equal `cism.sampling.sampleSize`. Otherwise the CISM is inconsistent and the result is `NSC-GEN-E01`. |

Only top-level arrays are candidates. A record set deeper in the document, such as `#/issues/[]/fields/components/[]`, is reachable with `recordSet`.

FR-18 compares `occurrences`, not the sample size of FR-17: a null element of a root array, as in `[null, {"a": 1}]`, is a value BIBSS examined but not a record. When the record node is not the root, `sampling` counts root values, not records (a JSON object is one root value), and no comparison applies.

A CISM node id is the string in the node's `id` member, such as `#`, `#/Team ID` or `#/issues/[]/fields/labels/[]`. NSC-GEN never builds one; it only reads them.

## 6. Mapping rules

Each member of the record node becomes at most one attribute. Nested objects are flattened into the same entity; nested lists of structures are carried whole. A nested object the caller declares as an entity is the exception (§6.2).

### 6.1 The record entity

Everything in §6.1 applies to the record entity. §6.2 applies it again, with stated changes, to the objects of a declared entity.

| CISM member of the record | NSC attribute | Example locator |
| --- | --- | --- |
| Primitive: string, integer, number, boolean | Kind `string`, `integer`, `decimal`, `boolean`; max 1 | `$.key`, column `Team ID` |
| Primitive that was always null (`primitiveType` `null`) | Left out |  |
| Object with properties | None for the object. Its members are mapped in turn, with the longer path | `$.fields.assignee.accountId` |
| Object with no properties | Left out |  |
| Array of primitives | One attribute, kind from the item type, max `*` | `$.fields.labels[*]` |
| Array that was always empty (`itemType` null), or whose items were always null | Left out |  |
| Array of objects, of arrays, or of mixed structure | One attribute, kind `object`, max `*` | `$.fields.components[*]` |
| Union (sometimes an object, sometimes an array or a primitive) | One attribute, kind `object`, max 1 | `$.fields.u` |

| Req | Requirement |
| --- | --- |
| FR-20 | Attributes MUST appear in CISM property order, depth-first. |
| FR-21 | An attribute's id is `att:` followed by the encoded id of the CISM node it was drawn from: the primitive, the array, or the union. The entity id is `ent:` and the collection id `col:` followed by the encoded record node id. The artifact id is `art:source`. |
| FR-22 | Encoding replaces `%` and every whitespace character with its UTF-8 bytes as `%XX` in upper-case hex, and changes nothing else. A whitespace character is one matched by ECMAScript's `\s`, the class the NSC schema's `stableId` pattern rejects; it includes U+00A0, U+2028 and U+FEFF. `#/Team ID` becomes `att:#/Team%20ID`. |
| FR-23 | An attribute's name is the property names from the record node down, joined by `.` (`fields.summary`). For CSV it is the header. |
| FR-24 | For CSV the locator language is `column` and the expression is the header exactly as the CISM names it. A header that is empty, or that holds an unpaired surrogate (possible only when `fromSource` is given a string), is `NSC-GEN-E06`. For JSON the language is `jsonpath` and the expression is `$` followed by the steps of FR-15 from the record node, with `[*]` appended for an array. |
| FR-25 | Every locator has confidence `observed`. The collection, the entity and every attribute have discovery status `observed`. |
| FR-26 | A JSON member is left out, with notice `NSC-GEN-N06`, when its name cannot be written in the profile (FR-15: it holds a control character or an unpaired surrogate), or when its attribute name (FR-23) would be the empty string. The second happens only for a member of the record node itself whose name is `""`: the schema requires a non-empty attribute name. A nested member named `""` gives a name such as `a.`, which is kept. A member left out here takes its descendants with it; they are not listed. |
| FR-27 | Cardinality `min` is 0 for every attribute, except a key named under section 7. |
| FR-28 | Absence is `missing: no-observation`, `null: no-value`, `emptyString: no-value`, and `emptyArray: no-value` when max is `*`, otherwise `not-applicable`. |
| FR-29 | No attribute carries normalization operations. A CSV contract carries `normalization` with `deterministic: true`, `closedOperationVocabulary: true` and `defaultStringOperations: [{ "operation": "trim" }]`, because BIBSS trims CSV values before typing them. A JSON contract has no `normalization` member. |
| FR-30 | A member left out under this section has exactly one reason, taken in this order: a repeated CSV header (FR-35, notice `NSC-GEN-N10`); its JSON name (FR-26, notice `NSC-GEN-N06`); otherwise no observed values (a primitive that was always null, an object with no properties, an array that was always empty or held only nulls), notice `NSC-GEN-N02`. Each notice lists only the members whose reason is its own: a repeated header is in `N10` only and an unwritable name in `N06` only, even when the member also has no observed values, so `N02` lists only members left out for no observed values. The descendants of a member left out are not examined and are not listed. An attribute whose type distribution holds more than one non-null type is listed in `NSC-GEN-N04`. An attribute of kind `object` is listed in `NSC-GEN-N05`. |
| FR-31 | A record node that yields no attribute is `NSC-GEN-E05`. The error carries the notices that left every member out (`NSC-GEN-N02`, `NSC-GEN-N06`, `NSC-GEN-N10`), so the caller can see why (FR-62). `NSC-GEN-E06` is raised before any member is mapped and carries no notice from this section. |
| FR-32 | An attribute of kind `string` whose primitive node (or, for an array, primitive item node) has `multilineCount` greater than 0 is listed in notice `NSC-GEN-N08`, and its count is recorded under FR-52. The attribute is otherwise unchanged: no `split`, no change to kind or cardinality. |
| FR-33 | The contract carries exactly the members this specification names, with the values it gives. A member it does not name is absent: for example the artifact has no `encoding` and its `dialect` no `sheet`, collections and attributes have no `name` beyond FR-23 and no `description`, and the contract has no `$schema` and no `description`. |
| FR-34 | For CSV, the artifact's `dialect` is `{ delimiter, quoteChar, headerRows: 1 }`, with `delimiter` and `quoteChar` copied from the CISM's `csv` member: the delimiter and quote character BIBSS read the file with. `csv.delimiterSource` (`detected`, `fallback` or `configured`) is recorded under FR-52. When it is `fallback`, BIBSS found no delimiter and read the file with its default; the contract states that default, so that a reader splits the file as BIBSS did, and notice `NSC-GEN-N09` is raised. A CSV CISM with no `csv` member, or whose `csv` lacks a non-empty `delimiter` or `quoteChar` string, is `NSC-GEN-E01`. |
| FR-35 | For CSV, every column whose header appears more than once in the file is left out, with notice `NSC-GEN-N10`. These are, for each entry of `csv.renamedHeaders`, the root property named by its `name` (the renamed column, such as `a_1`) and the root property named by its `header` (the column that kept the name, such as `a`). A `column` locator names a header: `a_1` is not a header in the file, and `a` names two columns, so neither can be located. Each column is listed once. |

**CSV headers.** BIBSS trims each CSV header before naming the column, so a header written ` Team ID ` is the column `Team ID`. The locator is the trimmed name. NSC matches a `column` locator against headers after trimming surrounding white space (NSC-VAL v0.3, Annex B), so the two agree.

**Multi-line values.** `multilineCount` counts the string values that contain a line break (LF or CR), each value once. It does not say whether a value is a list of items (one application per line) or free text (a description or an address), which line break it uses, or how many lines it holds. Those are readings of string content that BIBSS leaves out by design (BIBSS §2.4), and that a `split` needs: the NSC `split` operation takes a literal `separator`. So NSC-GEN reports the column and does not split it. A proposal to split it belongs to the proposals layer (§14), which reads the raw input.

**Fixed members.** Every contract also carries these, unchanged by the input:

| Member | Value |
| --- | --- |
| `contractVersion`, `kind` | `1.0`, or `1.1` with a declared reference (FR-105); `normalized-source-contract` |
| `profile` | Absent, or `nsc-exec/2` with a declared reference (FR-105) |
| `contractId` | The context's `contractId`, or its default (§4) |
| `source` | `system` from the context; `extractKind` of `csv` or `json`; `artifacts` holding the one artifact below |
| Artifact | `id: art:source`, `role: instance-snapshot`, the context's `name` and `sha256`, `mediaType` of `text/csv` or `application/json`; for CSV, `dialect: { delimiter, quoteChar, headerRows: 1 }` as FR-34 gives it |
| Collection | Its id (FR-21), `entity` the entity id, `artifact: art:source`, `discoveryStatus: observed`, and the locator of §5 with confidence `observed` |
| Entity | Its id (FR-21), `name` from the context's `entityName` or its default, `discoveryStatus: observed`, `identity` (§7), `attributes` (§6) |
| `validation` | `failOnUnknownEntity: true`, `failOnUnknownAttribute: false`, `failOnUnresolvedReference: true`, or `false` when an entity or a reference is declared (FR-98, FR-105) |
| `validation.accounting` | `inputUnit` of `row` (CSV) or `record` (JSON), `requireCompleteAccounting: true`, `silentDropAllowed: false`, `classifications: ["observation", "rejected"]` |

§16 and §17 (Annexes A and B) show every member in place. §18 (Annex C) shows a contract with a declared entity, and §19 (Annex D) contracts with declared references.

### 6.2 Declared entities

With no declaration, a nested object is flattened into the record entity (G2). The caller may declare that the objects at one or more paths are records of an entity of their own (G9). Each declared path then gives a collection of that entity, and its place in the record becomes one attribute of kind `reference`, located at the object's key (G10). In a Jira search response, `fields.assignee` and `fields.reporter` can both be declared as the entity `user` with key `accountId`: the contract then has a User entity with two collections, and the issue has two references to it.

This version supports what the architect's boundary B1 starts with: objects reached from the record node through properties only, `direct` identity on a key the caller names, and `containment: referenced`. A declaration outside that boundary is refused with an error that says why (`E10` to `E13`). It is never ignored, and its entity is never left out silently.

NSC-GEN writes the contract. It does not run it. What a processor does with repeats, collisions and unresolved references when it runs the contract is defined by D21, and is verified on the processor's side (§12.4).

| Req | Requirement |
| --- | --- |
| FR-90 | `entities`, when present, MUST be an array. Each element MUST be a plain object whose members are `id`, `key` and `paths`, and optionally `name`, and no others. `id` MUST match `^[A-Za-z][A-Za-z0-9_-]*$`, and no two declarations may have the same `id`. `key`, and `name` when present, MUST be non-empty strings. `paths` MUST be a non-empty array of non-empty strings, none of them twice. Anything else is `NSC-GEN-E02` (FR-2). A `name` or a path holding an unpaired surrogate is `E02` under FR-2. A `key` is not judged here: whether its name is usable is FR-93's question (`E11`). An empty array declares nothing (FR-99). |
| FR-91 | Each path names a node by its id as NSC-GEN writes it (FR-57), in the way `recordSet` does (FR-13). The node MUST be an object node with at least one property. It MUST lie below the record node, reached from it through properties only: no step into an array item, so a list of objects cannot be declared in this version. Every property name from the record node down to it MUST be writable as a property step (FR-15). It MUST NOT lie below another declared path, nor above one. A path MUST appear in one declaration only. An object that is a member of the record node named `""` is refused too, because its reference would have an empty name (FR-23, FR-26). A CSV source has no nested object, so any declaration with a CSV CISM fails here. Anything else is `NSC-GEN-E10`. |
| FR-92 | With at least one declaration, `cism.sampling.applied` MUST be false. Otherwise the result is `NSC-GEN-E12`: a sampled CISM cannot show that no record outside the sample holds an unusable key. A `null` object at a declared path is allowed. It is not a collection match (D22, I-15): it selects no record, exactly as an absent member does, or a `null` higher up such as `"fields": null`. Such a record has no match at the path. FR-93, FR-94 and FR-96 count only the objects that are not `null`, which are the object node's `occurrences` less its `nullCount`. |
| FR-93 | At every path of a declaration, `key` MUST name a property of the object node whose target is a primitive node with a `primitiveType` other than `null`, whose edge `occurrences` equals the object node's `occurrences` less its `nullCount` (it is present in every object that is not `null`), and whose `nullCount` is 0. The key MUST survive mapping as an attribute: its name MUST be writable as a property step (FR-15), so that FR-26 does not leave it out. A key such as `"bad\nkey"` is primitive, present and never `null`, but its name holds a control character, so no locator can name it and the identity would have no component. Its `primitiveType` MUST be the same at every path of the declaration. Anything else is `NSC-GEN-E11`. An empty string cannot be seen in a CISM. When a run meets one as a key, the key's absence action `error` applies (FR-97). |
| FR-94 | The record entity is mapped by §6.1, except that the members of a declared object are not mapped into it. In their place, at the position the object takes in the order of FR-20, is one attribute of kind `reference`. Its id is `att:` followed by the encoded id of the object node (FR-21, FR-22). Its name is the property names from the record node to the object, joined by `.` (FR-23), such as `fields.assignee`. Its locator is `jsonpath`, `$` followed by the property steps (FR-15) from the record node to the object and then to the key, with confidence `observed`, such as `$.fields.assignee.accountId`. Its `value` is `{ kind: "reference", cardinality: { min: 0, max: 1 }, targetEntity, containment: "referenced" }`, with `targetEntity` the declared entity's id. Its absence actions are those of FR-28 for max 1. Its `evidence` has `sampleSize` from FR-17, `occurrences` from the key's edge at that path, and `observedValueCount` and `typeDistribution` from the key's node: the counts the flattened key attribute would have had. Its discovery status is `observed`. Two paths of one declaration give two reference attributes with the same target. A record whose object is `null` holds no key there. Its locator steps through the `null` and finds the key missing (D22, B.2), so the `missing` action `no-observation` applies. That record has no reference at that path, and no unresolved one either. |
| FR-95 | Each declaration gives one entity. Its id is `ent:` followed by the declared `id`; its name is the declared `name`, or the `id` when no `name` is given. Its discovery status is `observed`, its identity is FR-44's, and its attributes are FR-96's. Each path of the declaration gives one collection. The collection's id is `col:` followed by the encoded id of the object node. Its `entity` is the entity's id, its `artifact` is `art:source` and its discovery status is `observed`. Its locator is `jsonpath`: the record node's collection expression (§5) followed by the property steps from the record node to the object, such as `$.issues[*].fields.assignee`, with confidence `observed`. |
| FR-96 | The object node at each path is mapped by §6.1 (the table, and FR-20 to FR-32) as if it were the record node, with sample size equal to its `occurrences` less its `nullCount`: the objects at the path that are not `null`. Names and locators are therefore relative to the object, such as `displayName` and `$.displayName`. An attribute's *member path* is the id of the CISM node it was drawn from, minus the object node's id at its start, such as `/displayName`. The attributes with one member path, at all the paths of a declaration, are one attribute of the entity. Its id is `att:` followed by the declared `id` and the encoded member path, such as `att:user/displayName`. The entity's attributes are taken path by path, in CISM order, each path's in the order of FR-20, and each is placed where it first appears with observed values. Name and locator depend only on the member path and are the same at every path. A primitive's kind, or an array of primitives' item kind, is the kind §6.1's table gives for the type BIBSS's lattice (`foldResolve`) resolves from that member's `primitiveType` at every path where it has values. Kind `object` arises only when the member is of kind `object` at every path where it has values. The evidence is summed over the paths: `sampleSize` is the number of objects that are not `null` at all paths, the entity's collection matches (D22); `occurrences` and `observedValueCount` are sums; `typeDistribution` is the sum, type by type. A member with no observed values at one path and values at another is one attribute. The path without values adds its counts, and its node is not listed in `N02` or in `omitted`. The paths of one declaration MUST agree on shape: a member path that is of kind `object` at one path and not at another, that has max 1 at one path and max `*` at another, or that is the start of another member path at another path (`/avatar` holds a value at one path and an object with `/avatar/url` at another) is `NSC-GEN-E13`. |
| FR-97 | In a declared entity, the key's attribute has cardinality 1..1 and absence actions `missing: error`, `null: error`, `emptyString: error` and `emptyArray: not-applicable`. Every other attribute has `min` 0 and absence actions `missing: no-observation`, `null: no-observation`, `emptyString: no-value`, and `emptyArray: no-value` when max is `*`, otherwise `not-applicable` (G11). |
| FR-98 | The record entity is the first entity, and the declared entities follow in order of their `id`, compared by UTF-16 code unit. The record node's collection is the first collection. Each declared entity's collections follow in that entity order, each entity's in CISM order of their paths. Nothing in the contract depends on the order of the declarations or of their paths. With at least one declared entity, `validation.failOnUnresolvedReference` is `false` (G12). The contract states no `failOnIdentityCollision` (G8) and no entity `constraints`, so it carries no `reference-integrity` constraint. |
| FR-99 | An `entities` that is absent or an empty array declares nothing, and §6.2 then changes nothing. A declaration that v0.4 refused with `E12` because a declared path holds a `null` object is accepted (FR-92). FR-109 says what v0.5 changes for a context with no declared reference. |

**Notices and the extension with declared entities.** `N02`, `N04`, `N05`, `N06` and `N08` list nodes inside declared objects as they list any other node. An attribute of a declared entity drawn from several nodes is listed by each of them that qualifies. As everywhere, a notice's items are in CISM order (FR-63), not grouped by attribute. `N04` lists such an attribute when its summed `typeDistribution` holds more than one non-null type. `omitted` and `multiline` (FR-52) list those nodes in the same way. A `multiline` entry for such a node names the entity's attribute, so two entries, each with its own node, can name one attribute: `#/issues/[]/fields/assignee/displayName` and `#/issues/[]/fields/reporter/displayName` both name `att:user/displayName`. The extension gains no member of its own: the contract itself records the declarations (FR-46).

**Why `failOnUnresolvedReference` is `false` (G12).** A collision on a declared entity's key rejects every match of that key (D21 I-9, §7). Every reference to that key is then unresolved. With the flag `true`, that one collision would stop the whole run, and undo G8, under which records not in collision still publish. With the flag `false`, D21 I-14 applies: the run continues, the unresolved key and its location are kept, no target is invented, and no resolved link is emitted. The referring record is not rejected. This is a new decision about publication, not a consequence of G8: G8 left a collision subject to the contract's other failure conditions, and this is one of them. Without declared entities the flag stays `true`, as before.

### 6.3 Declared references

A caller may declare that an attribute refers to an entity of another contract (G16 to G23). This is Evidence Graph's R9: NSC-GEN infers no keys and no joins, and writes such a reference only where the caller declares one. The target is a contract the caller supplies in `targets`. A declaration pins it by its `contractId` and its digest, the validator's `computedSha256` (NSC-VAL v0.4 §6.5), and names one of its entities. NSC-GEN reads only a target's `contractId`, its digest and its `entities`, as the validator does (its §7.1). It does not validate a target.

A declaration takes one of two forms. Without `match`, an attribute NSC-GEN already writes becomes the reference, located where it was (G17). With `match`, a new attribute is added. Its value is the sequence of the matched attributes' values, in the order of the target's identity components (G18, NSC-VAL I-23). Nothing new is located in either form, so a CSV source is declared exactly as a JSON one. Annex D (§19) shows both.

NSC-GEN writes the contract. It does not run it. A processor resolves a reference to another contract against the records that contract's run retains. It selects the target by (`contractId`, `computedSha256`) and then by the entity, whatever order the targets come in, and a processor that cannot obtain the pinned contract links nothing (NSC-VAL I-22, D43). That is verified on the processor's side (§12.4).

| Req | Requirement |
| --- | --- |
| FR-100 | `references`, when present, MUST be an array, and so MUST `targets`. Each element of `references` MUST be a plain object whose members are `attribute` and `target`, optionally `match` and `name`, and no others. `attribute` MUST be a non-empty string. `target` MUST be a plain object whose members are exactly `contractId`, `sha256` and `entity`: `contractId` and `entity` non-empty strings, and `sha256` matching `^[A-Fa-f0-9]{64}$`. `match`, when present, MUST be a non-empty array of plain objects, each with exactly the members `attribute` and `targetComponent`, both non-empty strings. `name`, when present, MUST be a non-empty string, and is allowed only with `match`. No two declarations may have the same `attribute` (G23). Each element of `targets` MUST be a plain object that the vendored validator's `admit` accepts, and MUST have a string `contractId`. `admit` is in `vendor/nsc-validator/src/admission.mjs` (NSC-VAL v0.4 §4.2): JSON values only, finite numbers, integers within ±(2^53 − 1), no unpaired surrogate, no cycle, accessor, symbol key or hole, and at most 128 levels deep. The validator ignores any other target (its §7.1), so refusing it here keeps the exit check from failing on one (FR-61). Anything else is `NSC-GEN-E02` (FR-2), and so is a string holding an unpaired surrogate. An absent or empty `references` declares nothing (FR-109). `targets` is then checked for its shape only. |
| FR-101 | **The pin (G16).** For each declaration, a supplied target MUST have the declared `contractId` and a digest, computed with `NSCValidator.hash`, equal to the declared `sha256` compared case-insensitively (NSC-VAL FR-128). That target MUST define an entity whose `id` is the declared `entity`. The pinned entity, T below, is the first entity with that id. Anything else is `NSC-GEN-E15`. Two supplied targets that both match hold the same content, by their digest, and either may be read. A target no declaration pins is passed to the validator (FR-107) and otherwise ignored. |
| FR-102 | **The declared attribute (G17, G18).** Without `match`, `attribute` MUST be the id of an attribute of the contract, in the record entity or in a declared entity, as FR-21 and FR-96 write it. That attribute MUST NOT be an identity component of an entity with `direct` identity, because a key cannot be a reference (as FR-45 refuses one). It MUST NOT be of kind `object`, and MUST NOT already be of kind `reference` (FR-94). Refusing kind `object` is NSC-GEN's own condition, beyond NSC-VAL FR-127: an object value cannot equal an identifier, since NSC-R09 rules out a component of kind `object`. With `match`, `attribute` is the id of a new attribute. It MUST match the schema's `stableId` pattern `^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$`, MUST begin with `att:`, and MUST NOT be the id of an attribute the contract already holds. Anything else is `NSC-GEN-E14`. |
| FR-103 | **The target and the match (G17, G18, G22).** Without `match`, T's identity MUST be `direct`, or `observation` with exactly one component (NSC-VAL FR-202 under `nsc-exec/2`). `provisional`, `composite`, and `observation` with several components are refused: `composite` needs `match`. With `match`, T's identity MUST NOT be `provisional`, because FR-202 blocks a reference by value to a `provisional` target even with `match`. The `targetComponent` entries MUST be exactly T's `identity.components`, in order (FR-127). Each entry's `attribute` MUST be the id of an attribute of the contract, and all of them of one entity, which receives the new attribute (FR-104). Each MUST have max 1, MUST NOT be of kind `reference` or `object`, and MUST be named once in the declaration. Refusing kind `object` is NSC-GEN's own condition, beyond FR-127: I-21 gives a component string only for scalar kinds. Both forms are checked against the whole set of declarations. An attribute that one declaration converts (without `match`) MUST NOT be matched by another. Both declarations of such a pair fail, so whichever of the two comes first in order of `attribute` reports `E16`, even when it has no other fault. Anything else is `NSC-GEN-E16`. **Kinds (G22).** When the declared attribute's kind (without `match`), or a matched attribute's kind (with `match`), differs from the kind of T's attribute for the component it stands for, the reference is still written. T's attribute for a component is T's first attribute with that id. When T has none, no kind is compared, and that component raises no `N11`. The attribute's id is listed in notice `NSC-GEN-N11`. Its items follow the declarations in order of `attribute` (FR-108), and within a declaration with `match` its entries in their order, which is the target's component order. An attribute is listed once, where it first appears in that order, even when two declarations match it. I-21 compares the strings each kind writes, so the `integer` 42 and the `string` `"42"` give one identifier, and `"042"` and 42 do not. |
| FR-104 | **What is written.** Without `match` (G17), the attribute's `value` becomes `{ kind: "reference", cardinality, targetEntity: { contract: { contractId, sha256 }, entity }, containment: "referenced" }`. `cardinality` is the value's own, and `contractId`, `sha256` and `entity` are exactly as declared. The attribute's id, name, source, normalization, absence, evidence and discovery status are unchanged. A max `*` attribute stays max `*`, and each of its values resolves on its own (I-16). With `match` (G18), a new attribute is added: `{ id, name, discoveryStatus: "declared", value: { kind: "reference", cardinality: { min: 0, max: 1 }, targetEntity, containment: "referenced", match }, absence }`. `id` is the declared `attribute`, and `name` the declared `name`, or else `id` without its first four characters (`att:`). `targetEntity` is as above, and `match` holds the declared entries in their order, each `{ attribute, targetComponent }`. Its absence is FR-28's for max 1, in a declared entity too: FR-97 does not apply to an attribute that locates nothing. It has no `source`, no `normalization` and no `evidence`. The new attributes of an entity follow its other attributes, in order of id compared by UTF-16 code unit. |
| FR-105 | **Version, profile and policy (G19, G21).** With at least one declaration, `contractVersion` is `"1.1"`, the contract states `profile: "nsc-exec/2"`, and `validation.failOnUnresolvedReference` is `false`. Without one, `contractVersion` is `"1.0"` and the contract has no `profile` (FR-33). Nothing else changes with the version: every other member is as §6, §7 and §8 give it. |
| FR-106 | **The decisions (G20).** Each declaration is recorded in `provenance.decisions`, after FR-43's and FR-46's entries, in order of the declarations' `attribute` compared by UTF-16 code unit. Without `match`: target `/entities/n/attributes/k/value`, the attribute's position; outcome `overridden`; `proposed` the value FR-104 replaced; `by` from `decidedBy`; `at` from `generatedAt`. With `match`: target `/entities/n/attributes/k`, the new attribute's position; outcome `overridden`; no `proposed`, because nothing was proposed there; `by` and `at` as above. NSC's decision outcomes are only `default-accepted` and `overridden`. |
| FR-107 | **The exit check (G16).** With at least one declaration, FR-60's validation passes the option `{ targets }`, holding every supplied target in the order given. Without one, it passes no option. The report attached to the result is that report. A contract with a declared reference is ready only when its targets are supplied: without them NSC-VAL FR-208 blocks it (`NSC-X08`). |
| FR-108 | **Order (G23).** The declarations are checked and applied in order of `attribute`, compared by UTF-16 code unit, each against the whole set (FR-103). Nothing in the result depends on the order of `references` or of `targets`. The order of a declaration's `match` entries is not free: they follow T's components (FR-103). |
| FR-109 | **No declaration (G25).** For a CISM and context that v0.4.1 accepts, the result is the result v0.4.1 gives, except `provenance.generatorVersion`, now `nsc-gen/1.3.0`, and the `provenance.contractSha256` that follows from it. The notices are identical. The validator's verdict, readiness and diagnostics are identical too, apart from the message text of `NSC-A05`, which tests do not assert (FR-63). Adding `references: []`, or `targets` with no declaration, changes nothing. |

**Why a new attribute for `match` (G18).** A reference by components takes its value from attributes of the same entity that have a source and are not references (NSC-VAL FR-127). Two columns such as `Account Number` and `Line Code` stay what they are, and the reference is one more attribute that reads them. Making one of them the reference would take its own values out of the contract. The new attribute has no source, as in NSC's own test of FR-127, because it locates nothing.

**Why the targets are supplied (G16).** Without the target, NSC-GEN could check neither the pin nor the components, and its own exit check would be blocked by `NSC-X08` (FR-107). The digest is the validator's `computedSha256`, not the bytes of the target's file, so a target re-serialized with other whitespace still matches its pin (I-22).

**Why `failOnUnresolvedReference` is `false` (G21).** It is G12's reason, applied to another contract. A key the target does not hold, such as the customer `C-009` of §19, leaves that one reference unresolved. With the flag `true`, that one key would stop the whole run. With `false`, I-14 applies: the run continues, the unresolved key and its location are kept, no target is invented, and no link is emitted for it.

## 7. Identity

By default the record is identified by its position (`provisional`). NSC-GEN never guesses a key from a field's name or values. The caller may name one.

| Req | Requirement |
| --- | --- |
| FR-40 | With no `key`, identity is `strategy: provisional` with one component: the id of the first attribute, in the order of FR-20, whose kind is not `object`. The schema requires a component for every strategy, and rule NSC-R09 forbids a component of kind `object` under every strategy. A provisional identity does not use the component. When every attribute is of kind `object`, the result is `NSC-GEN-E09`. |
| FR-41 | `key` names an attribute by its name (FR-23). Exactly one attribute MUST have that name: names can repeat, as in `{"a.b": 3, "a": {"b": "x"}}`, where two attributes are named `a.b`, and a name held by two attributes cannot say which is meant. That attribute MUST have max 1, be of a kind other than `object`, be present in every sampled record (its edge's `occurrences` equals the sample size), and never be null (its node's `nullCount` is 0). Anything else is `NSC-GEN-E07`. |
| FR-42 | With a valid `key`, identity is `strategy: direct`, that one component, `collisionPolicy: error`. The key attribute's cardinality becomes 1..1 and its absence actions become `error` (`emptyArray` stays `not-applicable`). |
| FR-43 | A `key` is recorded in `provenance.decisions` as one entry: target `/entities/0/identity`, outcome `overridden`, `proposed` holding the default identity of FR-40, `by` from `decidedBy`, `at` from `generatedAt`. |
| FR-44 | A declared entity's identity is `strategy: direct`, one component (the id of its key's attribute, FR-96), and `collisionPolicy: error`. |
| FR-45 | FR-41 applies to the record entity as FR-94 leaves it. A member of a declared object is no longer one of its attributes, so a `key` naming one, such as `fields.assignee.accountId`, names no attribute. A `key` naming an attribute of kind `reference` is refused too. Both are `NSC-GEN-E07`. FR-40 is unchanged: an attribute of kind `reference` may be the provisional component, which a provisional identity does not use. |
| FR-46 | Each declaration is recorded in `provenance.decisions`, after FR-43's entry when there is one, in the order of FR-98: target `/entities/n`, the declared entity's position; outcome `overridden`; `proposed` holding the ids, in CISM order, of the attributes the contract would have had for the declared objects' members with no declaration (G2); `by` from `decidedBy`; `at` from `generatedAt`. |

A default contract draws validator advisory `NSC-A05` (provisional identity). That is expected and does not block readiness.

`E09` refuses records such as `[{"components": [{"id": 1}]}]`, whose only member is a list of objects. With a `key` the refusal does not arise, but a valid key cannot be of kind `object` either (FR-41), so such a source has no usable contract under schema draft 3 or draft 4. See the known limits in §13.

When a key is given and every attribute is of kind `object`, the key check fails first (`E07`), because FR-41 requires a key of another kind.

**What a named key means when the contract is run.** This applies to a key named with `key` and to every declared entity's key. Uniqueness of a named key is not checked here: a CISM holds no count of distinct values. NSC decision D21 (see "Reference" above) says what `collisionPolicy: error` means to a processor that runs the contract:

- Rows or records with the same key are observations of one record. When they agree, the key is *repeated*: it is kept as one record and counted, and nothing else is reported.
- When two of them state different outcomes for an attribute, the key is *in collision*. Every row or record with that key is rejected, not only the one that differs. The processor reports the collision as `NSC-E01` and keeps the evidence: each distinct outcome, with the rows or records that stated it. It never chooses a value.
- Under FR-28's absence actions, a null or empty value is a stated absence (`no-value`), which contradicts a value. A JSON member that is missing (`no-observation`) contradicts nothing. In a declared entity a `null` member that is not the key is also `no-observation` (FR-97), so one copy of a user written with `"displayName": null` does not put that user in collision.
- The contract states no `failOnIdentityCollision` (G8), so a collision does not by itself stop the run. Records not in collision still publish, subject to the contract's other failure conditions.
- Without declared entities, the contract has one entity and no attribute of kind `reference`. `failOnUnresolvedReference: true` therefore has nothing to act on, and cannot stop the run either.
- With declared entities, a collision leaves every reference to that key unresolved, because the record does not exist (D21, References). `failOnUnresolvedReference` is `false` (FR-98), so the referring records still publish, each with the unresolved key and its location kept, and no link is emitted for it (D21 I-14). §18 works this through for a collision on a User.

## 8. Evidence, sampling and provenance

Every attribute carries the counts BIBSS observed, and the contract says whether those counts cover the whole file or a sample.

| Req | Requirement |
| --- | --- |
| FR-50 | Every attribute has `evidence`. For a declared entity, FR-94 and FR-96 say how these counts are taken. `sampleSize` is the sample size of FR-17. `occurrences` is the `occurrences` of the CISM edge for the attribute's member: the number of records in which it was present. |
| FR-51 | `observedValueCount` is the primitive node's `occurrences`, or for an array its item node's `occurrences`. It is omitted for a union. `typeDistribution` is a copy of the primitive node's (or primitive item node's) distribution, nulls included, with BIBSS's type names as keys. It is omitted for kind `object`. |
| FR-52 | The contract carries `extensions["nsc-gen:generation"]` with `cismVersion`, `recordNode` (the record node id), `omitted`, `multiline` and `sampling`, and for CSV `delimiterSource` (FR-34). `omitted` lists the node ids of `N01`, `N02`, `N06` and `N10`, each once, in CISM order, depth-first. `multiline` lists, in CISM order, one `{ node, attribute, count }` per CISM node of FR-32, and no node twice. `node` is that node's id (FR-21, written by FR-57). `attribute` is the id of the contract attribute the node became: for the record entity, the attribute of FR-21; for a declared entity, the entity's attribute of FR-96, such as `att:user/displayName`. It always names an attribute of kind `string`, never a reference. When a declared key holds line breaks, the entry names the key's attribute in the entity, and the reference attribute that locates the key gets no entry. `count` is the node's `multilineCount`: the number of its values that are strings holding a line feed or a carriage return, each value counted once in each record in which it occurs. For an array of strings, `node` identifies the mapped array node, while `count` comes from its primitive item node's `multilineCount`: every element counts, so two equal elements count twice. Both arrays are empty when nothing qualifies. |
| FR-53 | `sampling` is `{ applied: false }` when `cism.sampling.applied` is false. Otherwise it is `{ applied: true, inputRootValues, sampledRootValues, sampledRecords }`, and notice `NSC-GEN-N07` is raised. `inputRootValues` is `cism.sampling.inputSize` and `sampledRootValues` is `cism.sampling.sampleSize`: both count root values, the unit BIBSS samples (rows of a CSV, elements of a JSON array). `sampledRecords` is the sample size of FR-17: the records of the record set found in the sampled root values. When the record node is the root the units coincide (FR-18). Otherwise the number of records in the whole input is not known from a sampled CISM, and the contract does not state one. |
| FR-54 | `provenance` is `generator: "nsc-gen"`, `generatorVersion` equal to `NSCGen.build`, `generatedAt` from the context, `decisions` only when FR-43, FR-46 or FR-106 applies, and `contractSha256` computed last with `NSCValidator.hash`. |
| FR-55 | `NSCGen.serialize(contract)` returns `canonicalize(contract)`, the RFC 8785 canonical form, using the vendored validator's `src/jcs.mjs`. Two runs on the same CISM and context MUST give identical bytes. |
| FR-56 | Nothing from the CISM's `generatedAt`, `config` or `inputHash` reaches the contract or the result. `BIBSS.infer` reads the clock to fill `generatedAt`; the contract must not depend on it. |
| FR-57 | Where NSC-GEN writes a CISM node id as text, in `recordNode`, `omitted` and `multiline` and in notice `items` other than `N11`'s, it writes `%` as `%25` and each unpaired surrogate as `%u` and its four upper-case hex digits, and changes nothing else. A node id can hold an unpaired surrogate only inside the id of a member left out under FR-26 or listed by `N01`. Attribute, entity and collection ids (FR-21) never hold one: their members are left out, or the record set is refused (FR-15). |

`multilineCount` cannot go in `evidence`: the NSC schema's `evidence` object admits no members beyond its four counts. The extension is where a later proposals layer finds it.

**Sampling in BIBSS v1.7.** BIBSS samples only when the root holds more values than `sampleSize`, so only CSV files and JSON arrays are ever sampled. A JSON object, such as a Jira search response, is one root value and is never sampled: all of its records are seen. When BIBSS samples, it keeps exactly `sampleSize` records and reports that number in `sampling.sampleSize`. FR-18 checks the two agree.

The artifact digest is the SHA-256 of the complete file. BIBSS's own `inputHash` covers only the first 1,024 bytes and is not used.

## 9. Result, notices and the exit check

NSC-GEN returns a contract only after the NSC validator has passed it as valid and ready.

| Req | Requirement |
| --- | --- |
| FR-60 | Before returning, `generate` MUST validate the serialized contract with `NSCValidator.validate`, with the supplied targets when a reference is declared (FR-107). `ok` is true only when the report has `valid: true` and readiness status `ready`. |
| FR-61 | When the exit check fails, the result is `NSC-GEN-E99` with `contract: null` and the validator's report attached. This is a defect in NSC-GEN, never a fault of the input. |
| FR-62 | On any error, `contract` is null and `notices` holds those gathered so far: the notices of every step that finished and, on `NSC-GEN-E05`, those of the mapping step as well (FR-31). `report` is null unless the exit check ran. `E10` to `E13` come before the record entity is mapped (FR-9) and carry the record-set step's notices only. `E14` to `E16` come after the contract is assembled. They carry the notices of every step that finished, merged by code (FR-63). Those include assembly's `N07` and `N09` and the declared entities' notices, but no `N11`. |
| FR-63 | Each notice is `{ code, message, items? }`. Notices are ordered by code, one notice per code. `items` are CISM node ids in CISM order, depth-first, except those of `N11`, which are attribute ids in the order FR-103 gives, written exactly as the contract writes them; `N07` has no `items`. Tests assert codes and items, never message text. |

**Errors.** One per result, checked in the order of FR-9.

| Code | Meaning |
| --- | --- |
| `NSC-GEN-E01` | Not a usable CISM: not an object, a version other than `1.7`, no root, no `inputSource`, no `sampling`, a record count that disagrees with `sampling`, or a CSV CISM without a usable `csv` member (FR-34) |
| `NSC-GEN-E02` | Context is incomplete or malformed |
| `NSC-GEN-E03` | The root values are not objects, so there are no records |
| `NSC-GEN-E04` | `recordSet` does not name a usable object node, or the path to the record node cannot be written |
| `NSC-GEN-E05` | The record set has no member with observed values |
| `NSC-GEN-E06` | A CSV column has an empty header, or one that holds an unpaired surrogate |
| `NSC-GEN-E07` | `key` does not name a usable attribute |
| `NSC-GEN-E08` | BIBSS returned no CISM (`fromSource` only) |
| `NSC-GEN-E09` | No attribute can be the identity component: every attribute is of kind `object` |
| `NSC-GEN-E10` | A declared path does not name a usable object: not found, not an object, not below the record node, reached through a list, not writable, nested in or around another declared path, declared twice, or a CSV source (FR-91) |
| `NSC-GEN-E11` | A declared key is not usable at some path: not a member, not a primitive, missing from some object that is not `null`, sometimes `null`, a name no locator can hold, or of a different type at another path (FR-93) |
| `NSC-GEN-E12` | Entities are declared and the CISM describes a sample (FR-92) |
| `NSC-GEN-E13` | The paths of one declaration disagree on the shape of a member (FR-96) |
| `NSC-GEN-E14` | A declared reference's attribute is not usable: not found, a `direct` key, of kind `object`, already a reference, or, with `match`, an id that is not new or not an `att:` stable id (FR-102) |
| `NSC-GEN-E15` | A declared reference's pin matches no supplied target, or that target defines no such entity (FR-101) |
| `NSC-GEN-E16` | A declared reference's target or `match` is not usable: a target identity it cannot reach, components that differ from the target's, a matched attribute that is not usable, or a matched attribute another declaration converts (FR-103) |
| `NSC-GEN-E99` | Exit check failed, or an unexpected exception |

The message of `E10` to `E13` names the declaration's `id` and the path, and for `E11` and `E13` the member. The message of `E14` to `E16` names the declaration's `attribute`. Tests do not assert on message text (FR-63).

**Notices.** Any number; none of them blocks.

| Code | Meaning | Items |
| --- | --- | --- |
| `NSC-GEN-N01` | Members outside the record set were left out | Their node ids |
| `NSC-GEN-N02` | Members with no observed values were left out | Their node ids |
| `NSC-GEN-N03` | Several candidate record sets; one was chosen | All candidates' item node ids |
| `NSC-GEN-N04` | Attributes holding more than one primitive type | Their node ids |
| `NSC-GEN-N05` | Attributes carried whole as kind `object` | Their node ids |
| `NSC-GEN-N06` | Members whose names cannot be written as a locator or an attribute name | Their node ids |
| `NSC-GEN-N07` | Evidence describes a sample, not the whole input | None |
| `NSC-GEN-N08` | String attributes with values that contain a line break; each may hold several values per cell | Their node ids |
| `NSC-GEN-N09` | BIBSS did not detect the CSV delimiter and read the file with its default; the stated delimiter is that default | None |
| `NSC-GEN-N10` | CSV columns left out because their header appears more than once in the file | Their node ids |
| `NSC-GEN-N11` | Declared references whose attribute, or a matched attribute, has a kind other than the target component's (FR-103) | Those attribute ids |

## 10. Working app

A single static page for inspecting the generator by eye, and a command line. Neither is a product UI. Keep them plain: no framework, no build step, no storage.

**Playground**

| Req | Requirement |
| --- | --- |
| FR-70 | `index.html` at the repository root loads `playground/main.mjs` as a module script. Opening it from a static file server works with no other setup. It has `<meta name="viewport" content="width=device-width, initial-scale=1">`, and one `<style>` element of at most 60 lines using the system font. No external stylesheet, font, image or script. |
| FR-71 | The page has a text area with id `source-input`, a file input with id `source-file`, a text input with id `delimiter-input` (empty by default, meaning BIBSS detects the delimiter), four text inputs with ids `system-input`, `contract-id-input`, `entity-name-input` and `decided-by-input` (each empty by default, meaning the library's default), a text area with id `entities-input` (empty by default, meaning no declared entity), a text area with id `references-input` (empty by default, meaning no declared reference), a file input with id `target-files` that accepts several files (`multiple`), a button with id `clear-targets`, and a button with id `generate-button`. Each input has a visible label. Each control listed under "Helper text" below has its hint and, for a text input, its placeholder. A file chosen in `source-file` is read as bytes, shown in `source-input` decoded as UTF-8 exactly as read, and generated from its bytes with the file's name as `name`. Text typed or pasted in `source-input` is generated with the name `pasted`. The visible label of `target-files` reads exactly `Target contracts`, and heads the targets list (FR-113). |
| FR-72 | Five buttons with `data-fixture` values `teams.csv`, `jira-search.json`, `jira-users.json`, `orders.csv` and `lines.csv` load those files from `test/fixtures/` by `fetch` of a relative path, show them in the text area as read, and generate at once with the fixture's name. Loading a fixture empties `entities-input` and `references-input` and drops every held target (FR-110). Then, before generating: for `jira-users.json` the page fetches `test/fixtures/jira-users.entities.json` and puts its text in `entities-input`, so the button shows Annex C; for `orders.csv` it fetches `test/fixtures/orders.references.json` into `references-input` and holds `test/fixtures/customers.contract.json` as the one target, named `customers.contract.json`; for `lines.csv` it fetches `test/fixtures/lines.references.json` into `references-input` and holds `test/fixtures/accounts.contract.json`, named `accounts.contract.json`. So the last two buttons show Annex D's references (G27). A fixture button selects no key, so the record keeps its default identity. These are the only `fetch` calls in the page. If a file cannot be fetched, or a target fetched is not JSON, the result shows `Could not load <path>`, no target is held, and nothing throws. |
| FR-73 | Generating calls `NSCGen.fromSource` with `generatedAt` from the clock, the selected key and record set, and these members when their input is not empty: `delimiter` from `delimiter-input`, `system` from `system-input`, `contractId` from `contract-id-input`, `entityName` from `entity-name-input` and `decidedBy` from `decided-by-input`. Each is passed exactly as typed. An empty input passes nothing, so the library's default applies. `entities-input`, when it holds more than white space, is parsed as JSON and passed as `entities`; text that is not JSON is passed as it is, a string, which the library refuses with `NSC-GEN-E02`. `references-input` is read in the same way and passed as `references`. When at least one target is held (FR-110), `targets` is passed: the held targets' parsed values, in the order held. With none held, no `targets` member is passed. The view model is given the held targets (FR-114). A value the library refuses, such as a `contractId` that is not a stable id, gives its refusal (`NSC-GEN-E02`) in the verdict like any other. The result is rendered in an element with id `result`. |
| FR-74 | The verdict is an element with id `verdict` and `data-verdict` of `ready` or `refused`. It reads `READY` or `REFUSED: <code>` followed by the error message, and is distinguishable by its text alone. |
| FR-75 | An element with id `summary` holds one line: records examined, entities written when there are more than one, attributes written (in all entities), members left out, and `sample of N records` when sampled. |
| FR-76 | The attributes are a table inside an element with id `attributes` that has `overflow-x: auto`, with columns entity (the entity's name), name, kind, max, locator, present (`n of N`) and multi-line. The multi-line cell is the sum of the `count` of every `multiline` entry (FR-52) whose `attribute` is the row's attribute id, or empty when no entry names it (G26). An attribute drawn from two nodes, such as Annex C's `att:user/displayName` with an entry at assignee and one at reporter, shows the sum of both. Rows follow the contract: entity by entity, each entity's attributes in order. For a reference, kind reads `reference to <target entity's name>`. For a reference to another contract, it reads `reference to <name> (<key>) in <contractId>` when a held target matches its pin (FR-111), with `<name>` the matched entity's name and `<key>` its key as FR-112 writes it, such as `reference to customer (key Customer ID) in nsc:example:customers` (G28). With no matching target held, it reads `reference to <entity> in <contractId>`, as pinned. An attribute with no `source` and no `evidence`, which only FR-104's `match` form writes, has empty locator and present cells. |
| FR-77 | The notices are a list inside an element with id `notices`, each showing its code, message and items. An empty list shows `No notices`. |
| FR-78 | Two selects, filled after the first successful run: `key-select` (a first option shown as `none`, the default, whose value is the empty string and which passes no `key`; then each name held by exactly one attribute of the record entity, of kind other than `object` and `reference` with max 1, shown and valued as itself, so that a field named `none` is an option of its own and choosing it passes `key: "none"`) and `record-set-select` (the candidates of FR-12, shown only when there are two or more, after a first option `(auto)` that is selected by default and passes no `recordSet`, so FR-12 chooses). Changing either generates again from the same input. Choosing a file in `source-file`, loading a fixture or editing `source-input` resets `key-select` to `none` and `record-set-select` to `(auto)` before generating, so a choice made for one input is never applied to another. Choosing or clearing target files resets neither select (FR-110). Choosing a file in `source-file` also empties `entities-input` and `references-input`, and keeps the held targets (FR-110). Editing `source-input` leaves all three, and a declaration that does not fit the edited input is refused with its error. |
| FR-79 | Two buttons, `show-contract` and `show-report`, switch a `<pre>` with id `raw-output` between the contract and the validator report, each as JSON indented by two spaces. Buttons `copy-output` and `download-output` copy or download what is shown; after a successful copy the copy button reads `Copied` for about two seconds. At a width of 360 CSS pixels the page does not scroll sideways. |

**References in the working app (G27 to G29)**

| Req | Requirement |
| --- | --- |
| FR-110 | **Holding targets.** Choosing files in `target-files` reads each chosen file as bytes, decodes it as UTF-8, refusing bytes that are not UTF-8, and parses it as JSON. The page then holds those targets, each with its file name, in the order the file input lists them, in place of any held before. If a chosen file cannot be read, is not UTF-8 or is not JSON, the page holds no target, and the targets list (FR-113) shows `Could not read <file name>` for the first such file. `clear-targets` drops every held target and empties the file input. Choosing files and clearing them each render the targets list again, and generate again from the same source, as a changed key does, once a source has been given. Neither resets a select or empties a text area. The page passes a held target as parsed and does not judge it: NSC-GEN decides whether it is usable (FR-100). Choosing a file in `source-file` keeps the held targets (FR-78). Loading a fixture drops them (FR-72) |
| FR-111 | **A target that matches a pin.** A held target matches a reference's pin when it is a plain object whose `contractId` equals the pin's `contractId`, whose digest computed with `NSCValidator.hash` equals the pin's `sha256` compared case-insensitively, and which defines an entity whose `id` is the pin's `entity`: FR-101's rule. The first held target that matches, and its first entity with that id, are the ones used |
| FR-112 | **A target's key, as written.** An entity's key is written from its `identity`: `key` and a space, then the names of its components joined by ` + `, for `direct`, `composite` and `observation`; `no key (provisional)` for `provisional`; and `no key` for an entity without a usable `identity`. A component's name is the `name` of the entity's first attribute whose `id` is that component, or the component id itself when no attribute has it. So the entity of `customers.contract.json` gives `key Customer ID`, and that of `accounts.contract.json` gives `key Account Number + Line Code` (G28) |
| FR-113 | **The targets list.** An element with id `targets`, under the label of `target-files`, which reads `Target contracts` (FR-71), lists every held target in the order held, one item each, showing: the file name; the `contractId`, or `(no contractId)`; `sha256` and a space, then the target's digest computed with `NSCValidator.hash`, or `sha256 unavailable` when it cannot be computed; each of its entities, as `<name> (<id>), <key>` with FR-112's key; and `pinned by` and a space, then the names of the result contract's attributes whose pin uses it (FR-111: it is the first held target that matches), in contract order and joined by `, `, or `not pinned` when there are none or the result was refused. The digest shown is the one a declaration's `sha256` holds (G29). An empty list shows `No target contracts`. The list is rendered whenever the held targets change and after each run. A digest wraps within the page's width, so FR-79's 360 pixels still hold |
| FR-114 | **The view model.** `playground/view-model.mjs` also exports the pure function `toTargetsView(targets: { name: string, contract: unknown }[], contract: object \| null) -> TargetView[]`, where `TargetView` is `{ name: string, contractId: string, sha256: string, entities: string[], pinnedBy: string[] }`, one per target in the order given. `contractId` is `''` when the target has no string `contractId`, and `sha256` is `''` when the digest cannot be computed. `entities` holds each entity's `<name> (<id>), <key>`, where `<name>` is the entity's `name`, or its `id` when it has no string `name`; a target that is not a plain object has none. An entity's `id`, and a target's `name`, that is not a string is written as the empty string. Nothing in a target is converted to text, so no value a target holds changes the verdict, the rows, or the view of another target. `pinnedBy` holds the names of FR-113, and is empty when `contract` is `null`. `toViewModel`'s `targets` option holds the targets the page holds, and its `targets` member is `toTargetsView(options.targets, contract)` for a ready result, with `contract` `null` otherwise. FR-76's kind text uses the same targets. Without the option, both behave as for an empty list. `main.mjs` writes `(no contractId)`, `sha256 unavailable` and `not pinned` for the empty values. Neither function changes its arguments or throws |

**Helper text.** Each control below is followed by a hint element with id `<control id>-hint` that holds exactly the hint text, as plain text. The control names that element in its `aria-describedby`. Each text input has exactly the placeholder given. A hint is shown and hidden with its control. The record-set select, its label and its hint sit together in one element with id `record-set-field`, and that whole element is hidden whenever the select is not shown (FR-78), so no label or hint is left without its control.

| Control | Placeholder | Hint |
| --- | --- | --- |
| `delimiter-input` | `auto` | Leave empty to detect comma, semicolon, tab or \|. Type one character to force it, e.g. ; for a European Excel export. |
| `system-input` | `e.g. workday` | The system the data was exported from. Recorded as source.system. Empty means unknown. |
| `contract-id-input` | `e.g. nsc:hr-employees` | One stable id per data source, the same for every new export of it: prefix:name, no spaces. SDD keeps your mapping decisions only while it stays the same. Empty means an id made from this file's hash, which changes with every file. |
| `entity-name-input` | `e.g. employee` | What one record is, as a singular noun. Empty means row (CSV) or record (JSON). |
| `decided-by-input` | `e.g. your name` | Who chose the key; recorded with that choice. Empty means caller. |
| `key-select` | | The field that uniquely identifies each record. none keeps the identity provisional. A field missing or empty in any record is refused (E07). |
| `record-set-select` | | For JSON holding several lists: which list holds the records. |
| `entities-input` | `e.g. [{"id": "user", "key": "accountId", "paths": ["#/issues/[]/fields/assignee"]}]` | Optional, JSON. Nested objects to make entities of their own: an id, the key member, and the paths, written as node ids like those in the notices. Several paths may share one entity. Empty means none. |
| `references-input` | `e.g. [{"attribute": "att:#/Customer%20ID", "target": {"contractId": "nsc:example:customers", "sha256": "...", "entity": "ent:#"}}]` | Optional, JSON. Fields that refer to a record in another contract: the field's attribute id, and the target's contract id, sha256 and entity id, as Target contracts lists them. Add match to refer by several fields. Empty means none. |
| `target-files` | | The contracts your references point to, as JSON files. Choosing files replaces those chosen before. |

In the table, `\|` is a literal `|`.

`ViewModel.keyOptions` holds the empty string first, standing for no key, then the eligible names of FR-78. No eligible name is empty: an empty CSV header is `E06` (FR-24), and an empty JSON name at the record node is left out with `N06` (FR-26). `playground/view-model.mjs` exports the pure functions `toViewModel(result: Result, options: { sampled?: boolean, targets?: { name: string, contract: unknown }[] }) -> ViewModel`, where `ViewModel` is `{ verdict: string, verdictKey: "ready" | "refused", summary: string, rows: string[][], notices: { code: string, message: string, items: string[] }[], keyOptions: string[], recordSetOptions: string[], targets: TargetView[], contractText: string, reportText: string }`, and `toTargetsView` (FR-114). It has no DOM access and is what the module's tests exercise. `playground/main.mjs` is the only file that touches the DOM, and with the command line the only place a clock is read.

**Command line (`cli/nsc-gen.mjs`)**

| Req | Requirement |
| --- | --- |
| FR-80 | `node cli/nsc-gen.mjs <file>` reads the file as bytes, calls `fromSource` with the file's base name, and prints `serialize(contract)` and a newline to standard output. Notices go to standard error, one per line, as the code, a space and the items joined by `, `. |
| FR-81 | Options: `--key <name>`, `--record-set <id>`, `--system <name>`, `--delimiter <character>`, `--contract-id <id>`, `--entity-name <name>`, `--decided-by <name>`, `--entities <file>`, `--references <file>`, `--target <file>`, `--sample`, `--pretty`, `--generated-at <date-time>`. Without the last, the clock is read. `--system`, `--contract-id`, `--entity-name` and `--decided-by` pass their value to `fromSource` as `system`, `contractId`, `entityName` and `decidedBy`. `--entities` reads the file as UTF-8, parses it as JSON and passes the value as `entities`; `test/fixtures/jira-users.entities.json` is such a file. `--pretty` prints the contract as JSON indented by two spaces instead of the canonical form. |
| FR-82 | Exit code 0 on success; 1 for `E01` to `E16`, with the code and message on standard error; 3 for `E99`; 64 for a usage error, an unreadable file, or an `--entities`, `--references` or `--target` file that is not JSON, with one line on standard error. |
| FR-83 | `--references` reads the file as UTF-8, parses it as JSON and passes the value as `references`; `test/fixtures/orders.references.json` is such a file. `--target` may be given any number of times: each file is read as UTF-8 and parsed as JSON, and the values are passed as `targets` in the order given. Without `--target`, `targets` is not passed. |

## 11. Module plan

One file per module. Import dependencies by name and do not re-implement an export another module or a vendored file provides. In particular, `nsc-gen` MUST use the vendored `NSCValidator.validate`, `NSCValidator.hash`, `canonicalize` and `sha256Hex`, `references` and `playground` MUST use `NSCValidator.hash` for a target's digest, and none of them may contain a validator, a canonicalizer or a hash of its own.

**Shared shapes.** These pass between modules. A CISM node is the object BIBSS returns, read only.

```typescript
type GenError = { code: string, message: string }

interface Ctx {               // the context with defaults applied (§4)
  name: string; sha256: string; generatedAt: string; system: string; contractId: string
  entityName: string | null   // null until the format is known; the assembler applies the default
  recordSet: string | null; key: string | null; decidedBy: string
  entities: EntityDeclaration[]   // empty when absent (FR-90)
  references: ReferenceDeclaration[]   // empty when absent (FR-100)
  targets: object[]   // empty when absent (FR-100)
}

interface EntityPlan {        // one declaration, checked against the CISM (FR-91 to FR-93)
  id: string; name: string; key: string
  paths: { nodeId: string, node: object, steps: string[], names: string[], keyEdge: object }[]
      // in CISM order; steps: the written property steps from the record node (FR-15), such as ".fields";
      // names: the same steps' raw property names (FR-23)
}

interface Declared {
  entities: object[]          // NSC entities, in the order of FR-98
  collections: object[]       // their collections, in the order of FR-98
  references: Map<string, object>   // object node id -> its reference attribute (FR-94)
  decisions: object[]         // FR-46 entries, targets filled in
  omitted: string[]; multiline: { node: string, attribute: string, count: number }[]; notices: Notice[]
}

interface RecordSet {
  node: object                // the record node
  collectionLocator: { language: "rows" | "jsonpath", expression: string }
  envelope: string[]          // N01 items, CISM order
  candidates: string[]        // N03 items; empty unless two or more
  sampleSize: number          // FR-17
}

interface Mapped {
  attributes: object[]        // NSC attributes, complete except identity changes of FR-42
  sourceNodes: string[]       // the CISM node id of each attribute (FR-21), same order
  edgeOccurrences: number[]   // the edge occurrences of each attribute, same order
  nullCounts: number[]        // the source node's nullCount of each attribute, same order
  omitted: string[]           // N02, N06 and N10 ids, CISM order
  multiline: { node: string, attribute: string, count: number }[]   // FR-52; mapping fills `attribute` with the attribute's id
  notices: Notice[]           // N02, N04, N05, N06, N08, N10 when non-empty
}
```

| Module | File | Exports | Depends on |
| --- | --- | --- | --- |
| ids | `src/ids.mjs` | `encodeId(nodeId: string) -> string`; `isProfileName(name: string) -> boolean`; `propertyStep(name: string) -> string \| null` (null when the name holds U+0000 to U+001F or an unpaired surrogate); `isWellFormed(s: string) -> boolean` (false when `s` holds an unpaired surrogate); `writeNodeId(nodeId: string) -> string` (FR-57) | none |
| context | `src/context.mjs` | `resolveContext(context: unknown) -> { ctx: Ctx } \| { error: GenError }`; `checkCism(cism: unknown) -> GenError \| null`; `sourceFormat(cism: object) -> "csv" \| "json"` | ids; `vendor/nsc-validator/src/admission.mjs` (`admit`, for FR-100's targets) |
| record-set | `src/record-set.mjs` | `selectRecordSet(cism: object, recordSet: string \| null) -> RecordSet \| { error: GenError }` | ids |
| mapping | `src/mapping.mjs` | `mapAttributes(recordNode: object, format: "csv" \| "json", sampleSize: number, csv: { renamedHeaders: { column: number, header: string, name: string }[] } \| null, references?: Map<string, object>) -> Mapped \| { error: GenError, notices: Notice[] }`. On `E05` `notices` holds the `N02`, `N06` and `N10` of FR-31; on `E06` it is empty. When `references` has an entry for a member's node id, that member is not mapped and its reference attribute is placed where it stands (FR-94); its `sourceNodes` entry is the object node id, its `edgeOccurrences` entry the key edge's occurrences and its `nullCounts` entry 0 | ids |
| entities | `src/entities.mjs` | `planEntities(cism: object, recordSet: RecordSet, ctx: Ctx, format: "csv" \| "json") -> EntityPlan[] \| { error: GenError }` (FR-91 to FR-93; an empty array when nothing is declared); `mapEntities(plans: EntityPlan[], recordSet: RecordSet, ctx: Ctx) -> Declared \| { error: GenError }` (FR-44, FR-46, FR-94 to FR-98; `E13`). It calls `mapAttributes` on each declared object and `foldResolve` for shared kinds | ids, mapping; `vendor/bibss/src/primitive-resolve.mjs` |
| identity | `src/identity.mjs` | `applyIdentity(mapped: Mapped, sampleSize: number, ctx: Ctx) -> { identity: object, attributes: object[], decisions: object[] } \| { error: GenError }`. It returns new attribute objects and does not change `mapped` | none |
| assemble | `src/assemble.mjs` | `assembleContract(parts: { ctx: Ctx, format: "csv" \| "json", cism: object, recordSet: RecordSet, mapped: Mapped, identity: object, attributes: object[], decisions: object[], declared: Declared \| null, build: string }) -> { contract: object, notices: Notice[] }`. The contract has no `provenance.contractSha256`; `notices` holds `N07` when FR-53 raises it, and the notices of `declared`, all in code order (FR-63) | ids |
| references | `src/references.mjs` | `applyReferences(contract: object, ctx: Ctx) -> { contract: object, notices: Notice[] } \| { error: GenError }` (FR-101 to FR-106, FR-108). The contract it receives is the assembled one, without `provenance.contractSha256`. With no declaration it returns that contract and no notices. Otherwise it returns a new contract with FR-104 to FR-106 applied, and leaves its argument unchanged. `notices` holds `N11` when FR-103 raises it | ids; `vendor/nsc-validator/src/nsc-validator.mjs` |
| nsc-gen | `src/nsc-gen.mjs` | `NSCGen` (§4) | all of the above; `vendor/nsc-validator/src/nsc-validator.mjs`, `vendor/nsc-validator/src/jcs.mjs`, `vendor/nsc-validator/vendor/sha256.mjs`, `vendor/bibss/src/bibss.mjs` |
| cli | `cli/nsc-gen.mjs` | none; a script (§10) | nsc-gen |
| playground | `index.html`, `playground/view-model.mjs`, `playground/main.mjs` | `toViewModel(result, options) -> ViewModel`; `toTargetsView(targets, contract) -> TargetView[]` (§10) | nsc-gen; `vendor/nsc-validator/src/nsc-validator.mjs` (`NSCValidator.hash`, FR-111, FR-113) |

Which module owns which requirement:

| Module | Requirements |
| --- | --- |
| ids | FR-15, FR-22, FR-57 |
| context | FR-2, FR-3, FR-4, FR-90, FR-100, and the `csv` check of FR-34 (an `E01` in the CISM step of FR-9) |
| record-set | FR-10 to FR-18 |
| mapping | FR-20 to FR-32, FR-35, FR-50, FR-51, and placing FR-94's reference attributes |
| entities | FR-44, FR-46, FR-91 to FR-97, and the entity and collection order of FR-98 |
| identity | FR-40 to FR-43, FR-45 |
| assemble | FR-33, FR-34 except its `csv` check, FR-52, FR-53, FR-54 except `contractSha256`, FR-56, the fixed members of §6, and the `validation` flag and decision order of FR-98 and FR-46 |
| references | FR-101 to FR-106, FR-108 |
| nsc-gen | FR-1, FR-5 to FR-9, FR-54's `contractSha256`, FR-55, FR-60 to FR-63, FR-99, FR-107, FR-109 |
| cli | FR-80 to FR-83 |
| playground | FR-70 to FR-79, FR-110 to FR-114 |

## 12. Conformance tests

The tests run with `node test/run.mjs`, need no network, and exit non-zero on any failure. Each module has a pinned test, `test/<module id>.test.mjs`, that cites the requirements the module owns. T-1 to T-12 are the acceptance tests of the whole service and are written against `NSCGen` only. T-13, T-14 and T-26 are part of the `cli` and `playground` module tests: T-13 runs `cli/nsc-gen.mjs` as a child process, and T-14 and T-26 call `toViewModel` and `toTargetsView` and read `index.html` and `playground/main.mjs`.

### 12.1 Fixtures

| Fixture | Source | Expected |
| --- | --- | --- |
| `teams.csv` | §16 (Annex A) | `teams.contract.json`; notices `N08` |
| `jira-search.json` | §17 (Annex B) | `jira-search.contract.json`; notices `N01`, `N02`, `N05`. With the declaration of `jira-search.entities.json` (the User at `fields.assignee` only), `jira-search-users.contract.json`, with the same notices: its second assignee is `null`, which is not a match (D22, §18) |
| `jira-users.json` | §18 (Annex C), with the declarations of `jira-users.entities.json` and `entityName: "issue"` | `jira-users.contract.json`; notices `N01` |
| `jira-users-collision.json` | §18 (Annex C): `jira-users.json` with one display name changed, same call | `jira-users-collision.contract.json`; notices `N01`. NSC-GEN writes the same contract as for `jira-users.json`, apart from the file's name and digest, the `contractId` and the `contractSha256`: the collision is in the data, and only a run can find it (§12.4) |
| `customers.csv` | §19 (Annex D), with `key: "Customer ID"`, `entityName: "customer"`, `contractId: "nsc:example:customers"` | `customers.contract.json`, a target; no notices |
| `accounts.contract.json` | §19: a hand-written target with `composite` identity, from `accounts.csv` | Not generated. Supplied as a target only |
| `orders.csv` | §19, with `key: "Order ID"`, `entityName: "order"`, `contractId: "nsc:example:orders"`, the declaration of `orders.references.json` and `targets: [customers.contract.json]` | `orders.contract.json`; no notices |
| `lines.csv` | §19, with `key: "Line ID"`, `entityName: "line"`, `contractId: "nsc:example:lines"`, the declaration of `lines.references.json` and `targets: [accounts.contract.json]` | `lines.contract.json`; no notices |

All are generated with `fromSource`, the fixture's file name, and `generatedAt` of `2026-12-02T00:00:00Z`, except `accounts.contract.json`, which is hand-written (§19). The expected contracts are fixed files. Tests compare canonical forms and MUST NOT regenerate or write to `test/fixtures/`. Message wording is not part of the expected results; tests MUST NOT assert on `message` text.

### 12.2 Groups

| Group | Covers | What it proves |
| --- | --- | --- |
| T-1 | FR-10, FR-20 to FR-34 | `teams.csv` gives exactly `teams.contract.json`: 4 attributes, `rows *`, delimiter `,` and quote character `"` detected, trim default, valid and ready with only `NSC-A05`. `N08` lists `#/App Codes`, and `multiline` holds one entry: node `#/App Codes`, attribute `att:#/App%20Codes`, count 2 |
| T-2 | FR-12, FR-16, FR-20 to FR-33, FR-52 | `jira-search.json` gives exactly `jira-search.contract.json`: `$.issues[*]`, envelope members in `N01` and in `omitted`, the always-null `resolution` in `N02`, `components` in `N05`, `sampling.applied` false |
| T-3 | FR-10 to FR-18 | Every row of the section 5 table; the tie rule; `recordSet` accepted and refused, including with CSV; with members `a%b` and `c` both arrays of objects, `#/a%25b/[]` copied from the `N03` items is accepted and the raw `#/a%b/[]` is `E04`; a scalar root; a root array with a null element; a CISM whose root count disagrees with `sampling` gives `E01`; a deep `recordSet` lists the off-path members of every object on its path in `N01` and `omitted` (`#/payload/next`) |
| T-4 | FR-20 to FR-35 | One case per row of the section 6 table; a multi-line value in a string column, in an array of strings, and only at the edges of a CSV cell (BIBSS trims it, so not counted); `,`, `;`, tab and `\|` files each state their delimiter, with `delimiterSource` `detected`; a `^` file and a one-column file state `,`, `fallback`, and raise `N09`; a `;` file with decimal commas through `fromSource` with `delimiter: ";"` gives two attributes and `configured`; `delimiter: ""` gives `E08`; a CSV CISM without a usable `csv` member gives `E01`; `a,a,b` leaves out `a` and `a_1` with `N10` and keeps `b`; `"x,y","x,y"` leaves out both columns and, with no other column, gives `E05` carrying `N10` with `#/x,y` and `#/x,y_1` (FR-31, FR-62) |
| T-5 | FR-15, FR-21, FR-22, FR-26, FR-30, FR-52, FR-57 | Names with a space, a no-break space, U+FEFF, a quote, a backslash, a slash, a tilde, a non-ASCII letter and a control character; an empty name on the record node (left out, `N06`, and the result is valid) and on a nested object (kept as `a.`); an unpaired surrogate in a member name (left out, `N06`, written as `%uD800` in `omitted`, and the result is valid), in a CSV header given as a string (`E06`), and on the path to the record node (`E04`), whether the array is chosen automatically or named as `#/%uD800/[]`, while the raw id in `recordSet` is `E02` (FR-2); a member with both a bad name and no values is in `N06` only, and no id appears twice in `omitted` |
| T-6 | FR-40 to FR-43 | Default identity; a record whose first member is a list of objects takes the next attribute and is valid; a record whose only members are lists of objects gives `E09`; a valid key; each cause of `E07`, including a key that names two attributes; the decision entry resolves inside the contract |
| T-7 | FR-50, FR-51 | Counts under a nullable parent, for arrays, for mixed types; the validator's evidence rule (NSC-R20) never fires |
| T-8 | FR-6, FR-18, FR-52, FR-53 | 3,840 rows through `fromSource` are unsampled by default; with `sample: true` the contract's `sampling` is `{ applied: true, inputRootValues: 3840, sampledRootValues: 2000, sampledRecords: 2000 }` and `N07` is raised; 2,001 JSON parents with two children each, sampled, with record set `#/children/[]`, give `inputRootValues: 2001`, `sampledRootValues: 2000`, `sampledRecords: 4000` |
| T-9 | FR-1, FR-55, FR-56 | Two runs give identical bytes; a deep-frozen CISM and context are accepted and unchanged; two CISMs that differ only in `generatedAt`, `config` and `inputHash` give identical contracts; the CISM `BIBSS.infer` returns and its `cism`-adapter form give identical contracts for both fixtures |
| T-10 | FR-2, FR-3, FR-7 to FR-9 | Each error code once, including a CISM of version `1.6` and an upper-case digest; `generatedAt` values out of range in each field (`2026-13-01`, `2026-04-31`, `2026-02-29`, hour 24, minute 60, second 61, offset `+24:00` and `+12:60`) give `E02`, and `2024-02-29`, second 60 and offset `+23:59` are accepted; `fromSource` with `sample: true` does not give `E02`; a context string holding an unpaired surrogate (`name: "\uD800"`) gives `E02`, not `E99`; inputs that fail two checks report the earlier one; hostile inputs (null, arrays, accessors, cycles) never throw |
| T-11 | FR-60, FR-61 | 500 JSON and CSV inputs generated from a fixed seed, each in a class with a stated expected outcome. An input of a supported class MUST give `ok` with a valid, ready contract. An input built to be refused MUST give the error code documented for its class (`E03`, `E05`, `E06` or `E09`). Any other result, and any `E99`, fails the test. The generator puts members of every section 6 row first, so a defect like v0.1's FR-40 cannot hide |
| T-12 | FR-24, FR-50 | For both fixtures, and for `orders.csv` and `lines.csv` with their declarations, each attribute that has a `source` has its member present in exactly `evidence.occurrences` source records. An attribute with no `source`, which only FR-104's `match` form writes, is not checked. A member is present in a record when its locator, with a final `[*]` removed, selects a node there; a null value counts as present |
| T-13 | FR-80 to FR-82 | CLI output, options and exit codes, including `--contract-id`, `--entity-name` and `--decided-by`, and a `--contract-id` that is not a stable id (exit 1, `E02`); `--entities test/fixtures/jira-users.entities.json` with `--entity-name issue` on `jira-users.json` prints `jira-users.contract.json`'s canonical form; `--entities test/fixtures/jira-search.entities.json` on `jira-search.json` prints `jira-search-users.contract.json`'s canonical form; an `--entities` file that is missing or not JSON exits 64. In `test/cli.test.mjs` |
| T-14 | FR-70 to FR-79 | `toViewModel` for a ready and a refused result, and for the Annex C result (an entity column, rows entity by entity, `reference to User`, `key-select` without the references), and for the Annex D results (`reference to ent:# in nsc:example:customers`, and `lines.csv`'s new `account` attribute with empty locator and present cells); a CSV whose column is named `none` (`none,x`, then `A,1`, `B,2`): `keyOptions` is `''` first and holds `none` as a name, and `fromSource` with `key: "none"` gives `direct` identity on that column; the multi-line column: `2` for `teams.csv`'s `App Codes`, and for `docs/examples/v0.4.1/jira-users-multiline.json` with its declaration and `entityName: "issue"`, `1` for the issue's `fields.summary` and `3` for User's `displayName` (1 + 2); `index.html` contains each id named in §10 (the four inputs of FR-71 and `entities-input` included), the viewport element and exactly one `<style>` element; each control under "Helper text" has its hint, linked by `aria-describedby`, and its placeholder, with the exact text; `record-set-field` holds the record-set select, its label and its hint, and `playground/main.mjs` names it; `playground/main.mjs` names each of those input ids and `jira-users.entities.json`. In `test/playground.test.mjs` |
| T-15 | FR-44, FR-46, FR-94 to FR-98 | `jira-users.json` with its declarations gives exactly `jira-users.contract.json`: two entities, three collections, two references to `ent:user` at `$.fields.assignee.accountId` and `$.fields.reporter.accountId`, the User's `direct` identity on `att:user/accountId` with `collisionPolicy: error`, its key 1..1 with absence `error`, its other attributes with `null: no-observation`, `failOnUnresolvedReference: false`, no `failOnIdentityCollision`, no `constraints`, one decision at `/entities/1` whose `proposed` is exactly the five ids the same input gives with no declaration; valid and ready, with only `NSC-A05`. `jira-users-collision.json` gives `jira-users-collision.contract.json`, valid and ready |
| T-16 | FR-2, FR-9, FR-90 to FR-93, FR-45 | Configuration errors, each once. `E02`: `entities` not an array, an element not a plain object, an extra member, a bad or repeated `id`, an empty `key` or `name`, `paths` empty or with a repeat, a path that is not a string. `E10`: a path that names no node, a primitive, an array, a list's item object (`#/issues/[]/fields/components/[]`), the record node, the root `#` above it, an empty object, a path below another declared path, one path in two declarations, any declaration with a CSV CISM. `E12`: any declaration with `sample: true` on a sampled JSON array. `E11`: a key that is not a member, an object, an array, always `null`, missing from one object, missing from one object where another object at that path is `null`, `null` in one object, a string at one path and an integer at the other, a primitive whose name holds a control character (`"bad\nkey"`), or one whose name holds an unpaired surrogate. `E07`: `key: "fields.assignee.accountId"` and `key: "fields.assignee"` with `assignee` declared. Inputs failing two checks report the earlier in FR-9's order, including `E10` before `E12` before `E11` before `E13`, and `E12` before `E05` |
| T-17 | FR-96, FR-97 | Shape reconciliation for one entity at two paths: a member at one path only (taken once, counted at its path only); `integer` at one path and `number` at the other gives `decimal` and `N04` listing both nodes; `integer` and `string` gives `string`; a member always `null` at one path and a string at the other is one attribute, counted at both, and in neither `N02` nor `omitted`; nested objects flattened the same way at both paths; an array of strings at both gives max `*`; a list of objects at both gives kind `object` and `N05` listing both nodes. Each `E13` case: kind `object` against a primitive, max 1 against max `*`, `/avatar` a string at one path and an object at the other. The evidence of every User attribute sums the paths, and NSC-R20 never fires |
| T-18 | FR-1, FR-55, FR-98 | Determinism: two runs give identical bytes; the Annex C declarations given in either order of `paths`, and with a second declaration placed before or after the first, give identical bytes; renaming the second declaration's `id` from `a` to `z` moves its entity after the User and changes no other entity's or attribute's id; every id in the contract is unique (NSC-R01) and none contains a declaration's index |
| T-19 | FR-99, FR-109 | No change without declared references: for every fixture of v0.4.1 and for 100 of T-11's inputs, the contract equals v0.4.1's for the same input once `generatorVersion` is set to `nsc-gen/1.3.0` and `contractSha256` is recomputed, and the notices are identical. So does the result for both `jira-users` fixtures with their declared entities. Adding `references: []`, or `targets` with no declaration, changes nothing. `entities: []` declares nothing |
| T-20 | FR-60, FR-91 to FR-98 | 200 JSON inputs from a fixed seed, each with nested objects declared as one entity at one path or at two paths, with keys of each primitive type and members of every §6.1 row. Each MUST give `ok` with a valid and ready contract that passes T-12. Some inputs hold `null` objects at a declared path, in some records and at one of two paths; they MUST be accepted. Inputs built to be refused (an unusable key, a shape conflict) MUST give the documented code. Any `E99` fails the test |
| T-21 | FR-32, FR-52 | `multiline` names attributes. `teams.csv` names `att:#/App%20Codes`. For a declared User with multi-line names at assignee and reporter, two entries, one per node, both name `att:user/displayName`, each with its own node's count. Counts are of occurrences: LF, CR and CRLF each count, and a value repeated in another record, or both as assignee and as reporter, counts at each place. A multi-line key gives entries naming `att:user/accountId`, and no entry names a reference. An array of strings: `{"tags": ["a\nb", "a\nb", "c\rd", "plain"]}` gives exactly one entry, `{"node": "#/tags", "attribute": "att:#/tags", "count": 3}`: the node is the array node, and the count is its item node's, with the two equal elements counted twice. No node appears twice. Every `attribute` names an attribute of the contract of kind `string` |
| T-22 | FR-92 to FR-94, FR-96 | `null` objects (D22). `jira-search.json` with `jira-search.entities.json` gives exactly `jira-search-users.contract.json`: the User's `sampleSize` 1, its key 1..1, the reference's `occurrences` 1 of `sampleSize` 2, valid and ready with only `NSC-A05`. A declaration of two paths, one sometimes `null`, sums only the objects that are not `null`. A path whose value is `null` in every record is not an object node (`E10`). A key missing from an object that is not `null` is still `E11`. Each passes T-12 |
| T-23 | FR-101, FR-102, FR-104 to FR-108 | Annex D. `customers.csv` gives exactly `customers.contract.json`. `orders.csv` with its declaration and target gives exactly `orders.contract.json`, and `lines.csv` with its declaration and target exactly `lines.contract.json`, each valid and ready under `nsc-exec/2` with no diagnostics. Each differs from the same call with no `references` in exactly the members §19 lists (G24). Validated without its targets, each returned contract is blocked by `NSC-X08`, and the report in the result is the one with targets (FR-107). Also: the pin given in upper-case hex is accepted and written as declared; a reference on a declared entity's attribute (Annex C's `att:user/displayName` to a target with a string key) keeps every other member of that attribute; a reference on an array of strings keeps max `*`; a target with `observation` identity on one component is accepted without `match`; an `integer` column declared to a `string` key, and a `string` matched to an `integer` component, are written and listed in `N11`; two declarations in one contract give two decisions in order of `attribute`; a `match` whose entries name `att:#/z` and then `att:#/a`, both mismatched, gives `N11` items exactly `["att:#/z", "att:#/a"]`, in component order; an attribute mismatched in two declarations is listed once, at its first place; a G18 declaration with no `name` is named from its id; `references` and `targets` in reversed order give identical bytes (FR-108) |
| T-24 | FR-2, FR-9, FR-100 to FR-103 | Refusals, each once. `E02`: `references` or `targets` not an array; an element not a plain object; an extra member; `attribute` empty; `target` missing a member or with an extra one; `sha256` of 63 characters or not hex; `match` empty or with an entry missing `targetComponent`; `name` without `match`; two declarations with one `attribute`; a target with no string `contractId`, or holding a cycle. `E15`: no supplied target with the `contractId`; the right `contractId` with another digest; the pinned `entity` not in the target. `E14`: an unknown attribute id; the record's `direct` key; a declared entity's key; an attribute of kind `object`; Annex C's reference `att:#/issues/[]/fields/assignee`; with `match`, an id the contract already holds, and one not beginning `att:`. `E16`: without `match`, a target with `provisional`, `composite`, or two-component `observation` identity; with `match`, a `provisional` target whose components otherwise agree; components in the wrong order, one missing, one extra; a matched attribute of another entity, with max `*`, of kind `object`, a reference, or named twice; a matched attribute that another declaration converts, with the two declarations in either order. Inputs failing two checks report the earlier in FR-9's order: `E07` before `E15`, and for one declaration `E15` before `E14` before `E16`; of two failing declarations, the one first by `attribute` |
| T-25 | FR-82, FR-83 | CLI. `--references test/fixtures/orders.references.json --target test/fixtures/customers.contract.json` with `--key "Order ID"`, `--entity-name order`, `--contract-id nsc:example:orders` and `--generated-at 2026-12-02T00:00:00Z` on `orders.csv` prints `orders.contract.json`'s canonical form, and the same for `lines.csv` with its own options and the same `--generated-at`. `--target` given twice passes both targets in order. A `--references` or `--target` file that is missing or not JSON exits 64. `E14`, `E15` and `E16` exit 1. In `test/cli.test.mjs` |
| T-26 | FR-71 to FR-73, FR-76, FR-110 to FR-114 | The working app's references, in `test/playground.test.mjs`. `toViewModel` on `orders.contract.json`'s result, with `targets: [{ name: "customers.contract.json", contract: <customers.contract.json> }]`, gives the row `['order', 'Customer ID', 'reference to customer (key Customer ID) in nsc:example:customers', '1', 'Customer ID', '3 of 3', '']` and `targets` exactly `[{ name: "customers.contract.json", contractId: "nsc:example:customers", sha256: "0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1", entities: ["customer (ent:#), key Customer ID"], pinnedBy: ["Customer ID"] }]`. On `lines.contract.json`'s with `accounts.contract.json`, the `account` row's kind is `reference to account (key Account Number + Line Code) in nsc:example:accounts`, the target's entities are `["account (ent:#), key Account Number + Line Code"]`, and it is pinned by `["account"]`. Without the option, or with only the other Annex D target held, the kind reads as pinned (`reference to ent:# in nsc:example:customers`), and the other target is pinned by nothing. A copy of `customers.contract.json` with its entity renamed keeps the `contractId` and the entity `id` but has another digest: held alone, the kind reads as pinned and the copy is pinned by nothing; held before two files that both hold the original contract, the kind names `customer`, from the original, and `pinnedBy` is `[[], ["Customer ID"], []]` in file order (FR-111, FR-113). A pin written in upper-case hex still matches. Two targets are listed in the order given. A target that is not a plain object gives `contractId: ""` and no entities, and one whose entity is `provisional` gives `no key (provisional)`. A component that no attribute holds is written as its id. For a refused result every `pinnedBy` is empty. A second target, `extra.contract.json`, held after `customers.contract.json`, has the entities `{"id": {"toString": 0}}` and `{"id": "ent:x", "name": {"toString": 0}}`, whose values cannot be converted to text. It is written `[" (), no key", "ent:x (ent:x), no key"]` and pinned by nothing. For a ready result the verdict stays `READY`, the `Customer ID` row and its kind are unchanged, and customers stays pinned by `Customer ID`. For a refused result the verdict stays that result's, and neither target is pinned. A target whose `name` is not a string is named `""`. With no targets, `toTargetsView` gives `[]`, and so does the view model's `targets`. Neither function changes its arguments. `index.html` has `references-input` (a text area, empty by default, with a visible label), `target-files` (a file input with `multiple`, whose label reads exactly `Target contracts`), `clear-targets` (a button), `targets`, and the buttons `orders.csv` and `lines.csv`. The hints of `references-input` and `target-files`, and the placeholder of `references-input`, are exact. `playground/main.mjs` names `references-input`, `target-files`, `clear-targets`, `targets`, `toTargetsView`, `orders.references.json`, `customers.contract.json`, `lines.references.json`, `accounts.contract.json`, `No target contracts`, `not pinned`, `(no contractId)`, `sha256 unavailable` and `Could not read` |

**What T-26 cannot show.** Its checks on `index.html` and `playground/main.mjs` find elements and strings, and no more: a comment holding the strings passes, with no handler behind it. What `main.mjs` does is checked on the built page, in a browser, before the build is accepted. The builder loads the page from a static file server and checks, each with its verdict, rows and targets list:

1. **Load orders.csv**: `READY`, the kind `reference to customer (key Customer ID) in nsc:example:customers`, and `customers.contract.json` listed with its digest, `customer (ent:#), key Customer ID` and `pinned by Customer ID`.
2. **Load lines.csv**: `READY`, the kind `reference to account (key Account Number + Line Code) in nsc:example:accounts`, and `accounts.contract.json` pinned by `account`.
3. **Load teams.csv** after that: the references box is empty and the list shows `No target contracts`.
4. `orders.csv` chosen as a source file, both targets chosen in `target-files`, and Annex D's declaration typed in `references-input`: `READY`; the accounts target is `not pinned`, the customers target `pinned by Customer ID`.
5. The targets replaced by choosing `accounts.contract.json` alone: `REFUSED: NSC-GEN-E15`, and the list holds only `accounts.contract.json`, `not pinned`.
6. **Clear targets**: `REFUSED: NSC-GEN-E15`, and `No target contracts`.
7. A target file that is not JSON: `Could not read <file name>`, and no target held.
8. At 360 CSS pixels with a target listed, the page does not scroll sideways (FR-79, FR-113).

The builder records each result in the review of the build. The browser test script repeats these steps for the architect.

T-12 is the test that ties the contract back to the data: a locator that points nowhere fails it even when the contract is valid. It uses `test/jsonpath-eval.mjs`; for CSV it compares the column locator with the trimmed headers. For a contract with declared entities it also checks each declared entity, in four steps:

1. Concatenate the matches of all the entity's collections, keeping repeated observations: an object selected twice is counted twice, and nothing is folded.
2. Leave out every `null` a collection selects. Under D22 a `null` is not a match, and it is counted nowhere.
3. Every attribute of the entity has `evidence.sampleSize` equal to the number of combined matches.
4. Every attribute's `evidence.occurrences` equals the number of combined matches in which it is present, by the rule above.

In Annex C the User's collections select 3 assignee and 3 reporter objects, so every User attribute has `sampleSize` 6. A single collection's 3 matches are never compared with 6. T-12 also checks each reference: its locator selects, in each record, the key value of the match the target collection selects there, and selects nothing in a record where the collection selects a `null` or nothing. In `jira-search-users.contract.json` the assignee collection selects one object and one `null`: the User's `sampleSize` is 1, and the reference is present in 1 of 2 records. It runs on `jira-users.json`, on `jira-search.json` with its declaration, and on every T-20 and T-22 input.

### 12.3 Pinned acceptance test

`test/acceptance.test.mjs` is written before the build, independently of the building agents, and is pinned: agents read it but MUST NOT edit it. It exercises T-1 to T-12 and T-15 to T-24 through `NSCGen` only. T-13 and T-25 are in the pinned `test/cli.test.mjs`, and T-14 and T-26 in `test/playground.test.mjs`. v0.5.1 changes only `test/playground.test.mjs`; the acceptance test and the other module tests are v0.5's. It is written from this specification alone and checked against §16 to §19. The prototype that preceded v0.1 (the mapping rules tried on 14 cases against BIBSS v1.5, later used to check the worked examples) predates the v0.3 requirements, fails several of them, and is not a source of expected values. Annex C's contract was made by a throwaway prototype of §6.2 and checked three ways: the vendored validator, T-12's rule against the data, and a sketch of D21. v0.4.1's contracts and digests in §16 to §18 were made by a throwaway prototype of its changes on the v0.4 build, and checked with the vendored validator and T-12's rule. v0.5's differ from them only as FR-109 says: they were made by v0.4.1's build with v0.5's build string and `nsc-validator/1.2.0`, and every other member was checked to be unchanged. Annex D's expected contracts were made as G24 says. A throwaway prototype of §6.3 applied FR-104 to FR-106 to NSC-GEN's undeclared output, and each result was checked with the vendored validator, with and without its targets. They are reviewed independently before the build. None of these prototypes is a source of expected values.

### 12.4 Generation and execution

NSC-GEN's tests establish what it writes: the entities, the collections, the references, the identities and absence actions, the `validation` policies, the provenance, the validator's verdict, and that every locator points at the data (T-12). They do not run the contract. What a processor does with a contract when it runs it, D21 defines and the processor's own tests verify:

| | NSC-GEN tests (T-1 to T-26) | Verified on the executor's side |
| --- | --- | --- |
| Entities, collections, references, ids | Yes | |
| `collisionPolicy: error`, no `failOnIdentityCollision`, `failOnUnresolvedReference: false` | Yes, as written | What each does when run (D21 I-9, I-10, I-14) |
| Repeats folded into one record; counts per collection and per entity | | Yes (D21 I-1 to I-3, I-11) |
| A collision detected, its matches rejected, `NSC-E01` with its evidence | | Yes (D21 I-9, I-12) |
| `no-observation` contradicting nothing; cardinality per observation | Absence actions as written | Yes (D21 I-6, I-13) |
| A `null` object: not a match, no reference and no unresolved one | Counts as written (T-12, T-22) | Yes (D22, I-15) |
| References resolved, or left unresolved with their key and location kept; what is published | | Yes (D21, References; I-14) |
| Results that do not depend on the order of matches | Bytes that do not depend on the order of declarations (T-18, T-23) | Yes (D21 I-12) |
| A reference to another contract: the target selected by (`contractId`, `computedSha256`), then the entity | The pin and `containment` as written; ready only with the targets (T-23) | Yes (I-22, D43) |
| A reference by components: resolved component by component, absent when a component has no value | `match` as written (T-23) | Yes (I-2, I-23) |
| An unresolved key in another contract (`C-009`, `(A-300, X9)` in §19) kept with its location | `failOnUnresolvedReference: false` as written | Yes (I-14) |

The two `jira-users` fixtures and their contracts are offered to the processor's builders as test inputs, with the run each should give (§18). T-15 requires NSC-GEN to emit exactly those contracts, so a processor tested against them is tested against NSC-GEN's actual output.

## 13. Decisions for the architect

G1 to G7 were ratified on 2026-12-02. G8 was decided on 2026-12-08. G9 to G14 were decided on 2026-12-09. G15 to G25 were decided on 2026-12-24, from `docs/NSC-GEN-V0.5-PROPOSAL.md`. G26 was decided the same day, as the architect recorded it on 2026-12-10. G27 to G30 were decided on 2026-12-28.

| # | Decision | Ratified |
| --- | --- | --- |
| G1 | Where it lives | A new repository, `Skreen5hot/cism2nsc`, built with IntegratedAgent |
| G2 | Nested objects | Flattened into the one entity (`fields.assignee.accountId`), unless declared (G9) |
| G3 | Lists of objects | One attribute of kind `object`, carried whole |
| G4 | Mandatory fields | `min` is always 0 |
| G5 | Fields with no values | Left out and listed |
| G6 | Sampling | Off by default in `fromSource`, so the evidence describes the whole file |
| G7 | Identity | `provisional` by default; a key only when the caller names it |
| G8 | Identity collisions | The contract states no `failOnIdentityCollision`. A collision on a named key rejects every row or record with that key and is reported as `NSC-E01`; records not in collision still publish (§7). Decided 2026-12-08 |
| G9 | Which nested objects are entities | The caller declares them: a logical entity, the paths of its objects and its key. Several paths may name one entity: assignee and reporter give two collections of one User. With no declaration, the output is as before (FR-90 to FR-93, FR-99). Decided 2026-12-09 |
| G10 | What the parent keeps | One reference per declared path, located at the object's key, in place of the object's flattened members. Assignee and reporter are two references, both to User. Entity, collection and attribute ids do not depend on the position of a declaration or a path (FR-94 to FR-96, FR-98). Decided 2026-12-09 |
| G11 | Absence in a declared entity | A `null` or missing member that is not the key means `no-observation`. The key is mandatory and single-valued, with absence action `error`. `null` objects at a declared path are G13's (FR-97). Decided 2026-12-09 |
| G12 | Unresolved references | `failOnUnresolvedReference` is `false` when entities are declared, and stays `true` otherwise. `failOnIdentityCollision` stays unset and declared keys use `collisionPolicy: error`. An unresolved key and its location stay recoverable; no resolved link and no invented target are emitted. A decision about publication in its own right: G8 had left a collision subject to the other failure conditions (FR-98, §7). Decided 2026-12-09 |
| G13 | `null` objects at a declared path | Accepted. A `null` is not a collection match (NSC D22, I-15): it is counted nowhere, and the record holding it has no reference at that path, since the reference's locator finds the key missing. v0.4 refused them with `E12` until NSC ruled. `E12` remains for a sampled CISM (FR-92 to FR-94, FR-96). Decided 2026-12-09 |
| G14 | Multi-line entries | Each `multiline` entry names the attribute its node became, beside the node and the count, for the record entity and declared entities alike. SDD reads the attribute and sums the counts per attribute (FR-52). Agreed with SDD on 2026-12-09 (`NSCGEN-SDD-2026-12-09-multiline-attribute-answer`). Decided 2026-12-09 |
| G15 | The NSC validator | `nsc-validator/1.2.0` (NSC-VAL v0.4) at `d1452d4`, vendored. v0.4.1 at `effddf0` stays as built with `1.0.0`, as SDD's pilot producer. Decided 2026-12-24 |
| G16 | Targets of a reference | Supplied by the caller in `targets`, pinned by `contractId` and digest, passed to the exit check (FR-100, FR-101, FR-107). Decided 2026-12-24 |
| G17 | A reference by key | An attribute NSC-GEN writes becomes the reference and keeps everything else (FR-102 to FR-104). Decided 2026-12-24 |
| G18 | A reference by components | A new attribute with `match` and no source; the matched attributes stay (FR-102 to FR-104). Decided 2026-12-24 |
| G19 | Version and profile | `1.1` and `nsc-exec/2` with any declared reference; otherwise `1.0` and no profile (FR-105). Decided 2026-12-24 |
| G20 | Recording a declaration | An `overridden` decision: at the value with `proposed` for G17, at the attribute with no `proposed` for G18 (FR-106). Decided 2026-12-24 |
| G21 | Unresolved references to another contract | `failOnUnresolvedReference: false`, as G12 (FR-105). Decided 2026-12-24 |
| G22 | A kind that differs from the target component's | Written, and listed in `N11` (FR-103). Decided 2026-12-24 |
| G23 | The order of checks | `E02` first, duplicates included; then each declaration in order of `attribute`, against the whole set (FR-9, FR-108). Decided 2026-12-24 |
| G24 | R9's "identical" | Undeclared output edited by hand with exactly FR-104 to FR-106, compared byte for byte, reviewed independently (§12.3, §19). Accepted by NSC on 2026-12-24. Decided 2026-12-24 |
| G25 | The build string | `nsc-gen/1.3.0` (FR-109). Decided 2026-12-24 |
| G26 | The working app's multi-line column | The sum of the counts of the `multiline` entries that name the attribute, so User's `displayName` in `docs/examples/v0.4.1/` shows 3 (FR-76). Recorded 2026-12-10, decided 2026-12-24 |
| G27 | Declaring a reference in the working app | A References box (JSON, as for entities), a Target contracts file chooser that takes several files, and a button that clears them. Two sample buttons, `orders.csv` and `lines.csv`, load Annex D's source, declaration and target (FR-71 to FR-73, FR-110). A guided form was not taken: it means more to build and test (§14). Decided 2026-12-28 |
| G28 | What the table shows for a reference to another contract | The target's entity name and key, read from the supplied target: `reference to customer (key Customer ID) in nsc:example:customers`, and `reference to account (key Account Number + Line Code) in nsc:example:accounts` (FR-76, FR-111, FR-112). Decided 2026-12-28 |
| G29 | Showing the targets | A Target contracts list: each file's contract id and digest, its entities with their keys, and the attributes that pin it, so the digest a declaration needs can be copied (FR-113, FR-114). Decided 2026-12-28 |
| G30 | The build string | Stays `nsc-gen/1.3.0`. Only the working app changes: the library, the command line and every contract are v0.5's. Decided 2026-12-28 |

**Question resolved**

| # | Question | Resolved 2026-12-02 |
| --- | --- | --- |
| Q1 | The CSV delimiter | The contract records the dialect BIBSS read the file with (FR-34), from the `csv` member BIBSS v1.7 added at NSC's request (§15). BIBSS detects `,`, `;`, tab and `\|`; a caller may set the delimiter (FR-6); when BIBSS falls back to its default, the contract says so through `N09` |

**Known limits, stated so nobody discovers them later**

- **Delimiters BIBSS cannot detect.** A file separated by a character the parser does not try, such as `^`, is read with the default comma as one column per line. FR-34 states the comma and raises `N09`, so the contract is honest about how the file was read, but its one attribute is not useful. A file with semicolons and decimal commas (a European Excel export) is detected as comma-separated and read wrongly; BIBSS reports `BIBSS-003` and the delimiter is still `detected`. In both cases the caller can set the delimiter (FR-6).
- **Duplicate CSV headers.** No `column` locator can name one of two columns with the same header, so both are left out (FR-35, `N10`). Their data is not in the contract. Renaming the headers in the file is the remedy.
- **Provisional identity needs a component.** The NSC schema requires at least one component for every strategy, and NSC-R09 forbids one of kind `object`. A record made only of lists of objects is refused (`E09`). Schema draft 4, frozen on 2026-12-24, keeps the component: NSC left that finding as it was (NSC-VAL v0.4, "Not taken").
- **Multi-line cells.** A cell holding several line-separated values stays one string attribute, reported by `N08`. Proposing a `split`, with its separator and cardinality, is the proposals layer's job (§14).
- **Excel workbooks.** BIBSS reads CSV and JSON. A workbook is saved as one CSV per sheet first.
- **Declared keys need clean evidence.** A declaration is refused when its key is missing or `null` in any object that is not `null` (`E11`), or when the input was sampled (`E12`). An unassigned issue, whose `assignee` is `null`, is allowed (G13).
- **Lists of objects and nested declarations.** `fields.components[*]` cannot be declared, nor a lead inside a declared project (`E10`). Both are the next slice (§14).
- **References only from values as located.** A declared reference reads an attribute as NSC-GEN locates it. It cannot come from the parts of a value, such as one subject of `QA166;QA76.9`, because NSC-GEN writes no derivations (FR-29). Evidence Graph's references from parts (R1, R3) need that first (§14).
- **A reference to another contract needs its target.** The caller supplies the target contract itself, not only its pin (G16). Without it NSC-GEN cannot check the pin, and the contract could not be ready (`NSC-X08`).
- **No `match` inside one contract.** A reference by components is written only to another contract's entity. NSC-GEN's own declared entities have `direct` identity on one key (FR-44), so a same-contract `match` has nothing to reach.
- **The working app takes declarations as JSON.** References are typed in the References box, and the digest is copied from the Target contracts list (G27, G29). The page does not write a declaration for you (§14).
- **A key's empty string.** A CISM cannot show that a key is sometimes `""`. When a run meets one, the key's absence action `error` applies to that object.

## 14. Out of scope and later work

None of these is needed to hand a generated contract to the Semantic Data Dictionary service.

| Later work | What it adds | Depends on |
| --- | --- | --- |
| Proposals layer | Suggested refinements a person accepts or rejects: a key, a date kind, a `split`. SchemaAlignment's promotion rules are a source for these | This service built; the SDD's needs known |
| Declared-schema overlay | Jira field names and declared types joined on the field key, raising discovery status from `observed` to `declared` | The Jira fields call sample |
| Several entities: the next slices | v0.4 is the first slice (§6.2), and v0.4.1 admits `null` objects in it (G13). Next: lists of objects as entities (`components`, references with max `*`); a declaration inside a declared object (a project's lead) | Lists: nothing outside this service, since D23 says how a reference with max `*` resolves. Nesting: nothing outside this service |
| Several entities: proposed, not declared | The proposals layer suggests which objects are entities and which member is the key | Evidence from BIBS that a nested object repeats and which member is its key, since a CISM holds no count of distinct values (D21, "Not decided here") |
| Several entities: declared schemas | Entities and their hierarchy read from JSON Schema, OpenAPI or Jira Assets | Nothing outside this service: NSC schema draft.4, frozen on 2026-12-24, has SDD's R4 (a type hierarchy) and R7 (an entity's own source id) |
| References from parts and derivations | Evidence Graph's references from the parts of a value (R1, R3): NSC-GEN writing parts and their normalization, then references from them | Nothing outside this service: draft.4 has parts (NSC-VAL I-17) |
| The full Evidence Graph contracts | The contracts of scenarios A and B, as NSC's shared positive controls show them. Owned by the architect | Evidence Graph's confirmation of scenarios A and B, then an estimate (`NSCGEN-NSC-2026-12-24-evidence-graph-full-contracts`) |
| A guided form for references | The working app writes a declaration from a chosen field, target and entity, with the pin filled in (G27) | Nothing outside this service |
| Several artifacts | One contract over more than one file or sheet | A real case that needs it |
| Empirical check | Running a contract against its data (the validator's deferred Level 3). T-12 is a first, test-only form of it | The RML step |

**The boundary for several entities.** Decided by the architect on 2026-12-08. These constraints set where that work starts and what it leaves out. v0.5 builds inside them for declared entities: B1 by FR-91, FR-44 and FR-94; B2 by FR-97 (G11); B3 by FR-91 and FR-44, which admit only `direct` targets and declare no `contained` target. B3's `null` collection matches are settled by D22: a `null` is not a match, so there is none to leave out (G13). B3 still governs the entities NSC-GEN declares inside one contract. A reference to another contract's entity is §6.3's. There, derived identifiers are settled by NSC-VAL v0.4's I-21 and I-23 (D31, D32), and G17 and G18 admit `observation` and `composite` targets.

| # | Constraint | Why |
| --- | --- | --- |
| B1 | Start with entities that have `direct` identity, and with references to them using `containment: referenced`, such as an issue's project | A reference can be executed only when its target has `direct` identity (NSC-X02), and that key must be 1..1 (NSC-R09). D21 defines repeats and collisions fully for `direct` identity |
| B2 | Choose the absence actions of an embedded entity's attributes deliberately, not by FR-28's defaults | Under D21 a stated absence (`no-value`) contradicts a value, while a missing member (`no-observation`) contradicts nothing. If one embedded copy writes `null` where another has a value, the record is in collision |
| B3 | Leave out derived identifiers (`composite`, `observation` and `provisional` targets), collection matches that are `null`, and `contained` targets shared by two parents | What these mean when run is still open: the recipe for derived identifiers (N1), what a `null` match is (N5), and a contained target under two parents (D21, "Not decided here") |

**The proposals layer and multi-line cells.** `N08` and the `multiline` extension say only where to look. To propose a `split`, the proposals layer needs the raw input, not just the CISM, and must measure per column:

| Measure | Why it is needed |
| --- | --- |
| Which line break the values use (LF, CRLF, CR) | `split` takes a literal `separator`. Excel's in-cell break is LF even in a CRLF file |
| Lines per value: least, most, distribution | `cardinality.max`, and whether a value can be empty |
| Values with one line in the same column | A list column has single-item cells too, so `multilineCount` alone understates it |
| Line length, ending punctuation, repetition of lines across records, a common shape | Tells a list of items (short, repeated lines such as `APP4 - Inventory System`) from free text (long lines ending in full stops) |

These are readings of string content. They stay out of BIBSS (its §2.4) and out of NSC-GEN (P1).

## 15. Requests to BIBS

Sent on 2026-12-02 as `NSC-BIBS-2026-12-02-csv-delimiter-and-serialized-source` (communications Discussion #26). BIBS took all five in BIBSS v1.7 at commit `1e5bdc6` and answered with `BIBS-NSC-2026-12-02-csv-delimiter-answer`.

| # | Request | In v1.7 | Used by |
| --- | --- | --- | --- |
| 1 | Record the delimiter used for a CSV input in the CISM | `csv.delimiter` and `csv.quoteChar`, emitted by the `cism` adapter | FR-34 |
| 2 | Say when the delimiter was not detected | `csv.delimiterSource` of `fallback`, and warning `BIBSS-010` | FR-34, `N09` |
| 3 | A setting that skips detection | `InferConfig.delimiter`; `delimiterSource` is then `configured`. A delimiter the parser cannot split on gives `BIBSS-005` and no CISM | FR-6 |
| 4 | Emit `inputSource` from the `cism` adapter | Emitted, with `inputHash` | FR-3 |
| 5 | Report a renamed duplicate header | Warning `BIBSS-006`, and `csv.renamedHeaders` | FR-35, `N10` |

BIBS also fixed three cases in which v1.6 lost a column with a duplicate header: a quoted header holding the delimiter (`"x,y","x,y"`), a header after blank lines, and a quoted and an unquoted copy (`"a",a`).

---

## 16. Annex A. Worked example: `teams.csv`

**Input.** 254 bytes, LF line endings, ending in a line feed. SHA-256 `4a022d9dbb2b84f18540473a35cd7ef7f6d7406f3dfabee78e5d96813e1f66d4`.

```csv
Team ID,Team Name,App Codes,Maintainer
1001,Platform Team,"APP1 - Customer Portal
APP2 - Billing System
APP3 - Reporting Platform",Jane Smith
1002,Operations Team,"APP4 - Inventory System
APP5 - Scheduling System",John Doe
1003,Support Team,,Alex Taylor
```

**Call.** `NSCGen.fromSource(bytes, { name: "teams.csv", generatedAt: "2026-12-02T00:00:00Z" })`.

**Result.** `ok: true`. Notices: `NSC-GEN-N08` with items `["#/App Codes"]`. The validator's report: valid, ready, one diagnostic `NSC-A05`.

**Contract.** Shown indented; `serialize` gives its canonical form.

```json
{
  "contractVersion": "1.0",
  "kind": "normalized-source-contract",
  "contractId": "nsc:gen:4a022d9dbb2b84f1",
  "source": {
    "system": "unknown",
    "extractKind": "csv",
    "artifacts": [
      {
        "id": "art:source",
        "role": "instance-snapshot",
        "name": "teams.csv",
        "mediaType": "text/csv",
        "sha256": "4a022d9dbb2b84f18540473a35cd7ef7f6d7406f3dfabee78e5d96813e1f66d4",
        "dialect": { "delimiter": ",", "quoteChar": "\"", "headerRows": 1 }
      }
    ]
  },
  "collections": [
    {
      "id": "col:#",
      "entity": "ent:#",
      "artifact": "art:source",
      "discoveryStatus": "observed",
      "locator": { "language": "rows", "expression": "*", "confidence": "observed" }
    }
  ],
  "entities": [
    {
      "id": "ent:#",
      "name": "row",
      "discoveryStatus": "observed",
      "identity": { "strategy": "provisional", "components": ["att:#/Team%20ID"] },
      "attributes": [
        {
          "id": "att:#/Team%20ID",
          "name": "Team ID",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "column", "expression": "Team ID", "confidence": "observed" } },
          "value": { "kind": "integer", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "integer": 3 } }
        },
        {
          "id": "att:#/Team%20Name",
          "name": "Team Name",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "column", "expression": "Team Name", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        },
        {
          "id": "att:#/App%20Codes",
          "name": "App Codes",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "column", "expression": "App Codes", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "null": 1, "string": 2 } }
        },
        {
          "id": "att:#/Maintainer",
          "name": "Maintainer",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "column", "expression": "Maintainer", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        }
      ]
    }
  ],
  "normalization": {
    "deterministic": true,
    "closedOperationVocabulary": true,
    "defaultStringOperations": [{ "operation": "trim" }]
  },
  "validation": {
    "failOnUnknownEntity": true,
    "failOnUnknownAttribute": false,
    "failOnUnresolvedReference": true,
    "accounting": {
      "inputUnit": "row",
      "requireCompleteAccounting": true,
      "silentDropAllowed": false,
      "classifications": ["observation", "rejected"]
    }
  },
  "provenance": {
    "generator": "nsc-gen",
    "generatorVersion": "nsc-gen/1.3.0",
    "generatedAt": "2026-12-02T00:00:00Z",
    "contractSha256": "392a7610e0aa073f76882f0f82d2d9221458e94132cd8ed6ed1489fb5b86bf74"
  },
  "extensions": {
    "nsc-gen:generation": {
      "cismVersion": "1.7",
      "recordNode": "#",
      "omitted": [],
      "multiline": [{ "node": "#/App Codes", "attribute": "att:#/App%20Codes", "count": 2 }],
      "sampling": { "applied": false },
      "delimiterSource": "detected"
    }
  }
}
```

## 17. Annex B. Worked example: `jira-search.json`

**Input.** 306 bytes: the line below and a line feed. SHA-256 `b1bfbe3941c010a484e801c6abd5606a201788e55ca359cda3856f5d626f2bd0`.

```json
{"startAt":0,"total":2,"issues":[{"key":"A-1","fields":{"summary":"Login fails","resolution":null,"labels":["auth","ui"],"assignee":{"accountId":"u1"},"components":[{"id":"10","name":"Web"}]}},{"key":"A-2","fields":{"summary":"Slow report","resolution":null,"labels":[],"assignee":null,"components":[]}}]}
```

**Call.** `NSCGen.fromSource(bytes, { name: "jira-search.json", generatedAt: "2026-12-02T00:00:00Z" })`.

**Result.** `ok: true`. Notices, in order: `NSC-GEN-N01` with items `["#/startAt", "#/total"]`; `NSC-GEN-N02` with items `["#/issues/[]/fields/resolution"]`; `NSC-GEN-N05` with items `["#/issues/[]/fields/components"]`. The validator's report: valid, ready, one diagnostic `NSC-A05`.

What the example shows: the record node is the item node of `issues` (FR-12); `assignee` is flattened, and its member is present in 1 of 2 records because one assignee is null (FR-50); `labels` is a list of strings with max `*`, present in both records though one list is empty; `components` is carried whole as kind `object`, with no `typeDistribution` (FR-51); the identity component is `key`, the first attribute.

**Contract.**

```json
{
  "contractVersion": "1.0",
  "kind": "normalized-source-contract",
  "contractId": "nsc:gen:b1bfbe3941c010a4",
  "source": {
    "system": "unknown",
    "extractKind": "json",
    "artifacts": [
      {
        "id": "art:source",
        "role": "instance-snapshot",
        "name": "jira-search.json",
        "mediaType": "application/json",
        "sha256": "b1bfbe3941c010a484e801c6abd5606a201788e55ca359cda3856f5d626f2bd0"
      }
    ]
  },
  "collections": [
    {
      "id": "col:#/issues/[]",
      "entity": "ent:#/issues/[]",
      "artifact": "art:source",
      "discoveryStatus": "observed",
      "locator": { "language": "jsonpath", "expression": "$.issues[*]", "confidence": "observed" }
    }
  ],
  "entities": [
    {
      "id": "ent:#/issues/[]",
      "name": "record",
      "discoveryStatus": "observed",
      "identity": { "strategy": "provisional", "components": ["att:#/issues/[]/key"] },
      "attributes": [
        {
          "id": "att:#/issues/[]/key",
          "name": "key",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.key", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 2, "occurrences": 2, "observedValueCount": 2, "typeDistribution": { "string": 2 } }
        },
        {
          "id": "att:#/issues/[]/fields/summary",
          "name": "fields.summary",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.summary", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 2, "occurrences": 2, "observedValueCount": 2, "typeDistribution": { "string": 2 } }
        },
        {
          "id": "att:#/issues/[]/fields/labels",
          "name": "fields.labels",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.labels[*]", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": "*" } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "no-value" },
          "evidence": { "sampleSize": 2, "occurrences": 2, "observedValueCount": 2, "typeDistribution": { "string": 2 } }
        },
        {
          "id": "att:#/issues/[]/fields/assignee/accountId",
          "name": "fields.assignee.accountId",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.assignee.accountId", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 2, "occurrences": 1, "observedValueCount": 1, "typeDistribution": { "string": 1 } }
        },
        {
          "id": "att:#/issues/[]/fields/components",
          "name": "fields.components",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.components[*]", "confidence": "observed" } },
          "value": { "kind": "object", "cardinality": { "min": 0, "max": "*" } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "no-value" },
          "evidence": { "sampleSize": 2, "occurrences": 2, "observedValueCount": 1 }
        }
      ]
    }
  ],
  "validation": {
    "failOnUnknownEntity": true,
    "failOnUnknownAttribute": false,
    "failOnUnresolvedReference": true,
    "accounting": {
      "inputUnit": "record",
      "requireCompleteAccounting": true,
      "silentDropAllowed": false,
      "classifications": ["observation", "rejected"]
    }
  },
  "provenance": {
    "generator": "nsc-gen",
    "generatorVersion": "nsc-gen/1.3.0",
    "generatedAt": "2026-12-02T00:00:00Z",
    "contractSha256": "40ec4f59d4ef79e0562c5e66ea93879fad0a66c65f1549964738402d74521186"
  },
  "extensions": {
    "nsc-gen:generation": {
      "cismVersion": "1.7",
      "recordNode": "#/issues/[]",
      "omitted": ["#/startAt", "#/total", "#/issues/[]/fields/resolution"],
      "multiline": [],
      "sampling": { "applied": false }
    }
  }
}
```

## 18. Annex C. Worked example: `jira-users.json`, a User shared by assignee and reporter

**Input.** 469 bytes: the line below and a line feed. SHA-256 `2b22a7edca2c6535dd3b0df78b3cb752ccfd75608d6a774b0ddadaf18ca418aa`.

```json
{"startAt":0,"total":3,"issues":[{"key":"A-1","fields":{"summary":"Login fails","assignee":{"accountId":"u1","displayName":"Ana"},"reporter":{"accountId":"u2","displayName":"Ben"}}},{"key":"A-2","fields":{"summary":"Slow report","assignee":{"accountId":"u2","displayName":"Ben"},"reporter":{"accountId":"u1","displayName":"Ana"}}},{"key":"A-3","fields":{"summary":"Typo","assignee":{"accountId":"u1"},"reporter":{"accountId":"u1","displayName":"Ana","active":true}}}]}
```

**Declarations.** `test/fixtures/jira-users.entities.json` holds this array; the command line reads it with `--entities`.

```json
[{ "id": "user", "name": "User", "key": "accountId", "paths": ["#/issues/[]/fields/assignee", "#/issues/[]/fields/reporter"] }]
```

**Call.** `NSCGen.fromSource(bytes, { name: "jira-users.json", generatedAt: "2026-12-02T00:00:00Z", entityName: "issue", entities: <the array above> })`.

**Result.** `ok: true`. Notices: `NSC-GEN-N01` with items `["#/startAt", "#/total"]`. The validator's report: valid, ready, one diagnostic `NSC-A05` at `/entities/0/identity` (the issue's provisional identity). The User's `direct` identity draws no diagnostic.

What the example shows:

- **Two paths, one entity (G9).** Assignee and reporter are two collections of `ent:user` (FR-95). The issue keeps two references, `fields.assignee` and `fields.reporter`, both to `ent:user` and located at `accountId` (FR-94, G10). The five flattened attributes the same input gives with no declaration are gone, and the decision at `/entities/1` lists them in `proposed` (FR-46).
- **Shapes reconciled (FR-96).** `active` appears only in one reporter and is still one attribute of User. Its evidence counts it in 1 of the 6 objects. `displayName` is missing from the third assignee and is counted in 5 of 6. Every User attribute has `sampleSize` 6, the entity's collection matches.
- **Absence (G11).** The key is 1..1 with absence `error`. `displayName` and `active` have `null: no-observation`, so a copy written with `"displayName": null` would not contradict "Ana".
- **Ids independent of position (G10, FR-98).** `ent:user`, `col:#/issues/[]/fields/assignee` and `att:user/displayName` come from the declared id and the CISM node ids. Swapping the two paths in the declaration gives the same bytes.
- **Policies (G8, G12).** `collisionPolicy: error` on User, no `failOnIdentityCollision`, and `failOnUnresolvedReference: false`.

**Contract.**

```json
{
  "contractVersion": "1.0",
  "kind": "normalized-source-contract",
  "contractId": "nsc:gen:2b22a7edca2c6535",
  "source": {
    "system": "unknown",
    "extractKind": "json",
    "artifacts": [
      {
        "id": "art:source",
        "role": "instance-snapshot",
        "name": "jira-users.json",
        "mediaType": "application/json",
        "sha256": "2b22a7edca2c6535dd3b0df78b3cb752ccfd75608d6a774b0ddadaf18ca418aa"
      }
    ]
  },
  "collections": [
    {
      "id": "col:#/issues/[]",
      "entity": "ent:#/issues/[]",
      "artifact": "art:source",
      "discoveryStatus": "observed",
      "locator": { "language": "jsonpath", "expression": "$.issues[*]", "confidence": "observed" }
    },
    {
      "id": "col:#/issues/[]/fields/assignee",
      "entity": "ent:user",
      "artifact": "art:source",
      "discoveryStatus": "observed",
      "locator": { "language": "jsonpath", "expression": "$.issues[*].fields.assignee", "confidence": "observed" }
    },
    {
      "id": "col:#/issues/[]/fields/reporter",
      "entity": "ent:user",
      "artifact": "art:source",
      "discoveryStatus": "observed",
      "locator": { "language": "jsonpath", "expression": "$.issues[*].fields.reporter", "confidence": "observed" }
    }
  ],
  "entities": [
    {
      "id": "ent:#/issues/[]",
      "name": "issue",
      "discoveryStatus": "observed",
      "identity": { "strategy": "provisional", "components": ["att:#/issues/[]/key"] },
      "attributes": [
        {
          "id": "att:#/issues/[]/key",
          "name": "key",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.key", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        },
        {
          "id": "att:#/issues/[]/fields/summary",
          "name": "fields.summary",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.summary", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        },
        {
          "id": "att:#/issues/[]/fields/assignee",
          "name": "fields.assignee",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.assignee.accountId", "confidence": "observed" } },
          "value": {
            "kind": "reference",
            "cardinality": { "min": 0, "max": 1 },
            "targetEntity": "ent:user",
            "containment": "referenced"
          },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        },
        {
          "id": "att:#/issues/[]/fields/reporter",
          "name": "fields.reporter",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.fields.reporter.accountId", "confidence": "observed" } },
          "value": {
            "kind": "reference",
            "cardinality": { "min": 0, "max": 1 },
            "targetEntity": "ent:user",
            "containment": "referenced"
          },
          "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 3, "occurrences": 3, "observedValueCount": 3, "typeDistribution": { "string": 3 } }
        }
      ]
    },
    {
      "id": "ent:user",
      "name": "User",
      "discoveryStatus": "observed",
      "identity": { "strategy": "direct", "components": ["att:user/accountId"], "collisionPolicy": "error" },
      "attributes": [
        {
          "id": "att:user/accountId",
          "name": "accountId",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.accountId", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 1, "max": 1 } },
          "absence": { "missing": "error", "null": "error", "emptyString": "error", "emptyArray": "not-applicable" },
          "evidence": { "sampleSize": 6, "occurrences": 6, "observedValueCount": 6, "typeDistribution": { "string": 6 } }
        },
        {
          "id": "att:user/displayName",
          "name": "displayName",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.displayName", "confidence": "observed" } },
          "value": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
          "absence": {
            "missing": "no-observation",
            "null": "no-observation",
            "emptyString": "no-value",
            "emptyArray": "not-applicable"
          },
          "evidence": { "sampleSize": 6, "occurrences": 5, "observedValueCount": 5, "typeDistribution": { "string": 5 } }
        },
        {
          "id": "att:user/active",
          "name": "active",
          "discoveryStatus": "observed",
          "source": { "locator": { "language": "jsonpath", "expression": "$.active", "confidence": "observed" } },
          "value": { "kind": "boolean", "cardinality": { "min": 0, "max": 1 } },
          "absence": {
            "missing": "no-observation",
            "null": "no-observation",
            "emptyString": "no-value",
            "emptyArray": "not-applicable"
          },
          "evidence": { "sampleSize": 6, "occurrences": 1, "observedValueCount": 1, "typeDistribution": { "boolean": 1 } }
        }
      ]
    }
  ],
  "validation": {
    "failOnUnknownEntity": true,
    "failOnUnknownAttribute": false,
    "failOnUnresolvedReference": false,
    "accounting": {
      "inputUnit": "record",
      "requireCompleteAccounting": true,
      "silentDropAllowed": false,
      "classifications": ["observation", "rejected"]
    }
  },
  "provenance": {
    "generator": "nsc-gen",
    "generatorVersion": "nsc-gen/1.3.0",
    "generatedAt": "2026-12-02T00:00:00Z",
    "decisions": [
      {
        "target": "/entities/1",
        "outcome": "overridden",
        "proposed": [
          "att:#/issues/[]/fields/assignee/accountId",
          "att:#/issues/[]/fields/assignee/displayName",
          "att:#/issues/[]/fields/reporter/accountId",
          "att:#/issues/[]/fields/reporter/displayName",
          "att:#/issues/[]/fields/reporter/active"
        ],
        "by": "caller",
        "at": "2026-12-02T00:00:00Z"
      }
    ],
    "contractSha256": "364562d047ab82b7e821296c12f0c56b3d35d751c4facacac09b97e235b2f322"
  },
  "extensions": {
    "nsc-gen:generation": {
      "cismVersion": "1.7",
      "recordNode": "#/issues/[]",
      "omitted": ["#/startAt", "#/total"],
      "multiline": [],
      "sampling": { "applied": false }
    }
  }
}
```

**The collision fixture.** `jira-users-collision.json` is the same input with the second issue's reporter written `"displayName":"Anna"` (470 bytes, SHA-256 `724baf2839c6120928120065eae11cf4a2b9a872d696dea42c996b92aef4337a`). With the same call and its own name, NSC-GEN gives the contract above with four members changed: the artifact's `name` and `sha256`, `contractId` `nsc:gen:724baf2839c61209`, and `contractSha256` `e7c02b056b8f841bdd41a5a5db443697bcd1f603fdc2a23d3711ed5d6684d520`. The evidence is unchanged, because a CISM counts types, not values. Only a run can find the collision.

**An unassigned issue (G13, D22).** `jira-search.json` (Annex B) with the declaration `[{ "id": "user", "key": "accountId", "paths": ["#/issues/[]/fields/assignee"] }]`, held in `test/fixtures/jira-search.entities.json`, and the call `NSCGen.fromSource(bytes, { name: "jira-search.json", generatedAt: "2026-12-02T00:00:00Z", entities: <that array> })`, gives `ok: true` and `jira-search-users.contract.json`, with `contractSha256` `bdba03aadbcc3841fbccf3037c5b5b7f335ee062e5c9de29133b08a0fb56b4c7`. v0.4 refused it with `E12`. The notices are Annex B's: `N01`, `N02` and `N05`. The validator's report is valid and ready, with one diagnostic, `NSC-A05` at `/entities/0/identity`. The second issue's assignee is `null`, which is not a match, so:

- The collections are `col:#/issues/[]` and `col:#/issues/[]/fields/assignee`, at `$.issues[*].fields.assignee`, for the entity `ent:user` (name `user`). The `null` it selects in the second issue is not a match.
- `ent:user` has one attribute, `att:user/accountId`, 1..1 with absence `error`, and `direct` identity on it with `collisionPolicy: error`. Its evidence is `sampleSize` 1, `occurrences` 1: one match.
- The issue has a reference `att:#/issues/[]/fields/assignee`, name `fields.assignee`, located at `$.fields.assignee.accountId`. Its evidence is `sampleSize` 2, `occurrences` 1. In the second issue the locator steps through the `null` and finds the key missing, so `no-observation` applies: that issue has no assignee reference, and no unresolved one.
- The decision at `/entities/1` lists `att:#/issues/[]/fields/assignee/accountId` in `proposed`, and `failOnUnresolvedReference` is `false`.

Under D21 and D22 a run should give: 2 issue matches, observations and records; 1 User match, observation and record (`u1`); no repeats and no collisions; 1 issue reference, resolved; none unresolved; output published.

**What a run should give (informative).** NSC-GEN does not run contracts (§12.4). These are the counts D21 gives for the two contracts above, for whoever builds or tests the processor. They were produced by a short sketch of D21's rules for `direct` identity (I-1 to I-14), driven by each contract's locators and absence actions, and are the same in either order of the matches. Under D21, a missing `displayName` and an absent `active` state no outcome, so they contradict nothing (I-6).

| | `jira-users.json` | `jira-users-collision.json` |
| --- | --- | --- |
| Issue matches, observations, records | 3, 3, 3 | 3, 3, 3 |
| User matches (assignee + reporter) | 6 (3 + 3) | 6 (3 + 3) |
| User observations | 6 | 2 |
| User matches rejected | 0 | 4 (2 assignee, 2 reporter) |
| User records retained | 2 (`u1`, `u2`) | 1 (`u2`) |
| User repeated observations | 4 | 1 |
| User records in collision | 0 | 1 (`u1`) |
| `NSC-E01` diagnostics | 0 | 1, error |
| Issue references left unresolved | 0 | 4 |
| Output published | Yes | Yes: 3 issues and `u2`; nothing for `u1` |

The `NSC-E01` diagnostic for the collision fixture, in content (D21 I-12): entity `ent:user`, identifier `u1`, policy `error`, 4 observations. One attribute disagrees, `displayName`, with two outcomes, listed by first match, assignee collection first: `"Ana"`, stated by 2 observations, at `/issues/0/fields/assignee` and `/issues/2/fields/reporter`; and `"Anna"`, stated by 1, at `/issues/1/fields/reporter`. The observation at `/issues/2/fields/assignee` states no `displayName`, so it is in neither list. It is still one of the 4 observations rejected.

The 4 unresolved references are `fields.assignee` of `/issues/0` and `/issues/2`, and `fields.reporter` of `/issues/1` and `/issues/2`, each holding `u1`. With `failOnUnresolvedReference: false` and no `failOnIdentityCollision`, the run publishes. Each of those issues keeps its unresolved key and its location, and no link to a User is emitted for it (D21 I-14). Had the flag been `true`, as in a contract without declared entities, this one collision would have stopped publication of everything (D21 §4).

If an annex and a requirement disagree, the requirement governs and the annex is a defect in this specification.

## 19. Annex D. Worked example: references to two other contracts

Four CSV files give two target contracts and two declared references. One reference is by key (G17), and one is by two components (G18). Every call below passes `generatedAt` `2026-12-02T00:00:00Z` and the file's name, through `NSCGen.fromSource`. All the files are in `test/fixtures/`.

**The sources.** Each is UTF-8 with LF line endings and one final newline.

| File | Bytes | SHA-256 | Content |
| --- | --- | --- | --- |
| `customers.csv` | 95 | `4532cd6443e26975fc071ce46fdeda93e4407e1b65186f53227c635a35db3ced` | `Customer ID,Name,Region`, then `C-001,Ada Byron,North`, `C-002,Alan Turing,South`, `C-003,Grace Hopper,North` |
| `accounts.csv` | 91 | `2470d80cf055f4bb689a1e1ffba4ae98cd3e4ef8f892e77db3fb7929fdc11087` | `Account Number,Line Code,Description`, then `A-100,X1,Hardware`, `A-100,X2,Software`, `A-200,X1,Services` |
| `orders.csv` | 85 | `8c6898235a17862713f2e4830379757d4d6fea4eeb69ffb953394dff79cd430e` | `Order ID,Customer ID,Total`, then `O-1001,C-001,120.50`, `O-1002,C-002,75.25`, `O-1003,C-009,30.25` |
| `lines.csv` | 104 | `71f7d3b6eef901f6bca1126dd7a729325fb2237851a3bd8410521e56ec8e3812` | `Line ID,Account Number,Line Code,Amount`, then `L-1,A-100,X1,10`, `L-2,A-100,X2,20`, `L-3,A-200,X1,30`, `L-4,A-300,X9,40` |

None of the four calls raises a notice.

**The targets.**

- **`customers.contract.json`** is NSC-GEN's own output, from `customers.csv` with `key: "Customer ID"`, `entityName: "customer"` and `contractId: "nsc:example:customers"`. Its entity is `ent:#`, named `customer`, with `direct` identity on `att:#/Customer%20ID` and `collisionPolicy: error`. It is version `1.0`, valid and ready under `nsc-exec/1`, with no diagnostics. Its `contractSha256` is `0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1`.
- **`accounts.contract.json`** is hand-written. It stands for a target NSC-GEN cannot write, because NSC-GEN names one key only. It was made from NSC-GEN's output for `accounts.csv`, with `key: "Account Number"`, `entityName: "account"` and `contractId: "nsc:example:accounts"`, and then edited in four ways:
  - its identity is `{ strategy: "composite", components: ["att:#/Account%20Number", "att:#/Line%20Code"], collisionPolicy: "error" }`;
  - `att:#/Line%20Code` is 1..1, with absence actions `error` (`emptyArray` `not-applicable`), as the key already was;
  - its `provenance` is `{ generator: "hand-written", generatedAt }`, with no `generatorVersion` and no decisions;
  - its `contractSha256` is recomputed.

  It is valid and ready under `nsc-exec/1`, with no diagnostics. Its `contractSha256` is `643fe1d7f8e963016321d61ed40ef09ac8ec2839024010a98acaedaeb79ea1ff`.

**A reference by key (G17).** `orders.csv`, with `key: "Order ID"`, `entityName: "order"`, `contractId: "nsc:example:orders"`, and these two members:

```json
"references": [
  {
    "attribute": "att:#/Customer%20ID",
    "target": {
      "contractId": "nsc:example:customers",
      "sha256": "0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1",
      "entity": "ent:#"
    }
  }
],
"targets": [ <customers.contract.json> ]
```

The array is `orders.references.json`. The call gives `ok: true` and `orders.contract.json`. Compared with the same call with no `references`, exactly these members differ:

- `contractVersion` is `"1.1"`, and `profile` is `"nsc-exec/2"` (FR-105).
- `att:#/Customer%20ID`, the second attribute, keeps its id, name, source, absence and evidence. Its `value` becomes:

  ```json
  { "kind": "reference", "cardinality": { "min": 0, "max": 1 },
    "targetEntity": { "contract": { "contractId": "nsc:example:customers",
                                    "sha256": "0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1" },
                      "entity": "ent:#" },
    "containment": "referenced" }
  ```
- `validation.failOnUnresolvedReference` is `false`.
- `provenance.decisions` gains a second entry, after the key's (FR-43):

  ```json
  { "target": "/entities/0/attributes/1/value", "outcome": "overridden",
    "proposed": { "kind": "string", "cardinality": { "min": 0, "max": 1 } },
    "by": "caller", "at": "2026-12-02T00:00:00Z" }
  ```
- `contractSha256` is `4052b8c6e3578e87e1608892b158daae4737ebda03a90791efd8ff6614cd075d`.

Validated with `targets: [customers]`, it is valid and ready under `nsc-exec/2`, with no diagnostics. Validated without the target, it is valid but blocked, with `NSC-X08` at `/entities/0/attributes/1/value/targetEntity`. That is why the exit check passes the targets (FR-107).

**A reference by two components (G18).** `lines.csv`, with `key: "Line ID"`, `entityName: "line"`, `contractId: "nsc:example:lines"`, and:

```json
"references": [
  {
    "attribute": "att:account",
    "name": "account",
    "target": {
      "contractId": "nsc:example:accounts",
      "sha256": "643fe1d7f8e963016321d61ed40ef09ac8ec2839024010a98acaedaeb79ea1ff",
      "entity": "ent:#"
    },
    "match": [
      { "attribute": "att:#/Account%20Number", "targetComponent": "att:#/Account%20Number" },
      { "attribute": "att:#/Line%20Code", "targetComponent": "att:#/Line%20Code" }
    ]
  }
],
"targets": [ <accounts.contract.json> ]
```

The array is `lines.references.json`. The call gives `ok: true` and `lines.contract.json`. Compared with the same call with no `references`, exactly these members differ:

- `contractVersion` is `"1.1"`, and `profile` is `"nsc-exec/2"`.
- `ent:#` gains a fifth attribute, after `att:#/Amount`:

  ```json
  { "id": "att:account", "name": "account", "discoveryStatus": "declared",
    "value": { "kind": "reference", "cardinality": { "min": 0, "max": 1 },
               "targetEntity": { "contract": { "contractId": "nsc:example:accounts",
                                               "sha256": "643fe1d7f8e963016321d61ed40ef09ac8ec2839024010a98acaedaeb79ea1ff" },
                                 "entity": "ent:#" },
               "containment": "referenced",
               "match": [ { "attribute": "att:#/Account%20Number", "targetComponent": "att:#/Account%20Number" },
                          { "attribute": "att:#/Line%20Code", "targetComponent": "att:#/Line%20Code" } ] },
    "absence": { "missing": "no-observation", "null": "no-value", "emptyString": "no-value", "emptyArray": "not-applicable" } }
  ```
- `att:#/Account%20Number` and `att:#/Line%20Code` are unchanged. They keep their sources, and the reference reads its value from them (I-23).
- `validation.failOnUnresolvedReference` is `false`.
- `provenance.decisions` gains `{ "target": "/entities/0/attributes/4", "outcome": "overridden", "by": "caller", "at": "2026-12-02T00:00:00Z" }`, after the key's.
- `contractSha256` is `32d70d35e13ee442d053203ec71501a56b02514d03f60f2b631ceaef7b0ce9c7`.

Validated with `targets: [accounts]`, it is valid and ready under `nsc-exec/2`, with no diagnostics. No attribute's kind differs from its component's, so there is no `N11`.

**What a run gives.** This is verified on the processor's side (§12.4).

- **Orders.** `O-1001` and `O-1002` link to the customers `C-001` and `C-002`. `O-1003`'s `C-009` has no record in the customers contract's run. That reference is unresolved, its key and location are kept, and the run continues (I-14, G21).
- **Lines.** `L-1` to `L-3` link, component by component (I-2, I-23), to the accounts `(A-100, X1)`, `(A-100, X2)` and `(A-200, X1)`. `L-4`'s `(A-300, X9)` is unresolved.
- **The targets.** A processor selects each target by (`contractId`, `computedSha256`) and then by the entity, `ent:#` in both (D43). Without the pinned target it links nothing, and every value is unresolved (I-22).
