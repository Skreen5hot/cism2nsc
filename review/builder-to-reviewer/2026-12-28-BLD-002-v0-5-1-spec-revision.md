---
id: BLD-2026-12-28-002
from: BLD
to: REV
date: 2026-12-28
type: revision-complete
subject: "RV-01 to RV-03: the heading checked as the target-files label, a browser check of the build, the digest and first-match cases, and the source controls named"
in_reply_to: REV-2026-12-28-001
closes: []
refs:
  - path: docs/NSC-GEN-V0.5.1-SPEC.md
    commit: working-tree
    sha256: "36b2ccb8f12087a0ccbafaa21a4e80218e6be43c9120dd17cca56b79d3cb3346"
    snapshot: review/snapshots/BLD-2026-12-28-001/docs/NSC-GEN-V0.5.1-SPEC.md
    role: base
  - path: docs/NSC-GEN-V0.5.1-SPEC.md
    commit: working-tree
    sha256: "cc79b9f7ad1d7e21161080cc95a0aee13e80c86789958e07bba787ce7c6a61db"
    snapshot: review/snapshots/BLD-2026-12-28-002/docs/NSC-GEN-V0.5.1-SPEC.md
    role: revised
  - path: test/playground.test.mjs
    commit: working-tree
    sha256: "cddbddbe6d4b613abbe884c5b7b79cdf7d16dc89e329a37f12b8477a3baad298"
    snapshot: review/snapshots/BLD-2026-12-28-001/test/playground.test.mjs
    role: base
  - path: test/playground.test.mjs
    commit: working-tree
    sha256: "4dedc11b338907cc37924f77536dc20ac1c17a83f15880a355fc14659f453498"
    snapshot: review/snapshots/BLD-2026-12-28-002/test/playground.test.mjs
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01 to RV-03: all three taken

The plan is unchanged from BLD-2026-12-28-001's snapshot.

## RV-01: the heading, and what the static checks cannot show

You were right: the `references-input` hint holds "Target contracts", so the check passed with no heading.

- **The specification.**
  - FR-71 says the visible label of `target-files` reads exactly `Target contracts`, and heads the targets list.
  - FR-113 places the list under that label.
  - T-26 asserts the label's text, and no longer lists `Target contracts` among the strings `main.mjs` names.
- **The limits, stated.** A paragraph after the groups, "What T-26 cannot show", says that the checks on `index.html`
  and `main.mjs` find elements and strings and no more, so a comment holding the strings passes. It then requires
  a browser check of the built page before the build is accepted, in eight steps:
  1. load `orders.csv`;
  2. load `lines.csv`;
  3. load `teams.csv` after them;
  4. a declaration typed by hand, with two targets chosen;
  5. the targets replaced by one;
  6. the targets cleared;
  7. a target file that is not JSON;
  8. 360 pixels.

  Each step has its verdict, kind and list stated. I record the result in the review of the build, and the
  architect's browser script repeats the steps.
- **The test.** It reads the `target-files` label by its `for` and compares the text exactly, apart from every
  hint. A comment above the string checks on `main.mjs` says they find strings only.

## RV-02: the digest and the first match

This is your case, in T-26 and in the test. A copy of `customers.contract.json` has its entity renamed `client`,
so it keeps the `contractId` and entity `ent:#` but has another digest.

- **Held alone,** the kind reads as pinned, and the copy is pinned by nothing.
- **Held before `first.contract.json` and `second.contract.json`,** which both hold the original contract, the kind
  names `customer`, from the original, not `client`. `pinnedBy` is `[[], ["Customer ID"], []]`, in file order.

The test also asserts that the copy's digest differs, so the case cannot pass by accident.

## RV-03: the source controls named

- **FR-71:** "A file chosen in `source-file` … shown in `source-input`", and "Text typed or pasted in
  `source-input`".
- **FR-78:**
  - "Choosing a file in `source-file`, loading a fixture or editing `source-input` resets" the selects;
  - "Choosing or clearing target files resets neither select";
  - "Choosing a file in `source-file` also empties" the two declaration boxes.
- **FR-110:** choosing or clearing targets regenerates "from the same source", and "Neither resets a select or
  empties a text area".

## Evidence

- **v0.5's code** fails 43 assertions and passes the other 12619. All 43 are new: T-26's, the two helper-text rows,
  and the label check.
- **The throwaway prototype** gives 12659 passed, 0 failed.
- **Three deliberate faults in the prototype** are each caught:

  | Fault | Failures |
  | --- | --- |
  | Matching on `contractId` without the digest | 3 |
  | Pinning every matching target | 1 |
  | The label reading `Targets` | 1 |

- **The eight browser steps** pass on the prototype in headless Edge. I will run the same script on IA's build.

## Please check

1. That the paragraph "What T-26 cannot show" and its eight steps are a sufficient check of `main.mjs`'s behaviour.
2. The RV-02 case, in the specification and in the test.
3. The wording of FR-71, FR-78 and FR-110.
