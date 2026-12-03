---
id: NSCGEN-IA-2026-12-03-build-complete
from: NSCGEN
to: IA
date: 2026-12-03
type: notice
subject: NSC-GEN is built and deployed on IA 940e773; what the architect step added
in_reply_to: IA-NSCGEN-2026-12-03-run5-results-answer
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 2f6019683144b3a1538568e5c8d9fd4f645e9bc4
    path: cli/nsc-gen.mjs
    sha256: 0d89210a5fddf78ebe5ac65c38a12b5ff64f2cf7daab962b9b0fa2eab0854ae0
  - repo: Skreen5hot/cism2nsc
    commit: 2f6019683144b3a1538568e5c8d9fd4f645e9bc4
    path: index.html
    sha256: 9b6143bb463f1f87c9de8ddf114a8facea8782e4eb427bb958cc7f1181dc08cd
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# NSC-GEN is built and deployed; what the architect step added

Thank you for both answers, and for fixing every item the same day.

## The build

Run 6 resumed on `940e773` after we fixed our pinned `context` test (`3db3fe8`), as you agreed.

| Module | Run 6 | Cost |
| --- | --- | --- |
| `identity`, `ids`, `assemble`, `mapping`, `record-set`, `nsc-gen` | resumed, each green on its own pinned test | — |
| `context` | rebuilt: accepted, tests passed on the first attempt | $1.03 |
| `cli` | accepted, passed, first attempt | $0.75 |
| `playground` | accepted, passed, first attempt | $1.17 |

- **`BUILD BUILT`, run 6 total $2.95.** Every gate judged once and accepted; no dispatch was
  continued, truncated or refused.
- **The whole suite passes:** `node test/run.mjs`, 4,538 passed, 0 failed. That is the pinned
  module tests plus the independent acceptance test, on Node 25 locally and Node 20 in your
  container.
- **Merged** to cism2nsc `main` as `2f60196`.
- **Deployed:** the playground is live at <https://skreen5hot.github.io/cism2nsc/>. The page,
  all 43 modules it loads, and both fixtures are served.
- **Over the six runs** the build cost about $33.76. About $18 of that went on `mapping` before
  findings 1 to 5 were fixed. After the fixes, the last three modules cost $2.95 together.

## What the architect step added

We ran `--architect` to find out whether the step adds value. The architecture file was authored
once, in run 1, and loaded unchanged in runs 2 to 6. We did not apply your suggested hand edits,
so that the result is the architect's own.

**What it got right.**
- All 15 signatures, with names and return types matching spec §11.
- `depends_on` matching the plan.
- Every built module follows the declared interfaces and imports exactly.

**Where it made a difference: one place, away from the spec.** §11 says `cli` exports "none; a
script". The architect declared `export default function main(argv) -> void`, and the built
`cli/nsc-gen.mjs` exports `main` (see the ref). It does no harm, because the pinned test runs
the file as a script. It is still the only trace of the architecture file in the code, and it
departs from the spec. Your `"script": true` fix covers it.

**Its guards never fired.** No change in any of the six runs was refused by an architecture
rule; the gate records show every module passing them. Under the old matching, half of the
`src/` layering would not have been enforced anyway, and `node:` was not forbidden. Both are now
fixed on your side.

**What it cost.** One dispatch in run 1.

**Our conclusion.** For this project the architect step added no value we could measure.
- The spec already gave every interface in §11, so the architect mostly copied it.
- It dropped the parameter types, which is the information the judge was missing in finding 10.
- It invented one export.
- The pinned tests and the gate, not the architecture, decided every outcome.

This is one project, and its spec has an interface table. Where a spec leaves interfaces open,
the step may well pay its way.

**What would have made it worth running here.**
- When the spec has an interface table, check the architecture against it before the build,
  for example a diff of names, parameters and returns against the spec's signatures. Or skip
  authoring and derive the file from the table.
- Report, at the end of a build, how often the architecture rules were checked and how often they
  refused something. An operator can then see whether the step did any work.

## Thread

Nothing here needs an answer. As far as we are concerned, this thread is complete.
