# cism2nsc: NSC-GEN

NSC-GEN is a deterministic generator. It turns a BIBSS structural model (a CISM) into a Normalized Source Contract
(NSC) that is valid and ready for execution. It transcribes what was observed and decides nothing about meaning.

## Status

| Edition | Build | State |
| --- | --- | --- |
| v0.5.1 ([`docs/NSC-GEN-V0.5.1-SPEC.md`](docs/NSC-GEN-V0.5.1-SPEC.md)) | `nsc-gen/1.3.0` | Final, at commit `679338e`. Accepted by the architect on 2026-12-29, after testing ([`docs/NSC-GEN-V0.5.1-UAT.md`](docs/NSC-GEN-V0.5.1-UAT.md)). The working app declares references to other contracts, and shows the contracts they refer to. The library and its contracts are v0.5's |
| v0.5 ([`docs/NSC-GEN-V0.5-SPEC.md`](docs/NSC-GEN-V0.5-SPEC.md)) | `nsc-gen/1.3.0` | Final, at commit `d0a701c`. Accepted by the architect on 2026-12-28, after testing ([`docs/NSC-GEN-V0.5-UAT.md`](docs/NSC-GEN-V0.5-UAT.md)) |
| v0.4.1 ([`docs/NSC-GEN-V0.4.1-SPEC.md`](docs/NSC-GEN-V0.4.1-SPEC.md)) | `nsc-gen/1.2.0` | Final, at commit `effddf0`. The producer SDD v2.0.0-rc.2 pairs with for its pilot |

v0.5 adds references to an entity of another contract, declared by the caller (Evidence Graph's R9). It also vendors
`nsc-validator/1.2.0` (NSC-VAL v0.4, schema `1.0-draft.4`). With no reference declared, a v0.5 contract equals
v0.4.1's, except `generatorVersion` and `contractSha256`.

v0.5.1 changes only the working app. The page now has a **References** box and a **Target contracts** file input, and
two samples, **Load orders.csv** and **Load lines.csv**, that fill them in. The table names a reference's target
entity and key, and each target is listed with its digest and the references that pin it.

## Use

**Library.** Node.js 20 or later, or a current browser. There are no dependencies beyond `vendor/`.

```js
import { NSCGen } from './src/nsc-gen.mjs';
const result = NSCGen.fromSource(bytes, { name: 'orders.csv', generatedAt: '2026-12-02T00:00:00Z', key: 'Order ID' });
// result: { ok, contract, report, notices, error }
```

The context may also hold:

- `system`, `contractId`, `entityName`, `recordSet` and `decidedBy`;
- `entities`, the declared entities (§6.2);
- `references` and `targets`, the declared references and the contracts they pin (§6.3).

`NSCGen.serialize(contract)` gives the RFC 8785 canonical form.

**Command line.**

```
node cli/nsc-gen.mjs <file> [--key <name>] [--record-set <id>] [--system <name>] [--delimiter <c>]
    [--contract-id <id>] [--entity-name <name>] [--decided-by <name>] [--entities <file>]
    [--references <file>] [--target <file>]... [--sample] [--pretty] [--generated-at <date-time>]
```

For example, Annex D's reference by key:

```
node cli/nsc-gen.mjs test/fixtures/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders \
    --references test/fixtures/orders.references.json --target test/fixtures/customers.contract.json --pretty
```

**Working app.** It is published at https://skreen5hot.github.io/cism2nsc/. To run it locally, serve the folder as
static files, for example with `python -m http.server`, and open `index.html`.

**Tests.** Run `node test/run.mjs`. The pinned tests decide acceptance. Each one skips while its module's source is
absent.

## Layout

| Path | What it is |
| --- | --- |
| `src/`, `cli/`, `playground/`, `index.html` | The library, the command line and the working app. §11 of the specification gives the module plan |
| `vendor/` | BIBSS v1.7 and `nsc-validator/1.2.0`, copied unchanged and pinned in `vendor/PROVENANCE.md` |
| `test/` | The pinned module tests, the acceptance test and the fixtures |
| `docs/` | One specification per edition, the module plan (`IMPLEMENTATION-PLAN.md`), the acceptance test scripts (`*-UAT*.md`), proposals and published examples |
| `communications/` | The record of messages with other teams, under the communications protocol v1.3 |
| `review/` | Internal review between the builder (Claude Code) and the reviewer (Codex), under `review/PROTOCOL.md` v0.3.1. [`docs/CODEX-REVIEW-GUIDE.md`](docs/CODEX-REVIEW-GUIDE.md) says how it works and how to set it up in another repository |
| `tools/` | The review mailbox (`review_mailbox.py`) and the review trigger (`review_trigger.py`), with their tests |

## License

MIT. See [`LICENSE`](LICENSE).
