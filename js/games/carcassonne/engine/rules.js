import { EDGE_DELTA } from '../data/tile-helpers.js';
import { buildDecks, TILE_ABBEY, TILE_BY_ID } from '../data/catalog.js';
import { hashSeed, shuffleArray } from '../../../core/rng.js';
import { PLAYER_PALETTE } from '../../../core/palette.js';
import {
  coordKey,
  getCornerFieldTiles,
  getLegalPlacements,
  getRiverPlacementInfo,
  getTile,
  isPlacementLegal,
  parseCoordKey,
} from './board.js';
import {
  getAllComponents,
  getFieldCompletedCities,
  hasScoringFigure,
  nodeKey,
  traceFeature,
} from './graph.js';
import {
  cleanupOrphanedHelpers,
  applyFairyScoringBonus,
  returnFigureToSupply,
  scoreComponent,
  scoreFieldFarmers,
} from './scoring.js';

export const PHASES = {
  SETUP: 'SETUP',
  DRAW_TILE: 'DRAW_TILE',
  PLACE_TILE: 'PLACE_TILE',
  PLACE_FIGURE_OR_ACTION: 'PLACE_FIGURE_OR_ACTION',
  ARROW_BONUS: 'ARROW_BONUS',
  TOWER_CAPTURE: 'TOWER_CAPTURE',
  DRAGON_MOVEMENT: 'DRAGON_MOVEMENT',
  WAGON_MOVE: 'WAGON_MOVE',
  END_GAME_SCORING: 'END_GAME_SCORING',
  GAME_OVER: 'GAME_OVER',
};

export { PLAYER_PALETTE };

export function getMaxPlayersForCarcassonne(expansions) {
  return expansions?.innsCathedrals ? 6 : 5;
}

const TOWER_SUPPLY_BY_PLAYERS = { 2: 10, 3: 9, 4: 7, 5: 6, 6: 5 };

/**
 * Create a fresh Carcassonne GameState from setup configuration.
 * @param {Object} config
 */
export function createGameState(config) {
  const seed = config.seed ?? String(Date.now());
  let rngState = hashSeed(seed);
  const expansions = {
    abbot: config.expansions?.abbot !== undefined ? Boolean(config.expansions.abbot) : true,
    river: Boolean(config.expansions?.river),
    innsCathedrals: Boolean(config.expansions?.innsCathedrals),
    tradersBuilders: Boolean(config.expansions?.tradersBuilders),
    princessDragon: Boolean(config.expansions?.princessDragon),
    tower: Boolean(config.expansions?.tower),
    abbeyMayor: Boolean(config.expansions?.abbeyMayor),
    anniversary20: Boolean(config.expansions?.anniversary20),
  };

  const rawPlayers = config.players && config.players.length >= 2
    ? config.players
    : [
        { name: 'Player 1', isBot: false, colorIndex: 0 },
        { name: 'Bot 2', isBot: true, colorIndex: 1 },
      ];
  const maxPlayers = getMaxPlayersForCarcassonne(expansions);
  const playerConfigs = rawPlayers.slice(0, maxPlayers);

  const count = playerConfigs.length;
  const towerStart = expansions.tower ? (TOWER_SUPPLY_BY_PLAYERS[count] ?? 6) : 0;

  const players = playerConfigs.map((p, idx) => {
    const pal = PLAYER_PALETTE[p.colorIndex ?? idx % PLAYER_PALETTE.length];
    return {
      id: idx,
      name: p.name || `Player ${idx + 1}`,
      color: p.color || pal.color,
      colorName: pal.name,
      isBot: Boolean(p.isBot),
      score: 0,
      meeples: 7,
      abbot: expansions.abbot ? 1 : 0,
      bigMeeple: expansions.innsCathedrals ? 1 : 0,
      builder: expansions.tradersBuilders ? 1 : 0,
      pig: expansions.tradersBuilders ? 1 : 0,
      mayor: expansions.abbeyMayor ? 1 : 0,
      barn: expansions.abbeyMayor ? 1 : 0,
      wagon: expansions.abbeyMayor ? 1 : 0,
      abbeyTile: expansions.abbeyMayor ? 1 : 0,
      towerFloors: towerStart,
      prisoners: [], // array of { ownerId, kind }
      tradeGoods: { WINE: 0, GRAIN: 0, CLOTH: 0 },
    };
  });

  const { startTile, riverMiddle, riverEnd, mainPool } = buildDecks(expansions);

  let riverDeck = [];
  if (expansions.river) {
    const shuf = shuffleArray(riverMiddle, rngState);
    rngState = shuf.rngState;
    riverDeck = [...shuf.result, riverEnd];
  }

  const shufMain = shuffleArray(mainPool, rngState);
  rngState = shufMain.rngState;

  const board = new Map();
  board.set(coordKey(0, 0), {
    x: 0,
    y: 0,
    def: startTile,
    rot: 0,
    towerHeight: 0,
    towerCapped: false,
    towerCapOwnerId: null,
  });

  const state = {
    version: 1,
    seed,
    rngState,
    expansions,
    options: {
      showLegalHints: config.options?.showLegalHints ?? true,
      enableFarmers: config.options?.enableFarmers ?? true,
    },
    phase: PHASES.DRAW_TILE,
    turn: 1,
    nextFigureId: 1,
    players,
    currentPlayerIndex: 0,
    riverDeck,
    mainDeck: shufMain.result,
    discardedTiles: [],
    activeTile: null,
    lastPlaced: null, // { x, y }
    board,
    figures: [], // { id, ownerId, kind, x, y, featureId, isTowerCap }
    barns: [],   // { id, ownerId, cx, cy, corners }
    riverTip: expansions.river ? { x: 0, y: 0, exitEdge: 2 } : null,
    prevRiverTurn: null,
    dragonPos: null,
    dragonStepsLeft: 0,
    dragonVisited: [],
    dragonMoverIndex: 0,
    fairyTarget: null, // { figureId } | null
    pendingTowerPos: null, // { x, y } when waiting for optional capture
    pendingWagons: [], // [{ figure, completedNodeKeys }]
    arrowAction: null, // null | 'GLOBAL' | 'REINFORCE'
    extraTurnGranted: false,
    extraTurnUsedThisCycle: false,
    winners: [],
    historyLog: [`Match started (${players.length} players, seed: ${seed}).`],
  };

  drawNextTile(state);
  return state;
}

/**
 * Draw the next placeable tile from riverDeck or mainDeck.
 * Discards unplaceable tiles automatically. Transitions to END_GAME_SCORING if empty.
 */
