# Software Design Document (SDD) 02: Game Rules, Graph Engine & Expansion Mechanics

**Project:** Carcassonne ASCII — Offline Browser Edition
**Version:** 1.0
**Scope:** Core Carcassonne ruleset + all 7 selectable expansions + multi-expansion conflict resolution

---

## 1. Turn Lifecycle State Machine

### 1.1 Exact Phase Transitions
* **REQ-RULE-001:** The engine **MUST** enforce the following finite state machine:
  1. `SETUP` → Build decks, assign starting supplies, place initial tile at `(0,0)`.
  2. `DRAW_TILE` → Draw next tile (from `riverDeck` if non-empty, else `mainDeck`). If the tile has zero legal placements on the entire board, discard it, log the event, and draw again. If both decks are empty, transition to `END_GAME_SCORING`.
     * *Abbey & Mayor hook:* Before drawing (or instead of placing the drawn tile if player chooses "Use Abbey" at start of turn), a player with their Abbey tile may choose to play their Abbey into an eligible 4-sided hole.
  3. `START_OF_TURN_BONUS` → *Princess & Dragon hook:* If the active player has a meeple sharing a tile with the **Fairy**, award `+1 point` immediately.
  4. `PLACE_TILE` → Active player places the drawn tile (or Abbey) at a legal `(x, y, rot)`.
     * *Builder hook:* Check if the placed tile extends a Road or City that already contained the active player's Builder (and `extraTurnUsedThisCycle === false`). If yes, set `extraTurnGranted = true`.
     * *Volcano hook:* If the tile has a Volcano, move/spawn the Dragon onto this tile immediately and skip normal meeple placement (`PLACE_FIGURE` is bypassed unless Abbey/special applies; go straight to `SCORE_COMPLETED`).
  5. `PLACE_FIGURE_OR_ACTION` → Active player chooses **ONE** of the following (or skips):
     * Place a standard Meeple (or Big Meeple / Mayor / Wagon / Builder / Pig) onto a valid feature of the just-placed tile.
     * *Princess hook:* If the placed tile contains a Princess in a city that connects to an occupied city, player **MAY** remove 1 knight from that city (instead of placing a figure).
     * *Magic Portal hook:* If the placed tile has a Magic Portal, player **MAY** place a meeple on any unoccupied, incomplete feature anywhere on the board.
     * *Tower hook:* Place 1 Tower Floor on any uncapped Tower Foundation/Tower on the board (and optionally capture 1 eligible meeple in range), OR place a meeple on top of a Tower to cap it permanently.
     * *Barn hook:* If the placed tile completes a 4-tile all-field intersection with no Barn and no Farmers (or per official rule: a 4-tile field corner with no Barn; existing farmers score immediately and are removed), place the Barn on that intersection.
     * *Fairy hook:* If the player did **NOT** place a meeple/figure this turn, they **MAY** move the Fairy onto any tile containing one of their own meeples.
     * *20th Anniversary hook:* If the player places a meeple on the feature marked with the Festive Arrow, trigger the tile's Arrow Bonus Action (see §4.7).
  6. `RESOLVE_DRAGON` → *Princess & Dragon hook:* If the placed tile has a **Dragon** icon AND the Dragon is currently on the board (a Volcano has been placed), enter interactive `DRAGON_MOVEMENT` sub-phase for `6` steps.
  7. `SCORE_COMPLETED` → Detect all features completed by the tile placement (Roads, Cities, Monasteries, Abbeys). Score them, award Trade Goods, apply Fairy `+3` bonus, resolve Wagon movement prompts (`WAGON_MOVE` sub-phase), and return figures to owners.
  8. `PRISONER_EXCHANGE` → *The Tower hook:* At any point during a player's turn before ending, they may pay `3 points` to ransom one of their captured meeples back. (If two players both hold each other's meeples, mandatory free 1-for-1 exchange occurs immediately upon capture.)
  9. `END_TURN` → If `extraTurnGranted === true` and `extraTurnUsedThisCycle === false` and tiles remain, set `extraTurnUsedThisCycle = true`, `extraTurnGranted = false`, and return to `DRAW_TILE` for the SAME player. Otherwise, reset `extraTurnUsedThisCycle = false`, advance `currentPlayerIndex`, and go to `DRAW_TILE`.
  10. `END_GAME_SCORING` → Score incomplete Roads, Cities, Monasteries/Abbeys, Farms, Barns, and Trade Goods majorities. Declare winner(s).

