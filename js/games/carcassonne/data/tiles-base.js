import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * Base Game: 72 Tiles (Types A-X)
 * Exact manifest per SDD-03 §3.1
 */
export const TILES_BASE = [
  // BASE-A (2): Monastery + R(S)@M; 1 surrounding field
  makeTile({
    id: 'BASE-A', set: 'BASE', qty: 2, edges: [F, F, R, F],
    description: 'Monastery with Road (S)',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.45] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.22, 0.22] },
    ],
  }),

  // BASE-B (4): Monastery, no roads; 1 surrounding field
  makeTile({
    id: 'BASE-B', set: 'BASE', qty: 4, edges: [F, F, F, F],
    description: 'Monastery',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
    ],
  }),

  // BASE-C (1): 4-edge connected city C(N-E-S-W) + Shield
  makeTile({
    id: 'BASE-C', set: 'BASE', qty: 1, edges: [C, C, C, C],
    description: 'Full City + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.5] },
    ],
  }),

  // BASE-D (4: 1 Start + 2 Plain + 1 Garden): City (N) + straight road R(E-W)
  makeTile({
    id: 'BASE-D', set: 'BASE', qty: 1, isStart: true, edges: [C, R, F, R],
    description: 'Starting Tile: City (N) + Road (E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  makeTile({
    id: 'BASE-D2', set: 'BASE', qty: 2, edges: [C, R, F, R],
    description: 'City (N) + Road (E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  makeTile({
    id: 'BASE-D-G', set: 'BASE', qty: 1, edges: [C, R, F, R],
    description: 'City (N) + Road (E-W) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.22, 0.8] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.68, 0.76] },
    ],
  }),

  // BASE-E (5: 4 Plain + 1 Garden): 1-edge city C(N); 1 field
  makeTile({
    id: 'BASE-E', set: 'BASE', qty: 4, edges: [C, F, F, F],
    description: 'City (N)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.18] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.5, 0.65] },
    ],
  }),
  makeTile({
    id: 'BASE-E-G', set: 'BASE', qty: 1, edges: [C, F, F, F],
    description: 'City (N) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.18] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.24, 0.68] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.68, 0.68] },
    ],
  }),

  // BASE-F (2): 2-edge connected city opposite C(E-W) + Shield; 2 fields (N, S)
  makeTile({
    id: 'BASE-F', set: 'BASE', qty: 2, edges: [F, C, F, C],
    description: 'City (E-W) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),

  // BASE-G (1): 2-edge connected city opposite C(E-W); 2 fields (N, S)
  makeTile({
    id: 'BASE-G', set: 'BASE', qty: 1, edges: [F, C, F, C],
    description: 'City (E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),

  // BASE-H (3: 2 Plain + 1 Garden): 2 separate opposite cities C(N), C(S); 1 connecting field
  makeTile({
    id: 'BASE-H', set: 'BASE', qty: 2, edges: [C, F, C, F],
    description: 'Separate Cities (N, S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.5, 0.5] },
    ],
  }),
  makeTile({
    id: 'BASE-H-G', set: 'BASE', qty: 1, edges: [C, F, C, F],
    description: 'Separate Cities (N, S) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['S0', 'S1', 'S2'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.22, 0.5] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.68, 0.5] },
    ],
  }),

  // BASE-I (2: 1 Plain + 1 Garden): 2 separate adjacent cities C(N), C(E); 1 field
  makeTile({
    id: 'BASE-I', set: 'BASE', qty: 1, edges: [C, C, F, F],
    description: 'Separate Cities (N, E)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.35, 0.65] },
    ],
  }),
  makeTile({
    id: 'BASE-I-G', set: 'BASE', qty: 1, edges: [C, C, F, F],
    description: 'Separate Cities (N, E) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'c1', type: 'CITY', ports: ['E0', 'E1', 'E2'], anchor: [0.84, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0', 'c1'], anchor: [0.22, 0.72] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.46, 0.56] },
    ],
  }),

  // BASE-J (3: 2 Plain + 1 Garden): City (N) + curved road R(E-S)
  makeTile({
    id: 'BASE-J', set: 'BASE', qty: 2, edges: [C, R, R, F],
    description: 'City (N) + Curved Road (E-S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.65, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.25, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
    ],
  }),
  makeTile({
    id: 'BASE-J-G', set: 'BASE', qty: 1, edges: [C, R, R, F],
    description: 'City (N) + Curved Road (E-S) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.65, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.18, 0.78] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.82, 0.82] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.28, 0.56] },
    ],
  }),

  // BASE-K (3): City (N) + curved road R(S-W)
  makeTile({
    id: 'BASE-K', set: 'BASE', qty: 3, edges: [C, F, R, R],
    description: 'City (N) + Curved Road (S-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.35, 0.65] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: ['c0'], anchor: [0.75, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),

  // BASE-L (3): City (N) + 3-way road junction R(E), R(S), R(W)@J
  makeTile({
    id: 'BASE-L', set: 'BASE', qty: 3, edges: [C, R, R, R],
    description: 'City (N) + 3-Way Road Junction (E, S, W)',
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

  // BASE-M (2): Connected City (N-W) + Shield
  makeTile({
    id: 'BASE-M', set: 'BASE', qty: 2, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),

  // BASE-N (3: 2 Plain + 1 Garden): Connected City (N-W)
  makeTile({
    id: 'BASE-N', set: 'BASE', qty: 2, edges: [C, F, F, C],
    description: 'Corner City (N-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  makeTile({
    id: 'BASE-N-G', set: 'BASE', qty: 1, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Garden',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.8, 0.35] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.68, 0.72] },
    ],
  }),

  // BASE-O (2): Connected City (N-W) + Curved Road (E-S) + Shield
  makeTile({
    id: 'BASE-O', set: 'BASE', qty: 2, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // BASE-P (3): Connected City (N-W) + Curved Road (E-S)
  makeTile({
    id: 'BASE-P', set: 'BASE', qty: 3, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // BASE-Q (1): 3-edge connected city C(N-E-W) + Shield; 1 small S field
  makeTile({
    id: 'BASE-Q', set: 'BASE', qty: 1, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),

  // BASE-R (3): 3-edge connected city C(N-E-W); 1 small S field
  makeTile({
    id: 'BASE-R', set: 'BASE', qty: 3, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),

  // BASE-S (2): 3-edge connected city C(N-E-W) + road R(S)@C + Shield; 2 fields (SE, SW)
  makeTile({
    id: 'BASE-S', set: 'BASE', qty: 2, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Road (S) + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasShield: true, anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),

  // BASE-T (1): 3-edge connected city C(N-E-W) + road R(S)@C; 2 fields (SE, SW)
  makeTile({
    id: 'BASE-T', set: 'BASE', qty: 1, edges: [C, C, R, C],
    description: '3-Edge City (N-E-W) + Road (S)',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.36] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.84] },
      { id: 'f0', type: 'FIELD', ports: ['S0'], adjacentCities: ['c0'], anchor: [0.8, 0.86] },
      { id: 'f1', type: 'FIELD', ports: ['S2'], adjacentCities: ['c0'], anchor: [0.2, 0.86] },
    ],
  }),

  // BASE-U (8: 7 Plain + 1 Garden): Straight road R(N-S); 2 fields (E, W)
  makeTile({
    id: 'BASE-U', set: 'BASE', qty: 7, edges: [R, F, R, F],
    description: 'Straight Road (N-S)',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),
  makeTile({
    id: 'BASE-U-G', set: 'BASE', qty: 1, edges: [R, F, R, F],
    description: 'Straight Road (N-S) + Garden',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.24] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.76, 0.62] },
    ],
  }),

  // BASE-V (9: 8 Plain + 1 Garden): Curved road R(S-W); 2 fields (inner SW, outer NE)
  makeTile({
    id: 'BASE-V', set: 'BASE', qty: 8, edges: [F, F, R, R],
    description: 'Curved Road (S-W)',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
  makeTile({
    id: 'BASE-V-G', set: 'BASE', qty: 1, edges: [F, F, R, R],
    description: 'Curved Road (S-W) + Garden',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.24, 0.24] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
      { id: 'g0', type: 'GARDEN', ports: [], anchor: [0.7, 0.34] },
    ],
  }),

  // BASE-W (4): 3-way road junction R(E), R(S), R(W)@J; 3 fields
  makeTile({
    id: 'BASE-W', set: 'BASE', qty: 4, edges: [F, R, R, R],
    description: '3-Way Road Junction (E, S, W)',
    visualHint: 'JUNCTION',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1'], anchor: [0.8, 0.5] },
      { id: 'r1', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'r2', type: 'ROAD', ports: ['W1'], anchor: [0.2, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.5, 0.22] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.8] },
      { id: 'f2', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.2, 0.8] },
    ],
  }),

  // BASE-X (1): 4-way road junction R(N), R(E), R(S), R(W)@J; 4 fields
  makeTile({
    id: 'BASE-X', set: 'BASE', qty: 1, edges: [R, R, R, R],
    description: '4-Way Road Junction',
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
];
