// src/references.mjs -- module `references` of NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md, section 6.3 and section 11).
// applyReferences(contract, ctx) -> { contract, notices } | { error } checks each declared reference against the
// assembled contract (which has no provenance.contractSha256) and the supplied targets, then writes it:
// FR-101 to FR-106 and FR-108. It never changes its arguments, and nothing it returns depends on the order of
// ctx.references or ctx.targets. A target's digest is the vendored NSCValidator.hash; this module holds no hash.
// Left to nsc-gen (section 11): calling it as FR-9's seventh step, merging its notices by code into the result's
// (FR-62, FR-63), computing provenance.contractSha256 (FR-54) and passing ctx.targets to the exit check (FR-60, FR-107).
import { NSCValidator } from '../vendor/nsc-validator/src/nsc-validator.mjs';

// The NSC schema's stableId pattern, for the new attribute id of a declaration with match (FR-102).
const STABLE_ID = /^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$/;

const N11_MESSAGE = 'Declared references whose attribute, or a matched attribute, has a kind other than the kind of the target component it stands for; each reference is still written';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Order by UTF-16 code unit (FR-104, FR-106, FR-108), which is how JavaScript compares strings.
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const hasMatch = (declaration) => Array.isArray(declaration.match);

const kindOf = (attribute) => (isObject(attribute) && isObject(attribute.value) ? attribute.value.kind : undefined);

const quote = (s) => JSON.stringify(String(s));

// A deep copy of a JSON value: own members only, a member named __proto__ kept as a plain member.
function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value !== null && typeof value === 'object') {
    const copy = {};
    for (const key of Object.keys(value)) {
      Object.defineProperty(copy, key, { value: clone(value[key]), enumerable: true, writable: true, configurable: true });
    }
    return copy;
  }
  return value;
}

// FR-104: the absence of a new attribute written with match is FR-28's for max 1, in a declared entity too
// (FR-97 does not apply to an attribute that locates nothing).
const matchAbsence = () => ({ missing: 'no-observation', null: 'no-value', emptyString: 'no-value', emptyArray: 'not-applicable' });

// Section 9: the message of E14 to E16 names the declaration's attribute.
function fail(code, declaration, reason) {
  return { error: { code: 'NSC-GEN-' + code, message: `Declared reference ${quote(declaration.attribute)}: ${reason}.` } };
}

function firstById(list, id) {
  if (!Array.isArray(list)) return null;
  for (const item of list) if (isObject(item) && item.id === id) return item;
  return null;
}

// FR-101: a supplied target with the declared contractId whose NSCValidator.hash digest equals the declared sha256,
// compared case-insensitively. T is that target's first entity with the declared id. Two targets that both match
// hold the same content by their digest, so the first one found is read. null when nothing is pinned (E15).
function pinnedEntity(pin, targets, digestOf) {
  const wanted = pin.sha256.toLowerCase();
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    if (!isObject(target) || target.contractId !== pin.contractId) continue;
    if (digestOf(i) !== wanted) continue;
    return firstById(target.entities, pin.entity);
  }
  return null;
}

// FR-103 (G22): the kind of T's attribute for a component, which is T's first attribute with that id.
// undefined when T has none, and then no kind is compared.
function componentKind(entity, componentId) {
  const kind = kindOf(firstById(entity.attributes, componentId));
  return typeof kind === 'string' ? kind : undefined;
}

// FR-102 (E14): the reason the declared attribute is not usable, or null.
function attributeFault(declaration, index, directKeys) {
  const id = declaration.attribute;
  if (!hasMatch(declaration)) {
    const found = index.get(id);
    if (!found) return 'it names no attribute of the contract';
    if (directKeys.has(id)) return 'it is an identity component of an entity with direct identity, and a key cannot be a reference';
    const kind = kindOf(found.attribute);
    if (kind === 'object') return 'it is of kind object';
    if (kind === 'reference') return 'it is already of kind reference';
    return null;
  }
  if (!STABLE_ID.test(id) || !id.startsWith('att:')) return 'with match, the new attribute id must be a stable id beginning with att:';
  if (index.has(id)) return 'with match, the new attribute id is already held by the contract';
  return null;
}

