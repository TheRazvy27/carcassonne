/**
 * 36x18 High-Resolution Colored ASCII Shader & Offscreen Tile Cache
 * Authoritative specification: 04-SDD-HiRes-Color-ASCII-Renderer.md
 */

import { rotateAnchor, rotatePort, PORT_EDGE } from '../data/tile-helpers.js';

export const COLS = 36;
export const ROWS = 18;
export const SUPERSAMPLE_W = 144; // 36 * 4
export const SUPERSAMPLE_H = 144; // 18 * 8

// Cell pixel size at base 1.0x zoom (1:2 char aspect -> 36*8 = 288, 18*16 = 288 square!)
export const BASE_CELL_W = 8;
export const BASE_CELL_H = 16;
export const TILE_PX_SIZE = COLS * BASE_CELL_W; // 288x288 logical px per tile at 1.0x

const FONT_FAMILY = '"SF Mono", "Menlo", "Monaco", "Courier New", monospace';

// Material IDs
const MAT = {
  FIELD: 0,
  CITY_WALL: 1,
  CITY_ROOF: 2,
  CITY_SHADOW: 3,
  ROAD: 4,
  RIVER: 5,
  MONASTERY: 6,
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
};

const RAMPS = {
  [MAT.FIELD]: " .,:;'\"v*",
  [MAT.CITY_ROOF]: '.:-=xXZ08#',
  [MAT.CITY_SHADOW]: ' .:-=xX',
  [MAT.CITY_WALL]: ':|+=H#8@',
  [MAT.ROAD]: ' .:-=+*',
  [MAT.RIVER]: ' ._-=~:',
  [MAT.MONASTERY]: '.:+xX#H^',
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
};

// Offscreen tile bitmap cache: key -> HTMLCanvasElement
const tileCache = new Map();

// Reusable offscreen scene canvas (144x144)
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

/**
 * Clear cached tile bitmaps (e.g. if needed).
 */
export function clearTileCache() {
  tileCache.clear();
}

/**
 * Get (or procedurally generate and cache) the 36x18 ASCII rasterized canvas for (tileDef, rot, glowMode).
 * @param {Object} tileDef
 * @param {number} rot
 * @param {boolean} glowMode
 * @param {number} dpr
 * @returns {HTMLCanvasElement}
 */
