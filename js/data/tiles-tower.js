import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * The Tower Expansion: 18 Tiles
 * Every tile contains 1 Tower Foundation ([Tower]).
 * Exact manifest per SDD-03 §3.6
 */
export const TILES_TOWER = [
  makeTile({
    id: 'TW-01', set: 'TW', qty: 2, edges: [R, F, R, F], hasTower: true,
    description: 'Straight Road (N-S) + Tower Foundation',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.2] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.18, 0.5] },
    ],
  }),
  makeTile({
    id: 'TW-02', set: 'TW', qty: 2, edges: [F, F, R, R], hasTower: true,
    description: 'Curved Road (S-W) + Tower Foundation',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.35, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.75, 0.25] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.16, 0.84] },
    ],
  }),
  makeTile({
    id: 'TW-03', set: 'TW', qty: 1, edges: [F, R, R, R], hasTower: true,
    description: '3-Way Road (E, S, W) + Tower Foundation',
    visualHint: 'JUNCTION',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.82, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.18, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.5, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),
  makeTile({
    id: 'TW-04', set: 'TW', qty: 1, edges: [R, R, R, R], hasTower: true,
    description: '4-Way Road + Tower Foundation',
    visualHint: 'JUNCTION',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1'], anchor: [0.5, 0.18] },
      { id: 'r1', type: 'ROAD', ports: ['E1'], anchor: [0.82, 0.5] },
      { id: 'r2', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r3', type: 'ROAD', ports: ['W1'], anchor: [0.18, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['N2', 'E0'], adjacentCities: [], anchor: [0.8, 0.2] },
      { id: 'f2', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f3', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),
  makeTile({
    id: 'TW-05', set: 'TW', qty: 2, edges: [C, F, F, F], hasTower: true,
    description: 'City (N) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.24, 0.72] },
    ],
  }),
  makeTile({
    id: 'TW-06', set: 'TW', qty: 2, edges: [C, R, F, R], hasTower: true,
    description: 'City (N) + Road (E-W) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.22, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.8] },
    ],
  }),
  makeTile({
    id: 'TW-07', set: 'TW', qty: 1, edges: [C, R, R, F], hasTower: true,
    description: 'City (N) + Curved Road (E-S) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.62] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'TW-08', set: 'TW', qty: 1, edges: [C, F, R, R], hasTower: true,
    description: 'City (N) + Curved Road (S-W) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.32, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: ['c0'], anchor: [0.78, 0.62] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.16, 0.84] },
    ],
  }),
  makeTile({
    id: 'TW-09', set: 'TW', qty: 1, edges: [C, F, C, F], hasTower: true,
    description: 'Separate Cities (N, S) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.2, 0.5] },
    ],
  }),
  makeTile({
    id: 'TW-10', set: 'TW', qty: 1, edges: [C, C, F, F], hasTower: true,
    description: 'Separate Cities (N, E) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.25, 0.75] },
    ],
  }),
  makeTile({
    id: 'TW-11', set: 'TW', qty: 1, edges: [C, F, F, C], hasTower: true,
    description: 'Corner City (N-W) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.75, 0.75] },
    ],
  }),
  makeTile({
    id: 'TW-12', set: 'TW', qty: 1, edges: [C, R, R, C], hasTower: true,
    description: 'Corner City (N-W) + Curved Road (E-S) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.54, 0.54] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'TW-13', set: 'TW', qty: 1, edges: [F, C, F, C], hasTower: true,
    description: 'City (E-W) + Shield + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  makeTile({
    id: 'TW-14', set: 'TW', qty: 1, edges: [C, C, F, C], hasTower: true,
    description: '3-Edge City (N-E-W) + Tower Foundation',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.36] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.25, 0.86] },
    ],
  }),
];
