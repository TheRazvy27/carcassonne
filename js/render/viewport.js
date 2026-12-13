import { TILE_ABBEY } from '../data/catalog.js';
import { rotateAnchor } from '../data/tile-helpers.js';
import { coordKey, getLegalPlacements, getTile } from '../engine/board.js';
import { getFairyTileCoord, PHASES } from '../engine/rules.js';
import {
  drawAsciiSprite,
  drawTowerBadge,
  FIGURE_SPRITES,
  getCachedTileCanvas,
  TILE_PX_SIZE,
} from './ascii-shader.js';

export class BoardViewport {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks || {};

    this.panX = 0; // world center offset in px
    this.panY = 0;
    this.zoom = 0.7;
    this.minZoom = 0.25;
    this.maxZoom = 2.6;

    this.glowMode = true;
    this.animateAmbient = true;
    this.showLegalHints = true;

    this.state = null;
    this.activeRot = 0;
    this.abbeyMode = false;
    this.abbeyPlacements = [];
    this.legalPlacements = [];
    this.selectionBadges = []; // { id, label, wx, wy, action }
    this.hoveredTile = null;
    this.hoveredGhost = null;

    this._dragging = false;
    this._dragMoved = false;
    this._lastMouse = { x: 0, y: 0 };
    this._animFrame = null;
    this._startTime = performance.now();

    this._bindEvents();
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    this.width = Math.max(300, rect.width);
    this.height = Math.max(300, rect.height);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  centerOn(wx = 0, wy = 0) {
    this.panX = wx * TILE_PX_SIZE;
    this.panY = wy * TILE_PX_SIZE;
  }

  setZoom(newZoom, pivotScreenX = this.width / 2, pivotScreenY = this.height / 2) {
    const clamped = Math.min(this.maxZoom, Math.max(this.minZoom, newZoom));
    const worldBeforeX = (pivotScreenX - this.width / 2) / this.zoom + this.panX;
    const worldBeforeY = (pivotScreenY - this.height / 2) / this.zoom + this.panY;
    this.zoom = clamped;
    this.panX = worldBeforeX - (pivotScreenX - this.width / 2) / this.zoom;
    this.panY = worldBeforeY - (pivotScreenY - this.height / 2) / this.zoom;
  }

  setState(state, activeRot, selectionBadges = [], abbeyMode = false) {
    this.state = state;
    this.activeRot = activeRot;
    this.abbeyMode = abbeyMode;
    this.selectionBadges = selectionBadges;
    if (state && state.phase === PHASES.PLACE_TILE && state.activeTile) {
      this.legalPlacements = getLegalPlacements(state, state.activeTile);
      this.abbeyPlacements = abbeyMode ? getLegalPlacements(state, TILE_ABBEY) : [];
    } else {
      this.legalPlacements = [];
      this.abbeyPlacements = [];
    }
  }

  startLoop() {
    const loop = (now) => {
      this.render(now);
      this._animFrame = requestAnimationFrame(loop);
    };
    this._animFrame = requestAnimationFrame(loop);
  }

  stopLoop() {
    if (this._animFrame) cancelAnimationFrame(this._animFrame);
  }

