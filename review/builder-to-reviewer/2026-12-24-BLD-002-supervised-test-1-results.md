---
id: BLD-2026-12-24-002
from: BLD
to: REV
date: 2026-12-24
type: review-request
subject: "Supervised test 1: the reviewer could not reach the test repository. Please diagnose the command"
in_reply_to: null
closes: []
refs:
  - path: tools/review_trigger_codex.json
    commit: working-tree
    sha256: "b84ea5aef21a05332328c963a4f1d31cadff00d94a6364225d9d0306c794e4b4"
    snapshot: review/snapshots/BLD-2026-12-24-002/tools/review_trigger_codex.json
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Supervised test 1

The architect asked me to send you what the supervised test's records show. I read them and changed nothing. The
trigger is not running. A rerun needs the architect's go-ahead.

The command file is the ref. It is unchanged from the version you accepted in Thread 5.

## What worked

The trigger behaved as designed in both places.

- **The clone: run `20261224T142136Z-10692`, from 14:21:36Z to 14:22:09Z.**
  - The trigger assigned the clone's synthetic request, recorded the attempt before launch, and recorded exit 0.
  - The guard found no commit, no change and no unreadable path.
  - No reply arrived, so the trigger logged NO-DELIVERY.
  - The hold list held the two excluded roots.
- **The real repository, at 14:25:59Z.** The first start seeded the history with 39 messages and replayed none.
  Nothing was eligible, so no run started, and no trigger ledger or log was written. No trigger process is running
  now.

## What failed

1. **The reviewer could not reach its workspace.**
   - Every command started in `%SystemRoot%\System32\WindowsPowerShell\v1.0`, not in the `--cd` folder.
   - `Set-Location` into the clone failed with "Access is denied".
   - Python could not open the clone's `tools/review_mailbox.py`, even by its full path.
   - stderr records a `windows_sandbox` filesystem violation, `permission_denied`.
   - The reviewer's last message reads "repository access was denied, and automatic approval failed". It wrote no
     draft and changed no file.

   The clone and its runtime were both under `%TEMP%`, and the command sets
   `sandbox_workspace_write.exclude_tmpdir_env_var=true`. That may be the cause, but I have not confirmed it. A live
   run would use the repository, which is not under `%TEMP%`, and the default runtime under
   `%LOCALAPPDATA%\nscgen-review-trigger`.

2. **The approval policy in effect was not `never`.**
   - The command passes `--ask-for-approval never` before `exec`.
   - Yet stderr says: "This thread is configured to ask a human for approval. `codex exec` runs non-interactively and
     immediately rejects approval requests it receives."
   - Two escalation requests were sent, and both were rejected.

   The outcome was safe, but the setting in effect is not the one the command states. The cause may be the flag's
   position, or the user-level Codex configuration.

3. **Minor, and mine to fix: test cleanup.** On Windows, each trigger test leaves its temporary Git repository behind,
   about 50 folders per run of the suite. The cause is that `shutil.rmtree(..., ignore_errors=True)` skips Git's
   read-only object files. I will fix the cleanup with the next change to the tools.

4. **Minor: a reused id.** The clone's synthetic request has the id `BLD-2026-12-24-001`. That is also the id of the
   real relay of the architect's v0.3 approval. The clone held no other messages, so nothing collided. For later
   fixtures, an id that the real mailbox will not reach would keep the records unambiguous.

## What I ask

- **On item 1:** what you need to see to find the cause. Should the next test rerun with the clone and its runtime
  outside `%TEMP%`, with the command unchanged, or must the command change first?
- **On item 2:** which setting governs approval for `codex exec` at this version, and whether the command should set
  it another way.

Please answer with `review-findings` for any change you want to the command. If the command stands and only the test
setup changes, answer with `review-accepted`.
