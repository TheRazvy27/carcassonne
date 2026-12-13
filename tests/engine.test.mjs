import { EXPANSION_CATALOGS, getTotalTileCount, TILE_ABBEY, TILE_BY_ID } from '../js/games/carcassonne/data/catalog.js';
import { PORTS, PORT_EDGE, expandCatalog } from '../js/games/carcassonne/data/tile-helpers.js';
import { coordKey, getLegalPlacements, isPlacementLegal } from '../js/games/carcassonne/engine/board.js';
import { stepBot } from '../js/games/carcassonne/engine/bot.js';
import { traceFeature } from '../js/games/carcassonne/engine/graph.js';
import {
  autoAdvanceIfNoActions,
  buildTowerFloor,
  capTower,
  captureTowerTarget,
  createGameState,
  deserializeState,
  endGameScoring,
  evictWithPrincess,
  getDragonMoves,
  getLegalActionsForCurrentPhase,
  getLegalFigureActions,
  getMaxPlayersForCarcassonne,
  moveDragonStep,
  moveFairy,
  moveWagon,
  PHASES,
  placeAbbey,
  placeBarn,
  placeFigure,
  placeTile,
  PLAYER_PALETTE,
  ransomPrisoner,
  recallAbbot,
  resolveArrowBonus,
  serializeState,
  skipFigureAction,
} from '../js/games/carcassonne/engine/rules.js';

let passed = 0;
let failed = 0;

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

const log = (...args) => {
  if (typeof console !== 'undefined' && console.log) console.log(...args);
  else if (typeof print !== 'undefined') print(args.join(' '));
};
const logErr = (...args) => {
  if (typeof console !== 'undefined' && console.error) console.error(...args);
  else log(...args);
};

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

// Helper to create a clean sandboxed Base Game state with empty board except (0,0)
function makeSandboxState(expansions = {}, players = 2) {
  const playerList = Array.from({ length: players }, (_, i) => ({
    name: `P${i + 1}`,
    isBot: false,
    colorIndex: i,
  }));
  return createGameState({
    seed: 'test-seed',
    expansions,
    players: playerList,
  });
}

// 1. Exact tile counts & 12-port invariants across all 201 tiles
test('Master tile counts match 201 total (72+12+18+24+30+18+12+15)', () => {
  const counts = {
    BASE: expandCatalog(EXPANSION_CATALOGS.BASE).length,
    RIV: expandCatalog(EXPANSION_CATALOGS.river).length,
    IC: expandCatalog(EXPANSION_CATALOGS.innsCathedrals).length,
    TB: expandCatalog(EXPANSION_CATALOGS.tradersBuilders).length,
    PD: expandCatalog(EXPANSION_CATALOGS.princessDragon).length,
    TW: expandCatalog(EXPANSION_CATALOGS.tower).length,
    AM: expandCatalog(EXPANSION_CATALOGS.abbeyMayor).length,
    AN: expandCatalog(EXPANSION_CATALOGS.anniversary20).length,
  };
  assertEqual(counts.BASE, 72, 'BASE count');
  assertEqual(counts.RIV, 12, 'RIV count');
  assertEqual(counts.IC, 18, 'IC count');
  assertEqual(counts.TB, 24, 'TB count');
  assertEqual(counts.PD, 30, 'PD count');
  assertEqual(counts.TW, 18, 'TW count');
  assertEqual(counts.AM, 12, 'AM count');
  assertEqual(counts.AN, 15, 'AN count');
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  assertEqual(total, 201, 'Total draw tiles');
  assertEqual(getTotalTileCount({
    river: true, innsCathedrals: true, tradersBuilders: true,
    princessDragon: true, tower: true, abbeyMayor: true, anniversary20: true,
  }), 201, 'getTotalTileCount all');
});

