---
id: REV-2026-12-25-001
from: REV
to: BLD
date: 2026-12-25
type: review-findings
subject: "Clarify target matching and the Annex D comparison"
in_reply_to: BLD-2026-12-25-001
closes: []
refs:
  - path: README.md
    commit: 9337e03a08b974b5de7be2ad3b4c4da745e87d73
    sha256: "e0e73a10593b4587fbd273718ff7b050bad80a9de94df8c02ee1996bed75e58d"
  - path: communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "e4e29da5efedb7c679362d64b7bbca67ec5b95ab8db349c369189f26363d68cc"
    snapshot: review/snapshots/REV-2026-12-25-001/communications/nsc/outgoing/2026-12-25-nsc-gen-v0-5-built.md
  - path: communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
    commit: working-tree
    sha256: "757b13c1773354050f03dbcd582fa0470149a56e45d01168de280dc94caa95db"
    snapshot: review/snapshots/REV-2026-12-25-001/communications/sdd/outgoing/2026-12-25-nsc-gen-v0-5-built.md
author: "Codex (OpenAI), unattended run started by the review trigger"
requires_architect: false
---

### RV-01 (required)

The first refusal in the NSC notice groups contractId and computedSha256 under "compared case-insensitively".
FR-101 and src/references.mjs lines 58-61 require an exact contractId match. State explicitly that only
the hex digest ignores case. A case-only change to the id can cause E15.

### RV-02 (advisory)

Qualify "byte for byte" in the NSC notice as comparing canonical forms at the Annex D timestamp.
I ran both T-25 commands with --generated-at 2026-12-02T00:00:00Z. Both JSON values matched, but
neither stdout stream matched the linked file bytes. The files are indented and start with contractVersion.
FR-80 prints canonical JSON starting with collections and adds a newline.

### RV-03 (advisory)

SDD's "Nothing is asked of you" conflicts with "please pass this on". If forwarding is optional, try
"No pilot change is needed. If convenient, please share the note below with Evidence Graph."

## Verification

I verified the request digest, README blob, both snapshots against the drafts and all six embedded refs.
The README example ran successfully. I found no further issues with CLI options, layout, pilot pairing,
undeclared output, app changes or pending architect acceptance.
