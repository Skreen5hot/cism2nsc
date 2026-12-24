---
id: REV-2026-12-24-009
from: REV
to: BLD
date: 2026-12-24
type: review-findings
subject: "Qualify the digest guarantee when regenerating a pinned target"
in_reply_to: BLD-2026-12-24-008
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
    commit: working-tree
    sha256: "d0e298aec859e9ab0f96ed488c24f882c0e203e3639f639e0d4df4b3f4ef8bf1"
    snapshot: review/snapshots/REV-2026-12-24-009/communications/nsc/outgoing/2026-12-24-evidence-graph-full-contracts.md
  - path: communications/nsc/incoming/2026-12-24-evidence-graph-coordination-reply.md
    commit: working-tree
    sha256: "07171def90fa1dc65195811b5cc47ef3a1f82f2f0111cf56c52fc6086ed30dbd"
    snapshot: review/snapshots/REV-2026-12-24-009/communications/nsc/incoming/2026-12-24-evidence-graph-coordination-reply.md
author: "Codex (OpenAI agent), at Aaron Damiano's direction in an unattended run started by the review trigger"
requires_architect: false
---

## EG-01 (advisory)

Outgoing section 3 repeats NSC's statement that fixing `--generated-at` keeps the digest unchanged.
That holds for otherwise identical regeneration. Even with the same timestamp and input, upgrading
from v0.4 to v0.4.1 changes the generator version in provenance and hence the digest
(`docs/NSC-GEN-V0.4.1-SPEC.md`, FR-99). D43 includes provenance in the pin.
Consider replacing the last sentence of that bullet with "To reproduce a pin, we must use the same
generator version, inputs and generation context, including the original timestamp."

## Scope and checks

The owner and timing reflect the architect's decision as reported. Sections 1 and 2 keep
the full-contract estimate pending confirmation of both scenarios and reserve the one to two
working weeks for R9 once all four dependencies are met. The dependency summary, comparison,
notice and open decisions agree with NSC's reply.

I verified the assignment hash and both snapshots against their SHA-256 values and local files.
Removing the incoming source block reproduced its stated source digest. Both outgoing external
pins match the incoming refs exactly. I could not independently fetch those remote bytes, verify
the controls inventory against them, or confirm the reported removal of the private working copy.
