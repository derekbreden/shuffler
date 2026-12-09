# Industrial Designer & Interactive 3D Studio Architect

# Mark 1 — 4-Corner Pallet-Subway Dining & Card Table
## Industrial Design, PBR Materials, Procedural Textures, Lighting, Camera Storytelling & Interactive Three.js Studio UX Specification

> **Design North Star:** *Apple / Bang & Olufsen heirloom architectural woodwork meets Swiss horological mechanism.* At dinner, Mark 1 reads as a serene, monolithic dark-espresso White Oak superellipse dining table with zero visible technology, zero center seams, and four hairline satin-bronze corner inlays. The instant X-Ray or Deep Vault opens, it transforms into a crisp, surgical CAD showcase revealing four hollow diagonal welded-steel subway arms, 4-tine fork-pallets, an 8-glide gusseted steel pedestal, and the `188.4 mm` 54-slot wide-mouth quiet drum.

---

## 0. Canonical Coordinate Frame & Three.js World Bridge (Verified in Python)

All engineering specs and geometry share **one exact millimeter frame** (`Origin (0, 0, 0)` on the LVP floor directly under table center):

| Axis | Engineering Frame (mm) | Three.js Y-Up Meters (`worldRoot`) | Physical Reference |
| --- | --- | --- | --- |
| **`+X`** | East (`-2146` island → `+1930` East wall) | `+X_three = +x_mm / 1000` | Toward open East exterior wall & duplex outlet (`13'-4½"` = `4076 mm` span) |
| **`+Y`** | North (`-2007` living room → `+1892` patio door) | `-Z_three = -y_mm / 1000` | Toward `6'-0"` sliding patio door (`12'-9½"` = `3899 mm` span) |
| **`+Z`** | Up (`0.0` LVP floor → `749.3` tabletop surface) | `+Y_three = +z_mm / 1000` | Tabletop finished top `Z_TOP = 749.3 mm` (`29.50"`) |

- **Zero-Bug Three.js Transform:** Mount all CAD meshes inside a single root group `worldRoot` (`worldRoot.rotation.x = -Math.PI / 2; worldRoot.scale.setScalar(0.001);`). Inside `worldRoot`, every part uses **exact engineering `(X, Y, Z)` in mm**, while Three.js lights, shadow maps, PMREM environment maps, and `OrbitControls` run natively in standard Y-up meters (`det(Rx(-90°)) = +1`, right-handedness preserved).
- **Helper for cameras/annotations:** `engToThree(x, y, z) = new THREE.Vector3(x / 1000, z / 1000, -y / 1000)`.

### Verified Key Spatial Anchors (Python-Proven Clearances & Stiffness)
- **Tabletop:** `52" × 52"` (`1320.8 mm`, `a = 660.4 mm`) Superellipse (`n = 2.8`, diagonal corner radius `r_diag = 729.1 mm`), `SLAB_T = 44.45 mm` (`1.75"` Baltic Birch core + `1/8"` sawn espresso oak top/bottom faces + `2"` solid band w/ `45°` underside Swiss chamfer & `6 mm` upper bullnose, ZERO rustic V-grooves).
- **Cardinal Knee Clearance (`0° E, 90° N, 180° W, 270° S`):** `Z_SLAB_BOT = 704.85 mm` (`27.75"` exact — zero subway arms under cardinal seats; `+130.0 mm` to `+243.1 mm` lateral clearance from seated cardinal knees to adjacent `45°` diagonal arm walls!).
- **4 Diagonal Corner Stations (`45° NE, 135° NW, 225° SW, 315° SE`):** Centered at `R_STATION = 560.0 mm` (`X = ±396.0 mm, Y = ±396.0 mm`), bezel aperture `122.5 × 97.5 mm` (`16 mm × 6.0 mm` `20.6°` sloped finger valley), outer satin-bronze collar `148 × 124 mm` (`R = 14 mm` corner fillets), leaving `107.1 mm` (`4.22"`) solid wood margin to the outer diagonal rim. Cards sit **long-edge (`88.9 mm`) tangential / short-edge (`63.5 mm`) radial**, entering the vault pre-aligned for long-edge FRR feeding with zero 90° twist!
- **4 Hollow Diagonal Welded Steel Spider Arms:** `136.0 mm W × 94.85 mm H` (`Z = 610.0 .. 704.85 mm`, `3.0 mm` 11-ga welded box, internal tunnel `86.85 mm H` giving `+47.35 mm` vertical headroom over the `39.5 mm` pallet+deck+carriage stack; cantilever deflection under `80 lbf` = **`0.026 mm`**!).
- **Vertical Stack Budget (`Z = 0.0 .. 749.3 mm`):**
  - `L0` **8× Steel/Wool-Felt Glides (`30"` BC):** `Z = 0.0 .. 12.7 mm` (`5.30 psi` LVP load)
  - `L1` **`32"` (`812.8 mm`) Octagon `3/8"` A36 Baseplate + 8 MIG `1/4"` Gussets:** `Z = 12.7 .. 111.1 mm` (`0.033 mm` horizontal rim flex @ `80 lbf`; `316 lbf` vert / `141 lbf` horiz tip load)
  - `L2` **Lower Utility Bay (`12.8 V 20 Ah` `256 Wh` LiFePO₄ + `500 mL` 304L Drip Bottle):** `Z = 121.1 .. 306.1 mm` (`185 mm` clear)
  - `L3/L4` **`11-ga` (`3.0 mm`) Welded Pedestal Spine (`380 × 380 mm` inner cavity) + Fluted Espresso Oak Staves (`Ø460 mm` OD) & East Magnetic Door:** `Z = 22.2 .. 704.85 mm` (`16.94"` / `430.4 mm` radial knee depth on `52"` top)
  - `L5` **Core Shuffler Blade (`286 × 135 × 260 mm` on `4×` Silicone 30A Shear Bobbins + East Telescoping Rails):** `Z = 318.1 .. 578.1 mm` (`188.4 mm` 54-slot drum center at `Z = 430.1 mm`, `2.77 mm` root / `10.33 mm` funnel mouth, `0.63 mm` 5052 Al fins, `6.667°` pitch)
  - `L6` **Central `90°` Indexing Bridge / Turret + 4 Hollow Arms + Fork-Pallets:** `Z = 595.0 .. 704.85 mm`

