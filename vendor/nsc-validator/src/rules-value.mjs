import { CLASS_OF, LENIENT_ABSENCE, COLLECTION_LANGS } from './types.mjs';
import { isJsonPathProfile, isOrderedRowRange } from './locator-grammar.mjs';
import { analyzeSequence } from './normalization.mjs';

const _CLASS_BY_LETTER = { R: 'validity', X: 'readiness', A: 'advisory', S: 'validity' };
function classOf(code) {
  try {
    const c = typeof CLASS_OF === 'function' ? CLASS_OF(code) : undefined;
    if (c === 'validity' || c === 'readiness' || c === 'advisory' || c === 'fault') return c;
  } catch { /* defensive */ }
  return _CLASS_BY_LETTER[code[4]] || 'validity';
}

function diag(code, path, message) {
  return { code, class: classOf(code), level: 2, path, message };
}

function esc(s) { return String(s).replace(/~/g, '~0').replace(/\//g, '~1'); }

const _DEFAULT_LENIENT = new Set(['no-observation', 'no-value', 'normalize-to-null']);
function isLenientAction(a) {
  if (typeof a !== 'string') return false;
  const L = LENIENT_ABSENCE;
  if (L instanceof Set) return L.has(a);
  if (Array.isArray(L)) return L.includes(a);
  return _DEFAULT_LENIENT.has(a);
}

const _DEFAULT_COLLECTION_LANGS = {
  jsonpath: new Set(['jsonpath', 'json-pointer', 'property']),
  'json-pointer': new Set(['jsonpath', 'json-pointer', 'property']),
  rows: new Set(['column', 'sql-column']),
};
function allowedInside(colLang, hasParent) {
  if (hasParent) return new Set(['json-pointer']);
  if (COLLECTION_LANGS && typeof COLLECTION_LANGS === 'object') {
    const x = COLLECTION_LANGS[colLang];
    if (x instanceof Set) return x;
    if (Array.isArray(x)) return new Set(x);
  }
  return _DEFAULT_COLLECTION_LANGS[colLang] || new Set();
}

function isJsonMedia(m) {
  if (typeof m !== 'string') return false;
  const lo = m.toLowerCase();
  return lo === 'application/json' || /^application\/.+\+json$/.test(lo);
}
function isDelimMedia(m) {
  if (typeof m !== 'string') return false;
  const lo = m.toLowerCase();
  return lo === 'text/csv' || lo === 'text/tab-separated-values';
}

function patternOK(p) {
  if (typeof p !== 'string') return true;
  try { new RegExp(p, 'u'); return true; } catch { return false; }
}

function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0); }
const _DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validDate(s) {
  if (typeof s !== 'string') return false;
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s)) return false;
  const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
  if (y < 1) return false;
  if (m < 1 || m > 12) return false;
  const max = (m === 2 && isLeapYear(y)) ? 29 : _DIM[m - 1];
  return d >= 1 && d <= max;
}
function validTimeBody(s) {
  if (typeof s !== 'string') return false;
  const m = /^([0-9]{2}):([0-9]{2}):([0-9]{2})(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$/.exec(s);
  if (!m) return false;
  const hh = +m[1], mm = +m[2], ss = +m[3];
  if (hh > 23 || mm > 59 || ss > 59) return false;
  const off = m[5];
  if (off !== 'Z') {
    const oh = +off.slice(1, 3), om = +off.slice(4, 6);
    if (oh > 14 || om > 59) return false;
    if (oh === 14 && om !== 0) return false;
  }
  return true;
}
function validDatetime(s) {
  if (typeof s !== 'string') return false;
  const i = s.indexOf('T');
  if (i < 0) return false;
  return validDate(s.slice(0, i)) && validTimeBody(s.slice(i + 1));
}

function enumValueOK(v, kind) {
  switch (kind) {
    case 'string':
    case 'uri':
    case 'binary':
      return typeof v === 'string';
    case 'date': return validDate(v);
    case 'time': return validTimeBody(v);
    case 'datetime': return validDatetime(v);
    case 'integer': return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v);
    case 'decimal': return typeof v === 'number' && Number.isFinite(v);
    case 'boolean': return v === true || v === false;
    default: return false;
  }
}

function numericKind(k) { return k === 'integer' || k === 'decimal'; }
function stringKind(k) { return k === 'string' || k === 'uri'; }
function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

