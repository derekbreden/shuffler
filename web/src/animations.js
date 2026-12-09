import * as THREE from 'three';
import { SPEC, DEG, R_STATION, smoothstep, lerp } from './spec.js';

// Deterministic Fisher-Yates permutation of 54 drum slots (seeded so scrubbing is 100% reproducible!)
const FISHER_YATES_SLOTS = (() => {
  const arr = Array.from({ length: 54 }, (_, i) => i);
  let s = 20261208;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
})();

export const ANIM_MODES = [
  { id: 'dining_closed', label: 'Dining', duration: 8.0, ticks: [] },
  { id: 'pitch_2deck_swap', label: 'Pitch 2-Deck', duration: 16.0, ticks: [0.14, 0.28, 0.44, 0.58, 0.78, 0.88] },
  { id: 'nerts_4deck_queue', label: 'Nerts 4-Deck', duration: 24.0, ticks: [0.14, 0.22, 0.39, 0.56, 0.73, 0.88] },
  { id: 'deep_54slot_shuffle', label: '54-Slot Shuffle', duration: 18.0, ticks: [0.12, 0.64, 0.70] },
  { id: 'service_pull_5sec', label: '5-Sec Pull', duration: 12.0, ticks: [0.14, 0.24, 0.48, 0.66] },
];

function placePolar(obj, rMm, deg, zMm) {
  const rad = deg * DEG;
  obj.position.set(rMm * Math.cos(rad), rMm * Math.sin(rad), zMm);
  obj.rotation.set(0, 0, rad);
}

// Helper: smoothly open/close a corner portal given open fraction o in [0, 1]
// Follows exact 1-motor belt-cam sequence: 0..0.18 vertical drop -10mm -> 0.18..0.68 outward tuck +115mm -> 0.68..1.00 X-scissor lift!
function applyCornerSequence(corner, openFrac, liftZTop, glow) {
  const dropT = smoothstep(0.0, 0.18, openFrac);
  const tuckT = smoothstep(0.18, 0.68, openFrac);
  const capZTop = lerp(749.3, 739.3, dropT);
  const capR = lerp(0.0, 115.0, tuckT);
  const liftZBot = liftZTop - 3.5;
  // Passive rising 20.6° bronze finger-valley collar rises with lift stage from Z=714.5 -> 741.6 mm
  const collarT = smoothstep(714.0, 744.0, liftZTop);
  const collarZBot = lerp(714.5, 741.6, collarT);
  corner.setState(capR, capZTop, liftZBot, collarZBot, glow);
}

function resetNeutral(geo) {
  for (const id of ['NE', 'NW', 'SW', 'SE']) {
    applyCornerSequence(geo.corners[id], 0, 668.5, 0.0);
    geo.setSwingGate(id, 0);
    geo.pallets[id].visible = true;
    geo.decks[id].visible = false;
    placePolar(geo.pallets[id], R_STATION, geo.corners[id].angleDeg, 670.0);
    placePolar(geo.decks[id], R_STATION, geo.corners[id].angleDeg, 673.5);
  }
  geo.setBridgeState(315, 0, 674.0);
  geo.setAirlockOpen(0);
  geo.setCoreExtraction(0, 0, true, 0);
  geo.inputCombGroup.position.z = 531.0;
  geo.outputCombGroup.position.z = 531.0;
  geo.vaultInputDeck.visible = false;
  geo.vaultOutputDeck.visible = true;
  geo.vaultOutputDeck.scale.z = 1.0;
  geo.vaultInputDeck.scale.z = 1.0;
  geo.flyingPeelCard.visible = false;
  geo.flyingUnloadCard.visible = false;
  geo.murataBeamMat.opacity = 0.0;
  geo.plowPivot.rotation.y = -0.35;
  for (let i = 0; i < 54; i++) geo.drumSlotCards[i].visible = false;
}

