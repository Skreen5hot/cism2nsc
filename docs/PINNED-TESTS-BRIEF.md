# Brief: write the pinned module tests for NSC-GEN

You are writing the pinned tests for NSC-GEN, a small deterministic JavaScript library that turns a BIBSS structural model (a CISM) into an NSC contract. The code does not exist yet. An IntegratedAgent build loop will write it, one module at a time, against your tests. A module with a pinned test is built source-only: the building agent may not edit the test, so your test **is** that module's contract. Write each test so that a correct implementation passes and a wrong one fails, and so that it asks for nothing the specification does not.

## Where everything is

Repository `Skreen5hot/cism2nsc`, branch `main`, commit `045c863` or later.

| Path | What it is |
| --- | --- |
| `docs/NSC-GEN-V0.3.3-SPEC.md` | The specification. Read all of it. Requirements are `FR-n`, test groups `T-n` |
| `docs/IMPLEMENTATION-PLAN.md` | The nine modules, their files, dependencies, and the ids each one covers |
| `vendor/bibss/src/bibss.mjs` | BIBSS v1.7. Use `BIBSS.infer(input, config)` to make real CISMs for your inputs |
| `vendor/nsc-validator/src/nsc-validator.mjs` | The NSC validator: `NSCValidator.validate(text)`, `NSCValidator.hash(contract)` |
| `vendor/nsc-validator/src/jcs.mjs` | `canonicalize(value)` |
| `test/run.mjs`, `test/_assert.mjs` | The runner and the one assertion helper (below) |
| `test/jsonpath-eval.mjs` | Test-only evaluator of the NSC JSONPath profile: `parsePath`, `evaluate(expr, root)`, `isPresent(locator, record)` (T-12) |
| `test/fixtures/` | `teams.csv`, `jira-search.json` and their expected contracts. These are spec §16 and §17 |

Spec §11 is the most important section for you: it gives every module's exports with argument and return types, and the shapes passed between modules (`Ctx`, `RecordSet`, `Mapped`, `GenError`, `Notice`).

## What to write

Nine files, one per module, named exactly `test/<module id>.test.mjs`:

| File | Module | Source it imports | Its ids (from the plan) |
| --- | --- | --- | --- |
| `test/ids.test.mjs` | ids | `src/ids.mjs` | FR-15, FR-22, FR-57 |
| `test/context.test.mjs` | context | `src/context.mjs` | FR-2, FR-3, FR-4, FR-34 (the `csv` check only) |
| `test/record-set.test.mjs` | record-set | `src/record-set.mjs` | FR-10 to FR-18, each one |
| `test/mapping.test.mjs` | mapping | `src/mapping.mjs` | FR-20 to FR-32, FR-35, FR-50, FR-51, each one |
| `test/identity.test.mjs` | identity | `src/identity.mjs` | FR-40, FR-41, FR-42, FR-43 |
| `test/assemble.test.mjs` | assemble | `src/assemble.mjs` | FR-33, FR-34, FR-52, FR-53, FR-54, FR-56, FR-57 |
| `test/nsc-gen.test.mjs` | nsc-gen | `src/nsc-gen.mjs` | FR-1, FR-5 to FR-9, FR-54, FR-55, FR-60 to FR-63 |
| `test/cli.test.mjs` | cli | runs `cli/nsc-gen.mjs` | FR-80, FR-81, FR-82 (this is T-13) |
| `test/playground.test.mjs` | playground | `playground/view-model.mjs`, reads `index.html` | FR-70 to FR-79 (this is T-14) |

**Do not write `test/acceptance.test.mjs`.** It is written separately, by someone who has not seen your tests, so that the two check each other.

## Rules

1. **Skip until the source exists.** The runner imports every `*.test.mjs` at every step of the build, before most modules exist. Guard the whole test, as the validator's tests do:

   ```js
   // Pinned test for module `ids` (src/ids.mjs). Covers: FR-15, FR-22, FR-57.
   import { assert } from './_assert.mjs';
   import { existsSync } from 'node:fs';
   import { fileURLToPath } from 'node:url';

   const SRC = new URL('../src/ids.mjs', import.meta.url);
   if (existsSync(fileURLToPath(SRC))) {
     const { encodeId, propertyStep, isProfileName, isWellFormed, writeNodeId } = await import(SRC.href);
     assert(encodeId('#/Team ID') === '#/Team%20ID', 'FR-22: a space is encoded as %20');
     // ...
   }
   ```

2. **The assertion helper is `assert(condition, message)` and nothing else.** The runner prints the failures and `N passed, M failed`. Do not add a test framework or any package.

3. **Cite ids in every message.** Begin each assertion message with the id it checks: `'FR-16: ...'`. The build loop checks that a module's tests mention each id the module covers, and reports a green run that misses one. Every id in your file's row above must appear in at least one assertion, and each must be checked, not just named.

