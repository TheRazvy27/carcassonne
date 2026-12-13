import {
  buildGoldDeck,
  CARD_BY_ID,
  expandCards,
  getBaseRolePool,
  S1_ACTION_CARDS,
  S1_GOAL_CARDS,
  S1_PLAYABLE_PATHS,
  S1_START_CARD,
  S2_ACTION_CARDS,
  S2_PLAYABLE_PATHS,
  S2_ROLES_POOL,
} from '../js/games/saboteur/data/cards.js';
import {
  checkAndFlipGoals,
  computeReachableNodes,
  evaluateTreasurePaths,
  isMinePlacementLegal,
  mineKey,
} from '../js/games/saboteur/engine/mine.js';
import {
  createSaboteurState,
  hydrateSaboteurClientState,
  passAndDiscard,
  playActionCard,
  playPathCard,
  resolveTheft,
  SAB_PHASES,
  sanitizeSaboteurStateForNetwork,
  selfCleanse,
  startNextRound,
} from '../js/games/saboteur/engine/rules.js';
import { stepSaboteurBot } from '../js/games/saboteur/engine/bot.js';

let passed = 0;
let failed = 0;
const log = (...a) => (typeof console !== 'undefined' && console.log ? console.log(...a) : print(a.join(' ')));
const logErr = (...a) => (typeof console !== 'undefined' && console.error ? console.error(...a) : log(...a));

function assert(cond, msg) {
  if (!cond) {
    failed++;
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    failed++;
    throw new Error(`ASSERTION FAILED: ${msg} (expected ${expected}, got ${actual})`);
  }
}

function test(name, fn) {
  try {
    fn();
    passed++;
    log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    logErr(`FAIL: ${name} -> ${err.message}`);
  }
}

// 1. Exact card counts
test('Saboteur Base & Saboteur 2 exact card counts', () => {
  const basePathCount = 1 + S1_GOAL_CARDS.length + expandCards(S1_PLAYABLE_PATHS).length;
  const baseActionCount = expandCards(S1_ACTION_CARDS).length;
  const baseGold = buildGoldDeck();
  const baseGoldSum = baseGold.reduce((a, b) => a + b.value, 0);

  assertEqual(basePathCount, 44, 'Base path cards = 44');
  assertEqual(baseActionCount, 27, 'Base action cards = 27');
  assertEqual(getBaseRolePool(10).roles.length, 11, 'Base max roles = 11');
  assertEqual(baseGold.length, 28, 'Gold cards = 28');
  assertEqual(baseGoldSum, 44, 'Gold nuggets sum = 44');

  const s2PathCount = expandCards(S2_PLAYABLE_PATHS).length;
  const s2ActionCount = expandCards(S2_ACTION_CARDS).length;
  assertEqual(s2PathCount, 30, 'Saboteur 2 path cards = 30');
  assertEqual(s2ActionCount, 20, 'Saboteur 2 action cards = 20');
  assertEqual(S2_ROLES_POOL.length, 15, 'Saboteur 2 replacement roles = 15');

  const s2State = createSaboteurState({ seed: 's2-deck', saboteur2: true, players: [{ name: 'A' }, { name: 'B' }] });
  // 117 total - 10 removed - (2 * 6 dealt) = 95 remaining in drawDeck
  assertEqual(s2State.drawDeck.length, 95, 'Saboteur 2 removes 10 cards and deals 6 each');
});

// 2. Portrait 0°/180° rotation & Bridge/Double-Bend/Ladder BFS
test('Portrait 0/180 rotation, Start/Ladder BFS, Bridge non-intersection', () => {
  const s = createSaboteurState({ seed: 'bfs', saboteur2: true, players: [{ name: 'A' }, { name: 'B' }] });
  assert(!isMinePlacementLegal(s.board, CARD_BY_ID['S1-P01'], 1, 0, 1), '90° rotation must be rejected');
  assert(!isMinePlacementLegal(s.board, CARD_BY_ID['S1-P01'], 5, 5, 0), 'Disconnected tile must be rejected');
  assert(isMinePlacementLegal(s.board, CARD_BY_ID['S1-P02'], 1, 0, 0), 'Horizontal straight at (1,0) is legal');

  // Place Bridge at (1,0): [N,S] and [E,W] are independent!
  s.board.set(mineKey(1, 0), { x: 1, y: 0, def: CARD_BY_ID['S2-BRG'], rot: 0, revealed: true });
  const reach = computeReachableNodes(s.board);
  assert(reach.has('1,0:1'), 'Bridge E reachable from (0,0) via W');
  assert(!reach.has('1,0:0'), 'Bridge N NOT reachable through W->E underpass');
});

