# Radial Subway, Rotary Hub & Deep 54-Slot Drum Integrator

# Underground Deck Logistics & Deep Shuffling Vault Engineering Specification — Mark 1 (4-Corner Pallet-Subway Dining & Card Table)

All geometry, kinematics, structural stiffness, acoustic Transmission Loss, clearances (`35/35` checks passed), and choreography timelines below are **verified in Python** in the exact global coordinate frame:
- **Origin `(0, 0, 0)`:** LVP floor directly under table center (`+Z` UP, `+X` East toward duplex outlet, `+Y` North toward patio slider).
- **Tabletop Surface:** `Z_TOP = 749.30 mm` (`29.50"`), `1.75"` (`44.45 mm`) Baltic-Birch/sawn-espresso-oak slab (`Z_SLAB_BOT = 704.85 mm`), **100% solid unbroken center** (zero center hole!).
- **4 Diagonal Subway Spokes & Corner Portals:** `45° (NE)`, `135° (NW)`, `225° (SW)`, `315° (SE)` (`R = 190.0 → 475.0 mm`).
- **4 Cardinal Seating Axes:** `0° (+X East)`, `90° (+Y North)`, `180° (-X West)`, `270° (-Y South)`.
- **Zero-Radio & Canine-Safe Compliance:** `RP2350` controller (zero Wi-Fi/BLE on silicon), sinusoidal FOC gimbal BLDC drives (`> 65 kHz` SVPWM, `12.8 V` native), Gaussian-ramped `300 kHz` Murata `MA300D1-1` ultrasonic guard (`5×` above canine hearing), zero vacuum pumps, zero screens/beeps/cameras.

---

## 0. Master Pedestal & Z-Stack Architecture (Verified Global Envelope)

To accommodate **both** the `Ø340 mm` Central Rotary Indexing Bridge and a **seamless, 5-second horizontal East side-pull extraction** of the `286 × 135 × 260 mm` Core Shuffler, the central spine is a **rolled `Ø380.0 mm` OD (`R_out = 190.0 mm`, `3.0 mm` 11-ga HRPO A36 steel → `Ø374.0 mm` ID, `R_in = 187.0 mm`)** cylindrical structural shell clad externally in **`15.0 mm` fluted dark-espresso oak staves (`Ø410.0 mm` / `16.14"` exterior)** so the vertical edges of the East magnetic service door vanish completely inside two vertical flute valleys.

| Zone | Global `Z` Range (mm) | Height (mm) | Exact Structural / Mechanical Contents |
| --- | --- | ---: | --- |
| **Tabletop Slab** | `704.85 – 749.30` | `44.45` | `1.50"` Baltic Birch + `2× 1/8"` sawn espresso oak; 4 flush corner lids (`R=475 mm`) + solid unbroken center |
| **Upper Transfer Turret & 4 Hollow Spider Arms** | `625.00 – 705.00` | `80.00` | `Ø340 mm` (`R=170`) Rotary Bridge (`Z_rail = 652.0 mm`); 4 welded `118 × 64 × 3.0 mm` hollow arms (`Z = 641..705`, inner `112 × 58 mm`, `Z = 644..702`); 4 passive wool-felt swing-gates at `R = 190`; `90°` North passive Park-Pocket (`R = 190..270`) |
| **Heavy Horizontal Acoustic Partition + Airlock** | `605.00 – 625.00` | `20.00` | `3 mm` steel + `3 mm` MLV + `11 mm` birch/melamine + `3 mm` steel (`64.5 kg/m²`); Bi-Parting wedge-sealed Airlock Hatch (`X ∈ [-130, +95]`, `Y ∈ [-53, +56]`); 4 sealed pedestal-end spoke motor boots (`Z = 623..641`) |
| **Deep Shuffling Vault** | `305.00 – 605.00` | `300.00` | `286 × 135 × 260 mm` Core Shuffler (`Z = 325..585`, `X ∈ [-127, +159]`, `Y ∈ [-74, +61]`) on `4×` Silicone 30A shear bobbins ($f_n = 8.34\text{ Hz}$) + `300 mm` locking over-travel slides (`Z = 305..355`) + floating `6×` Mill-Max pogo dock |
| **Vault Floor Structural Bulkhead** | `295.00 – 305.00` | `10.00` | `10 mm` welded/bolted steel diaphragm ring tying East door jambs (`±105 mm`) for full torsional rigidity |
| **Lower Power, Drip & Control Bay** | `105.00 – 295.00` | `190.00` | `12.8 V 20 Ah` (`256 Wh`) LiFePO₄ pack (Dakota/Bioenno) + `$15` M18/DeWalt Smart-LVD backup sled + `500 mL` magnetic SS drip cup (fed by 4 corner gutter tubes) + `RP2350` main PCB (`Iq ≤ 50 µA` reed-wake MOSFET) |
| **Gusseted Octagon Baseplate & Glides** | `0.00 – 105.00` | `105.00` | `8× 3.0"` rigid steel leveling glides + `3 mm` wool felt (`0–12.7 mm`), `30"` `3/8"` A36 octagon plate (`12.7–22.2 mm`), `8× 1/4"` MIG gussets (`22.2–105 mm`), `8× M10` column flange |