---

## 2. Board Geometry & 12-Port Feature Graph

### 2.1 Why a 12-Port Edge Model Is Mandatory
* **REQ-GRAPH-001:** Roads and Cities bisect Fields. Therefore, every tile edge (`N, E, S, W`) **MUST** be subdivided into **3 connection ports** in clockwise order (`12` perimeter ports total):
  * North: `N0` (NW corner), `N1` (N center), `N2` (NE corner)
  * East: `E0` (NE corner), `E1` (E center), `E2` (SE corner)
  * South: `S0` (SE corner), `S1` (S center), `S2` (SW corner)
  * West: `W0` (SW corner), `W1` (W center), `W2` (NW corner)
* **REQ-GRAPH-002:** Port assignment rules per edge type:
  * `CITY` edge: all 3 ports (`X0, X1, X2`) belong to the City feature.
  * `FIELD` edge: all 3 ports (`X0, X1, X2`) belong to the Field feature.
  * `ROAD` edge: center port (`X1`) belongs to the Road feature; `X0` and `X2` belong to the Field(s) on the left and right of the road.
  * `RIVER` edge: center port (`X1`) belongs to the River feature; `X0` and `X2` belong to the Field(s) on either bank of the river. (Rivers split fields identically to roads.)
* **REQ-GRAPH-003:** When tile `A` sits adjacent to tile `B` across touching edges, opposite ports link in reverse order:
  * `A.N0 ↔ B.S2`, `A.N1 ↔ B.S1`, `A.N2 ↔ B.S0`
  * `A.E0 ↔ B.W2`, `A.E1 ↔ B.W1`, `A.E2 ↔ B.W0`
* **REQ-GRAPH-004:** Feature connectivity (for occupancy checks, completion checks, and scoring) **MUST** be solved by running BFS/DFS or Union-Find over connected `(tileCoord, featureId)` nodes across linked ports.

### 2.2 Tile Placement Legality
* **REQ-PLACE-001:** A placement `(x, y, rot)` is legal if and only if:
  1. `(x, y)` is currently empty.
  2. At least 1 orthogonal neighbor `(x±1, y)` or `(x, y±1)` is occupied.
  3. For every occupied orthogonal neighbor, the touching edge types match identically (`CITY=CITY`, `ROAD=ROAD`, `FIELD=FIELD`, `RIVER=RIVER`). Exception: an `ABBEY` edge matches ANY edge type.
  4. If placing a `RIVER` tile, additional River rules (§4.1) apply.

---

## 3. Core Carcassonne Rules (Base Game)

### 3.1 Player Supply & Occupancy
* **REQ-CORE-001:** Each player starts with **7 standard Meeples** (plus 1 kept on the scoreboard conceptually; in code, supply = `7`).
* **REQ-CORE-002:** A player may place a meeple on a feature of the just-placed tile **ONLY IF** the entire connected feature graph currently contains **zero** scoring figures (standard Meeples, Big Meeples, Mayors, Wagons, Barns). *(Builders and Pigs are placed on features you ALREADY occupy.)*
* **REQ-CORE-003:** Majority Control: When a feature scores, sum each player's **figure strength** in that feature (Standard Meeple = `1`, Wagon = `1`, Big Meeple = `2`, Mayor = number of Shields in that city; Builder/Pig = `0`). Every player tied for the highest strength receives the full score.

### 3.2 Feature Completion & Scoring Table
| Feature | Completion Condition | In-Game Score | End-Game (Incomplete) Score |
| :--- | :--- | :--- | :--- |
| **Road** | Both ends terminate at a city, monastery, junction, or dead-end (or form a closed loop). | `1 pt` per unique tile in road (`2 pts/tile` with Inn). | `1 pt` per unique tile (`0 pts` with Inn). |
| **City** | Every city edge port connects to an adjacent city edge port (fully enclosed). | `2 pts` per unique tile + `2 pts` per Shield (`3 pts` each with Cathedral). *(2-tile city scores 4 pts per modern rules.)* | `1 pt` per unique tile + `1 pt` per Shield (`0 pts` with Cathedral). |
| **Monastery** | Surrounded by all `8` neighboring tiles (orthogonal + diagonal). | `9 pts` (1 for self + 8 neighbors). | `1 pt` + `1 pt` per existing neighbor (max 8). |
| **Field (Farm)** | Never completes mid-game (except Barn trigger). | N/A (unless Barn placed). | `3 pts` per unique **completed** city touching the connected field (`+1 pt/city` if owner has a Pig on this field). |