// 3. Goal flipping when open tunnel reaches (8, 0)
test('Goal flipping when open tunnel reaches (8, 0)', () => {
  const s = createSaboteurState({ seed: 'goal-flip', saboteur2: false });
  for (let x = 1; x <= 6; x++) {
    s.board.set(mineKey(x, 0), { x, y: 0, def: CARD_BY_ID['S1-P02'], rot: 0, revealed: true });
  }
  s.players[0].hand = [CARD_BY_ID['S1-P02']];
  s.players[0].role = 'MINER';
  s.currentPlayerIndex = 0;
  assert(playPathCard(s, 0, 0, 7, 0, 0), 'Place connecting path at (7,0)');
  const midGoal = s.board.get(mineKey(8, 0));
  assert(midGoal.revealed, 'Middle goal at (8,0) flipped face-up');
});

// 4. Base & Saboteur 2 Actions + 2-Card Self-Cleanse + Private Sanitization
test('Action cards, 2-card Self-Cleanse, and anti-peek privateBySeat sanitization', () => {
  const s = createSaboteurState({ seed: 'actions', saboteur2: true, players: [{ name: 'P0' }, { name: 'P1' }] });
  s.players[0].hand = [CARD_BY_ID['S1-A-BRK-PICK'], CARD_BY_ID['S1-A-MAP'], CARD_BY_ID['S2-A-TRAP']];
  s.players[1].hand = [CARD_BY_ID['S1-P01'], CARD_BY_ID['S1-P02'], CARD_BY_ID['S1-P03']];

  // P0 breaks P1's Pickaxe
  assert(playActionCard(s, 0, 0, { targetSeat: 1 }), 'Break P1 pickaxe');
  assert(s.players[1].brokenTools.includes('PICKAXE'), 'P1 has broken pickaxe');

  // P1 cannot play Path while broken, uses 2-card Self-Cleanse
  assert(!playPathCard(s, 1, 0, 1, 0, 0), 'Blocked player cannot play path');
  assert(selfCleanse(s, 1, [0, 1], 'PICKAXE'), 'P1 self-cleanses pickaxe with 2 cards');
  assertEqual(s.players[1].brokenTools.length, 0, 'P1 pickaxe cleansed');

  // P0 peeks Goal 0 with Map -> verify sanitized privateBySeat isolates it!
  s.currentPlayerIndex = 0;
  assert(playActionCard(s, 0, 0, { goalIndex: 0 }), 'P0 peeks Goal 0 with Map');
  const { publicState, privateBySeat } = sanitizeSaboteurStateForNetwork(s);
  assert(privateBySeat['0'].knownGoals['0'] !== undefined, 'Seat 0 sees its Map peek');
  assert(privateBySeat['1'].knownGoals['0'] === undefined, 'Seat 1 does NOT see Seat 0 Map peek');

  const p1Mirror = hydrateSaboteurClientState(publicState, privateBySeat['1']);
  assertEqual(p1Mirror.players[0].hand.length, 0, 'Seat 1 mirror cannot see Seat 0 hand');
  assertEqual(p1Mirror.players[0].role, null, 'Seat 1 mirror cannot see Seat 0 secret role');
});

