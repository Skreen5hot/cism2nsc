import { canonicalize } from './jcs.mjs';
import { resolvePointer } from './pointer.mjs';
import { sha256Hex } from '../vendor/sha256.mjs';

const TEXT_ENCODER = new TextEncoder();

function digestOf(value) {
  return sha256Hex(TEXT_ENCODER.encode(canonicalize(value)));
}

function stripRecordedDigest(contract) {
  const out = {};
  for (const key of Object.keys(contract)) {
    if (key === 'provenance') {
      const prov = contract[key];
      if (prov && typeof prov === 'object' && !Array.isArray(prov)) {
        const provOut = {};
        for (const pk of Object.keys(prov)) {
          if (pk !== 'contractSha256') provOut[pk] = prov[pk];
        }
        out[key] = provOut;
      } else {
        out[key] = prov;
      }
    } else {
      out[key] = contract[key];
    }
  }
  return out;
}

export function contractDigest(contract) {
  return digestOf(stripRecordedDigest(contract));
}

export function checkProvenance(contract, index, digest) {
  const diagnostics = [];
  const provenance = contract && typeof contract === 'object' ? contract.provenance : undefined;

  if (provenance && typeof provenance === 'object' && !Array.isArray(provenance)) {
    if (Object.prototype.hasOwnProperty.call(provenance, 'contractSha256')) {
      const recorded = provenance.contractSha256;
      if (typeof recorded === 'string' && recorded.toLowerCase() !== digest.toLowerCase()) {
        diagnostics.push({
          code: 'NSC-R16',
          class: 'validity',
          level: 2,
          path: '/provenance/contractSha256',
          message: 'The recorded provenance.contractSha256 does not equal the contract digest.',
        });
      }
    } else {
      diagnostics.push({
        code: 'NSC-A01',
        class: 'advisory',
        level: 2,
        path: '/provenance',
        message: 'The contract records no provenance.contractSha256.',
      });
    }

    const decisions = provenance.decisions;
    if (Array.isArray(decisions)) {
      for (let i = 0; i < decisions.length; i++) {
        const decision = decisions[i];
        if (!decision || typeof decision !== 'object') continue;
        const target = decision.target;
        if (typeof target !== 'string') continue;
        if (!resolvePointer(contract, target)) {
          diagnostics.push({
            code: 'NSC-R17',
            class: 'validity',
            level: 2,
            path: '/provenance/decisions/' + i + '/target',
            message: 'The decision target does not resolve inside the contract.',
          });
        }
      }
    }
  } else {
    diagnostics.push({
      code: 'NSC-A01',
      class: 'advisory',
      level: 2,
      path: '/provenance',
      message: 'The contract records no provenance.contractSha256.',
    });
  }

  const artifacts = index && Array.isArray(index.artifacts) ? index.artifacts : [];
  for (let k = 0; k < artifacts.length; k++) {
    const artifact = artifacts[k];
    if (!artifact || typeof artifact !== 'object') continue;
    if (!Object.prototype.hasOwnProperty.call(artifact, 'sha256')) {
      diagnostics.push({
        code: 'NSC-A06',
        class: 'advisory',
        level: 2,
        path: '/source/artifacts/' + k,
        message: 'The source artifact records no sha256.',
      });
    }
  }

  return diagnostics;
}
