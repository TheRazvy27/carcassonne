# Software Design Document (SDD) 03: Complete Tile Catalog & ASCII Templates

**Project:** Carcassonne ASCII — Offline Browser Edition
**Version:** 1.0
**Total Draw-Stack Tiles:** **201 tiles** (`72` Base + `129` across 7 Expansions) + up to `6` Abbey player reserve tiles.

---

## 1. Master Tile Count Verification

| Set Code | Expansion Name | Draw-Stack Tiles | Special Player Reserve |
| :--- | :--- | :---: | :--- |
| `BASE` | Carcassonne Base Game (Types A–X) | **72** | 7 Meeples / player |
| `RIV` | The River | **12** | — |
| `IC` | Inns & Cathedrals | **18** | 1 Big Meeple / player |
| `TB` | Traders & Builders | **24** | 1 Builder, 1 Pig / player |
| `PD` | The Princess & the Dragon | **30** | Dragon & Fairy tokens (shared) |
| `TW` | The Tower | **18** | 5–10 Tower Floors / player |
| `AM` | Abbey & Mayor | **12** | 1 Abbey tile, 1 Mayor, 1 Barn, 1 Wagon / player |
| `AN` | 20th Anniversary Expansion | **15** | — |
| **TOTAL** | **All Content Enabled** | **201** | — |

---

## 2. Notation Legend for Catalog Tables

* **Edges `[N, E, S, W]`:** `C` = City, `R` = Road, `F` = Field, `W` = River (Water), `A` = Abbey (universal).
* **Connectivity Syntax:**
  * `C(N-W)` = Single connected City spanning North & West edges.
  * `C(N), C(S)` = Two **separate** Cities on North & South edges.
  * `R(E-S)` = Continuous Road curving from East to South.
  * `R(E), R(S), R(W)@J` = 3-way Road Junction (3 separate road segments meeting at a central village/crossroads).
  * `R(S)@M` = Road terminating at a central Monastery (`M`).
  * `R(N)@C, R(S)@C` = Two separate road stubs terminating at a city wall.
* **Icons / Flags:** `[Shield]`, `[Cathedral]`, `[Inn]`, `[Wine]`, `[Grain]`, `[Cloth]`, `[Volcano]`, `[Dragon]`, `[Portal]`, `[Princess]`, `[Tower]`, `[Start]`, `[Arrow:EXTRA]`, `[Arrow:GLOBAL]`, `[Arrow:REINFORCE]`.

---

## 3. Complete Tile Manifests

