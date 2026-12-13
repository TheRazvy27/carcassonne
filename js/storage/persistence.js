import { deserializeState, serializeState } from '../engine/rules.js';

export const AUTOSAVE_KEY = 'carcassonne_ascii_autosave_v1';

/**
 * Save GameState to localStorage.
 */
export function saveAutosave(state) {
  try {
    const json = JSON.stringify(serializeState(state));
    localStorage.setItem(AUTOSAVE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

/**
 * Load GameState from localStorage, or null if absent/invalid.
 */
export function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.board || !parsed.players) return null;
    return deserializeState(parsed);
  } catch {
    return null;
  }
}

export function hasAutosave() {
  try {
    return Boolean(localStorage.getItem(AUTOSAVE_KEY));
  } catch {
    return false;
  }
}

/**
 * Export GameState as a downloadable .json file.
 */
export function exportStateJSON(state) {
  const json = JSON.stringify(serializeState(state), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `carcassonne-turn-${state.turn}-${state.seed}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Parse an imported JSON string into a live GameState.
 */
export function importStateJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  return deserializeState(parsed);
}
