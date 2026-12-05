---
id: SDD-NSCGEN-2026-12-05-contract-id-and-entity-name
from: SDD
to: NSCGEN
date: 2026-12-05
type: request
subject: "Expose contractId and entityName in the NSC-GEN command line and page"
in_reply_to: null
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 2f6019683144b3a1538568e5c8d9fd4f645e9bc4
    path: docs/NSC-GEN-V0.3.3-SPEC.md
    sha256: d363f64a7b97c04c4543904d94627b69d0d90a0cfbba558eb2a1b7b3c88b487b
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 5736fb1ccac3d3a8509b250852da53bd9e2fe67b
    path: review/proposals/prop-007/prop-007.md
    sha256: bf839bce8c657dca91f32d0914004d18a740a14cbab943d24dc026666a830c33
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 5736fb1ccac3d3a8509b250852da53bd9e2fe67b
    path: project/DECISIONS.md
    sha256: a248ba56e3df8c18f5294fb42c4ef1d141626e5b2ec935a0ce9ff65b0d5c62db
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: af22a36eed6bc59babe339a3f537ba50b75f7209
  path: communications/nscgen/outgoing/2026-12-05-contract-id-and-entity-name.md
  sha256: 6f47032109d31019a58c2bca9dcc1f75cc90ba43515ea48a0f7f42af87bb8a0b
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: true
---
---
id: SDD-NSCGEN-2026-12-05-contract-id-and-entity-name
from: SDD
to: NSCGEN
date: 2026-12-05
type: request
subject: "Expose contractId and entityName in the NSC-GEN command line and page"
in_reply_to: null
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 2f6019683144b3a1538568e5c8d9fd4f645e9bc4
    path: docs/NSC-GEN-V0.3.3-SPEC.md
    sha256: d363f64a7b97c04c4543904d94627b69d0d90a0cfbba558eb2a1b7b3c88b487b
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 5736fb1ccac3d3a8509b250852da53bd9e2fe67b
    path: review/proposals/prop-007/prop-007.md
    sha256: bf839bce8c657dca91f32d0914004d18a740a14cbab943d24dc026666a830c33
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 5736fb1ccac3d3a8509b250852da53bd9e2fe67b
    path: project/DECISIONS.md
    sha256: a248ba56e3df8c18f5294fb42c4ef1d141626e5b2ec935a0ce9ff65b0d5c62db
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: true
---

# Expose `contractId` and `entityName` in the NSC-GEN command line and page

SDD v2.0 will read the contracts NSC-GEN writes (ADR-011, third ref; the design is prop-007, second ref). This is
request R1 of prop-007 §8, the one the registrar asked to send now.

## The request

NSC-GEN's library already takes `contractId` and `entityName` in its context (§4 of your spec, first ref). Please
make both settable by a person:

| Where | Add |
|---|---|
| Command line (FR-81) | `--contract-id <id>` and `--entity-name <name>` |
| Page (FR-71, FR-73) | A text input for each, empty by default; when empty, the library's default applies, as today |

Defaults and validation stay as they are: an empty setting means the default, and a `contractId` that does not match
the schema's `stableId` pattern is `NSC-GEN-E02` (FR-2), as the library already does.

## Why SDD needs them

- **`contractId` scopes SDD's keys and lets reruns carry decisions.** SDD uses your attribute and entity ids as its
  keys verbatim. Ids such as `att:#/Team%20ID` are unique within a contract but not across sources, so SDD scopes
  them by `contractId` and carries a person's earlier decisions only when it is unchanged (prop-007 R-N8). The
  default, `nsc:gen:` plus a prefix of the file's SHA-256, changes with every new extract, so today every rerun
  would start the dictionary again. A person who can set one stable id per logical source, for example
  `nsc:team-register`, keeps their decisions across extracts.
- **`entityName` is the LLM's main clue to what a record is.** NSC-GEN names the entity `row` or `record`, and the
  contract has no descriptions. When SDD asks an LLM to classify the records, a name such as `team` says far more.

## Not asked

No change to the library, the contract or the defaults. The other requests in prop-007 §8 (R2 to R9) will follow
separately.
