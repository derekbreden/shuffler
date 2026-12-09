import * as THREE from 'three';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, renderer, { repeat = [1, 1], srgb = true, wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function buildOakTextures(renderer) {
  const W = 1024;
  const H = 1024;
  const alb = makeCanvas(W, H);
  const rgh = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cr = rgh.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(4201);

  // Rich warm dark-espresso White Oak calibrated for ACESFilmic (luminous dark brown, never crushed black)
  ca.fillStyle = '#3c291f';
  ca.fillRect(0, 0, W, H);
  cr.fillStyle = '#6c6c6c';
  cr.fillRect(0, 0, W, H);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, W, H);

  // Quarter-sawn / rift-sawn bookmatched plank bands running vertically (N-S along V)
  const plankCount = 7;
  const plankW = W / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const x0 = p * plankW;
    const toneShift = (rng() - 0.5) * 14;
    const rBase = Math.round(62 + toneShift);
    const gBase = Math.round(42 + toneShift * 0.72);
    const bBase = Math.round(31 + toneShift * 0.55);
    const grad = ca.createLinearGradient(x0, 0, x0 + plankW, 0);
    grad.addColorStop(0, `rgb(${rBase - 5},${gBase - 4},${bBase - 3})`);
    grad.addColorStop(0.5, `rgb(${rBase + 5},${gBase + 4},${bBase + 3})`);
    grad.addColorStop(1, `rgb(${rBase - 4},${gBase - 3},${bBase - 2})`);
    ca.fillStyle = grad;
    ca.fillRect(x0, 0, plankW + 1, H);

    // Subtle tight joinery line (zero rustic V-groove)
    ca.fillStyle = 'rgba(22,13,9,0.22)';
    ca.fillRect(x0, 0, 1.5, H);

    // Flowing cathedral growth rings inside each plank
    const cathedralCenter = x0 + plankW * (0.25 + rng() * 0.5);
    const ringCount = 26 + Math.floor(rng() * 14);
    for (let i = 0; i < ringCount; i++) {
      const offset = (i / ringCount - 0.5) * plankW * 1.15;
      const dark = i % 2 === 0;
      ca.strokeStyle = dark
        ? `rgba(26, 16, 11, ${0.14 + rng() * 0.14})`
        : `rgba(98, 70, 52, ${0.10 + rng() * 0.10})`;
      ca.lineWidth = 1.2 + rng() * 2.8;
      cb.strokeStyle = dark ? 'rgba(90,90,90,0.22)' : 'rgba(155,155,155,0.16)';
      cb.lineWidth = ca.lineWidth;

      ca.beginPath();
      cb.beginPath();
      const phase = rng() * Math.PI * 2;
      const freq = 0.005 + rng() * 0.004;
      for (let y = 0; y <= H; y += 16) {
        const wave = Math.sin(y * freq + phase) * 8 + Math.sin(y * freq * 2.3 + i) * 3;
        const x = Math.max(x0 + 1, Math.min(x0 + plankW - 1, cathedralCenter + offset + wave));
        if (y === 0) {
          ca.moveTo(x, y);
          cb.moveTo(x, y);
        } else {
          ca.lineTo(x, y);
          cb.lineTo(x, y);
        }
      }
      ca.stroke();
      cb.stroke();
    }
  }

  // Fine straight fibers & open white-oak ray pores
  for (let i = 0; i < 6500; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 10 + rng() * 68;
    const isPore = rng() < 0.34;
    if (isPore) {
      ca.fillStyle = `rgba(18, 11, 8, ${0.22 + rng() * 0.25})`;
      ca.fillRect(x, y, 1.1, len * 0.35);
      cr.fillStyle = `rgba(150, 150, 150, ${0.25 + rng() * 0.25})`;
      cr.fillRect(x, y, 1.3, len * 0.35);
      cb.fillStyle = `rgba(55, 55, 55, ${0.35 + rng() * 0.25})`;
      cb.fillRect(x, y, 1.2, len * 0.35);
    } else {
      ca.fillStyle = `rgba(108, 79, 59, ${0.06 + rng() * 0.09})`;
      ca.fillRect(x, y, 1.2, len);
      cr.fillStyle = `rgba(92, 92, 92, 0.14)`;
      cr.fillRect(x, y, 1.2, len);
    }
  }

  // Medullary oak flecks (subtle horizontal silky flashes)
  for (let i = 0; i < 220; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ca.fillStyle = 'rgba(116, 86, 64, 0.07)';
    ca.fillRect(x, y, 8 + rng() * 18, 1.6);
  }

  return {
    map: finalizeTexture(alb, renderer, { srgb: true }),
    roughnessMap: finalizeTexture(rgh, renderer, { srgb: false }),
    bumpMap: finalizeTexture(bmp, renderer, { srgb: false }),
  };
}