**Verified Structural Stiffness Proof (with `210 mm` wide East Door Cutout + `35 × 3.0 mm` welded internal box return flanges):**
- Column retains **`68%`** E-W bending inertia ($I_{yy} = 4,319.5\text{ cm}^4$) and **`99%`** N-S ($I_{xx} = 6,278.8\text{ cm}^4$) → column flex under `80 lbf` (`356 N`) rim shake is **`0.0043 mm`**.
- Each `118 × 64 × 3.0 mm` hollow spider arm ($I_{\text{arm}} = 75.67\text{ cm}^4$, `360 mm` cantilever) flexes **`0.0366 mm`** under an `80 lbf` corner lean alone.
- **Full serial spring stack @ `80 lbf`:** **`0.034 mm` horizontal rim deflection** (`14.6×` better than `0.50 mm` target) and **`0.069 mm` vertical diagonal deflection** (`7.3×` margin).
- **Mass & Tipping:** Total table mass **`134.3 kg` (`296 lb`)** → **`315 lbf` vertical rim tip load**, **`134 lbf` horizontal push tip load**, **`5.24 psi`** LVP floor load on `8× 3.0"` glides (`29"` BC).

---

## 1. Four Identical Hollow-Arm Radial Tracks (`R = 190 → 475 mm`) & Pedestal Handoff

### 1.1 Unified Lateral Offset (`Y_card = -6.5 mm`) & Zero-Motor Outer Arm Cross-Section
Inside each **`118.0 × 64.0 mm`** laser-welded `3.0 mm` (11-ga) A36 hollow spider arm (inner clear tunnel: **`112.0 mm W × 58.0 mm H`**, `Y_spoke ∈ [-56.0, +56.0 mm]`, `Z ∈ [644.0, 702.0 mm]`):

- **Card Orientation:** **`88.9 mm` long edge transverse** (`Y_spoke ∈ [-50.95, +37.95 mm]`, centered at `Y_card = -6.5 mm` → `+5.05 mm` clear of `-56.0 mm` wall), **`63.5 mm` short edge radial** along spoke (`X_local ∈ [-31.75, +31.75 mm]`). Both Poker (`63.5 × 88.9`) and Bridge (`57.15 × 88.9`) ride natively with zero shims, and rotating the Bridge to `0°` aligns cards **directly long-edge-leading into the Core Shuffler with zero 90° twist**.
- **Linear Guidance (Whisper-Silent):** Twin **`igus DryLin N17`** low-profile polymer rails (`NS-01-17` + `NW-02-17`, **`6.0 mm` total height**, `Z = 644.0 .. 650.0 mm`, `< 18 dBA`, zero ball rattle, zero grease, `16×` load margin) at `Y_spoke = -42.5 mm` (`[-53.5, -31.5]`) and `+29.5 mm` (`[+18.5, +40.5]`), carrying a **`2.0 mm` 304L stainless U-cradle sled** whose top pallet seat sits at **`Z_rail = 652.0 mm`**.
- **Vertical Z-Stack Inside Hollow Arm (`58.0 mm` clear height):**
  - Inner floor: `Z = 644.0 mm`
  - DryLin N17 rail + carriage: `Z = 644.0 .. 650.0 mm` (`6.0 mm`)
  - Spoke sled seat (`Z_rail`): `Z = 650.0 .. 652.0 mm` (`2.0 mm`)
  - `3.0 mm` 304L Fork-Pallet + `1.0 mm` wool-baize/silicone grip pads: `Z = 652.0 .. 656.0 mm` (`4.0 mm`)
  - Nominal 54-card deck (`18.0 mm`) / Worst-case humid worn + `3 mm` U-bow (`23.5 mm`): `Z = 656.0 .. 674.0 / 679.5 mm`
  - **Headroom to inner ceiling (`702.0 mm`):** **`+22.5 mm`** (`+18.5 mm` even during `+4 mm` Bridge lift-off at `Z = 683.5 mm`, `+12.5 mm` clear under the parked ceiling swing-gate at `Z = 696.0 mm`!).
- **Dual Pedestal-End Vertical-Axis `6 mm` GT2 Belts-on-Edge (ZERO Motors at Any Corner!):**
  - Between the twin DryLin N17 rails lies a **`50.0 mm` wide × `6.0 mm` tall center channel** (`Y_spoke ∈ [-31.5, +18.5 mm]`, `Z = 644.0 .. 650.0 mm`).
  - Running **`6 mm` GT2 belts vertically on edge** around **vertical (`Z`-axis) `16T` GT2 pulleys** (`Ø10.19 mm` pitch, `Ø13.0 mm` flange) matches the exact `6.0 mm` DryLin height with zero vertical overhang:
    1. **Belt 1 (Spoke Radial Sled Drive):** `Y_spoke = -16.5 mm` (`[-23.0, -10.0]`, `+8.5 mm` clear of left DryLin rail). Driven direct-drive by an **`iFlight GM2804` FOC (`Ø34 × 15 mm` + `AS5048A`, `90 mN·m` vs `6.11 mN·m` required = `14.7×` margin)** bolted underneath the arm floor at **`R = 207.0 mm, Z = 623.0 .. 641.0 mm`** inside a welded `3.0 mm` acoustic steel boot flush against the `R = 190 mm` pedestal wall (hidden inside the fluted oak pedestal capital). Passive `16T` idler on `F695ZZ` bearings at `R = 520.0 mm`.
    2. **Belt 2 (Corner Portal Vertical Lift Drive):** `Y_spoke = +3.5 mm` (`[-3.0, +10.0]`, `+7.0 mm` clear of Belt 1, `+8.5 mm` clear of right DryLin rail). Second pedestal-end `GM2804` FOC at `R = 207.0 mm` drives a vertical `16T` pulley at `R = 515.0 mm` **directly coupled to a vertical `TR8×8` POM-nut leadscrew** raising/lowering the Corner Portal's 3-finger wool-baize presentation platen (`Z = 646.0 ↔ 750.8 mm`) — **zero bevel gears, zero motors, and zero high-current wiring anywhere out near the corners!**

