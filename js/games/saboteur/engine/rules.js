import { PLAYER_PALETTE } from '../../../core/palette.js';
import { hashSeed, shuffleArray } from '../../../core/rng.js';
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
} from '../data/cards.js';
import {
  checkAndFlipGoals,
  evaluateTreasurePaths,
  GOAL_COORDS,
  isMinePlacementLegal,
  mineKey,
} from './mine.js';

export const SAB_PHASES = {
  PLAY_TURN: 'PLAY_TURN',
  GOLD_DRAFT: 'GOLD_DRAFT',
  THEFT_RESOLUTION: 'THEFT_RESOLUTION',
  ROUND_END: 'ROUND_END',
  GAME_OVER: 'GAME_OVER',
};

/**
 * Create a fresh 3-round Saboteur match state.
 */
export function createSaboteurState(config) {
  const seed = config.seed ?? String(Date.now());
  const rngState = hashSeed(seed);
  const saboteur2 = Boolean(config.saboteur2);
  const privacyCurtain = Boolean(config.privacyCurtain);

  const minP = saboteur2 ? 2 : 3;
  const maxP = saboteur2 ? 12 : 10;
  let playerConfigs = config.players && config.players.length >= minP
    ? config.players.slice(0, maxP)
    : Array.from({ length: minP }, (_, i) => ({
        name: i === 0 ? 'Player 1' : `Bot ${i + 1}`,
        isBot: i > 0,
        colorIndex: i % PLAYER_PALETTE.length,
      }));

  const players = playerConfigs.map((p, idx) => {
    const pal = PLAYER_PALETTE[(p.colorIndex ?? idx) % PLAYER_PALETTE.length];
    return {
      id: idx,
      name: p.name || `Player ${idx + 1}`,
      color: p.color || pal.color,
      colorName: pal.name,
      isBot: Boolean(p.isBot),
      gold: 0,
      role: 'MINER',
      hand: [],
      brokenTools: [], // ['PICKAXE' | 'LANTERN' | 'CART']
      trapped: false,
      theftCount: 0,
      knownGoals: {}, // goalIndex -> 'GOLD' | 'COAL'
      knownRoles: {}, // targetSeatIndex -> roleId
    };
  });

  const goldDeckRes = shuffleArray(buildGoldDeck(), rngState);

  const state = {
    gameId: 'saboteur',
    seed,
    rngState: goldDeckRes.rngState,
    saboteur2,
    privacyCurtain,
    round: 1,
    maxRounds: 3,
    phase: SAB_PHASES.PLAY_TURN,
    players,
    currentPlayerIndex: 0,
    roundStartPlayerIndex: 0,
    lastActivePlayerIndex: 0,
    board: new Map(),
    drawDeck: [],
    discardCount: 0,
    goldDeck: goldDeckRes.result,
    unusedRoleDeck: [],
    roundOutcome: null,
    goldDraftPool: [],
    goldDraftOrder: [],
    goldDraftCursor: 0,
    theftQueue: [], // array of { seatIndex, seq }
    theftOrder: 0,
    lastPlaced: null,
    winners: [],
    historyLog: [`Saboteur match started (${players.length} players, ${saboteur2 ? 'Saboteur 2' : 'Base'}).`],
  };

  setupRound(state, 1);
  return state;
}

/**
 * Initialize a round (1..3): reset board, deal roles & cards.
 */
