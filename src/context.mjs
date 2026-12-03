// src/context.mjs -- module context (FR-2, FR-3, FR-4, FR-34 admission, §4 defaults).
import { isWellFormed } from './ids.mjs';

const HEX64 = /^[0-9a-f]{64}$/;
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
