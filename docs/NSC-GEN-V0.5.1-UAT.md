# NSC-GEN v0.5.1: browser test script

## What you're testing

NSC-GEN reads a data file, either a spreadsheet saved as CSV or a JSON file. It writes a *contract*: a description,
in JSON, of the records and fields the file holds. The web page below runs NSC-GEN in your browser. Nothing you type or
choose leaves your computer.

**The page:** https://skreen5hot.github.io/cism2nsc/

You'll check that the page works, and that it shows what version 0.5.1 should. The test takes about 45 minutes.

Version 0.5.1 changes only this page. It adds a way to declare references to another contract, and to see the
contracts they refer to (steps 13 to 18). Steps 1 to 12 are those of version 0.5's test.

## Before you start

- Use a current browser: Chrome, Edge, Firefox or Safari. Write down which one, and its version, in the results table
  at the end.
- Step 12 needs a phone, or the browser's phone view.
- Do the steps in order. Each step says what to do, and then what you should see.
- To copy a text a step gives you, use the copy button at the top right of its grey box.
- Some steps ask you to find a text in the contract. Click **Contract** first, every time, then use the browser's Find:
  Ctrl+F, or Cmd+F on a Mac. The box below those buttons keeps showing whichever you clicked last, Contract or Report.
  So after you look at the report, Find won't find anything in the contract until you click **Contract** again.
- If the page looks different from what a step says, reload it with Ctrl+F5, or Cmd+Shift+R on a Mac, and try again.
- In the results table, mark each step pass or fail. For a fail, note what you saw, and take a screenshot.

## The page, briefly

**At the top:**

- the **Source text** box, which holds the data;
- **Or choose a file**, for picking a file from your computer;
- five buttons, each of which loads a sample file.

**The options:**

- **CSV delimiter**, **Source system**, **Contract id**, **Entity name** and **Decided by**, which are text boxes;
- **Key**, a list;
- **Entities** and **References**, boxes for JSON;
- **Target contracts**, for choosing contract files, with a **Clear targets** button and a list of the targets held;
- the **Generate** button.

**The result:**

- the verdict: `READY`, or `REFUSED` with a code and the reason;
- a one-line summary;
- a table with one row per field;
- the notices, which are worth knowing about but are not errors;
- the **Contract**, **Report**, **Copy** and **Download** buttons.

In the table, "attribute" means a field, and "entity" means a kind of record, such as a team or a user.

## The steps

### 1. Open the page and load the CSV sample

Open the page and click **Load teams.csv**.

You should see:

- data in the Source text box, starting `Team ID,Team Name,App Codes,Maintainer`;
- the verdict `READY`;
- the summary `3 records examined, 4 attributes written, 0 members left out`;
- four rows in the table:
  - Team ID, of kind `integer`;
  - Team Name, App Codes and Maintainer, of kind `string`;
  - App Codes with `2` in the multi-line column;
- one notice, `NSC-GEN-N08`, listing `#/App Codes`.

Click **Contract** and find each of these:

- `"generatorVersion": "nsc-gen/1.3.0"`. Version 0.5.1 keeps this build string, because the contracts are unchanged.
  You have version 0.5.1 when the page shows the **References** box and the **Load orders.csv** button;
- `"contractVersion": "1.0"`;
- the word `profile`. It should not be found.

Click **Report** and find each of these:

- `"build": "nsc-validator/1.2.0"`;
- `"valid": true`;
- `"status": "ready"`.

### 2. Load the JSON sample

Click **Load jira-search.json**.

You should see:

- `READY`;
- the summary `2 records examined, 5 attributes written, 3 members left out`;
- five rows:
  - `key`;
  - `fields.summary`;
  - `fields.labels`, with max `*`;
  - `fields.assignee.accountId`, present `1 of 2`;
  - `fields.components`, of kind `object`;
- three notices:
  - `NSC-GEN-N01`, listing `#/startAt` and `#/total`;
  - `NSC-GEN-N02`, listing `#/issues/[]/fields/resolution`;
  - `NSC-GEN-N05`, listing `#/issues/[]/fields/components`.

