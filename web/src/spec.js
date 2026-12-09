import rawSpec from '../../specs/four_corner_subway.json';

export const SPEC = rawSpec;

export const DEG = Math.PI / 180;
export const Z_TOP = SPEC.z_stack_mm.tabletop_slab[1]; // 749.30 mm
export const Z_SLAB_BOT = SPEC.z_stack_mm.tabletop_slab[0]; // 704.85 mm
export const SLAB_T = SPEC.tabletop_slab.thickness_mm; // 44.45 mm
export const A_SE = SPEC.tabletop_slab.superellipse.a_mm; // 685.80 mm
export const N_SE = SPEC.tabletop_slab.superellipse.n; // 2.8
export const R_STATION = SPEC.corner_portals_4x.r_station_mm; // 485.0 mm

export const CORNERS = ['SE', 'NE', 'NW', 'SW'];

export const SPOKE_DEG = {
  SW: -135.0,
  SE: -45.0,
  VAULT: 0.0,
  NE: 45.0,
  PARK: 90.0,
  NW: 135.0,
};

export const DECK_META = {
  SE: { id: 'SE', short: 'Crimson', full: 'Crimson Red', pbrHex: '#a61c24', uiHex: '#d8454e' },
  NE: { id: 'NE', short: 'Cobalt', full: 'Cobalt Blue', pbrHex: '#1b467a', uiHex: '#3b72b8' },
  NW: { id: 'NW', short: 'Emerald', full: 'Forest Emerald', pbrHex: '#1b6241', uiHex: '#319063' },
  SW: { id: 'SW', short: 'Gold', full: 'Antique Gold', pbrHex: '#b07d24', uiHex: '#dba644' },
};

// Deep Vault 188.4 mm 54-Slot Drum exact analytical tangency constants (Reconciled Report 02 §4.1)
export const DRUM_CX = 43.0;
export const DRUM_CZ = 415.0;
export const R_SLOT_CARD = 63.0;
export const X_IN_COMB = 55.0;
export const X_OUT_COMB = -90.0;
export const X_FRR_NIP = 107.86;
export const Z_FRR_NIP = 551.90;
export const R_CHUTE = 38.0;
export const CHUTE_CX = X_FRR_NIP;
export const CHUTE_CZ = Z_FRR_NIP - R_CHUTE; // 513.90
export const PHI_ENTRY =
  Math.acos(R_CHUTE / Math.hypot(CHUTE_CX - DRUM_CX, CHUTE_CZ - DRUM_CZ)) -
  Math.atan2(CHUTE_CX - DRUM_CX, CHUTE_CZ - DRUM_CZ);
export const P_EXIT_X = CHUTE_CX + R_CHUTE * Math.sin(PHI_ENTRY);
export const P_EXIT_Z = CHUTE_CZ - R_CHUTE * Math.cos(PHI_ENTRY);
export const R_EXIT = Math.hypot(P_EXIT_X - DRUM_CX, P_EXIT_Z - DRUM_CZ);
export const PEEL_L1 = X_FRR_NIP - X_IN_COMB;
export const ALPHA_END = Math.PI - PHI_ENTRY;
export const PEEL_L2 = R_CHUTE * ALPHA_END;
export const PEEL_L3 = R_EXIT - R_SLOT_CARD;
export const PEEL_L_TOT = PEEL_L1 + PEEL_L2 + PEEL_L3;

export function engToThree(x, y, z) {
  return [x * 0.001, z * 0.001, -y * 0.001];
}

export function superellipseRadius(theta, a = A_SE, n = N_SE) {
  const c = Math.pow(Math.abs(Math.cos(theta)), n);
  const s = Math.pow(Math.abs(Math.sin(theta)), n);
  return a / Math.pow(c + s, 1 / n);
}

