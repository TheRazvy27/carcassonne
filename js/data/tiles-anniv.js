import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * 20th Anniversary Expansion: 15 Tiles
 * 5 ARROW_EXTRA_TURN, 5 ARROW_GLOBAL_PLACE, 5 ARROW_REINFORCE = 15 tiles
 * Exact manifest per SDD-03 §3.8
 */
export const TILES_ANNIV = [
  // --- 5 EXTRA TURN ---
  makeTile({
    id: 'AN-01', set: 'AN', qty: 1, edges: [R, F, R, F], arrowType: 'EXTRA',
    description: 'Road (N-S) + Festive Arrow [Extra Turn]',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], hasArrow: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),
  makeTile({
    id: 'AN-02', set: 'AN', qty: 1, edges: [F, F, R, R], arrowType: 'EXTRA',
    description: 'Curved Road (S-W) + Festive Arrow [Extra Turn]',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], hasArrow: true, anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
  makeTile({
    id: 'AN-03', set: 'AN', qty: 1, edges: [C, F, F, F], arrowType: 'EXTRA',
    description: 'City (N) + Festive Arrow [Extra Turn]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], hasArrow: true, anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.5, 0.68] },
    ],
  }),
  makeTile({
    id: 'AN-04', set: 'AN', qty: 1, edges: [C, F, F, C], arrowType: 'EXTRA',
    description: 'Corner City (N-W) + Festive Arrow [Extra Turn]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasArrow: true, anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  makeTile({
    id: 'AN-05', set: 'AN', qty: 1, edges: [F, F, F, F], arrowType: 'EXTRA',
    description: 'Monastery + Festive Arrow [Extra Turn]',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], hasArrow: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
    ],
  }),

  // --- 5 GLOBAL PLACE ---
  makeTile({
    id: 'AN-06', set: 'AN', qty: 1, edges: [C, R, F, R], arrowType: 'GLOBAL',
    description: 'City (N) + Road (E-W) + Festive Arrow [Global Place]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], hasArrow: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  makeTile({
    id: 'AN-07', set: 'AN', qty: 1, edges: [C, R, R, F], arrowType: 'GLOBAL',
    description: 'City (N) + Curved Road (E-S) + Festive Arrow [Global Place]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], hasArrow: true, anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.65, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.25, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
    ],
  }),
  makeTile({
    id: 'AN-08', set: 'AN', qty: 1, edges: [C, R, R, C], arrowType: 'GLOBAL',
    description: 'Corner City (N-W) + Curved Road (E-S) + Festive Arrow [Global Place]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasArrow: true, anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'AN-09', set: 'AN', qty: 1, edges: [F, R, R, R], arrowType: 'GLOBAL',
    description: '3-Way Road (E, S, W) + Festive Arrow [Global Place]',
    visualHint: 'JUNCTION',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.8, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], hasArrow: true, anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.2, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.5, 0.22] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),
  makeTile({
    id: 'AN-10', set: 'AN', qty: 1, edges: [F, F, R, F], arrowType: 'GLOBAL',
    description: 'Monastery + Road (S) + Festive Arrow [Global Place]',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], hasArrow: true, anchor: [0.5, 0.45] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.22, 0.22] },
    ],
  }),

  // --- 5 REINFORCE ---
  makeTile({
    id: 'AN-11', set: 'AN', qty: 1, edges: [F, C, F, C], arrowType: 'REINFORCE',
    description: 'City (E-W) + Shield + Festive Arrow [Reinforce]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, hasArrow: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  makeTile({
    id: 'AN-12', set: 'AN', qty: 1, edges: [C, C, F, C], arrowType: 'REINFORCE',
    description: '3-Edge City (N-E-W) + Festive Arrow [Reinforce]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasArrow: true, anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),
  makeTile({
    id: 'AN-13', set: 'AN', qty: 1, edges: [C, C, F, F], arrowType: 'REINFORCE',
    description: 'Separate Cities (N, E) + Festive Arrow [Reinforce]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], hasArrow: true, anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.35, 0.65] },
    ],
  }),
  makeTile({
    id: 'AN-14', set: 'AN', qty: 1, edges: [F, F, R, R], arrowType: 'REINFORCE',
    description: 'Curved Road (S-W) + Festive Arrow on NE Field [Reinforce]',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], hasArrow: true, anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
  makeTile({
    id: 'AN-15', set: 'AN', qty: 1, edges: [C, C, R, C], arrowType: 'REINFORCE',
    description: '3-Edge City (N-E-W) + Road (S) + Festive Arrow [Reinforce]',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], hasArrow: true, anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),
];
