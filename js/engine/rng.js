/**
 * Seedable PRNG (Mulberry32) with FNV-1a string seed hashing.
 * Pure, JSON-serializable state for deterministic replay and autosave.
 */

/**
 * Hash a string or number seed into a 32-bit unsigned integer.
 * @param {string|number} seed
 * @returns {number}
 */
export function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (seed >>> 0) || 0x9e3779b9;
  }
  const str = String(seed ?? Date.now());
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

/**
 * Advance Mulberry32 state by one step.
 * @param {number} state - 32-bit unsigned integer
 * @returns {{ value: number, nextState: number }} value in [0, 1)
 */
export function nextRandom(state) {
  let t = (state + 0x6D2B79F5) >>> 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

/**
 * Fisher-Yates shuffle returning a new array and updated RNG state.
 * @template T
 * @param {T[]} array
 * @param {number} rngState
 * @returns {{ result: T[], rngState: number }}
 */
export function shuffleArray(array, rngState) {
  const result = array.slice();
  let state = rngState >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    const step = nextRandom(state);
    state = step.nextState;
    const j = Math.floor(step.value * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return { result, rngState: state };
}
