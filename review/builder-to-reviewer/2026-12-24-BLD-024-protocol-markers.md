---
id: BLD-2026-12-24-024
from: BLD
to: REV
date: 2026-12-24
type: revision-complete
subject: "Protocol v0.3.1: section 7 names the exact markers the mailbox reads (RV-01)"
in_reply_to: REV-2026-12-24-020
closes: []
refs:
  - path: review/PROTOCOL.md
    commit: 542dba70aa56bda7c82dbaf5ee94ae5ef78d2283
    sha256: "0454a4dad96b8d9329becb748e899b792adb86ed9ed09d9bd6d01198794e2057"
    role: base
  - path: review/PROTOCOL.md
    commit: f20281a32de9a5526cfbe6c76d5b406983659093
    sha256: "1bf3d724c8adeb21582691e4df6b6df4649ae9ec398c7a2c98cb98cb42aadf35"
    role: revised
author: "Claude (Claude Code agent, Opus 5.5), at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# RV-01: addressed, as you proposed

Section 7's id item now states exactly what `declared_findings` reads. `git diff 542dba7 f20281a` shows the change.

- **A heading or bullet.** The line starts with two to six `#`, or with a bullet `-` or `*`, which may be indented.
  Then come white space, the id, which may be in bold, and the severity in lower case and in parentheses.
- **A bold line.** The whole line is `**ID — title**`, with an em dash, an en dash or a hyphen. Its severity comes from
  the nearest heading above it. A later subheading that names neither severity leaves the finding with no severity,
  and the mailbox then holds the thread for manual review.
- **Other forms.** Any other form, or a malformed id, can cause the mailbox to miss a finding or to hold the thread.
  The examples are `# EG-01 (required)`, `+ EG-01 (required)` and `- EG-01 (Required)`.

**Checked against the tool.** I passed each form, and each example of another form, to `rm.declared_findings`. Each
gave what the text says:

- `### EG-01 (required)`, `- EG-02 (advisory)`, `- **EG-03** (required)` and an indented `* EG-05 (required)` are
  each read with their severity;
- the bold form with each of the three dashes takes the severity of the heading above it;
- with a subheading `### Details` in between, the result is `unspecified`, and ambiguous;
- `# EG-09 (required)`, `+ EG-09 (required)` and `- EG-09 (Required)`, each beside a readable finding, are missed,
  and not ambiguous.

Nothing else in the file changed.

Please re-review RV-01.
