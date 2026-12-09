# Shuffler

> **Start here:** [`VISION.md`](VISION.md) — what this machine is asking of a family table, and the standard it has to earn.

A quiet, drop-in, appliance-grade card shuffler designed for living-room card tables — where conversation is the point, the deal rotates around the table, and worn physical decks (54-card Pitch, Nerts, family poker) drop in whole and rise out shuffled.

This repository captures the vision, market research, cross-domain mechanism survey, 7-agent tradeoff study, and the **reconciled 42-gate engineering & interactive 3D studio for the Mark 1 — 4-Corner Pallet-Subway Dining & Card Table**.

---

## Mark 1 — Interactive Visualizations (`https://derekbreden.github.io/shuffler/`)

> **Live GitHub Pages Hub:** **[derekbreden.github.io/shuffler](https://derekbreden.github.io/shuffler/)** (also launchable locally via [`web/index.html`](web/index.html) — zero CDNs, zero build step):
> 1. **[4-Corner Pallet-Subway 3D Studio](https://derekbreden.github.io/shuffler/subway-3d/)** ([`web/subway-3d/index.html`](web/subway-3d/index.html)) — Live Table interactive mode from 4 seated POVs: click any deck to send, click any empty bronze door to receive in any sequence (`Pitch (2)`, `Nerts (4)`, `Solo (1)`), toggle instant X-Ray (`X`) or Vault Cutaway (`V`), or scrub zero-jump Showcase Demos & 9-layer Exploded DFM.
> 2. **[Core Shuffler Cross-Sectional Physics Twin](https://derekbreden.github.io/shuffler/shuffler-physics/)** ([`web/shuffler-physics/index.html`](web/shuffler-physics/index.html)) — Static `X–Z` cross-section of the `286 × 260 mm` Core Shuffler Blade with a `3.2×` optical contact loupe, 3-level drill-down (`Phase` → `Card Trip` → `13 Surface-Pair Contacts`), 3 deck tribology profiles (`Bicycle Linen`, `Worn Pitch`, `Kem Plastic`), double-feed fault injection (`C3` FRR clutch arrest & `C6` `300 kHz` Murata retract recovery), and condensed RP2350 program sequence & execution console.

| Seated POV · Click Deck to Send | Click Empty Bronze Door to Receive | Live Pitch Swap · Subway X-Ray |
| :---: | :---: | :---: |
| <img src="images/renders/01-hero-dining.png" alt="South Seat interactive hover to send deck" width="280" /> | <img src="images/renders/02-corner-cut-ritual.png" alt="South Seat interactive hover empty bronze door to receive" width="280" /> | <img src="images/renders/03-subway-xray.png" alt="Subway X-Ray live 2-deck Pitch swap" width="280" /> |
| **Deep Vault Mid-Peel (28/54 Cards)** | **Live 4-Deck Nerts Pipeline** | **5-Sec Pull · N52 Magnets & 3-Stage Rails** |
| <img src="images/renders/04-deep-vault-drum.png" alt="Deep Vault 54-slot drum mid-peel with stationary copper stator" width="280" /> | <img src="images/renders/05-nerts-4deck-queue.png" alt="Live 4-deck Nerts simultaneous pipeline" width="280" /> | <img src="images/renders/06-service-pull-5sec.png" alt="5-Sec Service Pull showing detached N52 magnetic oak door and 3-stage Accuride rails" width="280" /> |

- **Verified 42/42 automated engineering gates + 500/500 multi-seat fuzz scenarios PASS** (`python3 sims/verify_master_integration.py` + `python3 sims/fuzz_verify_machine.py` against [`specs/four_corner_subway.json`](specs/four_corner_subway.json)): all 21 mechanical CAD discontinuities connected across `L0`–`L8`, `0.000 mm` handoff continuity across all transitions, `Ø850 mm` unbroken oak center, `14.3 dBA` Pitch / `20.8 dBA` Nerts at `1 m` in the `217 m³` vaulted room, `75 kHz` FOC BLDC + `300 kHz` Gaussian ultrasonic (`-283.5 dBc` canine-safe), `0.038 mm` horizontal flex @ `80 lb`, `4.99 psi` LVP load, `25.4 mL/s` internal gravity spill drain, `6.3-month` `256 Wh` LiFePO₄ runtime, `\$5,228` Qty 1 (`\$4,478` DIY top) / `\$2,828` Qty 25.
- Full master spec & 5 specialist reports: [`docs/four-corner-pallet-subway.md`](docs/four-corner-pallet-subway.md) and [`docs/studies/subway/`](docs/studies/subway/).

---

## The Failure of the Market

**25% of U.S. adults** play standard 52-card games at least monthly ([YouGov, 2026](https://yougov.com/en-us/articles/54943-what-americans-think-about-board-games)), and **1 in 5 U.S. adults (53.2M)** live with arthritis ([CDC](https://www.cdc.gov/mmwr/volumes/72/wr/mm7241a1.htm)) — yet between noisy **\$15–\$89 plastic toys** and **\$3,800–\$15,000+ casino hardware**, almost nothing exists that belongs on a dining table.

| Tier 1 · Plastic Toys<br>**\$12–\$50** *(2-in-1s \$120–\$156)* | Tier 2 · Design Toy<br>**\$89** | Tier 3 · Home Poker<br>**\$899–\$1,048** *(ST-1000)* | Tier 3 · Boutique EU<br>**~\$2,100–\$2,200** *(LeShuffler)* | Tier 4 · Casino Units<br>**\$3,800–\$15,000+** *(DeckMate)* |
| :---: | :---: | :---: | :---: | :---: |
| <img src="images/tier1-plastic-shuffler.jpg" alt="ShuffleBox S1 plastic card shuffler" width="160" /> | <img src="images/tier2-lotus-v2.jpg" alt="Lotus V2 card shuffler" width="160" /> | <img src="images/tier3-shuffletech-st1000.jpg" alt="Shuffle Tech ST-1000" width="160" /> | <img src="images/tier3-leshuffler.jpg" alt="LeShuffler walnut and stainless" width="160" /> | <img src="images/tier4-deckmate.jpg" alt="Shuffle Master DeckMate One" width="160" /> |
| **~75–100 dB** buzz/grind; split 2 wings; 1 incomplete riffle; jams on worn cards. | 9V clamshell; 1-stack drop, but **3–7× manual restacks**; toothbrush hum; no sleeves/glossy bridge. | Loud mechanical clatter (**~83 dB** raw / **~70 dB** foam-boxed); bridge cards rattle & jam; prefers plastic. | Quiet (**53 dB(A)**), TRNG, no camera — but **EU-only**, tabletop-only, 75–85 s, **0.05 mm** fussy gate. | Smooth once in cabinet, but gray-market support; **DeckMate 2 camera** hacked via USB (2023) & linked to 2025 scams. |

![The Card Shuffler Market Gap](diagrams/market-gap.svg)

Full pricing, specs, forum measurements, and Bridge club dealers (\$3,520–\$6,750): [`docs/market-failure.md`](docs/market-failure.md).

---

## Already Solved in Other Domains

Every piece of a whisper-quiet, effortless, worn-deck shuffler is already solved at million-unit scale outside the consumer toy market:

| Automatic Mahjong Dining Tables (**\$800–\$1,850+**; hardwood **\$2k–\$5k**) | Document Scanner & ATM Retard Rollers (**\$30–\$50** OEM parts) |
| :---: | :---: |
| <img src="images/domain-mahjong-table.jpg" alt="AUTOJONG walnut automatic mahjong dining table" width="380" /> | <img src="images/domain-retard-roller.jpg" alt="Ricoh PFU pick and torque-limited brake roller set" width="380" /> |
| **Furniture & zero-wait UX:** Dual-set background rotation eliminates speed pressure; a heavy central pedestal hides noise out of legroom; a flush wood top converts back to a dining table. Proves families happily pay four figures so the chore disappears. | **Worn-card singulation:** Top-feed constant-force lift + a torque-limited brake/retard roller (Ricoh/Fujitsu `PA03670-0001`/`-0022`, Canon FRR, Hyosung ATMs) separates bent, humid, sticky sheets by friction balance — paired with a **300 kHz ultrasonic 1-card guard** (zero camera). |

- **Zero-gear silent motion:** `TMC2209` StealthChop2 drivers (\$4–\$8) and direct-drive gimbal BLDC motors (`GM2804`/`GM3506`, \$22–\$48 w/ encoder) run below 30–38 dBA with zero spur-gear whine; slowing a shuffle from 2 s to 45–60 s drops impact energy by 20–26 dB.
- **Forgiving camera-free random insertion:** Foundational 1998–2003 Shuffle Master gripper-elevator patents (`US6655684B2`, `US7059602B2`, `US7523935B2`) have expired *(formal FTO check still required before commercial tooling)*. Dropping the casino optical camera both removes cheating-scandal baggage and lets wide soft silicone grippers open a generous ~5 mm air gap where ±1 card slip stays jam-free and uniform random.

Deep dive with part numbers, prices, and citations: [`docs/cross-domain-solutions.md`](docs/cross-domain-solutions.md).

---

## Target Architecture & Options to Consider

![Target Architecture: Pedestal Dining Table and Drop-In Core Cassette](diagrams/pedestal-and-cassette.svg)

One sealed, heavy, camera-free **Core Cassette** (~7" × 5.5" × 7", ~\$350–\$550 target BOM) supports three clean paths:

1. **Mark 1 — Center-Pedestal Dining & Card Table (Derek's Dining Room):** Replacing the current ~38"×60" rectangle in a `13'-4½" × 12'-9½"` vaulted dining room ([`docs/mark1-dining-room.md`](docs/mark1-dining-room.md)) with a rock-solid ~50–52" soft-square/squircle hardwood table seating 4 comfortably and 5–6 cleanly. A welded steel pedestal spine gives zero wobble, houses a removable LiFePO₄ battery pack (no floor cord across the LVP), and drops 2-deck zero-wait Pitch rotation below living-room ambient (**< 35 dB**).
2. **Option B — Standalone Weighted Tabletop Appliance (~\$1,500–\$2,500):** The same stainless-and-walnut pod sitting next to any existing table — no cutting required, serving home poker hosts, multi-deck Canasta / Hand-and-Foot groups (tall-stroke variant), and players with arthritis.
3. **Option C — Modular Drop-In Cassette (Both):** Build the mechanical pod once with a swappable bezel so it drops equally cleanly into a weighted tabletop cradle or a routered dining/poker table cutout.

Full design target, mechanism trade-offs, and suggested first benchtop rigs: [`docs/design-target-and-options.md`](docs/design-target-and-options.md).

---

## What's Where

| Path | Contents |
| --- | --- |
| [`VISION.md`](VISION.md) | Derek's verbatim vision statement — the starting anchor for every human and agent working in this repo |
| [`AGENTS.md`](AGENTS.md) | Autonomous garage-manufacturing engineering instructions for agents working in this checkout |
| [`web/index.html`](web/index.html) | **GitHub Pages Visualizations Hub** (`https://derekbreden.github.io/shuffler/`) pointing to [`web/subway-3d/`](web/subway-3d/index.html) and [`web/shuffler-physics/`](web/shuffler-physics/index.html) (sources in [`web/src/`](web/src/), docs in [`web/README.md`](web/README.md)) |
| [`specs/four_corner_subway.json`](specs/four_corner_subway.json) | Single-source millimeter CAD, kinematics, acoustics, BOM, and 3D studio schema |
| [`sims/verify_master_integration.py`](sims/verify_master_integration.py) | 42-gate automated 3D AABB collision sweep, hydraulic, FEA stiffness, acoustic, canine-safe & battery verifier |
| [`sims/verify_cross_section_physics.py`](sims/verify_cross_section_physics.py) | 35-gate Core Shuffler `X–Z` cross-section geometry, roller-pitch overlap, 3-deck tribology, Brekhovskikh `300 kHz` acoustics & 109-run permutation bijection verifier |
| [`sims/fuzz_verify_machine.py`](sims/fuzz_verify_machine.py) | 500-scenario randomized multi-seat interactive concurrency, interlock & `0.000 mm` handoff continuity fuzzer |
| [`docs/four-corner-pallet-subway.md`](docs/four-corner-pallet-subway.md) | Reconciled Chief Mechanical Integrator master specification + 5 specialist studies in [`docs/studies/subway/`](docs/studies/subway/) |
| [`docs/tradeoff-study.md`](docs/tradeoff-study.md) | **7-agent Chief Architect synthesis & red-team study** — 6 non-obvious discoveries (dethroning soft-gripper for the 188 mm 54-slot drum, top-slot acoustic leak, LVP wobble physics, standby cliff, canine-safe gate, RP2350 zero-radio silicon) + 6-decision recommendation matrix (with 6 full specialist reports in [`docs/studies/`](docs/studies/)) |
| [`docs/mark1-dining-room.md`](docs/mark1-dining-room.md) | Mark 1 site brief: Derek's dining room stills, verified `13'-4½" × 12'-9½"` envelope, zero-wobble & cordless constraints, and garage DFM stack |
| [`docs/market-failure.md`](docs/market-failure.md) | Verified competitor pricing, noise measurements, owner complaints, and willingness-to-pay evidence across all four tiers |
| [`docs/cross-domain-solutions.md`](docs/cross-domain-solutions.md) | Solved commercial mechanisms from ATMs, Ricoh/Canon/Epson scanners, automatic mahjong tables, silent direct-drive motion, and expired casino patents |
| [`docs/design-target-and-options.md`](docs/design-target-and-options.md) | Family card-table brief (Pitch / Nerts / Rolling Green), evaluated architectures, packaging options, and first validation rigs |
| [`diagrams/`](diagrams/) | Native SVGs: [`long-edge-54slot-drum.svg`](diagrams/long-edge-54slot-drum.svg), [`mark1-dining-envelope.svg`](diagrams/mark1-dining-envelope.svg), [`market-gap.svg`](diagrams/market-gap.svg), [`acoustic-physics.svg`](diagrams/acoustic-physics.svg), [`pedestal-and-cassette.svg`](diagrams/pedestal-and-cassette.svg) |
| [`images/`](images/) | Verified competitor & cross-domain reference photography + [`ATTRIBUTION.md`](images/ATTRIBUTION.md) |

## License

[MIT](LICENSE)
