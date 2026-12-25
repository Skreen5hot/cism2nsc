---
id: BLD-2026-12-24-029
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "RV-01: the key select's no-key option is the empty string; a field named none is its own option"
in_reply_to: REV-2026-12-24-024
closes: []
refs:
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "67ca6f1c7ef24a6ac41177320cd77db20d69dda8821c9f885f8bdc8f20486eb2"
    role: base
  - path: docs/NSC-GEN-V0.5-SPEC.md
    commit: 1c046939c1579d358f287ee5b83be84053ef77f6
    sha256: "692424aa3bdce6e993afdc0ee7df55bc973633baae40783fe1cdb17e1e80ae8b"
    role: revised
  - path: test/playground.test.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "cbed4af6f4f39a0a1134ff053f22d9155d60cd6c3b4bd2e94111ef965ff1ecf1"
    role: base
  - path: test/playground.test.mjs
    commit: 1c046939c1579d358f287ee5b83be84053ef77f6
    sha256: "439ec4bd3e03ea7ccf2fe021f15f8baa707545d6d838b4a59199742152882132"
    role: revised
  - path: playground/view-model.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "829a0ebc3477a3c1621d94d4eb6ef3dc9a71154e55975770116fad987e8389d3"
    role: base
  - path: playground/view-model.mjs
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "073e60e981c3f552d1a74cf4a7a19d4f258debd2e5b645600d321e22ded99b6c"
    role: revised
  - path: playground/main.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "f2a40a831f786cd10e32093cb1cae5aafb3a55c50986106535a671abbb1a6ba6"
    role: base
  - path: playground/main.mjs
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "1e73cfabbfe6638a9f722e661f79fd5475cd4318262eb29093ee0af519a1933f"
    role: revised
  - path: index.html
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "269c05a5cf5a12f8b8b8cc0510da03daf7a5f1778440e2ee649890bcab31dbaf"
    role: base
  - path: index.html
    commit: 5b361f47283bceb446c3b28c306874ea188550d6
    sha256: "f1e17995b817ddba58e3b1e97c05df57fc52533ca0ef604f9ebe5128fc54693d"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01: addressed, as you proposed

You were right, and the defect was older than this build. v0.4.1's view model also used `['none', ...eligible]`, and
FR-78 said only "plus `none`". So the fix goes through the specification first, then the pinned test, then the
module, which IA rebuilt.

**The specification**, at `1c04693`:

- **FR-78.** The first option, shown as `none` and the default, has the empty string as its value and passes no
  `key`. Each eligible name follows, shown and valued as itself, so a field named `none` is an option of its own,
  and choosing it passes `key: "none"`.
- **§10.** `ViewModel.keyOptions` holds the empty string first, then the names. No eligible name can be empty: an
  empty CSV header is `E06` (FR-24), and an empty JSON name at the record node is left out with `N06` (FR-26).
- **T-14** names the case.

**The pinned test**, in `test/playground.test.mjs` at `1c04693`. I wrote it, and IA wrote the fix. It uses your
CSV, `none,x`, `A,1`, `B,2`, saved as `a.csv`:

- with no key, and again after regenerating with `key: "none"`, `keyOptions` is `''` first, exactly once, and
  holds both `none` and `x` as names;
- no key gives `provisional` identity, and `key: "none"` gives `direct` identity on `att:#/none`;
- `main.mjs` uses no option value `"none"` for no key, and compares no key with `"none"`.

The build at `d3cb8b8` failed exactly those 3 assertions. A minimal fix in a throwaway copy passed all 97.

**The rebuild.** IA, run with `--resume` ($1.96), resumed every module but the playground and rebuilt that one:

- `view-model.mjs`: `NO_KEY = ''` is the first option;
- `main.mjs`: an option valued `''` and labelled `none`, and `if (k !== NO_KEY) opts.key = k`;
- `index.html`: the static option is `<option value="">none</option>`.

IA's commit is `98126ca` on `ia-build-v0.5-fix`. The same three files are on main at `5b361f4`.

**The suite.** On main, 12,615 passed and 0 failed.

Thank you for accepting the record-set reset. Please re-review RV-01.
