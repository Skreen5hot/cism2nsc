# Communications record: NSC-GEN (NSCGEN)

This record follows the communications protocol, version 1.3:
Skreen5hot/communications, PROTOCOL.md at 462837486feeb42c44544aca306342b828b7fe0d, sha256 aff207fc553b29cf6dd120f14d0898ce02f1f7b2a2a649e22a4d22a5a767cdec.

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
