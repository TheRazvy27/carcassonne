import { getFieldCompletedCities, traceFeature } from './graph.js';

/**
 * Return figure strength for majority control.
 * @param {string} kind
 * @param {number} cityShieldCount
 * @returns {number}
 */
export function getFigureStrength(kind, cityShieldCount = 0) {
  switch (kind) {
    case 'MEEPLE':
    case 'WAGON':
    case 'ABBOT':
      return 1;
    case 'BIG_MEEPLE':
      return 2;
    case 'MAYOR':
      return cityShieldCount;
    case 'BUILDER':
    case 'PIG':
    default:
      return 0;
  }
}

/**
 * Compute majority winners for a list of figures on a feature.
 * @param {Array} figures
 * @param {number} cityShieldCount
 * @returns {{ winners: number[], maxStrength: number }}
 */
export function computeMajority(figures, cityShieldCount = 0) {
  const strengths = new Map();
  for (const fig of figures) {
    const s = getFigureStrength(fig.kind, cityShieldCount);
    if (s <= 0) continue;
    strengths.set(fig.ownerId, (strengths.get(fig.ownerId) || 0) + s);
  }
  let maxStrength = 0;
  for (const s of strengths.values()) {
    if (s > maxStrength) maxStrength = s;
  }
  if (maxStrength === 0) return { winners: [], maxStrength: 0 };
  const winners = [];
  for (const [pid, s] of strengths.entries()) {
    if (s === maxStrength) winners.push(pid);
  }
  return { winners, maxStrength };
}

/**
 * Return a single figure back to its owner's supply and remove from state.figures.
 */
export function returnFigureToSupply(state, fig) {
  const idx = state.figures.findIndex((f) => f.id === fig.id);
  if (idx !== -1) state.figures.splice(idx, 1);

  const player = state.players[fig.ownerId];
  if (!player) return;
  switch (fig.kind) {
    case 'MEEPLE': player.meeples++; break;
    case 'ABBOT': player.abbot++; break;
    case 'BIG_MEEPLE': player.bigMeeple++; break;
    case 'BUILDER': player.builder++; break;
    case 'PIG': player.pig++; break;
    case 'MAYOR': player.mayor++; break;
    case 'WAGON': player.wagon++; break;
  }
  if (state.fairyTarget && state.fairyTarget.figureId === fig.id) {
    state.fairyTarget = null;
  }
}

/**
 * Check if removing a scoring figure orphaned any Builder or Pig on the same feature,
 * and return orphaned Builders/Pigs to their owners immediately (REQ-EXP-TB-03 / REQ-CONFLICT-003).
 */
export function cleanupOrphanedHelpers(state, x, y, featureId) {
  const comp = traceFeature(state, x, y, featureId);
  if (!comp) return;
  const scoringOwners = new Set();
  for (const f of comp.figures) {
    if (f.kind !== 'BUILDER' && f.kind !== 'PIG') {
      scoringOwners.add(f.ownerId);
    }
  }
  const toReturn = comp.figures.filter(
    (f) => (f.kind === 'BUILDER' || f.kind === 'PIG') && !scoringOwners.has(f.ownerId)
  );
  for (const helper of toReturn) {
    returnFigureToSupply(state, helper);
    const pName = state.players[helper.ownerId]?.name || 'Player';
    state.historyLog.push(`Turn ${state.turn}: ${pName}'s orphaned ${helper.kind} returned to supply.`);
  }
}

/**
 * Calculate points for a ROAD, CITY, or MONASTERY component.
 * @param {Object} comp
 * @param {boolean} isEndGame
 * @returns {number}
 */
export function calculateFeaturePoints(comp, isEndGame = false) {
  if (comp.type === 'ROAD') {
    const tiles = comp.tiles.size;
    if (isEndGame) return comp.hasInn ? 0 : tiles;
    return comp.hasInn ? tiles * 2 : tiles;
  }
  if (comp.type === 'CITY') {
    const tiles = comp.tiles.size;
    const shields = comp.hasShieldCount;
    if (isEndGame) return comp.hasCathedral ? 0 : (tiles + shields);
    return comp.hasCathedral ? (tiles * 3 + shields * 3) : (tiles * 2 + shields * 2);
  }
  if (comp.type === 'MONASTERY' || comp.type === 'GARDEN') {
    return 1 + comp.neighborCount;
  }
  return 0;
}

