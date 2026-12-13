import {
  EDGE_DELTA,
  OPPOSITE_PORT,
  PORT_EDGE,
  rotateEdges,
  rotatePort,
  unrotatePort,
} from '../data/tile-helpers.js';

export function coordKey(x, y) {
  return `${x},${y}`;
}

export function parseCoordKey(key) {
  const idx = key.indexOf(',');
  return [Number(key.slice(0, idx)), Number(key.slice(idx + 1))];
}

/**
 * Get placed tile at (x, y) from board Map.
 * @param {Map<string, Object>} board
 * @param {number} x
 * @param {number} y
 */
export function getTile(board, x, y) {
  return board.get(coordKey(x, y)) || null;
}

/**
 * Get world edges [N, E, S, W] for a placed or rotated tile.
 * @param {Object} tileDef
 * @param {number} rot
 */
export function getRotatedEdges(tileDef, rot) {
  return rotateEdges(tileDef.edges, rot);
}

/**
 * Find the local FeatureDef on `tileDef` at rotation `rot` that owns `worldPort`.
 * Returns null for ABBEY tiles or if not found.
 * @param {Object} tileDef
 * @param {number} rot
 * @param {string} worldPort
 */
export function getFeatureAtWorldPort(tileDef, rot, worldPort) {
  if (tileDef.isAbbey) return null;
  const localPort = unrotatePort(worldPort, rot);
  for (const f of tileDef.features) {
    if (f.ports.includes(localPort)) return f;
  }
  return null;
}

/**
 * Get the world ports belonging to a local feature when rotated by `rot`.
 * @param {Object} featureDef
 * @param {number} rot
 * @returns {string[]}
 */
export function getWorldPorts(featureDef, rot) {
  return featureDef.ports.map((p) => rotatePort(p, rot));
}

/**
 * Compute River turn direction ('LEFT' | 'RIGHT' | 'STRAIGHT' | null)
 * when placing a river tile at (x, y, rot) given the open river tip.
 * @param {Object} tileDef
 * @param {number} rot
 * @param {{ x: number, y: number, exitEdge: number }} riverTip
 */
export function getRiverPlacementInfo(tileDef, rot, riverTip) {
  if (!riverTip) return { connectsToTip: false, turn: null, newTip: null };
  const edges = getRotatedEdges(tileDef, rot);
  const [dx, dy] = EDGE_DELTA[riverTip.exitEdge];
  const targetX = riverTip.x + dx;
  const targetY = riverTip.y + dy;
  const entryEdge = (riverTip.exitEdge + 2) % 4;

  if (edges[entryEdge] !== 'RIVER') {
    return { connectsToTip: false, turn: null, newTip: null, targetX, targetY };
  }

  let exitEdge = null;
  for (let e = 0; e < 4; e++) {
    if (e !== entryEdge && edges[e] === 'RIVER') {
      exitEdge = e;
      break;
    }
  }

  if (exitEdge === null) {
    // River Lake (RIV-02) ends the river
    return { connectsToTip: true, turn: 'STRAIGHT', newTip: null, targetX, targetY };
  }

  let turn = 'STRAIGHT';
  if (exitEdge === (entryEdge + 1) % 4) turn = 'LEFT';
  else if (exitEdge === (entryEdge + 3) % 4) turn = 'RIGHT';

  return {
    connectsToTip: true,
    turn,
    newTip: { x: targetX, y: targetY, exitEdge },
    targetX,
    targetY,
  };
}

/**
 * Check if placing (tileDef, x, y, rot) is legal on `state`.
 * @param {Object} state
 * @param {Object} tileDef
 * @param {number} x
 * @param {number} y
 * @param {number} rot
 * @returns {boolean}
 */
