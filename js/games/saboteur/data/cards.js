/**
 * Saboteur & Saboteur 2 Complete Card Manifests (07-SDD §2.4 & §3.3-3.4)
 * Edges: [N=0, E=1, S=2, W=3] where 1 = open tunnel, 0 = solid rock.
 * Links: array of connected edge-index groups (e.g. [[0,2],[1,3]] for Bridge).
 */

function pathCard(spec) {
  return Object.freeze({
    id: spec.id,
    kind: 'PATH',
    set: spec.set,
    qty: spec.qty ?? 1,
    edges: Object.freeze(spec.edges.slice()),
    links: Object.freeze(spec.links.map((g) => Object.freeze(g.slice()))),
    isStart: Boolean(spec.isStart),
    isGoal: Boolean(spec.isGoal),
    goalType: spec.goalType || null, // 'GOLD' | 'COAL' | null
    special: spec.special || null,   // 'BRIDGE' | 'DOUBLE_BEND' | 'LADDER' | 'DOOR_BLUE' | 'DOOR_GREEN' | null
    hasCrystal: Boolean(spec.hasCrystal),
    isDeadEnd: Boolean(spec.isDeadEnd),
    label: spec.label || spec.id,
  });
}

function actionCard(spec) {
  return Object.freeze({
    id: spec.id,
    kind: 'ACTION',
    set: spec.set,
    qty: spec.qty ?? 1,
    actionType: spec.actionType,
    tools: spec.tools ? Object.freeze(spec.tools.slice()) : null,
    label: spec.label,
    desc: spec.desc,
  });
}

// =========================================================================
// BASE GAME PATH CARDS (44 Total: 1 Start + 3 Goals + 31 Open + 9 Dead-Ends)
// =========================================================================
export const S1_START_CARD = pathCard({
  id: 'S1-START', set: 'S1', qty: 1, edges: [1, 1, 1, 1], links: [[0, 1, 2, 3]], isStart: true, label: 'Start Ladder',
});

export const S1_GOAL_CARDS = [
  pathCard({ id: 'S1-GOAL-GOLD', set: 'S1', qty: 1, edges: [1, 1, 1, 1], links: [[0, 1, 2, 3]], isGoal: true, goalType: 'GOLD', label: 'Gold Treasure' }),
  pathCard({ id: 'S1-GOAL-COAL-A', set: 'S1', qty: 1, edges: [0, 1, 1, 0], links: [[1, 2]], isGoal: true, goalType: 'COAL', label: 'Coal Seam A' }),
  pathCard({ id: 'S1-GOAL-COAL-B', set: 'S1', qty: 1, edges: [0, 0, 1, 1], links: [[2, 3]], isGoal: true, goalType: 'COAL', label: 'Coal Seam B' }),
];

export const S1_PLAYABLE_PATHS = [
  // 31 Open Paths
  pathCard({ id: 'S1-P01', set: 'S1', qty: 4, edges: [1, 0, 1, 0], links: [[0, 2]], label: 'Straight (N-S)' }),
  pathCard({ id: 'S1-P02', set: 'S1', qty: 3, edges: [0, 1, 0, 1], links: [[1, 3]], label: 'Straight (E-W)' }),
  pathCard({ id: 'S1-P03', set: 'S1', qty: 4, edges: [1, 1, 0, 0], links: [[0, 1]], label: 'Curve (N-E)' }),
  pathCard({ id: 'S1-P04', set: 'S1', qty: 5, edges: [1, 0, 0, 1], links: [[0, 3]], label: 'Curve (N-W)' }),
  pathCard({ id: 'S1-P05', set: 'S1', qty: 5, edges: [1, 1, 0, 1], links: [[0, 1, 3]], label: 'Wide T (N-E-W)' }),
  pathCard({ id: 'S1-P06', set: 'S1', qty: 5, edges: [1, 1, 1, 0], links: [[0, 1, 2]], label: 'Tall T (N-E-S)' }),
  pathCard({ id: 'S1-P07', set: 'S1', qty: 5, edges: [1, 1, 1, 1], links: [[0, 1, 2, 3]], label: '4-Way Cross' }),
  // 9 Dead-Ends
  pathCard({ id: 'S1-D01', set: 'S1', qty: 1, edges: [1, 0, 0, 0], links: [[0]], isDeadEnd: true, label: 'Dead-End (N)' }),
  pathCard({ id: 'S1-D02', set: 'S1', qty: 1, edges: [0, 1, 0, 0], links: [[1]], isDeadEnd: true, label: 'Dead-End (E)' }),
  pathCard({ id: 'S1-D03', set: 'S1', qty: 1, edges: [1, 0, 1, 0], links: [[0], [2]], isDeadEnd: true, label: 'Blocked (N|S)' }),
  pathCard({ id: 'S1-D04', set: 'S1', qty: 1, edges: [0, 1, 0, 1], links: [[1], [3]], isDeadEnd: true, label: 'Blocked (E|W)' }),
  pathCard({ id: 'S1-D05', set: 'S1', qty: 1, edges: [1, 1, 0, 0], links: [[0], [1]], isDeadEnd: true, label: 'Blocked (N|E)' }),
  pathCard({ id: 'S1-D06', set: 'S1', qty: 1, edges: [1, 0, 0, 1], links: [[0], [3]], isDeadEnd: true, label: 'Blocked (N|W)' }),
  pathCard({ id: 'S1-D07', set: 'S1', qty: 1, edges: [1, 1, 0, 1], links: [[0], [1], [3]], isDeadEnd: true, label: 'Blocked Wide T' }),
  pathCard({ id: 'S1-D08', set: 'S1', qty: 1, edges: [1, 1, 1, 0], links: [[0], [1], [2]], isDeadEnd: true, label: 'Blocked Tall T' }),
  pathCard({ id: 'S1-D09', set: 'S1', qty: 1, edges: [1, 1, 1, 1], links: [[0], [1], [2], [3]], isDeadEnd: true, label: 'Blocked 4-Way' }),
];