export function setupRound(state, roundNum) {
  state.round = roundNum;
  state.phase = SAB_PHASES.PLAY_TURN;
  state.board = new Map();
  state.discardCount = 0;
  state.roundOutcome = null;
  state.goldDraftPool = [];
  state.goldDraftOrder = [];
  state.goldDraftCursor = 0;
  state.theftQueue = [];
  state.theftOrder = 0;
  state.lastPlaced = null;

  // Start at (0, 0)
  state.board.set(mineKey(0, 0), {
    x: 0,
    y: 0,
    def: S1_START_CARD,
    rot: 0,
    revealed: true,
  });

  // Shuffle 3 Goal cards at (8, -2), (8, 0), (8, +2)
  const shufGoals = shuffleArray(S1_GOAL_CARDS, state.rngState);
  state.rngState = shufGoals.rngState;
  for (let i = 0; i < 3; i++) {
    const gc = GOAL_COORDS[i];
    state.board.set(mineKey(gc.x, gc.y), {
      x: gc.x,
      y: gc.y,
      goalIndex: i,
      def: shufGoals.result[i],
      rot: 0,
      revealed: false,
    });
  }

  // Roles & Playable Deck
  let rawDeck = [...expandCards(S1_PLAYABLE_PATHS), ...expandCards(S1_ACTION_CARDS)];
  let handSize = 6;
  let rolePool = [];

  if (state.saboteur2) {
    rawDeck = [...rawDeck, ...expandCards(S2_PLAYABLE_PATHS), ...expandCards(S2_ACTION_CARDS)];
    const shufDeck = shuffleArray(rawDeck, state.rngState);
    state.rngState = shufDeck.rngState;
    // Remove 10 random cards face-down before round (REQ-SAB2-001)
    state.drawDeck = shufDeck.result.slice(10);
    rolePool = S2_ROLES_POOL.slice();
    handSize = 6;
  } else {
    const shufDeck = shuffleArray(rawDeck, state.rngState);
    state.rngState = shufDeck.rngState;
    state.drawDeck = shufDeck.result;
    const baseCfg = getBaseRolePool(state.players.length);
    rolePool = baseCfg.roles;
    handSize = baseCfg.handSize;
  }

  const shufRoles = shuffleArray(rolePool, state.rngState);
  state.rngState = shufRoles.rngState;

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    p.role = shufRoles.result[i];
    p.hand = state.drawDeck.splice(0, handSize);
    p.brokenTools = [];
    p.trapped = false;
    p.theftCount = 0;
    p.knownGoals = {};
    p.knownRoles = {};
  }
  state.unusedRoleDeck = shufRoles.result.slice(state.players.length);

  state.currentPlayerIndex = state.roundStartPlayerIndex;
  state.historyLog.push(`Round ${roundNum} started (${state.players[state.currentPlayerIndex].name} goes first).`);
}

function drawCards(state, player, count) {
  for (let i = 0; i < count; i++) {
    if (state.drawDeck.length === 0) break;
    player.hand.push(state.drawDeck.shift());
  }
}

function removeCardFromHand(player, cardIndex) {
  if (cardIndex < 0 || cardIndex >= player.hand.length) return null;
  return player.hand.splice(cardIndex, 1)[0];
}

/**
 * Play a Path Card at (x, y, rot).
 */
export function playPathCard(state, playerIndex, cardIndex, x, y, rot) {
  if (state.phase !== SAB_PHASES.PLAY_TURN || playerIndex !== state.currentPlayerIndex) return false;
  const player = state.players[playerIndex];
  if (player.brokenTools.length > 0 || player.trapped) return false;

  const cardDef = player.hand[cardIndex];
  if (!cardDef || cardDef.kind !== 'PATH') return false;
  if (!isMinePlacementLegal(state.board, cardDef, x, y, rot)) return false;

  removeCardFromHand(player, cardIndex);
  state.board.set(mineKey(x, y), {
    x,
    y,
    def: cardDef,
    rot,
    revealed: true,
  });
  state.lastPlaced = { x, y };
  state.historyLog.push(`R${state.round}: ${player.name} placed ${cardDef.label} at (${x}, ${y}).`);

  // Check if any face-down Goal card was reached and flipped
  const flipped = checkAndFlipGoals(state.board, x, y, rot, cardDef);
  let goldReached = false;
  for (const g of flipped) {
    state.historyLog.push(`R${state.round}: Goal #${g.goalIndex + 1} flipped -> ${g.def.goalType}!`);
    if (g.def.goalType === 'GOLD') {
      goldReached = true;
    }
  }

  drawCards(state, player, 1);

  if (goldReached) {
    finishRound(state, true, playerIndex);
    return true;
  }

  advanceSaboteurTurn(state);
  return true;
}

