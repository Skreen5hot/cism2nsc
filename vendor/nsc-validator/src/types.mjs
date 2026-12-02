// src/types.mjs
// Constants and lookup tables for the NSC Validator.
// Covers §3.3, §5 (class and level of each code), §6.1, §13.2, §13.4.
// No logic beyond lookups.

export const VALIDATOR = 'nsc-val/0.3';
export const PROFILE = 'nsc-exec/1';
export const SCHEMA_VERSION = '1.0-draft.3';
export const SCHEMA_SHA256 = '59ff1b52a884a9f35e9b2e0bd73981f8ee079c5fea2cb05c3a74daad3d25663b';

// §13.2: value-locator languages allowed inside each collection-locator language.
export const COLLECTION_LANGS = Object.freeze({
  __proto__: null,
  'jsonpath': Object.freeze(['jsonpath', 'json-pointer', 'property']),
  'json-pointer': Object.freeze(['jsonpath', 'json-pointer', 'property']),
  'rows': Object.freeze(['column', 'sql-column'])
});

// §13.4: the lenient absence actions.
export const LENIENT_ABSENCE = Object.freeze(['no-observation', 'no-value', 'normalize-to-null']);

// §5 + §6.1: class and level of each diagnostic code.
const CLASS_TABLE = Object.freeze({
  __proto__: null,
  'NSC-S00': 'validity',
  'NSC-S01': 'validity',
  'NSC-S99': 'fault',
  'NSC-R01': 'validity', 'NSC-R02': 'validity', 'NSC-R03': 'validity', 'NSC-R04': 'validity',
  'NSC-R05': 'validity', 'NSC-R06': 'validity', 'NSC-R07': 'validity', 'NSC-R08': 'validity',
  'NSC-R09': 'validity', 'NSC-R11': 'validity', 'NSC-R12': 'validity', 'NSC-R14': 'validity',
  'NSC-R16': 'validity', 'NSC-R17': 'validity', 'NSC-R20': 'validity', 'NSC-R21': 'validity',
  'NSC-X01': 'readiness', 'NSC-X02': 'readiness', 'NSC-X03': 'readiness', 'NSC-X04': 'readiness',
  'NSC-X05': 'readiness', 'NSC-X06': 'readiness', 'NSC-X07': 'readiness',
  'NSC-A01': 'advisory', 'NSC-A02': 'advisory', 'NSC-A03': 'advisory', 'NSC-A04': 'advisory',
  'NSC-A05': 'advisory', 'NSC-A06': 'advisory', 'NSC-A07': 'advisory'
});

const LEVEL_TABLE = Object.freeze({
  __proto__: null,
  'NSC-S00': 0,
  'NSC-S01': 1,
  'NSC-R01': 2, 'NSC-R02': 2, 'NSC-R03': 2, 'NSC-R04': 2, 'NSC-R05': 2, 'NSC-R06': 2,
  'NSC-R07': 2, 'NSC-R08': 2, 'NSC-R09': 2, 'NSC-R11': 2, 'NSC-R12': 2, 'NSC-R14': 2,
  'NSC-R16': 2, 'NSC-R17': 2, 'NSC-R20': 2, 'NSC-R21': 2,
  'NSC-X01': 2, 'NSC-X02': 2, 'NSC-X03': 2, 'NSC-X04': 2, 'NSC-X05': 2, 'NSC-X06': 2, 'NSC-X07': 2,
  'NSC-A01': 2, 'NSC-A02': 2, 'NSC-A03': 2, 'NSC-A04': 2, 'NSC-A05': 2, 'NSC-A06': 2, 'NSC-A07': 2
});

export function CLASS_OF(code) {
  return CLASS_TABLE[code];
}

export function LEVEL_OF(code) {
  return LEVEL_TABLE[code];
}
