// src/contract-index.mjs -- §8.1 per-validation index

export function buildIndex(contract) {
  const entities = new Map();
  const entityList = Array.isArray(contract?.entities) ? contract.entities : [];
  for (const e of entityList) {
    if (e && typeof e.id === 'string' && !entities.has(e.id)) entities.set(e.id, e);
  }

  const artifacts = Array.isArray(contract?.source?.artifacts) ? contract.source.artifacts : [];
  const artifactById = new Map();
  for (const a of artifacts) {
    if (a && typeof a.id === 'string' && !artifactById.has(a.id)) artifactById.set(a.id, a);
  }

  const collectionsByEntity = new Map();
  const collectionList = Array.isArray(contract?.collections) ? contract.collections : [];
  for (const c of collectionList) {
    if (!c || typeof c.entity !== 'string') continue;
    let list = collectionsByEntity.get(c.entity);
    if (!list) { list = []; collectionsByEntity.set(c.entity, list); }
    list.push(c);
  }

  function boundArtifact(collection) {
    if (!collection) return undefined;
    if (typeof collection.artifact === 'string') {
      return artifactById.get(collection.artifact);
    }
    if (artifacts.length === 1) return artifacts[0];
    return undefined;
  }

  return { entities, artifacts, artifactById, collectionsByEntity, boundArtifact };
}
