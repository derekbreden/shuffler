// web/src/physics/cross-section-canvas.js — 14-Layer High-DPI 2D Cross-Section + 3.2x Optical Contact Loupe
// Static full mechanism by default; isotropic mm -> px transform; zero external dependencies.

import {
  PHYSICS_SPEC,
  DEG,
  PHI_ENTRY,
  ALPHA_END,
  P_EXIT_X,
  P_EXIT_Z,
  THETA_PLOW_START,
  THETA_PLOW_END,
  CONTACT_META,
  clamp,
  lerp,
  evalPlowPoint,
} from './physics-spec.js';
import { slotWorldAngle } from './shuffle-engine.js';

const VB = PHYSICS_SPEC.frame.viewBox; // x: [-136, 168] (304 mm), z: [306, 586] (280 mm)
const VB_W = VB.xMax - VB.xMin;
const VB_H = VB.zMax - VB.zMin;

// Strain color ramp: 0% ivory -> 0.40% warm amber -> 0.55%+ coral
function strainColor(epsPct) {
  const t = clamp(epsPct / 0.50, 0, 1);
  if (t < 0.5) {
    const u = t * 2;
    const r = Math.round(lerp(245, 255, u));
    const g = Math.round(lerp(239, 196, u));
    const b = Math.round(lerp(228, 92, u));
    return `rgb(${r},${g},${b})`;
  }
  const u = (t - 0.5) * 2;
  const r = Math.round(lerp(255, 251, u));
  const g = Math.round(lerp(196, 113, u));
  const b = Math.round(lerp(92, 133, u));
  return `rgb(${r},${g},${b})`;
}

// Create reusable 45-degree CAD stainless steel cutaway hatch pattern
function makeHatchPattern(ctx) {
  const pc = document.createElement('canvas');
  pc.width = 10;
  pc.height = 10;
  const p = pc.getContext('2d');
  p.fillStyle = '#252a31';
  p.fillRect(0, 0, 10, 10);
  p.strokeStyle = 'rgba(203, 213, 225, 0.24)';
  p.lineWidth = 1;
  p.beginPath();
  p.moveTo(-2, 10);
  p.lineTo(10, -2);
  p.moveTo(2, 12);
  p.lineTo(12, 2);
  p.stroke();
  return ctx.createPattern(pc, 'repeat');
}