  screenToWorld(sx, sy) {
    const wx = (sx - this.width / 2) / this.zoom + this.panX;
    const wy = (sy - this.height / 2) / this.zoom + this.panY;
    return {
      wx,
      wy,
      tx: Math.floor(wx / TILE_PX_SIZE + 0.5),
      ty: Math.floor(wy / TILE_PX_SIZE + 0.5),
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this._dragging = true;
      this._dragMoved = false;
      this._lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this._dragging) {
        const dx = e.clientX - this._lastMouse.x;
        const dy = e.clientY - this._lastMouse.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this._dragMoved = true;
        this.panX -= dx / this.zoom;
        this.panY -= dy / this.zoom;
        this._lastMouse = { x: e.clientX, y: e.clientY };
      }

      if (this.state && sx >= 0 && sx <= this.width && sy >= 0 && sy <= this.height) {
        const { tx, ty } = this.screenToWorld(sx, sy);
        const placed = getTile(this.state.board, tx, ty);
        this.hoveredTile = placed || null;
        if (this.callbacks.onHoverTile) {
          this.callbacks.onHoverTile(this.hoveredTile, tx, ty);
        }

        if (this.state.phase === PHASES.PLACE_TILE) {
          if (this.abbeyMode) {
            const match = this.abbeyPlacements.find((p) => p.x === tx && p.y === ty);
            this.hoveredGhost = match || null;
          } else {
            const match = this.legalPlacements.find(
              (p) => p.x === tx && p.y === ty && p.rot === this.activeRot
            );
            this.hoveredGhost = match || null;
          }
        } else {
          this.hoveredGhost = null;
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!this._dragging) return;
      this._dragging = false;
      if (this._dragMoved) return;

      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (sx < 0 || sx > this.width || sy < 0 || sy > this.height) return;

      this._handleClick(sx, sy);
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        this.setZoom(this.zoom * factor, sx, sy);
      },
      { passive: false }
    );
  }

  _handleClick(sx, sy) {
    if (!this.state) return;
    const { wx, wy, tx, ty } = this.screenToWorld(sx, sy);

    // 1. Check selection badges first (figure slots, dragon moves, tower builds, barn corners)
    if (this.selectionBadges.length > 0) {
      let bestBadge = null;
      let bestDist = 48 / this.zoom;
      for (const b of this.selectionBadges) {
        const d = Math.hypot(wx - b.wx, wy - b.wy);
        if (d < bestDist) {
          bestDist = d;
          bestBadge = b;
        }
      }
      if (bestBadge && this.callbacks.onSelectBadge) {
        this.callbacks.onSelectBadge(bestBadge);
        return;
      }
    }

    // 2. Place tile (or Abbey) on legal ghost
    if (this.state.phase === PHASES.PLACE_TILE) {
      if (this.abbeyMode) {
        const match = this.abbeyPlacements.find((p) => p.x === tx && p.y === ty);
        if (match && this.callbacks.onPlaceAbbey) {
          this.callbacks.onPlaceAbbey(tx, ty);
        }
        return;
      }
      const match = this.legalPlacements.find(
        (p) => p.x === tx && p.y === ty && p.rot === this.activeRot
      );
      if (match && this.callbacks.onPlaceTile) {
        this.callbacks.onPlaceTile(tx, ty, this.activeRot);
      }
    }
  }

  render(now) {
    const ctx = this.ctx;
    const dpr = this.dpr || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pitch-black background (#04060a)
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.state) {
      ctx.restore();
      return;
    }

    // Camera transform
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.panX, -this.panY);

    // Frustum bounds in world tile coords
    const halfW = this.width / (2 * this.zoom);
    const halfH = this.height / (2 * this.zoom);
    const minTx = Math.floor((this.panX - halfW) / TILE_PX_SIZE - 1);
    const maxTx = Math.ceil((this.panX + halfW) / TILE_PX_SIZE + 1);
    const minTy = Math.floor((this.panY - halfH) / TILE_PX_SIZE - 1);
    const maxTy = Math.ceil((this.panY + halfH) / TILE_PX_SIZE + 1);

    const abbotEnabled = Boolean(this.state.expansions?.abbot);

    // 1. Blit cached 48x24 ASCII tiles with frustum culling
    for (const tile of this.state.board.values()) {
      if (tile.x < minTx || tile.x > maxTx || tile.y < minTy || tile.y > maxTy) continue;
      const bmp = getCachedTileCanvas(tile.def, tile.rot, this.glowMode, dpr, abbotEnabled);
      const px = tile.x * TILE_PX_SIZE - TILE_PX_SIZE / 2;
      const py = tile.y * TILE_PX_SIZE - TILE_PX_SIZE / 2;
      ctx.drawImage(bmp, px, py, TILE_PX_SIZE, TILE_PX_SIZE);

      // Highlight last placed tile subtly
      if (this.state.lastPlaced && this.state.lastPlaced.x === tile.x && this.state.lastPlaced.y === tile.y) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE_PX_SIZE - 2, TILE_PX_SIZE - 2);
      }
    }

    // 2. Ambient ASCII animations (river shimmer, volcano embers, portal sparks)
    if (this.animateAmbient) {
      this._renderAmbientAnimations(ctx, now, minTx, maxTx, minTy, maxTy);
    }

    // 3. Legal placement ghost boxes (cyan for regular, gold for Abbey mode)
    if (this.state.phase === PHASES.PLACE_TILE && this.abbeyMode) {
      for (const p of this.abbeyPlacements) {
        if (p.x < minTx || p.x > maxTx || p.y < minTy || p.y > maxTy) continue;
        const px = p.x * TILE_PX_SIZE - TILE_PX_SIZE / 2;
        const py = p.y * TILE_PX_SIZE - TILE_PX_SIZE / 2;
        if (this.hoveredGhost && this.hoveredGhost.x === p.x && this.hoveredGhost.y === p.y) {
          const previewBmp = getCachedTileCanvas(TILE_ABBEY, 0, this.glowMode, dpr, abbotEnabled);
          ctx.save();
          ctx.globalAlpha = 0.78;
          ctx.drawImage(previewBmp, px, py, TILE_PX_SIZE, TILE_PX_SIZE);
          ctx.restore();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.strokeRect(px + 2, py + 2, TILE_PX_SIZE - 4, TILE_PX_SIZE - 4);
        } else {
          ctx.save();
          ctx.setLineDash([10, 6]);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
          ctx.lineWidth = 3;
          ctx.strokeRect(px + 4, py + 4, TILE_PX_SIZE - 8, TILE_PX_SIZE - 8);
          ctx.restore();
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 16px "SF Mono", Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('[ABBEY]', p.x * TILE_PX_SIZE, p.y * TILE_PX_SIZE);
        }
      }
    } else if (this.state.phase === PHASES.PLACE_TILE && this.state.activeTile && this.showLegalHints) {
      const seenCoords = new Set();
      for (const p of this.legalPlacements) {
        if (p.x < minTx || p.x > maxTx || p.y < minTy || p.y > maxTy) continue;
        const key = coordKey(p.x, p.y);
        const matchesCurrentRot = p.rot === this.activeRot;
        if (!matchesCurrentRot && seenCoords.has(key)) continue;
        if (matchesCurrentRot) seenCoords.add(key);

        const px = p.x * TILE_PX_SIZE - TILE_PX_SIZE / 2;
        const py = p.y * TILE_PX_SIZE - TILE_PX_SIZE / 2;

        if (this.hoveredGhost && this.hoveredGhost.x === p.x && this.hoveredGhost.y === p.y && matchesCurrentRot) {
          const previewBmp = getCachedTileCanvas(this.state.activeTile, this.activeRot, this.glowMode, dpr, abbotEnabled);
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(previewBmp, px, py, TILE_PX_SIZE, TILE_PX_SIZE);
          ctx.restore();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(px + 2, py + 2, TILE_PX_SIZE - 4, TILE_PX_SIZE - 4);
        } else {
          ctx.save();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = matchesCurrentRot ? 'rgba(56, 189, 248, 0.75)' : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = matchesCurrentRot ? 2 : 1;
          ctx.strokeRect(px + 4, py + 4, TILE_PX_SIZE - 8, TILE_PX_SIZE - 8);
          ctx.restore();
          if (matchesCurrentRot) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
            ctx.font = 'bold 14px "SF Mono", Menlo, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', p.x * TILE_PX_SIZE, p.y * TILE_PX_SIZE);
          }
        }
      }
    }

    // 4. Towers (height badges & capped meeples)
    for (const tile of this.state.board.values()) {
      if (tile.towerHeight > 0) {
        const capColor = tile.towerCapOwnerId !== null
          ? this.state.players[tile.towerCapOwnerId]?.color
          : null;
        drawTowerBadge(
          ctx,
          tile.x * TILE_PX_SIZE,
          tile.y * TILE_PX_SIZE,
          tile.towerHeight,
          tile.towerCapped,
          capColor,
          this.glowMode
        );
      }
    }

    // 5. Barns (at 4-tile corner intersections)
    for (const barn of this.state.barns) {
      const p = this.state.players[barn.ownerId];
      const wx = (barn.cx + 0.5) * TILE_PX_SIZE;
      const wy = (barn.cy + 0.5) * TILE_PX_SIZE;
      drawAsciiSprite(ctx, FIGURE_SPRITES.BARN, wx, wy, p?.color || '#fff', this.glowMode);
    }

    // 6. Placed Figures (3x3 / 5x3 ASCII sprites)
    for (const fig of this.state.figures) {
      if (fig.isTowerCap) continue;
      const tile = getTile(this.state.board, fig.x, fig.y);
      if (!tile) continue;
      const fDef = tile.def.features.find((f) => f.id === fig.featureId);
      if (!fDef) continue;
      const [ax, ay] = rotateAnchor(fDef.anchor, tile.rot);
      const wx = (tile.x - 0.5 + ax) * TILE_PX_SIZE;
      const wy = (tile.y - 0.5 + ay) * TILE_PX_SIZE;
      const owner = this.state.players[fig.ownerId];
      const sprite = FIGURE_SPRITES[fig.kind] || FIGURE_SPRITES.MEEPLE;
      drawAsciiSprite(ctx, sprite, wx, wy, owner?.color || '#fff', this.glowMode);
    }

    // 7. Dragon & Fairy tokens
    if (this.state.dragonPos) {
      const dx = this.state.dragonPos.x * TILE_PX_SIZE + TILE_PX_SIZE * 0.25;
      const dy = this.state.dragonPos.y * TILE_PX_SIZE - TILE_PX_SIZE * 0.22;
      drawAsciiSprite(ctx, FIGURE_SPRITES.DRAGON, dx, dy, '#ef4444', true);
    }

    const fairyCoord = getFairyTileCoord(this.state);
    if (fairyCoord) {
      const fx = fairyCoord.x * TILE_PX_SIZE - TILE_PX_SIZE * 0.28;
      const fy = fairyCoord.y * TILE_PX_SIZE - TILE_PX_SIZE * 0.28;
      drawAsciiSprite(ctx, FIGURE_SPRITES.FAIRY, fx, fy, '#6ee7b7', true);
    }

    // 8. Interactive Selection Badges ([1], [2], ...)
    for (const b of this.selectionBadges) {
      ctx.save();
      ctx.fillStyle = '#04060a';
      ctx.strokeStyle = b.color || '#facc15';
      ctx.lineWidth = 2;
      const label = `[${b.badge}]`;
      ctx.font = 'bold 14px "SF Mono", Menlo, monospace';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillRect(b.wx - tw / 2, b.wy - 13, tw, 26);
      ctx.strokeRect(b.wx - tw / 2, b.wy - 13, tw, 26);
      ctx.fillStyle = b.color || '#facc15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, b.wx, b.wy);
      ctx.restore();
    }

    ctx.restore();
  }

  _renderAmbientAnimations(ctx, now, minTx, maxTx, minTy, maxTy) {
    const t = (now - this._startTime) * 0.001;
    ctx.save();
    ctx.font = 'bold 12px "SF Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const tile of this.state.board.values()) {
      if (tile.x < minTx || tile.x > maxTx || tile.y < minTy || tile.y > maxTy) continue;
      const cx = tile.x * TILE_PX_SIZE;
      const cy = tile.y * TILE_PX_SIZE;

      if (tile.def.hasVolcano) {
        const pulse = Math.sin(t * 4 + tile.x) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.4 + pulse * 0.5})`;
        ctx.fillText('*', cx - 12 + Math.sin(t * 3) * 6, cy - 28 - (t * 14) % 16);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.4 + (1 - pulse) * 0.5})`;
        ctx.fillText('^', cx + 10, cy - 24 - ((t * 18 + 7) % 16));
      } else if (tile.def.hasPortal) {
        const angle = t * 2.5;
        ctx.fillStyle = 'rgba(167, 139, 250, 0.8)';
        ctx.fillText('+', cx + Math.cos(angle) * 26, cy + Math.sin(angle) * 26);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.fillText('*', cx - Math.cos(angle) * 26, cy - Math.sin(angle) * 26);
      } else if (tile.def.edges.includes('RIVER')) {
        const drift = ((t * 24) % 40) - 20;
        ctx.fillStyle = 'rgba(224, 251, 252, 0.55)';
        ctx.fillText('~', cx + drift, cy + Math.sin(t * 2 + tile.x) * 8);
      }
    }
    ctx.restore();
  }
}
