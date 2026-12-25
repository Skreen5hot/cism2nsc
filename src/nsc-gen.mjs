import { writeNodeId } from './ids.mjs';
import { resolveContext, checkCism, sourceFormat } from './context.mjs';
import { selectRecordSet } from './record-set.mjs';
import { mapAttributes } from './mapping.mjs';
import { planEntities, mapEntities } from './entities.mjs';
import { applyIdentity } from './identity.mjs';
import { assembleContract } from './assemble.mjs';
import { applyReferences } from './references.mjs';
import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';
import { canonicalize } from '../vendor/nsc-validator/src/jcs.mjs';
import { sha256Hex } from '../vendor/nsc-validator/vendor/sha256.mjs';
import { BIBSS } from '../vendor/bibss/src/bibss.mjs';

// FR-109 (G25): the build string of v0.5.
const BUILD = 'nsc-gen/1.3.0';

// FR-63: N11's items are attribute ids, written exactly as the contract writes them.
const N11 = 'NSC-GEN-N11';

function toMessage(value) {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '';
  try {
    return String(value);
  } catch {
    return '';
  }
}

function describe(e) {
  try {
    if (e && typeof e === 'object' && typeof e.message === 'string') return e.message;
    return String(e);
  } catch {
    return 'unknown';
  }
}

// FR-63: one notice per code. With declared entities a code can arise twice (record and declared
// objects); its items are merged and put in CISM order.
function mergeNotices(notices, cism) {
  const order = new Map();
  const visited = new Set();
  (function walk(n) {
    if (!n || typeof n !== 'object' || visited.has(n)) return;
    visited.add(n);
    if (typeof n.id === 'string' && !order.has(n.id)) order.set(n.id, order.size);
    if (Array.isArray(n.properties)) for (const e of n.properties) walk(e && e.target);
    if (n.itemType) walk(n.itemType);
  })(cism && cism.root);
  const byCode = new Map();
  for (const n of notices) {
    const prev = byCode.get(n.code);
    if (!prev) { byCode.set(n.code, { ...n, items: Array.isArray(n.items) ? n.items.slice() : undefined }); continue; }
    if (!Array.isArray(n.items)) continue;
    if (!prev.items) prev.items = [];
    for (const id of n.items) if (!prev.items.includes(id)) prev.items.push(id);
  }
  const rank = (id) => (order.has(id) ? order.get(id) : Number.MAX_SAFE_INTEGER);
  return [...byCode.values()].map((n) => {
    const out = { code: n.code, message: n.message };
    if (n.items) out.items = n.items.sort((a, b) => rank(a) - rank(b));
    return out;
  });
}

// FR-63: ordered by code; items are CISM node ids written by FR-57, except N11's attribute ids.
function orderNotices(notices) {
  const list = Array.isArray(notices) ? notices.slice() : [];
  list.sort((a, b) => {
    const ac = a && typeof a.code === 'string' ? a.code : '';
    const bc = b && typeof b.code === 'string' ? b.code : '';
    return ac < bc ? -1 : ac > bc ? 1 : 0;
  });
  return list.map((n) => {
    const out = { code: n.code, message: toMessage(n.message) };
    if (Array.isArray(n.items)) {
      out.items = n.code === N11 ? n.items.slice() : n.items.map((id) => writeNodeId(id));
    }
    return out;
  });
}

function refusal(code, message, notices, report, bibssDiagnostics) {
  const result = {
    ok: false,
    contract: null,
    report: report === undefined ? null : report,
    notices: orderNotices(notices),
    error: { code, message: toMessage(message) },
  };
  if (bibssDiagnostics !== undefined) result.bibssDiagnostics = bibssDiagnostics;
  return result;
}

function success(contract, report, notices) {
  return {
    ok: true,
    contract,
    report,
    notices: orderNotices(notices),
    error: null,
  };
}

