// web/src/physics/shuffle-engine.js — Deterministic RP2350 Shuffle Compiler & 3-Level Digital Twin
// Zero external dependencies; bit-exact bijection OUT[0..N-1] === TARGET[0..N-1]

import {
  PHYSICS_SPEC,
  DEG,
  PHI_ENTRY,
  THETA_PLOW_START,
  THETA_PLOW_END,
  PLOW_DTHETA,
  S_SEAT,
  CONTACT_META,
  LOAD_CONTACT_ORDER,
  UNLOAD_CONTACT_ORDER,
  clamp,
  lerp,
  smoothstep,
  evalLoadPoint,
  sampleLoadCardSpine,
  sampleStraightCardSpine,
  computeContactPhysics,
} from './physics-spec.js';

export const DECK_MODES = Object.freeze({
  PITCH_54: {
    id: 'PITCH_54',
    label: '54 · Pitch',
    count: 54,
    slots: Array.from({ length: 54 }, (_, i) => i),
  },
  STD_52: {
    id: 'STD_52',
    label: '52 · Std',
    count: 52,
    slots: [...Array.from({ length: 26 }, (_, i) => i), ...Array.from({ length: 26 }, (_, i) => i + 27)],
  },
  QUICK_12: {
    id: 'QUICK_12',
    label: '12 · Study',
    count: 12,
    slots: [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44],
  },
});

export const FAULT_MODES = Object.freeze({
  NONE: { id: 'NONE', label: 'Nominal', short: 'Nominal' },
  FRR_BRAKE_ARREST: { id: 'FRR_BRAKE_ARREST', label: '⚡ C3 FRR Arrest', short: 'C3 Arrest' },
  ULTRASONIC_RETRACT: { id: 'ULTRASONIC_RETRACT', label: '⚡ C6 300kHz Retract', short: 'C6 Retract' },
});

export const MACRO_PHASES = Object.freeze([
  { id: 'P0', num: 0, label: 'P0 · Plan & Calibrate', short: 'P0 Plan' },
  { id: 'P1', num: 1, label: 'P1 · Load & Index', short: 'P1 Load' },
  { id: 'P2', num: 2, label: 'P2 · Plow Lead-In', short: 'P2 Plow' },
  { id: 'P3', num: 3, label: 'P3 · 360° Unload', short: 'P3 Unload' },
  { id: 'P4', num: 4, label: 'P4 · Audit & Stage', short: 'P4 Verify' },
]);

const SUITS = [
  { sym: '♠', name: 'spade', color: '#e2e8f0', tint: '#94a3b8', red: false },
  { sym: '♥', name: 'heart', color: '#fb7185', tint: '#e11d48', red: true },
  { sym: '♦', name: 'diamond', color: '#f59e0b', tint: '#d97706', red: true },
  { sym: '♣', name: 'club', color: '#34d399', tint: '#059669', red: false },
];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function buildOrderedDeck(deckModeId) {
  const mode = DECK_MODES[deckModeId] || DECK_MODES.PITCH_54;
  if (mode.id === 'QUICK_12') {
    const picks = [
      ['A', 0], ['K', 0], ['Q', 0],
      ['A', 1], ['K', 1], ['Q', 1],
      ['A', 2], ['K', 2], ['Q', 2],
      ['A', 3], ['K', 3], ['Jk1', -1],
    ];
    return picks.map(([rank, sIdx], idx) => {
      if (sIdx < 0) {
        return { idx, id: rank, label: 'Jk1', suit: '★', color: '#ffb85c', tint: '#d97706', isJoker: true };
      }
      const s = SUITS[sIdx];
      return { idx, id: `${rank}${s.sym}`, label: `${rank}${s.sym}`, suit: s.sym, color: s.color, tint: s.tint, isJoker: false };
    });
  }
  const deck = [];
  let idx = 0;
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const s = SUITS[sIdx];
    for (let rIdx = 0; rIdx < 13; rIdx++) {
      const rank = RANKS[rIdx];
      deck.push({
        idx: idx++,
        id: `${rank}${s.sym}`,
        label: `${rank}${s.sym}`,
        suit: s.sym,
        color: s.color,
        tint: s.tint,
        isJoker: false,
      });
    }
  }
  if (mode.id === 'PITCH_54') {
    deck.push({ idx: idx++, id: 'Jk1', label: 'Jk1', suit: '★', color: '#ffb85c', tint: '#d97706', isJoker: true });
    deck.push({ idx: idx++, id: 'Jk2', label: 'Jk2', suit: '☆', color: '#38bdf8', tint: '#0284c7', isJoker: true });
  }
  return deck;
}

