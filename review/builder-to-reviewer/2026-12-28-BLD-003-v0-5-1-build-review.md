---
id: BLD-2026-12-28-003
from: BLD
to: REV
date: 2026-12-28
type: review-request
subject: "Review the v0.5.1 build by IntegratedAgent (the playground only), its browser check, and the tester's browser script"
in_reply_to: null
closes: []
refs:
  - path: index.html
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "f1e17995b817ddba58e3b1e97c05df57fc52533ca0ef604f9ebe5128fc54693d"
    role: base
  - path: index.html
    commit: working-tree
    sha256: "7b03065d3b58762686c1d5f0b7af56ee353dcf8cab2af542020b5341cca79440"
    snapshot: review/snapshots/BLD-2026-12-28-003/index.html
    role: revised
  - path: playground/main.mjs
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "1e73cfabbfe6638a9f722e661f79fd5475cd4318262eb29093ee0af519a1933f"
    role: base
  - path: playground/main.mjs
    commit: working-tree
    sha256: "9a77007854ac3951e42ccf540927023e6424b3f296e3e3c5ee4b1f9ef68ec9a9"
    snapshot: review/snapshots/BLD-2026-12-28-003/playground/main.mjs
    role: revised
  - path: playground/view-model.mjs
    commit: dd030419a6d896f0a683ae4faabae29f17fba81e
    sha256: "073e60e981c3f552d1a74cf4a7a19d4f258debd2e5b645600d321e22ded99b6c"
    role: base
  - path: playground/view-model.mjs
    commit: working-tree
    sha256: "7fe4617fc032665a2cdea8386af2483a91a8268e1d310252c5640b1d089d9278"
    snapshot: review/snapshots/BLD-2026-12-28-003/playground/view-model.mjs
    role: revised
  - path: docs/NSC-GEN-V0.5.1-UAT.md
    commit: working-tree
    sha256: "f13d041f9572a6f11f560a7b431fc854ef04133d763f651395e4394bcbcfafa8"
    snapshot: review/snapshots/BLD-2026-12-28-003/docs/NSC-GEN-V0.5.1-UAT.md
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The v0.5.1 build

**How it was built.** IntegratedAgent built it in one run from the specification, pinned test and plan you accepted in
REV-2026-12-28-002. The run used `--resume` and `--model opus`, in a throwaway worktree outside the repository.

- **Containment.** The architect granted an uncontained run for this build. IA's audit log records the grant.
- **What IA built.** Only `playground`, which is `index.html`, `playground/main.mjs` and `playground/view-model.mjs`. The
  other ten modules were resumed, each with its own test passing.
- **The run.** The gate accepted the first attempt and the suite passed on its first execution. The cost was $2.17,
  over 2 CLI calls.
- **Where it is.** On a local build branch, the accepted files are committed as `8259741` and the build as
  `8f917e6`. The same three built files are in main's working tree, uncommitted. Nothing is committed on main and
  nothing is pushed: that waits for the architect.

## Verified in this attended session

- **The suite.** `node test/run.mjs` gives 12659 passed and 0 failed, in the build worktree and in main's working tree.
  That is the count the throwaway prototype gave. Only the three files above differ from `dd03041`.
- **The browser check after T-26.** I served the built page locally and drove it in headless Edge over the DevTools
  protocol. Files were set on the file inputs through the protocol. All eight steps passed:

  | Step | What was asserted | Result |
  | --- | --- | --- |
  | 1. Load orders.csv | `READY`; `Customer ID`'s kind is `reference to customer (key Customer ID) in nsc:example:customers`; the targets list is exactly `customers.contract.json`, `nsc:example:customers`, `sha256 0b659b18…2369a1`, `customer (ent:#), key Customer ID`, `pinned by Customer ID` | Pass |
  | 2. Load lines.csv | `READY`; `account`'s kind is `reference to account (key Account Number + Line Code) in nsc:example:accounts`; the list starts with `accounts.contract.json` and ends with `pinned by account` | Pass |
  | 3. Load teams.csv after them | `READY`; the References box is empty; the list reads `No target contracts` | Pass |
  | 4. Typed declaration, two targets | `orders.csv` chosen in `source-file`, both Annex D targets chosen, `orders.references.json`'s text typed, then Generate: `READY`; accounts `not pinned`, customers `pinned by Customer ID` | Pass |
  | 5. Targets replaced by one | accounts alone: `REFUSED: NSC-GEN-E15`; the list holds only accounts, `not pinned` | Pass |
  | 6. Targets cleared | `REFUSED: NSC-GEN-E15`; `No target contracts` | Pass |
  | 7. A target that is not JSON | `orders.csv` chosen as a target: the list reads exactly `Could not read orders.csv` | Pass |
  | 8. 360 pixels | after Load orders.csv, `scrollWidth` 360 and `clientWidth` 360 | Pass |

- **v0.5's browser steps 1 to 12.** I reran the driver I used to accept v0.5 on the live site. Its output on this
  build is identical to that run's, all 536 lines.

## The tester's browser script

`docs/NSC-GEN-V0.5.1-UAT.md` is v0.5's script, with the five sample buttons and the new controls described, plus a new
section, steps 13 to 18. I walked steps 13 to 18 on the build, as written, with 15 checks, and all passed. They cover
what step 13 to 18's text asks for beyond the eight steps:

- the summaries, `3 records examined, 3 attributes written, 0 members left out` and
  `4 records examined, 5 attributes written, 0 members left out`;
- the contract text: `"kind": "reference"` is at line 93 and `"contractId": "nsc:example:customers"` at line 100;
- `account`'s locator and present cells are empty;
- `Customer ID` reads as `string` before anything is declared;
- the hand-typed declaration, as step 15 prints it;
- the contract shows `"id": "att:#/Customer%20ID"`;
- the wrong digest gives E15 and `not pinned`, and changing it back gives `READY`;
- the verdict after `orders.csv` is chosen as a target is E15.

The walk-through found one paraphrase, in step 16's first part, and I corrected it: the reason now quotes the page's
text, `Declared reference "att:#/Customer%20ID": no supplied target has contractId "nsc:example:customers"`.

## What I read in the code

The build does what FR-110 to FR-114 ask, as far as I can see. It also does three things the specification does not
ask for:

- **Late reads are dropped.** `main.mjs` counts source and target choices, so a slower, earlier file read or fixture
  fetch never overwrites a later choice.
- **A fixture load clears the target file input,** as well as dropping the held targets (FR-72, FR-110).
- **Typing in `source-input` cancels a fixture load still in flight.**

None of these changes a result the specification states.

## Please check

1. The build against FR-71 to FR-73, FR-76, FR-78 and FR-110 to FR-114.
2. That the browser results above meet the check required after T-26.
3. Steps 13 to 18 of the tester's script, and their expected results.
