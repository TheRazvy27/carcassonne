/**
 * Shared 8-Color High-Contrast Player Palette & Swatch Picker Helper
 */

export const PLAYER_PALETTE = [
  { index: 0, name: 'Red', color: '#ff4d6d' },
  { index: 1, name: 'Blue', color: '#38bdf8' },
  { index: 2, name: 'Green', color: '#4ade80' },
  { index: 3, name: 'Yellow', color: '#facc15' },
  { index: 4, name: 'Pink', color: '#e879f9' },
  { index: 5, name: 'White', color: '#f8fafc' },
  { index: 6, name: 'Orange', color: '#fb923c' },
  { index: 7, name: 'Teal', color: '#2dd4bf' },
];

const PREF_COLOR_KEY = 'ascii_gamebox_pref_color_v1';

export function getPreferredColorIndex() {
  try {
    const val = localStorage.getItem(PREF_COLOR_KEY);
    if (val === null) return null;
    const n = Number(val);
    return Number.isInteger(n) && n >= 0 && n < PLAYER_PALETTE.length ? n : null;
  } catch {
    return null;
  }
}

export function setPreferredColorIndex(idx) {
  try {
    localStorage.setItem(PREF_COLOR_KEY, String(idx));
  } catch {
    // ignore
  }
}

/**
 * Pick first unused colorIndex from PLAYER_PALETTE.
 */
export function getNextAvailableColorIndex(usedIndices) {
  const used = new Set(usedIndices);
  for (const p of PLAYER_PALETTE) {
    if (!used.has(p.index)) return p.index;
  }
  return 0;
}

/**
 * Render an 8-color swatch bar for a player row.
 * - In local mode: clicking a taken color swaps the two players' colors.
 * - In MP mode: taken colors are dimmed with owner's initial (unless `allowSwap` is true for Host editing bots/open seats).
 */
export function createColorSwatchPicker({
  selectedIndex,
  players,
  selfIndex,
  allowSwap = true,
  onSelect,
}) {
  const wrap = document.createElement('div');
  wrap.className = 'swatch-picker';

  for (const pal of PLAYER_PALETTE) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${pal.index === selectedIndex ? ' selected' : ''}`;
    btn.style.backgroundColor = pal.color;
    btn.title = pal.name;

    const ownerIdx = players.findIndex((p, idx) => idx !== selfIndex && p.colorIndex === pal.index);
    if (ownerIdx !== -1 && !allowSwap) {
      btn.disabled = true;
      btn.classList.add('taken');
      const initial = (players[ownerIdx].name || '?').trim().charAt(0).toUpperCase();
      btn.textContent = initial;
    }

    btn.addEventListener('click', () => {
      onSelect(pal.index, ownerIdx);
    });
    wrap.appendChild(btn);
  }
  return wrap;
}