// FR-103 with match (E16): { reason } when the match is not usable, otherwise { entity }, the index of the entity
// whose attributes are matched and which receives the new attribute (FR-104).
function checkMatch(declaration, identity, components, index, converted) {
  if (identity.strategy === 'provisional') return { reason: `with match, the target entity's identity must not be provisional` };
  const match = declaration.match;
  if (match.length !== components.length || match.some((entry, i) => entry.targetComponent !== components[i])) {
    return { reason: `the targetComponent entries must be exactly the target entity's identity components, in order` };
  }
  const named = new Set();
  let entity = null;
  for (const entry of match) {
    const found = index.get(entry.attribute);
    if (!found) return { reason: `the matched attribute ${quote(entry.attribute)} is not an attribute of the contract` };
    if (named.has(entry.attribute)) return { reason: `the matched attribute ${quote(entry.attribute)} is named twice` };
    named.add(entry.attribute);
    if (entity === null) entity = found.e;
    else if (found.e !== entity) return { reason: 'the matched attributes are not all of one entity' };
    const value = found.attribute.value;
    if (!isObject(value) || !isObject(value.cardinality) || value.cardinality.max !== 1) {
      return { reason: `the matched attribute ${quote(entry.attribute)} does not have max 1` };
    }
    if (value.kind === 'reference' || value.kind === 'object') {
      return { reason: `the matched attribute ${quote(entry.attribute)} is of kind ${value.kind}` };
    }
    if (converted.has(entry.attribute)) {
      return { reason: `the matched attribute ${quote(entry.attribute)} is converted by another declaration` };
    }
  }
  return { entity };
}

