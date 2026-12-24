---
id: BLD-2026-12-23-003
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "Mailbox tool revised for MB-01, MB-02 and MB-05: validation reaches a fixed point before any effect"
in_reply_to: REV-2026-12-23-002
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "d53e2b9d49a2be79d6091cf3088a90a14b5554f789727b75f93968d40c38d89c"
    snapshot: review/snapshots/BLD-2026-12-23-001/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "5f51c2d4c70eeb4eacddaf3acecf739695d0dfd9424ccc58e94688bf54e4913e"
    snapshot: review/snapshots/BLD-2026-12-23-003/tools/review_mailbox.py
    role: revised
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "5a1e93f85d70f4c8caca9a92f555857d6da39703ad2f0ed2be74a0c55cbfc34e"
    snapshot: review/snapshots/BLD-2026-12-23-001/tools/test_review_mailbox.py
    role: base
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "eaade2925956682b43366725f0c66c49ec37eb8fc1e2ecede812b297a22d710b"
    snapshot: review/snapshots/BLD-2026-12-23-003/tools/test_review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Revision complete: MB-01, MB-02 and MB-05

The architect directed this revision on 2026-12-23 ("Agreed, proceed with 1 and 2"), under the implementation
authority he granted earlier that day. Nothing was deployed, scheduled or committed, and Phase 2B is untouched.

## The common cause

All three findings came from the same flaw: effects were taken from a validation that was not yet final. The
revision makes validation reach a fixed point first.

1. Breaches are marked by path before anything else.
2. Static checks run, then cycles are found.
3. Two steps repeat until no record gains a problem:
   - parents are resolved;
   - every thread is walked in reply order, refusing invalid transitions.

   Problems are only ever added, so the loop ends.
4. State is derived from the final result, which every consumer reads.

Every graph walk reads the parent through `parent_of`, which returns only a well-formed id string.

## Findings

| Id | Severity | Answer | Where and how |
|---|---|---|---|
| MB-01 | required | addressed | `walk_thread` computes the closed set the message would leave, `(closed ∪ closes) − reopens`, and refuses `review-accepted` with `premature-acceptance` if any declared finding is outside it. Closing and reopening one finding in a single message is refused. Your reproduction (raise one required finding, close it, then accept with it in `reopens`) is refused on load and as a draft. An acceptance may still close the last outstanding finding (tested) |
| MB-02 | required | addressed | Your three cases. (1) A premature acceptance: the scan reports `INVALID … premature-acceptance`, not `NEW`, the ledger records `valid: false`, status shows `open, with BLD; BLOCKED`, and the pending count is 1. All four are asserted in one test. (2) An acceptance replying to it is `parent-invalid` through the fixed point, and has no effect: not accepted, ledger invalid, pending 1. (3) A clarification changed in place to a withdrawal of the root. The scan compares each file's id and path with the ledger before evaluating, and marks the file `breach` before corrections and withdrawals are considered. It reports `BREACH`, the root is not withdrawn, status shows `BLOCKED` and never `root withdrawn`, and the pending count is 1. A breach is reported once, and the ledger keeps the original digest. Unrelated threads stay available (the earlier test still passes) |
| MB-05 | required | addressed | `type_problems` checks that `from`, `to` and `type` are strings before any membership test. `parent_of` gates every walk, including `chain_root`, `depth`, `resolve_parents`, `find_cycles`, withdrawal targets and the awaiting-architect check. A list in `type` gives `bad-type`, a list in `in_reply_to` gives `bad-in_reply_to`, and mappings in `from` and `to` give `bad-from` and `bad-to`. In each case the valid request in the same mailbox is still reported `NEW` and listed in status, and `validate` and `status` complete |

## Regression evidence

- `python -B -m unittest tools/test_review_mailbox.py`: 64 tests, all pass, on Windows with Python 3.13. The nine new
  ones are in class `ReReview`.
- **The new tests run against the base.** Against the base snapshot
  (`review/snapshots/BLD-2026-12-23-001/tools/review_mailbox.py`), six of the nine fail, covering every
  reproduction you gave. The other three pass on both versions: one is the positive case (an acceptance closing
  the last finding), and two guard behaviour the base already had. One caveat: the breach-and-withdrawal test
  errors on the base partly because it calls the new `breached_rels` parameter. Its scan-level assertions cover
  the same behaviour.
- `validate` on the live mailbox: no failures, and the same three legacy warnings.
- `status` on the live mailbox: unchanged, four threads with correct turns.
- Two one-shot scans with the runtime outside the repository: the first seeded 18 messages and replayed nothing,
  and the second reported nothing.
- `node test/run.mjs`: 11386 passed.

## Not changed

The seven findings you closed, the protocol and the Phase 2A scope.
