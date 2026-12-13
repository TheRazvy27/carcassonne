import { makeTile, C, R, F, A } from './tile-helpers.js';

/**
 * Abbey & Mayor Expansion: 12 Draw Tiles + Abbey Reserve Tile
 * Exact manifest per SDD-03 §3.7
 */
export const TILES_AM = [
  makeTile({
    id: 'AM-01', set: 'AM', qty: 1, edges: [C, C, C, C],
    description: 'Full City + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.5] },
    ],
  }),
  makeTile({
    id: 'AM-02', set: 'AM', qty: 1, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Shield + Road (S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),
  makeTile({
    id: 'AM-03', set: 'AM', qty: 1, edges: [C, C, F, C],
    description: 'Corner City (N-W) + Shield + Separate City (E)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.28, 0.28] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0', 'c1'], anchor: [0.55, 0.78] },
    ],
  }),
  makeTile({
    id: 'AM-04', set: 'AM', qty: 1, edges: [R, C, R, C],
    description: 'City (E-W) + Road Stubs (N, S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['N1'], anchor: [0.5, 0.16] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['N0'], adjacentCities: ['c0'], anchor: [0.2, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['N2'], adjacentCities: ['c0'], anchor: [0.8, 0.16] },
      { id: 'f2', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.84] },
      { id: 'f3', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.84] },
    ],
  }),
  makeTile({
    id: 'AM-05', set: 'AM', qty: 1, edges: [C, F, R, F],
    description: 'City (N) + Monastery + Road (S)',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.52] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.85] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.72] },
    ],
  }),
  makeTile({
    id: 'AM-06', set: 'AM', qty: 1, edges: [F, R, R, F],
    description: 'Monastery + Curved Road (E-S)',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.36, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.72] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'AM-07', set: 'AM', qty: 1, edges: [R, R, R, R],
    description: 'Double Curved Roads (N-W, E-S)',
    visualHint: 'DOUBLE_CURVE',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'W1'], anchor: [0.32, 0.32] },
      { id: 'r1', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'W2'], adjacentCities: [], anchor: [0.16, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['N2', 'E0', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.5] },
      { id: 'f2', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'AM-08', set: 'AM', qty: 1, edges: [C, R, R, R],
    description: 'City (N) + 3-Way Road (E, S, W)',
    visualHint: 'JUNCTION',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.8, 0.54] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.2, 0.54] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.36] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),
  makeTile({
    id: 'AM-09', set: 'AM', qty: 1, edges: [C, R, C, R],
    description: 'Separate Cities (N, S) + Road (E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.34] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'W0'], adjacentCities: ['c1'], anchor: [0.22, 0.66] },
    ],
  }),
  makeTile({
    id: 'AM-10', set: 'AM', qty: 1, edges: [C, R, R, F],
    description: 'City (N) + Curved Road (E-S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.65, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.25, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
    ],
  }),
  makeTile({
    id: 'AM-11', set: 'AM', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'AM-12', set: 'AM', qty: 1, edges: [F, F, F, F],
    description: 'Open Meadow (All-Field Hub)',
    features: [
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.5, 0.5] },
    ],
  }),
];

/** Abbey reserve tile (1 per player, fits 4-sided hole) */
export const TILE_ABBEY = makeTile({
  id: 'AM-ABBEY', set: 'AM', qty: 1, isAbbey: true, edges: [A, A, A, A],
  description: 'Abbey Reserve Tile (Monastery, universal edges)',
  features: [
    { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.5] },
  ],
});
