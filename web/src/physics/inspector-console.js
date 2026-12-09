// web/src/physics/inspector-console.js — Active Surface-Pair Physics Inspector, Adaptive Mini-Scope & RP2350 Console

import { clamp } from './physics-spec.js';

export function createInspectorAndConsole({ onSelectCard, onSelectStep }) {
  const tagEl = document.getElementById('insp-tag');
  const titleEl = document.getElementById('insp-title');
  const statusEl = document.getElementById('insp-status');
  const surfAEl = document.getElementById('insp-surf-a');
  const surfBEl = document.getElementById('insp-surf-b');
  const kpiGridEl = document.getElementById('insp-kpis');
  const eqEl = document.getElementById('insp-eq');
  const scopeCanvas = document.getElementById('scope-canvas');
  const scopeCtx = scopeCanvas.getContext('2d');

  const seedEl = document.getElementById('con-seed');
  const matchBadgeEl = document.getElementById('con-match');
  const seqStatsEl = document.getElementById('con-seq-stats');
  const matrixEl = document.getElementById('seq-matrix');
  const logListEl = document.getElementById('console-log');
  const sortBtns = document.querySelectorAll('[data-matrix-sort]');

  let matrixSort = 'target'; // 'target' (OUT[0..N-1] / S0..S53) | 'pick' (IN[0..N-1])
  let chipNodes = new Map();
  let lastLogCount = -1;
  let lastProgramRef = null;
  let lastActiveStepIdx = -1;

  sortBtns.forEach((b) =>
    b.addEventListener('click', () => {
      matrixSort = b.dataset.matrixSort;
      sortBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.matrixSort === matrixSort));
      if (lastProgramRef) rebuildMatrix(lastProgramRef);
    })
  );

  function rebuildMatrix(program) {
    lastProgramRef = program;
    matrixEl.innerHTML = '';
    chipNodes = new Map();
    const items =
      matrixSort === 'target'
        ? program.targetMeta.map((tm) => ({
            card: tm.card,
            slot: tm.slot,
            sub: `S${String(tm.slot).padStart(2, '0')}`,
            isTop: tm.targetPos === program.N - 1,
          }))
        : program.loadPlan.map((lp) => ({
            card: lp.card,
            slot: lp.slot,
            sub: `S${String(lp.slot).padStart(2, '0')}`,
            isTop: lp.targetPos === program.N - 1,
          }));

    const cols = program.N <= 12 ? 6 : 9;
    matrixEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

    for (const it of items) {
      const btn = document.createElement('button');
      btn.className = 'seq-chip';
      btn.title = `${it.card.label} → Slot ${it.sub}${it.isTop ? ' (TOP · DEAL 1ST)' : ''} — Click to jump to Load/Unload`;
      btn.innerHTML = `<span class="sc-card" style="color:${it.card.color}">${it.card.label}</span><span class="sc-slot">${it.isTop ? 'TOP' : it.sub}</span>`;
      btn.addEventListener('click', () => {
        if (onSelectCard) onSelectCard(it.card.id);
      });
      matrixEl.appendChild(btn);
      chipNodes.set(it.card.id, btn);
    }
    seedEl.textContent = `SEED ${program.seedHex} · ${program.N} CARDS`;
  }

  function rebuildLog(program) {
    logListEl.innerHTML = '';
    lastLogCount = 0;
    lastActiveStepIdx = -1;
  }

  // Adaptive high-DPI mini-oscilloscope tailored to the active surface-pair physics!
  function drawMiniScope(scopeData) {
    const rect = scopeCanvas.parentElement.getBoundingClientRect();
    const w = Math.max(220, Math.floor(rect.width));
    const h = Math.max(66, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (scopeCanvas.width !== Math.round(w * dpr) || scopeCanvas.height !== Math.round(h * dpr)) {
      scopeCanvas.width = Math.round(w * dpr);
      scopeCanvas.height = Math.round(h * dpr);
    }
    const ctx = scopeCtx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#0e0c0a';
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(201, 159, 104, 0.08)';
    ctx.lineWidth = 0.7;
    for (let x = 24; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 16; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const type = scopeData?.type || 'scurve';

    if (type === 'us300k') {
      // Live 300 kHz Gaussian Ultrasonic RF Oscilloscope + 74 dB Threshold!
      const db = scopeData.activeDb;
      const tripped = scopeData.tripped;
      const ampNorm = tripped ? 0.10 : 0.62;
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = tripped ? '#fb7185' : '#34d399';
      ctx.fillText(
        `MURATA 300 kHz RX · A=${db.toFixed(1)} dB (${tripped ? '2-SHEET TRIP!' : '1-CARD PASS'})`,
        8,
        12
      );
      // Threshold dashed line
      const yTh = h * 0.54;
      ctx.strokeStyle = 'rgba(255, 184, 92, 0.65)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(8, yTh);
      ctx.lineTo(w - 8, yTh);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb85c';
      ctx.textAlign = 'right';
      ctx.fillText('74.0 dB THRESH', w - 8, yTh - 3);
      ctx.textAlign = 'left';

      // Gaussian-enveloped 300 kHz carrier burst
      const cy = h * 0.64;
      const maxH = h * 0.30;
      ctx.strokeStyle = tripped ? '#fb7185' : '#34d399';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const x = 8 + u * (w - 16);
        const env = Math.exp(-Math.pow((u - 0.48) / 0.16, 2));
        const carrier = Math.sin(u * Math.PI * 38 + (scopeData.phase || 0) * 10);
        const y = cy - env * carrier * maxH * ampNorm;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (type === 'frr_cmp') {
      // FRR 1-Card Pass vs 2-Card Arrest Force Comparator
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = scopeData.arresting ? '#fb7185' : '#c99f68';
      ctx.fillText(
        scopeData.arresting
          ? 'FRR SLIP CLUTCH LOCKED · F_cc < F_slip < F_feed (2-CARD ARREST!)'
          : 'FRR SEPARATION INEQUALITY · F_cc < F_slip (1.60 N) < F_feed',
        8,
        12
      );
      const maxF = 3.2;
      const bars = [
        { lbl: 'F_cc (2c drag)', v: scopeData.fCc, col: '#fb7185' },
        { lbl: 'F_slip (R3)', v: scopeData.fSlip, col: '#ffb85c' },
        { lbl: 'F_feed (R2)', v: scopeData.fFeed, col: '#34d399' },
      ];
      bars.forEach((b, i) => {
        const y = 22 + i * 16;
        const bw = clamp(b.v / maxF, 0, 1) * (w - 148);
        ctx.fillStyle = '#b5aa9c';
        ctx.font = '8.5px "SF Mono", monospace';
        ctx.fillText(b.lbl, 8, y + 8);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(96, y, w - 148, 10);
        ctx.fillStyle = b.col;
        ctx.fillRect(96, y, bw, 10);
        ctx.fillStyle = '#f4efe6';
        ctx.fillText(`${b.v.toFixed(2)}N`, 100 + bw, y + 8);
      });
    } else if (type === 'strain') {
      // Euler-Bernoulli card bend strain vs yield limit
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = '#ffb85c';
      ctx.fillText(`EULER-BERNOULLI BENDING · σ=${scopeData.sigmaMPa.toFixed(1)} / ${scopeData.sigmaY} MPa (${scopeData.sfBend.toFixed(2)}× SF)`, 8, 12);
      const base = h - 12;
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(8, 22);
      ctx.lineTo(w - 8, 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffb85c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = 8 + u * (w - 16);
        const plateau = u > 0.15 && u < 0.85 ? 1 : u <= 0.15 ? u / 0.15 : (1 - u) / 0.15;
        const ratio = clamp(scopeData.sigmaMPa / scopeData.sigmaY, 0, 0.95);
        const y = base - plateau * ratio * (base - 22);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (type === 'pitch') {
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('POSITIVE TRANSPORT PITCH CHAIN (ALL ≤ 51.6 mm < 63.5 mm CARD)', 8, 12);
      const scale = (w - 28) / 160;
      const sx = 14;
      const drawSeg = (x0, len, lbl, y, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(sx + x0 * scale, y, len * scale, 10);
        ctx.fillStyle = '#0e0c0a';
        ctx.font = '700 8px "SF Mono", monospace';
        ctx.fillText(lbl, sx + x0 * scale + 4, y + 8);
      };
      drawSeg(0, 39.86, 'P12 39.9', 24, '#3b82f6');
      drawSeg(39.86, 51.59, 'P23 51.6', 24, '#14b8a6');
      drawSeg(91.45, 51.59, 'P34 51.6', 24, '#10b981');
      drawSeg(44, 63.50, '63.50 mm CARD (+11.9 mm DUAL-NIP OVERLAP)', 42, '#ffb85c');
    } else if (type === 'plow' || type === 'buckle' || type === 'frr_bar') {
      const bars =
        type === 'plow'
          ? [
              { label: 'Plow α_p', val: scopeData.alphaP, max: 80, color: '#38bdf8', unit: '°' },
              { label: 'Jam α_lock', val: scopeData.alphaLock, max: 80, color: '#34d399', unit: '°' },
            ]
          : type === 'buckle'
          ? [
              { label: 'F_cc drag', val: scopeData.fCc, max: 2.5, color: '#fb7185', unit: 'N' },
              { label: 'R7 F_drv', val: scopeData.fDrv, max: 2.5, color: '#34d399', unit: 'N' },
              { label: 'Euler F_cr', val: scopeData.fCr, max: 2.5, color: '#ffb85c', unit: 'N' },
            ]
          : scopeData.bars.map((b) => ({ ...b, unit: 'N' }));
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = '#c99f68';
      ctx.fillText(
        type === 'plow'
          ? `LOG-SPIRAL ANTI-JAM MARGIN · SF = ${scopeData.sfPlow.toFixed(2)}×`
          : type === 'buckle'
          ? `ANTI-BUCKLING EULER MARGIN · SF = ${scopeData.sfBuckle.toFixed(2)}×`
          : scopeData.title || 'FORCE BALANCE',
        8,
        12
      );
      bars.forEach((b, i) => {
        const y = 22 + i * 16;
        const bw = clamp(b.val / b.max, 0, 1) * (w - 140);
        ctx.fillStyle = '#b5aa9c';
        ctx.font = '8.5px "SF Mono", monospace';
        ctx.fillText(b.label, 8, y + 8);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(88, y, w - 140, 10);
        ctx.fillStyle = b.color;
        ctx.fillRect(88, y, bw, 10);
        ctx.fillStyle = '#f4efe6';
        ctx.fillText(`${b.val.toFixed(2)}${b.unit}`, 92 + bw, y + 8);
      });
    } else {
      // S-Curve / Velocity / Energy / Verify trace
      ctx.font = '700 8.5px "SF Mono", monospace';
      ctx.fillStyle = type === 'verify' ? '#34d399' : '#38bdf8';
      ctx.fillText(
        type === 'verify'
          ? 'RP2350B PERMUTATION AUDIT · OUT[0..N-1] === TARGET[0..N-1] · TV = 0.00000 ✓'
          : type === 'energy'
          ? `IMPACT KE = ${(scopeData.keHub || 0.11).toFixed(3)} mJ · SEALED = ${(scopeData.dbaSealed || 4.4).toFixed(1)} dBA`
          : 'C² MINIMUM-JERK QUINTIC S-CURVE · 75 kHz FOC DIRECT DRIVE',
        8,
        12
      );
      const base = h - 10;
      ctx.strokeStyle = type === 'verify' ? '#34d399' : '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = 8 + u * (w - 16);
        const bell = Math.sin(u * Math.PI);
        const y = type === 'verify' ? base - (h - 28) * 0.72 : base - bell * bell * (h - 28);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function update(program, state) {
    if (program !== lastProgramRef) {
      rebuildMatrix(program);
      rebuildLog(program);
    }

    // 1. Update Active Surface-Pair Physics Inspector
    const ac = state.activeContact;
    tagEl.textContent = ac.tag;
    titleEl.textContent = ac.title;
    statusEl.textContent = ac.statusText;
    statusEl.className = `insp-badge st-${ac.status.toLowerCase()}`;
    surfAEl.textContent = ac.surfaceA;
    surfBEl.textContent = ac.surfaceB;
    eqEl.textContent = ac.equation;

    kpiGridEl.innerHTML = ac.kpis
      .map((k) => `<div class="kpi-cell"><span class="kpi-k">${k.k}</span><span class="kpi-v c-${k.c}">${k.v}</span></div>`)
      .join('');

    drawMiniScope(ac.scopeData);

    // 2. Update 54-Chip Condensed Planned Sequence Matrix
    for (const [cardId, btn] of chipNodes.entries()) {
      const st = state.cards.cardStatus.get(cardId) || 'QUEUED';
      btn.dataset.state = st;
    }
    seqStatsEl.textContent = `Placed ${state.counts.placedCount}/${state.counts.N} · Verified ${state.counts.verifiedCount}/${state.counts.N}`;
    if (state.counts.matchVerified) {
      matchBadgeEl.textContent = `PLAN === ACTUAL (${state.counts.N}/${state.counts.N} ✓)`;
      matchBadgeEl.className = 'match-pill ok';
    } else if (state.step.hasUsFault || state.step.hasFrrFault) {
      matchBadgeEl.textContent = state.step.hasUsFault ? 'FAULT · 300kHz RECOVERY' : 'FRR CLUTCH ARREST';
      matchBadgeEl.className = 'match-pill warn';
    } else {
      matchBadgeEl.textContent = `EXECUTING ${state.phase.short.toUpperCase()}`;
      matchBadgeEl.className = 'match-pill run';
    }

    // 3. Sync 1:1 Monospace Live Execution Log (trim backward cleanly, append forward!)
    const targetCount = state.cursor.stepIdx + 1;
    if (targetCount < lastLogCount) {
      while (logListEl.childElementCount > targetCount) {
        logListEl.removeChild(logListEl.lastElementChild);
      }
    } else if (targetCount > lastLogCount) {
      // Keep render ultra-fast even when jumping straight to step 710!
      const frag = document.createDocumentFragment();
      for (let i = Math.max(0, lastLogCount); i < targetCount; i++) {
        const ln = program.logLines[i];
        const row = document.createElement('button');
        row.className = `log-row sev-${ln.sev.toLowerCase()}`;
        row.dataset.stepIdx = String(ln.stepIdx);
        row.innerHTML = `<span class="lg-t">${ln.tStr}</span><span class="lg-a">[${ln.addr}]</span><span class="lg-s">${ln.sub}</span><span class="lg-m">${ln.msg}</span>`;
        row.addEventListener('click', () => {
          if (onSelectStep) onSelectStep(ln.stepIdx);
        });
        frag.appendChild(row);
      }
      logListEl.appendChild(frag);
    }
    lastLogCount = targetCount;

    if (lastActiveStepIdx !== state.cursor.stepIdx) {
      const prev = logListEl.querySelector('.log-row.active');
      if (prev) prev.classList.remove('active');
      const curRow = logListEl.lastElementChild;
      if (curRow) {
        curRow.classList.add('active');
        curRow.scrollIntoView({ block: 'nearest' });
      }
      lastActiveStepIdx = state.cursor.stepIdx;
    }
  }

  return { update };
}
