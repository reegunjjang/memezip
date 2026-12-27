/* Main controller for 종이비행기 옥상 멀리날리기 */
(function () {
  'use strict';

  const BEST_KEY = 'paper_plane_best_dist_v1';
  const { CONST, clamp, createPlane, createWorld, ensureWorldAhead, stepPlane, predictTrajectory, getRankTitle } = window.PlanePhysics;

  const app = document.getElementById('app');
  const canvas = document.getElementById('gameCanvas');
  const sound = new window.SoundEngine();
  const renderer = new window.GameRenderer(canvas);

  // DOM refs
  const els = {
    hudDist: document.getElementById('hudDist'),
    hudBest: document.getElementById('hudBest'),
    hudAlt: document.getElementById('hudAlt'),
    hudRings: document.getElementById('hudRings'),
    hudSpeed: document.getElementById('hudSpeed'),
    btnMute: document.getElementById('btnMute'),
    btnQuickRestart: document.getElementById('btnQuickRestart'),
    btnStart: document.getElementById('btnStart'),
    btnLaunch: document.getElementById('btnLaunch'),
    btnRetry: document.getElementById('btnRetry'),
    btnSaveCard: document.getElementById('btnSaveCard'),
    titleBest: document.getElementById('titleBest'),
    aimAngle: document.getElementById('aimAngle'),
    aimPower: document.getElementById('aimPower'),
    aimPowerFill: document.getElementById('aimPowerFill'),
    aimToast: document.getElementById('aimToast'),
    comboBadge: document.getElementById('comboBadge'),
    newRecordBanner: document.getElementById('newRecordBanner'),
    resRank: document.getElementById('resRank'),
    resDistValue: document.getElementById('resDistValue'),
    resSub: document.getElementById('resSub'),
    resMaxAlt: document.getElementById('resMaxAlt'),
    resRings: document.getElementById('resRings'),
    resUpdrafts: document.getElementById('resUpdrafts'),
    resMaxSpeed: document.getElementById('resMaxSpeed'),
    resBest: document.getElementById('resBest'),
    saveToast: document.getElementById('saveToast')
  };

  let state = 'title'; // 'title' | 'aim' | 'flying' | 'result'
  let bestDist = loadBest();
  let world = createWorld();
  ensureWorldAhead(world, 0);
  let plane = createPlane(CONST.DEFAULT_ANGLE_DEG, CONST.DEFAULT_POWER);
  let lastSummary = null;

  let aimAngle = CONST.DEFAULT_ANGLE_DEG;
  let aimPower = CONST.DEFAULT_POWER;
  let previewPts = predictTrajectory(aimAngle, aimPower, 26);

  // Input flags
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragCurrY = 0;
  let flyPointerActive = false;
  let flyPitchDir = 0; // from drag during flight

  let keyUp = false;
  let keyDown = false;
  let keySpace = false;
  let spaceCharging = false;
  let spaceChargeStart = 0;
  let spaceChargeDir = 1;
  let launchChargingBtn = false;

  let passedBestThisFlight = false;
  let comboHideTimer = null;
  let animTime = 0;
  let lastFrame = performance.now();

  function loadBest() {
    try {
      const v = parseFloat(localStorage.getItem(BEST_KEY));
      return Number.isFinite(v) && v > 0 ? v : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBest(val) {
    try {
      localStorage.setItem(BEST_KEY, String(val.toFixed(1)));
    } catch (_) {}
  }

  function setState(next) {
    state = next;
    app.dataset.state = next;
    if (next === 'aim') {
      els.aimToast.classList.add('show');
    } else {
      els.aimToast.classList.remove('show');
    }
    if (next !== 'flying') {
      sound.updateWind(0, false);
      hideCombo();
    }
  }

  function syncMuteUI() {
    const m = sound.isMuted();
    els.btnMute.setAttribute('aria-pressed', m ? 'true' : 'false');
    els.btnMute.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
  }

  function syncBestUI() {
    const str = `${bestDist.toFixed(1)}m`;
    els.titleBest.textContent = str;
    els.hudBest.innerHTML = `${bestDist.toFixed(1)}<small>m</small>`;
    els.resBest.textContent = str;
  }

  function syncAimUI() {
    els.aimAngle.textContent = `${Math.round(aimAngle)}°`;
    const pct = Math.round(aimPower * 100);
    els.aimPower.textContent = `${pct}%`;
    els.aimPowerFill.style.width = `${pct}%`;
    previewPts = predictTrajectory(aimAngle, aimPower, 26);
  }

  function showCombo(text) {
    els.comboBadge.textContent = text;
    els.comboBadge.classList.add('show');
    clearTimeout(comboHideTimer);
    comboHideTimer = setTimeout(hideCombo, 1300);
  }

  function hideCombo() {
    els.comboBadge.classList.remove('show');
  }

  function prepareAim() {
    world = createWorld();
    ensureWorldAhead(world, 0);
    plane = createPlane(aimAngle, aimPower);
    passedBestThisFlight = false;
    spaceCharging = false;
    launchChargingBtn = false;
    dragging = false;
    canvas.classList.remove('dragging');
    els.hudDist.innerHTML = `0.0<small>m</small>`;
    els.hudAlt.innerHTML = `${CONST.LAUNCH_Y}<small>m</small>`;
    els.hudRings.textContent = '0';
    els.hudSpeed.textContent = '0';
    els.saveToast.textContent = '';
    syncAimUI();
    syncBestUI();
    setState('aim');
  }

  function launchPlane() {
    if (state !== 'aim') return;
    sound.unlock();
    world = createWorld();
    ensureWorldAhead(world, 0);
    plane = createPlane(aimAngle, aimPower);
    passedBestThisFlight = false;
    spaceCharging = false;
    launchChargingBtn = false;
    dragging = false;
    canvas.classList.remove('dragging');
    renderer.spawnBurst(0.6, CONST.LAUNCH_Y, '#fff8d6', 12, 11);
    sound.playLaunch(aimPower);
    setState('flying');
  }

  function finishFlight() {
    const dist = Math.max(0, plane.x);
    const prevBest = bestDist;
    const isNewRecord = dist > prevBest + 0.05;
    if (isNewRecord) {
      bestDist = dist;
      saveBest(bestDist);
    }

    const rank = getRankTitle(dist);
    lastSummary = {
      distance: dist,
      bestDistance: bestDist,
      prevBest,
      isNewRecord,
      maxAlt: plane.maxAlt,
      ringsHit: plane.ringsHit,
      updraftsHit: plane.updraftsHit,
      maxSpeed: plane.maxSpeed,
      launchAngle: plane.launchAngle,
      launchPower: plane.launchPower,
      rankLabel: rank.label,
      samples: plane.samples.slice()
    };

    els.newRecordBanner.hidden = !isNewRecord;
    els.resRank.textContent = rank.label;
    els.resDistValue.textContent = dist.toFixed(1);
    els.resSub.textContent = isNewRecord
      ? '이전 최고 비행 거리를 가볍게 넘어섰어요!'
      : plane.ringsHit > 0
        ? `바람 링 ${plane.ringsHit}개 통과! 각도와 타이밍을 조금 더 다듬어 보세요.`
        : '상승기류와 바람 링을 통과하면 훨씬 멀리 날아갑니다!';
    els.resMaxAlt.textContent = `${Math.round(plane.maxAlt)}m`;
    els.resRings.textContent = `${plane.ringsHit}개`;
    els.resUpdrafts.textContent = `${plane.updraftsHit}회`;
    els.resMaxSpeed.textContent = `${Math.round(plane.maxSpeed)}m/s`;
    els.saveToast.textContent = '';
    syncBestUI();
    setState('result');
    if (isNewRecord && !passedBestThisFlight) {
      sound.playNewRecord();
    }
  }

  // Pointer Controls (Canvas)
  canvas.addEventListener('pointerdown', (e) => {
    sound.unlock();
    if (state === 'aim') {
      dragging = true;
      canvas.classList.add('dragging');
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      els.aimToast.classList.remove('show');
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    } else if (state === 'flying') {
      flyPointerActive = true;
      dragStartY = e.clientY;
      dragCurrY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (state === 'aim' && dragging) {
      // Intuitive slingshot drag: pull left & down to launch right & up!
      // Also allow dragging forward-up smoothly if user points where they want to throw.
      const dx = dragStartX - e.clientX;
      const dy = e.clientY - dragStartY;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        let ax = dx;
        let ay = dy;
        // If user dragged toward right instead of slingshot pull-back, interpret as aiming direction
        if (dx < -12) {
          ax = -dx;
          ay = -dy;
        }
        const angle = (Math.atan2(ay, Math.max(12, ax)) * 180) / Math.PI;
        aimAngle = clamp(angle, CONST.MIN_ANGLE_DEG, CONST.MAX_ANGLE_DEG);
        aimPower = clamp(dist / 170, 0.25, 1);
        syncAimUI();
        sound.playTick(aimPower);
      }
    } else if (state === 'flying' && flyPointerActive) {
      dragCurrY = e.clientY;
      const delta = dragStartY - dragCurrY; // drag UP => positive pitch
      if (Math.abs(delta) > 10) {
        flyPitchDir = clamp(delta / 56, -1, 1);
      } else {
        flyPitchDir = 0.72; // Hold = gentle flare up
      }
    }
  });

  function endPointer(e) {
    if (state === 'aim' && dragging) {
      dragging = false;
      canvas.classList.remove('dragging');
      const moved = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
      if (moved >= 10) {
        launchPlane();
      }
    }
    if (flyPointerActive) {
      flyPointerActive = false;
      flyPitchDir = 0;
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Enter') {
      e.preventDefault();
    }
    sound.unlock();

    if (e.code === 'KeyR' && (state === 'flying' || state === 'result')) {
      prepareAim();
      return;
    }
    if (e.code === 'KeyM') {
      sound.toggleMute();
      syncMuteUI();
      return;
    }

    if (state === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      prepareAim();
      return;
    }

    if (state === 'result' && (e.code === 'Space' || e.code === 'Enter')) {
      prepareAim();
      return;
    }

    if (state === 'aim') {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keyUp = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keyDown = true;
      } else if (e.code === 'Space' && !e.repeat) {
        keySpace = true;
        spaceCharging = true;
        spaceChargeStart = performance.now();
        spaceChargeDir = 1;
        els.aimToast.classList.remove('show');
      } else if (e.code === 'Enter' && !e.repeat) {
        launchPlane();
      }
      return;
    }

    if (state === 'flying') {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keyUp = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keyDown = true;
      if (e.code === 'Space') keySpace = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keyUp = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keyDown = false;
    if (e.code === 'Space') {
      keySpace = false;
      if (state === 'aim' && spaceCharging) {
        spaceCharging = false;
        launchPlane();
      }
    }
  });

  // UI Buttons
  els.btnMute.addEventListener('click', () => {
    sound.unlock();
    sound.toggleMute();
    syncMuteUI();
  });

  els.btnStart.addEventListener('click', () => {
    sound.unlock();
    prepareAim();
  });

  els.btnLaunch.addEventListener('click', () => {
    sound.unlock();
    if (state === 'aim') launchPlane();
  });

  els.btnQuickRestart.addEventListener('click', () => {
    sound.unlock();
    prepareAim();
  });

  els.btnRetry.addEventListener('click', () => {
    sound.unlock();
    prepareAim();
  });

  els.btnSaveCard.addEventListener('click', async () => {
    if (!lastSummary) return;
    sound.unlock();
    els.btnSaveCard.disabled = true;
    els.saveToast.textContent = '기록증 이미지를 만드는 중...';
    try {
      const res = await window.FlightCard.downloadCertificate(lastSummary);
      els.saveToast.textContent = `저장 완료! (${res.width}×${res.height} PNG)`;
    } catch (_) {
      els.saveToast.textContent = '이미지 저장 중 문제가 발생했어요.';
    } finally {
      els.btnSaveCard.disabled = false;
    }
  });

  window.addEventListener('resize', () => renderer.resize());

  // Main Animation Loop
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    animTime += dt;

    if (state === 'aim') {
      if (keyUp) {
        aimAngle = clamp(aimAngle + 42 * dt, CONST.MIN_ANGLE_DEG, CONST.MAX_ANGLE_DEG);
        syncAimUI();
      }
      if (keyDown) {
        aimAngle = clamp(aimAngle - 42 * dt, CONST.MIN_ANGLE_DEG, CONST.MAX_ANGLE_DEG);
        syncAimUI();
      }
      if (spaceCharging || launchChargingBtn) {
        // Hold briefly to oscillate power; very short tap keeps current strong power!
        if (now - spaceChargeStart > 140) {
          aimPower += spaceChargeDir * 0.92 * dt;
          if (aimPower >= 1) { aimPower = 1; spaceChargeDir = -1; }
          if (aimPower <= 0.25) { aimPower = 0.25; spaceChargeDir = 1; }
          syncAimUI();
          sound.playTick(aimPower);
        }
      }
    } else if (state === 'flying') {
      let pitchInput = 0;
      if (keyUp) pitchInput += 1;
      if (keyDown) pitchInput -= 1;
      if (keySpace) pitchInput += 0.85;
      if (flyPointerActive) {
        pitchInput += flyPitchDir !== 0 ? flyPitchDir : 0.72;
      }
      pitchInput = clamp(pitchInput, -1, 1);

      const events = stepPlane(plane, world, dt, pitchInput);
      const spd = Math.hypot(plane.vx, plane.vy);
      sound.updateWind(spd, !plane.grounded);

      for (const ev of events) {
        if (ev.type === 'ring') {
          sound.playRing(ev.combo, ev.isSuper);
          renderer.spawnBurst(ev.x, ev.y, ev.isSuper ? '#fde047' : '#38bdf8', ev.isSuper ? 22 : 14, 15);
          renderer.addShake(ev.isSuper ? 7.5 : 4.5);
          const msg = ev.isSuper
            ? `슈퍼 링! ×${ev.combo}`
            : `바람 링! ×${ev.combo}`;
          renderer.addPopup(ev.x, ev.y + 4, msg, ev.isSuper ? '#fde047' : '#7dd3fc');
          showCombo(`${msg} 가속!`);
        } else if (ev.type === 'updraft') {
          sound.playUpdraft();
          renderer.addPopup(ev.x, ev.y + 5, '상승기류!', '#bae6fd');
        } else if (ev.type === 'land') {
          sound.playLand();
          renderer.spawnDust(ev.x, 0, 14);
          renderer.addShake(4);
        } else if (ev.type === 'stop') {
          finishFlight();
          break;
        }
      }

      if (bestDist > 2 && !passedBestThisFlight && plane.x > bestDist) {
        passedBestThisFlight = true;
        sound.playNewRecord();
        renderer.spawnBurst(plane.x, plane.y, '#fbbf24', 24, 16);
        renderer.addPopup(plane.x, plane.y + 6, '신기록 돌파!', '#fde047');
        showCombo('이전 최고 기록 돌파!');
      }

      if (plane.grounded && plane.vx > 2 && Math.random() < 0.45) {
        renderer.spawnDust(plane.x - 1, 0, 1);
      }

      // Update live HUD
      els.hudDist.innerHTML = `${Math.max(0, plane.x).toFixed(1)}<small>m</small>`;
      els.hudAlt.innerHTML = `${Math.max(0, Math.round(plane.y))}<small>m</small>`;
      els.hudRings.textContent = String(plane.ringsHit);
      els.hudSpeed.textContent = String(Math.round(spd));
    }

    renderer.updateEffects(dt);
    renderer.updateCamera(plane, state, dt);
    renderer.render({
      plane,
      world,
      state,
      time: animTime,
      bestDist,
      previewPts,
      aimAngle,
      aimPower,
      isDragging: dragging
    });

    requestAnimationFrame(loop);
  }

  // Expose tiny read-only debug hook for automated QA verification
  window.__paperPlaneDebug = () => ({
    state,
    x: Number(plane.x.toFixed(2)),
    y: Number(plane.y.toFixed(2)),
    vx: Number(plane.vx.toFixed(2)),
    vy: Number(plane.vy.toFixed(2)),
    bestDist: Number(bestDist.toFixed(2)),
    ringsHit: plane.ringsHit,
    updraftsHit: plane.updraftsHit,
    aimAngle: Math.round(aimAngle),
    aimPower: Math.round(aimPower * 100),
    muted: sound.isMuted()
  });

  syncMuteUI();
  syncBestUI();
  syncAimUI();
  requestAnimationFrame(loop);
})();
