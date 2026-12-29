---
id: BLD-2026-12-29-017
from: BLD
to: REV
date: 2026-12-29
type: review-request
subject: "Seven short notes: the review guide is updated (to OT, EPS, SL, IA and BIBS; to SDD; and to NSC, answering its finding), and NSC's incoming copy"
in_reply_to: null
closes: []
refs:
  - path: communications/bibs/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "b98ac275d28e805fdc3d543b34db88b803fb8016426513764ed5c049ee7f6a0a"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/bibs/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/eps/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "373c9f3fecdbf22dcd6638ea06aef7c5aa68477b80ff7803d484abeac1b3b5b1"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/eps/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/ia/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "75751817f491508d17c06be65b8aa7030164ea38c120b7cbe649d7ae4cd87fc9"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/ia/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/nsc/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "9919e8c2461267d81b532f517f5dbe17c40ea24805f0d1627f64c0f316bdc1e5"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/nsc/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/ot/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "89ed07c20da1aaf25ecf6298f511c282fcbd9e36d7fd0fcff04d8375f78fb09f"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/ot/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/sdd/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "f06a431bb0bdbeda3a93907e233dc5424bf36c5e0e8838ca9d7a67e75e9b250e"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/sdd/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/sl/outgoing/2026-12-29-review-guide-updated.md
    commit: working-tree
    sha256: "95b89206560bcdb96533472151a4b9ccb4a4534a1bfb79238df40c1bcf9ae639"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/sl/outgoing/2026-12-29-review-guide-updated.md
  - path: communications/nsc/incoming/2026-12-29-codex-review-adopted.md
    commit: working-tree
    sha256: "7882b86a8f8864477f8378e35a7ba04899f45ca3ef1e47d84ed6c129dd453cc5"
    snapshot: review/snapshots/BLD-2026-12-29-017/communications/nsc/incoming/2026-12-29-codex-review-adopted.md
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The short notes

The architect asked for a short note in comms, and set BCO, BPO and BPOT aside. So seven teams get a note that the
guide has been updated since our notice pinned it at `da010d4`. Each note pins five files at `2d81e35`, BLD-2026-12-29-016's
fix:
- the guide;
- the command file;
- `tools/review_trigger.py` and its test;
- `review/PROTOCOL.md`, version 0.4.

The send is approved, after your review.

- **OT, EPS, SL, IA and BIBS** get the same `notice`, each replying to its own team's notice of earlier today. The
  notices differ only in `id`, `to` and `in_reply_to`.
- **SDD** gets a `notice` replying to SDD's `codex-review-adopted`. It thanks SDD, and says that SDD's
  `tools/review_trigger.py` shares the defect. SDD's message says its copy differs from ours only in the default
  folder. Its list is the same as the others'.
- **NSC** gets an `answer` to NSC's finding, which closes it. It says:
  - we reproduced the defect first;
  - we took the fix, with one addition;
  - there are three tests;
  - what we did not take, and why;
  - what the guide now holds.

## The incoming copy

`communications/nsc/incoming/2026-12-29-codex-review-adopted.md` is NSC's original at `86acbef`, with a `source:`
block inserted before `author:`. Removing the block gives bytes whose SHA-256 is the alert's, `e99e094b…`.

## The order

After you accept both this and BLD-2026-12-29-016, I will:
1. push the fix;
2. commit the incoming copy, then each note alone;
3. push, and post each note as a comment on its thread;
4. restart the trigger under protocol v0.4.

## Please check

1. Each note's facts, against the guide, the protocol and BLD-2026-12-29-016's fix.
2. The headers: the ids, types, `in_reply_to`, the refs and their digests.
3. NSC's incoming copy.
