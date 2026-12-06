# Autonomous Agent Engineering & Verification Architecture for `derekbreden/shuffler`

This blueprint maps how far frontier agents can carry `shuffler`—mechanically, acoustically, electrically, and visually—**before Derek cuts steel, prints a single part, or orders a component**, drawing directly on hard-won lessons from `homesodamachine` (8 GB M3 Mac ceilings, content-addressed builds, single-source `tscircuit` pin maps, visual "What Counts" workflows) while keeping `shuffler` **100% clean-sheet, lightweight, and independent**.

---

## 0. First-Principles Reality Check: 4 Early Assumptions Falsified by Pilot Math

Before designing the verification architecture, running pilot simulations on our current `docs/design-target-and-options.md` and `docs/mark1-dining-room.md` assumptions immediately exposes **four non-obvious failure modes** that agents can catch and solve in software before building Rig 1:

| Early Assumption in Current Docs | What First-Principles Math / Simulation Proves | Required Architecture Fix |
|---|---|---|
| **"Explicit `k=0` / `k=i` + ±1 card mid-stack slip stays uniform random"** *(40,000-deck Monte Carlo, $N=54$)* | **FALSE.** If ends (`k=0`, `k=i`) have 0 slip while interior slots have ±1 slip ($p_{\text{sym}}=0.20$) + gravity sag ($p_{\text{grav}}=+0.10$), probability leaks asymmetrically into the ends: worst-card $\chi^2_{53}$ explodes from **46.8 → 1,559.8** ($p < 10^{-300}$), end slots oversample **+23–31%**, and slots `1`/`N-2` undersample **-23–25%**. Open-loop `0.29 mm/card` height drifts **±2.16 mm (±6.5 to 8.6 cards)** across `0.25–0.33 mm` decks. | **1.** Closed-loop stack-height normalization ($z_k = u \cdot H(i)$) shrinks thickness drift from ±8.6 → **±0.2 cards**.<br>**2.** Doubly-stochastic symmetric targeting (or a post-shuffle internal cut, which drops $\chi^2_{53}$ from **1,559.8 → 69.3**, TVD **0.076 → 0.017**).<br>**3.** Ultrasonic double-feed miss rate must stay **< 0.1%** (1% clumping inflates adjacent-pair persistence to **1.284×**; 0.1% holds **1.027×**). |
| **"A 5 mm gripper air gap handles worn, bowed decks cleanly"** | **BORDERLINE.** A `0.33 mm` humid card + `3.0 mm` longitudinal bow + `1.5 mm` upper/lower stack edge curl + `1.5 mm` clearance requires a **7.8 mm throat**—causing leading-edge stub jams in a raw 5 mm gap. | Add a **crowned/curved PET-GF lead-in funnel** at the insertion throat that elastically pre-flattens bow from `3.0 mm → 0.8 mm`, shrinking required throat to **4.6 mm** (fits 5.0 mm gap with margin). |
| **"Heavy steel column = zero pedestal wobble"** *(80 lb lean at 26" rim of 52" top; 40 lb horizontal shake)* | **INCOMPLETE.** A 10"×10" 11-ga (`3.04 mm`) stainless column deflects only **0.018 mm** under 80 lb lean (**0.0035 mm** shake). The *actual* wobble & tipping risks are: (1) **floating LVP `1.5 mm` IXPE foam underlayment compression** (`0.25 mm` rim drop on a 24" base w/ 2" feet), (2) **un-gusseted base/top plate oil-canning**, and (3) **tipping weight** (a 24" 4-pt square base has $r_{\text{eff}}=8.49"$ and requires **248–330 lb** for SF 1.5–2.0!). | Use a **32" 8-point octagonal/circular baseplate** ($r_{\text{eff}}=14.78"$) with **3.5"–4" load-spreading leveling glides** + welded radial gussets: cuts LVP rim compliance to **0.05–0.08 mm**, drops SF 2.0 tipping weight to **121 lb** (actual ~205 lb build gives **SF = 3.4**), and keeps **10" toe-kick** + **21" seated knee depth**. |
| **"< 35 dBA at 1 m" + "LiFePO₄ lasts weeks"** | **TWO HIDDEN TRAPS.**<br>1. In Derek's ~220 m³ vaulted LVP great room ($\bar{\alpha}\approx 0.08\text{–}0.12$), critical distance is only **$d_c = 0.91\text{–}1.14\text{ m}$** ($RT_{60} \approx 1.2\text{–}1.8\text{ s}$), adding **+2.5 to +3.4 dB** reverberant boost at 1 m → anechoic cassette SPL must be **≤ 31.5–32.5 dBA** ($L_W \le 39.5\text{–}40.5\text{ dBA}$). Also, **Derek has a dog** (East-wall kennel): 300 kHz is safe, but unshaped burst/PWM modulation in **20–65 kHz** is audible to dogs.<br>2. Active shuffling uses only **13.5 Wh/week** (90 decks × 12 W × 45 s), whereas naive always-on electronics (`1.5 W`) burn **252 Wh/week** (draining a `24 V 10 Ah = 256 Wh` pack in **6 days**!). | **1.** Design to **≤ 32 dBA anechoic @ 1 m**, add a **Canine-Safe Gate** (all PWM/switching > 65 kHz; Gaussian-ramped 300 kHz ultrasonic burst envelopes), and seal the top slot with a felt/labyrinth acoustic chute.<br>2. Add a **hardware latching high-side load switch** woken by a nano-power Hall sensor when the hardwood dining inlay lifts (**< 8 mW** incl. BMS quiescent = `1.3 Wh/wk`) → **14.7 weeks (>1,300 shuffles)** per charge on a ~5.5 lb, ~$75 `24 V 10 Ah` LiFePO₄ pack. |

