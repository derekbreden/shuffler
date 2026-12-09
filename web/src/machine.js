import {
  CORNERS,
  SPOKE_DEG,
  DECK_META,
  DEG,
  Z_TOP,
  R_STATION,
  DRUM_CX,
  DRUM_CZ,
  X_IN_COMB,
  X_OUT_COMB,
  Z_FRR_NIP,
  PEEL_L1,
  PEEL_L2,
  PEEL_L_TOT,
  clamp,
  lerp,
  quintic,
  smootherstep,
  c2Trapezoid,
  wrapPi,
  mod2Pi,
  swingGateOpenFrac,
  slotAlignAngle,
  evalPeelSpline,
} from './spec.js';

const R_WAIT = 294.5;
const R_DOCK = 250.0;
const PALLET_H = 3.5;
const DECK_H = 17.8;

const Z_PAL_TRANSIT = 670.0;
const Z_CORNER_PARK = 665.0;
const Z_BRIDGE_APPROACH = 668.2; // Reconciled C-01: strictly > 668.0 everywhere outside vault
const Z_BRIDGE_LIFT = 674.0;
const Z_PAL_RECV_BOT = 741.3;
const Z_PAL_PROUD_BOT = 747.3;
const Z_VAULT_PASS = 518.0;
const Z_COMB_HANDOFF = 531.0;
const Z_PAL_COMB_KISS = Z_COMB_HANDOFF - PALLET_H; // 527.5 mm exact zero-jump crossing

const AIRLOCK_OPEN_MM = 60.0;
const S_ROT_LIMIT = 65.0; // Reconciled C-02: R_max = 167.50 <= 170.0 bore

export const SPEED_PROFILES = {
  GAME_0_5X: { subwayScale: 0.55, vaultShuffleS: 20.0 },
  GAME_1X: { subwayScale: 1.0, vaultShuffleS: 12.15 },
  GAME_2X: { subwayScale: 1.35, vaultShuffleS: 6.08 },
  GAME_4X: { subwayScale: 1.75, vaultShuffleS: 3.04 },
};

const INBOUND_PLAYER_STATES = new Set([
  'AWAITING_PALLET',
  'OPENING_FOR_DROP',
  'DROPPING_DECK',
  'LOWERING_AND_SEALING',
  'TRANSIT_INWARD_WAIT',
  'WAITING_AT_GATE',
  'DOCKING_INWARD',
  'BRIDGE_HANDOFF_IN',
]);

const OUTBOUND_PLAYER_STATES = new Set([
  'OPENING_TO_OFFER',
  'OFFERED_PROUD',
  'CUTTING_RITUAL',
  'PLAYING_HAND',
  'AUTO_CLOSING_EMPTY',
]);

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class MotionSegment {
  constructor(start, target, duration) {
    this.start = start;
    this.target = target;
    this.duration = duration;
    this.elapsed = 0.0;
    this.done = duration <= 0.0;
  }

  static create(start, target, vMax, aMax, minDur = 0.06) {
    const dist = Math.abs(target - start);
    if (dist < 1e-5) return new MotionSegment(target, target, 0.0);
    const tVel = (1.875 * dist) / vMax;
    const tAcc = Math.sqrt((5.7735 * dist) / aMax);
    return new MotionSegment(start, target, Math.max(minDur, tVel, tAcc));
  }

  step(dt) {
    if (this.done || this.duration <= 0.0) {
      this.done = true;
      return [this.target, true];
    }
    this.elapsed += dt;
    const u = Math.min(1.0, this.elapsed / this.duration);
    if (u >= 1.0) {
      this.done = true;
      return [this.target, true];
    }
    return [this.start + (this.target - this.start) * quintic(u), false];
  }
}

function liftKissStroke(mode) {
  const liftPeak = mode === 'PROUD' ? Z_PAL_PROUD_BOT : Z_PAL_RECV_BOT;
  const targetU = (Z_PAL_TRANSIT - Z_CORNER_PARK) / (liftPeak - Z_CORNER_PARK);
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < 30; i++) {
    const mid = 0.5 * (lo + hi);
    if (quintic(mid) < targetU) lo = mid;
    else hi = mid;
  }
  return 135.0 + 45.13 * (0.5 * (lo + hi));
}

function placePolar(obj, rMm, deg, zMm) {
  const rad = deg * DEG;
  obj.position.set(rMm * Math.cos(rad), rMm * Math.sin(rad), zMm);
  obj.rotation.set(0, 0, rad);
}

export class SubwayMachine {
  constructor(seed = 20261209) {
    this.FIXED_DT = 1.0 / 120.0;
    this.rng = makeRng(seed);
    this.simTime = 0.0;
    this.dtAccum = 0.0;
    this.speedProfile = 'GAME_1X';
    this.deliveryPolicy = 'MANUAL_RECEIVE';
    this.scenario = 'pitch';
    this.handsShuffled = 0;

    this.pallets = {};
    this.decks = {};
    this.corners = {};
    this.park = { angleDeg: 90.0, dockR: R_DOCK, seatZ: Z_PAL_TRANSIT, palletId: null };
    this.bridge = {};
    this.airlock = { openMm: 0.0 };
    this.vault = {};
    this.sendQueue = [];
    this.receiveQueue = [];
    this.palletCallQueue = [];
    this.spokeLock = { SE: null, NE: null, NW: null, SW: null };
    this.evictionPlan = null;
    this._uloopDropped = false;
    this.onePassSwapCount = 0;

    this.loadScenario('pitch');
  }

  setSpeedProfile(profileKey) {
    if (SPEED_PROFILES[profileKey]) this.speedProfile = profileKey;
  }

  setDeliveryPolicy(policy) {
    this.deliveryPolicy = policy;
  }

  loadScenario(scenario = 'pitch', { deliveryPolicy = null, speedProfile = null, soloOnCap = false } = {}) {
    this.scenario = scenario;
    if (speedProfile && SPEED_PROFILES[speedProfile]) this.speedProfile = speedProfile;
    this.simTime = 0.0;
    this.dtAccum = 0.0;
    this.handsShuffled = 0;
    this.onePassSwapCount = 0;
    this.sendQueue = [];
    this.receiveQueue = [];
    this.palletCallQueue = [];
    this.spokeLock = { SE: null, NE: null, NW: null, SW: null };
    this.evictionPlan = null;
    this._uloopDropped = false;

    this.corners = {};
    for (const cid of CORNERS) {
      this.corners[cid] = {
        id: cid,
        angleDeg: SPOKE_DEG[cid],
        state: 'CLOSED_IDLE',
        stateTime: 0.0,
        palletId: null,
        tableDeckId: null,
        outboundIntent: null,
        camStrokeMm: 0.0,
        camTargetMode: 'PROUD',
        camMotion: null,
        camMotionQueue: [],
        sledR: R_STATION,
        sledMotion: null,
        handZ: Z_TOP,
        handMotion: null,
        glow: 0.0,
        capR: 0.0,
        capZTop: Z_TOP,
        liftZBot: Z_CORNER_PARK,
        collarZBot: 714.5,
        swingGateOpen: 0.0,
      };
    }

    this.park = { angleDeg: 90.0, dockR: R_DOCK, seatZ: Z_PAL_TRANSIT, palletId: null };
    this.bridge = {
      deg: SPOKE_DEG.SE,
      s: 0.0,
      zPal: Z_BRIDGE_LIFT,
      palletId: null,
      jobKind: null,
      jobTarget: null,
      jobIntent: null,
      jobLabel: 'Ready',
      microQueue: [],
      activeMicro: null,
    };
    this.airlock = { openMm: 0.0 };
    this.vault = {
      state: 'IDLE',
      stateTime: 0.0,
      inputDeckId: null,
      shufflingDeckId: null,
      outputDeckId: null,
      inputCombZ: Z_COMB_HANDOFF,
      outputCombZ: Z_COMB_HANDOFF,
      pickBailOpen: 1.0,
      plowEngage: 0.0,
      drumAngleRad: slotAlignAngle(0),
      drumAngles: [],
      drumAngleEnd: slotAlignAngle(0),
      unloadTriggers: [],
      totalCards: 54,
      cardsPeeled: 0,
      cardsUnloaded: 0,
      peelCardFrac: 0.0,
      peelDeckFrac: 1.0,
      unloadLandedFrac: 0.0,
      unloadSweep: 0.0,
      activeUnloadCards: [],
      murataPulse: 0.0,
      rollerSpin: 0.0,
      permutation: [],
      drumSlotsOccupied: new Array(54).fill(false),
    };

    this.pallets = {
      P0: { id: 'P0', meshKey: 'SE', location: 'spoke', spokeId: 'SE', r: R_STATION, z: Z_PAL_TRANSIT, deg: SPOKE_DEG.SE, deckId: null },
      P1: { id: 'P1', meshKey: 'NE', location: 'spoke', spokeId: 'NE', r: R_STATION, z: Z_PAL_TRANSIT, deg: SPOKE_DEG.NE, deckId: null },
      P2: { id: 'P2', meshKey: 'NW', location: 'spoke', spokeId: 'NW', r: R_STATION, z: Z_PAL_TRANSIT, deg: SPOKE_DEG.NW, deckId: null },
      P3: { id: 'P3', meshKey: 'SW', location: 'spoke', spokeId: 'SW', r: R_STATION, z: Z_PAL_TRANSIT, deg: SPOKE_DEG.SW, deckId: null },
    };

    this.decks = {};
    for (const cid of CORNERS) {
      this.decks[cid] = {
        id: cid,
        present: false,
        location: 'inactive',
        cornerId: null,
        palletId: null,
        ownerCorner: cid,
        shuffled: false,
        cardCount: 54,
        r: R_STATION,
        deg: SPOKE_DEG[cid],
        z: Z_TOP + 1.5,
      };
    }

    if (scenario === 'pitch') {
      this.deliveryPolicy = deliveryPolicy || 'MANUAL_RECEIVE';
      this._assignPalletToSpoke('P0', 'SE', 'SE');
      this._assignPalletToPark('P1');
      this._assignPalletToSpoke('P2', 'NW', null);
      this._assignPalletToSpoke('P3', 'SW', null);
      const dNe = this.decks.NE;
      dNe.present = true;
      dNe.location = 'output_comb';
      dNe.shuffled = true;
      this.vault.outputDeckId = 'NE';
      this.bridge.deg = SPOKE_DEG.SE;
    } else if (scenario === 'nerts') {
      this.deliveryPolicy = deliveryPolicy || 'MANUAL_RECEIVE';
      this._assignPalletToSpoke('P0', 'SE', 'SE');
      this._assignPalletToSpoke('P1', 'NE', 'NE');
      this._assignPalletToSpoke('P2', 'NW', 'NW');
      this._assignPalletToSpoke('P3', 'SW', 'SW');
      this.bridge.deg = 0.0;
    } else if (scenario === 'solo') {
      this.deliveryPolicy = deliveryPolicy || 'MANUAL_RECEIVE';
      if (soloOnCap) {
        this._assignPalletToSpoke('P0', 'SE', null);
        this._assignPalletToSpoke('P1', 'NE', null);
        this._assignPalletToSpoke('P2', 'NW', null);
        this._assignPalletToSpoke('P3', 'SW', null);
        const dSe = this.decks.SE;
        dSe.present = true;
        dSe.location = 'table_on_cap';
        dSe.cornerId = 'SE';
        dSe.r = R_STATION;
        dSe.deg = SPOKE_DEG.SE;
        dSe.z = Z_TOP;
        this.corners.SE.tableDeckId = 'SE';
      } else {
        this._assignPalletToSpoke('P0', 'SE', 'SE');
        this._assignPalletToSpoke('P1', 'NE', null);
        this._assignPalletToSpoke('P2', 'NW', null);
        this._assignPalletToSpoke('P3', 'SW', null);
      }
      this.bridge.deg = 0.0;
    }

    for (const cid of CORNERS) this._deriveCornerKinematics(this.corners[cid]);
    this._updatePassiveSwingGates();
    this._syncAttachedPoses();
  }

