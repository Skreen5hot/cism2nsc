export function toViewModel(result, options) {
  const opts = options || {};
  const sampled = opts.sampled === true;
  const notices = normalizeNotices(result && result.notices);

  if (!result || !result.ok || !result.contract) {
    const err = (result && result.error) || null;
    const code = err && err.code ? err.code : '';
    const msg = err && err.message ? err.message : '';
    const verdict = code ? (msg ? 'REFUSED: ' + code + ' ' + msg : 'REFUSED: ' + code) : 'REFUSED';
    return {
      verdict,
      verdictKey: 'refused',
      summary: '',
      rows: [],
      notices,
      keyOptions: [],
      recordSetOptions: collectRecordSetOptions(notices),
      contractText: '',
      reportText: result && result.report ? JSON.stringify(result.report, null, 2) : ''
    };
  }

  const contract = result.contract;
  const entity = (contract.entities && contract.entities[0]) || null;
  const attributes = (entity && entity.attributes) || [];
  const ext = (contract.extensions && contract.extensions['nsc-gen:generation']) || {};
  const omitted = Array.isArray(ext.omitted) ? ext.omitted : [];
  const multilineList = Array.isArray(ext.multiline) ? ext.multiline : [];
  const multilineMap = new Map(multilineList.map(m => [m.node, m.count]));

  const examined = attributes.length > 0 ? attributes[0].evidence.sampleSize : 0;
  let summary = examined + ' records examined, ' + attributes.length + ' attributes written, ' + omitted.length + ' members left out';
  if (sampled && ext.sampling && ext.sampling.applied) {
    summary += ', sample of ' + ext.sampling.sampledRecords + ' records';
  }

  const rows = attributes.map(a => {
    const nodeKey = decodeIdTail(a.id).replace(/%20/g, ' ');
    const mc = multilineMap.has(nodeKey) ? String(multilineMap.get(nodeKey)) : '';
    return [
      a.name,
      a.value.kind,
      String(a.value.cardinality.max),
      a.source.locator.expression,
      a.evidence.occurrences + ' of ' + a.evidence.sampleSize,
      mc
    ];
  });

  const nameCounts = new Map();
  for (const a of attributes) nameCounts.set(a.name, (nameCounts.get(a.name) || 0) + 1);
  const keyOptions = ['none'];
  for (const a of attributes) {
    if (a.value.kind !== 'object' && a.value.cardinality.max === 1 && nameCounts.get(a.name) === 1) {
      keyOptions.push(a.name);
    }
  }

  return {
    verdict: 'READY',
    verdictKey: 'ready',
    summary,
    rows,
    notices,
    keyOptions,
    recordSetOptions: collectRecordSetOptions(notices),
    contractText: JSON.stringify(contract, null, 2),
    reportText: result.report ? JSON.stringify(result.report, null, 2) : ''
  };
}

function normalizeNotices(input) {
  if (!Array.isArray(input)) return [];
  return input.map(n => ({
    code: n && n.code ? String(n.code) : '',
    message: n && n.message ? String(n.message) : '',
    items: Array.isArray(n && n.items) ? n.items.slice() : []
  }));
}

function collectRecordSetOptions(notices) {
  const out = [];
  for (const n of notices) {
    if (n.code === 'NSC-GEN-N03') {
      for (const it of n.items) out.push(it);
    }
  }
  return out;
}

function decodeIdTail(id) {
  const s = typeof id === 'string' ? id : '';
  return s.startsWith('att:') ? s.slice(4) : s;
}
