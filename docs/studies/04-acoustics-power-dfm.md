# Mark 1 Engineering Deep Dive: Acoustics, Cordless Power, 10-Year Serviceability & Garage DFM

*Grounded in [VISION.md](../../VISION.md), [AGENTS.md](../../AGENTS.md), [mark1-dining-room.md](../mark1-dining-room.md), [cross-domain-solutions.md](../cross-domain-solutions.md), and [design-target-and-options.md](../design-target-and-options.md). All calculations verified in Python; component ratings and limits verified against manufacturer specs.*

---

## 1. Acoustics: The Top-Slot Leak & Vaulted-Room Physics

### 1.1 Why an Open Card Bay Breaks the `< 35 dBA` Goal in Mark 1
Mark 1 sits in an open vaulted dining/kitchen/living volume ($V \approx 217\text{ m}^3$, bounding area $S \approx 255\text{ m}^2$) dominated by hard reflective finishes (LVP floor, drywall, 6' glass patio door, cabinets; $\bar{\alpha} \approx 0.12$).
- **Reverberation & room gain:** Sabine $RT_{60} \approx 1.14\text{ s}$, room constant $R \approx 34.7\text{ m}^2$.
- **Upward beaming at seated ears ($r = 0.72\text{ m}$):** An open card slot recessed into a 52" baffle radiates upward with directivity $Q \approx 3$ (critical distance $d_c = 1.44\text{ m}$). Players sit deep inside the direct-field cone ($\text{SPL} - L_W = -2.4\text{ dB}$, **+3.3 dB louder** than an enclosed omnidirectional source), while the living-room couch ($r = 4.0\text{ m}$) experiences **+9.4 to +13.8 dB** of reverberant room boost.
- **Composite Transmission Loss (TL) collapse at 2 kHz** (peak band of card-on-roller hiss and 5 mm card-drop slap, typically **42–48 dBA** at 15 cm inside the pod):

| Top Closure Configuration | Open Area | Composite Wall/Top TL @ 2 kHz | Direct Line-of-Sight Ray to Ears | Verdict |
| --- | --- | --- | --- | --- |
| Sealed 2.5 mm 304SS + 19 mm hardwood pod (`0.24 m²`) | 0 cm² | **44.4 dB** (field-incidence mass law) | Blocked | Theoretical ceiling |
| Open poker card bay (`92 × 67 mm`) | 61.6 cm² (2.57%) | **15.9 dB** | **0 dB** (straight into faces) | **Fails (~38–44 dBA at ears)** |
| Open `150 mm` melamine-lined vertical shaft ($\alpha = 0.75$) | 61.6 cm² | ~5.4 dB diffuse duct loss only | **0 dB** (straight vertical sightline) | **Fails** (gravity drop prevents Z-bend) |
| Solid shutter with **1.5 mm un-gasketed perimeter gap** | 4.77 cm² | **19.1 dB** (top plate) / 26.9 dB (pod) | Slit diffraction leaks 1–5 kHz | **Unacceptable** — gaskets are mandatory |
| **Gasketed 2.5 mm SS/brass + 3 mm wool felt shutter** ($21\text{ kg/m}^2$) | 0 cm² | **28.1 dB @ 500 Hz · 38.9–40.2 dB @ 2 kHz** | Blocked (compression seal) | **Passes (< 22 dBA at ears — inaudible)** |

### 1.2 Catching a Kinematic Trap + Comparing 3 Top-Closure Architectures
- **Kinematic trap caught:** The intuitive idea *"use the elevator platen itself as the top acoustic plug while shuffling"* fails kinematically in both 2-deck Pitch and 1-deck Nerts. The random-insertion elevator must oscillate continuously across the deck stack during the 45–60 s shuffle; it **cannot** simultaneously park flush against a tabletop seal.
- **Option A — Dedicated Under-Bezel Gasketed Acoustic Shutter *(Recommended)*:** Bi-parting dual-leaf sliding (or single pivoting drop-leaf) **2.5 mm stainless/brass plate laminated with 3 mm wool felt** compressing into a soft closed-cell EPDM/silicone lip seal directly below the bezel, driven silently over ~1.2 s by a low-speed belt/cam.
  - Works identically for **both** 2-deck Pitch rotation and 1-deck Nerts.
  - **Dining-table bonus:** Doubles as a **crumb & liquid-drip barrier** (with a 3 mm peripheral gutter lip) whenever the wooden dining inlay is removed during game night.
  - **Ritual fit ([VISION.md](../../VISION.md)):** Quiet, unhurried opening to accept the deck and re-opening to present the cuttable deck turns closure into intentional ceremony rather than mechanical chatter.
- **Option B — Decoupled Upper "Airlock" Presentation Platen + Internal Insertion Elevator:** A weighted bronze/walnut top puck stays parked flush against a perimeter wiper seal during play while an internal elevator shuffles below, using an internal shuttle to swap decks. Cleaner single-seam visual, but adds height, transfer complexity, and harder jam recovery.
- **Option C *(Alternative Not Yet Considered)* — Passive Magnetic Leather/Walnut Coaster Lid:** Zero motor/mechanism, but forces a manual lid-replace step every single hand—breaking the "drop 1 stack, lift 1 out" flow. Keep the **full flush grain-matched walnut inlay** strictly for everyday dining/work conversion (double-sealing the table when not playing).

### 1.3 Stopping the 52" Wooden Slab from Acting as a Speaker Cone ($f_n < 10\text{ Hz}$)
- **Tabletop plate physics:** A 52" soft-square × 1.5" solid slab weighs **39 kg (86 lb)** in black walnut (**46 kg / 101 lb** in white oak) with **$3.2\text{ m}^2$** of radiating top + bottom surface area. Over a 17" cantilever overhang (from an 18" spider flange), its fundamental cantilever mode sits at **45–46 Hz cross-grain** (**140–147 Hz along-grain**) and its acoustic coincidence band spans **380–1,240 Hz**—squarely overlapping GT2 belt tooth-pass frequencies (50–100 Hz), stepper commutation harmonics, and card-drop impulses.
- **Structural topology rule:** **Never bolt the Core Cassette to the wooden tabletop.** Suspend the ~4.5 kg (9.9 lb) cassette solely from the **heavy welded 304SS pedestal spine** (coupled to ~122 kg / 270 lb of seismic table mass). Bridge the cassette top bezel to the routered hardwood cutout **only** through a decoupled 2–3 mm Shore 10A silicone or wool-felt acoustic bellows—zero rigid wood-to-pod contact.
- **10-Year Sorbothane Warning (verified from Sorbothane EDG):**
  1. **Dynamic stiffening:** Sorbothane 50 Duro has $E_{\text{dyn}} / E_{\text{stat}} \approx 2.0$. Four standard `1.00" × 0.50"` 50-duro hemispheres (rated 2–4 lb each; 2.48 lb/mount = ~25% deflection = 3.2 mm static) actually yield **$f_n = 12.5\text{ Hz}$**, not `< 10 Hz`! Reaching $f_n \le 10\text{ Hz}$ in compression requires tall 25 mm stacked bushings ($\delta_{\text{st}} = 5.0\text{ mm}$).
  2. **Wood staining & compression set:** Sorbothane plasticizers **permanently stain and soften lacquered, oiled, or polyurethane wood finishes** (and LVP wear layers). Use Sorbothane **only stainless-to-stainless** (never on tabletop or floor feet), and stick to 50 Duro (~3% ASTM D395 compression set vs ~10% for 30 Duro).

