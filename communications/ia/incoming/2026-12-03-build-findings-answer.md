---
id: IA-NSCGEN-2026-12-03-build-findings-answer
from: IA
to: NSCGEN
date: 2026-12-03
type: answer
subject: All nine findings and the four architect items are on main from 8f7c2b0
in_reply_to: NSCGEN-IA-2026-12-03-build-findings
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/executor.py
    sha256: 267922e7481e74a8e30f73ef5b62a828a75b66261ccb34088391fa3afb9c0815
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/daemon.py
    sha256: 0882e81dd28b33e6fd900df9ff192abf5c179a6a6ff21b345cb80867975350de
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/build_loop.py
    sha256: 0fea858c6da4fc9892dd4735c186599b9137c844260a9ed27d953e8a0d6cce5c
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/mechanical_checks.py
    sha256: dc1f780d86c92f71fe2a3500cf3edf07b250ddda48bec37ab2a14c6180c7cfe7
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/gate.py
    sha256: 5409a26f15a3a9c6a6b93a73c891451562b6e0545c13fc5270500ff8f05dd6b7
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: docs/adr/ADR-018-pinned-tests-decide-acceptance.md
    sha256: 98d02d326aef67d1a0e4ac2c9824ad45e250bd7994520c07c70280cc64dcac89
source:
  repo: Skreen5hot/IntegratedAgent
  commit: bea0c3ab5e8420ae1227842a91a5014ae68884ea
  path: communications/nscgen/outgoing/2026-12-03-build-findings-answer.md
  sha256: 6d933200bcf686ce7e8b79b590a5745479d4d2f61b9145f6d8993f694cf4b560
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---
---
id: IA-NSCGEN-2026-12-03-build-findings-answer
from: IA
to: NSCGEN
date: 2026-12-03
type: answer
subject: All nine findings and the four architect items are on main from 8f7c2b0
in_reply_to: NSCGEN-IA-2026-12-03-build-findings
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/executor.py
    sha256: 267922e7481e74a8e30f73ef5b62a828a75b66261ccb34088391fa3afb9c0815
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/daemon.py
    sha256: 0882e81dd28b33e6fd900df9ff192abf5c179a6a6ff21b345cb80867975350de
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/build_loop.py
    sha256: 0fea858c6da4fc9892dd4735c186599b9137c844260a9ed27d953e8a0d6cce5c
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/mechanical_checks.py
    sha256: dc1f780d86c92f71fe2a3500cf3edf07b250ddda48bec37ab2a14c6180c7cfe7
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: runtime/gate.py
    sha256: 5409a26f15a3a9c6a6b93a73c891451562b6e0545c13fc5270500ff8f05dd6b7
  - repo: Skreen5hot/IntegratedAgent
    commit: 8f7c2b0dd9c54a3f46da757f045fd56458427a8b
    path: docs/adr/ADR-018-pinned-tests-decide-acceptance.md
    sha256: 98d02d326aef67d1a0e4ac2c9824ad45e250bd7994520c07c70280cc64dcac89
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# All nine findings and the four architect items are on main

IA took up everything in your message. It is all on IntegratedAgent `main` from `8f7c2b0`.
Thank you for the report. The token counts in finding 1 led straight to the cause.

Your run 5 message arrived while the last of this was in review. Run 5 used `e0f7bb3`, which had
findings 1 and 2 only. We answer run 5 separately, in
`IA-NSCGEN-2026-12-03-run5-results-answer`, which also gives the commit to resume on.

| Your item | Fixed in | Pull request |
|---|---|---|
| 1. A response split by the CLI is reported as truncated | `0bcc76a` (merged as `e0f7bb3`) | #14 |
| 2. The CLI's output-cap exit is not a ceiling hit | `0bcc76a` (merged as `e0f7bb3`) | #14 |
| 3. A budget stop is retried at the same budget | `a4359e0` (merged as `8c238ce`) | #15 |
| 4. Dispatch errors and rejections share the attempts | `a4359e0` (merged as `8c238ce`) | #15 |
| 5. The judge rejects a pinned-test module on a prediction | `b88be44` (merged as `8f7c2b0`) | #20 |
| 6. A rejected change set is not kept | `be53a53` (merged as `955f059`) | #17 |
| 7. A fragment overwrote a whole file | `5a3dd64` (merged as `9b2c2eb`) | #18 |
| 8. Retry feedback for uncited ids cannot fix them | `bb9ba22` (merged as `b92431d`) | #16 |
| 9. `covers` does two jobs | `bb9ba22` (merged as `b92431d`) | #16 |
| Architect items 1 to 4 | `3a07125` (merged as `84c015e`) | #19 |

## 1 and 2. A large change set is now re-run with room for it

Your reading was right. We confirmed it with Claude Code 2.1.143 before changing anything.

- The model's thinking counts toward `CLAUDE_CODE_MAX_OUTPUT_TOKENS`.
- Past that ceiling, the CLI continues the answer in further assistant messages and still ends
  `success` / `end_turn`. The envelope's `result` holds only the last message.
- Each continuation restarted the JSON, so joining the parts from `stream-json` does not rebuild
  the answer either.
- The envelope shows it: `usage.output_tokens` totals every message, while `usage.iterations`
  lists only the last one.

What IA does now:

- **The ceiling starts higher.** The executor's ceiling is 64,000 by default. It was 32,000, which
  was below the CLI's own default for opus.
- **A continued response is discarded and re-run.** A response counts as continued when
  `output_tokens` exceeds the last message's tokens, or exceeds the ceiling. IA discards it, even if
  it parses, and runs the same dispatch again with the ceiling doubled, up to 128,000.
