// Pure view model for the playground (FR-74..FR-79). No DOM, no clock, no I/O.

function mapNotices(notices) {
  const list = Array.isArray(notices) ? notices : [];
  return list.map((n) => ({
    code: String(n && n.code != null ? n.code : ''),
    message: String(n && n.message != null ? n.message : ''),
    items: Array.isArray(n && n.items) ? n.items.slice() : []
  }));
}

function attributeRows(attrs, multilineList) {
  const ml = new Map();
  for (const m of multilineList) ml.set(m.node, m.count);
  return attrs.map((a) => {
    const node = a.id.slice(4).replace(/%20/g, ' ');
    const count = ml.has(node) ? String(ml.get(node)) : '';
    return [
      a.name,
      a.value.kind,
      String(a.value.cardinality.max),
      a.source.locator.expression,
      a.evidence.occurrences + ' of ' + a.evidence.sampleSize,
      count
    ];
  });
}

function keyOptionsFor(attrs) {
  const counts = new Map();
  for (const a of attrs) counts.set(a.name, (counts.get(a.name) || 0) + 1);
  const eligible = [];
  for (const a of attrs) {
    if (a.value.kind === 'object') continue;
    if (a.value.cardinality.max !== 1) continue;
    if (counts.get(a.name) !== 1) continue;
    eligible.push(a.name);
  }
  return ['none', ...eligible];
}

function recordSetOptionsFor(notices) {
  const n03 = notices.find((n) => n.code === 'NSC-GEN-N03');
  return n03 ? n03.items.slice() : [];
}

export function toViewModel(result, options) {
  const sampled = !!(options && options.sampled);
  const notices = mapNotices(result && result.notices);

  if (!result || !result.ok || !result.contract) {
    const err = (result && result.error) || null;
    const verdict = err
      ? ('REFUSED: ' + err.code + (err.message ? ' ' + err.message : ''))
      : 'REFUSED:';
    return {
      verdict,
      verdictKey: 'refused',
      summary: '',
      rows: [],
      notices,
      keyOptions: ['none'],
      recordSetOptions: recordSetOptionsFor(notices),
      contractText: '',
      reportText: result && result.report ? JSON.stringify(result.report, null, 2) : ''
    };
  }

  const contract = result.contract;
  const entity = (contract.entities && contract.entities[0]) || { attributes: [] };
  const attrs = entity.attributes || [];
  const ext = (contract.extensions && contract.extensions['nsc-gen:generation']) || {};
  const omitted = Array.isArray(ext.omitted) ? ext.omitted : [];
  const multiline = Array.isArray(ext.multiline) ? ext.multiline : [];
  const sampleSize = attrs.length > 0 ? attrs[0].evidence.sampleSize : 0;

  let summary =
    sampleSize + ' records examined, ' +
    attrs.length + ' attributes written, ' +
    omitted.length + ' members left out';
  if (sampled && ext.sampling && ext.sampling.applied) {
    summary += ', sample of ' + ext.sampling.sampledRecords + ' records';
  }

  return {
    verdict: 'READY',
    verdictKey: 'ready',
    summary,
    rows: attributeRows(attrs, multiline),
    notices,
    keyOptions: keyOptionsFor(attrs),
    recordSetOptions: recordSetOptionsFor(notices),
    contractText: JSON.stringify(contract, null, 2),
    reportText: result.report ? JSON.stringify(result.report, null, 2) : ''
  };
}
