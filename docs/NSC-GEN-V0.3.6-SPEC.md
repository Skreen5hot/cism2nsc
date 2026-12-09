# CISM-to-NSC Service Specification (NSC-GEN) v0.3.6

Dec 8, 2026 · @Aaron Damiano

**Status:** Draft, 2026-12-08. It cites NSC decision D21, which is not yet committed in `Skreen5hot/nsc`. Until the corrected D21 is committed there and pinned under "Reference" below, this draft is not final and D21 is not cited as ratified. Decisions G1 to G7 ratified by the architect on 2026-12-02; G8 decided by the architect on 2026-12-08. **Edition:** build edition, prepared for an IntegratedAgent build loop. **Q1 resolved** by the architect on 2026-12-02: the contract records the CSV dialect (FR-34). **Repository:** `Skreen5hot/cism2nsc`.

NSC-GEN turns a BIBSS structural model (CISM) into a Normalized Source Contract that is valid and ready for execution, with no human input required. It does not change BIBSS, the NSC validator or SchemaAlignment.

**What v0.3.6 changes from v0.3.5.** NSC decision D21 gives `identity.collisionPolicy` and `validation.failOnIdentityCollision` a meaning when a contract is run. That settles the open question §7 pointed to (NSC's open semantic N3). v0.3.6 says in §7 what a named key means under D21, records the architect's decision not to set `failOnIdentityCollision` (G8), and sets the boundary for the later work on several entities (§14). Only the text changes. The library, the command line, the page and the tests do not, and NSC-GEN writes the same bytes as under v0.3.5.

| Change | Where | Why |
| --- | --- | --- |
| The paragraph on uniqueness of a named key is replaced | §7 | D21's edit 6. The old text said a duplicate is reported instead of merged. Under D21 a repeated key that agrees is kept as one record, and a conflict rejects every row or record with that key |
| A contract states no `failOnIdentityCollision` | §7, §13 (G8) | The architect's decision, 2026-12-08: a collision is reported and rejected, and does not by itself stop the run |
| The boundary for contracts with several entities | §14 | It fixes where that work starts and what it leaves out, without adding the feature now |

**Reference.** NSC decision D21, amending NSC-VAL v0.3 Annex B.7 and its build edition §13.7: `Skreen5hot/nsc`, commit `<to pin: the commit that adds the corrected D21>`, path `<to pin>`, sha256 `<to pin>`. Where D21 and this specification differ on what a contract means when it is run, D21 governs.

Earlier changes are listed in the versions they belong to: v0.3.5 in `NSC-GEN-V0.3.5-SPEC.md`, v0.3.4 in `NSC-GEN-V0.3.4-SPEC.md`, v0.3.3 in `NSC-GEN-V0.3.3-SPEC.md`, v0.3.2 in `NSC-GEN-V0.3.2-SPEC.md`, v0.3.1 in `NSC-GEN-V0.3.1-SPEC.md`, v0.3 in `NSC-GEN-V0.3-SPEC.md`.

**How to read identifiers.**

| Form | Means | Example |
| --- | --- | --- |
| `§N.M` | Section N.M of this document | `§5` |
| `FR-n` | One atomic requirement | `FR-40` |
| `T-n` | One conformance test group (§12) | `T-6` |
| `NSC-GEN-Enn`, `NSC-GEN-Nnn` | An error or notice code in a result (§9) | `NSC-GEN-N08` |
| `NSC-Xnn` | A diagnostic of the NSC validator | `NSC-R09` |

§16 and §17 are the worked examples (Annexes A and B). They are numbered so that a module can cover them.

Requirement numbers: 1 to 9 the interface, 10 to 18 record sets, 20 to 35 mapping, 40 to 43 identity, 50 to 57 evidence and provenance, 60 to 63 the result, 70 to 79 the playground, 80 to 82 the command line.

**What is already in the workspace and MUST NOT be rebuilt.**

| Path | What it is |
| --- | --- |
| `vendor/bibss/` | BIBSS v1.7, copied unchanged from `Skreen5hot/BIBS` at commit `1e5bdc6`: the 17 files of `src/` and `vendor/papaparse.mjs`, at the same relative paths. `vendor/bibss/src/bibss.mjs` exports `BIBSS`, with `infer(input: string \| Uint8Array, config?: object) -> { cism: object \| null, diagnostics: object[] }` |
| `vendor/nsc-validator/` | The NSC validator, spec v0.3.2, copied unchanged from `Skreen5hot/nsc` at commit `44494fb`: the 14 files of `src/` and `vendor/nsc-schema-validate.mjs`, `vendor/sha256.mjs`, at the same relative paths. Used exports: `NSCValidator` from `src/nsc-validator.mjs`, with `validate(input) -> ValidationReport` and `hash(contract: object) -> string`; `canonicalize(value) -> string` from `src/jcs.mjs`; `sha256Hex(bytes: Uint8Array) -> string` from `vendor/sha256.mjs` |
| `vendor/PROVENANCE.md` | The source, commit and SHA-256 of every vendored file |
| `test/run.mjs`, `test/_assert.mjs` | The test runner, copied from `Skreen5hot/nsc`. It runs every `test/*.test.mjs` |
| `test/jsonpath-eval.mjs` | A test-only evaluator of the NSC JSONPath profile, used by T-12. Not part of the library |
| `test/fixtures/` | `teams.csv`, `jira-search.json` and their expected contracts `teams.contract.json`, `jira-search.contract.json` (§12.1) |
| `test/<module>.test.mjs` | One pinned test per module of §11. Read-only |
| `test/acceptance.test.mjs` | The pinned acceptance test (§12.3). Read-only |

The library code imports only from `vendor/` and `src/`. It does not import from `test/`.

---

## 1. Purpose and scope

NSC-GEN is a mechanical transcription. It writes down what BIBSS observed in the form the NSC schema requires, and it decides nothing about meaning.

| In scope | Out of scope |
| --- | --- |
| One source artifact: one CSV file or one JSON document | Several artifacts in one contract |
| One record set, one entity, its attributes | Splitting a source into several linked entities |
| Paths become locators, type counts become evidence | Detecting dates, URIs, keys or references |
| Safe defaults for identity, absence and cardinality | Renaming, labelling or mapping to an ontology |
| Reporting what a person may want to refine, such as multi-line cells | Making that refinement, such as a `split` |
| A self-check with the NSC validator before returning | Reading declared schemas such as the Jira fields call |

The output is a starting contract. A person or a later service may sharpen it: name the key, split a multi-valued cell, mark a date. Each of those is a recorded decision on top of this contract, not part of generating it.

## 2. Place in the pipeline

NSC-GEN sits between BIBSS and the Semantic Data Dictionary, and it calls the NSC validator on its own output.

1. Raw data (CSV or JSON) goes to BIBSS, which returns a CISM.
2. **NSC-GEN** takes the CISM and facts about the source file, and returns an NSC.
3. The NSC validator checks that NSC. NSC-GEN runs this itself as its exit check.
4. The Semantic Data Dictionary service takes the NSC.

| Dependency | Version | How it is used |
| --- | --- | --- |
| BIBSS | v1.7 (`Skreen5hot/BIBS` commit `1e5bdc6`), vendored | Called in-process by `fromSource`. Not needed by `generate` |
| NSC validator | v0.3.2 (`Skreen5hot/nsc` commit `44494fb`), vendored | `validate` for the exit check, `hash` for the contract digest, `canonicalize` for `serialize`, `sha256Hex` for the source digest |
| NSC schema | v1.0 draft 3 | Bound through the validator. NSC-GEN holds no copy |

NSC-GEN reads a CISM as `BIBSS.infer` returns it, or as BIBSS's `cism` adapter writes it out. Since v1.7 both carry every member NSC-GEN reads: `version`, `root`, `sampling`, `inputSource`, and for CSV `csv`. They give the same contract (T-9).

The library runs on Node.js 20 and 22 and in current browsers.

## 3. Principles

| # | Principle | Consequence |
| --- | --- | --- |
| P1 | **Transcribe, do not judge.** | Kinds come from BIBSS's resolved type and nothing else. A column of ZIP codes that BIBSS typed as string stays a string. A cell with line breaks stays one string |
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
  readonly build: "nsc-gen/1.0.0"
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
| FR-2 | `generate` MUST return error `NSC-GEN-E02` when the context is not a plain object, or `name` is not a non-empty string, or `sha256` does not match `^[0-9a-f]{64}$`, or `generatedAt` is not a date-time as defined below, or an optional member is present and is not a non-empty string, or any string member holds an unpaired surrogate (a UTF-16 code unit from U+D800 to U+DFFF that is not half of a surrogate pair, which the vendored validator refuses to admit or hash), or `contractId` is present and does not match the schema's `stableId` pattern `^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$`. |
| FR-3 | `generate` MUST return `NSC-GEN-E01` when the CISM is not an object, or its `version` is not `"1.7"`, or it has no `root` node, no `inputSource`, or no `sampling` member. Supporting a later CISM version is a change to this specification. The CISM may be the object `BIBSS.infer` returns or the one the `cism` adapter writes out. |
| FR-4 | The source format is `csv` when `cism.inputSource` is `"csv"`, otherwise `json`. |
| FR-5 | `fromSource` MUST compute the SHA-256 of the complete input bytes with `sha256Hex` (a string is encoded as UTF-8 first), call `BIBSS.infer`, and pass the CISM to `generate` with the options as context, `sample` and `delimiter` removed and `sha256` added. |
| FR-6 | `fromSource` MUST disable BIBSS sampling by passing `sampleSize: Number.MAX_SAFE_INTEGER`, unless `sample` is `true`, in which case BIBSS's default applies. When `delimiter` is given, it passes it as BIBSS's `delimiter` setting, which skips detection; BIBSS rejects a delimiter it cannot split on, which gives `E08` (FR-7). It passes no other BIBSS configuration. |
| FR-7 | When BIBSS returns no CISM, `fromSource` MUST return `NSC-GEN-E08` and pass BIBSS's diagnostics through in `bibssDiagnostics`. When it returns a CISM, `bibssDiagnostics` holds its diagnostics too. |
| FR-8 | Neither function may throw. An unexpected exception is returned as `NSC-GEN-E99`. |
| FR-9 | `generate` checks in this order and stops at the first error: the context (E02); the CISM (E01); the record set (E03, E04, and E01 under FR-18); the attributes (E06, E05); the identity (E07, E09); the exit check (E99). |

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
| FR-15 | A property step is `.name` when the name matches the `name` rule of the NSC JSONPath profile (NSC-VAL v0.3.2 §13.1: a first character that is an ASCII letter, `_` or at or above U+0080, then those or ASCII digits), otherwise `['name']` with `\` and `'` each escaped by a backslash. A name holding a character from U+0000 to U+001F, or an unpaired surrogate, cannot be written in the profile: on the path to the record node that is `NSC-GEN-E04`. |
| FR-16 | When the record node is not the root, notice `NSC-GEN-N01` MUST list the members off the path: for every object node on the path from the root to the record node, the record node excluded, the ids of its properties' target nodes that are not on the path. These are envelope members at any depth: `startAt` and `total` in a Jira search response, and `#/payload/next` in `{"payload": {"items": [...], "next": "n"}}` with record set `#/payload/items/[]`. |
| FR-17 | The sample size is the record node's `occurrences` minus its `nullCount`. |
| FR-18 | When the record node is the root, its `occurrences` MUST equal `cism.sampling.sampleSize`. Otherwise the CISM is inconsistent and the result is `NSC-GEN-E01`. |

Only top-level arrays are candidates. A record set deeper in the document, such as `#/issues/[]/fields/components/[]`, is reachable with `recordSet`.

FR-18 compares `occurrences`, not the sample size of FR-17: a null element of a root array, as in `[null, {"a": 1}]`, is a value BIBSS examined but not a record. When the record node is not the root, `sampling` counts root values, not records (a JSON object is one root value), and no comparison applies.

A CISM node id is the string in the node's `id` member, such as `#`, `#/Team ID` or `#/issues/[]/fields/labels/[]`. NSC-GEN never builds one; it only reads them.

## 6. Mapping rules

Each member of the record node becomes at most one attribute. Nested objects are flattened into the same entity; nested lists of structures are carried whole.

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
| `contractVersion`, `kind` | `1.0`, `normalized-source-contract` |
| `contractId` | The context's `contractId`, or its default (§4) |
| `source` | `system` from the context; `extractKind` of `csv` or `json`; `artifacts` holding the one artifact below |
| Artifact | `id: art:source`, `role: instance-snapshot`, the context's `name` and `sha256`, `mediaType` of `text/csv` or `application/json`; for CSV, `dialect: { delimiter, quoteChar, headerRows: 1 }` as FR-34 gives it |
| Collection | Its id (FR-21), `entity` the entity id, `artifact: art:source`, `discoveryStatus: observed`, and the locator of §5 with confidence `observed` |
| Entity | Its id (FR-21), `name` from the context's `entityName` or its default, `discoveryStatus: observed`, `identity` (§7), `attributes` (§6) |
| `validation` | `failOnUnknownEntity: true`, `failOnUnknownAttribute: false`, `failOnUnresolvedReference: true` |
| `validation.accounting` | `inputUnit` of `row` (CSV) or `record` (JSON), `requireCompleteAccounting: true`, `silentDropAllowed: false`, `classifications: ["observation", "rejected"]` |

§16 and §17 (Annexes A and B) show every member in place.

## 7. Identity

By default the record is identified by its position (`provisional`). NSC-GEN never guesses a key from a field's name or values. The caller may name one.

| Req | Requirement |
| --- | --- |
| FR-40 | With no `key`, identity is `strategy: provisional` with one component: the id of the first attribute, in the order of FR-20, whose kind is not `object`. The schema requires a component for every strategy, and rule NSC-R09 forbids a component of kind `object` under every strategy. A provisional identity does not use the component. When every attribute is of kind `object`, the result is `NSC-GEN-E09`. |
| FR-41 | `key` names an attribute by its name (FR-23). Exactly one attribute MUST have that name: names can repeat, as in `{"a.b": 3, "a": {"b": "x"}}`, where two attributes are named `a.b`, and a name held by two attributes cannot say which is meant. That attribute MUST have max 1, be of a kind other than `object`, be present in every sampled record (its edge's `occurrences` equals the sample size), and never be null (its node's `nullCount` is 0). Anything else is `NSC-GEN-E07`. |
| FR-42 | With a valid `key`, identity is `strategy: direct`, that one component, `collisionPolicy: error`. The key attribute's cardinality becomes 1..1 and its absence actions become `error` (`emptyArray` stays `not-applicable`). |
| FR-43 | A `key` is recorded in `provenance.decisions` as one entry: target `/entities/0/identity`, outcome `overridden`, `proposed` holding the default identity of FR-40, `by` from `decidedBy`, `at` from `generatedAt`. |

A default contract draws validator advisory `NSC-A05` (provisional identity). That is expected and does not block readiness.

`E09` refuses records such as `[{"components": [{"id": 1}]}]`, whose only member is a list of objects. With a `key` the refusal does not arise, but a valid key cannot be of kind `object` either (FR-41), so such a source has no usable contract under schema draft 3. See the known limits in §13.

When a key is given and every attribute is of kind `object`, the key check fails first (`E07`), because FR-41 requires a key of another kind.

**What a named key means when the contract is run.** Uniqueness of a named key is not checked here: a CISM holds no count of distinct values. NSC decision D21 (see "Reference" above) says what `collisionPolicy: error` means to a processor that runs the contract:

- Rows or records with the same key are observations of one record. When they agree, the key is *repeated*: it is kept as one record and counted, and nothing else is reported.
- When two of them state different outcomes for an attribute, the key is *in collision*. Every row or record with that key is rejected, not only the one that differs. The processor reports the collision as `NSC-E01` and keeps the evidence: each distinct outcome, with the rows or records that stated it. It never chooses a value.
- Under FR-28's absence actions, a null or empty value is a stated absence (`no-value`), which contradicts a value. A JSON member that is missing (`no-observation`) contradicts nothing.
- The contract states no `failOnIdentityCollision` (G8), so a collision does not by itself stop the run. Records not in collision still publish, subject to the contract's other failure conditions.
- A contract NSC-GEN writes has one entity and no attribute of kind `reference`. `failOnUnresolvedReference: true` therefore has nothing to act on, and cannot stop the run either.

## 8. Evidence, sampling and provenance

Every attribute carries the counts BIBSS observed, and the contract says whether those counts cover the whole file or a sample.

| Req | Requirement |
| --- | --- |
| FR-50 | Every attribute has `evidence`. `sampleSize` is the sample size of FR-17. `occurrences` is the `occurrences` of the CISM edge for the attribute's member: the number of records in which it was present. |
| FR-51 | `observedValueCount` is the primitive node's `occurrences`, or for an array its item node's `occurrences`. It is omitted for a union. `typeDistribution` is a copy of the primitive node's (or primitive item node's) distribution, nulls included, with BIBSS's type names as keys. It is omitted for kind `object`. |
| FR-52 | The contract carries `extensions["nsc-gen:generation"]` with `cismVersion`, `recordNode` (the record node id), `omitted`, `multiline` and `sampling`, and for CSV `delimiterSource` (FR-34). `omitted` lists the node ids of `N01`, `N02`, `N06` and `N10`, each once, in CISM order, depth-first. `multiline` lists, in CISM order, one `{ node, count }` per attribute of FR-32: `node` is the CISM node id of FR-21 and `count` its `multilineCount`. Both are empty arrays when nothing qualifies. |
| FR-53 | `sampling` is `{ applied: false }` when `cism.sampling.applied` is false. Otherwise it is `{ applied: true, inputRootValues, sampledRootValues, sampledRecords }`, and notice `NSC-GEN-N07` is raised. `inputRootValues` is `cism.sampling.inputSize` and `sampledRootValues` is `cism.sampling.sampleSize`: both count root values, the unit BIBSS samples (rows of a CSV, elements of a JSON array). `sampledRecords` is the sample size of FR-17: the records of the record set found in the sampled root values. When the record node is the root the units coincide (FR-18). Otherwise the number of records in the whole input is not known from a sampled CISM, and the contract does not state one. |
| FR-54 | `provenance` is `generator: "nsc-gen"`, `generatorVersion` equal to `NSCGen.build`, `generatedAt` from the context, `decisions` only when FR-43 applies, and `contractSha256` computed last with `NSCValidator.hash`. |
| FR-55 | `NSCGen.serialize(contract)` returns `canonicalize(contract)`, the RFC 8785 canonical form, using the vendored validator's `src/jcs.mjs`. Two runs on the same CISM and context MUST give identical bytes. |
| FR-56 | Nothing from the CISM's `generatedAt`, `config` or `inputHash` reaches the contract or the result. `BIBSS.infer` reads the clock to fill `generatedAt`; the contract must not depend on it. |
| FR-57 | Where NSC-GEN writes a CISM node id as text, in `recordNode`, `omitted` and `multiline` and in notice `items`, it writes `%` as `%25` and each unpaired surrogate as `%u` and its four upper-case hex digits, and changes nothing else. A node id can hold an unpaired surrogate only inside the id of a member left out under FR-26 or listed by `N01`. Attribute, entity and collection ids (FR-21) never hold one: their members are left out, or the record set is refused (FR-15). |

