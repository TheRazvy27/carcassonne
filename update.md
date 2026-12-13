# Update Specification (`update.md`): The Abbot & Gardens, Abbey Polish, Auto-End Turn & `48×24` Hi-Res ASCII Upgrade

**Project:** Carcassonne ASCII — Offline Browser Edition (macOS-Optimized)
**Target Version:** 1.2
**Applies To:** Existing codebase (`js/data/*`, `js/engine/*`, `js/render/*`, `tests/engine.test.mjs`)
**Requirement Convention:** RFC 2119 (`MUST`, `SHOULD`, `MAY`)

---

## 1. The Abbot & Gardens Mini-Expansion (Carcassonne 2nd Edition)

### 1.1 Pre-Game Setup & Configuration
* **REQ-UPD-ABB-001:** Add `abbot: true` (default **checked/ON**) to `ExpansionConfig` and display it as an independent checkbox in the Pre-Game Setup screen:
  * `[x] The Abbot (Gardens on 8 Base tiles + 1 Abbot / player)`
* **REQ-UPD-ABB-002:** When `abbot` is enabled, each player **MUST** start with **`1` Abbot** (`player.abbot = 1`) in addition to their `7` standard meeples. Display the Abbot counter in the player scoreboard HUD.

### 1.2 Garden Tile Assignments (Exact 72-Tile Base Preservation)
* **REQ-UPD-ABB-003:** Adding Gardens **MUST NOT** change the Base Game draw-stack total (must remain **72 tiles**). Split **1 copy** from each of the following 8 Base Game tile types in `js/data/tiles-base.js` into a Garden variant containing an additional `GARDEN` feature (`type: 'GARDEN'`, `ports: []`, distinct anchor in the open field):
  1. `BASE-D` (1 of the 3 non-start copies — keep `1` Start + `2` plain + `1` Garden = 4)
  2. `BASE-E` (4 plain + `1` Garden = 5)
  3. `BASE-H` (2 plain + `1` Garden = 3)
  4. `BASE-I` (1 plain + `1` Garden = 2)
  5. `BASE-J` (2 plain + `1` Garden = 3)
  6. `BASE-N` (2 plain + `1` Garden = 3)
  7. `BASE-U` (7 plain + `1` Garden = 8)
  8. `BASE-V` (8 plain + `1` Garden = 9)
* **REQ-UPD-ABB-004:** When `expansions.abbot === false`, `GARDEN` features **MUST** be ignored by the rules engine and omitted by the renderer so those 8 tiles behave and render identically to their plain counterparts.

### 1.3 Abbot Placement, Scoring & Early Recall Rules
* **REQ-UPD-ABB-005 (Placement):** A player **MAY** place their Abbot ONLY on an unoccupied **Monastery**, **Abbey**, or **Garden** on the tile they just placed (or via Magic Portal / `ARROW_GLOBAL_PLACE` onto any unoccupied, incomplete Monastery, Abbey, or Garden on the board).
* **REQ-UPD-ABB-006 (Garden Exclusivity):** Standard Meeples, Big Meeples, Wagons, Mayors, Builders, Pigs, and Barns **MUST NOT** be placed on a `GARDEN` feature. Only an **Abbot** can occupy a Garden.
* **REQ-UPD-ABB-007 (Completion & End-Game Scoring):** An Abbot on a Monastery, Abbey, or Garden scores identically to a Monastery:
  * **In-Game Completion:** Immediately scores **`9 points`** (`1` self + `8` surrounding tiles) when all 8 surrounding orthogonal + diagonal neighbors are filled, and returns to the owner's supply.
  * **End-Game Scoring:** Scores **`1 + count(existing 8-way neighbors)`** points.
* **REQ-UPD-ABB-008 (Early Recall Action):** During `PLACE_FIGURE_OR_ACTION`, if the active player chooses **NOT** to place any figure this turn AND currently has their Abbot on the board, they **MAY** execute a **`RECALL_ABBOT`** action:
  * Immediately score `1 + count(existing 8-way neighbors)` points for the Abbot's tile (plus `+3` if guarded by the Fairy).
  * Return the Abbot to the player's supply (`player.abbot = 1`) and log the recall & score in the event log.
  * Recalling the Abbot counts as the player's action for `PLACE_FIGURE_OR_ACTION` (cannot both place a figure and recall the Abbot on the same turn).
* **REQ-UPD-ABB-009 (Expansion Interactions):**
  * **Dragon:** Can eat an Abbot (unless protected by the Fairy).
  * **Tower:** Can capture an Abbot as a prisoner (ransomable for 3 pts or exchanged).
  * **Fairy:** Can guard an Abbot (`+1 pt` start of turn; `+3 pts` when scored via completion, end-game, OR early recall).
  * **20th Anniversary:** `ARROW_REINFORCE` cannot target a Garden or Monastery.
* **REQ-UPD-ABB-010 (AI Bot):** Update `js/engine/bot.js` so AI players place Abbots on Gardens/Monasteries and evaluate recalling the Abbot when surrounded by `>= 6` tiles or late in the match.

