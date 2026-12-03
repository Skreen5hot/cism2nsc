# Brief: write the acceptance test for NSC-GEN

You are writing `test/acceptance.test.mjs`, the acceptance test for NSC-GEN, a small deterministic JavaScript library that turns a BIBSS structural model (a CISM) into an NSC contract. The library does not exist yet. An IntegratedAgent build loop will write it one module at a time. Your test is pinned: the building agents read it but may not change it, so it decides whether the service as a whole is accepted. Write it so that a correct implementation passes and a wrong one fails, and so that it asks for nothing the specification does not.

## Work from the specification alone

Other people have already written one pinned test per module. Your test exists to check the service independently of them, so do not read them:

- Do not open `test/<module>.test.mjs` (the nine files `ids`, `context`, `record-set`, `mapping`, `identity`, `assemble`, `nsc-gen`, `cli`, `playground`).
- Do not open `docs/PINNED-TESTS-BRIEF.md`, the `pinned-tests` branch, or the commits that added those files.

Everything you need is in the specification and the assets below. Your test will also be run against an implementation you have not seen, so encode the specification, not one implementation of it.

## Assets

Repository `Skreen5hot/cism2nsc`, branch `main`, at the baseline commit you were given with this brief (the commit that added this file). Work from that commit, not a later one.

| Path | What it is | Use |
| --- | --- | --- |
| `docs/NSC-GEN-V0.3.3-SPEC.md` | The specification. Requirements `FR-n`, test groups `T-n` | Read all of it. §4 is the interface you test, §12.2 the groups you write, §16 and §17 the worked examples |
| `docs/IMPLEMENTATION-PLAN.md` | The module plan for the build | Background only. Your test does not depend on modules |
| `test/fixtures/teams.csv`, `test/fixtures/jira-search.json` | The two worked-example inputs (§16, §17) | T-1, T-2, T-9, T-12 |
| `test/fixtures/teams.contract.json`, `test/fixtures/jira-search.contract.json` | The expected contracts, fixed files | Compare with `canonicalize`. Never regenerate or write them |
| `test/run.mjs`, `test/_assert.mjs` | The runner and the one assertion helper, `assert(condition, message)` | The runner prints failures and `N passed, M failed` |
| `test/jsonpath-eval.mjs` | Test-only evaluator of the NSC JSONPath profile: `parsePath`, `evaluate(expr, root)`, `isPresent(locator, record)` | T-12 |
| `vendor/bibss/src/bibss.mjs` | BIBSS v1.7: `BIBSS.infer(input, config)` and `BIBSS.project(cism, adapterName)` | Make real CISMs. `project(cism, "cism")` gives the adapter form for T-9 |
| `vendor/nsc-validator/src/nsc-validator.mjs` | The NSC validator: `NSCValidator.validate(text)`, `NSCValidator.hash(contract)` | Check that contracts are valid and ready, and check digests |
| `vendor/nsc-validator/src/jcs.mjs` | `canonicalize(value)` | Compare contracts and results |
| `vendor/nsc-validator/vendor/sha256.mjs` | `sha256Hex(bytes)` | Build contexts for `generate` |
| `vendor/PROVENANCE.md` | The commit and SHA-256 of every vendored file | Check your checkout is unaltered |

References outside the repository, for the behaviour of the two vendored dependencies:

| Document | Where | Use |
| --- | --- | --- |
| BIBSS v1.7 specification | `Skreen5hot/BIBS`, commit `1e5bdc6`, `BIBSS-V1.7-SPEC.md` | CISM shape, `sampling`, `csv` member, `multilineCount`, `InferConfig` (`sampleSize`, `delimiter`), the `cism` adapter |
| NSC validator specification v0.3.2 | `Skreen5hot/nsc`, commit `44494fb`, `docs/NSC-VAL-V0.3.2-SPEC.md` | The report shape, readiness, and the diagnostics named in the groups (`NSC-A05`, `NSC-R20`) |

