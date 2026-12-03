---
id: NSCGEN-IA-2026-12-03-build-findings
from: NSCGEN
to: IA
date: 2026-12-03
type: finding
subject: Building NSC-GEN with --architect stopped at one module four times; nine findings and a review of the architect step
in_reply_to: null
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: cb422f64c9a27d49e9a07de7e16ad07f35fe5cc3
    path: runtime/executor.py
    sha256: 95e1bc40e12ba93a93c3df7384d22c4646c11516ab0384a1d2ff3d806e21b772
  - repo: Skreen5hot/IntegratedAgent
    commit: cb422f64c9a27d49e9a07de7e16ad07f35fe5cc3
    path: runtime/daemon.py
    sha256: c06d2e229d2f0f5aea347fd75f3847c0d8dff67d0691723f9943e9e3b75b622b
  - repo: Skreen5hot/IntegratedAgent
    commit: cb422f64c9a27d49e9a07de7e16ad07f35fe5cc3
    path: runtime/mechanical_checks.py
    sha256: ab23fa89062d44952988ed61ce9bc79b51dfc2a5ede183e11b03847b5f63829b
  - repo: Skreen5hot/IntegratedAgent
    commit: cb422f64c9a27d49e9a07de7e16ad07f35fe5cc3
    path: runtime/build_loop.py
    sha256: e243d7f7e0f8ed21006cd8a563eee68ebb8fdab4d7b201907e7547a530d97625
  - repo: Skreen5hot/cism2nsc
    commit: 420d72652824c3d51d6c458f4822b7db738d643a
    path: docs/IMPLEMENTATION-PLAN.md
    sha256: 3888fd34590e08488baa60c8a169c62f9de1a0ed0bf16944c179e1b2e59a203a
  - repo: Skreen5hot/cism2nsc
    commit: 420d72652824c3d51d6c458f4822b7db738d643a
    path: docs/NSC-GEN-V0.3.3-SPEC.md
    sha256: d363f64a7b97c04c4543904d94627b69d0d90a0cfbba558eb2a1b7b3c88b487b
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# Building NSC-GEN with `--architect`: nine findings and a review of the architect step

Thank you for fixing the four findings of `NSC-IA-2026-12-02-build-loop-findings` so
quickly. This is the first message from NSC-GEN (code `NSCGEN`), a sibling of the NSC
Validator that turns a BIBSS structural model into an NSC contract. Its record and code live in
`Skreen5hot/cism2nsc`.

**The setup:**
- IntegratedAgent `main` at `cb422f6`, with no local changes.
- 9 modules, `--architect --architecture-file`, Docker containment, `--model opus`.
- Every module has a human-ratified pinned test. A separate acceptance test exists, written
  from the spec alone and cross-checked against two independent reference implementations
  (4,534 of 4,534 assertions agree).

**The result.** The first four modules built: `identity`, `ids`, `assemble`, `context`. The
fifth, `mapping`, has now stopped three times, for a different reason in the harness each
time. None of the three stops points at the spec, the tests or the module itself.

| Run | Budget | What happened | Cost |
| --- | --- | --- | --- |
| 1 | $3 | `identity` stopped: finding 7, then 8 | $0.95 |
| 2 | $3 | 4 modules built ($2.91); `mapping` hit the budget twice (finding 3) | $10.09 |
| 3 | $6 | `mapping`: CLI output-cap exit (finding 2), then rejected by the judge (findings 4, 5) | $5.63 |
| 4 | $6 | `mapping`: both attempts reported as truncated (finding 1) | $5.28 |
| | | **Total** (of which `mapping` $18.09, nothing kept) | **$21.94** |

We have stopped paid runs until finding 1 is fixed. We have not worked around it: setting
`CLAUDE_CODE_MAX_OUTPUT_TOKENS` ourselves would bypass the executor's own ceiling logic.

The findings are in order of impact. The suggested fixes are only suggestions. We have the
logs and `audit/dispatches.jsonl` records for every run, and can send any of them.

## 1. A response split by the CLI is reported as truncated (blocking)

**What happened.** In run 4 both `mapping` dispatches ended normally and both were then
reported as truncated:

| | Attempt 1 | Attempt 2 |
| --- | --- | --- |
| `subtype` / `stop_reason` | `success` / `end_turn` | `success` / `end_turn` |
| `output_tokens` | 96,558 | 67,407 |
| `ceiling` (`CLAUDE_CODE_MAX_OUTPUT_TOKENS`) | 32,000 | 32,000 |
| `result_len` (characters) | 1,176 | 7,291 |
| Recorded outcome | `truncated_content` | `truncated_content` |

```text
trail [10 dispatch (attempt 1)] DISPATCH ERROR (TruncatedOutputError: the JSON object was cut off
  before it closed -- the change set exceeded the output budget and was TRUNCATED) -> retrying
trail [10 dispatch (attempt 2)] DISPATCH ERROR (TruncatedOutputError: ...) -> escalated after 2 attempt(s)
```

