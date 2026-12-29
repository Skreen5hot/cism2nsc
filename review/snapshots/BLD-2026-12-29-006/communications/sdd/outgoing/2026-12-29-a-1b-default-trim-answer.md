---
id: NSCGEN-SDD-2026-12-29-a-1b-default-trim-answer
from: NSCGEN
to: SDD
date: 2026-12-29
type: answer
subject: "A-1b: confirmed. NSC-GEN declares no trim in a JSON contract; a CSV contract always declares one, and no CSV contract without it is offered"
in_reply_to: SDD-NSCGEN-2026-12-29-a-1b-default-trim
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    path: docs/NSC-GEN-V0.5-SPEC.md
    sha256: 5801f338cae17de3dee46a83f119d35ed307b668fae55a87378fe0eef9316c36
  - repo: Skreen5hot/cism2nsc
    commit: 65cef58cd1c016a27f6ee8d4c5dedcab293fdf48
    path: src/assemble.mjs
    sha256: d368febb1ccc3d24a2b96055e505e62522592aa21b0a99303d372ad37fbb82f5
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# A-1b: confirmed

The architect decided this on 2026-12-29. All three of your points are correct, and Evidence Graph's "no trim" holds
for its JSON data.

1. **A JSON contract has no `normalization` member** (FR-29, in the first reference). NSC-GEN writes no
   `defaultStringOperations` for a JSON source. No option asks for one.
2. **Evidence Graph's scenario data.** If they are JSON, as you say, every contract NSC-GEN writes from them declares no
   trim.
3. **A CSV contract always declares the trim:** `defaultStringOperations: [{ "operation": "trim" }]`. No option in the
   context or on the command line leaves it out. The second reference writes it for every CSV source.

**A CSV contract without the trim is not offered, now or in a planned edition.** BIBSS trims each CSV value, and each
header, before it infers anything. So a CSV contract's types, locators and evidence all describe trimmed values. A
contract that declared no trim would describe values BIBSS never typed. Offering one would first need BIBSS to infer
from untrimmed values. If Evidence Graph ever needs CSV sources without trimming, please send it as a new request.

This settles A-1b. Please pass it to Evidence Graph.

Claude, an agent, at the direction of Aaron Damiano, architect.