---

## 4. Expansion Specifications

### 4.1 The River (`12 tiles`)
* **REQ-EXP-RIV-01:** When enabled, the River replaces the standard Base starting tile (`D` start tile is shuffled into `mainDeck` as a normal tile).
* **REQ-EXP-RIV-02:** Setup places the **Spring** (`R01`) at `(0,0)` automatically. Shuffle the `10` middle river tiles into `riverDeck`, and append the **Lake** (`R02`) strictly as the last tile of `riverDeck`.
* **REQ-EXP-RIV-03:** River Placement Constraints:
  1. Every river tile **MUST** connect its river edge directly to the open river end of the previously placed river tile.
  2. **No Immediate U-Turns:** A curved river tile **MUST NOT** turn in the same direction immediately after another curved river tile (preventing the river from looping back onto itself).
  3. Players **MAY** place meeples on roads, cities, monasteries, or fields on river tiles (never on the river itself).
* **REQ-EXP-RIV-04:** Once the Lake is placed, gameplay seamlessly transitions to `mainDeck`.

### 4.2 Inns & Cathedrals (`18 tiles`)
* **REQ-EXP-IC-01:** Each player receives **1 Big Meeple** (`strength = 2`). It follows all standard meeple placement and return rules.
* **REQ-EXP-IC-02:** **Inn on Road:** If a connected road contains `>= 1` Inn icon, it scores `2 pts/tile` when completed, and `0 pts` if incomplete at end of game. (Multiple Inns on the same road do NOT stack.)
* **REQ-EXP-IC-03:** **Cathedral in City:** If a connected city contains `>= 1` Cathedral icon, it scores `3 pts/tile + 3 pts/shield` when completed, and `0 pts` if incomplete at end of game. (Multiple Cathedrals in the same city do NOT stack.)

### 4.3 Traders & Builders (`24 tiles`)
* **REQ-EXP-TB-01:** **Trade Goods (`9 Wine`, `6 Grain`, `5 Cloth`):** Whenever a City is **completed**, the player who placed the completing tile receives **1 token for every Trade Good icon** inside that city — even if they do not own or score the city.
* **REQ-EXP-TB-02:** At End-Game Scoring, for each of the 3 goods independently, the player(s) with the most tokens (`>= 1`) receive **`+10 points`** (ties each receive full 10 points).
* **REQ-EXP-TB-03:** **Builder (1 per player):**
  * Placement: May be placed on a **Road or City** on the just-placed tile ONLY if the active player already has at least 1 meeple/knight/robber/mayor/wagon on that connected Road or City (and no Builder of theirs is already there).
  * Effect: On subsequent turns, whenever the player places a tile that extends a Road or City containing their Builder, they take **1 extra turn** immediately after scoring (max 1 extra turn per turn cycle; cannot chain infinitely).
  * Return: Returns to supply when the feature completes, OR immediately if the owner loses all scoring figures on that feature (e.g., via Dragon, Princess, or Tower).
* **REQ-EXP-TB-04:** **Pig (1 per player):**
  * Placement: May be placed on a **Field** on the just-placed tile ONLY if the active player already has at least 1 farmer on that connected Field.
  * Effect: At End-Game Scoring (or Barn scoring), if the player has majority control of that Field, each completed city touching that Field scores **`4 pts`** instead of `3 pts` (`+1 pt` bonus). If the player loses all farmers on that field, the Pig returns immediately.

