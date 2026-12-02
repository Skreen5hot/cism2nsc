import { CLASS_OF, LEVEL_OF } from './types.mjs';

function diag(code, path, message) {
  return { code, path, class: CLASS_OF(code), level: LEVEL_OF(code), message };
}

function isJsonMedia(m) {
  return typeof m === 'string' && /\/json$|\+json$/i.test(m);
}

function isDelimitedMedia(m) {
  return typeof m === 'string' && /^text\/csv$|^text\/tab-separated-values$|^text\/tsv$/i.test(m);
}

export function checkReference(contract, index) {
  const diagnostics = [];
  const collections = Array.isArray(contract.collections) ? contract.collections : [];
  const entities = Array.isArray(contract.entities) ? contract.entities : [];
  const artifacts = index.artifacts;

  // FR-101: every id unique across artifacts, collections, entities and attributes.
  const seen = new Map();
  const see = (id, path) => {
    if (typeof id !== 'string') return;
    if (seen.has(id)) diagnostics.push(diag('NSC-R01', path, `Duplicate id '${id}'.`));
    else seen.set(id, path);
  };
  for (let k = 0; k < artifacts.length; k++) see(artifacts[k] && artifacts[k].id, `/source/artifacts/${k}/id`);
  for (let i = 0; i < collections.length; i++) see(collections[i] && collections[i].id, `/collections/${i}/id`);
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    see(ent && ent.id, `/entities/${i}/id`);
    const atts = ent && Array.isArray(ent.attributes) ? ent.attributes : [];
    for (let j = 0; j < atts.length; j++) see(atts[j] && atts[j].id, `/entities/${i}/attributes/${j}/id`);
  }

  // FR-102: references to entities must name a defined entity.
  for (let i = 0; i < collections.length; i++) {
    const col = collections[i];
    if (col && typeof col.entity === 'string' && !index.entities.get(col.entity)) {
      diagnostics.push(diag('NSC-R02', `/collections/${i}/entity`, `Collection references undefined entity '${col.entity}'.`));
    }
  }
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const atts = Array.isArray(ent.attributes) ? ent.attributes : [];
    for (let j = 0; j < atts.length; j++) {
      const v = atts[j] && atts[j].value;
      if (v && v.kind === 'reference' && typeof v.targetEntity === 'string' && !index.entities.get(v.targetEntity)) {
        diagnostics.push(diag('NSC-R02', `/entities/${i}/attributes/${j}/value/targetEntity`, `Reference attribute targets undefined entity '${v.targetEntity}'.`));
      }
    }
    const cons = Array.isArray(ent.constraints) ? ent.constraints : [];
    for (let c = 0; c < cons.length; c++) {
      const con = cons[c];
      if (con && con.type === 'reference-integrity' && typeof con.targetEntity === 'string' && !index.entities.get(con.targetEntity)) {
        diagnostics.push(diag('NSC-R02', `/entities/${i}/constraints/${c}/targetEntity`, `Constraint references undefined entity '${con.targetEntity}'.`));
      }
    }
  }

  // FR-103: identity components, display attribute and constraint attributes must belong to this entity.
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const atts = Array.isArray(ent.attributes) ? ent.attributes : [];
    const attIds = new Set();
    for (const a of atts) if (a && typeof a.id === 'string') attIds.add(a.id);

    const comps = ent.identity && Array.isArray(ent.identity.components) ? ent.identity.components : [];
    for (let k = 0; k < comps.length; k++) {
      if (!attIds.has(comps[k])) {
        diagnostics.push(diag('NSC-R03', `/entities/${i}/identity/components/${k}`, `Identity component '${comps[k]}' is not an attribute of this entity.`));
      }
    }
    if (ent.display && typeof ent.display.attribute === 'string' && !attIds.has(ent.display.attribute)) {
      diagnostics.push(diag('NSC-R03', `/entities/${i}/display/attribute`, `Display attribute '${ent.display.attribute}' is not an attribute of this entity.`));
    }
    const cons = Array.isArray(ent.constraints) ? ent.constraints : [];
    for (let c = 0; c < cons.length; c++) {
      const cAtts = cons[c] && Array.isArray(cons[c].attributes) ? cons[c].attributes : [];
      for (let m = 0; m < cAtts.length; m++) {
        if (!attIds.has(cAtts[m])) {
          diagnostics.push(diag('NSC-R03', `/entities/${i}/constraints/${c}/attributes/${m}`, `Constraint attribute '${cAtts[m]}' is not an attribute of this entity.`));
        }
      }
    }
  }

  // FR-104 (artifact binding) and FR-204 (no bound artifact because source lists none).
  for (let i = 0; i < collections.length; i++) {
    const col = collections[i];
    const colPath = `/collections/${i}`;
    const lang = col && col.locator && col.locator.language;
    if (col && typeof col.artifact === 'string') {
      const art = index.artifactById.get(col.artifact);
      if (!art) {
        diagnostics.push(diag('NSC-R04', `${colPath}/artifact`, `Collection names undefined artifact '${col.artifact}'.`));
      } else {
        const mt = art.mediaType;
        if (lang === 'rows' && isJsonMedia(mt)) {
          diagnostics.push(diag('NSC-R04', `${colPath}/artifact`, `Artifact media type '${mt}' contradicts rows locator.`));
        } else if ((lang === 'jsonpath' || lang === 'json-pointer') && isDelimitedMedia(mt)) {
          diagnostics.push(diag('NSC-R04', `${colPath}/artifact`, `Artifact media type '${mt}' contradicts ${lang} locator.`));
        }
      }
    } else {
      if (artifacts.length > 1) {
        diagnostics.push(diag('NSC-R04', colPath, `Collection must name its artifact when the source lists more than one.`));
      } else if (artifacts.length === 0) {
        diagnostics.push(diag('NSC-X04', colPath, `Source lists no artifact for this collection.`));
      } else {
        const bound = index.boundArtifact(col);
        if (bound) {
          const mt = bound.mediaType;
          if (lang === 'rows' && isJsonMedia(mt)) {
            diagnostics.push(diag('NSC-R04', colPath, `Bound artifact media type '${mt}' contradicts rows locator.`));
          } else if ((lang === 'jsonpath' || lang === 'json-pointer') && isDelimitedMedia(mt)) {
            diagnostics.push(diag('NSC-R04', colPath, `Bound artifact media type '${mt}' contradicts ${lang} locator.`));
          }
        }
      }
    }
  }

  // FR-105: cardinality.min must not exceed numeric cardinality.max.
  for (let i = 0; i < entities.length; i++) {
    const atts = Array.isArray(entities[i].attributes) ? entities[i].attributes : [];
    for (let j = 0; j < atts.length; j++) {
      const card = atts[j] && atts[j].value && atts[j].value.cardinality;
      if (card && typeof card.min === 'number' && typeof card.max === 'number' && card.min > card.max) {
        diagnostics.push(diag('NSC-R05', `/entities/${i}/attributes/${j}/value/cardinality`, `cardinality.min (${card.min}) exceeds cardinality.max (${card.max}).`));
      }
    }
  }

  // FR-106: every entity must be the target of at least one collection.
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const targeted = index.collectionsByEntity.get(ent.id);
    if (!targeted || targeted.length === 0) {
      diagnostics.push(diag('NSC-R06', `/entities/${i}`, `Entity '${ent.id}' is not the target of any collection.`));
    }
  }

  // FR-109: identity components must not be kind object; direct/composite require 1..1 cardinality.
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const strategy = ent.identity && ent.identity.strategy;
    const components = ent.identity && Array.isArray(ent.identity.components) ? ent.identity.components : [];
    const attMap = new Map();
    for (const a of (ent.attributes || [])) if (a && typeof a.id === 'string') attMap.set(a.id, a);
    for (let k = 0; k < components.length; k++) {
      const att = attMap.get(components[k]);
      if (!att) continue;
      const v = att.value;
      if (v && v.kind === 'object') {
        diagnostics.push(diag('NSC-R09', `/entities/${i}/identity/components/${k}`, `Identity component may not be of kind 'object'.`));
        continue;
      }
      if (strategy === 'direct' || strategy === 'composite') {
        const card = v && v.cardinality;
        if (!card || card.min !== 1 || card.max !== 1) {
          diagnostics.push(diag('NSC-R09', `/entities/${i}/identity/components/${k}`, `Identity component under '${strategy}' identity must have cardinality 1..1.`));
        }
      }
    }
  }

  // FR-111: constraint completeness, attribute uniqueness, reference-integrity shape, unique-tuple misplacement.
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const cons = Array.isArray(ent.constraints) ? ent.constraints : [];
    const attMap = new Map();
    for (const a of (ent.attributes || [])) if (a && typeof a.id === 'string') attMap.set(a.id, a);
    for (let c = 0; c < cons.length; c++) {
      const con = cons[c];
      const base = `/entities/${i}/constraints/${c}`;
      const hasAttrs = con && Array.isArray(con.attributes) && con.attributes.length > 0;
      const needsTarget = con && con.type === 'reference-integrity';
      const hasTarget = con && typeof con.targetEntity === 'string';
      if (!hasAttrs || (needsTarget && !hasTarget)) {
        diagnostics.push(diag('NSC-R11', base, `Constraint is incomplete.`));
        continue;
      }
      if (con.type === 'unique-tuple' && hasTarget) {
        diagnostics.push(diag('NSC-R11', `${base}/targetEntity`, `unique-tuple constraint must not name a targetEntity.`));
      }
      const seenA = new Set();
      let dup = false;
      for (const a of con.attributes) {
        if (seenA.has(a)) { dup = true; break; }
        seenA.add(a);
      }
      if (dup) {
        diagnostics.push(diag('NSC-R11', `${base}/attributes`, `Constraint repeats an attribute.`));
        continue;
      }
      if (con.type === 'reference-integrity') {
        for (let m = 0; m < con.attributes.length; m++) {
          const att = attMap.get(con.attributes[m]);
          if (!att) continue;
          const v = att.value;
          if (!v || v.kind !== 'reference' || v.targetEntity !== con.targetEntity) {
            diagnostics.push(diag('NSC-R11', `${base}/attributes/${m}`, `Attribute '${con.attributes[m]}' must be a reference to '${con.targetEntity}'.`));
          }
        }
      }
    }
  }

  // FR-121: transport-artifact rules require the transport-artifact accounting classification.
  let hasTransport = false;
  for (const col of collections) {
    const rules = col && col.recordClassification && col.recordClassification.transportArtifactRules;
    if (Array.isArray(rules) && rules.length > 0) { hasTransport = true; break; }
  }
  if (hasTransport) {
    const cls = contract.validation && contract.validation.accounting && contract.validation.accounting.classifications;
    if (!Array.isArray(cls) || !cls.includes('transport-artifact')) {
      diagnostics.push(diag('NSC-R21', '/validation/accounting/classifications', `'transport-artifact' classification required when transport-artifact rules are declared.`));
    }
  }

  // FR-202: reference target identity must be direct.
  for (let i = 0; i < entities.length; i++) {
    const atts = Array.isArray(entities[i].attributes) ? entities[i].attributes : [];
    for (let j = 0; j < atts.length; j++) {
      const v = atts[j] && atts[j].value;
      if (v && v.kind === 'reference' && typeof v.targetEntity === 'string') {
        const target = index.entities.get(v.targetEntity);
        if (target && (!target.identity || target.identity.strategy !== 'direct')) {
          diagnostics.push(diag('NSC-X02', `/entities/${i}/attributes/${j}/value/targetEntity`, `Reference target '${v.targetEntity}' identity is not 'direct'.`));
        }
      }
    }
  }

  // FR-305: provisional identity is an advisory.
  for (let i = 0; i < entities.length; i++) {
    const id = entities[i].identity;
    if (id && id.strategy === 'provisional') {
      diagnostics.push(diag('NSC-A05', `/entities/${i}/identity`, `Entity has provisional identity.`));
    }
  }

  // FR-307: observation identity without collisionPolicy is an advisory.
  for (let i = 0; i < entities.length; i++) {
    const id = entities[i].identity;
    if (id && id.strategy === 'observation' && id.collisionPolicy === undefined) {
      diagnostics.push(diag('NSC-A07', `/entities/${i}/identity`, `Observation identity should declare a collisionPolicy.`));
    }
  }

  return diagnostics;
}
