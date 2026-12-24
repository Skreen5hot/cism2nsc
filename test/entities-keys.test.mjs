// Regression: a declared key whose name holds "/" or "~" (FR-93, FR-96, FR-97, FR-44).
// A CISM node id escapes "/" as "~1" and "~" as "~0". The key's member path must come from the key's node id,
// as every other member path does, or the identity names the wrong attribute (found in review, 2026-12-09).
// v0.5: guarded like every pinned test, so the suite skips it until src/nsc-gen.mjs exists (PINNED-TESTS-BRIEF rule 1).
import { assert } from './_assert.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { evaluate } from './jsonpath-eval.mjs';

const SRC = new URL('../src/nsc-gen.mjs', import.meta.url);
const { NSCGen } = existsSync(fileURLToPath(SRC)) ? await import(SRC.href) : {};
const AT = '2026-12-02T00:00:00Z';
const PERSON = '#/issues/[]/person';

const cases = [
  { label: 'a "/" key beside a nested a.b holding another value', key: 'a/b',
    doc: { issues: [{ person: { 'a/b': 'u1', a: { b: 'WRONG' }, name: 'Ana' } }, { person: { 'a/b': 'u2', a: { b: 'ALSO' }, name: 'Ben' } }] } },
  { label: 'a "/" key alone', key: 'a/b',
    doc: { issues: [{ person: { 'a/b': 'u1', name: 'Ana' } }] } },
  { label: 'a "~" key', key: 'a~b',
    doc: { issues: [{ person: { 'a~b': 'u1', name: 'Ana' } }] } },
  { label: 'a literal "~1" key beside a "/" member', key: 'a~1b',
    doc: { issues: [{ person: { 'a~1b': 'u1', 'a/b': 'x', name: 'Ana' } }] } },
  { label: 'a "/" key at two paths', key: 'a/b', paths: ['#/issues/[]/p', '#/issues/[]/q'],
    doc: { issues: [{ p: { 'a/b': 'u1' }, q: { 'a/b': 'u2', a: { b: 'W' } } }] } },
];

for (const c of NSCGen ? cases : []) {
  const paths = c.paths ?? [PERSON];
  const r = NSCGen.fromSource(JSON.stringify(c.doc), { name: 'k.json', generatedAt: AT, entities: [{ id: 'person', key: c.key, paths }] });
  assert(r.ok && r.report && r.report.valid && r.report.readiness.status === 'ready', `FR-93 FR-60: ${c.label}: the declaration gives a valid, ready contract (got ${r.error && r.error.code})`);
  if (!r.ok) continue;

  const entity = r.contract.entities[1];
  const keyStep = "['" + c.key + "']";
  const keyAttrs = entity.attributes.filter((a) => a.source.locator.expression === '$' + keyStep);
  assert(keyAttrs.length === 1, `FR-96: ${c.label}: exactly one attribute is located at the key`);
  const keyAttr = keyAttrs[0];
  if (!keyAttr) continue;

  assert(entity.identity.components.length === 1 && entity.identity.components[0] === keyAttr.id,
    `FR-44: ${c.label}: the identity component is the attribute located at the key (${entity.identity.components} vs ${keyAttr.id})`);
  assert(keyAttr.value.cardinality.min === 1 && keyAttr.value.cardinality.max === 1, `FR-97: ${c.label}: the key is 1..1`);
  assert(keyAttr.absence.missing === 'error' && keyAttr.absence.null === 'error' && keyAttr.absence.emptyString === 'error',
    `FR-97: ${c.label}: the key's absence actions are error`);
  for (const a of entity.attributes) {
    if (a === keyAttr) continue;
    assert(a.value.cardinality.min === 0 && a.absence.null === 'no-observation', `FR-97: ${c.label}: ${a.id} is not treated as the key`);
  }

  // FR-94: each reference reads, in each record, the value the key attribute reads in that record's object.
  const refs = r.contract.entities[0].attributes.filter((a) => a.value.kind === 'reference');
  assert(refs.length === paths.length, `FR-94: ${c.label}: one reference per path`);
  for (const ref of refs) {
    assert(ref.source.locator.expression.endsWith(keyStep), `FR-94: ${c.label}: ${ref.name} is located at the key`);
    const col = r.contract.collections.find((k) => k.id === 'col:' + ref.id.slice(4));
    const objects = col ? evaluate(col.locator.expression, c.doc) : [];
    const refValues = evaluate('$.issues[*]', c.doc).flatMap((rec) => evaluate(ref.source.locator.expression, rec));
    const keyValues = objects.flatMap((o) => evaluate(keyAttr.source.locator.expression, o));
    assert(JSON.stringify(refValues) === JSON.stringify(keyValues) && keyValues.length === objects.length,
      `FR-94 FR-44: ${c.label}: ${ref.name} and the identity read the same key values (${JSON.stringify(refValues)} vs ${JSON.stringify(keyValues)})`);
  }
}