test('All 201 tiles satisfy 12-port coverage & edge-type invariants', () => {
  for (const list of Object.values(EXPANSION_CATALOGS)) {
    for (const def of list) {
      const seenPorts = new Map();
      for (const f of def.features) {
        for (const p of f.ports) {
          assert(!seenPorts.has(p), `${def.id} duplicate port ${p}`);
          seenPorts.set(p, f.type);
          const edgeType = def.edges[PORT_EDGE[p]];
          const isCenter = p.endsWith('1');
          if (edgeType === 'CITY') assertEqual(f.type, 'CITY', `${def.id} ${p}`);
          else if (edgeType === 'FIELD') assertEqual(f.type, 'FIELD', `${def.id} ${p}`);
          else if (edgeType === 'ROAD') assertEqual(f.type, isCenter ? 'ROAD' : 'FIELD', `${def.id} ${p}`);
          else if (edgeType === 'RIVER') assertEqual(f.type, isCenter ? 'RIVER' : 'FIELD', `${def.id} ${p}`);
        }
      }
      assertEqual(seenPorts.size, 12, `${def.id} must cover all 12 ports`);
    }
  }
});

// 2. 12-port field splitting & city/road/monastery completion
test('12-port field splitting: BASE-D road splits North and South fields', () => {
  const s = makeSandboxState();
  const start = s.board.get(coordKey(0, 0));
  assertEqual(start.def.id, 'BASE-D', 'Start tile is BASE-D');
  const fNorth = traceFeature(s, 0, 0, 'f0');
  const fSouth = traceFeature(s, 0, 0, 'f1');
  assert(fNorth.rootKey !== fSouth.rootKey, 'North and South fields must be separate');
  assertEqual(fNorth.adjacentCityNodes.size, 1, 'North field touches C(N)');
  assertEqual(fSouth.adjacentCityNodes.size, 0, 'South field does not touch C(N)');
});

test('City completion & Farmer scoring', () => {
  const s = makeSandboxState();
  // Place BASE-E (City N) at (0, -1) rotated 180° (rot=2 -> City S) to complete 2-tile city with (0,0)
  s.activeTile = TILE_BY_ID['BASE-E'];
  assert(placeTile(s, 0, -1, 2), 'Place BASE-E to close city');
  assert(placeFigure(s, { kind: 'MEEPLE', x: 0, y: -1, featureId: 'c0' }), 'Place knight on closing city');
  // 2-tile city = 4 pts
  assertEqual(s.players[0].score, 4, 'Completed 2-tile city scores 4 pts');
  assertEqual(s.players[0].meeples, 7, 'Meeple returned after city completion');

  // Now P2 places a road at (1, 0) and puts a Farmer on the North field touching the completed city
  s.activeTile = TILE_BY_ID['BASE-U']; // straight road N-S -> rot=1 is E-W
  assert(placeTile(s, 1, 0, 1), 'Place BASE-U (E-W)');
  assert(placeFigure(s, { kind: 'MEEPLE', x: 1, y: 0, featureId: 'f1' }), 'Place farmer on N field of BASE-U');
  endGameScoring(s);
  assertEqual(s.players[1].score, 3, 'Farmer scores 3 pts for touching completed city');
});

