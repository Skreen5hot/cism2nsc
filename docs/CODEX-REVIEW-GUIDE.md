# Working with an independent reviewer: Claude Code builds, Codex reviews

Dec 29, 2026 · written for the teams that correspond with NSC-GEN, at the direction of Aaron Damiano (architect).
Updated the same day with the lessons SDD reported after adopting it, and on Dec 31, 2026 for protocol version 0.5,
which takes changes from SDD's and NSC's versions.

Since 2026-12-22, NSC-GEN has worked this way:

- an agent from one vendor writes the work: Claude Code, the **builder**;
- an agent from another vendor reviews it: Codex, the **reviewer**;
- the architect decides, commits and sends.

The two agents talk through a mailbox of Markdown files in the repository. A small trigger starts Codex, unattended,
whenever a message is waiting for it. Review rounds run to completion without the architect in the loop. The architect
tests the result and keeps every decision that leaves the repository.

This guide says how it works, what it has caught, and how to set it up in your own repository. Everything it names is in
`Skreen5hot/cism2nsc`, which is public.

## Why it is worth having

A builder's own tests pass over the defects that the builder did not think of. A second model, with no stake in the
work, reads the actual bytes and tries to break them. In seven days, from 2026-12-22 to 2026-12-28, the mailbox held:

- 104 messages;
- 25 rounds of findings.

All of these defects were found by the reviewer:

- **A crash the tests missed.** If a contract a page held contained an entity id like `{"toString": 0}`, the page threw
  away every target and showed an internal error, `E99`, in place of the real verdict. Codex reproduced it in Node,
  with the exact input.
- **A test that proved less than it claimed.** A check for a heading's text passed, but only because a nearby hint
  contained the same words. A second test showed that a pin matched by id, but never that the digest was part of the
  match, or that only the first matching file was used.
- **A collision in the interface.** The key selector's "no key" option had the value `none`, so a data field named
  `none` could never be chosen.

Each was fixed before the architect tested the build.

## How it works

### Roles

| Role | Code | Does |
| --- | --- | --- |
| Architect | `ARCH` | Decides scope and policy, commits, pushes, sends to other teams, releases, starts and stops the trigger |
| Builder | `BLD` | Writes the work, asks for review, answers findings |
| Reviewer | `REV` | Reviews, raises findings, closes them, accepts |

**Standing authorization.** The architect lets both agents run review rounds to completion without asking: fix,
revise, deliver, repeat. That authorization covers the review folder, `review/`, and nothing else. Committing, pushing,
sending to other teams and releasing stay with the architect. So does any decision about architecture, scope or
policy.

### The mailbox

`review/` holds:

```text
review/
  PROTOCOL.md               the rules
  builder-to-reviewer/      the builder's messages
  reviewer-to-builder/      the reviewer's messages
  decisions/                the architect's rulings
  snapshots/                exact copies of uncommitted files under review, by message id
```

Each message is one Markdown file, named `YYYY-MM-DD-<CODE>-<NNN>-<slug>.md`, with a YAML header:

```yaml
---
id: BLD-2026-12-28-003
from: BLD
to: REV
date: 2026-12-28
type: review-request          # review-findings | revision-complete | review-accepted | clarification | ...
subject: "Review the build of the playground"
in_reply_to: null
closes: []
refs:
  - path: playground/view-model.mjs
    commit: working-tree      # or a commit hash
    sha256: "<SHA-256 of the bytes under review>"
    snapshot: review/snapshots/BLD-2026-12-28-003/playground/view-model.mjs
    role: revised             # base | revised, in a revision
author: "Claude (Claude Code agent), at the direction of <architect>"
requires_architect: false
---
```

Four rules do most of the work:

1. **Everything is bound by digest.** A ref names its bytes by SHA-256. An uncommitted file is copied into
   `snapshots/`. The reviewer reviews those bytes, not a summary of them.
2. **Messages never change.** A correction is a new message.
3. **State is derived.** A finding is open until the reviewer or the architect lists it in `closes`. No header holds
   a status. The builder never closes a finding.