/**
 * Play an Action Card from hand.
 */
export function playActionCard(state, playerIndex, cardIndex, target = {}) {
  if (state.phase !== SAB_PHASES.PLAY_TURN || playerIndex !== state.currentPlayerIndex) return false;
  const player = state.players[playerIndex];
  const cardDef = player.hand[cardIndex];
  if (!cardDef || cardDef.kind !== 'ACTION') return false;

  const type = cardDef.actionType;
  let shouldDrawOne = true;

  if (type === 'BREAK_TOOL') {
    const tPlayer = state.players[target.targetSeat];
    const tool = cardDef.tools[0];
    if (!tPlayer || tPlayer.brokenTools.includes(tool)) return false;
    tPlayer.brokenTools.push(tool);
    state.historyLog.push(`R${state.round}: ${player.name} broke ${tPlayer.name}'s ${tool}.`);
  } else if (type === 'FIX_TOOL') {
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer) return false;
    const toolToFix = target.tool && cardDef.tools.includes(target.tool)
      ? target.tool
      : cardDef.tools.find((t) => tPlayer.brokenTools.includes(t));
    if (!toolToFix || !tPlayer.brokenTools.includes(toolToFix)) return false;
    tPlayer.brokenTools = tPlayer.brokenTools.filter((t) => t !== toolToFix);
    state.historyLog.push(`R${state.round}: ${player.name} repaired ${tPlayer.name}'s ${toolToFix}.`);
  } else if (type === 'MAP') {
    const goalCoord = GOAL_COORDS[target.goalIndex];
    if (!goalCoord) return false;
    const goalTile = state.board.get(mineKey(goalCoord.x, goalCoord.y));
    if (!goalTile || goalTile.revealed) return false;
    player.knownGoals[target.goalIndex] = goalTile.def.goalType;
    state.historyLog.push(`R${state.round}: ${player.name} peeked at Goal #${target.goalIndex + 1} with a Map.`);
  } else if (type === 'ROCKFALL') {
    const tile = state.board.get(mineKey(target.x, target.y));
    if (!tile || tile.def.isStart || tile.def.isGoal) return false;
    state.board.delete(mineKey(target.x, target.y));
    state.historyLog.push(`R${state.round}: ${player.name} used Rockfall on (${target.x}, ${target.y})!`);
  } else if (type === 'THEFT') {
    if (!state.saboteur2) return false;
    player.theftCount++;
    state.theftOrder++;
    state.theftQueue.push({ seatIndex: playerIndex, order: state.theftOrder });
    state.historyLog.push(`R${state.round}: ${player.name} played Theft face-up.`);
  } else if (type === 'HANDS_OFF') {
    if (!state.saboteur2) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer || tPlayer.theftCount <= 0) return false;
    tPlayer.theftCount--;
    // Remove most recent theft entry for targetSeat
    for (let i = state.theftQueue.length - 1; i >= 0; i--) {
      if (state.theftQueue[i].seatIndex === target.targetSeat) {
        state.theftQueue.splice(i, 1);
        break;
      }
    }
    state.historyLog.push(`R${state.round}: ${player.name} removed Theft from ${tPlayer.name} (Hands Off!).`);
  } else if (type === 'TRAPPED') {
    if (!state.saboteur2) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer || tPlayer.id === playerIndex || tPlayer.trapped) return false;
    tPlayer.trapped = true;
    state.historyLog.push(`R${state.round}: ${player.name} Trapped ${tPlayer.name}!`);
  } else if (type === 'FREE') {
    if (!state.saboteur2) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer || !tPlayer.trapped) return false;
    tPlayer.trapped = false;
    state.historyLog.push(`R${state.round}: ${player.name} freed ${tPlayer.name}!`);
  } else if (type === 'SWAP_HAND') {
    if (!state.saboteur2) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer || tPlayer.id === playerIndex) return false;
    removeCardFromHand(player, cardIndex);
    state.discardCount++;
    const temp = player.hand;
    player.hand = tPlayer.hand;
    tPlayer.hand = temp;
    drawCards(state, tPlayer, 1); // target immediately draws 1 (REQ-SAB2-004)
    state.historyLog.push(`R${state.round}: ${player.name} swapped hands with ${tPlayer.name}!`);
    advanceSaboteurTurn(state);
    return true;
  } else if (type === 'INSPECTION') {
    if (!state.saboteur2) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer || tPlayer.id === playerIndex) return false;
    player.knownRoles[tPlayer.id] = tPlayer.role;
    state.historyLog.push(`R${state.round}: ${player.name} secretly inspected ${tPlayer.name}'s role.`);
  } else if (type === 'SWAP_HATS') {
    if (!state.saboteur2 || state.unusedRoleDeck.length === 0) return false;
    const tPlayer = state.players[target.targetSeat];
    if (!tPlayer) return false;
    const newRole = state.unusedRoleDeck.shift();
    state.unusedRoleDeck.push(tPlayer.role);
    tPlayer.role = newRole;
    // Any previous inspections of tPlayer are now stale
    for (const pl of state.players) {
      delete pl.knownRoles[tPlayer.id];
    }
    state.historyLog.push(`R${state.round}: ${player.name} played Swap Hats on ${tPlayer.name}!`);
  } else {
    return false;
  }

  removeCardFromHand(player, cardIndex);
  state.discardCount++;
  if (shouldDrawOne) drawCards(state, player, 1);
  advanceSaboteurTurn(state);
  return true;
}