export function applyReferences(contract, ctx) {
  const declarations = isObject(ctx) && Array.isArray(ctx.references) ? ctx.references : [];
  if (declarations.length === 0) return { contract, notices: [] };
  const targets = Array.isArray(ctx.targets) ? ctx.targets : [];
  const by = typeof ctx.decidedBy === 'string' ? ctx.decidedBy : 'caller';
  const at = ctx.generatedAt;

  // FR-108: checked and applied in order of attribute, by UTF-16 code unit; the caller's array is not touched.
  const ordered = [...declarations].sort((a, b) => byCodeUnit(a.attribute, b.attribute));

  // The contract's attributes by id (FR-21, FR-96), and the components of every entity with direct identity.
  const index = new Map();
  const directKeys = new Set();
  const entities = Array.isArray(contract.entities) ? contract.entities : [];
  entities.forEach((entity, e) => {
    if (!isObject(entity)) return;
    if (Array.isArray(entity.attributes)) {
      entity.attributes.forEach((attribute, k) => {
        if (isObject(attribute) && typeof attribute.id === 'string' && !index.has(attribute.id)) index.set(attribute.id, { e, k, attribute });
      });
    }
    const identity = entity.identity;
    if (isObject(identity) && identity.strategy === 'direct' && Array.isArray(identity.components)) {
      for (const component of identity.components) directKeys.add(component);
    }
  });

  // The whole set (FR-103): the attributes converted without match, and those any declaration matches.
  const converted = new Set();
  const matched = new Set();
  for (const declaration of ordered) {
    if (hasMatch(declaration)) for (const entry of declaration.match) matched.add(entry.attribute);
    else converted.add(declaration.attribute);
  }

  // Each target's digest, computed at most once and only for a target with a pinned contractId (FR-101).
  const digests = new Map();
  const digestOf = (i) => {
    if (!digests.has(i)) {
      let digest = null;
      try { digest = NSCValidator.hash(targets[i]); } catch { digest = null; }
      digests.set(i, typeof digest === 'string' ? digest.toLowerCase() : null);
    }
    return digests.get(i);
  };

  // FR-9: for each declaration E15, then E14, then E16. N11's candidates are gathered in FR-103's order.
  const plans = [];
  const mismatched = [];
  for (const declaration of ordered) {
    const pin = declaration.target;
    const T = pinnedEntity(pin, targets, digestOf);
    if (!T) {
      return fail('E15', declaration, `no supplied target has contractId ${quote(pin.contractId)} and digest ${pin.sha256} and defines the entity ${quote(pin.entity)} (FR-101)`);
    }

    const fault = attributeFault(declaration, index, directKeys);
    if (fault) return fail('E14', declaration, fault + ' (FR-102)');

    const identity = isObject(T.identity) ? T.identity : {};
    const components = Array.isArray(identity.components) ? identity.components : [];

    if (!hasMatch(declaration)) {
      if (!(identity.strategy === 'direct' || (identity.strategy === 'observation' && components.length === 1))) {
        return fail('E16', declaration, `without match, the target entity's identity must be direct, or observation with exactly one component (FR-103)`);
      }
      if (matched.has(declaration.attribute)) {
        return fail('E16', declaration, 'the attribute it converts is matched by another declaration (FR-103)');
      }
      const found = index.get(declaration.attribute);
      if (components.length > 0) {
        const kind = componentKind(T, components[0]);
        if (kind !== undefined && kind !== kindOf(found.attribute)) mismatched.push(declaration.attribute);
      }
      plans.push({ declaration, e: found.e, k: found.k });
    } else {
      const checked = checkMatch(declaration, identity, components, index, converted);
      if (checked.reason) return fail('E16', declaration, checked.reason + ' (FR-103)');
      for (const entry of declaration.match) {
        const kind = componentKind(T, entry.targetComponent);
        if (kind !== undefined && kind !== kindOf(index.get(entry.attribute).attribute)) mismatched.push(entry.attribute);
      }
      plans.push({ declaration, e: checked.entity });
    }
  }

  // FR-104 to FR-106 on a copy; the contract received is left unchanged.
  const out = clone(contract);
  out.contractVersion = '1.1';
  out.profile = 'nsc-exec/2';
  if (!isObject(out.validation)) out.validation = {};
  out.validation.failOnUnresolvedReference = false;

  const decisions = [];
  for (const plan of plans) {
    const declaration = plan.declaration;
    const pin = declaration.target;
    const targetEntity = { contract: { contractId: pin.contractId, sha256: pin.sha256 }, entity: pin.entity };
    if (!hasMatch(declaration)) {
      // G17: the attribute becomes the reference; everything else about it stays.
      const attribute = out.entities[plan.e].attributes[plan.k];
      const proposed = attribute.value;
      attribute.value = { kind: 'reference', cardinality: clone(proposed.cardinality), targetEntity, containment: 'referenced' };
      decisions.push({ target: `/entities/${plan.e}/attributes/${plan.k}/value`, outcome: 'overridden', proposed, by, at });
    } else {
      // G18: a new attribute with no source, after the entity's other attributes. Declarations are taken in order
      // of attribute, so an entity's new attributes follow in order of id by UTF-16 code unit.
      const list = out.entities[plan.e].attributes;
      const name = typeof declaration.name === 'string' ? declaration.name : declaration.attribute.slice(4);
      list.push({
        id: declaration.attribute,
        name,
        discoveryStatus: 'declared',
        value: {
          kind: 'reference',
          cardinality: { min: 0, max: 1 },
          targetEntity,
          containment: 'referenced',
          match: declaration.match.map((entry) => ({ attribute: entry.attribute, targetComponent: entry.targetComponent })),
        },
        absence: matchAbsence(),
      });
      decisions.push({ target: `/entities/${plan.e}/attributes/${list.length - 1}`, outcome: 'overridden', by, at });
    }
  }

  // FR-106: after FR-43's and FR-46's entries, in order of attribute.
  if (!isObject(out.provenance)) out.provenance = {};
  const earlier = Array.isArray(out.provenance.decisions) ? out.provenance.decisions : [];
  out.provenance.decisions = [...earlier, ...decisions];

  // FR-103, FR-63: N11's items are attribute ids as the contract writes them, each once, at its first place.
  const items = [];
  const listed = new Set();
  for (const id of mismatched) {
    if (!listed.has(id)) { listed.add(id); items.push(id); }
  }
  const notices = items.length > 0 ? [{ code: 'NSC-GEN-N11', message: N11_MESSAGE, items }] : [];
  return { contract: out, notices };
}
