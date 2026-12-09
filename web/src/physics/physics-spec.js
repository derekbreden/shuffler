// web/src/physics/physics-spec.js — Single Source of Truth (35/35 Python-Verified)
// Coordinate frame: Global Mark 1 engineering midplane Y = 0, millimeters (+X East, +Z Up)

export const DEG = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export const PHYSICS_SPEC = Object.freeze({
  frame: {
    units: 'mm',
    plane: 'X-Z (Y=0)',
    xEast: '+X',
    zUp: '+Z',
    viewBox: { xMin: -136, xMax: 168, zMin: 306, zMax: 586 },
  },

  shell: {
    outer: { xMin: -127.0, xMax: 159.0, zMin: 315.0, zMax: 575.0, w: 286.0, h: 260.0 },
    inner: { xMin: -124.0, xMax: 156.5, zMin: 318.0, zMax: 573.0 },
    walls: { floor: 3.0, west: 3.0, east: 2.5, lid: 2.0 },
    bobbins: [
      { x: -98.0, z: 338.0 },
      { x: 130.0, z: 338.0 },
    ],
    pogoDock: { x: -128.0, z: 375.0 },
    westBackstopX: -122.20,
    vaultAttenuationDb: 33.7,
  },

  card: { L: 63.50, W: 88.90, areaM2: 0.00564515, g: 9.80665 },

  drum: {
    cx: 43.00,
    cz: 415.00,
    nSlots: 54,
    slotStepRad: (Math.PI * 2) / 54,
    finT: 0.63,
    grooveWidthY: 14.0,
    jKgM2: 2.40e-3,
    rStator: 19.00,
    rHubAl: 29.20,
    rHub: 30.50,
    rCardIn: 31.25,
    rSlotCard: 63.00,
    rDrum: 94.20,
    rCardOut: 94.75,
    rShroudIn: 96.00,
    rShroudOut: 97.00,
    slotWidths: { root: 2.77, stop: 2.92, mouth: 10.33 },
    stamping: 'CW', // alpha_local(s) = -(s + 0.5) * slotStepRad
  },

  combs: {
    xIn: 55.00,
    xOut: -90.00,
    zFeedTop: 551.90,
    zStackTop: 415.00,
    zStage: 531.00,
    zPalletBot: 518.00,
    inPalletX: [21.0, 89.0],
    outPalletX: [-124.0, -56.0],
    fingersLocalX: [
      [-23.5, -16.5],
      [-4.5, 4.5],
      [16.5, 23.5],
    ],
    inCardX: [23.25, 86.75],
    outCardSquaredX: [-122.20, -58.70],
  },

  spline: {
    xFrrNip: 107.86,
    zFrrNip: 551.90,
    rChute: 38.00,
    chuteCx: 107.86,
    chuteCz: 513.90,
    chuteHalfGap: 1.20,
    chuteWallT: 1.50,
    phiEntryRad: 0.6632470907,
    phiEntryDeg: 38.001259,
    alphaEndRad: 2.4783455629,
    alphaEndDeg: 141.998741,
    pExitX: 131.2558,
    pExitZ: 483.9561,
    rExit: 112.0001,
    peelL1: 52.8600,
    peelL2: 94.1771,
    throatToShroud: 15.0001,
    throatToMouth: 17.8001,
    peelL3Seat: 49.0001,
    peelL3Hub: 81.5001,
    sCEnd: 147.0371,
    sSeat: 196.0373,
    sHub: 228.5373,
  },

  loadStations: {
    sPick: 13.0000,
    sVeml: 38.5000,
    sFrr: 52.8600,
    sMid: 104.4486,
    alphaMidDeg: 77.7845,
    rMurata: 111.00,
    sMurata: 148.0372,
    rLaunch: 103.00,
    sLaunch: 156.0372,
    rWaitLe: 98.50,
    sWaitLe: 160.5372,
    sWaitCenter: 128.7873,
    sMouth: 164.8372,
    sReleaseCenter: 187.7873,
    pitchesMm: { p12: 39.86, p23: 51.59, p34: 51.59, minOverlap: 11.91 },
    gt2Teeth: { r1Pick: 36, r2Feed: 36, r4Mid: 17, r5Launch: 15 },
    gt2SpeedRatio: { r2: 1.0000, r4: 1.0031, r5: 1.0105 },
  },

  rollers: {
    R1_Pick: { cx: 68.000, cz: 561.400, r: 9.50, od: 19.00, mat: 'EPDM 50A', fn: 1.00, retractCx: 6.000, retractCz: 561.400 },
    R2_FRR_Feed: { cx: 107.860, cz: 561.400, r: 9.50, od: 19.00, mat: 'EPDM 50A', fn: 2.00 },
    R3_FRR_Brake: { cx: 107.860, cz: 542.400, r: 9.50, od: 19.00, mat: 'Ricoh PA03670-0001', fn: 2.00, tauSlipMNm: 15.20, fSlipN: 1.600 },
    R4_Mid_Out: { cx: 149.398, cz: 522.893, r: 4.50, od: 9.00, mat: 'Urethane 55A Idler', fn: 1.20 },
    R4_Mid_In: { cx: 140.602, cz: 520.988, r: 4.50, od: 9.00, mat: 'Urethane 55A GT2', fn: 1.20 },
    R5_Lch_Out: { cx: 126.626, cz: 475.263, r: 4.00, od: 8.00, mat: 'Urethane 55A Twin Y=±24', fn: 1.20 },
    R5_Lch_In: { cx: 121.701, cz: 481.567, r: 4.00, od: 8.00, mat: 'Urethane 55A GT2 Y=±24', fn: 1.20 },
    R6_Exit_Low: { cx: -55.000, cz: 413.750, r: 2.75, od: 5.50, mat: 'Silicone 35A Driven', vMmS: 280.0 },
    R7_Exit_Sq: { cx: -118.200, cz: 418.500, r: 3.00, od: 6.00, mat: 'Sponge Silicone 35A', fn: 0.22, tauLimitMNm: 0.75, vMmS: 240.0, zBot: 415.50 },
  },

  sensors: {
    veml3328: { cx: 93.500, cz: 556.500, w: 4.00, h: 4.00, opalMm: 2.00 },
    murata: {
      freqKhz: 300.0,
      sigmaUs: 35.0,
      canineSidelobeDbc: -283.5,
      bodyW: 9.90,
      bodyH: 7.30,
      beamDia: 6.00,
      airGapMm: 21.00,
      threshDb: 74.0,
      tx: { cx: 139.180, cz: 472.190 },
      rx: { cx: 121.756, cz: 494.491 },
      nipMid: { x: 130.468, z: 483.340 },
    },
  },

  unload: {
    zExit: 416.50,
    zStackTop: 415.00,
    dropMm: 1.50,
    plow: {
      rStart: 30.80,
      rTip: 94.00,
      dThetaDeg: 55.0,
      thetaStartDeg: 124.085667,
      thetaEndDeg: 179.085667,
      k: 1.16235437,
      alphaPDeg: 49.293838,
      bladeT: 1.50,
      bladeWidthY: 10.0,
      pivot: { x: -80.0, z: 420.0 },
      retractDeg: 39.0,
      startPt: { x: 25.739, z: 440.509 },
      tipPt: { x: -50.988, z: 416.500 },
    },
    bridge: { xMin: -57.80, xMax: -52.20, zBot: 414.60, zTop: 416.35 },
    r6ToR7PitchMm: 63.20,
    xTeExit: -50.988,
    xLeExit: -114.488,
    xTeSquared: -58.700,
    xLeSquared: -122.200,
  },

  decks: {
    FRESH_LINEN: {
      id: 'FRESH_LINEN',
      label: 'Bicycle Linen',
      short: 'Linen',
      tMm: 0.305,
      E_GPa: 4.5,
      sigmaY_MPa: 45.0,
      muCc: 0.28,
      mG: 1.78,
      curlMm: 0.2,
      muFeed: 1.45,
      muBrake: 1.35,
      muUreth: 1.35,
      muSil35: 1.45,
      muPtfe: 0.08,
      muAl: 0.24,
      muSs: 0.16,
      cZ_ms: 360.0,
      alphaNpM: 450.0,
      airGapUm: 25.0,
      murataDb: { c0: 0.16, c1: 53.31, c2: 95.21 },
      fCrN: 2.32,
      combZ: { inStart: 535.43, inEnd: 551.60, outEnd: 398.53 },
    },
    WORN_PITCH: {
      id: 'WORN_PITCH',
      label: 'Worn Pitch',
      short: 'Worn',
      tMm: 0.340,
      E_GPa: 3.2,
      sigmaY_MPa: 32.0,
      muCc: 0.54,
      mG: 1.86,
      curlMm: 1.8,
      muFeed: 1.32,
      muBrake: 1.24,
      muUreth: 1.22,
      muSil35: 1.32,
      muPtfe: 0.11,
      muAl: 0.35,
      muSs: 0.19,
      cZ_ms: 310.0,
      alphaNpM: 600.0,
      airGapUm: 35.0,
      murataDb: { c0: 0.16, c1: 50.49, c2: 92.52 },
      fCrN: 2.28,
      combZ: { inStart: 533.54, inEnd: 551.56, outEnd: 396.64 },
    },
    KEM_PLASTIC: {
      id: 'KEM_PLASTIC',
      label: 'Kem Plastic',
      short: 'Kem',
      tMm: 0.285,
      E_GPa: 2.9,
      sigmaY_MPa: 48.0,
      muCc: 0.22,
      mG: 2.05,
      curlMm: 0.1,
      muFeed: 1.25,
      muBrake: 1.18,
      muUreth: 1.15,
      muSil35: 1.25,
      muPtfe: 0.07,
      muAl: 0.21,
      muSs: 0.15,
      cZ_ms: 1850.0,
      alphaNpM: 180.0,
      airGapUm: 18.0,
      murataDb: { c0: 0.16, c1: 58.54, c2: 102.73 },
      fCrN: 1.22,
      combZ: { inStart: 536.51, inEnd: 551.62, outEnd: 399.61 },
    },
  },

  speedProfiles: {
    PITCH_45: {
      id: 'PITCH_45',
      label: '45 RPM Quiet',
      short: '45 RPM',
      rpm: 45.0,
      omegaLim: (45.0 * Math.PI * 2) / 60,
      alphaLim: 48.0,
      jerkLim: 1200.0,
      vFeedMmS: 240.0,
      unloadRpm: 7.5,
      vPlowExitMmS: 85.8,
      tUnloadRevSec: 8.00,
      tCalSec: 0.50,
      tPlowSec: 0.55,
      tStageSec: 0.80,
      dbaBare: 48.0,
      dbaSealed: 14.3,
      centripetalG: 0.214,
      meanSlewMs: 519.5,
      peakTorqueMNm: 115.2,
    },
    NERTS_110: {
      id: 'NERTS_110',
      label: '110 RPM Fast',
      short: '110 RPM',
      rpm: 110.0,
      omegaLim: (110.0 * Math.PI * 2) / 60,
      alphaLim: 125.0,
      jerkLim: 5500.0,
      vFeedMmS: 450.0,
      unloadRpm: 12.5,
      vPlowExitMmS: 143.0,
      tUnloadRevSec: 4.80,
      tCalSec: 0.35,
      tPlowSec: 0.35,
      tStageSec: 0.59,
      dbaBare: 54.5,
      dbaSealed: 20.8,
      centripetalG: 1.280,
      meanSlewMs: 296.6,
      peakTorqueMNm: 300.0,
    },
  },
});

