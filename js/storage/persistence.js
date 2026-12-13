import { deserializeState, serializeState } from '../games/carcassonne/engine/rules.js';

export const AUTOSAVE_KEYS = {
  carcassonne: 'carcassonne_ascii_autosave_v1',
  saboteur: 'saboteur_ascii_autosave_v1',
};

export function saveAutosave(state, gameId = 'carcassonne') {
  try {
    const key = AUTOSAVE_KEYS[gameId] || AUTOSAVE_KEYS.carcassonne;
    const payload = gameId === 'carcassonne' ? serializeState(state) : state;
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadAutosave(gameId = 'carcassonne') {
  try {
    const key = AUTOSAVE_KEYS[gameId] || AUTOSAVE_KEYS.carcassonne;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed) return null;
    if (gameId === 'carcassonne') {
      if (!parsed.board || !parsed.players) return null;
      return deserializeState(parsed);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasAutosave(gameId = 'carcassonne') {
  try {
    const key = AUTOSAVE_KEYS[gameId] || AUTOSAVE_KEYS.carcassonne;
    return Boolean(localStorage.getItem(key));
  } catch {
    return false;
  }
}

export function exportStateJSON(state, prefix = 'carcassonne') {
  const payload = prefix === 'carcassonne' ? serializeState(state) : state;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${prefix}-save-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importStateJSON(jsonText, gameId = 'carcassonne') {
  const parsed = JSON.parse(jsonText);
  return gameId === 'carcassonne' ? deserializeState(parsed) : parsed;
}
