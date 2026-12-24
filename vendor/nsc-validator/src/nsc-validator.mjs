import { BUILD, SCHEMA_VERSION, SCHEMA_SHA256 } from './types.mjs';
import { admit, Inadmissible } from './admission.mjs';
import { checkStructure } from './schema-check.mjs';
import { buildIndex } from './contract-index.mjs';
import { checkReference } from './rules-reference.mjs';
import { checkValue } from './rules-value.mjs';
import { contractDigest, checkProvenance } from './rules-provenance.mjs';
import { faultReport, buildReport, serializeReport as _serializeReport } from './report.mjs';

function readOptionValues(options) {
  const out = { maxLevel: 2, targetsHonored: false, rawTargets: null };
  if (options === null || typeof options !== 'object') return out;
  const mlDesc = Object.getOwnPropertyDescriptor(options, 'maxLevel');
  if (mlDesc && 'value' in mlDesc) {
    const v = mlDesc.value;
    if (v === 0 || v === 1 || v === 2) out.maxLevel = v;
  }
  const tDesc = Object.getOwnPropertyDescriptor(options, 'targets');
  if (tDesc && 'value' in tDesc && Array.isArray(tDesc.value)) {
    out.targetsHonored = true;
    out.rawTargets = tDesc.value;
  }
  return out;
}

function admitTargets(rawTargets) {
  const out = [];
  const length = rawTargets.length >>> 0;
  for (let i = 0; i < length; i++) {
    const desc = Object.getOwnPropertyDescriptor(rawTargets, i);
    if (!desc || !('value' in desc)) continue;
    const elem = desc.value;
    let contract;
    try { contract = admit(elem); } catch { continue; }
    if (contract === null || typeof contract !== 'object' || Array.isArray(contract)) continue;
    if (typeof contract.contractId !== 'string') continue;
    let sha256;
    try { sha256 = contractDigest(contract); } catch { continue; }
    out.push({ contractId: contract.contractId, sha256, contract });
  }
  return out;
}

function echoTargets(admitted) {
  return admitted
    .map((t) => ({ contractId: t.contractId, sha256: t.sha256 }))
    .sort((a, b) => {
      if (a.contractId !== b.contractId) return a.contractId < b.contractId ? -1 : 1;
      if (a.sha256 !== b.sha256) return a.sha256 < b.sha256 ? -1 : 1;
      return 0;
    });
}

function makeOptions(maxLevel, targetsHonored, admitted) {
  return targetsHonored
    ? { maxLevel, targets: echoTargets(admitted) }
    : { maxLevel };
}

function detectProfile(contract) {
  return contract.contractVersion === '1.1' && contract.profile === 'nsc-exec/2'
    ? 'nsc-exec/2'
    : 'nsc-exec/1';
}

export const NSCValidator = Object.freeze({
  validate(input, options) {
    let maxLevel = 2;
    let levelReached = 0;
    try {
      const opts = readOptionValues(options);
      maxLevel = opts.maxLevel;
      const { targetsHonored, rawTargets } = opts;

      let contract = null;
      let inadmissibleMsg = null;
      try {
        contract = admit(input);
      } catch (e) {
        if (e instanceof Inadmissible) {
          inadmissibleMsg = (e && typeof e.message === 'string' && e.message.length > 0)
            ? e.message
            : 'input is not admissible as a JSON object';
        } else {
          throw e;
        }
      }

      const admittedTargets = targetsHonored ? admitTargets(rawTargets) : [];
      const effOpts = makeOptions(maxLevel, targetsHonored, admittedTargets);

      if (inadmissibleMsg !== null) {
        return buildReport({
          options: effOpts,
          contractId: null,
          computedSha256: null,
          levelReached: 0,
          profile: 'nsc-exec/1',
          diagnostics: [{
            code: 'NSC-S00',
            class: 'validity',
            level: 0,
            path: '',
            message: inadmissibleMsg
          }]
        });
      }

      const contractId = typeof contract.contractId === 'string' ? contract.contractId : null;

      if (maxLevel === 0) {
        return buildReport({
          options: effOpts,
          contractId,
          computedSha256: null,
          levelReached: 0,
          profile: 'nsc-exec/1',
          diagnostics: []
        });
      }

      levelReached = 1;
      const structureDiags = checkStructure(contract);
      if (structureDiags.length > 0) {
        return buildReport({
          options: effOpts,
          contractId,
          computedSha256: null,
          levelReached: 1,
          profile: 'nsc-exec/1',
          diagnostics: structureDiags
        });
      }

      if (maxLevel === 1) {
        return buildReport({
          options: effOpts,
          contractId,
          computedSha256: null,
          levelReached: 1,
          profile: detectProfile(contract),
          diagnostics: []
        });
      }

      levelReached = 2;
      const index = buildIndex(contract, admittedTargets);
      const refDiags = checkReference(contract, index);
      const valDiags = checkValue(contract, index);
      const digest = contractDigest(contract);
      const provDiags = checkProvenance(contract, index, digest);
      const diagnostics = [...refDiags, ...valDiags, ...provDiags];

      return buildReport({
        options: effOpts,
        contractId,
        computedSha256: digest,
        levelReached: 2,
        profile: index.profile,
        diagnostics
      });
    } catch (e) {
      return faultReport(maxLevel, levelReached);
    }
  },
  hash(contract) { return contractDigest(contract); },
  serializeReport(report) { return _serializeReport(report); },
  build: BUILD,
  schemaVersion: SCHEMA_VERSION,
  schemaSha256: SCHEMA_SHA256
});
