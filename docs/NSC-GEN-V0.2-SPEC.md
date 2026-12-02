# CISM-to-NSC Service Specification (NSC-GEN) v0.2 draft

Dec 2, 2026 · @Aaron Damiano

**Status: draft for the architect's review. Not ratified. G1 is closed; six decisions in section 12 are open.**

NSC-GEN turns a BIBSS structural model (CISM) into a Normalized Source Contract that is valid and ready for execution, with no human input required. It is a new, small service in the repository `Skreen5hot/cism2nsc`. It does not change BIBSS, the NSC validator or SchemaAlignment.

**What v0.2 changes from v0.1.** BIBSS moved from v1.5 to v1.6 while v0.1 was in review, and a review of v0.1 against the built validator found one defect.

| Change | Where | Why |
| --- | --- | --- |
| The default identity component is the first attribute **not of kind `object`**. New error `NSC-GEN-E09` when there is none | FR-40, §9, T-6 | Rule NSC-R09 forbids an `object` identity component under every strategy, `provisional` included. Under v0.1 a JSON record whose first member is a list of objects gave an invalid contract and `E99` |
| BIBSS v1.6 is the dependency. The CISM `version` must be `1.6` | §2, FR-3 | v1.6 samples exactly `sampleSize` records, always carries `sampling`, and adds `multilineCount` |
| The sample size is cross-checked against `cism.sampling` | FR-18 | v1.6 reports the number of records it used. v0.1's note about a misreported size no longer applies |
| Multi-line string values are reported, not split. New notice `NSC-GEN-N08` and extension member `multiline` | FR-32, FR-52, §9, T-1 | BIBSS v1.6 counts string values that contain a line break (`multilineCount`). Splitting stays a later, human-ratified refinement (§13) |
| "Whitespace" in id encoding is defined | FR-22 | It must be the same class the schema's `stableId` pattern rejects |
| Sampling and record counts restated for v1.6 | §8, T-8, G6 | 3,840 records sampled now give 2,000, not 2,420 |
| Two requests to BIBS are listed | §14 | Emit `inputSource` in the serialized CISM; report a renamed duplicate CSV header |
| G1 closed: the service lives in `Skreen5hot/cism2nsc` | §12 | The repository exists |

| What | State |
| --- | --- |
| Mapping rules in sections 5 to 8 | Prototyped against BIBSS v1.5 (commit `3984ff2`) and the built NSC validator (spec v0.3.2, commit `44494fb` of `Skreen5hot/nsc`). **To be re-run against BIBSS v1.6 (commit `2c44ccb`)** |
| Prototype cases | 14: CSV, Jira-shaped JSON, root array, single object, sampled input, key override, record-set override, four refusals. Every contract returned was valid and ready under v1.5. None had an `object` attribute first, which is why FR-40's defect was not seen |
| Interface in section 4, playground in section 10 | Specified, not prototyped |
| IntegratedAgent handoff package | Not written. It follows ratification, in the same form as the validator's |

Requirement ids (`FR-n`) and test ids (`T-n`) are numbered for the IntegratedAgent build loop.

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
| BIBSS | v1.6 (`Skreen5hot/BIBS` commit `2c44ccb`), vendored | Called in-process by `fromSource`. Not needed by `generate` |
| NSC validator | v0.3.2 (`Skreen5hot/nsc` commit `44494fb`), vendored | `validate` for the exit check, `hash` for the contract digest |
| NSC schema | v1.0 draft 3 | Bound through the validator. NSC-GEN holds no copy |
| SHA-256 | Vendored with the validator | Digest of the source bytes |

NSC-GEN reads the in-memory CISM that `BIBSS.infer` returns. Since v1.6 the output of BIBSS's `cism` adapter carries `sampling`, but it still leaves out `inputSource`, so NSC-GEN refuses it (FR-3). That refusal is lifted if BIBS adopts request 1 of §14.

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

`src/nsc-gen.mjs` exports one object. Both functions are synchronous and never throw.

