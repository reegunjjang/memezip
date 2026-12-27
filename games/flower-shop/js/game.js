/* ==========================================================================
   동네 꽃집: 기념일 꽃다발 고속 포장 타이쿤 — Main Game Engine
   Stage 1~10 Campaign + Endless Mode · Touch + Mouse + Keyboard · localStorage
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'flower_shop_tycoon_save_v1';
  const MAX_STEMS = 10;

  const { FLOWERS, PAPERS, RIBBONS, STAGES, CUSTOMERS, OCCASIONS, getFlower, getPaper, getRibbon, getStage, getRankInfo } = global.FlowerData;
  const AudioFX = global.FlowerAudio;
  const Renderer = global.BouquetRenderer;
  const Cert = global.FloristCertificate;

  // ---------- Persistent Save State ----------
  function defaultSave() {
    return {
      unlockedStage: 1,
      stageStars: {},      // { "1": 3, ... }
      stageBestMoney: {},  // { "1": 45000, ... }
      bestEndlessMoney: 0,
      bestEndlessBouquets: 0,
      totalBouquets: 0,
      totalPerfects: 0,
      bestCombo: 0,
      playerName: '햇살 플로리스트'
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultSave(), parsed);
    } catch (_) {
      return defaultSave();
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // ---------- App Runtime State ----------
  const app = {
    save: loadSave(),
    screen: 'title', // 'title' | 'play'
    mode: 'campaign', // 'campaign' | 'endless'
    stageId: 1,
    running: false,
    paused: false,
    rafId: null,
    lastTs: 0,
    lastTickSecond: -1,

    // Shift metrics
    timeLeft: 80,
    elapsed: 0,
    money: 0,
    completedBouquets: 0,
    attemptedOrders: 0,
    perfectCount: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3, // Endless mode hearts
    feverLeft: 0,
    wave: 1,

    // Orders
    currentOrder: null,
    nextOrder: null,
    patienceLeft: 25,
    patienceMax: 25,

    // Current Workbench Bouquet
    bouquet: {
      stems: [], // [{ id, flowerId, thorns: [{ id, side, t, trimmed }] }]
      paperId: null,
      ribbonId: null
    },
    stemSeq: 1,

    // Certificate context
    lastCertPayload: null
  };

  // ---------- DOM Cache ----------
  const dom = {
    screenTitle: document.getElementById('screen-title'),
    screenPlay: document.getElementById('screen-play'),
    heroBouquet: document.getElementById('hero-bouquet-preview'),
    btnStartCampaign: document.getElementById('btn-start-campaign'),
    btnStartCampaignText: document.getElementById('btn-start-campaign-text'),
    btnStartEndless: document.getElementById('btn-start-endless'),
    btnOpenCertLobby: document.getElementById('btn-open-cert-lobby'),
    stageGrid: document.getElementById('stage-grid'),
    statMaxStage: document.getElementById('stat-max-stage'),
    statTotalBouquets: document.getElementById('stat-total-bouquets'),
    statBestEndless: document.getElementById('stat-best-endless'),
    statBestCombo: document.getElementById('stat-best-combo'),

    // Sound & Help buttons
    btnSoundLobby: document.getElementById('btn-sound-lobby'),
    btnSoundPlay: document.getElementById('btn-sound-play'),
    btnHelpLobby: document.getElementById('btn-help-lobby'),
    btnHelpPlay: document.getElementById('btn-help-play'),

    // HUD
    btnBackLobby: document.getElementById('btn-back-lobby'),
    btnPause: document.getElementById('btn-pause'),
    hudModeLabel: document.getElementById('hud-mode-label'),
    hudStageName: document.getElementById('hud-stage-name'),
    hudGoalLabel: document.getElementById('hud-goal-label'),
    hudGoalVal: document.getElementById('hud-goal-val'),
    hudTimerBox: document.getElementById('hud-timer-box'),
    hudTimerLabel: document.getElementById('hud-timer-label'),
    hudTimerVal: document.getElementById('hud-timer-val'),
    hudMoneyVal: document.getElementById('hud-money-val'),
    hudComboBox: document.getElementById('hud-combo-box'),
    hudComboVal: document.getElementById('hud-combo-val'),
    feverBanner: document.getElementById('fever-banner'),

    // Order Card
    orderCard: document.getElementById('order-card'),
    customerAvatar: document.getElementById('customer-avatar'),
    orderOccasionTag: document.getElementById('order-occasion-tag'),
    orderVipTag: document.getElementById('order-vip-tag'),
    customerName: document.getElementById('customer-name'),
    orderPriceTag: document.getElementById('order-price-tag'),
    nextQueuePill: document.getElementById('next-queue-pill'),
    nextQueueText: document.getElementById('next-queue-text'),
    customerQuote: document.getElementById('customer-quote'),
    patienceFill: document.getElementById('patience-fill'),
    patienceSec: document.getElementById('patience-sec'),
    recipeFlowers: document.getElementById('recipe-flowers'),
    recipeThorn: document.getElementById('recipe-thorn'),
    recipePaper: document.getElementById('recipe-paper'),
    recipeRibbon: document.getElementById('recipe-ribbon'),

    // Workbench
    stepTracker: document.getElementById('step-tracker'),
    bouquetSvg: document.getElementById('bouquet-svg'),
    bouquetEmptyHint: document.getElementById('bouquet-empty-hint'),
    thornDirectHint: document.getElementById('thorn-direct-hint'),
    fxLayer: document.getElementById('fx-layer'),
    bouquetSummary: document.getElementById('bouquet-summary'),
    btnUndo: document.getElementById('btn-undo'),
    btnClear: document.getElementById('btn-clear'),

    // Control Deck
    flowerButtons: document.getElementById('flower-buttons'),
    trimStatusText: document.getElementById('trim-status-text'),
    btnTrim: document.getElementById('btn-trim'),
    btnTrimLabel: document.getElementById('btn-trim-label'),
    btnTrimSub: document.getElementById('btn-trim-sub'),
    paperButtons: document.getElementById('paper-buttons'),
    ribbonButtons: document.getElementById('ribbon-buttons'),
    btnDeliver: document.getElementById('btn-deliver'),
    btnDeliverLabel: document.getElementById('btn-deliver-label'),
    btnDeliverSub: document.getElementById('btn-deliver-sub'),

    // Result Modal
    modalResult: document.getElementById('modal-result'),
    resultStars: document.getElementById('result-stars'),
    resultBadge: document.getElementById('result-badge'),
    resultTitle: document.getElementById('result-title'),
    resultSubtitle: document.getElementById('result-subtitle'),
    resMoney: document.getElementById('res-money'),
    resBouquets: document.getElementById('res-bouquets'),
    resAccuracy: document.getElementById('res-accuracy'),
    resCombo: document.getElementById('res-combo'),
    resRankGrade: document.getElementById('res-rank-grade'),
    resRankComment: document.getElementById('res-rank-comment'),
    btnResultNext: document.getElementById('btn-result-next'),
    btnResultRetry: document.getElementById('btn-result-retry'),
    btnResultCert: document.getElementById('btn-result-cert'),
    btnResultLobby: document.getElementById('btn-result-lobby'),

    // Certificate Modal
    modalCert: document.getElementById('modal-certificate'),
    certCanvas: document.getElementById('cert-canvas'),
    certPlayerName: document.getElementById('cert-player-name'),
    btnDownloadCert: document.getElementById('btn-download-cert'),
    btnCloseCert: document.getElementById('btn-close-cert'),
    btnCloseCertBottom: document.getElementById('btn-close-cert-bottom'),
    certDownloadStatus: document.getElementById('cert-download-status'),

    // Pause & Help Modals
    modalPause: document.getElementById('modal-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartStage: document.getElementById('btn-restart-stage'),
    btnQuitLobby: document.getElementById('btn-quit-lobby'),

    modalHelp: document.getElementById('modal-help'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    btnCloseHelpBottom: document.getElementById('btn-close-help-bottom')
  };

  // ---------- Utility Helpers ----------
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const formatWon = (n) => `₩ ${Math.round(n).toLocaleString('ko-KR')}`;
  const formatClock = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  function getMaxClearedStage() {
    const cleared = Object.keys(app.save.stageStars || {})
      .map((k) => Number(k))
      .filter((k) => (app.save.stageStars[k] || 0) > 0);
    return cleared.length ? Math.max(...cleared) : 0;
  }

  function updateSoundUI() {
    const muted = AudioFX.muted;
    document.querySelectorAll('.sound-icon').forEach((el) => {
      el.textContent = muted ? '🔇' : '🔊';
    });
    document.querySelectorAll('.sound-label').forEach((el) => {
      el.textContent = muted ? '소리 OFF' : '소리 ON';
    });
  }

  // ---------- Build Static Control Deck ----------
  function buildControlDeck() {
    dom.flowerButtons.innerHTML = FLOWERS.map(
      (f) => `
      <button type="button" class="flower-btn" data-flower-id="${f.id}">
        <kbd class="flower-btn-kbd">${f.key}</kbd>
        <span class="flower-count-badge" data-count-for="${f.id}" hidden>0</span>
        <span class="flower-btn-icon">${Renderer.flowerIconMarkup(f.id, 38)}</span>
        <span class="flower-btn-name">${f.name}</span>
        <span class="flower-btn-sub">${f.badge}</span>
      </button>
    `
    ).join('');

    dom.paperButtons.innerHTML = PAPERS.map(
      (p) => `
      <button type="button" class="swatch-btn" data-paper-id="${p.id}">
        <kbd class="swatch-kbd">${p.key}</kbd>
        <span class="swatch-chip" style="background: linear-gradient(135deg, ${p.inner} 0%, ${p.fill} 55%, ${p.shade} 100%); border-color: ${p.stroke};"></span>
        <span class="swatch-name">${p.name}</span>
      </button>
    `
    ).join('');

    dom.ribbonButtons.innerHTML = RIBBONS.map(
      (r) => `
      <button type="button" class="swatch-btn" data-ribbon-id="${r.id}">
        <kbd class="swatch-kbd">${r.key}</kbd>
        <span class="swatch-ribbon-chip">${Renderer.ribbonIconMarkup(r)}</span>
        <span class="swatch-name">${r.name}</span>
      </button>
    `
    ).join('');

    dom.flowerButtons.querySelectorAll('.flower-btn').forEach((btn) => {
      btn.addEventListener('click', () => addFlower(btn.dataset.flowerId));
    });
    dom.paperButtons.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectPaper(btn.dataset.paperId));
    });
    dom.ribbonButtons.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectRibbon(btn.dataset.ribbonId));
    });
  }

  // ---------- Lobby Rendering ----------
  function renderLobby() {
    const maxCleared = getMaxClearedStage();
    const nextStage = Math.min(10, Math.max(1, app.save.unlockedStage || 1));

    dom.btnStartCampaignText.textContent =
      maxCleared >= 10 ? 'Stage 10 마스터 재도전' : `Stage ${nextStage} 영업 시작`;
    dom.statMaxStage.textContent = `Stage ${maxCleared} / 10`;
    dom.statTotalBouquets.textContent = `${app.save.totalBouquets} 다발`;
    dom.statBestEndless.textContent = formatWon(app.save.bestEndlessMoney);
    dom.statBestCombo.textContent = `${app.save.bestCombo} COMBO`;

    dom.stageGrid.innerHTML = STAGES.map((st) => {
      const unlocked = st.id <= (app.save.unlockedStage || 1);
      const stars = app.save.stageStars[st.id] || 0;
      const starText = unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒';
      const cls = !unlocked
        ? 'stage-tile stage-locked'
        : stars > 0
        ? 'stage-tile stage-cleared'
        : st.id === nextStage
        ? 'stage-tile stage-current'
        : 'stage-tile';
      return `
        <button type="button" class="${cls}" data-stage-id="${st.id}" ${unlocked ? '' : 'disabled'} role="listitem">
          <div class="stage-tile-top">
            <span class="stage-num">STAGE ${st.id}</span>
            <span class="stage-stars" aria-label="별점 ${stars}점">${starText}</span>
          </div>
          <div class="stage-title">${st.name}</div>
          <div class="stage-meta">목표 ${st.goalBouquets}다발 · ${st.timeLimit}초</div>
        </button>
      `;
    }).join('');

    dom.stageGrid.querySelectorAll('.stage-tile:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        startGame('campaign', Number(btn.dataset.stageId));
      });
    });
  }

  function showScreen(name) {
    app.screen = name;
    dom.screenTitle.classList.toggle('screen-active', name === 'title');
    dom.screenPlay.classList.toggle('screen-active', name === 'play');
    if (name === 'title') {
      stopLoop();
      renderLobby();
    }
  }

  // ---------- Order Generation ----------
  function getActiveRules() {
    if (app.mode === 'campaign') {
      return getStage(app.stageId) || STAGES[0];
    }
    // Endless dynamic scaling based on wave
    const w = app.wave;
    return {
      id: 99,
      name: `무한 대목 · Wave ${w}`,
      goalBouquets: 999,
      timeLimit: 0,
      patienceBase: Math.max(15, 29 - w * 1.4),
      minStems: Math.min(6, 2 + Math.floor(w / 2)),
      maxStems: Math.min(9, 4 + Math.floor((w + 1) / 2)),
      flowerPool: w === 1 ? ['rose', 'tulip', 'babysbreath'] : ['rose', 'tulip', 'babysbreath', 'sunflower'],
      paperPool: w === 1 ? ['kraft', 'pink', 'mint'] : ['kraft', 'pink', 'mint', 'black'],
      ribbonPool: w === 1 ? ['red', 'gold', 'ivory'] : ['red', 'gold', 'ivory', 'lavender'],
      vipChance: Math.min(0.55, 0.12 + w * 0.06),
      showQueue: true,
      wildSunflower: w >= 2,
      perfectTimeBonus: 0
    };
  }

  function generateOrder() {
    const rules = getActiveRules();
    const customer = pickRandom(CUSTOMERS);
    const occasion = pickRandom(OCCASIONS);
    const isVip = Math.random() < rules.vipChance;

    const totalStems =
      rules.minStems + Math.floor(Math.random() * (rules.maxStems - rules.minStems + 1));

    // Pick 1~3 distinct flower types from pool
    const pool = [...rules.flowerPool];
    const maxTypes = Math.min(pool.length, totalStems >= 5 ? 3 : 2);
    const numTypes = Math.max(1, Math.min(maxTypes, totalStems <= 2 ? 2 : maxTypes));
    const chosenTypes = [];

    // Ensure rose appears often from Stage 2+ so thorn trimming stays central
    if (pool.includes('rose') && (app.stageId >= 2 || app.mode === 'endless') && Math.random() < 0.72) {
      chosenTypes.push('rose');
      pool.splice(pool.indexOf('rose'), 1);
    }
    while (chosenTypes.length < numTypes && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      chosenTypes.push(pool.splice(idx, 1)[0]);
    }

    const counts = {};
    chosenTypes.forEach((fid) => {
      counts[fid] = 1;
    });
    let remaining = totalStems - chosenTypes.length;
    while (remaining > 0) {
      const fid = pickRandom(chosenTypes);
      counts[fid] = (counts[fid] || 0) + 1;
      remaining--;
    }

    const paperId = pickRandom(rules.paperPool);
    const ribbonId = pickRandom(rules.ribbonPool);

    let basePrice = 3000; // wrap + ribbon craft fee
    Object.entries(counts).forEach(([fid, qty]) => {
      basePrice += (getFlower(fid)?.price || 3500) * qty;
    });
    if (isVip) basePrice = Math.round(basePrice * 1.45);

    const patience = Math.max(13, Math.round(rules.patienceBase * (isVip ? 0.85 : 1) + totalStems * 0.8));

    const needsThornTrim =
      (counts.rose || 0) > 0 || (rules.wildSunflower && (counts.sunflower || 0) > 0);

    return {
      customer,
      occasionTag: occasion.tag,
      quote: pickRandom(occasion.quotes),
      isVip,
      counts,
      totalStems,
      paperId,
      ribbonId,
      basePrice,
      patience,
      needsThornTrim
    };
  }

  function advanceOrder() {
    if (!app.nextOrder) {
      app.nextOrder = generateOrder();
    }
    app.currentOrder = app.nextOrder;
    app.nextOrder = generateOrder();
    app.patienceMax = app.currentOrder.patience;
    app.patienceLeft = app.currentOrder.patience;
    app.lastTickSecond = -1;
    resetBouquet(false);
    renderOrderUI();
    renderWorkbenchUI();
  }

  // ---------- Bouquet Manipulation ----------
  function getBouquetCounts() {
    const map = {};
    app.bouquet.stems.forEach((s) => {
      map[s.flowerId] = (map[s.flowerId] || 0) + 1;
    });
    return map;
  }

  function getRemainingThorns() {
    const list = [];
    app.bouquet.stems.forEach((stem) => {
      stem.thorns.forEach((t) => {
        if (!t.trimmed) list.push({ stem, thorn: t });
      });
    });
    return list;
  }

  function addFlower(flowerId) {
    if (!app.running || app.paused) return;
    if (app.bouquet.stems.length >= MAX_STEMS) {
      AudioFX.playError();
      spawnFloatPop('최대 10송이까지 담을 수 있어요!', 'warn');
      return;
    }
    const f = getFlower(flowerId);
    if (!f) return;

    const rules = getActiveRules();
    let thornCount = f.thornsPerStem || 0;
    if (flowerId === 'sunflower' && rules.wildSunflower) {
      thornCount = 1;
    }

    const thorns = [];
    for (let i = 0; i < thornCount; i++) {
      thorns.push({
        id: `t_${app.stemSeq}_${i}`,
        side: i % 2 === 0 ? 'left' : 'right',
        t: 0.36 + i * 0.22 + (app.stemSeq % 3) * 0.03,
        trimmed: false
      });
    }

    app.bouquet.stems.push({
      id: `s_${app.stemSeq++}`,
      flowerId,
      thorns
    });

    AudioFX.playPickFlower(flowerId);
    renderOrderUI();
    renderWorkbenchUI();
  }

  function undoFlower() {
    if (!app.running || app.paused) return;
    if (app.bouquet.ribbonId) {
      app.bouquet.ribbonId = null;
    } else if (app.bouquet.paperId) {
      app.bouquet.paperId = null;
    } else if (app.bouquet.stems.length > 0) {
      app.bouquet.stems.pop();
    } else {
      return;
    }
    AudioFX.playClick();
    renderOrderUI();
    renderWorkbenchUI();
  }

  function resetBouquet(playSound = true) {
    app.bouquet.stems = [];
    app.bouquet.paperId = null;
    app.bouquet.ribbonId = null;
    if (playSound) AudioFX.playClick();
    renderOrderUI();
    renderWorkbenchUI();
  }

  function trimThorn(stemId = null, thornId = null) {
    if (!app.running || app.paused) return;
    const remaining = getRemainingThorns();
    if (remaining.length === 0) return;

    // Fever mode snips ALL remaining thorns in one glorious sweep!
    if (app.feverLeft > 0) {
      remaining.forEach(({ thorn }) => {
        thorn.trimmed = true;
      });
      AudioFX.playSnip();
      spawnSnipSparks(4);
      spawnFloatPop('✨ 피버 원터치 가시 정리!', 'gold');
    } else if (stemId && thornId) {
      const hit = remaining.find((r) => r.stem.id === stemId && r.thorn.id === thornId);
      if (hit) hit.thorn.trimmed = true;
      else remaining[0].thorn.trimmed = true;
      AudioFX.playSnip();
      spawnSnipSparks(2);
    } else {
      remaining[0].thorn.trimmed = true;
      AudioFX.playSnip();
      spawnSnipSparks(2);
    }

    renderOrderUI();
    renderWorkbenchUI();
  }

  function selectPaper(paperId) {
    if (!app.running || app.paused) return;
    if (app.bouquet.stems.length === 0) {
      AudioFX.playError();
      spawnFloatPop('먼저 꽃을 담아주세요!', 'warn');
      return;
    }
    app.bouquet.paperId = paperId;
    AudioFX.playWrap();
    renderOrderUI();
    renderWorkbenchUI();
  }

  function selectRibbon(ribbonId) {
    if (!app.running || app.paused) return;
    if (app.bouquet.stems.length === 0) {
      AudioFX.playError();
      spawnFloatPop('먼저 꽃을 담아주세요!', 'warn');
      return;
    }
    if (!app.bouquet.paperId) {
      AudioFX.playError();
      spawnFloatPop('포장지를 먼저 골라주세요!', 'warn');
      return;
    }
    app.bouquet.ribbonId = ribbonId;
    AudioFX.playRibbon();
    renderOrderUI();
    renderWorkbenchUI();
  }

  // ---------- Delivery & Evaluation ----------
  function deliverBouquet() {
    if (!app.running || app.paused || !app.currentOrder) return;
    if (app.bouquet.stems.length === 0 || !app.bouquet.paperId || !app.bouquet.ribbonId) {
      AudioFX.playError();
      spawnFloatPop('꽃·포장지·리본을 모두 완성하세요!', 'warn');
      return;
    }

    const order = app.currentOrder;
    const actualCounts = getBouquetCounts();
    const remainingThorns = getRemainingThorns().length;

    let flowersExact = true;
    const allIds = new Set([...Object.keys(order.counts), ...Object.keys(actualCounts)]);
    const missingHints = [];
    for (const fid of allIds) {
      const req = order.counts[fid] || 0;
      const got = actualCounts[fid] || 0;
      if (req !== got) {
        flowersExact = false;
        missingHints.push(`${getFlower(fid).name} 수량 불일치`);
      }
    }

    const thornsClean = remainingThorns === 0;
    const paperMatch = app.bouquet.paperId === order.paperId;
    const ribbonMatch = app.bouquet.ribbonId === order.ribbonId;

    let scorePct = 0;
    if (flowersExact) scorePct += 45;
    if (thornsClean) scorePct += 25;
    if (paperMatch) scorePct += 15;
    if (ribbonMatch) scorePct += 15;

    app.attemptedOrders++;

    if (scorePct === 100) {
      // PERFECT!
      app.combo++;
      app.maxCombo = Math.max(app.maxCombo, app.combo);
      app.perfectCount++;
      app.completedBouquets++;

      const patienceRatio = app.patienceLeft / app.patienceMax;
      const speedTip = Math.round(order.basePrice * 0.35 * patienceRatio);
      const comboMult = Math.min(2.4, 1 + (app.combo - 1) * 0.15);
      const feverMult = app.feverLeft > 0 ? 2 : 1;
      const vipTip = order.isVip ? 5000 : 0;
      const earned = Math.round((order.basePrice + speedTip + vipTip) * comboMult * (feverMult === 2 ? 1.5 : 1));
      app.money += earned;

      // Save lifetime counters
      app.save.totalBouquets++;
      app.save.totalPerfects++;
      app.save.bestCombo = Math.max(app.save.bestCombo, app.maxCombo);

      // Perfect time bonus on later stages
      const rules = getActiveRules();
      if (app.mode === 'campaign' && rules.perfectTimeBonus > 0) {
        app.timeLeft = Math.min(120, app.timeLeft + rules.perfectTimeBonus);
      }

      // Trigger Fever every 4 consecutive perfects!
      if (app.combo > 0 && app.combo % 4 === 0 && app.feverLeft <= 0) {
        app.feverLeft = 10;
        AudioFX.playFever();
        spawnFloatPop(`🔥 FEVER! +${formatWon(earned)}`, 'gold');
      } else {
        AudioFX.playDeliverPerfect(app.combo);
        const bonusTag = rules.perfectTimeBonus > 0 && app.mode === 'campaign' ? ` (+${rules.perfectTimeBonus}초)` : '';
        spawnFloatPop(`PERFECT! +${formatWon(earned)}${bonusTag}`, 'gold');
      }

      if (app.mode === 'endless') {
        app.wave = 1 + Math.floor(app.completedBouquets / 4);
      }
    } else if (scorePct >= 70) {
      // GOOD (partial)
      app.combo = 0;
      app.completedBouquets++;
      const earned = Math.round(order.basePrice * 0.55);
      app.money += earned;
      app.save.totalBouquets++;

      AudioFX.playDeliverGood();
      let reason = '포장이 조금 달랐어요';
      if (!thornsClean) reason = `아야! 가시 ${remainingThorns}개 미정리!`;
      else if (!paperMatch) reason = '포장지 색이 달랐어요!';
      else if (!ribbonMatch) reason = '리본 색이 달랐어요!';
      spawnFloatPop(`아쉬워요! ${reason} +${formatWon(earned)}`, 'warn');
      shakeOrderCard();
    } else {
      // MISS
      app.combo = 0;
      AudioFX.playError();
      let reason = !thornsClean ? '가시 미정리 + 주문 불일치!' : missingHints[0] || '주문서와 달라요!';
      spawnFloatPop(`주문 실패! ${reason}`, 'warn');
      shakeOrderCard();

      if (app.mode === 'endless') {
        app.lives--;
        if (app.lives <= 0) {
          persistSave(app.save);
          endShift(false);
          return;
        }
      }
    }

    persistSave(app.save);
    updateHudUI();

    // Check campaign victory immediately when goal met
    if (app.mode === 'campaign') {
      const stage = getStage(app.stageId);
      if (app.completedBouquets >= stage.goalBouquets) {
        endShift(true);
        return;
      }
    }

    advanceOrder();
  }

  function handleCustomerTimeout() {
    app.attemptedOrders++;
    app.combo = 0;
    AudioFX.playError();
    spawnFloatPop('손님이 기다리다 떠났어요!', 'warn');
    shakeOrderCard();

    if (app.mode === 'endless') {
      app.lives--;
      updateHudUI();
      if (app.lives <= 0) {
        endShift(false);
        return;
      }
    }
    advanceOrder();
  }

  // ---------- Visual FX ----------
  function spawnFloatPop(text, variant = 'normal') {
    const el = document.createElement('div');
    el.className = `float-pop ${variant === 'warn' ? 'pop-warn' : variant === 'gold' ? 'pop-gold' : ''}`;
    el.textContent = text;
    dom.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function spawnSnipSparks(count = 2) {
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'snip-spark';
      sp.textContent = '✂️';
      const dx = (Math.random() - 0.5) * 90;
      const dy = -20 - Math.random() * 45;
      sp.style.left = `${44 + Math.random() * 14}%`;
      sp.style.top = `${52 + Math.random() * 14}%`;
      sp.style.setProperty('--dx', `${dx.toFixed(0)}px`);
      sp.style.setProperty('--dy', `${dy.toFixed(0)}px`);
      dom.fxLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 580);
    }
  }

  function shakeOrderCard() {
    dom.orderCard.classList.remove('shake');
    void dom.orderCard.offsetWidth;
    dom.orderCard.classList.add('shake');
  }

  // ---------- Rendering Gameplay UI ----------
  function updateHudUI() {
    if (app.mode === 'campaign') {
      const st = getStage(app.stageId);
      dom.hudModeLabel.textContent = `STAGE ${st.id}`;
      dom.hudModeLabel.classList.remove('endless');
      dom.hudStageName.textContent = st.name;
      dom.hudGoalLabel.textContent = '목표 다발';
      dom.hudGoalVal.textContent = `${app.completedBouquets} / ${st.goalBouquets}`;
      dom.hudTimerLabel.textContent = '남은 시간';
      dom.hudTimerVal.textContent = formatClock(app.timeLeft);
      dom.hudTimerBox.classList.toggle('urgent', app.timeLeft <= 12);
    } else {
      dom.hudModeLabel.textContent = `무한 W${app.wave}`;
      dom.hudModeLabel.classList.add('endless');
      dom.hudStageName.textContent = '마감 없는 대목 영업';
      dom.hudGoalLabel.textContent = '완성 · 하트';
      dom.hudGoalVal.textContent = `${app.completedBouquets} · ${'❤️'.repeat(Math.max(0, app.lives))}${'🤍'.repeat(Math.max(0, 3 - app.lives))}`;
      dom.hudTimerLabel.textContent = '영업 시간';
      dom.hudTimerVal.textContent = formatClock(app.elapsed);
      dom.hudTimerBox.classList.remove('urgent');
    }

    dom.hudMoneyVal.textContent = formatWon(app.money);
    dom.hudComboVal.textContent = app.combo > 1 ? `🔥 ${app.combo}` : String(app.combo);
    dom.hudComboBox.classList.toggle('hot', app.combo >= 3);
    dom.feverBanner.hidden = app.feverLeft <= 0;
  }

  function renderOrderUI() {
    const order = app.currentOrder;
    if (!order) return;

    dom.orderCard.classList.toggle('vip-order', order.isVip);
    dom.orderOccasionTag.textContent = order.occasionTag;
    dom.orderVipTag.hidden = !order.isVip;
    dom.customerName.textContent = `${order.customer.name} (${order.customer.role})`;
    dom.orderPriceTag.textContent = `기본 ${formatWon(order.basePrice)}`;
    dom.customerQuote.textContent = `"${order.quote}"`;

    // Mood avatar
    const ratio = app.patienceLeft / app.patienceMax;
    const mood = ratio < 0.28 ? 'urgent' : ratio < 0.55 ? 'warn' : 'happy';
    dom.customerAvatar.innerHTML = Renderer.customerAvatarMarkup(order.customer, mood);

    // Queue preview on Stage 5+ / Endless
    const rules = getActiveRules();
    if (rules.showQueue && app.nextOrder) {
      dom.nextQueuePill.hidden = false;
      const nFlowers = Object.entries(app.nextOrder.counts)
        .map(([fid, q]) => `${getFlower(fid).shortName}${q}`)
        .join('·');
      dom.nextQueueText.textContent = `${app.nextOrder.isVip ? '★VIP ' : ''}${nFlowers}`;
    } else {
      dom.nextQueuePill.hidden = true;
    }

    // Recipe Flowers checklist
    const currentCounts = getBouquetCounts();
    dom.recipeFlowers.innerHTML = Object.entries(order.counts)
      .map(([fid, req]) => {
        const f = getFlower(fid);
        const cur = currentCounts[fid] || 0;
        const cls = cur === req ? 'recipe-pill matched' : cur > req ? 'recipe-pill over' : 'recipe-pill';
        const mark = cur === req ? '✓' : `${cur}/${req}`;
        return `<span class="${cls}">
          <span class="recipe-dot" style="background:${f.color}"></span>
          ${f.name} ×${req} <strong>(${mark})</strong>
        </span>`;
      })
      .join('');

    // Recipe Thorn check
    const remThorns = getRemainingThorns().length;
    if (!order.needsThornTrim && remThorns === 0) {
      dom.recipeThorn.innerHTML = `<span class="recipe-pill matched">가시 없음 ✓</span>`;
    } else if (remThorns > 0) {
      dom.recipeThorn.innerHTML = `<span class="recipe-pill over">✂️ ${remThorns}개 남음</span>`;
    } else if (app.bouquet.stems.length > 0) {
      dom.recipeThorn.innerHTML = `<span class="recipe-pill matched">정리 완료 ✓</span>`;
    } else {
      dom.recipeThorn.innerHTML = `<span class="recipe-pill">가시 정리 필수</span>`;
    }

    // Recipe Paper
    const p = getPaper(order.paperId);
    const pMatched = app.bouquet.paperId === order.paperId;
    const pWrong = app.bouquet.paperId && !pMatched;
    dom.recipePaper.innerHTML = `<span class="recipe-pill ${pMatched ? 'matched' : pWrong ? 'over' : ''}">
      <span class="recipe-dot" style="background:${p.fill}; border-color:${p.stroke}"></span>
      ${p.name} ${pMatched ? '✓' : ''}
    </span>`;

    // Recipe Ribbon
    const r = getRibbon(order.ribbonId);
    const rMatched = app.bouquet.ribbonId === order.ribbonId;
    const rWrong = app.bouquet.ribbonId && !rMatched;
    dom.recipeRibbon.innerHTML = `<span class="recipe-pill ${rMatched ? 'matched' : rWrong ? 'over' : ''}">
      <span class="recipe-dot" style="background:${r.color}; border-color:${r.dark}"></span>
      ${r.name} ${rMatched ? '✓' : ''}
    </span>`;
  }

  function renderWorkbenchUI() {
    const order = app.currentOrder;
    const counts = getBouquetCounts();
    const remThorns = getRemainingThorns().length;
    const totalStems = app.bouquet.stems.length;

    // Live SVG Bouquet
    Renderer.renderBouquetSVG(dom.bouquetSvg, app.bouquet, (stemId, thornId) => {
      trimThorn(stemId, thornId);
    });

    dom.bouquetEmptyHint.hidden = totalStems > 0;
    dom.thornDirectHint.hidden = remThorns === 0;
    dom.bouquetSummary.textContent =
      totalStems === 0
        ? '현재 0송이'
        : `현재 ${totalStems}송이 · ${app.bouquet.paperId ? getPaper(app.bouquet.paperId).name : '미포장'} · ${
            app.bouquet.ribbonId ? getRibbon(app.bouquet.ribbonId).name : '리본 없음'
          }`;

    // Flower buttons state
    dom.flowerButtons.querySelectorAll('.flower-btn').forEach((btn) => {
      const fid = btn.dataset.flowerId;
      const cur = counts[fid] || 0;
      const req = order ? order.counts[fid] || 0 : 0;
      const badge = btn.querySelector('.flower-count-badge');
      btn.classList.toggle('needed', req > 0 && cur < req);
      btn.classList.toggle('done', req > 0 && cur === req);
      if (cur > 0) {
        badge.hidden = false;
        badge.textContent = req > 0 ? `${cur}/${req}` : `${cur}`;
        badge.classList.toggle('over', cur > req);
      } else {
        badge.hidden = true;
      }
    });

    // Trim button state
    dom.btnTrim.disabled = remThorns === 0;
    dom.btnTrim.classList.toggle('needs-trim', remThorns > 0);
    dom.btnTrim.classList.toggle('trimmed-ok', remThorns === 0 && totalStems > 0);
    if (remThorns > 0) {
      dom.btnTrimLabel.textContent = app.feverLeft > 0 ? `원터치 정리 (${remThorns})` : `가시 정리 (${remThorns})`;
      dom.btnTrimSub.textContent = 'Space 또는 가시 탭';
      dom.trimStatusText.textContent = `남은 가시·거친 줄기 ${remThorns}개! 포장 전 깔끔히 정리하세요.`;
    } else if (totalStems > 0) {
      dom.btnTrimLabel.textContent = '정리 완료 ✓';
      dom.btnTrimSub.textContent = '깔끔해요';
      dom.trimStatusText.textContent = '줄기가 매끈하게 손질되었습니다!';
    } else {
      dom.btnTrimLabel.textContent = '가시 정리';
      dom.btnTrimSub.textContent = 'Space';
      dom.trimStatusText.textContent = '장미 가시나 굵은 줄기를 깔끔하게 정리하세요.';
    }

    // Paper & Ribbon buttons state
    dom.paperButtons.querySelectorAll('.swatch-btn').forEach((btn) => {
      const pid = btn.dataset.paperId;
      btn.classList.toggle('selected', app.bouquet.paperId === pid);
      btn.classList.toggle('target-hint', Boolean(order && order.paperId === pid && totalStems > 0));
    });
    dom.ribbonButtons.querySelectorAll('.swatch-btn').forEach((btn) => {
      const rid = btn.dataset.ribbonId;
      btn.classList.toggle('selected', app.bouquet.ribbonId === rid);
      btn.classList.toggle('target-hint', Boolean(order && order.ribbonId === rid && app.bouquet.paperId));
    });

    // Step Tracker pills
    let flowersDone = false;
    if (order) {
      flowersDone = Object.entries(order.counts).every(([fid, req]) => (counts[fid] || 0) === req) &&
        totalStems === order.totalStems;
    }
    const thornsDone = totalStems > 0 && remThorns === 0;
    const paperDone = Boolean(app.bouquet.paperId);
    const ribbonDone = Boolean(app.bouquet.ribbonId);

    const setStepClass = (key, done, active, warn = false) => {
      const el = dom.stepTracker.querySelector(`[data-step="${key}"]`);
      if (!el) return;
      el.classList.remove('done', 'active', 'warn');
      if (warn) el.classList.add('warn');
      else if (done) el.classList.add('done');
      else if (active) el.classList.add('active');
    };

    setStepClass('flowers', flowersDone, !flowersDone);
    setStepClass('thorns', thornsDone, flowersDone && !thornsDone, remThorns > 0 && paperDone);
    setStepClass('paper', paperDone, flowersDone && thornsDone && !paperDone);
    setStepClass('ribbon', ribbonDone, paperDone && !ribbonDone);

    // Deliver button state
    const canDeliver = totalStems > 0 && paperDone && ribbonDone;
    dom.btnDeliver.disabled = !canDeliver;
    dom.btnDeliver.classList.toggle('ready', canDeliver);
    if (canDeliver && remThorns > 0) {
      dom.btnDeliverLabel.textContent = '⚠️ 가시가 남아있어요! 그래도 전달?';
      dom.btnDeliverSub.textContent = 'Space로 가시를 먼저 정리하면 퍼펙트!';
    } else if (canDeliver) {
      dom.btnDeliverLabel.textContent = '💐 완성! 손님에게 전달하기';
      dom.btnDeliverSub.textContent = '지금 Enter 또는 탭해서 매출 올리기';
    } else {
      dom.btnDeliverLabel.textContent = '꽃다발 완성 후 전달하기';
      dom.btnDeliverSub.textContent = '꽃 · 포장지 · 리본을 선택해 주세요';
    }
  }

  // ---------- Main Game Loop ----------
  function startGame(mode, stageId = 1) {
    app.mode = mode;
    app.stageId = stageId;
    app.running = true;
    app.paused = false;
    app.money = 0;
    app.completedBouquets = 0;
    app.attemptedOrders = 0;
    app.perfectCount = 0;
    app.combo = 0;
    app.maxCombo = 0;
    app.lives = 3;
    app.feverLeft = 0;
    app.wave = 1;
    app.elapsed = 0;
    app.nextOrder = null;

    if (mode === 'campaign') {
      const st = getStage(stageId) || STAGES[0];
      app.timeLeft = st.timeLimit;
    } else {
      app.timeLeft = 0;
    }

    hideAllModals();
    showScreen('play');
    advanceOrder();
    updateHudUI();

    app.lastTs = performance.now();
    stopLoop();
    app.rafId = requestAnimationFrame(gameLoop);
  }

  function stopLoop() {
    if (app.rafId) {
      cancelAnimationFrame(app.rafId);
      app.rafId = null;
    }
  }

  function gameLoop(ts) {
    if (!app.running) return;
    const dt = Math.min(0.1, (ts - app.lastTs) / 1000);
    app.lastTs = ts;

    if (!app.paused) {
      app.elapsed += dt;

      if (app.feverLeft > 0) {
        app.feverLeft = Math.max(0, app.feverLeft - dt);
        if (app.feverLeft === 0) {
          dom.feverBanner.hidden = true;
        }
      }

      // Shift clock (Campaign)
      if (app.mode === 'campaign') {
        app.timeLeft = Math.max(0, app.timeLeft - dt);
        if (app.timeLeft <= 0) {
          const st = getStage(app.stageId);
          endShift(app.completedBouquets >= st.goalBouquets);
          return;
        }
      }

      // Customer patience
      app.patienceLeft = Math.max(0, app.patienceLeft - dt);
      const pct = Math.max(0, Math.min(100, (app.patienceLeft / app.patienceMax) * 100));
      dom.patienceFill.style.width = `${pct.toFixed(1)}%`;
      dom.patienceFill.classList.toggle('warn', pct <= 50 && pct > 25);
      dom.patienceFill.classList.toggle('danger', pct <= 25);
      dom.patienceSec.textContent = `${Math.ceil(app.patienceLeft)}s`;

      // Subtle warning tick during last 4 seconds of patience
      const secInt = Math.ceil(app.patienceLeft);
      if (secInt <= 4 && secInt > 0 && secInt !== app.lastTickSecond) {
        app.lastTickSecond = secInt;
        AudioFX.playTick();
        // Refresh urgent avatar expression
        if (app.currentOrder) {
          dom.customerAvatar.innerHTML = Renderer.customerAvatarMarkup(app.currentOrder.customer, 'urgent');
        }
      }

      if (app.patienceLeft <= 0) {
        handleCustomerTimeout();
        if (!app.running) return;
      }

      updateHudUI();
    }

    app.rafId = requestAnimationFrame(gameLoop);
  }

  // ---------- End Shift & Result Modal ----------
  function endShift(cleared) {
    app.running = false;
    stopLoop();

    const accuracy = app.attemptedOrders > 0 ? Math.round((app.perfectCount / app.attemptedOrders) * 100) : 0;
    let stars = 0;

    if (app.mode === 'campaign') {
      const st = getStage(app.stageId);
      if (cleared) {
        stars = 1;
        if (accuracy >= 75 || app.timeLeft >= 15) stars = 2;
        if (accuracy >= 90 && app.timeLeft >= 12) stars = 3;
        app.save.stageStars[st.id] = Math.max(app.save.stageStars[st.id] || 0, stars);
        app.save.stageBestMoney[st.id] = Math.max(app.save.stageBestMoney[st.id] || 0, app.money);
        if (st.id < 10 && app.save.unlockedStage <= st.id) {
          app.save.unlockedStage = st.id + 1;
        }
        AudioFX.playStageClear();
      } else {
        AudioFX.playError();
      }

      dom.resultStars.textContent = cleared ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
      dom.resultBadge.textContent = cleared ? `STAGE ${st.id} CLEAR!` : `STAGE ${st.id} 영업 마감`;
      dom.resultTitle.textContent = cleared
        ? st.id === 10
          ? '전설의 마스터 시험 합격!'
          : '기념일 영업 대성공!'
        : '목표 다발이 조금 부족했어요';
      dom.resultSubtitle.textContent = cleared
        ? `${st.name}의 모든 손님이 꽃다발에 감동했습니다.`
        : `목표 ${st.goalBouquets}다발 중 ${app.completedBouquets}다발 완성 — 다시 도전해 보세요!`;

      dom.btnResultNext.hidden = !cleared || st.id >= 10;
      dom.btnResultNext.textContent = st.id < 10 ? `Stage ${st.id + 1} 도전 →` : '다음 스테이지';
    } else {
      // Endless summary
      app.save.bestEndlessMoney = Math.max(app.save.bestEndlessMoney, app.money);
      app.save.bestEndlessBouquets = Math.max(app.save.bestEndlessBouquets, app.completedBouquets);
      AudioFX.playStageClear();

      dom.resultStars.textContent = app.completedBouquets >= 10 ? '★★★' : app.completedBouquets >= 5 ? '★★☆' : '★☆☆';
      dom.resultBadge.textContent = `무한 대목 · WAVE ${app.wave} 달성`;
      dom.resultTitle.textContent = '오늘의 대목 영업 종료!';
      dom.resultSubtitle.textContent = `총 ${app.completedBouquets}다발을 고속 포장하며 ${formatWon(app.money)}의 매출을 올렸습니다.`;
      dom.btnResultNext.hidden = true;
    }

    persistSave(app.save);

    const maxCleared = getMaxClearedStage();
    const rank = getRankInfo(Math.max(app.money, app.save.bestEndlessMoney), accuracy, maxCleared);

    dom.resMoney.textContent = formatWon(app.money);
    dom.resBouquets.textContent = `${app.completedBouquets} 다발`;
    dom.resAccuracy.textContent = `${accuracy}%`;
    dom.resCombo.textContent = `${app.maxCombo} COMBO`;
    dom.resRankGrade.textContent = rank.grade;
    dom.resRankComment.textContent = rank.comment;

    app.lastCertPayload = {
      playerName: app.save.playerName || '햇살 플로리스트',
      rankGrade: rank.grade,
      rankTitle: rank.title,
      comment: rank.comment,
      modeLabel:
        app.mode === 'campaign'
          ? `기념일 캠페인 Stage ${app.stageId} ${cleared ? '클리어' : '도전'} 기록`
          : `무한 대목 모드 · Wave ${app.wave} 영업 기록`,
      money: app.money,
      bouquets: app.completedBouquets,
      accuracy,
      maxCombo: app.maxCombo
    };

    dom.modalResult.hidden = false;
  }

  // ---------- Certificate Modal ----------
  function openCertificateModal(fromLobby = false) {
    let payload = app.lastCertPayload;
    if (fromLobby || !payload) {
      const maxCleared = getMaxClearedStage();
      const lifetimeAcc =
        app.save.totalBouquets > 0
          ? Math.min(100, Math.round((app.save.totalPerfects / app.save.totalBouquets) * 100))
          : 100;
      const bestMoney = Math.max(
        app.save.bestEndlessMoney,
        ...Object.values(app.save.stageBestMoney || { 0: 0 })
      );
      const rank = getRankInfo(bestMoney, lifetimeAcc, maxCleared);
      payload = {
        playerName: app.save.playerName || '햇살 플로리스트',
        rankGrade: rank.grade,
        rankTitle: rank.title,
        comment: rank.comment,
        modeLabel: `캠페인 Stage ${maxCleared}/10 · 누적 영업 인증`,
        money: bestMoney,
        bouquets: app.save.totalBouquets,
        accuracy: app.save.totalBouquets > 0 ? lifetimeAcc : 0,
        maxCombo: app.save.bestCombo
      };
    }

    app.lastCertPayload = payload;
    dom.certPlayerName.value = payload.playerName || '햇살 플로리스트';
    dom.certDownloadStatus.textContent = '';
    Cert.renderCertificateCanvas(dom.certCanvas, payload);
    dom.modalCert.hidden = false;
  }

  function hideAllModals() {
    dom.modalResult.hidden = true;
    dom.modalCert.hidden = true;
    dom.modalPause.hidden = true;
    dom.modalHelp.hidden = true;
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    // Lobby CTAs
    dom.btnStartCampaign.addEventListener('click', () => {
      AudioFX.playClick();
      const target = Math.min(10, Math.max(1, app.save.unlockedStage || 1));
      startGame('campaign', target);
    });

    dom.btnStartEndless.addEventListener('click', () => {
      AudioFX.playClick();
      startGame('endless', 1);
    });

    dom.btnOpenCertLobby.addEventListener('click', () => {
      AudioFX.playClick();
      openCertificateModal(true);
    });

    // Sound toggles
    [dom.btnSoundLobby, dom.btnSoundPlay].forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.toggleMute();
        updateSoundUI();
      });
    });

    // Help modal
    [dom.btnHelpLobby, dom.btnHelpPlay].forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        if (app.running) app.paused = true;
        dom.modalHelp.hidden = false;
      });
    });
    const closeHelp = () => {
      dom.modalHelp.hidden = true;
      if (app.running && dom.modalPause.hidden && dom.modalResult.hidden) {
        app.paused = false;
        app.lastTs = performance.now();
      }
    };
    dom.btnCloseHelp.addEventListener('click', closeHelp);
    dom.btnCloseHelpBottom.addEventListener('click', closeHelp);

    // HUD & Workbench controls
    dom.btnBackLobby.addEventListener('click', () => {
      AudioFX.playClick();
      app.running = false;
      hideAllModals();
      showScreen('title');
    });

    dom.btnPause.addEventListener('click', () => {
      if (!app.running) return;
      AudioFX.playClick();
      app.paused = true;
      dom.modalPause.hidden = false;
    });

    dom.btnResume.addEventListener('click', () => {
      AudioFX.playClick();
      dom.modalPause.hidden = true;
      app.paused = false;
      app.lastTs = performance.now();
    });

    dom.btnRestartStage.addEventListener('click', () => {
      AudioFX.playClick();
      startGame(app.mode, app.stageId);
    });

    dom.btnQuitLobby.addEventListener('click', () => {
      AudioFX.playClick();
      app.running = false;
      hideAllModals();
      showScreen('title');
    });

    dom.btnUndo.addEventListener('click', undoFlower);
    dom.btnClear.addEventListener('click', () => resetBouquet(true));
    dom.btnTrim.addEventListener('click', () => trimThorn());
    dom.btnDeliver.addEventListener('click', deliverBouquet);

    // Result modal actions
    dom.btnResultNext.addEventListener('click', () => {
      AudioFX.playClick();
      startGame('campaign', Math.min(10, app.stageId + 1));
    });
    dom.btnResultRetry.addEventListener('click', () => {
      AudioFX.playClick();
      startGame(app.mode, app.stageId);
    });
    dom.btnResultCert.addEventListener('click', () => {
      AudioFX.playClick();
      openCertificateModal(false);
    });
    dom.btnResultLobby.addEventListener('click', () => {
      AudioFX.playClick();
      hideAllModals();
      showScreen('title');
    });

    // Certificate modal actions
    dom.certPlayerName.addEventListener('input', () => {
      const name = dom.certPlayerName.value || '햇살 플로리스트';
      app.save.playerName = name;
      persistSave(app.save);
      if (app.lastCertPayload) {
        app.lastCertPayload.playerName = name;
        Cert.renderCertificateCanvas(dom.certCanvas, app.lastCertPayload);
      }
    });

    dom.btnDownloadCert.addEventListener('click', async () => {
      AudioFX.playRibbon();
      const stamp = new Date().toISOString().slice(0, 10);
      const ok = await Cert.downloadCertificatePNG(dom.certCanvas, `florist-certificate-${stamp}.png`);
      dom.certDownloadStatus.textContent = ok
        ? '✅ 1080×1350 플로리스트 인증서 PNG 저장이 완료되었습니다!'
        : '저장 중 문제가 발생했습니다. 다시 시도해 주세요.';
    });

    const closeCert = () => {
      dom.modalCert.hidden = true;
    };
    dom.btnCloseCert.addEventListener('click', closeCert);
    dom.btnCloseCertBottom.addEventListener('click', closeCert);

    // Keyboard shortcuts
    global.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if (key === 'm') {
        AudioFX.toggleMute();
        updateSoundUI();
        return;
      }

      if (app.screen !== 'play') return;

      if (key === 'p' || key === 'escape') {
        if (!dom.modalHelp.hidden) {
          closeHelp();
        } else if (!dom.modalCert.hidden) {
          closeCert();
        } else if (app.running) {
          app.paused = !app.paused;
          dom.modalPause.hidden = !app.paused;
          if (!app.paused) app.lastTs = performance.now();
        }
        return;
      }

      if (!app.running || app.paused) return;

      if (key === '1') addFlower('rose');
      else if (key === '2') addFlower('tulip');
      else if (key === '3') addFlower('babysbreath');
      else if (key === '4') addFlower('sunflower');
      else if (e.code === 'Space') {
        e.preventDefault();
        trimThorn();
      } else if (key === 'q') selectPaper('kraft');
      else if (key === 'w') selectPaper('pink');
      else if (key === 'e') selectPaper('mint');
      else if (key === 'a') selectPaper('black');
      else if (key === 'z') selectRibbon('red');
      else if (key === 'x') selectRibbon('gold');
      else if (key === 'c') selectRibbon('ivory');
      else if (key === 'v') selectRibbon('lavender');
      else if (key === 'enter') {
        e.preventDefault();
        deliverBouquet();
      } else if (key === 'backspace') {
        e.preventDefault();
        undoFlower();
      } else if (key === 'r') {
        resetBouquet(true);
      }
    });
  }

  // ---------- Bootstrap ----------
  function init() {
    buildControlDeck();
    Renderer.renderDemoBouquet(dom.heroBouquet);
    updateSoundUI();
    renderLobby();
    bindEvents();
  }

  init();
})(window);
