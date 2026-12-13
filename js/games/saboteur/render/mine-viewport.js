import { getLegalMinePlacements, GOAL_COORDS, mineKey } from '../engine/mine.js';
import {
  CARD_PX_H,
  CARD_PX_W,
  getCachedMineCardCanvas,
} from './ascii-mine.js';

const FONT_FAMILY =
  '"SF Mono", "JetBrains Mono", "Cascadia Mono", "Consolas", "Menlo", "DejaVu Sans Mono", "Roboto Mono", monospace';

export class MineViewport {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 900;
    this.panX = isMobile ? CARD_PX_W * 0.8 : CARD_PX_W * 3.5;
    this.panY = 0;
    this.zoom = isMobile ? 0.42 : 0.55;
    this.minZoom = 0.25;
    this.maxZoom = 2.6;

    const isSmallTouch =
      typeof window !== 'undefined' &&
      window.innerWidth <= 900 &&
      (navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)')?.matches);

    this.glowMode = !isSmallTouch;
    this.animateAmbient = true;

    this.state = null;
    this.localSeat = 0;
    this.selectedCard = null;
    this.activeRot = 0;
    this.inputLocked = false;

    this.legalPlacements = [];
    this.selectedGhost = null;
    this.hoveredGhost = null;
    this.targetMode = null; // null | 'MAP' | 'ROCKFALL'

    this._pointers = new Map();
    this._dragStart = null;
    this._dragMoved = false;
    this._pinchStartDist = null;
    this._pinchStartZoom = 1;
    this._animFrame = null;
    this._startTime = performance.now();

    this._bindEvents();
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.width = Math.max(200, rect.width);
    this.height = Math.max(200, rect.height);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  centerOnMine() {
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 900;
    this.panX = isMobile ? CARD_PX_W * 0.8 : CARD_PX_W * 3.5;
    this.panY = 0;
  }

  setZoom(newZoom, pivotX = this.width / 2, pivotY = this.height / 2) {
    const clamped = Math.min(this.maxZoom, Math.max(this.minZoom, newZoom));
    const wx = (pivotX - this.width / 2) / this.zoom + this.panX;
    const wy = (pivotY - this.height / 2) / this.zoom + this.panY;
    this.zoom = clamped;
    this.panX = wx - (pivotX - this.width / 2) / this.zoom;
    this.panY = wy - (pivotY - this.height / 2) / this.zoom;
  }

  setState(state, localSeat, selectedCard, activeRot, inputLocked) {
    this.state = state;
    this.localSeat = localSeat;
    this.selectedCard = selectedCard;
    this.activeRot = activeRot;
    this.inputLocked = inputLocked;

    this.targetMode = null;
    this.legalPlacements = [];

    if (!inputLocked && selectedCard && state) {
      if (selectedCard.kind === 'PATH') {
        const p = state.players[localSeat];
        if (p && p.brokenTools.length === 0 && !p.trapped) {
          this.legalPlacements = getLegalMinePlacements(state.board, selectedCard);
        }
      } else if (selectedCard.kind === 'ACTION') {
        if (selectedCard.actionType === 'MAP') this.targetMode = 'MAP';
        else if (selectedCard.actionType === 'ROCKFALL') this.targetMode = 'ROCKFALL';
      }
    }

    if (this.selectedGhost) {
      const stillValid = this.legalPlacements.some(
        (p) => p.x === this.selectedGhost.x && p.y === this.selectedGhost.y
      );
      if (!stillValid) this.selectedGhost = null;
    }
  }

  confirmSelectedGhost() {
    if (!this.selectedGhost || this.inputLocked || !this.selectedCard) return false;
    const { x, y } = this.selectedGhost;
    const match = this.legalPlacements.find(
      (p) => p.x === x && p.y === y && p.rot === this.activeRot
    );
    if (match && this.callbacks.onPlacePath) {
      this.selectedGhost = null;
      this.callbacks.onPlacePath(x, y, this.activeRot);
      return true;
    }
    return false;
  }

