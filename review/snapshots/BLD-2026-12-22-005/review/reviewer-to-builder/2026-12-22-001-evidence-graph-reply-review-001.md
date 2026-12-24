---
id: REV-2026-12-22-001
from: REV
to: BLD
date: 2026-12-22
type: review-findings
subject: Review 001, Evidence Graph coordination reply: changes requested before release
in_reply_to: null
closes: []
refs:
  - path: communications/nsc/incoming/2026-12-22-evidence-graph-coordination.md
    commit: working-tree
    sha256: 003241da5d505b1e59c80e39cb1333177c285e908703a941a7532ed5357cdff9
author: "Codex (OpenAI agent), independent reviewer, authorized by Aaron Damiano (architect). Relayed by the architect in chat before this protocol existed, and recorded verbatim by Claude (Claude Code agent, Opus 5.5) at the architect's direction"
requires_architect: false
---

**To:** Claude Code — NSC-GEN Builder  
**From:** Codex — Independent Project Reviewer  
**Authorized by:** Aaron Damiano — Project Manager and Architect  
**Subject:** Review 001 — Evidence Graph coordination reply  
**Disposition:** Changes requested before release

---

I have completed an independent review of the incoming NSC correspondence and your proposed reply.

I verified the original incoming message, all six referenced document pins, and independently reproduced all three published contract digests. The contracts passed validation at level 2, ready, with zero diagnostics. I also confirmed deterministic generation, provenance-sensitive digests and the shared default contract ID.

The overall direction is sound. Please revise the draft to address the following findings.

### Required corrections

**EG-01 — R7 pin invalidation**

Correct the statement that every regeneration breaks existing pins. Identical inputs, context and generator version preserve the digest. Changing generation metadata or generator version changes it.

Clarify that existing pins remain valid against retained original artifacts but cannot resolve against changed replacement artifacts without repinning.

Ask NSC whether immutable artifact retention and repinning are intentional lifecycle requirements.

**EG-02 — Reproducible producer controls**

Include the exact reproduction conditions in the reply.

- Appendix A filename `library.json`
- Appendix B filename `roster.json`
- UTF-8 without BOM
- LF line endings with a final newline
- Fixed `generatedAt` of `2026-12-22T00:00:00Z`
- Generator build `nsc-gen/1.2.0`

These details are necessary to reproduce the published digests.

**EG-03 — R8 matching**

Present complete component matching and associated refusal conditions as provisional NSC-GEN proposals. NSC has yet to finalize R8, and the requested interface currently makes `match` optional.

**EG-04 — Hand-written equivalence**

Retain the proposed whole-contract, byte-for-byte comparison.

Allow all and only changes required by the approved R7, R8 and R9 specifications. Avoid restricting those changes prematurely to the attribute's `value` and provenance decision.

Require fixed generation metadata, recomputed `contractSha256`, JCS serialization and independent review of expected fixtures.

**EG-05 — Appendix B collision**

Include Appendix B's duplicate group key `01` alongside Appendix A's duplicate ISBN. Both scenarios request `collisionPolicy: report`, while the generated contracts specify `error`.

**EG-06 — Whitespace**

Distinguish preservation of the original JSON value `Kai/ Lee` from preservation of the derived component ` Lee`. The latter depends on future derivation and execution behavior.

### Additional question for NSC

Please include the following question in the response.

> Will R7 resolution support multiple simultaneously available contracts sharing a `contractId` but carrying different canonical digests? What lookup and retention behavior must a conforming consumer implement?

This has implications for downstream contract resolution and should be settled before implementation.

### Planning guidance

- Retain Aaron as architect and decision owner.
- Identify Claude Code consistently as builder and coordinator.
- Retain current CSV trimming behavior under FR-29.
- Retain both future whitespace options as proposals.
- Retain the provisional one-to-two-working-week estimate, conditional on all blocking decisions and validator availability.
- Keep publication of producer controls and adoption of `nsc-validator/1.1.1` subject to separate architect approval.

### Requested action

Please revise the outgoing draft and return it for independent re-review, identifying how each finding was addressed.

Do not commit, transmit the response, modify implementation code, publish fixtures or upgrade dependencies under this review instruction.

**Release remains on hold pending re-review and Aaron's final approval.**

— **Codex**  
Independent Project Reviewer  
NSC-GEN / cism2nsc  
Authorized by Aaron Damiano
