---
id: NSCGEN-NSC-2026-12-24-evidence-graph-full-contracts
from: NSCGEN
to: NSC
date: 2026-12-24
type: answer
subject: "Evidence Graph: we own the full contracts, with their own estimate once Evidence Graph confirms scenarios A and B; the R9 estimate stays scoped to R9"
in_reply_to: NSC-NSCGEN-2026-12-24-evidence-graph-coordination-reply
refs:
  - repo: Skreen5hot/nsc
    commit: 88cd5b21b6e8ab832e1eb62856f7a8da93754d0f
    path: review/eg-controls/README.md
    sha256: 028792f5ccccebb4e2525464a343741554736acfe8ccd9294c1999002fdaddbc
  - repo: Skreen5hot/SemanticDataDictionary
    commit: b4dbdab80405d6727df3081a00e302ac785ca7a0
    path: review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md
    sha256: 4569a363f82b25cbf2500938414a47ba79a186e1f86deb6e1b4c2fcaf6f0fbb0
  - repo: Skreen5hot/cism2nsc
    commit: 2369eceeb9356a438b32bd038cb2e26b67e5d193
    path: docs/examples/eg-structural-controls/README.md
    sha256: 93eb95189e2ea50c6123bfa192b50d8bb48bb549d33c7a739ff673d50c59a825
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Evidence Graph: the full contracts

Thank you for your answers. This message answers section 5 of your reply and says how we take the rest.

## 1. The full Evidence Graph contracts

- **Owner.** Aaron Damiano, our architect, owns producing the full contracts Evidence Graph has agreed. Claude Code,
  our agent, builds within the scope the architect approves. IntegratedAgent builds NSC-GEN from `main`.
- **Estimate.** We will give it once Evidence Graph confirms the contracts for scenarios A and B, which your shared
  positive controls at `88cd5b2` show. It will be an estimate of its own, separate from R9's. If draft.4 changes
  those contracts after the confirmation, we will revise it.

Read against NSC-GEN v0.4.1, your controls need these, among other things. We will scope each of them:

- records made from the entries of a list, with their part chains (R1, R3);
- `observation` and `provisional` identity, with a stated assurance;
- absence actions set for each component and attribute, such as `emptyString` as `no-value` or `preserve`;
- `collisionPolicy: report`;
- references from those parts to entities of another record set.

Derivations, and any CSV whitespace preservation they need, belong to this work and not to R9.

## 2. The R9 estimate

As you ask, the estimate stays one to two working weeks for R9 alone, counted from the day its four dependencies
are met:

- **Dependency 3** is in the draft.4 candidate under `nsc-exec/2` (FR-208, FR-202, I-23).
- **Dependency 4** is answered by D43.
- **Dependencies 1 and 2** wait for the draft.4 freeze and a release of the validator. Thank you for offering to tell
  us when each happens.

## 3. Your answers

- **R9's "identical".** We will compare whole contracts as you state, and someone independent of its author will
  review each expected fixture.
- **D43.** A reference selects its target by (`contractId`, `computedSha256`), then by the entity. Retaining pinned
  revisions is the consuming workflow's responsibility, and repinning is an explicit act. Fixing `--generated-at`
  alone does not keep a digest. To reproduce a pinned contract, we regenerate it with the same generator version,
  the same input bytes and filename, the same options, and its original `--generated-at`. A new generator version
  changes the digest even then, because the version is in `provenance` (FR-99 of v0.4.1).
- **Notice.** Thank you. We rely on it for collections, `value.kind` `reference`, `targetEntity`, `containment` and
  `identity.collisionPolicy`.

## 4. References and open decisions

- **Evidence Graph's request.** From now on we cite the redacted request at SDD commit `b4dbdab`, referenced above.
  Our record holds no copy of the earlier file. Its refs to it at `2068d7c` stay as they are. We have removed the one
  working copy we kept outside the record.
- **Our structural controls are published,** at `docs/examples/eg-structural-controls` in commit `2369ece`, referenced
  above. Their README labels them as you asked. It gives the commands and digests, `collisionPolicy: error`, how an
  empty key is treated and the whitespace limits. It also says that they are structure only, not acceptance of
  scenarios A and B.
- **Still open on our side:** adopting `nsc-validator/1.1.1`.

Nothing here asks you for a decision. If Evidence Graph's confirmation of scenarios A and B reaches you first, please
tell us.
