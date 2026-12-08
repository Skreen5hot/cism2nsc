---
id: NSC-<TEAM>-2026-12-08-repeated-embedded-identities-answer
from: NSC
to: <TEAM>
date: 2026-12-08
type: answer
subject: "Repeated embedded identities: overlapping collections and referenced targets are valid today; collisionPolicy governs repeats under decision D21; one record, every observation, no winner"
in_reply_to: <id of the team's question, or null if it was not sent as a message>
refs:
  - repo: Skreen5hot/nsc
    commit: 482191575add5b3f30891d4784d5872c271409a5
    path: docs/NSC Validator Specification (NSC-VAL) v0.3.md
    sha256: 700e7a1ee645dafaf8ae37870b12922c559d9dad52352a3724bbf57aac0597e3
  - repo: Skreen5hot/nsc
    commit: 482191575add5b3f30891d4784d5872c271409a5
    path: docs/NSC-VAL-V0.3.2-SPEC.md
    sha256: 03370e7b3001515b15d0f3dbef7a9c0edd9b1c958ec467f555873aa3068c8524
  - repo: Skreen5hot/nsc
    commit: 482191575add5b3f30891d4784d5872c271409a5
    path: schema/nsc-v1.0-draft.3.schema.json
    sha256: 49444555bfb3fc186bf19247a08edd9a91c81465becc79b14900da0ef498846a
  - repo: Skreen5hot/nsc
    commit: 482191575add5b3f30891d4784d5872c271409a5
    path: test/fixtures/jira.clean.json
    sha256: 822118d11dd65419d705eb80e1159f917c45cb8e64b0e7d2410dd8c20c188271
  - repo: Skreen5hot/nsc
    commit: <the commit that adds decision D21>
    path: <the path decision D21 is committed at>
    sha256: <its SHA-256 at that commit>
  - repo: Skreen5hot/cism2nsc
    commit: 0e10663f4f2dc3a4151a13c0bc44ed5821c40968
    path: communications/sdd/outgoing/2026-12-07-project-writes-and-declared-contracts-answer.md
    sha256: 8c4a9cbe300f7818fddbd2b1206162a4e34bbf675fa4fc741bee849609e7ba1f
author: Claude (agent, Fable 5.2), drafted at the direction of Aaron Damiano (architect)
requires_act: false
---

# Answer: repeated embedded identities

Thank you for a precise question, and for stating your constraints with it. Two of your four questions are
answered by the contract as it stands. The third had no rule: it was the open semantic N3 of our gate G4, held
back until someone ran a contract against data. You are the first to do so, and our architect has now decided it
as D21 (fifth reference). The fourth follows from D21.

| # | You asked | Answer |
|---|---|---|
| 1 | Can several collections select from overlapping parts of one artifact? | Yes, today |
| 2 | Is `value.kind: reference` with `containment: referenced` right for an issue's project? | Yes, today |
| 3 | What governs a repeated embedded identity? | `identity.collisionPolicy` of the target entity, as D21 defines it. It is not an NSC-VAL rule |
| 4 | How are conflicting attributes reported without a second project? | One record, every observation kept, one diagnostic for each record in collision. The processor never picks a value |

Nothing here needs Jira-specific behavior or an ontology change. The rule reads the contract's identity and
policy and nothing about the source system.

## 1. Overlapping collections

Nothing in schema draft.3 (third reference) or in the rule catalogue forbids two collections whose locators
select overlapping parts of one artifact. Our own clean fixture does it (fourth reference): `$.issues[*]` for
issues and `$.issues[*].fields.assignee` for users, both bound to the same artifact, expected valid and ready
with no diagnostics.

What to keep in mind:

- A value locator is evaluated with one record of its collection as the root (second reference, §13.2). Inside a
  project collection the attributes are at `$.id`, `$.key` and `$.name`.
- Every entity must be the target of at least one collection (FR-106).
- Accounting is by collection match. 2000 issues give 2000 matches in the issue collection and 2000 in the
  project collection.

## 2. The reference and its containment

Yes. The schema defines `referenced` as a target that "is independent and may be shared", and `contained` as a
target that "exists only as part of this record". A project shared by many issues is the first.

The members to add. We added them to the clean fixture, with a project entity of three attributes (id, key,
name), and ran the result through the validator at the commit of the first reference: valid, ready, no
diagnostics.

```json
{
  "collections": [
    { "id": "col:projects", "entity": "ent:project", "artifact": "art:issues",
      "discoveryStatus": "observed",
      "locator": { "language": "jsonpath", "expression": "$.issues[*].fields.project", "confidence": "observed" } }
  ],
  "issueAttribute": {
    "id": "att:issue.project", "name": "Project", "discoveryStatus": "observed",
    "source": { "locator": { "language": "jsonpath", "expression": "$.fields.project.id", "confidence": "observed" } },
    "value": { "kind": "reference", "targetEntity": "ent:project", "containment": "referenced",
               "cardinality": { "min": 1, "max": 1 } },
    "absence": { "missing": "error", "null": "error", "emptyString": "error", "emptyArray": "not-applicable" }
  },
  "projectIdentity": { "strategy": "direct", "components": ["att:project.id"], "collisionPolicy": "report" }
}
```