| 4-Mount Isolation Architecture (`m = 4.5 kg`, `11.0 N / mount`) | Static Sag $\delta_{\text{st}}$ | Dynamic $f_n$ | Transmissibility (30 / 60 / 120 / 250 Hz) | 100 g Deck ΔHeight / 20 N Hand Lean | 10-Year Verdict |
| --- | --- | --- | --- | --- | --- |
| 4× Sorbothane 50D `1.00"×0.50"` hemispheres (compression) | 3.2 mm | 12.5 Hz | -12.9 / -26.1 / -38.4 / -51.3 dB | 0.07 mm / 1.4 mm | Misses `< 10 Hz`; SS-to-SS only |
| 4× Sorbothane 50D `25 mm` thick bushings (compression) | 5.0 mm | 10.0 Hz | -17.3 / -30.1 / -42.4 / -55.2 dB | 0.11 mm / 2.3 mm | Good damping ($\eta \approx 0.45$); bulky |
| **4× Silicone 30A Shear Bobbins** ($E_{\text{dyn}}/E_{\text{stat}} \approx 1.25$) | 4.5 mm | **8.3 Hz** | **-21.5 / -34.1 / -46.3 / -59.1 dB** | 0.10 mm / 2.0 mm | **Best COTS compact**; zero staining, < 2% creep |
| **4× SS Helical Springs + Silicone Core *(New Alt.)*** | 6.0 mm | **6.6 Hz** | **-25.7 / -38.1 / -50.2 / -63.0 dB** | 0.13 mm / 2.7 mm | **Best 10-yr physics**: literal zero creep, temp-invariant |

