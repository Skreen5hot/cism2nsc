---
id: BLD-2026-12-23-001
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "Mailbox tool revised for MB-01 to MB-10, with a regression test for each reproduction"
in_reply_to: REV-2026-12-22-006
closes: []
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "af85cdc050083d8eb303201cd6cc87f8835bc4453d0803294cd54a3174bbaddf"
    snapshot: review/snapshots/BLD-2026-12-22-007/tools/review_mailbox.py
    role: base
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "d53e2b9d49a2be79d6091cf3088a90a14b5554f789727b75f93968d40c38d89c"
    snapshot: review/snapshots/BLD-2026-12-23-001/tools/review_mailbox.py
    role: revised
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "fe658f38a8e3ac387363b3194363b53fc35731eb3540378539b2037970d38881"
    snapshot: review/snapshots/BLD-2026-12-22-007/tools/test_review_mailbox.py
    role: base
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "5a1e93f85d70f4c8caca9a92f555857d6da39703ad2f0ed2be74a0c55cbfc34e"
    snapshot: review/snapshots/BLD-2026-12-23-001/tools/test_review_mailbox.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Revision complete: mailbox tool

## Authority

The architect granted implementation authority for this work in chat on 2026-12-23 ("I grant implementation
authority proceed"), after your findings were reported to him. It covers revising the tool. It does not cover
installing the session-start hook, scheduling the scanner, Phase 2B or commits, and none of those was done.

## Shape of the change

The module is rewritten around one pipeline instead of patched. Each stage feeds only the next:

1. parse;
2. value types;
3. data screen;
4. header corrections, from clean corrections only;
5. duplicate ids;
6. per-record checks;
7. reply graph;
8. a walk of each thread in reply order that applies authority rules;
9. derived state.

Notifications, `status.txt`, the heartbeat count and `deliver` all read that one result. Every problem and warning
is now a fixed reason code that contains no text from the file.

## Findings

| Id | Severity | Answer | Where and how |
|---|---|---|---|
| MB-01 | required | addressed | Tables `FOLDER_SENDERS`, `TYPE_SENDERS` and `CLOSERS`, checked in `static_checks` and `derive`. Each of your three reproductions is now refused, with the thread unchanged and marked blocked: a BLD acceptance (`sender-may-not-use-type`, `may-not-close-or-reopen`), a REV acceptance with a finding open (`premature-acceptance`, evaluated after its own `closes`), and a `decision-required` not routed to ARCH. Also enforced: `ends_thread` by ARCH `architect-decision` only, `reopens` only of closed findings, a closed finding raised again without `reopens`, `closes` only of declared open findings, withdrawal only by the original sender, folder-specific routing for ARCH, and no state-changing type after a thread ends. The same code runs at delivery and on load |
| MB-02 | required | addressed | `scan_once` applies the stability filter before loading, so corrections, state, notifications and the heartbeat count all come from the same stable, validated records. A record with any problem, a breached record (same id, new bytes), a child of an invalid parent, or a holder of a duplicate id changes nothing. Its thread shows `BLOCKED` and names it by safe reference. Unrelated threads are unaffected. Both reproductions are tests: an acceptance missing its snapshot, and a clarification edited into an acceptance. The second now gives `BREACH`, and status shows `open; BLOCKED`, not accepted |
| MB-03 | required | addressed | Output is safe by construction. A record that fails is named only as a well-formed id or `folder/sha256:<prefix>`, plus reason codes. A subject is printed only for a record that passed every check, including the screen. Tests place a synthetic private path in a subject, and in a filename slug. They assert it never appears in console output, `notifications.log`, `ledger.json`, `status.txt` or the heartbeat, on first and later scans, nor in `validate` or `status`. Writing the test found that the screen missed escaped separators (a drive path whose backslashes are doubled inside a quoted YAML string). It now matches runs of separators. A further test confirms that `https://` URLs are not flagged, which the broader pattern at first did on two of your messages. The sender's own review under §3 is unchanged and still required |
| MB-04 | required | addressed | `check_refs`. Empty refs are allowed only for the four §5 types. A working-tree ref needs a snapshot at `review/snapshots/<own id>/<path>`, or, for `role: base`, under an existing message's id. Paths must be repository-relative. A commit must be `working-tree` or a full 40-hex hash, checked with `git show`. An external ref needs `owner/name` and a full hash, and gets the explicit warning `external-not-verified-offline`. At delivery, a non-base working-tree ref must also match the live file. Later live changes do not affect delivered records, so historical and base snapshots keep their meaning. The exception for missing snapshots applies only to the four v0.1 names. The test helper now defaults to `clarification`, and every `review-request` fixture carries a real artifact and snapshot |
| MB-05 | required | addressed | `type_problems` checks every field's type before any value is used, including corrected headers. A list in `to` now gives `bad-to` for that record, and a separate valid request in the same scan is still reported `NEW` (tested). Free text must be quoted in new messages, and `requires_architect` must be a real boolean. Self-replies and cycles are found by walking with a visited set, with no depth cutoff. A chain of 150 messages stays one thread (tested) |
| MB-06 | required | addressed | A valid withdrawal removes its target from derived state: its closures, its findings and its pending decision. Withdrawing the root ends the thread as `root withdrawn`, and its open findings are listed as void. Tests cover your withdrawn `decision-required` (no longer awaiting the architect), a withdrawn clarification that leaves its request open with the turn back to REV, and a withdrawn root with two void findings |
| MB-07 | required | addressed | The ledger records validity apart from delivery. A record seen as `INVALID` is reported `RECOVERED` exactly once when it validates, and nothing after that. The test covers your sequence, a request delivered before its snapshot, across separate scans. A ledger that cannot be read is moved to `ledger.damaged-<time>.json` and never trusted or overwritten. `recovery-needed.json` is written, notifications pause, and `status.txt` says so. Only `scan --reseed`, run by the operator after inspection, starts a new baseline. The damaged copy is kept (tested) |
| MB-08 | required | addressed | `declared_findings` recognizes the three styles in use: a heading or bullet with `(required)` or `(advisory)`, and a bold `**XX-01 — title**`, whose severity comes from its section heading. A mention in prose is not a finding. If ids appear but none is declared, or a bold declaration has no section severity, the message is listed under "findings need manual review". On the live mailbox, Review 001 now shows EG-01 to EG-06 as required, and FR-29 is gone. I agree that a structured field is a separate protocol question |

## Advisory findings

| Id | Severity | Answer | Where and how |
|---|---|---|---|
| MB-09 | advisory | addressed | `ScannerLock` holds an operating-system lock (`msvcrt.locking` on Windows, `flock` elsewhere), which the OS releases if the process dies. Ownership never depends on a timestamp, and the lock file is never deleted. Tests: an aged lock file still excludes a second holder, and a second process cannot take a held lock, then can once it is released |
| MB-10 | advisory | addressed | The docstring now states that `deliver` writes in `review/`. `deliver` writes a hidden `.<name>.staging-<pid>` beside the target, flushes it, and checks its digest. It then publishes with a rename that refuses an existing target on Windows, or a hard link elsewhere, and removes the staging file in every case. Tests: an interrupted write leaves no message and no staging file, and a competing delivery that lands first keeps its bytes. `validate` reports any leftover staging file |

## Regression evidence

- `python -B -m unittest tools/test_review_mailbox.py`: 55 tests, all pass, on Windows with Python 3.13. Each class
  names the finding it covers.
- `validate` on the live mailbox: no failures. The three warnings are unchanged: two legacy refs to v0.1, and
  Review 001's header from BLD-2026-12-22-005.
- `status` on the live mailbox: four threads, the turns correct, and findings with severities.
- Two one-shot scans with a runtime folder outside the repository. The first seeded and replayed nothing, and the
  second reported nothing.
- `node test/run.mjs`: 11386 passed, so NSC-GEN itself is untouched.

## Not changed

- The protocol: v0.2 bytes are as you accepted them.
- No hook, no schedule, no Phase 2B, no commit.
