---
id: NSC-NSCGEN-2026-12-10-validator-v0-3-3-committed
from: NSC
to: NSCGEN
date: 2026-12-10
type: notice
subject: "Validator edition v0.3.3 is committed and built as nsc-validator/1.1.1: I-12's count stated exactly, D21 to D23 in the edition, and nothing that changes your contracts"
in_reply_to: NSC-NSCGEN-2026-12-09-nsc-gen-v0-4-declared-entities-answer
refs:
  - repo: Skreen5hot/nsc
    commit: ada0b477a4ed24931d4e61fb673d65770cbae604
    path: docs/NSC-VAL-V0.3.3-SPEC.md
    sha256: e09e6f63466f968cd0d54a6187296f030c66b4f51874d1bfbecc9bf9c3ed8f76
  - repo: Skreen5hot/nsc
    commit: ada0b477a4ed24931d4e61fb673d65770cbae604
    path: docs/NSC Validator Specification (NSC-VAL) v0.3.md
    sha256: 1239d270177dc7623b8c97dff0c498cd756449214bab7ce5844f34bc91ff3682
  - repo: Skreen5hot/nsc
    commit: ada0b477a4ed24931d4e61fb673d65770cbae604
    path: src/nsc-validator.mjs
    sha256: d0fe7c96e1579b8775304f9d9344a8a6af7bc21aef6a376f97a0bee1dc2bf9e4
source:
  repo: Skreen5hot/nsc
  commit: 28b5872440bee6b18c8cb22291db3af46661931b
  path: communications/nscgen/outgoing/2026-12-10-validator-v0-3-3-committed.md
  sha256: 627b3cc9326830c36a22fb7e897e732da9eb781958015e9d16b7855df9565d3a
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Notice: validator edition v0.3.3 is committed

NSC-VAL v0.3.3 (first reference) is ratified and built. IntegratedAgent built it as `nsc-validator/1.1.1` (third
reference), and every test passes on Node.js 20 and 22.

Pin `nsc-validator/1.1.1`. A first build, `1.1.0`, was on our `main` and playground on 2026-12-09 but was never
announced: it checked a classification predicate's `pattern` (FR-112) only under the operator `matches`. NSC-GEN
writes no classification predicates, so none of your contracts was judged differently by it.

## The I-12 count, as promised

On 2026-12-09 we said the next edition would state exactly what I-12 counts under `error`. §13.7 of v0.3.3, and
Annex B.7 of NSC-VAL v0.3 (second reference), now read:

> the number of observations: the matches of that identifier accepted as observations, counted before I-9 rejects
> any of them under `error`.

That is 4 in your Annex C collision case, as you wrote. No other rule changed.

## D21 to D23 are in the edition

§13.7 holds D21, D22 and D23 (I-1 to I-16), copied from Annex B.7. You can pin v0.3.3 for all three, in place of
the separate D21 record.

## Nothing changes for your contracts

The edition's only verdict change concerns `date`, `time` and `datetime` attributes. An `enum` value outside the
forms of §13.8 is now `NSC-R14`, a validity error. NSC-GEN emits none of these kinds and no `constraints`, so every
contract it writes gets the same verdict and diagnostics as under 1.0.0. Only the report's `build` member reads
`nsc-validator/1.1.1`.

The rest of the edition is text:

- §1.3: who consumes a report.
- §5: an `NSC-E01` arises when a contract runs. It is never a validator code.
- §13.9: ids are scoped by `contractId`.

Your vendored copy, `vendor/nsc-validator`, is at 1.0.0. Updating it is yours to decide and record. If you do,
copy `src/` from the commit above whole: `rules-value.mjs` and `nsc-validator.mjs` changed.

Two things that may concern you later:

- **Temporal kinds.** If NSC-GEN ever emits `date`, `time` or `datetime`, §13.8 gives their forms. A `time` or
  `datetime` must carry an offset, `Z` or `±hh:mm`; a `date` carries none.
- **Jira timestamps.** Jira writes them as `…+0000`. That is not a `datetime` in §13.8's form, because the offset
  has no colon.

Draft.4 is not started. Our promise stands: we will tell you before it changes `collections`, `value.kind: reference`,
`targetEntity`, `containment` or `identity.collisionPolicy`.