---

## 2. Abbey Reserve Tile (`Abbey & Mayor`) Audit & Usability Fix

* **REQ-UPD-AM-001:** Audit and fix the full playable flow of the `AM-ABBEY` reserve tile in `js/engine/board.js`, `js/engine/rules.js`, `js/render/viewport.js`, and `js/render/ui.js` so Abbeys are unmistakably present and effortless to play whenever `Abbey & Mayor` is enabled:
  1. **Always Visible in HUD:** Show each player's Abbey reserve status (`Abbey: 1` or `Used`) clearly in the scoreboard and display an explicit **`[A] Play Abbey Tile`** toggle button in the Turn Actions panel during `PLACE_TILE` whenever the player still owns their Abbey AND `riverDeck.length === 0`.
  2. **Clear Disabled/Enabled State:** If no 4-sided orthogonal hole `(x, y)` currently exists on the board, show the button as disabled with tooltip `"Requires an empty space surrounded on all 4 orthogonal sides (N, E, S, W)"`. As soon as `>= 1` legal 4-sided hole exists, highlight the button prominently.
  3. **Seamless Placement Mode:** Clicking **`Play Abbey Tile`** switches the active tile preview to `AM-ABBEY` and highlights every valid 4-sided hole on the board with a **gold dashed ghost box**. Clicking a gold ghost box places the Abbey (and puts the already-drawn regular tile back on top of `mainDeck`—or discards/replaces only after placement—so no draw-stack tile is lost!). Clicking the button again cancels Abbey mode and returns to placing the drawn tile.
  4. **Exact Abbey Scoring & Closing:** Placing an Abbey **MUST** close and immediately score any adjacent touching Roads or Cities that now have all open ends sealed, and **MUST** allow placing a Meeple, Big Meeple, Wagon, or Abbot on the Abbey (which completes for `9 pts` once all 8 surrounding orthogonal + diagonal tiles are filled).
  5. **Monastery Clarity:** Verify all Monastery tiles across Base + Expansions (`BASE-A`, `BASE-B`, `RIV-06`, `IC-08`, `IC-16`, `TB-21..23`, `PD-07..08`, `AM-05..06`, `AN-05`, `AN-10`) are clearly labeled `"Monastery"` in the tile preview and hover bar, and have unmistakable high-res ASCII chapel artwork.

---

## 3. Automatic End-of-Turn When No Legal Actions Exist

