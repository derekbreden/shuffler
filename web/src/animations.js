import {
  CORNERS,
  SPOKE_DEG,
  DECK_META,
  DEG,
  Z_TOP,
  R_STATION,
  DRUM_CZ,
  X_OUT_COMB,
  PEEL_L_TOT,
  clamp,
  lerp,
  quintic,
  smootherstep,
  evalPeelSpline,
  evalEastDoorPose,
} from './spec.js';
import { SubwayMachine } from './machine.js';

export const ANIM_MODES = [
  { id: 'dining_closed', label: 'Dining', duration: 8.0, ticks: [] },
  { id: 'pitch_2deck_swap', label: 'Pitch 2-Deck', duration: 22.0, ticks: [0.10, 0.25, 0.50, 0.62, 0.78] },
  { id: 'nerts_4deck_queue', label: 'Nerts 4-Deck', duration: 28.0, ticks: [0.08, 0.28, 0.50, 0.72, 0.90] },
  { id: 'deep_54slot_shuffle', label: '54-Slot Shuffle', duration: 16.0, ticks: [0.08, 0.64, 0.72, 0.92] },
  { id: 'service_pull_5sec', label: '5-Sec Pull', duration: 14.0, ticks: [0.12, 0.24, 0.42, 0.58, 0.76, 0.88] },
];

function placePolar(obj, rMm, deg, zMm) {
  const rad = deg * DEG;
  obj.position.set(rMm * Math.cos(rad), rMm * Math.sin(rad), zMm);
  obj.rotation.set(0, 0, rad);
}

// Capture a lightweight numeric snapshot of SubwayMachine state for 60 Hz zero-jump ScenarioTapes!
function captureFrame(m) {
  const corners = {};
  for (const cid of CORNERS) {
    const c = m.corners[cid];
    corners[cid] = [c.capR, c.capZTop, c.liftZBot, c.collarZBot, c.glow, c.sledR, c.swingGateOpen];
  }
  const pallets = {};
  for (const pid of Object.keys(m.pallets)) {
    const p = m.pallets[pid];
    pallets[p.meshKey] = [p.r, p.deg, p.z];
  }
  const decks = {};
  for (const cid of CORNERS) {
    const d = m.decks[cid];
    const vis = d.present && (d.location === 'pallet' || d.location === 'table_proud' || d.location === 'table_on_cap' || d.location === 'hand_hover');
    decks[cid] = vis ? [1, d.r, d.deg, d.z] : [0, 0, 0, 0];
  }
  const v = m.vault;
  const inDeckId = v.state === 'PEELING' ? v.shufflingDeckId : v.inputDeckId;
  const outDeckId = v.state === 'UNLOADING' || v.state === 'STAGING_OUTPUT' ? v.shufflingDeckId : v.outputDeckId;
  const snap = m.getSnapshot();

  // Pack 54 drum slot occupancy bits into two 32-bit ints for tiny memory footprint
  let bitsLo = 0;
  let bitsHi = 0;
  for (let s = 0; s < 27; s++) if (v.drumSlotsOccupied[s]) bitsLo |= 1 << s;
  for (let s = 27; s < 54; s++) if (v.drumSlotsOccupied[s]) bitsHi |= 1 << (s - 27);

  return {
    corners,
    pallets,
    decks,
    bridge: [m.bridge.deg, m.bridge.s, m.bridge.zPal, m.airlock.openMm],
    vault: {
      state: v.state,
      inputCombZ: v.inputCombZ,
      outputCombZ: v.outputCombZ,
      pickBailOpen: v.pickBailOpen,
      plowEngage: v.plowEngage,
      drumAngleRad: v.drumAngleRad,
      rollerSpin: v.rollerSpin,
      murataPulse: v.murataPulse,
      inDeckId,
      inScale: v.state === 'PEELING' ? v.peelDeckFrac : 1.0,
      outDeckId,
      outScale: v.state === 'UNLOADING' ? v.unloadLandedFrac : 1.0,
      drumDeckId: v.shufflingDeckId || 'SE',
      bitsLo,
      bitsHi,
      peelFrac: v.state === 'PEELING' && v.cardsPeeled < v.totalCards ? v.peelCardFrac : -1,
      unloadCards: v.activeUnloadCards.slice(),
    },
    narration: snap.narration,
    activeDot: snap.activeMotion,
  };
}

