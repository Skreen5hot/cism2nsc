# NSC-GEN: implementation plan

Plan for building NSC-GEN from `NSC-GEN-V0.3.3-SPEC.md`. One module per unit, leaf modules first. Each module imports its dependencies by name and does not re-implement them. The vendored BIBSS and NSC validator are used, never copied or rewritten.

Already in the workspace and not to be rebuilt: `vendor/bibss/`, `vendor/nsc-validator/`, `vendor/PROVENANCE.md`, `test/run.mjs`, `test/_assert.mjs`, `test/jsonpath-eval.mjs`, `test/fixtures/`, every `test/<module>.test.mjs`, `test/acceptance.test.mjs`.

Test command: `node test/run.mjs`. Test directory: `test`.

Every module covers §11, where the shapes passed between modules are defined. The modules that build contract members also cover §16 and §17, the two worked examples. Requirement ids are listed one by one, never as ranges.

```modules
[
  { "id": "ids", "files": ["src/ids.mjs"], "depends_on": [],
    "covers": ["§6", "§11", "FR-15", "FR-22", "FR-57"],
    "scope": "Pure string helpers. encodeId (FR-22: % and ECMAScript \\s whitespace as %XX of their UTF-8 bytes, nothing else). isProfileName and propertyStep (FR-15: .name or ['name'] with \\ and ' escaped; null for a control character or an unpaired surrogate). isWellFormed (false when a string holds an unpaired surrogate). writeNodeId (FR-57: % as %25, each unpaired surrogate as %u and four upper-case hex digits). No other logic." },
  { "id": "context", "files": ["src/context.mjs"], "depends_on": ["ids"],
    "covers": ["§4", "§11", "FR-2", "FR-3", "FR-4", "FR-34"],
    "scope": "resolveContext: check the context exactly as FR-2 says, including the date-time rule with its calendar and range checks and well-formed strings, and apply the defaults of §4 except entityName. checkCism: FR-3, the CISM version 1.7 and required members, and for a CSV CISM the csv member of FR-34 (a non-empty delimiter and quoteChar string). sourceFormat: FR-4. Read members as own data properties; never throw." },
  { "id": "record-set", "files": ["src/record-set.mjs"], "depends_on": ["ids"],
    "covers": ["§5", "§11", "FR-10", "FR-11", "FR-12", "FR-13", "FR-14", "FR-15", "FR-16", "FR-17", "FR-18"],
    "scope": "selectRecordSet: choose the record node (FR-10 to FR-13), build the collection locator (FR-14, using propertyStep), collect the off-path members of every object on the path (FR-16), the candidates (FR-12), the sample size (FR-17), and check FR-18. A given recordSet selects the node whose id, written with writeNodeId, equals it exactly (FR-13). Returns raw CISM node ids; writeNodeId is applied where they are written out, not here." },
  { "id": "mapping", "files": ["src/mapping.mjs"], "depends_on": ["ids"],
    "covers": ["§6", "§8", "§11", "§16", "§17", "FR-20", "FR-21", "FR-22", "FR-23", "FR-24", "FR-25", "FR-26", "FR-27", "FR-28", "FR-29", "FR-30", "FR-31", "FR-32", "FR-35", "FR-50", "FR-51"],
    "scope": "mapAttributes: walk the record node depth-first in CISM property order and build one NSC attribute per member by the table of §6, with evidence (FR-50, FR-51). Leave members out with exactly one reason in the order of FR-30: repeated CSV header (FR-35, N10), JSON name (FR-26, N06), no observed values (N02); a member left out takes its descendants with it. Raise E06 before any member is mapped, with no notices, and E05 with the N02, N06 and N10 that left every member out (FR-31): the error shape is { error, notices }. Return the parallel arrays of the Mapped shape, the multiline list (FR-32) and the notices N02, N04, N05, N06, N08, N10." },
  { "id": "identity", "files": ["src/identity.mjs"], "depends_on": [],
    "covers": ["§7", "§11", "§17", "FR-40", "FR-41", "FR-42", "FR-43"],
    "scope": "applyIdentity: with no key, a provisional identity whose one component is the first attribute not of kind object (E09 when there is none). With a key, check FR-41 (exactly one attribute of that name, max 1, not object, present in every sampled record, never null; else E07), make it direct with collisionPolicy error, set its cardinality to 1..1 and its absence actions to error, and build the decision entry of FR-43. Return new attribute objects; never change the input." },
  { "id": "assemble", "files": ["src/assemble.mjs"], "depends_on": ["ids"],
    "covers": ["§6", "§8", "§11", "§16", "§17", "FR-33", "FR-34", "FR-52", "FR-53", "FR-54", "FR-56", "FR-57"],
    "scope": "assembleContract: build the whole contract from the parts: the fixed members of §6, the CSV dialect of FR-34, normalization (FR-29), the extension of FR-52 with sampling (FR-53) and delimiterSource, and provenance without contractSha256 (FR-54). Write node ids in the extension with writeNodeId. Include nothing the specification does not name (FR-33) and nothing from the CISM's generatedAt, config or inputHash (FR-56). Return the contract and the notices it raises (N07, N09)." },
  { "id": "nsc-gen", "files": ["src/nsc-gen.mjs"], "depends_on": ["ids", "context", "record-set", "mapping", "identity", "assemble"],
    "covers": ["§4", "§9", "§11", "§12", "§16", "§17", "FR-1", "FR-5", "FR-6", "FR-7", "FR-8", "FR-9", "FR-54", "FR-55", "FR-60", "FR-61", "FR-62", "FR-63", "T-1", "T-2", "T-3", "T-4", "T-5", "T-6", "T-7", "T-8", "T-9", "T-10", "T-11", "T-12"],
    "scope": "The public entry point NSCGen. generate runs the steps in the order of FR-9 and stops at the first error, adds contractSha256 with the vendored NSCValidator.hash, serializes with the vendored canonicalize, runs the exit check with NSCValidator.validate (FR-60, FR-61), and orders notices by code with items written by writeNodeId (FR-63). fromSource hashes the bytes with the vendored sha256Hex, calls the vendored BIBSS.infer with sampleSize and an optional delimiter (FR-5, FR-6, FR-7). Everything runs inside one guard that turns any exception into E99. Contains no validator, canonicalizer or hash of its own." },
  { "id": "cli", "files": ["cli/nsc-gen.mjs"], "depends_on": ["nsc-gen"],
    "covers": ["§10", "§11", "FR-80", "FR-81", "FR-82", "T-13"],
    "scope": "A thin Node.js command-line wrapper: read a file as bytes, call fromSource with the options of FR-81, print the canonical or pretty contract, write notices and errors to standard error, set the exit code of FR-82. The only file besides the playground that reads the clock." },
  { "id": "playground", "files": ["index.html", "playground/view-model.mjs", "playground/main.mjs"], "depends_on": ["nsc-gen"],
    "covers": ["§10", "§11", "FR-70", "FR-71", "FR-72", "FR-73", "FR-74", "FR-75", "FR-76", "FR-77", "FR-78", "FR-79", "T-14"],
    "scope": "A single plain static page to inspect the generator by eye, with the pure toViewModel function that the tests exercise. main.mjs is the only file that touches the DOM. No framework, no build step, no storage; the two fixture fetches are the only network requests." }
]
```

**Build order.** `ids`, `identity`; then `context`, `record-set`, `mapping`, `assemble`; then `nsc-gen`; then `cli` and `playground`.

**Before the build.** The workspace is seeded first: the vendored files at the commits in the specification, with their digests in `vendor/PROVENANCE.md`; the test runner; the fixtures of §12.1; one pinned test per module; and the acceptance test of §12.3. With a pinned test for every module, each module is built source-only and graded VERIFIED.
