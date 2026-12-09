import rawSpec from '../../specs/four_corner_subway.json';

export const SPEC = rawSpec;

export const DEG = Math.PI / 180;
export const Z_TOP = SPEC.z_stack_mm.tabletop_slab[1]; // 749.30 mm
export const Z_SLAB_BOT = SPEC.z_stack_mm.tabletop_slab[0]; // 704.85 mm
export const SLAB_T = SPEC.tabletop_slab.thickness_mm; // 44.45 mm
export const A_SE = SPEC.tabletop_slab.superellipse.a_mm; // 685.80 mm
export const N_SE = SPEC.tabletop_slab.superellipse.n; // 2.8
export const R_STATION = SPEC.corner_portals_4x.r_station_mm; // 485.0 mm

export function engToThree(x, y, z) {
  return [x * 0.001, z * 0.001, -y * 0.001];
}

export function superellipseRadius(theta, a = A_SE, n = N_SE) {
  const c = Math.pow(Math.abs(Math.cos(theta)), n);
  const s = Math.pow(Math.abs(Math.sin(theta)), n);
  return a / Math.pow(c + s, 1 / n);
}

export function smoothstep(edge0, edge1, x) {
  if (edge1 === edge0) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function cubicInOut(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
