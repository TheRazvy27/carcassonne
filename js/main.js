import { CarcassonneUI } from './games/carcassonne/render/ui.js';
import { SaboteurUI } from './games/saboteur/render/ui.js';
import { MultiplayerClient } from './net/multiplayer.js';

let activeGameUI = null;
let emblemTimer = null;

function showHub() {
  if (activeGameUI) {
    activeGameUI.destroy();
    activeGameUI = null;
  }
  document.getElementById('setup-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('saboteur-root').style.display = 'none';
  document.getElementById('hub-screen').style.display = 'flex';
  startEmblemAnimation();
}

function stopEmblemAnimation() {
  if (emblemTimer) {
    clearInterval(emblemTimer);
    emblemTimer = null;
  }
}

function startEmblemAnimation() {
  stopEmblemAnimation();
  let frame = 0;
  const render = () => {
    const spark = frame % 2 === 0 ? '*' : '+';
    const water = frame % 2 === 0 ? '~~~' : '-~-';
    const carcEl = document.getElementById('hub-art-carc');
    const sabEl = document.getElementById('hub-art-sab');
    if (carcEl) {
      carcEl.innerHTML =
        `<span style="color:#f4a261">   /\\  _##_  /\\   </span>\n` +
        `<span style="color:#d8e2dc">  |##||####||##|  </span>\n` +
        `<span style="color:#4ade80">..</span><span style="color:#e2e8f0">==</span><span style="color:#38bdf8">${water}</span><span style="color:#e2e8f0">==</span><span style="color:#4ade80">.,${spark},..</span>`;
    }
    if (sabEl) {
      sabEl.innerHTML =
        `<span style="color:#64748b">  ################  </span>\n` +
        `<span style="color:#f59e0b">  ==</span><span style="color:#facc15">[GOLD:${spark}]</span><span style="color:#f59e0b">====  </span>\n` +
        `<span style="color:#94a3b8">   O---O  ⛏  ${spark}    </span>`;
    }
    frame++;
  };
  render();
  emblemTimer = setInterval(render, 650);
}

function launchGame(gameId, mpClient = null, prejoinedLobby = null) {
  stopEmblemAnimation();
  if (activeGameUI) {
    activeGameUI.destroy();
    activeGameUI = null;
  }
  document.getElementById('hub-screen').style.display = 'none';

  if (gameId === 'saboteur') {
    document.getElementById('setup-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'none';
    const sabRoot = document.getElementById('saboteur-root');
    sabRoot.style.display = 'block';
    activeGameUI = new SaboteurUI(sabRoot, {
      mpClient,
      prejoinedLobby,
      onBackToHub: () => showHub(),
    });
  } else {
    document.getElementById('saboteur-root').style.display = 'none';
    document.getElementById('setup-screen').style.display = 'flex';
    activeGameUI = new CarcassonneUI({
      mpClient,
      prejoinedLobby,
      onBackToHub: () => showHub(),
    });
  }
  window.__carcassonneUI = activeGameUI;
}

async function joinCodeFromHub(code, name, reconnectToken = null) {
  const mp = new MultiplayerClient({});
  await mp.fetchServerInfo();
  const data = await mp.joinRoom(code, name, reconnectToken);
  const gameId = data.gameId || data.lobby?.gameId || 'carcassonne';
  launchGame(gameId, mp, data.lobby);
}

window.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('hub-pick-carc').addEventListener('click', () => launchGame('carcassonne'));
  document.getElementById('hub-pick-sab').addEventListener('click', () => launchGame('saboteur'));

  document.getElementById('hub-join-btn').addEventListener('click', async () => {
    const code = document.getElementById('hub-join-code').value.trim().toUpperCase();
    const name = document.getElementById('hub-join-name').value.trim() || 'Guest';
    const errEl = document.getElementById('hub-join-error');
    errEl.textContent = '';
    if (!code) {
      errEl.textContent = 'Please enter a 5-character room code.';
      return;
    }
    try {
      await joinCodeFromHub(code, name);
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  // Auto-route /?room=CODE directly into matching game (REQ-HUB-002)
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  const tempMp = new MultiplayerClient({});
  const saved = tempMp.loadSession();

  if (roomParam) {
    const code = roomParam.trim().toUpperCase();
    const token = saved && saved.roomCode === code ? saved.clientToken : null;
    const name = (saved && saved.name) || 'Guest';
    try {
      await joinCodeFromHub(code, name, token);
      return;
    } catch (err) {
      showHub();
      document.getElementById('hub-join-code').value = code;
      document.getElementById('hub-join-error').textContent = err.message;
      return;
    }
  }

  if (saved && saved.roomCode && saved.clientToken) {
    try {
      await joinCodeFromHub(saved.roomCode, saved.name || 'Player', saved.clientToken);
      return;
    } catch {
      tempMp.clearSession();
    }
  }

  showHub();
});