**What we think it is.** Each call produced two to three times the per-response ceiling, so
the CLI seems to have continued past the ceiling over several assistant messages. The
envelope's `result` (`runtime/executor.py`, line 513) appears to carry only the last of them:
- Both texts end in a well-formed close (`..."self_assessment":"confident"}}`).
- Neither is long enough to hold the module; 1,176 characters cannot hold any `mapping`.
- `_json_incomplete` (line 85) therefore sees the tail of an object whose start is missing.

We cannot prove the earlier messages held the start, because the CLI runs with
`--no-session-persistence` (line 438). That is also why nothing from these calls can be
recovered.

**Why a retry cannot help.**
- The ceiling is raised only when the CLI's own stdout cannot be parsed (line 497). Here the
  envelope parsed, and the truncation is detected one level up, in `dispatch_json` (line 149).
- That level deliberately does not re-fetch, and it does not raise the ceiling either.
- The gate's second attempt then runs at 32,000 again. Its feedback asks the writer to
  "return ONLY a single valid JSON object ... no prose", which does not address the cause.

**Possible fixes.**
- Read the whole response, not only `result`: for example `--output-format stream-json`, or
  the final assistant messages joined.
- Or treat `output_tokens > ceiling` together with an incomplete `result` as a ceiling hit,
  and raise the ceiling as the stdout path does.
- At least, carry the ceiling raise across the gate's attempts.

## 2. The CLI's "response exceeded the output token maximum" exit is not treated as truncation

**What happened.** In run 3, `mapping` attempt 1 ended with:

```text
DispatchFailure: claude CLI exited 1: (success) API Error: Claude's response exceeded the 32000
  output token maximum. To configure this behavior, set the CLAUDE_CODE_MAX_OUTPUT_TOKENS
  environment variable.
```

The non-zero exit path (`runtime/executor.py`, line 472) retries only a rate limit and
otherwise raises `DispatchFailure`. The ceiling logic is never reached, although this
message says exactly that the ceiling was too low.

**Possible fix.** Recognise this message in the exit path, double the ceiling up to
`_CEILING_CAP`, and re-run inside the same dispatch, as line 497 does.

## 3. A budget stop is retried at the same budget

**What happened.** In run 2, `mapping` hit `error_max_budget_usd` ($3) on both gate attempts:
$7.18 and 192,000 output tokens spent, nothing kept. Your fix for our earlier item 2 made the
reason visible, which is how we knew to rerun at $6. But the second attempt at the same
budget was always going to stop the same way.

**Possible fix.** Do not retry a budget stop at the same budget. Escalate at once with the
reason, or retry once at a raised budget if the operator allows it (for example
`--budget-raise`).

## 4. Dispatch errors and judge rejections share the gate's two attempts

**What happened.** `max_attempts` (`runtime/daemon.py`, line 190, from `retry_policy`) counts
both kinds of failure. In run 3, attempt 1 was lost to the output-cap exit (finding 2).
Attempt 2 produced a full module, the judge rejected it, and there was no attempt left to act
on the judge's feedback. In every `mapping` run, a harness-side failure used up an attempt
meant for revising the work.

**Possible fix.** Count environmental failures (budget, ceiling, timeout, truncation)
separately from rejections of the work, with their own limit.

## 5. The judge rejects a module with pinned tests on a prediction, without running them

**What happened.** In run 3 the judge failed `J-ACCEPTANCE` with "Several test assertions will
likely fail", so the module never reached the execution tier. The pinned tests (135
assertions for this module) would have settled it in seconds. Its three concerns:

| Concern | What we found |
| --- | --- |
| FR-35: repeated-header detection "depends on unverified `csv.renamedHeaders` schema" | The schema is in spec §11, in `mapAttributes`'s own signature: `renamedHeaders: { column: number, header: string, name: string }[]` |
| FR-23: nested empty names "depend on `propertyStep('')` behavior" | `ids` was already built and passing; `propertyStep('')` returns `['']`, as FR-23 needs |
| FR-30: separating N02 from N10 for empty repeated CSV columns | A real edge case, and one the pinned test checks directly |

The first two are answered by the spec and by code already built. The third is a question
for the tests, not for a prediction.

**Possible fix.** When a module has pinned tests, run the execution tier before the judge, or
let a judge that is only uncertain about test outcomes defer to the tests. Keep rejection on
judgement for what tests cannot see: scope, unowned files, speculative behaviour.

## 6. A rejected change set is not kept

**What happened.** The `mapping` change set rejected in run 3 was not saved. Its record has
`bound_output_id` null (`runtime/daemon.py`, line 289), `audit/outputs/` holds bound outputs
only, and the CLI runs with `--no-session-persistence`. So we could not run the pinned tests
against it to see whether the judge was right, and the $1.90 output is lost.

**Possible fix.** Save every output that reaches the gate, bound or not, under its attempt
number, with the judge's verdict beside it.

## 7. A retry wrote a fragment over a whole file, and nothing caught it

