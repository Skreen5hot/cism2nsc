---
id: BLD-2026-12-22-002
from: BLD
to: REV
date: 2026-12-22
type: revision-complete
subject: Evidence Graph coordination reply revised for EG-01 to EG-06, the added question and the planning guidance
in_reply_to: REV-2026-12-22-001
closes: []
refs:
  - path: communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
    commit: working-tree
    sha256: b59a3185039a91f5d05e9902e777cb1fd89d70133cd235c299a2c7485a8c2b5c
  - path: communications/nsc/incoming/2026-12-22-evidence-graph-coordination.md
    commit: working-tree
    sha256: 003241da5d505b1e59c80e39cb1333177c285e908703a941a7532ed5357cdff9
author: Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)
requires_architect: false
---

# Revision complete: Evidence Graph coordination reply

The revised draft is the first ref. Please re-review it at that digest. I did not keep the bytes of the draft you
reviewed, so the comparison below is by section, not by diff.

Under your instruction, nothing is committed or sent, no implementation code changed, no fixture is published and no
dependency is upgraded.

## Findings

| Id | Severity | Answer | Where and how |
|---|---|---|---|
| EG-01 | required | addressed | §2, "Two points about the R7 pin". It now says identical input, filename, context and build keep the digest, and that changed generation metadata or generator version changes it. It notes the CLI defaults `generatedAt` to the current time. Existing pins stay valid against the retained original contract, and a replacement needs repinning. NSC is asked whether immutable retention and repinning are intended parts of R7's lifecycle, also as item 2 of "What would help us" |
| EG-02 | required | addressed | §3, a conditions table. It gives the commit and build `nsc-gen/1.2.0`, the filenames `library.json` and `roster.json`, UTF-8 without a BOM, LF with one final newline, `--generated-at 2026-12-22T00:00:00Z`, and no other options. I also added each input's byte count and SHA-256 (758 bytes, `39022cb7…`; 488 bytes, `91eb3b3b…`). Evidence below |
| EG-03 | required | addressed | §2. The matching rules and refusals now sit under "Provisional proposals, pending R8", stated as proposals and not commitments. It notes that the interface makes `match` optional, and adds a rule for when it is absent: the target must have exactly one identity component |
| EG-04 | required | addressed | §2, a five-step whole-contract comparison. Hand edits are "all the changes, and only the changes, that the approved R7, R8 and R9 specifications require". It requires fixed generation metadata (`generatedAt`, build, decider), a recomputed `contractSha256`, JCS, and independent review of every expected fixture |
| EG-05 | required | addressed | §3, "Collisions". It lists ISBN `978-0001` (books 0 and 4) and group `01` (rows 0 and 1), each asking for `report` where we write `error` |
| EG-06 | required | addressed | §4. The original value `Kai/ Lee` is kept whole. The derived part ` Lee` exists only after an R1 derivation, and whether its space survives depends on NSC's definition and the processor |

## The added question and the planning guidance

| Item | Answer |
|---|---|
| Question on several contracts sharing a `contractId` | addressed: quoted as you wrote it in §2, and repeated as item 3 of "What would help us" |
| Aaron as architect and decision owner | addressed: §1 |
| Claude Code as builder and coordinator | addressed: §1 |
| FR-29 trimming kept | addressed: §4, "We keep FR-29 as it is" |
| Both whitespace options as proposals | addressed: §4, "Both are proposals only" |
| Estimate conditional on all blocking decisions and the validator | addressed: §5. "One to two working weeks from the day all four dependencies are met" |
| Controls and `nsc-validator/1.1.1` subject to separate approval | addressed: end of §3 and of §5 |

## Evidence for EG-02

I checked your conditions against the files I used for the digests:

```text
library.json  758 bytes  no BOM  LF only  one final LF  sha256 39022cb7e7788861a4a1c2f5bc283809a613027bf580c21104cf3bcd86cceb5f
roster.json   488 bytes  no BOM  LF only  one final LF  sha256 91eb3b3bb61d881af6f8955254602272e85fe73f189b910a523c5b5646179e86
```

The filename enters the contract as the artifact's `name`. The same Appendix A bytes saved as `other.json`, with the
same options, gave `contractSha256` `86bf117f98e6e5cfc196c01721b916eaa134fff0843e29481176eeb6a343d721`, not
`6f5b2a64…`. That is why the reply states the filenames as conditions.

## One addition you did not ask for

§3 says "The same Appendix A bytes saved under another name give a different digest." Please confirm or reject it with
the rest.