/**
 * Saboteur 2 Self-Cleanse: discard 2 cards to remove 1 broken tool or Trapped!, then draw 1.
 */
export function selfCleanse(state, playerIndex, cardIndices, penalty) {
  if (!state.saboteur2 || state.phase !== SAB_PHASES.PLAY_TURN || playerIndex !== state.currentPlayerIndex) {
    return false;
  }
  const player = state.players[playerIndex];
  const unique = Array.from(new Set(cardIndices)).sort((a, b) => b - a);
  if (unique.length !== 2) return false;
  if (unique.some((i) => i < 0 || i >= player.hand.length)) return false;

  if (penalty === 'TRAPPED') {
    if (!player.trapped) return false;
    player.trapped = false;
  } else if (player.brokenTools.includes(penalty)) {
    player.brokenTools = player.brokenTools.filter((t) => t !== penalty);
  } else {
    return false;
  }

  for (const idx of unique) {
    removeCardFromHand(player, idx);
    state.discardCount++;
  }
  drawCards(state, player, 1);
  state.historyLog.push(`R${state.round}: ${player.name} discarded 2 cards to cleanse ${penalty}.`);
  advanceSaboteurTurn(state);
  return true;
}

/**
 * Pass & Discard: 1 card in Base, or 1–3 cards in Saboteur 2 (drawing same number).
 */
export function passAndDiscard(state, playerIndex, cardIndices) {
  if (state.phase !== SAB_PHASES.PLAY_TURN || playerIndex !== state.currentPlayerIndex) return false;
  const player = state.players[playerIndex];
  const maxDiscard = state.saboteur2 ? 3 : 1;

  if (player.hand.length === 0) {
    advanceSaboteurTurn(state);
    return true;
  }

  const unique = Array.from(new Set(cardIndices)).sort((a, b) => b - a);
  if (unique.length < 1 || unique.length > maxDiscard) return false;
  if (unique.some((i) => i < 0 || i >= player.hand.length)) return false;

  for (const idx of unique) {
    removeCardFromHand(player, idx);
    state.discardCount++;
  }
  drawCards(state, player, unique.length);
  state.historyLog.push(`R${state.round}: ${player.name} passed and discarded ${unique.length} card(s).`);
  advanceSaboteurTurn(state);
  return true;
}

