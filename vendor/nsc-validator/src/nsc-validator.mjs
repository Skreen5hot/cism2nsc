// src/nsc-validator.mjs -- public entry point for the NSC Validator.
// Pure assembly over the declared dependencies: read options without invoking
// accessors, admit, gate the levels, call the rule modules, build the report,
// all inside one guard that turns any exception into the NSC-S99 fault report.
//
// Covers: FR-99 and the conformance groups T-1..T-19 (§3.1 §6 §7.1 §9 §13).

import { VALIDATOR, PROFILE, SCHEMA_VERSION, SCHEMA_SHA256 } from './types.mjs';
import { admit } from './admission.mjs';
import { Inadmissible } from './strict-json.mjs';
import { checkStructure } from './schema-check.mjs';
import { buildIndex } from './contract-index.mjs';
import { checkReference } from './rules-reference.mjs';
import { checkValue } from './rules-value.mjs';
import { contractDigest, checkProvenance } from './rules-provenance.mjs';
import { faultReport, buildReport, serializeReport } from './report.mjs';

const BUILD = 'nsc-validator/1.0.0';

// §7.1 T-13 T-19: honour options.maxLevel only when it is an own data property
// whose value is exactly 0, 1 or 2. Inherited values, accessors and anything
// else fall back to the default of 2 without invoking any getter.
function readMaxLevel(options) {
  if (options === null || typeof options !== 'object') return 2;
  let desc;
  try { desc = Object.getOwnPropertyDescriptor(options, 'maxLevel'); }
  catch (_) { return 2; }
  if (!desc) return 2;
  if (typeof desc.get === 'function' || typeof desc.set === 'function') return 2;
  if (!('value' in desc)) return 2;
  const v = desc.value;
  if (v === 0 || v === 1 || v === 2) return v;
  return 2;
}

function admissionDiagnostic(e) {
  const message = (e && typeof e.message === 'string' && e.message)
    ? e.message
    : 'The input is not an admissible JSON object.';
  return { code: 'NSC-S00', class: 'validity', level: 0, path: '', message };
}

// §2 P3 FR-99: validate is total. Any thrown value becomes NSC-S99.
function validate(input, options) {
  let maxLevel = 2;
  let levelReached = 0;
  try {
    maxLevel = readMaxLevel(options);

    // Level 0: admission (§4). Inadmissible -> NSC-S00. Hostile throws bubble.
    let contract;
    try {
      contract = admit(input);
    } catch (e) {
      if (e instanceof Inadmissible) {
        return buildReport({
          build: BUILD,
          maxLevel,
          levelReached: 0,
          contractId: null,
          computedSha256: null,
          diagnostics: [admissionDiagnostic(e)],
        });
      }
      throw e;
    }

    const contractId = (typeof contract.contractId === 'string') ? contract.contractId : null;

    if (maxLevel === 0) {
      return buildReport({
        build: BUILD,
        maxLevel,
        levelReached: 0,
        contractId,
        computedSha256: null,
        diagnostics: [],
      });
    }

    // Level 1: structural check against the bound schema (§3.2 §5.1 FR-11).
    levelReached = 1;
    const structDiags = checkStructure(contract) || [];
    if (structDiags.length > 0) {
      return buildReport({
        build: BUILD,
        maxLevel,
        levelReached: 1,
        contractId,
        computedSha256: null,
        diagnostics: structDiags,
      });
    }

    if (maxLevel === 1) {
      return buildReport({
        build: BUILD,
        maxLevel,
        levelReached: 1,
        contractId,
        computedSha256: null,
        diagnostics: [],
      });
    }

    // Level 2: referential (families R, X, A) plus the contract digest (§6.5).
    levelReached = 2;
    const index = buildIndex(contract);
    const digest = contractDigest(contract);
    const refDiags = checkReference(contract, index) || [];
    const valueDiags = checkValue(contract, index) || [];
    const provDiags = checkProvenance(contract, index, digest) || [];

    return buildReport({
      build: BUILD,
      maxLevel,
      levelReached: 2,
      contractId,
      computedSha256: digest,
      diagnostics: [...refDiags, ...valueDiags, ...provDiags],
    });
  } catch (_e) {
    try {
      return faultReport(maxLevel, levelReached);
    } catch (_e2) {
      // Last-resort synthesised NSC-S99 if even faultReport throws; keeps P3.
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
        levelReached,
        readiness: { profile: PROFILE, status: 'not-assessed' },
        summary: { errors: 0, blockers: 0, advisories: 0 },
        diagnostics: [{
          code: 'NSC-S99',
          class: 'fault',
          level: levelReached,
          path: '',
          message: 'The validator failed. Nothing was established about the contract.',
        }],
      };
    }
  }
}

// §7.1: hash of an admitted contract (§6.5). Admitting first takes a deep copy,
// so a frozen input is untouched (T-11) and the digest matches sha(canon(c\contractSha256)).
function hash(contract) {
  const admitted = admit(contract);
  return contractDigest(admitted);
}

export const NSCValidator = {
  validate,
  hash,
  serializeReport,
  build: BUILD,
  schemaVersion: SCHEMA_VERSION,
  schemaSha256: SCHEMA_SHA256,
};