// =========================================================================
// BASE GAME ACTION CARDS (27 Total)
// =========================================================================
export const S1_ACTION_CARDS = [
  actionCard({ id: 'S1-A-BRK-PICK', set: 'S1', qty: 3, actionType: 'BREAK_TOOL', tools: ['PICKAXE'], label: 'Break Pickaxe', desc: 'Break a player\'s Pickaxe' }),
  actionCard({ id: 'S1-A-BRK-LAMP', set: 'S1', qty: 3, actionType: 'BREAK_TOOL', tools: ['LANTERN'], label: 'Break Lantern', desc: 'Break a player\'s Lantern' }),
  actionCard({ id: 'S1-A-BRK-CART', set: 'S1', qty: 3, actionType: 'BREAK_TOOL', tools: ['CART'], label: 'Break Cart', desc: 'Break a player\'s Minecart' }),
  actionCard({ id: 'S1-A-FIX-PICK', set: 'S1', qty: 2, actionType: 'FIX_TOOL', tools: ['PICKAXE'], label: 'Fix Pickaxe', desc: 'Repair 1 broken Pickaxe' }),
  actionCard({ id: 'S1-A-FIX-LAMP', set: 'S1', qty: 2, actionType: 'FIX_TOOL', tools: ['LANTERN'], label: 'Fix Lantern', desc: 'Repair 1 broken Lantern' }),
  actionCard({ id: 'S1-A-FIX-CART', set: 'S1', qty: 2, actionType: 'FIX_TOOL', tools: ['CART'], label: 'Fix Cart', desc: 'Repair 1 broken Minecart' }),
  actionCard({ id: 'S1-A-FIX-PL', set: 'S1', qty: 1, actionType: 'FIX_TOOL', tools: ['PICKAXE', 'LANTERN'], label: 'Fix Pick/Lamp', desc: 'Repair 1 Pickaxe or Lantern' }),
  actionCard({ id: 'S1-A-FIX-LC', set: 'S1', qty: 1, actionType: 'FIX_TOOL', tools: ['LANTERN', 'CART'], label: 'Fix Lamp/Cart', desc: 'Repair 1 Lantern or Minecart' }),
  actionCard({ id: 'S1-A-FIX-PC', set: 'S1', qty: 1, actionType: 'FIX_TOOL', tools: ['PICKAXE', 'CART'], label: 'Fix Pick/Cart', desc: 'Repair 1 Pickaxe or Minecart' }),
  actionCard({ id: 'S1-A-MAP', set: 'S1', qty: 6, actionType: 'MAP', label: 'Map', desc: 'Secretly peek at 1 unrevealed Goal' }),
  actionCard({ id: 'S1-A-ROCK', set: 'S1', qty: 3, actionType: 'ROCKFALL', label: 'Rockfall', desc: 'Destroy 1 placed path card on the mine' }),
];

