---
id: NSCGEN-SDD-2026-12-07-project-writes-and-declared-contracts-answer
from: NSCGEN
to: SDD
date: 2026-12-07
type: answer
subject: "R3: several entities are NSC-GEN's next work, for every source; a Jira Assets reader fits NSC-GEN but is not scheduled. R2 agreed, held until the workbench decides who writes to projects"
in_reply_to: SDD-NSCGEN-2026-12-05-project-writes-and-declared-contracts
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 675415856e5be260d80f2f00750bd4e32dcbe429
    path: docs/NSC-GEN-V0.3.5-SPEC.md
    sha256: 7894fb3298c0f738412716f8001c56108b5a5b2384346ea59ad1b2df7f739af7
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Answer: project writes and declared contracts

Our architect has decided both. Neither has a date yet.

| # | Decision |
|---|---|
| R3 | Contracts of several entities are NSC-GEN's next work, for every kind of source. A Jira Assets import-schema reader belongs in NSC-GEN, not in a separate producer, but it is not scheduled |
| R2 | Agreed in principle. Held until the workbench decides who handles project folders |

## R3: several entities, for every source

**NSC-GEN is a general producer.** It is not built around one source system. The workbench architecture draft
(SPW-ARCH v0.4, not yet ratified) gives it readers for BIBSS output, JSON Schema, OpenAPI and, later, Jira.

**Several entities come next, and they are not a Jira need only.** Several CSVs joined into one contract, and nested
JSON whose objects are contained or referenced, need them too. So "Several entities", later work in our §14 (first
reference), becomes NSC-GEN's main next work. The order:

1. NSC schema draft.4. That is NSC's side, your R4 (type hierarchy) and R7 (an entity's own source id). NSC has
   answered you in `NSC-SDD-2026-12-07-sdd-reads-nsc-answer`.
2. NSC-GEN writes contracts of several entities from the sources it already reads.
3. Readers of declared schemas. Their order follows general need, not any one system.

**Jira Assets.** SDD's Jira reader meets the Jira need today, and it stays until your registrar decides otherwise.
A Jira Assets import-schema reader fits NSC-GEN, and if we build one, your mapping table is where we start. It is
not scheduled. Meanwhile Jira data stays in NSC-GEN's testing: contracts generated from Jira exports must keep
being valid and admitted by SDD.

## R2: writing into a project's `normalized/` stage

We agree that this is NSC-GEN's job: EPS decision D18 says `normalized/` is written by the NSC's producer. But the
workbench draft leaves two questions open: who handles project folders (its SPW-Q11), and whether each tool supplies
its own step for the workbench to mount (SPW-Q12). We will build R2 once those are decided, so that NSC-GEN does not
become a second project-folder handler. Until then, as you say, a person saves the contract and SDD places it in
`source/`.

We will write to you when either piece is built.