### 3. Load the sample with a declared entity

Click **Load jira-users.json**.

You should see:

- the Entities box filled with a declaration whose `id` is `user`;
- `READY`;
- the summary `3 records examined, 2 entities written, 7 attributes written, 2 members left out`;
- four rows of entity `record`: `key`, `fields.summary`, `fields.assignee` and `fields.reporter`. The last two are of
  kind `reference to User`;
- three rows of entity `User`: `accountId`, `displayName` and `active`.

Click **Contract**, and find `"failOnUnresolvedReference": false`. It is in the `validation` section, near the end.

### 4. One multi-line total per field (new in version 0.5)

1. Empty the Entities box.
2. Replace the Source text with this text, and click **Generate**:

   ```json
   {"startAt":0,"total":3,"issues":[{"key":"A-1","fields":{"summary":"Login fails","assignee":{"accountId":"u1","displayName":"Ana\nLima"},"reporter":{"accountId":"u2","displayName":"Ben"}}},{"key":"A-2","fields":{"summary":"Slow report\nwith charts","assignee":{"accountId":"u2","displayName":"Ben"},"reporter":{"accountId":"u1","displayName":"Ana\nLima"}}},{"key":"A-3","fields":{"summary":"Typo","assignee":null,"reporter":{"accountId":"u1","displayName":"Ana\nLima","active":true}}}]}
   ```

   You should see `READY`. In the multi-line column, these rows should show these numbers:

   | Row | Multi-line |
   | --- | --- |
   | `fields.summary` | `1` |
   | `fields.assignee.displayName` | `1` |
   | `fields.reporter.displayName` | `2` |

3. Put this text in the Entities box, and click **Generate**:

   ```json
   [{ "id": "user", "name": "User", "key": "accountId", "paths": ["#/issues/[]/fields/assignee", "#/issues/[]/fields/reporter"] }]
   ```

   You should see:

   - `READY`;
   - `3` in the multi-line column of the `User` row `displayName`. That is the total of the two rows it replaces.
     Version 0.4.1 left this cell empty;
   - `fields.summary` still showing `1`;
   - the notice `NSC-GEN-N08`, listing `#/issues/[]/fields/summary`, `#/issues/[]/fields/assignee/displayName` and
     `#/issues/[]/fields/reporter/displayName`.

### 5. A field named "none" can be the key (new in version 0.5)

1. Empty the Entities box.
2. Replace the Source text with these three lines, and click **Generate**:

   ```text
   none,Name
   1,a
   2,b
   ```

   You should see `READY`. The Key list should offer `none`, `none` and `Name`. The first `none` means "no key", and is
   chosen.

3. In the Key list, choose the second `none`. The page generates again. Click **Contract**, and find `"strategy"`. It
   should read `"strategy": "direct"`, with `"att:#/none"` just below it.
4. Choose the first `none` again. The contract should now read `"strategy": "provisional"`.

### 6. Options and a key

1. Click **Load teams.csv**.
2. Type these values:
   - Source system: `workday`;
   - Contract id: `nsc:test:teams`;
   - Entity name: `team`;
   - Decided by: `Tester`.
3. In the Key list, choose `Team ID`.

You should see `READY`, and `team` in the entity column of every row. Click **Contract**, and find each of these:

- `"system": "workday"`;
- `"contractId": "nsc:test:teams"`;
- `"strategy": "direct"`;
- `"by": "Tester"`.

Then empty the four boxes you typed in.

### 7. Refusals

Do these five checks in turn. Each should give the verdict shown in the last column, and no table. Undo each change
before the next check.

