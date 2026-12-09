import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SPEC, engToThree, cubicInOut } from './spec.js';
import { buildProceduralTextures } from './textures.js';
import { buildMaterials } from './materials.js';
import { buildSceneGeometry } from './geometry.js';
import { ANIM_MODES, evaluateAnimation } from './animations.js';
import { createCalloutOverlay } from './callouts.js';

function initStudio() {
  const stageEl = document.getElementById('stage');
  const overlayEl = document.getElementById('callout-layer');

  // --- Renderer (ACES Filmic + PCF Soft Shadows + Crisp High-DPI) ---
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d1916');

  // --- Procedural PBR Textures + Custom Studio PMREM Dome ---
  const textures = buildProceduralTextures(renderer);
  scene.environment = textures.envMap;
  const mats = buildMaterials(textures);
  const geo = buildSceneGeometry(scene, mats);

  // --- 4-Point Architectural + Horological Lighting Rig (in Three.js Y-up meters) ---
  const hemi = new THREE.HemisphereLight('#f5ede2', '#3d332c', 0.62);
  scene.add(hemi);

  // 1. Overhead Warm Dining Chandelier Key (SpotLight @ (0, 0, 2120 mm))
  const keySpot = new THREE.SpotLight('#ffe4c4', 4.6, 8.5, Math.PI * 0.38, 0.72, 1.35);
  keySpot.position.set(...engToThree(0, 0, 2150));
  keySpot.target.position.set(...engToThree(0, 0, 720));
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(2048, 2048);
  keySpot.shadow.bias = -0.00025;
  keySpot.shadow.normalBias = 0.015;
  keySpot.shadow.camera.near = 0.6;
  keySpot.shadow.camera.far = 5.0;
  scene.add(keySpot, keySpot.target);

  // 2. North Patio Cool Daylight Fill (-450, +2400, 1750)
  const northFill = new THREE.DirectionalLight('#dde9f7', 1.35);
  northFill.position.set(...engToThree(-450, 2400, 1750));
  northFill.target.position.set(...engToThree(0, 0, 480));
  scene.add(northFill, northFill.target);

  // 3. SE Warm Architectural Rim Kick (+2100, -1950, 1300)
  const seRim = new THREE.DirectionalLight('#ffdcb3', 1.25);
  seRim.position.set(...engToThree(2100, -1950, 1300));
  seRim.target.position.set(...engToThree(0, 0, 560));
  scene.add(seRim, seRim.target);

  // 4. Vault Inspection Micro-Light (fades up automatically when pedestal cutaway/open!)
  const vaultLight = new THREE.PointLight('#fff4e3', 0.0, 2.2, 1.4);
  vaultLight.position.set(...engToThree(240, -340, 455));
  scene.add(vaultLight);

  // Secondary subtle low West kick so dark undersides & exploded layers always stay readable
  const westKick = new THREE.DirectionalLight('#cfd9e6', 0.55);
  westKick.position.set(...engToThree(-1900, -1100, 820));
  scene.add(westKick);

  // --- Camera & Smooth-Damped OrbitControls ---
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.05, 35);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.495; // never clip beneath LVP floor Z=0!
  controls.minDistance = 0.30;
  controls.maxDistance = 6.2;
  controls.enablePan = true;

  // --- State ---
  const cameras = SPEC.studio_3d.cameras_eng_mm;
  const state = {
    camId: 1,
    slabOpacity: 1.0,
    cladding: 'closed',
    explode: 0.0,
    explodeCurrent: 0.0,
    roomVisible: true,
    calloutsVisible: false,
    modeId: 'dining_closed',
    playing: true,
    u: 0.0,
    speed: 1.0,
    hudHidden: false,
    tweening: false,
    camGoalPos: new THREE.Vector3(),
    camGoalTgt: new THREE.Vector3(),
    camGoalFov: 36,
  };

  // Manual mouse/wheel/touch drag cancels active camera tween cleanly
  controls.addEventListener('start', () => {
    state.tweening = false;
  });

  const callouts = createCalloutOverlay(overlayEl);

  // --- HUD DOM Wiring ---
  const camButtons = {};
  const camListEl = document.getElementById('cam-list');
  for (const c of cameras) {
    const btn = document.createElement('button');
    btn.className = 'cam-btn';
    btn.dataset.id = c.id;
    btn.innerHTML = `<span class="kbd">${c.id}</span><span>${c.name}</span>`;
    btn.addEventListener('click', () => applyCameraPreset(c.id, false));
    camListEl.appendChild(btn);
    camButtons[c.id] = btn;
  }

  const modeButtons = {};
  const modeTabsEl = document.getElementById('mode-tabs');
  for (const m of ANIM_MODES) {
    const btn = document.createElement('button');
    btn.className = 'mode-btn';
    btn.dataset.id = m.id;
    btn.textContent = m.label;
    btn.addEventListener('click', () => selectAnimMode(m.id, false));
    modeTabsEl.appendChild(btn);
    modeButtons[m.id] = btn;
  }

  const slabSlider = document.getElementById('slab-slider');
  const slabValEl = document.getElementById('slab-val');
  const slabSegs = document.querySelectorAll('[data-slab-preset]');
  const cladSegs = document.querySelectorAll('[data-clad]');
  const explodeSlider = document.getElementById('explode-slider');
  const explodeValEl = document.getElementById('explode-val');
  const roomToggle = document.getElementById('toggle-room');
  const dimsToggle = document.getElementById('toggle-dims');
  const playBtn = document.getElementById('play-btn');
  const scrubber = document.getElementById('scrubber');
  const tickLayer = document.getElementById('scrubber-ticks');
  const timeReadout = document.getElementById('time-readout');
  const speedBtns = document.querySelectorAll('[data-speed]');
  const narrText = document.getElementById('narr-text');
  const narrDot = document.getElementById('narr-dot');
  const hudToggleBtn = document.getElementById('hud-toggle');
  const hudRoot = document.getElementById('hud');

  function syncHud() {
    for (const c of cameras) {
      camButtons[c.id].classList.toggle('active', state.camId === c.id);
    }
    for (const m of ANIM_MODES) {
      modeButtons[m.id].classList.toggle('active', state.modeId === m.id);
    }
    const pct = Math.round(state.slabOpacity * 100);
    slabSlider.value = String(pct);
    slabValEl.textContent = `${pct}%`;
    slabSegs.forEach((b) => {
      const p = Number(b.dataset.slabPreset);
      b.classList.toggle('active', Math.abs(pct - p) <= 4);
    });
    cladSegs.forEach((b) => {
      const m = b.dataset.clad;
      b.classList.toggle('active', state.cladding === m || (state.cladding === 'open' && m === 'cutaway'));
    });
    const expPct = Math.round(state.explode * 100);
    explodeSlider.value = String(expPct);
    explodeValEl.textContent = `${expPct}%`;
    roomToggle.classList.toggle('active', state.roomVisible);
    dimsToggle.classList.toggle('active', state.calloutsVisible);
    playBtn.innerHTML = state.playing ? '&#10074;&#10074;' : '&#9654;';
    speedBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === state.speed));
    hudRoot.classList.toggle('hidden-hud', state.hudHidden);
  }

  function renderTicks() {
    const mode = ANIM_MODES.find((m) => m.id === state.modeId);
    tickLayer.innerHTML = '';
    if (!mode) return;
    for (const tk of mode.ticks) {
      const el = document.createElement('span');
      el.className = 'scrubber-tick';
      el.style.left = `${(tk * 100).toFixed(1)}%`;
      tickLayer.appendChild(el);
    }
  }

  function setSlab(op) {
    state.slabOpacity = Math.max(0, Math.min(1, op));
    geo.setSlabOpacity(state.slabOpacity);
    syncHud();
  }

  function setCladding(mode) {
    state.cladding = mode;
    geo.setCladdingMode(mode);
    syncHud();
  }

  function setExplodeTarget(val, immediate = false) {
    state.explode = Math.max(0, Math.min(1, val));
    if (immediate) {
      state.explodeCurrent = state.explode;
      geo.setExplode(cubicInOut(state.explodeCurrent));
    }
    syncHud();
  }

  function setRoom(vis) {
    state.roomVisible = vis;
    geo.roomGroup.visible = vis;
    scene.background.set(vis ? '#241f1c' : '#161412');
    syncHud();
  }

  function setCallouts(vis) {
    state.calloutsVisible = vis;
    callouts.setEnabled(vis);
    syncHud();
  }

  function applyCameraPreset(id, immediate = false) {
    const preset = cameras.find((c) => c.id === id);
    if (!preset) return;
    state.camId = id;
    const pos = engToThree(...preset.pos);
    const tgt = engToThree(...preset.target);

    if (immediate) {
      camera.position.set(...pos);
      controls.target.set(...tgt);
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
      controls.update();
      state.tweening = false;
    } else {
      state.camGoalPos.set(...pos);
      state.camGoalTgt.set(...tgt);
      state.camGoalFov = preset.fov;
      state.tweening = true;
    }

    setSlab(preset.slab_opacity);
    setCladding(preset.cladding);
    setExplodeTarget(preset.explode, immediate);
    setRoom(preset.room);
    callouts.rebuild(id);
    if (id === 5) setCallouts(true);
    syncHud();
  }

  function selectAnimMode(modeId, keepCamera = false) {
    state.modeId = modeId;
    state.u = 0.0;
    state.playing = true;
    renderTicks();

    if (!keepCamera) {
      if (modeId === 'dining_closed') {
        if (state.camId !== 1 && state.camId !== 2) applyCameraPreset(1, false);
      } else if (modeId === 'pitch_2deck_swap' || modeId === 'nerts_4deck_queue') {
        if (state.slabOpacity > 0.7) setSlab(0.24);
        if (state.cladding === 'closed') setCladding('cutaway');
        if (state.explode > 0.05) setExplodeTarget(0.0);
        if (state.camId === 4 || state.camId === 6) applyCameraPreset(3, false);
      } else if (modeId === 'deep_54slot_shuffle') {
        applyCameraPreset(4, false);
      } else if (modeId === 'service_pull_5sec') {
        // Pull camera slightly wider South-Southeast so full +375 mm slide extraction & 54-slot drum stay 100% framed!
        state.camId = 4;
        state.camGoalPos.set(...engToThree(740, -1260, 560));
        state.camGoalTgt.set(...engToThree(215, 0, 440));
        state.camGoalFov = 36;
        state.tweening = true;
        setSlab(0.45);
        setCladding('open');
        setExplodeTarget(0.0);
        setRoom(true);
        callouts.rebuild(4);
      }
    }
    syncHud();
  }

  // Wire HUD listeners
  slabSlider.addEventListener('input', (e) => setSlab(Number(e.target.value) / 100));
  slabSegs.forEach((b) => b.addEventListener('click', () => setSlab(Number(b.dataset.slabPreset) / 100)));
  cladSegs.forEach((b) => b.addEventListener('click', () => setCladding(b.dataset.clad)));
  explodeSlider.addEventListener('input', (e) => setExplodeTarget(Number(e.target.value) / 100));
  roomToggle.addEventListener('click', () => setRoom(!state.roomVisible));
  dimsToggle.addEventListener('click', () => setCallouts(!state.calloutsVisible));
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    syncHud();
  });
  scrubber.addEventListener('input', (e) => {
    state.u = Number(e.target.value) / 1000;
    state.playing = false;
    syncHud();
  });
  speedBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.speed = Number(b.dataset.speed);
      syncHud();
    })
  );
  hudToggleBtn.addEventListener('click', () => {
    state.hudHidden = !state.hudHidden;
    syncHud();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key >= '1' && e.key <= '6') applyCameraPreset(Number(e.key), false);
    else if (e.code === 'Space') {
      e.preventDefault();
      state.playing = !state.playing;
      syncHud();
    } else if (e.key === 'x' || e.key === 'X') {
      setSlab(state.slabOpacity > 0.5 ? 0.22 : 1.0);
    } else if (e.key === 'e' || e.key === 'E') {
      setExplodeTarget(state.explode > 0.5 ? 0.0 : 1.0);
    } else if (e.key === 'r' || e.key === 'R') {
      setRoom(!state.roomVisible);
    } else if (e.key === 'd' || e.key === 'D') {
      setCallouts(!state.calloutsVisible);
    } else if (e.key === 'h' || e.key === 'H') {
      state.hudHidden = !state.hudHidden;
      syncHud();
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Initial state: Camera 1 Hero Dining (with optional URL deep-link params!)
  applyCameraPreset(1, true);
  renderTicks();

  const qs = new URLSearchParams(window.location.search);
  if (qs.has('cam')) applyCameraPreset(Number(qs.get('cam')), true);
  if (qs.has('mode')) {
    const m = qs.get('mode');
    state.modeId = m;
    renderTicks();
  }
  if (qs.has('u')) state.u = Math.max(0, Math.min(1, Number(qs.get('u'))));
  if (qs.has('play')) state.playing = qs.get('play') !== '0';
  if (qs.has('slab')) setSlab(Number(qs.get('slab')));
  if (qs.has('clad')) setCladding(qs.get('clad'));
  if (qs.has('explode')) setExplodeTarget(Number(qs.get('explode')), true);
  if (qs.has('room')) setRoom(qs.get('room') !== '0');
  if (qs.has('dims')) setCallouts(qs.get('dims') === '1');
  if (qs.has('hud')) state.hudHidden = qs.get('hud') === '0';
  if (qs.has('customCam')) {
    const parts = qs.get('customCam').split(',').map(Number);
    if (parts.length >= 6) {
      camera.position.set(...engToThree(parts[0], parts[1], parts[2]));
      controls.target.set(...engToThree(parts[3], parts[4], parts[5]));
      camera.fov = parts[6] || 36;
      camera.updateProjectionMatrix();
      controls.update();
    }
  }
  syncHud();

  // --- Deterministic Frame Render Function ---
  let lastNarr = '';
  function stepFrame(dt) {
    // 1. Camera smooth damping tween
    if (state.tweening) {
      const k = 1 - Math.exp(-6.8 * dt);
      camera.position.lerp(state.camGoalPos, k);
      controls.target.lerp(state.camGoalTgt, k);
      camera.fov += (state.camGoalFov - camera.fov) * k;
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(state.camGoalPos) < 0.002 && controls.target.distanceTo(state.camGoalTgt) < 0.002) {
        camera.position.copy(state.camGoalPos);
        controls.target.copy(state.camGoalTgt);
        camera.fov = state.camGoalFov;
        camera.updateProjectionMatrix();
        state.tweening = false;
      }
    }
    controls.update();

    // 2. Smooth Explode easing
    if (Math.abs(state.explodeCurrent - state.explode) > 0.0005) {
      const k = 1 - Math.exp(-8.0 * dt);
      state.explodeCurrent += (state.explode - state.explodeCurrent) * k;
      geo.setExplode(cubicInOut(state.explodeCurrent));
    }

    // 3. Advance Animation Clock
    const modeSpec = ANIM_MODES.find((m) => m.id === state.modeId) || ANIM_MODES[0];
    if (state.playing) {
      state.u = (state.u + (dt * state.speed) / modeSpec.duration) % 1.0;
    }

    const res = evaluateAnimation(geo, state.modeId, state.u, {
      cornerRitualPreview: state.camId === 2,
      forceEastChairPull: state.camId === 4 || state.cladding === 'open',
    });

    // 4. Auto-illuminate Vault Micro-Light when pedestal cutaway/open or exploded
    const targetVaultLight = state.cladding !== 'closed' || state.explodeCurrent > 0.15 ? 2.4 : 0.0;
    vaultLight.intensity += (targetVaultLight - vaultLight.intensity) * (1 - Math.exp(-8 * dt));

    // 5. Auto-hide dining chandelier when camera elevation > 28° or X-Ray/Explode
    const camElev = Math.atan2(
      camera.position.y - controls.target.y,
      Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
    );
    geo.chandelierGroup.visible = state.roomVisible && camElev < 0.48 && state.slabOpacity > 0.7 && state.explodeCurrent < 0.1;

    // 6. Update HUD scrubber, readout & phase narration
    scrubber.value = String(Math.round(state.u * 1000));
    const curS = (state.u * modeSpec.duration).toFixed(1).padStart(4, '0');
    const totS = modeSpec.duration.toFixed(1).padStart(4, '0');
    timeReadout.textContent = `${curS}s / ${totS}s`;
    if (res.narration !== lastNarr) {
      lastNarr = res.narration;
      narrText.textContent = res.narration;
    }
    narrDot.classList.toggle('lit', res.activeDot);

    // 7. Render WebGL + update 3D-projected Callouts
    renderer.render(scene, camera);
    callouts.update(camera, window.innerWidth, window.innerHeight, cubicInOut(state.explodeCurrent));
  }

  let prevMs = performance.now();
  function animate(nowMs) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
    prevMs = nowMs;
    stepFrame(dt);
  }
  requestAnimationFrame(animate);

  // Clean deterministic automation API for visual QA screenshot verification
  window.__STUDIO_API__ = {
    setCamera(id) {
      applyCameraPreset(id, true);
      stepFrame(0.016);
    },
    setCustomCamera(posEng, tgtEng, fov = 36) {
      camera.position.set(...engToThree(...posEng));
      controls.target.set(...engToThree(...tgtEng));
      camera.fov = fov;
      camera.updateProjectionMatrix();
      controls.update();
      state.tweening = false;
      stepFrame(0.016);
    },
    setMode(modeId, u = 0, playing = false) {
      state.modeId = modeId;
      state.u = u;
      state.playing = playing;
      renderTicks();
      syncHud();
      stepFrame(0.016);
    },
    setLayers({ slab, cladding, explode, room, callouts: showDims, hudHidden } = {}) {
      if (slab !== undefined) setSlab(slab);
      if (cladding !== undefined) setCladding(cladding);
      if (explode !== undefined) setExplodeTarget(explode, true);
      if (room !== undefined) setRoom(room);
      if (showDims !== undefined) setCallouts(showDims);
      if (hudHidden !== undefined) {
        state.hudHidden = hudHidden;
        syncHud();
      }
      stepFrame(0.016);
    },
    renderNow() {
      stepFrame(0.016);
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudio);
} else {
  initStudio();
}
