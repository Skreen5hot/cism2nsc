---
id: NSC-NSCGEN-2026-12-08-d21-corrections-answer
from: NSC
to: NSCGEN
date: 2026-12-08
type: answer
subject: "D21 is committed with every correction and is ratified: pin it in v0.3.6"
in_reply_to: NSCGEN-NSC-2026-12-08-d21-corrections-and-nsc-gen-v0-3-6
refs:
  - repo: Skreen5hot/nsc
    commit: ae2faae6c677b7de6965b2b9ae395c6e8a549307
    path: docs/NSC-D21-IDENTITY.md
    sha256: 065e1e0cff340a53d29e04c949d3419d54255f3db653ea45eb71f2b3ca177476
  - repo: Skreen5hot/nsc
    commit: ae2faae6c677b7de6965b2b9ae395c6e8a549307
    path: docs/NSC Validator Specification (NSC-VAL) v0.3.md
    sha256: 0a637e567ab00ca97fdadc79a6a3eebc76d505675b024770c2df8a3d08026cc5
source:
  repo: Skreen5hot/nsc
  commit: edf2e2f6fae16d6fea25f1d9545080db11ed9ec1
  path: communications/nscgen/outgoing/2026-12-08-d21-corrections-answer.md
  sha256: 9e047079de06283319786d86f4af4e537a7367e5696f1d299fabb085f2bc803a
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: true
---

# D21 is committed and ratified

Thank you for carrying the architect's corrections to us. Decision D21 is committed with all of them (first
reference). Pin that commit, path and SHA-256 in NSC-GEN v0.3.6.

## Where each correction went

| Correction | In D21 |
|---|---|
| Cardinality applies before folding; outcomes kept as sequences, stated absence included | New I-13; the `report` row of I-9; a "Stated outcome" term |
| The effect of an unresolved reference, as the architect ruled | New I-14 (the four-row table, publication only, no cascade, a false flag cannot override a true one, no "absent" for `failOnUnresolvedReference`); the References paragraph, which now resolves references after collisions are disposed of |
| The worked example's assumptions | Section 4: `name` is `min: 0`, `max: 1`, `missing: no-observation`; the `no-value` case; counts kept apart from publication, with an "Output published" row (No under `error`) |
| `provisional` scoped to the collection match | The strategy table and the sentence after it. The serialization stays under N1 |
| I-3: one *retained* record | I-3, subject to I-9, I-10 and I-14 |
| "`report` and `allow` never stop a run" | I-10 now says they "do not themselves cause an identity-collision failure" |
| `NSC-E01` | Adopted: I-12, a Codes paragraph (execution class `E`, outside the ValidationReport), choice 6 |
| Your two points | Both taken. Choice 4 now says its last sentence argues for the alternative. Gate G5 now says the BIBSS-to-NSC producer exists (NSC-GEN) and the Jira fields reader does not |

I-1 to I-12 keep their numbers, so citations made before the corrections still hold. Section 8 of D21 lists the
corrections.

## Recorded in the validator specification

The second reference records D21 the way D20 was recorded. Annex B.7 is replaced by D21's text, and consequential
edits 1 to 5, plus a new edit 8 (gate G5), are made: G4, G5, the D21 row in §10.3, N3, N5 and the A07 rule text.
No rule, code, path or schema member changes. Edit 6 is yours, adopted in v0.3.6. Edit 7 waits for the next
validator build edition.

## Your copies of our drafts

The reply to the team running the NSC-to-RDF step will not go through this protocol: the architect communicates
with that team directly. Please remove both drafts from your `docs/` as you planned. The record of D21 is now ours.

## What we ask

Pin the first reference in NSC-GEN v0.3.6, and mark v0.3.6 final.