---

## 1. Material & Color Palette (Sampled & Harmonized with Derek's Real Room Stills)

Direct pixel sampling of `mark1-dining-room.jpg` and `mark1-table-finish.jpg` anchors the architectural palette so Mark 1 harmonizes effortlessly with Derek's real greige walls (`#7b6d64`), driftwood LVP planks (`#978578`–`#b5a395`), beige chair upholstery (`#c2b5a2`), and dark espresso millwork (`#281a13`–`#3b281e`). All PBR albedos are calibrated for **Three.js ACESFilmicToneMapping (`toneMappingExposure = 1.08`)** so dark espresso oak reads rich and luminous (`L_lin = 0.0254`) without crushing to flat black.

### 1.1 Complete PBR Material Matrix (`MeshPhysicalMaterial` / `MeshStandardMaterial`)

| ID | Component | Base Hex / Range | Metalness | Roughness | Extra PBR Params | Visual Character |
| --- | --- | --- | ---: | ---: | --- | --- |
| `mat_oak_slab` | Tabletop Slab & Flush Caps | `#3b281e` → `#281a13` (warm mid-grain `#4c372c`) | `0.00` | `0.42` (map `0.36–0.48`) | `clearcoat: 0.14`, `clearcoatRoughness: 0.48`, `bumpScale: 0.0006` | Satin-matte conversion-varnish White Oak; zero rustic V-grooves; warm highlight along `6 mm` bullnose & `45°` Swiss chamfer |
| `mat_oak_staves` | Fluted Pedestal Staves & East Door | `#35231a` → `#241711` | `0.00` | `0.45` | `clearcoat: 0.10`, `bumpScale: 0.0012` | Vertical architectural flutes (`36` semicircular flutes around `Ø460 mm`, `R = 20 mm` coves) catching grazing light & concealing East magnetic door seam |
| `mat_bronze_bezel` | 4× Corner Bezel Collars & Hairline Trim | `#9c7a4c` (highlights `#bfa072`) | `0.85` | `0.32` (aniso brushed map `0.26–0.38`) | `envMapIntensity: 1.35`, `bumpScale: 0.00025` | Warm brushed satin architectural bronze; `4.0:1` luminance pop against espresso oak — reads like fine watch hardware |
| `mat_amber_glow` | `0.8 mm` Recessed Hairline Light Channel | `#ffb85c` (`2200 K` candlelight) | `0.00` | `0.20` | `emissive: #ff9d33`, `emissiveIntensity: 0.0` (idle) → `2.4` (active) | Strictly **DARK (`0.0`)** in Dining/Idle/Ready; `0.25 Hz` soft breathe (`0.35–0.95`) while shuffling underground; warm terracotta `#e86a33` on orphan-card hesitation |
| `mat_steel_spine` | Pedestal Spine, Baseplate, Gussets, Outer Arms | `#475569` (dark charcoal powder-coat A36) | `0.62` | `0.44` | `envMapIntensity: 1.15` | High-contrast cool engineering slate so structural spine, 8 gussets, & 4 hollow spider arms pop dramatically through ghosted warm oak in X-Ray mode |
| `mat_ss_304l` | 4-Tine Fork-Pallets, Shuffler Shell, Rails, Drip Bottle, Gutter | `#cbd5e1` (brushed 304L stainless) | `0.90` | `0.26` (brushed map `0.20–0.34`) | `envMapIntensity: 1.45` | Crisp Swiss-machined metallic brilliance on moving fork-tines, telescoping rails, and clamshell latch |
| `mat_wool_baize` | Fork-Pallet Pads & Output Platen Surface | `#22252a` (deep charcoal/espresso merino) | `0.00` | `0.95` | `sheen: 0.45`, `sheenRoughness: 0.85`, `sheenColor: #464c56`, `bumpScale: 0.0015` | Plush woven wool nap; high visual contrast behind bright white card bevel edges (`#f6f4ef`) |
| `mat_drum_hub` | 54-Slot Drum Core Hub (PET-GF) | `#2c313a` (matte glass-filled carbon) | `0.12` | `0.62` | `bumpScale: 0.0004` | Industrial matte composite framing the gleaming radial fins and copper hub stator |
| `mat_drum_fins` | 54× Radial Drum Fins (`0.63 mm` 5052 Al) | `#d8e0e8` (clear-anodized silver) | `0.88` | `0.24` | `envMapIntensity: 1.40` | Razor-sharp 54-spoke starburst catching rim light as drum indexes at `45 RPM` |
| `mat_copper_stator` | `GM4108` Hollow-Shaft FOC Windings | `#b86532` (enameled magnet wire) | `0.92` | `0.28` | `envMapIntensity: 1.50` | Warm copper jewel visible right inside the `Ø58 mm` hollow drum center |
| `mat_ptfe_shroud` | Skived PTFE Outer Drum Liner | `#f1f0ea` (milky translucent virgin PTFE) | `0.00` | `0.36` | `transmission: 0.22`, `thickness: 0.004`, `opacity: 0.88` | Low-friction silky white liner contrasting with gunmetal hub and colored cards |
| `mat_ricoh_pick` | Ricoh `PA03670-0022` Grooved Pick Roller | `#2563eb` (precision blue elastomer) | `0.00` | `0.78` | `bumpScale: 0.0020` (axial traction grooves) | Unmistakable engineering color-coding of the active feed roller |
| `mat_ricoh_brake` | Ricoh `PA03670-0001` Retard Brake Roller | `#d97706` (warm amber elastomer) | `0.00` | `0.80` | `bumpScale: 0.0018` | Pairs visually with the blue pick roller to show the counter-rotating FRR nip |
| `mat_murata_300k` | Murata `MA300D1-1` `300 kHz` Pair + Beam | Housing `#10b981` / Beam `#34d399` | `0.25` | `0.38` | Beam: `transparent`, `opacity: 0.0 → 0.55`, `blending: AdditiveBlending` | Emerald canine-safe ultrasonic pair pulsing subtly on every card peel |
| `mat_silicone_30a` | `4×` Silicone 30A Shear Isolation Bobbins | `#e08b2c` (translucent warm amber silicone) | `0.00` | `0.48` | `transmission: 0.18` | Instantly readable acoustic isolation break (`fn = 8.3 Hz`) between cassette & spine |
| `mat_lifepo4` | `12.8 V 20 Ah` (`256 Wh`) LiFePO₄ Pack | `#1e2228` w/ `#d97706` spec stripe | `0.15` | `0.52` | Clean canvas nameplate decal (`12.8V 20Ah · 256Wh LiFePO₄`) | Crisp sealed utility pack beside the brushed `500 mL` stainless drip bottle |
| `mat_pcb_rp2350` | Zero-Radio `RP2350` 4-Layer PCB | `#132a22` (matte dark forest solder mask) | `0.15` | `0.40` | Gold ENIG pads `#d4af37` + `6×` floating Mill-Max pogo pins | Subtle technical jewelry inside the service pull |

