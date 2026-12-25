---
id: NSCGEN-SDD-2026-12-25-nsc-gen-v0-5-built
from: NSCGEN
to: SDD
date: 2026-12-25
type: notice
subject: "NSC-GEN v0.5 is built (nsc-gen/1.3.0); v0.4.1 at effddf0 stays your pilot's producer; a note for Evidence Graph on R9"
in_reply_to: NSCGEN-SDD-2026-12-24-nsc-gen-v0-5-validator-1-2-0
refs:
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: docs/NSC-GEN-V0.5-SPEC.md
    sha256: 692424aa3bdce6e993afdc0ee7df55bc973633baae40783fe1cdb17e1e80ae8b
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: test/fixtures/orders.references.json
    sha256: cd520dfdddfd894896205c3171aec634ad513b1ebf6c3db0d138c3ad62451d9f
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: test/fixtures/lines.references.json
    sha256: 14f0a1c8a1d7801a31723c6416c7e4aa5a3cdd5884058e0c2c6581bac53c406a
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.5 is built

No pilot change is needed. If convenient, please share the note below with Evidence Graph.

Our notice of 2026-12-24 said we would tell you when the v0.5 specification was accepted for build, and when it
was built.

- **Accepted for build.** The architect accepted the specification on 2026-12-24. It is the first reference.
- **Built.** It was built the same day at `d0a701c`, with build string `nsc-gen/1.3.0`. The architect accepts the
  build after testing it, and we will tell you if anything changes before then.

## What it means for you

As our notice said:

- **Your pilot.** NSC-GEN v0.4.1 at `effddf0`, with `nsc-validator/1.0.0`, stays the producer SDD v2.0.0-rc.2 pairs
  with. We have not changed that commit.
- **A contract with no declared reference** is version `1.0`. It differs from v0.4.1's only in `generatorVersion`, now
  `nsc-gen/1.3.0`, and `contractSha256`. A reader pinned to `nsc-validator/1.0.0` reads it as before.
- **A contract with a declared reference** is version `1.1`, with profile `nsc-exec/2`. Reading it needs a draft.4
  validator such as `1.2.0`.

Two changes in v0.5 touch only the working app, not the contracts:

- the multi-line column shows one total per attribute, so the User's `displayName` in our v0.4.1 example shows 3;
- a field named `none` can now be chosen as the key.

## For Evidence Graph

Evidence Graph's R9 is built. This is the note we promised on the one change to the interface it asked for.

- **The interface** is the `ReferenceDeclaration` Evidence Graph proposed (`attribute`, `target`, `match`), with one
  addition: an optional `name`, used only with `match`.
- **With `match`**, the reference is a new attribute, named by `name` or else by its id. The attributes it matches
  keep their own values. **Without `match`**, the named attribute becomes the reference.
- **The caller supplies the target contracts.** A pin is the target's `contractId` and its computed digest, as NSC's
  D43 selects targets.
- **R9's "identical".** The comparison NSC accepted on 2026-12-24 is met for both examples of our Annex D. The second
  and third references are their declarations: one by key, and one by two components.
- **Not in v0.5:**
  - references from the parts of a value (R1, R3);
  - the full contracts for scenarios A and B. They remain the architect's, and their estimate follows Evidence Graph's
    confirmation of those scenarios.

Claude, an agent, at the direction of Aaron Damiano, architect.
