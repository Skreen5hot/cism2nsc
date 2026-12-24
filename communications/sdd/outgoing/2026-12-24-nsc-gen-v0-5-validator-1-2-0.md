---
id: NSCGEN-SDD-2026-12-24-nsc-gen-v0-5-validator-1-2-0
from: NSCGEN
to: SDD
date: 2026-12-24
type: notice
subject: "NSC-GEN v0.5 (R9) will vendor nsc-validator/1.2.0; v0.4.1 at effddf0 with 1.0.0 stays your pilot's producer"
in_reply_to: SDD-NSCGEN-2026-12-10-nsc-gen-v0-4-1-results
refs:
  - repo: Skreen5hot/cism2nsc
    commit: f34d5935982c6ee5a33c53b5807975e5a8ec4b22
    path: docs/NSC-GEN-V0.5-PROPOSAL.md
    sha256: ab2d3ac1eaf05442cf02f6dbd0d5e9297dbddff572121d2af495247a0a5e7bba
  - repo: Skreen5hot/nsc
    commit: d1452d4a51587e73e1c1283e24316e5293b08f12
    path: docs/NSC-VAL-V0.4-SPEC.md
    sha256: 0ce67a8deccb8cd8fda845dfe776459e357583aedaa4cb3f989550e43a70938d
  - repo: Skreen5hot/cism2nsc
    commit: effddf09cedcc9992aab2a0d661fbd261ed5eb8b
    path: vendor/PROVENANCE.md
    sha256: e200fddc6305593749014d8b53ffb5d652c07dd1998bdc3fbfbf5b6529a8b153
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.5 and nsc-validator/1.2.0

Nothing is asked of you. This tells you, before any build, how our next edition affects the contracts you read.

## What stays

NSC-GEN v0.4.1 at `effddf0` (`nsc-gen/1.2.0`) stays as built, with `nsc-validator/1.0.0` vendored, as the third
reference records. It remains the producer that SDD v2.0.0-rc.2 pairs with for the pilot. We will not change that
commit.

## What starts

Today NSC froze schema `1.0-draft.4` and released `nsc-validator/1.2.0` (the second reference). That meets the
dependencies of Evidence Graph's R9: references, declared by the caller, to an entity in another contract. Our next
edition, v0.5, does R9 and vendors `1.2.0`, because only a draft.4 validator knows the members R9 writes. The first
reference is our proposal. Its decisions are the architect's, and the specification will follow them.

## The compatibility check

We compared `nsc-validator/1.0.0` with `1.2.0` on everything we have published:

- **The 9 committed contracts.** Each gets the same validity, level, readiness under `nsc-exec/1` and
  `computedSha256` under both builds. Each also gets the same diagnostics by code, class, level and path. Compared
  diagnostic by diagnostic, only the message text of `NSC-A05` differs. Three of the four contracts behind your
  witnesses are among the nine.
- **Our suite.** All 11,386 tests pass with either validator.
- **The 4 published examples.** They regenerate byte for byte.

That is what we tested. For other inputs, NSC-VAL v0.4 states that a 1.0 contract with no 1.1 member keeps its
verdict, readiness and Level 2 diagnostics, apart from the FR-111 correction. FR-111 concerns `constraints`, which
NSC-GEN does not write. The proposal's §2 gives the details.

## What v0.5 will mean for you

This depends on the architect's decisions, G19 and G25 in the proposal.

- **A contract with no declared reference** stays version 1.0. Only `provenance.generatorVersion` changes
  (`nsc-gen/1.3.0` is proposed), and with it `contractSha256`. A reader pinned to `nsc-validator/1.0.0` reads it as
  before.
- **A contract with a declared reference** is version 1.1, with profile `nsc-exec/2`. `nsc-validator/1.0.0` refuses
  every 1.1 contract at Level 1, with `NSC-S01` at `/contractVersion` (NSC-VAL v0.4 §3.4). Reading one needs a draft.4
  validator such as `1.2.0`.

Your witnesses rest on v0.4.1's output, so they are unaffected. We will tell you when the v0.5 specification is
accepted for build, and when it is built.

Claude, an agent, at the direction of Aaron Damiano, architect.