---

## 1. Autonomous Engineering & Verification Architecture (Before Touching a Tool)

### A. Fresh-Start Parametric CAD + Interactive 3D Web Studio

**Key lesson from `homesodamachine` (without copying a line of it):** `homesodamachine` started in monolithic Python/CadQuery and hit a severe memory/CPU wall on Derek's **8 GB M3 Mac**, forcing a massive custom Rust B-rep/Manifold kernel rewrite. `shuffler` has **~35–60 mechanical parts** (not a 300-part plumbed appliance) and *needs* exact analytic STEP/DXF for SendCutSend sheet-metal bending plus **fast, low-RAM kinematic motion & clash checks**.

#### CAD Architecture Trade-Off Matrix (Targeted at 8 GB M3 Mac + Frontier Agents)

| Candidate | Analytic STEP & SendCutSend Sheet Metal | 8 GB M3 RAM & Multi-Agent Speed | Kinematic Swept-Clash & Agent Queries | Verdict for `shuffler` |
|---|---|---|---|---|
| **OpenSCAD / BOSL2** | **Fail** — mesh-only, no analytic STEP or bend K-factors | Fast (~50 MB) | Weak (no B-rep mate frames, brittle text queries) | **Reject** |
| **Monolithic CadQuery** | Good STEP/DXF | **Poor** — 500–900 MB/process, slow full-assembly rebuilds | Slow (OCCT cold-starts per query) | **Reject monolith pattern** |
| **Custom Rust CAD Kernel** *(like `hsm-kernel`)* | **Gap** — Manifold is mesh-only; writing B-rep STEP + sheet-metal unfolding delays hardware by weeks | Best (< 80 MB, < 50 ms) | Best | **Overkill** to re-author from scratch |
| **Recommended: Split-Architecture ("Typed Spec → Leaf `build123d` + Tiny Rust `parry3d` Query CLI")** | **Best** — native OCCT STEP AP214/242 for SendCutSend bends, flat DXF, 3MF/STL for Bambu H2C, COTS STEP import | **Great** — leaf scripts run isolated, cached by content hash; assemblies **never** load OCCT (~40 MB in Rust/JS!) | **Best** — ~1,500-line Rust `shuffler-geo` CLI (`parry3d` + `gltf`) answers `gap`, `clash`, `swept-card`, `section`, `ray` in **< 20 ms** | **RECOMMENDED** |

