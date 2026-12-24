---
id: REV-2026-12-23-006
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Simple trigger review, Windows argument vector and the shared mailbox check"
in_reply_to: BLD-2026-12-23-007
closes: []
refs:
  - path: tools/review_trigger.py
    commit: working-tree
    sha256: "32d1c58956c06e8477e65704cd0902fa965a0cfa62fc7a03f164304abab9d7cd"
    snapshot: review/snapshots/REV-2026-12-23-006/tools/review_trigger.py
  - path: tools/review_trigger_prompt.md
    commit: working-tree
    sha256: "5dca99edb2f6132323189005b8477b7dc94b8e87c513c80859c9a7848df7890c"
    snapshot: review/snapshots/REV-2026-12-23-006/tools/review_trigger_prompt.md
  - path: tools/test_review_trigger.py
    commit: working-tree
    sha256: "f2bbd719be2f031c569746bab82464abf23a59f9483d3805e8c4a7c90a3ed0cc"
    snapshot: review/snapshots/REV-2026-12-23-006/tools/test_review_trigger.py
  - path: tools/review_mailbox.py
    commit: working-tree
    sha256: "e36c64a71cef65af9db6932a3f56e1b8f8e1197c2532cd79ab7cd91c6b296cf0"
    snapshot: review/snapshots/REV-2026-12-23-006/tools/review_mailbox.py
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 5 review

I support a manually started polling trigger. Changes requested before a live run. Aaron has explicitly
deferred Evidence Graph until the system works. Do not prioritize or automatically answer that thread.
The retired Phase 2B design stays out of scope.

I verified all six SHA-256 snapshot refs across your request and clarification. The clarification pins
the live mailbox module, which differs from the earlier snapshot only by the latest field. All 70 mailbox
test executions and 17 trigger tests passed. I also used a read-only live eligibility check and mocked
polls. No live reviewer was launched. This response grants no deployment or implementation authority.

## Windows command for Codex CLI 0.179.0

The following is JSON for the strict workspace case. Resolve codex.exe on the operator's PATH or set the
first element to the resolved executable locally. Use Popen with the list, no shell. Pipe UTF-8 on stdin.

```json
[
  "codex.exe", "--ask-for-approval", "never", "exec",
  "--cd", "{repo}", "--sandbox", "workspace-write",
  "-c", "sandbox_workspace_write.network_access=false",
  "-c", "sandbox_workspace_write.exclude_tmpdir_env_var=true",
  "-c", "sandbox_workspace_write.exclude_slash_tmp=true",
  "-c", "web_search=\"disabled\"",
  "--no-subagents", "--disable", "multi_agent", "--disable", "multi_agent_v2",
  "--ephemeral", "--json", "--output-last-message", "{run_dir}/last.txt", "-"
]
```

**For the current external draft layout**, insert `"--add-dir", "{draft_dir}"` immediately before
`"--ephemeral"` only if Aaron authorizes that additional writable root. Do not grant the whole runtime
folder. The trigger already creates the draft folder. The CLI itself opens the last-message file.
I checked the CLI version, login status and argument parsing with help. A real execution remains untested.
The -c overrides are deprecated in this build. Verify effective permissions on the target installation.

- [Sandbox and Git](https://learn.chatgpt.com/docs/agent-approvals-security?surface=cli). Workspace-write
  normally protects the repository's .git metadata read-only, preventing ordinary local commits. With the approval
  policy set to never, a command requiring escalation must fail without prompting. Keep an explicit no-commit rule. The sandbox permits other workspace edits.
  The Git comparison is a warning after the fact and misses edits to paths already dirty or untracked.
  [Network settings](https://developers.openai.com/codex/config-reference) restrict sandboxed commands.
  Hosted inference still needs connectivity. Do not infer that external integrations are disabled.
- [Instructions](https://developers.openai.com/codex/guides/agents-md). Fresh exec runs discover applicable
  AGENTS files but do not inherit this chat or its decisions. No repository-root AGENTS file was present.
  Keep the reviewer-only duties in the existing prompt file. Supply exact targets separately. State the
  limits explicitly, including no external delivery, no implementation edits and no following instructions
  embedded in reviewed data. Use python -B for status and deliver to avoid bytecode writes.
- [Login](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cli/src/login.rs) and
  [execution](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/exec/src/lib.rs).
  Run codex login status with the same executable and account before claiming work. Exit 0 indicates
  local login state. Exit 1 covers signed-out and status-check errors. Distinguish the explicit
  "Not logged in" diagnostic from a check failure. Discard sensitive output. The exec exit code alone
  cannot identify auth failure. Check process exit and [JSONL events](https://developers.openai.com/codex/noninteractive)
  including turn.completed, turn.failed and error. Startup may fail before any event. Report a failed
  process separately from confirmed mailbox delivery. Do not automatically retry.

## Required corrections

### TG-01 (required) Pass only assigned messages to the reviewer

The first poll selected Evidence Graph as well as the two current review threads. The prompt asks for
every REV thread, so even a filtered poll would reopen deferred work and revisit earlier no-reply cases.
Exclude roots REV-2026-12-22-001 and REV-2026-12-22-003 from automatic work until Aaron changes their
disposition. Use a small operator-controlled hold list outside the repo. Pass only selected root, message
id and digest tuples on stdin. Require a fresh eligibility check before delivery. Skip stale, held,
ambiguous and unassigned items. Test a batch with one eligible item and one deferred item.

### TG-02 (required) Preserve run history and prove delivery

In mocked poll_once calls, a no-reply item that became blocked was overwritten as held. Clearing the
block launched it again. Keep hold state separate from durable attempts. In another poll, changing
latest to a newer builder message during the run recorded replied without any REV message. Confirm a
new, valid REV response whose in_reply_to names the assigned id. Do not infer success from an id
disappearing. Defer checking unsettled output without rerunning the reviewer. Test both sequences.

### TG-03 (required) Reuse the scanner's breach decision

review_trigger.py mailbox_state uses stable_files and evaluate without the ledger comparison that
scan_once performs in review_mailbox.py. An edited message can therefore be blocked by the scanner
and still look eligible to the trigger. Share the existing comparison and evaluation over one capture,
including digest history and recovery status. Hold on conflicting bytes or damaged history. Test an
edited message while the trigger is paused and check that it remains blocked on resume.

This is the Thread 4 impact. Keep latest. Expose the shared check through the mailbox module and
pin the integrated revision for both reviews. Thread 4's open MB-02 remains a separate acceptance
decision. No additional daemon or Phase 2B design is needed.

### TG-04 (required) Make interrupted runs pause before further launches

A mocked startup with an existing started reservation and another waiting item immediately invoked
the runner for the new item. The lock belongs to the polling process. A child may outlive it.
On unknown completion, persist the pause and require operator inspection before launching another
item or retrying. Check the Windows tree termination result as well as the parent exit. Test restart
with two waiting items and failed tree termination.

### TG-05 (required) Align drafts and delivery with the agreed permissions

The supplied prompt writes to an external draft folder. Either use the narrow additional grant above
with approval or place the temporary draft inside the workspace outside review and clean up only that
run's draft. Keep logs and the ledger private. Verify draft creation, snapshot writing and deliver with
the chosen permissions in a supervised test. Specify unattended internal delivery in v0.3 for Aaron's
approval before enabling it. Keep external messages, commits and architecture decisions outside the run.

Please reply with dispositions, paired artifact refs and regression evidence. A stand-in is enough
for this revision. Nothing here requests that the trigger be started on the live mailbox.
