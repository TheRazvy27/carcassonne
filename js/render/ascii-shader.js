/**
 * 48x24 High-Resolution Colored ASCII Shader & Offscreen Tile Cache
 * Upgrade specification: update.md §4 (192x192 supersampled -> 48x24 colored ASCII)
 */

import { rotateAnchor, rotatePort, PORT_EDGE } from '../data/tile-helpers.js';

export const COLS = 48;
export const ROWS = 24;
export const SUPERSAMPLE_W = 192; // 48 * 4
export const SUPERSAMPLE_H = 192; // 24 * 8

// Cell pixel size at base 1.0x zoom (1:2 char aspect -> 48*8 = 384, 24*16 = 384 square)
export const BASE_CELL_W = 8;
export const BASE_CELL_H = 16;
export const TILE_PX_SIZE = COLS * BASE_CELL_W; // 384x384 logical px per tile at 1.0x

const FONT_FAMILY = '"SF Mono", "JetBrains Mono", "Cascadia Mono", "Consolas", "Menlo", "DejaVu Sans Mono", "Roboto Mono", monospace';

// Material IDs
const MAT = {
  FIELD: 0,
  CITY_WALL: 1,
  CITY_ROOF: 2,
  CITY_SHADOW: 3,
  ROAD: 4,
  ROAD_CURB: 18,
  RIVER: 5,
  MONASTERY: 6,
  ABBEY: 19,
  CATHEDRAL: 7,
  INN: 8,
  VOLCANO: 9,
  PORTAL: 10,
  TOWER: 11,
  SHIELD: 12,
  PRINCESS: 13,
  ARROW: 14,
  GOOD_WINE: 15,
  GOOD_GRAIN: 16,
  GOOD_CLOTH: 17,
  GARDEN: 20,
  CITY_GATE: 21,
};

const RAMPS = {
  [MAT.FIELD]: " .,:;'\"v*",
  [MAT.CITY_ROOF]: '.:-=xXZ08#',
  [MAT.CITY_SHADOW]: ' .:-=xX',
  [MAT.CITY_WALL]: ':|+=H#8@',
  [MAT.CITY_GATE]: '[]H#8@',
  [MAT.ROAD]: '.:-=+*#',
  [MAT.ROAD_CURB]: ' .:-',
  [MAT.RIVER]: ' ._-=~:',
  [MAT.MONASTERY]: '.:+xX#H^',
  [MAT.ABBEY]: '.:=+*H#@^',
  [MAT.CATHEDRAL]: '.:=*X#M^',
  [MAT.INN]: '.:+=xX*',
  [MAT.VOLCANO]: " .'^xX#8@",
  [MAT.PORTAL]: ' .:*oO0@',
  [MAT.TOWER]: ':|=#H8[]',
  [MAT.SHIELD]: '+*#X@',
  [MAT.PRINCESS]: '.*+^@',
  [MAT.ARROW]: '.:=+*#>',
  [MAT.GOOD_WINE]: 'oO0@#W',
  [MAT.GOOD_GRAIN]: '.,:;*G',
  [MAT.GOOD_CLOTH]: '=-~#L',
  [MAT.GARDEN]: ';o+@*',
};

const tileCache = new Map();
let sceneCanvas = null;
let sceneCtx = null;

function getSceneBuffer() {
  if (!sceneCanvas) {
    sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = SUPERSAMPLE_W;
    sceneCanvas.height = SUPERSAMPLE_H;
    sceneCtx = sceneCanvas.getContext('2d', { willReadFrequently: true });
  }
  return { canvas: sceneCanvas, ctx: sceneCtx };
}

function hash2D(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileSeed(tileId) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < tileId.length; i++) {
    h ^= tileId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function clearTileCache() {
  tileCache.clear();
}

/**
 * Get (or procedurally generate and cache) the 48x24 ASCII rasterized canvas for (tileDef, rot, glowMode, abbotEnabled).
 */
export function getCachedTileCanvas(tileDef, rot, glowMode, dpr = 1, abbotEnabled = true) {
  const scale = Math.min(2, Math.max(1, dpr));
  const key = `${tileDef.id}_${rot}_${glowMode ? 1 : 0}_${abbotEnabled ? 1 : 0}_${scale}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const grid = generateAsciiGrid(tileDef, rot, abbotEnabled);
  const out = document.createElement('canvas');
  out.width = TILE_PX_SIZE * scale;
  out.height = TILE_PX_SIZE * scale;
  const ctx = out.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#04060a';
  ctx.fillRect(0, 0, TILE_PX_SIZE, TILE_PX_SIZE);

  ctx.font = `bold 13px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (glowMode) {
    ctx.shadowBlur = 4;
  }

  for (let r = 0; r < ROWS; r++) {
    const py = r * BASE_CELL_H + BASE_CELL_H * 0.5;
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      if (cell.ch === ' ') continue;
      const px = c * BASE_CELL_W + BASE_CELL_W * 0.5;
      ctx.fillStyle = cell.color;
      if (glowMode) {
        ctx.shadowColor = cell.color;
      }
      ctx.fillText(cell.ch, px, py);
    }
  }

  ctx.shadowBlur = 0;

  // Subtle corner tile-boundary ticks
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(0, 0, 2, 2);
  ctx.fillRect(TILE_PX_SIZE - 2, 0, 2, 2);
  ctx.fillRect(0, TILE_PX_SIZE - 2, 2, 2);
  ctx.fillRect(TILE_PX_SIZE - 2, TILE_PX_SIZE - 2, 2, 2);

  tileCache.set(key, out);
  return out;
}

