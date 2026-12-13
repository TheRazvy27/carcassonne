# Software Design Document (SDD) 04: High-Resolution Colored ASCII Shader & Canvas Renderer

**Project:** Carcassonne ASCII — Offline Browser Edition (macOS-Optimized)
**Version:** 1.1 (Visual Upgrade)
**Supersedes:** Document 01 §4 (`9×5` ASCII grid & DOM rendering assumptions) and Document 03 §4 (`9×5` ASCII templates). All game logic, 12-port graph rules, and 201 tile manifests in Documents 01–03 remain in full effect.

---

## 1. Visual Aesthetic & Design Direction

* **REQ-VIS-001:** The visual aesthetic **MUST** emulate dense, high-resolution, multi-shaded RGB ASCII art on a pitch-black background (`#04060a`), where luminance, shadows, foliage, medieval stonework, pitched rooftops, and water reflections are expressed through **both character density ramps and per-character RGB color gradients**.
* **REQ-VIS-002:** Every terrain feature **MUST** use rich color variation and directional lighting (simulated top-left light source) rather than flat single-color fills—producing glowing, jewel-toned medieval map tiles against a dark void.
* **REQ-VIS-003:** The renderer **MUST** support a toggleable **"CRT Glow / Phosphor Bloom"** mode (subtle canvas glow/contrast boost and optional faint scanlines) enabled by default, plus a crisp "Raw Terminal" mode.

---

## 2. Tile Matrix Resolution & HiDPI Canvas Architecture

### 2.1 Why `36 × 18` Characters per Tile
* **REQ-GRID-001:** Each board tile **MUST** render as a **`36 columns × 18 rows`** colored ASCII character matrix (`648` glyphs per tile).
  * Because standard macOS monospace fonts (`SF Mono`, `Menlo`) have an approximate `1:2` width-to-height aspect ratio, `36×18` produces a mathematically square visual tile.
  * `36` and `18` divide cleanly by `3`, aligning **1-to-1 with the 12-port topology system** (`12` columns per horizontal edge port; `6` rows per vertical edge port) so roads, rivers, and city walls stitch seamlessly across adjacent tiles with zero visual seams.
* **REQ-GRID-002:** Because a full 201-tile board contains over `130,000` individually colored characters, the board **MUST** be rendered on an **HTML5 `<canvas>`** scaled by `window.devicePixelRatio` (macOS Retina crispness). Rendering tiles as thousands of DOM `<span>` nodes is **FORBIDDEN**.
* **REQ-GRID-003:** To maintain locked `60 FPS` panning and zooming, each tile's rasterized `36×18` ASCII glyph buffer **MUST** be pre-rendered and cached into an offscreen `<canvas>` bitmap keyed by `${tileId}_${rotation}_${glowMode}` and blitted onto the main viewport via `drawImage` (with viewport frustum culling so off-screen tiles are skipped).

---

## 3. Procedural Scene-to-ASCII Shader Pipeline

Instead of hardcoding 201×4 static ASCII strings, the renderer **MUST** implement a deterministic 3-stage procedural pipeline in `js/render/ascii-shader.js`:

### Stage 1: Deterministic Offscreen Scene Painter
For a given `(tileDef, rotation)` and deterministic spatial hash (seeded by `tileId` + world coords so neighboring fields vary naturally without flickering):
1. Render the tile geometry onto an internal supersampled offscreen canvas (e.g., `144 × 144` px, where each `4×8` pixel block corresponds to 1 ASCII character cell) along with a parallel `materialBuffer[18][36]` tag (`FIELD`, `CITY_WALL`, `CITY_ROOF`, `CITY_SHADOW`, `ROAD`, `RIVER`, `MONASTERY`, `VOLCANO`, `PORTAL`, `TOWER`, `ICON`).
2. **Exact Edge Continuity:**
   * `ROAD` edges enter strictly centered on port `X1` (`cols 15–20` on N/S; `rows 7–10` on E/W) and connect internally via smooth quadratic Bézier curves (or crisp crossroads plazas at junctions).
   * `RIVER` edges enter strictly centered on port `X1` (`cols 13–22` on N/S; `rows 6–11` on E/W) with dark bank outlines and horizontal shimmer scanlines.
   * `CITY` edges span the full tile edge (`cols 0–35` or `rows 0–17`), curving smoothly inward with thick illuminated stone battlements, crenellations, and layered miniature terracotta/gold/slate rooftops inside.
