import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';

// playground/view-model.mjs -- the playground's view model (NSC-GEN v0.5.1 §10, FR-74 to FR-79, FR-111 to FR-114).
// toViewModel and toTargetsView are pure functions: no DOM, no clock, no I/O, and they never change their arguments.
// playground/main.mjs renders what they return.

const CANDIDATES = 'NSC-GEN-N03';
// FR-78: the first key option, standing for no key. No eligible name is empty (an empty CSV header is E06, FR-24, and
// an empty JSON name at the record node is left out with N06, FR-26), so it never collides with a field's name, and a
// field whose name is the word none is an option of its own.
const NO_KEY = '';
// FR-112: the identity strategies whose components are a key.
const KEYED = ['direct', 'composite', 'observation'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const listOf = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v));
// FR-114: nothing in a held target is converted to text; a value that is not a string is written as the empty string.
const stringOrEmpty = (v) => (typeof v === 'string' ? v : '');
const counted = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// FR-79: JSON indented by two spaces; nothing to show is the empty string.
function pretty(value) {
  if (value === null || value === undefined) return '';
  try {
    const out = JSON.stringify(value, null, 2);
    return typeof out === 'string' ? out : '';
  } catch {
    return '';
  }
}

function generationOf(contract) {
  const extensions = isObject(contract.extensions) ? contract.extensions : {};
  const generation = extensions['nsc-gen:generation'];
  return isObject(generation) ? generation : {};
}

function entitiesOf(contract) {
  return listOf(contract.entities).filter(isObject);
}

function attributesOf(entity) {
  return listOf(entity && entity.attributes).filter(isObject);
}

function entityName(entity) {
  return typeof entity.name === 'string' ? entity.name : stringOrEmpty(entity.id);
}

// FR-112: an entity's key, its components written by name, or by id when no attribute has it.
function keyText(entity) {
  const identity = isObject(entity.identity) ? entity.identity : {};
  if (identity.strategy === 'provisional') return 'no key (provisional)';
  const components = listOf(identity.components).filter((c) => typeof c === 'string');
  if (!KEYED.includes(identity.strategy) || components.length === 0) return 'no key';
  const attributes = attributesOf(entity);
  const names = components.map((id) => {
    const attribute = attributes.find((a) => a.id === id);
    return attribute && typeof attribute.name === 'string' ? attribute.name : id;
  });
  return `key ${names.join(' + ')}`;
}

// FR-114: a target's digest, or the empty string when it cannot be computed.
function digestOf(contract) {
  try {
    return stringOrEmpty(NSCValidator.hash(contract));
  } catch {
    return '';
  }
}

// A held target with its digest computed once. One that is not a plain object has no contractId and no entities.
function readTarget(target) {
  const t = isObject(target) ? target : {};
  const contract = isObject(t.contract) ? t.contract : {};
  return {
    name: stringOrEmpty(t.name),
    contractId: stringOrEmpty(contract.contractId),
    sha256: digestOf(t.contract),
    entities: entitiesOf(contract),
  };
}

// FR-111: the first held target that matches a reference's pin, and its first entity with the pinned id; else null.
function matchOf(value, held) {
  const target = value.kind === 'reference' && isObject(value.targetEntity) ? value.targetEntity : {};
  const pin = isObject(target.contract) ? target.contract : {};
  if (typeof pin.contractId !== 'string' || typeof pin.sha256 !== 'string' || typeof target.entity !== 'string') return null;
  const digest = pin.sha256.toLowerCase();
  for (const h of held) {
    if (h.sha256 === '' || h.contractId !== pin.contractId || h.sha256.toLowerCase() !== digest) continue;
    const entity = h.entities.find((e) => e.id === target.entity);
    if (entity) return { target: h, entity };
  }
  return null;
}