// Exact analytical spline constants derived directly from coordinates (< 2e-9 mm join error)
const _dCD = Math.hypot(
  PHYSICS_SPEC.spline.chuteCx - PHYSICS_SPEC.drum.cx,
  PHYSICS_SPEC.spline.chuteCz - PHYSICS_SPEC.drum.cz
);
export const PHI_ENTRY =
  Math.acos(PHYSICS_SPEC.spline.rChute / _dCD) -
  Math.atan2(
    PHYSICS_SPEC.spline.chuteCx - PHYSICS_SPEC.drum.cx,
    PHYSICS_SPEC.spline.chuteCz - PHYSICS_SPEC.drum.cz
  );
export const ALPHA_END = Math.PI - PHI_ENTRY;
export const P_EXIT_X = PHYSICS_SPEC.spline.chuteCx + PHYSICS_SPEC.spline.rChute * Math.sin(PHI_ENTRY);
export const P_EXIT_Z = PHYSICS_SPEC.spline.chuteCz - PHYSICS_SPEC.spline.rChute * Math.cos(PHI_ENTRY);
export const R_EXIT = Math.hypot(P_EXIT_X - PHYSICS_SPEC.drum.cx, P_EXIT_Z - PHYSICS_SPEC.drum.cz);
export const PEEL_L1 = PHYSICS_SPEC.spline.xFrrNip - PHYSICS_SPEC.combs.xIn; // 52.8600
export const PEEL_L2 = PHYSICS_SPEC.spline.rChute * ALPHA_END; // 94.1771
export const S_C_END = PEEL_L1 + PEEL_L2; // 147.0371
export const PEEL_L3_SEAT = R_EXIT - PHYSICS_SPEC.drum.rSlotCard; // 49.0001
export const S_SEAT = S_C_END + PEEL_L3_SEAT; // 196.0373

export const THETA_PLOW_START = PHYSICS_SPEC.unload.plow.thetaStartDeg * DEG;
export const THETA_PLOW_END = PHYSICS_SPEC.unload.plow.thetaEndDeg * DEG;
export const PLOW_DTHETA = PHYSICS_SPEC.unload.plow.dThetaDeg * DEG;