3. **Landmark & Expansion Illustrations:** Draw distinct high-detail miniature silhouettes inside the offscreen buffer before ASCII sampling:
   * **Monastery / Abbey:** Pitched spire roof, arched courtyard, cross/golden dome glow.
   * **Cathedral:** Tall twin Gothic spires with glowing magenta/cyan stained-glass rose window.
   * **Inn:** Warm amber-lit tavern beside a small shimmering blue pond next to the road.
   * **Shield / Pennant:** Deep cobalt heraldic crest with bright white/gold cross highlight.
   * **Trade Goods:** Distinct miniature emblem badge (`Wine` burgundy barrel, `Grain` golden wheat sheaf, `Cloth` teal rolled bolt) + crisp crisp legend letter (`W`/`G`/`L`) at high contrast.
   * **Volcano:** Jagged charcoal caldera with glowing molten orange/crimson lava vents and rising ash sparks.
   * **Magic Portal:** Concentric swirling electric-violet/cyan vortex rings.
   * **Princess:** Bright rose-pink/gold crown crest embedded cleanly in the city wall.
   * **Tower Foundation:** Squared stone masonry plinth in the center/corner of the tile.
   * **20th Anniversary Festive Arrow:** Glowing royal-blue directional chevron pointing cleanly at the target feature.

### Stage 2: Material-Aware ASCII Quantizer
For each cell `(col: 0..35, row: 0..17)`:
1. Sample average RGB `(r, g, b)` and perceived luminance `L = 0.299r + 0.587g + 0.114b` from its `4×8` pixel block.
2. Select the character from the **Material Density Ramp** (§4) indexed by `L` (plus subtle deterministic noise so surfaces feel organic like hand-crafted ANSI/ASCII art, never flat).
3. Boost foreground saturation and keep cell backgrounds transparent (`#04060a` canvas void showing through) so the artwork has the exact luminous "neon-on-black skyline" clarity of the reference aesthetic.

### Stage 3: Tile Cache & Dynamic Overlay Layer
* Draw cached tile bitmaps onto the viewport canvas at current pan/zoom transform.
* On top of the static tile layer, render a lightweight **Dynamic ASCII Overlay Layer** (per frame or on state change) for:
  1. **Subtle Ambient ASCII Animations** (toggleable): drifting river reflection dashes (`- = ~`), pulsing volcano embers (`* ^ '`), rotating magic portal sparks (`+ x *`), and hovering Fairy sparkles (`✦ ·`).
  2. **Ghost Placement Previews:** Bright cyan dashed ASCII bounding frame + semi-transparent preview of the active rotated tile on hover.
  3. **Feature Selection Badges:** During `PLACE_FIGURE`, draw high-contrast boxed ASCII markers (`[1]`, `[2]`, ...) over each valid feature anchor.

---

## 4. Material Color Palettes & ASCII Character Ramps

| Material / Feature | ASCII Ramp (Dark → Bright) | Foreground RGB Palette (Dark → Highlight) | Visual Character |
| :--- | :--- | :--- | :--- |
| **Field (Grass & Trees)** | ` .,:;'"v*` | `#0d2b18` → `#1e5c2f` → `#3fa34d` → `#74c668` (rare wildflowers `#e9c46a`) | Dark lush meadow with subtle elevation bands & dotted pine clusters |
| **City Rooftops** | `.:-=xXZ08#` | `#5c1d14` → `#a83820` → `#d96b27` → `#f4a261` → `#ffe39f` | Dense warm amber/terracotta/gold skyline texture (matches reference vibe) |
| **City Battlements / Walls** | `:|+=H#8@` | `#4a4e69` → `#8d99ae` → `#d8e2dc` → `#ffffff` | Crisp illuminated stone perimeter clearly separating City from Field |
| **Cobble Roads** | ` .:-=+*` | `#495057` → `#adb5bd` → `#e9ecef` | Clean light-stone path with dark curb edges for instant readability |
| **River & Water Reflections** | ` ._-=~:` | `#03254c` → `#0077b6` → `#00b4d8` → `#90e0ef` → `#e0fbfc` | Deep midnight water with crisp horizontal light-reflection lines |
| **Monastery / Abbey** | `.:+xX#H^` | `#7f4f24` → `#d4a373` → `#facc15` → `#fef08a` | Warm golden sanctuary with bright center cross/arch |
| **Cathedral** | `.:=*X#M^` | `#4a044e` → `#a21caf` → `#e879f9` → `#fae8ff` | Luminous violet-magenta Gothic spires |
| **Inn** | `.:+=xX*` | `#7c2d12` → `#ea580c` → `#fb923c` → `#ffedd5` | Cozy glowing orange hearth + blue pond beside road |
| **Volcano / Dragon** | ` .'^xX#8@` | `#450a0a` → `#b91c1c` → `#ef4444` → `#f97316` → `#fde047` | Smoldering dark cone with molten crimson-yellow core |
| **Magic Portal** | ` .:*oO0@` | `#2e1065` → `#7c3aed` → `#a78bfa` → `#38bdf8` | Electric swirling violet-cyan vortex |
| **Tower Stone** | `:|=#H8[]` | `#334155` → `#64748b` → `#cbd5e1` → `#f8fafc` | Stacked architectural stone blocks with height badge |

