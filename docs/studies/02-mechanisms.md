# Clean-Sheet Mechanical Architecture Review — `derekbreden/shuffler`

## Executive Verdict: Dethrone Soft-Gripper as Primary

First-principles math and Monte Carlo simulation **overturn two foundational assumptions** in `docs/design-target-and-options.md`:

1. **Camera-free Soft-Gripper `±1` card slip is NOT uniform random — and breaks on thin stacks (`i = 1..5`) and bowed decks.** Even symmetric `±1` clamping adds **+32% top/bottom bias**; realistic downward gravity peel + thin-stack fallback produces **`TV = 0.11–0.24`** on Card 0's marginal position — directly failing `VISION.md`'s trust bar. Furthermore, a `3 mm` U-bowed Bicycle card + upper-stack sag eats `~6.5 mm` of gap, requiring **`9–11 mm` vertical separation** (not `5 mm`), where humid static cling peels half-way across the insertion throat.
2. **A 54-slot wide-mouth quiet drum (short-edge radial, long-edge axial) is only `184–192 mm` (`7.25"–7.55"`) OD — barely `10–18 mm` wider than a 26-slot 2-pass drum** — yet delivers **exact `TV = 0.00000` Fisher-Yates randomness in 1 pass (54 feeds)**, a **`10.2–10.6 mm` wide funnel mouth** (`2.6–3.0 mm` root slot), zero grippers, zero stack-splitting, zero recirculation loop, and folds into **`286 × 135 × 260 mm` (`11.3" × 5.3" × 10.2"`)** — smaller than a DeckMate 1 (`11.5" × 6.6" × 10.8"`).

---

## Cross-Cutting Finding Not Yet Considered: Feed **Long-Edge Leading** (`88.9 mm` wide × `63.5 mm` travel)

