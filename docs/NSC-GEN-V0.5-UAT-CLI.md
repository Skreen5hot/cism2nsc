# NSC-GEN v0.5: command-line acceptance checks

These checks are for the v0.5 build (`nsc-gen/1.3.0`, built at `d0a701c`). They need a checkout of the repository and
Node.js. They take about 15 minutes. Every expected result below was produced by running the step on the build.

The checks cover what the working app can't show: the declared references, their refusals, and the evidence that
nothing else changed. The working app is tested in a browser with `docs/NSC-GEN-V0.5-UAT.md`, which needs only the
published site.

The automated tests (step S-2) already check every requirement. These checks let a person see the main behaviour.

## Before you start

- Open PowerShell at the repository root, on `main` at `26ecbca` or later.
- Node.js 20 or later (`node --version`), and Python 3 for serving the working app.
- Set these two shorthands once. Every command below uses them:

  ```powershell
  $F = 'test/fixtures'; $G = '--generated-at', '2026-12-02T00:00:00Z'
  ```

- Each command ends with `; $LASTEXITCODE`, so the last line it prints is the exit code.
- Notices and errors are printed on standard error, before the contract.
- Don't redirect output into a file with `>`. Windows PowerShell 5.1 writes such files as UTF-16. The steps never need it.

Each contract digest you'll compare is given in the specification. The exit check refuses any contract whose recorded
`contractSha256` is wrong (validator rule `NSC-R16`). So a digest that matches means the whole contract matches the
expected one.

## S. Setup

**S-1. The checkout.** Run `git status` and `git log -1 --oneline`.
Expect a clean tree, at `26ecbca` or later.

**S-2. The automated suite.** Run `node test/run.mjs`. It takes about 30 seconds.
Expect the last line to be `12615 passed, 0 failed`.

## A. With no reference declared, nothing changes except the build string (FR-109)

**A-1. Annex A, `teams.csv`.**

```powershell
node cli/nsc-gen.mjs $F/teams.csv @G --pretty | Select-String '"contractVersion"|"profile"|"generatorVersion"|"contractSha256"'; $LASTEXITCODE
```

Expect:

- the notice line `NSC-GEN-N08 #/App Codes`;
- `"contractVersion": "1.0"`, and no `profile` line;
- `"generatorVersion": "nsc-gen/1.3.0"`;
- `"contractSha256": "392a7610e0aa073f76882f0f82d2d9221458e94132cd8ed6ed1489fb5b86bf74"`, as in §16 of the
  specification;
- exit code `0`.

**A-2. What changed from v0.4.1.** This compares the five expected contracts at v0.4.1's commit `effddf0` with the
current ones:

```powershell
git --no-pager diff -U0 effddf0 HEAD -- $F/teams.contract.json $F/jira-search.contract.json $F/jira-users.contract.json $F/jira-users-collision.contract.json $F/jira-search-users.contract.json | Select-String '^[+-] '
```

Expect 20 lines, two pairs for each of the five files:

- `generatorVersion` changes from `nsc-gen/1.2.0` to `nsc-gen/1.3.0`;
- `contractSha256` changes.

Nothing else differs. A-1 then shows the build reproduces the new `teams` contract. S-2 checks all five.

## B. Declared references, on the command line (§6.3, Annex D)

**B-1. A reference by key.** In this example, orders refer to customers by `Customer ID`.

```powershell
node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders --references $F/orders.references.json --target $F/customers.contract.json @G --pretty | Select-String '"contractVersion"|"profile"|"failOnUnresolvedReference"|"contractSha256"'; $LASTEXITCODE
```

Expect:

- no notice lines;
- `"contractVersion": "1.1"` and `"profile": "nsc-exec/2"`;
- `"failOnUnresolvedReference": false`;
- `"contractSha256": "4052b8c6e3578e87e1608892b158daae4737ebda03a90791efd8ff6614cd075d"`, as in §19;
- exit code `0`.

**B-2. The reference itself.** Run B-1's command again, but replace the part from `| Select-String` onwards with this:

```powershell
| Select-String '"kind": "reference"' -Context 0,14
```

Expect `Customer ID`'s value to show `"kind": "reference"`. Its `targetEntity` should show:

- `contract` with `"contractId": "nsc:example:customers"` and the `sha256` `0b659b18…`;
- `"entity": "ent:#"`;
- `"containment": "referenced"`.

**B-3. A reference by two components.** In this example, lines refer to accounts by `Account Number` and `Line Code`.

