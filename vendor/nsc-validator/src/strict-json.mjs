export class Inadmissible extends Error {
  constructor(message) {
    super(message);
    this.name = 'Inadmissible';
  }
}

const MAX_DEPTH = 128;
const MAX_SAFE = 9007199254740991;

export function parseStrict(text) {
  if (typeof text !== 'string') {
    throw new Inadmissible('Input to parseStrict must be a string.');
  }
  const s = { text, pos: 0, depth: 0 };
  if (text.charCodeAt(0) === 0xFEFF) s.pos = 1;
  skipWs(s);
  if (s.pos >= text.length) {
    throw new Inadmissible('JSON text contains no value.');
  }
  const value = parseValue(s);
  skipWs(s);
  if (s.pos !== text.length) {
    throw new Inadmissible('Unexpected content after the top-level JSON value.');
  }
  return value;
}

function skipWs(s) {
  while (s.pos < s.text.length) {
    const c = s.text.charCodeAt(s.pos);
    if (c === 0x20 || c === 0x09 || c === 0x0A || c === 0x0D) s.pos++;
    else break;
  }
}

function parseValue(s) {
  if (s.pos >= s.text.length) {
    throw new Inadmissible('Unexpected end of input while parsing a value.');
  }
  const c = s.text[s.pos];
  if (c === '{') return parseObject(s);
  if (c === '[') return parseArray(s);
  if (c === '"') return parseString(s);
  if (c === 't' || c === 'f') return parseBoolean(s);
  if (c === 'n') return parseNull(s);
  const code = s.text.charCodeAt(s.pos);
  if (c === '-' || (code >= 0x30 && code <= 0x39)) return parseNumber(s);
  throw new Inadmissible('Unexpected character at the start of a JSON value.');
}

function parseObject(s) {
  s.depth++;
  if (s.depth > MAX_DEPTH) {
    throw new Inadmissible('JSON nesting exceeds 128 levels.');
  }
  s.pos++;
  skipWs(s);
  const result = {};
  const seen = new Set();
  if (s.text[s.pos] === '}') {
    s.pos++;
    s.depth--;
    return result;
  }
  while (true) {
    skipWs(s);
    if (s.text[s.pos] !== '"') {
      throw new Inadmissible('Expected a string member name in a JSON object.');
    }
    const name = parseString(s);
    if (seen.has(name)) {
      throw new Inadmissible('Duplicate member name in a JSON object.');
    }
    seen.add(name);
    skipWs(s);
    if (s.text[s.pos] !== ':') {
      throw new Inadmissible('Expected a colon after a JSON member name.');
    }
    s.pos++;
    skipWs(s);
    const value = parseValue(s);
    Object.defineProperty(result, name, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
    skipWs(s);
    const next = s.text[s.pos];
    if (next === ',') {
      s.pos++;
      skipWs(s);
      if (s.text[s.pos] === '}') {
        throw new Inadmissible('Trailing comma in a JSON object.');
      }
      continue;
    }
    if (next === '}') {
      s.pos++;
      s.depth--;
      return result;
    }
    throw new Inadmissible('Expected a comma or closing brace in a JSON object.');
  }
}

function parseArray(s) {
  s.depth++;
  if (s.depth > MAX_DEPTH) {
    throw new Inadmissible('JSON nesting exceeds 128 levels.');
  }
  s.pos++;
  skipWs(s);
  const arr = [];
  if (s.text[s.pos] === ']') {
    s.pos++;
    s.depth--;
    return arr;
  }
  while (true) {
    skipWs(s);
    arr.push(parseValue(s));
    skipWs(s);
    const next = s.text[s.pos];
    if (next === ',') {
      s.pos++;
      skipWs(s);
      if (s.text[s.pos] === ']') {
        throw new Inadmissible('Trailing comma in a JSON array.');
      }
      continue;
    }
    if (next === ']') {
      s.pos++;
      s.depth--;
      return arr;
    }
    throw new Inadmissible('Expected a comma or closing bracket in a JSON array.');
  }
}

function parseString(s) {
  s.pos++;
  let result = '';
  while (true) {
    if (s.pos >= s.text.length) {
      throw new Inadmissible('Unterminated JSON string.');
    }
    const code = s.text.charCodeAt(s.pos);
    if (code === 0x22) {
      s.pos++;
      checkSurrogates(result);
      return result;
    }
    if (code === 0x5C) {
      s.pos++;
      if (s.pos >= s.text.length) {
        throw new Inadmissible('Incomplete escape in a JSON string.');
      }
      const esc = s.text[s.pos];
      s.pos++;
      if (esc === '"') result += '"';
      else if (esc === '\\') result += '\\';
      else if (esc === '/') result += '/';
      else if (esc === 'b') result += '\b';
      else if (esc === 'f') result += '\f';
      else if (esc === 'n') result += '\n';
      else if (esc === 'r') result += '\r';
      else if (esc === 't') result += '\t';
      else if (esc === 'u') {
        if (s.pos + 4 > s.text.length) {
          throw new Inadmissible('Short \\u escape in a JSON string.');
        }
        const hex = s.text.slice(s.pos, s.pos + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
          throw new Inadmissible('Invalid \\u escape in a JSON string.');
        }
        s.pos += 4;
        result += String.fromCharCode(parseInt(hex, 16));
      } else {
        throw new Inadmissible('Invalid escape sequence in a JSON string.');
      }
      continue;
    }
    if (code < 0x20) {
      throw new Inadmissible('Raw control character in a JSON string.');
    }
    result += s.text[s.pos];
    s.pos++;
  }
}

function checkSurrogates(str) {
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF) {
      if (i + 1 >= str.length) {
        throw new Inadmissible('Unpaired surrogate in a JSON string.');
      }
      const n = str.charCodeAt(i + 1);
      if (n < 0xDC00 || n > 0xDFFF) {
        throw new Inadmissible('Unpaired surrogate in a JSON string.');
      }
      i++;
    } else if (c >= 0xDC00 && c <= 0xDFFF) {
      throw new Inadmissible('Unpaired surrogate in a JSON string.');
    }
  }
}

