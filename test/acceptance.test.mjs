// Pinned acceptance test for NSC-GEN v0.5: T-1 to T-12 and T-15 to T-24 through NSCGen only.
// Authoritative specification: docs/NSC-GEN-V0.5-SPEC.md at 109853972604f51d6ee6ca731bd7bdbb2b5e6722
// (sha256 67ca6f1c7ef24a6ac41177320cd77db20d69dda8821c9f885f8bdc8f20486eb2), which makes explicit the readings of
// FR-2, FR-57, FR-62, FR-63, FR-100, FR-103 and FR-104 left open at 73e1533. Written from that specification
// alone, before the v0.5 build. The expected contracts in test/fixtures/ are §16, §17 and §18's Contract blocks,
// the collision contract from §18's text, jira-search-users.contract.json from §18's "An unassigned issue", each
// rewritten at nsc-gen/1.3.0 with only generatorVersion and contractSha256 changed (FR-109), and Annex D's (§19)
// customers, accounts, orders and lines contracts; each one's contractSha256 is the digest the spec states.
// v0.4.1's pinned acceptance test (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595) is kept wherever v0.5 does not change it.
import { assert } from './_assert.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BIBSS } from '../vendor/bibss/src/bibss.mjs';
import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';
import { canonicalize } from '../vendor/nsc-validator/src/jcs.mjs';
import { sha256Hex } from '../vendor/nsc-validator/vendor/sha256.mjs';
import Papa from '../vendor/bibss/vendor/papaparse.mjs';
import { evaluate, isPresent } from './jsonpath-eval.mjs';

