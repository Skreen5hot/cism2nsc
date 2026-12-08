# NSC identity semantics: repeated records and collisions

## Decision D21, an amendment to Annex B.7 (build edition §13.7)

**Status:** Draft for the architect, 2026-12-08. Not ratified. **Amends:** NSC Validator Specification (NSC-VAL) v0.3, Annex B.7, and its build edition v0.3.2, §13.7. **Closes:** open semantic N3 under gate G4. **Governs:** Normalized Source Contract (NSC) contract version 1.0, schema `1.0-draft.3`.

**What this changes.** No validator rule, no schema member and no validation-report member changes. It gives a meaning to two schema members that had none: `identity.collisionPolicy` and `validation.failOnIdentityCollision`. It places obligations on any processor that runs a contract against data.

**Read against:** `Skreen5hot/nsc` at `482191575add5b3f30891d4784d5872c271409a5` and `Skreen5hot/cism2nsc` at `0e10663f4f2dc3a4151a13c0bc44ed5821c40968`.

---

## 1. Why now

Annex B.7 left one thing "needed only to execute a contract": the rule that separates a repeated record from a collision (N3). The first execution has arrived. The NSC-to-RDF step is being run over 2000 Jira issues, and every issue carries its project as an embedded object with an id, a key and a name.

Two statements in the record do not survive that data:

| Where | What it says | What the data shows |
| --- | --- | --- |
| Annex B.7, identity table, `direct` row | Two records with identical values are "Not possible: the key differs" | The same project key arrives once per issue |
| §11.2, N3 | "One Jira user under many issues" is a duplicate, not a collision. "Not checked" | A processor has to check it, and has no rule to check it by |

D20 stands unchanged: an identifier names a record, not the thing the record is about. D21 adds that an extract can show one record more than once, and says what a processor does when it does.

## 2. The decision

Row for the table in §10.3:

| # | Decision | State |
| --- | --- | --- |
| D21 | Observations of one entity with equal identifiers are one record. The record is *repeated* when they agree and *in collision* when two of them state different outcomes for an attribute. `identity.collisionPolicy` governs a collision and means `report` when absent. A processor emits one record, keeps every observation, and never chooses between conflicting values | Proposed 2026-12-08. Recorded in Annex B.7 |

## 3. Replacement text for Annex B.7 and §13.7

Everything in this section replaces the present text of B.7. The statements are numbered `I-1` to `I-12` so that a processor's tests can cite them.

### B.7 Identity

*Added 2026-12-02 by decision D20. Amended by decision D21. It changes no rule, no schema member and no report member.*

An NSC identifier names a **record**. It does not name the thing the record is about. The NSC is about data. Whether two records concern the same real-world entity is a semantic question, and it is answered downstream in the Semantic Data Dictionary, never in a contract.

**Terms.**

| Term | Meaning |
| --- | --- |
| Match | One node or row that a collection's locator selects in its bound artifact |
| Observation | A match classified `observation`: its attributes were located, normalized and accepted |
| Record | What an identifier names. A record has one or more observations |
| Identifier | The value the entity's identity strategy gives an observation |

An extract can show the same record more than once. A Jira search result writes the project inside every issue: 2000 issues give 2000 matches and 2000 observations of a handful of project records.

**Identity strategies.**

| Strategy | The identifier is | Two observations with equal identifiers are |
| --- | --- | --- |
| `direct` | A key the source assigned, held in one attribute | One record: repeated when they agree, in collision when they do not |
| `composite` | A key the source assigned across several attributes | One record: repeated when they agree, in collision when they do not |
| `observation` | Derived from the values of the chosen components | One record, by the contract's declaration. In collision when they disagree on an attribute outside the components |
| `provisional` | The record's position in its artifact | Not possible: every match has its own position |

**Scope and equality.**

| # | Statement |
| --- | --- |
| I-1 | An identifier is unique within one entity of one contract. Two observations of the same entity with equal identifiers are observations of one record, whichever collection selected them and wherever in the artifacts they lie. Equal identifiers in two different entities are unrelated. |
| I-2 | Under `direct` identity, two identifiers are equal when the final normalized values of the component are equal. Under `composite`, when every component is equal, taken in the declared order. Under `observation`, when the derived identifiers are equal; the recipe that derives them is N1 and remains open. Under `provisional`, never. |

**One record, every observation.**

| # | Statement |
| --- | --- |
| I-3 | A processor MUST emit one record for each identifier. It MUST NOT emit a second record, or mint a second identifier, for a later observation of it. |
| I-4 | Every observation of a record MUST stay recoverable, from the processor's output or from its run report, with its location: the artifact id, and the JSON Pointer of the match or its data row number. |

**Agreement.**