```powershell
node cli/nsc-gen.mjs $F/lines.csv --key "Line ID" --entity-name line --contract-id nsc:example:lines --references $F/lines.references.json --target $F/accounts.contract.json @G --pretty | Select-String '"id": "att:account"' -Context 0,36; $LASTEXITCODE
```

Expect a new attribute `att:account`, named `account`, with:

- `"discoveryStatus": "declared"`;
- a `targetEntity` pinning `nsc:example:accounts`;
- a `match` of two entries, `att:#/Account%20Number` and then `att:#/Line%20Code`;
- no `source` and no `evidence`.

Expect exit code `0`. To check the digest, run the command again with this ending instead:

```powershell
| Select-String '"contractSha256"'
```

Expect `32d70d35e13ee442d053203ec71501a56b02514d03f60f2b631ceaef7b0ce9c7`, as in §19.

**B-4. The order of the targets doesn't matter (FR-108).** This is B-1 with an extra target, given first:

```powershell
node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders --references $F/orders.references.json --target $F/accounts.contract.json --target $F/customers.contract.json @G --pretty | Select-String '"contractSha256"'; $LASTEXITCODE
```

Expect the same digest as B-1, `4052b8c6…`, and exit code `0`.

**B-5. With no declaration, a target changes nothing (FR-109).** Run these two commands:

```powershell
node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders @G --pretty | Select-String '"contractVersion"|"profile"|"failOnUnresolvedReference"|"contractSha256"'; $LASTEXITCODE
node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --entity-name order --contract-id nsc:example:orders --target $F/customers.contract.json @G --pretty | Select-String '"contractSha256"'; $LASTEXITCODE
```

Expect from the first command:

- `"contractVersion": "1.0"`, and no `profile` line;
- `"failOnUnresolvedReference": true`;
- `"contractSha256": "2583a22f6672663630f5e7fba1bed45272792197d61c756bf04d6981f4dfd3e0"`.

Expect the second command to give the same digest. Both commands should exit with `0`.

## C. Refusals

Each command below prints one error line and prints no contract.

| Id | What is wrong | Command | Expect |
| --- | --- | --- | --- |
| C-1 | No target is supplied | `node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --references $F/orders.references.json @G; $LASTEXITCODE` | `NSC-GEN-E15 …no supplied target has contractId "nsc:example:customers"…`, exit `1` |
| C-2 | The wrong target is supplied | `node cli/nsc-gen.mjs $F/orders.csv --key "Order ID" --references $F/orders.references.json --target $F/accounts.contract.json @G; $LASTEXITCODE` | The same `E15`, exit `1` |
| C-3 | The declared attribute is the file's own key | `node cli/nsc-gen.mjs $F/customers.csv --key "Customer ID" --references $F/orders.references.json --target $F/customers.contract.json @G; $LASTEXITCODE` | `NSC-GEN-E14 …a key cannot be a reference…`, exit `1` |
| C-4 | The matched columns aren't in the file | `node cli/nsc-gen.mjs $F/orders.csv --references $F/lines.references.json --target $F/accounts.contract.json @G; $LASTEXITCODE` | `NSC-GEN-E16 …"att:#/Account%20Number" is not an attribute of the contract…`, exit `1` |
| C-5 | The target file isn't JSON | `node cli/nsc-gen.mjs $F/orders.csv --references $F/orders.references.json --target $F/orders.csv @G; $LASTEXITCODE` | `nsc-gen: the --target file … is not JSON…`, exit `64` |

## What these checks don't cover

- **The working app.** It is tested in a browser with `docs/NSC-GEN-V0.5-UAT.md`. It has no control for declaring a
  reference, so references are tested here only.
- **Cases with no ready-made input.** These are checked only by the automated tests (S-2):
  - notice `N11`, raised when a reference's kind differs from the target's;
  - a pin written in upper-case hex;
  - a target the validator would not admit;
  - two declarations that conflict.
- **Running a contract.** What a processor does with the references, such as leaving order `O-1003`'s `C-009`
  unresolved, is verified on the processor's side (§12.4), not by NSC-GEN.

## Results

| Id | Pass / fail | Notes |
| --- | --- | --- |
| S-1 | | |
| S-2 | | |
| A-1 | | |
| A-2 | | |
| B-1 | | |
| B-2 | | |
| B-3 | | |
| B-4 | | |
| B-5 | | |
| C-1 | | |
| C-2 | | |
| C-3 | | |
| C-4 | | |
| C-5 | | |

If every step here and in the browser script passes, the build can be accepted. The specification's status then
becomes "v0.5 Final: build accepted". If a step fails, note what you saw. Any fix is reported to NSC and SDD, as
both "v0.5 is built" notices promise.