function checkConstraints(attr, kind, basePath, diags) {
  const c = attr.constraints;
  if (!c || typeof c !== 'object') return;
  if (has(c, 'minimum') && !numericKind(kind)) {
    diags.push(diag('NSC-R14', basePath + '/constraints/minimum', 'minimum applies only to integer or decimal'));
  }
  if (has(c, 'maximum') && !numericKind(kind)) {
    diags.push(diag('NSC-R14', basePath + '/constraints/maximum', 'maximum applies only to integer or decimal'));
  }
  if (has(c, 'minLength') && !stringKind(kind)) {
    diags.push(diag('NSC-R14', basePath + '/constraints/minLength', 'minLength applies only to string or uri'));
  }
  if (has(c, 'maxLength') && !stringKind(kind)) {
    diags.push(diag('NSC-R14', basePath + '/constraints/maxLength', 'maxLength applies only to string or uri'));
  }
  if (has(c, 'pattern')) {
    if (!stringKind(kind)) {
      diags.push(diag('NSC-R14', basePath + '/constraints/pattern', 'pattern applies only to string or uri'));
    } else if (!patternOK(c.pattern)) {
      diags.push(diag('NSC-R14', basePath + '/constraints/pattern', 'pattern does not compile as new RegExp(.., "u")'));
    }
  }
  if (numericKind(kind) && typeof c.minimum === 'number' && typeof c.maximum === 'number' && c.minimum > c.maximum) {
    diags.push(diag('NSC-R14', basePath + '/constraints', 'minimum exceeds maximum'));
  }
  if (stringKind(kind) && typeof c.minLength === 'number' && typeof c.maxLength === 'number' && c.minLength > c.maxLength) {
    diags.push(diag('NSC-R14', basePath + '/constraints', 'minLength exceeds maxLength'));
  }
  if (Array.isArray(c.enum)) {
    let bad = false;
    if (kind === 'object' || kind === 'reference') {
      if (c.enum.length > 0) bad = true;
    } else {
      for (const v of c.enum) {
        if (!enumValueOK(v, kind)) { bad = true; break; }
      }
    }
    if (bad) {
      diags.push(diag('NSC-R14', basePath + '/constraints/enum', 'enum value not admissible for the declared kind'));
    }
  }
}

function checkEvidence(attr, basePath, diags) {
  const e = attr.evidence;
  if (!e || typeof e !== 'object') return;
  if (typeof e.occurrences === 'number' && typeof e.sampleSize === 'number' && e.occurrences > e.sampleSize) {
    diags.push(diag('NSC-R20', basePath + '/evidence', 'occurrences exceed sampleSize'));
  }
  if (typeof e.observedValueCount === 'number' && e.typeDistribution && typeof e.typeDistribution === 'object') {
    let sum = 0, ok = true;
    for (const k of Object.keys(e.typeDistribution)) {
      const v = e.typeDistribution[k];
      if (typeof v !== 'number') { ok = false; break; }
      sum += v;
    }
    if (ok && sum !== e.observedValueCount) {
      diags.push(diag('NSC-R20', basePath + '/evidence/typeDistribution', 'typeDistribution values do not sum to observedValueCount'));
    }
  }
}

function checkLocatorBasic(loc, basePath, diags) {
  if (!loc || typeof loc !== 'object') return;
  if (loc.language === 'jsonpath') {
    if (typeof loc.expression === 'string' && !isJsonPathProfile(loc.expression)) {
      diags.push(diag('NSC-R08', basePath + '/expression', 'jsonpath expression outside the NSC JSONPath profile'));
    }
  } else if (loc.language === 'rows') {
    if (typeof loc.expression === 'string' && /^\d+:\d+$/.test(loc.expression) && !isOrderedRowRange(loc.expression)) {
      diags.push(diag('NSC-R08', basePath + '/expression', 'closed rows range has start after end'));
    }
  }
  if (loc.confidence === 'placeholder') {
    diags.push(diag('NSC-X01', basePath, 'placeholder locator is not ready for execution'));
  }
  if (loc.language === 'sql-column') {
    diags.push(diag('NSC-X03', basePath + '/language', 'sql-column locators are not supported by this profile'));
  }
}

