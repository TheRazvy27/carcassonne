import { GOAL_COORDS, getLegalMinePlacements } from './mine.js';
import {
  passAndDiscard,
  pickGoldCard,
  playActionCard,
  playPathCard,
  resolveTheft,
  SAB_PHASES,
  selfCleanse,
  startNextRound,
} from './rules.js';

/**
 * Execute one step of role-aware AI Bot decision-making for Saboteur / Saboteur 2.
 */
export function stepSaboteurBot(state) {
  if (state.phase === SAB_PHASES.GAME_OVER) return false;

  if (state.phase === SAB_PHASES.ROUND_END) {
    return startNextRound(state);
  }

  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.isBot) return false;

  if (state.phase === SAB_PHASES.GOLD_DRAFT) {
    if (state.goldDraftPool.length === 0) return false;
    let bestIdx = 0;
    let bestVal = -1;
    state.goldDraftPool.forEach((g, idx) => {
      if (g.value > bestVal) {
        bestVal = g.value;
        bestIdx = idx;
      }
    });
    return pickGoldCard(state, player.id, bestIdx);
  }

  if (state.phase === SAB_PHASES.THEFT_RESOLUTION) {
    const victims = state.players.filter((p) => p.id !== player.id && p.gold >= 1);
    if (victims.length === 0) return resolveTheft(state, player.id, -1);
    victims.sort((a, b) => b.gold - a.gold);
    return resolveTheft(state, player.id, victims[0].id);
  }

  if (state.phase !== SAB_PHASES.PLAY_TURN) return false;

  if (player.hand.length === 0) {
    return passAndDiscard(state, player.id, []);
  }

  const isSaboteur = player.role === 'SABOTEUR';
  const isGeologist = player.role === 'GEOLOGIST';
  const canBuildPath = player.brokenTools.length === 0 && !player.trapped;

  // 1. Self-fix or Free if blocked
  if (!canBuildPath) {
    for (let i = 0; i < player.hand.length; i++) {
      const c = player.hand[i];
      if (c.kind !== 'ACTION') continue;
      if (c.actionType === 'FREE' && player.trapped) {
        return playActionCard(state, player.id, i, { targetSeat: player.id });
      }
      if (c.actionType === 'FIX_TOOL') {
        const match = c.tools.find((t) => player.brokenTools.includes(t));
        if (match) return playActionCard(state, player.id, i, { targetSeat: player.id, tool: match });
      }
    }
    if (state.saboteur2 && player.hand.length >= 2) {
      const penalty = player.trapped ? 'TRAPPED' : player.brokenTools[0];
      if (penalty && selfCleanse(state, player.id, [0, 1], penalty)) return true;
    }
  }

  // 2. Map peek if unrevealed goals exist
  for (let i = 0; i < player.hand.length; i++) {
    const c = player.hand[i];
    if (c.kind === 'ACTION' && c.actionType === 'MAP') {
      const unknownGoal = GOAL_COORDS.find((gc) => {
        const gt = state.board.get(`${gc.x},${gc.y}`);
        return gt && !gt.revealed && !player.knownGoals[gc.index];
      });
      if (unknownGoal) {
        return playActionCard(state, player.id, i, { goalIndex: unknownGoal.index });
      }
    }
  }

  // 3. Play Path Card if unblocked
  if (canBuildPath) {
    let targetGoal = { x: 8, y: 0 };
    for (const gc of GOAL_COORDS) {
      if (player.knownGoals[gc.index] === 'GOLD') {
        targetGoal = { x: gc.x, y: gc.y };
        break;
      }
    }

    let bestMove = null;
    let bestScore = -9999;

    for (let i = 0; i < player.hand.length; i++) {
      const c = player.hand[i];
      if (c.kind !== 'PATH') continue;
      if (!isSaboteur && !isGeologist && c.isDeadEnd) continue;
      if (isSaboteur && !c.isDeadEnd && player.hand.some((h) => h.kind === 'PATH' && h.isDeadEnd)) continue;

      const placements = getLegalMinePlacements(state.board, c);
      for (const p of placements) {
        let score = 0;
        const distToGoal = Math.abs(p.x - targetGoal.x) + Math.abs(p.y - targetGoal.y);
        if (isSaboteur) {
          score = (c.isDeadEnd ? 25 : 0) + p.x * -1 + Math.abs(p.y) * 2;
        } else if (isGeologist) {
          score = (c.hasCrystal ? 40 : 0) - distToGoal * 0.5;
        } else {
          score = -distToGoal * 4 + p.x * 2;
          if (player.role === 'BLUE_MINER' && c.special === 'DOOR_GREEN') score -= 30;
          if (player.role === 'GREEN_MINER' && c.special === 'DOOR_BLUE') score -= 30;
        }
        if (score > bestScore) {
          bestScore = score;
          bestMove = { cardIndex: i, x: p.x, y: p.y, rot: p.rot };
        }
      }
    }

    if (bestMove) {
      return playPathCard(state, player.id, bestMove.cardIndex, bestMove.x, bestMove.y, bestMove.rot);
    }
  }

  // 4. Play offensive/utility Action Card
  for (let i = 0; i < player.hand.length; i++) {
    const c = player.hand[i];
    if (c.kind !== 'ACTION') continue;

    if (c.actionType === 'THEFT' && state.saboteur2) {
      return playActionCard(state, player.id, i, {});
    }
    if (c.actionType === 'BREAK_TOOL') {
      const tool = c.tools[0];
      const target = state.players.find((p) => p.id !== player.id && !p.brokenTools.includes(tool));
      if (target) return playActionCard(state, player.id, i, { targetSeat: target.id });
    }
    if (c.actionType === 'TRAPPED' && state.saboteur2) {
      const target = state.players.find((p) => p.id !== player.id && !p.trapped);
      if (target) return playActionCard(state, player.id, i, { targetSeat: target.id });
    }
    if (c.actionType === 'INSPECTION' && state.saboteur2) {
      const target = state.players.find((p) => p.id !== player.id && !player.knownRoles[p.id]);
      if (target) return playActionCard(state, player.id, i, { targetSeat: target.id });
    }
    if (c.actionType === 'ROCKFALL' && isSaboteur) {
      for (const tile of state.board.values()) {
        if (!tile.def.isStart && !tile.def.isGoal && tile.x >= 2) {
          return playActionCard(state, player.id, i, { x: tile.x, y: tile.y });
        }
      }
    }
  }

  // 5. Fallback: Pass & Discard
  return passAndDiscard(state, player.id, [0]);
}