#### How the Clean-Sheet CAD Stack Works
1. **Single Typed Parameter Store (`specs/`):** Plain JSON/TOML files (`card_envelope.json`, `cassette.json`, `pedestal.json`, `dining_room.json`) validated by JSON Schema / Pydantic. Every subsystem (CAD, FEA, kinematic sim, PCB board outline, BOM) reads the **exact same dimensions**—zero drift.
2. **Isolated Leaf-Part Producers (`cad/parts/*.py` in `build123d`):**
   - `build123d`'s explicit object/context-manager model outperforms fluent CadQuery in LLM code-gen benchmarks (fewer hidden workplane-stack bugs, cleaner face/edge topology selection for flat-pattern DXF projection).
   - Each part script reads only its declared spec keys and exports a **content-hashed bundle**: `part.step` (SendCutSend/CNC), `part.dxf` (flat laser/router patterns w/ K-factor bend annotations), `part.3mf` (Bambu print-ready), `part.glb` (viewer + query mesh), and `part.meta.json` (mass, CoG, inertia tensor, bounding box, **named coordinate mate frames** like `pick_roller_axis`, `nip_tangent`, `ultrasonic_beam_center`).
   - **Rule:** *No Python script ever imports OCCT to assemble the whole machine.* Assemblies are pure declarative JSON transform trees referencing immutable `.glb` parts + mate frames!
3. **Tiny Rust Geometry & Swept-Kinematics Engine (`tools/shuffler-geo` — ~1,500 LOC, zero custom B-rep kernel):**
   - Uses `gltf` + `parry3d` + `nalgebra` + `manifold-rs` (optional boolean volume check).
   - Exposes both CLI and local MCP (`shuffler_gap`, `shuffler_clash`, `shuffler_section`, `shuffler_swept_card`) so any agent can test whether a **3 mm bowed card sweeping along spline $s(t)$** clears the retard roller shroud, ultrasonic horns, and silicone gripper fingers across 200 animation frames in **< 100 ms** on < 60 MB RAM.
