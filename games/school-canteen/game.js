/* 학교 매점 쉬는시간 10분 쟁탈전 — Core Game Engine & Renderer */
(function (global) {
  'use strict';

  const SAVE_KEY = 'school_canteen_save_v1';
  const SNACKS = global.CANTEEN_SNACKS;
  const STAGES = global.CANTEEN_STAGES;
  const audio = new global.SchoolAudio();

  /* Persistent Save Data */
  function loadSave() {
    const fallback = {
      unlockedStage: 1,
      stageStars: {},
      stageBestTime: {},
      speedrunBestRounds: 0,
      speedrunBestScore: 0,
      totalSnacks: 0,
      playerName: '매점 오픈런 장인'
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Object.assign(fallback, parsed, {
        stageStars: Object.assign({}, parsed.stageStars || {}),
        stageBestTime: Object.assign({}, parsed.stageBestTime || {})
      });
    } catch (_) {
      return fallback;
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  const saveData = loadSave();

  /* DOM References */
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const hudStageBadge = document.getElementById('hud-stage-badge');
  const hudChecklist = document.getElementById('hud-checklist');
  const hudTimerBox = document.getElementById('hud-timer-box');
  const hudTimerLabel = document.getElementById('hud-timer-label');
  const hudTimer = document.getElementById('hud-timer');
  const hudDashFill = document.getElementById('hud-dash-fill');
  const phaseBanner = document.getElementById('phase-banner');

  const btnRetryHud = document.getElementById('btn-retry-hud');
  const btnMute = document.getElementById('btn-mute');
  const btnMenu = document.getElementById('btn-menu');

  const overlayTitle = document.getElementById('overlay-title');
  const overlayClear = document.getElementById('overlay-clear');
  const overlayFail = document.getElementById('overlay-fail');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayCert = document.getElementById('overlay-cert');

  const stageGrid = document.getElementById('stage-grid');
  const titleTotalStars = document.getElementById('title-total-stars');
  const titleUnlocked = document.getElementById('title-unlocked');
  const titleSpeedrunBest = document.getElementById('title-speedrun-best');
  const btnPlayMain = document.getElementById('btn-play-main');
  const btnPlaySpeedrun = document.getElementById('btn-play-speedrun');
  const btnOpenCert = document.getElementById('btn-open-cert');

  const clearKicker = document.getElementById('clear-kicker');
  const clearTitle = document.getElementById('clear-title');
  const clearStars = document.getElementById('clear-stars');
  const clearComment = document.getElementById('clear-comment');
  const clearRemain = document.getElementById('clear-remain');
  const clearElapsed = document.getElementById('clear-elapsed');
  const clearCaught = document.getElementById('clear-caught');
  const btnNextStage = document.getElementById('btn-next-stage');
  const btnClearRetry = document.getElementById('btn-clear-retry');
  const btnClearCert = document.getElementById('btn-clear-cert');
  const btnClearMenu = document.getElementById('btn-clear-menu');

  const failKicker = document.getElementById('fail-kicker');
  const failTitle = document.getElementById('fail-title');
  const failComment = document.getElementById('fail-comment');
  const failStat1Label = document.getElementById('fail-stat-1-label');
  const failStat1Val = document.getElementById('fail-stat-1-val');
  const failStat2Label = document.getElementById('fail-stat-2-label');
  const failStat2Val = document.getElementById('fail-stat-2-val');
  const failStat3Label = document.getElementById('fail-stat-3-label');
  const failStat3Val = document.getElementById('fail-stat-3-val');
  const btnFailRetry = document.getElementById('btn-fail-retry');
  const btnFailCert = document.getElementById('btn-fail-cert');
  const btnFailMenu = document.getElementById('btn-fail-menu');

  const pauseStageName = document.getElementById('pause-stage-name');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseRetry = document.getElementById('btn-pause-retry');
  const btnPauseCert = document.getElementById('btn-pause-cert');
  const btnPauseTitle = document.getElementById('btn-pause-title');

  const certNameInput = document.getElementById('cert-name-input');
  const certCanvas = document.getElementById('cert-preview-canvas');
  const btnCertDownload = document.getElementById('btn-cert-download');
  const btnCertClose = document.getElementById('btn-cert-close');

  const joystickZone = document.getElementById('joystick-zone');
  const joystickKnob = document.getElementById('joystick-knob');
  const btnDashTouch = document.getElementById('btn-dash-touch');
  const touchDashRing = document.getElementById('touch-dash-ring');

  /* Game State */
  const state = {
    screen: 'title', // title | playing | paused | clear | fail
    mode: 'stage',   // stage | speedrun
    stageIndex: 0,   // 0..9 for stage mode
    speedrunRound: 1,
    speedrunScore: 0,
    stageDef: STAGES[0],
    phase: 'buy',    // buy | return
    timeLimit: 34,
    timeLeft: 34,
    elapsed: 0,
    lastUrgentSec: -1,
    caughtCount: 0,
    boughtSnacks: new Set(),
    bannerTimer: 0,
    shakeTime: 0,
    shakePower: 0,
    simTime: 0,
    player: {
      x: 100,
      y: 260,
      vx: 0,
      vy: 0,
      r: 15,
      facing: 0,
      stepPhase: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 1.05,
      dashDirX: 1,
      dashDirY: 0,
      slipTimer: 0,
      stunTimer: 0,
      invulnTimer: 0,
      bumpCooldown: 0,
      trail: []
    },
    crowds: [],
    prefects: [],
    sweepers: [],
    carts: [],
    particles: [],
    popups: [],
    camera: { x: 0, y: 0, viewW: 960, viewH: 600, scale: 1 },
    certReturnOverlay: 'title'
  };

  /* Input State */
  const keys = Object.create(null);
  const joystick = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0
  };

  function updateTouchVisibility() {
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
    document.body.classList.toggle('show-touch', isTouch);
  }

  function syncMuteUI() {
    btnMute.textContent = audio.muted ? '🔇' : '🔊';
    btnMute.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
  }

  function getStatsSummary() {
    let clearedCount = 0;
    let totalStars = 0;
    for (let i = 1; i <= STAGES.length; i++) {
      const s = saveData.stageStars[i] || 0;
      if (s > 0) clearedCount++;
      totalStars += s;
    }
    return {
      clearedCount,
      totalStars,
      speedrunBestRounds: saveData.speedrunBestRounds || 0,
      speedrunBestScore: saveData.speedrunBestScore || 0,
      totalSnacks: saveData.totalSnacks || 0
    };
  }

  /* Format real remaining time as authentic 10:00 Korean recess countdown */
  function formatRecessClock(timeLeft, timeLimit) {
    const ratio = Math.max(0, Math.min(1, timeLeft / Math.max(1, timeLimit)));
    const totalRecessSec = Math.ceil(ratio * 600); // 10 minutes = 600 recess seconds
    const mins = Math.floor(totalRecessSec / 60);
    const secs = totalRecessSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function showPhaseBanner(text, modeClass, duration = 2.6) {
    phaseBanner.textContent = text;
    phaseBanner.className = 'phase-banner' + (modeClass ? ' ' + modeClass : '');
    state.bannerTimer = duration;
  }

  function spawnPopup(x, y, text, color = '#fff7df', bg = 'rgba(30,24,20,0.88)') {
    state.popups.push({ x, y, text, color, bg, life: 1.25, maxLife: 1.25 });
  }

  function spawnParticles(x, y, color, count = 12, speed = 130) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  function addShake(power, duration = 0.25) {
    state.shakePower = Math.max(state.shakePower, power);
    state.shakeTime = Math.max(state.shakeTime, duration);
  }

  /* Build & Refresh HUD Checklist */
  function renderChecklistHUD() {
    hudChecklist.innerHTML = '';
    if (state.phase === 'return') {
      const pill = document.createElement('span');
      pill.className = 'snack-pill return-pill';
      pill.innerHTML = '<span>🪑</span><span class="snack-name">교실 내 자리로 복귀!</span>';
      hudChecklist.appendChild(pill);
      return;
    }
    state.stageDef.requiredSnacks.forEach((id) => {
      const info = SNACKS[id];
      const bought = state.boughtSnacks.has(id);
      const pill = document.createElement('span');
      pill.className = 'snack-pill' + (bought ? ' done' : '');
      pill.innerHTML = `<span>${bought ? '✓' : info.icon}</span><span class="snack-name">${info.name}</span>`;
      hudChecklist.appendChild(pill);
    });
  }

  /* Build Title Stage Select Grid */
  function renderTitleScreen() {
    const summary = getStatsSummary();
    titleTotalStars.textContent = `★ ${summary.totalStars} / ${STAGES.length * 3}`;
    titleUnlocked.textContent = `${saveData.unlockedStage} / ${STAGES.length}`;
    titleSpeedrunBest.textContent = summary.speedrunBestRounds > 0
      ? `${summary.speedrunBestRounds} 라운드 (${summary.speedrunBestScore}점)`
      : '0 라운드';

    const nextStageNum = Math.min(STAGES.length, saveData.unlockedStage);
    btnPlayMain.textContent = summary.clearedCount >= STAGES.length
      ? '▶ STAGE 10 다시 도전'
      : `▶ STAGE ${nextStageNum} 시작`;

    stageGrid.innerHTML = '';
    STAGES.forEach((st, idx) => {
      const unlocked = st.id <= saveData.unlockedStage;
      const stars = saveData.stageStars[st.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-tile'
        + (stars > 0 ? ' cleared' : '')
        + (st.id === nextStageNum && stars === 0 ? ' current' : '');
      btn.disabled = !unlocked;
      btn.dataset.stage = String(st.id);

      const starStr = unlocked
        ? ('★'.repeat(stars) + '☆'.repeat(3 - stars))
        : '🔒';

      btn.innerHTML = `
        <span class="stage-num">STAGE ${st.id}</span>
        <span class="stage-name-mini">${st.shortTitle}</span>
        <span class="stage-stars-mini">${starStr}</span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => {
          audio.playClick();
          startStage(idx);
        });
      }
      stageGrid.appendChild(btn);
    });
  }

  function hideAllOverlays() {
    overlayTitle.classList.add('hidden');
    overlayClear.classList.add('hidden');
    overlayFail.classList.add('hidden');
    overlayPause.classList.add('hidden');
    overlayCert.classList.add('hidden');
  }

  function showTitleOverlay() {
    state.screen = 'title';
    hideAllOverlays();
    renderTitleScreen();
    overlayTitle.classList.remove('hidden');
  }

  /* Initialize Entities for a Stage or Speedrun Round */
  function loadStageEntities(def, carryTimeBonus) {
    state.stageDef = def;
    state.phase = 'buy';
    state.boughtSnacks = new Set();
    state.timeLimit = def.timeLimit;
    state.timeLeft = def.timeLimit + (carryTimeBonus || 0);
    if (carryTimeBonus && state.timeLeft > state.timeLimit) {
      state.timeLimit = state.timeLeft;
    }
    state.elapsed = 0;
    state.lastUrgentSec = -1;
    state.caughtCount = 0;
    state.particles = [];
    state.popups = [];
    state.shakeTime = 0;
    state.shakePower = 0;
    state.simTime = 0;

    const p = state.player;
    p.x = def.layout.spawn.x;
    p.y = def.layout.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.facing = 0;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.slipTimer = 0;
    p.stunTimer = 0;
    p.invulnTimer = 0.6;
    p.bumpCooldown = 0;
    p.trail = [];

    // Instantiate moving crowds
    const shirtPalette = ['#38598b', '#4d7c6d', '#7b4b6a', '#5f6caf', '#446a9c', '#635985'];
    const hairPalette = ['#231f20', '#3d2817', '#1a1a24', '#4e331f'];
    state.crowds = def.crowds.map((c, idx) => {
      const dist = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1;
      return {
        ...c,
        t: c.phase || 0,
        dir: 1,
        dist,
        x: c.x1 + (c.x2 - c.x1) * (c.phase || 0),
        y: c.y1 + (c.y2 - c.y1) * (c.phase || 0),
        angle: Math.atan2(c.y2 - c.y1, c.x2 - c.x1),
        shirt: shirtPalette[idx % shirtPalette.length],
        hair: hairPalette[idx % hairPalette.length],
        talkCooldown: 0
      };
    });

    // Instantiate prefects
    state.prefects = def.prefects.map((pf) => {
      const dist = Math.hypot(pf.x2 - pf.x1, pf.y2 - pf.y1) || 1;
      const t = pf.phase || 0;
      return {
        ...pf,
        t,
        dir: 1,
        dist,
        x: pf.x1 + (pf.x2 - pf.x1) * t,
        y: pf.y1 + (pf.y2 - pf.y1) * t,
        angle: Math.atan2(pf.y2 - pf.y1, pf.x2 - pf.x1),
        alertTimer: 0
      };
    });

    // Instantiate sweepers
    state.sweepers = (def.sweepers || []).map((sw) => {
      const dist = Math.hypot(sw.x2 - sw.x1, sw.y2 - sw.y1) || 1;
      const t = sw.phase || 0;
      return {
        ...sw,
        t,
        dir: 1,
        dist,
        x: sw.x1 + (sw.x2 - sw.x1) * t,
        y: sw.y1 + (sw.y2 - sw.y1) * t
      };
    });

    // Instantiate rolling carts
    state.carts = (def.carts || []).map((ct) => {
      const dist = Math.hypot(ct.x2 - ct.x1, ct.y2 - ct.y1) || 1;
      const t = ct.phase || 0;
      return {
        ...ct,
        t,
        dir: 1,
        dist,
        x: ct.x1 + (ct.x2 - ct.x1) * t,
        y: ct.y1 + (ct.y2 - ct.y1) * t
      };
    });

    hudStageBadge.textContent = state.mode === 'speedrun'
      ? `무한 R${state.speedrunRound}`
      : `STAGE ${def.id}`;
    hudTimerLabel.textContent = state.mode === 'speedrun'
      ? `점수 ${state.speedrunScore}`
      : '쉬는시간';

    renderChecklistHUD();
    updateHUDTimer();
    centerCameraImmediate();
  }

  function startStage(index) {
    state.mode = 'stage';
    state.stageIndex = Math.max(0, Math.min(STAGES.length - 1, index));
    loadStageEntities(STAGES[state.stageIndex], 0);
    hideAllOverlays();
    state.screen = 'playing';
    audio.playBell('start');
    showPhaseBanner(`🔔 STAGE ${state.stageDef.id}: ${state.stageDef.tip}`, '', 3.2);
  }

  function startSpeedrun() {
    state.mode = 'speedrun';
    state.speedrunRound = 1;
    state.speedrunScore = 0;
    loadStageEntities(global.generateSpeedrunStage(1), 0);
    hideAllOverlays();
    state.screen = 'playing';
    audio.playBell('start');
    showPhaseBanner('⚡ 무한 스피드런 ROUND 1! 쉬는시간을 멈추지 마라!', '', 3.0);
  }

  function restartCurrent() {
    if (state.mode === 'speedrun') {
      startSpeedrun();
    } else {
      startStage(state.stageIndex);
    }
  }

  /* Trigger Dash */
  function triggerDash() {
    if (state.screen !== 'playing') return;
    const p = state.player;
    if (p.dashCooldown > 0 || p.stunTimer > 0) return;

    const mv = getMoveVector();
    let dx = mv.x;
    let dy = mv.y;
    const mag = Math.hypot(dx, dy);
    if (mag > 0.1) {
      dx /= mag;
      dy /= mag;
    } else {
      dx = Math.cos(p.facing);
      dy = Math.sin(p.facing);
    }
    p.dashDirX = dx;
    p.dashDirY = dy;
    p.dashTimer = 0.24;
    p.dashCooldown = p.dashMaxCooldown;
    p.slipTimer = 0; // Dash cancels water puddle slip!
    audio.playDash();
    spawnParticles(p.x, p.y + 8, '#fff7e0', 10, 110);
    spawnPopup(p.x, p.y - 24, '대시!', '#ffe58f', 'rgba(25,50,38,0.85)');
  }

  /* Combined Keyboard + Virtual Joystick Movement Vector */
  function getMoveVector() {
    let x = 0;
    let y = 0;
    if (keys.KeyW || keys.ArrowUp) y -= 1;
    if (keys.KeyS || keys.ArrowDown) y += 1;
    if (keys.KeyA || keys.ArrowLeft) x -= 1;
    if (keys.KeyD || keys.ArrowRight) x += 1;

    if (joystick.active) {
      x += joystick.dx;
      y += joystick.dy;
    }

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /* Circle vs AABB collision resolution */
  function resolveCircleRect(cx, cy, cr, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= cr * cr) return { x: cx, y: cy, hit: false };

    if (distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const overlap = cr - dist;
      return {
        x: cx + (dx / dist) * overlap,
        y: cy + (dy / dist) * overlap,
        hit: true
      };
    }

    // Center inside rectangle fallback
    const left = cx - rect.x;
    const right = (rect.x + rect.w) - cx;
    const top = cy - rect.y;
    const bottom = (rect.y + rect.h) - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return { x: rect.x - cr, y: cy, hit: true };
    if (m === right) return { x: rect.x + rect.w + cr, y: cy, hit: true };
    if (m === top) return { x: cx, y: rect.y - cr, hit: true };
    return { x: cx, y: rect.y + rect.h + cr, hit: true };
  }

  /* Line segment vs AABB intersection for prefect line-of-sight blocking */
  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const checks = [
      [-dx, x1 - rect.x],
      [dx, (rect.x + rect.w) - x1],
      [-dy, y1 - rect.y],
      [dy, (rect.y + rect.h) - y1]
    ];
    for (let i = 0; i < 4; i++) {
      const p = checks[i][0];
      const q = checks[i][1];
      if (Math.abs(p) < 1e-6) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const walls = state.stageDef.layout.walls;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.kind === 'desk') continue;
      if (segmentIntersectsRect(x1, y1, x2, y2, w)) return false;
    }
    return true;
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  /* Patrol helper (ping-pong between (x1,y1) and (x2,y2)) */
  function updatePatrol(entity, dt) {
    if (entity.dist < 2) return;
    const step = (entity.speed * dt) / entity.dist;
    entity.t += step * entity.dir;
    if (entity.t >= 1) {
      entity.t = 1;
      entity.dir = -1;
    } else if (entity.t <= 0) {
      entity.t = 0;
      entity.dir = 1;
    }
    const nx = entity.x1 + (entity.x2 - entity.x1) * entity.t;
    const ny = entity.y1 + (entity.y2 - entity.y1) * entity.t;
    const dx = nx - entity.x;
    const dy = ny - entity.y;
    if (Math.hypot(dx, dy) > 0.01) {
      entity.angle = Math.atan2(dy, dx);
    }
    entity.x = nx;
    entity.y = ny;
  }

  /* Complete Stage or Advance Speedrun Round */
  function handleStageCleared() {
    const def = state.stageDef;
    const remainRatio = state.timeLeft / Math.max(1, state.timeLimit);

    if (state.mode === 'speedrun') {
      const roundBonus = 1000 + Math.round(state.timeLeft * 50) + (state.caughtCount === 0 ? 300 : 0);
      state.speedrunScore += roundBonus;
      const completedRounds = state.speedrunRound;
      if (completedRounds > saveData.speedrunBestRounds) {
        saveData.speedrunBestRounds = completedRounds;
      }
      if (state.speedrunScore > saveData.speedrunBestScore) {
        saveData.speedrunBestScore = state.speedrunScore;
      }
      persistSave(saveData);
      audio.playWin(3);
      spawnParticles(state.player.x, state.player.y, '#ffd15c', 26, 200);

      // Instantly flow into next speedrun round!
      state.speedrunRound += 1;
      const carryBonus = Math.min(6, state.timeLeft * 0.25);
      loadStageEntities(global.generateSpeedrunStage(state.speedrunRound), carryBonus);
      showPhaseBanner(`⚡ ROUND ${completedRounds} 클리어 (+${roundBonus}점)! ROUND ${state.speedrunRound} 돌입!`, 'return-mode', 2.8);
      return;
    }

    // Standard Stage 1~10 Clear
    let stars = 1;
    if (remainRatio >= 0.34 && state.caughtCount <= 1) stars = 3;
    else if (remainRatio >= 0.16) stars = 2;

    const prevStars = saveData.stageStars[def.id] || 0;
    if (stars > prevStars) saveData.stageStars[def.id] = stars;
    const prevBest = saveData.stageBestTime[def.id];
    if (!prevBest || state.elapsed < prevBest) {
      saveData.stageBestTime[def.id] = Number(state.elapsed.toFixed(2));
    }
    if (def.id >= saveData.unlockedStage && def.id < STAGES.length) {
      saveData.unlockedStage = def.id + 1;
    }
    persistSave(saveData);

    state.screen = 'clear';
    audio.playWin(stars);
    spawnParticles(state.player.x, state.player.y, '#ffd15c', 36, 220);

    const isFinal = def.id === STAGES.length;
    clearKicker.textContent = isFinal ? '🎉 전 스테이지 완전 정복!' : '수업 종 전 아슬아슬 세이프!';
    clearTitle.textContent = isFinal ? '전설의 매점왕 등극!' : `STAGE ${def.id} 클리어!`;
    clearStars.innerHTML = [1, 2, 3]
      .map((n) => `<span class="${n <= stars ? 'star-on' : 'star-off'}">★</span>`)
      .join('');

    const comments = {
      3: '실내화에서 불꽃이 튀었습니다! 완벽한 10분 오픈런!',
      2: '안정적으로 간식을 지켜냈습니다! 대시를 더 써서 별 3개에 도전해 보세요!',
      1: '수업 종 직전 극적 세이프! 다음엔 선도부를 더 따돌려 보세요!'
    };
    clearComment.textContent = isFinal
      ? 'Stage 1부터 10까지 모두 돌파했습니다! 1080×1350 매점 스피드런 상장을 저장하고 무한 스피드런에도 도전해 보세요!'
      : comments[stars];

    clearRemain.textContent = formatRecessClock(state.timeLeft, state.timeLimit);
    clearElapsed.textContent = `${state.elapsed.toFixed(2)}초`;
    clearCaught.textContent = `${state.caughtCount}회`;

    if (isFinal) {
      btnNextStage.textContent = '⚡ 무한 스피드런 도전 ▶';
    } else {
      btnNextStage.textContent = `STAGE ${def.id + 1} 도전 ▶`;
    }

    hideAllOverlays();
    overlayClear.classList.remove('hidden');
  }

  /* Time Out / Bell Rang! */
  function handleTimeOut() {
    state.screen = 'fail';
    audio.playBell('end');

    if (state.mode === 'speedrun') {
      const completed = Math.max(0, state.speedrunRound - 1);
      if (completed > saveData.speedrunBestRounds) {
        saveData.speedrunBestRounds = completed;
      }
      if (state.speedrunScore > saveData.speedrunBestScore) {
        saveData.speedrunBestScore = state.speedrunScore;
      }
      persistSave(saveData);

      failKicker.textContent = '⚡ 무한 스피드런 종료!';
      failTitle.textContent = `${completed} 라운드 돌파!`;
      failComment.textContent = completed > 0
        ? `쉬는시간을 ${completed}번이나 버텨냈습니다! 상장을 저장하고 기록을 경신해 보세요.`
        : 'ROUND 1에서 수업 종이 울렸습니다! 대시로 빠르게 매점을 찍고 돌아오세요!';
      failStat1Label.textContent = '완료 라운드';
      failStat1Val.textContent = `${completed} 라운드`;
      failStat2Label.textContent = '최종 점수';
      failStat2Val.textContent = `${state.speedrunScore.toLocaleString('ko-KR')}점`;
      failStat3Label.textContent = '최고 기록';
      failStat3Val.textContent = `${saveData.speedrunBestRounds} 라운드`;
    } else {
      failKicker.textContent = '딩동댕동~ 수업 시작!';
      failTitle.textContent = `STAGE ${state.stageDef.id} 지각!`;
      failComment.textContent = state.phase === 'return'
        ? '간식은 다 샀는데 교실 문 앞에서 수업 종이 울려버렸습니다!'
        : '복도 인파와 선도부에 발목 잡혀 매점 미션을 끝내지 못했습니다.';
      failStat1Label.textContent = '진행 단계';
      failStat1Val.textContent = state.phase === 'return' ? '교실 복귀 중' : '매점 구매 중';
      failStat2Label.textContent = '구매 간식';
      failStat2Val.textContent = `${state.boughtSnacks.size} / ${state.stageDef.requiredSnacks.length}`;
      failStat3Label.textContent = '최고 별';
      const bestS = saveData.stageStars[state.stageDef.id] || 0;
      failStat3Val.textContent = bestS > 0 ? '★'.repeat(bestS) : '미클리어';
    }

    hideAllOverlays();
    overlayFail.classList.remove('hidden');
  }

  /* Update HUD Clock & Dash Indicators */
  function updateHUDTimer() {
    const ratio = state.timeLeft / Math.max(1, state.timeLimit);
    hudTimer.textContent = formatRecessClock(state.timeLeft, state.timeLimit);
    const urgent = ratio <= 0.22;
    hudTimerBox.classList.toggle('urgent', urgent);

    const p = state.player;
    const readyRatio = p.dashCooldown <= 0 ? 1 : Math.max(0, 1 - p.dashCooldown / p.dashMaxCooldown);
    hudDashFill.style.width = `${Math.round(readyRatio * 100)}%`;

    if (touchDashRing) {
      const circ = 238.76;
      touchDashRing.style.strokeDashoffset = String(circ * (1 - readyRatio));
      btnDashTouch.classList.toggle('cooling', readyRatio < 0.99);
    }
  }

  /* Main Simulation Tick */
  function update(dt) {
    if (state.screen !== 'playing') return;

    state.simTime += dt;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    // Urgent tick sound in final 5 real seconds
    const ceilSec = Math.ceil(state.timeLeft);
    if (state.timeLeft > 0 && state.timeLeft <= 5.0 && ceilSec !== state.lastUrgentSec) {
      state.lastUrgentSec = ceilSec;
      audio.playTick(ceilSec <= 3);
    }

    if (state.timeLeft <= 0) {
      updateHUDTimer();
      handleTimeOut();
      return;
    }

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) {
        phaseBanner.classList.add('hidden');
      }
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }

    const p = state.player;
    const def = state.stageDef;

    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.bumpCooldown > 0) p.bumpCooldown = Math.max(0, p.bumpCooldown - dt);
    if (p.slipTimer > 0) p.slipTimer = Math.max(0, p.slipTimer - dt);

    // Player movement
    const mv = getMoveVector();
    const baseSpeed = 248;

    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.vx *= Math.pow(0.05, dt);
      p.vy *= Math.pow(0.05, dt);
    } else if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashSpeed = 500;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;
      p.facing = Math.atan2(p.dashDirY, p.dashDirX);
      p.trail.push({ x: p.x, y: p.y, life: 0.22 });
    } else {
      const targetVx = mv.x * baseSpeed;
      const targetVy = mv.y * baseSpeed;
      if (p.slipTimer > 0) {
        // Slippery wet floor inertia
        const lerp = Math.min(1, dt * 2.4);
        p.vx += (targetVx * 1.15 - p.vx) * lerp;
        p.vy += (targetVy * 1.15 - p.vy) * lerp;
      } else {
        const lerp = Math.min(1, dt * 18);
        p.vx += (targetVx - p.vx) * lerp;
        p.vy += (targetVy - p.vy) * lerp;
      }
      if (Math.hypot(mv.x, mv.y) > 0.1) {
        p.facing = Math.atan2(mv.y, mv.x);
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const speedNow = Math.hypot(p.vx, p.vy);
    if (speedNow > 25) {
      p.stepPhase += dt * (p.dashTimer > 0 ? 22 : 12);
    }

    // Resolve walls/desks/lockers/counters
    for (let i = 0; i < def.layout.walls.length; i++) {
      const res = resolveCircleRect(p.x, p.y, p.r, def.layout.walls[i]);
      if (res.hit) {
        p.x = res.x;
        p.y = res.y;
      }
    }

    // Resolve cleaning buckets (circular obstacles)
    for (let i = 0; i < (def.buckets || []).length; i++) {
      const b = def.buckets[i];
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minD = p.r + b.r;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = b.x + nx * minD;
        p.y = b.y + ny * minD;
        if (p.bumpCooldown <= 0) {
          p.bumpCooldown = 0.55;
          p.vx += nx * 130;
          p.vy += ny * 130;
          audio.playBump();
          spawnPopup(b.x, b.y - 20, '깡! 양동이!', '#b7e3ff');
          spawnParticles(b.x, b.y, '#7ac6f5', 8, 110);
        }
      }
    }

    // Wet mop puddles
    if (p.dashTimer <= 0) {
      for (let i = 0; i < (def.puddles || []).length; i++) {
        const pd = def.puddles[i];
        const nx = (p.x - pd.x) / pd.rx;
        const ny = (p.y - pd.y) / pd.ry;
        if (nx * nx + ny * ny <= 1.0) {
          if (p.slipTimer <= 0.1) {
            audio.playSlip();
            spawnPopup(p.x, p.y - 24, '미끄덩!', '#8ae3ff');
            spawnParticles(p.x, p.y + 8, '#66d1ff', 10, 120);
          }
          p.slipTimer = 0.72;
          break;
        }
      }
    }

    // Update hallway crowds
    for (let i = 0; i < state.crowds.length; i++) {
      const c = state.crowds[i];
      updatePatrol(c, dt);
      if (c.talkCooldown > 0) c.talkCooldown -= dt;

      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      const minD = p.r + c.radius;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = c.x + nx * minD;
        p.y = c.y + ny * minD;
        if (p.bumpCooldown <= 0 && p.dashTimer <= 0) {
          p.bumpCooldown = 0.65;
          p.vx = nx * 185;
          p.vy = ny * 185;
          audio.playBump();
          addShake(4, 0.14);
          if (c.talkCooldown <= 0) {
            c.talkCooldown = 2.0;
            spawnPopup(c.x, c.y - 26, c.quote || '어이쿠!', '#fff6dc');
          }
          spawnParticles((p.x + c.x) / 2, (p.y + c.y) / 2, '#ffd79a', 8, 100);
        }
      }
    }

    // Update moving sweepers
    for (let i = 0; i < state.sweepers.length; i++) {
      const sw = state.sweepers[i];
      updatePatrol(sw, dt);
      const rect = { x: sw.x - sw.w / 2, y: sw.y - sw.h / 2, w: sw.w, h: sw.h };
      const res = resolveCircleRect(p.x, p.y, p.r, rect);
      if (res.hit) {
        p.x = res.x;
        p.y = res.y;
        if (p.invulnTimer <= 0 && p.dashTimer <= 0) {
          p.invulnTimer = 1.0;
          p.slipTimer = 0.7;
          state.timeLeft = Math.max(0.5, state.timeLeft - 1.0);
          audio.playSlip();
          addShake(6, 0.2);
          spawnPopup(sw.x, sw.y - 26, '청소 중 비켜!', '#90e0ef');
          spawnParticles(p.x, p.y, '#7dd3fc', 12, 130);
        }
      }
    }

    // Update rolling carts
    for (let i = 0; i < state.carts.length; i++) {
      const ct = state.carts[i];
      updatePatrol(ct, dt);
      const rect = { x: ct.x - ct.w / 2, y: ct.y - ct.h / 2, w: ct.w, h: ct.h };
      const res = resolveCircleRect(p.x, p.y, p.r, rect);
      if (res.hit) {
        p.x = res.x;
        p.y = res.y;
        if (p.invulnTimer <= 0) {
          p.invulnTimer = 1.15;
          p.stunTimer = 0.32;
          state.timeLeft = Math.max(0.5, state.timeLeft - 1.4);
          audio.playBump();
          addShake(8, 0.24);
          spawnPopup(ct.x, ct.y - 28, '급식 카트 주의! -20초', '#ffadad', 'rgba(130,20,20,0.92)');
          spawnParticles(p.x, p.y, '#ffd166', 14, 150);
        }
      }
    }

    // Update Student Council Prefects & Vision Cone Detection
    for (let i = 0; i < state.prefects.length; i++) {
      const pf = state.prefects[i];
      updatePatrol(pf, dt);
      if (pf.alertTimer > 0) pf.alertTimer = Math.max(0, pf.alertTimer - dt);

      const dx = p.x - pf.x;
      const dy = p.y - pf.y;
      const dist = Math.hypot(dx, dy);

      // Physical body collision
      if (dist < p.r + pf.radius && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = pf.x + nx * (p.r + pf.radius);
        p.y = pf.y + ny * (p.r + pf.radius);
      }

      // Vision cone check
      if (p.invulnTimer <= 0 && dist <= pf.viewDist) {
        const angToPlayer = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(angToPlayer - pf.angle));
        if (diff <= pf.viewAngle && hasLineOfSight(pf.x, pf.y, p.x, p.y)) {
          pf.alertTimer = 1.1;
          state.caughtCount += 1;
          p.stunTimer = 0.52;
          p.invulnTimer = 1.85;
          const penaltyReal = pf.isChief ? 2.4 : 1.8;
          state.timeLeft = Math.max(0.5, state.timeLeft - penaltyReal);
          // Push player slightly away from prefect
          const pushDist = Math.max(1, dist);
          p.vx = (dx / pushDist) * 190;
          p.vy = (dy / pushDist) * 190;

          audio.playWhistle();
          addShake(9, 0.28);
          const msg = pf.isChief ? '선도부장 적발! 복도 정숙!' : '삐익! 복도에서 뛰지 마!';
          spawnPopup(pf.x, pf.y - 30, msg, '#fff3b0', 'rgba(166,24,24,0.95)');
          showPhaseBanner('🚨 선도부 호루라기! 쉬는시간 페널티!', 'danger-mode', 1.8);
          spawnParticles(pf.x, pf.y, '#ff595e', 16, 150);
        }
      }
    }

    // Check Canteen Snack Stations (Phase: BUY)
    if (state.phase === 'buy') {
      const stations = def.layout.stations;
      for (let i = 0; i < stations.length; i++) {
        const st = stations[i];
        if (!def.requiredSnacks.includes(st.snackId)) continue;
        if (state.boughtSnacks.has(st.snackId)) continue;

        const d = Math.hypot(p.x - st.x, p.y - st.y);
        if (d <= st.radius + p.r * 0.55) {
          state.boughtSnacks.add(st.snackId);
          saveData.totalSnacks = (saveData.totalSnacks || 0) + 1;
          persistSave(saveData);

          const info = SNACKS[st.snackId];
          const allDone = def.requiredSnacks.every((id) => state.boughtSnacks.has(id));
          audio.playBuy(allDone);
          spawnParticles(st.x, st.y, info.color, 18, 160);
          spawnPopup(st.x, st.y - 28, `${info.icon} ${info.name} GET!`, '#fff', '#1d6f42');

          if (allDone) {
            state.phase = 'return';
            showPhaseBanner('🎉 간식 구매 완료! 수업 종 치기 전에 교실 내 자리로 복귀!', 'return-mode', 3.4);
          }
          renderChecklistHUD();
        }
      }
    } else if (state.phase === 'return') {
      // Check Classroom Seat Return
      const seat = def.layout.seat;
      const d = Math.hypot(p.x - seat.x, p.y - seat.y);
      if (d <= 44) {
        handleStageCleared();
        return;
      }
    }

    // Update dash trail, particles, popups
    for (let i = p.trail.length - 1; i >= 0; i--) {
      p.trail[i].life -= dt;
      if (p.trail[i].life <= 0) p.trail.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.15, dt);
      pt.vy *= Math.pow(0.15, dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    updateCamera(dt);
    updateHUDTimer();
  }

  /* Camera sizing & smooth tracking */
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(320, Math.floor(rect.width));
    const cssH = Math.max(240, Math.floor(rect.height));
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Zoom scale so mobile shows clear readable sprites and desktop shows generous view
    const map = state.stageDef.layout;
    let scale = Math.min(cssW / map.width, cssH / map.height);
    if (cssW < 820) {
      scale = Math.max(0.74, Math.min(1.05, cssW / 560));
    } else {
      scale = Math.max(0.88, Math.min(1.18, scale * 1.02));
    }
    state.camera.scale = scale;
    state.camera.viewW = cssW / scale;
    state.camera.viewH = cssH / scale;
    centerCameraImmediate();
  }

  function centerCameraImmediate() {
    const map = state.stageDef.layout;
    const cam = state.camera;
    let tx = state.player.x - cam.viewW / 2;
    let ty = state.player.y - cam.viewH / 2;
    if (cam.viewW >= map.width) {
      tx = -(cam.viewW - map.width) / 2;
    } else {
      tx = Math.max(0, Math.min(map.width - cam.viewW, tx));
    }
    if (cam.viewH >= map.height) {
      ty = -(cam.viewH - map.height) / 2;
    } else {
      ty = Math.max(0, Math.min(map.height - cam.viewH, ty));
    }
    cam.x = tx;
    cam.y = ty;
  }

  function updateCamera(dt) {
    const map = state.stageDef.layout;
    const cam = state.camera;
    let tx = state.player.x - cam.viewW / 2;
    let ty = state.player.y - cam.viewH / 2;
    if (cam.viewW >= map.width) {
      tx = -(cam.viewW - map.width) / 2;
    } else {
      tx = Math.max(0, Math.min(map.width - cam.viewW, tx));
    }
    if (cam.viewH >= map.height) {
      ty = -(cam.viewH - map.height) / 2;
    } else {
      ty = Math.max(0, Math.min(map.height - cam.viewH, ty));
    }
    const lerp = Math.min(1, dt * 8.5);
    cam.x += (tx - cam.x) * lerp;
    cam.y += (ty - cam.y) * lerp;
  }

  /* ==================== RENDERER ==================== */
  function drawRoundRect(x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.arcTo(x + w, y, x + w, y + h, cr);
    ctx.arcTo(x + w, y + h, x, y + h, cr);
    ctx.arcTo(x, y + h, x, y, cr);
    ctx.arcTo(x, y, x + w, y, cr);
    ctx.closePath();
  }

  function drawSnackIconMini(id, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (id === 'pizza') {
      ctx.fillStyle = '#e89d42';
      ctx.strokeStyle = '#3b2412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d94528';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(-3, -2, 2, 0, Math.PI * 2);
      ctx.arc(4, 1, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'choco') {
      ctx.fillStyle = '#734227';
      ctx.strokeStyle = '#2d1a0f';
      ctx.lineWidth = 2;
      drawRoundRect(-9, -8, 18, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8f0df';
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(-5, -14);
      ctx.lineTo(5, -14);
      ctx.lineTo(9, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8f0df';
      ctx.fillRect(-8, -1, 16, 6);
    } else {
      ctx.rotate(-0.55);
      ctx.strokeStyle = '#b98952';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 16);
      ctx.stroke();
      [-9, -2, 5, 11].forEach((yy) => {
        ctx.fillStyle = '#d93424';
        ctx.strokeStyle = '#4a120b';
        ctx.lineWidth = 1.5;
        drawRoundRect(-6, yy - 2.6, 12, 5.2, 2.4);
        ctx.fill();
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawWorldFloor(map) {
    const { width, height, classX, canteenX } = map;

    // 1. Classroom warm wood flooring
    ctx.fillStyle = '#deb780';
    ctx.fillRect(18, 18, classX - 18, height - 36);
    ctx.strokeStyle = 'rgba(130, 82, 36, 0.18)';
    ctx.lineWidth = 1;
    for (let y = 36; y < height - 18; y += 22) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(classX, y);
      ctx.stroke();
    }

    // Chalkboard at top of classroom
    ctx.fillStyle = '#1f4d36';
    ctx.strokeStyle = '#7e5229';
    ctx.lineWidth = 4;
    drawRoundRect(42, 24, 198, 34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0efe2';
    ctx.font = '700 12px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('교실 · 쉬는시간 10분', 141, 41);

    // 2. Corridor terrazzo tiles
    ctx.fillStyle = '#f1eadb';
    ctx.fillRect(classX + 16, 18, canteenX - (classX + 16), height - 36);

    ctx.strokeStyle = 'rgba(140, 125, 102, 0.16)';
    ctx.lineWidth = 1;
    const tile = 44;
    for (let x = classX + 16; x < canteenX; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, height - 18);
      ctx.stroke();
    }
    for (let y = 18; y < height - 18; y += tile) {
      ctx.beginPath();
      ctx.moveTo(classX + 16, y);
      ctx.lineTo(canteenX, y);
      ctx.stroke();
    }

    // Sunlight window patches along top corridor
    ctx.fillStyle = 'rgba(255, 247, 210, 0.42)';
    for (let wx = classX + 60; wx < canteenX - 90; wx += 170) {
      ctx.beginPath();
      ctx.moveTo(wx, 18);
      ctx.lineTo(wx + 95, 18);
      ctx.lineTo(wx + 125, 92);
      ctx.lineTo(wx + 30, 92);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle corridor center guide stripe & floor stamp
    ctx.fillStyle = 'rgba(176, 155, 124, 0.25)';
    ctx.font = '800 18px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('복 도  정 숙   ·   매 점  방 향 ▶', (classX + canteenX) / 2, height - 42);

    // 3. School Canteen checkered warm tile floor
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(canteenX, 18, width - 18 - canteenX, height - 36);
    const cTile = 32;
    ctx.fillStyle = 'rgba(224, 148, 66, 0.14)';
    for (let x = canteenX; x < width - 18; x += cTile) {
      for (let y = 18; y < height - 18; y += cTile) {
        if (((Math.floor(x / cTile) + Math.floor(y / cTile)) % 2) === 0) {
          ctx.fillRect(x, y, Math.min(cTile, width - 18 - x), Math.min(cTile, height - 18 - y));
        }
      }
    }

    // Canteen striped awning banner along top of canteen zone
    const awW = width - 18 - canteenX;
    const stripeW = 22;
    for (let sx = 0; sx < awW; sx += stripeW) {
      ctx.fillStyle = (Math.floor(sx / stripeW) % 2 === 0) ? '#d94136' : '#fffaf0';
      ctx.fillRect(canteenX + sx, 18, Math.min(stripeW, awW - sx), 36);
    }
    ctx.strokeStyle = '#241d19';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(canteenX, 18, awW, 36);

    // Canteen Signboard
    ctx.fillStyle = '#241d19';
    drawRoundRect(canteenX + awW / 2 - 64, 24, 128, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd95a';
    ctx.font = '900 14px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ 학교 매점 ★', canteenX + awW / 2, 36);

    // Door threshold markers (앞문 / 뒷문) — bright wooden sills so doorways pop clearly
    ctx.fillStyle = '#e7cf9d';
    ctx.fillRect(classX, 150, 16, 98);
    ctx.fillRect(classX, height - 165, 16, 98);
    ctx.strokeStyle = 'rgba(130, 88, 42, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(classX, 150, 16, 98);
    ctx.strokeRect(classX, height - 165, 16, 98);

    ctx.fillStyle = '#6c4922';
    ctx.font = '800 11px "Noto Sans CJK KR", sans-serif';
    ctx.save();
    ctx.translate(classX + 8, 199);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('앞문', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(classX + 8, height - 116);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('뒷문', 0, 0);
    ctx.restore();
  }

  function drawWallsAndFurniture(map) {
    map.walls.forEach((w) => {
      if (w.kind === 'outer' || w.kind === 'wall') {
        ctx.fillStyle = '#3b4a43';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#1e2824';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      } else if (w.kind === 'desk') {
        // Classroom student desk
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        drawRoundRect(w.x + 3, w.y + 4, w.w, w.h, 5);
        ctx.fill();

        ctx.fillStyle = '#c88c4d';
        ctx.strokeStyle = '#5a3818';
        ctx.lineWidth = 2;
        drawRoundRect(w.x, w.y, w.w, w.h, 5);
        ctx.fill();
        ctx.stroke();

        // Little notebook on desk
        ctx.fillStyle = '#f9f5eb';
        ctx.fillRect(w.x + 10, w.y + 8, 16, 12);
        ctx.fillStyle = '#5280b8';
        ctx.fillRect(w.x + 32, w.y + 12, 12, 16);
      } else if (w.kind === 'locker') {
        // School hallway locker block
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        drawRoundRect(w.x + 4, w.y + 5, w.w, w.h, 6);
        ctx.fill();

        ctx.fillStyle = '#5f8776';
        ctx.strokeStyle = '#253c32';
        ctx.lineWidth = 2.5;
        drawRoundRect(w.x, w.y, w.w, w.h, 6);
        ctx.fill();
        ctx.stroke();

        // Locker divider seams
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        if (w.w >= w.h) {
          for (let lx = w.x + 32; lx < w.x + w.w - 10; lx += 32) {
            ctx.beginPath();
            ctx.moveTo(lx, w.y + 4);
            ctx.lineTo(lx, w.y + w.h - 4);
            ctx.stroke();
          }
        } else {
          for (let ly = w.y + 32; ly < w.y + w.h - 10; ly += 32) {
            ctx.beginPath();
            ctx.moveTo(w.x + 4, ly);
            ctx.lineTo(w.x + w.w - 4, ly);
            ctx.stroke();
          }
        }
      } else if (w.kind === 'counter') {
        // Canteen counter
        ctx.fillStyle = '#b9773b';
        ctx.strokeStyle = '#472a12';
        ctx.lineWidth = 3;
        drawRoundRect(w.x, w.y, w.w, w.h, 8);
        ctx.fill();
        ctx.stroke();

        // Warm glass display edge
        ctx.fillStyle = '#f6d899';
        ctx.fillRect(w.x + 6, w.y + 10, 14, w.h - 20);

        // Friendly Canteen Aunty behind counter!
        const ay = w.y + w.h / 2;
        const ax = w.x + w.w - 24;
        ctx.fillStyle = '#d94d43'; // Red apron
        ctx.beginPath();
        ctx.arc(ax, ay, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffdcb8'; // Face
        ctx.beginPath();
        ctx.arc(ax - 3, ay, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b2b26'; // Perm hair bun
        ctx.beginPath();
        ctx.arc(ax + 5, ay, 10, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.fill();
      }
    });

    // Player's Own Seat ("내 자리")
    const seat = map.seat;
    const isReturn = state.phase === 'return';
    const pulse = 0.5 + 0.5 * Math.sin(state.simTime * 7);

    if (isReturn) {
      ctx.save();
      ctx.fillStyle = `rgba(45, 175, 100, ${0.2 + pulse * 0.22})`;
      ctx.strokeStyle = '#22a85f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(seat.x, seat.y, 40 + pulse * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = isReturn ? '#ffd95a' : '#e6b86a';
    ctx.strokeStyle = isReturn ? '#1a7040' : '#5a3818';
    ctx.lineWidth = isReturn ? 3 : 2;
    drawRoundRect(seat.rx, seat.ry, seat.w, seat.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#241d19';
    ctx.font = '900 12px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('내 자리', seat.x, seat.y);
  }

  function drawSnackStations(def) {
    const pulse = 0.5 + 0.5 * Math.sin(state.simTime * 6.5);
    def.layout.stations.forEach((st) => {
      const required = def.requiredSnacks.includes(st.snackId);
      const bought = state.boughtSnacks.has(st.snackId);
      const info = SNACKS[st.snackId];

      ctx.save();
      if (required && !bought) {
        // Active glowing pickup halo
        ctx.fillStyle = 'rgba(255, 209, 92, 0.25)';
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 32 + pulse * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (bought) {
        ctx.fillStyle = 'rgba(45, 157, 97, 0.2)';
        ctx.strokeStyle = '#2d9d61';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.35;
      }

      // White plate / coaster
      ctx.fillStyle = bought ? '#dcf7e6' : '#fffdf7';
      ctx.strokeStyle = '#2b231d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(st.x, st.y, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (bought) {
        ctx.fillStyle = '#1f7a47';
        ctx.font = '900 22px "Noto Sans CJK KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', st.x, st.y + 1);
      } else {
        drawSnackIconMini(st.snackId, st.x, st.y, 1.05);
      }

      // Label tag
      ctx.fillStyle = bought ? '#1f7a47' : '#241d19';
      drawRoundRect(st.x - 36, st.y + 26, 72, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#fff9eb';
      ctx.font = '800 11.5px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bought ? '구매완료' : info.name, st.x, st.y + 36);
      ctx.restore();
    });
  }

  function drawCleaningHazards(def) {
    // Water puddles
    (def.puddles || []).forEach((pd) => {
      ctx.save();
      ctx.fillStyle = 'rgba(72, 184, 235, 0.45)';
      ctx.strokeStyle = 'rgba(45, 139, 194, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(pd.x, pd.y, pd.rx, pd.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy water highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(pd.x - pd.rx * 0.28, pd.y - pd.ry * 0.25, pd.rx * 0.28, pd.ry * 0.18, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Little yellow wet-floor triangle sign
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#241d19';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pd.x + pd.rx - 14, pd.y - 12);
      ctx.lineTo(pd.x + pd.rx - 4, pd.y + 6);
      ctx.lineTo(pd.x + pd.rx - 24, pd.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Cleaning buckets + mop handle
    (def.buckets || []).forEach((b) => {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.arc(b.x + 2, b.y + 3, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3b82c4';
      ctx.strokeStyle = '#1b3d61';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8ad8ff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Wooden mop stick leaning out
      ctx.strokeStyle = '#b98242';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + 18, b.y - 18);
      ctx.stroke();
      ctx.restore();
    });

    // Moving sweepers
    state.sweepers.forEach((sw) => {
      ctx.save();
      ctx.translate(sw.x, sw.y);
      // Wide mop head
      ctx.fillStyle = '#5bb8e8';
      ctx.strokeStyle = '#1d4d6b';
      ctx.lineWidth = 2;
      drawRoundRect(-sw.w / 2, -sw.h / 2, sw.w, 12, 4);
      ctx.fill();
      ctx.stroke();
      // Student pushing mop
      ctx.fillStyle = '#4e6f5e';
      ctx.strokeStyle = '#221d1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a221d';
      ctx.beginPath();
      ctx.arc(0, 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Rolling milk/supply carts
    state.carts.forEach((ct) => {
      ctx.save();
      ctx.translate(ct.x, ct.y);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      drawRoundRect(-ct.w / 2 + 3, -ct.h / 2 + 4, ct.w, ct.h, 6);
      ctx.fill();

      ctx.fillStyle = '#cfd8dc';
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 2.5;
      drawRoundRect(-ct.w / 2, -ct.h / 2, ct.w, ct.h, 6);
      ctx.fill();
      ctx.stroke();

      // Milk crates on cart
      ctx.fillStyle = '#e55934';
      ctx.fillRect(-ct.w / 2 + 6, -ct.h / 2 + 5, 19, ct.h - 10);
      ctx.fillStyle = '#f4b731';
      ctx.fillRect(3, -ct.h / 2 + 5, 19, ct.h - 10);

      // Warning badge
      ctx.fillStyle = '#241d19';
      ctx.font = '900 10px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('카트', 0, 0);
      ctx.restore();
    });
  }

  function drawCrowds() {
    state.crowds.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 7, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Uniform shoulders
      ctx.fillStyle = c.shirt;
      ctx.strokeStyle = '#1f1a17';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head & hair
      ctx.fillStyle = '#ffe0bd';
      ctx.beginPath();
      ctx.arc(Math.cos(c.angle) * 3, Math.sin(c.angle) * 3, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.arc(-Math.cos(c.angle) * 1.5, -Math.sin(c.angle) * 1.5, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawPrefects() {
    state.prefects.forEach((pf) => {
      // Draw vision cone (raycast clipped slightly in 16 slices so lockers visibly block sight!)
      ctx.save();
      const slices = 18;
      ctx.beginPath();
      ctx.moveTo(pf.x, pf.y);
      for (let i = 0; i <= slices; i++) {
        const a = pf.angle - pf.viewAngle + (2 * pf.viewAngle * i) / slices;
        let maxR = pf.viewDist;
        // Quick binary step raycast for visual shadow behind lockers
        const steps = 6;
        let lo = 0;
        let hi = pf.viewDist;
        const endX = pf.x + Math.cos(a) * pf.viewDist;
        const endY = pf.y + Math.sin(a) * pf.viewDist;
        if (!hasLineOfSight(pf.x, pf.y, endX, endY)) {
          for (let s = 0; s < steps; s++) {
            const mid = (lo + hi) * 0.5;
            if (hasLineOfSight(pf.x, pf.y, pf.x + Math.cos(a) * mid, pf.y + Math.sin(a) * mid)) {
              lo = mid;
            } else {
              hi = mid;
            }
          }
          maxR = lo;
        }
        ctx.lineTo(pf.x + Math.cos(a) * maxR, pf.y + Math.sin(a) * maxR);
      }
      ctx.closePath();

      const alert = pf.alertTimer > 0;
      const coneGrad = ctx.createRadialGradient(pf.x, pf.y, 10, pf.x, pf.y, pf.viewDist);
      if (alert) {
        coneGrad.addColorStop(0, 'rgba(235, 45, 45, 0.55)');
        coneGrad.addColorStop(1, 'rgba(235, 45, 45, 0.08)');
      } else {
        coneGrad.addColorStop(0, pf.isChief ? 'rgba(224, 65, 45, 0.40)' : 'rgba(244, 183, 49, 0.38)');
        coneGrad.addColorStop(1, 'rgba(244, 183, 49, 0.05)');
      }
      ctx.fillStyle = coneGrad;
      ctx.fill();
      ctx.strokeStyle = alert ? 'rgba(220,38,38,0.75)' : 'rgba(217, 130, 20, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      // Prefect character sprite
      ctx.save();
      ctx.translate(pf.x, pf.y);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark uniform coat
      ctx.fillStyle = pf.isChief ? '#1b1b26' : '#263242';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, pf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic Red Armband ("선도")
      ctx.fillStyle = '#e03131';
      ctx.fillRect(-14, -4, 9, 8);

      // Head
      ctx.fillStyle = '#ffdcb8';
      ctx.beginPath();
      ctx.arc(Math.cos(pf.angle) * 4, Math.sin(pf.angle) * 4, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pf.isChief ? '#c9942a' : '#1b1a1c';
      ctx.beginPath();
      ctx.arc(-Math.cos(pf.angle) * 1, -Math.sin(pf.angle) * 1, 9, 0, Math.PI * 2);
      ctx.fill();

      // Floating tag
      ctx.fillStyle = pf.isChief ? '#b81d1d' : '#d93829';
      drawRoundRect(-22, -31, 44, 15, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 10px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pf.isChief ? '선도부장' : '선도부', 0, -23.5);
      ctx.restore();
    });
  }

  function drawPlayer() {
    const p = state.player;

    // Dash afterimages
    p.trail.forEach((tr) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, tr.life * 2.1);
      ctx.fillStyle = '#ffd15c';
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, p.r - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Direction guide arrow pointing to next snack or classroom desk!
    let target = null;
    if (state.phase === 'return') {
      target = state.stageDef.layout.seat;
    } else {
      let bestDist = Infinity;
      state.stageDef.layout.stations.forEach((st) => {
        if (!state.stageDef.requiredSnacks.includes(st.snackId)) return;
        if (state.boughtSnacks.has(st.snackId)) return;
        const d = Math.hypot(st.x - p.x, st.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          target = st;
        }
      });
    }

    if (target) {
      const ang = Math.atan2(target.y - p.y, target.x - p.x);
      const dist = Math.hypot(target.x - p.x, target.y - p.y);
      if (dist > 54) {
        ctx.save();
        ctx.translate(p.x + Math.cos(ang) * 32, p.y + Math.sin(ang) * 32);
        ctx.rotate(ang);
        ctx.fillStyle = state.phase === 'return' ? '#2ad174' : '#ffae2b';
        ctx.strokeStyle = '#1f1916';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -6.5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Invulnerability blink
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
    } else {
      ctx.save();
    }

    ctx.translate(p.x, p.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 9, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated white indoor slippers (실내화)
    const swing = Math.sin(p.stepPhase) * 5;
    ctx.save();
    ctx.rotate(p.facing);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#241d19';
    ctx.lineWidth = 1.8;
    drawRoundRect(-4 + swing, -12, 10, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
    drawRoundRect(-4 - swing, 6.5, 10, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // School backpack on back
    ctx.fillStyle = '#e05a3a';
    ctx.strokeStyle = '#241d19';
    ctx.lineWidth = 2;
    drawRoundRect(-16, -9, 9, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Navy school blazer torso
    ctx.fillStyle = '#223859';
    ctx.beginPath();
    ctx.arc(0, 0, p.r - 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White collar V
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(3, -5);
    ctx.lineTo(10, 0);
    ctx.lineTo(3, 5);
    ctx.closePath();
    ctx.fill();

    // Head & hair
    ctx.fillStyle = '#ffe0bd';
    ctx.beginPath();
    ctx.arc(3.5, 0, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241d19';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#241c18';
    ctx.beginPath();
    ctx.arc(1.5, 0, 9, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();

    // Energetic eyes
    ctx.fillStyle = '#1b1614';
    ctx.beginPath();
    ctx.arc(8, -3, 1.5, 0, Math.PI * 2);
    ctx.arc(8, 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Carried snack badges hovering nicely above head
    const carried = Array.from(state.boughtSnacks);
    if (carried.length > 0) {
      carried.forEach((id, idx) => {
        const ox = (idx - (carried.length - 1) / 2) * 18;
        drawSnackIconMini(id, ox, -25, 0.56);
      });
    }

    // Slipping / stunned indicator
    if (p.stunTimer > 0) {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = '900 15px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💫', 0, -24);
    } else if (p.slipTimer > 0) {
      ctx.fillStyle = '#4cc9f0';
      ctx.font = '900 14px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💧', 0, -24);
    }

    ctx.restore();
  }

  function drawParticlesAndPopups() {
    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    state.popups.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 2.2);
      ctx.font = '800 13px "Noto Sans CJK KR", sans-serif';
      const w = ctx.measureText(pop.text).width + 16;
      ctx.fillStyle = pop.bg;
      drawRoundRect(pop.x - w / 2, pop.y - 12, w, 24, 999);
      ctx.fill();
      ctx.fillStyle = pop.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  }

  function render() {
    const cssW = canvas.parentElement.clientWidth || 960;
    const cssH = canvas.parentElement.clientHeight || 600;

    ctx.fillStyle = '#172b21';
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.save();
    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * state.shakePower;
      shakeY = (Math.random() - 0.5) * 2 * state.shakePower;
    }

    ctx.scale(state.camera.scale, state.camera.scale);
    ctx.translate(-state.camera.x + shakeX, -state.camera.y + shakeY);

    const def = state.stageDef;
    drawWorldFloor(def.layout);
    drawCleaningHazards(def);
    drawWallsAndFurniture(def.layout);
    drawSnackStations(def);
    drawPrefects();
    drawCrowds();
    drawPlayer();
    drawParticlesAndPopups();

    ctx.restore();

    // Urgent final-seconds crimson edge pulse
    if (state.screen === 'playing' && state.timeLeft / Math.max(1, state.timeLimit) <= 0.22) {
      const pulse = 0.08 + 0.08 * Math.sin(state.simTime * 10);
      ctx.save();
      ctx.strokeStyle = `rgba(235, 50, 50, ${pulse + 0.14})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, cssW, cssH);
      ctx.restore();
    }
  }

  /* Main RAF Loop with fixed-substep accumulator & throttled-tab fallback */
  let lastTs = performance.now();
  function tickFrame(ts) {
    const rawDt = Math.min(0.25, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const step = 1 / 60;
    let rem = rawDt;
    while (rem > 0.0005) {
      const dt = Math.min(step, rem);
      update(dt);
      rem -= dt;
    }
    render();
  }
  function loop(ts) {
    tickFrame(ts);
    requestAnimationFrame(loop);
  }
  setInterval(() => {
    const now = performance.now();
    if (!document.hidden && now - lastTs >= 48) {
      tickFrame(now);
    }
  }, 33);

  /* ==================== CERTIFICATE MODAL ==================== */
  function openCertificateModal(fromScreen) {
    state.certReturnOverlay = fromScreen;
    certNameInput.value = saveData.playerName || '매점 오픈런 장인';
    refreshCertificatePreview();
    overlayCert.classList.remove('hidden');
  }

  function refreshCertificatePreview() {
    const summary = getStatsSummary();
    saveData.playerName = certNameInput.value.trim() || '매점 오픈런 장인';
    persistSave(saveData);
    global.renderAwardCertificate(certCanvas, {
      playerName: saveData.playerName,
      ...summary
    });
  }

  /* ==================== EVENT BINDINGS ==================== */
  window.addEventListener('keydown', (e) => {
    if (document.activeElement === certNameInput) return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    keys[code] = true;

    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (state.screen === 'playing') triggerDash();
    } else if (code === 'KeyR') {
      if (state.screen === 'playing' || state.screen === 'clear' || state.screen === 'fail' || state.screen === 'paused') {
        audio.playClick();
        restartCurrent();
      }
    } else if (code === 'KeyM') {
      audio.toggleMute();
      syncMuteUI();
    } else if (code === 'Escape' || code === 'KeyP') {
      if (state.screen === 'playing') {
        openPauseMenu();
      } else if (state.screen === 'paused') {
        resumeGame();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('blur', () => {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  });

  /* Mobile Virtual Joystick (Pointer Events) */
  const maxStickDist = 36;
  function updateStick(clientX, clientY) {
    const dx = clientX - joystick.originX;
    const dy = clientY - joystick.originY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxStickDist, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 2 ? Math.sin(ang) * clamped : 0;
    joystickKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    joystick.dx = kx / maxStickDist;
    joystick.dy = ky / maxStickDist;
  }

  joystickZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const rect = joystickZone.getBoundingClientRect();
    joystick.active = true;
    joystick.pointerId = e.pointerId;
    joystick.originX = rect.left + rect.width / 2;
    joystick.originY = rect.top + rect.height / 2;
    joystickZone.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  });

  joystickZone.addEventListener('pointermove', (e) => {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  });

  function endStick(e) {
    if (!joystick.active || (e && e.pointerId !== joystick.pointerId)) return;
    joystick.active = false;
    joystick.pointerId = null;
    joystick.dx = 0;
    joystick.dy = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  }
  joystickZone.addEventListener('pointerup', endStick);
  joystickZone.addEventListener('pointercancel', endStick);

  btnDashTouch.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btnDashTouch.classList.add('pressed');
    triggerDash();
  });
  btnDashTouch.addEventListener('pointerup', () => btnDashTouch.classList.remove('pressed'));
  btnDashTouch.addEventListener('pointercancel', () => btnDashTouch.classList.remove('pressed'));

  /* HUD & Modal Buttons */
  function openPauseMenu() {
    if (state.screen !== 'playing') return;
    state.screen = 'paused';
    pauseStageName.textContent = state.stageDef.title;
    overlayPause.classList.remove('hidden');
  }

  function resumeGame() {
    if (state.screen !== 'paused') return;
    overlayPause.classList.add('hidden');
    state.screen = 'playing';
  }

  btnRetryHud.addEventListener('click', () => {
    audio.playClick();
    if (state.screen === 'title') {
      startStage(Math.min(STAGES.length - 1, saveData.unlockedStage - 1));
    } else {
      restartCurrent();
    }
  });

  btnMute.addEventListener('click', () => {
    audio.toggleMute();
    syncMuteUI();
    if (!audio.muted) audio.playClick();
  });

  btnMenu.addEventListener('click', () => {
    audio.playClick();
    if (state.screen === 'playing') openPauseMenu();
    else if (state.screen === 'paused') resumeGame();
    else showTitleOverlay();
  });

  btnPlayMain.addEventListener('click', () => {
    audio.playClick();
    startStage(Math.min(STAGES.length - 1, saveData.unlockedStage - 1));
  });

  btnPlaySpeedrun.addEventListener('click', () => {
    audio.playClick();
    startSpeedrun();
  });

  btnOpenCert.addEventListener('click', () => {
    audio.playClick();
    openCertificateModal('title');
  });

  btnNextStage.addEventListener('click', () => {
    audio.playClick();
    if (state.stageDef.id >= STAGES.length) {
      startSpeedrun();
    } else {
      startStage(state.stageIndex + 1);
    }
  });

  btnClearRetry.addEventListener('click', () => { audio.playClick(); restartCurrent(); });
  btnClearCert.addEventListener('click', () => { audio.playClick(); openCertificateModal('clear'); });
  btnClearMenu.addEventListener('click', () => { audio.playClick(); showTitleOverlay(); });

  btnFailRetry.addEventListener('click', () => { audio.playClick(); restartCurrent(); });
  btnFailCert.addEventListener('click', () => { audio.playClick(); openCertificateModal('fail'); });
  btnFailMenu.addEventListener('click', () => { audio.playClick(); showTitleOverlay(); });

  btnResume.addEventListener('click', () => { audio.playClick(); resumeGame(); });
  btnPauseRetry.addEventListener('click', () => { audio.playClick(); restartCurrent(); });
  btnPauseCert.addEventListener('click', () => { audio.playClick(); openCertificateModal('paused'); });
  btnPauseTitle.addEventListener('click', () => { audio.playClick(); showTitleOverlay(); });

  certNameInput.addEventListener('input', refreshCertificatePreview);
  btnCertDownload.addEventListener('click', () => {
    audio.playClick();
    refreshCertificatePreview();
    global.downloadAwardCertificate(certCanvas, 'school-canteen-award-1080x1350.png');
  });
  btnCertClose.addEventListener('click', () => {
    audio.playClick();
    overlayCert.classList.add('hidden');
  });

  window.addEventListener('resize', () => {
    updateTouchVisibility();
    resizeCanvas();
  });

  /* Read-only state inspector for QA verification */
  global.__SCHOOL_CANTEEN__ = {
    getState: () => ({
      screen: state.screen,
      mode: state.mode,
      stageId: state.stageDef.id,
      speedrunRound: state.speedrunRound,
      speedrunScore: state.speedrunScore,
      phase: state.phase,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      timeLimit: state.timeLimit,
      boughtSnacks: Array.from(state.boughtSnacks),
      requiredSnacks: state.stageDef.requiredSnacks.slice(),
      player: { x: Math.round(state.player.x), y: Math.round(state.player.y), dashCooldown: Number(state.player.dashCooldown.toFixed(2)) },
      seat: { x: Math.round(state.stageDef.layout.seat.x), y: Math.round(state.stageDef.layout.seat.y) },
      stations: state.stageDef.layout.stations.map((s) => ({ snackId: s.snackId, x: s.x, y: s.y })),
      walls: state.stageDef.layout.walls,
      save: Object.assign({}, saveData, { stageStars: Object.assign({}, saveData.stageStars) }),
      muted: audio.muted
    })
  };

  /* Boot */
  syncMuteUI();
  updateTouchVisibility();
  loadStageEntities(STAGES[0], 0);
  resizeCanvas();
  showTitleOverlay();
  requestAnimationFrame(loop);
})(window);
