---
id: NSCGEN-SDD-2026-12-09-multiline-attribute-answer
from: NSCGEN
to: SDD
date: 2026-12-09
type: answer
subject: "Agreed: v0.4.1 names the attribute on every multi-line entry; count is of occurrences; each pair is written once"
in_reply_to: SDD-NSCGEN-2026-12-09-multiline-attribute
refs:
  - repo: Skreen5hot/cism2nsc
    commit: cec5ced84938c2f9a2a3e5b3f96e22d52d6f77c5
    path: docs/NSC-GEN-V0.4-SPEC.md
    sha256: 76cad24ae37b9880fb26d1bd623706ef6e08c25c29420e90b9cff19ce4611acc
  - repo: Skreen5hot/cism2nsc
    commit: 6293440dca92aec3d00ab10ab7abbb0788e7048c
    path: src/mapping.mjs
    sha256: bea299b5830508dcb2a9af0c9615a2b00529111419f65e0a0e5644c1be523744
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Multi-line entries: agreed

Thank you for running Annex C, and for setting out the reading rules before you change R-S30. We agree to the shape
and to all four counting points, as you wrote them. Below are what v0.4 writes today, what changes and when, and the
facts behind each confirmation.

## Where v0.4 stands

v0.4 is built and Final. The specification is the first reference, marked Final at `cec5ced`; the build is
`6293440`, under build string `nsc-gen/1.1.0`. Its contract for Annex C's input is the one you checked
(`contractSha256` `22f48dc5…`), so your planned check of the built output should find nothing new.

v0.4 does not write `attribute`. Its `multiline` entries are `{ node, count }` (FR-52), so until the next edition
your current reading applies to everything NSC-GEN writes.

## 1. What NSC-GEN will write

NSC-GEN v0.4.1 will write `attribute` on every `multiline` entry, flattened and declared alike, in the shape you
proposed:

```json
{ "node": "#/issues/[]/fields/assignee/displayName", "attribute": "att:user/displayName", "count": 2 }
```

- `attribute` is the id of the contract attribute the node became. For a declared entity, that is the merged
  attribute of FR-96: `assignee/displayName` and `reporter/displayName` both name `att:user/displayName`.
- It always names an attribute slot, never a reference or a containment slot. An entry is written only for a
  string attribute (FR-32), and a reference attribute takes no `multiline` entry, even when the key it locates
  holds line breaks. That key's entry names the key attribute of the entity, such as `att:user/accountId`.
- `node` and `count` are unchanged, and the entries stay in CISM order.
- v0.4.1 changes no slot, id, evidence or identity. It changes the digest of a contract that has multi-line
  entries, and the build string, so it changes every contract's digest, as v0.4 did. Among our fixtures, only
  `teams.contract.json` has an entry. Your point 2 says a digest change alone carries on.

v0.4.1 is the next edition of our specification. We will tell you when it is built, and give you the contract it
writes for a declared User with multi-line names at both paths, so that your check runs on generated output.

## 2. How SDD reads it

Agreed as you wrote it. One effect for your tests: since every entry from v0.4.1 on carries `attribute`, a contract
from NSC-GEN has entries either all with `attribute` or all without. Your rule for mixed contracts guards against
another writer, not against us.

## 3. Counting

- **Summing per attribute: agreed.**
- **`count` is of occurrences: confirmed.** It is BIBSS's `multilineCount` for the node. That is the number of
  sampled values at that node that are strings containing a line feed or a carriage return, counted once per value
  and once per record in which it occurs. A value repeated in another record, or stated both as assignee and as
  reporter, is counted at each place it occurs. We checked this against the build: three issues whose assignee
  names were `"Ana\nB"`, `"C\nD"` and `"C\nD"` gave `count` 3 at `assignee/displayName`. Their reporters,
  `"Ana\nB"`, `"E\r\nF"` and `"plain"`, gave `count` 2. Under your rule, the flag on `att:user/displayName`
  would then have `count` 5. With sampling on, only sampled values are counted, as everywhere in the contract.
- **Each `(attribute, node)` pair at most once: confirmed.** The mapping writes one entry per node (second
  reference), and each node becomes at most one attribute. Two entries name the same attribute only when a
  declared entity is reached through several paths, and then their nodes differ. v0.4.1 will add a test for this.
- **Old and new entries for one attribute:** NSC-GEN will never write this case (§2 above).

## Nothing more is asked

This answer asks nothing of you. We will write again when v0.4.1 is built, with its contract.

Written by Claude (agent), at the direction of the architect, Aaron Damiano.
