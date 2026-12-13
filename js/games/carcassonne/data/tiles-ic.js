import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * Inns & Cathedrals Expansion: 18 Tiles
 * Exact manifest per SDD-03 §3.3
 */
export const TILES_IC = [
  // IC-01 (2): 4-edge connected city C(N-E-S-W) + Cathedral
  makeTile({
    id: 'IC-01', set: 'IC', qty: 2, edges: [C, C, C, C],
    description: 'Cathedral (4-Edge City)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], hasCathedral: true, anchor: [0.5, 0.5] },
    ],
  }),

  // IC-02 (1): Straight road R(N-S) + Inn
  makeTile({
    id: 'IC-02', set: 'IC', qty: 1, edges: [R, F, R, F],
    description: 'Straight Road (N-S) + Inn',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], hasInn: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),

  // IC-03 (1): Curved road R(E-S) + Inn
  makeTile({
    id: 'IC-03', set: 'IC', qty: 1, edges: [F, R, R, F],
    description: 'Curved Road (E-S) + Inn',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], hasInn: true, anchor: [0.62, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.28, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
    ],
  }),

  // IC-04 (1): 3-way road junction R(E), R(S), R(W)@J + Inn on R(S)
  makeTile({
    id: 'IC-04', set: 'IC', qty: 1, edges: [F, R, R, R],
    description: '3-Way Road Junction + Inn (S)',
    visualHint: 'JUNCTION',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.8, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], hasInn: true, anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.2, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.5, 0.22] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // IC-05 (1): City (N) + straight road R(E-W) + Inn
  makeTile({
    id: 'IC-05', set: 'IC', qty: 1, edges: [C, R, F, R],
    description: 'City (N) + Road (E-W) + Inn',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], hasInn: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),

  // IC-06 (1): Corner City (N-W) + Curved Road (E-S) + Shield + Inn
  makeTile({
    id: 'IC-06', set: 'IC', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Shield + Curved Road (E-S) + Inn',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], hasInn: true, anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // IC-07 (1): 3-edge city C(N-E-W) + Road (S) + Shield + Inn
  makeTile({
    id: 'IC-07', set: 'IC', qty: 1, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Shield + Road (S) + Inn',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], hasInn: true, anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),

  // IC-08 (1): Monastery + 1-edge city C(N), no roads
  makeTile({
    id: 'IC-08', set: 'IC', qty: 1, edges: [C, F, F, F],
    description: 'Monastery + City (N)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.58] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.72] },
    ],
  }),

  // IC-09 (1): 2-edge connected city C(N-S) + 2 road stubs R(E)@C, R(W)@C
  makeTile({
    id: 'IC-09', set: 'IC', qty: 1, edges: [C, R, C, R],
    description: 'City (N-S) + Road Stubs (E, W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'S0', 'S1', 'S2'], anchor: [0.5, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.85, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['W1'], anchor: [0.15, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0'], adjacentCities: ['c0'], anchor: [0.85, 0.25] },
      { id: 'f1', type: 'FIELD', ports: ['E2'], adjacentCities: ['c0'], anchor: [0.85, 0.75] },
      { id: 'f2', type: 'FIELD', ports: ['W2'], adjacentCities: ['c0'], anchor: [0.15, 0.25] },
      { id: 'f3', type: 'FIELD', ports: ['W0'], adjacentCities: ['c0'], anchor: [0.15, 0.75] },
    ],
  }),

  // IC-10 (1): 3 separate 1-edge cities C(N), C(E), C(W); 1 central field
  makeTile({
    id: 'IC-10', set: 'IC', qty: 1, edges: [C, C, F, C],
    description: '3 Separate Cities (N, E, W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'c2', type: 'CITY', ports: ['W0', 'W1', 'W2'], anchor: [0.16, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0', 'c1', 'c2'], anchor: [0.5, 0.65] },
    ],
  }),

  // IC-11 (1): 2-edge connected city C(N-W) + 1 separate city C(E)
  makeTile({
    id: 'IC-11', set: 'IC', qty: 1, edges: [C, C, F, C],
    description: 'Corner City (N-W) + Separate City (E)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0', 'c1'], anchor: [0.55, 0.75] },
    ],
  }),

  // IC-12 (1): 2 separate opposite cities C(N), C(S) + straight road R(E-W)
  makeTile({
    id: 'IC-12', set: 'IC', qty: 1, edges: [C, R, C, R],
    description: 'Separate Cities (N, S) + Road (E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.34] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'W0'], adjacentCities: ['c1'], anchor: [0.22, 0.66] },
    ],
  }),

  // IC-13 (1): Double curved roads R(N-W) and R(E-S) (do NOT connect)
  makeTile({
    id: 'IC-13', set: 'IC', qty: 1, edges: [R, R, R, R],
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

  // IC-14 (1): 2-edge connected city C(E-W) + Shield
  makeTile({
    id: 'IC-14', set: 'IC', qty: 1, edges: [F, C, F, C],
    description: 'Bridge City (E-W) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),

  // IC-15 (1): 2 separate adjacent cities C(N), C(E) + curved road R(S-W)
  makeTile({
    id: 'IC-15', set: 'IC', qty: 1, edges: [C, C, R, R],
    description: 'Separate Cities (N, E) + Curved Road (S-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.35, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.52, 0.48] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),

  // IC-16 (1): Monastery + curved road R(S-W) passing beside it
  makeTile({
    id: 'IC-16', set: 'IC', qty: 1, edges: [F, F, R, R],
    description: 'Monastery + Curved Road (S-W)',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.62, 0.34] },
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.32, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.22, 0.22] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.16, 0.84] },
    ],
  }),

  // IC-17 (1): 2-edge connected city C(N-W) + separate city C(E) + road R(S)@C
  makeTile({
    id: 'IC-17', set: 'IC', qty: 1, edges: [C, C, R, C],
    description: 'Corner City (N-W) + City (E) + Road (S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0', 'c1'], anchor: [0.72, 0.84] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0', 'c1'], anchor: [0.28, 0.84] },
    ],
  }),
];