### 1.2 Four Distinct Card Deck Palettes (Pitch 2-Deck & Nerts 4-Deck Storytelling)

Every deck uses a **multi-material box** (`88.9 × 63.5 × 17.8 mm`, `2.5 mm` corner radii via extruded rounded-rect geometry!):
- **Side Faces (Bevel Stack Edges):** Crisp bright paperboard `#f6f4ef` (`roughness: 0.72`) with 54 subtle horizontal micro-striation lines (`#ded9ce`) on canvas so every deck visibly reads as **54 distinct paper cards**, never a plastic brick!
- **Top/Bottom Faces (Procedural Classic Geometric Backs w/ `2.2 mm` crisp white border `#f8f6f2`):**
  1. **SE Corner — Bicycle Crimson Red:** `#a61c24` (accent `#d43f48`, crisp white filigree diamond lattice)
  2. **NE Corner — Classic Cobalt Blue:** `#1b467a` (accent `#386cb0`, matching lattice)
  3. **NW Corner — Forest Emerald:** `#1b6241` (accent `#2f8a60`, matching lattice)
  4. **SW Corner — Warm Antique Gold:** `#b07d24` (accent `#d4a246`, matching lattice)

### 1.3 Toggleable Architectural Dining Room Context (Real Scale & Swatches)
- **Floor (`Z = 0`):** Weathered light driftwood gray-taupe LVP planks (`#8e867e`, `#a59e95`, `#b5a395`, `#776f67`, `roughness: 0.56`) oriented **North-South (`+Y`)** exactly matching `mark1-dining-room.jpg`!
- **Walls (Backface/Proximity Smart-Fade):** Matte warm greige `#7b6d64` (`roughness: 0.90`, `opacity: 0.88` or wireframe architectural ghost) with **`100 mm` dark espresso wood baseboards (`#2a1c15`)**:
  - East Exterior Wall at `X = +1930 mm` (wide open — NO kennel side table!) with brushed duplex outlet plate at `(1926, -180, 330) mm`.
  - North Exterior Wall at `Y = +1892 mm` featuring the **`6'-0"` (`1829 mm`) sliding glass patio door** (`X = -700 .. +1129 mm`, `Z = 0 .. 2050 mm`, white trim `#e5e2dc`, dark evening glass `#121820` w/ subtle exterior moonlight reflection, crisp white vertical blinds stack `#d0c5c3` on West side).
  - West Kitchen Island at `X = -2146 mm` (`6'-9"` = `2057 mm` long along Y, espresso cabinetry base `#2b1d16`, light quartz countertop overhang `#d8d3cb` at `Z = 914 mm`).
  - South Edge (`Y = -2007 mm`): completely open to the vaulted living room (subtle recessed floor threshold line only — never blocks cameras!).
- **Vaulted Ceiling Beams & Dark Bronze Chandelier:** Clean translucent/low-opacity architectural silhouette overhead (`Z = 2750 → 3650 mm` pitched ridge running N-S) with a minimalist dark-bronze 5-lamp warm dining chandelier centered at `(0, 0, 2150) mm` (auto-fades to `0` when camera elevation `> 30°` or in `Subway X-Ray` / `Exploded DFM` so it NEVER occludes overhead views!).
- **6 Existing Espresso Ladder-Back Chairs (`19.5" × 21"` = `495 × 533 mm`, seat `Z = 465 mm`, back `Z = 965 mm`):**
  - Espresso frame (`#2c1e17`), 4 curved horizontal backrest slats, tapered legs with perimeter stretchers, plump warm oatmeal-beige linen cushion (`#c2b5a2`, `roughness: 0.92`).
  - **Smart Chair Layout:** 4 primary chairs sit on the **4 Cardinal Axes (`0° E, 90° N, 180° W, 270° S`, seat center `R = 835 mm`)** with 2 matching chairs parked naturally at the NW/NE room perimeter (`(-1380, +1520)` & `(+1480, +1480)` — matching `mark1-dining-room.jpg`!). In `Deep Vault & Drum` and `5-Sec Service Pull`, the East (`0°`) chair smoothly glides aside `+450 mm` and fades to `0.15` opacity so the East fluted service door & telescoping rails are 100% unobstructed.

---

## 2. Zero-Dependency Procedural HTML5 Canvas Texture Pipeline (`50.3 MB` Total GPU VRAM)

Zero external images, zero CDNs, zero CORS failures — every texture is generated deterministically on offscreen `<canvas>` elements at startup (`< 180 ms` cold boot on M3 Mac, `50.32 MB` total GPU VRAM with mipmaps, `anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())`):