function parseBoolean(s) {
  if (s.text.startsWith('true', s.pos)) {
    s.pos += 4;
    return true;
  }
  if (s.text.startsWith('false', s.pos)) {
    s.pos += 5;
    return false;
  }
  throw new Inadmissible('Invalid JSON literal.');
}

function parseNull(s) {
  if (s.text.startsWith('null', s.pos)) {
    s.pos += 4;
    return null;
  }
  throw new Inadmissible('Invalid JSON literal.');
}

function parseNumber(s) {
  const start = s.pos;
  if (s.text[s.pos] === '-') s.pos++;
  if (s.pos >= s.text.length) {
    throw new Inadmissible('Invalid JSON number.');
  }
  const firstCode = s.text.charCodeAt(s.pos);
  if (firstCode === 0x30) {
    s.pos++;
    if (s.pos < s.text.length) {
      const nx = s.text.charCodeAt(s.pos);
      if (nx >= 0x30 && nx <= 0x39) {
        throw new Inadmissible('Leading zero in a JSON number.');
      }
    }
  } else if (firstCode >= 0x31 && firstCode <= 0x39) {
    s.pos++;
    while (s.pos < s.text.length) {
      const d = s.text.charCodeAt(s.pos);
      if (d < 0x30 || d > 0x39) break;
      s.pos++;
    }
  } else {
    throw new Inadmissible('Invalid JSON number.');
  }
  if (s.pos < s.text.length && s.text[s.pos] === '.') {
    s.pos++;
    if (s.pos >= s.text.length) {
      throw new Inadmissible('Missing fraction digits in a JSON number.');
    }
    const d = s.text.charCodeAt(s.pos);
    if (d < 0x30 || d > 0x39) {
      throw new Inadmissible('Missing fraction digits in a JSON number.');
    }
    s.pos++;
    while (s.pos < s.text.length) {
      const dd = s.text.charCodeAt(s.pos);
      if (dd < 0x30 || dd > 0x39) break;
      s.pos++;
    }
  }
  if (s.pos < s.text.length && (s.text[s.pos] === 'e' || s.text[s.pos] === 'E')) {
    s.pos++;
    if (s.pos < s.text.length && (s.text[s.pos] === '+' || s.text[s.pos] === '-')) s.pos++;
    if (s.pos >= s.text.length) {
      throw new Inadmissible('Missing exponent digits in a JSON number.');
    }
    const d = s.text.charCodeAt(s.pos);
    if (d < 0x30 || d > 0x39) {
      throw new Inadmissible('Missing exponent digits in a JSON number.');
    }
    s.pos++;
    while (s.pos < s.text.length) {
      const dd = s.text.charCodeAt(s.pos);
      if (dd < 0x30 || dd > 0x39) break;
      s.pos++;
    }
  }
  const raw = s.text.slice(start, s.pos);
  const n = Number(raw);
  if (!Number.isFinite(n)) {
    throw new Inadmissible('JSON number is outside the IEEE 754 double range.');
  }
  if (Number.isInteger(n) && Math.abs(n) > MAX_SAFE) {
    throw new Inadmissible('JSON integer is outside the safe integer range.');
  }
  return n;
}