*Add progressive TPU/silicone snubber stops at `±2.0 mm` vertical / `±1.5 mm` lateral so a player pressing down firmly with 20 N never bottoms metal-on-metal.*

---

## 2. Cordless Power Architectures: Real Wh Math & Challenging Early Assumptions

### 2.1 Real Shuffle Energy Budget (54-Card Shuffle, 45–60 s)
Pure mechanical work to lift a 100 g deck 100 mm is $0.098\text{ J}$ ($0.00003\text{ Wh}$). **99.9% of battery drain is motor copper/holding current, driver losses, and idle standby.** Electronics baseline: RP2040/ESP32-S3 (`0.35 W`) + Murata 300 kHz burst/AFE (`0.15 W`) + magnetic encoders/Hall (`0.15 W`) + buck overhead (`0.15 W`) = **`0.80 W` active**.

| Drive Architecture | Avg Shuffle Power | Energy / 54-Card Shuffle (45 s – 60 s) | 3-Hr Pitch Night (30 – 50 Hands; 40-Hand Ref) |
| --- | --- | --- | --- |
| **3× `TMC2209` (naive, 0.8 A always enabled)** | 16.49 W | 0.206 – 0.275 Wh | 8.42 – 12.83 Wh *(9.77 Wh @ 40h)* |
| **3× `TMC2209` (tuned 0.45 A + disable when parked)** | 6.45 W | 0.081 – 0.107 Wh | 3.33 – 5.05 Wh *(4.19 Wh @ 40h)* |
| **FOC BLDC (`GM2804`/`GM3506` + self-locking TR8×2 elev.)** | **4.91 W** | **0.061 – 0.082 Wh** | **2.56 – 3.87 Wh *(3.34 Wh @ 40h)*** |

### 2.2 The Standby-Current Trap (Why `Iq` Matters 20× More Than Motor Efficiency)
At 1 Pitch night/week (`4.33 nights/mo`, 40 hands/night), active play consumes only **14.5–18.1 Wh/month**, while the table sits idle **717 hours/month (98.2% of calendar time)**.

| Pack (Usable Energy @ DoD) | Pure Play Nights (FOC / Tuned TMC) | Calendar Runtime @ `Iq = 50 mA` *(No cutoff)* | `Iq = 5 mA` *(MCU sleep only)* | `Iq = 150 µA` *(Load-switch + reed wake)* | `Iq = 50 µA` *(Latching FET cut)* |
| --- | --- | --- | --- | --- | --- |
| **18V 5Ah Tool NMC** (`90 Wh` / `72 Wh`) | 22 / 17 nights | 0.1 mo *(0 nights)* | 0.9 mo *(4 nights)* | 3.3 – 4.0 mo *(14–17 n)* | **3.6 – 4.4 mo *(15–19 n)*** |
| **12.8V 10Ah LiFePO₄** (`128 Wh` / `115 Wh`) | 34 / 27 nights | 0.2 mo *(1 night)* | 1.7 – 1.9 mo *(8 n)* | 5.4 – 6.5 mo *(23–28 n)* | **5.7 – 6.9 mo *(24–30 n)*** |
| **25.6V 5Ah LiFePO₄** (`128 Wh` / `115 Wh`) | 34 / 27 nights | 0.1 mo *(1 night)* | 1.0 – 1.1 mo *(4–5 n)* | 5.1 – 6.1 mo *(22–26 n)* | **5.5 – 6.7 mo *(24–29 n)*** |
| **12.8V 20Ah LiFePO₄** (`256 Wh` / `230 Wh`) | **69 / 55 nights** | 0.5 mo *(2 nights)* | 3.4 – 3.6 mo *(15–16 n)* | 10.0 – 11.9 mo *(43–52 n)* | **10.4 – 12.5 mo *(45–54 n)*** |
| **25.6V 10Ah LiFePO₄** (`256 Wh` / `230 Wh`) | **69 / 55 nights** | 0.2 mo *(1 night)* | 2.0 – 2.1 mo *(9 n)* | 9.4 – 11.1 mo *(41–48 n)* | **10.2 – 12.2 mo *(44–53 n)*** |