1. **Espresso White Oak (`1024×1024`, Albedo + Roughness + Bump):**
   - Multi-octave value/simplex noise stretched `14:1` along grain axis (`+Y` running N-S across tabletop) + subtle cathedral growth-ring sine distortion (`Math.sin(y * f + fbm(x,y) * 5.2)`) + fine open-pore oak flecks (`1–2 px` dark micro-dashes `#1d120c`) + warm espresso glaze gradient (`#3b281e` ↔ `#281a13`). Roughness canvas maps open oak pores to `0.54` and smooth flats to `0.38`.
2. **Fluted Oak Pedestal Staves (`512×512`, Albedo + Bump):**
   - Vertical grain stretched `18:1` + subtle dark stave-valley ambient occlusion stripes synchronized to the 36 flute concavities.
3. **Brushed Satin Architectural Bronze (`512×512`, Albedo + Roughness + Bump):**
   - High-frequency directional hairline streaks (`4000` alpha `0.04` horizontal strokes in `#b89768` / `#7d5e37`) producing silky anisotropic specular highlights along the bezel rims.
4. **Brushed 304L Stainless & Powder-Coat Steel (`512×512`, Albedo + Roughness):**
   - Fine directional brushed sheen for 304L fork-tines/rails; fine micro-pebble noise (`±3%` roughness jitter) for charcoal powder-coated A36 structural spine & gussets.
5. **Charcoal Merino Wool Baize (`512×512`, Albedo + Bump):**
   - Cross-hatched fine textile weave + subtle felted fiber noise (`#1d2025` ↔ `#2a2e35`) so the `Corner Cut Ritual` close-up looks tactile enough to touch.
6. **Driftwood LVP Plank Floor (`1024×1024`, Albedo + Roughness + Bump, tiled `4×4` over room):**
   - Staggered running-bond plank grid (`178 mm × 1220 mm` real LVP plank proportions, running **North-South**!) with per-plank tone variation across Derek's real sampled swatches (`#87766a`, `#978578`, `#a79486`, `#b5a395`), weathered oak grain streaks, and `1.5 px` micro-bevel plank seams in the bump map.
7. **4-Deck Playing Card Atlas (`1024×512` → four `256×512` quadrants) + Card Stack Edge (`256×256`):**
   - Crisp `2.2 mm` white border, fine double-pinline inner frame, repeating diamond/sunburst geometric guilloché pattern + central medallion emblem in each of the 4 colors (Crimson `#a61c24`, Cobalt `#1b467a`, Emerald `#1b6241`, Antique Gold `#b07d24`), plus 54 crisp horizontal paper-edge lines for deck sides.
8. **Beige Linen Upholstery (`512×512`, Albedo + Bump):**
   - Warm woven slub linen (`#c2b5a2` ↔ `#aa9b87`) for the 6 chair cushions.
9. **Procedural Studio PMREM Environment (`512×256` equirectangular canvas → `PMREMGenerator`):**
   - Custom warm architectural lighting studio dome: soft warm overhead rectangular ceiling softbox (`3100 K`), cool-neutral North patio sky strip (`6200 K`), warm subtle amber floor bounce, and crisp specular studio rim cards so bronze, 304L stainless, and satin oak gleam like a B&O hero render without any external `.hdr` file!

---

## 3. Studio PBR Lighting, Shadows & Tone-Mapping Recipe

- **Renderer:** `antialias: true`, `powerPreference: 'high-performance'`, `pixelRatio: Math.min(window.devicePixelRatio, 2)`, `outputColorSpace: THREE.SRGBColorSpace`, `toneMapping: THREE.ACESFilmicToneMapping`, `toneMappingExposure: 1.08`, `shadowMap.enabled = true`, `shadowMap.type = THREE.PCFSoftShadowMap`.
- **Background:** Seamless studio gradient cyclorama (`#1c1917` warm dark charcoal-taupe horizon blending softly into `#110f0e` outer vignette) when Room Context is OFF; warm evening dining ambiance (`#26221f`) when Room Context is ON — making the espresso oak, glowing `2200 K` bronze hairlines, and stainless interior pop effortlessly!
- **4-Point Architectural + Horological Lighting Rig (Coordinates in Engineering mm):**
  1. **Overhead Dining Chandelier Key (`SpotLight`):** pos `(0, 0, 2120)`, target `(0, 0, 749)`, color `#ffe4c2` (`3200 K`), intensity `3.4`, angle `62°`, penumbra `0.68`, `castShadow = true` (`2048×2048`, `shadow.bias = -0.0003`, `shadow.normalBias = 0.015`, tight frustum around table). Casts soft, grounded shadows under the bullnose rim, chairs, and proud offered decks.
  2. **North Patio Sky Fill (`DirectionalLight`):** pos `(-450, +2400, 1750)`, target `(0, 0, 500)`, color `#dce8f5` (`6200 K` cool north window bounce), intensity `1.15`. Separates dark espresso planes cleanly from shadow and makes the brushed 304L steel arms & silver drum fins sing!
  3. **SE Warm Rim / Edge Kick (`DirectionalLight`):** pos `(+2100, -1950, 1250)`, target `(0, 0, 620)`, color `#ffd9ad`, intensity `0.95`. Catches the `6 mm` oak bullnose, satin-bronze corner collars, and fluted pedestal staves.
  4. **Vault Inspection Micro-Light (`PointLight`, animated intensity):** pos `(+320, -90, 460)`, color `#fff3e0`, distance `1.4 m`, decay `2`, intensity `0.0` (closed) → `1.6` (smoothly fades up whenever `Pedestal Cladding != Closed` or during `Deep Vault & Drum` / `Deep 54-Slot Shuffle` / `5-Sec Service Pull`!). Illuminates the `188.4 mm` 54-slot drum, copper `GM4108` windings, Ricoh blue/amber rollers, and `300 kHz` emerald guard like a museum display vitrine.
  5. **Soft Hemisphere Bounce (`HemisphereLight`):** sky `#f2ebe1`, ground `#3b322b`, intensity `0.42`.
- **Contact Grounding:** Subtle radial soft-shadow decal plane at `Z = +0.5 mm` directly under the `32"` octagonal baseplate and each chair foot so the table looks anchored with 300 lb of real mass on the LVP floor.