/**
 * Apply Fairy +3 bonus if any figure in `figures` is currently guarded by the Fairy.
 */
export function applyFairyScoringBonus(state, figures, reason) {
  if (!state.fairyTarget || !state.fairyTarget.figureId) return;
  const guarded = figures.find((f) => f.id === state.fairyTarget.figureId);
  if (guarded) {
    const p = state.players[guarded.ownerId];
    if (p) {
      p.score += 3;
      state.historyLog.push(`Turn ${state.turn}: ${p.name} scored +3 Fairy bonus (${reason}).`);
    }
  }
}

/**
 * Score a completed (or end-game incomplete) ROAD, CITY, or MONASTERY component.
 * Returns any Wagons that were on the component so the caller can prompt for Wagon movement.
 */
export function scoreComponent(state, comp, isEndGame = false, completingPlayerId = null) {
  const { winners } = computeMajority(comp.figures, comp.hasShieldCount);
  const pts = calculateFeaturePoints(comp, isEndGame);

  if (winners.length > 0 && pts > 0) {
    const label = comp.type.toLowerCase();
    for (const pid of winners) {
      state.players[pid].score += pts;
      state.historyLog.push(
        `Turn ${state.turn}: ${state.players[pid].name} scored +${pts} pts for ${isEndGame ? 'incomplete ' : ''}${label} (${comp.tiles.size} tiles).`
      );
    }
  }

  // Fairy +3 bonus applies when the feature scores (in-game or end-game)
  if (pts > 0 || !isEndGame) {
    applyFairyScoringBonus(state, comp.figures, comp.type);
  }

  // Trade Goods (in-game city completion only)
  if (!isEndGame && comp.type === 'CITY' && completingPlayerId !== null) {
    const cp = state.players[completingPlayerId];
    if (cp) {
      for (const good of ['WINE', 'GRAIN', 'CLOTH']) {
        const count = comp.tradeGoods[good] || 0;
        if (count > 0) {
          cp.tradeGoods[good] += count;
          state.historyLog.push(`Turn ${state.turn}: ${cp.name} gained ${count} ${good} token(s).`);
        }
      }
    }
  }

  // Return figures (or collect Wagons for mid-game move)
  const wagons = [];
  if (!isEndGame) {
    const figs = comp.figures.slice();
    for (const fig of figs) {
      if (fig.kind === 'WAGON') {
        wagons.push(fig);
      } else {
        returnFigureToSupply(state, fig);
      }
    }
  }
  return wagons;
}

/**
 * Score farmers on a FIELD component (for Barn placement or End-Game).
 * @param {Object} state
 * @param {Object} fieldComp
 * @param {boolean} isBarnTrigger - true if triggered mid-game by Barn placement or field merge into Barn
 * @param {number} basePerCity - 3 for normal farmer, 1 for farmer merging into an existing Barn field
 */
export function scoreFieldFarmers(state, fieldComp, isBarnTrigger = false, basePerCity = 3) {
  if (!state.options.enableFarmers) return;
  const completedCities = getFieldCompletedCities(state, fieldComp);
  const cityCount = completedCities.length;

  const farmers = fieldComp.figures.filter((f) => f.kind !== 'PIG');
  const pigs = fieldComp.figures.filter((f) => f.kind === 'PIG');

  const { winners } = computeMajority(farmers, 0);
  if (winners.length > 0 && cityCount > 0) {
    for (const pid of winners) {
      const hasPig = pigs.some((p) => p.ownerId === pid);
      const perCity = basePerCity + (hasPig ? 1 : 0);
      const pts = cityCount * perCity;
      state.players[pid].score += pts;
      state.historyLog.push(
        `Turn ${state.turn}: ${state.players[pid].name} scored +${pts} pts for ${isBarnTrigger ? 'Barn-triggered ' : ''}Farm (${cityCount} cities × ${perCity}).`
      );
    }
  }

  if (cityCount > 0) {
    applyFairyScoringBonus(state, fieldComp.figures, 'FIELD');
  }

  if (isBarnTrigger) {
    for (const fig of fieldComp.figures.slice()) {
      returnFigureToSupply(state, fig);
    }
  }
}