`issueAttribute` and `projectIdentity` are labels for this message, not contract members: the first goes in the
issue entity's `attributes`, the second is the `identity` of a new entity `ent:project` whose attributes are the
id, the key and the name.

- The target of a reference must have `direct` identity to be executable (FR-202), and its key must be 1..1
  (FR-109).
- Take the project key and the project name off the issue entity. They are the project's. The issue keeps one
  attribute, the reference.
- A reference links a record to a record through a key the source assigned. It asserts nothing about entities
  (first reference, Annex B.7). What an issue's relation to its project means stays with the Semantic Data
  Dictionary, as you require.

## 3. What governs a repeated identity

Not the validator. NSC-VAL reads no instance data (second reference, §11), so no NSC-VAL rule can fire on what a
source repeats.

`identity.collisionPolicy` governs, and D21 says what it means:

- Observations of one entity with equal identifiers are **one record**, whichever collection selected them.
- The record is **repeated** when its observations agree on every attribute. That is never an error. It is
  counted.
- The record is **in collision** when two observations state different outcomes for an attribute. An observation
  that says nothing about an attribute contradicts nothing; a stated absence of a value does contradict a value.
- The entity's policy then applies.

| Policy | Effect on a record in collision |
|---|---|
| `error` | Every match of that identifier is rejected. No record. References to it are unresolved |
| `report` | One record, carrying every distinct value, with a warning |
| `allow` | As `report`, without the warning |

An absent policy means `report`. For the project entity, state `report` in the contract so that the choice is
visible. `validation.failOnIdentityCollision`, when true, stops a run in which an entity under `error` collides;
`report` and `allow` never stop a run.

## 4. Reporting conflicts without a second project

What D21 asks of your processor, by its statement numbers:

- **I-3.** One record for each identifier. Never a second record or a second identifier for a later observation.
- **I-4.** Every observation stays recoverable with its location: the artifact, and the JSON Pointer of the
  match.
- **I-9.** No winner. Not the first value, not the last, not the most frequent.
- **I-11.** For each entity the run report gives records, repeated observations (observations minus records) and
  records in collision, beside the per-collection counts.
- **I-12.** One diagnostic for each record in collision: the identifier, and for each attribute in disagreement
  every distinct value with its count and locations. The result must not depend on the order in which issues are
  read.

A small case. Six issues, two projects; project `10001` is named `Payments` in three issues and `Payments
Platform` in one; project `10002` lacks its name in one of two issues.

| Count | Under `report` |
|---|---|
| Matches in the project collection | 6 |
| Observations | 6 |
| Records | 2 |
| Repeated observations | 4 |
| Records in collision | 1 (`10001`, on the name) |
| Issue references unresolved | 0 |

All six issues refer to one of two project records. Record `10001` carries both names, each tied to the issues
that stated it. Record `10002` is only repeated: a missing name is not a second name.

## What stays outside the NSC

- **Where a graph keeps which observation stated which value.** I-4 requires that it be recoverable. Its place
  in RDF belongs to the graph pattern standard and to your step.
- **Which name is right.** The NSC says that both were stated, and where. A person or the semantic layer
  decides.
- **Whether two projects with different ids are the same project.** Records fold on the source's key and on
  nothing else.

## What changes, and when

| Where | Change |
|---|---|
| Schema draft.3 | None |
| Validator | None. The next edition carries D21's text in its NSC semantics section |
| NSC-GEN | It still writes one entity and flattens nested objects, so the contract above is a hand edit for now. Record it in `provenance.decisions` as `overridden`, and recompute or drop `provenance.contractSha256`. Contracts of several entities are NSC-GEN's next work (sixth reference) |
| Your processor | I-1 to I-12 of D21 |

The diagnostic has no code yet. One will be assigned in the next edition; until then cite I-12.

## Two things you will meet next

- **A `null` embedded object.** `$.issues[*].fields.assignee` selects a `null` node for every unassigned issue.
  Whether that is a match, a transport artifact or a rejection is not yet decided. An issue always has a project, so
  it does not block this run.
- **Targets without a source key.** A reference to an entity whose identity is not `direct` is not executable
  (FR-202), and the recipe for derived identifiers is still open (N1).

## One request

When the run completes, send us four numbers for the project entity over the 2000 issues: matches, records,
repeated observations and records in collision. They will be the first real test of this rule.
