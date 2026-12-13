/**
 * Saboteur Mine Grid, 0°/180° Orientation & Door-Filtered Connectivity BFS
 * Coordinates: +x East, +y South.
 * Start at (0,0), Goals at (8,-2), (8,0), (8,2).
 */

export const MINE_DELTAS = [
  [0, -1], // 0: N
  [1, 0],  // 1: E
  [0, 1],  // 2: S
  [-1, 0], // 3: W
];

export const GOAL_COORDS = [
  { x: 8, y: -2, index: 0 },
  { x: 8, y: 0, index: 1 },
  { x: 8, y: 2, index: 2 },
];

export function mineKey(x, y) {
  return `${x},${y}`;
}

export function parseMineKey(k) {
  const idx = k.indexOf(',');
  return [Number(k.slice(0, idx)), Number(k.slice(idx + 1))];
}

/**
 * Rotate edges [N,E,S,W] by 0° (rot=0) or 180° (rot=2).
 * 90°/270° is strictly forbidden (REQ-SAB-004).
 */
export function getRotatedMineEdges(cardDef, rot) {
  const r = rot === 2 ? 2 : 0;
  if (r === 0) return cardDef.edges.slice();
  return [cardDef.edges[2], cardDef.edges[3], cardDef.edges[0], cardDef.edges[1]];
}

/**
 * Rotate internal tunnel link groups by 0° or 180°.
 */
export function getRotatedMineLinks(cardDef, rot) {
  const r = rot === 2 ? 2 : 0;
  if (r === 0) return cardDef.links.map((g) => g.slice());
  return cardDef.links.map((g) => g.map((e) => (e + 2) % 4));
}

/**
 * Find which internal link group contains `edgeIdx` on a placed/rotated card.
 */
export function getLinkGroupForEdge(cardDef, rot, edgeIdx) {
  const links = getRotatedMineLinks(cardDef, rot);
  for (let i = 0; i < links.length; i++) {
    if (links[i].includes(edgeIdx)) return links[i];
  }
  return null;
}

/**
 * Run BFS from (0,0) Start and all placed LADDER cards across open tunnel links.
 * @param {Map<string, Object>} board
 * @param {{ blockDoor?: 'DOOR_BLUE'|'DOOR_GREEN'|null, includeUnrevealedGoals?: boolean }} opts
 * @returns {Set<string>} set of reachable node keys `"x,y:edgeIdx"`
 */