/**
 * Stage 1 + Stage 2: Procedural Scene Painter (192x192) -> Material-Aware 48x24 ASCII Quantizer.
 */
export function generateAsciiGrid(tileDef, rot, abbotEnabled = true) {
  const { ctx } = getSceneBuffer();
  const seed = tileSeed(tileDef.id);
  const S = SUPERSAMPLE_W; // 192

  const matBuf = Array.from({ length: ROWS }, () => new Uint8Array(COLS));

  // 1. Base Field background
  const fieldGrad = ctx.createLinearGradient(0, 0, S, S);
  fieldGrad.addColorStop(0, '#2a6f3b');
  fieldGrad.addColorStop(0.5, '#1b4d28');
  fieldGrad.addColorStop(1, '#0e2d17');
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 22; i++) {
    const px = hash2D(i, 1, seed) * S;
    const py = hash2D(i, 2, seed) * S;
    const rad = 10 + hash2D(i, 3, seed) * 18;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(63, 163, 77, 0.28)' : 'rgba(13, 43, 24, 0.45)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Abbey tile base: grand royal-gold & ivory cloister courtyard
  if (tileDef.isAbbey) {
    ctx.fillStyle = '#292218';
    ctx.fillRect(6, 6, S - 12, S - 12);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, S - 24, S - 24);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, S - 44, S - 44);
    markMatRect(matBuf, 2, 1, COLS - 4, ROWS - 2, MAT.ABBEY);
  }

  const cityFeatures = tileDef.features.filter((f) => f.type === 'CITY');
  const roadFeatures = tileDef.features.filter((f) => f.type === 'ROAD');
  const riverFeatures = tileDef.features.filter((f) => f.type === 'RIVER');
  const monasteryFeatures = tileDef.features.filter((f) => f.type === 'MONASTERY');
  const gardenFeatures = abbotEnabled ? tileDef.features.filter((f) => f.type === 'GARDEN') : [];

  // 2. Paint RIVER features
  for (const rf of riverFeatures) {
    const wEdges = getFeatureWorldEdges(rf, rot);
    paintPathFeature(ctx, matBuf, wEdges, S, {
      outerColor: '#03254c',
      outerWidth: 42,
      innerColor: '#0096c7',
      innerWidth: 30,
      highlightColor: '#90e0ef',
      highlightWidth: 10,
      mat: MAT.RIVER,
      curbMat: MAT.RIVER,
      isStart: tileDef.isRiverStart,
      isEnd: tileDef.isRiverEnd,
    });
  }

  // 3. Paint CITY features FIRST so road stubs + city gates can pull back and punch cleanly
  const roadStubWorldEdges = [];
  for (const rf of roadFeatures) {
    const wEdges = getFeatureWorldEdges(rf, rot);
    if (wEdges.length === 1) roadStubWorldEdges.push(wEdges[0]);
  }

  for (const cf of cityFeatures) {
    const wEdges = getFeatureWorldEdges(cf, rot);
    paintCityFeature(ctx, matBuf, wEdges, S, cf, rot, seed, roadStubWorldEdges);
  }

  // 4. Paint ROAD features (4 cols / 2-3 rows core + 1-cell dark curb + silver-white cobbles)
  for (let ri = 0; ri < roadFeatures.length; ri++) {
    const rf = roadFeatures[ri];
    const wEdges = getFeatureWorldEdges(rf, rot);
    const isOverpassSecond = tileDef.visualHint === 'OVERPASS' && ri === 1;
    const isMonasteryRoad = tileDef.visualHint === 'MONASTERY_ROAD' && wEdges.length === 1;
    paintRoadFeature(ctx, matBuf, wEdges, S, {
      isOverpassSecond,
      isMonasteryRoad,
      isJunction: tileDef.visualHint === 'JUNCTION',
      hasCity: cityFeatures.length > 0,
    });
  }

  // 5. Paint MONASTERY / ABBEY
  for (const mf of monasteryFeatures) {
    const [ax, ay] = rotateAnchor(mf.anchor, rot);
    paintMonastery(ctx, matBuf, ax * S, ay * S, tileDef.isAbbey);
  }

  // 6. Paint GARDEN (vivid floral walled courtyard, only when abbotEnabled)
  for (const gf of gardenFeatures) {
    const [ax, ay] = rotateAnchor(gf.anchor, rot);
    paintGarden(ctx, matBuf, ax * S, ay * S, seed);
  }

  // 7. Expansion Landmarks & Icons
  if (tileDef.hasVolcano) paintVolcano(ctx, matBuf, S * 0.5, S * 0.5);
  if (tileDef.hasPortal) paintPortal(ctx, matBuf, S * 0.5, S * 0.5);
  if (tileDef.hasTower) paintTowerFoundation(ctx, matBuf, S * 0.5, S * 0.5);

  for (const f of tileDef.features) {
    if (f.type === 'GARDEN' && !abbotEnabled) continue;
    const [ax, ay] = rotateAnchor(f.anchor, rot);
    const px = ax * S;
    const py = ay * S;
    if (f.hasCathedral) paintCathedral(ctx, matBuf, px, py);
    if (f.hasShield) paintShield(ctx, matBuf, px, py);
    if (f.hasInn) paintInn(ctx, matBuf, Math.min(S - 24, px + 24), Math.max(24, py - 18));
    if (f.hasPrincess) paintPrincess(ctx, matBuf, px, py);
    if (f.tradeGood) paintTradeGood(ctx, matBuf, px, py, f.tradeGood);
    if (f.hasArrow) paintArrow(ctx, matBuf, px, py, rot);
  }

  // Stage 2: Sample 4x8 blocks -> 48x24 colored ASCII grid
  const imgData = ctx.getImageData(0, 0, S, S).data;
  const grid = Array.from({ length: ROWS }, () => new Array(COLS));

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const mat = matBuf[r][c];
      const ramp = RAMPS[mat] || RAMPS[MAT.FIELD];

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      const x0 = c * 4;
      const y0 = r * 8;
      for (let dy = 0; dy < 8; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const idx = ((y0 + dy) * S + (x0 + dx)) * 4;
          rSum += imgData[idx];
          gSum += imgData[idx + 1];
          bSum += imgData[idx + 2];
        }
      }
      let rAvg = rSum / 32;
      let gAvg = gSum / 32;
      let bAvg = bSum / 32;

      const lum = 0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg;
      const satBoost = 1.22;
      rAvg = Math.min(255, Math.max(0, lum + (rAvg - lum) * satBoost));
      gAvg = Math.min(255, Math.max(0, lum + (gAvg - lum) * satBoost));
      bAvg = Math.min(255, Math.max(0, lum + (bAvg - lum) * satBoost));

      const noise = (hash2D(c, r, seed) - 0.5) * 0.16;
      const normL = Math.min(0.99, Math.max(0.05, lum / 255 + noise));

      let ch = ramp[Math.floor(normL * ramp.length)];
      let color = `rgb(${rAvg | 0},${gAvg | 0},${bAvg | 0})`;

      if (mat === MAT.FIELD && hash2D(c * 3, r * 5, seed) > 0.968) {
        ch = '*';
        color = '#e9c46a';
      } else if (mat === MAT.ROAD) {
        // Crisp silver-white cobbles with subtle center dashes
        const isCenter = c === 23 || c === 24 || r === 11 || r === 12;
        if (isCenter && (c + r) % 2 === 0) {
          ch = (c === 23 || c === 24) && (r < 8 || r > 15) ? '|' : '=';
          color = '#ffffff';
        } else {
          color = normL > 0.6 ? '#f1f5f9' : '#cbd5e1';
        }
      } else if (mat === MAT.ROAD_CURB) {
        ch = ':';
        color = '#334155';
      }

      grid[r][c] = { ch, color, mat };
    }
  }

  stampFeatureLegendGlyphs(grid, tileDef, rot, abbotEnabled);
  return grid;
}

