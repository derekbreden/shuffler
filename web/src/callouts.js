import * as THREE from 'three';
import { engToThree } from './spec.js';

// Contextual 3D-projected engineering badges (max 4-5 per camera view, zero clutter!)
export const CALLOUT_SETS = {
  1: [
    { pos: [0, 0, 752], dx: 0, dy: -44, title: 'Ø850 mm Unbroken Oak Center', sub: '54"×54" Superellipse (n=2.8) · 45° Swiss chamfer' },
    { pos: [343, -343, 752], dx: 64, dy: -36, title: 'Flush Corner Portal (4×)', sub: '0.40 mm seam · 6 mm oak-on-304L cap · 2200 K hairline' },
    { pos: [232, 0, 380], dx: 76, dy: -18, title: 'Ø464 mm 36-Flute Oak Pedestal', sub: 'Hidden N52 magnetic East service door' },
    { pos: [388, -160, 14], dx: 68, dy: 24, title: '32" Gusseted Base · 8× Glides', sub: '4.99 psi LVP load · 0.038 mm horiz flex' },
  ],
  2: [
    { pos: [343, -343, 768], dx: -255, dy: -98, title: 'Offered Deck · z = +1.5 mm', sub: 'Locked rigid at 0° TDC (0.083 mm knuckle-tap)' },
    { pos: [382, -304, 749], dx: 96, dy: -54, title: 'Rising 20.6° Bronze Collar', sub: '6 mm valley → 9.5 mm finger undercut for 80yo grip' },
    { pos: [425, -425, 742], dx: 92, dy: 44, title: 'Outward-Tucked Flush Cap', sub: '-10 mm drop, +115 mm radial tuck (+56 mm inside chamfer)' },
    { pos: [305, -380, 751], dx: -255, dy: 52, title: 'Charcoal Merino Wool Baize', sub: '304L 4-tine fork-pallet · 0.8 mm 2200 K hairline' },
  ],
  3: [
    { pos: [240, -240, 695], dx: 78, dy: 22, title: 'Hollow Steel Spider Arm (4×)', sub: '138×60 mm welded box · 9.47° internal 5/16" drain' },
    { pos: [0, 0, 675], dx: -88, dy: -44, title: 'Ø340 mm Rotary Indexing Bridge', sub: '±135° zero-slip-ring · 2-tier box-scissor Z drop' },
    { pos: [0, 260, 685], dx: 78, dy: -42, title: 'Passive 90° Nerts Park-Pocket', sub: 'Zero actuators · 0.0 s idle drum gap across 4 decks' },
    { pos: [460, 0, 705], dx: 82, dy: -16, title: 'Tapered Cardinal Rib (4×)', sub: '14 mm dado · 26.81"–27.75" knee clearance' },
  ],
  4: [
    { pos: [43, 0, 415], dx: 120, dy: 42, title: '188.4 mm 54-Slot Drum', sub: '0.63 mm 5052 Al fins · GM4108 copper hub · TV = 0.000' },
    { pos: [108, 0, 552], dx: 115, dy: -56, title: 'Ricoh FRR Pick & Brake', sub: '88.9 mm long-edge feed · 2.74× buckling margin' },
    { pos: [129, 0, 532], dx: 125, dy: -4, title: '300 kHz Murata Ultrasonic', sub: '-283.5 dBc in 8–65 kHz canine band · 75 kHz FOC' },
    { pos: [-56, 0, 424], dx: -265, dy: -26, title: '9:00 Continuous Curved Plow', sub: '0° bend-free 360° unload onto 3-finger Output Comb' },
    { pos: [76, -78, 125], dx: 110, dy: -24, title: '256 Wh LiFePO₄ + 500 mL Drip', sub: '6.3-month runtime · 25.4 mL/s gravity spill drain' },
  ],
  5: [
    { pos: [390, -140, 695], dx: 88, dy: -58, title: '26.81"–27.75" Cardinal Knee', sub: '453.8 mm radial depth to Ø464 fluted cladding' },
    { pos: [343, -343, 640], dx: -255, dy: 12, title: 'Corner Cartridge Z = 638.5 mm', sub: '25.14" bottom · +24 mm lateral thigh clear' },
    { pos: [340, -180, 18], dx: -255, dy: -48, title: 'Zero-Wobble 32" Baseplate', sub: '367 lb vert tip (1.47× @ 250 lb) · 4.99 psi LVP' },
    { pos: [0, 860, 475], dx: 90, dy: -36, title: 'Real Dining Room Envelope', sub: '13\'-4½" × 12\'-9½" · 49" East / 47" North aisles' },
  ],
  6: [
    { pos: [343, -343, 750 + 1140], dx: 76, dy: -22, title: 'L8 · Bronze Bezels & Caps', sub: 'SendCutSend bronze + 304L veneer caps' },
    { pos: [-450, 0, 730 + 970], dx: -86, dy: -20, title: 'L7 · 54" Birch/White Oak Slab', sub: '47.8 kg heaviest knockdown module' },
    { pos: [260, -260, 685 + 730], dx: 76, dy: -10, title: 'L6 · Bridge + 4 Hollow Arms', sub: 'XLaserlab X1 Pro 3.0 mm tab-and-slot' },
    { pos: [460 + 60, 0, 445 + 475], dx: 76, dy: 10, title: 'L5 · Core Shuffler Blade', sub: 'Bambu H2C PET-GF + 350 mm Accuride slides' },
    { pos: [0, 0, 110 + 85], dx: -86, dy: 22, title: 'L0–L2 · Base, 256 Wh & Drip', sub: 'SendCutSend A36 + MIG gussets + 8× glides' },
  ],
};