```typescript
export const NSCGen: {
  generate(cism: object, context: Context): Result
  fromSource(input: Uint8Array | string, options: SourceOptions): Result
  serialize(contract: object): string   // RFC 8785 canonical form (FR-55)
  readonly build: string
}

interface Context {
  name: string          // file name of the source artifact
  sha256: string        // SHA-256 of the complete source bytes, 64 hex characters
  generatedAt: string   // RFC 3339 date-time, supplied by the caller
  system?: string       // default "unknown"
  contractId?: string   // default "nsc:gen:" + first 16 hex characters of sha256
  entityName?: string   // default "row" for CSV, "record" for JSON
  recordSet?: string    // CISM node id; overrides section 5
  key?: string          // attribute name; overrides section 7
  decidedBy?: string    // recorded with an override; default "caller"
}

type SourceOptions = Omit<Context, "sha256"> & { sample?: boolean }

interface Result {
  ok: boolean
  contract: object | null        // null whenever ok is false
  report: object | null          // the validator's report on the contract
  notices: Notice[]              // section 9
  error: { code: string, message: string } | null
  bibssDiagnostics?: object[]    // fromSource only
}
```

| Req | Requirement |
| --- | --- |
| FR-1 | `generate` MUST be a pure function of its two arguments. It MUST NOT read the clock; `generatedAt` comes from the context. |
| FR-2 | `generate` MUST return error `NSC-GEN-E02` when `name` is empty, `sha256` is not 64 hex characters, or `generatedAt` is missing. |
| FR-3 | `generate` MUST return `NSC-GEN-E01` when the CISM's `version` is not `"1.6"`, or it has no `root` node, no `inputSource`, or no `sampling` member. Supporting a later CISM version is a change to this specification. |
| FR-4 | The source format is `csv` when `cism.inputSource` is `"csv"`, otherwise `json`. |
| FR-5 | `fromSource` MUST compute the SHA-256 of the complete input bytes (a string is encoded as UTF-8), call `BIBSS.infer`, and pass the CISM to `generate`. |
| FR-6 | `fromSource` MUST disable BIBSS sampling by passing `sampleSize: Number.MAX_SAFE_INTEGER`, unless `sample` is `true`, in which case BIBSS's default applies. |
| FR-7 | When BIBSS returns no CISM, `fromSource` MUST return `NSC-GEN-E08` and pass BIBSS's diagnostics through in `bibssDiagnostics`. |
| FR-8 | Neither function may throw. An unexpected exception is returned as `NSC-GEN-E99`. |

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
| FR-12 | For JSON with `inputSource` of `json-object` and no `recordSet`, the candidates are the root's properties whose target is an array with an object item node. With no candidate, the root is the record node. With one, its item node is. With several, the candidate with the most items (`itemType.occurrences`) is chosen, the first in CISM order on a tie, and notice `NSC-GEN-N03` lists them all. |
| FR-13 | `recordSet`, when given, MUST be the id of an object node reached from the root through properties and array items only. Anything else is `NSC-GEN-E04`. It is not available for CSV. |
| FR-14 | The collection expression is `$`, then `[*]` when `inputSource` is `json-array`, then one step per edge on the path to the record node: a property step (FR-15) or `[*]` for an array item. |
| FR-15 | A property step is `.name` when the name matches the `name` rule of the NSC JSONPath profile, otherwise `['name']` with `\` and `'` escaped by a backslash. A name holding a character from U+0000 to U+001F cannot be written in the profile: on the path to the record node that is `NSC-GEN-E04`. |
| FR-16 | When the record node is not the root, notice `NSC-GEN-N01` MUST list the ids of the root's properties that are not on the path to it. These are envelope members such as `startAt` and `total`. |
| FR-17 | The sample size is the record node's `occurrences` minus its `nullCount`. |
| FR-18 | When the record node is the root, its `occurrences` MUST equal `cism.sampling.sampleSize`. Otherwise the CISM is inconsistent and the result is `NSC-GEN-E01`. |

Only top-level arrays are candidates. A record set deeper in the document, such as `#/issues/[]/fields/components/[]`, is reachable with `recordSet`.

