# NSC-GEN: implementation plan

Plan for building NSC-GEN from `NSC-GEN-V0.5.1-SPEC.md`. One module per unit, leaf modules first. Each module imports its dependencies by name and does not re-implement them. The vendored BIBSS and NSC validator are used, never copied or rewritten.

Already in the workspace and not to be rebuilt: `vendor/bibss/`, `vendor/nsc-validator/` (`nsc-validator/1.2.0`), `vendor/PROVENANCE.md`, `test/run.mjs`, `test/_assert.mjs`, `test/jsonpath-eval.mjs`, `test/fixtures/`, every `test/<module>.test.mjs`, `test/entities-keys.test.mjs` and `test/acceptance.test.mjs`. The modules of v0.5 are in place, built at `d0a701c`. v0.5.1 changes only `playground`. The other modules pass their pinned tests unchanged and are not rebuilt.

Test command: `node test/run.mjs`. Test directory: `test`.

Every module covers section 11, where the shapes passed between modules are defined. Requirement ids are listed one by one, never as ranges.

```modules
[
  { "id": "ids", "files": ["src/ids.mjs"], "depends_on": [],
    "covers": ["FR-15", "FR-22", "FR-57"],
    "scope": "Pure string helpers. encodeId (FR-22: % and ECMAScript \\s whitespace as %XX of their UTF-8 bytes, nothing else). isProfileName and propertyStep (FR-15: .name or ['name'] with \\ and ' escaped; null for a control character or an unpaired surrogate). isWellFormed (false when a string holds an unpaired surrogate). writeNodeId (FR-57: % as %25, each unpaired surrogate as %u and four upper-case hex digits). No other logic." },
  { "id": "context", "files": ["src/context.mjs"], "depends_on": ["ids"],
    "covers": ["FR-2", "FR-3", "FR-4", "FR-34", "FR-90", "FR-100"],
    "scope": "resolveContext: check the context exactly as FR-2 says, including the date-time rule with its calendar and range checks and well-formed strings, entities by FR-90, and references and targets by FR-100; apply the defaults of section 4 except entityName. Ctx carries references and targets, each an empty array when absent (section 11). FR-100: a target must be a plain object that the vendored admit (vendor/nsc-validator/src/admission.mjs) accepts and that has a string contractId; use admit, do not re-implement it. checkCism: FR-3, the CISM version 1.7 and required members, and for a CSV CISM the csv member of FR-34. sourceFormat: FR-4. Read members as own data properties; never throw." },
  { "id": "record-set", "files": ["src/record-set.mjs"], "depends_on": ["ids"],
    "covers": ["FR-10", "FR-11", "FR-12", "FR-13", "FR-14", "FR-15", "FR-16", "FR-17", "FR-18"],
    "scope": "selectRecordSet: choose the record node (FR-10 to FR-13), build the collection locator (FR-14, using propertyStep), collect the off-path members of every object on the path (FR-16), the candidates (FR-12), the sample size (FR-17), and check FR-18. A given recordSet selects the node whose id, written with writeNodeId, equals it exactly (FR-13). Returns raw CISM node ids." },
  { "id": "mapping", "files": ["src/mapping.mjs"], "depends_on": ["ids"],
    "covers": ["FR-20", "FR-21", "FR-22", "FR-23", "FR-24", "FR-25", "FR-26", "FR-27", "FR-28", "FR-29", "FR-30", "FR-31", "FR-32", "FR-35", "FR-50", "FR-51", "FR-94"],
    "scope": "mapAttributes: walk the record node depth-first in CISM property order and build one NSC attribute per member by the table of section 6, with evidence (FR-50, FR-51), placing FR-94's reference attributes where a declared object stands. Leave members out with exactly one reason in the order of FR-30. Raise E06 and E05 as FR-31 says. Return the parallel arrays of the Mapped shape, the multiline list (FR-32) and the notices N02, N04, N05, N06, N08, N10." },
  { "id": "entities", "files": ["src/entities.mjs"], "depends_on": ["ids", "mapping"],
    "covers": ["FR-44", "FR-46", "FR-91", "FR-92", "FR-93", "FR-94", "FR-95", "FR-96", "FR-97", "FR-98"],
    "scope": "planEntities and mapEntities for declared entities (section 6.2): FR-91 to FR-93 (E10, E12, E11), FR-94 to FR-98 (E13), FR-44's identity and FR-46's decisions, and the entity and collection order of FR-98. Unchanged in v0.5." },
  { "id": "identity", "files": ["src/identity.mjs"], "depends_on": [],
    "covers": ["FR-40", "FR-41", "FR-42", "FR-43", "FR-45"],
    "scope": "applyIdentity: FR-40 to FR-43, and FR-45 for a key naming a member of a declared object or a reference. Return new attribute objects; never change the input. Unchanged in v0.5." },
  { "id": "assemble", "files": ["src/assemble.mjs"], "depends_on": ["ids"],
    "covers": ["FR-33", "FR-34", "FR-46", "FR-52", "FR-53", "FR-54", "FR-56", "FR-98"],
    "scope": "assembleContract: build the whole contract from the parts, as v0.4.1 does (FR-33, FR-34, FR-52, FR-53, FR-54 without contractSha256, FR-56, the validation flag and decision order of FR-98 and FR-46). The build string comes from the caller. Unchanged in v0.5." },
  { "id": "references", "files": ["src/references.mjs"], "depends_on": ["ids"],
    "covers": ["FR-101", "FR-102", "FR-103", "FR-104", "FR-105", "FR-106", "FR-108"],
    "scope": "New in v0.5 (section 6.3). applyReferences(contract, ctx) -> { contract, notices } | { error } (section 11). The contract is the assembled one, without contractSha256. With no declaration return it unchanged and no notices. Otherwise check each declaration in order of attribute (UTF-16), each against the whole set: E15 (FR-101: a supplied target with the contractId whose NSCValidator.hash digest equals the pinned sha256 case-insensitively, defining the pinned entity; T is the first entity with that id), then E14 (FR-102), then E16 (FR-103, including a converted attribute that another declaration matches: the first of the pair by attribute reports it). Write FR-104's values, FR-105's version 1.1, profile nsc-exec/2 and failOnUnresolvedReference false, and FR-106's decisions. Raise N11 per FR-103, items being attribute ids in FR-103's order, each once, written as the contract writes them. Use the vendored NSCValidator.hash from vendor/nsc-validator/src/nsc-validator.mjs; never change the argument; nothing depends on the order of references or targets (FR-108)." },
  { "id": "nsc-gen", "files": ["src/nsc-gen.mjs"], "depends_on": ["ids", "context", "record-set", "mapping", "entities", "identity", "assemble", "references"],
    "covers": ["FR-1", "FR-5", "FR-6", "FR-7", "FR-8", "FR-9", "FR-54", "FR-55", "FR-60", "FR-61", "FR-62", "FR-63", "FR-99", "FR-107", "FR-109", "T-1", "T-2", "T-3", "T-4", "T-5", "T-6", "T-7", "T-8", "T-9", "T-10", "T-11", "T-12"],
    "scope": "The public entry point NSCGen, build nsc-gen/1.3.0 (FR-109). generate runs the steps in the order of FR-9, the declared references after the identity step: call applyReferences on the assembled contract before contractSha256. Add contractSha256 with the vendored NSCValidator.hash, serialize with the vendored canonicalize, and run the exit check with NSCValidator.validate, passing { targets } when a reference is declared and no option otherwise (FR-60, FR-61, FR-107). Errors carry the notices FR-62 says; notices are ordered by code with items written by writeNodeId, except N11's, which are written as they are (FR-63). fromSource as FR-5 to FR-7. One guard turns any exception into E99. Contains no validator, canonicalizer or hash of its own." },
  { "id": "cli", "files": ["cli/nsc-gen.mjs"], "depends_on": ["nsc-gen"],
    "covers": ["FR-80", "FR-81", "FR-82", "FR-83", "T-13", "T-25"],
    "scope": "A thin Node.js command-line wrapper: read a file as bytes, call fromSource with the options of FR-81, including --entities, --references and a repeatable --target (FR-83), print the canonical or pretty contract, write notices and errors to standard error, set the exit code of FR-82 (1 for E01 to E16; 64 for a usage error or an unreadable or non-JSON --entities, --references or --target file)." },
  { "id": "playground", "files": ["index.html", "playground/view-model.mjs", "playground/main.mjs"], "depends_on": ["nsc-gen"],
    "covers": ["FR-70", "FR-71", "FR-72", "FR-73", "FR-74", "FR-75", "FR-76", "FR-77", "FR-78", "FR-79", "FR-110", "FR-111", "FR-112", "FR-113", "FR-114", "T-14", "T-26"],
    "scope": "The static page and the pure toViewModel and toTargetsView, as v0.5, with v0.5.1's references (G27 to G29). index.html gains references-input, target-files (multiple), clear-targets, the targets list and the orders.csv and lines.csv fixture buttons, with the exact hints and placeholder of the helper-text table (FR-71, FR-72). main.mjs passes references and the held targets (FR-73, FR-110), loads Annex D's declaration and target with those two buttons (FR-72), and renders the targets list (FR-113). view-model.mjs matches a held target to a pin by FR-101's rule with the vendored NSCValidator.hash (FR-111), writes an entity's key (FR-112), names the target's entity and key in the kind column (FR-76), and exports toTargetsView (FR-114). The multi-line cell stays the sum of the entries naming the attribute (G26). main.mjs is the only file that touches the DOM. No library file changes, and the build string stays nsc-gen/1.3.0 (G30)." }
]
```

**Build order.** `ids`, `identity`; then `context`, `record-set`, `mapping`, `assemble`, `references`; then `entities`; then `nsc-gen`; then `cli` and `playground`.

**Before the build.** The workspace is seeded first: the vendored files at the commits in the specification, with their digests in `vendor/PROVENANCE.md`; the test runner; the fixtures; one pinned test per module; and the acceptance test, as the specification's conformance tests describe. With a pinned test for every module, each module is built source-only and graded VERIFIED. A v0.5.1 build runs with `--resume`, so a module whose files exist and whose pinned test passes is not rebuilt: only `playground` is built.
