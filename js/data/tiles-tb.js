import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * Traders & Builders Expansion: 24 Tiles
 * 9 Wine, 6 Grain, 5 Cloth, 4 Plain = 24 tiles
 * Exact manifest per SDD-03 §3.4
 */
export const TILES_TB = [
  // TB-01 (1): 4-edge city + Wine
  makeTile({
    id: 'TB-01', set: 'TB', qty: 1, edges: [C, C, C, C],
    description: 'Full City + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.5, 0.5] },
    ],
  }),
  // TB-02 (1): 3-edge city C(N-E-W) + Wine
  makeTile({
    id: 'TB-02', set: 'TB', qty: 1, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),
  // TB-03 (1): 3-edge city C(N-E-W) + Road (S) + Wine
  makeTile({
    id: 'TB-03', set: 'TB', qty: 1, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Road (S) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),
  // TB-04 (2): Corner City (N-W) + Wine
  makeTile({
    id: 'TB-04', set: 'TB', qty: 2, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  // TB-05 (1): Corner City (N-W) + Curved Road (E-S) + Wine
  makeTile({
    id: 'TB-05', set: 'TB', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  // TB-06 (1): City (E-W) + Wine
  makeTile({
    id: 'TB-06', set: 'TB', qty: 1, edges: [F, C, F, C],
    description: 'City (E-W) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  // TB-07 (1): City (N) + Road (E-W) + Wine
  makeTile({
    id: 'TB-07', set: 'TB', qty: 1, edges: [C, R, F, R],
    description: 'City (N) + Road (E-W) + Wine',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], tradeGood: 'WINE', anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  // TB-08 (1): Connected C(N-W) + separate C(E) + Wine in C(N-W)
  makeTile({
    id: 'TB-08', set: 'TB', qty: 1, edges: [C, C, F, C],
    description: 'Corner City (N-W) + Wine + Separate City (E)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'WINE', anchor: [0.28, 0.28] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0', 'c1'], anchor: [0.55, 0.75] },
    ],
  }),

  // TB-09 (1): 3-edge city C(N-E-W) + Grain
  makeTile({
    id: 'TB-09', set: 'TB', qty: 1, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W) + Grain',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'GRAIN', anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),
  // TB-10 (1): 3-edge city C(N-E-W) + Road (S) + Grain
  makeTile({
    id: 'TB-10', set: 'TB', qty: 1, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Road (S) + Grain',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'GRAIN', anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),
  // TB-11 (1): Corner City (N-W) + Grain
  makeTile({
    id: 'TB-11', set: 'TB', qty: 1, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Grain',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'GRAIN', anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  // TB-12 (1): Corner City (N-W) + Curved Road (E-S) + Grain
  makeTile({
    id: 'TB-12', set: 'TB', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S) + Grain',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'GRAIN', anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  // TB-13 (1): City (E-W) + Grain
  makeTile({
    id: 'TB-13', set: 'TB', qty: 1, edges: [F, C, F, C],
    description: 'City (E-W) + Grain',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'GRAIN', anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  // TB-14 (1): City (N) + 3-way road (E, S, W) + Grain
  makeTile({
    id: 'TB-14', set: 'TB', qty: 1, edges: [C, R, R, R],
    description: 'City (N) + 3-Way Road + Grain',
    visualHint: 'JUNCTION',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], tradeGood: 'GRAIN', anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.8, 0.54] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.2, 0.54] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.36] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // TB-15 (1): 3-edge city C(N-E-W) + Cloth
  makeTile({
    id: 'TB-15', set: 'TB', qty: 1, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W) + Cloth',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'CLOTH', anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),
  // TB-16 (1): Corner City (N-W) + Cloth
  makeTile({
    id: 'TB-16', set: 'TB', qty: 1, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Cloth',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'CLOTH', anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  // TB-17 (1): Corner City (N-W) + Curved Road (E-S) + Cloth
  makeTile({
    id: 'TB-17', set: 'TB', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S) + Cloth',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], tradeGood: 'CLOTH', anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  // TB-18 (1): City (E-W) + Cloth
  makeTile({
    id: 'TB-18', set: 'TB', qty: 1, edges: [F, C, F, C],
    description: 'City (E-W) + Cloth',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], tradeGood: 'CLOTH', anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  // TB-19 (1): City (N) + Curved Road (E-S) + Cloth
  makeTile({
    id: 'TB-19', set: 'TB', qty: 1, edges: [C, R, R, F],
    description: 'City (N) + Curved Road (E-S) + Cloth',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], tradeGood: 'CLOTH', anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.65, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.25, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
    ],
  }),

  // TB-20 (1): Road Overpass R(N-S) crosses over R(E-W) (2 separate roads)
  makeTile({
    id: 'TB-20', set: 'TB', qty: 1, edges: [R, R, R, R],
    description: 'Road Overpass (N-S over E-W)',
    visualHint: 'OVERPASS',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.22, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['N2', 'E0'], adjacentCities: [], anchor: [0.8, 0.2] },
      { id: 'f2', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f3', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // TB-21 (1): Monastery + curved road R(E-S)
  makeTile({
    id: 'TB-21', set: 'TB', qty: 1, edges: [F, R, R, F],
    description: 'Monastery + Curved Road (E-S)',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.36, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.72] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // TB-22 (1): City (N) + Monastery + Road (S)@M
  makeTile({
    id: 'TB-22', set: 'TB', qty: 1, edges: [C, F, R, F],
    description: 'City (N) + Monastery + Road (S)',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.52] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.85] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.72] },
    ],
  }),

  // TB-23 (1): Monastery + 3-way road junction R(E), R(S), R(W)@M
  makeTile({
    id: 'TB-23', set: 'TB', qty: 1, edges: [F, R, R, R],
    description: 'Monastery + 3-Way Road (E, S, W)',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.44] },
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.82, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.18, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.22, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
];