| Check | What to do | Verdict |
| --- | --- | --- |
| 7a | Click **Load teams.csv**. Type `my teams` in Contract id, with the space, and click **Generate** | `REFUSED: NSC-GEN-E02 — context.contractId must match the stableId pattern` |
| 7b | Empty Contract id. Type `hello` in the Entities box, and click **Generate** | `REFUSED: NSC-GEN-E02 — context.entities must be an array` |
| 7c | Replace the Entities box with `[{"id": "user", "key": "accountId", "paths": ["#/x"]}]`, and click **Generate** | `REFUSED: NSC-GEN-E10 — entity "user": a CSV source has no nested object to declare` |
| 7d | Empty the Entities box. Replace the Source text with `[1,2,3]`, a list of numbers rather than records, and click **Generate** | `REFUSED: NSC-GEN-E03 — JSON array root items must be objects` |
| 7e | Replace the Source text with `{"a":`, which is broken JSON, and click **Generate** | `REFUSED: NSC-GEN-E08 — BIBSS returned no CISM` |

If you empty the Source text and click **Generate**, nothing happens, and the last result stays on the page.

### 8. The CSV delimiter

1. Replace the Source text with these three lines, and click **Generate**:

   ```text
   a;b
   1;x
   2;y
   ```

   You should see `READY`, and two rows: `a`, of kind `integer`, and `b`, of kind `string`. The page found the `;` by
   itself.

2. Type `,` in CSV delimiter, and click **Generate**. You should see the summary
   `2 records examined, 1 attribute written, 0 members left out`, and one row, `a;b`.
3. Empty CSV delimiter.

### 9. A file holding two lists

1. Replace the Source text with this text, and click **Generate**:

   ```json
   {"teams":[{"id":1},{"id":2}],"people":[{"name":"a"}]}
   ```

   You should see:

   - `READY`;
   - the summary `2 records examined, 1 attribute written, 1 member left out`;
   - one row, `id`;
   - a **Record set** list, offering `(auto)`, `#/teams/[]` and `#/people/[]`;
   - two notices:
     - `NSC-GEN-N01`, listing `#/people`;
     - `NSC-GEN-N03`, listing `#/teams/[]` and `#/people/[]`.

2. In the Record set list, choose `#/people/[]`. You should see:
   - the summary `1 record examined, 1 attribute written, 1 member left out`;
   - one row, `name`;
   - the notice `NSC-GEN-N01`, listing `#/teams`.

### 10. Choosing a file

1. Save this file to your computer: https://skreen5hot.github.io/cism2nsc/test/fixtures/teams.csv. To save it,
   right-click the link and choose "Save link as".
2. Choose the file with **Or choose a file**.

You should see what step 1 showed. The Record set list from step 9 should be gone. Click **Contract**, and
find `"name": "teams.csv"`.

### 11. Copy and download

1. Click **Contract**, then **Copy**. The button should read `Copied` for about two seconds. Paste into any text editor:
   you should get the contract, starting with `{`.
2. Click **Download**. A file named `contract.json` should be saved.
3. Click **Report**, then **Download**. A file named `report.json` should be saved.

### 12. A phone's width

Open the page on a phone, or switch to your browser's phone view (in Chrome or Edge, press F12, then Ctrl+Shift+M).
Then click **Load teams.csv**.

- The page as a whole should not scroll sideways.
- The table may scroll sideways inside its own box.

## References to another contract (new in version 0.5.1)

A *reference* says that a field holds the key of a record in another contract. For example, each order names its
customer by `Customer ID`, and the customers are described by a contract of their own. The page needs that other
contract, the *target*, to check the reference. It lists each target it holds under **Target contracts**.

### 13. A reference by key

Click **Load orders.csv**.

You should see:

- `READY`, and the summary `3 records examined, 3 attributes written, 0 members left out`;
- the References box filled with a declaration whose `attribute` is `att:#/Customer%20ID`;
- the `Customer ID` row of kind `reference to customer (key Customer ID) in nsc:example:customers`;
- under **Target contracts**, one item, holding these lines:
  - `customers.contract.json`;
  - `nsc:example:customers`;
  - `sha256 0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1`;
  - `customer (ent:#), key Customer ID`;
  - `pinned by Customer ID`.

Click **Contract**, and find each of these:

- `"contractVersion": "1.1"`;
- `"profile": "nsc-exec/2"`;
- `"kind": "reference"`, with `"contractId": "nsc:example:customers"` a few lines below it.

