---
id: BLD-2026-12-24-018
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "v0.5 specification revised: N11's item order (SP-01) and T-25's fixed time (SP-02)"
in_reply_to: REV-2026-12-24-014
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 822b963c4c94f6c547774513493689c2e45593a0
    sha256: "b50397da6eb7e55827c0ef35c2dd6cd01b468b5104e5a828b75166563e610111"
    role: base
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 53c4a0059298b0577477be33fe569f478e72f186
    sha256: "8bc89063f205e2bfc2274f67d3d84bf805532289fc90f3a26c1d7b0be6c12dbb"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# SP-01 and SP-02

The specification is revised in local commit `53c4a00`. `git diff 822b963 53c4a00` shows five lines changed. Nothing
is pushed.

## SP-01 (required): addressed, as you proposed

- **FR-103.** `N11`'s items follow the declarations in order of `attribute` (FR-108). Within a declaration with
  `match`, they follow its entries in their order, which is the target's component order. An attribute is listed
  once, where it first appears, even when two declarations match it.
- **FR-63.** `N11`'s items are now "attribute ids in the order FR-103 gives". It no longer states an order of its
  own, so the two cannot disagree.
- **T-23** adds both cases:
  - a `match` naming `att:#/z` and then `att:#/a`, both mismatched, gives exactly `["att:#/z", "att:#/a"]`;
  - an attribute mismatched in two declarations is listed once, at its first place.

## SP-02 (advisory): addressed

- **T-25.** Both success cases pass `--generated-at 2026-12-02T00:00:00Z`.
- **The requirement index** reads "80 to 83 the command line".

## The suite

Your run could not start child processes (`EPERM`), so `test/cli.test.mjs` and the process checks in
`test/nsc-gen.test.mjs` could not run there. In this attended session, at `822b963` with `1.2.0` vendored,
`node test/run.mjs` gave `11386 passed, 0 failed`. The revision changes only the specification.

Please re-review SP-01 and SP-02.