function getFeatureWorldEdges(feature, rot) {
  const edgeSet = new Set();
  for (const lp of feature.ports) {
    const wp = rotatePort(lp, rot);
    edgeSet.add(PORT_EDGE[wp]);
  }
  return Array.from(edgeSet).sort((a, b) => a - b);
}

function edgeMidpoint(edgeIdx, S) {
  if (edgeIdx === 0) return [S * 0.5, 0];
  if (edgeIdx === 1) return [S, S * 0.5];
  if (edgeIdx === 2) return [S * 0.5, S];
  return [0, S * 0.5];
}

function edgeInwardPoint(edgeIdx, S, dist) {
  if (edgeIdx === 0) return [S * 0.5, dist];
  if (edgeIdx === 1) return [S - dist, S * 0.5];
  if (edgeIdx === 2) return [S * 0.5, S - dist];
  return [dist, S * 0.5];
}

function markMatCircle(matBuf, cx, cy, radCells, mat) {
  const r0 = Math.max(0, Math.floor(cy - radCells));
  const r1 = Math.min(ROWS - 1, Math.ceil(cy + radCells));
  const c0 = Math.max(0, Math.floor(cx - radCells * 2));
  const c1 = Math.min(COLS - 1, Math.ceil(cx + radCells * 2));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const dx = (c - cx) / 2;
      const dy = r - cy;
      if (dx * dx + dy * dy <= radCells * radCells) {
        matBuf[r][c] = mat;
      }
    }
  }
}

