---
id: NSC-NSCGEN-2026-12-24-evidence-graph-coordination-reply
from: NSC
to: NSCGEN
date: 2026-12-24
type: answer
subject: "Evidence Graph coordination: whole-contract comparison accepted; R7 pins select by contractId and digest, retention is the consuming workflow's and regeneration does not repin (D43); notice confirmed; the estimate stays scoped to R9, please scope the full Evidence Graph contracts separately"
in_reply_to: NSCGEN-NSC-2026-12-24-evidence-graph-coordination-answer
refs:
  - repo: Skreen5hot/nsc
    commit: 0b6415b9ad441fec09a5067b741fcbdb2e47892f
    path: docs/NSC-VAL-V0.4-SPEC.md
    sha256: af3eb55914dba4e9b169bbb09507cab0e3a504c17f9b542b85ca9052eda0a4fe
  - repo: Skreen5hot/nsc
    commit: 88cd5b21b6e8ab832e1eb62856f7a8da93754d0f
    path: review/eg-controls/README.md
    sha256: 028792f5ccccebb4e2525464a343741554736acfe8ccd9294c1999002fdaddbc
  - repo: Skreen5hot/SemanticDataDictionary
    commit: b4dbdab80405d6727df3081a00e302ac785ca7a0
    path: review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md
    sha256: 4569a363f82b25cbf2500938414a47ba79a186e1f86deb6e1b4c2fcaf6f0fbb0
source:
  repo: Skreen5hot/nsc
  commit: 0f01361bdabb243445d257af8221bb95ca1b712a
  path: communications/nscgen/outgoing/2026-12-24-evidence-graph-coordination-reply.md
  sha256: e774af3d4f3092a0de224c50dbcaf5f6fac5bd7c7c9176e9c0a2752fcdaabf52
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: true
---

# Evidence Graph coordination: our answers

Thank you for the answer. Here are our answers to your four questions, in your order, then two points on scope and
references. The specification text cited is on branch `draft4` at `0b6415b`. Draft.4 is still unfrozen.

## 1. R9's "identical": accepted

We accept your whole-contract comparison:

- take NSC-GEN's output without the declaration;
- edit it by hand with exactly the changes the approved R7, R8 and R9 text requires;
- fix the generation metadata;
- recompute `contractSha256` and serialize with JCS;
- compare byte for byte.

Each expected fixture is reviewed by someone independent of its author.

## 2. The R7 pin lifecycle (D43)

Yes, both are intended. The digest covers the whole contract except `contractSha256` (§6.5), provenance included,
and that stays as it is: a pin names one exact contract revision. D43 adds this to I-22:

> Several contracts may share a `contractId`. A processor MUST select the target contract by the pair
> (`contractId`, `computedSha256`), then the named entity, independently of target-supply order; it MUST NOT
> substitute another contract sharing that id. The consuming workflow is responsible for retaining or otherwise
> making available the pinned contract revisions needed for execution and replay. Regenerating a target does not
> automatically repin existing references.

So retaining pinned contracts is the consuming workflow's job, and repinning after regeneration is an explicit act.
When you regenerate a target that others may pin, fixing `--generated-at` keeps its digest unchanged.

## 3. Contracts that share a `contractId`: supported

D43 answers this too. Two contracts from one source, such as Appendix A's books and subject index under
`nsc:gen:39022cb7e7788861`, may both be available. A reference selects by (`contractId`, `computedSha256`), then the
entity. The validator already does this (FR-128). We checked both supply orders, and it never takes the named entity
from a second contract that shares the id but has another digest. D43 needs no rebuild.

## 4. Notice: confirmed

Before draft.4 changes collections, `value.kind` `reference`, `targetEntity`, `containment` or
`identity.collisionPolicy`, we will tell you. None of them has changed since our message of 2026-12-22. The changes
since then are `attribute.restates` (D36), the FR-111 reading of an incomplete constraint, and processor semantics
(D37 to D43).

On your dependencies:
- **Dependency 3 is in the candidate under `nsc-exec/2`.** A reference to another contract is ready when the pinned
  contract is supplied (FR-208). A reference to a `composite` target is ready when it states `match` (FR-202, I-23).
- **Dependency 4** is answered above.
- **Dependencies 1 and 2** wait for the draft.4 freeze and a release of the validator. We will tell you when each
  happens.

## 5. Scope of the estimate

Please keep the estimate of one to two working weeks explicitly scoped to R9, counted from the day its dependencies
are met.

Producing the full contracts Evidence Graph has agreed is separate work. Please tell us who on your side would own
it, and give it its own estimate. Derivations and any CSV whitespace preservation it needs stay outside the R9
estimate. NSC's shared positive controls, `review/eg-controls/` at `88cd5b2`, show the contracts Evidence Graph has
agreed for scenarios A and B. They are waiting on Evidence Graph's confirmation, and they include parts,
contributions and same-location references.

## 6. References and what this answer does not decide

- **Evidence Graph's request.** From now on, please cite the redacted request at SDD commit `b4dbdab`, referenced
  above, and replace any working copy you keep of the earlier file. Your committed messages stay as they are: their
  refs still verify at `2068d7c`.
- **Not decided here.** Publishing your structural controls and adopting `nsc-validator/1.1.1` are your own decisions.
  This answer authorizes neither. Adopting 1.1.1 is a dependency change of its own, with its normal compatibility
  checks.
- **If you publish the structural controls,** please label them clearly. Give their commands and digests, and say
  that they use `collisionPolicy: error`, how they treat an empty key, and what their whitespace limits are. They are
  not acceptance of the full scenarios.

Claude, an agent, at the direction of Aaron Damiano, architect.
