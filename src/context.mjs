// src/context.mjs -- module context (FR-2, FR-3, FR-4, FR-90, FR-100, FR-34 admission, §4 defaults).
import { isWellFormed } from './ids.mjs';
import { admit } from '../vendor/nsc-validator/src/admission.mjs';

const HEX64 = /^[0-9a-f]{64}$/;
const PIN_SHA256 = /^[A-Fa-f0-9]{64}$/;
const STABLE_ID = /^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$/;
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/;

const REQUIRED = ['name', 'sha256', 'generatedAt'];
const OPTIONAL = ['system', 'contractId', 'entityName', 'recordSet', 'key', 'decidedBy'];

function isPlainObject(x) {
  if (x === null || typeof x !== 'object') return false;
  if (Array.isArray(x)) return false;
  const proto = Object.getPrototypeOf(x);
  return proto === Object.prototype || proto === null;
}

function readOwn(obj, key) {
  const desc = Object.getOwnPropertyDescriptor(obj, key);
  if (!desc) return { has: false };
  if (!('value' in desc)) return { has: true, accessor: true };
  return { has: true, value: desc.value };
}

function isNonEmptyString(x) {
  return typeof x === 'string' && x.length > 0 && isWellFormed(x);
}

function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y, m) {
  if (m === 2) return isLeapYear(y) ? 29 : 28;
  if (m === 4 || m === 6 || m === 9 || m === 11) return 30;
  return 31;
}

function isValidDateTime(s) {
  if (typeof s !== 'string') return false;
  const m = DATE_TIME.exec(s);
  if (!m) return false;
  const year = +m[1], month = +m[2], day = +m[3];
  const hour = +m[4], minute = +m[5], second = +m[6];
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour > 23) return false;
  if (minute > 59) return false;
  if (second > 60) return false;
  if (m[8] !== 'Z') {
    const offHour = +m[10], offMinute = +m[11];
    if (offHour > 23) return false;
    if (offMinute > 59) return false;
  }
  return true;
}

function e02(message) {
  return { error: { code: 'NSC-GEN-E02', message } };
}

function e01(message) {
  return { code: 'NSC-GEN-E01', message };
}

const ENTITY_ID = /^[A-Za-z][A-Za-z0-9_-]*$/;
const DECLARATION_MEMBERS = new Set(['id', 'key', 'paths', 'name']);

// FR-90. Returns a fresh array of fresh declarations, or an error message.
function readEntities(value) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return { message: 'context.entities must be an array' };
  const out = [];
  const ids = new Set();
  const length = value.length;
  for (let i = 0; i < length; i++) {
    const slot = readOwn(value, String(i));
    if (!slot.has || slot.accessor) return { message: 'context.entities must hold a declaration at every position' };
    const d = slot.value;
    if (!isPlainObject(d)) return { message: 'each entity declaration must be a plain object' };
    for (const k of Reflect.ownKeys(d)) {
      if (typeof k !== 'string' || !DECLARATION_MEMBERS.has(k)) return { message: 'an entity declaration has a member other than id, key, paths and name' };
    }
    const decl = {};
    for (const k of DECLARATION_MEMBERS) {
      const r = readOwn(d, k);
      if (r.accessor) return { message: 'entity declaration members must be data properties' };
      if (r.has) decl[k] = r.value;
    }
    if (typeof decl.id !== 'string' || !ENTITY_ID.test(decl.id)) return { message: 'an entity declaration id must match ^[A-Za-z][A-Za-z0-9_-]*$' };
    if (ids.has(decl.id)) return { message: 'two entity declarations have the same id' };
    ids.add(decl.id);
    // The key may hold any characters: FR-93 decides whether it is usable (E11).
    if (typeof decl.key !== 'string' || decl.key.length === 0) return { message: 'an entity declaration key must be a non-empty string' };
    if ('name' in decl && !isNonEmptyString(decl.name)) return { message: 'an entity declaration name must be a non-empty well-formed string' };
    const paths = decl.paths;
    if (!Array.isArray(paths) || Object.getPrototypeOf(paths) !== Array.prototype || paths.length === 0) return { message: 'an entity declaration needs a non-empty array of paths' };
    const list = [];
    for (let j = 0; j < paths.length; j++) {
      const r = readOwn(paths, String(j));
      if (!r.has || r.accessor || !isNonEmptyString(r.value)) return { message: 'each path must be a non-empty well-formed string' };
      if (list.includes(r.value)) return { message: 'a declaration lists the same path twice' };
      list.push(r.value);
    }
    const fresh = { id: decl.id, key: decl.key, paths: list };
    if ('name' in decl) fresh.name = decl.name;
    out.push(fresh);
  }
  return { entities: out };
}