**Engineering mandate:** A **true high-side MOSFET battery disconnect ($I_q \le 50\text{–}150\text{ }\mu\text{A}$)** woken by a **magnetic reed switch when the walnut dining inlay lifts** (plus an auto-off timer after 20 min idle) is non-negotiable. Without it, a 256 Wh pack dies in 1–2 weeks on standby; with it, the same pack runs **~1 full year per charge**.

### 2.3 Challenging the 24V Bus Assumption
[mark1-dining-room.md](../mark1-dining-room.md) assumed 24V LiFePO₄ by 3D-printer reflex, but bus voltage must follow motor physics:
- **If using FOC Gimbal BLDCs (`GM2804`/`GM3506`):** Verified rated voltage is **10–16V (2S–3S)**! A **12.8V (4S) LiFePO₄** pack (e.g., Dakota Lithium 12V 20Ah `$149–$179`, 11-yr warranty, UL1642 cells; or Bioenno `BLF-1220A` `$180–$195`, zero EMI/RFI, Anderson Powerpole) drives FOC directly with **zero motor buck loss** AND unlocks single-IC **100W USB-C PD charging** (`TI BQ25798` `$3–$5` or `IP2368` `$5–$12` module).
- **If using `TMC2209` StealthChop2 Steppers:** Verified StealthChop2 behavior favors **18–24V** for wider silent PWM headroom and lower low-speed inductance hiss without dropping into SpreadCycle.

### 2.4 Five-Way Power Architecture Comparison (Including 2 Unexplored Alternatives)