  _assignPalletToSpoke(pid, cid, proudDeckId) {
    const p = this.pallets[pid];
    const c = this.corners[cid];
    p.location = 'spoke';
    p.spokeId = cid;
    p.r = R_STATION;
    p.deg = SPOKE_DEG[cid];
    p.z = proudDeckId ? Z_PAL_PROUD_BOT : Z_PAL_TRANSIT;
    p.deckId = proudDeckId;
    c.palletId = pid;
    c.sledR = R_STATION;
    if (proudDeckId) {
      c.state = 'OFFERED_PROUD';
      c.camTargetMode = 'PROUD';
      c.camStrokeMm = 185.13;
      const d = this.decks[proudDeckId];
      d.present = true;
      d.location = 'table_proud';
      d.cornerId = cid;
      d.palletId = pid;
      d.shuffled = false;
      d.r = R_STATION;
      d.deg = SPOKE_DEG[cid];
      d.z = Z_PAL_PROUD_BOT + PALLET_H;
    } else {
      c.state = 'CLOSED_IDLE';
      c.camStrokeMm = 0.0;
    }
  }

  _assignPalletToPark(pid) {
    const p = this.pallets[pid];
    p.location = 'park';
    p.spokeId = null;
    p.r = R_DOCK;
    p.deg = SPOKE_DEG.PARK;
    p.z = Z_PAL_TRANSIT;
    p.deckId = null;
    this.park.palletId = pid;
  }

  _deriveCornerKinematics(c) {
    const s = c.camStrokeMm;
    const liftPeak = c.camTargetMode === 'PROUD' ? Z_PAL_PROUD_BOT : Z_PAL_RECV_BOT;
    const dropU = quintic((s - 2.0) / 18.0);
    c.capZTop = Z_TOP - 10.0 * dropU;
    const tuckU = quintic((s - 20.0) / 115.0);
    c.capR = 115.0 * tuckU;
    const liftU = quintic((s - 135.0) / 45.13);
    c.liftZBot = Z_CORNER_PARK + (liftPeak - Z_CORNER_PARK) * liftU;
    const collarU = quintic((c.liftZBot - 710.5) / 30.0);
    c.collarZBot = 714.5 + (741.6 - 714.5) * collarU;

    // Ritual 2200 K hairline lighting: dark when closed idle or offered steady; warm glow during cap/lift motion!
    if (c.state === 'OPENING_FOR_DROP' || c.state === 'DROPPING_DECK' || c.state === 'LOWERING_AND_SEALING') {
      c.glow = lerp(0.5, 1.85, clamp(s / 180.0, 0, 1));
    } else if (c.state === 'OPENING_TO_OFFER') {
      c.glow = 1.9 * (1.0 - smootherstep(160.0, 185.13, s));
    } else if (c.state === 'TRANSIT_INWARD_WAIT' || c.state === 'WAITING_AT_GATE' || c.state === 'DOCKING_INWARD') {
      c.glow = 0.32 + 0.18 * (0.5 + 0.5 * Math.sin(this.simTime * 3.0));
    } else if (this.receiveQueue.includes(c.id)) {
      c.glow = 0.42 + 0.34 * (0.5 + 0.5 * Math.sin(this.simTime * 3.45));
    } else {
      c.glow = 0.0;
    }
  }

  _startCornerCamSplit(c, targetStroke) {
    const sKiss = liftKissStroke(c.camTargetMode);
    const cur = c.camStrokeMm;
    c.camMotionQueue = [];
    if ((cur < sKiss - 0.1 && targetStroke > sKiss + 0.1) || (cur > sKiss + 0.1 && targetStroke < sKiss - 0.1)) {
      c.camMotion = MotionSegment.create(cur, sKiss, 145.0, 620.0, 0.12);
      c.camMotionQueue.push(MotionSegment.create(sKiss, targetStroke, 145.0, 620.0, 0.12));
    } else {
      c.camMotion = MotionSegment.create(cur, targetStroke, 145.0, 620.0, 0.12);
    }
  }

  _stepCornerCam(c, dt) {
    if (!c.camMotion) return true;
    const [val, done] = c.camMotion.step(dt);
    c.camStrokeMm = val;
    if (done) {
      if (c.camMotionQueue.length > 0) {
        c.camMotion = c.camMotionQueue.shift();
        return false;
      }
      c.camMotion = null;
      return true;
    }
    return false;
  }

  getTabletopDeckAt(cornerId) {
    for (const cid of CORNERS) {
      const d = this.decks[cid];
      if (d.present && d.cornerId === cornerId && (d.location === 'table_proud' || d.location === 'table_on_cap' || d.location === 'hand_hover')) {
        return d;
      }
    }
    return null;
  }

  clickCorner(cornerId) {
    if (this.getTabletopDeckAt(cornerId)) return this.sendFromCorner(cornerId);
    if (this.receiveQueue.includes(cornerId)) return this.cancelReceiveAtCorner(cornerId);
    return this.requestReceiveAtCorner(cornerId);
  }

  sendFromCorner(cornerId) {
    const c = this.corners[cornerId];
    const deck = this.getTabletopDeckAt(cornerId);
    if (!deck) return { ok: false, action: 'no_deck', deckId: null };

    if (c.state === 'OFFERED_PROUD' && deck.location === 'table_proud') {
      deck.shuffled = false; // Reconciled C-12: always re-shuffle re-sent decks!
      deck.location = 'pallet';
      deck.cornerId = null;
      c.tableDeckId = null;
      this._startCornerCamSplit(c, 0.0);
      c.state = 'LOWERING_AND_SEALING';
      c.stateTime = 0.0;
      return { ok: true, action: 'accepting', deckId: deck.id };
    }
    if (c.state === 'CLOSED_IDLE' && deck.location === 'table_on_cap') {
      deck.shuffled = false;
      this._removeFrom(this.receiveQueue, cornerId);
      if (c.palletId && this.spokeLock[cornerId] === null && this.pallets[c.palletId].deckId === null) {
        this._beginOpenForDrop(c, deck);
        return { ok: true, action: 'accepting', deckId: deck.id };
      }
      c.state = 'AWAITING_PALLET';
      c.stateTime = 0.0;
      if (!this.palletCallQueue.includes(cornerId)) this.palletCallQueue.push(cornerId);
      return { ok: true, action: 'queued_send', deckId: deck.id };
    }
    return { ok: false, action: `busy_${c.state}`, deckId: deck.id };
  }

  _beginOpenForDrop(c, deck) {
    deck.location = 'hand_hover';
    c.camTargetMode = 'RECEPTION';
    this._startCornerCamSplit(c, 180.13);
    c.handZ = Z_TOP;
    c.handMotion = MotionSegment.create(Z_TOP, Z_TOP + 48.7, 320.0, 1400.0, 0.35);
    c.state = 'OPENING_FOR_DROP';
    c.stateTime = 0.0;
  }

  requestReceiveAtCorner(cornerId) {
    const c = this.corners[cornerId];
    if (this.getTabletopDeckAt(cornerId)) return { ok: false, action: 'occupied_tabletop' };
    if (INBOUND_PLAYER_STATES.has(c.state) || OUTBOUND_PLAYER_STATES.has(c.state)) {
      return { ok: false, action: `busy_${c.state}` };
    }
    // Guard 1 (Reconciled C-11): Reject if eviction plan or bridge delivery is already targeting this corner!
    if (this.evictionPlan && this.evictionPlan.targetCorner === cornerId) {
      return { ok: false, action: 'already_receiving' };
    }
    if (this.bridge.jobKind === 'DELIVER_SPOKE' && this.bridge.jobTarget === cornerId && this.bridge.jobIntent === 'OFFER_DECK') {
      return { ok: false, action: 'already_receiving' };
    }
    if (
      c.outboundIntent === 'OFFER_DECK' &&
      (c.state === 'MEETING_BRIDGE_PREWAIT' ||
        c.state === 'MEETING_BRIDGE_WAIT_GATE' ||
        c.state === 'MEETING_BRIDGE_DOCK' ||
        c.state === 'BRIDGE_HANDOFF_OUT' ||
        c.state === 'TRANSIT_OUTWARD')
    ) {
      return { ok: false, action: 'already_receiving' };
    }
    if (this.spokeLock[cornerId] === 'FETCH_IN') return { ok: false, action: 'busy_fetch_in' };
    if (this.receiveQueue.includes(cornerId)) return { ok: true, action: 'already_queued' };

    this.receiveQueue.push(cornerId);
    return { ok: true, action: this.vault.outputDeckId ? 'delivering' : 'queued_receive' };
  }

