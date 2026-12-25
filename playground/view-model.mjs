// playground/view-model.mjs -- the playground's view model (NSC-GEN v0.5 §10, FR-74 to FR-79).
// toViewModel is a pure function of a Result: no DOM, no clock, no I/O, and it never changes its argument.
// playground/main.mjs renders what it returns.

const CANDIDATES = 'NSC-GEN-N03';
// FR-78: the first key option, standing for no key. No eligible name is empty (an empty CSV header is E06, FR-24, and
// an empty JSON name at the record node is left out with N06, FR-26), so it never collides with a field's name, and a
// field whose name is the word none is an option of its own.
const NO_KEY = '';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const listOf = (v) => (Array.isArray(v) ? v : []);
const text = (v) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v));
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
  return typeof entity.name === 'string' ? entity.name : text(entity.id);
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

// FR-76: the kind column. A reference inside the contract names its target entity; a reference to another contract,
// whose entity names this contract does not hold, names the pinned entity and contract.
function kindText(value, entityNames) {
  const kind = text(value.kind);
  if (kind !== 'reference') return kind;
  const target = value.targetEntity;
  if (typeof target === 'string') return `reference to ${entityNames.has(target) ? entityNames.get(target) : target}`;
  if (isObject(target)) {
    const pin = isObject(target.contract) ? target.contract : {};
    return `reference to ${text(target.entity)} in ${text(pin.contractId)}`;
  }
  return kind;
}

// FR-76: entity, name, kind, max, locator, present (n of N), multi-line. An attribute with no source and no evidence
// (FR-104's match form) has empty locator and present cells.
function attributeRow(name, attribute, entityNames, totals) {
  const value = isObject(attribute.value) ? attribute.value : {};
  const cardinality = isObject(value.cardinality) ? value.cardinality : {};
  const source = isObject(attribute.source) ? attribute.source : null;
  const locator = source !== null && isObject(source.locator) ? text(source.locator.expression) : '';
  const evidence = isObject(attribute.evidence) ? attribute.evidence : null;
  const present = evidence !== null ? `${text(evidence.occurrences)} of ${text(evidence.sampleSize)}` : '';
  const id = typeof attribute.id === 'string' ? attribute.id : null;
  const multiline = id !== null && totals.has(id) ? String(totals.get(id)) : '';
  return [name, text(attribute.name), kindText(value, entityNames), text(cardinality.max), locator, present, multiline];
}

// FR-76: rows follow the contract, entity by entity, each entity's attributes in order.
function rowsOf(contract, entities) {
  const names = new Map();
  for (const e of entities) if (typeof e.id === 'string' && !names.has(e.id)) names.set(e.id, entityName(e));
  const totals = multilineTotals(generationOf(contract).multiline);
  const rows = [];
  for (const e of entities) {
    const name = entityName(e);
    for (const a of attributesOf(e)) rows.push(attributeRow(name, a, names, totals));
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
  const notices = noticesOf(r);
  const entities = ready ? entitiesOf(contract) : [];
  return {
    verdict: verdictOf(r, ready),
    verdictKey: ready ? 'ready' : 'refused',
    summary: ready ? summaryOf(contract, entities, sampled) : '',
    rows: ready ? rowsOf(contract, entities) : [],
    notices,
    keyOptions: ready ? keyOptionsOf(entities[0]) : [NO_KEY],
    recordSetOptions: recordSetOptionsOf(notices),
    contractText: pretty(r.contract),
    reportText: pretty(r.report),
  };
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
      contractText: '',
      reportText: '',
    };
  }
}
