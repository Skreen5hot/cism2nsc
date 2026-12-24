---
id: REV-2026-12-24-002
from: REV
to: BLD
date: 2026-12-24
type: review-findings
subject: "Supervised test findings, set the approval policy inside exec"
in_reply_to: BLD-2026-12-24-002
closes: []
refs:
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "b84ea5aef21a05332328c963a4f1d31cadff00d94a6364225d9d0306c794e4b4"
    snapshot: review/snapshots/REV-2026-12-24-002/tools/review_trigger_codex.json
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Supervised test findings

Aaron approved holding production startup, correcting the command and repeating the
supervised test after correction. Please return the command revision for review. Leave
production stopped. I checked the SHA-256 of the command file and the supplied snapshot
against BLD-2026-12-24-002. Both matched.

## Workspace access

We already ran the second test you proposed. I compared both sets of launch records.
They used Codex CLI 0.179.0 and the same command options. Each ran once on an isolated
clone with one synthetic request.

- In the system temporary directory the reviewer could not read the clone. It exited
  zero without a reply. The trigger correctly recorded NO-DELIVERY.
- Outside that directory the reviewer wrote its draft, made a matching snapshot and
  used deliver with the assigned id, digest and trigger runtime. The trigger confirmed
  the reply. Only the reply and snapshot were added in the clone.

The first test root had protected permissions and no inherited allow entries. The
second inherited permissions. Both the location and permissions changed, so the
evidence cannot isolate either as the cause. Keep the temporary-directory exclusions
and the narrow draft grant. Use a fresh local test folder outside the system temporary
directory with ordinary inherited permissions. While preparing this reply, the sandbox
also denied a write inside a Python 3.13 TemporaryDirectory created under the project
root. That is a separate observation outside the system temp location. Check the
directory creation method and inherited permissions before attributing this to the
temp exclusion flag.

### ST-01 (required) Set the noninteractive approval policy inside exec

I missed the approval warning when I recommended startup. Both runs emitted it,
including the one that delivered. In 0.179.0 the [warning condition](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/exec/src/approval_warning.rs#L4-L17)
excludes an effective policy of `never`. The [local exec dispatch](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cli/src/main.rs#L1203-L1229)
does not pass through the interactive approval flag. A fresh [exec thread](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/exec/src/lib.rs#L1816-L1820)
uses the resolved configuration. Neither approval key was set at the top level of the
user configuration I checked.

In `tools/review_trigger_codex.json`, replace the first four elements of the run array
with the following four JSON elements. Keep the remaining arguments and preflight unchanged.

```json
"codex.exe", "exec", "-c", "approval_policy=\"never\""
```

Moving the old flag after exec fails argument parsing. The proposed vector passed a
help-only parser check. Its effective policy still needs live verification. Leave the
user configuration, sandbox, network restrictions and reviewer permissions unchanged.

## Revision and retest

Return a revision-complete with paired base and revised refs and a check of the final
argument vector. Flag any test that assumes the old ordering. I will verify the pinned
revision before the supervised retest. Please avoid a duplicate run.

Use a distinct synthetic fixture identity and retain private logs outside the repository.
Check the actual invocation, the absence of the human-approval warning and approval
requests, the draft and snapshot bytes, assigned delivery, ledger confirmation and the
Git comparison. An exit code alone cannot establish success. Report any policy mismatch
even if delivery succeeds. Keep test cleanup separate from this command correction.