function buildFlutedOakTextures(renderer) {
  const W = 512;
  const H = 512;
  const alb = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(7711);

  ca.fillStyle = '#38251b';
  ca.fillRect(0, 0, W, H);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, W, H);

  for (let i = 0; i < 3200; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const h = 16 + rng() * 90;
    const dark = rng() < 0.55;
    ca.fillStyle = dark ? 'rgba(20, 12, 8, 0.22)' : 'rgba(98, 70, 50, 0.13)';
    ca.fillRect(x, y, 1.2 + rng() * 1.4, h);
    cb.fillStyle = dark ? 'rgba(62, 62, 62, 0.25)' : 'rgba(150, 150, 150, 0.18)';
    cb.fillRect(x, y, 1.2, h);
  }

  return {
    map: finalizeTexture(alb, renderer, { srgb: true }),
    bumpMap: finalizeTexture(bmp, renderer, { srgb: false }),
  };
}

function buildBrushedMetalTextures(renderer, baseHex, hiHex, loHex, seed) {
  const W = 512;
  const H = 512;
  const alb = makeCanvas(W, H);
  const rgh = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cr = rgh.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(seed);

  ca.fillStyle = baseHex;
  ca.fillRect(0, 0, W, H);
  cr.fillStyle = '#505050';
  cr.fillRect(0, 0, W, H);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, W, H);

  for (let i = 0; i < 3800; i++) {
    const y = rng() * H;
    const x = rng() * W;
    const len = 32 + rng() * 190;
    const hi = rng() < 0.5;
    ca.globalAlpha = 0.055;
    ca.fillStyle = hi ? hiHex : loHex;
    ca.fillRect(x, y, len, 1);
    cr.fillStyle = hi ? 'rgba(65,65,65,0.12)' : 'rgba(105,105,105,0.12)';
    cr.fillRect(x, y, len, 1);
    cb.fillStyle = hi ? 'rgba(148,148,148,0.16)' : 'rgba(108,108,108,0.16)';
    cb.fillRect(x, y, len, 1);
  }
  ca.globalAlpha = 1;

  return {
    map: finalizeTexture(alb, renderer, { srgb: true }),
    roughnessMap: finalizeTexture(rgh, renderer, { srgb: false }),
    bumpMap: finalizeTexture(bmp, renderer, { srgb: false }),
  };
}

function buildWoolBaizeTextures(renderer) {
  const W = 512;
  const H = 512;
  const alb = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(9903);

  ca.fillStyle = '#24282e';
  ca.fillRect(0, 0, W, H);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 3) {
    ca.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ca.fillRect(0, y, W, 1.2);
  }
  for (let x = 0; x < W; x += 3) {
    ca.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
    ca.fillRect(x, 0, 1.2, H);
  }
  for (let i = 0; i < 14000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const bright = rng() < 0.5;
    ca.fillStyle = bright ? 'rgba(72,78,88,0.18)' : 'rgba(14,16,20,0.22)';
    ca.fillRect(x, y, 1.5, 1.5);
    cb.fillStyle = bright ? 'rgba(165,165,165,0.35)' : 'rgba(85,85,85,0.35)';
    cb.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: finalizeTexture(alb, renderer, { repeat: [2, 2], srgb: true }),
    bumpMap: finalizeTexture(bmp, renderer, { repeat: [2, 2], srgb: false }),
  };
}