  startLoop() {
    if (this._animFrame) cancelAnimationFrame(this._animFrame);
    const loop = (now) => {
      this.render(now);
      this._animFrame = requestAnimationFrame(loop);
    };
    this._animFrame = requestAnimationFrame(loop);
  }

  stopLoop() {
    if (this._animFrame) {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = null;
    }
  }

  screenToMine(sx, sy) {
    const wx = (sx - this.width / 2) / this.zoom + this.panX;
    const wy = (sy - this.height / 2) / this.zoom + this.panY;
    return {
      tx: Math.floor(wx / CARD_PX_W + 0.5),
      ty: Math.floor(wy / CARD_PX_H + 0.5),
    };
  }

  _bindEvents() {
    this._resizeHandler = () => this.resize();
    window.addEventListener('resize', this._resizeHandler);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.canvas.setPointerCapture?.(e.pointerId);
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      if (this._pointers.size === 1) {
        this._dragStart = { x: e.clientX, y: e.clientY };
        this._dragMoved = false;
        this._pinchStartDist = null;
      } else if (this._pointers.size === 2) {
        const pts = Array.from(this._pointers.values());
        this._pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this._pinchStartZoom = this.zoom;
        this._dragMoved = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this._pointers.has(e.pointerId)) {
        const prev = this._pointers.get(e.pointerId);
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        if (this._pointers.size === 1 && this._dragStart) {
          if (Math.hypot(e.clientX - this._dragStart.x, e.clientY - this._dragStart.y) > 10) {
            this._dragMoved = true;
          }
          if (this._dragMoved) {
            this.panX -= (e.clientX - prev.x) / this.zoom;
            this.panY -= (e.clientY - prev.y) / this.zoom;
          }
        } else if (this._pointers.size === 2 && this._pinchStartDist) {
          const pts = Array.from(this._pointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
          if (this._pinchStartDist > 10) {
            this.setZoom(this._pinchStartZoom * (dist / this._pinchStartDist), midX, midY);
          }
        }
      }

      if (this.state && !this.inputLocked && sx >= 0 && sx <= this.width && sy >= 0 && sy <= this.height) {
        const { tx, ty } = this.screenToMine(sx, sy);
        this.hoveredGhost =
          this.legalPlacements.find((p) => p.x === tx && p.y === ty && p.rot === this.activeRot) || null;
      }
    });

    const endPtr = (e) => {
      const was = this._pointers.has(e.pointerId);
      const pType = this._pointers.get(e.pointerId)?.type || e.pointerType;
      this._pointers.delete(e.pointerId);
      if (this._pointers.size < 2) this._pinchStartDist = null;
      if (!was || this._pointers.size > 0 || this._dragMoved) return;

      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (sx < 0 || sx > this.width || sy < 0 || sy > this.height) return;

      this._handleTapOrClick(sx, sy, pType === 'touch');
    };