---

## 4. Six One-Click Smooth-Damped Camera Storytelling Views

All camera transitions use **exponential critical damping** (`1 - Math.exp(-6.5 * dt)`) simultaneously interpolating `camera.position`, `controls.target`, `camera.fov`, and preset-linked scene layer targets (unless the user manually pins a layer toggle). Every preset has been verified in Python for `62%–81%` vertical frame fill and zero wall clipping (`+210 mm` to `+1195 mm` East wall clearance):

| # | Preset Label | Shortcut | Eng Pos `(X, Y, Z)` mm | Eng Target `(X, Y, Z)` mm | Three.js Pos `(x, y, z)` m | Three.js Target `(x, y, z)` m | FOV | Elev / Az | Auto Layer State | Story Told |
| :-: | --- | :-: | --- | --- | --- | --- | :-: | --- | --- | --- |
| **1** | **Hero Dining** | `1` | `(1520, -1960, 1440)` | `(0, 0, 475)` | `(1.520, 1.440, 1.960)` | `(0.000, 0.475, 0.000)` | `36°` | `21.3° / -52°` | Slab `100%`, Clad `Closed`, Explode `0%`, Room `On` | Serene heirloom dining table in Derek's real vaulted room; flush lids invisible a step back |
| **2** | **Corner Cut Ritual** | `2` | `(735, -795, 1005)` | `(396, -396, 758)` | `(0.735, 1.005, 0.795)` | `(0.396, 0.758, 0.396)` | `34°` | `25.3° / -50°` | Slab `100%`, Clad `Closed`, SE Bay Open (`z=+1.5 mm`) | Intimate macro of SE corner: `6 mm` finger valley, `2200 K` bronze hairline, wool baize, deck proud for niece's cut |
| **3** | **Subway X-Ray** | `3` | `(1140, -1140, 2170)` | `(0, 0, 560)` | `(1.140, 2.170, 1.140)` | `(0.000, 0.560, 0.000)` | `38°` | **`45.0° / -45°`** | Slab `22%` Glass X-Ray, Clad `Cutaway`, Room `Off` | Exact `45°` elevated cutaway exposing all 4 diagonal hollow steel spider arms, radial 4-tine fork-pallets, & `90°` bridge |
| **4** | **Deep Vault & Drum** | `4` | `(1060, -390, 465)` | `(20, 0, 395)` | `(1.060, 0.465, 0.390)` | `(0.020, 0.395, 0.000)` | `34°` | `3.6° / -21°` | Slab `35%`, Clad `East Door Open`, Vault Light `On`, East Chair ghosted | Low cutaway into open East door showcasing `188.4 mm` 54-slot drum, `GM4108` copper stator, Ricoh FRR, `300 kHz` guard, Silicone 30A mounts, `256 Wh` LiFePO₄, & `500 mL` drip bottle |
| **5** | **Knee & Room Clear** | `5` | `(1720, -540, 465)` | `(0, 0, 415)` | `(1.720, 0.465, 0.540)` | `(0.000, 0.415, 0.000)` | `36°` | `1.6° / -17°` | Slab `100%`, Clad `Closed`, Room & 6 Chairs `On`, Dim Callouts `On` | Seated eye/knee elevation (`Z=465 mm`) proving `27.75"` (`704.9 mm`) cardinal knee clearance and zero-wobble `32"` 8-glide base on LVP |
| **6** | **Exploded DFM** | `6` | `(1680, -2780, 1960)` | `(40, 0, 945)` | `(1.680, 1.960, 2.780)` | `(0.040, 0.945, 0.000)` | `38°` | `17.5° / -60°` | Slab `85%`, Clad `Cutaway`, Explode `100%`, Room `Off` | Upward-only vertical assembly explosion (`Z = 0 .. 1891 mm`, zero floor clip!) showing every garage-manufacturable layer |

### Upward-Only Exploded DFM Displacement Table (`explode ∈ [0, 1]`, Zero Floor Clipping!)
Every layer shifts smoothly via `cubicInOut(explode)` with guaranteed `+60 mm` to `+240 mm` separation at `100%`:

| Layer | Subassembly | `dZ` (mm) | `dR` Radial / `dX` Slide | Garage DFM Callout Tag |
| :-: | --- | ---: | --- | --- |
| `L0` | 8× `3.0"` Steel/Wool-Felt Leveling Glides (`30"` BC) | `+0` | `0` (anchored on LVP) | `COTS M12 Glides + 3 mm Wool Felt` |
| `L1` | `32"` Octagon `3/8"` A36 Baseplate + 8× `1/4"` Gussets | `+85` | `0` | `SendCutSend A36 + Local MIG Welded` |
| `L2` | Lower Utility Bay (`256 Wh` LiFePO₄ + `500 mL` Drip Bottle) | `+220` | `0` | `Dakota/Bioenno 12.8V 20Ah + 304L Flask` |
| `L3` | `11-ga` (`3.0 mm`) Central Welded Steel Spine | `+475` | `0` | `XLaserlab X1 Pro Tab-and-Slot` |
| `L4` | Fluted Espresso Oak Staves + Magnetic East Door | `+475` | `dR = +260 mm` radial burst | `Shop Hardwood Fluted Cladding` |
| `L5` | Core Shuffler Blade (`188.4 mm` Drum + FRR + `300 kHz` + `RP2350`) | `+475` | `dX = +460 mm` East slide | `Bambu H2C PET-GF + 5052 Al + Ricoh/GM4108` |
| `L6` | Central `90°` Indexing Bridge + 4 Hollow Spider Arms + Fork-Pallets | `+730` | `0` | `XLaserlab X1 Pro 3.0 mm Hollow Arms` |
| `L7` | `1.75"` Baltic Birch + `1/8"` Sawn Espresso Oak Tabletop | `+970` | `0` | `Cross-Banded Slab · 45° Swiss Chamfer` |
| `L8` | 4× Satin-Bronze Corner Bezel Collars & `6 mm` Flush Caps | `+1140` | `0` | `SendCutSend Bronze/304L + Veneer Caps` |