export function createCrossSectionRenderer(canvasEl) {
  const ctx = canvasEl.getContext('2d');
  let hatchPat = makeHatchPattern(ctx);
  let width = 900;
  let height = 700;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Smoothly animated camera state (for Zoom Stage mode) & loupe dock smoothing
  let camZoom = 1.0;
  let camCx = (VB.xMin + VB.xMax) * 0.5;
  let camCz = (VB.zMin + VB.zMax) * 0.5;
  let loupeFocalX = 107.86;
  let loupeFocalZ = 551.9;
  let loupeInitialized = false;
  let hoverWorld = null;
  let lastTransform = null;

  function snapToState(state) {
    const f = state?.activeContact?.focal || { x: 43, z: 415 };
    loupeFocalX = f.x;
    loupeFocalZ = f.z;
    camCx = f.x;
    camCz = f.z;
    loupeInitialized = true;
  }

  function resize() {
    const rect = canvasEl.parentElement.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect.width));
    height = Math.max(260, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    canvasEl.style.width = `${width}px`;
    canvasEl.style.height = `${height}px`;
    hatchPat = makeHatchPattern(ctx);
  }

  function computeBaseTransform(viewMode) {
    const padL = 34;
    const padR = 16;
    const padT = 46;
    const padB = 26;
    const loupeSize = width >= 900 ? 204 : 172;
    const reserveLeft = viewMode === 'static_loupe' ? loupeSize + 24 : 0;
    const availW = Math.max(120, width - padL - padR - reserveLeft);
    const availH = Math.max(120, height - padT - padB);
    const baseScale = Math.min(availW / VB_W, availH / VB_H);

    const drawW = VB_W * baseScale;
    const originX = padL + reserveLeft + (availW - drawW) * 0.5;
    const originY = padT + (availH - VB_H * baseScale) * 0.5;

    return {
      scale: baseScale,
      originX,
      originY,
      drawW,
      drawH: VB_H * baseScale,
      loupeSize,
      hasFreeMargin: viewMode === 'static_loupe',
      toPx(xMm, zMm) {
        return [originX + (xMm - VB.xMin) * baseScale, originY + (VB.zMax - zMm) * baseScale];
      },
      toMm(px, py) {
        return [VB.xMin + (px - originX) / baseScale, VB.zMax - (py - originY) / baseScale];
      },
    };
  }

  // Build world->screen transform for zoomed main view OR loupe inset
  function makeLocalTransform(cxMm, czMm, pxScale, rectX, rectY, rectW, rectH) {
    const midX = rectX + rectW * 0.5;
    const midY = rectY + rectH * 0.5;
    return {
      scale: pxScale,
      toPx(xMm, zMm) {
        return [midX + (xMm - cxMm) * pxScale, midY - (zMm - czMm) * pxScale];
      },
      toMm(px, py) {
        return [cxMm + (px - midX) / pxScale, czMm - (py - midY) / pxScale];
      },
    };
  }

  // Helper: draw crisp arrow vector in mm space
  function drawVectorArrow(tr, x, z, dxMm, dzMm, color, label, isLoupe = false) {
    const [x0, y0] = tr.toPx(x, z);
    const [x1, y1] = tr.toPx(x + dxMm, z + dzMm);
    const vx = x1 - x0;
    const vy = y1 - y0;
    const len = Math.hypot(vx, vy);
    if (len < 3) return;
    const ux = vx / len;
    const uy = vy / len;
    const head = isLoupe ? 9 : 7;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isLoupe ? 2.4 : 2.0;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - ux * (head * 0.6), y1 - uy * (head * 0.6));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * head - uy * (head * 0.45), y1 - uy * head + ux * (head * 0.45));
    ctx.lineTo(x1 - ux * head + uy * (head * 0.45), y1 - uy * head - ux * (head * 0.45));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.shadowBlur = 0;
      ctx.font = `${isLoupe ? 10.5 : 9.5}px "SF Mono", ui-monospace, Menlo, monospace`;
      const tw = ctx.measureText(label).width;
      const lx = x1 + ux * 6 - (ux < -0.25 ? tw + 6 : 0);
      const ly = y1 + uy * 6 + (uy > 0.25 ? 10 : -4);
      ctx.fillStyle = 'rgba(14, 12, 10, 0.84)';
      ctx.beginPath();
      ctx.roundRect(lx - 3, ly - 10, tw + 6, 13, 3);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.fillStyle = '#f8f4ee';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  // Helper: draw roller with material color, hub, animated spoke ticks, and optional lock ring
  function drawRoller(tr, cx, cz, rMm, fillHex, rimHex, spinRad, opts = {}) {
    const [px, py] = tr.toPx(cx, cz);
    const pr = rMm * tr.scale;
    ctx.save();

    if (opts.lockedGlow) {
      ctx.beginPath();
      ctx.arc(px, py, pr + 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (opts.activeGlow) {
      ctx.beginPath();
      ctx.arc(px, py, pr + 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 184, 92, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Outer tire
    const grad = ctx.createRadialGradient(px - pr * 0.25, py - pr * 0.25, pr * 0.12, px, py, pr);
    grad.addColorStop(0, rimHex);
    grad.addColorStop(1, fillHex);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner metal hub
    ctx.fillStyle = '#2a2f37';
    ctx.beginPath();
    ctx.arc(px, py, pr * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 159, 104, 0.55)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Animated radial spoke ticks (shows rotation direction & 0-rpm lock unmistakably!)
    ctx.strokeStyle = opts.lockedGlow ? '#fb7185' : 'rgba(244, 239, 230, 0.78)';
    ctx.lineWidth = Math.max(1.0, pr * 0.09);
    for (let i = 0; i < 4; i++) {
      const a = spinRad + i * (Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * pr * 0.45, py - Math.sin(a) * pr * 0.45);
      ctx.lineTo(px + Math.cos(a) * pr * 0.88, py - Math.sin(a) * pr * 0.88);
      ctx.stroke();
    }

    if (opts.tag && pr >= 7) {
      ctx.font = `700 ${Math.min(10, Math.max(7.5, pr * 0.58))}px "SF Mono", monospace`;
      ctx.fillStyle = '#f8f4ee';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.tag, px, py);
    }
    ctx.restore();
  }

  // Helper: draw vertical Tr6x2 threaded leadscrew shaft + bronze flange nut
  function drawLeadscrew(tr, xMm, zBotMm, zTopMm, nutZMm) {
    const [x, yTop] = tr.toPx(xMm, zTopMm);
    const [, yBot] = tr.toPx(xMm, zBotMm);
    const [, yNut] = tr.toPx(xMm, nutZMm);
    const w = Math.max(3.5, 5.5 * tr.scale);
    ctx.save();
    ctx.fillStyle = '#525c69';
    ctx.fillRect(x - w * 0.5, yTop, w, yBot - yTop);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 0.8;
    const pitchPx = Math.max(3.0, 2.0 * tr.scale);
    const scroll = ((nutZMm * 0.5) % 2.0) * tr.scale;
    ctx.beginPath();
    for (let y = yTop + scroll; y < yBot; y += pitchPx) {
      ctx.moveTo(x - w * 0.5, y);
      ctx.lineTo(x + w * 0.5, y - pitchPx * 0.35);
    }
    ctx.stroke();

    // Bronze Tr6x2 flange nut
    const nw = Math.max(9, 13 * tr.scale);
    const nh = Math.max(5, 7 * tr.scale);
    ctx.fillStyle = '#c99f68';
    ctx.fillRect(x - nw * 0.5, yNut - nh * 0.5, nw, nh);
    ctx.strokeStyle = '#6f5129';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x - nw * 0.5, yNut - nh * 0.5, nw, nh);
    ctx.restore();
  }

  // Core world drawing function — used identically for main full view, zoomed stage, loupe, AND overview minimap!
  function drawMechanismWorld(tr, state, program, toggles, opts = {}) {
    const isLoupe = Boolean(opts.isLoupe);
    const isMini = Boolean(opts.isMini);
    const sh = PHYSICS_SPEC.shell;
    const dr = PHYSICS_SPEC.drum;
    const sp = PHYSICS_SPEC.spline;
    const rl = PHYSICS_SPEC.rollers;
    const un = PHYSICS_SPEC.unload;
    const deckMat = PHYSICS_SPEC.decks[program.deckMaterialId];
    const mech = state.mechanism;
    const step = state.step;

    // --- L0: Millimeter Engineering Grid ---
    if (toggles.grid && !isMini) {
      ctx.save();
      const stepMinor = isLoupe ? 2 : 10;
      const stepMajor = isLoupe ? 10 : 50;
      for (let x = Math.ceil(VB.xMin / stepMinor) * stepMinor; x <= VB.xMax; x += stepMinor) {
        const [px] = tr.toPx(x, 0);
        const major = Math.abs(x % stepMajor) < 0.01;
        ctx.strokeStyle = major ? 'rgba(201,159,104,0.12)' : 'rgba(201,159,104,0.045)';
        ctx.lineWidth = major ? 1 : 0.6;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
        ctx.stroke();
      }
      for (let z = Math.ceil(VB.zMin / stepMinor) * stepMinor; z <= VB.zMax; z += stepMinor) {
        const [, py] = tr.toPx(0, z);
        const major = Math.abs(z % stepMajor) < 0.01;
        ctx.strokeStyle = major ? 'rgba(201,159,104,0.12)' : 'rgba(201,159,104,0.045)';
        ctx.lineWidth = major ? 1 : 0.6;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --- L1: Core 304L Stainless Shell Cutaway, Silicone 30A Bobbins, Pogo Dock & West Backstop ---
    {
      const [ox0, ozTop] = tr.toPx(sh.outer.xMin, sh.outer.zMax);
      const [ox1, ozBot] = tr.toPx(sh.outer.xMax, sh.outer.zMin);
      const [ix0, izTop] = tr.toPx(sh.inner.xMin, sh.inner.zMax);
      const [ix1, izBot] = tr.toPx(sh.inner.xMax, sh.inner.zMin);

      ctx.save();
      // Shell cutaway wall (outer minus inner)
      ctx.fillStyle = hatchPat;
      ctx.beginPath();
      ctx.rect(ox0, ozTop, ox1 - ox0, ozBot - ozTop);
      ctx.rect(ix1, izTop, -(ix1 - ix0), izBot - izTop);
      ctx.fill('evenodd');

      // Interior dark chamber floor tint
      ctx.fillStyle = 'rgba(24, 21, 19, 0.72)';
      ctx.fillRect(ix0, izTop, ix1 - ix0, izBot - izTop);

      // Shell outer/inner crisp lines
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(ox0, ozTop, ox1 - ox0, ozBot - ozTop);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
      ctx.lineWidth = 0.85;
      ctx.strokeRect(ix0, izTop, ix1 - ix0, izBot - izTop);

      // Shore 30A Isolation Bobbins
      for (const b of sh.bobbins) {
        const [bx, bz] = tr.toPx(b.x, b.z);
        const bw = 14 * tr.scale;
        const bh = 9 * tr.scale;
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.roundRect(bx - bw * 0.5, bz - bh * 0.5, bw, bh, 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 226, 173, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // West Blind-Mate Pogo Dock (X=-128, Z=375)
      const [pdx, pdz] = tr.toPx(sh.pogoDock.x, sh.pogoDock.z);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(pdx - 4 * tr.scale, pdz - 12 * tr.scale, 4 * tr.scale, 24 * tr.scale);
      ctx.fillStyle = '#f59e0b';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(pdx - 6.5 * tr.scale, pdz + i * 4 * tr.scale - 1, 2.8 * tr.scale, 2);
      }

      // West Output Reference Backstop (X = -122.20, Shore 40A + UHMW face)
      const [bsx0, bszTop] = tr.toPx(sh.inner.xMin, 548);
      const [bsx1, bszBot] = tr.toPx(sh.westBackstopX, 392);
      ctx.fillStyle = step.tag === 'U3' ? '#fb7185' : '#e08b2c';
      ctx.fillRect(bsx0, bszTop, Math.max(2, bsx1 - bsx0), bszBot - bszTop);
      ctx.restore();
    }

    // --- L2: Tr6x2 Leadscrews & Guide Rods ---
    if (!isMini) {
      drawLeadscrew(tr, PHYSICS_SPEC.combs.xIn, 320, 565, mech.zInComb - 5);
      drawLeadscrew(tr, PHYSICS_SPEC.combs.xOut, 320, 565, mech.zOutComb - 5);
    }

    // --- L3: Synchronized GT2 Belt & Optional [P] Pitch Overlap Calipers ---
    if (!isMini) {
      ctx.save();
      const [x1, y1] = tr.toPx(lerp(rl.R1_Pick.cx, rl.R1_Pick.retractCx, mech.r1RetractFrac), rl.R1_Pick.cz);
      const [x2, y2] = tr.toPx(rl.R2_FRR_Feed.cx, rl.R2_FRR_Feed.cz);
      const [x4, y4] = tr.toPx(rl.R4_Mid_In.cx, rl.R4_Mid_In.cz);
      const [x5, y5] = tr.toPx(rl.R5_Lch_In.cx, rl.R5_Lch_In.cz);
      ctx.strokeStyle = 'rgba(201, 159, 104, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x4, y4);
      ctx.lineTo(x5, y5);
      ctx.stroke();
      ctx.setLineDash([]);

      if (toggles.pitches) {
        const drawSpan = (ax, az, bx, bz, lbl) => {
          const [px0, py0] = tr.toPx(ax, az);
          const [px1, py1] = tr.toPx(bx, bz);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(px0, py0);
          ctx.lineTo(px1, py1);
          ctx.stroke();
          const mx = (px0 + px1) * 0.5;
          const my = (py0 + py1) * 0.5 - 6;
          ctx.font = '9px "SF Mono", monospace';
          const tw = ctx.measureText(lbl).width;
          ctx.fillStyle = 'rgba(13, 18, 26, 0.88)';
          ctx.fillRect(mx - tw * 0.5 - 3, my - 9, tw + 6, 12);
          ctx.fillStyle = '#7dd3fc';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, mx, my);
        };
        drawSpan(68.0, 571.8, 107.86, 571.8, 'P12=39.9mm (+23.6)');
        drawSpan(124.0, 565.0, 155.5, 534.0, 'P23=51.6mm (+11.9)');
        drawSpan(154.0, 512.0, 140.0, 474.0, 'P34=51.6mm (+11.9)');
        drawSpan(-55.0, 404.0, -118.2, 404.0, 'R6→R7=63.2 ≤ 63.5mm');
      }
      ctx.restore();
    }

    // --- L4 & L5: Rotating 54-Slot Aluminum Drum, Seated Cards & Stationary 12-Coil Copper Stator ---
    {
      const [dcx, dcz] = tr.toPx(dr.cx, dr.cz);
      const rDrumPx = dr.rDrum * tr.scale;
      const rHubPx = dr.rHub * tr.scale;
      const rHubAlPx = dr.rHubAl * tr.scale;
      const rCardInPx = dr.rCardIn * tr.scale;
      const rCardOutPx = dr.rCardOut * tr.scale;

      ctx.save();
      // Subtle dark rotor backing disc
      ctx.fillStyle = 'rgba(20, 23, 27, 0.90)';
      ctx.beginPath();
      ctx.arc(dcx, dcz, rDrumPx, 0, Math.PI * 2);
      ctx.fill();

      // Highlight target / active drum slot wedge!
      if (state.cards.activeSlotHighlight >= 0) {
        const sIdx = state.cards.activeSlotHighlight;
        const psiMid = slotWorldAngle(sIdx, mech.drumTheta);
        const halfW = dr.slotStepRad * 0.52;
        ctx.fillStyle =
          step.phaseId === 'P3' ? 'rgba(52, 211, 153, 0.22)' : 'rgba(255, 184, 92, 0.24)';
        ctx.beginPath();
        ctx.moveTo(dcx + Math.cos(psiMid - halfW) * rHubPx, dcz - Math.sin(psiMid - halfW) * rHubPx);
        ctx.arc(dcx, dcz, rDrumPx + 2, -psiMid + halfW, -psiMid - halfW, true);
        ctx.lineTo(dcx + Math.cos(psiMid + halfW) * rHubPx, dcz - Math.sin(psiMid + halfW) * rHubPx);
        ctx.closePath();
        ctx.fill();
      }

      // Draw all 54 radial 5052-H32 aluminum fins
      ctx.strokeStyle = 'rgba(216, 224, 232, 0.42)';
      ctx.lineWidth = Math.max(0.75, dr.finT * tr.scale);
      for (let f = 0; f < 54; f++) {
        const ang = mech.drumTheta - f * dr.slotStepRad;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(dcx + ca * rHubAlPx, dcz - sa * rHubAlPx);
        ctx.lineTo(dcx + ca * rDrumPx, dcz - sa * rDrumPx);
        ctx.stroke();
        // Emphasize Fin 0 (canonical S53/S00 boundary) in warm brass
        if (f === 0) {
          ctx.save();
          ctx.strokeStyle = '#ffb85c';
          ctx.lineWidth = Math.max(1.5, dr.finT * tr.scale * 1.8);
          ctx.beginPath();
          ctx.moveTo(dcx + ca * rHubAlPx, dcz - sa * rHubAlPx);
          ctx.lineTo(dcx + ca * (rDrumPx + 2), dcz - sa * (rDrumPx + 2));
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw populated seated cards inside drum slots!
      for (let s = 0; s < 54; s++) {
        const card = state.cards.drumSlots[s];
        if (!card) continue;
        // Skip if currently riding the plow (drawn separately at exact spiral position!)
        const riding = state.cards.plowRidingCards.find((p) => p.slot === s);
        if (riding) continue;

        const psi = slotWorldAngle(s, mech.drumTheta);
        const ca = Math.cos(psi);
        const sa = Math.sin(psi);
        ctx.strokeStyle = card.color;
        ctx.lineWidth = Math.max(1.25, deckMat.tMm * tr.scale * 2.4);
        ctx.beginPath();
        ctx.moveTo(dcx + ca * rCardInPx, dcz - sa * rCardInPx);
        ctx.lineTo(dcx + ca * rCardOutPx, dcz - sa * rCardOutPx);
        ctx.stroke();
      }

      // Draw any adjacent cards currently riding halfway out along the 55° plow!
      for (const rc of state.cards.plowRidingCards) {
        const [x0, y0] = tr.toPx(rc.xTe, rc.zTe);
        const [x1, y1] = tr.toPx(rc.xLe, rc.zLe);
        ctx.strokeStyle = rc.card.color;
        ctx.lineWidth = Math.max(1.5, deckMat.tMm * tr.scale * 2.6);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Slot index ticks every 9 slots (S00, S09, S18...)
      if (!isMini && tr.scale >= 1.6) {
        ctx.font = '8px "SF Mono", monospace';
        ctx.fillStyle = 'rgba(201, 159, 104, 0.72)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const rLbl = (dr.rDrum - 9) * tr.scale;
        for (let s = 0; s < 54; s += 9) {
          const psi = slotWorldAngle(s, mech.drumTheta);
          ctx.fillText(`S${String(s).padStart(2, '0')}`, dcx + Math.cos(psi) * rLbl, dcz - Math.sin(psi) * rLbl);
        }
      }

      // Shore 40A Silicone Hub Bumper Ring (R = 29.2 -> 30.5 mm)
      ctx.fillStyle = '#2d333b';
      ctx.beginPath();
      ctx.arc(dcx, dcz, rHubPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = step.tag === 'C9' ? '#ffb85c' : '#e08b2c';
      ctx.lineWidth = Math.max(1.8, 1.4 * tr.scale);
      ctx.beginPath();
      ctx.arc(dcx, dcz, (dr.rHubAl + dr.rHub) * 0.5 * tr.scale, 0, Math.PI * 2);
      ctx.stroke();

      // Stationary NON-ROTATING 12-Coil Copper GM4108 Stator inside hub!
      const rStatPx = dr.rStator * tr.scale;
      ctx.fillStyle = '#181513';
      ctx.beginPath();
      ctx.arc(dcx, dcz, rStatPx + 2.5 * tr.scale, 0, Math.PI * 2);
      ctx.fill();
      for (let c = 0; c < 12; c++) {
        const a = (c / 12) * Math.PI * 2;
        const cxC = dcx + Math.cos(a) * rStatPx * 0.72;
        const czC = dcz - Math.sin(a) * rStatPx * 0.72;
        ctx.fillStyle = '#b86532';
        ctx.beginPath();
        ctx.arc(cxC, czC, Math.max(1.8, 3.1 * tr.scale), 0, Math.PI * 2);
        ctx.fill();
      }
      // Stationary rear shaft hollow bore + encoder center dot
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(dcx, dcz, Math.max(3, 6.5 * tr.scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c99f68';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // --- L6: Input & Output 304L Combs + Live Stacked Cards ---
    {
      ctx.save();
      const drawCombAndStack = (xCenter, zComb, count, cardList, isInput) => {
        const [cx0, cyTop] = tr.toPx(xCenter - 26, zComb);
        const [cx1, cyBot] = tr.toPx(xCenter + 26, zComb - 3.0);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cx0, cyTop, cx1 - cx0, Math.max(2.5, cyBot - cyTop));
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(cx0, cyTop, cx1 - cx0, Math.max(2.5, cyBot - cyTop));

        if (count <= 0) return;
        const xL = isInput ? PHYSICS_SPEC.combs.inCardX[0] : PHYSICS_SPEC.combs.outCardSquaredX[0];
        const xR = isInput ? PHYSICS_SPEC.combs.inCardX[1] : PHYSICS_SPEC.combs.outCardSquaredX[1];
        const stackH = count * deckMat.tMm;
        const [sx0, syTop] = tr.toPx(xL, zComb + stackH);
        const [sx1, syBot] = tr.toPx(xR, zComb);

        // Warm parchment card stack body
        const sg = ctx.createLinearGradient(sx0, syTop, sx0, syBot);
        sg.addColorStop(0, '#f3ede2');
        sg.addColorStop(1, '#cfc5b4');
        ctx.fillStyle = sg;
        ctx.fillRect(sx0, syTop, sx1 - sx0, Math.max(1.5, syBot - syTop));
        ctx.strokeStyle = 'rgba(30, 26, 22, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(sx0, syTop, sx1 - sx0, Math.max(1.5, syBot - syTop));

        // Individual card striations
        const stride = Math.max(1, Math.floor(count / 24));
        ctx.strokeStyle = 'rgba(42, 34, 28, 0.26)';
        ctx.lineWidth = 0.6;
        for (let i = stride; i < count; i += stride) {
          const [, yy] = tr.toPx(xL, zComb + i * deckMat.tMm);
          ctx.beginPath();
          ctx.moveTo(sx0, yy);
          ctx.lineTo(sx1, yy);
          ctx.stroke();
        }

        // Top card suit color edge highlight + count badge
        if (!isMini && cardList && count > 0) {
          const topCard = isInput ? cardList[program.N - count] : cardList[count - 1];
          if (topCard) {
            ctx.fillStyle = topCard.color;
            ctx.fillRect(sx0, syTop - 1.2, sx1 - sx0, 2.2);
          }
          if (!isLoupe) {
            ctx.font = '600 9px "SF Mono", monospace';
            ctx.fillStyle = '#f4efe6';
            ctx.textAlign = 'center';
            const badge = isInput ? `IN: ${count}/${program.N}` : `OUT: ${count}/${program.N}`;
            ctx.fillText(badge, (sx0 + sx1) * 0.5, syBot + 12);
          }
        }
      };

      drawCombAndStack(PHYSICS_SPEC.combs.xIn, mech.zInComb, mech.inRemaining, program.inDeck, true);
      drawCombAndStack(PHYSICS_SPEC.combs.xOut, mech.zOutComb, mech.outCount, program.targetDeck, false);
      ctx.restore();
    }

    // --- L7: Static PTFE C-Chute, Outer Containment Shroud & Fixed PTFE Bottom Exit Bridge ---
    {
      ctx.save();
      const [chCx, chCz] = tr.toPx(sp.chuteCx, sp.chuteCz);
      const rInW = (sp.rChute - sp.chuteHalfGap) * tr.scale;
      const rOutW = (sp.rChute + sp.chuteHalfGap) * tr.scale;

      // C-Chute curved PTFE outer & inner rails (canvas angles: top = -pi/2, sweeping CW to -pi/2 + ALPHA_END)
      const a0 = -Math.PI * 0.5;
      const a1 = -Math.PI * 0.5 + ALPHA_END;
      ctx.strokeStyle = step.tag === 'C4' ? '#ffb85c' : 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = Math.max(1.5, sp.chuteWallT * tr.scale);
      ctx.beginPath();
      ctx.arc(chCx, chCz, rOutW, a0, a1, false);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
      ctx.lineWidth = Math.max(1.2, sp.chuteWallT * tr.scale * 0.85);
      ctx.beginPath();
      ctx.arc(chCx, chCz, rInW, a0, a1, false);
      ctx.stroke();

      // Straight radial throat guide rails (chute exit -> drum shroud)
      const nx = -Math.sin(PHI_ENTRY);
      const nz = Math.cos(PHI_ENTRY);
      for (const side of [-1, 1]) {
        const off = side * sp.chuteHalfGap;
        const [tx0, tz0] = tr.toPx(P_EXIT_X + nx * off, P_EXIT_Z + nz * off);
        const [tx1, tz1] = tr.toPx(
          dr.cx + dr.rShroudOut * Math.cos(PHI_ENTRY) + nx * off,
          dr.cz + dr.rShroudOut * Math.sin(PHI_ENTRY) + nz * off
        );
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx0, tz0);
        ctx.lineTo(tx1, tz1);
        ctx.stroke();
      }

      // Translucent PTFE Outer Containment Shroud (open at 1:45 entry & 55° unload shutter when engaged!)
      const [dcx, dcz] = tr.toPx(dr.cx, dr.cz);
      const rShPx = ((dr.rShroudIn + dr.rShroudOut) * 0.5) * tr.scale;
      const entryGap = 6.5 * DEG;
      const unloadTopAng = lerp(177.0 * DEG, 121.0 * DEG, mech.shutterOpenFrac);
      const unloadBotAng = lerp(183.0 * DEG, 187.0 * DEG, mech.shutterOpenFrac);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.44)';
      ctx.lineWidth = Math.max(2.0, 1.4 * tr.scale);
      // Upper arc: from 1:45 + gap CCW to unloadTopAng
      ctx.beginPath();
      ctx.arc(dcx, dcz, rShPx, -(PHI_ENTRY + entryGap), -unloadTopAng, true);
      ctx.stroke();
      // Lower arc: from unloadBotAng CCW to 1:45 - gap
      ctx.beginPath();
      ctx.arc(dcx, dcz, rShPx, -unloadBotAng, -(PHI_ENTRY - entryGap), true);
      ctx.stroke();

      // Fixed PTFE Bottom Exit Bridge (X in [-57.80, -52.20], Z in [414.60, 416.35])
      const [bx0, bz0] = tr.toPx(un.bridge.xMin, un.bridge.zTop);
      const [bx1, bz1] = tr.toPx(un.bridge.xMax, un.bridge.zBot);
      ctx.fillStyle = step.tag === 'U2' ? '#38bdf8' : '#cbd5e1';
      ctx.fillRect(bx0, bz0, bx1 - bx0, Math.max(2, bz1 - bz0));
      ctx.restore();
    }

    // --- L8: 304L Log-Spiral 9:00 Plow + All Rollers R1..R7 ---
    {
      ctx.save();
      // 304L Log-Spiral Plow Blade (sweeps from R=30.80 -> R=94.00; pivots +39° retracted!)
      ctx.strokeStyle = step.tag === 'U1' || step.tag === 'M2.3' ? '#ffb85c' : '#cbd5e1';
      ctx.lineWidth = Math.max(2.0, un.plow.bladeT * tr.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const pt = evalPlowPoint(i / 24, mech.plowRetractFrac);
        const [px, py] = tr.toPx(pt.x, pt.z);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Plow pivot hub pin (-80, 420)
      const [pvx, pvy] = tr.toPx(un.plow.pivot.x, un.plow.pivot.z);
      ctx.fillStyle = '#c99f68';
      ctx.beginPath();
      ctx.arc(pvx, pvy, Math.max(2.2, 2.2 * tr.scale), 0, Math.PI * 2);
      ctx.fill();

      // R1 Pick Roller (shuttles smoothly to X=6.0 dead-zone when retracted!)
      const r1x = lerp(rl.R1_Pick.cx, rl.R1_Pick.retractCx, mech.r1RetractFrac);
      drawRoller(tr, r1x, rl.R1_Pick.cz, rl.R1_Pick.r, '#1d4ed8', '#60a5fa', -mech.rollerSpinPhase, {
        tag: 'R1',
        activeGlow: step.tag === 'C1' || step.tag === 'C2',
      });

      // R2 FRR Feed & R3 FRR Torque-Limited Brake
      drawRoller(tr, rl.R2_FRR_Feed.cx, rl.R2_FRR_Feed.cz, rl.R2_FRR_Feed.r, '#1d4ed8', '#60a5fa', -mech.rollerSpinPhase, {
        tag: 'R2',
        activeGlow: step.tag === 'C3' || step.tag === 'R2',
      });
      const r3Spin = mech.frrBrakeLocked ? 0.0 : mech.rollerSpinPhase * 0.92;
      drawRoller(tr, rl.R3_FRR_Brake.cx, rl.R3_FRR_Brake.cz, rl.R3_FRR_Brake.r, '#b45309', '#f59e0b', r3Spin, {
        tag: 'R3',
        activeGlow: step.tag === 'C3',
        lockedGlow: mech.frrBrakeLocked,
      });

      // R4 Mid-Turn Pinch Pair (77.8°)
      drawRoller(tr, rl.R4_Mid_In.cx, rl.R4_Mid_In.cz, rl.R4_Mid_In.r, '#0f766e', '#2dd4bf', -mech.rollerSpinPhase * 2.1, {
        tag: 'R4',
        activeGlow: step.tag === 'C5',
      });
      drawRoller(tr, rl.R4_Mid_Out.cx, rl.R4_Mid_Out.cz, rl.R4_Mid_Out.r, '#475569', '#94a3b8', mech.rollerSpinPhase * 2.1, {
        activeGlow: step.tag === 'C5',
      });

      // R5 Twin Outboard Throat Launch Pinch (R=103, Y=±24)
      drawRoller(tr, rl.R5_Lch_In.cx, rl.R5_Lch_In.cz, rl.R5_Lch_In.r, '#0f766e', '#2dd4bf', -mech.rollerSpinPhase * 2.4, {
        tag: 'R5',
        activeGlow: step.tag === 'C7' || step.tag === 'C8',
      });
      drawRoller(tr, rl.R5_Lch_Out.cx, rl.R5_Lch_Out.cz, rl.R5_Lch_Out.r, '#475569', '#94a3b8', mech.rollerSpinPhase * 2.4, {
        activeGlow: step.tag === 'C7',
      });

      // R6 Lower Exit Pull-Out Silicone Roller (-55.0, 413.75)
      drawRoller(tr, rl.R6_Exit_Low.cx, rl.R6_Exit_Low.cz, rl.R6_Exit_Low.r, '#047857', '#34d399', mech.exitRollerPhase, {
        tag: isLoupe ? 'R6' : '',
        activeGlow: step.tag === 'U2',
      });

      // R7 West-of-Sweep Overhead Sponge Roller (-118.2, 418.5; ghosted when swung clear Y>+48)
      ctx.globalAlpha = lerp(1.0, 0.25, mech.r7RetractFrac);
      drawRoller(tr, rl.R7_Exit_Sq.cx, rl.R7_Exit_Sq.cz, rl.R7_Exit_Sq.r, '#b45309', '#fbbf24', -mech.exitRollerPhase * 0.85, {
        tag: isLoupe ? 'R7' : '',
        activeGlow: step.tag === 'U3',
      });
      ctx.restore();
    }

    // --- L9: VEML3328 & 300 kHz Murata MA300D1-1 Ultrasonic TX/RX + Animated Wavefronts ---
    {
      ctx.save();
      const v = PHYSICS_SPEC.sensors.veml3328;
      const [vx, vz] = tr.toPx(v.cx, v.cz);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(vx - 2.2 * tr.scale, vz - 2.2 * tr.scale, 4.4 * tr.scale, 4.4 * tr.scale);

      const m = PHYSICS_SPEC.sensors.murata;
      const drawCan = (cx, cz, lbl) => {
        const [mx, mz] = tr.toPx(cx, cz);
        ctx.save();
        ctx.translate(mx, mz);
        ctx.rotate(-(PHI_ENTRY - Math.PI * 0.5));
        const bw = m.bodyW * tr.scale;
        const bh = m.bodyH * tr.scale;
        ctx.fillStyle = mech.murataTripped ? '#9f1239' : '#065f46';
        ctx.strokeStyle = mech.murataTripped ? '#fb7185' : '#34d399';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 2);
        ctx.fill();
        ctx.stroke();
        if (isLoupe || tr.scale >= 2.0) {
          ctx.fillStyle = '#ecfdf5';
          ctx.font = '700 7.5px "SF Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, 0, 0);
        }
        ctx.restore();
      };
      drawCan(m.tx.cx, m.tx.cz, 'TX');
      drawCan(m.rx.cx, m.rx.cz, 'RX');

      // Animated 300 kHz Gaussian Wavefronts crossing 21 mm gap!
      const [txX, txY] = tr.toPx(m.tx.cx, m.tx.cz);
      const [rxX, rxY] = tr.toPx(m.rx.cx, m.rx.cz);
      const beamColor = mech.murataTripped ? '#fb7185' : '#34d399';
      ctx.strokeStyle = mech.murataActive ? beamColor : 'rgba(52, 211, 153, 0.22)';
      ctx.lineWidth = mech.murataActive ? 1.8 : 1.0;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(txX, txY);
      ctx.lineTo(rxX, rxY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (mech.murataActive) {
        const pulseBase = (state.cursor.tSec * 4.5) % 1.0;
        const dxB = rxX - txX;
        const dyB = rxY - txY;
        const angB = Math.atan2(dyB, dxB);
        for (let w = 0; w < 4; w++) {
          const f = (pulseBase + w * 0.25) % 1.0;
          // On double-sheet trip, waves reflect back from card midpoint (f <= 0.5)
          const fPos = mech.murataTripped && f > 0.52 ? 1.04 - f : f;
          const wx = txX + dxB * fPos;
          const wy = txY + dyB * fPos;
          ctx.strokeStyle = mech.murataTripped && f > 0.52 ? 'rgba(251, 113, 133, 0.85)' : beamColor;
          ctx.globalAlpha = 0.85 * Math.sin(f * Math.PI);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(wx, wy, 4.5 * tr.scale, angB - 0.55, angB + 0.55);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // --- L10: Active Flexed Euler-Bernoulli Card(s) + Piggyback Fault Card ---
    const drawCardSpine = (cardObj, isPiggy = false) => {
      if (!cardObj || !cardObj.spine || cardObj.spine.length < 2) return;
      const pts = cardObj.spine;
      const cardThickPx = Math.max(isLoupe ? 2.8 : 2.4, deckMat.tMm * tr.scale * (isLoupe ? 2.4 : 3.2));

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Glow aura behind active card
      ctx.strokeStyle = isPiggy ? 'rgba(251, 113, 133, 0.45)' : 'rgba(255, 184, 92, 0.35)';
      ctx.lineWidth = cardThickPx + 4.5;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [px, py] = tr.toPx(pts[i].x, pts[i].z);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Segment-by-segment Euler-Bernoulli strain-colored card body
      ctx.lineWidth = cardThickPx;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = tr.toPx(pts[i].x, pts[i].z);
        const [x1, y1] = tr.toPx(pts[i + 1].x, pts[i + 1].z);
        ctx.strokeStyle = isPiggy ? '#fb7185' : strainColor(pts[i].strainPct);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Leading Edge (LE) diamond & Trailing Edge (TE) marker
      const [lex, ley] = tr.toPx(cardObj.le.x, cardObj.le.z);
      const [tex, tey] = tr.toPx(cardObj.te.x, cardObj.te.z);
      ctx.fillStyle = isPiggy ? '#fb7185' : '#34d399';
      ctx.beginPath();
      ctx.moveTo(lex, ley - 4);
      ctx.lineTo(lex + 4, ley);
      ctx.lineTo(lex, ley + 4);
      ctx.lineTo(lex - 4, ley);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(tex, tey, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Floating Card Rank/Suit Pill
      if (!isMini && cardObj.card) {
        const mid = pts[Math.floor(pts.length * 0.5)];
        const [mx, my] = tr.toPx(mid.x, mid.z);
        const tag = isPiggy ? `${cardObj.card.label} (2ND)` : cardObj.card.label;
        ctx.font = `700 ${isLoupe ? 11 : 10}px "SF Mono", monospace`;
        const tw = ctx.measureText(tag).width;
        const bx = mx - tw * 0.5 - 5;
        const by = my - (isPiggy ? -8 : 22);
        ctx.fillStyle = 'rgba(14, 12, 10, 0.92)';
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 10, 16, 4);
        ctx.fill();
        ctx.strokeStyle = isPiggy ? '#fb7185' : cardObj.card.color;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = isPiggy ? '#fecdd3' : cardObj.card.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, mx, by + 8.5);
      }
      ctx.restore();
    };

    if (state.cards.piggybackCard) drawCardSpine(state.cards.piggybackCard, true);
    if (state.cards.activeCard) drawCardSpine(state.cards.activeCard, false);

    // --- L11: Active Contact Highlight Halo & Free-Body Force Vectors ---
    if (!isMini && toggles.vectors && state.activeContact.vectors) {
      for (const v of state.activeContact.vectors) {
        drawVectorArrow(tr, v.x, v.z, v.dx, v.dz, v.color, v.label, isLoupe);
      }
    }

    // --- L12: Component Callout Labels ([L]) ---
    if (!isMini && !isLoupe && toggles.labels) {
      const labels = [
        [55, 578, 'INPUT COMB (X=+55)'],
        [107.86, 578, 'RICOH FRR NIP'],
        [152, 540, 'R=38 PTFE CHUTE'],
        [146, 463, '300kHz MURATA'],
        [43, 336, '188.4mm 54-SLOT DRUM'],
        [-14, 456, '9:00 304L PLOW'],
        [-90, 383, 'OUTPUT COMB (X=-90)'],
        [-112, 434, 'R7 SQRE'],
      ];
      ctx.save();
      ctx.font = '600 8.5px "SF Mono", monospace';
      ctx.textAlign = 'center';
      for (const [lx, lz, text] of labels) {
        const [px, py] = tr.toPx(lx, lz);
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = 'rgba(18, 16, 14, 0.78)';
        ctx.fillRect(px - tw * 0.5 - 3, py - 8, tw + 6, 11);
        ctx.fillStyle = 'rgba(201, 159, 104, 0.86)';
        ctx.fillText(text, px, py);
      }
      ctx.restore();
    }
  }

  // Draw millimeter rulers along left & bottom edges of main stage
  function drawRulers(tr) {
    ctx.save();
    ctx.font = '9px "SF Mono", monospace';
    ctx.fillStyle = 'rgba(181, 170, 156, 0.55)';
    ctx.textAlign = 'center';
    for (let x = -100; x <= 150; x += 50) {
      const [px] = tr.toPx(x, VB.zMin);
      if (px > 38 && px < width - 16) {
        ctx.fillText(`${x}`, px, height - 8);
      }
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const zTickX = Math.max(30, tr.originX - 8);
    for (let z = 350; z <= 550; z += 50) {
      const [, py] = tr.toPx(VB.xMin, z);
      if (py > 46 && py < height - 24) {
        ctx.fillText(`${z}`, zTickX, py);
      }
    }
    ctx.restore();
  }

  // Render full frame (handles all 3 view modes: static_loupe | static_full | zoom_stage)
  function render(state, program, viewMode, toggles, dt) {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#13110f';
    ctx.fillRect(0, 0, width, height);

    const baseTr = computeBaseTransform(viewMode);
    const focal = state.activeContact.focal || { x: 43, z: 415 };

    // Snap immediately on first paint so initial contact / deep-link renders dead-centered!
    if (!loupeInitialized) {
      loupeFocalX = focal.x;
      loupeFocalZ = focal.z;
      camCx = focal.x;
      camCz = focal.z;
      if (viewMode === 'zoom_stage') camZoom = state.step.phaseId === 'P0' || state.step.phaseId === 'P4' ? 1.15 : 2.55;
      loupeInitialized = true;
    }

    // Smooth focal tracking for loupe & zoom mode
    const kSmooth = 1 - Math.exp(-10.0 * clamp(dt, 0.001, 0.05));
    loupeFocalX += (focal.x - loupeFocalX) * kSmooth;
    loupeFocalZ += (focal.z - loupeFocalZ) * kSmooth;

    let mainTr = baseTr;
    if (viewMode === 'zoom_stage') {
      const targetZoom = state.step.phaseId === 'P0' || state.step.phaseId === 'P4' ? 1.15 : 2.55;
      camZoom += (targetZoom - camZoom) * kSmooth;
      camCx += (focal.x - camCx) * kSmooth;
      camCz += (focal.z - camCz) * kSmooth;
      mainTr = makeLocalTransform(camCx, camCz, baseTr.scale * camZoom, 0, 0, width, height);
    } else {
      camZoom += (1.0 - camZoom) * kSmooth;
      camCx += ((VB.xMin + VB.xMax) * 0.5 - camCx) * kSmooth;
      camCz += ((VB.zMin + VB.zMax) * 0.5 - camCz) * kSmooth;
    }
    lastTransform = mainTr;

    // 1. Main Cross-Section World
    drawMechanismWorld(mainTr, state, program, toggles, { isLoupe: false, isMini: false });
    if (toggles.grid && viewMode !== 'zoom_stage') drawRulers(mainTr);

    // 2. Static + 3.2x Optical Contact Loupe (DEFAULT — Zero Overlap in Dedicated Left Margin!)
    if (viewMode === 'static_loupe') {
      const lSize = baseTr.loupeSize;
      const boxHalfMm = 19.5; // 39 x 39 mm crisp window so all vector labels fit cleanly!
      const [rx0, ry0] = mainTr.toPx(loupeFocalX - boxHalfMm, loupeFocalZ + boxHalfMm);
      const [rx1, ry1] = mainTr.toPx(loupeFocalX + boxHalfMm, loupeFocalZ - boxHalfMm);

      const lx = 14;
      const ly = Math.max(54, Math.min(height - lSize - 32, (height - lSize) * 0.44));

      // Dashed brass reticle on main static cross-section + hairline leader to Loupe
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 184, 92, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
      ctx.setLineDash([]);

      const anchorX = lx + lSize * 0.5 < (rx0 + rx1) * 0.5 ? lx + lSize : lx;
      const anchorY = ly + lSize * 0.5;
      const targetX = lx + lSize * 0.5 < (rx0 + rx1) * 0.5 ? rx0 : rx1;
      const targetY = (ry0 + ry1) * 0.5;
      ctx.strokeStyle = 'rgba(255, 184, 92, 0.45)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // Clipped 3.2x Loupe Sub-Canvas
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#100e0c';
      ctx.beginPath();
      ctx.roundRect(lx, ly, lSize, lSize, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.clip();

      const loupeScale = lSize / (boxHalfMm * 2);
      const loupeTr = makeLocalTransform(loupeFocalX, loupeFocalZ, loupeScale, lx, ly, lSize, lSize);
      drawMechanismWorld(loupeTr, state, program, toggles, { isLoupe: true, isMini: false });

      // Loupe top brass header strip & 5 mm scale bar
      ctx.fillStyle = 'rgba(16, 14, 12, 0.84)';
      ctx.fillRect(lx, ly, lSize, 22);
      ctx.font = '700 9.5px "SF Mono", monospace';
      ctx.fillStyle = '#ffb85c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`3.2× LOUPE · ${state.step.tag}`, lx + 8, ly + 11.5);

      const barPx = 5.0 * loupeScale;
      const bx = lx + lSize - barPx - 10;
      const by = ly + lSize - 11;
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by - 3);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + barPx, by);
      ctx.lineTo(bx + barPx, by - 3);
      ctx.stroke();
      ctx.font = '8.5px "SF Mono", monospace';
      ctx.fillStyle = '#b5aa9c';
      ctx.textAlign = 'center';
      ctx.fillText('5 mm', bx + barPx * 0.5, by - 6);
      ctx.restore();

      // Brass bezel rim around Loupe
      ctx.strokeStyle = 'rgba(201, 159, 104, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(lx, ly, lSize, lSize, 12);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Static Overview Minimap when in Zoom Stage mode
    if (viewMode === 'zoom_stage') {
      const mw = 166;
      const mh = 152;
      const mx = 14;
      const my = height - mh - 28;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 14, 12, 0.90)';
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 10);
      ctx.fill();
      ctx.save();
      ctx.clip();
      const miniScale = Math.min((mw - 10) / VB_W, (mh - 22) / VB_H);
      const miniTr = makeLocalTransform((VB.xMin + VB.xMax) * 0.5, (VB.zMin + VB.zMax) * 0.5, miniScale, mx, my + 12, mw, mh - 12);
      drawMechanismWorld(miniTr, state, program, { grid: false, vectors: false, pitches: false, labels: false }, { isMini: true });
      const [vx0, vy0] = miniTr.toPx(...mainTr.toMm(0, 0));
      const [vx1, vy1] = miniTr.toPx(...mainTr.toMm(width, height));
      ctx.strokeStyle = '#ffb85c';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
      ctx.restore();
      ctx.strokeStyle = 'rgba(201, 159, 104, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 10);
      ctx.stroke();
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = '#c99f68';
      ctx.fillText('STATIC OVERVIEW', mx + 8, my + 12);
      ctx.restore();
    }

    // 4. Live cursor (X, Z) mm readout pill in bottom-left
    if (hoverWorld) {
      ctx.save();
      const txt = `X=${hoverWorld.x.toFixed(1)} mm · Z=${hoverWorld.z.toFixed(1)} mm`;
      ctx.font = '10px "SF Mono", monospace';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(18, 16, 14, 0.85)';
      ctx.beginPath();
      ctx.roundRect(38, height - 25, tw + 14, 18, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(201, 159, 104, 0.30)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#d6ccc0';
      ctx.fillText(txt, 45, height - 13);
      ctx.restore();
    }

    ctx.restore();
  }

  // Hit-testing: click any contact station or drum slot directly on the blueprint!
  function hitTest(clientX, clientY, state) {
    if (!lastTransform) return null;
    const rect = canvasEl.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const [xMm, zMm] = lastTransform.toMm(px, py);

    // 1. Check 13 contact focal zones (within 15 mm)
    let bestTag = null;
    let bestDist = 15.0;
    for (const tag of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'U1', 'U2', 'U3', 'U4']) {
      const f = CONTACT_META[tag].focal;
      const d = Math.hypot(xMm - f.x, zMm - f.z);
      if (d < bestDist) {
        bestDist = d;
        bestTag = tag;
      }
    }
    if (bestTag) return { type: 'contact', tag: bestTag, x: xMm, z: zMm };

    // 2. Check drum slot ring (R in [30, 95] mm around drum center)
    const dx = xMm - PHYSICS_SPEC.drum.cx;
    const dz = zMm - PHYSICS_SPEC.drum.cz;
    const r = Math.hypot(dx, dz);
    if (r >= 30 && r <= 96 && state) {
      const psiClick = Math.atan2(dz, dx);
      let bestSlot = -1;
      let bestAng = 0.08;
      for (let s = 0; s < 54; s++) {
        const psi = slotWorldAngle(s, state.mechanism.drumTheta);
        const diff = Math.abs(Math.atan2(Math.sin(psiClick - psi), Math.cos(psiClick - psi)));
        if (diff < bestAng) {
          bestAng = diff;
          bestSlot = s;
        }
      }
      if (bestSlot >= 0) return { type: 'slot', slot: bestSlot, card: state.cards.drumSlots[bestSlot] };
    }
    return null;
  }

  function setPointer(clientX, clientY) {
    if (!lastTransform || clientX === null) {
      hoverWorld = null;
      return;
    }
    const rect = canvasEl.getBoundingClientRect();
    const [x, z] = lastTransform.toMm(clientX - rect.left, clientY - rect.top);
    hoverWorld = x >= VB.xMin && x <= VB.xMax && z >= VB.zMin && z <= VB.zMax ? { x, z } : null;
  }

  resize();
  return { resize, render, hitTest, setPointer, snapToState };
}