FR-18 compares `occurrences`, not the sample size of FR-17: a null element of a root array, as in `[null, {"a": 1}]`, is a value BIBSS examined but not a record. When the record node is not the root, `sampling` counts root values, not records (a JSON object is one root value), and no comparison applies.

## 6. Mapping rules

Each member of the record node becomes at most one attribute. Nested objects are flattened into the same entity; nested lists of structures are carried whole.

| CISM member of the record | NSC attribute | Example locator |
| --- | --- | --- |
| Primitive: string, integer, number, boolean | Kind `string`, `integer`, `decimal`, `boolean`; max 1 | `$.key`, column `Team ID` |
| Primitive that was always null | Left out |  |
| Object with properties | None for the object. Its members are mapped in turn, with the longer path | `$.fields.assignee.accountId` |
| Object with no properties | Left out |  |
| Array of primitives | One attribute, kind from the item type, max `*` | `$.fields.labels[*]` |
| Array that was always empty, or held only nulls | Left out |  |
| Array of objects, of arrays, or of mixed structure | One attribute, kind `object`, max `*` | `$.fields.components[*]` |
| Union (sometimes an object, sometimes an array or a primitive) | One attribute, kind `object`, max 1 | `$.fields.u` |

| Req | Requirement |
| --- | --- |
| FR-20 | Attributes MUST appear in CISM property order, depth-first. |
| FR-21 | An attribute's id is `att:` followed by the encoded id of the CISM node it was drawn from: the primitive, the array, or the union. The entity id is `ent:` and the collection id `col:` followed by the encoded record node id. The artifact id is `art:source`. |
| FR-22 | Encoding replaces `%` and every whitespace character with its UTF-8 bytes as `%XX` in upper-case hex, and changes nothing else. A whitespace character is one matched by ECMAScript's `\s`, the class the NSC schema's `stableId` pattern rejects; it includes U+00A0, U+2028 and U+FEFF. `#/Team ID` becomes `att:#/Team%20ID`. |
| FR-23 | An attribute's name is the property names from the record node down, joined by `.` (`fields.summary`). For CSV it is the header. |
| FR-24 | For CSV the locator language is `column` and the expression is the header exactly as the CISM names it. An empty header is `NSC-GEN-E06`. For JSON the language is `jsonpath` and the expression is `$` followed by the steps of FR-15 from the record node, with `[*]` appended for an array. |
| FR-25 | Every locator has confidence `observed`. The collection, the entity and every attribute have discovery status `observed`. |
| FR-26 | A JSON member whose name cannot be written in the profile (FR-15) is left out, with notice `NSC-GEN-N06`. |
| FR-27 | Cardinality `min` is 0 for every attribute, except a key named under section 7. |
| FR-28 | Absence is `missing: no-observation`, `null: no-value`, `emptyString: no-value`, and `emptyArray: no-value` when max is `*`, otherwise `not-applicable`. |
| FR-29 | No attribute carries normalization operations. A CSV contract carries `normalization` with `deterministic: true`, `closedOperationVocabulary: true` and `defaultStringOperations: [trim]`, because BIBSS trims CSV values before typing them. A JSON contract has no `normalization` member. |
| FR-30 | Every member left out under this section is listed by node id in notice `NSC-GEN-N02`. An attribute whose type distribution holds more than one non-null type is listed in `NSC-GEN-N04`. An attribute of kind `object` is listed in `NSC-GEN-N05`. |
| FR-31 | A record node that yields no attribute is `NSC-GEN-E05`. |
| FR-32 | An attribute of kind `string` whose primitive node (or, for an array, primitive item node) has `multilineCount` greater than 0 is listed in notice `NSC-GEN-N08`, and its count is recorded under FR-52. The attribute is otherwise unchanged: no `split`, no change to kind or cardinality. |

**Multi-line values.** `multilineCount` counts the string values that contain a line break (LF or CR), each value once. It does not say whether a value is a list of items (one application per line) or free text (a description or an address), which line break it uses, or how many lines it holds. Those are readings of string content that BIBSS leaves out by design (BIBSS §2.4), and that a `split` needs: the NSC `split` operation takes a literal `separator`. So NSC-GEN reports the column and does not split it. A proposal to split it belongs to the proposals layer (§13), which reads the raw input.

