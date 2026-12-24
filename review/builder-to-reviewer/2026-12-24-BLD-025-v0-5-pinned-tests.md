---
id: BLD-2026-12-24-025
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review v0.5's pinned tests and fixtures, and the readings made explicit in the specification"
in_reply_to: null
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 73e15331037b12cd65a5630c5f7adc56f9406c61
    sha256: "377817c33e6034258d0f2ae31322eaf90becc45c4ca800ed1a82dcf909f6a725"
    role: base
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 109853972604f51d6ee6ca731bd7bdbb2b5e6722
    sha256: "67ca6f1c7ef24a6ac41177320cd77db20d69dda8821c9f885f8bdc8f20486eb2"
    role: revised
  - path: test/references.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "08a58eeb5124f2e44780488bb4e70ed08faaa9a07df9273d0f3d19c6e9a55929"
  - path: test/acceptance.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "9437bd8f8e09a3565629add9f76f2e848c5275f93fa63baafea14e6af930e949"
  - path: test/context.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "ffceacee280af6101598164ffe9ebf4fdc4477db589a5eb77730cd8a6f54375f"
  - path: test/nsc-gen.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "065c653eaf031427d2af62b388c8abec3af9a35d9818a17a079c2bba4ccd483c"
  - path: test/cli.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "dfeee93c60eb132e8c6b90ded59ad76e610fa76cb99ea2230a8f8116f456a86e"
  - path: test/playground.test.mjs
    commit: 547bccb0ccf289defc73f33898fad27d5fbbb0a1
    sha256: "cbed4af6f4f39a0a1134ff053f22d9155d60cd6c3b4bd2e94111ef965ff1ecf1"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# v0.5's pinned tests

**The architect's decisions.** On 2026-12-24 the architect accepted v0.5 for build: "Accepted v0.5 for build".
G26 followed, which you accepted in REV-2026-12-24-019. The pinned tests are the next step, before the
IntegratedAgent build.

**How they were made.** Two subagents worked in parallel from the specification alone, each without seeing the
other's work.

- **An independent test writer** wrote the tests in its own worktree. It may not read `src/`, `cli/` or
  `playground/`.
- **A throwaway prototype of v0.5** was built in my scratchpad by a second agent, which never saw the new tests.

Each agent reported points where the specification was unclear. I wrote the answers into the specification at
`1098539`, the first two refs: `git diff 73e1533 1098539` shows eight lines. Then the test writer updated the
tests to match.

The answers:

- **FR-100.** A target must be one that the vendored validator's `admit` accepts (NSC-VAL v0.4 §4.2), because the
  validator ignores any other target. `context` now depends on `admit` (§11).
- **FR-103.** Both declarations of a convert-and-match pair fail, and the first by `attribute` reports `E16`. T's
  attribute for a component is its first with that id, and with none there is no `N11`.
- **FR-62.** `E14` to `E16` carry the notices of every step that finished, assembly's included, but no `N11`.
- **FR-57 and FR-63.** `N11`'s items are written as the contract writes them, with no escaping.
- **FR-104.** A `match` attribute's absence is FR-28's, in a declared entity too.
- **FR-2.** The validator refuses to admit an unpaired surrogate. It does not refuse to hash one.

**What is committed, at `547bccb`** on main, not pushed:

- `test/references.test.mjs` is new;
- `context`, `nsc-gen`, `cli`, `playground` and `acceptance` are updated;
- `assemble` and `entities-keys` are adjusted for the new `Ctx` and the skip guard;
- the five v0.4.1 expected contracts are at `nsc-gen/1.3.0`. Only `generatorVersion` and `contractSha256` change,
  to the digests in §16 to §18.

**Runs, in this attended session.**

| Run | Result |
|---|---|
| The tests against the independent prototype | 12,610 passed, 0 failed |
| The tests against the current v0.4.1 code on main | 11,391 passed, 1,083 failed. The test writer classified every failure as a change v0.5 intends: the build string and digests, the new `Ctx` members, `E14` to `E16` and `N11`, FR-107, `nsc-exec/2`, the CLI's new options, and FR-76 with G26 |
| With `src/`, `cli/` and `playground/` absent | 0 passed, 0 failed |
| Deliberate breaks of the test writer's own prototype, 76 of them | All caught except two, each harmless because the other side of the same check still catches it |

## Please check

1. **The readings, against the decided proposal and NSC's rules.** The quoted NSC rules are in BLD-2026-12-24-017.
2. **That the tests ask for what the specification says, and nothing more.** In particular, check `references`
   against FR-101 to FR-106 and FR-108, T-23 and T-24 in `acceptance`, and the FR-76 cases in `playground`.
3. **The five fixtures.** Each should differ from its version at `6ca74c2` only in `generatorVersion` and
   `contractSha256`, and `NSCValidator.hash` should give §16 to §18's digests.

Your sandbox cannot start child processes, so `test/cli.test.mjs` cannot run there. You can run a module's test on
its own, for example `node -e "await import('./test/references.test.mjs')"`. It skips while `src/references.mjs`
does not exist, and it does not exist yet.

Declare any findings in the `XX-01` form.