| Architecture | Pros | Critical Engineering Gotchas | Verdict |
| --- | --- | --- | --- |
| **A. Power-Tool Battery Dock** *(M18 / DeWalt 20V / Makita 18V)* | Zero charger/UL risk; 5-sec hot swap; chargers already in garage; `18V` suits TMC2209. | **Verified LVD trap:** Milwaukee M18, DeWalt 20V MAX, and standard Makita LXT **lack internal discharge-cutoff MOSFETs** (the tool cuts power via data pins); a dumb dock bricks `$100` packs unless you build a latching `15.8 V` hardware LVD (`< 20 µA`). *(Only Ryobi ONE+ has internal cutoff FETs.)* NMC chemistry has worse thermal-runaway margin and shorter 5–10 yr calendar life inside a wooden dining table. | Strong **backup / emergency hot-swap**; mediocre sole heirloom pack. |
| **B. Slide-Out + Magnetic-Charge LiFePO₄** *(12.8V 20Ah or 25.6V 10Ah)* | **Safest indoor chemistry** (no O₂ release on abuse); **3,000–5,000 cycles & 10+ yr calendar life** (only 9–17 full equivalent cycles in 10 years!); **1 charge/year**; pull out via magnetic pedestal door *or* plug a magnetic breakaway cord overnight 1–2×/yr from the East wall (~6 ft). | Needs dedicated LiFePO₄ charger (or built-in `BQ25798` USB-C PD port). Slight upfront cost (`$150–$220`). | **Best primary heirloom architecture for Mark 1.** |
| **C. Under-Rug Flat Wire / Basement Floor Outlet** | Infinite runtime, zero charging. | **Under-rug flat wire fails Mark 1:** bare LVP floor (no rug) + dog kennel on East wall = ugly trip/scratch hazard. **Basement core-drill** is physically possible (Mark 1 has a basement), *but* pins a floating LVP floor (expansion buckling risk), permanently freezes table position, fails Mark 2 slab homes, and solves a non-problem when LiFePO₄ lasts 10–12 months/charge. | **Reject** for Mark 1 (keep optional bottom knock-out notch only). |
| **D. *(New Alternative)* Dual-Mode Universal Dock (Daily LiFePO₄ + Emergency Tool-Pack Sled)** | Pedestal bay uses a single keyed `XT60`/`Anderson` + wide-input `12–28 V` bus. Daily life runs the safe **12.8V/25.6V LiFePO₄ pack** (1×/yr charge). If someone ever forgets to charge before Thanksgiving, snap in a **$15 M18/DeWalt Smart-LVD sled** from the garage in 10 seconds! | Requires wide-input DC front-end (12V regulated rail if using FOC motors) + mandatory LVD PCB inside the tool sled. | **Best Mark 1 engineering architecture** — heirloom safety + zero Thanksgiving downtime. |
| **E. *(New Alternative for Mark 2 / Commercial)* COTS LiFePO₄ USB-C PD Station (`Anker Solix C200 DC`, 192 Wh, `$130–$160`)** | Eliminates UN38.3/UL pack certification for commercial units; charges on any USB-C laptop brick in 1.3 hr; built-in SOC display. | **Verified gotcha:** 2-hour low-current USB-C auto-shutoff prevents silent lid-lift wake unless app trickle-mode stays on (draining standby) or user taps a wake button. | **Best commercial Mark 2 fallback**; inferior magic to Option D for Mark 1. |

---

## 3. 10-Second Jam Recovery & 10-Year Serviceability

### 3.1 Quantified 10-Year Consumable Reality
At regular family play (`1×/wk` 40-hand Pitch + occasional Nerts) = **~115,400 cards/year (~1.15M cards over 10 years)** (heavy `2×/wk`: **~2.59M cards**).
- Ricoh `PA03670-0001` / `-0022` pick & brake rollers are rated ~200,000 sheets → **5–6 roller tire replacements over 10 years** (every ~18–24 months, `$15–$50` OEM) + quarterly 70–99% IPA wipes.
- **Implication:** Nobody can crawl under a 270 lb dining table with hex keys for routine wipes, roller swaps, or a folded card during Thanksgiving Pitch.

### 3.2 Top-Extractable Blind-Mate Cassette ("5-Second Lift, 5-Second Clear")
1. **2-Second Collar Lift:** The flush outer walnut service collar (`~9.5" × 8"` cutout) lifts straight off—retained by recessed neodymium magnets + 3 stainless locating pins (zero visible fasteners).
2. **3-Second Vertical Extraction:** Flip up two flush recessed stainless **folding bail handles** on the cassette top plate and lift the **~4.5 kg (10 lb)** sealed Core Cassette straight onto the tabletop.
3. **Blind-Mate Power Without Acoustic Bypass (Critical Coupling Trap Caught!):**
   - **Trap:** Six rigid-mounted high-current pogo pins (`400 N/m` spring rate each = `2,400 N/m`) bridging the cassette to the pedestal **short-circuit 20% of the isolator stiffness** (`12,240 N/m`) and transmit high-frequency motor whine straight into the pedestal!
   - **Fix:** Mount **6× Mill-Max `0981`/`7982` (8 A rated, gold-plated, ~$1.50–$2.50/pin)** onto a **soft silicone-grommeted floating carrier PCB** fed by limp 18 AWG silicone pigtails (`effective k ≤ 90 N/m` = **0.7% acoustic bypass**, shifting $f_n$ from `8.30 → 8.33 Hz`).
   - **Zero-Arc Hot-Swap Pin Sequencing:** Make `GND` longest (`+1.5 mm`), `+VBAT` mid-length, and a low-current `PRESENCE/INTERLOCK` pin shortest (`-1.5 mm`). Lifting the cassette even 1.5 mm breaks `INTERLOCK` first, snapping the pedestal-side high-side MOSFET **OFF** before power pins separate → **zero contact arcing over 10 years**.
   - *Comparison vs alternatives:* Beats **TE Low-Power Drawer (`15 A`, ~$5–$10)** (higher blind-mate insertion force, tighter ±1.5 mm alignment) and beats a **loose 16" XT60 silicone umbilical** (requires tucking slack wires back into a dark shaft, though an auxiliary bench-test XT30 port on the cassette side lets Derek power it live on the dining table or garage bench for diagnostics).