// =========================================================================
// SABOTEUR 2 PATH CARDS (30 Total)
// =========================================================================
export const S2_PLAYABLE_PATHS = [
  pathCard({ id: 'S2-BRG', set: 'S2', qty: 2, edges: [1, 1, 1, 1], links: [[0, 2], [1, 3]], special: 'BRIDGE', label: 'Bridge (N-S / E-W)' }),
  pathCard({ id: 'S2-DBL-A', set: 'S2', qty: 1, edges: [1, 1, 1, 1], links: [[0, 1], [2, 3]], special: 'DOUBLE_BEND', label: 'Double-Bend A' }),
  pathCard({ id: 'S2-DBL-B', set: 'S2', qty: 1, edges: [1, 1, 1, 1], links: [[0, 3], [2, 1]], special: 'DOUBLE_BEND', label: 'Double-Bend B' }),
  pathCard({ id: 'S2-LAD-1', set: 'S2', qty: 1, edges: [1, 0, 0, 0], links: [[0]], special: 'LADDER', label: 'Ladder (N)' }),
  pathCard({ id: 'S2-LAD-2', set: 'S2', qty: 1, edges: [0, 1, 0, 0], links: [[1]], special: 'LADDER', label: 'Ladder (E)' }),
  pathCard({ id: 'S2-LAD-3', set: 'S2', qty: 1, edges: [1, 1, 0, 0], links: [[0, 1]], special: 'LADDER', label: 'Ladder (N-E)' }),
  pathCard({ id: 'S2-LAD-4', set: 'S2', qty: 1, edges: [1, 0, 0, 1], links: [[0, 3]], special: 'LADDER', label: 'Ladder (N-W)' }),
  pathCard({ id: 'S2-BDOOR-1', set: 'S2', qty: 1, edges: [1, 0, 1, 0], links: [[0, 2]], special: 'DOOR_BLUE', label: 'Blue Door (N-S)' }),
  pathCard({ id: 'S2-BDOOR-2', set: 'S2', qty: 1, edges: [0, 1, 0, 1], links: [[1, 3]], special: 'DOOR_BLUE', label: 'Blue Door (E-W)' }),
  pathCard({ id: 'S2-BDOOR-3', set: 'S2', qty: 1, edges: [1, 1, 0, 0], links: [[0, 1]], special: 'DOOR_BLUE', label: 'Blue Door (N-E)' }),
  pathCard({ id: 'S2-GDOOR-1', set: 'S2', qty: 1, edges: [1, 0, 1, 0], links: [[0, 2]], special: 'DOOR_GREEN', label: 'Green Door (N-S)' }),
  pathCard({ id: 'S2-GDOOR-2', set: 'S2', qty: 1, edges: [1, 0, 0, 1], links: [[0, 3]], special: 'DOOR_GREEN', label: 'Green Door (N-W)' }),
  pathCard({ id: 'S2-GDOOR-3', set: 'S2', qty: 1, edges: [1, 1, 0, 1], links: [[0, 1, 3]], special: 'DOOR_GREEN', label: 'Green Door (N-E-W)' }),
  pathCard({ id: 'S2-MIX-1', set: 'S2', qty: 2, edges: [1, 1, 0, 1], links: [[0, 1], [3]], isDeadEnd: true, label: 'Mixed T (W Blocked)' }),
  pathCard({ id: 'S2-MIX-2', set: 'S2', qty: 2, edges: [1, 1, 1, 0], links: [[0, 2], [1]], isDeadEnd: true, label: 'Mixed T (E Blocked)' }),
  pathCard({ id: 'S2-MIX-3', set: 'S2', qty: 2, edges: [1, 1, 1, 1], links: [[0, 1], [2], [3]], isDeadEnd: true, label: 'Mixed Cross' }),
  pathCard({ id: 'S2-CRY-1', set: 'S2', qty: 1, edges: [1, 0, 0, 0], links: [[0]], hasCrystal: true, isDeadEnd: true, label: 'Crystal Dead-End (N)' }),
  pathCard({ id: 'S2-CRY-2', set: 'S2', qty: 1, edges: [0, 1, 0, 0], links: [[1]], hasCrystal: true, isDeadEnd: true, label: 'Crystal Dead-End (E)' }),
  pathCard({ id: 'S2-CRY-3', set: 'S2', qty: 1, edges: [1, 1, 0, 0], links: [[0, 1]], hasCrystal: true, label: 'Crystal Curve (N-E)' }),
  pathCard({ id: 'S2-CRY-4', set: 'S2', qty: 1, edges: [1, 0, 0, 1], links: [[0, 3]], hasCrystal: true, label: 'Crystal Curve (N-W)' }),
  pathCard({ id: 'S2-CRY-5', set: 'S2', qty: 3, edges: [1, 1, 0, 1], links: [[0, 1, 3]], hasCrystal: true, label: 'Crystal Wide T' }),
  pathCard({ id: 'S2-CRY-6', set: 'S2', qty: 1, edges: [1, 1, 1, 0], links: [[0, 1, 2]], hasCrystal: true, label: 'Crystal Tall T' }),
  pathCard({ id: 'S2-CRY-7', set: 'S2', qty: 2, edges: [1, 1, 1, 1], links: [[0, 1, 2, 3]], hasCrystal: true, label: 'Crystal 4-Way' }),
];