export function isPlacementLegal(state, tileDef, x, y, rot) {
  const board = state.board;
  if (getTile(board, x, y)) return false;

  const edges = getRotatedEdges(tileDef, rot);

  // Abbey placement: must have all 4 orthogonal neighbors
  if (tileDef.isAbbey) {
    for (let e = 0; e < 4; e++) {
      const [dx, dy] = EDGE_DELTA[e];
      if (!getTile(board, x + dx, y + dy)) return false;
    }
    return true;
  }

  let hasNeighbor = false;
  for (let e = 0; e < 4; e++) {
    const [dx, dy] = EDGE_DELTA[e];
    const neighbor = getTile(board, x + dx, y + dy);
    if (!neighbor) continue;
    hasNeighbor = true;
    const oppEdge = (e + 2) % 4;
    const neighborEdges = getRotatedEdges(neighbor.def, neighbor.rot);
    const nEdge = neighborEdges[oppEdge];
    // ABBEY edge matches anything
    if (nEdge !== 'ABBEY' && edges[e] !== nEdge) {
      return false;
    }
  }
  if (!hasNeighbor) return false;

  // River constraints (REQ-EXP-RIV-03)
  if (edges.includes('RIVER') && state.riverTip) {
    const [tdx, tdy] = EDGE_DELTA[state.riverTip.exitEdge];
    if (x !== state.riverTip.x + tdx || y !== state.riverTip.y + tdy) {
      return false;
    }
    const info = getRiverPlacementInfo(tileDef, rot, state.riverTip);
    if (!info.connectsToTip) return false;
    if (info.turn !== 'STRAIGHT' && state.prevRiverTurn && info.turn === state.prevRiverTurn) {
      return false; // No immediate U-turn
    }
  }

  return true;
}

/**
 * Return all frontier empty coordinates adjacent to at least one placed tile.
 * @param {Map<string, Object>} board
 * @returns {Array<[number, number]>}
 */
export function getFrontierCoords(board) {
  const seen = new Set();
  const out = [];
  for (const key of board.keys()) {
    const [x, y] = parseCoordKey(key);
    for (const [dx, dy] of EDGE_DELTA) {
      const nx = x + dx;
      const ny = y + dy;
      const nKey = coordKey(nx, ny);
      if (!seen.has(nKey) && !board.has(nKey)) {
        seen.add(nKey);
        out.push([nx, ny]);
      }
    }
  }
  return out;
}

/**
 * Find all legal (x, y, rot) placements for `tileDef`.
 * @param {Object} state
 * @param {Object} tileDef
 * @returns {Array<{ x: number, y: number, rot: number }>}
 */
export function getLegalPlacements(state, tileDef) {
  const results = [];
  if (tileDef.isAbbey) {
    for (const [x, y] of getFrontierCoords(state.board)) {
      if (isPlacementLegal(state, tileDef, x, y, 0)) {
        results.push({ x, y, rot: 0 });
      }
    }
    return results;
  }

  // Optimization: if riverTip is active and tile is a river tile, only check the river tip target cell
  if (tileDef.edges.includes('RIVER') && state.riverTip) {
    const [dx, dy] = EDGE_DELTA[state.riverTip.exitEdge];
    const tx = state.riverTip.x + dx;
    const ty = state.riverTip.y + dy;
    for (let rot = 0; rot < 4; rot++) {
      if (isPlacementLegal(state, tileDef, tx, ty, rot)) {
        results.push({ x: tx, y: ty, rot });
      }
    }
    return results;
  }

  const frontier = getFrontierCoords(state.board);
  for (const [x, y] of frontier) {
    for (let rot = 0; rot < 4; rot++) {
      if (isPlacementLegal(state, tileDef, x, y, rot)) {
        results.push({ x, y, rot });
      }
    }
  }
  return results;
}

/**
 * Get the 4 corner field descriptors for a tile at (x, y).
 * Corner (cx, cy) is the intersection of:
 *   NW tile: (cx, cy)     using its SE corner (ports E2, S0)
 *   NE tile: (cx+1, cy)   using its SW corner (ports S2, W0)
 *   SE tile: (cx+1, cy+1) using its NW corner (ports N0, W2)
 *   SW tile: (cx, cy+1)   using its NE corner (ports N2, E0)
 * @param {Map<string, Object>} board
 * @param {number} cx
 * @param {number} cy
 * @returns {Array<{ x: number, y: number, featureId: string }> | null}
 */
export function getCornerFieldTiles(board, cx, cy) {
  const corners = [
    { x: cx, y: cy, p1: 'E2', p2: 'S0' },
    { x: cx + 1, y: cy, p1: 'S2', p2: 'W0' },
    { x: cx + 1, y: cy + 1, p1: 'N0', p2: 'W2' },
    { x: cx, y: cy + 1, p1: 'N2', p2: 'E0' },
  ];
  const result = [];
  for (const c of corners) {
    const tile = getTile(board, c.x, c.y);
    if (!tile || tile.def.isAbbey) return null;
    const f1 = getFeatureAtWorldPort(tile.def, tile.rot, c.p1);
    const f2 = getFeatureAtWorldPort(tile.def, tile.rot, c.p2);
    if (!f1 || !f2 || f1.type !== 'FIELD' || f2.type !== 'FIELD' || f1.id !== f2.id) {
      return null;
    }
    result.push({ x: c.x, y: c.y, featureId: f1.id });
  }
  return result;
}