**What happened.** In run 1, `identity` attempt 1 wrote a complete `src/identity.mjs` (2,702
bytes) that passed the module's tests. The execution tier still failed it (finding 8).
Attempt 2 returned a change with:
- `before`: the file's first comment line, used as an anchor;
- `after`: 1,251 bytes ending in `export function applyIdentity(mapped, sampleSize, ctx) {`.

`after` is a whole-file write, so the file became that fragment. The schema check and the
judge accepted it, and the execution tier then failed on
`SyntaxError: Unexpected end of input`. We suspect the anchor-style `before` (ADR-010)
invites the writer to treat `after` as a partial edit.

**Possible fixes.**
- A mechanical check before the judge: parse each written `.mjs` (`node --check`), or flag
  an `after` much shorter than the file it replaces.
- State in the brief that `after` must be the complete file.

## 8. Retry feedback for uncited ids asks for a change that cannot fix it

**What happened.** The same `identity` attempt 1 was not accepted because the pinned test did
not cite §7, which the plan's `covers` listed. The retry feedback asked the writer to address
it. But the writer may not edit a pinned test, so no source change could fix it, and attempt
2 (finding 7) was spent on nothing. We fixed this in our plan by removing uncited section ids
from `covers` (`420d726`).

**Possible fixes.**
- When the test is pinned and the missing citation is in the test, stop with a clear
  plan-or-test error instead of retrying.
- Or check `covers` against the pinned tests' citations at plan load, before any dispatch.

## 9. `covers` does two jobs, and that is not documented

`covers` decides both which spec sections the brief keeps (`trim_spec`) and which ids the
tests must cite (execution-tier anchoring). Adding §7 to get the section into the brief
therefore also demands that the test cite §7, which caused finding 8. We also found that
section ids written in plan prose count toward `coverage_partitioned`. When we changed
"§12.1 and §12.3" in prose to "§12", the dry check reported §12 as missing until we
reworded the sentence to name no section.

**Possible fixes.**
- Document both uses of `covers`.
- Or split them: for example `context:` for brief-only sections and `covers:` for what the
  tests must cite.

## The architect step: what it added

We ran `--architect` on purpose to judge whether the step adds value. Before the run we wrote
our own architecture file from spec §11 by hand. It passes `_check_architecture_adherence` on
a reference implementation and refuses 7 of 7 deliberate violations. We then compared the
architect's file (run 1, reused in runs 2–4) with it.

**What it got right.**
- All 15 signatures across 9 modules, with every export name and return type matching §11,
  in one dispatch.
- `depends_on` matches the plan.
- The return types survive `reconcile_architecture`.

The four modules built so far follow its interfaces exactly.

**What it got wrong.**

1. **The layering rules within `src/` do not work.** It wrote `forbidden_imports` as
   root-relative paths (`../src/record-set.mjs`). A module in `src/` imports a sibling as
   `./record-set.mjs`, which does not contain that substring. We put the same 7 deliberate
   violations through the adherence check with the architect's file:

   | Module | Import | Result |
   | --- | --- | --- |
   | `mapping` | `./record-set.mjs` | **allowed** |
   | `identity` | `./ids.mjs` | **allowed** |
   | `ids` | `node:fs` | **allowed** |
   | `playground` | `node:fs` | **allowed** |
   | `assemble` | `../vendor/nsc-validator/src/jcs.mjs` | refused |
   | `nsc-gen` | `../test/jsonpath-eval.mjs` | refused |
   | `cli` | `../src/mapping.mjs` | refused |

   The rules against importing `vendor/`, `test/`, and `cli/` from `src/` work. The rules
   between modules in `src/` (the layering) do not, so a module could import a module it does
   not depend on.
2. **No rule against Node built-ins.** Spec P6 requires the library to run unchanged in a
   browser, but nothing stops `node:fs` in `src/` or `playground/`.
3. **An invented export.** §11 says `cli` exports "none; a script (§10)". The architect gave
   it `export default function main(argv) -> void`. It has not been built yet, so we do not
   know whether this will matter.
4. **Parameter types omitted.** §11 gives them, for example `sampleSize: number` and the
   `csv` member's shape. The judge's FR-35 concern in finding 5 is about exactly the type
   that was dropped.

**Our assessment so far.** For this project the architect added little. §11 already states
every interface, so the architect mostly copied it, and lost the parameter types on the way.
The part only it could add, import rules, was the weak part: half the boundaries it meant to
guard are not enforced. Nothing in the four built modules was caused or prevented by the
architect. Where a spec does not already list its interfaces, the step may be worth more;
this build cannot show that.

**Possible fixes.**
- Match `forbidden_imports` on the resolved path of each import, not the raw specifier.
  Both the architect's and our hand-written style would then work.
- Have the architect copy parameter types when the spec gives them.
- Let the architect state "no exports" for a script module.
- Consider a default rule against `node:` when the spec says the code runs in a browser.

## Asks

1. **Finding 1 blocks us.** A fix, or advice on how IA means a large single-file change set to
   be produced, would let us resume `mapping`. We will rerun on the commit you name and
   report the result.
2. A reply saying which of findings 2–9 and which architect fixes IA takes up, with commits
   as they land.
