# Mark 1 Shuffler — Interactive Visualizations Hub (`https://shuffler.derekbreden.com/`)

Self-contained, zero-CDN web visualizations served at `https://shuffler.derekbreden.com/` from [`web/`](./) by Derek's own servers (and identically launchable offline via `file://`). [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) still deploys the same directory to GitHub Pages, whose custom-domain setting forwards old `derekbreden.github.io/shuffler/` links to that address:

- **Hub Home Page:** [`web/index.html`](./index.html) (`https://shuffler.derekbreden.com/`) — extensible gallery landing page pointing to all Mark 1 studies.
- **01 · 4-Corner Pallet-Subway 3D Studio:** [`web/subway-3d/index.html`](./subway-3d/index.html) (`https://shuffler.derekbreden.com/subway-3d/`) — full dining-room table choreography, Live Table interactive mode, 4 seated POVs, instant X-Ray & 9-layer Exploded DFM (`42/42` master gates + `500/500` concurrency fuzz PASS).
- **02 · Core Shuffler Cross-Sectional Physics Twin:** [`web/shuffler-physics/index.html`](./shuffler-physics/index.html) (`https://shuffler.derekbreden.com/shuffler-physics/`) — static `X–Z` engineering cross-section (`286 × 260 mm`), `3.2×` optical contact loupe, 3-level drill-down (`1 · Phase` → `2 · Card Trip` → `3 · Surface Contact` across all 13 physical contact pairs `C1–C9` & `U1–U4`), 3 deck tribology profiles (`Bicycle Linen` / `Worn Pitch` / `Kem Plastic`), double-feed fault injection (`C3` FRR slip-clutch arrest & `C6` `300 kHz` Murata retract recovery), and condensed RP2350 program sequence & execution console (`35/35` cross-section physics gates + `109/109` permutation bijection runs PASS).

---

## 02 · Core Shuffler Cross-Section Physics Twin (`web/shuffler-physics/`)

- **3-Level Drill-Down (`1` / `2` / `3`, `←` / `→`, `Space`, Scrubber):**
  - `1 · Phase`: `P0` Plan & Calibrate → `P1` Load & Index → `P2` 55° Plow Lead-In → `P3` 360° CCW Unload → `P4` Audit & Stage.
  - `2 · Card Trip`: Complete endpoint-to-endpoint journey per card (`Input Comb → Drum Slot S[k]` or `Slot Q[p] → Output Stack OUT[p]`).
  - `3 · Surface Contact`: Individual surface / surface-pair stepping (`C1–C9`, fault recovery `R1–R3`, `U1–U4`) with live free-body force vectors (`[F]`), roller pitch overlap calipers (`[P]`), drafting grid (`[G]`), component callouts (`[L]`), and `Static + 3.2× Loupe` / `Zoom Stage` / `Static Full` view switch (`[Z]`).
- **Source Modules:** [`src/physics/`](./src/physics/) (`physics-spec.js`, `shuffle-engine.js`, `cross-section-canvas.js`, `inspector-console.js`, `template.html`, `main.js`) verified by [`sims/verify_cross_section_physics.py`](../sims/verify_cross_section_physics.py).

---

## 01 · 4-Corner Pallet-Subway 3D Studio (`web/subway-3d/`)

Self-contained Three.js WebGL interactive studio generated directly from [`specs/four_corner_subway.json`](../specs/four_corner_subway.json) (42/42 master integration gates passing + 500/500 randomized multi-seat fuzz scenarios verified at `0.000 mm` handoff continuity with all 21 mechanical CAD joints physically connected across layers `L0`–`L8`).

### Quick Launch

Open [`subway-3d/index.html`](./subway-3d/index.html) directly in any modern browser (Chrome, Safari, Firefox, Edge) — zero build step, zero external CDNs, zero network requests. All hand-rubbed espresso oak grain, brushed satin bronze, 304L stainless, charcoal merino wool baize, driftwood LVP planks, 4-deck card backs, and studio IBL environment lighting are generated procedurally on HTML5 Canvas at startup.

## Live Table Interactive Mode (Default)

The studio boots directly into **Live Table** mode seated at the **South Seat** in **Pitch (2 Decks)** so you experience the table from a player's eyes:

- **Click any deck** to send it into the subway — the bronze valley settles, the scissor drops cleanly onto the spoke sled, the oak-on-304L flush cap closes overhead, and the pallet enters the vault.
- **Click any empty bronze door** to request a shuffled deck at that corner — click multiple decks and multiple empty doors from any seats in any order (`Pitch (2)`, `Nerts (4)`, or `Solo (1)`). Click a glowing queued door again to cancel.
- **Instant non-interrupting X-Ray (`X`) & Vault Cutaway (`V`)**: toggle transparency and zoom down to `220 mm` macro distance into the `188.4 mm` 54-slot drum, `72T/18T` slewing ring, spoke sleds, or corner scissors mid-motion without ever resetting or pausing the machine.
- **Seated Player POVs (`1`–`4` or `[` / `]`)**: hop between South, East, North, and West seats with smooth per-chair own-backrest auto-ghosting.

## Controls & Shortcuts

- **Orbit / Zoom / Pan:** Left-drag to orbit, scroll/pinch to zoom (down to `220 mm` macro), right-drag to pan.
- **Seated POVs (`1`–`4`, `[` / `]`):** `1` South Seat · `2` East Seat · `3` North Seat · `4` West Seat
- **Studio Views (`5`–`9`):**
  - `5` — Hero Overview (54"×54" superellipse in real `13'-4½" × 12'-9½"` vaulted dining room)
  - `6` — Subway X-Ray (45° cutaway showing 4 hollow steel diagonal arms, Ø340 rotary bridge, 90° park-pocket)
  - `7` — Deep Vault Macro (`188.4 mm` 54-slot finned drum, stationary 12-coil `GM4108` stator, `Tr6×2` comb lifters, pivoted Ricoh FRR, `300 kHz` Murata, 9:00 continuous curved plow)
  - `8` — Corner Macro (SE deck offered proud at `z = +1.5 mm` in `6 mm` rising bronze finger-valley)
  - `9` — Exploded DFM (9 upward-only garage-manufacturable layers `L0`–`L8`)
- **Dual Modes (`M`):** `Live Table` (`Pitch (2)` · `Nerts (4)` · `Solo (1)` · `Reset`) and `Showcase Demos` (`Dining` · `Pitch 2-Deck` · `Nerts 4-Deck` · `54-Slot Shuffle` · `5-Sec Pull` with `Space` play/pause, timeline scrubber, and `0.5× / 1× / 2× / 4×` speed).
- **Toggles:** `X` Smart X-Ray (`Shift+X` Hide Slab) · `V` Vault Cutaway · `E` Exploded DFM · `R` Room & 6 Chairs · `D` Engineering Callouts · `H` Hide HUD · `-`/`=` Speed

## Source Structure

- [`src/spec.js`](./src/spec.js) — Single-source spec constants, C¹/C² motion primitives, analytical peel spline, cam-contact swing-gate law, and East service door Bezier path
- [`src/textures.js`](./src/textures.js) — Zero-dependency procedural Canvas PBR textures & PMREM studio dome
- [`src/materials.js`](./src/materials.js) — ACES-calibrated PBR materials, per-chair auto-ghosting materials, additive hover/ripple rings, and dynamic X-Ray/cutaway helpers
- [`src/geometry.js`](./src/geometry.js) — Millimeter-exact connected CAD assembly across `L0`–`L8` (stationary `GM4108` stator, 3-stage Accuride 3832DO rails, floating pogo dock + target PCB, N52 magnetic East door, vertical drain standpipes, `72T/18T` bridge drive, spoke sleds + GT2 belts, and `O(8)` cross-X-Ray raycast hit proxies)
- [`src/machine.js`](./src/machine.js) — Real-time `SubwayMachine` digital twin (priority scheduler, multi-seat concurrent send/receive queues, 1-pass `145 mm` airlock swap, 54-slot drum & 9:00 plow kinematics)
- [`src/animations.js`](./src/animations.js) — Zero-jump closed-loop `ScenarioTape` showcase demos & 7-stage Bezier `service_pull_5sec`
- [`src/cameras.js`](./src/cameras.js) — 9 wall/HUD-cleared camera presets & smooth per-chair own-backrest auto-ghosting
- [`src/interaction.js`](./src/interaction.js) — Direct 3D cross-X-Ray raycasting, drag-vs-click guard, `+2.5 mm` hover buoy, press dip, bezel ripples, cursor pill, and 2-click onboarding whisper
- [`src/callouts.js`](./src/callouts.js) — Contextual 3D-projected SVG/HTML dimension & DFM badges
- [`src/main.js`](./src/main.js) — 4-point lighting rig, `OrbitControls`, smoked glass dual-mode HUD, live telemetry bar, and `window.__STUDIO_API__`