  cancelReceiveAtCorner(cornerId) {
    if (!this.receiveQueue.includes(cornerId)) return { ok: false, action: 'not_queued' };
    this._removeFrom(this.receiveQueue, cornerId);
    return { ok: true, action: 'canceled_receive' };
  }

  playHand(cornerId) {
    const c = this.corners[cornerId];
    const deck = this.getTabletopDeckAt(cornerId);
    if (c.state !== 'OFFERED_PROUD' || !deck) return { ok: false, action: 'no_proud_deck' };
    const p = this.pallets[c.palletId];
    p.deckId = null;
    deck.palletId = null;
    deck.location = 'hand_hover';
    deck.shuffled = false;
    c.tableDeckId = deck.id;
    c.handZ = Z_PAL_PROUD_BOT + PALLET_H;
    c.handMotion = MotionSegment.create(c.handZ, Z_TOP + 65.0, 320.0, 1400.0, 0.35);
    c.state = 'PLAYING_HAND';
    c.stateTime = 0.0;
    return { ok: true, action: 'play_hand_started' };
  }

  cutDeck(cornerId) {
    const c = this.corners[cornerId];
    if (c.state !== 'OFFERED_PROUD' || !this.getTabletopDeckAt(cornerId)) return { ok: false, action: 'no_proud_deck' };
    c.state = 'CUTTING_RITUAL';
    c.stateTime = 0.0;
    return { ok: true, action: 'cut_started' };
  }

  step(realDt) {
    this.dtAccum += Math.max(0.0, Math.min(0.1, realDt));
    const profile = SPEED_PROFILES[this.speedProfile] || SPEED_PROFILES.GAME_1X;
    const subScale = profile.subwayScale;

    while (this.dtAccum >= this.FIXED_DT - 1e-12) {
      this.dtAccum -= this.FIXED_DT;
      const dt = this.FIXED_DT;
      const subDt = dt * subScale;
      this.simTime += dt;

      for (const cid of CORNERS) this._stepCorner(this.corners[cid], subDt);
      this._stepBridge(subDt);
      this._updatePassiveSwingGates();
      this._stepVault(dt, profile);
      this._scheduleMaster();
      this._syncAttachedPoses();
    }
  }

  _removeFrom(arr, item) {
    const idx = arr.indexOf(item);
    if (idx !== -1) arr.splice(idx, 1);
  }

  _updatePassiveSwingGates() {
    for (const cid of CORNERS) {
      this.corners[cid].swingGateOpen = swingGateOpenFrac(this.bridge.deg, this.bridge.s, SPOKE_DEG[cid]);
    }
  }

  _stepCorner(c, dt) {
    c.stateTime += dt;

    if (c.state === 'CLOSED_IDLE') {
      this._deriveCornerKinematics(c);
      return;
    }

    if (c.state === 'AWAITING_PALLET') {
      if (c.palletId && this.pallets[c.palletId].deckId === null && this.spokeLock[c.id] === null && Math.abs(c.sledR - R_STATION) < 0.2) {
        this._removeFrom(this.palletCallQueue, c.id);
        this._beginOpenForDrop(c, this.decks[c.tableDeckId]);
      }
      this._deriveCornerKinematics(c);
      return;
    }

    if (c.state === 'OPENING_FOR_DROP') {
      const camDone = this._stepCornerCam(c, dt);
      let handDone = true;
      if (c.handMotion) {
        [c.handZ, handDone] = c.handMotion.step(dt);
        if (handDone) c.handMotion = null;
      }
      this._deriveCornerKinematics(c);
      if (camDone && handDone) {
        c.handMotion = MotionSegment.create(c.handZ, Z_PAL_RECV_BOT + PALLET_H, 320.0, 1400.0, 0.30);
        c.state = 'DROPPING_DECK';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'DROPPING_DECK') {
      let handDone = true;
      if (c.handMotion) {
        [c.handZ, handDone] = c.handMotion.step(dt);
        if (handDone) c.handMotion = null;
      }
      this._deriveCornerKinematics(c);
      if (handDone && c.stateTime >= 0.30) {
        const deck = this.decks[c.tableDeckId];
        const p = this.pallets[c.palletId];
        p.deckId = deck.id;
        deck.palletId = p.id;
        deck.location = 'pallet';
        deck.cornerId = null;
        c.tableDeckId = null;
        this._startCornerCamSplit(c, 0.0);
        c.state = 'LOWERING_AND_SEALING';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'LOWERING_AND_SEALING') {
      const camDone = this._stepCornerCam(c, dt);
      this._deriveCornerKinematics(c);
      if (camDone) {
        c.sledMotion = MotionSegment.create(c.sledR, R_WAIT, 550.0, 2158.0, 0.20);
        c.state = 'TRANSIT_INWARD_WAIT';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'TRANSIT_INWARD_WAIT') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        if (!this.sendQueue.includes(c.id)) this.sendQueue.push(c.id);
        c.state = 'WAITING_AT_GATE';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'WAITING_AT_GATE') {
      this._deriveCornerKinematics(c);
      if (
        this.bridge.activeMicro &&
        this.bridge.activeMicro.op === 'WAIT_SPOKE_DOCK' &&
        this.bridge.activeMicro.cornerId === c.id &&
        c.swingGateOpen >= 0.95
      ) {
        c.sledMotion = MotionSegment.create(c.sledR, R_DOCK, 550.0, 2158.0, 0.14);
        c.state = 'DOCKING_INWARD';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'DOCKING_INWARD') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'BRIDGE_HANDOFF_IN';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'EVACUATING_EMPTY_INWARD') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'EVACUATING_WAIT_GATE';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'EVACUATING_WAIT_GATE') {
      this._deriveCornerKinematics(c);
      if (
        this.bridge.activeMicro &&
        this.bridge.activeMicro.op === 'WAIT_SPOKE_DOCK' &&
        this.bridge.activeMicro.cornerId === c.id &&
        c.swingGateOpen >= 0.95
      ) {
        c.sledMotion = MotionSegment.create(c.sledR, R_DOCK, 700.0, 3800.0, 0.12);
        c.state = 'EVACUATING_DOCK';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'EVACUATING_DOCK') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'BRIDGE_HANDOFF_IN';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'STAGED_CLOSED_AT_WAIT') {
      this._deriveCornerKinematics(c);
      if (
        this.bridge.activeMicro &&
        this.bridge.activeMicro.op === 'WAIT_SPOKE_DOCK' &&
        this.bridge.activeMicro.cornerId === c.id &&
        c.swingGateOpen >= 0.95
      ) {
        const p = this.pallets[c.palletId];
        c.sledMotion = MotionSegment.create(c.sledR, R_DOCK, p.deckId ? 550.0 : 700.0, p.deckId ? 2158.0 : 3800.0, 0.14);
        c.state = p.deckId ? 'DOCKING_INWARD' : 'EVACUATING_DOCK';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'BRIDGE_HANDOFF_IN') {
      this._deriveCornerKinematics(c);
      if (c.palletId === null && this.bridge.zPal >= Z_BRIDGE_LIFT - 0.15) {
        c.sledMotion = MotionSegment.create(c.sledR, R_STATION, 700.0, 3800.0, 0.18);
        c.state = 'RETRACTING_EMPTY_SLED';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'RETRACTING_EMPTY_SLED') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'CLOSED_IDLE';
        c.stateTime = 0.0;
        if (!(this.evictionPlan && this.evictionPlan.targetCorner === c.id)) {
          if (this.spokeLock[c.id] === 'FETCH_IN' || this.spokeLock[c.id] === 'EVACUATE_EMPTY' || this.spokeLock[c.id] === 'TEMP_STAGE') {
            this.spokeLock[c.id] = null;
          }
        }
        if (c.tableDeckId !== null) {
          c.state = 'AWAITING_PALLET';
          if (!this.palletCallQueue.includes(c.id)) this.palletCallQueue.push(c.id);
        }
      }
      return;
    }

    if (c.state === 'MEETING_BRIDGE_PREWAIT') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'MEETING_BRIDGE_WAIT_GATE';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'MEETING_BRIDGE_WAIT_GATE') {
      this._deriveCornerKinematics(c);
      if (
        this.bridge.activeMicro &&
        this.bridge.activeMicro.op === 'WAIT_SLED_AT_DOCK' &&
        this.bridge.activeMicro.cornerId === c.id &&
        c.swingGateOpen >= 0.95
      ) {
        c.sledMotion = MotionSegment.create(c.sledR, R_DOCK, 700.0, 3800.0, 0.12);
        c.state = 'MEETING_BRIDGE_DOCK';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'MEETING_BRIDGE_DOCK') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.state = 'BRIDGE_HANDOFF_OUT';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'BRIDGE_HANDOFF_OUT') {
      this._deriveCornerKinematics(c);
      if (c.palletId !== null && this.bridge.zPal <= Z_BRIDGE_APPROACH + 0.15) {
        const p = this.pallets[c.palletId];
        const vmax = p.deckId ? 550.0 : 700.0;
        const amax = p.deckId ? 2158.0 : 3800.0;
        if (c.outboundIntent === 'STAGE_TEMP') {
          c.sledMotion = MotionSegment.create(c.sledR, R_WAIT, vmax, amax, 0.14);
          c.state = 'TRANSIT_OUTWARD_TEMP';
        } else {
          c.sledMotion = MotionSegment.create(c.sledR, R_STATION, vmax, amax, 0.22);
          c.state = 'TRANSIT_OUTWARD';
        }
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'TRANSIT_OUTWARD_TEMP') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        c.outboundIntent = null;
        c.state = 'STAGED_CLOSED_AT_WAIT';
        c.stateTime = 0.0;
        if (!(this.evictionPlan && this.evictionPlan.tempDock === c.id)) {
          if (this.spokeLock[c.id] === 'TEMP_STAGE') this.spokeLock[c.id] = null;
        }
      }
      return;
    }

    if (c.state === 'TRANSIT_OUTWARD') {
      const [r, done] = c.sledMotion.step(dt);
      c.sledR = r;
      this._deriveCornerKinematics(c);
      if (done) {
        c.sledMotion = null;
        const intent = c.outboundIntent;
        c.outboundIntent = null;
        if (intent === 'OFFER_DECK') {
          c.camTargetMode = 'PROUD';
          this._startCornerCamSplit(c, 185.13);
          c.state = 'OPENING_TO_OFFER';
          c.stateTime = 0.0;
        } else {
          this.spokeLock[c.id] = null;
          if (c.tableDeckId !== null) {
            this._removeFrom(this.palletCallQueue, c.id);
            this._beginOpenForDrop(c, this.decks[c.tableDeckId]);
          } else {
            c.state = 'CLOSED_IDLE';
          }
        }
      }
      return;
    }

