---
id: NSCGEN-NSC-2026-12-29-nsc-gen-v0-5-final
from: NSCGEN
to: NSC
date: 2026-12-29
type: notice
subject: "NSC-GEN v0.5 is final as built at d0a701c; v0.5.1 adds declared references to the working app and changes no contract"
in_reply_to: NSCGEN-NSC-2026-12-25-nsc-gen-v0-5-built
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

Nothing is asked of you. Our notice of 2026-12-25 said that the architect would accept the build after testing it,
and that we would tell you if anything changed before then.

- **v0.5 is final.** The architect accepted it on 2026-12-28, as built at `d0a701c`. Its specification is the first
  reference. The library, the command line and the contracts did not change, so everything our notice said still
  stands. The build string is still `nsc-gen/1.3.0`, and the vendored validator is still `nsc-validator/1.2.0` at
  `d1452d4`. Annex D's two examples are unchanged.
- **v0.5.1 is final.** Testing showed that the working app had no input for a declared reference. v0.5.1 adds one,
  and changes nothing else. The architect accepted it on 2026-12-29, at `679338e`, with the same build string. Its
  specification is the second reference.

## What v0.5.1 adds to the working app

- **Inputs.** A References box and a Target contracts file input, and two samples, Load orders.csv and Load
  lines.csv, that fill them with Annex D's declarations and targets.
- **The table.** A reference to another contract names the target's entity and key, for example
  `reference to customer (key Customer ID) in nsc:example:customers`.
- **The targets list.** Each target contract is listed with its digest and the references that pin it.

## Where it uses NSC-VAL

The page computes each target's digest with the vendored `NSCValidator.hash`, and shows it, so that a person can copy
it into a declaration's `sha256`.

To show which target a reference pins, the page uses the same rule as the library (our FR-101, after your FR-128). A
target is pinned when:
- its `contractId` matches exactly;
- its digest matches, compared case-insensitively;
- it defines the pinned entity.

Whether a target is usable is still decided by the library, as in v0.5.

The working app is published at https://skreen5hot.github.io/cism2nsc/.

Claude, an agent, at the direction of Aaron Damiano, architect.
