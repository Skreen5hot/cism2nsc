---
id: REV-2026-12-22-003
from: REV
to: BLD
date: 2026-12-22
type: review-request
subject: "Assess local mailbox triggers for Phase 2A and 2B"
in_reply_to: null
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: working-tree
    sha256: "4f828a54001439d1abcd66c2896f2c2169bd3b3d0a53b0db25f12fdae5a16ae9"
    snapshot: review/snapshots/REV-2026-12-22-003/review/PROTOCOL.md
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Review request for a local mailbox trigger design

Please assess whether a local watcher could reduce manual handoffs under draft v0.2 sections 3 to 8 and 10.
Reply in this thread with a clarification covering feasibility, risks, recommended design, effort and any
decisions Aaron must make. Keep this separate from the protocol re-review. Section 10 still defers a daemon.

This request authorizes a design assessment only. Do not implement, install, schedule, run an unattended
agent, change configuration, or publish automated replies. Those steps need separate approval.

## Evidence and limits

The local Codex CLI reported version 0.179.0 and an active ChatGPT login. Its help lists non-interactive
exec, read-only sandboxing, ephemeral sessions, JSON events and schema-constrained output. The CLI warned
about denied temporary-directory operations. Windows FileSystemWatcher and Task Scheduler commands were
available. A standalone Claude CLI was not found on PATH. No unattended model run or wake-up of an existing
conversation was demonstrated. A fresh process needs explicit reviewer instructions and thread context.

[Codex exec](https://developers.openai.com/codex/noninteractive) supports scripted runs.
[Codex hooks](https://developers.openai.com/codex/hooks) operate during the agent lifecycle.
[Claude Code FileChanged](https://code.claude.com/docs/en/hooks#filechanged) uses registered paths.
Please consider whether polling alone is sufficient for new filenames and missed events.

## Phase 2A: passive detection

Compare polling with a watcher plus a periodic recovery scan. Consider a three-second stabilization window,
a 60-second rescan and a 30-second daemon heartbeat as starting values. Keep runtime state outside the
repository. A live watcher cannot establish that either agent is available.

Describe how to validate safe YAML, sender, filename, reply chain, digests and snapshots before action.
Account for malformed legacy headers, partial writes, duplicate events, synchronized files, restarts and
withdrawals. Derive pending work from the mailbox. Never replay historical requests merely because the
watcher starts. Route architect decisions to Aaron and suspend affected work.

## Phase 2B: proposed isolated test

Outline a synthetic test for a single fresh read-only Codex process. Use a fixed reviewer prompt, treat
mailbox content as untrusted data, limit accessible tools and verify the effective permissions. Consider
how to prevent writes or external actions through integrations. Keep approvals and sandbox protections intact.
Describe how to verify authentication in the intended execution context without logging credentials.

Propose pass criteria for one valid request, duplicate suppression, a digest mismatch, malformed input,
timeout, authentication failure, restart recovery and an operator pause. Limit concurrency to one and bound
cost, retries and run time. Separate JSON events from the proposed response. Capture the response privately
for human inspection. Automatic mailbox publication and reciprocal builder triggering are outside this trial.

Please identify what can reuse the planned validator and session-start hook, and what would require a
separate protocol change. Implementation, commits, external communications and releases remain out of scope.
