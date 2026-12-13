import { getLegalPlacements, getTile } from './board.js';
import { traceFeature } from './graph.js';
import {
  autoAdvanceIfNoActions,
  buildTowerFloor,
  captureTowerTarget,
  evictWithPrincess,
  getArrowBonusTargets,
  getDragonMoves,
  getLegalActionsForCurrentPhase,
  getLegalFigureActions,
  getTowerCaptureTargets,
  getWagonMoveTargets,
  moveDragonStep,
  moveFairy,
  moveWagon,
  PHASES,
  placeBarn,
  placeFigure,
  placeTile,
  recallAbbot,
  resolveArrowBonus,
  skipFigureAction,
} from './rules.js';

/**
 * Execute one step of AI Bot decision-making for the current phase.
 * Returns true if an action was taken.
 */
export function stepBot(state) {
  const activePlayer = state.players[state.currentPlayerIndex];

  if (state.phase === PHASES.DRAGON_MOVEMENT) {
    const mover = state.players[state.dragonMoverIndex];
    if (!mover?.isBot) return false;
    const moves = getDragonMoves(state);
    if (moves.length === 0) return false;

    // Prefer tiles with opponent figures, avoid tiles with own figures
    let best = moves[0];
    let bestScore = -999;
    for (const m of moves) {
      let s = 0;
      for (const f of state.figures) {
        if (f.x === m.x && f.y === m.y && !f.isTowerCap) {
          s += f.ownerId === mover.id ? -10 : 10;
        }
      }
      if (s > bestScore) {
        bestScore = s;
        best = m;
      }
    }
    return moveDragonStep(state, best.x, best.y);
  }

  if (state.phase === PHASES.WAGON_MOVE) {
    const pw = state.pendingWagons[0];
    const owner = pw ? state.players[pw.ownerId] : null;
    if (!owner?.isBot) return false;
    const targets = getWagonMoveTargets(state);
    if (targets.length > 0) {
      // Prefer City > Monastery > Road
      targets.sort((a, b) => rankType(b.type) - rankType(a.type));
      return moveWagon(state, targets[0]);
    }
    return moveWagon(state, { skip: true });
  }

  if (!activePlayer?.isBot) return false;

  if (state.phase === PHASES.PLACE_TILE && state.activeTile) {
    const placements = getLegalPlacements(state, state.activeTile);
    if (placements.length === 0) return false;

    // Heuristic: pick placement with highest neighbor density + feature synergy
    let best = placements[0];
    let bestScore = -999;
    for (const p of placements) {
      let score = 0;
      // Count orthogonal neighbors (closing features is good)
      for (const [dx, dy] of [[0,-1],[1,0],[0,1],[-1,0]]) {
        if (getTile(state.board, p.x + dx, p.y + dy)) score += 2;
      }
      // Small deterministic tie-breaker
      score += ((p.x * 7 + p.y * 13 + p.rot) & 3) * 0.05;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return placeTile(state, best.x, best.y, best.rot);
  }

  if (state.phase === PHASES.PLACE_FIGURE_OR_ACTION) {
    if (getLegalActionsForCurrentPhase(state).length === 0) {
      return autoAdvanceIfNoActions(state);
    }
    const actions = getLegalFigureActions(state);

    // 1. Princess eviction of an opponent knight
    const oppKnight = actions.princessEvict.find((e) => e.ownerId !== activePlayer.id);
    if (oppKnight) {
      return evictWithPrincess(state, oppKnight.figureId);
    }

    // 2. Place Barn if available
    if (actions.barnCorners.length > 0) {
      const c = actions.barnCorners[0];
      return placeBarn(state, c.cx, c.cy);
    }

    // 3. Place figure on best available feature
    if (actions.placeFigures.length > 0) {
      let best = null;
      let bestVal = -1;
      for (const act of actions.placeFigures) {
        let val = 0;
        if (act.featureType === 'GARDEN') val = 9.5;
        else if (act.featureType === 'MONASTERY') val = act.kind === 'ABBOT' ? 9 : 8.5;
        else if (act.featureType === 'CITY') val = 8;
        else if (act.featureType === 'ROAD') val = 5;
        else if (act.featureType === 'FIELD') val = activePlayer.meeples >= 3 ? 4 : 1;

        if (act.kind === 'BUILDER' || act.kind === 'PIG') val += 3;
        if (act.kind === 'MAYOR') {
          const comp = traceFeature(state, act.x, act.y, act.featureId);
          val = comp && comp.hasShieldCount > 0 ? 10 : 1;
        }
        if (act.kind === 'BIG_MEEPLE') val -= 1;
        if (act.triggersArrow) val += 4;
        if (act.isPortal) val -= 2;

        if (val > bestVal) {
          bestVal = val;
          best = act;
        }
      }
      if (best && bestVal >= 3) {
        return placeFigure(state, best);
      }
    }

    // 4. Recall Abbot if surrounded by >= 6 tiles (score >= 7) or late game
    if (actions.abbotRecalls.length > 0) {
      const rec = actions.abbotRecalls[0];
      if (rec.score >= 7 || state.mainDeck.length <= 12) {
        return recallAbbot(state);
      }
    }

    // 4. Tower build if we can capture an opponent
    if (actions.towerBuilds.length > 0) {
      for (const tb of actions.towerBuilds) {
        const targets = getTowerCaptureTargets(state, tb.x, tb.y, tb.height + 1);
        if (targets.some((t) => t.ownerId !== activePlayer.id)) {
          return buildTowerFloor(state, tb.x, tb.y);
        }
      }
    }

    // 5. Move Fairy to protect own figure
    if (actions.fairyMoves.length > 0 && !state.fairyTarget) {
      return moveFairy(state, actions.fairyMoves[0].figureId);
    }

    return skipFigureAction(state);
  }

  if (state.phase === PHASES.TOWER_CAPTURE) {
    const pos = state.pendingTowerPos;
    const tile = pos ? getTile(state.board, pos.x, pos.y) : null;
    const targets = tile ? getTowerCaptureTargets(state, pos.x, pos.y, tile.towerHeight) : [];
    const opp = targets.find((t) => t.ownerId !== activePlayer.id);
    return captureTowerTarget(state, opp ? opp.id : null);
  }

  if (state.phase === PHASES.ARROW_BONUS) {
    const targets = getArrowBonusTargets(state);
    if (targets.length > 0) {
      targets.sort((a, b) => rankType(b.type) - rankType(a.type));
      return resolveArrowBonus(state, targets[0]);
    }
    return resolveArrowBonus(state, { skip: true });
  }

  return false;
}

function rankType(t) {
  if (t === 'CITY') return 3;
  if (t === 'MONASTERY') return 2;
  if (t === 'ROAD') return 1;
  return 0;
}
