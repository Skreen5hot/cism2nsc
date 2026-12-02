// src/pointer.mjs -- RFC 6901 JSON Pointer: grammar, segment escaping, strict resolution.
// Covers §13.1 (FR-117): own properties only; array indices without leading zeros; `-` never resolves.

export function isPointer(s) {
  if (typeof s !== 'string') return false;
  if (s === '') return true;
  if (s.charCodeAt(0) !== 0x2F) return false;
  for (let i = 1; i < s.length; i++) {
    if (s.charCodeAt(i) === 0x7E) {
      const next = s.charCodeAt(i + 1);
      if (next !== 0x30 && next !== 0x31) return false;
      i++;
    }
  }
  return true;
}

export function escapeSegment(s) {
  return String(s).replace(/~/g, '~0').replace(/\//g, '~1');
}

function unescapeToken(token) {
  let out = '';
  for (let i = 0; i < token.length; i++) {
    const ch = token.charCodeAt(i);
    if (ch === 0x7E) {
      const next = token.charCodeAt(i + 1);
      if (next === 0x30) { out += '~'; i++; }
      else if (next === 0x31) { out += '/'; i++; }
      else return null;
    } else {
      out += token[i];
    }
  }
  return out;
}

function isArrayIndex(token) {
  if (token.length === 0) return false;
  if (token === '0') return true;
  if (token.charCodeAt(0) === 0x30) return false;
  for (let i = 0; i < token.length; i++) {
    const c = token.charCodeAt(i);
    if (c < 0x30 || c > 0x39) return false;
  }
  return true;
}

export function resolvePointer(doc, pointer) {
  if (!isPointer(pointer)) return false;
  if (pointer === '') return true;
  const tokens = pointer.slice(1).split('/');
  let cur = doc;
  for (const raw of tokens) {
    const token = unescapeToken(raw);
    if (token === null) return false;
    if (Array.isArray(cur)) {
      if (!isArrayIndex(token)) return false;
      const idx = Number(token);
      if (idx >= cur.length) return false;
      if (!Object.prototype.hasOwnProperty.call(cur, token)) return false;
      cur = cur[idx];
    } else if (cur !== null && typeof cur === 'object') {
      if (!Object.prototype.hasOwnProperty.call(cur, token)) return false;
      cur = cur[token];
    } else {
      return false;
    }
  }
  return true;
}
