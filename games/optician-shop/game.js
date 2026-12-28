/**
 * OpticianShopGame - Main game engine for '동네 안경점: 시력검사·렌즈 도수·코받침 교정 마스터'
 * Supports Campaign (Stage 1~10), Infinite Mode, 4 interactive stations, PC & Mobile controls, localStorage save.
 */
(function (global) {
  'use strict';

  const SAVE_KEY = 'optician_shop_save_v1';
  const Audio = global.OpticianAudio;
  const Data = global.OpticianData;
  const Cert = global.OpticianCertificate;

  const DEFAULT_SAVE = {
    unlockedStage: 1,
    stageStars: {},
    stageBest: {},
    infiniteBestScore: 0,
    infiniteMaxStreak: 0,
    totalCustomersServed: 0,
    totalStepsCompleted: 0,
    totalAccuracySum: 0,
    holderName: ''
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, stageStars: {}, stageBest: {} };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        stageStars: { ...(parsed.stageStars || {}) },
        stageBest: { ...(parsed.stageBest || {}) }
      };
    } catch (_) {
      return { ...DEFAULT_SAVE, stageStars: {}, stageBest: {} };
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function starSvg(earned) {
    return `<svg class="star-svg ${earned ? 'earned' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5-4.8-4.6 6.6-.9z" fill="currentColor"/></svg>`;
  }

  const state = {
    save: loadSave(),
    screen: 'home', // 'home' | 'game'
    mode: 'campaign', // 'campaign' | 'infinite'
    stageId: 1,
    stageConfig: null,

    running: false,
    transitioning: false,
    timeLeft: 0,
    timeMax: 75,
    score: 0,
    combo: 0,
    customersServedInRun: 0,
    runStepsCount: 0,
    runAccuracySum: 0,

    customerIndex: 0,
    customer: null,
    order: null,
    stepIndex: 0,
    stepGrades: [],

    // Station 1: Exam
    exam: {
      targetDiopter: -2.0,
      currentDiopter: -0.5,
      pool: null,
      answerId: '',
      attempts: 0
    },

    // Station 2: Lens
    lens: {
      currentDiopter: -2.0,
      selectedCoating: 'clear',
      progress: 0, // 0..108
      heat: 0,     // 0..100
      overheated: false,
      holding: false,
      angle: 0,
      sweetStart: 84,
      sweetEnd: 98,
      sparks: []
    },

    // Station 3: Alignment
    align: {
      left: 0,
      nose: 0,
      right: 0,
      activePart: 'left',
      snapped: { left: false, nose: false, right: false },
      draggingPart: null,
      dragStartY: 0,
      dragStartX: 0,
      dragStartVal: 0
    },

    // Station 4: Clean & Polish
    clean: {
      phase: 'bath', // 'bath' | 'polish'
      bathProgress: 0,
      bathHolding: false,
      bathDoneScore: 100,
      bubbles: [],
      polishPct: 0,
      polishing: false,
      clothX: 230,
      clothY: 105,
      smudgeCanvas: null,
      smudgeCtx: null,
      totalLensPixels: 1,
      keysHeld: {}
    },

    toastTimer: null,
    rafId: null,
    lastFrameTs: 0
  };

  // DOM Cache
  const $ = (id) => document.getElementById(id);

  const dom = {
    viewHome: $('viewHome'),
    viewGame: $('viewGame'),
    brandBtn: $('brandBtn'),
    certHeaderBtn: $('certHeaderBtn'),
    helpBtn: $('helpBtn'),
    muteBtn: $('muteBtn'),
    muteIconOn: $('muteIconOn'),
    muteIconOff: $('muteIconOff'),
    muteLabel: $('muteLabel'),

    startCampaignBtn: $('startCampaignBtn'),
    startInfiniteBtn: $('startInfiniteBtn'),
    homeNextStageMeta: $('homeNextStageMeta'),
    homeInfiniteMeta: $('homeInfiniteMeta'),
    homeStarsVal: $('homeStarsVal'),
    homeBestScoreVal: $('homeBestScoreVal'),
    homeMaxStreakVal: $('homeMaxStreakVal'),
    homeTotalServedVal: $('homeTotalServedVal'),
    openCertFromHomeBtn: $('openCertFromHomeBtn'),
    stageGrid: $('stageGrid'),

    exitToLobbyBtn: $('exitToLobbyBtn'),
    quickRetryBtn: $('quickRetryBtn'),
    hudModeLabel: $('hudModeLabel'),
    hudQueueLabel: $('hudQueueLabel'),
    hudTimeVal: $('hudTimeVal'),
    hudTimeBar: $('hudTimeBar'),
    hudScoreVal: $('hudScoreVal'),
    hudComboVal: $('hudComboVal'),

    customerAvatar: $('customerAvatar'),
    customerName: $('customerName'),
    customerTag: $('customerTag'),
    customerQuote: $('customerQuote'),
    specDiopter: $('specDiopter'),
    specCoating: $('specCoating'),
    specFrame: $('specFrame'),
    stepPipeline: $('stepPipeline'),

    stationStepTag: $('stationStepTag'),
    stationTitle: $('stationTitle'),
    stationHint: $('stationHint'),
    stationToast: $('stationToast'),

    stationExam: $('stationExam'),
    examTargetLineLabel: $('examTargetLineLabel'),
    examChartCanvas: $('examChartCanvas'),
    examRowTop: $('examRowTop'),
    examRowMid: $('examRowMid'),
    examTargetGlyph: $('examTargetGlyph'),
    examCueDot: $('examCueDot'),
    examCustomerFeedback: $('examCustomerFeedback'),
    examDiopterVal: $('examDiopterVal'),
    examDiopterRange: $('examDiopterRange'),
    dialDecBtn: $('dialDecBtn'),
    dialIncBtn: $('dialIncBtn'),
    examAnswerPrompt: $('examAnswerPrompt'),
    examChoices: $('examChoices'),

    stationLens: $('stationLens'),
    edgerCanvas: $('edgerCanvas'),
    grindProgressVal: $('grindProgressVal'),
    grindSweetZone: $('grindSweetZone'),
    grindProgressFill: $('grindProgressFill'),
    grindHeatVal: $('grindHeatVal'),
    grindHeatFill: $('grindHeatFill'),
    lensTargetDiopterHint: $('lensTargetDiopterHint'),
    lensDiopterMinus: $('lensDiopterMinus'),
    lensCurrentDiopter: $('lensCurrentDiopter'),
    lensDiopterPlus: $('lensDiopterPlus'),
    lensTargetCoatingHint: $('lensTargetCoatingHint'),
    coatingPicker: $('coatingPicker'),
    grindHoldBtn: $('grindHoldBtn'),
    grindConfirmBtn: $('grindConfirmBtn'),

    stationAlign: $('stationAlign'),
    levelBubble: $('levelBubble'),
    levelStatusText: $('levelStatusText'),
    alignSvg: $('alignSvg'),
    svgLeftTemple: $('svgLeftTemple'),
    svgRightTemple: $('svgRightTemple'),
    svgNosePad: $('svgNosePad'),
    handleLeftTemple: $('handleLeftTemple'),
    handleRightTemple: $('handleRightTemple'),
    handleNosePad: $('handleNosePad'),
    alignLeftVal: $('alignLeftVal'),
    alignNoseVal: $('alignNoseVal'),
    alignRightVal: $('alignRightVal'),
    alignLeftRange: $('alignLeftRange'),
    alignNoseRange: $('alignNoseRange'),
    alignRightRange: $('alignRightRange'),
    alignConfirmBtn: $('alignConfirmBtn'),

    stationClean: $('stationClean'),
    cleanPhaseBath: $('cleanPhaseBath'),
    cleanPhasePolish: $('cleanPhasePolish'),
    bathCanvas: $('bathCanvas'),
    bathVal: $('bathVal'),
    bathFill: $('bathFill'),
    bathHoldBtn: $('bathHoldBtn'),
    polishPct: $('polishPct'),
    polishCanvas: $('polishCanvas'),
    polishBarFill: $('polishBarFill'),

    resultModal: $('resultModal'),
    resultBadge: $('resultBadge'),
    resultTitle: $('resultTitle'),
    resultStars: $('resultStars'),
    resultSubtitle: $('resultSubtitle'),
    resScore: $('resScore'),
    resServed: $('resServed'),
    resAccuracy: $('resAccuracy'),
    resBest: $('resBest'),
    resultNextBtn: $('resultNextBtn'),
    resultRetryBtn: $('resultRetryBtn'),
    resultCertBtn: $('resultCertBtn'),
    resultHomeBtn: $('resultHomeBtn'),

    certModal: $('certModal'),
    closeCertModalBtn: $('closeCertModalBtn'),
    closeCertBottomBtn: $('closeCertBottomBtn'),
    certHolderInput: $('certHolderInput'),
    refreshCertBtn: $('refreshCertBtn'),
    certPreviewCanvas: $('certPreviewCanvas'),
    downloadCertBtn: $('downloadCertBtn'),

    helpModal: $('helpModal'),
    closeHelpBtn: $('closeHelpBtn'),
    closeHelpBottomBtn: $('closeHelpBottomBtn')
  };

  /* -------------------- UI HELPERS -------------------- */

  function updateMuteUi() {
    const muted = Audio.muted;
    dom.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    dom.muteIconOn.classList.toggle('hidden', muted);
    dom.muteIconOff.classList.toggle('hidden', !muted);
    dom.muteLabel.textContent = muted ? '음소거' : '소리 켬';
  }

  function showToast(text, kind = 'ok') {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.stationToast.textContent = text;
    dom.stationToast.className = `station-toast show ${kind}`;
    state.toastTimer = setTimeout(() => {
      dom.stationToast.classList.remove('show');
    }, 1500);
  }

  function switchView(name) {
    state.screen = name;
    dom.viewHome.classList.toggle('active', name === 'home');
    dom.viewGame.classList.toggle('active', name === 'game');
    if (name === 'home') {
      stopLoopsAndAudio();
      renderHome();
    }
  }

  function stopLoopsAndAudio() {
    state.running = false;
    state.lens.holding = false;
    state.clean.bathHolding = false;
    Audio.stopGrind();
    Audio.stopUltrasonic();
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  /* -------------------- HOME & STAGE SELECT -------------------- */

  function renderHome() {
    const save = state.save;
    const totalStars = Object.values(save.stageStars).reduce((a, b) => a + b, 0);
    const nextStage = clamp(save.unlockedStage || 1, 1, Data.STAGES.length);

    dom.homeNextStageMeta.textContent = `Stage ${nextStage}`;
    dom.homeInfiniteMeta.textContent = `최고 ${save.infiniteBestScore.toLocaleString()}점`;
    dom.homeStarsVal.textContent = `${totalStars} / ${Data.STAGES.length * 3}`;
    dom.homeBestScoreVal.textContent = save.infiniteBestScore.toLocaleString();
    dom.homeMaxStreakVal.textContent = `${save.infiniteMaxStreak}명`;
    dom.homeTotalServedVal.textContent = `${save.totalCustomersServed}명`;

    dom.stageGrid.innerHTML = '';
    Data.STAGES.forEach((st) => {
      const unlocked = st.id <= save.unlockedStage;
      const earned = save.stageStars[st.id] || 0;
      const best = save.stageBest[st.id] || 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-tile ${earned > 0 ? 'cleared' : ''} ${!unlocked ? 'locked' : ''}`;
      btn.disabled = !unlocked;
      btn.setAttribute('role', 'listitem');
      btn.dataset.stageId = String(st.id);

      const starsHtml = [1, 2, 3].map((n) => starSvg(earned >= n)).join('');
      btn.innerHTML = `
        <div class="stage-num-row">
          <span class="stage-num">STAGE ${String(st.id).padStart(2, '0')}</span>
          <span class="stage-stars" aria-label="별 ${earned}개">${starsHtml}</span>
        </div>
        <div class="stage-name">${st.name}</div>
        <div class="stage-meta">${st.customersCount}명 · ${st.timeLimit}초</div>
        <div class="stage-best">${unlocked ? (best > 0 ? `최고 ${best.toLocaleString()}점` : st.subtitle) : '이전 스테이지 클리어 필요'}</div>
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          Audio.selectTap();
          startCampaignStage(st.id);
        });
      }
      dom.stageGrid.appendChild(btn);
    });
  }

  /* -------------------- RUN LIFECYCLE -------------------- */

  function startCampaignStage(stageId) {
    const cfg = Data.STAGES.find((s) => s.id === stageId) || Data.STAGES[0];
    state.mode = 'campaign';
    state.stageId = cfg.id;
    state.stageConfig = cfg;
    beginRun(cfg.timeLimit);
  }

  function startInfiniteMode() {
    state.mode = 'infinite';
    state.stageId = 0;
    state.stageConfig = {
      id: 0,
      name: '무한 영업 모드',
      customersCount: Infinity,
      timeLimit: 55,
      steps: ['exam', 'lens', 'align', 'clean'],
      diopterTol: 0.25,
      alignTol: 2,
      grindSpeed: 42,
      sweetWidth: 13,
      pool: Data.CUSTOMERS.map((c) => c.id)
    };
    beginRun(55);
  }

  function beginRun(initialTime) {
    hideAllModals();
    stopLoopsAndAudio();

    state.running = true;
    state.timeLeft = initialTime;
    state.timeMax = initialTime;
    state.score = 0;
    state.combo = 0;
    state.customersServedInRun = 0;
    state.runStepsCount = 0;
    state.runAccuracySum = 0;
    state.customerIndex = 0;

    switchView('game');
    spawnNextCustomer();
    updateHud();

    state.lastFrameTs = performance.now();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  function generateOrderForCustomer(customer) {
    const cfg = state.stageConfig;
    const isHard = state.mode === 'infinite'
      ? state.customersServedInRun >= 3
      : cfg.id >= 6;

    // Steps list: in infinite mode, vary smoothly (first 2 customers 3 steps, then full 4 steps)
    let steps = [...cfg.steps];
    if (state.mode === 'infinite' && state.customersServedInRun === 0) {
      steps = ['exam', 'align', 'clean'];
    } else if (state.mode === 'infinite' && state.customersServedInRun === 1) {
      steps = ['exam', 'lens', 'clean'];
    }

    // Generate realistic diopter in 0.25 steps between -5.25 and +2.25 (avoid 0.00)
    const diopterChoices = [];
    for (let d = -525; d <= 225; d += 25) {
      if (Math.abs(d) >= 50) diopterChoices.push(d / 100);
    }
    const targetDiopter = diopterChoices[Math.floor(Math.random() * diopterChoices.length)];

    // Coating & frame
    let coatingId = customer.prefCoating;
    if (isHard && Math.random() < 0.35) {
      const alt = Data.COATINGS[Math.floor(Math.random() * Data.COATINGS.length)];
      coatingId = alt.id;
    }
    const frameObj = Data.FRAMES.find((f) => f.id === customer.prefFrame) || Data.FRAMES[0];

    // Alignment initial crooked angles (non-zero)
    const minTilt = isHard ? 9 : 6;
    const maxTilt = isHard ? 21 : 16;
    const randAngle = () => {
      const mag = minTilt + Math.floor(Math.random() * (maxTilt - minTilt + 1));
      return Math.random() < 0.5 ? mag : -mag;
    };

    const grindSpeed = state.mode === 'infinite'
      ? Math.min(58, 38 + state.customersServedInRun * 2.5)
      : cfg.grindSpeed;

    const sweetWidth = state.mode === 'infinite'
      ? Math.max(9, 14 - Math.floor(state.customersServedInRun / 2))
      : cfg.sweetWidth;

    const alignTol = state.mode === 'infinite'
      ? (state.customersServedInRun >= 5 ? 1 : 2)
      : cfg.alignTol;

    return {
      steps,
      targetDiopter,
      diopterRevealed: !steps.includes('exam'),
      coatingId,
      frame: frameObj,
      initAlign: { left: randAngle(), nose: randAngle(), right: randAngle() },
      grindSpeed,
      sweetWidth,
      alignTol,
      diopterTol: cfg.diopterTol || 0.25
    };
  }

  function spawnNextCustomer() {
    const poolIds = state.stageConfig.pool;
    const prevId = state.customer ? state.customer.id : null;
    const candidates = poolIds.filter((id) => id !== prevId);
    const pickedId = candidates[Math.floor(Math.random() * candidates.length)] || poolIds[0];
    const customer = Data.CUSTOMERS.find((c) => c.id === pickedId) || Data.CUSTOMERS[0];

    state.customer = customer;
    state.order = generateOrderForCustomer(customer);
    state.stepIndex = 0;
    state.stepGrades = [];
    state.transitioning = false;

    renderCustomerCard(true);
    enterCurrentStation();
  }

  function renderCustomerCard(isCrooked) {
    const c = state.customer;
    const o = state.order;
    const coat = Data.COATINGS.find((x) => x.id === o.coatingId) || Data.COATINGS[0];

    dom.customerAvatar.innerHTML = Data.renderCustomerAvatarSvg(c, isCrooked, o.coatingId);
    dom.customerName.textContent = c.name;
    dom.customerTag.textContent = c.tag;
    dom.customerQuote.textContent = isCrooked ? c.quote : c.doneQuote;

    dom.specDiopter.textContent = o.diopterRevealed ? Data.formatDiopter(o.targetDiopter) : '검안 측정 필요';
    dom.specCoating.textContent = coat.name;
    dom.specFrame.textContent = o.frame.name;

    renderStepPipeline();
  }

  function renderStepPipeline() {
    const steps = state.order.steps;
    dom.stepPipeline.innerHTML = '';
    steps.forEach((stepKey, idx) => {
      const meta = Data.STEP_META[stepKey];
      const li = document.createElement('li');
      const isDone = idx < state.stepIndex;
      const isActive = idx === state.stepIndex;
      li.className = `pipe-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`;
      const grade = state.stepGrades[idx] || '';
      li.innerHTML = `
        <span class="pipe-left">
          <span class="pipe-num">${isDone ? '✓' : idx + 1}</span>
          <span>${meta.short}</span>
        </span>
        <span class="pipe-grade">${isDone ? grade : (isActive ? '진행 중' : '대기')}</span>
      `;
      dom.stepPipeline.appendChild(li);
    });
  }

  function enterCurrentStation() {
    Audio.stopGrind();
    Audio.stopUltrasonic();
    state.lens.holding = false;
    state.clean.bathHolding = false;

    const stepKey = state.order.steps[state.stepIndex];
    const meta = Data.STEP_META[stepKey];

    dom.stationStepTag.textContent = meta.tag;
    dom.stationTitle.textContent = meta.title;
    dom.stationHint.textContent = meta.hint;

    dom.stationExam.classList.toggle('hidden', stepKey !== 'exam');
    dom.stationLens.classList.toggle('hidden', stepKey !== 'lens');
    dom.stationAlign.classList.toggle('hidden', stepKey !== 'align');
    dom.stationClean.classList.toggle('hidden', stepKey !== 'clean');

    renderStepPipeline();

    if (stepKey === 'exam') initExamStation();
    if (stepKey === 'lens') initLensStation();
    if (stepKey === 'align') initAlignStation();
    if (stepKey === 'clean') initCleanStation();
  }

  function completeCurrentStep(accuracyPct, label) {
    if (!state.running || state.transitioning) return;
    const acc = clamp(Math.round(accuracyPct), 30, 100);
    const isPerfect = acc >= 92;

    if (acc >= 80) {
      state.combo += 1;
    } else {
      state.combo = 0;
    }

    const mult = 1 + Math.min(1.5, state.combo * 0.15);
    const gained = Math.round((140 + acc * 2.4) * mult);
    state.score += gained;
    state.runStepsCount += 1;
    state.runAccuracySum += acc;

    state.save.totalStepsCompleted += 1;
    state.save.totalAccuracySum += acc;

    const gradeText = label || (acc >= 95 ? 'PERFECT' : acc >= 82 ? 'GREAT' : 'GOOD');
    state.stepGrades[state.stepIndex] = `${gradeText}`;

    Audio.stepClear(isPerfect);
    showToast(`${gradeText} +${gained}점`, isPerfect ? 'ok' : 'warn');

    state.stepIndex += 1;
    updateHud();

    if (state.stepIndex >= state.order.steps.length) {
      finishCurrentCustomer();
    } else {
      enterCurrentStation();
    }
  }

  function finishCurrentCustomer() {
    if (state.transitioning) return;
    state.transitioning = true;
    state.customersServedInRun += 1;
    state.save.totalCustomersServed += 1;
    Audio.customerComplete();
    renderCustomerCard(false);

    // Infinite mode adds time bonus per satisfied customer
    if (state.mode === 'infinite') {
      const bonusSec = Math.max(11, 20 - Math.floor(state.customersServedInRun * 0.7));
      state.timeLeft = Math.min(state.timeMax + 15, state.timeLeft + bonusSec);
      if (state.customersServedInRun > state.save.infiniteMaxStreak) {
        state.save.infiniteMaxStreak = state.customersServedInRun;
      }
      if (state.score > state.save.infiniteBestScore) {
        state.save.infiniteBestScore = state.score;
      }
      persistSave(state.save);
      showToast(`손님 만족 · +${bonusSec}초 연장`, 'ok');
      updateHud();

      setTimeout(() => {
        if (state.running && state.screen === 'game') {
          spawnNextCustomer();
          updateHud();
        }
      }, 420);
      return;
    }

    // Campaign mode check
    persistSave(state.save);
    if (state.customersServedInRun >= state.stageConfig.customersCount) {
      // Time bonus on campaign clear
      const timeBonus = Math.round(state.timeLeft * 8);
      state.score += timeBonus;
      finishRun(true);
    } else {
      showToast(`손님 응대 완료 (${state.customersServedInRun}/${state.stageConfig.customersCount})`, 'ok');
      updateHud();
      setTimeout(() => {
        if (state.running && state.screen === 'game') {
          spawnNextCustomer();
          updateHud();
        }
      }, 420);
    }
  }

  function finishRun(cleared) {
    stopLoopsAndAudio();

    const avgAcc = state.runStepsCount > 0
      ? Math.round(state.runAccuracySum / state.runStepsCount)
      : 0;

    if (state.mode === 'campaign') {
      const cfg = state.stageConfig;
      let stars = 0;
      if (cleared) {
        stars = 1;
        if (state.score >= cfg.star2) stars = 2;
        if (state.score >= cfg.star3) stars = 3;

        const prevStars = state.save.stageStars[cfg.id] || 0;
        if (stars > prevStars) state.save.stageStars[cfg.id] = stars;

        const prevBest = state.save.stageBest[cfg.id] || 0;
        if (state.score > prevBest) state.save.stageBest[cfg.id] = state.score;

        if (cfg.id >= state.save.unlockedStage && cfg.id < Data.STAGES.length) {
          state.save.unlockedStage = cfg.id + 1;
        }
        Audio.stageFanfare();
      } else {
        Audio.error();
      }
      persistSave(state.save);

      dom.resultBadge.textContent = cleared ? '스테이지 클리어' : '영업 시간 종료';
      dom.resultTitle.textContent = `Stage ${cfg.id} · ${cfg.name}`;
      dom.resultStars.innerHTML = [1, 2, 3].map((n) => starSvg(stars >= n)).join('');
      dom.resultStars.classList.remove('hidden');
      dom.resultSubtitle.textContent = cleared
        ? (stars === 3 ? '동네 최고 안경사다운 완벽한 솜씨입니다' : '다음 스테이지가 열렸습니다. 별 3개에도 도전해 보세요')
        : '시간이 조금 부족했어요. 다시 도전해 보세요';

      dom.resScore.textContent = `${state.score.toLocaleString()}점`;
      dom.resServed.textContent = `${state.customersServedInRun} / ${cfg.customersCount}명`;
      dom.resAccuracy.textContent = `${avgAcc}%`;
      dom.resBest.textContent = `${(state.save.stageBest[cfg.id] || state.score).toLocaleString()}점`;

      const hasNext = cleared && cfg.id < Data.STAGES.length;
      dom.resultNextBtn.classList.toggle('hidden', !hasNext);
      dom.resultNextBtn.textContent = hasNext ? `Stage ${cfg.id + 1} 도전` : '다음 스테이지';
    } else {
      // Infinite Mode End
      const isNewRecord = state.score > state.save.infiniteBestScore;
      if (state.score > state.save.infiniteBestScore) {
        state.save.infiniteBestScore = state.score;
      }
      if (state.customersServedInRun > state.save.infiniteMaxStreak) {
        state.save.infiniteMaxStreak = state.customersServedInRun;
      }
      persistSave(state.save);
      Audio.stageFanfare();

      dom.resultBadge.textContent = isNewRecord ? '신기록 달성' : '무한 영업 종료';
      dom.resultTitle.textContent = `연속 ${state.customersServedInRun}명 응대 완료`;
      dom.resultStars.classList.add('hidden');
      dom.resultSubtitle.textContent = `최대 연속 기록 ${state.save.infiniteMaxStreak}명 · 최고 점수 ${state.save.infiniteBestScore.toLocaleString()}점`;

      dom.resScore.textContent = `${state.score.toLocaleString()}점`;
      dom.resServed.textContent = `${state.customersServedInRun}명`;
      dom.resAccuracy.textContent = `${avgAcc}%`;
      dom.resBest.textContent = `${state.save.infiniteBestScore.toLocaleString()}점`;
      dom.resultNextBtn.classList.add('hidden');
    }

    dom.resultModal.classList.remove('hidden');
  }

  function updateHud() {
    if (state.mode === 'campaign') {
      dom.hudModeLabel.textContent = `Stage ${state.stageId}`;
      const curNum = Math.min(state.customersServedInRun + 1, state.stageConfig.customersCount);
      dom.hudQueueLabel.textContent = `손님 ${curNum} / ${state.stageConfig.customersCount}`;
    } else {
      dom.hudModeLabel.textContent = '무한 영업';
      dom.hudQueueLabel.textContent = `연속 ${state.customersServedInRun}명`;
    }

    dom.hudTimeVal.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}초`;
    const pct = clamp((state.timeLeft / state.timeMax) * 100, 0, 100);
    dom.hudTimeBar.style.width = `${pct}%`;
    dom.hudTimeBar.classList.toggle('warn', state.timeLeft <= 20 && state.timeLeft > 10);
    dom.hudTimeBar.classList.toggle('urgent', state.timeLeft <= 10);
    dom.hudTimeVal.classList.toggle('urgent', state.timeLeft <= 10);

    dom.hudScoreVal.textContent = state.score.toLocaleString();
    const mult = (1 + Math.min(1.5, state.combo * 0.15)).toFixed(1);
    dom.hudComboVal.textContent = `x${mult}`;
  }

  /* -------------------- STATION 1: EYE EXAM -------------------- */

  function initExamStation() {
    const target = state.order.targetDiopter;
    // Start noticeably off-focus (between 1.50 and 3.00 D away)
    let offset = (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.floor(Math.random() * 6) * 0.25);
    let startD = clamp(target + offset, -6.0, 3.0);
    if (Math.abs(startD - target) < 1.25) {
      startD = target > 0 ? target - 2.0 : target + 2.0;
    }
    startD = Math.round(startD * 4) / 4;

    const pool = Data.EXAM_POOLS[Math.floor(Math.random() * Data.EXAM_POOLS.length)];
    const answerOpt = pool.options[Math.floor(Math.random() * pool.options.length)];

    state.exam.targetDiopter = target;
    state.exam.currentDiopter = startD;
    state.exam.pool = pool;
    state.exam.answerId = answerOpt.id;
    state.exam.attempts = 0;

    dom.examTargetLineLabel.textContent = `목표 시력 ${Math.random() < 0.5 ? '1.0' : '1.2'}`;
    dom.examRowTop.textContent = pool.type === 'num' ? '2 7 4' : '가 나 다';
    dom.examRowMid.textContent = pool.type === 'num' ? '6 1 9 3' : '라 마 바 사';
    dom.examTargetGlyph.textContent = answerOpt.glyph;
    dom.examTargetGlyph.style.transform = `rotate(${answerOpt.rotate}deg)`;
    dom.examAnswerPrompt.textContent = pool.prompt;

    dom.examDiopterRange.value = String(Math.round(startD * 100));

    dom.examChoices.innerHTML = '';
    pool.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.choiceId = opt.id;
      btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span>${opt.label}</span>`;
      btn.addEventListener('click', () => submitExamChoice(opt.id));
      dom.examChoices.appendChild(btn);
    });

    updateExamVisual();
  }

  function setExamDiopter(newDiopter) {
    const snapped = clamp(Math.round(newDiopter * 4) / 4, -6.0, 3.0);
    if (snapped === state.exam.currentDiopter) return;
    state.exam.currentDiopter = snapped;
    dom.examDiopterRange.value = String(Math.round(snapped * 100));

    const diff = Math.abs(snapped - state.exam.targetDiopter);
    Audio.dialTick(1 - clamp(diff / 3.0, 0, 1));
    updateExamVisual();
  }

  function updateExamVisual() {
    const cur = state.exam.currentDiopter;
    const diff = Math.abs(cur - state.exam.targetDiopter);
    const blurPx = Math.min(11, diff * 4.4);

    dom.examDiopterVal.textContent = Data.formatDiopter(cur);
    dom.examChartCanvas.style.filter = `blur(${blurPx.toFixed(2)}px)`;

    dom.examCueDot.classList.remove('sharp', 'near');
    if (diff <= 0.01) {
      dom.examCueDot.classList.add('sharp');
      dom.examCustomerFeedback.textContent = '지금 딱 선명하게 보여요. 정답을 골라주세요';
    } else if (diff <= 0.5) {
      dom.examCueDot.classList.add('near');
      dom.examCustomerFeedback.textContent = '거의 또렷해요. 한두 칸만 더 맞춰볼까요';
    } else if (diff <= 1.25) {
      dom.examCustomerFeedback.textContent = '윤곽은 보이는데 아직 살짝 번져요';
    } else {
      dom.examCustomerFeedback.textContent = '아직 글씨가 많이 흐릿하게 보여요';
    }
  }

  function submitExamChoice(choiceId) {
    if (!state.running || state.order.steps[state.stepIndex] !== 'exam') return;
    const diff = Math.abs(state.exam.currentDiopter - state.exam.targetDiopter);
    const tol = state.order.diopterTol;

    if (choiceId !== state.exam.answerId) {
      state.exam.attempts += 1;
      Audio.error();
      showToast('기호가 맞지 않아요. 초점을 더 선명하게 맞추세요', 'err');
      return;
    }

    if (diff > Math.max(0.75, tol + 0.25)) {
      state.exam.attempts += 1;
      Audio.error();
      showToast('초점이 아직 흐립니다. 다이얼을 조금 더 조절하세요', 'warn');
      return;
    }

    // Reveal prescription on customer ticket
    state.order.diopterRevealed = true;
    dom.specDiopter.textContent = Data.formatDiopter(state.order.targetDiopter);

    let acc = 100 - diff * 32 - state.exam.attempts * 10;
    if (diff <= 0.01 && state.exam.attempts === 0) acc = 100;
    const label = diff <= 0.01 ? 'PERFECT' : diff <= tol ? 'GREAT' : 'GOOD';
    completeCurrentStep(acc, label);
  }

  /* -------------------- STATION 2: LENS EDGING & COATING -------------------- */

  function initLensStation() {
    const o = state.order;
    const coat = Data.COATINGS.find((c) => c.id === o.coatingId) || Data.COATINGS[0];

    // Start lens diopter slightly off by ±0.50D so player sets/confirms it
    const delta = Math.random() < 0.5 ? 0.5 : -0.5;
    state.lens.currentDiopter = clamp(Math.round((o.targetDiopter + delta) * 4) / 4, -6.0, 3.0);
    state.lens.selectedCoating = 'clear';
    state.lens.progress = 0;
    state.lens.heat = 0;
    state.lens.overheated = false;
    state.lens.holding = false;
    state.lens.sparks = [];

    const sweetCenter = 90;
    state.lens.sweetStart = sweetCenter - o.sweetWidth / 2;
    state.lens.sweetEnd = sweetCenter + o.sweetWidth / 2;

    dom.grindSweetZone.style.left = `${state.lens.sweetStart}%`;
    dom.grindSweetZone.style.width = `${o.sweetWidth}%`;

    dom.lensTargetDiopterHint.textContent = `처방 ${Data.formatDiopter(o.targetDiopter)}`;
    dom.lensTargetCoatingHint.textContent = `요청 ${coat.name}`;
    dom.lensCurrentDiopter.textContent = Data.formatDiopter(state.lens.currentDiopter);
    dom.grindConfirmBtn.disabled = true;

    // Render coating chips
    dom.coatingPicker.innerHTML = '';
    Data.COATINGS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `coating-btn ${c.id === state.lens.selectedCoating ? 'selected' : ''}`;
      btn.dataset.coatingId = c.id;
      btn.innerHTML = `<span class="coating-swatch" style="background:${c.swatch}"></span><span>${c.name}</span>`;
      btn.addEventListener('click', () => selectLensCoating(c.id));
      dom.coatingPicker.appendChild(btn);
    });

    updateLensUi();
    drawEdgerCanvas();
  }

  function adjustLensDiopter(delta) {
    state.lens.currentDiopter = clamp(Math.round((state.lens.currentDiopter + delta) * 4) / 4, -6.0, 3.0);
    dom.lensCurrentDiopter.textContent = Data.formatDiopter(state.lens.currentDiopter);
    Audio.dialTick(Math.abs(state.lens.currentDiopter - state.order.targetDiopter) < 0.01 ? 1 : 0.4);
  }

  function selectLensCoating(coatingId) {
    state.lens.selectedCoating = coatingId;
    Audio.selectTap();
    dom.coatingPicker.querySelectorAll('.coating-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.coatingId === coatingId);
    });
    drawEdgerCanvas();
  }

  function setGrindHolding(flag) {
    if (!state.running || state.order.steps[state.stepIndex] !== 'lens') return;
    if (flag && state.lens.overheated) return;
    state.lens.holding = flag;
    dom.grindHoldBtn.classList.toggle('holding', flag);
    if (flag) {
      Audio.startGrind();
    } else {
      Audio.stopGrind();
    }
  }

  function updateLensTick(dt) {
    const L = state.lens;
    if (L.holding && !L.overheated) {
      L.progress += state.order.grindSpeed * dt;
      L.heat = Math.min(100, L.heat + 24 * dt);
      L.angle += 7.5 * dt;
      Audio.updateGrind(L.progress / 100, L.heat / 100);

      // Spawn small water/glass mist sparks
      if (Math.random() < 0.7) {
        L.sparks.push({
          x: 248 + (Math.random() - 0.5) * 14,
          y: 135 + (Math.random() - 0.5) * 18,
          vx: 40 + Math.random() * 80,
          vy: (Math.random() - 0.5) * 90,
          life: 0.35
        });
      }

      if (L.heat >= 100) {
        L.overheated = true;
        L.holding = false;
        dom.grindHoldBtn.classList.remove('holding');
        Audio.stopGrind();
        Audio.error();
        showToast('마찰 열기 과열! 잠시 식혀주세요', 'warn');
      }

      if (L.progress >= 105) {
        // Overcut chipped edge -> auto reset back to 72% so player can recover
        L.holding = false;
        L.progress = 72;
        dom.grindHoldBtn.classList.remove('holding');
        Audio.stopGrind();
        Audio.error();
        showToast('과절삭! 예비 렌즈로 72%부터 재가공합니다', 'err');
      }
    } else {
      L.heat = Math.max(0, L.heat - 42 * dt);
      if (L.overheated && L.heat <= 35) {
        L.overheated = false;
      }
    }

    // Update sparks
    L.sparks = L.sparks.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    updateLensUi();
    drawEdgerCanvas();
  }

  function updateLensUi() {
    const L = state.lens;
    dom.grindProgressVal.textContent = `${Math.round(L.progress)}%`;
    dom.grindProgressFill.style.width = `${clamp(L.progress, 0, 100)}%`;

    dom.grindHeatFill.style.width = `${clamp(L.heat, 0, 100)}%`;
    dom.grindHeatFill.classList.toggle('danger', L.heat >= 75 || L.overheated);
    dom.grindHeatVal.textContent = L.overheated ? '과열 냉각 중' : (L.heat >= 75 ? '열기 주의' : '안정');

    dom.grindConfirmBtn.disabled = L.progress < 74;
  }

  function drawFrameContour(ctx, frameId, cx, cy, scale) {
    ctx.beginPath();
    if (frameId === 'round') {
      ctx.arc(cx, cy, 52 * scale, 0, Math.PI * 2);
    } else if (frameId === 'oval') {
      ctx.ellipse(cx, cy, 62 * scale, 44 * scale, 0, 0, Math.PI * 2);
    } else if (frameId === 'square') {
      const w = 114 * scale;
      const h = 84 * scale;
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 14 * scale);
    } else if (frameId === 'boston') {
      const w = 110 * scale;
      const h = 90 * scale;
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, [16 * scale, 16 * scale, 38 * scale, 38 * scale]);
    } else {
      // halfrim
      const w = 116 * scale;
      const h = 76 * scale;
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 18 * scale);
    }
    ctx.closePath();
  }

  function drawEdgerCanvas() {
    const canvas = dom.edgerCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const L = state.lens;
    const coat = Data.COATINGS.find((c) => c.id === L.selectedCoating) || Data.COATINGS[0];

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#162A38';
    ctx.fillRect(0, 0, W, H);

    // Subtle machine reticle lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = 24; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 24; y < H; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const cx = 158;
    const cy = 135;

    // Grinding wheel on the right
    ctx.save();
    ctx.translate(306, cy);
    ctx.rotate(L.angle * 1.4);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Raw lens blank shrinking smoothly toward frame scale (1.52 -> 1.00)
    const ratio = clamp(L.progress / 90, 0, 1.15);
    const blankScale = Math.max(0.86, 1.52 - ratio * 0.52);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(L.angle * 0.4);
    ctx.translate(-cx, -cy);

    ctx.beginPath();
    if (L.progress < 35) {
      ctx.arc(cx, cy, 84 * (blankScale / 1.52), 0, Math.PI * 2);
    } else {
      drawFrameContour(ctx, state.order.frame.id, cx, cy, blankScale);
    }
    ctx.fillStyle = coat.tint;
    ctx.fill();
    ctx.strokeStyle = '#E2F1F0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Target green dashed frame outline (scale 1.0)
    const inSweet = L.progress >= L.sweetStart && L.progress <= L.sweetEnd;
    ctx.save();
    drawFrameContour(ctx, state.order.frame.id, cx, cy, 1.0);
    ctx.strokeStyle = inSweet ? '#22C55E' : '#38BDF8';
    ctx.lineWidth = inSweet ? 3.5 : 2;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();

    // Spindle center clamp
    ctx.fillStyle = '#C97A16';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();

    // Mist & sparks
    ctx.fillStyle = '#BAE6FD';
    L.sparks.forEach((p) => {
      ctx.globalAlpha = clamp(p.life * 2.5, 0, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Status caption inside edger screen
    ctx.fillStyle = inSweet ? '#4ADE80' : '#CBD5E1';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(inSweet ? '정밀 구간 도달 · 장착 확정 가능' : `${state.order.frame.name} 절삭 대기`, 14, 24);
  }

  function confirmLensStation() {
    if (!state.running || state.order.steps[state.stepIndex] !== 'lens') return;
    setGrindHolding(false);

    const o = state.order;
    const L = state.lens;

    const diopterErr = Math.abs(L.currentDiopter - o.targetDiopter);
    if (diopterErr > 0.01) {
      Audio.error();
      showToast(`처방 도수(${Data.formatDiopter(o.targetDiopter)})와 맞지 않습니다`, 'err');
      return;
    }

    if (L.selectedCoating !== o.coatingId) {
      const want = Data.COATINGS.find((c) => c.id === o.coatingId);
      Audio.error();
      showToast(`손님 요청 코팅(${want ? want.name : ''})을 선택하세요`, 'err');
      return;
    }

    const inSweet = L.progress >= L.sweetStart && L.progress <= L.sweetEnd;
    const sweetMid = (L.sweetStart + L.sweetEnd) / 2;
    const dist = Math.abs(L.progress - sweetMid);

    let acc = inSweet ? (100 - dist * 1.1) : Math.max(55, 86 - dist * 2.1);
    const label = inSweet && dist <= 3.5 ? 'PERFECT' : inSweet ? 'GREAT' : 'GOOD';
    completeCurrentStep(acc, label);
  }

  /* -------------------- STATION 3: TEMPLE & NOSE PAD ALIGNMENT -------------------- */

  function initAlignStation() {
    const init = state.order.initAlign;
    state.align.left = init.left;
    state.align.nose = init.nose;
    state.align.right = init.right;
    state.align.activePart = 'left';
    state.align.snapped = { left: false, nose: false, right: false };

    dom.alignLeftRange.value = String(init.left);
    dom.alignNoseRange.value = String(init.nose);
    dom.alignRightRange.value = String(init.right);

    updateAlignVisual(false);
  }

  function setAlignPart(part, val) {
    const v = clamp(Math.round(val), -24, 24);
    if (state.align[part] === v) return;
    state.align[part] = v;
    state.align.activePart = part;

    if (part === 'left') dom.alignLeftRange.value = String(v);
    if (part === 'nose') dom.alignNoseRange.value = String(v);
    if (part === 'right') dom.alignRightRange.value = String(v);

    const tol = state.order.alignTol;
    const nowOk = Math.abs(v) <= tol;
    if (nowOk && !state.align.snapped[part]) {
      state.align.snapped[part] = true;
      Audio.levelSnap();
    } else {
      if (!nowOk) state.align.snapped[part] = false;
      Audio.metalBend();
    }

    updateAlignVisual(true);
  }

  function updateAlignVisual() {
    const A = state.align;
    const tol = state.order.alignTol;

    dom.svgLeftTemple.setAttribute('transform', `rotate(${A.left} 116 108)`);
    dom.svgRightTemple.setAttribute('transform', `rotate(${-A.right} 344 108)`);
    dom.svgNosePad.setAttribute('transform', `translate(${A.nose * 0.45} ${Math.abs(A.nose) * 0.2}) rotate(${A.nose * 1.1} 230 116)`);

    const leftOk = Math.abs(A.left) <= tol;
    const noseOk = Math.abs(A.nose) <= tol;
    const rightOk = Math.abs(A.right) <= tol;

    dom.handleLeftTemple.classList.toggle('aligned', leftOk);
    dom.handleNosePad.classList.toggle('aligned', noseOk);
    dom.handleRightTemple.classList.toggle('aligned', rightOk);

    dom.alignLeftVal.textContent = `${A.left > 0 ? '+' : ''}${A.left}°`;
    dom.alignNoseVal.textContent = `${A.nose > 0 ? '+' : ''}${A.nose}°`;
    dom.alignRightVal.textContent = `${A.right > 0 ? '+' : ''}${A.right}°`;

    document.querySelectorAll('.align-slider-item').forEach((el) => {
      const part = el.dataset.part;
      el.classList.toggle('focused', part === A.activePart);
      const ok = (part === 'left' && leftOk) || (part === 'nose' && noseOk) || (part === 'right' && rightOk);
      el.classList.toggle('ok', ok);
    });

    // Spirit level bubble position
    const netTilt = (A.left + A.nose + A.right) / 3;
    const totalErr = Math.abs(A.left) + Math.abs(A.nose) + Math.abs(A.right);
    const bubbleLeftPct = clamp(50 + netTilt * 1.9, 8, 92);
    dom.levelBubble.style.left = `${bubbleLeftPct}%`;

    const allOk = leftOk && noseOk && rightOk;
    dom.levelBubble.classList.toggle('balanced', allOk);
    dom.levelStatusText.textContent = allOk ? '0.0° 수평 완료' : `잔여 편차 ${totalErr}°`;
  }

  function confirmAlignStation() {
    if (!state.running || state.order.steps[state.stepIndex] !== 'align') return;
    const A = state.align;
    const tol = state.order.alignTol;
    const maxErr = Math.max(Math.abs(A.left), Math.abs(A.nose), Math.abs(A.right));

    if (maxErr > tol + 3) {
      Audio.error();
      showToast('아직 많이 삐뚤어요. L·코·R을 초록 수평에 맞추세요', 'err');
      return;
    }

    const avgErr = (Math.abs(A.left) + Math.abs(A.nose) + Math.abs(A.right)) / 3;
    const acc = clamp(100 - avgErr * 8.5, 60, 100);
    const label = avgErr <= 0.7 ? 'PERFECT' : avgErr <= tol ? 'GREAT' : 'GOOD';
    completeCurrentStep(acc, label);
  }

  /* -------------------- STATION 4: ULTRASONIC & POLISH -------------------- */

  function initCleanStation() {
    state.clean.phase = 'bath';
    state.clean.bathProgress = 0;
    state.clean.bathHolding = false;
    state.clean.bathDoneScore = 100;
    state.clean.bubbles = [];
    state.clean.polishPct = 0;

    dom.cleanPhaseBath.classList.remove('hidden');
    dom.cleanPhasePolish.classList.add('hidden');
    dom.bathVal.textContent = '0%';
    dom.bathFill.style.width = '0%';
    drawBathCanvas();
  }

  function setBathHolding(flag) {
    if (!state.running || state.order.steps[state.stepIndex] !== 'clean' || state.clean.phase !== 'bath') return;
    if (flag) {
      state.clean.bathHolding = true;
      dom.bathHoldBtn.classList.add('holding');
      Audio.startUltrasonic();
    } else if (state.clean.bathHolding) {
      state.clean.bathHolding = false;
      dom.bathHoldBtn.classList.remove('holding');
      Audio.stopUltrasonic();

      // If stopped past 65%, transition to microfiber polish!
      if (state.clean.bathProgress >= 65) {
        finishBathSubphase();
      }
    }
  }

  function finishBathSubphase() {
    const p = state.clean.bathProgress;
    const inSweet = p >= 78 && p <= 95;
    state.clean.bathDoneScore = inSweet ? 100 : (p > 95 ? 86 : 80);
    Audio.stepClear(inSweet);
    showToast(inSweet ? '초음파 세척 완벽 · 이제 렌즈를 닦아주세요' : '세척 완료 · 렌즈 물기를 닦아주세요', inSweet ? 'ok' : 'warn');
    initPolishSubphase();
  }

  function updateBathTick(dt) {
    const C = state.clean;
    if (C.bathHolding) {
      C.bathProgress += 46 * dt;
      // Spawn ultrasonic micro bubbles
      for (let i = 0; i < 2; i++) {
        C.bubbles.push({
          x: 60 + Math.random() * 320,
          y: 185,
          r: 2 + Math.random() * 4.5,
          vy: 55 + Math.random() * 75
        });
      }
      if (C.bathProgress >= 100) {
        C.bathProgress = 100;
        C.bathHolding = false;
        dom.bathHoldBtn.classList.remove('holding');
        Audio.stopUltrasonic();
        finishBathSubphase();
        return;
      }
    }

    C.bubbles = C.bubbles.filter((b) => {
      b.y -= b.vy * dt;
      return b.y > 54;
    });

    dom.bathVal.textContent = `${Math.round(C.bathProgress)}%`;
    dom.bathFill.style.width = `${clamp(C.bathProgress, 0, 100)}%`;
    drawBathCanvas();
  }

  function drawBathCanvas() {
    const canvas = dom.bathCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const C = state.clean;

    ctx.clearRect(0, 0, W, H);
    // Stainless steel chamber background
    ctx.fillStyle = '#1E3342';
    ctx.fillRect(0, 0, W, H);

    // Water tank
    const waterY = 56;
    ctx.fillStyle = '#0E7C7B';
    ctx.globalAlpha = 0.34;
    ctx.fillRect(24, waterY, W - 48, H - waterY - 16);
    ctx.globalAlpha = 1;

    // Water surface wave
    const t = performance.now() * 0.008;
    ctx.strokeStyle = '#5EEAD4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 24; x <= W - 24; x += 12) {
      const amp = C.bathHolding ? 4.5 : 1.2;
      const y = waterY + Math.sin(x * 0.06 + t) * amp;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Submerged glasses (vibrating slightly when ultrasonic is active)
    const jx = C.bathHolding ? (Math.random() - 0.5) * 3 : 0;
    const jy = C.bathHolding ? (Math.random() - 0.5) * 3 : 0;
    ctx.save();
    ctx.translate(jx, jy);
    ctx.strokeStyle = '#F6F3EC';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(220, 245, 244, 0.25)';
    ctx.beginPath();
    ctx.roundRect(110, 92, 92, 62, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(238, 92, 92, 62, 18);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#C97A16';
    ctx.beginPath();
    ctx.moveTo(202, 118);
    ctx.quadraticCurveTo(220, 108, 238, 118);
    ctx.stroke();
    ctx.restore();

    // Ultrasonic bubbles
    ctx.strokeStyle = 'rgba(224, 247, 250, 0.85)';
    ctx.lineWidth = 1.5;
    C.bubbles.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Sweet zone caption
    const inSweet = C.bathProgress >= 78 && C.bathProgress <= 95;
    ctx.fillStyle = inSweet ? '#4ADE80' : '#E2E8F0';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(inSweet ? '최적 세척 구간! 지금 손을 떼세요' : '42kHz 초음파 세척조', 32, 34);
  }

  function initPolishSubphase() {
    const C = state.clean;
    C.phase = 'polish';
    C.polishPct = 0;
    C.clothX = 230;
    C.clothY = 105;

    dom.cleanPhaseBath.classList.add('hidden');
    dom.cleanPhasePolish.classList.remove('hidden');

    const canvas = dom.polishCanvas;
    if (!C.smudgeCanvas) {
      C.smudgeCanvas = document.createElement('canvas');
      C.smudgeCanvas.width = canvas.width;
      C.smudgeCanvas.height = canvas.height;
      C.smudgeCtx = C.smudgeCanvas.getContext('2d', { willReadFrequently: true });
    }

    const sctx = C.smudgeCtx;
    sctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw oily smudges & water droplets strictly inside the two lens regions
    const drawLensClip = (ctx) => {
      ctx.beginPath();
      ctx.roundRect(48, 34, 152, 142, 36);
      ctx.roundRect(260, 34, 152, 142, 36);
    };

    sctx.save();
    drawLensClip(sctx);
    sctx.clip();

    // Base mist layer
    sctx.fillStyle = 'rgba(130, 154, 166, 0.56)';
    sctx.fillRect(40, 26, 380, 158);

    // Oily fingerprint blotches & droplets
    for (let i = 0; i < 28; i++) {
      const isLeft = i % 2 === 0;
      const x = (isLeft ? 62 : 274) + Math.random() * 124;
      const y = 48 + Math.random() * 112;
      const r = 10 + Math.random() * 18;
      sctx.fillStyle = i % 3 === 0 ? 'rgba(90, 118, 132, 0.65)' : 'rgba(255, 255, 255, 0.55)';
      sctx.beginPath();
      sctx.arc(x, y, r, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();

    // Measure initial non-transparent pixels on smudge mask
    C.totalLensPixels = countSmudgePixels();
    updatePolishUi();
    drawPolishCanvas();
  }

  function countSmudgePixels() {
    const C = state.clean;
    const data = C.smudgeCtx.getImageData(0, 0, C.smudgeCanvas.width, C.smudgeCanvas.height).data;
    let count = 0;
    // Sample every 4th pixel for blazing fast performance on mobile
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 35) count += 1;
    }
    return Math.max(1, count);
  }

  function wipeAt(x, y) {
    const C = state.clean;
    if (!state.running || C.phase !== 'polish') return;
    C.clothX = clamp(x, 20, 440);
    C.clothY = clamp(y, 20, 190);

    const sctx = C.smudgeCtx;
    sctx.save();
    sctx.globalCompositeOperation = 'destination-out';
    sctx.beginPath();
    sctx.arc(C.clothX, C.clothY, 34, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    Audio.clothWipe();

    const remaining = countSmudgePixels();
    C.polishPct = clamp(Math.round((1 - remaining / C.totalLensPixels) * 100), 0, 100);
    updatePolishUi();
    drawPolishCanvas();

    if (C.polishPct >= 92) {
      C.phase = 'done';
      C.polishing = false;
      C.polishPct = 100;
      updatePolishUi();
      const combined = Math.round((C.bathDoneScore + 100) / 2);
      completeCurrentStep(combined, combined >= 95 ? 'PERFECT' : 'GREAT');
    }
  }

  function updatePolishUi() {
    dom.polishPct.textContent = `광택 ${state.clean.polishPct}%`;
    dom.polishBarFill.style.width = `${state.clean.polishPct}%`;
  }

  function drawPolishCanvas() {
    const canvas = dom.polishCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const coat = Data.COATINGS.find((c) => c.id === state.order.coatingId) || Data.COATINGS[0];

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#EAF4F3';
    ctx.fillRect(0, 0, W, H);

    // Clean sparkling lenses underneath
    const drawLens = (x) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(x, 34, 152, 142, 36);
      ctx.fill();

      ctx.fillStyle = coat.tint;
      ctx.fill();

      // Diagonal crisp gleam
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(x + 22, 30);
      ctx.lineTo(x + 56, 30);
      ctx.lineTo(x + 26, 180);
      ctx.lineTo(x - 6, 180);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawLens(48);
    drawLens(260);

    // Smudge mask layer
    if (state.clean.smudgeCanvas) {
      ctx.drawImage(state.clean.smudgeCanvas, 0, 0);
    }

    // Crisp outer frames on top
    ctx.strokeStyle = '#162A38';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(48, 34, 152, 142, 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(260, 34, 152, 142, 36);
    ctx.stroke();

    // Bridge
    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(200, 96);
    ctx.quadraticCurveTo(230, 80, 260, 96);
    ctx.stroke();

    // Microfiber cloth indicator
    ctx.save();
    ctx.translate(state.clean.clothX, state.clean.clothY);
    ctx.fillStyle = 'rgba(201, 122, 22, 0.25)';
    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /* -------------------- MAIN RAF LOOP -------------------- */

  function gameLoop(ts) {
    if (!state.running) return;
    const dt = Math.min(0.1, (ts - state.lastFrameTs) / 1000);
    state.lastFrameTs = ts;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHud();
      finishRun(false);
      return;
    }

    const stepKey = state.order.steps[state.stepIndex];
    if (stepKey === 'lens') {
      updateLensTick(dt);
    } else if (stepKey === 'clean') {
      if (state.clean.phase === 'bath') {
        updateBathTick(dt);
      } else if (state.clean.phase === 'polish') {
        // Keyboard microfiber cloth movement
        const k = state.clean.keysHeld;
        let dx = 0;
        let dy = 0;
        if (k.ArrowLeft || k.KeyA) dx -= 1;
        if (k.ArrowRight || k.KeyD) dx += 1;
        if (k.ArrowUp || k.KeyW) dy -= 1;
        if (k.ArrowDown || k.KeyS) dy += 1;
        if (dx !== 0 || dy !== 0) {
          wipeAt(state.clean.clothX + dx * 290 * dt, state.clean.clothY + dy * 290 * dt);
        }
      }
    }

    updateHud();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  /* -------------------- MODALS & CERTIFICATE -------------------- */

  function hideAllModals() {
    dom.resultModal.classList.add('hidden');
    dom.certModal.classList.add('hidden');
    dom.helpModal.classList.add('hidden');
  }

  function openCertificateModal() {
    dom.certHolderInput.value = state.save.holderName || '';
    Cert.renderCertificate(dom.certPreviewCanvas, state.save, dom.certHolderInput.value);
    dom.certModal.classList.remove('hidden');
  }

  function refreshCertificatePreview() {
    state.save.holderName = dom.certHolderInput.value.trim();
    persistSave(state.save);
    Cert.renderCertificate(dom.certPreviewCanvas, state.save, state.save.holderName);
  }

  /* -------------------- EVENT WIRING -------------------- */

  function bindEvents() {
    // Topbar & Home
    dom.brandBtn.addEventListener('click', () => {
      Audio.selectTap();
      hideAllModals();
      switchView('home');
    });

    dom.muteBtn.addEventListener('click', () => {
      Audio.toggleMute();
      updateMuteUi();
      if (!Audio.muted) Audio.selectTap();
    });

    dom.helpBtn.addEventListener('click', () => {
      Audio.selectTap();
      dom.helpModal.classList.remove('hidden');
    });
    dom.closeHelpBtn.addEventListener('click', () => dom.helpModal.classList.add('hidden'));
    dom.closeHelpBottomBtn.addEventListener('click', () => dom.helpModal.classList.add('hidden'));

    dom.certHeaderBtn.addEventListener('click', () => {
      Audio.selectTap();
      openCertificateModal();
    });
    dom.openCertFromHomeBtn.addEventListener('click', () => {
      Audio.selectTap();
      openCertificateModal();
    });
    dom.closeCertModalBtn.addEventListener('click', () => dom.certModal.classList.add('hidden'));
    dom.closeCertBottomBtn.addEventListener('click', () => dom.certModal.classList.add('hidden'));
    dom.refreshCertBtn.addEventListener('click', () => {
      Audio.selectTap();
      refreshCertificatePreview();
    });
    dom.certHolderInput.addEventListener('input', refreshCertificatePreview);
    dom.downloadCertBtn.addEventListener('click', () => {
      Audio.stepClear(true);
      refreshCertificatePreview();
      Cert.downloadCertificatePng(dom.certPreviewCanvas);
    });

    dom.startCampaignBtn.addEventListener('click', () => {
      Audio.selectTap();
      const nextStage = clamp(state.save.unlockedStage || 1, 1, Data.STAGES.length);
      startCampaignStage(nextStage);
    });

    dom.startInfiniteBtn.addEventListener('click', () => {
      Audio.selectTap();
      startInfiniteMode();
    });

    // Game HUD Controls
    dom.exitToLobbyBtn.addEventListener('click', () => {
      Audio.selectTap();
      switchView('home');
    });
    dom.quickRetryBtn.addEventListener('click', () => {
      Audio.selectTap();
      if (state.mode === 'campaign') startCampaignStage(state.stageId);
      else startInfiniteMode();
    });

    // Result Modal
    dom.resultNextBtn.addEventListener('click', () => {
      Audio.selectTap();
      startCampaignStage(Math.min(Data.STAGES.length, state.stageId + 1));
    });
    dom.resultRetryBtn.addEventListener('click', () => {
      Audio.selectTap();
      if (state.mode === 'campaign') startCampaignStage(state.stageId);
      else startInfiniteMode();
    });
    dom.resultCertBtn.addEventListener('click', () => {
      Audio.selectTap();
      dom.resultModal.classList.add('hidden');
      openCertificateModal();
    });
    dom.resultHomeBtn.addEventListener('click', () => {
      Audio.selectTap();
      hideAllModals();
      switchView('home');
    });

    // Station 1: Exam Controls
    dom.examDiopterRange.addEventListener('input', (e) => {
      setExamDiopter(Number(e.target.value) / 100);
    });
    dom.dialDecBtn.addEventListener('click', () => setExamDiopter(state.exam.currentDiopter - 0.25));
    dom.dialIncBtn.addEventListener('click', () => setExamDiopter(state.exam.currentDiopter + 0.25));

    // Station 2: Lens Controls
    dom.lensDiopterMinus.addEventListener('click', () => adjustLensDiopter(-0.25));
    dom.lensDiopterPlus.addEventListener('click', () => adjustLensDiopter(0.25));
    dom.grindConfirmBtn.addEventListener('click', confirmLensStation);

    const startGrindEv = (e) => {
      e.preventDefault();
      setGrindHolding(true);
    };
    const endGrindEv = () => setGrindHolding(false);
    dom.grindHoldBtn.addEventListener('pointerdown', startGrindEv);
    window.addEventListener('pointerup', endGrindEv);
    window.addEventListener('pointercancel', endGrindEv);

    // Station 3: Alignment Sliders & Direct SVG Handle Drag
    dom.alignLeftRange.addEventListener('input', (e) => setAlignPart('left', Number(e.target.value)));
    dom.alignNoseRange.addEventListener('input', (e) => setAlignPart('nose', Number(e.target.value)));
    dom.alignRightRange.addEventListener('input', (e) => setAlignPart('right', Number(e.target.value)));
    dom.alignConfirmBtn.addEventListener('click', confirmAlignStation);

    const attachHandleDrag = (el, part) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        state.align.draggingPart = part;
        state.align.activePart = part;
        state.align.dragStartX = e.clientX;
        state.align.dragStartY = e.clientY;
        state.align.dragStartVal = state.align[part];
        updateAlignVisual();
      });
    };
    attachHandleDrag(dom.handleLeftTemple, 'left');
    attachHandleDrag(dom.handleRightTemple, 'right');
    attachHandleDrag(dom.handleNosePad, 'nose');

    dom.alignSvg.addEventListener('pointermove', (e) => {
      const part = state.align.draggingPart;
      if (!part) return;
      const dx = e.clientX - state.align.dragStartX;
      const dy = e.clientY - state.align.dragStartY;
      let deltaAngle = 0;
      if (part === 'left') deltaAngle = -dy * 0.35;
      else if (part === 'right') deltaAngle = -dy * 0.35;
      else deltaAngle = dx * 0.35;
      setAlignPart(part, state.align.dragStartVal + deltaAngle);
    });

    const stopHandleDrag = () => {
      state.align.draggingPart = null;
    };
    window.addEventListener('pointerup', stopHandleDrag);
    window.addEventListener('pointercancel', stopHandleDrag);

    // Station 4: Ultrasonic Bath & Microfiber Polish
    dom.bathHoldBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      setBathHolding(true);
    });
    window.addEventListener('pointerup', () => setBathHolding(false));
    window.addEventListener('pointercancel', () => setBathHolding(false));

    const polishCoord = (e) => {
      const rect = dom.polishCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * dom.polishCanvas.width,
        y: ((e.clientY - rect.top) / rect.height) * dom.polishCanvas.height
      };
    };

    dom.polishCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { dom.polishCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      state.clean.polishing = true;
      const pt = polishCoord(e);
      wipeAt(pt.x, pt.y);
    });

    dom.polishCanvas.addEventListener('pointermove', (e) => {
      if (!state.clean.polishing) return;
      const pt = polishCoord(e);
      wipeAt(pt.x, pt.y);
    });

    const stopPolish = () => {
      state.clean.polishing = false;
    };
    window.addEventListener('pointerup', stopPolish);
    window.addEventListener('pointercancel', stopPolish);

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'text') {
        return;
      }

      if (e.key === 'Escape') {
        hideAllModals();
        return;
      }

      if (!state.running || state.screen !== 'game') return;

      if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        if (state.mode === 'campaign') startCampaignStage(state.stageId);
        else startInfiniteMode();
        return;
      }

      const stepKey = state.order.steps[state.stepIndex];

      if (stepKey === 'exam') {
        if (e.key === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          setExamDiopter(state.exam.currentDiopter - 0.25);
        } else if (e.key === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          setExamDiopter(state.exam.currentDiopter + 0.25);
        } else if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          const idx = Number(e.key) - 1;
          const opt = state.exam.pool && state.exam.pool.options[idx];
          if (opt) submitExamChoice(opt.id);
        }
      } else if (stepKey === 'lens') {
        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) setGrindHolding(true);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (!dom.grindConfirmBtn.disabled) confirmLensStation();
        } else if (e.key === 'ArrowLeft' || e.key === '[') {
          e.preventDefault();
          adjustLensDiopter(-0.25);
        } else if (e.key === 'ArrowRight' || e.key === ']') {
          e.preventDefault();
          adjustLensDiopter(0.25);
        } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
          const c = Data.COATINGS[Number(e.key) - 1];
          if (c) selectLensCoating(c.id);
        }
      } else if (stepKey === 'align') {
        if (e.key === 'Tab' || e.code === 'KeyQ' || e.code === 'KeyE') {
          e.preventDefault();
          const parts = ['left', 'nose', 'right'];
          const cur = parts.indexOf(state.align.activePart);
          state.align.activePart = parts[(cur + 1) % parts.length];
          updateAlignVisual();
        } else if (e.key === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'ArrowDown') {
          e.preventDefault();
          setAlignPart(state.align.activePart, state.align[state.align.activePart] - 1);
        } else if (e.key === 'ArrowRight' || e.code === 'KeyD' || e.key === 'ArrowUp') {
          e.preventDefault();
          setAlignPart(state.align.activePart, state.align[state.align.activePart] + 1);
        } else if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          confirmAlignStation();
        }
      } else if (stepKey === 'clean') {
        if (state.clean.phase === 'bath' && e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) setBathHolding(true);
        } else if (state.clean.phase === 'polish') {
          state.clean.keysHeld[e.code] = true;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
          }
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        setGrindHolding(false);
        setBathHolding(false);
      }
      if (state.clean.keysHeld[e.code]) {
        state.clean.keysHeld[e.code] = false;
      }
    });
  }

  /* -------------------- BOOT -------------------- */

  function init() {
    updateMuteUi();
    bindEvents();
    renderHome();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
