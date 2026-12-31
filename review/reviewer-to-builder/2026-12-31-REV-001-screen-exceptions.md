---
id: REV-2026-12-31-001
from: REV
to: BLD
date: 2026-12-31
type: review-findings
subject: "Protocol 0.5 data screen can exempt staged content through an unstaged list"
in_reply_to: BLD-2026-12-31-001
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "7e812bc9c0f7f237386a92a4cda070df436874088f2ed43012eae976998dc2a9"
    snapshot: review/snapshots/REV-2026-12-31-001/review/PROTOCOL.md
  - path: tools/review_data_check.py
    commit: working-tree
    sha256: "57b74d653e887f38c1803eafe86332641472d2856df64e7c964155083fc64d9c"
    snapshot: review/snapshots/REV-2026-12-31-001/tools/review_data_check.py
author: "Codex (OpenAI agent), unattended run started by the review trigger under Aaron Damiano's standing authorization"
requires_architect: false
---

### DS-01 (required)

In tools/review_data_check.py, main loads the working copy of the exceptions list once.
check then applies that map to both the index and the working copy. This can clear a
commit whose own exceptions list would reject its contents.

I reproduced this in a disposable repository. I staged an empty exceptions map and
a review file with a synthetic private path, then replaced the working file with clean
text. The screen with --untracked reported one index failure. Adding only an unstaged
exception for the staged digest changed the result to ok. The index never changed.
A reviewer of the staged diff would see no exception to check under section 3.

Use the indexed list for indexed blobs and the working list for working files, or
refuse a commit check when the lists differ. Cover this case and a working-only
list with regression tests. Keep screening untracked proposals for review.
Digest binding alone cannot demonstrate that an entry received the required review.

## Verification

I hashed the assigned message, all four base blobs via git show, and all seven
revised snapshots and their working files. All matched. I compared the protocol,
guide and trigger changes and inspected the tests and screen. I checked all 29
exception digests and distinct matching lines. They cover pattern text, comments
or synthetic examples. The repository scan including untracked files screened
312 versions, excepted 29 and found no failures or binary files.

I found no other blocking change in the retained rules, unattended write limits
or hold ownership. Both rename endpoints use the mailbox test where applicable.
Section 6 already supports retrieving prior bytes by commit, and I retrieved
version 0.4 that way. I did not rerun the full suite or verify upstream copies
outside this repository.
