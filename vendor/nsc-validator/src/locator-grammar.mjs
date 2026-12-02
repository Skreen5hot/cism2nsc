// src/locator-grammar.mjs
// §13.1 locator grammar predicates for the NSC Validator.
// Exports two pure string predicates:
//   isJsonPathProfile(s) -- NSC JSONPath profile (strict subset of RFC 9535)
//   isOrderedRowRange(s) -- closed rows range `start:end` where start <= end (FR-108)
// No dependencies; runs unchanged in a browser and in Node.

export function isJsonPathProfile(s) {
  if (typeof s !== 'string') return false;
  if (s.length < 1) return false;
  if (s.charCodeAt(0) !== 0x24) return false; // must start with '$'
  let i = 1;
  while (i < s.length) {
    const c = s[i];
    if (c === '.') {
      i++;
      // '.*' is a wildcard segment
      if (i < s.length && s[i] === '*') {
        i++;
        continue;
      }
      // otherwise a dot-name: name-first *( name-first / DIGIT )
      const first = nameFirstCharLen(s, i);
      if (first === 0) return false;
      i += first;
      while (i < s.length) {
        const n = nameCharLen(s, i);
        if (n === 0) break;
        i += n;
      }
    } else if (c === '[') {
      i++;
      if (i >= s.length) return false;
      const next = s[i];
      if (next === '*') {
        i++;
      } else if (next === "'" || next === '"') {
        const quote = next;
        i++;
        while (i < s.length && s[i] !== quote) {
          const ch = s[i];
          if (ch === '\\') {
            if (i + 1 >= s.length) return false;
            const esc = s[i + 1];
            if (esc !== quote && esc !== '\\') return false;
            i += 2;
          } else {
            const code = ch.charCodeAt(0);
            if (code < 0x20) return false;
            if (code >= 0xD800 && code <= 0xDBFF) {
              if (i + 1 >= s.length) return false;
              const low = s.charCodeAt(i + 1);
              if (low < 0xDC00 || low > 0xDFFF) return false;
              i += 2;
            } else if (code >= 0xDC00 && code <= 0xDFFF) {
              return false;
            } else {
              i++;
            }
          }
        }
        if (i >= s.length || s[i] !== quote) return false;
        i++;
      } else if (next >= '0' && next <= '9') {
        // index = "0" / ( %x31-39 *DIGIT )
        if (next === '0') {
          i++;
        } else {
          i++;
          while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
        }
      } else {
        return false;
      }
      if (i >= s.length || s[i] !== ']') return false;
      i++;
    } else {
      return false;
    }
  }
  return true;
}

export function isOrderedRowRange(s) {
  if (typeof s !== 'string') return false;
  const m = /^(\d+):(\d+)$/.exec(s);
  if (!m) return false;
  return Number(m[1]) <= Number(m[2]);
}

function nameFirstCharLen(s, i) {
  if (i >= s.length) return 0;
  const code = s.charCodeAt(i);
  if (code >= 0xD800 && code <= 0xDBFF) {
    if (i + 1 < s.length) {
      const low = s.charCodeAt(i + 1);
      if (low >= 0xDC00 && low <= 0xDFFF) return 2;
    }
    return 0;
  }
  if (code >= 0xDC00 && code <= 0xDFFF) return 0;
  if (code >= 0x80) return 1;
  if ((code >= 0x41 && code <= 0x5A) || (code >= 0x61 && code <= 0x7A) || code === 0x5F) return 1;
  return 0;
}

function nameCharLen(s, i) {
  const first = nameFirstCharLen(s, i);
  if (first > 0) return first;
  if (i >= s.length) return 0;
  const code = s.charCodeAt(i);
  if (code >= 0x30 && code <= 0x39) return 1;
  return 0;
}