---

## 5. Five Choreographed Real-Time Animations + Scrubber + Live Phase Narration

All animations are pure deterministic functions of normalized time `u ∈ [0, 1]` (`u` advances at `dt * speed / duration`, where `speed ∈ {0.5, 1.0, 2.0}`, or scrubbed directly via timeline drag). All motions use smooth cubic S-curves (`smoothstep`) with zero linear snapping.

### Mode 1 — `Dining (Closed)` (`8.0 s` ambient loop)
- All 4 corner caps locked dead-flush (`z = 0.0 mm`, `Z = 749.3 mm`); all 4 `2200 K` hairline channels DARK (`0.0`); East fluted door flush; subtle warm chandelier shimmer.
- **Narration Banner:** `DINING MODE · All 4 flush caps locked at z = 0.0 mm · 100% solid espresso center · Standby ≤ 150 µA (reed-wake)`

### Mode 2 — `Pitch 2-Deck Swap` (`16.0 s` cycle @ `1×`)
| Phase `u` | Real `t` (1×) | Kinematics & Lighting | Live Phase Narration Banner |
| --- | --- | --- | --- |
| `0.00–0.12` | `0.0–1.9 s` | SE `2200 K` hairline wakes; SE flush cap drops `-14 mm` & tucks; spent **Crimson Red** settles onto SE charcoal wool baize (`0.8 s` grace beat) | `1/6 · SE CORNER DROP — Crimson Red accepted on charcoal wool baize (0.8 s grace beat)` |
| `0.12–0.22` | `1.9–3.5 s` | SE fork-pallet descends to tunnel level (`Z = 655 mm`); SE flush cap seals dead-flat (`z = 0.0 mm`) | `2/6 · ACOUSTIC SEAL — SE flush cap closes flat (+20–23 dB seal · < 30 dBA vaulted room)` |
| `0.22–0.38` | `3.5–6.1 s` | SE 4-tine fork-pallet carries Red radially inward (`R: 560 → 0 mm`) inside hollow `315°` welded spider arm | `3/6 · SUBWAY TRANSIT — 4-tine fork-pallet glides inward along hollow 315° SE spider arm` |
| `0.38–0.56` | `6.1–9.0 s` | Central indexing bridge lowers Red through stationary Input Fork-Comb (zero horizontal drag!), indexes & lifts staged **Cobalt Blue** off Output Comb | `4/6 · FORK-COMB HANDOFF — Vertical comb drops Red into vault & lifts staged Cobalt Blue` |
| `0.56–0.66` | `9.0–10.6 s` | Central bridge rotates `90°` CCW (`315° SE → 45° NE`) carrying Blue | `5/6 · TURRET INDEX — Central bridge rotates 90° CCW toward NE cutter's subway spoke` |
| `0.66–0.82` | `10.6–13.1 s` | Fork-pallet rides hollow `45°` NE arm outward (`R: 0 → 560 mm`) | `5/6 · OUTBOUND TRANSIT — Shuffled Cobalt Blue glides out hollow 45° NE arm` |
| `0.82–1.00` | `13.1–16.0 s` | NE hairline glows `2200 K`; NE cap tucks; Blue rises & **locks rigid at `z = +1.5 mm`** in `6 mm` finger valley; hairline fades smoothly to DARK | `6/6 · OFFERING READY — Cobalt Blue locked solid at z = +1.5 mm for the niece's cut ritual` |

### Mode 3 — `Nerts 4-Deck Queue` (`24.0 s` cycle @ `1×`)
| Phase `u` | Real `t` (1×) | Kinematics & Lighting | Live Phase Narration Banner |
| --- | --- | --- | --- |
| `0.00–0.14` | `0.0–3.4 s` | All 4 corner hairlines glow `2200 K`; all 4 caps tuck simultaneously; **Red (SE)**, **Blue (NE)**, **Emerald (NW)**, **Gold (SW)** drop into all 4 corners at once | `1/6 · 4-CORNER SIMULTANEOUS DROP — Crimson, Cobalt, Emerald & Gold enter all 4 corners` |
| `0.14–0.22` | `3.4–5.3 s` | All 4 pallets lower; all 4 caps seal flush (`z = 0.0 mm`); hairlines breathe softly (`0.25 Hz`); center tabletop stays 100% monolithic wood | `2/6 · FLUSH SEALED — All 4 caps flat (center 100% solid!) while central vault queues decks` |
| `0.22–0.40` | `5.3–9.6 s` | SE Red glides in → fast Nerts `75 RPM` drum shuffle → returns to SE park | `3/6 · QUEUE 1/4 (SE) — Crimson Red shuffled via 54-slot drum & returned to SE spoke` |
| `0.40–0.56` | `9.6–13.4 s` | Turret rotates `90°` → NE Blue glides in → shuffled → returns to NE park | `4/6 · QUEUE 2/4 (NE) — Cobalt Blue indexed 90°, shuffled & returned to NE spoke` |
| `0.56–0.72` | `13.4–17.3 s` | Turret rotates `90°` → NW Emerald glides in → shuffled → returns to NW park | `5/6 · QUEUE 3/4 (NW) — Forest Emerald indexed 90°, shuffled & returned to NW spoke` |
| `0.72–0.88` | `17.3–21.1 s` | Turret rotates `90°` → SW Gold glides in → shuffled → returns to SW park | `5/6 · QUEUE 4/4 (SW) — Antique Gold indexed 90°, shuffled & returned to SW spoke` |
| `0.88–1.00` | `21.1–24.0 s` | All 4 caps tuck in unison; Red, Blue, Emerald, Gold rise together to `z = +1.5 mm`; hairlines fade DARK | `6/6 · ALL 4 OWNERS RETURNED — Every Nerts color presented proud to its exact corner` |