function markMatRect(matBuf, c0, r0, w, h, mat) {
  for (let r = Math.max(0, r0); r < Math.min(ROWS, r0 + h); r++) {
    for (let c = Math.max(0, c0); c < Math.min(COLS, c0 + w); c++) {
      matBuf[r][c] = mat;
    }
  }
}

function markMatLine(matBuf, x0, y0, x1, y1, S, widthPx, mat) {
  const steps = 36;
  const radCells = Math.max(0.8, (widthPx / S) * ROWS * 0.52);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    markMatCircle(matBuf, (x / S) * COLS, (y / S) * ROWS, radCells, mat);
  }
}

function markMatQuad(matBuf, x0, y0, cx, cy, x1, y1, S, widthPx, mat) {
  const steps = 36;
  const radCells = Math.max(0.8, (widthPx / S) * ROWS * 0.52);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    markMatCircle(matBuf, (x / S) * COLS, (y / S) * ROWS, radCells, mat);
  }
}

function paintPathFeature(ctx, matBuf, wEdges, S, opts) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawPass = (color, width, markMat) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (wEdges.length === 2) {
      const [p0x, p0y] = edgeMidpoint(wEdges[0], S);
      const [p1x, p1y] = edgeMidpoint(wEdges[1], S);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(S * 0.5, S * 0.5, p1x, p1y);
      ctx.stroke();
      if (markMat !== null) markMatQuad(matBuf, p0x, p0y, S * 0.5, S * 0.5, p1x, p1y, S, width, markMat);
    } else if (wEdges.length === 1) {
      const [p0x, p0y] = edgeMidpoint(wEdges[0], S);
      const [tx, ty] = edgeInwardPoint(wEdges[0], S, S * 0.36);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      if (markMat !== null) markMatLine(matBuf, p0x, p0y, tx, ty, S, width, markMat);
    }
  };

  drawPass(opts.outerColor, opts.outerWidth, opts.curbMat);
  drawPass(opts.innerColor, opts.innerWidth, opts.mat);
  drawPass(opts.highlightColor, opts.highlightWidth, null);

  if (opts.isStart || opts.isEnd) {
    ctx.fillStyle = '#0077b6';
    ctx.beginPath();
    ctx.arc(S * 0.5, S * 0.5, opts.isEnd ? 36 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#90e0ef';
    ctx.beginPath();
    ctx.arc(S * 0.46, S * 0.46, opts.isEnd ? 20 : 12, 0, Math.PI * 2);
    ctx.fill();
    markMatCircle(matBuf, COLS * 0.5, ROWS * 0.5, opts.isEnd ? 4.5 : 2.8, MAT.RIVER);
  }
}

/**
 * Paint road with exact 4-col / 2-3 row minimum core width, 1-cell dark curb,
 * bright silver-white cobbles, and >=6 rows / >=12 cols city-gate stubs (REQ-UPD-RES-004/005).
 */
function paintRoadFeature(ctx, matBuf, wEdges, S, opts) {
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';

  if (wEdges.length === 2) {
    const [p0x, p0y] = edgeMidpoint(wEdges[0], S);
    const [p1x, p1y] = edgeMidpoint(wEdges[1], S);
    // Dark curb
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = opts.isOverpassSecond ? 24 : 26;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.quadraticCurveTo(S * 0.5, S * 0.5, p1x, p1y);
    ctx.stroke();
    markMatQuad(matBuf, p0x, p0y, S * 0.5, S * 0.5, p1x, p1y, S, 24, MAT.ROAD_CURB);

    // Bright cobble core
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.quadraticCurveTo(S * 0.5, S * 0.5, p1x, p1y);
    ctx.stroke();
    markMatQuad(matBuf, p0x, p0y, S * 0.5, S * 0.5, p1x, p1y, S, 16, MAT.ROAD);
  } else if (wEdges.length === 1) {
    const e = wEdges[0];
    // Stub length: at least 6 rows (48px+) or 12 cols (48px+), reaching into city gate or monastery
    const stubDist = opts.isMonasteryRoad ? S * 0.44 : opts.hasCity ? S * 0.34 : S * 0.42;
    const [p0x, p0y] = edgeMidpoint(e, S);
    const [tx, ty] = edgeInwardPoint(e, S, stubDist);

    // Dark curb
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Bright cobbles
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Stamp exact orthogonal road cells so 4-col / 2-3-row minimum is guaranteed
    if (e === 0) {
      const endR = Math.max(6, Math.round((stubDist / S) * ROWS));
      markMatRect(matBuf, 21, 0, 6, endR + 1, MAT.ROAD_CURB);
      markMatRect(matBuf, 22, 0, 4, endR, MAT.ROAD);
      if (opts.hasCity) paintCityGate(ctx, matBuf, 24, endR, true);
    } else if (e === 2) {
      const startR = Math.min(ROWS - 6, ROWS - Math.round((stubDist / S) * ROWS));
      markMatRect(matBuf, 21, startR - 1, 6, ROWS - startR + 1, MAT.ROAD_CURB);
      markMatRect(matBuf, 22, startR, 4, ROWS - startR, MAT.ROAD);
      if (opts.hasCity) paintCityGate(ctx, matBuf, 24, startR - 1, true);
    } else if (e === 1) {
      const startC = Math.min(COLS - 12, COLS - Math.round((stubDist / S) * COLS));
      markMatRect(matBuf, startC - 1, 10, COLS - startC + 1, 4, MAT.ROAD_CURB);
      markMatRect(matBuf, startC, 11, COLS - startC, 2, MAT.ROAD);
      if (opts.hasCity) paintCityGate(ctx, matBuf, startC - 1, 12, false);
    } else {
      const endC = Math.max(12, Math.round((stubDist / S) * COLS));
      markMatRect(matBuf, 0, 10, endC + 1, 4, MAT.ROAD_CURB);
      markMatRect(matBuf, 0, 11, endC, 2, MAT.ROAD);
      if (opts.hasCity) paintCityGate(ctx, matBuf, endC, 12, false);
    }
  }

  // Enforce crisp minimum 4-col / 2-row on straight orthogonal roads
  if (wEdges.length === 2 && (wEdges[1] - wEdges[0] + 4) % 4 === 2) {
    if (wEdges[0] === 0 || wEdges[0] === 2) {
      markMatRect(matBuf, 21, 0, 1, ROWS, MAT.ROAD_CURB);
      markMatRect(matBuf, 26, 0, 1, ROWS, MAT.ROAD_CURB);
      markMatRect(matBuf, 22, 0, 4, ROWS, MAT.ROAD);
    } else {
      markMatRect(matBuf, 0, 10, COLS, 1, MAT.ROAD_CURB);
      markMatRect(matBuf, 0, 13, COLS, 1, MAT.ROAD_CURB);
      markMatRect(matBuf, 0, 11, COLS, 2, MAT.ROAD);
    }
  }
}

