import { encodeId, isWellFormed, propertyStep } from './ids.mjs';

const KIND = { string: 'string', integer: 'integer', number: 'decimal', boolean: 'boolean' };

function classify(node) {
  if (!node || typeof node !== 'object') return 'empty';
  const hasProps = Array.isArray(node.properties);
  const hasItem = Object.prototype.hasOwnProperty.call(node, 'itemType');
  const hasPrim = typeof node.primitiveType === 'string';
  const count = (hasProps ? 1 : 0) + (hasItem ? 1 : 0) + (hasPrim ? 1 : 0);
  if (node.kind === 'union' || count > 1) return 'union';
  if (hasPrim) return node.primitiveType === 'null' ? 'null-primitive' : 'primitive';
  if (hasProps) return node.properties.length === 0 ? 'empty-object' : 'object';
  if (hasItem) {
    if (node.itemType == null) return 'empty-array';
    const inner = classify(node.itemType);
    if (inner === 'null-primitive') return 'null-array';
    return 'array';
  }
  return 'union';
}

export function mapAttributes(recordNode, format, sampleSize, csv, references) {
  const refs = references instanceof Map ? references : null;
  if (format === 'csv') {
    const rp = recordNode && Array.isArray(recordNode.properties) ? recordNode.properties : [];
    for (const e of rp) {
      const h = e && e.name;
      if (typeof h !== 'string' || h === '' || !isWellFormed(h)) {
        return {
          error: { code: 'NSC-GEN-E06', message: 'CSV column has an empty header or one holding an unpaired surrogate' },
          notices: [],
        };
      }
    }
  }

  const csvOmit = new Set();
  if (format === 'csv' && csv && Array.isArray(csv.renamedHeaders)) {
    for (const r of csv.renamedHeaders) {
      if (r && typeof r.name === 'string') csvOmit.add(r.name);
      if (r && typeof r.header === 'string') csvOmit.add(r.header);
    }
  }

  const attributes = [];
  const sourceNodes = [];
  const edgeOccurrences = [];
  const nullCounts = [];
  const omitted = [];
  const multilineList = [];
  const n02 = [], n04 = [], n05 = [], n06 = [], n08 = [], n10 = [];

  function walk(node, path, atRecord) {
    const props = node && Array.isArray(node.properties) ? node.properties : [];
    for (const edge of props) {
      const name = edge && edge.name;
      const target = edge && edge.target;
      const edgeOcc = edge && edge.occurrences;
      const nodeId = (target && target.id) || '';

      // FR-94: a declared object is replaced, in place, by its reference attribute.
      if (refs && refs.has(nodeId)) {
        const ref = structuredClone(refs.get(nodeId));
        attributes.push(ref);
        sourceNodes.push(nodeId);
        edgeOccurrences.push(ref.evidence.occurrences);
        nullCounts.push(0);
        continue;
      }

      if (format === 'csv' && atRecord && csvOmit.has(name)) {
        n10.push(nodeId);
        omitted.push(nodeId);
        continue;
      }

      if (format === 'json') {
        const step = propertyStep(name);
        const emptyRecord = atRecord && name === '';
        if (step === null || emptyRecord) {
          n06.push(nodeId);
          omitted.push(nodeId);
          continue;
        }
      }

      const shape = classify(target);

      if (shape === 'null-primitive' || shape === 'empty-object' || shape === 'empty-array' || shape === 'null-array') {
        n02.push(nodeId);
        omitted.push(nodeId);
        continue;
      }

      if (shape === 'object') {
        walk(target, [...path, name], false);
        continue;
      }

      const attrName = format === 'csv' ? name : [...path, name].join('.');

      let kind, max, hasVC = false, hasTD = false, vc, td, isArr = false, mlNode = null, mlCount = 0;

      if (shape === 'primitive') {
        kind = KIND[target.primitiveType] || 'string';
        max = 1;
        hasVC = true; vc = target.occurrences;
        hasTD = true; td = target.typeDistribution || {};
        if (kind === 'string' && (target.multilineCount || 0) > 0) {
          mlNode = nodeId; mlCount = target.multilineCount;
        }
      } else if (shape === 'array') {
        isArr = true;
        max = '*';
        const item = target.itemType;
        const itemShape = classify(item);
        if (itemShape === 'primitive') {
          kind = KIND[item.primitiveType] || 'string';
          hasVC = true; vc = item.occurrences;
          hasTD = true; td = item.typeDistribution || {};
          if (kind === 'string' && (item.multilineCount || 0) > 0) {
            mlNode = nodeId; mlCount = item.multilineCount;
          }
        } else {
          kind = 'object';
          hasVC = true; vc = (item && item.occurrences) || 0;
        }
      } else {
        kind = 'object';
        max = 1;
      }

      let locator;
      if (format === 'csv') {
        locator = { language: 'column', expression: name, confidence: 'observed' };
      } else {
        let expr = '$';
        for (const n of [...path, name]) expr += propertyStep(n);
        if (isArr) expr += '[*]';
        locator = { language: 'jsonpath', expression: expr, confidence: 'observed' };
      }

      const evidence = { sampleSize, occurrences: edgeOcc };
      if (hasVC) evidence.observedValueCount = vc;
      if (hasTD) evidence.typeDistribution = td;

      const attribute = {
        id: 'att:' + encodeId(nodeId),
        name: attrName,
        discoveryStatus: 'observed',
        source: { locator },
        value: { kind, cardinality: { min: 0, max } },
        absence: {
          missing: 'no-observation',
          null: 'no-value',
          emptyString: 'no-value',
          emptyArray: max === '*' ? 'no-value' : 'not-applicable',
        },
        evidence,
      };

      attributes.push(attribute);
      sourceNodes.push(nodeId);
      edgeOccurrences.push(edgeOcc);
      nullCounts.push((target && target.nullCount) || 0);

      if (kind === 'object') n05.push(nodeId);
      if (hasTD) {
        let nonNull = 0;
        for (const k of Object.keys(td)) if (k !== 'null') nonNull++;
        if (nonNull > 1) n04.push(nodeId);
      }
      if (mlNode !== null) {
        n08.push(mlNode);
        multilineList.push({ node: mlNode, attribute: attribute.id, count: mlCount });   // FR-52 (G14)
      }
    }
  }

  walk(recordNode, [], true);

  if (attributes.length === 0) {
    const noticesOut = [];
    if (n02.length) noticesOut.push({ code: 'NSC-GEN-N02', message: 'Members with no observed values were left out', items: n02 });
    if (n06.length) noticesOut.push({ code: 'NSC-GEN-N06', message: 'Members whose names cannot be written as a locator were left out', items: n06 });
    if (n10.length) noticesOut.push({ code: 'NSC-GEN-N10', message: 'CSV columns with repeated headers were left out', items: n10 });
    return {
      error: { code: 'NSC-GEN-E05', message: 'The record set has no member with observed values' },
      notices: noticesOut,
    };
  }

  const notices = [];
  if (n02.length) notices.push({ code: 'NSC-GEN-N02', message: 'Members with no observed values were left out', items: n02 });
  if (n04.length) notices.push({ code: 'NSC-GEN-N04', message: 'Attributes holding more than one primitive type', items: n04 });
  if (n05.length) notices.push({ code: 'NSC-GEN-N05', message: 'Attributes carried whole as kind object', items: n05 });
  if (n06.length) notices.push({ code: 'NSC-GEN-N06', message: 'Members whose names cannot be written as a locator were left out', items: n06 });
  if (n08.length) notices.push({ code: 'NSC-GEN-N08', message: 'String attributes with values that contain a line break', items: n08 });
  if (n10.length) notices.push({ code: 'NSC-GEN-N10', message: 'CSV columns with repeated headers were left out', items: n10 });

  return {
    attributes,
    sourceNodes,
    edgeOccurrences,
    nullCounts,
    omitted,
    multiline: multilineList,
    notices,
  };
}
