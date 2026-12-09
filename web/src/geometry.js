import * as THREE from 'three';
import {
  SPEC,
  DEG,
  Z_TOP,
  Z_SLAB_BOT,
  A_SE,
  N_SE,
  R_STATION,
  DRUM_CX,
  DRUM_CZ,
  R_SLOT_CARD,
  CHUTE_CX,
  CHUTE_CZ,
  R_CHUTE,
  ALPHA_END,
  superellipseRadius,
  stage1X,
  lerp,
  clamp,
  smootherstep,
} from './spec.js';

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
  return new THREE.Shape(path.getPoints(1));
}

function applyPlanarOakUVs(geo, scale = 1520, offset = 760) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + offset) / scale;
    uv[i * 2 + 1] = (pos.getY(i) + offset) / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function buildSuperellipseLoft(profileRings, segs = 128) {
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

  const apR = SPEC.corner_portals_4x.bezel_and_cap_mm.bezel_aperture_t_x_r[1];
  const apT = SPEC.corner_portals_4x.bezel_and_cap_mm.bezel_aperture_t_x_r[0];
  for (const st of SPEC.corner_portals_4x.stations) {
    const rad = st.angle_deg * DEG;
    shape.holes.push(makeRoundedRectPath(apR, apT, 8, R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), rad, false));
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

// =========================================================================
// REUSABLE MECHANICAL BUILDERS (Belts, Pulleys, Leadscrews, Gears, Springs)
// =========================================================================

function buildClosedBeltLoopXY(xA, yA, rA, xB, yB, rB, zCenter, beltWidthMm, beltThickMm, mat) {
  const dx = xB - xA;
  const dy = yB - yA;
  const dist = Math.hypot(dx, dy);
  const baseAng = Math.atan2(dy, dx);
  const phi = Math.asin(clamp((rA - rB) / Math.max(dist, 0.1), -0.92, 0.92));

  const halfT = beltThickMm * 0.5;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rA + halfT, Math.PI * 0.5 - phi, Math.PI * 1.5 + phi, false);
  shape.absarc(dist, 0, rB + halfT, -Math.PI * 0.5 + phi, Math.PI * 0.5 - phi, false);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.8, rA - halfT), Math.PI * 0.5 - phi, Math.PI * 1.5 + phi, false);
  hole.absarc(dist, 0, Math.max(0.8, rB - halfT), -Math.PI * 0.5 + phi, Math.PI * 0.5 - phi, false);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: beltWidthMm, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -beltWidthMm * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(xA, yA, zCenter);
  mesh.rotation.z = baseAng;
  return mesh;
}

function buildClosedBeltLoopYZ(xCenter, yA, zA, rA, yB, zB, rB, beltWidthMm, beltThickMm, mat) {
  const dy = yB - yA;
  const dz = zB - zA;
  const dist = Math.hypot(dy, dz);
  const baseAng = Math.atan2(dz, dy);
  const phi = Math.asin(clamp((rA - rB) / Math.max(dist, 0.1), -0.92, 0.92));

  const halfT = beltThickMm * 0.5;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rA + halfT, Math.PI * 0.5 - phi, Math.PI * 1.5 + phi, false);
  shape.absarc(dist, 0, rB + halfT, -Math.PI * 0.5 + phi, Math.PI * 0.5 - phi, false);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.8, rA - halfT), Math.PI * 0.5 - phi, Math.PI * 1.5 + phi, false);
  hole.absarc(dist, 0, Math.max(0.8, rB - halfT), -Math.PI * 0.5 + phi, Math.PI * 0.5 - phi, false);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: beltWidthMm, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -beltWidthMm * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);
    pos.setXYZ(i, sz, sx, sy);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(xCenter, yA, zA);
  mesh.rotation.x = baseAng;
  return mesh;
}

function buildPulleyGroup(pitchR, flangeR, beltW, axis, mats) {
  const g = new THREE.Group();
  const holder = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(pitchR, pitchR, beltW, 16), mats.bronze);
  const f1 = new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR, 1.2, 16), mats.ss304);
  f1.position.y = beltW * 0.5 + 0.6;
  const f2 = f1.clone();
  f2.position.y = -(beltW * 0.5 + 0.6);
  const idxBar = new THREE.Mesh(new THREE.BoxGeometry(pitchR * 1.45, 1.3, 2.0), mats.darkAnodized);
  idxBar.position.y = beltW * 0.5 + 1.3;
  holder.add(body, f1, f2, idxBar);
  if (axis === 'z') holder.rotation.x = Math.PI * 0.5;
  else if (axis === 'x') holder.rotation.z = Math.PI * 0.5;
  g.add(holder);
  return g;
}

function buildLeadscrewGroup(lengthMm, radiusMm, axis, mats) {
  const g = new THREE.Group();
  const holder = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radiusMm, radiusMm, lengthMm, 12), mats.ss304);
  holder.add(shaft);
  const ringCount = Math.max(2, Math.floor((lengthMm - 16) / 9));
  const ringGeo = new THREE.TorusGeometry(radiusMm * 0.98, 0.36, 5, 12);
  ringGeo.rotateX(Math.PI * 0.5);
  const ringInst = new THREE.InstancedMesh(ringGeo, mats.darkAnodized, ringCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < ringCount; i++) {
    const y = -lengthMm * 0.5 + 8 + i * ((lengthMm - 16) / Math.max(1, ringCount - 1));
    d.position.set(0, y, 0);
    d.updateMatrix();
    ringInst.setMatrixAt(i, d.matrix);
  }
  ringInst.instanceMatrix.needsUpdate = true;
  holder.add(ringInst);
  if (axis === 'z') holder.rotation.x = Math.PI * 0.5;
  else if (axis === 'x') holder.rotation.z = Math.PI * 0.5;
  g.add(holder);
  return g;
}

function buildSpurGearGroup(pitchR, nTeeth, thicknessMm, boreR, mat, toothMat = mat) {
  const g = new THREE.Group();
  const rootR = pitchR - 1.6;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rootR, 0, Math.PI * 2, false);
  if (boreR > 0.5) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: thicknessMm, bevelEnabled: false, curveSegments: Math.min(64, nTeeth) });
  bodyGeo.translate(0, 0, -thicknessMm * 0.5);
  g.add(new THREE.Mesh(bodyGeo, mat));

  const toothW = Math.max(1.8, ((Math.PI * pitchR) / nTeeth) * 0.46);
  const toothGeo = new THREE.BoxGeometry(3.2, toothW, thicknessMm - 0.6);
  const teeth = new THREE.InstancedMesh(toothGeo, toothMat, nTeeth);
  const d = new THREE.Object3D();
  for (let i = 0; i < nTeeth; i++) {
    const a = (i / nTeeth) * Math.PI * 2;
    d.position.set(Math.cos(a) * pitchR, Math.sin(a) * pitchR, 0);
    d.rotation.set(0, 0, a);
    d.updateMatrix();
    teeth.setMatrixAt(i, d.matrix);
  }
  teeth.instanceMatrix.needsUpdate = true;
  g.add(teeth);
  return g;
}

function buildCoilSpring(radiusMm, wireR, nCoils, lengthMm, axis, mat) {
  const g = new THREE.Group();
  const holder = new THREE.Group();
  const torusGeo = new THREE.TorusGeometry(radiusMm, wireR, 5, 12);
  for (let i = 0; i < nCoils; i++) {
    const t = nCoils === 1 ? 0 : i / (nCoils - 1) - 0.5;
    const coil = new THREE.Mesh(torusGeo, mat);
    coil.position.z = t * lengthMm;
    coil.rotation.y = 0.08;
    holder.add(coil);
  }
  if (axis === 'y') holder.rotation.x = Math.PI * 0.5;
  g.add(holder);
  return g;
}

function buildPlayingCardDeckMesh(mats, deckId, thicknessMm = 17.8) {
  const wR = 63.5;
  const wT = 88.9;
  const shape = makeRoundedRectShape(wR, wT, 2.8);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thicknessMm, bevelEnabled: false, curveSegments: 6 });

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(norm.getZ(i)) > 0.5) {
      uv.setXY(i, (pos.getY(i) + wT * 0.5) / wT, (pos.getX(i) + wR * 0.5) / wR);
    } else {
      uv.setXY(i, (pos.getX(i) + pos.getY(i)) / 100, pos.getZ(i) / Math.max(thicknessMm, 0.1));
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

  const spine = new THREE.Mesh(new THREE.BoxGeometry(68.0, 4.0, steelH + 0.5), mats.ss304);
  spine.position.set(0, 47.5, (steelH + 0.5) * 0.5);
  spine.castShadow = true;
  spine.renderOrder = 2;
  grp.add(spine);
  return grp;
}

function buildLadderBackChair(frameMat, cushionMat) {
  const g = new THREE.Group();
  const hw = 232;
  const hd = 240;
  const legR = 16;

  for (const sy of [-1, 1]) {
    const fLeg = new THREE.Mesh(new THREE.CylinderGeometry(legR, legR * 0.78, 450, 10), frameMat);
    fLeg.rotation.x = Math.PI * 0.5;
    fLeg.position.set(-hd + 24, sy * (hw - 24), 225);
    fLeg.castShadow = true;
    fLeg.receiveShadow = true;
    g.add(fLeg);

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

    const sideStr = new THREE.Mesh(new THREE.BoxGeometry(430, 18, 22), frameMat);
    sideStr.position.set(0, sy * (hw - 25), 145);
    g.add(sideStr);
  }

  const fStr = new THREE.Mesh(new THREE.BoxGeometry(18, 420, 22), frameMat);
  fStr.position.set(-hd + 24, 0, 165);
  g.add(fStr);
  const rStr = new THREE.Mesh(new THREE.BoxGeometry(18, 420, 22), frameMat);
  rStr.position.set(hd - 24, 0, 165);
  g.add(rStr);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(460, 456, 48), frameMat);
  apron.position.set(0, 0, 426);
  apron.castShadow = true;
  apron.receiveShadow = true;
  g.add(apron);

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

const SPINE_DRAIN_DROPS = {
  45: { arm: [179.8, 100.2], drop: [124.0, 146.0] },
  135: { arm: [-100.2, 179.8], drop: [-124.0, 146.0] },
  225: { arm: [-179.8, -100.2], drop: [-146.0, -124.0] },
  315: { arm: [100.2, -179.8], drop: [124.0, -146.0] },
};