    this.canvas.addEventListener('pointerup', endPtr);
    this.canvas.addEventListener('pointercancel', endPtr);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        this.setZoom(this.zoom * (e.deltaY < 0 ? 1.12 : 0.89), sx, sy);
      },
      { passive: false }
    );
  }

  destroy() {
    this.stopLoop();
    if (this._resizeHandler) window.removeEventListener('resize', this._resizeHandler);
  }

  _handleTapOrClick(sx, sy, isTouch) {
    if (!this.state || this.inputLocked) return;
    const { tx, ty } = this.screenToMine(sx, sy);

    if (this.targetMode === 'MAP') {
      const g = GOAL_COORDS.find((gc) => gc.x === tx && gc.y === ty);
      if (g) {
        const tile = this.state.board.get(mineKey(tx, ty));
        if (tile && !tile.revealed && this.callbacks.onMapGoal) {
          this.callbacks.onMapGoal(g.index);
        }
      }
      return;
    }

    if (this.targetMode === 'ROCKFALL') {
      const tile = this.state.board.get(mineKey(tx, ty));
      if (tile && !tile.def.isStart && !tile.def.isGoal && this.callbacks.onRockfall) {
        this.callbacks.onRockfall(tx, ty);
      }
      return;
    }

    if (this.selectedCard && this.selectedCard.kind === 'PATH') {
      const anyMatch = this.legalPlacements.find((p) => p.x === tx && p.y === ty);
      const exactMatch = this.legalPlacements.find(
        (p) => p.x === tx && p.y === ty && p.rot === this.activeRot
      );
      if (isTouch) {
        if (!anyMatch) return;
        if (this.selectedGhost && this.selectedGhost.x === tx && this.selectedGhost.y === ty && exactMatch) {
          this.confirmSelectedGhost();
        } else {
          if (!exactMatch && this.callbacks.onSnapRotation) this.callbacks.onSnapRotation(anyMatch.rot);
          this.selectedGhost = { x: tx, y: ty };
          this.callbacks.onSelectGhost?.(this.selectedGhost);
        }
      } else if (exactMatch) {
        this.callbacks.onPlacePath?.(tx, ty, this.activeRot);
      }
    }
  }

  render(now) {
    const ctx = this.ctx;
    const dpr = this.dpr || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.state) {
      ctx.restore();
      return;
    }

    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.panX, -this.panY);

    const localPlayer = this.state.players[this.localSeat];
    const knownGoals = localPlayer?.knownGoals || {};

    // 1. Render placed mine cards
    for (const tile of this.state.board.values()) {
      let peekTag = null;
      if (!tile.revealed && tile.def.isGoal) {
        peekTag = knownGoals[tile.goalIndex] || 'HIDDEN';
      }
      const bmp = getCachedMineCardCanvas(tile.def, tile.rot, this.glowMode, dpr, peekTag);
      const px = tile.x * CARD_PX_W - CARD_PX_W / 2;
      const py = tile.y * CARD_PX_H - CARD_PX_H / 2;
      ctx.drawImage(bmp, px, py, CARD_PX_W, CARD_PX_H);

      if (this.state.lastPlaced && this.state.lastPlaced.x === tile.x && this.state.lastPlaced.y === tile.y) {
        const pulse = 0.45 + 0.4 * Math.sin(now * 0.005);
        ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 2, py + 2, CARD_PX_W - 4, CARD_PX_H - 4);
      }

      if (this.targetMode === 'MAP' && tile.def.isGoal && !tile.revealed) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 3, py + 3, CARD_PX_W - 6, CARD_PX_H - 6);
      } else if (this.targetMode === 'ROCKFALL' && !tile.def.isStart && !tile.def.isGoal) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 3, py + 3, CARD_PX_W - 6, CARD_PX_H - 6);
      }
    }

    // 2. Legal path placement ghosts
    if (!this.inputLocked && this.selectedCard && this.selectedCard.kind === 'PATH') {
      const seen = new Set();
      for (const p of this.legalPlacements) {
        const k = mineKey(p.x, p.y);
        const matchesRot = p.rot === this.activeRot;
        if (!matchesRot && seen.has(k)) continue;
        if (matchesRot) seen.add(k);

        const px = p.x * CARD_PX_W - CARD_PX_W / 2;
        const py = p.y * CARD_PX_H - CARD_PX_H / 2;
        const isSel = this.selectedGhost && this.selectedGhost.x === p.x && this.selectedGhost.y === p.y;
        const isHov = this.hoveredGhost && this.hoveredGhost.x === p.x && this.hoveredGhost.y === p.y;

        if ((isSel || isHov) && matchesRot) {
          const bmp = getCachedMineCardCanvas(this.selectedCard, this.activeRot, this.glowMode, dpr);
          ctx.save();
          ctx.globalAlpha = 0.8;
          ctx.drawImage(bmp, px, py, CARD_PX_W, CARD_PX_H);
          ctx.restore();
          ctx.strokeStyle = isSel ? '#4ade80' : '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(px + 2, py + 2, CARD_PX_W - 4, CARD_PX_H - 4);
        } else {
          ctx.save();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = matchesRot ? 'rgba(56, 189, 248, 0.78)' : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = matchesRot ? 2 : 1;
          ctx.strokeRect(px + 4, py + 4, CARD_PX_W - 8, CARD_PX_H - 8);
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }
}
