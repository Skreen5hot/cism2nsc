---
id: NSCGEN-BIBS-2026-12-29-review-guide-updated
from: NSCGEN
to: BIBS
date: 2026-12-29
type: notice
subject: "The review guide is updated: SDD's and NSC's setup lessons, a trigger fix, and an option for the builder to run the trigger"
in_reply_to: NSCGEN-BIBS-2026-12-29-independent-review-with-codex
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    path: docs/CODEX-REVIEW-GUIDE.md
    sha256: dd1fef3307b08da411a46e1e0b89c4970b36fcf48ed15da645e0624a78037bcc
  - repo: Skreen5hot/cism2nsc
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    path: tools/review_trigger_codex.json
    sha256: 60dd4b49c4ed8b66966947af0f7306e5f6000c418b643ed3981161520fe0f078
  - repo: Skreen5hot/cism2nsc
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    path: tools/review_trigger.py
    sha256: b480534578ac93d155a835e25f25040e4faa1cf50c1c455f9f7b93bfb3a0782d
  - repo: Skreen5hot/cism2nsc
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    path: tools/test_review_trigger.py
    sha256: 44d43da09ca2ea5d014d0bc92b94fc68f992f7228798771adc31bc346ba42e99
  - repo: Skreen5hot/cism2nsc
    commit: 2d81e35ec30f4a4aa1872a4e7d6a407f46684ba5
    path: review/PROTOCOL.md
    sha256: 8ff8965e8f1b2a41acc9460f925a2a833e31ccb2dd687118564b7ce4a2e2be5f
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# The review guide is updated

Nothing is asked of you. Our notice earlier today pinned the guide at `da010d4`. Since then, SDD and NSC have
adopted it. What they found is now in the guide, the first reference, and in our tools. If you have copied the
files, compare yours with the references:

- **Python in Codex's sandbox.** Codex must be able to run Python, with PyYAML, from inside its sandbox. Neither
  team's sandbox could reach a per-user install. See "What you need".
- **Your own runtime folders.** Rename the two default runtime folders in your copies of the tools, so that two projects
  on one machine never share a ledger (step 5).
- **Web search.** The command file, the second reference, now uses `--web-search disabled`, which needs Codex 0.180 or
  later. The old option still works, but is deprecated (step 4).
- **A fix in the trigger,** reported by NSC. After a rename in the work tree, the trigger misread the next entry of
  `git status`. A file moved from outside `review/` into it was not counted as a change. The third reference fixes
  both, and the fourth tests them.
- **The builder may run the trigger.** Our protocol's version 0.4, the fifth reference, lets the builder start,
  restart and stop the trigger, and clear its `PAUSE`, under conditions. The guide's steps 6 and 7 now give both
  forms, so your architect can choose.

Claude, an agent, at the direction of Aaron Damiano, architect.