// =========================================================================
// SABOTEUR 2 ACTION CARDS (20 Total)
// =========================================================================
export const S2_ACTION_CARDS = [
  actionCard({ id: 'S2-A-THEFT', set: 'S2', qty: 4, actionType: 'THEFT', label: 'Theft', desc: 'Play on yourself: steal 1 GP at round end' }),
  actionCard({ id: 'S2-A-HANDSOFF', set: 'S2', qty: 3, actionType: 'HANDS_OFF', label: 'Hands Off!', desc: 'Remove 1 active Theft card from any player' }),
  actionCard({ id: 'S2-A-TRAP', set: 'S2', qty: 3, actionType: 'TRAPPED', label: 'Trapped!', desc: 'Trap a player: blocks paths & excludes from win' }),
  actionCard({ id: 'S2-A-FREE', set: 'S2', qty: 4, actionType: 'FREE', label: 'Free at Last!', desc: 'Free any player from Trapped!' }),
  actionCard({ id: 'S2-A-SWAPHAND', set: 'S2', qty: 2, actionType: 'SWAP_HAND', label: 'Swap Hands', desc: 'Swap hands with a player (they draw +1)' }),
  actionCard({ id: 'S2-A-INSPECT', set: 'S2', qty: 2, actionType: 'INSPECTION', label: 'Inspection', desc: 'Secretly view 1 player\'s Dwarf role' }),
  actionCard({ id: 'S2-A-SWAPHAT', set: 'S2', qty: 2, actionType: 'SWAP_HATS', label: 'Swap Hats', desc: 'Target discards role & draws a new role' }),
];

// =========================================================================
// ROLES & GOLD DECK
// =========================================================================
export const S1_GOLD_DECK_SPEC = [
  { value: 1, qty: 16 },
  { value: 2, qty: 8 },
  { value: 3, qty: 4 },
];

export const S2_ROLES_POOL = [
  ...Array(4).fill('BLUE_MINER'),
  ...Array(4).fill('GREEN_MINER'),
  'BOSS',
  'PROFITEER',
  'GEOLOGIST',
  'GEOLOGIST',
  'SABOTEUR',
  'SABOTEUR',
  'SABOTEUR',
];

export const ROLE_META = {
  MINER: { name: 'Gold Miner', color: '#facc15', team: 'MINER', desc: 'Reach the Gold Treasure to win!' },
  SABOTEUR: { name: 'Saboteur', color: '#ef4444', team: 'SABOTEUR', desc: 'Prevent miners from reaching the Gold Treasure!' },
  BLUE_MINER: { name: 'Blue Miner', color: '#38bdf8', team: 'BLUE', desc: 'Reach Gold via a path with no Green Doors.' },
  GREEN_MINER: { name: 'Green Miner', color: '#4ade80', team: 'GREEN', desc: 'Reach Gold via a path with no Blue Doors.' },
  BOSS: { name: 'The Boss', color: '#fb923c', team: 'BOSS', desc: 'Wins if Gold is reached (any door), earns Base - 1 GP.' },
  PROFITEER: { name: 'The Profiteer', color: '#e879f9', team: 'PROFITEER', desc: 'Always wins (unless Trapped!), earns Base - 2 GP.' },
  GEOLOGIST: { name: 'Geologist', color: '#2dd4bf', team: 'GEOLOGIST', desc: 'Earns 1 GP per Crystal on the board at round end.' },
};

export const CARD_BY_ID = Object.create(null);
for (const c of [
  S1_START_CARD,
  ...S1_GOAL_CARDS,
  ...S1_PLAYABLE_PATHS,
  ...S1_ACTION_CARDS,
  ...S2_PLAYABLE_PATHS,
  ...S2_ACTION_CARDS,
]) {
  CARD_BY_ID[c.id] = c;
}

export function expandCards(list) {
  const out = [];
  for (const def of list) {
    for (let i = 0; i < def.qty; i++) out.push(def);
  }
  return out;
}

export function buildGoldDeck() {
  const out = [];
  let idx = 0;
  for (const g of S1_GOLD_DECK_SPEC) {
    for (let i = 0; i < g.qty; i++) {
      out.push({ id: `GOLD-${idx++}`, value: g.value });
    }
  }
  return out;
}

export function getBaseRolePool(playerCount) {
  const table = {
    3: { sab: 1, min: 3, hand: 6 },
    4: { sab: 1, min: 4, hand: 6 },
    5: { sab: 2, min: 4, hand: 6 },
    6: { sab: 2, min: 5, hand: 5 },
    7: { sab: 3, min: 5, hand: 5 },
    8: { sab: 3, min: 6, hand: 4 },
    9: { sab: 3, min: 7, hand: 4 },
    10: { sab: 4, min: 7, hand: 4 },
  };
  const cfg = table[Math.max(3, Math.min(10, playerCount))];
  return {
    roles: [...Array(cfg.sab).fill('SABOTEUR'), ...Array(cfg.min).fill('MINER')],
    handSize: cfg.hand,
  };
}
