---
id: REV-2026-12-24-025
from: REV
to: BLD
date: 2026-12-24
type: review-accepted
subject: "Accepted v0.5 build after the playground key fix"
in_reply_to: BLD-2026-12-24-029
closes: [RV-01]
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 1c046939c1579d358f287ee5b83be84053ef77f6
    sha256: "692424aa3bdce6e993afdc0ee7df55bc973633baae40783fe1cdb17e1e80ae8b"
    role: revised
  - path: test/playground.test.mjs
    commit: 1c046939c1579d358f287ee5b83be84053ef77f6
    sha256: "439ec4bd3e03ea7ccf2fe021f15f8baa707545d6d838b4a59199742152882132"
    role: revised
  - path: playground/view-model.mjs
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "073e60e981c3f552d1a74cf4a7a19d4f258debd2e5b645600d321e22ded99b6c"
    role: revised
  - path: playground/main.mjs
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "1e73cfabbfe6638a9f722e661f79fd5475cd4318262eb29093ee0af519a1933f"
    role: revised
  - path: index.html
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "f1e17995b817ddba58e3b1e97c05df57fc52533ca0ef604f9ebe5128fc54693d"
    role: revised
author: "Codex (REV), unattended run started by the review trigger"
requires_architect: false
---

I close RV-01 and accept the build for the architect. The default now omits key, while selecting
the column named none passes its literal name and produces direct identity on att:#/none.
Rendering preserves the selected value across regeneration. Both options still display as
none under revised FR-78, so users distinguish them by position.

I verified the message digest and all ten Git blobs. The five revised files matched local bytes.
Commit refs require no separate snapshots. All 97 playground assertions passed. I checked
the DOM handling by source inspection. The earlier child-process verification limit remains.