// An array with the ordinary prototype, read position by position as own data properties.
// Returns a fresh array of its elements, or null for anything else (a hole or an accessor included).
function readList(value) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return null;
  const out = [];
  const length = value.length;
  for (let i = 0; i < length; i++) {
    const slot = readOwn(value, String(i));
    if (!slot.has || slot.accessor) return null;
    out.push(slot.value);
  }
  return out;
}

// The members of a plain object: each among `required` and `optional`, every `required` one present,
// each an own data property. Returns a fresh record of them, or null for anything else.
function readMembers(obj, required, optional) {
  if (!isPlainObject(obj)) return null;
  const allowed = required.concat(optional);
  for (const k of Reflect.ownKeys(obj)) {
    if (typeof k !== 'string' || !allowed.includes(k)) return null;
  }
  const fields = {};
  for (const k of allowed) {
    const r = readOwn(obj, k);
    if (r.accessor) return null;
    if (r.has) fields[k] = r.value;
  }
  for (const k of required) {
    if (!Object.hasOwn(fields, k)) return null;
  }
  return fields;
}

const REFERENCE_REQUIRED = ['attribute', 'target'];
const REFERENCE_OPTIONAL = ['match', 'name'];
const PIN_MEMBERS = ['contractId', 'sha256', 'entity'];
const MATCH_MEMBERS = ['attribute', 'targetComponent'];

// FR-100: the shape of the declarations only. The pin, the attribute and the target's identity
// are the references step's (FR-101 to FR-103), so a well-shaped declaration naming nothing passes here.
// Returns a fresh array of fresh declarations, in the order given, or an error message.
function readReferences(value) {
  const list = readList(value);
  if (!list) return { message: 'context.references must be an array' };
  const out = [];
  const seen = new Set();
  for (const d of list) {
    const f = readMembers(d, REFERENCE_REQUIRED, REFERENCE_OPTIONAL);
    if (!f) return { message: 'each reference declaration must be a plain object with attribute and target, optionally match and name, and no other member' };
    if (!isNonEmptyString(f.attribute)) return { message: 'a reference declaration attribute must be a non-empty well-formed string' };
    if (seen.has(f.attribute)) return { message: 'two reference declarations have the same attribute' };
    seen.add(f.attribute);
    const t = readMembers(f.target, PIN_MEMBERS, []);
    if (!t) return { message: 'a reference declaration target must be a plain object with exactly contractId, sha256 and entity' };
    if (!isNonEmptyString(t.contractId)) return { message: 'a reference declaration target.contractId must be a non-empty well-formed string' };
    if (!isNonEmptyString(t.entity)) return { message: 'a reference declaration target.entity must be a non-empty well-formed string' };
    if (typeof t.sha256 !== 'string' || !PIN_SHA256.test(t.sha256)) return { message: 'a reference declaration target.sha256 must be 64 hex characters' };
    const fresh = { attribute: f.attribute, target: { contractId: t.contractId, sha256: t.sha256, entity: t.entity } };
    const hasMatch = Object.hasOwn(f, 'match');
    if (hasMatch) {
      const entries = readList(f.match);
      if (!entries || entries.length === 0) return { message: 'a reference declaration match must be a non-empty array' };
      const match = [];
      for (const e of entries) {
        const m = readMembers(e, MATCH_MEMBERS, []);
        if (!m) return { message: 'each match entry must be a plain object with exactly attribute and targetComponent' };
        if (!isNonEmptyString(m.attribute) || !isNonEmptyString(m.targetComponent)) return { message: 'a match entry attribute and targetComponent must be non-empty well-formed strings' };
        match.push({ attribute: m.attribute, targetComponent: m.targetComponent });
      }
      fresh.match = match;
    }
    if (Object.hasOwn(f, 'name')) {
      if (!hasMatch) return { message: 'a reference declaration name is allowed only with match' };
      if (!isNonEmptyString(f.name)) return { message: 'a reference declaration name must be a non-empty well-formed string' };
      fresh.name = f.name;
    }
    out.push(fresh);
  }
  return { references: out };
}

// Whether the vendored validator admits a value (NSC-VAL v0.4 §4.2). admit throws Inadmissible otherwise.
function admits(value) {
  try {
    admit(value);
    return true;
  } catch {
    return false;
  }
}

