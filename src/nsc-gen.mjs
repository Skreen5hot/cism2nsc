import { writeNodeId } from './ids.mjs';
import { resolveContext, checkCism, sourceFormat } from './context.mjs';
import { selectRecordSet } from './record-set.mjs';
import { mapAttributes } from './mapping.mjs';
import { planEntities, mapEntities } from './entities.mjs';
import { applyIdentity } from './identity.mjs';
import { assembleContract } from './assemble.mjs';
import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';
import { canonicalize } from '../vendor/nsc-validator/src/jcs.mjs';
import { sha256Hex } from '../vendor/nsc-validator/vendor/sha256.mjs';
import { BIBSS } from '../vendor/bibss/src/bibss.mjs';

const BUILD = 'nsc-gen/1.1.0';

function toMessage(value) {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '';
  try {
    return String(value);
  } catch {
    return '';
  }
}

// FR-63: one notice per code. With declared entities a code can arise twice (record and declared
// objects); its items are merged and put in CISM order.
function mergeNotices(notices, cism) {
  const order = new Map();
  (function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (typeof n.id === 'string' && !order.has(n.id)) order.set(n.id, order.size);
    if (Array.isArray(n.properties)) for (const e of n.properties) walk(e && e.target);
    if (n.itemType) walk(n.itemType);
  })(cism && cism.root);
  const byCode = new Map();
  for (const n of notices) {
    const prev = byCode.get(n.code);
    if (!prev) { byCode.set(n.code, { ...n, items: Array.isArray(n.items) ? n.items.slice() : undefined }); continue; }
    for (const id of n.items || []) if (!prev.items.includes(id)) prev.items.push(id);
  }
  const rank = (id) => (order.has(id) ? order.get(id) : Number.MAX_SAFE_INTEGER);
  return [...byCode.values()].map((n) => {
    const out = { code: n.code, message: n.message };
    if (n.items) out.items = n.items.sort((a, b) => rank(a) - rank(b));
    return out;
  });
}

function orderNotices(notices) {
  const list = Array.isArray(notices) ? notices.slice() : [];
  list.sort((a, b) => {
    const ac = a && typeof a.code === 'string' ? a.code : '';
    const bc = b && typeof b.code === 'string' ? b.code : '';
    return ac < bc ? -1 : ac > bc ? 1 : 0;
  });
  return list.map((n) => {
    const out = { code: n.code, message: toMessage(n.message) };
    if (Array.isArray(n.items)) out.items = n.items.map((id) => writeNodeId(id));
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
  if (ctx.entities.length > 0) {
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
  if (Array.isArray(assembled.notices)) {
    for (const n of assembled.notices) notices.push(n);
  }

  const contract = assembled.contract;
  contract.provenance.contractSha256 = NSCValidator.hash(contract);

  const text = canonicalize(contract);
  const report = NSCValidator.validate(text);
  const ready = !!(
    report &&
    report.valid === true &&
    report.readiness &&
    report.readiness.status === 'ready'
  );
  if (!ready) {
    return refusal(
      'NSC-GEN-E99',
      'exit check refused the generated contract',
      notices,
      report,
    );
  }

  return success(contract, report, declared ? mergeNotices(notices, cism) : notices);
}

function generate(cism, context) {
  try {
    return runGenerate(cism, context);
  } catch (e) {
    const message = e && e.message ? String(e.message) : String(e);
    return refusal('NSC-GEN-E99', 'unexpected exception: ' + message, []);
  }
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

  const sha256 = sha256Hex(bytes);

  const config = {};
  if (opts.sample !== true) config.sampleSize = Number.MAX_SAFE_INTEGER;
  if (Object.prototype.hasOwnProperty.call(opts, 'delimiter')) {
    config.delimiter = opts.delimiter;
  }

  const inferred = BIBSS.infer(input, config);
  const diagnostics =
    inferred && Array.isArray(inferred.diagnostics) ? inferred.diagnostics : [];
  const cism = inferred ? inferred.cism : null;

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

function fromSource(input, options) {
  try {
    return runFromSource(input, options);
  } catch (e) {
    const message = e && e.message ? String(e.message) : String(e);
    return refusal(
      'NSC-GEN-E99',
      'unexpected exception: ' + message,
      [],
      null,
      [],
    );
  }
}

function serialize(contract) {
  return canonicalize(contract);
}

export const NSCGen = Object.freeze({
  generate,
  fromSource,
  serialize,
  build: BUILD,
});
