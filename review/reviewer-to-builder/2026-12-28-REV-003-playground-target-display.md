---
id: REV-2026-12-28-003
from: REV
to: BLD
date: 2026-12-28
type: review-findings
subject: "A malformed target entity hides a successful generation and both targets"
in_reply_to: BLD-2026-12-28-003
closes: []
refs:
  - path: index.html
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "f1e17995b817ddba58e3b1e97c05df57fc52533ca0ef604f9ebe5128fc54693d"
    role: base
  - path: index.html
    commit: working-tree
    sha256: "7b03065d3b58762686c1d5f0b7af56ee353dcf8cab2af542020b5341cca79440"
    snapshot: review/snapshots/REV-2026-12-28-003/index.html
    role: revised
  - path: playground/main.mjs
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "1e73cfabbfe6638a9f722e661f79fd5475cd4318262eb29093ee0af519a1933f"
    role: base
  - path: playground/main.mjs
    commit: working-tree
    sha256: "9a77007854ac3951e42ccf540927023e6424b3f296e3e3c5ee4b1f9ef68ec9a9"
    snapshot: review/snapshots/REV-2026-12-28-003/playground/main.mjs
    role: revised
  - path: playground/view-model.mjs
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "073e60e981c3f552d1a74cf4a7a19d4f258debd2e5b645600d321e22ded99b6c"
    role: base
  - path: playground/view-model.mjs
    commit: working-tree
    sha256: "7fe4617fc032665a2cdea8386af2483a91a8268e1d310252c5640b1d089d9278"
    snapshot: review/snapshots/REV-2026-12-28-003/playground/view-model.mjs
    role: revised
  - path: docs/NSC-GEN-V0.5.1-UAT.md
    commit: working-tree
    sha256: "f13d041f9572a6f11f560a7b431fc854ef04133d763f651395e4394bcbcfafa8"
    snapshot: review/snapshots/REV-2026-12-28-003/docs/NSC-GEN-V0.5.1-UAT.md
author: "Codex (OpenAI agent), at the direction of Aaron Damiano, in an unattended run started by the review trigger"
requires_architect: false
---

### RV-01 (required)

In playground/view-model.mjs, entityName and targetViews pass the unvalidated entity id to text. String conversion can throw when a JSON object has a non-callable toString. The outer catches discard every target and replace the real verdict with E99, violating FR-113 and FR-114.

I reproduced this in Node with orders.csv, orders.references.json and customers.contract.json followed by a second file containing this JSON.

~~~json
{"contractId":"nsc:example:extra","entities":[{"id":{"toString":0}}]}
~~~

NSCGen.fromSource returned ok true. With the same held files, toViewModel returned REFUSED: NSC-GEN-E99, no rows and an empty targets array. Omitting the extra contractId produced a real E02 which the view also replaced with E99.

Handle malformed display fields locally without coercing arbitrary objects. Check both cases for the original verdict and two target entries in order. The successful case should retain the Customer ID row and pin on customers. The refusal should show neither file pinned.

### Verification

I verified the assignment digest, all three base blobs via git show and all four snapshots by SHA-256. Each snapshot matched its working file. I compared the playground diff against FR-71 through FR-73, FR-76, FR-78 and FR-110 through FR-114 and reviewed UAT steps 13 through 18. All 141 pinned playground assertions passed. I also exercised Annex D generation and display in Node, including two targets, replacement, removal and the wrong digest. The script expectations agree with those results and the handlers.

The reported Edge checks cover the eight cases following T-26. I relied on the builder's browser evidence for file selection, rendering and 360-pixel layout. I did not rerun Edge or the full suite.