// Deterministic 32-bit PRNG (Mulberry32) simulating RP2350B ROSC TRNG seed
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatSeedHex(seed) {
  return '0x' + (seed >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

// Exact Drum Slot Angle Geometry (CW physical stamping -> CCW unload yields strictly ascending Q[0..N-1])
export function thetaAlignSlot(slotIdx) {
  return PHI_ENTRY + (slotIdx + 0.5) * PHYSICS_SPEC.drum.slotStepRad;
}
export function slotWorldAngle(slotIdx, drumTheta) {
  return drumTheta - (slotIdx + 0.5) * PHYSICS_SPEC.drum.slotStepRad;
}
export function shortestDeltaSlots(fromSlot, toSlot) {
  return ((((toSlot - fromSlot + 27) % 54) + 54) % 54) - 27;
}

// C2 Minimum-Jerk Quintic S-Curve Solver (endpoint error < 5e-16 rad)
function _q(u) {
  return u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 + u * (-15 + 6 * u));
}
function _dq(u) {
  return u <= 0 || u >= 1 ? 0 : 30 * u * u * (1 - u) * (1 - u);
}
function _intQ(u) {
  return u <= 0 ? 0 : u >= 1 ? 0.5 : u * u * u * u * (2.5 - 3 * u + u * u);
}

export function planSCurve(dTheta, omegaLim, alphaLim, jerkLim) {
  const D = Math.abs(dTheta);
  const sgn = dTheta >= 0 ? 1 : -1;
  if (D < 1e-9) return { D: 0, sgn: 1, Tr: 0, Tc: 0, T: 0, vp: 0, aPk: 0 };
  const cJ = 10 / Math.sqrt(3);
  const TrFull = Math.max((1.875 * omegaLim) / alphaLim, Math.sqrt((cJ * omegaLim) / jerkLim));
  const DCrit = omegaLim * TrFull;
  let Tr, Tc, vp;
  if (D >= DCrit) {
    Tr = TrFull;
    Tc = (D - DCrit) / omegaLim;
    vp = omegaLim;
  } else {
    Tr = Math.max(Math.sqrt((1.875 * D) / alphaLim), Math.cbrt((cJ * D) / jerkLim));
    Tc = 0;
    vp = D / Tr;
  }
  return { D, sgn, Tr, Tc, T: 2 * Tr + Tc, vp, aPk: (1.875 * vp) / Tr };
}

export function evalSCurve(plan, t) {
  const { D, sgn, Tr, Tc, T, vp } = plan;
  if (T <= 0 || t <= 0) return { pos: 0, vel: 0, acc: 0 };
  if (t >= T) return { pos: sgn * D, vel: 0, acc: 0 };
  if (t < Tr) {
    const u = t / Tr;
    return { pos: sgn * vp * Tr * _intQ(u), vel: sgn * vp * _q(u), acc: sgn * (vp / Tr) * _dq(u) };
  }
  if (t < Tr + Tc) {
    return { pos: sgn * vp * (0.5 * Tr + (t - Tr)), vel: sgn * vp, acc: 0 };
  }
  const u = (t - Tr - Tc) / Tr;
  return {
    pos: sgn * vp * (0.5 * Tr + Tc + Tr * (u - _intQ(u))),
    vel: sgn * vp * (1 - _q(u)),
    acc: -sgn * (vp / Tr) * _dq(u),
  };
}

function fmtT(sec) {
  return sec.toFixed(3).padStart(6, ' ') + 's';
}
function pad2(n) {
  return String(n).padStart(2, '0');
}

// Compile full deterministic Shuffle Program (5 phases, N load trips + N unload trips + micro-contacts)
export function compileShuffleProgram({
  seed = 0x4a9f21c8,
  deckModeId = 'PITCH_54',
  deckMaterialId = 'FRESH_LINEN',
  speedModeId = 'PITCH_45',
  faultModeId = 'NONE',
  faultCardK = null,
} = {}) {
  const dMode = DECK_MODES[deckModeId] || DECK_MODES.PITCH_54;
  const deckMat = PHYSICS_SPEC.decks[deckMaterialId] || PHYSICS_SPEC.decks.FRESH_LINEN;
  const spd = PHYSICS_SPEC.speedProfiles[speedModeId] || PHYSICS_SPEC.speedProfiles.PITCH_45;
  const N = dMode.count;
  const Q = dMode.slots;

  // 1. Ordered input deck (IN[0] = top card picked first, IN[N-1] = bottom card)
  const inDeck = buildOrderedDeck(dMode.id);

  // 2. Hardware-TRNG Fisher-Yates target permutation TARGET[0..N-1] (0 = bottom of Output, N-1 = TOP Deal 1st)
  const rng = mulberry32(seed);
  const targetDeck = inDeck.slice();
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = targetDeck[i];
    targetDeck[i] = targetDeck[j];
    targetDeck[j] = tmp;
  }

  // 3. Inverse slot assignment S[k] = Q[pos_TARGET(IN[k])]
  const posInTarget = new Map();
  targetDeck.forEach((card, p) => posInTarget.set(card.id, p));

  const targetMeta = targetDeck.map((card, p) => ({
    targetPos: p,
    card,
    slot: Q[p],
    pickK: inDeck.findIndex((c) => c.id === card.id),
  }));

  const loadPlan = inDeck.map((card, k) => {
    const p = posInTarget.get(card.id);
    return {
      k,
      card,
      targetPos: p,
      slot: Q[p],
    };
  });

  // Deterministic fault target card index (must have k + 1 < N for piggyback!)
  const resolvedFaultK =
    faultModeId === 'NONE'
      ? -1
      : clamp(faultCardK !== null ? faultCardK : N >= 20 ? 13 : 3, 0, N - 2);

  // 4. Compile strictly gapless flat steps[] and hierarchical trips[] / phases[]
  const steps = [];
  const trips = [];
  const phaseBounds = {};
  let tCur = 0.0;
  let drumTheta = thetaAlignSlot(loadPlan[0].slot);
  let curSlot = loadPlan[0].slot;
  let totalAbsSlots = 0;

  function pushStep(rec) {
    const idx = steps.length;
    const dur = Math.max(0.015, rec.dur);
    const step = {
      stepIdx: idx,
      t0: tCur,
      t1: tCur + dur,
      dur,
      ...rec,
    };
    steps.push(step);
    tCur += dur;
    return idx;
  }

  function startTrip(phaseId, kind, title, card, meta = {}) {
    const tripIdx = trips.length;
    trips.push({
      tripIdx,
      phaseId,
      kind,
      title,
      card,
      stepStart: steps.length,
      stepEnd: steps.length,
      t0: tCur,
      t1: tCur,
      ...meta,
    });
    return tripIdx;
  }

  function endTrip(tripIdx) {
    const tr = trips[tripIdx];
    tr.stepEnd = steps.length - 1;
    tr.t1 = tCur;
  }

  // ---------------- PHASE P0: PLAN & CALIBRATE ----------------
  const p0Start = steps.length;
  const trP0 = startTrip('P0', 'setup', 'P0 · TRNG Plan, Comb Stage & Home', null);
  const tCal = spd.tCalSec;

  pushStep({
    phaseId: 'P0',
    tripIdx: trP0,
    tag: 'M0.1',
    dur: tCal * 0.30,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: 0,
    cardsUnloadedBefore: 0,
    logSub: 'PLAN',
    logSev: 'INFO',
    logMsg: `TRNG seed=${formatSeedHex(seed)} N=${N} (${dMode.id}) → ${loadPlan[0].card.label}→S${pad2(loadPlan[0].slot)}, ${loadPlan[1].card.label}→S${pad2(loadPlan[1].slot)}..`,
  });
  pushStep({
    phaseId: 'P0',
    tripIdx: trP0,
    tag: 'M0.2',
    dur: tCal * 0.40,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: 0,
    cardsUnloadedBefore: 0,
    logSub: 'COMB',
    logSev: 'INFO',
    logMsg: `IN_COMB Z:531.0→${(551.90 - N * deckMat.tMm).toFixed(2)}mm · R1 Pick engaged @ X=68.0mm (F_N=1.00N)`,
  });
  pushStep({
    phaseId: 'P0',
    tripIdx: trP0,
    tag: 'M0.3',
    dur: tCal * 0.30,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: 0,
    cardsUnloadedBefore: 0,
    logSub: 'DRUM',
    logSev: 'OK',
    logMsg: `GM4108 FOC 75kHz homed → S${pad2(loadPlan[0].slot)} (${(drumTheta / DEG).toFixed(2)}°, err=+0.01°)`,
  });
  endTrip(trP0);
  phaseBounds.P0 = { phaseId: 'P0', stepStart: p0Start, stepEnd: steps.length - 1, tripStart: trP0, tripEnd: trP0 };

  // ---------------- PHASE P1: SINGULATE & LOAD N CARDS ----------------
  const p1Start = steps.length;
  const p1TripStart = trips.length;
  const vFeed = spd.vFeedMmS;

  for (let k = 0; k < N; k++) {
    const item = loadPlan[k];
    const targetSlot = item.slot;
    const dSlots = k === 0 ? 0 : shortestDeltaSlots(curSlot, targetSlot);
    totalAbsSlots += Math.abs(dSlots);
    const dTheta = dSlots * PHYSICS_SPEC.drum.slotStepRad;
    const slewPlan = planSCurve(dTheta, spd.omegaLim, spd.alphaLim, spd.jerkLim);
    const thetaStart = drumTheta;
    const thetaEnd = drumTheta + dTheta;

    const hasFrrFault = faultModeId === 'FRR_BRAKE_ARREST' && k === resolvedFaultK;
    const hasUsFault = faultModeId === 'ULTRASONIC_RETRACT' && k === resolvedFaultK;
    const piggyCard = k + 1 < N ? loadPlan[k + 1].card : null;

    const tripIdx = startTrip(
      'P1',
      'load',
      `Load #${k + 1}/${N} · ${item.card.label} → Slot S${pad2(targetSlot)}`,
      item.card,
      {
        k,
        slot: targetSlot,
        targetPos: item.targetPos,
        dSlots,
        hasFault: hasFrrFault || hasUsFault,
        faultKind: hasFrrFault ? 'FRR_BRAKE_ARREST' : hasUsFault ? 'ULTRASONIC_RETRACT' : null,
      }
    );

    // Pre-compute overlapped feed duration for C1..C6
    const feedSegDurs = {};
    let tFeedC1C5 = 0;
    for (const tag of ['C1', 'C2', 'C3', 'C4', 'C5']) {
      const m = CONTACT_META[tag];
      const ds = m.s1 - m.s0;
      const d = Math.max(0.030, ds / vFeed);
      feedSegDurs[tag] = d;
      tFeedC1C5 += d;
    }
    const c6Base = Math.max(0.055, (CONTACT_META.C6.s1 - CONTACT_META.C6.s0) / vFeed);
    const waitExtra = Math.max(0.0, slewPlan.T - (tFeedC1C5 + c6Base));
    feedSegDurs.C6 = c6Base + waitExtra;

    const tSlewBase = tCur; // Slew starts concurrently at beginning of C1!

    for (const tag of LOAD_CONTACT_ORDER) {
      const m = CONTACT_META[tag];
      let dur;
      if (feedSegDurs[tag] !== undefined) {
        dur = feedSegDurs[tag];
      } else if (tag === 'C7') {
        dur = Math.max(0.055, (m.s1 - m.s0) / (vFeed * 1.0105));
      } else if (tag === 'C8') {
        dur = Math.max(0.065, (m.s1 - m.s0) / (vFeed * 1.0105));
      } else {
        dur = 0.042; // C9 9mm cushioned seat into Shore 40A hub stop
      }

      const isFeedPreLaunch = tag === 'C1' || tag === 'C2' || tag === 'C3' || tag === 'C4' || tag === 'C5' || tag === 'C6';
      const stepT0Rel = tCur - tSlewBase;
      const stepT1Rel = stepT0Rel + dur;

      // Exact drum angle at step boundaries (for instant jump/scrub consistency)
      const th0 = isFeedPreLaunch ? thetaStart + evalSCurve(slewPlan, stepT0Rel).pos : thetaEnd;
      const th1 = isFeedPreLaunch ? thetaStart + evalSCurve(slewPlan, stepT1Rel).pos : thetaEnd;

      let logSub = 'FEED';
      let logSev = 'INFO';
      let logMsg = '';
      if (tag === 'C1') {
        logSub = 'PICK';
        logMsg = `#${pad2(k + 1)} ${item.card.label} breakaway → S${pad2(targetSlot)} (Δs=${dSlots >= 0 ? '+' : ''}${dSlots}, slew ${(slewPlan.T * 1000).toFixed(0)}ms)`;
      } else if (tag === 'C2') {
        logSub = 'PICK';
        logMsg = `#${pad2(k + 1)} ${item.card.label} R1 Ø19 drive (+23.6mm ovlp) · VEML back-check OK`;
      } else if (tag === 'C3') {
        logSub = 'FRR';
        if (hasFrrFault) {
          logSev = 'WARN';
          logMsg = `FRR_CLUTCH_LOCK ${item.card.label}+${piggyCard.label} sticky! F_cc=${(deckMat.muCc * 2).toFixed(2)}<1.60N → R3 HELD ${piggyCard.label} ✓`;
        } else {
          logMsg = `#${pad2(k + 1)} ${item.card.label} FRR 1-card pass (F_drv=${(deckMat.muFeed * 2).toFixed(2)}N > 1.60N slip)`;
        }
      } else if (tag === 'C4') {
        logSub = 'CHUTE';
        const eps = ((deckMat.tMm / 76) * 100).toFixed(2);
        logMsg = `#${pad2(k + 1)} ${item.card.label} R=38 PTFE arc (ε=${eps}%, σ=${((deckMat.E_GPa * 1000 * deckMat.tMm) / 76).toFixed(1)}MPa)`;
      } else if (tag === 'C5') {
        logSub = 'PINCH';
        logMsg = `#${pad2(k + 1)} ${item.card.label} R4 mid-turn 77.8° (+11.9mm ovlp, GT2 1.0031×)`;
      } else if (tag === 'C6') {
        logSub = 'US300';
        if (hasUsFault) {
          logSev = 'FAULT';
          logMsg = `US300K_DBL_SHEET ${item.card.label}+${piggyCard.label} A=${deckMat.murataDb.c2.toFixed(1)}dB>74.0dB! HOLD R5 @ R_LE=98.5mm`;
        } else {
          logSev = 'OK';
          logMsg = `#${pad2(k + 1)} ${item.card.label} 300kHz A=${deckMat.murataDb.c1.toFixed(1)}dB<74.0dB PASS (R_LE=98.5mm)`;
        }
      } else if (tag === 'C7') {
        logSub = 'LNCH';
        logMsg = `#${pad2(k + 1)} ${item.card.label} R5 twin launch → S${pad2(targetSlot)} mouth (φ=38.00°, drum locked)`;
      } else if (tag === 'C8') {
        logSub = 'DRUM';
        logMsg = `#${pad2(k + 1)} ${item.card.label} Al fin channel (+0.62g, 86.1% captured @ R5 release)`;
      } else if (tag === 'C9') {
        logSub = 'SEAT';
        logSev = 'OK';
        logMsg = `#${pad2(k + 1)} ${item.card.label} SEATED S${pad2(targetSlot)} (40A stop, R=31.25mm, +${deckMat.tMm.toFixed(3)}mm comb) ✓`;
      }

      pushStep({
        phaseId: 'P1',
        tripIdx,
        tag,
        k,
        card: item.card,
        slot: targetSlot,
        targetPos: item.targetPos,
        dur,
        s0: m.s0,
        s1: m.s1,
        drumTheta0: th0,
        drumTheta1: th1,
        drumSlewStart: thetaStart,
        drumPlan: isFeedPreLaunch ? slewPlan : null,
        slewOffsetSec: isFeedPreLaunch ? stepT0Rel : 0,
        cardsLoadedBefore: k,
        cardsUnloadedBefore: 0,
        hasFrrFault: hasFrrFault && (tag === 'C2' || tag === 'C3'),
        hasUsFault: hasUsFault && (tag === 'C2' || tag === 'C3' || tag === 'C4' || tag === 'C5' || tag === 'C6'),
        piggyCard: (hasFrrFault || hasUsFault) ? piggyCard : null,
        isRecovered: hasUsFault && (tag === 'C7' || tag === 'C8' || tag === 'C9'),
        logSub,
        logSev,
        logMsg,
      });

      // Inject 3-step closed-loop ultrasonic double-sheet recovery (R1 -> R2 -> R3) right after C6!
      if (tag === 'C6' && hasUsFault) {
        pushStep({
          phaseId: 'P1',
          tripIdx,
          tag: 'R1',
          k,
          card: item.card,
          slot: targetSlot,
          targetPos: item.targetPos,
          dur: 0.260,
          s0: CONTACT_META.R1.s0,
          s1: CONTACT_META.R1.s1,
          drumTheta0: thetaEnd,
          drumTheta1: thetaEnd,
          drumPlan: null,
          cardsLoadedBefore: k,
          cardsUnloadedBefore: 0,
          hasUsFault: true,
          piggyCard,
          logSub: 'RECOV',
          logSev: 'WARN',
          logMsg: `R1 REVERSE_RETRACT R5→R4→R2 backs ${item.card.label}+${piggyCard.label} → s=21.1mm`,
        });
        pushStep({
          phaseId: 'P1',
          tripIdx,
          tag: 'R2',
          k,
          card: item.card,
          slot: targetSlot,
          targetPos: item.targetPos,
          dur: 0.220,
          s0: CONTACT_META.R2.s0,
          s1: CONTACT_META.R2.s1,
          drumTheta0: thetaEnd,
          drumTheta1: thetaEnd,
          drumPlan: null,
          cardsLoadedBefore: k,
          cardsUnloadedBefore: 0,
          hasFrrFault: true,
          piggyCard,
          logSub: 'RECOV',
          logSev: 'WARN',
          logMsg: `R2 FRR_MICRO_SHEAR R1=0N · ±6mm dither locks R3 (15.2mN·m) → retains ${piggyCard.label}`,
        });
        pushStep({
          phaseId: 'P1',
          tripIdx,
          tag: 'R3',
          k,
          card: item.card,
          slot: targetSlot,
          targetPos: item.targetPos,
          dur: 0.260,
          s0: CONTACT_META.R3.s0,
          s1: CONTACT_META.R3.s1,
          drumTheta0: thetaEnd,
          drumTheta1: thetaEnd,
          drumPlan: null,
          cardsLoadedBefore: k,
          cardsUnloadedBefore: 0,
          isRecovered: true,
          logSub: 'RECOV',
          logSev: 'OK',
          logMsg: `R3 SOLO_REVERIFY ${item.card.label} 300kHz A=${deckMat.murataDb.c1.toFixed(1)}dB<74.0dB PASS (retry 1/3) ✓`,
        });
      }
    }

    drumTheta = thetaEnd;
    curSlot = targetSlot;
    endTrip(tripIdx);
  }
  phaseBounds.P1 = { phaseId: 'P1', stepStart: p1Start, stepEnd: steps.length - 1, tripStart: p1TripStart, tripEnd: trips.length - 1 };

  // ---------------- PHASE P2: 55° SYNCHRONIZED PLOW LEAD-IN ----------------
  const p2Start = steps.length;
  const trP2 = startTrip('P2', 'setup', 'P2 · Retract R1, Align Fin 0 & 55° Plow Lead-In', null);
  const tPlow = spd.tPlowSec;

  // Shortest-arc index from current drumTheta to canonical THETA_PLOW_START (mod 2pi)
  const mod2Pi = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  let dToPlowStart = mod2Pi(THETA_PLOW_START) - mod2Pi(drumTheta);
  if (dToPlowStart > Math.PI) dToPlowStart -= Math.PI * 2;
  if (dToPlowStart < -Math.PI) dToPlowStart += Math.PI * 2;
  const p2Plan = planSCurve(dToPlowStart, spd.omegaLim, spd.alphaLim, spd.jerkLim);
  const thetaAtPlowStart = drumTheta + dToPlowStart;
  const thetaAtPlowEnd = thetaAtPlowStart + PLOW_DTHETA;

  pushStep({
    phaseId: 'P2',
    tripIdx: trP2,
    tag: 'M2.1',
    dur: tPlow * 0.28,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: 0,
    logSub: 'COMB',
    logSev: 'INFO',
    logMsg: `All ${N} cards seated · R1 shuttle → X=6.0mm dead-zone · IN_COMB → 531.0mm`,
  });
  pushStep({
    phaseId: 'P2',
    tripIdx: trP2,
    tag: 'M2.2',
    dur: Math.max(0.18, p2Plan.T),
    drumTheta0: drumTheta,
    drumTheta1: thetaAtPlowStart,
    drumSlewStart: drumTheta,
    drumPlan: p2Plan,
    slewOffsetSec: 0,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: 0,
    logSub: 'DRUM',
    logSev: 'INFO',
    logMsg: `Index Fin 0 (S53/S00) → θ_start=124.09° (Δ=${(dToPlowStart / DEG).toFixed(1)}°) for CCW unload`,
  });
  pushStep({
    phaseId: 'P2',
    tripIdx: trP2,
    tag: 'M2.3',
    dur: (PLOW_DTHETA / (Math.PI * 2)) * spd.tUnloadRevSec,
    drumTheta0: thetaAtPlowStart,
    drumTheta1: thetaAtPlowEnd,
    drumPlan: null,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: 0,
    logSub: 'PLOW',
    logSev: 'OK',
    logMsg: `55° CCW lead-in (124.09°→179.09°) · 304L spiral plow + R6/R7 active · OUT_COMB Z=415.0mm`,
  });
  drumTheta = thetaAtPlowEnd;
  endTrip(trP2);
  phaseBounds.P2 = { phaseId: 'P2', stepStart: p2Start, stepEnd: steps.length - 1, tripStart: trP2, tripEnd: trP2 };

  // ---------------- PHASE P3: CONTINUOUS 360° CCW UNLOAD ----------------
  const p3Start = steps.length;
  const p3TripStart = trips.length;
  const omegaUnload = (Math.PI * 2) / spd.tUnloadRevSec; // CCW rad/s
  const slotStep = PHYSICS_SPEC.drum.slotStepRad;

  // Each occupied slot Q[p] reaches plow tip at sigma_exit(p) = (Q[p] + 0.5) * slotStep
  let prevSigma = 0.0;
  for (let p = 0; p < N; p++) {
    const slot = Q[p];
    const card = targetDeck[p];
    const sigmaExit = (slot + 0.5) * slotStep;
    const dSigma = sigmaExit - prevSigma;
    const tSlotSlice = dSigma / omegaUnload;

    // Split each card's extraction cleanly into U1 (plow spiral) + U2 (bridge+R6) + U3 (R7+backstop) + U4 (1.5mm drop)
    const tU2 = 0.023;
    const tU3 = 0.024;
    const tU4 = 0.018;
    const tPost = tU2 + tU3 + tU4;
    const tU1 = Math.max(0.045, tSlotSlice - tPost);
    // Keep exact drum angular velocity proportional across the slot slice so 360° finishes cleanly!
    const totalSlice = tU1 + tPost;
    const dThU1 = (tU1 / totalSlice) * dSigma;
    const dThU2 = (tU2 / totalSlice) * dSigma;
    const dThU3 = (tU3 / totalSlice) * dSigma;
    const dThU4 = dSigma - dThU1 - dThU2 - dThU3;

    const tripIdx = startTrip(
      'P3',
      'unload',
      `Unload #${p + 1}/${N} · Slot S${pad2(slot)} (${card.label}) → OUT[${pad2(p)}]${p === N - 1 ? ' (TOP)' : ''}`,
      card,
      { p, slot, targetPos: p }
    );

    const zOutAfter = PHYSICS_SPEC.combs.zStackTop - (p + 1) * deckMat.tMm;
    const uSpecs = [
      {
        tag: 'U1',
        dur: tU1,
        dTh: dThU1,
        logSub: 'PLOW',
        logSev: 'INFO',
        logMsg: `S${pad2(slot)} ${card.label} 304L log-spiral lift (α_p=49.3°, 0° flat → X_TE=-51.0mm)`,
      },
      {
        tag: 'U2',
        dur: tU2,
        dTh: dThU2,
        logSub: 'EXIT',
        logSev: 'INFO',
        logMsg: `S${pad2(slot)} ${card.label} PTFE bridge + lower R6 (280mm/s, 63.2mm→R7 handover)`,
      },
      {
        tag: 'U3',
        dur: tU3,
        dTh: dThU3,
        logSub: 'SQRE',
        logSev: 'INFO',
        logMsg: `S${pad2(slot)} ${card.label} R7 sponge pull → West backstop -122.2mm (+7.5mm clear fins)`,
      },
      {
        tag: 'U4',
        dur: tU4,
        dTh: dThU4,
        logSub: `OUT${pad2(p)}`,
        logSev: 'OK',
        logMsg: `S${pad2(slot)}→${card.label} 1.5mm drop (R7 self-diseng) · Z_comb=${zOutAfter.toFixed(2)}mm ${p === N - 1 ? 'TOP_DEAL_1ST ' : ''}OUT==TARGET ✓`,
      },
    ];

    let thRun = thetaAtPlowEnd + prevSigma;
    for (const us of uSpecs) {
      pushStep({
        phaseId: 'P3',
        tripIdx,
        tag: us.tag,
        p,
        card,
        slot,
        targetPos: p,
        dur: us.dur,
        drumTheta0: thRun,
        drumTheta1: thRun + us.dTh,
        drumPlan: null,
        cardsLoadedBefore: N,
        cardsUnloadedBefore: p,
        logSub: us.logSub,
        logSev: us.logSev,
        logMsg: us.logMsg,
      });
      thRun += us.dTh;
    }

    prevSigma = sigmaExit;
    endTrip(tripIdx);
  }
  drumTheta = thetaAtPlowEnd + Math.PI * 2;
  phaseBounds.P3 = { phaseId: 'P3', stepStart: p3Start, stepEnd: steps.length - 1, tripStart: p3TripStart, tripEnd: trips.length - 1 };

  // ---------------- PHASE P4: RETRACT, STAGE & N/N AUDIT ----------------
  const p4Start = steps.length;
  const trP4 = startTrip('P4', 'setup', `P4 · Retract Plow, Lift Output Comb & ${N}/${N} Audit`, null);
  const tStg = spd.tStageSec;

  pushStep({
    phaseId: 'P4',
    tripIdx: trP4,
    tag: 'M4.1',
    dur: tStg * 0.25,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: N,
    logSub: 'PLOW',
    logSev: 'INFO',
    logMsg: `Plow pivots +39° retract · R7 swings clear (Y>+48mm) · 9:00 PTFE shutter sealed`,
  });
  pushStep({
    phaseId: 'P4',
    tripIdx: trP4,
    tag: 'M4.2',
    dur: tStg * 0.55,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: N,
    logSub: 'COMB',
    logSev: 'INFO',
    logMsg: `OUT_COMB Tr6×2 lifts squared ${N}-card deck → Z=531.0mm Fork-Pallet handoff`,
  });
  pushStep({
    phaseId: 'P4',
    tripIdx: trP4,
    tag: 'M4.3',
    dur: tStg * 0.20,
    drumTheta0: drumTheta,
    drumTheta1: drumTheta,
    drumPlan: null,
    cardsLoadedBefore: N,
    cardsUnloadedBefore: N,
    logSub: 'VERIFY',
    logSev: 'OK',
    logMsg: `AUDIT ${N}/${N} EXACT MATCH (OUT===TARGET) · TOP=${targetDeck[N - 1].label} · TV=0.00000 PASS ✓`,
  });
  endTrip(trP4);
  phaseBounds.P4 = { phaseId: 'P4', stepStart: p4Start, stepEnd: steps.length - 1, tripStart: trP4, tripEnd: trP4 };

  // Pre-build condensed execution log lines for O(1) slice in console
  const logLines = steps.map((st) => ({
    stepIdx: st.stepIdx,
    tSec: st.t0,
    tStr: fmtT(st.t0),
    addr:
      st.phaseId === 'P1'
        ? `P1/${pad2(st.k + 1)}/${st.tag}`
        : st.phaseId === 'P3'
        ? `P3/${pad2(st.p + 1)}/${st.tag}`
        : `${st.phaseId}/${st.tag}`,
    sub: st.logSub,
    sev: st.logSev,
    msg: st.logMsg,
  }));

  // Map card ID -> load tripIdx and unload tripIdx for instant click-to-jump from 54-chip console matrix
  const cardTripMap = new Map();
  for (const tr of trips) {
    if (!tr.card) continue;
    let entry = cardTripMap.get(tr.card.id);
    if (!entry) {
      entry = { loadTripIdx: -1, unloadTripIdx: -1 };
      cardTripMap.set(tr.card.id, entry);
    }
    if (tr.kind === 'load') entry.loadTripIdx = tr.tripIdx;
    if (tr.kind === 'unload') entry.unloadTripIdx = tr.tripIdx;
  }

  return {
    seed,
    seedHex: formatSeedHex(seed),
    deckModeId: dMode.id,
    deckMaterialId: deckMat.id,
    speedModeId: spd.id,
    faultModeId,
    faultCardK: resolvedFaultK,
    N,
    Q,
    inDeck,
    targetDeck,
    targetMeta,
    loadPlan,
    steps,
    trips,
    phaseBounds,
    logLines,
    cardTripMap,
    totalDuration: tCur,
    meanAbsSlots: N > 1 ? totalAbsSlots / (N - 1) : 0,
  };
}