// FR-113, FR-114: one view per held target, in the order held; pinnedBy follows the contract's order.
function targetViews(held, contract) {
  const pinnedBy = new Map(held.map((h) => [h, []]));
  for (const e of isObject(contract) ? entitiesOf(contract) : []) {
    for (const a of attributesOf(e)) {
      const match = isObject(a.value) ? matchOf(a.value, held) : null;
      if (match) pinnedBy.get(match.target).push(text(a.name));
    }
  }
  return held.map((h) => ({
    name: h.name,
    contractId: h.contractId,
    sha256: h.sha256,
    entities: h.entities.map((e) => `${entityName(e)} (${stringOrEmpty(e.id)}), ${keyText(e)}`),
    pinnedBy: pinnedBy.get(h),
  }));
}

// FR-74: READY, or REFUSED: <code> followed by the error message.
function verdictOf(result, ready) {
  if (ready) return 'READY';
  const error = isObject(result.error) ? result.error : {};
  const code = typeof error.code === 'string' && error.code !== '' ? error.code : 'NSC-GEN-E99';
  const message = text(error.message);
  return message === '' ? `REFUSED: ${code}` : `REFUSED: ${code} \u2014 ${message}`;
}

// FR-75: the records examined are the record entity's sample size (FR-17), read from its first attribute with evidence.
function recordsExamined(entity) {
  for (const a of attributesOf(entity)) {
    if (isObject(a.evidence) && typeof a.evidence.sampleSize === 'number') return a.evidence.sampleSize;
  }
  return 0;
}

// FR-75: one line. Entities are named only when there are more than one; attributes are counted in all entities.
function summaryOf(contract, entities, sampled) {
  const records = recordsExamined(entities[0]);
  const attributes = entities.reduce((n, e) => n + attributesOf(e).length, 0);
  const generation = generationOf(contract);
  const omitted = listOf(generation.omitted).length;
  const sampling = isObject(generation.sampling) ? generation.sampling : {};
  const parts = [`${counted(records, 'record', 'records')} examined`];
  if (entities.length > 1) parts.push(`${entities.length} entities written`);
  parts.push(`${counted(attributes, 'attribute', 'attributes')} written`);
  parts.push(`${counted(omitted, 'member', 'members')} left out`);
  if (sampled || sampling.applied === true) parts.push(`sample of ${counted(records, 'record', 'records')}`);
  return parts.join(', ');
}

// FR-76, G26: for each attribute id, the sum of the counts of the multiline entries (FR-52) that name it.
function multilineTotals(entries) {
  const totals = new Map();
  for (const e of listOf(entries)) {
    if (!isObject(e) || typeof e.attribute !== 'string' || typeof e.count !== 'number') continue;
    totals.set(e.attribute, (totals.get(e.attribute) || 0) + e.count);
  }
  return totals;
}

// FR-76: the kind column. A reference inside the contract names its target entity. A reference to another contract
// names the entity and key of the held target that matches its pin (G28), or, with none, the entity as pinned.
function kindText(value, entityNames, held) {
  const kind = text(value.kind);
  if (kind !== 'reference') return kind;
  const target = value.targetEntity;
  if (typeof target === 'string') return `reference to ${entityNames.has(target) ? entityNames.get(target) : target}`;
  if (isObject(target)) {
    const pin = isObject(target.contract) ? target.contract : {};
    const match = matchOf(value, held);
    const name = match ? `${entityName(match.entity)} (${keyText(match.entity)})` : text(target.entity);
    return `reference to ${name} in ${text(pin.contractId)}`;
  }
  return kind;
}

// FR-76: entity, name, kind, max, locator, present (n of N), multi-line. An attribute with no source and no evidence
// (FR-104's match form) has empty locator and present cells.
function attributeRow(name, attribute, entityNames, totals, held) {
  const value = isObject(attribute.value) ? attribute.value : {};
  const cardinality = isObject(value.cardinality) ? value.cardinality : {};
  const source = isObject(attribute.source) ? attribute.source : null;
  const locator = source !== null && isObject(source.locator) ? text(source.locator.expression) : '';
  const evidence = isObject(attribute.evidence) ? attribute.evidence : null;
  const present = evidence !== null ? `${text(evidence.occurrences)} of ${text(evidence.sampleSize)}` : '';
  const id = typeof attribute.id === 'string' ? attribute.id : null;
  const multiline = id !== null && totals.has(id) ? String(totals.get(id)) : '';
  return [name, text(attribute.name), kindText(value, entityNames, held), text(cardinality.max), locator, present, multiline];
}