function paintCityGate(ctx, matBuf, col, row, horizontal) {
  ctx.fillStyle = '#e2e8f0';
  if (horizontal) {
    markMatRect(matBuf, col - 4, row - 1, 8, 2, MAT.CITY_GATE);
    ctx.fillRect((col - 4) * 4, (row - 1) * 8, 32, 16);
  } else {
    markMatRect(matBuf, col - 1, row - 2, 2, 4, MAT.CITY_GATE);
    ctx.fillRect((col - 1) * 4, (row - 2) * 8, 8, 32);
  }
}

function paintCityFeature(ctx, matBuf, wEdges, S, cf, rot, seed, roadStubEdges = []) {
  ctx.save();
  ctx.beginPath();

  if (wEdges.length === 4) {
    ctx.rect(0, 0, S, S);
  } else if (wEdges.length === 3) {
    ctx.rect(0, 0, S, S);
  } else if (wEdges.length === 2) {
    const diff = (wEdges[1] - wEdges[0] + 4) % 4;
    if (diff === 2) {
      if (wEdges[0] === 0) {
        ctx.moveTo(0, 0); ctx.lineTo(S, 0);
        ctx.quadraticCurveTo(S * 0.70, S * 0.5, S, S);
        ctx.lineTo(0, S);
        ctx.quadraticCurveTo(S * 0.30, S * 0.5, 0, 0);
      } else {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(S * 0.5, S * 0.30, S, 0);
        ctx.lineTo(S, S);
        ctx.quadraticCurveTo(S * 0.5, S * 0.70, 0, S);
      }
    } else {
      const eA = wEdges[0];
      const eB = wEdges[1];
      const corners = [[0, 0], [S, 0], [S, S], [0, S]];
      let shared = 0;
      if ((eA === 0 && eB === 1) || (eA === 1 && eB === 0)) shared = 1;
      else if ((eA === 1 && eB === 2) || (eA === 2 && eB === 1)) shared = 2;
      else if ((eA === 2 && eB === 3) || (eA === 3 && eB === 2)) shared = 3;
      const cPrev = corners[(shared + 3) % 4];
      const cCurr = corners[shared];
      const cNext = corners[(shared + 1) % 4];
      ctx.moveTo(cPrev[0], cPrev[1]);
      ctx.lineTo(cCurr[0], cCurr[1]);
      ctx.lineTo(cNext[0], cNext[1]);
      ctx.quadraticCurveTo(S * 0.5, S * 0.5, cPrev[0], cPrev[1]);
    }
  } else if (wEdges.length === 1) {
    const e = wEdges[0];
    if (e === 0) {
      ctx.moveTo(0, 0); ctx.lineTo(S, 0); ctx.quadraticCurveTo(S * 0.5, S * 0.62, 0, 0);
    } else if (e === 1) {
      ctx.moveTo(S, 0); ctx.lineTo(S, S); ctx.quadraticCurveTo(S * 0.38, S * 0.5, S, 0);
    } else if (e === 2) {
      ctx.moveTo(S, S); ctx.lineTo(0, S); ctx.quadraticCurveTo(S * 0.5, S * 0.38, S, S);
    } else {
      ctx.moveTo(0, S); ctx.lineTo(0, 0); ctx.quadraticCurveTo(S * 0.62, S * 0.5, 0, S);
    }
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#f4a261');
  grad.addColorStop(0.5, '#d96b27');
  grad.addColorStop(1, '#7a2518');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();
  for (let i = 0; i < 16; i++) {
    const rx = hash2D(i, 11, seed) * (S - 24);
    const ry = hash2D(i, 12, seed) * (S - 24);
    const rw = 16 + hash2D(i, 13, seed) * 20;
    const rh = 14 + hash2D(i, 14, seed) * 16;
    ctx.fillStyle = i % 3 === 0 ? '#ffe39f' : i % 2 === 0 ? '#e76f51' : '#9b2c2c';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#4a1510';
    ctx.fillRect(rx + 2, ry + rh - 3, rw - 2, 3);
  }
  ctx.restore();

  if (wEdges.length < 4) {
    ctx.strokeStyle = '#d8e2dc';
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // Pull back 3-edge city wall on openEdge (even deeper if a road stub exits there!)
  if (wEdges.length === 3) {
    const openEdge = [0, 1, 2, 3].find((e) => !wEdges.includes(e));
    const hasStub = roadStubEdges.includes(openEdge);
    const depth = hasStub ? 0.66 : 0.44;
    ctx.fillStyle = '#1b4d28';
    ctx.strokeStyle = '#d8e2dc';
    ctx.lineWidth = 7;
    ctx.beginPath();
    if (openEdge === 0) {
      ctx.moveTo(0, 0); ctx.lineTo(S, 0); ctx.quadraticCurveTo(S * 0.5, S * depth, 0, 0);
    } else if (openEdge === 1) {
      ctx.moveTo(S, 0); ctx.lineTo(S, S); ctx.quadraticCurveTo(S * (1 - depth), S * 0.5, S, 0);
    } else if (openEdge === 2) {
      ctx.moveTo(S, S); ctx.lineTo(0, S); ctx.quadraticCurveTo(S * 0.5, S * (1 - depth), S, S);
    } else {
      ctx.moveTo(0, S); ctx.lineTo(0, 0); ctx.quadraticCurveTo(S * depth, S * 0.5, 0, S);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Also pull back bridge-city walls (2 opposite edges) when road stubs exit on the other two edges
  const pullBackDepth = roadStubEdges.length > 0 ? 0.34 : 0.22;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const nx = (c + 0.5) / COLS;
      const ny = (r + 0.5) / ROWS;
      if (isPointInCity(nx, ny, wEdges, pullBackDepth, roadStubEdges)) {
        const isEdgeWall = isPointNearCityWall(nx, ny, wEdges, pullBackDepth, roadStubEdges);
        matBuf[r][c] = isEdgeWall ? MAT.CITY_WALL : MAT.CITY_ROOF;
      }
    }
  }
  void cf;
  void rot;
}

function isPointInCity(nx, ny, wEdges, pullBackDepth = 0.22, roadStubEdges = []) {
  if (wEdges.length === 4) return true;
  if (wEdges.length === 3) {
    const openEdge = [0, 1, 2, 3].find((e) => !wEdges.includes(e));
    const hasStub = roadStubEdges.includes(openEdge);
    const d = hasStub ? 0.36 : 0.24;
    if (openEdge === 0) return ny > d * Math.sin(nx * Math.PI);
    if (openEdge === 1) return nx < 1 - d * Math.sin(ny * Math.PI);
    if (openEdge === 2) return ny < 1 - d * Math.sin(nx * Math.PI);
    return nx > d * Math.sin(ny * Math.PI);
  }
  if (wEdges.length === 2) {
    const diff = (wEdges[1] - wEdges[0] + 4) % 4;
    if (diff === 2) {
      if (wEdges[0] === 0) return nx < (1 - pullBackDepth - 0.45) || nx > (pullBackDepth + 0.45) || (ny < 0.2 || ny > 0.8);
      return ny < (1 - pullBackDepth - 0.45) || ny > (pullBackDepth + 0.45) || (nx < 0.2 || nx > 0.8);
    }
    const eA = wEdges[0];
    const eB = wEdges[1];
    if ((eA === 0 && eB === 3) || (eA === 3 && eB === 0)) return nx + ny < 0.92;
    if ((eA === 0 && eB === 1) || (eA === 1 && eB === 0)) return (1 - nx) + ny < 0.92;
    if ((eA === 1 && eB === 2) || (eA === 2 && eB === 1)) return (1 - nx) + (1 - ny) < 0.92;
    return nx + (1 - ny) < 0.92;
  }
  if (wEdges.length === 1) {
    const e = wEdges[0];
    if (e === 0) return ny < 0.34 * Math.sin(nx * Math.PI);
    if (e === 1) return nx > 1 - 0.34 * Math.sin(ny * Math.PI);
    if (e === 2) return ny > 1 - 0.34 * Math.sin(nx * Math.PI);
    return nx < 0.34 * Math.sin(ny * Math.PI);
  }
  return false;
}

function isPointNearCityWall(nx, ny, wEdges, pullBackDepth, roadStubEdges) {
  if (wEdges.length === 4) return false;
  const eps = 0.045;
  return (
    !isPointInCity(nx + eps, ny, wEdges, pullBackDepth, roadStubEdges) ||
    !isPointInCity(nx - eps, ny, wEdges, pullBackDepth, roadStubEdges) ||
    !isPointInCity(nx, ny + eps, wEdges, pullBackDepth, roadStubEdges) ||
    !isPointInCity(nx, ny - eps, wEdges, pullBackDepth, roadStubEdges)
  );
}

function paintMonastery(ctx, matBuf, px, py, isAbbey) {
  if (isAbbey) {
    // Ornate grand domed cloister (REQ-UPD-RES-006)
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py - 8, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(px - 32, py - 6, 64, 34);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px - 22, py + 4, 44, 24);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px - 4, py - 38, 8, 24);
    ctx.fillRect(px - 10, py - 30, 20, 6);
    markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 4.5, MAT.ABBEY);
    return;
  }

  // Prominent golden-roofed chapel (~14x7 ASCII cells)
  ctx.fillStyle = '#7f4f24';
  ctx.fillRect(px - 28, py - 16, 56, 38);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(px, py - 34);
  ctx.lineTo(px + 30, py - 8);
  ctx.lineTo(px - 30, py - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(px - 20, py - 8, 40, 28);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(px - 3, py - 28, 6, 18);
  ctx.fillRect(px - 9, py - 22, 18, 4);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 3.6, MAT.MONASTERY);
}