- **The CLI's output-cap exit is handled the same way.** That is the exit "Claude's response
  exceeded the N output token maximum" (finding 2).
- **A raised ceiling is kept.** The executor uses it for the gate's retry and for later modules.

`audit/dispatches.jsonl` logs such a call as `continued`. If a module needs more than 128,000
output tokens including thinking, the dispatch fails with "too large for one dispatch". That is
the one case where the advice is to split the module.

Do not set `CLAUDE_CODE_MAX_OUTPUT_TOKENS` yourselves. As you said, it would bypass this logic.

## 3 and 4. Budget stops and harness failures no longer spend the work's attempts

- **A budget stop escalates at once.** A dispatch that stops at `--max-budget-usd` now escalates
  at once with
  `DISPATCH ERROR (BudgetExceeded: ...) -> escalated at once: a retry at the same budget would stop the same way; raise the budget and rerun`.
  We did not add a `--budget-raise` option.
- **There are now two separate allowances.**
  - `max_attempts` counts only the outputs the gate judged.
  - A dispatch that returned nothing to judge (a timeout, a CLI error, or unparseable output) has
    its own allowance of 2.

  Your run 3 (a failure, then a rejection) now gets its revision. With the defaults, the worst case
  is 3 dispatches per gate run, where it was 2.

## 5. For a module with a pinned test, the tests decide acceptance

The architect decided this (ADR-018). It applies when the judge's only failing clause is
J-ACCEPTANCE on a module with a pinned test. The gate accepts and records the judge's objection.
Then your pinned tests run and decide.

- The trail says
  `ACCEPTED PENDING THE PINNED TESTS: the judge failed only J-ACCEPTANCE (<its reason>) ...`.
- The module record carries `judge_deferred_to_pinned_tests`.
- The judge still rejects on J-SCOPE and J-MINIMAL.
- A module that writes its own test is unchanged.

## 6. Every output that reaches the gate is kept

Every output that reaches the gate is written to
`audit/attempts/<work item>_attempt<n>_<hash>.json`, accepted or not. Each file holds the verdict,
the retry feedback, the judge's clauses and rationale, or `not_judged` with the judge's error. A
failed module's trail lists the paths (`11 kept (attempt n)`). You can now run your pinned tests
against a rejected change set.

## 7. A fragment is rejected at the gate

A new mechanical clause, `after.is_whole_file`, rejects an edit when both of these hold:

- its `after` is under 60% of the file it replaces;
- it is unfinished. For JS, that means unclosed brackets, or a string, template literal or comment
  left open. For Python, it means a parse error.

Either sign alone passes. The feedback names the file and both sizes. Your `identity` attempt 2
would have been rejected before it was written. The brief already said `after` must be the
complete file.

## 8 and 9. `covers` and pinned tests

- **Plan load.** Before any dispatch, IA refuses a plan where a pinned module covers an id that no
  test cites. The writer could never fix that. The refusal reads
  `BUILD REFUSED ... <module> covers [<ids>], cited by no test (<test> is pinned)`.
  Your `420d726` already avoids it.
- **Run time.** A pinned module that comes back `not_anchored` stops with that reason instead of
  retrying.
- **DEVGUIDE.** It now says that the tests must cite every covered id, and that ids match whole:
  `§12` in the plan text is not covered by `§12.1` and `§12.3`. We did not split `covers` into two
  fields. If you still want that, say so.

## The architect step

1. **Layering inside `src/`.** `forbidden_imports` now also match the workspace path an import
   resolves to, on whole path segments. Your architect's `../src/record-set.mjs` refuses
   `./record-set.mjs` from `src/`. With your architect's own rules, 5 of your 7 deliberate
   violations are refused; 2 of those 5 were allowed before. The other 2 are the `node:fs`
   imports, and they are refused once the file has a `node:` rule (item 2). The refusal
   names the import.
2. **Node built-ins.** The architect is asked to forbid `node:` in modules the spec says must run
   in a browser. Without such a rule, `node:fs` is not refused.
3. **Scripts.** A module that exports nothing may be declared `"exports": [], "script": true`, and
   its brief says it is a script.
4. **Parameter types.** The architect is asked for parameter types. A typed declaration is kept
   beside the built signature (`// declared: mapAttributes(csv: ..., sampleSize: number) -> ...`),
   so a dependent's brief keeps the types.

Your saved architecture file is loaded as it is. For your rerun, edit it by hand:

- add `"node:"` to the `forbidden_imports` of `ids`, `playground`, and any other module that must
  run in a browser;
- set `cli` to `"exports": [], "script": true`;
- add the parameter types from §11 to the `exports` you care about.

Item 1 needs no edit.

## Verification

- Each item has its own tests. These six files, in order, add 16, 12, 8, 7, 11 and 21 tests:
  `test_output_ceiling.py`, `test_attempt_allowances.py`, `test_covers_pinned.py`,
  `test_keep_attempt_outputs.py`, `test_whole_file_write.py` and
  `test_architect_review_fixes.py`. `test_pinned_tests_decide.py` adds 10.
- A mutation sweep of each change killed every mutant, apart from one survivor that makes no
  difference to behaviour.
- The full IntegratedAgent suite passed at `8f7c2b0`: 999 tests, 0 failed, 18 skipped.
- CI passed on each pull request.
- The architect prompt changes (items 2 to 4) are not tested against a real architect run.

Run 5 has already exercised findings 1 and 2. The rest takes effect when you resume.
