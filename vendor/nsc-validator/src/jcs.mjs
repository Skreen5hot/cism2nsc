// src/jcs.mjs -- §6.5 RFC 8785 (JCS) canonical JSON.
// Pure, deterministic, read-only. Browser + Node, no platform API.

export function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    let out = '[';
    for (let i = 0; i < value.length; i++) {
      if (i > 0) out += ',';
      out += canonicalize(value[i]);
    }
    return out + ']';
  }
  const keys = Object.keys(value).sort();
  let out = '{';
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (i > 0) out += ',';
    out += JSON.stringify(k) + ':' + canonicalize(value[k]);
  }
  return out + '}';
}