`multilineCount` cannot go in `evidence`: the NSC schema's `evidence` object admits no members beyond its four counts. The extension is where a later proposals layer finds it.

**Sampling in BIBSS v1.7.** BIBSS samples only when the root holds more values than `sampleSize`, so only CSV files and JSON arrays are ever sampled. A JSON object, such as a Jira search response, is one root value and is never sampled: all of its records are seen. When BIBSS samples, it keeps exactly `sampleSize` records and reports that number in `sampling.sampleSize`. FR-18 checks the two agree.

The artifact digest is the SHA-256 of the complete file. BIBSS's own `inputHash` covers only the first 1,024 bytes and is not used.

## 9. Result, notices and the exit check

NSC-GEN returns a contract only after the NSC validator has passed it as valid and ready.

| Req | Requirement |
| --- | --- |
| FR-60 | Before returning, `generate` MUST validate the serialized contract with `NSCValidator.validate`. `ok` is true only when the report has `valid: true` and readiness status `ready`. |
| FR-61 | When the exit check fails, the result is `NSC-GEN-E99` with `contract: null` and the validator's report attached. This is a defect in NSC-GEN, never a fault of the input. |
| FR-62 | On any error, `contract` is null and `notices` holds those gathered so far: the notices of every step that finished and, on `NSC-GEN-E05`, those of the mapping step as well (FR-31). `report` is null unless the exit check ran. |
| FR-63 | Each notice is `{ code, message, items? }`. Notices are ordered by code, one notice per code. `items` are CISM node ids in CISM order, depth-first; `N07` has no `items`. Tests assert codes and items, never message text. |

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
| `NSC-GEN-E99` | Exit check failed, or an unexpected exception |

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

