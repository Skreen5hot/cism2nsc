// src/types.mjs -- NSC Validator module `types`.
// Constants and lookup tables only: validator/profile/schema identifiers,
// class and level of each diagnostic code, allowed value-locator languages
// per collection-locator language, and the lenient absence actions.
// Covers §3.3, §3.4, §5, §6.1, §13.2, §13.4. No logic beyond lookups.

// §3.3, §6.1 -- version identifiers in a report.
export const VALIDATOR = 'nsc-val/0.4';
export const BUILD = 'nsc-validator/1.2.0';

// §3.4 -- the two execution profiles.
// PROFILE is the default profile identifier (the string 'nsc-exec/1'),
// used by a report whose readiness is assessed against nsc-exec/1.
// PROFILES names both execution profile identifiers for modules that
// need to compare or switch on them.
export const PROFILE = 'nsc-exec/1';
export const PROFILES = Object.freeze({ V1: 'nsc-exec/1', V2: 'nsc-exec/2' });

// §3.2 -- schema identifiers for this build.
export const SCHEMA_VERSION = '1.0-draft.4';
export const SCHEMA_SHA256 = '26b2f52d2748312e4ff7b7d2199ba46125bec3346373721f2b1cf4cd8dac0f04';

// §5 -- the closed catalogue of 46 codes. The family fixes the class.
// S: validity (S00, S01) and fault (S99); R: validity; X: readiness; A: advisory.
const R_CODES = ['01','02','03','04','05','06','07','08','09','11','12','14','16','17','20','21','22','23','24','25','26','27','28','29','30','31'];
const X_CODES = ['01','02','03','04','05','06','07','08','09'];
const A_CODES = ['01','02','03','04','05','06','07','08'];

const CLASS_TABLE = Object.create(null);
const LEVEL_TABLE = Object.create(null);

CLASS_TABLE['NSC-S00'] = 'validity';
CLASS_TABLE['NSC-S01'] = 'validity';
CLASS_TABLE['NSC-S99'] = 'fault';
LEVEL_TABLE['NSC-S00'] = 0;
LEVEL_TABLE['NSC-S01'] = 1;
// NSC-S99 carries the levelReached of the report (§5.1); it has no fixed level.

for (const n of R_CODES) { CLASS_TABLE['NSC-R' + n] = 'validity'; LEVEL_TABLE['NSC-R' + n] = 2; }
for (const n of X_CODES) { CLASS_TABLE['NSC-X' + n] = 'readiness'; LEVEL_TABLE['NSC-X' + n] = 2; }
for (const n of A_CODES) { CLASS_TABLE['NSC-A' + n] = 'advisory'; LEVEL_TABLE['NSC-A' + n] = 2; }

Object.freeze(CLASS_TABLE);
Object.freeze(LEVEL_TABLE);

export function CLASS_OF(code) {
  return CLASS_TABLE[code];
}

export function LEVEL_OF(code) {
  return LEVEL_TABLE[code];
}

// §13.2 -- value-locator languages allowed inside each collection-locator
// language. A JSON collection accepts jsonpath, json-pointer and property;
// a rows collection accepts column and sql-column.
export const COLLECTION_LANGS = Object.freeze({
  jsonpath: Object.freeze(['jsonpath', 'json-pointer', 'property']),
  'json-pointer': Object.freeze(['jsonpath', 'json-pointer', 'property']),
  rows: Object.freeze(['column', 'sql-column'])
});

// §13.4 -- the lenient absence actions. `error` rejects the match; these
// three let the match proceed with no value, no observation, or a null.
export const LENIENT_ABSENCE = Object.freeze(['no-observation', 'no-value', 'normalize-to-null']);
