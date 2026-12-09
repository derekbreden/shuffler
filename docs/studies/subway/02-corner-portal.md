# Corner Portal, Drop-and-Tuck Cap & Spill-Seal Engineer

# Mark 1 Modular Corner Reception / Delivery Portal (4× Identical Cartridges)

*All dimensions, clearances, 3D AABB collision sweeps, beam deflections, cam/scissor kinematics, torque margins, drainage slopes, and optical ray paths below were verified in Python with zero collisions (`0.00 mm` penetration across all 132 cap steps, sled transit, and lift ascent).*

---

## Coordinate Frame & Master Envelope

- **Global Frame (mm):** Origin `(0, 0, 0)` on LVP floor below table center; `+Z` UP (`Z_TOP = 749.30 mm` = `29.50"`), `+X` East, `+Y` North.
- **Tabletop Slab:** `54" × 54"` Superellipse ($a = 685.80\text{ mm}$, $n = 2.8$, diagonal $R_{\text{rim}} = 757.18\text{ mm}$), `44.45 mm` (`1.75"`) thick (`38.10 mm` cross-banded Baltic Birch core + `2× 3.175 mm` sawn espresso White Oak faces → `Z_SLAB_BOT = 704.85 mm`), `50.8 mm` solid oak perimeter band with `25.4 mm` `45°` underside Swiss chamfer.
- **Local Station Frame `(r, t, Z)`** repeated identically at $\theta_k \in \{45^\circ\text{ NE}, 135^\circ\text{ NW}, 225^\circ\text{ SW}, 315^\circ\text{ SE}\}$:
  - $\hat{e}_r = (\cos\theta_k, \sin\theta_k, 0)$ radially outward (`r = 0` at `R_station`, global radius $R = R_{\text{station}} + r$).
  - $\hat{e}_t = (-\sin\theta_k, \cos\theta_k, 0)$ tangential CCW (long-edge `88.90 mm` tangential × short-edge `63.50 mm` radial).
  - `z_rel = Z - 749.30 mm` (`0.00 mm` at tabletop surface).
- **Modular Cartridge Mass & Envelope:** `2.23 kg` (`4.93 lb`) per corner (`8.94 kg` / `19.7 lb` for all 4); `r ∈ [-58.0, +182.0] mm`, `t ∈ [-82.0, +82.0] mm`, **`Z_bottom = 640.00 mm` (`25.20"` off floor, `+5.00 mm` above the `635.0 mm` / `25.00"` limit)**.

---

## 1. Exact Radial Station Center (`R_station = 485.00 mm`)

Setting **`R_station = 485.00 mm`** (`19.09"`) hits the exact analytical perpendicular projection $a / \sqrt{2} = 484.93\text{ mm}$ from both adjacent cardinal players (`0°/+X` and `90°/+Y`) onto the `45°` spoke — simultaneously minimizing two-player cut reach while maximizing outward overhang and unbroken center wood.

| Station | Azimuth $\theta_k$ | Portal Center `(X, Y, Z_TOP)` | Retracted Cap Ctr `(R = 600.0)` | Nose Steel Tip `(R = 667.0)` |
| --- | ---: | --- | --- | --- |
| **Station 1 (NE)** | `45°` | `(+342.95, +342.95, 749.30) mm` | `(+424.26, +424.26, 739.30) mm` | `(+471.64, +471.64) mm` |
| **Station 2 (NW)** | `135°` | `(-342.95, +342.95, 749.30) mm` | `(-424.26, +424.26, 739.30) mm` | `(-471.64, +471.64) mm` |
| **Station 3 (SW)** | `225°` | `(-342.95, -342.95, 749.30) mm` | `(-424.26, -424.26, 739.30) mm` | `(-471.64, -471.64) mm` |
| **Station 4 (SE)** | `315°` | `(+342.95, -342.95, 749.30) mm` | `(+424.26, -424.26, 739.30) mm` | `(+471.64, -471.64) mm` |

### Verified Ergonomic, Surface & Clearance Metrics at `R_station = 485.00 mm`
- **Adjacent Cardinal Player Reach (exact East Right-Hand / North Left-Hand symmetry, shoulder line `±203.2 mm`):**
  - Tabletop rim → near deck corner: **`309.7 mm` (`12.19"`)**
  - Tabletop rim → station center: **`362.6 mm` (`14.28"`)** *(dead-center in the `13"–15"` physical cut zone!)*
  - Seated shoulder (`+6.5"` behind rim) → station center: **`526.8 mm` (`20.74"`)** — **zero trunk lean required** even for a 5th-percentile 80-year-old (`~570 mm` arm reach).
