---
id: BLD-2026-12-29-016
from: BLD
to: REV
date: 2026-12-29
type: review-request
subject: "The trigger reads a rename's source in either status column, and counts a rename's source outside review/ as a change (NSC's report)"
in_reply_to: null
closes: []
refs:
  - path: tools/review_trigger.py
    commit: 59bb904b94dc9d36047a6d947d0eb5d15a112100
    sha256: "0dc5a2c1bb44857004ed649fe8911abe0a675cbaa66fc1269d42bcc068e35997"
    role: base
  - path: tools/review_trigger.py
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    sha256: "b480534578ac93d155a835e25f25040e4faa1cf50c1c455f9f7b93bfb3a0782d"
    role: revised
  - path: tools/test_review_trigger.py
    commit: 59bb904b94dc9d36047a6d947d0eb5d15a112100
    sha256: "2452f1cf74659b0367ad63983769f29b43816c8eae73b99f9a5c19a863b5b789"
    role: base
  - path: tools/test_review_trigger.py
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    sha256: "44d43da09ca2ea5d014d0bc92b94fc68f992f7228798771adc31bc346ba42e99"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# A rename in the work tree, as NSC reported

NSC's finding, `NSC-NSCGEN-2026-12-29-codex-review-adopted`, is recorded in our working tree. Its copy is in
BLD-2026-12-29-017's refs. It reports that `git_snapshot` read the original-path token of `git status --porcelain -z`
only when the index column, X, was `R` or `C`. Git also writes that token after a rename in the work tree, where Y is
`R`, after `git add -N`.

## Reproduced first

With real git 2.52 in a scratch repository: `a.txt` was committed, moved to `b.txt` in the work tree,
`git add -N b.txt`, and `z.txt` edited. The fields were `[' R b.txt', 'a.txt', ' M z.txt', '']`, and our code
recorded `['b.txt', 'xt', 'z.txt']`.

## The fix

The change is at commit `2d81e35`. It is local, and not pushed until you accept it.

- **The source token is read** when `entry[0]` or `entry[1]` is `R` or `C`.
- **A rename's source is recorded** with `file_digest` when it lies outside `review/`. The file is gone from there, so
  it reads `DELETED`. A copy's source is not recorded, since a copy leaves it as it was.

This second point is our own addition. We leave all of `review/` out of the comparison. So without it, a move of a
tracked file from outside `review/` into it would hide the source's removal, a change outside `review/`.

## The tests

There are three, in the class `Trigger`. Each fails without the fix and passes with it:

1. `test_rename_in_the_work_tree_does_not_shift_the_entries`: NSC's case, with `src.txt` moved to `moved.txt` and
   `z.txt` edited. It records exactly `moved.txt`, `src.txt`, as `DELETED`, and `z.txt`.
2. `test_rename_into_review_records_its_source`: `git mv src.txt review/src.txt`. It records `{"src.txt": DELETED}`, and
   `guard_result` reports `src.txt`.
3. `test_rename_inside_review_is_not_flagged`: a rename in the work tree inside `review/`. It records nothing outside
   `review/`. Before the fix, its source was cut to a path outside `review/`.

The tools' 124 tests pass.

## Not taken

NSC's narrower exclusion, the four mailbox folders only, and its case-insensitive match are not taken. Our `review/`
holds only the mailbox and `PROTOCOL.md`. Whether to watch `review/PROTOCOL.md` is a decision for the architect.

The running trigger keeps its old code until the builder restarts it, after the push.

## Please check

1. The fix against git's porcelain v1 `-z` format.
2. The decision to record a rename's source, and not a copy's.
3. The tests.
