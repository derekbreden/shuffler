# Ritual, Interface & Sensory Choreography Designer

## Ritual-First Interaction & Physical-UX Architecture (Grounded in `VISION.md`)

`VISION.md` sets a much higher bar than "silent automatic shuffler": the machine sits at the center of a family ritual — accepting a spent deck, holding the sacred trust of true randomness (zero camera, zero optical card reading), and **presenting an offering to be cut (or declined)**, including the niece's cut tradition (placing the cut half toward the dealer for goodwill vs. toward oneself in mock distrust). Every millimeter, sound, light, and timing beat below is derived directly from that ritual and Mark 1's `50–52"` dining table in the reflective vaulted room.

---

### 1. Center Offering Choreography — Comparing 4 Topologies (+ Unconsidered Unification)

In the selected **Top-Feed FRR + Soft-Gripper Random Insertion** core, **Station 1 (Input)** and **Station 2 (Output)** naturally sit side-by-side. Feeding along the **long edge (63.5 mm travel, 88.9 mm wide)** shrinks the core cassette to **`185 × 125 × 190 mm` (`7.3" × 4.9" × 7.5"`, ~3.5–4.0 kg)** with a **`97.5 mm`** center-to-center bay pitch and 29% shorter card travel per card than short-edge feed.

| Dimension / Tradeoff | **A. Single Sacred Spot** *(Recommended w/ Sub-Surface 180° Turret)* | **B. Twin Flush Bays** *(In / Out Side-by-Side)* | **C. Top-Surface 180° Platter** *(Lazy-Susan)* | **D. Detachable Flush-Docking Pod** *(Direct Top Cutout)* |
| --- | --- | --- | --- | --- |
| **Daily tabletop opening** | **`103 × 128 mm` (`4.1" × 5.0"`)** rounded squircle (`20.4 in²`) | `210 × 145 mm` (`8.3" × 5.7"`, `47.2 in²`) | `Ø260 mm` (`10.2"`, `82.3 in²`) | `215 × 175 mm` (`8.5" × 6.9"`, `58.3 in²`) |
| **Spill seam perimeter** | **`435 mm` (`17.1"`)** — smallest | `710 mm` (`28.0"`) | `817 mm` (`32.2"`) | `780 mm` (`30.7"`) |
| **360° cutting symmetry & Niece's Ritual** | **Perfect 360°:** zero In/Out labels; clear flat wood on all 4 sides | **Broken:** In-bay sits `30 mm` beside Out-bay — 1 of 4 cut directions lands directly on top of the active Input bay! | **Poor:** crescent dome/cover blocks 180° of cutting space | Same as B unless buried under an A-style altar |
| **Swap time (2-deck Pitch)** | **`~3.5–4.0 s`** (`0.8 s` grace + `0.9 s` drop + `0.8 s` turret + `1.2 s` rise) — feels unhurried & ceremonial; still finishes before score is written | **`~1.5 s`** (zero turret shift) | `~2.5 s` (still needs vertical elevator underneath to feed FRR!) | Depends on internal layout |
| **Jam / safety risk** | **Lowest** if core rotates (zero horizontal card pushing!). High if using linear deck pushers across seams. | **Lowest** mechanical axes (stationary core); trick-card drop risk if In-bay stays recessed | **Worst:** moving shear gap at tabletop height threatens fingers/cards | Added connector/alignment tolerance stack |
| **Pedestal envelope & BOM delta** | Turret swept **`Ø223 mm` (`8.8"`)** fits effortlessly inside 14–16" zero-wobble pedestal; **`+$55–65` BOM** (turret + flush shutter) | `200 × 140 mm` stationary; `$0` baseline BOM | Huge `Ø280+ mm` top structure + elevator; `+$90` BOM | `~4.5 kg (10 lb)` lifted at `26"` reach = **`29 N·m`** shoulder moment (fine monthly for travel, terrible for daily use) |
| **Acoustic isolation** | **Best (< 30–32 dBA):** single tiny aperture closed by flush shutter during 50 s shuffle | Good (`< 34 dBA`), 2 apertures to damp | Poor (large thin rotating disk acts as radiator) | Good when docked; `~37–38 dBA` standalone |

#### Two Unconsidered Alternatives That Unlock Major Wins:
1. **Sub-Surface 180° Rotary Turret Instead of an Internal Deck Shuttle (Saves Space + Kills Jam Modes):**
   - Never slide a loose, bowed 54-card stack horizontally off a shuttle into a hopper (bottom cards catch 0.3 mm seams). Instead, mount the **entire `185 × 125 mm` Core Cassette** on a silent slewing/lazy-susan bearing centered on the midpoint between Station 1 and Station 2 (`r = 48.8 mm`), driven `0° ↔ 180°` back-and-forth by a 4:1 GT2 belt + `TMC2209` StealthChop2 (zero slip rings — simple flexible umbilical loop!).
   - Peak inertia is only `0.0091 kg·m²` → rotating 180° in `0.9 s` requires **`6.8 N·cm`** motor torque (`< 25 dBA` inside pedestal) and sweeps only **`Ø223 mm` (`8.8"`)** vs. **`282–359 mm` (`11.1–14.1"`)** for a linear translating sled!
   - Rotating a whole deck 180° in-plane preserves face-down orientation and keeps every card aligned identically.
2. **Unify Topology A (Mark 1 Table) + Topology D (Travel Pod) via a Nested Two-Tier Service Collar:**
   - **Daily game night:** Lift only the tiny **`103 × 128 mm` (`245 g`)** flush armored dining lid → exposes **Topology A (Single Sacred Spot)**.
   - **Travel to a wedding / family home (or roller service in 5 years):** Unscrew 4 concealed brass thumbscrews from inside the pedestal door → lift the hidden `Ø260 mm` flush service collar → lift the **`~3.8 kg` Core Cassette** (with internal `38 Wh` 4S travel battery + blind-mate pogo dock to the pedestal's `256 Wh` LiFePO₄ pack) straight up out of the rotary cradle and drop it into a matching walnut desktop shell (which exposes **Topology B Twin Bays** on the road — zero turret weight to carry!).
   - Also solves the **serviceability trap**: you never crawl under a 180-lb table to swap a Ricoh roller or clear a taped card; the entire mechanism lifts out onto the kitchen island in 10 seconds.

---

### 2. The Physical Act of Cutting on the Machine (80-Year-Old + Fast Player + Niece's Ritual)

**Key ergonomic trap to avoid:** Do **not** raise the *platen* itself `+16–20 mm` proud above the table like a little tower. That strands the bottom half 18 mm in the air while the cut top half sits at `z = 0` on the tabletop (awkward two-level cut, lateral bump torque on the elevator lead screw, and fragile feel).

Instead, **stop the platen at `z = +1.5 mm` above the tabletop so the *entire 54-card deck* (`16–19 mm` thick) stands `+1.5` to `+19.5 mm` completely proud**, surrounded by a **`16 mm` wide × `6.0 mm` deep** smooth concave bronze/walnut finger valley:

- **Exact 80-Year-Old Finger Geometry:** Arthritic thumb CMC joints cannot tolerate tip-pinching a thin stack off slick wood (guidelines require `≥ 8–12 mm` undercut/lip or compressible grip so fingers transition from tip-pinch to a pain-free hook/cradle grip).
  - With the `65 × 90 mm` platen topped with **2.5 mm dense charcoal/espresso merino wool baize over 1.5 mm Poron XRD foam** sitting at `z = +1.5 mm` inside the `6.0 mm` deep finger valley:
  - Fingers drop **`7.5 mm` vertically below the bottom card** (plus `~2 mm` felt/Poron compression = **`~9.5 mm` effective undercut** on all 4 sides!).
  - **Lifting the whole deck (declined cut):** Full 17 mm side-walls stand proud in open air; fingers drop effortlessly into the valley to cradle underneath.
  - **Cutting for the Niece's Ritual:** Cutter grabs the top half (`z = +10` to `+19.5 mm`) in open air, sets it softly onto the flat hardwood tabletop just outside the `103 × 128 mm` collar (`~93–118 mm` center-to-center — natural one-hand span in **all 360° directions**, toward dealer or toward self). Wool baize friction (`μ ≈ 0.50`) holds the **remaining 8 mm bottom half** dead-still instead of skittering like an air-hockey puck on slick wood. The dealer then drops fingers cleanly into the `7.5 mm` valley to hook that thin 8 mm bottom half effortlessly, sets it on top of the cut half (now a full 17 mm stack!), and deals.
- **No Protruding Magnetic/Mechanical Alignment Stops on Top:** Any proud pin or lip fights cutting fingers. Instead, the `16 mm × 6 mm` finger valley itself has a **`20.6°` slope** (`tan 20.6° = 0.38 > μ_card_bronze ≈ 0.22`), so a casually dropped deck naturally glides square into the `65 × 90 mm` nest! (Bridge cards `57.15 mm` wide sit with `3.9 mm` per side and get softly registered against the FRR datum wall by a passive sub-surface spring guide — zero shims or switches.)
- **CRITICAL `VISION.md` CATCH — The "Knuckle-Tap to Decline the Cut":** Players universally knock/tap the top of a presented deck (`200–800 g`, `50–150 ms` impulse) to say *"I'm good, deal 'em."* The output elevator **must mechanically lock / dead-stop** at `z = +1.5 mm` (zero spring bounce under a knock!) and firmware **must ignore brief impulses on a presented deck** so the machine never flinches or swallows the deck when someone declines the cut!
- **Reach Reality on a 52" Table:** Edge-to-center is `26"` (`660 mm`; `~790 mm` from seated shoulder, requiring `~165–190 mm` gentle forward lean for a 5th-percentile elderly player). Keeping Mark 1 at **`50–51"` soft-square** (vs. 54") trims `25–50 mm` of reach while preserving full 6-chair comfort.
- **Optional Luxury Upgrade to Consider:** Instead of bare espresso wood around the `4.1" × 5.0"` collar, an **`11"` (`Ø280 mm`) flush wool-felt cutting medallion** puts plush baize beneath *both* cut halves (omnidirectional cut diameter = `256 mm`). Tradeoff: larger `0.75 kg` daily lid and a `4.5–6 mm` perimeter bevel vs. the ultra-clean `103 × 128 mm` (`245 g`) lid where bare wood stays 100% continuous.

