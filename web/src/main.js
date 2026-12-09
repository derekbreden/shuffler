import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CORNERS, DECK_META, engToThree, cubicInOut, clamp } from './spec.js';
import { buildProceduralTextures } from './textures.js';
import { buildMaterials } from './materials.js';
import { buildSceneGeometry } from './geometry.js';
import { SubwayMachine } from './machine.js';
import { ANIM_MODES, evaluateShowcaseDemo } from './animations.js';
import { CAMERA_PRESETS, findCameraPreset, stepSeatCamera, createChairGhostController, presetToThree } from './cameras.js';
import { createInteractionController } from './interaction.js';
import { createCalloutOverlay } from './callouts.js';

const LIVE_SPEED_KEYS = ['GAME_0_5X', 'GAME_1X', 'GAME_2X', 'GAME_4X'];

function initStudio() {
  const stageEl = document.getElementById('stage');
  const overlayEl = document.getElementById('callout-layer');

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
  scene.background = new THREE.Color('#241f1c');

  const textures = buildProceduralTextures(renderer);
  scene.environment = textures.envMap;
  const mats = buildMaterials(textures);
  const geo = buildSceneGeometry(scene, mats);

  // --- 4-Point Architectural + Horological Lighting Rig ---
  const hemi = new THREE.HemisphereLight('#f5ede2', '#3d332c', 0.74);
  scene.add(hemi);

  const keySpot = new THREE.SpotLight('#ffe4c4', 3.4, 8.5, Math.PI * 0.42, 0.88, 1.35);
  keySpot.position.set(...engToThree(0, 0, 2150));
  keySpot.target.position.set(...engToThree(0, 0, 720));
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(2048, 2048);
  keySpot.shadow.bias = -0.00025;
  keySpot.shadow.normalBias = 0.015;
  keySpot.shadow.camera.near = 0.6;
  keySpot.shadow.camera.far = 5.0;
  scene.add(keySpot, keySpot.target);

  const northFill = new THREE.DirectionalLight('#dde9f7', 1.35);
  northFill.position.set(...engToThree(-450, 2400, 1750));
  northFill.target.position.set(...engToThree(0, 0, 480));
  scene.add(northFill, northFill.target);

  const seRim = new THREE.DirectionalLight('#ffdcb3', 1.25);
  seRim.position.set(...engToThree(2100, -1950, 1300));
  seRim.target.position.set(...engToThree(0, 0, 560));
  scene.add(seRim, seRim.target);

  const vaultLight = new THREE.PointLight('#fff4e3', 0.0, 2.2, 1.4);
  vaultLight.position.set(...engToThree(240, -340, 455));
  scene.add(vaultLight);

  const westKick = new THREE.DirectionalLight('#cfd9e6', 0.55);
  westKick.position.set(...engToThree(-1900, -1100, 820));
  scene.add(westKick);

  // --- Camera & Smooth-Damped OrbitControls ---
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.05, 35);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.068;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 0.22; // 220 mm macro zoom straight into 188.4 mm drum fins or corner bronze valley!
  controls.maxDistance = 5.8;
  controls.enablePan = true;

  // --- Real-Time SubwayMachine Digital Twin (500/500 fuzz-verified!) ---
  const machine = new SubwayMachine(20261209);
  machine.loadScenario('pitch', { deliveryPolicy: 'MANUAL_RECEIVE', speedProfile: 'GAME_1X' });

  const state = {
    studioMode: 'live', // 'live' (default!) | 'showcase'
    scenario: 'pitch',
    livePlaying: true,
    liveSpeedKey: 'GAME_1X',

    demoId: 'pitch_2deck_swap',
    demoPlaying: true,
    demoU: 0.0,
    demoSpeed: 1.0,
    cornerRitualFrac: 0.0,

    camId: 'south',
    slabTarget: 1.0,
    slabCurrent: 1.0,
    cladding: 'closed',
    preXrayCladding: 'closed',
    explodeTarget: 0.0,
    explodeCurrent: 0.0,
    roomVisible: true,
    calloutsVisible: false,
    hudHidden: false,

    tweening: false,
    camGoalPos: new THREE.Vector3(),
    camGoalTgt: new THREE.Vector3(),
    camGoalFov: 48,
  };

  controls.addEventListener('start', () => {
    state.tweening = false;
  });

  const callouts = createCalloutOverlay(overlayEl);
  const updateChairGhosting = createChairGhostController();
  const interaction = createInteractionController({
    stageEl,
    camera,
    geo,
    getContext: () => ({
      studioMode: state.studioMode,
      explodeCurrent: state.explodeCurrent,
      machine,
      hudHidden: state.hudHidden,
    }),
  });

  // --- HUD DOM Wiring ---
  const seatCompassEl = document.getElementById('seat-compass');
  const studioCamListEl = document.getElementById('studio-cam-list');
  const camBtns = {};
  for (const preset of CAMERA_PRESETS) {
    const btn = document.createElement('button');
    if (preset.group === 'seat') {
      btn.className = 'seat-btn';
      btn.textContent = preset.short;
      btn.title = `${preset.name} [${preset.key}]`;
      seatCompassEl.appendChild(btn);
    } else {
      btn.className = 'cam-btn';
      btn.innerHTML = `<span class="kbd">${preset.key}</span><span>${preset.name}</span>`;
      studioCamListEl.appendChild(btn);
    }
    btn.addEventListener('click', () => applyCameraPreset(preset.id, false));
    camBtns[preset.id] = btn;
  }

  // Telemetry corner pips (hover/click pulses 3D bronze beacon so Derek can cross-check orientation!)
  const telCornersEl = document.getElementById('tel-corners');
  const cornerPipEls = {};
  for (const cid of CORNERS) {
    const btn = document.createElement('button');
    btn.className = 'c-pip';
    btn.title = `Locate ${cid} corner`;
    btn.innerHTML = `<span class="pip-dot"></span><span>${cid}</span>`;
    btn.addEventListener('click', () => interaction.pulseCornerBeacon(cid));
    telCornersEl.appendChild(btn);
    cornerPipEls[cid] = btn.querySelector('.pip-dot');
  }

  const modeTabsEl = document.getElementById('mode-tabs');
  const demoBtns = {};
  for (const m of ANIM_MODES) {
    const btn = document.createElement('button');
    btn.className = 'mode-btn';
    btn.textContent = m.label;
    btn.addEventListener('click', () => selectDemo(m.id, false));
    modeTabsEl.appendChild(btn);
    demoBtns[m.id] = btn;
  }

  const telemetryBar = document.getElementById('telemetry-bar');
  const narrationEl = document.getElementById('narration');
  const narrDot = document.getElementById('narr-dot');
  const narrText = document.getElementById('narr-text');
  const telDrumEl = document.getElementById('tel-drum');
  const drumBarEl = document.getElementById('drum-bar');
  const telOutEl = document.getElementById('tel-out');
  const telParkEl = document.getElementById('tel-park');
  const telQueueEl = document.getElementById('tel-queue');

  const studioModeBtns = document.querySelectorAll('[data-studio-mode]');
  const liveControlsEl = document.getElementById('live-controls');
  const showcaseControlsEl = document.getElementById('showcase-controls');
  const dockMetaEl = document.getElementById('dock-meta');
  const scenBtns = document.querySelectorAll('[data-scenario]');
  const resetLiveBtn = document.getElementById('btn-reset-live');
  const livePlayBtn = document.getElementById('live-play-btn');
  const liveSpeedBtns = document.querySelectorAll('[data-live-speed]');
  const demoPlayBtn = document.getElementById('demo-play-btn');
  const scrubber = document.getElementById('scrubber');
  const tickLayer = document.getElementById('scrubber-ticks');
  const demoSpeedBtns = document.querySelectorAll('[data-demo-speed]');

  const slabSlider = document.getElementById('slab-slider');
  const slabValEl = document.getElementById('slab-val');
  const slabSegs = document.querySelectorAll('[data-slab-preset]');
  const cladSegs = document.querySelectorAll('[data-clad]');
  const explodeSlider = document.getElementById('explode-slider');
  const explodeValEl = document.getElementById('explode-val');
  const roomToggle = document.getElementById('toggle-room');
  const dimsToggle = document.getElementById('toggle-dims');
  const hudToggleBtn = document.getElementById('hud-toggle');
  const hudRoot = document.getElementById('hud');

  function syncHud() {
    for (const p of CAMERA_PRESETS) {
      camBtns[p.id].classList.toggle('active', state.camId === p.id);
    }
    const isLive = state.studioMode === 'live';
    studioModeBtns.forEach((b) => b.classList.toggle('active', b.dataset.studioMode === state.studioMode));
    liveControlsEl.style.display = isLive ? 'flex' : 'none';
    showcaseControlsEl.style.display = isLive ? 'none' : 'flex';
    telemetryBar.style.display = isLive ? 'flex' : 'none';
    narrationEl.style.display = isLive ? 'none' : 'flex';

    scenBtns.forEach((b) => b.classList.toggle('active', b.dataset.scenario === state.scenario));
    livePlayBtn.innerHTML = state.livePlaying ? '&#10074;&#10074;' : '&#9654;';
    liveSpeedBtns.forEach((b) => b.classList.toggle('active', b.dataset.liveSpeed === state.liveSpeedKey));

    for (const m of ANIM_MODES) demoBtns[m.id].classList.toggle('active', state.demoId === m.id);
    demoPlayBtn.innerHTML = state.demoPlaying ? '&#10074;&#10074;' : '&#9654;';
    demoSpeedBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.demoSpeed) === state.demoSpeed));

    const pct = Math.round(state.slabTarget * 100);
    slabSlider.value = String(pct);
    slabValEl.textContent = `${pct}%`;
    slabSegs.forEach((b) => b.classList.toggle('active', Math.abs(pct - Number(b.dataset.slabPreset)) <= 4));
    cladSegs.forEach((b) => b.classList.toggle('active', state.cladding === b.dataset.clad));

    const expPct = Math.round(state.explodeTarget * 100);
    explodeSlider.value = String(expPct);
    explodeValEl.textContent = `${expPct}%`;
    roomToggle.classList.toggle('active', state.roomVisible);
    dimsToggle.classList.toggle('active', state.calloutsVisible);
    hudRoot.classList.toggle('hidden-hud', state.hudHidden);
  }

  function renderTicks() {
    const mode = ANIM_MODES.find((m) => m.id === state.demoId);
    tickLayer.innerHTML = '';
    if (!mode) return;
    for (const tk of mode.ticks) {
      const el = document.createElement('span');
      el.className = 'scrubber-tick';
      el.style.left = `${(tk * 100).toFixed(1)}%`;
      tickLayer.appendChild(el);
    }
  }

  function setSlab(op, immediate = false) {
    state.slabTarget = clamp(op, 0, 1);
    if (immediate) {
      state.slabCurrent = state.slabTarget;
      geo.setSlabOpacity(state.slabCurrent);
    }
    syncHud();
  }

  function setCladding(mode) {
    state.cladding = mode;
    geo.setCladdingMode(mode);
    syncHud();
  }

  function setExplode(val, immediate = false) {
    state.explodeTarget = clamp(val, 0, 1);
    if (immediate) {
      state.explodeCurrent = state.explodeTarget;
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

  function toggleSmartXRay() {
    if (state.slabTarget > 0.50) {
      state.preXrayCladding = state.cladding;
      setSlab(0.22);
      if (state.cladding === 'closed') setCladding('cutaway');
    } else {
      setSlab(1.0);
      setCladding(state.preXrayCladding || 'closed');
    }
  }

  function cycleVaultCutaway() {
    const order = ['closed', 'cutaway', 'open'];
    const next = order[(order.indexOf(state.cladding) + 1) % order.length];
    setCladding(next);
  }

  // Zero-Interruption Camera Switching: NEVER pauses or resets SubwayMachine!
  function applyCameraPreset(idOrNum, immediate = false) {
    const preset = findCameraPreset(idOrNum);
    state.camId = preset.id;
    const t = presetToThree(preset);

    if (immediate) {
      camera.position.set(...t.pos);
      controls.target.set(...t.target);
      camera.fov = t.fov;
      camera.updateProjectionMatrix();
      controls.update();
      state.tweening = false;
    } else {
      state.camGoalPos.set(...t.pos);
      state.camGoalTgt.set(...t.target);
      state.camGoalFov = t.fov;
      state.tweening = true;
    }

    if (preset.preserveLayers) {
      if (state.explodeTarget > 0.05) setExplode(0.0, immediate);
      if (preset.defaultRoom && !state.roomVisible) setRoom(true);
    } else {
      if (preset.slab !== undefined) setSlab(preset.slab, immediate);
      if (preset.cladding !== undefined) setCladding(preset.cladding);
      if (preset.explode !== undefined) setExplode(preset.explode, immediate);
      if (preset.room !== undefined) setRoom(preset.room);
    }
    callouts.rebuild(preset.id);
    syncHud();
  }

  function setStudioMode(mode) {
    state.studioMode = mode === 'showcase' ? 'showcase' : 'live';
    if (state.studioMode === 'live') {
      geo.setCoreExtraction(0, 0, true);
      geo.setEastDoorPose(0, 0, 0, false);
      geo.setCladdingMode(state.cladding);
    } else {
      renderTicks();
    }
    syncHud();
  }

  function loadLiveScenario(scen) {
    state.scenario = scen;
    machine.loadScenario(scen, { deliveryPolicy: 'MANUAL_RECEIVE', speedProfile: state.liveSpeedKey });
    state.livePlaying = true;
    syncHud();
  }

  function selectDemo(demoId, keepCamera = false) {
    state.studioMode = 'showcase';
    state.demoId = demoId;
    state.demoU = 0.0;
    state.demoPlaying = true;
    renderTicks();

    if (!keepCamera) {
      if (demoId === 'dining_closed') {
        applyCameraPreset('hero', false);
        setSlab(1.0);
        setCladding('closed');
      } else if (demoId === 'pitch_2deck_swap' || demoId === 'nerts_4deck_queue') {
        applyCameraPreset('xray', false);
      } else if (demoId === 'deep_54slot_shuffle') {
        applyCameraPreset('vault', false);
      } else if (demoId === 'service_pull_5sec') {
        state.camId = 'vault';
        state.camGoalPos.set(...engToThree(820, -1380, 560));
        state.camGoalTgt.set(...engToThree(235, 35, 435));
        state.camGoalFov = 36;
        state.tweening = true;
        setSlab(0.40);
        setCladding('open');
        setExplode(0.0);
        setRoom(false);
        callouts.rebuild('vault');
      }
    }
    syncHud();
  }

  // Wire HUD listeners
  studioModeBtns.forEach((b) => b.addEventListener('click', () => setStudioMode(b.dataset.studioMode)));
  scenBtns.forEach((b) => b.addEventListener('click', () => loadLiveScenario(b.dataset.scenario)));
  resetLiveBtn.addEventListener('click', () => loadLiveScenario(state.scenario));
  livePlayBtn.addEventListener('click', () => {
    state.livePlaying = !state.livePlaying;
    syncHud();
  });
  liveSpeedBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.liveSpeedKey = b.dataset.liveSpeed;
      machine.setSpeedProfile(state.liveSpeedKey);
      syncHud();
    })
  );
  demoPlayBtn.addEventListener('click', () => {
    state.demoPlaying = !state.demoPlaying;
    syncHud();
  });
  scrubber.addEventListener('input', (e) => {
    state.demoU = Number(e.target.value) / 1000;
    state.demoPlaying = false;
    syncHud();
  });
  demoSpeedBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.demoSpeed = Number(b.dataset.demoSpeed);
      syncHud();
    })
  );

  slabSlider.addEventListener('input', (e) => setSlab(Number(e.target.value) / 100));
  slabSegs.forEach((b) => b.addEventListener('click', () => setSlab(Number(b.dataset.slabPreset) / 100)));
  cladSegs.forEach((b) => b.addEventListener('click', () => setCladding(b.dataset.clad)));
  explodeSlider.addEventListener('input', (e) => setExplode(Number(e.target.value) / 100));
  roomToggle.addEventListener('click', () => setRoom(!state.roomVisible));
  dimsToggle.addEventListener('click', () => setCallouts(!state.calloutsVisible));
  hudToggleBtn.addEventListener('click', () => {
    state.hudHidden = !state.hudHidden;
    syncHud();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key >= '1' && e.key <= '9') {
      applyCameraPreset(Number(e.key), false);
    } else if (e.key === '[') {
      applyCameraPreset(stepSeatCamera(state.camId, -1), false);
    } else if (e.key === ']') {
      applyCameraPreset(stepSeatCamera(state.camId, 1), false);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (state.studioMode === 'live') state.livePlaying = !state.livePlaying;
      else state.demoPlaying = !state.demoPlaying;
      syncHud();
    } else if (e.key === 'x' || e.key === 'X') {
      if (e.shiftKey) setSlab(state.slabTarget > 0.1 ? 0.0 : 1.0);
      else toggleSmartXRay();
    } else if (e.key === 'v' || e.key === 'V') {
      cycleVaultCutaway();
    } else if (e.key === 'e' || e.key === 'E') {
      setExplode(state.explodeTarget > 0.5 ? 0.0 : 1.0);
    } else if (e.key === 'r' || e.key === 'R') {
      setRoom(!state.roomVisible);
    } else if (e.key === 'd' || e.key === 'D') {
      setCallouts(!state.calloutsVisible);
    } else if (e.key === 'h' || e.key === 'H') {
      state.hudHidden = !state.hudHidden;
      syncHud();
    } else if (e.key === 'm' || e.key === 'M') {
      setStudioMode(state.studioMode === 'live' ? 'showcase' : 'live');
    } else if (e.key === '-' || e.key === '=') {
      const dir = e.key === '=' ? 1 : -1;
      if (state.studioMode === 'live') {
        const idx = clamp(LIVE_SPEED_KEYS.indexOf(state.liveSpeedKey) + dir, 0, LIVE_SPEED_KEYS.length - 1);
        state.liveSpeedKey = LIVE_SPEED_KEYS[idx];
        machine.setSpeedProfile(state.liveSpeedKey);
      } else {
        const arr = [0.5, 1, 2, 4];
        const idx = clamp(arr.indexOf(state.demoSpeed) + dir, 0, arr.length - 1);
        state.demoSpeed = arr[idx];
      }
      syncHud();
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function updateTelemetryBar(snap) {
    for (const cid of CORNERS) {
      const c = snap.corners[cid];
      const dot = cornerPipEls[cid];
      dot.className = 'pip-dot';
      dot.style.background = 'transparent';
      dot.style.borderColor = 'rgba(201, 159, 104, 0.55)';
      if (c.uiState === 'OFFERED_DECK' && c.deckId) {
        const hex = DECK_META[c.deckId].uiHex;
        dot.style.background = hex;
        dot.style.borderColor = hex;
      } else if (c.uiState === 'QUEUED_RECEIVE') {
        dot.classList.add('queued');
      } else if (c.uiState === 'BUSY') {
        dot.classList.add('busy');
      }
    }

    const v = snap.vault;
    telDrumEl.textContent = `Drum ${v.cardsLoaded}/${v.totalCards}`;
    telDrumEl.classList.toggle('hi', v.drumState !== 'IDLE');
    drumBarEl.style.width = v.drumState !== 'IDLE' ? `${Math.round(v.progress * 100)}%` : '0%';

    if (v.outputDeckId) {
      const m = DECK_META[v.outputDeckId];
      telOutEl.innerHTML = `Out <span style="color:${m.uiHex}">●</span> ${m.short}`;
    } else {
      telOutEl.textContent = 'Out —';
    }

    if (snap.parkPocket.deckId) {
      const m = DECK_META[snap.parkPocket.deckId];
      telParkEl.innerHTML = `90° <span style="color:${m.uiHex}">●</span> ${m.short}`;
    } else if (snap.parkPocket.hasPallet) {
      telParkEl.textContent = '90° Empty Pal';
    } else {
      telParkEl.textContent = '90° —';
    }

    const nS = snap.queues.send.length;
    const nR = snap.queues.receive.length;
    if (nS > 0 || nR > 0) {
      telQueueEl.textContent = `${nS > 0 ? `Send ${nS}` : ''}${nS > 0 && nR > 0 ? ' · ' : ''}${nR > 0 ? `Call ${nR}` : ''}`;
      telQueueEl.classList.add('hi');
    } else if (snap.activeMotion) {
      telQueueEl.textContent = snap.bridgeLabel !== 'Ready' ? snap.bridgeLabel.slice(0, 18) : 'Shuffling';
      telQueueEl.classList.add('hi');
    } else {
      telQueueEl.textContent = 'Ready';
      telQueueEl.classList.remove('hi');
    }

    const preset = findCameraPreset(state.camId);
    const dbaText = snap.acousticDba > 0 ? `${snap.acousticDba.toFixed(1)} dBA` : 'Silent';
    dockMetaEl.textContent = `${preset.name} · ${dbaText}`;
  }

  // --- Boot Default: Live Table + Pitch (2 Decks) + South Seat POV ---
  applyCameraPreset('south', true);
  setSlab(1.0, true);
  setCladding('closed');
  setRoom(true);
  renderTicks();

  // Optional URL deep-link params (for QA & direct links!)
  const qs = new URLSearchParams(window.location.search);
  if (qs.has('studioMode')) setStudioMode(qs.get('studioMode'));
  if (qs.has('scenario')) loadLiveScenario(qs.get('scenario'));
  if (qs.has('mode')) {
    setStudioMode('showcase');
    state.demoId = qs.get('mode');
    renderTicks();
  }
  if (qs.has('u')) state.demoU = clamp(Number(qs.get('u')), 0, 1);
  if (qs.has('play')) {
    const p = qs.get('play') !== '0';
    state.livePlaying = p;
    state.demoPlaying = p;
  }
  if (qs.has('cam')) applyCameraPreset(qs.get('cam'), true);
  if (qs.has('slab')) setSlab(Number(qs.get('slab')), true);
  if (qs.has('clad')) setCladding(qs.get('clad'));
  if (qs.has('explode')) setExplode(Number(qs.get('explode')), true);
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

  let lastNarr = '';
  function stepFrame(dt) {
    // 1. Camera smooth damping tween
    if (state.tweening) {
      const k = 1 - Math.exp(-7.2 * dt);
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

    // 2. Smooth Slab Opacity & Explode Damping (zero sudden visual snaps!)
    if (Math.abs(state.slabCurrent - state.slabTarget) > 0.001) {
      state.slabCurrent += (state.slabTarget - state.slabCurrent) * (1 - Math.exp(-12.0 * dt));
      if (Math.abs(state.slabCurrent - state.slabTarget) <= 0.002) state.slabCurrent = state.slabTarget;
      geo.setSlabOpacity(state.slabCurrent);
    }
    if (Math.abs(state.explodeCurrent - state.explodeTarget) > 0.0005) {
      state.explodeCurrent += (state.explodeTarget - state.explodeCurrent) * (1 - Math.exp(-8.5 * dt));
      if (Math.abs(state.explodeCurrent - state.explodeTarget) <= 0.001) state.explodeCurrent = state.explodeTarget;
      geo.setExplode(cubicInOut(state.explodeCurrent));
    }

    // 3. Step Live SubwayMachine OR Zero-Jump Showcase Demo
    let eastChairPull = state.camId === 'vault' || state.cladding === 'open' ? 1.0 : 0.0;
    let liveSnap = null;

    if (state.studioMode === 'live') {
      if (state.livePlaying && state.explodeCurrent < 0.05) {
        machine.step(dt);
      }
      machine.applyToGeometry(geo);
      liveSnap = machine.getSnapshot();
      interaction.updateVisuals(dt, liveSnap);
      updateTelemetryBar(liveSnap);
    } else {
      const modeSpec = ANIM_MODES.find((m) => m.id === state.demoId) || ANIM_MODES[0];
      if (state.demoPlaying) {
        state.demoU = (state.demoU + (dt * state.demoSpeed) / modeSpec.duration) % 1.0;
      }
      const targetRitual = state.demoId === 'dining_closed' && state.camId === 'corner' ? 1.0 : 0.0;
      state.cornerRitualFrac += (targetRitual - state.cornerRitualFrac) * (1 - Math.exp(-5.0 * dt));
      if (Math.abs(state.cornerRitualFrac - targetRitual) < 0.002) state.cornerRitualFrac = targetRitual;

      const res = evaluateShowcaseDemo(geo, state.demoId, state.demoU, { cornerRitualFrac: state.cornerRitualFrac });
      eastChairPull = Math.max(eastChairPull, res.chairPull || 0.0);
      interaction.updateVisuals(dt, null);

      scrubber.value = String(Math.round(state.demoU * 1000));
      const curS = (state.demoU * modeSpec.duration).toFixed(1).padStart(4, '0');
      const totS = modeSpec.duration.toFixed(1).padStart(4, '0');
      dockMetaEl.textContent = `${curS}s / ${totS}s`;
      if (res.narration !== lastNarr) {
        lastNarr = res.narration;
        narrText.textContent = res.narration;
      }
      narrDot.classList.toggle('lit', res.activeDot);
    }

    // 4. Own-Chair Smart Auto-Ghosting + East Vault Pull
    updateChairGhosting(geo, camera, state.camId, eastChairPull, dt);

    // 5. Auto-illuminate Vault Micro-Light when pedestal cutaway/open or exploded
    const targetVaultLight = state.cladding !== 'closed' || state.explodeCurrent > 0.15 ? 2.5 : 0.0;
    vaultLight.intensity += (targetVaultLight - vaultLight.intensity) * (1 - Math.exp(-8 * dt));

    // 6. Auto-hide dining chandelier at high elevation or X-Ray/Explode
    const camElev = Math.atan2(
      camera.position.y - controls.target.y,
      Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
    );
    geo.chandelierGroup.visible = state.roomVisible && camElev < 0.48 && state.slabCurrent > 0.7 && state.explodeCurrent < 0.1;

    renderer.render(scene, camera);
    callouts.update(camera, window.innerWidth, window.innerHeight, cubicInOut(state.explodeCurrent));
  }

  let prevMs = performance.now();
  function animate(nowMs) {
    requestAnimationFrame(animate);
    const dt = clamp((nowMs - prevMs) / 1000, 0.001, 0.05);
    prevMs = nowMs;
    stepFrame(dt);
  }

  // Optional deterministic QA scenario triggers via URL query (?qa=...)
  const qa = qs.get('qa');
  if (qa) {
    state.livePlaying = false;
    state.demoPlaying = false;
    if (qa === 'hover_se') {
      interaction.setForcedHover('SE');
      for (let i = 0; i < 20; i++) stepFrame(0.016);
    } else if (qa === 'hover_ne') {
      interaction.setForcedHover('NE');
      for (let i = 0; i < 20; i++) stepFrame(0.016);
    } else if (qa === 'pitch_mid_swap') {
      machine.setSpeedProfile('GAME_2X');
      interaction.clickCorner('SE');
      interaction.clickCorner('NE');
      state.livePlaying = true;
      for (let i = 0; i < 165; i++) stepFrame(0.016);
      state.livePlaying = false;
      stepFrame(0.016);
    } else if (qa === 'vault_mid_peel') {
      machine.setSpeedProfile('GAME_1X');
      interaction.clickCorner('SE');
      interaction.clickCorner('NE');
      state.livePlaying = true;
      for (let i = 0; i < 2000; i++) {
        stepFrame(0.016);
        const snap = machine.getSnapshot();
        if (snap.vault.drumState === 'LOADING' && snap.vault.cardsLoaded >= 28) break;
      }
      state.livePlaying = false;
      stepFrame(0.016);
    } else if (qa === 'nerts_chaos') {
      loadLiveScenario('nerts');
      machine.setSpeedProfile('GAME_4X');
      interaction.clickCorner('NW');
      state.livePlaying = true;
      for (let i = 0; i < 15; i++) stepFrame(0.016);
      interaction.clickCorner('SE');
      for (let i = 0; i < 15; i++) stepFrame(0.016);
      interaction.clickCorner('NE');
      for (let i = 0; i < 15; i++) stepFrame(0.016);
      interaction.clickCorner('SW');
      for (let i = 0; i < 230; i++) stepFrame(0.016);
      state.livePlaying = false;
      stepFrame(0.016);
    }
  }
  requestAnimationFrame(animate);

  // Deterministic QA & Automation API
  window.__STUDIO_API__ = {
    setStudioMode(m) {
      setStudioMode(m);
      stepFrame(0.016);
    },
    loadScenario(s, speedKey = null) {
      if (speedKey) {
        state.liveSpeedKey = speedKey;
        machine.setSpeedProfile(speedKey);
      }
      loadLiveScenario(s);
      stepFrame(0.016);
    },
    setCamera(id) {
      applyCameraPreset(id, true);
      if (state.studioMode === 'showcase' && state.demoId === 'dining_closed' && state.camId === 'corner') {
        state.cornerRitualFrac = 1.0;
      }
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
    setDemo(demoId, u = 0, playing = false) {
      setStudioMode('showcase');
      state.demoId = demoId;
      state.demoU = u;
      state.demoPlaying = playing;
      renderTicks();
      syncHud();
      stepFrame(0.016);
    },
    setLayers({ slab, cladding, explode, room, callouts: showDims, hudHidden } = {}) {
      if (slab !== undefined) setSlab(slab, true);
      if (cladding !== undefined) setCladding(cladding);
      if (explode !== undefined) setExplode(explode, true);
      if (room !== undefined) setRoom(room);
      if (showDims !== undefined) setCallouts(showDims);
      if (hudHidden !== undefined) {
        state.hudHidden = hudHidden;
        syncHud();
      }
      stepFrame(0.016);
    },
    hoverCorner(cornerId) {
      interaction.setForcedHover(cornerId);
      for (let i = 0; i < 14; i++) stepFrame(0.016);
    },
    clickCorner(cornerId) {
      const res = interaction.clickCorner(cornerId);
      stepFrame(0.016);
      return res;
    },
    advanceLive(seconds, stepDt = 0.016) {
      const prevPlay = state.livePlaying;
      state.livePlaying = true;
      const steps = Math.max(1, Math.round(seconds / stepDt));
      for (let i = 0; i < steps; i++) stepFrame(stepDt);
      state.livePlaying = prevPlay;
      return machine.getSnapshot();
    },
    getTelemetry() {
      return {
        studioMode: state.studioMode,
        camId: state.camId,
        slabOpacity: state.slabCurrent,
        cladding: state.cladding,
        onboardingVisible: interaction.isOnboardingVisible(),
        machine: machine.getSnapshot(),
      };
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
