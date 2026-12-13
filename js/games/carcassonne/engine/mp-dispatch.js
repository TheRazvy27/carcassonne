import { stepBot } from './bot.js';
import {
  autoAdvanceIfNoActions,
  buildTowerFloor,
  capTower,
  captureTowerTarget,
  evictWithPrincess,
  moveDragonStep,
  moveFairy,
  moveWagon,
  PHASES,
  placeAbbey,
  placeBarn,
  placeFigure,
  placeTile,
  ransomPrisoner,
  recallAbbot,
  resolveArrowBonus,
  skipFigureAction,
} from './rules.js';

/**
 * Determine which seatIndex is legally allowed to act right now in Carcassonne.
 */
export function getActiveSeatIndex(state) {
  if (!state || state.phase === PHASES.GAME_OVER) return -1;
  if (state.phase === PHASES.DRAGON_MOVEMENT) return state.dragonMoverIndex;
  if (state.phase === PHASES.WAGON_MOVE && state.pendingWagons.length > 0) {
    return state.pendingWagons[0].ownerId;
  }
  return state.currentPlayerIndex;
}

/**
 * Host-authoritative action executor for Carcassonne.
 */
export function executeValidatedAction(state, seatIndex, action) {
  if (!state || !action) return false;
  const expectedSeat = getActiveSeatIndex(state);
  if (seatIndex !== expectedSeat) return false;

  const p = action.payload || {};
  let ok = false;
  switch (action.type) {
    case 'PLACE_TILE': ok = placeTile(state, p.x, p.y, p.rot); break;
    case 'PLACE_ABBEY': ok = placeAbbey(state, p.x, p.y); break;
    case 'PLACE_FIGURE': ok = placeFigure(state, p); break;
    case 'RECALL_ABBOT': ok = recallAbbot(state); break;
    case 'PRINCESS_EVICT': ok = evictWithPrincess(state, p.figureId); break;
    case 'PLACE_BARN': ok = placeBarn(state, p.cx, p.cy); break;
    case 'TOWER_BUILD': ok = buildTowerFloor(state, p.x, p.y); break;
    case 'TOWER_CAP': ok = capTower(state, p.x, p.y); break;
    case 'TOWER_CAPTURE': ok = captureTowerTarget(state, p.figureId); break;
    case 'FAIRY_MOVE': ok = moveFairy(state, p.figureId); break;
    case 'SKIP_FIGURE': ok = skipFigureAction(state); break;
    case 'RANSOM_PRISONER': ok = ransomPrisoner(state, p.captorId); break;
    case 'MOVE_DRAGON': ok = moveDragonStep(state, p.x, p.y); break;
    case 'ARROW_BONUS': ok = resolveArrowBonus(state, p); break;
    case 'WAGON_MOVE': ok = moveWagon(state, p); break;
    default: ok = false;
  }

  if (!ok) return false;

  autoAdvanceIfNoActions(state);

  let guard = 0;
  while (state.phase !== PHASES.GAME_OVER && guard < 120) {
    const activeIdx = getActiveSeatIndex(state);
    const activePlayer = state.players[activeIdx];
    if (!activePlayer || !activePlayer.isBot) break;
    if (!stepBot(state)) break;
    guard++;
  }

  return true;
}