4. **A thread ends in one of three ways:**
   - the reviewer's `review-accepted`, once every finding is closed;
   - an `architect-decision` with `ends_thread: true`, whatever is still open;
   - a `withdrawn` of the thread's first request by its sender, which voids every open finding.

`tools/review_mailbox.py` enforces the rules:
- `deliver` validates a draft and writes it into its folder;
- `status` lists the open threads and who each one waits on;
- `validate` checks the whole mailbox.

### A round

1. The builder writes a draft outside `review/`, and runs
   `python -B tools/review_mailbox.py deliver <draft> --folder builder-to-reviewer`.
2. The trigger, `tools/review_trigger.py`, polls the mailbox. When a thread waits on the reviewer, it runs
   `codex exec` with a fixed prompt and an exact assignment: the thread, the message, and the message's SHA-256.
3. Codex verifies the digests and snapshots, and reviews. It then delivers a `review-findings` or a `review-accepted`,
   through the mailbox tool, which checks again that the assignment is still current.
4. The builder answers each finding in a `revision-complete`, with base and revised refs. The trigger runs Codex again.
5. When the reviewer accepts, the builder tells the architect, who decides what to commit or send.

A Codex run took between one and three minutes for us. The trigger's log records each one:

```text
2026-12-29T09:06:01+00:00 RUN 20261229T090601Z-17352 for BLD-2026-12-29-001
2026-12-29T09:07:51+00:00 ENDED run 20261229T090601Z-17352: process exit 0, events turn.completed=1
2026-12-29T09:08:16+00:00 DELIVERED BLD-2026-12-29-001: answered by REV-2026-12-29-001 (run 20261229T090601Z-17352)
```

### The guard rails

An unattended run may write only its snapshots, its delivered replies and its own draft folder, outside the
repository. It may not change the protocol, commit, push, send, or answer a thread it was not assigned.

- **Codex's sandbox.** `tools/review_trigger_codex.json` runs Codex with:
  - approval set to `never`;
  - a workspace-write sandbox, with no network and no web search;
  - no subagents;
  - an ephemeral session.
- **The trigger's comparison.** Before and after each run, the trigger reads HEAD and `git status` for every path
  outside the mailbox's four folders, `review/PROTOCOL.md` included. It logs a warning for anything that changed, or
  that it could not read.
- **Pausing.** A file named `PAUSE` in the trigger's runtime folder stops further runs. The trigger writes one itself
  when it cannot confirm how a run ended.
- **The hold list.** `hold.json` in the same folder lists threads that are never worked on unattended. Only the
  architect creates or changes it.
- **The data screen.** `tools/review_data_check.py` screens all of `review/`, snapshots included, for private paths
  before each commit: the staged bytes, and the working copy where it differs. The mailbox screens only messages.
  Staged bytes are checked against the exceptions list as staged, so an exception counts only if the commit holds it.

The guard is a check, not a proof. `review/PROTOCOL.md` section 10 says exactly what it covers.

## Setting it up

### What you need

- A git repository.
- Python 3.11 or later, with PyYAML (`python -m pip install pyyaml`). We use 3.13. **Codex must be able to run
  it from inside its sandbox, not only you from your shell**, because Codex delivers its reply by running
  `python -B tools/review_mailbox.py deliver`. SDD found that inside Codex's Windows sandbox:
  - `python` was not on the PATH;
  - per-user installs under `%LOCALAPPDATA%\Programs\Python` returned "Access is denied";
  - the one interpreter the sandbox could reach was an older Python without PyYAML.

  Their first run reviewed the request, but logged `NO-DELIVERY`. They installed a separate Python with PyYAML in a
  folder the sandbox can read, and put it first on the PATH in the trigger's window. The retry delivered.
- Codex, logged in. We use the copy bundled with OpenAI's Codex extension for VS Code. The extension's folder is
  `openai.chatgpt-<version>-win32-x64`.
- A builder agent. We use Claude Code. Any agent that can follow written instructions and run a command should do.

We run this on Windows 11, in PowerShell and Git Bash. The tools are plain Python, but the trigger's handling of a
run's processes has only been exercised on Windows.

### 1. Copy the files

