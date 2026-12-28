/* 동네 우체국: 무게 측정·우표·특급 분류 마스터 - 메인 게임 엔진 */

(() => {
  const D = window.POST_DATA;
  const A = window.POST_AUDIO;
  const S = window.POST_STORAGE;
  const C = window.POST_CERT;

  const $ = (id) => document.getElementById(id);

  // Screens & Modals
  const screenLobby = $('screen-lobby');
  const screenGame = $('screen-game');
  const modalResult = $('modal-result');
  const modalCert = $('modal-cert');
  const modalHelp = $('modal-help');

  // Lobby DOM
  const stageGrid = $('stage-grid');
  const lobbyStarSummary = $('lobby-star-summary');
  const lobbyEndlessBest = $('lobby-endless-best');
  const lobbyEndlessStreak = $('lobby-endless-streak');
  const lobbyTotalProcessed = $('lobby-total-processed');
  const btnPlayNext = $('btn-play-next');
  const btnPlayNextLabel = $('btn-play-next-label');
  const btnLobbyMute = $('btn-lobby-mute');
  const btnGameMute = $('btn-game-mute');

  // Game HUD DOM
  const hudModeTitle = $('hud-mode-title');
  const hudGoalText = $('hud-goal-text');
  const hudTimerBox = $('hud-timer-box');
  const hudTimer = $('hud-timer');
  const hudScore = $('hud-score');
  const hudComboBox = $('hud-combo-box');
  const hudCombo = $('hud-combo');
  const hudHearts = $('hud-hearts');

  const feedbackBadge = $('feedback-badge');
  const feedbackText = $('feedback-text');
  const queueNextText = $('queue-next-text');

  // Step pills
  const stepPill1 = $('step-pill-1');
  const stepPill2 = $('step-pill-2');
  const stepPill3 = $('step-pill-3');
  const stepPill4 = $('step-pill-4');

  // Scale & Parcel DOM
  const scaleZone = $('scale-zone');
  const scalePlate = $('scale-plate');
  const parcelCard = $('parcel-card');
  const parcelReqService = $('parcel-req-service');
  const parcelAppliedLabel = $('parcel-applied-label');
  const appliedLabelText = $('applied-label-text');
  const parcelStampsRack = $('parcel-stamps-rack');
  const parcelIcon = $('parcel-icon');
  const parcelTitle = $('parcel-title');
  const parcelNote = $('parcel-note');
  const parcelAddress = $('parcel-address');
  const parcelPeople = $('parcel-people');
  const parcelInkLayer = $('parcel-ink-layer');
  const weighPrompt = $('weigh-prompt');

  const lcdWeight = $('lcd-weight');
  const lcdTier = $('lcd-tier');
  const lcdPostage = $('lcd-postage');
  const btnWeigh = $('btn-weigh');
  const fxLayer = $('fx-layer');
  const dragGhost = $('drag-ghost');

  // Tool Containers
  const serviceButtonsEl = $('service-buttons');
  const stampButtonsEl = $('stamp-buttons');
  const handlingButtonsEl = $('handling-buttons');
  const binsGridEl = $('bins-grid');

  // Result Modal DOM
  const resultBadge = $('result-badge');
  const resultTitle = $('result-title');
  const resultSubtitle = $('result-subtitle');
  const resultStars = $('result-stars');
  const resScore = $('res-score');
  const resProcessed = $('res-processed');
  const resStreak = $('res-streak');
  const resAccuracy = $('res-accuracy');
  const resRecordNote = $('res-record-note');
  const btnResNext = $('btn-res-next');

  // Cert Modal DOM
  const certCanvas = $('cert-preview-canvas');
  const inputPlayerName = $('input-player-name');

  // Persistent State
  let saveData = S.load();

  // Active Game State
  let game = null;
  let timerRaf = null;
  let lastFrameTs = 0;
  let lastUrgentSec = -1;
  let weighAnimTimer = null;

  // Pointer Drag State
  let dragState = {
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    pointerId: null
  };

  /* ==================== INIT & STATIC CONTROLS ==================== */
  function init() {
    A.setMuted(saveData.muted);
    syncMuteButtons();
    inputPlayerName.value = saveData.playerName || '동네 에이스';

    buildToolButtons();
    bindEvents();
    renderLobby();
  }

  function syncMuteButtons() {
    const icon = A.isMuted() ? '🔇' : '🔊';
    btnLobbyMute.textContent = icon;
    btnGameMute.textContent = icon;
  }

  function toggleMute() {
    const next = !A.isMuted();
    A.setMuted(next);
    saveData = S.setMuted(next);
    syncMuteButtons();
    if (!next) A.playUiClick();
  }

  function buildToolButtons() {
    // Service Labels
    serviceButtonsEl.innerHTML = '';
    D.SERVICES.forEach((svc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'service-btn';
      btn.dataset.serviceId = svc.id;
      btn.style.setProperty('--svc-color', svc.color);
      btn.innerHTML = `
        <strong>${svc.label}</strong>
        <small>${svc.desc}</small>
        <kbd>${svc.key}</kbd>
      `;
      btn.addEventListener('click', () => applyServiceLabel(svc.id));
      serviceButtonsEl.appendChild(btn);
    });

    // Postage Stamps
    stampButtonsEl.innerHTML = '';
    D.STAMPS.forEach((st) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stamp-btn';
      btn.dataset.stampValue = st.value;
      btn.style.setProperty('--stamp-color', st.color);
      btn.innerHTML = `
        <span class="stamp-val">${st.label}</span>
        <span class="stamp-motif">${st.motif}</span>
        <kbd>${st.key}</kbd>
      `;
      btn.addEventListener('click', () => addPostageStamp(st.value));
      stampButtonsEl.appendChild(btn);
    });

    // Handling Stamps
    handlingButtonsEl.innerHTML = '';
    D.HANDLING_STAMPS.forEach((hs) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'handling-btn';
      btn.dataset.handlingId = hs.id;
      btn.style.setProperty('--ink-color', hs.color);
      btn.innerHTML = `
        <span class="h-top"><span>${hs.icon}</span><span>${hs.label}</span></span>
        <small>${hs.hint}</small>
        <kbd>${hs.key}</kbd>
      `;
      btn.addEventListener('click', () => toggleHandlingStamp(hs.id));
      handlingButtonsEl.appendChild(btn);
    });

    // Regional Sorting Bins
    binsGridEl.innerHTML = '';
    D.REGIONS.forEach((reg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bin-btn';
      btn.dataset.regionId = reg.id;
      btn.style.setProperty('--bin-color', reg.color);
      btn.innerHTML = `
        <span class="bin-top"><kbd>${reg.key}</kbd><span class="bin-name">${reg.label}</span></span>
        <small>${reg.sub}</small>
      `;
      btn.addEventListener('click', () => dispatchToRegion(reg.id));
      binsGridEl.appendChild(btn);
    });
  }

  /* ==================== LOBBY RENDERING ==================== */
  function renderLobby() {
    saveData = S.load();
    const totalStars = S.getTotalStars(saveData);
    lobbyStarSummary.textContent = `★ ${totalStars} / 30`;
    lobbyEndlessBest.textContent = `${(saveData.endlessBestScore || 0).toLocaleString()}점`;
    lobbyEndlessStreak.textContent = `${saveData.endlessMaxStreak || 0}연속`;
    lobbyTotalProcessed.textContent = `${(saveData.totalProcessed || 0).toLocaleString()}건`;

    const nextStageId = Math.min(10, saveData.unlockedStage || 1);
    const nextStage = D.STAGES[nextStageId - 1];
    btnPlayNextLabel.textContent = `Stage ${nextStage.id} · ${nextStage.title} 도전`;
    btnPlayNext.dataset.stageId = String(nextStage.id);

    stageGrid.innerHTML = '';
    D.STAGES.forEach((st) => {
      const unlocked = st.id <= (saveData.unlockedStage || 1);
      const stars = Number(saveData.stageStars[String(st.id)] || 0);
      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : (unlocked ? '☆☆☆' : '🔒');
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'stage-tile';
      if (stars > 0) tile.classList.add('cleared');
      if (st.id === nextStageId && stars === 0) tile.classList.add('current-next');
      tile.disabled = !unlocked;
      tile.dataset.stageId = String(st.id);
      tile.innerHTML = `
        <div class="stage-tile-top">
          <span class="stage-num-badge">STAGE ${st.id}</span>
          <span class="stage-stars">${starStr}</span>
        </div>
        <div class="stage-tile-title">${st.title}</div>
        <div class="stage-tile-sub">${st.subtitle}</div>
        <div class="stage-tile-goal">목표 ${st.goal}건 · ${st.timeLimit}초</div>
      `;
      tile.addEventListener('click', () => {
        A.playUiClick();
        startCampaignStage(st.id);
      });
      stageGrid.appendChild(tile);
    });
  }

  function showScreen(name) {
    screenLobby.classList.toggle('screen-active', name === 'lobby');
    screenGame.classList.toggle('screen-active', name === 'game');
  }

  /* ==================== GAME SESSION START ==================== */
  function getEndlessConfig(processedCount) {
    if (processedCount < 3) {
      return {
        services: ['regular', 'registered'],
        stamps: ['fragile'],
        regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
        tiers: ['light', 'standard', 'heavy'],
        allowDoubleStamp: false
      };
    }
    if (processedCount < 7) {
      return {
        services: ['regular', 'registered', 'express'],
        stamps: ['fragile', 'cold', 'care'],
        regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju'],
        tiers: ['light', 'standard', 'heavy', 'jumbo'],
        allowDoubleStamp: false
      };
    }
    return {
      services: ['regular', 'registered', 'express', 'intl'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl'],
      tiers: ['light', 'standard', 'heavy', 'jumbo'],
      allowDoubleStamp: true,
      doubleStampRate: Math.min(0.55, 0.28 + processedCount * 0.015)
    };
  }

  function startCampaignStage(stageId) {
    const stage = D.STAGES.find((s) => s.id === stageId) || D.STAGES[0];
    stopTimer();
    closeAllModals();

    game = {
      mode: 'campaign',
      stage,
      running: true,
      timeLeft: stage.timeLimit,
      maxTime: stage.timeLimit,
      hearts: stage.hearts,
      maxHearts: stage.hearts,
      score: 0,
      processed: 0,
      mistakes: 0,
      combo: 0,
      maxCombo: 0,
      seq: 1,
      current: null,
      nextParcel: null,
      // Current parcel work state
      weighed: false,
      selectedService: null,
      stampsApplied: [],
      handlingApplied: new Set(),
      busy: false
    };

    game.current = D.generateParcel(stage, game.seq++);
    game.nextParcel = D.generateParcel(stage, game.seq++);
    autoApplySingleServiceIfNeeded();

    showScreen('game');
    syncAvailableTools();
    renderAllGameUI();
    setFeedback('Stage ' + stage.id, stage.tip, 'info');
    startTimer();
  }

  function startEndlessMode() {
    stopTimer();
    closeAllModals();

    game = {
      mode: 'endless',
      stage: null,
      running: true,
      timeLeft: 65,
      maxTime: 90,
      hearts: 3,
      maxHearts: 3,
      score: 0,
      processed: 0,
      mistakes: 0,
      combo: 0,
      maxCombo: 0,
      seq: 1,
      current: null,
      nextParcel: null,
      weighed: false,
      selectedService: null,
      stampsApplied: [],
      handlingApplied: new Set(),
      busy: false
    };

    game.current = D.generateParcel(getEndlessConfig(0), game.seq++);
    game.nextParcel = D.generateParcel(getEndlessConfig(1), game.seq++);

    showScreen('game');
    syncAvailableTools();
    renderAllGameUI();
    setFeedback('무한 러시', '완벽 처리 시 보너스 시간 추가! 최고 점수와 최대 연속 기록에 도전하세요!', 'fever');
    startTimer();
  }

  function autoApplySingleServiceIfNeeded() {
    // Stage 1 has only 'regular' service unlocked, auto-select it for smooth onboarding
    if (game && game.mode === 'campaign' && game.stage.services.length === 1) {
      game.selectedService = game.stage.services[0];
    }
  }

  function syncAvailableTools() {
    if (!game) return;
    const cfg = game.mode === 'campaign' ? game.stage : {
      services: ['regular', 'registered', 'express', 'intl'],
      stamps: ['fragile', 'cold', 'care'],
      regions: ['metro', 'chungcheong', 'yeongnam', 'honam', 'jeju', 'intl']
    };

    serviceButtonsEl.querySelectorAll('.service-btn').forEach((btn) => {
      const id = btn.dataset.serviceId;
      btn.disabled = !cfg.services.includes(id);
    });

    handlingButtonsEl.querySelectorAll('.handling-btn').forEach((btn) => {
      const id = btn.dataset.handlingId;
      btn.disabled = !cfg.stamps.includes(id);
    });

    binsGridEl.querySelectorAll('.bin-btn').forEach((btn) => {
      const id = btn.dataset.regionId;
      btn.disabled = !cfg.regions.includes(id);
    });
  }

  /* ==================== TIMER LOOP ==================== */
  function startTimer() {
    stopTimer();
    lastFrameTs = performance.now();
    lastUrgentSec = -1;

    function tick(now) {
      if (!game || !game.running) return;
      const dt = Math.min(0.1, (now - lastFrameTs) / 1000);
      lastFrameTs = now;
      game.timeLeft = Math.max(0, game.timeLeft - dt);

      hudTimer.textContent = `${game.timeLeft.toFixed(1)}s`;
      const urgent = game.timeLeft <= 12;
      hudTimerBox.classList.toggle('urgent', urgent);
      if (urgent) {
        const sec = Math.ceil(game.timeLeft);
        if (sec !== lastUrgentSec && sec > 0) {
          lastUrgentSec = sec;
          A.playTick();
        }
      }

      if (game.timeLeft <= 0) {
        endSession(false, '제한 시간이 종료되었습니다!');
        return;
      }

      timerRaf = requestAnimationFrame(tick);
    }

    timerRaf = requestAnimationFrame(tick);
  }

  function stopTimer() {
    if (timerRaf) {
      cancelAnimationFrame(timerRaf);
      timerRaf = null;
    }
    if (weighAnimTimer) {
      clearInterval(weighAnimTimer);
      weighAnimTimer = null;
    }
  }

  /* ==================== CORE 4-STEP ACTIONS ==================== */
  function weighCurrentParcel() {
    if (!game || !game.running || game.busy || game.weighed) return;
    game.weighed = true;
    A.playScaleWeigh();

    parcelCard.classList.remove('thump');
    void parcelCard.offsetWidth;
    parcelCard.classList.add('thump');

    // Quick LED spin animation to actual grams
    const targetGrams = game.current.grams;
    let step = 0;
    if (weighAnimTimer) clearInterval(weighAnimTimer);
    weighAnimTimer = setInterval(() => {
      step++;
      if (!game || !game.current) {
        clearInterval(weighAnimTimer);
        return;
      }
      if (step < 5) {
        const fake = Math.max(10, Math.round(targetGrams * (0.55 + Math.random() * 0.65)));
        lcdWeight.textContent = `${fake.toLocaleString()}g`;
      } else {
        clearInterval(weighAnimTimer);
        weighAnimTimer = null;
        renderScaleAndTariff();
      }
    }, 32);

    renderParcel();
    renderStepTracker();
    renderScaleAndTariff();

    const p = game.current;
    setFeedback(
      '측정 완료',
      `${p.grams.toLocaleString()}g (${p.tier.label} 기본 ${p.tier.fee.toLocaleString()}원) + ${p.service.label}(${p.service.desc}) 우표를 붙이세요!`,
      'info'
    );
  }

  function applyServiceLabel(serviceId) {
    if (!game || !game.running || game.busy) return;
    const btn = serviceButtonsEl.querySelector(`[data-service-id="${serviceId}"]`);
    if (btn && btn.disabled) return;

    game.selectedService = serviceId;
    A.playLabelApply();
    renderParcel();
    renderToolSelections();
    renderStepTracker();
    renderScaleAndTariff();
  }

  function addPostageStamp(value) {
    if (!game || !game.running || game.busy) return;
    if (!game.weighed) {
      nudgeWeighFirst();
      return;
    }
    if (game.stampsApplied.length >= 10) {
      setFeedback('우표 가득', '우표가 너무 많습니다! [우표 초기화] 후 다시 붙여주세요.', 'warn');
      A.playError();
      return;
    }

    game.stampsApplied.push(value);
    A.playStampStick(game.stampsApplied.length);
    renderParcel();
    renderScaleAndTariff();
    renderStepTracker();
  }

  function clearPostageStamps() {
    if (!game || !game.running || game.busy) return;
    if (game.stampsApplied.length === 0) return;
    game.stampsApplied = [];
    A.playStampReset();
    renderParcel();
    renderScaleAndTariff();
    renderStepTracker();
  }

  function toggleHandlingStamp(stampId) {
    if (!game || !game.running || game.busy) return;
    const btn = handlingButtonsEl.querySelector(`[data-handling-id="${stampId}"]`);
    if (btn && btn.disabled) return;

    if (game.handlingApplied.has(stampId)) {
      game.handlingApplied.delete(stampId);
      A.playStampReset();
    } else {
      game.handlingApplied.add(stampId);
      A.playInkStamp();
      parcelCard.classList.remove('slam');
      void parcelCard.offsetWidth;
      parcelCard.classList.add('slam');
    }

    renderParcel();
    renderToolSelections();
    renderStepTracker();
  }

  function nudgeWeighFirst() {
    A.playError();
    parcelCard.classList.remove('shake');
    void parcelCard.offsetWidth;
    parcelCard.classList.add('shake');
    setFeedback('저울 먼저!', '먼저 우편물을 클릭하거나 저울에 올려 무게를 측정하세요! (Space)', 'warn');
  }

  function getAttachedPostageSum() {
    if (!game) return 0;
    return game.stampsApplied.reduce((a, b) => a + b, 0);
  }

  function dispatchToRegion(regionId) {
    if (!game || !game.running || game.busy) return;
    const binBtn = binsGridEl.querySelector(`[data-region-id="${regionId}"]`);
    if (binBtn && binBtn.disabled) return;

    if (!game.weighed) {
      nudgeWeighFirst();
      return;
    }

    const p = game.current;
    const errors = [];

    // Check 1: Service Label
    if (game.selectedService !== p.service.id) {
      const selName = game.selectedService ? D.getService(game.selectedService).label : '미부착';
      errors.push(`라벨 오류(필요: ${p.service.label}, 현재: ${selName})`);
    }

    // Check 2: Exact Postage
    const attached = getAttachedPostageSum();
    if (attached !== p.requiredPostage) {
      errors.push(`요금 오차(필요 ${p.requiredPostage.toLocaleString()}원 / 부착 ${attached.toLocaleString()}원)`);
    }

    // Check 3: Handling Stamps (exact set match)
    const reqSet = new Set(p.requiredStamps);
    const missing = [...reqSet].filter((s) => !game.handlingApplied.has(s));
    const extra = [...game.handlingApplied].filter((s) => !reqSet.has(s));
    if (missing.length > 0) {
      const names = missing.map((id) => D.getHandlingStamp(id).label).join('·');
      errors.push(`${names} 스탬프 누락`);
    }
    if (extra.length > 0) {
      const names = extra.map((id) => D.getHandlingStamp(id).label).join('·');
      errors.push(`불필요한 ${names} 스탬프`);
    }

    // Check 4: Region Bin
    if (regionId !== p.region.id) {
      errors.push(`권역 오분류(${p.address} → ${p.region.label})`);
    }

    // Visual chute pulse
    if (binBtn) {
      binBtn.classList.remove('bin-hit');
      void binBtn.offsetWidth;
      binBtn.classList.add('bin-hit');
    }

    A.playBinShoot();

    if (errors.length === 0) {
      handlePerfectDispatch(p);
    } else {
      handleMistakeDispatch(errors);
    }
  }

  function handlePerfectDispatch(parcel) {
    game.busy = true;
    game.processed += 1;
    game.combo += 1;
    game.maxCombo = Math.max(game.maxCombo, game.combo);

    const isFever = game.combo >= 5;
    const basePoints = 200 + parcel.requiredStamps.length * 60 + (parcel.service.extraFee > 0 ? 50 : 0);
    const comboBonus = Math.min(game.combo - 1, 10) * 35;
    const earned = (basePoints + comboBonus) * (isFever ? 2 : 1);
    game.score += earned;

    if (game.combo === 5) {
      A.playFever();
      spawnFloatText(`🔥 FEVER x2! +${earned}`, 'fever');
    } else {
      A.playPerfect(game.combo);
      spawnFloatText(isFever ? `🔥 특급 완벽! +${earned}` : `✨ 완벽 처리! +${earned}`, isFever ? 'fever' : 'ok');
    }

    if (game.mode === 'endless') {
      const bonusTime = Math.max(2.6, 4.8 - Math.floor(game.processed / 6) * 0.35);
      game.timeLeft = Math.min(game.maxTime, game.timeLeft + bonusTime);
      setFeedback(
        isFever ? `FEVER ${game.combo}연속` : `${game.combo}연속 성공`,
        `${D.PRAISE_LINES[game.processed % D.PRAISE_LINES.length]} (+${bonusTime.toFixed(1)}초)`,
        isFever ? 'fever' : 'ok'
      );
    } else {
      setFeedback(
        isFever ? `FEVER ${game.combo}연속` : `${game.combo}연속 완벽`,
        D.PRAISE_LINES[game.processed % D.PRAISE_LINES.length],
        isFever ? 'fever' : 'ok'
      );
    }

    parcelCard.classList.add('shoot-out');
    renderHud();

    setTimeout(() => {
      if (!game || !game.running) return;
      if (game.mode === 'campaign' && game.processed >= game.stage.goal) {
        endSession(true, `목표 ${game.stage.goal}건을 모두 완수했습니다!`);
        return;
      }
      advanceToNextParcel();
    }, 220);
  }

  function handleMistakeDispatch(errors) {
    game.busy = true;
    game.mistakes += 1;
    game.combo = 0;
    game.hearts = Math.max(0, game.hearts - 1);

    A.playError();
    spawnFloatText('반송! ' + errors[0], 'err');
    setFeedback('오처리 반송', errors.join(' / '), 'err');

    parcelCard.classList.remove('shake');
    void parcelCard.offsetWidth;
    parcelCard.classList.add('shake');
    renderHud();

    setTimeout(() => {
      if (!game || !game.running) return;
      if (game.hearts <= 0) {
        endSession(false, '민원 방어 게이지가 모두 소진되었습니다!');
        return;
      }
      advanceToNextParcel();
    }, 340);
  }

  function advanceToNextParcel() {
    if (!game) return;
    parcelCard.classList.remove('shoot-out', 'shake', 'thump', 'slam');
    game.current = game.nextParcel;
    const cfg = game.mode === 'campaign' ? game.stage : getEndlessConfig(game.processed + 1);
    game.nextParcel = D.generateParcel(cfg, game.seq++);
    game.weighed = false;
    game.selectedService = null;
    game.stampsApplied = [];
    game.handlingApplied = new Set();
    game.busy = false;
    autoApplySingleServiceIfNeeded();
    renderAllGameUI();
  }

  /* ==================== END SESSION & STAR RATING ==================== */
  function endSession(cleared, subtitle) {
    if (!game) return;
    game.running = false;
    stopTimer();

    const totalAttempts = game.processed + game.mistakes;
    const accuracy = totalAttempts > 0 ? Math.round((game.processed / totalAttempts) * 100) : 0;

    let isNewRecord = false;
    let earnedStars = 0;

    if (game.mode === 'campaign') {
      if (cleared) {
        const timeBonus = Math.round(game.timeLeft * 15);
        game.score += timeBonus;

        // Calculate 1~3 stars
        if (game.mistakes === 0 || (game.mistakes <= 1 && game.timeLeft >= 30)) {
          earnedStars = 3;
        } else if (accuracy >= 85 || game.timeLeft >= 15) {
          earnedStars = 2;
        } else {
          earnedStars = 1;
        }

        const prevStars = Number(saveData.stageStars[String(game.stage.id)] || 0);
        const prevScore = Number(saveData.stageBestScores[String(game.stage.id)] || 0);
        if (earnedStars > prevStars || game.score > prevScore) {
          isNewRecord = true;
        }

        saveData = S.recordStageClear(game.stage.id, earnedStars, game.score, game.processed, game.maxCombo);
        A.playStageClear();

        resultBadge.textContent = `STAGE ${game.stage.id} CLEAR`;
        resultBadge.className = 'result-badge clear';
        resultTitle.textContent = `Stage ${game.stage.id} · ${game.stage.title} 완료!`;
        resultSubtitle.textContent = `${subtitle} (시간 보너스 +${timeBonus.toLocaleString()}점)`;
        resultStars.textContent = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
        resultStars.classList.remove('hidden');

        if (game.stage.id < 10) {
          btnResNext.classList.remove('hidden');
          btnResNext.textContent = `Stage ${game.stage.id + 1} 도전 →`;
          btnResNext.dataset.nextStage = String(game.stage.id + 1);
        } else {
          btnResNext.classList.add('hidden');
        }
      } else {
        A.playGameOver();
        resultBadge.textContent = `STAGE ${game.stage.id} FAIL`;
        resultBadge.className = 'result-badge fail';
        resultTitle.textContent = '마감 실패! 다시 도전해 보세요';
        resultSubtitle.textContent = subtitle;
        resultStars.textContent = '☆☆☆';
        resultStars.classList.remove('hidden');
        btnResNext.classList.add('hidden');
      }
    } else {
      // Endless mode
      const prevBest = saveData.endlessBestScore || 0;
      const prevStreak = saveData.endlessMaxStreak || 0;
      if (game.score > prevBest || game.maxCombo > prevStreak) {
        isNewRecord = true;
      }
      saveData = S.recordEndlessRun(game.score, game.maxCombo, game.processed);
      A.playStageClear();

      resultBadge.textContent = '무한 러시 마감';
      resultBadge.className = 'result-badge endless';
      resultTitle.textContent = `총 ${game.processed}건 처리 완료!`;
      resultSubtitle.textContent = subtitle;
      resultStars.classList.add('hidden');
      btnResNext.classList.add('hidden');
    }

    resScore.textContent = `${game.score.toLocaleString()}점`;
    resProcessed.textContent = `${game.processed}건`;
    resStreak.textContent = `${game.maxCombo}연속`;
    resAccuracy.textContent = `${game.mistakes}오류 · ${accuracy}%`;
    resRecordNote.classList.toggle('hidden', !isNewRecord);

    modalResult.classList.remove('hidden');
  }

  /* ==================== UI RENDERING ==================== */
  function renderAllGameUI() {
    renderHud();
    renderParcel();
    renderToolSelections();
    renderScaleAndTariff();
    renderStepTracker();
  }

  function renderHud() {
    if (!game) return;
    if (game.mode === 'campaign') {
      hudModeTitle.textContent = `Stage ${game.stage.id} · ${game.stage.title}`;
      hudGoalText.textContent = `목표 ${game.processed} / ${game.stage.goal}건`;
    } else {
      hudModeTitle.textContent = '무한 러시 모드';
      hudGoalText.textContent = `처리 ${game.processed}건 · 최고 ${Math.max(saveData.endlessBestScore, game.score).toLocaleString()}점`;
    }

    hudTimer.textContent = `${game.timeLeft.toFixed(1)}s`;
    hudScore.textContent = game.score.toLocaleString();
    hudCombo.textContent = game.combo >= 5 ? `🔥${game.combo}` : String(game.combo);
    hudComboBox.classList.toggle('fever', game.combo >= 5);
    hudHearts.textContent = '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0, game.maxHearts - game.hearts));

    if (game.nextParcel) {
      const np = game.nextParcel;
      queueNextText.textContent = `${np.icon} ${np.service.shortLabel} · ${np.region.label}`;
    }
  }

  function renderParcel() {
    if (!game || !game.current) return;
    const p = game.current;

    parcelCard.className = `parcel-card shape-${p.shape}`;
    parcelIcon.textContent = p.icon;
    parcelTitle.textContent = p.title;
    parcelNote.textContent = `"${p.note}"`;
    parcelAddress.textContent = p.address;
    parcelPeople.textContent = `${p.sender} → ${p.recipient} (${p.trackingCode})`;

    parcelReqService.textContent = `${p.service.label} (${p.service.desc})`;
    parcelReqService.style.background = p.service.color;

    if (game.selectedService) {
      const svc = D.getService(game.selectedService);
      parcelAppliedLabel.classList.remove('hidden');
      parcelAppliedLabel.style.borderColor = svc.color;
      appliedLabelText.textContent = svc.badge;
      appliedLabelText.style.color = svc.color;
    } else {
      parcelAppliedLabel.classList.add('hidden');
    }

    // Stamps Rack
    parcelStampsRack.innerHTML = '';
    game.stampsApplied.forEach((val) => {
      const stInfo = D.STAMPS.find((s) => s.value === val);
      const el = document.createElement('span');
      el.className = 'mini-stamp';
      el.style.background = stInfo ? stInfo.color : '#3b82f6';
      el.textContent = `${val.toLocaleString()}원`;
      parcelStampsRack.appendChild(el);
    });

    // Ink Stamps Layer
    parcelInkLayer.innerHTML = '';
    game.handlingApplied.forEach((hid) => {
      const hInfo = D.getHandlingStamp(hid);
      if (!hInfo) return;
      const mark = document.createElement('span');
      mark.className = 'ink-stamp-mark';
      mark.style.color = hInfo.color;
      mark.textContent = `${hInfo.icon} ${hInfo.label}`;
      parcelInkLayer.appendChild(mark);
    });

    scaleZone.dataset.weighed = game.weighed ? 'true' : 'false';
    weighPrompt.classList.toggle('hidden', game.weighed);
    btnWeigh.classList.toggle('weighed', game.weighed);
    btnWeigh.innerHTML = game.weighed
      ? `<span>✅</span><span>측정 완료</span><kbd>Space</kbd>`
      : `<span>⚖️</span><span>저울 측정</span><kbd>Space</kbd>`;
  }

  function renderToolSelections() {
    if (!game) return;
    serviceButtonsEl.querySelectorAll('.service-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.serviceId === game.selectedService);
    });
    handlingButtonsEl.querySelectorAll('.handling-btn').forEach((btn) => {
      btn.classList.toggle('stamped', game.handlingApplied.has(btn.dataset.handlingId));
    });
  }

  function renderScaleAndTariff() {
    if (!game || !game.current) return;
    const p = game.current;
    const attached = getAttachedPostageSum();

    if (game.weighed) {
      lcdWeight.textContent = `${p.grams.toLocaleString()}g`;
      lcdTier.textContent = `${p.tier.label} (${p.tier.fee.toLocaleString()}원)`;
    } else {
      lcdWeight.textContent = '--- g';
      lcdTier.textContent = '저울에 올려주세요';
    }

    lcdPostage.textContent = `${attached.toLocaleString()}원`;
    lcdPostage.classList.remove('exact', 'over');
    if (game.weighed && attached > 0) {
      if (attached === p.requiredPostage) lcdPostage.classList.add('exact');
      else if (attached > p.requiredPostage) lcdPostage.classList.add('over');
    }

    // Highlight matching rows in the tariff table as a crisp visual aid!
    document.querySelectorAll('.tariff-row[data-tier]').forEach((row) => {
      row.classList.toggle('highlight', game.weighed && row.dataset.tier === p.tier.id);
    });
    document.querySelectorAll('.tariff-row[data-service]').forEach((row) => {
      row.classList.toggle('highlight', row.dataset.service === p.service.id);
    });
  }

  function renderStepTracker() {
    if (!game || !game.current) return;
    const p = game.current;
    const weighed = game.weighed;
    const postageReady = weighed && game.selectedService === p.service.id && getAttachedPostageSum() > 0;
    const needsStamp = game.mode === 'endless' || (game.stage && game.stage.stamps.length > 0);

    stepPill1.className = 'step-pill ' + (weighed ? 'done' : 'active');
    stepPill2.className = 'step-pill ' + (postageReady ? 'done' : (weighed ? 'active' : ''));
    stepPill3.className = 'step-pill ' + (!needsStamp ? 'done' : (postageReady ? 'active' : ''));
    stepPill4.className = 'step-pill ' + (postageReady ? 'active' : '');
  }

  function setFeedback(badge, text, tone = 'info') {
    feedbackBadge.textContent = badge;
    feedbackBadge.className = 'fb-badge' + (tone !== 'info' ? ` ${tone}` : '');
    feedbackText.textContent = text;
  }

  function spawnFloatText(text, tone = 'ok') {
    const el = document.createElement('div');
    el.className = `fx-float ${tone}`;
    el.textContent = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  /* ==================== MODALS (CERT & HELP) ==================== */
  function openCertModal() {
    saveData = S.load();
    inputPlayerName.value = saveData.playerName || '동네 에이스';
    const sessionSummary = game
      ? (game.mode === 'campaign' ? `Stage ${game.stage.id} (${game.score.toLocaleString()}점)` : `무한 ${game.score.toLocaleString()}점`)
      : null;
    C.renderToCanvas(certCanvas, saveData, sessionSummary);
    modalCert.classList.remove('hidden');
  }

  function closeAllModals() {
    modalResult.classList.add('hidden');
    modalCert.classList.add('hidden');
    modalHelp.classList.add('hidden');
  }

  /* ==================== DRAG & DROP (MOUSE + TOUCH POINTER) ==================== */
  function clearDropHighlights() {
    scalePlate.classList.remove('drop-hover');
    binsGridEl.querySelectorAll('.bin-btn').forEach((b) => b.classList.remove('drop-hover'));
  }

  function findDropTarget(x, y) {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const bin = el.closest && el.closest('.bin-btn');
      if (bin && !bin.disabled) return { type: 'bin', el: bin, regionId: bin.dataset.regionId };
      const plate = el.closest && el.closest('#scale-plate');
      if (plate) return { type: 'scale', el: plate };
    }
    return null;
  }

  function onParcelPointerDown(e) {
    if (!game || !game.running || game.busy) return;
    if (e.button !== undefined && e.button !== 0) return;

    dragState = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId
    };
    try { parcelCard.setPointerCapture(e.pointerId); } catch {}
  }

  function onParcelPointerMove(e) {
    if (!dragState.active || !game || !game.running) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > 10) {
      dragState.moved = true;
      parcelCard.classList.add('dragging');
      dragGhost.textContent = `${game.current.icon} ${game.current.title}`;
      dragGhost.classList.remove('hidden');
    }
    if (dragState.moved) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      clearDropHighlights();
      const target = findDropTarget(e.clientX, e.clientY);
      if (target) {
        if (target.type === 'bin' && game.weighed) target.el.classList.add('drop-hover');
        if (target.type === 'scale' && !game.weighed) scalePlate.classList.add('drop-hover');
      }
    }
  }

  function onParcelPointerUp(e) {
    if (!dragState.active) return;
    const wasMoved = dragState.moved;
    dragState.active = false;
    dragState.moved = false;

    parcelCard.classList.remove('dragging');
    dragGhost.classList.add('hidden');
    clearDropHighlights();

    if (!game || !game.running || game.busy) return;

    if (!wasMoved) {
      // Simple tap/click on parcel weighs it if not weighed yet
      if (!game.weighed) {
        weighCurrentParcel();
      }
      return;
    }

    const target = findDropTarget(e.clientX, e.clientY);
    if (!target) return;
    if (target.type === 'scale' && !game.weighed) {
      weighCurrentParcel();
    } else if (target.type === 'bin') {
      dispatchToRegion(target.regionId);
    }
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents() {
    // Lobby buttons
    btnPlayNext.addEventListener('click', () => {
      A.playUiClick();
      const id = Number(btnPlayNext.dataset.stageId || 1);
      startCampaignStage(id);
    });

    $('btn-play-endless').addEventListener('click', () => {
      A.playUiClick();
      startEndlessMode();
    });

    $('btn-lobby-cert').addEventListener('click', () => {
      A.playUiClick();
      openCertModal();
    });

    $('btn-lobby-help').addEventListener('click', () => {
      A.playUiClick();
      modalHelp.classList.remove('hidden');
    });

    btnLobbyMute.addEventListener('click', toggleMute);
    btnGameMute.addEventListener('click', toggleMute);

    // Game HUD buttons
    $('btn-game-home').addEventListener('click', () => {
      A.playUiClick();
      stopTimer();
      game = null;
      closeAllModals();
      renderLobby();
      showScreen('lobby');
    });

    $('btn-game-tariff').addEventListener('click', () => {
      A.playUiClick();
      modalHelp.classList.remove('hidden');
    });

    $('btn-game-retry').addEventListener('click', () => {
      A.playUiClick();
      if (!game) return;
      if (game.mode === 'campaign') startCampaignStage(game.stage.id);
      else startEndlessMode();
    });

    // Scale & Stamp Clear
    btnWeigh.addEventListener('click', weighCurrentParcel);
    $('btn-stamp-clear').addEventListener('click', clearPostageStamps);

    // Pointer drag on parcel
    parcelCard.addEventListener('pointerdown', onParcelPointerDown);
    parcelCard.addEventListener('pointermove', onParcelPointerMove);
    parcelCard.addEventListener('pointerup', onParcelPointerUp);
    parcelCard.addEventListener('pointercancel', onParcelPointerUp);

    // Result Modal buttons
    btnResNext.addEventListener('click', () => {
      A.playUiClick();
      const nextId = Number(btnResNext.dataset.nextStage || 1);
      startCampaignStage(nextId);
    });

    $('btn-res-retry').addEventListener('click', () => {
      A.playUiClick();
      if (!game) return;
      if (game.mode === 'campaign') startCampaignStage(game.stage.id);
      else startEndlessMode();
    });

    $('btn-res-cert').addEventListener('click', () => {
      A.playUiClick();
      openCertModal();
    });

    $('btn-res-lobby').addEventListener('click', () => {
      A.playUiClick();
      stopTimer();
      game = null;
      closeAllModals();
      renderLobby();
      showScreen('lobby');
    });

    // Certificate Modal buttons
    $('btn-cert-apply-name').addEventListener('click', () => {
      A.playUiClick();
      saveData = S.setPlayerName(inputPlayerName.value);
      C.renderToCanvas(certCanvas, saveData);
    });

    inputPlayerName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        saveData = S.setPlayerName(inputPlayerName.value);
        C.renderToCanvas(certCanvas, saveData);
      }
    });

    $('btn-cert-download').addEventListener('click', () => {
      A.playUiClick();
      saveData = S.setPlayerName(inputPlayerName.value);
      C.renderToCanvas(certCanvas, saveData);
      C.downloadPng(saveData);
    });

    $('btn-cert-close').addEventListener('click', () => modalCert.classList.add('hidden'));
    $('btn-cert-done').addEventListener('click', () => modalCert.classList.add('hidden'));

    // Help Modal buttons
    $('btn-help-close').addEventListener('click', () => modalHelp.classList.add('hidden'));
    $('btn-help-ok').addEventListener('click', () => modalHelp.classList.add('hidden'));

    // Keyboard shortcuts
    window.addEventListener('keydown', onKeyDown);
  }

  function onKeyDown(e) {
    // Ignore when typing in input
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (!modalHelp.classList.contains('hidden')) modalHelp.classList.add('hidden');
      else if (!modalCert.classList.contains('hidden')) modalCert.classList.add('hidden');
      return;
    }

    if (k === 'm') {
      toggleMute();
      return;
    }

    if (k === 'h' || e.key === '?') {
      modalHelp.classList.toggle('hidden');
      return;
    }

    if (!game || !game.running || game.busy) return;
    if (!modalResult.classList.contains('hidden') || !modalCert.classList.contains('hidden') || !modalHelp.classList.contains('hidden')) return;

    if (e.code === 'Space') {
      e.preventDefault();
      weighCurrentParcel();
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      clearPostageStamps();
      return;
    }

    const svcMap = { q: 'regular', w: 'registered', e: 'express', r: 'intl' };
    if (svcMap[k]) {
      applyServiceLabel(svcMap[k]);
      return;
    }

    const stampMap = { z: 400, x: 500, c: 1000, v: 2000, b: 5000 };
    if (stampMap[k]) {
      addPostageStamp(stampMap[k]);
      return;
    }

    const handlingMap = { a: 'fragile', s: 'cold', d: 'care' };
    if (handlingMap[k]) {
      toggleHandlingStamp(handlingMap[k]);
      return;
    }

    const regionMap = { '1': 'metro', '2': 'chungcheong', '3': 'yeongnam', '4': 'honam', '5': 'jeju', '6': 'intl' };
    if (regionMap[e.key]) {
      dispatchToRegion(regionMap[e.key]);
    }
  }

  // Expose tiny read-only helper for QA / inspection without polluting gameplay
  window.__POST_GAME_DEBUG__ = {
    getState: () => game,
    getSave: () => S.load()
  };

  init();
})();
