// src/schema-check.mjs -- Level 1: bind to the vendored precompiled schema function
// and turn each of its errors into one NSC-S01 diagnostic. No schema engine here.
// Covers: FR-11 (NSC-S01), §3.2 (schema bound to the build), §5.1 (S diagnostic shape),
// §5.5 (schema's own checks run at Level 1, not re-implemented).
import validate from '../vendor/nsc-schema-validate.mjs';
import { CLASS_OF, LEVEL_OF } from './types.mjs';

export function checkStructure(contract) {
  const ok = validate(contract);
  if (ok) return [];
  const errors = Array.isArray(validate.errors) ? validate.errors : [];
  const out = [];
  for (const e of errors) {
    const path = typeof (e && e.instancePath) === 'string' ? e.instancePath : '';
    const message = (e && typeof e.message === 'string' && e.message.length > 0)
      ? e.message
      : 'schema violation';
    out.push({
      code: 'NSC-S01',
      class: CLASS_OF('NSC-S01'),
      level: LEVEL_OF('NSC-S01'),
      path,
      message
    });
  }
  return out;
}
