import { rootId, childId, arrayItemId } from './ids.mjs';
import { DEFAULT_CONFIG } from './types.mjs';
import { accumulateDist, serializeDist, classifyForDist, countMultiline } from './type-distribution.mjs';
import { foldResolve } from './primitive-resolve.mjs';
import { compositeKind, inferArrayItemType } from './array-infer.mjs';
import { buildCrossKindUnion } from './cross-kind-union.mjs';
import { mergeObjectArray } from './property-merge.mjs';

function buildInferValue(config, diagnostics) {
  function inferValue(values, nodeId) {
    const nullCount = values.filter(v => v === null).length;
    const nonNulls  = values.filter(v => v !== null);
    const hasNull   = nullCount > 0;
    if (nonNulls.length === 0) {
      const dist = {};
      for (const v of values) accumulateDist(dist, v);
      return { id: nodeId, kind: 'primitive', primitiveType: 'null', nullable: true, occurrences: values.length, nullCount, typeDistribution: serializeDist(dist), multilineCount: 0 };
    }
    const kindSet = new Set(nonNulls.map(compositeKind));
    if (kindSet.size === 1) {
      const kind = kindSet.values().next().value;
      if (kind === 'primitive') {
        const dist = {};
        for (const v of values) accumulateDist(dist, v);
        const { type: primitiveType, nullable } = foldResolve(values.map(classifyForDist));
        return { id: nodeId, kind: 'primitive', primitiveType, nullable, occurrences: values.length, nullCount, typeDistribution: serializeDist(dist), multilineCount: countMultiline(values) };
      }
      if (kind === 'object') {
        const result = mergeObjectArray(nonNulls, nodeId, config.requiredThreshold, inferValue);
        // §9.1 (C-022): occurrences counts every value at this position, nulls included.
        result.occurrences = values.length;
        result.nullCount = nullCount;
        result.nullable = hasNull;
        return result;
      }
      if (kind === 'array') {
        const inner = nonNulls.reduce((a, arr) => { a.push(...arr); return a; }, []);
        let itemType;
        if (inner.length === 0) {
          inferArrayItemType([], arrayItemId(nodeId), config.requiredThreshold, diagnostics);
          itemType = null;
        } else {
          const node = inferArrayItemType(inner, arrayItemId(nodeId), config.requiredThreshold, diagnostics);
          itemType = node !== null ? node : buildCrossKindUnion(inner, arrayItemId(nodeId), config.requiredThreshold, diagnostics);
        }
        return { id: nodeId, kind: 'array', itemType, nullable: hasNull, occurrences: values.length, nullCount };
      }
    }
    const allForUnion = hasNull ? [...nonNulls, ...Array(nullCount).fill(null)] : nonNulls;
    return buildCrossKindUnion(allForUnion, nodeId, config.requiredThreshold, diagnostics);
  }
  return inferValue;
}

/**
 * Infer the CISM root from the root values (§9.1, C-023).
 * When every value is an object (CSV rows, a JSON object, an array of objects, or an empty
 * array) the root is the merged record object, as in v1.4. Otherwise the root is the node the
 * §8.5 rules give for those values, exactly as for an array nested in a record: a primitive,
 * array, union, or nullable object node.
 * @param {unknown[]} values
 * @param {object} [config]
 * @returns {import('./types.mjs').SchemaNode & {diagnostics: object[]}}
 */
export function inferRoot(values, config) {
  config = config ?? DEFAULT_CONFIG;
  const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (values.every(isRecord)) return inferSchema(values, config);
  const diagnostics = [];
  const node = buildInferValue(config, diagnostics)(values, rootId());
  return { ...node, diagnostics };
}

export function inferSchema(records, config, parentId) {
  config   = config   ?? DEFAULT_CONFIG;
  parentId = parentId ?? rootId();
  const diagnostics = [];
  const inferValue  = buildInferValue(config, diagnostics);
  const N = records.length;
  const allKeys = new Set();
  for (const record of records) for (const key of Object.keys(record)) allKeys.add(key);
  const properties = [];
  for (const key of allKeys) {
    const childNodeId = childId(parentId, key);
    let occurrences = 0;
    const values = [];
    for (const record of records) {
      if (Object.prototype.hasOwnProperty.call(record, key)) { occurrences++; values.push(record[key]); }
    }
    const required = N === 0 ? false : (occurrences / N) >= config.requiredThreshold;
    properties.push({ name: key, occurrences, totalPopulation: N, required, target: inferValue(values, childNodeId) });
  }
  return { id: parentId, kind: 'object', properties, occurrences: N, nullCount: 0, nullable: false, diagnostics };
}