---

### 3. Zero-Screen Edge Cases & Silent Communication (Zero OLED, Zero Beeps, Zero Camera)

#### A. How to Detect Missing Cards (53 vs. 54 vs. 52) Without Modes or Menus
A load cell cannot distinguish 53 from 54 cards (card weight varies `±15%` across wear/humidity/stock; 1 card = `1.78 g`). Only the **300 kHz ultrasonic through-beam sensor** in the FRR gate counts exact cards `N` with zero imaging capability.
- **Session-Adaptive Count Logic (Zero Switches):**
  - **Odd counts (`N ∈ {49, 51, 53, 55}`):** *Always* flagged — virtually no family game uses an odd deck (53 = 54-card Pitch missing 1 under the table, or 52-card deck with 1 stray Joker; 55 = Red/Blue Pitch cross-contamination!).
  - **Session memory (`N_session`):** Once a Pitch session establishes `N_session = 54`, even a **2-card loss (`52 ≠ 54`)** is caught immediately!
  - **Effortless game switch (Pitch 54 → Nerts 52):** Deck 1 at 52 triggers one non-blocking gentle heads-up; the player simply takes it and plays. When Deck 2 *also* counts 52, firmware sees two consecutive 52-card decks and silently updates `N_session = 52` (still catching 51-card Nerts losses!).

