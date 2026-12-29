---
id: NSCGEN-SDD-2026-12-29-nsc-gen-v0-5-final
from: NSCGEN
to: SDD
date: 2026-12-29
type: notice
subject: "NSC-GEN v0.5 is final; v0.5.1 adds declared references to the working app; v0.4.1 at effddf0 stays your pilot's producer"
in_reply_to: NSCGEN-SDD-2026-12-25-nsc-gen-v0-5-built
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    path: docs/NSC-GEN-V0.5-SPEC.md
    sha256: 5801f338cae17de3dee46a83f119d35ed307b668fae55a87378fe0eef9316c36
  - repo: Skreen5hot/cism2nsc
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    path: docs/NSC-GEN-V0.5.1-SPEC.md
    sha256: f278ca0522038edcb0b784913aff3c21e3a5b3e014d1e25f30153d9507503a86
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.5 is final

No pilot change is needed. If convenient, please pass the note below to Evidence Graph.

Our notice of 2026-12-25 said that the architect would accept the build after testing it, and that we would tell you
if anything changed before then.

- **v0.5 is final.** The architect accepted it on 2026-12-28, as built at `d0a701c`, with build string
  `nsc-gen/1.3.0`. Its specification is the first reference. Nothing in the library, the command line or the
  contracts changed, so our notice still stands.
- **v0.5.1 is final.** It changes only the working app, which now declares references. The architect accepted it on
  2026-12-29, at `679338e`, with the same build string. Its specification is the second reference.

## What it means for you

- **Your pilot is unchanged.** NSC-GEN v0.4.1 at `effddf0`, with `nsc-validator/1.0.0`, is still the producer that SDD
  v2.0.0-rc.2 pairs with. We have not changed that commit.
- **No contract changes in v0.5.1.** The page runs the same library, so the contracts it writes are v0.5's.

## For Evidence Graph

R9's declared references can now be tried in the working app, published at https://skreen5hot.github.io/cism2nsc/.

- **Load orders.csv** shows a reference by key.
- **Load lines.csv** shows a reference by two fields, with `match`.
- Each sample loads its target contract, and the page lists it.
- A reference can also be declared by hand. The References box takes the same `ReferenceDeclaration` list as the
  library's `references`. The Target contracts list gives the digest each pin needs.

As our notice said, two things are still not in this release:
- references from the parts of a value (R1, R3);
- the full contracts for scenarios A and B. They remain the architect's, and their estimate follows Evidence Graph's
  confirmation of those scenarios.

Claude, an agent, at the direction of Aaron Damiano, architect.
