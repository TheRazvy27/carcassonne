/**
 * Tile definition helpers, 12-port constants, and rotation utilities.
 * Edges: 0 = N, 1 = E, 2 = S, 3 = W
 * Ports: N0,N1,N2, E0,E1,E2, S0,S1,S2, W0,W1,W2 (clockwise)
 */

export const EDGES = ['N', 'E', 'S', 'W'];
export const PORTS = [
  'N0', 'N1', 'N2',
  'E0', 'E1', 'E2',
  'S0', 'S1', 'S2',
  'W0', 'W1', 'W2',
];

export const PORT_INDEX = Object.fromEntries(PORTS.map((p, i) => [p, i]));

/** Edge index for each port */
export const PORT_EDGE = {
  N0: 0, N1: 0, N2: 0,
  E0: 1, E1: 1, E2: 1,
  S0: 2, S1: 2, S2: 2,
  W0: 3, W1: 3, W2: 3,
};

/**
 * Opposite port across a shared edge:
 * A.N0 <-> B.S2, A.N1 <-> B.S1, A.N2 <-> B.S0, etc.
 */
export const OPPOSITE_PORT = {
  N0: 'S2', N1: 'S1', N2: 'S0',
  S0: 'N2', S1: 'N1', S2: 'N0',
  E0: 'W2', E1: 'W1', E2: 'W0',
  W0: 'E2', W1: 'E1', W2: 'E0',
};

/** Neighbor offset [dx, dy] for each edge 0=N, 1=E, 2=S, 3=W (+x East, +y South) */
export const EDGE_DELTA = [
  [0, -1], // N
  [1, 0],  // E
  [0, 1],  // S
  [-1, 0], // W
];

/**
 * Rotate a port clockwise by `rot` (0..3) steps of 90°.
 * @param {string} port
 * @param {number} rot
 * @returns {string}
 */
export function rotatePort(port, rot) {
  const r = ((rot % 4) + 4) % 4;
  if (r === 0) return port;
  const idx = PORT_INDEX[port];
  return PORTS[(idx + r * 3) % 12];
}

/**
 * Unrotate a world port back to local tile port for rotation `rot`.
 * @param {string} worldPort
 * @param {number} rot
 * @returns {string}
 */
export function unrotatePort(worldPort, rot) {
  return rotatePort(worldPort, (4 - (rot % 4)) % 4);
}

/**
 * Rotate edges array [N, E, S, W] clockwise by `rot` (0..3).
 * @param {string[]} edges
 * @param {number} rot
 * @returns {string[]}
 */
export function rotateEdges(edges, rot) {
  const r = ((rot % 4) + 4) % 4;
  if (r === 0) return edges.slice();
  return [
    edges[(4 - r) % 4],
    edges[(5 - r) % 4],
    edges[(6 - r) % 4],
    edges[(7 - r) % 4],
  ];
}

/**
 * Rotate normalized [nx, ny] anchor in [0, 1]^2 clockwise by `rot`.
 * @param {[number, number]} anchor
 * @param {number} rot
 * @returns {[number, number]}
 */
export function rotateAnchor(anchor, rot) {
  const r = ((rot % 4) + 4) % 4;
  const [x, y] = anchor;
  if (r === 0) return [x, y];
  if (r === 1) return [1 - y, x];
  if (r === 2) return [1 - x, 1 - y];
  return [y, 1 - x];
}

/**
 * Build an immutable TileDef object.
 * @param {Object} spec
 */
export function makeTile(spec) {
  const features = spec.features.map((f, idx) => ({
    id: f.id || `f${idx}`,
    type: f.type,
    ports: Object.freeze((f.ports || []).slice()),
    adjacentCities: Object.freeze((f.adjacentCities || []).slice()),
    hasShield: Boolean(f.hasShield),
    hasCathedral: Boolean(f.hasCathedral),
    hasInn: Boolean(f.hasInn),
    tradeGood: f.tradeGood || null,
    hasPrincess: Boolean(f.hasPrincess),
    hasArrow: Boolean(f.hasArrow),
    anchor: Object.freeze(f.anchor || [0.5, 0.5]),
  }));

  return Object.freeze({
    id: spec.id,
    set: spec.set,
    qty: spec.qty ?? 1,
    edges: Object.freeze(spec.edges.slice()), // ['CITY'|'ROAD'|'FIELD'|'RIVER'|'ABBEY', ...]
    features: Object.freeze(features),
    isStart: Boolean(spec.isStart),
    isRiverStart: Boolean(spec.isRiverStart),
    isRiverEnd: Boolean(spec.isRiverEnd),
    hasVolcano: Boolean(spec.hasVolcano),
    hasDragon: Boolean(spec.hasDragon),
    hasPortal: Boolean(spec.hasPortal),
    hasTower: Boolean(spec.hasTower),
    isAbbey: Boolean(spec.isAbbey),
    arrowType: spec.arrowType || null, // null | 'EXTRA' | 'GLOBAL' | 'REINFORCE'
    description: spec.description || '',
    /** Visual hint for procedural shader (e.g. 'DOUBLE_CURVE', 'OVERPASS', 'JUNCTION', 'MONASTERY_ROAD') */
    visualHint: spec.visualHint || null,
  });
}

/** Expand a tile catalog array by `qty` into individual tile instances (with unique instance index if needed, keeping def reference). */
export function expandCatalog(catalog) {
  const out = [];
  for (const def of catalog) {
    for (let i = 0; i < def.qty; i++) {
      out.push(def);
    }
  }
  return out;
}

export const C = 'CITY';
export const R = 'ROAD';
export const F = 'FIELD';
export const W = 'RIVER';
export const A = 'ABBEY';