function runGenerate(cism, context) {
  const ctxResult = resolveContext(context);
  if (!ctxResult || typeof ctxResult !== 'object') {
    return refusal('NSC-GEN-E02', 'context could not be resolved', []);
  }
  if (ctxResult.error) {
    return refusal(ctxResult.error.code, ctxResult.error.message, []);
  }
  const ctx = ctxResult.ctx;
  if (!ctx || typeof ctx !== 'object') {
    return refusal('NSC-GEN-E02', 'context could not be resolved', []);
  }

  const cismError = checkCism(cism);
  if (cismError) {
    return refusal(cismError.code, cismError.message, []);
  }

  const format = sourceFormat(cism);

  const rs = selectRecordSet(cism, ctx.recordSet);
  if (!rs || typeof rs !== 'object') {
    return refusal('NSC-GEN-E01', 'record set selection returned no result', []);
  }
  if (rs.error) {
    return refusal(rs.error.code, rs.error.message, []);
  }

  const notices = [];
  if (Array.isArray(rs.envelope) && rs.envelope.length > 0) {
    notices.push({
      code: 'NSC-GEN-N01',
      message: 'members outside the record set were left out',
      items: rs.envelope.slice(),
    });
  }
  if (Array.isArray(rs.candidates) && rs.candidates.length > 0) {
    notices.push({
      code: 'NSC-GEN-N03',
      message: 'several candidate record sets; one was chosen',
      items: rs.candidates.slice(),
    });
  }

  // FR-9: declared entities (E10, E12, E11, E13) before the record entity is mapped.
  let declared = null;
  if (Array.isArray(ctx.entities) && ctx.entities.length > 0) {
    const plans = planEntities(cism, rs, ctx, format);
    if (plans.error) return refusal(plans.error.code, plans.error.message, notices);
    declared = mapEntities(plans, rs, ctx);
    if (declared.error) return refusal(declared.error.code, declared.error.message, notices);
  }

  const csv = format === 'csv' ? cism.csv : null;
  const mapped = mapAttributes(rs.node, format, rs.sampleSize, csv, declared ? declared.references : undefined);
  if (!mapped || typeof mapped !== 'object') {
    return refusal('NSC-GEN-E05', 'mapping returned no result', notices);
  }
  if (mapped.error) {
    const mappedNotices = Array.isArray(mapped.notices) ? mapped.notices : [];
    return refusal(mapped.error.code, mapped.error.message, notices.concat(mappedNotices));
  }
  if (Array.isArray(mapped.notices)) {
    for (const n of mapped.notices) notices.push(n);
  }

  const identityResult = applyIdentity(mapped, rs.sampleSize, ctx);
  if (!identityResult || typeof identityResult !== 'object') {
    return refusal('NSC-GEN-E09', 'identity step returned no result', notices);
  }
  if (identityResult.error) {
    return refusal(identityResult.error.code, identityResult.error.message, notices);
  }

  const assembled = assembleContract({
    ctx,
    format,
    cism,
    recordSet: rs,
    mapped,
    identity: identityResult.identity,
    attributes: identityResult.attributes,
    decisions: identityResult.decisions,
    declared,
    build: BUILD,
  });
  if (!assembled || typeof assembled !== 'object' || !assembled.contract) {
    return refusal('NSC-GEN-E99', 'assembly returned no contract', notices);
  }
  if (Array.isArray(assembled.notices)) {
    for (const n of assembled.notices) notices.push(n);
  }

  // FR-62, FR-63: one notice per code; with declared entities a code can arise in the record
  // entity and in a declared one.
  const gathered = declared ? mergeNotices(notices, cism) : notices;

  // FR-9: the declared references, after the identity and the assembly, before the digest
  // (FR-101 to FR-106, FR-108). With no declaration the contract comes back unchanged.
  const referenced = applyReferences(assembled.contract, ctx);
  if (!referenced || typeof referenced !== 'object') {
    return refusal('NSC-GEN-E99', 'the references step returned no result', gathered);
  }
  if (referenced.error) {
    // FR-62: E14 to E16 carry the notices of every step that finished, and no N11.
    return refusal(referenced.error.code, referenced.error.message, gathered);
  }
  const contract = referenced.contract;
  const all = gathered.concat(Array.isArray(referenced.notices) ? referenced.notices : []);

  // FR-54: the digest is computed last, with the vendored hash.
  contract.provenance.contractSha256 = NSCValidator.hash(contract);

  // FR-60, FR-107: the exit check validates the serialized contract, with the supplied targets
  // when a reference is declared, and with no option otherwise.
  const text = canonicalize(contract);
  const declaresReference = Array.isArray(ctx.references) && ctx.references.length > 0;
  const report = declaresReference
    ? NSCValidator.validate(text, { targets: Array.isArray(ctx.targets) ? ctx.targets.slice() : [] })
    : NSCValidator.validate(text);
  const ready = !!(
    report &&
    report.valid === true &&
    report.readiness &&
    report.readiness.status === 'ready'
  );
  if (!ready) {
    // FR-61: a defect in NSC-GEN, never a fault of the input; the report is attached.
    return refusal(
      'NSC-GEN-E99',
      'exit check refused the generated contract',
      all,
      report,
    );
  }

  return success(contract, report, all);
}

function runFromSource(input, options) {
  const opts = options && typeof options === 'object' ? options : {};

  let bytes;
  if (typeof input === 'string') {
    bytes = new TextEncoder().encode(input);
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else {
    return refusal(
      'NSC-GEN-E08',
      'input must be a string or Uint8Array',
      [],
      null,
      [],
    );
  }

  // FR-5: the digest of the complete input bytes.
  const sha256 = sha256Hex(bytes);

  // FR-6: sampling off unless sample is true; a given delimiter skips detection.
  const config = {};
  if (opts.sample !== true) config.sampleSize = Number.MAX_SAFE_INTEGER;
  if (Object.prototype.hasOwnProperty.call(opts, 'delimiter')) {
    config.delimiter = opts.delimiter;
  }

  const inferred = BIBSS.infer(input, config);
  const diagnostics =
    inferred && Array.isArray(inferred.diagnostics) ? inferred.diagnostics : [];
  const cism = inferred ? inferred.cism : null;

  // FR-7: no CISM is E08, with BIBSS's diagnostics.
  if (!cism) {
    return refusal('NSC-GEN-E08', 'BIBSS returned no CISM', [], null, diagnostics);
  }

  const context = {};
  for (const key of Object.keys(opts)) {
    if (key === 'sample' || key === 'delimiter') continue;
    context[key] = opts[key];
  }
  context.sha256 = sha256;

  const result = generate(cism, context);
  result.bibssDiagnostics = diagnostics;
  return result;
}

// FR-8: one guard for both entry points. An unexpected exception is returned as E99, never thrown.
function guard(run, fromSourceCall) {
  return function guarded(...args) {
    try {
      return run(...args);
    } catch (e) {
      return refusal(
        'NSC-GEN-E99',
        'unexpected exception: ' + describe(e),
        [],
        null,
        fromSourceCall ? [] : undefined,
      );
    }
  };
}

const generate = guard(runGenerate, false);
const fromSource = guard(runFromSource, true);

// FR-55: the RFC 8785 canonical form, with the vendored canonicalizer.
function serialize(contract) {
  return canonicalize(contract);
}

export const NSCGen = Object.freeze({
  generate,
  fromSource,
  serialize,
  build: BUILD,
});
