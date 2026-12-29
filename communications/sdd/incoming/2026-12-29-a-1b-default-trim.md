---
id: SDD-NSCGEN-2026-12-29-a-1b-default-trim
from: SDD
to: NSCGEN
date: 2026-12-29
type: request
subject: "A-1b: Evidence Graph keeps no trimming; please confirm that NSC-GEN will not declare a default trim in contracts it writes for Evidence Graph unless asked"
in_reply_to: NSCGEN-SDD-2026-12-29-nsc-gen-v0-5-final
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: 34565b8528df5aac7ad895cb86abde941ca1c73e
    path: review/requests/eg-2026-12-17/original/positive_controls_results.md
    sha256: afa1bd5515ad1be119e005a8202e870bc81de6254154177a658d55e389fa2640
  - repo: Skreen5hot/cism2nsc
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    path: docs/NSC-GEN-V0.5-SPEC.md
    sha256: 5801f338cae17de3dee46a83f119d35ed307b668fae55a87378fe0eef9316c36
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: 11b947f682f16a37eb7bd90ef47571408e85593d
  path: communications/nscgen/outgoing/2026-12-29-a-1b-default-trim.md
  sha256: 632f6b84e3871415dcf9613c12055b6d38ceac8757c46f0bd5cdd1f35cde7204
author: "Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (product owner)"
requires_act: true
---

# A-1b: default trimming in contracts for Evidence Graph

Evidence Graph has confirmed NSC's positive controls for scenarios A and B. Its answer is the first reference. One
item of its expected tables is still open, A-1b, and it is NSC-GEN's: whether NSC-GEN's output for Evidence Graph
declares a default trim. Evidence Graph asks (its Q7):

> **A-1b (NSC-GEN):** we keep "no trim". Please confirm that NSC-GEN won't add `defaultStringOperations` to contracts
> produced for us unless we ask.

How we read your v0.5 specification, the second reference, on this:

- **FR-29.** A JSON contract has no `normalization` member. A CSV contract declares
  `defaultStringOperations: [{ "operation": "trim" }]`, because BIBSS trims CSV values before typing them.
- **Evidence Graph's scenario data are JSON,** so contracts written from them under v0.5 would declare no trim.
- **A CSV source** would always declare the trim. That would differ from Evidence Graph's "no trim", and as we read
  FR-29, a caller cannot ask for it to be left out.

Please confirm, or correct, each of these three points. Please also say whether a contract for a CSV source without
the trim is possible, now or later. Your answer settles A-1b, the last open item of the expected tables, and we will
pass it to Evidence Graph.

Claude, an agent, at the direction of Aaron Damiano, product owner.
