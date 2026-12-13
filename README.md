# Carcassonne ASCII — 48×24 Hi-Res Colored Terminal Edition

An offline, zero-dependency macOS browser-based implementation of **Carcassonne** rendered as dense, multi-shaded **`48×24` colored ASCII art** on an HTML5 HiDPI `<canvas>`.

## Features

- **48×24 Procedural Colored ASCII Shader:** `192×192` supersampled scene painter quantized into `48×24` material-aware colored ASCII tiles (`1,152` glyphs/tile) with offscreen caching, directional lighting, `3×3`/`5×3` multi-character figure sprites, toggleable **CRT Glow / Phosphor Bloom**, and subtle ambient animations.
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
- **2–6 Players:** Mix Human players and Heuristic AI Bots, with independent expansion toggles, seedable PRNG, `localStorage` autosave, and JSON save export/import.

## Requirements & Dependencies

- **Zero npm/bundler dependencies** (pure HTML5, CSS3, and Vanilla ES6 Modules).
- **macOS `/usr/bin/python3`** (included with macOS) to serve static files locally, since browsers block ES6 module imports over `file://`.
- **Modern Browser:** Safari, Chrome, Brave, Firefox, or Arc.
- **For Automated Tests (optional):** macOS built-in JavaScriptCore (`jsc`) or Node.js.

## How to Launch

### Option 1: macOS Launcher (Recommended)
Double-click **`play-mac.command`** in Finder, or run it in Terminal:

```bash
./play-mac.command
```

This starts a local Python HTTP server on `http://localhost:8080` (or the next available port) and opens the game in your default browser. Press `Ctrl+C` in Terminal when finished to stop the server.

### Option 2: Manual Static Server
```bash
python3 -m http.server 8080 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8080` in your browser.

## Controls & Shortcuts

- **Rotate Tile:** `R` (clockwise) / `Shift+R` (counter-clockwise)
- **Place Tile / Action:** Click highlighted cyan ghost boxes (or gold `[ABBEY]` holes in Abbey mode)
- **Select Figure / Action Slot:** `1–9` keys or click numbered badges on the board
- **Skip Figure / Confirm:** `Space` or `Enter`
- **Pan Board:** Click-and-drag, `WASD`, or Arrow keys
- **Zoom (`0.25×` – `2.6×`):** Mouse scroll wheel, `+`, or `-`
- **Recenter on `(0,0)`:** `0`
- **Undo Current Turn:** `U`
- **Legend & Shortcuts Modal:** `H`

## Running Headless Engine Tests

Using macOS built-in JavaScriptCore (`jsc`):
```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/engine.test.mjs
```

Or using Node.js:
```bash
node tests/engine.test.mjs
```
