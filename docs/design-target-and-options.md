# Design Target & Options

This document captures the full problem statement, mechanism trade-offs, and product options from the initial investigation so the project can be picked back up cleanly whenever we decide to build.

---

## 1. The Origin Story & Real-World Bar

The design target starts at a real multi-generational family dining table (Gen Z through a grandfather in his eighties):

- **What gets played:**
  - **~95%:** **13-point, 54-card Pitch** (single standard deck with Jokers; hands last 2–4 minutes; the deal rotates around the table every hand).
  - **Nerts:** Multi-player solitaire where each of ~4 players shuffles their own 52-card deck between rounds.
  - **Rolling Green Shuffle:** 4+ decks mixed face-down on the table by hand between hands (manual washing is already part of the game).
  - **~1% other games:** 95% of which are single 52/54-card decks.
- **Why mechanical shufflers have been universally rejected:**
  1. **Noise (the instant dealbreaker):** Cards exist to bring the family to the table to talk. Cheap battery/USB shufflers shriek in the ear's most sensitive 2–5 kHz band and drown out conversation.
  2. **Ease of loading & unloading:** Splitting a deck accurately into recessed side slots or digging fingers into a deep well fails older hands and anyone who already dislikes shuffling. **"Drop one whole stack in, lift a shuffled stack out"** is both the human bar and a clear sellable differentiator.
  3. **Respect for physical cards:** Must handle normal, worn, slightly bowed paper/linen decks (Bicycle/Bee) gently without scuffing edges, requiring sleeves, or demanding 100% plastic poker decks.
  4. **Furniture-grade dignity:** No hollow plastic toys on the dining table.

---

## 2. Mechanism Architectures Evaluated

| Mechanism | Drop 1 Stack / Lift 1 Out? | True 1-Pass Randomness? | Acoustics Potential | Verdict |
| --- | --- | --- | --- | --- |
| **Dual-hopper riffle** (Amazon toys, ShuffleTech) | No (split into 2 wings, repeat 3–7×) | No (mechanical riffle; often incomplete mix) | Poor (high-speed card slap) | **Rejected** — wrong UX and noisy physics |
| **Inverse riffle** (Lotus V2 / silent stepper variant) | Partial (drop 1 stack → lift 2 piles, restack 3–7×) | No (1 bit/card/pass) | Good if direct-drive + felt | **Rejected as primary product** — manual restacking still feels like a chore/toy |
| **Gearless belt crank / riffle cradle** (zero motor) | No (split into 2 trays) | No (1 riffle per pass) | Best (~35–42 dB paper only) | **Fun craft side-project**, not an appliance-grade 1-drop solution |
| **Automated flat "wash" machine** (mahjong-style) | Yes (in theory) | Empirically strong, hard to prove | Very quiet | **Rejected** — mahjong tiles work because they are rigid magnetic 3D blocks; re-stacking 54 thin, bowed 0.28 mm paper sheets without flipping a card face-up or kinking an edge is a robotics trap |
| **Multi-bin sorter** (e.g., 8–16 bins, Shuffle-o-matic) | Not without complex auto-restack | Needs 2+ passes | Quiet if slow | **Rejected** — more bulk/complexity than direct random insertion once 1-pass auto-output is required |
| **Camera-free Top-Feed FRR + Soft-Gripper Random Insertion** *(Target)* | **Yes** (drop once, rises flush) | **Yes** (uniform Fisher-Yates in 1 pass) | **< 35–38 dB** when slowed to 45–60 s inside a damped mass enclosure | **Selected target architecture** |

---

## 3. Target Architecture: One Quiet Core, Two Packaging Modes

![Pedestal Dining Table and Core Cassette Architecture](../diagrams/pedestal-and-cassette.svg)

### Inside the Core Cassette (~7" × 5.5" × 7" sealed damped module)

1. **Top-Feed Constant-Force Input Bay:** Drop a whole 52/54-card deck flat into an open bay. A spring/constant-force platen keeps feather-light, identical normal pressure on the top card from card #1 to card #54.
2. **ATM / Document-Scanner Singulation Gate (FRR):** A grooved pick/feed roller advances the top card against a **torque-limited brake/retard roller** (proven Ricoh/Fujitsu/Canon/ATM architecture). High rubber-to-card friction lets 1 card slip cleanly through; lower card-to-card friction causes the retard roller to hold back any hitchhiking second card.
3. **Zero-Camera 300 kHz Ultrasonic Double-Feed Guard:** A matched through-beam ultrasonic pair (e.g., Murata `MA300D1-1`) checks for the air gap between two stuck cards — immune to black-core Bicycle stock and physically incapable of imaging card faces. If a double-feed is detected, the roller pauses and backs up 10 mm to re-pick.
4. **Forgiving Soft-Gripper Random Insertion:** A hardware TRNG picks uniform slot $k \in \{0 \dots i\}$. A silent direct-drive belt/lead-screw elevator aligns the output stack, wide Shore 20A–30A silicone side pads clamp intact card edges and lift the upper sub-stack **~5 mm**, and the incoming card glides gently across the open air gap (explicit `k = 0` bottom lift and `k = i` top drop eliminate boundary bias). Because there is no camera mapping card IDs to exact slots, a ±1 card boundary slip never jams and stays uniform random.
5. **Flush Rise-Out Presentation:** When complete, the output elevator raises the finished deck flush with the top bezel so even stiff or arthritic fingers lift it effortlessly.
6. **Zero-Gear Silent Drive:** Direct-drive gimbal BLDC (`SimpleFOC`) or `TMC2209` StealthChop2 motors on rubber GT2 timing belts inside a heavy stainless-steel / hardwood-damped housing mounted on Sorbothane elastomer isolators.

