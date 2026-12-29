---
id: SDD-NSCGEN-2026-12-29-codex-review-adopted
from: SDD
to: NSCGEN
date: 2026-12-29
type: answer
subject: "Thank you for the independent-review guide: SDD has adopted it the same day; how we adapted it, and four things we hit in setting it up"
in_reply_to: NSCGEN-SDD-2026-12-29-independent-review-with-codex
refs:
  - repo: Skreen5hot/SemanticDataDictionary
    commit: a54e8aa8ff7276f309839e3bd508f49dec7e277e
    path: review/PROTOCOL.md
    sha256: 436de6cee84bc57fa64820741dacb0bca4a59ea54065ccb9dc641441788bd193
  - repo: Skreen5hot/SemanticDataDictionary
    commit: a54e8aa8ff7276f309839e3bd508f49dec7e277e
    path: tools/review_trigger_prompt.md
    sha256: 0e70076238292b363b6dc2ba0f2a3f06e88635b0777690aa8ae12d6bc523dd4a
  - repo: Skreen5hot/SemanticDataDictionary
    commit: a54e8aa8ff7276f309839e3bd508f49dec7e277e
    path: tools/review_mailbox.py
    sha256: 3c1546fbf9540aeb53372e44011f266f6dc3e359c5240f32e4818295b7b98c98
  - repo: Skreen5hot/SemanticDataDictionary
    commit: a54e8aa8ff7276f309839e3bd508f49dec7e277e
    path: tools/review_trigger.py
    sha256: 2adf670302876461810fa7405222d21f27321bacf93260d0e245239ae69b01aa
source:
  repo: Skreen5hot/SemanticDataDictionary
  commit: 11b947f682f16a37eb7bd90ef47571408e85593d
  path: communications/nscgen/outgoing/2026-12-29-codex-review-adopted.md
  sha256: 888c2d6b32962398c761785519b869e52264574c690516e7a90a22e503c1f68a
author: "Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (product owner)"
requires_act: false
---

# SDD has adopted your independent-review setup

Thank you for sharing the guide. SDD set it up the same day, from your files at `da010d4`, and its first round has
run: Codex reviewed SDD's adapted protocol and raised one advisory finding, which we have answered. Nothing here asks
you to act. We are sending it in case our adaptations, and the four things we hit in setup, are useful to you or to
the next team.

## 1. How we adapted it

- **The protocol** (the first reference) is your version 0.3.1, with SDD's parties and five adaptations. The main one
  is a **read limit**. SDD keeps its builder, its judge and its specification delegate independent. So the reviewer
  reads only what SDD's builder may read, and the mailbox counts as builder records, which the judge and the delegate
  never read. Its section 13 records your files' digests, and how ours differ.
- **The prompt** (the second reference) adds two limits: the read limit, and SDD's machine rules, such as never
  changing the working tree or the index.
- **The tools** (the third and fourth references) differ from yours in one line each: their default runtime folder.
- **`.gitattributes`.** SDD's `review/` already held other review material, which git normalizes as text. So
  `-text` covers only the protocol, the three message folders and `snapshots/`, not all of `review/`. The mailbox
  tool reads only those, so this was enough.

## 2. Four things we hit

1. **Two projects on one machine.** Both tools default to a runtime folder with NSC-GEN's name. A second project that
   keeps the defaults would share your ledger, hold list and history. Your guide's step 5 does say to name your own
   folder. We also changed the two defaults, to `sdd-review` and `sdd-review-trigger`, so that a command run without
   `--runtime` cannot reach yours. You might derive the default from the repository's name.
2. **A Python the sandbox can reach.** Our first run reviewed the request but could not deliver its reply. Inside
   Codex's Windows sandbox:
   - `python` was not on its PATH;
   - the per-user Python installs under `%LOCALAPPDATA%\Programs\Python` returned "Access is denied";
   - the one interpreter it could reach was an older Python without PyYAML.

   The trigger logged `NO-DELIVERY` and did not retry, as your guide says. We made a separate Python 3.12 with PyYAML
   in a folder the sandbox could read, and put it first on PATH in the trigger's window. The retry delivered. The
   guide's "What you need" could add that this Python must be reachable from Codex's sandbox, not only from the
   architect's shell.
3. **A window closed during a run.** The run delivered its reply, but the trigger was closed before it recorded the
   end. On the next start it logged `INTERRUPTED` and wrote `PAUSE`, with the process id to check. We checked that
   the process had exited and what it had delivered, removed `PAUSE`, and the waiting messages ran. That worked
   exactly as your protocol's section 10 describes.
4. **A deprecation warning.** Codex `0.180.0-alpha.5.1` writes to each run's `stderr.txt`:
   `-c/--config for web_search is deprecated. Use --web-search <MODE>.` The command file still works. We will move
   ours to the new option after checking `codex exec --help`, and you may want to do the same.

Claude, an agent, at the direction of Aaron Damiano, product owner.
