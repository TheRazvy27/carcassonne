import { expandCatalog } from './tile-helpers.js';
import { TILES_BASE } from './tiles-base.js';
import { TILES_RIVER } from './tiles-river.js';
import { TILES_IC } from './tiles-ic.js';
import { TILES_TB } from './tiles-tb.js';
import { TILES_PD } from './tiles-pd.js';
import { TILES_TOWER } from './tiles-tower.js';
import { TILES_AM, TILE_ABBEY } from './tiles-am.js';
import { TILES_ANNIV } from './tiles-anniv.js';

export const EXPANSION_CATALOGS = {
  BASE: TILES_BASE,
  river: TILES_RIVER,
  innsCathedrals: TILES_IC,
  tradersBuilders: TILES_TB,
  princessDragon: TILES_PD,
  tower: TILES_TOWER,
  abbeyMayor: TILES_AM,
  anniversary20: TILES_ANNIV,
};

export const EXPANSION_META = [
  { key: 'abbot', code: 'ABB', name: 'The Abbot', count: 0, defaultOn: true, desc: 'Gardens on 8 Base tiles + 1 Abbot / player (early recall)' },
  { key: 'river', code: 'RIV', name: 'The River', count: 12, desc: '12 river tiles replace the starting tile' },
  { key: 'innsCathedrals', code: 'IC', name: 'Inns & Cathedrals', count: 18, desc: 'Big Meeple (2x), Inns (2pt/tile), Cathedrals (3pt/tile)' },
  { key: 'tradersBuilders', code: 'TB', name: 'Traders & Builders', count: 24, desc: 'Wine/Grain/Cloth tokens, Builder extra turns, Pig (+1/city)' },
  { key: 'princessDragon', code: 'PD', name: 'The Princess & the Dragon', count: 30, desc: 'Volcano, 6-step Dragon, Magic Portal, Princess, Fairy' },
  { key: 'tower', code: 'TW', name: 'The Tower', count: 18, desc: 'Tower floors, capture & ransom prisoners, cap towers' },
  { key: 'abbeyMayor', code: 'AM', name: 'Abbey & Mayor', count: 12, desc: 'Abbey reserve tile, Mayor, Barn, Wagon (+12 draw tiles)' },
  { key: 'anniversary20', code: 'AN', name: '20th Anniversary', count: 15, desc: 'Festive Arrow bonus actions: Extra Turn, Global Place, Reinforce' },
];

/** Map of tileId -> TileDef for O(1) lookup (needed for JSON deserialization). */
export const TILE_BY_ID = Object.create(null);
for (const list of Object.values(EXPANSION_CATALOGS)) {
  for (const def of list) {
    TILE_BY_ID[def.id] = def;
  }
}
TILE_BY_ID[TILE_ABBEY.id] = TILE_ABBEY;

export { TILE_ABBEY };

/**
 * Calculate total draw-stack tile count for a given ExpansionConfig.
 * @param {Object} expansions
 * @returns {number}
 */
export function getTotalTileCount(expansions) {
  let total = 72;
  for (const meta of EXPANSION_META) {
    if (expansions?.[meta.key]) total += meta.count;
  }
  return total;
}

/**
 * Build unshuffled starting tile, river deck, and main deck for an ExpansionConfig.
 * @param {Object} expansions
 */
export function buildDecks(expansions) {
  const baseExpanded = expandCatalog(TILES_BASE);
  let startTile = null;
  let riverStart = null;
  let riverEnd = null;
  const riverMiddle = [];
  const mainPool = [];

  if (expansions?.river) {
    for (const t of expandCatalog(TILES_RIVER)) {
      if (t.isRiverStart) riverStart = t;
      else if (t.isRiverEnd) riverEnd = t;
      else riverMiddle.push(t);
    }
    // D start tile is shuffled into mainDeck as a normal tile
    mainPool.push(...baseExpanded);
  } else {
    for (const t of baseExpanded) {
      if (t.isStart && !startTile) startTile = t;
      else mainPool.push(t);
    }
  }

  for (const meta of EXPANSION_META) {
    if (meta.key === 'river' || meta.key === 'abbot') continue;
    if (expansions?.[meta.key]) {
      mainPool.push(...expandCatalog(EXPANSION_CATALOGS[meta.key]));
    }
  }

  return {
    startTile: expansions?.river ? riverStart : startTile,
    riverMiddle,
    riverEnd,
    mainPool,
  };
}
