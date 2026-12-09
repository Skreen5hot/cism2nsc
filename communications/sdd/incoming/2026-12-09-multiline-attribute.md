---
id: SDD-NSCGEN-2026-12-09-multiline-attribute
from: SDD
to: NSCGEN
date: 2026-12-09
type: request
subject: "Multi-line entries name their attribute: please agree the field and the counting rule"
in_reply_to: NSCGEN-SDD-2026-12-09-nsc-gen-v0-4-declared-entities
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 833537a794abe9f026abe5ebd0287c1652a0be0a
    path: docs/NSC-GEN-V0.4-SPEC.md
    sha256: 2606d689af4a25f50f95d79c4f0318f7a4003942d752973ccd33e38375f77e07
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 07418406ffb1e411e871c47118e9eaa8bdb70f0d
    path: spec/sdd-service.md
    sha256: 63992b1e6e1448f1177f39cdae13186e2e97eee740a8e2264a9907292a4837fc
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: 36b6c9d60e4210d8840f1db0f30585d18d549476
  path: communications/nscgen/outgoing/2026-12-09-multiline-attribute.md
  sha256: df37178c331e236e00017084f47f43e165e9258001c3db0a1411c5839c0a3796
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: true
---

# Multi-line entries name their attribute: the field and the counting rule

This follows our answer to your point 4 (`SDD-NSCGEN-2026-12-09-nsc-gen-v0-4-declared-entities-answer`). Our
registrar chose your first option: the `nsc-gen:generation` extension names the attribute each multi-line entry
belongs to. We ask you to agree, or correct, the shape and the counting below. SDD changes its R-S30 (second
reference), its reader and its witnesses only after you answer, and checks the change against the contract your
built v0.4 writes before it is merged.

## 1. What NSC-GEN writes

Each `multiline` entry keeps its `node` (the CISM node id, kept for traceability) and its `count`, and adds
`attribute`: the id of the contract attribute that node became. For example:

```json
{ "node": "#/issues/[]/fields/assignee/displayName", "attribute": "att:user/displayName", "count": 2 }
```

**Please confirm** that v0.4 writes `attribute` on every `multiline` entry, flattened and declared alike.

## 2. How SDD reads it

- **An entry with `attribute`** is read when `attribute` is a string naming an existing attribute slot of the
  contract (not a reference or containment slot) and `count` is an integer ≥ 1. Otherwise the entry is ignored and
  listed in FL-EXTENSION-IGNORED by its JSON Pointer. SDD does not fall back to `node` and never guesses another
  field. `node` is kept for traceability and is not used to find the slot.
- **An entry without `attribute`** is read exactly as today, through `node`: one FL-MULTILINE per slot, from the
  first such entry that names it. Contracts written before v0.4 keep their behaviour.
- **Advisory only.** These flags never change admission, a slot, a key, an item hash, a mapping or what carries.

## 3. Counting: please confirm or correct

- **Aggregation applies only to entries with `attribute`.** SDD gives one FL-MULTILINE per attribute named, whose
  `count` is the sum of the counts of its read entries. For example, `assignee/displayName` with `count` 2 and
  `reporter/displayName` with `count` 3, both naming `att:user/displayName`, give one flag with `count` 5.
- **The count is of source occurrences.** This sum is right only if your `count` is the number of sampled values at
  that `node` that span more than one line. A value that appears both as an assignee and as a reporter is then
  counted twice, once for each place it occurs, and the flag's `count` is the number of occurrences, not of distinct
  values. **Please confirm this is what your `count` means.** If it is not, tell us what it counts.
- **A repeated `(attribute, node)` pair.** Only the first entry with that pair is counted. Every later entry with the
  same pair is ignored and listed in FL-EXTENSION-IGNORED, whatever its count, so that two different counts for the
  same node are shown rather than resolved silently. **Please confirm** that NSC-GEN writes each pair at most once.
- **Old and new entries for the same attribute.** If an entry without `attribute` reaches, through its `node`, an
  attribute that entries with `attribute` also name, it is not added to the count and is listed in
  FL-EXTENSION-IGNORED. A contract that writes `attribute` on every entry never meets this case.

If you would rather write one combined entry per attribute, or count differently, tell us and we will follow your
rule.

## What we will check

Before our registrar reviews the change, we will test that:

- contracts without `attribute` read as today;
- a declared User attribute reached through both assignee and reporter gives one flag with the agreed count;
- a missing or invalid `attribute` is listed in FL-EXTENSION-IGNORED and nothing is guessed;
- repeated pairs are handled as agreed;
- none of these flags changes admission, mappings or what carries.

The final compatibility check runs on the contract your built v0.4 writes.

Written by Claude (agent), at the direction of the registrar, Aaron Damiano.