/**
 * Vivid floral walled Garden (~12x6 ASCII cells) (REQ-UPD-RES-006).
 */
function paintGarden(ctx, matBuf, px, py, seed) {
  // Emerald hedge frame
  ctx.fillStyle = '#15803d';
  ctx.fillRect(px - 26, py - 20, 52, 40);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 4;
  ctx.strokeRect(px - 24, py - 18, 48, 36);

  // Floral blossom spots
  const colors = ['#f472b6', '#fb7185', '#fde047', '#f9a8d4', '#4ade80'];
  for (let i = 0; i < 10; i++) {
    const bx = px - 18 + hash2D(i, 41, seed) * 36;
    const by = py - 12 + hash2D(i, 42, seed) * 24;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const gc = Math.round((px / SUPERSAMPLE_W) * COLS);
  const gr = Math.round((py / SUPERSAMPLE_H) * ROWS);
  markMatRect(matBuf, gc - 6, gr - 3, 12, 6, MAT.GARDEN);
}

function paintCathedral(ctx, matBuf, px, py) {
  ctx.fillStyle = '#a21caf';
  ctx.fillRect(px - 26, py - 18, 52, 36);
  ctx.fillStyle = '#e879f9';
  ctx.beginPath();
  ctx.moveTo(px - 16, py - 36); ctx.lineTo(px - 3, py - 12); ctx.lineTo(px - 29, py - 12);
  ctx.moveTo(px + 16, py - 36); ctx.lineTo(px + 29, py - 12); ctx.lineTo(px + 3, py - 12);
  ctx.fill();
  ctx.fillStyle = '#fae8ff';
  ctx.beginPath();
  ctx.arc(px, py + 3, 9, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 3.2, MAT.CATHEDRAL);
}

function paintShield(ctx, matBuf, px, py) {
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(px, py, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(px - 3, py - 10, 6, 20);
  ctx.fillRect(px - 10, py - 3, 20, 6);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.8, MAT.SHIELD);
}

function paintInn(ctx, matBuf, px, py) {
  ctx.fillStyle = '#0077b6';
  ctx.beginPath();
  ctx.arc(px + 8, py + 10, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(px - 12, py - 10, 20, 18);
  ctx.fillStyle = '#ffedd5';
  ctx.fillRect(px - 6, py - 5, 8, 8);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 2.2, MAT.INN);
}

function paintVolcano(ctx, matBuf, px, py) {
  ctx.fillStyle = '#450a0a';
  ctx.beginPath();
  ctx.moveTo(px, py - 34);
  ctx.lineTo(px + 36, py + 26);
  ctx.lineTo(px - 36, py + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(px, py - 16, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(px, py - 18, 7, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 3.8, MAT.VOLCANO);
}

function paintPortal(ctx, matBuf, px, py) {
  ctx.strokeStyle = '#a78bfa';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(px, py, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px, py, 13, 0, Math.PI * 2);
  ctx.stroke();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 3.0, MAT.PORTAL);
}

function paintPrincess(ctx, matBuf, px, py) {
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(px, py, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(px - 8, py - 5, 16, 8);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.8, MAT.PRINCESS);
}

function paintTowerFoundation(ctx, matBuf, px, py) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(px - 22, py - 22, 44, 44);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 5;
  ctx.strokeRect(px - 18, py - 18, 36, 36);
  markMatRect(matBuf, Math.round((px / SUPERSAMPLE_W) * COLS) - 3, Math.round((py / SUPERSAMPLE_H) * ROWS) - 2, 6, 4, MAT.TOWER);
}

function paintTradeGood(ctx, matBuf, px, py, good) {
  const color = good === 'WINE' ? '#c026d3' : good === 'GRAIN' ? '#eab308' : '#14b8a6';
  const mat = good === 'WINE' ? MAT.GOOD_WINE : good === 'GRAIN' ? MAT.GOOD_GRAIN : MAT.GOOD_CLOTH;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px, py, 15, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 2.0, mat);
}

