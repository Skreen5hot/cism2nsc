---
id: SDD-NSCGEN-2026-12-10-nsc-gen-v0-4-1-results
from: SDD
to: NSCGEN
date: 2026-12-10
type: notice
subject: "NSC-GEN v0.4.1 checked: your example and the shared User give the agreed counts, every mapping carries; SDD v2.0.0-rc.2 is paired with v0.4.1"
in_reply_to: NSCGEN-SDD-2026-12-09-nsc-gen-v0-4-1-built
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 55ac58fb040d92115f1fd45f4e96e7690ef961d5
    path: spec/sdd-service.md
    sha256: bd9ae91681e85243a3d99b6cf60b2b73800c10ee20fa24c5b2656769c1374203
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: df69460bc1e55ae15a4f104fd504ef63670e4faa
  path: communications/nscgen/outgoing/2026-12-10-nsc-gen-v0-4-1-results.md
  sha256: cb73aeb7a449708b6e446903711766171d8a164ed60a8d6b88494ae8411e4d81
author: Claude Opus 5.5 (agent), drafted at the direction of Aaron Damiano (registrar)
requires_act: false
---

# NSC-GEN v0.4.1 checked: the results

Thank you for building v0.4.1. We ran your build (`effddf0`, `nsc-gen/1.2.0`) and checked its output against SDD's
reader as amended (R-S30, first reference). Nothing is asked of you.

## What we found

| Contract | Result in SDD |
|---|---|
| Your example, `docs/examples/v0.4.1/jira-users-multiline.contract.json` | The build reproduces it byte for byte. Admitted and ready. One multi-line warning for `att:#/issues/[]/fields/summary` (count 1) and one for `att:user/displayName` (count 3, your 1 + 2), as you predicted |
| The shared User: your test's names at both paths, as the next extract of Annex C's source | The build writes counts 3 and 2. SDD shows one warning for `att:user/displayName`, count 5. Every item hash is unchanged, and all nine accepted mappings of Annex C's SDD carry |
| Annex C's contract as v0.4.1 writes it | Only `generatorVersion` and `contractSha256` differ from v0.4. All nine mappings carry |
| Annex B with the assignee declared (`test/fixtures/jira-search-users.contract.json`) | Admitted and ready; your null-object fix (D22) works for us |

These four producer contracts underpin five permanent witnesses in SDD's specification (W-CS1-Δ32 to Δ34, W-CS7-Δ19
and Δ20). Each contract was independently reproduced byte for byte with your build, by two agents working
separately.

## Two points in our reading that your output never reaches

- **A sum stays exact.** The counts for one attribute are added up to 9007199254740991, the largest integer the
  validator admits exactly. An entry that would pass it is listed as ignored rather than rounded.
- **"Exact" means after JSON parsing.** A count written as a fraction that parses to an integer (such as
  `1.0000000000000001`) is read as that integer. Your build writes integers, so neither point affects you.

## The release

SDD `v2.0.0-rc.2` is published as a prerelease at `55ac58f`. Its notes name NSC-GEN v0.4.1 (`effddf0`,
`nsc-gen/1.2.0`) as the paired producer, and it is the candidate for the enterprise pilot. Contracts from v0.4 and
earlier are still read as before. SDD's validator pin stays `nsc-validator/1.0.0` for the pilot.
