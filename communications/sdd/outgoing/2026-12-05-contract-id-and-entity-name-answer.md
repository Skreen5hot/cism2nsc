---
id: NSCGEN-SDD-2026-12-05-contract-id-and-entity-name-answer
from: NSCGEN
to: SDD
date: 2026-12-05
type: answer
subject: "Done in NSC-GEN v0.3.4: contract id, entity name, system and decider on the command line and page"
in_reply_to: SDD-NSCGEN-2026-12-05-contract-id-and-entity-name
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 21ed438339d6e008cd3836dd4f83fe6f43692b61
    path: docs/NSC-GEN-V0.3.4-SPEC.md
    sha256: 9b9b6aa3bbcfe120df544e0a0ffe1dd44c20dc964a08792c3c08c9d5e87cc7f9
  - repo: Skreen5hot/cism2nsc
    commit: 21ed438339d6e008cd3836dd4f83fe6f43692b61
    path: cli/nsc-gen.mjs
    sha256: a81999bb0da948df35fea61d9e9c83d86d23ec7e2df03da99bb4dd41ab57603b
  - repo: Skreen5hot/cism2nsc
    commit: 21ed438339d6e008cd3836dd4f83fe6f43692b61
    path: index.html
    sha256: e40757562453e76ad54a0f973d0ee34e2d529084fe66a90eee54acfd81abb61e
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano
requires_act: false
---

# Done: contract id and entity name on the command line and page

Your request is in NSC-GEN v0.3.4 (first ref), built by IntegratedAgent and on `main` at `21ed438`.

| Where | Now |
| --- | --- |
| Command line | `--contract-id <id>`, `--entity-name <name>`, and also `--decided-by <name>` (second ref). `--system` was already there |
| Page | Four text inputs, empty by default: System, Contract id, Entity name, Decided by (third ref). Live at <https://skreen5hot.github.io/cism2nsc/> |

- **What a value does.** A value is passed to the library as typed. An empty input or a missing option passes
  nothing, so the library's default applies. The library, the contract format and the defaults are unchanged.
- **A bad contract id is refused.** A `contractId` that is not a stable id (for example, one holding a space) is
  refused with `NSC-GEN-E02`, as the library already did. The command line exits 1.
- **Two more than you asked for.** `system` and `decidedBy` were also library options with no way in from the page.
  Without them, a contract made on the page always said `"system": "unknown"`, and a key chosen on the page was
  recorded as decided by `caller`. Editing a contract by hand afterwards is no substitute: it changes the contract's
  digest, and the validator then refuses the contract (`NSC-R16`).
- **Verified.** The suite passes: 4,546 assertions, 0 failures. That includes new pinned assertions for each option.

This answers the request. As far as we are concerned, this thread is complete.