**Do not use the prototype.** A prototype of NSC-GEN exists: the mapping rules were tried on 14 cases before the v0.1 draft, and the same code was later used to check the worked examples. It predates the v0.3 requirements. Run against v0.3.3, it still produces §17 exactly and §16 apart from the v1.7 dialect, but it accepts an impossible `generatedAt` and an upper-case digest (FR-2), checks the CISM before the context (FR-9), lists a bad name with no values in both `N06` and `N02` (FR-30), keeps repeated CSV headers (FR-35), accepts a key that names two attributes (FR-41), uses an old sampling shape (FR-53), does not escape node ids (FR-57), does not sort notices (FR-63), and throws on an unpaired surrogate (FR-8). §12.3 says so, and it is deliberately not given to you. It is not in this repository, `Skreen5hot/nsc` or `Skreen5hot/BIBS`; do not look for it or reconstruct it. The specification, and the worked examples in §16 and §17, are the only source of expected values.

## What to write

One file, `test/acceptance.test.mjs`, covering groups T-1 to T-12 of §12.2, each one in full. Test only through the `NSCGen` object that `src/nsc-gen.mjs` exports (§4): `generate`, `fromSource`, `serialize` and `build`. Do not import any other file under `src/`, and do not test `cli/` or `playground/`: T-13 and T-14 are covered elsewhere.

## Rules

1. **Skip until the library exists.** The runner imports every `*.test.mjs` at every step of the build, long before `src/nsc-gen.mjs` exists. Guard the whole test:

   ```js
   // Pinned acceptance test for NSC-GEN v0.3.3: T-1 to T-12 through NSCGen only.
   import { assert } from './_assert.mjs';
   import { existsSync } from 'node:fs';
   import { fileURLToPath } from 'node:url';

   const SRC = new URL('../src/nsc-gen.mjs', import.meta.url);
   if (existsSync(fileURLToPath(SRC))) {
     const { NSCGen } = await import(SRC.href);
     // ...
   }
   ```

2. **Use `assert(condition, message)` and nothing else.** Do not add a test framework or any package.

3. **Cite the group and the requirement in every message.** Begin each message with the group, then the requirement it checks: `'T-3 FR-16: ...'`. Every group T-1 to T-12, and every FR id that §12.2 lists for it, must appear in at least one assertion that checks it.