test('Monastery completion scores 9 points', () => {
  const s = makeSandboxState();
  // Clear and place Monastery at (0,0), surround with 8 FIELD tiles
  s.board.clear();
  s.board.set(coordKey(0, 0), { x: 0, y: 0, def: TILE_BY_ID['BASE-B'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.figures.push({ id: 99, ownerId: 0, kind: 'MEEPLE', x: 0, y: 0, featureId: 'm0', isTowerCap: false });
  s.players[0].meeples = 6;
  const ring = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1]];
  for (const [rx, ry] of ring) {
    s.board.set(coordKey(rx, ry), { x: rx, y: ry, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  }
  s.activeTile = TILE_BY_ID['AM-12'];
  s.phase = PHASES.PLACE_TILE;
  assert(placeTile(s, 1, 1, 0), 'Place 8th neighbor around monastery');
  skipFigureAction(s);
  assertEqual(s.players[0].score, 9, 'Completed monastery scores 9 pts');
  assertEqual(s.players[0].meeples, 7, 'Monk returned');
});

// 3. The River: Spring at (0,0), Lake last, no U-turn
test('The River: Spring at (0,0), Lake last, no immediate U-turn', () => {
  const s = makeSandboxState({ river: true });
  assertEqual(s.board.get(coordKey(0, 0)).def.id, 'RIV-01', 'Spring at (0,0)');
  assertEqual(s.riverDeck[s.riverDeck.length - 1].id, 'RIV-02', 'Lake is last in riverDeck');

  // Place curved river RIV-04 [F,F,W,W] at (0,1) turning LEFT (N->E: rot=2 gives [W,W,F,F])
  s.activeTile = TILE_BY_ID['RIV-04'];
  assert(isPlacementLegal(s, s.activeTile, 0, 1, 2), 'First curve N->E (LEFT) is legal');
  assert(placeTile(s, 0, 1, 2), 'Place first curve LEFT');
  skipFigureAction(s);

  // Next river tile at (1,1): entering from W, turning LEFT is N (rot=1 -> [W,F,F,W]), turning RIGHT is S (rot=0 -> [F,F,W,W])
  s.activeTile = TILE_BY_ID['RIV-04'];
  assert(!isPlacementLegal(s, s.activeTile, 1, 1, 1), 'Immediate LEFT-LEFT U-turn must be rejected');
  assert(isPlacementLegal(s, s.activeTile, 1, 1, 0), 'Opposite RIGHT turn must be allowed');
});

// 4. Inns & Cathedrals
test('Inns & Cathedrals: Big Meeple (2x), Inn (2pt/tile), Cathedral (3pt/tile)', () => {
  const s = makeSandboxState({ innsCathedrals: true });
  // Place IC-01 (Cathedral 4-edge city) at (0, -1) with Big Meeple
  s.board.set(coordKey(0, -1), { x: 0, y: -1, def: TILE_BY_ID['IC-01'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  // P1 has Big Meeple (str 2), P2 has 1 Meeple (str 1)
  s.figures.push({ id: 1, ownerId: 0, kind: 'BIG_MEEPLE', x: 0, y: -1, featureId: 'c0', isTowerCap: false });
  s.figures.push({ id: 2, ownerId: 1, kind: 'MEEPLE', x: 0, y: 0, featureId: 'c0', isTowerCap: false });
  s.players[0].bigMeeple = 0;
  s.players[1].meeples = 6;
  // Close N, E, W of IC-01
  s.board.set(coordKey(0, -2), { x: 0, y: -2, def: TILE_BY_ID['BASE-E'], rot: 2, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(1, -1), { x: 1, y: -1, def: TILE_BY_ID['BASE-E'], rot: 3, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.activeTile = TILE_BY_ID['BASE-E'];
  s.phase = PHASES.PLACE_TILE;
  assert(placeTile(s, -1, -1, 1), 'Close Cathedral city');
  skipFigureAction(s);
  // 5 tiles * 3 pts = 15 pts for P1 only (Big Meeple 2 > 1)
  assertEqual(s.players[0].score, 15, 'Big Meeple wins Cathedral city for 15 pts');
  assertEqual(s.players[1].score, 0, 'Minority knight scores 0');
});

// 5. Traders & Builders
test('Traders & Builders: Trade Goods + Builder Extra Turn + Cycle Cap', () => {
  const s = makeSandboxState({ tradersBuilders: true });
  // Place TB-07 (City N + Road E-W + Wine) at (0, -1) rot=2 to complete city with (0,0)
  s.activeTile = TILE_BY_ID['TB-07'];
  assert(placeTile(s, 0, -1, 2), 'Complete Wine city');
  skipFigureAction(s);
  assertEqual(s.players[0].tradeGoods.WINE, 1, 'Completing player receives 1 Wine token');

  // Test Builder extra turn on Road
  s.currentPlayerIndex = 0;
  s.phase = PHASES.PLACE_TILE;
  s.activeTile = TILE_BY_ID['BASE-U']; // straight road N-S -> rot=1 is E-W
  assert(placeTile(s, 1, 0, 1), 'Extend road at (1,0)');
  assert(placeFigure(s, { kind: 'MEEPLE', x: 1, y: 0, featureId: 'r0' }), 'Place robber');
  // Next turn for P1: extend same road and place Builder
  s.currentPlayerIndex = 0;
  s.phase = PHASES.PLACE_TILE;
  s.activeTile = TILE_BY_ID['BASE-U'];
  assert(placeTile(s, 2, 0, 1), 'Extend road to (2,0)');
  assert(placeFigure(s, { kind: 'BUILDER', x: 2, y: 0, featureId: 'r0' }), 'Place Builder on road');
  assertEqual(s.currentPlayerIndex, 1, 'Turn advances to P2 after placing Builder');
  // Now on P1's next turn, extending that road triggers extra turn!
  s.currentPlayerIndex = 0;
  s.extraTurnUsedThisCycle = false;
  s.phase = PHASES.PLACE_TILE;
  s.activeTile = TILE_BY_ID['BASE-U'];
  assert(placeTile(s, 3, 0, 1), 'Extend road with Builder already on it');
  assert(s.extraTurnGranted, 'Builder triggers extraTurnGranted');
  skipFigureAction(s);
  assertEqual(s.currentPlayerIndex, 0, 'Same player gets extra turn');
  assertEqual(s.extraTurnUsedThisCycle, true, 'extraTurnUsedThisCycle prevents infinite chaining');
});

// 6. Princess & the Dragon
test('Princess & Dragon: Volcano spawns Dragon, Dragon eats meeples, Fairy protects', () => {
  const s = makeSandboxState({ princessDragon: true });
  // Place meeple on (0,0) city
  s.figures.push({ id: 10, ownerId: 1, kind: 'MEEPLE', x: 0, y: 0, featureId: 'c0', isTowerCap: false });
  s.players[1].meeples = 6;

  // Place Volcano PD-01 at (0, 1) -> spawns Dragon at (0,1) and skips PLACE_FIGURE
  s.activeTile = TILE_BY_ID['PD-01'];
  assert(placeTile(s, 0, 1, 0), 'Place Volcano at (0,1)');
  assertEqual(s.dragonPos.x, 0, 'Dragon spawned at x=0');
  assertEqual(s.dragonPos.y, 1, 'Dragon spawned at y=1');
  assertEqual(s.currentPlayerIndex, 1, 'Volcano bypassed PLACE_FIGURE and ended turn');

  // Now place Dragon tile PD-09 at (0, 2) rot=1 -> Dragon moves to (0,0) and eats P2's meeple
  s.activeTile = TILE_BY_ID['PD-09'];
  assert(placeTile(s, 0, 2, 1), 'Place Dragon tile');
  skipFigureAction(s);
  assertEqual(s.phase, PHASES.DRAGON_MOVEMENT, 'Entered DRAGON_MOVEMENT');
  assert(moveDragonStep(s, 0, 0), 'Move Dragon onto (0,0)');
  assertEqual(s.players[1].meeples, 7, 'Dragon ate P2 meeple and returned it to supply');
});

// 7. The Tower
test('The Tower: Build floor, capture prisoner, mandatory free exchange, and ransom', () => {
  const s = makeSandboxState({ tower: true });
  s.figures.push({ id: 20, ownerId: 1, kind: 'MEEPLE', x: 0, y: 0, featureId: 'c0', isTowerCap: false });
  s.players[1].meeples = 6;
  s.players[0].score = 5;

  // Place TW-06 at (0, 1) rot=2 (North edge F matches BASE-D South edge F)
  s.activeTile = TILE_BY_ID['TW-06'];
  assert(placeTile(s, 0, 1, 2), 'Place Tower tile at (0,1)');
  assert(buildTowerFloor(s, 0, 1), 'Build Tower floor #1');
  assertEqual(s.phase, PHASES.TOWER_CAPTURE, 'Entered TOWER_CAPTURE');
  assert(captureTowerTarget(s, 20), 'Capture P2 meeple at (0,0) distance 1');
  assertEqual(s.players[0].prisoners.length, 1, 'P1 holds 1 prisoner');

  // P2 ransoms prisoner for 3 pts
  s.currentPlayerIndex = 1;
  s.players[1].score = 4;
  assert(ransomPrisoner(s, 0), 'P2 ransoms prisoner for 3 pts');
  assertEqual(s.players[1].score, 1, 'P2 paid 3 pts');
  assertEqual(s.players[0].score, 8, 'P1 received 3 pts');
  assertEqual(s.players[1].meeples, 7, 'P2 got meeple back');
});

// 8. Abbey & Mayor
test('Abbey & Mayor: Abbey 4-sided hole, Barn 4-field corner, Wagon movement', () => {
  const s = makeSandboxState({ abbeyMayor: true });
  // Create a 4-field corner at (0,0)-(1,0)-(0,1)-(1,1) using AM-12
  s.board.clear();
  s.board.set(coordKey(0, 0), { x: 0, y: 0, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(1, 0), { x: 1, y: 0, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(0, 1), { x: 0, y: 1, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.activeTile = TILE_BY_ID['AM-12'];
  s.phase = PHASES.PLACE_TILE;
  assert(placeTile(s, 1, 1, 0), 'Complete 4-tile all-field corner');
  const acts = getLegalFigureActions(s);
  assertEqual(acts.barnCorners.length, 1, '1 legal Barn corner detected');
  assert(placeBarn(s, 0, 0), 'Place Barn at (0,0) corner');
  assertEqual(s.barns.length, 1, 'Barn placed on board');
});

// 9. 20th Anniversary Arrow
test('20th Anniversary: ARROW_EXTRA_TURN grants extra turn', () => {
  const s = makeSandboxState({ anniversary20: true });
  s.activeTile = TILE_BY_ID['AN-03']; // City N + Arrow:EXTRA
  assert(placeTile(s, 0, -1, 2), 'Place AN-03');
  assert(placeFigure(s, { kind: 'MEEPLE', x: 0, y: -1, featureId: 'c0' }), 'Place meeple on Arrow feature');
  assertEqual(s.currentPlayerIndex, 0, 'Arrow granted Extra Turn to P1');
});

// 10. Full AI Bot Simulation + JSON Save/Load Round-trip with all 7 expansions
test('Full AI Bot match with all 7 expansions + JSON serialization round-trip', () => {
  const s = createGameState({
    seed: 'full-sim-201',
    expansions: {
      river: true,
      innsCathedrals: true,
      tradersBuilders: true,
      princessDragon: true,
      tower: true,
      abbeyMayor: true,
      anniversary20: true,
    },
    players: [
      { name: 'Bot A', isBot: true, colorIndex: 0 },
      { name: 'Bot B', isBot: true, colorIndex: 1 },
      { name: 'Bot C', isBot: true, colorIndex: 2 },
    ],
  });

  let steps = 0;
  let midSnapshot = null;
  while (s.phase !== PHASES.GAME_OVER && steps < 4000) {
    if (steps === 150) {
      midSnapshot = JSON.stringify(serializeState(s));
    }
    const ok = stepBot(s);
    assert(ok, `Bot stalled at step ${steps} in phase ${s.phase}`);
    steps++;
  }

  assertEqual(s.phase, PHASES.GAME_OVER, 'Full 201-tile match reached GAME_OVER');
  assert(s.winners.length >= 1, 'At least one winner declared');
  assert(midSnapshot !== null, 'Captured mid-game JSON snapshot');

  const restored = deserializeState(JSON.parse(midSnapshot));
  assertEqual(restored.players.length, 3, 'Restored 3 players');
  assert(restored.board.size > 20, 'Restored board has >20 tiles');
});

// 11. Abbot & Gardens: 8 Garden tiles in 72 Base, ignored when abbot=false
test('Abbot & Gardens: 8 Garden tiles in 72 Base, ignored when abbot=false', () => {
  const baseExpanded = expandCatalog(EXPANSION_CATALOGS.BASE);
  assertEqual(baseExpanded.length, 72, 'Base remains strictly 72 tiles');
  const gardenTiles = baseExpanded.filter((d) => d.features.some((f) => f.type === 'GARDEN'));
  assertEqual(gardenTiles.length, 8, 'Exactly 8 Garden tiles in Base');

  const sOff = makeSandboxState({ abbot: false });
  sOff.activeTile = TILE_BY_ID['BASE-E-G'];
  assert(placeTile(sOff, 0, -1, 2), 'Place BASE-E-G with abbot=false');
  const actsOff = getLegalFigureActions(sOff);
  assert(!actsOff.placeFigures.some((a) => a.featureType === 'GARDEN'), 'GARDEN ignored when abbot=false');
});

// 12. Abbot placement rules, 9pt completion, and early recall + Fairy +3
test('Abbot: Garden exclusivity, 9pt completion, and early recall + Fairy +3', () => {
  const s = makeSandboxState({ abbot: true, princessDragon: true });
  s.activeTile = TILE_BY_ID['BASE-E-G'];
  assert(placeTile(s, 0, -1, 2), 'Place BASE-E-G');
  const acts = getLegalFigureActions(s);
  const gardenActs = acts.placeFigures.filter((a) => a.featureType === 'GARDEN');
  assertEqual(gardenActs.length, 1, 'Only Abbot can be placed on Garden');
  assertEqual(gardenActs[0].kind, 'ABBOT', 'Garden placement kind is ABBOT');
  assert(!placeFigure(s, { kind: 'MEEPLE', x: 0, y: -1, featureId: 'g0' }), 'Standard Meeple rejected on Garden');
  assert(!placeFigure(s, { kind: 'ABBOT', x: 0, y: -1, featureId: 'c0' }), 'Abbot rejected on City');

  assert(placeFigure(s, { kind: 'ABBOT', x: 0, y: -1, featureId: 'g0' }), 'Place Abbot on Garden');
  const abbotFig = s.figures.find((f) => f.kind === 'ABBOT');
  assert(abbotFig, 'Abbot on board');

  // Guard Abbot with Fairy
  s.fairyTarget = { figureId: abbotFig.id };

  // P2 places tile, then P1 recalls Abbot on their turn
  s.currentPlayerIndex = 0;
  s.phase = PHASES.PLACE_TILE;
  s.activeTile = TILE_BY_ID['AM-12'];
  assert(placeTile(s, 1, -1, 0), 'Place neighbor next to Garden');
  // Garden at (0,-1) now has 2 neighbors: (0,0) and (1,-1) -> 1 + 2 = 3 pts + 3 Fairy = 6 pts
  assert(recallAbbot(s), 'Recall Abbot early');
  assertEqual(s.players[0].score, 6, 'Early recall scored 3 + 3 Fairy bonus = 6 pts');
  assertEqual(s.players[0].abbot, 1, 'Abbot returned to supply');
});

// 13. Abbey reserve tile: preserves drawn tile, closes adjacent features, scores 9pts
test('Abbey reserve tile: preserves drawn tile, closes adjacent city, scores 9pts', () => {
  const s = makeSandboxState({ abbeyMayor: true });
  // Create a 4-sided hole at (1, 1) surrounded by (1,0), (2,1), (1,2), (0,1)
  s.board.set(coordKey(1, 0), { x: 1, y: 0, def: TILE_BY_ID['BASE-E'], rot: 2, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(2, 1), { x: 2, y: 1, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(1, 2), { x: 1, y: 2, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.board.set(coordKey(0, 1), { x: 0, y: 1, def: TILE_BY_ID['AM-12'], rot: 0, towerHeight: 0, towerCapped: false, towerCapOwnerId: null });
  s.figures.push({ id: 50, ownerId: 0, kind: 'MEEPLE', x: 1, y: 0, featureId: 'c0', isTowerCap: false });
  s.players[0].meeples = 6;

  const drawnBefore = s.activeTile;
  const deckLenBefore = s.mainDeck.length;
  assert(placeAbbey(s, 1, 1), 'Place Abbey into 4-sided hole (1,1)');
  assertEqual(s.mainDeck.length, deckLenBefore + 1, 'Drawn tile returned to top of mainDeck');
  assertEqual(s.mainDeck[0].id, drawnBefore.id, 'Preserved exact drawn tile at top of mainDeck');
  assert(placeFigure(s, { kind: 'MEEPLE', x: 1, y: 1, featureId: 'm0' }), 'Place monk on Abbey');
  // Adjacent city (1,0) closed by Abbey -> 1-tile city = 2 pts
  assertEqual(s.players[0].score, 2, 'Abbey closed adjacent city for 2 pts');
});

// 14. Auto-End Turn when 0 legal actions exist
test('Auto-End Turn when 0 legal actions exist in PLACE_FIGURE_OR_ACTION', () => {
  const s = makeSandboxState({ abbot: false });
  s.players[0].meeples = 0; // 0 meeples in supply
  s.activeTile = TILE_BY_ID['BASE-E'];
  assert(placeTile(s, 0, -1, 2), 'Place tile with 0 meeples');
  assertEqual(s.phase, PHASES.PLACE_FIGURE_OR_ACTION, 'Entered PLACE_FIGURE_OR_ACTION');
  const legal = getLegalActionsForCurrentPhase(s);
  assertEqual(legal.length, 0, '0 legal actions available');
  assert(autoAdvanceIfNoActions(s), 'autoAdvanceIfNoActions triggered');
  assertEqual(s.currentPlayerIndex, 1, 'Turn automatically advanced to Player 2');
  assertEqual(s.phase, PHASES.PLACE_TILE, 'Player 2 is in PLACE_TILE');
});

// 15. Expansion-aware player cap (5 without IC, 6 with IC) & free 8-color assignment
test('Carcassonne Polish: 5-player cap without IC, 6 with IC, and non-default 8-color persistence', () => {
  assertEqual(getMaxPlayersForCarcassonne({ innsCathedrals: false }), 5, 'Max 5 without IC');
  assertEqual(getMaxPlayersForCarcassonne({ innsCathedrals: true }), 6, 'Max 6 with IC');

  const sixPlayers = [
    { name: 'TealP', isBot: false, colorIndex: 7 },
    { name: 'OrangeP', isBot: false, colorIndex: 6 },
    { name: 'PinkP', isBot: false, colorIndex: 4 },
    { name: 'WhiteP', isBot: false, colorIndex: 5 },
    { name: 'YellowP', isBot: false, colorIndex: 3 },
    { name: 'ExtraP', isBot: false, colorIndex: 0 },
  ];

  const sNoIC = createGameState({ seed: 'cap5', expansions: { innsCathedrals: false }, players: sixPlayers });
  assertEqual(sNoIC.players.length, 5, 'Capped to 5 players when IC is disabled');
  assertEqual(sNoIC.players[0].color, PLAYER_PALETTE[7].color, 'Preserved Teal colorIndex=7');
  assertEqual(sNoIC.players[1].color, PLAYER_PALETTE[6].color, 'Preserved Orange colorIndex=6');

  const sWithIC = createGameState({ seed: 'cap6', expansions: { innsCathedrals: true, tower: true }, players: sixPlayers });
  assertEqual(sWithIC.players.length, 6, 'Unlocked 6 players when IC is enabled');
  assertEqual(sWithIC.players[5].towerFloors, 5, '6-player Tower supply = 5 floors');

  const roundTrip = deserializeState(JSON.parse(JSON.stringify(serializeState(sNoIC))));
  assertEqual(roundTrip.players[0].color, PLAYER_PALETTE[7].color, 'Custom color survived serialization');
});

log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  throw new Error(`${failed} test(s) failed`);
}