**Fixed members.** Every contract also carries these, unchanged by the input:

| Member | Value |
| --- | --- |
| `contractVersion`, `kind` | `1.0`, `normalized-source-contract` |
| `source.extractKind` | `csv` or `json` |
| Artifact | Role `instance-snapshot`; the context's `name` and `sha256`; media type `text/csv` or `application/json`; for CSV, `dialect.headerRows: 1` |
| `validation` | `failOnUnknownEntity: true`, `failOnUnknownAttribute: false`, `failOnUnresolvedReference: true` |
| `validation.accounting` | `inputUnit` of `row` (CSV) or `record` (JSON); complete accounting required; no silent drops; classifications `observation` and `rejected` |

## 7. Identity

By default the record is identified by its position (`provisional`). NSC-GEN never guesses a key from a field's name or values. The caller may name one.

| Req | Requirement |
| --- | --- |
| FR-40 | With no `key`, identity is `strategy: provisional` with one component: the first attribute, in the order of FR-20, whose kind is not `object`. The schema requires a component for every strategy, and rule NSC-R09 forbids a component of kind `object` under every strategy. A provisional identity does not use the component. When every attribute is of kind `object`, the result is `NSC-GEN-E09`. |
| FR-41 | `key` names an attribute by its name (FR-23). That attribute MUST exist, have max 1, be of a kind other than `object`, be present in every sampled record, and never be null. Anything else is `NSC-GEN-E07`. |
| FR-42 | With a valid `key`, identity is `strategy: direct`, that one component, `collisionPolicy: error`. The key attribute's cardinality becomes 1..1 and its absence actions become `error` (`emptyArray` stays `not-applicable`). |
| FR-43 | A `key` is recorded in `provenance.decisions` as one entry: target `/entities/0/identity`, outcome `overridden`, `proposed` holding the default identity of FR-40, `by` from `decidedBy`, `at` from `generatedAt`. |

A default contract draws validator advisory `NSC-A05` (provisional identity). That is expected and does not block readiness.

`E09` refuses records such as `[{"components": [{"id": 1}]}]`, whose only member is a list of objects. With a `key` the refusal does not arise, but a valid key cannot be of kind `object` either (FR-41), so such a source has no usable contract under schema draft 3. See the known limits in §12.

Uniqueness of a named key is not checked here: a CISM holds no count of distinct values. `collisionPolicy: error` means the RDF step reports a duplicate instead of merging records. This is the same open gate as G4 in the validator spec.

## 8. Evidence, sampling and provenance

Every attribute carries the counts BIBSS observed, and the contract says whether those counts cover the whole file or a sample.

| Req | Requirement |
| --- | --- |
| FR-50 | Every attribute has `evidence`. `sampleSize` is the sample size of FR-17. `occurrences` is the `occurrences` of the CISM edge for the attribute's member: the number of records in which it was present. |
| FR-51 | `observedValueCount` is the primitive node's `occurrences`, or for an array its item node's `occurrences`. It is omitted for a union. `typeDistribution` is a copy of the primitive node's (or primitive item node's) distribution, nulls included. It is omitted for kind `object`. |
| FR-52 | The contract carries `extensions["nsc-gen:generation"]` with `cismVersion`, `recordNode` (the record node id), `omitted` (the node ids of FR-30 and FR-26), `multiline` and `sampling`. `multiline` lists, in CISM order, one `{ node, count }` per attribute of FR-32: `node` is the CISM node id of FR-21 and `count` its `multilineCount`. It is an empty array when no attribute qualifies. |
| FR-53 | `sampling` is `{ applied: false }` when `cism.sampling.applied` is false. Otherwise it is `{ applied: true, inputSize, sampledRecords }`, with `inputSize` from the CISM and `sampledRecords` equal to the sample size of FR-17, and notice `NSC-GEN-N07` is raised. |
| FR-54 | `provenance` is `generator: "nsc-gen"`, `generatorVersion` equal to `NSCGen.build`, `generatedAt` from the context, `decisions` only when FR-43 applies, and `contractSha256` computed last with `NSCValidator.hash`. |
| FR-55 | `NSCGen.serialize(contract)` returns the contract in RFC 8785 canonical form, using the validator's canonicalizer. Two runs on the same CISM and context MUST give identical bytes. |

