# Mark 1: Dining Room & Table Replacement Brief

Mark 1 is **Derek's own dining room**, replacing his current rectangular dining table so the machine can prove itself on the battlefield of family game night before worrying about Mark 2 or commercial packaging.

The dimensions and constraints below are mined directly from the dining-room video tour (`C054`, Canon EOS R50 V) and the first-floor plan.

---

## 1. Room Photos & Visual Context

| Dining Room Overview | Current Table & Chairs | Slab Finish & Stiffness Benchmark |
| :---: | :---: | :---: |
| <img src="../images/mark1-dining-room.jpg" alt="Vaulted dining room with sliding patio door, LVP floor, and existing 6-chair espresso table" width="280" /> | <img src="../images/mark1-current-table.jpg" alt="Existing dark espresso rectangular dining table with light beige upholstered chairs" width="280" /> | <img src="../images/mark1-table-finish.jpg" alt="Close-up of thick distressed dark espresso tabletop being shake-tested for stiffness" width="280" /> |

- **Palette & finishes:** Dark espresso / deep walnut wood tones matching the existing 6 ladder-back chairs (light beige upholstered seats), dark espresso kitchen cabinetry, dark bronze overhead chandelier, warm gray walls, and light gray/taupe LVP plank flooring.
- **Acoustic environment:** Large **open vaulted / cathedral ceiling** spanning kitchen, dining, and living room over hard LVP plank flooring — minimal natural sound absorption. Any high-frequency whine or floor-coupled vibration will carry straight across the entire great room.

---

## 2. Verified Room Geometry & Clearances

![Mark 1 Dining Room Envelope and Table Footprint Comparison](../diagrams/mark1-dining-envelope.svg)

| Boundary / Feature | Verified Dimension | Design Implication |
| --- | --- | --- |
| **Dining zone width** (island overhang edge → East exterior wall) | **13'-4½"** (160.5") | Generous open width for a 52"–54" table with full walk-around clearance on all sides (the small decorative kennel-style side table along the East wall can be removed) |
| **North clear width** (fridge enclosure → East exterior wall) | **11'-6"** (138") | Keeps the North chair pull-out cleanly east of the fridge traffic lane |
| **Dining zone depth** (North patio wall → Living Room transition) | **12'-9½"** (153.5") | ~48" clear to the sliding door on the North, completely open into the 18'-2" × 17'-8½" vaulted Living Room on the South |
| **North patio door** | **6'-0" sliding glass door** (left panel slides right) | Table centered under the chandelier keeps patio access unobstructed |
| **West boundary** | **6'-9" kitchen island** with East-facing overhang | Wide ~50–58" aisle between island overhang and proposed 52" table |
| **Electrical** | **Duplex wall outlet on East wall**; **no floor outlet** | Pedestal must be **cordless-first** (removable rechargeable LiFePO₄ pack behind a magnetic door) so no cord snakes across the LVP walkway (guests + dog) |

---

## 3. Physical Requirements from Derek's Tour

1. **Zero-wobble structural stiffness (hard requirement):**
   Derek loves how sturdy his current four-leg dining table is — shaking it hard barely moves it (*"more wobble on the camera light than on the table"*). Consumer pedestal tables fail here because thin bases rack when leaned on. Mark 1's central pedestal must use a **heavy internal welded stainless/steel spine and broad weighted base plate** with leveling elastomer feet so it feels *stiffer and deadlier* than a solid four-leg table.
2. **Better card-play proportions ("wider the short way, shorter the long way"):**
   The current ~38" × 60" rectangle is **cramped with 6 players** and **too far head-to-head with 4 players** (Pitch partners reaching across a 60" span). Moving toward a **~50"–52" soft-square / squircle (or 52"–54" round) center-pedestal top**:
   - Puts all **4 Pitch players** at an identical ~25–26" reach to the center offering pad.
   - Seats **5–6 comfortably** around the perimeter with **zero corner legs** interfering with knees or chairs.
   - Reuses Derek's existing 6 matching espresso-and-beige dining chairs (the old table retires to the basement or garage as a work table).
3. **Flush everyday dining surface:**
   A solid, grain-matched hardwood inlay covers the center well cleanly for meals and work; lifting it off reveals the flush drop-in slot and soft rise-out presentation pad.
4. **Cordless-first power inside the pedestal:**
   A 24 V LiFePO₄ battery pack (sized for weeks of game nights per charge) tucked behind a magnetic flush panel inside the pedestal eliminates any floor cord across the LVP planks (with an optional low-profile floor-pass-through notch if a future unit sits over a floor box or rug).
5. **Ritual-first presentation (per [`VISION.md`](../VISION.md)):**
   Zero screen, zero beeps, zero Wi-Fi/Bluetooth, zero camera. Slow, silent elevator rise offers the squared deck proudly at tabletop height so the next player can cut (or decline) naturally right at the center of the table.

---

## 4. Garage Manufacturing Capabilities (Design-for-Manufacture Context)

This repository is an **autonomous-agent product-engineering ground** targeting real fabrication in Derek's own garage shop — deeply informed by the tooling proven in `homesodamachine`, without ever copying, forking, or interfering with `homesodamachine`:

- **Sheet metal & stainless fabrication:** `XLaserlab X1 Pro` handheld laser welder (304L/316L stainless steel), SendCutSend laser-cut & CNC-bent steel/aluminum plates, tapping/fasteners.
- **Additive manufacturing:** Dual Bambu Lab 3D printers (`Mark1`, `Mark2` — PET-GF, PET-CF, PETG, TPU) for precision card guides, bearing mounts, damped liners, and test rigs.
- **Electronics & firmware:** ESP32 / ESP32-S3 / RP2040, `PersistentLog`, custom PCBs (`tscircuit` or KiCad → JLCPCB), `TMC2209` StealthChop2 / `SimpleFOC` gimbal BLDC drives, Murata 300 kHz ultrasonic transducers.
- **Commercial off-the-shelf singulation parts:** Ricoh/Fujitsu brake & pick roller assemblies (`PA03670-0001` / `PA03670-0022`), Origin miniature torque limiters, GT2 belts, shielded bearings, Sorbothane vibration isolators.
- **Hardwood joinery:** Solid walnut / dark-stained hardwood tabletop & pedestal cladding (either shop-built or locally commissioned in Lincoln around the welded steel core and precision routered cassette cutout).
