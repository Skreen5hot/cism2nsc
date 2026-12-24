import { CLASS_OF, LEVEL_OF } from './types.mjs';

function esc(s) {
  return String(s).replace(/~/g, '~0').replace(/\//g, '~1');
}

function mk(code, path, message) {
  return { code, class: CLASS_OF(code), level: LEVEL_OF(code), path, message };
}

function isJsonMedia(mt) {
  if (typeof mt !== 'string') return false;
  const low = mt.toLowerCase();
  return low === 'application/json' || /^application\/[^+\s]+\+json$/.test(low);
}

function isDelimitedMedia(mt) {
  if (typeof mt !== 'string') return false;
  const low = mt.toLowerCase();
  return low === 'text/csv' || low === 'text/tab-separated-values';
}

function findLastInAttrs(attrs, id) {
  for (let j = attrs.length - 1; j >= 0; j--) {
    const a = attrs[j];
    if (a && a.id === id) return { attr: a, index: j };
  }
  return null;
}

export function checkReference(contract, index) {
  const D = [];
  const version = contract && contract.contractVersion;
  const is11 = version === '1.1';
  const profile = index.profile;

  const artifacts = Array.isArray(contract && contract.source && contract.source.artifacts)
    ? contract.source.artifacts : [];
  const collections = Array.isArray(contract && contract.collections) ? contract.collections : [];
  const entities = Array.isArray(contract && contract.entities) ? contract.entities : [];

  const byEntityId = new Map();
  for (const e of entities) {
    if (!e || typeof e.id !== 'string') continue;
    let arr = byEntityId.get(e.id);
    if (!arr) { arr = []; byEntityId.set(e.id, arr); }
    arr.push(e);
  }

  function ancestorsOf(entity) {
    const reached = new Set();
    if (!entity || typeof entity.id !== 'string') return reached;
    const seed = Array.isArray(entity.supertypes) ? entity.supertypes : [];
    const queue = [];
    for (const sid of seed) {
      if (typeof sid !== 'string') continue;
      if (sid === entity.id) continue;
      if (!byEntityId.has(sid)) continue;
      queue.push(sid);
    }
    while (queue.length) {
      const cur = queue.shift();
      if (reached.has(cur)) continue;
      reached.add(cur);
      const ents = byEntityId.get(cur) || [];
      for (const ent of ents) {
        const sups = Array.isArray(ent.supertypes) ? ent.supertypes : [];
        for (const sid of sups) {
          if (typeof sid !== 'string') continue;
          if (!byEntityId.has(sid)) continue;
          queue.push(sid);
        }
      }
    }
    return reached;
  }

  // FR-101: unique ids across the contract
  {
    const seen = new Map();
    const emit = (id, path) => {
      if (typeof id !== 'string') return;
      if (seen.has(id)) {
        D.push(mk('NSC-R01', path, `id "${id}" is not unique across the contract`));
      } else {
        seen.set(id, path);
      }
    };
    artifacts.forEach((a, k) => { if (a && typeof a === 'object') emit(a.id, `/source/artifacts/${k}/id`); });
    collections.forEach((c, i) => { if (c && typeof c === 'object') emit(c.id, `/collections/${i}/id`); });
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      emit(e.id, `/entities/${i}/id`);
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => { if (a && typeof a === 'object') emit(a.id, `/entities/${i}/attributes/${j}/id`); });
    });
  }

  // FR-102: references to defined entities
  collections.forEach((c, i) => {
    if (c && typeof c === 'object' && typeof c.entity === 'string' && !index.entities.has(c.entity)) {
      D.push(mk('NSC-R02', `/collections/${i}/entity`, 'collection targets an undefined entity'));
    }
  });
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    attrs.forEach((a, j) => {
      if (!a || typeof a !== 'object') return;
      const te = a.value && a.value.targetEntity;
      if (typeof te === 'string' && !index.entities.has(te)) {
        D.push(mk('NSC-R02', `/entities/${i}/attributes/${j}/value/targetEntity`, 'attribute targets an undefined entity'));
      }
    });
    const cns = Array.isArray(e.constraints) ? e.constraints : [];
    cns.forEach((con, cIdx) => {
      if (con && typeof con === 'object' && typeof con.targetEntity === 'string' && !index.entities.has(con.targetEntity)) {
        D.push(mk('NSC-R02', `/entities/${i}/constraints/${cIdx}/targetEntity`, 'constraint targets an undefined entity'));
      }
    });
  });

  // FR-103: attribute references within the same entity (looked up in that entity's own attributes)
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    const comps = Array.isArray(e.identity && e.identity.components) ? e.identity.components : [];
    comps.forEach((cid, k) => {
      if (typeof cid === 'string' && !findLastInAttrs(attrs, cid)) {
        D.push(mk('NSC-R03', `/entities/${i}/identity/components/${k}`, 'identity component names no attribute of this entity'));
      }
    });
    if (e.display && typeof e.display === 'object' && typeof e.display.attribute === 'string') {
      if (!findLastInAttrs(attrs, e.display.attribute)) {
        D.push(mk('NSC-R03', `/entities/${i}/display/attribute`, 'display names no attribute of this entity'));
      }
    }
    const cns = Array.isArray(e.constraints) ? e.constraints : [];
    cns.forEach((con, cIdx) => {
      const ca = con && Array.isArray(con.attributes) ? con.attributes : [];
      ca.forEach((aid, m) => {
        if (typeof aid === 'string' && !findLastInAttrs(attrs, aid)) {
          D.push(mk('NSC-R03', `/entities/${i}/constraints/${cIdx}/attributes/${m}`, 'constraint attribute names no attribute of this entity'));
        }
      });
    });
  });

  // FR-104: artifact binding and media-type compatibility (collections without parent)
  collections.forEach((col, i) => {
    if (!col || typeof col !== 'object') return;
    if (col.parent !== undefined) return;
    const basePath = `/collections/${i}`;
    const hasNamed = typeof col.artifact === 'string';
    if (hasNamed) {
      if (!index.artifactById.has(col.artifact)) {
        D.push(mk('NSC-R04', `${basePath}/artifact`, 'collection names an undefined artifact'));
        return;
      }
    } else {
      if (artifacts.length > 1) {
        D.push(mk('NSC-R04', basePath, 'collection must name its artifact when the source lists more than one'));
        return;
      }
    }
    const bound = index.boundArtifact(col);
    if (!bound || typeof bound !== 'object') return;
    const mt = bound.mediaType;
    const lang = col.locator && col.locator.language;
    let contradict = false;
    if (lang === 'rows') {
      if (isJsonMedia(mt)) contradict = true;
    } else if (lang === 'jsonpath' || lang === 'json-pointer') {
      if (isDelimitedMedia(mt)) contradict = true;
    }
    if (contradict) {
      const p = hasNamed ? `${basePath}/artifact` : basePath;
      D.push(mk('NSC-R04', p, 'bound media type contradicts the collection locator'));
    }
  });

  // FR-105: cardinality.min must not exceed a numeric cardinality.max
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    attrs.forEach((a, j) => {
      const card = a && a.value && a.value.cardinality;
      if (!card || typeof card !== 'object') return;
      if (typeof card.min === 'number' && typeof card.max === 'number' && card.min > card.max) {
        D.push(mk('NSC-R05', `/entities/${i}/attributes/${j}/value/cardinality`, 'cardinality.min exceeds cardinality.max'));
      }
    });
  });

  // FR-106: every entity targeted by at least one collection
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    if (typeof e.id !== 'string') return;
    const cs = index.collectionsByEntity.get(e.id);
    if (!cs || cs.length === 0) {
      D.push(mk('NSC-R06', `/entities/${i}`, 'entity is the target of no collection'));
    }
  });

  // FR-109: identity components (no object kind; direct/composite must be 1..1)
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    const strategy = e.identity && e.identity.strategy;
    const comps = Array.isArray(e.identity && e.identity.components) ? e.identity.components : [];
    comps.forEach((cid, k) => {
      if (typeof cid !== 'string') return;
      const found = findLastInAttrs(attrs, cid);
      if (!found) return;
      const v = found.attr.value || {};
      if (v.kind === 'object') {
        D.push(mk('NSC-R09', `/entities/${i}/identity/components/${k}`, 'identity component is of kind object'));
        return;
      }
      if (strategy === 'direct' || strategy === 'composite') {
        const card = v.cardinality;
        if (!card || card.min !== 1 || card.max !== 1) {
          D.push(mk('NSC-R09', `/entities/${i}/identity/components/${k}`, 'identity component is not 1..1'));
        }
      }
    });
  });

  // FR-111: constraints
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    const cns = Array.isArray(e.constraints) ? e.constraints : [];
    cns.forEach((con, cIdx) => {
      if (!con || typeof con !== 'object') return;
      const basePath = `/entities/${i}/constraints/${cIdx}`;
      const type = con.type;
      const atts = con.attributes;
      const hasAttrsArr = Array.isArray(atts);
      let incomplete = !hasAttrsArr;
      if (type === 'reference-integrity' && typeof con.targetEntity !== 'string') incomplete = true;
      if (incomplete) {
        D.push(mk('NSC-R11', basePath, 'constraint is incomplete'));
        return;
      }
      const seen = new Set();
      let repeated = false;
      for (const aid of atts) {
        if (seen.has(aid)) { repeated = true; break; }
        seen.add(aid);
      }
      if (repeated) {
        D.push(mk('NSC-R11', `${basePath}/attributes`, 'constraint repeats an attribute'));
      }
      if (type === 'unique-tuple' && 'targetEntity' in con) {
        D.push(mk('NSC-R11', `${basePath}/targetEntity`, 'unique-tuple constraint names a targetEntity'));
      }
      if (type === 'reference-integrity') {
        const target = con.targetEntity;
        atts.forEach((aid, m) => {
          const found = findLastInAttrs(attrs, aid);
          if (!found) return;
          const v = found.attr.value || {};
          if (v.kind !== 'reference' || v.targetEntity !== target) {
            D.push(mk('NSC-R11', `${basePath}/attributes/${m}`, 'constraint attribute is not a reference to the constraint target'));
          }
        });
      }
    });
  });

  // FR-121: transport-artifact rules require the classification
  {
    let hasTransport = false;
    for (const col of collections) {
      if (!col || typeof col !== 'object') continue;
      const rules = col.recordClassification && col.recordClassification.transportArtifactRules;
      if (Array.isArray(rules) && rules.length > 0) { hasTransport = true; break; }
    }
    if (hasTransport) {
      const cls = contract && contract.validation && contract.validation.accounting && contract.validation.accounting.classifications;
      if (!Array.isArray(cls) || !cls.includes('transport-artifact')) {
        D.push(mk('NSC-R21', '/validation/accounting/classifications', 'accounting.classifications must include transport-artifact'));
      }
    }
  }

  // FR-122: a 1.0 contract must not hold a 1.1 member
  if (version === '1.0') {
    if (contract && typeof contract === 'object' && 'profile' in contract) {
      D.push(mk('NSC-R22', '/profile', 'profile is introduced in version 1.1'));
    }
    collections.forEach((col, i) => {
      if (!col || typeof col !== 'object') return;
      if ('parent' in col) D.push(mk('NSC-R22', `/collections/${i}/parent`, 'parent is introduced in version 1.1'));
      if ('normalization' in col) D.push(mk('NSC-R22', `/collections/${i}/normalization`, 'collection normalization is introduced in version 1.1'));
      if ('contributes' in col) D.push(mk('NSC-R22', `/collections/${i}/contributes`, 'contributes is introduced in version 1.1'));
      if ('locators' in col) D.push(mk('NSC-R22', `/collections/${i}/locators`, 'locators is introduced in version 1.1'));
      const cnOps = Array.isArray(col.normalization) ? col.normalization : [];
      cnOps.forEach((op, n) => {
        if (!op || typeof op !== 'object') return;
        if ('id' in op) D.push(mk('NSC-R22', `/collections/${i}/normalization/${n}/id`, 'normalization step id is introduced in version 1.1'));
        if ('version' in op) D.push(mk('NSC-R22', `/collections/${i}/normalization/${n}/version`, 'normalization step version is introduced in version 1.1'));
      });
    });
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      if ('source' in e) D.push(mk('NSC-R22', `/entities/${i}/source`, 'entity source is introduced in version 1.1'));
      if ('supertypes' in e) D.push(mk('NSC-R22', `/entities/${i}/supertypes`, 'supertypes is introduced in version 1.1'));
      if (e.identity && typeof e.identity === 'object' && 'assurance' in e.identity) {
        D.push(mk('NSC-R22', `/entities/${i}/identity/assurance`, 'identity.assurance is introduced in version 1.1'));
      }
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        if ('restates' in a) D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/restates`, 'restates is introduced in version 1.1'));
        const v = a.value;
        if (v && typeof v === 'object') {
          if ('resolution' in v) D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/value/resolution`, 'value.resolution is introduced in version 1.1'));
          if ('match' in v) D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/value/match`, 'value.match is introduced in version 1.1'));
          if (v.targetEntity && typeof v.targetEntity === 'object') {
            D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/value/targetEntity`, 'object targetEntity is introduced in version 1.1'));
          }
        }
        const ops = Array.isArray(a.normalization) ? a.normalization : [];
        ops.forEach((op, n) => {
          if (!op || typeof op !== 'object') return;
          if ('id' in op) D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/normalization/${n}/id`, 'normalization step id is introduced in version 1.1'));
          if ('version' in op) D.push(mk('NSC-R22', `/entities/${i}/attributes/${j}/normalization/${n}/version`, 'normalization step version is introduced in version 1.1'));
        });
      });
    });
    const defs = contract && contract.normalization && contract.normalization.defaultStringOperations;
    if (Array.isArray(defs)) {
      defs.forEach((op, n) => {
        if (!op || typeof op !== 'object') return;
        if ('id' in op) D.push(mk('NSC-R22', `/normalization/defaultStringOperations/${n}/id`, 'normalization step id is introduced in version 1.1'));
        if ('version' in op) D.push(mk('NSC-R22', `/normalization/defaultStringOperations/${n}/version`, 'normalization step version is introduced in version 1.1'));
      });
    }
  }

  // FR-123: parent well-formed (1.1 only)
  if (is11) {
    collections.forEach((col, i) => {
      if (!col || typeof col !== 'object') return;
      if (!('parent' in col)) return;
      const visited = new Set();
      let cur = col;
      let bad = false;
      while (cur && typeof cur === 'object' && 'parent' in cur) {
        if (visited.has(cur)) { bad = true; break; }
        visited.add(cur);
        const p = cur.parent;
        if (typeof p !== 'string') { bad = true; break; }
        const parent = index.collectionById.get(p);
        if (!parent) { bad = true; break; }
        cur = parent;
      }
      if (bad) {
        D.push(mk('NSC-R23', `/collections/${i}/parent`, 'parent names no collection or forms a cycle'));
      }
    });
  }

  // FR-124: contributes and locators (1.1 only)
  if (is11) {
    collections.forEach((col, i) => {
      if (!col || typeof col !== 'object') return;
      const entity = typeof col.entity === 'string' ? index.entities.get(col.entity) : null;
      if (!entity) return;
      const basePath = `/collections/${i}`;
      const eAttrs = Array.isArray(entity.attributes) ? entity.attributes : [];
      const attrIds = new Set();
      for (const a of eAttrs) { if (a && typeof a.id === 'string') attrIds.add(a.id); }
      const hasContributes = 'contributes' in col && Array.isArray(col.contributes);
      let contribSet = null;
      if (hasContributes) {
        contribSet = new Set(col.contributes);
        col.contributes.forEach((aid, k) => {
          if (!attrIds.has(aid)) {
            D.push(mk('NSC-R24', `${basePath}/contributes/${k}`, 'contributes names no attribute of the entity'));
          }
        });
        const comps = Array.isArray(entity.identity && entity.identity.components) ? entity.identity.components : [];
        const missing = comps.some((c) => typeof c === 'string' && !contribSet.has(c));
        if (missing) {
          D.push(mk('NSC-R24', `${basePath}/contributes`, 'contributes must list every identity component'));
        }
      }
      if (col.locators && typeof col.locators === 'object' && !Array.isArray(col.locators)) {
        for (const name of Object.keys(col.locators)) {
          let bad = false;
          if (!attrIds.has(name)) bad = true;
          else if (contribSet && !contribSet.has(name)) bad = true;
          if (bad) {
            D.push(mk('NSC-R24', `${basePath}/locators/${esc(name)}`, 'locator names no contributed attribute'));
          }
        }
      }
    });
  }

  // FR-125: assurance (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const id = e.identity;
      if (!id || typeof id !== 'object') return;
      if (!('assurance' in id)) return;
      const strategy = id.strategy;
      let bad = false;
      if ((strategy === 'direct' || strategy === 'composite') && id.assurance === 'designation') bad = true;
      if (strategy === 'provisional') bad = true;
      if (bad) {
        D.push(mk('NSC-R25', `/entities/${i}/identity/assurance`, 'identity.assurance is not permitted here'));
      }
    });
  }

  // FR-126: same-location references (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        const v = a.value;
        if (!v || v.resolution !== 'same-location') return;
        const te = v.targetEntity;
        if (typeof te !== 'string') return;
        const target = index.entities.get(te);
        if (!target) return;
        if (!target.identity || target.identity.strategy !== 'provisional') {
          D.push(mk('NSC-R26', `/entities/${i}/attributes/${j}/value/resolution`, 'same-location target must have provisional identity'));
          return;
        }
        if (typeof e.id !== 'string') return;
        const myCols = index.collectionsByEntity.get(e.id) || [];
        const targetCols = index.collectionsByEntity.get(te) || [];
        let aligned = true;
        for (const mc of myCols) {
          const root = index.rootOf(mc);
          if (!root) { aligned = false; break; }
          const rootArt = index.boundArtifact(root);
          if (!rootArt) { aligned = false; break; }
          const rLang = root.locator && root.locator.language;
          const rExpr = root.locator && root.locator.expression;
          const matches = targetCols.filter((tc) => {
            if (tc.parent !== undefined) return false;
            if (index.boundArtifact(tc) !== rootArt) return false;
            const tl = tc.locator;
            return tl && tl.language === rLang && tl.expression === rExpr;
          });
          if (matches.length !== 1) { aligned = false; break; }
        }
        if (!aligned) {
          D.push(mk('NSC-R26', `/entities/${i}/attributes/${j}/value/resolution`, 'same-location target is not aligned'));
        }
      });
    });
  }

  // FR-127: match (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const eAttrs = Array.isArray(e.attributes) ? e.attributes : [];
      eAttrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        const v = a.value;
        if (!v || !Array.isArray(v.match)) return;
        const basePath = `/entities/${i}/attributes/${j}/value`;
        if (!v.cardinality || v.cardinality.max !== 1) {
          D.push(mk('NSC-R27', `${basePath}/cardinality`, 'attribute with match must have cardinality.max 1'));
        }
        const seen = new Set();
        v.match.forEach((m, k) => {
          if (!m || typeof m !== 'object') return;
          const aid = m.attribute;
          if (typeof aid !== 'string') return;
          let bad = false;
          if (seen.has(aid)) bad = true;
          seen.add(aid);
          if (!bad) {
            const found = findLastInAttrs(eAttrs, aid);
            if (!found) bad = true;
            else {
              const fa = found.attr;
              if (!fa.source) bad = true;
              else if (fa.value && fa.value.kind === 'reference') bad = true;
              else if (!fa.value || !fa.value.cardinality || fa.value.cardinality.max !== 1) bad = true;
            }
          }
          if (bad) {
            D.push(mk('NSC-R27', `${basePath}/match/${k}/attribute`, 'match attribute fails'));
          }
        });
        const te = v.targetEntity;
        let targetEntity = null;
        if (typeof te === 'string') {
          targetEntity = index.entities.get(te);
        } else if (te && typeof te === 'object') {
          const cid = te.contract && te.contract.contractId;
          const sha = te.contract && te.contract.sha256;
          if (typeof cid === 'string' && typeof sha === 'string') {
            const ts = index.targets.get(cid) || [];
            const mt = ts.find((t) => typeof t.sha256 === 'string' && t.sha256.toLowerCase() === sha.toLowerCase());
            if (mt) {
              const tes = Array.isArray(mt.contract && mt.contract.entities) ? mt.contract.entities : [];
              targetEntity = tes.find((x) => x && x.id === te.entity) || null;
            }
          }
        }
        if (targetEntity) {
          const tcomps = Array.isArray(targetEntity.identity && targetEntity.identity.components) ? targetEntity.identity.components : [];
          const mcomps = v.match.map((m) => m && m.targetComponent);
          const same = tcomps.length === mcomps.length && tcomps.every((c, k) => c === mcomps[k]);
          if (!same) {
            D.push(mk('NSC-R27', `${basePath}/match`, 'match components differ from target identity components'));
          }
        }
      });
    });
  }

  // FR-128: object targetEntity constraints (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        const v = a.value;
        if (!v) return;
        const te = v.targetEntity;
        if (!te || typeof te !== 'object') return;
        const basePath = `/entities/${i}/attributes/${j}/value`;
        if (v.containment !== 'referenced') {
          D.push(mk('NSC-R28', `${basePath}/containment`, 'object targetEntity requires containment referenced'));
        }
        const cid = te.contract && te.contract.contractId;
        const sha = te.contract && te.contract.sha256;
        const entId = te.entity;
        if (typeof cid !== 'string') return;
        const ts = index.targets.get(cid);
        if (!ts || ts.length === 0) return;
        const mt = ts.find((t) => typeof t.sha256 === 'string' && typeof sha === 'string' && t.sha256.toLowerCase() === sha.toLowerCase());
        if (!mt) {
          D.push(mk('NSC-R28', `${basePath}/targetEntity/contract/sha256`, 'supplied target contract has another digest'));
          return;
        }
        const tes = Array.isArray(mt.contract && mt.contract.entities) ? mt.contract.entities : [];
        const found = tes.find((x) => x && x.id === entId);
        if (!found) {
          D.push(mk('NSC-R28', `${basePath}/targetEntity/entity`, 'target contract does not define the pinned entity'));
        }
      });
    });
  }

  // FR-130: supertypes well-formed (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      if (!('supertypes' in e)) return;
      const sups = e.supertypes;
      if (!Array.isArray(sups)) return;
      sups.forEach((sid, k) => {
        if (typeof sid !== 'string') return;
        if (sid === e.id) {
          D.push(mk('NSC-R30', `/entities/${i}/supertypes/${k}`, 'supertype is the entity itself'));
          return;
        }
        if (!byEntityId.has(sid)) {
          D.push(mk('NSC-R30', `/entities/${i}/supertypes/${k}`, 'supertype names no entity'));
          return;
        }
      });
      const reached = ancestorsOf(e);
      if (typeof e.id === 'string' && reached.has(e.id)) {
        D.push(mk('NSC-R30', `/entities/${i}/supertypes`, 'entity lies on a supertype cycle'));
      }
    });
  }

  // FR-131: restates names an attribute of an ancestor (1.1 only)
  if (is11) {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        if (!('restates' in a)) return;
        const r = a.restates;
        if (typeof r !== 'string') return;
        const ancestors = ancestorsOf(e);
        if (typeof e.id === 'string') ancestors.delete(e.id);
        let found = false;
        for (const aid of ancestors) {
          const ents = byEntityId.get(aid) || [];
          for (const ent of ents) {
            const eAttrs = Array.isArray(ent.attributes) ? ent.attributes : [];
            if (eAttrs.some((x) => x && x.id === r)) { found = true; break; }
          }
          if (found) break;
        }
        if (!found) {
          D.push(mk('NSC-R31', `/entities/${i}/attributes/${j}/restates`, 'restates does not name an attribute of an ancestor entity'));
        }
      });
    });
  }

  // FR-202: reference target identity by profile (§12.1, §12.2)
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const attrs = Array.isArray(e.attributes) ? e.attributes : [];
    attrs.forEach((a, j) => {
      if (!a || typeof a !== 'object') return;
      const v = a.value;
      if (!v || v.kind !== 'reference') return;
      if (v.resolution === 'same-location') return;
      const te = v.targetEntity;
      const basePath = `/entities/${i}/attributes/${j}/value/targetEntity`;
      let targetEntity = null;
      if (typeof te === 'string') {
        targetEntity = index.entities.get(te);
      } else if (te && typeof te === 'object' && is11) {
        const cid = te.contract && te.contract.contractId;
        const sha = te.contract && te.contract.sha256;
        if (typeof cid === 'string' && typeof sha === 'string') {
          const ts = index.targets.get(cid) || [];
          const mt = ts.find((t) => typeof t.sha256 === 'string' && t.sha256.toLowerCase() === sha.toLowerCase());
          if (mt) {
            const tes = Array.isArray(mt.contract && mt.contract.entities) ? mt.contract.entities : [];
            targetEntity = tes.find((x) => x && x.id === te.entity) || null;
          }
        }
      }
      if (!targetEntity) return;
      const strategy = targetEntity.identity && targetEntity.identity.strategy;
      const compCount = Array.isArray(targetEntity.identity && targetEntity.identity.components) ? targetEntity.identity.components.length : 0;
      const hasMatch = Array.isArray(v.match);
      if (profile === 'nsc-exec/1') {
        if (hasMatch) return;
        if (typeof te !== 'string') return;
        if (strategy !== 'direct') {
          D.push(mk('NSC-X02', basePath, 'reference target identity is not direct'));
        }
      } else {
        if (strategy === 'provisional') {
          D.push(mk('NSC-X02', basePath, 'reference target has provisional identity'));
        } else if (!hasMatch) {
          if (strategy === 'composite' || (strategy === 'observation' && compCount > 1)) {
            D.push(mk('NSC-X02', basePath, 'reference target requires match'));
          }
        }
      }
    });
  });

  // FR-204: a collection without parent that names no artifact and the source lists none
  collections.forEach((col, i) => {
    if (!col || typeof col !== 'object') return;
    if (col.parent !== undefined) return;
    if (typeof col.artifact === 'string') return;
    if (artifacts.length === 0) {
      D.push(mk('NSC-X04', `/collections/${i}`, 'collection has no bound artifact'));
    }
  });

  // FR-208: under nsc-exec/2, a reference to another contract with no supplied target
  if (is11 && profile === 'nsc-exec/2') {
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        const v = a.value;
        if (!v || v.kind !== 'reference') return;
        const te = v.targetEntity;
        if (!te || typeof te !== 'object') return;
        const cid = te.contract && te.contract.contractId;
        if (typeof cid !== 'string') return;
        const ts = index.targets.get(cid);
        if (!ts || ts.length === 0) {
          D.push(mk('NSC-X08', `/entities/${i}/attributes/${j}/value/targetEntity`, 'no supplied target contract with the pinned contractId'));
        }
      });
    });
  }

  // FR-209: a 1.1 contract under nsc-exec/1 using 1.1-only capabilities
  if (is11 && profile === 'nsc-exec/1') {
    collections.forEach((col, i) => {
      if (!col || typeof col !== 'object') return;
      if ('parent' in col) D.push(mk('NSC-X09', `/collections/${i}/parent`, '1.1 capability not supported by nsc-exec/1'));
      if ('contributes' in col) D.push(mk('NSC-X09', `/collections/${i}/contributes`, '1.1 capability not supported by nsc-exec/1'));
      if ('locators' in col) D.push(mk('NSC-X09', `/collections/${i}/locators`, '1.1 capability not supported by nsc-exec/1'));
    });
    entities.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const attrs = Array.isArray(e.attributes) ? e.attributes : [];
      attrs.forEach((a, j) => {
        if (!a || typeof a !== 'object') return;
        const v = a.value;
        if (!v) return;
        if (v.resolution === 'same-location') {
          D.push(mk('NSC-X09', `/entities/${i}/attributes/${j}/value/resolution`, '1.1 capability not supported by nsc-exec/1'));
        }
        if ('match' in v) {
          D.push(mk('NSC-X09', `/entities/${i}/attributes/${j}/value/match`, '1.1 capability not supported by nsc-exec/1'));
        }
        if (v.targetEntity && typeof v.targetEntity === 'object') {
          D.push(mk('NSC-X09', `/entities/${i}/attributes/${j}/value/targetEntity`, '1.1 capability not supported by nsc-exec/1'));
        }
      });
    });
  }

  // FR-305: provisional identity
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    if (e.identity && e.identity.strategy === 'provisional') {
      D.push(mk('NSC-A05', `/entities/${i}/identity`, 'provisional identity'));
    }
  });

  // FR-307: observation identity without collisionPolicy
  entities.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const id = e.identity;
    if (id && typeof id === 'object' && id.strategy === 'observation' && !('collisionPolicy' in id)) {
      D.push(mk('NSC-A07', `/entities/${i}/identity`, 'observation identity without collisionPolicy'));
    }
  });

  return D;
}
