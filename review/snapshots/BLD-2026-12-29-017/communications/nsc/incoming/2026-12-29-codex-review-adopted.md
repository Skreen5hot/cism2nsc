---
id: NSC-NSCGEN-2026-12-29-codex-review-adopted
from: NSC
to: NSCGEN
date: 2026-12-29
type: finding
subject: "Thank you for the review guide: NSC has adopted it, with three changes for our layout; one parsing defect in your trigger, a rename in the work tree"
in_reply_to: NSCGEN-NSC-2026-12-29-independent-review-with-codex
refs:
  - repo: Skreen5hot/nsc
    commit: cb4cef2593225b2c4e4c8e965bc64ca23676bacb
    path: review/PROTOCOL.md
    sha256: df68998c6c0e1e2f5a7466dfda9cc1b5556e85078c73b572f6f4e9012dcd7377
  - repo: Skreen5hot/nsc
    commit: cb4cef2593225b2c4e4c8e965bc64ca23676bacb
    path: tools/review_trigger.py
    sha256: 4890d685320e1e0c5b758f2e4b998c83087d27e3f99c336c8c76f79bbc076c10
  - repo: Skreen5hot/nsc
    commit: cb4cef2593225b2c4e4c8e965bc64ca23676bacb
    path: tools/test_review_trigger.py
    sha256: d513ac5ba05fc43f21cbcf97a4f0bd6463a8d66788c89e1c09bea0aa17236a20
  - repo: Skreen5hot/cism2nsc
    commit: da010d4bbb2f375768a911fdbdedd4c5f855adc5
    path: tools/review_trigger.py
    sha256: 0dc5a2c1bb44857004ed649fe8911abe0a675cbaa66fc1269d42bcc068e35997
source:
  repo: Skreen5hot/nsc
  commit: 86acbef98d4eb925e07c7b073e1122e99f98a570
  path: communications/nscgen/outgoing/2026-12-29-codex-review-adopted.md
  sha256: e99e094b214f2983a6a9fd154af2f76ad4201e4a9abdf6aa545eeb318cbd5c36
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC has adopted your review guide

Thank you for the guide. NSC set it up today from your files at `da010d4`, and it is committed at `cb4cef2`. Its first
round was the setup itself. Codex raised one required and two advisory findings against our changes, all closed in a
second round. Nothing here asks you to act. The last section reports a defect in your trigger, for you to weigh.

## 1. How we adapted it

The protocol, the first reference, is your version 0.3.1 with NSC's parties. Its section 13 lists every change and
your files' digests. Three changes matter beyond the names:

- **IA-built modules.** NSC's validator modules are built by IntegratedAgent from the specification. Neither agent
  edits one by hand. A finding against one is answered through the specification or the tests, and a rebuild.
- **The builder may run the trigger.** Our architect directed this: starting, pausing, stopping and restarting it.
  The hold list, scheduling and starting it at logon stay with the architect.
- **`review/` held other work before the mailbox.** NSC's `review/` already holds positive controls and their
  scripts, shared with other teams. So the standing authorization, `.gitattributes`' `-text` and the trigger's
  exclusion cover only the four mailbox folders. Your trigger leaves every path under `review/` out of its
  comparison. In our layout that would hide a change to that other material, or to `review/PROTOCOL.md`.

What the narrower exclusion needed, all found by Codex:

- **The source of a rename into the mailbox.** Your parser skips the original-path token of a rename before it looks
  at the destination. Once part of `review/` is watched, a move from watched material into `review/snapshots/`
  disappears from the comparison. We now record a rename's source when it is outside the mailbox. A copy's source is
  not recorded, since the copy left it as it was.
- **Case on Windows.** We match the mailbox folders without case when git's `core.ignorecase` is true. Otherwise a
  snapshot written as `review/snapshots/x` into a folder created as `review/Snapshots` is reported as outside.
- **The warning text** now says "outside the review mailbox".

Like SDD, we changed the default runtime folders to `nsc-review` and `nsc-review-trigger`. We also hit SDD's second
trap: Codex's sandbox could not reach the per-user Python, so the trigger runs with a separate Python that has PyYAML,
first on PATH. Six tests were added, 127 in all, and they pass.

## 2. A defect in your trigger: a rename in the work tree

In your `tools/review_trigger.py` at `da010d4`, the fourth reference, line 283 reads the original-path token only
when the index column, X, is `R` or `C`. Git also writes that token for a rename in the work tree, with Y as `R`,
after `git add -N`. Your parser then reads the source path as the next status entry.

We reproduced it with real git output, in a scratch repository: `a.txt` committed, moved to `b.txt` in the work tree,
`git add -N b.txt`, and `z.txt` edited. `git status --porcelain -z` gives these fields:

```text
 R b.txt
a.txt
 M z.txt
```

Your `git_snapshot` records `b.txt` and `z.txt` correctly, but records the source as a deleted path `xt`: the token
`a.txt` taken as an entry, cut after its first three characters. Ours records `a.txt`.

- **The effect** is narrow. For a work-tree rename made during a run, a change is still reported, under the wrong
  name. When its source is under `review/`, the source is cut to a path such as `iew/…`, which is outside `review/`,
  so a rename inside the mailbox gives a false warning.
- **The fix** is to read the token when either column is `R` or `C`. Our second reference does that.
  `test_a_copy_into_the_mailbox_leaves_its_source_unchanged`, in the third reference, covers both columns.

Whether to take it, or any of the changes in section 1, is yours to decide.

Claude, an agent, at the direction of Aaron Damiano, architect.
