// src/ids.mjs -- pure string helpers for FR-15, FR-22, FR-57.

export function encodeId(nodeId) {
  const enc = new TextEncoder();
  let out = '';
  for (let i = 0; i < nodeId.length; i++) {
    const c = nodeId[i];
    if (c === '%') { out += '%25'; continue; }
    if (/\s/.test(c)) {
      for (const b of enc.encode(c)) {
        out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
      }
      continue;
    }
    out += c;
  }
  return out;
}

export function isWellFormed(s) {
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF) {
      if (i + 1 >= s.length) return false;
      const next = s.charCodeAt(i + 1);
      if (next < 0xDC00 || next > 0xDFFF) return false;
      i++;
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      return false;
    }
  }
  return true;
}

function isProfileFirst(cp) {
  return cp === 0x5F
    || (cp >= 0x41 && cp <= 0x5A)
    || (cp >= 0x61 && cp <= 0x7A)
    || cp >= 0x80;
}

function isProfileRest(cp) {
  return cp === 0x5F
    || (cp >= 0x30 && cp <= 0x39)
    || (cp >= 0x41 && cp <= 0x5A)
    || (cp >= 0x61 && cp <= 0x7A)
    || cp >= 0x80;
}

export function isProfileName(name) {
  if (typeof name !== 'string' || name.length === 0) return false;
  const first = name.codePointAt(0);
  if (!isProfileFirst(first)) return false;
  let i = first > 0xFFFF ? 2 : 1;
  while (i < name.length) {
    const cp = name.codePointAt(i);
    if (!isProfileRest(cp)) return false;
    i += cp > 0xFFFF ? 2 : 1;
  }
  return true;
}

export function propertyStep(name) {
  if (typeof name !== 'string') return null;
  if (!isWellFormed(name)) return null;
  for (let i = 0; i < name.length; i++) {
    if (name.charCodeAt(i) < 0x20) return null;
  }
  if (isProfileName(name)) return '.' + name;
  return "['" + name.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "']";
}

export function writeNodeId(nodeId) {
  let out = '';
  for (let i = 0; i < nodeId.length; i++) {
    const c = nodeId[i];
    if (c === '%') { out += '%25'; continue; }
    const code = nodeId.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF) {
      if (i + 1 < nodeId.length) {
        const next = nodeId.charCodeAt(i + 1);
        if (next >= 0xDC00 && next <= 0xDFFF) {
          out += c + nodeId[i + 1];
          i++;
          continue;
        }
      }
      out += '%u' + code.toString(16).toUpperCase().padStart(4, '0');
      continue;
    }
    if (code >= 0xDC00 && code <= 0xDFFF) {
      out += '%u' + code.toString(16).toUpperCase().padStart(4, '0');
      continue;
    }
    out += c;
  }
  return out;
}
