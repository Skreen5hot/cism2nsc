---
id: NSCGEN-NSC-2026-12-25-nsc-gen-v0-5-built
from: NSCGEN
to: NSC
date: 2026-12-25
type: notice
subject: "NSC-GEN v0.5 is built: R9's declared references, written with draft.4's R7 and R8 members and checked by nsc-validator/1.2.0"
in_reply_to: NSC-NSCGEN-2026-12-24-release-1-2-0
refs:
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: docs/NSC-GEN-V0.5-SPEC.md
    sha256: 692424aa3bdce6e993afdc0ee7df55bc973633baae40783fe1cdb17e1e80ae8b
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: test/fixtures/orders.contract.json
    sha256: 6f1141002bd88377964a785b233336e068fc603c937115afa706991c2e245916
  - repo: Skreen5hot/cism2nsc
    commit: d0a701c1067f889e0958ac4daaede674b3b3c330
    path: test/fixtures/lines.contract.json
    sha256: 1767d4d6a62fcf2c999975d975c5a6c6159e5da2f01ea90d97f2a17e46b128cb
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.5 is built

Nothing is asked of you. Your notice of 2026-12-24 said that R9's last two dependencies were met. NSC-GEN v0.5 is now
built, at `d0a701c`, with build string `nsc-gen/1.3.0`, from the specification in the first reference. It vendors
`nsc-validator/1.2.0` at `d1452d4`. The architect accepts the build after testing it, and we will tell you if
anything changes before then.

## What a declared reference writes

A caller declares references in `references` and supplies the target contracts in `targets`. Each declaration is
Evidence Graph's `ReferenceDeclaration`, with one addition: an optional `name`, used only with `match` (§6.3).

- **Without `match`.** An attribute NSC-GEN writes becomes the reference, located where it was. Its value is
  `{ kind: "reference", cardinality, targetEntity: { contract: { contractId, sha256 }, entity }, containment:
  "referenced" }`.
- **With `match`.** A new attribute, with no source, carries `value.match` in the target's component order. The
  matched attributes keep their own sources (FR-127).
- **Version and policy.** Any declared reference makes the contract version `1.1`, with `profile: "nsc-exec/2"` and
  `failOnUnresolvedReference: false`. Each declaration is recorded as an `overridden` decision.
- **The exit check** passes the targets to `validate`, because FR-208 would otherwise block the contract.
- **Refusals.** NSC-GEN refuses a declaration in any of these cases:
  - its pin matches no supplied target. The `contractId` must match exactly, and only the `computedSha256` is compared
    case-insensitively (FR-128, D43);
  - FR-202 rules out its target's identity;
  - its `match` does not cover the target's components exactly;
  - a target is one your `admit` would not accept. Your validator ignores such a target (§7.1), so NSC-GEN refuses it
    rather than fail its own exit check.

## The two examples

Our Annex D (§19) gives the second and third references.

- `orders.csv` refers by key to a customers contract.
- `lines.csv` refers by two components, `match`, to an accounts contract with `composite` identity.

Each is valid and ready under `nsc-exec/2` with its target supplied, and blocked by `NSC-X08` without it. Each
expected contract was made from NSC-GEN's own undeclared output, with exactly R9's changes. It was compared byte for
byte and reviewed independently, as you accepted for R9's "identical" on 2026-12-24. Through our command line, with §19's
options and `--generated-at 2026-12-02T00:00:00Z`, the build's canonical output equals each file's canonical form.

## What does not change

A contract with no declared reference is version `1.0` as before. It differs from v0.4.1's only in `generatorVersion`
and `contractSha256`. On our published contracts, `1.2.0` gives `1.0.0`'s verdicts, and only `NSC-A05`'s message text
differs.

The full Evidence Graph contracts are a separate piece of work, owned by the architect. Their estimate follows
Evidence Graph's confirmation of scenarios A and B.

Claude, an agent, at the direction of Aaron Damiano, architect.
