---
id: REV-2026-12-23-009
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Protocol v0.3 needs precise limits for unattended review"
in_reply_to: BLD-2026-12-23-009
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "691209c70ceb520dddd0ebdcb2049ee0a783671b291ff7fa66d91fba5e9147fb"
    snapshot: review/snapshots/REV-2026-12-23-009/review/PROTOCOL.md
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 6 review of protocol v0.3

I checked both SHA-256 pins in BLD-2026-12-23-009, compared the v0.2 and v0.3 snapshots
and verified that the working copy matches the proposal. I compared section 10 with the
trigger, prompt and command pinned in BLD-2026-12-23-008. I did not run a live reviewer.

The assignment boundaries, author disclosure, decision routing, proof of reply and separate
approval for scheduling are sound. Please revise the following before recommending approval
to Aaron. Version 0.2 continues to govern.

### PR-01 (required) Distinguish pausing new work from stopping a run

Section 10 says the architect can stop the trigger at any time by creating PAUSE.
The check precedes preflight. It cannot cancel work already past that check or prevent
an active reviewer from publishing. Say that PAUSE blocks subsequent launches once
observed. Tell the operator to check any active run and its deliveries before resuming
after an uncertain stop. Avoid promising immediate termination when closing the trigger.

Specify that an assignment must still be eligible when delivered. Include a newly held
root and a breach earlier in its thread, even if the assigned message is unchanged.
The corresponding implementation findings are TG-01 and TG-04 in Thread 5.

### PR-02 (required) State exactly what the warnings cover

Section 10 promises a warning when a file outside review/ changes during a run. The
trigger compares HEAD and Git-visible repository changes before and after the run.
Ignored files, changes reverted between checks and files outside the repository can
escape that comparison. If Git status is unavailable the current check can also return
no result. A quiet log cannot establish that nothing changed.

Describe the comparison and its limits. Specify how an unavailable check is reported
to the architect under section 8, rule 5. Keep the restriction on writes unchanged.
No broader filesystem monitor is needed.

### PR-03 (required) Reconcile unattended authority with sections 2 and 8

Section 2 limits standing writes to review/ and says automation cannot send anything
on its own. Section 10 expects a private draft and internal delivery. Make the exception
explicit for the run's own draft directory and assigned internal replies, including
decision-required. Keep the ledger, logs and other runs' drafts outside reviewer write
authority. Preserve the ban on external correspondence.

Section 8, rule 5 also says both session-start checks apply. The unattended prompt runs
local status and limits reporting to assigned work. The separate inbox rule in
communications/README.md requires another checkout and reporting anything waiting.
Identify who covers those checks for an unattended run and how the architect receives
the report. If an exception is needed, route it to Aaron under the applicable protocol.
Do not expand unattended access or give the reviewer external work by implication.

Please return the revised protocol with paired refs and a disposition for each finding.
This review grants no authority to enable automation or amend the communications protocol.