function paintArrow(ctx, matBuf, px, py, rot) {
  void rot;
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.8, MAT.ARROW);
}

function stampFeatureLegendGlyphs(grid, tileDef, rot, abbotEnabled) {
  for (const f of tileDef.features) {
    if (f.type === 'GARDEN' && !abbotEnabled) continue;
    const [ax, ay] = rotateAnchor(f.anchor, rot);
    const col = Math.min(COLS - 2, Math.max(1, Math.round(ax * (COLS - 1))));
    const row = Math.min(ROWS - 2, Math.max(1, Math.round(ay * (ROWS - 1))));

    if (f.type === 'GARDEN') {
      grid[row][col] = { ch: '@', color: '#f472b6', mat: MAT.GARDEN };
    }
    if (f.tradeGood) {
      const ch = f.tradeGood === 'WINE' ? 'W' : f.tradeGood === 'GRAIN' ? 'G' : 'L';
      const color = f.tradeGood === 'WINE' ? '#f0abfc' : f.tradeGood === 'GRAIN' ? '#fde047' : '#5eead4';
      grid[row][col] = { ch, color, mat: MAT.GOOD_WINE };
    }
    if (f.hasShield) {
      grid[row][col] = { ch: '*', color: '#93c5fd', mat: MAT.SHIELD };
    }
    if (f.hasCathedral) {
      grid[row][col] = { ch: 'C', color: '#fae8ff', mat: MAT.CATHEDRAL };
    }
    if (f.hasInn) {
      const ic = Math.min(COLS - 2, col + 4);
      const ir = Math.max(1, row - 2);
      grid[ir][ic] = { ch: 'I', color: '#fb923c', mat: MAT.INN };
    }
    if (f.hasPrincess) {
      grid[row][col] = { ch: 'P', color: '#f472b6', mat: MAT.PRINCESS };
    }
    if (f.hasArrow) {
      const arrows = ['▲', '»', '▼', '«'];
      const ac = Math.min(COLS - 2, col + 3);
      grid[row][ac] = { ch: arrows[rot % 4], color: '#60a5fa', mat: MAT.ARROW };
    }
  }
  if (tileDef.hasVolcano) {
    grid[12][24] = { ch: 'V', color: '#fde047', mat: MAT.VOLCANO };
  }
  if (tileDef.hasDragon) {
    grid[2][43] = { ch: 'D', color: '#ef4444', mat: MAT.VOLCANO };
  }
  if (tileDef.hasPortal) {
    grid[12][24] = { ch: 'O', color: '#a78bfa', mat: MAT.PORTAL };
  }
  if (tileDef.hasTower) {
    grid[12][24] = { ch: 'T', color: '#cbd5e1', mat: MAT.TOWER };
  }
}