### 3.1 Base Game (`BASE` — 72 Tiles)

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `BASE-A` | 2 | `[F, F, R, F]` | Monastery + 1 road `R(S)@M`; 1 surrounding field | `Monastery` |
| `BASE-B` | 4 | `[F, F, F, F]` | Monastery, no roads; 1 surrounding field | `Monastery` |
| `BASE-C` | 1 | `[C, C, C, C]` | 4-edge connected city `C(N-E-S-W)` | `[Shield]` |
| `BASE-D` | 4 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | **1 tile is `[Start]`** |
| `BASE-E` | 5 | `[C, F, F, F]` | 1-edge city `C(N)`; 1 field | — |
| `BASE-F` | 2 | `[F, C, F, C]` | 2-edge connected city opposite `C(E-W)`; 2 fields (N, S) | `[Shield]` |
| `BASE-G` | 1 | `[F, C, F, C]` | 2-edge connected city opposite `C(E-W)`; 2 fields (N, S) | — |
| `BASE-H` | 3 | `[C, F, C, F]` | 2 **separate** opposite cities `C(N), C(S)`; 1 connecting field | — |
| `BASE-I` | 2 | `[C, C, F, F]` | 2 **separate** adjacent cities `C(N), C(E)`; 1 field | — |
| `BASE-J` | 3 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | — |
| `BASE-K` | 3 | `[C, F, R, R]` | 1-edge city `C(N)` + curved road `R(S-W)` | — |
| `BASE-L` | 3 | `[C, R, R, R]` | 1-edge city `C(N)` + 3-way road junction `R(E), R(S), R(W)@J` | — |
| `BASE-M` | 2 | `[C, F, F, C]` | 2-edge connected city adjacent `C(N-W)`; 1 field | `[Shield]` |
| `BASE-N` | 3 | `[C, F, F, C]` | 2-edge connected city adjacent `C(N-W)`; 1 field | — |
| `BASE-O` | 2 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Shield]` |
| `BASE-P` | 3 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | — |
| `BASE-Q` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)`; 1 small S field | `[Shield]` |
| `BASE-R` | 3 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)`; 1 small S field | — |
| `BASE-S` | 2 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C`; 2 fields (SE, SW) | `[Shield]` |
| `BASE-T` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C`; 2 fields (SE, SW) | — |
| `BASE-U` | 8 | `[R, F, R, F]` | Straight road `R(N-S)`; 2 fields (E, W) | — |
| `BASE-V` | 9 | `[F, F, R, R]` | Curved road `R(S-W)`; 2 fields (inner SW, outer NE) | — |
| `BASE-W` | 4 | `[F, R, R, R]` | 3-way road junction `R(E), R(S), R(W)@J`; 3 fields | — |
| `BASE-X` | 1 | `[R, R, R, R]` | 4-way road junction `R(N), R(E), R(S), R(W)@J`; 4 fields | — |
| **Sum** | **72** | | | |

---

### 3.2 Expansion: The River (`RIV` — 12 Tiles)

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `RIV-01` | 1 | `[F, F, W, F]` | River Spring `W(S)`; 1 field around source | `[RiverStart]` |
| `RIV-02` | 1 | `[W, F, F, F]` | River Lake `W(N)`; 1 field around lake | `[RiverEnd]` |
| `RIV-03` | 2 | `[W, F, W, F]` | Straight river `W(N-S)`; 2 fields (E, W) | — |
| `RIV-04` | 2 | `[F, F, W, W]` | Curved river `W(S-W)`; 2 fields | — |
| `RIV-05` | 1 | `[W, R, W, R]` | Straight river `W(N-S)` + straight road bridge `R(E-W)`; 4 fields | `[Bridge]` |
| `RIV-06` | 1 | `[F, W, R, W]` | Straight river `W(E-W)` + Monastery on N/S bank + road `R(S)@M` | `Monastery` |
| `RIV-07` | 1 | `[C, W, C, W]` | Straight river `W(E-W)` + 2 **separate** opposite cities `C(N), C(S)` | — |
| `RIV-08` | 1 | `[C, W, W, C]` | Curved river `W(E-S)` + 2-edge connected city `C(N-W)` | — |
| `RIV-09` | 1 | `[C, W, R, W]` | Straight river `W(E-W)` + 1-edge city `C(N)` + road `R(S)@C` over bridge | `[Bridge]` |
| `RIV-10` | 1 | `[R, R, W, W]` | Curved river `W(S-W)` + curved road `R(N-E)` | — |
| **Sum** | **12** | | | |

---

### 3.3 Expansion: Inns & Cathedrals (`IC` — 18 Tiles)

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `IC-01` | 2 | `[C, C, C, C]` | 4-edge connected city `C(N-E-S-W)` | `[Cathedral]` |
| `IC-02` | 1 | `[R, F, R, F]` | Straight road `R(N-S)` | `[Inn]` on road |
| `IC-03` | 1 | `[F, R, R, F]` | Curved road `R(E-S)` | `[Inn]` on road |
| `IC-04` | 1 | `[F, R, R, R]` | 3-way road junction `R(E), R(S), R(W)@J` | `[Inn]` on `R(S)` |
| `IC-05` | 1 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Inn]` on road |
| `IC-06` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Shield]`, `[Inn]` |
| `IC-07` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C` | `[Shield]`, `[Inn]` |
| `IC-08` | 1 | `[C, F, F, F]` | Monastery + 1-edge city `C(N)`, no roads | `Monastery` |
| `IC-09` | 1 | `[C, R, C, R]` | 2-edge connected city `C(N-S)` + 2 road stubs `R(E)@C, R(W)@C` | — |
| `IC-10` | 1 | `[C, C, F, C]` | 3 **separate** 1-edge cities `C(N), C(E), C(W)`; 1 central field | — |
| `IC-11` | 1 | `[C, C, F, C]` | 2-edge connected city `C(N-W)` + 1 **separate** city `C(E)` | — |
| `IC-12` | 1 | `[C, R, C, R]` | 2 **separate** opposite cities `C(N), C(S)` + straight road `R(E-W)` | — |
| `IC-13` | 1 | `[R, R, R, R]` | Double curved roads `R(N-W)` and `R(E-S)` (do NOT connect) | — |
| `IC-14` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` (narrow bridge city) | `[Shield]` |
| `IC-15` | 1 | `[C, C, R, R]` | 2 **separate** adjacent cities `C(N), C(E)` + curved road `R(S-W)` | — |
| `IC-16` | 1 | `[F, F, R, R]` | Monastery + curved road `R(S-W)` passing beside it | `Monastery` |
| `IC-17` | 1 | `[C, C, R, C]` | 2-edge connected city `C(N-W)` + separate city `C(E)` + road `R(S)@C` | — |
| **Sum** | **18** | | *(2 Cathedrals, 6 Inns, 10 unique geometries)* | |

---

### 3.4 Expansion: Traders & Builders (`TB` — 24 Tiles)

*Trade Good Totals: **9 Wine**, **6 Grain**, **5 Cloth**, **4 Plain** = **24 tiles**.*

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `TB-01` | 1 | `[C, C, C, C]` | 4-edge connected city `C(N-E-S-W)` | `[Wine]` |
| `TB-02` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Wine]` |
| `TB-03` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C` | `[Wine]` |
| `TB-04` | 2 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Wine]` |
| `TB-05` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Wine]` |
| `TB-06` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Wine]` |
| `TB-07` | 1 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Wine]` |
| `TB-08` | 1 | `[C, C, F, C]` | Connected `C(N-W)` + separate `C(E)` | `[Wine]` in `C(N-W)` |
| `TB-09` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Grain]` |
| `TB-10` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C` | `[Grain]` |
| `TB-11` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Grain]` |
| `TB-12` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Grain]` |
| `TB-13` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Grain]` |
| `TB-14` | 1 | `[C, R, R, R]` | 1-edge city `C(N)` + 3-way road `R(E), R(S), R(W)@J` | `[Grain]` |
| `TB-15` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Cloth]` |
| `TB-16` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Cloth]` |
| `TB-17` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Cloth]` |
| `TB-18` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Cloth]` |
| `TB-19` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | `[Cloth]` |
| `TB-20` | 1 | `[R, R, R, R]` | Road Overpass: `R(N-S)` crosses over `R(E-W)` (2 separate roads) | `[Bridge]` |
| `TB-21` | 1 | `[F, R, R, F]` | Monastery + curved road `R(E-S)` passing beside it | `Monastery` |
| `TB-22` | 1 | `[C, F, R, F]` | 1-edge city `C(N)` + Monastery + road `R(S)@M` | `Monastery` |
| `TB-23` | 1 | `[F, R, R, R]` | Monastery + 3-way road junction `R(E), R(S), R(W)@M` | `Monastery` |
| **Sum** | **24** | | *(9 Wine, 6 Grain, 5 Cloth, 4 Plain)* | |