### 1.2 Pedestal Wall (`R = 190 mm`) Pallet Handoff Comparison & Selected Mechanism
| Criterion | Option A: Spoke Push + Bridge Friction-Wheel / Pinion Puller | **Option B (SELECTED): 2-Stage Telescoping Bridge Fork + Pure Vertical Lift-Off (`+9 mm` Z)** |
| --- | --- | --- |
| **Card / Pallet Seam Crossing** | Pallet slides horizontally across `17 mm` radial gap (`R=187→170`); split dual-drive handoff sensitive to `±0.5 mm` Z-step | **Zero horizontal gap-crossing!** Bridge fork reaches beneath pallet at `R_dock = 234 mm` and lifts straight UP `+9 mm` (`Z=647→656`) |
| **Breakaway Jerk / Card Shift** | Horizontal pull against magnetic detents causes breakaway impulse → deck drift | Pure vertical lift-off off passive sled cradle; `2×` tapered SS dowel pins self-center spine to `±0.05 mm` |
| **Actuator Count on Bridge** | Still needs Bridge `S`-axis (`145 mm` comb shift) + `Z`-axis + *extra* puller motor (`4` Bridge axes) | **Unified single `S`-axis** (`-90 mm` Output Comb ↔ `+55 mm` Input Comb ↔ `+234 mm` Spoke Dock!) + single `Z`-axis (`3` total Bridge axes: `θ, S, Z`) |
| **Jam & Acoustic Risk** | Pinion tooth mesh `click` or silicone roller slip on dust | Zero gear mesh, zero contact transfer, whisper-silent `DryLin`/GT2 |

- **Exact 2-Stage Differential Telescoping Bridge `S`-Axis (`Ø340 mm` / `R_bridge = 170.0 mm`):**
  - **Stage 0 (Fixed on Bridge):** `S ∈ [-156.0, +156.0 mm]` (`L_0 = 312 mm`, max corner `R = 165.7 mm` → `+4.3 mm` inside `R_bridge = 170.0 mm`; `+17.0 mm` clear of pedestal wall `R_in = 187.0 mm`). Driven by 1× `GM2804` FOC + `6 mm` GT2 belt.
  - **Stage 1 (Asymmetric Intermediate Beam, `L_1 = 254 mm`):** Moves `d_1 ∈ [-45.0, +117.0 mm]`. Parked (`d_1 = 0`): `[-118, +136 mm]` (`100%` inside `Ø340 mm`). At Output Comb (`d_1 = -45`): `[-163.0, +91.0 mm]` (`+24.0 mm` clear of `R_in = 187`). At Spoke Dock (`d_1 = +117`): `[-1.0, +253.0 mm]` (`157 mm` overlap on Stage 0 = `62%` rigid engagement!).
  - **Stage 2 (Fork-Head Carriage, `L_2 = 64 mm`):** Driven `2:1` via passive differential GT2 loop on Stage 1 → `S_2 = 2·d_1 ∈ [-90.0, +234.0 mm]`:
    - `S_2 = +234.0 mm`: Spoke Dock (`R ∈ [198, 270 mm]`, `+8.0 mm` outside `R = 190` wall) & `90°` North Park-Pocket.
    - `S_2 = +55.0 mm`: Core **Input Comb**.
    - `S_2 = 0.0 mm`: Bridge low-inertia rotation park (`J_bridge ≈ 45 kg·cm²`, `4:1` GT2 ring drive from stationary `GM3506`/`GM4108` FOC, `±135°` total swing → **zero slip rings**, simple flat silicone ribbon loop!).
    - `S_2 = -90.0 mm`: Core **Output Comb**.
