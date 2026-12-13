/**
 * 32x22 Portrait Colored ASCII Mine Shader & Offscreen Card Cache (07-SDD §4.1)
 */

import { getRotatedMineEdges, getRotatedMineLinks } from '../engine/mine.js';

export const MINE_COLS = 32;
export const MINE_ROWS = 22;
export const CARD_PX_W = 192; // 32 * 6
export const CARD_PX_H = 264; // 22 * 12
const SUP_W = 128; // 32 * 4
const SUP_H = 176; // 22 * 8

const FONT_FAMILY =
  '"SF Mono", "JetBrains Mono", "Cascadia Mono", "Consolas", "Menlo", "DejaVu Sans Mono", "Roboto Mono", monospace';

const MAT = {
  ROCK: 0,
  TUNNEL: 1,
  TIMBER: 2,
  CAVEIN: 3,
  GOAL_VAULT: 4,
  GOLD: 5,
  COAL: 6,
  DOOR_BLUE: 7,
  DOOR_GREEN: 8,
  CRYSTAL: 9,
  LADDER: 10,
};

const RAMPS = {
  [MAT.ROCK]: '.:;#8@%',
  [MAT.TUNNEL]: ' .:-=+*',
  [MAT.TIMBER]: '|=#H+',
  [MAT.CAVEIN]: 'X#^/\\',
  [MAT.GOAL_VAULT]: '.:=#?@',
  [MAT.GOLD]: '.*oO0@$',
  [MAT.COAL]: '.:;#8@',
  [MAT.DOOR_BLUE]: '|=+#[]',
  [MAT.DOOR_GREEN]: '|=+#[]',
  [MAT.CRYSTAL]: '*^o@+',
  [MAT.LADDER]: '|=H#',
};

const cardCache = new Map();
let supCanvas = null;
let supCtx = null;

function getSupBuffer() {
  if (!supCanvas) {
    supCanvas = document.createElement('canvas');
    supCanvas.width = SUP_W;
    supCanvas.height = SUP_H;
    supCtx = supCanvas.getContext('2d', { willReadFrequently: true });
  }
  return { ctx: supCtx };
}