function checkNormOps(ops, basePath, diags) {
  if (!Array.isArray(ops)) return;
  const seen = new Set();
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    if (!op || typeof op !== 'object') continue;
    if (typeof op.pattern === 'string' && !patternOK(op.pattern)) {
      diags.push(diag('NSC-R12', basePath + '/' + i + '/pattern', 'normalization pattern does not compile as new RegExp(.., "u")'));
    }
    if (typeof op.id === 'string') {
      if (seen.has(op.id)) {
        diags.push(diag('NSC-R29', basePath + '/' + i + '/id', 'repeated normalization step id within this sequence'));
      } else {
        seen.add(op.id);
      }
    }
  }
}

function checkPredicate(pred, basePath, colLang, hasParent, diags) {
  if (!pred || typeof pred !== 'object') return;
  if (typeof pred.pattern === 'string' && !patternOK(pred.pattern)) {
    diags.push(diag('NSC-R12', basePath + '/pattern', 'predicate pattern does not compile as new RegExp(.., "u")'));
  }
  if (Array.isArray(pred.locators)) {
    const allowed = allowedInside(colLang, hasParent);
    for (let i = 0; i < pred.locators.length; i++) {
      const loc = pred.locators[i];
      const lp = basePath + '/locators/' + i;
      checkLocatorBasic(loc, lp, diags);
      if (loc && typeof loc === 'object' && typeof loc.language === 'string' && !allowed.has(loc.language)) {
        diags.push(diag('NSC-R07', lp + '/language', 'predicate locator language not allowed inside this collection'));
      }
    }
  }
}

function analyzeSafely(ops, kind, max, start) {
  try {
    const r = analyzeSequence(ops, kind, max, start);
    if (r && typeof r === 'object') return r;
  } catch { /* defensive */ }
  return { blocker: null, advisory: null };
}

