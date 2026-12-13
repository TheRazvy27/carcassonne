import { rotateAnchor } from '../data/tile-helpers.js';
import { EXPANSION_META, getTotalTileCount, TILE_ABBEY } from '../data/catalog.js';
import { getLegalPlacements, getTile } from '../engine/board.js';
import { stepBot } from '../engine/bot.js';
import {
  autoAdvanceIfNoActions,
  buildTowerFloor,
  captureTowerTarget,
  createGameState,
  deserializeState,
  evictWithPrincess,
  getArrowBonusTargets,
  getDragonMoves,
  getLegalActionsForCurrentPhase,
  getLegalFigureActions,
  getTowerCaptureTargets,
  getWagonMoveTargets,
  moveDragonStep,
  moveFairy,
  moveWagon,
  PHASES,
  placeAbbey,
  placeBarn,
  placeFigure,
  placeTile,
  PLAYER_PALETTE,
  ransomPrisoner,
  recallAbbot,
  resolveArrowBonus,
  serializeState,
  skipFigureAction,
} from '../engine/rules.js';
import { exportStateJSON, hasAutosave, importStateJSON, loadAutosave, saveAutosave } from '../storage/persistence.js';
import { getCachedTileCanvas, TILE_PX_SIZE } from './ascii-shader.js';
import { BoardViewport } from './viewport.js';

export class GameUI {
  constructor() {
    this.setupPlayers = [
      { name: 'Player 1', isBot: false, colorIndex: 0 },
      { name: 'Bot 2', isBot: true, colorIndex: 1 },
    ];
    this.setupExpansions = {
      abbot: true,
      river: false,
      innsCathedrals: false,
      tradersBuilders: false,
      princessDragon: false,
      tower: false,
      abbeyMayor: false,
      anniversary20: false,
    };

    this.state = null;
    this.activeRot = 0;
    this.abbeyMode = false;
    this.turnSnapshot = null;
    this.selectionBadges = [];
    this.slotActions = [];
    this.botTimer = null;
    this.autoSkipTimer = null;

    this.viewport = new BoardViewport(document.getElementById('board-canvas'), {
      onPlaceTile: (x, y, rot) => this.handlePlaceTile(x, y, rot),
      onPlaceAbbey: (x, y) => this.handlePlaceAbbey(x, y),
      onSelectBadge: (badge) => this.handleSelectBadge(badge),
      onHoverTile: (tile, tx, ty) => this.updateHoverBar(tile, tx, ty),
    });

    this._initSetupScreen();
    this._initGameControls();
  }

