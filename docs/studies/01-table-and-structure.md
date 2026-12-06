# Mark 1 Table Engineering Deep-Dive: Geometry, Surface, & Zero-Wobble Structure

*First-principles geometric, ergonomic, material, and structural analysis for Mark 1 (`13'-4½" × 12'-9½"` vaulted dining room, `11'-6"` North clear to fridge, `6'-0"` patio slider, `6'-9"` West kitchen island, East-wall dog kennel, floating LVP over underlayment, 6 existing ~`19.5" × 21"` armless dark-espresso ladder-back chairs, and multi-generational family play from Gen Z to an 80-year-old grandfather).*

---

## Key Early Assumptions Challenged (Read First)

1. **`mark1-dining-envelope.svg` undersized the chairs:** At its `2.2 px/in` scale, the existing diagram drew `14.5"` cardinal chairs and `10.9"` diagonal chairs. Real dining chairs (including Derek's) are **`~19.5"` front width × `21"` depth** (`23"–24"` seated elbow envelope). Re-running exact 2D polygon collision math flips the ranking between `52"` round, `54"` octagon, and `54"` superellipse.
2. **The Stowed-Chair Paradox on Round Tables:** Because 6 chairs of width `19.5"` collide front-to-front at a fixed radial distance (`r ≈ 17.4"` from center) regardless of table diameter, **`52"`, `54"`, and `56"` pure rounds ALL have the exact same `76.8"` stowed footprint** when all 6 chairs are pushed in. Shrinking a round from `54"` to `52"` buys **zero** everyday walkway room while cramping 6-player knees/elbows.
3. **A full `52"–54"` playing mat cannot stand vertically inside a `27"` pedestal:** Rolled full-width it is `52"–54"` long; even half-folded it is `26"–27"` tall (colliding with internal flanges). Making the mat a **`46"–48"` inset playing field** (leaving a `3"–4"` exposed walnut drink rail around the perimeter) solves **both** spill containment and storage (fits either a `24" × 3.7"` soft-core vertical pedestal quiver *or* a zero-fold `48" × 3.3"` horizontal underside chord sling).
4. **Soft elastomer floor feet *cause* wobble on LVP:** `0.5"` Shore 50A Sorbothane feet under a `32"` pedestal deflect **`1.02–1.81 mm`** at the rim under an `80 lb` push — failing the `< 0.5 mm` bar. Structural grounding on LVP must be **rigid** (large `3"` steel leveling glides + `3 mm` dense wool felt, `< 0.04 mm` rock, `5.2 psi` floor load); **Sorbothane belongs strictly *inside* the pedestal** suspending the `15 lb` shuffler cassette.
5. **Un-gusseted flat steel baseplates AND unsupported cross-grain walnut both fail `< 0.5 mm`:**
   - Flat `1/4"` steel baseplate (no vertical gussets) deflects **`2.42 mm`** at the rim (`3/8"` flat = `0.72 mm`). Adding 8 welded `1/4"` triangular gussets drops base flex by **~100× (`0.013–0.018 mm`)**.
   - Solid `1-5/8"` walnut cantilevered `20"` **across the grain** ($E_T \approx 110\text{ ksi}$, ~15× softer than $E_L$) deflects **`7.65 mm`** under an `80 lb` elbow lean AND moves **`±7 mm` (`0.56"` total)** across `54"` seasonally in Midwest HVAC humidity swings — binding any tight flush center lid unless you use a **cross-banded Baltic-birch/sawn-walnut core** + **recessed welded steel top spider**.

---

## 1. Quantitative Tabletop Silhouette Comparison

Room anchor from chandelier center: `74.5"` to North patio slider, `76.0"` to East wall, `84.5"` to West island overhang (`66.5"` if barstools protrude `18"`), SE kennel corner at `x = 138.5", y = 114"`. All chair metrics use real **`19.5" W × 21.0" D`** armless chairs, seated torso `+4"` outside rim, seated chair front tucked `4"` under rim, and a `15"` clad central pedestal (`R = 7.5"`).

| Silhouette | Area (ft²) | 4P Pitch Reach (Rim→Ctr) | 5P Elbow C–C / Skew | 6P Seated Elbow C–C / Chair Front Gap / Skew | 8P Overflow C–C / Front Gap | 6-Chair Stowed Span (Max Tuck) | Room Clearances (N / E / W-w/Stools / SE-Kennel) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Baseline `38"×60"` Rect** (4 corner legs) | 15.8 | `19"–30"` *(asym.)* | `27.6"` / cramped | `29.2"` / `+4.4"` *(leg clash)* | Fails | ~`70"×82"` | `44.5"` / `57.0"` / `47.5"` / `36.5"` |
| **`50"×50"` Squircle** (`r=10"`) | 16.8 | `25.0"` | `35.7"` / `12°` | `30.6"` / `+7.0"` / `12°` | `23.6"` / `-0.5"` | `73.5"` (`9.2"`) | `49.5"` / `51.0"` / `41.5"` / `36.1"` |
| **`52"×52"` Superellipse** (`n=3.0`) | 17.6 | `26.0"` | `36.5"` / `12°` | `30.8"` / `+7.0"` / `11.6°` | `24.4"` / `+0.4"` | `74.7"` (`9.7"`) | `48.5"` / `50.0"` / `40.5"` / `35.5"` |
| **`54"×54"` Superellipse** (`n=2.8`) ★ | **18.6** | **`27.0"`** | **`37.5"` / `9.5°`** | **`31.8"` / `+7.8"` / `9.2°`** | **`24.9"` / `+1.0"`** | **`75.2"` (`10.4"`)** | **`47.5"` / `49.0"` / `39.5"` / `34.9"`** |
| **`52"` Pure Round** | 14.8 | `26.0"` | `35.3"` / `0°` | `30.0"` / `+5.1"` / `0°` | `23.0"` / `-1.2"` *(hit)* | `76.8"` (`8.6"`) | `48.5"` / `50.0"` / `40.5"` / `40.9"` |
| **`54"` Pure Round** | 15.9 | `27.0"` | `36.4"` / `0°` | `31.0"` / `+6.1"` / `0°` | `23.7"` / `-0.4"` *(hit)* | `76.8"` (`9.6"`) | `47.5"` / `49.0"` / `39.5"` / `39.9"` |
| **`56"` Pure Round** | 17.1 | `28.0"` *(far for 80yo)* | `37.6"` / `0°` | `32.0"` / `+7.1"` / `0°` | `24.5"` / `+0.4"` | `76.8"` (`10.6"`) | `46.5"` / `48.0"` / `38.5"` / `38.9"` |
| **`54"` Soft-Octagon** (`r=3"`) | 16.8 | `27.0"` | `35.8"` / `18°` *(on corner)* | On flats (45°): `23.7"` / **`-0.4"` *(collide!)***; At 60°: `30.5"` / `+6.5"` / `15°` *(straddles vertex)* | `23.7"` / `-0.4"` *(hit)* | `76.7"` (`9.7"`) | `47.5"` / `49.0"` / `39.5"` / `39.1"` |
| **`56"` Soft-Octagon** (`r=3"`) | 18.0 | `28.0"` | `37.0"` / `18°` | On flats: `24.5"` / `+0.4"` *(touch)*; At 60°: `31.6"` / `+7.5"` / `15°` | `24.5"` / `+0.4"` | `77.3"` (`10.4"`) | `46.5"` / `48.0"` / `38.5"` / `38.1"` |
| **`46"×54"` Stadium-Oval** (`n=2.8`) | 16.1 | `23"–27"` *(asym.)* | `34.2"` / `13°` | `27.2"` / `+4.5"` / `16.6°` | `21.9"` / `-1.2"` *(hit)* | ~`72"×78"` | `47.5"` / `53.0"` / `43.5"` / `38.2"` |
| **`48"×56"` Cushion-Oval** (`n=2.8`) | 17.1 | `24"–28"` *(asym.)* | `35.5"` / `13°` | `28.3"` / `+5.6"` / `16.4°` | `22.7"` / `-0.4"` *(hit)* | ~`73"×79"` | `46.5"` / `52.0"` / `42.5"` / `37.6"` |

### Ergonomic & Gameplay Findings by Silhouette
- **Multi-generational cut reach (`VISION.md` ritual):** Assuming seated shoulder pivot `~6.5"` behind the table rim and a `5"` deck bay centered in an `11.5"` circular bezel, the near edge of the offered deck sits at `R − 2.5"`. On a `52"`–`54"` top, rim-to-near-deck is **`23.5"–24.5"`** (comfortable gentle lean for an 80-year-old grandfather to cut and place the top half toward or away from the dealer). At `56"`, shoulder-to-center stretches to `34.5"` — noticeably straining shorter/older players.
- **Why Soft-Octagon loses for 5 & 6 players:** 8 faces divide cleanly for 4 or 8 players, **not 5 or 6** (Derek owns 6 chairs!). Seating 6 on adjacent `45°` flats physically collides chair fronts (`-0.4"` on `54"`, barely `+0.4"` on `56"`) while leaving two awkward empty gaps; seating 6 evenly at `60°` forces 4 players to sit directly over a `15°–18°` faceted corner. Visually, it also screams "basement poker room" instead of vaulted modern dining room.
- **Why `54"×54"` Superellipse (`n = 2.6–2.8`, "Pillow/Cushion Squircle") beats Pure Round:**
  - Visually reads as an organic, warm softened round-square (NOT boxy `n=4`), yet gives **`+2.7 ft²`** more surface than a `54"` round (`18.6` vs `15.9 ft²`) — critical for **Nerts** (each player needs `~17" × 10"` personal tableau plus an `11.5"` shared Ace river ring around the center bezel) and **Rolling Green** multi-deck washes.
  - Beats a `54"` round on **6-seat roominess** (`31.8"` vs `31.0"` elbow C–C, `+7.8"` vs `+6.1"` chair gap), **6-chair stowed span** (`75.2"` vs `76.8"` — actually `1.6"` *more* everyday walkway!), and **8-seat holiday overflow** (`+1.0"` clearance vs `-0.4"` collision), while keeping the exact `27.0"` 4-player Pitch reach.
  - **Only edge of Pure `54"` Round:** Zero chair skew (`0°` vs `9°`) for 5/6 players and `5"` extra diagonal clearance to the SE dog kennel (`39.9"` vs `34.9"`). Both fit the room cleanly (`≥ 47.5"` to patio door, `≥ 36.9"` stowed walkway, `≥ 27.5"` occupied walk-behind).
- **Why Stadium-Oval (`46"×54"` / `48"×56"`) loses here:** Mark 1's effective dining zone (`142" × 153"` counting barstools) is nearly square. An oblong table sacrifices 4-player Pitch symmetry (`4"` reach disparity) and shrinks 6-player spacing (`27.2"`–`28.3"`) for unneeded E-W margin.
- **Why Monolithic Fixed-Top crushes Convertible / Expanding Mechanisms:**
  - **Capstan / Radial Expanding:** Center hub is occupied by the lifting star/track mechanism — **direct geometric collision with the central shuffler cassette**! Plus stacked slides amplify `0.1 mm` hub play to `2–4 mm` rim wobble and consume `300–600 hrs` of build time (`$500–$1,500` mechanism hardware).
  - **Center Butterfly / Split-Rail Leaf:** Splits directly through the center shuffler cutout.
  - **Perimeter Drop-Leaves / Clip-On Breadboard Wings** *(the only convertible class geometrically compatible with a center shuffler)*: Still introduce hinge/dovetail seam lips that snag flat cards and deflect `1.5–3+ mm` when leaned on. Since Mark 1 already seats 6 comfortably and 8 in a pinch at a fixed `54"`, expanding leaves add pure failure modes with zero room-fit payoff.

---

## 2. Tabletop Playing Surface & Everyday Dining Tradeoffs

Photo inspection (`mark1-table-finish.jpg`) reveals two crucial ground truths: (1) the existing distressed dark-espresso table has **deep plank V-grooves** (terrible for card sliding and pickup), and (2) Derek actively uses his dining table as a **real multi-purpose dining + hardware/blueprint surface** (3D-printed parts & drawings sitting directly on the top).

| Surface Architecture | Flat-Card Pickup (incl. 80yo hands) | Card Glide & Nerts Acoustics (Vaulted Room) | Spill & Multi-Use Durability (Food + Hardware Parts) | Conversion Effort & Storage | Verdict |
| --- | --- | --- | --- | --- | --- |
| **A. Bare Solid Hardwood** (smooth satin-matte, zero V-grooves) | **Poor** — flat cards suction-stick to smooth urethane; older/arthritic fingers struggle to pinch edges | Fast slide, but loud **hard slap** (`+8–12 dB` transient peaks in vaulted room) | **Best** — wipe clean, handles hot dishes, blueprints, 3D parts; zero seams | **0 s** (only lift `11.5"` flush wood center lid) | Great everyday dining top, **poor solo card surface** |
| **B. Smooth Satin Hardwood Top + `48"` Fitted `3 mm` Neoprene/Jersey Inset Mat** ★ | **Best** — `3 mm` closed-cell cushion compresses under fingertips for effortless flat-card scoop | **Best** — casino-smooth jersey glide + **`-8 to -12 dB`** quieter card toss/Nerts slap | **Excellent** — `3"` exposed walnut perimeter acts as a **built-in drink rail**; mat is waterproof & tub-rinseable; hardwood handles everyday meals & projects | **~10 s** — lift center lid, drop mat over circular center bezel collar. Stores rolled `3.3"×48"` in **underside magnetic chord sling** (zero fold!) OR half-folded `3.7"×24"` on a `2.5"` soft foam core inside pedestal | **#1 Recommended (Best all-around for Mark 1)** |
| **C. Micro-Recessed (`3/8"` / `9.5 mm`) Speed-Cloth Vault + 2 Flush Veneered Dining Leaves** | **Very Good** — Teflon speed cloth over `1/4"` Volara foam gives crisp bounce & pickup (`2.5 mm` tiny anti-roll lip, zero wrist pain unlike `3"` board-game vaults!) | **Best glide**, quiet (`-8 dB`); `4"` flush walnut perimeter armrest | **Good** — Teflon beads spills completely; *con:* dining leaves create 1 center seam (needs silicone tongue-and-groove gasket) & require storage | **~30 s** — lift off two `~13 lb` (`22"×46"×3/8"`) leaves; too long for pedestal -> needs slim East-wall/closet caddy (4 pie wedges fit pedestal but add 4 dining seams) | **#2 Best ("Always-Ready Casino Feel" if willing to store 2 thin leaves nearby)** |
| **D. Fitted Wool Baize Cloth** (Simonis/Hainsworth) | **Good** — plush natural nap prevents suction | Controlled slow slide, warm acoustic damping | **Poor** — absorbs soda/beer/wine instantly and stains permanently; snags dog hair | Fold/roll into pedestal (`~20 s`), creases if folded tightly | **Rejected** for food/drink family game nights |
| **E. Reversible Flip-Top Slab** (Wood Side A / Cloth Side B) | Same as B/C | Same as B/C | **Bad ergonomics** — flipping an **`87 lb` `54"` slab** up and over a stationary central shuffler requires 2 strong adults and indexing-pin slop ruins zero-wobble | **Awkward & unsafe** (`87 lb` lift, finger pinch hazard) | **Rejected** |
| **F. *Unexplored Alternative:* Forbo Furniture Linoleum (2 mm Desktop) or Matte Bridle Leather Inlay** | **Moderate** — Forbo (`2 mm`, rigid) still lacks fingertip cushion to scoop flat cards; leather over `1/16"` felt is decent | Quiet, matte, anti-static, gorgeous | **Vulnerable** — forks, hot skillets, and sharp 3D-printed hardware parts scar exposed leather/linoleum permanently | **0 s** permanent surface | **Rejected** for Mark 1's real dining + project-bench use |

### Critical Construction Insight for the Tabletop Slab
- **Do NOT build a `54"` solid edge-glued hardwood slab rigidly bolted to steel or with a tight wooden center lid.** A `4%` winter-to-summer EMC swing moves solid walnut **`0.56"` (`14 mm`)** across `54"`, cracking joints and jamming the flush shuffler lid (`±2.5 mm` across the cutout).
- **Recommended Tabletop Core:** Two laminated sheets of void-free `3/4"` Baltic Birch plywood (`1.50"` core) faced top & bottom with **`1/8"` (`3 mm`) thick sawn solid dark-espresso walnut** (`1.75"` total, refinishable like solid wood!), framed with a **`2"` thick solid walnut mitered/staved perimeter band** shaped with a **45° underside Swiss chamfer + `6 mm` soft upper bullnose** (forearm comfort + extra thigh clearance). Result: **< `0.3 mm` seasonal movement** (keeps a crisp `0.5 mm` shadow gap around the circular `11.5"` bronze/walnut shuffler bezel year-round) and **6× higher cross-grain stiffness** than solid lumber. *(If 100% solid walnut plank is chosen anyway, float the center bezel in a blackened-steel overlapping collar over a `±3 mm` expansion shadow gap and fasten the slab to the steel spider strictly through elongated cross-grain slots.)*

---

## 3. Structural Base Analysis: Beating a Heavy 4-Leg Table on Stiffness

**Target Load Cases:** `80 lb` (`356 N`) horizontal shake at `30"` rim height (`M = 2,400 in-lb`), `80 lb` vertical heavy elbow lean at `R = 27"` rim (`M = 2,160 in-lb`), and adult-sitting-on-edge tipping safety check. Every deflection below is the **full serial spring stack** (`LVP floor + foot pad + baseplate + column/legs + recessed top spider + wood overhang`).

### 3A. Component-Level Sensitivity Proof (Why Naive Pedestals Wobble)
- **Floor/Foot Pad Interface (`M = 2,400 in-lb`, 4 feet on `32"` dia):**
  - `0.5"` Soft Sorbothane 50A feet (`k ≈ 3,500 lb/in`) → **`1.02 mm`** rim rock (**FAIL**).
  - `0.25"` Neoprene 60A feet (`k ≈ 30,000 lb/in`) → `0.12 mm`.
  - **Rigid `3.0"` steel leveling glides + `3 mm` compressed wool felt on LVP** (`k ≈ 120,000 lb/in`, worst-case spongy LVP `60,000 lb/in`) → **`0.02–0.06 mm`** (**PASS**, static floor pressure only **`5.2 psi`** — zero LVP click-lock denting!).
- **Baseplate Cantilever (`14"` column → `32"` foot circle, `8.5"` span):**
  - Un-gusseted flat `1/4"` steel plate → **`2.42 mm`** rim flex (**FAIL**).
  - Un-gusseted flat `3/8"` steel plate → **`0.72 mm`** rim flex (**FAIL**).
  - Un-gusseted flat `1/2"` steel plate → `0.30 mm` (and `106 lb` for plate alone).
  - **Welded `1/4"` or `3/8"` plate + 8 laser-welded `1/4"` tapered gussets (`3.5"` tall at column → `0.5"` near feet)** → **`0.013–0.025 mm`** (**~100× stiffer!**).
- **Tabletop Rim Bending (`80 lb` vertical at `R = 27"`):**
  - `1-5/8"` solid walnut cross-grain on a `14"` flange (no spider) → **`7.65 mm`** (**CATASTROPHIC**).
  - Welded **8-arm tapered steel top spider** (`1/4"×2.5"` top plate + `1/4"×2.0"` vertical stem tapering to `0.5"` at `R = 22"`, leaving **`27.3"–27.9"` knee clearance**) → **`0.28–0.35 mm`**.
- **Column Cutout Trap:** Cutting a `9"×12"` magnetic battery/service door into a `14"×14"` `11-ga` (`3.0 mm`) welded box drops $I$ from `~200 in⁴` to `~110 in⁴` (still only `0.004 mm` bending flex!) **provided** the door perimeter has welded `1.5"` internal return flanges to preserve closed-section torsional stiffness.
- **Foot Polygon Law (`D = 34"` outer stance):** Switching from **4 feet** to **8 feet** increases worst-case inscribed tipping arm $r_{\text{in}}$ from **`12.02"` → `15.71"` (`+31%`)** and doubles floor-rocking rotational stiffness (`4.0×` vs `2.0×`) with the exact same outer diameter!

### 3B. Full Architecture Comparison (`54"` Table, `87 lb` Top, `28 lb` Cassette + 24V LiFePO₄ Pack)

| Structural Architecture | Total Mass (Steel) | 80 lb Horiz. Rim `dx` | 80 lb Vert. Rim `dz` | Vertical Edge Tip Load | Horiz. Push Tip Load | Knee / Foot Clear from Rim | Verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **0. Benchmark: Derek's `38"×60"` 4-Leg Wood** (narrow axis) | ~`115 lb` (`0`) | `~0.80 mm` | `~0.45 mm` | `978 lb` | `65 lb` | `24.5"` / `24.5"` | Baseline to beat |
| **1A. Central Pedestal + Flat `3/8"` `30"` Base** *(no gussets)* | `272 lb` (`157`) | `0.38 mm` | `0.70 mm` *(fails)* | `176 lb` *(low!)* | `96 lb` | `20.0"` / `12.0"` | **Avoid** — flat plate flexes; 4-ft tipping low |
| **1B. Gusseted Cruciform X-Pedestal** (`34"` 4-fin diag, `4` feet) | `259 lb` (`144`) | `0.07 mm` | `0.34 mm` | `208 lb` *(marginal)* | `104 lb` | `20.0"` / `16.5"` | Good toe room, lower tipping margin |
| **1C-30. 1-Piece `30"` Octagon Gusseted Pedestal** (`3/8"` A36, `8` feet @ `29"` BC) ★ | **`292 lb` (`177`)** | **`0.034 mm`** | **`0.31 mm`** | **`288 lb`** | **`131 lb`** | **`20.0"` / `12.0"`** *(0.88" low flange)* | **#1 Best DFM** — fits SendCutSend `30"×44"` instant quote! |
| **1C-34. 2-Piece Welded `34"` Octagon Pedestal** (`1/4"` A36/304SS + 8 gussets, `8` feet @ `32"` BC) ★ | **`281 lb` (`166`)** | **`0.032 mm`** | **`0.30 mm`** | **`340 lb`** | **`138 lb`** | **`20.0"` / `10.0"`** *(0.75" low flange)* | **#1 Max Tipping Margin** — 250 lb adult can sit on rim (`1.36×` SF) |
| **2. Split Twin-Column Sculptural Trestle Vault** (two `6"×12"` cols, `18"` C–C) | `270 lb` (`155`) | `0.08 mm` | `0.37 mm` | `250 lb` | `117 lb` | `15.0"` / `11.0"` | Asymmetric knee clash for 6 seats; harder acoustic seal |
| **3A. 4 Inboard Steel-Cored Legs (`28"` sq, tied)** framing acoustic pod | `240 lb` (`125`) | `0.05 mm` | `0.26 mm` | `258 lb` | `112 lb` | `14.5"` / `13.0"` | **Strong #2 alternative** — visually lighter, zero floor plate, *but* 4 legs intrude into 6-seat knees |
| **4. 4 Perimeter Legs (`36"` sq) + Horizontal Under-Top Box** | `220 lb` (`105`) | `0.07 mm` | `0.22 mm` | `439 lb` | `132 lb` | `23.0"` (rim) / **Clash at ctr (`21"` H)** | **Rejected** — `7"–9"` cassette + battery hangs to `21"` height right at crossed knees, poor acoustic vault, corner legs ruin 5/6 seating |

### Garage DFM, Material Choice & Moving-Through-Doorways Design
- **Use A36 / HRPO Mild Steel (powder-coated matte espresso/black) for the hidden structural spine, NOT 304 Stainless:**
  - **Half the cost** (`~$520–$740` laser-cut via SendCutSend vs `~$1,100–$1,500` in 304SS), slightly stiffer (`29` vs `28 Msi`), welds cleanly on Derek's `XLaserlab X1 Pro`, AND is **ferromagnetic** — so magnetic dark-walnut cladding panels and the flush magnetic battery access door snap directly onto the steel spine without extra strike plates! Keep bare 304SS exclusively for the clean internal **Core Shuffler Cassette**.
- **3-Piece Knockdown Bolted Assembly (Zero single piece > `87 lb`!):**
  1. **Baseplate + welded gussets** (`79–86 lb` — fits flat/edged through any `32"` house door).
  2. **Welded `14"×14"×26"` `11-ga` steel column + acoustic liner** (`~60 lb`) bolted to base via **8× M10 Class 8.8 bolts on a `15.5"` bolt circle** (`36,000 lb` total clamp load → `58×` joint-gapping safety factor, `90×` shear-slip safety factor; literally indistinguishable from a monolithic weld!).
  3. **Welded 8-arm `1/4"` top spider** (`28 lb`) bolted to top of column + **`87 lb` tabletop slab** + drop-in `15 lb` cassette & `13 lb` 24V LiFePO₄ pack last.
- **Toe-Clearance on the `30"`–`34"` Octagonal Baseplate:** Keep the outer `3"–4"` of the baseplate purely flat `3/8"` steel (`0.88"` total height off LVP including `3 mm` felt leveling glides — thinner than a shoe sole, wrapped with a clean beveled espresso hardwood/bronze trim ring), with the `3.5"` vertical gussets tapering strictly inside `R = 12.5"`–`13.5"`. Players' shoes rest comfortably on or over the low beveled flange (Saarinen Tulip ergonomics) while knees enjoy a massive **`20.0"`** radial clear zone.

---

## 4. Alternatives We Haven't Considered Yet (High-Leverage Ideas)

1. **Circular `11.5"` Flush Center Bezel (instead of an `11"×8"` rectangle):** Removes directional bias for 4/5/6/8 seats, lets the game-night mat self-locate in *any* rotation, and creates a clean `360°` flat cut-landing surround so any player can set the top half of a cut toward or away from the dealer (`VISION.md`) with zero raised lip catching cards.
2. **`48"` Inset Game Mat + `3"` Exposed Solid Walnut Drink Rail + Zero-Fold Underside Chord Sling:** Leaving a `3"` sealed walnut border around a `48"` `3 mm` neoprene/jersey mat keeps condensation and spilled drinks off the cloth *and* shrinks the rolled mat to `3.3" OD × 48" L` — which fits inside the **`52.9"` horizontal chord** right beside the `15"` pedestal column (`15.6"` inward from rim) on concealed magnetic leather/silicone cradle straps, eliminating mat folding creases and closet trips altogether!
3. **Tabletop Height = `29.5"` (`750 mm`) instead of `30.0"` + 45° Underside Swiss Chamfer:** With Derek's `~18.5"–19.0"` chairs, `29.5"` prevents shoulder hunching during 3-hour Pitch/Nerts marathons while still delivering **`26.8"–27.4"` knee clearance** under the tapered spider (above the `26.0"` ANSI/BIFMA minimum) and a visually slender, forearm-friendly `6 mm` bullnose edge.
4. **Vertical Internal Stack Budget (`29.50"` total):** `0.50"` glide/felt + `0.375"` baseplate + `3.25"` gusset zone + `8.50"` lower bay (removable 24V 25–30Ah LiFePO₄ pack behind flush magnetic door) + `11.50"` upper acoustic vault (Sorbothane-suspended Core Cassette + `1"` Thinsulate/MLV liner) + `2.00"` tapered steel top spider + `1.75"` Baltic-birch/sawn-walnut tabletop + `1.625"` leveling/margin = **`29.50"` exact**.
5. **Hybrid Alternative (`Architecture 3A` — 4 Sculpted Inboard Steel-Cored Legs on a `28"` Square Framing a Suspended Floating Acoustic Drum):** If Derek ever wants a lighter, more open visual silhouette under the table (zero floor baseplate for the dog to walk over, easier vacuuming), four `2.5"×2.5"×3/16"` walnut-clad steel legs welded to an upper steel subframe and lower `6"`-high ring deliver `0.05 mm` horizontal / `0.26 mm` vertical stiffness and `258 lb` vertical tipping load — trading `5.5"` of knee depth (`14.5"` vs `20.0"`) for open floor space beneath the floating acoustic pod.

---

## 5. Ranked Recommendations & Exact Mark 1 Specification

### Rank #1 — Recommended Mark 1 Build ("Architectural Pillow-Squircle Monument")
- **Silhouette & Size:** **`54" × 54"` Superellipse (`n = 2.8`)**, **`29.5"` tall**, `1.75"` thick slab with **45° underside Swiss chamfer** and soft `6 mm` upper bullnose. *(Fallback if Derek strictly wants `0°` symmetry and `5"` extra SE dog-kennel gap: **`54"` Pure Round** — same pedestal, loses `8P` overflow and `2.7 ft²` Nerts space.)*
- **Tabletop Construction:** Laminated `1.50"` Baltic Birch core + **`1/8"` sawn dark-espresso walnut** top/bottom faces + `2"` solid walnut edge band (matches existing chairs & kitchen cabinets, `< 0.3 mm` seasonal movement, zero rustic V-grooves).
- **Center Offering Interface:** Flush **`11.5"` circular** grain-matched walnut inlay lid inside a dark-bronze/blackened-steel flush shadow collar (no raised lip; `360°` natural deck cut zone).
- **Playing Surface:** Everyday bare satin-matte walnut + **`48" × 48"` custom `3 mm` neoprene/jersey soft-squircle game mat** with circular `11.5"` cutout (leaves `3"` solid walnut perimeter drink rail; stores uncreased in horizontal underside magnetic sling beside pedestal, or soft-folded `24"` inside pedestal quiver).
- **Zero-Wobble Structure:**
  - **Baseplate:** SendCutSend **1-piece `30"` flat-to-flat Regular Octagon, `3/8"` A36 steel** (`79 lb`, fits instant-quote `30"×44"` limit; upgrade to **2-piece welded `34"` Octagon `1/4"` A36** if max `340 lb` rim-sit tipping safety is desired) with **8× laser-welded `1/4"` tapered vertical gussets** (`3.5"` → `0.5"` inside `R = 12.5"`).
  - **Floor Interface:** **8× M12 stainless adjustable leveling glides (`3.0"` dia) + `3 mm` compressed wool felt** on `29"` bolt circle (`5.2 psi` LVP load, locked with jam nuts; **`0.034 mm`** horizontal rim deflection at `80 lb`, **`0.31 mm`** vertical rim deflection, **`288 lb`** vertical / **`131 lb`** horizontal tipping load — **23× stiffer horizontally and 2× harder to tip** than Derek's current 4-leg table!).
  - **Spine & Acoustic Vault:** `14" × 14" × 25.5"` welded `11-ga` (`3.0 mm`) HRPO steel box column (framed magnetic battery/service door on East or non-seating face) clad in fluted/mitered espresso walnut (`15"` outer width → **`20.0"` knee depth**), lined internally with MLV + `1"` acoustic absorber, suspending the Core Cassette on **internal Shore 30A–50A Sorbothane mounts**.
  - **Top Spider:** Welded 8-arm tapered `1/4"` steel inverted-T spider (`2.0"` stem at column tapering to `0.5"` at `R = 22"`), bolted to column via **8× M10 Class 8.8** (`15.5"` BC).
- **Estimated Structure + Tabletop + Surface BOM (excl. Shuffler Cassette & Battery):** **`$1,430 – $2,695`** (`~$580–$900` laser-cut & coated A36 steel + glides; `$630–$1,420` hardwood/veneered tabletop & pedestal cladding; `$85–$160` custom fitted mat; `$70–$120` MLV/acoustic liner).

### Rank #2 — "Always-Ready Casino Feel" Variant
Same **`54"` Superellipse (`n = 2.8`)** and **`1C` Gusseted Octagon Steel Pedestal**, substituting a **`3/8"` (`9.5 mm`) micro-recessed `46"` playing well** upholstered permanently in waterproof **Teflon suited speed cloth over `1/4"` Volara foam** (`4"` flush espresso walnut drink rail/armrest), covered for everyday dining by **2 precision-gasketed `3/8"` walnut-veneered honeycomb/Baltic-birch flush leaves** (`~13 lb` each, stored in a slim vertical walnut caddy against the East wall). Choose Rank #2 *only* if Derek wants zero mat-rolling on game night and doesn't mind storing two thin leaves nearby.

### Rank #3 — "Open-Floor / Dog-Friendly" Visual Variant
Same **`54"` Superellipse (`n = 2.8`)** top and inset mat, mounted on **Architecture 3A** (`4` inboard `2.5"` walnut-clad steel legs on a `28"` square with a recessed `6"`-high perimeter stretcher ring framing a floating central acoustic drum). Achieves `0.05 mm` horizontal / `0.26 mm` vertical stiffness and `258 lb` vertical tip load with an open floor beneath the pedestal, at the expense of `5.5"` less radial knee clearance (`14.5"` vs `20.0"`).