4. **Assert what the specification states.** Where it gives a value exactly (a contract, an id, a locator, a count, a code, a notice's items and their order), assert it exactly. Assert `code` and `items`, never `message` text (FR-63, §12.1). Do not assert the order of keys in an object; compare canonical forms.

5. **Make inputs with the vendored BIBSS.** For `generate`, build the CISM with `BIBSS.infer(text, { sampleSize: Number.MAX_SAFE_INTEGER })` (with `format: "csv"` for CSV text) and a context whose `sha256` is `sha256Hex` of the input bytes. Hand-build or edit a CISM only for cases BIBSS cannot produce, such as version `1.6`, a missing `csv` member, or a root count that disagrees with `sampling`. Never depend on `cism.generatedAt`: BIBSS reads the clock there.

6. **The worked examples are the expected outputs.** `fromSource` on each fixture's bytes, with the fixture's file name and `generatedAt: "2026-12-02T00:00:00Z"`, must give the fixture contract exactly, with the notices §16 and §17 list.

7. **T-11 is seeded.** Write a small PRNG with its seed in the file. Generate 500 JSON and CSV inputs, each in a named class with its expected outcome stated in the test: ready, or the one refusal code of its class (`E03`, `E05`, `E06`, `E09`). Cover every row of the §6 table, placing those members first in the record as §12.2 requires. Any other outcome, and any `E99`, is a failure. Put the class name and case number in the message.

8. **Hostile inputs never throw (FR-8).** Call `generate` and `fromSource` inside `try`. A thrown exception is a failed assertion, never a crash of the test file.

9. **Be deterministic and self-contained.** No network, no clock, no randomness without a fixed seed, nothing outside the repository. Write nothing to disk. Use ES modules on Node.js 20 and 22.

10. **When the specification is unclear or seems wrong, stop and report it.** Do not guess and do not encode an interpretation. Quote the requirement, give the input, and say what you would have asserted. The previous test writer found one such sentence (in FR-30, since corrected); there may be others.

## What each group must reach

§12.2 states each group. Read each row as a list of cases, and write every case it names. In particular:

- **T-1, T-2:** the whole contract (canonical comparison), `ok`, the report valid and ready with only `NSC-A05`, `contractSha256` equal to `NSCValidator.hash` of the contract, `serialize` equal to `canonicalize`, and the notices with their items in order.
- **T-3:** every row of the §5 table, the tie rule and `N03`, `recordSet` accepted and refused (with JSON and with CSV), a scalar root, a root array with a null element, a root count that disagrees with `sampling` (`E01`), and a deep `recordSet` whose off-path members at every level are in `N01` and `omitted`.
- **T-4:** one case per row of the §6 table, every multi-line case named, every delimiter case named (detected, fallback with `N09`, configured, `E08` for `""`), the CSV CISM without `csv` (`E01`), and both duplicate-header cases.
- **T-5:** every name in the list, each with the id and locator the specification gives (FR-15, FR-22, FR-57), and the one-reason rule of FR-30.
- **T-6:** each case, including every cause of `E07` in FR-41 and the FR-43 decision entry.
- **T-7:** the counts under a nullable parent, for arrays, for mixed types, and no `NSC-R20`.
- **T-8:** both sampling shapes exactly as written, and `N07`.
- **T-9:** identical bytes across runs, deep-frozen inputs unchanged, metadata that makes no difference, and the adapter form.
- **T-10:** each error code, every date-time boundary listed, the surrogate in a context string, the order of FR-9 for inputs that fail two checks, and the hostile inputs.
- **T-11, T-12:** as above.

## Check your test before handing it over

Work in this order.

1. **Write the test first.** Write all of `test/acceptance.test.mjs` from the specification before you write any implementation. Commit that first version on your branch, so the order can be seen.
2. **Then build a private reference implementation.** Write `src/nsc-gen.mjs` (and whatever it needs) outside the repository, copy it into `src/`, and run `node test/run.mjs`.
3. **When the two disagree, go back to the specification.** A failing assertion does not mean the test is wrong. Find the requirement that decides the case. If the implementation is wrong, fix the implementation. Change the test only when the specification shows the test is wrong, and record each such change: the assertion, the requirement quoted, and why the first version misread it. Never change a test to match what an implementation does. If the specification does not decide the case, stop and report it (rule 10).
4. **Break it on purpose.** Once every assertion passes, change the implementation one rule at a time, for example: the FR-9 order, a date-time boundary of FR-2, the escape of FR-57, the tie rule of FR-12, the sampling counts of FR-53, the order of FR-30, the provisional component of FR-40. At least one assertion must fail for each change.
5. **Remove the implementation before you commit.** Only the test is delivered.

Also run `node test/run.mjs` with no `src/` present. Your file must add nothing, and the run must exit 0.

## What happens after you deliver

Your test will be run against a second private implementation, written by someone else from the same specification, which you have not seen. Every disagreement between the two is investigated against the specification. Neither implementation and neither test suite is authoritative: whichever one the specification shows is wrong is corrected, and where the specification does not decide, the specification is corrected first. Your branch is not merged until that cross-check is complete and every ambiguity it finds is resolved.

## Delivering

- Commit only `test/acceptance.test.mjs`, on a new branch named `acceptance-test` made from the baseline commit you were given, and push it. Keep the first version (written before any implementation) as its own commit. Do not change anything else, do not commit to `main`, and do not merge.
- Report:
  - the branch, the commit of the first version, and the final commit;
  - every change to the test after the first version, with the requirement that justifies it;
  - the number of assertions per group, T-1 to T-12;
  - the FR ids each group cites;
  - the T-11 classes, how many cases each, and the seed;
  - the deliberate breaks you tried, and which assertion caught each;
  - every place where the specification was unclear, with the requirement quoted.
