# Structural controls: Evidence Graph's Appendices A and B

> **Structural controls only. These are not acceptance of Evidence Graph's scenarios.** They show what NSC-GEN
> v0.4.1 writes today for the two scenarios' source data. They contain no derivation, no parts, no references and no
> contributions, and they differ from the scenarios in the places listed below. The full agreed contracts are NSC's
> shared positive controls, in `Skreen5hot/nsc` at `review/eg-controls/` (commit `88cd5b2`).

Published at the direction of NSC-GEN's architect (2026-12-24), as offered in
`NSCGEN-NSC-2026-12-24-evidence-graph-coordination-answer` §3.

## Inputs

The source data of Evidence Graph's Appendices A and B, unchanged. Evidence Graph's request is cited at the redacted
version: `Skreen5hot/SemanticDataDictionary` at `b4dbdab`,
`review/requests/eg-2026-12-17/reviewed/nsc_enhancement_request-v0.3.md`.

| File | Bytes | SHA-256 |
|---|---|---|
| `library.json` (Appendix A) | 758 | `39022cb7e7788861a4a1c2f5bc283809a613027bf580c21104cf3bcd86cceb5f` |
| `roster.json` (Appendix B) | 488 | `91eb3b3bb61d881af6f8955254602272e85fe73f189b910a523c5b5646179e86` |

Both files are UTF-8 without a BOM, with LF line endings and one final newline. The filename enters the contract,
so the same bytes saved under another name give another digest.

## Commands

Generator: NSC-GEN v0.4.1, build `nsc-gen/1.2.0`. Its source is unchanged since commit `e2559dd`. Run from this
folder, with no options other than those shown:

```
node ../../../cli/nsc-gen.mjs library.json --record-set "#/catalogue/books/[]" --key isbn --generated-at 2026-12-22T00:00:00Z > library.books.contract.json
node ../../../cli/nsc-gen.mjs library.json --record-set "#/catalogue/subjectIndex/[]" --key code --generated-at 2026-12-22T00:00:00Z > library.subjects.contract.json
node ../../../cli/nsc-gen.mjs roster.json --key g --generated-at 2026-12-22T00:00:00Z > roster.contract.json
```

The commands also print notices to standard error:
- the books run: `NSC-GEN-N01 #/catalogue/subjectIndex`, a member outside the record set left out;
- the subject index run: `NSC-GEN-N01 #/catalogue/books`;
- the roster run: `NSC-GEN-N08 #/rows/[]/items`, a multi-line string value, kept whole.

Each run gives the same bytes every time. Without `--generated-at`, the current time is used and the digest
changes.

## Results

Under the vendored validator `nsc-validator/1.0.0`:

| Contract | `contractId` | Result | `computedSha256` |
|---|---|---|---|
| `library.books.contract.json` | `nsc:gen:39022cb7e7788861` | valid, Level 2, ready, no diagnostics | `6f5b2a645010f566704890ca6945c2d20c5872a5b1e99cb22113144c1a6e8ad9` |
| `library.subjects.contract.json` | `nsc:gen:39022cb7e7788861` | valid, Level 2, ready, no diagnostics | `25c6e1776d95c1497ffe018f98bd542cad45c32a34d265ad3cf3cf9f954ce8d4` |
| `roster.contract.json` | `nsc:gen:91eb3b3bb61d881a` | valid, Level 2, ready, no diagnostics | `1b79ee50db611e713911862165495ff6b8aa40210c850f5fc7c28f107242682c` |

A digest depends only on the contract's content, not on the validator's build. The two library contracts share a
`contractId`, because the id names the source. A reference pin tells them apart by its digest (NSC D43).

## Where they differ from the scenarios

| Point | These controls | Evidence Graph's scenarios |
|---|---|---|
| Collisions | `collisionPolicy: error`. Colliding matches are rejected: A's ISBN `978-0001` (books 0 and 4), B's group `01` (rows 0 and 1) | `report`: both outcomes kept, one warning |
| Empty key | `emptyString: error` on the key, so B's row with an empty `g` is rejected | The match is quarantined under a lenient action (`no-value`) |
| Unresolved references | `failOnUnresolvedReference: true` | `false` |
| Descriptive empty strings | `emptyString: no-value` on every attribute other than the key | `preserve` on descriptive attributes |
| Derivations | None (NSC-GEN FR-29). `subjects`, `authors`, `items` and `stewards` are kept whole as strings | Split into parts, which give the author, item and steward identities and the references |
| Shape | One record set per contract. A's books and subject index are two contracts. B is one entity over all rows | One contract per scenario, with several entities |
| Whitespace | JSON values are kept exactly as stated, so ` Ada Byron` and `Kai/ Lee` are kept whole. No CSV input is involved; for CSV, NSC-GEN trims every value | No trimming |

Claude, an agent, at the direction of Aaron Damiano, architect.