### 4.4 The Princess & the Dragon (`30 tiles`)
* **REQ-EXP-PD-01:** **Volcano (`6 tiles`):** When drawn and placed, spawn the **Dragon** onto this tile (or move it here if already on the board). The active player **MUST NOT** place any figure on a Volcano tile (bypass `PLACE_FIGURE`).
* **REQ-EXP-PD-02:** **Dragon (`12 tiles`):** If the Dragon is not yet on the board, ignore the Dragon icon. If the Dragon IS on the board, after tile/figure placement, initiate `DRAGON_MOVEMENT`:
  * Starting with the active player and alternating clockwise (`1 step per player`), players move the Dragon **6 orthogonal steps** total.
  * The Dragon **MUST NOT** revisit any tile it already stepped on during this 6-step movement, and **MUST NOT** enter a tile containing the **Fairy**.
  * If the Dragon has no legal move remaining, movement ends early.
  * Any meeple, Big Meeple, Builder, Pig, Mayor, or Wagon on a tile the Dragon enters is **eaten** (returned to its owner's supply). Towers and Barns are immune.
* **REQ-EXP-PD-03:** **Magic Portal (`6 tiles`):** Allows placing a standard Meeple (or Big Meeple/Mayor/Wagon if legal for that feature type) onto **any unoccupied, incomplete feature on any tile** currently on the board.
* **REQ-EXP-PD-04:** **Princess (`6 tiles`):** When placed, if the Princess's city segment is connected to a city containing `>= 1` knight (any player's), the active player **MAY** remove 1 knight (standard, Big, Mayor, or Wagon) from that city and return it to its owner **instead of** placing a figure. (If they do, they cannot also place a figure this turn.)
* **REQ-EXP-PD-05:** **Fairy:** Starts off-board. Whenever a player chooses NOT to place a figure during `PLACE_FIGURE`, they **MAY** place/move the Fairy next to any one of their own figures on the board.
  * Protection: Dragon cannot enter the Fairy's tile.
  * `+1 pt` at the start of the owner's turn if the Fairy is still next to their figure.
  * `+3 pts` when a feature containing the Fairy's guarded figure scores (in-game or end-game).

### 4.5 The Tower (`18 tiles`)
* **REQ-EXP-TW-01:** Starting Tower Floor supply per player depends on player count: `2p: 10`, `3p: 9`, `4p: 7`, `5p: 6`, `6p: 5`.
* **REQ-EXP-TW-02:** During `PLACE_FIGURE_OR_ACTION`, instead of placing a figure on the just-placed tile, a player **MAY**:
  * **Build Tower:** Place `1` Tower Floor onto any uncapped Tower Foundation (height `0 → 1`) or existing uncapped Tower (height `h → h+1`) anywhere on the board.
  * **Capture:** Immediately after placing a Tower Floor raising a tower to height `h`, the player **MAY** capture `1` figure (standard Meeple, Big Meeple, Mayor, Wagon, Builder, or Pig; NOT Barns or Tower-capping meeples) located on the same tile OR orthogonally (N, E, S, W) within `1..h` tiles away. Captured figures become **Prisoners** held by the capturing player.
  * **Cap Tower:** Place a meeple on top of any uncapped Tower (height `>= 1`) to close it permanently. No more floors may be added to a capped tower, and the meeple stays there until end of game.
* **REQ-EXP-TW-03:** **Prisoners:**
  * If Player A captures a figure of Player B while Player B already holds a prisoner of Player A, **1 prisoner from each side is immediately exchanged for free** (returned to owners).
  * On their turn, a player may pay `3 points` to the captor to ransom back 1 of their prisoners. (Score may go down, clamped at `0` minimum, or allowed negative per standard Carcassonne — specify clamping at `0` only if player has `< 3` points, so ransom requires `score >= 3`.)

### 4.6 Abbey & Mayor (`12 draw tiles + 1 Abbey per player`)
* **REQ-EXP-AM-01:** **Abbey Tile (1 per player, held in reserve):**
  * Instead of drawing a tile at the start of their turn, a player may place their Abbey tile into an empty space `(x, y)` that is orthogonally surrounded on **all 4 sides** (`N, E, S, W`).
  * Its edges match all adjacent edges and close/terminate any touching Roads or Cities (scoring them if completed).
  * A player may place a meeple (or Big Meeple/Wagon) on the Abbey; it scores identically to a Monastery (`9 pts` immediately since 4 orthogonal neighbors exist — wait: it completes only when all **8** surrounding tiles including diagonals are present!).