* **REQ-UPD-TURN-001:** Implement a single authoritative helper `getLegalActionsForCurrentPhase(state)` in `js/engine/rules.js` that enumerates **every** non-skip action legally available to the active player in the current phase.
* **REQ-UPD-TURN-002:** During `PLACE_FIGURE_OR_ACTION`, legal non-skip actions include ONLY those that are genuinely executable right now:
  1. Placing an available figure from supply (Meeple, Big Meeple, Abbot, Builder, Pig, Mayor, Barn, Wagon) onto an actually eligible feature on the placed tile.
  2. Placing via **Magic Portal** (only if placed tile has Portal AND player has an eligible figure in supply AND `>= 1` unoccupied incomplete target exists on the board).
  3. **Princess eviction** (only if placed tile has Princess AND connected city contains `>= 1` removable knight).
  4. **Recall Abbot** (only if `expansions.abbot` is enabled AND player's Abbot is currently on the board).
  5. **Tower build / Tower cap** (only if `expansions.tower` is enabled AND player has Tower Floors + uncapped foundation/tower, OR player has a meeple + uncapped tower of height `>= 1`).
  6. **Fairy move** (only if `expansions.princessDragon` is enabled AND player has `>= 1` figure on the board not already guarding the sole target).
  7. **Prisoner ransom** (only if `expansions.tower` is enabled AND player has `>= 1` captured prisoner AND `player.score >= 3`).
* **REQ-UPD-TURN-003 (Auto-Advance Behavior):**
  * Immediately upon entering `PLACE_FIGURE_OR_ACTION` (as well as optional sub-phases `TOWER_CAPTURE`, `WAGON_MOVE`, or `ARROW_BONUS`), if `getLegalActionsForCurrentPhase(state).length === 0`, the engine **MUST** automatically skip that phase and advance the turn (`RESOLVE_DRAGON` → `SCORE_COMPLETED` → `END_TURN`) without requiring the player to click Skip or press Space.
  * For **Human** players, apply a brief, non-blocking visual beat (`350ms`) with a subtle HUD status toast/log entry (e.g., `"No valid actions available — turn ended automatically."`) before switching to the next player so the player clearly sees their placed tile and any triggered scoring. (Undo `U` is not needed for an auto-ended turn; alternatively, if the tile placed caused scoring, ensure the score delta is clearly logged.)
  * For **AI Bots**, auto-advance immediately without extra delay.

---

## 4. Higher-Resolution `48 × 24` Colored ASCII Renderer & Small-Road Visibility Upgrade

### 4.1 Resolution Upgrade (`36×18` → `48×24`)
* **REQ-UPD-RES-001:** Upgrade the procedural ASCII tile matrix in `js/render/ascii-shader.js` and `js/render/viewport.js` from `36×18` (`648` glyphs/tile) to **`48 columns × 24 rows` (`1,152` glyphs/tile)** — a **+78% increase in visual detail**.
  * `48` and `24` preserve the exact `2:1` monospace character ratio (rendering as a true square tile) and divide evenly by `3` to align 1-to-1 with the 12-port topology (`16` cols per horizontal edge port; `8` rows per vertical edge port).
* **REQ-UPD-RES-002:** Increase the supersampled offscreen scene painter buffer from `144×144` px to **`192×192` px** (`4×8` px per ASCII cell) while preserving offscreen `<canvas>` tile caching (`${tileId}_${rot}_${glowMode}_${scale}`) and viewport frustum culling so 60 FPS pan/zoom is maintained.
* **REQ-UPD-RES-003:** Increase the Active Tile Preview canvas in the right sidebar to at least **`288 × 288` px** and adjust viewport zoom range to **`0.25×` – `2.6×`** so players can zoom both further out (full map overview) and further in (crisp glyph inspection).

### 4.2 Small Road Stub & Feature Legibility Guarantees
* **REQ-UPD-RES-004 (Road Width & Contrast):**
  * Every road **MUST** render with a minimum core width of **`4` ASCII columns** (vertical roads: cols `22..25`) and **`2–3` ASCII rows** (horizontal roads: rows `11..12`), framed by a **`1`-cell dark edge curb** (`#111827` / dark shadow) so roads pop sharply against both grass and city walls.
  * Brighten the road luminance ramp to crisp silver-white cobbles (`#94a3b8` → `#e2e8f0` → `#ffffff` with subtle center dashes) so roads are never mistaken for shadows or field noise.
* **REQ-UPD-RES-005 (City Wall Pull-Back for Short Road Stubs):**
  * On all tiles where a short road stub exits a city wall (e.g., `BASE-S`, `BASE-T`, `IC-07`, `IC-09`, `IC-17`, `TB-03`, `TB-10`, `AM-02`, `AM-04`, `AN-15`), the city wall on the road-facing edge **MUST** pull back so the road stub spans at least **`6` visible ASCII rows** vertically (or **`12` visible ASCII columns** horizontally) from the tile border into a clearly drawn **illuminated stone City Gate archway**.
  * On tiles where a short road enters a Monastery (`BASE-A`, `RIV-06`, `TB-22`, `PD-08`, `AM-05`, `AN-10`), the road **MUST** clearly connect from the tile edge right up to the monastery courtyard entrance with unobstructed contrast.
* **REQ-UPD-RES-006 (Garden, Monastery & Abbey Visual Distinctness):**
  * **Garden (`GARDEN`):** Render a vivid, unmistakable floral walled courtyard (`~12×6` ASCII cells) using bright blossom pinks/magentas (`#f472b6`, `#fb7185`, `#fde047`) framed by lush emerald hedges (`#22c55e`, `#4ade80`) and density glyphs `* @ + o ;`.
  * **Monastery:** Render a prominent golden-roofed chapel (`~14×7` ASCII cells) with peaked spire and bright warm gold cross/arch (`#facc15` → `#fef08a`).
  * **Abbey (`AM-ABBEY`):** Render an ornate grand domed cloister filling the tile center with distinct royal-gold & ivory stonework (`#fbbf24`, `#fef3c7`, `#e2e8f0`) so it stands out immediately from standard Monasteries.
* **REQ-UPD-RES-007 (Abbot ASCII Sprite):** Add a distinct `5×3` colored ASCII sprite for the **Abbot** (mitre hat + staff) with dark-void backing:
  ```text
   /^\
  /(A)\
   | |
  ```

---

## 5. Automated & Visual Verification Requirements

* **REQ-UPD-TEST-001:** Extend `tests/engine.test.mjs` to test:
  1. Base tile count remains strictly `72` with exactly `8` Garden tiles when `abbot` is enabled (and `0` active Garden features when disabled).
  2. Abbot placement rules (allowed on Garden/Monastery/Abbey; rejected on Road/City/Field; standard Meeple rejected on Garden).
  3. Abbot completion (`9 pts`) AND early recall (`1 + neighbors` pts, returns Abbot to supply, respects Fairy `+3`).
  4. Abbey (`AM-ABBEY`) placement into a 4-sided hole, preserving the drawn regular tile, closing adjacent Roads/Cities, and scoring when surrounded by all 8 neighbors.
  5. Automatic turn-ending when a player has `0` legal actions in `PLACE_FIGURE_OR_ACTION` (including 0 meeples in supply and all tile features already occupied).
* **REQ-UPD-TEST-002:** Re-verify in a real browser that:
  * Short-road tiles (`BASE-S`, `BASE-T`, `IC-09`, `AM-04`, `BASE-A`) clearly display their road stubs and city gates at `48×24` resolution (both at `1.0×` zoom and in the sidebar preview).
  * Garden tiles, Abbot placement/recall, Abbey placement mode, and Auto-End Turn all work smoothly with `0` console errors.