function buildLvpFloorTextures(renderer) {
  const W = 1024;
  const H = 1024;
  const alb = makeCanvas(W, H);
  const rgh = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cr = rgh.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(1122);

  // Weathered light driftwood taupe-gray LVP planks running North-South (along V)
  const swatches = ['#8f8277', '#9c8e82', '#a89a8d', '#b3a395', '#84786e', '#99897d'];
  const cols = 8;
  const colW = W / cols;
  const plankH = H / 2;

  ca.fillStyle = '#9c8e82';
  ca.fillRect(0, 0, W, H);
  cb.fillStyle = '#828282';
  cb.fillRect(0, 0, W, H);
  cr.fillStyle = '#929292';
  cr.fillRect(0, 0, W, H);

  for (let c = 0; c < cols; c++) {
    const x0 = c * colW;
    const stagger = ((c * 317) % plankH);
    for (let r = -2; r <= 3; r++) {
      const y0 = r * plankH + stagger;
      const swatch = swatches[Math.floor(rng() * swatches.length)];
      ca.fillStyle = swatch;
      ca.fillRect(x0, y0, colW, plankH);

      // Subtle weathered grain streaks along plank length
      for (let g = 0; g < 95; g++) {
        const gx = x0 + 2 + rng() * (colW - 4);
        const gy = y0 + rng() * plankH;
        const gl = 24 + rng() * 140;
        const dark = rng() < 0.55;
        ca.fillStyle = dark ? 'rgba(58, 49, 43, 0.14)' : 'rgba(218, 206, 194, 0.11)';
        ca.fillRect(gx, gy, 1.3 + rng() * 1.4, gl);
        cb.fillStyle = dark ? 'rgba(110,110,110,0.22)' : 'rgba(145,145,145,0.18)';
        cb.fillRect(gx, gy, 1.3, gl);
      }

      // Micro-bevel plank seams
      ca.strokeStyle = 'rgba(48, 41, 36, 0.45)';
      ca.lineWidth = 2;
      ca.strokeRect(x0 + 1, y0 + 1, colW - 2, plankH - 2);
      cb.strokeStyle = '#383838';
      cb.lineWidth = 2.5;
      cb.strokeRect(x0 + 1, y0 + 1, colW - 2, plankH - 2);
      cr.strokeStyle = '#b8b8b8';
      cr.lineWidth = 2.5;
      cr.strokeRect(x0 + 1, y0 + 1, colW - 2, plankH - 2);
    }
  }

  return {
    map: finalizeTexture(alb, renderer, { repeat: [3.2, 3.2], srgb: true }),
    roughnessMap: finalizeTexture(rgh, renderer, { repeat: [3.2, 3.2], srgb: false }),
    bumpMap: finalizeTexture(bmp, renderer, { repeat: [3.2, 3.2], srgb: false }),
  };
}

function buildLinenTextures(renderer) {
  const W = 512;
  const H = 512;
  const alb = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const ca = alb.getContext('2d');
  const cb = bmp.getContext('2d');
  const rng = makeRng(6119);

  ca.fillStyle = '#c5b8a5';
  ca.fillRect(0, 0, W, H);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 3) {
    ca.fillStyle = y % 6 === 0 ? 'rgba(255,250,242,0.14)' : 'rgba(128,113,95,0.12)';
    ca.fillRect(0, y, W, 1.5);
    cb.fillStyle = y % 6 === 0 ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)';
    cb.fillRect(0, y, W, 1.5);
  }
  for (let x = 0; x < W; x += 3) {
    ca.fillStyle = x % 6 === 0 ? 'rgba(255,250,242,0.12)' : 'rgba(128,113,95,0.10)';
    ca.fillRect(x, 0, 1.5, H);
    cb.fillStyle = x % 6 === 0 ? 'rgba(150,150,150,0.2)' : 'rgba(108,108,108,0.2)';
    cb.fillRect(x, 0, 1.5, H);
  }
  for (let i = 0; i < 650; i++) {
    const horiz = rng() < 0.5;
    ca.fillStyle = rng() < 0.5 ? 'rgba(165,150,130,0.18)' : 'rgba(235,226,210,0.16)';
    if (horiz) ca.fillRect(rng() * W, rng() * H, 12 + rng() * 34, 1.5);
    else ca.fillRect(rng() * W, rng() * H, 1.5, 12 + rng() * 34);
  }

  return {
    map: finalizeTexture(alb, renderer, { repeat: [2, 2], srgb: true }),
    bumpMap: finalizeTexture(bmp, renderer, { repeat: [2, 2], srgb: false }),
  };
}