export function createCalloutOverlay(container) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'callout-svg');
  container.appendChild(svg);

  const labelLayer = document.createElement('div');
  labelLayer.className = 'callout-labels';
  container.appendChild(labelLayer);

  let enabled = false;
  let activeCamId = 1;
  let nodes = [];
  const tmpVec = new THREE.Vector3();

  function rebuild(camId) {
    activeCamId = camId;
    svg.innerHTML = '';
    labelLayer.innerHTML = '';
    nodes = [];

    const items = CALLOUT_SETS[camId] || [];
    for (const item of items) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('class', 'callout-line');
      svg.appendChild(line);

      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '3.2');
      dot.setAttribute('class', 'callout-dot');
      svg.appendChild(dot);

      const el = document.createElement('div');
      el.className = 'callout-badge';
      el.innerHTML = `<div class="cb-title">${item.title}</div><div class="cb-sub">${item.sub}</div>`;
      labelLayer.appendChild(el);

      nodes.push({ item, line, dot, el });
    }
  }

  function setEnabled(flag) {
    enabled = flag;
    svg.style.display = flag ? 'block' : 'none';
    labelLayer.style.display = flag ? 'block' : 'none';
  }

  function update(camera, width, height, explodeFrac) {
    if (!enabled) return;
    for (const n of nodes) {
      let [ex, ey, ez] = n.item.pos;
      // In non-exploded presets, scale exploded callout offsets if user manually slides Explode!
      if (activeCamId === 6) {
        // Preset 6 anchors already assume explode = 1.0; scale cleanly with slider
        const baseZ = n.item.title.startsWith('L8')
          ? 750
          : n.item.title.startsWith('L7')
          ? 730
          : n.item.title.startsWith('L6')
          ? 685
          : n.item.title.startsWith('L5')
          ? 445
          : 110;
        const dz = ez - baseZ;
        ez = baseZ + dz * explodeFrac;
        if (n.item.title.startsWith('L5')) ex = 60 + 460 * explodeFrac;
      }

      const [tx, ty, tz] = engToThree(ex, ey, ez);
      tmpVec.set(tx, ty, tz).project(camera);

      const visible = tmpVec.z > -1 && tmpVec.z < 1 && Math.abs(tmpVec.x) < 1.08 && Math.abs(tmpVec.y) < 1.08;
      n.el.style.display = visible ? 'block' : 'none';
      n.line.style.display = visible ? 'block' : 'none';
      n.dot.style.display = visible ? 'block' : 'none';
      if (!visible) continue;

      const sx = (tmpVec.x * 0.5 + 0.5) * width;
      const sy = (-tmpVec.y * 0.5 + 0.5) * height;
      const lx = Math.max(18, Math.min(width - 485, sx + n.item.dx));
      const ly = Math.max(74, Math.min(height - 165, sy + n.item.dy));

      n.dot.setAttribute('cx', sx.toFixed(1));
      n.dot.setAttribute('cy', sy.toFixed(1));
      n.line.setAttribute('x1', sx.toFixed(1));
      n.line.setAttribute('y1', sy.toFixed(1));
      const anchorX = lx + (n.item.dx >= 0 ? 4 : 210);
      n.line.setAttribute('x2', anchorX.toFixed(1));
      n.line.setAttribute('y2', (ly + 20).toFixed(1));

      n.el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
    }
  }

  rebuild(1);
  setEnabled(false);

  return { rebuild, setEnabled, update };
}
