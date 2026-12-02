import { CLASS_OF, LEVEL_OF, COLLECTION_LANGS, LENIENT_ABSENCE } from './types.mjs';
import { isJsonPathProfile, isOrderedRowRange } from './locator-grammar.mjs';
import { analyzeSequence } from './normalization.mjs';

function diag(code, path, message) {
  return { code, class: CLASS_OF(code), level: LEVEL_OF(code), path, message };
}

function patternCompiles(p) {
  if (typeof p !== 'string') return true;
  try { new RegExp(p, 'u'); return true; } catch { return false; }
}

function isJsonMediaType(mt) {
  if (typeof mt !== 'string') return false;
  const m = mt.toLowerCase();
  return m === 'application/json' || /^application\/[^+\s]+\+json$/.test(m);
}

function isDelimitedMediaType(mt) {
  if (typeof mt !== 'string') return false;
  const m = mt.toLowerCase();
  return m === 'text/csv' || m === 'text/tab-separated-values';
}

function allowedValueLangs(collLang) {
  if (!collLang || !COLLECTION_LANGS) return null;
  const a = COLLECTION_LANGS instanceof Map ? COLLECTION_LANGS.get(collLang) : COLLECTION_LANGS[collLang];
  if (!a) return null;
  if (a instanceof Set) return [...a];
  if (Array.isArray(a)) return a;
  return null;
}

function isLenient(v) {
  if (v === undefined || v === null) return false;
  if (!LENIENT_ABSENCE) return false;
  if (Array.isArray(LENIENT_ABSENCE)) return LENIENT_ABSENCE.includes(v);
  if (typeof LENIENT_ABSENCE.has === 'function') return LENIENT_ABSENCE.has(v);
  if (typeof LENIENT_ABSENCE === 'object') return LENIENT_ABSENCE[v] === true;
  return false;
}

function anyLenientAbsence(absence) {
  if (!absence || typeof absence !== 'object') return false;
  for (const k of ['missing', 'null', 'emptyString', 'emptyArray']) {
    if (isLenient(absence[k])) return true;
  }
  return false;
}

function enumAdmissible(v, kind) {
  switch (kind) {
    case 'string': case 'uri': case 'date': case 'time': case 'datetime': case 'binary':
      return typeof v === 'string';
    case 'integer':
      return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v);
    case 'decimal':
      return typeof v === 'number' && Number.isFinite(v);
    case 'boolean':
      return typeof v === 'boolean';
    case 'object': case 'reference':
      return false;
    default:
      return true;
  }
}

