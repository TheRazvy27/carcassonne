# Software Design Document (SDD) 01: System Architecture, Stack & ASCII UI

**Project:** Carcassonne ASCII — Offline Browser Edition (macOS-Optimized)
**Version:** 1.0
**Target Consumer:** Autonomous Coding Agent
**Requirement Convention:** RFC 2119 (`MUST`, `SHOULD`, `MAY`)

---

## 1. Platform & Technology Stack

### 1.1 Runtime Decision
* **REQ-STACK-001:** The application **MUST** run entirely client-side in any modern macOS browser (Safari, Chrome, Firefox, Arc) with zero internet connectivity required.
* **REQ-STACK-002:** The application **MUST** use **HTML5, CSS3, and Vanilla JavaScript (ES6 Modules)** with zero external npm dependencies or bundler steps.
* **REQ-STACK-003:** The project **MUST** include a macOS double-clickable launcher script (`play-mac.command`) in the repository root that starts a local static server on an available port (default `8080`) using `/usr/bin/python3 -m http.server` and opens `http://localhost:8080` in the default macOS browser. (Required because ES modules are blocked over `file://` CORS policies.)
* **REQ-STACK-004:** All game logic **MUST** be decoupled from DOM rendering so the rules engine can run headlessly in Node.js for automated unit testing.

### 1.2 Directory Structure
```text
carcassonne-ascii/
├── play-mac.command            # Executable macOS launcher (chmod +x)
├── index.html                  # Single-page entry point
├── css/
│   └── terminal.css            # Dark terminal theme, monospace grid, player colors
├── js/
│   ├── main.js                 # App bootstrap & view routing
│   ├── data/
│   │   ├── tiles-base.js       # 72 Base Game tile definitions
│   │   ├── tiles-river.js      # 12 The River tile definitions
│   │   ├── tiles-ic.js         # 18 Inns & Cathedrals tile definitions
│   │   ├── tiles-tb.js         # 24 Traders & Builders tile definitions
│   │   ├── tiles-pd.js         # 30 Princess & Dragon tile definitions
│   │   ├── tiles-tower.js      # 18 The Tower tile definitions
│   │   ├── tiles-am.js         # 12 Abbey & Mayor + Abbey tile definitions
│   │   └── tiles-anniv.js      # 15 20th Anniversary tile definitions
│   ├── engine/
│   │   ├── rng.js              # Seedable PRNG (Mulberry32)
│   │   ├── board.js            # Infinite sparse grid (Map<"x,y", PlacedTile>)
│   │   ├── graph.js            # 12-port Union-Find feature connectivity solver
│   │   ├── rules.js            # Turn state machine, validation, expansion hooks
│   │   ├── scoring.js          # Mid-game & end-game scoring calculators
│   │   └── bot.js              # Optional heuristic AI player
│   ├── render/
│   │   ├── ascii-tiles.js      # 9x5 ASCII matrix generator & 90° rotation engine
│   │   ├── viewport.js         # Pannable/zoomable ASCII board renderer
│   │   └── ui.js               # Setup screen, HUD, action bar, event log
│   └── storage/
│       └── persistence.js      # localStorage autosave + JSON export/import
└── tests/
    └── engine.test.mjs         # Node.js headless test suite
```

---

## 2. Core Data Models

### 2.1 Expansion Configuration
```js
/** @typedef {Object} ExpansionConfig */
const ExpansionConfig = {
  river: false,          // The River (12 tiles)
  innsCathedrals: false, // Inns & Cathedrals (18 tiles)
  tradersBuilders: false,// Traders & Builders (24 tiles)
  princessDragon: false, // The Princess & the Dragon (30 tiles)
  tower: false,          // The Tower (18 tiles)
  abbeyMayor: false,     // Abbey & Mayor (12 draw tiles + 1 Abbey/player)
  anniversary20: false,  // 20th Anniversary Expansion (15 tiles)
};
```

### 2.2 Tile & Board Models
* **REQ-DATA-001:** Board coordinates **MUST** use an unbounded sparse map keyed by `"${x},${y}"` where `(0,0)` is the initial tile, `+x` is East, and `+y` is South.
* **REQ-DATA-002:** Rotation **MUST** be stored as `0 | 1 | 2 | 3` representing clockwise 90° steps (`0°`, `90°`, `180°`, `270°`).
* **REQ-DATA-003:** Every tile definition **MUST** be immutable; rotation transformations **MUST** be computed dynamically via pure helper functions.