export function buildSceneGeometry(scene, mats) {
  const worldRoot = new THREE.Group();
  worldRoot.rotation.x = -Math.PI / 2;
  worldRoot.scale.setScalar(0.001);
  scene.add(worldRoot);

  const explodeLayers = {};
  for (const lSpec of SPEC.studio_3d.exploded_dfm_layers_mm) {
    const grp = new THREE.Group();
    grp.name = lSpec.id;
    worldRoot.add(grp);
    explodeLayers[lSpec.id] = { group: grp, spec: lSpec };
  }

  // =========================================================================
  // L0: 8x Ø88.9 mm STEEL SPREADER CUPS + 3 mm WOOL FELT + M12 LEVELING STUDS
  // =========================================================================
  const L0 = explodeLayers.L0.group;
  const glideR = SPEC.pedestal_and_structure.glides_8x.bolt_circle_od_mm * 0.5;
  const cupR = SPEC.pedestal_and_structure.glides_8x.spreader_cup_od_mm * 0.5;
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
    cup.position.set(gx, gy, 7.75);
    cup.castShadow = true;
    cup.receiveShadow = true;
    L0.add(cup);

    const stud = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 12.0, 10), mats.ss304);
    stud.rotation.x = Math.PI * 0.5;
    stud.position.set(gx, gy, 18.5);
    L0.add(stud);

    const jamNut = new THREE.Mesh(new THREE.CylinderGeometry(10.0, 10.0, 4.0, 6), mats.ss304);
    jamNut.rotation.x = Math.PI * 0.5;
    jamNut.position.set(gx, gy, 14.5);
    L0.add(jamNut);
  }

  // =========================================================================
  // L1: 32" 3/8" A36 OCTAGON BASEPLATE + 8x 1/4" MIG GUSSETS + TOE RING
  // =========================================================================
  const L1 = explodeLayers.L1.group;
  const baseShape = buildRegularOctagonShape(813.0, true);
  const baseHole = new THREE.Path();
  baseHole.absarc(0, 0, 180.0, 0, Math.PI * 2, true);
  baseShape.holes.push(baseHole);
  const basePlate = new THREE.Mesh(new THREE.ExtrudeGeometry(baseShape, { depth: 9.525, bevelEnabled: false }), mats.steelSpine);
  basePlate.position.z = 12.5;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  L1.add(basePlate);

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

  const toeOuter = buildRegularOctagonShape(846.0, true);
  const toeInner = new THREE.Path();
  toeInner.absarc(0, 0, 232.0, 0, Math.PI * 2, true);
  toeOuter.holes.push(toeInner);
  const toeRing = new THREE.Mesh(
    new THREE.ExtrudeGeometry(toeOuter, { depth: 19.0, bevelEnabled: true, bevelThickness: 2.0, bevelSize: 4.0, bevelSegments: 2 }),
    mats.oakToeRing
  );
  toeRing.position.z = 5.0;
  toeRing.castShadow = true;
  toeRing.receiveShadow = true;
  L1.add(toeRing);

  // =========================================================================
  // L2: LOWER UTILITY BAY (256Wh LiFePO4, Supported M18 Sled, Stanchioned Funnel & PCB)
  // =========================================================================
  const L2 = explodeLayers.L2.group;
  const floorPan = new THREE.Mesh(new THREE.CylinderGeometry(182, 182, 17, 8), mats.melamineLiner);
  floorPan.rotation.x = Math.PI * 0.5;
  floorPan.rotation.y = Math.PI / 8;
  floorPan.position.z = 30.5;
  L2.add(floorPan);

  const batt = new THREE.Mesh(new THREE.BoxGeometry(205, 165, 77), [
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryCase,
    mats.batteryTop,
    mats.batteryCase,
  ]);
  batt.position.set(-48, 22, 77.5);
  batt.castShadow = true;
  L2.add(batt);

  const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 14, 12), mats.cardBacks.SE);
  posTerm.rotation.x = Math.PI * 0.5;
  posTerm.position.set(28, 72, 120);
  L2.add(posTerm);
  const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 14, 12), mats.beltRubber);
  negTerm.rotation.x = Math.PI * 0.5;
  negTerm.position.set(28, 42, 120);
  L2.add(negTerm);

  // M18 Backup Sled anchored cleanly onto batt top via twin 304L brackets
  const m18Sled = new THREE.Mesh(new THREE.BoxGeometry(102, 82, 58), mats.batteryCase);
  m18Sled.position.set(-72, 46, 158);
  L2.add(m18Sled);
  for (const bx of [-112.0, -32.0]) {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(8.0, 82.0, 15.0), mats.ss304);
    brk.position.set(bx, 46.0, 122.5);
    L2.add(brk);
  }
  const xt60 = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 14), mats.siliconeAmber);
  xt60.position.set(-16, 46, 158);
  const xt60Collar = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 14), mats.ss304);
  xt60Collar.position.set(-21, 46, 158);
  L2.add(xt60, xt60Collar);

  // 500 mL Spill Drip Bottle + Independently Stanchioned Funnel Manifold
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(39, 39, 125, 24), mats.ss304);
  bottle.rotation.x = Math.PI * 0.5;
  bottle.position.set(76, -78, 101.5);
  bottle.castShadow = true;
  L2.add(bottle);

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(48, 16, 26, 20), mats.ss304);
  funnel.rotation.x = Math.PI * 0.5;
  funnel.position.set(76, -78, 177);
  const funnelArm = new THREE.Mesh(new THREE.BoxGeometry(24, 16, 6), mats.ss304);
  funnelArm.position.set(104, -78, 177);
  const funnelPost = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 140, 10), mats.ss304);
  funnelPost.rotation.x = Math.PI * 0.5;
  funnelPost.position.set(116, -78, 109);
  L2.add(funnel, funnelArm, funnelPost);

  // Lower 4-corner drain collector tubes joining exact SPINE_DRAIN_DROPS at Z = 275.0 (0.00 mm join!)
  for (const ang of [45, 135, 225, 315]) {
    const { drop } = SPINE_DRAIN_DROPS[ang];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(drop[0], drop[1], 275.0),
      new THREE.Vector3(lerp(drop[0], 76, 0.45), lerp(drop[1], -78, 0.45), 220.0),
      new THREE.Vector3(76, -78, 184.0),
    ]);
    L2.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 5.2, 8, false), mats.drainTube));
  }

  // Zero-Radio RP2350B Master PCB bolted via diagonal stainless stanchion to floorPan
  const pcbGroup = new THREE.Group();
  pcbGroup.position.set(68, 72, 192);
  pcbGroup.rotation.z = -Math.PI * 0.25;
  pcbGroup.add(new THREE.Mesh(new THREE.BoxGeometry(118, 4, 86), mats.pcbGreen));
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 14), mats.batteryCase);
  mcu.position.set(0, -3, 10);
  pcbGroup.add(mcu);
  for (let i = 0; i < 6; i++) {
    const drv = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10), mats.batteryCase);
    drv.position.set(-38 + i * 15, -3, -20);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 12), mats.goldPin);
    pad.position.set(-38 + i * 15, -2.2, -20);
    pcbGroup.add(drv, pad);
  }
  L2.add(pcbGroup);
  const pcbStanchion = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 155), mats.ss304);
  pcbStanchion.position.set(72, 76, 116.5);
  pcbStanchion.rotation.z = -Math.PI * 0.25;
  L2.add(pcbStanchion);

  // =========================================================================
  // L3: 406 mm FF OCTAGONAL STEEL SPINE + TRIMMED JAMBS + N52 MAGNETS + DRAIN STANDPIPES
  // =========================================================================
  const L3 = explodeLayers.L3.group;
  const R_OCT_FLAT = 203.0;
  const OCT_FACE_W = 168.17;
  const SPINE_Z0 = 22.025;
  const SPINE_Z1 = 704.85;
  const spineCutawayMeshes = [];

  for (let i = 0; i < 8; i++) {
    const faceGrp = new THREE.Group();
    faceGrp.rotation.z = i * 45 * DEG;
    L3.add(faceGrp);

    if (i === 0) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, SPINE_Z1 - 588.0), mats.steelSpine);
      lintel.position.set(R_OCT_FLAT - 1.75, 0, (588.0 + SPINE_Z1) * 0.5);
      faceGrp.add(lintel);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, 45.0 - SPINE_Z0), mats.steelSpine);
      sill.position.set(R_OCT_FLAT - 1.75, 0, (SPINE_Z0 + 45.0) * 0.5);
      faceGrp.add(sill);

      // Trimmed doorframe jambs strictly inside Ø464 oak staves (X in [156, 176], R_max = 214.2 < 232!)
      for (const sy of [-1, 1]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(20.0, 3.5, 543.0), mats.steelSpine);
        jamb.position.set(166.0, sy * 122.0, 316.5);
        faceGrp.add(jamb);
      }

      // 8x Frame N52 Magnet Strike Discs along ±33.3° jamb arcs + 4x Lintel/Sill Bosses
      for (const zMag of [82, 238, 394, 550]) {
        for (const sy of [-1, 1]) {
          const strike = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 3), mats.steelSpine);
          strike.position.set(171.5, sy * 112.5, zMag);
          strike.rotation.z = sy * 33.3 * DEG;
          faceGrp.add(strike);

          const mag = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 3.0, 14), mats.nickelMagnet);
          mag.rotation.z = Math.PI * 0.5 + sy * 33.3 * DEG;
          mag.position.set(173.5, sy * 114.0, zMag);
          faceGrp.add(mag);
        }
      }
      for (const zB of [594.0, 38.0]) {
        for (const sy of [-56.0, 56.0]) {
          const boss = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 3.0, 14), mats.nickelMagnet);
          boss.rotation.z = Math.PI * 0.5;
          boss.position.set(203.5, sy, zB);
          faceGrp.add(boss);
        }
      }
    } else if (i === 7 || i === 6) {
      const isDiag = i % 2 === 1;
      const topZ = isDiag ? 654.85 : SPINE_Z1;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.5, OCT_FACE_W, topZ - SPINE_Z0), mats.steelSpine.clone());
      wall.position.set(R_OCT_FLAT - 1.75, 0, (SPINE_Z0 + topZ) * 0.5);
      faceGrp.add(wall);
      spineCutawayMeshes.push(wall);
    } else {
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

  const bulkShape = buildRegularOctagonShape(394.0, false);
  const bulkhead = new THREE.Mesh(new THREE.ExtrudeGeometry(bulkShape, { depth: 10.0, bevelEnabled: false }), mats.steelSpine);
  bulkhead.position.z = 285.0;
  L3.add(bulkhead);

  // 4x Vertical Spine Drain Standpipes closing the 393 mm vertical gap (Z = 275.0 .. 668.0) + bulkhead grommets
  for (const ang of [45, 135, 225, 315]) {
    const { arm, drop } = SPINE_DRAIN_DROPS[ang];
    const standCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(arm[0], arm[1], 668.0),
      new THREE.Vector3(drop[0], drop[1], 625.0),
      new THREE.Vector3(drop[0], drop[1], 295.0),
      new THREE.Vector3(drop[0], drop[1], 275.0),
    ]);
    L3.add(new THREE.Mesh(new THREE.TubeGeometry(standCurve, 16, 5.2, 8, false), mats.drainTube));
    const grom = new THREE.Mesh(new THREE.TorusGeometry(6.2, 1.5, 6, 12), mats.beltRubber);
    grom.position.set(drop[0], drop[1], 295.0);
    L3.add(grom);
  }

  // =========================================================================
  // L4: Ø464 mm 36-FLUTE ESPRESSO OAK CLADDING + N52 MAGNETIC EAST SERVICE DOOR
  // =========================================================================
  const L4 = explodeLayers.L4.group;
  const staveItems = [];
  const eastDoorGroup = new THREE.Group();
  L4.add(eastDoorGroup);

  const nFlutes = 36;
  const cladOuterR = 232.0;
  const cladMidR = 219.5;
  const flutePitchArc = (2 * Math.PI * cladOuterR) / nFlutes;
  const staveGeoFull = new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 674.0, 12);
  staveGeoFull.rotateX(Math.PI * 0.5);
  const staveGeoDoor = new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 543.0, 12);
  staveGeoDoor.rotateX(Math.PI * 0.5);

  for (let i = 0; i < nFlutes; i++) {
    const angDeg = i * (360 / nFlutes);
    const wrappedDeg = angDeg > 180 ? angDeg - 360 : angDeg;
    const rad = angDeg * DEG;
    const isEastDoor = Math.abs(wrappedDeg) <= 35.0;
    const isSeCutaway = wrappedDeg < -35.0 && wrappedDeg >= -125.0;

    if (isEastDoor) {
      const doorStave = new THREE.Mesh(staveGeoDoor, mats.oakStaveDoor);
      doorStave.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 316.5);
      doorStave.castShadow = true;
      doorStave.receiveShadow = true;
      eastDoorGroup.add(doorStave);

      const topPlug = new THREE.Mesh(new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 112.0, 12), mats.oakStaveBack);
      topPlug.rotation.x = Math.PI * 0.5;
      topPlug.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 644.0);
      L4.add(topPlug);
      staveItems.push({ mesh: topPlug, rad, baseR: cladMidR });

      const botPlug = new THREE.Mesh(new THREE.CylinderGeometry(flutePitchArc * 0.49, flutePitchArc * 0.49, 19.0, 12), mats.oakStaveBack);
      botPlug.rotation.x = Math.PI * 0.5;
      botPlug.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 35.5);
      L4.add(botPlug);
      staveItems.push({ mesh: botPlug, rad, baseR: cladMidR });
    } else {
      const mat = isSeCutaway ? mats.oakStaveCutaway : mats.oakStaveBack;
      const stave = new THREE.Mesh(staveGeoFull, mat);
      stave.position.set(cladMidR * Math.cos(rad), cladMidR * Math.sin(rad), 363.0);
      stave.castShadow = true;
      stave.receiveShadow = true;
      L4.add(stave);
      staveItems.push({ mesh: stave, rad, baseR: cladMidR });
    }
  }

  const doorBackArc = new THREE.Mesh(
    new THREE.CylinderGeometry(208, 208, 530, 16, 1, true, -35 * DEG, 70 * DEG),
    mats.steelSpine
  );
  doorBackArc.rotation.x = Math.PI * 0.5;
  doorBackArc.rotation.y = Math.PI * 0.5;
  doorBackArc.position.z = 316.5;
  eastDoorGroup.add(doorBackArc);

  // 2x Internal curved stave retention ribs + 8x Door N52 magnet discs & retainer cups
  for (const zRib of [56.0, 576.0]) {
    const ribArc = new THREE.Mesh(
      new THREE.CylinderGeometry(211.0, 211.0, 10.0, 16, 1, true, -35 * DEG, 70 * DEG),
      mats.darkAnodized
    );
    ribArc.rotation.x = Math.PI * 0.5;
    ribArc.rotation.y = Math.PI * 0.5;
    ribArc.position.z = zRib;
    eastDoorGroup.add(ribArc);
  }
  for (const zMag of [82, 238, 394, 550]) {
    for (const sy of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 2.2, 14), mats.ss304);
      cup.rotation.z = Math.PI * 0.5 + sy * 33.3 * DEG;
      cup.position.set(173.4, sy * 113.9, zMag);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 3.0, 14), mats.nickelMagnet);
      mag.rotation.z = Math.PI * 0.5 + sy * 33.3 * DEG;
      mag.position.set(172.6, sy * 113.4, zMag);
      eastDoorGroup.add(cup, mag);
    }
  }

  // Decoupled East door pose & explode offset so 5-Sec Pull and Exploded DFM never overwrite each other!
  let explodeDr = 0.0;
  let doorPose = { dx: 0.0, dy: 0.0, rotZ: 0.0 };
  function syncEastDoorTransform() {
    eastDoorGroup.position.set(explodeDr * 1.38 + doorPose.dx, doorPose.dy, 0);
    eastDoorGroup.rotation.z = doorPose.rotZ;
  }

  // =========================================================================
  // L5: DEEP VAULT CORE SHUFFLER BLADE + 3-STAGE ACCURIDE + STATIONARY GM4108 + 54-SLOT DRUM
  // =========================================================================
  const L5 = explodeLayers.L5.group;

  // 4x Bulkhead L-Feet + Stage 1 outerRail + Stage 2 midRail
  const midSlideMeshes = [];
  for (const sy of [-1, 1]) {
    for (const bx of [-135.0, 135.0]) {
      const lFoot = new THREE.Mesh(new THREE.BoxGeometry(24.0, 16.0, 10.0), mats.steelSpine);
      lFoot.position.set(bx, sy * 91.0, 300.0);
      L5.add(lFoot);
    }
    const outerRail = new THREE.Mesh(new THREE.BoxGeometry(350.0, 10.0, 42.0), mats.steelSpine);
    outerRail.position.set(0, sy * 90.0, 326.0);
    const ballCage = new THREE.Mesh(new THREE.BoxGeometry(336.0, 2.0, 32.0), mats.darkAnodized);
    ballCage.position.set(0, sy * 84.5, 326.0);
    L5.add(outerRail, ballCage);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(330.0, 6.0, 30.0), mats.ss304);
    midRail.position.set(0, sy * 83.5, 326.0);
    L5.add(midRail);
    midSlideMeshes.push(midRail);
  }

  // Floating 8x Mill-Max 0981 Blind-Mate Pogo Dock + Stationary Pedestal + Shore 30A Grommets
  const pogoCrossTie = new THREE.Mesh(new THREE.BoxGeometry(10.0, 186.0, 16.0), mats.steelSpine);
  pogoCrossTie.position.set(-166.0, 0, 326.0);
  L5.add(pogoCrossTie);
  for (const sy of [-28.0, 28.0]) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(8.0, 12.0, 60.0), mats.ss304);
    riser.position.set(-158.0, sy, 354.0);
    L5.add(riser);
    const grom = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 5.0, 12), mats.siliconeAmber);
    grom.rotation.z = Math.PI * 0.5;
    grom.position.set(-151.5, sy * 0.93, 375.0);
    L5.add(grom);
  }
  const pogoCarrierPlate = new THREE.Mesh(new THREE.BoxGeometry(4.0, 86.0, 28.0), mats.ss304);
  pogoCarrierPlate.position.set(-154.0, 0, 375.0);
  L5.add(pogoCarrierPlate);

  const pogoDock = new THREE.Group();
  pogoDock.position.set(-144.0, 0, 375.0);
  L5.add(pogoDock);
  pogoDock.add(new THREE.Mesh(new THREE.BoxGeometry(14.0, 72.0, 24.0), mats.pcbGreen));
  const pogoPins = [];
  for (let i = 0; i < 8; i++) {
    const isInterlock = i === 0;
    const len = isInterlock ? 10.5 : 12.0; // Pin #0 shortened -1.5 mm for zero-arc INTERLOCK!
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, len, 8), mats.goldPin);
    pin.rotation.z = Math.PI * 0.5;
    const baseX = isInterlock ? 8.25 : 9.0;
    pin.position.set(baseX, -28 + i * 8, 0);
    pin.userData.baseX = baseX;
    pogoDock.add(pin);
    pogoPins.push(pin);
  }
  const interlockLedMesh = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 12), mats.interlockLed);
  interlockLedMesh.position.set(6, -34, 14);
  pogoDock.add(interlockLedMesh);

  // Moving Core Blade Assembly (slides +X up to +375 mm on 3-stage Accuride rails!)
  const coreSlideGroup = new THREE.Group();
  L5.add(coreSlideGroup);

  // Stage 3 innerRail + over-travel release latches + Carrier Side-Apron Brackets closing 7 mm tray gap!
  for (const sy of [-1, 1]) {
    const innerRail = new THREE.Mesh(new THREE.BoxGeometry(330.0, 5.0, 20.0), mats.ss304);
    innerRail.position.set(0.0, sy * 78.0, 326.0);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(18.0, 3.0, 10.0), mats.darkAnodized);
    latch.position.set(168.0, sy * 78.0, 326.0);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(294.0, 3.5, 36.0), mats.ss304);
    apron.position.set(16.0, sy * 75.5, 318.0);
    coreSlideGroup.add(innerRail, latch, apron);
  }

  const carrierTray = new THREE.Mesh(new THREE.BoxGeometry(294, 152, 4.0), mats.ss304);
  carrierTray.position.set(16, 0, 302.0);
  coreSlideGroup.add(carrierTray);

  for (const bx of [-102, 134]) {
    for (const by of [-68, 68]) {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 11.0, 14.0, 16), mats.siliconeAmber);
      bob.rotation.x = Math.PI * 0.5;
      bob.position.set(bx, by, 311.0);
      coreSlideGroup.add(bob);
    }
  }

  // Stainless Core Shuffler Shell + Mating Rear Pogo Target PCB + 8 Gold Pads + 2 Cones
  const coreFloor = new THREE.Mesh(new THREE.BoxGeometry(286, 135, 3.0), mats.ss304);
  coreFloor.position.set(16, 0, 316.5);
  const coreNorthWall = new THREE.Mesh(new THREE.BoxGeometry(286, 3.0, 256), mats.ss304);
  coreNorthWall.position.set(16, 66.0, 445.0);
  const coreWestWall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 135, 256), mats.ss304);
  coreWestWall.position.set(-125.5, 0, 445.0);
  const coreEastGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 135, 200), mats.ss304Cutaway);
  coreEastGlass.position.set(157.5, 0, 417.0);
  coreEastGlass.renderOrder = 3;
  const coreSouthGlass = new THREE.Mesh(new THREE.BoxGeometry(284, 2.0, 252), mats.ss304Cutaway);
  coreSouthGlass.position.set(16, -66.5, 445.0);
  coreSouthGlass.renderOrder = 3;
  coreSlideGroup.add(coreFloor, coreNorthWall, coreWestWall, coreEastGlass, coreSouthGlass);

  for (const sy of [-65.0, 65.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(8.0, 6.0, 254), mats.ss304);
    post.position.set(155.0, sy, 444.0);
    coreSlideGroup.add(post);
  }

  // Mating rear pogo target PCB on coreWestWall (X = -128.0)
  const targetPcb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 76.0, 26.0), mats.pcbGreen);
  targetPcb.position.set(-128.0, 0, 375.0);
  coreSlideGroup.add(targetPcb);
  for (let i = 0; i < 8; i++) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.8, 12), mats.goldPin);
    pad.rotation.z = Math.PI * 0.5;
    pad.position.set(-129.2, -28 + i * 8, 375.0);
    coreSlideGroup.add(pad);
  }
  for (const sy of [-40.0, 40.0]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 7.0, 10), mats.ss304);
    cone.rotation.z = Math.PI * 0.5;
    cone.position.set(-131.5, sy, 375.0);
    coreSlideGroup.add(cone);
  }

  // Portable stainless bail handles on East/West shoulders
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

  // Twin Vertical Stainless Guide Rods & Tr6x2 Leadscrew Lifters beneath BOTH Combs!
  // Output Comb Lifter (X = -90, Y = -56, Z = 318..560)
  for (const rx of [-112.0, -68.0]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 242.0, 10), mats.ss304);
    rod.rotation.x = Math.PI * 0.5;
    rod.position.set(rx, -56.0, 439.0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 4.0, 10), mats.darkAnodized);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(rx, -56.0, 320.0);
    coreSlideGroup.add(rod, collar);
  }
  const outTieTop = new THREE.Mesh(new THREE.BoxGeometry(58, 8, 4), mats.ss304);
  outTieTop.position.set(-90, -56, 560);
  const outTieBrace = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 4), mats.ss304);
  outTieBrace.position.set(-119, -56, 560);
  const outputCombScrew = buildLeadscrewGroup(242.0, 3.0, 'z', mats);
  outputCombScrew.position.set(-90.0, -56.0, 439.0);
  const outLiftMotor = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 14, 16), mats.copperStator);
  outLiftMotor.rotation.x = Math.PI * 0.5;
  outLiftMotor.position.set(-90.0, -50.0, 325.0);
  coreSlideGroup.add(outTieTop, outTieBrace, outputCombScrew, outLiftMotor);

  // Input Comb Lifter (X = +55, Y = -57.5, Z = 318..562)
  for (const rx of [33.0, 77.0]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 244.0, 10), mats.ss304);
    rod.rotation.x = Math.PI * 0.5;
    rod.position.set(rx, -57.5, 440.0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 4.0, 10), mats.darkAnodized);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(rx, -57.5, 320.0);
    coreSlideGroup.add(rod, collar);
  }
  const inTieTop = new THREE.Mesh(new THREE.BoxGeometry(56, 8, 4), mats.ss304);
  inTieTop.position.set(55, -57.5, 562);
  const inputCombScrew = buildLeadscrewGroup(244.0, 3.0, 'z', mats);
  inputCombScrew.position.set(55.0, -57.5, 440.0);
  const inBevel = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 14), mats.darkAnodized);
  inBevel.position.set(55.0, -57.5, 325.0);
  const inDriveShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 76.0, 8), mats.ss304);
  inDriveShaft.rotation.z = Math.PI * 0.5;
  inDriveShaft.position.set(93.0, -57.5, 325.0);
  const inLiftMotor = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 14, 16), mats.copperStator);
  inLiftMotor.rotation.z = Math.PI * 0.5;
  inLiftMotor.position.set(136.0, -52.0, 330.0);
  coreSlideGroup.add(inTieTop, inputCombScrew, inBevel, inDriveShaft, inLiftMotor);

  function buildCombStage(xCenter, nutY) {
    const grp = new THREE.Group();
    grp.position.set(xCenter, 0, 531.0);
    for (const [x0, x1] of SPEC.deep_54slot_drum_core.combs_and_frr.comb_fingers_x_local_mm) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 96.5, 3.0), mats.ss304);
      f.position.set((x0 + x1) * 0.5, -6.75, -1.5);
      grp.add(f);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(56, 8.0, 6.0), mats.ss304);
    bar.position.set(0, -56.0, -3.0);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 12.0, 12), mats.bronze);
    nut.rotation.x = Math.PI * 0.5;
    nut.position.set(0, nutY, -6.0);
    grp.add(bar, nut);
    for (const bx of [-22.0, 22.0]) {
      const bush = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 16.0, 10), mats.darkAnodized);
      bush.rotation.x = Math.PI * 0.5;
      bush.position.set(bx, nutY, -6.0);
      grp.add(bush);
    }
    coreSlideGroup.add(grp);
    return grp;
  }
  const inputCombGroup = buildCombStage(55.0, -57.5);
  const outputCombGroup = buildCombStage(-90.0, -56.0);

  const vaultInputDeck = buildPlayingCardDeckMesh(mats, 'SE', 17.8);
  inputCombGroup.add(vaultInputDeck);
  const vaultOutputDeck = buildPlayingCardDeckMesh(mats, 'NE', 17.8);
  outputCombGroup.add(vaultOutputDeck);

  // Hinged 1-Latch Ricoh FRR Clamshell + Pivoted Ricoh Pick Bail (+32° East pallet clearance!)
  const clamshellPivot = new THREE.Group();
  clamshellPivot.position.set(155.0, 0, 568.0);
  coreSlideGroup.add(clamshellPivot);

  const clamLid = new THREE.Mesh(new THREE.BoxGeometry(72.0, 126.0, 4.5), mats.ss304);
  clamLid.position.set(-36.0, 0, 7.25);
  clamshellPivot.add(clamLid);

  for (const sy of [-52.0, 52.0]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.0, 44.0), mats.ss304);
    ear.position.set(-25.0, sy, -15.5);
    clamshellPivot.add(ear);
  }

  const pickBailPivot = new THREE.Group();
  pickBailPivot.position.set(-25.0, 0.0, -36.0);
  clamshellPivot.add(pickBailPivot);

  for (const sy of [-1, 1]) {
    const hPin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 8.0, 8), mats.ss304);
    hPin.position.set(0, sy * 50.5, 0);
    const bSpr = buildCoilSpring(3.6, 0.65, 4, 6.0, 'y', mats.bronze);
    bSpr.position.set(0, sy * 47.0, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(31.0, 2.5, 8.0), mats.ss304);
    arm.position.set(-11.07, sy * 50.0, 9.95);
    arm.rotation.y = 0.732;
    pickBailPivot.add(hPin, bSpr, arm);
  }
  const pickShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 104.0, 10), mats.ss304);
  pickShaft.position.set(-22.14, 0, 19.90);
  pickBailPivot.add(pickShaft);

  const ricohPickSpinGroup = new THREE.Group();
  ricohPickSpinGroup.position.set(-22.14, 0, 19.90);
  pickBailPivot.add(ricohPickSpinGroup);
  ricohPickSpinGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.0, 74.0, 20), mats.ricohPick));
  for (let g = -24; g <= 24; g += 12) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.8, 6, 20), mats.ss304);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, g, 0);
    ricohPickSpinGroup.add(ring);
  }

  // Amber Ricoh Brake Roller + Shaft + Twin Pillow Blocks
  const ricohBrakeMesh = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 68.0, 20), mats.ricohBrake);
  ricohBrakeMesh.position.set(107.86, 0, 530.2);
  const brakeShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 130.0, 10), mats.ss304);
  brakeShaft.position.set(107.86, 0, 530.2);
  coreSlideGroup.add(ricohBrakeMesh, brakeShaft);
  for (const sy of [-63.0, 63.0]) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(12.0, 6.0, 14.0), mats.darkAnodized);
    blk.position.set(107.86, sy, 530.2);
    coreSlideGroup.add(blk);
  }

  // Emerald 300 kHz Murata Ultrasonic Pair + U-Yoke + Additive Pulse Beam
  const murataSpine = new THREE.Mesh(new THREE.BoxGeometry(14, 18, 48), mats.darkAnodized);
  murataSpine.position.set(129.0, 56.0, 531.5);
  const murataArmTop = new THREE.Mesh(new THREE.BoxGeometry(10, 64, 4), mats.darkAnodized);
  murataArmTop.position.set(129.0, 28.0, 552.0);
  const murataArmBot = new THREE.Mesh(new THREE.BoxGeometry(10, 64, 4), mats.darkAnodized);
  murataArmBot.position.set(129.0, 28.0, 511.0);
  const murataTop = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.0, 12.0, 16), mats.murataBody);
  murataTop.rotation.x = Math.PI * 0.5;
  murataTop.position.set(129.0, 0, 545.0);
  const murataBot = murataTop.clone();
  murataBot.position.set(129.0, 0, 518.0);
  const murataBeamMesh = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 22.0, 16, 1, true), mats.murataBeam);
  murataBeamMesh.rotation.x = Math.PI * 0.5;
  murataBeamMesh.position.set(129.0, 0, 531.5);
  murataBeamMesh.renderOrder = 3;
  coreSlideGroup.add(murataSpine, murataArmTop, murataArmBot, murataTop, murataBot, murataBeamMesh);

  // Exact R = 38.0 mm Analytical C-Chute + 3 Structural Brackets
  const chuteSegs = 16;
  for (let i = 0; i < chuteSegs; i++) {
    const a0 = (i / chuteSegs) * ALPHA_END;
    const a1 = ((i + 1) / chuteSegs) * ALPHA_END;
    const pA = new THREE.Vector3(CHUTE_CX + (R_CHUTE + 1.5) * Math.sin(a0), 0, CHUTE_CZ + (R_CHUTE + 1.5) * Math.cos(a0));
    const pB = new THREE.Vector3(CHUTE_CX + (R_CHUTE + 1.5) * Math.sin(a1), 0, CHUTE_CZ + (R_CHUTE + 1.5) * Math.cos(a1));
    const seg = new THREE.Mesh(new THREE.BoxGeometry(pA.distanceTo(pB) + 1.2, 96, 1.8), mats.ss304);
    seg.position.copy(pA).add(pB).multiplyScalar(0.5);
    seg.rotation.y = -Math.atan2(pB.z - pA.z, pB.x - pA.x);
    coreSlideGroup.add(seg);
  }
  for (const [bx, bz, bw, bh] of [
    [118.0, 549.0, 8, 8],
    [149.0, 514.0, 12, 10],
    [122.0, 480.0, 8, 8],
  ]) {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(bw, 18, bh), mats.ss304);
    cb.position.set(bx, 56.5, bz);
    coreSlideGroup.add(cb);
  }

  // Stationary GM4108 Rear Shaft Flange, Hollow Cantilever Spindle & 12 Copper Stator Coils (FIXED in coreSlideGroup!)
  const rearFlange = new THREE.Mesh(new THREE.CylinderGeometry(36.0, 36.0, 6.0, 24), mats.ss304);
  rearFlange.position.set(DRUM_CX, 61.5, DRUM_CZ);
  const statorSpindle = new THREE.Mesh(new THREE.CylinderGeometry(13.0, 13.0, 98.0, 20), mats.darkAnodized);
  statorSpindle.position.set(DRUM_CX, 12.5, DRUM_CZ);
  coreSlideGroup.add(rearFlange, statorSpindle);

  for (const sx of [-24, 24]) {
    for (const sz of [-24, 24]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 4.0, 8), mats.darkAnodized);
      cap.position.set(DRUM_CX + sx, 58.0, DRUM_CZ + sz);
      coreSlideGroup.add(cap);
    }
  }

  const statorGroup = new THREE.Group();
  statorGroup.position.set(DRUM_CX, -28.0, DRUM_CZ);
  coreSlideGroup.add(statorGroup);
  for (let c = 0; c < 12; c++) {
    const a = (c / 12) * Math.PI * 2;
    const coil = new THREE.Mesh(new THREE.BoxGeometry(11.0, 22.0, 7.2), mats.copperStator);
    coil.position.set(Math.cos(a) * 19.0, 0, Math.sin(a) * 19.0);
    coil.rotation.y = -a;
    statorGroup.add(coil);
  }
  const motorCoreRing = new THREE.Mesh(new THREE.TorusGeometry(19.0, 4.2, 10, 28), mats.copperStator);
  motorCoreRing.rotation.x = Math.PI * 0.5;
  statorGroup.add(motorCoreRing);

  // Rotating 188.4 mm 54-Slot Drum Rotor (spins smoothly AROUND the stationary copper stator!)
  const drumPivot = new THREE.Group();
  drumPivot.position.set(DRUM_CX, 0.0, DRUM_CZ);
  coreSlideGroup.add(drumPivot);

  const hubRingShape = new THREE.Shape();
  hubRingShape.absarc(0, 0, 34.0, 0, Math.PI * 2, false);
  const hubHole = new THREE.Path();
  hubHole.absarc(0, 0, 26.0, 0, Math.PI * 2, true);
  hubRingShape.holes.push(hubHole);
  const hubGeo = new THREE.ExtrudeGeometry(hubRingShape, { depth: 94.0, bevelEnabled: false, curveSegments: 32 });
  hubGeo.rotateX(Math.PI * 0.5);
  hubGeo.translate(0, 47.0, 0);
  drumPivot.add(new THREE.Mesh(hubGeo, mats.drumHub));

  for (const by of [44.0, -42.0]) {
    const brg = new THREE.Mesh(new THREE.TorusGeometry(24.5, 2.0, 8, 28), mats.ss304);
    brg.rotation.x = Math.PI * 0.5;
    brg.position.set(0, by, 0);
    drumPivot.add(brg);
  }

  // All 54 silver 5052 Al radial fins split cleanly by 14 mm center plow groove
  const finGeoHalf = new THREE.BoxGeometry(60.2, 39.0, 0.75);
  const finInst = new THREE.InstancedMesh(finGeoHalf, mats.drumFins, 108);
  const dummy = new THREE.Object3D();
  for (let s = 0; s < 54; s++) {
    const a = (s / 54) * Math.PI * 2;
    for (let side = 0; side < 2; side++) {
      dummy.position.set(Math.cos(a) * 64.1, side === 0 ? -26.5 : 26.5, Math.sin(a) * 64.1);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      finInst.setMatrixAt(s * 2 + side, dummy.matrix);
    }
  }
  finInst.instanceMatrix.needsUpdate = true;
  drumPivot.add(finInst);

  // 54 drum slot cards with exact analytical orientation Math.PI - a (0.000000° entry & 9:00 flat exit error!)
  const drumSlotCards = [];
  for (let s = 0; s < 54; s++) {
    const a = ((s + 0.5) / 54) * Math.PI * 2;
    const card = buildSinglePlayingCardMesh(mats, 'SE');
    card.position.set(Math.cos(a) * R_SLOT_CARD, 0, Math.sin(a) * R_SLOT_CARD);
    card.rotation.set(0, Math.PI - a, 0);
    card.visible = false;
    drumPivot.add(card);
    drumSlotCards.push(card);
  }

  // Translucent PTFE Outer Shroud + 3 Standoffs anchored to coreNorthWall
  const shroudMesh = new THREE.Mesh(new THREE.CylinderGeometry(97.0, 97.0, 98.0, 48, 1, true, 0.72, 3.72), mats.ptfeShroud);
  shroudMesh.position.set(DRUM_CX, 0.0, DRUM_CZ);
  shroudMesh.renderOrder = 3;
  coreSlideGroup.add(shroudMesh);

  for (const angD of [155, 235, 315]) {
    const a = angD * DEG;
    const so = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 18.0, 10), mats.ss304);
    so.position.set(DRUM_CX + 98.5 * Math.cos(a), 56.0, DRUM_CZ + 98.5 * Math.sin(a));
    coreSlideGroup.add(so);
  }

  // Non-Clipping 9:00 Curved-Plow Cam Linkage (plowPivot at (-58, 0, 444)) + Shortened Plow Bridge
  const plowPivot = new THREE.Group();
  plowPivot.position.set(-58.0, 0.0, 444.0);
  coreSlideGroup.add(plowPivot);

  const plowPts = [
    [0, 0],
    [8, -7],
    [15, -15],
    [19, -24],
    [22, -34],
  ];
  for (let i = 0; i < plowPts.length - 1; i++) {
    const [x0, z0] = plowPts[i];
    const [x1, z1] = plowPts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 1.0, 11.0, 2.0), mats.ss304);
    seg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    seg.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    plowPivot.add(seg);
  }
  const plowShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 70.0, 10), mats.ss304);
  plowShaft.position.set(0, 29.5, 0);
  const plowCrank = new THREE.Mesh(new THREE.BoxGeometry(18.0, 3.0, 6.0), mats.ss304);
  plowCrank.position.set(-9.0, 55.0, 0);
  plowPivot.add(plowShaft, plowCrank);

  const plowBrg = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.0, 5.0, 14), mats.bronze);
  plowBrg.position.set(-58.0, 62.0, 444.0);
  const plowMotor = new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.0, 11.0, 16), mats.copperStator);
  plowMotor.position.set(-68.0, 58.0, 476.0);
  const plowCamDisc = new THREE.Mesh(new THREE.CylinderGeometry(9.0, 9.0, 4.0, 14), mats.bronze);
  plowCamDisc.position.set(-68.0, 52.0, 476.0);
  const plowPushrod = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.5, 34.0), mats.ss304);
  coreSlideGroup.add(plowBrg, plowMotor, plowCamDisc, plowPushrod);

  // Shortened non-clipping 11 mm plow bridge (+6.0 mm clear of Output Comb!)
  const unloadGuide = new THREE.Mesh(new THREE.BoxGeometry(11.0, 96.0, 2.0), mats.ss304);
  unloadGuide.position.set(-55.0, 0, 422.0);
  unloadGuide.rotation.y = 0.15;
  const guideBrk = new THREE.Mesh(new THREE.BoxGeometry(10.0, 18.0, 4.0), mats.ss304);
  guideBrk.position.set(-55.0, 56.0, 422.0);
  coreSlideGroup.add(unloadGuide, guideBrk);

  function setPlowEngage(engageFrac) {
    const f = clamp(engageFrac, 0, 1);
    const ang = lerp(0.785, 0.0, f); // +45 deg retracted (+6.55 mm clear of cards!) -> 0 deg engaged
    plowPivot.rotation.y = ang;
    plowCamDisc.rotation.y = -f * Math.PI;
    const cx = -58.0 - 16.0 * Math.cos(ang);
    const cz = 444.0 + 16.0 * Math.sin(ang);
    const ex = -68.0 + 6.5 * Math.cos(-f * Math.PI);
    const ez = 476.0 - 6.5 * Math.sin(-f * Math.PI);
    plowPushrod.position.set((cx + ex) * 0.5, 54.0, (cz + ez) * 0.5);
    plowPushrod.rotation.y = -Math.atan2(ex - cx, ez - cz);
  }
  setPlowEngage(0.0);

  // Active flying peel card + 4-card pooled flat unload glide meshes!
  const flyingPeelCard = buildSinglePlayingCardMesh(mats, 'SE');
  flyingPeelCard.visible = false;
  coreSlideGroup.add(flyingPeelCard);
  const flyingUnloadCards = [];
  for (let i = 0; i < 4; i++) {
    const fc = buildSinglePlayingCardMesh(mats, 'SE');
    fc.visible = false;
    coreSlideGroup.add(fc);
    flyingUnloadCards.push(fc);
  }

  function setVaultCombDeckColor(which, deckId) {
    const mat = mats.cardBacks[deckId] || mats.cardBacks.SE;
    if (which === 'input') vaultInputDeck.material[0] = mat;
    else vaultOutputDeck.material[0] = mat;
  }

  function setDrumCardColor(deckId) {
    const mat = mats.cardBacks[deckId] || mats.cardBacks.SE;
    flyingPeelCard.material[4] = mat;
    for (let i = 0; i < 4; i++) flyingUnloadCards[i].material[4] = mat;
    for (let s = 0; s < 54; s++) drumSlotCards[s].material[4] = mat;
  }

  function setCombHeights(inputZ, outputZ) {
    inputCombGroup.position.z = inputZ;
    outputCombGroup.position.z = outputZ;
    inputCombScrew.rotation.z = (inputZ - 531.0) * Math.PI;
    outputCombScrew.rotation.z = (outputZ - 531.0) * Math.PI;
  }

  function setPickBailOpen(frac) {
    pickBailPivot.rotation.y = clamp(frac, 0, 1) * 32.0 * DEG;
  }
  function setPickBailAngle(deg) {
    setPickBailOpen(deg / 32.0);
  }
  setPickBailOpen(1.0);

  // =========================================================================
  // L6: CENTRAL ROTARY BRIDGE (Ø340) + BI-PARTING AIRLOCK + PARK-POCKET + ARMS + CORNERS
  // =========================================================================
  const L6 = explodeLayers.L6.group;

  // Inner Acoustic Partition Plate (with North Scissor Notch!) & Bi-Parting Airlock + Drive
  const partShape = buildRegularOctagonShape(364.0, false);
  const apPath = new THREE.Path();
  apPath.moveTo(-130, -52);
  apPath.lineTo(-130, 62);
  apPath.lineTo(131, 62);
  apPath.lineTo(131, 46);
  apPath.lineTo(95, 46);
  apPath.lineTo(95, -52);
  apPath.closePath();
  partShape.holes.push(apPath);
  const partitionPlate = new THREE.Mesh(new THREE.ExtrudeGeometry(partShape, { depth: 18.0, bevelEnabled: false }), mats.steelSpine);
  partitionPlate.position.z = 595.0;
  L6.add(partitionPlate);

  // Underside Airlock linear guide tracks, GM2804 motor, opposing GT2 belt & 8° bronze wedges
  const alTrackW = new THREE.Mesh(new THREE.BoxGeometry(8.0, 224.0, 6.0), mats.ss304);
  alTrackW.position.set(-136.0, 5.0, 592.0);
  const alTrackE = new THREE.Mesh(new THREE.BoxGeometry(8.0, 220.0, 6.0), mats.ss304);
  alTrackE.position.set(134.0, 5.0, 592.0);
  const alMotor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 14, 16), mats.copperStator);
  alMotor.rotation.x = Math.PI * 0.5;
  alMotor.position.set(144.0, 86.0, 587.5);
  const airlockDrivePulley = buildPulleyGroup(5.1, 6.6, 5.0, 'z', mats);
  airlockDrivePulley.position.set(144.0, 86.0, 592.0);
  const airlockIdlerPulley = buildPulleyGroup(5.1, 6.6, 5.0, 'z', mats);
  airlockIdlerPulley.position.set(144.0, -76.0, 592.0);
  const alBelt = buildClosedBeltLoopXY(144.0, 86.0, 5.1, 144.0, -76.0, 5.1, 592.0, 5.0, 1.4, mats.beltRubber);
  L6.add(alTrackW, alTrackE, alMotor, airlockDrivePulley, airlockIdlerPulley, alBelt);

  for (const wx of [-80.0, 80.0]) {
    for (const [wy, rx] of [
      [63.0, 0.14],
      [-53.0, -0.14],
    ]) {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 5), mats.bronze);
      wedge.position.set(wx, wy, 612.5);
      wedge.rotation.x = rx;
      L6.add(wedge);
    }
  }

  function buildAirlockLeaf(isNorth) {
    const g = new THREE.Group();
    g.position.set(0, isNorth ? 34.0 : -24.0, 605.0);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(260.0, 58.0, 14.0), mats.ss304));
    const lip = new THREE.Mesh(new THREE.BoxGeometry(260.0, 3.0, 13.0), mats.feltAcoustic);
    lip.position.y = isNorth ? -28.0 : 28.0;
    g.add(lip);
    for (const sx of [-136.0, 134.0]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(12.0, 18.0, 14.0), mats.darkAnodized);
      shoe.position.set(sx, 0, -6.0);
      g.add(shoe);
    }
    L6.add(g);
    return g;
  }
  const leafNGroup = buildAirlockLeaf(true);
  const leafSGroup = buildAirlockLeaf(false);

  // Stationary Slewing Lower Race + Stationary GM3506 Theta Motor + Meshed 18T Bronze Pinion
  const lowerRaceShape = new THREE.Shape();
  lowerRaceShape.absarc(0, 0, 168.0, 0, Math.PI * 2, false);
  const lowerRaceHole = new THREE.Path();
  lowerRaceHole.absarc(0, 0, 150.0, 0, Math.PI * 2, true);
  lowerRaceShape.holes.push(lowerRaceHole);
  const lowerRace = new THREE.Mesh(new THREE.ExtrudeGeometry(lowerRaceShape, { depth: 11.0, bevelEnabled: false, curveSegments: 48 }), mats.steelSpine);
  lowerRace.position.z = 615.0;
  L6.add(lowerRace);

  const thetaMotorEar = new THREE.Mesh(new THREE.BoxGeometry(44.0, 44.0, 18.0), mats.steelSpine);
  thetaMotorEar.position.set(-168.0, -69.5, 604.0);
  thetaMotorEar.rotation.z = 202.5 * DEG;
  const thetaMotor = new THREE.Mesh(new THREE.CylinderGeometry(20.0, 20.0, 18.0, 20), mats.copperStator);
  thetaMotor.rotation.x = Math.PI * 0.5;
  thetaMotor.position.set(-172.30, -71.37, 611.0);
  const thetaShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 20.0, 10), mats.ss304);
  thetaShaft.rotation.x = Math.PI * 0.5;
  thetaShaft.position.set(-172.30, -71.37, 623.0);
  const thetaPinion = buildSpurGearGroup(15.0, 18, 9.0, 3.0, mats.bronze, mats.bronze);
  thetaPinion.position.set(-172.30, -71.37, 630.5);
  L6.add(thetaMotorEar, thetaMotor, thetaShaft, thetaPinion);

  // Central Rotary Indexing Bridge Rotor (±135°) + Rotating 72T Slewing Ring Gear
  const bridgeRotor = new THREE.Group();
  L6.add(bridgeRotor);

  const ringGear72 = buildSpurGearGroup(171.5, 72, 9.0, 150.0, mats.ss304, mats.ss304);
  ringGear72.position.z = 630.5;
  bridgeRotor.add(ringGear72);

  for (const sx of [-142.0, 142.0]) {
    for (const sy of [-56.0, 56.0]) {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(18.0, 14.0, 3.0), mats.steelSpine);
      riser.position.set(sx, sy, 635.5);
      bridgeRotor.add(riser);
    }
  }

  // Stage 0 Frame + Top DryLin Rails + S-Axis GM2804 Motor + GT2 Belt
  for (const sy of [-1, 1]) {
    const s0Rail = new THREE.Mesh(new THREE.BoxGeometry(312, 10, 22), mats.steelSpine);
    s0Rail.position.set(0, sy * 56.0, 647.0);
    const s0Lin = new THREE.Mesh(new THREE.BoxGeometry(310, 7, 4), mats.ss304);
    s0Lin.position.set(0, sy * 56.0, 660.0);
    bridgeRotor.add(s0Rail, s0Lin);
  }
  const s0BackTie = new THREE.Mesh(new THREE.BoxGeometry(12, 122, 22), mats.steelSpine);
  s0BackTie.position.set(-152, 0, 647.0);
  const s0FrontTie = new THREE.Mesh(new THREE.BoxGeometry(10, 122, 12), mats.steelSpine);
  s0FrontTie.position.set(152, 0, 640.0);
  const s0Motor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 16, 16), mats.copperStator);
  s0Motor.rotation.x = Math.PI * 0.5;
  s0Motor.position.set(-142.0, 34.0, 647.0);
  const s0DrivePulley = buildPulleyGroup(5.1, 6.6, 5.0, 'z', mats);
  s0DrivePulley.position.set(-142.0, 48.0, 654.0);
  const s0IdlerPulley = buildPulleyGroup(5.1, 6.6, 5.0, 'z', mats);
  s0IdlerPulley.position.set(148.0, 48.0, 654.0);
  const s0Belt = buildClosedBeltLoopXY(-142.0, 48.0, 5.1, 148.0, 48.0, 5.1, 654.0, 5.0, 1.4, mats.beltRubber);
  bridgeRotor.add(s0BackTie, s0FrontTie, s0Motor, s0DrivePulley, s0IdlerPulley, s0Belt);

  // RECONCILED Stage 1 Telescoping Beam (L = 264.0 mm, x in [-132, +132], stage1X(s) law -> R_max <= 167.50 mm!)
  const bridgeStage1 = new THREE.Group();
  bridgeRotor.add(bridgeStage1);

  // 4x Stage 0->1 Linear Slide Blocks (Reconciled C-03: x = -112 & +20 on North, x = -112 & -78 on South!)
  for (const [bx, by] of [
    [-112.0, 56.0],
    [20.0, 56.0],
    [-112.0, -56.0],
    [-78.0, -56.0],
  ]) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(18.0, 11.0, 7.0), mats.darkAnodized);
    blk.position.set(bx, by, 661.5);
    bridgeStage1.add(blk);
  }
  // North High-Beam Truss (Y = +57.5, Z = 664..702)
  const s1NorthLo = new THREE.Mesh(new THREE.BoxGeometry(264, 6, 7), mats.ss304);
  s1NorthLo.position.set(0, 57.5, 667.5);
  const s1NorthHi = new THREE.Mesh(new THREE.BoxGeometry(264, 6, 7), mats.ss304);
  s1NorthHi.position.set(0, 57.5, 698.5);
  bridgeStage1.add(s1NorthLo, s1NorthHi);
  for (const tx of [-126, -42, 42, 126]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 26), mats.ss304);
    st.position.set(tx, 57.5, 683.0);
    bridgeStage1.add(st);
  }
  // South Overhead Gooseneck Rail (Y = -44.0, Z = 696.5..702.5)
  const s1SouthHi = new THREE.Mesh(new THREE.BoxGeometry(258, 6, 6), mats.ss304);
  s1SouthHi.position.set(3.0, -44.0, 699.5);
  const s1SouthRiser = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 38), mats.ss304);
  s1SouthRiser.position.set(-124.0, -56.0, 681.5);
  const s1SouthJog = new THREE.Mesh(new THREE.BoxGeometry(10, 18, 6), mats.ss304);
  s1SouthJog.position.set(-124.0, -50.0, 699.5);
  bridgeStage1.add(s1SouthHi, s1SouthRiser, s1SouthJog);

  // Upper UHMW Swing-Gate Nose Roller at exact reconciled (+132.0, 0.0, 700.0) (r = 5.0 mm!)
  const noseRoller = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 94.0, 14), mats.ptfeShroud);
  noseRoller.position.set(132.0, 0.0, 700.0);
  const noseAxle = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 108.0, 8), mats.ss304);
  noseAxle.position.set(132.0, 6.0, 700.0);
  bridgeStage1.add(noseRoller, noseAxle);

  // Stage 2 Fork Carriage + Visible Tr6x2 Leadscrew + Traveling Nut + 8x Twin-Plane Box-Scissor Z + 8 Pins!
  const bridgeStage2 = new THREE.Group();
  bridgeRotor.add(bridgeStage2);

  // Reconciled C-03: 2x Stage 1->2 slide blocks at local x = -32.0 & -6.0 (100% overlap across s in [-90, +250]!)
  for (const bx of [-32.0, -6.0]) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(14.0, 9.0, 11.0), mats.darkAnodized);
    blk.position.set(bx, 57.5, 698.5);
    bridgeStage2.add(blk);
  }
  const s2TopBar = new THREE.Mesh(new THREE.BoxGeometry(119.0, 10.0, 6.5), mats.ss304);
  s2TopBar.position.set(22.5, 54.0, 699.25);
  const bridgeZLeadscrew = buildLeadscrewGroup(106.0, 3.0, 'x', mats);
  bridgeZLeadscrew.position.set(23.0, 54.0, 699.5);
  const zMotor = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 11.0, 14.0, 16), mats.copperStator);
  zMotor.rotation.z = Math.PI * 0.5;
  zMotor.position.set(86.0, 54.0, 699.5);
  const bridgeZNut = new THREE.Group();
  bridgeZNut.position.set(71.18, 54.0, 699.5);
  const nutCyl = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 11.0, 12), mats.bronze);
  nutCyl.rotation.z = Math.PI * 0.5;
  bridgeZNut.add(nutCyl, new THREE.Mesh(new THREE.BoxGeometry(9.0, 10.0, 8.0), mats.bronze));
  bridgeStage2.add(s2TopBar, bridgeZLeadscrew, zMotor, bridgeZNut);

  const boxLinksT1A = [];
  const boxLinksT1B = [];
  const boxLinksT2A = [];
  const boxLinksT2B = [];
  const linkGeo = new THREE.BoxGeometry(104.0, 1.5, 6.0);
  for (let p = 0; p < 2; p++) {
    const l1a = new THREE.Mesh(linkGeo, mats.ss304);
    const l1b = new THREE.Mesh(linkGeo, mats.ss304);
    const l2a = new THREE.Mesh(linkGeo, mats.ss304);
    const l2b = new THREE.Mesh(linkGeo, mats.ss304);
    bridgeStage2.add(l1a, l1b, l2a, l2b);
    boxLinksT1A.push(l1a);
    boxLinksT1B.push(l1b);
    boxLinksT2A.push(l2a);
    boxLinksT2B.push(l2b);
  }
  const boxPins = [];
  const pinGeo = new THREE.CylinderGeometry(1.75, 1.75, 9.6, 8);
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(pinGeo, mats.darkAnodized);
    bridgeStage2.add(p);
    boxPins.push(p);
  }
  const bridgeBotSlider = new THREE.Mesh(new THREE.BoxGeometry(9.0, 9.0, 7.0), mats.darkAnodized);
  bridgeStage2.add(bridgeBotSlider);

  const bridgeForkCradleGroup = new THREE.Group();
  bridgeStage2.add(bridgeForkCradleGroup);
  const cradleBar = new THREE.Mesh(new THREE.BoxGeometry(68.0, 9.0, 5.0), mats.ss304);
  cradleBar.position.set(0, 47.5, 0);
  const cradleTrack = new THREE.Mesh(new THREE.BoxGeometry(108.0, 8.0, 5.0), mats.ss304);
  cradleTrack.position.set(20.5, 54.0, 0);
  bridgeForkCradleGroup.add(cradleBar, cradleTrack);
  for (const px of [-22.0, 22.0]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 4.5, 10), mats.ss304);
    pin.rotation.x = Math.PI * 0.5;
    pin.position.set(px, 47.5, 4.75);
    bridgeForkCradleGroup.add(pin);
  }

  function setBridgeState(deg, sMm, zPalBot) {
    bridgeRotor.rotation.z = deg * DEG;
    thetaPinion.rotation.z = -deg * DEG * (72 / 18);

    const s1X = stage1X(sMm);
    bridgeStage1.position.x = s1X;
    s0DrivePulley.rotation.z = s1X / 5.1;
    s0IdlerPulley.rotation.z = s1X / 5.1;
    bridgeStage2.position.x = sMm;

    const zTop = 699.5;
    const xFix = -32.0;
    const L = 104.0;
    const dropH = Math.max(18.0, zTop - zPalBot);
    const sinA = Math.min(0.92, dropH / (2 * L));
    const ang = Math.asin(sinA);
    const cosA = Math.cos(ang);
    const xNut = xFix + L * cosA;
    const xMid = xFix + L * 0.5 * cosA;
    const tierH = dropH * 0.5;

    bridgeZNut.position.x = xNut;
    bridgeZLeadscrew.rotation.x = (xNut - 71.18) * Math.PI;
    bridgeBotSlider.position.set(xNut, 54.0, zPalBot);

    const z1 = zTop - tierH * 0.5;
    const z2 = zTop - tierH * 1.5;
    for (let p = 0; p < 2; p++) {
      boxLinksT1A[p].position.set(xMid, p === 0 ? 50.8 : 57.2, z1);
      boxLinksT1A[p].rotation.y = ang;
      boxLinksT1B[p].position.set(xMid, p === 0 ? 52.6 : 55.4, z1);
      boxLinksT1B[p].rotation.y = -ang;
      boxLinksT2A[p].position.set(xMid, p === 0 ? 50.8 : 57.2, z2);
      boxLinksT2A[p].rotation.y = ang;
      boxLinksT2B[p].position.set(xMid, p === 0 ? 52.6 : 55.4, z2);
      boxLinksT2B[p].rotation.y = -ang;
    }

    boxPins[0].position.set(xFix, 54.0, zTop);
    boxPins[1].position.set(xNut, 54.0, zTop);
    boxPins[2].position.set(xMid, 54.0, z1);
    boxPins[3].position.set(xFix, 54.0, zTop - tierH);
    boxPins[4].position.set(xNut, 54.0, zTop - tierH);
    boxPins[5].position.set(xMid, 54.0, z2);
    boxPins[6].position.set(xFix, 54.0, zPalBot);
    boxPins[7].position.set(xNut, 54.0, zPalBot);

    bridgeForkCradleGroup.position.z = zPalBot - 2.5;
  }
  setBridgeState(-45, 0, 674.0);

  // Widened 90° North Passive Park-Pocket (inner clear t in [-47.5, +51.5] + tapered SS pins!)
  const parkPocket = new THREE.Group();
  parkPocket.rotation.z = 90 * DEG;
  L6.add(parkPocket);
  for (const st of [-50.5, 54.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(92, 6, 36), mats.steelArmShell);
    rail.position.set(249, st, 676);
    parkPocket.add(rail);
  }
  const parkBot = new THREE.Mesh(new THREE.BoxGeometry(92, 111, 3), mats.steelArmShell);
  parkBot.position.set(249, 2.0, 658);
  const parkEnd = new THREE.Mesh(new THREE.BoxGeometry(3, 111, 36), mats.steelArmShell);
  parkEnd.position.set(294.5, 2.0, 676);
  const parkFlange = new THREE.Mesh(new THREE.BoxGeometry(6.35, 126, 52), mats.steelSpine);
  parkFlange.position.set(206.2, 2.0, 676);
  parkPocket.add(parkBot, parkEnd, parkFlange);
  for (const sy of [-40.0, 45.5]) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(88, 12, 10.5), mats.ss304);
    ledge.position.set(249, sy, 664.75);
    parkPocket.add(ledge);
  }
  for (const px of [228.0, 272.0]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.4, 7.5, 12), mats.ss304);
    pin.rotation.x = Math.PI * 0.5;
    pin.position.set(px, 47.5, 673.75);
    parkPocket.add(pin);
  }

  // 4 Tapered Cardinal Stiffener Ribs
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

  // 4 Hollow Diagonal Spider Arms + Spoke Sleds + Corner Cartridges (L6) & Bezels/Caps/HitProxies (L8)
  const L8 = explodeLayers.L8.group;
  const corners = {};
  const swingGates = {};
  const sleds = {};
  const spokeDrivePulleys = {};
  const spokeIdlerPulleys = {};
  const cornerFx = {};
  const hitProxies = [];

  for (const st of SPEC.corner_portals_4x.stations) {
    const id = st.id;
    const rad = st.angle_deg * DEG;

    // --- Hollow Diagonal Spider Arm (L6) ---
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

    const armTop = new THREE.Mesh(new THREE.BoxGeometry(armLen, 132.0, 3.0), mats.steelArmLid);
    armTop.position.set(armMidR, 0, 713.35);
    armTop.renderOrder = 3;
    armGrp.add(armTop);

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

    // Isolated Sub-Rail Pads + Extended DryLin N17 Rails (R = 206..498)
    for (const sy of [-38, 38]) {
      const subPad = new THREE.Mesh(new THREE.BoxGeometry(224.0, 10.0, 4.15), mats.darkAnodized);
      subPad.position.set(315.0, sy, 659.925);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(292.0, 8.0, 6.0), mats.ss304);
      rail.position.set(352.0, sy, 665.0);
      armGrp.add(subPad, rail);
    }

    // Dedicated Open-Center 304L Spoke Sled Carriage + 4 DryLin Pillow Blocks + Bronze Belt Clamp!
    const sledGrp = new THREE.Group();
    sledGrp.position.x = R_STATION;
    armGrp.add(sledGrp);
    for (const bx of [-38.0, -2.0]) {
      for (const by of [-38.0, 38.0]) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(18.0, 13.0, 7.5), mats.darkAnodized);
        blk.position.set(bx, by, 665.5);
        sledGrp.add(blk);
      }
    }
    for (const by of [-38.0, 38.0]) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(74.0, 10.0, 2.0), mats.ss304);
      ledge.position.set(-4.0, by, 669.0);
      sledGrp.add(ledge);
    }
    const sledTie = new THREE.Mesh(new THREE.BoxGeometry(10.0, 88.0, 3.0), mats.ss304);
    sledTie.position.set(-40.0, 0, 668.5);
    const beltClamp = new THREE.Mesh(new THREE.BoxGeometry(12.0, 5.5, 8.0), mats.bronze);
    beltClamp.position.set(-24.0, -47.0, 665.0);
    sledGrp.add(sledTie, beltClamp);
    sleds[id] = sledGrp;

    // Relocated Under-Arm GM2804 Boot (t = -44, clears Bridge!) + Pulleys + Closed Belt Loop!
    const motorBoot = new THREE.Mesh(new THREE.BoxGeometry(44.0, 42.0, 22.0), mats.steelArmShell);
    motorBoot.position.set(222.0, -36.0, 643.85);
    const spokeMotor = new THREE.Mesh(new THREE.CylinderGeometry(17.0, 17.0, 16.0, 16), mats.copperStator);
    spokeMotor.rotation.x = Math.PI * 0.5;
    spokeMotor.position.set(216.0, -44.0, 645.0);
    const spokeShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 24.0, 10), mats.ss304);
    spokeShaft.rotation.x = Math.PI * 0.5;
    spokeShaft.position.set(216.0, -44.0, 658.0);
    const drivePulley = buildPulleyGroup(3.6, 5.2, 6.0, 'z', mats);
    drivePulley.position.set(216.0, -44.0, 665.0);
    const snubPulley = buildPulleyGroup(3.0, 4.4, 6.0, 'z', mats);
    snubPulley.position.set(420.0, -44.0, 665.0);
    const idlerPulley = buildPulleyGroup(3.6, 5.2, 6.0, 'z', mats);
    idlerPulley.position.set(482.0, -44.0, 665.0);
    const idlerTab = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 3), mats.ss304);
    idlerTab.position.set(482.0, -42.0, 660.5);
    const spokeBelt = buildClosedBeltLoopXY(216.0, -44.0, 3.6, 482.0, -44.0, 3.6, 665.0, 6.0, 1.3, mats.beltRubber);
    armGrp.add(motorBoot, spokeMotor, spokeShaft, drivePulley, snubPulley, idlerPulley, idlerTab, spokeBelt);
    spokeDrivePulleys[id] = drivePulley;
    spokeIdlerPulleys[id] = idlerPulley;

    // Internal Partitioned 5/16" Drain Conduit sloping 9.47°
    const drainCurve = new THREE.LineCurve3(new THREE.Vector3(427, -56.25, 705.35), new THREE.Vector3(198, -56.25, 668.0));
    armGrp.add(new THREE.Mesh(new THREE.TubeGeometry(drainCurve, 8, 5.5, 10, false), mats.drainTube));
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(armLen, 1.5, 50.0), mats.steelArmShell);
    baffle.position.set(armMidR, -48.75, 684.85);
    armGrp.add(baffle);

    // Passive Swing-Gate with Hinge Clevises, Pin, Rolled Knuckles & Torsion Springs
    for (const sy of [-56.5, 56.5]) {
      const clev = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), mats.ss304);
      clev.position.set(206.5, sy, 709.35);
      armGrp.add(clev);
    }
    const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 120.0, 10), mats.ss304);
    hingePin.position.set(203.0, 0, 709.35);
    armGrp.add(hingePin);
    for (const sy of [-28.0, 28.0]) {
      const sp = buildCoilSpring(4.2, 0.75, 5, 10.0, 'y', mats.ss304);
      sp.position.set(203.0, sy, 709.35);
      armGrp.add(sp);
    }

    const gatePivot = new THREE.Group();
    gatePivot.position.set(203.0, 0, 709.35);
    armGrp.add(gatePivot);
    const gateFelt = new THREE.Mesh(new THREE.BoxGeometry(2.5, 108.0, 51.5), mats.feltAcoustic);
    gateFelt.position.set(1.25, 0, -25.75);
    const gateSteel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 108.0, 51.5), mats.ss304);
    gateSteel.position.set(3.5, 0, -25.75);
    gatePivot.add(gateFelt, gateSteel);
    for (const sy of [-44.0, 44.0]) {
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 12.0, 10), mats.ss304);
      kn.position.set(0, sy, 0);
      gatePivot.add(kn);
    }
    swingGates[id] = gatePivot;

    // --- Corner Cartridge Housing (L6) ---
    const cartGrp = new THREE.Group();
    cartGrp.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 0);
    cartGrp.rotation.z = rad;
    L6.add(cartGrp);

    const cartFloor = new THREE.Mesh(new THREE.BoxGeometry(240, 164, 3.0), mats.steelArmShell);
    cartFloor.position.set(62, 0, 640.0);
    cartFloor.castShadow = true;
    const stepPlate = new THREE.Mesh(new THREE.BoxGeometry(3.0, 164.0, 19.35), mats.steelArmShell);
    stepPlate.position.set(-58.0, 0, 648.175);
    cartGrp.add(cartFloor, stepPlate);
    for (const sy of [-75.0, 75.0]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(3.0, 14.0, 57.0), mats.steelArmShell);
      cheek.position.set(-58.0, sy, 686.35);
      cartGrp.add(cheek);
    }

    const nosePan = new THREE.Mesh(new THREE.BoxGeometry(118, 146, 2.5), mats.ss304);
    nosePan.position.set(115, 0, 724.0);
    nosePan.rotation.y = 0.035;
    cartGrp.add(nosePan);

    // Perimeter 2° Drip Troughs + Sump + Welded 304L Gutter Elbow sealing flush into arm drain!
    for (const sy of [-72.5, 72.5]) {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(112.0, 7.0, 2.0), mats.ss304);
      tr.position.set(2.0, sy, 719.5);
      tr.rotation.y = 0.035;
      cartGrp.add(tr);
    }
    const sump = new THREE.Mesh(new THREE.BoxGeometry(8.0, 150.0, 4.5), mats.ss304);
    sump.position.set(-54.0, 0, 716.2);
    sump.rotation.x = 0.021;
    const elbowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-54.0, -56.25, 715.0),
      new THREE.Vector3(-55.2, -56.25, 708.5),
      new THREE.Vector3(-58.0, -56.25, 705.35),
    ]);
    const gutterElbow = new THREE.Mesh(new THREE.TubeGeometry(elbowCurve, 10, 5.6, 10, false), mats.ss304);
    const gutterFerrule = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 8.0, 12), mats.bronze);
    gutterFerrule.rotation.z = Math.PI * 0.5;
    gutterFerrule.position.set(-58.0, -56.25, 705.35);
    cartGrp.add(sump, gutterElbow, gutterFerrule);

    // Corner Enclosure Shroud (opaque matte espresso in Dining, glass cutaway in X-Ray!)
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

    // Stationary Nose Linear Guide Rails (r = -40..+165) + Cap Carrier Slider + Cam-Ramp + Upper Belt!
    for (const sy of [-1, 1]) {
      const nRail = new THREE.Mesh(new THREE.BoxGeometry(205.0, 6.0, 5.0), mats.ss304);
      nRail.position.set(62.5, sy * 68.5, 727.0);
      const lTrack = new THREE.Mesh(new THREE.BoxGeometry(205.0, 2.0, 18.0), mats.ss304);
      lTrack.position.set(62.5, sy * 72.5, 733.0);
      cartGrp.add(nRail, lTrack);
      for (const rx of [-34.0, 62.5, 158.0]) {
        const sBrk = new THREE.Mesh(new THREE.BoxGeometry(10.0, 9.0, 7.0), mats.steelArmShell);
        sBrk.position.set(rx, sy * 75.5, 727.0);
        cartGrp.add(sBrk);
      }
    }
    const capSliderGroup = new THREE.Group();
    cartGrp.add(capSliderGroup);
    for (const sx of [-34.0, 34.0]) {
      for (const sy of [-68.5, 68.5]) {
        const pb = new THREE.Mesh(new THREE.BoxGeometry(14.0, 10.0, 8.0), mats.darkAnodized);
        pb.position.set(sx, sy, 727.0);
        capSliderGroup.add(pb);
      }
    }
    for (const sy of [-1, 1]) {
      const sBar = new THREE.Mesh(new THREE.BoxGeometry(84.0, 3.0, 7.0), mats.ss304);
      sBar.position.set(0, sy * 66.0, 728.0);
      capSliderGroup.add(sBar);
      for (const sx of [-36.0, 36.0]) {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.0, 14.0), mats.ss304);
        fork.position.set(sx, sy * 63.0, 732.0);
        capSliderGroup.add(fork);
      }
    }
    const syncBar = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 134.0, 8), mats.ss304);
    syncBar.position.set(38.0, 0, 727.0);
    capSliderGroup.add(syncBar);

    const capCamRampGroup = new THREE.Group();
    cartGrp.add(capCamRampGroup);
    for (const sy of [-65.0, 65.0]) {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(88.0, 2.5, 10.0), mats.bronze);
      wedge.position.set(0, sy, 731.5);
      capCamRampGroup.add(wedge);
    }

    const capBeltDrive = buildPulleyGroup(5.1, 6.5, 5.0, 'z', mats);
    capBeltDrive.position.set(162.0, 74.5, 728.0);
    const capBeltIdler = buildPulleyGroup(5.1, 6.5, 5.0, 'z', mats);
    capBeltIdler.position.set(-36.0, 74.5, 728.0);
    const capBelt = buildClosedBeltLoopXY(162.0, 74.5, 5.1, -36.0, 74.5, 5.1, 728.0, 5.0, 1.4, mats.beltRubber);
    const xferVertShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 62.0, 8), mats.ss304);
    xferVertShaft.rotation.x = Math.PI * 0.5;
    xferVertShaft.position.set(162.0, 74.5, 697.0);
    const miterBox = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), mats.darkAnodized);
    miterBox.position.set(162.0, 74.5, 668.0);
    cartGrp.add(capBeltDrive, capBeltIdler, capBelt, xferVertShaft, miterBox);

    // Bolted GM3506 + 20T/36T Closed Belt + Horizontal TR8x2 Leadscrew + Traveling Nut + Fixed-Inboard X-Scissor!
    const cornerMotor = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 20.5, 20.0, 18), mats.copperStator);
    cornerMotor.rotation.z = Math.PI * 0.5;
    cornerMotor.position.set(146.0, 28.0, 668.0);
    const mVert = new THREE.Mesh(new THREE.BoxGeometry(4.0, 44.0, 32.0), mats.ss304);
    mVert.position.set(135.0, 28.0, 657.5);
    const mFoot = new THREE.Mesh(new THREE.BoxGeometry(28.0, 44.0, 3.5), mats.ss304);
    mFoot.position.set(148.0, 28.0, 643.25);
    const rearXfer = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 48.0, 8), mats.ss304);
    rearXfer.position.set(162.0, 51.0, 668.0);
    const cornerDrivePulley = buildPulleyGroup(6.4, 8.2, 6.0, 'x', mats);
    cornerDrivePulley.position.set(126.0, 28.0, 668.0);
    const cornerScrewPulley = buildPulleyGroup(11.4, 13.2, 6.0, 'x', mats);
    cornerScrewPulley.position.set(126.0, 0.0, 647.5);
    const cornerBelt = buildClosedBeltLoopYZ(126.0, 28.0, 668.0, 6.4, 0.0, 647.5, 11.4, 6.0, 1.5, mats.beltRubber);
    const cornerLeadscrew = buildLeadscrewGroup(184.0, 4.0, 'x', mats);
    cornerLeadscrew.position.set(38.0, 0.0, 647.5);
    cartGrp.add(cornerMotor, mVert, mFoot, rearXfer, cornerDrivePulley, cornerScrewPulley, cornerBelt, cornerLeadscrew);

    for (const bx of [-52.0, 118.0]) {
      const pb = new THREE.Mesh(new THREE.BoxGeometry(10.0, 20.0, 14.0), mats.darkAnodized);
      pb.position.set(bx, 0, 648.5);
      cartGrp.add(pb);
    }
    for (const sy of [-64.0, 64.0]) {
      const clev = new THREE.Mesh(new THREE.BoxGeometry(12.0, 10.0, 12.0), mats.ss304);
      clev.position.set(-55.0, sy, 647.5);
      cartGrp.add(clev);
    }

    const scissorDriveNut = new THREE.Group();
    scissorDriveNut.position.set(58.47, 0, 0);
    const scNutCyl = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.0, 14.0, 14), mats.bronze);
    scNutCyl.rotation.z = Math.PI * 0.5;
    scNutCyl.position.z = 647.5;
    const scYoke = new THREE.Mesh(new THREE.BoxGeometry(9.0, 134.0, 6.0), mats.ss304);
    scYoke.position.z = 647.5;
    scissorDriveNut.add(scNutCyl, scYoke);
    cartGrp.add(scissorDriveNut);

    const scissorLinks = [];
    for (let k = 0; k < 4; k++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(114.0, 2.6, 8.0), mats.ss304);
      cartGrp.add(sl);
      scissorLinks.push(sl);
    }
    const scissorMidPins = [];
    for (let k = 0; k < 2; k++) {
      const mp = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 9.0, 8), mats.darkAnodized);
      cartGrp.add(mp);
      scissorMidPins.push(mp);
    }

    const liftCarrierGroup = new THREE.Group();
    cartGrp.add(liftCarrierGroup);
    const scissorTopSliders = [];
    for (const sy of [-64.0, 64.0]) {
      const sTrack = new THREE.Mesh(new THREE.BoxGeometry(118.0, 6.0, 5.0), mats.ss304);
      sTrack.position.set(2.0, sy, 0);
      const tSl = new THREE.Mesh(new THREE.BoxGeometry(9.0, 8.0, 7.0), mats.darkAnodized);
      tSl.position.set(58.47, sy, 0);
      liftCarrierGroup.add(sTrack, tSl);
      scissorTopSliders.push(tSl);
    }
    const outBeam = new THREE.Mesh(new THREE.BoxGeometry(12.0, 132.0, 5.0), mats.ss304);
    outBeam.position.set(44.0, 0, 0);
    const liftRiser = new THREE.Mesh(new THREE.BoxGeometry(74.0, 60.0, 4.5), mats.ss304);
    liftRiser.position.set(5.0, 0, 2.25);
    const liftPlaten = new THREE.Mesh(new THREE.BoxGeometry(68.0, 64.0, 2.0), mats.ss304);
    liftPlaten.position.set(0, 0, 5.5);
    liftCarrierGroup.add(outBeam, liftRiser, liftPlaten);

    // 4x Stationary Outrigger Towers + Telescoping Plungers + Rising Bronze Finger-Valley Collar!
    const outriggerPlungers = [];
    const outriggerSprings = [];
    const collarShape = makeRoundedRectShape(99.8, 123.8, 7.5);
    collarShape.holes.push(makeRoundedRectPath(77.6, 103.6, 6.0, 0, 0, 0, false));
    const valleyCollar = new THREE.Mesh(
      new THREE.ExtrudeGeometry(collarShape, { depth: 6.5, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 1.4, bevelSegments: 2 }),
      mats.bronze
    );
    valleyCollar.position.set(0, 0, 714.5);
    valleyCollar.castShadow = true;
    valleyCollar.receiveShadow = true;
    cartGrp.add(valleyCollar);

    for (const ox of [-43.0, 43.0]) {
      for (const oy of [-56.0, 56.0]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.0, 73.0, 10), mats.ss304);
        tower.rotation.x = Math.PI * 0.5;
        tower.position.set(ox, oy, 678.0);
        const stopFl = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 2.0, 10), mats.bronze);
        stopFl.rotation.x = Math.PI * 0.5;
        stopFl.position.set(ox, oy, 713.5);
        cartGrp.add(tower, stopFl);

        const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 48.0, 8), mats.ss304);
        guideRod.rotation.x = Math.PI * 0.5;
        guideRod.position.set(ox, oy, -24.0);
        valleyCollar.add(guideRod);

        const ear = new THREE.Mesh(new THREE.BoxGeometry(12.0, 12.0, 5.0), mats.ss304);
        ear.position.set(ox, oy, 0);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 7.0, 10), mats.bronze);
        barrel.rotation.x = Math.PI * 0.5;
        barrel.position.set(ox, oy, 3.5);
        const plunger = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 1.0, 8), mats.ss304);
        plunger.rotation.x = Math.PI * 0.5;
        plunger.position.set(ox, oy, 5.0);
        const spr = buildCoilSpring(3.0, 0.55, 5, 10.5, 'z', mats.ss304);
        spr.position.set(ox, oy, 5.0);
        liftCarrierGroup.add(ear, barrel, plunger, spr);
        outriggerPlungers.push(plunger);
        outriggerSprings.push(spr);
      }
    }

    // --- Satin-Bronze Bezel, 2200K Hairline, Flush Cap + Drop-Tabs & Interactive Affordances (L8) ---
    const bezelGrp = new THREE.Group();
    bezelGrp.position.set(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), 0);
    bezelGrp.rotation.z = rad;
    L8.add(bezelGrp);

    const bezShape = makeRoundedRectShape(120.0, 144.0, 11.5);
    bezShape.holes.push(makeRoundedRectPath(100.8, 124.8, 8.0, 0, 0, 0, false));
    const bezMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bezShape, { depth: 7.4, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.7, bevelSegments: 2 }),
      mats.bronze
    );
    bezMesh.position.z = 741.6;
    bezMesh.castShadow = true;
    bezMesh.receiveShadow = true;
    bezelGrp.add(bezMesh);

    const hairShape = makeRoundedRectShape(102.6, 126.6, 8.3);
    hairShape.holes.push(makeRoundedRectPath(100.4, 124.4, 7.8, 0, 0, 0, false));
    const hairMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(hairShape, { depth: 1.4, bevelEnabled: false }), mats.amberGlow[id]);
    hairMesh.position.z = 748.4;
    bezelGrp.add(hairMesh);

    // Flush Oak Cap + 4x Welded Drop-Tabs + MR74ZZ Cam Bearings + Silicone Wiper
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0, Z_TOP - 6.0);
    bezelGrp.add(capGroup);

    const capOakShape = makeRoundedRectShape(100.0, 124.0, 7.6);
    const capOakGeo = new THREE.ExtrudeGeometry(capOakShape, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 2 });
    const cPos = capOakGeo.attributes.position;
    const cUv = capOakGeo.attributes.uv;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const stX = R_STATION * cosR;
    const stY = R_STATION * sinR;
    for (let i = 0; i < cPos.count; i++) {
      const lx = cPos.getX(i);
      const ly = cPos.getY(i);
      cUv.setXY(i, (stX + lx * cosR - ly * sinR + 760) / 1520, (stY + lx * sinR + ly * cosR + 760) / 1520);
    }
    cUv.needsUpdate = true;

    const capOakMesh = new THREE.Mesh(capOakGeo, mats.oakCap);
    capOakMesh.position.z = 2.3;
    capOakMesh.castShadow = true;
    capOakMesh.receiveShadow = true;
    const capBack = new THREE.Mesh(new THREE.BoxGeometry(96, 120, 2.2), mats.ss304);
    capBack.position.z = 1.1;
    capGroup.add(capOakMesh, capBack);

    for (const tx of [-36.0, 36.0]) {
      for (const ty of [-59.0, 59.0]) {
        const tab = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.0, 7.5), mats.ss304);
        tab.position.set(tx, ty, -3.5);
        const brg = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 2.5, 10), mats.ss304);
        brg.position.set(tx, Math.sign(ty) * 61.8, -6.5);
        capGroup.add(tab, brg);
      }
    }
    const wiperShape = makeRoundedRectShape(100.8, 124.8, 7.8);
    wiperShape.holes.push(makeRoundedRectPath(99.4, 123.4, 7.4, 0, 0, 0, false));
    const wiper = new THREE.Mesh(new THREE.ExtrudeGeometry(wiperShape, { depth: 1.6, bevelEnabled: false }), mats.beltRubber);
    wiper.position.z = 0.4;
    capGroup.add(wiper);

    // Interactive Hover Halo, Click Ripple & O(8) Invisible Raycast Hit Proxies (L8)
    const hoverShape = makeRoundedRectShape(128.0, 152.0, 14.0);
    hoverShape.holes.push(makeRoundedRectPath(122.0, 146.0, 12.0, 0, 0, 0, false));
    const doorHoverRing = new THREE.Mesh(new THREE.ShapeGeometry(hoverShape, 12), mats.hoverRing[id]);
    doorHoverRing.position.z = Z_TOP + 0.55;
    doorHoverRing.renderOrder = 5;
    bezelGrp.add(doorHoverRing);

    const ripShape = makeRoundedRectShape(125.2, 149.2, 13.0);
    ripShape.holes.push(makeRoundedRectPath(120.0, 144.0, 11.5, 0, 0, 0, false));
    const clickRippleMesh = new THREE.Mesh(new THREE.ShapeGeometry(ripShape, 12), mats.clickRipple[id]);
    clickRippleMesh.position.z = Z_TOP + 0.80;
    clickRippleMesh.renderOrder = 5;
    bezelGrp.add(clickRippleMesh);

    const doorHitProxy = new THREE.Mesh(new THREE.BoxGeometry(156.0, 176.0, 26.0), mats.invisibleHitTarget);
    doorHitProxy.position.set(0, 0, Z_TOP + 2.0);
    doorHitProxy.userData = { interactive: true, cornerId: id, kind: 'door' };
    bezelGrp.add(doorHitProxy);

    const deckHitProxy = new THREE.Mesh(new THREE.BoxGeometry(92.0, 114.0, 32.0), mats.invisibleHitTarget);
    deckHitProxy.position.set(0, 0, Z_TOP + 18.0);
    deckHitProxy.userData = { interactive: true, cornerId: id, kind: 'deck' };
    bezelGrp.add(deckHitProxy);

    hitProxies.push(doorHitProxy, deckHitProxy);
    cornerFx[id] = {
      doorHoverRing,
      clickRipple: clickRippleMesh,
      hoverMat: mats.hoverRing[id],
      rippleMat: mats.clickRipple[id],
      doorHitProxy,
      deckHitProxy,
    };

    corners[id] = {
      id,
      angleDeg: st.angle_deg,
      capGroup,
      valleyCollar,
      liftCarrierGroup,
      scissorLinks,
      amberMat: mats.amberGlow[id],
      setState(capR, capZTop, liftZBot, collarZBot, glow) {
        capGroup.position.set(capR, 0, capZTop - 6.0);
        const dropFrac = clamp((749.3 - capZTop) / 10.0, 0, 1);
        capSliderGroup.position.x = capR;
        capCamRampGroup.position.x = capR + dropFrac * 14.0;
        capBeltDrive.rotation.z = (capR + dropFrac * 14.0) / 5.1;
        capBeltIdler.rotation.z = capBeltDrive.rotation.z;

        valleyCollar.position.z = collarZBot;
        const zCarrierTop = liftZBot - 6.5;
        liftCarrierGroup.position.z = zCarrierTop;

        const hPlunger = clamp(collarZBot - zCarrierTop, 0.8, 10.5);
        for (let p = 0; p < 4; p++) {
          outriggerPlungers[p].scale.y = hPlunger;
          outriggerPlungers[p].position.z = hPlunger * 0.5;
          outriggerSprings[p].scale.z = hPlunger / 10.5;
          outriggerSprings[p].position.z = hPlunger * 0.5;
        }

        const zBot = 647.5;
        const rFix = -55.0;
        const L = 114.0;
        const h = Math.max(10.0, zCarrierTop - zBot);
        const ang = Math.asin(Math.min(0.92, h / L));
        const cosA = Math.cos(ang);
        const rSlide = rFix + L * cosA;
        const rMid = rFix + L * 0.5 * cosA;
        const zMid = zBot + h * 0.5;

        scissorDriveNut.position.x = rSlide;
        scissorTopSliders[0].position.x = rSlide;
        scissorTopSliders[1].position.x = rSlide;

        const screwAng = (rSlide - 58.47) * Math.PI;
        cornerLeadscrew.rotation.x = screwAng;
        cornerScrewPulley.rotation.x = screwAng;
        cornerDrivePulley.rotation.x = screwAng * (36 / 20);

        scissorLinks[0].position.set(rMid, -62.5, zMid);
        scissorLinks[0].rotation.y = -ang;
        scissorLinks[1].position.set(rMid, -65.5, zMid);
        scissorLinks[1].rotation.y = ang;
        scissorLinks[2].position.set(rMid, 62.5, zMid);
        scissorLinks[2].rotation.y = -ang;
        scissorLinks[3].position.set(rMid, 65.5, zMid);
        scissorLinks[3].rotation.y = ang;
        scissorMidPins[0].position.set(rMid, -64.0, zMid);
        scissorMidPins[1].position.set(rMid, 64.0, zMid);

        mats.amberGlow[id].emissiveIntensity = glow;
        mats.amberGlow[id].color.setHex(glow > 0.05 ? 0xffb85c : 0x5c4629);
      },
    };
  }

  // =========================================================================
  // L7: 54" x 54" SUPERELLIPSE TABLETOP WITH SWISS CHAMFER & BULLNOSE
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

  const bullnoseRings = [
    { a: A_SE - 24.0, z: Z_SLAB_BOT },
    { a: A_SE, z: Z_SLAB_BOT + 24.0 },
    { a: A_SE, z: Z_TOP - 6.0 },
  ];
  for (let i = 1; i <= 5; i++) {
    const t = (i / 5) * (Math.PI * 0.5);
    bullnoseRings.push({ a: A_SE - 6.0 + 6.0 * Math.cos(t), z: Z_TOP - 6.0 + 6.0 * Math.sin(t) });
  }
  const slabPerimeter = new THREE.Mesh(buildSuperellipseLoft(bullnoseRings, 128), mats.oakSlab);
  slabPerimeter.castShadow = true;
  slabPerimeter.receiveShadow = true;
  slabPerimeter.renderOrder = 4;
  L7.add(slabPerimeter);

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

  const rimPts = [];
  for (let i = 0; i <= 128; i++) {
    const th = (i / 128) * Math.PI * 2;
    const r = superellipseRadius(th, A_SE, N_SE);
    rimPts.push(new THREE.Vector3(r * Math.cos(th), r * Math.sin(th), Z_TOP - 2.0));
  }
  L7.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts), mats.slabEdgeLine));

  // =========================================================================
  // 4 MOVING FORK-PALLETS + 4 COLORED PLAYING CARD DECKS + HOVER GLOW SHELLS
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

    // Deck hover elevation halo shell attached directly to each deck!
    const deckGlowGroup = new THREE.Group();
    const dRingShape = makeRoundedRectShape(74.5, 99.9, 6.2);
    dRingShape.holes.push(makeRoundedRectPath(68.5, 93.9, 4.5, 0, 0, 0, false));
    const dRingMesh = new THREE.Mesh(new THREE.ShapeGeometry(dRingShape, 10), mats.deckGlowShell[id]);
    dRingMesh.position.z = 0.4;
    dRingMesh.renderOrder = 5;
    const dSkirtMat = mats.deckGlowShell[id].clone();
    const dSkirtMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(dRingShape, { depth: 4.5, bevelEnabled: false, curveSegments: 8 }), dSkirtMat);
    dSkirtMesh.position.z = 0.4;
    dSkirtMesh.renderOrder = 5;
    deckGlowGroup.add(dRingMesh, dSkirtMesh);
    dMesh.add(deckGlowGroup);

    cornerFx[id].deckGlowShell = deckGlowGroup;
    cornerFx[id].deckGlowMat = mats.deckGlowShell[id];
    cornerFx[id].deckSkirtMat = dSkirtMat;
  }

  // =========================================================================
  // TOGGLEABLE ARCHITECTURAL DINING ROOM & 6 INDEPENDENTLY-GHOSTABLE CHAIRS
  // =========================================================================
  const roomGroup = new THREE.Group();
  worldRoot.add(roomGroup);

  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(5600, 5600), mats.lvpFloor);
  floorMesh.position.set(-120, -40, 0);
  floorMesh.receiveShadow = true;
  floorMesh.renderOrder = 0;
  roomGroup.add(floorMesh);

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
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1260, 1260),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  contactShadow.position.z = 0.8;
  worldRoot.add(contactShadow);

  const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(2850, 4200), mats.wallGreige);
  eastWall.rotation.set(0, -Math.PI * 0.5, 0);
  eastWall.position.set(1930, -80, 1425);
  eastWall.receiveShadow = true;
  const eastBase = new THREE.Mesh(new THREE.BoxGeometry(16, 4200, 108), mats.baseboardOak);
  eastBase.position.set(1922, -80, 54);
  const outletPlate = new THREE.Mesh(new THREE.BoxGeometry(8, 72, 116), mats.whiteTrim);
  outletPlate.position.set(1925, -180, 330);
  roomGroup.add(eastWall, eastBase, outletPlate);

  const northWallLeft = new THREE.Mesh(new THREE.PlaneGeometry(1550, 2850), mats.wallGreige);
  northWallLeft.rotation.x = Math.PI * 0.5;
  northWallLeft.position.set(-1475, 1892, 1425);
  const northWallRight = new THREE.Mesh(new THREE.PlaneGeometry(920, 2850), mats.wallGreige);
  northWallRight.rotation.x = Math.PI * 0.5;
  northWallRight.position.set(1589, 1892, 1425);
  const northWallHeader = new THREE.Mesh(new THREE.PlaneGeometry(1830, 800), mats.wallGreige);
  northWallHeader.rotation.x = Math.PI * 0.5;
  northWallHeader.position.set(215, 1892, 2450);
  const patioGlassMesh = new THREE.Mesh(new THREE.PlaneGeometry(1760, 1980), mats.patioGlass);
  patioGlassMesh.rotation.x = Math.PI * 0.5;
  patioGlassMesh.position.set(215, 1898, 1025);
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(1860, 48, 74), mats.whiteTrim);
  pTop.position.set(215, 1880, 2050);
  const blindsStack = new THREE.Mesh(new THREE.BoxGeometry(210, 68, 2020), mats.whiteTrim);
  blindsStack.position.set(-565, 1852, 1030);
  roomGroup.add(northWallLeft, northWallRight, northWallHeader, patioGlassMesh, pTop, blindsStack);
  for (const px of [-700, 215, 1129]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(62, 46, 2050), mats.whiteTrim);
    stile.position.set(px, 1882, 1025);
    roomGroup.add(stile);
  }

  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(720, 2057, 875), mats.baseboardOak);
  islandBase.position.set(-2560, -100, 437.5);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(920, 2120, 39), mats.quartzTop);
  islandTop.position.set(-2500, -100, 894.5);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  roomGroup.add(islandBase, islandTop);

  const chandelierGroup = new THREE.Group();
  chandelierGroup.position.set(0, 0, 2140);
  roomGroup.add(chandelierGroup);
  const downRod = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 950, 10), mats.chandelierBronze);
  downRod.rotation.x = Math.PI * 0.5;
  downRod.position.z = 475;
  chandelierGroup.add(downRod, new THREE.Mesh(new THREE.SphereGeometry(34, 16, 16), mats.chandelierBronze));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(275, 10, 10), mats.chandelierBronze);
    arm.position.set(Math.cos(a) * 140, Math.sin(a) * 140, -10);
    arm.rotation.z = a;
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(36, 46, 86, 16), mats.chandelierBulb);
    bulb.rotation.x = Math.PI * 0.5;
    bulb.position.set(Math.cos(a) * 265, Math.sin(a) * 265, 36);
    chandelierGroup.add(arm, bulb);
  }

  // 4 Cardinal Chairs with independent material pairs for per-seat auto-ghosting!
  const cardinalChairs = {};
  for (const ang of [0, 90, 180, 270]) {
    const rad = ang * DEG;
    const pair = mats.cardinalChairMats[ang];
    const ch = buildLadderBackChair(pair.frame, pair.cushion);
    ch.position.set(860 * Math.cos(rad), 860 * Math.sin(rad), 0);
    ch.rotation.z = rad;
    roomGroup.add(ch);
    cardinalChairs[ang] = ch;
  }
  for (const [cx, cy, rot] of [
    [-1380, 1520, -Math.PI * 0.65],
    [1480, 1480, Math.PI * 0.65],
  ]) {
    const ch = buildLadderBackChair(mats.chairFrame, mats.chairCushion);
    ch.position.set(cx, cy, 0);
    ch.rotation.z = rot;
    roomGroup.add(ch);
  }

  // =========================================================================
  // EXPORTED KINEMATIC & VISUAL HELPER SETTERS
  // =========================================================================

  function setSpokeSled(id, rPalletMm) {
    const r = clamp(rPalletMm, 250.0, 485.0);
    sleds[id].position.x = r;
    const ang = (r - 250.0) / 3.6; // Reconciled C-09: pitchR = 3.6 mm!
    spokeDrivePulleys[id].rotation.z = ang;
    spokeIdlerPulleys[id].rotation.z = ang;
  }

  function setSlabOpacity(alpha) {
    const a = clamp(alpha, 0, 1);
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

    const xrayCart = a < 0.85;
    mats.cartridgeShroud.transparent = xrayCart;
    mats.cartridgeShroud.opacity = xrayCart ? 0.22 : 1.0;
    mats.cartridgeShroud.depthWrite = !xrayCart;
    mats.cartridgeShroud.color.setHex(xrayCart ? 0x647890 : 0x261f1b);
    mats.cartridgeShroud.needsUpdate = true;
  }

  function setCladdingMode(mode) {
    const showBack = mode !== 'hidden';
    mats.oakStaveBack.visible = showBack;
    if (mode === 'closed') {
      mats.oakStaveCutaway.transparent = false;
      mats.oakStaveCutaway.opacity = 1.0;
      mats.oakStaveCutaway.depthWrite = true;
      mats.oakStaveCutaway.visible = true;
      mats.oakStaveDoor.transparent = false;
      mats.oakStaveDoor.opacity = 1.0;
      mats.oakStaveDoor.depthWrite = true;
      mats.oakStaveDoor.visible = true;
      eastDoorGroup.visible = true;
      spineCutawayMeshes.forEach((m) => {
        m.material.transparent = false;
        m.material.opacity = 1.0;
        m.material.depthWrite = true;
        m.visible = true;
      });
    } else if (mode === 'open') {
      mats.oakStaveCutaway.transparent = true;
      mats.oakStaveCutaway.opacity = 0.20;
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
        m.material.opacity = 0.14;
        m.material.depthWrite = false;
        m.visible = true;
      });
    } else {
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
    explodeDr = 260.0 * amount;
    for (const item of staveItems) {
      const r = item.baseR + explodeDr;
      item.mesh.position.x = r * Math.cos(item.rad);
      item.mesh.position.y = r * Math.sin(item.rad);
    }
    syncEastDoorTransform();
  }

  function setEastDoorPose(dx, dy, rotZ, forceOpaque = false) {
    doorPose = { dx, dy, rotZ };
    if (forceOpaque) {
      mats.oakStaveDoor.transparent = false;
      mats.oakStaveDoor.opacity = 1.0;
      mats.oakStaveDoor.depthWrite = true;
      mats.oakStaveDoor.visible = true;
      eastDoorGroup.visible = true;
    }
    syncEastDoorTransform();
  }

  function setCardinalChairOpacity(ang, alpha) {
    const pair = mats.cardinalChairMats[ang];
    if (!pair) return;
    const op = clamp(alpha, 0, 1);
    const transp = op < 0.99;
    for (const m of [pair.frame, pair.cushion]) {
      m.transparent = transp;
      m.opacity = op;
      m.depthWrite = !transp;
      m.visible = op > 0.02;
      m.needsUpdate = true;
    }
    cardinalChairs[ang].visible = op > 0.02;
  }

  function setEastChairPull(t, opacityOverride = null) {
    const eastCh = cardinalChairs[0];
    eastCh.position.x = 860 + 450 * t;
    const op = opacityOverride !== null ? opacityOverride : lerp(1.0, 0.16, t);
    setCardinalChairOpacity(0, op);
  }

  function setCoreExtraction(dxMm, clamshellDeg, interlockOn) {
    coreSlideGroup.position.x = dxMm;
    midSlideMeshes.forEach((m) => {
      m.position.x = dxMm * 0.5;
    });
    clamshellPivot.rotation.y = clamshellDeg * DEG;
    const bailTilt = Math.min(1, clamshellDeg / 75.0) * 18.0 * DEG;
    bailHandles[0].rotation.y = -bailTilt;
    bailHandles[1].rotation.y = bailTilt;

    // Spring-loaded pogo pins cleanly relax forward as Core detaches!
    const pinRelax = 2.5 * smootherstep(0, 2.5, dxMm);
    for (const p of pogoPins) {
      p.position.x = p.userData.baseX + pinRelax;
    }

    mats.interlockLed.color.setHex(interlockOn ? 0x22c55e : 0x4b5563);
    mats.interlockLed.emissive.setHex(interlockOn ? 0x22c55e : 0x000000);
    mats.interlockLed.emissiveIntensity = interlockOn ? 2.2 : 0.0;
  }

  function setAirlockOpen(openMm) {
    leafNGroup.position.y = 34.0 + openMm;
    leafSGroup.position.y = -24.0 - openMm;
    const ang = openMm / 5.1;
    airlockDrivePulley.rotation.z = ang;
    airlockIdlerPulley.rotation.z = ang;
  }

  function setSwingGate(id, openFrac) {
    swingGates[id].rotation.y = -clamp(openFrac, 0, 1) * 84.0 * DEG;
  }

  function setCornerHalo(id, mode = 'idle', pulseT = 0) {
    const fx = cornerFx[id];
    if (!fx) return;
    if (mode === 'idle') {
      fx.hoverMat.opacity = 0.0;
      fx.doorHoverRing.scale.setScalar(1.0);
    } else if (mode === 'hover') {
      fx.hoverMat.color.setHex(0xffc97a);
      fx.hoverMat.opacity = 0.72;
      fx.doorHoverRing.scale.setScalar(1.012);
    } else if (mode === 'callable' || mode === 'queued') {
      fx.hoverMat.color.setHex(0xffbe66);
      fx.hoverMat.opacity = 0.28 + 0.20 * (0.5 + 0.5 * Math.sin(pulseT * 3.45));
      fx.doorHoverRing.scale.setScalar(1.0 + 0.01 * Math.sin(pulseT * 3.45));
    } else if (mode === 'active') {
      fx.hoverMat.color.setHex(0xffaa44);
      fx.hoverMat.opacity = 0.55;
      fx.doorHoverRing.scale.setScalar(1.0 + 0.02 * Math.sin(pulseT * 4.5));
    }
  }

  function setDeckHover(id, intensity = 0.0, elevMm = 0.0) {
    const fx = cornerFx[id];
    if (!fx) return;
    const k = clamp(intensity, 0, 1);
    fx.deckGlowMat.opacity = k * 0.80;
    fx.deckSkirtMat.opacity = k * 0.18;
    fx.deckGlowShell.position.z = -elevMm;
    fx.deckGlowShell.scale.setScalar(1.0 + k * 0.025);
  }

  return {
    worldRoot,
    explodeLayers,
    corners,
    pallets,
    decks,
    sleds,
    swingGates,
    roomGroup,
    chandelierGroup,
    eastDoorGroup,
    cardinalChairs,
    drumPivot,
    drumSlotCards,
    flyingPeelCard,
    flyingUnloadCards,
    inputCombGroup,
    outputCombGroup,
    vaultInputDeck,
    vaultOutputDeck,
    ricohPickMesh: ricohPickSpinGroup,
    ricohBrakeMesh,
    pickBailPivot,
    plowPivot,
    murataBeamMat: mats.murataBeam,
    cornerFx,
    hitProxies,
    setBridgeState,
    setSpokeSled,
    setPickBailOpen,
    setPickBailAngle,
    setCombHeights,
    setPlowEngage,
    setVaultCombDeckColor,
    setDrumCardColor,
    setSlabOpacity,
    setCladdingMode,
    setExplode,
    setEastDoorPose,
    setEastChairPull,
    setCardinalChairOpacity,
    setCoreExtraction,
    setAirlockOpen,
    setSwingGate,
    setCornerHalo,
    setDeckHover,
  };
}