4. **5-Second Tool-Free Internal Recovery (Ricoh Scanner Ergonomics):**
   - **Single-latch hinged clamshell upper feed deck:** One finger tab swings the upper pick-roller + Murata ultrasonic bridge open 90°, exposing the entire FRR nip to pluck a folded card or wipe both rollers with an IPA pad in 5 seconds.
   - **Tool-free snap-in D-shaft clips** let Derek pop out worn Ricoh brake/pick rollers in 10 seconds in Year 2, 4, 6, 8, 10.
   - **Magnetic clear polycarbonate side door** on the insertion elevator bay for instant side-clearing of the output stack + visual inspection of belts/silicone grippers.
   - **Removable stainless crumb & spill pan** nested at the base of the pedestal throat catches any stray drink drip, card dust, or crumbs above the battery/electronics bay.
   - **Silent 2-second auto-rehome:** Dropping the cassette straight back in re-engages `INTERLOCK`, silently checks encoder/home flags, closes the shutter, and resumes with zero manual calibration.

---

## 4. Realistic Garage DFM & BOM Estimate (Derek's Specific Shop)

### 4.1 Zero-Wobble Structural DFM Tailored to the `XLaserlab X1 Pro`
- **Verified welder limit:** The `XLaserlab X1 Pro` (700 W fiber laser welder) has a single-pass stainless steel sweet spot of **0.5–3.0 mm (11 ga)**. Trying to laser-weld 1/4" structural plate in one pass invites under-penetration!
- **Hybrid Laser-Welded + Bolted Torsion Spine:**
  - **Column:** SendCutSend **11 ga (`3.0 mm`) 304L stainless steel** 4-piece **tab-and-slot 11" × 11" × 27" box spine** (`18.2 kg / 40 lb`, $I = 4,205\text{ cm}^4$) — Derek stitches all 4 self-jigging corner seams cleanly in a single pass on the `X1 Pro` in ~20 minutes.
  - **Base & Spider:** Bolt (8× M10 through SendCutSend welded/PEM flange tabs) to a **3/8" (`9.5 mm`) A36 steel 26" octagonal weighted baseplate** (`29.2 kg / 64 lb`, powder-coated dark bronze, on 6× heavy steel/EPDM leveling glides — never Sorbothane on LVP!) and a **1/4" (`6.35 mm`) 24" × 24" steel spider top flange** (`12 kg / 26 lb`).
  - **Verified stiffness:** Total table mass **~122 kg (270 lb)** → **231 lbf outer-edge tipping load**; under a hard **50 lbf (222 N) lean** at the 26" rim, column bending deflection is **`0.008 mm`** (effectively dead rigid).