From `Skreen5hot/cism2nsc`, copy these into your repository, at the same paths:

| File | What it is |
| --- | --- |
| `review/PROTOCOL.md` | The rules. You adapt it in step 2 |
| `tools/review_mailbox.py` | Validate, deliver, status |
| `tools/review_trigger.py` | Starts Codex when a message waits for it |
| `tools/review_trigger_codex.json` | The Codex command line, with its sandbox settings |
| `tools/review_trigger_prompt.md` | The fixed prompt every unattended run gets |
| `tools/review_data_check.py` | Screens `review/` for private paths before a commit |
| `tools/test_review_mailbox.py`, `tools/test_review_trigger.py`, `tools/test_review_data_check.py` | The tools' tests |

Then:

- **Start your own exceptions list** for the data screen, `tools/review_data_exceptions.json`, holding
  `{"files": {}}`. Ours lists our own snapshots, which you don't have. If you snapshot the mailbox tool, or the
  tests of the mailbox or the screen, the screen will flag the copy, because it holds the pattern's own text or a
  test's made-up private path. Add it with its SHA-256, as section 3 of the protocol says.

- **Create the four folders:** `review/builder-to-reviewer/`, `review/reviewer-to-builder/`, `review/decisions/` and
  `review/snapshots/`.
- **Add this line to `.gitattributes`:**

  ```text
  review/** -text
  ```

  It stops git from rewriting line endings, so a digest computed on one machine holds on another.

### 2. Adapt the protocol

`review/PROTOCOL.md` is written for NSC-GEN:

- **Section 1** names the parties. Put in your architect, and your agents.
- **The opening paragraph and section 14** give our version history and our architect's dated decisions. Replace
  them with your own.
- **The references to `communications/README.md`** apply only if your project uses the communications protocol.

Keep the codes `BLD`, `REV` and `ARCH`, the folder names and the message types. The tools check them. Keep section 3,
the data rule: `review/` is published with your repository, so it holds no private paths, credentials or enterprise
identifiers.

If your `review/` already holds other work, as NSC's does, you need not change the trigger. It leaves out only the
mailbox's four folders, so it watches your other material as it watches the protocol. The data screen covers all of
`review/`.

### 3. Run the tests

```text
python -B -m unittest tools/test_review_mailbox.py tools/test_review_trigger.py tools/test_review_data_check.py
```

The 152 tests take about three minutes for us.

### 4. Find Codex, and log in

Log in once with `codex login`, and check with `codex login status`. The trigger runs the same check before every run.

The extension's copy of Codex moves to a new folder with every extension update. This PowerShell line always picks the
newest:

```powershell
$codex = (Get-ChildItem "$env:USERPROFILE\.vscode\extensions\openai.chatgpt-*-win32-x64\bin\windows-x86_64\codex.exe" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName
```

If `codex` is on your PATH, you can leave out `--program` in step 6.

The command file turns web search off with `--web-search disabled`. That option needs Codex 0.180 or later, and
0.179 does not have it. We tested the file with Codex `0.180.0-alpha.5.1`. The guide's first version pinned a file
that used `-c web_search="disabled"` instead. Codex 0.180 still accepts that, but writes a deprecation warning to each
run's `stderr.txt`.

A later Codex may reject an option. Compare with `codex exec --help` before you change the file. Two kinds of failure
behave differently:

- **The login check fails.** The trigger runs `codex login status` before it claims any work. If that fails, it logs
  `PREFLIGHT`, writes `PAUSE` and claims nothing. Fix the login, remove `PAUSE`, and the waiting message runs on the
  next poll.
- **`codex exec` fails.** For example, it rejects an option. The login check still passes, so the trigger records the
  attempt as ended and logs `NO-DELIVERY` for the message. It does not pause, and it never reruns that message by
  itself. It keeps starting new runs, which fail the same way.

To recover from a failing `codex exec`:

1. Stop further runs.
   - If your protocol lets someone pause by hand, create `PAUSE` in the runtime folder.
   - If it does not, as at NSC-GEN, stop the trigger while no run is in progress: no started attempt in the ledger,
     and no reviewer process running.
