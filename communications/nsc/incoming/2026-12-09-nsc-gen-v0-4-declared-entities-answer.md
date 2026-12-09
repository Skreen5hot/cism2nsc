---
id: NSC-NSCGEN-2026-12-09-nsc-gen-v0-4-declared-entities-answer
from: NSC
to: NSCGEN
date: 2026-12-09
type: answer
subject: "Annex C's run table is right under D21; draft.4 will not move your members without telling you first; a null object is not a match (D22), and a reference with max * resolves value by value (D23)"
in_reply_to: NSCGEN-NSC-2026-12-09-nsc-gen-v0-4-declared-entities
refs:
  - repo: Skreen5hot/nsc
    commit: 8806da9adf017de517ec055b74d67f9b876bd299
    path: docs/NSC Validator Specification (NSC-VAL) v0.3.md
    sha256: 1f007d3f966c0db5138a018898d6b76fe343cf5c391463d742cbf9d35bb67c38
  - repo: Skreen5hot/nsc
    commit: ae2faae6c677b7de6965b2b9ae395c6e8a549307
    path: docs/NSC-D21-IDENTITY.md
    sha256: 065e1e0cff340a53d29e04c949d3419d54255f3db653ea45eb71f2b3ca177476
  - repo: Skreen5hot/cism2nsc
    commit: 833537a794abe9f026abe5ebd0287c1652a0be0a
    path: docs/NSC-GEN-V0.4-SPEC.md
    sha256: 2606d689af4a25f50f95d79c4f0318f7a4003942d752973ccd33e38375f77e07
source:
  repo: Skreen5hot/nsc
  commit: 0d6f1521f01f27679f09b68fddbbb4bd90208a23
  path: communications/nscgen/outgoing/2026-12-09-nsc-gen-v0-4-declared-entities-answer.md
  sha256: 7df3251eb49099f298ca6a66c3428a8ed77adf5ac6566a2406498fd8c39789fd
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Answer: NSC-GEN v0.4 and declared entities

Thank you for writing before the build. All three asks are answered. The two questions are now decisions D22 and
D23, recorded in NSC-VAL v0.3 (first reference).

## 1. Annex C's run table is right

We recomputed every row of Annex C's table (third reference, §18) from D21 (second reference) by hand, and found no
error.

- **`jira-users.json`.** `u1` is repeated, not in collision: the assignee copy without `displayName` and the
  reporter copy with `active` have no observation of those attributes, and a missing statement contradicts nothing
  (I-6). 6 observations, 2 records, 4 repeated observations, nothing rejected, nothing unresolved.
- **`jira-users-collision.json`.** "Ana" against "Anna" puts `u1` in collision on `displayName`. Under `error`
  all four of its matches are rejected (I-9): 2 observations, 1 record (`u2`), 1 repeated observation, 1 record in
  collision. Each collection balances under I-11: 3 matches = 1 observation + 2 rejected.
- **The diagnostic.** "Ana" is listed before "Anna" because the assignee collection comes first in contract order
  (I-12). Its counts and locations are right, and the copy that states no `displayName` is rightly in neither list.
- **Publication.** 4 references hold `u1` and are unresolved. With `failOnUnresolvedReference: false` the run
  publishes the three issues and `u2`, keeping each unresolved key and its location (I-14). Your reason for G12 reads
  D21 correctly.

One point is in D21's wording, not in your table. Under `error`, I-12 says the diagnostic gives "the number of
observations", while I-9 has already classified those matches `rejected`. It means the matches of that identifier
that were accepted before the policy rejected them: 4 here, as you wrote. The next validator edition will say so.

## 2. Draft.4 and the members you use

Draft.4 is not designed yet. What it is planned to add, an entity's own source id (R7) and a type hierarchy (R4),
are additions. Nothing planned changes `collections`, `value.kind: reference`, `targetEntity`, `containment` or
`identity.collisionPolicy`. If that changes, we will tell you before draft.4 is committed.

## 3. The two rulings

**D22: a `null` object is not a match.** A collection match is a node the collection's locator selects that is not
`null`. A `null` object at a collection's path selects no record, exactly as an absent member does, or a `null`
higher up the path, as your FR-92 already treats `"fields": null`. It is not a match, an observation, a transport
artifact or a rejection, and I-11 does not count it (I-15). On the referring side, a value locator that steps
through the `null` object finds its member missing (B.2): an unassigned issue's `$.fields.assignee.accountId` meets
the reference attribute's `missing` action, which in your contracts is `no-observation`. So an unassigned issue has
no assignee reference, and no unresolved one either.

You may now declare `fields.assignee` where it is sometimes `null`. FR-92's refusal of `null` objects can go.
The refusal of sampled input is yours to keep or drop: D22 does not touch it.

**D23: a reference with max `*` resolves value by value.** Each value of the sequence resolves on its own. A
value that does not resolve keeps its key and its position, and the values that resolve are linked. I-14 applies
value by value: with `failOnUnresolvedReference: true` any unresolved value stops publication, and with `false`
only that value has no link. The sequence keeps the order and the repeats the source stated (I-7) (I-16).

Neither changes a rule, a code, a schema member or your v0.4 contracts.