`multilineCount` cannot go in `evidence`: the NSC schema's `evidence` object admits no members beyond its four counts. The extension is where a later proposals layer finds it.

**Sampling in BIBSS v1.6.** BIBSS samples only when the root holds more values than `sampleSize`, so only CSV files and JSON arrays are ever sampled. A JSON object, such as a Jira search response, is one root value and is never sampled: all of its records are seen. When BIBSS samples, it keeps exactly `sampleSize` records and reports that number in `sampling.sampleSize`. FR-18 checks the two agree.

The artifact digest is the SHA-256 of the complete file. BIBSS's own `inputHash` covers only the first 1,024 bytes and is not used.

## 9. Result, notices and the exit check

NSC-GEN returns a contract only after the NSC validator has passed it as valid and ready.

| Req | Requirement |
| --- | --- |
| FR-60 | Before returning, `generate` MUST validate the serialized contract with `NSCValidator.validate`. `ok` is true only when the report has `valid: true` and readiness `ready`. |
| FR-61 | When the exit check fails, the result is `NSC-GEN-E99` with `contract: null` and the validator's report attached. This is a defect in NSC-GEN, never a fault of the input. |
| FR-62 | On any error, `contract` is null and `notices` holds those gathered so far. |
| FR-63 | Each notice is `{ code, message, items? }`. Notices are ordered by code. `items` are CISM node ids in CISM order. Tests assert codes and items, never message text. |

**Errors.** One per result; the first that applies.

| Code | Meaning |
| --- | --- |
| `NSC-GEN-E01` | Not a usable CISM: a version other than `1.6`, no root, no `inputSource`, no `sampling`, or a record count that disagrees with `sampling` |
| `NSC-GEN-E02` | Context is incomplete or malformed |
| `NSC-GEN-E03` | The root values are not objects, so there are no records |
| `NSC-GEN-E04` | `recordSet` does not name a usable object node |
| `NSC-GEN-E05` | The record set has no member with observed values |
| `NSC-GEN-E06` | A CSV column has an empty header |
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
| `NSC-GEN-N06` | Members whose names cannot be located | Their node ids |
| `NSC-GEN-N07` | Evidence describes a sample, not the whole input | None |
| `NSC-GEN-N08` | String attributes with values that contain a line break; each may hold several values per cell | Their node ids |

## 10. Working app

The playground is one page: drop in a file, see the contract and what was left out. It is the inspection surface for the build, and it stays simple.

**Playground (`index.html`)**

| Req | Requirement |
| --- | --- |
| FR-70 | One static `index.html` at the repository root. No build step, no network requests, one `<style>` block of at most 60 lines, a viewport meta tag. |
| FR-71 | Input: a file picker and a text area, plus two buttons that load the fixtures `teams.csv` and `jira-search.json` and generate at once. |
| FR-72 | A verdict line with id `verdict` and `data-verdict` of `ready` or `refused`. When refused it shows the error code and message. |
| FR-73 | A one-line summary: records examined, attributes written, members left out, and "sample of N" when sampled. |
| FR-74 | An attribute table: name, kind, max, locator, "present in n of N", and for an attribute of FR-32 "multi-line in n". |
| FR-75 | The notices as a list, each with its items. |
| FR-76 | Two selectors, filled after the first run: **Key** (the attribute names, plus "none") and **Record set** (the candidates of FR-12, shown only when there are several). Changing either regenerates. |
| FR-77 | Two tabs, **Contract** and **Validator report**, each as indented JSON, with **Copy** and **Download** buttons. |
| FR-78 | The page supplies `generatedAt` from the clock. It is one of the two places a clock is read. |

**Command line (`cli/nsc-gen.mjs`)**