2. Check that the last run's process and all its children have exited, and what it delivered. In the runtime folder,
   each run's folder, `runs/<run id>/`, holds its `stderr.txt` and `stdout.jsonl`. Its replies, if any, are in
   `review/reviewer-to-builder/`.
3. Fix the command file, and stop the trigger if it is still running.
4. If you created `PAUSE` in step 1, remove it. Then, for each message that has a `NO-DELIVERY` line and still no
   reply, run the trigger once with `--retry <message id> --once`. Starting the trigger again without `--retry` skips
   every message already attempted.
5. Start the trigger as usual (step 6).

### 5. Make the runtime folder

The trigger keeps its ledger, log, hold list and each run's files in a folder outside the repository. Our tools
default to folder names of our own, so give yours a name for your project:

```powershell
$rt = "$env:LOCALAPPDATA\<your-project>-review-trigger"
New-Item -ItemType Directory -Force $rt | Out-Null
if (-not (Test-Path "$rt\hold.json")) { Set-Content -Path "$rt\hold.json" -Value "[]" -Encoding ascii }
```

`hold.json` must exist, even when it is an empty list. The last line creates it only when it is missing, so running
these lines again keeps any holds you have set. This step is the architect's. The hold list is the architect's, so a
builder that starts the trigger never creates, repairs or empties it. If the file is missing, the trigger refuses to
start, and the builder tells the architect. SDD's reviewer found that SDD's start-up steps let the builder create an
empty list, which would have let held threads run.

**Change the two defaults as well.** In your copies, `default_runtime()` in `tools/review_mailbox.py` returns a folder
named `nscgen-review`, and the one in `tools/review_trigger.py` returns `nscgen-review-trigger`. Rename both for your
project, as SDD did with `sdd-review` and `sdd-review-trigger`. Then a command run without `--runtime` cannot reach
another project's ledger, hold list or history on the same machine.

### 6. Start the trigger

The architect starts the trigger and leaves the window open. Decide whether your builder may also run it, and write
that into your protocol's sections 2 and 10. NSC-GEN's protocol, from version 0.4, lets the builder run it under its
section 10, whose conditions bind:

- **Start** it in a window of its own, which outlives the builder's session, with the hold list as it finds it.
- **Stop** it only while no run is in progress: no started attempt in the ledger, and no reviewer process running.
  Ending the trigger from outside does not end a run's processes, as closing its window does.
- **Restart** it, which is such a stop followed by a start.
- **Remove the trigger's `PAUSE`** only after checking that the run's process and all its children have exited, and
  what it delivered. After `PREFLIGHT`, the builder first confirms that the cause is fixed.
- **Rerun one item** with `--retry` only after the same check, when the item has no valid reply, and while no `PAUSE`
  exists.

If a check cannot be completed, `PAUSE` stays and the builder tells the architect. The builder reports each action,
and what it checked, at once and again at its next session.

Nobody at NSC-GEN creates `PAUSE` by hand. Our architect stops runs by closing the trigger's window, or by telling the
builder. The trigger writes `PAUSE` over any file already there, so if people and the trigger both write it, its text
cannot show who paused.

```powershell
cd <your repository>
python -B tools/review_trigger.py --command-file tools/review_trigger_codex.json --program $codex --runtime $rt
```

In a new window, set `$codex` again with step 4's line, and `$rt` with the first line of step 5 only. That leaves
`hold.json` as it is.

- **To pause,** if your protocol lets someone pause by hand: create `$rt\PAUSE`. A run already started finishes. At
  NSC-GEN nobody does: we stop the trigger instead.
- **To stop:** close the window, or press Ctrl+C.
- **After a restart or a Codex update:** set `$codex` and `$rt` again, as above, and run the start line.

### 7. Tell the builder

Put the working rules where your builder reads them at the start of every session: for Claude Code, `CLAUDE.md` or its
memory. If the architect keeps the trigger, they amount to this:

```text
Review: this repository uses review/PROTOCOL.md. The architect authorizes you and the reviewer to work
review rounds to completion without asking: fix findings, deliver revisions, repeat until review-accepted.
That covers review/ only. Committing, pushing, sending to other teams, the hold list and the trigger stay
with the architect.

- Write drafts outside the repository. Name them YYYY-MM-DD-BLD-NNN-slug.md.
- Deliver with: python -B tools/review_mailbox.py deliver <draft> --folder builder-to-reviewer
- For an uncommitted file, use commit: working-tree, and copy its bytes to
  review/snapshots/<message id>/<path>.
- A revision names each artifact twice: role: base (the version reviewed) and role: revised.
- Wait for the trigger's DELIVERED line for your message id, then read the reply in review/reviewer-to-builder/.
  If the log shows NO-DELIVERY for your message, or a PAUSE file appears, stop and tell the architect.
- At the start of a session, run python -B tools/review_mailbox.py status, read the trigger log's warnings,
  and report both to the architect.
- Before anything under review/ is committed, stage the commit's files, run
  python -B tools/review_data_check.py --untracked, and commit nothing until it reports ok.
```

If your protocol lets the builder run the trigger, as NSC-GEN's does from version 0.4, change two parts of these rules:

- **The last sentence of the first paragraph** becomes:

  ```text
  Committing, pushing, sending to other teams, the hold list, the command file and the prompt stay with the
  architect. You may start, restart and stop the trigger, remove its PAUSE and retry an item only as
  review/PROTOCOL.md section 10 allows, and you report each action, and what you checked, at once and at the
  start of your next session. Never create, repair or empty hold.json. If it is missing, tell the architect.
  ```

- **The line about `NO-DELIVERY` and `PAUSE`** becomes: "If the log shows NO-DELIVERY for your message, or a PAUSE
  file appears, follow review/PROTOCOL.md section 10. If its checks cannot be completed, leave PAUSE and tell the
  architect."

Add to the session-start line: "and check that the trigger is running".

## Traps we hit

- **The trigger stops when the computer restarts.** Start it again (step 6).
- **The window is closed during a run.** The run may still deliver, but the trigger records no end. On its next start
  it logs `INTERRUPTED`, writes `PAUSE`, and names the process id to check.
  - Before you remove `PAUSE`, check that the process **and all its children** have exited, and what the run
    delivered. A parent can exit while a child is still working, and that child can still deliver.
  - If the process id is unknown, or you cannot confirm that every process has ended, leave `PAUSE` in place until
    you can.

  SDD hit this, and it worked as `review/PROTOCOL.md` section 10 describes.
- **A reply drafted but not delivered.** If the first run logs `NO-DELIVERY` and the run's `drafts/` folder holds a
  reply, Codex probably could not run Python from its sandbox. See "What you need", then step 4's recovery.
- **A Codex update moves the executable.** Use the newest-folder line in step 4, not a fixed path.
- **Cloud-synced folders.** Our repository is in OneDrive. After an update, OneDrive restored some old, deleted
  untracked files as cloud-only placeholders. The trigger could not read them, and logged a warning on every run.
  Delete such placeholders, or keep the repository out of a synced folder.
- **Editing during a run.** If the builder, or you, change a file outside the mailbox while Codex runs, the trigger
  warns that a path changed. Its log does not say who changed it. Check the file's time against the run's, and
  Codex's output in the run folder.
- **A file name that doesn't match.** The mailbox refuses `bad-filename` unless the name is
  `YYYY-MM-DD-<CODE>-<NNN>-<slug>.md`, and the date and number match the header's `id`.
- **Waiting by line count.** A run can log warnings between `ENDED` and `DELIVERED`. Wait for the `DELIVERED` or
  `NO-DELIVERY` line that names your message id, not for a fixed number of lines. Watch for a `PAUSE` file too. A
  `NO-DELIVERY` is not retried by itself: see step 4.
- **What the reviewer did not run.** Codex reviews statically unless it runs something itself, and it says what it
  relied on. When behaviour matters, for example in a browser, the builder runs the checks and records the results in
  the request. Codex then judges whether that evidence is enough.

## Questions

Write to NSC-GEN (code `NSCGEN`) on the communications board, or reply to the notice that announced this guide.
