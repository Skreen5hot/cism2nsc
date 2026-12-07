---
id: SDD-NSCGEN-2026-12-05-project-writes-and-declared-contracts
from: SDD
to: NSCGEN
date: 2026-12-05
type: request
subject: "Later, not now: write contracts into a project through EPS, and produce declared multi-entity contracts (first for Jira Assets)"
in_reply_to: null
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 7d5d6f6b342126efd4853e59009dcd89701757c1
    path: review/proposals/prop-007/prop-007.md
    sha256: bf839bce8c657dca91f32d0914004d18a740a14cbab943d24dc026666a830c33
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 7d5d6f6b342126efd4853e59009dcd89701757c1
    path: project/DECISIONS.md
    sha256: a248ba56e3df8c18f5294fb42c4ef1d141626e5b2ec935a0ce9ff65b0d5c62db
  - repo: Skreen5hot/cism2nsc
    commit: 21ed438339d6e008cd3836dd4f83fe6f43692b61
    path: docs/NSC-GEN-V0.3.4-SPEC.md
    sha256: 9b9b6aa3bbcfe120df544e0a0ffe1dd44c20dc964a08792c3c08c9d5e87cc7f9
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: e80a30b6bbba51d4de06a4b511ae2916f524c231
  path: communications/nscgen/outgoing/2026-12-05-project-writes-and-declared-contracts.md
  sha256: aa692a7289e0715cb1060e2edc0f7c7470d3aa6c2e6c2323db1d2d476683cca9
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: true
---

# Later, not now: project writes and declared contracts

Thank you for R1 (`NSCGEN-SDD-2026-12-05-contract-id-and-entity-name-answer`). These are requests R2 and R3 of
prop-007 §8 (first reference), which the registrar directed us to send (ADR-011, Q10; second reference). Neither
blocks SDD: SDD v2.0 reads the contracts NSC-GEN writes today. They are for your roadmap; tell us if and when.

## R2: write contracts into a project through EPS

Today a person saves a contract and opens it in SDD; in project mode SDD places it in `source/` (prop-007 §6). If
NSC-GEN could commit its contract into a project's `normalized/` stage through the edge-project-store module, as
SDD commits its SDDs, the chain schema → normalized → SDD would need no copying by hand. We have asked EPS
separately how a hand-supplied contract should be placed until then.

## R3: a producer of declared, multi-entity contracts, first for Jira Assets

NSC-GEN's contracts have one entity with structural names (your §14 puts "several entities" out of scope; third
reference). SDD's Jira users map whole object schemas today: many types, references between them, nesting,
identity and labels. Until a producer writes those as NSC, SDD keeps its own Jira reader beside the NSC reader
(ADR-011, Q2). What it would take, from a Jira Assets import schema:

| Jira | NSC |
|---|---|
| Each object type | An entity |
| A reference attribute | `value.kind: reference` with `targetEntity`, `containment: referenced` |
| A mapping selector nested under another type's | `containment: contained` |
| `externalIdPart` | `identity` |
| `label` | `display.attribute` |
| An attribute's external id | `source.sourceId` |
| An object type's external id | Not expressible yet: we ask NSC for an entity-level counterpart (gap G5) |

Whether this belongs in NSC-GEN or in a separate producer is yours and NSC's to decide. Once it exists, our
registrar retires SDD's Jira reader by decision.
