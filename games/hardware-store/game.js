// game.js — Main state machine, HUD, campaign & endless loop, controls, and certificate modal
(() => {
  const { HWStorage, HWSound, HWData, HWWorkbenches, HWCertificate } = window;

  let saveData = HWStorage.load();
  HWSound.setMuted(saveData.muted);

  // DOM References
  const screens = {
    home: document.getElementById('screen-home'),
    stages: document.getElementById('screen-stages'),
    play: document.getElementById('screen-play')
  };

  const els = {
    brandHome: document.getElementById('btn-brand-home'),
    btnMute: document.getElementById('btn-mute'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    muteLabel: document.getElementById('mute-label'),
    btnOpenCertTop: document.getElementById('btn-open-cert-top'),
    btnStartCampaign: document.getElementById('btn-start-campaign'),
    btnStartEndless: document.getElementById('btn-start-endless'),
    btnHomeCert: document.getElementById('btn-home-cert'),
    homeRank: document.getElementById('home-rank'),
    homeStars: document.getElementById('home-stars'),
    homeEndlessBest: document.getElementById('home-endless-best'),
    homeEndlessStreak: document.getElementById('home-endless-streak'),

    stageGrid: document.getElementById('stage-grid'),
    btnStagesEndless: document.getElementById('btn-stages-endless'),
    btnStagesBack: document.getElementById('btn-stages-back'),

    hudModeBadge: document.getElementById('hud-mode-badge'),
    hudOrders: document.getElementById('hud-orders'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    hudTime: document.getElementById('hud-time'),
    hudTimerFill: document.getElementById('hud-timer-fill'),
    btnRetryNow: document.getElementById('btn-retry-now'),
    btnExitPlay: document.getElementById('btn-exit-play'),

    customerAvatar: document.getElementById('customer-avatar'),
    customerName: document.getElementById('customer-name'),
    customerRole: document.getElementById('customer-role'),
    customerLine: document.getElementById('customer-line'),
    orderSteps: document.getElementById('order-steps'),

    canvas: document.getElementById('workbench-canvas'),
    stampOverlay: document.getElementById('stamp-overlay'),
    stampText: document.getElementById('stamp-text'),
    playFeedback: document.getElementById('play-feedback'),
    playHint: document.getElementById('play-hint'),

    modalResult: document.getElementById('modal-result'),
    resultBadge: document.getElementById('result-badge'),
    resultTitle: document.getElementById('result-title'),
    resultSubtitle: document.getElementById('result-subtitle'),
    resultStars: document.getElementById('result-stars'),
    resScore: document.getElementById('res-score'),
    resOrders: document.getElementById('res-orders'),
    resStreak: document.getElementById('res-streak'),
    resBest: document.getElementById('res-best'),
    btnResNext: document.getElementById('btn-res-next'),
    btnResRetry: document.getElementById('btn-res-retry'),
    btnResCert: document.getElementById('btn-res-cert'),
    btnResMenu: document.getElementById('btn-res-menu'),

    modalCert: document.getElementById('modal-cert'),
    btnCloseCert: document.getElementById('btn-close-cert'),
    inputShopName: document.getElementById('input-shop-name'),
    certPreviewCanvas: document.getElementById('cert-preview-canvas'),
    btnDownloadCert: document.getElementById('btn-download-cert'),
    certDownloadStatus: document.getElementById('cert-download-status')
  };

  const ctx = els.canvas.getContext('2d');

  // Active Game Session State
  const session = {
    active: false,
    mode: 'campaign', // 'campaign' | 'endless'
    stageId: 1,
    stageSpec: null,
    ordersQueue: [],
    orderIdx: 0,
    currentOrder: null,
    taskIdx: 0,
    bench: null,
    score: 0,
    combo: 0,
    maxCombo: 0,
    completedOrders: 0,
    perfectTasks: 0,
    timeLeft: 60,
    maxTime: 60,
    lastSecondBeep: -1,
    paused: false,
    stampTimer: 0
  };

  let lastFrameTime = performance.now();
  let lastCertDownloadInfo = null;

  // =========================================================================
  // UI Navigation & Sync
  // =========================================================================
  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
    if (name === 'home') {
      session.active = false;
      renderHomeLedger();
    } else if (name === 'stages') {
      session.active = false;
      renderStageGrid();
    }
  }

  function syncMuteUI() {
    els.btnMute.setAttribute('aria-pressed', String(saveData.muted));
    els.iconSoundOn.classList.toggle('hidden', saveData.muted);
    els.iconSoundOff.classList.toggle('hidden', !saveData.muted);
    els.muteLabel.textContent = saveData.muted ? '효과음 OFF' : '효과음 ON';
  }

  function renderHomeLedger() {
    const rank = HWStorage.getMasterRank(saveData);
    const totalStars = HWStorage.getTotalStars(saveData);
    els.homeRank.textContent = `[${rank.grade}] ${rank.title}`;
    els.homeStars.textContent = `★ ${totalStars} / 30`;
    els.homeEndlessBest.textContent = `${(saveData.endlessBestScore || 0).toLocaleString()}점`;
    els.homeEndlessStreak.textContent = `${saveData.endlessMaxStreak || 0}연속`;
  }

  function makeStarHTML(earned, total = 3) {
    let html = '';
    for (let i = 1; i <= total; i++) {
      html += i <= earned ? '<span>★</span>' : '<span class="star-off">★</span>';
    }
    return html;
  }

  function renderStageGrid() {
    els.stageGrid.innerHTML = '';
    for (const st of HWData.STAGES) {
      const unlocked = st.id <= saveData.unlockedStage;
      const stars = saveData.stageStars[String(st.id)] || 0;
      const best = saveData.stageBestScores[String(st.id)] || 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-card';
      btn.disabled = !unlocked;
      btn.dataset.stageId = String(st.id);

      btn.innerHTML = `
        <div class="stage-card-top">
          <span class="stage-num">Stage ${st.id} · ${st.badge}</span>
          <span class="stage-stars" aria-label="별 ${stars}개">${makeStarHTML(stars)}</span>
        </div>
        <h3>${st.title}</h3>
        <p>${st.subtitle}</p>
        <div class="stage-card-foot">
          <span>${unlocked ? `제한 ${st.timeLimit}초 · 손님 ${st.orders.length}팀` : '이전 스테이지 클리어 시 해제'}</span>
          <strong>${best > 0 ? `최고 ${best.toLocaleString()}점` : unlocked ? '도전 가능' : '잠김'}</strong>
        </div>
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          HWSound.playClick();
          startCampaignStage(st.id);
        });
      }
      els.stageGrid.appendChild(btn);
    }
  }

  function renderCustomerAvatar(cust) {
    els.customerAvatar.innerHTML = `
      <svg viewBox="0 0 44 44" width="44" height="44">
        <rect width="44" height="44" fill="${cust.avatarBg}"/>
        <path d="M8 44C9 33 15 29 22 29C29 29 35 33 36 44Z" fill="${cust.shirt}"/>
        <circle cx="22" cy="18" r="8.5" fill="#F3D2B3"/>
        <path d="M13 17C13 11 17 8 22 8C27 8 31 11 31 17C28 14 25 13 22 13C19 13 16 14 13 17Z" fill="#232B33"/>
        <circle cx="19" cy="18.5" r="1.2" fill="#1A222A"/>
        <circle cx="25" cy="18.5" r="1.2" fill="#1A222A"/>
        <path d="M19.5 22C21 23.2 23 23.2 24.5 22" fill="none" stroke="#8C543A" stroke-width="1.3" stroke-linecap="round"/>
        <rect x="17" y="31" width="10" height="4" rx="2" fill="${cust.accent}"/>
      </svg>
    `;
  }

  function setFeedback(msg, tone = 'info') {
    els.playFeedback.textContent = msg;
    els.playFeedback.className = `feedback-pill ${tone}`;
  }

  function showStamp(text) {
    els.stampText.textContent = text;
    els.stampOverlay.classList.remove('hidden');
    session.stampTimer = 0.65;
  }

  // =========================================================================
  // Session Lifecycle: Campaign & Endless
  // =========================================================================
  function startCampaignStage(stageId) {
    const spec = HWData.STAGES.find((s) => s.id === stageId) || HWData.STAGES[0];
    els.modalResult.classList.add('hidden');
    showScreen('play');

    session.active = true;
    session.paused = false;
    session.mode = 'campaign';
    session.stageId = spec.id;
    session.stageSpec = spec;
    session.ordersQueue = spec.orders.map((o) => ({
      customer: o.customer,
      tasks: o.tasks.map((t) => ({ ...t }))
    }));
    session.orderIdx = 0;
    session.taskIdx = 0;
    session.score = 0;
    session.combo = 0;
    session.maxCombo = 0;
    session.completedOrders = 0;
    session.perfectTasks = 0;
    session.timeLeft = spec.timeLimit;
    session.maxTime = spec.timeLimit;
    session.lastSecondBeep = -1;
    session.stampTimer = 0;
    els.stampOverlay.classList.add('hidden');

    els.hudModeBadge.textContent = `Stage ${spec.id} · ${spec.badge}`;
    HWSound.playDoorbell();
    loadCurrentOrder();
    syncPlayHUD();
  }

  function startEndlessMode() {
    els.modalResult.classList.add('hidden');
    showScreen('play');

    session.active = true;
    session.paused = false;
    session.mode = 'endless';
    session.stageId = 0;
    session.stageSpec = null;
    session.ordersQueue = [];
    session.orderIdx = 0;
    session.taskIdx = 0;
    session.score = 0;
    session.combo = 0;
    session.maxCombo = 0;
    session.completedOrders = 0;
    session.perfectTasks = 0;
    session.timeLeft = 60;
    session.maxTime = 60;
    session.lastSecondBeep = -1;
    session.stampTimer = 0;
    els.stampOverlay.classList.add('hidden');

    els.hudModeBadge.textContent = '무한 모드';
    HWSound.playDoorbell();
    loadNextEndlessOrder();
    syncPlayHUD();
  }

  function loadNextEndlessOrder() {
    session.currentOrder = HWData.generateEndlessOrder(session.completedOrders);
    session.taskIdx = 0;
    mountCurrentTask();
  }

  function loadCurrentOrder() {
    session.currentOrder = session.ordersQueue[session.orderIdx];
    session.taskIdx = 0;
    mountCurrentTask();
  }

  function mountCurrentTask() {
    const order = session.currentOrder;
    if (!order) return;
    const taskSpec = order.tasks[session.taskIdx];
    const cust = HWData.getCustomer(order.customer);
    const meta = HWData.MECHANIC_META[taskSpec.type];

    renderCustomerAvatar(cust);
    els.customerName.textContent = cust.name;
    els.customerRole.textContent = cust.role;
    els.customerLine.textContent = cust.lines[taskSpec.type] || '사장님, 깔끔하게 수리 부탁드립니다!';

    // Render step pills for single or compound orders
    els.orderSteps.innerHTML = '';
    order.tasks.forEach((t, idx) => {
      const m = HWData.MECHANIC_META[t.type];
      const pill = document.createElement('span');
      pill.className = 'step-pill' + (idx < session.taskIdx ? ' done' : idx === session.taskIdx ? ' current' : '');
      pill.textContent = idx < session.taskIdx ? `${idx + 1}. ${m.short} ✓` : `${idx + 1}. ${m.name}`;
      els.orderSteps.appendChild(pill);
    });

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    els.playHint.textContent = isTouch ? meta.hintTouch : meta.hintPC;
    setFeedback(`[${meta.name}] 작업을 시작하세요!`, 'info');

    session.bench = HWWorkbenches.createBench(taskSpec, {
      onFeedback: (msg, tone) => setFeedback(msg, tone),
      onComplete: (result) => handleTaskComplete(result)
    });
    syncPlayHUD();
  }

  function handleTaskComplete(result) {
    if (!session.active) return;

    // Score & Combo calculation
    if (result.perfect) {
      session.combo += 1;
      session.perfectTasks += 1;
    } else {
      session.combo = Math.max(1, session.combo);
    }
    session.maxCombo = Math.max(session.maxCombo, session.combo);

    const basePoints = 550;
    const perfectBonus = result.perfect ? 250 : 0;
    const comboBonus = Math.min(600, (session.combo - 1) * 100);
    const gained = basePoints + perfectBonus + comboBonus;
    session.score += gained;

    // Persist lifetime repair counts right away
    saveData.totalRepairs = (saveData.totalRepairs || 0) + 1;
    if (result.perfect) {
      saveData.perfectRepairs = (saveData.perfectRepairs || 0) + 1;
    }
    saveData.mechanicsCleared[result.type] = (saveData.mechanicsCleared[result.type] || 0) + 1;
    HWStorage.save(saveData);

    // Check if there are remaining subtasks in this customer's compound order
    const order = session.currentOrder;
    if (session.taskIdx + 1 < order.tasks.length) {
      session.taskIdx += 1;
      HWSound.playStamp();
      showStamp(`+${gained}점 · 다음 작업!`);
      mountCurrentTask();
      return;
    }

    // Customer Order completely finished!
    session.completedOrders += 1;
    HWSound.playStamp();
    showStamp(result.perfect ? `완벽 수리! +${gained}` : `수리 완료! +${gained}`);

    if (session.mode === 'endless') {
      // Time bonus refill in Endless Mode (tightens gradually as count rises)
      const refill = Math.max(7, 13 - Math.floor(session.completedOrders / 5)) + (result.perfect ? 2 : 0);
      session.timeLeft = Math.min(session.maxTime, session.timeLeft + refill);
      // Save endless high scores immediately so even a reload mid-run preserves milestones
      let updated = false;
      if (session.score > (saveData.endlessBestScore || 0)) {
        saveData.endlessBestScore = session.score;
        updated = true;
      }
      if (session.completedOrders > (saveData.endlessMaxStreak || 0)) {
        saveData.endlessMaxStreak = session.completedOrders;
        updated = true;
      }
      if (updated) HWStorage.save(saveData);

      HWSound.playDoorbell();
      loadNextEndlessOrder();
      syncPlayHUD();
      return;
    }

    // Campaign Mode progression
    if (session.orderIdx + 1 < session.ordersQueue.length) {
      session.orderIdx += 1;
      HWSound.playDoorbell();
      loadCurrentOrder();
      syncPlayHUD();
    } else {
      finishCampaign(true);
    }
  }

  function finishCampaign(cleared) {
    session.active = false;
    const spec = session.stageSpec;
    const timeBonus = cleared ? Math.round(session.timeLeft * 25) : 0;
    const finalScore = session.score + timeBonus;
    session.score = finalScore;

    let stars = 0;
    if (cleared) {
      stars = 1;
      if (finalScore >= spec.starScores[1]) stars = 2;
      if (finalScore >= spec.starScores[2]) stars = 3;

      const prevStars = saveData.stageStars[String(spec.id)] || 0;
      const prevBest = saveData.stageBestScores[String(spec.id)] || 0;
      saveData.stageStars[String(spec.id)] = Math.max(prevStars, stars);
      saveData.stageBestScores[String(spec.id)] = Math.max(prevBest, finalScore);
      if (spec.id >= saveData.unlockedStage && spec.id < HWData.STAGES.length) {
        saveData.unlockedStage = spec.id + 1;
      }
      HWStorage.save(saveData);
      HWSound.playStageClear();
    } else {
      HWSound.playFail();
    }

    els.resultBadge.textContent = cleared ? `STAGE ${spec.id} CLEAR` : `STAGE ${spec.id} TIME OVER`;
    els.resultTitle.textContent = cleared ? (stars === 3 ? '완벽한 장인의 솜씨!' : '수리 영업 마감 성공!') : '시간이 초과되었습니다';
    els.resultSubtitle.textContent = cleared
      ? `남은 시간 보너스 +${timeBonus.toLocaleString()}점 포함!`
      : '아쉽네요! 바로 재도전해서 손님 주문을 모두 처리해 보세요.';
    els.resultStars.innerHTML = makeStarHTML(stars, 3);
    els.resultStars.classList.remove('hidden');

    els.resScore.textContent = `${finalScore.toLocaleString()}점`;
    els.resOrders.textContent = `${session.completedOrders} / ${spec.orders.length}팀`;
    els.resStreak.textContent = `완벽 ${session.perfectTasks}건 · 최대 ${session.maxCombo}연속`;
    els.resBest.textContent = `${(saveData.stageBestScores[String(spec.id)] || finalScore).toLocaleString()}점`;

    const hasNext = cleared && spec.id < HWData.STAGES.length;
    els.btnResNext.classList.toggle('hidden', !hasNext);
    els.btnResMenu.textContent = '스테이지 목록';
    els.modalResult.classList.remove('hidden');
  }

  function finishEndless() {
    session.active = false;
    HWSound.playStageClear();

    if (session.score > (saveData.endlessBestScore || 0)) {
      saveData.endlessBestScore = session.score;
    }
    if (session.completedOrders > (saveData.endlessMaxStreak || 0)) {
      saveData.endlessMaxStreak = session.completedOrders;
    }
    HWStorage.save(saveData);

    els.resultBadge.textContent = 'ENDLESS FINISH';
    els.resultTitle.textContent = '오늘 영업 대성황 마감!';
    els.resultSubtitle.textContent = `총 ${session.completedOrders}팀의 단골 손님 주문을 해결했습니다.`;
    els.resultStars.classList.add('hidden');

    els.resScore.textContent = `${session.score.toLocaleString()}점`;
    els.resOrders.textContent = `${session.completedOrders}팀 연속 처리`;
    els.resStreak.textContent = `완벽 ${session.perfectTasks}건 · 최대 ${session.maxCombo}연속`;
    els.resBest.textContent = `${saveData.endlessBestScore.toLocaleString()}점 (최대 ${saveData.endlessMaxStreak}연속)`;

    els.btnResNext.classList.add('hidden');
    els.btnResMenu.textContent = '메인으로';
    els.modalResult.classList.remove('hidden');
  }

  function syncPlayHUD() {
    if (session.mode === 'campaign' && session.stageSpec) {
      els.hudOrders.textContent = `${Math.min(session.orderIdx + 1, session.ordersQueue.length)} / ${session.ordersQueue.length}팀`;
    } else {
      els.hudOrders.textContent = `${session.completedOrders}팀 처리`;
    }
    els.hudScore.textContent = `${session.score.toLocaleString()}점`;
    els.hudCombo.textContent = `${session.combo}연속`;

    const sec = Math.max(0, session.timeLeft);
    els.hudTime.textContent = `${sec.toFixed(1)}s`;
    const pct = Math.max(0, Math.min(100, (sec / session.maxTime) * 100));
    els.hudTimerFill.style.width = `${pct}%`;

    const urgent = sec <= 15;
    els.hudTime.classList.toggle('urgent', urgent);
    els.hudTimerFill.classList.toggle('urgent', urgent);
  }

  // =========================================================================
  // Canvas Pointer & Keyboard Routing
  // =========================================================================
  function getCanvasCoords(ev) {
    const rect = els.canvas.getBoundingClientRect();
    const scaleX = HWWorkbenches.LOGICAL_W / rect.width;
    const scaleY = HWWorkbenches.LOGICAL_H / rect.height;
    return {
      x: (ev.clientX - rect.left) * scaleX,
      y: (ev.clientY - rect.top) * scaleY
    };
  }

  els.canvas.addEventListener('pointerdown', (ev) => {
    if (!session.active || !session.bench) return;
    ev.preventDefault();
    try {
      els.canvas.setPointerCapture(ev.pointerId);
    } catch (_) {}
    const pt = getCanvasCoords(ev);
    session.bench.onPointerDown(pt.x, pt.y);
  });

  els.canvas.addEventListener('pointermove', (ev) => {
    if (!session.active || !session.bench) return;
    const pt = getCanvasCoords(ev);
    session.bench.onPointerMove(pt.x, pt.y);
  });

  els.canvas.addEventListener('pointerup', (ev) => {
    if (!session.active || !session.bench) return;
    const pt = getCanvasCoords(ev);
    session.bench.onPointerUp(pt.x, pt.y);
  });

  els.canvas.addEventListener('pointercancel', (ev) => {
    if (!session.active || !session.bench) return;
    const pt = getCanvasCoords(ev);
    session.bench.onPointerUp(pt.x, pt.y);
  });

  window.addEventListener('keydown', (ev) => {
    // Ignore shortcuts when typing shop name in certificate input
    if (document.activeElement === els.inputShopName) return;

    if (ev.key === 'Escape') {
      if (!els.modalCert.classList.contains('hidden')) {
        els.modalCert.classList.add('hidden');
        return;
      }
    }

    // Instant retry shortcut [R] on result modal or during play (except wire bench where R is right terminal!)
    if ((ev.key === 'r' || ev.key === 'R') && !els.modalResult.classList.contains('hidden')) {
      ev.preventDefault();
      retryCurrentSession();
      return;
    }

    if (!session.active || !session.bench) return;
    const handled = session.bench.onKeyDown(ev.key, ev.repeat);
    if (handled) {
      ev.preventDefault();
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (!session.active || !session.bench) return;
    if (session.bench.onKeyUp(ev.key)) {
      ev.preventDefault();
    }
  });

  function retryCurrentSession() {
    HWSound.playClick();
    if (session.mode === 'campaign') {
      startCampaignStage(session.stageId);
    } else {
      startEndlessMode();
    }
  }

  // =========================================================================
  // Certificate Modal (1080x1350 PNG)
  // =========================================================================
  function openCertificateModal() {
    HWSound.playClick();
    els.inputShopName.value = saveData.shopName || '우리동네 만능 철물점';
    els.certDownloadStatus.textContent = '';
    renderCertificatePreview();
    els.modalCert.classList.remove('hidden');
  }

  function renderCertificatePreview() {
    const name = els.inputShopName.value.trim() || '우리동네 만능 철물점';
    saveData.shopName = name;
    HWStorage.save(saveData);
    const rendered = HWCertificate.renderCertificateCanvas(saveData, name);
    const pCtx = els.certPreviewCanvas.getContext('2d');
    pCtx.clearRect(0, 0, HWCertificate.CERT_W, HWCertificate.CERT_H);
    pCtx.drawImage(rendered, 0, 0);
  }

  els.inputShopName.addEventListener('input', renderCertificatePreview);

  els.btnDownloadCert.addEventListener('click', () => {
    HWSound.playStamp();
    const name = els.inputShopName.value.trim() || '우리동네 만능 철물점';
    lastCertDownloadInfo = HWCertificate.downloadCertificatePNG(saveData, name);
    els.certDownloadStatus.textContent = `저장 완료! (${lastCertDownloadInfo.width}×${lastCertDownloadInfo.height} PNG)`;
  });

  // =========================================================================
  // Button Listeners
  // =========================================================================
  els.brandHome.addEventListener('click', () => {
    HWSound.playClick();
    els.modalResult.classList.add('hidden');
    showScreen('home');
  });

  els.btnMute.addEventListener('click', () => {
    saveData.muted = !saveData.muted;
    HWSound.setMuted(saveData.muted);
    HWStorage.save(saveData);
    syncMuteUI();
    if (!saveData.muted) HWSound.playClick();
  });

  els.btnOpenCertTop.addEventListener('click', openCertificateModal);
  els.btnHomeCert.addEventListener('click', openCertificateModal);
  els.btnResCert.addEventListener('click', () => {
    els.modalResult.classList.add('hidden');
    openCertificateModal();
  });
  els.btnCloseCert.addEventListener('click', () => {
    HWSound.playClick();
    els.modalCert.classList.add('hidden');
  });

  els.btnStartCampaign.addEventListener('click', () => {
    HWSound.playClick();
    showScreen('stages');
  });

  els.btnStartEndless.addEventListener('click', () => {
    HWSound.playClick();
    startEndlessMode();
  });

  els.btnStagesEndless.addEventListener('click', () => {
    HWSound.playClick();
    startEndlessMode();
  });

  els.btnStagesBack.addEventListener('click', () => {
    HWSound.playClick();
    showScreen('home');
  });

  els.btnRetryNow.addEventListener('click', retryCurrentSession);
  els.btnResRetry.addEventListener('click', retryCurrentSession);

  els.btnResNext.addEventListener('click', () => {
    if (els.modalResult.classList.contains('hidden')) return;
    HWSound.playClick();
    startCampaignStage(Math.min(HWData.STAGES.length, session.stageId + 1));
  });

  els.btnResMenu.addEventListener('click', () => {
    HWSound.playClick();
    els.modalResult.classList.add('hidden');
    showScreen(session.mode === 'campaign' ? 'stages' : 'home');
  });

  els.btnExitPlay.addEventListener('click', () => {
    HWSound.playClick();
    session.active = false;
    showScreen(session.mode === 'campaign' ? 'stages' : 'home');
  });

  // =========================================================================
  // Main 60fps Animation Loop
  // =========================================================================
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (session.active && !session.paused) {
      session.timeLeft -= dt;

      if (session.timeLeft <= 10 && session.timeLeft > 0) {
        const secInt = Math.ceil(session.timeLeft);
        if (secInt !== session.lastSecondBeep) {
          session.lastSecondBeep = secInt;
          HWSound.playTick(secInt <= 5);
        }
      }

      if (session.stampTimer > 0) {
        session.stampTimer -= dt;
        if (session.stampTimer <= 0) {
          els.stampOverlay.classList.add('hidden');
        }
      }

      if (session.timeLeft <= 0) {
        session.timeLeft = 0;
        syncPlayHUD();
        if (session.mode === 'campaign') {
          finishCampaign(false);
        } else {
          finishEndless();
        }
      } else {
        if (session.bench) {
          session.bench.update(dt);
          session.bench.draw(ctx);
        }
        syncPlayHUD();
      }
    }

    requestAnimationFrame(loop);
  }

  // Expose minimal read-only inspection hook for QA verification without altering gameplay
  window.__HW_DEBUG__ = {
    getSaveData: () => HWStorage.load(),
    getSession: () => session,
    getLastCertInfo: () => lastCertDownloadInfo
  };

  // Init
  syncMuteUI();
  renderHomeLedger();
  requestAnimationFrame(loop);
})();