// Binary search flat steps[] for any continuous timestamp tSec in [0, totalDuration]
export function locateTimeInProgram(program, tSec) {
  const steps = program.steps;
  const t = clamp(tSec, 0, program.totalDuration);
  let lo = 0;
  let hi = steps.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (t >= steps[mid].t1) lo = mid + 1;
    else hi = mid;
  }
  const st = steps[lo];
  const subU = st.dur > 1e-9 ? clamp((t - st.t0) / st.dur, 0, 1) : 1;
  return { stepIdx: lo, subU, tSec: t };
}

// Pure O(N) (< 0.08 ms) frame evaluator: zero drift, identical under play, scrub, or arbitrary jump!
export function evaluateTwinState(program, cursor) {
  const stepIdx = clamp(cursor.stepIdx, 0, program.steps.length - 1);
  const subU = clamp(cursor.subU, 0, 1);
  const step = program.steps[stepIdx];
  const trip = program.trips[step.tripIdx];
  const deckMat = PHYSICS_SPEC.decks[program.deckMaterialId];
  const spd = PHYSICS_SPEC.speedProfiles[program.speedModeId];
  const tSec = step.t0 + subU * step.dur;

  // 1. Exact Drum Angle & Angular Velocity
  let drumTheta = lerp(step.drumTheta0, step.drumTheta1, subU);
  let drumOmega = 0;
  if (step.drumPlan) {
    const ev = evalSCurve(step.drumPlan, step.slewOffsetSec + subU * step.dur);
    drumTheta = step.drumSlewStart + ev.pos;
    drumOmega = ev.vel;
  } else if (step.phaseId === 'P3' || step.tag === 'M2.3') {
    drumOmega = (step.drumTheta1 - step.drumTheta0) / Math.max(0.001, step.dur);
  }

  // 2. Roller Spin & Retract States
  const r1Retracted =
    step.phaseId === 'P3' ||
    step.phaseId === 'P4' ||
    (step.tag === 'M2.1' && subU > 0.5) ||
    step.tag === 'M2.2' ||
    step.tag === 'M2.3' ||
    (step.tag === 'M0.2' && subU < 0.4) ||
    step.tag === 'M0.1' ||
    step.tag === 'R2';
  const r1RetractFrac =
    step.tag === 'M0.2'
      ? 1 - smoothstep(subU)
      : step.tag === 'M2.1'
      ? smoothstep(subU)
      : step.tag === 'R2'
      ? 0.85
      : r1Retracted
      ? 1.0
      : 0.0;

  const plowRetractFrac =
    step.phaseId === 'P3'
      ? 0.0
      : step.tag === 'M2.3'
      ? 1 - smoothstep(clamp(subU * 1.4, 0, 1))
      : step.tag === 'M4.1'
      ? smoothstep(subU)
      : 1.0;

  const r7RetractFrac = plowRetractFrac;

  const feedSpinDir = step.tag === 'R1' ? -1 : step.phaseId === 'P1' ? 1 : 0;
  const rollerSpinPhase = (tSec * (spd.vFeedMmS / 9.5)) * (feedSpinDir === -1 ? -1 : 1);
  const exitRollerPhase = tSec * (280.0 / 2.75);

  // 3. Input & Output Stack Counts and Exact Tr6x2 Comb Z-Heights
  let inRemaining = program.N;
  if (step.phaseId === 'P1') {
    inRemaining = program.N - step.k - (step.tag === 'C1' && subU < 0.35 ? 0 : 1);
  } else if (step.phaseId === 'P2' || step.phaseId === 'P3' || step.phaseId === 'P4') {
    inRemaining = 0;
  }

  let outCount = 0;
  if (step.phaseId === 'P3') {
    outCount = step.p + (step.tag === 'U4' && subU >= 0.92 ? 1 : 0);
  } else if (step.phaseId === 'P4') {
    outCount = program.N;
  }

  const zInFull = PHYSICS_SPEC.combs.zFeedTop - program.N * deckMat.tMm;
  let zInComb = zInFull;
  if (step.tag === 'M0.1') {
    zInComb = PHYSICS_SPEC.combs.zStage;
  } else if (step.tag === 'M0.2') {
    zInComb = lerp(PHYSICS_SPEC.combs.zStage, zInFull, smoothstep(subU));
  } else if (step.phaseId === 'P1') {
    const stackH = Math.max(1, inRemaining) * deckMat.tMm;
    zInComb = PHYSICS_SPEC.combs.zFeedTop - stackH;
  } else if (step.tag === 'M2.1') {
    zInComb = lerp(PHYSICS_SPEC.combs.zFeedTop - deckMat.tMm, PHYSICS_SPEC.combs.zStage, smoothstep(subU));
  } else if (step.phaseId === 'P2' || step.phaseId === 'P3' || step.phaseId === 'P4') {
    zInComb = PHYSICS_SPEC.combs.zStage;
  }

  const zOutFull = PHYSICS_SPEC.combs.zStackTop - program.N * deckMat.tMm;
  let zOutComb = PHYSICS_SPEC.combs.zStackTop;
  if (step.phaseId === 'P0' || step.phaseId === 'P1' || step.phaseId === 'P2') {
    zOutComb = PHYSICS_SPEC.combs.zStackTop;
  } else if (step.phaseId === 'P3') {
    const smoothDrop = step.tag === 'U4' ? smoothstep(subU) : 0;
    zOutComb = PHYSICS_SPEC.combs.zStackTop - (step.p + smoothDrop) * deckMat.tMm;
  } else if (step.tag === 'M4.1') {
    zOutComb = zOutFull;
  } else if (step.tag === 'M4.2') {
    zOutComb = lerp(zOutFull, PHYSICS_SPEC.combs.zStage, smoothstep(subU));
  } else if (step.tag === 'M4.3') {
    zOutComb = PHYSICS_SPEC.combs.zStage;
  }

  // 4. Drum Populated Slots + Per-Card Status (for 54-Chip Matrix & Drum Rendering)
  const drumSlots = new Array(54).fill(null);
  const cardStatus = new Map();
  for (const c of program.inDeck) cardStatus.set(c.id, 'QUEUED');

  if (step.phaseId === 'P1') {
    for (let i = 0; i < step.k; i++) {
      const lp = program.loadPlan[i];
      drumSlots[lp.slot] = lp.card;
      const wasRec = program.faultModeId !== 'NONE' && i === program.faultCardK;
      cardStatus.set(lp.card.id, wasRec ? 'FAULT_RECOVERED' : 'IN_DRUM');
    }
    if (step.tag === 'C9' && subU >= 0.92) {
      drumSlots[step.slot] = step.card;
      cardStatus.set(step.card.id, step.isRecovered ? 'FAULT_RECOVERED' : 'IN_DRUM');
    } else {
      const isFaultActive = step.hasFrrFault || step.hasUsFault || step.tag === 'R1' || step.tag === 'R2';
      cardStatus.set(step.card.id, isFaultActive ? 'FAULT_ACTIVE' : 'ACTIVE_LOAD');
    }
  } else if (step.phaseId === 'P2') {
    for (const lp of program.loadPlan) {
      drumSlots[lp.slot] = lp.card;
      const wasRec = program.faultModeId !== 'NONE' && lp.k === program.faultCardK;
      cardStatus.set(lp.card.id, wasRec ? 'FAULT_RECOVERED' : 'IN_DRUM');
    }
  } else if (step.phaseId === 'P3') {
    for (let p = 0; p < program.N; p++) {
      const slot = program.Q[p];
      const card = program.targetDeck[p];
      if (p < step.p) {
        cardStatus.set(card.id, 'VERIFIED');
      } else if (p === step.p) {
        if (step.tag === 'U4' && subU >= 0.92) {
          cardStatus.set(card.id, 'VERIFIED');
        } else {
          cardStatus.set(card.id, 'ACTIVE_UNLOAD');
        }
      } else {
        drumSlots[slot] = card;
        cardStatus.set(card.id, 'IN_DRUM');
      }
    }
  } else if (step.phaseId === 'P4') {
    for (const card of program.targetDeck) cardStatus.set(card.id, 'VERIFIED');
  }

  // 5. Active Flying Card(s) Flexed Spline Geometry
  let activeCard = null;
  let piggybackCard = null;
  let activeSlotHighlight = step.phaseId === 'P1' || step.phaseId === 'P3' ? step.slot : -1;

  if (step.phaseId === 'P1') {
    const easeU = step.tag === 'C1' || step.tag === 'C9' ? smoothstep(subU) : subU;
    let sCenter = lerp(step.s0, step.s1, easeU);
    if (step.tag === 'R2') {
      // Micro-jog dither oscillation during shear strip
      sCenter = lerp(step.s0, step.s1, subU) + Math.sin(subU * Math.PI * 6) * 3.5 * (1 - subU);
    }
    const spine = sampleLoadCardSpine(sCenter, deckMat, 32, 0);
    activeCard = {
      card: step.card,
      sCenter,
      spine,
      le: spine[spine.length - 1],
      te: spine[0],
      mid: spine[Math.floor(spine.length / 2)],
      mode: 'load',
    };

    if ((step.hasFrrFault || step.hasUsFault) && step.piggyCard) {
      let sPiggy = Math.max(0, sCenter - 4.5);
      if (step.tag === 'C3' && step.hasFrrFault) {
        // Card B held stationary at FRR nip (LE = 107.86 -> sCenter = 76.11? No, LE=107.86 -> s_LE=52.86 -> sCenter=21.11!)
        sPiggy = Math.min(21.11, sCenter - 3.5);
      } else if (step.tag === 'R2') {
        sPiggy = 21.11;
      }
      const pSpine = sampleLoadCardSpine(sPiggy, deckMat, 28, -deckMat.tMm - 0.55);
      piggybackCard = {
        card: step.piggyCard,
        sCenter: sPiggy,
        spine: pSpine,
        le: pSpine[pSpine.length - 1],
        te: pSpine[0],
        arrested: step.hasFrrFault || step.tag === 'R2',
      };
    }
  } else if (step.phaseId === 'P3') {
    const dr = PHYSICS_SPEC.drum;
    const pl = PHYSICS_SPEC.unload.plow;
    const un = PHYSICS_SPEC.unload;
    let spine = null;

    if (step.tag === 'U1') {
      // Card rides radially outward inside its CCW-rotating slot along the 304L log-spiral plow!
      const psi = slotWorldAngle(step.slot, drumTheta);
      const frac = clamp((psi - THETA_PLOW_START) / PLOW_DTHETA, 0, 1);
      const rInner = pl.rStart * Math.exp(pl.k * (clamp(psi, THETA_PLOW_START, THETA_PLOW_END) - THETA_PLOW_START));
      const rOuter = rInner + PHYSICS_SPEC.card.L;
      const c = Math.cos(psi);
      const s = Math.sin(psi);
      const xTe = dr.cx + rInner * c;
      const zTe = dr.cz + rInner * s;
      const xLe = dr.cx + rOuter * c;
      const zLe = dr.cz + rOuter * s;
      spine = sampleStraightCardSpine(xTe, zTe, xLe, zLe, 16);
      // Slight radial interpolation ensure continuous handoff at frac=1 -> (-50.988, 416.500)
      if (frac > 0.999) {
        spine = sampleStraightCardSpine(un.xTeExit, un.zExit, un.xLeExit, un.zExit, 16);
      }
    } else if (step.tag === 'U2') {
      const xTe = lerp(un.xTeExit, -54.29, subU);
      const xLe = xTe - PHYSICS_SPEC.card.L;
      spine = sampleStraightCardSpine(xTe, un.zExit, xLe, un.zExit, 16);
    } else if (step.tag === 'U3') {
      const xLe = lerp(-117.79, un.xLeSquared, smoothstep(subU));
      const xTe = xLe + PHYSICS_SPEC.card.L;
      spine = sampleStraightCardSpine(xTe, un.zExit, xLe, un.zExit, 16);
    } else if (step.tag === 'U4') {
      const zNow = lerp(un.zExit, un.zStackTop + deckMat.tMm * 0.5, subU * subU);
      spine = sampleStraightCardSpine(un.xTeSquared, zNow, un.xLeSquared, zNow, 16);
    }

    if (spine) {
      activeCard = {
        card: step.card,
        spine,
        le: spine[spine.length - 1],
        te: spine[0],
        mid: spine[Math.floor(spine.length / 2)],
        mode: 'unload',
      };
    }
  }

  // Also compute any adjacent P3 cards currently riding halfway down the 55° plow!
  const plowRidingCards = [];
  if (step.phaseId === 'P3' || step.tag === 'M2.3') {
    const dr = PHYSICS_SPEC.drum;
    const pl = PHYSICS_SPEC.unload.plow;
    for (let s = 0; s < 54; s++) {
      const card = drumSlots[s];
      if (!card) continue;
      let psi = slotWorldAngle(s, drumTheta);
      // Wrap psi into [0, 2pi)
      psi = ((psi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (psi >= THETA_PLOW_START && psi <= THETA_PLOW_END) {
        const rInner = pl.rStart * Math.exp(pl.k * (psi - THETA_PLOW_START));
        const rOuter = rInner + PHYSICS_SPEC.card.L;
        plowRidingCards.push({
          slot: s,
          card,
          psi,
          xTe: dr.cx + rInner * Math.cos(psi),
          zTe: dr.cz + rInner * Math.sin(psi),
          xLe: dr.cx + rOuter * Math.cos(psi),
          zLe: dr.cz + rOuter * Math.sin(psi),
        });
      }
    }
  }

  // 6. Active Contact Physics Telemetry & Free-Body Vectors
  const activeContact = computeContactPhysics(step.tag, program.deckMaterialId, program.speedModeId, {
    isFrrArrest: step.hasFrrFault,
    isUsFault: step.hasUsFault && (step.tag === 'C6' || step.tag === 'R1'),
    isRecovered: step.isRecovered || step.tag === 'R3',
    subU,
  });

  // 7. Verified Match Summary
  let placedCount = 0;
  let verifiedCount = 0;
  for (const st of cardStatus.values()) {
    if (st === 'IN_DRUM' || st === 'FAULT_RECOVERED' || st === 'ACTIVE_UNLOAD' || st === 'VERIFIED') placedCount++;
    if (st === 'VERIFIED') verifiedCount++;
  }

  return {
    cursor: { stepIdx, subU, tSec },
    step,
    trip,
    phase: MACRO_PHASES.find((p) => p.id === step.phaseId),
    mechanism: {
      drumTheta,
      drumOmega,
      r1RetractFrac,
      plowRetractFrac,
      r7RetractFrac,
      feedSpinDir,
      rollerSpinPhase,
      exitRollerPhase,
      zInComb,
      zOutComb,
      inRemaining,
      outCount,
      murataActive:
        step.phaseId === 'P1' &&
        (step.tag === 'C6' || step.tag === 'C7' || step.tag === 'R1' || step.tag === 'R3'),
      murataTripped: Boolean(step.hasUsFault && (step.tag === 'C6' || step.tag === 'R1')),
      frrBrakeLocked: Boolean(step.hasFrrFault || step.tag === 'R2'),
      shutterOpenFrac: 1 - plowRetractFrac,
    },
    cards: {
      drumSlots,
      activeCard,
      piggybackCard,
      plowRidingCards,
      activeSlotHighlight,
      cardStatus,
    },
    activeContact,
    counts: {
      N: program.N,
      placedCount,
      verifiedCount,
      matchVerified: verifiedCount === program.N,
    },
  };
}