function buildCardBackTexture(renderer, mainHex, accentHex) {
  const W = 512;
  const H = 366; // matches 88.9 x 63.5 aspect ratio!
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  // Crisp ivory-white playing card border
  ctx.fillStyle = '#f8f6f1';
  ctx.fillRect(0, 0, W, H);

  const m = 22;
  ctx.fillStyle = mainHex;
  ctx.fillRect(m, m, W - m * 2, H - m * 2);

  // Double white ornamental frame
  ctx.strokeStyle = '#f8f6f1';
  ctx.lineWidth = 4;
  ctx.strokeRect(m + 10, m + 10, W - (m + 10) * 2, H - (m + 10) * 2);
  ctx.lineWidth = 2;
  ctx.strokeRect(m + 20, m + 20, W - (m + 20) * 2, H - (m + 20) * 2);

  // Classic diamond guilloché lattice
  ctx.save();
  ctx.beginPath();
  ctx.rect(m + 24, m + 24, W - (m + 24) * 2, H - (m + 24) * 2);
  ctx.clip();

  ctx.strokeStyle = 'rgba(248,246,241,0.34)';
  ctx.lineWidth = 1.6;
  const step = 24;
  for (let d = -H; d < W + H; d += step) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + H, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d, H);
    ctx.lineTo(d + H, 0);
    ctx.stroke();
  }

  // Subtle rosette lattice dots
  ctx.fillStyle = accentHex;
  for (let x = m + 36; x < W - m - 24; x += step) {
    for (let y = m + 36; y < H - m - 24; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Central medallion emblem
  const cx = W / 2;
  const cy = H / 2;
  ctx.fillStyle = mainHex;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 86, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8f6f1';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, 72, 44, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sunburst compass star inside medallion
  ctx.fillStyle = '#f8f6f1';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rOut = i % 2 === 0 ? 34 : 20;
    const rIn = 8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.lineTo(cx + Math.cos(a + 0.18) * rIn, cy + Math.sin(a + 0.18) * rIn);
    ctx.lineTo(cx + Math.cos(a - 0.18) * rIn, cy + Math.sin(a - 0.18) * rIn);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return finalizeTexture(c, renderer, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

function buildCardStackEdgeTexture(renderer) {
  const W = 256;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rng = makeRng(5400);

  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, W, H);

  // 54 distinct crisp paper card edge lines!
  for (let i = 0; i < 54; i++) {
    const y = (i / 54) * H;
    const shade = 212 + Math.floor((rng() - 0.5) * 18);
    ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
    ctx.fillRect(0, y, W, 1.35);
    ctx.fillStyle = 'rgba(255,253,248,0.5)';
    ctx.fillRect(0, y + 1.4, W, 1.2);
  }

  return finalizeTexture(c, renderer, { srgb: true });
}

function buildBatteryLabelTexture(renderer) {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1b1f25';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, W, 22);
  ctx.fillRect(0, H - 12, W, 12);

  ctx.fillStyle = '#f4efe6';
  ctx.font = '700 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('LiFePO4 · 12.8V 20Ah', 28, 92);

  ctx.fillStyle = '#ffb85c';
  ctx.font = '600 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('256 Wh · UL1642 · 6.3 MO RUNTIME', 28, 138);

  ctx.fillStyle = '#9aa3af';
  ctx.font = '500 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('ZERO-RADIO BUS · <=150uA REED WAKE · USB-C PD', 28, 188);

  return finalizeTexture(c, renderer, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

function buildStudioEnvironment(renderer) {
  const W = 1024;
  const H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');

  // Warm architectural interior studio dome gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#3a342e');
  bg.addColorStop(0.32, '#2d2823');
  bg.addColorStop(0.50, '#231f1b');
  bg.addColorStop(0.68, '#1a1714');
  bg.addColorStop(1.0, '#12100e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft warm overhead ceiling softbox (3100K)
  const topBox = ctx.createRadialGradient(W * 0.5, H * 0.08, 10, W * 0.5, H * 0.14, 240);
  topBox.addColorStop(0, 'rgba(255, 232, 198, 1.0)');
  topBox.addColorStop(0.45, 'rgba(255, 218, 175, 0.52)');
  topBox.addColorStop(1, 'rgba(255, 210, 165, 0)');
  ctx.fillStyle = topBox;
  ctx.fillRect(0, 0, W, H * 0.45);

  // Cool North patio daylight reflection strip (6200K) — makes brushed stainless & bronze gleam
  const northSky = ctx.createLinearGradient(W * 0.08, H * 0.22, W * 0.34, H * 0.46);
  northSky.addColorStop(0, 'rgba(218, 234, 250, 0.85)');
  northSky.addColorStop(0.6, 'rgba(180, 206, 232, 0.35)');
  northSky.addColorStop(1, 'rgba(180, 206, 232, 0)');
  ctx.fillStyle = northSky;
  ctx.fillRect(W * 0.05, H * 0.18, W * 0.32, H * 0.32);

  // Warm SE architectural rim reflector card
  const seCard = ctx.createRadialGradient(W * 0.78, H * 0.34, 15, W * 0.78, H * 0.34, 155);
  seCard.addColorStop(0, 'rgba(255, 220, 178, 0.88)');
  seCard.addColorStop(0.5, 'rgba(235, 190, 145, 0.32)');
  seCard.addColorStop(1, 'rgba(235, 190, 145, 0)');
  ctx.fillStyle = seCard;
  ctx.fillRect(W * 0.58, H * 0.12, W * 0.38, H * 0.45);

  // Subtle floor warmth bounce
  const floorBounce = ctx.createLinearGradient(0, H * 0.65, 0, H);
  floorBounce.addColorStop(0, 'rgba(128, 108, 92, 0.12)');
  floorBounce.addColorStop(1, 'rgba(62, 52, 44, 0.22)');
  ctx.fillStyle = floorBounce;
  ctx.fillRect(0, H * 0.65, W, H * 0.35);

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTex = pmrem.fromEquirectangular(equirect).texture;
  equirect.dispose();
  pmrem.dispose();
  return envTex;
}

export function buildProceduralTextures(renderer) {
  return {
    envMap: buildStudioEnvironment(renderer),
    oak: buildOakTextures(renderer),
    flutedOak: buildFlutedOakTextures(renderer),
    bronze: buildBrushedMetalTextures(renderer, '#a38050', '#d2b484', '#6d512c', 2201),
    stainless: buildBrushedMetalTextures(renderer, '#cfd8e3', '#f4f8fc', '#8e9bab', 3301),
    steel: buildBrushedMetalTextures(renderer, '#4a586b', '#6b7b91', '#2e3846', 4401),
    baize: buildWoolBaizeTextures(renderer),
    lvp: buildLvpFloorTextures(renderer),
    linen: buildLinenTextures(renderer),
    cardEdge: buildCardStackEdgeTexture(renderer),
    cardBacks: {
      SE: buildCardBackTexture(renderer, '#a61c24', '#d8454e'), // Crimson Red
      NE: buildCardBackTexture(renderer, '#1b467a', '#3b72b8'), // Cobalt Blue
      NW: buildCardBackTexture(renderer, '#1b6241', '#319063'), // Forest Emerald
      SW: buildCardBackTexture(renderer, '#b07d24', '#dba644'), // Antique Gold
    },
    batteryLabel: buildBatteryLabelTexture(renderer),
  };
}
