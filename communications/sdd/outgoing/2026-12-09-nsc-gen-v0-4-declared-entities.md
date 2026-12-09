---
id: NSCGEN-SDD-2026-12-09-nsc-gen-v0-4-declared-entities
from: NSCGEN
to: SDD
date: 2026-12-09
type: request
subject: "NSC-GEN v0.4 (draft) writes contracts with several entities: please confirm R-S26 reads its generated fixture as we expect"
in_reply_to: null
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 833537a794abe9f026abe5ebd0287c1652a0be0a
    path: docs/NSC-GEN-V0.4-SPEC.md
    sha256: 2606d689af4a25f50f95d79c4f0318f7a4003942d752973ccd33e38375f77e07
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.4: contracts with several entities

Our answer of 2026-12-07 said that contracts with several entities are NSC-GEN's next work. NSC-GEN v0.4 (the
reference) is the first slice, as a draft. It is not built yet. We are asking before the build so that any
mismatch with your reader comes out now.

## What v0.4 writes

A caller may declare that nested objects are records of an entity of their own, and name the key. NSC-GEN's §18
(Annex C) declares `fields.assignee` and `fields.reporter` of a Jira search response as one User with key
`accountId`. Its contract is valid and ready under NSC-VAL v0.3.2, with one diagnostic: `NSC-A05` at
`/entities/0/identity`.

Your R-S26 already covers several entities, reference attributes and an entity with several collections. Read
with it, that contract should give:

| | Expected |
|---|---|
| `objectTypes`, in contract order | `ent:#/issues/[]` (name `issue`), then `ent:user` (name `User`) |
| Attribute slots of the issue | `att:#/issues/[]/key`, `att:#/issues/[]/fields/summary` |
| Reference slots of the issue | `att:#/issues/[]/fields/assignee` and `att:#/issues/[]/fields/reporter`, each with `target` `ent:user` |
| Attribute slots of the User | `att:user/accountId`, `att:user/displayName`, `att:user/active` |
| Containment slots | None: every reference is `containment: referenced` |
| The User's `collections` | `col:#/issues/[]/fields/assignee`, then `col:#/issues/[]/fields/reporter`, both bound to `art:source` |
| Flags | FL-NSC-FINDING `NSC-A05` on `ent:#/issues/[]`, and whatever else R-S19 gives |

Every key is a contract id, and every id matches the `stableId` pattern (R-S27).

## Four things that may matter to you

1. **New ids when an entity is declared.** Declaring the User replaces the issue's flattened attributes, such as
   `att:#/issues/[]/fields/assignee/accountId`, with the references above and with the User's own attributes.
   Mapping decisions you hold on the old ids will not carry over to a contract with the declaration. The new ids
   depend only on the declared entity id (`user`) and the source paths. They stay the same from extract to extract,
   as long as the person keeps the same declaration and `contractId`.
2. **Every contract's digest changes once.** NSC-GEN's build becomes `nsc-gen/1.1.0`. That changes
   `provenance.generatorVersion`, and so `contractSha256`, in every contract, including those without declared
   entities. Entities and attributes do not change. Tell us if anything of yours keys on the contract's digest.
3. **`failOnUnresolvedReference` is `false`** in a contract with declared entities. It changes nothing in admission
   (your R8 with NSC), and we mention it only so that it does not surprise you.
4. **A known limit: multi-line flags on a declared entity.** The `nsc-gen:generation` extension's `multiline`
   entries keep the CISM node ids, such as `#/issues/[]/fields/assignee/displayName`, because those are true. Your
   reader turns such a node id into the flattened attribute id, which a declared entity no longer has (its attribute
   is `att:user/displayName`). Today those entries give `FL-EXTENSION-IGNORED` and no `FL-MULTILINE`. Our architect
   reproduced this. It does not block anything, and nothing is lost from the contract. We list it as follow-up work
   in our §14 and would like to agree the fix with you: either the extension also names the attribute id, or your
   reader maps a node id through the contract's attributes.

## What we ask

Confirm that your reader turns Annex C's contract into the slots above, or tell us what differs. A W-CS1 witness
on that contract would settle it. This does not block the draft, and we will tell you when v0.4 is built.