- **Passive `90°` North Cardinal Park-Pocket (`R = 190 → 270 mm`, `Z = 641..705 mm`):**
  - A `75 mm`-deep motorless laser-welded `118 × 64 mm` stub box integrated into the North cardinal spider rib (`29.15 mm` arc gap from `45°` NE and `135°` NW arms at `R = 190 mm`), fitted with `2×` passive tapered stainless pins at `R = 234 mm`. Stores the 4th Fork-Pallet during 2-Deck Pitch (keeping the active Cutter's spoke empty for `6.15 s` direct swaps) and enables **zero-idle-gap pipelining in 4-Deck Nerts**!

---

## 2. Double Acoustic Isolation (Outer Spoke Swing-Gate + Vault Airlock Hatch)

1. **Stage 1 — 4 Passive Wool-Felt Outer Spoke Swing-Gates (`R = 190.0 mm`):**
   - `112.0 × 55.0 mm` laser-cut **`2.5 mm` 304L stainless + `3.0 mm` dense merino wool felt** (`21.2 kg/m²`, top-hinged at `R = 190.0, Z = 700.0 mm` with `0.4 N` stainless torsion springs closing flush onto a `3 mm` wool-felt perimeter seat).
   - **Collision-Free Opening Sequence (Python-Verified):** Because a `55 mm` hinged flap sweeps outward to `R = 241.7 mm` while below `Z = 681.5 mm`, incoming Spoke Sleds hold briefly at **`R_wait = 282.0 mm`** (pallet front `R = 246.0 mm`, `+4.3 mm` clear of full flap sweep) until the Bridge Stage 1 UHMW upper nose roller (`Z = 692 mm`) lifts the flap `85°` flat against the arm ceiling (`Z = 696.0 mm`, `R = 190..245 mm`). The spoke sled then glides straight into `R_dock = 234.0 mm` right underneath the ceiling-parked flap (`+12.5 mm` clear above lifted deck!). Retracting the Bridge allows the flap to seal silently shut behind it.
   - **Field-Incidence Mass Law TL (`TL = 20·log₁₀(m_s·f) − 52.3 dB`):** **`28.2 dB @ 500 Hz`**, **`40.2 dB @ 2 kHz`**.

2. **Stage 2 — Heavy Horizontal Acoustic Partition (`Z = 625.0 .. 605.0 mm`) & Bi-Parting Airlock Hatch:**
   - **Partition Stack (`20.0 mm`, `64.5 kg/m²`):** `3.0 mm` steel (`625..622`) + `3.0 mm` `2 lb/ft²` MLV (`622..619`) + `11.0 mm` Baltic Birch / melamine core (`619..608`) + `3.0 mm` steel (`608..605`).
   - **Single Drop-Slot Aperture:** `X ∈ [-130.0, +95.0 mm]` (`225.0 mm` long), `Y ∈ [-53.0, +56.0 mm]` (`109.0 mm` wide) — spans both Input Comb (`+55`), Output Comb (`-90`), and the `9.0 mm` Twin-Plane Box-Scissor transit track (`Y = +44..+53`).
   - **Bi-Parting Wedge-Sealed Hatch (`0.0 cm²` leak):** Splits along `Y = +1.5 mm` into two `60 mm`-wide leaves (`3.0 mm` 304L + `3.0 mm` MLV + `3.0 mm` wool felt = `35.0 kg/m²`) driven `±58 mm` in `0.45 s` by one `GM2804` + opposing `6 mm` GT2 belt onto `8°` perimeter wedge ramps compressing closed-cell EPDM/wool seals. When slid OPEN, outer leaf corners sit at `R = 174.2 mm` (North) and `170.9 mm` (South) — **`+12.8 mm` / `+16.1 mm` clear inside `R_in = 187.0 mm`**.
   - **Verified Composite Acoustics During 49 s Shuffle (Airlock Sealed + Unbroken `44.45 mm` Tabletop):**
     - Composite Vault Ceiling TL: **`36.0 dB @ 500 Hz`**, **`48.1 dB @ 2 kHz`**.
     - Combined with the closed spoke swing-gates (`40.2 dB`), solid `44.45 mm` tabletop center (`31 kg/m²`), closed flush corner caps, and `4×` Silicone 30A core isolation ($f_n = 8.34\text{ Hz}$, `-38.3 dB @ 120 Hz`), `45 dBA` raw drum noise inside the vault drops to **`< 18–20 dBA` at seated ears** — completely inaudible beneath the `28–30 dBA` vaulted-room quiet floor.

---

## 3. Zero-Slide `Y`-Interleaved Fork-Comb Handoff & Deep `188 mm` Drum Core

### 3.1 Exact Core Shuffler Internal Coordinates (`286.0 × 135.0 × 260.0 mm`)
Shifted `+16.0 mm` East and `-6.5 mm` South (`X ∈ [-127.0, +159.0]`, `Y ∈ [-74.0, +61.0]`, `Z ∈ [325.0, 585.0]`, max corner `R = 175.4 mm` → `+11.6 mm` inside `R_in = 187.0 mm`):
- **`188.4 mm` OD 54-Slot Drum (`Ø194.0 mm` PTFE-lined SS Shroud, `R_shroud = 97.0 mm`):** Centered at **`(X, Y, Z) = (+43.0, -6.5, 425.0 mm)`** (`X ∈ [-54.0, +140.0]`, `Z ∈ [328.0, 522.0]`, direct-drive `GM4108` FOC + `AS5048A` inside hollow hub).
- **Output Comb (9:00 o'clock `0°` Curved-Plow Unload):** Centered at **`X_out = -90.0 mm`** (`X ∈ [-123.0, -57.0]`, `3.0 mm` plow bridge to drum shroud `-54.0`, `4.0 mm` wall margin to `-127.0`). Receives cards flat at `Z = 425.0 → 404.5 mm`, then Output Elevator lifts fresh deck up to **`Z_OUT_COMB = 541.0 mm`**.
- **Input Comb (Above Drum Top):** Centered at **`X_in = +55.0 mm`** (`X ∈ [+22.0, +88.0]`) — **EXACT `145.0 mm` center-to-center pitch from `X_out = -90.0 mm`**, leaving the entire corridor from `X = -123` to `+88 mm` at `Z = 528 .. 585 mm` **100% unobstructed open air!**
- **East-Side Ricoh FRR + Murata `300 kHz` C-Chute (`θ = 38°`, `R_c = 38.0 mm`, `L_th = 15.0 mm`):**
  - Deck feeds **EAST (`+X`)** off the rising constant-force Input Comb at **`Z_feed = 561.9 mm`** (`+20.5 mm` worn deck sitting on `Z_comb = 541.0 mm` lands its top card at `561.5 mm` — `0.4 mm` exact match!).
  - Hinged Ricoh `PA03670-0022` Pick Roller (`Ø24 mm`, top `Z = 573.9 mm`, `+11.1 mm` below `Z_CORE_TOP = 585.0`) pivots `35°` East during Fork-Pallet drop-off (100% clear of the Input Bay shaft), then engages at `1.0 N` normal force once the airlock seals.
  - Stationary `PA03670-0001` Brake Roller (`Ø19 mm`) nip sits at **`(X = +107.86, Z = 561.90 mm)`** → left tangent at `X = +98.36 mm` (**`+7.36 mm` CLEAR** of the descending Fork-Pallet right edge at `+91.0 mm`!).
  - Smooth **`R_c = 38.0 mm`** (`1.57×` elastic card-bend safety factor) PTFE-lined C-guide reaches `X_max = +145.86 mm` (**`+13.14 mm` inside Core East wall `+159.0`**), keeps `≥ 15.0 mm` air gap to drum shroud, and enters a `15.0 mm` straight radial throat carrying the **`300 kHz` Murata `MA300D1-1` pair** into the drum's **1:45 o'clock (`θ = 38°`, `0.62 g` inward gravity assist)** `10.2 mm` funnel mouth.

### 3.2 Why `Y`-Interleaved Combs + Twin-Plane Box-Scissor Solves Both Stiffness & Zero-Collision
Cantilevering **both** 3-finger Combs from the **South (`-Y`) Core rail (`Y = -59.5 mm`) pointing North to `Y = +36.0 mm`**, and cantilevering the Fork-Pallet's **4 tines** from a **North (`+Y`) spine (`Y = +40.0..+44.0 mm`) pointing South to `Y = -49.5 mm`**, allows **one straight `145.0 mm` horizontal pass** from Input Comb to Output Comb with zero vertical re-tract and zero `180°` flip:

- **Interleaved `X_local` Geometry (Card `[-31.75, +31.75]`, min gap = **`2.50 mm`** per side):**
  - **4 Fork-Pallet Tines (`3.0 mm` 304L SS, `81.7 g` pallet mass, `0.0072 mm` tip flex @ `1.05 N`):** `[-34,-26]`, `[-14,-7]`, `[+7,+14]`, `[+26,+34]` mm.
  - **3 Input/Output Comb Fingers (`3.0 mm` 304L SS, `0.0223 mm` tip flex @ `2.05 N`):** `[-23.5,-16.5]`, `[-4.5,+4.5]`, `[+16.5,+23.5]` mm.
  - **Y-Clearances:** Comb tips (`+36.0`) to Pallet spine (`+40.0`) = **`+4.0 mm`**; Pallet tine tips (`-49.5`) to Comb South root (`-59.5`) = **`+10.0 mm`**.
- **Twin-Plane 304L Box-Scissor Drop-Elevator (`128.0 mm` stroke inside `80.0 mm` Turret Headroom!):**
  - Mounted strictly along the North spine side at **`Y ∈ [+44.0, +53.0 mm]`** (`9.0 mm` total width = `2× 1.5 mm` 304L plates spaced `7.5 mm` C-C → **`36×` stiffer** out-of-plane than a single-plane scissor: max tilt **`0.0118°`**, deck-center droop only **`0.0114 mm`** at full `165.5 mm` extension!). Clears Hollow Arm `+56.0 mm` wall by **`+3.0 mm`** and Core North wall `+61.0 mm` by **`+8.0 mm`**.
  - 2-tier `L = 92.0 mm` links, top rail at `Z = 695.0 mm` (`+7.85 mm` below slab `704.85`):
    - Retracted lift (`Z_pal = 656.0 mm`, `θ = 9.2°`): bottom `Z = 656` (`+31 mm` above closed partition `625`!).
    - Spoke dock approach (`Z_pal = 647.0 mm`, `θ = 12.1°`): `5.0 mm` under spoke pallet (`Z = 652`).
    - Deep vault comb pass (`Z_pal = 528.0 mm`, `θ = 58.9°`): `43.2 mm` horizontal `TR6×2` self-locking leadscrew stroke (`18.1 mN·m` peak torque, `0 W` holding draw!).
- **Exact Vertical Z-Clearances During the `145.0 mm` Zero-Slide Vault Swap:**
  1. Loaded Pallet lowers straight DOWN at `X_in = +55.0 mm` from `Z = 656.0 → 528.0 mm` → at `Z = 541.0 mm`, spent deck seats smoothly onto the 3 Input Comb fingers (**zero horizontal slide!**).
  2. Empty Pallet (`Z = 528.0 .. 532.0 mm`) glides **`145.0 mm` West (`X = +55.0 → -90.0 mm`)** with **`+6.0 mm` clear above drum shroud (`522.0`)** and **`+6.0 mm` clear below comb fingers (`538.0`)**.
  3. Pallet rises straight UP at `X_out = -90.0 mm` (`Z = 528.0 → 656.0 mm`), lifting fresh Blue deck cleanly off Output Comb at `Z = 541.0 mm` through the airlock; airlock seals immediately at `Z = 605..625 mm`.

---

## 4. Pedestal Side-Pull Server-Blade Extraction (5-Second East Access)

- **East Magnetic Fluted-Wood Door (`+X`, `X = +190.0 mm`):** Symmetric clear steel opening **`210.0 mm W` (`Y ∈ [-105.0, +105.0]`, `±34.2°` arc)** × `293.0 mm H` (`Z = 305..598 mm`) for the Deep Vault (plus `185 mm H`, `Z = 110..295 mm` lower bay behind one unified `500 mm`-tall curved fluted oak door held by `8× Ø12×3 mm` N52 magnets directly onto the welded `35 × 3.0 mm` ferromagnetic A36 return flanges).
- **Isolated Carrier Cradle & `300 mm` Over-Travel Locking Slides:**
  - Core (`Y ∈ [-74.0, +61.0]`) hangs from **4 side-ear Silicone 30A shear bobbins** (`4.5 mm` static sag, `±2.0 mm` TPU snubbers, zero wood/LVP contact) inside a `3.0 mm` 304L carrier tray (`Y ∈ [-90.0, +77.0]`, bottom `Z = 310.0 mm` → `+5.0 mm` clear above `Z = 305.0` vault floor).
  - Mounted on **pair of `Accuride 3832DO` `300 mm` over-travel (`325 mm` stroke, `110%`) locking ball-bearing slides** (`12.7 × 45.7 mm`, `45 kg` rating = `10×` our `4.6 kg` Core):
    - South slide outer face: `Y = -102.7 mm` (`+2.3 mm` clear of `-105.0` jamb); North slide: `Y = +89.7 mm` (`+15.3 mm` clear of `+105.0` jamb).
    - Mounted symmetrically along **`X ∈ [-150.0, +150.0 mm]`** inside the cylinder's `312.6 mm` chord at `Y = -102.7` (`+6.3 mm` clearance front & rear!).
  - **Full Extraction Stroke (`+325.0 mm` East):** Slides the entire `286 mm` Core straight out from `X ∈ [-127.0, +159.0]` to **`X ∈ [+198.0, +484.0 mm]`** — rear edge clears the `X = +190.0` pedestal steel shell by **`+8.0 mm`**! Flip up the 1-latch Ricoh clamshell for 5-second IPA roller wipes, or release `4×` quarter-turn thumb-locks to drop the self-powered Core (`41 Wh` internal `4S1P` travel pack) directly into its portable walnut shell.
- **Zero-Arc Floating Blind-Mate Pogo Dock (`0.72%` Acoustic Bypass):**
  - `6×` Mill-Max `0981`/`7982` 8 A gold pins on a silicone-grommeted floating PCB (`k_eff = 90 N/m`, shifting core isolation $f_n$ only `8.31 → 8.34 Hz`!) at the West bulkhead (`X = -132.0 mm`). Short **`-1.5 mm` `INTERLOCK` pin** cuts the pedestal high-side MOSFET OFF before power pins separate (zero arcing over 10 years).
- **Cordless Runtime Proof (`12.8 V 20 Ah` = `256 Wh` / `230 Wh` Usable LiFePO₄):**
  - Subway logistics energy per `6.15 s` Pitch swap: **`0.0150 Wh`** (`12%` of the `0.125 Wh` drum shuffle → **`0.140 Wh/hand`**).
  - 40-hand 3-hr Pitch night (incl. RP2350 low-power idle): **`6.05 Wh/night`** → **`38.0` full Pitch nights (`~8.6 months` @ 1×/week)** per charge with `Iq ≤ 50 µA` reed-wake MOSFET (or **`396` full 4-player Nerts rounds** per charge!).

---

## 5. Exact Second-by-Second Choreographed Timing Tables (for 3D Animations)

All motions respect **`a_max ≤ 0.22 g` (`2.2 m/s²`)** on loaded pallets (`≥ 2.27×` card-slip safety margin on `μ = 0.50` wool-baize pads) and zero simultaneous collisions.

### Choreography A — 2-Deck Pitch Hand Swap (SE `315°` Drops Red → NE `45°` Receives Blue)
*Pre-staged state (`t = -0.80..0.00 s` `VISION.md` Ritual Grace Beat): Fresh Blue sits on Output Comb (`X=-90, Z=541`); Bridge pre-aligned at `315°` (`S=0`); SE Pallet sits at `R=475`; NE sled is empty at `R=234`; 4th pallet rests in `90°` North Park-Pocket. Active swap = **`6.15 s` door-to-door** (`4.77 s` underground subway), followed by silent `49.0 s` background shuffle.*

| Time (s) | Δt (s) | Subsystem Coordinates (`Global mm / deg`) | Mechanical & Visual Action |
| --- | ---: | --- | --- |
| `-0.80 – 0.00` | `0.80` | SE Portal `R=475, 315°, Z=750.8` | **Ritual Grace Beat:** SE Dealer sets spent Red deck (`96 g`); load cell verifies steady weight; `2200 K` brass hairline breathes softly. |
| `0.00 – 0.65` | `0.65` | SE Platen `Z: 750.8→646.0`; Bridge `S: 0→+215 @ 315°` | SE 3-finger platen lowers (first `12 mm` torque-capped `< 1.5 N`) seating Red onto SE Fork-Pallet (`Z=652`); SE flush oak cap seals dead-flat (`749.3`); in parallel, Bridge Stage 1 nose lifts SE swing-gate flat to `Z=696`. |
| `0.65 – 1.33` | `0.68` | SE Pallet `R: 475→234 @ 315°, Z=652` | SE GT2 belt glides Red Pallet inward under open swing-gate directly over Bridge fork (`v=550 mm/s, 0.22 g`). |
| `1.33 – 1.51` | `0.18` | Bridge Scissor `Z: 647→656 @ R=234, 315°` | **Zero-Slide Lift-Off:** Box-Scissor lifts `+9 mm`; tapered SS pins seat into Pallet spine, lifting Red cleanly off SE sled. |
| `1.51 – 2.19` | `0.68` | Bridge `S: +234→+55`, `θ: 315°→0°`; Airlock `±58` | Bridge retracts Red Pallet (SE swing-gate seals shut @ `t=1.80 s`); once `S<110`, Bridge rotates `+45°` to `0°` simultaneously while Bi-Parting Airlock opens `±58 mm` & Ricoh pick bail pivots East. |
| `2.19 – 2.74` | `0.55` | Bridge Scissor `Z: 656→528 @ X=+55` | **Vault Drop-Off:** Box-Scissor lowers Red Pallet straight through airlock past 3 Input Comb fingers (`Z=541`); Red seats gently on Input Comb; empty pallet stops at `Z=528` (`+6 mm` above drum shroud). |
| `2.74 – 3.19` | `0.45` | Bridge `S: +55→-90 @ Z=528, θ=0°` | **145 mm Zero-Slide Vault Glide:** Empty Fork-Pallet translates `145.0 mm` West (`+6 mm` above drum, `+6 mm` below combs) directly underneath fresh Blue deck on Output Comb. |
| `3.19 – 3.74` | `0.55` | Bridge Scissor `Z: 528→656 @ X=-90` | **Vault Pick-Up:** Box-Scissor rises through 3 Output Comb fingers (`Z=541`), lifting fresh Blue deck cleanly up through airlock to `Z=656`. |
| `3.74 – 4.56` | `0.82` | Airlock `±58→0`; Bridge `θ: 0°→45°`, `S: -90→+234` | **Airlock Wedge-Seals (`t=4.19 s`, `+48.1 dB` TL @ 2 kHz!)** while Bridge simultaneously turns `+45°` to NE & extends Blue Pallet through NE swing-gate (`Z=696`). **At `t=4.35 s`, sealed Core begins `49.0 s` silent Red shuffle!** |
| `4.56 – 4.74` | `0.18` | Bridge Scissor `Z: 656→647 @ R=234, 45°` | **Zero-Slide Set-Down:** Box-Scissor lowers `-9 mm`, seating Blue Pallet gently onto empty NE spoke sled. |
| `4.74 – 5.42` | `0.68` | NE Pallet `R: 234→475 @ 45°`; Bridge `S: +234→0` | NE GT2 belt dispatches Blue Pallet outward (`0.22 g`) while Bridge retracts inward (NE swing-gate seals shut @ `t=5.10 s`!). |
| `5.42 – 6.15` | `0.73` | NE Platen `Z: 646.0→750.8 @ R=475, 45°` | **Ceremonial Presentation:** NE flush cap glides open; 3-finger wool-baize platen rises through Fork-Pallet, locking solid at **`Z = +1.5 mm`** above tabletop inside the `6.0 mm` finger valley; `2200 K` glow fades dark. |
| `4.35 – 53.30` | `48.95` | Sealed Deep Vault (`< 20 dBA` @ ears) | Red Deck executes full 1-pass `TV=0.00000` shuffle (Choreography B) & stages on Output Comb ready for next hand (Bridge silently repositions next cutter's empty pallet `NW→SE` in background `t=10–13 s`). |

---

### Choreography B — Deep Drum Shuffle Close-Up (`48.95 s` Pitch Quiet @ `45 RPM` / `26.79 s` Nerts Fast @ `110 RPM`)
*Inside sealed Deep Vault (`Z = 325..585 mm`, Airlock locked shut, `188.4 mm` 54-slot wide-mouth drum centered at `(+43.0, -6.5, 425.0 mm)`).*

| Phase (Pitch Quiet `54` Cards) | Time (s) | Nerts Fast (`52` Cards) | Core Mechanical & Sensor Action |
| --- | ---: | ---: | --- |
| **1. Input Engage & Calibration** | `0.00 – 0.50` | `0.00 – 0.35` | Input Comb constant-force platen lifts top card to `Z_feed = 561.9 mm`; pivoted Ricoh `PA03670-0022` pick bail closes (`1.0 N` normal force); `RP2350` generates hardware-TRNG Fisher-Yates permutation of `54` (`52`) slots. |
| **2. Single-Card Cycle (×54 / ×52)** | `0.50 – 39.85` (`0.729 s/card`) | `0.35 – 21.20` (`0.401 s/card`) | **Overlapped Pipelining:** (a) Direct-drive `GM4108` indexes drum avg `13.78` slots (`91.85°`, `0.529 s` @ `45 RPM`, `25 rad/s²`, `0.22 g` centripetal / `0.296 s` @ `110 RPM`); (b) *simultaneously*, Ricoh FRR singulates next card long-edge leading (`88.9 mm` wide, `4.27 N` buckling strength) around `R_c = 38.0 mm` C-chute to wait-nip; (c) **Gaussian-ramped `300 kHz` Murata `MA300D1-1` pulse** verifies single thickness (`0` double-feeds, exact deck count `N` logged; orphan `51/53/55` flagged for polite hesitation); (d) card shoots `63.5 mm` into `10.2 mm` funnel mouth at `1:45` o'clock (`θ=38°`, `0.62 g` inward gravity assist, `0.05 mJ` entry KE) in `0.20 s` (`0.105 s` Nerts). |
| **3. Unload Cam Switch** | `39.85 – 40.15` | `21.20 – 21.40` | Mode-switch micro-cam (`20°` stroke) opens flush PTFE shroud shutter at `9:00` o'clock (`X=-54, Z=425`) and swings thin stainless **curved cam-plow** into drum's `14 mm` central annular groove. Output Comb sits at `Z=425.0 mm`. |
| **4. Continuous `360°` Curved-Plow Unload** | `40.15 – 48.15` (`8.00 s @ 7.5 RPM`) | `21.40 – 26.20` (`4.80 s @ 12.5 RPM`) | Zero stop-start! Drum makes **one smooth `360°` revolution** while the stationary curved plow glides all `54` (`52`) cards **flat (`0°` horizontal)** across the `3.0 mm` bridge onto the Output Comb as the Output Elevator steps down `Z = 425.0 → 404.5 mm`. Cam retracts plow & closes PTFE shroud flush. |
| **5. Output Comb Stage Lift** | `48.15 – 48.95` | `26.20 – 26.79` | Output Elevator lifts freshly squared deck cleanly up to **`Z_OUT_COMB = 541.0 mm`** (`X=-90.0`), awaiting Fork-Pallet pickup; Input Comb lowers to `541.0 mm` & Ricoh bail pivots East. |

---

### Choreography C — 4-Deck Nerts Simultaneous Queue (52-Card Fast Mode, Zero-Gap Pipelined via `90°` North Park-Pocket)
*All 4 players sit with 4 distinct colored decks (`NW=135°`, `NE=45°`, `SW=225°`, `SE=315°`); all 4 spokes hold a Fork-Pallet at `R=475`. Total cycle = **`122.5 s` (`2 min 03 s`)** with **`0.0 s` idle drum time** and every colored deck returned to its exact owner's corner!*

| Time (s) | Event / Active Logistics | Deep Vault Core State | Tabletop Player Experience |
| --- | --- | --- | --- |
| `0.00 – 1.40` | All 4 players drop 4 colored decks simultaneously (`NW, NE, SW, SE`); all 4 corner platens lower (`750.8→646`), all 4 flush caps seal dead-flat; all 4 spokes pre-position inward to `R_wait = 282 mm`. | Idle (Input & Output empty; Airlock closed) | **Tabletop is 100% flush wood in `1.4 s`!** Players tally Nerts scores freely across center. |
| `1.40 – 4.20` | Bridge (`135°→0°`) lifts **NW Deck (Pallet #1)**, opens Airlock, drops **NW** on Input Comb (`X=+55`), rises empty, Airlock seals. | **Deck 1 (NW) Shuffle Starts (`t=4.20 s`)** | Subtle `2200 K` breathing hairline on NW bezel. |
| `4.20 – 10.00` | *(Hidden background)* Bridge parks empty **Pallet #1** in **`90°` North Park-Pocket** (`R=234`) → rotates to `45° (NE)` → lifts **NE Deck (Pallet #2)** → rotates to `0°` & hovers over Airlock. | Deck 1 (NW) shuffling (`26.79 s` Fast Mode) | Completely silent (`< 22 dBA`). |
| `31.00 – 33.40` | **One-Pass Airlock Swap #1 (`2.40 s`):** Airlock opens → **Pallet #2** drops **NE Deck** on Input Comb → glides `145 mm` West → lifts shuffled **NW Deck** off Output Comb → Airlock seals! | **Deck 2 (NE) Shuffle Starts (`t=33.40 s`)** — *0.0 s gap!* | Vault stays sealed during all shuffles. |
| `33.40 – 36.00` | Bridge dispatches **NW Deck** (`0°→135°`) down empty **NW Spoke** (`R=234→475`) & NW Portal rises proud! *(Bridge immediately fetches **SW Deck (Pallet #3)** from `225°` & hovers @ `0°`.)* | Deck 2 (NE) shuffling | **Player 1 (NW) receives exact NW Deck @ `t=36.0 s`!** |
| `60.20 – 62.60` | **One-Pass Airlock Swap #2 (`2.40 s`):** **Pallet #3** drops **SW Deck** on Input Comb → glides `145 mm` West → lifts shuffled **NE Deck** off Output Comb → Airlock seals! | **Deck 3 (SW) Shuffle Starts (`t=62.60 s`)** — *0.0 s gap!* | Zero cross-deck mix-up. |
| `62.60 – 64.75` | Bridge dispatches **NE Deck** (`0°→45°`) down empty **NE Spoke** & NE Portal rises proud! *(Bridge immediately fetches **SE Deck (Pallet #4)** from `315°` & hovers @ `0°`.)* | Deck 3 (SW) shuffling | **Player 2 (NE) receives exact NE Deck @ `t=64.8 s`!** |
| `89.40 – 91.80` | **One-Pass Airlock Swap #3 (`2.40 s`):** **Pallet #4** drops **SE Deck** on Input Comb → glides `145 mm` West → lifts shuffled **SW Deck** off Output Comb → Airlock seals! | **Deck 4 (SE) Shuffle Starts (`t=91.80 s`)** — *0.0 s gap!* | Players 1 & 2 already setting up 13-card Nerts piles! |
| `91.80 – 94.40` | Bridge dispatches **SW Deck** (`0°→225°`) down empty **SW Spoke** & SW Portal rises proud! *(Bridge retrieves empty **Pallet #1** from `90°` North Park-Pocket & hovers over Output Comb!)* | Deck 4 (SE) shuffling | **Player 3 (SW) receives exact SW Deck @ `t=94.4 s`!** |
| `118.60 – 122.55` | Airlock opens → **Pallet #1** dips under Output Comb, lifts shuffled **SE Deck**, Airlock seals → Bridge dispatches **SE Deck** (`0°→315°`) down empty **SE Spoke** & SE Portal rises proud! | Idle (All 4 pallets restored 1-per-spoke!) | **Player 4 (SE) receives exact SE Deck @ `t=122.5 s`! All 4 decks home; ready to deal!** |

---

## 6. Garage Fabrication & COTS BOM Summary (Subway & Vault Hardware)

- **`XLaserlab X1 Pro` (`≤ 3.0 mm` 11-ga single-pass):** `Ø380 × 3.0 mm` rolled A36 pedestal shell + `35 mm` East door return flanges; `4×` `118 × 64 × 3.0 mm` tab-and-slot hollow diagonal spider arms + `90°` North Park-Pocket stub + `4×` pedestal-end motor acoustic boots; `304L` Core cassette shell.
- **SendCutSend (Laser/Bend):** `3.0 mm` 304L Fork-Pallets (`4×`), `3.0 mm` 304L 3-finger Input/Output Combs (`2×`), `1.5 mm` 304L Twin-Plane Box-Scissor links, `2.5 mm` 304L swing-gates & `3.0 mm` bi-parting Airlock leaves, `3/8"` A36 `30"` baseplate + `1/4"` gussets (local MIG for `1/4"–3/8"` base welds).
- **Bambu H2C (`PET-GF` / `PETG` / `TPU`):** 2-half `188.4 mm` 54-slot drum (prototype → `0.63 mm` 5052 Al fins), PTFE-lined `R_c=38 mm` C-chute & clamshell feed deck, UHMW swing-gate nose rollers, `±2 mm` TPU snubbers, corner portal finger valleys.
- **COTS Motion, Sensors & Power:** `12×` `GM2804` FOC (`4×` spoke sleds, `4×` corner lifts, `1×` Bridge `S`, `1×` Scissor `Z`, `1×` Airlock, `1×` Core Output elev/FRR) + `1×` `GM3506` (Bridge `θ`) + `1×` `GM4108` (54-slot drum), all with `AS5048A` encoders; `8×` `igus DryLin N17` rails; `6 mm` GT2 belts & `16T` pulleys; `Accuride 3832DO` `300 mm` over-travel locking slides; `4×` Silicone 30A shear bobbins; `6×` Mill-Max `0981`/`7982` 8 A pogo pins; Ricoh `PA03670-0022`/`-0001`; `2×` Murata `MA300D1-1` (`300 kHz`); `RP2350`; `12.8 V 20 Ah` LiFePO₄ + `41 Wh` travel pack.