export function getCachedTileCanvas(tileDef, rot, glowMode, dpr = 1) {
  const scale = Math.min(2, Math.max(1, dpr));
  const key = `${tileDef.id}_${rot}_${glowMode ? 1 : 0}_${scale}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const grid = generateAsciiGrid(tileDef, rot);
  const out = document.createElement('canvas');
  out.width = TILE_PX_SIZE * scale;
  out.height = TILE_PX_SIZE * scale;
  const ctx = out.getContext('2d');
  ctx.scale(scale, scale);

  // Pitch-black void background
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

  // Subtle corner tile-boundary ticks (never breaking roads/rivers/cities)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(0, 0, 2, 2);
  ctx.fillRect(TILE_PX_SIZE - 2, 0, 2, 2);
  ctx.fillRect(0, TILE_PX_SIZE - 2, 2, 2);
  ctx.fillRect(TILE_PX_SIZE - 2, TILE_PX_SIZE - 2, 2, 2);

  tileCache.set(key, out);
  return out;
}

/**
 * Stage 1 + Stage 2: Procedural Scene Painter -> Material-Aware ASCII Quantizer.
 * Returns a 18x36 array of { ch, color, mat }.
 */
export function generateAsciiGrid(tileDef, rot) {
  const { ctx } = getSceneBuffer();
  const seed = tileSeed(tileDef.id);
  const S = SUPERSAMPLE_W; // 144

  // Parallel material tag buffer (36x18)
  const matBuf = Array.from({ length: ROWS }, () => new Uint8Array(COLS));

  // 1. Base Field background (dark lush meadow gradient with top-left light)
  const fieldGrad = ctx.createLinearGradient(0, 0, S, S);
  fieldGrad.addColorStop(0, '#2a6f3b');
  fieldGrad.addColorStop(0.5, '#1b4d28');
  fieldGrad.addColorStop(1, '#0e2d17');
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, 0, S, S);

  // Subtle elevation bands & pine clusters in field
  for (let i = 0; i < 18; i++) {
    const px = hash2D(i, 1, seed) * S;
    const py = hash2D(i, 2, seed) * S;
    const rad = 8 + hash2D(i, 3, seed) * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(63, 163, 77, 0.28)' : 'rgba(13, 43, 24, 0.45)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Abbey special border
  if (tileDef.isAbbey) {
    ctx.fillStyle = '#3b2f1e';
    ctx.fillRect(4, 4, S - 8, S - 8);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, S - 20, S - 20);
    markMatRect(matBuf, 1, 1, COLS - 2, ROWS - 2, MAT.MONASTERY);
  }

  // Helper to get world-rotated edge indices for a feature
  const cityFeatures = tileDef.features.filter((f) => f.type === 'CITY');
  const roadFeatures = tileDef.features.filter((f) => f.type === 'ROAD');
  const riverFeatures = tileDef.features.filter((f) => f.type === 'RIVER');
  const monasteryFeatures = tileDef.features.filter((f) => f.type === 'MONASTERY');

  // 2. Paint RIVER features (centered on port X1: N/S x=72, E/W y=72)
  for (const rf of riverFeatures) {
    const wEdges = getFeatureWorldEdges(rf, rot);
    paintPathFeature(ctx, matBuf, wEdges, S, {
      outerColor: '#03254c',
      outerWidth: 34,
      innerColor: '#0096c7',
      innerWidth: 24,
      highlightColor: '#90e0ef',
      highlightWidth: 8,
      mat: MAT.RIVER,
      isStart: tileDef.isRiverStart,
      isEnd: tileDef.isRiverEnd,
    });
  }

  // 3. Paint ROAD features (centered on port X1)
  for (let ri = 0; ri < roadFeatures.length; ri++) {
    const rf = roadFeatures[ri];
    const wEdges = getFeatureWorldEdges(rf, rot);
    const isOverpassSecond = tileDef.visualHint === 'OVERPASS' && ri === 1;
    paintPathFeature(ctx, matBuf, wEdges, S, {
      outerColor: '#343a40',
      outerWidth: isOverpassSecond ? 20 : 22,
      innerColor: '#adb5bd',
      innerWidth: 14,
      highlightColor: '#e9ecef',
      highlightWidth: 5,
      mat: MAT.ROAD,
      isJunction: tileDef.visualHint === 'JUNCTION',
    });
  }

  // 4. Paint CITY features (spanning full edge 0..144)
  for (const cf of cityFeatures) {
    const wEdges = getFeatureWorldEdges(cf, rot);
    paintCityFeature(ctx, matBuf, wEdges, S, cf, rot, seed);
  }

  // 5. Paint MONASTERY / ABBEY
  for (const mf of monasteryFeatures) {
    const [ax, ay] = rotateAnchor(mf.anchor, rot);
    paintMonastery(ctx, matBuf, ax * S, ay * S, tileDef.isAbbey);
  }

  // 6. Expansion Landmarks & Icons
  if (tileDef.hasVolcano) {
    paintVolcano(ctx, matBuf, S * 0.5, S * 0.5);
  }
  if (tileDef.hasPortal) {
    paintPortal(ctx, matBuf, S * 0.5, S * 0.5);
  }
  if (tileDef.hasTower) {
    paintTowerFoundation(ctx, matBuf, S * 0.5, S * 0.5);
  }

  // Feature-specific icons (Shield, Cathedral, Inn, TradeGood, Princess, Arrow)
  for (const f of tileDef.features) {
    const [ax, ay] = rotateAnchor(f.anchor, rot);
    const px = ax * S;
    const py = ay * S;
    if (f.hasCathedral) paintCathedral(ctx, matBuf, px, py);
    if (f.hasShield) paintShield(ctx, matBuf, px, py);
    if (f.hasInn) paintInn(ctx, matBuf, Math.min(S - 20, px + 18), Math.max(20, py - 14));
    if (f.hasPrincess) paintPrincess(ctx, matBuf, px, py);
    if (f.tradeGood) paintTradeGood(ctx, matBuf, px, py, f.tradeGood);
    if (f.hasArrow) paintArrow(ctx, matBuf, px, py, rot);
  }

  // Stage 2: Sample 4x8 blocks -> 36x18 colored ASCII grid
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

      // Boost saturation slightly for neon-on-black clarity
      const lum = 0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg;
      const satBoost = 1.22;
      rAvg = Math.min(255, Math.max(0, lum + (rAvg - lum) * satBoost));
      gAvg = Math.min(255, Math.max(0, lum + (gAvg - lum) * satBoost));
      bAvg = Math.min(255, Math.max(0, lum + (bAvg - lum) * satBoost));

      // Subtle deterministic noise for organic ASCII texture
      const noise = (hash2D(c, r, seed) - 0.5) * 0.16;
      let normL = Math.min(0.99, Math.max(0.05, lum / 255 + noise));

      // Wildflower accents in fields
      let ch = ramp[Math.floor(normL * ramp.length)];
      let color = `rgb(${rAvg | 0},${gAvg | 0},${bAvg | 0})`;

      if (mat === MAT.FIELD && hash2D(c * 3, r * 5, seed) > 0.965) {
        ch = '*';
        color = '#e9c46a';
      }

      // Crisp legend letters for Trade Goods & Special icons
      if (mat === MAT.GOOD_WINE && r === Math.round((tileDef.features.find(f=>f.tradeGood)?.anchor[1] ?? 0.5)*17)) {
        // handled in overlay or center
      }

      grid[r][c] = { ch, color, mat };
    }
  }

  // Stamp crisp high-contrast emblem letters for Trade Goods / Inn / Cathedral / Shield / Arrow
  stampFeatureLegendGlyphs(grid, tileDef, rot);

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
  const steps = 28;
  const radCells = Math.max(0.8, (widthPx / S) * ROWS * 0.55);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    markMatCircle(matBuf, (x / S) * COLS, (y / S) * ROWS, radCells, mat);
  }
}

function markMatQuad(matBuf, x0, y0, cx, cy, x1, y1, S, widthPx, mat) {
  const steps = 28;
  const radCells = Math.max(0.8, (widthPx / S) * ROWS * 0.55);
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
      if (markMat) markMatQuad(matBuf, p0x, p0y, S * 0.5, S * 0.5, p1x, p1y, S, width, opts.mat);
    } else if (wEdges.length === 1) {
      const [p0x, p0y] = edgeMidpoint(wEdges[0], S);
      const [tx, ty] = edgeInwardPoint(wEdges[0], S, S * 0.36);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      if (markMat) markMatLine(matBuf, p0x, p0y, tx, ty, S, width, opts.mat);
    }
  };

  drawPass(opts.outerColor, opts.outerWidth, false);
  drawPass(opts.innerColor, opts.innerWidth, true);
  drawPass(opts.highlightColor, opts.highlightWidth, false);

  if (opts.isStart || opts.isEnd) {
    ctx.fillStyle = '#0077b6';
    ctx.beginPath();
    ctx.arc(S * 0.5, S * 0.5, opts.isEnd ? 28 : 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#90e0ef';
    ctx.beginPath();
    ctx.arc(S * 0.46, S * 0.46, opts.isEnd ? 16 : 9, 0, Math.PI * 2);
    ctx.fill();
    markMatCircle(matBuf, COLS * 0.5, ROWS * 0.5, opts.isEnd ? 3.5 : 2.2, MAT.RIVER);
  }
}

function paintCityFeature(ctx, matBuf, wEdges, S, cf, rot, seed) {
  ctx.save();
  ctx.beginPath();

  if (wEdges.length === 4) {
    ctx.rect(0, 0, S, S);
  } else if (wEdges.length === 3) {
    // 3-edge city: find the non-city edge
    const openEdge = [0, 1, 2, 3].find((e) => !wEdges.includes(e));
    ctx.rect(0, 0, S, S);
    // Carve out small field bay on openEdge
    ctx.closePath();
    ctx.clip();
    // Instead of clip-carve, draw full city then carve field bay on openEdge
  } else if (wEdges.length === 2) {
    const diff = (wEdges[1] - wEdges[0] + 4) % 4;
    if (diff === 2) {
      // Opposite edges (N-S or E-W)
      if (wEdges[0] === 0) {
        // N-S bridge city
        ctx.moveTo(0, 0); ctx.lineTo(S, 0);
        ctx.quadraticCurveTo(S * 0.72, S * 0.5, S, S);
        ctx.lineTo(0, S);
        ctx.quadraticCurveTo(S * 0.28, S * 0.5, 0, 0);
      } else {
        // E-W bridge city
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(S * 0.5, S * 0.28, S, 0);
        ctx.lineTo(S, S);
        ctx.quadraticCurveTo(S * 0.5, S * 0.72, 0, S);
      }
    } else {
      // Adjacent corner city
      const eA = wEdges[0];
      const eB = wEdges[1];
      const corners = [[0, 0], [S, 0], [S, S], [0, S]];
      // Find shared corner
      let shared = 0;
      if ((eA === 0 && eB === 1) || (eA === 1 && eB === 0)) shared = 1;
      else if ((eA === 1 && eB === 2) || (eA === 2 && eB === 1)) shared = 2;
      else if ((eA === 2 && eB === 3) || (eA === 3 && eB === 2)) shared = 3;
      else shared = 0;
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

  // Fill city interior with warm terracotta/amber/gold gradient
  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#f4a261');
  grad.addColorStop(0.5, '#d96b27');
  grad.addColorStop(1, '#7a2518');
  ctx.fillStyle = grad;
  ctx.fill();

  // Miniature pitched rooftops inside city
  ctx.clip();
  for (let i = 0; i < 14; i++) {
    const rx = hash2D(i, 11, seed) * (S - 20);
    const ry = hash2D(i, 12, seed) * (S - 20);
    const rw = 14 + hash2D(i, 13, seed) * 16;
    const rh = 12 + hash2D(i, 14, seed) * 14;
    ctx.fillStyle = i % 3 === 0 ? '#ffe39f' : i % 2 === 0 ? '#e76f51' : '#9b2c2c';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#4a1510';
    ctx.fillRect(rx + 2, ry + rh - 3, rw - 2, 3);
  }
  ctx.restore();

  // Stone battlement wall border
  if (wEdges.length < 4) {
    ctx.strokeStyle = '#d8e2dc';
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  // If 3-edge city, carve out the single non-city edge bay cleanly
  if (wEdges.length === 3) {
    const openEdge = [0, 1, 2, 3].find((e) => !wEdges.includes(e));
    ctx.fillStyle = '#1b4d28';
    ctx.strokeStyle = '#d8e2dc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (openEdge === 0) {
      ctx.moveTo(0, 0); ctx.lineTo(S, 0); ctx.quadraticCurveTo(S * 0.5, S * 0.42, 0, 0);
    } else if (openEdge === 1) {
      ctx.moveTo(S, 0); ctx.lineTo(S, S); ctx.quadraticCurveTo(S * 0.58, S * 0.5, S, 0);
    } else if (openEdge === 2) {
      ctx.moveTo(S, S); ctx.lineTo(0, S); ctx.quadraticCurveTo(S * 0.5, S * 0.58, S, S);
    } else {
      ctx.moveTo(0, S); ctx.lineTo(0, 0); ctx.quadraticCurveTo(S * 0.42, S * 0.5, 0, S);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Update matBuf for city cells using geometric check
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const nx = (c + 0.5) / COLS;
      const ny = (r + 0.5) / ROWS;
      if (isPointInCity(nx, ny, wEdges)) {
        const isEdgeWall = isPointNearCityWall(nx, ny, wEdges);
        matBuf[r][c] = isEdgeWall ? MAT.CITY_WALL : MAT.CITY_ROOF;
      }
    }
  }
  void cf;
  void rot;
}

function isPointInCity(nx, ny, wEdges) {
  if (wEdges.length === 4) return true;
  if (wEdges.length === 3) {
    const openEdge = [0, 1, 2, 3].find((e) => !wEdges.includes(e));
    return !isPointInCity(nx, ny, [openEdge]);
  }
  if (wEdges.length === 2) {
    const diff = (wEdges[1] - wEdges[0] + 4) % 4;
    if (diff === 2) {
      if (wEdges[0] === 0) return nx < 0.22 || nx > 0.78 || (ny < 0.2 || ny > 0.8);
      return ny < 0.22 || ny > 0.78 || (nx < 0.2 || nx > 0.8);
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

function isPointNearCityWall(nx, ny, wEdges) {
  if (wEdges.length === 4) return false;
  const eps = 0.055;
  return (
    !isPointInCity(nx + eps, ny, wEdges) ||
    !isPointInCity(nx - eps, ny, wEdges) ||
    !isPointInCity(nx, ny + eps, wEdges) ||
    !isPointInCity(nx, ny - eps, wEdges)
  );
}

function paintMonastery(ctx, matBuf, px, py, isAbbey) {
  ctx.fillStyle = '#7f4f24';
  ctx.fillRect(px - 22, py - 16, 44, 34);
  ctx.fillStyle = isAbbey ? '#fef08a' : '#facc15';
  ctx.beginPath();
  ctx.moveTo(px, py - 26);
  ctx.lineTo(px + 24, py - 6);
  ctx.lineTo(px - 24, py - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(px - 14, py - 6, 28, 22);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(px - 3, py - 22, 6, 14);
  ctx.fillRect(px - 7, py - 18, 14, 4);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 2.8, MAT.MONASTERY);
}

function paintCathedral(ctx, matBuf, px, py) {
  ctx.fillStyle = '#a21caf';
  ctx.fillRect(px - 20, py - 14, 40, 28);
  ctx.fillStyle = '#e879f9';
  ctx.beginPath();
  ctx.moveTo(px - 12, py - 28); ctx.lineTo(px - 2, py - 10); ctx.lineTo(px - 22, py - 10);
  ctx.moveTo(px + 12, py - 28); ctx.lineTo(px + 22, py - 10); ctx.lineTo(px + 2, py - 10);
  ctx.fill();
  ctx.fillStyle = '#fae8ff';
  ctx.beginPath();
  ctx.arc(px, py + 2, 7, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 2.6, MAT.CATHEDRAL);
}

function paintShield(ctx, matBuf, px, py) {
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(px - 2, py - 8, 4, 16);
  ctx.fillRect(px - 8, py - 2, 16, 4);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.5, MAT.SHIELD);
}

function paintInn(ctx, matBuf, px, py) {
  ctx.fillStyle = '#0077b6';
  ctx.beginPath();
  ctx.arc(px + 6, py + 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(px - 10, py - 8, 16, 14);
  ctx.fillStyle = '#ffedd5';
  ctx.fillRect(px - 5, py - 4, 6, 6);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.8, MAT.INN);
}

function paintVolcano(ctx, matBuf, px, py) {
  ctx.fillStyle = '#450a0a';
  ctx.beginPath();
  ctx.moveTo(px, py - 26);
  ctx.lineTo(px + 28, py + 20);
  ctx.lineTo(px - 28, py + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(px, py - 12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(px, py - 14, 5, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 3.0, MAT.VOLCANO);
}

function paintPortal(ctx, matBuf, px, py) {
  ctx.strokeStyle = '#a78bfa';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(px, py, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, 10, 0, Math.PI * 2);
  ctx.stroke();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 2.4, MAT.PORTAL);
}

function paintPrincess(ctx, matBuf, px, py) {
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(px, py, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(px - 6, py - 4, 12, 6);
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.5, MAT.PRINCESS);
}

function paintTowerFoundation(ctx, matBuf, px, py) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(px - 18, py - 18, 36, 36);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(px - 14, py - 14, 28, 28);
  markMatRect(matBuf, Math.round((px / SUPERSAMPLE_W) * COLS) - 2, Math.round((py / SUPERSAMPLE_H) * ROWS) - 2, 5, 4, MAT.TOWER);
}

function paintTradeGood(ctx, matBuf, px, py, good) {
  const color = good === 'WINE' ? '#c026d3' : good === 'GRAIN' ? '#eab308' : '#14b8a6';
  const mat = good === 'WINE' ? MAT.GOOD_WINE : good === 'GRAIN' ? MAT.GOOD_GRAIN : MAT.GOOD_CLOTH;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.5, mat);
}

function paintArrow(ctx, matBuf, px, py, rot) {
  void rot;
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(px, py, 10, 0, Math.PI * 2);
  ctx.fill();
  markMatCircle(matBuf, (px / SUPERSAMPLE_W) * COLS, (py / SUPERSAMPLE_H) * ROWS, 1.5, MAT.ARROW);
}

function stampFeatureLegendGlyphs(grid, tileDef, rot) {
  for (const f of tileDef.features) {
    const [ax, ay] = rotateAnchor(f.anchor, rot);
    const col = Math.min(COLS - 2, Math.max(1, Math.round(ax * (COLS - 1))));
    const row = Math.min(ROWS - 2, Math.max(1, Math.round(ay * (ROWS - 1))));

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
      const ic = Math.min(COLS - 2, col + 3);
      const ir = Math.max(1, row - 2);
      grid[ir][ic] = { ch: 'I', color: '#fb923c', mat: MAT.INN };
    }
    if (f.hasPrincess) {
      grid[row][col] = { ch: 'P', color: '#f472b6', mat: MAT.PRINCESS };
    }
    if (f.hasArrow) {
      const arrows = ['▲', '»', '▼', '«'];
      const ac = Math.min(COLS - 2, col + 2);
      grid[row][ac] = { ch: arrows[rot % 4], color: '#60a5fa', mat: MAT.ARROW };
    }
  }
  if (tileDef.hasVolcano) {
    grid[9][18] = { ch: 'V', color: '#fde047', mat: MAT.VOLCANO };
  }
  if (tileDef.hasDragon) {
    grid[2][32] = { ch: 'D', color: '#ef4444', mat: MAT.VOLCANO };
  }
  if (tileDef.hasPortal) {
    grid[9][18] = { ch: 'O', color: '#a78bfa', mat: MAT.PORTAL };
  }
  if (tileDef.hasTower) {
    grid[9][18] = { ch: 'T', color: '#cbd5e1', mat: MAT.TOWER };
  }
}

/**
 * Multi-character 3x3 / 5x3 ASCII sprites with solid dark-void silhouette backing (REQ-SPRITE-001).
 */
export const FIGURE_SPRITES = {
  MEEPLE: [' o ', '/|\\', '/ \\'],
  BIG_MEEPLE: [' (O) ', '/[#]\\', '/ | \\'],
  BUILDER: ['_[o]_', '/|B|\\', ' / \\ '],
  PIG: [' ,__, ', '(o..o)', ' "\'\'" '],
  MAYOR: [' \\^/ ', ' (Y) ', ' /|\\ '],
  WAGON: ['.===.', '| W |', 'O---O'],
  BARN: [' /^\\ ', '/[b]\\', '|___|'],
  DRAGON: ['/\\_/\\', '<@V@>', '\\~^~/'],
  FAIRY: ['\\*/', '-✦-', '/*\\'],
};

/**
 * Draw a multi-character ASCII sprite onto a 2D canvas at world pixel (cx, cy)
 * with a solid #04060a silhouette backing so it pops cleanly over dense tile art.
 */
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

/**
 * Draw Tower height stack badge on a tile with towerHeight > 0.
 */
export function drawTowerBadge(ctx, cx, cy, height, capped, capColor, glowMode) {
  const lines = ['+---+', `|T:${height}|`, '|===|', '+---+'];
  drawAsciiSprite(ctx, lines, cx, cy, '#cbd5e1', glowMode);
  if (capped && capColor) {
    drawAsciiSprite(ctx, FIGURE_SPRITES.MEEPLE, cx, cy - 34, capColor, glowMode);
  }
}