export function checkValue(contract, index) {
  const diags = [];
  if (!contract || typeof contract !== 'object') return diags;

  const entities = Array.isArray(contract.entities) ? contract.entities : [];
  const collections = Array.isArray(contract.collections) ? contract.collections : [];
  const artifacts = (contract.source && Array.isArray(contract.source.artifacts)) ? contract.source.artifacts : [];

  const idx = index || {};
  const boundOf = typeof idx.boundArtifact === 'function' ? (c) => idx.boundArtifact(c) : () => undefined;
  const effOf = typeof idx.effectiveLocator === 'function' ? (c, a) => idx.effectiveLocator(c, a) : () => undefined;
  const colById = (id) => {
    if (idx.collectionById && typeof idx.collectionById.get === 'function') return idx.collectionById.get(id);
    return collections.find((c) => c && c.id === id);
  };

  const boundSet = new Set();
  for (const col of collections) {
    const a = boundOf(col);
    if (a) boundSet.add(a);
  }

  for (let i = 0; i < artifacts.length; i++) {
    const art = artifacts[i];
    if (!art || typeof art !== 'object') continue;
    if (!boundSet.has(art)) continue;
    const hr = art.dialect && art.dialect.headerRows;
    if (hr !== undefined && hr !== 1) {
      const byRows = collections.some((c) => c && !c.parent && c.locator && c.locator.language === 'rows' && boundOf(c) === art);
      if (byRows) {
        diags.push(diag('NSC-X05', '/source/artifacts/' + i + '/dialect/headerRows', 'a bound rows artifact declares dialect.headerRows other than 1'));
      }
    }
    if (typeof art.mediaType === 'string' && !isJsonMedia(art.mediaType) && !isDelimMedia(art.mediaType)) {
      diags.push(diag('NSC-X07', '/source/artifacts/' + i + '/mediaType', 'bound artifact media type is neither JSON nor delimited text'));
    }
  }

  for (let ci = 0; ci < collections.length; ci++) {
    const col = collections[ci];
    if (!col || typeof col !== 'object') continue;
    const base = '/collections/' + ci;
    const hasParent = typeof col.parent === 'string';

    if (hasParent) {
      const parentCol = colById(col.parent);
      if (parentCol && parentCol.locator && typeof parentCol.locator.language === 'string') {
        const allowed = allowedInside(parentCol.locator.language, typeof parentCol.parent === 'string');
        if (col.locator && typeof col.locator === 'object' && typeof col.locator.language === 'string' && !allowed.has(col.locator.language)) {
          diags.push(diag('NSC-R07', base + '/locator/language', 'collection locator language not allowed inside its parent collection'));
        }
      }
    }

    checkLocatorBasic(col.locator, base + '/locator', diags);

    if (col.locators && typeof col.locators === 'object') {
      const colLang = col.locator && col.locator.language;
      const insideThis = allowedInside(colLang, hasParent);
      for (const key of Object.keys(col.locators)) {
        const loc = col.locators[key];
        const lp = base + '/locators/' + esc(key);
        checkLocatorBasic(loc, lp, diags);
        if (loc && typeof loc === 'object' && typeof loc.language === 'string' && !insideThis.has(loc.language)) {
          diags.push(diag('NSC-R07', lp + '/language', 'per-collection locator language not allowed inside this collection'));
        }
      }
    }

    if (Array.isArray(col.normalization)) {
      checkNormOps(col.normalization, base + '/normalization', diags);
      if (col.normalization.length > 0) {
        const colLang = col.locator && col.locator.language;
        const start = colLang === 'column'
          ? { type: 'string', min: 0, exact: true }
          : { type: null, min: 0, exact: false };
        const r = analyzeSafely(col.normalization, 'string', '*', start);
        if (r && r.blocker && typeof r.blocker.index === 'number') {
          diags.push(diag('NSC-X06', base + '/normalization/' + r.blocker.index, (r.blocker && r.blocker.reason) || 'collection normalization operation receives a value it does not accept'));
        }
      }
    }

    if (col.recordClassification && typeof col.recordClassification === 'object') {
      const colLang = col.locator && col.locator.language;
      for (const key of Object.keys(col.recordClassification)) {
        const arr = col.recordClassification[key];
        if (Array.isArray(arr)) {
          for (let pi = 0; pi < arr.length; pi++) {
            checkPredicate(arr[pi], base + '/recordClassification/' + esc(key) + '/' + pi, colLang, hasParent, diags);
          }
        }
      }
    }
  }

  if (contract.normalization && typeof contract.normalization === 'object' && Array.isArray(contract.normalization.defaultStringOperations)) {
    checkNormOps(contract.normalization.defaultStringOperations, '/normalization/defaultStringOperations', diags);
  }

  for (let ei = 0; ei < entities.length; ei++) {
    const entity = entities[ei];
    if (!entity || typeof entity !== 'object') continue;
    const attrs = Array.isArray(entity.attributes) ? entity.attributes : [];
    const idStrategy = entity.identity && entity.identity.strategy;
    const idComponents = (entity.identity && Array.isArray(entity.identity.components)) ? entity.identity.components : [];
    const isDirectOrComp = idStrategy === 'direct' || idStrategy === 'composite';

    for (let ai = 0; ai < attrs.length; ai++) {
      const attr = attrs[ai];
      if (!attr || typeof attr !== 'object') continue;
      const base = '/entities/' + ei + '/attributes/' + ai;
      const kind = attr.value && attr.value.kind;

      if (attr.source && attr.source.locator) {
        checkLocatorBasic(attr.source.locator, base + '/source/locator', diags);
      }

      if (attr.source && attr.source.locator && typeof attr.source.locator.language === 'string') {
        const srcLang = attr.source.locator.language;
        let fails = false;
        for (const col of collections) {
          if (!col || col.entity !== entity.id) continue;
          if (Array.isArray(col.contributes) && !col.contributes.includes(attr.id)) continue;
          if (col.locators && typeof col.locators === 'object' && Object.prototype.hasOwnProperty.call(col.locators, attr.id)) continue;
          const allowed = allowedInside(col.locator && col.locator.language, typeof col.parent === 'string');
          if (!allowed.has(srcLang)) { fails = true; break; }
        }
        if (fails) {
          diags.push(diag('NSC-R07', base + '/source/locator/language', 'attribute locator language not allowed inside a contributing collection'));
        }
      }

      if (kind) checkConstraints(attr, kind, base, diags);

      checkEvidence(attr, base, diags);

      if (Array.isArray(attr.normalization) && attr.normalization.length > 0) {
        checkNormOps(attr.normalization, base + '/normalization', diags);
        const starts = [];
        const startKeys = new Set();
        for (const col of collections) {
          if (!col || col.entity !== entity.id) continue;
          const eloc = effOf(col, attr);
          if (!eloc || typeof eloc.language !== 'string') continue;
          const s = eloc.language === 'column'
            ? { type: 'string', min: 0, exact: true }
            : { type: null, min: 0, exact: false };
          const k = JSON.stringify(s);
          if (!startKeys.has(k)) { startKeys.add(k); starts.push(s); }
        }
        if (starts.length === 0 && attr.source && attr.source.locator && typeof attr.source.locator.language === 'string') {
          const lang = attr.source.locator.language;
          starts.push(lang === 'column'
            ? { type: 'string', min: 0, exact: true }
            : { type: null, min: 0, exact: false });
        }
        const max = attr.value && attr.value.cardinality && attr.value.cardinality.max;
        let firstBlocker = null, firstAdvisory = null;
        for (const s of starts) {
          const r = analyzeSafely(attr.normalization, kind, max, s);
          if (r && r.blocker && firstBlocker === null) firstBlocker = r.blocker;
          else if (r && r.advisory && firstAdvisory === null) firstAdvisory = r.advisory;
          if (firstBlocker) break;
        }
        if (firstBlocker !== null) {
          diags.push(diag('NSC-X06', base + '/normalization/' + firstBlocker.index, firstBlocker.reason || 'normalization operation receives a value it does not accept'));
        } else if (firstAdvisory !== null) {
          diags.push(diag('NSC-A04', base + '/normalization', typeof firstAdvisory === 'string' ? firstAdvisory : 'normalization sequence ends in a shape or type inconsistent with the declared kind or cardinality'));
        }
      }

      const abs = attr.absence;
      if (abs && typeof abs === 'object') {
        const anyLenient =
          isLenientAction(abs.missing) ||
          isLenientAction(abs.null) ||
          isLenientAction(abs.emptyString) ||
          isLenientAction(abs.emptyArray);
        if (anyLenient) {
          const isIdComp = isDirectOrComp && idComponents.includes(attr.id);
          if (isIdComp) {
            diags.push(diag('NSC-A03', base + '/absence', 'identity component has a lenient absence action; absent keys will be rejected'));
          } else {
            const min = attr.value && attr.value.cardinality && attr.value.cardinality.min;
            if (typeof min === 'number' && min >= 1) {
              diags.push(diag('NSC-A02', base + '/absence', 'mandatory attribute has a lenient absence action'));
            }
          }
        }
      }
    }
  }

  const attrEntries = [];
  const artIdByRef = new Map();
  let artCounter = 0;
  for (const a of artifacts) { artIdByRef.set(a, artCounter++); }

  for (let ei = 0; ei < entities.length; ei++) {
    const entity = entities[ei];
    if (!entity || typeof entity !== 'object') continue;
    const attrs = Array.isArray(entity.attributes) ? entity.attributes : [];
    for (let ai = 0; ai < attrs.length; ai++) {
      const attr = attrs[ai];
      if (!attr || typeof attr !== 'object') continue;
      const kind = attr.value && attr.value.kind;
      if (kind === 'reference') continue;
      const signatures = new Set();
      for (const col of collections) {
        if (!col || col.entity !== entity.id) continue;
        if (typeof col.parent === 'string') continue;
        const eloc = effOf(col, attr);
        if (!eloc || typeof eloc.language !== 'string' || typeof eloc.expression !== 'string') continue;
        const bound = boundOf(col);
        if (!bound) continue;
        const bkey = artIdByRef.has(bound) ? artIdByRef.get(bound) : ('x:' + (bound && bound.id ? bound.id : ''));
        const colLang = (col.locator && col.locator.language) || '';
        const colExpr = (col.locator && col.locator.expression) || '';
        const sig = JSON.stringify([bkey, colLang, colExpr, eloc.language, eloc.expression]);
        signatures.add(sig);
      }
      attrEntries.push({ ei, ai, entityId: entity.id, signatures });
    }
  }

  for (let i = 0; i < attrEntries.length; i++) {
    const cur = attrEntries[i];
    if (cur.signatures.size === 0) continue;
    let conflict = false;
    for (let j = 0; j < i && !conflict; j++) {
      const prev = attrEntries[j];
      if (prev.entityId === cur.entityId) continue;
      for (const s of cur.signatures) {
        if (prev.signatures.has(s)) { conflict = true; break; }
      }
    }
    if (conflict) {
      diags.push(diag('NSC-A08', '/entities/' + cur.ei + '/attributes/' + cur.ai, 'two attributes of different entities read the same source member'));
    }
  }

  return diags;
}