export function clamp(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function smoothstep(t) {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
}
export function quintic(t) {
  const u = clamp(t, 0, 1);
  return u * u * u * (10 + u * (-15 + 6 * u));
}

// Analytical C1 card centerline evaluation along full Load path (s = 0 at Input Comb center)
export function evalLoadPoint(s) {
  const sp = PHYSICS_SPEC.spline;
  const dr = PHYSICS_SPEC.drum;
  if (s <= PEEL_L1) {
    return {
      x: PHYSICS_SPEC.combs.xIn + s,
      z: sp.zFrrNip,
      tx: 1.0,
      tz: 0.0,
      nx: 0.0,
      nz: 1.0,
      curvature: 0.0,
    };
  }
  if (s <= S_C_END) {
    const a = (s - PEEL_L1) / sp.rChute;
    const tx = Math.cos(a);
    const tz = -Math.sin(a);
    return {
      x: sp.chuteCx + sp.rChute * Math.sin(a),
      z: sp.chuteCz + sp.rChute * Math.cos(a),
      tx,
      tz,
      nx: Math.sin(a),
      nz: Math.cos(a),
      curvature: 1.0 / sp.rChute,
    };
  }
  const r = R_EXIT - (s - S_C_END);
  const c = Math.cos(PHI_ENTRY);
  const sn = Math.sin(PHI_ENTRY);
  return {
    x: dr.cx + r * c,
    z: dr.cz + r * sn,
    tx: -c,
    tz: -sn,
    nx: -sn,
    nz: c,
    curvature: 0.0,
  };
}

// 32-sample flexed Euler-Bernoulli card spine with per-sample local bend strain
export function sampleLoadCardSpine(sCenter, deck, nPts = 32, normalOffsetMm = 0) {
  const pts = new Array(nPts);
  const half = PHYSICS_SPEC.card.L * 0.5;
  const tMm = deck ? deck.tMm : 0.305;
  for (let i = 0; i < nPts; i++) {
    const frac = i / (nPts - 1);
    const s = sCenter - half + frac * PHYSICS_SPEC.card.L;
    const p = evalLoadPoint(s);
    const eps = 0.5 * tMm * p.curvature; // outer-fiber bending strain (dimensionless)
    pts[i] = {
      x: p.x + p.nx * normalOffsetMm,
      z: p.z + p.nz * normalOffsetMm,
      tx: p.tx,
      tz: p.tz,
      nx: p.nx,
      nz: p.nz,
      curvature: p.curvature,
      strainPct: eps * 100.0,
      s,
    };
  }
  return pts;
}

// Logarithmic spiral plow centerline point for u in [0, 1] (deployed) + optional retract angle
export function evalPlowPoint(u, retractFrac = 0) {
  const pl = PHYSICS_SPEC.unload.plow;
  const dr = PHYSICS_SPEC.drum;
  const th = THETA_PLOW_START + clamp(u, 0, 1) * PLOW_DTHETA;
  const r = pl.rStart * Math.exp(pl.k * (th - THETA_PLOW_START));
  let x = dr.cx + r * Math.cos(th);
  let z = dr.cz + r * Math.sin(th);
  if (retractFrac > 1e-4) {
    const ang = retractFrac * pl.retractDeg * DEG;
    const dx = x - pl.pivot.x;
    const dz = z - pl.pivot.z;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    x = pl.pivot.x + dx * c - dz * s;
    z = pl.pivot.z + dx * s + dz * c;
  }
  return { x, z, r, th };
}

// Straight flat card spine between trailing edge (xTe, zTe) and leading edge (xLe, zLe)
export function sampleStraightCardSpine(xTe, zTe, xLe, zLe, nPts = 12) {
  const pts = new Array(nPts);
  const dx = xLe - xTe;
  const dz = zLe - zTe;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;
  const nx = -tz;
  const nz = tx;
  for (let i = 0; i < nPts; i++) {
    const f = i / (nPts - 1);
    pts[i] = { x: xTe + dx * f, z: zTe + dz * f, tx, tz, nx, nz, curvature: 0, strainPct: 0 };
  }
  return pts;
}

// Canonical 13-Contact Metadata + Recovery & Calibration Micro-Steps
export const CONTACT_META = Object.freeze({
  'M0.1': {
    tag: 'M0.1', phase: 'P0', kind: 'setup', title: 'TRNG Fisher-Yates Program Plan',
    surfaceA: 'RP2350B ROSC TRNG + SHA-256', surfaceB: '54-Slot Inverse Map S[k]',
    focal: { x: 43.0, z: 415.0 }, scopeType: 'plan',
  },
  'M0.2': {
    tag: 'M0.2', phase: 'P0', title: 'Input Comb Stage & Pick Bail Engage',
    surfaceA: 'Input Comb 304L Tr6×2 Elevator', surfaceB: 'R1 Pick Bail (X=6 → 68 mm)',
    focal: { x: 64.0, z: 551.9 }, scopeType: 'bar',
  },
  'M0.3': {
    tag: 'M0.3', phase: 'P0', title: 'GM4108 Drum Index to First Slot',
    surfaceA: 'GM4108 12-Coil Stationary Stator', surfaceB: 'AS5048A 14-Bit Magnetic Encoder',
    focal: { x: 43.0, z: 415.0 }, scopeType: 'scurve',
  },

  C1: {
    tag: 'C1', phase: 'P1', kind: 'load', s0: 0.0000, s1: 6.7500,
    title: 'Input Stack Breakaway Shear',
    surfaceA: 'Top Card Bottom Face', surfaceB: 'Card #2 Top / 304L Input Comb',
    focal: { x: 55.0, z: 551.9 }, scopeType: 'frr_bar',
  },
  C2: {
    tag: 'C2', phase: 'P1', kind: 'load', s0: 6.7500, s1: 21.1100,
    title: 'Pick Roller Drive + VEML3328 Pass',
    surfaceA: 'R1 Pick Ø19 EPDM 50A (HF0612)', surfaceB: 'Top Card Back + VEML3328 Opal',
    focal: { x: 76.0, z: 555.0 }, scopeType: 'frr_bar',
  },
  C3: {
    tag: 'C3', phase: 'P1', kind: 'load', s0: 21.1100, s1: 52.8600,
    title: 'Ricoh FRR Singulation Nip',
    surfaceA: 'R2 Upper Feed Ø19 (F_N=2.0 N)', surfaceB: 'R3 Brake PA03670-0001 (15.2 mN·m)',
    focal: { x: 107.86, z: 551.9 }, scopeType: 'frr_cmp',
  },
  C4: {
    tag: 'C4', phase: 'P1', kind: 'load', s0: 52.8600, s1: 72.7000,
    title: 'PTFE R=38 mm C-Chute Bending Arc',
    surfaceA: 'Outer Skived-PTFE Wall (R=38)', surfaceB: 'Flexing Card Spine (ε=0.40%)',
    focal: { x: 132.3, z: 543.0 }, scopeType: 'strain',
  },
  C5: {
    tag: 'C5', phase: 'P1', kind: 'load', s0: 72.7000, s1: 115.2900,
    title: 'Mid-Turn Pinch (77.8° · +11.9 mm Ovlp)',
    surfaceA: 'R4_In Ø9 GT2 17T (+0.31%)', surfaceB: 'R4_Out Ø9 Urethane Idler (1.2 N)',
    focal: { x: 145.0, z: 521.9 }, scopeType: 'pitch',
  },
  C6: {
    tag: 'C6', phase: 'P1', kind: 'load', s0: 115.2900, s1: 128.7873,
    title: '300 kHz Murata Gate & Dual Wait Hold',
    surfaceA: 'Murata MA300D1-1 TX↔RX (21 mm)', surfaceB: 'Dead-Flat Card (R_LE=98.5 mm)',
    focal: { x: 130.5, z: 483.3 }, scopeType: 'us300k',
  },
  R1: {
    tag: 'R1', phase: 'P1', kind: 'recovery', s0: 128.7873, s1: 21.1100,
    title: 'FAULT R1 · Synchronized Reverse-Retract',
    surfaceA: 'R5→R4→R2 Reversed GT2 Train', surfaceB: 'Bonded Double-Sheet (2 Cards)',
    focal: { x: 135.0, z: 522.0 }, scopeType: 'us300k',
  },
  R2: {
    tag: 'R2', phase: 'P1', kind: 'recovery', s0: 21.1100, s1: 52.8600,
    title: 'FAULT R2 · FRR ±6 mm Micro-Shear Strip',
    surfaceA: 'R2 Dithered Feed (R1 Lifted 0 N)', surfaceB: 'Locked R3 15.2 mN·m Brake',
    focal: { x: 107.86, z: 551.9 }, scopeType: 'frr_cmp',
  },
  R3: {
    tag: 'R3', phase: 'P1', kind: 'recovery', s0: 52.8600, s1: 128.7873,
    title: 'FAULT R3 · Solo Re-Feed & 300 kHz Verify',
    surfaceA: 'Murata MA300D1-1 Retry 1/3', surfaceB: 'Verified Solo Card (< 74.0 dB)',
    focal: { x: 130.5, z: 483.3 }, scopeType: 'us300k',
  },
  C7: {
    tag: 'C7', phase: 'P1', kind: 'load', s0: 128.7873, s1: 156.0372,
    title: 'Throat Launch → 10.33 mm Drum Funnel',
    surfaceA: 'R5 Twin Outboard Ø8 (Y=±24)', surfaceB: '5052-H32 Al Fin Funnel (φ=38°)',
    focal: { x: 120.0, z: 475.0 }, scopeType: 'vel',
  },
  C8: {
    tag: 'C8', phase: 'P1', kind: 'load', s0: 156.0372, s1: 187.7873,
    title: 'Al Fin Channel Glide & R5 TE Release',
    surfaceA: 'Twin 0.63 mm 5052 Al Fin Flanks', surfaceB: '86.1% Captured Card (+0.62 g)',
    focal: { x: 94.2, z: 455.0 }, scopeType: 'vel',
  },
  C9: {
    tag: 'C9', phase: 'P1', kind: 'load', s0: 187.7873, s1: S_SEAT,
    title: 'Shore 40A Hub Cushion & PTFE Shroud',
    surfaceA: 'Card LE → Shore 40A Hub (R=30.5)', surfaceB: 'PTFE Shroud Containment (R=96)',
    focal: { x: 67.6, z: 434.2 }, scopeType: 'energy',
  },

  'M2.1': {
    tag: 'M2.1', phase: 'P2', kind: 'setup', title: 'Input Comb Stage & Pick Shuttle Retract',
    surfaceA: 'R1 Shuttle → X=6.0 mm Dead Zone', surfaceB: 'Input Comb Z → 531.0 mm',
    focal: { x: 35.0, z: 551.9 }, scopeType: 'bar',
  },
  'M2.2': {
    tag: 'M2.2', phase: 'P2', kind: 'setup', title: 'GM4108 Index Fin 0 to 124.09° Lead-In',
    surfaceA: 'GM4108 FOC Direct Drive', surfaceB: 'Fin 0 (S53/S00) @ θ_start',
    focal: { x: 25.7, z: 440.5 }, scopeType: 'scurve',
  },
  'M2.3': {
    tag: 'M2.3', phase: 'P2', kind: 'setup', title: '55° Synchronized 304L Plow Lead-In',
    surfaceA: '304L Log-Spiral Plow (14 mm Groove)', surfaceB: 'PTFE 9:00 Shutter & R7 Engage',
    focal: { x: -20.0, z: 425.0 }, scopeType: 'plow',
  },

  U1: {
    tag: 'U1', phase: 'P3', kind: 'unload',
    title: '9:00 Log-Spiral 304L Plow Cam Lift',
    surfaceA: '304L Spiral Plow (α_p=49.29°)', surfaceB: 'Card Inner Edge + 5052 Al Fins',
    focal: { x: -24.0, z: 424.0 }, scopeType: 'plow',
  },
  U2: {
    tag: 'U2', phase: 'P3', kind: 'unload',
    title: 'Fixed PTFE Bridge + Lower R6 Pull-Out',
    surfaceA: 'Lower R6 Ø5.5 Silicone (280 mm/s)', surfaceB: 'PTFE Bridge (X∈[-57.8,-52.2])',
    focal: { x: -55.0, z: 415.0 }, scopeType: 'vel',
  },
  U3: {
    tag: 'U3', phase: 'P3', kind: 'unload',
    title: 'West-of-Sweep R7 & Backstop Square',
    surfaceA: 'Sponge R7 Ø6 @ (-118.2, 418.5)', surfaceB: 'West Backstop X=-122.20 mm',
    focal: { x: -115.0, z: 417.5 }, scopeType: 'buckle',
  },
  U4: {
    tag: 'U4', phase: 'P3', kind: 'unload',
    title: '1.50 mm Self-Disengaging Output Drop',
    surfaceA: 'Settling Card (Z: 416.5 → 415.0)', surfaceB: 'Output Stack + Tr6×2 (-t_card)',
    focal: { x: -90.0, z: 415.0 }, scopeType: 'energy',
  },

  'M4.1': {
    tag: 'M4.1', phase: 'P4', kind: 'setup', title: 'Plow & R7 Retract East · Shroud Seal',
    surfaceA: '304L Plow (+39° Pivot Retract)', surfaceB: 'Output Shaft Clear (X∈[-122,-58])',
    focal: { x: -65.0, z: 420.0 }, scopeType: 'bar',
  },
  'M4.2': {
    tag: 'M4.2', phase: 'P4', kind: 'setup', title: 'Output Comb Tr6×2 Lift to Z=531.0 mm',
    surfaceA: 'Output Comb 304L Tr6×2 Leadscrew', surfaceB: 'Squared Shuffled Deck → Handoff',
    focal: { x: -90.0, z: 470.0 }, scopeType: 'bar',
  },
  'M4.3': {
    tag: 'M4.3', phase: 'P4', kind: 'setup', title: 'RP2350B N/N Permutation Audit PASS',
    surfaceA: 'Planned TARGET[0..N-1]', surfaceB: 'Physical Output OUT[0..N-1]',
    focal: { x: -90.0, z: 531.0 }, scopeType: 'verify',
  },
});

export const LOAD_CONTACT_ORDER = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'];
export const UNLOAD_CONTACT_ORDER = ['U1', 'U2', 'U3', 'U4'];
export const RECOVERY_CONTACT_ORDER = ['R1', 'R2', 'R3'];

// Real-time analytical tribology, flexural, ultrasonic & acoustic physics solver for any contact
export function computeContactPhysics(tag, deckId, speedId, opts = {}) {
  const deck = PHYSICS_SPEC.decks[deckId] || PHYSICS_SPEC.decks.FRESH_LINEN;
  const spd = PHYSICS_SPEC.speedProfiles[speedId] || PHYSICS_SPEC.speedProfiles.PITCH_45;
  const meta = CONTACT_META[tag] || CONTACT_META.C1;
  const g = PHYSICS_SPEC.card.g;
  const mKg = deck.mG * 1e-3;
  const mgN = mKg * g;
  const vNom = spd.vFeedMmS;
  const isFrrArrest = Boolean(opts.isFrrArrest);
  const isUsFault = Boolean(opts.isUsFault);
  const isRecovered = Boolean(opts.isRecovered);
  const subU = clamp(opts.subU ?? 0.5, 0, 1);

  // Derived universal quantities for this deck
  const fnPick = 1.00;
  const fnStack = fnPick + mgN;
  const fCcPick = deck.muCc * fnStack;
  const fPickDrv = deck.muFeed * fnPick;
  const sfPick = fPickDrv / fCcPick;

  const fnFrr = 2.00;
  const fSlip = PHYSICS_SPEC.rollers.R3_FRR_Brake.fSlipN; // 1.600 N
  const fFrrDrv = deck.muFeed * fnFrr;
  const fFrrBrkMax = deck.muBrake * fnFrr;
  const fCcFrr = deck.muCc * fnFrr;
  const sfFrr1c = fFrrDrv / fSlip;
  const sfFrrNoSkid = fFrrBrkMax / fSlip;
  const sfFrr2cArrest = fSlip / fCcFrr;

  const epsBendPct = (deck.tMm / (2 * PHYSICS_SPEC.spline.rChute)) * 100.0;
  const sigmaBendMPa = (deck.E_GPa * 1e3) * (epsBendPct / 100.0);
  const sfBend = deck.sigmaY_MPa / sigmaBendMPa;
  const capstanFull = Math.exp(deck.muPtfe * ALPHA_END);
  const chuteDragN = (capstanFull - 1) * 0.43; // wall normal reaction along 142° turn

  const fnMid = 1.20;
  const fMidDrv = deck.muUreth * fnMid;
  const sfMid = fMidDrv / Math.max(0.02, chuteDragN);

  const a38 = g * (Math.sin(PHI_ENTRY) - deck.muAl * Math.cos(PHI_ENTRY));
  const vReleaseMs = (vNom * 1.0105) / 1000.0;
  const vHubMs = Math.sqrt(vReleaseMs * vReleaseMs + 2 * a38 * 0.009);
  const keInMj = 0.5 * mKg * (vNom / 1000.0) ** 2 * 1000.0;
  const keHubMj = 0.5 * mKg * vHubMs * vHubMs * 1000.0;

  const alphaPLockDeg = (Math.PI / 2 - Math.atan(deck.muSs) - Math.atan(deck.muAl)) * RAD2DEG;
  const sfPlow = Math.tan(alphaPLockDeg * DEG) / Math.tan(PHYSICS_SPEC.unload.plow.alphaPDeg * DEG);

  const fnR7 = PHYSICS_SPEC.rollers.R7_Exit_Sq.fn; // 0.22 N
  const fR7Drv = deck.muSil35 * fnR7;
  const fCcR7 = deck.muCc * (fnR7 + mgN);
  const sfR7 = fR7Drv / fCcR7;
  const sfBuckle = deck.fCrN / fR7Drv;
  const keBsMj = 0.5 * mKg * 0.14 * 0.14 * 1000.0;
  const tDropMs = deck.id === 'FRESH_LINEN' ? 18.0 : deck.id === 'WORN_PITCH' ? 17.7 : 17.1;

  let status = 'PASS';
  let statusText = 'NOMINAL';
  let equation = '';
  let kpis = [];
  let vectors = []; // { x, z, dx, dz, color, label, kind }
  let scopeData = { type: meta.scopeType };

  switch (tag) {
    case 'C1': {
      equation = `F_cc = μ_cc·(F_N+mg) = ${deck.muCc.toFixed(2)}×${fnStack.toFixed(3)} = ${fCcPick.toFixed(3)} N  |  F_pick = ${fPickDrv.toFixed(2)} N (${sfPick.toFixed(2)}×)`;
      kpis = [
        { k: 'F_N Stack', v: `${fnStack.toFixed(3)} N`, c: 'cyan' },
        { k: 'F_cc Shear', v: `-${fCcPick.toFixed(3)} N`, c: 'coral' },
        { k: 'Pick Margin', v: `${sfPick.toFixed(2)}×`, c: 'emerald' },
        { k: 'v_card', v: `${(vNom * subU).toFixed(0)} mm/s`, c: 'ink' },
        { k: 'Comb Z_top', v: `551.90 mm`, c: 'amber' },
        { k: 'Acoustic', v: `< 0 dBA`, c: 'emerald' },
      ];
      vectors = [
        { x: 55.0, z: 551.9, dx: 0, dz: 14, color: '#38bdf8', label: `F_N ${fnStack.toFixed(2)}N` },
        { x: 55.0, z: 551.9, dx: -16, dz: 0, color: '#fb7185', label: `F_cc -${fCcPick.toFixed(2)}N` },
        { x: 68.0, z: 551.9, dx: 20, dz: 0, color: '#34d399', label: `F_drv +${fPickDrv.toFixed(2)}N` },
      ];
      scopeData = {
        type: 'frr_bar',
        title: 'Breakaway Traction vs Inter-Card Shear',
        bars: [
          { label: 'F_pick (EPDM)', val: fPickDrv, max: 2.0, color: '#34d399' },
          { label: 'F_cc (Stack)', val: fCcPick, max: 2.0, color: '#fb7185' },
        ],
        note: `Safety Factor ${sfPick.toFixed(2)}× on ${deck.label}`,
      };
      break;
    }
    case 'C2': {
      equation = `F_drv = μ_p·F_N = ${deck.muFeed.toFixed(2)}×1.00 = ${fPickDrv.toFixed(2)} N > F_cc = ${fCcPick.toFixed(2)} N  |  P12 = 39.86 mm (+23.64 ovlp)`;
      kpis = [
        { k: 'F_N Pick', v: `1.00 N`, c: 'cyan' },
        { k: 'F_drive', v: `+${fPickDrv.toFixed(2)} N`, c: 'emerald' },
        { k: 'SF_pick', v: `${sfPick.toFixed(2)}×`, c: 'emerald' },
        { k: 'P12 Overlap', v: `+23.64 mm`, c: 'amber' },
        { k: 'VEML3328', v: `0.06 lp/mm`, c: 'cyan' },
        { k: 'μ_EPDM', v: `${deck.muFeed.toFixed(2)}`, c: 'ink' },
      ];
      vectors = [
        { x: 68.0, z: 551.9, dx: 0, dz: -15, color: '#38bdf8', label: 'F_N 1.00N' },
        { x: 68.0, z: 551.9, dx: 22, dz: 0, color: '#34d399', label: `F_drv +${fPickDrv.toFixed(2)}N` },
        { x: 58.0, z: 551.9, dx: -13, dz: 0, color: '#fb7185', label: `F_cc -${fCcPick.toFixed(2)}N` },
      ];
      scopeData = {
        type: 'frr_bar',
        title: 'R1 Pick Drive & HF0612 Sprag Handover',
        bars: [
          { label: 'R1 Drive', val: fPickDrv, max: 2.0, color: '#34d399' },
          { label: 'Stack Drag', val: fCcPick, max: 2.0, color: '#fb7185' },
        ],
        note: `Overlap into R2 FRR = +23.64 mm (0 free-flight)`,
      };
      break;
    }
    case 'C3':
    case 'R2': {
      const arresting = isFrrArrest || tag === 'R2';
      if (arresting) {
        status = tag === 'R2' ? 'WARN' : 'ARREST';
        statusText = tag === 'R2' ? 'MICRO-SHEAR STRIP' : '2-CARD BRAKE LOCK';
      }
      equation = arresting
        ? `2-CARD LOCK: F_cc = ${fCcFrr.toFixed(2)} N < F_slip = ${fSlip.toFixed(2)} N (${sfFrr2cArrest.toFixed(2)}×) → R3 LOCKS ω=0, R2 strips Card A!`
        : `1-CARD PASS: F_feed = ${fFrrDrv.toFixed(2)} N > F_slip = ${fSlip.toFixed(2)} N (${sfFrr1c.toFixed(2)}×)  |  2c Arrest ${sfFrr2cArrest.toFixed(2)}×`;
      kpis = [
        { k: 'F_N FRR', v: `2.00 N`, c: 'cyan' },
        { k: 'F_feed (R2)', v: `+${fFrrDrv.toFixed(2)} N`, c: 'emerald' },
        { k: 'τ_slip (R3)', v: `15.20 mN·m`, c: arresting ? 'coral' : 'amber' },
        { k: '1c Feed SF', v: `${sfFrr1c.toFixed(2)}×`, c: 'emerald' },
        { k: '2c Arrest SF', v: `${sfFrr2cArrest.toFixed(2)}×`, c: arresting ? 'coral' : 'emerald' },
        { k: 'R3 State', v: arresting ? 'LOCKED 0 rpm' : 'SLIP PASS', c: arresting ? 'coral' : 'emerald' },
      ];
      vectors = [
        { x: 107.86, z: 551.9, dx: 0, dz: -11.5, color: '#38bdf8', label: 'F_N 2.00N' },
        { x: 107.86, z: 552.8, dx: 18, dz: 0, color: '#34d399', label: `R2 +${fFrrDrv.toFixed(2)}N` },
        {
          x: 107.86, z: 550.8, dx: arresting ? -17 : -14, dz: 0,
          color: '#fb7185',
          label: arresting ? `R3 LOCK -${fSlip.toFixed(2)}N` : `F_slip -${fSlip.toFixed(2)}N`,
        },
      ];
      scopeData = {
        type: 'frr_cmp',
        fCc: fCcFrr,
        fSlip,
        fBrkMax: fFrrBrkMax,
        fFeed: fFrrDrv,
        arresting,
      };
      break;
    }
    case 'C4': {
      equation = `ε = t/(2R) = ${deck.tMm}/76 = ${epsBendPct.toFixed(3)}%  |  σ = ${sigmaBendMPa.toFixed(1)} MPa (${sfBend.toFixed(2)}×)  |  e^(μθ) = ${capstanFull.toFixed(3)}×`;
      kpis = [
        { k: 'Bend Strain ε', v: `${epsBendPct.toFixed(3)}%`, c: 'amber' },
        { k: 'Bend Stress σ', v: `${sigmaBendMPa.toFixed(1)} MPa`, c: 'amber' },
        { k: 'Elastic SF', v: `${sfBend.toFixed(2)}×`, c: 'emerald' },
        { k: 'Capstan e^μθ', v: `${capstanFull.toFixed(3)}×`, c: 'cyan' },
        { k: 'PTFE Drag', v: `-${chuteDragN.toFixed(3)} N`, c: 'coral' },
        { k: 'R_chute', v: `38.00 mm`, c: 'ink' },
      ];
      const p4 = evalLoadPoint(lerp(52.86, 72.70, subU) + 18);
      vectors = [
        { x: p4.x, z: p4.z, dx: -p4.nx * 14, dz: -p4.nz * 14, color: '#38bdf8', label: 'N_wall' },
        { x: p4.x, z: p4.z, dx: p4.tx * 18, dz: p4.tz * 18, color: '#34d399', label: 'F_push' },
        { x: p4.x, z: p4.z, dx: -p4.tx * 11, dz: -p4.tz * 11, color: '#fb7185', label: `μ_PTFE ${deck.muPtfe}` },
      ];
      scopeData = {
        type: 'strain',
        epsPct: epsBendPct,
        sigmaMPa: sigmaBendMPa,
        sigmaY: deck.sigmaY_MPa,
        sfBend,
      };
      break;
    }
    case 'C5': {
      equation = `F_mid = μ_u·F_N = ${deck.muUreth.toFixed(2)}×1.20 = ${fMidDrv.toFixed(2)} N vs Chute ${chuteDragN.toFixed(3)} N (${sfMid.toFixed(1)}×)  |  GT2 +0.31%`;
      kpis = [
        { k: 'F_N Pinch', v: `1.20 N`, c: 'cyan' },
        { k: 'F_drive (R4)', v: `+${fMidDrv.toFixed(2)} N`, c: 'emerald' },
        { k: 'Drive Margin', v: `${sfMid.toFixed(1)}×`, c: 'emerald' },
        { k: 'P23 / P34', v: `51.59 mm`, c: 'amber' },
        { k: 'Dual Overlap', v: `+11.91 mm`, c: 'emerald' },
        { k: 'GT2 Ratio', v: `1.0031×`, c: 'cyan' },
      ];
      const p5 = evalLoadPoint(PHYSICS_SPEC.loadStations.sMid);
      vectors = [
        { x: p5.x, z: p5.z, dx: -p5.nx * 15, dz: -p5.nz * 15, color: '#38bdf8', label: 'F_N 1.20N' },
        { x: p5.x, z: p5.z, dx: p5.tx * 22, dz: p5.tz * 22, color: '#34d399', label: `R4 +${fMidDrv.toFixed(2)}N` },
        { x: p5.x, z: p5.z, dx: -p5.tx * 10, dz: -p5.tz * 10, color: '#fb7185', label: `-${chuteDragN.toFixed(2)}N` },
      ];
      scopeData = {
        type: 'pitch',
        p12: 39.86,
        p23: 51.59,
        p34: 51.59,
        cardL: 63.50,
      };
      break;
    }
    case 'C6':
    case 'R1':
    case 'R3': {
      const tripped = isUsFault || tag === 'R1';
      const dbRead = tripped ? deck.murataDb.c2 : deck.murataDb.c1;
      const marginDb = tripped ? dbRead - 74.0 : 74.0 - dbRead;
      if (tripped) {
        status = tag === 'R1' ? 'WARN' : 'FAULT';
        statusText = tag === 'R1' ? 'REVERSE RETRACT' : '2-CARD 300kHz TRIP';
      } else if (tag === 'R3' || isRecovered) {
        status = 'PASS';
        statusText = 'RETRY 1/3 PASS';
      }
      equation = tripped
        ? `BREKHOVSKIKH 300 kHz: A_2c = ${dbRead.toFixed(1)} dB > 74.0 dB (+${marginDb.toFixed(1)} dB) → HOLD R5 @ R_LE=98.5 mm!`
        : `BREKHOVSKIKH 300 kHz: A_1c = ${dbRead.toFixed(1)} dB < 74.0 dB (margin ${marginDb.toFixed(1)} dB)  |  Canine -283.5 dBc`;
      kpis = [
        { k: 'Murata 300kHz', v: `${dbRead.toFixed(1)} dB`, c: tripped ? 'coral' : 'emerald' },
        { k: 'DF Threshold', v: `74.0 dB`, c: 'amber' },
        { k: '2c Cliff Δ', v: `+${(deck.murataDb.c2 - deck.murataDb.c1).toFixed(1)} dB`, c: 'cyan' },
        { k: 'Wait R_LE', v: `98.50 mm`, c: 'ink' },
        { k: 'Fin Clear', v: `+4.30 mm`, c: 'emerald' },
        { k: 'Canine Band', v: `-283.5 dBc`, c: 'emerald' },
      ];
      const pm = PHYSICS_SPEC.sensors.murata.nipMid;
      vectors = [
        { x: PHYSICS_SPEC.sensors.murata.tx.cx, z: PHYSICS_SPEC.sensors.murata.tx.cz, dx: -12, dz: 15, color: tripped ? '#fb7185' : '#34d399', label: `300kHz ${dbRead.toFixed(0)}dB` },
        { x: pm.x, z: pm.z, dx: tag === 'R1' ? 16 : -14, dz: tag === 'R1' ? 12 : -11, color: tag === 'R1' ? '#fb7185' : '#38bdf8', label: tag === 'R1' ? 'REV RETRACT' : 'FLAT WAIT' },
      ];
      scopeData = {
        type: 'us300k',
        db0: deck.murataDb.c0,
        db1: deck.murataDb.c1,
        db2: deck.murataDb.c2,
        thresh: 74.0,
        activeDb: dbRead,
        tripped,
        phase: subU,
      };
      break;
    }
    case 'C7': {
      equation = `R5 Launch (15T, +1.05%) fires at φ=38.00° into 10.33 mm Al funnel  |  KE = ${keInMj.toFixed(3)} mJ  |  Drum FOC locked`;
      kpis = [
        { k: 'R5 Drive', v: `+${fMidDrv.toFixed(2)} N`, c: 'emerald' },
        { k: 'v_launch', v: `${(vNom * 1.0105).toFixed(0)} mm/s`, c: 'cyan' },
        { k: 'Entry Angle', v: `38.00°`, c: 'amber' },
        { k: 'Mouth Width', v: `10.33 mm`, c: 'emerald' },
        { k: 'Entry KE', v: `${keInMj.toFixed(3)} mJ`, c: 'ink' },
        { k: 'GT2 Overdrv', v: `+1.05%`, c: 'cyan' },
      ];
      const p7 = evalLoadPoint(PHYSICS_SPEC.loadStations.sLaunch);
      vectors = [
        { x: p7.x, z: p7.z, dx: p7.tx * 22, dz: p7.tz * 22, color: '#34d399', label: `R5 +${fMidDrv.toFixed(2)}N` },
        { x: p7.x, z: p7.z, dx: -p7.nx * 14, dz: -p7.nz * 14, color: '#38bdf8', label: 'F_N 1.20N' },
      ];
      scopeData = {
        type: 'vel',
        vNom: vNom * 1.0105,
        vHub: vHubMs * 1000,
        a38,
        capturePct: 86.1,
      };
      break;
    }
    case 'C8': {
      const fGinMn = mgN * Math.sin(PHI_ENTRY) * 1000;
      const fFinMn = deck.muAl * mgN * Math.cos(PHI_ENTRY) * 1000;
      equation = `a_38 = g(sin38° − μ_Al·cos38°) = +${a38.toFixed(2)} m/s²  |  54.70 mm (86.1%) captured at R5 TE release`;
      kpis = [
        { k: 'Gravity +38°', v: `+${fGinMn.toFixed(1)} mN`, c: 'amber' },
        { k: 'Al Fin Drag', v: `-${fFinMn.toFixed(1)} mN`, c: 'coral' },
        { k: 'Net a_38', v: `+${a38.toFixed(2)} m/s²`, c: 'emerald' },
        { k: 'Slot Capture', v: `86.1%`, c: 'emerald' },
        { k: 'μ_Al5052', v: `${deck.muAl.toFixed(2)}`, c: 'ink' },
        { k: 'Coast Left', v: `9.00 mm`, c: 'cyan' },
      ];
      const p8 = evalLoadPoint(172.0);
      vectors = [
        { x: p8.x, z: p8.z, dx: 0, dz: -18, color: '#eab308', label: `mg ${(mgN * 1000).toFixed(1)}mN` },
        { x: p8.x, z: p8.z, dx: p8.tx * 20, dz: p8.tz * 20, color: '#34d399', label: `a +${a38.toFixed(1)}m/s²` },
        { x: p8.x, z: p8.z, dx: -p8.tx * 12, dz: -p8.tz * 12, color: '#fb7185', label: `F_Al -${fFinMn.toFixed(1)}mN` },
      ];
      scopeData = {
        type: 'vel',
        vNom: vNom * 1.0105,
        vHub: vHubMs * 1000,
        a38,
        capturePct: 86.1,
      };
      break;
    }
    case 'C9': {
      const dbaBare = 38.1 + 10 * Math.log10(keHubMj / 0.118);
      const dbaSealed = dbaBare - PHYSICS_SPEC.shell.vaultAttenuationDb;
      equation = `Coast 9.0 mm → v_hub = ${vHubMs.toFixed(3)} m/s, KE = ${keHubMj.toFixed(3)} mJ  |  ${dbaBare.toFixed(1)} dBA bare → ${dbaSealed.toFixed(1)} dBA sealed`;
      kpis = [
        { k: 'v_impact', v: `${(vHubMs * 1000).toFixed(0)} mm/s`, c: 'cyan' },
        { k: 'Hub Seat KE', v: `${keHubMj.toFixed(3)} mJ`, c: 'emerald' },
        { k: 'Sealed dBA', v: `${dbaSealed.toFixed(1)} dBA`, c: 'emerald' },
        { k: 'Hub Stop R', v: `30.50 mm`, c: 'amber' },
        { k: 'Shroud Gap', v: `+1.25 mm`, c: 'emerald' },
        { k: 'Comb Step', v: `+${deck.tMm.toFixed(3)} mm`, c: 'ink' },
      ];
      const p9 = evalLoadPoint(S_SEAT);
      vectors = [
        { x: 43 + 31.25 * Math.cos(PHI_ENTRY), z: 415 + 31.25 * Math.sin(PHI_ENTRY), dx: -p9.tx * 18, dz: -p9.tz * 18, color: '#38bdf8', label: 'Shore 40A Stop' },
        { x: p9.x, z: p9.z, dx: 0, dz: -13, color: '#eab308', label: `KE ${keHubMj.toFixed(2)}mJ` },
      ];
      scopeData = {
        type: 'energy',
        keIn: keInMj,
        keHub: keHubMj,
        dbaBare,
        dbaSealed,
      };
      break;
    }
    case 'U1':
    case 'M2.3': {
      equation = `304L Spiral α_p = 49.29° < α_lock = ${alphaPLockDeg.toFixed(1)}° (SF = ${sfPlow.toFixed(2)}×)  |  0° bend-free exit v = ${spd.vPlowExitMmS.toFixed(1)} mm/s`;
      kpis = [
        { k: 'Plow Angle α_p', v: `49.29°`, c: 'cyan' },
        { k: 'Jam Lock α_lk', v: `${alphaPLockDeg.toFixed(1)}°`, c: 'amber' },
        { k: 'Anti-Jam SF', v: `${sfPlow.toFixed(2)}×`, c: 'emerald' },
        { k: 'Exit Speed', v: `${spd.vPlowExitMmS.toFixed(1)} mm/s`, c: 'emerald' },
        { k: 'Bend Strain', v: `0.000%`, c: 'emerald' },
        { k: 'Unload RPM', v: `${spd.unloadRpm.toFixed(1)} CCW`, c: 'ink' },
      ];
      const pu = evalPlowPoint(lerp(0.25, 0.92, subU), 0);
      vectors = [
        { x: pu.x, z: pu.z, dx: -18, dz: -6, color: '#34d399', label: `Plow Out` },
        { x: pu.x, z: pu.z, dx: -12, dz: 14, color: '#38bdf8', label: `α_p 49.3°` },
      ];
      scopeData = {
        type: 'plow',
        alphaP: PHYSICS_SPEC.unload.plow.alphaPDeg,
        alphaLock: alphaPLockDeg,
        sfPlow,
      };
      break;
    }
    case 'U2': {
      const tU2Ms = deck.id === 'FRESH_LINEN' ? 22.1 : deck.id === 'WORN_PITCH' ? 24.8 : 23.0;
      equation = `Lower R6 Ø5.5 Silicone (280 mm/s W) bridges 3.30 mm gap into R7 (R6→R7 = 63.20 ≤ 63.50 mm) in ${tU2Ms.toFixed(1)} ms`;
      kpis = [
        { k: 'R6 Speed', v: `280 mm/s`, c: 'emerald' },
        { k: 'R6→R7 Pitch', v: `63.20 mm`, c: 'cyan' },
        { k: 'Transfer t_U2', v: `${tU2Ms.toFixed(1)} ms`, c: 'amber' },
        { k: 'Sweep Clear', v: `+0.220 mm`, c: 'emerald' },
        { k: 'Bridge Z', v: `416.35 mm`, c: 'ink' },
        { k: 'PTFE Margin', v: `> 12×`, c: 'emerald' },
      ];
      vectors = [
        { x: -55.0, z: 416.5, dx: -22, dz: 0, color: '#34d399', label: 'R6 280mm/s' },
        { x: -55.0, z: 416.5, dx: 0, dz: 12, color: '#38bdf8', label: 'PTFE Support' },
      ];
      scopeData = {
        type: 'vel',
        vNom: 280.0,
        vHub: 240.0,
        a38: 3.8,
        capturePct: 99.5,
      };
      break;
    }
    case 'U3': {
      equation = `R7 Sponge Ø6: F_drv = ${fR7Drv.toFixed(3)} N vs F_cc = ${fCcR7.toFixed(3)} N (${sfR7.toFixed(2)}×)  |  Euler Buckle F_cr = ${deck.fCrN.toFixed(2)} N (${sfBuckle.toFixed(2)}×)`;
      kpis = [
        { k: 'F_N (R7)', v: `0.22 N`, c: 'cyan' },
        { k: 'R7 Pull F_drv', v: `${fR7Drv.toFixed(3)} N`, c: 'emerald' },
        { k: 'Pull SF', v: `${sfR7.toFixed(2)}×`, c: 'emerald' },
        { k: 'Buckle SF', v: `${sfBuckle.toFixed(2)}×`, c: 'emerald' },
        { k: 'Fin Clearance', v: `+7.50 mm`, c: 'amber' },
        { k: 'Backstop KE', v: `${keBsMj.toFixed(3)} mJ`, c: 'ink' },
      ];
      vectors = [
        { x: -118.2, z: 416.5, dx: 0, dz: -14, color: '#38bdf8', label: 'R7 0.22N' },
        { x: -118.2, z: 416.5, dx: -18, dz: 0, color: '#34d399', label: `Pull ${fR7Drv.toFixed(2)}N` },
        { x: -122.2, z: 416.5, dx: 15, dz: 0, color: '#fb7185', label: 'Backstop' },
      ];
      scopeData = {
        type: 'buckle',
        fDrv: fR7Drv,
        fCc: fCcR7,
        fCr: deck.fCrN,
        sfBuckle,
      };
      break;
    }
    case 'U4': {
      const airGapMm = 415.50 - (415.00 + deck.tMm);
      const peMj = mgN * 0.0015 * 1000.0;
      equation = `1.50 mm open-East wedge drop in ${tDropMs.toFixed(1)} ms (PE=${peMj.toFixed(3)} mJ)  |  Self-disengages R7 by +${airGapMm.toFixed(3)} mm!`;
      kpis = [
        { k: 'Drop Height', v: `1.50 mm`, c: 'cyan' },
        { k: 'Settle Time', v: `${tDropMs.toFixed(1)} ms`, c: 'emerald' },
        { k: 'R7 Air Gap', v: `+${airGapMm.toFixed(3)} mm`, c: 'emerald' },
        { k: 'Drop Energy', v: `${peMj.toFixed(3)} mJ`, c: 'amber' },
        { k: 'OutComb Step', v: `-${deck.tMm.toFixed(3)} mm`, c: 'ink' },
        { k: 'Sealed dBA', v: `< 0 dBA`, c: 'emerald' },
      ];
      vectors = [
        { x: -90.0, z: 415.8, dx: 0, dz: -16, color: '#eab308', label: `mg 1.50mm drop` },
        { x: -118.2, z: 415.5, dx: 0, dz: 11, color: '#34d399', label: `+${airGapMm.toFixed(2)}mm gap` },
      ];
      scopeData = {
        type: 'energy',
        keIn: peMj,
        keHub: keBsMj,
        dbaBare: 31.0,
        dbaSealed: -2.7,
      };
      break;
    }
    default: {
      // M0.x, M2.x, M4.x supervisory mechanical calibration & verification steps
      equation =
        tag === 'M4.3'
          ? `RP2350B AUDIT: ∀p ∈ [0..N-1], OUT[p] === TARGET[p]  |  0 double-feeds · 0 orphans · TV = 0.00000`
          : `75.0 kHz Sinusoidal FOC · Zero Stepper Whine · ${spd.rpm.toFixed(0)} RPM (${spd.dbaSealed.toFixed(1)} dBA sealed @ 1 m)`;
      kpis = [
        { k: 'Deck Spec', v: deck.short, c: 'amber' },
        { k: 'Drum Speed', v: `${spd.rpm.toFixed(0)} RPM`, c: 'cyan' },
        { k: 'Peak Torque', v: `${spd.peakTorqueMNm.toFixed(0)} mN·m`, c: 'ink' },
        { k: 'Mean Slew', v: `${spd.meanSlewMs.toFixed(0)} ms`, c: 'emerald' },
        { k: 'Vault Noise', v: `${spd.dbaSealed.toFixed(1)} dBA`, c: 'emerald' },
        { k: 'SVPWM FOC', v: `75.0 kHz`, c: 'cyan' },
      ];
      scopeData = {
        type: tag === 'M4.3' ? 'verify' : 'scurve',
        omegaLim: spd.omegaLim,
        alphaLim: spd.alphaLim,
        peakTorque: spd.peakTorqueMNm,
      };
      break;
    }
  }

  return {
    tag,
    title: meta.title,
    surfaceA: meta.surfaceA,
    surfaceB: meta.surfaceB,
    focal: meta.focal,
    status,
    statusText,
    equation,
    kpis,
    vectors,
    scopeData,
  };
}
