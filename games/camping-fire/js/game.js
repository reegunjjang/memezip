/* Core Game Loop, Simulation, Controls & UI State Machine */
(function () {
  const { FOODS, STAGES, getRank } = window.CAMP_DATA;
  const STORAGE = window.CAMP_STORAGE;
  const AUDIO = window.CAMP_AUDIO;
  const RENDERER = window.CAMP_RENDERER;
  const CERT = window.CAMP_CERT;

  // DOM References
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const els = {
    btnHomeLogo: document.getElementById('btn-home-logo'),
    headerStagePill: document.getElementById('header-stage-pill'),
    btnCertTop: document.getElementById('btn-cert-top'),
    btnMute: document.getElementById('btn-mute'),
    muteIcon: document.getElementById('mute-icon'),
    btnPause: document.getElementById('btn-pause'),

    screenHome: document.getElementById('screen-home'),
    homeTotalStars: document.getElementById('home-total-stars'),
    homeRankTitle: document.getElementById('home-rank-title'),
    homeEndlessBest: document.getElementById('home-endless-best'),
    btnPlayNext: document.getElementById('btn-play-next'),
    btnPlayEndless: document.getElementById('btn-play-endless'),
    btnOpenCertHome: document.getElementById('btn-open-cert-home'),
    stageGrid: document.getElementById('stage-grid'),

    gameHud: document.getElementById('game-hud'),
    hudClockLabel: document.getElementById('hud-clock-label'),
    hudClockSub: document.getElementById('hud-clock-sub'),
    hudTimeFill: document.getElementById('hud-time-fill'),
    hudTempVal: document.getElementById('hud-temp-val'),
    hudTempFill: document.getElementById('hud-temp-fill'),
    hudTempMarker: document.getElementById('hud-temp-marker'),
    hudTempStatus: document.getElementById('hud-temp-status'),
    hudGoalTitle: document.getElementById('hud-goal-title'),
    hudScoreVal: document.getElementById('hud-score-val'),
    hudQuotaChips: document.getElementById('hud-quota-chips'),
    hudAlertBanner: document.getElementById('hud-alert-banner'),
    hudAlertIcon: document.getElementById('hud-alert-icon'),
    hudAlertText: document.getElementById('hud-alert-text'),
    hudComboBadge: document.getElementById('hud-combo-badge'),
    hudTipPill: document.getElementById('hud-tip-pill'),

    actionDock: document.getElementById('action-dock'),
    btnWood: document.getElementById('btn-wood'),
    btnFan: document.getElementById('btn-fan'),
    btnTarp: document.getElementById('btn-tarp'),
    tarpBtnLabel: document.getElementById('tarp-btn-label'),
    tarpBtnSub: document.getElementById('tarp-btn-sub'),

    modalPause: document.getElementById('modal-pause'),
    pauseSubtitle: document.getElementById('pause-subtitle'),
    btnResume: document.getElementById('btn-resume'),
    btnRetryPause: document.getElementById('btn-retry-pause'),
    btnQuitPause: document.getElementById('btn-quit-pause'),

    modalResult: document.getElementById('modal-result'),
    resultBadge: document.getElementById('result-badge'),
    resultTitle: document.getElementById('result-title'),
    resultReason: document.getElementById('result-reason'),
    resultStars: document.getElementById('result-stars'),
    resScore: document.getElementById('res-score'),
    resGolden: document.getElementById('res-golden'),
    resBurnt: document.getElementById('res-burnt'),
    resCombo: document.getElementById('res-combo'),
    btnNextStage: document.getElementById('btn-next-stage'),
    btnRetryResult: document.getElementById('btn-retry-result'),
    btnCertResult: document.getElementById('btn-cert-result'),
    btnHomeResult: document.getElementById('btn-home-result'),

    modalCert: document.getElementById('modal-cert'),
    btnCloseCert: document.getElementById('btn-close-cert'),
    certNameInput: document.getElementById('cert-name-input'),
    certPreviewImg: document.getElementById('cert-preview-img'),
    btnDownloadCert: document.getElementById('btn-download-cert')
  };

  let saveData = STORAGE.load();
  AUDIO.setMuted(saveData.muted);

  // Runtime Game State
  const state = {
    mode: 'home',        // 'home' | 'campaign' | 'endless'
    playing: false,
    paused: false,
    stageId: 1,
    stage: STAGES[0],
    clock: 0,            // continuous visual animation clock
    elapsed: 0,          // gameplay elapsed seconds
    dawnProgress: 0,     // 0..1 night-to-dawn progress

    fireTemp: 62,        // 0..100 (sweet zone 42..82, overheat > 84, dead <= 0)
    fuel: 72,            // 0..100 wood logs reserve
    tarpUp: false,
    tarpAnim: 0,         // 0..1 smooth animation
    smokeLevel: 0,       // 0..1 rises if tarp is left up in clear sky

    rainLevel: 0,        // 0..1.6
    rainWarning: false,
    gustStrength: 0,
    lightningFlash: 0,
    lastRainAlertIdx: -1,

    // Endless mode dynamic weather generator
    endlessNextRain: 14,
    endlessRainEnd: 0,
    endlessRainIntensity: 1.0,
    endlessNextGust: 22,
    endlessGustEnd: 0,

    // Animations & Cooldowns
    woodCooldown: 0,
    fanCooldown: 0,
    woodAnim: 0,
    fanAnim: 0,

    // Grill slots & BBQ scoring
    slotCount: 2,
    grillSlots: [],      // { foodId, progress, burnt, alertedGolden, clearTimer }
    quotaDone: {},       // { marshmallow: 0, ... }
    suggestedFoodId: 'marshmallow',
    score: 0,
    goldenCount: 0,
    burntCount: 0,
    combo: 0,
    maxCombo: 0,
    sweetTimeAcc: 0,

    // Visual effects
    particles: [],
    rainDrops: [],
    floats: [],
    lastLayout: null,
    showDemoGrill: false
  };

  // Pre-seed raindrops pool
  for (let i = 0; i < 110; i++) {
    state.rainDrops.push({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      len: 14 + Math.random() * 14,
      vy: 640 + Math.random() * 260,
      vx: 110 + Math.random() * 60
    });
  }

  // Canvas high-DPI resizing
  let viewW = 900;
  let viewH = 600;
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(320, Math.floor(rect.width));
    viewH = Math.max(320, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Helpers
  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function addFloat(x, y, text, color, size) {
    state.floats.push({ x, y, text, color: color || '#ffe7a8', size: size || 16, alpha: 1, vy: -42 });
  }

  function spawnSparks(x, y, count, boost) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * (boost ? 120 : 55),
        vy: -(50 + Math.random() * (boost ? 160 : 95)),
        size: 1.5 + Math.random() * 2.5,
        color: Math.random() > 0.35 ? '#ffcc52' : '#ff6b2b',
        alpha: 0.95,
        life: 0.55 + Math.random() * 0.55
      });
    }
  }

  function spawnSmoke(x, y, count, isSteam) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        kind: isSteam ? 'steam' : 'smoke',
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 24,
        vy: -(28 + Math.random() * 38),
        size: 7 + Math.random() * 10,
        alpha: 0.65,
        life: 0.9 + Math.random() * 0.6
      });
    }
  }

  function spawnConfetti(x, y) {
    const palette = ['#ffd166', '#ff8c42', '#5bd6a2', '#7cc8ff', '#fff4d2'];
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 140;
      state.particles.push({
        kind: 'confetti',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: 5 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0.75 + Math.random() * 0.35
      });
    }
  }

  // Decide the smart next food to place on an empty grill slot
  function pickNextSuggestedFood() {
    if (state.mode === 'campaign') {
      const quota = state.stage.quota;
      // Count currently cooking of each item so we suggest what's still needed first!
      const inProgress = {};
      for (const sl of state.grillSlots) {
        if (sl.foodId && !sl.burnt) {
          inProgress[sl.foodId] = (inProgress[sl.foodId] || 0) + 1;
        }
      }
      for (const id of Object.keys(quota)) {
        const done = state.quotaDone[id] || 0;
        const cooking = inProgress[id] || 0;
        if (done + cooking < quota[id]) {
          state.suggestedFoodId = id;
          return id;
        }
      }
      // If quota already satisfied or all on grill, cycle stage menu for bonus points!
      const menu = state.stage.menu;
      const idx = (state.goldenCount + Math.floor(state.clock)) % menu.length;
      state.suggestedFoodId = menu[idx];
      return state.suggestedFoodId;
    } else {
      // Endless mode: unlock more foods as survival time grows
      const pool = ['marshmallow', 'sweetpotato'];
      if (state.elapsed >= 15) pool.push('porkbelly');
      if (state.elapsed >= 35) pool.push('sausage');
      if (state.elapsed >= 55) pool.push('ricecake');
      const id = pool[Math.floor(Math.random() * pool.length)];
      state.suggestedFoodId = id;
      return id;
    }
  }

  function isQuotaMet() {
    if (state.mode !== 'campaign') return false;
    const quota = state.stage.quota;
    for (const id of Object.keys(quota)) {
      if ((state.quotaDone[id] || 0) < quota[id]) return false;
    }
    return true;
  }

  // Start a Campaign Stage or Endless Mode
  function startCampaign(stageId) {
    AUDIO.unlock();
    const stg = STAGES.find((s) => s.id === stageId) || STAGES[0];
    state.mode = 'campaign';
    state.stageId = stg.id;
    state.stage = stg;
    resetSession(stg.slots, stg.quota);
    els.headerStagePill.textContent = `STAGE ${stg.id} · ${stg.title}`;
    els.headerStagePill.classList.remove('hidden');
    els.hudGoalTitle.textContent = '🍡 바비큐 목표';
    els.hudTipPill.textContent = stg.hint;
    els.hudTipPill.classList.remove('hidden');
  }

  function startEndless() {
    AUDIO.unlock();
    state.mode = 'endless';
    state.stageId = 0;
    state.stage = null;
    resetSession(3, {});
    els.headerStagePill.textContent = '🌌 무한 캠핑 생존';
    els.headerStagePill.classList.remove('hidden');
    els.hudGoalTitle.textContent = '🔥 황금 구이 누적';
    els.hudTipPill.textContent = '밤새 버티며 최고 생존 기록에 도전하세요!';
    els.hudTipPill.classList.remove('hidden');
  }

  function resetSession(slotCount, quotaObj) {
    state.playing = true;
    state.paused = false;
    state.elapsed = 0;
    state.dawnProgress = 0;
    state.fireTemp = 64;
    state.fuel = 74;
    state.tarpUp = false;
    state.tarpAnim = 0;
    state.smokeLevel = 0;
    state.rainLevel = 0;
    state.rainWarning = false;
    state.gustStrength = 0;
    state.lightningFlash = 0;
    state.lastRainAlertIdx = -1;
    state.woodCooldown = 0;
    state.fanCooldown = 0;
    state.woodAnim = 0;
    state.fanAnim = 0;

    state.endlessNextRain = 13;
    state.endlessRainEnd = 0;
    state.endlessRainIntensity = 1.0;
    state.endlessNextGust = 20;
    state.endlessGustEnd = 0;

    state.slotCount = slotCount;
    state.grillSlots = [];
    for (let i = 0; i < slotCount; i++) {
      state.grillSlots.push({
        foodId: null,
        progress: 0,
        burnt: false,
        alertedGolden: false,
        clearTimer: 0
      });
    }
    state.quotaDone = {};
    for (const k of Object.keys(quotaObj || {})) {
      state.quotaDone[k] = 0;
    }

    state.score = 0;
    state.goldenCount = 0;
    state.burntCount = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.sweetTimeAcc = 0;
    state.particles = [];
    state.floats = [];
    pickNextSuggestedFood();

    // Pre-populate first slot in Stage 1 so player immediately sees roasting in action!
    if (state.mode === 'campaign' && state.stageId === 1) {
      state.grillSlots[0].foodId = 'marshmallow';
      state.grillSlots[0].progress = 12;
      pickNextSuggestedFood();
    }

    // Show gameplay UI, hide overlays
    els.screenHome.classList.add('hidden');
    els.modalPause.classList.add('hidden');
    els.modalResult.classList.add('hidden');
    els.modalCert.classList.add('hidden');
    els.gameHud.classList.remove('hidden');
    els.actionDock.classList.remove('hidden');
    els.btnPause.classList.remove('hidden');
    updateTarpButtonUI();
    updateQuotaUI();
    updateHUD();
  }

  function showHome() {
    state.playing = false;
    state.paused = false;
    state.mode = 'home';
    state.rainLevel = 0;
    state.tarpUp = false;
    state.fireTemp = 62;
    state.fuel = 72;
    state.dawnProgress = 0;

    els.screenHome.classList.remove('hidden');
    els.gameHud.classList.add('hidden');
    els.actionDock.classList.add('hidden');
    els.btnPause.classList.add('hidden');
    els.headerStagePill.classList.add('hidden');
    els.modalPause.classList.add('hidden');
    els.modalResult.classList.add('hidden');

    renderHomeData();
  }

  function renderHomeData() {
    saveData = STORAGE.load();
    const totalStars = STORAGE.getTotalStars(saveData);
    const rank = getRank(totalStars, saveData.endlessBestTime);

    els.homeTotalStars.textContent = `★ ${totalStars} / 30`;
    els.homeRankTitle.textContent = `${rank.badge} ${rank.title}`;
    els.homeEndlessBest.textContent = formatMMSS(saveData.endlessBestTime);

    const nextStageId = Math.min(10, saveData.unlockedStage || 1);
    els.btnPlayNext.textContent = `🔥 이어서 출격 (Stage ${nextStageId})`;

    // Build Stage 1~10 Grid
    els.stageGrid.innerHTML = '';
    for (const stg of STAGES) {
      const unlocked = stg.id <= (saveData.unlockedStage || 1);
      const stars = Number(saveData.stageStars[String(stg.id)] || 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-card' +
        (unlocked ? '' : ' stage-locked') +
        (stg.id === nextStageId ? ' stage-current' : '');
      btn.disabled = !unlocked;
      btn.setAttribute('data-stage-id', String(stg.id));
      btn.innerHTML = `
        <span class="stage-card-num">STAGE ${stg.id}</span>
        <span class="stage-card-name">${stg.title}</span>
        <span class="stage-card-stars">${
          unlocked
            ? `<span class="lit">${'★'.repeat(stars)}</span>${'★'.repeat(3 - stars)}`
            : '🔒 잠금'
        }</span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => startCampaign(stg.id));
      }
      els.stageGrid.appendChild(btn);
    }
  }

  // Player Actions
  function actionAddWood() {
    if (!state.playing || state.paused) return;
    if (state.woodCooldown > 0) return;
    AUDIO.unlock();

    state.woodCooldown = 0.28;
    state.woodAnim = 1.0;
    state.fuel = Math.min(100, state.fuel + 24);
    state.fireTemp = Math.min(100, state.fireTemp + 7.5);
    AUDIO.playWoodAdd();

    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    spawnSparks(layout.cx, layout.pitY - 12, 10, false);
    addFloat(layout.cx - 26, layout.pitY - 42, '🪵 장작 투입!', '#ffd28e', 15);
    flashButton(els.btnWood);
  }

  function actionFan() {
    if (!state.playing || state.paused) return;
    if (state.fanCooldown > 0) return;
    AUDIO.unlock();

    state.fanCooldown = 0.22;
    state.fanAnim = 1.0;
    const fuelFactor = state.fuel > 12 ? 1.0 : 0.45;
    state.fireTemp = Math.min(100, state.fireTemp + 11.5 * fuelFactor);
    state.smokeLevel = Math.max(0, state.smokeLevel - 0.35);
    AUDIO.playFan();

    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    spawnSparks(layout.cx, layout.pitY - 18, 15, true);
    addFloat(layout.cx + 26, layout.pitY - 52, '🪭 화력 UP!', '#8df5cb', 15);
    flashButton(els.btnFan);
  }

  function actionToggleTarp() {
    if (!state.playing || state.paused) return;
    AUDIO.unlock();

    state.tarpUp = !state.tarpUp;
    AUDIO.playTarp(state.tarpUp);
    updateTarpButtonUI();

    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    addFloat(
      layout.cx,
      layout.hudTop + 56,
      state.tarpUp ? '⛺ 타프 전개 완료!' : '✨ 타프 접기 (환기)',
      state.tarpUp ? '#8fd0ff' : '#ffe8b8',
      15
    );
    flashButton(els.btnTarp);
  }

  function actionSlotTap(index) {
    if (!state.playing || state.paused) return;
    if (index < 0 || index >= state.grillSlots.length) return;
    AUDIO.unlock();

    const slot = state.grillSlots[index];
    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    const geo = layout.slots[index] || { x: layout.cx, y: layout.grillY };

    // Case 1: Empty slot -> place next food
    if (!slot.foodId) {
      const foodId = pickNextSuggestedFood();
      slot.foodId = foodId;
      slot.progress = 0;
      slot.burnt = false;
      slot.alertedGolden = false;
      slot.clearTimer = 0;
      AUDIO.playPlaceFood();
      addFloat(geo.x, geo.y - 36, `${FOODS[foodId].emoji} 굽기 시작!`, '#e4f0ff', 14);
      pickNextSuggestedFood();
      return;
    }

    // Case 2: Burnt item -> discard quickly
    if (slot.burnt) {
      slot.foodId = null;
      slot.progress = 0;
      slot.burnt = false;
      slot.clearTimer = 0;
      addFloat(geo.x, geo.y - 30, '🗑️ 숯덩이 치움', '#cbd5e1', 13);
      return;
    }

    const food = FOODS[slot.foodId];

    // Case 3: PERFECT Golden Zone!
    if (slot.progress >= food.goldenMin && slot.progress <= food.goldenMax) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.goldenCount += 1;
      state.quotaDone[food.id] = (state.quotaDone[food.id] || 0) + 1;

      const bonus = food.points + (state.combo - 1) * 45;
      state.score += bonus;

      AUDIO.playPerfectPull(state.combo);
      spawnConfetti(geo.x, geo.y);
      addFloat(geo.x, geo.y - 44, `✨ 노릇 PERFECT! +${bonus}`, '#ffd75e', 17);

      // Clear slot cleanly
      slot.foodId = null;
      slot.progress = 0;
      slot.burnt = false;
      slot.alertedGolden = false;
      pickNextSuggestedFood();
      updateQuotaUI();
      return;
    }

    // Case 4: Almost burnt (> goldenMax, < 100) -> Salvaged slightly charred!
    if (slot.progress > food.goldenMax) {
      state.combo = 0;
      state.goldenCount += 1;
      state.quotaDone[food.id] = (state.quotaDone[food.id] || 0) + 1;
      const pts = Math.round(food.points * 0.55);
      state.score += pts;
      AUDIO.playPlaceFood();
      addFloat(geo.x, geo.y - 40, `😅 아슬아슬 구출! +${pts}`, '#ffba75', 15);
      slot.foodId = null;
      slot.progress = 0;
      slot.alertedGolden = false;
      pickNextSuggestedFood();
      updateQuotaUI();
      return;
    }

    // Case 5: Pulled too early (< goldenMin) -> gently warn without deleting if < 35%, or pull raw if >= 35%
    if (slot.progress < 35) {
      AUDIO.playUnderCooked();
      addFloat(geo.x, geo.y - 36, '⏳ 아직 생재료! 조금 더 구워요', '#b4d6ff', 13);
    } else {
      state.combo = 0;
      AUDIO.playUnderCooked();
      addFloat(geo.x, geo.y - 36, '❄️ 덜 익었어요! 다시 구워요', '#9ec5ff', 14);
      slot.foodId = null;
      slot.progress = 0;
      slot.alertedGolden = false;
      pickNextSuggestedFood();
    }
  }

  function flashButton(btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 120);
  }

  function updateTarpButtonUI() {
    els.btnTarp.classList.toggle('tarp-active', state.tarpUp);
    els.btnTarp.setAttribute('aria-pressed', String(state.tarpUp));
    els.tarpBtnLabel.textContent = state.tarpUp ? '타프 접기' : '타프 치기';
    els.tarpBtnSub.textContent = state.tarpUp ? '전개 중 · 비 차단' : '소나기 방어';
  }

  function updateQuotaUI() {
    els.hudQuotaChips.innerHTML = '';
    if (state.mode === 'campaign') {
      const quota = state.stage.quota;
      for (const id of Object.keys(quota)) {
        const done = state.quotaDone[id] || 0;
        const need = quota[id];
        const chip = document.createElement('span');
        chip.className = 'quota-chip' + (done >= need ? ' done' : '');
        chip.textContent = `${FOODS[id].emoji} ${Math.min(done, need)}/${need}`;
        els.hudQuotaChips.appendChild(chip);
      }
    } else {
      const chip = document.createElement('span');
      chip.className = 'quota-chip done';
      chip.textContent = `🍡 황금 바비큐 ${state.goldenCount}개`;
      els.hudQuotaChips.appendChild(chip);
    }
  }

  // Stage Clear / Game Over Resolution
  function finishCampaignClear() {
    state.playing = false;
    AUDIO.playStageClear();

    // Bonus score for remaining fire warmth & no-burn bonus
    const survivalBonus = Math.round(state.fireTemp * 3 + (state.burntCount === 0 ? 250 : 0));
    state.score += survivalBonus;

    // Star rating 1~3
    let stars = 1;
    if (state.burntCount <= 1 && state.score >= state.stage.star2Score) stars = 2;
    if (state.burntCount === 0 && state.score >= state.stage.star3Score) stars = 3;

    saveData = STORAGE.recordStageClear(
      state.stage.id,
      stars,
      state.score,
      state.goldenCount,
      state.burntCount
    );

    showResultModal({
      isVictory: true,
      isEndless: false,
      badge: state.stage.id === 10 ? '👑 전설의 일출 달성!' : '🌅 동이 텄습니다!',
      title: `STAGE ${state.stage.id} 클리어!`,
      reason: state.stage.id === 10
        ? '10단계 모든 밤을 완벽히 지켜냈습니다! 프로 캠퍼 인증서를 발급해 보세요.'
        : `"${state.stage.title}" 밤샘 생존 성공! 보너스 +${survivalBonus}점`,
      stars
    });
  }

  function finishFailure(reasonText) {
    state.playing = false;
    AUDIO.playGameOver();

    if (state.mode === 'endless') {
      saveData = STORAGE.recordEndless(state.elapsed, state.score, state.goldenCount, state.burntCount);
      showResultModal({
        isVictory: false,
        isEndless: true,
        badge: '🌌 무한 캠핑 기록 달성!',
        title: `생존 시간 ${formatMMSS(state.elapsed)}`,
        reason: reasonText,
        stars: state.elapsed >= 90 ? 3 : (state.elapsed >= 45 ? 2 : 1)
      });
    } else {
      showResultModal({
        isVictory: false,
        isEndless: false,
        badge: '💨 캠핑 실패',
        title: `STAGE ${state.stage.id} 도전 실패`,
        reason: reasonText,
        stars: 0
      });
    }
  }

  function showResultModal({ isVictory, isEndless, badge, title, reason, stars }) {
    els.resultBadge.textContent = badge;
    els.resultBadge.className = 'result-badge' + (!isVictory && !isEndless ? ' fail' : '');
    els.resultTitle.textContent = title;
    els.resultReason.textContent = reason;

    const starNodes = els.resultStars.querySelectorAll('.star-slot');
    starNodes.forEach((node, idx) => {
      node.classList.toggle('lit', idx < stars);
    });
    els.resultStars.classList.toggle('hidden', !isVictory && !isEndless);

    els.resScore.textContent = `${Math.floor(state.score).toLocaleString()}점`;
    els.resGolden.textContent = `${state.goldenCount}개`;
    els.resBurnt.textContent = `${state.burntCount}개`;
    els.resCombo.textContent = `${state.maxCombo} 콤보`;

    // Configure Primary Next / Retry buttons
    if (isVictory && !isEndless && state.stage.id < 10) {
      els.btnNextStage.classList.remove('hidden');
      els.btnNextStage.textContent = `🔥 STAGE ${state.stage.id + 1} 출격`;
    } else if (isVictory && !isEndless && state.stage.id === 10) {
      els.btnNextStage.classList.remove('hidden');
      els.btnNextStage.textContent = '🌌 무한 캠핑 모드 도전';
    } else {
      els.btnNextStage.classList.add('hidden');
    }

    els.modalResult.classList.remove('hidden');
  }

  // Update Weather (Campaign schedules + Endless procedural waves)
  function updateWeather(dt) {
    let targetRain = 0;
    let rainWarn = false;
    let targetGust = 0;

    if (state.mode === 'campaign') {
      const stg = state.stage;
      for (let i = 0; i < stg.rains.length; i++) {
        const r = stg.rains[i];
        if (state.elapsed >= r.start - 2.6 && state.elapsed < r.start) {
          rainWarn = true;
          if (state.lastRainAlertIdx !== i) {
            state.lastRainAlertIdx = i;
            AUDIO.playRainAlert();
          }
        }
        if (state.elapsed >= r.start && state.elapsed <= r.start + r.duration) {
          targetRain = Math.max(targetRain, r.intensity);
        }
      }
      for (const g of stg.gusts) {
        if (state.elapsed >= g.start && state.elapsed <= g.start + g.duration) {
          targetGust = Math.max(targetGust, g.strength);
        }
      }
    } else if (state.mode === 'endless') {
      const wave = 1 + Math.floor(state.elapsed / 25);
      // Unlock 4th slot after 35s in endless
      if (state.elapsed >= 35 && state.slotCount < 4) {
        state.slotCount = 4;
        state.grillSlots.push({ foodId: null, progress: 0, burnt: false, alertedGolden: false, clearTimer: 0 });
        const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, 4);
        addFloat(layout.cx, layout.grillY - 50, '🔥 화로 4슬롯 해금!', '#ffd75e', 18);
      }

      if (state.elapsed >= state.endlessNextRain - 2.6 && state.elapsed < state.endlessNextRain) {
        rainWarn = true;
        if (state.lastRainAlertIdx !== Math.floor(state.endlessNextRain)) {
          state.lastRainAlertIdx = Math.floor(state.endlessNextRain);
          AUDIO.playRainAlert();
        }
      }
      if (state.elapsed >= state.endlessNextRain && state.elapsed < state.endlessRainEnd) {
        targetRain = state.endlessRainIntensity;
      } else if (state.elapsed >= state.endlessNextRain && state.endlessRainEnd < state.endlessNextRain) {
        state.endlessRainEnd = state.elapsed + 7 + Math.min(5, wave * 0.7);
        state.endlessRainIntensity = Math.min(1.7, 0.95 + wave * 0.14);
        targetRain = state.endlessRainIntensity;
      } else if (state.elapsed >= state.endlessRainEnd && state.endlessRainEnd > 0 && state.endlessRainEnd >= state.endlessNextRain) {
        state.endlessNextRain = state.elapsed + Math.max(8, 16 - wave * 0.8);
      }

      if (state.elapsed >= state.endlessNextGust && state.elapsed < state.endlessGustEnd) {
        targetGust = Math.min(1.9, 1.1 + wave * 0.12);
      } else if (state.elapsed >= state.endlessNextGust && state.endlessGustEnd < state.endlessNextGust) {
        state.endlessGustEnd = state.elapsed + 5.5;
      } else if (state.elapsed >= state.endlessGustEnd && state.endlessGustEnd >= state.endlessNextGust) {
        state.endlessNextGust = state.elapsed + Math.max(9, 18 - wave * 0.8);
      }
    }

    state.rainWarning = rainWarn;
    state.rainLevel += (targetRain - state.rainLevel) * Math.min(1, dt * 4.5);
    state.gustStrength += (targetGust - state.gustStrength) * Math.min(1, dt * 3.5);

    // Occasional lightning flash in heavy rain
    if (state.rainLevel > 1.1 && Math.random() < dt * 0.25) {
      state.lightningFlash = 1.0;
    }
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);
  }

  // Main Simulation Tick
  function stepSimulation(dt) {
    state.clock += dt;

    // Smooth tarp animation even outside active gameplay
    const targetTarp = state.tarpUp ? 1 : 0;
    state.tarpAnim += (targetTarp - state.tarpAnim) * Math.min(1, dt * 10);

    // Idle ambient campfire on Home Screen
    if (!state.playing) {
      state.fireTemp = 58 + Math.sin(state.clock * 1.3) * 7;
      state.fuel = 74;
      if (Math.random() < dt * 9) {
        const l = state.lastLayout || RENDERER.getLayout(viewW, viewH, 2);
        spawnSparks(l.cx, l.pitY - 12, 1, false);
      }
      updateParticlesAndRain(dt);
      AUDIO.updateAmbience(dt, state.fireTemp, 0, false, false);
      return;
    }

    if (state.paused) {
      AUDIO.updateAmbience(dt, 0, 0, false, false);
      return;
    }

    // Cooldowns & Action Animations
    state.woodCooldown = Math.max(0, state.woodCooldown - dt);
    state.fanCooldown = Math.max(0, state.fanCooldown - dt);
    state.woodAnim = Math.max(0, state.woodAnim - dt * 3.4);
    state.fanAnim = Math.max(0, state.fanAnim - dt * 2.8);

    // Advance night clock (speeds up gently once campaign BBQ quota is 100% done so no dead wait!)
    const quotaMet = isQuotaMet();
    const timeSpeed = (state.mode === 'campaign' && quotaMet) ? 1.55 : 1.0;
    state.elapsed += dt * timeSpeed;

    if (state.mode === 'campaign') {
      state.dawnProgress = Math.min(1, state.elapsed / state.stage.duration);
    } else {
      // Endless cycles night & dawn gently every 60s
      state.dawnProgress = 0.5 - 0.5 * Math.cos((state.elapsed / 60) * Math.PI * 2) * 0.45;
    }

    // Update weather
    updateWeather(dt);

    // Fire Physics: Fuel burn + Cooling + Rain + Gust + Tarp Smoke
    const waveScale = state.mode === 'endless' ? (1 + state.elapsed * 0.008) : 1;
    const baseCool = state.mode === 'campaign' ? state.stage.coolRate : (3.6 * waveScale);
    const baseFuelDrain = state.mode === 'campaign' ? state.stage.fuelDrain : (3.9 * waveScale);

    // Fuel drains faster when fire is roaring hot
    const fuelBurn = baseFuelDrain * (0.65 + (state.fireTemp / 100) * 0.75);
    state.fuel = Math.max(0, state.fuel - fuelBurn * dt);

    // Active fuel sustains ember heat gently; empty fuel drops heat fast
    let heatDelta = (state.fuel > 15 ? 2.1 : -6.2) - baseCool;

    // Gusty mountain wind cools the fire
    if (state.gustStrength > 0.05) {
      heatDelta -= state.gustStrength * 3.6;
    }

    // Rain hits uncovered fire HARD; tarp blocks 100% of rain!
    if (state.rainLevel > 0.08 && !state.tarpUp) {
      heatDelta -= state.rainLevel * 12.5;
      if (Math.random() < dt * 14) {
        const l = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
        spawnSmoke(l.cx, l.pitY - 16, 1, true);
      }
    }

    // Leaving tarp closed in clear weather traps smoke and slightly stifles airflow
    if (state.tarpUp && state.rainLevel < 0.08 && !state.rainWarning) {
      state.smokeLevel = Math.min(1, state.smokeLevel + dt * 0.24);
      if (state.smokeLevel > 0.35) {
        heatDelta -= 2.8 * state.smokeLevel;
      }
    } else {
      state.smokeLevel = Math.max(0, state.smokeLevel - dt * 0.55);
    }

    state.fireTemp = Math.max(0, Math.min(100, state.fireTemp + heatDelta * dt));

    // Score ticks gently while keeping fire in Sweet Zone (42..82)
    if (state.fireTemp >= 42 && state.fireTemp <= 82) {
      state.sweetTimeAcc += dt;
      state.score += dt * 10;
    }

    // Ambient sparks & low-fire smoke
    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    if (state.fireTemp > 25 && Math.random() < dt * (5 + state.fireTemp * 0.16)) {
      spawnSparks(layout.cx, layout.pitY - 16, 1, state.fireTemp > 82);
    }
    if ((state.fireTemp < 24 || state.smokeLevel > 0.3) && Math.random() < dt * 6) {
      spawnSmoke(layout.cx, layout.pitY - 22, 1, false);
    }

    // Grill BBQ Cooking Simulation
    let cookMult = 0;
    if (state.fireTemp >= 25 && state.fireTemp < 42) {
      cookMult = 0.55;
    } else if (state.fireTemp >= 42 && state.fireTemp <= 82) {
      cookMult = 1.05;
    } else if (state.fireTemp > 82) {
      cookMult = 1.95; // Overheated! Cooks & burns super fast!
    }

    for (let i = 0; i < state.grillSlots.length; i++) {
      const sl = state.grillSlots[i];
      if (!sl.foodId) continue;

      if (sl.burnt) {
        sl.clearTimer -= dt;
        if (sl.clearTimer <= 0) {
          sl.foodId = null;
          sl.burnt = false;
          sl.progress = 0;
        }
        continue;
      }

      const food = FOODS[sl.foodId];
      sl.progress += food.cookRate * cookMult * dt;

      // Pork belly / sausage fat flare-up gently nudges fire up
      if (food.flare > 0 && cookMult > 0.8 && Math.random() < dt * 0.65) {
        state.fireTemp = Math.min(100, state.fireTemp + food.flare * 0.25);
        spawnSparks(layout.cx, layout.pitY - 18, 3, true);
      }

      // First entry into Golden Zone -> soft chime
      if (!sl.alertedGolden && sl.progress >= food.goldenMin) {
        sl.alertedGolden = true;
        AUDIO.playGoldenReady();
      }

      // Burnt!
      if (sl.progress >= 100) {
        sl.progress = 100;
        sl.burnt = true;
        sl.clearTimer = 1.4;
        state.burntCount += 1;
        state.combo = 0;
        state.score = Math.max(0, state.score - 80);
        AUDIO.playBurn();
        const geo = layout.slots[i] || { x: layout.cx, y: layout.grillY };
        spawnSmoke(geo.x, geo.y, 7, false);
        addFloat(geo.x, geo.y - 38, '🔥 숯덩이! -80', '#ff7070', 16);
      }
    }

    updateParticlesAndRain(dt);
    AUDIO.updateAmbience(dt, state.fireTemp, state.rainLevel, state.tarpUp, true);

    // Check Loss / Win conditions
    if (state.fireTemp <= 0.1) {
      finishFailure('모닥불 불씨가 완전히 꺼졌습니다! 장작과 부채질, 타프 수비를 챙겨보세요.');
      return;
    }

    if (state.mode === 'campaign' && state.elapsed >= state.stage.duration) {
      if (isQuotaMet()) {
        finishCampaignClear();
      } else {
        finishFailure('동이 텄지만 바비큐 목표를 채우지 못해 캠핑 동료들이 배고파합니다!');
      }
      return;
    }

    updateHUD();
  }

  function updateParticlesAndRain(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 260 * dt;
        p.rot += (p.vrot || 0) * dt;
      } else if (p.kind === 'smoke' || p.kind === 'steam') {
        p.size += dt * 11;
      }
      p.alpha = Math.min(1, p.life * 1.4);
    }

    for (let i = state.floats.length - 1; i >= 0; i--) {
      const f = state.floats[i];
      f.y += f.vy * dt;
      f.alpha -= dt * 1.05;
      if (f.alpha <= 0) state.floats.splice(i, 1);
    }

    if (state.rainLevel > 0.03) {
      const speedMult = 0.8 + state.rainLevel * 0.45;
      for (const d of state.rainDrops) {
        d.y += d.vy * speedMult * dt;
        d.x -= d.vx * speedMult * dt;
        if (d.y > viewH + 20 || d.x < -30) {
          d.y = -20 - Math.random() * 140;
          d.x = Math.random() * (viewW + 180);
        }
      }
    }
  }

  function updateHUD() {
    // Clock & Progress
    if (state.mode === 'campaign') {
      const pct = Math.min(100, (state.elapsed / state.stage.duration) * 100);
      els.hudTimeFill.style.width = `${pct.toFixed(1)}%`;
      // Map 0..1 to 21:00 -> 06:00 (9 hours = 540 minutes)
      const totalMins = Math.floor(pct * 5.4);
      const hour = (21 + Math.floor(totalMins / 60)) % 24;
      const min = totalMins % 60;
      const icon = hour >= 5 && hour < 12 ? '🌅' : '🌙';
      els.hudClockLabel.textContent = `${icon} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      const remain = Math.max(0, Math.ceil(state.stage.duration - state.elapsed));
      els.hudClockSub.textContent = isQuotaMet() ? `동트는 중 ${remain}초` : `일출까지 ${remain}초`;
    } else {
      const wave = 1 + Math.floor(state.elapsed / 25);
      els.hudClockLabel.textContent = `🌌 ${formatMMSS(state.elapsed)}`;
      els.hudClockSub.textContent = `생존 ${wave}일차 밤`;
      els.hudTimeFill.style.width = `${((state.elapsed % 25) / 25) * 100}%`;
    }

    // Fire Temperature
    const deg = Math.round(60 + state.fireTemp * 5.8);
    els.hudTempVal.textContent = `${deg}°C`;
    els.hudTempFill.style.width = `${state.fireTemp.toFixed(1)}%`;
    els.hudTempMarker.style.left = `${state.fireTemp.toFixed(1)}%`;

    let stText = '황금 화력';
    let stCls = 'hud-temp-status status-sweet';
    if (state.fireTemp < 25) {
      stText = '위험! 꺼짐 직전';
      stCls = 'hud-temp-status status-low';
    } else if (state.fireTemp < 42) {
      stText = '약한 불씨 · 부채질!';
      stCls = 'hud-temp-status status-low';
    } else if (state.fireTemp > 84) {
      stText = '과열! 음식 주의!';
      stCls = 'hud-temp-status status-hot';
    }
    els.hudTempStatus.textContent = stText;
    els.hudTempStatus.className = stCls;

    // Score & Combo
    els.hudScoreVal.textContent = `${Math.floor(state.score).toLocaleString()}점`;
    if (state.combo >= 2) {
      els.hudComboBadge.textContent = `🔥 ${state.combo} COMBO`;
      els.hudComboBadge.classList.remove('hidden');
    } else {
      els.hudComboBadge.classList.add('hidden');
    }

    // Urgent Alert Banner Priority
    let showAlert = false;
    let alertIcon = '⛈️';
    let alertText = '';
    let alertClass = 'alert-banner';

    if (state.rainLevel > 0.1 && !state.tarpUp) {
      showAlert = true;
      alertIcon = '🌧️';
      alertText = '소나기 쏟아지는 중! 지금 타프를 치세요!';
      alertClass = 'alert-banner alert-danger';
    } else if (state.rainWarning && !state.tarpUp) {
      showAlert = true;
      alertIcon = '⛈️';
      alertText = '갑작스런 소나기 접근! 타프를 준비하세요!';
      alertClass = 'alert-banner';
    } else if (state.tarpUp && state.rainLevel < 0.08 && !state.rainWarning && state.smokeLevel > 0.32) {
      showAlert = true;
      alertIcon = '💨';
      alertText = '비가 그쳤어요! 타프를 접어 연기를 빼세요!';
      alertClass = 'alert-banner alert-smoke';
    } else if (state.gustStrength > 0.2) {
      showAlert = true;
      alertIcon = '🌬️';
      alertText = '차가운 산골 돌풍! 부채질·장작으로 화력 사수!';
      alertClass = 'alert-banner';
    } else if (state.mode === 'campaign' && isQuotaMet()) {
      showAlert = true;
      alertIcon = '🌅';
      alertText = '바비큐 목표 달성! 보너스 구이하며 동틀 때까지 버티세요!';
      alertClass = 'alert-banner alert-dawn';
    }

    els.hudAlertBanner.classList.toggle('hidden', !showAlert);
    if (showAlert) {
      els.hudAlertBanner.className = alertClass;
      els.hudAlertIcon.textContent = alertIcon;
      els.hudAlertText.textContent = alertText;
    }

    // Pulse Tarp button urgently when rain approaches or falls uncovered
    els.btnTarp.classList.toggle('tarp-urgent', (state.rainWarning || state.rainLevel > 0.1) && !state.tarpUp);
  }

  // Main Animation Loop
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    stepSimulation(dt);
    state.lastLayout = RENDERER.render(ctx, viewW, viewH, state);
    requestAnimationFrame(frame);
  }

  // Pointer / Touch Controls on Canvas (Tap grill slots + Swipe over fire to fan + Swipe down top for tarp)
  let pointerDown = false;
  let pStartX = 0;
  let pStartY = 0;
  let swipeTriggered = false;

  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (!state.playing || state.paused) return;
    AUDIO.unlock();
    const pos = getCanvasCoords(ev);
    pointerDown = true;
    pStartX = pos.x;
    pStartY = pos.y;
    swipeTriggered = false;

    // Check immediate tap on grill slots
    const layout = state.lastLayout || RENDERER.getLayout(viewW, viewH, state.slotCount);
    for (const sl of layout.slots) {
      const dx = pos.x - sl.x;
      const dy = pos.y - sl.y;
      if (dx * dx + dy * dy <= (sl.r + 14) * (sl.r + 14)) {
        actionSlotTap(sl.index);
        pointerDown = false;
        return;
      }
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (!pointerDown || !state.playing || state.paused || swipeTriggered) return;
    const pos = getCanvasCoords(ev);
    const dx = pos.x - pStartX;
    const dy = pos.y - pStartY;

    // Horizontal swipe -> Fanning!
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      actionFan();
      pStartX = pos.x;
      pStartY = pos.y;
      return;
    }
    // Downward swipe from upper area -> Toggle Tarp!
    if (dy >= 56 && pStartY < viewH * 0.45 && Math.abs(dy) > Math.abs(dx) * 1.3) {
      actionToggleTarp();
      swipeTriggered = true;
    }
  });

  window.addEventListener('pointerup', () => { pointerDown = false; });
  window.addEventListener('pointercancel', () => { pointerDown = false; });

  // Keyboard Controls (PC)
  window.addEventListener('keydown', (ev) => {
    if (els.modalCert && !els.modalCert.classList.contains('hidden')) {
      if (ev.key === 'Escape') closeCertModal();
      return;
    }
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;

    const k = ev.key.toLowerCase();
    if (k === 'escape' || k === 'p') {
      if (state.playing) togglePause();
      return;
    }
    if (k === 'r' && (state.playing || !els.modalResult.classList.contains('hidden'))) {
      retryCurrent();
      return;
    }
    if (!state.playing || state.paused) return;

    if (k === 'a' || k === 'w') {
      ev.preventDefault();
      actionAddWood();
    } else if (ev.code === 'Space' || k === 's') {
      ev.preventDefault();
      actionFan();
    } else if (k === 't' || k === 'd') {
      ev.preventDefault();
      actionToggleTarp();
    } else if (k === '1' || k === '2' || k === '3' || k === '4') {
      ev.preventDefault();
      actionSlotTap(Number(k) - 1);
    }
  });

  // Pause & Retry Helpers
  function togglePause() {
    if (!state.playing) return;
    state.paused = !state.paused;
    els.modalPause.classList.toggle('hidden', !state.paused);
    if (state.paused) {
      els.pauseSubtitle.textContent = state.mode === 'campaign'
        ? `STAGE ${state.stage.id} · ${state.stage.title}`
        : `무한 캠핑 생존 중 (${formatMMSS(state.elapsed)})`;
    }
  }

  function retryCurrent() {
    if (state.mode === 'endless') {
      startEndless();
    } else {
      startCampaign(state.stageId || 1);
    }
  }

  // Certificate Modal Handlers
  function openCertModal() {
    saveData = STORAGE.load();
    els.certNameInput.value = saveData.playerName || '불멍 마스터';
    refreshCertPreview();
    els.modalCert.classList.remove('hidden');
  }

  function closeCertModal() {
    els.modalCert.classList.add('hidden');
  }

  function refreshCertPreview() {
    saveData = STORAGE.setPlayerName(els.certNameInput.value);
    els.certPreviewImg.src = CERT.toDataURL(saveData);
  }

  // Wire Buttons
  els.btnWood.addEventListener('click', actionAddWood);
  els.btnFan.addEventListener('click', actionFan);
  els.btnTarp.addEventListener('click', actionToggleTarp);

  els.btnPlayNext.addEventListener('click', () => {
    const nextId = Math.min(10, STORAGE.load().unlockedStage || 1);
    startCampaign(nextId);
  });
  els.btnPlayEndless.addEventListener('click', startEndless);
  els.btnHomeLogo.addEventListener('click', showHome);
  els.btnPause.addEventListener('click', togglePause);

  els.btnMute.addEventListener('click', () => {
    AUDIO.unlock();
    const nextMuted = !AUDIO.isMuted();
    AUDIO.setMuted(nextMuted);
    STORAGE.setMuted(nextMuted);
    updateMuteUI();
  });

  function updateMuteUI() {
    const m = AUDIO.isMuted();
    els.muteIcon.textContent = m ? '🔇' : '🔊';
    els.btnMute.setAttribute('aria-pressed', String(m));
  }
  updateMuteUI();

  els.btnResume.addEventListener('click', togglePause);
  els.btnRetryPause.addEventListener('click', retryCurrent);
  els.btnQuitPause.addEventListener('click', showHome);

  els.btnNextStage.addEventListener('click', () => {
    if (state.stage && state.stage.id < 10) {
      startCampaign(state.stage.id + 1);
    } else {
      startEndless();
    }
  });
  els.btnRetryResult.addEventListener('click', retryCurrent);
  els.btnHomeResult.addEventListener('click', showHome);

  els.btnCertTop.addEventListener('click', openCertModal);
  els.btnOpenCertHome.addEventListener('click', openCertModal);
  els.btnCertResult.addEventListener('click', openCertModal);
  els.btnCloseCert.addEventListener('click', closeCertModal);

  els.certNameInput.addEventListener('input', refreshCertPreview);
  els.btnDownloadCert.addEventListener('click', () => {
    saveData = STORAGE.setPlayerName(els.certNameInput.value);
    CERT.downloadPNG(saveData);
  });

  // Expose clean read-only/testable API for automated QA verification without polluting globals
  window.__CAMP_GAME = {
    getState: () => ({
      mode: state.mode,
      playing: state.playing,
      paused: state.paused,
      stageId: state.stageId,
      elapsed: state.elapsed,
      duration: state.stage ? state.stage.duration : null,
      fireTemp: state.fireTemp,
      fuel: state.fuel,
      tarpUp: state.tarpUp,
      rainLevel: state.rainLevel,
      rainWarning: state.rainWarning,
      smokeLevel: state.smokeLevel,
      score: state.score,
      goldenCount: state.goldenCount,
      burntCount: state.burntCount,
      combo: state.combo,
      slotCount: state.slotCount,
      slots: state.grillSlots.map((s) => ({
        foodId: s.foodId,
        progress: s.progress,
        burnt: s.burnt,
        goldenMin: s.foodId ? FOODS[s.foodId].goldenMin : null,
        goldenMax: s.foodId ? FOODS[s.foodId].goldenMax : null
      })),
      quotaDone: Object.assign({}, state.quotaDone),
      quotaNeed: state.stage ? Object.assign({}, state.stage.quota) : {},
      quotaMet: isQuotaMet(),
      save: STORAGE.load()
    }),
    startCampaign,
    startEndless,
    actionAddWood,
    actionFan,
    actionToggleTarp,
    actionSlotTap,
    stepSimulation
  };

  // Boot
  renderHomeData();
  requestAnimationFrame(frame);
})();
