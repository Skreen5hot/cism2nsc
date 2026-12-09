// src/identity.mjs -- FR-40, FR-41, FR-42, FR-43, FR-45.
// Pure function; never throws, never mutates its input.

function defaultComponentIndex(attributes) {
  for (let i = 0; i < attributes.length; i++) {
    if (attributes[i] && attributes[i].value && attributes[i].value.kind !== 'object') return i;
  }
  return -1;
}

function cloneAttributes(attributes) {
  return attributes.map((a) => structuredClone(a));
}

function e07(message) {
  return { error: { code: 'NSC-GEN-E07', message } };
}

export function applyIdentity(mapped, sampleSize, ctx) {
  const attributes = mapped.attributes;
  const edgeOccurrences = mapped.edgeOccurrences;
  const nullCounts = mapped.nullCounts;

  const defaultIdx = defaultComponentIndex(attributes);
  const defaultIdentity = defaultIdx >= 0
    ? { strategy: 'provisional', components: [attributes[defaultIdx].id] }
    : null;

  const key = ctx && ctx.key != null ? ctx.key : null;

  if (key === null) {
    if (defaultIdx < 0) {
      return { error: { code: 'NSC-GEN-E09', message: 'every attribute is of kind object; no component available for a provisional identity' } };
    }
    return { identity: defaultIdentity, attributes: cloneAttributes(attributes), decisions: [] };
  }

  const matches = [];
  for (let i = 0; i < attributes.length; i++) {
    if (attributes[i] && attributes[i].name === key) matches.push(i);
  }
  if (matches.length === 0) return e07(`no attribute is named ${JSON.stringify(key)}`);
  if (matches.length > 1) return e07(`more than one attribute is named ${JSON.stringify(key)}`);

  const idx = matches[0];
  const attr = attributes[idx];
  const value = attr && attr.value;
  const cardinality = value && value.cardinality;

  if (!cardinality || cardinality.max !== 1) return e07(`key ${JSON.stringify(key)} does not have max 1`);
  if (value.kind === 'object') return e07(`key ${JSON.stringify(key)} is of kind object`);
  if (value.kind === 'reference') return e07(`key ${JSON.stringify(key)} is a reference to a declared entity (FR-45)`);
  if (edgeOccurrences[idx] !== sampleSize) return e07(`key ${JSON.stringify(key)} is not present in every sampled record`);
  if (nullCounts[idx] !== 0) return e07(`key ${JSON.stringify(key)} has null values`);

  const newAttributes = attributes.map((a, i) => {
    const cloned = structuredClone(a);
    if (i === idx) {
      cloned.value.cardinality = { min: 1, max: 1 };
      const emptyArray = cloned.absence && cloned.absence.emptyArray === 'no-value' ? 'no-value' : 'not-applicable';
      cloned.absence = { missing: 'error', null: 'error', emptyString: 'error', emptyArray };
    }
    return cloned;
  });

  const decisions = [{
    target: '/entities/0/identity',
    outcome: 'overridden',
    proposed: defaultIdentity,
    by: ctx.decidedBy,
    at: ctx.generatedAt
  }];

  return {
    identity: { strategy: 'direct', components: [attr.id], collisionPolicy: 'error' },
    attributes: newAttributes,
    decisions
  };
}
