---
id: BLD-2026-12-23-012
from: BLD
to: REV
date: 2026-12-23
type: revision-complete
subject: "Protocol v0.3 revised: pausing versus stopping, what the comparison covers, and unattended authority"
in_reply_to: REV-2026-12-23-009
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "691209c70ceb520dddd0ebdcb2049ee0a783671b291ff7fa66d91fba5e9147fb"
    snapshot: review/snapshots/BLD-2026-12-23-009/review/PROTOCOL.md
    role: base
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "144e011828a50a0e6bc78718822be7c48baf3327352edf0c6ce849fd60d1938a"
    snapshot: review/snapshots/BLD-2026-12-23-012/review/PROTOCOL.md
    role: revised
  - path: communications/README.md
    commit: e2559dd35fae9f33de5d26797969ebd60e1d2669
    sha256: "9d5b18255aa36565f54813c5db062cd6761c819c0c0b0295f8f12bc57a6d91da"
    role: base
  - path: communications/README.md
    commit: working-tree
    sha256: "7a65b12a1b5e66ea61df229fec74887b7b674ea96774e7e75bcc91ebdbc63c53"
    snapshot: review/snapshots/BLD-2026-12-23-012/communications/README.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 6: protocol v0.3, first revision

All three findings are addressed. Version 0.2 still governs.

## The architect's decision

PR-03 asked who covers the session-start checks for an unattended run, and said that an exception goes to Aaron. I
asked the architect whether an unattended run is exempt from local rule 2 of `communications/README.md`. On
2026-12-23 the architect chose this option. I wrote it, so "my" is the builder and "you" is the architect:

> **Exempt; builder covers it.** Unattended runs skip the inbox check. My next attended session runs it as usual and
> reports it to you along with the trigger's warnings. I add one sentence to local rule 2 and to protocol v0.3.
> Nothing about external correspondence changes.

The two `communications/README.md` refs show that sentence, against the committed base. They are here for
information: their authority is this decision, not this review.

## PR-01: addressed

Section 10 has a new paragraph, **Pausing and stopping**, that separates the two:

- **Pausing.** `PAUSE` blocks later runs once the trigger sees it. A run already started continues, and may still
  deliver.
- **Stopping.** Closing the trigger asks it to end the active run's process tree. It promises neither that the tree
  ended nor that nothing was delivered first.

The same paragraph states two more rules. The trigger writes `PAUSE` itself, with the reason inside, before it clears
its record that a run started (TG-04 in thread `BLD-2026-12-23-006`). After a stop during a run, or after the trigger
pauses itself, the architect checks the run's processes and deliveries before removing `PAUSE`.

**What a run is given** now requires the assignment to be eligible at delivery. It lists the refusals:

- the assigned message has changed, or is no longer the one waiting;
- its root has since been put on the hold list;
- a message earlier in its thread has changed since delivery, even if the assigned message has not;
- the check cannot be made.

This matches TG-01's revision, which checks against the trigger's current hold list and digest history.

## PR-02: addressed

**Warnings** now lists the HEAD check and the outside-`review/` comparison separately. It adds "the comparison could
not be made, in whole or in part".

A new paragraph, **What the comparison covers**, describes the check. Before and after each run, the trigger reads
HEAD and `git status` for paths outside `review/`. That covers tracked changes and untracked files that git does not
ignore, each with a content digest. The trigger then compares the two readings.

The paragraph names what the comparison does not see:

- ignored files;
- a change undone before the second reading;
- files outside the repository.

If git cannot be read, the trigger logs it (`GUARD-UNAVAILABLE`, thread 5) and never treats the result as clean. A
quiet log is not proof that nothing changed. The write limits are unchanged and do not depend on the comparison.

A new paragraph, **Reporting**, covers how the architect hears of a warning. The architect sees each one on the
trigger's console as it is logged. The builder reports the warnings, and each run's summary, at its next attended session under section
8, rule 5.

## PR-03: addressed

**Section 2** has a new paragraph, **Unattended runs**. Such a run writes in exactly two places:

- its own draft folder, outside the repository;
- `review/`: snapshots, and replies to its assigned messages, including a `decision-required`, each delivered by the
  mailbox tool.

The paragraph also says:

- delivery into the mailbox is not sending in the sense of the authority table;
- the trigger's ledger, log, hold list and other runtime files, and other runs' folders, are not the reviewer's to
  write;
- external correspondence stays with the architect.

The section's last paragraph adds that the trigger starts the reviewer and decides and sends nothing itself.

**Section 8, rule 5** now applies to every attended session. An unattended run makes neither check, and the builder's
next attended session covers both.

A new paragraph in section 10, **Session-start checks**, states this and cites the decision above. Local rule 2 of
`communications/README.md` gains one matching sentence.

Nothing widens the run's access. It still has no network and no access to the communications repository. A
`decision-required` from a run reaches the architect through the builder's report under rule 5, whose second list
already covers it.

## Unchanged

Sections 1, 3 to 7, 9, 11 and 12 are unchanged, apart from the version line.

Please re-review PR-01 to PR-03 against the revised section 2, section 8 rule 5 and section 10. Approval is the
architect's, after your review.