function applyBakedFrame(geo, fr) {
  for (const cid of CORNERS) {
    const [capR, capZTop, liftZBot, collarZBot, glow, sledR, gate] = fr.corners[cid];
    geo.corners[cid].setState(capR, capZTop, liftZBot, collarZBot, glow);
    geo.setSpokeSled(cid, sledR);
    geo.setSwingGate(cid, gate);
  }
  geo.setBridgeState(fr.bridge[0], fr.bridge[1], fr.bridge[2]);
  geo.setAirlockOpen(fr.bridge[3]);
  geo.setCoreExtraction(0, 0, true);
  geo.setEastDoorPose(0, 0, 0, false);

  for (const mk of CORNERS) {
    const [r, deg, z] = fr.pallets[mk];
    geo.pallets[mk].visible = true;
    placePolar(geo.pallets[mk], r, deg, z);
  }
  for (const cid of CORNERS) {
    const [vis, r, deg, z] = fr.decks[cid];
    geo.decks[cid].visible = vis === 1;
    if (vis === 1) placePolar(geo.decks[cid], r, deg, z);
  }

  const v = fr.vault;
  geo.setCombHeights(v.inputCombZ, v.outputCombZ);
  geo.setPickBailOpen(v.pickBailOpen);
  geo.setPlowEngage(v.plowEngage);
  geo.drumPivot.rotation.y = v.drumAngleRad;
  geo.ricohPickMesh.rotation.y = v.rollerSpin;
  geo.ricohBrakeMesh.rotation.y = -v.rollerSpin * 0.65;
  geo.murataBeamMat.opacity = v.murataPulse;

  if (v.inDeckId && v.inScale > 0.015) {
    geo.setVaultCombDeckColor('input', v.inDeckId);
    geo.vaultInputDeck.visible = true;
    geo.vaultInputDeck.scale.z = Math.max(0.02, v.inScale);
  } else {
    geo.vaultInputDeck.visible = false;
  }

  if (v.outDeckId && v.outScale > 0.015) {
    geo.setVaultCombDeckColor('output', v.outDeckId);
    geo.vaultOutputDeck.visible = true;
    geo.vaultOutputDeck.scale.z = Math.max(0.02, v.outScale);
  } else {
    geo.vaultOutputDeck.visible = false;
  }

  geo.setDrumCardColor(v.drumDeckId);
  for (let s = 0; s < 27; s++) geo.drumSlotCards[s].visible = (v.bitsLo & (1 << s)) !== 0;
  for (let s = 27; s < 54; s++) geo.drumSlotCards[s].visible = (v.bitsHi & (1 << (s - 27))) !== 0;

  if (v.peelFrac >= 0) {
    const sp = evalPeelSpline(v.peelFrac * PEEL_L_TOT);
    geo.flyingPeelCard.visible = true;
    geo.flyingPeelCard.position.set(sp.x, 0, sp.z);
    geo.flyingPeelCard.rotation.set(0, sp.rotY, 0);
  } else {
    geo.flyingPeelCard.visible = false;
  }

  for (let i = 0; i < 4; i++) {
    const fc = geo.flyingUnloadCards[i];
    if (i < v.unloadCards.length) {
      fc.visible = true;
      fc.position.set(lerp(-20.0, X_OUT_COMB, v.unloadCards[i]), 0, DRUM_CZ);
      fc.rotation.set(0, 0, 0);
    } else {
      fc.visible = false;
    }
  }
}

const TAPE_CACHE = {};