function advanceSaboteurTurn(state) {
  state.lastActivePlayerIndex = state.currentPlayerIndex;

  // Check if deck and all hands are empty -> Saboteurs win!
  const allHandsEmpty = state.players.every((p) => p.hand.length === 0);
  if (state.drawDeck.length === 0 && allHandsEmpty) {
    finishRound(state, false, state.currentPlayerIndex);
    return;
  }

  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const nextIdx = (state.currentPlayerIndex + step) % n;
    if (state.players[nextIdx].hand.length > 0 || state.drawDeck.length > 0) {
      state.currentPlayerIndex = nextIdx;
      return;
    }
  }
  finishRound(state, false, state.currentPlayerIndex);
}

function finishRound(state, goldReached, triggeringPlayerIndex) {
  if (!state.saboteur2) {
    finishBaseRound(state, goldReached, triggeringPlayerIndex);
  } else {
    finishSaboteur2Round(state, goldReached, triggeringPlayerIndex);
  }
}

function finishBaseRound(state, goldReached, triggeringPlayerIndex) {
  const n = state.players.length;
  if (goldReached) {
    const miners = state.players.filter((p) => p.role === 'MINER');
    const drawCount = Math.min(state.goldDeck.length, n === 10 ? 9 : n);
    state.goldDraftPool = state.goldDeck.splice(0, drawCount);

    // Counter-clockwise starting with triggering miner (or miner counter-clockwise from saboteur)
    const order = [];
    for (let step = 0; step < n; step++) {
      const idx = (triggeringPlayerIndex - step + n) % n;
      if (state.players[idx].role === 'MINER') order.push(idx);
    }
    state.goldDraftOrder = order;
    state.goldDraftCursor = 0;
    state.roundOutcome = { winnerTeam: 'MINERS', goldReached: true, gpAwarded: {} };
    if (order.length > 0 && state.goldDraftPool.length > 0) {
      state.phase = SAB_PHASES.GOLD_DRAFT;
      state.currentPlayerIndex = order[0];
      state.historyLog.push(`R${state.round}: Gold Miners reached the Treasure! Drafting gold...`);
    } else {
      concludeRoundOrMatch(state);
    }
    return;
  }

  // Saboteurs win
  const saboteurs = state.players.filter((p) => p.role === 'SABOTEUR');
  let gp = 0;
  if (saboteurs.length === 1) gp = 4;
  else if (saboteurs.length === 2 || saboteurs.length === 3) gp = 3;
  else if (saboteurs.length >= 4) gp = 2;

  const gpAwarded = {};
  for (const s of saboteurs) {
    s.gold += gp;
    gpAwarded[s.id] = gp;
  }
  state.roundOutcome = { winnerTeam: 'SABOTEURS', goldReached: false, gpAwarded };
  state.historyLog.push(`R${state.round}: Saboteurs win! (${saboteurs.length} Saboteur(s) earn ${gp} Gold each).`);
  concludeRoundOrMatch(state);
}

/**
 * Pick a Gold Card during Base Game GOLD_DRAFT.
 */
export function pickGoldCard(state, playerIndex, goldCardIndex) {
  if (state.phase !== SAB_PHASES.GOLD_DRAFT || playerIndex !== state.currentPlayerIndex) return false;
  if (goldCardIndex < 0 || goldCardIndex >= state.goldDraftPool.length) return false;

  const card = state.goldDraftPool.splice(goldCardIndex, 1)[0];
  const player = state.players[playerIndex];
  player.gold += card.value;
  state.roundOutcome.gpAwarded[player.id] = (state.roundOutcome.gpAwarded[player.id] || 0) + card.value;
  state.historyLog.push(`R${state.round}: ${player.name} drafted ${card.value} Gold.`);

  state.goldDraftCursor++;
  if (state.goldDraftCursor >= state.goldDraftOrder.length || state.goldDraftPool.length === 0) {
    concludeRoundOrMatch(state);
  } else {
    state.currentPlayerIndex = state.goldDraftOrder[state.goldDraftCursor];
  }
  return true;
}

