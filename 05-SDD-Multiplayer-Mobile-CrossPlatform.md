# Software Design Document (SDD) 05: Cross-Platform Support, Mobile Touch UI & Zero-Infrastructure Remote Multiplayer

**Project:** Carcassonne ASCII — Offline & Self-Hosted Browser Edition
**Target Version:** 2.0
**Applies To:** Full codebase (`server.py`, launchers, `index.html`, `css/*`, `js/*`, `README.md`, `tests/*`)
**Requirement Convention:** RFC 2119 (`MUST`, `SHOULD`, `MAY`)

---

## 1. Cross-Platform Generalization (De-Macification)

* **REQ-PLAT-001 (Branding & Copy):** Remove all macOS-exclusive branding and assumptions (e.g., `"macOS-Optimized"`, `"Mac Edition"`, Finder-only instructions) from `index.html`, UI headers, help modals, and documentation. Present the project as a universal cross-platform browser game runnable on **Windows, macOS, Linux, iOS, and Android**.
* **REQ-PLAT-002 (Universal Font Stack):** Update CSS and Canvas monospace font stacks to render crisply across all desktop and mobile operating systems:
  `font-family: "SF Mono", "JetBrains Mono", "Cascadia Mono", "Consolas", "Menlo", "DejaVu Sans Mono", "Roboto Mono", monospace;`
* **REQ-PLAT-003 (Universal Launchers):** Replace single-OS launching with a unified Python 3 standard-library entry point (`server.py`, compatible with Python `3.8+`, **zero third-party `pip` packages**) plus tiny convenience wrappers:
  * `server.py` — Main cross-platform launcher & multiplayer relay server (`python server.py` or `python3 server.py`).
  * `start-game.bat` — Windows double-click launcher (runs `py -3 server.py` with fallback to `python server.py`).
  * `start-game.command` — macOS double-click launcher (`chmod +x`, replaces/aliases `play-mac.command` so existing bookmarks still work).
  * `start-game.sh` — Linux shell launcher (`chmod +x`).
  * `start-online.bat` / `start-online.command` / `start-online.sh` — Launches `server.py --public` to start both the local server and a temporary internet share link via `cloudflared`.
* **REQ-PLAT-004 (Headless Tests on Any OS):** Ensure `tests/engine.test.mjs` runs cleanly under **Node.js** (`node tests/engine.test.mjs`) as well as JavaScriptCore (`jsc`), with zero macOS-specific binary paths hardcoded.

---

## 2. Zero-Infrastructure Self-Hosted Server (`server.py`)

### 2.1 Transport & Network Architecture
* **REQ-NET-001:** `server.py` **MUST** use Python's built-in `http.server.ThreadingHTTPServer` bound to `0.0.0.0` (default port `8080`, auto-incrementing to `8081..8099` if busy) so it is reachable immediately from `localhost`, local Wi-Fi (`LAN`), VPNs (e.g., Tailscale/WireGuard), or reverse tunnels (`cloudflared`).
* **REQ-NET-002 (No SSE / No External WebSocket Libs):** All multiplayer state sync **MUST** use lightweight JSON HTTP endpoints with short polling (`~700ms` active, `~2000ms` when `document.hidden === true`) and `Cache-Control: no-store`. This guarantees 100% compatibility with Cloudflare Quick Tunnels (which do not support SSE), corporate/mobile NATs, and instant reconnects after phone screen lock.
* **REQ-NET-003 (Optional Built-in `--public` Tunnel Mode):**
  * When invoked as `python3 server.py --public`, `server.py` **MUST** check if `cloudflared` is in `PATH`.
  * If found, spawn `cloudflared tunnel --url http://localhost:<port>` as a managed child process (cleanly terminated on `Ctrl+C`), parse the generated `https://<random>.trycloudflare.com` URL from its output stream, print it clearly in the terminal, and expose it via `GET /api/server-info`.
  * If `cloudflared` is NOT installed, print concise 1-line install instructions for Windows (`winget`), macOS (`brew`), and Linux, and continue running in LAN/Local mode without crashing.
* **REQ-NET-004 (LAN IP Detection):** On startup, `server.py` **MUST** detect and print the host machine's local LAN IPv4 address (via non-transmitting UDP socket probe to `8.8.8.8:80`, falling back gracefully to `127.0.0.1` when offline) and expose `{ localUrl, lanUrl, publicUrl }` via `GET /api/server-info`.