---

## 4. Product & Packaging Options to Consider

The same sealed Core Cassette unlocks three distinct paths — or a staged progression from personal prototype to commercial product:

### Option A — The Center-Pedestal Dining & Card Table *(Best for Family Living Rooms)*
- **Form:** A 50–54" round or soft-square solid-hardwood dining table seating **4 comfortably and 5–6 cleanly** — no corner legs, no awkward sagging extender leaf.
- **Why center pedestal wins:**
  - **Zero knee clash:** Perimeter stays ~26" clear underneath; the deep shuffler housing lives inside the heavy central pedestal column.
  - **Rotating-dealer ergonomics:** Unlike a casino poker table (one fixed dealer), Pitch and Nerts rotate around the table — a flush center bay puts drop-in/rise-out within easy reach of every chair.
  - **Massive acoustic vault:** Heavy wood/steel pedestal + acoustic lining + elastomer suspension drops slow background shuffling below quiet living-room ambient (**< 35 dB**).
  - **2-deck zero-wait Pitch flow:** Alternate two contrasting 54-card decks (e.g., Red and Blue). Drop the spent Red deck into the center recess → the freshly shuffled Blue deck rises flush immediately; Red gets an unhurried 45–60 s shuffle during the next hand. (Nerts runs 4 decks sequentially in a quiet ~25 s standard mode during score tallying.)
  - **Everyday dining disguise:** A flush matching hardwood inlay lid covers the center well for dinner.
- **Immediate real-world Mark 1 testbed:** Replacing Derek's own ~38" × 60" dining table in his `13'-4½" × 12'-9½"` vaulted dining room — see [`mark1-dining-room.md`](mark1-dining-room.md) for room photos, clearances, zero-wobble stiffness requirements, and cordless LiFePO₄ pedestal power. Mark 2 (additional family homes) follows once Mark 1 proves itself on family game night.

### Option B — Standalone Weighted Tabletop / Side-Table Appliance *(Fastest Commercial SKU)*
- **Form:** The exact same stainless-steel + walnut/hardwood Core Cassette packaged as a heavy, self-contained countertop/side-table appliance (think a sleek espresso grinder or home soda appliance, not a plastic gadget).
- **Who buys it:** Home poker hosts who don't want to saw a hole in an existing table, multi-deck Canasta / Hand-and-Foot players (tall-stroke 2–4 deck variant), serious family card groups, and players with arthritis or limited hand dexterity.
- **Target economics:** Holding a ~4:1 retail-to-BOM ratio (matching the `homesodamachine` benchmark), a **\$1,500–\$2,500** retail appliance supports a generous **\$350–\$550 BOM** — plenty for OEM scanner/ATM rollers, silent BLDC/StealthChop drives, ultrasonic double-detect, machined/welded stainless enclosure, and solid wood trim.

### Option C — Modular Flush-Mount Drop-In Cassette *(Unifies A & B)*
- Design the mechanical & acoustic pod **once** with a removable top trim bezel:
  - Drop it into a weighted walnut/stainless cradle → **Standalone Appliance** (Option B).
  - Drop it into a routered cutout inside a custom pedestal dining table (or any poker host's table) → **Built-In Table System** (Option A).

---

## 5. When Ready to Build: Suggested First Validation Rigs

Rather than CAD'ing a full enclosure or table up front, the mechanism de-risks cleanly in three small benchtop rigs with objective pass/fail numbers:

1. **Rig 1 — Worn-Deck Singulation Bench:** Off-the-shelf Ricoh/Fujitsu brake + pick roller set (`PA03670-0001` / `PA03670-0022`) + constant-force top-feed tray + Murata `MA300D1-1` ultrasonic guard + `TMC2209`/gimbal drive, torture-tested across fresh, humid, bowed, and pizza-worn 54-card Pitch decks (target: **< 1 jam or unrecovered double-feed per 10,000 cards**).
2. **Rig 2 — Soft-Gripper Forgiving Insertion Bench:** Two Shore 25A silicone side pads + silent elevator running 1,000 full 54-card cycles with statistical permutation audits (confirming ±1 card boundary slip produces uniform shuffles and zero edge kinks).
3. **Rig 3 — Calibrated Acoustic Benchmark:** Standardized 1 m dBA + frequency-spectrum measurements comparing a \$25 plastic shuffler, Lotus V2, ShuffleTech ST-1000, human riffle, and the damped prototype (target: **< 38 dBA standalone, < 35 dBA in pedestal** — and publishable as objective marketing data since no manufacturer publishes real 1 m lab numbers).