#### B. Dignified Silent Communication ("Butler Body Language" + Indirect 2200 K Hearth Light)
Use **zero visible LED dots** — only a recessed **`0.8 mm` satin-brass light slit** around the collar bouncing **2200 K candlelight amber** indirectly off brushed metal, paired with **elevator choreography**:

| State | Elevator Motion Choreography | Recessed 2200 K Brass Hairline Light |
| --- | --- | --- |
| **Dining / Idle / Offering Ready** | Dead-still, rock-solid at `+1.5 mm` | **Completely DARK** (fades off over `1.5 s` once deck is presented — the cards alone own attention) |
| **Shuffling Underground** | Flush bronze/felt shutter closed (`z = 0 mm`, zero pit for Pitch tricks!) | **Ultra-slow candlelight breathe** (`0.25 Hz`, 4 s cycle, dim) — confirms machine accepted the deck even while `< 32 dBA` silent |
| **Missing Card (e.g., `53 < 54`)** | **"Polite Short-Stop Hesitation":** rises to `6 mm` *short* of full height, **pauses `0.6 s`** (unmistakable silent throat-clear!), then completes the last `6 mm` so it never locks you out | **Steady calm warm terracotta-amber** until deck is lifted (never frantic blinking!) |
| **Extra Card (e.g., `55 > 54`)** | **"Overflow Hesitation":** rises `+4 mm` *high*, pauses `0.6 s`, settles cleanly back to `+1.5 mm` | **Steady calm warm terracotta-amber** until lifted (immediately exposes Red/Blue deck mix-up!) |
| **Low Battery (`≤ 20%`, ~3–4 nights left)** | Normal motion (256 Wh 8S 10Ah LiFePO₄ lasts **~19 three-hour Pitch nights** at `11.4 Wh/night`!) | **Shown ONCE on lid-lift wake-up only:** 3 slow amber arcs on the pedestal-door side, pointing to the battery bay (discrete charge bar lives *inside* the magnetic door) |
| **Unrecoverable Jam (`< 1/10,000`)** | Auto-retries reverse 10 mm up to 3× silently first; if truly wedged, **instant torque cutoff** (never creases a card) & parks bay open | **Slow dignified double-heartbeat amber-red pulse** — pull cassette straight up in 10 s to clear gently |

