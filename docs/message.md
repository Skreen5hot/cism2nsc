# NSC update for the NSC-to-RDF step

**Date:** 2026-12-09. **To:** the NSC-RDF team. **About:** your question on repeated embedded identities, and what has changed in the contract and its tools since your two test runs.

## In short

- **D21 is ratified.** It is the rule for repeated records and collisions that you tested as a draft. Your 2000-issue run and your seeded test were part of the evidence. Thank you for both.
- **The ratified text differs from the draft you tested.** Section 1 lists the six changes that matter to a processor. Your counts all still hold. One expectation is new: whether output is published.
- **Two more rulings followed it:** what a `null` embedded object is (D22), and how a reference with several values resolves (D23).
- **You no longer need a hand-edited contract for the project.** The contract generator now writes embedded entities when you declare them.
- **We ask one thing:** run the two new fixtures described in section 5 and tell us what you get.

Where to read it, all in `Skreen5hot/nsc` at commit `53cc471c80be44319ae980e36151eab99675228b`:

| What | Path |
|---|---|
| D21 as ratified, statements I-1 to I-14 | `docs/NSC-D21-IDENTITY.md` |
| D22 and D23, statements I-15 and I-16 | `docs/NSC Validator Specification (NSC-VAL) v0.3.md`, Annex B.7 |

## 1. What changed between the draft and the ratified D21

Statements I-1 to I-12 kept their numbers, so anything you cited still points at the right place.

| # | Change | What it means for your processor |
|---|---|---|
| 1 | **I-13, new.** Cardinality constrains each observation before observations are folded into a record | A record in collision may hold two names even though the attribute has `max: 1`. Do not pick one, and do not drop one, to satisfy the maximum |
| 2 | **I-9, sharpened.** Distinct outcomes are kept as sequences, and a stated absence of a value is an outcome | Keep `["Payments"]` and `["Payments Platform"]` as two outcomes. Do not flatten them into one set of values |
| 3 | **I-14, new.** What `failOnUnresolvedReference` does when a contract is run | `true`: the run report is completed and no output is published. `false`: the run continues, the unresolved key and its location are kept, no target is invented and no link is emitted |
| 4 | **I-14, continued.** No cascade | An unresolved reference does not reject the record that holds it. Both flags are about publication only, and a flag that is `false` cannot override one that is `true` |
| 5 | **I-12.** A collision diagnostic has the code `NSC-E01` | It is a finding made while running a contract. It is not a validator finding and never appears in a validation report |
| 6 | **I-3.** A processor retains at most one record per identifier | "Exactly one, unless the `error` policy rejected its matches" |

**Your seeded test against the ratified text.** The worked example is the same six issues. Every count you reported matches the ratified table under `report`, `allow` and `error`. The ratified table adds one row, and its assumptions set `failOnUnresolvedReference` to `true`:

| | `report` | `allow` | `error` |
|---|---|---|---|
| Output published | Yes | Yes | No |

Under `error` the colliding project is rejected, its four issue references are unresolved, and with the flag `true` nothing is published. If your test did not assert publication, that is the assertion to add.

One wording point, to be corrected in the next validator edition: under `error`, the "number of observations" in an `NSC-E01` diagnostic counts the matches that were accepted before the policy rejected them. In the example that is 4.

## 2. Two more rulings

**D22, statement I-15: a `null` embedded object is not a match.** When `$.issues[*].fields.assignee` meets an unassigned issue, the `null` selects no record, exactly as an absent member would. It is not a match, an observation, a transport artifact or a rejection, and it is not counted. On the issue's side, the locator `$.fields.assignee.accountId` steps through the `null` and finds its member missing, so the reference attribute's `missing` action applies. An unassigned issue has no assignee reference, and no unresolved one either.

**D23, statement I-16: a reference with several values resolves value by value.** Each key in the sequence resolves on its own. One that does not resolve keeps its key and its position, and the others are linked. The publication rule of I-14 applies to each value. The sequence keeps the order and the repeats the source stated.

## 3. Generating the contract instead of editing it

NSC-GEN v0.4 (`Skreen5hot/cism2nsc` at `cec5ced84938c2f9a2a3e5b3f96e22d52d6f77c5`) takes a declaration of which nested objects are entities of their own.

The declaration, as a JSON file. The path is the node's id in the structural model, with `[]` for the array step:

```json
[{ "id": "project", "name": "Project", "key": "id", "paths": ["#/issues/[]/fields/project"] }]
```

The command:

```
node cli/nsc-gen.mjs issues.json --key key --entities entities.json > issues.contract.json
```

We ran this on a small Jira-shaped sample. The contract it wrote is valid and ready under the validator, with no diagnostics. What it contains:

