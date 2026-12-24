// Pinned test for module `references` (src/references.mjs). Covers: FR-101, FR-102, FR-103, FR-104, FR-105, FR-106, FR-108.
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md), §6.3. applyReferences(contract, ctx) receives the assembled contract, without
// provenance.contractSha256 (§11). Its input contracts are NSC-GEN's documented outputs: §16 to §18's expected contracts as
// they are (no reference is declared in them), and Annex D's (§19) with exactly the differences §19 lists reversed, which is
// NSC-GEN's output for the same call with no references. Every expected contract is the input with FR-104 to FR-106 applied.
// The readings of FR-103 (a converted attribute matched by another; a component T holds no attribute for), FR-104 (a match
// attribute's absence in a declared entity) and FR-57/FR-63 (N11's items) follow the spec as clarified at 1098539.
import { assert } from './_assert.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = new URL('../src/references.mjs', import.meta.url);
if (existsSync(fileURLToPath(SRC))) {
  const { applyReferences } = await import(SRC.href);
  const { NSCValidator: V } = await import('../vendor/nsc-validator/src/nsc-validator.mjs');
  const { canonicalize: canon } = await import('../vendor/nsc-validator/src/jcs.mjs');
  const AT = '2026-12-02T00:00:00Z';
  const read = n => JSON.parse(readFileSync(new URL('./fixtures/' + n, import.meta.url), 'utf8'));
  const assembled = c => { const x = structuredClone(c); delete x.provenance.contractSha256; return x; };
  const RECORD_ABSENCE = { missing: 'no-observation', null: 'no-value', emptyString: 'no-value', emptyArray: 'not-applicable' };

  // ---- Inputs ----
  const customers = read('customers.contract.json'), accounts = read('accounts.contract.json');
  const ordersRefs = read('orders.references.json'), linesRefs = read('lines.references.json');
  const ordersOut = assembled(read('orders.contract.json')), linesOut = assembled(read('lines.contract.json'));
  // §19, "Compared with the same call with no references, exactly these members differ", reversed.
  const undeclared = (out, edit) => {
    const x = structuredClone(out);
    x.contractVersion = '1.0'; delete x.profile;
    x.validation.failOnUnresolvedReference = true;
    x.provenance.decisions = x.provenance.decisions.slice(0, 1);   // the key's decision (FR-43) only
    edit(x); return x;
  };
  const ordersIn = undeclared(ordersOut, x => { x.entities[0].attributes[1].value = { kind: 'string', cardinality: { min: 0, max: 1 } }; });
  const linesIn = undeclared(linesOut, x => { x.entities[0].attributes = x.entities[0].attributes.filter(a => a.id !== 'att:account'); });
  const teamsIn = assembled(read('teams.contract.json'));         // §16: provisional identity, no decisions
  const searchIn = assembled(read('jira-search.contract.json'));  // §17: labels (string, max *), components (object)
  const usersIn = assembled(read('jira-users.contract.json'));    // §18: two entities, two references, FR-46's decision
  const usersDecl = read('jira-users.entities.json');
  const ctxOf = (contract, references, targets, extra = {}) => ({
    name: contract.source.artifacts[0].name, sha256: contract.source.artifacts[0].sha256, generatedAt: AT,
    system: contract.source.system, contractId: contract.contractId, entityName: contract.entities[0].name,
    recordSet: null, key: null, decidedBy: 'caller', entities: [], references, targets, ...extra });

  // ---- Targets: the two of Annex D, and hand-edited ones (a target is any contract the caller supplies) ----
  const PIN = (t, entity = 'ent:#') => ({ contractId: t.contractId, sha256: V.hash(t), entity });
  const variant = (base, contractId, edit) => {
    const t = structuredClone(base); t.contractId = contractId; edit(t);
    delete t.provenance.contractSha256; t.provenance.contractSha256 = V.hash(t); return t;
  };
  const withIdentity = identity => t => { t.entities[0].identity = identity; };
  const provisional = variant(customers, 'nsc:example:provisional', withIdentity({ strategy: 'provisional', components: ['att:#/Customer%20ID'] }));
  const observation1 = variant(customers, 'nsc:example:observed', withIdentity({ strategy: 'observation', components: ['att:#/Customer%20ID'] }));
  const observation2 = variant(customers, 'nsc:example:observed-two', withIdentity({ strategy: 'observation', components: ['att:#/Customer%20ID', 'att:#/Name'] }));
  // accounts with integer components, so that string attributes matched to them differ in kind (G22).
  const accountsInt = variant(accounts, 'nsc:example:accounts-int', t => {
    for (const a of t.entities[0].attributes.slice(0, 2)) { a.value.kind = 'integer'; a.evidence.typeDistribution = { integer: 3 }; }
  });
  // accounts whose second component only is an integer.
  const accountsMixed = variant(accounts, 'nsc:example:accounts-mixed', t => {
    const a = t.entities[0].attributes[1]; a.value.kind = 'integer'; a.evidence.typeDistribution = { integer: 3 };
  });
  // FR-103 (1098539): T's attribute for a component is its first with that id; with none, no kind is compared.
  const accountsNoLineCode = variant(accountsInt, 'nsc:example:accounts-no-line-code', t => {
    t.entities[0].attributes = t.entities[0].attributes.filter(a => a.id !== 'att:#/Line%20Code');
  });
  const customersNoKey = variant(customers, 'nsc:example:customers-no-key', t => {
    t.entities[0].attributes = t.entities[0].attributes.filter(a => a.id !== 'att:#/Customer%20ID');
  });
  const lineCodeTwice = integerFirst => variant(accounts, 'nsc:example:accounts-line-code-twice', t => {
    const copy = structuredClone(t.entities[0].attributes[1]); copy.value.kind = 'integer'; copy.evidence.typeDistribution = { integer: 3 };
    t.entities[0].attributes.splice(integerFirst ? 1 : 2, 0, copy);
  });
  // customers with an integer key, for an N11 item whose id holds %20.
  const customersInt = variant(customers, 'nsc:example:customers-int', t => {
    const a = t.entities[0].attributes[0]; a.value.kind = 'integer'; a.evidence.typeDistribution = { integer: 3 };
  });
  // Two entities with the id ent:#: FR-101's T is the first.
  const twice = directFirst => variant(customers, 'nsc:example:twice', t => {
    const other = { ...structuredClone(t.entities[0]), identity: { strategy: 'provisional', components: ['att:#/Customer%20ID'] } };
    if (directFirst) t.entities.push(other); else t.entities.unshift(other);
  });

  // ---- Declarations ----
  const CUST = ordersRefs[0].target, ACC = linesRefs[0].target, MATCH = linesRefs[0].match;
  const CID = 'att:#/Customer%20ID', AN = 'att:#/Account%20Number', LC = 'att:#/Line%20Code', AMOUNT = 'att:#/Amount';
  const m = (attribute, targetComponent) => ({ attribute, targetComponent });
  const byKey = (attribute, target = CUST) => ({ attribute, target: { ...target } });
  const byMatch = (attribute, match, target = ACC, name) => ({ attribute, ...(name ? { name } : {}), target: { ...target }, match: match.map(x => ({ ...x })) });

  // ---- Expected contracts: the input with exactly FR-104 to FR-106 applied ----
  const targetEntity = t => ({ contract: { contractId: t.contractId, sha256: t.sha256 }, entity: t.entity });
  const declared = (input, edit) => {
    const x = structuredClone(input);
    x.contractVersion = '1.1'; x.profile = 'nsc-exec/2'; x.validation.failOnUnresolvedReference = false;
    const decisions = edit(x);   // the new entries, in order of attribute (FR-106)
    x.provenance.decisions = [...(x.provenance.decisions ?? []), ...decisions];
    return x;
  };
  const convert = (x, e, k, t, by = 'caller', at = AT) => {   // G17
    const a = x.entities[e].attributes[k], proposed = a.value;
    a.value = { kind: 'reference', cardinality: proposed.cardinality, targetEntity: targetEntity(t), containment: 'referenced' };
    return { target: `/entities/${e}/attributes/${k}/value`, outcome: 'overridden', proposed, by, at };
  };
  const add = (x, e, id, name, t, match, by = 'caller', at = AT) => {   // G18
    const list = x.entities[e].attributes;
    list.push({ id, name, discoveryStatus: 'declared',
      value: { kind: 'reference', cardinality: { min: 0, max: 1 }, targetEntity: targetEntity(t), containment: 'referenced', match }, absence: RECORD_ABSENCE });
    return { target: `/entities/${e}/attributes/${list.length - 1}`, outcome: 'overridden', by, at };
  };

  // ---- Calling the module ----
  const mutated = [];
  const run = (contract, references, targets, label, extra = {}) => {
    const ctx = ctxOf(contract, references, targets, extra), before = canon([contract, ctx]);
    let r;
    try { r = applyReferences(contract, ctx); } catch { assert(false, `FR-104: ${label}: applyReferences returns without throwing`); return {}; }
    if (canon([contract, ctx]) !== before) mutated.push(label);
    return r && typeof r === 'object' ? r : {};
  };
  const pairs = r => Array.isArray(r.notices) ? r.notices.map(n => [n.code, n.items ?? null]) : null;
  const gives = (r, expected, notices, id, label) => {
    assert(!r.error && canon(r.contract ?? null) === canon(expected), `${id}: ${label}: the contract`);
    assert(canon(pairs(r)) === canon(notices), `${id}: ${label}: the notices`);
  };
  const refuses = (r, code, id, label) => assert(r.error?.code === 'NSC-GEN-' + code, `${id}: ${label} is ${code}`);
  const N11 = items => [['NSC-GEN-N11', items]];

  // ---- No declaration (§11): the contract it received, and no notices ----
  for (const [input, name, extra] of [[ordersIn, 'orders.csv', { key: 'Order ID' }], [teamsIn, 'teams.csv', {}], [usersIn, 'jira-users.json', { entities: usersDecl }]]) {
    for (const [targets, how] of [[[], 'no target'], [[customers, accounts], 'targets no declaration pins']]) {
      const r = run(input, [], targets, `${name}, ${how}`, extra);
      gives(r, input, [], 'FR-105', `${name} with no declaration and ${how}: unchanged, version 1.0 and no profile`);
    }
  }

  // ---- Annex D (§19) ----
  const orders = run(ordersIn, ordersRefs, [customers], 'orders.csv', { key: 'Order ID' });
  gives(orders, ordersOut, [], 'FR-104 FR-105 FR-106', 'orders.csv with orders.references.json: orders.contract.json without its contractSha256 (G17)');
  assert(orders.contract && orders.contract !== ordersIn, 'FR-104: a new contract is returned for a declaration');
  assert(canon(orders.contract?.entities?.[0]?.attributes?.[1]?.value) === canon({ kind: 'reference', cardinality: { min: 0, max: 1 },
    targetEntity: { contract: { contractId: 'nsc:example:customers', sha256: '0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1' }, entity: 'ent:#' },
    containment: 'referenced' }), 'FR-104: orders.csv: att:#/Customer%20ID\'s value is the reference of §19');
  assert(canon(orders.contract?.provenance?.decisions?.[1]) === canon({ target: '/entities/0/attributes/1/value', outcome: 'overridden',
    proposed: { kind: 'string', cardinality: { min: 0, max: 1 } }, by: 'caller', at: AT }), 'FR-106: orders.csv: the decision at the value, after the key\'s, proposing the replaced value');
  assert(orders.contract?.contractVersion === '1.1' && orders.contract?.profile === 'nsc-exec/2' && orders.contract?.validation?.failOnUnresolvedReference === false,
    'FR-105: orders.csv: version 1.1, profile nsc-exec/2, failOnUnresolvedReference false');
  const lines = run(linesIn, linesRefs, [accounts], 'lines.csv', { key: 'Line ID' });
  gives(lines, linesOut, [], 'FR-104 FR-105 FR-106', 'lines.csv with lines.references.json: lines.contract.json without its contractSha256 (G18)');
  assert(canon(lines.contract?.entities?.[0]?.attributes?.slice(0, 4)) === canon(linesIn.entities[0].attributes), 'FR-104: lines.csv: the matched attributes are unchanged');
  assert(canon(lines.contract?.provenance?.decisions?.[1]) === canon({ target: '/entities/0/attributes/4', outcome: 'overridden', by: 'caller', at: AT }),
    'FR-106: lines.csv: the decision at the new attribute has no proposed');
  {
    const freeze = v => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
    const c = freeze(structuredClone(ordersIn)), ctx = freeze(ctxOf(c, structuredClone(ordersRefs), [structuredClone(customers)], { key: 'Order ID' }));
    let r; try { r = applyReferences(c, ctx); } catch { r = null; }
    assert(canon(r?.contract ?? null) === canon(ordersOut), 'FR-104: a deep-frozen contract and Ctx are accepted and give the same contract');
  }

  // ---- FR-101: the pin ----
  const ord = (target, targets, label) => run(ordersIn, [byKey(CID, target)], targets, label, { key: 'Order ID' });
  refuses(ord(CUST, [], 'no target'), 'E15', 'FR-101', 'a pin with no target supplied');
  refuses(ord({ ...CUST, contractId: 'nsc:example:clients' }, [customers], 'other contractId'), 'E15', 'FR-101', 'no supplied target with the declared contractId');
  refuses(ord({ ...CUST, sha256: V.hash(accounts) }, [customers, accounts], 'other digest'), 'E15', 'FR-101', 'the right contractId with another digest');
  refuses(ord({ ...CUST, entity: 'ent:customer' }, [customers], 'no such entity'), 'E15', 'FR-101', 'the pinned entity not defined by the target');
  const staleDigest = structuredClone(customers); staleDigest.provenance.contractSha256 = 'f'.repeat(64);
  gives(ord(CUST, [staleDigest], 'stale recorded digest'), ordersOut, [], 'FR-101', 'the digest is computed with NSCValidator.hash, not read from the target\'s provenance');
  const edited = structuredClone(customers); edited.entities[0].name = 'client';   // its recorded contractSha256 still equals the pin
  refuses(ord(CUST, [edited], 'edited content'), 'E15', 'FR-101', 'a target whose recorded contractSha256 equals the pin but whose content does not');
  gives(ord(CUST, [edited, customers], 'two with the contractId'), ordersOut, [], 'FR-101', 'of two targets with the declared contractId, the one with the declared digest is pinned');
  const reorder = v => Array.isArray(v) ? v.map(reorder) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reorder(x)])) : v;
  gives(ord(CUST, [reorder(customers)], 'reordered target'), ordersOut, [], 'FR-101', 'a target re-serialized with its members in another order still matches its pin (I-22)');
  const UPPER = { ...CUST, sha256: CUST.sha256.toUpperCase() };
  gives(ord(UPPER, [customers], 'upper-case pin'), declared(ordersIn, x => [convert(x, 0, 1, UPPER)]), [], 'FR-101 FR-104', 'the pin in upper-case hex is accepted and written as declared');
  gives(ord(CUST, [accounts, customers, provisional], 'unpinned targets'), ordersOut, [], 'FR-101', 'targets no declaration pins are ignored');
  gives(ord(CUST, [customers, structuredClone(customers)], 'two matching targets'), ordersOut, [], 'FR-101', 'two supplied targets that both match');
  const directFirst = twice(true), provisionalFirst = twice(false);
  gives(ord(PIN(directFirst), [directFirst], 'direct entity first'), declared(ordersIn, x => [convert(x, 0, 1, PIN(directFirst))]), [], 'FR-101 FR-103',
    'the pinned entity is the first with the declared id: a direct one is accepted');
  refuses(ord(PIN(provisionalFirst), [provisionalFirst], 'provisional entity first'), 'E16', 'FR-101 FR-103', 'the pinned entity is the first with the declared id: a provisional one');

  // ---- FR-102: the declared attribute ----
  refuses(run(ordersIn, [byKey('att:#/Customer%20Id')], [customers], 'unknown'), 'E14', 'FR-102', 'an attribute id the contract does not hold');
  refuses(run(ordersIn, [byKey('att:#/Order%20ID')], [customers], 'record key', { key: 'Order ID' }), 'E14', 'FR-102', 'the record entity\'s direct key');
  refuses(run(usersIn, [byKey('att:user/accountId')], [customers], 'entity key', { entities: usersDecl }), 'E14', 'FR-102', 'a declared entity\'s key');
  refuses(run(searchIn, [byKey('att:#/issues/[]/fields/components')], [customers], 'object'), 'E14', 'FR-102', 'an attribute of kind object');
  refuses(run(usersIn, [byKey('att:#/issues/[]/fields/assignee')], [customers], 'reference', { entities: usersDecl }), 'E14', 'FR-102',
    'Annex C\'s att:#/issues/[]/fields/assignee, already of kind reference');
  refuses(run(linesIn, [byMatch(AMOUNT, MATCH)], [accounts], 'held id'), 'E14', 'FR-102', 'with match, an id the contract already holds');
  refuses(run(usersIn, [byMatch('att:user/displayName', [m('att:#/issues/[]/key', AN), m('att:#/issues/[]/fields/summary', LC)])], [accounts], 'held id in another entity', { entities: usersDecl }),
    'E14', 'FR-102', 'with match, an id another entity holds');
  for (const id of ['ref:account', 'Att:account', 'account', 'att:', 'att:has space'])
    refuses(run(linesIn, [byMatch(id, MATCH)], [accounts], id), 'E14', 'FR-102', `with match, the new id ${JSON.stringify(id)}, which is not an att: stable id`);
  gives(run(searchIn, [byKey('att:#/issues/[]/key')], [customers], 'provisional component'), declared(searchIn, x => [convert(x, 0, 0, CUST)]), [], 'FR-102 FR-104',
    'the component of a provisional identity may become a reference: only a direct key may not (FR-45); the identity is unchanged');
  gives(run(searchIn, [byKey('att:#/issues/[]/fields/labels')], [customers], 'array of strings'), declared(searchIn, x => [convert(x, 0, 2, CUST)]), [], 'FR-104',
    'a reference on an array of strings keeps max * and every other member');
  gives(run(usersIn, [byKey('att:user/displayName')], [customers], 'declared entity attribute', { entities: usersDecl }), declared(usersIn, x => [convert(x, 1, 1, CUST)]), [],
    'FR-104 FR-106', 'a reference on a declared entity\'s attribute keeps every other member; its decision follows FR-46\'s');

  // ---- FR-103: the target and the match ----
  refuses(run(ordersIn, [byKey(CID, PIN(provisional))], [provisional], 'provisional'), 'E16', 'FR-103', 'without match, a target with provisional identity');
  refuses(run(linesIn, [byKey(AN, ACC)], [accounts], 'composite'), 'E16', 'FR-103', 'without match, a target with composite identity');
  refuses(run(ordersIn, [byKey(CID, PIN(observation2))], [observation2], 'observation, two'), 'E16', 'FR-103', 'without match, a target with observation identity on two components');
  gives(run(ordersIn, [byKey(CID, PIN(observation1))], [observation1], 'observation, one'), declared(ordersIn, x => [convert(x, 0, 1, PIN(observation1))]), [], 'FR-103 FR-104',
    'without match, a target with observation identity on one component is accepted');
  const custMatch = [m(CID, 'att:#/Customer%20ID')];
  gives(run(ordersIn, [byMatch('att:customer', custMatch, CUST)], [customers], 'match on a direct target'), declared(ordersIn, x => [add(x, 0, 'att:customer', 'customer', CUST, custMatch)]), [],
    'FR-103 FR-104', 'with match, a direct target: a new attribute after the others, named from its id, with FR-28\'s absence');
  refuses(run(ordersIn, [byMatch('att:customer', custMatch, PIN(provisional))], [provisional], 'match on provisional'), 'E16', 'FR-103', 'with match, a provisional target whose components otherwise agree');
  for (const [match, label] of [
    [[m(LC, LC), m(AN, AN)], 'the components in the wrong order'],
    [[m(AN, AN)], 'a component missing'],
    [[...MATCH, m(AMOUNT, 'att:#/Description')], 'an extra component'],
    [[m('att:#/Account%20No', AN), m(LC, LC)], 'a matched attribute the contract does not hold'],
    [[m(AN, AN), m(AN, LC)], 'one attribute matched twice'],
  ]) refuses(run(linesIn, [byMatch('att:account', match)], [accounts], label), 'E16', 'FR-103', `with match, ${label}`);
  refuses(run(searchIn, [byMatch('att:account', [m('att:#/issues/[]/key', AN), m('att:#/issues/[]/fields/labels', LC)])], [accounts], 'max *'), 'E16', 'FR-103', 'a matched attribute with max *');
  refuses(run(searchIn, [byMatch('att:account', [m('att:#/issues/[]/key', AN), m('att:#/issues/[]/fields/components', LC)])], [accounts], 'object'), 'E16', 'FR-103', 'a matched attribute of kind object');
  refuses(run(usersIn, [byMatch('att:account', [m('att:#/issues/[]/key', AN), m('att:#/issues/[]/fields/assignee', LC)])], [accounts], 'reference', { entities: usersDecl }),
    'E16', 'FR-103', 'a matched attribute of kind reference');
  refuses(run(usersIn, [byMatch('att:account', [m('att:#/issues/[]/key', AN), m('att:user/displayName', LC)])], [accounts], 'two entities', { entities: usersDecl }),
    'E16', 'FR-103', 'matched attributes of two entities');
  const issueMatch = [m('att:#/issues/[]/key', AN), m('att:#/issues/[]/fields/summary', LC)], userMatch = [m('att:user/accountId', AN), m('att:user/displayName', LC)];
  gives(run(usersIn, [byMatch('att:account', issueMatch)], [accounts], 'issue match', { entities: usersDecl }), declared(usersIn, x => [add(x, 0, 'att:account', 'account', ACC, issueMatch)]), [],
    'FR-103 FR-104 FR-106', 'the entity of the matched attributes receives the new attribute (the record entity); its decision follows FR-46\'s');
  const inUser = run(usersIn, [byMatch('att:account', userMatch, ACC, 'Account')], [accounts], 'user match', { entities: usersDecl });
  gives(inUser, declared(usersIn, x => [add(x, 1, 'att:account', 'Account', ACC, userMatch)]), [],
    'FR-103 FR-104', 'the entity of the matched attributes receives the new attribute (a declared entity), with the declared name and FR-28\'s absence');
  assert(canon(inUser.contract?.entities?.[1]?.attributes?.[3]?.absence) === canon(RECORD_ABSENCE),
    'FR-104: a match attribute of a declared entity has FR-28\'s absence (null: no-value): FR-97 does not apply to an attribute that locates nothing');
  // An attribute that one declaration converts may not be matched by another, whichever comes first (G23).
  gives(run(linesIn, [byKey(AN)], [customers], 'conversion alone'), declared(linesIn, x => [convert(x, 0, 1, CUST)]), [], 'FR-103 FR-104', 'control: the conversion alone is accepted');
  for (const id of ['att:account', 'att:!account']) for (const matchFirst of [false, true]) {
    const refs = matchFirst ? [byMatch(id, MATCH), byKey(AN)] : [byKey(AN), byMatch(id, MATCH)];
    refuses(run(linesIn, refs, [accounts, customers], `conflict ${id}`), 'E16', 'FR-103 FR-108',
      `an attribute one declaration converts is matched by another (the match ${id} ${id < AN ? 'before' : 'after'} the conversion by attribute, ${matchFirst ? 'first' : 'second'} in the array)`);
  }
  // FR-103 (1098539): both declarations of such a pair fail, so the first by attribute reports E16 even with no other fault;
  // a first declaration that has an earlier fault of its own reports that one (FR-9: E15, then E14, then E16).
  const wrongDigest = { ...ACC, sha256: 'b'.repeat(64) };
  for (const reverse of [false, true]) {
    const order = list => reverse ? [...list].reverse() : list, how = reverse ? 'given in reverse' : 'given in order';
    refuses(run(linesIn, order([byKey(AN), byMatch('att:account', MATCH, wrongDigest)]), [accounts, customers], 'pair, later match pin wrong'), 'E16', 'FR-103 FR-108',
      `the conversion first by attribute and otherwise valid, its attribute matched by a later declaration whose digest is wrong: E16 (${how})`);
    refuses(run(linesIn, order([byMatch('att:!account', MATCH, wrongDigest), byKey(AN)]), [accounts, customers], 'pair, first match pin wrong'), 'E15', 'FR-101 FR-103 FR-108',
      `the match first by attribute with a wrong digest, its attribute converted by a later declaration: its own E15 comes before its E16 (${how})`);
  }

  // ---- FR-103: kinds that differ (G22), notice N11 ----
  gives(run(linesIn, [byKey(AMOUNT)], [customers], 'integer to string'), declared(linesIn, x => [convert(x, 0, 3, CUST)]), N11([AMOUNT]), 'FR-103 FR-104',
    'an integer column declared to a string key is written, and listed in N11');
  gives(run(usersIn, [byKey('att:user/active')], [customers], 'boolean to string', { entities: usersDecl }), declared(usersIn, x => [convert(x, 1, 2, CUST)]), N11(['att:user/active']), 'FR-103',
    'a boolean attribute of a declared entity declared to a string key is written, and listed in N11');
  const ACCI = PIN(accountsInt), swapped = [m(LC, AN), m(AN, LC)], straight = [m(AN, AN), m(LC, LC)];
  gives(run(linesIn, [byMatch('att:account', swapped, ACCI)], [accountsInt], 'strings to integers'), declared(linesIn, x => [add(x, 0, 'att:account', 'account', ACCI, swapped)]), N11([LC, AN]),
    'FR-103 FR-104', 'strings matched to integer components are written; N11 lists them in the target\'s component order, not in CISM or id order');
  gives(run(linesIn, [byMatch('att:p', swapped, ACCI), byMatch('att:q', straight, ACCI)], [accountsInt], 'mismatched twice'),
    declared(linesIn, x => [add(x, 0, 'att:p', 'p', ACCI, swapped), add(x, 0, 'att:q', 'q', ACCI, straight)]), N11([LC, AN]), 'FR-103 FR-108',
    'an attribute mismatched in two declarations is listed once, at its first place');
  gives(run(linesIn, [byMatch('att:account', straight, ACCI), byKey(AMOUNT)], [accountsInt, customers], 'two declarations'),
    declared(linesIn, x => [convert(x, 0, 3, CUST), add(x, 0, 'att:account', 'account', ACCI, straight)]), N11([AMOUNT, AN, LC]), 'FR-103 FR-106 FR-108',
    'N11 and the decisions follow the declarations in order of attribute');
  gives(run(linesIn, [byMatch('att:account', straight, ACCI)], [accounts, accountsInt], 'kinds agree with accounts'), declared(linesIn, x => [add(x, 0, 'att:account', 'account', ACCI, straight)]), N11([AN, LC]),
    'FR-103', 'the kinds compared are those of the pinned target, not of another target that defines the same components');
  const ACCM = PIN(accountsMixed);
  gives(run(linesIn, [byMatch('att:account', straight, ACCM)], [accountsMixed], 'one component differs'), declared(linesIn, x => [add(x, 0, 'att:account', 'account', ACCM, straight)]), N11([LC]),
    'FR-103', 'each matched attribute is compared with the target attribute of the component it stands for');
  // FR-103 (1098539): T's attribute for a component is T's first with that id; when T has none, no kind is compared.
  const NOLC = PIN(accountsNoLineCode);
  gives(run(linesIn, [byMatch('att:account', straight, NOLC)], [accountsNoLineCode], 'component without attribute'), declared(linesIn, x => [add(x, 0, 'att:account', 'account', NOLC, straight)]), N11([AN]),
    'FR-103', 'a component the target holds no attribute for raises no N11; the other component is still compared');
  const NOKEY = PIN(customersNoKey);
  gives(run(linesIn, [byKey(AMOUNT, NOKEY)], [customersNoKey], 'key without attribute'), declared(linesIn, x => [convert(x, 0, 3, NOKEY)]), [],
    'FR-103', 'without match, a component the target holds no attribute for: no kind is compared, so an integer raises no N11');
  for (const integerFirst of [true, false]) {
    const t = lineCodeTwice(integerFirst), P = PIN(t);
    gives(run(linesIn, [byMatch('att:account', straight, P)], [t], 'Line Code twice'), declared(linesIn, x => [add(x, 0, 'att:account', 'account', P, straight)]), integerFirst ? N11([LC]) : [],
      'FR-103', `the kind compared is that of the target's first attribute with the component's id (${integerFirst ? 'an integer' : 'a string'} first)`);
  }
  // FR-57, FR-63 (1098539): N11's items are attribute ids written exactly as the contract writes them.
  const CINT = PIN(customersInt);
  gives(run(ordersIn, [byKey(CID, CINT)], [customersInt], 'string to integer key', { key: 'Order ID' }), declared(ordersIn, x => [convert(x, 0, 1, CINT)]), N11(['att:#/Customer%20ID']),
    'FR-103', 'a string declared to an integer key: N11 lists att:#/Customer%20ID exactly as the contract writes it, not att:#/Customer%2520ID');

  // ---- FR-104, FR-106, FR-108: order, decider and time ----
  gives(run(linesIn, [byKey(LC), byKey(AMOUNT)], [customers], 'order of decisions'), declared(linesIn, x => [convert(x, 0, 3, CUST), convert(x, 0, 2, CUST)]), N11([AMOUNT]),
    'FR-106 FR-108', 'decisions follow the order of attribute, not the attributes\' positions');
  const HIGH = 'att:｡', ASTRAL = 'att:\u{1F600}';
  gives(run(linesIn, [byMatch(HIGH, MATCH), byMatch(ASTRAL, MATCH)], [accounts], 'UTF-16 order'),
    declared(linesIn, x => [add(x, 0, ASTRAL, '\u{1F600}', ACC, MATCH), add(x, 0, HIGH, '｡', ACC, MATCH)]), [], 'FR-104 FR-106 FR-108',
    'new attributes and decisions in order of id by UTF-16 code unit (U+1F600, held as U+D83D U+DE00, before U+FF61)');
  gives(run(teamsIn, [byKey('att:#/Maintainer')], [customers], 'no earlier decision'), declared(teamsIn, x => [convert(x, 0, 3, CUST)]), [], 'FR-106',
    'a contract with no decisions gains provenance.decisions holding the declaration\'s entry');
  {
    const at = '2024-02-29T12:34:56Z', input = structuredClone(ordersIn);
    input.provenance.generatedAt = at; Object.assign(input.provenance.decisions[0], { by: 'architect', at });
    gives(run(input, ordersRefs, [customers], 'decidedBy', { key: 'Order ID', decidedBy: 'architect', generatedAt: at }), declared(input, x => [convert(x, 0, 1, CUST, 'architect', at)]), [],
      'FR-106', 'by comes from decidedBy and at from generatedAt');
  }
  {
    const refs = [byMatch('att:account', straight, ACCI), byKey(AMOUNT), byMatch('att:p', swapped, ACCI)], targets = [accountsInt, customers, accounts];
    const a = run(linesIn, refs, targets, 'forward'), b = run(linesIn, [...refs].reverse(), [...targets].reverse(), 'reversed');
    assert(a.contract && canon(a.contract) === canon(b.contract) && canon(pairs(a)) === canon(pairs(b)), 'FR-108: references and targets in reversed order give an identical contract and notices');
  }

  // ---- FR-108 with FR-9: each declaration in order of attribute; for each E15, then E14, then E16 ----
  const badPin = (attribute, target = CUST) => byKey(attribute, { ...target, sha256: 'a'.repeat(64) });
  refuses(run(ordersIn, [badPin('att:#/Missing')], [customers], 'E15 and E14'), 'E15', 'FR-101 FR-102 FR-108', 'one declaration failing the pin and the attribute: E15 first');
  refuses(run(linesIn, [badPin(AN, ACC)], [accounts], 'E15 and E16'), 'E15', 'FR-101 FR-103 FR-108', 'one declaration failing the pin and the target identity: E15 first');
  refuses(run(searchIn, [byKey('att:#/issues/[]/fields/components', PIN(provisional))], [provisional], 'E14 and E16'), 'E14', 'FR-102 FR-103 FR-108',
    'one declaration failing the attribute and the target identity: E14 before E16');
  refuses(run(linesIn, [byMatch(AMOUNT, [m(AN, AN)])], [accounts], 'E14 and E16 with match'), 'E14', 'FR-102 FR-103 FR-108', 'with match, an id already held and a component missing: E14 before E16');
  for (const reverse of [false, true]) {
    const order = list => reverse ? [...list].reverse() : list, how = reverse ? 'given in reverse' : 'given in order';
    refuses(run(linesIn, order([byKey('att:#/Aardvark'), badPin(LC)]), [customers], 'E14 first'), 'E14', 'FR-108', `of two failing declarations the first by attribute reports: E14 before a later E15 (${how})`);
    refuses(run(linesIn, order([badPin(AN), byKey('att:#/Zebra')]), [customers], 'E15 first'), 'E15', 'FR-108', `of two failing declarations the first by attribute reports: E15 before a later E14 (${how})`);
    refuses(run(linesIn, order([byKey(AN, PIN(provisional)), badPin(LC)]), [customers, provisional], 'E16 first'), 'E16', 'FR-108', `of two failing declarations the first by attribute reports: E16 before a later E15 (${how})`);
  }

  assert(mutated.length === 0, `FR-104: applyReferences leaves the contract and the Ctx it receives unchanged (changed: ${mutated.join('; ') || 'none'})`);
}
