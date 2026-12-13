# Carcassonne ASCII — Offline & Self-Hosted Browser Edition

A cross-platform, zero-dependency browser implementation of **Carcassonne** rendered as dense, multi-shaded **`48×24` colored ASCII art** on an HTML5 HiDPI `<canvas>` — playable on **Windows, macOS, Linux, iOS, and Android** (solo, local hotseat, LAN Wi-Fi, or remote over the Internet).

## Features

- **48×24 Procedural Colored ASCII Renderer:** `192×192` supersampled scene painter quantized into `48×24` material-aware colored ASCII tiles (`1,152` glyphs/tile) with offscreen caching, `3×3`/`5×3` multi-character figure sprites, toggleable **CRT Glow / Phosphor Bloom**, and subtle ambient animations.
- **Complete 201-Tile Catalog & 12-Port Topology:**
  - **Base Game** (`72` tiles, including `8` Garden variants)
  - **The Abbot & Gardens** (default ON)
  - **The River** (`12` tiles)
  - **Inns & Cathedrals** (`18` tiles)
  - **Traders & Builders** (`24` tiles)
  - **The Princess & the Dragon** (`30` tiles)
  - **The Tower** (`18` tiles)
  - **Abbey & Mayor** (`12` draw tiles + `1` Abbey reserve tile/player)
  - **20th Anniversary Expansion** (`15` tiles)
- **Zero-Infrastructure Multiplayer:** Self-hosted Python 3.8+ relay server (`server.py`) with Host-authoritative rules validation, anti-peek deck sanitization, auto-reconnect, and optional `cloudflared` public tunnel links.
- **Mobile Touch UI:** Responsive layout with 1-finger pan, 2-finger pinch-to-zoom, tap-to-preview + confirm, bottom action dock, and slide-up drawer.

---

## Quick Start — Single-Player / Local Hotseat

**Requirement:** Python **3.8+** (zero `pip` or `npm` packages to install).

- **Windows:** Double-click **`start-game.bat`** (or run `python server.py` in Command Prompt / PowerShell)
- **macOS:** Double-click **`start-game.command`** (or run `python3 server.py` in Terminal)
- **Linux:** Run **`./start-game.sh`** (or `python3 server.py`)

Your browser will open `http://localhost:8080`. Select **Local Game**, configure 2–6 Human/AI Bot players and expansions, and click **▶ START NEW MATCH**.

---

## Going Multiplayer — Step-by-Step

### Option A: Same Wi-Fi (LAN)
1. Start the game with `start-game.bat` / `start-game.command` / `./start-game.sh`.
2. Click **Host Multiplayer Room**.
3. Click **Copy Invite Link** (or **Copy LAN Link** if hosting from `localhost`) to copy `http://<your-lan-ip>:8080/?room=CODE`.
4. Friends on the same Wi-Fi (on laptops or phones!) open that link to join your lobby directly.

### Option B: Remote Over the Internet (via `cloudflared` — Free, No Account, No Port Forwarding)

**One-time install of `cloudflared`:**
- **Windows:** `winget install -e --id Cloudflare.cloudflared`
- **macOS:** `brew install cloudflared`
- **Linux:** Install via Cloudflare's package repository, `pacman -S cloudflared`, or download the binary from [Cloudflare Releases](https://github.com/cloudflare/cloudflared/releases).

**Launching with a public link:**
- **Automatic (Recommended):** Double-click **`start-online.bat`** / **`start-online.command`** / **`./start-online.sh`** (or run `python3 server.py --public`). Once you click **Host Multiplayer Room**, the lobby automatically displays your public `https://*.trycloudflare.com/?room=CODE` invite link!
- **Manual (2 Terminals):**
  1. Run `python3 server.py` in Terminal 1.
  2. Run `cloudflared tunnel --url http://localhost:8080` in Terminal 2.
  3. Open the printed `https://*.trycloudflare.com` URL in your browser and click **Host Multiplayer Room**.

> **Security Note:** Closing the terminal (`Ctrl+C`) immediately shuts down both the local game server and the temporary `cloudflared` tunnel URL.

---

## Controls

### Mobile / Touch
- **Pan Board:** 1-finger drag
- **Zoom:** 2-finger pinch (`0.25×` – `2.6×`)
- **Place Tile:** Tap a highlighted ghost slot to preview it in place, use **`↺`** / **`↻`** in the bottom dock to rotate, then tap **`✓ Place`** (or tap the same slot again)
- **Scores / Log / Menu:** Tap the top-bar drawer tabs

### Desktop Keyboard & Mouse
- **Rotate Tile:** `R` (clockwise) / `Shift+R` (counter-clockwise)
- **Place Tile:** Click any highlighted cyan ghost box (or gold `[ABBEY]` hole in Abbey mode)
- **Select Figure / Action Slot:** `1–9` keys or click numbered badges on the board
- **Skip Figure / Confirm:** `Space` or `Enter`
- **Pan / Zoom:** Click-and-drag, `WASD` / Arrows, Scroll wheel, `+` / `-`, and `0` to recenter on `(0,0)`
- **Undo Turn (Local only):** `U`
- **Legend & Help:** `H`

---

## Running Automated Tests

**Engine & Rules Suite (Node.js or JavaScriptCore):**
```bash
node tests/engine.test.mjs
# or on macOS without Node:
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/engine.test.mjs
```

**Multiplayer Server & Static Serving Suite (Python 3):**
```bash
python3 tests/server.test.py
```