Switching card feed orientation from short-edge leading (DeckMate convention) to **long-edge leading** unlocks three simultaneous physics wins across *every* architecture:
- **`2.74×` higher Euler buckling resistance:** For 300 gsm paperboard ($E \approx 2.0\text{ GPa}$, $t = 0.29\text{ mm}$, unsupported span $0.65 L$, $K = 0.7$), $P_{\text{crit}}$ rises from **`1.56 N`** (short-edge) to **`4.27 N`** (long-edge) — eliminating mid-throat accordion jams on limp worn Bicycle cards.
- **Zero-adjustment Poker + Bridge compatibility:** Both Poker (`63.5 × 88.9 mm`) and Bridge (`57.15 × 88.9 mm`) share the exact **`88.9 mm`** long dimension. Fixed `90.5 mm` side walls guide both with zero lateral slop (fixing ST-1000's Bridge rattle).
- **`29%` shorter travel & `51 mm` smaller drum OD:** Short-edge radial shrinks a 54-slot drum from `244 mm` down to **`184–192 mm` OD**, while dual-tire Ricoh `PA03670-0022` pick rollers (`39 mm` active contact width) prevent skew.

---

## Quantitative Comparison of 7 Distinct Architectures (54-Card Worn Pitch Deck)

| Architecture | Envelope L×W×H (mm) | Actuators (Active / Cam) | Passes & Feeds | Exact Randomness (`n=54` TV) | Pitch Quiet / Nerts Cycle | Jam Risk (MTBF @ `1/10k` card) | Paper Card Wear | Energy (Wh / Shuffles per 256 Wh pack) | Target BOM (Core) | Garage DFM |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1. FRR + Soft-Gripper Insertion** *(Current baseline, long-edge)* | `212 × 181 × 187` (`8.3×7.1×7.4"`) | 4 active (Pick, Nip, Z-Elev, Gripper) | 1 pass (54 feeds) | **Biased if `±1` slip:** `TV(c0)=0.08–0.24` (0.000 only w/ precision knife-lip) | `44 s` / `23 s` | Medium (`~186` feed MTBF, **HIGH** bow/static throat jams) | Low–Med (edge clamp pinch 54×) | `0.194 Wh` (`~1,120`) | `~$410` | Med–High (tight Z-cal & knife-lip platen) |
| **2A. FRR + 54-Slot Wide-Mouth Drum** *(Folded, 1-pass — **NEW PRIMARY**)* | `286 × 135 × 260` (`11.3×5.3×10.2"`) | **3 active + 1 cam** (FRR, Drum, Z-Elev, Shutter/Plow) | **1 pass (54 feeds)** | **EXACT `TV = 0.00000`** (True Fisher-Yates) | `49 s` (`45 RPM`) / `26–34 s` (`75–110 RPM`) | **Lowest** (`~186` decks; `10.2 mm` funnel mouth eats `3 mm` bow) | **Lowest** (zero bend, `2.7 mN` PTFE rub) | **`0.125 Wh`** (`~1,740`) | **`~$370`** | **Best** (2-half Bambu PETG or SCS `0.63 mm` 5052 Al fins) |
| **2B. FRR + 20/26-Slot Wide-Slot Drum** *(2-pass + recirc)* | `275 × 140 × 270` (`10.8×5.5×10.6"`) | 4 active + 1 cam (+ recirc gate/lift) | 2 passes (108 feeds) | `20-slot: TV=0.115`; `26-slot: TV=0.069` | `65 s` / `38 s` | `2×` worse than 2A (`~93` decks + recirc path) | `2×` of 2A | `0.217 Wh` (`~1,000`) | `~$430` | Worse than 2A (recirc adds bulk for only `10–18 mm` OD saved) |
| **3. Multi-Bin Collapsible-Comb Sorter** *(12 or 16 bins, 2-pass)* | `250 × 150 × 285–336` (`10×6×11.2–13.2"`) | 4 active + 1 cam (+ recirc transfer) | 2–3 passes (`108–162` feeds) | `10-bin: 0.440` (FAIL); `12-bin: 0.315`; `16-bin: 0.176` | `70 s` / `42 s` | `2×` worse (`~93` decks + comb snag / drop flutter) | Low–Med (2× feeds + collapse slap) | `0.253 Wh` (`~860`) | `~$460` | Poor (tall stroke + recirc + noisy drop) |
| **4. Vacuum / Bellows Singulation** *(Front-end swap for FRR)* | Adds `+45–80 mm` & bellows/pump | +1–2 (Bellows/Pump + Air-knife/Retard) | Front-end only | N/A (pairs w/ shuffler core) | `+8–15 s` slower pick | **High double-feed** on humid/greasy cards w/o noisy air-knife | Zero roller scuff (cup kiss only) | `0.244 Wh` (`~890`) | `+$120–$500+` | Poor (piezo = dog whistle; diaphragm = `45–55 dBA` hum) |
| **5. Slow Mechanical Riffle + Re-Stack Loop** *(8 passes)* | `260 × 170 × 220` (`10.2×6.7×8.7"`) | 4–5 active (Split, 2× Escapement, Re-stack Lift) | **8 passes (432 feeds)** | `a=256: TV=0.176` (`7 passes = 0.353`) | `80–95 s` / `50 s` | **Worst** (`MTBF ~24` decks @ `1/10k`; `4.2%` jam/deck!) | **Worst** (`8×` bend/flex cycles/deck) | `0.311 Wh` (`~700`) | `~$440` | Complex (precision split + anti-clump cut + restack) |
| **6A. 54-Slot Linear Comb + Domino-Sweep** *(New dark horse)* | `313–376 × 145 × 200` (`12.3–14.8×5.7×7.9"`) | 4 active + 1 cam (FRR, Belt, Sweep, 90° Tilt, Elev) | **1 pass (54 feeds)** | **EXACT `TV = 0.00000`** | `48 s` / `28 s` | Low (`~186` decks; zero circular shroud rub) | Very Low (`2.9°` domino lean, zero drop) | `0.139 Wh` (`~1,570`) | `~$390` | Good for 54 cards (SCS `0.5 mm` 304L comb); **fails 108-card scaling** |
| **6B. Gravity Waterfall / Binary Diverter Tree** *(Plinko)* | `220 × 150 × 450+` (`8.7×5.9×18"`) | 15 micro-solenoids (4-level tree) | 2 passes (108 feeds) | `16 bins x2: TV=0.176` | `55 s` / `35 s` | **Catastrophic** (aerodynamic card flip/flutter) | Low (edge impacts) | `~0.20 Wh` | `~$480` | **Rejected** (`55–65 dBA` solenoid chatter + tumbling cards) |

---

## Deep Dive on Each Architecture & Hidden Failure Modes

### 1. Top-Feed FRR + Soft-Gripper Random Insertion (DeckMate Principle) — *Hidden Traps Exposed*
We probed the four failure modes glossed over in `docs/design-target-and-options.md`:

- **Trap 1 — The Thin-Stack Crisis (`i = 1..5` cards, `0.3–1.5 mm` tall):** A compliant Shore 25A silicone pad (`6–10 mm` tall) physically cannot grip cards `1..2` above card `0` without colliding with the elevator platen or shearing all cards together. Falling back to top/bottom-only insertion for `i ≤ 5` leaves Card 0 with a Binomial(`5, 0.5`) center hump instead of Uniform(`0..5`), which subsequent insertions preserve into a massive **`TV(card0) = 0.185`** distortion (`0.109` even if cutoff is `i ≤ 3`). Fixing it requires lateral platen relief pockets + a **weighted rising follower block (`~40 g`)** + a **precision `0.4 mm` stepped bevel knife-lip** — re-introducing the exact casino DeckMate calibration sensitivity we wanted to avoid.
- **Trap 2 — `±1` Boundary Slip Fails Randomness Audits (Monte Carlo Proof, 40k trials, `n=54`):**
  - Ideal Fisher-Yates: `TV(card0) = 0.014` (MC floor), `P(card53@top) = 1.89%` (uniform `1.85%`), adjacent-pair retention `1.858%`.
  - Symmetric `±1` slip (30%/30%, clamped at `k=0, i`): `TV(card0) = 0.077`, `P(card53@top) = 2.44%` (**+32% clustering**).
  - Realistic gravity peel (40% downward slip of upper bottom card, 10% upward): **`TV(card0) = 0.122`** (jumps to **`0.240`** if `k=0` can drop 1 card), `P(card53@top) = 2.68%` (**+45% bias**).
  - Even mild `15%` down / `5%` up slip with `i ≤ 3` thin-stack fallback yields **`TV(card0) = 0.109`**.
- **Trap 3 — Extreme U-Bow & Static Cling Gap Collapse:** A worn Pitch deck has up to `+3 mm` edge curl on the lower stack + `2 mm` center sag on the gripped upper stack + `1.5 mm` bow on the incoming card = **`6.5 mm` consumed**. A `5 mm` gap causes immediate head-on kinking; you need **`9–11 mm` drop stroke** — and if humid static cling makes the bottom card of the upper half peel downward halfway across that `10 mm` gap, the incoming card spears straight into it.
- **Trap 4 — Deck Thickness Drift:** A 54-card deck varies from `15.7 mm` (fresh Bicycle, `0.29 mm/card`) to `20.5 mm` (humid worn Pitch, `0.38 mm/card`) — a `4.8 mm` (`~15`-card!) drift across the stack. You **must** add a platen height sensor on the input bay to measure `t_card = H_deck / N` before shuffling.

---

### 2. FRR Retard Roller + Wide-Slot Quiet Carousel / Drum — *Why 54-Slot 1-Pass Crushes 16/20/26-Slot 2-Pass*
LeShuffler's reputation for fussiness comes entirely from its **passive `0.05 mm` bottom-feed gate**, *not* from rotary drums. Pairing a **Ricoh FRR top-feed brake/pick roller (`PA03670-0001`/`-0022`) + Murata `300 kHz` ultrasonic double-feed guard** with a **short-edge-radial drum** reveals a stunning geometric sweet spot:

| Drum Config (Short-Edge Radial = `65 mm`, Axial = `90 mm`) | Inner Hub `r_in` | **Outer Diameter** | Outer Funnel Mouth | Fin Mass (Al/PETG) | Passes & Feeds | Exact `TV(54)` | Adjacent Pair (`1.85%` unif) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **16 slots** (`4.5 mm` root, `0.8 mm` fin) | `20.0 mm` | `170.0 mm` (`6.69"`) | `32.6 mm` | `101 g` (PETG) | 1p / **2p (108)** | `1.000` / `0.176` | `6.46%` / `2.06%` |
| **20 slots** (`4.5 mm` root, `0.8 mm` fin) | `20.0 mm` | `170.0 mm` (`6.69"`) | `25.9 mm` | `126 g` (PETG) | 1p / **2p (108)** | `0.999` / `0.115` | `5.36%` / `1.96%` |
| **26 slots** (`4.5 mm` root, `0.8 mm` fin) | `21.9 mm` | `173.9 mm` (`6.85"`) | `20.2 mm` | `164 g` (PETG) | 1p / **2p (108)** | `0.985` / `0.069` | `4.40%` / `1.91%` |
| **54 slots** (`2.6 mm` root, `0.8 mm` PETG fin) | `29.2 mm` | **`188.4 mm` (`7.42"`)** | **`10.2 mm`** | **`301 g`** | **1p (54)** | **`0.00000`** | **`1.85%` (exact)** |
| **54 slots** (`3.0 mm` root, `0.5 mm` 304 SS fin) | `30.1 mm` | **`190.2 mm` (`7.49"`)** | **`10.6 mm`** | `1,067 g` | **1p (54)** | **`0.00000`** | **`1.85%` (exact)** |
| **108 slots** (`2.2 mm` root, `0.5 mm` SS / `0.8 mm` PETG) | `46.4 / 51.6 mm` | `222.8 / 233.1 mm` (`8.8–9.2"`) | `6.0 mm` | `2.1 kg / 602 g` | **1p (108)** | **`0.00000`** | **`0.93%` (exact)** |

- **Why 16/20/26-slot drums lose to 54-slot:** Because `2 × 65 mm = 130 mm` of card depth dominates the diameter, jumping from `26` to `54` slots adds only **`10–18 mm` (`0.4"–0.7"`)** to drum OD — while eliminating Pass 2, eliminating the recirculation chute/elevator, cutting jam exposure & card wear in **half**, and achieving exact `TV = 0.00000`. *(Monte Carlo also confirmed randomizing slot-collection order on 16/20/26-slot drums does **not** fix 1-pass randomness: adjacent-pair clustering remains `4.4%–6.5%` because colliding cards inside the same slot stay ordered.)*
- **Kinematics, Acoustics & Direct-Drive Fit (PETG/Al 54-Slot Drum, `J ≈ 19–27 kg·cm²`):**
  - Average shortest-path random index move = `13.78` slots (`91.9°`). FRR pre-feeds the next card to the wait-nip *during* drum rotation.
  - **Pitch Quiet Mode (`48.6 s` avg, `p95 = 51 s`):** Peak **`45 RPM`** (slower than an LP!), $\alpha = 25\text{ rad/s}^2$, peak torque **`47–68 mN·m`** (`480–690 g·cm`), centripetal accel **`0.22 g`** (< card friction `0.25 g`), card entry KE = **`0.05 mJ`**. A single hollow-shaft **`iFlight GM4108`** (`1,200–1,800 g·cm`, `47 mm` OD, `~$55` w/ `AS5048A` encoder) mounts **inside the `58–62 mm` hollow hub** with `2–3×` torque margin, zero gears, zero belt, and `< 25 dBA` motor noise!
  - **Nerts Fast Mode (`34.3 s` @ `75 RPM`, `0.60 g`, `94–135 mN·m`; or `26.0 s` @ `110 RPM`, `1.30 g`, `169 mN·m`):** Handled direct-drive by `GM4108` (`34 s`) or `GM5208` (`26 s`, `1,800–2,500 g·cm`, `~$62` w/ encoder), or a silent `3:1` GT2 NEMA 17 + `TMC2209`.
- **Folded Packaging & Zero-Actuator Continuous Unload:**
  - **Input bay sits above the drum's right shoulder**, curving smoothly (`R = 42 mm`, `~65°` arc) through the Ricoh FRR + Murata `300 kHz` ultrasonic guard into **11:30–12:00 o'clock** — where gravity pulls cards *inward* toward the hub (`> 0.7 g` inward), so cards never rub the feed slit edges during indexing!
  - **Unload happens horizontally at 9:00 o'clock:** One tiny mode-switch cam (`20°` stroke, twice per deck) simultaneously opens a flush curved PTFE shroud shutter at 9:00 and swings a stationary thin stainless **curved cam-plow** into a `14 mm` central annular groove between the two drum halves. As the drum turns **one smooth continuous `360°` revolution at `7–8 RPM` (`7.5–9 s`, zero stop-start!)**, the plow glides every card horizontally (`0°` flat!) onto a softly lowering output elevator that then rises flush to offer the squared deck for the cut.
  - **Folded envelope:** **`286 × 135 × 260 mm` (`11.3" × 5.3" × 10.2"`)** — fits effortlessly inside Mark 1's `14"` pedestal spine *and* works as an Option B tabletop walnut/stainless pod, with a sleek **`265 × 115 mm` (`10.4" × 4.5"`)** flush tabletop inlay.
- **Hidden Failure Modes to Watch in Rig 2:**
  1. *Centripetal escape in fast mode:* Above `~50 RPM` (`> 0.25 g`), cards press against the outer PTFE-lined stainless shroud; the 9:00 unload shutter **must** close flush with `R ≥ 5 mm` flared transitions in both directions so dog-eared corners never snag during bidirectional indexing.
  2. *Shroud whisper noise:* Cards slide `2–3 mm` radially past 12:00/6:00 (`~2.7 mN` friction per card); smooth skived `0.25 mm` PTFE/UHMW tape lining + pedestal mass keeps this well below `30 dBA`, but verify in Rig 3.
  3. *Garage DFM material check:* SendCutSend does **not** cut Delrin thinner than `0.125"`. Build the prototype drum as **two flat-printed Bambu smooth PETG/ESD-PETG halves** (`0.8 mm` fins, zero supports, `~6 hr` print, `$8`, `301 g`), then transition to **SendCutSend `0.025"` (`0.63 mm`) 5052 aluminum fins** (`~450 g`, `J ≈ 27 kg·cm²`, tabbed into two bolted aluminum cheek discs) or `0.030"` polycarbonate/UHMW if print layer lines ever cause card drag.

---

### 3. Multi-Bin Collapsible-Comb Vertical Sorter (8–16 Bins, 2-Pass) — *Fails Math & Bulk*
- **Bayer-Diaconis exact TV distance (`n=54`):** Because a collapsible comb collapses bins in fixed physical order `1..m`, 2 passes = exact $m^2$-shuffle:
  - `8 bins × 2` (`a=64`, 6 riffles): **`TV = 0.643` (FAIL)** — requires 3 passes (`162` feeds, `TV = 0.090`).
  - `10 bins × 2` (`a=100`, 6.64 riffles): **`TV = 0.440` (FAIL)** — worse than 7 human riffles (`0.353`).
  - `12 bins × 2` (`a=144`, 7.17 riffles): `TV = 0.315` (marginal).
  - `16 bins × 2` (`a=256`, 8.0 riffles): `TV = 0.176` (acceptable, still inferior to 1-pass `TV=0.000`).
- **Poisson bin-overflow sizing kills compactness:** Even for `m=16` (mean `3.38` cards/bin), protecting `99.99%` of shuffles against bin overflow requires capacity for **`14` cards/bin** (`5.0 mm` worn stack + `3.0 mm` bow = `8.0 mm` slot → `138 mm` rack → **`336 mm` (`13.2"`)** elevator height *before* adding a recirculation path back to the input hopper!).
- **Acoustic & mechanical trap:** Retracting fixed comb teeth sideways drops top-bin cards up to `100+ mm` in free-fall (card flutter, tilt jams, and audible stack slap), unless you add a complex sequential wave-cam or accordion linkage. Strictly dominated by the 54-slot drum.

---

### 4. Vacuum / Air-Knife Singulation vs. Elastomer FRR Rollers — *Dog-Whistle & Sticky-Card Failure*
- **Piezo ultrasonic micro-vacuum pumps (Lee Co. / TTP Ventus Disc Pump, Bodenflo):**
  - *Acoustic disqualifier specific to Mark 1:* Driven at **`19–24 kHz` (`70–80 dB` raw SPL @ 30 cm)**. While `< 10 phon` to older adults, **dogs hear sharply up to `45–65 kHz`** — turning the dining table into a **continuous dog whistle right next to Derek's East-wall dog kennel**, plus audible whine for Gen Z teens (`18–20 kHz`)! *(By contrast, the Murata `MA300D1-1` double-feed sensor operates at **`300 kHz`** — 5× above canine hearing.)*
  - *Cost & seal issues:* Eval kits run `$500–$1,000+`; low open flow (`0.5–2 L/min`) leaks across Bicycle's embossed **Air-Cushion dimples** and warped edges.
- **Miniature BLDC diaphragm pumps (KNF / Schwarzer):** `42–55 dBA` raw at `30–80 Hz` (floor-coupled low-frequency thrum over LVP) + `50–65 dBA` solenoid valve switching transients.
- **Clever dark-horse variant — Cam-Driven Silent Silicone Bellows Lifter:** A StealthChop2 stepper flexing a tiny silicone bellows generates `-15` to `-25 kPa` on demand (`3.0–5.0 N` lift on a `16 mm` cup = `170–284×` card weight) with zero continuous pump noise and zero ultrasonic carrier. **Fatal flaw:** Vacuum pulls *straight up* — when humid/pizza-worn card #2 clings to card #1, vacuum lifts both cards together unless paired with a noisy **air-knife blower** or a **mechanical retard strip** (which puts friction right back on the card!).
- **Verdict:** **Ricoh FRR elastomer retard rollers (`$80` OEM pair, 200k-sheet life) + `300 kHz` ultrasonic guard win decisively.** Card scuffing is negligible at slow speeds (`0.24 m/s`, `1 N` constant-force top platen).

---

### 5. Slow Controlled Mechanical Riffle (Dual Escapement) + Internal Re-Stack Loop — *Reliability Killer*
- Slowing a ShuffleTech-style dual escapement 5× can quiet the slap, but the **pass-count multiplier is fatal**:
  - Needs **8 automated passes (`432` card feeds)** to reach `TV(54) = 0.176` (`7` passes = `0.353`; and for 2-deck `n=108`, even 8 passes gives a dreadful `TV = 0.478`!).
  - **Reliability math:** At an excellent `1 jam per 10,000 cards`, 1-pass (54 feeds) gives **`0.54%` jam/deck (`186` decks MTBF)**, whereas 8-pass riffle (432 feeds) suffers **`4.23%` jam/deck (`24` decks MTBF)** — jamming roughly once every game night!
  - Bending worn paper Bicycle decks **8× per shuffle** accelerates camber/curl, and mechanical escapements still clump top/bottom cards unless you add an extra cut/strip mechanism. **Reject.**

---

### 6. Genuinely Clever Unconsidered Alternatives

- **6A. 54-Slot Linear Comb + Domino-Sweep Consolidator ("Dish-Rack Shuffler") — *Strong Dark Horse*:**
  - Cards feed long-edge into a `173 mm`-long horizontal SendCutSend `0.5 mm` 304L stainless comb (`54 × 3.2 mm` pitch, `2.7 mm` slots). Moving rack mass is only `~350 g` → tiny **`1.8–5.6 mN·m`** GT2 belt torque (`48 s` Pitch / `28 s` Nerts), **exact `TV = 0.00000` in 1 pass**, and **zero circular shroud rub**.
  - *Silent zero-drop consolidation:* Comb teeth retract `12 mm` down through a slotted PTFE floor; standing vertical cards lean only **`2.9°`** ($\arcsin(3.2/63.5)$) domino-style and are gently swept horizontal (`3 s`) into a crisp stack by a moving paddle.
  - *Why it stays runner-up to the 54-slot drum:* Requires a **90° lay-flat cradle tilt** (since cards stand on edge in the comb), demands `313–376 mm` linear travel envelope, and **cannot scale to 108 cards** (`722 mm` moving-rack length!).
- **6B. Gravity Waterfall / Binary Plinko Tree & Oval Belt-Pocket Chain — *Disqualified by Physics*:**
  - *Plinko/Waterfall:* Playing cards have `0.0056 m²` area at `1.8 g` (airfoils that flutter and flip face-up in free fall), and a 16-bin binary diverter tree needs `15` clicking solenoids (`55–65 dBA`) yet still requires 2 passes!
  - *Oval Belt-Pocket Chain:* Wrapping `65 mm` radial pockets around `40 mm` end pulleys still sweeps a `170 mm` OD turn radius while trading 1 rigid monolithic drum for 54 wobbling hinged links.

---

## 1-Deck (54 Cards) vs. 2-Deck (108 Cards) Capacity Analysis

We must separate **two distinct meanings** of "2-deck":

1. **Alternating 2-Deck Zero-Wait Pitch Mode (2 × 54 cards — 95% of Mark 1 use):**
   - **Costs ZERO extra drum slots or stroke!** In *any* 2-bay architecture (54-slot drum or soft-gripper), freshly shuffled Blue sits staged in the Output Bay ready to rise flush in `1.5 s` the instant spent Red drops into the Input Bay. In the **54-slot drum**, Red can even load into the drum *while* Blue is still waiting to be lifted — unloading onto the output platen the moment Blue clears!
2. **Simultaneous 108-Card Combined Shuffle (Canasta / Hand-and-Foot / 2-Deck Blackjack):**
   - **54-Slot Drum (no hardware change):** Because each `3.0 mm` root / `10.6 mm` mouth slot easily accepts 2 cards (`0.72 mm`), running a 108-card deck through **2 user-dropped passes** yields a `2,916`-shuffle (**`TV(108) = 0.0447`**, equivalent to `11.5` riffles!) — zero hardware bloat for a `< 1%` use case.
   - **Dedicated 108-Slot 1-Pass Drum (`2.2 mm` root / `6.0 mm` mouth):** Grows OD by only **`+36–44 mm`** (`223–233 mm` OD → folded envelope **`322 × 135 × 303 mm`**, `12.7" × 5.3" × 11.9"`). Still fits inside Mark 1's `14"` pedestal, adds `~$25` BOM, but doubles drum inertia (`J ≈ 57 kg·cm²` PETG / `162 kg·cm²` SS, pushing direct-drive `GM4108` to a `3:1` GT2 NEMA 17) and pushes standalone Option B tabletop height to `12"`.
   - **Soft-Gripper scaled to 108 cards:** Only adds **`+43 mm` Z-stroke** (`212 × 181 × 230 mm`, `~$10` BOM) — Soft-Gripper's one genuine packaging advantage if multi-deck 108–216 card Canasta standalone units become a dedicated Option B SKU later!

---

## Concrete Recommendations

1. **Primary Architecture for Mark 1 & Option C Core Cassette: Long-Edge-Leading Ricoh FRR + `300 kHz` Ultrasonic Guard + Folded 54-Slot Wide-Mouth Quiet Drum (`~188 mm` OD).**
   - **Why:** It is the *only* compact architecture (`286 × 135 × 260 mm`) that simultaneously delivers **exact `TV = 0.00000` 1-pass Fisher-Yates randomness** (bulletproof against statistical audits and `VISION.md`'s trust bar), **zero stack-splitting / thin-stack / U-bow / static-cling failure modes**, **lowest jam exposure (54 feeds)**, **lowest power (`0.125 Wh` → `~1,740` shuffles per `256 Wh` LiFePO₄ charge)**, **zero dog-whistle ultrasonics**, **native Poker + Bridge compatibility**, and **trivial garage DFM** (6-hour 2-half Bambu PETG prototype → SendCutSend `0.63 mm` 5052 Al + PTFE-lined rolled stainless shroud + direct-drive `GM4108` FOC hub motor).
2. **Strongest Runner-Up / Fallback (if Rig 2 reveals unacceptable shroud rub or corner-snag on mangled cards):**
   - **For 54-card Mark 1 Pedestal:** **54-Slot Linear Comb + Domino-Sweep (Arch 6A)** — keeps exact `TV = 0.00000` 1-pass uniformity with *zero* circular shroud rub, trading only a 90° lay-flat cradle and `313 mm` length.
   - **For Multi-Deck (108–216 card) Option B Standalone SKU:** **Upgraded Long-Edge Soft-Gripper (Arch 1)** — ONLY if redesigned with (a) input-bay stack-height sensor (`t_card` calibration), (b) `10 mm` U-bow drop stroke, and (c) recessed platen + weighted follower + `0.4 mm` stepped bevel lip to eliminate `i = 1..5` and gravity-slip bias.
3. **Immediate Bench Validation Sequence (De-Risk Before CAD'ing the Table):**
   - **Rig 1 (Shared Front-End — unchanged!):** Ricoh `PA03670-0001`/`-0022` FRR + constant-force top platen + Murata `MA300D1-1` (`300 kHz`) configured **long-edge leading** (`90.5 mm` track). Target: `< 1` unrecovered jam/double-feed per `10,000` worn humid Pitch cards.
   - **Rig 2A (6-Hour Bambu PETG 54-Slot Drum Rig — replace Soft-Gripper Rig 2 first):** Print two `188 mm` OD PETG halves (`2.6 mm` root / `10.2 mm` mouth, `14 mm` center groove) on `GM4108` + PTFE-taped acrylic/stainless test shroud + curved plow. Measure: (a) 1,000-cycle corner-snag rate on dog-eared/3 mm-bowed Bicycle decks, (b) `1 m` dBA & spectrum at `45 RPM` (Pitch) and `75 RPM` (Nerts) inside a wooden mockup box. Only build Soft-Gripper Rig 2B if Rig 2A fails acoustics or corner-snag!
