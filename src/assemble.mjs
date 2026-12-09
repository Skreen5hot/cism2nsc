import { encodeId, writeNodeId } from './ids.mjs';

export function assembleContract(parts) {
  const { ctx, format, cism, recordSet, mapped, identity, attributes, decisions, build } = parts;
  const declared = parts.declared || null;   // FR-94 to FR-98; null when nothing is declared
  const isCsv = format === 'csv';
  const entityName = ctx.entityName ?? (isCsv ? 'row' : 'record');
  const recordNodeId = recordSet.node.id;
  const encoded = encodeId(recordNodeId);
  const notices = [];

  const artifact = {
    id: 'art:source',
    role: 'instance-snapshot',
    name: ctx.name,
    mediaType: isCsv ? 'text/csv' : 'application/json',
    sha256: ctx.sha256
  };
  if (isCsv) {
    artifact.dialect = {
      delimiter: cism.csv.delimiter,
      quoteChar: cism.csv.quoteChar,
      headerRows: 1
    };
  }

  const collection = {
    id: 'col:' + encoded,
    entity: 'ent:' + encoded,
    artifact: 'art:source',
    discoveryStatus: 'observed',
    locator: {
      language: recordSet.collectionLocator.language,
      expression: recordSet.collectionLocator.expression,
      confidence: 'observed'
    }
  };

  const entity = {
    id: 'ent:' + encoded,
    name: entityName,
    discoveryStatus: 'observed',
    identity,
    attributes
  };

  const toEmit = new Set([...recordSet.envelope, ...mapped.omitted, ...(declared ? declared.omitted : [])]);
  const omittedWritten = [];
  const order = new Map();
  const walk = (node) => {
    if (!node) return;
    if (typeof node.id === 'string' && !order.has(node.id)) order.set(node.id, order.size);
    if (toEmit.has(node.id)) {
      omittedWritten.push(writeNodeId(node.id));
      toEmit.delete(node.id);
    }
    if (node.properties) {
      for (const p of node.properties) walk(p.target);
    }
    if (node.itemType) walk(node.itemType);
  };
  walk(cism.root);

  const rank = (id) => (order.has(id) ? order.get(id) : Number.MAX_SAFE_INTEGER);
  const multiline = [...mapped.multiline, ...(declared ? declared.multiline : [])]
    .sort((a, b) => rank(a.node) - rank(b.node))
    .map((m) => ({ node: writeNodeId(m.node), attribute: m.attribute, count: m.count }));

  let sampling;
  if (cism.sampling.applied) {
    sampling = {
      applied: true,
      inputRootValues: cism.sampling.inputSize,
      sampledRootValues: cism.sampling.sampleSize,
      sampledRecords: recordSet.sampleSize
    };
    notices.push({ code: 'NSC-GEN-N07', message: 'Evidence describes a sample, not the whole input.' });
  } else {
    sampling = { applied: false };
  }

  const extension = {
    cismVersion: cism.version,
    recordNode: writeNodeId(recordNodeId),
    omitted: omittedWritten,
    multiline,
    sampling
  };
  if (isCsv) {
    extension.delimiterSource = cism.csv.delimiterSource;
    if (cism.csv.delimiterSource === 'fallback') {
      notices.push({ code: 'NSC-GEN-N09', message: 'BIBSS did not detect the CSV delimiter and read the file with its default.' });
    }
  }

  const provenance = {
    generator: 'nsc-gen',
    generatorVersion: build,
    generatedAt: ctx.generatedAt
  };
  const allDecisions = [...(decisions || []), ...(declared ? declared.decisions : [])];   // FR-43, then FR-46
  if (allDecisions.length > 0) {
    provenance.decisions = allDecisions;
  }

  const contract = {
    contractVersion: '1.0',
    kind: 'normalized-source-contract',
    contractId: ctx.contractId,
    source: {
      system: ctx.system,
      extractKind: isCsv ? 'csv' : 'json',
      artifacts: [artifact]
    },
    collections: [collection, ...(declared ? declared.collections : [])],
    entities: [entity, ...(declared ? declared.entities : [])]
  };

  if (isCsv) {
    contract.normalization = {
      deterministic: true,
      closedOperationVocabulary: true,
      defaultStringOperations: [{ operation: 'trim' }]
    };
  }

  contract.validation = {
    failOnUnknownEntity: true,
    failOnUnknownAttribute: false,
    failOnUnresolvedReference: !(declared && declared.entities.length > 0),   // G12, FR-98
    accounting: {
      inputUnit: isCsv ? 'row' : 'record',
      requireCompleteAccounting: true,
      silentDropAllowed: false,
      classifications: ['observation', 'rejected']
    }
  };

  contract.provenance = provenance;
  contract.extensions = { 'nsc-gen:generation': extension };

  if (declared) {
    notices.push(...declared.notices);
    notices.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));   // FR-63
  }
  return { contract, notices };
}
