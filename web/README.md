# Mark 1 — 4-Corner Pallet-Subway Interactive 3D Studio

Self-contained Three.js WebGL interactive studio generated directly from [`specs/four_corner_subway.json`](../specs/four_corner_subway.json) (42/42 automated geometric, 3D AABB collision sweep, hydraulic, structural, acoustic, canine-safe, and battery gates passing).

## Quick Launch

Open [`index.html`](./index.html) directly in any modern browser (Chrome, Safari, Firefox, Edge) — zero build step, zero external CDNs, zero network requests. All wood grain, brushed satin bronze, 304L stainless, charcoal merino wool baize, driftwood LVP planks, 4-deck card backs, and studio IBL environment lighting are generated procedurally on HTML5 Canvas at startup.

## Controls & Shortcuts

- **Orbit / Zoom / Pan:** Left-drag to orbit, scroll/pinch to zoom, right-drag to pan.
- **Camera Presets (`1`–`6`):**
  - `1` — Hero Dining (54"×54" superellipse in real `13'-4½" × 12'-9½"` vaulted dining room)
  - `2` — Corner Cut Ritual (SE deck offered proud at `z = +1.5 mm` in `6 mm` rising bronze finger-valley)
  - `3` — Subway X-Ray (45° cutaway showing 4 hollow steel diagonal arms, Ø340 rotary bridge, 90° park-pocket)
  - `4` — Deep Vault & Drum (`188.4 mm` 54-slot finned drum, `GM4108` copper hub, Ricoh FRR, `300 kHz` Murata)
  - `5` — Knee & Room Clear (`26.81"–27.75"` cardinal knee clearance, `32"` 8-glide gusseted base)
  - `6` — Exploded DFM (9 upward-only garage-manufacturable layers `L0`–`L8`)
- **Animations (`Space` play/pause, timeline scrubber, `0.5× / 1× / 2×`):**
  - `Dining` · `Pitch 2-Deck` · `Nerts 4-Deck` · `54-Slot Shuffle` · `5-Sec Pull`
- **Toggles:** `X` Slab X-Ray · `E` Exploded DFM · `R` Room & 6 Chairs · `D` Engineering Callouts · `H` Hide HUD

## Source Structure

- [`src/spec.js`](./src/spec.js) — Single-source JSON spec import and engineering-mm → Three.js bridge
- [`src/textures.js`](./src/textures.js) — Zero-dependency procedural Canvas PBR textures & PMREM studio dome
- [`src/materials.js`](./src/materials.js) — ACES-calibrated PBR materials & dynamic X-Ray / cutaway helpers
- [`src/geometry.js`](./src/geometry.js) — Millimeter-exact parametric table, 4 portals, subway arms, bridge, drum & room
- [`src/animations.js`](./src/animations.js) — Deterministic `u ∈ [0,1]` choreographer for all 5 mechanical cycles
- [`src/callouts.js`](./src/callouts.js) — Contextual 3D-projected SVG/HTML dimension & DFM badges
- [`src/main.js`](./src/main.js) — 4-point lighting rig, `OrbitControls`, floating HUD, and URL deep-link support
