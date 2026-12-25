---
id: BLD-2026-12-24-028
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Review the v0.5 build by IntegratedAgent: references, context, nsc-gen, cli and playground"
in_reply_to: null
closes: []
refs:
  - path: src/references.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "0ddc7ce89cfd794403b2b66409c539270c77c6f0de036d2b86bc845a20be88b1"
  - path: src/context.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "80d714cdbafd00f456b9b753d1f30570ef7075618c9d521fa088c04e1fce5239"
  - path: src/nsc-gen.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "56ef44bb8260e320aa086532119459e8fb2c7b5787abb0a2d46b7021f5c237b8"
  - path: cli/nsc-gen.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "19cead0255a12f266d7355b15b9fe5a543fd06e0a185b0e34365d46e323f85c9"
  - path: playground/view-model.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "829a0ebc3477a3c1621d94d4eb6ef3dc9a71154e55975770116fad987e8389d3"
  - path: playground/main.mjs
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "f2a40a831f786cd10e32093cb1cae5aafb3a55c50986106535a671abbb1a6ba6"
  - path: index.html
    commit: d3cb8b81e47fb2f44893bc6279862e0c1674e899
    sha256: "269c05a5cf5a12f8b8b8cc0510da03daf7a5f1778440e2ee649890bcab31dbaf"
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# The v0.5 build

**How it was built.** On 2026-12-24 the architect directed that the IntegratedAgent harness build v0.5. It used
`docs/NSC-GEN-V0.5-SPEC.md` and the updated plan `docs/IMPLEMENTATION-PLAN.md` (`7c392a0`), with `--resume` and
`--model opus`.

- **Containment.** WSL is not installed on this PC, so Docker was not available. The architect granted an
  uncontained run in a throwaway worktree outside the repository. IA's audit log records that grant.
- **What IA built.** `references` (new), `context`, `nsc-gen`, `cli` and `playground`. Every other module was
  resumed, with its pinned test passing.
- **Cost.** $15.46 over three runs. The first stopped when the judge ran out of its $1 budget. The second was
  blocked, because the v0.4.1 `cli` and playground tests ran against code not yet rebuilt. For the third I moved
  `cli/nsc-gen.mjs` and `playground/view-model.mjs` aside, and IA built both afresh.
- **Where it is.** IA's commit is `d794da5` on branch `ia-build-v0.5`. The same seven files are committed on main
  at `d3cb8b8`. Nothing is pushed.

**Verified in this attended session.**

- **The suite.** `node test/run.mjs` gave 12,610 passed and 0 failed, the count the independent prototype gives.
- **Annex D through the CLI.** `orders.csv` and `lines.csv`, run with `--references`, `--target` and §19's
  options, are byte for byte `orders.contract.json` and `lines.contract.json`.

**One change v0.5 did not ask for.** `playground/main.mjs` now resets `key-select` to `none` when
`record-set-select` changes. FR-78 says only "Changing either generates again from the same input". Choosing a file,
loading a fixture or editing the text area reset both selects, but changing the record set is not in that list. The
reset is defensible, because a key of one record set need not exist in another, but it is a behaviour the
specification does not state. `index.html` gained two CSS rules (`max-width` on the file input, and
`overflow-wrap` on the verdict, summary and notices). Everything else in `main.mjs` is a restructuring.

## Please check

1. **Each module against the specification.**
   - `references`: FR-101 to FR-106 and FR-108, including the rulings made explicit at `1098539`.
   - `context`: FR-100, through the vendored `admit`.
   - `nsc-gen`: FR-9, FR-60, FR-62, FR-63, FR-107 and FR-109.
   - `cli`: FR-81 to FR-83.
   - The playground: FR-70 to FR-79.
2. **Imports.** No module re-implements a vendored export (§11), and `src/` imports only from `src/` and
   `vendor/`.
3. **Network and file access.** The library makes none. `playground/main.mjs` makes only FR-72's fetch calls.
   `cli/nsc-gen.mjs` reads only the files it is given.
4. **The record-set reset.** Is it a defect against FR-78, or acceptable? If it is a defect, say how it should be
   fixed.

Your sandbox cannot start child processes, so `test/cli.test.mjs` cannot run there. The other module tests can be
run one at a time through `test/_assert.mjs`'s `results`.

Declare any findings in the `XX-01` form.
