// Test-only evaluator of the NSC JSONPath profile (NSC-VAL v0.3.2 §13.1), used by T-12.
// Not part of the library: src/ never imports it.
//
//   path       = "$" *segment
//   segment    = "." name / ".*" / "[" selector "]"
//   selector   = "*" / index / quoted
//   index      = "0" / ( %x31-39 *DIGIT )
//   name       = name-first *( name-first / DIGIT )
//   name-first = ALPHA / "_" / any character at or above U+0080
//   quoted     = "'" *( sq-char / "\'" / "\\" ) "'"  /  DQUOTE *( dq-char / "\" DQUOTE / "\\" ) DQUOTE
//
// Selection follows RFC 9535: a name selects an own member of an object; a wildcard selects
// every member value of an object or every element of an array; an index selects an element of
// an array. A member whose value is null is selected (its value is null).

const isDigit = (c) => c >= '0' && c <= '9';
const isAlpha = (c) => (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
const isNameFirst = (c) => isAlpha(c) || c === '_' || c.codePointAt(0) >= 0x80;

/** Parse a profile expression into segments; throws SyntaxError when it is not in the profile. */
export function parsePath(expr) {
  if (typeof expr !== 'string' || expr[0] !== '$') throw new SyntaxError('path must start with $');
  const segs = [];
  const chars = Array.from(expr); // by code point, so name-first sees astral characters whole
  let i = 1;
  while (i < chars.length) {
    const c = chars[i];
    if (c === '.') {
      i++;
      if (chars[i] === '*') { segs.push({ kind: 'wild' }); i++; continue; }
      if (i >= chars.length || !isNameFirst(chars[i])) throw new SyntaxError(`bad name at ${i}`);
      let name = '';
      while (i < chars.length && (isNameFirst(chars[i]) || isDigit(chars[i]))) name += chars[i++];
      segs.push({ kind: 'name', name });
    } else if (c === '[') {
      i++;
      const s = chars[i];
      if (s === '*') { i++; segs.push({ kind: 'wild' }); }
      else if (isDigit(s)) {
        let d = '';
        while (i < chars.length && isDigit(chars[i])) d += chars[i++];
        if (d.length > 1 && d[0] === '0') throw new SyntaxError(`leading zero at ${i}`);
        segs.push({ kind: 'index', index: Number(d) });
      } else if (s === "'" || s === '"') {
        const q = s; i++;
        let name = '';
        for (;;) {
          if (i >= chars.length) throw new SyntaxError('unterminated quoted name');
          const ch = chars[i];
          if (ch === q) { i++; break; }
          if (ch === '\\') {
            const nx = chars[i + 1];
            if (nx === q || nx === '\\') { name += nx; i += 2; continue; }
            throw new SyntaxError(`bad escape at ${i}`);
          }
          if (ch.codePointAt(0) <= 0x1f) throw new SyntaxError(`control character at ${i}`);
          name += ch; i++;
        }
        segs.push({ kind: 'name', name });
      } else throw new SyntaxError(`bad selector at ${i}`);
      if (chars[i] !== ']') throw new SyntaxError(`expected ] at ${i}`);
      i++;
    } else throw new SyntaxError(`unexpected ${JSON.stringify(c)} at ${i}`);
  }
  return segs;
}

/** The values a profile expression selects from root, in document order. */
export function evaluate(expr, root) {
  let nodes = [root];
  for (const seg of parsePath(expr)) {
    const next = [];
    for (const v of nodes) {
      if (seg.kind === 'name') {
        if (v !== null && typeof v === 'object' && !Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, seg.name)) next.push(v[seg.name]);
      } else if (seg.kind === 'wild') {
        if (Array.isArray(v)) next.push(...v);
        else if (v !== null && typeof v === 'object') for (const k of Object.keys(v)) next.push(v[k]);
      } else if (Array.isArray(v) && seg.index < v.length) next.push(v[seg.index]);
    }
    nodes = next;
  }
  return nodes;
}

/** T-12: a member is present in a record when its locator, with a final [*] removed, selects a node there. */
export function isPresent(locatorExpression, record) {
  const expr = locatorExpression.endsWith('[*]') ? locatorExpression.slice(0, -3) : locatorExpression;
  return evaluate(expr, record).length > 0;
}
