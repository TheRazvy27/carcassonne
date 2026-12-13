import { EDGE_DELTA, OPPOSITE_PORT, PORT_EDGE, rotatePort } from '../data/tile-helpers.js';
import { coordKey, getFeatureAtWorldPort, getTile } from './board.js';

export function nodeKey(x, y, featureId) {
  return `${x},${y}:${featureId}`;
}

/**
 * Trace the entire connected component of a feature starting at (startX, startY, startFeatureId).
 * Solves 12-port connectivity across adjacent tiles, tracks open ports, tiles, icons,
 * adjacent cities (for fields), and placed figures/barns.
 *
 * @param {Object} state
 * @param {number} startX
 * @param {number} startY
 * @param {string} startFeatureId
 */
export function traceFeature(state, startX, startY, startFeatureId) {
  const board = state.board;
  const startTile = getTile(board, startX, startY);
  if (!startTile) return null;
  const startDef = startTile.def.features.find((f) => f.id === startFeatureId);
  if (!startDef) return null;

  const type = startDef.type;
  const visitedNodes = new Set();
  const tiles = new Set();
  const adjacentCityNodes = new Set();

  let openPorts = 0;
  let hasShieldCount = 0;
  let hasCathedral = false;
  let hasInn = false;
  const tradeGoods = { WINE: 0, GRAIN: 0, CLOTH: 0 };

  // Monastery / Abbey / Garden is self-contained on a single tile
  if (type === 'MONASTERY' || type === 'GARDEN') {
    const tKey = coordKey(startX, startY);
    tiles.add(tKey);
    visitedNodes.add(nodeKey(startX, startY, startFeatureId));
    let neighborCount = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        if (getTile(board, startX + dx, startY + dy)) neighborCount++;
      }
    }
    const figures = getFiguresOnNodes(state, visitedNodes);
    return {
      type,
      rootKey: nodeKey(startX, startY, startFeatureId),
      nodes: visitedNodes,
      tiles,
      openPorts: 8 - neighborCount,
      neighborCount,
      isComplete: neighborCount === 8,
      hasShieldCount: 0,
      hasCathedral: false,
      hasInn: false,
      tradeGoods,
      adjacentCityNodes,
      figures,
      barns: [],
    };
  }

  // BFS over connected (x, y, featureId) nodes
  const queue = [{ x: startX, y: startY, featureId: startFeatureId }];
  visitedNodes.add(nodeKey(startX, startY, startFeatureId));

  while (queue.length > 0) {
    const { x, y, featureId } = queue.shift();
    const tile = getTile(board, x, y);
    if (!tile) continue;
    const fDef = tile.def.features.find((f) => f.id === featureId);
    if (!fDef) continue;

    tiles.add(coordKey(x, y));
    if (fDef.hasShield) hasShieldCount++;
    if (fDef.hasCathedral) hasCathedral = true;
    if (fDef.hasInn) hasInn = true;
    if (fDef.tradeGood) tradeGoods[fDef.tradeGood]++;

    if (type === 'FIELD' && fDef.adjacentCities) {
      for (const cid of fDef.adjacentCities) {
        adjacentCityNodes.add(nodeKey(x, y, cid));
      }
    }

    for (const localPort of fDef.ports) {
      const worldPort = rotatePort(localPort, tile.rot);
      const edgeIdx = PORT_EDGE[worldPort];
      const [dx, dy] = EDGE_DELTA[edgeIdx];
      const nx = x + dx;
      const ny = y + dy;
      const neighbor = getTile(board, nx, ny);

      if (!neighbor) {
        openPorts++;
        continue;
      }

      // Abbey terminates roads/cities cleanly without opening or crossing
      if (neighbor.def.isAbbey) {
        continue;
      }

      const oppPort = OPPOSITE_PORT[worldPort];
      const nFeature = getFeatureAtWorldPort(neighbor.def, neighbor.rot, oppPort);
      if (!nFeature || nFeature.type !== type) {
        openPorts++;
        continue;
      }

      const nKey = nodeKey(nx, ny, nFeature.id);
      if (!visitedNodes.has(nKey)) {
        visitedNodes.add(nKey);
        queue.push({ x: nx, y: ny, featureId: nFeature.id });
      }
    }
  }

  // Canonical root key for deduplication
  let rootKey = '';
  for (const k of visitedNodes) {
    if (!rootKey || k < rootKey) rootKey = k;
  }

  const figures = getFiguresOnNodes(state, visitedNodes);
  const barns = type === 'FIELD' ? getBarnsOnNodes(state, visitedNodes) : [];
  const isComplete = (type === 'CITY' || type === 'ROAD') ? openPorts === 0 : false;

  return {
    type,
    rootKey,
    nodes: visitedNodes,
    tiles,
    openPorts,
    neighborCount: 0,
    isComplete,
    hasShieldCount,
    hasCathedral,
    hasInn,
    tradeGoods,
    adjacentCityNodes,
    figures,
    barns,
  };
}

/**
 * Find all figures in `state.figures` sitting on any node in `nodeSet`.
 */
export function getFiguresOnNodes(state, nodeSet) {
  const out = [];
  for (const fig of state.figures) {
    if (fig.isTowerCap) continue;
    if (nodeSet.has(nodeKey(fig.x, fig.y, fig.featureId))) {
      out.push(fig);
    }
  }
  return out;
}

/**
 * Find all Barns in `state.barns` whose corner touches any node in `nodeSet`.
 */
export function getBarnsOnNodes(state, nodeSet) {
  const out = [];
  for (const barn of state.barns) {
    if (barn.corners.some((c) => nodeSet.has(nodeKey(c.x, c.y, c.featureId)))) {
      out.push(barn);
    }
  }
  return out;
}

/**
 * Given a FIELD component, resolve all unique connected CITY components touching it
 * and return how many of them are completed.
 */
export function getFieldCompletedCities(state, fieldComp) {
  const seenCityRoots = new Set();
  const completedCities = [];
  for (const cNode of fieldComp.adjacentCityNodes) {
    const colon = cNode.indexOf(':');
    const [cx, cy] = cNode.slice(0, colon).split(',').map(Number);
    const cid = cNode.slice(colon + 1);
    const cityComp = traceFeature(state, cx, cy, cid);
    if (!cityComp || seenCityRoots.has(cityComp.rootKey)) continue;
    seenCityRoots.add(cityComp.rootKey);
    if (cityComp.isComplete) {
      completedCities.push(cityComp);
    }
  }
  return completedCities;
}

/**
 * Check if a feature component has any scoring figures (Meeple, Big Meeple, Mayor, Wagon) or Barns.
 */
export function hasScoringFigure(comp) {
  if (comp.barns && comp.barns.length > 0) return true;
  return comp.figures.some((f) => f.kind !== 'BUILDER' && f.kind !== 'PIG');
}

/**
 * Get all unique connected components across the entire board (for end-game scoring).
 */
export function getAllComponents(state) {
  const visited = new Set();
  const components = [];
  for (const [tKey, tile] of state.board.entries()) {
    const [x, y] = tKey.split(',').map(Number);
    for (const f of tile.def.features) {
      if (f.type === 'RIVER') continue;
      if (f.type === 'GARDEN' && !state.expansions?.abbot) continue;
      const nKey = nodeKey(x, y, f.id);
      if (visited.has(nKey)) continue;
      const comp = traceFeature(state, x, y, f.id);
      if (!comp) continue;
      for (const k of comp.nodes) visited.add(k);
      components.push(comp);
    }
  }
  return components;
}