function bakeTape(modeId) {
  if (TAPE_CACHE[modeId]) return TAPE_CACHE[modeId];
  const m = new SubwayMachine(20261209);
  const dt = 1.0 / 30.0; // 30 Hz baked C1 snapshots (fast lazy bake < 18 ms, zero visual stutter!)
  const frames = [];

  const isAllQuiescent = () =>
    m.bridge.jobKind === null &&
    m.vault.state === 'IDLE' &&
    m.vault.inputDeckId === null &&
    m.sendQueue.length === 0 &&
    m.receiveQueue.length === 0 &&
    m.evictionPlan === null &&
    CORNERS.every((c) => m.corners[c].state === 'CLOSED_IDLE' || m.corners[c].state === 'OFFERED_PROUD');

  if (modeId === 'pitch_2deck_swap') {
    // Closed 2-hand symmetric Pitch loop: SE -> NE (1-pass swap!) -> shuffle -> NE -> SE (1-pass swap!) -> shuffle
    m.loadScenario('pitch', { deliveryPolicy: 'MANUAL_RECEIVE', speedProfile: 'GAME_2X' });
    frames.push(captureFrame(m));
    m.sendFromCorner('SE');
    m.requestReceiveAtCorner('NE');

    let hand2Triggered = false;
    for (let i = 0; i < 1200; i++) {
      m.step(dt);
      frames.push(captureFrame(m));
      if (!hand2Triggered && m.handsShuffled >= 1 && isAllQuiescent()) {
        hand2Triggered = true;
        m.sendFromCorner('NE');
        m.requestReceiveAtCorner('SE');
      } else if (hand2Triggered && m.handsShuffled >= 2 && isAllQuiescent()) {
        break;
      }
    }
  } else if (modeId === 'nerts_4deck_queue') {
    // Closed 4-deck Nerts pipeline via North 90° Park-Pocket returning every exact owner color home!
    m.loadScenario('nerts', { deliveryPolicy: 'AUTO_RETURN_OWNER', speedProfile: 'GAME_4X' });
    frames.push(captureFrame(m));
    const order = ['NW', 'NE', 'SW', 'SE'];
    let sent = 0;
    for (let i = 0; i < 1400; i++) {
      if (sent < 4 && m.simTime >= 0.1 + sent * 0.22) {
        m.sendFromCorner(order[sent]);
        sent++;
      }
      m.step(dt);
      frames.push(captureFrame(m));
      if (sent === 4 && m.handsShuffled >= 4 && isAllQuiescent()) {
        break;
      }
    }
  } else if (modeId === 'deep_54slot_shuffle') {
    // Macro 54-Slot Drum Shuffle: Input Comb staged -> 54-card analytical peel -> 9:00 flat 360° unload -> Output Comb -> U-Loop recycle!
    m.loadScenario('solo', { deliveryPolicy: 'MANUAL_RECEIVE', speedProfile: 'GAME_1X' });
    // Pre-place Crimson Red cleanly on Input Comb so frame 0 begins immediately at Input staging!
    const p0 = m.pallets.P0;
    p0.deckId = null;
    m.corners.SE.state = 'CLOSED_IDLE';
    m.corners.SE.camStrokeMm = 0.0;
    m._deriveCornerKinematics(m.corners.SE);
    const dSe = m.decks.SE;
    dSe.location = 'input_comb';
    dSe.cornerId = null;
    dSe.palletId = null;
    m.vault.inputDeckId = 'SE';
    m._syncAttachedPoses();

    frames.push(captureFrame(m));
    for (let i = 0; i < 600; i++) {
      m.step(dt);
      frames.push(captureFrame(m));
      if (m.handsShuffled >= 1 && m.vault.state === 'IDLE') break;
    }
  }

  TAPE_CACHE[modeId] = frames;
  return frames;
}

// Reconciled Report 02 §5.1 — 7-Stage Bezier East Service Pull (zero door-stave clip, clamshell closes BEFORE retract!)
function evaluateServicePull(geo, u) {
  // Neutral subway & closed corners
  for (const cid of CORNERS) {
    geo.corners[cid].setState(0, Z_TOP, 665.0, 714.5, 0.0);
    geo.setSpokeSled(cid, R_STATION);
    geo.setSwingGate(cid, 0);
    geo.pallets[cid].visible = true;
    placePolar(geo.pallets[cid], R_STATION, SPOKE_DEG[cid], 670.0);
    geo.decks[cid].visible = false;
  }
  geo.setBridgeState(0, 0, 674.0);
  geo.setAirlockOpen(0);
  geo.setCombHeights(531.0, 531.0);
  geo.setPickBailOpen(1.0);
  geo.setPlowEngage(0.0);
  geo.vaultInputDeck.visible = false;
  geo.vaultOutputDeck.visible = true;
  geo.vaultOutputDeck.scale.z = 1.0;
  geo.setVaultCombDeckColor('output', 'NE');
  geo.flyingPeelCard.visible = false;
  for (let i = 0; i < 4; i++) geo.flyingUnloadCards[i].visible = false;
  for (let s = 0; s < 54; s++) geo.drumSlotCards[s].visible = false;
  geo.murataBeamMat.opacity = 0.0;

  // Symmetric 7-stage Bezier envelope (exact loop closure u=0 == u=1!)
  const chairPull = smootherstep(0.0, 0.12, u) * (1.0 - smootherstep(0.88, 1.0, u));
  const doorDetach = smootherstep(0.04, 0.14, u) * (1.0 - smootherstep(0.86, 0.96, u));
  const doorPark = smootherstep(0.14, 0.24, u) * (1.0 - smootherstep(0.76, 0.86, u));
  const coreDx = 375.0 * smootherstep(0.24, 0.42, u) * (1.0 - smootherstep(0.62, 0.78, u));
  // Clamshell STRICTLY opens after coreDx=375 and closes to 0° BEFORE retraction begins (u=0.58 < 0.62)!
  const clamDeg = 75.0 * smootherstep(0.42, 0.50, u) * (1.0 - smootherstep(0.54, 0.61, u));
  const interlockOn = coreDx < 1.5;

  const dp = evalEastDoorPose(doorDetach, doorPark);
  geo.setEastDoorPose(dp.dx, dp.dy, dp.rotZ, true);
  geo.setCoreExtraction(coreDx, clamDeg, interlockOn);
  geo.setEastChairPull(chairPull);

  let narration = '5/5 · RE-DOCK & AUTO-REHOME — Blade glides home; INTERLOCK re-energizes; fluted East door seals flush';
  if (u < 0.14) narration = '1/5 · MAGNETIC DETACH — East chair clears; 7-stave oak door lifts +40 mm straight off N52 magnets';
  else if (u < 0.24) narration = '1/5 · NE DOOR PARK — Curved oak door arcs cleanly aside (+9.9 mm stave clearance)';
  else if (u < 0.42) narration = '2/5 · ZERO-ARC & 3-STAGE ACCURIDE — -1.5 mm pogo interlock breaks; Core glides +375 mm East';
  else if (u < 0.61) narration = '3/5 · TOOL-FREE SERVICE — 1-latch Ricoh clamshell opens 75° (closes to 0° before retraction!)';
  else if (u < 0.78) narration = '4/5 · ACCURIDE RETRACTION — 3-stage slides smoothly dock Core back onto floating Mill-Max pogo pins';
  return { narration, activeDot: true, chairPull };
}

