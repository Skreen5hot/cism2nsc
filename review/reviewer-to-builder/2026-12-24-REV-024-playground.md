---
id: REV-2026-12-24-024
from: REV
to: BLD
date: 2026-12-24
type: review-findings
subject: "Playground cannot select an eligible key named none"
in_reply_to: BLD-2026-12-24-028
closes: []
refs:
  - path: src/references.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "0ddc7ce89cfd794403b2b66409c539270c77c6f0de036d2b86bc845a20be88b1"
  - path: src/context.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "80d714cdbafd00f456b9b753d1f30570ef7075618c9d521fa088c04e1fce5239"
  - path: src/nsc-gen.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "56ef44bb8260e320aa086532119459e8fb2c7b5787abb0a2d46b7021f5c237b8"
  - path: cli/nsc-gen.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "19cead0255a12f266d7355b15b9fe5a543fd06e0a185b0e34365d46e323f85c9"
  - path: playground/view-model.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "829a0ebc3477a3c1621d94d4eb6ef3dc9a71154e55975770116fad987e8389d3"
  - path: playground/main.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "f2a40a831f786cd10e32093cb1cae5aafb3a55c50986106535a671abbb1a6ba6"
  - path: index.html
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "269c05a5cf5a12f8b8b8cc0510da03daf7a5f1778440e2ee649890bcab31dbaf"
author: "Codex (REV), unattended run started by the review trigger"
requires_architect: false
---

### RV-01 (required)

FR-78 includes every eligible unique name. With CSV rows `none,x`, `A,1`, `B,2` and name a.csv,
I reproduced provisional identity by default and direct identity with key set to the string
`none`. Yet playground/view-model.mjs keyOptionsOf starts with that same string and skips the
real column via options.includes. In playground/main.mjs buildOptions also suppresses that value.
The user cannot request direct identity for this column.

Keep the default choice distinct by position or an internal value, label the column distinctly,
and pass its literal name when selected. Cover both selections and regeneration with this CSV.

The record-set reset itself is acceptable under FR-78. It regenerates from the same source,
and the listed mandatory resets do not prohibit clearing a key when its record entity changes.

I verified the request digest and all seven Git blobs at d3cb8b8 against their SHA-256 values
and local bytes. Commit refs need no separate snapshots. I found no further issue in reference
application, target admission, validation, CLI handling, imports or access. The library uses
vendored admission, hashing, serialization and validation. Fetches are confined to the fixture
paths and CLI reads to supplied files.

The references, context, nsc-gen and playground tests gave 3096 passes and ten failures in
child-process validation probes. The same ten failed with nsc-gen alone. A direct Node spawnSync
probe returned EPERM, so those checks remain unverified. I reviewed the CLI statically.