## 10. Working app

A single static page for inspecting the generator by eye, and a command line. Neither is a product UI. Keep them plain: no framework, no build step, no storage.

**Playground**

| Req | Requirement |
| --- | --- |
| FR-70 | `index.html` at the repository root loads `playground/main.mjs` as a module script. Opening it from a static file server works with no other setup. It has `<meta name="viewport" content="width=device-width, initial-scale=1">`, and one `<style>` element of at most 60 lines using the system font. No external stylesheet, font, image or script. |
| FR-71 | The page has a text area with id `source-input`, a file input with id `source-file`, a text input with id `delimiter-input` (empty by default, meaning BIBSS detects the delimiter), four text inputs with ids `system-input`, `contract-id-input`, `entity-name-input` and `decided-by-input` (each empty by default, meaning the library's default), and a button with id `generate-button`. Each input has a visible label. Each control listed under "Helper text" below has its hint and, for a text input, its placeholder. A chosen file is read as bytes, shown in the text area decoded as UTF-8 exactly as read, and generated from its bytes with the file's name as `name`. Text typed or pasted is generated with the name `pasted`. |
| FR-72 | Two buttons with `data-fixture` values `teams.csv` and `jira-search.json` load those files from `test/fixtures/` by `fetch` of a relative path, show them in the text area as read, and generate at once with the fixture's name. These are the only `fetch` calls in the page. If a fixture cannot be fetched, the result shows `Could not load <path>` and nothing throws. |
| FR-73 | Generating calls `NSCGen.fromSource` with `generatedAt` from the clock, the selected key and record set, and these members when their input is not empty: `delimiter` from `delimiter-input`, `system` from `system-input`, `contractId` from `contract-id-input`, `entityName` from `entity-name-input` and `decidedBy` from `decided-by-input`. Each is passed exactly as typed. An empty input passes nothing, so the library's default applies. A value the library refuses, such as a `contractId` that is not a stable id, gives its refusal (`NSC-GEN-E02`) in the verdict like any other. The result is rendered in an element with id `result`. |
| FR-74 | The verdict is an element with id `verdict` and `data-verdict` of `ready` or `refused`. It reads `READY` or `REFUSED: <code>` followed by the error message, and is distinguishable by its text alone. |
| FR-75 | An element with id `summary` holds one line: records examined, attributes written, members left out, and `sample of N records` when sampled. |
| FR-76 | The attributes are a table inside an element with id `attributes` that has `overflow-x: auto`, with columns name, kind, max, locator, present (`n of N`) and multi-line (the FR-32 count, or empty). |
| FR-77 | The notices are a list inside an element with id `notices`, each showing its code, message and items. An empty list shows `No notices`. |
| FR-78 | Two selects, filled after the first successful run: `key-select` (each attribute name held by exactly one attribute, of kind other than `object` with max 1, plus `none`, default `none`) and `record-set-select` (the candidates of FR-12, shown only when there are two or more, after a first option `(auto)` that is selected by default and passes no `recordSet`, so FR-12 chooses). Changing either generates again from the same input. Choosing a file, loading a fixture or editing the text area resets `key-select` to `none` and `record-set-select` to `(auto)` before generating, so a choice made for one input is never applied to another. |
| FR-79 | Two buttons, `show-contract` and `show-report`, switch a `<pre>` with id `raw-output` between the contract and the validator report, each as JSON indented by two spaces. Buttons `copy-output` and `download-output` copy or download what is shown; after a successful copy the copy button reads `Copied` for about two seconds. At a width of 360 CSS pixels the page does not scroll sideways. |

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

In the table, `\|` is a literal `|`.

`playground/view-model.mjs` exports the pure function `toViewModel(result: Result, options: { sampled?: boolean }) -> ViewModel`, where `ViewModel` is `{ verdict: string, verdictKey: "ready" | "refused", summary: string, rows: string[][], notices: { code: string, message: string, items: string[] }[], keyOptions: string[], recordSetOptions: string[], contractText: string, reportText: string }`. It has no DOM access and is what the module's tests exercise. `playground/main.mjs` is the only file that touches the DOM, and with the command line the only place a clock is read.

**Command line (`cli/nsc-gen.mjs`)**

| Req | Requirement |
| --- | --- |
| FR-80 | `node cli/nsc-gen.mjs <file>` reads the file as bytes, calls `fromSource` with the file's base name, and prints `serialize(contract)` and a newline to standard output. Notices go to standard error, one per line, as the code, a space and the items joined by `, `. |
| FR-81 | Options: `--key <name>`, `--record-set <id>`, `--system <name>`, `--delimiter <character>`, `--contract-id <id>`, `--entity-name <name>`, `--decided-by <name>`, `--sample`, `--pretty`, `--generated-at <date-time>`. Without the last, the clock is read. `--system`, `--contract-id`, `--entity-name` and `--decided-by` pass their value to `fromSource` as `system`, `contractId`, `entityName` and `decidedBy`. `--pretty` prints the contract as JSON indented by two spaces instead of the canonical form. |
| FR-82 | Exit code 0 on success; 1 for `E01` to `E09`, with the code and message on standard error; 3 for `E99`; 64 for a usage error or an unreadable file, with one line on standard error. |

## 11. Module plan

One file per module. Import dependencies by name and do not re-implement an export another module or a vendored file provides. In particular, `nsc-gen` MUST use the vendored `NSCValidator.validate`, `NSCValidator.hash`, `canonicalize` and `sha256Hex`, and MUST NOT contain a validator, a canonicalizer or a hash of its own.

**Shared shapes.** These pass between modules. A CISM node is the object BIBSS returns, read only.

```typescript
type GenError = { code: string, message: string }

interface Ctx {               // the context with defaults applied (§4)
  name: string; sha256: string; generatedAt: string; system: string; contractId: string
  entityName: string | null   // null until the format is known; the assembler applies the default
  recordSet: string | null; key: string | null; decidedBy: string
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
  multiline: { node: string, count: number }[]
  notices: Notice[]           // N02, N04, N05, N06, N08, N10 when non-empty
}
```

| Module | File | Exports | Depends on |
| --- | --- | --- | --- |
| ids | `src/ids.mjs` | `encodeId(nodeId: string) -> string`; `isProfileName(name: string) -> boolean`; `propertyStep(name: string) -> string \| null` (null when the name holds U+0000 to U+001F or an unpaired surrogate); `isWellFormed(s: string) -> boolean` (false when `s` holds an unpaired surrogate); `writeNodeId(nodeId: string) -> string` (FR-57) | none |
| context | `src/context.mjs` | `resolveContext(context: unknown) -> { ctx: Ctx } \| { error: GenError }`; `checkCism(cism: unknown) -> GenError \| null`; `sourceFormat(cism: object) -> "csv" \| "json"` | ids |
| record-set | `src/record-set.mjs` | `selectRecordSet(cism: object, recordSet: string \| null) -> RecordSet \| { error: GenError }` | ids |
| mapping | `src/mapping.mjs` | `mapAttributes(recordNode: object, format: "csv" \| "json", sampleSize: number, csv: { renamedHeaders: { column: number, header: string, name: string }[] } \| null) -> Mapped \| { error: GenError, notices: Notice[] }`. On `E05` `notices` holds the `N02`, `N06` and `N10` of FR-31; on `E06` it is empty | ids |
| identity | `src/identity.mjs` | `applyIdentity(mapped: Mapped, sampleSize: number, ctx: Ctx) -> { identity: object, attributes: object[], decisions: object[] } \| { error: GenError }`. It returns new attribute objects and does not change `mapped` | none |
| assemble | `src/assemble.mjs` | `assembleContract(parts: { ctx: Ctx, format: "csv" \| "json", cism: object, recordSet: RecordSet, mapped: Mapped, identity: object, attributes: object[], decisions: object[], build: string }) -> { contract: object, notices: Notice[] }`. The contract has no `provenance.contractSha256`; `notices` holds `N07` when FR-53 raises it | ids |
| nsc-gen | `src/nsc-gen.mjs` | `NSCGen` (§4) | all of the above; `vendor/nsc-validator/src/nsc-validator.mjs`, `vendor/nsc-validator/src/jcs.mjs`, `vendor/nsc-validator/vendor/sha256.mjs`, `vendor/bibss/src/bibss.mjs` |
| cli | `cli/nsc-gen.mjs` | none; a script (§10) | nsc-gen |
| playground | `index.html`, `playground/view-model.mjs`, `playground/main.mjs` | `toViewModel(result, options) -> ViewModel` (§10) | nsc-gen |

Which module owns which requirement:

| Module | Requirements |
| --- | --- |
| ids | FR-15, FR-22, FR-57 |
| context | FR-2, FR-3, FR-4, and the `csv` check of FR-34 (an `E01` in the CISM step of FR-9) |
| record-set | FR-10 to FR-18 |
| mapping | FR-20 to FR-32, FR-35, FR-50, FR-51 |
| identity | FR-40 to FR-43 |
| assemble | FR-33, FR-34 except its `csv` check, FR-52, FR-53, FR-54 except `contractSha256`, FR-56, and the fixed members of §6 |
| nsc-gen | FR-1, FR-5 to FR-9, FR-54's `contractSha256`, FR-55, FR-60 to FR-63 |
| cli | FR-80 to FR-82 |
| playground | FR-70 to FR-79 |

## 12. Conformance tests

The tests run with `node test/run.mjs`, need no network, and exit non-zero on any failure. Each module has a pinned test, `test/<module id>.test.mjs`, that cites the requirements the module owns. T-1 to T-12 are the acceptance tests of the whole service and are written against `NSCGen` only. T-13 and T-14 are part of the `cli` and `playground` module tests: T-13 runs `cli/nsc-gen.mjs` as a child process, and T-14 calls `toViewModel` and reads `index.html`.

### 12.1 Fixtures

| Fixture | Source | Expected |
| --- | --- | --- |
| `teams.csv` | §16 (Annex A) | `teams.contract.json`; notices `N08` |
| `jira-search.json` | §17 (Annex B) | `jira-search.contract.json`; notices `N01`, `N02`, `N05` |

Both are generated with `fromSource`, the fixture's file name, and `generatedAt` of `2026-12-02T00:00:00Z`. The expected contracts are fixed files. Tests compare canonical forms and MUST NOT regenerate or write to `test/fixtures/`. Message wording is not part of the expected results; tests MUST NOT assert on `message` text.

### 12.2 Groups

| Group | Covers | What it proves |
| --- | --- | --- |
| T-1 | FR-10, FR-20 to FR-34 | `teams.csv` gives exactly `teams.contract.json`: 4 attributes, `rows *`, delimiter `,` and quote character `"` detected, trim default, valid and ready with only `NSC-A05`. `N08` lists `#/App Codes` and `multiline` records a count of 2 |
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
| T-12 | FR-24, FR-50 | For both fixtures, each attribute's member is present in exactly `evidence.occurrences` source records. A member is present in a record when its locator, with a final `[*]` removed, selects a node there; a null value counts as present |
| T-13 | FR-80 to FR-82 | CLI output, options and exit codes, including `--contract-id`, `--entity-name` and `--decided-by`, and a `--contract-id` that is not a stable id (exit 1, `E02`). In `test/cli.test.mjs` |
| T-14 | FR-70 to FR-79 | `toViewModel` for a ready and a refused result; `index.html` contains each id named in §10 (the four inputs of FR-71 included), the viewport element and exactly one `<style>` element; each control under "Helper text" has its hint, linked by `aria-describedby`, and its placeholder, with the exact text; `record-set-field` holds the record-set select, its label and its hint, and `playground/main.mjs` names it; `playground/main.mjs` names each of those four input ids. In `test/playground.test.mjs` |

T-12 is the test that ties the contract back to the data: a locator that points nowhere fails it even when the contract is valid. It uses `test/jsonpath-eval.mjs`; for CSV it compares the column locator with the trimmed headers.

### 12.3 Pinned acceptance test

`test/acceptance.test.mjs` is written before the build, independently of the building agents, and is pinned: agents read it but MUST NOT edit it. It exercises T-1 to T-12 through `NSCGen` only. T-13 and T-14 are in the pinned `test/cli.test.mjs` and `test/playground.test.mjs`. It is written from this specification alone and checked against §16 and §17. The prototype that preceded v0.1 (the mapping rules tried on 14 cases against BIBSS v1.5, later used to check the worked examples) predates the v0.3 requirements, fails several of them, and is not a source of expected values.

## 13. Decisions for the architect

G1 to G7 were ratified on 2026-12-02. G8 was decided on 2026-12-08.

| # | Decision | Ratified |
| --- | --- | --- |
| G1 | Where it lives | A new repository, `Skreen5hot/cism2nsc`, built with IntegratedAgent |
| G2 | Nested objects | Flattened into the one entity (`fields.assignee.accountId`) |
| G3 | Lists of objects | One attribute of kind `object`, carried whole |
| G4 | Mandatory fields | `min` is always 0 |
| G5 | Fields with no values | Left out and listed |
| G6 | Sampling | Off by default in `fromSource`, so the evidence describes the whole file |
| G7 | Identity | `provisional` by default; a key only when the caller names it |
| G8 | Identity collisions | The contract states no `failOnIdentityCollision`. A collision on a named key rejects every row or record with that key and is reported as `NSC-E01`; records not in collision still publish (§7). Decided 2026-12-08 |

**Question resolved**

| # | Question | Resolved 2026-12-02 |
| --- | --- | --- |
| Q1 | The CSV delimiter | The contract records the dialect BIBSS read the file with (FR-34), from the `csv` member BIBSS v1.7 added at NSC's request (§15). BIBSS detects `,`, `;`, tab and `\|`; a caller may set the delimiter (FR-6); when BIBSS falls back to its default, the contract says so through `N09` |

**Known limits, stated so nobody discovers them later**

- **Delimiters BIBSS cannot detect.** A file separated by a character the parser does not try, such as `^`, is read with the default comma as one column per line. FR-34 states the comma and raises `N09`, so the contract is honest about how the file was read, but its one attribute is not useful. A file with semicolons and decimal commas (a European Excel export) is detected as comma-separated and read wrongly; BIBSS reports `BIBSS-003` and the delimiter is still `detected`. In both cases the caller can set the delimiter (FR-6).
- **Duplicate CSV headers.** No `column` locator can name one of two columns with the same header, so both are left out (FR-35, `N10`). Their data is not in the contract. Renaming the headers in the file is the remedy.
- **Provisional identity needs a component.** The NSC schema requires at least one component for every strategy, and NSC-R09 forbids one of kind `object`. A record made only of lists of objects is refused (`E09`). A schema draft 4 could drop the component for `provisional`.
- **Multi-line cells.** A cell holding several line-separated values stays one string attribute, reported by `N08`. Proposing a `split`, with its separator and cardinality, is the proposals layer's job (§14).
- **Excel workbooks.** BIBSS reads CSV and JSON. A workbook is saved as one CSV per sheet first.

## 14. Out of scope and later work

None of these is needed to hand a generated contract to the Semantic Data Dictionary service.

| Later work | What it adds | Depends on |
| --- | --- | --- |
| Proposals layer | Suggested refinements a person accepts or rejects: a key, a date kind, a `split`. SchemaAlignment's promotion rules are a source for these | This service built; the SDD's needs known |
| Declared-schema overlay | Jira field names and declared types joined on the field key, raising discovery status from `observed` to `declared` | The Jira fields call sample |
| Several entities | Users, projects, components and other nested things as their own entities with references | NSC schema draft.4 (SDD's R4 and R7); keys for those entities (G2, G3); evidence from BIBS that a nested object repeats and which member is its key, since a CISM holds no count of distinct values (D21, "Not decided here"); the boundary below |
| Several artifacts | One contract over more than one file or sheet | A real case that needs it |
| Empirical check | Running a contract against its data (the validator's deferred Level 3). T-12 is a first, test-only form of it | The RML step |

**The boundary for several entities.** Decided by the architect on 2026-12-08. These constraints set where that work starts and what it leaves out. v0.3.6 adds none of the feature.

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
    "generatorVersion": "nsc-gen/1.0.0",
    "generatedAt": "2026-12-02T00:00:00Z",
    "contractSha256": "557f3d3a1e4a07eeabdcd917c425dbb5cd7702e8e23356dd8a87d70aeecd43f2"
  },
  "extensions": {
    "nsc-gen:generation": {
      "cismVersion": "1.7",
      "recordNode": "#",
      "omitted": [],
      "multiline": [{ "node": "#/App Codes", "count": 2 }],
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
    "generatorVersion": "nsc-gen/1.0.0",
    "generatedAt": "2026-12-02T00:00:00Z",
    "contractSha256": "94245d211eef82dc75061a8b5092a41fe4158d3dda53ebce53de4cae6bc7ebca"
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

If an annex and a requirement disagree, the requirement governs and the annex is a defect in this specification.