// 5. Saboteur 2 Door-filtered BFS, 5/4/3/2/1 GP payout, Boss/Profiteer/Geologist, Theft
test('Saboteur 2 Door-blocked BFS, GP payout table, Geologist crystals, and Theft', () => {
  const s = createSaboteurState({
    seed: 's2-score',
    saboteur2: true,
    players: [{ name: 'Blue' }, { name: 'Green' }, { name: 'Boss' }, { name: 'Prof' }, { name: 'Geo' }],
  });
  s.players[0].role = 'BLUE_MINER';
  s.players[1].role = 'GREEN_MINER';
  s.players[2].role = 'BOSS';
  s.players[3].role = 'PROFITEER';
  s.players[4].role = 'GEOLOGIST';

  // Force Gold at (8, 0), connect (1..7, 0) with a BLUE DOOR at (4, 0) -> blocks Green Miner!
  for (const gc of [
    { x: 8, y: -2, def: CARD_BY_ID['S1-GOAL-COAL-A'] },
    { x: 8, y: 0, def: CARD_BY_ID['S1-GOAL-GOLD'] },
    { x: 8, y: 2, def: CARD_BY_ID['S1-GOAL-COAL-B'] },
  ]) {
    s.board.set(mineKey(gc.x, gc.y), { x: gc.x, y: gc.y, goalIndex: 1, def: gc.def, rot: 0, revealed: false });
  }
  for (let x = 1; x <= 6; x++) {
    const def = x === 4 ? CARD_BY_ID['S2-BDOOR-2'] : x === 2 ? CARD_BY_ID['S2-CRY-5'] : CARD_BY_ID['S1-P02'];
    s.board.set(mineKey(x, 0), { x, y: 0, def, rot: 0, revealed: true });
  }

  // Blue Miner plays Theft earlier, then completes path to Gold at (7,0)
  s.players[0].theftCount = 1;
  s.theftQueue = [{ seatIndex: 0, order: 1 }];
  s.players[0].hand = [CARD_BY_ID['S1-P02']];
  s.currentPlayerIndex = 0;
  assert(playPathCard(s, 0, 0, 7, 0, 0), 'Blue Miner connects Gold through Blue Door');

  // Winners = Blue Miner + Boss + Profiteer (W = 3 -> Base 3 GP; Boss = 2; Prof = 1). Geo gets 1 GP for 1 crystal.
  assertEqual(s.players[0].gold, 3, 'Blue Miner earned Base 3 GP');
  assertEqual(s.players[1].gold, 0, 'Green Miner blocked by Blue Door -> 0 GP');
  assertEqual(s.players[2].gold, 2, 'Boss earned Base - 1 = 2 GP');
  assertEqual(s.players[3].gold, 1, 'Profiteer earned Base - 2 = 1 GP');
  assertEqual(s.players[4].gold, 1, 'Geologist earned 1 GP for 1 Crystal');
  assertEqual(s.phase, SAB_PHASES.THEFT_RESOLUTION, 'Entered THEFT_RESOLUTION');
  assert(resolveTheft(s, 0, 2), 'Blue Miner steals 1 GP from Boss');
  assertEqual(s.players[0].gold, 4, 'Blue Miner now has 4 GP');
  assertEqual(s.players[2].gold, 1, 'Boss now has 1 GP');
});

// 6. Full 3-round AI Bot simulations (Base 6p + Saboteur 2 8p)
test('Full 3-round AI Bot simulation: Base (6p) and Saboteur 2 (8p)', () => {
  for (const cfg of [
    { name: 'Base 6p', saboteur2: false, count: 6, seed: 'sim-base-6' },
    { name: 'Saboteur2 8p', saboteur2: true, count: 8, seed: 'sim-s2-8' },
  ]) {
    const players = Array.from({ length: cfg.count }, (_, i) => ({
      name: `Bot${i + 1}`,
      isBot: true,
      colorIndex: i,
    }));
    const s = createSaboteurState({ seed: cfg.seed, saboteur2: cfg.saboteur2, players });
    let steps = 0;
    while (s.phase !== SAB_PHASES.GAME_OVER && steps < 3000) {
      assert(stepSaboteurBot(s), `${cfg.name} bot stalled at step ${steps} phase ${s.phase}`);
      steps++;
    }
    assertEqual(s.phase, SAB_PHASES.GAME_OVER, `${cfg.name} reached GAME_OVER`);
    assert(s.winners.length >= 1, `${cfg.name} declared winner(s)`);
  }
});

log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) throw new Error(`${failed} test(s) failed`);