### 2.2 Multiplayer Relay REST API
All rooms are stored thread-safely in RAM (protected by `threading.Lock`) with automatic expiration of idle rooms after `6 hours`.

| Endpoint | Method | Purpose & Behavior |
| :--- | :---: | :--- |
| `/api/server-info` | `GET` | Returns `{ port, lanUrl, publicUrl, serverMode: true }`. |
| `/api/rooms` | `POST` | Creates a new room. Returns `{ roomCode, hostToken, clientToken, seatIndex: 0 }`. Room codes use readable 5-char uppercase alphanumeric strings avoiding ambiguous chars (`0/O/1/I`, e.g., `K7M4P`). |
| `/api/rooms/<code>/join` | `POST` | Body: `{ name, reconnectToken? }`. If `reconnectToken` matches an existing seat, restores that seat; else assigns the next open human seat (or `spectator` if full). Returns `{ roomCode, clientToken, seatIndex, role, lobby }`. |
| `/api/rooms/<code>/lobby` | `POST` | Host updates match config (expansions, player count `2–6`, bot toggles, seed, farmers/hints, kick seat); Guests may update their own `name` or `color` before match starts. |
| `/api/rooms/<code>/start` | `POST` | Host-only. Transitions room `LOBBY → PLAYING` and stores initial sanitized `GameState` (`version: 1`). |
| `/api/rooms/<code>/action` | `POST` | Body: `{ clientToken, action }`. Server verifies `clientToken` belongs to the room, tags it with `seatIndex` and monotonic `seq`, and appends to `actionQueue`. |
| `/api/rooms/<code>/state` | `POST` | Host-only. Stores latest sanitized `GameState`, bumps `version`, and acknowledges processed `lastProcessedSeq` (pruning older queued actions). |
| `/api/rooms/<code>/sync` | `GET` | Query: `?token=<clientToken>&sinceVersion=<v>&sinceSeq=<s?>`. Updates caller's `lastSeen` timestamp (heartbeat). Returns lobby/presence metadata, `changed: true + state` ONLY if `version > sinceVersion`, and (for Host) any queued guest actions with `seq > sinceSeq`. |

---

## 3. Remote Multiplayer Engine & UX (`js/net/multiplayer.js`)

### 3.1 Host-Authoritative State Synchronization
* **REQ-MP-001 (Zero Rules Duplication):** Multiplayer **MUST** reuse the exact existing JS rules engine (`rules.js`, `graph.js`, `scoring.js`, `bot.js`). The **Host browser** acts as the single authoritative referee:
  1. Host maintains the full `GameState` (including exact `mainDeck`/`riverDeck` order) in memory and autosaves it.
  2. Guests maintain a read-only mirror of the latest sanitized `GameState` (`version`).
  3. When a Guest performs any move (place tile, place/skip figure, play Abbey, recall Abbot, Dragon step, Tower build/capture, prisoner ransom, Wagon move, Arrow bonus), the Guest sends `{ type, payload }` via `POST /api/rooms/<code>/action`.
  4. The Host polls queued actions, validates that the submitting `seatIndex` is legally allowed to act right now (see §3.2), executes the transition through `rules.js`, runs any subsequent **AI Bot** turns automatically, and publishes the updated sanitized snapshot via `POST /api/rooms/<code>/state`.
* **REQ-MP-002 (Strict Actor Validation):**
  * For standard phases (`PLACE_TILE`, `PLACE_FIGURE_OR_ACTION`, `TOWER_CAPTURE`, `WAGON_MOVE`, `ARROW_BONUS`, `PRISONER_EXCHANGE`), the Host **MUST** accept actions ONLY from `seatIndex === state.currentPlayerIndex`.
  * For `DRAGON_MOVEMENT` (Princess & Dragon expansion), the Host **MUST** accept each Dragon step ONLY from the player whose Dragon step it currently is (`dragonMoverIndex`), and display clearly whose step it is on all clients.
  * Invalid or out-of-turn guest actions **MUST** be safely ignored (logged as rejected reason in `lastError` for that client) without corrupting `GameState`.
* **REQ-MP-003 (Deck Sanitization / Anti-Peek):** Before pushing `GameState` to the server, the Host **MUST** strip future un-drawn tile IDs from `mainDeck` and `riverDeck`, sending only `{ remainingMain: state.mainDeck.length, remainingRiver: state.riverDeck.length }` while keeping `activeTile`, `board`, `players`, `phase`, and `historyLog` intact.
* **REQ-MP-004 (Undo Policy in Multiplayer):** Disable local destructive Undo (`U`) for remote multiplayer matches (or restrict to pre-commit tile preview only) so synced clients never desync.

