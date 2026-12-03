import { propertyStep, writeNodeId } from './ids.mjs';

function err(code, message) {
  return { error: { code, message } };
}

function findPath(root, matches) {
  const nodes = [];
  const edges = [];
  function dfs(node) {
    nodes.push(node);
    if (matches(node)) return true;
    if (node && node.kind === 'object' && Array.isArray(node.properties)) {
      for (const prop of node.properties) {
        edges.push({ kind: 'prop', name: prop.name });
        if (dfs(prop.target)) return true;
        edges.pop();
      }
    } else if (node && node.kind === 'array' && node.itemType) {
      edges.push({ kind: 'item' });
      if (dfs(node.itemType)) return true;
      edges.pop();
    }
    nodes.pop();
    return false;
  }
  if (dfs(root)) return { nodes: nodes.slice(), edges: edges.slice() };
  return null;
}

function buildLocator(isCsv, isJsonArray, edges) {
  if (isCsv) return { language: 'rows', expression: '*' };
  let expr = '$';
  if (isJsonArray) expr += '[*]';
  for (const edge of edges) {
    if (edge.kind === 'prop') {
      const step = propertyStep(edge.name);
      if (step === null) return null;
      expr += step;
    } else {
      expr += '[*]';
    }
  }
  return { language: 'jsonpath', expression: expr };
}

function buildEnvelope(path) {
  const envelope = [];
  function visit(level) {
    if (level >= path.nodes.length - 1) return;
    const node = path.nodes[level];
    const next = path.nodes[level + 1];
    if (node && node.kind === 'object' && Array.isArray(node.properties)) {
      for (const prop of node.properties) {
        if (prop.target === next) {
          visit(level + 1);
        } else {
          envelope.push(prop.target.id);
        }
      }
    } else {
      visit(level + 1);
    }
  }
  visit(0);
  return envelope;
}

export function selectRecordSet(cism, recordSet) {
  const root = cism.root;
  const isCsv = cism.inputSource === 'csv';
  const isJsonArray = cism.inputSource === 'json-array';
  const isJsonValue = cism.inputSource === 'json-value';

  let recordNode;
  let path;
  let candidates = [];

  if (recordSet !== null && recordSet !== undefined) {
    if (isCsv) {
      return err('NSC-GEN-E04', 'recordSet is not available for CSV');
    }
    path = findPath(root, (n) => n && writeNodeId(n.id) === recordSet);
    if (!path) {
      return err('NSC-GEN-E04', 'recordSet does not name a reachable node');
    }
    recordNode = path.nodes[path.nodes.length - 1];
    if (!recordNode || recordNode.kind !== 'object') {
      return err('NSC-GEN-E04', 'recordSet must name an object node');
    }
  } else {
    if (isCsv) {
      if (!root || root.kind !== 'object') {
        return err('NSC-GEN-E03', 'CSV root must be an object node');
      }
      recordNode = root;
      path = { nodes: [root], edges: [] };
    } else if (isJsonValue) {
      return err('NSC-GEN-E03', 'json-value scalar root is not a record node');
    } else if (isJsonArray) {
      if (!root || root.kind !== 'object') {
        return err('NSC-GEN-E03', 'JSON array root items must be objects');
      }
      recordNode = root;
      path = { nodes: [root], edges: [] };
    } else {
      const cands = [];
      if (root && root.kind === 'object' && Array.isArray(root.properties)) {
        for (const prop of root.properties) {
          const t = prop.target;
          if (t && t.kind === 'array' && t.itemType && t.itemType.kind === 'object') {
            cands.push({ prop, arrayNode: t, itemNode: t.itemType });
          }
        }
      }
      if (cands.length === 0) {
        if (!root || root.kind !== 'object') {
          return err('NSC-GEN-E03', 'JSON object root must be an object node');
        }
        recordNode = root;
        path = { nodes: [root], edges: [] };
      } else {
        let best = cands[0];
        for (let i = 1; i < cands.length; i++) {
          const bo = best.itemNode.occurrences || 0;
          const io = cands[i].itemNode.occurrences || 0;
          if (io > bo) best = cands[i];
        }
        recordNode = best.itemNode;
        path = {
          nodes: [root, best.arrayNode, best.itemNode],
          edges: [{ kind: 'prop', name: best.prop.name }, { kind: 'item' }]
        };
        if (cands.length >= 2) {
          candidates = cands.map((c) => c.itemNode.id);
        }
      }
    }
  }

  if (recordNode === root) {
    const occ = root.occurrences;
    const samplingSize = cism.sampling && cism.sampling.sampleSize;
    if (occ !== samplingSize) {
      return err('NSC-GEN-E01', 'root occurrences do not match sampling.sampleSize');
    }
  }

  const locator = buildLocator(isCsv, isJsonArray, path.edges);
  if (locator === null) {
    return err('NSC-GEN-E04', 'a name on the path to the record node cannot be written in the JSONPath profile');
  }

  const envelope = recordNode === root ? [] : buildEnvelope(path);
  const sampleSize = (recordNode.occurrences || 0) - (recordNode.nullCount || 0);

  return {
    node: recordNode,
    collectionLocator: locator,
    envelope,
    candidates,
    sampleSize
  };
}
