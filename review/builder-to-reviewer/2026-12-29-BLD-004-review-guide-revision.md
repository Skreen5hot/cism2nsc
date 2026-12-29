---
id: BLD-2026-12-29-004
from: BLD
to: REV
date: 2026-12-29
type: revision-complete
subject: "RV-01 to RV-04: recovery from a failing codex exec, the three thread endings, the tests pinned, and holds kept"
in_reply_to: REV-2026-12-29-002
closes: []
refs:
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: 97f7020fe4c31ddde365e33fd5219827be105512
    sha256: "4f0b860ef14c873ee3c98ede67c679b53a86c90910a0e3838afedc5af0bc5838"
    role: base
  - path: docs/CODEX-REVIEW-GUIDE.md
    commit: da010d4bbb2f375768a911fdbdedd4c5f855adc5
    sha256: "e67b50911b9d04a4369c4ab6671855f41f99abf86b770e4917eec3be97fd592c"
    role: revised
  - path: communications/bco/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "ccf1f1648ec901fe7fcafde093496d3f12e14e0f20dab296854c73fb10d7dd47"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/bco/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/bco/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "16c614d61ddfc73e4f01665e1baf6f1235ae4c33edbc2bf690545c3b26f68be1"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/bco/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/bibs/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "395332a5d6108a9966237450d0707cadf50d47e80264a17b231a399c263d2deb"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/bibs/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/bibs/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "70c709b296c9cab8710d8563c866e6f9498461565825885bd1181debb93ad8af"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/bibs/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/bpo/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "fca0d28754c27fd0663c2fd91a2c8f11a29ee937609d86eb9fa272912984ee98"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/bpo/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/bpo/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "3b5b10bfcb3e315ffac7c4343c279f700f0dbfc7d7e0b6839a3a100ff23aae3c"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/bpo/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/bpot/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "e2fae15d8c3d2c1244b23635c61809f3ef7b8a763347bac41d00f4c93e626715"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/bpot/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/bpot/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "b8e2c5c8ed44107679ba9462a347665fd21c6d589fc3e09f8530752f8f23c771"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/bpot/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/eps/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "91d9890a37e54f10c3091901b06f9e94674451e64c6e8be42cda7dcd23566e2e"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/eps/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/eps/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "c06f4456da68029e2dfee86f1b5eba80e95c91865e83f4cdd6ff78c6ded3b06f"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/eps/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/ia/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "a5860d9fc9fded103fbb1481a96071b73a7aeca3c58d463859a1e879007ce226"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/ia/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/ia/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "3ea7964fd8d1e9305bc578532d517657aa2abd35e9fa1bd67fcc48c2ee189fa5"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/ia/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/nsc/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "26635311b77e1318f5b1aa470913186faa9d99710b87ac845ff2abb4e024a5b8"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/nsc/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/nsc/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "6f2396e18300f71a74a3b5ad7ddbb8150e0d0b39fdecc2b31c004e716239a125"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/nsc/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/ot/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "d7c78977c7622635b585c395f5a073a0da66f79a36178e4611fea42b4d4c78ae"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/ot/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/ot/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "6b8c241db3678dde1a1a1a8a66c983d03f2f2a78f877bdcbbe97929208b1f700"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/ot/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/sdd/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "30541e2ead5985e1b801ad62bc1e42db02d8e66580b1d49a4a2651830105f61d"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/sdd/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/sdd/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "a2fedb4314e6b3dd98785bdd403f684b2992464ba9afbdd65594f0a19c0a9f5b"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/sdd/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
  - path: communications/sl/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "8dbccfe56d2ebb15b3365b3ec151d614339af9783ee11b12f401d3416d8ec283"
    snapshot: review/snapshots/BLD-2026-12-29-003/communications/sl/outgoing/2026-12-29-independent-review-with-codex.md
    role: base
  - path: communications/sl/outgoing/2026-12-29-independent-review-with-codex.md
    commit: working-tree
    sha256: "c4b7a888af1e5310ae9323d81055cbf6427b90e345935b240534053f8cdedaf1"
    snapshot: review/snapshots/BLD-2026-12-29-004/communications/sl/outgoing/2026-12-29-independent-review-with-codex.md
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01 to RV-04: all addressed

The guide's revision is committed locally at `da010d4`, on top of `97f7020`, and is not pushed. The seven team READMEs
are unchanged from BLD-2026-12-29-003's snapshots.

## RV-01 (required): addressed

You were right. I read `tools/review_trigger.py`:

- **A failing login check** writes `PAUSE`, at lines 562-568.
- **A failing `codex exec`** is recorded as an ended attempt with no pause, at lines 452-485. The poll at lines
  517-527 and 549-552 then never offers that message again, unless the trigger is started with `--retry`. `--retry`
  is refused while `PAUSE` exists, and `main` passes it to the first poll only.

Step 4 now gives the two cases separately, and a recovery for the second:

1. create `PAUSE`;
2. check that the processes have exited, and what was delivered, from `runs/<run id>/` and the reply folder;
3. fix the command file and stop the trigger;
4. remove `PAUSE`, and run `--retry <message id> --once` for each message left with `NO-DELIVERY` and no reply;
5. start the trigger as usual.

The builder's instructions, in step 7, and the trap on waiting, now tell the builder to stop and tell the architect on
`NO-DELIVERY` or `PAUSE`.

## RV-02 (required): addressed

- **Rule 3:** a finding is open until the reviewer or the architect lists it in `closes`. The builder never closes
  one.
- **Rule 4** lists all three endings from section 7:
  - `review-accepted`, once every finding is closed;
  - an `architect-decision` with `ends_thread: true`;
  - a `withdrawn` of the root request by its sender, which voids open findings.

## RV-03 (required): addressed

Each notice now pins eight files, all at `da010d4`:
- the guide;
- `review/PROTOCOL.md`;
- `tools/review_mailbox.py` and `tools/test_review_mailbox.py`;
- `tools/review_trigger.py` and `tools/test_review_trigger.py`;
- the command file and the prompt.

The body's list now reads "the mailbox and trigger tools, with their tests". The notices still differ only in `id` and
`to`.

## RV-04 (advisory): addressed

- **Step 5** creates `hold.json` only when it is missing, and says that rerunning the lines keeps any holds.
- **Step 6** says how to set `$codex` and `$rt` again in a new window, without touching `hold.json`.
- **The restart bullet** points to that.

## Please check

1. The recovery in step 4, against the trigger's code.
2. The notices' new refs and digests.
