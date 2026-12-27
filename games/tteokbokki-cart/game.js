'use strict';

(() => {
  const STORAGE_KEY = 'memezip_tteokbokki_cart_v1';
  const DATA = window.GAME_DATA;
  const SFX = window.SFX;
  const RENDERER = window.RENDERER;
  const CERT = window.CERT_CARD;

  // Persistent save state
  const defaultSave = {
    unlockedStage: 1,
    stageStars: {},      // { 1: 3, 2: 2 ... }
    stageBest: {},       // { 1: 24500 ... }
    endlessBest: 0,
    endlessMaxOrders: 0,
    bank: 0,
    totalOrders: 0,
    bestCombo: 0,
    spiceCounts: { mild: 0, medium: 0, lava: 0 },
    upgrades: { burner: 0, broth: 0, smile: 0 },
    muted: false,
    nickname: '골목길 단골'
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultSave);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultSave),
        ...parsed,
        stageStars: { ...parsed.stageStars },
        stageBest: { ...parsed.stageBest },
        spiceCounts: { ...defaultSave.spiceCounts, ...(parsed.spiceCounts || {}) },
        upgrades: { ...defaultSave.upgrades, ...(parsed.upgrades || {}) }
      };
    } catch {
      return structuredClone(defaultSave);
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors
    }
  }

  let save = loadSave();
  SFX.setMuted(save.muted);

  // Live session state
  const state = {
    screen: 'title',       // 'title' | 'playing' | 'paused' | 'result'
    mode: 'campaign',      // 'campaign' | 'endless'
    stageNum: 1,
    stageCfg: DATA.STAGES[0],
    timeLeft: 60,
    elapsed: 0,
    sales: 0,
    ordersDone: 0,
    hearts: 3,
    maxHearts: 3,
    combo: 0,
    maxCombo: 0,
    feverGauge: 0,         // 0..100
    fever: false,
    feverTimer: 0,
    spawnCooldown: 0.6,
    customers: [],         // array of length maxSlots (null or customer obj)
    nextCustomerUid: 1,
    plate: {
      spice: null,
      items: {}            // { tteok: 1, twigim: 2 }
    },
    stock: {},             // { tteok: { count, max, refilling, progress } }
    sessionSpiceCounts: { mild: 0, medium: 0, lava: 0 },
    lastResultPayload: null
  };

  // DOM Elements
  const el = {
    app: document.getElementById('app'),
    hudStageBadge: document.getElementById('hudStageBadge'),
    hudStageName: document.getElementById('hudStageName'),
    hudSalesText: document.getElementById('hudSalesText'),
    hudSalesBar: document.getElementById('hudSalesBar'),
    hudTimeLabel: document.getElementById('hudTimeLabel'),
    hudTimeText: document.getElementById('hudTimeText'),
    hudHearts: document.getElementById('hudHearts'),
    hudCombo: document.getElementById('hudCombo'),
    hudFeverBar: document.getElementById('hudFeverBar'),
    hudFeverLabel: document.getElementById('hudFeverLabel'),
    hudOrders: document.getElementById('hudOrders'),
    rainLayer: document.getElementById('rainLayer'),
    stageTipBanner: document.getElementById('stageTipBanner'),
    customerGrid: document.getElementById('customerGrid'),
    plateCanvas: document.getElementById('plateCanvas'),
    plateSpiceTag: document.getElementById('plateSpiceTag'),
    plateItemChips: document.getElementById('plateItemChips'),
    btnClearPlate: document.getElementById('btnClearPlate'),
    btnRefillAll: document.getElementById('btnRefillAll'),
    btnServeAuto: document.getElementById('btnServeAuto'),
    spiceRow: document.getElementById('spiceRow'),
    ingredientRow: document.getElementById('ingredientRow'),
    toast: document.getElementById('toast'),

    // Header buttons
    btnHome: document.getElementById('btnHome'),
    btnCertHud: document.getElementById('btnCertHud'),
    btnMute: document.getElementById('btnMute'),
    btnPause: document.getElementById('btnPause'),

    // Title screen
    titleScreen: document.getElementById('titleScreen'),
    statCleared: document.getElementById('statCleared'),
    statBestSales: document.getElementById('statBestSales'),
    statEndlessBest: document.getElementById('statEndlessBest'),
    statBank: document.getElementById('statBank'),
    btnPlayCampaign: document.getElementById('btnPlayCampaign'),
    btnOpenStages: document.getElementById('btnOpenStages'),
    btnPlayEndless: document.getElementById('btnPlayEndless'),
    btnOpenShop: document.getElementById('btnOpenShop'),
    btnOpenCertTitle: document.getElementById('btnOpenCertTitle'),

    // Modals
    stageModal: document.getElementById('stageModal'),
    stageGrid: document.getElementById('stageGrid'),
    btnStageEndless: document.getElementById('btnStageEndless'),

    shopModal: document.getElementById('shopModal'),
    shopBankAmount: document.getElementById('shopBankAmount'),
    upgradeList: document.getElementById('upgradeList'),

    pauseModal: document.getElementById('pauseModal'),
    btnResume: document.getElementById('btnResume'),
    btnRestartStage: document.getElementById('btnRestartStage'),
    btnPauseHome: document.getElementById('btnPauseHome'),

    resultModal: document.getElementById('resultModal'),
    resultStars: document.getElementById('resultStars'),
    resultTitle: document.getElementById('resultTitle'),
    resultSubtitle: document.getElementById('resultSubtitle'),
    resSales: document.getElementById('resSales'),
    resTarget: document.getElementById('resTarget'),
    resOrders: document.getElementById('resOrders'),
    resCombo: document.getElementById('resCombo'),
    resBankBonus: document.getElementById('resBankBonus'),
    btnNextStage: document.getElementById('btnNextStage'),
    btnResultCert: document.getElementById('btnResultCert'),
    btnRetryStage: document.getElementById('btnRetryStage'),
    btnResultShop: document.getElementById('btnResultShop'),
    btnResultHome: document.getElementById('btnResultHome'),

    certModal: document.getElementById('certModal'),
    certNickname: document.getElementById('certNickname'),
    certCanvas: document.getElementById('certCanvas'),
    btnDownloadCert: document.getElementById('btnDownloadCert')
  };

  const plateVisual = new RENDERER.PlateCanvas(el.plateCanvas);
  let toastTimer = null;

  function formatWon(n) {
    return '₩' + Math.round(n || 0).toLocaleString('ko-KR');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2000);
  }

  // Upgrade multipliers
  function getBurnerSpeedMult() {
    return 1 + save.upgrades.burner * 0.18;
  }

  function getBrothPriceMult() {
    return 1 + save.upgrades.broth * 0.15;
  }

  function getSmilePatienceMult() {
    return 1 + save.upgrades.smile * 0.14;
  }

  // Endless mode dynamic difficulty config
  function getEndlessConfig(ordersDone) {
    const wave = Math.floor(ordersDone / 5) + 1;
    return {
      id: 0,
      title: `무한 야시장 · 웨이브 ${wave}`,
      subtitle: '평점 하트가 모두 사라질 때까지 최고 매출에 도전하세요!',
      duration: 99999,
      targetSales: 0,
      targetOrders: 0,
      maxSlots: wave >= 3 ? 4 : 3,
      spices: ['mild', 'medium', 'lava'],
      ingredients: ['tteok', 'eomuk', 'egg', 'twigim', 'sundae'],
      minItems: Math.min(3, 2 + Math.floor(wave / 3)),
      maxItems: Math.min(5, 3 + Math.floor(wave / 2)),
      allowDouble: wave >= 2,
      vipChance: Math.min(0.45, 0.14 + wave * 0.04),
      spawnInterval: Math.max(1.75, 3.3 - wave * 0.18),
      basePatience: Math.max(16.5, 25 - wave * 0.7),
      stockDrain: true,
      lavaBias: Math.min(0.45, 0.25 + wave * 0.03),
      tip: '무한 야시장 영업 중! 연속 서빙으로 피버(매출 2배)를 유지하세요!'
    };
  }

  function initStock(cfg) {
    state.stock = {};
    DATA.INGREDIENTS.forEach((ing) => {
      state.stock[ing.id] = {
        count: ing.maxStock,
        max: ing.maxStock,
        refilling: false,
        progress: 0
      };
    });
  }

  function clearPlate(silent = false) {
    state.plate.spice = null;
    state.plate.items = {};
    if (!silent) SFX.clear();
    renderPlateUI();
    renderCustomersUI();
  }

  function isIngredientAllowed(id) {
    return state.stageCfg.ingredients.includes(id);
  }

  function isSpiceAllowed(id) {
    return state.stageCfg.spices.includes(id);
  }

  function selectSpice(spiceId) {
    if (state.screen !== 'playing') return;
    if (!isSpiceAllowed(spiceId)) {
      showToast('Stage 4 또는 무한 야시장에서 핵매운맛이 열립니다!');
      return;
    }
    SFX.unlock();
    state.plate.spice = spiceId;
    SFX.sauce(spiceId);
    plateVisual.triggerSplash();
    plateVisual.triggerPop();
    renderPrepDeck();
    renderPlateUI();
    renderCustomersUI();
  }

  function addIngredient(ingId) {
    if (state.screen !== 'playing') return;
    if (!isIngredientAllowed(ingId)) {
      const unlockMap = { twigim: 'Stage 2', sundae: 'Stage 3' };
      showToast(`${unlockMap[ingId] || '다음 스테이지'}에서 해금됩니다!`);
      return;
    }
    SFX.unlock();

    const st = state.stock[ingId];
    if (state.stageCfg.stockDrain) {
      if (st.refilling) {
        showToast('조리 보충 중이에요! 잠시만요~');
        return;
      }
      if (st.count <= 0) {
        startRefill(ingId);
        return;
      }
    }

    const totalOnPlate = Object.values(state.plate.items).reduce((a, b) => a + b, 0);
    if (totalOnPlate >= 7) {
      showToast('접시가 가득 찼어요! 서빙하거나 비워주세요.');
      return;
    }

    if (state.stageCfg.stockDrain && !state.fever) {
      st.count = Math.max(0, st.count - 1);
    }

    state.plate.items[ingId] = (state.plate.items[ingId] || 0) + 1;
    SFX.addItem(ingId);
    plateVisual.triggerPop();
    renderPrepDeck();
    renderPlateUI();
    renderCustomersUI();
  }

  function startRefill(ingId) {
    const st = state.stock[ingId];
    if (!st || st.refilling || st.count >= st.max) return false;
    st.refilling = true;
    st.progress = 0;
    SFX.refill(ingId);
    renderPrepDeck();
    return true;
  }

  function refillAllNeeded() {
    if (state.screen !== 'playing') return;
    SFX.unlock();
    let started = 0;
    for (const ing of DATA.INGREDIENTS) {
      if (!isIngredientAllowed(ing.id)) continue;
      const st = state.stock[ing.id];
      if (!st.refilling && st.count < st.max) {
        st.refilling = true;
        st.progress = 0;
        started++;
      }
    }
    if (started > 0) {
      SFX.refill('twigim');
      showToast(`재료 ${started}종 보충 시작!`);
      renderPrepDeck();
    } else {
      showToast('모든 재료가 넉넉하게 채워져 있어요!');
    }
  }

  function plateMatchesOrder(order) {
    if (!order || !state.plate.spice) return false;
    if (state.plate.spice !== order.spice) return false;
    const orderKeys = Object.keys(order.items);
    const plateKeys = Object.keys(state.plate.items).filter((k) => state.plate.items[k] > 0);
    if (orderKeys.length !== plateKeys.length) return false;
    for (const k of orderKeys) {
      if ((state.plate.items[k] || 0) !== order.items[k]) return false;
    }
    return true;
  }

  function computeOrderPrice(order, customer) {
    let base = 0;
    for (const [id, qty] of Object.entries(order.items)) {
      const ing = DATA.INGREDIENTS.find((i) => i.id === id);
      if (ing) base += ing.price * qty;
    }
    const spice = DATA.SPICES.find((s) => s.id === order.spice);
    if (spice) base += spice.priceBonus;
    base = Math.round(base * getBrothPriceMult() * (customer.tipMod || 1));
    return base;
  }

  function createCustomerOrder(cfg, template) {
    // Pick spice
    let spiceId;
    if (template.prefersLava && cfg.spices.includes('lava') && Math.random() < 0.72) {
      spiceId = 'lava';
    } else if (cfg.lavaBias && cfg.spices.includes('lava') && Math.random() < cfg.lavaBias) {
      spiceId = 'lava';
    } else {
      spiceId = cfg.spices[Math.floor(Math.random() * cfg.spices.length)];
    }

    // Pick ingredients
    const pool = [...cfg.ingredients];
    const count = cfg.minItems + Math.floor(Math.random() * (cfg.maxItems - cfg.minItems + 1));
    const items = {};

    // Always favor tteok as signature base ~70% of the time
    if (pool.includes('tteok') && Math.random() < 0.7) {
      items.tteok = 1;
    }

    let currentCount = Object.values(items).reduce((a, b) => a + b, 0);
    let safety = 0;
    while (currentCount < count && safety < 25) {
      safety++;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (items[pick]) {
        if (cfg.allowDouble && items[pick] < 2 && Math.random() < 0.42) {
          items[pick] += 1;
          currentCount += 1;
        }
      } else {
        items[pick] = 1;
        currentCount += 1;
      }
    }

    return { spice: spiceId, items };
  }

  function spawnCustomer() {
    const emptyIdx = state.customers.findIndex((c) => c === null);
    if (emptyIdx === -1) return false;

    const cfg = state.stageCfg;
    const wantVip = Math.random() < cfg.vipChance;
    const candidates = DATA.CUSTOMERS.filter((c) => (wantVip ? c.vip : !c.vip));
    const pool = candidates.length ? candidates : DATA.CUSTOMERS;
    const tpl = pool[Math.floor(Math.random() * pool.length)];

    const order = createCustomerOrder(cfg, tpl);
    const maxPatience = cfg.basePatience * (tpl.patienceMod || 1) * getSmilePatienceMult();
    const line = tpl.lines.order[Math.floor(Math.random() * tpl.lines.order.length)];

    state.customers[emptyIdx] = {
      uid: state.nextCustomerUid++,
      template: tpl,
      order,
      basePrice: computeOrderPrice(order, tpl),
      patience: maxPatience,
      maxPatience,
      line,
      reaction: null,
      reactionTimer: 0
    };

    renderCustomersUI();
    return true;
  }

  function serveSlot(slotIdx) {
    if (state.screen !== 'playing') return;
    const cust = state.customers[slotIdx];
    if (!cust || cust.reaction === 'happy') return;

    const totalItems = Object.values(state.plate.items).reduce((a, b) => a + b, 0);
    if (!state.plate.spice || totalItems === 0) {
      showToast('먼저 매운맛 양념과 재료를 접시에 담아주세요!');
      SFX.wrong();
      return;
    }

    SFX.unlock();

    if (plateMatchesOrder(cust.order)) {
      // Exact match!
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      if (state.combo > save.bestCombo) save.bestCombo = state.combo;

      const patienceRatio = cust.patience / cust.maxPatience;
      const speedBonus = patienceRatio > 0.65 ? 1200 : patienceRatio > 0.35 ? 600 : 0;
      const comboMult = 1 + Math.min(state.combo - 1, 8) * 0.08;
      const feverMult = state.fever ? 2 : 1;
      const earned = Math.round((cust.basePrice + speedBonus) * comboMult * feverMult / 100) * 100;

      state.sales += earned;
      state.ordersDone += 1;
      save.totalOrders += 1;
      state.sessionSpiceCounts[cust.order.spice] = (state.sessionSpiceCounts[cust.order.spice] || 0) + 1;
      save.spiceCounts[cust.order.spice] = (save.spiceCounts[cust.order.spice] || 0) + 1;

      // Fever charge
      if (!state.fever) {
        state.feverGauge = Math.min(100, state.feverGauge + (cust.template.vip ? 28 : 20));
        if (state.feverGauge >= 100) {
          activateFever();
        }
      }

      SFX.serve(state.combo, cust.template.vip);
      const label = state.fever
        ? `피버 2배! +${formatWon(earned)}`
        : patienceRatio > 0.65
          ? `완벽! +${formatWon(earned)}`
          : `+${formatWon(earned)}`;
      plateVisual.addFloat(label, state.fever ? '#ffe26a' : '#7bf29d');

      cust.reaction = 'happy';
      cust.reactionTimer = 0.55;
      cust.line = cust.template.lines.happy[Math.floor(Math.random() * cust.template.lines.happy.length)];

      clearPlate(true);

      // Endless mode dynamic ramp
      if (state.mode === 'endless') {
        const nextCfg = getEndlessConfig(state.ordersDone);
        if (nextCfg.maxSlots > state.customers.length) {
          while (state.customers.length < nextCfg.maxSlots) state.customers.push(null);
        }
        state.stageCfg = nextCfg;
      }

      updateHUD();
      renderCustomersUI();
    } else {
      // Wrong combination
      state.combo = 0;
      cust.patience = Math.max(2, cust.patience - cust.maxPatience * 0.22);
      cust.reaction = 'wrong';
      cust.reactionTimer = 0.7;
      cust.line = cust.template.lines.wrong[Math.floor(Math.random() * cust.template.lines.wrong.length)];
      SFX.wrong();
      plateVisual.addFloat('주문 불일치!', '#ff7b72');
      showToast('주문서(매운맛과 재료)를 다시 확인해 주세요!');
      clearPlate(true);
      updateHUD();
      renderCustomersUI();
    }
  }

  function serveAutoMatch() {
    if (state.screen !== 'playing') return;
    // Prefer matching customer with lowest patience
    let bestIdx = -1;
    let lowestPatience = Infinity;
    state.customers.forEach((c, idx) => {
      if (c && c.reaction !== 'happy' && plateMatchesOrder(c.order)) {
        if (c.patience < lowestPatience) {
          lowestPatience = c.patience;
          bestIdx = idx;
        }
      }
    });

    if (bestIdx !== -1) {
      serveSlot(bestIdx);
      return;
    }

    // If no match, give helpful hint
    const firstActive = state.customers.findIndex((c) => c && c.reaction !== 'happy');
    if (firstActive === -1) {
      showToast('잠시만요! 다음 손님이 들어오고 있어요.');
    } else {
      const totalItems = Object.values(state.plate.items).reduce((a, b) => a + b, 0);
      if (!state.plate.spice || totalItems === 0) {
        showToast('매운맛 양념(Q·W·E)과 재료(1~5)를 먼저 담아주세요!');
      } else {
        showToast('현재 접시와 일치하는 손님 주문이 없어요!');
      }
      SFX.wrong();
    }
  }

  function activateFever() {
    state.fever = true;
    state.feverTimer = 11;
    state.feverGauge = 100;
    el.app.classList.add('fever-active');
    SFX.fever();
    plateVisual.addFloat('🔥 단골 피버! 매출 2배!', '#ffdf5e');
    showToast('🔥 단골 피버 발동! 11초간 매출 2배 + 인내심 정지!');
    // Auto top up stocks during fever
    for (const ing of DATA.INGREDIENTS) {
      if (state.stock[ing.id]) {
        state.stock[ing.id].count = state.stock[ing.id].max;
        state.stock[ing.id].refilling = false;
      }
    }
    renderPrepDeck();
  }

  function endFever() {
    state.fever = false;
    state.feverGauge = 0;
    el.app.classList.remove('fever-active');
  }

  function startCampaignStage(stageNum) {
    const cfg = DATA.STAGES.find((s) => s.id === stageNum) || DATA.STAGES[0];
    state.mode = 'campaign';
    state.stageNum = cfg.id;
    state.stageCfg = cfg;
    state.timeLeft = cfg.duration;
    state.elapsed = 0;
    state.sales = 0;
    state.ordersDone = 0;
    state.maxHearts = 3;
    state.hearts = 3;
    state.combo = 0;
    state.maxCombo = 0;
    state.feverGauge = 0;
    endFever();
    state.spawnCooldown = 0.35;
    state.customers = new Array(cfg.maxSlots).fill(null);
    state.sessionSpiceCounts = { mild: 0, medium: 0, lava: 0 };

    initStock(cfg);
    clearPlate(true);
    closeAllModals();
    el.titleScreen.classList.add('hidden');
    state.screen = 'playing';

    el.rainLayer.classList.toggle('hidden', cfg.weather !== 'rain');
    el.stageTipBanner.textContent = `💡 ${cfg.tip}`;

    // Spawn 1st customer immediately so gameplay starts with zero dead air
    spawnCustomer();
    renderPrepDeck();
    updateHUD();
    SFX.unlock();
    SFX.click();
  }

  function startEndlessMode() {
    const cfg = getEndlessConfig(0);
    state.mode = 'endless';
    state.stageNum = 0;
    state.stageCfg = cfg;
    state.timeLeft = 0;
    state.elapsed = 0;
    state.sales = 0;
    state.ordersDone = 0;
    state.maxHearts = 5;
    state.hearts = 5;
    state.combo = 0;
    state.maxCombo = 0;
    state.feverGauge = 0;
    endFever();
    state.spawnCooldown = 0.35;
    state.customers = new Array(cfg.maxSlots).fill(null);
    state.sessionSpiceCounts = { mild: 0, medium: 0, lava: 0 };

    initStock(cfg);
    clearPlate(true);
    closeAllModals();
    el.titleScreen.classList.add('hidden');
    state.screen = 'playing';

    el.rainLayer.classList.add('hidden');
    el.stageTipBanner.textContent = `🌙 ${cfg.tip}`;

    spawnCustomer();
    renderPrepDeck();
    updateHUD();
    SFX.unlock();
    SFX.click();
  }

  function finishSession(cleared, reason) {
    state.screen = 'result';
    endFever();

    // Bank 40% of revenue on clear (or 25% on attempt / 50% on endless)
    const bankRate = state.mode === 'endless' ? 0.5 : cleared ? 0.45 : 0.25;
    const bankEarned = Math.round((state.sales * bankRate) / 100) * 100;
    save.bank += bankEarned;

    let stars = 0;
    if (state.mode === 'campaign') {
      const prevBest = save.stageBest[state.stageNum] || 0;
      if (state.sales > prevBest) save.stageBest[state.stageNum] = state.sales;

      if (cleared) {
        const ratio = state.sales / state.stageCfg.targetSales;
        stars = ratio >= 1.35 && state.hearts === state.maxHearts ? 3 : ratio >= 1.12 ? 2 : 1;
        save.stageStars[state.stageNum] = Math.max(save.stageStars[state.stageNum] || 0, stars);
        if (state.stageNum >= save.unlockedStage && state.stageNum < DATA.STAGES.length) {
          save.unlockedStage = state.stageNum + 1;
        }
        SFX.stageClear();
      } else {
        SFX.gameOver();
      }
    } else {
      if (state.sales > save.endlessBest) save.endlessBest = state.sales;
      if (state.ordersDone > save.endlessMaxOrders) save.endlessMaxOrders = state.ordersDone;
      stars = state.sales >= 120000 ? 3 : state.sales >= 60000 ? 2 : state.sales >= 20000 ? 1 : 0;
      SFX.stageClear();
    }

    persistSave();
    updateTitleStats();

    state.lastResultPayload = {
      nickname: save.nickname,
      mode: state.mode,
      stage: state.mode === 'campaign' ? state.stageNum : Math.max(1, save.unlockedStage),
      score: state.sales,
      orders: state.ordersDone,
      maxCombo: state.maxCombo,
      spiceCounts: { ...state.sessionSpiceCounts }
    };

    // Populate result modal
    el.resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    if (state.mode === 'endless') {
      el.resultTitle.textContent = '🌙 무한 야시장 영업 종료!';
      el.resultSubtitle.textContent = `총 ${state.ordersDone}그릇 서빙! 단골 인증서를 저장해 기록을 자랑하세요.`;
      el.resTarget.textContent = `최고 ${formatWon(save.endlessBest)}`;
      el.btnNextStage.classList.add('hidden');
    } else if (cleared) {
      const isFinal = state.stageNum === DATA.STAGES.length;
      el.resultTitle.textContent = isFinal
        ? '🏆 전설의 포장마차 그랜드 클리어!'
        : `🎉 STAGE ${state.stageNum} 영업 성공!`;
      el.resultSubtitle.textContent = isFinal
        ? '10단계를 모두 정복했습니다! 이제 무한 야시장과 단골 인증서에 도전하세요.'
        : '손님들이 엄지를 치켜세웠습니다! 다음 골목으로 출격할까요?';
      el.resTarget.textContent = formatWon(state.stageCfg.targetSales);
      el.btnNextStage.classList.toggle('hidden', isFinal);
      el.btnNextStage.textContent = `STAGE ${state.stageNum + 1} 도전 ▶`;
    } else {
      el.resultTitle.textContent = reason === 'hearts' ? '💔 단골 평점이 바닥났어요' : '⏰ 영업 종료! 목표 매출 미달';
      el.resultSubtitle.textContent = '업그레이드 상점에서 화력이나 육수를 강화하면 훨씬 쉬워져요!';
      el.resTarget.textContent = formatWon(state.stageCfg.targetSales);
      el.btnNextStage.classList.add('hidden');
    }

    el.resSales.textContent = formatWon(state.sales);
    el.resOrders.textContent = `${state.ordersDone}그릇`;
    el.resCombo.textContent = `${state.maxCombo}콤보`;
    el.resBankBonus.textContent = `+${formatWon(bankEarned)} 적립금 획득! (총 보유 ${formatWon(save.bank)})`;
    el.resultModal.classList.remove('hidden');
  }

  // Rendering UI functions
  function updateHUD() {
    if (state.mode === 'endless') {
      el.hudStageBadge.textContent = 'ENDLESS';
      el.hudStageName.textContent = state.stageCfg.title;
      el.hudSalesText.textContent = formatWon(state.sales);
      const pct = Math.min(100, (state.sales / Math.max(50000, save.endlessBest || 50000)) * 100);
      el.hudSalesBar.style.width = `${pct}%`;
      el.hudTimeLabel.textContent = '영업 시간';
      el.hudTimeText.textContent = formatTime(state.elapsed);
    } else {
      el.hudStageBadge.textContent = `STAGE ${state.stageNum}`;
      el.hudStageName.textContent = state.stageCfg.title;
      el.hudSalesText.textContent = `${formatWon(state.sales)} / ${formatWon(state.stageCfg.targetSales)}`;
      const pct = Math.min(100, (state.sales / state.stageCfg.targetSales) * 100);
      el.hudSalesBar.style.width = `${pct}%`;
      el.hudTimeLabel.textContent = '남은 시간';
      el.hudTimeText.textContent = formatTime(state.timeLeft);
    }

    el.hudHearts.textContent = '❤️'.repeat(Math.max(0, state.hearts)) + '🖤'.repeat(Math.max(0, state.maxHearts - state.hearts));
    el.hudCombo.textContent = String(state.combo);
    el.hudOrders.textContent = String(state.ordersDone);

    if (state.fever) {
      el.hudFeverBar.style.width = `${Math.max(0, (state.feverTimer / 11) * 100)}%`;
      el.hudFeverLabel.textContent = `🔥 단골 피버 2배! (${Math.ceil(state.feverTimer)}초)`;
    } else {
      el.hudFeverBar.style.width = `${state.feverGauge}%`;
      el.hudFeverLabel.textContent = `단골 피버 ${Math.round(state.feverGauge)}%`;
    }

    el.btnMute.textContent = SFX.isMuted() ? '🔇' : '🔊';
  }

  function renderPlateUI() {
    const spice = DATA.SPICES.find((s) => s.id === state.plate.spice);
    if (spice) {
      el.plateSpiceTag.textContent = `${spice.name} 양념`;
      el.plateSpiceTag.classList.remove('empty');
      el.plateSpiceTag.style.background = spice.color;
    } else {
      el.plateSpiceTag.textContent = '양념 미선택';
      el.plateSpiceTag.classList.add('empty');
      el.plateSpiceTag.style.background = '';
    }

    const entries = Object.entries(state.plate.items).filter(([, q]) => q > 0);
    if (!entries.length) {
      el.plateItemChips.innerHTML = '<span class="chip-placeholder">재료를 담아주세요</span>';
    } else {
      el.plateItemChips.innerHTML = entries
        .map(([id, qty]) => {
          const ing = DATA.INGREDIENTS.find((i) => i.id === id);
          return `<span class="plate-chip">${ing.name}${qty > 1 ? `×${qty}` : ''}</span>`;
        })
        .join('');
    }

    const anyMatch = state.customers.some((c) => c && c.reaction !== 'happy' && plateMatchesOrder(c.order));
    el.btnServeAuto.classList.toggle('can-serve', anyMatch);
  }

  function renderPrepDeck() {
    // Spice buttons
    el.spiceRow.innerHTML = DATA.SPICES.map((sp) => {
      const allowed = isSpiceAllowed(sp.id);
      const active = state.plate.spice === sp.id;
      return `<button
        type="button"
        class="spice-btn spice-${sp.id} ${active ? 'active' : ''} ${allowed ? '' : 'locked'}"
        data-spice="${sp.id}"
      >
        ${RENDERER.spiceSVG(sp.id, 20)}
        <span>${sp.name}</span>
        ${allowed ? `<kbd>${sp.key}</kbd>` : '<span style="font-size:10px">🔒St.4</span>'}
      </button>`;
    }).join('');

    // Ingredient trays
    el.ingredientRow.innerHTML = DATA.INGREDIENTS.map((ing) => {
      const allowed = isIngredientAllowed(ing.id);
      const st = state.stock[ing.id] || { count: ing.maxStock, max: ing.maxStock, refilling: false, progress: 0 };
      const isEmpty = allowed && state.stageCfg.stockDrain && st.count <= 0;
      const isLow = allowed && state.stageCfg.stockDrain && st.count > 0 && st.count <= 2;
      const unlockText = ing.id === 'twigim' ? '🔒St.2' : ing.id === 'sundae' ? '🔒St.3' : '';

      let badgeText = state.stageCfg.stockDrain ? `${st.count}/${st.max}` : '∞';
      if (st.refilling) badgeText = '조리중';
      else if (isEmpty) badgeText = '보충!';

      return `<button
        type="button"
        class="ing-btn ${allowed ? '' : 'locked'} ${isLow ? 'low-stock' : ''} ${isEmpty ? 'empty-stock' : ''}"
        data-ing="${ing.id}"
      >
        <kbd class="ing-key">${ing.key}</kbd>
        <span class="ing-stock-badge">${allowed ? badgeText : unlockText}</span>
        <span class="ing-icon">${RENDERER.ingredientSVG(ing.id, 34)}</span>
        <span class="ing-name">${ing.name}</span>
        <span class="ing-sub">${st.refilling ? '지글지글...' : isEmpty ? '눌러서 보충' : ing.station}</span>
        ${st.refilling ? `<span class="refill-progress"><span class="refill-progress-fill" style="width:${Math.round(st.progress * 100)}%"></span></span>` : ''}
      </button>`;
    }).join('');
  }

  function renderCustomersUI() {
    const slots = state.customers.length;
    el.customerGrid.className = `customer-grid cols-${slots}`;

    el.customerGrid.innerHTML = state.customers
      .map((cust, idx) => {
        if (!cust) {
          return `<div class="customer-slot-empty"><span>🏮</span><span>손님 입장 대기중</span></div>`;
        }
        const ratio = Math.max(0, Math.min(1, cust.patience / cust.maxPatience));
        const spice = DATA.SPICES.find((s) => s.id === cust.order.spice);
        const isMatch = cust.reaction !== 'happy' && plateMatchesOrder(cust.order);
        const barColor = ratio > 0.55 ? '#22c55e' : ratio > 0.28 ? '#f59e0b' : '#ef4444';

        const chips = Object.entries(cust.order.items)
          .map(([id, qty]) => {
            const ing = DATA.INGREDIENTS.find((i) => i.id === id);
            return `<span class="order-chip">
              ${RENDERER.ingredientSVG(id, 18)}
              <span>${ing.name}</span>
              ${qty > 1 ? `<span class="qty-badge">×${qty}</span>` : ''}
            </span>`;
          })
          .join('');

        return `<button
          type="button"
          class="customer-card ${cust.template.vip ? 'vip' : ''} ${isMatch ? 'ready-match' : ''} ${cust.reaction === 'wrong' ? 'shake' : ''} ${cust.reaction === 'happy' ? 'happy' : ''}"
          data-slot="${idx}"
        >
          ${isMatch ? '<span class="serve-now-badge">서빙 가능!</span>' : ''}
          <div class="cust-head">
            <div class="cust-avatar">${RENDERER.customerAvatarSVG(cust.template, ratio, cust.reaction)}</div>
            <div class="cust-meta">
              <div class="cust-name-row">
                <span class="cust-name">${cust.template.name}</span>
                ${cust.template.vip ? '<span class="vip-tag">VIP</span>' : ''}
              </div>
              <div class="cust-line">${cust.line}</div>
            </div>
          </div>
          <div class="order-ticket">
            <div class="order-spice-row">
              <span class="spice-pill" style="background:${spice.badgeBg};color:${spice.badgeText}">
                ${RENDERER.spiceSVG(spice.id, 14)} ${spice.name}
              </span>
              <span class="order-price-hint">${formatWon(cust.basePrice)}</span>
            </div>
            <div class="order-items-list">${chips}</div>
          </div>
          <div class="patience-track">
            <div class="patience-fill" style="width:${(ratio * 100).toFixed(1)}%;background:${barColor}"></div>
          </div>
        </button>`;
      })
      .join('');
  }

  // Update patience bars smoothly every frame without rebuilding DOM
  function updatePatienceBarsOnly() {
    const cards = el.customerGrid.children;
    for (let i = 0; i < state.customers.length; i++) {
      const cust = state.customers[i];
      const card = cards[i];
      if (!cust || !card) continue;
      const bar = card.querySelector('.patience-fill');
      if (bar) {
        const ratio = Math.max(0, Math.min(1, cust.patience / cust.maxPatience));
        bar.style.width = `${(ratio * 100).toFixed(1)}%`;
        bar.style.backgroundColor = ratio > 0.55 ? '#22c55e' : ratio > 0.28 ? '#f59e0b' : '#ef4444';
      }
    }
  }

  function updateRefillBarsOnly() {
    const btns = el.ingredientRow.querySelectorAll('.ing-btn');
    btns.forEach((btn) => {
      const id = btn.dataset.ing;
      const st = state.stock[id];
      if (st && st.refilling) {
        const fill = btn.querySelector('.refill-progress-fill');
        if (fill) fill.style.width = `${Math.round(st.progress * 100)}%`;
      }
    });
  }

  // Title / Stage / Shop / Cert Modals
  function updateTitleStats() {
    const clearedCount = Object.keys(save.stageStars).length;
    const bestCampaign = Object.values(save.stageBest).reduce((m, v) => Math.max(m, v), 0);
    el.statCleared.textContent = `${clearedCount} / 10`;
    el.statBestSales.textContent = formatWon(Math.max(bestCampaign, save.endlessBest));
    el.statEndlessBest.textContent = formatWon(save.endlessBest);
    el.statBank.textContent = formatWon(save.bank);

    const nextStage = Math.min(DATA.STAGES.length, save.unlockedStage);
    el.btnPlayCampaign.textContent = `🔥 영업 시작하기 (Stage ${nextStage})`;
  }

  function openStageModal() {
    SFX.click();
    el.stageGrid.innerHTML = DATA.STAGES.map((st) => {
      const unlocked = st.id <= save.unlockedStage;
      const stars = save.stageStars[st.id] || 0;
      const best = save.stageBest[st.id] || 0;
      return `<button
        type="button"
        class="stage-item-btn"
        data-pick-stage="${st.id}"
        ${unlocked ? '' : 'disabled'}
      >
        <div class="stage-item-top">
          <span class="stage-item-num">STAGE ${st.id} ${unlocked ? '' : '🔒'}</span>
          <span class="stage-item-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        </div>
        <div class="stage-item-title">${st.title}</div>
        <div class="stage-item-meta">목표 ${formatWon(st.targetSales)} · ${st.duration}초${best ? ` · 최고 ${formatWon(best)}` : ''}</div>
      </button>`;
    }).join('');
    el.stageModal.classList.remove('hidden');
  }

  function openShopModal() {
    SFX.click();
    renderShopModal();
    el.shopModal.classList.remove('hidden');
  }

  function renderShopModal() {
    el.shopBankAmount.textContent = formatWon(save.bank);
    el.upgradeList.innerHTML = DATA.UPGRADES.map((up) => {
      const lvl = save.upgrades[up.id] || 0;
      const maxed = lvl >= up.maxLevel;
      const cost = maxed ? 0 : up.costs[lvl];
      const canBuy = !maxed && save.bank >= cost;
      const pips = Array.from({ length: up.maxLevel }, (_, i) => `<span class="pip ${i < lvl ? 'filled' : ''}"></span>`).join('');
      return `<div class="upgrade-card">
        <div class="upgrade-info">
          <h3>${up.name} <span style="color:#ffbe4f">Lv.${lvl}</span></h3>
          <p>${up.desc}</p>
          <div class="upgrade-pips">${pips}</div>
        </div>
        <button
          type="button"
          class="upgrade-buy-btn"
          data-buy-upgrade="${up.id}"
          ${canBuy ? '' : 'disabled'}
        >
          ${maxed ? 'MAX 완료' : formatWon(cost)}
        </button>
      </div>`;
    }).join('');
  }

  function buyUpgrade(upId) {
    const up = DATA.UPGRADES.find((u) => u.id === upId);
    if (!up) return;
    const lvl = save.upgrades[upId] || 0;
    if (lvl >= up.maxLevel) return;
    const cost = up.costs[lvl];
    if (save.bank < cost) return;
    save.bank -= cost;
    save.upgrades[upId] = lvl + 1;
    persistSave();
    SFX.upgrade();
    renderShopModal();
    updateTitleStats();
    showToast(`⚡ ${up.name} Lv.${lvl + 1} 강화 완료!`);
  }

  function getCertificatePayload() {
    if (state.lastResultPayload) {
      return {
        ...state.lastResultPayload,
        nickname: el.certNickname.value || save.nickname
      };
    }
    const bestCampaign = Object.values(save.stageBest).reduce((m, v) => Math.max(m, v), 0);
    const bestOverall = Math.max(bestCampaign, save.endlessBest, state.sales);
    return {
      nickname: el.certNickname.value || save.nickname,
      mode: save.endlessBest > bestCampaign ? 'endless' : 'campaign',
      stage: Math.max(1, save.unlockedStage),
      score: bestOverall,
      orders: Math.max(save.totalOrders, state.ordersDone),
      maxCombo: Math.max(save.bestCombo, state.maxCombo),
      spiceCounts: save.spiceCounts
    };
  }

  function openCertificateModal() {
    SFX.click();
    if (state.screen === 'playing') {
      state.screen = 'paused';
    }
    el.certNickname.value = save.nickname || '골목길 단골';
    CERT.renderToCanvas(el.certCanvas, getCertificatePayload());
    el.certModal.classList.remove('hidden');
  }

  function closeAllModals() {
    el.stageModal.classList.add('hidden');
    el.shopModal.classList.add('hidden');
    el.pauseModal.classList.add('hidden');
    el.resultModal.classList.add('hidden');
    el.certModal.classList.add('hidden');
  }

  function returnToTitle() {
    closeAllModals();
    endFever();
    state.screen = 'title';
    el.titleScreen.classList.remove('hidden');
    updateTitleStats();
  }

  // Main 60fps Game Loop
  let lastTs = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (state.screen === 'playing') {
      // Fever timer
      if (state.fever) {
        state.feverTimer -= dt;
        if (state.feverTimer <= 0) {
          endFever();
        }
      }

      // Stage clock
      if (state.mode === 'campaign') {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          const cleared = state.sales >= state.stageCfg.targetSales;
          finishSession(cleared, 'time');
        }
      } else {
        state.elapsed += dt;
      }

      // Refill timers
      let refillFinished = false;
      const burnerMult = getBurnerSpeedMult();
      for (const ing of DATA.INGREDIENTS) {
        const st = state.stock[ing.id];
        if (st && st.refilling) {
          st.progress += (dt * 1000 * burnerMult) / ing.refillMs;
          if (st.progress >= 1) {
            st.count = st.max;
            st.refilling = false;
            st.progress = 0;
            refillFinished = true;
          }
        }
      }
      if (refillFinished) {
        renderPrepDeck();
      } else {
        updateRefillBarsOnly();
      }

      // Customer spawn
      state.spawnCooldown -= dt;
      if (state.spawnCooldown <= 0) {
        const activeCount = state.customers.filter(Boolean).length;
        if (activeCount < state.customers.length) {
          spawnCustomer();
          state.spawnCooldown = state.stageCfg.spawnInterval * (0.85 + Math.random() * 0.3);
        } else {
          state.spawnCooldown = 0.8;
        }
      }

      // Update customers patience & reactions
      let needsCustomerRedraw = false;
      for (let i = 0; i < state.customers.length; i++) {
        const cust = state.customers[i];
        if (!cust) continue;

        if (cust.reaction) {
          cust.reactionTimer -= dt;
          if (cust.reactionTimer <= 0) {
            if (cust.reaction === 'happy') {
              state.customers[i] = null;
              needsCustomerRedraw = true;
              continue;
            } else {
              cust.reaction = null;
              needsCustomerRedraw = true;
            }
          }
        }

        if (cust.reaction !== 'happy' && !state.fever) {
          cust.patience -= dt;
          if (cust.patience <= 0) {
            // Customer leaves angry
            state.customers[i] = null;
            state.combo = 0;
            state.hearts -= 1;
            SFX.angry();
            plateVisual.addFloat('손님 이탈! -❤️', '#ff6b6b');
            showToast(`${cust.template.name}님이 기다리다 떠났어요!`);
            needsCustomerRedraw = true;
            if (state.hearts <= 0) {
              finishSession(false, 'hearts');
              break;
            }
          }
        }
      }

      if (state.screen === 'playing') {
        if (needsCustomerRedraw) {
          renderCustomersUI();
          renderPlateUI();
        } else {
          updatePatienceBarsOnly();
        }
        updateHUD();
      }
    }

    // Render live canvas counter at all times
    plateVisual.render(dt, state);
    requestAnimationFrame(tick);
  }

  // Event Listeners
  el.spiceRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-spice]');
    if (!btn) return;
    selectSpice(btn.dataset.spice);
  });

  el.ingredientRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ing]');
    if (!btn) return;
    addIngredient(btn.dataset.ing);
  });

  el.customerGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-slot]');
    if (!card) return;
    serveSlot(Number(card.dataset.slot));
  });

  el.btnClearPlate.addEventListener('click', () => clearPlate(false));
  el.btnRefillAll.addEventListener('click', refillAllNeeded);
  el.btnServeAuto.addEventListener('click', serveAutoMatch);

  el.btnMute.addEventListener('click', () => {
    save.muted = !SFX.isMuted();
    SFX.setMuted(save.muted);
    persistSave();
    updateHUD();
    showToast(save.muted ? '🔇 효과음 꺼짐' : '🔊 효과음 켜짐');
  });

  el.btnPause.addEventListener('click', () => {
    if (state.screen === 'playing') {
      state.screen = 'paused';
      el.pauseModal.classList.remove('hidden');
      SFX.click();
    } else if (state.screen === 'paused') {
      state.screen = 'playing';
      el.pauseModal.classList.add('hidden');
      SFX.click();
    }
  });

  el.btnHome.addEventListener('click', () => {
    SFX.click();
    returnToTitle();
  });

  el.btnCertHud.addEventListener('click', openCertificateModal);

  // Title screen buttons
  el.btnPlayCampaign.addEventListener('click', () => {
    startCampaignStage(Math.min(DATA.STAGES.length, save.unlockedStage));
  });
  el.btnOpenStages.addEventListener('click', openStageModal);
  el.btnPlayEndless.addEventListener('click', startEndlessMode);
  el.btnOpenShop.addEventListener('click', openShopModal);
  el.btnOpenCertTitle.addEventListener('click', openCertificateModal);

  // Stage modal
  el.stageGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-stage]');
    if (!btn || btn.disabled) return;
    startCampaignStage(Number(btn.dataset.pickStage));
  });
  el.btnStageEndless.addEventListener('click', startEndlessMode);

  // Shop modal
  el.upgradeList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-buy-upgrade]');
    if (!btn || btn.disabled) return;
    buyUpgrade(btn.dataset.buyUpgrade);
  });

  // Pause modal
  el.btnResume.addEventListener('click', () => {
    el.pauseModal.classList.add('hidden');
    state.screen = 'playing';
    SFX.click();
  });
  el.btnRestartStage.addEventListener('click', () => {
    if (state.mode === 'endless') startEndlessMode();
    else startCampaignStage(state.stageNum);
  });
  el.btnPauseHome.addEventListener('click', returnToTitle);

  // Result modal
  el.btnNextStage.addEventListener('click', () => {
    startCampaignStage(Math.min(DATA.STAGES.length, state.stageNum + 1));
  });
  el.btnRetryStage.addEventListener('click', () => {
    if (state.mode === 'endless') startEndlessMode();
    else startCampaignStage(state.stageNum);
  });
  el.btnResultShop.addEventListener('click', openShopModal);
  el.btnResultCert.addEventListener('click', openCertificateModal);
  el.btnResultHome.addEventListener('click', returnToTitle);

  // Certificate modal
  el.certNickname.addEventListener('input', () => {
    save.nickname = el.certNickname.value.trim() || '골목길 단골';
    persistSave();
    CERT.renderToCanvas(el.certCanvas, getCertificatePayload());
  });

  el.btnDownloadCert.addEventListener('click', () => {
    const payload = getCertificatePayload();
    CERT.renderToCanvas(el.certCanvas, payload);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    CERT.downloadPNG(el.certCanvas, `tteokbokki-certificate-${stamp}.png`);
    SFX.stageClear();
    showToast('💾 1080×1350 분식집 단골 인증서 PNG가 저장되었습니다!');
  });

  // Generic modal close buttons
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close]');
    if (!closeBtn) return;
    const modalId = closeBtn.dataset.close;
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('hidden');
    if (modalId === 'certModal' && state.screen === 'paused' && el.titleScreen.classList.contains('hidden')) {
      state.screen = 'playing';
    }
    SFX.click();
  });

  // Keyboard Controls
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }
    const k = e.key.toLowerCase();

    if (k === 'm') {
      el.btnMute.click();
      return;
    }

    if (k === 'p' || k === 'escape') {
      if (!el.certModal.classList.contains('hidden')) {
        el.certModal.classList.add('hidden');
        if (state.screen === 'paused' && el.titleScreen.classList.contains('hidden')) state.screen = 'playing';
        return;
      }
      if (state.screen === 'playing' || state.screen === 'paused') {
        el.btnPause.click();
      }
      return;
    }

    if (state.screen !== 'playing') return;

    if (k === 'q') selectSpice('mild');
    else if (k === 'w') selectSpice('medium');
    else if (k === 'e') selectSpice('lava');
    else if (k === '1') addIngredient('tteok');
    else if (k === '2') addIngredient('eomuk');
    else if (k === '3') addIngredient('egg');
    else if (k === '4') addIngredient('twigim');
    else if (k === '5') addIngredient('sundae');
    else if (k === 'c' || k === 'backspace') {
      e.preventDefault();
      clearPlate(false);
    } else if (k === 'r') {
      refillAllNeeded();
    } else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      serveAutoMatch();
    } else if (k === 'a') serveSlot(0);
    else if (k === 's') serveSlot(1);
    else if (k === 'd') serveSlot(2);
    else if (k === 'f') serveSlot(3);
  });

  // Boot
  initStock(DATA.STAGES[0]);
  renderPrepDeck();
  renderPlateUI();
  updateTitleStats();
  updateHUD();
  requestAnimationFrame(tick);
})();
