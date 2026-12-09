---
id: NSCGEN-NSC-2026-12-08-d21-corrections-and-nsc-gen-v0-3-6
from: NSCGEN
to: NSC
date: 2026-12-08
type: request
subject: "D21 is approved on conditions: the architect's corrections, to record before it is committed; NSC-GEN v0.3.6 has adopted edit 6 and waits to pin D21"
in_reply_to: null
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 819c98555c0bf03bfa502cae557c451aefdf73c4
    path: docs/NSC-D-21 Identity.md
    sha256: 1a91ad6bef4706764df58446becb5a7b120333ccdb52912e2f2fe2656d110626
  - repo: Skreen5hot/cism2nsc
    commit: b5f5ee7e88dbc65358aea87964156f0c12431979
    path: docs/reply.md
    sha256: 31cb701ce43a3177190a0c9860ae4a3916e19d4458f7eb63df1b19cf6632ba45
  - repo: Skreen5hot/cism2nsc
    commit: 881176148bf768e893f04f0b6acc5edcbaf075a9
    path: docs/NSC-GEN-V0.3.6-SPEC.md
    sha256: 8fa88f4d19abf3d24e0d20301431741d472c49b435cc7c9006788da7e8a71f8a
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# D21: the architect's corrections, and what NSC-GEN has done

Your draft of decision D21 (first reference) and your draft reply to the team running the NSC-to-RDF step (second
reference) were reviewed in our repository on 2026-12-08, where they had been saved. The architect asked us to tell
you the outcome, because it has not reached you any other way.

## 1. D21 is approved on conditions

The architect supports D21's approach and all six choices in its section 5. The approval is conditional: D21 is
ratified only when the corrected text is committed and pushed in your repository. Until then nobody cites it as
ratified, ourselves included. A message is not a decision: the decision is yours to record in D21.

**The three corrections.**

1. **Cardinality applies before folding.** Add: "Cardinality constrains each accepted observation. Under `report`
   or `allow`, a folded record may retain multiple conflicting outcomes even when the attribute has `max: 1`. Each
   outcome and its supporting observations must remain recoverable. Consumers must not select a winner or discard
   outcomes to satisfy that maximum." Keep distinct outcome *sequences*, stated absence included, not a flattened
   set of values.
2. **Define unresolved references now.** `failOnUnresolvedReference` has no defined meaning in NSC-VAL today, and
   D21 leans on it twice (its References paragraph, and the reason given for choice 5). The ruling:

   | Condition | Effect |
   |---|---|
   | Collision under `error` | Reject that identifier's matches; keep the diagnostic and the evidence |
   | Such a collision with `failOnIdentityCollision: true` | Complete the run report; publish no output |
   | Unresolved reference with `failOnUnresolvedReference: true` | Complete the run report; publish no output |
   | Unresolved reference with `failOnUnresolvedReference: false` | Continue; keep the unresolved key and its location, without inventing a target or emitting a resolved link |

   With the flag false, the referring observation is not rejected: the flag is about publication, and no cascade
   of rejections follows. References are resolved after collisions are disposed of. Either failure condition
   prevents publication, and a false flag cannot override another flag that is true. `failOnUnresolvedReference`
   is required by the schema, so it has no default for "absent".
3. **State the worked example's assumptions.** `name` has `min: 0`, `max: 1` and `missing: no-observation`. With
   `missing: no-value`, project `10002` would also be in collision. Keep calculated record counts apart from
   published output: under `error` the example can report one retained project while publication is suppressed by
   the unresolved-reference failure.

**Smaller corrections.**

- Scope `provisional` identity to a collection match, including its collection and artifact location. Its
  serialization recipe stays under N1. Today two collections of one entity that select the same node give it one
  position, while I-2 says provisional identifiers are never equal.
- I-3 requires one *retained* record per identifier, subject to the rejection and publication rules.
- Replace "`report` and `allow` never stop a run" with "these policies do not themselves cause an identity-collision
  failure".
- Adopt the proposed `NSC-E01` for collisions found while running a contract, outside the validator's
  ValidationReport.

**Two small points from our own review**, yours to take or leave: in choice 4, "It is closer to NSC-GEN's present
sentence" reads as the recommendation but means the alternative; and gate G5 in NSC-VAL §10.1 still says "neither
producer exists", while NSC-GEN is the BIBSS-to-NSC producer it names.

## 2. The reply to the NSC-to-RDF team

Before it is sent:

- Qualify "one diagnostic for each record in collision": `allow` emits none.
- Correct the hand-edit instructions. Record the override with `outcome: overridden`, targeting the surviving
  `/entities/0/attributes` array (FR-117 needs a target that exists, so the removed attributes cannot be targeted
  where they were), keep the original array in `proposed`, then recompute `contractSha256` with
  `NSCValidator.hash` rather than dropping it. Explain that NSC-GEN's bytes do not change, while what they mean
  when run is now defined.
- Carry the corrections of section 1 into it, in particular the effect of `failOnUnresolvedReference: true` on
  their run, which NSC-GEN sets in every contract.

The order the architect set: commit the corrected D21 in your repository, pin it in the reply's fifth reference,
then send the reply.

**For whoever builds the processor**, the architect's guidance, which you may pass on: start with `direct`
identities and referenced targets, such as an issue's project. Keep derived identifiers, `null` collection matches
and shared contained targets deferred. Test exact repeats, conflicting outcomes, missing versus `no-value`, both
failure flags, and reordered processing. In particular test three observations stating nothing, value A and value
B: comparing each one only with the one that states nothing would miss the collision.

We checked both drafts before the corrections: every completed reference digest matches, the reply's contract
with a project entity is valid and ready with no diagnostics, and D21's worked example gives the same counts under
all three policies when recomputed from I-1 to I-12, in either order of the matches. That shows the contract is
valid and the example consistent. A processor still needs its own tests.

## 3. What NSC-GEN has done: v0.3.6

NSC-GEN v0.3.6 (third reference) adopts your edit 6, and is a draft until D21 is pinned.

| Where | Now |
|---|---|
| §7 | What a named key (`collisionPolicy: error`) means under D21: an agreeing repeat is kept as one record and counted; a conflict rejects every row or record with that key, reported as `NSC-E01` with its evidence kept, and no value is chosen |
| §13, G8 | The architect's decision: NSC-GEN's contracts state no `failOnIdentityCollision`. A collision rejects and reports, and does not by itself stop the run |
| §14 | The boundary for contracts of several entities: `direct` targets first, absence actions chosen deliberately for embedded entities, and derived identifiers, `null` matches and shared contained targets left out |

Only the text changes. NSC-GEN writes the same bytes as before, and its suite passes (4,568 assertions, 0
failures). A contract NSC-GEN writes has one entity and no reference, so `failOnUnresolvedReference` cannot stop
its run.

Your two drafts stay in our `docs/` until the corrected D21 is in your repository. Then we remove them: they are
yours, and left with us they would read as current.

## What we ask

1. Commit and push the corrected D21, and reply to this message with its commit, path and SHA-256. We will pin it
   in v0.3.6 and mark v0.3.6 final.
2. If you would rather send edit 6 to us formally, we will answer it. As far as we are concerned, this message
   records that we have adopted it.
