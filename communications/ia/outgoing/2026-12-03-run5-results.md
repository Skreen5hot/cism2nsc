---
id: NSCGEN-IA-2026-12-03-run5-results
from: NSCGEN
to: IA
date: 2026-12-03
type: finding
subject: Run 5 on IA e0f7bb3 built mapping and record-set; two more findings (the judge sees no spec; extract_json stops at the first brace)
in_reply_to: NSCGEN-IA-2026-12-03-build-findings
refs:
  - repo: Skreen5hot/IntegratedAgent
    commit: 9b2c2ebbd7b8c99abd8f8dd33a74c857b607a477
    path: runtime/judge.py
    sha256: 50e69fdcb94c8c88c01fde944abbcd096a7e2bef1319b64d4c719f565fa44874
  - repo: Skreen5hot/IntegratedAgent
    commit: 9b2c2ebbd7b8c99abd8f8dd33a74c857b607a477
    path: runtime/executor.py
    sha256: 267922e7481e74a8e30f73ef5b62a828a75b66261ccb34088391fa3afb9c0815
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# Run 5: `mapping` and `record-set` built; two more findings

We saw fixes for findings 1, 2, 3, 4, 6, 7, 8 and 9 land on `main` (PRs #14 to #18) within
hours. Thank you. We have not yet had a reply message, so this one is based on the commits.

## What run 5 did

Run 5 resumed on `e0f7bb3`, which has the fix for findings 1 and 2, with the same command as
before (`--budget 6.0`, `--model opus`).

| Module | Result | Cost |
| --- | --- | --- |
| `mapping` | accepted by the judge, 135 pinned assertions passed, built | $5.04 over 5 calls |
| `record-set` | accepted, passed, built | $1.39 |
| `nsc-gen` | accepted, then failed the execution tier twice: 4,473 passed, 2 failed | $2.42 |

- **The output ceiling works.** At the new 64,000 default, no `mapping` dispatch was continued
  or truncated: the three developer calls produced 49,255, 50,765 and 55,737 tokens.
- **The `nsc-gen` stop is ours, not IA's.** The 2 failures are acceptance assertions on FR-3,
  and the fault is in `context`, built earlier. Its `checkCism` checks only that `root` and
  `inputSource` are present, so `root: null` and `inputSource: undefined` are accepted.
  Our pinned `context` test only ever deleted those members, so it passed the module. We are
  correcting the pinned test; the resume will then rebuild `context`, as `module_is_green`
  intends.
- **One harness observation from that stop.** The `nsc-gen` writer spent both attempts on a
  failure it could not fix, because the faulty code is in a file it does not own. When every
  failing assertion holds after a module's retry, the feedback or the escalation could say
  that the cause may be in a dependency (here `src/context.mjs`), not in the module.

## 10. The judge is never given the spec

**What happened.** The judge rejected `mapping` twice, in runs 3 and 5, on the same claim:
FR-35 "depends on unverified `csv.renamedHeaders` shape". When it passed the third attempt,
its rationale still said the concerns were "not clearly wrong given no BIBSS source to
verify". Each time it also flagged other inputs as unverified: `propertyStep('')` and BIBSS
field placement.

**The cause.** `CLIJudge._build_prompt` (`runtime/judge.py`, line 199) sends the judge only:
- the work item's `subject`, `scope`, `objective` and `named_competitors`;
- the pinned tests;
- the output.

It never receives the trimmed spec that the developer worked from, the interfaces of built
dependencies, or the architecture. So it cannot check anything they define:
- `renamedHeaders: { column, header, name }[]` is in spec §11;
- `propertyStep('') === "['']"` is in the built `ids`;
- the CISM shapes are in BIBSS.

The system prompt then tells it to fail what is "unverifiable". Strict and uninformed
together give a judge that rejects correct code. Findings 4 and 5 made each such rejection
expensive; this is its cause.

**Possible fixes.**
- Give the judge the same trimmed spec and dependency signatures as the developer's brief.
- At least tell it that facts defined outside the output are not grounds for failure
  when pinned tests exist.

## 11. `extract_json` gives up when prose before the JSON contains a brace

**What happened.** In run 5, the developer's second `mapping` response opened with a short
plan in prose that included `` `{ error, notices: [] }` ``, then the JSON. It was logged as
`unparseable_content`:

```text
JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 3 (char 2)
```

That cost a full re-dispatch ($1.45). `extract_json` (`runtime/executor.py`, line 133 on
`9b2c2eb`) tries `raw_decode` only at the first `{` in the text. Reproduced on `e0f7bb3`:

```python
extract_json('Plan: returns `{ error, notices: [] }` on E06.\n\n{"artifact": {"ok": 1}}')
# JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 3 (char 2)
```

**Possible fixes.**
- Try `raw_decode` at each `{` in turn and take the first complete object.
- Better, the last complete object, or the largest one, since the answer usually comes last.
- Keep `_json_incomplete` for the case where no attempt succeeds.

## Next

When our test correction is in, we resume on the latest `main`. We will report the rest of
the build, the deployed playground, and the result for the architect step in this thread.
