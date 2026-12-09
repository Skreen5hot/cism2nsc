// src/entities.mjs -- declared entities: FR-44, FR-46, FR-91 to FR-98.
// Pure functions; never throw on well-formed CISMs, never mutate their inputs.
import { encodeId, propertyStep, writeNodeId } from './ids.mjs';
import { mapAttributes } from './mapping.mjs';
import { foldResolve } from '../vendor/bibss/src/primitive-resolve.mjs';

const KIND = { string: 'string', integer: 'integer', number: 'decimal', boolean: 'boolean' };

function err(code, message) {
  return { error: { code, message } };
}

function isObjectNode(n) {
  return !!n && n.kind === 'object' && Array.isArray(n.properties) && n.properties.length > 0
    && typeof n.primitiveType !== 'string' && !Object.prototype.hasOwnProperty.call(n, 'itemType');
}

function isPrimitiveNode(n) {
  return !!n && typeof n.primitiveType === 'string' && n.primitiveType !== 'null'
    && !Array.isArray(n.properties) && !Object.prototype.hasOwnProperty.call(n, 'itemType') && n.kind !== 'union';
}

// Object nodes below the record node reached through properties only, with their steps and CISM order.
function candidateObjects(recordNode) {
  const byWrittenId = new Map();
  let order = 0;
  function walk(node, steps, ancestors) {
    for (const edge of node.properties || []) {
      const t = edge && edge.target;
      if (!t || typeof t.id !== 'string') continue;
      if (!isObjectNode(t)) continue;
      const s = [...steps, edge.name];
      byWrittenId.set(writeNodeId(t.id), { node: t, edge, names: s, ancestors, order: order++ });
      walk(t, s, [...ancestors, t]);
    }
  }
  walk(recordNode, [], []);
  return byWrittenId;
}

// FR-91 (E10), FR-92 (E12), FR-93 (E11), each checked over every declaration before the next.
export function planEntities(cism, recordSet, ctx, format) {
  const decls = (ctx && ctx.entities) || [];
  if (decls.length === 0) return [];
  if (format === 'csv') return err('NSC-GEN-E10', `entity ${JSON.stringify(decls[0].id)}: a CSV source has no nested object to declare`);

  const objects = candidateObjects(recordSet.node);
  const seen = new Map();
  const plans = [];
  for (const d of decls) {
    const paths = [];
    for (const p of d.paths) {
      const hit = objects.get(p);
      if (!hit) return err('NSC-GEN-E10', `entity ${JSON.stringify(d.id)}: path ${JSON.stringify(p)} does not name an object below the record node, reached through properties only`);
      if (hit.names.some((name) => propertyStep(name) === null) || (hit.names.length === 1 && hit.names[0] === '')) {
        return err('NSC-GEN-E10', `entity ${JSON.stringify(d.id)}: path ${JSON.stringify(p)} has a name that cannot be written`);
      }
      if (seen.has(hit.node)) return err('NSC-GEN-E10', `entity ${JSON.stringify(d.id)}: path ${JSON.stringify(p)} is declared twice`);
      seen.set(hit.node, d.id);
      // §11 EntityPlan: `steps` are the written property steps (FR-15); `names` the raw names (FR-23).
      paths.push({ written: p, nodeId: hit.node.id, ...hit, steps: hit.names.map(propertyStep) });
    }
    plans.push({ id: d.id, name: d.name !== undefined ? d.name : d.id, key: d.key, paths });
  }
  for (const plan of plans) {
    for (const p of plan.paths) {
      for (const a of p.ancestors) {
        if (seen.has(a)) return err('NSC-GEN-E10', `entity ${JSON.stringify(plan.id)}: path ${JSON.stringify(p.written)} lies inside another declared path`);
      }
    }
  }

  // FR-92 (G13): a null object at a declared path is not a collection match (NSC D22), and is allowed.
  // Only a sampled CISM is refused.
  if (cism.sampling && cism.sampling.applied) {
    return err('NSC-GEN-E12', `entity ${JSON.stringify(plans[0].id)}: declarations need the whole input, and the CISM describes a sample`);
  }

  for (const plan of plans) {
    let type = null;
    for (const p of plan.paths) {
      const edge = p.node.properties.find((e) => e && e.name === plan.key);
      const t = edge && edge.target;
      const bad = (why) => err('NSC-GEN-E11', `entity ${JSON.stringify(plan.id)}: key ${JSON.stringify(plan.key)} at ${JSON.stringify(p.written)} ${why}`);
      if (!edge) return bad('is not a member');
      if (!isPrimitiveNode(t)) return bad('is not a primitive with observed values');
      // The node's occurrences include its nulls, which are not matches (D22): the key must be in every other object.
      if (edge.occurrences !== p.node.occurrences - (p.node.nullCount || 0)) return bad('is missing from some objects');
      if ((t.nullCount || 0) !== 0) return bad('is sometimes null');
      if (propertyStep(plan.key) === null) return bad('has a name no locator can hold');
      if (type !== null && t.primitiveType !== type) return bad('has a different type at another path');
      type = t.primitiveType;
      p.keyEdge = edge;
    }
  }

  plans.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const plan of plans) plan.paths.sort((a, b) => a.order - b.order);
  return plans;
}