export function checkValue(contract, index) {
  const diagnostics = [];
  const collections = contract && Array.isArray(contract.collections) ? contract.collections : [];
  const entities = contract && Array.isArray(contract.entities) ? contract.entities : [];
  const artifacts = contract && contract.source && Array.isArray(contract.source.artifacts) ? contract.source.artifacts : [];

  const entityAllowed = new Map();
  for (const col of collections) {
    const collLang = col && col.locator ? col.locator.language : undefined;
    const allowed = allowedValueLangs(collLang);
    if (!allowed) continue;
    const set = new Set(allowed);
    const key = col ? col.entity : undefined;
    const prev = entityAllowed.get(key);
    if (prev === undefined) entityAllowed.set(key, set);
    else for (const l of [...prev]) if (!set.has(l)) prev.delete(l);
  }

  for (let i = 0; i < collections.length; i++) {
    const col = collections[i] || {};
    const colPath = '/collections/' + i;
    const loc = col.locator;
    if (loc && typeof loc === 'object') {
      if (loc.confidence === 'placeholder') {
        diagnostics.push(diag('NSC-X01', colPath + '/locator',
          'Collection locator confidence is placeholder; nsc-exec/1 cannot bind a placeholder locator.'));
      }
      if (loc.language === 'jsonpath' && typeof loc.expression === 'string' && !isJsonPathProfile(loc.expression)) {
        diagnostics.push(diag('NSC-R08', colPath + '/locator/expression',
          'JSONPath expression is outside the NSC JSONPath profile.'));
      }
      if (loc.language === 'rows' && typeof loc.expression === 'string' && /^\d+:\d+$/.test(loc.expression) && !isOrderedRowRange(loc.expression)) {
        diagnostics.push(diag('NSC-R08', colPath + '/locator/expression',
          'A closed rows range must have start no greater than end.'));
      }
    }
    const rc = col.recordClassification;
    const rules = rc && Array.isArray(rc.transportArtifactRules) ? rc.transportArtifactRules : null;
    if (rules) {
      const colAllowed = allowedValueLangs(loc && loc.language);
      for (let r = 0; r < rules.length; r++) {
        const rule = rules[r] || {};
        const rulePath = colPath + '/recordClassification/transportArtifactRules/' + r;
        if ('pattern' in rule && !patternCompiles(rule.pattern)) {
          diagnostics.push(diag('NSC-R12', rulePath + '/pattern',
            'Classification predicate pattern does not compile as a Unicode regular expression.'));
        }
        const preds = Array.isArray(rule.locators) ? rule.locators : [];
        for (let p = 0; p < preds.length; p++) {
          const pred = preds[p] || {};
          const predPath = rulePath + '/locators/' + p;
          if (pred.confidence === 'placeholder') {
            diagnostics.push(diag('NSC-X01', predPath,
              'Predicate locator confidence is placeholder; nsc-exec/1 cannot bind a placeholder locator.'));
          }
          if (pred.language === 'sql-column') {
            diagnostics.push(diag('NSC-X03', predPath + '/language',
              'Predicate locator uses sql-column, which is not supported by nsc-exec/1.'));
          }
          if (pred.language && colAllowed && !colAllowed.includes(pred.language)) {
            diagnostics.push(diag('NSC-R07', predPath + '/language',
              'Predicate locator language is not allowed inside this collection.'));
          }
          if (pred.language === 'jsonpath' && typeof pred.expression === 'string' && !isJsonPathProfile(pred.expression)) {
            diagnostics.push(diag('NSC-R08', predPath + '/expression',
              'JSONPath expression is outside the NSC JSONPath profile.'));
          }
        }
      }
    }
  }

  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i] || {};
    const entPath = '/entities/' + i;
    const identity = ent.identity || {};
    const strategy = identity.strategy;
    const idComps = Array.isArray(identity.components) ? identity.components : [];
    const isDirectOrComposite = strategy === 'direct' || strategy === 'composite';
    const attrs = Array.isArray(ent.attributes) ? ent.attributes : [];

    for (let j = 0; j < attrs.length; j++) {
      const att = attrs[j] || {};
      const attPath = entPath + '/attributes/' + j;
      const value = att.value || {};
      const kind = value.kind;
      const card = value.cardinality || {};
      const max = card.max;
      const min = card.min;
      const source = att.source || {};
      const loc = source.locator;

      if (loc && loc.confidence === 'placeholder') {
        diagnostics.push(diag('NSC-X01', attPath + '/source/locator',
          'Attribute locator confidence is placeholder; nsc-exec/1 cannot bind a placeholder locator.'));
      }
      if (loc && loc.language === 'sql-column') {
        diagnostics.push(diag('NSC-X03', attPath + '/source/locator/language',
          'Attribute locator uses sql-column, which is not supported by nsc-exec/1.'));
      }
      if (loc && loc.language) {
        const allowed = entityAllowed.get(ent.id);
        if (allowed && !allowed.has(loc.language)) {
          diagnostics.push(diag('NSC-R07', attPath + '/source/locator/language',
            'Attribute locator language is not allowed inside every collection that targets this entity.'));
        }
      }
      if (loc && loc.language === 'jsonpath' && typeof loc.expression === 'string' && !isJsonPathProfile(loc.expression)) {
        diagnostics.push(diag('NSC-R08', attPath + '/source/locator/expression',
          'JSONPath expression is outside the NSC JSONPath profile.'));
      }

      const cons = att.constraints;
      if (cons && typeof cons === 'object' && !Array.isArray(cons)) {
        const consPath = attPath + '/constraints';
        const isNumeric = kind === 'integer' || kind === 'decimal';
        const isStringy = kind === 'string' || kind === 'uri';
        if ('minimum' in cons && !isNumeric) {
          diagnostics.push(diag('NSC-R14', consPath + '/minimum',
            'minimum applies only to integer and decimal kinds.'));
        }
        if ('maximum' in cons && !isNumeric) {
          diagnostics.push(diag('NSC-R14', consPath + '/maximum',
            'maximum applies only to integer and decimal kinds.'));
        }
        if ('minLength' in cons && !isStringy) {
          diagnostics.push(diag('NSC-R14', consPath + '/minLength',
            'minLength applies only to string and uri kinds.'));
        }
        if ('maxLength' in cons && !isStringy) {
          diagnostics.push(diag('NSC-R14', consPath + '/maxLength',
            'maxLength applies only to string and uri kinds.'));
        }
        if ('pattern' in cons) {
          if (!isStringy) {
            diagnostics.push(diag('NSC-R14', consPath + '/pattern',
              'pattern applies only to string and uri kinds.'));
          } else if (!patternCompiles(cons.pattern)) {
            diagnostics.push(diag('NSC-R14', consPath + '/pattern',
              'Constraint pattern does not compile as a Unicode regular expression.'));
          }
        }
        if (isNumeric && typeof cons.minimum === 'number' && typeof cons.maximum === 'number' && cons.minimum > cons.maximum) {
          diagnostics.push(diag('NSC-R14', consPath, 'Lower bound exceeds upper bound.'));
        }
        if (isStringy && typeof cons.minLength === 'number' && typeof cons.maxLength === 'number' && cons.minLength > cons.maxLength) {
          diagnostics.push(diag('NSC-R14', consPath, 'minLength exceeds maxLength.'));
        }
        if (Array.isArray(cons.enum)) {
          for (const v of cons.enum) {
            if (!enumAdmissible(v, kind)) {
              diagnostics.push(diag('NSC-R14', consPath + '/enum',
                'Enum value is not admissible for the declared kind.'));
              break;
            }
          }
        }
      }

      if (Array.isArray(att.normalization)) {
        for (let n = 0; n < att.normalization.length; n++) {
          const op = att.normalization[n];
          if (op && typeof op === 'object' && 'pattern' in op && !patternCompiles(op.pattern)) {
            diagnostics.push(diag('NSC-R12', attPath + '/normalization/' + n + '/pattern',
              'Normalization pattern does not compile as a Unicode regular expression.'));
          }
        }
      }

      const ev = att.evidence;
      if (ev && typeof ev === 'object' && !Array.isArray(ev)) {
        if (typeof ev.occurrences === 'number' && typeof ev.sampleSize === 'number' && ev.occurrences > ev.sampleSize) {
          diagnostics.push(diag('NSC-R20', attPath + '/evidence', 'occurrences exceeds sampleSize.'));
        }
        const td = ev.typeDistribution;
        if (typeof ev.observedValueCount === 'number' && td && typeof td === 'object' && !Array.isArray(td)) {
          let sum = 0;
          for (const k of Object.keys(td)) {
            const v = td[k];
            if (typeof v === 'number' && Number.isFinite(v)) sum += v;
          }
          if (sum !== ev.observedValueCount) {
            diagnostics.push(diag('NSC-R20', attPath + '/evidence/typeDistribution',
              'typeDistribution does not sum to observedValueCount.'));
          }
        }
      }

      if (Array.isArray(att.normalization) && att.normalization.length > 0) {
        const start = loc && loc.language === 'column'
          ? { type: 'string', min: 0, exact: true }
          : { type: null, min: 0, exact: false };
        let result = null;
        try { result = analyzeSequence(att.normalization, kind, max, start); } catch { result = null; }
        if (result && result.blocker) {
          const idx = typeof result.blocker.index === 'number' ? result.blocker.index : 0;
          const reason = typeof result.blocker.reason === 'string' && result.blocker.reason
            ? result.blocker.reason
            : 'Normalization operation rejects its statically known input shape.';
          diagnostics.push(diag('NSC-X06', attPath + '/normalization/' + idx, reason));
        } else if (result && result.advisory) {
          const reason = typeof result.advisory === 'string' && result.advisory
            ? result.advisory
            : 'Normalization result is inconsistent with the declared kind or cardinality.';
          diagnostics.push(diag('NSC-A04', attPath + '/normalization', reason));
        }
      }

      if (anyLenientAbsence(att.absence)) {
        const isIdComp = idComps.includes(att.id);
        if (isIdComp && isDirectOrComposite) {
          diagnostics.push(diag('NSC-A03', attPath + '/absence',
            'A direct or composite identity component uses a lenient absence action.'));
        } else if (typeof min === 'number' && min >= 1) {
          diagnostics.push(diag('NSC-A02', attPath + '/absence',
            'A mandatory attribute uses a lenient absence action.'));
        }
      }
    }
  }

  const normRoot = contract ? contract.normalization : null;
  const defaults = normRoot && Array.isArray(normRoot.defaultStringOperations) ? normRoot.defaultStringOperations : null;
  if (defaults) {
    for (let n = 0; n < defaults.length; n++) {
      const op = defaults[n];
      if (op && typeof op === 'object' && 'pattern' in op && !patternCompiles(op.pattern)) {
        diagnostics.push(diag('NSC-R12', '/normalization/defaultStringOperations/' + n + '/pattern',
          'Default string operation pattern does not compile as a Unicode regular expression.'));
      }
    }
  }

  const rowsArtifactIdx = new Set();
  const boundArtifactIdx = new Set();
  for (const col of collections) {
    let bound;
    try {
      bound = index && typeof index.boundArtifact === 'function' ? index.boundArtifact(col) : undefined;
    } catch { bound = undefined; }
    if (!bound) continue;
    const idx = artifacts.indexOf(bound);
    if (idx < 0) continue;
    boundArtifactIdx.add(idx);
    if (col && col.locator && col.locator.language === 'rows') rowsArtifactIdx.add(idx);
  }
  const sortedRows = [...rowsArtifactIdx].sort((a, b) => a - b);
  for (const idx of sortedRows) {
    const art = artifacts[idx] || {};
    const dialect = art.dialect;
    const hr = dialect && typeof dialect === 'object' ? dialect.headerRows : undefined;
    if (hr !== undefined && hr !== 1) {
      diagnostics.push(diag('NSC-X05', '/source/artifacts/' + idx + '/dialect/headerRows',
        'nsc-exec/1 supports exactly one header row for delimited text.'));
    }
  }
  const sortedBound = [...boundArtifactIdx].sort((a, b) => a - b);
  for (const idx of sortedBound) {
    const art = artifacts[idx] || {};
    const mt = art.mediaType;
    if (mt !== undefined && !isJsonMediaType(mt) && !isDelimitedMediaType(mt)) {
      diagnostics.push(diag('NSC-X07', '/source/artifacts/' + idx + '/mediaType',
        'Bound artifact media type is neither JSON nor delimited text.'));
    }
  }

  return diagnostics;
}