/**
 * Multi-character 3x3 / 5x3 ASCII sprites with solid dark-void silhouette backing (REQ-UPD-RES-007).
 */
export const FIGURE_SPRITES = {
  MEEPLE: [' o ', '/|\\', '/ \\'],
  ABBOT: [' /^\\ ', '/(A)\\', ' | | '],
  BIG_MEEPLE: [' (O) ', '/[#]\\', '/ | \\'],
  BUILDER: ['_[o]_', '/|B|\\', ' / \\ '],
  PIG: [' ,__, ', '(o..o)', ' "\'\'" '],
  MAYOR: [' \\^/ ', ' (Y) ', ' /|\\ '],
  WAGON: ['.===.', '| W |', 'O---O'],
  BARN: [' /^\\ ', '/[b]\\', '|___|'],
  DRAGON: ['/\\_/\\', '<@V@>', '\\~^~/'],
  FAIRY: ['\\*/', '-✦-', '/*\\'],
};

export function drawAsciiSprite(ctx, lines, cx, cy, color, glowMode = false) {
  const rows = lines.length;
  const cols = lines[0].length;
  const w = (cols + 1.5) * BASE_CELL_W;
  const h = (rows + 0.6) * BASE_CELL_H;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 10, 0.92)';
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);

  ctx.font = `bold 13px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (glowMode) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
  }

  for (let r = 0; r < rows; r++) {
    const py = cy + (r - (rows - 1) / 2) * (BASE_CELL_H - 1);
    ctx.fillText(lines[r], cx, py);
  }
  ctx.restore();
}

export function drawTowerBadge(ctx, cx, cy, height, capped, capColor, glowMode) {
  const lines = ['+---+', `|T:${height}|`, '|===|', '+---+'];
  drawAsciiSprite(ctx, lines, cx, cy, '#cbd5e1', glowMode);
  if (capped && capColor) {
    drawAsciiSprite(ctx, FIGURE_SPRITES.MEEPLE, cx, cy - 34, capColor, glowMode);
  }
}
