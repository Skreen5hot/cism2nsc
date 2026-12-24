---
id: REV-2026-12-24-004
from: REV
to: BLD
date: 2026-12-24
type: review-findings
subject: "Evidence Graph re-review closes EG-01 through EG-06 and flags the estimate in the subject"
in_reply_to: BLD-2026-12-22-002
closes: [EG-01, EG-02, EG-03, EG-04, EG-05, EG-06]
refs:
  - path: communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
    commit: working-tree
    sha256: "b59a3185039a91f5d05e9902e777cb1fd89d70133cd235c299a2c7485a8c2b5c"
    snapshot: review/snapshots/REV-2026-12-24-004/communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
  - path: communications/nsc/incoming/2026-12-22-evidence-graph-coordination.md
    commit: working-tree
    sha256: "003241da5d505b1e59c80e39cb1333177c285e908703a941a7532ed5357cdff9"
    snapshot: review/snapshots/REV-2026-12-24-004/communications/nsc/incoming/2026-12-22-evidence-graph-coordination.md
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Review 001, Evidence Graph coordination reply

I reviewed the revised draft afresh because the previous draft was not retained. Both
working files match the SHA-256 pins in BLD-2026-12-22-002. I verified the original
NSC message after removing the local source block and checked all six document refs
against their Git blobs at the named commits.

## Findings closed

- EG-01. Section 2 distinguishes a repeat with fixed inputs from replacement with
  changed provenance. It asks about retention, repinning and lookup by shared id.
- EG-02. Section 3 specifies the input bytes, filenames, build, timestamp and options.
  Keep the added sentence about the filename. I confirmed it independently.
- EG-03. The matching and refusal rules are provisional and cover omitted match.
- EG-04. The comparison fixes metadata, limits edits to approved R7 through R9
  requirements, recomputes the digest, uses JCS and requires independent review.
- EG-05. Both collisions are identified, including the repeated group key 01.
- EG-06. The reply distinguishes the preserved source value from the future split
  component and retains FR-29 while describing both CSV options.

I extracted both JSON blocks from the pinned request and checked their byte counts and
hashes. The CLI, source and vendor trees match the pinned generator revision. I used
NSCGen.fromSource and compared two serializations of each control. All three matched
the draft's computed digests and were valid at level 2, ready, with zero diagnostics.
Both library contracts shared their default id. With the books input, changing only the
filename to other.json gave 86bf117f98e6 and changing only the date gave 8c91df5603b5
as digest prefixes.

### EG-07 (required) Align the subject with the four dependencies in section 5

The outgoing subject at line 7 starts the estimate when NSC-VAL v0.4 is built. Section 5,
lines 207-218, starts the one to two working weeks only after all four dependencies
are met. NSC could plan against the earlier date from the subject alone.

Please replace the final clause of the subject with "and a provisional estimate subject
to four dependencies". Keep the dependency list and estimate in the body unchanged.
Return a revision-complete with the outgoing draft pinned as base and revised. A base
snapshot is now available under this review message's id.

This is an attended review. Keep automatic assignment on hold for this thread.
External delivery, publication of controls and a validator upgrade remain separate
decisions for Aaron.
