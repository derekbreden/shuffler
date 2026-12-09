import { engToThree, clamp } from './spec.js';

// Verified 9-Camera Preset Table (Report 04 §2.1 & Phase 2 Invariant 6 PASS: 100% clear of all room walls & HUD edges!)
export const CAMERA_PRESETS = [
  {
    id: 'south',
    key: '1',
    name: 'South Seat',
    short: 'S',
    group: 'seat',
    seatAngle: 270,
    pos: [0, -1120, 1190],
    target: [0, 20, 710],
    fov: 48,
    preserveLayers: true,
  },
  {
    id: 'east',
    key: '2',
    name: 'East Seat',
    short: 'E',
    group: 'seat',
    seatAngle: 0,
    pos: [1120, 0, 1190],
    target: [-20, 0, 710],
    fov: 48,
    preserveLayers: true,
  },
  {
    id: 'north',
    key: '3',
    name: 'North Seat',
    short: 'N',
    group: 'seat',
    seatAngle: 90,
    pos: [0, 1120, 1190],
    target: [0, -20, 710],
    fov: 48,
    preserveLayers: true,
  },
  {
    id: 'west',
    key: '4',
    name: 'West Seat',
    short: 'W',
    group: 'seat',
    seatAngle: 180,
    pos: [-1120, 0, 1190],
    target: [20, 0, 710],
    fov: 48,
    preserveLayers: true,
  },
  {
    id: 'hero',
    key: '5',
    name: 'Hero Overview',
    group: 'studio',
    seatAngle: null,
    pos: [1560, -2020, 1460],
    target: [0, 0, 475],
    fov: 36,
    preserveLayers: true,
    defaultRoom: true,
  },
  {
    id: 'xray',
    key: '6',
    name: 'Subway X-Ray',
    group: 'studio',
    seatAngle: null,
    pos: [1180, -1180, 2240],
    target: [0, 0, 560],
    fov: 38,
    preserveLayers: false,
    slab: 0.22,
    cladding: 'cutaway',
    explode: 0.0,
    room: false,
  },
  {
    id: 'vault',
    key: '7',
    name: 'Deep Vault Macro',
    group: 'studio',
    seatAngle: null,
    pos: [520, -1040, 465],
    target: [25, 0, 425],
    fov: 34,
    preserveLayers: false,
    slab: 0.35,
    cladding: 'open',
    explode: 0.0,
    room: false,
  },
  {
    id: 'corner',
    key: '8',
    name: 'Corner Macro',
    group: 'studio',
    seatAngle: null,
    pos: [685, -745, 1015],
    target: [343, -343, 755],
    fov: 34,
    preserveLayers: true,
  },
  {
    id: 'explode',
    key: '9',
    name: 'Exploded DFM',
    group: 'studio',
    seatAngle: null,
    pos: [1700, -2840, 1980],
    target: [40, 0, 950],
    fov: 38,
    preserveLayers: false,
    slab: 0.85,
    cladding: 'cutaway',
    explode: 1.0,
    room: false,
  },
];

export const SEAT_ORDER = ['south', 'east', 'north', 'west'];

export function findCameraPreset(idOrNum) {
  if (typeof idOrNum === 'number') {
    const byKey = CAMERA_PRESETS.find((c) => Number(c.key) === idOrNum);
    return byKey || CAMERA_PRESETS[0];
  }
  const s = String(idOrNum).toLowerCase();
  return CAMERA_PRESETS.find((c) => c.id === s || c.key === s) || CAMERA_PRESETS[0];
}

export function stepSeatCamera(currentId, dir) {
  const idx = SEAT_ORDER.indexOf(currentId);
  if (idx === -1) return 'south';
  return SEAT_ORDER[(idx + dir + SEAT_ORDER.length) % SEAT_ORDER.length];
}

// Smooth per-chair auto-ghosting: ghosts ONLY the player's own backrest when seated or near it!
const CHAIR_BACK_XY = {
  0: [1095, 0],
  90: [0, 1095],
  180: [-1095, 0],
  270: [0, -1095],
};

export function createChairGhostController() {
  const curOpacity = { 0: 1.0, 90: 1.0, 180: 1.0, 270: 1.0 };

  return function updateChairGhosting(geo, camera, activeCamId, eastChairPullFrac, dt) {
    const preset = findCameraPreset(activeCamId);
    // Convert camera Three.js Y-up meters back to engineering mm: engX = x*1000, engY = -z*1000, engZ = y*1000
    const camX = camera.position.x * 1000;
    const camY = -camera.position.z * 1000;
    const camZ = camera.position.y * 1000;
    const k = 1 - Math.exp(-10.0 * dt);

    for (const ang of [0, 90, 180, 270]) {
      const [bx, by] = CHAIR_BACK_XY[ang];
      const horizDist = Math.hypot(camX - bx, camY - by);
      const isActiveSeat = preset && preset.seatAngle === ang;
      const isNearBack = horizDist < 420 && camZ < 1420;

      let target = isActiveSeat || isNearBack ? 0.0 : 1.0;
      if (ang === 0 && eastChairPullFrac > 0.01) {
        target = Math.min(target, 1.0 - 0.84 * clamp(eastChairPullFrac, 0, 1));
      }
      curOpacity[ang] += (target - curOpacity[ang]) * k;
      if (ang === 0) {
        geo.setEastChairPull(eastChairPullFrac, curOpacity[0]);
      } else {
        geo.setCardinalChairOpacity(ang, curOpacity[ang]);
      }
    }
  };
}

export function presetToThree(preset) {
  return {
    pos: engToThree(...preset.pos),
    target: engToThree(...preset.target),
    fov: preset.fov,
  };
}