| Req | Requirement |
| --- | --- |
| FR-80 | `node cli/nsc-gen.mjs <file>` reads the file as bytes, calls `fromSource` with the file's base name, and prints `serialize(contract)` and a newline to standard output. Notices go to standard error, one per line. |
| FR-81 | Options: `--key <name>`, `--record-set <id>`, `--system <name>`, `--sample`, `--pretty`, `--generated-at <date-time>`. Without the last, the clock is read. |
| FR-82 | Exit code 0 on success; 1 for `E01` to `E09`; 3 for `E99`; 64 for a usage error or an unreadable file, with one line on standard error. |

## 11. Conformance tests

The tests run with `node test/run.mjs`, need no network, and exit non-zero on any failure. Fixtures are synthetic. Expected contracts are fixed files with a fixed `generatedAt`; tests never regenerate them.

| Group | Covers | What it proves |
| --- | --- | --- |
| T-1 | FR-10, FR-20 to FR-32 | `teams.csv` gives exactly the expected contract: 4 attributes, `rows *`, trim default, valid and ready with only `NSC-A05`. Its `App Codes` column holds line-separated values in 2 cells: `N08` lists it and `multiline` records a count of 2 |
| T-2 | FR-12, FR-16, FR-20 to FR-31 | `jira-search.json` gives exactly the expected contract: `$.issues[*]`, envelope members in `N01`, always-null fields in `N02`, `sampling.applied` false |
| T-3 | FR-10 to FR-18 | Every row of the section 5 table; the tie rule; `recordSet` accepted and refused; a scalar root; a root array with a null element; a CISM whose root count disagrees with `sampling` gives `E01` |
| T-4 | FR-20 to FR-32 | One case per row of the section 6 table; a multi-line value in a string column, in an array of strings, and only at the edges of a CSV cell (BIBSS trims it, so not counted) |
| T-5 | FR-15, FR-21, FR-22, FR-26 | Names with a space, a no-break space, U+FEFF, a quote, a backslash, a slash, a tilde, a non-ASCII letter and a control character |
| T-6 | FR-40 to FR-43 | Default identity; a record whose first member is a list of objects takes the next attribute and is valid; a record whose only members are lists of objects gives `E09`; a valid key; each cause of `E07`; the decision entry resolves inside the contract |
| T-7 | FR-50, FR-51 | Counts under a nullable parent, for arrays, for mixed types; the validator's evidence rule (NSC-R20) never fires |
| T-8 | FR-6, FR-18, FR-52, FR-53 | 3,840 rows through `fromSource` are unsampled by default; with `sample: true` the contract says 2,000 of 3,840 and `N07` is raised |
| T-9 | FR-1, FR-55 | Two runs give identical bytes; a deep-frozen CISM is accepted and unchanged |
| T-10 | FR-2, FR-3, FR-7, FR-8 | Each error code once, including a CISM of version `1.5`; hostile inputs (null, arrays, accessors, cycles) never throw |
| T-11 | FR-60, FR-61 | For 500 generated JSON and CSV inputs from a fixed seed, every `ok` result is valid and ready. The generator puts members of every section 6 row first, so a defect like v0.1's FR-40 cannot hide |
| T-12 | FR-24, FR-50 | For both fixtures, each locator evaluated over the source records finds the member in exactly `evidence.occurrences` records |
| T-13 | FR-80 to FR-82 | CLI output, options and exit codes |
| T-14 | FR-70 to FR-78 | Playground structure, fixture buttons, verdict states, the multi-line column in the attribute table |

T-12 is the test that ties the contract back to the data: a locator that points nowhere fails it even when the contract is valid. It needs a small JSONPath-profile evaluator that lives under `test/` only.

As with the validator, a held-out acceptance suite derived from the reference prototype is pinned before the build and is not shown to the building agents as something to edit.

## 12. Decisions for the architect

Each row is the default this draft takes. Accepting the six open rows ratifies the draft for build.