---

### 3.5 Expansion: The Princess & the Dragon (`PD` — 30 Tiles)

*Symbol Totals: **6 Volcano**, **12 Dragon**, **6 Magic Portal**, **6 Princess** = **30 tiles**.*

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `PD-01` | 1 | `[F, F, F, F]` | Open field with central Volcano | `[Volcano]` |
| `PD-02` | 1 | `[C, F, F, F]` | 1-edge city `C(N)` + field Volcano | `[Volcano]` |
| `PD-03` | 1 | `[F, R, F, R]` | Straight road `R(E-W)` + Volcano | `[Volcano]` |
| `PD-04` | 1 | `[F, R, R, F]` | Curved road `R(E-S)` + Volcano | `[Volcano]` |
| `PD-05` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` + Volcano | `[Volcano]` |
| `PD-06` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` + Volcano | `[Volcano]` |
| `PD-07` | 1 | `[F, F, F, F]` | Monastery + open field | `[Dragon]`, `Monastery` |
| `PD-08` | 1 | `[F, F, R, F]` | Monastery + 1 road `R(S)@M` | `[Dragon]`, `Monastery` |
| `PD-09` | 2 | `[R, F, R, F]` | Straight road `R(N-S)` | `[Dragon]` |
| `PD-10` | 2 | `[F, F, R, R]` | Curved road `R(S-W)` | `[Dragon]` |
| `PD-11` | 1 | `[F, R, R, R]` | 3-way road junction `R(E), R(S), R(W)@J` | `[Dragon]` |
| `PD-12` | 1 | `[C, F, F, F]` | 1-edge city `C(N)` | `[Dragon]` |
| `PD-13` | 1 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Dragon]` |
| `PD-14` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Dragon]` |
| `PD-15` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Dragon]` |
| `PD-16` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Dragon]` |
| `PD-17` | 1 | `[F, F, F, F]` | Open field with Magic Portal | `[Portal]` |
| `PD-18` | 1 | `[R, F, R, F]` | Straight road `R(N-S)` | `[Portal]` |
| `PD-19` | 1 | `[F, F, R, R]` | Curved road `R(S-W)` | `[Portal]` |
| `PD-20` | 1 | `[C, F, F, F]` | 1-edge city `C(N)` | `[Portal]` |
| `PD-21` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | `[Portal]` |
| `PD-22` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Portal]` |
| `PD-23` | 1 | `[C, F, F, F]` | 1-edge city `C(N)` | `[Princess]` in `C(N)` |
| `PD-24` | 1 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Princess]` in `C(N)` |
| `PD-25` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Princess]` in `C(N-W)` |
| `PD-26` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Princess]` in `C(E-W)` |
| `PD-27` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Princess]` in `C(N-W)` |
| `PD-28` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Princess]`, `[Shield]` |
| **Sum** | **30** | | *(6 Volcano, 12 Dragon, 6 Portal, 6 Princess)* | |

