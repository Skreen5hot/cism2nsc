import { CLASS_OF, LEVEL_OF, VALIDATOR, PROFILE, SCHEMA_VERSION, SCHEMA_SHA256 } from './types.mjs';
import { canonicalize } from './jcs.mjs';

const BUILD = 'nsc-validator/1.0.0';

function faultDiagnostic(level) {
  return {
    code: 'NSC-S99',
    class: 'fault',
    level,
    path: '',
    message: 'The validator failed. Nothing was established about the contract.'
  };
}

function orderDiagnostics(a, b) {
  if (a.path < b.path) return -1;
  if (a.path > b.path) return 1;
  if (a.code < b.code) return -1;
  if (a.code > b.code) return 1;
  return 0;
}

export function faultReport(maxLevel, level) {
  return {
    validator: VALIDATOR,
    build: BUILD,
    schemaVersion: SCHEMA_VERSION,
    schemaSha256: SCHEMA_SHA256,
    options: { maxLevel },
    contractId: null,
    computedSha256: null,
    assessment: 'failed',
    valid: false,
    levelReached: level,
    readiness: { profile: PROFILE, status: 'not-assessed' },
    summary: { errors: 0, blockers: 0, advisories: 0 },
    diagnostics: [faultDiagnostic(level)]
  };
}

export function buildReport(parts) {
  const maxLevel = parts.maxLevel;
  const levelReached = parts.levelReached;
  const contractId = parts.contractId == null ? null : parts.contractId;
  const computedSha256 = parts.computedSha256 == null ? null : parts.computedSha256;
  const input = Array.isArray(parts.diagnostics) ? parts.diagnostics : [];

  const normalized = input.map((d) => {
    const code = d.code;
    const klass = d.class != null ? d.class : CLASS_OF(code);
    const lvl = typeof d.level === 'number' ? d.level : LEVEL_OF(code);
    return { code, class: klass, level: lvl, path: d.path, message: d.message };
  });

  const diagnostics = normalized.slice().sort(orderDiagnostics);

  let errors = 0;
  let blockers = 0;
  let advisories = 0;
  for (const d of diagnostics) {
    if (d.class === 'validity') errors++;
    else if (d.class === 'readiness') blockers++;
    else if (d.class === 'advisory') advisories++;
  }

  const valid = errors === 0 && levelReached === maxLevel;

  let status = 'not-assessed';
  if (valid && levelReached === 2) {
    status = blockers > 0 ? 'blocked' : 'ready';
  }

  return {
    validator: VALIDATOR,
    build: BUILD,
    schemaVersion: SCHEMA_VERSION,
    schemaSha256: SCHEMA_SHA256,
    options: { maxLevel },
    contractId,
    computedSha256,
    assessment: 'completed',
    valid,
    levelReached,
    readiness: { profile: PROFILE, status },
    summary: { errors, blockers, advisories },
    diagnostics
  };
}

export function serializeReport(report) {
  return canonicalize(report);
}