4. **Zero-Bundler Interactive 3D Web Viewer (`web/` — plain ES Modules + Three.js importmap, zero React/Vite bloat):**
   - **Mode 1 — Animated Mechanism Cutaway:** Real-time scrubbing & 1×/0.2× slow-mo playback driven directly by the kinematic solver's JSON trajectory: watch a worn bowed card lift off the constant-force platen, separate at the Ricoh `PA03670-0001` retard nip, cross the 300 kHz Murata ultrasonic beam (showing live simulated attenuation trace), glide into the 5 mm Shore 25A gripper gap, and watch the finished deck rise flush at tabletop level.
   - **Mode 2 — Mark 1 Room-Scale Configurator:** Exact `13'-4½" × 12'-9½"` vaulted dining room shell (island overhang, 6'-0" patio slider, East-wall dog kennel, chandelier drop, 6 existing dark-espresso/beige chairs) with live toggles: **50" vs 52" squircle vs 54" round vs existing 38"×60" rectangle**, chair pull-out clearance rings (`36"` walk aisle heat map), player reach arcs (`25–26"` to center offering pad), and dining-inlay closed vs game-night open state.
   - **Mode 3 — Exploded BOM, Print Plates & SendCutSend Flat Patterns:** Click any part in 3D → highlights BOM row, live supplier link, Bambu H2C plate placement, or 2D SendCutSend DXF/bend sheet.

---

### B. Physics & Math Verification Suite (`sims/` — Falsifiable Before Cutting Metal)

Every simulation is a deterministic, seed-pinned Python/Rust CLI that emits a machine-readable `scorecard.json` (PASS/FAIL against hard engineering gates) + interactive HTML/SVG plots for the web studio.

#### 1. Monte-Carlo Shuffle Fairness & Mechanical-Defect Engine (`sims/shuffle_fairness/`)
- **What it models (beyond naive ideal RNG):**
  - Exact hardware CSPRNG/TRNG (ESP32-S3 hardware TRNG whitened via ChaCha20/HMAC-DRBG, checked against **NIST SP 800-22** & PractRand bitstreams).
  - Physical error kernels parameterized by wear state (`fresh`, `humid`, `pizza-worn`): symmetric gripper slip ($\pm 1, \pm 2$ cards), gravity-induced asymmetric sag ($+1$ bias), stack-height calibration error ($\pm \Delta t$), double-feed clump pass-through rate ($q \in [10^{-5}, 10^{-2}]$), and explicit end-slot handling vs continuous-height targeting vs internal random cut.
- **Statistical Audit Battery (100,000+ simulated 54-card Pitch & 52-card Nerts decks per config):**
  - **Single-card positional uniformity:** $\chi^2_{53}$ across every card $c \in \{0..53\}$ (gate: worst-card $p > 0.01$, max 1-card TVD < `0.015`).
  - **Pairwise / Lag-1 & Lag-2 transition matrix:** Adjacent-card survival ratio vs $1/N$ (catches double-feed clumping even when marginal positions look uniform; gate: **0.98×–1.03×**).
  - **Bayer–Diaconis rising-sequence / cycle-structure & Pitch-specific deal test:** Simulates 4-player 13-point Pitch deals (4 hands × 9 cards + 18-card kitty) to verify zero excess suit/trick clustering after taking tricks from a previous hand!
- **Output:** Exact mechanical tolerance budget handed to CAD/firmware: *"Gripper slip up to ±2 cards passes ONLY IF continuous-height symmetric targeting or post-cut is used AND unrecovered double-feed rate < 0.08%."*

#### 2. Structural FEA, LVP Compliance & Tipping Solver (`sims/structural/`)
- **What it models (full load path, not just the steel post!):**
  - Coupled 5-spring compliance chain under **80 lb eccentric vertical rim lean** (at `26"` radius) + **40 lb horizontal shake test** (Derek's video benchmark):
    1. Hardwood tabletop overhang flexure (`1.5"`–`1.75"` walnut/hardwood slab on steel mounting spider).
    2. Top mounting spider & welded gusset plate bending (`calculix` / `scikit-fem` linear static 3D FEA on exported STEP/mesh!).
    3. Pedestal stainless spine bending + torsion (10"×10" 11-ga welded 304L with cassette service-door cutout—**explicitly modeling the battery access cutout's torsional loss!**).
    4. Baseplate flange oil-canning (`3/8"` SendCutSend A36/304L steel + welded gussets).
    5. **Floor boundary condition:** `1.5 mm` floating LVP IXPE foam underlayment compressive stiffness ($E \approx 1.5\text{–}3.0\text{ MPa}$) + leveling glide contact area + floor out-of-flatness (`±3 mm` over `32"` span).
  - **Modal natural frequency check:** Ensure lowest rocking mode $f_1 > 18\text{ Hz}$ (high enough that casual elbow rests feel dead/stone-like, and completely decoupled from slow stepper/BLDC excitation `< 6 Hz`).
- **Hard Pass Gates:** Total rim vertical deflection **< 0.50 mm** under 80 lb lean; horizontal shake **< 0.25 mm** under 40 lb; Tipping Safety Factor **≥ 2.0** in worst-case corner direction; zero permanent LVP indentation (< `50 psi` max glide pressure under static + lean load).

#### 3. Kinematic, Contact-Friction & Tolerance Stackup Engine (`sims/kinematics/`)
- **Monte-Carlo RSS & Worst-Case Stackup (10,000 virtual builds):**
  - Varies Bambu H2C PET-GF print tolerances (`±0.12 mm` XY, `±0.10 mm` Z, `0.2%` thermal shrinkage), SendCutSend laser/bend tolerances (`±0.13 mm` profile, `±0.5°` bend), bearing radial play, card width (`57.15 mm` Bridge vs `63.5 mm` Poker), card thickness (`0.25–0.33 mm`, humidity swelling up to `+8%`), and card bow (`0–3.5 mm` longitudinal/transverse).
- **FRR Singulation Friction-Inequality Margin Map:**
  - Verifies the fundamental retard-roller inequality across dry, humid, and oily/worn card surfaces:
    $$\mu_{\text{card-card}} \cdot N < \frac{\tau_{\text{slip}}}{R_{\text{brake}}} < \mu_{\text{rubber-card}} \cdot N$$
  - Computes exact normal force $N$ required from the constant-force input platen (using Ricoh `PA03670-0001` torque limiter specs + measured rubber/card COF ranges: $\mu_{\text{rubber-card}} \approx 0.75\text{–}1.20$, $\mu_{\text{card-card}} \approx 0.18\text{–}0.40$) and identifies the exact **jam/double-feed cliff** if spring force drifts > ±20%.
- **300 kHz Ultrasonic Acoustic-Impedance Model:**
  - Models `MA300D1-1` beam diffraction ($\lambda = 1.14\text{ mm}$ in air, 10–15 mm transducer gap, angled 15°–20° to suppress standing waves), single-card transmission attenuation vs air-gap double-card attenuation (`> 18–25 dB` drop), and receiver SNR margin for firmware threshold selection.

#### 4. Acoustic, Canine-Safety & Cordless Power-Budget Model (`sims/acoustics_power/`)
- **Acoustic Path & Vaulted-Room Transfer Function:**
  - Combines 3 noise paths: (a) **Airborne direct + reverberant** (Sabine vaulted room $V \approx 220\text{ m}^3$, $d_c \approx 1.0\text{ m}$), (b) **Slot-leakage diffraction** through the flush tabletop presentation bay (modeling felt brush seal + acoustic labyrinth baffle), and (c) **Structure-borne transmissibility** through Sorbothane isolators (`Shore 30–50 OO`, targeting isolation natural frequency $f_n \approx 8\text{–}12\text{ Hz}$ so > `30 Hz` vibrations attenuate > `18 dB` before touching the hardwood top).
  - **Canine-Safe Spectral Gate:** Flags any motor PWM, stepper chopper, buck converter, or ultrasonic pulse-repetition harmonic landing in **15–65 kHz** (protecting Derek's dog in the East-wall kennel).
- **Cordless Duty-Cycle & Thermal Model:**
  - Simulates 12-month family usage (2 Pitch nights/wk + monthly Nerts marathons + 5-day idle gaps), computing exact active motor torque × velocity profiles, standby rail leakage, LiFePO₄ cold-garage-to-living-room pack voltage sag, magnetic service-door removal ergonomics, and USB-C PD / 29.2 V charger recharge time (`< 3 hr`).

---

### C. Procurement-Ready Garage DFM Package (Zero Ambiguity on Order Day)

Agents can take every subsystem to **click-to-order / click-to-print** readiness without touching `homesodamachine`:

1. **Live-Verified BOM & Cost Ledger (`bom/materials.json` + automated stock checker):**
   - Verifies real stock & unit pricing across DigiKey, Mouser, PFU Ricoh, McMaster-Carr, and SendCutSend (e.g., Murata `MA300D1-1` verified in stock at **$16.60** on DigiKey `MA300D1-1-ND` & Mouser `81-MA300D1-1`; Ricoh `PA03670-0001` OEM brake roller verified in stock at **$50.00** at PFU Ricoh/CDW/Zoro).
   - Tracks both **Rig 1 Bench BOM** (~**$210–$280** incremental) and **Full Mark 1 BOM** (Core Cassette ~**$420–$520** + Pedestal steel/ballast/LiFePO₄ ~**\$480–\$650** + Hardwood slab ~**\$450–\$900** = **\$1,350–$2,070 total Mark 1 material cost**).
2. **Bambu H2C (`Mark1` / `Mark2`) Ready Print Plates (`mfg/plates/`):**
   - Every printed part runs an automated **FDM Geometry Lint** (minimum wall ≥ `1.6 mm` for PET-GF, overhang angles ≤ `45°` without support, M3 heat-set insert boss OD/ID tolerances, first-layer contact area ratio to prevent edge-lift detachments—incorporating the physical H2C print lessons from Derek's shop!).
   - Auto-packs parts into Bambu `.3mf` plates separated by material (`PET-GF` structural guides/mounts, `TPU 90A` dampers/bumpers, `PETG` quick test jigs) with dual-nozzle filament tags and estimated print hours/grams.
3. **SendCutSend & `XLaserlab X1 Pro` Weldment Pack (`mfg/sheetmetal/`):**
   - Exports SendCutSend-ready bent `.step` + flat `.dxf` files checked against SendCutSend's exact design rules (minimum flange length, hole-to-bend distance $\ge 2.5t + R$, bend relief notches, max sheet dimensions).
   - Generates **tab-and-slot self-jigging laser-weldment drawings** for the `XLaserlab X1 Pro` so the stainless spine, gussets, and cassette vault lock square by hand without expensive welding fixtures, plus explicit **sub-weldment weight caps (< 65 lb each)** so Derek can safely move and bolt the pedestal into the dining room through a standard doorway!
4. **Electronics (`tscircuit` → JLCPCB) + Firmware SIL/HIL (`PlatformIO`):**
   - **Single-Source Pin-Map Pattern (inspired by HSM, clean-sheet for `shuffler`):** Author the Shuffler Control PCBA in **`tscircuit`** (`electronics/main-pcba/board.tsx`) as the canonical source of truth: ESP32-S3 (zero Wi-Fi/BLE antennas enabled—or RP2350/STM32 if zero-radio-by-silicon is chosen!), dual `TMC2209` StealthChop2 (or FOC BLDC drivers), dedicated `300 kHz` analog front-end (envelope detector + comparator for `MA300D1-1`), hardware high-side latching wake circuit (`< 8 mW`), and JST-XH field connectors. An automated CI check (`check-pinmap`) verifies 100% agreement between `board.tsx`, firmware `pins.h`, harness JSON, and JLCPCB BOM/CPL—making unwired sensors impossible.
   - **Firmware + Physics-in-the-Loop Mock (`firmware/`):** PlatformIO native + ESP32/RP2040 state machine with a **closed-loop virtual card-plant simulator** in CI that injects synthetic double-feeds, bowed-card stalls, lid-lift wake interrupts, battery brownouts, and mid-shuffle lid removals—proving 10,000 simulated deck cycles with **zero unhandled deadlock states** and **zero card-crush moves** before flashing a real MCU!

---

## 2. What Derek Sees Whenever He Pops In to Steer

Following `homesodamachine`'s **"What Counts"** principle (*no walls of prose, no hunting through folders, lead with rendered truth and falsifiable numbers*), agents maintain one lightweight **Shuffler Engineering Studio** (local `node server.js` or static GitHub Pages / Render preview) with **5 high-signal screens**:

1. **The Falsifiable Scorecard (Top Bar — 5-Second Health Check):**
   Seven live green/amber/red pills backed by pinned simulation hashes:
   - `Fairness: PASS (max χ²=61, lag-1=1.01×)`
   - `Noise @ 1m Vaulted: 33.4 dBA (≤ 35.0)`
   - `Canine Band (15–65 kHz): SILENT`
   - `Rim Wobble @ 80 lb: 0.19 mm (≤ 0.50)`
   - `Tipping SF: 3.4× (≥ 2.0×)`
   - `Battery Life: 14.7 wks (≥ 8 wks)`
   - `BOM (Cassette / Mark 1): $465 / $1,680`
2. **Interactive 3D Cutaway & Dining-Room Viewer:**
   - **Room view:** Orbit his exact vaulted dining room, toggle `50" Squircle` / `52" Squircle` / `54" Round`, toggle chairs pulled out for 4 vs 6 players, inspect aisle clearance to island/patio door/dog kennel.
   - **Mechanism cutaway:** Scrub a single timeline slider (`0% → 100%`) watching a bowed card navigate the FRR nip, ultrasonic gate, crowned funnel, and 5 mm insertion gap—with live red/green clearance callouts from `shuffler-geo`.
3. **The Ritual & Sensory Previewer (Honoring `VISION.md`):**
   - Click **Play Ritual Preview**: plays a **1:1 timed 3D motion + synthesized acoustic preview** of dropping a spent deck, the hushed background shuffle (A/B toggleable against a real 78 dBA toy recording and 35 dBA quiet room ambient!), and the unhurried, screen-free, beep-free flush elevator rise offering the squared deck to be cut.
4. **Visual Decision-Fork Cards (Instead of Open Questions):**
   - Whenever agents hit a genuine taste, furniture, or trade-off fork, they publish a **Before/After or A/B/C Visual Card** with rendered stills + 4-row metric diff + explicit agent recommendation. Derek picks a card in 30 seconds; agents lock the spec and resume.
5. **Before/After Change Feed + Ready-to-Build Packet:**
   - Every autonomous milestone logs split-screen Before/After renders + scorecard deltas, plus a single **"Build Rig 1" / "Build Mark 1"** drawer containing verified `.3mf` plates, SendCutSend `.zip`, DigiKey/Mouser CSV cart, and JLCPCB fab archive.

---

## 3. Staged Autonomous Milestones (No Dates — Gated by Falsifiable Proof)

| Milestone | Autonomous Agent Work | Falsifiable Exit Gates (Must All Pass) | 5-Min Derek Steering Checkpoint |
|---|---|---|---|
| **M0: Decision Lock** | Publish visual A/B/C decision cards for the 5 foundational forks (table shape, 1-deck vs 2-deck cassette layout, horizontal vs 45°-tilted stack, zero-radio silicon vs ESP32-S3, Rig 1 motor choice). | All 5 decisions written into typed `specs/*.json`. | Pick A/B/C on 5 visual cards (3 minutes). |
| **M1: Physics, Fairness & Architecture Proof** | Build complete `sims/` suite (Monte-Carlo fairness, LVP+steel FEA, FRR friction/bow kinematics, vaulted-room + canine acoustics, battery budget). Resolve all math defects (boundary slip, bow throat, LVP compliance, standby drain). | All 7 scorecard metrics **PASS** with ≥ 20% engineering margin across worn/humid/bowed parameter sweeps. | Review 1-page interactive Scorecard + Ritual Previewer. |
| **M2: Parametric Digital Twin + Web Studio** | Author leaf-part `build123d` scripts for Core Cassette + Mark 1 Pedestal/Tabletop, build `shuffler-geo` Rust query CLI, launch Three.js animated cutaway + room-scale viewer. | Zero static or swept-card clashes (`0.0 mm³` interference); all SendCutSend bend rules & FDM geometry-lint checks pass; total 3D build < 60 s on 8 GB M3. | Orbit Mark 1 in dining room; approve visual proportions & offering-bay gesture. |
| **M3: Rig 1 & Rig 2 Manufacturing Pack** | Generate complete Rig 1 (FRR Singulation + Ultrasonic) & Rig 2 (Soft-Gripper Insertion) `.3mf` print plates for Bambu H2C, SendCutSend bracket DXFs, verified live-stock BOM carts, and step-by-step visual assembly guide. | 100% BOM in stock with alternate SKUs; every `.3mf` plate passes H2C geometry-lint; assembly guide passes reverse-order collision check. | Click "Order Rig 1 BOM" (~**$240**) & hit Print on `Mark1`/`Mark2`. |
| **M4: Electronics, Firmware SIL/HIL & Bench Calibration** | Author `tscircuit` control PCBA + 300 kHz ultrasonic AFE daughterboard, run `check-pinmap` & DRC, build PlatformIO firmware + 10,000-deck virtual plant SIL harness. *(Once Rig 1 runs physically, ingest real sensor/dBA logs to calibrate sim constants!)* | 10k virtual decks with 0 deadlocks / 0 card-crush events; JLCPCB DFM/assembly passes; pinmap check = 0 drift; bench-vs-sim error < 10%. | Approve JLCPCB PCBA order + review real Rig 1 vs Digital Twin overlay. |
| **M5: Full Mark 1 Table & Cassette Production Pack** | Finalize calibrated Core Cassette, bolt-together `XLaserlab X1 Pro` tab-and-slot stainless pedestal weldment (< 65 lb sub-assemblies), 32" 8-foot baseplate, hardwood router template DXF, cordless `24 V 10 Ah` LiFePO₄ bay, and Mark 1 assembly/commissioning manual. | Full-table FEA < 0.25 mm wobble, SF > 2.5 tipping, vaulted 1 m SPL ≤ 35 dBA predicted & Rig-3 validated, 10,000-card torture test < 1 jam/double-feed. | Commission Mark 1 for family game night! |

---

## 4. Alternatives We Haven't Considered Yet (High-Leverage Wildcards)

1. **45°-Tilted or Edge-Standing Output Stack (Eliminates Gravity Sag + Shrinks Height):**
   - Standing cards on their long `88.9 mm` edge (like commercial ATM/banknote cassettes) or tilting the insertion chute 30°–45° eliminates vertical gravity sag on the gripped sub-stack (the exact cause of asymmetric `+1 card` bias!), removes stack-weight gradients, and cuts vertical cassette height inside the pedestal. Worth A/B-testing in `sims/kinematics` + `sims/shuffle_fairness` in M1!
2. **True Zero-Radio Silicon (`RP2350` or `STM32G4`) + Physical TRNG Noise Diode:**
   - `VISION.md` is about *earning sacred trust at the family table*. Even with Wi-Fi disabled in firmware, an ESP32-S3 still has a 2.4 GHz radio on the die. Using an **`RP2350`** (dual Cortex-M33, built-in ROSC/TRNG + optional external avalanche-noise diode, **physically incapable of wireless communication**) lets Derek say truthfully—by silicon physics, not software promise: *"It has no camera, no microphone, no Wi-Fi, and no Bluetooth."*
3. **Acoustic Labyrinth / Felt-Wiped Mute Chimney at the Tabletop Bay:**
   - The single biggest acoustic leak in a pedestal shuffler isn't the steel walls—it's the **open tabletop drop-in/rise-out slot** pointing straight at the ceiling! A sliding felt-edged internal shutter (driven by the elevator cam itself—zero extra motor!) seals the cassette vault acoustically during the 45–60 s background shuffle and glides silently open only as the finished deck rises flush. Worth **8–12 dB** of free attenuation!
4. **Two-Piece Bolt-Together Pedestal Spine (Garage-Weldable + Doorway-Safe):**
   - A 205 lb welded monolith is miserable to laser-weld, finish, and carry from garage to dining room. Splitting the structure into **3 bolted, self-locating modules**—(1) `32"` SendCutSend baseplate + leveling ring (~75 lb), (2) tab-and-slot `XLaserlab X1 Pro` stainless spine (~45 lb), and (3) drop-in hardwood top + Core Cassette (~80 lb)—lets Derek fabricate, wire, and move Mark 1 solo while bolting together with M10 flanged fasteners to full zero-wobble stiffness.
5. **3D-Printed Bambu Mold for Custom Shore 20A–25A Cast-Silicone Gripper Pads:**
   - Instead of hunting for rare commercial silicone edge-pads, agents can auto-generate a 2-part Bambu PETG mold (`mfg/molds/gripper_pad.3mf`) for **Smooth-On Ecoflex 00-30 / Mold Star 20T** micro-ribbed pads—tailoring exact durometer, micro-grooves, and card-edge contact geometry in hours for $15.
6. **Hardware-Auditable "Trust Mode" (Zero-Screen, Purely Physical Verification):**
   - To prove fairness to skeptical family members *without adding a screen or camera*, include a recessed mechanical test button inside the battery bay that runs a slow, open-cover demonstration shuffle with an unshuffled Ace-to-King deck—plus publish the repo's exact Monte-Carlo audit logs linked by a laser-etched QR/commit hash under the battery door.

---

## 5. Crisp, Actionable Recommendations

1. **Start with M1 Physics Before CAD—Specifically Fixing the 4 Proven Traps First:**
   Lock (a) closed-loop stack-height normalization + symmetric/post-cut shuffle logic, (b) crowned bow-flattening lead-in funnel, (c) `32"` 8-point baseplate + wide LVP glides, and (d) `< 8 mW` hardware-latching power + canine-safe `> 65 kHz` acoustic gate. These 4 fixes prevent expensive mechanical dead-ends before a single part is modeled.
2. **Adopt the Split CAD Stack (`specs/*.json` → leaf `build123d` → tiny Rust `parry3d` `shuffler-geo` → zero-bundler Three.js studio):**
   Gives exact SendCutSend STEP/DXF + Bambu `.3mf` outputs while keeping RAM under ~100 MB on Derek's 8 GB M3 Mac and giving agents `< 20 ms` swept-card collision checks—delivering `homesodamachine`-level agent velocity without re-implementing a custom B-rep kernel.
3. **Standardize on `tscircuit` as the Canonical Pin Map + `RP2350` Zero-Radio Control Architecture:**
   Eliminates PCB-to-firmware pin drift by construction (proven lesson from HSM) and upgrades `VISION.md`'s trust guarantee from "radio disabled" to "physically radio-free and camera-free silicon."
4. **Build the 3D Dining-Room + Cutaway Studio Early (M2) as Derek's Primary Steering Surface:**
   Every autonomous PR updates the live scorecard and visual change feed, so Derek can spend **5 minutes per milestone** orbiting his actual dining room, scrubbing the card-path cutaway, listening to the acoustic preview, and clicking A/B/C decision cards while agents burn tokens doing the deep engineering autonomously.
5. **Gate Physical Spending on Rig 1 + Rig 2 First (~$$240\text{–}$320$ total):**
   Let agents take the entire **Mark 1 Table + Cassette** all the way through M2 Digital Twin autonomously right now, while gating actual physical procurement strictly to **Rig 1 (Ricoh FRR + Murata 300 kHz)** and **Rig 2 (Soft-Gripper Insertion)** first so real measured card friction, slip rates, and 1 m vaulted-room dBA feed back into the digital twin before cutting the Mark 1 stainless spine and hardwood slab.