- **Hidden Cross-Grain Slab Trap Caught:** Under that same 50 lbf edge lean on a 1.5" solid walnut top (17" overhang), along-grain deflection is `0.25 mm`, **but cross-grain deflection hits `2.62 mm`** (plus seasonal cupping risk across a 52" slab).
  - **DFM Fix:** Rout **two recessed SendCutSend 1/4" × 1.5" steel C-channels** cross-grain into the tabletop underside with slotted mounting holes (allowing seasonal wood movement), tied into the 24" spider flange → drops cross-grain deflection `< 0.4 mm`, prevents 10-year cupping, and stiffens the tabletop acoustic plate mode.

### 4.2 Realistic Prototype (Qty 1) vs Small-Batch (Qty 25) BOM

| Subsystem / Line Item | Qty 1 Proto | Qty 25 Batch / Unit | Notes / Sourcing |
| --- | ---: | ---: | --- |
| **Core Cassette** | | | |
| Ricoh OEM Pick + Brake Rollers (`PA03670-0022` + `-0001`) | $80 | $48 | PFU Ricoh OEM (~200k-card life) |
| Motors: 3× `GM2804`/`GM3506` w/ `AS5048A` (or 3× NEMA14/17) + shutter drive | $135 | $78 | iFlight / StepperOnline |
| Murata `MA300D1-1` 300 kHz ultrasonic pair (2×) | $32 | $18 | DigiKey / Mouser |
| Custom 4-layer JLCPCB PCBA (RP2040/ESP32-S3, FOC/TMC, US AFE, LVD/latch) | $75 | $28 | Amortized 5-pc proto vs 25-pc run |
| SendCutSend `2.5 mm` 304SS/6061 cassette side plates + acoustic shutter + standoffs | $95 | $42 | Laser-cut bearing bores + bends |
| Bambu `PET-GF`/`PET-CF` card guides, TPU snubbers, UHMW tape, wool felt, seals | $35 | $18 | `Mark1`/`Mark2` printers in-house |
| Motion: GT2 belts/pulleys, `TR8×2` POM nut leadscrew, 8 mm rods, `F688ZZ` | $55 | $26 | Self-locking elevator (zero hold draw) |
| Shore 25A silicone gripper pads + 4× silicone shear / spring isolators | $35 | $16 | McMaster / cast silicone |
| Blind-mate Mill-Max 8 A pogo array + floating carrier + bail handles/latches | $35 | \$16 | DigiKey + McMaster |
| ***Subtotal — Core Cassette (no battery)*** | **\$577** | **$290** | |
| **Cordless Power System** | | | |
| 12.8V 20Ah (`256 Wh`) LiFePO₄ (Dakota/Bioenno) + Anderson/fuse/USB-C PD/LVD | $195 | $125 | Drops ~$70 if using 10Ah (`128 Wh`) |
| ***Subtotal — Standalone Core + Power (Option B/C)*** | **$772** | **$415** | **Hits `$350–$550` commercial target!** |
| **Mark 1 Pedestal & Hardwood Dining Table** | | | |
| SendCutSend `3/8"` A36 26" baseplate + `1/4"` spider flange + 2× C-channels | $240 | $150 | Powder-coated dark bronze/black |
| SendCutSend `11 ga (3.0 mm)` 304SS tab-and-slot pedestal spine (`X1 Pro` welded) | $165 | $105 | Single-pass laser weld |
| Pedestal acoustic lining (MLV/EPDM + melamine foam) + magnetic door + glides | $85 | $50 | Seals lower cavity |
| 52" × 1.5" Hardwood top (45 BF 8/4 espresso-stained white oak/ash or walnut) + finish | $520 | $420 | DIY raw lumber *(add `+$1,000` if locally commissioned)* |
| Espresso-matched pedestal wood cladding + flush grain-matched dining inlay | $160 | $110 | Matches existing 6 espresso chairs |
| ***Subtotal — Mark 1 Pedestal & Table (DIY wood)*** | **$1,170** | **$835** | |
| **TOTAL — Full Mark 1 Table (DIY wood / Commissioned woodshop top)** | **$1,942 / ~\$2,942** | **$1,250** | Vs `$2k–$5k` mahjong / `$3.8k–$15k` casino |

*(Lumber tip: Espresso-stained 8/4 white oak or ash costs `$7–$10/BF` vs `$14–$22/BF` for FAS black walnut, has slightly higher stiffness $E_L = 12.3\text{ vs }11.6\text{ GPa}$, and matches Derek's existing espresso chairs and cabinetry cleanly.)*

### 4.3 Three Highest-Leverage Fabrication Choices for Derek's Shop
1. **Tab-and-Slot `3.0 mm` 304SS Welded Spine + Bolted Heavy Baseplate:** Plays directly to the `XLaserlab X1 Pro`'s 3 mm single-pass sweet spot with zero fixture tables needed, while heavy SendCutSend plates buy dead-rock stability cheaply.
2. **2-Plate SendCutSend `2.5 mm` Metal Cassette Skeleton + Bambu `PET-GF` Guides Lined with Slick UHMW-PE Tape:** Never trust 3D-printed PETG to hold bearing/belt preload over 10 years—let laser-cut metal hold ±0.05 mm datums forever while `Mark1`/`Mark2` prints complex card funnels, clamshell latches, and TPU snubbers (and `0.13 mm` UHMW-PE tape on printed card tracks eliminates plastic wear and card scuffing).
3. **Single 4-Layer JLCPCB Mother/Driver PCB:** Consolidating MCU, FOC/stepper drivers, Murata 300 kHz analog front-end, ultra-low-$I_q$ MOSFET latch, and blind-mate pogo landing pads onto one board eliminates 80% of failure-prone harness crimps inside a tight acoustic cavity.

---

## 5. Concrete Recommendations

1. **Close the Top Aperture During Every Shuffle (Hard Acoustic Requirement):** Build a **dedicated under-bezel gasketed `2.5 mm` SS/brass + wool-felt sliding shutter** rather than an open drop bay or dual-purpose elevator plug. This single choice buys **+23 dB** right in the 2 kHz paper-rustle band, works in both 2-deck Pitch and 1-deck Nerts, and protects the cassette from dinner crumbs and drink drips.
2. **Two-Stage Structural Isolation — Zero Wood Contact, True $f_n < 10\text{ Hz}$:** Hang the `4.5 kg` cassette strictly from the **welded 304SS pedestal spine** on **4× Silicone 30A shear bobbins ($f_n = 8.3\text{ Hz}$)** or **4× SS helical springs with silicone damping cores ($f_n = 6.6\text{ Hz}$, zero 10-yr creep)**—never bolt to the wooden top, and **never let Sorbothane touch finished wood or LVP**. Decouple the bezel-to-tabletop gap with a soft wool/silicone bellows.
3. **Pick Motor Drive + Bus Voltage Together, and Mandate `< 150 µA` Standby Cut:**
   - **Recommended drivetrain:** **FOC Gimbal BLDC (`GM2804`/`GM3506` + `AS5048A`) + self-locking `TR8×2` POM elevator** on a **12.8V 20Ah (`256 Wh`) UL1642-cell LiFePO₄ pack** (Dakota/Bioenno) — **0.07 Wh/shuffle**, **~3.3 Wh/Pitch night**, **10–12 months per charge** with a **reed-switch lid-wake latching MOSFET (`Iq ≤ 50–150 µA`)** and single-IC `BQ25798` USB-C PD charging. *(If Rig 1 proves `TMC2209` StealthChop2 simpler/quieter in practice, move bus to **25.6V 10Ah LiFePO₄** for full StealthChop headroom.)*
   - **Add a `$15` Smart-LVD M18/DeWalt hot-swap sled** using the same pedestal `XT60`/Anderson bay as an instant Thanksgiving backup without inheriting NMC indoor-storage or missing-LVD risks.
4. **Make Serviceability Top-Out, Floating-Contact, and Tool-Free:** Lift the `4.5 kg` cassette vertically through a magnetic walnut collar via flush bail handles; disconnect power via **6× Mill-Max 8 A pogo pins on a floating silicone carrier** (`0.7%` acoustic bypass) with a **short `INTERLOCK` pin** for zero-arc hot-swap; include a **Ricoh-style 1-latch clamshell feed deck** and snap-in D-shaft roller clips so a Thanksgiving jam clears in **10 seconds** and Year-2/4/6/8/10 Ricoh roller swaps take **1 minute**.
5. **Validate Acoustics & Power Early on Bench Rigs Before Cutting Hardwood:** Add two quick measurements to Rig 1–3 from [design-target-and-options.md](../design-target-and-options.md):
   - Measure **open-bay vs gasketed-shutter 1 m dBA** inside a plywood mock-up of Derek's vaulted room (`< 30 dBA` target closed).
   - Measure **bench sleep current (`µA` meter)** and **1-shuffle Wh** across `GM2804` FOC vs `TMC2209` before locking 12.8V vs 25.6V PCB power rails.
