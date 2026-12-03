import { encodeId, writeNodeId } from './ids.mjs';

export function assembleContract(parts) {
  const { ctx, format, cism, recordSet, mapped, identity, attributes, decisions, build } = parts;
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

  const toEmit = new Set([...recordSet.envelope, ...mapped.omitted]);
  const omittedWritten = [];
  const walk = (node) => {
    if (!node) return;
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

  const multiline = mapped.multiline.map((m) => ({ node: writeNodeId(m.node), count: m.count }));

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
  if (decisions && decisions.length > 0) {
    provenance.decisions = decisions;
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
    collections: [collection],
    entities: [entity]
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
    failOnUnresolvedReference: true,
    accounting: {
      inputUnit: isCsv ? 'row' : 'record',
      requireCompleteAccounting: true,
      silentDropAllowed: false,
      classifications: ['observation', 'rejected']
    }
  };

  contract.provenance = provenance;
  contract.extensions = { 'nsc-gen:generation': extension };

  return { contract, notices };
}
