// web/src/physics/main.js — 3-Level Drill-Down Controller, Keyboard Bindings & QA API

import {
  LOAD_CONTACT_ORDER,
  UNLOAD_CONTACT_ORDER,
  RECOVERY_CONTACT_ORDER,
  clamp,
} from './physics-spec.js';
import {
  FAULT_MODES,
  MACRO_PHASES,
  compileShuffleProgram,
  locateTimeInProgram,
  evaluateTwinState,
} from './shuffle-engine.js';
import { createCrossSectionRenderer } from './cross-section-canvas.js';
import { createInspectorAndConsole } from './inspector-console.js';

const FAULT_CYCLE = ['NONE', 'FRR_BRAKE_ARREST', 'ULTRASONIC_RETRACT'];
const VIEW_CYCLE = ['static_loupe', 'zoom_stage', 'static_full'];
const RATES = [0.25, 0.5, 1, 2, 4];

function initPhysicsTwin() {
  const canvasEl = document.getElementById('cross-canvas');
  const renderer = createCrossSectionRenderer(canvasEl);

  const hudPhaseEl = document.getElementById('hud-phase');
  const hudTripEl = document.getElementById('hud-trip');
  const railEl = document.getElementById('contact-rail');
  const scrubScopeEl = document.getElementById('scrub-scope');
  const scrubber = document.getElementById('scrubber');
  const timeReadout = document.getElementById('time-readout');
  const playBtn = document.getElementById('btn-play');
  const faultBtn = document.getElementById('btn-fault');
  const reseedBtn = document.getElementById('btn-reseed');

  const appState = {
    seed: 0x4a9f21c8,
    deckMaterialId: 'FRESH_LINEN',
    deckModeId: 'PITCH_54',
    speedModeId: 'PITCH_45',
    faultModeId: 'NONE',

    level: 3, // 1 = Macro Phase, 2 = Card Trip, 3 = Surface Contact
    viewMode: 'static_loupe', // 'static_loupe' | 'static_full' | 'zoom_stage'
    playing: false,
    rate: 1.0,
    toggles: { vectors: true, grid: true, pitches: false, labels: true },

    cursor: { stepIdx: 0, subU: 0.55 },
  };

  let program = compileShuffleProgram({
    seed: appState.seed,
    deckModeId: appState.deckModeId,
    deckMaterialId: appState.deckMaterialId,
    speedModeId: appState.speedModeId,
    faultModeId: appState.faultModeId,
  });

  // Boot at Card #01 C3 (Ricoh FRR Singulation Nip) so Derek immediately sees live forces & card physics!
  function jumpToDefaultSpotlight() {
    const idx = program.steps.findIndex((s) => s.phaseId === 'P1' && s.k === 0 && s.tag === 'C3');
    appState.cursor = { stepIdx: idx >= 0 ? idx : 0, subU: 0.55 };
  }
  jumpToDefaultSpotlight();

  // Build clickable 13-pill Contact Rail (+ dynamic R1..R3 pills when C6 fault active!)
  function rebuildContactRail(showRecovery) {
    railEl.innerHTML = '';
    const mkLbl = (txt) => {
      const s = document.createElement('span');
      s.className = 'rail-lbl';
      s.textContent = txt;
      return s;
    };
    const mkSep = () => {
      const d = document.createElement('span');
      d.className = 'rail-sep';
      return d;
    };
    const mkPill = (tag, isRec = false) => {
      const b = document.createElement('button');
      b.className = `c-pill${isRec ? ' rec' : ''}`;
      b.dataset.contactTag = tag;
      b.textContent = tag;
      b.addEventListener('click', () => jumpToContact(tag));
      return b;
    };

    railEl.appendChild(mkLbl('LOAD'));
    for (const tag of LOAD_CONTACT_ORDER) {
      railEl.appendChild(mkPill(tag));
      if (tag === 'C6' && showRecovery) {
        for (const rTag of RECOVERY_CONTACT_ORDER) railEl.appendChild(mkPill(rTag, true));
      }
    }
    railEl.appendChild(mkSep());
    railEl.appendChild(mkLbl('UNLOAD'));
    for (const tag of UNLOAD_CONTACT_ORDER) railEl.appendChild(mkPill(tag));
  }
  rebuildContactRail(false);

  const inspector = createInspectorAndConsole({
    onSelectCard(cardId) {
      const entry = program.cardTripMap.get(cardId);
      if (!entry) return;
      const curStep = program.steps[appState.cursor.stepIdx];
      // First click jumps to card's Load trip (C3 FRR nip); clicking again toggles to its Unload trip (U1)!
      const curTrip = curStep.tripIdx;
      const targetTripIdx =
        curTrip === entry.loadTripIdx && entry.unloadTripIdx >= 0
          ? entry.unloadTripIdx
          : entry.loadTripIdx;
      const tr = program.trips[targetTripIdx];
      const preferredTag = tr.kind === 'load' ? 'C3' : 'U1';
      let targetStep = tr.stepStart;
      for (let i = tr.stepStart; i <= tr.stepEnd; i++) {
        if (program.steps[i].tag === preferredTag) {
          targetStep = i;
          break;
        }
      }
      appState.playing = false;
      appState.cursor = { stepIdx: targetStep, subU: 0.50 };
      syncUi();
    },
    onSelectStep(stepIdx) {
      appState.playing = false;
      appState.cursor = { stepIdx: clamp(stepIdx, 0, program.steps.length - 1), subU: 0.50 };
      syncUi();
    },
  });

  function recompile(keepSpotlight = false) {
    const prevStep = program.steps[appState.cursor.stepIdx];
    const prevTag = prevStep ? prevStep.tag : 'C3';
    const prevK = prevStep && prevStep.k !== undefined ? prevStep.k : 0;
    const prevPhase = prevStep ? prevStep.phaseId : 'P1';

    program = compileShuffleProgram({
      seed: appState.seed,
      deckModeId: appState.deckModeId,
      deckMaterialId: appState.deckMaterialId,
      speedModeId: appState.speedModeId,
      faultModeId: appState.faultModeId,
    });
    rebuildContactRail(appState.faultModeId === 'ULTRASONIC_RETRACT');

    if (keepSpotlight) {
      let idx = program.steps.findIndex((s) => s.phaseId === prevPhase && s.k === prevK && s.tag === prevTag);
      if (idx < 0) idx = program.steps.findIndex((s) => s.tag === prevTag);
      if (idx < 0) idx = 0;
      appState.cursor = { stepIdx: idx, subU: 0.55 };
    } else {
      jumpToDefaultSpotlight();
    }
    syncUi();
  }

  function jumpToContact(tag) {
    const curStep = program.steps[appState.cursor.stepIdx];
    const isUnloadTag = UNLOAD_CONTACT_ORDER.includes(tag);
    const isRecTag = RECOVERY_CONTACT_ORDER.includes(tag);

    let targetIdx = -1;
    if (isRecTag) {
      targetIdx = program.steps.findIndex((s) => s.tag === tag);
    } else if (!isUnloadTag && curStep.phaseId === 'P1') {
      // Jump to that contact on the CURRENT card trip!
      const tr = program.trips[curStep.tripIdx];
      for (let i = tr.stepStart; i <= tr.stepEnd; i++) {
        if (program.steps[i].tag === tag) {
          targetIdx = i;
          break;
        }
      }
    } else if (isUnloadTag && curStep.phaseId === 'P3') {
      const tr = program.trips[curStep.tripIdx];
      for (let i = tr.stepStart; i <= tr.stepEnd; i++) {
        if (program.steps[i].tag === tag) {
          targetIdx = i;
          break;
        }
      }
    }
    if (targetIdx < 0) {
      targetIdx = program.steps.findIndex((s) => s.tag === tag);
    }
    if (targetIdx >= 0) {
      appState.level = 3;
      appState.playing = false;
      appState.cursor = { stepIdx: targetIdx, subU: 0.55 };
      syncUi();
    }
  }

  function stepAtLevel(dir, overrideLevel = null) {
    const lvl = overrideLevel || appState.level;
    const st = program.steps[appState.cursor.stepIdx];
    appState.playing = false;

    if (lvl === 1) {
      // Step Macro Phase (P0..P4)
      const pIdx = MACRO_PHASES.findIndex((p) => p.id === st.phaseId);
      const nextPIdx = clamp(pIdx + dir, 0, MACRO_PHASES.length - 1);
      const nextPhaseId = MACRO_PHASES[nextPIdx].id;
      const b = program.phaseBounds[nextPhaseId];
      appState.cursor = { stepIdx: b.stepStart, subU: 0.5 };
    } else if (lvl === 2) {
      // Step Card Trip (endpoint-to-endpoint!)
      const nextTripIdx = clamp(st.tripIdx + dir, 0, program.trips.length - 1);
      const tr = program.trips[nextTripIdx];
      appState.cursor = { stepIdx: tr.stepStart, subU: 0.08 };
    } else {
      // Step Single Surface / Surface-Pair Contact!
      const nextStepIdx = clamp(appState.cursor.stepIdx + dir, 0, program.steps.length - 1);
      appState.cursor = { stepIdx: nextStepIdx, subU: 0.55 };
    }
    syncUi();
  }

  function syncUi() {
    document.querySelectorAll('[data-deck-mat]').forEach((b) =>
      b.classList.toggle('active', b.dataset.deckMat === appState.deckMaterialId)
    );
    document.querySelectorAll('[data-deck-size]').forEach((b) =>
      b.classList.toggle('active', b.dataset.deckSize === appState.deckModeId)
    );
    document.querySelectorAll('[data-speed]').forEach((b) =>
      b.classList.toggle('active', b.dataset.speed === appState.speedModeId)
    );
    document.querySelectorAll('[data-view]').forEach((b) =>
      b.classList.toggle('active', b.dataset.view === appState.viewMode)
    );
    document.querySelectorAll('[data-tog]').forEach((b) =>
      b.classList.toggle('active', Boolean(appState.toggles[b.dataset.tog]))
    );
    document.querySelectorAll('[data-level]').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.level) === appState.level)
    );
    document.querySelectorAll('[data-rate]').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.rate) === appState.rate)
    );

    const fm = FAULT_MODES[appState.faultModeId];
    faultBtn.textContent = appState.faultModeId === 'NONE' ? 'Fault: Nominal' : fm.label;
    faultBtn.classList.toggle('fault-on', appState.faultModeId !== 'NONE');

    playBtn.innerHTML = appState.playing ? '&#10074;&#10074; Pause' : '&#9654; Play';
  }

  // Wire all DOM controls
  document.querySelectorAll('[data-deck-mat]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.deckMaterialId = b.dataset.deckMat;
      recompile(true);
    })
  );
  document.querySelectorAll('[data-deck-size]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.deckModeId = b.dataset.deckSize;
      recompile(false);
    })
  );
  document.querySelectorAll('[data-speed]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.speedModeId = b.dataset.speed;
      recompile(true);
    })
  );
  reseedBtn.addEventListener('click', () => {
    appState.seed = (Math.imul(appState.seed ^ 0x9e3779b9, 2654435761) + Date.now()) >>> 0;
    recompile(false);
  });
  faultBtn.addEventListener('click', () => {
    const nextIdx = (FAULT_CYCLE.indexOf(appState.faultModeId) + 1) % FAULT_CYCLE.length;
    appState.faultModeId = FAULT_CYCLE[nextIdx];
    recompile(false);
    // Jump directly to the injected fault moment so Derek sees it immediately!
    if (appState.faultModeId === 'FRR_BRAKE_ARREST') {
      const idx = program.steps.findIndex((s) => s.k === program.faultCardK && s.tag === 'C3');
      if (idx >= 0) appState.cursor = { stepIdx: idx, subU: 0.55 };
    } else if (appState.faultModeId === 'ULTRASONIC_RETRACT') {
      const idx = program.steps.findIndex((s) => s.k === program.faultCardK && s.tag === 'C6');
      if (idx >= 0) appState.cursor = { stepIdx: idx, subU: 0.55 };
    }
    syncUi();
  });

  document.querySelectorAll('[data-view]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.viewMode = b.dataset.view;
      syncUi();
    })
  );
  document.querySelectorAll('[data-tog]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = b.dataset.tog;
      appState.toggles[k] = !appState.toggles[k];
      syncUi();
    })
  );
  document.querySelectorAll('[data-level]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.level = Number(b.dataset.level);
      syncUi();
    })
  );
  document.querySelectorAll('[data-rate]').forEach((b) =>
    b.addEventListener('click', () => {
      appState.rate = Number(b.dataset.rate);
      syncUi();
    })
  );

  document.getElementById('btn-reset').addEventListener('click', () => {
    appState.playing = false;
    appState.cursor = { stepIdx: 0, subU: 0.0 };
    syncUi();
  });
  document.getElementById('btn-prev').addEventListener('click', () => stepAtLevel(-1));
  document.getElementById('btn-next').addEventListener('click', () => stepAtLevel(1));
  playBtn.addEventListener('click', () => {
    appState.playing = !appState.playing;
    if (appState.playing && appState.cursor.stepIdx === program.steps.length - 1 && appState.cursor.subU >= 0.99) {
      appState.cursor = { stepIdx: 0, subU: 0.0 };
    }
    syncUi();
  });

  // Level-scoped scrubber: Level 1 = whole program, Level 2 = current Card Trip, Level 3 = current Surface Contact!
  scrubber.addEventListener('input', (e) => {
    const frac = Number(e.target.value) / 1000;
    appState.playing = false;
    const st = program.steps[appState.cursor.stepIdx];
    if (appState.level === 1) {
      const loc = locateTimeInProgram(program, frac * program.totalDuration);
      appState.cursor = { stepIdx: loc.stepIdx, subU: loc.subU };
    } else if (appState.level === 2) {
      const tr = program.trips[st.tripIdx];
      const t = tr.t0 + frac * Math.max(0.001, tr.t1 - tr.t0);
      const loc = locateTimeInProgram(program, t);
      appState.cursor = { stepIdx: clamp(loc.stepIdx, tr.stepStart, tr.stepEnd), subU: loc.subU };
    } else {
      appState.cursor = { stepIdx: appState.cursor.stepIdx, subU: frac };
    }
    syncUi();
  });

  // Direct Canvas Hover & Click Interaction
  let latestState = evaluateTwinState(program, appState.cursor);
  canvasEl.addEventListener('pointermove', (e) => renderer.setPointer(e.clientX, e.clientY));
  canvasEl.addEventListener('pointerleave', () => renderer.setPointer(null, null));
  canvasEl.addEventListener('click', (e) => {
    const hit = renderer.hitTest(e.clientX, e.clientY, latestState);
    if (!hit) return;
    if (hit.type === 'contact') {
      jumpToContact(hit.tag);
    } else if (hit.type === 'slot' && hit.card) {
      const entry = program.cardTripMap.get(hit.card.id);
      if (entry) {
        const tr = program.trips[entry.loadTripIdx];
        appState.playing = false;
        appState.cursor = { stepIdx: tr.stepEnd, subU: 0.8 };
        syncUi();
      }
    }
  });

  // Zero-Collision Keyboard Shortcuts (Blueprint §4.3)
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      appState.level = Number(e.key);
      syncUi();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepAtLevel(1, e.shiftKey ? 2 : null);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepAtLevel(-1, e.shiftKey ? 2 : null);
    } else if (e.code === 'Space') {
      e.preventDefault();
      playBtn.click();
    } else if (e.key === '[' || e.key === ']') {
      const idx = clamp(RATES.indexOf(appState.rate) + (e.key === ']' ? 1 : -1), 0, RATES.length - 1);
      appState.rate = RATES[idx];
      syncUi();
    } else if (e.key === 'z' || e.key === 'Z') {
      appState.viewMode = VIEW_CYCLE[(VIEW_CYCLE.indexOf(appState.viewMode) + 1) % VIEW_CYCLE.length];
      syncUi();
    } else if (e.key === 'f' || e.key === 'F') {
      appState.toggles.vectors = !appState.toggles.vectors;
      syncUi();
    } else if (e.key === 'g' || e.key === 'G') {
      appState.toggles.grid = !appState.toggles.grid;
      syncUi();
    } else if (e.key === 'p' || e.key === 'P') {
      appState.toggles.pitches = !appState.toggles.pitches;
      syncUi();
    } else if (e.key === 'l' || e.key === 'L') {
      appState.toggles.labels = !appState.toggles.labels;
      syncUi();
    } else if (e.key === 'r' || e.key === 'R') {
      reseedBtn.click();
    } else if (e.key === 'd' || e.key === 'D') {
      faultBtn.click();
    }
  });

  window.addEventListener('resize', () => renderer.resize());

  // Apply URL deep-link query params for deterministic QA & sharing!
  const qs = new URLSearchParams(window.location.search);
  if (qs.has('deck')) appState.deckMaterialId = qs.get('deck');
  if (qs.has('size')) appState.deckModeId = qs.get('size');
  if (qs.has('speed')) appState.speedModeId = qs.get('speed');
  if (qs.has('fault')) appState.faultModeId = qs.get('fault');
  if (qs.has('view')) appState.viewMode = qs.get('view');
  if (qs.has('level')) appState.level = clamp(Number(qs.get('level')), 1, 3);
  if (qs.has('pitches')) appState.toggles.pitches = qs.get('pitches') === '1';
  if (qs.has('deck') || qs.has('size') || qs.has('speed') || qs.has('fault')) recompile(false);

  if (qs.has('contact')) {
    const tag = qs.get('contact');
    const cardK = qs.has('k') ? Number(qs.get('k')) : null;
    let idx = -1;
    if (cardK !== null) {
      idx = program.steps.findIndex((s) => (s.k === cardK || s.p === cardK) && s.tag === tag);
    }
    if (idx < 0) idx = program.steps.findIndex((s) => s.tag === tag);
    if (idx >= 0) appState.cursor = { stepIdx: idx, subU: qs.has('u') ? clamp(Number(qs.get('u')), 0, 1) : 0.55 };
  } else if (qs.has('phase')) {
    const ph = qs.get('phase');
    const b = program.phaseBounds[ph];
    if (b) appState.cursor = { stepIdx: b.stepEnd, subU: 0.95 };
  }
  syncUi();

  // Main Animation & Render Loop
  let prevMs = performance.now();
  function renderFrame(dt) {
    if (appState.playing) {
      const curSt = program.steps[appState.cursor.stepIdx];
      // At Level 3 (Surface Contact) slow playback gracefully so micro-contacts are readable!
      const levelScale = appState.level === 3 ? 0.35 : 1.0;
      const curT = curSt.t0 + appState.cursor.subU * curSt.dur + dt * appState.rate * levelScale;
      if (curT >= program.totalDuration) {
        appState.cursor = { stepIdx: program.steps.length - 1, subU: 1.0 };
        appState.playing = false;
        syncUi();
      } else {
        const loc = locateTimeInProgram(program, curT);
        appState.cursor = { stepIdx: loc.stepIdx, subU: loc.subU };
      }
    }

    latestState = evaluateTwinState(program, appState.cursor);
    renderer.render(latestState, program, appState.viewMode, appState.toggles, dt);
    inspector.update(program, latestState);

    // Update Stage HUD pills, Contact Rail active highlight & Level-Scoped Scrubber
    hudPhaseEl.textContent = latestState.phase.label.toUpperCase();
    hudTripEl.textContent = latestState.trip.title;

    railEl.querySelectorAll('.c-pill').forEach((p) =>
      p.classList.toggle('active', p.dataset.contactTag === latestState.step.tag)
    );

    const st = latestState.step;
    const tr = latestState.trip;
    if (appState.level === 1) {
      scrubScopeEl.textContent = `FULL CYCLE`;
      scrubber.value = String(Math.round((latestState.cursor.tSec / program.totalDuration) * 1000));
    } else if (appState.level === 2) {
      scrubScopeEl.textContent = `TRIP ${tr.tripIdx + 1}/${program.trips.length}`;
      const uTrip = (latestState.cursor.tSec - tr.t0) / Math.max(0.001, tr.t1 - tr.t0);
      scrubber.value = String(Math.round(clamp(uTrip, 0, 1) * 1000));
    } else {
      scrubScopeEl.textContent = `CONTACT ${st.tag}`;
      scrubber.value = String(Math.round(latestState.cursor.subU * 1000));
    }
    timeReadout.textContent = `${latestState.cursor.tSec.toFixed(2).padStart(5, '0')}s / ${program.totalDuration.toFixed(2)}s`;
  }

  function loop(nowMs) {
    requestAnimationFrame(loop);
    const dt = clamp((nowMs - prevMs) / 1000, 0.001, 0.05);
    prevMs = nowMs;
    renderFrame(dt);
  }
  renderFrame(0.016);
  requestAnimationFrame(loop);

  // Deterministic QA & Automation API
  window.__PHYSICS_TWIN__ = {
    setLevel(l) { appState.level = clamp(l, 1, 3); syncUi(); renderFrame(0.016); },
    setDeckMaterial(m) { appState.deckMaterialId = m; recompile(true); renderFrame(0.016); },
    setDeckMode(m) { appState.deckModeId = m; recompile(false); renderFrame(0.016); },
    setSpeedMode(s) { appState.speedModeId = s; recompile(true); renderFrame(0.016); },
    setFaultMode(f) { appState.faultModeId = f; recompile(false); renderFrame(0.016); },
    setViewMode(v) { appState.viewMode = v; syncUi(); renderFrame(0.016); },
    jumpToStep(i, u = 0.5) { appState.cursor = { stepIdx: clamp(i, 0, program.steps.length - 1), subU: u }; renderFrame(0.016); },
    jumpToContact(tag) { jumpToContact(tag); renderFrame(0.016); },
    getVerificationSummary() {
      const outIds = program.targetDeck.map((c) => c.id);
      const loadedSlots = new Set(program.loadPlan.map((lp) => lp.slot));
      return {
        seed: program.seedHex,
        N: program.N,
        uniqueSlots: loadedSlots.size,
        totalSteps: program.steps.length,
        totalTrips: program.trips.length,
        totalDurationSec: Number(program.totalDuration.toFixed(2)),
        topDealFirst: outIds[outIds.length - 1],
        activeTag: latestState.step.tag,
        activeStatus: latestState.activeContact.status,
      };
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPhysicsTwin);
} else {
  initPhysicsTwin();
}