export function drawNextTile(state) {
  // Start-of-turn Fairy +1 bonus (REQ-EXP-PD-05)
  const activePlayer = state.players[state.currentPlayerIndex];
  if (state.expansions.princessDragon && state.fairyTarget && state.fairyTarget.figureId) {
    const guarded = state.figures.find((f) => f.id === state.fairyTarget.figureId);
    if (guarded && guarded.ownerId === activePlayer.id) {
      activePlayer.score += 1;
      state.historyLog.push(`Turn ${state.turn}: ${activePlayer.name} gained +1 Fairy start-of-turn bonus.`);
    }
  }

  while (state.riverDeck.length > 0 || state.mainDeck.length > 0) {
    const nextDef = state.riverDeck.length > 0
      ? state.riverDeck.shift()
      : state.mainDeck.shift();

    const legal = getLegalPlacements(state, nextDef);
    if (legal.length > 0) {
      state.activeTile = nextDef;
      state.phase = PHASES.PLACE_TILE;
      return nextDef;
    }

    state.discardedTiles.push(nextDef);
    state.historyLog.push(`Turn ${state.turn}: ${nextDef.id} had no legal placement and was discarded.`);
  }

  state.activeTile = null;
  endGameScoring(state);
  return null;
}

/**
 * Place the active tile at (x, y, rot).
 */
export function placeTile(state, x, y, rot) {
  if (state.phase !== PHASES.PLACE_TILE || !state.activeTile) return false;
  const tileDef = state.activeTile;
  if (!isPlacementLegal(state, tileDef, x, y, rot)) return false;

  const placed = {
    x,
    y,
    def: tileDef,
    rot: ((rot % 4) + 4) % 4,
    towerHeight: 0,
    towerCapped: false,
    towerCapOwnerId: null,
  };
  state.board.set(coordKey(x, y), placed);
  state.lastPlaced = { x, y };
  state.activeTile = null;

  // Update river tip
  if (tileDef.edges.includes('RIVER') && state.riverTip) {
    const info = getRiverPlacementInfo(tileDef, placed.rot, state.riverTip);
    state.riverTip = info.newTip;
    if (info.turn && info.turn !== 'STRAIGHT') {
      state.prevRiverTurn = info.turn;
    }
  }

  const player = state.players[state.currentPlayerIndex];
  state.historyLog.push(`Turn ${state.turn}: ${player.name} placed ${tileDef.id} at (${x}, ${y}).`);

  postTilePlacementHooks(state, placed);
  return true;
}

/**
 * Place the active player's Abbey reserve tile into a 4-sided hole (REQ-EXP-AM-01).
 * Cannot be used during the River phase (REQ-CONFLICT-005).
 */
export function placeAbbey(state, x, y) {
  if (state.phase !== PHASES.PLACE_TILE) return false;
  if (state.riverDeck.length > 0) return false;
  const player = state.players[state.currentPlayerIndex];
  if (!state.expansions.abbeyMayor || player.abbeyTile <= 0) return false;
  if (!isPlacementLegal(state, TILE_ABBEY, x, y, 0)) return false;

  // Return drawn tile back to top of mainDeck
  if (state.activeTile) {
    state.mainDeck.unshift(state.activeTile);
    state.activeTile = null;
  }

  player.abbeyTile--;
  const placed = {
    x,
    y,
    def: TILE_ABBEY,
    rot: 0,
    towerHeight: 0,
    towerCapped: false,
    towerCapOwnerId: null,
  };
  state.board.set(coordKey(x, y), placed);
  state.lastPlaced = { x, y };
  state.historyLog.push(`Turn ${state.turn}: ${player.name} placed their Abbey tile at (${x}, ${y}).`);

  postTilePlacementHooks(state, placed);
  return true;
}

function postTilePlacementHooks(state, placed) {
  const player = state.players[state.currentPlayerIndex];

  // Builder hook (REQ-EXP-TB-03): extends Road or City containing player's Builder
  if (state.expansions.tradersBuilders && !state.extraTurnUsedThisCycle && !placed.def.isAbbey) {
    for (const f of placed.def.features) {
      if (f.type !== 'ROAD' && f.type !== 'CITY') continue;
      const comp = traceFeature(state, placed.x, placed.y, f.id);
      if (comp && comp.figures.some((fig) => fig.ownerId === player.id && fig.kind === 'BUILDER')) {
        state.extraTurnGranted = true;
        state.historyLog.push(`Turn ${state.turn}: ${player.name}'s Builder triggered an Extra Turn!`);
        break;
      }
    }
  }

  // Barn merge hook (REQ-EXP-AM-03): if a field now connects farmers to a Barn, score 1pt/city & return
  if (state.expansions.abbeyMayor && !placed.def.isAbbey) {
    const seen = new Set();
    for (const f of placed.def.features) {
      if (f.type !== 'FIELD') continue;
      const comp = traceFeature(state, placed.x, placed.y, f.id);
      if (!comp || seen.has(comp.rootKey)) continue;
      seen.add(comp.rootKey);
      if (comp.barns.length > 0 && comp.figures.length > 0) {
        scoreFieldFarmers(state, comp, true, 1);
      }
    }
  }

  // Volcano hook (REQ-EXP-PD-01): spawn/move Dragon here and bypass PLACE_FIGURE
  if (state.expansions.princessDragon && placed.def.hasVolcano) {
    state.dragonPos = { x: placed.x, y: placed.y };
    state.historyLog.push(`Turn ${state.turn}: Volcano erupted! Dragon moved to (${placed.x}, ${placed.y}).`);
    resolveScoringAndEndTurn(state);
    return;
  }

  state.phase = PHASES.PLACE_FIGURE_OR_ACTION;
}

/**
 * Compute all legal figure/action options during PLACE_FIGURE_OR_ACTION.
 */