    if (c.state === 'OPENING_TO_OFFER') {
      const camDone = this._stepCornerCam(c, dt);
      this._deriveCornerKinematics(c);
      if (camDone) {
        const p = this.pallets[c.palletId];
        const d = this.decks[p.deckId];
        d.location = 'table_proud';
        d.cornerId = c.id;
        this.spokeLock[c.id] = null;
        c.state = 'OFFERED_PROUD';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'OFFERED_PROUD') {
      this._deriveCornerKinematics(c);
      return;
    }

    if (c.state === 'CUTTING_RITUAL') {
      this._deriveCornerKinematics(c);
      if (c.stateTime >= 1.40) {
        c.state = 'OFFERED_PROUD';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'PLAYING_HAND') {
      if (c.handMotion) {
        const [hz, done] = c.handMotion.step(dt);
        c.handZ = hz;
        if (done) c.handMotion = null;
      }
      if (c.stateTime >= 0.45 && !c.handMotion) {
        this._startCornerCamSplit(c, 0.0);
        c.state = 'AUTO_CLOSING_EMPTY';
        c.stateTime = 0.0;
      }
      return;
    }

    if (c.state === 'AUTO_CLOSING_EMPTY') {
      const camDone = this._stepCornerCam(c, dt);
      this._deriveCornerKinematics(c);
      if (camDone && !c.handMotion && c.handZ > Z_TOP + 0.1) {
        c.handMotion = MotionSegment.create(c.handZ, Z_TOP, 320.0, 1400.0, 0.25);
      }
      let handDone = true;
      if (c.handMotion) {
        [c.handZ, handDone] = c.handMotion.step(dt);
        if (handDone) c.handMotion = null;
      }
      if (camDone && handDone && Math.abs(c.handZ - Z_TOP) < 0.1) {
        this.decks[c.tableDeckId].location = 'table_on_cap';
        c.state = 'CLOSED_IDLE';
        c.stateTime = 0.0;
      }
    }
  }

  _startBridgeJob(kind, targetCorner, intent, label) {
    const b = this.bridge;
    b.jobKind = kind;
    b.jobTarget = targetCorner;
    b.jobIntent = intent;
    b.jobLabel = label;
    b.activeMicro = null;
    const ops = [];

    if (kind === 'FETCH_SPOKE') {
      const c = this.corners[targetCorner];
      if (c.state === 'CLOSED_IDLE') {
        c.sledMotion = MotionSegment.create(c.sledR, R_WAIT, 700.0, 3800.0, 0.18);
        c.state = 'EVACUATING_EMPTY_INWARD';
        c.stateTime = 0.0;
      }
      const deg = SPOKE_DEG[targetCorner];
      if (Math.abs(b.zPal - Z_BRIDGE_APPROACH) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_APPROACH });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: 0.0 });
      if (Math.abs(b.deg - deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: deg });
      ops.push(
        { op: 'MOVE_S', to: R_DOCK },
        { op: 'WAIT_SPOKE_DOCK', cornerId: targetCorner },
        { op: 'MOVE_Z', to: Z_PAL_TRANSIT },
        { op: 'ATTACH', target: targetCorner },
        { op: 'MOVE_Z', to: Z_BRIDGE_LIFT },
        { op: 'WAIT_SLED_CLEAR', cornerId: targetCorner },
        { op: 'MOVE_S', to: 0.0 }
      );
    } else if (kind === 'FETCH_PARK') {
      const deg = SPOKE_DEG.PARK;
      if (Math.abs(b.zPal - Z_BRIDGE_APPROACH) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_APPROACH });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: 0.0 });
      if (Math.abs(b.deg - deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: deg });
      ops.push(
        { op: 'MOVE_S', to: R_DOCK },
        { op: 'MOVE_Z', to: Z_PAL_TRANSIT },
        { op: 'ATTACH', target: 'PARK' },
        { op: 'MOVE_Z', to: Z_BRIDGE_LIFT },
        { op: 'MOVE_S', to: 0.0 }
      );
    } else if (kind === 'DELIVER_SPOKE') {
      const c = this.corners[targetCorner];
      c.outboundIntent = intent;
      if (Math.abs(c.sledR - R_WAIT) > 0.2) {
        c.sledMotion = MotionSegment.create(c.sledR, R_WAIT, 700.0, 3800.0, 0.16);
        c.state = 'MEETING_BRIDGE_PREWAIT';
      } else {
        c.state = 'MEETING_BRIDGE_WAIT_GATE';
      }
      c.stateTime = 0.0;
      const deg = SPOKE_DEG[targetCorner];
      if (Math.abs(b.zPal - Z_BRIDGE_LIFT) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_LIFT });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: 0.0 });
      if (Math.abs(b.deg - deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: deg });
      ops.push(
        { op: 'MOVE_S', to: R_DOCK },
        { op: 'WAIT_SLED_AT_DOCK', cornerId: targetCorner },
        { op: 'MOVE_Z', to: Z_PAL_TRANSIT },
        { op: 'DETACH', target: targetCorner, intent },
        { op: 'MOVE_Z', to: Z_BRIDGE_APPROACH },
        { op: 'WAIT_SLED_CLEAR', cornerId: targetCorner },
        { op: 'MOVE_S', to: 0.0 }
      );
    } else if (kind === 'PARK_PALLET') {
      const deg = SPOKE_DEG.PARK;
      if (Math.abs(b.zPal - Z_BRIDGE_LIFT) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_LIFT });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: 0.0 });
      if (Math.abs(b.deg - deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: deg });
      ops.push(
        { op: 'MOVE_S', to: R_DOCK },
        { op: 'MOVE_Z', to: Z_PAL_TRANSIT },
        { op: 'DETACH', target: 'PARK' },
        { op: 'MOVE_Z', to: Z_BRIDGE_APPROACH },
        { op: 'MOVE_S', to: 0.0 }
      );
    } else if (kind === 'HOVER_VAULT_READY') {
      if (Math.abs(b.zPal - Z_BRIDGE_LIFT) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_LIFT });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: X_IN_COMB });
      if (Math.abs(b.deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: 0.0 });
      if (Math.abs(b.s - X_IN_COMB) > 0.1) ops.push({ op: 'MOVE_S', to: X_IN_COMB });
    } else if (kind === 'VAULT_U_LOOP') {
      if (Math.abs(b.zPal - Z_BRIDGE_LIFT) > 0.05) ops.push({ op: 'MOVE_Z', to: Z_BRIDGE_LIFT });
      if (Math.abs(b.s) > S_ROT_LIMIT) ops.push({ op: 'MOVE_S', to: X_IN_COMB });
      if (Math.abs(b.deg) > 0.05) ops.push({ op: 'MOVE_THETA', to: 0.0 });
      ops.push(
        { op: 'MOVE_S', to: X_IN_COMB },
        { op: 'WAIT_VAULT_INPUT_READY' },
        { op: 'SET_AIRLOCK', to: AIRLOCK_OPEN_MM },
        { op: 'MOVE_Z', to: Z_PAL_COMB_KISS },
        { op: 'VAULT_DROP_HANDOFF' },
        { op: 'MOVE_Z', to: Z_VAULT_PASS },
        { op: 'MOVE_S', to: X_OUT_COMB },
        { op: 'MOVE_Z', to: Z_PAL_COMB_KISS },
        { op: 'VAULT_PICK_HANDOFF' },
        { op: 'MOVE_Z', to: Z_BRIDGE_LIFT },
        { op: 'SET_AIRLOCK', to: 0.0 },
        { op: 'MOVE_S', to: 0.0 }
      );
    }
    b.microQueue = ops;
  }

  _initBridgeMicro(m) {
    const b = this.bridge;
    const loaded = b.palletId !== null && this.pallets[b.palletId].deckId !== null;
    if (m.op === 'MOVE_S') {
      m.motion = MotionSegment.create(b.s, m.to, loaded ? 520.0 : 660.0, loaded ? 2158.0 : 4200.0, 0.08);
    } else if (m.op === 'MOVE_THETA') {
      m.motion = MotionSegment.create(b.deg, m.to, loaded ? 155.0 : 200.0, loaded ? 460.0 : 680.0, 0.08);
    } else if (m.op === 'MOVE_Z') {
      m.motion = MotionSegment.create(b.zPal, m.to, loaded ? 480.0 : 560.0, loaded ? 2940.0 : 4200.0, 0.06);
    } else if (m.op === 'SET_AIRLOCK') {
      m.motion = MotionSegment.create(this.airlock.openMm, m.to, 250.0, 1800.0, 0.25);
    }
  }

  _stepBridge(dt) {
    const b = this.bridge;
    if (!b.jobKind) return;

    for (let guard = 0; guard < 8; guard++) {
      if (!b.activeMicro) {
        if (b.microQueue.length === 0) {
          b.jobKind = null;
          b.jobTarget = null;
          b.jobIntent = null;
          b.jobLabel = 'Ready';
          return;
        }
        b.activeMicro = b.microQueue.shift();
        this._initBridgeMicro(b.activeMicro);
      }

      const m = b.activeMicro;
      if (m.op === 'MOVE_S') {
        const [val, done] = m.motion.step(dt);
        b.s = val;
        if (done) b.activeMicro = null;
        return;
      }
      if (m.op === 'MOVE_THETA') {
        const [val, done] = m.motion.step(dt);
        b.deg = val;
        if (done) b.activeMicro = null;
        return;
      }
      if (m.op === 'MOVE_Z') {
        const [val, done] = m.motion.step(dt);
        b.zPal = val;
        if (done) b.activeMicro = null;
        return;
      }
      if (m.op === 'SET_AIRLOCK') {
        const [val, done] = m.motion.step(dt);
        this.airlock.openMm = val;
        if (done) b.activeMicro = null;
        return;
      }
      if (m.op === 'WAIT_SPOKE_DOCK') {
        const c = this.corners[m.cornerId];
        if (c.state === 'BRIDGE_HANDOFF_IN' && Math.abs(c.sledR - R_DOCK) < 0.05) {
          b.activeMicro = null;
          continue;
        }
        return;
      }
      if (m.op === 'WAIT_SLED_AT_DOCK') {
        const c = this.corners[m.cornerId];
        if (c.state === 'BRIDGE_HANDOFF_OUT' && Math.abs(c.sledR - R_DOCK) < 0.05) {
          b.activeMicro = null;
          continue;
        }
        return;
      }
      if (m.op === 'WAIT_SLED_CLEAR') {
        if (this.corners[m.cornerId].sledR >= 294.0) {
          b.activeMicro = null;
          continue;
        }
        return;
      }
      if (m.op === 'WAIT_VAULT_INPUT_READY') {
        const v = this.vault;
        if (
          v.state === 'IDLE' &&
          v.inputDeckId === null &&
          v.pickBailOpen >= 0.94 &&
          Math.abs(v.inputCombZ - Z_COMB_HANDOFF) < 0.1 &&
          Math.abs(v.outputCombZ - Z_COMB_HANDOFF) < 0.1
        ) {
          b.activeMicro = null;
          continue;
        }
        return;
      }
      if (m.op === 'ATTACH') {
        this._execAttach(m.target);
        b.activeMicro = null;
        continue;
      }
      if (m.op === 'DETACH') {
        this._execDetach(m.target);
        b.activeMicro = null;
        continue;
      }
      if (m.op === 'VAULT_DROP_HANDOFF') {
        this._uloopDropped = false;
        const pid = b.palletId;
        if (pid && this.pallets[pid].deckId) {
          const p = this.pallets[pid];
          const did = p.deckId;
          p.deckId = null;
          const d = this.decks[did];
          d.location = 'input_comb';
          d.palletId = null;
          this.vault.inputDeckId = did;
          this._uloopDropped = true;
        }
        b.activeMicro = null;
        continue;
      }
      if (m.op === 'VAULT_PICK_HANDOFF') {
        const pid = b.palletId;
        if (pid && this.pallets[pid].deckId === null && this.vault.outputDeckId) {
          const did = this.vault.outputDeckId;
          this.vault.outputDeckId = null;
          const p = this.pallets[pid];
          p.deckId = did;
          const d = this.decks[did];
          d.location = 'pallet';
          d.palletId = pid;
          if (this._uloopDropped) this.onePassSwapCount += 1;
        }
        this._uloopDropped = false;
        b.activeMicro = null;
        continue;
      }
    }
  }

  _execAttach(source) {
    const b = this.bridge;
    let pid;
    if (source === 'PARK') {
      pid = this.park.palletId;
      this.park.palletId = null;
    } else {
      const c = this.corners[source];
      pid = c.palletId;
      c.palletId = null;
    }
    const p = this.pallets[pid];
    p.location = 'bridge';
    p.spokeId = null;
    p.r = b.s;
    p.deg = b.deg;
    p.z = b.zPal;
    b.palletId = pid;
  }

  _execDetach(dest) {
    const b = this.bridge;
    const pid = b.palletId;
    const p = this.pallets[pid];
    b.palletId = null;
    if (dest === 'PARK') {
      this.park.palletId = pid;
      p.location = 'park';
      p.spokeId = null;
      p.r = R_DOCK;
      p.deg = SPOKE_DEG.PARK;
      p.z = Z_PAL_TRANSIT;
    } else {
      const c = this.corners[dest];
      c.palletId = pid;
      p.location = 'spoke';
      p.spokeId = dest;
      p.r = c.sledR;
      p.deg = SPOKE_DEG[dest];
      p.z = Z_PAL_TRANSIT;
    }
  }

  _stepVault(dt, profile) {
    const v = this.vault;
    const T = profile.vaultShuffleS;
    const scale = profile.subwayScale;
    const vComb = 480.0 * scale;
    const aComb = 2400.0 * scale;
    const minTStageIn = Math.max((1.875 * 116.0) / vComb, Math.sqrt((5.7735 * 116.0) / aComb));
    const minTStageOut = Math.max((1.875 * 133.8) / vComb, Math.sqrt((5.7735 * 133.8) / aComb));
    const minTPlow = Math.max(0.14, (1.875 * 20.9) / vComb);

    const tStageIn = Math.max(T * 0.055, minTStageIn);
    const tPlowEng = Math.max(T * 0.055, minTPlow);
    const tStageOut = Math.max(T * 0.055, minTStageOut);
    const tRem = Math.max(1.2, T - (tStageIn + tPlowEng + tStageOut));
    const tPeel = tRem * 0.778;
    const tUnload = tRem * 0.222;

    v.murataPulse = 0.0;
    v.activeUnloadCards = [];

    if (v.state === 'IDLE') {
      v.pickBailOpen = 1.0;
      v.plowEngage = 0.0;
      const airlockSealed =
        this.airlock.openMm <= 0.05 && this.bridge.zPal >= Z_BRIDGE_APPROACH - 0.1 && this.bridge.jobKind !== 'VAULT_U_LOOP';
      if (airlockSealed && v.inputDeckId !== null) {
        const deck = this.decks[v.inputDeckId];
        v.shufflingDeckId = v.inputDeckId;
        v.totalCards = deck.cardCount;
        v.cardsPeeled = 0;
        v.cardsUnloaded = 0;
        v.peelDeckFrac = 1.0;
        v.unloadLandedFrac = 0.0;

        // Hardware-TRNG Fisher-Yates permutation of 54 slots
        const perm = Array.from({ length: 54 }, (_, i) => i);
        for (let i = perm.length - 1; i > 0; i--) {
          const j = Math.floor(this.rng() * (i + 1));
          const tmp = perm[i];
          perm[i] = perm[j];
          perm[j] = tmp;
        }
        v.permutation = perm.slice(0, v.totalCards);
        v.drumSlotsOccupied = new Array(54).fill(false);

        const angles = [v.drumAngleRad];
        for (const slotS of v.permutation) {
          const delta = wrapPi(slotAlignAngle(slotS) - angles[angles.length - 1]);
          angles.push(angles[angles.length - 1] + delta);
        }
        v.drumAngles = angles;
        v.drumAngleEnd = angles[angles.length - 1];

        const trigs = v.permutation
          .map((slotS) => {
            const aS = ((slotS + 0.5) / 54.0) * Math.PI * 2;
            return { trig: mod2Pi(Math.PI - (aS - v.drumAngleEnd)), slot: slotS };
          })
          .sort((a, b) => a.trig - b.trig);
        v.unloadTriggers = trigs;
        v.state = 'STAGING_INPUT';
        v.stateTime = 0.0;
      }
      return;
    }

    v.stateTime += dt;

    if (v.state === 'STAGING_INPUT') {
      const u = Math.min(1.0, v.stateTime / tStageIn);
      const q = quintic(u);
      v.inputCombZ = lerp(Z_COMB_HANDOFF, Z_FRR_NIP - DECK_H, q);
      if (v.outputDeckId === null) v.outputCombZ = lerp(Z_COMB_HANDOFF, DRUM_CZ, q);
      v.pickBailOpen = 1.0 - q;
      if (u >= 1.0) {
        this.decks[v.shufflingDeckId].location = 'shuffling';
        v.state = 'PEELING';
        v.stateTime = 0.0;
      }
      return;
    }

    if (v.state === 'PEELING') {
      const pLoad = Math.min(1.0, v.stateTime / tPeel);
      const fIdx = pLoad * v.totalCards;
      const k = Math.min(v.totalCards, Math.floor(fIdx));
      const f = fIdx - k;

      while (v.cardsPeeled < k) {
        v.drumSlotsOccupied[v.permutation[v.cardsPeeled]] = true;
        v.cardsPeeled += 1;
      }
      v.peelCardFrac = f;
      v.peelDeckFrac = Math.max(0.0, (v.totalCards - k) / v.totalCards);
      v.inputCombZ = lerp(Z_FRR_NIP - DECK_H, Z_FRR_NIP, pLoad);
      v.rollerSpin += dt * (28.0 / Math.max(0.25, tPeel / 9.0));

      if (k < v.totalCards) {
        v.drumAngleRad = lerp(v.drumAngles[k], v.drumAngles[k + 1], smootherstep(0.0, 0.66, f));
        // Emerald 300 kHz Murata ultrasonic beam flash right as card crosses C-chute throat!
        const sArc = f * PEEL_L_TOT;
        const sMurata = PEEL_L1 + PEEL_L2 * 0.48;
        v.murataPulse = 0.14 + 0.78 * Math.exp(-Math.pow((sArc - sMurata) / 22.0, 2));
      } else {
        v.drumAngleRad = v.drumAngleEnd;
      }

      if (pLoad >= 1.0) {
        v.inputDeckId = null;
        v.drumAngleRad = v.drumAngleEnd;
        v.state = 'ENGAGING_PLOW';
        v.stateTime = 0.0;
      }
      return;
    }

    if (v.state === 'ENGAGING_PLOW') {
      const u = Math.min(1.0, v.stateTime / tPlowEng);
      const q = quintic(u);
      v.drumAngleRad = v.drumAngleEnd;
      v.inputCombZ = lerp(Z_FRR_NIP, Z_COMB_HANDOFF, q);
      v.pickBailOpen = q;
      v.plowEngage = q;
      if (u >= 1.0) {
        v.state = 'UNLOADING';
        v.stateTime = 0.0;
      }
      return;
    }

    if (v.state === 'UNLOADING') {
      const u = Math.min(1.0, v.stateTime / tUnload);
      const sweep = Math.PI * 2 * c2Trapezoid(u, 0.06);
      v.unloadSweep = sweep;
      v.drumAngleRad = v.drumAngleEnd - sweep;

      const glideW = 2.2 * ((Math.PI * 2) / 54.0);
      let nLanded = 0.0;
      let unloaded = 0;
      const inFlight = [];
      for (const { trig, slot } of v.unloadTriggers) {
        if (sweep >= trig) {
          v.drumSlotsOccupied[slot] = false;
          unloaded += 1;
          const gFrac = clamp((sweep - trig) / glideW, 0, 1);
          if (gFrac < 1.0 && inFlight.length < 4) {
            inFlight.push(gFrac);
          }
          nLanded += smootherstep(trig + 0.85 * glideW, trig + glideW, sweep);
        }
      }
      v.cardsUnloaded = unloaded;
      v.activeUnloadCards = inFlight;
      v.unloadLandedFrac = nLanded / v.totalCards;
      v.outputCombZ = DRUM_CZ - DECK_H * v.unloadLandedFrac;

      if (u >= 1.0) {
        v.drumSlotsOccupied.fill(false);
        v.cardsUnloaded = v.totalCards;
        v.unloadLandedFrac = 1.0;
        v.outputCombZ = DRUM_CZ - DECK_H;
        v.state = 'STAGING_OUTPUT';
        v.stateTime = 0.0;
      }
      return;
    }

    if (v.state === 'STAGING_OUTPUT') {
      const u = Math.min(1.0, v.stateTime / tStageOut);
      const q = quintic(u);
      v.plowEngage = 1.0 - q;
      v.outputCombZ = lerp(DRUM_CZ - DECK_H, Z_COMB_HANDOFF, q);
      if (u >= 1.0) {
        const finishedId = v.shufflingDeckId;
        v.outputDeckId = finishedId;
        v.shufflingDeckId = null;
        this.decks[finishedId].location = 'output_comb';
        this.decks[finishedId].shuffled = true;
        this.handsShuffled += 1;
        v.state = 'IDLE';
        v.stateTime = 0.0;
      }
    }
  }

  _isSpokeFreeForDelivery(cid) {
    const c = this.corners[cid];
    return c.state === 'CLOSED_IDLE' && c.palletId === null && c.tableDeckId === null && this.spokeLock[cid] === null;
  }

  _isSpokeHoldingIdleEmptyPallet(cid) {
    const c = this.corners[cid];
    return c.state === 'CLOSED_IDLE' && c.palletId !== null && this.pallets[c.palletId].deckId === null && this.spokeLock[cid] === null;
  }

  _findFreeDockForTempStage(exclude = null) {
    if (exclude !== 'PARK' && this.park.palletId === null) return 'PARK';
    for (const cid of CORNERS) {
      if (cid === exclude) continue;
      const c = this.corners[cid];
      if (c.state === 'CLOSED_IDLE' && c.palletId === null && c.tableDeckId === null && this.spokeLock[cid] === null) return cid;
    }
    for (const cid of CORNERS) {
      if (cid === exclude) continue;
      const c = this.corners[cid];
      if (c.state === 'AWAITING_PALLET' && c.palletId === null && this.spokeLock[cid] === null) return cid;
    }
    return null;
  }

  _getFreeDocksForEviction(exclude) {
    const freeList = [];
    if (this.park.palletId === null) freeList.push('PARK');
    for (const cid of CORNERS) {
      if (cid === exclude) continue;
      const c = this.corners[cid];
      if (c.palletId === null && this.spokeLock[cid] === null && (c.state === 'CLOSED_IDLE' || c.state === 'AWAITING_PALLET')) {
        freeList.push(cid);
      }
    }
    if (freeList.length < 2) return [null, null];
    let tempDock = freeList.find((d) => d === 'PARK' || this.corners[d].tableDeckId === null) || freeList[0];
    const relocCandidates = freeList.filter((d) => d !== tempDock);
    let relocDock = relocCandidates.find((d) => d !== 'PARK' && this.corners[d].state === 'AWAITING_PALLET') || relocCandidates[0];
    return [tempDock, relocDock];
  }

  _canEventuallyReceive(cid) {
    const c = this.corners[cid];
    if (this.getTabletopDeckAt(cid)) return false;
    if (INBOUND_PLAYER_STATES.has(c.state) || OUTBOUND_PLAYER_STATES.has(c.state)) return false;
    if (c.palletId && this.pallets[c.palletId].deckId !== null) return false;
    return true;
  }

  _resolveDeliveryDestination(deck) {
    if (this.receiveQueue.length > 0) return this.receiveQueue[0];
    if (this.deliveryPolicy === 'AUTO_RETURN_OWNER') {
      if (this._canEventuallyReceive(deck.ownerCorner)) return deck.ownerCorner;
      for (const cid of CORNERS) {
        if (this._canEventuallyReceive(cid)) return cid;
      }
    }
    return null;
  }

  _findIdleEmptyPalletSpoke(exclude = null) {
    for (const cid of CORNERS) {
      if (cid !== exclude && this._isSpokeHoldingIdleEmptyPallet(cid) && this.corners[cid].tableDeckId === null) return cid;
    }
    for (const cid of CORNERS) {
      if (cid !== exclude && this._isSpokeHoldingIdleEmptyPallet(cid)) return cid;
    }
    return null;
  }

  _findStagedShuffledDock() {
    if (this.park.palletId) {
      const p = this.pallets[this.park.palletId];
      if (p.deckId && this.decks[p.deckId].shuffled) return 'PARK';
    }
    for (const cid of CORNERS) {
      const c = this.corners[cid];
      if (c.state === 'STAGED_CLOSED_AT_WAIT' && c.palletId && this.spokeLock[cid] === null) {
        const p = this.pallets[c.palletId];
        if (p.deckId && this.decks[p.deckId].shuffled) return cid;
      }
    }
    return null;
  }

  _hasPendingOrIncomingSend() {
    if (this.sendQueue.length > 0) return true;
    for (const cid of CORNERS) {
      const s = this.corners[cid].state;
      if (s === 'OPENING_FOR_DROP' || s === 'DROPPING_DECK' || s === 'LOWERING_AND_SEALING' || s === 'TRANSIT_INWARD_WAIT') {
        return true;
      }
    }
    return false;
  }

  _scheduleMaster() {
    // Guard 3: Prune any stale receiveQueue entries
    for (const cid of [...this.receiveQueue]) {
      const c = this.corners[cid];
      if (
        this.getTabletopDeckAt(cid) ||
        INBOUND_PLAYER_STATES.has(c.state) ||
        OUTBOUND_PLAYER_STATES.has(c.state) ||
        (this.evictionPlan && this.evictionPlan.targetCorner === cid)
      ) {
        this._removeFrom(this.receiveQueue, cid);
      }
    }

    // Instant self-promotion if a requested receive door ALREADY holds a staged shuffled deck!
    for (const cid of [...this.receiveQueue]) {
      const c = this.corners[cid];
      if (c.state === 'STAGED_CLOSED_AT_WAIT' && c.palletId && this.spokeLock[cid] === null) {
        const p = this.pallets[c.palletId];
        if (p.deckId && this.decks[p.deckId].shuffled) {
          this._removeFrom(this.receiveQueue, cid);
          this.spokeLock[cid] = 'DELIVER_OUT';
          c.outboundIntent = 'OFFER_DECK';
          c.sledMotion = MotionSegment.create(c.sledR, R_STATION, 550.0, 2158.0, 0.20);
          c.state = 'TRANSIT_OUTWARD';
          c.stateTime = 0.0;
        }
      }
    }

    if (this.bridge.jobKind !== null) return;

    const b = this.bridge;
    const v = this.vault;
    const carriedPallet = b.palletId ? this.pallets[b.palletId] : null;
    const carriedDeck = carriedPallet && carriedPallet.deckId ? this.decks[carriedPallet.deckId] : null;

    // PRIORITY 0: Advance active Case-5c 2-free-dock eviction plan
    if (this.evictionPlan) {
      this._advanceEvictionPlan();
      return;
    }

    // PRIORITY 1: Bridge holds a SHUFFLED deck -> Deliver or Stage
    if (carriedDeck && carriedDeck.shuffled) {
      const dest = this._resolveDeliveryDestination(carriedDeck);
      if (dest) {
        if (this._isSpokeFreeForDelivery(dest)) {
          this._removeFrom(this.receiveQueue, dest);
          this.spokeLock[dest] = 'DELIVER_OUT';
          this._startBridgeJob('DELIVER_SPOKE', dest, 'OFFER_DECK', `Delivering ${DECK_META[carriedDeck.id].short} → ${dest}`);
          return;
        }
        if (this._isSpokeHoldingIdleEmptyPallet(dest)) {
          this._beginTwoFreeDockEviction(dest);
          return;
        }
        return;
      }
      if (this.palletCallQueue.length > 0 || this.sendQueue.length > 0) {
        const dock = this._findFreeDockForTempStage(null);
        if (dock === 'PARK') {
          this._startBridgeJob('PARK_PALLET', null, null, `Staging ${DECK_META[carriedDeck.id].short} in 90° Park`);
          return;
        }
        if (dock) {
          this.spokeLock[dock] = 'TEMP_STAGE';
          this._startBridgeJob('DELIVER_SPOKE', dock, 'STAGE_TEMP', `Staging ${DECK_META[carriedDeck.id].short} in ${dock}`);
          return;
        }
      }
      return;
    }

    // PRIORITY 2: Bridge holds an UNSHUFFLED deck -> Vault U-Loop (or Hover Ready)
    if (carriedDeck && !carriedDeck.shuffled) {
      if (v.state === 'IDLE' && v.inputDeckId === null) {
        this._startBridgeJob('VAULT_U_LOOP', null, null, `Vault drop ${DECK_META[carriedDeck.id].short}`);
        return;
      }
      if (Math.abs(b.deg) > 0.1 || Math.abs(b.s - X_IN_COMB) > 0.5 || Math.abs(b.zPal - Z_BRIDGE_LIFT) > 0.5) {
        this._startBridgeJob('HOVER_VAULT_READY', null, null, `Pre-staging ${DECK_META[carriedDeck.id].short} over Airlock`);
        return;
      }
      return;
    }

    // PRIORITY 3: Bridge holds an EMPTY pallet -> Supply / Pickup / Park
    if (carriedPallet && !carriedDeck) {
      for (const caller of [...this.palletCallQueue]) {
        const cCall = this.corners[caller];
        if (cCall.state === 'AWAITING_PALLET' && cCall.palletId === null && this.spokeLock[caller] === null) {
          this._removeFrom(this.palletCallQueue, caller);
          this.spokeLock[caller] = 'DELIVER_OUT';
          this._startBridgeJob('DELIVER_SPOKE', caller, 'SUPPLY_EMPTY_FOR_DROP', `Supplying pallet → ${caller}`);
          return;
        }
      }
      if (v.state === 'IDLE' && v.inputDeckId === null && v.outputDeckId) {
        const outDeck = this.decks[v.outputDeckId];
        if (this._resolveDeliveryDestination(outDeck)) {
          this._startBridgeJob('VAULT_U_LOOP', null, null, `Vault pickup ${DECK_META[outDeck.id].short}`);
          return;
        }
      }
      if (this.park.palletId === null) {
        this._startBridgeJob('PARK_PALLET', null, null, 'Parking empty pallet in 90° Pocket');
        return;
      }
      const freeDock = this._findFreeDockForTempStage('PARK');
      if (freeDock) {
        this.spokeLock[freeDock] = 'DELIVER_OUT';
        const intent = this.corners[freeDock].state === 'AWAITING_PALLET' ? 'SUPPLY_EMPTY_FOR_DROP' : 'RETURN_IDLE_EMPTY';
        this._removeFrom(this.palletCallQueue, freeDock);
        this._startBridgeJob('DELIVER_SPOKE', freeDock, intent, `Stowing empty pallet → ${freeDock}`);
        return;
      }
      return;
    }

    // PRIORITY 4: Bridge is EMPTY
    const stagedDock = this._findStagedShuffledDock();
    if (stagedDock) {
      const pid = stagedDock === 'PARK' ? this.park.palletId : this.corners[stagedDock].palletId;
      const stDeck = this.decks[this.pallets[pid].deckId];
      const dest = this._resolveDeliveryDestination(stDeck);
      if (dest) {
        if (stagedDock === 'PARK') {
          this._startBridgeJob('FETCH_PARK', null, null, `Fetching ${DECK_META[stDeck.id].short} from 90° Park`);
          return;
        }
        if (dest === stagedDock) {
          this._removeFrom(this.receiveQueue, dest);
          const c = this.corners[stagedDock];
          this.spokeLock[stagedDock] = 'DELIVER_OUT';
          c.outboundIntent = 'OFFER_DECK';
          c.sledMotion = MotionSegment.create(c.sledR, R_STATION, 550.0, 2158.0, 0.20);
          c.state = 'TRANSIT_OUTWARD';
          c.stateTime = 0.0;
          return;
        }
        this.spokeLock[stagedDock] = 'FETCH_IN';
        this._startBridgeJob('FETCH_SPOKE', stagedDock, null, `Fetching staged ${DECK_META[stDeck.id].short}`);
        return;
      }
    }

    // 4b: Proactive pre-clear while incoming send is lowering
    if (
      this.sendQueue.length === 0 &&
      this.receiveQueue.length > 0 &&
      this.park.palletId === null &&
      this._hasPendingOrIncomingSend() &&
      (v.outputDeckId || v.shufflingDeckId)
    ) {
      const nextDest = this.receiveQueue[0];
      if (this._isSpokeHoldingIdleEmptyPallet(nextDest)) {
        this.spokeLock[nextDest] = 'EVACUATE_EMPTY';
        this._startBridgeJob('FETCH_SPOKE', nextDest, null, `Pre-clearing ${nextDest} for 1-pass swap`);
        return;
      }
    }

    // 4c: Fast vault pickup when no incoming send is pending (preserves true 1-pass Pitch swap!)
    if (v.state === 'IDLE' && v.inputDeckId === null && v.outputDeckId && !this._hasPendingOrIncomingSend()) {
      const outDeck = this.decks[v.outputDeckId];
      const dest = this._resolveDeliveryDestination(outDeck);
      if (dest) {
        if (this._isSpokeHoldingIdleEmptyPallet(dest)) {
          this.spokeLock[dest] = 'EVACUATE_EMPTY';
          this._startBridgeJob('FETCH_SPOKE', dest, null, `Direct reuse ${dest} pallet`);
          return;
        }
        if (this.park.palletId && this.pallets[this.park.palletId].deckId === null) {
          this._startBridgeJob('FETCH_PARK', null, null, `Fetching 90° Park pallet for ${dest}`);
          return;
        }
        const donor = this._findIdleEmptyPalletSpoke(dest);
        if (donor) {
          this.spokeLock[donor] = 'EVACUATE_EMPTY';
          this._startBridgeJob('FETCH_SPOKE', donor, null, `Fetching empty pallet from ${donor}`);
          return;
        }
      }
    }

    // 4d: Fetch waiting inbound deck from sendQueue
    if (this.sendQueue.length > 0) {
      const src = this.sendQueue[0];
      const c = this.corners[src];
      if (c.state === 'WAITING_AT_GATE' && c.palletId && this.spokeLock[src] === null) {
        const canPreStage = v.state !== 'IDLE' && this.palletCallQueue.length === 0;
        if ((v.state === 'IDLE' && v.inputDeckId === null) || canPreStage) {
          this.sendQueue.shift();
          this.spokeLock[src] = 'FETCH_IN';
          this._startBridgeJob('FETCH_SPOKE', src, null, `Fetching send from ${src}`);
          return;
        }
      }
    }

    // 4e: Supply empty pallet to closed-cap caller
    if (this.palletCallQueue.length > 0) {
      if (this.park.palletId && this.pallets[this.park.palletId].deckId === null) {
        this._startBridgeJob('FETCH_PARK', null, null, 'Fetching 90° Park pallet');
        return;
      }
      const donor = this._findIdleEmptyPalletSpoke(this.palletCallQueue[0]);
      if (donor) {
        this.spokeLock[donor] = 'EVACUATE_EMPTY';
        this._startBridgeJob('FETCH_SPOKE', donor, null, `Fetching ${donor} pallet`);
        return;
      }
    }

    // 4f: Background prep during vault unload
    if (
      (v.state === 'ENGAGING_PLOW' || v.state === 'UNLOADING' || v.state === 'STAGING_OUTPUT') &&
      !this._hasPendingOrIncomingSend() &&
      v.shufflingDeckId
    ) {
      const dest = this._resolveDeliveryDestination(this.decks[v.shufflingDeckId]);
      if (dest) {
        if (this._isSpokeHoldingIdleEmptyPallet(dest)) {
          this.spokeLock[dest] = 'EVACUATE_EMPTY';
          this._startBridgeJob('FETCH_SPOKE', dest, null, `Pre-fetching ${dest} pallet`);
          return;
        }
        if (this.park.palletId && this.pallets[this.park.palletId].deckId === null) {
          this._startBridgeJob('FETCH_PARK', null, null, 'Pre-fetching 90° Park pallet');
        }
      }
    }
  }

  _beginTwoFreeDockEviction(dest) {
    const [tempDock, relocDock] = this._getFreeDocksForEviction(dest);
    if (!tempDock || !relocDock) return;
    this._removeFrom(this.receiveQueue, dest);
    this.spokeLock[dest] = 'EVACUATE_EMPTY';
    if (tempDock !== 'PARK') this.spokeLock[tempDock] = 'TEMP_STAGE';
    if (relocDock !== 'PARK') this.spokeLock[relocDock] = 'DELIVER_OUT';
    this.evictionPlan = { targetCorner: dest, tempDock, relocDock, phase: 'PARK_LOADED' };
    this._advanceEvictionPlan();
  }

  _advanceEvictionPlan() {
    const plan = this.evictionPlan;
    if (plan.phase === 'PARK_LOADED') {
      plan.phase = 'EVAC_TARGET_EMPTY';
      if (plan.tempDock === 'PARK') this._startBridgeJob('PARK_PALLET', null, null, `Clearing ${plan.targetCorner}: staging in 90° Park`);
      else this._startBridgeJob('DELIVER_SPOKE', plan.tempDock, 'STAGE_TEMP', `Clearing ${plan.targetCorner}: staging in ${plan.tempDock}`);
      return;
    }
    if (plan.phase === 'EVAC_TARGET_EMPTY') {
      plan.phase = 'RELOCATE_EMPTY';
      this._startBridgeJob('FETCH_SPOKE', plan.targetCorner, null, `Evacuating empty pallet from ${plan.targetCorner}`);
      return;
    }
    if (plan.phase === 'RELOCATE_EMPTY') {
      plan.phase = 'RETRIEVE_LOADED';
      if (plan.relocDock === 'PARK') this._startBridgeJob('PARK_PALLET', null, null, 'Parking empty pallet in 90° Pocket');
      else {
        const intent = this.corners[plan.relocDock].state === 'AWAITING_PALLET' ? 'SUPPLY_EMPTY_FOR_DROP' : 'RETURN_IDLE_EMPTY';
        this._removeFrom(this.palletCallQueue, plan.relocDock);
        this._startBridgeJob('DELIVER_SPOKE', plan.relocDock, intent, `Relocating empty pallet → ${plan.relocDock}`);
      }
      return;
    }
    if (plan.phase === 'RETRIEVE_LOADED') {
      if (plan.tempDock !== 'PARK' && this.corners[plan.tempDock].state !== 'STAGED_CLOSED_AT_WAIT') return;
      plan.phase = 'DELIVER_LOADED';
      if (plan.tempDock === 'PARK') this._startBridgeJob('FETCH_PARK', null, null, 'Retrieving shuffled deck from 90° Park');
      else this._startBridgeJob('FETCH_SPOKE', plan.tempDock, null, `Retrieving shuffled deck from ${plan.tempDock}`);
      return;
    }
    if (plan.phase === 'DELIVER_LOADED') {
      const dest = plan.targetCorner;
      if (this.corners[dest].state !== 'CLOSED_IDLE') return;
      if (plan.tempDock !== 'PARK' && this.spokeLock[plan.tempDock] === 'TEMP_STAGE' && this.corners[plan.tempDock].state === 'CLOSED_IDLE') {
        this.spokeLock[plan.tempDock] = null;
      }
      this.evictionPlan = null;
      this._removeFrom(this.receiveQueue, dest);
      this.spokeLock[dest] = 'DELIVER_OUT';
      this._startBridgeJob('DELIVER_SPOKE', dest, 'OFFER_DECK', `Delivering shuffled deck → ${dest}`);
    }
  }

  _syncAttachedPoses() {
    for (const pid of Object.keys(this.pallets)) {
      const p = this.pallets[pid];
      if (p.location === 'bridge') {
        p.r = this.bridge.s;
        p.deg = this.bridge.deg;
        p.z = this.bridge.zPal;
      } else if (p.location === 'park') {
        p.r = R_DOCK;
        p.deg = SPOKE_DEG.PARK;
        p.z = Z_PAL_TRANSIT;
      } else if (p.location === 'spoke') {
        const c = this.corners[p.spokeId];
        p.r = c.sledR;
        p.deg = SPOKE_DEG[p.spokeId];
        p.z = c.sledR > R_STATION - 0.5 ? Math.max(Z_PAL_TRANSIT, c.liftZBot) : Z_PAL_TRANSIT;
      }
    }

    for (const cid of CORNERS) {
      const d = this.decks[cid];
      if (!d.present) continue;
      if (d.location === 'pallet' || d.location === 'table_proud') {
        const p = this.pallets[d.palletId];
        d.r = p.r;
        d.deg = p.deg;
        d.z = p.z + PALLET_H;
      } else if (d.location === 'table_on_cap') {
        d.r = R_STATION;
        d.deg = SPOKE_DEG[d.cornerId];
        d.z = Z_TOP;
      } else if (d.location === 'hand_hover') {
        d.r = R_STATION;
        d.deg = SPOKE_DEG[d.cornerId];
        d.z = this.corners[d.cornerId].handZ;
      }
    }
  }

  applyToGeometry(geo) {
    // 1. Corners, Spoke Sleds & Passive Swing-Gates
    for (const cid of CORNERS) {
      const c = this.corners[cid];
      geo.corners[cid].setState(c.capR, c.capZTop, c.liftZBot, c.collarZBot, c.glow);
      geo.setSpokeSled(cid, c.sledR);
      geo.setSwingGate(cid, c.swingGateOpen);
    }

    // 2. Central Rotary Bridge & Bi-Parting Airlock
    geo.setBridgeState(this.bridge.deg, this.bridge.s, this.bridge.zPal);
    geo.setAirlockOpen(this.airlock.openMm);

    // 3. All 4 Conserved Fork-Pallets (ALWAYS visible!)
    for (const pid of Object.keys(this.pallets)) {
      const p = this.pallets[pid];
      const mesh = geo.pallets[p.meshKey];
      mesh.visible = true;
      placePolar(mesh, p.r, p.deg, p.z);
    }

    // 4. All Tabletop / Subway Decks
    for (const cid of CORNERS) {
      const d = this.decks[cid];
      const mesh = geo.decks[cid];
      const showSubway = d.present && (d.location === 'pallet' || d.location === 'table_proud' || d.location === 'table_on_cap' || d.location === 'hand_hover');
      mesh.visible = showSubway;
      if (showSubway) {
        placePolar(mesh, d.r, d.deg, d.z);
      }
    }

    // 5. Deep Vault 188.4 mm 54-Slot Drum Core, Combs, Ricoh FRR, Murata 300 kHz & 9:00 Plow
    const v = this.vault;
    geo.setCombHeights(v.inputCombZ, v.outputCombZ);
    geo.setPickBailOpen(v.pickBailOpen);
    geo.setPlowEngage(v.plowEngage);
    geo.drumPivot.rotation.y = v.drumAngleRad;
    geo.ricohPickMesh.rotation.y = v.rollerSpin;
    geo.ricohBrakeMesh.rotation.y = -v.rollerSpin * 0.65;
    geo.murataBeamMat.opacity = v.murataPulse;

    // Input Comb stack
    const inDeckId = v.state === 'PEELING' ? v.shufflingDeckId : v.inputDeckId;
    if (inDeckId && (v.state !== 'PEELING' || v.peelDeckFrac > 0.015)) {
      geo.setVaultCombDeckColor('input', inDeckId);
      geo.vaultInputDeck.visible = true;
      geo.vaultInputDeck.scale.z = v.state === 'PEELING' ? Math.max(0.02, v.peelDeckFrac) : 1.0;
    } else {
      geo.vaultInputDeck.visible = false;
    }

    // Output Comb stack
    const outDeckId = v.state === 'UNLOADING' || v.state === 'STAGING_OUTPUT' ? v.shufflingDeckId : v.outputDeckId;
    if (outDeckId && (v.state !== 'UNLOADING' || v.unloadLandedFrac > 0.015)) {
      geo.setVaultCombDeckColor('output', outDeckId);
      geo.vaultOutputDeck.visible = true;
      geo.vaultOutputDeck.scale.z = v.state === 'UNLOADING' ? Math.max(0.02, v.unloadLandedFrac) : 1.0;
    } else {
      geo.vaultOutputDeck.visible = false;
    }

    // Active drum slot cards + flying peel & 9:00 flat unload cards
    const activeDrumDeck = v.shufflingDeckId || 'SE';
    geo.setDrumCardColor(activeDrumDeck);
    for (let s = 0; s < 54; s++) {
      geo.drumSlotCards[s].visible = v.drumSlotsOccupied[s];
    }

    if (v.state === 'PEELING' && v.cardsPeeled < v.totalCards) {
      const sp = evalPeelSpline(v.peelCardFrac * PEEL_L_TOT);
      geo.flyingPeelCard.visible = true;
      geo.flyingPeelCard.position.set(sp.x, 0, sp.z);
      geo.flyingPeelCard.rotation.set(0, sp.rotY, 0);
    } else {
      geo.flyingPeelCard.visible = false;
    }

    for (let i = 0; i < 4; i++) {
      const fc = geo.flyingUnloadCards[i];
      if (v.state === 'UNLOADING' && i < v.activeUnloadCards.length) {
        const gFrac = v.activeUnloadCards[i];
        fc.visible = true;
        fc.position.set(lerp(-20.0, X_OUT_COMB, gFrac), 0, DRUM_CZ);
        fc.rotation.set(0, 0, 0);
      } else {
        fc.visible = false;
      }
    }
  }

  getSnapshot() {
    const cornersSnap = {};
    let anyCornerActive = false;

    for (const cid of CORNERS) {
      const c = this.corners[cid];
      const topDeck = this.getTabletopDeckAt(cid);
      const isQueued = this.receiveQueue.includes(cid);
      const isDeliveringHere =
        (this.evictionPlan && this.evictionPlan.targetCorner === cid) ||
        (this.bridge.jobKind === 'DELIVER_SPOKE' && this.bridge.jobTarget === cid && this.bridge.jobIntent === 'OFFER_DECK') ||
        c.outboundIntent === 'OFFER_DECK';

      let uiState = 'EMPTY_READY';
      let deckId = null;
      let statusText = `Receive Deck at ${cid}`;

      if (topDeck && (c.state === 'OFFERED_PROUD' || c.state === 'CLOSED_IDLE')) {
        uiState = 'OFFERED_DECK';
        deckId = topDeck.id;
        statusText = `Send ${DECK_META[topDeck.id].short} from ${cid}`;
      } else if (isQueued) {
        uiState = 'QUEUED_RECEIVE';
        statusText = `${cid} Queued for Delivery (click to cancel)`;
      } else if (c.state !== 'CLOSED_IDLE' || isDeliveringHere || this.spokeLock[cid] !== null) {
        uiState = 'BUSY';
        anyCornerActive = true;
        if (c.state === 'LOWERING_AND_SEALING' || c.state === 'OPENING_FOR_DROP' || c.state === 'DROPPING_DECK') {
          statusText = `${cid} Accepting & Sealing...`;
        } else if (c.state === 'TRANSIT_INWARD_WAIT' || c.state === 'WAITING_AT_GATE' || c.state === 'DOCKING_INWARD') {
          statusText = `${cid} Subway Inward...`;
        } else if (c.state === 'OPENING_TO_OFFER') {
          statusText = `${cid} Offering Deck...`;
        } else if (isDeliveringHere) {
          statusText = `${cid} Delivering Deck...`;
        } else {
          statusText = `${cid} Subway Active...`;
        }
      }

      cornersSnap[cid] = { uiState, deckId, statusText, glow: c.glow, rawState: c.state };
    }

    const v = this.vault;
    const drumState =
      v.state === 'PEELING' || v.state === 'STAGING_INPUT'
        ? 'LOADING'
        : v.state === 'ENGAGING_PLOW'
        ? 'PLOWING'
        : v.state === 'UNLOADING' || v.state === 'STAGING_OUTPUT'
        ? 'UNLOADING'
        : 'IDLE';
    const progress =
      v.state === 'PEELING'
        ? v.cardsPeeled / v.totalCards
        : v.state === 'UNLOADING'
        ? v.cardsUnloaded / v.totalCards
        : v.state === 'STAGING_OUTPUT'
        ? 1.0
        : 0.0;

    const parkDeckId = this.park.palletId ? this.pallets[this.park.palletId].deckId : null;
    const activeMotion = anyCornerActive || this.bridge.jobKind !== null || v.state !== 'IDLE';

    // Real verified acoustic estimate in Derek's 217 m³ vaulted room @ 1 m
    let acousticDba = 0.0;
    if (anyCornerActive && Object.values(this.corners).some((c) => c.state === 'OPENING_TO_OFFER' || c.state === 'LOWERING_AND_SEALING')) {
      acousticDba = 27.8;
    } else if (this.bridge.jobKind !== null || anyCornerActive) {
      acousticDba = this.speedProfile === 'GAME_4X' ? 24.1 : 20.1;
    } else if (v.state !== 'IDLE') {
      acousticDba = this.speedProfile === 'GAME_4X' ? 20.8 : 14.3;
    }

    let narration = 'LIVE TABLE · Click any deck to send · Click any empty bronze door to receive';
    if (this.bridge.jobKind) narration = `SUBWAY · ${this.bridge.jobLabel}`;
    else if (v.state === 'PEELING') narration = `DEEP VAULT · 54-Slot Drum (${v.cardsPeeled}/${v.totalCards}) · 14.3 dBA sealed`;
    else if (v.state === 'UNLOADING') narration = `DEEP VAULT · 9:00 Curved Plow 0° Unload (${v.cardsUnloaded}/${v.totalCards})`;
    else if (this.receiveQueue.length > 0 && !v.outputDeckId && v.state === 'IDLE') {
      narration = `WAITING · ${this.receiveQueue[0]} called — click any deck to send into the vault`;
    }

    return {
      scenario: this.scenario,
      corners: cornersSnap,
      vault: {
        drumState,
        drumDeckId: v.shufflingDeckId,
        cardsLoaded: v.state === 'UNLOADING' ? v.cardsUnloaded : v.cardsPeeled,
        totalCards: v.totalCards,
        progress,
        inputDeckId: v.inputDeckId,
        outputDeckId: v.outputDeckId,
      },
      parkPocket: {
        hasPallet: this.park.palletId !== null,
        deckId: parkDeckId,
      },
      bridgeLabel: this.bridge.jobLabel,
      queues: { send: [...this.sendQueue], receive: [...this.receiveQueue] },
      activeMotion,
      acousticDba,
      narration,
    };
  }
}