### 14. A reference by two fields

Click **Load lines.csv**.

You should see:

- `READY`, and the summary `4 records examined, 5 attributes written, 0 members left out`;
- a last row named `account`, of kind `reference to account (key Account Number + Line Code) in nsc:example:accounts`,
  with empty locator and present cells. It is a new field that reads `Account Number` and `Line Code` together;
- under **Target contracts**, `accounts.contract.json`, with `account (ent:#), key Account Number + Line Code` and
  `pinned by account`.

Then click **Load teams.csv**. The References box should be empty, and **Target contracts** should read
`No target contracts`.

### 15. Declare a reference yourself

1. Save these three files to your computer. To save each one, right-click its link and choose "Save link as":
   - https://skreen5hot.github.io/cism2nsc/test/fixtures/orders.csv
   - https://skreen5hot.github.io/cism2nsc/test/fixtures/customers.contract.json
   - https://skreen5hot.github.io/cism2nsc/test/fixtures/accounts.contract.json
2. Choose `orders.csv` with **Or choose a file**. You should see `READY`, with `Customer ID` of kind `string`: no
   reference has been declared yet.
3. Under **Target contracts**, choose both `.json` files at once. Hold Ctrl, or Cmd on a Mac, and click each one.
   Both should be listed, each `not pinned`.
4. Put this text in the References box, and click **Generate**:

   ```json
   [{"attribute": "att:#/Customer%20ID", "target": {"contractId": "nsc:example:customers", "sha256": "0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1", "entity": "ent:#"}}]
   ```

   The `sha256` and `ent:#` are copied from the customers item in the list. The `attribute` is the field's id, which
   the contract shows as `"id": "att:#/Customer%20ID"`.

You should see:

- `READY`;
- `Customer ID` of kind `reference to customer (key Customer ID) in nsc:example:customers`;
- `accounts.contract.json` still `not pinned`;
- `customers.contract.json` `pinned by Customer ID`.

### 16. Replace and clear the targets

1. Under **Target contracts**, choose `accounts.contract.json` alone. You should see `REFUSED: NSC-GEN-E15`, followed
   by the reason, which starts `Declared reference "att:#/Customer%20ID": no supplied target has contractId
   "nsc:example:customers"`. The list should hold only `accounts.contract.json`, `not pinned`.
2. Click **Clear targets**. You should see the same `REFUSED: NSC-GEN-E15`, and `No target contracts`.

### 17. A wrong digest

1. Under **Target contracts**, choose `customers.contract.json` again. You should see `READY`.
2. In the References box, change the last character of the `sha256`, from `1` to `2`, and click **Generate**.

You should see `REFUSED: NSC-GEN-E15`, and `customers.contract.json` `not pinned`. Change the character back, click
**Generate**, and you should see `READY` again.

### 18. A target that is not a contract file

Under **Target contracts**, choose `orders.csv`. The list should read `Could not read orders.csv`, and no target should
be held. The verdict should be `REFUSED: NSC-GEN-E15`.

Then, on a phone or in the browser's phone view as in step 12, click **Load orders.csv**. With the target listed, the
page as a whole should still not scroll sideways.

## What this test doesn't cover

These are checked by the automated tests and the command-line checks (`docs/NSC-GEN-V0.5-UAT-CLI.md`), not on this
page:

- a reference whose field's kind differs from the target's key (notice `NSC-GEN-N11`);
- two declarations that conflict;
- what happens when the contract is run, such as order `O-1003`'s customer `C-009`, which no customer has.

## Results

Browser and version: ____________________ Date: ____________ Tester: ____________________

| Step | Pass / fail | Notes |
| --- | --- | --- |
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7a | | |
| 7b | | |
| 7c | | |
| 7d | | |
| 7e | | |
| 8 | | |
| 9 | | |
| 10 | | |
| 11 | | |
| 12 | | |
| 13 | | |
| 14 | | |
| 15 | | |
| 16 | | |
| 17 | | |
| 18 | | |

Return the filled table, and any screenshots, to the architect.
