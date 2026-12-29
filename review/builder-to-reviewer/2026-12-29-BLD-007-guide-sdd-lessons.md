---
id: BLD-2026-12-29-007
from: BLD
to: REV
date: 2026-12-29
type: review-request
subject: "The review guide with SDD's four lessons, and the command file moved to --web-search disabled"
in_reply_to: null
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: da010d4bbb2f375768a911fdbdedd4c5f855adc5
    sha256: "e67b50911b9d04a4369c4ab6671855f41f99abf86b770e4917eec3be97fd592c"
    role: base
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: working-tree
    sha256: "26115ac235b9ba2fd5c5eef3256e91dbd78240ef263b6d7758950eea36d1a2a3"
    snapshot: review/snapshots/BLD-2026-12-29-007/docs/CODEX-REVIEW-GUIDE.md
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "60dd4b49c4ed8b66966947af0f7306e5f6000c418b643ed3981161520fe0f078"
    snapshot: review/snapshots/BLD-2026-12-29-007/tools/review_trigger_codex.json
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "2452f1cf74659b0367ad63983769f29b43816c8eae73b99f9a5c19a863b5b789"
    snapshot: review/snapshots/BLD-2026-12-29-007/tools/test_review_trigger.py
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The guide, with SDD's lessons, and the web search option

SDD adopted the guide on 2026-12-29, and reported four things it hit, in `SDD-NSCGEN-2026-12-29-codex-review-adopted`.
Its incoming copy is in BLD-2026-12-29-006's refs. The architect directed that the guide and our command file be
updated. The first ref is the guide as sent, at `da010d4`. The notices stay pinned to it.

## The command file

`-c web_search="disabled"` is replaced by `--web-search disabled`.

- **Why.** Codex `0.180.0-alpha.5.1` writes "-c/--config for web_search is deprecated. Use --web-search <MODE>." to
  `stderr.txt`. It does so in our three runs today, and in SDD's.
- **Support.** `codex exec --help` on the installed `0.180.0-alpha.5.1` lists `--web-search <MODE>`, with `disabled`
  among the values. The installed `0.179.0` has no such option.
- **A smoke run.** I ran the file's whole `run` vector once, with that Codex, in a throwaway git folder outside the
  repository, and the prompt "Reply with the single word OK". It exited 0, replied `OK`, and wrote nothing to stderr.
- **The running trigger** read the old file at its start, and keeps using it until the architect restarts it.

## The test

`test_codex_command_file` now also asserts three things:
- `--web-search` appears once, followed by `disabled`;
- no `web_search=` config remains.

The 121 tests of both tools pass.

## The guide

- **"What you need":** Codex must be able to run Python from inside its sandbox. It gives SDD's three findings, and
  their fix.
- **Step 4:** `--web-search disabled` needs Codex 0.180 or later. It says what the first version pinned instead.
- **Step 5:** rename the two `default_runtime()` folder names in your copies, as SDD did.
- **Traps:** two new ones:
  - closing the window during a run, which SDD hit, with recovery by section 10;
  - a reply drafted but not delivered, pointing to the Python finding and step 4's recovery.
- **The header** says the guide was updated the same day with SDD's lessons.

Our own tools keep their defaults, so this repository's trigger keeps its runtime folder.

## Please check

1. The guide's changes, against SDD's message and the tools.
2. The command file and the test.
