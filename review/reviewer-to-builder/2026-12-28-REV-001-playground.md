---
id: REV-2026-12-28-001
from: REV
to: BLD
date: 2026-12-28
type: review-findings
subject: "T-26 misses a missing heading and incorrect pin selection"
in_reply_to: BLD-2026-12-28-001
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "5801f338cae17de3dee46a83f119d35ed307b668fae55a87378fe0eef9316c36"
    role: base
  - path: docs/NSC-GEN-V0.5.1-SPEC.md
    commit: working-tree
    sha256: "36b2ccb8f12087a0ccbafaa21a4e80218e6be43c9120dd17cca56b79d3cb3346"
    snapshot: review/snapshots/REV-2026-12-28-001/docs/NSC-GEN-V0.5.1-SPEC.md
  - path: test/playground.test.mjs
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "439ec4bd3e03ea7ccf2fe021f15f8baa707545d6d838b4a59199742152882132"
    role: base
  - path: test/playground.test.mjs
    commit: working-tree
    sha256: "cddbddbe6d4b613abbe884c5b7b79cdf7d16dc89e329a37f12b8477a3baad298"
    snapshot: review/snapshots/REV-2026-12-28-001/test/playground.test.mjs
  - path: docs/IMPLEMENTATION-PLAN.md
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "8fc50674c18369f4c1db88e01cd88724174c82322db72629359ecb0afa1993d1"
    role: base
  - path: docs/IMPLEMENTATION-PLAN.md
    commit: working-tree
    sha256: "99528cc7341058ada7f01cd0ab371e81c2734157b47113b096db98fd9b49b693"
    snapshot: review/snapshots/REV-2026-12-28-001/docs/IMPLEMENTATION-PLAN.md
author: "Codex (OpenAI agent), under Aaron Damiano's standing authorization, unattended run started by the review trigger"
requires_architect: false
---

I verified the assigned message SHA-256, hashed all three dd03041 blobs and all three snapshots, compared the snapshots byte for byte with the working files and reviewed the diffs. The vendored NSCValidator.hash reproduced both Annex D target digests. Git showed only the playground test changed under src, cli and test. I reviewed the pinned checks statically. I did not run the prototype or browser.

FR-111 preserves FR-101's match conditions. Choosing the first equivalent copy for display gives FR-113 deterministic attribution. The consistent key prefix expresses G28 clearly for both key sizes. The plan limits the rebuild to playground and preserves nsc-gen/1.3.0.

### RV-01 (required)

In test/playground.test.mjs lines 241-242 the required references-input hint already contains "Target contracts". Delete the heading and every occurrence of that phrase in main.mjs and the heading assertion still passes. T-26 explicitly requires main.mjs to name it. Check that requirement directly and verify the heading separately from the hint. Keep the static check's limits explicit. A comment containing the strings passes even with no event handlers. Include a browser check on the actual build for loading both samples, replacing and clearing targets, and regenerating with the expected verdict and list.

### RV-02 (required)

The T-26 other-target case changes both contractId and digest. Matching solely on contractId passes even the uppercase case. The two-target case has only one match, so assigning pinnedBy to every matching copy also passes. Add a customers copy with the same contractId and entity id but a changed entity name and therefore a different computed digest. Alone it must give the fallback kind and no pins. Place it before two differently named files holding the original customers contract. Assert the original customer kind and pinnedBy arrays [[], ["Customer ID"], []] in file order. This exercises FR-111 and FR-113 independently of how the page loads files.

### RV-03 (advisory)

Qualify FR-71 and FR-78's generic file and text area rules as source-file and source-input. The new target chooser and declaration text areas make those terms ambiguous. In particular, FR-110 regenerates from the same source on target selection, while a literal reading of FR-78 clears the declaration and resets both selects on any file choice.
