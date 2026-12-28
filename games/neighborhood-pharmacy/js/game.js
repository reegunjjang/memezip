/* =========================================================================
   game.js — 동네 약국: 처방전 3초 조제·복약지도 마스터 핵심 엔진
   ========================================================================= */

(() => {
  const Data = window.PharmacyData;
  const Store = window.PharmacyStorage;
  const AudioFX = window.PharmacyAudio;
  const Cert = window.PharmacyCertificate;

  // DOM References
  const el = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    btnCertTop: document.getElementById('btnCertTop'),
    btnSoundToggle: document.getElementById('btnSoundToggle'),
    soundIcon: document.getElementById('soundIcon'),

    screenMenu: document.getElementById('screenMenu'),
    screenGame: document.getElementById('screenGame'),

    btnStartCampaign: document.getElementById('btnStartCampaign'),
    campaignNextLabel: document.getElementById('campaignNextLabel'),
    btnStartEndless: document.getElementById('btnStartEndless'),
    endlessBestChip: document.getElementById('endlessBestChip'),
    btnOpenCertMenu: document.getElementById('btnOpenCertMenu'),
    menuTotalStars: document.getElementById('menuTotalStars'),
    menuClearedCount: document.getElementById('menuClearedCount'),
    menuEndlessScore: document.getElementById('menuEndlessScore'),
    menuMaxStreak: document.getElementById('menuMaxStreak'),
    stageGrid: document.getElementById('stageGrid'),

    btnPauseGame: document.getElementById('btnPauseGame'),
    btnQuickRestart: document.getElementById('btnQuickRestart'),
    hudStageTitle: document.getElementById('hudStageTitle'),
    hudGoalText: document.getElementById('hudGoalText'),
    hudTimerBox: document.getElementById('hudTimerBox'),
    hudTimer: document.getElementById('hudTimer'),
    hudHeartsBox: document.getElementById('hudHeartsBox'),
    hudHearts: document.getElementById('hudHearts'),
    hudScore: document.getElementById('hudScore'),
    hudCombo: document.getElementById('hudCombo'),
    feverLabel: document.getElementById('feverLabel'),
    feverFill: document.getElementById('feverFill'),

    customerCard: document.getElementById('customerCard'),
    customerAvatarWrap: document.getElementById('customerAvatarWrap'),
    customerTag: document.getElementById('customerTag'),
    customerName: document.getElementById('customerName'),
    patienceSeconds: document.getElementById('patienceSeconds'),
    customerSpeech: document.getElementById('customerSpeech'),
    patienceBar: document.getElementById('patienceBar'),

    rxNumber: document.getElementById('rxNumber'),
    rxPillsList: document.getElementById('rxPillsList'),
    rxSyrupSpec: document.getElementById('rxSyrupSpec'),
    rxStickerSpec: document.getElementById('rxStickerSpec'),
    rxCautionSpec: document.getElementById('rxCautionSpec'),

    stepChecks: document.getElementById('stepChecks'),
    bagTrayPills: document.getElementById('bagTrayPills'),
    bagStickerSlot: document.getElementById('bagStickerSlot'),
    bagCautionSlot: document.getElementById('bagCautionSlot'),
    feedbackBanner: document.getElementById('feedbackBanner'),

    pillsDrawer: document.getElementById('pillsDrawer'),
    btnUndoPill: document.getElementById('btnUndoPill'),
    btnClearPills: document.getElementById('btnClearPills'),

    syrupModule: document.getElementById('syrupModule'),
    syrupReadout: document.getElementById('syrupReadout'),
    btnResetSyrup: document.getElementById('btnResetSyrup'),
    syrupFlavorPicker: document.getElementById('syrupFlavorPicker'),
    cupInteractive: document.getElementById('cupInteractive'),
    cupTargetZone: document.getElementById('cupTargetZone'),
    cupTargetTag: document.getElementById('cupTargetTag'),
    cupLiquid: document.getElementById('cupLiquid'),
    btnPourSyrup: document.getElementById('btnPourSyrup'),

    stickerPicker: document.getElementById('stickerPicker'),
    cautionPicker: document.getElementById('cautionPicker'),
    btnDispense: document.getElementById('btnDispense'),

    modalPause: document.getElementById('modalPause'),
    btnResumeGame: document.getElementById('btnResumeGame'),
    btnPauseRestart: document.getElementById('btnPauseRestart'),
    btnPauseMenu: document.getElementById('btnPauseMenu'),

    modalResult: document.getElementById('modalResult'),
    resultBadge: document.getElementById('resultBadge'),
    resultTitle: document.getElementById('resultTitle'),
    resultStars: document.getElementById('resultStars'),
    resultComment: document.getElementById('resultComment'),
    resScore: document.getElementById('resScore'),
    resServed: document.getElementById('resServed'),
    resAccuracy: document.getElementById('resAccuracy'),
    resMaxCombo: document.getElementById('resMaxCombo'),
    resultNewRecord: document.getElementById('resultNewRecord'),
    btnResultRetry: document.getElementById('btnResultRetry'),
    btnResultNext: document.getElementById('btnResultNext'),
    btnResultCert: document.getElementById('btnResultCert'),
    btnResultMenu: document.getElementById('btnResultMenu'),

    modalCert: document.getElementById('modalCert'),
    btnCloseCert: document.getElementById('btnCloseCert'),
    certNameInput: document.getElementById('certNameInput'),
    btnRefreshCert: document.getElementById('btnRefreshCert'),
    certCanvas: document.getElementById('certCanvas'),
    btnDownloadCert: document.getElementById('btnDownloadCert')
  };

  // Game State
  const state = {
    view: 'menu', // 'menu' | 'game'
    mode: 'campaign', // 'campaign' | 'endless'
    stageId: 1,
    stageConfig: null,

    running: false,
    paused: false,
    rafId: null,
    lastTs: 0,

    timeLeft: 65,
    hearts: 3,
    score: 0,
    combo: 0,
    maxCombo: 0,
    fever: 0,
    feverActive: false,
    served: 0,
    perfectCount: 0,
    attempts: 0,
    orderSeq: 0,

    order: null,
    orderElapsed: 0,
    patienceLeft: 20,

    // Player's workbench draft
    trayPills: [], // ordered array of pill ids
    selectedSyrupId: 'strawberry',
    syrupMl: 0,
    isPouring: false,
    lastSyrupTickMl: 0,
    selectedStickerId: null,
    selectedCautionId: null,

    feedbackTimer: null
  };

  // =========================================================================
  // INIT & STATIC CONTROLS
  // =========================================================================
  function init() {
    const saved = Store.load();
    AudioFX.setEnabled(saved.soundEnabled);
    updateSoundUI();
    el.certNameInput.value = saved.playerName || '김똑딱 약사';

    buildWorkbenchControls();
    bindEvents();
    renderMenu();
  }

  function buildWorkbenchControls() {
    // Step 1: Pills
    el.pillsDrawer.innerHTML = Data.PILLS.map((p) => `
      <button type="button" class="pill-btn" data-pill="${p.id}" aria-label="${p.name} 담기 (${p.sub})">
        <span class="pill-key">${p.key}</span>
        <span class="pill-count-badge" id="pillCount_${p.id}">0</span>
        ${p.svg}
        <span class="pill-btn-name">${p.name}</span>
        <span class="pill-btn-sub">${p.sub}</span>
      </button>
    `).join('');

    // Step 2: Syrup Flavors
    el.syrupFlavorPicker.innerHTML = Data.SYRUPS.map((s) => `
      <button type="button" class="syrup-flavor-btn" data-syrup="${s.id}">
        <span class="syrup-dot" style="background:${s.color}"></span>
        <span>${s.name}</span>
      </button>
    `).join('');

    // Step 3: Stickers
    el.stickerPicker.innerHTML = Data.STICKERS.map((st) => `
      <button type="button" class="choice-btn" data-sticker="${st.id}">
        <span class="choice-key">${st.key}</span>
        <strong>${st.label}</strong>
        <span>${st.sub}</span>
      </button>
    `).join('');

    // Step 4: Cautions
    el.cautionPicker.innerHTML = Data.CAUTIONS.map((c) => `
      <button type="button" class="choice-btn" data-caution="${c.id}">
        <span class="choice-key">${c.key}</span>
        <strong>${c.label}</strong>
        <span>${c.sub}</span>
      </button>
    `).join('');
  }

  function bindEvents() {
    // Top bar
    el.brandHomeBtn.addEventListener('click', () => goMenu());
    el.brandHomeBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goMenu();
      }
    });
    el.btnSoundToggle.addEventListener('click', toggleSound);
    el.btnCertTop.addEventListener('click', openCertModal);
    el.btnOpenCertMenu.addEventListener('click', openCertModal);

    // Menu buttons
    el.btnStartCampaign.addEventListener('click', () => {
      const saved = Store.load();
      startCampaign(Math.min(10, saved.unlockedStage || 1));
    });
    el.btnStartEndless.addEventListener('click', () => startEndless());

    // Stage Grid delegation
    el.stageGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.stage-card');
      if (!card || card.classList.contains('locked')) return;
      const stageId = Number(card.dataset.stage);
      startCampaign(stageId);
    });

    // HUD buttons
    el.btnPauseGame.addEventListener('click', () => setPaused(true));
    el.btnQuickRestart.addEventListener('click', restartCurrentRun);

    // Workbench: Pills
    el.pillsDrawer.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn || !isPlayable()) return;
      addPill(btn.dataset.pill);
    });
    el.btnUndoPill.addEventListener('click', () => { if (isPlayable()) undoPill(); });
    el.btnClearPills.addEventListener('click', () => { if (isPlayable()) clearPills(); });

    // Workbench: Syrup Flavor
    el.syrupFlavorPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.syrup-flavor-btn');
      if (!btn || !isPlayable()) return;
      selectSyrupFlavor(btn.dataset.syrup);
    });

    // Syrup Hold-to-Pour (Mouse + Touch Pointer)
    const startPour = (e) => {
      if (!isPlayable() || !state.order?.syrup) return;
      e.preventDefault();
      state.isPouring = true;
      el.btnPourSyrup.classList.add('pouring');
    };
    const stopPour = () => {
      state.isPouring = false;
      el.btnPourSyrup.classList.remove('pouring');
    };
    el.btnPourSyrup.addEventListener('pointerdown', startPour);
    window.addEventListener('pointerup', stopPour);
    window.addEventListener('pointercancel', stopPour);

    // Syrup Interactive Drag on Measuring Cup
    let draggingCup = false;
    const updateCupFromPointer = (clientY) => {
      const rect = el.cupInteractive.getBoundingClientRect();
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const newMl = Math.round(ratio * 15 * 2) / 2; // 0.5ml steps
      setSyrupMl(newMl, true);
    };
    el.cupInteractive.addEventListener('pointerdown', (e) => {
      if (!isPlayable() || !state.order?.syrup) return;
      draggingCup = true;
      el.cupInteractive.setPointerCapture(e.pointerId);
      updateCupFromPointer(e.clientY);
    });
    el.cupInteractive.addEventListener('pointermove', (e) => {
      if (!draggingCup || !isPlayable()) return;
      updateCupFromPointer(e.clientY);
    });
    el.cupInteractive.addEventListener('pointerup', () => { draggingCup = false; });
    el.cupInteractive.addEventListener('pointercancel', () => { draggingCup = false; });

    // Syrup Nudge Buttons
    document.querySelectorAll('.btn-nudge').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isPlayable() || !state.order?.syrup) return;
        const delta = Number(btn.dataset.ml);
        setSyrupMl(state.syrupMl + delta, true);
      });
    });
    el.btnResetSyrup.addEventListener('click', () => {
      if (!isPlayable()) return;
      setSyrupMl(0, false);
      AudioFX.playPillUndo();
    });

    // Stickers
    el.stickerPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-btn');
      if (!btn || !isPlayable()) return;
      selectSticker(btn.dataset.sticker);
    });

    // Cautions
    el.cautionPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-btn');
      if (!btn || !isPlayable()) return;
      selectCaution(btn.dataset.caution);
    });

    // Dispense
    el.btnDispense.addEventListener('click', () => {
      if (isPlayable()) submitOrder();
    });

    // Pause Modal
    el.btnResumeGame.addEventListener('click', () => setPaused(false));
    el.btnPauseRestart.addEventListener('click', () => {
      setPaused(false);
      restartCurrentRun();
    });
    el.btnPauseMenu.addEventListener('click', () => {
      setPaused(false);
      goMenu();
    });

    // Result Modal
    el.btnResultRetry.addEventListener('click', () => {
      el.modalResult.classList.add('hidden');
      restartCurrentRun();
    });
    el.btnResultNext.addEventListener('click', () => {
      el.modalResult.classList.add('hidden');
      if (state.mode === 'campaign' && state.stageId < 10) {
        startCampaign(state.stageId + 1);
      } else {
        startEndless();
      }
    });
    el.btnResultCert.addEventListener('click', () => {
      el.modalResult.classList.add('hidden');
      openCertModal();
    });
    el.btnResultMenu.addEventListener('click', () => {
      el.modalResult.classList.add('hidden');
      goMenu();
    });

    // Certificate Modal
    el.btnCloseCert.addEventListener('click', closeCertModal);
    el.modalCert.addEventListener('click', (e) => {
      if (e.target === el.modalCert) closeCertModal();
    });
    el.btnRefreshCert.addEventListener('click', refreshCertificate);
    el.certNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') refreshCertificate();
    });
    el.btnDownloadCert.addEventListener('click', () => {
      refreshCertificate();
      Cert.downloadPNG(el.certCanvas, el.certNameInput.value);
      AudioFX.playStageClear();
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }

  function handleKeyDown(e) {
    if (document.activeElement === el.certNameInput) return;

    if (e.key === 'm' || e.key === 'M') {
      toggleSound();
      return;
    }

    if (e.key === 'Escape') {
      if (!el.modalCert.classList.contains('hidden')) {
        closeCertModal();
      } else if (state.view === 'game' && state.running) {
        setPaused(!state.paused);
      }
      return;
    }

    if (!isPlayable()) return;

    const k = e.key.toLowerCase();
    if (k === '1') addPill('blue');
    else if (k === '2') addPill('yellow');
    else if (k === '3') addPill('red');
    else if (k === '4') addPill('green');
    else if (e.key === 'Backspace') { e.preventDefault(); undoPill(); }
    else if (k === 'r') { clearPills(); setSyrupMl(0, false); }
    else if (k === 's') {
      if (state.order?.syrup && !state.isPouring) {
        state.isPouring = true;
        el.btnPourSyrup.classList.add('pouring');
      }
    }
    else if (k === 'q') selectSticker('after_meal');
    else if (k === 'w') selectSticker('before_bed');
    else if (k === 'e') selectSticker('three_times');
    else if (k === 'a') selectCaution('drowsy');
    else if (k === 'd') selectCaution('no_empty');
    else if (k === 'f') selectCaution('shake_cold');
    else if (k === 'g') selectCaution('no_caffeine');
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      submitOrder();
    }
  }

  function handleKeyUp(e) {
    if (e.key.toLowerCase() === 's') {
      state.isPouring = false;
      el.btnPourSyrup.classList.remove('pouring');
    }
  }

  function isPlayable() {
    return state.view === 'game' && state.running && !state.paused;
  }

  function toggleSound() {
    const next = !AudioFX.isEnabled();
    AudioFX.setEnabled(next);
    Store.setSoundEnabled(next);
    updateSoundUI();
    if (next) AudioFX.playCheckClick();
  }

  function updateSoundUI() {
    const on = AudioFX.isEnabled();
    el.soundIcon.textContent = on ? '🔊' : '🔇';
    el.btnSoundToggle.setAttribute('aria-pressed', String(!on));
  }

  // =========================================================================
  // MENU & STAGE SELECTION
  // =========================================================================
  function renderMenu() {
    const saved = Store.load();
    const summary = Store.getSummary(saved);

    el.menuTotalStars.textContent = `★ ${summary.totalStars} / 30`;
    el.menuClearedCount.textContent = `${summary.clearedCount} / 10`;
    el.menuEndlessScore.textContent = `${summary.endlessBestScore.toLocaleString()}점`;
    el.menuMaxStreak.textContent = `${summary.endlessMaxStreak}명`;
    el.campaignNextLabel.textContent = `Stage ${Math.min(10, summary.unlockedStage)} 도전`;
    el.endlessBestChip.textContent = `최고 ${summary.endlessBestScore.toLocaleString()}점 · ${summary.endlessMaxStreak}연속`;

    el.stageGrid.innerHTML = Data.STAGES.map((st) => {
      const rec = saved.stages[st.id] || { stars: 0, bestScore: 0 };
      const unlocked = st.id <= saved.unlockedStage;
      const isCurrent = st.id === saved.unlockedStage;
      const starsHtml = [1, 2, 3].map((n) =>
        `<span class="${n <= rec.stars ? 'filled' : ''}">★</span>`
      ).join('');

      return `
        <button type="button"
          class="stage-card ${!unlocked ? 'locked' : ''} ${rec.stars > 0 ? 'cleared' : ''} ${isCurrent ? 'current' : ''}"
          data-stage="${st.id}"
          ${!unlocked ? 'disabled aria-disabled="true"' : ''}>
          <div class="stage-card-top">
            <span class="stage-num-badge">STAGE ${st.id}</span>
            <span class="stage-stars" aria-label="별 ${rec.stars}개">${unlocked ? starsHtml : '🔒'}</span>
          </div>
          <div class="stage-title">${st.title}</div>
          <div class="stage-meta">목표 ${st.goal}명 · ${st.timeLimit}초</div>
          <div class="stage-best">${rec.bestScore > 0 ? `최고 ${rec.bestScore.toLocaleString()}점` : st.subtitle}</div>
        </button>
      `;
    }).join('');
  }

  function goMenu() {
    stopLoop();
    state.running = false;
    state.paused = false;
    state.view = 'menu';
    el.modalPause.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    el.screenGame.classList.remove('active');
    el.screenMenu.classList.add('active');
    renderMenu();
  }

  // =========================================================================
  // GAME START & LOOP
  // =========================================================================
  function startCampaign(stageId) {
    const cfg = Data.STAGES.find((s) => s.id === stageId) || Data.STAGES[0];
    state.mode = 'campaign';
    state.stageId = cfg.id;
    state.stageConfig = cfg;
    beginRun();
  }

  function startEndless() {
    state.mode = 'endless';
    state.stageId = 0;
    state.stageConfig = null;
    beginRun();
  }

  function restartCurrentRun() {
    if (state.mode === 'campaign') startCampaign(state.stageId);
    else startEndless();
  }

  function beginRun() {
    stopLoop();
    state.view = 'game';
    state.running = true;
    state.paused = false;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.fever = 0;
    state.feverActive = false;
    state.served = 0;
    state.perfectCount = 0;
    state.attempts = 0;
    state.orderSeq = 0;
    state.hearts = 3;
    state.timeLeft = state.mode === 'campaign' ? state.stageConfig.timeLimit : 0;

    el.screenMenu.classList.remove('active');
    el.screenGame.classList.add('active');
    el.modalPause.classList.add('hidden');
    el.modalResult.classList.add('hidden');

    if (state.mode === 'campaign') {
      el.hudTimerBox.classList.remove('hidden');
      el.hudHeartsBox.classList.add('hidden');
      el.hudStageTitle.textContent = `Stage ${state.stageId} · ${state.stageConfig.title}`;
    } else {
      el.hudTimerBox.classList.add('hidden');
      el.hudHeartsBox.classList.remove('hidden');
      el.hudStageTitle.textContent = '무한 야간 당번';
    }

    spawnNextCustomer();
    updateHUD();

    state.lastTs = performance.now();
    state.rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.isPouring = false;
    el.btnPourSyrup.classList.remove('pouring');
  }

  function setPaused(flag) {
    if (!state.running) return;
    state.paused = flag;
    state.isPouring = false;
    el.btnPourSyrup.classList.remove('pouring');
    el.modalPause.classList.toggle('hidden', !flag);
    if (!flag) {
      state.lastTs = performance.now();
    }
  }

  function tick(ts) {
    state.rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (ts - state.lastTs) / 1000);
    state.lastTs = ts;

    if (!state.running || state.paused) return;

    // Campaign timer
    if (state.mode === 'campaign') {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHUD();
        finishRun(state.served >= state.stageConfig.goal);
        return;
      }
    }

    // Customer patience
    if (state.order) {
      state.orderElapsed += dt;
      state.patienceLeft -= dt;
      updatePatienceUI();

      if (state.patienceLeft <= 0) {
        handleCustomerTimeout();
        return;
      }
    }

    // Continuous syrup pouring while holding button or S key
    if (state.isPouring && state.order?.syrup) {
      const pourSpeed = 6.2; // ml per second — smooth & controllable
      const nextMl = Math.min(15, state.syrupMl + pourSpeed * dt);
      setSyrupMl(nextMl, false);
      if (Math.abs(nextMl - state.lastSyrupTickMl) >= 0.85) {
        state.lastSyrupTickMl = nextMl;
        AudioFX.playSyrupTick(nextMl / 15);
      }
    }

    updateHUD();
  }

  // =========================================================================
  // CUSTOMER & ORDER MANAGEMENT
  // =========================================================================
  function spawnNextCustomer() {
    state.orderSeq += 1;
    const cfg = state.mode === 'campaign'
      ? state.stageConfig
      : Data.getEndlessConfig(state.served);

    state.order = Data.generateOrder(cfg, state.orderSeq);
    state.orderElapsed = 0;
    state.patienceLeft = state.order.patience;

    // Reset workbench draft
    state.trayPills = [];
    state.syrupMl = 0;
    state.lastSyrupTickMl = 0;
    state.isPouring = false;
    el.btnPourSyrup.classList.remove('pouring');
    state.selectedSyrupId = state.order.syrup ? 'strawberry' : 'strawberry';
    state.selectedStickerId = null;
    state.selectedCautionId = null;

    renderCustomerAndRx();
    renderWorkbenchState();
  }

  function renderCustomerAndRx() {
    const ord = state.order;
    if (!ord) return;

    // Animate card entry
    el.customerCard.classList.remove('enter', 'urgent');
    void el.customerCard.offsetWidth;
    el.customerCard.classList.add('enter');

    el.customerAvatarWrap.innerHTML = Data.renderCustomerSVG(ord.customer, 'normal');
    el.customerTag.textContent = ord.customer.tag;
    el.customerName.textContent = ord.customer.name;
    el.customerSpeech.innerHTML = ord.speechHtml;
    el.rxNumber.textContent = `#${String(ord.seq).padStart(3, '0')}`;

    // Pills prescription
    el.rxPillsList.innerHTML = Object.entries(ord.pills).map(([pid, count]) => {
      const info = Data.PILLS.find((p) => p.id === pid);
      return `<span class="rx-pill-chip" data-rx-pill="${pid}">
        <span class="pill-swatch ${pid}"></span>
        <span>${info.name}</span>
        <strong>×${count}</strong>
      </span>`;
    }).join('');

    // Syrup prescription
    if (ord.syrup) {
      const sInfo = Data.SYRUPS.find((s) => s.id === ord.syrup.id);
      el.rxSyrupSpec.innerHTML = `
        <span class="syrup-dot" style="background:${sInfo.color}"></span>
        <span>${sInfo.name} 시럽</span>
        <strong>${ord.syrup.ml}ml</strong>
      `;
      el.syrupModule.classList.remove('not-needed');
      // Position target zone on cup (0~15ml)
      const pct = (ord.syrup.ml / 15) * 100;
      el.cupTargetZone.style.bottom = `${Math.max(0, pct - 7)}%`;
      el.cupTargetTag.textContent = `${ord.syrup.ml}ml`;
    } else {
      el.rxSyrupSpec.innerHTML = '<span class="rx-none-tag">시럽 없음 (패스)</span>';
      el.syrupModule.classList.add('not-needed');
    }

    // Sticker prescription
    const stInfo = Data.STICKERS.find((s) => s.id === ord.stickerId);
    if (ord.hideStickerInRx) {
      el.rxStickerSpec.innerHTML = '<span class="rx-clue-tag">💬 손님 말풍선 확인!</span>';
    } else {
      el.rxStickerSpec.textContent = stInfo.label;
    }

    // Caution prescription
    const cInfo = Data.CAUTIONS.find((c) => c.id === ord.cautionId);
    if (ord.hideCautionInRx) {
      el.rxCautionSpec.innerHTML = '<span class="rx-clue-tag">💬 손님 말풍선 확인!</span>';
    } else {
      el.rxCautionSpec.textContent = cInfo.label;
    }

    updatePatienceUI();
  }

  function updatePatienceUI() {
    if (!state.order) return;
    const pct = Math.max(0, Math.min(100, (state.patienceLeft / state.order.patience) * 100));
    el.patienceBar.style.width = `${pct}%`;
    el.patienceSeconds.textContent = `${Math.ceil(state.patienceLeft)}s`;

    el.patienceBar.classList.remove('warn', 'crit');
    if (pct < 28) {
      el.patienceBar.classList.add('crit');
      if (!el.customerCard.classList.contains('urgent')) {
        el.customerCard.classList.add('urgent');
        el.customerAvatarWrap.innerHTML = Data.renderCustomerSVG(state.order.customer, 'urgent');
      }
    } else if (pct < 55) {
      el.patienceBar.classList.add('warn');
    }
  }

  // =========================================================================
  // WORKBENCH ACTIONS
  // =========================================================================
  function addPill(pillId) {
    if (state.trayPills.length >= 12) return;
    state.trayPills.push(pillId);
    AudioFX.playPillDrop();
    renderWorkbenchState();
  }

  function undoPill() {
    if (state.trayPills.length === 0) return;
    state.trayPills.pop();
    AudioFX.playPillUndo();
    renderWorkbenchState();
  }

  function clearPills() {
    if (state.trayPills.length === 0) return;
    state.trayPills = [];
    AudioFX.playPillUndo();
    renderWorkbenchState();
  }

  function selectSyrupFlavor(syrupId) {
    state.selectedSyrupId = syrupId;
    AudioFX.playCheckClick();
    renderWorkbenchState();
  }

  function setSyrupMl(val, playTick) {
    const clamped = Math.max(0, Math.min(15, Number(val)));
    state.syrupMl = Math.round(clamped * 10) / 10;
    if (playTick) AudioFX.playSyrupTick(state.syrupMl / 15);
    renderWorkbenchState();
  }

  function selectSticker(stickerId) {
    state.selectedStickerId = stickerId;
    AudioFX.playStickerSnap();
    renderWorkbenchState();
  }

  function selectCaution(cautionId) {
    state.selectedCautionId = cautionId;
    AudioFX.playCheckClick();
    renderWorkbenchState();
  }

  function getTrayCounts() {
    const counts = { blue: 0, yellow: 0, red: 0, green: 0 };
    state.trayPills.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    return counts;
  }

  function renderWorkbenchState() {
    const counts = getTrayCounts();
    const ord = state.order;

    // 1. Pill Drawer Counts
    Data.PILLS.forEach((p) => {
      const btn = el.pillsDrawer.querySelector(`[data-pill="${p.id}"]`);
      const badge = document.getElementById(`pillCount_${p.id}`);
      const c = counts[p.id] || 0;
      badge.textContent = String(c);
      btn.classList.toggle('has-count', c > 0);

      // Highlight matched Rx chip
      const rxChip = el.rxPillsList.querySelector(`[data-rx-pill="${p.id}"]`);
      if (rxChip && ord) {
        rxChip.classList.toggle('matched', c === ord.pills[p.id]);
      }
    });

    // Medicine Bag Pill Tokens
    if (state.trayPills.length === 0) {
      el.bagTrayPills.innerHTML = '<span class="tray-placeholder">알약을 담아주세요</span>';
    } else {
      el.bagTrayPills.innerHTML = Object.entries(counts)
        .filter(([, c]) => c > 0)
        .map(([pid, c]) => {
          const info = Data.PILLS.find((p) => p.id === pid);
          return `<span class="tray-pill-token"><span class="pill-swatch ${pid}"></span>${info.name} ×${c}</span>`;
        }).join('');
    }

    // 2. Syrup Flavor & Liquid Level
    const activeSyrup = Data.SYRUPS.find((s) => s.id === state.selectedSyrupId) || Data.SYRUPS[0];
    el.syrupFlavorPicker.querySelectorAll('.syrup-flavor-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.syrup === state.selectedSyrupId);
    });
    el.syrupReadout.textContent = `${state.syrupMl.toFixed(1)} ml`;
    el.cupLiquid.style.height = `${(state.syrupMl / 15) * 100}%`;
    el.cupLiquid.style.backgroundColor = activeSyrup.color;
    el.cupInteractive.setAttribute('aria-valuenow', String(state.syrupMl));

    // 3. Stickers
    el.stickerPicker.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.sticker === state.selectedStickerId);
    });
    if (state.selectedStickerId) {
      const st = Data.STICKERS.find((s) => s.id === state.selectedStickerId);
      el.bagStickerSlot.textContent = `🏷 ${st.label}`;
      el.bagStickerSlot.classList.add('stamped');
    } else {
      el.bagStickerSlot.textContent = '스티커 미부착';
      el.bagStickerSlot.classList.remove('stamped');
    }

    // 4. Cautions
    el.cautionPicker.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.caution === state.selectedCautionId);
    });
    if (state.selectedCautionId) {
      const c = Data.CAUTIONS.find((item) => item.id === state.selectedCautionId);
      el.bagCautionSlot.textContent = `✓ ${c.label}`;
      el.bagCautionSlot.classList.add('stamped');
    } else {
      el.bagCautionSlot.textContent = '복약지도 미체크';
      el.bagCautionSlot.classList.remove('stamped');
    }

    // Step readiness indicators
    const pillsFilled = state.trayPills.length > 0;
    const syrupFilled = !ord?.syrup || state.syrupMl > 0;
    const stickerFilled = Boolean(state.selectedStickerId);
    const cautionFilled = Boolean(state.selectedCautionId);

    setCheckDot('pills', pillsFilled);
    setCheckDot('syrup', syrupFilled);
    setCheckDot('sticker', stickerFilled);
    setCheckDot('caution', cautionFilled);

    el.btnDispense.classList.toggle('ready', pillsFilled && syrupFilled && stickerFilled && cautionFilled);
  }

  function setCheckDot(step, done) {
    const dot = el.stepChecks.querySelector(`[data-step="${step}"]`);
    if (dot) dot.classList.toggle('done', done);
  }

  // =========================================================================
  // ORDER EVALUATION & SCORING
  // =========================================================================
  function submitOrder() {
    const ord = state.order;
    if (!ord) return;

    state.attempts += 1;
    const counts = getTrayCounts();

    // 1. Validate pills exact match
    let pillsOk = true;
    for (const p of Data.PILLS) {
      const expected = ord.pills[p.id] || 0;
      if ((counts[p.id] || 0) !== expected) {
        pillsOk = false;
        break;
      }
    }

    // 2. Validate syrup
    let syrupQuality = 'perfect'; // 'perfect' | 'good' | 'miss'
    let failReason = '';
    if (!pillsOk) {
      failReason = '알약 색깔·개수가 처방전과 달라요!';
    } else if (ord.syrup) {
      if (state.selectedSyrupId !== ord.syrup.id) {
        syrupQuality = 'miss';
        failReason = '시럽 종류가 잘못됐어요!';
      } else {
        const diff = Math.abs(state.syrupMl - ord.syrup.ml);
        if (diff <= 1.0) syrupQuality = 'perfect';
        else if (diff <= 1.8) syrupQuality = 'good';
        else {
          syrupQuality = 'miss';
          failReason = `시럽 눈금 오차 (${state.syrupMl.toFixed(1)}ml / 목표 ${ord.syrup.ml}ml)`;
        }
      }
    }

    // 3. Validate sticker
    if (!failReason && state.selectedStickerId !== ord.stickerId) {
      failReason = state.selectedStickerId ? '복용법 스티커가 달라요!' : '복용법 스티커를 붙여주세요!';
    }

    // 4. Validate caution
    if (!failReason && state.selectedCautionId !== ord.cautionId) {
      failReason = state.selectedCautionId ? '주의사항 복약지도가 달라요!' : '주의사항 한마디를 체크하세요!';
    }

    if (failReason) {
      handleMiss(failReason);
      return;
    }

    // SUCCESS!
    const isPerfect = syrupQuality === 'perfect';
    const isLightning = state.orderElapsed <= 4.5;
    state.served += 1;
    if (isPerfect) state.perfectCount += 1;
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    // Fever gauge
    state.fever = Math.min(100, state.fever + (isPerfect ? 28 : 16));
    if (state.fever >= 100) {
      state.feverActive = true;
    }

    // Endless bonus heart on 10-streak
    if (state.mode === 'endless' && state.combo > 0 && state.combo % 10 === 0 && state.hearts < 3) {
      state.hearts += 1;
    }

    const basePoints = isPerfect ? 420 : 300;
    const speedBonus = Math.round((state.patienceLeft / ord.patience) * 200) + (isLightning ? 150 : 0);
    const comboBonus = Math.min(state.combo - 1, 10) * 45;
    const feverMult = state.feverActive ? 1.5 : 1;
    const gained = Math.round((basePoints + speedBonus + comboBonus) * feverMult);
    state.score += gained;

    if (state.feverActive) {
      state.fever = Math.max(0, state.fever - 34);
      if (state.fever <= 0) state.feverActive = false;
    }

    Store.addDispenseStats(1, isPerfect ? 1 : 0, 1);
    AudioFX.playSuccess(isPerfect, state.combo);

    el.customerAvatarWrap.innerHTML = Data.renderCustomerSVG(ord.customer, 'happy');
    const tag = isLightning ? '⚡ 3초 번개 조제!' : (isPerfect ? '✨ 완벽 조제!' : '👍 조제 성공!');
    showFeedback(
      `${tag} +${gained}점 ${state.combo >= 2 ? `(${state.combo}연속!)` : ''}`,
      isPerfect ? 'perfect' : 'good'
    );

    updateHUD();

    // Check Campaign Goal Clear
    if (state.mode === 'campaign' && state.served >= state.stageConfig.goal) {
      const timeBonus = Math.round(state.timeLeft * 25);
      state.score += timeBonus;
      finishRun(true);
      return;
    }

    spawnNextCustomer();
  }

  function handleMiss(reason) {
    state.combo = 0;
    state.fever = Math.max(0, state.fever - 25);
    state.feverActive = false;
    Store.addDispenseStats(0, 0, 1);
    AudioFX.playFail();

    if (state.mode === 'campaign') {
      state.timeLeft = Math.max(0, state.timeLeft - 4);
      showFeedback(`❌ 오조제! ${reason} (-4초)`, 'miss');
      updateHUD();
      if (state.timeLeft <= 0) {
        finishRun(state.served >= state.stageConfig.goal);
      }
    } else {
      state.hearts -= 1;
      showFeedback(`❌ 오조제! ${reason} (체력 -1)`, 'miss');
      updateHUD();
      if (state.hearts <= 0) {
        finishRun(false);
      }
    }
  }

  function handleCustomerTimeout() {
    state.attempts += 1;
    state.combo = 0;
    state.fever = 0;
    state.feverActive = false;
    Store.addDispenseStats(0, 0, 1);
    AudioFX.playFail();

    if (state.mode === 'endless') {
      state.hearts -= 1;
      showFeedback('⏰ 손님이 기다리다 나가셨어요! (체력 -1)', 'miss');
      updateHUD();
      if (state.hearts <= 0) {
        finishRun(false);
        return;
      }
    } else {
      showFeedback('⏰ 손님이 기다리다 나가셨어요! 다음 손님 접수!', 'miss');
    }
    spawnNextCustomer();
  }

  function showFeedback(text, kind) {
    el.feedbackBanner.textContent = text;
    el.feedbackBanner.className = `feedback-banner ${kind} show`;
    if (state.feedbackTimer) clearTimeout(state.feedbackTimer);
    state.feedbackTimer = setTimeout(() => {
      el.feedbackBanner.classList.remove('show');
    }, 1500);
  }

  function updateHUD() {
    el.hudScore.textContent = state.score.toLocaleString();
    el.hudCombo.textContent = `${state.combo}연속`;

    if (state.mode === 'campaign') {
      el.hudGoalText.textContent = `목표 ${state.served} / ${state.stageConfig.goal}명`;
      el.hudTimer.textContent = `${state.timeLeft.toFixed(1)}s`;
      el.hudTimerBox.classList.toggle('danger', state.timeLeft <= 10);
    } else {
      el.hudGoalText.textContent = `조제 완료 ${state.served}명`;
      el.hudHearts.textContent = '❤️'.repeat(Math.max(0, state.hearts)) + '🤍'.repeat(Math.max(0, 3 - state.hearts));
    }

    el.feverFill.style.width = `${state.fever}%`;
    el.feverFill.classList.toggle('active', state.feverActive);
    el.feverLabel.classList.toggle('active', state.feverActive);
    el.feverLabel.textContent = state.feverActive ? 'FEVER ×1.5' : 'FEVER';
  }

  // =========================================================================
  // FINISH & RESULT MODAL
  // =========================================================================
  function finishRun(cleared) {
    stopLoop();
    state.running = false;

    const accuracy = state.attempts > 0 ? Math.round((state.served / state.attempts) * 100) : 0;
    let stars = 0;
    let isNewRecord = false;

    if (state.mode === 'campaign') {
      if (cleared) {
        stars = 1;
        if (state.score >= state.stageConfig.star2Score && accuracy >= 75) stars = 2;
        if (state.score >= state.stageConfig.star3Score && accuracy >= 90) stars = 3;
        const res = Store.recordStageClear(state.stageId, stars, state.score, accuracy);
        isNewRecord = res.isNewRecord;
        AudioFX.playStageClear();
      } else {
        AudioFX.playGameOver();
      }

      el.resultBadge.textContent = cleared ? `STAGE ${state.stageId} CLEAR!` : `STAGE ${state.stageId} TIME UP`;
      el.resultBadge.classList.toggle('fail', !cleared);
      el.resultTitle.textContent = cleared ? `${state.stageConfig.title} 돌파!` : '조금만 더 빠르면 완벽해요!';
      el.resultStars.classList.remove('hidden');
      el.resultStars.innerHTML = [1, 2, 3].map((n) => `<span class="${n <= stars ? 'filled' : ''}">★</span>`).join('');
      el.resultComment.textContent = cleared
        ? (stars === 3 ? '동네에 소문날 전설의 3초 조제 실력이에요!' : '안정적인 조제 완료! 별 3개 완벽 조제도 노려보세요.')
        : `목표 ${state.stageConfig.goal}명 중 ${state.served}명 조제 완료. 즉시 재도전해 보세요!`;

      el.btnResultNext.classList.toggle('hidden', !cleared);
      el.btnResultNext.textContent = state.stageId < 10 ? `Stage ${state.stageId + 1} 도전 →` : '무한 야간 당번 도전 →';
    } else {
      const res = Store.recordEndlessRun(state.score, state.maxCombo);
      isNewRecord = res.isNewRecord;
      AudioFX.playGameOver();

      el.resultBadge.textContent = 'ENDLESS SHIFT FINISH';
      el.resultBadge.classList.remove('fail');
      el.resultTitle.textContent = '야간 당번 근무 종료!';
      el.resultStars.classList.add('hidden');
      el.resultComment.textContent = `총 ${state.served}명의 동네 손님을 무사히 돌봤습니다!`;
      el.btnResultNext.classList.add('hidden');
    }

    el.resScore.textContent = `${state.score.toLocaleString()}점`;
    el.resServed.textContent = `${state.served}명`;
    el.resAccuracy.textContent = `${accuracy}%`;
    el.resMaxCombo.textContent = `${state.maxCombo}연속`;
    el.resultNewRecord.classList.toggle('hidden', !isNewRecord);

    el.modalResult.classList.remove('hidden');
  }

  // =========================================================================
  // 1080×1350 CERTIFICATE MODAL
  // =========================================================================
  function openCertModal() {
    const saved = Store.load();
    el.certNameInput.value = saved.playerName || '김똑딱 약사';
    refreshCertificate();
    el.modalCert.classList.remove('hidden');
  }

  function closeCertModal() {
    el.modalCert.classList.add('hidden');
  }

  function refreshCertificate() {
    const updated = Store.setPlayerName(el.certNameInput.value);
    const summary = Store.getSummary(updated);
    Cert.render(el.certCanvas, summary);
  }

  // Expose minimal test helper for automated QA verification without polluting globals
  window.__PHARMACY_DEBUG__ = {
    getState: () => ({
      view: state.view,
      mode: state.mode,
      stageId: state.stageId,
      score: state.score,
      served: state.served,
      combo: state.combo,
      order: state.order
    })
  };

  init();
})();