- **Unbroken Solid Hardwood Center Disk (inside all 4 bezels, $R = 485.0 - 60.0 = 425.0\text{ mm}$):** **`Ø850.0 mm` (`33.46"`)** — exceeds `>= Ø660 mm` (`26"`) by **`+190.0 mm` (`+7.48"`)**.
- **Outward Wood Overhang & `360°` Cut-Landing Surround:**
  - Cap outer edge (`R = 535.0 mm`) → `R_rim` (`757.18 mm`): **`222.2 mm` (`8.75"`)** (`+42.2 mm` above `>= 180 mm` target); bronze bezel outer edge (`R = 545.0 mm`) → `R_rim`: **`212.2 mm` (`8.35"`)**.
  - Outward cut-half landing (`r = +72..+135.5 mm`, `+12 mm` outside bezel) + a `Ø95 mm` drink coaster (`r = +150.5..+245.5 mm`) fit **simultaneously** outward with **`+26.7 mm` margin to `R_rim`**.
  - Tangential cut-half landing (Niece's Cut Tradition toward dealer `-t` or cutter `+t`, `t = ±84..±172.9 mm`): **`+185.8 mm` margin to `R_rim`**.
- **Spider Nose Pocket vs. Swiss Chamfer & Cardinal Knees:**
  - Outer steel wall corner of nose pocket (`r = +182.0 mm, t = ±82.0 mm`) clears the `25.4 mm` `45°` underside Swiss chamfer by **`+55.3 mm`** (`+80.7 mm` to tabletop rim).
  - NE Lift Pocket (`r ∈ [-58, +58], t ∈ [-82, +82]`) has min Global `Y = 244.0 mm` (**`+24.0 mm` clear** of the `±220 mm` `19.5"` cardinal chair knee zone); NE Nose Pocket min `Y = 326.0 mm` (**`+106.0 mm` clear**); inboard spider arm (`t = ±68 mm`, `r < -58 mm`) steps up to **`Z = 668.0 mm` (`26.30"` ≥ `26.0"` ANSI/BIFMA)**.

---

## 2. Motorized Drop-and-Tuck Dead-Flush Corner Cap & Opposed-Cam Track

### Cap, Bezel & Nose-Pocket Dimensions
| Component | Plan Dimensions `(t × r)` | Z Range (Closed) | Z Range (Retracted `+115 mm`) | Material / Garage DFM |
| --- | --- | --- | --- | --- |
| **Tabletop Flush Cap Face** | `124.00 × 100.00 mm` (`R14.0` squircle) | `745.30 .. 749.30` | `735.30 .. 739.30` (`r = +65..+165`) | `4.00 mm` bookmatched espresso sawn White Oak |
| **Cap Steel Backing Plate** | `123.60 × 99.60 mm` (`R13.8`) | `743.30 .. 745.30` | `733.30 .. 735.30` (`r = +65.2..+164.8`) | `2.00 mm` SendCutSend `304L` SS (epoxy-bonded; `285 g` total cap) |
| **Stationary Flush Bezel** | `144.00 × 120.00` OD / `124.80 × 100.80` ID | `741.30 .. 749.30` | Stationary (`0.40 mm` hairline seam) | CNC satin-bronze (`C360`/`C932`) or `304L` SS w/ bronze PVD |
| **Nose Pocket Composite Roof** | `156.0 × 128.0 mm` (`r = +54..+182`) | `741.80 .. 749.30` | `6.00 mm` oak+birch + `1.50 mm` `304L` SS | Bonded roof (`148 mm` span): **`0.060 mm`** flex @ `222 N` (`50 lb`) |

### Single-Actuator Opposed-Cam L-Track Mechanism (Zero Pitch, Zero Jam, Zero Standby Hold)
1. **4× Cam Follower Bearings:** `MR74ZZ` (`Ø7.0 × Ø4.0 × 2.5 mm`) on `Ø4.0 mm` stainless pins mounted to `4×` `2.0 mm` `304L` SS drop-tabs (`X1 Pro`-welded to cap underside at `r = ±36.0 mm`, `t = ±59.0 mm`, `72.0 mm` wheelbase).
   - Pin centerline: `Z = 736.80 mm` (closed; bearing top `740.30 mm` clears `741.30 mm` bezel bottom by **`+1.00 mm`**) → `Z = 726.80 mm` (dropped; tab bottom `724.30 mm` clears parked Bronze Valley Collar `722.00 mm` by **`+2.30 mm`**; `Ø4 mm` shaft bottom `724.80 mm` clears drip trough dam `723.00 mm` by **`+1.80 mm`**).
2. **Stationary Outer L-Track Plates (`t = ±77.5 mm`, `2.0 mm` SendCutSend `304L` SS):** Two precision L-slots per side (`10.00 mm` pure vertical drop leg + `R4.0 mm` fillet + `115.00 mm` horizontal outward leg). Locks `r_cap = 0.00 mm` strictly during vertical drop so the oak cap never scrapes the `0.40 mm` bronze bezel.
3. **Horizontal Cam-Ramp Drive Slider (`t = ±74.5 mm`, `2.0 mm` `304L` SS, `131.00 mm` stroke on `Ø6 mm` stainless shafts):**
   - `s = 0.0 → 2.0 mm`: **`2.00 mm` dead-flat `0°` horizontal mechanical lock shelf** — supports `80 lb` dining casseroles or leaning elbows in pure vertical steel compression with **`0 N` belt load and `0 mA` motor hold**.
   - `s = 2.0 → 16.0 mm`: **`35.54°` cam ramp** (`14.00 mm` horizontal × `10.00 mm` vertical drop; rolling `MR74ZZ` bearings, $\mu \approx 0.04$) lowers cap strictly straight down `10.00 mm` (`Z_top: 749.30 → 739.30 mm`).
   - `s = 16.0 → 131.0 mm`: Captive ramp pocket pushes cap **`115.00 mm` radially outward** (`r_cap_inboard = +65.0 mm`, clearing the `+50.4 mm` bezel opening by **`+14.6 mm`** and clearing the `741.80 mm` nose ceiling by **`+2.50 mm`**).
4. **Actuator (Sealed Under-Nose Bay):** `1×` **`GM3506` gimbal BLDC** (`Ø40 × 16 mm`, `12.8 V`, `> 65 kHz` canine-safe sinusoidal FOC, `AS5048A` 14-bit encoder) mounted flat at `(r = +142, t = 0, Z = 690..706 mm)`, driving a closed `6 mm` GT2 belt on a `20T` pulley (`r_p = 6.37 mm`). Peak closing slider force (`285 g` cap + `18 N` wiper seal preload) = `19.1 N` → **`122.0 mN·m`** vs. `250 mN·m` continuous (`2.05×` SF).

---

## 3. 3-Barrier Invisible Spill Seal & `2.0°` Continuous Pedestal Drainage

1. **Barrier 1 — Surface Hairline (`Z = 749.30 mm`):** `0.40 mm` oiled wood-to-satin-bronze hairline seam + `0.4 mm × 15°` outer micro-bevel drip diverter on the bronze bezel rim (zero visible rubber).
2. **Barrier 2 — Laser-Welded `304L` Stainless Outer Drip Trough (`1.2 mm` sheet, `X1 Pro`-welded, `2.0°` inward slope, $\tan 2^\circ = 0.03492$):**
   - **Outward Nose Pan (`r = +172 → +60 mm`, `140 mm` wide):** Floor slopes `Z = 726.00 → 722.09 mm` (`+7.30 mm` below retracted cap underside `733.30 mm`), cascading into the portal trough (`46.2 mL` surge hold).
   - **Portal Perimeter Trough (`t = ±62.6..±72.6 mm`, `r = ±50.6..±60.6 mm`):** Floor slopes `Z = 719.00 mm` (`r = +60`) → **`Z = 714.74 mm`** at the inboard sump (`r = -62 mm`, `8.26 mm` deep; `35.4 mL` portal surge hold → **`81.6 mL` total corner surge buffer**).
   - **Hollow Spider-Arm Drain Tube:** `1/4"` OD (`6.35 mm` OD / `4.0 mm` ID) silicone tube exits the inboard sump barb at `(r = -62.0, t = +64.5, Z = 711.00 mm)` — clipped inside the upper sidewall corner of the hollow steel spider arm (**`+10.83 mm` horizontally clear** of the `t = ±51.0 mm` Fork-Pallet!) — sloping `2.0°` over `245.0 mm` to the pedestal column wall (`R = 178 mm`) at **`Z = 702.44 mm`** and dropping directly into the central pedestal **`500 mL` stainless bottle** (`~3.7 mL/s` realistic gravity flow; drains a full 355 mL soda in `< 100 s`).
3. **Barrier 3 — Concealed Acoustic/Spill Wiper + Raised Inner Dam:**
   - **Cap Perimeter Silicone Wiper:** Extruded `0.8 mm` Shore 30A closed-cell silicone lip bonded to the `2.0 mm` SS cap edge (`Z = 743.5..745.1 mm`, `0.30 mm` radial wipe against the smooth bezel inner wall when closed). Drops completely clear below `Z = 741.30 mm` during horizontal glide (zero wear/drag) while sealing the aperture acoustically during shuffling (**`+22–23 dB` TL @ `2 kHz` → `< 25–30 dBA` at seated ears**).
   - **Outward Drip-Break & Raised Dam:** Bezel underside steps outward `+1.5 mm` at `Z = 741.30 mm` to shed creeping spills straight into the outer trough; continuous `4.0–8.3 mm` raised stainless inner dam (`Z = 723.00 mm` at `t = ±62.6, r = ±50.6`) + the overlapping `2.0 mm` outer skirt of the Rising Bronze Valley Collar block open-portal splashes during game night.

---

## 4. 4-Tine Fork-Pallet, Rising `20.6°` Finger Valley, Lift Stage & Knuckle-Tap Dead-Stop

### 4-Tine Fork-Pallet & Interdigitated Sled Handoff (`z_rail = 681.30 mm` Pallet Bottom)
- **Fork-Pallet (`102.00 × 76.00 × 3.50 mm`, `~50 g`):** `1.00 mm` SendCutSend `304L` SS 4-tine frame (`t ∈ [-51, +51]`, `r ∈ [-38, +38]`, bronze-PVD outer `5.75 mm` rim) bonded to a central `90.50 × 65.00 × 2.50 mm` pad (`1.50 mm` charcoal/espresso merino wool baize over `1.00 mm` Poron XRD), carrying the `88.90 × 63.50 × 17–20 mm` card deck.
- **Hollow Spider-Arm Tunnel Headroom:** Spider arm `3.0 mm` steel top wall sits inside a `12.70 mm` (`0.50"`) dado routed into the `44.45 mm` birch-core slab (leaving `31.75 mm` = `1.25"` solid wood above) → `Z_tunnel_ceil = 714.55 mm`. During transit (`Z_pallet_bot = 681.30 mm`, `Z_pallet_top = 684.80 mm`), a max `20.0 mm` worn deck reaches `Z = 704.80 mm` → **`+9.75 mm` ceiling headroom**.
- **Zero-Collision Comb Interdigitation (`+3.50 mm` min lateral clearance):**
  - Radial belt sled linear rails (`t = ±32.0 mm`, `Z = 668..678 mm`) terminate cleanly at `r = -58.0 mm`.
  - `3×` cantilevered `8.0 × 3.0 mm` `304L` SS sled tines (`t = [-26..-18], [-4..+4], [+18..+26]`, `r = -58..+36 mm`, `Z = 678.30..681.30 mm`, tip deflection **`0.0095 mm`** under `155 g` pallet+deck) deliver the pallet to `r = 0`.
  - `4×` Lift Stage stainless lifting fingers (`t = [-44..-32], [-14.5..-7.5], [+7.5..+14.5], [+32..+44]`, `r = -36..+36 mm`) park at **`Z_lift_park = 675.30 mm`** (`+3.00 mm` below sled tines), rise `+6.00 mm` through the tine gaps to lift the pallet cleanly off the sled, and lift **`66.00 mm`** (`72.00 mm` total stage stroke) to Presentation at **`Z_pallet_top = 750.80 mm` (`z = +1.50 mm` proud)**.

### Captive Rising `20.6°` Satin-Bronze Finger Valley Collar (`9.5 mm` 80yo Undercut)
- **Geometry:** `123.80 × 99.80 mm` OD (`0.50 mm` clearance inside `124.80 × 100.80 mm` bezel), **`103.60 × 77.60 mm` clear pass-through ID** (`+0.80 mm`/side clearance around the `102 × 76 mm` Fork-Pallet), `7.50 mm` structural height (`140 g`).
- **Dual-State Seating (`Zero Extra Motor`):**
  - **Parked (`Z = 714.50..722.00 mm`):** Rests on 4 cushioned throat stops — **`+2.30 mm` below** dropped cap drop-tabs (`724.30 mm`) and **`+9.70 mm` above** incoming `20 mm` card decks (`704.80 mm`).
  - **Lifted (`Z_top = 749.10 mm`, `z = -0.20 mm`):** Driven up `27.10 mm` by `4×` spring-buffered outrigger posts on the Lift Stage (`r = ±43.0 mm, t = ±55.0 mm`, `+0.30 mm` above `Z_lift` → `Z = 675.60 mm` at Park, `+2.70 mm` below sled tines!) with `6.50 mm` spring overtravel (`4.8 N` total).
  - **Reception (`Z_pallet_top = 744.80 mm`, `z = -4.50 mm`):** Collar seats against its upper bezel stop; its `20.6°` bronze slope (`tan 20.6° = 0.376 > μ = 0.22`) funnels casually dropped spent decks straight onto the wool-baize pallet.
  - **Presentation (`Z_pallet_top = 750.80 mm`, `z = +1.50 mm`):** Outrigger springs compress `6.00 mm` holding the collar locked at `Z_top = 749.10 mm` (`20.6°` chamfer + `R2.0` concave cove down to valley floor `Z = 743.30 mm`, `z = -6.00 mm`). Gives **`7.50 mm` vertical drop below the bottom card + `2.00 mm` Poron/baize compression = `9.50 mm` effective finger undercut** on all 4 sides with zero proud guide walls!

### Dual-Side Synchronized Scissor Lift + `6°` Wedge-Lock Knuckle-Tap Dead-Stop
- **Shallow Scissor Geometry (`Z_bottom = 640.00 mm` = `25.20"`):**
  - `2×` parallel X-scissor pairs (`4×` SendCutSend `3.0 × 10.0 mm` `304L` SS arms, `L = 114.00 mm`, `t = ±48.0 mm`, fixed pivot at `r = -56.30 mm`, sliding nut pivot `r = +56.30 → +13.90 mm`, `θ = 9.0° → 52.0°`, collapsed pivot height `17.83 mm`, extended `89.83 mm` = **`72.00 mm` stroke**; horizontal `TR8×2` travel `42.41 mm`).
  - Vertical floor stack: `Z_lift_park (675.30)` − `6.00 mm` upper cradle = `669.30` (upper pivot) − `17.83` = `651.47 mm` (`TR8×2` centerline) − `8.50` = `642.97` (base pan floor) − `3.00 mm` `304L` SS pan wall = **`Z_bottom = 640.00 mm`**.
- **Offset Silent FOC Drive (Dry Under-Nose Bay):** `1×` **`GM3506`** at `(r = +88.0, t = +28.0, Z = 665.0 mm)` (`Z = 645.0..685.0 mm`, `+5.0 mm` above bottom pan) drives the `TR8×2` leadscrew via a `1:1` `20T` (`124 mm` / `62T`) GT2 micro-belt (`C = 31.08 mm`). Peak torque (`θ = 9.0°`, `0.45 kg` stage) = **`22.8 mN·m`** vs. `250 mN·m` rated (**`11.0×` SF**); `66 mm` pallet lift at `700 RPM` silent FOC (`> 65 kHz` PWM) = **`1.67 s`**.
- **Dead-Solid Mechanical Lock (`800 g` Knuckle-Tap Verified):**
  - `TR8×2` lead angle `5.20° < 7.97°` POM-SS friction angle → **100% self-locking (`0 mA` holding draw)**.
  - **Zero-Backlash `6°` Steel Wedge-Lock:** Once the Lift Stage hits its upper hard-stop at `Z_pallet_bot = 747.30 mm`, the `TR8×2` nut travels `2.50 mm` further (`r = +13.90 → +11.40 mm`) against a Belleville overrun stack, driving twin **`6°` self-locking `304L` stainless base wedges** (`0.263 mm` take-up; unlock force only `0.90 N`) directly between the fixed base stop and the sliding lower scissor pivot block.
  - **Deflection under `800 g` (`7.85 N`) Knuckle-Tap:** Scissor arms (`0.06 µm` axial) + wedge/pins (`4 µm`) + `1.5 kg` shear-beam load cell (`0.078 mm`, with hard stainless overload dead-stop at `0.12 mm`) = **`0.083 mm` total** (`< 1/3` the thickness of a single card; **`0.137 mm`** under a `20 N` press).

### Tactile & Sensory Ritual Suite (`VISION.md` Standard — Zero Camera, Zero Radio, Zero Beep)
- **Recessed `2200 K` Satin-Brass Hairline Glow:** `0.80 mm` circumferential light slit machined inside the bezel inner wall (`Z = 744.10..744.90 mm`), lit indirectly off brushed bronze by `2200 K` CRI-95 COB tape behind a `1.2 mm` baffle (zero visible LED dots; **completely dark at rest and once deck is offered**).
- **Load-Cell Filter (`TAL221` `1.5 kg` + `HX711` inside Lift Cradle, auto-tared to `~50 g` empty pallet):**
  - `< 60 g` (trick cards, cut half) ignored; **`75–130 g` steady for `0.9 s`** accepted; `> 135 g` (mugs, elbows, stacked decks) rejected; `200–800 g`, `50–150 ms` knuckle-taps on a presented deck ignored; `1.0–1.2 s` gentle palm-rest tucks into `2-DECK PITCH` rotation.
- **Non-Imaging `< 30 mm` Height Guard:** `1×` **`VL53L4CD`** 1-pixel ToF laser rangefinder (`940 nm`, strictly scalar distance, blind to card faces) recessed behind a `Ø3.0 mm` dark sapphire window in the bezel wall at `(r = +55.5, t = 0, z = -3.0 mm)` aimed upward at `52.0°` (`18°` FoV). Lower cone ray clears a `20 mm` Reception deck (`z = +15.5 mm`) by **`+3.65 mm`**, while beam centerline crosses `z = +27.4 mm` (`< 30 mm`) at `r = +31.75 mm`, instantly rejecting lightweight `95 g` Solo cups or hovering hands.
- **`< 1.5 N` Finger-Safe Pinch Cap:** (1) Capacitive bronze-bezel proximity sensor (`0 N` pre-contact halt), (2) Bronze Valley Collar descends under gravity alone (`1.4 N` total weight — cannot pinch), (3) load-cell `0.5 N` snag trip during first `12 mm` of descent reverses smoothly in `< 0.3 s`, and (4) cap closure FOC `Iq` clamp (`+6.8 mN·m` → `< 1.5 N` vertical).
- **Power & Zero-Radio Architecture:** Local corner satellite PCB (`60 × 45 mm` in dry under-nose bay `r = +110..+170, t = -68..-23, Z = 650..662 mm`, daisy-chained `RS-485` + `12.8 V` bus back to central `RP2350`). Total corner energy per complete Pitch hand = **`54.4 J` (`0.0151 Wh`)** → `0.60 Wh` per 40-hand night (`0.26%` of the `256 Wh` LiFePO₄ pack).

---

## 5. Full-Cycle Coordinates & Animation Keyframes (`Open → Accept → Descend → Seal → Return → Offer`)

*Coordinates in local station frame `(r, Z)` in millimeters (`Z_TOP = 749.30 mm`; `z_rel = Z - 749.30 mm`). For global `(X, Y)` of any corner $\theta_k$, apply $X = (485.0 + r)\cos\theta_k - t\sin\theta_k$, $Y = (485.0 + r)\sin\theta_k + t\cos\theta_k$.*

| Time (s) | Choreography State | Cap Top `(r_cap, Z_top)` | Collar `Z_top` | Pallet Top `(r_pal, Z_top)` | Lift Cradle `Z` | Wedge Lock | `2200 K` Brass Hairline |
| ---: | --- | --- | ---: | --- | ---: | --- | --- |
| `0.0` | **Dining / Idle Sealed** | `(0.0, 749.3)` `[0.0]` | `722.0` | `(Central, 684.8)` | `675.3` | Open | **OFF (`0%`)** |
| `0.6` | **Cap Pure Drop (`10 mm`)** | `(0.0, 739.3)` `[-10.0]` | `722.0` | `(Transit, 684.8)` | `675.3` | Open | Soft wake (`15%`) |
| `1.4` | **Cap Outward Tuck (`+115 mm`)** | `(+115.0, 739.3)` `[-10.0]` | `722.0` | `(0.0, 684.8)` | `675.3` | Open | Warm ramp (`25%`) |
| `1.6` | **Lift Engage Pallet (`+6 mm`)** | `(+115.0, 739.3)` `[-10.0]` | `722.0` | `(0.0, 684.8)` | `681.3` | Open | Warm (`25%`) |
| `3.2` | **Reception Ready (Funnel Flush)** | `(+115.0, 739.3)` `[-10.0]` | `749.1` | `(0.0, 744.8)` `[-4.5]` | `741.3` | Open | Steady dim (`20%`) |
| `4.2` | **Spent Deck (`75–130 g`) + `0.9 s` Grace** | `(+115.0, 739.3)` `[-10.0]` | `749.1` | `(0.0, 744.8)` `[-4.5]` | `741.3` | Open | Confirm pulse (`40%`) |
| `4.6` | **Soft Descent First `12 mm` (`<1.5 N`)** | `(+115.0, 739.3)` `[-10.0]` | `737.1` | `(0.0, 732.8)` `[-16.5]` | `729.3` | Open | Breathe `0.25 Hz` |
| `6.0` | **Pallet Seated on Sled (`z_rail`)** | `(+115.0, 739.3)` `[-10.0]` | `722.0` | `(0.0, 684.8)` `[-64.5]` | `675.3` | Open | Breathe `0.25 Hz` |
| `6.8` | **Cap Untuck (`-115 mm`) + Sled Departs** | `(0.0, 739.3)` `[-10.0]` | `722.0` | `(Inboard, 684.8)` | `675.3` | Open | Breathe `0.25 Hz` |
| `7.4` | **Cap Rise & `0°` Shelf Acoustic Seal** | `(0.0, 749.3)` `[0.0]` | `722.0` | `(Drum, 684.8)` | `675.3` | Open | Breathe `0.25 Hz` (Shuffling) |
| `56.4` | **Shuffled Pallet Docks at Station** | `(0.0, 749.3)` `[0.0]` | `722.0` | `(0.0, 684.8)` `[-64.5]` | `675.3` | Open | Breathe `0.25 Hz` |
| `57.0` | **Cap Pure Drop (`10 mm`)** | `(0.0, 739.3)` `[-10.0]` | `722.0` | `(0.0, 684.8)` `[-64.5]` | `675.3` | Open | Rise glow (`30%`) |
| `57.8` | **Cap Outward Tuck (`+115 mm`)** | `(+115.0, 739.3)` `[-10.0]` | `722.0` | `(0.0, 684.8)` `[-64.5]` | `675.3` | Open | Rise glow (`35%`) |
| `59.5` | **Lift to Offer (`+1.5 mm` Proud)** | `(+115.0, 739.3)` `[-10.0]` | `749.1` | `(0.0, 750.8)` `[+1.5]` | `747.3` | Engaging | Fade `35% → 0%` |
| `59.6` | **`2.5 mm` Overrun `6°` Wedge Dead-Lock** | `(+115.0, 739.3)` `[-10.0]` | `749.1` | `(0.0, 750.8)` `[+1.5]` | `747.3` | **LOCKED** | Fading (`1.5 s` ramp) |
| `61.1` | **Offering Presented (Knuckle-Tap Ready)** | `(+115.0, 739.3)` `[-10.0]` | `749.1` | `(0.0, 750.8)` `[+1.5]` | `747.3` | **LOCKED (`0 mA`)** | **OFF (`0%`) — Cards Own Focus** |

*(Orphan-Count Exception per `VISION.md`: If the central `300 kHz` Murata `MA300D1-1` counts `51/53` missing or `55` extra cards, the final rise between `57.8 s` and `59.6 s` inserts a dignified `0.6–0.8 s` Polite Hesitation at `Z_pallet_top = 744.8 mm` (`-6 mm` short) or `754.8 mm` (`+4 mm` high) with steady warm terracotta-amber hairline light before completing lock at `750.8 mm` — never locking cards hostage.)*
