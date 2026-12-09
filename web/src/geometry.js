import * as THREE from 'three';
import { SPEC, DEG, Z_TOP, Z_SLAB_BOT, A_SE, N_SE, R_STATION, superellipseRadius, lerp } from './spec.js';

function makeRoundedRectPath(w, h, r, cx = 0, cy = 0, rotRad = 0, ccw = true) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rr = Math.min(r, hw * 0.9, hh * 0.9);
  const segs = 6;
  const pts = [];
  const corners = [
    [hw - rr, hh - rr, 0, Math.PI * 0.5],
    [-hw + rr, hh - rr, Math.PI * 0.5, Math.PI],
    [-hw + rr, -hh + rr, Math.PI, Math.PI * 1.5],
    [hw - rr, -hh + rr, Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [ox, oy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]);
    }
  }
  if (!ccw) pts.reverse();
  const c = Math.cos(rotRad);
  const s = Math.sin(rotRad);
  const path = new THREE.Path();
  pts.forEach(([lx, ly], idx) => {
    const gx = cx + lx * c - ly * s;
    const gy = cy + lx * s + ly * c;
    if (idx === 0) path.moveTo(gx, gy);
    else path.lineTo(gx, gy);
  });
  path.closePath();
  return path;
}

function makeRoundedRectShape(w, h, r) {
  const path = makeRoundedRectPath(w, h, r, 0, 0, 0, true);
  const shape = new THREE.Shape(path.getPoints(1));
  return shape;
}

function applyPlanarOakUVs(geo, scale = 1520, offset = 760) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + offset) / scale;
    uv[i * 2 + 1] = (y + offset) / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function buildSuperellipseLoft(profileRings, segs = 128) {
  // profileRings: [{ a, z }, ...] in order from bottom to top
  const positions = [];
  const uvs = [];
  const indices = [];
  const nRings = profileRings.length;
  for (let r = 0; r < nRings; r++) {
    const { a, z } = profileRings[r];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const rad = superellipseRadius(th, a, N_SE);
      const x = rad * Math.cos(th);
      const y = rad * Math.sin(th);
      positions.push(x, y, z);
      uvs.push((x + 760) / 1520, (y + 760) / 1520);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < nRings - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = (r + 1) * stride + i;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSuperellipseFaceWithHoles(aOuter, zHeight, flipDown = false) {
  const segs = 128;
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const rad = superellipseRadius(th, aOuter, N_SE);
    const x = rad * Math.cos(th);
    const y = rad * Math.sin(th);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const apR = SPEC.corner_portals_4x.bezel_and_cap_mm.bezel_aperture_t_x_r[1]; // 100.8 radial
  const apT = SPEC.corner_portals_4x.bezel_and_cap_mm.bezel_aperture_t_x_r[0]; // 124.8 tangential
  for (const st of SPEC.corner_portals_4x.stations) {
    const rad = st.angle_deg * DEG;
    const cx = R_STATION * Math.cos(rad);
    const cy = R_STATION * Math.sin(rad);
    // Hole in clockwise order
    shape.holes.push(makeRoundedRectPath(apR, apT, 8, cx, cy, rad, false));
  }

  const geo = new THREE.ShapeGeometry(shape, 12);
  if (flipDown) {
    const idx = geo.index;
    for (let i = 0; i < idx.count; i += 3) {
      const tmp = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, tmp);
    }
    idx.needsUpdate = true;
  }
  geo.translate(0, 0, zHeight);
  applyPlanarOakUVs(geo);
  geo.computeVertexNormals();
  return geo;
}

function buildRegularOctagonShape(flatToFlat, rotateHalfStep = false) {
  // Flats on 0, 45, 90... => vertices at 22.5 + k*45 (rotateHalfStep=false)
  // Vertices on 0, 45, 90... => vertices at k*45 (rotateHalfStep=true)
  const rVert = (flatToFlat * 0.5) / Math.cos(Math.PI / 8);
  const start = rotateHalfStep ? 0 : Math.PI / 8;
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = start + (i * Math.PI) / 4;
    const x = rVert * Math.cos(a);
    const y = rVert * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildPlayingCardDeckMesh(mats, deckId, thicknessMm = 17.8) {
  // Local X = short edge 63.5 mm (radial), Local Y = long edge 88.9 mm (tangential), Local Z = 0..thicknessMm
  const wR = 63.5;
  const wT = 88.9;
  const shape = makeRoundedRectShape(wR, wT, 2.8);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessMm,
    bevelEnabled: false,
    curveSegments: 6,
  });

  // Normalize cap UVs so playing card back art fills exact card footprint cleanly!
  // ExtrudeGeometry uses group 0 = top/bottom caps, group 1 = side walls.
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const nz = Math.abs(norm.getZ(i));
    if (nz > 0.5) {
      // Card back texture is 512(W, long edge) x 366(H, short edge)
      const u = (pos.getY(i) + wT * 0.5) / wT;
      const v = (pos.getX(i) + wR * 0.5) / wR;
      uv.setXY(i, u, v);
    } else {
      // Side walls: vertical coordinate Z drives the 54 horizontal paper lines!
      const perim = (pos.getX(i) + pos.getY(i)) / 100;
      const v = pos.getZ(i) / Math.max(thicknessMm, 0.1);
      uv.setXY(i, perim, v);
    }
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(geo, [mats.cardBacks[deckId], mats.cardEdge]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  return mesh;
}

function buildSinglePlayingCardMesh(mats, deckId) {
  const geo = new THREE.BoxGeometry(63.5, 88.9, 0.34);
  const uvs = geo.attributes.uv;
  // Rotate top/bottom face UVs 90 deg so long-edge (Y) maps to texture width (U)
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts per face)
  for (const faceIdx of [4, 5]) {
    const base = faceIdx * 4;
    for (let k = 0; k < 4; k++) {
      const u = uvs.getX(base + k);
      const v = uvs.getY(base + k);
      uvs.setXY(base + k, v, 1 - u);
    }
  }
  uvs.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, [
    mats.cardFace,
    mats.cardFace,
    mats.cardFace,
    mats.cardFace,
    mats.cardBacks[deckId],
    mats.cardFace,
  ]);
  mesh.renderOrder = 2;
  return mesh;
}

function buildForkPalletGroup(mats) {
  const grp = new THREE.Group();
  // Exact spec tines: r in [[-34,-26], [-14,-7], [7,14], [26,34]], t in [-45.5, +45.5], spine t in [45.5, 49.5]
  const tineRanges = SPEC.subway_bridge_and_airlock.fork_pallet_4x.tines_r_ranges_mm;
  const steelH = 2.5;
  const baizeH = 1.0;

  for (const [r0, r1] of tineRanges) {
    const w = r1 - r0;
    const rc = (r0 + r1) * 0.5;
    const tine = new THREE.Mesh(new THREE.BoxGeometry(w, 91.0, steelH), mats.ss304);
    tine.position.set(rc, 0, steelH * 0.5);
    tine.castShadow = true;
    tine.receiveShadow = true;
    tine.renderOrder = 2;
    grp.add(tine);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 89.5, baizeH), mats.woolBaize);
    pad.position.set(rc, 0, steelH + baizeH * 0.5);
    pad.receiveShadow = true;
    pad.renderOrder = 2;
    grp.add(pad);
  }

  // Cross spine at t in [45.5, 49.5], r in [-34, +34]
  const spine = new THREE.Mesh(new THREE.BoxGeometry(68.0, 4.0, steelH + 0.5), mats.ss304);
  spine.position.set(0, 47.5, (steelH + 0.5) * 0.5);
  spine.castShadow = true;
  spine.renderOrder = 2;
  grp.add(spine);

  return grp;
}

function buildLadderBackChair(frameMat, cushionMat) {
  const g = new THREE.Group();
  // Facing +X when rotation.z = 0? Let's make chair face -X (toward center when placed at +X!)
  // Dimensions: width 495 mm (along Y), depth 533 mm (along X), seat Z=465 mm, back Z=965 mm
  const hw = 232;
  const hd = 240;
  const legR = 16;

  // Front legs (closer to table, -X)
  for (const sy of [-1, 1]) {
    const fLeg = new THREE.Mesh(new THREE.CylinderGeometry(legR, legR * 0.78, 450, 10), frameMat);
    fLeg.rotation.x = Math.PI * 0.5;
    fLeg.position.set(-hd + 24, sy * (hw - 24), 225);
    fLeg.castShadow = true;
    fLeg.receiveShadow = true;
    g.add(fLeg);

    // Tall rear stiles running smoothly up to Z = 965 mm with slight ergonomic recline
    const rLow = new THREE.Mesh(new THREE.CylinderGeometry(legR, legR * 0.82, 460, 10), frameMat);
    rLow.rotation.x = Math.PI * 0.5;
    rLow.position.set(hd - 24, sy * (hw - 26), 230);
    rLow.castShadow = true;
    g.add(rLow);

    const rHigh = new THREE.Mesh(new THREE.BoxGeometry(28, 30, 515), frameMat);
    rHigh.position.set(hd - 8, sy * (hw - 26), 710);
    rHigh.rotation.y = 0.06;
    rHigh.castShadow = true;
    g.add(rHigh);

    // Side stretchers
    const sideStr = new THREE.Mesh(new THREE.BoxGeometry(430, 18, 22), frameMat);
    sideStr.position.set(0, sy * (hw - 25), 145);
    g.add(sideStr);
  }

  // Front & rear cross stretchers
  const fStr = new THREE.Mesh(new THREE.BoxGeometry(18, 420, 22), frameMat);
  fStr.position.set(-hd + 24, 0, 165);
  g.add(fStr);
  const rStr = new THREE.Mesh(new THREE.BoxGeometry(18, 420, 22), frameMat);
  rStr.position.set(hd - 24, 0, 165);
  g.add(rStr);

  // Seat apron box
  const apron = new THREE.Mesh(new THREE.BoxGeometry(460, 456, 48), frameMat);
  apron.position.set(0, 0, 426);
  apron.castShadow = true;
  apron.receiveShadow = true;
  g.add(apron);

  // Plump oatmeal-beige linen cushion (Z = 448..490)
  const cushShape = makeRoundedRectShape(455, 460, 26);
  const cushGeo = new THREE.ExtrudeGeometry(cushShape, {
    depth: 30,
    bevelEnabled: true,
    bevelThickness: 12,
    bevelSize: 10,
    bevelSegments: 4,
  });
  const cush = new THREE.Mesh(cushGeo, cushionMat);
  cush.position.set(-4, 0, 446);
  cush.castShadow = true;
  cush.receiveShadow = true;
  g.add(cush);

  // 4 horizontal curved ladder-back slats (matching Derek's real dining chairs!)
  const slatZs = [585, 695, 805, 915];
  slatZs.forEach((sz, idx) => {
    const slatH = idx === 3 ? 64 : 48;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(18, 420, slatH), frameMat);
    slat.position.set(hd - 12 + idx * 7, 0, sz);
    slat.rotation.y = 0.06;
    slat.castShadow = true;
    g.add(slat);
  });

  return g;
}

