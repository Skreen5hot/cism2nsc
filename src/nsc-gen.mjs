import { writeNodeId } from './ids.mjs';
import { resolveContext, checkCism, sourceFormat } from './context.mjs';
import { selectRecordSet } from './record-set.mjs';
import { mapAttributes } from './mapping.mjs';
import { applyIdentity } from './identity.mjs';
import { assembleContract } from './assemble.mjs';
import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';
import { canonicalize } from '../vendor/nsc-validator/src/jcs.mjs';
import { sha256Hex } from '../vendor/nsc-validator/vendor/sha256.mjs';
import { BIBSS } from '../vendor/bibss/src/bibss.mjs';

const BUILD = 'nsc-gen/1.0.0';

function toMessage(value) {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '';
  try {
    return String(value);
  } catch {
    return '';
  }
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

  const csv = format === 'csv' ? cism.csv : null;
  const mapped = mapAttributes(rs.node, format, rs.sampleSize, csv);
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

  return success(contract, report, notices);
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