function finishSaboteur2Round(state, goldReached, triggeringPlayerIndex) {
  const gpAwarded = {};
  const eligible = state.players.filter((p) => !p.trapped);
  let winners = [];
  let winnerLabel = '';

  if (goldReached) {
    const { blueOpen, greenOpen } = evaluateTreasurePaths(state.board);
    const trig = state.players[triggeringPlayerIndex];
    let blueWins = false;
    let greenWins = false;

    if (trig.role === 'BLUE_MINER') {
      if (blueOpen) blueWins = true;
      else if (greenOpen) greenWins = true;
    } else if (trig.role === 'GREEN_MINER') {
      if (greenOpen) greenWins = true;
      else if (blueOpen) blueWins = true;
    } else {
      blueWins = blueOpen;
      greenWins = greenOpen;
    }

    winners = eligible.filter((p) => {
      if (p.role === 'BLUE_MINER') return blueWins;
      if (p.role === 'GREEN_MINER') return greenWins;
      if (p.role === 'BOSS') return true;
      if (p.role === 'PROFITEER') return true;
      return false;
    });
    winnerLabel = 'TREASURE';
  } else {
    winners = eligible.filter((p) => p.role === 'SABOTEUR' || p.role === 'PROFITEER');
    winnerLabel = 'SABOTEURS';
  }

  const wCount = winners.length;
  const baseTable = { 1: 5, 2: 4, 3: 3, 4: 2 };
  const baseGP = wCount === 0 ? 0 : (baseTable[wCount] ?? 1);

  for (const w of winners) {
    let amt = baseGP;
    if (w.role === 'BOSS') amt = Math.max(0, baseGP - 1);
    else if (w.role === 'PROFITEER') amt = Math.max(0, baseGP - 2);
    w.gold += amt;
    gpAwarded[w.id] = amt;
  }

  // Geologists: count visible CRYSTAL cards on board
  const geologists = eligible.filter((p) => p.role === 'GEOLOGIST');
  if (geologists.length > 0) {
    let crystals = 0;
    for (const tile of state.board.values()) {
      if (tile.revealed && tile.def.hasCrystal) crystals++;
    }
    const geoGP = Math.floor(crystals / geologists.length);
    for (const g of geologists) {
      g.gold += geoGP;
      gpAwarded[g.id] = (gpAwarded[g.id] || 0) + geoGP;
    }
  }

  state.roundOutcome = { winnerTeam: winnerLabel, goldReached, gpAwarded, baseGP };
  state.historyLog.push(`R${state.round}: Round ended (${winnerLabel}, Base GP=${baseGP}).`);

  // Check Theft Resolution (REQ-SAB2-005): untrapped thieves, most recently played Theft first
  const activeThefts = state.theftQueue
    .slice()
    .reverse()
    .filter((t) => !state.players[t.seatIndex].trapped);

  if (activeThefts.length > 0 && state.players.some((p) => p.gold > 0)) {
    state.theftQueue = activeThefts;
    state.phase = SAB_PHASES.THEFT_RESOLUTION;
    state.currentPlayerIndex = activeThefts[0].seatIndex;
    return;
  }

  concludeRoundOrMatch(state);
}

/**
 * Resolve 1 Theft action during THEFT_RESOLUTION.
 */
export function resolveTheft(state, thiefSeat, victimSeat) {
  if (state.phase !== SAB_PHASES.THEFT_RESOLUTION || thiefSeat !== state.currentPlayerIndex) return false;
  const hasAnyVictim = state.players.some((p) => p.id !== thiefSeat && p.gold >= 1);

  if (hasAnyVictim) {
    const victim = state.players[victimSeat];
    if (!victim || victim.id === thiefSeat || victim.gold < 1) return false;
    victim.gold -= 1;
    state.players[thiefSeat].gold += 1;
    state.historyLog.push(`R${state.round}: ${state.players[thiefSeat].name} stole 1 GP from ${victim.name}!`);
  }

  state.theftQueue.shift();
  if (state.theftQueue.length === 0 || !state.players.some((p) => p.gold > 0)) {
    concludeRoundOrMatch(state);
  } else {
    state.currentPlayerIndex = state.theftQueue[0].seatIndex;
  }
  return true;
}

