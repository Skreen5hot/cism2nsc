// Pinned acceptance test for NSC-GEN v0.3.3: T-1 to T-12 through NSCGen only.
// Authoritative specification: 66f13639d74a6f20fd4815f440b3985abe106a68.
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
  const annex = (g, input, name, expectedNotices, reqs) => {
    const r = from(g, input, { name }, name);
    ready(g, r, name);
    eq(g, reqs, contract(r), JSON.parse(fixture(name.replace(/\.(csv|json)$/, '.contract.json'))), `${name}: entire fixed contract`);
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
  check(1, 'FR-54', NSCGen.build === 'nsc-gen/1.0.0', 'build identifier');
  check(1, 'FR-20', attrs(t1).length === 4, 'four attributes');
  loc(1, 'FR-10 FR-25', t1, 'rows', '*', 'CSV collection');
  eq(1, 'FR-34 FR-52', [artifact(t1)?.dialect, ext(t1)?.delimiterSource], [{ delimiter: ',', quoteChar: '"', headerRows: 1 }, 'detected'], 'CSV dialect');
  eq(1, 'FR-29', contract(t1)?.normalization, { deterministic: true, closedOperationVocabulary: true, defaultStringOperations: [{ operation: 'trim' }] }, 'trim policy');
  eq(1, 'FR-32 FR-52', ext(t1)?.multiline, [{ node: '#/App Codes', count: 2 }], 'two multiline cells');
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
  eq(4, 'FR-32 FR-52', ext(csvMulti)?.multiline, [{ node: '#/body', count: 2 }], 'LF/CR counted once per value, edges trimmed');
  eq(4, 'FR-32 FR-63', notices(csvMulti), [notice('08', ['#/body'])], 'CSV multiline notice');
  const edgeOnly = from(4, 'id,body\n1,"\nword\n"\n', { name: 'edge.csv' });
  eq(4, 'FR-32 FR-52', [notices(edgeOnly), ext(edgeOnly)?.multiline], [[], []], 'edge-only newlines are trimmed');
  const arrayMulti = gen(4, json([{ a: ['x\ny','z\rq','plain'] }]));
  ready(4, arrayMulti, 'multiline array');
  shape(4, arrayMulti, 'a', 'att:#/a', '$.a[*]', 'string', '*');
  eq(4, 'FR-32 FR-52', ext(arrayMulti)?.multiline, [{ node: '#/a', count: 2 }], 'array multiline count uses item values');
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
  eq(5,'FR-57 FR-52',[notices(multiPct),ext(multiPct)?.multiline],[[notice('08',['#/a%25'])],[{node:'#/a%25',count:1}]],'multiline text IDs escaped');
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
  for(let i=0;i<500;i++) {
    const [name,expected,make]=classes[i%classes.length]; const s=make();
    const label=`${name} case ${i+1}`; const r=from(11,s,{},label);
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
}