### 3.2 Game Mode Selector, Lobby & Invite Flow
* **REQ-MP-005 (Mode Switcher on Setup Screen):** The landing/setup screen **MUST** offer three clear modes:
  1. **Local Game** (Solo vs. AI Bots or Pass-and-Play Hotseat — works even completely offline without calling `/api/*`).
  2. **Host Multiplayer Room** (Creates a room via `/api/rooms`, displays Room Code + **1-Click Copy Invite Link** `${baseUrl}/?room=${roomCode}` where `baseUrl` prefers `publicUrl` if `--public` tunnel is active, else `window.location.origin`, plus a secondary LAN link if hosting on `localhost`).
  3. **Join Room** (Input box for Room Code + Player Name; also **auto-populates and joins** immediately when opening a link containing `/?room=CODE`).
* **REQ-MP-006 (Live Lobby):** While in `LOBBY`:
  * Host configures expansions (all 7 + Abbot), seed, farmers/hints, total seats (`2–6`), and can toggle vacant seats to **AI Bot** or **Open Human Seat**.
  * Connected remote players appear in real time with green online status dots and can pick their display name & player color.
  * Clicking **Start Match** transitions every connected browser into the game simultaneously.
* **REQ-MP-007 (Presence, Turn Indicator & Reconnect):**
  * Save `{ roomCode, clientToken, role, name }` in `sessionStorage` so refreshing a browser tab or waking a sleeping phone automatically rejoins the exact seat and fetches the latest board.
  * Display live connection status (`Connected`, `Reconnecting...`) and per-player online dots (green if `lastSeen < 8s`, amber/gray if disconnected).
  * When it is **not** your turn, lock board placement/action inputs (while keeping full pan, zoom, tile hover/tap inspection, scoreboard, and log accessible) and show a clear `"Waiting for <Player>..."` status pill.
  * Highlight the **last placed tile** on the board with a subtle animated accent border so remote players immediately spot what changed on their screen.
  * Play a subtle, optional Web Audio API chime (with a Mute toggle in the toolbar) when it becomes your turn.

---

## 4. Mobile-Friendly Responsive & Touch Interface

* **REQ-MOB-001 (Viewport & Safe Areas):**
  * Update `index.html` with `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">`.
  * Use `100dvh` (dynamic viewport height) and CSS `env(safe-area-inset-top/bottom)` so iOS Safari and Android Chrome address bars and gesture indicators never clip buttons.
* **REQ-MOB-002 (Touch Gestures on Canvas):** Implement unified Pointer/Touch handling (`touch-action: none`) in `js/render/viewport.js`:
  * **1-Finger Drag:** Smooth board panning with a `10px` tap-vs-drag threshold so tapping doesn't accidentally drift the camera.
  * **2-Finger Pinch:** Smooth pinch-to-zoom (`0.25×` to `2.6×`) anchored around the midpoint between the two fingers.
  * **Tap-to-Preview & Confirm (Anti-Mis-Tap):** On coarse-pointer/touch devices during `PLACE_TILE`, tapping a highlighted ghost placement slot **selects and previews** the rotated tile at `(x, y)` (locking the preview in place so the player can rotate it with `↺`/`↻` right on the board); tapping **Confirm Place** (or tapping the same previewed slot a second time) commits the placement.
  * **Large Touch Targets:** All interactive buttons, rotated badges (`[1]..[9]`), and tap zones **MUST** meet a minimum `44×44` CSS pixel hit target.
* **REQ-MOB-003 (Responsive Mobile Layout `<= 900px`):**
  * Convert the desktop side-by-side layout into a **full-screen board canvas** with:
    1. **Compact Top Bar (`44px`):** Active player + turn badge (`YOUR TURN` glow in MP), remaining tiles counter, Recenter (`⌖`), and Drawer tabs (`Scores`, `Log`, `Menu`).
    2. **Thumb-Friendly Bottom Action Dock:** Docked cleanly above the safe area:
       * During `PLACE_TILE`: Compact live `48×24` tile preview + large **`↺`**, **`↻`**, **`✓ Place`** (active once a ghost slot is tapped), and **`Abbey`** (when available) buttons.
       * During `PLACE_FIGURE_OR_ACTION` / sub-phases: Horizontally scrollable large pill buttons for every legal action (`[1] City`, `[2] Road`, `Recall Abbot`, `Skip`, etc.).
       * During Opponent's Turn (MP): Slim non-blocking `"Waiting for <Name>..."` bar maximizing board visibility.
    3. **Slide-Up Bottom Sheet Drawer:** Opens smoothly when tapping `Scores`, `Log`, or `Menu` — showing full scoreboard/supplies, event log, Legend/Rules, Room Invite Link (using `navigator.share()` on mobile with clipboard copy fallback), CRT Glow / Sound toggles, and Save/Exit.
  * Pre-Game Setup and Multiplayer Lobby **MUST** stack cleanly into a single scrollable vertical column on portrait phones with readable `16px` inputs (preventing iOS Safari auto-zoom on input focus).