  _initSetupScreen() {
    this._renderSetupPlayers();
    this._renderSetupExpansions();
    this._updateTileCounter();

    document.getElementById('btn-add-player').addEventListener('click', () => {
      if (this.setupPlayers.length >= 6) return;
      const idx = this.setupPlayers.length;
      this.setupPlayers.push({ name: `Bot ${idx + 1}`, isBot: true, colorIndex: idx });
      this._renderSetupPlayers();
    });

    document.getElementById('btn-remove-player').addEventListener('click', () => {
      if (this.setupPlayers.length <= 2) return;
      this.setupPlayers.pop();
      this._renderSetupPlayers();
    });

    document.getElementById('btn-start-game').addEventListener('click', () => {
      const seedInput = document.getElementById('input-seed').value.trim();
      const config = {
        seed: seedInput || String(Math.floor(Math.random() * 999999)),
        players: this.setupPlayers.map((p) => ({ ...p })),
        expansions: { ...this.setupExpansions },
        options: {
          showLegalHints: document.getElementById('opt-hints').checked,
          enableFarmers: document.getElementById('opt-farmers').checked,
        },
      };
      this.startMatch(createGameState(config));
    });

    const resumeBtn = document.getElementById('btn-resume-save');
    if (hasAutosave()) {
      resumeBtn.style.display = 'inline-block';
      resumeBtn.addEventListener('click', () => {
        const saved = loadAutosave();
        if (saved) this.startMatch(saved);
      });
    }

    document.getElementById('input-import-json').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const loaded = importStateJSON(text);
        this.startMatch(loaded);
      } catch (err) {
        alert(`Failed to import save: ${err.message}`);
      }
    });
  }

  _renderSetupPlayers() {
    const list = document.getElementById('player-list');
    list.innerHTML = '';
    this.setupPlayers.forEach((p, idx) => {
      const pal = PLAYER_PALETTE[p.colorIndex % PLAYER_PALETTE.length];
      const row = document.createElement('div');
      row.className = 'player-row';

      const dot = document.createElement('span');
      dot.className = 'color-dot';
      dot.style.backgroundColor = pal.color;

      const input = document.createElement('input');
      input.type = 'text';
      input.value = p.name;
      input.addEventListener('input', () => { p.name = input.value; });

      const toggle = document.createElement('button');
      toggle.className = 'btn btn-sm';
      toggle.textContent = p.isBot ? 'AI Bot' : 'Human';
      toggle.addEventListener('click', () => {
        p.isBot = !p.isBot;
        toggle.textContent = p.isBot ? 'AI Bot' : 'Human';
      });

      row.append(dot, input, toggle);
      list.appendChild(row);
    });
  }

  _renderSetupExpansions() {
    const list = document.getElementById('expansion-list');
    list.innerHTML = '';
    for (const meta of EXPANSION_META) {
      const item = document.createElement('label');
      item.className = 'expansion-item';

      const top = document.createElement('div');
      top.className = 'expansion-top';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = this.setupExpansions[meta.key];
      cb.addEventListener('change', () => {
        this.setupExpansions[meta.key] = cb.checked;
        this._updateTileCounter();
      });
      const title = document.createElement('span');
      title.textContent = meta.key === 'abbot'
        ? `${meta.name} (Gardens on 8 Base tiles + 1 Abbot / player)`
        : `${meta.name} (${meta.count} tiles)`;
      top.append(cb, title);

      const desc = document.createElement('div');
      desc.className = 'expansion-desc';
      desc.textContent = meta.desc;

      item.append(top, desc);
      list.appendChild(item);
    }
  }

  _updateTileCounter() {
    const total = getTotalTileCount(this.setupExpansions);
    const added = total - 72;
    const mins = Math.round(total * 0.35);
    document.getElementById('tile-counter').textContent =
      `Base (72) + Selected (${added}) = ${total} tiles (~${mins} min)`;
  }

  _initGameControls() {
    document.getElementById('btn-rotate-cw').addEventListener('click', () => this.rotate(1));
    document.getElementById('btn-rotate-ccw').addEventListener('click', () => this.rotate(-1));
    document.getElementById('btn-zoom-in').addEventListener('click', () => this.viewport.setZoom(this.viewport.zoom * 1.18));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.viewport.setZoom(this.viewport.zoom * 0.85));
    document.getElementById('btn-recenter').addEventListener('click', () => this.viewport.centerOn(0, 0));

    const glowBtn = document.getElementById('btn-toggle-glow');
    glowBtn.addEventListener('click', () => {
      this.viewport.glowMode = !this.viewport.glowMode;
      glowBtn.classList.toggle('active', this.viewport.glowMode);
      glowBtn.textContent = `CRT Glow: ${this.viewport.glowMode ? 'ON' : 'OFF'}`;
      document.body.classList.toggle('crt-scanlines', this.viewport.glowMode);
      this._renderActivePreview();
    });

    const animBtn = document.getElementById('btn-toggle-anim');
    animBtn.addEventListener('click', () => {
      this.viewport.animateAmbient = !this.viewport.animateAmbient;
      animBtn.classList.toggle('active', this.viewport.animateAmbient);
      animBtn.textContent = `Anim: ${this.viewport.animateAmbient ? 'ON' : 'OFF'}`;
    });

    const helpModal = document.getElementById('help-modal');
    document.getElementById('btn-help').addEventListener('click', () => {
      helpModal.style.display = helpModal.style.display === 'none' ? 'flex' : 'none';
    });
    document.getElementById('btn-close-help').addEventListener('click', () => {
      helpModal.style.display = 'none';
    });

    document.getElementById('btn-undo').addEventListener('click', () => this.undoTurn());
    document.getElementById('btn-export').addEventListener('click', () => {
      if (this.state) exportStateJSON(this.state);
    });
    document.getElementById('btn-new-setup').addEventListener('click', () => {
      if (this.botTimer) clearTimeout(this.botTimer);
      this.viewport.stopLoop();
      document.getElementById('game-screen').style.display = 'none';
      document.getElementById('setup-screen').style.display = 'flex';
    });

    window.addEventListener('keydown', (e) => {
      if (!this.state || document.getElementById('game-screen').style.display === 'none') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      const k = e.key.toLowerCase();
      if (k === 'r') {
        this.rotate(e.shiftKey ? -1 : 1);
      } else if (k === 'h') {
        helpModal.style.display = helpModal.style.display === 'none' ? 'flex' : 'none';
      } else if (k === 'u') {
        this.undoTurn();
      } else if (k === '0') {
        this.viewport.centerOn(0, 0);
      } else if (k === '=' || k === '+') {
        this.viewport.setZoom(this.viewport.zoom * 1.15);
      } else if (k === '-') {
        this.viewport.setZoom(this.viewport.zoom * 0.85);
      } else if (k === 'w' || e.key === 'ArrowUp') {
        this.viewport.panY -= 60 / this.viewport.zoom;
      } else if (k === 's' || e.key === 'ArrowDown') {
        this.viewport.panY += 60 / this.viewport.zoom;
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        this.viewport.panX -= 60 / this.viewport.zoom;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        this.viewport.panX += 60 / this.viewport.zoom;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this._handleSkipKey();
      } else if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (this.slotActions[idx]) {
          this.slotActions[idx]();
        }
      }
    });
  }

  startMatch(state) {
    this.state = state;
    this.activeRot = 0;
    this.turnSnapshot = serializeState(state);
    this.viewport.showLegalHints = state.options.showLegalHints;

    document.getElementById('setup-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';
    this.viewport.resize();
    this.viewport.centerOn(0, 0);
    this.viewport.startLoop();

    this.refreshUI();
    this._scheduleBotIfNeeded();
  }

  rotate(delta) {
    if (!this.state || this.state.phase !== PHASES.PLACE_TILE) return;
    this.activeRot = (this.activeRot + delta + 4) % 4;
    this.refreshUI();
  }

  handlePlaceTile(x, y, rot) {
    if (!this.state || this.state.players[this.state.currentPlayerIndex].isBot) return;
    if (placeTile(this.state, x, y, rot)) {
      this.activeRot = 0;
      this.abbeyMode = false;
      this.afterHumanAction();
    }
  }

  handlePlaceAbbey(x, y) {
    if (!this.state || this.state.players[this.state.currentPlayerIndex].isBot) return;
    if (placeAbbey(this.state, x, y)) {
      this.activeRot = 0;
      this.abbeyMode = false;
      this.afterHumanAction();
    }
  }

  handleSelectBadge(badge) {
    if (badge && badge.run) {
      badge.run();
    }
  }

  _handleSkipKey() {
    if (!this.state || this.state.players[this.state.currentPlayerIndex].isBot) return;
    if (this.state.phase === PHASES.PLACE_FIGURE_OR_ACTION) {
      skipFigureAction(this.state);
      this.afterHumanAction();
    } else if (this.state.phase === PHASES.TOWER_CAPTURE) {
      captureTowerTarget(this.state, null);
      this.afterHumanAction();
    } else if (this.state.phase === PHASES.ARROW_BONUS) {
      resolveArrowBonus(this.state, { skip: true });
      this.afterHumanAction();
    } else if (this.state.phase === PHASES.WAGON_MOVE) {
      moveWagon(this.state, { skip: true });
      this.afterHumanAction();
    }
  }

  undoTurn() {
    if (!this.turnSnapshot || !this.state) return;
    this.state = deserializeState(this.turnSnapshot);
    this.activeRot = 0;
    this.refreshUI();
  }

  afterHumanAction() {
    if (this.autoSkipTimer) {
      clearTimeout(this.autoSkipTimer);
      this.autoSkipTimer = null;
    }
    if (this.state.phase === PHASES.PLACE_TILE) {
      this.turnSnapshot = serializeState(this.state);
      saveAutosave(this.state);
    }
    this.refreshUI();
    this._scheduleAutoSkipOrBot();
  }

  _scheduleAutoSkipOrBot() {
    if (!this.state || this.state.phase === PHASES.GAME_OVER) return;
    const activePlayer = this.state.players[this.state.currentPlayerIndex];
    if (
      !activePlayer?.isBot &&
      (this.state.phase === PHASES.PLACE_FIGURE_OR_ACTION ||
        this.state.phase === PHASES.TOWER_CAPTURE ||
        this.state.phase === PHASES.ARROW_BONUS ||
        this.state.phase === PHASES.WAGON_MOVE)
    ) {
      const legal = getLegalActionsForCurrentPhase(this.state);
      if (legal.length === 0) {
        this.autoSkipTimer = setTimeout(() => {
          this.autoSkipTimer = null;
          if (!this.state) return;
          if (autoAdvanceIfNoActions(this.state)) {
            this.afterHumanAction();
          }
        }, 350);
        return;
      }
    }
    this._scheduleBotIfNeeded();
  }

  _scheduleBotIfNeeded() {
    if (this.botTimer) clearTimeout(this.botTimer);
    if (!this.state || this.state.phase === PHASES.GAME_OVER) return;

    const isBotTurn =
      (this.state.phase === PHASES.DRAGON_MOVEMENT && this.state.players[this.state.dragonMoverIndex]?.isBot) ||
      (this.state.phase === PHASES.WAGON_MOVE && this.state.players[this.state.pendingWagons[0]?.ownerId]?.isBot) ||
      (this.state.phase !== PHASES.DRAGON_MOVEMENT && this.state.phase !== PHASES.WAGON_MOVE && this.state.players[this.state.currentPlayerIndex]?.isBot);

    if (!isBotTurn) {
      if (this.state.phase === PHASES.PLACE_TILE) {
        this.turnSnapshot = serializeState(this.state);
        saveAutosave(this.state);
      }
      return;
    }

    this.botTimer = setTimeout(() => {
      if (!this.state) return;
      const acted = stepBot(this.state);
      if (acted) {
        this.refreshUI();
        this._scheduleBotIfNeeded();
      }
    }, 140);
  }

  refreshUI() {
    const s = this.state;
    if (!s) return;

    // Update phase & deck counter
    document.getElementById('phase-badge').textContent = s.phase.replace(/_/g, ' ');
    const remaining = s.riverDeck.length + s.mainDeck.length;
    document.getElementById('deck-counter').textContent =
      s.riverDeck.length > 0 ? `River: ${s.riverDeck.length} | Deck: ${s.mainDeck.length}` : `Tiles Left: ${remaining}`;

    const activeP = s.phase === PHASES.DRAGON_MOVEMENT
      ? s.players[s.dragonMoverIndex]
      : s.players[s.currentPlayerIndex];
    const banner = document.getElementById('active-player-banner');
    banner.textContent = s.phase === PHASES.GAME_OVER
      ? `GAME OVER — Winner: ${s.winners.map((id) => s.players[id].name).join(', ')}`
      : `Turn ${s.turn}: ${activeP.name}${activeP.isBot ? ' (AI)' : ''}`;
    banner.style.borderLeftColor = activeP.color;

    this._renderActivePreview();
    this._renderActionPanel();
    this._renderScoreboard();
    this._renderEventLog();

    this.viewport.setState(s, this.activeRot, this.selectionBadges, this.abbeyMode);
  }

  _renderActivePreview() {
    const canvas = document.getElementById('preview-canvas');
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const size = 288;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, size, size);

    const tileDef = this.abbeyMode
      ? TILE_ABBEY
      : this.state?.activeTile || (this.state?.lastPlaced ? getTile(this.state.board, this.state.lastPlaced.x, this.state.lastPlaced.y)?.def : null);
    const rot = this.abbeyMode
      ? 0
      : this.state?.activeTile ? this.activeRot : (this.state?.lastPlaced ? getTile(this.state.board, this.state.lastPlaced.x, this.state.lastPlaced.y)?.rot || 0 : 0);

    document.getElementById('rot-label').textContent = `${rot * 90}°`;
    const descEl = document.getElementById('tile-desc');

    if (tileDef) {
      const abbotEnabled = Boolean(this.state?.expansions?.abbot);
      const bmp = getCachedTileCanvas(tileDef, rot, this.viewport.glowMode, dpr, abbotEnabled);
      ctx.drawImage(bmp, 0, 0, size, size);
      const desc = abbotEnabled ? tileDef.description : tileDef.description.replace(' + Garden', '');
      descEl.textContent = `[${tileDef.id}] ${desc}`;
    } else {
      descEl.textContent = 'No active tile';
    }
  }

  _renderActionPanel() {
    const panel = document.getElementById('action-panel');
    panel.innerHTML = '';
    this.selectionBadges = [];
    this.slotActions = [];

    const s = this.state;
    const player = s.players[s.currentPlayerIndex];
    const isHuman = !player.isBot;

    const addAction = (label, fn, badgeInfo = null) => {
      const slotNum = this.slotActions.length + 1;
      const wrapped = () => {
        fn();
        this.afterHumanAction();
      };
      this.slotActions.push(wrapped);

      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = slotNum <= 9 ? `[${slotNum}] ${label}` : label;
      btn.disabled = !isHuman;
      btn.addEventListener('click', wrapped);
      panel.appendChild(btn);

      if (badgeInfo && slotNum <= 18) {
        this.selectionBadges.push({
          badge: String(slotNum),
          wx: badgeInfo.wx,
          wy: badgeInfo.wy,
          color: badgeInfo.color || player.color,
          run: wrapped,
        });
      }
    };

    if (s.phase === PHASES.PLACE_TILE) {
      const info = document.createElement('div');
      info.style.color = '#94a3b8';
      info.style.fontSize = '11px';
      info.textContent = this.abbeyMode
        ? 'Abbey Mode: Click a gold dashed [ABBEY] hole on the board.'
        : 'Click a highlighted cyan ghost box on the board to place tile (R to rotate).';
      panel.appendChild(info);

      // Abbey reserve toggle button (REQ-UPD-AM-001)
      if (s.expansions.abbeyMayor && player.abbeyTile > 0 && s.riverDeck.length === 0) {
        const holes = getLegalPlacements(s, TILE_ABBEY);
        const btn = document.createElement('button');
        btn.id = 'btn-abbey-mode';
        btn.className = `btn${this.abbeyMode ? ' btn-accent active' : holes.length > 0 ? ' btn-accent' : ''}`;
        if (holes.length === 0) {
          btn.disabled = true;
          btn.title = 'Requires an empty space surrounded on all 4 orthogonal sides (N, E, S, W)';
          btn.textContent = '[A] Play Abbey Tile (No 4-sided hole)';
        } else {
          btn.textContent = this.abbeyMode
            ? `[A] Cancel Abbey Mode (${holes.length} hole${holes.length > 1 ? 's' : ''})`
            : `[A] Play Abbey Tile (${holes.length} hole${holes.length > 1 ? 's' : ''})`;
          btn.disabled = !isHuman;
          btn.addEventListener('click', () => {
            this.abbeyMode = !this.abbeyMode;
            this.refreshUI();
          });
        }
        panel.appendChild(btn);
      }
    } else if (s.phase === PHASES.PLACE_FIGURE_OR_ACTION) {
      const acts = getLegalFigureActions(s);

      for (const pf of acts.placeFigures) {
        const tile = getTile(s.board, pf.x, pf.y);
        const fDef = tile.def.features.find((f) => f.id === pf.featureId);
        const [ax, ay] = rotateAnchor(fDef.anchor, tile.rot);
        const wx = (pf.x - 0.5 + ax) * TILE_PX_SIZE;
        const wy = (pf.y - 0.5 + ay) * TILE_PX_SIZE;
        const tag = pf.isPortal ? ' (Portal)' : pf.triggersArrow ? ' (Arrow!)' : '';
        addAction(`${pf.kind} on ${pf.featureType}${tag}`, () => placeFigure(s, pf), { wx, wy });
      }

      for (const ar of acts.abbotRecalls) {
        addAction(`Recall Abbot at (${ar.x},${ar.y}) (+${ar.score} pts)`, () => recallAbbot(s), {
          wx: ar.x * TILE_PX_SIZE,
          wy: ar.y * TILE_PX_SIZE - 26,
          color: '#facc15',
        });
      }

      for (const pe of acts.princessEvict) {
        addAction(`Princess: Evict ${s.players[pe.ownerId].name} ${pe.kind}`, () => evictWithPrincess(s, pe.figureId), {
          wx: pe.x * TILE_PX_SIZE,
          wy: pe.y * TILE_PX_SIZE,
          color: '#f472b6',
        });
      }

      for (const bc of acts.barnCorners) {
        addAction(`Place Barn at corner (${bc.cx},${bc.cy})`, () => placeBarn(s, bc.cx, bc.cy), {
          wx: (bc.cx + 0.5) * TILE_PX_SIZE,
          wy: (bc.cy + 0.5) * TILE_PX_SIZE,
          color: '#facc15',
        });
      }

      for (const tb of acts.towerBuilds) {
        addAction(`Tower +1 Floor at (${tb.x},${tb.y})`, () => buildTowerFloor(s, tb.x, tb.y), {
          wx: tb.x * TILE_PX_SIZE,
          wy: tb.y * TILE_PX_SIZE,
          color: '#cbd5e1',
        });
      }

      for (const tc of acts.towerCaps) {
        addAction(`Cap Tower at (${tc.x},${tc.y})`, () => capTower(s, tc.x, tc.y), {
          wx: tc.x * TILE_PX_SIZE,
          wy: tc.y * TILE_PX_SIZE - 24,
          color: '#cbd5e1',
        });
      }

      for (const fm of acts.fairyMoves) {
        addAction(`Move Fairy to ${fm.kind} (${fm.x},${fm.y})`, () => moveFairy(s, fm.figureId), {
          wx: fm.x * TILE_PX_SIZE - 24,
          wy: fm.y * TILE_PX_SIZE - 24,
          color: '#6ee7b7',
        });
      }

      addAction('Skip Figure / Action [Space]', () => skipFigureAction(s));
    } else if (s.phase === PHASES.TOWER_CAPTURE && s.pendingTowerPos) {
      const tile = getTile(s.board, s.pendingTowerPos.x, s.pendingTowerPos.y);
      const targets = getTowerCaptureTargets(s, s.pendingTowerPos.x, s.pendingTowerPos.y, tile.towerHeight);
      for (const t of targets) {
        addAction(`Capture ${s.players[t.ownerId].name}'s ${t.kind} (${t.x},${t.y})`, () => captureTowerTarget(s, t.id), {
          wx: t.x * TILE_PX_SIZE,
          wy: t.y * TILE_PX_SIZE,
          color: '#ef4444',
        });
      }
      addAction('Skip Capture [Space]', () => captureTowerTarget(s, null));
    } else if (s.phase === PHASES.DRAGON_MOVEMENT) {
      const moves = getDragonMoves(s);
      for (const m of moves) {
        addAction(`Move Dragon to (${m.x},${m.y}) [${s.dragonStepsLeft} left]`, () => moveDragonStep(s, m.x, m.y), {
          wx: m.x * TILE_PX_SIZE,
          wy: m.y * TILE_PX_SIZE,
          color: '#ef4444',
        });
      }
    } else if (s.phase === PHASES.ARROW_BONUS) {
      const targets = getArrowBonusTargets(s);
      for (const t of targets.slice(0, 12)) {
        addAction(`Arrow ${s.arrowAction}: ${t.type} (${t.x},${t.y})`, () => resolveArrowBonus(s, t), {
          wx: t.x * TILE_PX_SIZE,
          wy: t.y * TILE_PX_SIZE,
          color: '#3b82f6',
        });
      }
      addAction('Skip Arrow Bonus [Space]', () => resolveArrowBonus(s, { skip: true }));
    } else if (s.phase === PHASES.WAGON_MOVE) {
      const targets = getWagonMoveTargets(s);
      for (const t of targets) {
        addAction(`Move Wagon to ${t.type} (${t.x},${t.y})`, () => moveWagon(s, t), {
          wx: t.x * TILE_PX_SIZE,
          wy: t.y * TILE_PX_SIZE,
          color: '#facc15',
        });
      }
      addAction('Return Wagon to Supply [Space]', () => moveWagon(s, { skip: true }));
    }

    // Prisoner Ransom option (available during active player's turn)
    if (s.expansions.tower && isHuman && player.score >= 3 && s.phase !== PHASES.GAME_OVER) {
      for (const other of s.players) {
        if (other.id === player.id) continue;
        if (other.prisoners.some((p) => p.ownerId === player.id)) {
          addAction(`Ransom Prisoner from ${other.name} (-3 pts)`, () => ransomPrisoner(s, other.id));
        }
      }
    }
  }

  _renderScoreboard() {
    const sb = document.getElementById('scoreboard');
    sb.innerHTML = '';
    const s = this.state;

    for (const p of s.players) {
      const row = document.createElement('div');
      row.className = `score-row${p.id === s.currentPlayerIndex ? ' active' : ''}`;

      const top = document.createElement('div');
      top.className = 'score-top';
      top.innerHTML = `<span style="color:${p.color}">■ ${p.name}${p.isBot ? ' [AI]' : ''}</span><span>${p.score} pts</span>`;

      const parts = [`M:${p.meeples}`];
      if (s.expansions.abbot) parts.push(`Abbot:${p.abbot}`);
      if (s.expansions.innsCathedrals) parts.push(`Big:${p.bigMeeple}`);
      if (s.expansions.tradersBuilders) {
        parts.push(`B:${p.builder} P:${p.pig}`);
        parts.push(`W:${p.tradeGoods.WINE}/G:${p.tradeGoods.GRAIN}/L:${p.tradeGoods.CLOTH}`);
      }
      if (s.expansions.abbeyMayor) {
        parts.push(`Y:${p.mayor} b:${p.barn} Wg:${p.wagon} Abbey:${p.abbeyTile > 0 ? '1' : 'Used'}`);
      }
      if (s.expansions.tower) {
        parts.push(`Twr:${p.towerFloors} Pris:${p.prisoners.length}`);
      }

      const sup = document.createElement('div');
      sup.className = 'score-supply';
      sup.textContent = parts.join(' · ');

      row.append(top, sup);
      sb.appendChild(row);
    }
  }

  _renderEventLog() {
    const el = document.getElementById('event-log');
    el.innerHTML = '';
    const recent = this.state.historyLog.slice(-40);
    for (const line of recent) {
      const div = document.createElement('div');
      div.textContent = line;
      el.appendChild(div);
    }
    el.scrollTop = el.scrollHeight;
  }

  updateHoverBar(tile, tx, ty) {
    const bar = document.getElementById('hover-bar');
    if (!tile) {
      bar.textContent = `(${tx}, ${ty}) Empty · Drag to pan · Scroll to zoom`;
      return;
    }
    const figs = this.state.figures.filter((f) => f.x === tx && f.y === ty);
    const figText = figs.length > 0
      ? ' | Figures: ' + figs.map((f) => `${this.state.players[f.ownerId].name} ${f.kind}`).join(', ')
      : '';
    const twrText = tile.towerHeight > 0 ? ` | Tower H:${tile.towerHeight}${tile.towerCapped ? ' (Capped)' : ''}` : '';
    const desc = this.state.expansions?.abbot ? tile.def.description : tile.def.description.replace(' + Garden', '');
    bar.textContent = `(${tx}, ${ty}) [${tile.def.id}] ${desc}${twrText}${figText}`;
  }
}