---

### 3.6 Expansion: The Tower (`TW` — 18 Tiles)

*Every tile in this expansion contains `1` Tower Foundation (`[Tower]`).*

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `TW-01` | 2 | `[R, F, R, F]` | Straight road `R(N-S)` | `[Tower]` |
| `TW-02` | 2 | `[F, F, R, R]` | Curved road `R(S-W)` | `[Tower]` |
| `TW-03` | 1 | `[F, R, R, R]` | 3-way road junction `R(E), R(S), R(W)@J` | `[Tower]` |
| `TW-04` | 1 | `[R, R, R, R]` | 4-way road junction `R(N), R(E), R(S), R(W)@J` | `[Tower]` |
| `TW-05` | 2 | `[C, F, F, F]` | 1-edge city `C(N)` | `[Tower]` |
| `TW-06` | 2 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Tower]` |
| `TW-07` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | `[Tower]` |
| `TW-08` | 1 | `[C, F, R, R]` | 1-edge city `C(N)` + curved road `R(S-W)` | `[Tower]` |
| `TW-09` | 1 | `[C, F, C, F]` | 2 **separate** opposite cities `C(N), C(S)` | `[Tower]` |
| `TW-10` | 1 | `[C, C, F, F]` | 2 **separate** adjacent cities `C(N), C(E)` | `[Tower]` |
| `TW-11` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Tower]` |
| `TW-12` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Tower]` |
| `TW-13` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Tower]`, `[Shield]` |
| `TW-14` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Tower]` |
| **Sum** | **18** | | *(18 Tower Foundations)* | |

---

### 3.7 Expansion: Abbey & Mayor (`AM` — 12 Draw Tiles + 6 Reserve Abbey Tiles)

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `AM-01` | 1 | `[C, C, C, C]` | 4-edge connected city `C(N-E-S-W)` | `[Shield]` |
| `AM-02` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C` | `[Shield]` |
| `AM-03` | 1 | `[C, C, F, C]` | Connected `C(N-W)` + separate `C(E)` | `[Shield]` in `C(N-W)` |
| `AM-04` | 1 | `[R, C, R, C]` | Connected `C(E-W)` + 2 road stubs `R(N)@C, R(S)@C` | — |
| `AM-05` | 1 | `[C, F, R, F]` | 1-edge city `C(N)` + Monastery + road `R(S)@M` | `Monastery` |
| `AM-06` | 1 | `[F, R, R, F]` | Monastery + curved road `R(E-S)` | `Monastery` |
| `AM-07` | 1 | `[R, R, R, R]` | Double curved roads `R(N-W)` and `R(E-S)` (separate) | — |
| `AM-08` | 1 | `[C, R, R, R]` | 1-edge city `C(N)` + 3-way road `R(E), R(S), R(W)@J` | — |
| `AM-09` | 1 | `[C, R, C, R]` | 2 **separate** opposite cities `C(N), C(S)` + road `R(E-W)` | — |
| `AM-10` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | — |
| `AM-11` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | — |
| `AM-12` | 1 | `[F, F, F, F]` | Open Meadow (4-corner field hub, ideal for Barn) | — |
| **Sum** | **12** | | *(Draw stack)* | |
| `AM-ABBEY` | 1/p | `[A, A, A, A]` | Abbey Tile (held in player reserve, fits 4-sided hole) | `[Abbey]` |

---

### 3.8 Expansion: 20th Anniversary Expansion (`AN` — 15 Tiles)

*Arrow Action Totals: **5 `ARROW_EXTRA_TURN`**, **5 `ARROW_GLOBAL_PLACE`**, **5 `ARROW_REINFORCE`** = **15 tiles**.*