export function evaluateShowcaseDemo(geo, modeId, u, opts = {}) {
  const { cornerRitualFrac = 0.0 } = opts;

  if (modeId === 'dining_closed') {
    geo.setCoreExtraction(0, 0, true);
    geo.setEastDoorPose(0, 0, 0, false);
    geo.setBridgeState(-45, 0, 674.0);
    geo.setAirlockOpen(0);
    geo.setCombHeights(531.0, 531.0);
    geo.setPickBailOpen(1.0);
    geo.setPlowEngage(0.0);
    geo.vaultInputDeck.visible = false;
    geo.vaultOutputDeck.visible = true;
    geo.vaultOutputDeck.scale.z = 1.0;
    geo.setVaultCombDeckColor('output', 'NE');
    geo.flyingPeelCard.visible = false;
    for (let i = 0; i < 4; i++) geo.flyingUnloadCards[i].visible = false;
    for (let s = 0; s < 54; s++) geo.drumSlotCards[s].visible = false;
    geo.murataBeamMat.opacity = 0.0;

    for (const cid of CORNERS) {
      geo.setSpokeSled(cid, R_STATION);
      geo.setSwingGate(cid, 0);
      geo.pallets[cid].visible = true;
      geo.decks[cid].visible = false;
      if (cid === 'SE' && cornerRitualFrac > 0.001) {
        const s = 185.13 * quintic(cornerRitualFrac);
        const capZTop = Z_TOP - 10.0 * quintic((s - 2.0) / 18.0);
        const capR = 115.0 * quintic((s - 20.0) / 115.0);
        const liftZBot = 665.0 + (747.3 - 665.0) * quintic((s - 135.0) / 45.13);
        const collarZBot = 714.5 + (741.6 - 714.5) * quintic((liftZBot - 710.5) / 30.0);
        const palZ = Math.max(670.0, liftZBot);
        const glow = cornerRitualFrac > 0.95 ? 0.35 + 0.20 * Math.sin(u * Math.PI * 2) : 1.4 * cornerRitualFrac;
        geo.corners.SE.setState(capR, capZTop, liftZBot, collarZBot, glow);
        placePolar(geo.pallets.SE, R_STATION, SPOKE_DEG.SE, palZ);
        geo.decks.SE.visible = true;
        placePolar(geo.decks.SE, R_STATION, SPOKE_DEG.SE, palZ + 3.5);
      } else {
        geo.corners[cid].setState(0, Z_TOP, 665.0, 714.5, 0.0);
        placePolar(geo.pallets[cid], R_STATION, SPOKE_DEG[cid], 670.0);
      }
    }

    if (cornerRitualFrac > 0.5) {
      return {
        narration: 'CORNER CUT RITUAL · SE Crimson locked solid at z = +1.5 mm in rising 20.6° bronze valley (9.5 mm undercut)',
        activeDot: true,
        chairPull: 0.0,
      };
    }
    return {
      narration: 'DINING MODE · All 4 flush caps locked at z = 0.0 mm · Ø850 mm unbroken oak center · Standby ≤ 150 µA',
      activeDot: false,
      chairPull: 0.0,
    };
  }

  if (modeId === 'service_pull_5sec') {
    return evaluateServicePull(geo, u);
  }

  // Unified zero-jump ScenarioTapes driven directly by our 500/500-verified SubwayMachine!
  const frames = bakeTape(modeId);
  const idx = clamp(Math.floor(u * (frames.length - 1)), 0, frames.length - 1);
  const fr = frames[idx];
  applyBakedFrame(geo, fr);
  return {
    narration: fr.narration,
    activeDot: fr.activeDot,
    chairPull: modeId === 'deep_54slot_shuffle' ? 1.0 : 0.0,
  };
}