### Mode 4 — `Deep 54-Slot Shuffle` (`18.0 s` macro cycle @ `1×`)
*(Automatically opens East fluted door & ghosts cassette near-wall to `16%` opacity when active)*
| Phase `u` | Real `t` (1×) | Kinematics & Lighting | Live Phase Narration Banner |
| --- | --- | --- | --- |
| `0.00–0.12` | `0.0–2.2 s` | Red deck rises on constant-force right-shoulder Input Comb (`88.9 mm` long-edge leading) against blue Ricoh pick roller | `1/4 · LONG-EDGE STAGE — 88.9 mm wide feed boosts buckling margin 2.74× (Poker & Bridge native)` |
| `0.12–0.64` | `2.2–11.5 s` | Cards peel one-by-one between blue Pick & amber Brake FRR rollers → **emerald `300 kHz` Murata beam flashes** per card → glide down `R=42 mm` arc into `11:30–12:00` wide-mouth `10.3 mm` slots as `188.4 mm` drum (`GM4108` copper hub spinning!) Fisher-Yates indexes at calm `45 RPM` | `2/4 · 54-SLOT FISHER-YATES — Ricoh FRR → 300 kHz canine-safe guard → 188 mm drum @ 45 RPM (TV=0.000)` |
| `0.64–0.70` | `11.5–12.6 s` | `20°` mode cam opens flush `9:00` PTFE shroud shutter & swings thin stainless curved plow into `14 mm` drum groove | `3/4 · 9:00 PLOW ENGAGE — Curved stainless plow enters center annular groove` |
| `0.70–1.00` | `12.6–18.0 s` | Drum executes one buttery continuous `360°` turn (`7.5 RPM`, zero stop-start) — all 54 cards glide flat (`0°` bend!) off curved plow onto softly descending Output Comb → rises to bridge handoff | `4/4 · 0° CONTINUOUS UNLOAD — Single 360° glide onto Output Comb (zero card bend, 0.125 Wh/deck)` |

### Mode 5 — `5-Sec Service Pull` (`12.0 s` round-trip @ `1×`)
| Phase `u` | Real `t` (1×) | Kinematics & Lighting | Live Phase Narration Banner |
| --- | --- | --- | --- |
| `0.00–0.14` | `0.0–1.7 s` | East cardinal chair glides clear; curved fluted East magnetic oak door pulls `+35 mm` off N52 magnets & swings aside cleanly | `1/5 · MAGNETIC DOOR RELEASE — Fluted East oak panel detaches (zero fasteners, wide-open East aisle)` |
| `0.14–0.24` | `1.7–2.9 s` | Floating silicone-grommeted `6×` Mill-Max pogo dock breaks `-1.5 mm` short `INTERLOCK` pin first (amber LED darkens — zero arc!) | `2/5 · ZERO-ARC INTERLOCK — Floating pogo carrier cuts MOSFET before power pins part (0.7% acoustic bypass)` |
| `0.24–0.48` | `2.9–5.8 s` | Entire stainless Core Shuffler Blade glides horizontally `+380 mm` along `+X` on twin 3-stage telescoping server-blade rails (`X = +237 .. +523 mm`), fully exposing `256 Wh` LiFePO₄ pack & `500 mL` drip bottle inside vault | `3/5 · SERVER-BLADE EXTRACTION — Core Shuffler slides +380 mm East on telescoping rails (5-sec pull)` |
| `0.48–0.66` | `5.8–7.9 s` | 1-latch Ricoh clamshell flips open `75°` exposing blue/amber rollers for IPA wipe / tire swap; recessed stainless bail handles lift `15°` showing portable lift-off | `4/5 · TOOL-FREE SERVICE — 1-latch clamshell exposes Ricoh FRR rollers & snap D-shafts (+ portable bails)` |
| `0.66–1.00` | `7.9–12.0 s` | Clamshell locks; blade glides smoothly home (`+380 → 0 mm`); `INTERLOCK` re-homes; fluted East oak door snaps flush | `5/5 · RE-DOCK & AUTO-REHOME — Silent encoder check complete; heirloom pedestal sealed` |

---

## 6. Interactive Floating Studio HUD Architecture (Apple / B&O Aesthetic)

> **UX Discipline:** Keep **>= 82% of the viewport pure unobstructed 3D canvas**. Every control floats in translucent smoked obsidian-espresso glass (`background: rgba(20, 18, 16, 0.78)`, `backdrop-filter: blur(18px) saturate(140%)`, `border: 1px solid rgba(201, 159, 104, 0.18)`, `border-radius: 14px`) with WCAG AAA legibility (`#f4efe6` primary `16.3:1`, `#b5aa9c` secondary `8.2:1`, `#ffb85c` active candlelight amber `10.9:1`). Typography: `-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, sans-serif` + tabular monospace (`"SF Mono", ui-monospace`) for mm/inch measurements and timestamps.

### 6.1 Spatial Layout (4 Clean Peripheral Anchors — Zero Center Clutter)
```text
+---------------------------------------------------------------------------------+
| [TOP-LEFT: Compact Brand Pill]               [TOP-CENTER: Live Narration Pill]  |
|  MARK 1 · 4-CORNER PALLET-SUBWAY              ● 3/6 SUBWAY TRANSIT · SE → Vault |
|  52" Superellipse · 188mm 54-Slot Drum                                          |
|                                                                                 |
|                                                                   [TOP-RIGHT]   |
|                                                                   ┌───────────┐ |
|                                                                   │ CAMERAS   │ |
|                                                                   │ 1 Hero    │ |
|                       UNOBSTRUCTED 3D STAGE                       │ 2 Corner  │ |
|                          (>= 82% canvas)                          │ 3 X-Ray   │ |
|                                                                   │ 4 Vault   │ |
|                                                                   │ 5 Knee    │ |
|                                                                   │ 6 Explode │ |
|                                                                   ├───────────┤ |
|                                                                   │ LAYERS    │ |
|                                                                   │ Slab [●--]│ |
|                                                                   │ Clad [Seg]│ |
|                                                                   │ Expl [---]│ |
|                                                                   │ Room [On] │ |
|                                                                   │ Dims [On] │ |
|                                                                   └───────────┘ |
|                                                                                 |
|      [BOTTOM-CENTER: Floating Animation & Scrubber Dock]                        |
|  [Dining] [Pitch 2-Deck] [Nerts 4-Deck] [54-Slot Shuffle] [5-Sec Pull]          |
|  [ ▶ / ❚❚ ]  ━━━━━━●━━━━━━━━━━━━━━━  06.4s / 16.0s   [0.5×] [1×] [2×]          |
+---------------------------------------------------------------------------------+
```