* **REQ-MOB-004 (Mobile Performance):** Cap canvas backing DPR to `Math.min(window.devicePixelRatio || 1, 2)` and default CRT Glow to `OFF` on small touch viewports (still user-toggleable) to preserve smooth 60 FPS battery-friendly performance.

---

## 5. General-Public Documentation (`README.md`)

* **REQ-DOC-001:** Create a concise, clear, cross-platform **`README.md`** in the repository root covering:
  1. **Overview & Features** (201 tiles across Base + 7 expansions + Abbot & Gardens, `48×24` colored ASCII renderer, desktop + mobile, offline solo/hotseat + LAN/remote multiplayer).
  2. **Quick Start — Single-Player / Local Hotseat:**
     * Windows: double-click `start-game.bat` (or `python server.py`)
     * macOS: double-click `start-game.command` (or `python3 server.py`)
     * Linux: `./start-game.sh` (or `python3 server.py`)
     * Requirement: Python 3.8+ (zero packages to install).
  3. **Going Multiplayer — Step-by-Step:**
     * **Same Wi-Fi (LAN):** Start the game, click **Host Multiplayer Room**, and send friends on your Wi-Fi the LAN invite link (`http://<your-ip>:8080/?room=CODE`) shown in the lobby/terminal.
     * **Remote over the Internet (via `cloudflared` — Free, No Account, No Port Forwarding):**
       * One-time install of `cloudflared`:
         * Windows: `winget install -e --id Cloudflare.cloudflared`
         * macOS: `brew install cloudflared`
         * Linux: Cloudflare package repo / `pacman -S cloudflared` / GitHub release binary
       * Option 1 (Automatic): Run `python3 server.py --public` (or double-click `start-online.*`) — the lobby automatically displays the public `https://*.trycloudflare.com/?room=CODE` invite link.
       * Option 2 (Manual): Run `server.py` normally, and in a second terminal run `cloudflared tunnel --url http://localhost:8080`, then open that URL and host a room.
     * **Security Note:** Remind users that closing the terminal (`Ctrl+C`) immediately shuts down both the game server and the temporary tunnel URL.
  4. **Mobile Play & Controls** (1-finger pan, 2-finger pinch zoom, tap-to-preview + confirm) and **Desktop Keyboard Shortcuts**.

---

## 6. Verification & Acceptance Criteria

* **REQ-VERIFY-001 (Automated Backend & Engine Tests):**
  * Existing `tests/engine.test.mjs` **MUST** pass 100% under Node.js (and `jsc` if available).
  * Add a Python automated test script `tests/server.test.py` (using Python stdlib `unittest` + `urllib.request`) that starts `server.py` on an ephemeral port and verifies:
    1. Room creation, guest joining, and seat reconnect via `reconnectToken`.
    2. Lobby config sync between Host and Guest.
    3. Guest action submission → Host polling `actionQueue` → Host pushing sanitized state (`version` increment) → Guest receiving updated state without `mainDeck` leak.
    4. Full HTTP static asset serving (`index.html`, JS modules, CSS).
* **REQ-VERIFY-002 (Real Browser End-to-End Verification):**
  * **Two-Client Sync Test:** Open two separate browser contexts/tabs against `server.py`: Host creates a room, Guest joins via `/?room=CODE`, Host starts match, Host places a tile → verify Guest sees the exact placed tile and gets `"YOUR TURN"` → Guest places a tile → verify Host sees Guest's move in sync with `0` console errors.
  * **Mobile Viewport Test:** Inspect the running app at mobile portrait (`390×844` with touch emulation) and landscape (`844×390`): verify setup screen stacks cleanly, board fills viewport, bottom dock controls are unobstructed and `>= 44px`, tap-to-preview + confirm works, and the slide-up drawer opens cleanly with `0` console errors.
