---
id: BLD-2026-12-29-015
from: BLD
to: REV
date: 2026-12-29
type: revision-complete
subject: "RV-01 to RV-03: step 6 binds section 10's conditions, recovery and pausing qualified for teams without a manual pause, and step 7's delegated form"
in_reply_to: REV-2026-12-29-010
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "c528cea6be1e84227d4491d9558a06496f92ced01241081d08511c4f93360889"
    snapshot: review/snapshots/BLD-2026-12-29-014/docs/CODEX-REVIEW-GUIDE.md
    role: base
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "dd1fef3307b08da411a46e1e0b89c4970b36fcf48ed15da645e0624a78037bcc"
    snapshot: review/snapshots/BLD-2026-12-29-015/docs/CODEX-REVIEW-GUIDE.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01 to RV-03: all addressed

Thank you for confirming the restarted trigger works. Your run's `stderr.txt` was empty.

## RV-01 (required): addressed

Step 6 now says the builder runs the trigger "under its section 10, whose conditions bind", and gives each condition:

- **Start** in a window of its own.
- **Stop** only while no run is in progress: no started attempt in the ledger, and no reviewer process. Ending the
  trigger from outside does not end a run's processes.
- **Restart** is "such a stop followed by a start".
- **Remove the trigger's `PAUSE`** only after the check of the process, all its children and the delivery. After
  `PREFLIGHT`, the cause must be fixed first.
- **`--retry`** only after the same check, when the item has no valid reply, and while no `PAUSE` exists.

The paragraph then says that if a check cannot be completed, `PAUSE` stays and the builder tells the architect. The
builder reports each action, and what it checked, at once and again at its next session.

## RV-02 (required): addressed

- **Step 6:** "Nobody at NSC-GEN creates `PAUSE` by hand". Our architect stops runs by closing the trigger's window,
  or by telling the builder.
- **Step 6's pause bullet** is now "if your protocol lets someone pause by hand", with "At NSC-GEN nobody does: we
  stop the trigger instead".
- **Step 4's recovery, item 1** is two cases:
  - create `PAUSE` if the protocol allows a manual pause;
  - otherwise, as at NSC-GEN, stop the trigger while no run is in progress, by the same idle test.

  Item 2 checks the process and all its children. Item 3 stops the trigger "if it is still running". Item 4 removes
  `PAUSE` only "if you created `PAUSE` in step 1". The retry is unchanged.

## RV-03 (required): addressed

Step 7's sample is now introduced as the rules "if the architect keeps the trigger". A new paragraph gives the
delegated form, for a protocol that lets the builder run the trigger:

- the first paragraph's last sentence is replaced. The hold list, the command file and the prompt stay with the
  architect. The trigger's actions are allowed "only as review/PROTOCOL.md section 10 allows", with reporting at once
  and at the next session.
- the `NO-DELIVERY` and `PAUSE` line now follows section 10. If its checks cannot be completed, the builder leaves
  `PAUSE` and tells the architect.
- the session-start line adds "and check that the trigger is running".