function hash2D(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function strSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function clearMineCardCache() {
  cardCache.clear();
}

/**
 * Get (or generate & cache) 32x22 portrait ASCII canvas for a mine card.
 * @param {Object} cardDef
 * @param {number} rot (0 | 2)
 * @param {boolean} glowMode
 * @param {number} dpr
 * @param {string|null} peekTag ('GOLD' | 'COAL' | null)
 */
export function getCachedMineCardCanvas(cardDef, rot = 0, glowMode = true, dpr = 1, peekTag = null) {
  const scale = Math.min(2, Math.max(1, dpr));
  const key = `${cardDef.id}_${rot}_${glowMode ? 1 : 0}_${peekTag || 'none'}_${scale}`;
  const cached = cardCache.get(key);
  if (cached) return cached;

  const grid = generateMineAsciiGrid(cardDef, rot, peekTag);
  const out = document.createElement('canvas');
  out.width = CARD_PX_W * scale;
  out.height = CARD_PX_H * scale;
  const ctx = out.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#04060a';
  ctx.fillRect(0, 0, CARD_PX_W, CARD_PX_H);

  ctx.font = `bold 10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (glowMode) ctx.shadowBlur = 4;

  const cw = CARD_PX_W / MINE_COLS;
  const ch = CARD_PX_H / MINE_ROWS;
  for (let r = 0; r < MINE_ROWS; r++) {
    const py = r * ch + ch * 0.5;
    for (let c = 0; c < MINE_COLS; c++) {
      const cell = grid[r][c];
      if (cell.ch === ' ') continue;
      const px = c * cw + cw * 0.5;
      ctx.fillStyle = cell.color;
      if (glowMode) ctx.shadowColor = cell.color;
      ctx.fillText(cell.ch, px, py);
    }
  }
  ctx.shadowBlur = 0;

  // Subtle card border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, CARD_PX_W - 1, CARD_PX_H - 1);

  cardCache.set(key, out);
  return out;
}

function edgeMid(e) {
  if (e === 0) return [SUP_W * 0.5, 0];
  if (e === 1) return [SUP_W, SUP_H * 0.5];
  if (e === 2) return [SUP_W * 0.5, SUP_H];
  return [0, SUP_H * 0.5];
}

function edgeStub(e) {
  if (e === 0) return [SUP_W * 0.5, SUP_H * 0.34];
  if (e === 1) return [SUP_W * 0.66, SUP_H * 0.5];
  if (e === 2) return [SUP_W * 0.5, SUP_H * 0.66];
  return [SUP_W * 0.34, SUP_H * 0.5];
}

function markMatLine(matBuf, x0, y0, x1, y1, radCells, mat) {
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = ((x0 + (x1 - x0) * t) / SUP_W) * MINE_COLS;
    const cy = ((y0 + (y1 - y0) * t) / SUP_H) * MINE_ROWS;
    const r0 = Math.max(0, Math.floor(cy - radCells));
    const r1 = Math.min(MINE_ROWS - 1, Math.ceil(cy + radCells));
    const c0 = Math.max(0, Math.floor(cx - radCells * 1.4));
    const c1 = Math.min(MINE_COLS - 1, Math.ceil(cx + radCells * 1.4));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        matBuf[r][c] = mat;
      }
    }
  }
}

export function generateMineAsciiGrid(cardDef, rot, peekTag) {
  const { ctx } = getSupBuffer();
  const seed = strSeed(cardDef.id);
  const matBuf = Array.from({ length: MINE_ROWS }, () => new Uint8Array(MINE_COLS));

  // Unrevealed Goal Card
  if (cardDef.id === 'FACE_DOWN_GOAL' || (cardDef.isGoal && peekTag === 'HIDDEN')) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SUP_W, SUP_H);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, SUP_W - 20, SUP_H - 20);
    for (let r = 0; r < MINE_ROWS; r++) {
      for (let c = 0; c < MINE_COLS; c++) matBuf[r][c] = MAT.GOAL_VAULT;
    }
    const grid = sampleGrid(ctx, matBuf, seed);
    stampCenteredText(grid, 11, '? VAULT ?', '#38bdf8', MAT.GOAL_VAULT);
    if (peekTag === 'GOLD') {
      stampCenteredText(grid, 15, '[GOLD!]', '#facc15', MAT.GOLD);
    } else if (peekTag === 'COAL') {
      stampCenteredText(grid, 15, '[COAL]', '#94a3b8', MAT.COAL);
    }
    return grid;
  }

  // Base cavern rock background
  const rockGrad = ctx.createLinearGradient(0, 0, SUP_W, SUP_H);
  rockGrad.addColorStop(0, '#334155');
  rockGrad.addColorStop(0.5, '#1e293b');
  rockGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = rockGrad;
  ctx.fillRect(0, 0, SUP_W, SUP_H);

  const links = getRotatedMineLinks(cardDef, rot);
  const edges = getRotatedMineEdges(cardDef, rot);

  // Draw connected tunnel groups
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawTunnelStroke = (x0, y0, x1, y1, cx, cy, isBridgeOver = false) => {
    // Timber / rock border
    ctx.strokeStyle = isBridgeOver ? '#78350f' : '#451a03';
    ctx.lineWidth = isBridgeOver ? 28 : 30;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (cx !== null) ctx.quadraticCurveTo(cx, cy, x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.stroke();

    // Ochre tunnel floor
    ctx.strokeStyle = isBridgeOver ? '#fbbf24' : '#d97706';
    ctx.lineWidth = isBridgeOver ? 18 : 20;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (cx !== null) ctx.quadraticCurveTo(cx, cy, x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.stroke();

    // Lit center track
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (cx !== null) ctx.quadraticCurveTo(cx, cy, x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  if (cardDef.special === 'BRIDGE') {
    // Underpass E-W, Overpass N-S
    const [wx, wy] = edgeMid(3);
    const [ex, ey] = edgeMid(1);
    drawTunnelStroke(wx, wy, ex, ey, null, null, false);
    markMatLine(matBuf, wx, wy, ex, ey, 2.0, MAT.TUNNEL);

    const [nx, ny] = edgeMid(0);
    const [sx, sy] = edgeMid(2);
    drawTunnelStroke(nx, ny, sx, sy, null, null, true);
    markMatLine(matBuf, nx, ny, sx, sy, 2.2, MAT.TIMBER);
  } else {
    for (const grp of links) {
      if (grp.length === 1) {
        const [px, py] = edgeMid(grp[0]);
        const [tx, ty] = edgeStub(grp[0]);
        drawTunnelStroke(px, py, tx, ty, null, null, false);
        markMatLine(matBuf, px, py, tx, ty, 2.0, MAT.TUNNEL);
      } else if (grp.length === 2) {
        const [p0x, p0y] = edgeMid(grp[0]);
        const [p1x, p1y] = edgeMid(grp[1]);
        drawTunnelStroke(p0x, p0y, p1x, p1y, SUP_W * 0.5, SUP_H * 0.5, false);
        markMatLine(matBuf, p0x, p0y, SUP_W * 0.5, SUP_H * 0.5, 2.0, MAT.TUNNEL);
        markMatLine(matBuf, SUP_W * 0.5, SUP_H * 0.5, p1x, p1y, 2.0, MAT.TUNNEL);
      } else {
        for (const e of grp) {
          const [px, py] = edgeMid(e);
          drawTunnelStroke(px, py, SUP_W * 0.5, SUP_H * 0.5, null, null, false);
          markMatLine(matBuf, px, py, SUP_W * 0.5, SUP_H * 0.5, 2.0, MAT.TUNNEL);
        }
      }
    }
  }

  // Dead-end cave-in center blockage
  if (cardDef.isDeadEnd) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(SUP_W * 0.5, SUP_H * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(SUP_W * 0.5 - 16, SUP_H * 0.5 - 16);
    ctx.lineTo(SUP_W * 0.5 + 16, SUP_H * 0.5 + 16);
    ctx.moveTo(SUP_W * 0.5 + 16, SUP_H * 0.5 - 16);
    ctx.lineTo(SUP_W * 0.5 - 16, SUP_H * 0.5 + 16);
    ctx.stroke();
    markMatLine(matBuf, SUP_W * 0.5 - 14, SUP_H * 0.5, SUP_W * 0.5 + 14, SUP_H * 0.5, 2.5, MAT.CAVEIN);
  }

  // Colored Doors (Blue / Green)
  if (cardDef.special === 'DOOR_BLUE' || cardDef.special === 'DOOR_GREEN') {
    const isBlue = cardDef.special === 'DOOR_BLUE';
    ctx.fillStyle = isBlue ? '#38bdf8' : '#4ade80';
    ctx.fillRect(SUP_W * 0.5 - 16, SUP_H * 0.5 - 16, 32, 32);
    markMatLine(
      matBuf,
      SUP_W * 0.5 - 12,
      SUP_H * 0.5,
      SUP_W * 0.5 + 12,
      SUP_H * 0.5,
      2.2,
      isBlue ? MAT.DOOR_BLUE : MAT.DOOR_GREEN
    );
  }

  // Start / Ladder
  if (cardDef.isStart || cardDef.special === 'LADDER') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(SUP_W * 0.5 - 14, SUP_H * 0.5 - 22, 28, 44);
    markMatLine(matBuf, SUP_W * 0.5, SUP_H * 0.5 - 18, SUP_W * 0.5, SUP_H * 0.5 + 18, 2.0, MAT.LADDER);
  }

  // Crystals
  if (cardDef.hasCrystal) {
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(SUP_W * 0.25, SUP_H * 0.25, 14, 0, Math.PI * 2);
    ctx.fill();
    markMatLine(matBuf, SUP_W * 0.25, SUP_H * 0.25, SUP_W * 0.25, SUP_H * 0.25, 2.0, MAT.CRYSTAL);
  }

  // Revealed Gold / Coal
  if (cardDef.isGoal && cardDef.goalType === 'GOLD') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(SUP_W * 0.5, SUP_H * 0.5, 28, 0, Math.PI * 2);
    ctx.fill();
    markMatLine(matBuf, SUP_W * 0.5 - 12, SUP_H * 0.5, SUP_W * 0.5 + 12, SUP_H * 0.5, 3.0, MAT.GOLD);
  } else if (cardDef.isGoal && cardDef.goalType === 'COAL') {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(SUP_W * 0.5, SUP_H * 0.5, 24, 0, Math.PI * 2);
    ctx.fill();
    markMatLine(matBuf, SUP_W * 0.5 - 10, SUP_H * 0.5, SUP_W * 0.5 + 10, SUP_H * 0.5, 2.8, MAT.COAL);
  }

  const grid = sampleGrid(ctx, matBuf, seed);

  // Stamp crisp emblem glyphs
  if (cardDef.isStart) stampCenteredText(grid, 11, '|===|', '#fef08a', MAT.LADDER);
  if (cardDef.special === 'LADDER') stampCenteredText(grid, 4, '[LAD]', '#facc15', MAT.LADDER);
  if (cardDef.special === 'DOOR_BLUE') stampCenteredText(grid, 11, '[BLUE]', '#38bdf8', MAT.DOOR_BLUE);
  if (cardDef.special === 'DOOR_GREEN') stampCenteredText(grid, 11, '[GRN]', '#4ade80', MAT.DOOR_GREEN);
  if (cardDef.hasCrystal) stampCenteredText(grid, 4, '*CRY*', '#f0abfc', MAT.CRYSTAL);
  if (cardDef.isGoal && cardDef.goalType === 'GOLD') stampCenteredText(grid, 11, '$GOLD$', '#fde047', MAT.GOLD);
  if (cardDef.isGoal && cardDef.goalType === 'COAL') stampCenteredText(grid, 11, '[COAL]', '#94a3b8', MAT.COAL);

  void edges;
  return grid;
}

function sampleGrid(ctx, matBuf, seed) {
  const imgData = ctx.getImageData(0, 0, SUP_W, SUP_H).data;
  const grid = Array.from({ length: MINE_ROWS }, () => new Array(MINE_COLS));

  for (let r = 0; r < MINE_ROWS; r++) {
    for (let c = 0; c < MINE_COLS; c++) {
      const mat = matBuf[r][c];
      const ramp = RAMPS[mat] || RAMPS[MAT.ROCK];
      let rS = 0; let gS = 0; let bS = 0;
      const x0 = c * 4;
      const y0 = r * 8;
      for (let dy = 0; dy < 8; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const i = ((y0 + dy) * SUP_W + (x0 + dx)) * 4;
          rS += imgData[i]; gS += imgData[i + 1]; bS += imgData[i + 2];
        }
      }
      const rAvg = Math.min(255, (rS / 32) * 1.15);
      const gAvg = Math.min(255, (gS / 32) * 1.15);
      const bAvg = Math.min(255, (bS / 32) * 1.15);
      const lum = (0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg) / 255;
      const noise = (hash2D(c, r, seed) - 0.5) * 0.16;
      const norm = Math.min(0.99, Math.max(0.05, lum + noise));
      grid[r][c] = {
        ch: ramp[Math.floor(norm * ramp.length)],
        color: `rgb(${rAvg | 0},${gAvg | 0},${bAvg | 0})`,
        mat,
      };
    }
  }
  return grid;
}

function stampCenteredText(grid, row, text, color, mat) {
  const startCol = Math.max(1, Math.floor((MINE_COLS - text.length) / 2));
  for (let i = 0; i < text.length; i++) {
    const c = startCol + i;
    if (c < MINE_COLS - 1) {
      grid[row][c] = { ch: text[i], color, mat };
    }
  }
}