4. **Test only what the spec states, through the exports §11 names.** Use the exact export names and signatures. Do not test private helpers, the order of keys in an object (canonical form makes it irrelevant), or message text: assert `code` and `items`, never `message` (FR-63). Where the spec gives a value exactly (an id, a locator, a count, a code, a notice's items and their order), assert it exactly.

5. **Make inputs with the vendored BIBSS.** Build a CISM with `BIBSS.infer(text, { sampleSize: Number.MAX_SAFE_INTEGER })`, adding `format: "csv"` for CSV text, and pass its `cism` to the module. Real CISMs keep the tests honest about what BIBSS produces. Hand-built CISM objects are fine for cases BIBSS cannot produce, such as a wrong `version`, a missing `csv` member or a root count that disagrees with `sampling`. Never depend on `cism.generatedAt`: BIBSS reads the clock there.

6. **Leaf modules get leaf inputs.** A module's test may call the vendored code and `test/jsonpath-eval.mjs`. It may import a dependency module only where §11's signature takes that module's output, and only behind the same `existsSync` guard. Prefer building the input yourself.

7. **Be deterministic and self-contained.** No network, no clock, no randomness without a fixed seed, nothing outside the repository. Never write to `test/fixtures/`. The CLI test may write temporary files under `os.tmpdir()` and must remove them. Use ES modules (`.mjs`), Node.js 20 and 22.

8. **The worked examples are the expected outputs.** `test/fixtures/teams.contract.json` and `jira-search.contract.json` are what `NSCGen.fromSource` must give for the two inputs with `generatedAt: "2026-12-02T00:00:00Z"` and the fixture's file name. Compare with `canonicalize`, not with string equality of the files.

9. **When the spec is unclear or seems wrong, stop and report it.** Do not guess and do not encode an interpretation. Quote the requirement, give the input, and say what you would have asserted. The spec has been through two reviews, and each found real gaps.

## What each test must reach

The groups in spec §12.2 say what must be proved. Spread them over the modules like this, and add the edge cases each requirement implies.

- **ids:** the T-5 names (space, no-break space, U+FEFF, quote, backslash, slash, tilde, non-ASCII letter, control character, unpaired surrogate); `encodeId` changes only `%` and `\s` whitespace; `writeNodeId` writes `%` as `%25` and an unpaired surrogate as `%uD800`.
- **context:** every cause of `E02` in FR-2, including each field of the date-time rule at its boundaries (`2026-02-29` refused, `2024-02-29`, second `60` and offset `+23:59` accepted, lower-case `t` refused), an upper-case digest, and an unpaired surrogate in any string member; each cause of `E01` in FR-3 and the `csv` check of FR-34; the defaults of §4.
- **record-set:** every row of the §5 table; the tie rule and `N03`; `recordSet` accepted, refused, and refused with CSV; a scalar root; a root array with a null element; the FR-18 count check; a deep `recordSet` whose off-path members at every level are in the envelope (`#/payload/next`); `E04` for an unwritable name on the path.
- **mapping:** one case per row of the §6 table; attribute ids, names, locators, absence and evidence exactly as §16 and §17 show; the one-reason rule of FR-30 and its order (N10, then N06, then N02) with descendants not listed; multi-line counts (FR-32), including a break only at the edge of a CSV cell, which is not counted; duplicate headers (`a,a,b` leaves out `#/a` and `#/a_1`); `E05` and `E06`.
- **identity:** the first non-object attribute as the provisional component; `E09`; a valid key and every cause of `E07`, including a key that names two attributes; FR-42's cardinality and absence changes; the FR-43 decision entry; the input not modified.
- **assemble:** every fixed member of §6 and nothing else (FR-33); the dialect, `delimiterSource` and `N09` of FR-34; the extension of FR-52 with each id once; both sampling shapes of FR-53, including 2,001 parents with two children each sampled with record set `#/children/[]` (`inputRootValues` 2001, `sampledRootValues` 2000, `sampledRecords` 4000); no `contractSha256`; nothing from `generatedAt`, `config` or `inputHash`.
- **nsc-gen:** T-1 and T-2 against the fixtures; T-9 (identical bytes; frozen inputs unchanged; the in-memory and the `cism`-adapter CISM give the same contract); T-10 (each error code, and the order of FR-9 when an input fails two checks); hostile inputs (null, arrays, accessors that throw, cycles) never throw (FR-8); `fromSource` with `sample: true` and with `delimiter`; the exit check of FR-60 and FR-61; notice order (FR-63); T-12 with `isPresent` on both fixtures.
- **cli:** run `node cli/nsc-gen.mjs` with `child_process.spawnSync`, `process.execPath` and a fixed `--generated-at`; standard output, standard error and every exit code of FR-82; every option of FR-81.
- **playground:** `toViewModel` for a ready result and a refused one; `index.html` contains every id §10 names, the viewport element, and exactly one `<style>` element of at most 60 lines.

## Check your tests before handing them over

There is no implementation to run them against, so build one. Write a private reference implementation of each module outside the repository, and run `node test/run.mjs` with it copied into `src/`, `cli/` and `playground/`. Every test must pass. Then break the implementation on purpose: change one rule at a time, such as the order of FR-30, the escape of FR-57 or a boundary of FR-2. At least one assertion must fail for each change. Remove the implementation before you commit: only the nine test files are delivered.

Also run `node test/run.mjs` with no implementation present. It must report `0 passed, 0 failed` and exit 0, because every test skips.

## Delivering

- Commit only the nine `test/*.test.mjs` files, on a new branch named `pinned-tests`, and push it. Do not change anything else, and do not commit to `main`.
- Report:
  - the branch and commit;
  - the number of assertions per file;
  - the ids each file cites;
  - the deliberate breaks you tried, and which assertion caught each;
  - every place where the spec was unclear, with the requirement quoted.