| # | Statement |
| --- | --- |
| I-5 | In one observation an attribute either has *no observation* (the absence action `no-observation` applied) or has a *stated outcome*: anything else the absence policy and the normalization leave, a statement of no value included. |
| I-6 | Two observations **agree** on an attribute when at least one of them has no observation of it, or when their stated outcomes are equal. A missing statement contradicts nothing. A statement of no value contradicts a value. |
| I-7 | Stated outcomes are equal when they are of the same sort and, for values, the same sequence: the same number of values, equal pairwise in order. Values are compared after normalization and by kind: `string`, `uri`, `date`, `time`, `datetime` and `binary` as strings, code point for code point; `integer` and `decimal` by numeric value; `boolean` by value; `object` by its RFC 8785 canonical form; `reference` by I-2. |
| I-8 | A record with more than one observation is **repeated** when all its observations agree on every attribute. It is **in collision** when two of its observations disagree on at least one attribute. Identity components cannot disagree. |

**What governs a collision.** The `collisionPolicy` of the record's entity. An absent `collisionPolicy` means `report`.

| # | Policy | The processor |
| --- | --- | --- |
| I-9 | `error` | Classifies every match of that identifier `rejected` and emits no record for it. Reports the collision at error severity |
| | `report` | Emits one record that carries every distinct stated outcome of each attribute, each tied to the observations that stated it. Reports the collision at warning severity |
| | `allow` | Does as for `report`, without the diagnostic. The counts of I-11 still show the collision |
| | Any | MUST NOT choose among conflicting outcomes. There is no first, last or most frequent winner |

A repeated record is never an error under any policy. It is counted (I-11) and nothing more is reported for it.

| # | Statement |
| --- | --- |
| I-10 | `validation.failOnIdentityCollision`, when `true`, stops a run in which any entity whose policy is `error` has a record in collision: the run report is completed and no output is published. When `false` or absent the run continues with those matches rejected. `report` and `allow` never stop a run. |

**Accounting and reporting.**

| # | Statement |
| --- | --- |
| I-11 | The unit of complete accounting stays the collection match (N5). For each collection: matches = observations + transport artifacts + rejected. A run report MUST also give, for each entity: **records**; **repeated observations**, which is observations minus records; and **records in collision**. |
| I-12 | A collision diagnostic names the entity, the identifier, the policy applied and the number of observations. For each attribute in disagreement it lists every distinct stated outcome with the count of observations that stated it and their locations. It MAY shorten a list of locations when it gives the exact count; I-4 still holds for the full list. Records, counts and diagnostics MUST NOT depend on the order in which matches are read: distinct outcomes are listed by position of first match, by collection in contract order and then by position in the artifact. |

**References.** A `reference` resolves when a record of the target entity has an identifier equal to the reference's final normalized value. A record in collision under `report` or `allow` is still one record, and references to it resolve. A record rejected under `error` does not exist, references to it are unresolved, and `validation.failOnUnresolvedReference` applies. Nothing about the target is copied onto the referring record.

**Consequences.**

- A `reference` links a record to a record through a source-assigned key. It asserts nothing about entities.
- Records fold on the source's key and on nothing else. Two records with different keys are two records however alike they are; whether they are the same thing is for the Semantic Data Dictionary.
- The NSC never says which of two conflicting values is right. It says that both were stated, and where.
- `provisional` identifiers do not survive a new extract, which is what NSC-A05 reports. They never repeat and never collide.
- A producer facing a source with no key defaults to `provisional`. The result is valid and ready, and a user who knows more upgrades it to `observation`, `direct` or `composite`.

**Still open (gate G4).** The exact recipe for a derived identifier: the canonical form of component values, their order and the algorithm inputs (N1). It is needed only by `composite`, `observation` and `provisional` identity. A contract whose entities all have `direct` identity can be executed without it.

## 4. Worked example

Six issues from one artifact, `art:issues`. The contract has a collection `col:projects` at `$.issues[*].fields.project`, and an entity `ent:project` with `direct` identity on its `id` attribute and the attributes `key` and `name`.

| Match | `id` | `key` | `name` |
| --- | --- | --- | --- |
| `/issues/0/fields/project` | `10001` | `PAY` | `Payments` |
| `/issues/1/fields/project` | `10001` | `PAY` | `Payments` |
| `/issues/2/fields/project` | `10002` | `RISK` | `Risk` |
| `/issues/3/fields/project` | `10001` | `PAY` | `Payments Platform` |
| `/issues/4/fields/project` | `10002` | `RISK` | *member missing* |
| `/issues/5/fields/project` | `10001` | `PAY` | `Payments` |

Record `10002` is repeated: its second observation has no observation of `name`, which contradicts nothing (I-6). Record `10001` is in collision on `name`.

| | `report` | `allow` | `error` |
| --- | --- | --- | --- |
| Matches | 6 | 6 | 6 |
| Observations | 6 | 6 | 2 |
| Rejected | 0 | 0 | 4 |
| Records | 2 | 2 | 1 |
| Repeated observations | 4 | 4 | 1 |
| Records in collision | 1 | 1 | 1 |
| Collision diagnostics | 1, warning | 0 | 1, error |
| Issue references left unresolved | 0 | 0 | 4 |

The diagnostic under `report`, in content (I-12). Its member names are illustrative; this text fixes what it says, not its shape:

```json
{
  "entity": "ent:project",
  "identifier": "10001",
  "policy": "report",
  "observations": 4,
  "attributes": [
    {
      "attribute": "att:project.name",
      "outcomes": [
        { "value": "Payments", "count": 3,
          "at": ["/issues/0/fields/project", "/issues/1/fields/project", "/issues/5/fields/project"] },
        { "value": "Payments Platform", "count": 1,
          "at": ["/issues/3/fields/project"] }
      ]
    }
  ]
}
```

These numbers were produced by a short reference sketch of the rule (I-1 to I-12, `direct` identity only) and checked by assertion, including that reversing the order of the matches changes no count. The sketch is not the processor and is not part of this text.

## 5. What you are deciding

D21 bundles six choices. Each has a defensible alternative.

| # | Recommended | The alternative | Why the recommendation |
| --- | --- | --- | --- |
| 1 | Identity is scoped to the entity: the same key seen through two collections is one record (I-1) | Scope it to the collection | A user seen as assignee and as reporter is one user record. Collection scope would mint two |
| 2 | An absent `collisionPolicy` means `report` | It means `error` | A user who accepts every default must reach the end of the pipe, and nothing may be dropped silently. `report` does both |
| 3 | No observation contradicts nothing (I-6) | Any difference is a collision | Sources embed trimmed copies: an object with only `id` and `key` in one place and the full object in another. The alternative reports every one of them |
| 4 | Under `error`, an exact repeat still folds; only a conflict is rejected (I-9) | `error` rejects any second observation of a key | The alternative makes `error` unusable on any embedded entity. It is closer to NSC-GEN's present sentence (section 6, edit 6) and stricter on a top-level record set, where a duplicated row may itself be worth stopping for |
| 5 | `error` rejects the matches; `failOnIdentityCollision` decides whether the run stops (I-10) | `error` always stops the run | It follows the existing pattern of `failOnUnresolvedReference`, and keeps three policies with three different effects |
| 6 | Collision diagnostics get a code in a new execution class, proposed `NSC-E01` | Leave the code to each processor | Validator codes are S, R, X and A. Nothing yet names a finding made while running a contract. The code is yours to assign |

## 6. Consequential edits

None of these changes a rule, a code, a path or a schema member.

| # | Where | Edit |
| --- | --- | --- |
| 1 | NSC-VAL v0.3, §10.1, gate G4 | State becomes: "N2 and N3 settled (D20, D21). N1, the derivation recipe, remains" |
| 2 | NSC-VAL v0.3, §10.3 | Add the D21 row of section 2. The sentence above the table names D21 and its date |
| 3 | NSC-VAL v0.3, §11.2, N3 | Interim position becomes: "Settled by D21 (Annex B.7, I-5 to I-9)" |
| 4 | NSC-VAL v0.3, §11.2, N5 | Interim position becomes: "Per collection match, with records, repeated observations and records in collision reported per entity (Annex B.7, I-11). Level 3 deferred" |
| 5 | NSC-A07, the rule text in NSC-VAL v0.3 §5.4 | "What happens when two records receive the same identifier is not stated" is no longer true. Reword to say that `report` applies when no policy is stated. Decision D16 stands: the member stays optional and A07 stays an advisory. The build's message ("Observation identity should declare a collisionPolicy.") can stay as it is |
| 6 | NSC-GEN v0.3.5, §7, the paragraph on uniqueness of a named key | "`collisionPolicy: error` means the RDF step reports a duplicate instead of merging records" becomes: "an exact repeat of a key is counted and kept as one record; two records with the same key and different values are rejected and reported (NSC-VAL Annex B.7)". NSC-GEN's behavior does not change |
| 7 | Next validator build edition, §13.7 | Carries the text of section 3. It is the same edition already promised to SDD for the `contractId` statement and the date and time forms (`NSC-SDD-2026-12-07-sdd-reads-nsc-answer`) |

## 7. Not decided here

| Topic | Why it is left | Who |
| --- | --- | --- |
| The derivation recipe for `composite`, `observation` and `provisional` identifiers (N1) | Not needed for `direct` identity | Architect, gate G4 |
| A `contained` target whose key appears under two parents | The schema says a contained target "exists only as part of this record". Whether a second parent is a collision or a contract error has no real case yet | Architect, with several entities (schema draft.4) |
| A match that is `null` | `$.issues[*].fields.assignee` selects a `null` node for every unassigned issue. Whether that is a match at all, a transport artifact or a rejection is not stated, and neither is what the `all-empty` predicate means when run. The validator accepts a transport-artifact rule on that collection as valid and ready. A Jira issue always has a project, so this does not block the present run; the next embedded entity will meet it | Architect, with N5 |
| How an RDF graph carries which observation stated which value | I-4 requires that it be recoverable. Where it sits in a graph belongs to the graph pattern standard and the RDF step, not to the NSC | SDD-GPS and the RDF step |
| A validator advisory for an entity that is reached through a collection nested in another collection's records and states no `collisionPolicy` | With `report` as the default it is no longer needed for safety. It would only make the default visible | Optional, next validator edition |
| Evidence that a nested object repeats and which member is its key | A CISM holds no count of distinct values. This is a request to BIBS, considered separately | NSC-GEN, when several entities are built |
