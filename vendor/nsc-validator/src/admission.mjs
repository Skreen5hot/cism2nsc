import { parseStrict, Inadmissible } from './strict-json.mjs';
export { Inadmissible };

const MAX_SAFE_INT = 9007199254740991;
const MAX_DEPTH = 128;

function hasUnpairedSurrogate(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const n = s.charCodeAt(i + 1);
      if (!(n >= 0xdc00 && n <= 0xdfff)) return true;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function decodeBytes(bytes) {
  let b = bytes;
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
    b = b.subarray(3);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    throw new Inadmissible('malformed UTF-8');
  }
}

function admitText(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Inadmissible('more than one leading byte-order mark');
  }
  try {
    return parseStrict(text);
  } catch (e) {
    if (e instanceof Inadmissible) throw e;
    throw new Inadmissible(e && e.message ? e.message : 'parse failed');
  }
}

function copyValue(v, depth) {
  if (depth > MAX_DEPTH) throw new Inadmissible('nesting exceeds 128 levels');
  if (v === null) return null;
  const t = typeof v;
  if (t === 'boolean') return v;
  if (t === 'string') {
    if (hasUnpairedSurrogate(v)) throw new Inadmissible('unpaired surrogate in string');
    return v;
  }
  if (t === 'number') {
    if (!Number.isFinite(v)) throw new Inadmissible('non-finite number');
    if (Number.isInteger(v) && (v > MAX_SAFE_INT || v < -MAX_SAFE_INT)) {
      throw new Inadmissible('integer outside safe range');
    }
    return v;
  }
  if (t !== 'object') throw new Inadmissible(t + ' is not admissible');
  if (Array.isArray(v)) {
    if (Object.getPrototypeOf(v) !== Array.prototype) {
      throw new Inadmissible('array is not plain');
    }
    return copyArray(v, depth);
  }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) {
    throw new Inadmissible('object is not plain');
  }
  return copyObject(v, depth);
}

function copyArray(arr, depth) {
  const len = arr.length;
  const keys = Reflect.ownKeys(arr);
  for (const k of keys) {
    if (typeof k === 'symbol') throw new Inadmissible('symbol key in array');
  }
  if (keys.length !== len + 1) throw new Inadmissible('array has unexpected own keys');
  for (const k of keys) {
    if (k === 'length') continue;
    const n = Number(k);
    if (!(Number.isInteger(n) && n >= 0 && n < len && String(n) === k)) {
      throw new Inadmissible('array has non-index key');
    }
  }
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    const desc = Object.getOwnPropertyDescriptor(arr, i);
    if (!desc) throw new Inadmissible('sparse array element');
    if (!desc.enumerable) throw new Inadmissible('non-enumerable array element');
    if (!('value' in desc)) throw new Inadmissible('accessor array element');
    out[i] = copyValue(desc.value, depth + 1);
  }
  return out;
}

function copyObject(obj, depth) {
  const keys = Reflect.ownKeys(obj);
  for (const k of keys) {
    if (typeof k === 'symbol') throw new Inadmissible('symbol key');
    if (hasUnpairedSurrogate(k)) throw new Inadmissible('unpaired surrogate in member name');
  }
  const out = {};
  for (const k of keys) {
    const desc = Object.getOwnPropertyDescriptor(obj, k);
    if (!desc.enumerable) throw new Inadmissible('non-enumerable member');
    if (!('value' in desc)) throw new Inadmissible('accessor member');
    const copied = copyValue(desc.value, depth + 1);
    Object.defineProperty(out, k, { value: copied, enumerable: true, writable: true, configurable: true });
  }
  return out;
}

export function admit(input) {
  let value;
  if (typeof input === 'string') {
    value = admitText(input);
  } else if (input instanceof ArrayBuffer) {
    value = admitText(decodeBytes(new Uint8Array(input)));
  } else if (ArrayBuffer.isView(input)) {
    const bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    value = admitText(decodeBytes(bytes));
  } else {
    value = copyValue(input, 0);
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Inadmissible('top-level value must be a JSON object');
  }
  return value;
}