export function getLegalFigureActions(state) {
  const actions = {
    placeFigures: [],  // { kind, x, y, featureId, featureType, isPortal, triggersArrow }
    abbotRecalls: [],  // { figureId, x, y, featureId, featureType, score }
    princessEvict: [], // { figureId, ownerId, kind, x, y }
    barnCorners: [],   // { cx, cy }
    towerBuilds: [],   // { x, y, height }
    towerCaps: [],     // { x, y, height }
    fairyMoves: [],    // { figureId, kind, x, y }
  };
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION || !state.lastPlaced) return actions;

  const player = state.players[state.currentPlayerIndex];
  const { x, y } = state.lastPlaced;
  const placed = getTile(state.board, x, y);
  if (!placed) return actions;

  const canPlaceAnyScoring =
    player.meeples > 0 || player.abbot > 0 || player.bigMeeple > 0 || player.mayor > 0 || player.wagon > 0;

  // 1. Standard placements on the just-placed tile
  for (const f of placed.def.features) {
    if (f.type === 'RIVER') continue;
    if (f.type === 'GARDEN' && !state.expansions.abbot) continue;
    if (f.type === 'FIELD' && !state.options.enableFarmers) continue;

    const comp = traceFeature(state, x, y, f.id);
    if (!comp) continue;

    const occupied = hasScoringFigure(comp);
    if (!occupied && canPlaceAnyScoring) {
      if (f.type === 'GARDEN') {
        if (player.abbot > 0) {
          actions.placeFigures.push({ kind: 'ABBOT', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
      } else {
        if (player.meeples > 0) {
          actions.placeFigures.push({ kind: 'MEEPLE', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
        if (player.abbot > 0 && f.type === 'MONASTERY') {
          actions.placeFigures.push({ kind: 'ABBOT', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
        if (player.bigMeeple > 0) {
          actions.placeFigures.push({ kind: 'BIG_MEEPLE', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
        if (player.mayor > 0 && f.type === 'CITY') {
          actions.placeFigures.push({ kind: 'MAYOR', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
        if (player.wagon > 0 && f.type !== 'FIELD') {
          actions.placeFigures.push({ kind: 'WAGON', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
        }
      }
    }

    // Builder: Road or City where player already has a scoring figure and no Builder
    if (player.builder > 0 && (f.type === 'ROAD' || f.type === 'CITY')) {
      const hasOwnScoring = comp.figures.some((fig) => fig.ownerId === player.id && fig.kind !== 'BUILDER' && fig.kind !== 'PIG');
      const hasOwnBuilder = comp.figures.some((fig) => fig.ownerId === player.id && fig.kind === 'BUILDER');
      if (hasOwnScoring && !hasOwnBuilder) {
        actions.placeFigures.push({ kind: 'BUILDER', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
      }
    }

    // Pig: Field where player already has a farmer, no Pig, and no Barn
    if (player.pig > 0 && f.type === 'FIELD' && comp.barns.length === 0) {
      const hasOwnFarmer = comp.figures.some((fig) => fig.ownerId === player.id && fig.kind !== 'PIG');
      const hasOwnPig = comp.figures.some((fig) => fig.ownerId === player.id && fig.kind === 'PIG');
      if (hasOwnFarmer && !hasOwnPig) {
        actions.placeFigures.push({ kind: 'PIG', x, y, featureId: f.id, featureType: f.type, isPortal: false, triggersArrow: f.hasArrow });
      }
    }

    // Princess eviction (REQ-EXP-PD-04)
    if (state.expansions.princessDragon && f.hasPrincess && f.type === 'CITY') {
      for (const fig of comp.figures) {
        if (fig.kind !== 'BUILDER' && fig.kind !== 'PIG') {
          actions.princessEvict.push({ figureId: fig.id, ownerId: fig.ownerId, kind: fig.kind, x: fig.x, y: fig.y });
        }
      }
    }
  }

  // 2. Magic Portal global placement (REQ-EXP-PD-03, REQ-UPD-ABB-005)
  if (state.expansions.princessDragon && placed.def.hasPortal && canPlaceAnyScoring) {
    const comps = getAllComponents(state);
    for (const comp of comps) {
      if (comp.type === 'FIELD' && !state.options.enableFarmers) continue;
      if (comp.type === 'GARDEN' && !state.expansions.abbot) continue;
      if (comp.isComplete || hasScoringFigure(comp)) continue;
      const firstNode = comp.nodes.values().next().value;
      const [nx, ny] = firstNode.split(':')[0].split(',').map(Number);
      const fid = firstNode.split(':')[1];
      if (nx === x && ny === y) continue; // already covered above
      if (comp.type === 'GARDEN') {
        if (player.abbot > 0) {
          actions.placeFigures.push({ kind: 'ABBOT', x: nx, y: ny, featureId: fid, featureType: comp.type, isPortal: true, triggersArrow: false });
        }
      } else {
        if (player.meeples > 0) {
          actions.placeFigures.push({ kind: 'MEEPLE', x: nx, y: ny, featureId: fid, featureType: comp.type, isPortal: true, triggersArrow: false });
        }
        if (player.abbot > 0 && comp.type === 'MONASTERY') {
          actions.placeFigures.push({ kind: 'ABBOT', x: nx, y: ny, featureId: fid, featureType: comp.type, isPortal: true, triggersArrow: false });
        }
      }
    }
  }

  // 3. Barn placement (REQ-EXP-AM-03): 4-tile all-field corner touching lastPlaced
  if (state.expansions.abbeyMayor && player.barn > 0 && !placed.def.isAbbey) {
    const candidateCorners = [
      [x - 1, y - 1],
      [x, y - 1],
      [x - 1, y],
      [x, y],
    ];
    for (const [cx, cy] of candidateCorners) {
      const corners = getCornerFieldTiles(state.board, cx, cy);
      if (!corners) continue;
      const comp = traceFeature(state, corners[0].x, corners[0].y, corners[0].featureId);
      if (comp && comp.barns.length === 0) {
        actions.barnCorners.push({ cx, cy });
      }
    }
  }

  // 4. Tower actions (REQ-EXP-TW-02)
  if (state.expansions.tower) {
    for (const tile of state.board.values()) {
      if (!tile.def.hasTower || tile.towerCapped) continue;
      if (player.towerFloors > 0) {
        actions.towerBuilds.push({ x: tile.x, y: tile.y, height: tile.towerHeight });
      }
      if (tile.towerHeight >= 1 && player.meeples > 0) {
        actions.towerCaps.push({ x: tile.x, y: tile.y, height: tile.towerHeight });
      }
    }
  }

  // 5. Fairy move (REQ-EXP-PD-05)
  if (state.expansions.princessDragon) {
    for (const fig of state.figures) {
      if (fig.ownerId === player.id && !fig.isTowerCap) {
        if (state.fairyTarget && state.fairyTarget.figureId === fig.id) continue;
        actions.fairyMoves.push({ figureId: fig.id, kind: fig.kind, x: fig.x, y: fig.y });
      }
    }
  }

  // 6. Abbot early recall (REQ-UPD-ABB-008)
  if (state.expansions.abbot) {
    const abbotFig = state.figures.find((f) => f.ownerId === player.id && f.kind === 'ABBOT');
    if (abbotFig) {
      const comp = traceFeature(state, abbotFig.x, abbotFig.y, abbotFig.featureId);
      const pts = comp ? 1 + comp.neighborCount : 1;
      actions.abbotRecalls.push({
        figureId: abbotFig.id,
        x: abbotFig.x,
        y: abbotFig.y,
        featureId: abbotFig.featureId,
        featureType: comp ? comp.type : 'MONASTERY',
        score: pts,
      });
    }
  }

  return actions;
}

/**
 * Place a figure on (x, y, featureId).
 */
export function placeFigure(state, { kind, x, y, featureId }) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const player = state.players[state.currentPlayerIndex];

  const tile = getTile(state.board, x, y);
  if (!tile) return false;
  const fDef = tile.def.features.find((f) => f.id === featureId);
  if (!fDef) return false;
  if (fDef.type === 'GARDEN' && (!state.expansions.abbot || kind !== 'ABBOT')) return false;
  if (kind === 'ABBOT' && fDef.type !== 'MONASTERY' && fDef.type !== 'GARDEN') return false;

  // Deduct from supply
  if (!deductFigureFromSupply(player, kind)) return false;

  state.figures.push({
    id: state.nextFigureId++,
    ownerId: player.id,
    kind,
    x,
    y,
    featureId,
    isTowerCap: false,
  });

  state.historyLog.push(`Turn ${state.turn}: ${player.name} placed ${kind} on ${fDef.type} at (${x}, ${y}).`);

  // Check 20th Anniversary Arrow trigger (REQ-EXP-AN-02)
  if (
    state.expansions.anniversary20 &&
    state.lastPlaced &&
    state.lastPlaced.x === x &&
    state.lastPlaced.y === y &&
    fDef.hasArrow
  ) {
    const arrowType = tile.def.arrowType;
    if (arrowType === 'EXTRA') {
      if (!state.extraTurnUsedThisCycle) {
        state.extraTurnGranted = true;
        state.historyLog.push(`Turn ${state.turn}: Festive Arrow granted an Extra Turn!`);
      }
    } else if (arrowType === 'GLOBAL' || arrowType === 'REINFORCE') {
      if (player.meeples > 0) {
        state.arrowAction = arrowType;
        state.phase = PHASES.ARROW_BONUS;
        return true;
      }
    }
  }

  afterFigureOrAction(state);
  return true;
}

function deductFigureFromSupply(player, kind) {
  switch (kind) {
    case 'MEEPLE': if (player.meeples <= 0) return false; player.meeples--; return true;
    case 'ABBOT': if (player.abbot <= 0) return false; player.abbot--; return true;
    case 'BIG_MEEPLE': if (player.bigMeeple <= 0) return false; player.bigMeeple--; return true;
    case 'BUILDER': if (player.builder <= 0) return false; player.builder--; return true;
    case 'PIG': if (player.pig <= 0) return false; player.pig--; return true;
    case 'MAYOR': if (player.mayor <= 0) return false; player.mayor--; return true;
    case 'WAGON': if (player.wagon <= 0) return false; player.wagon--; return true;
    default: return false;
  }
}

/**
 * Early recall of the active player's Abbot (REQ-UPD-ABB-008).
 */
export function recallAbbot(state) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION || !state.expansions.abbot) return false;
  const player = state.players[state.currentPlayerIndex];
  const abbotFig = state.figures.find((f) => f.ownerId === player.id && f.kind === 'ABBOT');
  if (!abbotFig) return false;

  const comp = traceFeature(state, abbotFig.x, abbotFig.y, abbotFig.featureId);
  const pts = comp ? 1 + comp.neighborCount : 1;
  player.score += pts;
  state.historyLog.push(`Turn ${state.turn}: ${player.name} recalled Abbot at (${abbotFig.x}, ${abbotFig.y}) for +${pts} pts.`);

  applyFairyScoringBonus(state, [abbotFig], 'ABBOT_RECALL');
  returnFigureToSupply(state, abbotFig);

  afterFigureOrAction(state);
  return true;
}

/**
 * Resolve 20th Anniversary Arrow Bonus (GLOBAL or REINFORCE), or pass { skip: true }.
 */
export function resolveArrowBonus(state, choice) {
  if (state.phase !== PHASES.ARROW_BONUS) return false;
  const player = state.players[state.currentPlayerIndex];

  if (!choice || choice.skip) {
    state.arrowAction = null;
    afterFigureOrAction(state);
    return true;
  }

  const { x, y, featureId } = choice;
  const comp = traceFeature(state, x, y, featureId);
  if (!comp || comp.isComplete) return false;

  if (state.arrowAction === 'GLOBAL') {
    if (hasScoringFigure(comp)) return false;
    if (comp.type === 'GARDEN') {
      if (!state.expansions.abbot || player.abbot <= 0) return false;
      player.abbot--;
      state.figures.push({
        id: state.nextFigureId++,
        ownerId: player.id,
        kind: 'ABBOT',
        x,
        y,
        featureId,
        isTowerCap: false,
      });
      state.historyLog.push(`Turn ${state.turn}: ${player.name} used Festive Arrow (GLOBAL) to place Abbot at (${x}, ${y}).`);
      state.arrowAction = null;
      afterFigureOrAction(state);
      return true;
    }
    if (player.meeples <= 0) return false;
  } else if (state.arrowAction === 'REINFORCE') {
    if (comp.type === 'MONASTERY' || comp.type === 'GARDEN' || !hasScoringFigure(comp) || player.meeples <= 0) return false;
  }

  player.meeples--;
  state.figures.push({
    id: state.nextFigureId++,
    ownerId: player.id,
    kind: 'MEEPLE',
    x,
    y,
    featureId,
    isTowerCap: false,
  });
  state.historyLog.push(`Turn ${state.turn}: ${player.name} used Festive Arrow (${state.arrowAction}) to place a Meeple at (${x}, ${y}).`);
  state.arrowAction = null;
  afterFigureOrAction(state);
  return true;
}

/**
 * Get legal targets for ARROW_BONUS phase.
 */
export function getArrowBonusTargets(state) {
  if (state.phase !== PHASES.ARROW_BONUS) return [];
  const player = state.players[state.currentPlayerIndex];
  const targets = [];
  const comps = getAllComponents(state);
  for (const comp of comps) {
    if (comp.isComplete) continue;
    if (comp.type === 'FIELD' && !state.options.enableFarmers) continue;
    if (comp.type === 'GARDEN' && !state.expansions.abbot) continue;
    if (state.arrowAction === 'GLOBAL') {
      if (hasScoringFigure(comp)) continue;
      if (comp.type === 'GARDEN' && player.abbot <= 0) continue;
      if (comp.type !== 'GARDEN' && player.meeples <= 0) continue;
    }
    if (state.arrowAction === 'REINFORCE') {
      if (comp.type === 'MONASTERY' || comp.type === 'GARDEN' || !hasScoringFigure(comp) || player.meeples <= 0) continue;
    }
    const firstNode = comp.nodes.values().next().value;
    const [nx, ny] = firstNode.split(':')[0].split(',').map(Number);
    const fid = firstNode.split(':')[1];
    targets.push({ x: nx, y: ny, featureId: fid, type: comp.type });
  }
  return targets;
}

/**
 * Place a Barn at 4-tile field corner (cx, cy).
 */
export function placeBarn(state, cx, cy) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const player = state.players[state.currentPlayerIndex];
  if (!state.expansions.abbeyMayor || player.barn <= 0) return false;
  const corners = getCornerFieldTiles(state.board, cx, cy);
  if (!corners) return false;

  const comp = traceFeature(state, corners[0].x, corners[0].y, corners[0].featureId);
  if (!comp || comp.barns.length > 0) return false;

  player.barn--;
  state.barns.push({
    id: state.nextFigureId++,
    ownerId: player.id,
    cx,
    cy,
    corners,
  });
  state.historyLog.push(`Turn ${state.turn}: ${player.name} placed their Barn at corner (${cx}, ${cy}).`);

  // Immediately score and return all existing farmers in this field
  if (comp.figures.length > 0) {
    scoreFieldFarmers(state, comp, true, 3);
  }

  afterFigureOrAction(state);
  return true;
}

/**
 * Princess eviction (REQ-EXP-PD-04).
 */
export function evictWithPrincess(state, figureId) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const fig = state.figures.find((f) => f.id === figureId);
  if (!fig || fig.kind === 'BUILDER' || fig.kind === 'PIG' || fig.isTowerCap) return false;

  const player = state.players[state.currentPlayerIndex];
  const owner = state.players[fig.ownerId];
  returnFigureToSupply(state, fig);
  state.historyLog.push(`Turn ${state.turn}: ${player.name}'s Princess evicted ${owner.name}'s ${fig.kind} at (${fig.x}, ${fig.y}).`);
  cleanupOrphanedHelpers(state, fig.x, fig.y, fig.featureId);

  afterFigureOrAction(state);
  return true;
}

/**
 * Build 1 Tower Floor on an uncapped tower at (tx, ty).
 * Transitions to TOWER_CAPTURE if capturable figures exist in range 1..height.
 */
export function buildTowerFloor(state, tx, ty) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const player = state.players[state.currentPlayerIndex];
  const tile = getTile(state.board, tx, ty);
  if (!tile || !tile.def.hasTower || tile.towerCapped || player.towerFloors <= 0) return false;

  player.towerFloors--;
  tile.towerHeight++;
  state.historyLog.push(`Turn ${state.turn}: ${player.name} built Tower floor #${tile.towerHeight} at (${tx}, ${ty}).`);

  const targets = getTowerCaptureTargets(state, tx, ty, tile.towerHeight);
  if (targets.length > 0) {
    state.pendingTowerPos = { x: tx, y: ty };
    state.phase = PHASES.TOWER_CAPTURE;
    return true;
  }

  afterFigureOrAction(state);
  return true;
}

/**
 * Get all capturable figures within orthogonal distance 0..height of (tx, ty).
 */
export function getTowerCaptureTargets(state, tx, ty, height) {
  return state.figures.filter((f) => {
    if (f.isTowerCap) return false;
    const dx = Math.abs(f.x - tx);
    const dy = Math.abs(f.y - ty);
    return (dx === 0 && dy <= height) || (dy === 0 && dx <= height);
  });
}

/**
 * Capture a figure during TOWER_CAPTURE (or skip if figureId === null).
 */
export function captureTowerTarget(state, figureId) {
  if (state.phase !== PHASES.TOWER_CAPTURE) return false;
  const player = state.players[state.currentPlayerIndex];

  if (figureId !== null && figureId !== undefined) {
    const fig = state.figures.find((f) => f.id === figureId);
    if (!fig || fig.isTowerCap) return false;

    // Remove from board
    const idx = state.figures.findIndex((f) => f.id === fig.id);
    if (idx !== -1) state.figures.splice(idx, 1);
    if (state.fairyTarget && state.fairyTarget.figureId === fig.id) {
      state.fairyTarget = null;
    }

    const victim = state.players[fig.ownerId];
    // Check mandatory free 1-for-1 prisoner exchange (REQ-EXP-TW-03)
    const mutualIdx = victim.prisoners.findIndex((p) => p.ownerId === player.id);
    if (mutualIdx !== -1 && fig.ownerId !== player.id) {
      const myReturned = victim.prisoners.splice(mutualIdx, 1)[0];
      giveFigureBackToPlayer(player, myReturned.kind);
      giveFigureBackToPlayer(victim, fig.kind);
      state.historyLog.push(
        `Turn ${state.turn}: ${player.name} captured ${victim.name}'s ${fig.kind} -> immediate free 1-for-1 prisoner exchange!`
      );
    } else if (fig.ownerId === player.id) {
      // Capturing own figure returns it to own supply
      giveFigureBackToPlayer(player, fig.kind);
      state.historyLog.push(`Turn ${state.turn}: ${player.name} captured their own ${fig.kind} back to supply.`);
    } else {
      player.prisoners.push({ ownerId: fig.ownerId, kind: fig.kind });
      state.historyLog.push(`Turn ${state.turn}: ${player.name} captured ${victim.name}'s ${fig.kind} as prisoner!`);
    }

    cleanupOrphanedHelpers(state, fig.x, fig.y, fig.featureId);
  }

  state.pendingTowerPos = null;
  afterFigureOrAction(state);
  return true;
}

function giveFigureBackToPlayer(player, kind) {
  switch (kind) {
    case 'MEEPLE': player.meeples++; break;
    case 'ABBOT': player.abbot++; break;
    case 'BIG_MEEPLE': player.bigMeeple++; break;
    case 'BUILDER': player.builder++; break;
    case 'PIG': player.pig++; break;
    case 'MAYOR': player.mayor++; break;
    case 'WAGON': player.wagon++; break;
  }
}

/**
 * Cap an uncapped Tower (height >= 1) permanently with a standard Meeple.
 */
export function capTower(state, tx, ty) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const player = state.players[state.currentPlayerIndex];
  const tile = getTile(state.board, tx, ty);
  if (!tile || !tile.def.hasTower || tile.towerCapped || tile.towerHeight < 1 || player.meeples <= 0) {
    return false;
  }
  player.meeples--;
  tile.towerCapped = true;
  tile.towerCapOwnerId = player.id;
  state.figures.push({
    id: state.nextFigureId++,
    ownerId: player.id,
    kind: 'MEEPLE',
    x: tx,
    y: ty,
    featureId: 'TOWER_CAP',
    isTowerCap: true,
  });
  state.historyLog.push(`Turn ${state.turn}: ${player.name} capped Tower at (${tx}, ${ty}).`);
  afterFigureOrAction(state);
  return true;
}

/**
 * Move the Fairy next to one of the active player's figures instead of placing a figure.
 */
export function moveFairy(state, figureId) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  const player = state.players[state.currentPlayerIndex];
  const fig = state.figures.find((f) => f.id === figureId && f.ownerId === player.id && !f.isTowerCap);
  if (!fig) return false;

  state.fairyTarget = { figureId: fig.id };
  state.historyLog.push(`Turn ${state.turn}: ${player.name} moved the Fairy to protect their ${fig.kind} at (${fig.x}, ${fig.y}).`);
  afterFigureOrAction(state);
  return true;
}

/**
 * Skip placing a figure or performing an action.
 */
export function skipFigureAction(state) {
  if (state.phase !== PHASES.PLACE_FIGURE_OR_ACTION) return false;
  afterFigureOrAction(state);
  return true;
}

/**
 * Ransom 1 prisoner held by `captorId` for 3 points (REQ-EXP-TW-03).
 */
export function ransomPrisoner(state, captorId) {
  const player = state.players[state.currentPlayerIndex];
  const captor = state.players[captorId];
  if (!captor || player.score < 3) return false;
  const idx = captor.prisoners.findIndex((p) => p.ownerId === player.id);
  if (idx === -1) return false;

  const p = captor.prisoners.splice(idx, 1)[0];
  player.score -= 3;
  captor.score += 3;
  giveFigureBackToPlayer(player, p.kind);
  state.historyLog.push(`Turn ${state.turn}: ${player.name} paid 3 pts to ${captor.name} to ransom their ${p.kind}.`);
  return true;
}

function afterFigureOrAction(state) {
  const placed = state.lastPlaced ? getTile(state.board, state.lastPlaced.x, state.lastPlaced.y) : null;
  if (
    state.expansions.princessDragon &&
    placed &&
    placed.def.hasDragon &&
    state.dragonPos !== null
  ) {
    state.dragonStepsLeft = 6;
    state.dragonVisited = [coordKey(state.dragonPos.x, state.dragonPos.y)];
    state.dragonMoverIndex = state.currentPlayerIndex;
    const moves = getDragonMoves(state);
    if (moves.length > 0) {
      state.phase = PHASES.DRAGON_MOVEMENT;
      state.historyLog.push(`Turn ${state.turn}: Dragon awakened! 6 steps to move.`);
      return;
    }
    state.historyLog.push(`Turn ${state.turn}: Dragon has no legal moves.`);
  }

  resolveScoringAndEndTurn(state);
}

/**
 * Get legal orthogonal steps for the Dragon (cannot revisit or enter Fairy's tile).
 */
export function getDragonMoves(state) {
  if (!state.dragonPos) return [];
  const fairyTile = getFairyTileCoord(state);
  const visitedSet = new Set(state.dragonVisited);
  const moves = [];
  for (const [dx, dy] of EDGE_DELTA) {
    const nx = state.dragonPos.x + dx;
    const ny = state.dragonPos.y + dy;
    const key = coordKey(nx, ny);
    if (!state.board.has(key)) continue;
    if (visitedSet.has(key)) continue;
    if (fairyTile && fairyTile.x === nx && fairyTile.y === ny) continue;
    moves.push({ x: nx, y: ny });
  }
  return moves;
}

export function getFairyTileCoord(state) {
  if (!state.fairyTarget || !state.fairyTarget.figureId) return null;
  const fig = state.figures.find((f) => f.id === state.fairyTarget.figureId);
  return fig ? { x: fig.x, y: fig.y } : null;
}

/**
 * Move Dragon 1 orthogonal step to (nx, ny) during DRAGON_MOVEMENT.
 */
export function moveDragonStep(state, nx, ny) {
  if (state.phase !== PHASES.DRAGON_MOVEMENT) return false;
  const legal = getDragonMoves(state);
  if (!legal.some((m) => m.x === nx && m.y === ny)) return false;

  const mover = state.players[state.dragonMoverIndex];
  state.dragonPos = { x: nx, y: ny };
  state.dragonVisited.push(coordKey(nx, ny));
  state.dragonStepsLeft--;

  // Eat all non-immune figures on (nx, ny) (REQ-CONFLICT-002: Barns & Tower caps are immune)
  const victims = state.figures.filter((f) => f.x === nx && f.y === ny && !f.isTowerCap);
  for (const v of victims) {
    returnFigureToSupply(state, v);
    const owner = state.players[v.ownerId];
    state.historyLog.push(`Turn ${state.turn}: Dragon (${mover.name}) ate ${owner.name}'s ${v.kind} at (${nx}, ${ny})!`);
    cleanupOrphanedHelpers(state, v.x, v.y, v.featureId);
  }

  if (state.dragonStepsLeft <= 0 || getDragonMoves(state).length === 0) {
    state.dragonStepsLeft = 0;
    state.dragonVisited = [];
    resolveScoringAndEndTurn(state);
    return true;
  }

  state.dragonMoverIndex = (state.dragonMoverIndex + 1) % state.players.length;
  return true;
}

function resolveScoringAndEndTurn(state) {
  const { x, y } = state.lastPlaced;
  const placed = getTile(state.board, x, y);
  const completingPlayerId = state.players[state.currentPlayerIndex].id;

  const scoredRoots = new Set();
  const pendingWagons = [];

  // 1. Check Roads & Cities on the placed tile
  if (placed && !placed.def.isAbbey) {
    for (const f of placed.def.features) {
      if (f.type !== 'ROAD' && f.type !== 'CITY') continue;
      const comp = traceFeature(state, x, y, f.id);
      if (!comp || !comp.isComplete || scoredRoots.has(comp.rootKey)) continue;
      scoredRoots.add(comp.rootKey);
      const wagons = scoreComponent(state, comp, false, completingPlayerId);
      for (const w of wagons) pendingWagons.push({ figure: w, completedComp: comp });
    }
  } else if (placed && placed.def.isAbbey) {
    // Abbey closes any adjacent orthogonal Roads or Cities
    for (const [dx, dy] of EDGE_DELTA) {
      const nb = getTile(state.board, x + dx, y + dy);
      if (!nb || nb.def.isAbbey) continue;
      for (const f of nb.def.features) {
        if (f.type !== 'ROAD' && f.type !== 'CITY') continue;
        const comp = traceFeature(state, nb.x, nb.y, f.id);
        if (!comp || !comp.isComplete || scoredRoots.has(comp.rootKey)) continue;
        scoredRoots.add(comp.rootKey);
        const wagons = scoreComponent(state, comp, false, completingPlayerId);
        for (const w of wagons) pendingWagons.push({ figure: w, completedComp: comp });
      }
    }
  }

  // 2. Check Monasteries/Abbeys/Gardens in the 3x3 neighborhood around (x, y)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const mt = getTile(state.board, x + dx, y + dy);
      if (!mt) continue;
      for (const f of mt.def.features) {
        if (f.type !== 'MONASTERY' && (f.type !== 'GARDEN' || !state.expansions.abbot)) continue;
        const comp = traceFeature(state, mt.x, mt.y, f.id);
        if (!comp || !comp.isComplete || scoredRoots.has(comp.rootKey)) continue;
        scoredRoots.add(comp.rootKey);
        const wagons = scoreComponent(state, comp, false, completingPlayerId);
        for (const w of wagons) pendingWagons.push({ figure: w, completedComp: comp });
      }
    }
  }

  if (pendingWagons.length > 0) {
    state.pendingWagons = pendingWagons.map((pw) => ({
      figureId: pw.figure.id,
      ownerId: pw.figure.ownerId,
      fromTiles: Array.from(pw.completedComp.tiles),
    }));
    state.phase = PHASES.WAGON_MOVE;
    return;
  }

  finishTurn(state);
}

/**
 * Get legal destinations for the first pending Wagon in `state.pendingWagons`.
 * Must be an unoccupied, incomplete Road, City, or Monastery adjacent to or on the scored feature's tiles.
 */
export function getWagonMoveTargets(state) {
  if (state.phase !== PHASES.WAGON_MOVE || state.pendingWagons.length === 0) return [];
  const pw = state.pendingWagons[0];
  const candidateCoords = new Set(pw.fromTiles);
  for (const tKey of pw.fromTiles) {
    const [tx, ty] = parseCoordKey(tKey);
    for (const [dx, dy] of EDGE_DELTA) {
      const nKey = coordKey(tx + dx, ty + dy);
      if (state.board.has(nKey)) candidateCoords.add(nKey);
    }
  }

  const seenRoots = new Set();
  const targets = [];
  for (const tKey of candidateCoords) {
    const [tx, ty] = parseCoordKey(tKey);
    const tile = getTile(state.board, tx, ty);
    if (!tile) continue;
    for (const f of tile.def.features) {
      if (f.type !== 'ROAD' && f.type !== 'CITY' && f.type !== 'MONASTERY') continue;
      const comp = traceFeature(state, tx, ty, f.id);
      if (!comp || comp.isComplete || hasScoringFigure(comp) || seenRoots.has(comp.rootKey)) continue;
      seenRoots.add(comp.rootKey);
      targets.push({ x: tx, y: ty, featureId: f.id, type: f.type });
    }
  }
  return targets;
}

/**
 * Move the pending Wagon to target `{ x, y, featureId }` or `{ skip: true }` to return to supply.
 */
export function moveWagon(state, choice) {
  if (state.phase !== PHASES.WAGON_MOVE || state.pendingWagons.length === 0) return false;
  const pw = state.pendingWagons.shift();
  const fig = state.figures.find((f) => f.id === pw.figureId);
  const owner = state.players[pw.ownerId];

  if (fig) {
    if (choice && !choice.skip) {
      fig.x = choice.x;
      fig.y = choice.y;
      fig.featureId = choice.featureId;
      state.historyLog.push(`Turn ${state.turn}: ${owner.name} moved Wagon to (${choice.x}, ${choice.y}).`);
    } else {
      returnFigureToSupply(state, fig);
      state.historyLog.push(`Turn ${state.turn}: ${owner.name} returned Wagon to supply.`);
    }
  }

  if (state.pendingWagons.length === 0) {
    finishTurn(state);
  }
  return true;
}

function finishTurn(state) {
  state.turn++;
  if (
    state.extraTurnGranted &&
    !state.extraTurnUsedThisCycle &&
    (state.riverDeck.length > 0 || state.mainDeck.length > 0)
  ) {
    state.extraTurnUsedThisCycle = true;
    state.extraTurnGranted = false;
    const p = state.players[state.currentPlayerIndex];
    state.historyLog.push(`Turn ${state.turn}: ${p.name} takes their Extra Turn!`);
  } else {
    state.extraTurnGranted = false;
    state.extraTurnUsedThisCycle = false;
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  }

  state.phase = PHASES.DRAW_TILE;
  drawNextTile(state);
}

/**
 * Perform End-Game Scoring (REQ-RULE-001 step 10).
 */
export function endGameScoring(state) {
  state.phase = PHASES.END_GAME_SCORING;
  const comps = getAllComponents(state);

  for (const comp of comps) {
    if (comp.type === 'ROAD' || comp.type === 'CITY' || comp.type === 'MONASTERY' || comp.type === 'GARDEN') {
      if (!comp.isComplete && comp.figures.length > 0) {
        scoreComponent(state, comp, true, null);
      }
    } else if (comp.type === 'FIELD') {
      if (state.options.enableFarmers && comp.figures.length > 0) {
        scoreFieldFarmers(state, comp, false, 3);
      }
      if (comp.barns.length > 0) {
        const completedCities = getFieldCompletedCities(state, comp);
        const pts = completedCities.length * 4;
        if (pts > 0) {
          for (const barn of comp.barns) {
            const p = state.players[barn.ownerId];
            p.score += pts;
            state.historyLog.push(`End-Game: ${p.name}'s Barn scored +${pts} pts (${completedCities.length} cities × 4).`);
          }
        }
      }
    }
  }

  // Trade Goods majorities (+10 pts each)
  if (state.expansions.tradersBuilders) {
    for (const good of ['WINE', 'GRAIN', 'CLOTH']) {
      let maxVal = 0;
      for (const p of state.players) {
        if (p.tradeGoods[good] > maxVal) maxVal = p.tradeGoods[good];
      }
      if (maxVal > 0) {
        for (const p of state.players) {
          if (p.tradeGoods[good] === maxVal) {
            p.score += 10;
            state.historyLog.push(`End-Game: ${p.name} won ${good} majority (${maxVal}) for +10 pts.`);
          }
        }
      }
    }
  }

  let bestScore = -1;
  for (const p of state.players) {
    if (p.score > bestScore) bestScore = p.score;
  }
  state.winners = state.players.filter((p) => p.score === bestScore).map((p) => p.id);
  state.phase = PHASES.GAME_OVER;
  const winnerNames = state.winners.map((id) => state.players[id].name).join(', ');
  state.historyLog.push(`Game Over! Winner(s): ${winnerNames} with ${bestScore} pts.`);
}

/**
 * Single authoritative helper enumerating all genuinely executable non-skip actions
 * for the active player in the current phase (REQ-UPD-TURN-001 & REQ-UPD-TURN-002).
 */
export function getLegalActionsForCurrentPhase(state) {
  const list = [];
  const player = state.players[state.currentPlayerIndex];
  if (!player) return list;

  if (state.phase === PHASES.PLACE_FIGURE_OR_ACTION) {
    const acts = getLegalFigureActions(state);
    for (const a of acts.placeFigures) list.push({ type: 'PLACE_FIGURE', ...a });
    for (const a of acts.abbotRecalls) list.push({ type: 'RECALL_ABBOT', ...a });
    for (const a of acts.princessEvict) list.push({ type: 'PRINCESS_EVICT', ...a });
    for (const a of acts.barnCorners) list.push({ type: 'PLACE_BARN', ...a });
    for (const a of acts.towerBuilds) list.push({ type: 'TOWER_BUILD', ...a });
    for (const a of acts.towerCaps) list.push({ type: 'TOWER_CAP', ...a });
    for (const a of acts.fairyMoves) list.push({ type: 'FAIRY_MOVE', ...a });
    if (state.expansions.tower && player.score >= 3) {
      for (const other of state.players) {
        if (other.id !== player.id && other.prisoners.some((p) => p.ownerId === player.id)) {
          list.push({ type: 'RANSOM_PRISONER', captorId: other.id });
        }
      }
    }
  } else if (state.phase === PHASES.TOWER_CAPTURE && state.pendingTowerPos) {
    const tile = getTile(state.board, state.pendingTowerPos.x, state.pendingTowerPos.y);
    const targets = tile ? getTowerCaptureTargets(state, state.pendingTowerPos.x, state.pendingTowerPos.y, tile.towerHeight) : [];
    for (const t of targets) list.push({ type: 'TOWER_CAPTURE', figureId: t.id });
  } else if (state.phase === PHASES.ARROW_BONUS) {
    for (const t of getArrowBonusTargets(state)) list.push({ type: 'ARROW_BONUS', ...t });
  } else if (state.phase === PHASES.WAGON_MOVE) {
    for (const t of getWagonMoveTargets(state)) list.push({ type: 'WAGON_MOVE', ...t });
  }

  return list;
}

/**
 * Automatically skip optional figure/action/sub-phases when 0 legal actions exist (REQ-UPD-TURN-003).
 * Returns true if an auto-skip was performed.
 */
export function autoAdvanceIfNoActions(state) {
  if (
    state.phase !== PHASES.PLACE_FIGURE_OR_ACTION &&
    state.phase !== PHASES.TOWER_CAPTURE &&
    state.phase !== PHASES.ARROW_BONUS &&
    state.phase !== PHASES.WAGON_MOVE
  ) {
    return false;
  }
  const legal = getLegalActionsForCurrentPhase(state);
  if (legal.length > 0) return false;

  state.historyLog.push(`Turn ${state.turn}: No valid actions available — turn ended automatically.`);
  if (state.phase === PHASES.PLACE_FIGURE_OR_ACTION) return skipFigureAction(state);
  if (state.phase === PHASES.TOWER_CAPTURE) return captureTowerTarget(state, null);
  if (state.phase === PHASES.ARROW_BONUS) return resolveArrowBonus(state, { skip: true });
  if (state.phase === PHASES.WAGON_MOVE) return moveWagon(state, { skip: true });
  return false;
}

/**
 * Serialize GameState to a plain JSON-safe object (REQ-DATA-004).
 */
export function serializeState(state) {
  const boardEntries = [];
  for (const [key, tile] of state.board.entries()) {
    boardEntries.push([
      key,
      {
        x: tile.x,
        y: tile.y,
        tileId: tile.def.id,
        rot: tile.rot,
        towerHeight: tile.towerHeight,
        towerCapped: tile.towerCapped,
        towerCapOwnerId: tile.towerCapOwnerId,
      },
    ]);
  }
  return {
    ...state,
    riverDeck: state.riverDeck.map((d) => d.id),
    mainDeck: state.mainDeck.map((d) => d.id),
    discardedTiles: state.discardedTiles.map((d) => d.id),
    activeTile: state.activeTile ? state.activeTile.id : null,
    board: boardEntries,
  };
}

/**
 * Deserialize a saved JSON object back into a live GameState.
 */
export function deserializeState(raw) {
  const board = new Map();
  for (const [key, t] of raw.board) {
    const def = TILE_BY_ID[t.tileId];
    if (!def) throw new Error(`Unknown tileId in save: ${t.tileId}`);
    board.set(key, {
      x: t.x,
      y: t.y,
      def,
      rot: t.rot,
      towerHeight: t.towerHeight || 0,
      towerCapped: Boolean(t.towerCapped),
      towerCapOwnerId: t.towerCapOwnerId ?? null,
    });
  }
  return {
    ...raw,
    riverDeck: (raw.riverDeck || []).map((id) => TILE_BY_ID[id]).filter(Boolean),
    mainDeck: (raw.mainDeck || []).map((id) => TILE_BY_ID[id]).filter(Boolean),
    discardedTiles: (raw.discardedTiles || []).map((id) => TILE_BY_ID[id]).filter(Boolean),
    activeTile: raw.activeTile ? TILE_BY_ID[raw.activeTile] : null,
    remainingRiver: raw.remainingRiver,
    remainingMain: raw.remainingMain,
    board,
  };
}

/**
 * Sanitize GameState for network broadcast (REQ-MP-003):
 * Strips future un-drawn tile IDs from mainDeck/riverDeck while keeping counts intact.
 */
export function sanitizeStateForNetwork(state) {
  const serialized = serializeState(state);
  return {
    ...serialized,
    riverDeck: [],
    mainDeck: [],
    remainingRiver: state.riverDeck.length,
    remainingMain: state.mainDeck.length,
  };
}
