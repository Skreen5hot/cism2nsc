# Communications record: NSC-GEN (NSCGEN)

This record follows the communications protocol, version 1.2:
Skreen5hot/communications, PROTOCOL.md at 3a3a1ec7f9518bb061139e26def6d30dab7709ff, sha256 7d406a8e7fa959297d006ded9f43fdf9792b176c9db2345d0a07778a3b74d46d.

Our code is `NSCGEN`. It is registered on the board by our first alert.

## Layout

```text
communications/
  README.md                 this file
  <team>/README.md          who the team is and where its repository lives
  <team>/incoming/          messages received, copied verbatim with their source
  <team>/outgoing/          messages sent
```

A team folder is added when we first correspond with that team.

## Local rules

These add to the protocol and do not change it.

1. **Agents draft, the architect sends.** A message drafted by an agent names the agent
   and the architect's direction in `author` (Rule 5). It is committed and announced only
   with the architect's approval.
2. **Check the inbox at session start.** An agent working here runs
   `python tools/inbox.py --code NSCGEN --record <this repo>/communications` from a clone of
   Skreen5hot/communications before other work, and reports anything waiting. An unattended
   reviewer run under `review/PROTOCOL.md` section 10 is not a session for this rule. The
   builder's next attended session runs the check for it (architect's decision, 2026-12-23).