const SRC = new URL('../src/nsc-gen.mjs', import.meta.url);
if (existsSync(fileURLToPath(SRC))) {
  const { NSCGen } = await import(SRC.href);
  const AT = '2026-12-02T00:00:00Z';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const bytes = s => typeof s === 'string' ? encoder.encode(s) : s;
  const options = (name = 'source.json') => ({ name, generatedAt: AT });
  const context = (s, name) => ({ ...options(name), sha256: sha256Hex(bytes(s)) });
  const infer = (s, format) => BIBSS.infer(s, { sampleSize: Number.MAX_SAFE_INTEGER,
    ...(format ? { format } : {}) }).cism;
  const fixture = name => readFileSync(new URL('./fixtures/' + name, import.meta.url));
  const same = (a, b) => {
    try { return canonicalize(a) === canonicalize(b); } catch { return false; }
  };
  const check = (g, fr, condition, message) => assert(condition, `T-${g} ${fr}: ${message}`);
  const eq = (g, fr, actual, expected, message) => check(g, fr, same(actual, expected), message);
  // Every generate/fromSource call is caught; a throw is always a failed assertion.
  const invoke = (g, fn, args, label) => {
    try { return NSCGen[fn](...args); }
    catch { check(g, 'FR-8', false, `${label}: ${fn} threw`); return null; }
  };
  const from = (g, s, opts = {}, label = 'source') =>
    invoke(g, 'fromSource', [s, { ...options(), ...opts }], label);
  const gen = (g, s, opts = {}, format, label = 'CISM') =>
    invoke(g, 'generate', [infer(s, format), { ...context(s), ...opts }], label);
  const contract = r => r?.contract;
  const entity = r => contract(r)?.entities?.[0];
  const attrs = r => entity(r)?.attributes ?? [];
  const attribute = (r, name) => attrs(r).find(a => a.name === name);
  const ext = r => contract(r)?.extensions?.['nsc-gen:generation'];
  const artifact = r => contract(r)?.source?.artifacts?.[0];
  const collection = r => contract(r)?.collections?.[0];
  const notice = (n, items) => ({ code: 'NSC-GEN-N' + n, ...(items === undefined ? {} : { items }) });
  const notices = r => Array.isArray(r?.notices) ? r.notices.map(n => ({ code: n.code,
    ...(Object.hasOwn(n, 'items') ? { items: n.items } : {}) })) : null;
  const codes = r => r?.diagnostics?.map(d => d.code);
  const verify = r => {
    try { return NSCValidator.validate(canonicalize(contract(r))); } catch { return null; }
  };
  // A contract with a declared reference is ready only with its targets (FR-107, NSC-VAL FR-208).
  const verifyWith = (r, targets) => {
    try { return NSCValidator.validate(canonicalize(contract(r)), { targets }); } catch { return null; }
  };
  const readyWith = (g, r, targets, label) => {
    check(g, 'FR-60', r?.ok === true && r.error === null && r.contract != null &&
      r.report?.valid === true && r.report?.readiness?.status === 'ready', `${label}: returned ready result`);
    const report = verifyWith(r, targets);
    check(g, 'FR-60 FR-107', report?.valid === true && report?.readiness?.status === 'ready',
      `${label}: independently validated ready contract, with its targets`);
  };
  const ready = (g, r, label) => {
    check(g, 'FR-60', r?.ok === true && r.error === null && r.contract != null &&
      r.report?.valid === true && r.report?.readiness?.status === 'ready', `${label}: returned ready result`);
    const report = verify(r);
    check(g, 'FR-60 FR-61', report?.valid === true && report?.readiness?.status === 'ready',
      `${label}: independently validated ready contract`);
  };
  const refused = (g, fr, r, code, label) => check(g, `${fr} FR-62`,
    r?.ok === false && r.contract === null && r.error?.code === 'NSC-GEN-' + code &&
    (code === 'E99' || r.report === null) && Array.isArray(r.notices), `${label}: ${code}`);
  const loc = (g, fr, r, language, expression, label) => eq(g, fr, collection(r)?.locator,
    { language, expression, confidence: 'observed' }, label);
  const omissions = (g, r, expected, label) => eq(g, 'FR-52', ext(r)?.omitted, expected, label);
  const evidence = (g, r, name, expected) => eq(g, 'FR-50 FR-51', attribute(r, name)?.evidence, expected, name + ': evidence');
  const shape = (g, r, name, id, expression, kind, max, language = 'jsonpath') => {
    const a = attribute(r, name);
    eq(g, 'FR-21 FR-22 FR-23 FR-24 FR-25 FR-27 FR-29 FR-33', a && {
      id: a.id, name: a.name, discoveryStatus: a.discoveryStatus, source: a.source, value: a.value,
    }, { id, name, discoveryStatus: 'observed', source: { locator: { language, expression, confidence: 'observed' } },
      value: { kind, cardinality: { min: 0, max } } }, `${name}: id, name, locator, kind, cardinality and no operations`);
    eq(g, 'FR-28', a?.absence, { missing: 'no-observation', null: 'no-value', emptyString: 'no-value',
      emptyArray: max === '*' ? 'no-value' : 'not-applicable' }, `${name}: absence`);
  };
  const json = value => JSON.stringify(value);
  const teams = fixture('teams.csv');
  const jira = fixture('jira-search.json');

  // T-1/T-2: annexes are the fixed independent oracles, never regenerated.
  const annex = (g, input, name, expectedNotices, reqs, opts = {}, expectedFile = name.replace(/\.(csv|json)$/, '.contract.json')) => {
    const r = from(g, input, { name, ...opts }, name);
    ready(g, r, name);
    eq(g, reqs, contract(r), JSON.parse(fixture(expectedFile)), `${name}: entire fixed contract ${expectedFile}`);
    eq(g, 'FR-63 FR-30 FR-32 FR-52', notices(r), expectedNotices, `${name}: exact ordered notices`);
    eq(g, 'FR-60', codes(r?.report), ['NSC-A05'], `${name}: sole advisory`);
    eq(g, 'FR-60', codes(verify(r)), ['NSC-A05'], `${name}: independent sole advisory`);
    if (contract(r)) {
      check(g, 'FR-54', contract(r).provenance?.contractSha256 === NSCValidator.hash(contract(r)), `${name}: contract digest`);
      check(g, 'FR-55', NSCGen.serialize(contract(r)) === canonicalize(contract(r)), `${name}: canonical serialization`);
    }
    return r;
  };
  const t1 = annex(1, teams, 'teams.csv', [notice('08', ['#/App Codes'])],
    'FR-10 FR-20 FR-21 FR-22 FR-23 FR-24 FR-25 FR-27 FR-28 FR-29 FR-30 FR-32 FR-33 FR-34');
  check(1, 'FR-54 FR-109', NSCGen.build === 'nsc-gen/1.3.0', 'build identifier');
  eq(1, 'FR-54 FR-109', contract(t1)?.provenance?.generatorVersion, 'nsc-gen/1.3.0', 'generatorVersion is the build');
  check(1, 'FR-20', attrs(t1).length === 4, 'four attributes');
  loc(1, 'FR-10 FR-25', t1, 'rows', '*', 'CSV collection');
  eq(1, 'FR-34 FR-52', [artifact(t1)?.dialect, ext(t1)?.delimiterSource], [{ delimiter: ',', quoteChar: '"', headerRows: 1 }, 'detected'], 'CSV dialect');
  eq(1, 'FR-29', contract(t1)?.normalization, { deterministic: true, closedOperationVocabulary: true, defaultStringOperations: [{ operation: 'trim' }] }, 'trim policy');
  eq(1, 'FR-32 FR-52', ext(t1)?.multiline, [{ node: '#/App Codes', attribute: 'att:#/App%20Codes', count: 2 }], 'one multiline entry: node, the attribute it became, two cells');
  // FR-26 is JSON-only and FR-31 is a refusal: neither is exercised by the ready CSV annex.
  eq(1, 'FR-26', notices(gen(1, '{"":1,"keep":2}')), [notice('06', ['#/'])], 'empty JSON name omitted');
  refused(1, 'FR-31', gen(1, '{"nothing":null}'), 'E05', 'no attributes');

  const t2 = annex(2, jira, 'jira-search.json', [notice('01', ['#/startAt', '#/total']),
    notice('02', ['#/issues/[]/fields/resolution']), notice('05', ['#/issues/[]/fields/components'])],
    'FR-12 FR-16 FR-20 FR-21 FR-22 FR-23 FR-24 FR-25 FR-27 FR-28 FR-29 FR-30 FR-32 FR-33 FR-52');
  loc(2, 'FR-12', t2, 'jsonpath', '$.issues[*]', 'Jira collection');
  omissions(2, t2, ['#/startAt', '#/total', '#/issues/[]/fields/resolution'], 'Jira envelope and null');
  eq(2, 'FR-52 FR-53', ext(t2)?.sampling, { applied: false }, 'Jira unsampled');
  eq(2, 'FR-26', notices(gen(2, json({ 'bad\n': { child: 1 }, keep: 2 }))), [notice('06', ['#/bad\n'])], 'bad name removes subtree');
  refused(2, 'FR-31', gen(2, '{}'), 'E05', 'empty object');
  // FR-22 has no escaped whitespace or percent in the Jira fixture.
  eq(2, 'FR-22', attribute(gen(2, '{"a%b":1}'), 'a%b')?.id, 'att:#/a%25b', 'percent ID escape');

  // T-3: record-set selection and envelope accounting.
  for (const [s, format, language, expression, id, count] of [
    ['a,b\n1,2\n3,4\n', 'csv', 'rows', '*', '#', 2],
    ['[{"a":1},{"a":2}]', 'json', 'jsonpath', '$[*]', '#', 2],
    ['{"total":2,"issues":[{"a":1},{"a":2}]}', 'json', 'jsonpath', '$.issues[*]', '#/issues/[]', 2],
    ['{"a":1,"nested":{"b":2}}', 'json', 'jsonpath', '$', '#', 1],
    ['[null,{"a":1}]', 'json', 'jsonpath', '$[*]', '#', 1],
  ]) {
    const r = gen(3, s, {}, format, expression);
    ready(3, r, expression);
    loc(3, 'FR-10 FR-11 FR-12 FR-14', r, language, expression, expression);
    eq(3, 'FR-17 FR-18 FR-52', [ext(r)?.recordNode, attrs(r)[0]?.evidence?.sampleSize], [id, count], `${s}: record node and non-null count`);
  }
  const tie = '{"z":[{"a":1}],"a":[{"b":2}]}';
  const largest = '{"z":[{"a":1}],"a":[{"b":2},{"b":3}]}';
  for (const [s, chosen, other] of [[tie, 'z', 'a'], [largest, 'a', 'z']]) {
    const r = gen(3, s);
    loc(3, 'FR-12', r, 'jsonpath', `$.${chosen}[*]`, 'largest candidate / first on tie');
    eq(3, 'FR-12 FR-16 FR-63', notices(r), [notice('01', ['#/' + other]), notice('03', ['#/z/[]', '#/a/[]'])], 'all candidates, in CISM order');
  }
  const override = gen(3, largest, { recordSet: '#/z/[]' });
  ready(3, override, 'explicit smaller record set');
  loc(3, 'FR-13 FR-14', override, 'jsonpath', '$.z[*]', 'explicit smaller candidate');
  const rootOverride = gen(3, '{"a":1,"items":[{"id":2}]}', { recordSet: '#' });
  loc(3, 'FR-13 FR-14', rootOverride, 'jsonpath', '$', 'explicit root');
  for (const id of ['#/absent', '#/z', '#/z/[]/a']) refused(3, 'FR-13', gen(3, tie, { recordSet: id }), 'E04', id);
  refused(3, 'FR-13', gen(3, '[{"id":1,"u":2},{"id":2,"u":{"a":1}}]', { recordSet: '#/u/|1' }), 'E04', 'union members are not reachable');
  refused(3, 'FR-13', gen(3, 'a,b\n1,2\n', { recordSet: '#' }, 'csv'), 'E04', 'CSV override');
  refused(3, 'FR-11', gen(3, '42', {}, 'json'), 'E03', 'scalar JSON root');
  refused(3, 'FR-11', gen(3, '[1,2]'), 'E03', 'primitive array root');
  const invalidRoot = infer('[1,2]'); invalidRoot.inputSource = 'csv'; invalidRoot.csv = infer('a,b\n1,2\n', 'csv').csv;
  refused(3, 'FR-10', invoke(3, 'generate', [invalidRoot, context('[1,2]')], 'nonobject CSV'), 'E03', 'nonobject CSV root');
  const countBad = infer('[{"a":1}]'); countBad.sampling.sampleSize = 2;
  refused(3, 'FR-18', invoke(3, 'generate', [countBad, context('[{"a":1}]')], 'root count mismatch'), 'E01', 'root count mismatch');
  const deep = '{"before":0,"payload":{"prior":0,"items":[{"id":1,"detail":{"records":[{"v":2}],"tail":3},"after":4}],"next":"n"},"last":5}';
  const dr = gen(3, deep, { recordSet: '#/payload/items/[]/detail/records/[]' });
  ready(3, dr, 'deep record set');
  loc(3, 'FR-14 FR-15', dr, 'jsonpath', '$.payload.items[*].detail.records[*]', 'deep locator');
  const off = ['#/before', '#/payload/prior', '#/payload/items/[]/id', '#/payload/items/[]/detail/tail', '#/payload/items/[]/after', '#/payload/next', '#/last'];
  eq(3, 'FR-16 FR-63', notices(dr), [notice('01', off)], 'off-path at every depth, CISM depth-first order');
  omissions(3, dr, off, 'deep envelope extension');
  const nested = gen(3, '[{"a b":{"rows":[{"v":1}]}}]', { recordSet: '#/a b/rows/[]' });
  loc(3, 'FR-14 FR-15', nested, 'jsonpath', "$[*]['a b'].rows[*]", 'root array and quoted property');
  const pct = '{"a%b":[{"v":1}],"c":[{"v":2},{"v":3}]}';
  const pr = gen(3, pct);
  eq(3, 'FR-12 FR-57', notices(pr), [notice('01', ['#/a%25b']), notice('03', ['#/a%25b/[]', '#/c/[]'])], 'N03 exposes written IDs');
  const copied = pr?.notices?.find(n => n.code === 'NSC-GEN-N03')?.items?.[0];
  const roundTrip = gen(3, pct, { recordSet: copied });
  ready(3, roundTrip, 'written identifier round trip');
  loc(3, 'FR-13 FR-15', roundTrip, 'jsonpath', "$['a%b'][*]", 'copied N03 item selects percent path');
  eq(3, 'FR-57', ext(roundTrip)?.recordNode, '#/a%25b/[]', 'recordNode written form');
  refused(3, 'FR-13', gen(3, pct, { recordSet: '#/a%b/[]' }), 'E04', 'raw percent ID');

  // T-4: all mapping rows (including every primitive kind and structure-list subtype).
  const mapping = [
    { s: 'zip', i: 1, d: 1.25, b: true, nil: null, obj: { child: 2, nil: null }, empty: {}, list: [1,2], emptyList: [], nullList: [null], objects: [{x:1}], arrays: [[1]], mixed: [1,{x:1}], u: 1 },
    { s: 'zip', i: 2, d: 2.5, b: false, nil: null, obj: { child: 3, nil: null }, empty: {}, list: [3], emptyList: [], nullList: [null], objects: [], arrays: [], mixed: [], u: {x:1} },
  ];
  const m = gen(4, json(mapping)); ready(4, m, 'mapping rows');
  const specs = [ ['s','string',1,'$.s'], ['i','integer',1,'$.i'], ['d','decimal',1,'$.d'], ['b','boolean',1,'$.b'],
    ['obj.child','integer',1,'$.obj.child'], ['list','integer','*','$.list[*]'], ['objects','object','*','$.objects[*]'],
    ['arrays','object','*','$.arrays[*]'], ['mixed','object','*','$.mixed[*]'], ['u','object',1,'$.u'] ];
  eq(4, 'FR-20 FR-23 FR-30', attrs(m).map(a => a.name), specs.map(x => x[0]), 'depth-first attributes, omissions and flattening');
  for (const [name, kind, max, expression] of specs) shape(4, m, name, 'att:#/' + name.replaceAll('.', '/'), expression, kind, max);
  eq(4, 'FR-21 FR-25', [collection(m)?.id, entity(m)?.id, artifact(m)?.id, collection(m)?.discoveryStatus, entity(m)?.discoveryStatus], ['col:#','ent:#','art:source','observed','observed'], 'collection/entity/artifact ids and status');
  eq(4, 'FR-30 FR-63', notices(m), [notice('02', ['#/nil','#/obj/nil','#/empty','#/emptyList','#/nullList']), notice('05', ['#/objects','#/arrays','#/mixed','#/u'])], 'mapping omissions and whole-object notices');
  omissions(4, m, ['#/nil','#/obj/nil','#/empty','#/emptyList','#/nullList'], 'mapping omission order');
  check(4, 'FR-29 FR-33', contract(m) && !Object.hasOwn(contract(m), 'normalization') && !Object.hasOwn(contract(m), '$schema') && !Object.hasOwn(contract(m), 'description') && !Object.hasOwn(artifact(m), 'encoding') && !Object.hasOwn(collection(m), 'name') && attrs(m).every(a => !Object.hasOwn(a,'description') && !Object.hasOwn(a,'normalization')), 'no unspecified members');
  const bad = gen(4, json({ 'bad\t': { x: 1 }, 'has space': 2 }));
  shape(4, bad, 'has space', 'att:#/has%20space', "$['has space']", 'integer', 1);
  eq(4, 'FR-26 FR-30', notices(bad), [notice('06', ['#/bad\t'])], 'unwritable JSON name only');
  refused(4, 'FR-31', gen(4, '{"empty":[],"none":null}'), 'E05', 'no usable attributes');
  const csvMulti = from(4, 'id, body \n1,"one\ntwo\nthree"\n2,"\nword\n"\n3,"x\ry"\n', { name: 'multi.csv' });
  ready(4, csvMulti, 'multiline CSV');
  shape(4, csvMulti, 'body', 'att:#/body', 'body', 'string', 1, 'column');
  eq(4, 'FR-32 FR-52', ext(csvMulti)?.multiline, [{ node: '#/body', attribute: 'att:#/body', count: 2 }], 'LF/CR counted once per value, edges trimmed');
  eq(4, 'FR-32 FR-63', notices(csvMulti), [notice('08', ['#/body'])], 'CSV multiline notice');
  const edgeOnly = from(4, 'id,body\n1,"\nword\n"\n', { name: 'edge.csv' });
  eq(4, 'FR-32 FR-52', [notices(edgeOnly), ext(edgeOnly)?.multiline], [[], []], 'edge-only newlines are trimmed');
  const arrayMulti = gen(4, json([{ a: ['x\ny','z\rq','plain'] }]));
  ready(4, arrayMulti, 'multiline array');
  shape(4, arrayMulti, 'a', 'att:#/a', '$.a[*]', 'string', '*');
  eq(4, 'FR-32 FR-52', ext(arrayMulti)?.multiline, [{ node: '#/a', attribute: 'att:#/a', count: 2 }], 'array multiline count uses item values');
  eq(4, 'FR-32', notices(arrayMulti), [notice('08', ['#/a'])], 'array multiline notice');
  for (const delim of [',',';','\t','|']) {
    const r = from(4, `a${delim}b\n1${delim}2\n3${delim}4\n`, { name: 'dialect.csv' });
    ready(4, r, `detected ${json(delim)}`);
    eq(4, 'FR-34 FR-52', [artifact(r)?.dialect, ext(r)?.delimiterSource], [{ delimiter: delim, quoteChar: '"', headerRows: 1 }, 'detected'], `detected ${json(delim)}`);
    eq(4, 'FR-34', notices(r), [], 'no fallback for detected delimiter');
  }
  for (const s of ['a^b\n1^2\n3^4\n', 'a\n1\n2\n']) {
    const r = from(4, s, { name: 'fallback.csv' }); ready(4, r, 'fallback');
    eq(4, 'FR-34 FR-52', [artifact(r)?.dialect, ext(r)?.delimiterSource], [{ delimiter: ',', quoteChar: '"', headerRows: 1 }, 'fallback'], 'fallback dialect');
    eq(4, 'FR-34 FR-63', notices(r), [notice('09')], 'fallback notice');
    check(4, 'FR-34', attrs(r).length === 1, 'fallback is one column');
  }
  const configured = from(4, 'a;b\n1,2;3,4\n5,6;7,8\n', { name: 'decimal.csv', delimiter: ';' });
  ready(4, configured, 'configured delimiter');
  eq(4, 'FR-34 FR-6 FR-52', [artifact(configured)?.dialect, ext(configured)?.delimiterSource, attrs(configured).map(a => a.name), notices(configured)], [{ delimiter: ';', quoteChar: '"', headerRows: 1 }, 'configured', ['a','b'], []], 'configured semicolon with decimal commas');
  refused(4, 'FR-6 FR-7 FR-34', from(4, 'a,b\n1,2\n', { delimiter: '' }), 'E08', 'empty delimiter');
  const csv = 'a,b\n1,2\n';
  for (const change of [c => delete c.csv, c => delete c.csv.delimiter, c => c.csv.delimiter = '', c => delete c.csv.quoteChar, c => c.csv.quoteChar = '']) {
    const c = infer(csv,'csv'); change(c);
    refused(4, 'FR-34', invoke(4,'generate',[c,context(csv)],'invalid csv metadata'), 'E01', 'missing or empty dialect member');
  }
  for (const s of ['a,a,b\n1,2,3\n', 'a,a,b\n,,3\n']) {
    const r = from(4,s); ready(4,r,'repeated headers');
    eq(4,'FR-35 FR-30',attrs(r).map(a => a.name),['b'],'only b kept');
    eq(4,'FR-35 FR-30 FR-63',notices(r),[notice('10',['#/a','#/a_1'])],'duplicate reason wins over null');
    omissions(4,r,['#/a','#/a_1'],'duplicate omissions');
  }
  const quoted = from(4,'"x,y","x,y"\na,b\nc,d\n');
  refused(4,'FR-31 FR-35',quoted,'E05','all quoted headers duplicated');
  eq(4,'FR-35 FR-62',notices(quoted),[notice('10',['#/x,y','#/x,y_1'])],'both quoted duplicates left out');

  // T-5: literal expected locators and identifiers; no production encoding helper.
  const names = [
    ['a b','a%20b',"$['a b']"], ['a\u00A0b','a%C2%A0b','$.a\u00A0b'],
    ['a\uFEFFb','a%EF%BB%BFb','$.a\uFEFFb'], ['a\u2028b','a%E2%80%A8b','$.a\u2028b'],
    ["a'b","a'b","$['a\\'b']"], ['a"b','a"b',`$['a"b']`],
    ['a\\b','a\\b',"$['a\\\\b']"], ['a/b','a~1b',"$['a/b']"], ['a~b','a~0b',"$['a~b']"],
    ['é','é','$.é'], ['a%b','a%25b',"$['a%b']"],
  ];
  const special = gen(5,json(Object.fromEntries([...names.map(([n])=>[n,1]), ['bad\u0001',null], ['',2], ['a',{'':3}], ['\uD800',4], ['bad\n',{child:5}], ['none%',null]])));
  ready(5,special,'special names');
  for(const [name,id,expression] of names) shape(5,special,name,'att:#/'+id,expression,'integer',1);
  shape(5,special,'a.','att:#/a/',"$.a['']",'integer',1);
  eq(5,'FR-26 FR-30 FR-57 FR-63',notices(special),[notice('02',['#/none%25']),notice('06',['#/bad\u0001','#/','#/%uD800','#/bad\n'])],'one reason, escaped surrogate/percent, no descendants');
  omissions(5,special,['#/bad\u0001','#/','#/%uD800','#/bad\n','#/none%25'],'omissions in source order, no duplicates');
  check(5,'FR-52',new Set(ext(special)?.omitted).size === ext(special)?.omitted?.length,'no duplicate omissions');
  const specialRecord = gen(5,json({'a b%':[{v:1}], 'off%':2, '\uD800':3}));
  ready(5,specialRecord,'record ID and off-path escaping');
  eq(5,'FR-21 FR-22 FR-57',[entity(specialRecord)?.id,collection(specialRecord)?.id,ext(specialRecord)?.recordNode],['ent:#/a%20b%25/[]','col:#/a%20b%25/[]','#/a b%25/[]'],'record ID vs written ID');
  loc(5,'FR-15',specialRecord,'jsonpath',"$['a b%'][*]",'quoted record set');
  eq(5,'FR-57',notices(specialRecord),[notice('01',['#/off%25','#/%uD800'])],'N01 escapes IDs');
  omissions(5,specialRecord,['#/off%25','#/%uD800'],'envelope escapes IDs');
  const multiPct = gen(5,json({'a%':'a\nb'}));
  // FR-57 writes the node id (% as %25); the attribute is an attribute id (FR-21, FR-22), whose % is also %25.
  eq(5,'FR-57 FR-52',[notices(multiPct),ext(multiPct)?.multiline],[[notice('08',['#/a%25'])],[{node:'#/a%25',attribute:'att:#/a%25',count:1}]],'multiline text IDs escaped');
  const multiSpace = gen(5, json({ 'a b': 'x\ny', 'c%d e': ['p\rq'] }));
  eq(5, 'FR-22 FR-52 FR-57', ext(multiSpace)?.multiline, [{ node: '#/a b', attribute: 'att:#/a%20b', count: 1 }, { node: '#/c%25d e', attribute: 'att:#/c%25d%20e', count: 1 }],
    'the node is written by FR-57 (whitespace kept), the attribute is its FR-22 id (whitespace and % encoded)');
  refused(5,'FR-24',from(5,'id,\uD800\n1,x\n'),'E06','surrogate CSV header string');
  const surrogatePath = json({'\uD800':[{id:1}]});
  refused(5,'FR-15',gen(5,surrogatePath),'E04','automatic surrogate path');
  refused(5,'FR-13 FR-15',gen(5,surrogatePath,{recordSet:'#/%uD800/[]'}),'E04','written surrogate path');
  refused(5,'FR-2 FR-9 FR-13',gen(5,surrogatePath,{recordSet:'#/\uD800/[]'}),'E02','raw surrogate context');
  refused(5,'FR-15',gen(5,json({'bad\n':[{id:1}]})),'E04','control character path');

  // T-6: identity is mechanical, not inferred from the name or uniqueness of values.
  const base = '[{"first":"x","id":7},{"first":"x","id":7}]';
  const provisional = {strategy:'provisional',components:['att:#/first']};
  const d = gen(6,base); ready(6,d,'default identity');
  eq(6,'FR-40',entity(d)?.identity,provisional,'first eligible attribute, not id');
  const after = gen(6,'[{"components":[{"id":1}],"n":2,"other":3}]'); ready(6,after,'skip object kind');
  eq(6,'FR-40',entity(after)?.identity,{strategy:'provisional',components:['att:#/n']},'first non-object');
  const onlyObjects = '[{"components":[{"id":1}]}]';
  refused(6,'FR-40',gen(6,onlyObjects),'E09','all object attributes');
  for(const [s,key,label] of [[base,'missing','no name match'],['{"a.b":3,"a":{"b":"x"}}','a.b','duplicate name'],['[{"id":[1],"n":2}]','id','max star'],['[{"u":1,"id":2},{"u":{"v":1},"id":3}]','u','object kind max one'],['[{"id":1,"n":2},{"n":3}]','id','not present in every record'],['[{"id":null,"n":2},{"id":3,"n":4}]','id','null observed'],[onlyObjects,'components','all object with key']])
    refused(6,'FR-41',gen(6,s,{key}),'E07',label);
  for(const by of [undefined,'architect']) {
    const r = gen(6,base,{key:'id',...(by?{decidedBy:by}:{})}); ready(6,r,'valid explicit nonunique key');
    eq(6,'FR-42',entity(r)?.identity,{strategy:'direct',components:['att:#/id'],collisionPolicy:'error'},'direct key');
    eq(6,'FR-42',attribute(r,'id')?.value?.cardinality,{min:1,max:1},'key cardinality');
    eq(6,'FR-42',attribute(r,'id')?.absence,{missing:'error',null:'error',emptyString:'error',emptyArray:'not-applicable'},'key absence');
    eq(6,'FR-42',attribute(r,'first')?.value?.cardinality,{min:0,max:1},'other attribute unchanged');
    eq(6,'FR-43',contract(r)?.provenance?.decisions,[{target:'/entities/0/identity',outcome:'overridden',proposed:provisional,by:by??'caller',at:AT}],'decision entry');
    check(6,'FR-43',contract(r)?.provenance?.decisions?.[0]?.target === '/entities/0/identity' && entity(r)?.identity != null && !codes(verify(r))?.includes('NSC-R17'),'decision target resolves');
  }

  // T-7: edge occurrence and value count are distinct, null is present.
  const ev = gen(7,json([{p:{x:1},a:[1,null,2],m:1,o:[{x:1}],u:1},{p:null,a:[],m:1.5,o:[],u:{x:1}},{p:{x:null},a:[3],m:'s',o:[{x:2}]}]));
  ready(7,ev,'evidence');
  evidence(7,ev,'p.x',{sampleSize:3,occurrences:2,observedValueCount:2,typeDistribution:{integer:1,null:1}});
  evidence(7,ev,'a',{sampleSize:3,occurrences:3,observedValueCount:4,typeDistribution:{integer:3,null:1}});
  evidence(7,ev,'m',{sampleSize:3,occurrences:3,observedValueCount:3,typeDistribution:{integer:1,number:1,string:1}});
  evidence(7,ev,'o',{sampleSize:3,occurrences:3,observedValueCount:2});
  evidence(7,ev,'u',{sampleSize:3,occurrences:2});
  eq(7,'FR-30 FR-51',notices(ev),[notice('04',['#/m']),notice('05',['#/o','#/u'])],'mixed primitive and whole-object notices');
  check(7,'FR-50 FR-51',!codes(ev?.report)?.includes('NSC-R20') && !codes(verify(ev))?.includes('NSC-R20'),'no evidence diagnostic');

  // T-8: sampling units and complete source digest, not BIBSS's prefix hash.
  const big = 'id,value\n' + Array.from({length:3840},(_,i)=>`${i},x${i}\n`).join('');
  const all = from(8,big,{name:'big.csv'}); ready(8,all,'default full inference');
  eq(8,'FR-6 FR-18 FR-52 FR-53',ext(all)?.sampling,{applied:false},'sampling disabled');
  eq(8,'FR-6 FR-18',attribute(all,'id')?.evidence,{sampleSize:3840,occurrences:3840,observedValueCount:3840,typeDistribution:{integer:3840}},'all 3840 rows');
  const sampled = from(8,big,{name:'big.csv',sample:true}); ready(8,sampled,'sampled CSV');
  eq(8,'FR-6 FR-18 FR-52 FR-53',ext(sampled)?.sampling,{applied:true,inputRootValues:3840,sampledRootValues:2000,sampledRecords:2000},'sampled CSV counts');
  eq(8,'FR-53 FR-63',notices(sampled),[notice('07')],'sampling notice without items');
  eq(8,'FR-5', [artifact(all)?.sha256,artifact(sampled)?.sha256], [sha256Hex(bytes(big)),sha256Hex(bytes(big))],'digest complete source in both cases');
  const parents = json(Array.from({length:2001},(_,i)=>({children:[{id:2*i},{id:2*i+1}]})));
  const children = from(8,parents,{sample:true,recordSet:'#/children/[]'}); ready(8,children,'sampled nested record set');
  eq(8,'FR-6 FR-52 FR-53',ext(children)?.sampling,{applied:true,inputRootValues:2001,sampledRootValues:2000,sampledRecords:4000},'root values vs child records');
  eq(8,'FR-53',notices(children),[notice('07')],'nested sampling notice');
  eq(8,'FR-50 FR-53',attribute(children,'id')?.evidence?.sampleSize,4000,'child evidence population');

  // T-9: purity, canonical bytes, metadata independence and serialized CISM.
  const freeze = v => { if(v && typeof v==='object' && !Object.isFrozen(v)) { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
  for(const [input,name,format] of [[teams,'teams.csv','csv'],[jira,'jira-search.json','json']]) {
    const c = infer(decoder.decode(input),format); const ctx = context(input,name);
    const original = structuredClone(c); const originalContext = structuredClone(ctx);
    freeze(c); freeze(ctx);
    const x = invoke(9,'generate',[c,ctx],name+' frozen'); const y = invoke(9,'generate',[c,ctx],name+' repeat');
    ready(9,x,name+' frozen'); ready(9,y,name+' repeat');
    eq(9,'FR-1',c,original,name+' CISM unchanged'); eq(9,'FR-1',ctx,originalContext,name+' context unchanged');
    if(contract(x) && contract(y)) check(9,'FR-55',NSCGen.serialize(contract(x)) === NSCGen.serialize(contract(y)) && NSCGen.serialize(contract(x)) === canonicalize(contract(x)),name+' identical canonical bytes');
    const altered = {...original,generatedAt:'1900-01-01T00:00:00Z',config:{sampleSize:1},inputHash:'f'.repeat(64)};
    const z = invoke(9,'generate',[altered,ctx],name+' metadata');
    eq(9,'FR-56',contract(z),contract(x),name+' metadata-independent contract');
    eq(9,'FR-56',notices(z),notices(x),name+' metadata-independent notice codes/items');
    // §12.1 excludes message wording from acceptance expectations.
    const reportWithoutMessages = report => report && ({ ...report,
      diagnostics: report.diagnostics?.map(({ message, ...diagnostic }) => diagnostic) });
    eq(9,'FR-56',reportWithoutMessages(z?.report),reportWithoutMessages(x?.report),name+' metadata-independent report excluding message text');
    const adapter = JSON.parse(JSON.stringify(BIBSS.project(c,'cism')));
    const p = invoke(9,'generate',[adapter,ctx],name+' adapter'); ready(9,p,name+' adapter');
    eq(9,'FR-3 FR-55',contract(p),contract(x),name+' adapter equals infer form');
    eq(9,'FR-55',notices(p),notices(x),name+' adapter notices');
  }

  // T-10: error taxonomy, date boundaries and ordered refusal.
  const plain = '[{"a":1}]'; const good = infer(plain); const ctx = context(plain);
  const call = (c,k,label) => invoke(10,'generate',[c,k],label);
  for(const c of [null,42,{}, {...good,version:'1.6'}, {...good,version:'1.8'}, {...good,root:null}, {...good,inputSource:undefined}, {...good,sampling:undefined}])
    refused(10,'FR-3',call(c,ctx,'invalid CISM'),'E01','invalid CISM');
  for(const k of [null,[],{}, {...ctx,name:''}, {...ctx,sha256:'A'.repeat(64)}, {...ctx,sha256:'f'.repeat(63)}, {...ctx,system:1}, {...ctx,key:''}, {...ctx,contractId:'no-colon'}, {...ctx,name:'\uD800'}])
    refused(10,'FR-2',call(good,k,'invalid context'),'E02','invalid context');
  for(const dt of ['2026-13-01T00:00:00Z','2026-00-01T00:00:00Z','2026-04-31T00:00:00Z','2026-02-29T00:00:00Z','1900-02-29T00:00:00Z','2026-01-00T00:00:00Z','2026-01-01T24:00:00Z','2026-01-01T00:60:00Z','2026-01-01T00:00:61Z','2026-01-01T00:00:00+24:00','2026-01-01T00:00:00+12:60','2026-01-01t00:00:00z','2026-01-01T00:00:00','2026-01-01'])
    refused(10,'FR-2',call(good,{...ctx,generatedAt:dt},dt),'E02',dt);
  for(const dt of ['2024-02-29T00:00:00Z','2000-02-29T23:59:59.123Z','2026-01-01T23:59:60Z','2026-01-01T00:00:00+23:59','2026-01-01T00:00:00-23:59']) {
    const r=call(good,{...ctx,generatedAt:dt},dt); ready(10,r,dt);
    eq(10,'FR-2 FR-54',contract(r)?.provenance?.generatedAt,dt,'accepted date preserved');
  }
  refused(10,'FR-11',gen(10,'[1]'),'E03','nonobject root');
  refused(10,'FR-13',gen(10,plain,{recordSet:'#/absent'}),'E04','missing record set');
  refused(10,'FR-31',gen(10,'[{}]'),'E05','empty record');
  refused(10,'FR-24',from(10,'a,\n1,2\n'),'E06','empty CSV header');
  refused(10,'FR-41',gen(10,plain,{key:'absent'}),'E07','missing key');
  const malformed = '{"broken":'; const err = from(10,malformed);
  refused(10,'FR-7',err,'E08','BIBSS parse error');
  eq(10,'FR-7',err?.bibssDiagnostics?.map(d=>d.code),BIBSS.infer(malformed,{sampleSize:Number.MAX_SAFE_INTEGER}).diagnostics.map(d=>d.code),'BIBSS error diagnostics');
  const fallback = from(10,'a\n1\n'); ready(10,fallback,'BIBSS warning');
  eq(10,'FR-7',fallback?.bibssDiagnostics?.map(d=>d.code),['BIBSS-010'],'BIBSS warning passed through');
  refused(10,'FR-40',gen(10,'[{"a":[{"id":1}]}]'),'E09','all object kind');
  // Impossible BIBSS evidence, but a CISM satisfying FR-3/18. FR-50 requires
  // transcription; NSC-R20 must cause FR-61 exit-check refusal rather than acceptance.
  const inconsistent = structuredClone(good); inconsistent.root.properties[0].occurrences = 2;
  const exitFailure = call(inconsistent,ctx,'invalid evidence');
  refused(10,'FR-61',exitFailure,'E99','exit check fails');
  check(10,'FR-61 FR-62',exitFailure?.report?.valid===false && codes(exitFailure.report)?.includes('NSC-R20'),'exit report attached');
  ready(10,from(10,plain,{sample:true}),'sample option removed from context');
  const custom = from(10,plain,{name:'custom.json',system:'system',contractId:'custom:contract',entityName:'thing'}); ready(10,custom,'context overrides');
  eq(10,'FR-2 FR-5 FR-54',[contract(custom)?.contractId,contract(custom)?.source?.system,entity(custom)?.name,artifact(custom)?.name],['custom:contract','system','thing','custom.json'],'context overrides preserved');
  for(const [c,k,code,label] of [[null,{},'E02','context before CISM'],[{...good,version:'1.6'},{...ctx,recordSet:'absent'},'E01','CISM before record set'],[infer('[{}]'),{...ctx,recordSet:'absent',key:'absent'},'E04','record set before attributes and identity'],[infer('[{}]'),{...ctx,key:'absent'},'E05','attributes before key'],[infer('a,\n1,2\n','csv'),{...ctx,key:'absent'},'E06','header before key'],[infer('[{"a":[{"v":1}]}]'),{...ctx,key:'absent'},'E07','key before provisional refusal']])
    refused(10,'FR-9',call(c,k,label),code,label);
  const hostile = {get name(){throw new Error('hostile accessor');}};
  const cyclic = {}; cyclic.self=cyclic;
  const cyclicCism = structuredClone(good); cyclicCism.root.properties[0].target=cyclicCism.root;
  for(const [fn,args,label] of [['generate',[null,null],'null'],['generate',[[],[]],'arrays'],['generate',[good,hostile],'accessor context'],['generate',[cyclic,ctx],'cycle'],['generate',[cyclicCism,ctx],'cycle in node'],['generate',[{get version(){throw Error('hostile');}},ctx],'accessor CISM'],['fromSource',[null,null],'null source'],['fromSource',[[],[]],'array source'],['fromSource',[plain,hostile],'accessor options'],['fromSource',[cyclic,cyclic],'cycles']]) {
    const r=invoke(10,fn,args,label);
    check(10,'FR-8',r !== null && typeof r === 'object' && typeof r.ok === 'boolean',`${fn} ${label}: returns without throwing`);
  }

  // T-11: fixed-seed stratified generator. Every first-member mapping row is
  // represented. Outcome classes are prescribed by §6/7/9, not by a trial run.
  let state=0x6d2b79f5;
  const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0;};
  const n=()=>1+rand()%999;
  const two=(a,b=a)=>json([{first:a,keep:n()},{first:b,keep:n()}]);
  const classes=[
    ['primitive-string','ready',()=>two('v'+n(),'w'+n())], ['primitive-integer','ready',()=>two(n(),n())],
    ['primitive-number','ready',()=>two(n()+0.25,n()+0.5)], ['primitive-boolean','ready',()=>two(!!(rand()%2),!!(rand()%2))],
    ['always-null','ready',()=>two(null)], ['object-properties','ready',()=>two({inner:n()},{inner:n()})],
    ['empty-object','ready',()=>two({})], ['primitive-array','ready',()=>two([n(),null],[n()])],
    ['empty-array','ready',()=>two([])], ['null-array','ready',()=>two([null])],
    ['object-array','ready',()=>two([{v:n()}],[{v:n()}])], ['array-array','ready',()=>two([[n()]],[[n()]])],
    ['mixed-structure-array','ready',()=>two([n(),{v:n()}],[n()])], ['union','ready',()=>two({v:n()},n())],
    ['mixed-primitive','ready',()=>two(n(),'x'+n())],
    ['csv-primitives','ready',()=>`a,b\n${n()},v${n()}\n${n()},v${n()}\n`],
    ['csv-multiline','ready',()=>`first,id\n"a${n()}\nb${n()}",${n()}\n`],
    ['csv-duplicate','ready',()=>`a,a,b\n${n()},${n()},${n()}\n`],
    ['json-envelope','ready',()=>json({count:1,rows:[{first:n()}]})],
    ['bad-root','E03',()=>json([n(),n()])], ['no-values','E05',()=>json([{first:null,empty:[]}])],
    ['csv-empty-header','E06',()=>`a,\n${n()},${n()}\n`], ['objects-only','E09',()=>json([{first:[{id:n()}]}])],
    ['union-only','E09',()=>json([{first:{v:n()}},{first:n()}])], ['csv-all-duplicate','E05',()=>`a,a\n${n()},${n()}\n`],
  ];
  // The inputs are drawn first, in the same order, so T-19 can reuse the first 100 of them.
  const t11=[];
  for(let i=0;i<500;i++) { const [name,expected,make]=classes[i%classes.length]; t11.push({name,expected,s:make(),label:`${name} case ${i+1}`}); }
  for(const {expected,s,label} of t11) {
    const r=from(11,s,{},label);
    if(expected==='ready') ready(11,r,label);
    else refused(11,'FR-60 FR-61',r,expected,label);
    check(11,'FR-61',r?.error?.code!=='NSC-GEN-E99',label+': never E99');
  }

  // T-12: empirical locator/evidence cross-check against the original raw fixtures.
  const jc=from(12,jira,{name:'jira-search.json'}); ready(12,jc,'Jira locator audit');
  try {
    const rows=evaluate(collection(jc)?.locator?.expression,JSON.parse(decoder.decode(jira)));
    check(12,'FR-24 FR-50',rows.length===2,'Jira collection selects both source records');
    check(12,'FR-24',attrs(jc).length===5,'all five Jira attributes audited');
    for(const a of attrs(jc)) {
      const expr=a.source?.locator?.expression;
      check(12,'FR-24 FR-50',a.source?.locator?.language==='jsonpath' && rows.filter(r=>isPresent(expr,r)).length===a.evidence?.occurrences,`${a.name}: JSON member present in stated number of records`);
    }
  } catch { check(12,'FR-24 FR-50',false,'Jira locators must evaluate'); }
  const tc=from(12,teams,{name:'teams.csv'}); ready(12,tc,'Teams locator audit');
  const parsed=Papa.parse(decoder.decode(teams),{delimiter:',',quoteChar:'"',skipEmptyLines:true}).data;
  const headers=parsed[0].map(h=>h.trim()); const rows=parsed.slice(1);
  check(12,'FR-24 FR-50',rows.length===3 && collection(tc)?.locator?.language==='rows' && collection(tc)?.locator?.expression==='*','CSV selects three rows');
  check(12,'FR-24',attrs(tc).length===4,'all four CSV attributes audited');
  for(const a of attrs(tc)) {
    const expr=a.source?.locator?.expression; const column=headers.indexOf(expr);
    check(12,'FR-24 FR-50',a.source?.locator?.language==='column' && column>=0 && headers.lastIndexOf(expr)===column && rows.filter(r=>column<r.length).length===a.evidence?.occurrences,`${a.name}: CSV header and occurrence count (empty cell present)`);
  }

  // ---- v0.5: Annex D (§19). Shared by T-12 (extended), T-19, T-23 and T-24. ----
  const customersC = JSON.parse(decoder.decode(fixture('customers.contract.json')));
  const accountsC = JSON.parse(decoder.decode(fixture('accounts.contract.json')));
  const ordersRefs = JSON.parse(decoder.decode(fixture('orders.references.json')));
  const linesRefs = JSON.parse(decoder.decode(fixture('lines.references.json')));
  const ANNEX_D = {
    'customers.csv': { key: 'Customer ID', entityName: 'customer', contractId: 'nsc:example:customers' },
    'orders.csv': { key: 'Order ID', entityName: 'order', contractId: 'nsc:example:orders', references: ordersRefs, targets: [customersC] },
    'lines.csv': { key: 'Line ID', entityName: 'line', contractId: 'nsc:example:lines', references: linesRefs, targets: [accountsC] },
  };
  const annexD = (g, file, extra = {}) => from(g, fixture(file), { name: file, ...ANNEX_D[file], ...extra }, file);
  // T-12 (v0.5): orders.csv and lines.csv with their declarations. Each attribute that has a source is checked;
  // an attribute with no source, which only FR-104's match form writes, is not.
  for (const [file, audited, unchecked] of [['orders.csv', 3, []], ['lines.csv', 4, ['att:account']]]) {
    const r = annexD(12, file);
    readyWith(12, r, ANNEX_D[file].targets, `${file} locator audit`);
    const table = Papa.parse(decoder.decode(fixture(file)), { delimiter: ',', quoteChar: '"', skipEmptyLines: true }).data;
    const head = table[0].map(h => h.trim()), body = table.slice(1);
    const sourced = attrs(r).filter(a => a.source);
    check(12, 'FR-24', sourced.length === audited, `${file}: all ${audited} attributes with a source audited`);
    eq(12, 'FR-24 FR-104', attrs(r).filter(a => !a.source).map(a => [a.id, Object.hasOwn(a, 'evidence')]), unchecked.map(id => [id, false]), `${file}: the attributes with no source, and no evidence, are not checked`);
    for (const a of sourced) {
      const expr = a.source.locator.expression, column = head.indexOf(expr);
      check(12, 'FR-24 FR-50', a.source.locator.language === 'column' && column >= 0 && head.lastIndexOf(expr) === column && body.filter(x => column < x.length).length === a.evidence?.occurrences,
        `${file}: ${a.name}: CSV header and occurrence count`);
    }
  }

  // ---- v0.4: declared entities (§6.2). Helpers shared by T-12 (extended) and T-15 to T-20. ----
  const usersBytes = fixture('jira-users.json');
  const collisionBytes = fixture('jira-users-collision.json');
  const usersDecl = JSON.parse(decoder.decode(fixture('jira-users.entities.json')));
  const searchDecl = JSON.parse(decoder.decode(fixture('jira-search.entities.json')));
  const usersContract = JSON.parse(decoder.decode(fixture('jira-users.contract.json')));
  const ISSUES = '#/issues/[]', FIELDS = ISSUES + '/fields', ASSIGNEE = FIELDS + '/assignee', REPORTER = FIELDS + '/reporter';
  const entityOf = (r, id) => contract(r)?.entities?.find(e => e.id === id);
  const attrOf = (r, entityId, name) => entityOf(r, entityId)?.attributes?.find(a => a.name === name);
  const decl = (paths, key = 'id', id = 'thing') => [{ id, key, paths }];
  const KEY_ABSENCE = { missing: 'error', null: 'error', emptyString: 'error', emptyArray: 'not-applicable' };
  const RECORD_ABSENCE = { missing: 'no-observation', null: 'no-value', emptyString: 'no-value', emptyArray: 'not-applicable' };
  const declaredAbsence = max => ({ missing: 'no-observation', null: 'no-observation', emptyString: 'no-value', emptyArray: max === '*' ? 'no-value' : 'not-applicable' });
  const allIds = r => { const c = contract(r); return c ? [...c.source.artifacts.map(a => a.id), ...c.collections.map(k => k.id),
    ...c.entities.flatMap(e => [e.id, ...e.attributes.map(a => a.id)])] : []; };
  // T-12 for any contract (§12.2, paragraph after the table): the record entity as before; each declared
  // entity in four steps; each reference against the key its target collection selects in the same record.
  const audit = (g, r, data, label) => {
    const c = contract(r);
    if (!c) { check(g, 'FR-24 FR-50', false, `${label}: a contract to audit`); return; }
    try {
      const [recordCollection] = c.collections, [recordEntity] = c.entities;
      check(g, 'FR-98', recordCollection.entity === recordEntity.id, `${label}: the record collection and entity come first`);
      const records = evaluate(recordCollection.locator.expression, data).filter(x => x !== null);
      for (const a of recordEntity.attributes) {
        const expr = a.source.locator.expression;
        check(g, 'FR-24 FR-50', a.evidence.sampleSize === records.length && records.filter(x => isPresent(expr, x)).length === a.evidence.occurrences,
          `${label}: record attribute ${a.name} present in the stated number of records`);
      }
      for (const e of c.entities.slice(1)) {
        const collections = c.collections.filter(k => k.entity === e.id);
        check(g, 'FR-95', collections.length > 0 && collections.every(k => k.locator.language === 'jsonpath'), `${label}: ${e.id} has jsonpath collections`);
        // 1. Concatenate the matches of all the entity's collections; an object selected twice counts twice.
        const selected = collections.flatMap(k => evaluate(k.locator.expression, data));
        // 2. Leave out every null a collection selects: under D22 a null is not a match, and it is counted nowhere.
        const matches = selected.filter(m => m !== null);
        check(g, 'FR-92', matches.every(m => typeof m === 'object' && !Array.isArray(m)), `${label}: ${e.id} collections select objects or null, nothing else`);
        for (const a of e.attributes) {
          const expr = a.source.locator.expression;
          // 3. sampleSize is the number of combined matches. 4. occurrences counts the combined matches holding the member.
          check(g, 'FR-96 FR-50', a.evidence.sampleSize === matches.length, `${label}: ${a.id} sampleSize is the ${matches.length} combined matches`);
          check(g, 'FR-96 FR-24 FR-50', matches.filter(m => isPresent(expr, m)).length === a.evidence.occurrences, `${label}: ${a.id} present in the stated number of combined matches`);
        }
      }
      const prefix = recordCollection.locator.expression;
      for (const a of recordEntity.attributes.filter(x => x.value?.kind === 'reference')) {
        const target = c.entities.find(e => e.id === a.value.targetEntity);
        const at = c.collections.find(k => k.id === 'col:' + a.id.slice(4));
        const keyAttr = target?.attributes?.find(x => x.id === target.identity?.components?.[0]);
        let ok = !!(target && at && keyAttr) && at.entity === target.id && at.locator.expression.startsWith(prefix);
        const below = ok ? '$' + at.locator.expression.slice(prefix.length) : '$';
        for (const rec of records) {
          if (!ok) break;
          // The key of each match; a null the collection selects is no match and has no key (D22, FR-94).
          const found = evaluate(below, rec), want = found.filter(o => o !== null).flatMap(o => evaluate(keyAttr.source.locator.expression, o));
          ok = same(evaluate(a.source.locator.expression, rec), want) && (found.some(o => o !== null) || !isPresent(a.source.locator.expression, rec));
        }
        check(g, 'FR-94 FR-95', ok, `${label}: reference ${a.name} selects, in each record, the key its target collection selects there, and nothing where it selects a null or nothing`);
      }
    } catch { check(g, 'FR-24 FR-50', false, `${label}: locators must evaluate`); }
  };

  // T-12 (v0.4): the declared-entity audit on Annex C.
  const usersData = JSON.parse(decoder.decode(usersBytes));
  const uc = from(12, usersBytes, { name: 'jira-users.json', entityName: 'issue', entities: usersDecl }, 'Annex C audit');
  ready(12, uc, 'Annex C locator audit');
  audit(12, uc, usersData, 'jira-users.json');
  check(12, 'FR-96', entityOf(uc, 'ent:user')?.attributes?.length === 3 && entityOf(uc, 'ent:user').attributes.every(a => a.evidence?.sampleSize === 6),
    'Annex C: every User attribute has sampleSize 6, the combined matches');
  try {
    eq(12, 'FR-95', [ASSIGNEE, REPORTER].map(p => evaluate(contract(uc)?.collections?.find(k => k.id === 'col:' + p)?.locator?.expression, usersData).length), [3, 3],
      'Annex C: each User collection selects its 3 objects');
  } catch { check(12, 'FR-95', false, 'Annex C: User collections must evaluate'); }

  // T-12 (v0.4.1): jira-search.json with jira-search.entities.json. The assignee collection selects one object and
  // one null; the null is not a match (D22), so the User's sampleSize is 1 and the reference is present in 1 of 2.
  const searchData = JSON.parse(decoder.decode(jira));
  const sc12 = from(12, jira, { name: 'jira-search.json', entities: searchDecl }, 'Annex B declared audit');
  ready(12, sc12, 'jira-search.json with its declaration');
  audit(12, sc12, searchData, 'jira-search.json with its declaration');
  try {
    eq(12, 'FR-92 FR-95', evaluate(contract(sc12)?.collections?.find(k => k.id === 'col:' + ASSIGNEE)?.locator?.expression, searchData), [{ accountId: 'u1' }, null],
      'jira-search.json: the assignee collection selects one object and one null');
  } catch { check(12, 'FR-95', false, 'jira-search.json: the assignee collection must evaluate'); }
  eq(12, 'FR-92 FR-96', entityOf(sc12, 'ent:user')?.attributes?.map(a => [a.id, a.evidence?.sampleSize, a.evidence?.occurrences]), [['att:user/accountId', 1, 1]],
    'jira-search.json: the User\'s one attribute counts one match');
  eq(12, 'FR-94', [attrOf(sc12, 'ent:' + ISSUES, 'fields.assignee')?.evidence?.sampleSize, attrOf(sc12, 'ent:' + ISSUES, 'fields.assignee')?.evidence?.occurrences], [2, 1],
    'jira-search.json: the reference is present in 1 of 2 records');
  try {
    const refLocator = attrOf(sc12, 'ent:' + ISSUES, 'fields.assignee')?.source?.locator?.expression;
    eq(12, 'FR-94', searchData.issues.map(rec => evaluate(refLocator, rec)), [['u1'], []], 'the second issue\'s reference locator steps through the null and finds the key missing');
  } catch { check(12, 'FR-94', false, 'jira-search.json: the reference locator must evaluate'); }

  // T-15: Annex C gives exactly jira-users.contract.json; the collision fixture its own contract.
  const T15 = 'FR-44 FR-46 FR-94 FR-95 FR-96 FR-97 FR-98';
  const t15 = annex(15, usersBytes, 'jira-users.json', [notice('01', ['#/startAt', '#/total'])], T15, { entityName: 'issue', entities: usersDecl });
  eq(15, 'FR-60 FR-44', t15?.report?.diagnostics?.map(d => [d.code, d.path]), [['NSC-A05', '/entities/0/identity']], 'the sole advisory is on the issue identity; the User identity draws none');
  const viaGenerate = invoke(15, 'generate', [infer(decoder.decode(usersBytes)), { ...context(usersBytes, 'jira-users.json'), entityName: 'issue', entities: usersDecl }], 'Annex C generate');
  eq(15, 'FR-5', contract(viaGenerate), usersContract, 'generate on the CISM gives the same contract');
  eq(15, 'FR-95 FR-98', contract(t15)?.entities?.map(e => [e.id, e.name, e.discoveryStatus]), [['ent:#/issues/[]', 'issue', 'observed'], ['ent:user', 'User', 'observed']], 'two entities, the record entity first');
  eq(15, 'FR-95 FR-98', contract(t15)?.collections?.map(k => [k.id, k.entity, k.artifact, k.discoveryStatus, k.locator]),
    [[ISSUES, 'ent:#/issues/[]', '$.issues[*]'], [ASSIGNEE, 'ent:user', '$.issues[*].fields.assignee'], [REPORTER, 'ent:user', '$.issues[*].fields.reporter']]
      .map(([id, entity, expression]) => ['col:' + id, entity, 'art:source', 'observed', { language: 'jsonpath', expression, confidence: 'observed' }]), 'three collections, in order');
  eq(15, 'FR-94', attrs(t15).map(a => a.name), ['key', 'fields.summary', 'fields.assignee', 'fields.reporter'], 'one reference in place of each declared object\'s flattened members');
  eq(15, 'FR-94', attrs(t15).filter(a => a.value?.kind === 'reference').map(a => ({ id: a.id, name: a.name, discoveryStatus: a.discoveryStatus, source: a.source, value: a.value, absence: a.absence, evidence: a.evidence })),
    ['assignee', 'reporter'].map(m => ({ id: `att:${FIELDS}/${m}`, name: `fields.${m}`, discoveryStatus: 'observed',
      source: { locator: { language: 'jsonpath', expression: `$.fields.${m}.accountId`, confidence: 'observed' } },
      value: { kind: 'reference', cardinality: { min: 0, max: 1 }, targetEntity: 'ent:user', containment: 'referenced' },
      absence: RECORD_ABSENCE, evidence: { sampleSize: 3, occurrences: 3, observedValueCount: 3, typeDistribution: { string: 3 } } })),
    'two references to ent:user located at accountId, with the key\'s counts');
  const user15 = entityOf(t15, 'ent:user');
  eq(15, 'FR-44', user15?.identity, { strategy: 'direct', components: ['att:user/accountId'], collisionPolicy: 'error' }, 'User identity direct on att:user/accountId, collisionPolicy error');
  eq(15, 'FR-97', user15 && [user15.attributes[0].id, user15.attributes[0].value?.cardinality, user15.attributes[0].absence], ['att:user/accountId', { min: 1, max: 1 }, KEY_ABSENCE], 'User key 1..1 with absence error');
  eq(15, 'FR-96 FR-97', user15?.attributes?.slice(1).map(a => [a.id, a.value?.cardinality, a.absence]),
    [['att:user/displayName', { min: 0, max: 1 }, declaredAbsence(1)], ['att:user/active', { min: 0, max: 1 }, declaredAbsence(1)]], 'other User attributes optional, null: no-observation');
  eq(15, 'FR-96', user15?.attributes?.map(a => [a.evidence?.sampleSize, a.evidence?.occurrences]), [[6, 6], [6, 5], [6, 1]], 'User evidence sums the two paths');
  const v15 = contract(t15)?.validation;
  check(15, 'FR-98', v15?.failOnUnresolvedReference === false && !Object.hasOwn(v15, 'failOnIdentityCollision'), 'failOnUnresolvedReference false and no failOnIdentityCollision');
  check(15, 'FR-98', contract(t15)?.entities?.length === 2 && contract(t15).entities.every(e => !Object.hasOwn(e, 'constraints')), 'no entity constraints, so no reference-integrity constraint');
  const undeclared = from(15, usersBytes, { name: 'jira-users.json', entityName: 'issue' }, 'Annex C input without declaration');
  ready(15, undeclared, 'Annex C input without declaration');
  const flattened = attrs(undeclared).map(a => a.id).filter(id => id.startsWith(`att:${ASSIGNEE}/`) || id.startsWith(`att:${REPORTER}/`));
  check(15, 'FR-46', flattened.length === 5, 'the same input gives five flattened User members with no declaration');
  eq(15, 'FR-46', contract(t15)?.provenance?.decisions, [{ target: '/entities/1', outcome: 'overridden', proposed: flattened, by: 'caller', at: AT }], 'one decision at /entities/1 proposing exactly those five ids');
  eq(15, 'FR-98', contract(undeclared)?.validation?.failOnUnresolvedReference, true, 'without a declaration failOnUnresolvedReference stays true');
  const keyed15 = from(15, usersBytes, { name: 'jira-users.json', entityName: 'issue', entities: usersDecl, key: 'key', decidedBy: 'architect' }, 'Annex C with a key');
  ready(15, keyed15, 'Annex C with a key');
  eq(15, 'FR-43 FR-46', contract(keyed15)?.provenance?.decisions, [
    { target: '/entities/0/identity', outcome: 'overridden', proposed: { strategy: 'provisional', components: [`att:${ISSUES}/key`] }, by: 'architect', at: AT },
    { target: '/entities/1', outcome: 'overridden', proposed: flattened, by: 'architect', at: AT }], 'the declaration\'s decision follows the key\'s, both by decidedBy');
  const t15c = annex(15, collisionBytes, 'jira-users-collision.json', [notice('01', ['#/startAt', '#/total'])], T15, { entityName: 'issue', entities: usersDecl });
  if (contract(t15) && contract(t15c)) {
    const strip = c => { const x = structuredClone(c); x.contractId = x.source.artifacts[0].name = x.source.artifacts[0].sha256 = x.provenance.contractSha256 = null; return x; };
    eq(15, 'FR-96', strip(contract(t15c)), strip(contract(t15)), 'the collision fixture differs only in name, digest, contractId and contractSha256');
  }

  // T-16: configuration errors, each once, and FR-9's order.
  const no16 = (r, code, label, fr) => refused(16, fr, r, code, label);
  const ok16 = { id: 'user', key: 'accountId', paths: [ASSIGNEE] };
  class Declaration { constructor() { Object.assign(this, ok16); } }
  ready(16, from(16, usersBytes, { entities: [{ ...ok16, id: 'a-b_C9' }] }), 'control: an id with letters, digits, - and _');
  for (const [entities, label] of [
    [{}, 'entities an object'], ['user', 'entities a string'], [null, 'entities null'],
    [[null], 'an element null'], [['user'], 'an element a string'], [[[ASSIGNEE]], 'an element an array'], [[new Declaration()], 'an element a class instance'],
    [[{ ...ok16, extra: 1 }], 'an extra member'],
    [[{ key: 'accountId', paths: [ASSIGNEE] }], 'no id'], [[{ id: 'user', paths: [ASSIGNEE] }], 'no key'], [[{ id: 'user', key: 'accountId' }], 'no paths'],
    ...['', '1user', '_user', 'us er', 'a.b', 'ü', 'user:1'].map(id => [[{ ...ok16, id }], `a bad id ${json(id)}`]),
    [[{ ...ok16, id: 7 }], 'an id not a string'],
    [[ok16, { id: 'user', key: 'accountId', paths: [REPORTER] }], 'a repeated id'],
    [[{ ...ok16, key: '' }], 'an empty key'], [[{ ...ok16, key: 1 }], 'a key not a string'],
    [[{ ...ok16, name: '' }], 'an empty name'], [[{ ...ok16, name: 1 }], 'a name not a string'],
    [[{ ...ok16, paths: [] }], 'paths empty'], [[{ ...ok16, paths: [ASSIGNEE, ASSIGNEE] }], 'paths with a repeat'],
    [[{ ...ok16, paths: [1] }], 'a path not a string'], [[{ ...ok16, paths: [''] }], 'an empty path'], [[{ ...ok16, paths: ASSIGNEE }], 'paths a string'],
  ]) no16(from(16, usersBytes, { entities }, label), 'E02', label, 'FR-2 FR-90');
  const doc16 = json({ total: 2, meta: { id: 'm' }, issues: [
    { key: 'A-1', fields: { n: 1, assignee: { accountId: 'u1' }, components: [{ id: 'c1' }], empty: {}, 'bad\nname': { accountId: 'u3' }, 'a%b': { accountId: 'u4' } } },
    { key: 'A-2', fields: { n: 2, assignee: { accountId: 'u2' }, components: [], empty: {}, 'bad\nname': { accountId: 'u3' }, 'a%b': { accountId: 'u5' } } }] });
  const control16 = from(16, doc16, { entities: [{ id: 'user', key: 'accountId', paths: [ASSIGNEE, FIELDS + '/a%25b'] }] });
  ready(16, control16, 'control: two usable paths, one written with %25 (FR-57)');
  audit(16, control16, JSON.parse(doc16), 'control with %25');
  for (const [entities, label] of [
    [decl(['#/nowhere']), 'a path that names no node'],
    [decl([ISSUES + '/key']), 'a primitive'],
    [decl([FIELDS + '/components']), 'an array'],
    [decl([FIELDS + '/components/[]']), 'a list\'s item object'],
    [decl([ISSUES]), 'the record node'],
    [decl(['#']), 'the root, above the record node'],
    [decl(['#/meta']), 'an object outside the record set'],
    [decl([FIELDS + '/empty']), 'an empty object'],
    [decl([FIELDS + '/bad\nname'], 'accountId'), 'a path whose name cannot be written as a property step'],
    [decl([FIELDS + '/a%b'], 'accountId'), 'a raw id holding %, which names no node'],
    [[{ id: 'f', key: 'n', paths: [FIELDS] }, { id: 'user', key: 'accountId', paths: [ASSIGNEE] }], 'a path below another declared path'],
    [[{ id: 'user', key: 'accountId', paths: [ASSIGNEE] }, { id: 'f', key: 'n', paths: [FIELDS] }], 'a path above another declared path'],
    [decl([FIELDS, ASSIGNEE], 'accountId'), 'nested paths in one declaration'],
    [[{ id: 'a', key: 'accountId', paths: [ASSIGNEE] }, { id: 'b', key: 'accountId', paths: [ASSIGNEE] }], 'one path in two declarations'],
  ]) no16(from(16, doc16, { entities }, label), 'E10', label, 'FR-91');
  for (const paths of [['#'], ['#/a']]) no16(from(16, 'a,b\n1,2\n', { name: 'data.csv', entities: decl(paths, 'a') }), 'E10', 'any declaration with a CSV CISM: ' + paths[0], 'FR-91');
  // E12 now means only a sampled CISM (FR-92, G13). jira-search.json's null assignee is accepted (T-22).
  ready(16, from(16, jira, { name: 'jira-search.json', entities: searchDecl }, 'jira-search.entities.json'), 'control: a null object at the declared path is not E12');
  const many = json(Array.from({ length: 2001 }, (_, i) => ({ n: i, o: { id: i } })));
  const e12 = from(16, many, { sample: true, entities: decl(['#/o']) });
  no16(e12, 'E12', 'a declaration with sample: true on a sampled JSON array', 'FR-92');
  eq(16, 'FR-62', notices(e12), [], 'E12 carries the record-set notices only: none for a root array, and no N07');
  ready(16, from(16, many, { entities: decl(['#/o']) }), 'control: the same array unsampled');
  const manyNull = json(Array.from({ length: 2001 }, (_, i) => ({ n: i, o: i % 2 ? null : { id: i } })));
  no16(from(16, manyNull, { sample: true, entities: decl(['#/o']) }), 'E12', 'a sampled array whose declared path holds null objects', 'FR-92');
  ready(16, from(16, manyNull, { entities: decl(['#/o']) }), 'control: the same array unsampled, null objects accepted');
  const higherNull = [{ f: { o: { id: 1 } } }, { f: null }, { f: { o: { id: 2 } } }];
  const hn = from(16, json(higherNull), { entities: decl(['#/f/o']) });
  ready(16, hn, 'a null higher up is no null match'); audit(16, hn, higherNull, 'null higher up');
  const keys16 = json([
    { a: { id: 'u1', o: { x: 1 }, arr: [1], nul: null, opt: 1, sometimes: 1, 'bad\nkey': 'k1', '\uD800': 's1', mixed: 'x' }, b: { id: 'v1', mixed: 1 } },
    { a: { id: 'u2', o: { x: 2 }, arr: [2], nul: null, sometimes: null, 'bad\nkey': 'k2', '\uD800': 's2', mixed: 'y' }, b: { id: 'v2', mixed: 2 } }]);
  ready(16, from(16, keys16, { entities: decl(['#/a', '#/b']) }), 'control: key id at both paths');
  for (const [key, paths, label] of [
    ['missing', ['#/a'], 'a key that is not a member'], ['o', ['#/a'], 'a key that is an object'], ['arr', ['#/a'], 'a key that is an array'],
    ['nul', ['#/a'], 'a key always null'], ['opt', ['#/a'], 'a key missing from one object'], ['sometimes', ['#/a'], 'a key null in one object'],
    ['mixed', ['#/a', '#/b'], 'a key that is a string at one path and an integer at the other'],
    ['bad\nkey', ['#/a'], 'a primitive key whose name holds a control character'],
    ['\uD800', ['#/a'], 'a primitive key whose name holds an unpaired surrogate'],
  ]) no16(from(16, keys16, { entities: decl(paths, key) }, label), 'E11', label, 'FR-93');
  // FR-93: the key must be present in every object that is not null; a null object does not excuse a missing key.
  no16(from(16, json([{ a: { id: 'u1' } }, { a: { n: 1 } }, { a: null }]), { entities: decl(['#/a']) }), 'E11', 'a key missing from one object where another object at that path is null', 'FR-93');
  no16(from(16, json([{ a: { id: 'u1' } }, { a: { id: null } }, { a: null }]), { entities: decl(['#/a']) }), 'E11', 'a key null in one object where another object at that path is null', 'FR-93');
  ready(16, from(16, json([{ a: { id: 'u1' } }, { a: { id: 'u2', n: 1 } }, { a: null }]), { entities: decl(['#/a']) }), 'control: the key present in every object that is not null');
  for (const key of ['fields.assignee.accountId', 'fields.assignee'])
    no16(from(16, usersBytes, { entityName: 'issue', entities: usersDecl, key }, key), 'E07', `key ${key} with assignee declared`, 'FR-45');
  ready(16, from(16, usersBytes, { entities: usersDecl, key: 'fields.summary' }), 'control: a key on a record attribute');
  // FR-9: inputs failing two checks report the earlier.
  no16(invoke(16, 'generate', [{ ...infer(plain), version: '1.6' }, { ...context(plain), entities: {} }], 'E02 before E01'), 'E02', 'E02 before E01', 'FR-9');
  no16(invoke(16, 'generate', [{ ...infer(plain), version: '1.6' }, { ...context(plain), entities: decl(['#/nowhere']) }], 'E01 before E10'), 'E01', 'E01 before E10', 'FR-9');
  no16(from(16, plain, { recordSet: '#/absent', entities: decl(['#/nowhere']) }), 'E04', 'E04 before E10', 'FR-9');
  no16(from(16, '[1,2]', { entities: decl(['#/nowhere']) }), 'E03', 'E03 before E10', 'FR-9');
  no16(from(16, many, { sample: true, entities: [...decl(['#/o']), { id: 'zz', key: 'id', paths: ['#/nowhere'] }] }), 'E10', 'E10 before E12, the E12 declaration listed first', 'FR-9');
  no16(from(16, many, { sample: true, entities: decl(['#/o'], 'missing') }), 'E12', 'E12 before E11', 'FR-9');
  no16(from(16, many, { entities: decl(['#/o'], 'missing') }), 'E11', 'control: the same key unsampled is E11', 'FR-93');
  const conflict16 = bId => json([{ a: { id: 'x', m: 1 }, b: { id: bId, m: [1] } }, { a: { id: 'y', m: 2 }, b: { id: bId, m: [2] } }]);
  no16(from(16, conflict16(1), { entities: decl(['#/a', '#/b']) }), 'E11', 'E11 before E13', 'FR-9');
  no16(from(16, conflict16('z'), { entities: decl(['#/a', '#/b']) }), 'E13', 'control: the same shapes with one key type', 'FR-96');
  no16(from(16, conflict16('z'), { entities: decl(['#/a', '#/b']), key: 'missing' }), 'E13', 'E13 before E07', 'FR-9');
  no16(from(16, '[{"u":{"id":null}},{"u":null}]'), 'E05', 'control: with no declaration the record has no value', 'FR-31');
  // v0.4 gave E12 here for the null object; under D22 the null is accepted and the always-null key is E11.
  no16(from(16, '[{"u":{"id":null}},{"u":null}]', { entities: decl(['#/u']) }), 'E11', 'E11 before E05, with a null object at the path', 'FR-9');
  const noValues = json(Array.from({ length: 2001 }, () => ({ n: null, u: { id: null } })));
  no16(from(16, noValues), 'E05', 'control: with no declaration the sampled-size array has no value', 'FR-31');
  no16(from(16, noValues, { sample: true, entities: decl(['#/u']) }), 'E12', 'E12 before E11 and E05', 'FR-9');
  no16(from(16, '[{"u":{"id":null}}]', { entities: decl(['#/u']) }), 'E11', 'E11 before E05', 'FR-9');
  no16(from(16, 'a,\n1,2\n', { name: 'data.csv', entities: decl(['#/a'], 'a') }), 'E10', 'E10 before E06', 'FR-9');
  const e13 = from(16, json({ total: 1, items: [{ n: null, a: { id: 'x', m: 1 }, b: { id: 'y', m: [1] } }] }), { entities: decl(['#/items/[]/a', '#/items/[]/b']) });
  no16(e13, 'E13', 'a shape conflict under an envelope', 'FR-96');
  eq(16, 'FR-62', notices(e13), [notice('01', ['#/total'])], 'E13 carries the record-set notices, not the mapping notices');

  // T-17: shape reconciliation for one entity at two paths.
  const shapes = [
    { a: { id: 'u1', only: 'x', num: 1, mix: 1, p: { q: 1 }, tags: ['t'], list: [{ x: 1 }], gone: null, nul: null },
      b: { id: 'u2', num: 1.5, mix: 's', p: { q: 2 }, tags: ['r', 's'], list: [{ x: 2 }], gone: null, nul: 'v' } },
    { a: { id: 'u2', only: 'y', num: 2, mix: 2, p: { q: 3 }, tags: [], list: [], nul: null },
      b: { id: 'u3', num: 2.5, mix: 't', p: { q: 4 }, tags: ['q'], list: [{ x: 3 }], nul: 'w' } },
  ];
  const t17 = from(17, json(shapes), { entities: decl(['#/a', '#/b']) }, 'two paths');
  ready(17, t17, 'two paths reconciled'); audit(17, t17, shapes, 'shape reconciliation');
  const ev17 = (occurrences, observedValueCount, typeDistribution) => ({ sampleSize: 4, occurrences, observedValueCount, ...(typeDistribution ? { typeDistribution } : {}) });
  const expect17 = [
    ['id', 'string', 1, '$.id', ev17(4, 4, { string: 4 })],
    ['only', 'string', 1, '$.only', ev17(2, 2, { string: 2 })],
    ['num', 'decimal', 1, '$.num', ev17(4, 4, { integer: 2, number: 2 })],
    ['mix', 'string', 1, '$.mix', ev17(4, 4, { integer: 2, string: 2 })],
    ['p.q', 'integer', 1, '$.p.q', ev17(4, 4, { integer: 4 })],
    ['tags', 'string', '*', '$.tags[*]', ev17(4, 4, { string: 4 })],
    ['list', 'object', '*', '$.list[*]', ev17(4, 3)],
    // nul has no value at #/a and is last at both paths, so either reading of "placed where it first appears" puts it here.
    ['nul', 'string', 1, '$.nul', ev17(4, 4, { null: 2, string: 2 })],
  ];
  eq(17, 'FR-96', entityOf(t17, 'ent:thing')?.attributes?.map(a => a.id), expect17.map(([n]) => 'att:thing/' + n.replace('.', '/')), 'one attribute per member path, path by path in CISM order, each where it first appears');
  for (const [name, kind, max, expression, evidence] of expect17) {
    const a = attrOf(t17, 'ent:thing', name);
    eq(17, 'FR-96', a && { name: a.name, discoveryStatus: a.discoveryStatus, source: a.source, value: a.value },
      { name, discoveryStatus: 'observed', source: { locator: { language: 'jsonpath', expression, confidence: 'observed' } }, value: { kind, cardinality: { min: name === 'id' ? 1 : 0, max } } },
      `${name}: relative name and locator, reconciled kind and max`);
    eq(17, 'FR-97', a?.absence, name === 'id' ? KEY_ABSENCE : declaredAbsence(max), `${name}: absence`);
    eq(17, 'FR-96 FR-50 FR-51', a?.evidence, evidence, `${name}: evidence summed over both paths`);
  }
  eq(17, 'FR-30 FR-63', notices(t17), [notice('02', ['#/a/gone', '#/b/gone']), notice('04', ['#/a/num', '#/a/mix', '#/b/num', '#/b/mix']), notice('05', ['#/a/list', '#/b/list'])],
    'N02 lists only the member null at both paths; N04 both nodes of each mixed attribute; N05 both lists');
  omissions(17, t17, ['#/a/gone', '#/b/gone'], 'the member null at one path only is not omitted');
  check(17, 'FR-50', !codes(t17?.report)?.includes('NSC-R20') && !codes(verify(t17))?.includes('NSC-R20'), 'NSC-R20 never fires');
  eq(17, 'FR-40 FR-45', entity(t17)?.identity, { strategy: 'provisional', components: ['att:#/a'] }, 'a reference may be the provisional component');
  for (const [rows, label] of [
    [[{ a: { id: 'x', m: { v: 1 } }, b: { id: 'y', m: 1 } }, { a: { id: 'z', m: 2 }, b: { id: 'w', m: 2 } }], 'kind object (a union) at one path against a primitive'],
    [[{ a: { id: 'x', m: [{ v: 1 }] }, b: { id: 'y', m: [1] } }], 'a list of objects at one path against a list of integers'],
    [[{ a: { id: 'x', m: 'one' }, b: { id: 'y', m: ['one'] } }], 'max 1 at one path against max * at the other'],
    [[{ a: { id: 'x', avatar: 'pic' }, b: { id: 'y', avatar: { url: 'u' } } }], '/avatar a string at one path and an object with /avatar/url at the other'],
  ]) refused(17, 'FR-96', from(17, json(rows), { entities: decl(['#/a', '#/b']) }, label), 'E13', label);

  // T-18: determinism; ids independent of the position of a declaration or a path.
  const projData = JSON.parse(decoder.decode(usersBytes));
  projData.issues.forEach((issue, i) => { issue.fields.project = { id: 'P' + (i % 2), name: 'Project' }; });
  const projText = json(projData), PROJECT = FIELDS + '/project';
  const user18 = usersDecl[0], second18 = id => ({ id, key: 'id', paths: [PROJECT] });
  const run18 = (entities, label) => from(18, projText, { name: 'jira-project.json', entityName: 'issue', entities }, label);
  const bytes18 = r => contract(r) ? NSCGen.serialize(contract(r)) : null;
  const base18 = run18([user18, second18('a')], 'User then a');
  ready(18, base18, 'two declarations'); audit(18, base18, projData, 'two declarations');
  check(18, 'FR-1 FR-55', bytes18(base18) !== null && bytes18(base18) === bytes18(run18([user18, second18('a')], 'repeat')), 'two runs give identical bytes');
  for (const [entities, label] of [
    [[{ ...user18, paths: [REPORTER, ASSIGNEE] }, second18('a')], 'the User\'s paths in the other order'],
    [[second18('a'), user18], 'the second declaration placed first'],
    [[second18('a'), { ...user18, paths: [REPORTER, ASSIGNEE] }], 'both orders changed'],
  ]) check(18, 'FR-98', bytes18(base18) !== null && bytes18(run18(entities, label)) === bytes18(base18), `${label}: identical bytes`);
  eq(18, 'FR-98', contract(from(18, usersBytes, { name: 'jira-users.json', entityName: 'issue', entities: [{ ...user18, paths: [REPORTER, ASSIGNEE] }] }, 'Annex C, paths swapped')),
    usersContract, 'Annex C with its paths swapped gives the same contract');
  eq(18, 'FR-98', contract(base18)?.collections?.map(k => k.id), ['col:' + ISSUES, 'col:' + PROJECT, 'col:' + ASSIGNEE, 'col:' + REPORTER], 'collections in entity order, each entity\'s in CISM order');
  const z18 = run18([user18, second18('z')], 'User then z'); ready(18, z18, 'second declaration renamed z');
  eq(18, 'FR-98', [contract(base18)?.entities?.map(e => e.id), contract(z18)?.entities?.map(e => e.id)],
    [['ent:' + ISSUES, 'ent:a', 'ent:user'], ['ent:' + ISSUES, 'ent:user', 'ent:z']], 'renaming a to z moves its entity after the User');
  eq(18, 'FR-98', contract(z18)?.collections?.map(k => k.id), ['col:' + ISSUES, 'col:' + ASSIGNEE, 'col:' + REPORTER, 'col:' + PROJECT], 'collections follow the entity order');
  const attrIds = (r, id) => entityOf(r, id)?.attributes?.map(a => a.id);
  eq(18, 'FR-98 FR-21 FR-96', [attrIds(z18, 'ent:' + ISSUES), attrIds(z18, 'ent:user'), contract(z18)?.collections?.map(k => k.id).sort()],
    [attrIds(base18, 'ent:' + ISSUES), attrIds(base18, 'ent:user'), contract(base18)?.collections?.map(k => k.id).sort()], 'no other entity, attribute or collection id changes');
  eq(18, 'FR-96', attrIds(z18, 'ent:z'), attrIds(base18, 'ent:a')?.map(x => x.replace(/^att:a\//, 'att:z/')), 'the renamed entity\'s attribute ids follow its declared id');
  const projected = [`att:${PROJECT}/id`, `att:${PROJECT}/name`];
  const targets18 = r => contract(r)?.provenance?.decisions?.map(d => [d.target, same(d.proposed, projected) ? 'project' : 'other']);
  eq(18, 'FR-46 FR-98', [targets18(base18), targets18(z18)], [[['/entities/1', 'project'], ['/entities/2', 'other']], [['/entities/1', 'other'], ['/entities/2', 'project']]],
    'decisions follow the entity order and target each entity\'s position');
  for (const [r, label] of [[base18, 'a'], [z18, 'z'], [t15, 'Annex C']]) {
    const ids18 = allIds(r);
    check(18, 'FR-98', ids18.length > 0 && new Set(ids18).size === ids18.length && !codes(r?.report)?.includes('NSC-R01'), `${label}: every id is unique (NSC-R01)`);
    check(18, 'FR-98', ids18.length > 0 && ids18.every(x => !/[0-9]/.test(x)), `${label}: no id contains a declaration's index`);
  }

  // T-19: no change without declared references (FR-99, FR-109). The baseline is v0.4.1 (src/ at effddf0, build
  // nsc-gen/1.2.0). For the fixtures the oracle is the fixed contract: §16 to §18 print v0.4.1's contracts with
  // generatorVersion nsc-gen/1.3.0 and contractSha256 recomputed (checked when the fixtures were rewritten: those two
  // members are their only differences from the v0.4.1 fixtures, and each digest is the one §16 to §18 state). V041_SHA
  // holds v0.4.1's own contractSha256 for the same inputs, so a result taken back to generatorVersion nsc-gen/1.2.0 must
  // hash to it. The notices are v0.4.1's. Adding references: [], or targets with no declaration, changes nothing.
  const V041_SHA = {
    'teams.contract.json': 'fdba971a2091ad64ec02457f833ae4e8b306760eac207fdf09d266e1b1b3cdcd',
    'jira-search.contract.json': 'cfe447f6d123a03443fe0b7ed784fe44bdb4a8af3d60e4b4e098172753c123cf',
    'jira-users.contract.json': '1ecf63deb5859bddbacd3dd31d928dd696abdbb6bed35e96376916e3790491ab',
    'jira-users-collision.contract.json': 'f2ff28aae0bd738dc284422befc70b88aec2aa90391335c3c6507d0b1672d14f',
    'jira-search-users.contract.json': '2e293e4eefe47712da536460c77947f88516b70f1a5a605cbd91084e54e726b2',
  };
  const atV041 = c => {
    if (!c) return null;
    const x = structuredClone(c); x.provenance.generatorVersion = 'nsc-gen/1.2.0'; delete x.provenance.contractSha256;
    try { return NSCValidator.hash(x); } catch { return null; }
  };
  const variants19 = [[{}, 'nothing added'], [{ entities: [] }, 'entities: []'], [{ references: [] }, 'references: []'],
    [{ targets: [customersC] }, 'targets with no declaration'], [{ entities: [], references: [], targets: [accountsC, customersC] }, 'all three']];
  const JIRA_NOTICES = [notice('01', ['#/startAt', '#/total']), notice('02', ['#/issues/[]/fields/resolution']), notice('05', ['#/issues/[]/fields/components'])];
  for (const [input, name, opts, expectedFile, expectedNotices] of [
    [teams, 'teams.csv', {}, 'teams.contract.json', [notice('08', ['#/App Codes'])]],
    [jira, 'jira-search.json', {}, 'jira-search.contract.json', JIRA_NOTICES],
    [usersBytes, 'jira-users.json', { entityName: 'issue', entities: usersDecl }, 'jira-users.contract.json', [notice('01', ['#/startAt', '#/total'])]],
    [collisionBytes, 'jira-users-collision.json', { entityName: 'issue', entities: usersDecl }, 'jira-users-collision.contract.json', [notice('01', ['#/startAt', '#/total'])]],
    [jira, 'jira-search.json', { entities: searchDecl }, 'jira-search-users.contract.json', JIRA_NOTICES],
  ]) {
    const expected = JSON.parse(decoder.decode(fixture(expectedFile)));
    for (const [extra, how] of variants19.filter(([o]) => !(opts.entities && o.entities))) {
      const r = from(19, input, { name, ...opts, ...extra }, `${expectedFile}, ${how}`);
      eq(19, 'FR-99 FR-109', contract(r), expected, `${expectedFile}, ${how}: v0.4.1's contract at nsc-gen/1.3.0`);
      eq(19, 'FR-109', notices(r), expectedNotices, `${expectedFile}, ${how}: v0.4.1's notices`);
      check(19, 'FR-109', atV041(contract(r)) === V041_SHA[expectedFile], `${expectedFile}, ${how}: taken back to nsc-gen/1.2.0, the contract hashes to v0.4.1's contractSha256`);
      check(19, 'FR-109', codes(r?.report)?.join() === 'NSC-A05', `${expectedFile}, ${how}: the validator's diagnostics are v0.4.1's`);
    }
  }
  // For the first 100 T-11 inputs the oracle is the v0.4.1 build itself (src/ at effddf0, build nsc-gen/1.2.0, with its
  // own vendored nsc-validator/1.0.0), run once on these inputs with entities absent and with entities: [] (the two
  // agreed for every input, and each result's digest equals the one v0.4.1's pinned acceptance test held for it, so
  // the chain back to the v0.4 build holds). Each v0.4.1 result was taken to what FR-109 requires of v0.5:
  // generatorVersion set to nsc-gen/1.3.0 and contractSha256 recomputed with NSCValidator.hash (nsc-validator/1.2.0).
  // Each 16-hex-digit entry is the start of the SHA-256 of the canonical form of { ok, error code, that contract,
  // notices as { code, items } }, never message text. The v0.5 result is digested as it is, unnormalized.
  const V041 = 'c4ffdf1eb40cda4ad4b62800b564e67a631ef872893f55f134fda3df95202a42ddedb87a64c151daea659116cff3f78587a29f4bfd41559d27541458b55c7f42d7cef369806041399c14864ec15cf64dee889c54e80b83d943b69f852f3f879672ac43bb0c8b2e90dfbf01d447accfb99a4f4042e404b74afbca6760aeae40a0769d1a932ad940b3e807344490c3461e96da9aa5c1eb5b58f52c4ea38c1d45cc2568546bf514dcfefe74d5ff45936985d0d99ed1f42bc783d0d99ed1f42bc783375a578ca34f14ef4a4c595038b5ac50fd3dffdf4c340d49cfc345f7342433880063280d70152d5bd903261db6a18ac9b15ae3beef031d160aea5dca2f8973aa608f2713ff57fdcdab5b13f84c5bd4103defcc76d51b4ca8eee9bef1c6d592cd08614f4d9c602bc4b1078c5591ab5022deaf06a995cdee11cb7cfc39a48763dcdf01d6bd66beaa27985d4d12944a84dfb95cd1cf1c63eeb87bc45f38768528e4f52c4ea38c1d45cc2568546bf514dcfefe74d5ff45936985d0d99ed1f42bc783d0d99ed1f42bc783375a578ca34f14efb2664f54001cc42370d331fd65e4a3ecb37691650b9d295aa9a09e414a657c12793313fe35ac8a93278749bdd2d2ddbe7052017e7432416fb11b7c4828d435d3226496d1715a9c1b28f2661be2b229df6f72ce832f780c6dbba1bf75539eccebd6f35f6f2b43a9b7491f787191da16e4a5588731411999ed97beb085fc353e8ed75ec1afb475d98f760618505b2b55d49b72e18588d47175f52c4ea38c1d45cc2568546bf514dcfefe74d5ff45936985d0d99ed1f42bc783d0d99ed1f42bc783375a578ca34f14efdd3d1b5e1665b0cf1fcde537ad0ff181f3891ade33177f8e408b2256e08ad74011b3abb9c072b9039abeba518b5f7e42ce15fad61c182f0d2025d672b3cae0ac3136a5377f3ec587e8dcde98b07925a196a26c0f9fc639e9de08bb3f757682f92d99ac3dcb7babd4fc7eb762391fc348d59721fcf228b4f0747adfb27b10c45fc605c91e3885a77bba4c8608846a0e380dcb3a389930d62df52c4ea38c1d45cc2568546bf514dcfefe74d5ff45936985d0d99ed1f42bc783d0d99ed1f42bc783375a578ca34f14ef';
  const digest19 = r => {
    try { return sha256Hex(encoder.encode(canonicalize({ ok: r?.ok ?? null, error: r?.error?.code ?? null, contract: r?.contract ?? null, notices: notices(r) }))).slice(0, 16); }
    catch { return null; }
  };
  check(19, 'FR-109', V041.length === 1600, 'one v0.4.1 digest per input');
  t11.slice(0, 100).forEach(({ s, label }, i) => {
    for (const [opts, how] of variants19) {
      const r = from(19, s, opts, `${label}, ${how}`);
      check(19, 'FR-99 FR-109', digest19(r) === V041.slice(16 * i, 16 * i + 16), `${label}, ${how}: v0.4.1's result at nsc-gen/1.3.0`);
      if (r?.contract) check(19, 'FR-54 FR-109', r.contract.provenance?.generatorVersion === 'nsc-gen/1.3.0' && r.contract.provenance.contractSha256 === NSCValidator.hash(r.contract),
        `${label}, ${how}: generatorVersion nsc-gen/1.3.0 and its digest`);
    }
  });

  // T-20: 200 JSON inputs from a fixed seed, each with nested objects declared as one entity at one or two paths.
  // Every ready class has a key of one primitive type and members of every §6.1 row; each refusal class names its code.
  let seed20 = 0x2545f491;
  const rand20 = () => { seed20 ^= seed20 << 13; seed20 ^= seed20 >>> 17; seed20 ^= seed20 << 5; return seed20 >>> 0; };
  const n20 = () => 1 + rand20() % 999;
  const KEYS20 = { string: () => 'k' + n20(), integer: () => n20(), number: () => n20() + 0.25, boolean: () => rand20() % 2 === 0 };
  const KIND20 = { string: 'string', integer: 'integer', number: 'decimal', boolean: 'boolean' };
  // The members of every §6.1 row. A union needs both shapes at a path, so the first object at a path
  // gets a number for u and every later one an object.
  const body20 = first => ({ s: 'v' + n20(), i: n20(), d: n20() + 0.5, b: rand20() % 2 === 0, nil: null, o: { c: n20(), nil: null }, e: {},
    l: [n20(), n20()], el: [], nl: [null], lo: [{ x: n20() }], la: [[n20()]], lm: [n20(), { x: n20() }], u: first ? n20() : { x: n20() } });
  const MEMBERS20 = [['s', 'string', 1], ['i', 'integer', 1], ['d', 'decimal', 1], ['b', 'boolean', 1], ['o.c', 'integer', 1], ['l', 'integer', '*'],
    ['lo', 'object', '*'], ['la', 'object', '*'], ['lm', 'object', '*'], ['u', 'object', 1]];
  const classes20 = [];
  for (const keyType of Object.keys(KEYS20)) for (const paths of [1, 2]) for (const nested of [false, true])
    classes20.push({ name: `${keyType} key at ${paths} path${paths > 1 ? 's' : ''}${nested ? ' under an envelope' : ''}`, expected: 'ready', keyType, paths, nested });
  // v0.4.1 (G13, D22): null objects at a declared path are accepted, in some records and at one of two paths.
  classes20.push(
    { name: 'null objects at the declared path', expected: 'ready', keyType: 'string', paths: 1, nested: false, defect: 'null-object' },
    { name: 'null objects at the declared path under an envelope', expected: 'ready', keyType: 'boolean', paths: 1, nested: true, defect: 'null-object' },
    { name: 'null objects at one of two paths', expected: 'ready', keyType: 'number', paths: 2, nested: false, defect: 'null-object' },
    { name: 'null objects at one of two paths under an envelope', expected: 'ready', keyType: 'integer', paths: 2, nested: true, defect: 'null-object' },
    { name: 'a key missing from one object beside null objects', expected: 'E11', keyType: 'string', paths: 2, nested: false, defect: 'key-missing-null' },
    { name: 'a key missing from one object', expected: 'E11', keyType: 'integer', paths: 2, nested: true, defect: 'key-missing' },
    { name: 'a key null in one object', expected: 'E11', keyType: 'string', paths: 1, nested: true, defect: 'key-null' },
    { name: 'a string key at one path and an integer key at the other', expected: 'E11', keyType: 'string', paths: 2, nested: false, defect: 'key-type' },
    { name: 'a member list at one path and scalar at the other', expected: 'E13', keyType: 'number', paths: 2, nested: false, defect: 'shape' });
  const make20 = ({ keyType, paths, nested, defect }) => {
    const count = 3 + rand20() % 3, seen = new Set(), names = paths === 2 ? ['a', 'b'] : ['a'];
    const object = p => {
      const first = !seen.has(p); seen.add(p);
      const o = { id: defect === 'key-type' && p === 'b' ? n20() : KEYS20[keyType](), ...body20(first) };
      if (defect === 'shape' && p === 'b') o.l = n20();
      return o;
    };
    // With four or more records, object a is absent from record 1, and under an envelope record 2's holder is null
    // (a null higher up, which FR-92 allows).
    const records = Array.from({ length: count }, (_, i) => {
      const holder = {};
      for (const p of names) { const o = object(p); if (!(p === 'a' && i === 1 && count > 3)) holder[p] = o; }
      return nested ? { rid: n20(), f: i === 2 && count > 3 ? null : holder, note: 'n' + n20() } : { rid: n20(), ...holder, note: 'n' + n20() };
    });
    // Null objects: one or two more records whose object a is null (b, when declared, is an object). They are
    // added after the others, so the objects at a keep every §6.1 row, the union u included.
    if (defect === 'null-object' || defect === 'key-missing-null') {
      for (let k = 1 + rand20() % 2; k > 0; k--) {
        const holder = Object.fromEntries(names.map(p => [p, p === 'a' ? null : object(p)]));
        records.push(nested ? { rid: n20(), f: holder, note: 'n' + n20() } : { rid: n20(), ...holder, note: 'n' + n20() });
      }
    }
    const at0 = nested ? records[0].f : records[0];
    if (defect === 'key-missing' || defect === 'key-missing-null') delete at0.a.id;
    if (defect === 'key-null') at0.a.id = null;
    const prefix = nested ? '#/items/[]/f/' : '#/';
    const declared = names.map(p => prefix + p);
    if (rand20() % 2) declared.reverse();
    return { doc: nested ? { total: count, items: records } : records, entities: [{ id: 'party', name: 'Party', key: 'id', paths: declared }] };
  };
  for (let i = 0; i < 200; i++) {
    const cls = classes20[i % classes20.length], { doc, entities } = make20(cls), label = `${cls.name}, case ${i + 1}`;
    const r = from(20, json(doc), { entities }, label);
    if (cls.expected === 'ready') {
      ready(20, r, label);
      audit(20, r, doc, label);
      check(20, 'FR-94 FR-95', contract(r)?.entities?.length === 2 && contract(r)?.collections?.length === 1 + cls.paths &&
        attrs(r).filter(a => a.value?.kind === 'reference' && a.value.targetEntity === 'ent:party').length === cls.paths, `${label}: one entity, one collection and one reference per path`);
      const party = entityOf(r, 'ent:party');
      eq(20, 'FR-44 FR-96 FR-97', party && [party.identity, party.attributes.map(a => [a.name, a.value?.kind, a.value?.cardinality])],
        [{ strategy: 'direct', components: ['att:party/id'], collisionPolicy: 'error' },
          [['id', KIND20[cls.keyType], { min: 1, max: 1 }], ...MEMBERS20.map(([name, kind, max]) => [name, kind, { min: 0, max }])]], `${label}: key and members of every §6.1 row`);
    } else refused(20, 'FR-91 FR-92 FR-93 FR-96', r, cls.expected, label);
    if (cls.defect === 'null-object') {
      try {
        const at = evaluate((cls.nested ? '$.items[*].f' : '$[*]') + '.a', doc);
        check(20, 'FR-92', at.some(x => x === null) && at.some(x => x !== null), `${label}: the input holds null and non-null objects at the declared path a`);
      } catch { check(20, 'FR-92', false, `${label}: the generator's own check must evaluate`); }
    }
    check(20, 'FR-61', r?.error?.code !== 'NSC-GEN-E99', `${label}: never E99`);
  }

  // T-21: multiline entries name the attribute their node became (FR-32, FR-52, G14).
  const T21 = 'FR-32 FR-52';
  const allAttributes = r => contract(r)?.entities?.flatMap(e => e.attributes ?? []) ?? [];
  const entriesWellFormed = (r, label) => {
    const entries = ext(r)?.multiline;
    check(21, T21, Array.isArray(entries) && entries.every(m => same(Object.keys(m).sort(), ['attribute', 'count', 'node'])), `${label}: every entry is { node, attribute, count }`);
    check(21, T21, Array.isArray(entries) && new Set(entries.map(m => m.node)).size === entries.length, `${label}: no node appears twice`);
    check(21, T21, Array.isArray(entries) && entries.every(m => allAttributes(r).some(a => a.id === m.attribute && a.value?.kind === 'string')), `${label}: every attribute names an attribute of the contract of kind string`);
  };
  eq(21, T21, ext(t1)?.multiline?.map(m => m.attribute), ['att:#/App%20Codes'], 'teams.csv names att:#/App%20Codes');
  for (const [r, label] of [[t1, 'teams.csv'], [csvMulti, 'multi.csv'], [arrayMulti, 'array of strings'], [multiPct, 'percent name'], [multiSpace, 'space and percent names']]) entriesWellFormed(r, label);
  // A declared User with multi-line names at assignee and reporter. LF, CR and CRLF each count; "Ana\nM" counts in
  // both records where it is the assignee, and again where it is a reporter.
  const names21 = { startAt: 0, total: 3, issues: [
    { key: 'A-1', fields: { assignee: { accountId: 'u1', displayName: 'Ana\nM' }, reporter: { accountId: 'u2', displayName: 'Ben\rK' } } },
    { key: 'A-2', fields: { assignee: { accountId: 'u1', displayName: 'Ana\nM' }, reporter: { accountId: 'u1', displayName: 'Ana\nM' } } },
    { key: 'A-3', fields: { assignee: { accountId: 'u3', displayName: 'Cy\r\nD' }, reporter: { accountId: 'u2', displayName: 'Ben' } } }] };
  const t21 = from(21, json(names21), { name: 'names.json', entityName: 'issue', entities: usersDecl }, 'multi-line display names');
  ready(21, t21, 'multi-line display names'); audit(21, t21, names21, 'multi-line display names');
  eq(21, T21, ext(t21)?.multiline, [{ node: ASSIGNEE + '/displayName', attribute: 'att:user/displayName', count: 3 }, { node: REPORTER + '/displayName', attribute: 'att:user/displayName', count: 2 }],
    'two entries, one per node, both naming att:user/displayName, each with its own node\'s count of occurrences');
  eq(21, 'FR-32 FR-63', notices(t21), [notice('01', ['#/startAt', '#/total']), notice('08', [ASSIGNEE + '/displayName', REPORTER + '/displayName'])], 'N08 lists both nodes');
  entriesWellFormed(t21, 'multi-line display names');
  // A multi-line key: the entries name the key's attribute in the entity; the reference that locates it gets none.
  const key21 = { issues: [
    { key: 'A-1', fields: { assignee: { accountId: 'u\n1' }, reporter: { accountId: 'u2' } } },
    { key: 'A-2', fields: { assignee: { accountId: 'u\r\n1' }, reporter: { accountId: 'u\n1' } } }] };
  const k21 = from(21, json(key21), { name: 'keys.json', entities: usersDecl }, 'multi-line key');
  ready(21, k21, 'multi-line key'); audit(21, k21, key21, 'multi-line key');
  eq(21, T21, ext(k21)?.multiline, [{ node: ASSIGNEE + '/accountId', attribute: 'att:user/accountId', count: 2 }, { node: REPORTER + '/accountId', attribute: 'att:user/accountId', count: 1 }],
    'a multi-line key gives entries naming att:user/accountId');
  check(21, T21, Array.isArray(ext(k21)?.multiline) && ext(k21).multiline.every(m => m.attribute !== `att:${ASSIGNEE}` && m.attribute !== `att:${REPORTER}` &&
    !allAttributes(k21).some(a => a.id === m.attribute && a.value?.kind === 'reference')), 'no entry names a reference');
  entriesWellFormed(k21, 'multi-line key');
  // An array of strings: the node is the array node, the count its item node's; equal elements count twice.
  const tags21 = from(21, '{"tags": ["a\\nb", "a\\nb", "c\\rd", "plain"]}', {}, 'array of strings');
  ready(21, tags21, 'array of strings');
  eq(21, T21, ext(tags21)?.multiline, [{ node: '#/tags', attribute: 'att:#/tags', count: 3 }], 'exactly one entry for the array node, counting its items');
  entriesWellFormed(tags21, 'array of strings');

  // T-22: null objects (D22, G13).
  const T22 = 'FR-92 FR-93 FR-94 FR-96 FR-99';
  const t22 = annex(22, jira, 'jira-search.json', [notice('01', ['#/startAt', '#/total']), notice('02', ['#/issues/[]/fields/resolution']), notice('05', ['#/issues/[]/fields/components'])],
    T22, { entities: searchDecl }, 'jira-search-users.contract.json');
  eq(22, 'FR-60', t22?.report?.diagnostics?.map(d => [d.code, d.path]), [['NSC-A05', '/entities/0/identity']], 'the sole advisory is on the issue identity');
  const user22 = entityOf(t22, 'ent:user'), ref22 = attrOf(t22, 'ent:' + ISSUES, 'fields.assignee');
  eq(22, 'FR-92 FR-96', user22?.attributes?.map(a => a.evidence?.sampleSize), [1], 'the User\'s sampleSize is 1');
  eq(22, 'FR-97', user22 && [user22.name, user22.attributes[0].id, user22.attributes[0].value?.cardinality, user22.attributes[0].absence], ['user', 'att:user/accountId', { min: 1, max: 1 }, KEY_ABSENCE], 'the key is 1..1 with absence error');
  eq(22, 'FR-94', ref22 && [ref22.value?.kind, ref22.evidence?.occurrences, ref22.evidence?.sampleSize], ['reference', 1, 2], 'the reference is present in 1 of 2 records');
  eq(22, 'FR-98', contract(t22)?.validation?.failOnUnresolvedReference, false, 'failOnUnresolvedReference false');
  eq(22, 'FR-5', contract(invoke(22, 'generate', [infer(decoder.decode(jira)), { ...context(jira, 'jira-search.json'), entities: searchDecl }], 'generate')),
    JSON.parse(decoder.decode(fixture('jira-search-users.contract.json'))), 'generate on the CISM gives the same contract');
  audit(22, t22, searchData, 'jira-search-users');
  // Two paths, one sometimes null: only the objects that are not null are summed.
  const two22 = [{ a: { id: 'x', n: 1 }, b: { id: 'y', n: 2 } }, { a: null, b: { id: 'z' } }, { a: { id: 'w' }, b: { id: 'v', n: 3 } }];
  const r22 = from(22, json(two22), { entities: decl(['#/a', '#/b']) }, 'one of two paths sometimes null');
  ready(22, r22, 'one of two paths sometimes null'); audit(22, r22, two22, 'one of two paths sometimes null');
  eq(22, 'FR-92 FR-96', entityOf(r22, 'ent:thing')?.attributes?.map(a => [a.id, a.evidence]), [
    ['att:thing/id', { sampleSize: 5, occurrences: 5, observedValueCount: 5, typeDistribution: { string: 5 } }],
    ['att:thing/n', { sampleSize: 5, occurrences: 3, observedValueCount: 3, typeDistribution: { integer: 3 } }]], 'the entity\'s evidence sums the 5 objects that are not null');
  eq(22, 'FR-94', attrs(r22).map(a => [a.id, a.value?.kind, a.evidence]), [
    ['att:#/a', 'reference', { sampleSize: 3, occurrences: 2, observedValueCount: 2, typeDistribution: { string: 2 } }],
    ['att:#/b', 'reference', { sampleSize: 3, occurrences: 3, observedValueCount: 3, typeDistribution: { string: 3 } }]], 'each reference counts the records whose object holds the key');
  eq(22, 'FR-46', contract(r22)?.provenance?.decisions?.map(d => [d.target, d.proposed]), [['/entities/1', ['att:#/a/id', 'att:#/a/n', 'att:#/b/id', 'att:#/b/n']]], 'the decision proposes the flattened ids');
  eq(22, 'FR-30 FR-52', [notices(r22), ext(r22)?.omitted], [[], []], 'a null object raises no notice and omits nothing');
  // A path whose value is null in every record is not an object node.
  refused(22, 'FR-91', from(22, json([{ a: null, k: 1 }, { a: null, k: 2 }]), { entities: decl(['#/a']) }, 'always null'), 'E10', 'a path null in every record');
  // A key missing from an object that is not null is still E11.
  refused(22, 'FR-93', from(22, json([{ a: { id: 'x' } }, { a: { n: 1 } }, { a: null }]), { entities: decl(['#/a']) }, 'missing beside null'), 'E11', 'a key missing from an object that is not null');

  // ---- v0.5: declared references to another contract (§6.3). ----
  const CUST = ordersRefs[0].target, ACC = linesRefs[0].target;
  const AN = 'att:#/Account%20Number', LC = 'att:#/Line%20Code', CID = 'att:#/Customer%20ID';
  const pair = (attribute, targetComponent) => ({ attribute, targetComponent });
  const pinOf = (t, entity = 'ent:#') => ({ contractId: t.contractId, sha256: NSCValidator.hash(t), entity });
  const pinnedTo = t => ({ contract: { contractId: t.contractId, sha256: t.sha256 }, entity: t.entity });
  // Targets the caller supplies, made from customers.contract.json by hand, as accounts.contract.json was (§19).
  const derived = (contractId, identity) => {
    const t = structuredClone(customersC); t.contractId = contractId; t.entities[0].identity = identity;
    delete t.provenance.contractSha256; t.provenance.contractSha256 = NSCValidator.hash(t); return t;
  };
  const provisionalT = derived('nsc:example:provisional', { strategy: 'provisional', components: [CID] });
  const observedT = derived('nsc:example:observed', { strategy: 'observation', components: [CID] });
  const observedTwoT = derived('nsc:example:observed-two', { strategy: 'observation', components: [CID, 'att:#/Name'] });
  const withoutReferences = file => { const { references, targets, ...rest } = ANNEX_D[file]; return from(23, fixture(file), { name: file, ...rest }, file + ' with no references'); };
  const unmessaged = report => report && { ...report, diagnostics: report.diagnostics?.map(({ message, ...d }) => d) };
  const RECORD_ABSENCE_1 = { missing: 'no-observation', null: 'no-value', emptyString: 'no-value', emptyArray: 'not-applicable' };

  // T-23: Annex D gives exactly its contracts; each differs from the undeclared call in exactly §19's members (G24).
  const T23 = 'FR-101 FR-102 FR-104 FR-105 FR-106';
  for (const [file, profile, sha] of [['customers.csv', 'nsc-exec/1', '0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1'],
    ['orders.csv', 'nsc-exec/2', '4052b8c6e3578e87e1608892b158daae4737ebda03a90791efd8ff6614cd075d'], ['lines.csv', 'nsc-exec/2', '32d70d35e13ee442d053203ec71501a56b02514d03f60f2b631ceaef7b0ce9c7']]) {
    const r = annexD(23, file), targets = ANNEX_D[file].targets;
    if (targets) readyWith(23, r, targets, file); else ready(23, r, file);
    eq(23, T23, contract(r), JSON.parse(decoder.decode(fixture(file.replace('.csv', '.contract.json')))), `${file}: entire fixed contract`);
    eq(23, 'FR-63', notices(r), [], `${file}: no notice`);
    eq(23, 'FR-60 FR-105', [r?.report?.readiness?.profile, r?.report?.readiness?.status, codes(r?.report)], [profile, 'ready', []], `${file}: valid and ready under ${profile}, with no diagnostics`);
    check(23, 'FR-54', contract(r)?.provenance?.contractSha256 === sha && NSCValidator.hash(contract(r)) === sha, `${file}: contractSha256 is the digest §19 states`);
    if (targets && contract(r)) {
      const text = canonicalize(contract(r));
      eq(23, 'FR-107', unmessaged(r.report), unmessaged(NSCValidator.validate(text, { targets })), `${file}: the report in the result is the validator's report with the targets`);
      const alone = NSCValidator.validate(text);
      check(23, 'FR-107', alone?.valid === true && alone?.readiness?.status === 'blocked' && codes(alone)?.includes('NSC-X08'), `${file}: validated without its targets, blocked by NSC-X08`);
      if (file === 'orders.csv') eq(23, 'FR-107', alone?.diagnostics?.map(d => [d.code, d.path]), [['NSC-X08', '/entities/0/attributes/1/value/targetEntity']], 'orders.csv without its target: NSC-X08 at the reference, as §19 states');
    }
  }
  for (const [file, edit] of [
    ['orders.csv', x => {
      x.entities[0].attributes[1].value = { kind: 'reference', cardinality: { min: 0, max: 1 },
        targetEntity: { contract: { contractId: 'nsc:example:customers', sha256: '0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1' }, entity: 'ent:#' }, containment: 'referenced' };
      x.provenance.decisions.push({ target: '/entities/0/attributes/1/value', outcome: 'overridden', proposed: { kind: 'string', cardinality: { min: 0, max: 1 } }, by: 'caller', at: AT });
      x.provenance.contractSha256 = '4052b8c6e3578e87e1608892b158daae4737ebda03a90791efd8ff6614cd075d';
    }],
    ['lines.csv', x => {
      x.entities[0].attributes.push({ id: 'att:account', name: 'account', discoveryStatus: 'declared',
        value: { kind: 'reference', cardinality: { min: 0, max: 1 },
          targetEntity: { contract: { contractId: 'nsc:example:accounts', sha256: '643fe1d7f8e963016321d61ed40ef09ac8ec2839024010a98acaedaeb79ea1ff' }, entity: 'ent:#' },
          containment: 'referenced', match: [pair(AN, AN), pair(LC, LC)] }, absence: RECORD_ABSENCE_1 });
      x.provenance.decisions.push({ target: '/entities/0/attributes/4', outcome: 'overridden', by: 'caller', at: AT });
      x.provenance.contractSha256 = '32d70d35e13ee442d053203ec71501a56b02514d03f60f2b631ceaef7b0ce9c7';
    }],
  ]) {
    const plain = withoutReferences(file); ready(23, plain, `${file} with no references`);
    eq(23, 'FR-105', contract(plain) && [contract(plain).contractVersion, Object.hasOwn(contract(plain), 'profile'), contract(plain).validation?.failOnUnresolvedReference], ['1.0', false, true],
      `${file} with no references: version 1.0, no profile, failOnUnresolvedReference true`);
    const edited = contract(plain) && structuredClone(contract(plain));
    if (edited) { edited.contractVersion = '1.1'; edited.profile = 'nsc-exec/2'; edited.validation.failOnUnresolvedReference = false; edit(edited); }
    eq(23, 'FR-104 FR-105 FR-106', contract(annexD(23, file)), edited, `${file}: differs from the same call with no references in exactly the members §19 lists (G24)`);
  }
  // The pin in upper-case hex is accepted and written as declared (FR-101, NSC-VAL FR-128).
  const UPPER = { ...CUST, sha256: CUST.sha256.toUpperCase() };
  const up = annexD(23, 'orders.csv', { references: [{ attribute: CID, target: UPPER }] });
  readyWith(23, up, [customersC], 'upper-case pin');
  eq(23, 'FR-101 FR-104', attribute(up, 'Customer ID')?.value?.targetEntity, pinnedTo(UPPER), 'the pin in upper-case hex is written as declared');
  // A reference on a declared entity's attribute keeps every other member of that attribute (G17).
  const dn = from(23, usersBytes, { name: 'jira-users.json', entityName: 'issue', entities: usersDecl, references: [{ attribute: 'att:user/displayName', target: CUST }], targets: [customersC] }, 'displayName');
  readyWith(23, dn, [customersC], 'Annex C with a reference on att:user/displayName');
  {
    const { value: was, ...kept } = usersContract.entities[1].attributes[1], { value: now, ...rest } = entityOf(dn, 'ent:user')?.attributes?.[1] ?? {};
    eq(23, 'FR-102 FR-104', rest, kept, 'att:user/displayName keeps its id, name, source, absence, evidence and discovery status');
    eq(23, 'FR-104', now, { kind: 'reference', cardinality: was.cardinality, targetEntity: pinnedTo(CUST), containment: 'referenced' }, 'att:user/displayName becomes the reference, with its own cardinality');
    eq(23, 'FR-106', contract(dn)?.provenance?.decisions?.map(d => d.target), ['/entities/1', '/entities/1/attributes/1/value'], 'the reference\'s decision follows the declared entity\'s');
    eq(23, 'FR-63', notices(dn), [notice('01', ['#/startAt', '#/total'])], 'Annex C\'s notices, and no N11 for a string to a string key');
  }
  // A reference on an array of strings keeps max * (I-16).
  const lab = from(23, jira, { name: 'jira-search.json', references: [{ attribute: 'att:#/issues/[]/fields/labels', target: CUST }], targets: [customersC] }, 'labels');
  readyWith(23, lab, [customersC], 'a reference on an array of strings');
  {
    const { value: was, ...kept } = JSON.parse(decoder.decode(fixture('jira-search.contract.json'))).entities[0].attributes[2], { value: now, ...rest } = attribute(lab, 'fields.labels') ?? {};
    eq(23, 'FR-104', [rest, now], [kept, { kind: 'reference', cardinality: { min: 0, max: '*' }, targetEntity: pinnedTo(CUST), containment: 'referenced' }], 'fields.labels keeps max * and every other member');
  }
  // A target with observation identity on one component is accepted without match (NSC-VAL FR-202).
  const ob = annexD(23, 'orders.csv', { references: [{ attribute: CID, target: pinOf(observedT) }], targets: [observedT] });
  readyWith(23, ob, [observedT], 'an observation target');
  eq(23, 'FR-103 FR-104', attribute(ob, 'Customer ID')?.value?.targetEntity, pinnedTo(pinOf(observedT)), 'a target with observation identity on one component is accepted without match');
  // Kinds that differ are written and listed in N11 (G22).
  const ic = from(23, 'id,customer\nO-1,1\nO-2,2\n', { name: 'ints.csv', key: 'id', references: [{ attribute: 'att:#/customer', target: CUST }], targets: [customersC] }, 'integer to string');
  readyWith(23, ic, [customersC], 'an integer column declared to a string key');
  eq(23, 'FR-103 FR-63', [attribute(ic, 'customer')?.value?.kind, notices(ic)], ['reference', [notice('11', ['att:#/customer'])]], 'an integer column declared to a string key is written and listed in N11');
  const teamsT = contract(from(23, teams, { name: 'teams.csv', key: 'Team ID', entityName: 'team', contractId: 'nsc:example:teams' }, 'teams target'));
  if (teamsT) {
    const sc = from(23, 'id,team\nL-1,T1\nL-2,T2\n', { name: 'teams-ref.csv', key: 'id', references: [{ attribute: 'att:teamRef', target: pinOf(teamsT), match: [pair('att:#/team', 'att:#/Team%20ID')] }], targets: [teamsT] }, 'string to integer');
    readyWith(23, sc, [teamsT], 'a string matched to an integer component');
    eq(23, 'FR-103 FR-104 FR-63', [attrs(sc).map(a => a.id), attribute(sc, 'teamRef')?.value?.match, notices(sc)], [['att:#/id', 'att:#/team', 'att:teamRef'], [pair('att:#/team', 'att:#/Team%20ID')], [notice('11', ['att:#/team'])]],
      'a string matched to an integer component is written, as a new attribute, and listed in N11');
    // FR-57, FR-63 (1098539): N11's items are attribute ids written exactly as the contract writes them.
    const pc = annexD(23, 'orders.csv', { references: [{ attribute: CID, target: pinOf(teamsT) }], targets: [teamsT] });
    readyWith(23, pc, [teamsT], 'att:#/Customer%20ID declared to an integer key');
    eq(23, 'FR-103 FR-63 FR-57', notices(pc), [notice('11', ['att:#/Customer%20ID'])], 'att:#/Customer%20ID declared to an integer key: the N11 item is att:#/Customer%20ID as the contract writes it, not att:#/Customer%2520ID');
  } else check(23, 'FR-103', false, 'teams.csv with key Team ID gives a target');
  // Two declarations in one contract give two decisions in order of attribute; their order and the targets' order
  // change no byte (FR-108).
  const bothCsv = 'Order ID,Customer ID,Account Number,Line Code\nO-1,C-001,A-100,X1\nO-2,C-002,A-200,X1\n';
  const both = (references, targets) => from(23, bothCsv, { name: 'both.csv', key: 'Order ID', references, targets }, 'two declarations');
  const early = { ...linesRefs[0], attribute: 'att:!account' };   // "!" sorts before "#", so this declaration comes first
  const b1 = both([ordersRefs[0], early], [accountsC, customersC]), b2 = both([early, ordersRefs[0]], [customersC, accountsC]);
  readyWith(23, b1, [accountsC, customersC], 'two declarations');
  eq(23, 'FR-106 FR-108', contract(b1)?.provenance?.decisions?.map(d => [d.target, Object.hasOwn(d, 'proposed')]), [['/entities/0/identity', true], ['/entities/0/attributes/4', false], ['/entities/0/attributes/1/value', true]],
    'two declarations give two decisions, after the key\'s, in order of attribute (att:!account before att:#/Customer%20ID), not of position');
  check(23, 'FR-108', contract(b1) != null && contract(b2) != null && NSCGen.serialize(contract(b1)) === NSCGen.serialize(contract(b2)) && same(notices(b1), notices(b2)), 'references and targets in reversed order give identical bytes');
  // N11's items follow the target's components; an attribute mismatched twice is listed once, at its first place.
  const za = references => from(23, 'id,a,z\nr1,1,2\nr2,3,4\n', { name: 'za.csv', key: 'id', references, targets: [accountsC] }, 'z then a');
  const zFirst = [pair('att:#/z', AN), pair('att:#/a', LC)], aFirst = [pair('att:#/a', AN), pair('att:#/z', LC)];
  const za1 = za([{ attribute: 'att:account', target: ACC, match: zFirst }]);
  readyWith(23, za1, [accountsC], 'a match naming att:#/z then att:#/a');
  eq(23, 'FR-103 FR-63', notices(za1), [notice('11', ['att:#/z', 'att:#/a'])], 'a match whose entries name att:#/z then att:#/a, both mismatched, gives N11 items in component order');
  const za2 = za([{ attribute: 'att:q', target: ACC, match: aFirst }, { attribute: 'att:p', target: ACC, match: zFirst }]);
  readyWith(23, za2, [accountsC], 'two matches of the same attributes');
  eq(23, 'FR-103 FR-108', notices(za2), [notice('11', ['att:#/z', 'att:#/a'])], 'an attribute mismatched in two declarations is listed once, at its first place (att:p before att:q)');
  // A G18 declaration with no name is named from its id.
  const { name: _unused, ...unnamed } = linesRefs[0];
  eq(23, 'FR-104', contract(annexD(23, 'lines.csv', { references: [unnamed] })), JSON.parse(decoder.decode(fixture('lines.contract.json'))), 'a G18 declaration with no name is named from its id: lines.contract.json again');

  // T-24: refusals, each once, and FR-9's order.
  const no24 = (r, code, fr, label) => refused(24, fr, r, code, label);
  const orders24 = (references, targets = [customersC], extra = {}) => annexD(24, 'orders.csv', { references, targets, ...extra });
  const lines24 = (references, targets = [accountsC]) => annexD(24, 'lines.csv', { references, targets });
  const users24 = (references, targets = [customersC]) => from(24, usersBytes, { name: 'jira-users.json', entityName: 'issue', entities: usersDecl, references, targets }, 'Annex C');
  const search24 = (references, targets = [customersC]) => from(24, jira, { name: 'jira-search.json', references, targets }, 'Annex B');
  const cyclicT = structuredClone(customersC); cyclicT.self = cyclicT;
  for (const [references, targets, label] of [
    [CID, [customersC], 'references not an array'],
    [ordersRefs, customersC, 'targets not an array'],
    [[CID], [customersC], 'an element not a plain object'],
    [[{ ...ordersRefs[0], note: 'x' }], [customersC], 'an extra member'],
    [[{ ...ordersRefs[0], attribute: '' }], [customersC], 'attribute empty'],
    [[{ attribute: CID, target: { contractId: CUST.contractId, sha256: CUST.sha256 } }], [customersC], 'target missing a member'],
    [[{ attribute: CID, target: { ...CUST, version: 1 } }], [customersC], 'target with an extra member'],
    [[{ attribute: CID, target: { ...CUST, sha256: CUST.sha256.slice(1) } }], [customersC], 'sha256 of 63 characters'],
    [[{ attribute: CID, target: { ...CUST, sha256: 'z'.repeat(64) } }], [customersC], 'sha256 not hex'],
    [[{ ...linesRefs[0], match: [] }], [accountsC], 'match empty'],
    [[{ ...linesRefs[0], match: [{ attribute: AN }, pair(LC, LC)] }], [accountsC], 'a match entry missing targetComponent'],
    [[{ ...ordersRefs[0], name: 'customer' }], [customersC], 'name without match'],
    [[ordersRefs[0], { ...ordersRefs[0] }], [customersC], 'two declarations with one attribute'],
    [ordersRefs, [{ ...customersC, contractId: 7 }], 'a target with no string contractId'],
    [ordersRefs, [cyclicT], 'a target holding a cycle'],
    // FR-100 (1098539): the vendored admit refuses an unpaired surrogate anywhere in a target.
    [ordersRefs, [(t => { t.entities[0].attributes[0].name = 'Customer\uD800'; return t; })(structuredClone(customersC))], 'a target with an unpaired surrogate in an attribute name'],
  ]) no24(orders24(references, targets), 'E02', 'FR-2 FR-100', label);
  no24(orders24([{ attribute: CID, target: { ...CUST, contractId: 'nsc:example:clients' } }]), 'E15', 'FR-101', 'no supplied target with the contractId');
  no24(orders24([{ attribute: CID, target: { ...CUST, sha256: ACC.sha256 } }], [customersC, accountsC]), 'E15', 'FR-101', 'the right contractId with another digest');
  no24(orders24([{ attribute: CID, target: { ...CUST, entity: 'ent:customer' } }]), 'E15', 'FR-101', 'the pinned entity not in the target');
  no24(orders24([{ attribute: 'att:#/Customer', target: CUST }]), 'E14', 'FR-102', 'an unknown attribute id');
  no24(orders24([{ attribute: 'att:#/Order%20ID', target: CUST }]), 'E14', 'FR-102', 'the record\'s direct key');
  no24(users24([{ attribute: 'att:user/accountId', target: CUST }]), 'E14', 'FR-102', 'a declared entity\'s key');
  no24(search24([{ attribute: 'att:#/issues/[]/fields/components', target: CUST }]), 'E14', 'FR-102', 'an attribute of kind object');
  no24(users24([{ attribute: 'att:#/issues/[]/fields/assignee', target: CUST }]), 'E14', 'FR-102', 'Annex C\'s reference att:#/issues/[]/fields/assignee');
  no24(lines24([{ ...linesRefs[0], attribute: 'att:#/Amount' }]), 'E14', 'FR-102', 'with match, an id the contract already holds');
  no24(lines24([{ ...linesRefs[0], attribute: 'ref:account' }]), 'E14', 'FR-102', 'with match, an id not beginning att:');
  no24(orders24([{ attribute: CID, target: pinOf(provisionalT) }], [provisionalT]), 'E16', 'FR-103', 'without match, a provisional target');
  no24(orders24([{ attribute: CID, target: ACC }], [accountsC]), 'E16', 'FR-103', 'without match, a composite target');
  no24(orders24([{ attribute: CID, target: pinOf(observedTwoT) }], [observedTwoT]), 'E16', 'FR-103', 'without match, a target with observation identity on two components');
  no24(orders24([{ attribute: 'att:customer', target: pinOf(provisionalT), match: [pair(CID, CID)] }], [provisionalT]), 'E16', 'FR-103', 'with match, a provisional target whose components otherwise agree');
  readyWith(24, orders24([{ attribute: 'att:customer', target: CUST, match: [pair(CID, CID)] }]), [customersC], 'control: the same match on a direct target');
  for (const [match, label] of [[[pair(LC, LC), pair(AN, AN)], 'components in the wrong order'], [[pair(AN, AN)], 'a component missing'],
    [[pair(AN, AN), pair(LC, LC), pair('att:#/Amount', 'att:#/Description')], 'an extra component'], [[pair(AN, AN), pair(AN, LC)], 'a matched attribute named twice']])
    no24(lines24([{ ...linesRefs[0], match }]), 'E16', 'FR-103', `with match, ${label}`);
  no24(users24([{ attribute: 'att:account', target: ACC, match: [pair('att:#/issues/[]/key', AN), pair('att:user/displayName', LC)] }], [accountsC]), 'E16', 'FR-103', 'a matched attribute of another entity');
  no24(search24([{ attribute: 'att:account', target: ACC, match: [pair('att:#/issues/[]/key', AN), pair('att:#/issues/[]/fields/labels', LC)] }], [accountsC]), 'E16', 'FR-103', 'a matched attribute with max *');
  no24(search24([{ attribute: 'att:account', target: ACC, match: [pair('att:#/issues/[]/key', AN), pair('att:#/issues/[]/fields/components', LC)] }], [accountsC]), 'E16', 'FR-103', 'a matched attribute of kind object');
  no24(users24([{ attribute: 'att:account', target: ACC, match: [pair('att:#/issues/[]/key', AN), pair('att:#/issues/[]/fields/assignee', LC)] }], [accountsC]), 'E16', 'FR-103', 'a matched attribute that is a reference');
  for (const id of ['att:account', 'att:!account']) for (const matchFirst of [true, false]) {
    const refs = [{ ...linesRefs[0], attribute: id }, { attribute: AN, target: CUST }];
    no24(lines24(matchFirst ? refs : [...refs].reverse(), [accountsC, customersC]), 'E16', 'FR-103',
      `a matched attribute another declaration converts (${id}, ${id < AN ? 'before' : 'after'} the conversion by attribute, ${matchFirst ? 'first' : 'second'} in the array)`);
  }
  no24(orders24([{ attribute: CID, target: { ...CUST, sha256: 'a'.repeat(64) } }], [customersC], { key: 'missing' }), 'E07', 'FR-9', 'E07 before E15');
  // FR-103 (1098539): both declarations of a converted-and-matched pair fail; the first by attribute reports E16 with no other fault.
  for (const reverse of [false, true]) {
    const refs = [{ attribute: AN, target: CUST }, { ...linesRefs[0], target: { ...ACC, sha256: 'b'.repeat(64) } }];
    no24(lines24(reverse ? [...refs].reverse() : refs, [accountsC, customersC]), 'E16', 'FR-103 FR-108',
      `the conversion first by attribute, otherwise valid, its attribute matched by a later declaration with a wrong digest (${reverse ? 'given second' : 'given first'})`);
  }
  no24(orders24([{ attribute: 'att:#/Customer', target: { ...CUST, sha256: 'a'.repeat(64) } }]), 'E15', 'FR-9', 'for one declaration, E15 before E14');
  no24(search24([{ attribute: 'att:#/issues/[]/fields/components', target: pinOf(provisionalT) }], [provisionalT]), 'E14', 'FR-9', 'for one declaration, E14 before E16');
  no24(lines24([{ ...linesRefs[0], attribute: 'att:#/Amount', match: [pair(AN, AN)] }]), 'E14', 'FR-9', 'with match, for one declaration, E14 before E16');
  for (const reverse of [false, true]) {
    const refs = [{ attribute: CID, target: ACC }, { attribute: 'att:#/Total', target: { ...CUST, sha256: 'a'.repeat(64) } }];
    no24(orders24(reverse ? [...refs].reverse() : refs, [customersC, accountsC]), 'E16', 'FR-9 FR-108',
      `of two failing declarations, the first by attribute reports (its E16 before the other's E15; ${reverse ? 'given second' : 'given first'})`);
  }
}