export function computeReachableNodes(board, opts = {}) {
  const blockDoor = opts.blockDoor || null;
  const visited = new Set();
  const queue = [];

  const seedTile = (tile) => {
    if (!tile || !tile.revealed) return;
    if (blockDoor && tile.def.special === blockDoor) return;
    const edges = getRotatedMineEdges(tile.def, tile.rot);
    for (let e = 0; e < 4; e++) {
      if (edges[e] === 1) {
        const nk = `${tile.x},${tile.y}:${e}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          queue.push({ x: tile.x, y: tile.y, edge: e });
        }
      }
    }
  };

  // Seed Start (0,0) and every revealed LADDER card
  for (const tile of board.values()) {
    if (tile.def.isStart || tile.def.special === 'LADDER') {
      seedTile(tile);
    }
  }

  while (queue.length > 0) {
    const { x, y, edge } = queue.shift();
    const tile = board.get(mineKey(x, y));
    if (!tile || !tile.revealed) continue;
    if (blockDoor && tile.def.special === blockDoor) continue;

    // 1. Traverse internal tunnel link group on the same tile
    const group = getLinkGroupForEdge(tile.def, tile.rot, edge);
    if (group) {
      for (const sameTileEdge of group) {
        const sk = `${x},${y}:${sameTileEdge}`;
        if (!visited.has(sk)) {
          visited.add(sk);
          queue.push({ x, y, edge: sameTileEdge });
        }
      }
    }

    // 2. Step across the orthogonal border to neighbor's opposite edge
    const [dx, dy] = MINE_DELTAS[edge];
    const nx = x + dx;
    const ny = y + dy;
    const nb = board.get(mineKey(nx, ny));
    if (!nb || !nb.revealed) continue;
    if (blockDoor && nb.def.special === blockDoor) continue;

    const oppEdge = (edge + 2) % 4;
    const nbEdges = getRotatedMineEdges(nb.def, nb.rot);
    if (nbEdges[oppEdge] === 1) {
      const nk = `${nx},${ny}:${oppEdge}`;
      if (!visited.has(nk)) {
        visited.add(nk);
        queue.push({ x: nx, y: ny, edge: oppEdge });
      }
    }
  }

  return visited;
}

/**
 * Check if placing (cardDef, x, y, rot) is legal on `board` (REQ-SAB-005).
 */
export function isMinePlacementLegal(board, cardDef, x, y, rot) {
  if (rot !== 0 && rot !== 2) return false;
  if (board.has(mineKey(x, y))) return false;

  const edges = getRotatedMineEdges(cardDef, rot);
  let hasFaceUpNeighbor = false;
  let connectsToReachable = false;

  // Precompute reachable nodes before placement
  const reachable = computeReachableNodes(board);

  for (let e = 0; e < 4; e++) {
    const [dx, dy] = MINE_DELTAS[e];
    const nb = board.get(mineKey(x + dx, y + dy));
    if (!nb) continue;
    // Unrevealed face-down Goal cards do not restrict adjacent edges (REQ-SAB-005.3)
    if (!nb.revealed) continue;

    hasFaceUpNeighbor = true;
    const oppEdge = (e + 2) % 4;
    const nbEdges = getRotatedMineEdges(nb.def, nb.rot);
    if (edges[e] !== nbEdges[oppEdge]) {
      return false;
    }
    if (edges[e] === 1 && reachable.has(`${nb.x},${nb.y}:${oppEdge}`)) {
      connectsToReachable = true;
    }
  }

  if (!hasFaceUpNeighbor) return false;
  if (!connectsToReachable) return false;
  return true;
}

/**
 * Find all legal (x, y, rot) placements for `cardDef` on `board`.
 */
export function getLegalMinePlacements(board, cardDef) {
  const candidates = new Set();
  for (const tile of board.values()) {
    if (!tile.revealed) continue;
    for (const [dx, dy] of MINE_DELTAS) {
      const nx = tile.x + dx;
      const ny = tile.y + dy;
      const k = mineKey(nx, ny);
      if (!board.has(k)) candidates.add(k);
    }
  }

  const results = [];
  for (const k of candidates) {
    const [x, y] = parseMineKey(k);
    for (const rot of [0, 2]) {
      if (isMinePlacementLegal(board, cardDef, x, y, rot)) {
        results.push({ x, y, rot });
      }
    }
  }
  return results;
}

/**
 * Check if any unrevealed Goal card is orthogonally connected to an open tunnel on (x, y).
 * Flips them face-up (orienting 0° or 180° to connect to the entering tunnel).
 * Returns array of flipped goal tiles.
 */
export function checkAndFlipGoals(board, x, y, rot, cardDef) {
  const edges = getRotatedMineEdges(cardDef, rot);
  const flipped = [];

  for (let e = 0; e < 4; e++) {
    if (edges[e] !== 1) continue;
    const [dx, dy] = MINE_DELTAS[e];
    const gx = x + dx;
    const gy = y + dy;
    const goalTile = board.get(mineKey(gx, gy));
    if (!goalTile || !goalTile.def.isGoal || goalTile.revealed) continue;

    const enteringEdge = (e + 2) % 4;
    // Pick 0 or 2 so enteringEdge is open on the goal card
    let chosenRot = 0;
    if (getRotatedMineEdges(goalTile.def, 0)[enteringEdge] !== 1) {
      chosenRot = 2;
    }
    goalTile.rot = chosenRot;
    goalTile.revealed = true;
    flipped.push(goalTile);
  }
  return flipped;
}

/**
 * Evaluate which teams have an unblocked path from Start/Ladders to the Gold Treasure.
 */
export function evaluateTreasurePaths(board) {
  let goldTile = null;
  for (const tile of board.values()) {
    if (tile.def.isGoal && tile.def.goalType === 'GOLD') {
      goldTile = tile;
      break;
    }
  }
  if (!goldTile || !goldTile.revealed) {
    return { blueOpen: false, greenOpen: false, anyOpen: false };
  }

  const isGoldReached = (reachableSet) => {
    const gEdges = getRotatedMineEdges(goldTile.def, goldTile.rot);
    for (let e = 0; e < 4; e++) {
      if (gEdges[e] === 1 && reachableSet.has(`${goldTile.x},${goldTile.y}:${e}`)) {
        return true;
      }
    }
    return false;
  };

  const anyOpen = isGoldReached(computeReachableNodes(board));
  const blueOpen = isGoldReached(computeReachableNodes(board, { blockDoor: 'DOOR_GREEN' }));
  const greenOpen = isGoldReached(computeReachableNodes(board, { blockDoor: 'DOOR_BLUE' }));

  return { blueOpen, greenOpen, anyOpen };
}
