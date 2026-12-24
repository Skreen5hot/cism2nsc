import { PROFILES } from './types.mjs';

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function firstByIdFrom(list, key) {
  const m = new Map();
  if (!Array.isArray(list)) return m;
  for (const item of list) {
    if (!isPlainObject(item)) continue;
    const id = item[key];
    if (typeof id !== 'string') continue;
    if (!m.has(id)) m.set(id, item);
  }
  return m;
}

export function buildIndex(contract, targets) {
  const c = isPlainObject(contract) ? contract : {};

  const entitiesList = Array.isArray(c.entities) ? c.entities : [];
  const entities = firstByIdFrom(entitiesList, 'id');

  const artifacts = isPlainObject(c.source) && Array.isArray(c.source.artifacts)
    ? c.source.artifacts
    : [];
  const artifactById = firstByIdFrom(artifacts, 'id');

  const collectionsList = Array.isArray(c.collections) ? c.collections : [];
  const collectionById = firstByIdFrom(collectionsList, 'id');

  const collectionsByEntity = new Map();
  for (const col of collectionsList) {
    if (!isPlainObject(col)) continue;
    const ent = col.entity;
    if (typeof ent !== 'string') continue;
    let arr = collectionsByEntity.get(ent);
    if (!arr) { arr = []; collectionsByEntity.set(ent, arr); }
    arr.push(col);
  }

  function rootOf(collection) {
    if (!isPlainObject(collection)) return undefined;
    let cur = collection;
    const seen = new Set();
    while (isPlainObject(cur) && typeof cur.parent === 'string') {
      if (seen.has(cur)) return undefined;
      seen.add(cur);
      const next = collectionById.get(cur.parent);
      if (!isPlainObject(next)) return undefined;
      if (seen.has(next)) return undefined;
      cur = next;
    }
    if (!isPlainObject(cur)) return undefined;
    if (typeof cur.parent === 'string') return undefined;
    return cur;
  }

  function boundArtifact(collection) {
    if (!isPlainObject(collection)) return undefined;
    if (typeof collection.parent === 'string') {
      const r = rootOf(collection);
      if (!r) return undefined;
      return boundArtifact(r);
    }
    if (typeof collection.artifact === 'string') {
      return artifactById.get(collection.artifact);
    }
    if (artifacts.length === 1) return artifacts[0];
    return undefined;
  }

  function effectiveLocator(collection, attribute) {
    if (!isPlainObject(collection) || !isPlainObject(attribute)) return undefined;
    const attrId = attribute.id;
    if (Array.isArray(collection.contributes)) {
      if (typeof attrId !== 'string' || !collection.contributes.includes(attrId)) return undefined;
    }
    if (isPlainObject(collection.locators) && typeof attrId === 'string') {
      if (Object.prototype.hasOwnProperty.call(collection.locators, attrId)) {
        const loc = collection.locators[attrId];
        if (loc !== undefined) return loc;
      }
    }
    if (isPlainObject(attribute.source) && attribute.source.locator !== undefined) {
      return attribute.source.locator;
    }
    return undefined;
  }

  const profile = (c.contractVersion === '1.1' && c.profile === 'nsc-exec/2')
    ? 'nsc-exec/2'
    : 'nsc-exec/1';
  void PROFILES;

  const targetsMap = new Map();
  if (Array.isArray(targets)) {
    for (const t of targets) {
      if (!isPlainObject(t)) continue;
      const id = t.contractId;
      if (typeof id !== 'string') continue;
      let arr = targetsMap.get(id);
      if (!arr) { arr = []; targetsMap.set(id, arr); }
      arr.push(t);
    }
  }

  return {
    entities,
    artifacts,
    artifactById,
    collectionsByEntity,
    collectionById,
    rootOf,
    boundArtifact,
    effectiveLocator,
    profile,
    targets: targetsMap
  };
}