function concludeRoundOrMatch(state) {
  if (state.round >= state.maxRounds) {
    let best = -1;
    for (const p of state.players) {
      if (p.gold > best) best = p.gold;
    }
    state.winners = state.players.filter((p) => p.gold === best).map((p) => p.id);
    state.phase = SAB_PHASES.GAME_OVER;
    const names = state.winners.map((id) => state.players[id].name).join(', ');
    state.historyLog.push(`Match Over! Winner(s): ${names} with ${best} Gold!`);
  } else {
    state.phase = SAB_PHASES.ROUND_END;
  }
}

export function startNextRound(state) {
  if (state.phase !== SAB_PHASES.ROUND_END) return false;
  state.roundStartPlayerIndex = (state.lastActivePlayerIndex + 1) % state.players.length;
  setupRound(state, state.round + 1);
  return true;
}

/**
 * Split Saboteur state into { publicState, privateBySeat } for strict anti-cheat filtering (REQ-PRIV-002).
 */
export function sanitizeSaboteurStateForNetwork(state) {
  const boardEntries = [];
  for (const [k, tile] of state.board.entries()) {
    boardEntries.push([
      k,
      {
        x: tile.x,
        y: tile.y,
        cardId: tile.revealed ? tile.def.id : 'FACE_DOWN_GOAL',
        goalIndex: tile.goalIndex ?? null,
        rot: tile.rot,
        revealed: tile.revealed,
      },
    ]);
  }

  const publicPlayers = state.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    colorName: p.colorName,
    isBot: p.isBot,
    gold: p.gold,
    handCount: p.hand.length,
    brokenTools: p.brokenTools.slice(),
    trapped: p.trapped,
    theftCount: p.theftCount,
    revealedRole: state.phase === SAB_PHASES.ROUND_END || state.phase === SAB_PHASES.GAME_OVER ? p.role : null,
  }));

  const publicState = {
    gameId: 'saboteur',
    seed: state.seed,
    saboteur2: state.saboteur2,
    round: state.round,
    maxRounds: state.maxRounds,
    phase: state.phase,
    players: publicPlayers,
    currentPlayerIndex: state.currentPlayerIndex,
    remainingDeck: state.drawDeck.length,
    discardCount: state.discardCount,
    goldDraftPool: state.goldDraftPool.map((g, idx) => ({ idx, masked: true, value: g.value })),
    roundOutcome: state.roundOutcome,
    lastPlaced: state.lastPlaced,
    winners: state.winners,
    board: boardEntries,
    historyLog: state.historyLog.slice(-50),
  };

  const privateBySeat = {};
  for (const p of state.players) {
    privateBySeat[String(p.id)] = {
      seatIndex: p.id,
      role: p.role,
      hand: p.hand.map((c) => c.id),
      knownGoals: { ...p.knownGoals },
      knownRoles: { ...p.knownRoles },
    };
  }

  return { publicState, privateBySeat };
}

/**
 * Reconstruct a client-side Saboteur mirror from { publicState, privateState }.
 */
export function hydrateSaboteurClientState(publicState, privateState) {
  const board = new Map();
  for (const [k, t] of publicState.board) {
    const def = t.revealed
      ? CARD_BY_ID[t.cardId]
      : { id: 'FACE_DOWN_GOAL', kind: 'PATH', isGoal: true, edges: [1, 1, 1, 1], links: [[0, 1, 2, 3]], label: 'Unrevealed Goal' };
    board.set(k, {
      x: t.x,
      y: t.y,
      goalIndex: t.goalIndex,
      def,
      rot: t.rot,
      revealed: t.revealed,
    });
  }

  const players = publicState.players.map((p) => {
    const isMe = privateState && privateState.seatIndex === p.id;
    return {
      ...p,
      role: isMe ? privateState.role : p.revealedRole,
      hand: isMe ? (privateState.hand || []).map((id) => CARD_BY_ID[id]).filter(Boolean) : [],
      knownGoals: isMe ? (privateState.knownGoals || {}) : {},
      knownRoles: isMe ? (privateState.knownRoles || {}) : {},
    };
  });

  return {
    ...publicState,
    board,
    players,
    drawDeck: new Array(publicState.remainingDeck || 0),
  };
}