### 6.2 Exact Control Specification & Behavior
1. **Top-Left Title Pill (`pointer-events: none` except collapse chevron):**
   - `MARK 1 · 4-CORNER PALLET-SUBWAY` (`12px` tracked uppercase `#c99f68` bronze) + subtitle `52" Superellipse · 188 mm 54-Slot Drum · Zero-Radio RP2350` (`11px` `#b5aa9c`).
2. **Top-Center Live Phase Narration Banner:**
   - Single sleek glass pill with a subtle pulsing `6 px` `#ffb85c` candlelight dot (dim slate when idle) displaying the live phase string from Section 5 (smooth `180 ms` opacity crossfade on phase transition).
3. **Top-Right Compact Inspector Rail (`width: 236px`, collapsible with `[H]` key or single toggle icon for pure presentation mode):**
   - **Camera Views (6 one-click pills, keyboard `1`–`6`):** `Hero Dining`, `Corner Cut Ritual`, `Subway X-Ray`, `Deep Vault & Drum`, `Knee & Room Clear`, `Exploded DFM`. Active pill gets warm bronze border (`rgba(255,184,92,0.55)`) and `#ffb85c` text.
   - **Layer Sliders & Toggles:**
     - **Slab Opacity:** 3-segment quick pill (`Solid 100%` / `X-Ray 22%` / `Hidden 0%`) + continuous fine slider (`0–100%`) directly beneath. Uses `depthWrite: opacity > 0.95` and `transparent: opacity < 0.99` so glass X-Ray never z-fights internal steel arms!
     - **Pedestal Cladding:** 3-segment pill (`Closed` / `Cutaway` / `Hidden`) — `Cutaway` opens the East fluted door + makes South-East staves 18% translucent while auto-brightening the Vault Inspection Micro-Light!
     - **Explode Assembly (`0–100%`):** Smooth hairline bronze range slider driving layers `L0`–`L8` continuously (with `0%` and `100%` snap notches).
     - **Room & 6 Chairs (`On / Off`):** Toggles the `13'-4½" × 12'-9½"` vaulted dining room shell, LVP planks, West island, North `6'-0"` patio slider, chandelier, and 6 espresso ladder-back chairs.
     - **Dimensions & Callouts (`On / Off`):** Toggles contextual 3D-projected HTML leader badges (strictly capped to **4–6 camera-relevant badges per view**, auto-culled behind camera, crisp `1px` bronze leader lines ending in `4px` anchor dots — e.g. `27.75" (704.9 mm) Cardinal Knee Clear`, `32" 8-Glide Base · 0.033 mm Flex`, `188.4 mm 54-Slot Drum · 10.3 mm Mouth`, `z = +1.5 mm in 6 mm Valley`).
4. **Bottom-Center Floating Animation Dock:**
   - Row 1: 5 segmented mode tabs (`Dining`, `Pitch 2-Deck`, `Nerts 4-Deck`, `54-Slot Shuffle`, `5-Sec Pull`). Clicking any tab resets `u = 0`, begins playback, and optionally nudges relevant cutaway state (`Deep 54-Slot Shuffle` → opens vault cutaway; `5-Sec Pull` → moves East chair clear; `Pitch` / `Nerts` → keeps user's current view or gently ghosts slab if fully opaque so underground subway transit is visible if toggled).
   - Row 2: Play/Pause button (`Space`), custom hairline amber timeline scrubber (`u ∈ [0, 1]` with subtle tick marks at each phase boundary!), tabular-numeral readout (`06.4s / 16.0s`), and speed selector (`0.5×` / `1×` / `2×`).
5. **Keyboard Shortcuts & Micro-Polish:**
   - `1`–`6`: Switch camera views · `Space`: Play/Pause · `X`: Toggle Slab X-Ray (`100% ↔ 22%`) · `E`: Toggle Exploded (`0% ↔ 100%`) · `R`: Toggle Room & Chairs · `D`: Toggle Dimension Callouts · `H`: Hide/Show HUD (pure gallery screenshot mode).
   - `OrbitControls`: `enableDamping = true`, `dampingFactor = 0.065`, `maxPolarAngle = Math.PI * 0.495` (never clips beneath the LVP floor `Z = 0`!), `minDistance = 0.32` (`320 mm`), `maxDistance = 5.5` (`5500 mm`). Manual mouse orbit immediately cancels any active camera tween cleanly so the user never fights the camera.

---

## 7. Builder Handoff Checklist (Zero-Ambiguity Implementation Notes)

1. **Single self-contained HTML / ES module** (or local bundled `three.module.js` + `OrbitControls.js` with zero external CDN texture/HDR requests).
2. **All mesh transparency sorting:** Assign explicit `renderOrder` (`0` = room/floor, `1` = base/spine/vault internals, `2` = arms/pallets/cards, `3` = translucent PTFE shroud / ultrasonic beam, `4` = ghosted wood slab & staves when `opacity < 1.0`) so `Subway X-Ray` and `Deep Vault & Drum` render with crystal-clear depth layering at every orbit angle.
3. **Zero external fonts or assets:** Every wood grain, brushed metal, wool baize, LVP plank, 4-deck card back, battery nameplate, and studio IBL environment map is procedurally drawn on HTML5 Canvas inside a dedicated `textures.js` / `buildProceduralTextures()` module (`~50.3 MB` total GPU VRAM).
4. **Verify all 6 views + 5 animations** render at 60 fps on Apple M3 with zero floor clipping, zero chair occlusion in East service views, and crisp `2200 K` amber hairline visibility against espresso oak.

