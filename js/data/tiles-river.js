import { makeTile, C, R, F, W } from './tile-helpers.js';

/**
 * The River Expansion: 12 Tiles
 * Exact manifest per SDD-03 §3.2
 */
export const TILES_RIVER = [
  // RIV-01 (1): River Spring W(S); 1 field around source
  makeTile({
    id: 'RIV-01', set: 'RIV', qty: 1, isRiverStart: true, edges: [F, F, W, F],
    description: 'River Spring (S)',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['S1'], anchor: [0.5, 0.6] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.25, 0.25] },
    ],
  }),

  // RIV-02 (1): River Lake W(N); 1 field around lake
  makeTile({
    id: 'RIV-02', set: 'RIV', qty: 1, isRiverEnd: true, edges: [W, F, F, F],
    description: 'River Lake (N)',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['N1'], anchor: [0.5, 0.45] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.75, 0.75] },
    ],
  }),

  // RIV-03 (2): Straight river W(N-S); 2 fields (E, W)
  makeTile({
    id: 'RIV-03', set: 'RIV', qty: 2, edges: [W, F, W, F],
    description: 'Straight River (N-S)',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),

  // RIV-04 (2): Curved river W(S-W); 2 fields
  makeTile({
    id: 'RIV-04', set: 'RIV', qty: 2, edges: [F, F, W, W],
    description: 'Curved River (S-W)',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),

  // RIV-05 (1): Straight river W(N-S) + straight road bridge R(E-W); 4 fields
  makeTile({
    id: 'RIV-05', set: 'RIV', qty: 1, edges: [W, R, W, R],
    description: 'River Bridge: River (N-S) + Road (E-W)',
    visualHint: 'BRIDGE',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.2, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['N2', 'E0'], adjacentCities: [], anchor: [0.8, 0.2] },
      { id: 'f2', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f3', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // RIV-06 (1): Straight river W(E-W) + Monastery on N bank + road R(S)@M (crossing river via bridge/bank)
  makeTile({
    id: 'RIV-06', set: 'RIV', qty: 1, edges: [F, W, R, W],
    description: 'River (E-W) + Monastery + Road (S)',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['E1', 'W1'], anchor: [0.5, 0.55] },
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.26] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.2, 0.22] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.82] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.82] },
    ],
  }),

  // RIV-07 (1): Straight river W(E-W) + 2 separate opposite cities C(N), C(S)
  makeTile({
    id: 'RIV-07', set: 'RIV', qty: 1, edges: [C, W, C, W],
    description: 'River (E-W) + Separate Cities (N, S)',
    features: [
      { id: 'w0', type: 'RIVER', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.34] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'W0'], adjacentCities: ['c1'], anchor: [0.22, 0.66] },
    ],
  }),

  // RIV-08 (1): Curved river W(E-S) + 2-edge connected city C(N-W)
  makeTile({
    id: 'RIV-08', set: 'RIV', qty: 1, edges: [C, W, W, C],
    description: 'Curved River (E-S) + Corner City (N-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'w0', type: 'RIVER', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.54, 0.54] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // RIV-09 (1): Straight river W(E-W) + 1-edge city C(N) + road R(S)@C over bridge
  makeTile({
    id: 'RIV-09', set: 'RIV', qty: 1, edges: [C, W, R, W],
    description: 'River (E-W) + City (N) + Bridge Road (S)',
    visualHint: 'BRIDGE',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'w0', type: 'RIVER', ports: ['E1', 'W1'], anchor: [0.22, 0.5] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.34] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // RIV-10 (1): Curved river W(S-W) + curved road R(N-E)
  makeTile({
    id: 'RIV-10', set: 'RIV', qty: 1, edges: [R, R, W, W],
    description: 'Curved River (S-W) + Curved Road (N-E)',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'E1'], anchor: [0.65, 0.35] },
      { id: 'w0', type: 'RIVER', ports: ['S1', 'W1'], anchor: [0.35, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0'], adjacentCities: [], anchor: [0.84, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.5, 0.5] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.16, 0.84] },
    ],
  }),
];