export function evaluateAnimation(geo, modeId, u, opts = {}) {
  const { cornerRitualPreview = false, forceEastChairPull = false } = opts;
  resetNeutral(geo);

  let narration = '';
  let activeDot = false;
  let eastChairPull = forceEastChairPull ? 1.0 : 0.0;

  if (modeId === 'dining_closed') {
    if (cornerRitualPreview) {
      // Camera 2 (Corner Cut Ritual) showcase: SE corner open, Crimson Red deck locked proud at z = +1.5 mm!
      const breathe = 0.45 + 0.25 * Math.sin(u * Math.PI * 2);
      applyCornerSequence(geo.corners.SE, 1.0, 750.8, breathe);
      placePolar(geo.pallets.SE, R_STATION, 315, 747.3);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, R_STATION, 315, 750.8);
      narration = 'CORNER CUT RITUAL · SE Crimson Red locked solid at z = +1.5 mm in 6 mm bronze valley (9.5 mm finger undercut)';
      activeDot = true;
    } else {
      geo.drumPivot.rotation.y = 0;
      narration = 'DINING MODE · All 4 flush caps locked at z = 0.0 mm · Ø850 mm unbroken oak center · Standby ≤ 150 µA (reed-wake)';
      activeDot = false;
    }
    geo.setEastChairPull(eastChairPull);
    return { narration, activeDot };
  }

  // =========================================================================
  // MODE 2: PITCH 2-DECK SWAP (6.15 s real swap · 16.0 s studio cycle)
  // =========================================================================
  if (modeId === 'pitch_2deck_swap') {
    activeDot = true;
    // Staged shuffled Cobalt Blue deck waits on Output Comb inside vault until picked up!
    geo.vaultOutputDeck.visible = true;
    geo.vaultInputDeck.visible = false;
    // Show slow calm 45 RPM background drum motion after Red drops in
    geo.drumPivot.rotation.y = u * Math.PI * 3.0;

    if (u < 0.14) {
      // Phase 1: SE Drop & Grace Beat -> Lower & Seal
      const t = u / 0.14;
      const openF = 1.0 - smoothstep(0.45, 0.98, t);
      const palZTop = lerp(744.8, 673.5, smoothstep(0.18, 0.65, t));
      const dropDeck = smoothstep(0.0, 0.16, t);
      applyCornerSequence(geo.corners.SE, openF, palZTop, lerp(1.8, 0.5, t));
      placePolar(geo.pallets.SE, R_STATION, 315, palZTop - 3.5);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, R_STATION, 315, palZTop + lerp(32.0, 0.0, dropDeck));
      geo.setBridgeState(315, lerp(0, 215, smoothstep(0.35, 1.0, t)), 665.0);
      geo.setSwingGate('SE', smoothstep(0.55, 1.0, t));
      narration =
        t < 0.45
          ? '1/6 · SE CORNER DROP — Crimson Red settles on charcoal wool baize (0.9 s load-cell grace beat)'
          : '2/6 · ACOUSTIC SEAL — SE flush cap locks flat at z = 0.0 mm (+20 dB top seal · 14.3 dBA vault)';
    } else if (u < 0.28) {
      // Phase 2: SE Subway Inward along hollow 315° steel spider arm
      const t = (u - 0.14) / 0.14;
      const r = lerp(R_STATION, 250.0, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, r, 315, 670.0);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, r, 315, 673.5);
      geo.setBridgeState(315, lerp(215, 250, smoothstep(0, 0.6, t)), 665.0);
      geo.setSwingGate('SE', 1.0);
      applyCornerSequence(geo.corners.SE, 0, 668.5, 0.45);
      narration = '3/6 · SUBWAY INWARD — 4-tine fork-pallet glides inside hollow 315° welded steel spider arm';
    } else if (u < 0.34) {
      // Phase 3: Bridge Vertical Lift (+4 mm liftoff off spoke rails)
      const t = (u - 0.28) / 0.06;
      const zPal = lerp(670.0, 674.0, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, 250.0, 315, zPal);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 250.0, 315, zPal + 3.5);
      geo.setBridgeState(315, 250.0, zPal);
      geo.setSwingGate('SE', 1.0);
      narration = '3/6 · BRIDGE LIFTOFF — Stage 2 fork lifts pallet +4 mm cleanly off DryLin spoke rails';
    } else if (u < 0.44) {
      // Phase 4: Retract onto Bridge & Rotate to 0° + Open Bi-Parting Airlock!
      const t = (u - 0.34) / 0.10;
      const r = lerp(250.0, 55.0, smoothstep(0.0, 0.55, t));
      const deg = lerp(315.0, 360.0, smoothstep(0.35, 1.0, t));
      placePolar(geo.pallets.SE, r, deg, 674.0);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, r, deg, 677.5);
      geo.setBridgeState(deg, r, 674.0);
      geo.setSwingGate('SE', 1.0 - smoothstep(0.25, 0.55, t));
      geo.setAirlockOpen(lerp(0, 60.0, smoothstep(0.45, 1.0, t)));
      narration = '4/6 · ROTARY BRIDGE & AIRLOCK — Bridge turns to 0°; bi-parting steel/MLV airlock parts ±60 mm';
    } else if (u < 0.52) {
      // Phase 5: Vault Drop through 3-finger Input Comb at X = +55 mm (zero horizontal card slide!)
      const t = (u - 0.44) / 0.08;
      const zPal = lerp(674.0, 518.0, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, 55.0, 0, zPal);
      geo.setBridgeState(0, 55.0, zPal);
      geo.setAirlockOpen(60.0);
      // Deck stops cleanly on Input Comb at Z = 531.0 mm as pallet tines drop below to 518.0 mm!
      const deckZ = Math.max(531.0, zPal + 3.5);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, deckZ);
      narration = '4/6 · INPUT COMB HANDOFF — 4 pallet tines drop cleanly between 3 stationary comb fingers (0 slide!)';
    } else if (u < 0.58) {
      // Phase 6: 145 mm Zero-Slide Horizontal Pass underground (X: +55 -> -90 mm at Z = 518 mm)
      const t = (u - 0.52) / 0.06;
      const s = lerp(55.0, -90.0, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, s, 0, 518.0);
      geo.setBridgeState(0, s, 518.0);
      geo.setAirlockOpen(60.0);
      // Crimson Red now rests safely on Input Comb at (55, 0, 531)
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, 531.0);
      narration = '4/6 · 145 mm UNDER-COMB GLIDE — Empty pallet slides beneath Output Comb at Z = 518 mm (+6 mm above drum)';
    } else if (u < 0.66) {
      // Phase 7: Vault Lift Output Comb -> picks up freshly shuffled Cobalt Blue deck!
      const t = (u - 0.58) / 0.08;
      const zPal = lerp(518.0, 674.0, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, -90.0, 0, zPal);
      geo.setBridgeState(0, -90.0, zPal);
      geo.setAirlockOpen(60.0);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, 531.0);
      // Cobalt Blue lifts smoothly off Output Comb once pallet passes Z = 527.5 mm!
      const bluePicked = zPal + 3.5 >= 531.0;
      geo.vaultOutputDeck.visible = !bluePicked;
      if (bluePicked) {
        geo.decks.NE.visible = true;
        placePolar(geo.decks.NE, -90.0, 0, zPal + 3.5);
      }
      narration = '5/6 · OUTPUT COMB PICKUP — Pallet rises cleanly through Output Comb lifting shuffled Cobalt Blue';
    } else if (u < 0.78) {
      // Phase 8: Seal Airlock, Rotate Bridge to NE (45°), telescope out to R_dock = 250 mm!
      const t = (u - 0.66) / 0.12;
      const s = lerp(-90.0, 250.0, smoothstep(0.35, 1.0, t));
      const deg = lerp(0.0, 45.0, smoothstep(0.05, 0.55, t));
      geo.setAirlockOpen(lerp(60.0, 0.0, smoothstep(0.0, 0.35, t)));
      geo.setBridgeState(deg, s, 674.0);
      placePolar(geo.pallets.SE, s, deg, 674.0);
      geo.decks.NE.visible = true;
      placePolar(geo.decks.NE, s, deg, 677.5);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, 531.0);
      geo.vaultOutputDeck.visible = false;
      geo.setSwingGate('NE', smoothstep(0.5, 0.85, t));
      narration = '5/6 · AIRLOCK SEALED & TURN NE — Vault sealed at 14.3 dBA; Bridge rotates 45° toward next cutter';
    } else if (u < 0.88) {
      // Phase 9: NE Subway Outward along hollow 45° spider arm!
      const t = (u - 0.78) / 0.10;
      const r = lerp(250.0, R_STATION, smoothstep(0, 1, t));
      placePolar(geo.pallets.SE, r, 45, 670.0);
      geo.decks.NE.visible = true;
      placePolar(geo.decks.NE, r, 45, 673.5);
      geo.pallets.NE.visible = false; // incoming pallet occupies NE lift cradle
      geo.setBridgeState(45, lerp(250.0, 0.0, smoothstep(0, 0.6, t)), 674.0);
      geo.setSwingGate('NE', 1.0 - smoothstep(0.3, 0.65, t));
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, 531.0);
      geo.vaultOutputDeck.visible = false;
      narration = '5/6 · OUTBOUND SUBWAY — Shuffled Cobalt Blue glides out hollow 45° NE arm to cutter’s corner';
    } else {
      // Phase 10: NE Cap Drop/Tuck -> Offer Proud at z = +1.5 mm (Z_top = 750.8) & TDC Lock!
      const t = (u - 0.88) / 0.12;
      const openF = smoothstep(0.0, 0.55, t);
      const palZTop = lerp(673.5, 750.8, smoothstep(0.38, 0.82, t));
      const glow = lerp(2.2, 0.0, smoothstep(0.75, 1.0, t));
      applyCornerSequence(geo.corners.NE, openF, palZTop, glow);
      geo.pallets.NE.visible = false;
      placePolar(geo.pallets.SE, R_STATION, 45, palZTop - 3.5);
      geo.decks.NE.visible = true;
      placePolar(geo.decks.NE, R_STATION, 45, palZTop);
      geo.setBridgeState(45, 0, 674.0);
      geo.decks.SE.visible = true;
      placePolar(geo.decks.SE, 55.0, 0, 531.0);
      geo.vaultOutputDeck.visible = false;
      narration = '6/6 · OFFERING READY (6.15 s) — Cobalt Blue locked rigid at z = +1.5 mm for the cut ritual · Light OFF';
    }

    geo.setEastChairPull(eastChairPull);
    return { narration, activeDot };
  }

  // =========================================================================
  // MODE 3: NERTS 4-DECK PIPELINED QUEUE (4 colors simultaneously!)
  // =========================================================================
  if (modeId === 'nerts_4deck_queue') {
    activeDot = true;
    const order = ['SE', 'NE', 'NW', 'SW'];
    const labels = { SE: 'Crimson Red', NE: 'Cobalt Blue', NW: 'Forest Emerald', SW: 'Antique Gold' };
    const breathe = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(u * Math.PI * 12));
    geo.vaultOutputDeck.visible = false;
    geo.drumPivot.rotation.y = u * Math.PI * 10.0;

    if (u < 0.14) {
      const t = u / 0.14;
      const openF = smoothstep(0.0, 0.5, t);
      const drop = smoothstep(0.35, 0.92, t);
      for (const id of order) {
        const ang = geo.corners[id].angleDeg;
        applyCornerSequence(geo.corners[id], openF, 744.8, 1.8);
        placePolar(geo.pallets[id], R_STATION, ang, 741.3);
        geo.decks[id].visible = true;
        placePolar(geo.decks[id], R_STATION, ang, lerp(788.0, 744.8, drop));
      }
      narration = '1/6 · 4-CORNER SIMULTANEOUS DROP — All 4 players drop Crimson, Cobalt, Emerald & Gold decks at once';
    } else if (u < 0.22) {
      const t = (u - 0.14) / 0.08;
      const openF = 1.0 - smoothstep(0.35, 1.0, t);
      const zTop = lerp(744.8, 673.5, smoothstep(0.0, 0.65, t));
      for (const id of order) {
        const ang = geo.corners[id].angleDeg;
        applyCornerSequence(geo.corners[id], openF, zTop, breathe);
        placePolar(geo.pallets[id], R_STATION, ang, zTop - 3.5);
        geo.decks[id].visible = true;
        placePolar(geo.decks[id], R_STATION, ang, zTop);
      }
      narration = '2/6 · FLUSH SEALED — All 4 caps close flat (Ø850 mm oak center 100% unbroken!) while vault pipelines';
    } else if (u < 0.88) {
      // 4 sequential rapid pipelined cycles (SE -> NE -> NW -> SW) with North 90° Park-Pocket staging!
      const span = (0.88 - 0.22) / 4;
      const idx = Math.min(3, Math.floor((u - 0.22) / span));
      const loc = (u - (0.22 + idx * span)) / span;
      const activeId = order[idx];
      const activeAng = geo.corners[activeId].angleDeg;

      for (const id of order) {
        const ang = geo.corners[id].angleDeg;
        applyCornerSequence(geo.corners[id], 0, 668.5, breathe);
        placePolar(geo.pallets[id], R_STATION, ang, 670.0);
        geo.decks[id].visible = true;
        placePolar(geo.decks[id], R_STATION, ang, 673.5);
      }

      // Active deck travels: spoke inward -> bridge lift -> vault drop/fast 110 RPM shuffle -> return to exact spoke!
      if (loc < 0.30) {
        const sT = loc / 0.30;
        const r = lerp(R_STATION, 250.0, smoothstep(0, 1, sT));
        placePolar(geo.pallets[activeId], r, activeAng, 670.0);
        placePolar(geo.decks[activeId], r, activeAng, 673.5);
        geo.setBridgeState(activeAng, lerp(0, 250.0, smoothstep(0, 0.8, sT)), 670.0);
        geo.setSwingGate(activeId, smoothstep(0.2, 0.7, sT));
      } else if (loc < 0.70) {
        const vT = (loc - 0.30) / 0.40;
        const down = smoothstep(0.0, 0.28, vT) - smoothstep(0.72, 1.0, vT);
        const r = lerp(250.0, 10.0, smoothstep(0.0, 0.2, vT) - smoothstep(0.8, 1.0, vT));
        const zPal = lerp(674.0, 520.0, down);
        const deg = vT > 0.15 && vT < 0.85 ? 0.0 : activeAng;
        placePolar(geo.pallets[activeId], r, deg, zPal);
        placePolar(geo.decks[activeId], r, deg, zPal + 3.5);
        geo.setBridgeState(deg, r, zPal);
        geo.setAirlockOpen(60.0 * smoothstep(0.05, 0.2, vT) * (1.0 - smoothstep(0.8, 0.95, vT)));
      } else {
        const oT = (loc - 0.70) / 0.30;
        const r = lerp(250.0, R_STATION, smoothstep(0, 1, oT));
        placePolar(geo.pallets[activeId], r, activeAng, 670.0);
        placePolar(geo.decks[activeId], r, activeAng, 673.5);
        geo.setBridgeState(activeAng, lerp(250.0, 0.0, smoothstep(0, 0.7, oT)), 674.0);
        geo.setSwingGate(activeId, 1.0 - smoothstep(0.4, 0.85, oT));
      }

      narration = `${idx + 3}/6 · NERTS QUEUE ${idx + 1}/4 (${activeId}) — ${labels[activeId]} shuffled @ 110 RPM (20.8 dBA) & returned home`;
    } else {
      const t = (u - 0.88) / 0.12;
      const openF = smoothstep(0.0, 0.55, t);
      const zTop = lerp(673.5, 750.8, smoothstep(0.35, 0.85, t));
      const glow = lerp(2.0, 0.0, smoothstep(0.72, 1.0, t));
      for (const id of order) {
        const ang = geo.corners[id].angleDeg;
        applyCornerSequence(geo.corners[id], openF, zTop, glow);
        placePolar(geo.pallets[id], R_STATION, ang, zTop - 3.5);
        geo.decks[id].visible = true;
        placePolar(geo.decks[id], R_STATION, ang, zTop);
      }
      narration = '6/6 · ALL 4 OWNERS RETURNED — Crimson, Cobalt, Emerald & Gold rise simultaneously to z = +1.5 mm';
    }

    geo.setEastChairPull(eastChairPull);
    return { narration, activeDot };
  }

  // =========================================================================
  // MODE 4: DEEP 54-SLOT SHUFFLE (Macro Horology — Real 54-Card Peel & Plow!)
  // =========================================================================
  if (modeId === 'deep_54slot_shuffle') {
    activeDot = true;
    eastChairPull = 1.0;

    if (u < 0.12) {
      // Phase 1: Input Comb raises 54-card Red deck to Z = 551.9 mm Ricoh FRR feed plane!
      const t = u / 0.12;
      geo.inputCombGroup.position.z = lerp(522.0, 534.5, smoothstep(0, 1, t));
      geo.outputCombGroup.position.z = 420.0;
      geo.vaultInputDeck.visible = true;
      geo.vaultInputDeck.scale.z = 1.0;
      geo.vaultOutputDeck.visible = false;
      geo.drumPivot.rotation.y = 0;
      narration = '1/4 · LONG-EDGE STAGE — 88.9 mm wide feed boosts card buckling margin 2.74× (Input Comb at Z = 551.9 mm)';
    } else if (u < 0.64) {
      // Phase 2: 54 individual cards peel through Ricoh FRR -> 300 kHz Murata -> R=38 C-chute -> 188.4 mm 54-slot drum!
      const t = (u - 0.12) / 0.52;
      const fIdx = t * 54.0;
      const cardsDone = Math.min(54, Math.floor(fIdx));
      const cardFrac = fIdx - Math.floor(fIdx);

      // Shrink Input stack cleanly as cards peel off!
      const rem = Math.max(0, 54 - cardsDone);
      geo.inputCombGroup.position.z = lerp(534.5, 551.0, cardsDone / 54);
      geo.vaultInputDeck.visible = rem > 0;
      geo.vaultInputDeck.scale.z = Math.max(0.02, rem / 54);
      geo.vaultOutputDeck.visible = false;

      // Spin blue Ricoh Pick & amber Brake rollers continuously
      geo.ricohPickMesh.rotation.y = t * Math.PI * 36;
      geo.ricohBrakeMesh.rotation.y = -t * Math.PI * 22;

      // Target Fisher-Yates slot for current card aligns cleanly under 12:30 entry chute (theta ~ +0.42 rad)!
      const curCardIdx = Math.min(53, cardsDone);
      const targetSlot = FISHER_YATES_SLOTS[curCardIdx];
      const prevSlot = curCardIdx > 0 ? FISHER_YATES_SLOTS[curCardIdx - 1] : 0;
      const slotAngle = (s) => -((s + 0.5) / 54) * Math.PI * 2 + 0.42;
      const drumAng = lerp(slotAngle(prevSlot), slotAngle(targetSlot), smoothstep(0.0, 0.45, cardFrac));
      geo.drumPivot.rotation.y = drumAng;

      // Show every already-loaded card inside its exact Fisher-Yates slot!
      for (let k = 0; k < cardsDone; k++) {
        geo.drumSlotCards[FISHER_YATES_SLOTS[k]].visible = true;
      }

      // Animate active flying card along Input -> FRR nip -> Murata 300 kHz -> R=38 mm C-chute -> Drum slot!
      if (cardsDone < 54) {
        geo.flyingPeelCard.visible = true;
        if (cardFrac < 0.35) {
          const p = cardFrac / 0.35;
          geo.flyingPeelCard.position.set(lerp(55, 114, p), 0, lerp(552, 542, p));
          geo.flyingPeelCard.rotation.set(0, lerp(0, 0.22, p), 0);
        } else if (cardFrac < 0.72) {
          const p = (cardFrac - 0.35) / 0.37;
          const arcA = lerp(0.15, 2.05, p);
          geo.flyingPeelCard.position.set(106 + Math.sin(arcA) * 38, 0, 504 + Math.cos(arcA) * 38);
          geo.flyingPeelCard.rotation.set(0, arcA + 0.1, 0);
        } else {
          const p = (cardFrac - 0.72) / 0.28;
          geo.flyingPeelCard.position.set(lerp(136, 98, p), 0, lerp(484, 466, p));
          geo.flyingPeelCard.rotation.set(0, lerp(2.15, 2.65, p), 0);
        }

        // Flash emerald 300 kHz Murata ultrasonic beam right as card crosses X = 129 mm!
        const beamPulse = Math.exp(-Math.pow((cardFrac - 0.46) / 0.12, 2));
        geo.murataBeamMat.opacity = 0.12 + 0.72 * beamPulse;
      }

      narration = `2/4 · 54-SLOT FISHER-YATES (${cardsDone}/54) — Ricoh FRR → 300 kHz Murata → 188.4 mm drum @ 45 RPM (TV = 0.000)`;
    } else if (u < 0.70) {
      // Phase 3: Curved stainless 9:00 plow swings 20° into 14 mm center drum groove!
      const t = (u - 0.64) / 0.06;
      geo.vaultInputDeck.visible = false;
      geo.vaultOutputDeck.visible = false;
      for (let i = 0; i < 54; i++) geo.drumSlotCards[i].visible = true;
      geo.plowPivot.rotation.y = lerp(-0.35, 0.08, smoothstep(0, 1, t));
      geo.outputCombGroup.position.z = 426.0;
      narration = '3/4 · 9:00 PLOW ENGAGE — Curved stainless plow swings 20° into 14 mm annular drum groove';
    } else {
      // Phase 4: Continuous buttery 360° unload (0° flat bend-free!) onto Output Comb -> lifts to Z=531 mm!
      const t = (u - 0.70) / 0.30;
      const unloadT = Math.min(1.0, t / 0.85);
      const liftT = smoothstep(0.85, 1.0, t);
      const unloaded = Math.min(54, Math.floor(unloadT * 54.0));
      const cardFrac = unloadT * 54.0 - Math.floor(unloadT * 54.0);

      geo.vaultInputDeck.visible = false;
      geo.plowPivot.rotation.y = lerp(0.08, -0.35, liftT);
      geo.drumPivot.rotation.y = unloadT * Math.PI * 2.0;

      for (let i = 0; i < 54; i++) {
        geo.drumSlotCards[i].visible = i >= unloaded;
      }

      // Flying unloaded card glides completely flat (0° bend!) off 9:00 plow onto Output Comb at X=-90!
      if (unloaded < 54 && unloadT < 0.99) {
        geo.flyingUnloadCard.visible = true;
        geo.flyingUnloadCard.position.set(lerp(-42, -90, cardFrac), 0, lerp(420, 428 + (unloaded / 54) * 17.8, cardFrac));
        geo.flyingUnloadCard.rotation.set(0, lerp(0.24, 0.0, cardFrac), 0);
      }

      // Output stack grows cleanly 0 -> 54 cards and rises smoothly to Bridge handoff height Z = 531.0 mm!
      geo.outputCombGroup.position.z = lerp(426.0, 531.0, liftT);
      geo.vaultOutputDeck.visible = unloaded > 0;
      geo.vaultOutputDeck.scale.z = Math.max(0.02, unloaded / 54);
      narration =
        liftT > 0.05
          ? '4/4 · OUTPUT READY — Shuffled 54-card deck lifted to Z = 531.0 mm for zero-slide Bridge pickup'
          : `4/4 · 0° CONTINUOUS UNLOAD (${unloaded}/54) — Single 360° plow sweep (zero card bend · 14.3 dBA sealed)`;
    }

    geo.setEastChairPull(eastChairPull);
    return { narration, activeDot };
  }

  // =========================================================================
  // MODE 5: 5-SEC SERVICE PULL (East Chair -> Magnetic Door -> +375 mm Accuride -> 75° Clamshell!)
  // =========================================================================
  if (modeId === 'service_pull_5sec') {
    activeDot = true;
    const kf = SPEC.studio_3d.animations.service_pull_5sec.keyframes;
    // Find surrounding keyframes
    let k0 = kf[0];
    let k1 = kf[kf.length - 1];
    for (let i = 0; i < kf.length - 1; i++) {
      if (u >= kf[i].u && u <= kf[i + 1].u) {
        k0 = kf[i];
        k1 = kf[i + 1];
        break;
      }
    }
    const segT = k1.u > k0.u ? smoothstep(0, 1, (u - k0.u) / (k1.u - k0.u)) : 0;
    const chairDx = lerp(k0.east_chair_dx_mm, k1.east_chair_dx_mm, segT);
    const doorDx = lerp(k0.east_door_dx_mm, k1.east_door_dx_mm, segT);
    const coreDx = lerp(k0.core_dx_mm, k1.core_dx_mm, segT);
    const clamDeg = lerp(k0.clamshell_deg, k1.clamshell_deg, segT);
    const interlockOn = coreDx < 1.5;

    eastChairPull = Math.max(eastChairPull, chairDx / 450.0);
    geo.setEastChairPull(eastChairPull);
    geo.setCoreExtraction(coreDx, clamDeg, interlockOn, doorDx);
    geo.vaultOutputDeck.visible = true;

    if (u < 0.14) {
      narration = '1/5 · MAGNETIC DOOR RELEASE — East chair clears; 7-stave fluted oak door lifts off N52 magnets (0 fasteners)';
    } else if (u < 0.24) {
      narration = '2/5 · ZERO-ARC INTERLOCK — Floating 8× Mill-Max pogo breaks -1.5 mm INTERLOCK first (green LED darkens)';
    } else if (u < 0.48) {
      narration = '3/5 · 350 mm ACCURIDE EXTRACTION — Core Blade slides +375 mm East (+16 mm clear of Ø464 oak staves!)';
    } else if (u < 0.66) {
      narration = '4/5 · TOOL-FREE SERVICE — 1-latch Ricoh clamshell opens 75° for roller wipe + twin portable bail handles lift';
    } else {
      narration = '5/5 · RE-DOCK & AUTO-REHOME — Blade glides home; INTERLOCK re-energizes; fluted East door seals flush';
    }
    return { narration, activeDot };
  }

  geo.setEastChairPull(eastChairPull);
  return { narration, activeDot };
}