| Part | What NSC-GEN writes |
|---|---|
| Collections | `$.issues[*]` for issues, and `$.issues[*].fields.project` for `ent:project` |
| On the issue | One attribute of kind `reference` at `$.fields.project.id`, target `ent:project`, `containment: referenced`. The project's id, key and name are no longer issue attributes |
| `ent:project` | `direct` identity on its `id`. Attributes `att:project/id`, `att:project/key`, `att:project/name` |
| Provenance | The declaration is recorded as an `overridden` decision |

**Use `--key key`.** Without it the issue has `provisional` identity. The recipe for a provisional identifier is still open, so a contract whose entities all have `direct` identity is the one you can run today.

**Three defaults that differ from what you may expect:**

- **`collisionPolicy` is `error`, not `report`.** A project whose copies disagree is rejected and reported as `NSC-E01`. Your 2000-issue run had no collisions, so the result is the same. If you want both values kept instead, change the policy to `report` in the contract and record the change in `provenance.decisions`.
- **`failOnUnresolvedReference` is `false`** in any contract with a declared entity. One rejected project then leaves its issues published, each with its unresolved key kept, and does not stop the whole run.
- **In a declared entity, a `null` or missing member that is not the key is `no-observation`.** One copy of a project written with `"name": null` does not put it in collision.

**What v0.4 refuses, with an error and never silently:**

- An embedded object that is sometimes `null`. Declaring `fields.assignee` on real Jira data fails today with `NSC-GEN-E12`, because v0.4 was finished before D22. The next edition lifts this. The project is never `null`, so it is not affected.
- A list of objects, such as an issue's components.
- A declaration inside another declared object.
- Sampled input.

**If you pin contract hashes:** the generator's build string is now `nsc-gen/1.1.0`, so `provenance.contractSha256` changes for every contract, including those with no declaration.

## 4. Three things about running any contract

**Admission.** Run a contract only when its validation report has `assessment: "completed"`, `valid: true`, `levelReached: 2` and `readiness.status: "ready"`.

**Dates and times.** Decided on 2026-12-09. The validator edition that carries it, v0.3.3, is a draft and is not built yet.

| Kind | Form | Type it as |
|---|---|---|
| `date` | `2024-01-15` | `xsd:date` |
| `time` | `10:30:00Z` (an offset is required) | `xsd:time` |
| `datetime` | `2024-01-15T10:30:00.123-08:00` (an offset is required) | `xsd:dateTime` |

Jira writes `2024-01-15T10:30:00.000+0000`. Its offset has no colon, so it is not a `datetime`: a contract states it as a `string` unless its normalization produces the form above. A processor never emits a value of these kinds in another form. These values compare as strings, so one instant written with two offsets is two outcomes.

**Scope of ids.** `contractId` names one source and stays the same across extracts of it. Every other id is unique only inside its contract, so a processor that holds several contracts scopes ids by `contractId`.

## 5. What we ask you to test next

NSC-GEN publishes two fixtures with their contracts and the run each should give. The NSC team recomputed the expected run by hand and found no error. NSC-GEN's own tests require it to emit exactly these contracts, so a processor tested against them is tested against real generator output.

In `Skreen5hot/cism2nsc`, `test/fixtures/`: `jira-users.json` and `jira-users-collision.json`, each with a `.contract.json`. The expected run is in `docs/NSC-GEN-V0.4-SPEC.md`, §18. A User is shared by assignee and reporter, so one entity is reached through two collections.

| | `jira-users` | `jira-users-collision` |
|---|---|---|
| User matches (assignee + reporter) | 6 (3 + 3) | 6 (3 + 3) |
| User observations | 6 | 2 |
| User matches rejected | 0 | 4 |
| User records retained | 2 | 1 |
| User repeated observations | 4 | 1 |
| User records in collision | 0 | 1 |
| `NSC-E01` diagnostics | 0 | 1, error |
| Issue references left unresolved | 0 | 4 |
| Output published | Yes | Yes: 3 issues and one user |

Counts cannot show three of D21's statements. Please assert them directly:

- **No winner (I-9, I-13).** Under `report`, a record in collision holds every distinct outcome.
- **Diagnostic content (I-12).** Each distinct outcome with its count and its locations, ordered by collection in contract order and then by position.
- **Recoverability (I-4).** Each observation can be traced to its JSON Pointer.

## 6. Still open

| Topic | Effect on you |
|---|---|
| The recipe for `composite`, `observation` and `provisional` identifiers | Run only contracts whose entities have `direct` identity |
| A `contained` target that appears under two parents | Not written by the generator. No ruling yet |
| A source value that cannot be put in the date or time form | What a processor does with it is not settled |
| Where an RDF graph keeps which observation stated which value | D21 requires that it be recoverable. Where it sits in the graph is yours and the graph pattern standard's |

## What would help us

1. Your results on the two fixtures of section 5, with the three direct checks.
2. Whether you need assignee, reporter or components before the next generator edition. That decides which limit we lift first.
3. Anything in D21, D22 or D23 that your processor cannot implement as written.

Aaron