export function buildSceneGeometry(scene, mats) {
  // Single engineering millimeter root -> Three.js Y-up meters!
  const worldRoot = new THREE.Group();
  worldRoot.rotation.x = -Math.PI / 2;
  worldRoot.scale.setScalar(0.001);
  scene.add(worldRoot);

  // 9 Upward-Only Exploded DFM Layers (L0..L8 from specs/four_corner_subway.json)
  const explodeLayers = {};
  for (const lSpec of SPEC.studio_3d.exploded_dfm_layers_mm) {
    const grp = new THREE.Group();
    grp.name = lSpec.id;
    worldRoot.add(grp);
    explodeLayers[lSpec.id] = { group: grp, spec: lSpec };
  }

  // =========================================================================
  // L0: 8x Ø88.9 mm (3.5") STEEL SPREADER CUPS + 3 mm WOOL FELT (Z=0..12.5)
  // =========================================================================
  const L0 = explodeLayers.L0.group;
  const glideR = SPEC.pedestal_and_structure.glides_8x.bolt_circle_od_mm * 0.5; // 387.5 mm
  const cupR = SPEC.pedestal_and_structure.glides_8x.spreader_cup_od_mm * 0.5; // 44.45 mm
  for (const ang of SPEC.pedestal_and_structure.glides_8x.angles_deg) {
    const rad = ang * DEG;
    const gx = glideR * Math.cos(rad);
    const gy = glideR * Math.sin(rad);

    const felt = new THREE.Mesh(new THREE.CylinderGeometry(cupR, cupR, 3.0, 24), mats.feltAcoustic);
    felt.rotation.x = Math.PI * 0.5;
    felt.position.set(gx, gy, 1.5);
    felt.receiveShadow = true;
    L0.add(felt);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(cupR * 0.94, cupR, 9.5, 24), mats.ss304);
    cup.rotation.x = Math.PI * 0.5;
    cup.position.set(gx, gy, 3.0 + 4.75);
    cup.castShadow = true;
    cup.receiveShadow = true;
    L0.add(cup);
  }

  // =========================================================================
  // L1: 32" (813 mm FF) 3/8" A36 OCTAGON BASEPLATE + 8x 1/4" GUSSETS + TOE RING
  // =========================================================================
  const L1 = explodeLayers.L1.group;
  const baseShape = buildRegularOctagonShape(813.0, true);
  const baseHole = new THREE.Path();
  baseHole.absarc(0, 0, 180.0, 0, Math.PI * 2, true);
  baseShape.holes.push(baseHole);
  const basePlateGeo = new THREE.ExtrudeGeometry(baseShape, { depth: 9.525, bevelEnabled: false });
  const basePlate = new THREE.Mesh(basePlateGeo, mats.steelSpine);
  basePlate.position.z = 12.5;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  L1.add(basePlate);

  // 8x 1/4" (6.35 mm) MIG-welded triangular gussets (r = 203..350 mm, Z = 22.025..111.0 -> 34.0)
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(203, 0);
  gussetShape.lineTo(350, 0);
  gussetShape.lineTo(350, 12);
  gussetShape.lineTo(203, 88.975);
  gussetShape.closePath();
  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, { depth: 6.35, bevelEnabled: false });
  gussetGeo.rotateX(Math.PI * 0.5);
  gussetGeo.translate(0, 3.175, 22.025);
  for (const ang of [0, 45, 90, 135, 180, 225, 270, 315]) {
    const gMesh = new THREE.Mesh(gussetGeo, mats.steelSpine);
    gMesh.rotation.z = ang * DEG;
    gMesh.castShadow = true;
    gMesh.receiveShadow = true;
    L1.add(gMesh);
  }

  // Beveled espresso hardwood toe-ring concealing baseplate edge (Z = 3..26 mm, OD 856 mm)
  const toeOuter = buildRegularOctagonShape(846.0, true);
  const toeInner = new THREE.Path();
  toeInner.absarc(0, 0, 232.0, 0, Math.PI * 2, true);
  toeOuter.holes.push(toeInner);
  const toeGeo = new THREE.ExtrudeGeometry(toeOuter, {
    depth: 19.0,
    bevelEnabled: true,
    bevelThickness: 2.0,
    bevelSize: 4.0,
    bevelSegments: 2,
  });
  const toeRing = new THREE.Mesh(toeGeo, mats.oakToeRing);
  toeRing.position.z = 5.0;
  toeRing.castShadow = true;
  toeRing.receiveShadow = true;
  L1.add(toeRing);

  // =========================================================================
  // L2: LOWER UTILITY BAY (Z=39..285 mm): 256Wh LiFePO4, M18 Sled, 500mL Bottle, RP2350B
  // =========================================================================
  const L2 = explodeLayers.L2.group;
  // Acoustic floor pan (Z = 22..39)
  const floorPan = new THREE.Mesh(new THREE.CylinderGeometry(182, 182, 17, 8), mats.melamineLiner);
  floorPan.rotation.x = Math.PI * 0.5;
  floorPan.rotation.y = Math.PI / 8;
  floorPan.position.z = 30.5;
  L2.add(floorPan);

  // 12.8V 20Ah (256Wh) LiFePO4 battery laid flat (Z = 39..116 mm)
  const battGeo = new THREE.BoxGeometry(205, 165, 77);
  const batt = new THREE.Mesh(battGeo, [
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryTop,
    mats.batteryCase,
  ]);
  batt.position.set(-48, 22, 39 + 38.5);
  batt.castShadow = true;
  L2.add(batt);

  // Battery terminal posts
  const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 14, 12), mats.cardBacks.SE);
  posTerm.rotation.x = Math.PI * 0.5;
  posTerm.position.set(28, 72, 120);
  L2.add(posTerm);
  const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 14, 12), mats.beltRubber);
  negTerm.rotation.x = Math.PI * 0.5;
  negTerm.position.set(28, 42, 120);
  L2.add(negTerm);

  // Keyed M18 / DeWalt Backup Battery Sled Bay (Z = 124..214 mm)
  const m18Sled = new THREE.Mesh(new THREE.BoxGeometry(102, 82, 58), mats.batteryCase);
  m18Sled.position.set(-72, 46, 158);
  L2.add(m18Sled);
  const xt60 = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 14), mats.siliconeAmber);
  xt60.position.set(-16, 46, 158);
  L2.add(xt60);

  // Brushed 304L 500 mL Spill Drip Bottle (Z = 39..164 mm) + Funnel Manifold (Z = 164..186)
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(39, 39, 125, 24), mats.ss304);
  bottle.rotation.x = Math.PI * 0.5;
  bottle.position.set(76, -78, 39 + 62.5);
  bottle.castShadow = true;
  L2.add(bottle);

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(48, 16, 26, 20), mats.ss304);
  funnel.rotation.x = Math.PI * 0.5;
  funnel.position.set(76, -78, 177);
  L2.add(funnel);

  // 4-corner translucent silicone drop tubes converging into funnel
  for (const ang of [45, 135, 225, 315]) {
    const r = ang * DEG;
    const p0 = new THREE.Vector3(172 * Math.cos(r), 172 * Math.sin(r), 275);
    const p1 = new THREE.Vector3(115 * Math.cos(r), 115 * Math.sin(r), 220);
    const p2 = new THREE.Vector3(76, -78, 184);
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 5.2, 8, false), mats.drainTube);
    L2.add(tube);
  }

  // Zero-Radio RP2350B Master PCB (Z = 140..240 mm) mounted on vertical inner wall
  const pcbGroup = new THREE.Group();
  pcbGroup.position.set(68, 72, 192);
  pcbGroup.rotation.z = -Math.PI * 0.25;
  const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(118, 4, 86), mats.pcbGreen);
  pcbGroup.add(pcbBoard);
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 14), mats.batteryCase);
  mcu.position.set(0, -3, 10);
  pcbGroup.add(mcu);
  for (let i = 0; i < 6; i++) {
    const drv = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10), mats.batteryCase);
    drv.position.set(-38 + i * 15, -3, -20);
    pcbGroup.add(drv);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 12), mats.goldPin);
    pad.position.set(-38 + i * 15, -2.2, -20);
    pcbGroup.add(pad);
  }
  L2.add(pcbGroup);

  // =========================================================================
  // L3: 406 mm FF OCTAGONAL WELDED STEEL SPINE (Z=22.025..704.85) + BULKHEAD
  // =========================================================================
  const L3 = explodeLayers.L3.group;
  const R_OCT_FLAT = 203.0;
  const OCT_FACE_W = 168.17;
  const SPINE_Z0 = 22.025;
  const SPINE_Z1 = 704.85;
  const SPINE_H = SPINE_Z1 - SPINE_Z0;
  const spineCutawayMeshes = [];

  for (let i = 0; i < 8; i++) {
    const ang = i * 45 * DEG;
    const faceGrp = new THREE.Group();
    faceGrp.rotation.z = ang;
    L3.add(faceGrp);

    if (i === 0) {
      // East face (+X): Real 244 x 543 mm service door cutout! Since one flat is 168.17 wide,
      // build top lintel (Z=588..704.85) & bottom sill (Z=22..45) cleanly leaving East wide open!
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, SPINE_Z1 - 588.0), mats.steelSpine);
      lintel.position.set(R_OCT_FLAT - 1.75, 0, (588.0 + SPINE_Z1) * 0.5);
      faceGrp.add(lintel);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, 45.0 - SPINE_Z0), mats.steelSpine);
      sill.position.set(R_OCT_FLAT - 1.75, 0, (SPINE_Z0 + 45.0) * 0.5);
      faceGrp.add(sill);

      // C-return structural doorframe jambs
      for (const sy of [-1, 1]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(38.0, 3.5, 543.0), mats.steelSpine);
        jamb.position.set(R_OCT_FLAT - 19.0, sy * 122.0, (45.0 + 588.0) * 0.5);
        faceGrp.add(jamb);
      }
    } else if (i === 7 || i === 6) {
      // SE (315 deg) & South (270 deg) faces: Cutaway-capable so Deep Vault & Drum sees straight into the 54-slot drum!
      const isDiag = i % 2 === 1;
      const topZ = isDiag ? 654.85 : SPINE_Z1;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, topZ - SPINE_Z0), mats.steelSpine.clone());
      wall.position.set(R_OCT_FLAT - 1.75, 0, (SPINE_Z0 + topZ) * 0.5);
      faceGrp.add(wall);
      spineCutawayMeshes.push(wall);
    } else {
      // Standard structural steel face + inner melamine acoustic liner (with arm opening above Z=654.85 on diagonals)
      const isDiag = i % 2 === 1;
      const topZ = isDiag ? 654.85 : SPINE_Z1;
      const h = topZ - SPINE_Z0;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, h), mats.steelSpine);
      wall.position.set(R_OCT_FLAT - 1.75, 0, SPINE_Z0 + h * 0.5);
      wall.castShadow = true;
      wall.receiveShadow = true;
      faceGrp.add(wall);

      const liner = new THREE.Mesh(new THREE.BoxGeometry(15.0, OCT_FACE_W - 14.0, Math.min(h, 560)), mats.melamineLiner);
      liner.position.set(R_OCT_FLAT - 11.5, 0, SPINE_Z0 + Math.min(h, 560) * 0.5 + 10);
      faceGrp.add(liner);
    }
  }

  // Vault floor bulkhead & drip shelf (Z = 285..295 mm)
  const bulkShape = buildRegularOctagonShape(394.0, false);
  const bulkGeo = new THREE.ExtrudeGeometry(bulkShape, { depth: 10.0, bevelEnabled: false });
  const bulkhead = new THREE.Mesh(bulkGeo, mats.steelSpine);
  bulkhead.position.z = 285.0;
  L3.add(bulkhead);

  // =========================================================================
  // L4: Ø464 mm 36-FLUTE ESPRESSO OAK CLADDING + MAGNETIC EAST SERVICE DOOR
  // =========================================================================
  const L4 = explodeLayers.L4.group;
  const staveItems = [];
  const eastDoorGroup = new THREE.Group();
  L4.add(eastDoorGroup);

  const nFlutes = 36;
  const cladOuterR = 232.0; // Ø464 mm OD
  const cladMidR = 219.5;
  const flutePitchArc = (2 * Math.PI * cladOuterR) / nFlutes; // ~40.5 mm
  const staveGeoFull = new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 674.0, 12);
  staveGeoFull.rotateX(Math.PI * 0.5);
  const staveGeoDoor = new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 543.0, 12);
  staveGeoDoor.rotateX(Math.PI * 0.5);

  for (let i = 0; i < nFlutes; i++) {
    const angDeg = i * (360 / nFlutes);
    const wrappedDeg = angDeg > 180 ? angDeg - 360 : angDeg;
    const rad = angDeg * DEG;
    const isEastDoor = Math.abs(wrappedDeg) <= 35.0; // ±36 deg arc = 7 staves
    const isSeCutaway = wrappedDeg < -35.0 && wrappedDeg >= -125.0;

    if (isEastDoor) {
      // Main removable magnetic door stave (Z = 45..588 mm)
      const doorStave = new THREE.Mesh(staveGeoDoor, mats.oakStaveDoor);
      doorStave.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), (45.0 + 588.0) * 0.5);
      doorStave.castShadow = true;
      doorStave.receiveShadow = true;
      eastDoorGroup.add(doorStave);

      // Fixed top & bottom header plugs above/below East door (Z=588..700 & Z=26..45)
      const topPlug = new THREE.Mesh(new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 112.0, 12), mats.oakStaveBack);
      topPlug.rotation.x = Math.PI * 0.5;
      topPlug.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 644.0);
      L4.add(topPlug);
      staveItems.push({ mesh: topPlug, rad, baseR: cladMidR, isDoor: false });

      const botPlug = new THREE.Mesh(new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 19.0, 12), mats.oakStaveBack);
      botPlug.rotation.x = Math.PI * 0.5;
      botPlug.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 35.5);
      L4.add(botPlug);
      staveItems.push({ mesh: botPlug, rad, baseR: cladMidR, isDoor: false });
    } else {
      const mat = isSeCutaway ? mats.oakStaveCutaway : mats.oakStaveBack;
      const stave = new THREE.Mesh(staveGeoFull, mat);
      stave.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 26.0 + 337.0);
      stave.castShadow = true;
      stave.receiveShadow = true;
      L4.add(stave);
      staveItems.push({ mesh: stave, rad, baseR: cladMidR, isDoor: false });
    }
  }

  // Curved steel backing strip + N52 magnets inside East Magnetic Door
  const doorBackArc = new THREE.Mesh(
    new THREE.CylinderGeometry(208, 208, 530, 16, 1, true, -35 * DEG, 70 * DEG),
    mats.steelSpine
  );
  doorBackArc.rotation.x = Math.PI * 0.5;
  doorBackArc.rotation.y = Math.PI * 0.5; // align cylinder arc center toward +X!
  doorBackArc.position.z = 316.5;
  eastDoorGroup.add(doorBackArc);

  // =========================================================================
  // L5: DEEP VAULT CORE SHUFFLER BLADE (286x135x260) + 188.4mm 54-SLOT DRUM
  // =========================================================================
  const L5 = explodeLayers.L5.group;

  // Fixed outer 350 mm Accuride 3832DO slide rails mounted on bulkhead (Y = ±89 mm, Z = 303..348.7)
  const midSlideMeshes = [];
  for (const sy of [-1, 1]) {
    const outerRail = new THREE.Mesh(new THREE.BoxGeometry(350, 12, 42), mats.steelSpine);
    outerRail.position.set(0, sy * 89.0, 326.0);
    L5.add(outerRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(330, 8, 30), mats.ss304);
    midRail.position.set(0, sy * 83.0, 326.0);
    L5.add(midRail);
    midSlideMeshes.push(midRail);
  }

  // Floating 8x Mill-Max 0981 Blind-Mate Pogo Dock at West wall (X = -142 mm)
  const pogoDock = new THREE.Group();
  pogoDock.position.set(-142, 0, 375);
  L5.add(pogoDock);
  const pogoBody = new THREE.Mesh(new THREE.BoxGeometry(14, 72, 24), mats.pcbGreen);
  pogoDock.add(pogoBody);
  for (let i = 0; i < 8; i++) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 12, 8), mats.goldPin);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(9, -28 + i * 8, 0);
    pogoDock.add(pin);
  }
  const interlockLedMesh = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 12), mats.interlockLed);
  interlockLedMesh.position.set(6, -34, 14);
  pogoDock.add(interlockLedMesh);

  // Moving Core Blade Assembly (slides +X up to +375 mm on East extraction!)
  const coreSlideGroup = new THREE.Group();
  L5.add(coreSlideGroup);

  // Inner carrier tray (Z = 300..303) + 4x Silicone 30A amber shear isolation bobbins!
  const carrierTray = new THREE.Mesh(new THREE.BoxGeometry(294, 162, 4.0), mats.ss304);
  carrierTray.position.set(16, 0, 302.0);
  coreSlideGroup.add(carrierTray);

  for (const bx of [-102, 134]) {
    for (const by of [-72, 72]) {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 11.0, 14.0, 16), mats.siliconeAmber);
      bob.rotation.x = Math.PI * 0.5;
      bob.position.set(bx, by, 311.0);
      coreSlideGroup.add(bob);
    }
  }

  // Stainless Core Shuffler Shell (X in [-127, +159], Y in [-67.5, +67.5], Z in [315, 575])
  const coreFloor = new THREE.Mesh(new THREE.BoxGeometry(286, 135, 3.0), mats.ss304);
  coreFloor.position.set(16, 0, 316.5);
  coreSlideGroup.add(coreFloor);

  const coreNorthWall = new THREE.Mesh(new THREE.BoxGeometry(286, 3.0, 256), mats.ss304);
  coreNorthWall.position.set(16, 66.0, 445.0);
  coreSlideGroup.add(coreNorthWall);

  const coreWestWall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 135, 256), mats.ss304);
  coreWestWall.position.set(-125.5, 0, 445.0);
  coreSlideGroup.add(coreWestWall);

  // Cutaway East inspection wall + structural corner posts so drum & FRR stay visible from BOTH East & SE angles!
  const coreEastGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 135, 200), mats.ss304Cutaway);
  coreEastGlass.position.set(157.5, 0, 417.0);
  coreEastGlass.renderOrder = 3;
  coreSlideGroup.add(coreEastGlass);
  for (const sy of [-65.0, 65.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(8.0, 6.0, 254), mats.ss304);
    post.position.set(155.0, sy, 444.0);
    coreSlideGroup.add(post);
  }

  // Translucent cutaway South inspection wall so internal 54-slot drum & FRR rollers gleam cleanly!
  const coreSouthGlass = new THREE.Mesh(new THREE.BoxGeometry(284, 2.0, 252), mats.ss304Cutaway);
  coreSouthGlass.position.set(16, -66.5, 445.0);
  coreSouthGlass.renderOrder = 3;
  coreSlideGroup.add(coreSouthGlass);

  // Portable stainless bail handles on East/West shoulders (tilt 15° in Service Pull!)
  const bailHandles = [];
  for (const bx of [-114, 146]) {
    const piv = new THREE.Group();
    piv.position.set(bx, 0, 572);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 86, 10), mats.ss304);
    bar.position.set(0, 0, 14);
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 16, 8), mats.ss304);
    l1.rotation.x = Math.PI * 0.5;
    l1.position.set(0, -42, 7);
    const l2 = l1.clone();
    l2.position.set(0, 42, 7);
    piv.add(bar, l1, l2);
    coreSlideGroup.add(piv);
    bailHandles.push(piv);
  }

  // Stationary 3-Finger Input Comb (X=+55 mm) & Output Comb (X=-90 mm), exact X intervals!
  function buildCombStage(xCenter) {
    const grp = new THREE.Group();
    grp.position.set(xCenter, 0, 531.0);
    // Exact comb finger X intervals: [-23.5,-16.5], [-4.5,+4.5], [16.5,23.5], Y in [-55,+41.5]
    for (const [x0, x1] of SPEC.deep_54slot_drum_core.combs_and_frr.comb_fingers_x_local_mm) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 96.5, 3.0), mats.ss304);
      f.position.set((x0 + x1) * 0.5, -6.75, -1.5);
      grp.add(f);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(56, 8.0, 6.0), mats.ss304);
    bar.position.set(0, -56.0, -3.0);
    grp.add(bar);
    coreSlideGroup.add(grp);
    return grp;
  }
  const inputCombGroup = buildCombStage(55.0);
  const outputCombGroup = buildCombStage(-90.0);

  // Input & Output Comb Decks (dynamic height for Deep 54-Slot Shuffle!)
  const vaultInputDeck = buildPlayingCardDeckMesh(mats, 'SE', 17.8);
  vaultInputDeck.position.set(0, 0, 0);
  inputCombGroup.add(vaultInputDeck);

  const vaultOutputDeck = buildPlayingCardDeckMesh(mats, 'NE', 17.8);
  vaultOutputDeck.position.set(0, 0, 0);
  outputCombGroup.add(vaultOutputDeck);

  // Hinged 1-Latch Ricoh FRR Clamshell (hinged at X = +155, Z = 568; opens 75° in Service Pull!)
  const clamshellPivot = new THREE.Group();
  clamshellPivot.position.set(155.0, 0, 568.0);
  coreSlideGroup.add(clamshellPivot);

  const clamLid = new THREE.Mesh(new THREE.BoxGeometry(72, 126, 6.0), mats.ss304);
  clamLid.position.set(-36, 0, 5.0);
  clamshellPivot.add(clamLid);

  // Blue Ricoh Pick Roller (PA03670-0022, Ø24) at world X = +107.86, Z = 551.90 => local (-47.14, 0, -16.1)
  const ricohPickMesh = new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.0, 74.0, 20), mats.ricohPick);
  ricohPickMesh.position.set(-47.14, 0, -16.1);
  clamshellPivot.add(ricohPickMesh);
  // Axial traction grooves ring accent
  for (let g = -24; g <= 24; g += 12) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.8, 6, 20), mats.ss304);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(-47.14, g, -16.1);
    clamshellPivot.add(ring);
  }

  // Amber Ricoh Brake Roller (PA03670-0001, Ø19) directly below pick roller (fixed on core chassis)
  const ricohBrakeMesh = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 68.0, 20), mats.ricohBrake);
  ricohBrakeMesh.position.set(107.86, 0, 530.2);
  coreSlideGroup.add(ricohBrakeMesh);

  // Emerald 300 kHz Murata MA300D1-1 Ultrasonic Pair + Additive Pulse Beam
  const murataTop = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.0, 12.0, 16), mats.murataBody);
  murataTop.rotation.x = Math.PI * 0.5;
  murataTop.position.set(129.0, 0, 545.0);
  coreSlideGroup.add(murataTop);
  const murataBot = murataTop.clone();
  murataBot.position.set(129.0, 0, 518.0);
  coreSlideGroup.add(murataBot);

  const murataBeamMesh = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 22.0, 16, 1, true), mats.murataBeam);
  murataBeamMesh.rotation.x = Math.PI * 0.5;
  murataBeamMesh.position.set(129.0, 0, 531.5);
  murataBeamMesh.renderOrder = 3;
  coreSlideGroup.add(murataBeamMesh);

  // R = 38 mm Stainless C-Chute guiding peeled card cleanly into 11:30-12:00 drum slot
  const chuteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(114, 0, 541),
    new THREE.Vector3(141, 0, 532),
    new THREE.Vector3(146, 0, 505),
    new THREE.Vector3(124, 0, 482),
    new THREE.Vector3(96, 0, 474),
  ]);
  const chutePoints = chuteCurve.getPoints(16);
  for (let i = 0; i < chutePoints.length - 1; i++) {
    const pA = chutePoints[i];
    const pB = chutePoints[i + 1];
    const len = pA.distanceTo(pB);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 1.5, 96, 1.8), mats.ss304);
    seg.position.copy(pA).add(pB).multiplyScalar(0.5);
    seg.rotation.y = -Math.atan2(pB.z - pA.z, pB.x - pA.x);
    coreSlideGroup.add(seg);
  }

  // 188.4 mm OD 54-Slot Wide-Mouth Drum at exact center (43.0, 0.0, 415.0)
  const drumPivot = new THREE.Group();
  drumPivot.position.set(43.0, 0.0, 415.0);
  coreSlideGroup.add(drumPivot);

  // Dark carbon PET-GF hollow hub (OD 68 mm, width 94 mm along Y)
  const hubRingShape = new THREE.Shape();
  hubRingShape.absarc(0, 0, 34.0, 0, Math.PI * 2, false);
  const hubHole = new THREE.Path();
  hubHole.absarc(0, 0, 26.0, 0, Math.PI * 2, true);
  hubRingShape.holes.push(hubHole);
  const hubGeo = new THREE.ExtrudeGeometry(hubRingShape, { depth: 94.0, bevelEnabled: false, curveSegments: 32 });
  hubGeo.rotateX(Math.PI * 0.5);
  hubGeo.translate(0, 47.0, 0);
  const drumHubMesh = new THREE.Mesh(hubGeo, mats.drumHub);
  drumPivot.add(drumHubMesh);

  // Glowing Copper GM4108 Hollow-Hub FOC Stator Windings (12 copper coils inside hub bore!)
  for (let c = 0; c < 12; c++) {
    const a = (c / 12) * Math.PI * 2;
    const coil = new THREE.Mesh(new THREE.BoxGeometry(11.0, 22.0, 7.2), mats.copperStator);
    coil.position.set(Math.cos(a) * 19.0, -32.0, Math.sin(a) * 19.0);
    coil.rotation.y = -a;
    drumPivot.add(coil);
  }
  const motorCoreRing = new THREE.Mesh(new THREE.TorusGeometry(19.0, 4.2, 10, 28), mats.copperStator);
  motorCoreRing.rotation.x = Math.PI * 0.5;
  motorCoreRing.position.set(0, -32.0, 0);
  drumPivot.add(motorCoreRing);

  // All 54 individual 0.63 mm silver 5052 Al radial fins (split by 14 mm center annular plow groove!)
  const finGeoHalf = new THREE.BoxGeometry(60.2, 39.0, 0.75);
  const finInst = new THREE.InstancedMesh(finGeoHalf, mats.drumFins, 108);
  const dummy = new THREE.Object3D();
  for (let s = 0; s < 54; s++) {
    const a = (s / 54) * Math.PI * 2;
    const midR = 64.1; // r = 34.0 .. 94.2 mm (OD = 188.4 mm exact!)
    for (let side = 0; side < 2; side++) {
      const yOff = side === 0 ? -26.5 : 26.5; // leaves 14 mm center groove Y in [-7, +7]!
      dummy.position.set(Math.cos(a) * midR, yOff, Math.sin(a) * midR);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      finInst.setMatrixAt(s * 2 + side, dummy.matrix);
    }
  }
  finInst.instanceMatrix.needsUpdate = true;
  drumPivot.add(finInst);

  // 54 individual cards nested inside the 54 drum slots (toggled visible during Deep 54-Slot Shuffle!)
  const drumSlotCards = [];
  for (let s = 0; s < 54; s++) {
    const a = ((s + 0.5) / 54) * Math.PI * 2;
    const card = buildSinglePlayingCardMesh(mats, 'SE');
    const rCard = 63.0;
    card.position.set(Math.cos(a) * rCard, 0, Math.sin(a) * rCard);
    card.rotation.set(0, -a, 0);
    card.visible = false;
    drumPivot.add(card);
    drumSlotCards.push(card);
  }

  // Milky Translucent PTFE Outer Shroud (OD 194 mm, cleanly open at 12:30 entry & 9:00 unload!)
  const shroudGeo = new THREE.CylinderGeometry(97.0, 97.0, 98.0, 48, 1, true, 0.72, 3.72);
  const shroudMesh = new THREE.Mesh(shroudGeo, mats.ptfeShroud);
  shroudMesh.position.set(43.0, 0.0, 415.0);
  shroudMesh.renderOrder = 3;
  coreSlideGroup.add(shroudMesh);

  // Articulated 20° Curved Stainless Unload Plow at 9:00 (X = -54, Z = 415 -> sweeps into Y=[-7,+7] groove!)
  const plowPivot = new THREE.Group();
  plowPivot.position.set(-56.0, 0.0, 424.0);
  coreSlideGroup.add(plowPivot);
  const plowBlade = new THREE.Mesh(new THREE.BoxGeometry(58.0, 11.0, 2.2), mats.ss304);
  plowBlade.position.set(22.0, 0, -6.0);
  plowBlade.rotation.y = -0.22;
  plowPivot.add(plowBlade);

  // Ramp guiding unloaded cards flat (0° bend!) from 9:00 plow onto Output Comb at X=-90
  const unloadGuide = new THREE.Mesh(new THREE.BoxGeometry(66.0, 96.0, 2.0), mats.ss304);
  unloadGuide.position.set(-80.0, 0, 422.0);
  unloadGuide.rotation.y = 0.24;
  coreSlideGroup.add(unloadGuide);

  // Active flying peel/unload cards (smoothly animated in Deep 54-Slot Shuffle!)
  const flyingPeelCard = buildSinglePlayingCardMesh(mats, 'SE');
  flyingPeelCard.visible = false;
  coreSlideGroup.add(flyingPeelCard);
  const flyingUnloadCard = buildSinglePlayingCardMesh(mats, 'SE');
  flyingUnloadCard.visible = false;
  coreSlideGroup.add(flyingUnloadCard);

  // =========================================================================
  // L6: CENTRAL ROTARY BRIDGE (Ø340) + BI-PARTING AIRLOCK + 4 HOLLOW ARMS + RIBS + CORNERS
  // =========================================================================
  const L6 = explodeLayers.L6.group;

  // Inner Acoustic Partition Plate & Bi-Parting Airlock (Z = 595..615 mm)
  const partShape = buildRegularOctagonShape(364.0, false);
  const apPath = new THREE.Path();
  apPath.moveTo(-130, -52);
  apPath.lineTo(-130, 62);
  apPath.lineTo(95, 62);
  apPath.lineTo(95, -52);
  apPath.closePath();
  partShape.holes.push(apPath);
  const partGeo = new THREE.ExtrudeGeometry(partShape, { depth: 18.0, bevelEnabled: false });
  const partitionPlate = new THREE.Mesh(partGeo, mats.steelSpine);
  partitionPlate.position.z = 595.0;
  L6.add(partitionPlate);

  // Bi-parting airlock leaves (North & South, slide ±60 mm along ±Y!)
  const leafN = new THREE.Mesh(new THREE.BoxGeometry(224, 58, 14), mats.ss304);
  leafN.position.set(-17.5, 34.0, 605.0);
  L6.add(leafN);
  const leafS = new THREE.Mesh(new THREE.BoxGeometry(224, 58, 14), mats.ss304);
  leafS.position.set(-17.5, -24.0, 605.0);
  L6.add(leafS);

  // Ø300/340 mm Hollow Slewing Bearing (Z = 617..635 mm)
  const bearShape = new THREE.Shape();
  bearShape.absarc(0, 0, 170.0, 0, Math.PI * 2, false);
  const bearHole = new THREE.Path();
  bearHole.absarc(0, 0, 150.0, 0, Math.PI * 2, true);
  bearShape.holes.push(bearHole);
  const bearGeo = new THREE.ExtrudeGeometry(bearShape, { depth: 18.0, bevelEnabled: false, curveSegments: 48 });
  const slewBearing = new THREE.Mesh(bearGeo, mats.ss304);
  slewBearing.position.z = 617.0;
  L6.add(slewBearing);

  // Central Rotary Indexing Bridge Rotor (±135°)
  const bridgeRotor = new THREE.Group();
  L6.add(bridgeRotor);

  // Stage 0 Frame (rails at Y = ±54 mm, X in [-156, +156], Z = 635..660)
  for (const sy of [-1, 1]) {
    const s0Rail = new THREE.Mesh(new THREE.BoxGeometry(312, 10, 22), mats.steelSpine);
    s0Rail.position.set(0, sy * 56.0, 647.0);
    bridgeRotor.add(s0Rail);
  }
  const s0BackTie = new THREE.Mesh(new THREE.BoxGeometry(12, 122, 22), mats.steelSpine);
  s0BackTie.position.set(-152, 0, 647.0);
  bridgeRotor.add(s0BackTie);

  // Stage 1 Telescoping Arm (length 264 mm, carries UHMW nose roller to nudge passive swing-gate!)
  const bridgeStage1 = new THREE.Group();
  bridgeRotor.add(bridgeStage1);
  for (const sy of [-1, 1]) {
    const s1Rail = new THREE.Mesh(new THREE.BoxGeometry(264, 7, 16), mats.ss304);
    s1Rail.position.set(0, sy * 48.0, 654.0);
    bridgeStage1.add(s1Rail);
  }
  const noseRoller = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 94, 12), mats.ptfeShroud);
  noseRoller.position.set(132, 0, 662.0);
  bridgeStage1.add(noseRoller);

  // Stage 2 Fork Carriage + Articulated 2-Tier Twin-Plane Box-Scissor Z (Z = 674 <-> 518 mm)
  const bridgeStage2 = new THREE.Group();
  bridgeRotor.add(bridgeStage2);
  const s2TopBar = new THREE.Mesh(new THREE.BoxGeometry(76, 12, 8), mats.ss304);
  s2TopBar.position.set(0, 54.0, 700.0);
  bridgeStage2.add(s2TopBar);

  // 4 articulated 104 mm scissor links on t = +54 mm plane (twin tiers!)
  const boxScissorLinks = [];
  for (let i = 0; i < 4; i++) {
    const link = new THREE.Mesh(new THREE.BoxGeometry(104.0, 3.0, 7.0), mats.ss304);
    link.position.set(0, 52.0 + (i % 2) * 4.0, 650.0);
    bridgeStage2.add(link);
    boxScissorLinks.push(link);
  }

  // Lower fork-cradle bar riding at Z = zPal (engages underside of Fork-Pallet spine!)
  const bridgeForkCradle = new THREE.Mesh(new THREE.BoxGeometry(72, 14, 5.0), mats.ss304);
  bridgeForkCradle.position.set(0, 48.0, 671.5);
  bridgeStage2.add(bridgeForkCradle);

  function setBridgeState(deg, sMm, zPalBot) {
    bridgeRotor.rotation.z = deg * DEG;
    // Stage 1 extends proportionally to reach R_dock = 250 mm
    const s1X = Math.max(-18, Math.min(130, sMm * 0.52));
    bridgeStage1.position.x = s1X;
    bridgeStage2.position.x = sMm;

    // Articulated 2-tier box-scissor between Z_TOP=700.0 and zPalBot (518..674 mm)
    const dropH = Math.max(18.0, 700.0 - zPalBot);
    const L = 104.0;
    const sinA = Math.min(0.92, dropH / (2 * L));
    const ang = Math.asin(sinA);
    const tierH = dropH * 0.5;
    // Tier 1 (upper)
    boxScissorLinks[0].position.set(0, 52.0, 700.0 - tierH * 0.5);
    boxScissorLinks[0].rotation.y = ang;
    boxScissorLinks[1].position.set(0, 56.0, 700.0 - tierH * 0.5);
    boxScissorLinks[1].rotation.y = -ang;
    // Tier 2 (lower)
    boxScissorLinks[2].position.set(0, 52.0, 700.0 - tierH * 1.5);
    boxScissorLinks[2].rotation.y = -ang;
    boxScissorLinks[3].position.set(0, 56.0, 700.0 - tierH * 1.5);
    boxScissorLinks[3].rotation.y = ang;

    bridgeForkCradle.position.z = zPalBot - 2.5;
  }
  setBridgeState(315, 0, 674.0);

  // North Passive 90° Park-Pocket (R = 203..295 mm, zero actuators!)
  const parkPocket = new THREE.Group();
  parkPocket.rotation.z = 90 * DEG;
  L6.add(parkPocket);
  for (const st of [-48, 48]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(92, 6, 36), mats.steelArmShell);
    rail.position.set(249, st, 676);
    parkPocket.add(rail);
  }
  const parkBot = new THREE.Mesh(new THREE.BoxGeometry(92, 102, 3), mats.steelArmShell);
  parkBot.position.set(249, 0, 658);
  parkPocket.add(parkBot);

  // 4 Tapered Cardinal Stiffener Ribs (0°, 90°, 180°, 270°, R = 203..635 mm, W = 50 mm, H = 38->20 mm)
  const ribShape = new THREE.Shape();
  ribShape.moveTo(203, 680.85);
  ribShape.lineTo(635, 698.85);
  ribShape.lineTo(635, 718.85);
  ribShape.lineTo(203, 718.85);
  ribShape.closePath();
  const ribGeo = new THREE.ExtrudeGeometry(ribShape, { depth: 50.0, bevelEnabled: false });
  ribGeo.rotateX(Math.PI * 0.5);
  ribGeo.translate(0, 25.0, 0);
  for (const ang of [0, 90, 180, 270]) {
    const rib = new THREE.Mesh(ribGeo, mats.steelSpine);
    rib.rotation.z = ang * DEG;
    rib.castShadow = true;
    rib.receiveShadow = true;
    L6.add(rib);
  }

  // 4 Hollow Diagonal Welded-Steel Spider Arms + Corner Cartridges (L6) & Bezels/Caps (L8)
  const L8 = explodeLayers.L8.group;
  const corners = {};
  const swingGates = {};

  for (const st of SPEC.corner_portals_4x.stations) {
    const id = st.id;
    const rad = st.angle_deg * DEG;

    // --- Hollow Diagonal Spider Arm (R = 203..427 mm, 138 x 60 mm, Z = 654.85..714.85) ---
    const armGrp = new THREE.Group();
    armGrp.rotation.z = rad;
    L6.add(armGrp);

    const armLen = 224.0;
    const armMidR = 315.0;
    const armFloor = new THREE.Mesh(new THREE.BoxGeometry(armLen, 138.0, 3.0), mats.steelArmShell);
    armFloor.position.set(armMidR, 0, 656.35);
    armFloor.castShadow = true;
    armFloor.receiveShadow = true;
    armGrp.add(armFloor);

    for (const sy of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(armLen, 3.0, 57.0), mats.steelArmShell);
      side.position.set(armMidR, sy * 67.5, 684.85);
      side.castShadow = true;
      armGrp.add(side);
    }

    // Translucent top lid so Subway X-Ray looks right inside the hollow steel tube!
    const armTop = new THREE.Mesh(new THREE.BoxGeometry(armLen, 132.0, 3.0), mats.steelArmLid);
    armTop.position.set(armMidR, 0, 713.35);
    armTop.renderOrder = 3;
    armGrp.add(armTop);

    // Welded mounting flange + 6 M10 bolt heads onto octagon spine flat
    const flange = new THREE.Mesh(new THREE.BoxGeometry(6.35, 162.0, 72.0), mats.steelSpine);
    flange.position.set(206.2, 0, 684.85);
    armGrp.add(flange);
    for (const sy of [-74, 74]) {
      for (const sz of [660, 685, 710]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 7, 6), mats.ss304);
        bolt.rotation.z = Math.PI * 0.5;
        bolt.position.set(212, sy, sz);
        armGrp.add(bolt);
      }
    }

    // Twin DryLin N17 stainless linear rails + vertical GT2 belt
    for (const sy of [-38, 38]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(armLen + 40, 8.0, 6.0), mats.ss304);
      rail.position.set(armMidR + 12, sy, 665.0);
      armGrp.add(rail);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(armLen + 20, 2.5, 6.0), mats.beltRubber);
    belt.position.set(armMidR + 8, 52.0, 668.0);
    armGrp.add(belt);

    // Hub-mounted GM2804 FOC Spoke Motor in welded acoustic boot at R = 207 mm
    const spokeMotor = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 24, 16), mats.copperStator);
    spokeMotor.rotation.x = Math.PI * 0.5;
    spokeMotor.position.set(222, 54, 672);
    armGrp.add(spokeMotor);

    // Internal Partitioned 5/16" (11 mm OD) Silicone Drain Conduit sloping 9.47° (Z = 705.35 -> 668.0)
    const drainCurve = new THREE.LineCurve3(
      new THREE.Vector3(427, -56.25, 705.35),
      new THREE.Vector3(198, -56.25, 668.0)
    );
    const drainMesh = new THREE.Mesh(new THREE.TubeGeometry(drainCurve, 8, 5.5, 10, false), mats.drainTube);
    armGrp.add(drainMesh);
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(armLen, 1.5, 50.0), mats.steelArmShell);
    baffle.position.set(armMidR, -48.75, 684.85);
    armGrp.add(baffle);

    // Passive Felt-Lined Pedestal Swing-Gate hinged at R = 203.0, Z = 709.35 (length 51.5 mm)
    const gatePivot = new THREE.Group();
    gatePivot.position.set(203.0, 0, 709.35);
    armGrp.add(gatePivot);
    const gatePlate = new THREE.Mesh(new THREE.BoxGeometry(4.5, 108.0, 51.5), mats.feltAcoustic);
    gatePlate.position.set(2.25, 0, -25.75);
    gatePivot.add(gatePlate);
    swingGates[id] = gatePivot;

    // --- Corner Cartridge Housing (L6, local origin at R_station = 485 mm) ---
    const cartGrp = new THREE.Group();
    cartGrp.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 0);
    cartGrp.rotation.z = rad;
    L6.add(cartGrp);

    // Structural underside tray & nose pocket (r in [-58, +182], t in [-82, +82], Z in [638.5, 741.8])
    const cartFloor = new THREE.Mesh(new THREE.BoxGeometry(240, 164, 3.0), mats.steelArmShell);
    cartFloor.position.set(62, 0, 640.0);
    cartFloor.castShadow = true;
    cartGrp.add(cartFloor);

    // Nose pocket drip pan sloping 2° (r in [56, 174], Z = 724)
    const nosePan = new THREE.Mesh(new THREE.BoxGeometry(118, 146, 2.5), mats.ss304);
    nosePan.position.set(115, 0, 724.0);
    nosePan.rotation.y = 0.035;
    cartGrp.add(nosePan);

    // Corner enclosure shroud (opaque matte dark espresso-slate in Dining mode, glass cutaway in X-Ray!)
    for (const sy of [-1, 1]) {
      const cWall = new THREE.Mesh(new THREE.BoxGeometry(236, 2.5, 98.0), mats.cartridgeShroud);
      cWall.position.set(62, sy * 80.5, 690.0);
      cWall.renderOrder = 3;
      cartGrp.add(cWall);
    }
    const cEnd = new THREE.Mesh(new THREE.BoxGeometry(2.5, 162, 98.0), mats.cartridgeShroud);
    cEnd.position.set(180, 0, 690.0);
    cEnd.renderOrder = 3;
    cartGrp.add(cEnd);

    // GM3506 Single Sequenced Belt-Cam Motor mounted cleanly on outward nose (vertical Z shaft)
    const cornerMotor = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 20.5, 20.0, 20), mats.copperStator);
    cornerMotor.rotation.x = Math.PI * 0.5;
    cornerMotor.position.set(148, 0, 668.0);
    cartGrp.add(cornerMotor);

    // Articulated Corner X-Scissor Lift (L = 124 mm, twin crossed 304L pairs)
    const scissorLinks = [];
    for (let k = 0; k < 4; k++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(124.0, 3.0, 8.0), mats.ss304);
      sl.position.set(0, k < 2 ? -54.0 : 54.0, 680.0);
      cartGrp.add(sl);
      scissorLinks.push(sl);
    }
    const liftCradle = new THREE.Mesh(new THREE.BoxGeometry(84.0, 106.0, 4.0), mats.ss304);
    liftCradle.position.set(0, 0, 663.0);
    cartGrp.add(liftCradle);

    // Passive Rising 20.6° Satin-Bronze Finger-Valley Collar (99.8 x 123.8 outer, 77.6 x 103.6 inner, 7.5 mm H)
    const collarShape = makeRoundedRectShape(99.8, 123.8, 7.5);
    collarShape.holes.push(makeRoundedRectPath(77.6, 103.6, 6.0, 0, 0, 0, false));
    const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
      depth: 6.5,
      bevelEnabled: true,
      bevelThickness: 0.8,
      bevelSize: 1.4,
      bevelSegments: 2,
    });
    const valleyCollar = new THREE.Mesh(collarGeo, mats.bronze);
    valleyCollar.position.set(0, 0, 714.5);
    valleyCollar.castShadow = true;
    valleyCollar.receiveShadow = true;
    cartGrp.add(valleyCollar);

    // --- Satin-Bronze Bezel Ring, 2200K Emissive Hairline & Flush Oak Cap (L8) ---
    const bezelGrp = new THREE.Group();
    bezelGrp.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 0);
    bezelGrp.rotation.z = rad;
    L8.add(bezelGrp);

    // Satin-bronze bezel ring (120 x 144 outer, 100.8 x 124.8 aperture, flush at Z_TOP + 0.25 mm)
    const bezShape = makeRoundedRectShape(120.0, 144.0, 11.5);
    bezShape.holes.push(makeRoundedRectPath(100.8, 124.8, 8.0, 0, 0, 0, false));
    const bezGeo = new THREE.ExtrudeGeometry(bezShape, {
      depth: 7.4,
      bevelEnabled: true,
      bevelThickness: 0.55,
      bevelSize: 0.7,
      bevelSegments: 2,
    });
    const bezMesh = new THREE.Mesh(bezGeo, mats.bronze);
    bezMesh.position.z = 741.6;
    bezMesh.castShadow = true;
    bezMesh.receiveShadow = true;
    bezelGrp.add(bezMesh);

    // 0.80 mm Recessed 2200K Candlelight Amber Hairline Channel right along inner lip
    const hairShape = makeRoundedRectShape(102.6, 126.6, 8.3);
    hairShape.holes.push(makeRoundedRectPath(100.4, 124.4, 7.8, 0, 0, 0, false));
    const hairGeo = new THREE.ExtrudeGeometry(hairShape, { depth: 1.4, bevelEnabled: false });
    const hairMesh = new THREE.Mesh(hairGeo, mats.amberGlow[id]);
    hairMesh.position.z = 748.4;
    bezelGrp.add(hairMesh);

    // 6.0 mm Flush Corner Cap (Oak veneer bonded to 304L stainless backing; UV grain seamlessly matches tabletop!)
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0, Z_TOP - 6.0);
    bezelGrp.add(capGroup);

    const capOakShape = makeRoundedRectShape(100.0, 124.0, 7.6);
    const capOakGeo = new THREE.ExtrudeGeometry(capOakShape, {
      depth: 3.4,
      bevelEnabled: true,
      bevelThickness: 0.3,
      bevelSize: 0.3,
      bevelSegments: 2,
    });
    // Map cap UV in WORLD slab coordinates so oak grain is 100% unbroken when closed!
    const cPos = capOakGeo.attributes.position;
    const cUv = capOakGeo.attributes.uv;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const stX = R_STATION * cosR;
    const stY = R_STATION * sinR;
    for (let i = 0; i < cPos.count; i++) {
      const lx = cPos.getX(i);
      const ly = cPos.getY(i);
      const wx = stX + lx * cosR - ly * sinR;
      const wy = stY + lx * sinR + ly * cosR;
      cUv.setXY(i, (wx + 760) / 1520, (wy + 760) / 1520);
    }
    cUv.needsUpdate = true;

    const capOakMesh = new THREE.Mesh(capOakGeo, mats.oakCap);
    capOakMesh.position.z = 2.3;
    capOakMesh.castShadow = true;
    capOakMesh.receiveShadow = true;
    capGroup.add(capOakMesh);

    const capBack = new THREE.Mesh(new THREE.BoxGeometry(96, 120, 2.2), mats.ss304);
    capBack.position.z = 1.1;
    capGroup.add(capBack);

    corners[id] = {
      id,
      angleDeg: st.angle_deg,
      capGroup,
      valleyCollar,
      liftCradle,
      scissorLinks,
      amberMat: mats.amberGlow[id],
      setState(capR, capZTop, liftZBot, collarZBot, glow) {
        capGroup.position.set(capR, 0, capZTop - 6.0);
        valleyCollar.position.z = collarZBot;
        liftCradle.position.z = liftZBot - 2.0;

        const baseZ = 642.5;
        const h = Math.max(12.0, liftZBot - baseZ);
        const ang = Math.asin(Math.min(0.88, h / 124.0));
        const midZ = baseZ + h * 0.5;
        scissorLinks[0].position.z = midZ;
        scissorLinks[0].rotation.y = ang;
        scissorLinks[1].position.z = midZ;
        scissorLinks[1].rotation.y = -ang;
        scissorLinks[2].position.z = midZ;
        scissorLinks[2].rotation.y = ang;
        scissorLinks[3].position.z = midZ;
        scissorLinks[3].rotation.y = -ang;

        mats.amberGlow[id].emissiveIntensity = glow;
        mats.amberGlow[id].color.setHex(glow > 0.05 ? 0xffb85c : 0x5c4629);
      },
    };
  }

  // =========================================================================
  // L7: 54" x 54" (1371.6 mm, n=2.8) SUPERELLIPSE TABLETOP WITH SWISS CHAMFER & BULLNOSE
  // =========================================================================
  const L7 = explodeLayers.L7.group;
  const slabTopFace = new THREE.Mesh(buildSuperellipseFaceWithHoles(A_SE - 5.8, Z_TOP, false), mats.oakSlab);
  slabTopFace.castShadow = true;
  slabTopFace.receiveShadow = true;
  slabTopFace.renderOrder = 4;
  L7.add(slabTopFace);

  const slabBotFace = new THREE.Mesh(buildSuperellipseFaceWithHoles(A_SE - 24.0, Z_SLAB_BOT, true), mats.oakSlab);
  slabBotFace.receiveShadow = true;
  slabBotFace.renderOrder = 4;
  L7.add(slabBotFace);

  // Smooth profile loft: 24 mm 45° Swiss chamfer (Z=704.85..728.85) -> vertical fascia -> 6 mm top bullnose!
  const bullnoseRings = [
    { a: A_SE - 24.0, z: Z_SLAB_BOT },
    { a: A_SE, z: Z_SLAB_BOT + 24.0 },
    { a: A_SE, z: Z_TOP - 6.0 },
  ];
  for (let i = 1; i <= 5; i++) {
    const t = (i / 5) * (Math.PI * 0.5);
    bullnoseRings.push({
      a: A_SE - 6.0 + 6.0 * Math.cos(t),
      z: Z_TOP - 6.0 + 6.0 * Math.sin(t),
    });
  }
  const slabPerimeter = new THREE.Mesh(buildSuperellipseLoft(bullnoseRings, 128), mats.oakSlab);
  slabPerimeter.castShadow = true;
  slabPerimeter.receiveShadow = true;
  slabPerimeter.renderOrder = 4;
  L7.add(slabPerimeter);

  // Inner aperture wood walls connecting Z_SLAB_BOT to Z_TOP around all 4 corner cutouts
  const apR = 100.8;
  const apT = 124.8;
  const wallFrame = makeRoundedRectShape(apR + 3, apT + 3, 8.5);
  wallFrame.holes.push(makeRoundedRectPath(apR, apT, 8.0, 0, 0, 0, false));
  const wallGeo = new THREE.ExtrudeGeometry(wallFrame, { depth: Z_TOP - Z_SLAB_BOT - 0.8, bevelEnabled: false });
  for (const st of SPEC.corner_portals_4x.stations) {
    const rad = st.angle_deg * DEG;
    const wm = new THREE.Mesh(wallGeo, mats.oakSlab);
    wm.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), Z_SLAB_BOT + 0.4);
    wm.rotation.z = rad;
    wm.renderOrder = 4;
    L7.add(wm);
  }

  // Crisp silhouette edge outline (visible in X-Ray mode so table perimeter stays unmistakable!)
  const rimPts = [];
  for (let i = 0; i <= 128; i++) {
    const th = (i / 128) * Math.PI * 2;
    const r = superellipseRadius(th, A_SE, N_SE);
    rimPts.push(new THREE.Vector3(r * Math.cos(th), r * Math.sin(th), Z_TOP - 2.0));
  }
  const slabRimLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts), mats.slabEdgeLine);
  L7.add(slabRimLine);

  // =========================================================================
  // 4 MOVING FORK-PALLETS + 4 COLORED PLAYING CARD DECKS (MOUNTED IN L6)
  // =========================================================================
  const pallets = {};
  const decks = {};
  for (const st of SPEC.corner_portals_4x.stations) {
    const id = st.id;
    const rad = st.angle_deg * DEG;
    const pGrp = buildForkPalletGroup(mats);
    pGrp.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 670.0);
    pGrp.rotation.z = rad;
    L6.add(pGrp);
    pallets[id] = pGrp;

    const dMesh = buildPlayingCardDeckMesh(mats, id, 17.8);
    dMesh.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 673.5);
    dMesh.rotation.z = rad;
    L6.add(dMesh);
    decks[id] = dMesh;
  }

  // =========================================================================
  // TOGGLEABLE ARCHITECTURAL DINING ROOM (13'-4.5" x 12'-9.5") & 6 CHAIRS
  // =========================================================================
  const roomGroup = new THREE.Group();
  worldRoot.add(roomGroup);

  // Driftwood LVP Plank Floor (N-S planks! Covers entire dining/kitchen/living opening)
  const floorGeo = new THREE.PlaneGeometry(5600, 5600);
  const floorMesh = new THREE.Mesh(floorGeo, mats.lvpFloor);
  floorMesh.position.set(-120, -40, 0);
  floorMesh.receiveShadow = true;
  floorMesh.renderOrder = 0;
  roomGroup.add(floorMesh);

  // Contact shadow disc anchoring the 384 lb pedestal base cleanly onto the LVP floor
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sc = shadowCanvas.getContext('2d');
  const sg = sc.createRadialGradient(128, 128, 38, 128, 128, 124);
  sg.addColorStop(0, 'rgba(10, 8, 6, 0.56)');
  sg.addColorStop(0.58, 'rgba(10, 8, 6, 0.28)');
  sg.addColorStop(1, 'rgba(10, 8, 6, 0.0)');
  sc.fillStyle = sg;
  sc.fillRect(0, 0, 256, 256);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1260, 1260), contactShadowMat);
  contactShadow.position.z = 0.8;
  worldRoot.add(contactShadow);

  // East Exterior Wall (X = +1930 mm, facing -X inward — FrontSide so outside cameras see right through!)
  const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(2850, 4200), mats.wallGreige);
  eastWall.rotation.set(0, -Math.PI * 0.5, 0);
  eastWall.position.set(1930, -80, 1425);
  eastWall.receiveShadow = true;
  roomGroup.add(eastWall);

  const eastBase = new THREE.Mesh(new THREE.BoxGeometry(16, 4200, 108), mats.baseboardOak);
  eastBase.position.set(1922, -80, 54);
  roomGroup.add(eastBase);

  // East wall duplex electrical outlet plate at (1924, -180, 330)
  const outletPlate = new THREE.Mesh(new THREE.BoxGeometry(8, 72, 116), mats.whiteTrim);
  outletPlate.position.set(1925, -180, 330);
  roomGroup.add(outletPlate);

  // North Exterior Wall (Y = +1892 mm, facing -Y inward) + 6'-0" Sliding Patio Glass Door!
  const northWallLeft = new THREE.Mesh(new THREE.PlaneGeometry(1550, 2850), mats.wallGreige);
  northWallLeft.rotation.x = Math.PI * 0.5;
  northWallLeft.position.set(-1475, 1892, 1425);
  roomGroup.add(northWallLeft);

  const northWallRight = new THREE.Mesh(new THREE.PlaneGeometry(920, 2850), mats.wallGreige);
  northWallRight.rotation.x = Math.PI * 0.5;
  northWallRight.position.set(1589, 1892, 1425);
  roomGroup.add(northWallRight);

  const northWallHeader = new THREE.Mesh(new THREE.PlaneGeometry(1830, 800), mats.wallGreige);
  northWallHeader.rotation.x = Math.PI * 0.5;
  northWallHeader.position.set(215, 1892, 2450);
  roomGroup.add(northWallHeader);

  // 6'-0" (1829 mm) Sliding Patio Door (X = -700 .. +1129, Z = 0 .. 2050)
  const patioGlassMesh = new THREE.Mesh(new THREE.PlaneGeometry(1760, 1980), mats.patioGlass);
  patioGlassMesh.rotation.x = Math.PI * 0.5;
  patioGlassMesh.position.set(215, 1898, 1025);
  roomGroup.add(patioGlassMesh);

  // White patio trim frame & center stile + vertical blinds stack on West jamb
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(1860, 48, 74), mats.whiteTrim);
  pTop.position.set(215, 1880, 2050);
  roomGroup.add(pTop);
  for (const px of [-700, 215, 1129]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(62, 46, 2050), mats.whiteTrim);
    stile.position.set(px, 1882, 1025);
    roomGroup.add(stile);
  }
  const blindsStack = new THREE.Mesh(new THREE.BoxGeometry(210, 68, 2020), mats.whiteTrim);
  blindsStack.position.set(-565, 1852, 1030);
  roomGroup.add(blindsStack);

  // West Kitchen Island (6'-9" = 2057 mm along Y, X = -2146 mm facing East)
  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(720, 2057, 875), mats.baseboardOak);
  islandBase.position.set(-2560, -100, 437.5);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  roomGroup.add(islandBase);

  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(920, 2120, 39), mats.quartzTop);
  islandTop.position.set(-2500, -100, 894.5);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  roomGroup.add(islandTop);

  // Dark-Bronze 5-Lamp Warm Dining Chandelier (auto-fades when camera elevation > 28°!)
  const chandelierGroup = new THREE.Group();
  chandelierGroup.position.set(0, 0, 2140);
  roomGroup.add(chandelierGroup);

  const downRod = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 950, 10), mats.chandelierBronze);
  downRod.rotation.x = Math.PI * 0.5;
  downRod.position.z = 475;
  chandelierGroup.add(downRod);

  const hubBall = new THREE.Mesh(new THREE.SphereGeometry(34, 16, 16), mats.chandelierBronze);
  chandelierGroup.add(hubBall);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(275, 10, 10), mats.chandelierBronze);
    arm.position.set(Math.cos(a) * 140, Math.sin(a) * 140, -10);
    arm.rotation.z = a;
    chandelierGroup.add(arm);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(36, 46, 86, 16), mats.chandelierBulb);
    bulb.rotation.x = Math.PI * 0.5;
    bulb.position.set(Math.cos(a) * 265, Math.sin(a) * 265, 36);
    chandelierGroup.add(bulb);
  }

  // 6 Existing Espresso Ladder-Back Chairs (4 Cardinal at R = 860 mm + 2 Perimeter Overflow!)
  const cardinalChairs = {};
  for (const ang of [0, 90, 180, 270]) {
    const rad = ang * DEG;
    const isEast = ang === 0;
    const ch = buildLadderBackChair(
      isEast ? mats.eastChairFrame : mats.chairFrame,
      isEast ? mats.eastChairCushion : mats.chairCushion
    );
    ch.position.set(860 * Math.cos(rad), 860 * Math.sin(rad), 0);
    ch.rotation.z = rad;
    roomGroup.add(ch);
    cardinalChairs[ang] = ch;
  }

  // 2 matching overflow chairs parked cleanly at NW/NE dining perimeter
  for (const [cx, cy, rot] of [
    [-1380, 1520, -Math.PI * 0.65],
    [1480, 1480, Math.PI * 0.65],
  ]) {
    const ch = buildLadderBackChair(mats.chairFrame, mats.chairCushion);
    ch.position.set(cx, cy, 0);
    ch.rotation.z = rot;
    roomGroup.add(ch);
  }

  // Helper controls exported to animations & HUD
  function setSlabOpacity(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    const isTransparent = a < 0.99;
    mats.oakSlab.transparent = isTransparent;
    mats.oakSlab.opacity = a;
    mats.oakSlab.depthWrite = a > 0.94;
    mats.oakSlab.visible = a > 0.01;
    mats.oakSlab.needsUpdate = true;

    mats.oakCap.transparent = isTransparent;
    mats.oakCap.opacity = Math.min(1, a + 0.14);
    mats.oakCap.depthWrite = a > 0.94;
    mats.oakCap.visible = a > 0.01;
    mats.oakCap.needsUpdate = true;

    L7.visible = a > 0.01;
    mats.slabEdgeLine.opacity = a < 0.85 && a > 0.01 ? 0.55 : 0.0;

    // Corner cartridge shrouds stay discreet dark espresso in Dining Closed mode, glass cutaway in X-Ray!
    const xrayCart = a < 0.85;
    mats.cartridgeShroud.transparent = xrayCart;
    mats.cartridgeShroud.opacity = xrayCart ? 0.22 : 1.0;
    mats.cartridgeShroud.depthWrite = !xrayCart;
    mats.cartridgeShroud.color.setHex(xrayCart ? 0x647890 : 0x261f1b);
    mats.cartridgeShroud.needsUpdate = true;
  }

  function setCladdingMode(mode) {
    // mode: 'closed' | 'cutaway' | 'open' | 'hidden'
    const showBack = mode !== 'hidden';
    mats.oakStaveBack.visible = showBack;

    if (mode === 'closed') {
      mats.oakStaveCutaway.transparent = false;
      mats.oakStaveCutaway.opacity = 1.0;
      mats.oakStaveCutaway.depthWrite = true;
      mats.oakStaveCutaway.visible = true;
      mats.oakStaveDoor.transparent = false;
      mats.oakStaveDoor.opacity = 1.0;
      mats.oakStaveDoor.visible = true;
      eastDoorGroup.visible = true;
      spineCutawayMeshes.forEach((m) => {
        m.material.transparent = false;
        m.material.opacity = 1.0;
        m.visible = true;
      });
    } else if (mode === 'open') {
      mats.oakStaveCutaway.transparent = true;
      mats.oakStaveCutaway.opacity = 0.22;
      mats.oakStaveCutaway.depthWrite = false;
      mats.oakStaveCutaway.visible = true;
      mats.oakStaveDoor.visible = false;
      eastDoorGroup.visible = false;
      spineCutawayMeshes.forEach((m) => {
        m.material.transparent = true;
        m.material.opacity = 0.14;
        m.material.depthWrite = false;
        m.visible = true;
      });
    } else if (mode === 'cutaway') {
      mats.oakStaveCutaway.transparent = true;
      mats.oakStaveCutaway.opacity = 0.16;
      mats.oakStaveCutaway.depthWrite = false;
      mats.oakStaveCutaway.visible = true;
      mats.oakStaveDoor.transparent = true;
      mats.oakStaveDoor.opacity = 0.14;
      mats.oakStaveDoor.depthWrite = false;
      mats.oakStaveDoor.visible = true;
      eastDoorGroup.visible = true;
      spineCutawayMeshes.forEach((m) => {
        m.material.transparent = true;
        m.material.opacity = 0.15;
        m.material.depthWrite = false;
        m.visible = true;
      });
    } else {
      // hidden
      mats.oakStaveCutaway.visible = false;
      mats.oakStaveDoor.visible = false;
      eastDoorGroup.visible = false;
      spineCutawayMeshes.forEach((m) => {
        m.visible = false;
      });
    }
    mats.oakStaveCutaway.needsUpdate = true;
    mats.oakStaveDoor.needsUpdate = true;
  }

  function setExplode(amount) {
    for (const key of Object.keys(explodeLayers)) {
      const { group, spec } = explodeLayers[key];
      group.position.set(spec.dx * amount, 0, spec.dz * amount);
    }
    // L4 radial burst of all 36 fluted staves + East door!
    const dr = 260.0 * amount;
    for (const item of staveItems) {
      const r = item.baseR + dr;
      item.mesh.position.x = r * Math.cos(item.rad);
      item.mesh.position.y = r * Math.sin(item.rad);
    }
    eastDoorGroup.position.x = dr;
  }

  function setEastChairPull(t) {
    // Smoothly slides East cardinal chair +450 mm East & ghosts to 0.16 opacity!
    const eastCh = cardinalChairs[0];
    eastCh.position.x = 860 + 450 * t;
    const op = lerp(1.0, 0.16, t);
    const transp = op < 0.99;
    mats.eastChairFrame.transparent = transp;
    mats.eastChairFrame.opacity = op;
    mats.eastChairFrame.depthWrite = !transp;
    mats.eastChairCushion.transparent = transp;
    mats.eastChairCushion.opacity = op;
    mats.eastChairCushion.depthWrite = !transp;
  }

  function setCoreExtraction(dxMm, clamshellDeg, interlockOn, doorPullMm) {
    coreSlideGroup.position.x = dxMm;
    midSlideMeshes.forEach((m) => {
      m.position.x = dxMm * 0.5;
    });
    clamshellPivot.rotation.y = clamshellDeg * DEG;
    const bailTilt = Math.min(1, clamshellDeg / 75.0) * 18.0 * DEG;
    bailHandles[0].rotation.y = -bailTilt;
    bailHandles[1].rotation.y = bailTilt;

    mats.interlockLed.color.setHex(interlockOn ? 0x22c55e : 0x4b5563);
    mats.interlockLed.emissive.setHex(interlockOn ? 0x22c55e : 0x000000);
    mats.interlockLed.emissiveIntensity = interlockOn ? 2.2 : 0.0;

    if (doorPullMm > 0.5) {
      eastDoorGroup.visible = true;
      // Smoothly lift off N52 magnets & swing politely to the North-East side (clear of South/East camera!)
      const p = Math.min(1, doorPullMm / 60.0);
      eastDoorGroup.position.set(p * 115, p * 235, 0);
      eastDoorGroup.rotation.z = p * 0.55;
    } else {
      eastDoorGroup.position.y = 0;
      eastDoorGroup.rotation.z = 0;
    }
  }

  function setAirlockOpen(openMm) {
    leafN.position.y = 34.0 + openMm;
    leafS.position.y = -24.0 - openMm;
  }

  function setSwingGate(id, openFrac) {
    // Swings upward +84° into tunnel roof
    swingGates[id].rotation.y = -openFrac * 84.0 * DEG;
  }

  return {
    worldRoot,
    explodeLayers,
    corners,
    pallets,
    decks,
    swingGates,
    roomGroup,
    chandelierGroup,
    eastDoorGroup,
    drumPivot,
    drumSlotCards,
    flyingPeelCard,
    flyingUnloadCard,
    inputCombGroup,
    outputCombGroup,
    vaultInputDeck,
    vaultOutputDeck,
    ricohPickMesh,
    ricohBrakeMesh,
    plowPivot,
    murataBeamMat: mats.murataBeam,
    setBridgeState,
    setSlabOpacity,
    setCladdingMode,
    setExplode,
    setEastChairPull,
    setCoreExtraction,
    setAirlockOpen,
    setSwingGate,
  };
}