// Every node below `node`, by id, with its edge.
function edgesBelow(node) {
  const out = new Map();
  (function walk(n) {
    for (const e of (n && n.properties) || []) {
      if (e && e.target && typeof e.target.id === 'string') {
        out.set(e.target.id, { edge: e, node: e.target });
        walk(e.target);
      }
    }
    if (n && n.itemType) walk(n.itemType);
  })(node);
  return out;
}

function noValueShape(node) {
  if (!node) return null;
  if (typeof node.primitiveType === 'string') return node.primitiveType === 'null' ? { max: 1 } : null;
  if (Object.prototype.hasOwnProperty.call(node, 'itemType')) {
    const it = node.itemType;
    if (it == null || it.primitiveType === 'null') return { max: '*' };
    return null;
  }
  if (Array.isArray(node.properties) && node.properties.length === 0) return { max: 1, emptyObject: true };
  return null;
}

function primitiveTypeOf(node) {
  if (!node) return null;
  if (typeof node.primitiveType === 'string') return node.primitiveType;
  if (node.itemType && typeof node.itemType.primitiveType === 'string') return node.itemType.primitiveType;
  return null;
}

function addCounts(evidence, add) {
  evidence.occurrences += add.occurrences;
  if (add.observedValueCount !== undefined) {
    evidence.observedValueCount = (evidence.observedValueCount || 0) + add.observedValueCount;
  }
  if (add.typeDistribution) {
    const td = evidence.typeDistribution || (evidence.typeDistribution = {});
    for (const [k, v] of Object.entries(add.typeDistribution)) td[k] = (td[k] || 0) + v;
  }
}

function notice(code, message, items) {
  return items.length ? [{ code, message, items }] : [];
}

// FR-44, FR-46, FR-94 to FR-98. A shape conflict (FR-96) is returned as E13.
export function mapEntities(plans, recordSet, ctx) {
  try {
    return mapDeclared(plans, recordSet, ctx);
  } catch (e) {
    if (e && e.e13) return err('NSC-GEN-E13', e.e13);
    throw e;
  }
}