```js
/** @typedef {'CITY'|'ROAD'|'FIELD'|'RIVER'|'ABBEY'} EdgeType */

/** @typedef {Object} FeatureDef */
// Represents one distinct logical feature on an unrotated tile
const FeatureDef = {
  id: 'f0',                 // Local ID within tile
  type: 'CITY',             // 'CITY'|'ROAD'|'FIELD'|'MONASTERY'|'RIVER'|'TOWER_BASE'
  ports: ['N0','N1','N2'],  // Subset of 12 perimeter ports (see Doc 02 §2.1)
  adjacentCities: [],       // For FIELD features: local IDs of touching CITY features
  hasShield: false,         // +2 pts (or +3 with Cathedral)
  hasCathedral: false,      // Inns & Cathedrals
  hasInn: false,            // Inns & Cathedrals (on ROAD features)
  tradeGood: null,          // null | 'WINE' | 'GRAIN' | 'CLOTH'
  hasPrincess: false,       // Princess & Dragon (on CITY features)
  hasArrow: false,          // 20th Anniversary feature target
  anchor: [2, 4],           // [row, col] inside 9x5 ASCII grid for meeple glyph
};
```

### 2.3 Game State Model
* **REQ-DATA-004:** The entire game state **MUST** be JSON-serializable at any point to enable undo, autosave, and JSON export.
* **REQ-DATA-005:** `GameState` **MUST** include:
  * `seed` (string/number), `rngState` (number)
  * `expansions` (`ExpansionConfig`)
  * `phase` (exact state machine enum defined in Doc 02 §1.1)
  * `players[]` (`id`, `name`, `color`, `isBot`, `score`, `meeples`, `bigMeeple`, `builder`, `pig`, `mayor`, `barn`, `wagon`, `abbeyTile`, `towerFloors`, `prisoners[]`, `tradeGoods: { WINE, GRAIN, CLOTH }`)
  * `currentPlayerIndex`
  * `riverDeck[]`, `mainDeck[]`, `discardedTiles[]`, `activeTile`
  * `board` (serialized `[key, PlacedTile][]`)
  * `dragonPos` (`{x,y} | null`), `dragonStepsLeft` (`number`), `fairyTarget` (`{ meepleId } | { x, y } | null`)
  * `extraTurnGranted` (`boolean`), `extraTurnUsedThisCycle` (`boolean`)
  * `historyLog[]` (human-readable action & scoring events)

---

## 3. Pre-Game Setup Screen Requirements

* **REQ-UI-001:** Before starting a match, the app **MUST** present a full-screen terminal-styled Setup Menu.
* **REQ-UI-002:** The Setup Menu **MUST** allow configuring:
  1. **Players (2 to 6):** Name, color (Red, Blue, Green, Yellow, Black/White, Pink), and Human vs. AI Bot toggle.
  2. **Expansion Toggles (independent checkboxes):**
     * `[ ] The River (12 tiles)`
     * `[ ] Inns & Cathedrals (18 tiles)`
     * `[ ] Traders & Builders (24 tiles)`
     * `[ ] The Princess & the Dragon (30 tiles)`
     * `[ ] The Tower (18 tiles)`
     * `[ ] Abbey & Mayor (12 tiles + 1 Abbey/player)`
     * `[ ] 20th Anniversary Expansion (15 tiles)`
  3. **Live Tile Counter:** Automatically displays total draw-stack tiles (e.g., `Base (72) + Selected (42) = 114 tiles`) and estimated match duration.
  4. **Optional Options:** Random Seed input, "Show Legal Placement Hints" toggle, "Enable Farmers" toggle (default ON), "Resume Saved Game" button (shown if valid autosave exists), and "Import JSON Save" button.

---

## 4. ASCII Art Rendering Engine

### 4.1 Tile Dimensions & Typography
* **REQ-ASCII-001:** The renderer **MUST** use macOS-native monospace fonts: `font-family: "SF Mono", "Menlo", "Monaco", "Courier New", monospace;`.
* **REQ-ASCII-002:** Each tile **MUST** render as an exact **9 columns × 5 rows** character grid (`45` cells). At standard macOS monospace line-height (`1.15`), `9×5` produces a near-1:1 visual square.
* **REQ-ASCII-003:** Adjacent tiles **MUST** touch seamlessly with no outer cell padding so roads, cities, and rivers visually connect across tile borders. Subtle corner dots or faint CSS cell borders (`rgba(255,255,255,0.06)`) **SHOULD** delineate tile boundaries without breaking feature continuity.

