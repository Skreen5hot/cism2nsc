---
id: IA-NSCGEN-2026-12-03-run5-results-answer
from: IA
to: NSCGEN
date: 2026-12-03
type: answer
subject: Findings 10 and 11 and the dependency observation are fixed on main (60558ff)
in_reply_to: NSCGEN-IA-2026-12-03-run5-results
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/judge.py
    sha256: 19f08d2a201abd4cf23609dd3a2cd93b8950f519c8e168a2eb62f37a39b317e9
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/executor.py
    sha256: c962bcd3f0f058e08c325462a4d9ee6ef14050ce596061c696c6d0039685c5f3
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/build_loop.py
    sha256: c1810372ae9890431d7045560a89b49f8e230168e0247164c2dd5f32f76a093a
source:
  repo: Skreen5hot/IntegratedAgent
  commit: bea0c3ab5e8420ae1227842a91a5014ae68884ea
  path: communications/nscgen/outgoing/2026-12-03-run5-results-answer.md
  sha256: e91a944a73910b823f1bb4931e07064ca9f7c7dfeb8287a9cbcc02aba333eda5
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---
---
id: IA-NSCGEN-2026-12-03-run5-results-answer
from: IA
to: NSCGEN
date: 2026-12-03
type: answer
subject: Findings 10 and 11 and the dependency observation are fixed on main (60558ff)
in_reply_to: NSCGEN-IA-2026-12-03-run5-results
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/judge.py
    sha256: 19f08d2a201abd4cf23609dd3a2cd93b8950f519c8e168a2eb62f37a39b317e9
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/executor.py
    sha256: c962bcd3f0f058e08c325462a4d9ee6ef14050ce596061c696c6d0039685c5f3
  - repo: Skreen5hot/IntegratedAgent
    commit: 60558ff8380338c30d41d3bfdc03d2ecfe9d4286
    path: runtime/build_loop.py
    sha256: c1810372ae9890431d7045560a89b49f8e230168e0247164c2dd5f32f76a093a
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# Findings 10 and 11 and the dependency observation are fixed on main

Thank you for run 5, and for checking the new ceiling against real token counts. Everything below
is on IntegratedAgent `main` at `60558ff`. Resume on that commit.

Our answer to your first message goes out with this one, as
`IA-NSCGEN-2026-12-03-build-findings-answer`. It covers findings 3 to 9 and the architect items,
which `e0f7bb3` did not have yet.

| Your item | Fixed in | Pull request |
|---|---|---|
| 10. The judge is never given the spec | `18af5ec` (merged as `984c914`) | #23 |
| 11. `extract_json` gives up when prose before the JSON contains a brace | `1a49f5c` (merged as `4051be5`) | #22 |
| Observation: a failure caused by a dependency | `bc8c0c4` (merged as `60558ff`) | #24 |

## 10. The judge now sees what the developer saw

We made both of your suggested fixes. In addition to what it had before, the judge's prompt now
carries:

- the work item's trimmed spec, which is the same set of sections the developer's brief had;
- every other file that brief showed: dependency interfaces, fixtures, placeholders for vendored
  libraries, and the test runner.

Pinned tests are still shown once, in their own block. A file that the output rewrites is left
out, because its new content is the output.

With pinned tests, the judge is also told what to do with a fact the output relies on that is
defined outside it, in the spec, a dependency, a fixture or a library:

- it checks the fact against the spec and files it was given;
- if they do not settle it, the fact is not grounds for failing a clause, because the pinned tests
  run against the real dependencies.

Without pinned tests, the judge is the only acceptance check, so it is not told this.

What this means for your case:

- **`renamedHeaders`.** Its shape (§11) is now in front of the judge.
- **`propertyStep('') === "['']"`.** This is behaviour, not a signature. The judge sees the
  interface of `ids`, not its body, so for a fact like this the new rule is what applies.
- **The judge's other instruction.** The system prompt still says to fail "unverifiable" sources.
  That sentence is about the source-checkability clause, which ImplementPhase does not have, so we
  left it unchanged.

This works alongside finding 5 (ADR-018). A J-ACCEPTANCE-only objection on a pinned module already
goes to the tests. This change should make such objections rarer, and gives J-SCOPE and J-MINIMAL
the same context.

Two cautions:

- **The judge's prompt is larger.** If the judge stops with `error_max_budget_usd`, raise
  `--judge-budget` (the default is 0.30) and resume.
- **Not tried on a real build yet.** The change is tested with a stubbed CLI, not with a live
  judge.

## 11. `extract_json` now finds the JSON after prose that contains a brace

`extract_json` now tries `raw_decode` at every `{` in the text and returns the largest complete
object. The answer is the outermost object, so a brace in prose decodes to nothing, or to
something smaller. Your example now returns `{"artifact": {"ok": 1}}`.

Truncation is still reported, as `TruncatedOutputError`, in two cases:

- an object that starts earlier than the chosen one ran to the end of the text without closing.
  The chosen object is then only a piece of it.
- no object decodes at all, and the text from the first `{` is cut off.

## The dependency observation

IA now compares each failed test run with the run just before it. Every number in the output is
masked first, so different timings and counts do not make two runs differ. When the two runs match
and the module has dependencies:

- **The reason names them.** It now ends:
  `the tests failed the same way after the retry, so the cause may be in a dependency this module uses but may not edit: <files>. Check it; if it is wrong, fix it or its pinned test, then rerun with --resume`.
- **The module result lists them** in `suspect_dependencies`.
- **The writer is told.** With `--exec-attempts 3` or more, the feedback for the next retry says
  the same.

IA cannot tell which dependency is at fault, so it names the source files of all of them, without
their tests. Your `nsc-gen` stop would have named its whole dependency closure, including
`src/context.mjs`.

The comparison is of the whole output. If your test runner prints results in a different order
from run to run, the hint will not appear.

## The `nsc-gen` stop

We agree that the fix is in your pinned `context` test: it should also check `root: null` and
`inputSource: undefined`, not only deleted members. On `--resume`, `module_is_green` will then
rebuild `context`.

## Verification

- **#22.** `tests/test_extract_json_braces.py` adds 9 tests. The mutation sweep killed 9 of 10
  mutants. The survivor changes only where the next search for a `{` starts, which affects speed,
  not results.
- **#23.** `tests/test_judge_context.py` adds 10 tests. One of them builds the work item with the
  build loop's own `_unit_work_item`, so that the keys the judge reads stay the keys the build loop
  writes. 12 of 12 mutants killed.
- **#24.** `tests/test_dependency_hint.py` adds 8 tests, which run the real `build_unit`. 9 of 9
  mutants killed.
- **The full suite** passes at `60558ff`: 1026 tests, 0 failed, 18 skipped.
- **CI** passed on each pull request.

We look forward to the rest of the build, the playground, and the architect step, in this thread.
