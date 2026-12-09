import * as THREE from 'three';
import { CORNERS, DECK_META, R_STATION, SPOKE_DEG, DEG, Z_TOP, engToThree, clamp } from './spec.js';

const DRAG_THRESHOLD_PX = 5.0;
const CLICK_MAX_MS = 450;

export function createInteractionController({
  stageEl,
  camera,
  geo,
  getContext, // () => { studioMode, explodeCurrent, machine, hudHidden }
  onUserValidClick, // (actionType, cornerId) => void
}) {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmpVec = new THREE.Vector3();

  const pillEl = document.getElementById('cursor-pill');
  const pillDot = document.getElementById('cursor-pill-dot');
  const pillText = document.getElementById('cursor-pill-text');
  const whisperEl = document.getElementById('onboarding-whisper');
  const whisperText = document.getElementById('whisper-text');
  const whisperDots = [document.getElementById('w-dot-1'), document.getElementById('w-dot-2')];

  let hoverCornerId = null;
  let forcedHoverCornerId = null;
  let pointerX = 0;
  let pointerY = 0;
  let validClicks = 0;
  let whisperDismissed = false;
  let pulseClock = 0;

  const hoverLiftMm = { SE: 0, NE: 0, NW: 0, SW: 0 };
  const hoverGlowIntensity = { SE: 0, NE: 0, NW: 0, SW: 0 };
  const pressDipTimers = { SE: 0, NE: 0, NW: 0, SW: 0 };
  const ripples = { SE: null, NE: null, NW: null, SW: null };

  let drag = { active: false, id: -1, x0: 0, y0: 0, t0: 0, maxDist: 0 };

  function hidePill() {
    pillEl.classList.remove('visible');
  }

  function showPill(x, y, text, dotColor, isHollow = false) {
    pillText.textContent = text;
    if (isHollow) {
      pillDot.style.background = 'transparent';
      pillDot.style.border = `1.5px solid ${dotColor}`;
    } else {
      pillDot.style.background = dotColor;
      pillDot.style.border = 'none';
    }
    pillEl.classList.add('visible');
    const pw = pillEl.offsetWidth || 195;
    let px = x + 16;
    if (px + pw > window.innerWidth - 224) px = x - pw - 16;
    px = clamp(px, 14, window.innerWidth - pw - 14);
    const py = clamp(y - 16, 14, window.innerHeight - 44);
    pillEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
  }

  function triggerRipple(cornerId, kind) {
    if (kind === 'send') {
      ripples[cornerId] = { t: 0, dur: 0.38, s0: 0.96, s1: 1.34, op0: 0.92, color: 0xffe2ad };
      pressDipTimers[cornerId] = 0.095;
    } else if (kind === 'receive') {
      ripples[cornerId] = { t: 0, dur: 0.38, s0: 0.94, s1: 1.30, op0: 0.90, color: 0xffb85c };
    } else if (kind === 'cancel') {
      ripples[cornerId] = { t: 0, dur: 0.26, s0: 1.14, s1: 0.92, op0: 0.72, color: 0xb5aa9c };
    }
  }

  function advanceOnboarding(actionKind) {
    if (whisperDismissed) return;
    validClicks += 1;
    if (validClicks === 1) {
      if (whisperDots[0]) whisperDots[0].classList.add('done');
      if (whisperText) {
        whisperText.textContent =
          actionKind === 'send'
            ? 'Now click any empty bronze door to receive  ·  Press X for X-Ray'
            : 'Now click any deck to send  ·  Press X for X-Ray';
      }
    } else if (validClicks >= 2) {
      if (whisperDots[0]) whisperDots[0].classList.add('done');
      if (whisperDots[1]) whisperDots[1].classList.add('done');
      whisperDismissed = true;
      setTimeout(() => {
        if (whisperEl) whisperEl.classList.add('gone');
      }, 280);
    }
  }

  function runRaycast(clientX, clientY) {
    const ctx = getContext();
    if (ctx.studioMode !== 'live') return null;
    const rect = stageEl.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(geo.hitProxies, false);
    if (!hits.length) return null;

    const snap = ctx.machine.getSnapshot();
    for (const h of hits) {
      const ud = h.object.userData;
      if (!ud || !ud.interactive) continue;
      const cid = ud.cornerId;
      const cSnap = snap.corners[cid];
      // Generous single-target ergonomics: if corner has an offered deck, clicking anywhere on deck/bezel sends it!
      if (cSnap.uiState === 'OFFERED_DECK') return { cornerId: cid, uiState: 'OFFERED_DECK', deckId: cSnap.deckId };
      return { cornerId: cid, uiState: cSnap.uiState, deckId: cSnap.deckId };
    }
    return null;
  }

  function handleCornerClick(cornerId) {
    const ctx = getContext();
    if (ctx.studioMode !== 'live' || ctx.explodeCurrent > 0.12) return { ok: false, action: 'exploded' };
    const snap = ctx.machine.getSnapshot();
    const cSnap = snap.corners[cornerId];

    if (cSnap.uiState === 'OFFERED_DECK') {
      const res = ctx.machine.sendFromCorner(cornerId);
      if (res.ok) {
        triggerRipple(cornerId, 'send');
        advanceOnboarding('send');
        if (onUserValidClick) onUserValidClick('send', cornerId);
      }
      return res;
    }
    if (cSnap.uiState === 'QUEUED_RECEIVE') {
      const res = ctx.machine.cancelReceiveAtCorner(cornerId);
      if (res.ok) {
        triggerRipple(cornerId, 'cancel');
        if (onUserValidClick) onUserValidClick('cancel', cornerId);
      }
      return res;
    }
    if (cSnap.uiState === 'EMPTY_READY') {
      const res = ctx.machine.requestReceiveAtCorner(cornerId);
      if (res.ok) {
        triggerRipple(cornerId, 'receive');
        advanceOnboarding('receive');
        if (onUserValidClick) onUserValidClick('receive', cornerId);
      }
      return res;
    }
    // BUSY corner: subtle no-op pulse
    return { ok: false, action: 'busy' };
  }

  stageEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) {
      drag.active = false;
      return;
    }
    drag = { active: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), maxDist: 0 };
  });

  stageEl.addEventListener('pointermove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (drag.active && e.pointerId === drag.id) {
      drag.maxDist = Math.max(drag.maxDist, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
      if (drag.maxDist > DRAG_THRESHOLD_PX) {
        hoverCornerId = null;
        hidePill();
        stageEl.style.cursor = 'grabbing';
        return;
      }
    }
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      const hit = runRaycast(e.clientX, e.clientY);
      hoverCornerId = hit ? hit.cornerId : null;
    }
  });

  stageEl.addEventListener('pointerup', (e) => {
    const isClick =
      drag.active &&
      e.pointerId === drag.id &&
      e.button === 0 &&
      drag.maxDist <= DRAG_THRESHOLD_PX &&
      performance.now() - drag.t0 <= CLICK_MAX_MS;
    drag.active = false;
    if (isClick) {
      const hit = runRaycast(e.clientX, e.clientY);
      if (hit) handleCornerClick(hit.cornerId);
      if (e.pointerType === 'touch') {
        hoverCornerId = null;
        hidePill();
      }
    }
  });

  stageEl.addEventListener('pointerleave', () => {
    hoverCornerId = null;
    hidePill();
  });

  function updateVisuals(dt, snap) {
    pulseClock += dt;
    const ctx = getContext();
    const isLive = ctx.studioMode === 'live';
    const isExploded = ctx.explodeCurrent > 0.12;

    if (whisperEl) {
      const showWhisper = isLive && !whisperDismissed && !ctx.hudHidden;
      whisperEl.style.display = showWhisper ? 'flex' : 'none';
    }

    const activeHover = forcedHoverCornerId || hoverCornerId;
    const kHover = 1 - Math.exp(-18.0 * dt);

    // Clear all 4 deck glow shells first so no moved deck ever retains stale hover glow
    for (const dId of CORNERS) geo.setDeckHover(dId, 0.0, 0.0);

    for (const cid of CORNERS) {
      const cSnap = snap ? snap.corners[cid] : null;
      const isHov = isLive && activeHover === cid;

      // 1. Offered deck buoyant lift (+2.5 mm) + ivory/gold glow shell + tactile press dip (-1.8 mm)
      const targetLift = isHov && !isExploded && cSnap && cSnap.uiState === 'OFFERED_DECK' ? 2.5 : 0.0;
      hoverLiftMm[cid] += (targetLift - hoverLiftMm[cid]) * kHover;

      let dipMm = 0.0;
      if (pressDipTimers[cid] > 0) {
        pressDipTimers[cid] = Math.max(0, pressDipTimers[cid] - dt);
        const uDip = 1.0 - pressDipTimers[cid] / 0.095;
        dipMm = 1.8 * Math.sin(uDip * Math.PI);
      }

      const targetGlow = targetLift > 0.1 ? 1.0 : 0.0;
      hoverGlowIntensity[cid] += (targetGlow - hoverGlowIntensity[cid]) * kHover;

      if (cSnap && cSnap.uiState === 'OFFERED_DECK' && cSnap.deckId) {
        const dMesh = geo.decks[cSnap.deckId];
        if (dMesh && dMesh.visible) {
          dMesh.position.z += hoverLiftMm[cid] - dipMm;
        }
        geo.setDeckHover(cSnap.deckId, hoverGlowIntensity[cid], hoverLiftMm[cid] - dipMm);
      }

      // 2. Corner bezel hover / queued halo + 2200 K hairline wake
      if (!isLive || isExploded || !cSnap) {
        geo.setCornerHalo(cid, 'idle', pulseClock);
      } else if (cSnap.uiState === 'QUEUED_RECEIVE') {
        geo.setCornerHalo(cid, isHov ? 'hover' : 'queued', pulseClock);
        const targetAmber = isHov ? 1.35 : 0.44 + 0.34 * (0.5 + 0.5 * Math.sin(pulseClock * 3.45));
        geo.corners[cid].amberMat.emissiveIntensity = Math.max(geo.corners[cid].amberMat.emissiveIntensity, targetAmber);
        geo.corners[cid].amberMat.color.setHex(0xffb85c);
      } else if (isHov && cSnap.uiState === 'EMPTY_READY') {
        geo.setCornerHalo(cid, 'hover', pulseClock);
        geo.corners[cid].amberMat.emissiveIntensity = Math.max(geo.corners[cid].amberMat.emissiveIntensity, 1.2);
        geo.corners[cid].amberMat.color.setHex(0xffb85c);
      } else if (isHov && cSnap.uiState === 'OFFERED_DECK') {
        geo.setCornerHalo(cid, 'idle', pulseClock);
        geo.corners[cid].amberMat.emissiveIntensity = Math.max(geo.corners[cid].amberMat.emissiveIntensity, 0.45);
        geo.corners[cid].amberMat.color.setHex(0xffb85c);
      } else {
        geo.setCornerHalo(cid, 'idle', pulseClock);
      }

      // 3. Click ripple ring animation
      const rip = ripples[cid];
      const fx = geo.cornerFx[cid];
      if (rip) {
        rip.t += dt;
        const u = clamp(rip.t / rip.dur, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        fx.rippleMat.color.setHex(rip.color);
        fx.rippleMat.opacity = rip.op0 * (1 - ease);
        const sc = rip.s0 + (rip.s1 - rip.s0) * ease;
        fx.clickRipple.scale.set(sc, sc, 1);
        if (u >= 1.0) {
          fx.rippleMat.opacity = 0.0;
          ripples[cid] = null;
        }
      } else {
        fx.rippleMat.opacity = 0.0;
      }
    }

    // 4. Cursor style & floating #cursor-pill
    if (!isLive || !activeHover || !snap || ctx.hudHidden) {
      if (!drag.active) stageEl.style.cursor = 'grab';
      hidePill();
      return;
    }

    let px = pointerX;
    let py = pointerY;
    if (forcedHoverCornerId) {
      // Project forced QA hover corner to screen coordinates!
      const rad = SPOKE_DEG[forcedHoverCornerId] * DEG;
      const [tx, ty, tz] = engToThree(R_STATION * Math.cos(rad), R_STATION * Math.sin(rad), Z_TOP + 22);
      tmpVec.set(tx, ty, tz).project(camera);
      px = (tmpVec.x * 0.5 + 0.5) * window.innerWidth;
      py = (-tmpVec.y * 0.5 + 0.5) * window.innerHeight;
    }

    if (isExploded) {
      stageEl.style.cursor = 'grab';
      showPill(px, py, 'Collapse Explode [E] to play', '#c99f68', true);
      return;
    }

    const cSnap = snap.corners[activeHover];
    if (cSnap.uiState === 'OFFERED_DECK') {
      stageEl.style.cursor = 'pointer';
      const meta = DECK_META[cSnap.deckId] || DECK_META.SE;
      showPill(px, py, `Send ${meta.short} from ${activeHover}`, meta.uiHex, false);
    } else if (cSnap.uiState === 'EMPTY_READY') {
      stageEl.style.cursor = 'pointer';
      showPill(px, py, `Receive Deck at ${activeHover}`, '#ffb85c', true);
    } else if (cSnap.uiState === 'QUEUED_RECEIVE') {
      stageEl.style.cursor = 'pointer';
      showPill(px, py, `${activeHover} Queued (click to cancel)`, '#ffb85c', false);
    } else {
      stageEl.style.cursor = 'grab';
      showPill(px, py, cSnap.statusText, '#ffb85c', false);
    }
  }

  return {
    updateVisuals,
    clickCorner: handleCornerClick,
    setForcedHover(cornerId) {
      forcedHoverCornerId = cornerId;
    },
    isOnboardingVisible() {
      return !whisperDismissed && whisperEl && whisperEl.style.display !== 'none';
    },
    pulseCornerBeacon(cornerId) {
      triggerRipple(cornerId, 'receive');
    },
  };
}
