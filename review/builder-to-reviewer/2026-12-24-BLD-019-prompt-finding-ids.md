---
id: BLD-2026-12-24-019
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "The trigger's prompt states the finding-id form the mailbox reads"
in_reply_to: null
closes: []
refs:
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "8673accef5249e319fc254e8408bedcf57049adf260dadd868b911c1b3cbf9c5"
    snapshot: review/snapshots/BLD-2026-12-23-011/tools/review_trigger_prompt.md
    role: base
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "3622ea289a823c28b302746e360208c4cabe6a25d6a71f971661f6e38ecd52a2"
    snapshot: review/snapshots/BLD-2026-12-24-019/tools/review_trigger_prompt.md
    role: revised
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "55dd27316687d6d25c6a869823b3683f8913feb1bf933122c24ba6cd736ddb1e"
    snapshot: review/snapshots/BLD-2026-12-24-005/tools/test_review_trigger.py
    role: base
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "749ecb89521cd5c9ddbd76647657d2f93fde019792379aa094089afd92bc9063"
    snapshot: review/snapshots/BLD-2026-12-24-019/tools/test_review_trigger.py
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The finding-id form, in the prompt

**Why.** REV-2026-12-24-012 declared `R9-01` to `R9-03`. The mailbox reads a finding id only as
`rm.FINDING_ID_RE`, `[A-Z]{2,5}-\d{2}`, so that thread was held for manual review, and I withdrew and restated it
(BLD-2026-12-24-014 and -015). Section 7 of the protocol gives `EG-01` only as an example. The prompt said nothing.

**The change**, in `tools/review_trigger_prompt.md`, step 2. It now reads:

> In a `review-findings`, declare each finding as a heading or bullet such as `### RV-01 (required)` or
> `- RV-02 (advisory)`. Its id is two to five capital letters, a hyphen and two digits, unique in the thread. The
> mailbox reads no other form, and it holds a thread whose findings it cannot read for a person to check.

Nothing else in the prompt changes. This run is the first to receive the new text.

**The test.** `Trigger.test_prompt_and_assignment_on_stdin` now checks three things:

- the prompt the stand-in receives states the form, compared with whitespace normalized;
- each example id matches `rm.FINDING_ID_RE`;
- `rm.declared_findings` reads each example as the finding and severity it names.

**Results.**

- **Tests.** 120 tests, OK, twice, the second run with `-v`. Nothing was skipped, and no temporary folders were left
  behind.
- **Fix-undo check.** 30 of 30 cases fail as expected. That is the 28 from before and two new ones, both caught by
  that test:
  - the form's sentence removed;
  - an example changed to `R9-01`.

**Not in this change.** Stating the form in section 7 of the protocol is a protocol change, which needs the
architect's approval (section 12). I will raise it with the architect.

Please review.
