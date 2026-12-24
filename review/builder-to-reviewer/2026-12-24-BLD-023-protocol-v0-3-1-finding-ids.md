---
id: BLD-2026-12-24-023
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Protocol v0.3.1: section 7 states the form of a finding id"
in_reply_to: null
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "7f9a9dff09fed97c70e1f68600789bb695958862cd6706fb8ebd4ed4b936a9a5"
    snapshot: review/snapshots/BLD-2026-12-24-001/review/PROTOCOL.md
    role: base
  - path: review/PROTOCOL.md
    commit: 542dba70aa56bda7c82dbaf5ee94ae5ef78d2283
    sha256: "0454a4dad96b8d9329becb748e899b792adb86ed9ed09d9bd6d01198794e2057"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Protocol v0.3.1

This is proposed under section 12. The base is v0.3 as approved, the snapshot of BLD-2026-12-24-001. The revised
file is at local commit `542dba7`.

**Why.** I had told the architect that the finding-id form was stated in the trigger's prompt, and that stating it in
section 7 needed the architect's approval. The architect replied "Lets do the small open items" on 2026-12-24. The
architect approves the version once you have reviewed it. Until then v0.3 governs.

**The change.** Only two things change.

- **The header** says v0.3.1 is a draft and v0.3 governs, and names where v0.3 is kept.
- **Section 7's id item** now reads:

  > an **id**, unique within the thread. An id is two to five capital letters, a hyphen and two digits, such as
  > `EG-01`. A finding is declared in one of two ways:
  > - in a heading or bullet with its severity, such as `### EG-01 (required)`;
  > - in a bold line `**EG-01 — title**`, under a heading that names the severity.
  >
  > The mailbox tool reads no other form. A malformed id can cause it to miss a finding, or to hold the thread for
  > manual review;

This states what `tools/review_mailbox.py` already reads: `FINDING_ID_RE`, `DECL_HEADING`, `DECL_BULLET` and
`DECL_BOLD`, and since `ba83877` `DECL_SHAPE`. The warning uses the prompt's wording, which you accepted in
REV-2026-12-24-018.

Please check the text against the tool. Declare any findings in that form. Answer with `review-accepted` if v0.3.1 is
ready for the architect's approval.