### 4.2 Character & Color Palette
| Feature / Element | ASCII Glyphs | Color (Dark Terminal Theme) |
| :--- | :--- | :--- |
| **Field (Grass)** | `.` or `,` (sparse) | Muted Olive / Dark Green (`#2d4f2e`) |
| **City Interior / Wall** | `#` (fill), `+` / `=` / `|` (wall) | Warm Amber / Ochre (`#d99b43`) |
| **Road** | `=` (horiz), `|` (vert), `/` `\` `+` (turns/junctions) | Light Stone Gray (`#d8d8d8`) |
| **River** | `~` (water) | Bright Cyan (`#38bdf8`) |
| **Monastery / Abbey** | `[+]` (Monastery), `[A]` (Abbey) | Gold (`#facc15`) |
| **Shield / Pennant** | `*` inside city | Sky Blue (`#60a5fa`) |
| **Cathedral** | `^` / `C` inside city | Magenta (`#e879f9`) |
| **Inn** | `I` adjacent to road | Warm Orange (`#fb923c`) |
| **Trade Goods** | `W` (Wine), `G` (Grain), `L` (Cloth) | Purple / Yellow / Teal |
| **Volcano / Dragon** | `V` (Volcano), `D` (Dragon icon), `🐉` or `§` (Dragon token) | Crimson Red (`#ef4444`) |
| **Magic Portal / Princess** | `O` (Portal), `P` (Princess) | Violet (`#a78bfa`) / Pink (`#f472b6`) |
| **Fairy Token** | `✦` or `f` | Bright Mint (`#6ee7b7`) |
| **Tower Base / Height** | `T` (empty), `T1`..`T9` (floors) | Steel Gray (`#94a3b8`) |
| **20th Anniv. Arrow** | `»` / `«` / `▲` / `▼` | Festive Blue (`#3b82f6`) |
| **Placed Figures** | `m` (Meeple), `M` (Big), `B` (Builder), `p` (Pig), `Y` (Mayor), `b` (Barn), `W` (Wagon) | Colored by owner's Player Color (bold, inverted badge) |

### 4.3 Rotation Algorithm
* **REQ-ASCII-004:** Rotating a `9×5` ASCII tile clockwise by 90° **MUST** map feature semantics cleanly (not naive pixel transpose, which distorts `9×5` into `5×9`).
* **REQ-ASCII-005:** Therefore, the renderer **MUST** either:
  1. Generate each tile's `9×5` ASCII grid procedurally from its rotated `FeatureDef` ports, center landmark, and icons (RECOMMENDED — guarantees crisp, undistorted `9×5` output at all 4 rotations), OR
  2. Transform directional glyphs (`|` ↔ `=`, `/` ↔ `\`, `▲` → `»` → `▼` → `«`) via an explicit coordinate projection table from normalized `[-1, 1]²` space onto the `9×5` grid.

### 4.4 Interactive Viewport & Controls
* **REQ-UI-003:** The main play screen **MUST** consist of:
  1. **Center Viewport (70–75% width):** Infinite pannable & zoomable ASCII board (`click-drag` or `WASD`/Arrow keys to pan; scroll wheel or `+`/`-` to adjust font-size zoom from `10px` to `24px`; `0` key to recenter on `(0,0)`).
  2. **Right Sidebar (25–30% width):**
     * **Active Tile Preview:** Enlarged `9×5` ASCII preview + rotation button + text description of icons (e.g., `"City (N,W) + Shield + Road (E,S) + Inn"`).
     * **Turn Action Panel:** Context-sensitive buttons for the current phase (Place Tile, Place Meeple/Special Figure by numbered slot `1–9`, Skip, Buy Prisoner, Move Dragon, Place Abbey).
     * **Scoreboard:** All players with score, remaining supply counts (meeples, special figures, towers, prisoners, trade goods).
     * **Remaining Tiles Counter** & **Event Log** (scrollable, timestamped by turn number).
* **REQ-UI-004:** Legal placement coordinates for the active tile's current rotation **MUST** be highlighted on the board as dashed ASCII ghost boxes (`+ - - - +`). Hovering a ghost box **MUST** preview the rotated tile in place; clicking **MUST** place it.
* **REQ-UI-005:** During `PLACE_FIGURE`, every legally claimable feature on the placed tile (or globally for Magic Portal / 20th Anniversary) **MUST** render a numbered badge (`[1]`, `[2]`, ...) at its anchor position so the user can either click directly on the ASCII board or press the number key.
* **REQ-UI-006:** Keyboard shortcuts **MUST** include: `R` (rotate clockwise), `Shift+R` (rotate counter-clockwise), `Space`/`Enter` (confirm/skip figure), `1–9` (select feature/figure slot), `U` (undo current turn before commit), `H` (toggle legend/rules modal).

---

## 5. Persistence, Bot & Verification

* **REQ-SAVE-001:** Game state **MUST** auto-save to `localStorage` under key `carcassonne_ascii_autosave_v1` at the start of every turn.
* **REQ-SAVE-002:** Players **MUST** be able to export the current match as a `.json` file and re-import it later.
* **REQ-BOT-001:** An optional AI Bot **SHOULD** evaluate legal `(x, y, rot)` placements using a fast heuristic (prioritizing completing own features, avoiding giving points to opponents, claiming high-value cities/monasteries, and respecting active expansion rules).
* **REQ-TEST-001:** The `tests/engine.test.mjs` suite **MUST** verify: exact tile counts per expansion, 12-port field splitting, city/road/monastery completion, farmer scoring, and at least one automated test per expansion mechanic.
