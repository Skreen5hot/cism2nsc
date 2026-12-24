import { canonicalize } from './jcs.mjs';
import { VALIDATOR, BUILD, SCHEMA_VERSION, SCHEMA_SHA256 } from './types.mjs';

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
    readiness: { profile: 'nsc-exec/1', status: 'not-assessed' },
    summary: { errors: 0, blockers: 0, advisories: 0 },
    diagnostics: [{
      code: 'NSC-S99',
      class: 'fault',
      level: level,
      path: '',
      message: 'The validator failed. Nothing was established about the contract.'
    }]
  };
}

export function buildReport(parts) {
  const { options, contractId, computedSha256, levelReached, profile, diagnostics } = parts;

  const indexed = diagnostics.map((d, i) => ({ d, i }));
  indexed.sort((a, b) => {
    if (a.d.path < b.d.path) return -1;
    if (a.d.path > b.d.path) return 1;
    if (a.d.code < b.d.code) return -1;
    if (a.d.code > b.d.code) return 1;
    return a.i - b.i;
  });
  const sorted = indexed.map((x) => x.d);

  let errors = 0, blockers = 0, advisories = 0;
  for (const d of sorted) {
    if (d.class === 'validity') errors++;
    else if (d.class === 'readiness') blockers++;
    else if (d.class === 'advisory') advisories++;
  }

  const valid = errors === 0 && levelReached === options.maxLevel;

  let status;
  if (!valid || levelReached !== 2) status = 'not-assessed';
  else if (blockers > 0) status = 'blocked';
  else status = 'ready';

  const outOptions = { maxLevel: options.maxLevel };
  const tDesc = Object.getOwnPropertyDescriptor(options, 'targets');
  if (tDesc && 'value' in tDesc && Array.isArray(tDesc.value)) {
    const targets = tDesc.value.map((t) => ({ contractId: t.contractId, sha256: t.sha256 }));
    targets.sort((a, b) => {
      if (a.contractId < b.contractId) return -1;
      if (a.contractId > b.contractId) return 1;
      if (a.sha256 < b.sha256) return -1;
      if (a.sha256 > b.sha256) return 1;
      return 0;
    });
    outOptions.targets = targets;
  }

  return {
    validator: VALIDATOR,
    build: BUILD,
    schemaVersion: SCHEMA_VERSION,
    schemaSha256: SCHEMA_SHA256,
    options: outOptions,
    contractId,
    computedSha256,
    assessment: 'completed',
    valid,
    levelReached,
    readiness: { profile, status },
    summary: { errors, blockers, advisories },
    diagnostics: sorted
  };
}

export function serializeReport(report) {
  return canonicalize(report);
}