function mapDeclared(plans, recordSet, ctx) {
  const entities = [];
  const collections = [];
  const references = new Map();
  const decisions = [];
  const omitted = [];
  const multiline = [];
  const n = { N02: [], N04: [], N05: [], N06: [], N08: [] };

  const defaults = plans.length ? mapAttributes(recordSet.node, 'json', recordSet.sampleSize, null) : null;

  plans.forEach((plan, idx) => {
    const entId = 'ent:' + plan.id;
    const merged = new Map();            // member path -> { attr, types, nodes, valued }
    const noValue = [];                  // { suffix, nodeId, edge, node, shape }
    let observations = 0;

    for (const p of plan.paths) {
      const objId = p.node.id;
      const count = p.node.occurrences - (p.node.nullCount || 0);
      observations += count;
      const m = mapAttributes(p.node, 'json', count, null);
      if (m.error) throw new Error('a declared object yielded no attribute');   // impossible under FR-93
      const below = edgesBelow(p.node);

      m.attributes.forEach((a, i) => {
        const nodeId = m.sourceNodes[i];
        const suffix = nodeId.slice(objId.length);
        const ptype = primitiveTypeOf(below.get(nodeId) && below.get(nodeId).node);
        const prev = merged.get(suffix);
        if (!prev) {
          const attr = structuredClone(a);
          attr.id = 'att:' + plan.id + encodeId(suffix);
          merged.set(suffix, { attr, types: ptype ? [ptype] : [], nodes: [nodeId] });
          return;
        }
        const pa = prev.attr;
        if ((pa.value.kind === 'object') !== (a.value.kind === 'object') || pa.value.cardinality.max !== a.value.cardinality.max) {
          prev.conflict = suffix;
        }
        if (ptype) prev.types.push(ptype);
        prev.nodes.push(nodeId);
        addCounts(pa.evidence, a.evidence);
      });

      const itemsOf = (code) => { const x = m.notices.find((y) => y.code === code); return x ? x.items : []; };
      const n02 = new Set(itemsOf('NSC-GEN-N02'));
      for (const id of m.omitted) {
        const b = below.get(id);
        const shape = n02.has(id) && b ? noValueShape(b.node) : null;
        if (shape) noValue.push({ suffix: id.slice(objId.length), nodeId: id, edge: b.edge, node: b.node, shape });
        else omitted.push(id);
      }
      n.N06.push(...itemsOf('NSC-GEN-N06'));
      n.N08.push(...itemsOf('NSC-GEN-N08'));
      // FR-52 (G14): an entry names the entity's attribute, the one FR-96 merges this node into.
      for (const e of m.multiline) {
        multiline.push({ node: e.node, attribute: 'att:' + plan.id + encodeId(e.node.slice(objId.length)), count: e.count });
      }
    }

    // FR-96: members with no values at one path join an attribute with values at another.
    for (const v of noValue) {
      const target = merged.get(v.suffix);
      if (!target) { omitted.push(v.nodeId); n.N02.push(v.nodeId); continue; }
      if (v.shape.emptyObject || target.attr.value.cardinality.max !== v.shape.max) target.conflict = v.suffix;
      const it = v.node.itemType;
      addCounts(target.attr.evidence, {
        occurrences: v.edge.occurrences,
        observedValueCount: target.attr.evidence.observedValueCount !== undefined
          ? (it === undefined ? v.node.occurrences : (it ? it.occurrences : 0)) : undefined,
        typeDistribution: target.attr.evidence.typeDistribution
          ? (it === undefined ? v.node.typeDistribution : (it ? it.typeDistribution : undefined)) : undefined,
      });
    }

    // FR-96: shape conflicts (E13).
    const suffixes = [...merged.keys()];
    for (const [s, entry] of merged) {
      if (entry.conflict !== undefined) {
        throw Object.assign(new Error('shape'), { e13: `entity ${JSON.stringify(plan.id)}: member ${JSON.stringify(entry.conflict)} has different shapes at its paths` });
      }
      for (const t of suffixes) {
        if (t !== s && t.startsWith(s + '/')) {
          throw Object.assign(new Error('shape'), { e13: `entity ${JSON.stringify(plan.id)}: member ${JSON.stringify(s)} is a value at one path and an object at another` });
        }
      }
    }

    // The key's member path comes from the CISM key node FR-93 checked, as every member path does
    // (FR-96). The raw name would be wrong: node ids escape "/" and "~" (as "~1" and "~0").
    const keyPath = plan.paths[0];
    const keySuffix = keyPath.keyEdge.target.id.slice(keyPath.node.id.length);
    const attributes = [];
    for (const [s, entry] of merged) {
      const a = entry.attr;
      if (entry.types.length > 0 && a.value.kind !== 'object') {
        a.value.kind = KIND[foldResolve(entry.types).type] || 'string';
      }
      a.evidence.sampleSize = observations;
      if (s === keySuffix) {
        a.value.cardinality = { min: 1, max: 1 };
        a.absence = { missing: 'error', null: 'error', emptyString: 'error', emptyArray: 'not-applicable' };
      } else {
        a.value.cardinality = { min: 0, max: a.value.cardinality.max };
        a.absence = {
          missing: 'no-observation',
          null: 'no-observation',
          emptyString: 'no-value',
          emptyArray: a.value.cardinality.max === '*' ? 'no-value' : 'not-applicable',
        };
      }
      if (a.value.kind === 'object') n.N05.push(...entry.nodes);
      if (a.evidence.typeDistribution) {
        const nonNull = Object.keys(a.evidence.typeDistribution).filter((k) => k !== 'null').length;
        if (nonNull > 1) n.N04.push(...entry.nodes);
      }
      attributes.push(a);
    }

    entities.push({
      id: entId,
      name: plan.name,
      discoveryStatus: 'observed',
      identity: { strategy: 'direct', components: ['att:' + plan.id + encodeId(keySuffix)], collisionPolicy: 'error' },
      attributes,
    });

    const proposed = [];
    for (const [i, sn] of defaults.sourceNodes.entries()) {
      if (plan.paths.some((p) => sn.startsWith(p.node.id + '/'))) proposed.push(defaults.attributes[i].id);
    }
    decisions.push({
      target: '/entities/' + (idx + 1),
      outcome: 'overridden',
      proposed,
      by: ctx.decidedBy,
      at: ctx.generatedAt,
    });

    for (const p of plan.paths) {
      const steps = p.steps.join('');
      collections.push({
        id: 'col:' + encodeId(p.node.id),
        entity: entId,
        artifact: 'art:source',
        discoveryStatus: 'observed',
        locator: { language: 'jsonpath', expression: recordSet.collectionLocator.expression + steps, confidence: 'observed' },
      });
      const keyNode = p.keyEdge.target;
      const evidence = { sampleSize: recordSet.sampleSize, occurrences: p.keyEdge.occurrences, observedValueCount: keyNode.occurrences };
      if (keyNode.typeDistribution) evidence.typeDistribution = { ...keyNode.typeDistribution };
      references.set(p.node.id, {
        id: 'att:' + encodeId(p.node.id),
        name: p.names.join('.'),
        discoveryStatus: 'observed',
        source: { locator: { language: 'jsonpath', expression: '$' + steps + propertyStep(plan.key), confidence: 'observed' } },
        value: { kind: 'reference', cardinality: { min: 0, max: 1 }, targetEntity: entId, containment: 'referenced' },
        absence: { missing: 'no-observation', null: 'no-value', emptyString: 'no-value', emptyArray: 'not-applicable' },
        evidence,
      });
    }
  });

  const notices = [
    ...notice('NSC-GEN-N02', 'Members with no observed values were left out', n.N02),
    ...notice('NSC-GEN-N04', 'Attributes holding more than one primitive type', n.N04),
    ...notice('NSC-GEN-N05', 'Attributes carried whole as kind object', n.N05),
    ...notice('NSC-GEN-N06', 'Members whose names cannot be written as a locator were left out', n.N06),
    ...notice('NSC-GEN-N08', 'String attributes with values that contain a line break', n.N08),
  ];
  return { entities, collections, references, decisions, omitted, multiline, notices };
}