#### C. Zero-Switch Auto-Detection: 2-Deck Pitch vs. 1-Deck / 4-Deck Nerts (Solving the Priming Paradox!)
**Critical trap we caught:** Relying solely on *"Station 2 empty → rise immediately"* fails when priming Deck #2 during Pitch Hand #1 — Station 2 *is* empty, so Deck #2 would pop right up into the center of the table during Trick #2 where players throw tricks!

**Clean Zero-Switch State Machine (Dual Acoustic Pace Included):**
1. **Default on wake (`1-DECK` mode — handles Nerts, Hearts, Spades, Pitch Deck #1):**
   - Drop Deck → Station 2 empty → shuffles at **brisk-quiet `20 s` pace (`~36–38 dBA`)** → rotates 180° → **rises immediately**!
   - In **Nerts**, 4 players run sequentially in **~85–90 s total** right during score tallying — zero buttons or menus.
2. **Entering `2-DECK PITCH` mode (zero switches, two natural paths):**
   - *Path 1 ("Tuck on Drop"):* Set Deck #2 down and rest your palm lightly on it for `1.0 s` (`> 250 g`) → machine tucks it silently below and latches **`2-DECK ROTATION`**.
   - *Path 2 (Automatic Forgiveness):* Even if you drop Deck #2 and walk away during dealing, it rises in `20 s` (still during Pitch bidding, before Trick #1). Rest your palm gently on top for **`1.2 s`** (distinguishable from a `0.1 s` knuckle-tap!) → it tucks smoothly under and latches **`2-DECK ROTATION`**.
3. **Once in `2-DECK ROTATION` (Hands #2–#72):**
   - Drop spent Red → `0.8 s` grace beat → silent swap (`~3.7 s`) → shuffled Blue rises proud!
   - Lift Blue → flush shutter closes (`z = 0 mm` so Pitch tricks glide across with zero snag) → Red shuffles in **whisper background mode (`50–55 s`, `< 30–32 dBA`)** → once done (`~90 s` before the hand ends!), shutter opens and empty Station 1 platen returns flush at `z = 0 mm` ready for spent Blue!
4. **Retrieving the Last Hidden Deck (End of Pitch / Switching to Nerts):**
   - Deliberate press-and-release (`300–1500 g` for `0.2–0.8 s` → release to `0 g`) on the empty flush pad summons the hidden deck and resets to `1-DECK` mode.

#### D. Face-Up Drops, Crooked Drops, Coffee Mugs, Tricks & Pizza Boxes
- **Face-Up Drops (Do NOT add an optical albedo sensor!):** A single-point reflection sensor is unreliable across white-backed/custom decks and 7-of-Clubs vs. Ace-of-Spades, *and* breaks the strict zero-optical trust pledge of `VISION.md`. Instead, the **high-contrast dark charcoal/espresso felt pad + deliberate `0.8–1.0 s` grace beat before descent** makes a bright white face-up card visually unmistakable to the human hand releasing it — letting you flip it or add a forgotten card before the elevator even moves!
- **Mugs, Pizza Boxes, Forearms, Trick Cards, Half-Decks (Multi-Gate Load-Cell Filter):**
  - `< 60 g` (1–30 cards, Pitch tricks `7–11 g`, cut half `48 g`): **Ignored.**
  - **`75–125 g` sustained steady for `0.9 s`:** **Accepted as a deck!**
  - `> 135 g` (2 stacked decks `195 g`, empty mug `320 g`, full mug `500 g`, pizza box `1.2 kg`, resting elbow `2 kg`): **Rejected** (pad stays locked flush; subtle amber halo if stationary > 2 s).
  - *Lightweight 95 g plastic cup edge case:* Add one low-cost perimeter/height guard (non-imaging break-beam or horizontal ToF across `z = +30 mm` — physically blind to card faces!) that rejects any object taller than `30 mm` or overhanging the `74 × 100 mm` rim even if it weighs exactly `96 g`.
- **Crooked / Overhanging Deck Protection (Zero Card Crunching):**
  1. `20.6°` chamfered finger valley self-centers decks dropped within `±11°`; anything skewed `> 20°` visibly teeters on the rim and splits weight off the platen (`< 75 g` → refuses to start).
  2. First `12 mm` of descent is **torque-capped at `< 1.5 N` (`150 g`)** via `TMC2209` StallGuard / FOC current limit — softer than a finger. If a stray card corner snags, the elevator immediately glides back up flush (`0.3 s`) with zero bend or crease!

---

### 4. Spill-Proof Flush Dining Lid & Everyday Use (Zero Visible Rubber, Zero Handle)

#### Solving Nebraska Seasonal Wood Movement (`20% → 65% RH`)
A solid `180 mm` walnut plug swells **`2.6–3.7 mm`** between dry Lincoln winters and humid summers — guaranteed to jam shut or open crumb canyons.
- **Construction:** Bond **`4 mm` bookmatched espresso hardwood veneer** onto a **`2 mm` laser-cut 304L stainless backing plate** (`6.0 mm` total thickness, **`245 g`**, 30× stiffer than solid wood, zero warp). Seat it inside a **`1.5 mm` satin-bronze flush bezel ring** mounted on an expansion-slotted marine collar.
- **Shared-Depth Genius:** That exact **`6.0 mm` lid thickness IS the `6.0 mm` deep finger-scoop valley** when removed — zero recessed bowl, zero moving surround collar!
- **Result:** Permanent **`0.40 ± 0.05 mm`** hairline seam year-round.

#### 3-Barrier Invisible Spill Architecture (Marine Flush-Hatch Physics)
1. **Surface (`z = 0`):** `0.40 mm` oiled wood-to-satin-bronze hairline — **zero visible rubber gaskets or seams.**
2. **Outer Stainless Gutter Directly Under the Seam (`z = -7` to `-25 mm`):** Laser-welded 304L stainless trough (`94 mL` holding volume) piped via `1/4"` silicone tubing down the pedestal spine into a **magnetic `500 mL` stainless drip cup** behind the battery door. Spilled soda/water drops straight down the `0.40 mm` seam *directly into the outer gutter* before building hydrostatic head.
3. **Raised Inner Dam + Concealed Silicone Wiper (`z = -6 mm`, 4 mm inboard of seam):** Compressed `0.8 mm` by lid mass + **4 hidden N52 hold-down magnets (`~12 N` clamp, zero rattle under plates)** — physically blocks capillary seepage toward the card bay. Even with the **lid OFF during game night**, a `0.6 mm` 10° micro-bevel on the bronze ring + the same outer gutter diverts creeping tabletop drink spills away from the cassette!

#### Effortless Zero-Handle Opening — Unconsidered Best Solution: **Motorized "Wake the Table" Lift + Magnetic Coaster Backup**
- **Reject corner push-pop / seesaw lids:** Setting a heavy casserole dish or mug on the push corner tips the lid up during dinner!
- **Recommend Dual-Redundant Opening:**
  1. **Primary ("Wake the Table"):** One discreet satin-bronze capacitive/tactile button hidden **under the tabletop apron** (out of sight, instant reach from Derek's seat). Press once → the existing `35 N` output elevator silently pushes the flush `245 g` lid **straight up `+18 mm`** right into your palm (`0.088 J` = `0.000024 Wh`!). Tuck the compact `4.1" × 5.0"` lid into its felt-lined magnetic slot inside the pedestal door.
  2. **Fail-Safe (Dead Battery):** A turned walnut-and-brass **Magnetic Lift Coaster** (`2× N52` magnets, `~22 N` pull through 4 mm wood — `9×` safety margin!) sits naturally on the table/sideboard as a real coaster and lifts the lid mechanically in 1 second if the battery ever hits 0%.

---

### 5. Crisp, Opinionated Recommendations for Mark 1

1. **Lock Topology A (Single Sacred Spot, `103 × 128 mm` daily lid) powered by a Sub-Surface 180° Rotary Turret (`Ø223 mm` swept) holding a removable `7.3" × 4.9" × 7.5"` Long-Edge Core Cassette.** It delivers the exact ceremonial purity of `VISION.md`, perfect 360° space for the niece's cut ritual, smallest spill seam (`17.1"`), `< 32 dBA` acoustics, 10-second top-lift servicing, and clean travel/commercial modularity (Option B Twin-Bay shell).
2. **Present the platen at `z = +1.5 mm` (wool baize over Poron) inside the shared `6.0 mm × 16 mm` (`20.6°`) scalloped finger valley — NEVER on a `+18 mm` raised tower.** Lock the platen solid against knuckle-taps so declining the cut feels dignified and grounded.
3. **Commit strictly to Zero-Camera, Zero-Optical-Face, Zero-OLED, Zero-Beep:** Use the 300 kHz ultrasonic counter + session memory (`54` vs `52`), "Polite Hesitation" elevator motion (`-6 mm` low for missing card, `+4 mm` high for stray card), indirect 2200 K hairline light (dark at rest), load-cell + `1.5 N` soft-torque guard, and `0.8–1.0 s` grace beat.
4. **Build the `6 mm` 304L-armored walnut lid with marine outer gutter + 500 mL pedestal catch cup + motorized under-apron lift (+ Magnetic Coaster fail-safe).** Leave the lid **ON** for Rolling Green Shuffle and dining; pop it cleanly for Pitch (`2-deck < 32 dBA`) and Nerts (`1-deck 20 s auto-pace`).
5. **Size the Mark 1 soft-square top to `50–51"`** (sweet spot between 6-chair perimeter comfort and 80-year-old reach to center) and decide early between the **minimal `4.1" × 5.0"` flush collar** (recommended default: zero dish, tiny 245 g lid) vs. the **luxury `Ø11"` flush wool-felt cutting medallion** (casino baize under both halves of the cut).
