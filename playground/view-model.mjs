export function toViewModel(result, options) {
  const sampled = !!(options && options.sampled);
  const notices = ((result && result.notices) || []).map(n => ({
    code: n.code,
    message: n.message == null ? '' : n.message,
    items: n.items ? n.items.slice() : []
  }));
  const n03 = notices.find(n => n.code === 'NSC-GEN-N03');
  const recordSetOptions = n03 ? n03.items.slice() : [];

  if (!result || !result.ok || !result.contract) {
    const err = result && result.error;
    const verdict = err ? ('REFUSED: ' + err.code + (err.message ? ' ' + err.message : '')) : 'REFUSED';
    return {
      verdict,
      verdictKey: 'refused',
      summary: '',
      rows: [],
      notices,
      keyOptions: ['none'],
      recordSetOptions,
      contractText: result && result.contract ? JSON.stringify(result.contract, null, 2) : '',
      reportText: result && result.report ? JSON.stringify(result.report, null, 2) : ''
    };
  }

  const contract = result.contract;
  const entity = (contract.entities && contract.entities[0]) || { attributes: [] };
  const attrs = entity.attributes || [];
  const ext = (contract.extensions && contract.extensions['nsc-gen:generation']) || {};
  const omitted = ext.omitted || [];
  const multilineArr = ext.multiline || [];
  const sampling = ext.sampling || {};
  const multilineMap = new Map(multilineArr.map(m => [m.node, m.count]));

  const examined = attrs.length > 0 && attrs[0].evidence ? attrs[0].evidence.sampleSize : 0;

  const rows = attrs.map(a => {
    const nodeKey = a.id.slice(4).replace(/%20/g, ' ');
    return [
      a.name,
      a.value.kind,
      String(a.value.cardinality.max),
      a.source.locator.expression,
      a.evidence.occurrences + ' of ' + a.evidence.sampleSize,
      multilineMap.has(nodeKey) ? String(multilineMap.get(nodeKey)) : ''
    ];
  });

  let summary = examined + ' records examined, ' + attrs.length + ' attributes, ' + omitted.length + ' members left out';
  if (sampled) {
    const n = sampling.sampledRecords != null ? sampling.sampledRecords : examined;
    summary += ', sample of ' + n + ' records';
  }

  const nameCounts = new Map();
  for (const a of attrs) nameCounts.set(a.name, (nameCounts.get(a.name) || 0) + 1);
  const eligible = [];
  for (const a of attrs) {
    if (a.value.kind !== 'object' && a.value.cardinality.max === 1 && nameCounts.get(a.name) === 1) {
      eligible.push(a.name);
    }
  }
  const keyOptions = ['none', ...eligible];

  return {
    verdict: 'READY',
    verdictKey: 'ready',
    summary,
    rows,
    notices,
    keyOptions,
    recordSetOptions,
    contractText: JSON.stringify(result.contract, null, 2),
    reportText: result.report ? JSON.stringify(result.report, null, 2) : ''
  };
}
