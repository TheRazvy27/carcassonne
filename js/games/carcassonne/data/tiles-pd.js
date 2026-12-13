import { makeTile, C, R, F } from './tile-helpers.js';

/**
 * The Princess & the Dragon Expansion: 30 Tiles
 * 6 Volcano, 12 Dragon, 6 Magic Portal, 6 Princess = 30 tiles
 * Exact manifest per SDD-03 §3.5
 */
export const TILES_PD = [
  // --- 6 Volcano Tiles ---
  makeTile({
    id: 'PD-01', set: 'PD', qty: 1, edges: [F, F, F, F], hasVolcano: true,
    description: 'Volcano in Open Field',
    features: [
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
    ],
  }),
  makeTile({
    id: 'PD-02', set: 'PD', qty: 1, edges: [C, F, F, F], hasVolcano: true,
    description: 'City (N) + Volcano',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.22, 0.72] },
    ],
  }),
  makeTile({
    id: 'PD-03', set: 'PD', qty: 1, edges: [F, R, F, R], hasVolcano: true,
    description: 'Road (E-W) + Volcano',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'W2'], adjacentCities: [], anchor: [0.5, 0.2] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.8] },
    ],
  }),
  makeTile({
    id: 'PD-04', set: 'PD', qty: 1, edges: [F, R, R, F], hasVolcano: true,
    description: 'Curved Road (E-S) + Volcano',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.24, 0.24] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'PD-05', set: 'PD', qty: 1, edges: [C, F, F, C], hasVolcano: true,
    description: 'Corner City (N-W) + Volcano',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.75, 0.75] },
    ],
  }),
  makeTile({
    id: 'PD-06', set: 'PD', qty: 1, edges: [C, R, R, F], hasVolcano: true,
    description: 'City (N) + Curved Road (E-S) + Volcano',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.24, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),

  // --- 12 Dragon Tiles ---
  makeTile({
    id: 'PD-07', set: 'PD', qty: 1, edges: [F, F, F, F], hasDragon: true,
    description: 'Monastery + Dragon',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.2] },
    ],
  }),
  makeTile({
    id: 'PD-08', set: 'PD', qty: 1, edges: [F, F, R, F], hasDragon: true,
    description: 'Monastery + Road (S) + Dragon',
    visualHint: 'MONASTERY_ROAD',
    features: [
      { id: 'm0', type: 'MONASTERY', ports: [], anchor: [0.5, 0.45] },
      { id: 'r0', type: 'ROAD', ports: ['S1'], anchor: [0.5, 0.82] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.22, 0.22] },
    ],
  }),
  makeTile({
    id: 'PD-09', set: 'PD', qty: 2, edges: [R, F, R, F], hasDragon: true,
    description: 'Straight Road (N-S) + Dragon',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),
  makeTile({
    id: 'PD-10', set: 'PD', qty: 2, edges: [F, F, R, R], hasDragon: true,
    description: 'Curved Road (S-W) + Dragon',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
  makeTile({
    id: 'PD-11', set: 'PD', qty: 1, edges: [F, R, R, R], hasDragon: true,
    description: '3-Way Road Junction (E, S, W) + Dragon',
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
  makeTile({
    id: 'PD-12', set: 'PD', qty: 1, edges: [C, F, F, F], hasDragon: true,
    description: 'City (N) + Dragon',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.5, 0.68] },
    ],
  }),
  makeTile({
    id: 'PD-13', set: 'PD', qty: 1, edges: [C, R, F, R], hasDragon: true,
    description: 'City (N) + Road (E-W) + Dragon',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  makeTile({
    id: 'PD-14', set: 'PD', qty: 1, edges: [C, F, F, C], hasDragon: true,
    description: 'Corner City (N-W) + Dragon',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  makeTile({
    id: 'PD-15', set: 'PD', qty: 1, edges: [C, R, R, C], hasDragon: true,
    description: 'Corner City (N-W) + Curved Road (E-S) + Dragon',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'PD-16', set: 'PD', qty: 1, edges: [C, C, F, C], hasDragon: true,
    description: '3-Edge City (N-E-W) + Dragon',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),

  // --- 6 Magic Portal Tiles ---
  makeTile({
    id: 'PD-17', set: 'PD', qty: 1, edges: [F, F, F, F], hasPortal: true,
    description: 'Open Field + Magic Portal',
    features: [
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.22, 0.22] },
    ],
  }),
  makeTile({
    id: 'PD-18', set: 'PD', qty: 1, edges: [R, F, R, F], hasPortal: true,
    description: 'Straight Road (N-S) + Magic Portal',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['N1', 'S1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N2', 'E0', 'E1', 'E2', 'S0'], adjacentCities: [], anchor: [0.8, 0.5] },
      { id: 'f1', type: 'FIELD', ports: ['N0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: [], anchor: [0.2, 0.5] },
    ],
  }),
  makeTile({
    id: 'PD-19', set: 'PD', qty: 1, edges: [F, F, R, R], hasPortal: true,
    description: 'Curved Road (S-W) + Magic Portal',
    features: [
      { id: 'r0', type: 'ROAD', ports: ['S1', 'W1'], anchor: [0.38, 0.62] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'S0', 'W2'], adjacentCities: [], anchor: [0.72, 0.28] },
      { id: 'f1', type: 'FIELD', ports: ['S2', 'W0'], adjacentCities: [], anchor: [0.18, 0.82] },
    ],
  }),
  makeTile({
    id: 'PD-20', set: 'PD', qty: 1, edges: [C, F, F, F], hasPortal: true,
    description: 'City (N) + Magic Portal',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.5, 0.72] },
    ],
  }),
  makeTile({
    id: 'PD-21', set: 'PD', qty: 1, edges: [C, R, R, F], hasPortal: true,
    description: 'City (N) + Curved Road (E-S) + Magic Portal',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.24, 0.6] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'PD-22', set: 'PD', qty: 1, edges: [C, F, F, C], hasPortal: true,
    description: 'Corner City (N-W) + Magic Portal',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),

  // --- 6 Princess Tiles ---
  makeTile({
    id: 'PD-23', set: 'PD', qty: 1, edges: [C, F, F, F],
    description: 'City (N) + Princess',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], hasPrincess: true, anchor: [0.5, 0.16] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2', 'W0', 'W1', 'W2'], adjacentCities: ['c0'], anchor: [0.5, 0.68] },
    ],
  }),
  makeTile({
    id: 'PD-24', set: 'PD', qty: 1, edges: [C, R, F, R],
    description: 'City (N) + Road (E-W) + Princess',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2'], hasPrincess: true, anchor: [0.5, 0.16] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'W1'], anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'W2'], adjacentCities: ['c0'], anchor: [0.2, 0.35] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0', 'S1', 'S2', 'W0'], adjacentCities: [], anchor: [0.5, 0.78] },
    ],
  }),
  makeTile({
    id: 'PD-25', set: 'PD', qty: 1, edges: [C, F, F, C],
    description: 'Corner City (N-W) + Princess',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasPrincess: true, anchor: [0.28, 0.28] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'E1', 'E2', 'S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.72, 0.72] },
    ],
  }),
  makeTile({
    id: 'PD-26', set: 'PD', qty: 1, edges: [F, C, F, C],
    description: 'City (E-W) + Princess',
    features: [
      { id: 'c0', type: 'CITY', ports: ['E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasPrincess: true, anchor: [0.5, 0.5] },
      { id: 'f0', type: 'FIELD', ports: ['N0', 'N1', 'N2'], adjacentCities: ['c0'], anchor: [0.5, 0.16] },
      { id: 'f1', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.84] },
    ],
  }),
  makeTile({
    id: 'PD-27', set: 'PD', qty: 1, edges: [C, R, R, C],
    description: 'Corner City (N-W) + Curved Road (E-S) + Princess',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'W0', 'W1', 'W2'], hasPrincess: true, anchor: [0.28, 0.28] },
      { id: 'r0', type: 'ROAD', ports: ['E1', 'S1'], anchor: [0.68, 0.68] },
      { id: 'f0', type: 'FIELD', ports: ['E0', 'S2'], adjacentCities: ['c0'], anchor: [0.55, 0.55] },
      { id: 'f1', type: 'FIELD', ports: ['E2', 'S0'], adjacentCities: [], anchor: [0.84, 0.84] },
    ],
  }),
  makeTile({
    id: 'PD-28', set: 'PD', qty: 1, edges: [C, C, F, C],
    description: '3-Edge City (N-E-W) + Princess + Shield',
    features: [
      { id: 'c0', type: 'CITY', ports: ['N0', 'N1', 'N2', 'E0', 'E1', 'E2', 'W0', 'W1', 'W2'], hasPrincess: true, hasShield: true, anchor: [0.5, 0.38] },
      { id: 'f0', type: 'FIELD', ports: ['S0', 'S1', 'S2'], adjacentCities: ['c0'], anchor: [0.5, 0.86] },
    ],
  }),
];
