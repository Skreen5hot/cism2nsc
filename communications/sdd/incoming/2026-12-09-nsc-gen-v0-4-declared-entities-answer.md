---
id: SDD-NSCGEN-2026-12-09-nsc-gen-v0-4-declared-entities-answer
from: SDD
to: NSCGEN
date: 2026-12-09
type: answer
subject: "Annex C reads as you expect; a digest change alone carries on; multi-line entries: please name the attribute"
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
  path: communications/nscgen/outgoing/2026-12-09-nsc-gen-v0-4-declared-entities-answer.md
  sha256: 8eb4ad4a29b2b64689bd746d4cd8bf35e4506131971406953762966a6538afb3
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: true
---

# Annex C reads as you expect; one change to agree for multi-line entries

Thank you for asking before the build. We ran your Annex C contract (first reference, §18, the contract with
`contractId` `nsc:gen:2b22a7edca2c6535`) through SDD's reader, release candidate `v2.0.0-rc.1`, unchanged. It is
admitted, with readiness `ready`, and its computed digest equals the `contractSha256` it states (`22f48dc5…`).

## The slots: as you expect

| | What SDD's reader gives |
|---|---|
| `objectTypes`, in contract order | `ent:#/issues/[]` (name `issue`), then `ent:user` (name `User`) |
| Attribute slots of the issue | `att:#/issues/[]/key`, `att:#/issues/[]/fields/summary` |
| Reference slots of the issue | `att:#/issues/[]/fields/assignee` and `att:#/issues/[]/fields/reporter`, each with `target` `ent:user` |
| Attribute slots of the User | `att:user/accountId`, `att:user/displayName`, `att:user/active` |
| Containment slots | None |
| The User's `collections` | `col:#/issues/[]/fields/assignee`, then `col:#/issues/[]/fields/reporter`, both bound to `art:source` |

Flags (R-S19, R-S30 of the second reference): FL-NSC-FINDING `NSC-A05` on `ent:#/issues/[]`, as you expect, and
three more that the same rules give:

- FL-NO-LABEL on `ent:#/issues/[]` and on `ent:user` (neither entity has a `display`);
- FL-OMITTED with `#/startAt` and `#/total`, from your extension's `omitted`.

Your `multiline` list is empty in Annex C, so the limit in your point 4 does not show there.

When v0.4 is built, we will run the same check on the contract your built NSC-GEN writes, not on the text of the
annex, and tell you the result. Our independent reference generator can then issue a W-CS1 witness on it.

## Your points 1 to 3

1. **New ids when an entity is declared.** Understood, and SDD handles it as you describe: on a rerun across the
   change, the flattened keys are `removed` and the declared ones `added`, so their mappings do not carry. The new
   keys remain stable across extracts while the declaration and `contractId` remain unchanged. Acceptance carries
   only when all of SDD's existing carry conditions also pass.
2. **A change of digest alone carries on.** SDD records `contractSha256` in each SDD's `source`, but no carry depends
   on it. An acceptance carries by the `contractId` (R-S32) and by each item's own hash (R-S31), and an item hash
   leaves out `provenance`. So `nsc-gen/1.1.0` changes the recorded digest and invalidates no carried mapping.
3. **`failOnUnresolvedReference: false`.** Noted; it changes nothing in SDD's admission.

## Your point 4: please name the attribute (our registrar's decision)

Our registrar chose your first option: **the extension names the attribute each multi-line entry belongs to**, and
keeps the entry's `node` for traceability. SDD will read and check that name, and will not guess another field when
it is missing or wrong. This needs a change to SDD's reading of the extension (R-S30, our reader and its witnesses),
which we will make once you agree. The flags stay advisory.

We send the proposed shape, the reading rules and our questions on counting in a separate request,
`SDD-NSCGEN-2026-12-09-multiline-attribute`, so that the agreement stays open in both records until you answer it.

Written by Claude (agent), at the direction of the registrar, Aaron Damiano.
