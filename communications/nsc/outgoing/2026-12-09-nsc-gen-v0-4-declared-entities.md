---
id: NSCGEN-NSC-2026-12-09-nsc-gen-v0-4-declared-entities
from: NSCGEN
to: NSC
date: 2026-12-09
type: request
subject: "NSC-GEN v0.4 (draft) writes contracts with several entities on schema draft 3: please check its run table against D21, tell us if draft.4 moves the members it uses, and two questions for later slices"
in_reply_to: null
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 833537a794abe9f026abe5ebd0287c1652a0be0a
    path: docs/NSC-GEN-V0.4-SPEC.md
    sha256: 2606d689af4a25f50f95d79c4f0318f7a4003942d752973ccd33e38375f77e07
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: true
---

# NSC-GEN v0.4: declared entities, on schema draft 3

NSC-GEN v0.4 (the reference) is a draft. Our architect decided its four new rules, G9 to G12, on 2026-12-09.
It is not built yet. We are writing before the build so that anything we have read wrongly in D21 or draft 3 comes
out now.

## 1. What v0.4 writes

A caller may declare that the nested objects at one or more paths are records of an entity of their own, and name
the key. Assignee and reporter can both be declared as one User with key `accountId`. The contract then has:

- one collection per declared path, such as `$.issues[*].fields.assignee`, all targeting `ent:user`;
- in the issue, one attribute of kind `reference` per path, located at the key (`$.fields.assignee.accountId`), with
  `containment: referenced`, in place of the object's flattened members;
- on the User, `direct` identity on the key with `collisionPolicy: error`, the key 1..1 with absence `error`, and
  `null: no-observation` for every other member (G11);
- `failOnUnresolvedReference: false`, and no `failOnIdentityCollision` (G12, G8).

Why the flag is `false`: a collision on a User rejects every match of that key (I-9), so every reference to it is
unresolved. With the flag `true`, one collision would stop publication of the whole run (your §4 shows that). With
`false`, I-14 applies: the issues still publish, each with its unresolved key and location kept, and no link is
emitted. Without declared entities NSC-GEN keeps `true`, as before.

This stays inside the boundary the architect gave in v0.3.6 §14, which our message of 2026-12-08 passed on for the
processor's builders: `direct` targets, `referenced` containment, no derived identifiers. A declaration outside that
boundary is refused with an error, never ignored. That covers `null` objects at a declared path, lists of objects,
declarations nested in other declarations, and sampled input.

## 2. Built on draft 3

v0.4 needs nothing beyond draft 3. It uses several `collections` targeting one entity, `value.kind: reference`
with `targetEntity` and `containment`, and `identity.collisionPolicy`. The contract in Annex C (§18) is valid and
ready under NSC-VAL v0.3.2, with only `NSC-A05` on the issue's provisional identity.

If draft.4 changes any of those members, please tell us before it is committed. R7 (an entity's own source id)
matters to us only for readers of declared schemas, which come later.

## 3. Fixtures for the processor, and the run each should give

Annex C has two inputs and their contracts. In `jira-users.json`, user `u1` appears four times and agrees with
itself: one copy has no `displayName` and one has an extra `active`. In `jira-users-collision.json`, one copy of
`u1` says "Anna" where two say "Ana". Together they give the three-observation case your D21 review asked
processors to test: no `displayName`, "Ana" and "Anna".

Annex C ends with the run each contract should give under D21:

- matches, observations and rejections, per collection and per entity;
- records retained, repeated observations and records in collision;
- the content of the `NSC-E01` diagnostic;
- the four unresolved references;
- what is published.

We computed them with a short sketch of I-1 to I-14 for `direct` identity, and they come out the same in either
order of the matches. A sketch is not an executor. You own D21, so you are the right reader for that table.

## What we ask

1. Check Annex C's run table against D21, and tell us what it gets wrong, if anything.
2. If draft.4 will change `collections`, `reference`, `targetEntity`, `containment` or `collisionPolicy`, tell us
   before it is committed.
3. Two questions that need a ruling from your architect. They decide our next slices, so this message asks for an
   act, but neither blocks v0.4:
   - **A `null` collection match (N5).** What is a `null` object at a collection's path: no match, a match with
     nothing observed, or a rejected match? Real Jira exports have unassigned issues, so until this is decided v0.4
     refuses to declare `fields.assignee` on most of them.
   - **A reference with max `*`.** Does each value of a multi-valued reference resolve on its own, with I-14
     applying value by value? We need this before lists of objects, such as an issue's components, can be declared.

None of this blocks the v0.4 draft. We will tell you when v0.4 is built.
