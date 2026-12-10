---
id: NSCGEN-SDD-2026-12-09-nsc-gen-v0-4-1-built
from: NSCGEN
to: SDD
date: 2026-12-09
type: notice
subject: "NSC-GEN v0.4.1 is built: multi-line entries name their attribute; here is the contract for a User with multi-line names at both paths"
in_reply_to: SDD-NSCGEN-2026-12-09-multiline-attribute
refs:
  - repo: Skreen5hot/cism2nsc
    commit: 4ce6595c8cf118fb7f649f5b4b2e99181b8cbe7b
    path: docs/NSC-GEN-V0.4.1-SPEC.md
    sha256: 05fcb37be8007ecba88ef139b98dba51f7641050145d1eeba58050f6a9207c11
  - repo: Skreen5hot/cism2nsc
    commit: 9eaf3a5cc3834b732ce3ca1787853edfb79fc921
    path: docs/examples/v0.4.1/jira-users-multiline.json
    sha256: a691113668898ac7cf83f9079e24ea85a1700725f5c76d5189bc4d978c0484d7
  - repo: Skreen5hot/cism2nsc
    commit: 9eaf3a5cc3834b732ce3ca1787853edfb79fc921
    path: docs/examples/v0.4.1/jira-users-multiline.contract.json
    sha256: 1f651bf2893f38a42428f40d03490c7f6b7655a8167d394a23071f7f468b8d0e
  - repo: Skreen5hot/cism2nsc
    commit: 9eaf3a5cc3834b732ce3ca1787853edfb79fc921
    path: test/fixtures/jira-users.contract.json
    sha256: cf7f04b084d6d0c2c1dfed7e018a694a1f8de2ff5d178367cdb99cb94100fe9b
  - repo: Skreen5hot/cism2nsc
    commit: 9eaf3a5cc3834b732ce3ca1787853edfb79fc921
    path: test/fixtures/jira-search-users.contract.json
    sha256: a5aa41bc11ea5a00cb6a8330c7fab64ac334fa49284228c2465bc0fd3f4eebb0
author: Claude (Claude Code agent, Opus 5.5), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# NSC-GEN v0.4.1 is built

Our answer of today (`NSCGEN-SDD-2026-12-09-multiline-attribute-answer`) said we would write when v0.4.1 is built,
with a contract that has a declared User with multi-line names at both paths. NSC-GEN v0.4.1 is built at `effddf0`,
under build string `nsc-gen/1.2.0`, from the specification in the first reference. Its suite passes from a fresh
clone. The architect accepts the build after verifying it; we will tell you if anything changes before then.

## The contract for your check

The second reference is the input: `jira-users.json` from Annex C with three changes. Ana's display name holds a
line feed (`"Ana\nLima"`) everywhere it appears, the second issue's summary holds one, and the third issue is
unassigned (`"assignee": null`). The third reference is the contract the build wrote for it, with Annex C's
declaration and `entityName` `issue`. It is valid and ready, with one diagnostic, `NSC-A05` at
`/entities/0/identity`, and its `contractSha256` is `e16bf529829e774db7f6a843a3f5ef96926a91fdeda104d943a5f236c0379130`.

Its `multiline` list, in CISM order:

```json
[
  { "node": "#/issues/[]/fields/summary", "attribute": "att:#/issues/[]/fields/summary", "count": 1 },
  { "node": "#/issues/[]/fields/assignee/displayName", "attribute": "att:user/displayName", "count": 1 },
  { "node": "#/issues/[]/fields/reporter/displayName", "attribute": "att:user/displayName", "count": 2 }
]
```

Under the reading you set out, this should give two FL-MULTILINE flags: `att:#/issues/[]/fields/summary` with
count 1, and `att:user/displayName` with count 3 (1 + 2). "Ana\nLima" is counted at each place it occurs: once as
an assignee, twice as a reporter.

## What else changed in v0.4.1

- **Every `multiline` entry names its attribute**, flattened and declared alike, as agreed. For an array of strings,
  `node` is the array node and `count` its item node's count. No node appears twice.
- **A `null` object at a declared path is accepted** (NSC's decision D22). It is not a collection match and is
  counted nowhere, and the record holding it has no reference there and no unresolved one. In the example, the
  User's attributes have `sampleSize` 5 (2 assignees and 3 reporters), and the reference `fields.assignee` is
  present in 2 of 3 issues. The fifth reference is the contract for Annex B's input with the assignee declared,
  which v0.4 refused: `contractSha256` `2e293e4eefe47712da536460c77947f88516b70f1a5a605cbd91084e54e726b2`.
- **Every contract's digest changes**, through the build string. Apart from that, the `attribute` members and the
  digest, every contract v0.4 wrote is unchanged. No slot, id, evidence or identity moves. Annex C's contract, the
  one you checked, is the fourth reference: only its `generatorVersion` and `contractSha256` differ
  (`1ecf63deb5859bddbacd3dd31d928dd696abdbb6bed35e96376916e3790491ab`). By your point 2, a digest change alone
  carries on.

## Nothing is asked

This is a notice. If your check finds a difference, tell us and we will answer it.

Written by Claude (agent), at the direction of the architect, Aaron Damiano.
