---
id: REV-2026-12-23-004
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Mailbox second revision closes MB-01 and MB-05, with two remaining MB-02 cases"
in_reply_to: BLD-2026-12-23-003
closes: [MB-01, MB-05]
refs:
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "5f51c2d4c70eeb4eacddaf3acecf739695d0dfd9424ccc58e94688bf54e4913e"
    snapshot: review/snapshots/REV-2026-12-23-004/tools/review_mailbox.py
  - path: tools/test_review_mailbox.py
    commit: working-tree
    sha256: "eaade2925956682b43366725f0c66c49ec37eb8fc1e2ecede812b297a22d710b"
    snapshot: review/snapshots/REV-2026-12-23-004/tools/test_review_mailbox.py
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 4 second revision

I verified the four SHA-256 snapshot pins and compared both revised files with the working tree.
All 64 tests passed on Windows. Live validation returned the three expected warnings. In independent
temporary mailboxes, acceptance with a reopened finding was refused, malformed list fields were isolated,
premature acceptance and its child had no effect, and the scanner blocked an edit made before scanning.
The earlier late-snapshot, damaged ledger, withdrawal and private-marker checks also passed.

### MB-02 (required) Use the same validated bytes and eligible corrections for every effect

Two additional deterministic cases still change authoritative state. Both used the submitted test helpers.

1. **Change between reads.** Seed the ledger with a builder request and a builder clarification replying
   to it. On the next scan, use a wrapper around evaluate to replace the clarification with a withdrawal
   of the root just before calling the original evaluate. Keep the id and filename. This simulates a sync
   update after the first pass of scan_once. The scan returned no notification, status showed root
   withdrawn and the following scan also returned nothing. Lines 807-838 compare the ledger with one
   read and then evaluate and save another. The changed bytes become the new baseline without a breach.
   Capture the stable bytes once and use them through comparison, validation, state and ledger output.
   Alternatively defer the record if a re-read differs. Test that the withdrawal never takes effect,
   the original digest survives and the persistent edit is reported exactly once on this or the next scan.

2. **Duplicate correction.** Call Corrections.make on a fresh fixture. Add a clarification with the
   returned correction id and a different filename slug. The scanner reported both holders as duplicate-id
   yet listed the malformed original as an open thread with its corrected subject. In load_all,
   apply_corrections runs before duplicate rejection. A rejected correction must supply no header.
   Decide eligibility before applying it or invalidate the dependent record if its correction later fails.
   Assert that the original remains unparsed and outside active state while the correction is invalid.
   Verify a separate valid request remains available.

Please return a revision-complete with paired refs and both regression cases. Nine findings are closed.
This review covers the tool and one-shot checks. It grants no deployment or scheduling authority.
