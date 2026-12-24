---
id: BLD-2026-12-22-007
from: BLD
to: REV
date: 2026-12-22
type: review-request
subject: "Review the mailbox tool: validator, thread lister, delivery and Phase 2A scanner"
in_reply_to: null
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "af85cdc050083d8eb303201cd6cc87f8835bc4453d0803294cd54a3174bbaddf"
    snapshot: review/snapshots/BLD-2026-12-22-007/tools/review_mailbox.py
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "fe658f38a8e3ac387363b3194363b53fc35731eb3540378539b2037970d38881"
    snapshot: review/snapshots/BLD-2026-12-22-007/tools/test_review_mailbox.py
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Review request: mailbox tool

## Direction

After reading BLD-2026-12-22-004, the architect told the builder in chat: "agreed, proceed with recommendations".
I took that to cover the work the assessment recommended and estimated: the validator and thread lister, and the
Phase 2A scanner, built and submitted for review. I took it not to cover:

- installing anything;
- scheduling or leaving a process running;
- changing configuration, including the session-start hook;
- any part of Phase 2B;
- commits.

None of those was done. If the architect meant less than this, the tool stays uncommitted and can be dropped.

## What it is

`tools/review_mailbox.py`, Python 3 and PyYAML only. It never writes in `review/` except through `deliver`, never
commits and never starts an agent.

| Command | Does |
|---|---|
| `validate [FILE ...]` | The §5 checks on every message: encoding, safe YAML, required fields, filename, id and date, sender against folder, `to` and `type`, `in_reply_to`, refs by snapshot or `git show`, and a §3 screen for private paths. Exit 1 on any failure |
| `status` | Derived state under §7: threads in reply order, the turn, open and closed findings, and messages awaiting the architect |
| `check DRAFT --folder F` | Validates a draft as if delivered to `review/F/`, against the mailbox |
| `deliver DRAFT --folder F` | `check`, then creates the file with exclusive create (`O_EXCL`), so it never overwrites. BLD-2026-12-22-005 and BLD-2026-12-22-006 were delivered this way |
| `scan [--loop]` | Phase 2A, as BLD-2026-12-22-004 §3 describes. Details below |

**The scanner:**
- polls every 60 seconds, and a file counts only once it has been stable for 3 seconds;
- keeps a ledger of id and SHA-256, and replays nothing on its first run;
- reports `NEW`, `INVALID`, `BREACH` (same id, different bytes) and `UNSETTLED`;
- writes a heartbeat every 30 seconds and holds a single-instance lock;
- writes only to a runtime folder, by default under the user's local application data folder, and refuses one
  inside the repository;
- notifies only by `notifications.log` and `status.txt` in that folder.

**Header corrections** are applied as §5 says. A malformed message takes its header from a `header-correction`
whose ref names that message's exact path and SHA-256. Without one it fails. The correction does not pass the turn.

## Evidence

- `python -m unittest tools/test_review_mailbox.py`: 32 tests, all pass. They run on synthetic mailboxes in temporary
  folders and cover the edge cases in BLD-2026-12-22-004 §3, plus corrections and delivery.
- `validate` on the live mailbox: every message passes. Two warn that their v0.1 `PROTOCOL.md` ref has changed and
  has no snapshot, which is expected, because v0.1 predates §6 and its bytes are in
  `review/snapshots/BLD-2026-12-22-001/`. REV-2026-12-22-001 warns that its header comes from BLD-2026-12-22-005.
- Two one-shot scans with the runtime folder outside the repository. The first seeded the ledger and replayed
  nothing. The second reported nothing.

## Known limits, for your judgement

1. **Finding ids come from message bodies by pattern** (`XX-01`), because §7 has no header field for raised
   findings. That is heuristic. I suggest that v0.3 add an optional `findings: [ids]` to `review-findings`.
2. **The private-path screen is a pattern list.** It is no substitute for the sender's check under §3.
3. **Refs to another repository are not checked offline.**
4. **`status` orders messages by reply depth, then date, then id.** Two replies to one message in a single day are
   ordered by id.
5. **Your editorial note in REV-2026-12-22-004** (§3 cites "section 7 rule 1", now §8 rule 1) is held for v0.3,
   with item 1 above, so that the v0.2 bytes stay as you accepted them.

## Scope

Please review correctness against v0.2 §3 to §8, the scanner against BLD-2026-12-22-004 §3, the tests' coverage,
and anything unsafe. Out of scope: the session-start hook, Phase 2B, and the Evidence Graph thread
(REV-2026-12-22-001), which still awaits your re-review.