---

## 5. High-Res Multi-Character ASCII Sprites (Figures & Tokens)

* **REQ-SPRITE-001:** Placed figures **MUST NOT** be single hard-to-see letters. Render each figure as a crisp **`5×3` or `3×3` multi-character ASCII sprite** with a solid dark-void silhouette backing (`#04060a` padded by 1 cell) so it pops cleanly over dense tile art, tinted in the owner's high-contrast Player Color:
  * **Player Colors (Neon-Readable on Black):** Red `#ff4d6d`, Blue `#38bdf8`, Green `#4ade80`, Yellow `#facc15`, Purple/Pink `#e879f9`, White/Silver `#f8fafc`.

```text
Standard Meeple (3x3)   Big Meeple (5x3)        Builder (5x3)           Pig (5x3)
  o                      (O)                    _[o]_                   ,__,
 /|\                    /[#]\                   /|B|\                  (o..o)
 / \                    / | \                    / \                    "''"

Mayor (5x3)             Wagon (5x3)             Barn (5x3)              Dragon (5x3, Red)
 \^/                    .===.                    /^\                    /\_/\
 (Y)                    | W |                   /[b]\                  <@ V @>
 /|\                    O---O                   |___|                   \~^~/

Fairy (3x3, Mint)       Tower Stack (5x4, dynamically grows height h=1..9)
 \*/                    +---+  (capped adds 'o' meeple on top)
 -✦-                    |T:3|
 /*\                    |===|
                        +---+
```

---

## 6. Viewport Controls, Zoom Levels & HUD Preview

* **REQ-VIEW-001:** Smooth zoom **MUST** range from `0.35×` (panoramic full-board view where the `36×18` colored ASCII blends into an atmospheric pixel-mosaic map) up to `2.2×` (close-up inspection of every individual glowing ASCII character).
* **REQ-VIEW-002:** The right-hand HUD sidebar **MUST** display the **Active Tile Preview** as a live, large `36×18` colored ASCII `<canvas>` (at least `240×240` px) that smoothly updates when rotated with `R` / `Shift+R`, accompanied by a clean plain-English feature & expansion-icon breakdown underneath.
* **REQ-VIEW-003:** Hovering any placed tile on the board **SHOULD** display a compact bottom-left status bar showing its coordinates `(x, y)`, tile ID & expansion badge, any expansion icons, and occupying figures/owners.

---

## 7. Visual Quality Acceptance Criteria

Before marking the project complete, the implementation **MUST** pass visual verification in a real browser:
1. Tiles stitch seamlessly across shared `ROAD`, `CITY`, `RIVER`, and `FIELD` edges at all 4 rotations (`0°`, `90°`, `180°`, `270°`).
2. Cities, roads, rivers, fields, and all expansion landmarks are immediately distinguishable at default zoom (`1.0×`) without needing tooltips.
3. Placed `3×3` / `5×3` ASCII meeples and special figures are clearly legible over busy city/monastery backgrounds.
4. Panning and zooming a 40+ tile board maintains smooth 60 FPS interaction with zero console errors.