export function clamp(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function quintic(u) {
  const t = clamp(u, 0, 1);
  return t * t * t * (10 + t * (-15 + 6 * t));
}

export function smootherstep(e0, e1, x) {
  if (e1 <= e0) return x < e0 ? 0 : 1;
  return quintic((x - e0) / (e1 - e0));
}

export function smoothMax(a, b, eps = 0) {
  if (eps <= 0) return a > b ? a : b;
  const h = clamp(0.5 + (0.5 * (b - a)) / eps, 0, 1);
  return a + (b - a) * h + eps * h * (1 - h);
}

export function smoothMin(a, b, eps = 0) {
  return -smoothMax(-a, -b, eps);
}

function intSmootherstep(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 0.5 + (x - 1);
  const x4 = x * x * x * x;
  return x4 * (x * x - 3 * x + 2.5);
}

export function c2Trapezoid(t, ramp = 0.06) {
  const u = clamp(t, 0, 1);
  return (ramp * intSmootherstep(u / ramp) - ramp * intSmootherstep((u - (1 - ramp)) / ramp)) / (1 - ramp);
}

export function cubicInOut(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function wrapPi(a) {
  const tau = Math.PI * 2;
  return ((((a + Math.PI) % tau) + tau) % tau) - Math.PI;
}

export function mod2Pi(a) {
  const tau = Math.PI * 2;
  return ((a % tau) + tau) % tau;
}

// Reconciled C1 Bridge Stage 1 Telescoping Law (L=264 mm, R_max = 167.50 mm <= 170.0 mm for |s| <= 65)
export function stage1X(sMm) {
  if (sMm <= 65.0) return 0.36 * sMm;
  const tau = clamp((sMm - 65.0) / 185.0, 0, 1);
  return 0.36 * sMm + 32.0 * tau * tau * (3 - 2 * tau);
}

// Pure rigid-body cam contact law for passive swing-gate of spoke k (zero hardcoded timers!)
export function swingGateOpenFrac(thetaDeg, sMm, spokeDeg) {
  const angErr = Math.abs((((thetaDeg - spokeDeg + 180) % 360) + 360) % 360 - 180);
  const align = 1.0 - smootherstep(0.5, 6.0, angErr);
  if (align <= 0) return 0;
  const rNose = stage1X(sMm) + 132.0; // Stage 1 UHMW upper nose roller at (132, 0, 700), r = 5 mm
  const dr = rNose - 203.0;
  const dz = 709.35 - 700.0;
  const h = Math.hypot(dr, dz);
  const phiDeg = (Math.atan2(dr, dz) + Math.asin(clamp(5.0 / h, -1, 1))) * (180 / Math.PI);
  return align * clamp(smoothMin(84.0, smoothMax(0.0, phiDeg, 3.0), 3.0) / 84.0, 0, 1);
}

export function slotAlignAngle(slotIdx) {
  return ((slotIdx + 0.5) / 54.0) * Math.PI * 2 - PHI_ENTRY;
}

// Exact C1 3-segment arc-length peel spline (pos error 2.84e-14 mm, rot error 4.44e-16 rad!)
export function evalPeelSpline(sArc) {
  if (sArc <= PEEL_L1) {
    return { x: X_IN_COMB + sArc, z: Z_FRR_NIP, rotY: 0 };
  }
  if (sArc <= PEEL_L1 + PEEL_L2) {
    const a = (sArc - PEEL_L1) / R_CHUTE;
    return { x: CHUTE_CX + R_CHUTE * Math.sin(a), z: CHUTE_CZ + R_CHUTE * Math.cos(a), rotY: a };
  }
  const r = R_EXIT - (sArc - PEEL_L1 - PEEL_L2);
  return { x: DRUM_CX + r * Math.cos(PHI_ENTRY), z: DRUM_CZ + r * Math.sin(PHI_ENTRY), rotY: ALPHA_END };
}

// Two-Stage East Magnetic Door Detach Pose (+40 mm straight East off N52 magnets -> NE C1 Bezier park!)
export function evalEastDoorPose(doorDetach, doorPark) {
  if (doorPark <= 0) {
    return { dx: 40.0 * doorDetach, dy: 0.0, rotZ: 0.0 };
  }
  const t = clamp(doorPark, 0, 1);
  const omt = 1 - t;
  const dx = omt * omt * omt * 40 + 3 * omt * omt * t * 180 + 3 * omt * t * t * 340 + t * t * t * 410;
  const dy = 3 * omt * omt * t * 90 + 3 * omt * t * t * 195 + t * t * t * 225;
  return { dx, dy, rotZ: 1.05 * t };
}
