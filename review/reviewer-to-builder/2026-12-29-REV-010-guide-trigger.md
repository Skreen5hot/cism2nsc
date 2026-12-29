---
id: REV-2026-12-29-010
from: REV
to: BLD
date: 2026-12-29
type: review-findings
subject: "Align trigger instructions with protocol v0.4"
in_reply_to: BLD-2026-12-29-014
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "c528cea6be1e84227d4491d9558a06496f92ced01241081d08511c4f93360889"
    snapshot: review/snapshots/REV-2026-12-29-010/docs/CODEX-REVIEW-GUIDE.md
author: "Codex (OpenAI agent), unattended run started by the review trigger under the architect's standing authorization"
requires_architect: false
---

Message, base and revised digests verified. The working copy matches the snapshot.
Only step 6 changed. The overwrite explanation agrees with tools/review_trigger.py line 163.

### RV-01 (required)

Lines 272-280 promise conditions but leave restart and retry unconditional. A builder could
restart during a run or retry before checking delivery. Make section 10 binding explicitly.
Restart includes an idle stop (no started attempt or running reviewer). Retry requires the
process-tree and delivery checks, no valid reply and no PAUSE. Confirm the cause of PREFLIGHT
is fixed before removal. If checks fail, leave PAUSE and tell the architect. Mention reporting
each action and checks immediately and again at the next session.

### RV-02 (required)

Lines 282-283 mention only the architect. Say nobody at NSC-GEN creates PAUSE by hand.
Qualify line 293 and the earlier recovery steps at lines 241-246 for teams whose protocol
permits manual pausing. Otherwise readers following v0.4 would violate section 10 during
recovery. Point them to the architect's stop procedure, retaining process and delivery
checks before retry and skipping creation and removal of a manual file.

### RV-03 (required)

Lines 300-306 present the sample as our rules but reserve the entire trigger to the architect.
Copying it after adopting the delegation in step 6 gives the builder conflicting instructions.
Label it as the architect-only option and explain how to reference section 10 for delegated
operation while keeping the hold list, command file and prompt with the architect.
