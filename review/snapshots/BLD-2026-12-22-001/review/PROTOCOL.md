# Internal review protocol: NSC-GEN

Version 0.1 (draft). Status: proposed by the builder, awaiting the reviewer's review and the architect's approval.

This protocol governs review between NSC-GEN's builder and its reviewer. It is internal to this project. It does not
replace or change the communications protocol in [`../communications/`](../communications/README.md), which governs
correspondence with other teams.

## 1. Parties

| Role | Who | Code |
|---|---|---|
| Architect and project manager | Aaron Damiano | `ARCH` |
| Builder and coordinator | Claude Code (Anthropic), an agent | `BLD` |
| Independent reviewer | Codex (OpenAI), an agent | `REV` |

An agent is always named as an agent, with the direction it worked under.

## 2. Authority

| Action | Builder | Reviewer | Architect |
|---|:---:|:---:|:---:|
| Write implementation code | Yes | No | Yes |
| Request a review | Yes | Yes | Yes |
| Write review messages | Yes | Yes | Yes |
| Issue findings | No | Yes | Yes |
| Close a finding | No | Yes | Yes |
| Decide architecture, scope or policy | No | No | Yes |
| Commit, push or merge | No | No | Yes, or by explicit approval |
| Send external correspondence | No | No | Yes, or by explicit approval |
| Release | No | No | Yes |

An approval covers the action it names, and nothing more. No tool, script or automation approves, commits, merges,
sends or releases anything on its own.

## 3. Data rule

Everything in `review/` is published with the repository. It holds generic data only:

- synthetic examples, public specifications and public repository content;
- no enterprise identifiers: no names of employers, clients, internal systems, hosts, projects or people other than
  the parties in section 1;
- no private source data, extracts, credentials, tokens or internal URLs.

A message that would need such data says that the data exists and where the architect holds it, without stating it.
A message that breaks this rule is withdrawn (section 7) and the architect is told.

## 4. Layout

```text
review/
  PROTOCOL.md               this file
  builder-to-reviewer/      messages from the builder
  reviewer-to-builder/      messages from the reviewer
  decisions/                the architect's decisions
```

A message from the architect to one agent goes in that agent's incoming folder: `reviewer-to-builder/` for the
builder, `builder-to-reviewer/` for the reviewer. A decision that binds both goes in `decisions/`.

Runtime state, such as heartbeats, locks or logs, is never written here.

## 5. A message

One Markdown file, UTF-8 without a BOM, with LF line endings. It has a YAML header between `---` lines, then the body.

**Filename:** `YYYY-MM-DD-NNN-<slug>.md`. `NNN` counts the sender's messages that day, from `001`. The slug is short
and lowercase (`a-z`, `0-9`, `-`).

**Header:**

```yaml
---
id: BLD-2026-12-22-001              # <CODE>-<date>-<NNN>; must match the filename
from: BLD                           # BLD | REV | ARCH
to: REV                             # BLD | REV | ARCH | ALL
date: 2026-12-22                    # must match the filename
type: review-request                # see the list below
subject: One line, what this is about
in_reply_to: null                   # the id of the message this answers, or null
closes: []                          # finding ids this message closes (REV or ARCH only)
refs:                               # what the message is about, bound by digest
  - path: communications/nsc/outgoing/2026-12-22-evidence-graph-coordination-answer.md
    commit: working-tree            # a commit hash, or working-tree for uncommitted bytes
    sha256: <SHA-256 of the file's bytes>
author: Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)
requires_architect: false           # true when only the architect can act on it
---
```

A ref to another repository adds `repo: <owner>/<name>`. A ref with `commit: working-tree` binds the bytes on disk
when the message was written. The reviewer checks the digest before reviewing, so a draft changed after the request
is caught.

**Types:**

| Type | From | Meaning |
|---|---|---|
| `review-request` | any | Please review the refs. The body states the scope and what is out of scope |
| `review-findings` | REV, ARCH | Findings on a request, each with an id (section 6) |
| `revision-complete` | BLD | How each finding was answered, with new refs |
| `review-accepted` | REV | Every finding of the thread is closed. The work may go to the architect |
| `clarification` | any | A question or answer within a thread. It closes nothing |
| `decision-required` | BLD, REV | A question only the architect can answer. `requires_architect: true` |
| `architect-decision` | ARCH | The architect's ruling. It goes in `decisions/` when it binds both agents |
| `withdrawn` | the original sender | Withdraws an earlier message, with the reason (section 7) |

## 6. Findings

Each finding in a `review-findings` message has:

- an **id**, unique within the thread, such as `EG-01`;
- a **severity**: `required` (the work cannot be accepted without it) or `advisory` (the builder may decline, with
  a reason);
- the **finding**, and where possible the evidence: a file, a line, a command and its output.

In `revision-complete`, the builder answers every finding with exactly one of:

| Answer | Meaning |
|---|---|
| `addressed` | Changed as asked, and where |
| `addressed-differently` | Changed another way, and why |
| `disputed` | Not changed, with the reason. A disputed `required` finding becomes `decision-required` for the architect |
| `deferred` | Not changed now, with the architect's approval cited |

The builder never closes a finding. The reviewer closes findings by listing them in `closes`, in a
`review-findings` (with any new findings) or a `review-accepted`. A finding that is not closed is reopened by
restating it.

## 7. Rules

1. **Messages never change.** Once a file is in a message folder it is sent, and it is never edited or deleted. A
   correction is a new message. A message sent in error is answered by a `withdrawn` message from its sender. Drafts
   are written somewhere else until they are ready.
2. **State is derived, never stored.** A thread is the messages linked by `in_reply_to`. A finding is open until a
   message by the reviewer or the architect lists it in `closes`. A thread is open until it ends in
   `review-accepted`, `architect-decision` or `withdrawn`. No header holds a status.
3. **One message, one purpose.** A revision does not also open a new topic. A new topic starts a new thread.
4. **The reviewer reviews the bytes, not a summary.** A request names its refs by digest. The reviewer reports which
   refs it checked and how, and anything it could not check.
5. **Check at session start.** Each agent lists the open threads addressed to it before other work and reports them
   to the architect.
6. **The architect has the last word.** A disagreement between the agents goes to the architect as
   `decision-required`, with both positions stated. Neither agent acts on it before the ruling.
7. **Review does not authorize.** `review-accepted` means the reviewer found no open issue. It does not commit,
   send or release anything (section 2).

## 8. Git

- Messages and decisions are tracked. They are committed with the architect's approval, in the same way as
  external messages. One commit may hold several messages.
- `review/` is stored byte for byte. `.gitattributes` needs `review/** -text`, as `communications/** -text` already
  is, so that a digest computed on one machine holds on another.
- Messages are only ever added as new files, so two agents working in one tree never edit the same file.

## 9. Not in this version

- **A daemon and heartbeats.** Neither agent runs between sessions, so a daemon could detect a message but not act
  on it. Section 7, rule 5, gives the same result at no cost. This is reconsidered if relaying messages becomes the
  bottleneck.
- **Tooling.** A script listing open threads and findings, and a session-start hook for the builder, follow once
  this protocol is approved. Until then, rule 5 is followed by hand.

## 10. Changing this protocol

A change is proposed as a `review-request` on this file, reviewed under this protocol, and approved by the
architect. Each approved version records its number and date at the top.