| ID | Qty | Edges `[N,E,S,W]` | Topology & Features | Special Flags |
| :--- | :-: | :--- | :--- | :--- |
| `AN-01` | 1 | `[R, F, R, F]` | Straight road `R(N-S)` | `[Arrow:EXTRA]` on Road |
| `AN-02` | 1 | `[F, F, R, R]` | Curved road `R(S-W)` | `[Arrow:EXTRA]` on Road |
| `AN-03` | 1 | `[C, F, F, F]` | 1-edge city `C(N)` | `[Arrow:EXTRA]` on City |
| `AN-04` | 1 | `[C, F, F, C]` | 2-edge connected city `C(N-W)` | `[Arrow:EXTRA]` on City |
| `AN-05` | 1 | `[F, F, F, F]` | Monastery + open field | `Monastery`, `[Arrow:EXTRA]` |
| `AN-06` | 1 | `[C, R, F, R]` | 1-edge city `C(N)` + straight road `R(E-W)` | `[Arrow:GLOBAL]` on Road |
| `AN-07` | 1 | `[C, R, R, F]` | 1-edge city `C(N)` + curved road `R(E-S)` | `[Arrow:GLOBAL]` on City |
| `AN-08` | 1 | `[C, R, R, C]` | 2-edge connected city `C(N-W)` + curved road `R(E-S)` | `[Arrow:GLOBAL]` on City |
| `AN-09` | 1 | `[F, R, R, R]` | 3-way road junction `R(E), R(S), R(W)@J` | `[Arrow:GLOBAL]` on `R(S)` |
| `AN-10` | 1 | `[F, F, R, F]` | Monastery + 1 road `R(S)@M` | `Monastery`, `[Arrow:GLOBAL]` |
| `AN-11` | 1 | `[F, C, F, C]` | 2-edge connected city `C(E-W)` | `[Shield]`, `[Arrow:REINFORCE]` on City |
| `AN-12` | 1 | `[C, C, F, C]` | 3-edge connected city `C(N-E-W)` | `[Arrow:REINFORCE]` on City |
| `AN-13` | 1 | `[C, C, F, F]` | 2 **separate** adjacent cities `C(N), C(E)` | `[Arrow:REINFORCE]` on `C(N)` |
| `AN-14` | 1 | `[F, F, R, R]` | Curved road `R(S-W)` | `[Arrow:REINFORCE]` on NE Field |
| `AN-15` | 1 | `[C, C, R, C]` | 3-edge connected city `C(N-E-W)` + road `R(S)@C` | `[Arrow:REINFORCE]` on Road |
| **Sum** | **15** | | *(5 Extra Turn, 5 Global Place, 5 Reinforce)* | |

---

## 4. Reference `9×5` ASCII Tile Art Templates

The coding agent **MUST** use these templates as the visual baseline for the procedural `9×5` ASCII renderer. Every tile is strictly `9` characters wide × `5` lines tall.

```text
BASE-C (4-City + Shield)   IC-01 (Cathedral)          BASE-B (Monastery)         BASE-D (Start Tile)
#########                  #########                  .........                  +#######+
####*####                  ####C####                  ..+---+..                  ..+---+..
#########                  #########                  ..| + |..                  =========
#########                  #########                  ..+---+..                  .........
#########                  #########                  .........                  .........

BASE-O (NW City+Rd+Shld)   IC-02 (Road + Inn)         TB-04 (NW City + Wine)     RIV-05 (River Bridge)
#####+...                  ....|....                  #####+...                  ....~....
####*+...                  ....|..I.                  ####W+...                  ....~....
##+..+===                  ....|....                  ##+......                  ====~====
..|..|...                  ....|....                  ..+......                  ....~....
....|....                  ....|....                  .........                  ....~....

PD-01 (Volcano)            TW-06 (City+Rd+Tower)      AM-ABBEY (Abbey Tile)      AN-05 (20th Anniv.)
.........                  +#######+                  +-------+                  .........
.../^\...                  ..+---+..                  | .---. |                  ..+---+..
../ V \..                  ====T====                  | | A | |                  ..| + |»
..-----..                  .........                  | '---' |                  ..+---+..
.........                  .........                  +-------+                  .........
```

### 4.1 Figure & Token Overlay Rules
* **REQ-ASCII-006:** When a figure is placed on a feature, the renderer **MUST** overwrite the feature's `anchor: [row, col]` cell with the figure's glyph styled in the owner's color (bold + subtle background pill).
* **REQ-ASCII-007:** If both a feature icon (e.g., `W` Wine) and a figure (`m`) occupy a tile, the figure **MUST** render at its anchor while the icon shifts to an adjacent cell inside the same feature so neither obscures the other.
* **REQ-ASCII-008:** When the **Dragon** (`§`) or **Fairy** (`✦`) occupies a tile, render it in a dedicated corner badge (`row 0, col 8` for Fairy; `row 2, col 4` or `row 4, col 8` for Dragon) with high-contrast blinking or bold styling so players can locate both tokens at a glance.
