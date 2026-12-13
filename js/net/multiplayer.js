import { stepBot } from '../engine/bot.js';
import {
  autoAdvanceIfNoActions,
  buildTowerFloor,
  capTower,
  captureTowerTarget,
  evictWithPrincess,
  moveDragonStep,
  moveFairy,
  moveWagon,
  PHASES,
  placeAbbey,
  placeBarn,
  placeFigure,
  placeTile,
  ransomPrisoner,
  recallAbbot,
  resolveArrowBonus,
  sanitizeStateForNetwork,
  skipFigureAction,
} from '../engine/rules.js';

const MP_SESSION_KEY = 'carcassonne_mp_session_v1';

/**
 * Play a subtle Web Audio API chime when it becomes the local player's turn.
 */
export function playTurnChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.09); // E5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.29);
    setTimeout(() => ctx.close().catch(() => {}), 400);
  } catch {
    // Audio blocked or unsupported
  }
}

export class MultiplayerClient {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.serverInfo = null;
    this.roomCode = null;
    this.clientToken = null;
    this.role = null; // 'host' | 'guest' | 'spectator'
    this.seatIndex = -1;
    this.name = '';
    this.lobby = null;
    this.version = 0;
    this.lastSeq = 0;
    this.connected = false;
    this._pollTimer = null;
    this._stopped = true;
    this._onVisChange = () => {
      if (!this._stopped) this._schedulePoll(100);
    };
  }

  async fetchServerInfo() {
    try {
      const res = await fetch('/api/server-info', { cache: 'no-store' });
      if (!res.ok) return null;
      this.serverInfo = await res.json();
      return this.serverInfo;
    } catch {
      this.serverInfo = null;
      return null;
    }
  }

  saveSession() {
    try {
      if (!this.roomCode || !this.clientToken) return;
      sessionStorage.setItem(
        MP_SESSION_KEY,
        JSON.stringify({
          roomCode: this.roomCode,
          clientToken: this.clientToken,
          role: this.role,
          seatIndex: this.seatIndex,
          name: this.name,
        })
      );
    } catch {
      // ignore
    }
  }

  loadSession() {
    try {
      const raw = sessionStorage.getItem(MP_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  clearSession() {
    try {
      sessionStorage.removeItem(MP_SESSION_KEY);
    } catch {
      // ignore
    }
  }

  async createRoom(name) {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create room');
    this.roomCode = data.roomCode;
    this.clientToken = data.clientToken;
    this.role = 'host';
    this.seatIndex = 0;
    this.name = name;
    this.lobby = data.lobby;
    this.version = data.lobby.version || 0;
    this.lastSeq = 0;
    this.saveSession();
    this.startPolling();
    return data;
  }

  async joinRoom(code, name, reconnectToken = null) {
    const cleanCode = String(code || '').trim().toUpperCase();
    const res = await fetch(`/api/rooms/${cleanCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, reconnectToken }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to join room');
    this.roomCode = data.roomCode;
    this.clientToken = data.clientToken;
    this.role = data.role;
    this.seatIndex = data.seatIndex;
    this.name = name;
    this.lobby = data.lobby;
    this.version = 0;
    this.saveSession();
    this.startPolling();
    return data;
  }

  async updateLobby(payload) {
    if (!this.roomCode || !this.clientToken) return null;
    const res = await fetch(`/api/rooms/${this.roomCode}/lobby`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientToken: this.clientToken, ...payload }),
    });
    const data = await res.json();
    if (res.ok && data.lobby) {
      this.lobby = data.lobby;
      if (this.callbacks.onLobbyUpdate) this.callbacks.onLobbyUpdate(data.lobby);
    }
    return data;
  }

  async startMatch(state) {
    if (this.role !== 'host') return;
    const sanitized = sanitizeStateForNetwork(state);
    const res = await fetch(`/api/rooms/${this.roomCode}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientToken: this.clientToken, state: sanitized }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to start match');
    this.version = data.version;
    this.lobby = data.lobby;
    return data;
  }

  async submitAction(type, payload = {}) {
    if (!this.roomCode || !this.clientToken) return null;
    const res = await fetch(`/api/rooms/${this.roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientToken: this.clientToken,
        action: { type, payload },
      }),
    });
    return res.json();
  }

  async pushState(state, lastProcessedSeq = 0) {
    if (this.role !== 'host' || !this.roomCode) return null;
    const sanitized = sanitizeStateForNetwork(state);
    const res = await fetch(`/api/rooms/${this.roomCode}/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientToken: this.clientToken,
        state: sanitized,
        lastProcessedSeq,
      }),
    });
    const data = await res.json();
    if (res.ok && data.version) {
      this.version = data.version;
    }
    return data;
  }

  startPolling() {
    this._stopped = false;
    document.addEventListener('visibilitychange', this._onVisChange);
    this._schedulePoll(50);
  }

  stopPolling() {
    this._stopped = true;
    if (this._pollTimer) clearTimeout(this._pollTimer);
    this._pollTimer = null;
    document.removeEventListener('visibilitychange', this._onVisChange);
  }

  _schedulePoll(delayMs) {
    if (this._stopped) return;
    if (this._pollTimer) clearTimeout(this._pollTimer);
    this._pollTimer = setTimeout(() => this._pollOnce(), delayMs);
  }

  async _pollOnce() {
    if (this._stopped || !this.roomCode) return;
    try {
      const url = `/api/rooms/${this.roomCode}/sync?token=${encodeURIComponent(this.clientToken)}&sinceVersion=${this.version}&sinceSeq=${this.lastSeq}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        this.connected = false;
        if (this.callbacks.onConnectionChange) this.callbacks.onConnectionChange(false);
      } else {
        const data = await res.json();
        if (!this.connected) {
          this.connected = true;
          if (this.callbacks.onConnectionChange) this.callbacks.onConnectionChange(true);
        }
        this.lobby = data.lobby;
        if (this.callbacks.onLobbyUpdate) this.callbacks.onLobbyUpdate(data.lobby);

        if (this.role === 'host' && Array.isArray(data.actions) && data.actions.length > 0) {
          for (const item of data.actions) {
            if (item.seq > this.lastSeq) {
              this.lastSeq = item.seq;
              if (this.callbacks.onHostReceiveAction) {
                await this.callbacks.onHostReceiveAction(item);
              }
            }
          }
        }

        if (this.role !== 'host' && data.changed && data.state) {
          this.version = data.version;
          if (this.callbacks.onRemoteState) {
            this.callbacks.onRemoteState(data.state, data.status);
          }
        }
      }
    } catch {
      this.connected = false;
      if (this.callbacks.onConnectionChange) this.callbacks.onConnectionChange(false);
    }

    const interval = document.hidden ? 2000 : 700;
    this._schedulePoll(interval);
  }

  getInviteUrl(preferLan = false) {
    if (!this.roomCode) return '';
    let base = window.location.origin;
    if (this.serverInfo) {
      if (!preferLan && this.serverInfo.publicUrl) {
        base = this.serverInfo.publicUrl;
      } else if (preferLan && this.serverInfo.lanUrl) {
        base = this.serverInfo.lanUrl;
      }
    }
    return `${base}/?room=${this.roomCode}`;
  }
}

/**
 * Determine which seatIndex is legally allowed to act right now (REQ-MP-002).
 */
export function getActiveSeatIndex(state) {
  if (!state || state.phase === PHASES.GAME_OVER) return -1;
  if (state.phase === PHASES.DRAGON_MOVEMENT) return state.dragonMoverIndex;
  if (state.phase === PHASES.WAGON_MOVE && state.pendingWagons.length > 0) {
    return state.pendingWagons[0].ownerId;
  }
  return state.currentPlayerIndex;
}

/**
 * Host-authoritative action executor: validates seatIndex and dispatches through rules.js.
 * Also runs autoAdvanceIfNoActions and any subsequent AI Bot turns.
 */
export function executeValidatedAction(state, seatIndex, action) {
  if (!state || !action) return false;
  const expectedSeat = getActiveSeatIndex(state);
  if (seatIndex !== expectedSeat) {
    return false;
  }

  const p = action.payload || {};
  let ok = false;
  switch (action.type) {
    case 'PLACE_TILE':
      ok = placeTile(state, p.x, p.y, p.rot);
      break;
    case 'PLACE_ABBEY':
      ok = placeAbbey(state, p.x, p.y);
      break;
    case 'PLACE_FIGURE':
      ok = placeFigure(state, p);
      break;
    case 'RECALL_ABBOT':
      ok = recallAbbot(state);
      break;
    case 'PRINCESS_EVICT':
      ok = evictWithPrincess(state, p.figureId);
      break;
    case 'PLACE_BARN':
      ok = placeBarn(state, p.cx, p.cy);
      break;
    case 'TOWER_BUILD':
      ok = buildTowerFloor(state, p.x, p.y);
      break;
    case 'TOWER_CAP':
      ok = capTower(state, p.x, p.y);
      break;
    case 'TOWER_CAPTURE':
      ok = captureTowerTarget(state, p.figureId);
      break;
    case 'FAIRY_MOVE':
      ok = moveFairy(state, p.figureId);
      break;
    case 'SKIP_FIGURE':
      ok = skipFigureAction(state);
      break;
    case 'RANSOM_PRISONER':
      ok = ransomPrisoner(state, p.captorId);
      break;
    case 'MOVE_DRAGON':
      ok = moveDragonStep(state, p.x, p.y);
      break;
    case 'ARROW_BONUS':
      ok = resolveArrowBonus(state, p);
      break;
    case 'WAGON_MOVE':
      ok = moveWagon(state, p);
      break;
    default:
      ok = false;
  }

  if (!ok) return false;

  // Auto-skip if 0 legal actions remain in current optional phase
  autoAdvanceIfNoActions(state);

  // Run any subsequent AI bot turns synchronously on the host
  let guard = 0;
  while (state.phase !== PHASES.GAME_OVER && guard < 120) {
    const activeIdx = getActiveSeatIndex(state);
    const activePlayer = state.players[activeIdx];
    if (!activePlayer || !activePlayer.isBot) break;
    if (!stepBot(state)) break;
    guard++;
  }

  return true;
}
