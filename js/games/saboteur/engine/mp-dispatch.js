import { stepSaboteurBot } from './bot.js';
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

export function getSaboteurActiveSeatIndex(state) {
  if (!state || state.phase === SAB_PHASES.GAME_OVER) return -1;
  if (state.phase === SAB_PHASES.ROUND_END) return 0; // Host advances round
  return state.currentPlayerIndex;
}

export function executeSaboteurValidatedAction(state, seatIndex, action) {
  if (!state || !action) return false;
  const expectedSeat = getSaboteurActiveSeatIndex(state);
  if (seatIndex !== expectedSeat) return false;

  const p = action.payload || {};
  let ok = false;
  switch (action.type) {
    case 'PLAY_PATH':
      ok = playPathCard(state, seatIndex, p.cardIndex, p.x, p.y, p.rot);
      break;
    case 'PLAY_ACTION':
      ok = playActionCard(state, seatIndex, p.cardIndex, p.target || {});
      break;
    case 'SELF_CLEANSE':
      ok = selfCleanse(state, seatIndex, p.cardIndices || [], p.penalty);
      break;
    case 'PASS_DISCARD':
      ok = passAndDiscard(state, seatIndex, p.cardIndices || []);
      break;
    case 'PICK_GOLD':
      ok = pickGoldCard(state, seatIndex, p.goldCardIndex);
      break;
    case 'RESOLVE_THEFT':
      ok = resolveTheft(state, seatIndex, p.victimSeat);
      break;
    case 'NEXT_ROUND':
      ok = startNextRound(state);
      break;
    default:
      ok = false;
  }

  if (!ok) return false;

  // Run any subsequent AI bot turns synchronously on the host
  let guard = 0;
  while (
    state.phase !== SAB_PHASES.GAME_OVER &&
    state.phase !== SAB_PHASES.ROUND_END &&
    guard < 120
  ) {
    const activeIdx = getSaboteurActiveSeatIndex(state);
    const activePlayer = state.players[activeIdx];
    if (!activePlayer || !activePlayer.isBot) break;
    if (!stepSaboteurBot(state)) break;
    guard++;
  }

  return true;
}
