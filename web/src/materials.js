import * as THREE from 'three';

export function buildMaterials(tex) {
  const oakSlab = new THREE.MeshPhysicalMaterial({
    map: tex.oak.map,
    roughnessMap: tex.oak.roughnessMap,
    bumpMap: tex.oak.bumpMap,
    bumpScale: 0.00045,
    color: new THREE.Color('#ffffff'),
    metalness: 0.0,
    roughness: 0.62,
    clearcoat: 0.05,
    clearcoatRoughness: 0.58,
    envMapIntensity: 0.78,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const oakCap = new THREE.MeshPhysicalMaterial({
    map: tex.oak.map,
    roughnessMap: tex.oak.roughnessMap,
    bumpMap: tex.oak.bumpMap,
    bumpScale: 0.00045,
    color: new THREE.Color('#ffffff'),
    metalness: 0.0,
    roughness: 0.60,
    clearcoat: 0.05,
    clearcoatRoughness: 0.58,
    envMapIntensity: 0.78,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  });

  const oakStaveBack = new THREE.MeshPhysicalMaterial({
    map: tex.flutedOak.map,
    bumpMap: tex.flutedOak.bumpMap,
    bumpScale: 0.001,
    metalness: 0.0,
    roughness: 0.46,
    clearcoat: 0.10,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.85,
  });

  const oakStaveCutaway = oakStaveBack.clone();
  const oakStaveDoor = oakStaveBack.clone();

  const oakToeRing = new THREE.MeshPhysicalMaterial({
    map: tex.flutedOak.map,
    bumpMap: tex.flutedOak.bumpMap,
    bumpScale: 0.0008,
    metalness: 0.0,
    roughness: 0.44,
    clearcoat: 0.12,
    envMapIntensity: 0.85,
  });

  const bronze = new THREE.MeshStandardMaterial({
    map: tex.bronze.map,
    roughnessMap: tex.bronze.roughnessMap,
    bumpMap: tex.bronze.bumpMap,
    bumpScale: 0.00025,
    metalness: 0.86,
    roughness: 0.30,
    envMapIntensity: 1.4,
  });

  const makeAmberGlow = () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5a4326'),
      emissive: new THREE.Color('#ff9f38'),
      emissiveIntensity: 0.0,
      metalness: 0.15,
      roughness: 0.25,
      toneMapped: false,
    });

  const steelSpine = new THREE.MeshStandardMaterial({
    map: tex.steel.map,
    roughnessMap: tex.steel.roughnessMap,
    color: new THREE.Color('#b8c4d4'),
    metalness: 0.66,
    roughness: 0.40,
    envMapIntensity: 1.25,
  });

  const steelArmShell = new THREE.MeshStandardMaterial({
    map: tex.steel.map,
    roughnessMap: tex.steel.roughnessMap,
    color: new THREE.Color('#aebbc9'),
    metalness: 0.64,
    roughness: 0.42,
    envMapIntensity: 1.2,
  });

  const steelArmLid = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#647890'),
    metalness: 0.50,
    roughness: 0.34,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  });

  const cartridgeShroud = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#27211d'),
    metalness: 0.35,
    roughness: 0.56,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const darkAnodized = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22272f'),
    metalness: 0.58,
    roughness: 0.36,
    envMapIntensity: 1.15,
  });

  const nickelMagnet = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6ebf2'),
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 1.75,
  });

  const invisibleHitTarget = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    colorWrite: false,
  });

  const makeAdditiveRingMat = (hex) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

  const hoverRing = {};
  const clickRipple = {};
  const deckGlowShell = {};
  for (const id of ['NE', 'NW', 'SW', 'SE']) {
    hoverRing[id] = makeAdditiveRingMat('#ffc97a');
    clickRipple[id] = makeAdditiveRingMat('#ffe2ad');
    deckGlowShell[id] = makeAdditiveRingMat('#ffe8bd');
  }

  const ss304 = new THREE.MeshStandardMaterial({
    map: tex.stainless.map,
    roughnessMap: tex.stainless.roughnessMap,
    bumpMap: tex.stainless.bumpMap,
    bumpScale: 0.00018,
    metalness: 0.90,
    roughness: 0.24,
    envMapIntensity: 1.5,
  });

  const ss304Cutaway = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cbd5e1'),
    metalness: 0.72,
    roughness: 0.24,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  });

  const woolBaize = new THREE.MeshPhysicalMaterial({
    map: tex.baize.map,
    bumpMap: tex.baize.bumpMap,
    bumpScale: 0.0014,
    metalness: 0.0,
    roughness: 0.94,
    sheen: 0.45,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color('#4a505a'),
  });

  const feltAcoustic = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272b30'),
    metalness: 0.0,
    roughness: 0.96,
  });

  const melamineLiner = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#30353d'),
    metalness: 0.0,
    roughness: 0.92,
  });

  const drumHub = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#262b33'),
    metalness: 0.16,
    roughness: 0.58,
  });

  const drumFins = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e8f0'),
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const copperStator = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c86d35'),
    metalness: 0.92,
    roughness: 0.26,
    envMapIntensity: 1.65,
  });

  const ptfeShroud = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f3f1ea'),
    metalness: 0.0,
    roughness: 0.34,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const ricohPick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2563eb'),
    metalness: 0.05,
    roughness: 0.72,
  });

  const ricohBrake = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d97706'),
    metalness: 0.05,
    roughness: 0.74,
  });

  const murataBody = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#10b981'),
    metalness: 0.28,
    roughness: 0.36,
  });

  const murataBeam = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#34d399'),
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const siliconeAmber = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e58e26'),
    metalness: 0.0,
    roughness: 0.42,
    transparent: true,
    opacity: 0.86,
  });

  const drainTube = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6d3cd'),
    metalness: 0.0,
    roughness: 0.22,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const batteryCase = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2229'),
    metalness: 0.18,
    roughness: 0.50,
  });

  const batteryTop = new THREE.MeshStandardMaterial({
    map: tex.batteryLabel,
    metalness: 0.12,
    roughness: 0.46,
  });

  const pcbGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#123326'),
    metalness: 0.14,
    roughness: 0.38,
  });

  const goldPin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2b84a'),
    metalness: 0.94,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const interlockLed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22c55e'),
    emissive: new THREE.Color('#22c55e'),
    emissiveIntensity: 2.2,
    toneMapped: false,
  });

  const beltRubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1b1d20'),
    metalness: 0.05,
    roughness: 0.88,
  });

  const cardEdge = new THREE.MeshStandardMaterial({
    map: tex.cardEdge,
    color: new THREE.Color('#faf8f2'),
    metalness: 0.0,
    roughness: 0.72,
  });

  const cardFace = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f9f7f2'),
    metalness: 0.0,
    roughness: 0.65,
  });

  const cardBacks = {};
  for (const id of ['SE', 'NE', 'NW', 'SW']) {
    cardBacks[id] = new THREE.MeshStandardMaterial({
      map: tex.cardBacks[id],
      metalness: 0.0,
      roughness: 0.52,
    });
  }

  // Room & Chairs
  const lvpFloor = new THREE.MeshStandardMaterial({
    map: tex.lvp.map,
    roughnessMap: tex.lvp.roughnessMap,
    bumpMap: tex.lvp.bumpMap,
    bumpScale: 0.0008,
    metalness: 0.0,
    roughness: 0.58,
    envMapIntensity: 0.55,
  });

  const wallGreige = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#80736a'),
    metalness: 0.0,
    roughness: 0.90,
    side: THREE.FrontSide,
  });

  const baseboardOak = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d1e17'),
    metalness: 0.0,
    roughness: 0.48,
  });

  const whiteTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e2db'),
    metalness: 0.0,
    roughness: 0.62,
  });

  const patioGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#18222d'),
    metalness: 0.12,
    roughness: 0.08,
    reflectivity: 0.9,
    envMapIntensity: 1.2,
  });

  const quartzTop = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcd7cf'),
    metalness: 0.02,
    roughness: 0.30,
    envMapIntensity: 0.85,
  });

  const chairFrame = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#322119'),
    metalness: 0.0,
    roughness: 0.42,
    clearcoat: 0.12,
  });

  const chairCushion = new THREE.MeshStandardMaterial({
    map: tex.linen.map,
    bumpMap: tex.linen.bumpMap,
    bumpScale: 0.001,
    metalness: 0.0,
    roughness: 0.90,
  });

  const eastChairFrame = chairFrame.clone();
  const eastChairCushion = chairCushion.clone();

  // Independent material pairs for all 4 cardinal chairs (enables own-chair auto-ghosting in Seated POV!)
  const cardinalChairMats = {
    0: { frame: eastChairFrame, cushion: eastChairCushion },
    90: { frame: chairFrame.clone(), cushion: chairCushion.clone() },
    180: { frame: chairFrame.clone(), cushion: chairCushion.clone() },
    270: { frame: chairFrame.clone(), cushion: chairCushion.clone() },
  };

  const chandelierBronze = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b322b'),
    metalness: 0.82,
    roughness: 0.35,
  });

  const chandelierBulb = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff2d6'),
    emissive: new THREE.Color('#ffd391'),
    emissiveIntensity: 2.0,
    toneMapped: false,
  });

  const slabEdgeLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#c8a272'),
    transparent: true,
    opacity: 0.0,
  });

  return {
    oakSlab,
    oakCap,
    oakStaveBack,
    oakStaveCutaway,
    oakStaveDoor,
    oakToeRing,
    bronze,
    amberGlow: {
      NE: makeAmberGlow(),
      NW: makeAmberGlow(),
      SW: makeAmberGlow(),
      SE: makeAmberGlow(),
    },
    steelSpine,
    steelArmShell,
    steelArmLid,
    cartridgeShroud,
    darkAnodized,
    nickelMagnet,
    invisibleHitTarget,
    hoverRing,
    clickRipple,
    deckGlowShell,
    ss304,
    ss304Cutaway,
    woolBaize,
    feltAcoustic,
    melamineLiner,
    drumHub,
    drumFins,
    copperStator,
    ptfeShroud,
    ricohPick,
    ricohBrake,
    murataBody,
    murataBeam,
    siliconeAmber,
    drainTube,
    batteryCase,
    batteryTop,
    pcbGreen,
    goldPin,
    interlockLed,
    beltRubber,
    cardEdge,
    cardFace,
    cardBacks,
    lvpFloor,
    wallGreige,
    baseboardOak,
    whiteTrim,
    patioGlass,
    quartzTop,
    chairFrame,
    chairCushion,
    eastChairFrame,
    eastChairCushion,
    cardinalChairMats,
    chandelierBronze,
    chandelierBulb,
    slabEdgeLine,
  };
}