* **REQ-EXP-AM-02:** **Mayor (1 per player):** Placed ONLY in **Cities**. Its majority strength equals the **number of Shields/Pennants** in that connected city (can be `0`, meaning a Mayor alone in a 0-shield city scores `0` / does not control it unless a shield is later added!).
* **REQ-EXP-AM-03:** **Barn (1 per player):**
  * Placement: Placed on the **corner intersection of 4 placed tiles** whose 4 touching corner quadrants are all `FIELD`, provided that connected Field has no existing Barn. (At least one of the 4 tiles must be the tile just placed.)
  * Immediate Effect: All Farmers currently in that connected Field are **immediately scored** (`3 pts` per completed city, `+1` if Pig present) and returned to their owners.
  * Ongoing Effect: No new Farmers may be placed in a Field containing a Barn. If a separate farmed Field later merges into a Barn's Field, those farmers immediately score (`1 pt` per completed city, `+1` with Pig) and return.
  * End-Game Effect: The Barn's owner scores **`4 pts` per completed city** touching that Field (Pigs do not boost Barns).
* **REQ-EXP-AM-04:** **Wagon (1 per player):**
  * Placement: May be placed on a **Road, City, or Monastery/Abbey** (strength = `1`, never on Fields).
  * Movement on Completion: When the Wagon's feature completes and scores, instead of returning to supply, the owner **MAY** move the Wagon to an **unoccupied, incomplete** Road, City, or Monastery directly connected to the scored feature (touching on the same tile or an adjacent edge).

### 4.7 20th Anniversary Expansion (`15 tiles`)
* **REQ-EXP-AN-01:** Each tile features a **Festive Blue Arrow** pointing to one specific feature on the tile and carries one of 3 bonus action types (`5` tiles each).
* **REQ-EXP-AN-02:** Trigger Condition: When the active player places a tile from this expansion AND places a figure onto the specific feature marked by the arrow, they **MAY** execute the tile's Arrow Bonus Action after resolving standard placement:
  1. `ARROW_EXTRA_TURN` (`5 tiles`): Grants an **Extra Turn** after scoring (sets `extraTurnGranted = true`, obeying the max-1-extra-turn-per-cycle cap).
  2. `ARROW_GLOBAL_PLACE` (`5 tiles`): Place a **second meeple** from your supply onto any unoccupied, incomplete feature on **any tile** currently on the board (cannot complete a feature on placement? Standard Carcassonne: if placed on an incomplete feature, it stays; cannot be placed on already completed features).
  3. `ARROW_REINFORCE` (`5 tiles`): Place a **second meeple** from your supply onto an **already occupied**, incomplete Road, City, or Field on the board (either reinforcing your own feature or contesting an opponent's feature; cannot be used on Monasteries/Abbeys).

---

## 5. Multi-Expansion Conflict Resolution Matrix

* **REQ-CONFLICT-001:** **Extra Turn Cap:** Combining Builder (`T&B`) and `ARROW_EXTRA_TURN` (`20th Anniv.`) **MUST NOT** grant more than `1` extra turn per turn cycle (`extraTurnUsedThisCycle` guard).
* **REQ-CONFLICT-002:** **Dragon Immunity:** Barns and Meeples capping Towers are **immune** to the Dragon. Abbeys are **NOT** immune unless protected by the Fairy.
* **REQ-CONFLICT-003:** **Tower Captures:** A Tower **CAN** capture Big Meeples, Mayors, Wagons, Builders, and Pigs, but **CANNOT** capture Barns or Tower-capping meeples. Capturing a player's last scoring figure on a Road/City/Field causes their orphaned Builder/Pig on that feature to return immediately.
* **REQ-CONFLICT-004:** **Princess vs. Figures:** The Princess **CAN** evict a standard Meeple, Big Meeple, Mayor, or Wagon from a city (if it removes the owner's last knight, their Builder returns too).
* **REQ-CONFLICT-005:** **River + Abbey:** An Abbey tile **CANNOT** be placed during the River phase (`riverDeck.length > 0`).
* **REQ-CONFLICT-006:** **Abbey + Barn:** An Abbey tile is NOT a field corner and cannot participate in a 4-field-corner Barn placement.
