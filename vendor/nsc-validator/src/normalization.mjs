// src/normalization.mjs -- §13.3 static analysis of a normalization sequence.
// Walks ops in order over an abstract value { type, min, exact }, returning
// { blocker: { index, reason } | null, advisory: string | null }.

const STRING_IN_OPS = new Set([
  'trim', 'uppercase', 'lowercase', 'replace', 'regex-extract',
  'parse-integer', 'parse-decimal', 'parse-date', 'parse-datetime',
  'split', 'join',
]);
const LIST_REQUIRED = new Set(['join', 'unique', 'sort']);
const NUMERIC_TYPES = new Set(['integer', 'decimal', 'date', 'datetime']);

function blockerReason(op, state) {
  if (STRING_IN_OPS.has(op) && state.type !== null && state.type !== 'string') {
    return op + ' requires a string but input type is ' + state.type;
  }
  if (op === 'adf-to-text' && state.type !== null && state.type !== 'object') {
    return 'adf-to-text requires an object but input type is ' + state.type;
  }
  if (LIST_REQUIRED.has(op) && state.exact === true && state.min === 0) {
    return op + ' requires a list but input is a single value';
  }
  if (op === 'flatten' && state.exact === true && state.min < 2) {
    return 'flatten requires a list of lists but input depth is ' + state.min;
  }
  return null;
}

function applyOp(op, state) {
  switch (op) {
    case 'trim':
    case 'uppercase':
    case 'lowercase':
    case 'replace':
    case 'regex-extract':
      return { type: 'string', min: state.min, exact: state.exact };
    case 'split':
      return { type: 'string', min: state.min + 1, exact: state.exact };
    case 'join':
      return { type: 'string', min: Math.max(0, state.min - 1), exact: state.exact };
    case 'flatten':
      return { type: state.type, min: Math.max(1, state.min - 1), exact: state.exact };
    case 'unique':
    case 'sort':
      return { type: state.type, min: Math.max(1, state.min), exact: state.exact };
    case 'parse-integer':
      return { type: 'integer', min: state.min, exact: state.exact };
    case 'parse-decimal':
      return { type: 'decimal', min: state.min, exact: state.exact };
    case 'parse-date':
      return { type: 'date', min: state.min, exact: state.exact };
    case 'parse-datetime':
      return { type: 'datetime', min: state.min, exact: state.exact };
    case 'adf-to-text':
      return { type: 'string', min: state.min, exact: state.exact };
    case 'lookup':
      return { type: null, min: state.min, exact: state.exact };
    case 'coalesce':
      return { type: state.type, min: state.min, exact: state.exact };
    default:
      return { type: state.type, min: state.min, exact: state.exact };
  }
}

export function analyzeSequence(ops, kind, max, start) {
  let state = { type: start.type, min: start.min, exact: start.exact };
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i].operation;
    const reason = blockerReason(op, state);
    if (reason !== null) {
      return { blocker: { index: i, reason }, advisory: null };
    }
    state = applyOp(op, state);
  }
  let advisory = null;
  if (state.min >= 2) {
    advisory = 'normalized value is a nested list (depth ' + state.min + ')';
  } else if (state.min >= 1 && max === 1) {
    advisory = 'normalized value is a list but cardinality max is 1';
  } else if (NUMERIC_TYPES.has(state.type) && state.type !== kind) {
    advisory = 'normalized type ' + state.type + ' differs from declared kind ' + kind;
  } else if (state.type === 'string' && kind === 'object') {
    advisory = 'normalized value is a string but declared kind is object';
  }
  return { blocker: null, advisory };
}