| # | Decision | This draft | The alternative and its cost |
| --- | --- | --- | --- |
| G1 | Where it lives | **Closed 2026-12-02:** a new repository, `Skreen5hot/cism2nsc`, built with IntegratedAgent | Altering SchemaAlignment: mixes judgment rules into a transcription step and risks its 72 tests |
| G2 | Nested objects | Flattened into the one entity (`fields.assignee.accountId`) | A child entity per object: needs a key for each, which a CISM cannot supply |
| G3 | Lists of objects | One attribute of kind `object`, carried whole | Flattening to parallel lists loses which `id` goes with which `name`. A child entity has no link back to its parent record |
| G4 | Mandatory fields | `min` is always 0 | `min: 1` when always present: a later record without the field would be rejected on the strength of a sample |
| G5 | Fields with no values | Left out and listed | Carrying them as untyped strings: hundreds of empty Jira custom fields in every contract |
| G6 | Sampling | Off by default in `fromSource`, so the evidence describes the whole file | BIBSS's default sample: faster on large CSV files and JSON arrays, but every count in the contract then describes 2,000 records, not the file |
| G7 | Identity | `provisional` by default; a key only when the caller names it | Guessing from names such as `id` or `key`: a semantic judgment, and wrong keys merge records |

**Known limits, stated so nobody discovers them later**

- **Duplicate CSV headers.** BIBSS v1.6 renames a second column `a` to `a_1` and reports nothing. The contract's locator then says `a_1`, which is not in the file. A CISM gives no sign of the rename, so NSC-GEN cannot detect it. Request 2 of §14 asks BIBS for a diagnostic.
- **Provisional identity needs a component.** The NSC schema requires at least one component for every strategy, and NSC-R09 forbids one of kind `object`. A record made only of lists of objects is refused (`E09`). A schema draft 4 could drop the component for `provisional`.
- **Multi-line cells.** A cell holding several line-separated values stays one string attribute, reported by `N08`. Proposing a `split`, with its separator and cardinality, is the proposals layer's job (§13).
- **Excel workbooks.** BIBSS reads CSV and JSON. A workbook is saved as one CSV per sheet first.

## 13. Out of scope and later work

None of these is needed to hand a generated contract to the Semantic Data Dictionary service.

| Later work | What it adds | Depends on |
| --- | --- | --- |
| Proposals layer | Suggested refinements a person accepts or rejects: a key, a date kind, a `split`. SchemaAlignment's promotion rules are a source for these | This service built; the SDD's needs known |
| Declared-schema overlay | Jira field names and declared types joined on the field key, raising discovery status from `observed` to `declared` | The Jira fields call sample |
| Several entities | Users, components and other nested things as their own entities with references | Keys for those entities (G2, G3) |
| Several artifacts | One contract over more than one file or sheet | A real case that needs it |
| Empirical check | Running a contract against its data (the validator's deferred Level 3). T-12 is a first, test-only form of it | The RML step |

**The proposals layer and multi-line cells.** `N08` and the `multiline` extension say only where to look. To propose a `split`, the proposals layer needs the raw input, not just the CISM, and must measure per column:

| Measure | Why it is needed |
| --- | --- |
| Which line break the values use (LF, CRLF, CR) | `split` takes a literal `separator`. Excel's in-cell break is LF even in a CRLF file |
| Lines per value: least, most, distribution | `cardinality.max`, and whether a value can be empty |
| Values with one line in the same column | A list column has single-item cells too, so `multilineCount` alone understates it |
| Line length, ending punctuation, repetition of lines across records, a common shape | Tells a list of items (short, repeated lines such as `APP4 - Inventory System`) from free text (long lines ending in full stops) |

These are readings of string content. They stay out of BIBSS (its §2.4) and out of NSC-GEN (P1).

## 14. Requests to BIBS

Two changes in BIBSS would close known gaps. Neither blocks the build.

| # | Request | Closes |
| --- | --- | --- |
| 1 | Emit `inputSource` from the `cism` adapter, as v1.6 does for `sampling` | FR-3's refusal of a serialized CISM. `generate` could then take a CISM read from a file |
| 2 | Report a diagnostic when a CSV header is renamed because it duplicates an earlier one (`a,a,b` gives `a`, `a_1`, `b` with no diagnostic in v1.6) | The duplicate-header limit of §12. NSC-GEN would refuse, or notice, a renamed column instead of writing a locator that is not in the file |