// FR-76: rows follow the contract, entity by entity, each entity's attributes in order.
function rowsOf(contract, entities, held) {
  const names = new Map();
  for (const e of entities) if (typeof e.id === 'string' && !names.has(e.id)) names.set(e.id, entityName(e));
  const totals = multilineTotals(generationOf(contract).multiline);
  const rows = [];
  for (const e of entities) {
    const name = entityName(e);
    for (const a of attributesOf(e)) rows.push(attributeRow(name, a, names, totals, held));
  }
  return rows;
}

// FR-78: the empty string first, standing for no key, then each name held by exactly one attribute of the record
// entity, of kind other than object and reference, with max 1, valued as itself.
function keyOptionsOf(entity) {
  const attributes = attributesOf(entity);
  const holders = new Map();
  for (const a of attributes) if (typeof a.name === 'string') holders.set(a.name, (holders.get(a.name) || 0) + 1);
  const options = [NO_KEY];
  for (const a of attributes) {
    if (typeof a.name !== 'string' || holders.get(a.name) !== 1 || options.includes(a.name)) continue;
    const value = isObject(a.value) ? a.value : {};
    const cardinality = isObject(value.cardinality) ? value.cardinality : {};
    if (value.kind === 'object' || value.kind === 'reference' || cardinality.max !== 1) continue;
    options.push(a.name);
  }
  return options;
}

// FR-77: code, message and items; a notice without items has an empty list.
function noticesOf(result) {
  return listOf(result.notices).filter(isObject).map((n) => ({
    code: text(n.code),
    message: text(n.message),
    items: listOf(n.items).map(text),
  }));
}

// FR-78: the candidates of FR-12, from N03's items, only when there are two or more.
function recordSetOptionsOf(notices) {
  const n03 = notices.find((n) => n.code === CANDIDATES);
  return n03 && n03.items.length >= 2 ? n03.items.slice() : [];
}

function build(result, options) {
  const r = isObject(result) ? result : {};
  const contract = isObject(r.contract) ? r.contract : null;
  const ready = r.ok === true && contract !== null;
  const sampled = isObject(options) && options.sampled === true;
  const held = listOf(isObject(options) ? options.targets : []).map(readTarget);
  const notices = noticesOf(r);
  const entities = ready ? entitiesOf(contract) : [];
  return {
    verdict: verdictOf(r, ready),
    verdictKey: ready ? 'ready' : 'refused',
    summary: ready ? summaryOf(contract, entities, sampled) : '',
    rows: ready ? rowsOf(contract, entities, held) : [],
    notices,
    keyOptions: ready ? keyOptionsOf(entities[0]) : [NO_KEY],
    recordSetOptions: recordSetOptionsOf(notices),
    targets: targetViews(held, ready ? contract : null),
    contractText: pretty(r.contract),
    reportText: pretty(r.report),
  };
}

// FR-114: one view per target, in the order given. With no contract, nothing pins them.
export function toTargetsView(targets, contract) {
  try {
    return targetViews(listOf(targets).map(readTarget), contract);
  } catch {
    return [];
  }
}

export function toViewModel(result, options) {
  try {
    return build(result, options);
  } catch {
    return {
      verdict: 'REFUSED: NSC-GEN-E99',
      verdictKey: 'refused',
      summary: '',
      rows: [],
      notices: [],
      keyOptions: [NO_KEY],
      recordSetOptions: [],
      targets: [],
      contractText: '',
      reportText: '',
    };
  }
}