// FR-100: each target is a plain object with a string contractId that the vendored admit accepts.
// Returns a fresh array holding the targets as given, in the order given, or an error message.
function readTargets(value) {
  const list = readList(value);
  if (!list) return { message: 'context.targets must be an array' };
  for (const t of list) {
    if (!isPlainObject(t)) return { message: 'each target must be a plain object' };
    const id = readOwn(t, 'contractId');
    if (!id.has || id.accessor || typeof id.value !== 'string') return { message: 'each target must have a string contractId' };
    if (!admits(t)) return { message: 'each target must be a value the NSC validator admits (NSC-VAL v0.4 §4.2)' };
  }
  return { targets: list };
}

export function resolveContext(context) {
  try {
    if (!isPlainObject(context)) return e02('context must be a plain object');

    const values = {};
    for (const key of REQUIRED.concat(OPTIONAL)) {
      const r = readOwn(context, key);
      if (r.accessor) return e02('context.' + key + ' must be a data property');
      if (r.has) values[key] = r.value;
    }

    if (!isNonEmptyString(values.name)) return e02('context.name must be a non-empty well-formed string');
    if (typeof values.sha256 !== 'string' || !HEX64.test(values.sha256)) return e02('context.sha256 must be 64 lower-case hex characters');
    if (!isValidDateTime(values.generatedAt)) return e02('context.generatedAt must be an RFC 3339 date-time in range');

    for (const key of OPTIONAL) {
      if (key in values && !isNonEmptyString(values[key])) {
        return e02('context.' + key + ' must be a non-empty well-formed string when present');
      }
    }

    if ('contractId' in values && !STABLE_ID.test(values.contractId)) {
      return e02('context.contractId must match the stableId pattern');
    }

    let entities = [];
    const ent = readOwn(context, 'entities');
    if (ent.accessor) return e02('context.entities must be a data property');
    if (ent.has) {
      const r = readEntities(ent.value);
      if (r.message) return e02(r.message);
      entities = r.entities;
    }

    let references = [];
    const refs = readOwn(context, 'references');
    if (refs.accessor) return e02('context.references must be a data property');
    if (refs.has) {
      const r = readReferences(refs.value);
      if (r.message) return e02(r.message);
      references = r.references;
    }

    let targets = [];
    const tgts = readOwn(context, 'targets');
    if (tgts.accessor) return e02('context.targets must be a data property');
    if (tgts.has) {
      const r = readTargets(tgts.value);
      if (r.message) return e02(r.message);
      targets = r.targets;
    }

    return {
      ctx: {
        name: values.name,
        sha256: values.sha256,
        generatedAt: values.generatedAt,
        system: 'system' in values ? values.system : 'unknown',
        contractId: 'contractId' in values ? values.contractId : 'nsc:gen:' + values.sha256.slice(0, 16),
        entityName: 'entityName' in values ? values.entityName : null,
        recordSet: 'recordSet' in values ? values.recordSet : null,
        key: 'key' in values ? values.key : null,
        decidedBy: 'decidedBy' in values ? values.decidedBy : 'caller',
        entities,
        references,
        targets,
      },
    };
  } catch {
    return e02('context could not be read');
  }
}

export function checkCism(cism) {
  try {
    if (cism === null || typeof cism !== 'object' || Array.isArray(cism)) return e01('CISM must be an object');
    const version = readOwn(cism, 'version');
    if (!version.has || version.accessor || version.value !== '1.7') return e01('CISM version must be "1.7"');
    for (const field of ['root', 'inputSource', 'sampling']) {
      const r = readOwn(cism, field);
      if (!r.has || r.accessor || r.value === null || r.value === undefined) {
        return e01('CISM has no ' + field);
      }
    }
    const inputSource = readOwn(cism, 'inputSource').value;
    if (inputSource === 'csv') {
      const csv = readOwn(cism, 'csv');
      if (!csv.has || csv.accessor || csv.value === null || typeof csv.value !== 'object' || Array.isArray(csv.value)) {
        return e01('CSV CISM requires a csv member');
      }
      for (const field of ['delimiter', 'quoteChar']) {
        const v = readOwn(csv.value, field);
        if (!v.has || v.accessor || typeof v.value !== 'string' || v.value.length === 0) {
          return e01('csv.' + field + ' must be a non-empty string');
        }
      }
    }
    return null;
  } catch {
    return e01('CISM could not be read');
  }
}

export function sourceFormat(cism) {
  try {
    if (cism !== null && typeof cism === 'object' && !Array.isArray(cism)) {
      const r = readOwn(cism, 'inputSource');
      if (r.has && !r.accessor && r.value === 'csv') return 'csv';
    }
  } catch { /* fall through */ }
  return 'json';
}
