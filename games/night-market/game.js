/* Core Simulation, Stage 1~10 Campaign, Endless Mode, Persistence & UI Controller */
(() => {
  'use strict';

  const SAVE_KEY = 'night_market_tycoon_v1';
  const { FOODS, SAUCES } = window.NightArt;
  const SOUND = window.NightSound;

  const STAGES = [
    { id: 1,  name: '첫 야시장 개장',       foods: ['chicken'],                    sauces: ['soy', 'spicy'],                         goal: 4,  duration: 55, maxCust: 2, patience: 26, doubleRate: 0,    rushAt: 0,    heatCool: 2.3 },
    { id: 2,  name: '쫄깃 염통 개시',       foods: ['chicken', 'heart'],           sauces: ['soy', 'spicy', 'garlic'],               goal: 5,  duration: 60, maxCust: 2, patience: 25, doubleRate: 0,    rushAt: 0,    heatCool: 2.5 },
    { id: 3,  name: '타코야키 철판 가동',   foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 6,  duration: 65, maxCust: 2, patience: 24, doubleRate: 0,    rushAt: 0.35, heatCool: 2.7 },
    { id: 4,  name: '금요일 밤 골목',       foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 7,  duration: 68, maxCust: 3, patience: 23, doubleRate: 0.18, rushAt: 0.38, heatCool: 2.9 },
    { id: 5,  name: '더블 소스 단골 등장',  foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 8,  duration: 72, maxCust: 3, patience: 22, doubleRate: 0.36, rushAt: 0.40, heatCool: 3.1 },
    { id: 6,  name: '토요일 야시장 피크',   foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 9,  duration: 75, maxCust: 3, patience: 21, doubleRate: 0.45, rushAt: 0.42, heatCool: 3.3 },
    { id: 7,  name: '불쇼 퍼포먼스 데이',   foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 10, duration: 78, maxCust: 3, patience: 20, doubleRate: 0.52, rushAt: 0.45, heatCool: 3.5 },
    { id: 8,  name: '야식 먹방러 러시',     foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 11, duration: 80, maxCust: 3, patience: 19, doubleRate: 0.60, rushAt: 0.48, heatCool: 3.7 },
    { id: 9,  name: '장마 그친 불금 대란',  foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 12, duration: 82, maxCust: 3, patience: 18, doubleRate: 0.68, rushAt: 0.50, heatCool: 3.9 },
    { id: 10, name: '전설의 불쇼 결승전',   foods: ['chicken', 'heart', 'tako'],   sauces: ['soy', 'spicy', 'garlic', 'cheese'],     goal: 14, duration: 88, maxCust: 3, patience: 17.5, doubleRate: 0.76, rushAt: 0.52, heatCool: 4.1 }
  ];

  const UPGRADES = [
    { id: 'fan',    name: '황금 부채',       desc: '숯불이 천천히 식고 부채질 화력이 더 잘 오릅니다.', costs: [4000, 9000, 16000] },
    { id: 'pan',    name: '논스틱 무쇠철판', desc: '황금 뒤집기 구간이 넓어지고 타기까지 여유가 늘어납니다.', costs: [4500, 10000, 18000] },
    { id: 'sauce',  name: '특제 대용량 소스통', desc: '모든 메뉴 판매 수익과 팁이 +15%씩 증가합니다.', costs: [5000, 11000, 20000] },
    { id: 'burner', name: '터보 불쇼 버너',   desc: '불쇼 게이지가 더 빨리 차고 지속 시간이 길어집니다.', costs: [5500, 12000, 22000] }
  ];

  function defaultSave() {
    return {
      unlocked: 1,
      stars: {},
      bestScores: {},
      totalCoins: 0,
      spentCoins: 0,
      totalServed: 0,
      bestCombo: 0,
      fireShows: 0,
      endlessBest: { score: 0, served: 0, wave: 0, timeSec: 0 },
      upgrades: { fan: 0, pan: 0, sauce: 0, burner: 0 },
      muted: false
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const base = defaultSave();
      return {
        ...base,
        ...parsed,
        stars: { ...base.stars, ...(parsed.stars || {}) },
        bestScores: { ...base.bestScores, ...(parsed.bestScores || {}) },
        endlessBest: { ...base.endlessBest, ...(parsed.endlessBest || {}) },
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) }
      };
    } catch {
      return defaultSave();
    }
  }

  let save = loadSave();

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore private browsing storage quota errors
    }
  }

  function getTotalStars() {
    let s = 0;
    for (let i = 1; i <= 10; i++) s += Number(save.stars[i] || 0);
    return s;
  }

  function getWalletCoins() {
    return Math.max(0, (save.totalCoins || 0) - (save.spentCoins || 0));
  }

  function getHighestClearedStage() {
    let hi = 0;
    for (let i = 1; i <= 10; i++) {
      if ((save.stars[i] || 0) > 0) hi = i;
    }
    return hi;
  }

  function getRankTitle() {
    const stars = getTotalStars();
    const hi = getHighestClearedStage();
    if (stars >= 26 || (hi >= 10 && stars >= 22)) return '전설의 야시장 미식 명장';
    if (stars >= 18 || hi >= 8) return '황금 숯불 불쇼 마스터';
    if (stars >= 10 || hi >= 5) return '골목 인기 직화 셰프';
    if (stars >= 4 || hi >= 2) return '야시장 숯불 숙련가';
    return '야시장 새내기 셰프';
  }

  // DOM References
  const $ = id => document.getElementById(id);
  const el = {
    canvas: $('scene'),
    stageWrap: $('stageWrap'),
    totalCoins: $('totalCoins'),
    totalStars: $('totalStars'),
    btnUpgrades: $('btnUpgrades'),
    btnCert: $('btnCert'),
    btnSound: $('btnSound'),
    soundOnIcon: $('soundOnIcon'),
    soundOffIcon: $('soundOffIcon'),
    btnHelp: $('btnHelp'),
    btnPause: $('btnPause'),
    homeOverlay: $('homeOverlay'),
    homeStageLabel: $('homeStageLabel'),
    btnPlay: $('btnPlay'),
    btnStages: $('btnStages'),
    btnEndless: $('btnEndless'),
    btnHomeCert: $('btnHomeCert'),
    hud: $('hud'),
    hudStage: $('hudStage'),
    hudGoal: $('hudGoal'),
    hudHearts: $('hudHearts'),
    hudCombo: $('hudCombo'),
    hudScore: $('hudScore'),
    hudTimer: $('hudTimer'),
    timeBar: $('timeBar'),
    rushTag: $('rushTag'),
    rushBanner: $('rushBanner'),
    fireBanner: $('fireBanner'),
    toast: $('toast'),
    controls: $('controls'),
    heatStatus: $('heatStatus'),
    heatFill: $('heatFill'),
    btnFan: $('btnFan'),
    btnCool: $('btnCool'),
    btnFireShow: $('btnFireShow'),
    fireFill: $('fireFill'),
    fireLabel: $('fireLabel'),
    slotBtns: [$('slotBtn0'), $('slotBtn1'), $('slotBtn2')],
    foodBtns: {
      chicken: $('btnFoodChicken'),
      heart: $('btnFoodHeart'),
      tako: $('btnFoodTako')
    },
    sauceBtns: {
      soy: $('btnSauce0'),
      spicy: $('btnSauce1'),
      garlic: $('btnSauce2'),
      cheese: $('btnSauce3')
    },
    modal: $('modal'),
    modalBody: $('modalBody')
  };

  const ctx = el.canvas.getContext('2d');
  let cw = 600, ch = 360, dpr = 1;
  let toastTimer = null;
  let nextCustId = 1;

  // Live Game State
  const state = {
    mode: 'home', // 'home' | 'stage' | 'endless'
    paused: false,
    stageCfg: STAGES[0],
    timeLeft: 55,
    elapsed: 0,
    score: 0,
    served: 0,
    perfectFlips: 0,
    totalFlips: 0,
    combo: 0,
    maxComboRun: 0,
    hearts: 3,
    wave: 1,
    heat: 58,
    fireCharge: 0, // 0..100
    fireShowTimer: 0,
    fireShowsRun: 0,
    isRush: false,
    rushTriggered: false,
    rushTimer: 0,
    flipMin: 0.58,
    flipMax: 0.88,
    slots: [null, null, null],
    selectedSlot: -1,
    customers: [],
    spawnCooldown: 0.6,
    particles: [],
    fanAnim: 0,
    burnFlash: 0,
    demoCustomers: [
      { id: 1, avatar: 0, food: 'chicken', sauces: ['soy'], patience: 10, maxPatience: 10 },
      { id: 2, avatar: 2, food: 'tako', sauces: ['garlic', 'cheese'], patience: 10, maxPatience: 10 }
    ],
    demoSlots: [
      { food: 'chicken', phase: 'side2', progress: 0.72, sauces: ['soy'], overcook: 0, flipAnim: 0 },
      { food: 'heart',   phase: 'ready', progress: 1, sauces: ['spicy'], overcook: 0, flipAnim: 0 },
      { food: 'tako',    phase: 'ready', progress: 1, sauces: ['garlic', 'cheese'], overcook: 0, flipAnim: 0 }
    ]
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1550);
  }

  function resizeCanvas() {
    const rect = el.stageWrap.getBoundingClientRect();
    cw = Math.max(300, Math.floor(rect.width));
    ch = Math.max(200, Math.floor(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    el.canvas.width = Math.floor(cw * dpr);
    el.canvas.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnParticles(kind, x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        kind,
        x: x + (Math.random() - 0.5) * (opts.spreadX || 24),
        y: y + (Math.random() - 0.5) * (opts.spreadY || 12),
        vx: (Math.random() - 0.5) * (opts.vx || 55),
        vy: -(opts.vyMin || 35) - Math.random() * (opts.vyRand || 55),
        size: (opts.size || 4) + Math.random() * 2.5,
        color: opts.color || '#ffd166',
        life: opts.life || 0.75,
        maxLife: opts.life || 0.75,
        text: opts.text || ''
      });
    }
  }

  function spawnPopup(text, x, y, color = '#ffd166', size = 16) {
    state.particles.push({
      kind: 'text',
      x, y,
      vx: 0,
      vy: -42,
      size,
      color,
      life: 0.95,
      maxLife: 0.95,
      text
    });
  }

  function updateHeader() {
    el.totalCoins.textContent = getWalletCoins().toLocaleString('ko-KR');
    el.totalStars.textContent = `${getTotalStars()}/30`;
    const nextStageNum = Math.min(10, save.unlocked);
    const cfg = STAGES[nextStageNum - 1];
    el.homeStageLabel.textContent = `STAGE ${cfg.id} · ${cfg.name}`;

    SOUND.setMuted(save.muted);
    el.soundOnIcon.hidden = !!save.muted;
    el.soundOffIcon.hidden = !save.muted;
    el.btnSound.setAttribute('aria-label', save.muted ? '소리 켜기' : '소리 끄기');
  }

  function refreshFlipWindow() {
    const panLvl = save.upgrades.pan || 0;
    state.flipMin = Math.max(0.44, 0.58 - panLvl * 0.045);
    state.flipMax = Math.min(0.95, 0.88 + panLvl * 0.02);
  }

  function enterHome() {
    state.mode = 'home';
    state.paused = false;
    state.isRush = false;
    state.fireShowTimer = 0;
    state.heat = 60;
    state.particles = [];
    el.homeOverlay.hidden = false;
    el.hud.hidden = true;
    el.controls.hidden = true;
    el.btnPause.hidden = true;
    el.rushBanner.hidden = true;
    el.fireBanner.hidden = true;
    updateHeader();
    resizeCanvas();
  }

  function startRun(mode, stageId = 1) {
    if (el.modal.open) el.modal.close();
    SOUND.init();
    SOUND.click();

    refreshFlipWindow();
    state.mode = mode;
    state.paused = false;
    state.stageCfg = mode === 'stage' ? STAGES[Math.max(0, Math.min(9, stageId - 1))] : {
      id: 0,
      name: '무한 야시장 영업',
      foods: ['chicken', 'heart', 'tako'],
      sauces: ['soy', 'spicy', 'garlic', 'cheese'],
      goal: 9999,
      duration: 9999,
      maxCust: 3,
      patience: 22,
      doubleRate: 0.25,
      rushAt: 0,
      heatCool: 2.8
    };

    state.timeLeft = state.stageCfg.duration;
    state.elapsed = 0;
    state.score = 0;
    state.served = 0;
    state.perfectFlips = 0;
    state.totalFlips = 0;
    state.combo = 0;
    state.maxComboRun = 0;
    state.hearts = 3;
    state.wave = 1;
    state.heat = 58;
    state.fireCharge = 0;
    state.fireShowTimer = 0;
    state.fireShowsRun = 0;
    state.isRush = false;
    state.rushTriggered = false;
    state.rushTimer = 0;
    state.slots = [null, null, null];
    state.selectedSlot = -1;
    state.customers = [];
    state.particles = [];
    state.fanAnim = 0;
    state.burnFlash = 0;
    state.spawnCooldown = 0.25;

    el.homeOverlay.hidden = true;
    el.hud.hidden = false;
    el.controls.hidden = false;
    el.btnPause.hidden = false;
    el.rushBanner.hidden = true;
    el.fireBanner.hidden = true;
    el.rushTag.hidden = true;

    updateMenuLocks();
    resizeCanvas();
    spawnCustomer();
    syncControlsUI();
    showToast(mode === 'stage'
      ? `STAGE ${state.stageCfg.id}: ${state.stageCfg.name} 영업 시작!`
      : '무한 야시장 영업 개시! 손님을 놓치지 마세요!');
  }

  function updateMenuLocks() {
    const allowedFoods = state.stageCfg.foods;
    Object.keys(el.foodBtns).forEach(fid => {
      const unlocked = allowedFoods.includes(fid);
      el.foodBtns[fid].disabled = !unlocked;
    });
    const allowedSauces = state.stageCfg.sauces;
    Object.keys(el.sauceBtns).forEach(sid => {
      const unlocked = allowedSauces.includes(sid);
      el.sauceBtns[sid].disabled = !unlocked;
    });
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function spawnCustomer() {
    const maxC = state.isRush ? 3 : state.stageCfg.maxCust;
    if (state.customers.length >= maxC) return;

    const food = pickRandom(state.stageCfg.foods);
    const pool = [...state.stageCfg.sauces];
    const s1 = pickRandom(pool);
    const sauces = [s1];

    const dblChance = state.mode === 'endless'
      ? Math.min(0.75, 0.15 + (state.wave - 1) * 0.12)
      : state.stageCfg.doubleRate;

    if (pool.length >= 2 && Math.random() < dblChance) {
      const rest = pool.filter(x => x !== s1);
      sauces.push(pickRandom(rest));
    }

    const basePat = state.mode === 'endless'
      ? Math.max(14.5, 23 - (state.wave - 1) * 0.9)
      : state.stageCfg.patience;

    const pat = state.isRush ? basePat * 0.88 : basePat;
    const isVip = state.isRush && Math.random() < 0.4;

    state.customers.push({
      id: nextCustId++,
      avatar: Math.floor(Math.random() * 5),
      food,
      sauces,
      patience: pat,
      maxPatience: pat,
      isVip
    });
  }

  function dropFood(foodId) {
    if (state.mode === 'home' || state.paused) return;
    if (!state.stageCfg.foods.includes(foodId)) return;

    // Prefer slot 2 (cast-iron pan) for takoyaki if empty, else first empty slot
    let idx = -1;
    if (foodId === 'tako' && !state.slots[2]) idx = 2;
    else idx = state.slots.findIndex(s => !s);

    if (idx === -1) {
      showToast('그릴 3칸이 가득 찼습니다!');
      SOUND.click();
      return;
    }

    state.slots[idx] = {
      food: foodId,
      phase: 'side1',
      progress: 0,
      overcook: 0,
      sauces: [],
      perfectFlip: false,
      goldenHeatTicks: 0,
      totalTicks: 0,
      flipAnim: 0
    };
    state.selectedSlot = idx;
    SOUND.sizzle();

    const r = window.NightArt.slotRects[idx];
    if (r) {
      spawnParticles('smoke', r.x + r.w / 2, r.y + r.h * 0.45, 6, { color: 'rgba(255,244,225,0.55)', size: 6 });
    }
    syncControlsUI();
  }

  function interactSlot(idx) {
    if (state.mode === 'home' || state.paused) return;
    const slot = state.slots[idx];
    const r = window.NightArt.slotRects[idx];
    const cx = r ? r.x + r.w / 2 : cw * 0.5;
    const cy = r ? r.y + r.h * 0.4 : ch * 0.72;

    if (!slot) {
      // Helpful quick-drop: if there's a waiting customer whose food is not on grill yet, or first customer's food, drop it!
      if (state.customers.length > 0) {
        const needed = state.customers.find(c => !state.slots.some(s => s && s.food === c.food)) || state.customers[0];
        if (needed && state.stageCfg.foods.includes(needed.food)) {
          state.slots[idx] = {
            food: needed.food,
            phase: 'side1',
            progress: 0,
            overcook: 0,
            sauces: [],
            perfectFlip: false,
            goldenHeatTicks: 0,
            totalTicks: 0,
            flipAnim: 0
          };
          state.selectedSlot = idx;
          SOUND.sizzle();
          spawnParticles('smoke', cx, cy, 6, { color: 'rgba(255,244,225,0.55)', size: 6 });
          syncControlsUI();
          return;
        }
      }
      showToast('아래 메뉴 버튼으로 재료를 올려주세요!');
      return;
    }

    state.selectedSlot = idx;

    if (slot.phase === 'burnt') {
      state.slots[idx] = null;
      SOUND.click();
      spawnParticles('smoke', cx, cy, 8, { color: 'rgba(90,80,95,0.6)', size: 7 });
      showToast('탄 재료를 폐기했습니다.');
      syncControlsUI();
      return;
    }

    if (slot.phase === 'side1') {
      if (slot.progress < 0.22) {
        showToast('조금 더 노릇하게 익혀서 뒤집으세요!');
        return;
      }
      const isPerfect = slot.progress >= state.flipMin && slot.progress <= state.flipMax;
      slot.phase = 'side2';
      slot.progress = 0;
      slot.flipAnim = 1.0;
      slot.perfectFlip = isPerfect;
      state.totalFlips++;
      SOUND.flip(isPerfect);

      const burnerLvl = save.upgrades.burner || 0;
      if (isPerfect) {
        state.perfectFlips++;
        addFireCharge(26 + burnerLvl * 6);
        spawnParticles('spark', cx, cy, 12, { color: '#ffd166', size: 3.5, vyMin: 55 });
        spawnPopup('PERFECT 뒤집기!', cx, cy - 16, '#ffd166', 15);
      } else {
        addFireCharge(11 + burnerLvl * 3);
        spawnParticles('spark', cx, cy, 5, { color: '#ff9f43', size: 2.5 });
        spawnPopup('GOOD!', cx, cy - 14, '#ffe5b4', 13);
      }
      syncControlsUI();
      return;
    }

    if (slot.phase === 'side2') {
      showToast('뒷면 마무리 중! 다 익으면 소스를 바르세요.');
      return;
    }

    if (slot.phase === 'ready') {
      showToast(`${FOODS[slot.food].name} 선택됨 · 아래 소스 4종을 발라주세요!`);
      SOUND.click();
      syncControlsUI();
    }
  }

  function addFireCharge(amount) {
    if (state.fireShowTimer > 0) return;
    state.fireCharge = Math.min(100, state.fireCharge + amount);
  }

  function isSubset(sub, full) {
    if (sub.length > full.length) return false;
    return sub.every(x => full.includes(x));
  }

  function isExactSet(a, b) {
    return a.length === b.length && a.every(x => b.includes(x));
  }

  function applySauce(sauceId) {
    if (state.mode === 'home' || state.paused) return;
    if (!state.stageCfg.sauces.includes(sauceId)) return;

    // Pick best ready slot:
    // 1. Selected slot if ready & doesn't already have this sauce
    // 2. Any ready slot that matches a waiting customer needing this sauce
    // 3. Any ready slot that doesn't already have this sauce
    let idx = -1;
    const sel = state.selectedSlot >= 0 ? state.slots[state.selectedSlot] : null;
    if (sel && sel.phase === 'ready' && !sel.sauces.includes(sauceId)) {
      idx = state.selectedSlot;
    } else {
      idx = state.slots.findIndex(s =>
        s && s.phase === 'ready' && !s.sauces.includes(sauceId) &&
        state.customers.some(c => c.food === s.food && isSubset([...s.sauces, sauceId], c.sauces))
      );
      if (idx === -1) {
        idx = state.slots.findIndex(s => s && s.phase === 'ready' && !s.sauces.includes(sauceId));
      }
    }

    if (idx === -1) {
      showToast('다 구워진(초록색) 메뉴가 있을 때 소스를 바르세요!');
      return;
    }

    const slot = state.slots[idx];
    const r = window.NightArt.slotRects[idx];
    const cx = r ? r.x + r.w / 2 : cw * 0.5;
    const cy = r ? r.y + r.h * 0.45 : ch * 0.72;

    slot.sauces.push(sauceId);
    slot.overcook = Math.max(0, slot.overcook - 0.35);
    state.selectedSlot = idx;
    SOUND.sauce();
    spawnParticles('spark', cx, cy, 8, { color: SAUCES[sauceId].hi, size: 3 });

    // Check exact customer match first (prioritize lowest patience matching customer!)
    let bestCustIdx = -1;
    let lowestPat = Infinity;
    state.customers.forEach((c, ci) => {
      if (c.food === slot.food && isExactSet(slot.sauces, c.sauces)) {
        if (c.patience < lowestPat) {
          lowestPat = c.patience;
          bestCustIdx = ci;
        }
      }
    });

    if (bestCustIdx !== -1) {
      serveOrder(idx, bestCustIdx);
      return;
    }

    // Check if it is still a valid partial match for any waiting customer
    const stillValid = state.customers.some(c => c.food === slot.food && isSubset(slot.sauces, c.sauces));
    if (stillValid) {
      spawnPopup(`${SAUCES[sauceId].short} OK!`, cx, cy - 18, '#8df5c3', 13);
      showToast('다음 소스도 발라 완성하세요!');
    } else {
      // Mismatched sauce combo: clear politely with feedback
      state.slots[idx] = null;
      state.combo = 0;
      SOUND.burn();
      spawnPopup('주문과 다른 소스!', cx, cy - 16, '#ff7b89', 14);
      showToast('주문표의 소스를 확인해 주세요!');
    }
    syncControlsUI();
  }

  function serveOrder(slotIdx, custIdx) {
    const slot = state.slots[slotIdx];
    const cust = state.customers[custIdx];
    const r = window.NightArt.slotRects[slotIdx];
    const cx = r ? r.x + r.w / 2 : cw * 0.5;
    const cy = r ? r.y + r.h * 0.4 : ch * 0.7;

    state.combo++;
    if (state.combo > state.maxComboRun) state.maxComboRun = state.combo;
    if (state.combo > save.bestCombo) save.bestCombo = state.combo;

    const food = FOODS[slot.food];
    const sauceLvl = save.upgrades.sauce || 0;
    const goldenRatio = slot.totalTicks > 0 ? slot.goldenHeatTicks / slot.totalTicks : 0.5;
    let payout = food.basePrice;
    if (slot.sauces.length >= 2) payout += 500;
    if (slot.perfectFlip) payout += 450;
    if (goldenRatio >= 0.5) payout += 250;
    if (cust.isVip) payout += 400;
    payout += Math.min(8, state.combo - 1) * 180;
    payout = Math.round(payout * (1 + sauceLvl * 0.15));
    if (state.isRush) payout = Math.round(payout * 1.5);
    if (state.fireShowTimer > 0) payout *= 2;

    state.score += payout;
    state.served++;
    save.totalCoins += payout;
    save.totalServed++;
    persist();

    const burnerLvl = save.upgrades.burner || 0;
    addFireCharge(14 + burnerLvl * 4);

    state.slots[slotIdx] = null;
    state.customers.splice(custIdx, 1);
    if (state.selectedSlot === slotIdx) {
      state.selectedSlot = state.slots.findIndex(s => s && s.phase === 'ready');
    }

    SOUND.serve(state.combo);
    spawnParticles('spark', cx, cy, 16, { color: '#ffd166', size: 4, vyMin: 70 });
    spawnPopup(`+₩${payout.toLocaleString('ko-KR')}`, cx, cy - 22, '#ffd166', 17);
    if (state.combo >= 2) {
      spawnPopup(`${state.combo} 콤보!`, cx, cy - 44, '#8df5c3', 13);
    }

    updateHeader();
    syncControlsUI();

    // Check Stage Clear or Endless Wave Up
    if (state.mode === 'stage' && state.served >= state.stageCfg.goal) {
      finishStage(true);
      return;
    }

    if (state.mode === 'endless') {
      const newWave = Math.floor(state.served / 5) + 1;
      if (newWave > state.wave) {
        state.wave = newWave;
        if (state.wave % 2 === 0) {
          triggerRush(14);
        } else {
          showToast(`WAVE ${state.wave} 돌입! 손님이 더 빨라집니다!`);
        }
      }
    }

    // Spawn replacement customer quickly if counter is empty
    if (state.customers.length === 0) {
      state.spawnCooldown = 0.35;
    }
  }

  function fanHeat() {
    if (state.mode === 'home' || state.paused) return;
    const fanLvl = save.upgrades.fan || 0;
    state.heat = Math.min(100, state.heat + 18 + fanLvl * 3);
    state.fanAnim = 1.0;
    SOUND.fan();
    spawnParticles('spark', cw * 0.5, ch * 0.85, 14, { spreadX: cw * 0.55, color: '#ff8c2b', size: 3.2, vyMin: 55 });
    syncControlsUI();
  }

  function coolHeat() {
    if (state.mode === 'home' || state.paused) return;
    state.heat = Math.max(8, state.heat - 23);
    SOUND.cool();
    spawnParticles('steam', cw * 0.5, ch * 0.8, 12, { spreadX: cw * 0.55, color: 'rgba(220,242,255,0.65)', size: 8, vyMin: 40 });
    syncControlsUI();
  }

  function triggerFireShow() {
    if (state.mode === 'home' || state.paused) return;
    if (state.fireCharge < 100 || state.fireShowTimer > 0) return;
    const burnerLvl = save.upgrades.burner || 0;
    state.fireCharge = 0;
    state.fireShowTimer = 6.2 + burnerLvl * 1.1;
    state.fireShowsRun++;
    save.fireShows++;
    persist();
    SOUND.fireShow();
    el.fireBanner.hidden = false;
    spawnParticles('spark', cw * 0.5, ch * 0.72, 30, { spreadX: cw * 0.7, color: '#ffbe0b', size: 4.5, vyMin: 90 });
    spawnPopup('불쇼 발동!!', cw * 0.5, ch * 0.42, '#ffbe0b', 24);
    syncControlsUI();
  }

  function triggerRush(durationSec = 18) {
    state.isRush = true;
    state.rushTriggered = true;
    state.rushTimer = durationSec;
    el.rushTag.hidden = false;
    el.rushBanner.hidden = false;
    SOUND.rush();
    spawnPopup('주말 인파 러시!', cw * 0.5, ch * 0.36, '#ff6b6b', 22);
    setTimeout(() => { el.rushBanner.hidden = true; }, 2600);
    // Immediately queue up extra customer
    spawnCustomer();
  }

  function finishStage(cleared) {
    state.paused = true;
    const cfg = state.stageCfg;
    let stars = 0;
    let timeBonus = 0;

    if (cleared) {
      timeBonus = Math.round(Math.max(0, state.timeLeft) * 120);
      state.score += timeBonus;
      save.totalCoins += timeBonus;

      stars = 1;
      if (state.score >= cfg.goal * 2200) stars = 2;
      if (state.score >= cfg.goal * 2900) stars = 3;

      save.stars[cfg.id] = Math.max(save.stars[cfg.id] || 0, stars);
      save.bestScores[cfg.id] = Math.max(save.bestScores[cfg.id] || 0, state.score);
      if (cfg.id >= save.unlocked && cfg.id < 10) {
        save.unlocked = cfg.id + 1;
      }
      persist();
      SOUND.clear();
    } else {
      SOUND.fail();
    }

    updateHeader();
    openResultModal({ cleared, stars, timeBonus, mode: 'stage' });
  }

  function finishEndless() {
    state.paused = true;
    const eb = save.endlessBest;
    const isRecord = state.score > (eb.score || 0);
    if (isRecord) {
      save.endlessBest = {
        score: state.score,
        served: state.served,
        wave: state.wave,
        timeSec: Math.round(state.elapsed)
      };
      persist();
    }
    SOUND.fail();
    updateHeader();
    openResultModal({ cleared: false, isRecord, mode: 'endless' });
  }

  // Main Simulation Tick
  function update(dt) {
    // Update particles even on home
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (state.mode === 'home') {
      // Cozy ambient ember sparks on title screen
      if (Math.random() < dt * 4) {
        spawnParticles('spark', cw * (0.2 + Math.random() * 0.6), ch * 0.88, 1, { color: '#ff9233', size: 2.5, vyMin: 35, life: 0.9 });
      }
      return;
    }

    if (state.paused) return;

    state.elapsed += dt;
    if (state.fanAnim > 0) state.fanAnim = Math.max(0, state.fanAnim - dt * 2.4);
    if (state.burnFlash > 0) state.burnFlash = Math.max(0, state.burnFlash - dt * 1.5);

    // Timer & Rush logic
    if (state.mode === 'stage') {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        finishStage(false);
        return;
      }
      const cfg = state.stageCfg;
      if (cfg.rushAt > 0 && !state.rushTriggered && (state.timeLeft / cfg.duration) <= cfg.rushAt) {
        triggerRush(state.timeLeft + 1);
      }
    } else if (state.mode === 'endless') {
      if (state.isRush) {
        state.rushTimer -= dt;
        if (state.rushTimer <= 0) {
          state.isRush = false;
          el.rushTag.hidden = true;
          showToast('주말 러시 돌파! 숨 좀 돌리세요.');
        }
      }
    }

    // Fire Show countdown
    if (state.fireShowTimer > 0) {
      state.fireShowTimer -= dt;
      state.heat = 72; // Optimal golden fire during show
      if (Math.random() < dt * 16) {
        spawnParticles('spark', cw * (0.15 + Math.random() * 0.7), ch * 0.72, 1, { color: '#ffbe0b', size: 3.5, vyMin: 70 });
      }
      if (state.fireShowTimer <= 0) {
        state.fireShowTimer = 0;
        el.fireBanner.hidden = true;
      }
    } else {
      // Natural charcoal heat cooling
      const fanLvl = save.upgrades.fan || 0;
      const coolRate = (state.stageCfg.heatCool + (state.isRush ? 0.7 : 0)) * (1 - fanLvl * 0.14);
      state.heat = Math.max(10, state.heat - coolRate * dt);
    }

    // Cook rate based on charcoal heat
    let cookMult = 1.0;
    let overcookRate = 0.14;
    const isGoldenHeat = state.heat >= 35 && state.heat <= 78;
    if (state.fireShowTimer > 0) {
      cookMult = 2.15;
      overcookRate = 0;
    } else if (state.heat < 35) {
      cookMult = 0.56;
      overcookRate = 0.07;
    } else if (isGoldenHeat) {
      cookMult = 1.16;
      overcookRate = 0.13;
    } else {
      cookMult = 1.58;
      overcookRate = 0.25;
    }
    const panLvl = save.upgrades.pan || 0;
    overcookRate *= (1 - panLvl * 0.15);

    // Update 3 Grill Slots
    for (let i = 0; i < 3; i++) {
      const slot = state.slots[i];
      if (!slot) continue;
      if (slot.flipAnim > 0) slot.flipAnim = Math.max(0, slot.flipAnim - dt * 3.8);

      const foodSpeed = FOODS[slot.food].cookSpeed;
      if (slot.phase === 'side1') {
        slot.totalTicks++;
        if (isGoldenHeat || state.fireShowTimer > 0) slot.goldenHeatTicks++;
        slot.progress += (dt / 3.3) * foodSpeed * cookMult;

        // During Fire Show, auto-flip PERFECTLY inside golden zone!
        if (state.fireShowTimer > 0 && slot.progress >= 0.72) {
          slot.phase = 'side2';
          slot.progress = 0;
          slot.flipAnim = 1.0;
          slot.perfectFlip = true;
          state.perfectFlips++;
          state.totalFlips++;
          SOUND.flip(true);
          const r = window.NightArt.slotRects[i];
          if (r) spawnPopup('불쇼 뒤집기!', r.x + r.w / 2, r.y + 8, '#ffbe0b', 13);
        } else if (slot.progress >= 1.0) {
          burnSlot(i);
        }
      } else if (slot.phase === 'side2') {
        slot.totalTicks++;
        if (isGoldenHeat || state.fireShowTimer > 0) slot.goldenHeatTicks++;
        slot.progress += (dt / 2.7) * foodSpeed * cookMult;
        if (slot.progress >= 1.0) {
          slot.phase = 'ready';
          slot.progress = 1.0;
          slot.overcook = 0;
          if (state.selectedSlot === -1 || !state.slots[state.selectedSlot] || state.slots[state.selectedSlot].phase !== 'ready') {
            state.selectedSlot = i;
          }
          const r = window.NightArt.slotRects[i];
          if (r) spawnParticles('spark', r.x + r.w / 2, r.y + r.h * 0.4, 6, { color: '#4cd995', size: 3 });
        }
      } else if (slot.phase === 'ready') {
        slot.overcook += dt * overcookRate;
        if (slot.overcook >= 1.0) {
          burnSlot(i);
        }
      }

      // Ambient sizzle smoke on active slots
      if (slot.phase !== 'burnt' && Math.random() < dt * (state.heat > 75 ? 4.5 : 2.2)) {
        const r = window.NightArt.slotRects[i];
        if (r) {
          spawnParticles('smoke', r.x + r.w / 2, r.y + r.h * 0.35, 1, {
            color: state.heat > 78 ? 'rgba(255,190,140,0.45)' : 'rgba(255,245,230,0.34)',
            size: 5,
            life: 0.6
          });
        }
      }
    }

    // Spawn & Tick Customers
    state.spawnCooldown -= dt;
    if (state.spawnCooldown <= 0) {
      spawnCustomer();
      const baseGap = state.isRush ? 2.0 : 3.4;
      state.spawnCooldown = Math.max(1.4, baseGap - (state.mode === 'endless' ? state.wave * 0.14 : state.stageCfg.id * 0.12));
    }

    const patDrain = state.fireShowTimer > 0 ? 0.15 : 1.0; // Fire Show mesmerizes waiting crowd!
    for (let i = state.customers.length - 1; i >= 0; i--) {
      const c = state.customers[i];
      c.patience -= dt * patDrain;
      if (c.patience <= 0) {
        state.customers.splice(i, 1);
        state.combo = 0;
        SOUND.burn();
        spawnPopup('손님이 떠났어요!', cw * 0.5, ch * 0.36, '#ff6b6b', 16);
        if (state.mode === 'endless') {
          state.hearts--;
          if (state.hearts <= 0) {
            finishEndless();
            return;
          }
        }
      }
    }

    syncControlsUI();
  }

  function burnSlot(idx) {
    const slot = state.slots[idx];
    if (!slot) return;
    slot.phase = 'burnt';
    slot.progress = 1;
    state.combo = 0;
    state.burnFlash = 1.0;
    SOUND.burn();
    const r = window.NightArt.slotRects[idx];
    if (r) {
      spawnParticles('smoke', r.x + r.w / 2, r.y + r.h * 0.4, 10, { color: 'rgba(65,55,70,0.75)', size: 8 });
      spawnPopup('타버렸다!', r.x + r.w / 2, r.y + 8, '#ff595e', 15);
    }
    showToast('재료가 탔습니다! 그릴을 눌러 폐기하세요.');
  }

  function syncControlsUI() {
    if (state.mode === 'home') return;

    // HUD
    if (state.mode === 'stage') {
      el.hudStage.textContent = `STAGE ${state.stageCfg.id}`;
      el.hudGoal.textContent = `${state.served}/${state.stageCfg.goal} 그릇`;
      el.hudHearts.hidden = true;
      const secs = Math.ceil(state.timeLeft);
      el.hudTimer.textContent = `${secs}s`;
      el.hudTimer.classList.toggle('urgent', secs <= 10);
      el.timeBar.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / state.stageCfg.duration) * 100))}%`;
    } else {
      el.hudStage.textContent = `∞ WAVE ${state.wave}`;
      el.hudGoal.textContent = `${state.served}그릇`;
      el.hudHearts.hidden = false;
      el.hudHearts.textContent = '♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 3 - state.hearts));
      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60);
      el.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      el.hudTimer.classList.remove('urgent');
      const waveProg = ((state.served % 5) / 5) * 100;
      el.timeBar.style.width = `${Math.max(6, waveProg)}%`;
    }

    el.hudScore.textContent = `₩${state.score.toLocaleString('ko-KR')}`;
    if (state.combo >= 2) {
      el.hudCombo.hidden = false;
      el.hudCombo.textContent = `x${state.combo}`;
    } else {
      el.hudCombo.hidden = true;
    }

    // Heat Strip
    el.heatFill.style.width = `${Math.round(state.heat)}%`;
    el.heatStatus.className = '';
    if (state.fireShowTimer > 0) {
      el.heatStatus.textContent = `불쇼 ${state.fireShowTimer.toFixed(1)}s`;
      el.heatStatus.classList.add('fire');
    } else if (state.heat < 35) {
      el.heatStatus.textContent = '약불 (부채질!)';
      el.heatStatus.classList.add('low');
    } else if (state.heat <= 78) {
      el.heatStatus.textContent = '황금 화력';
    } else {
      el.heatStatus.textContent = '과열! (식히기)';
      el.heatStatus.classList.add('hot');
    }

    // Fire Show button
    const firePct = Math.round(state.fireCharge);
    el.fireFill.style.width = `${firePct}%`;
    const fireReady = firePct >= 100 && state.fireShowTimer <= 0;
    el.btnFireShow.disabled = !fireReady;
    el.btnFireShow.classList.toggle('ready', fireReady);
    el.fireLabel.textContent = state.fireShowTimer > 0
      ? `불쇼중!`
      : (fireReady ? '불쇼 발동!' : `불쇼 ${firePct}%`);

    // 3 Slot Buttons
    for (let i = 0; i < 3; i++) {
      const btn = el.slotBtns[i];
      const slot = state.slots[i];
      const titleEl = btn.querySelector('.slot-top strong');
      const stateEl = btn.querySelector('.slot-state');
      const barEl = btn.querySelector('.slot-bar i');

      btn.classList.remove('flip-now', 'ready-sauce', 'burnt', 'selected');
      if (state.selectedSlot === i && slot) btn.classList.add('selected');

      if (!slot) {
        titleEl.textContent = i === 2 ? '3번 철판' : `${i + 1}번 석쇠`;
        stateEl.textContent = '비어 있음';
        barEl.style.width = '0%';
        barEl.style.background = '#ff9f2e';
      } else {
        titleEl.textContent = FOODS[slot.food].name;
        if (slot.phase === 'side1') {
          const inZone = slot.progress >= state.flipMin && slot.progress <= state.flipMax;
          if (inZone) {
            btn.classList.add('flip-now');
            stateEl.textContent = '지금 뒤집기!';
            barEl.style.background = '#ffd166';
          } else {
            stateEl.textContent = '앞면 굽는 중...';
            barEl.style.background = '#ff8c32';
          }
          barEl.style.width = `${Math.min(100, Math.round(slot.progress * 100))}%`;
        } else if (slot.phase === 'side2') {
          stateEl.textContent = '뒷면 마무리 중...';
          barEl.style.width = `${Math.min(100, Math.round(slot.progress * 100))}%`;
          barEl.style.background = '#ff9f2e';
        } else if (slot.phase === 'ready') {
          btn.classList.add('ready-sauce');
          stateEl.textContent = slot.sauces.length
            ? `소스(${slot.sauces.map(s => SAUCES[s].short).join('+')}) 추가`
            : '완성! 소스 바르기';
          barEl.style.width = `${Math.max(0, Math.round((1 - slot.overcook) * 100))}%`;
          barEl.style.background = slot.overcook > 0.65 ? '#ff595e' : '#4cd995';
        } else {
          btn.classList.add('burnt');
          stateEl.textContent = '타버림 · 눌러서 폐기';
          barEl.style.width = '100%';
          barEl.style.background = '#ff595e';
        }
      }
    }

    // Highlight wanted foods (needed by waiting customers and not already cooking enough)
    Object.keys(el.foodBtns).forEach(fid => {
      const custNeed = state.customers.filter(c => c.food === fid).length;
      const onGrill = state.slots.filter(s => s && s.food === fid && s.phase !== 'burnt').length;
      el.foodBtns[fid].classList.toggle('wanted', custNeed > onGrill);
    });

    // Highlight wanted sauces for any currently ready slot
    const readySlots = state.slots.filter(s => s && s.phase === 'ready');
    Object.keys(el.sauceBtns).forEach(sid => {
      let wanted = false;
      for (const s of readySlots) {
        if (s.sauces.includes(sid)) continue;
        if (state.customers.some(c => c.food === s.food && isSubset([...s.sauces, sid], c.sauces))) {
          wanted = true;
          break;
        }
      }
      el.sauceBtns[sid].classList.toggle('wanted', wanted);
    });
  }

  // Modals
  function openModal(html) {
    el.modalBody.innerHTML = html;
    if (!el.modal.open) el.modal.showModal();
  }

  function closeModal() {
    if (el.modal.open) el.modal.close();
  }

  function openStageSelectModal() {
    const cards = STAGES.map(s => {
      const unlocked = s.id <= save.unlocked;
      const st = save.stars[s.id] || 0;
      const best = save.bestScores[s.id] || 0;
      const starStr = '★'.repeat(st) + '☆'.repeat(3 - st);
      return `
        <button class="stage-card" data-play-stage="${s.id}" ${unlocked ? '' : 'disabled'}>
          <div class="stage-card-top">
            <span>STAGE ${s.id}</span>
            <span class="stars-row">${unlocked ? starStr : '잠금'}</span>
          </div>
          <div class="stage-card-title">${s.name}</div>
          <div class="stage-card-meta">목표 ${s.goal}그릇 · ${s.duration}초${best ? ` · 최고 ₩${best.toLocaleString('ko-KR')}` : ''}</div>
        </button>`;
    }).join('');

    openModal(`
      <div class="modal-head">
        <h2>스테이지 1~10 캠페인</h2>
        <button class="close-btn" data-close type="button" aria-label="닫기">×</button>
      </div>
      <div class="stage-grid">${cards}</div>
    `);

    el.modalBody.querySelectorAll('[data-play-stage]').forEach(btn => {
      btn.addEventListener('click', () => startRun('stage', Number(btn.dataset.playStage)));
    });
    el.modalBody.querySelector('[data-close]').addEventListener('click', closeModal);
  }

  function openResultModal({ cleared, stars = 0, timeBonus = 0, isRecord = false, mode }) {
    const cfg = state.stageCfg;
    const isStage = mode === 'stage';
    const title = isStage
      ? (cleared ? `STAGE ${cfg.id} 영업 대성공!` : `STAGE ${cfg.id} 영업 종료`)
      : (isRecord ? '무한 야시장 신기록 달성!' : '무한 야시장 영업 마감');

    const starHtml = isStage
      ? `<div class="stars-big">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>`
      : `<div class="stars-big" style="font-size:24px;letter-spacing:1px">WAVE ${state.wave} 돌파</div>`;

    const hasNext = isStage && cleared && cfg.id < 10;
    const perfPct = state.totalFlips > 0 ? Math.round((state.perfectFlips / state.totalFlips) * 100) : 0;

    openModal(`
      <div class="modal-head">
        <h2>${title}</h2>
        <button class="close-btn" id="resClose" type="button" aria-label="홈으로">×</button>
      </div>
      ${starHtml}
      <div class="stat-grid">
        <div class="stat-box"><small>이번 영업 매출</small><strong>₩${state.score.toLocaleString('ko-KR')}</strong></div>
        <div class="stat-box"><small>판매량 / 목표</small><strong>${isStage ? `${state.served} / ${cfg.goal} 그릇` : `${state.served} 그릇`}</strong></div>
        <div class="stat-box"><small>최대 콤보 · 퍼펙트</small><strong>${state.maxComboRun}콤보 · ${perfPct}%</strong></div>
        <div class="stat-box"><small>${isStage ? '시간 보너스' : '불쇼 발동'}</small><strong>${isStage ? `+₩${timeBonus.toLocaleString('ko-KR')}` : `${state.fireShowsRun}회`}</strong></div>
      </div>
      <div class="modal-actions">
        ${hasNext ? `<button class="btn-primary" id="btnNextStage" type="button">다음 단계: STAGE ${cfg.id + 1} 도전</button>` : ''}
        <div class="modal-row">
          <button class="${hasNext ? 'btn-secondary' : 'btn-primary'}" id="btnRetry" type="button">즉시 재도전</button>
          <button class="btn-secondary" id="btnOpenCert" type="button">명장 인증서 PNG</button>
        </div>
        <button class="btn-secondary" id="btnBackHome" type="button">메인 화면으로</button>
      </div>
    `);

    const nextBtn = $('btnNextStage');
    if (nextBtn) nextBtn.addEventListener('click', () => startRun('stage', cfg.id + 1));
    $('btnRetry').addEventListener('click', () => startRun(mode, cfg.id));
    $('btnOpenCert').addEventListener('click', () => openCertificateModal());
    $('btnBackHome').addEventListener('click', () => { closeModal(); enterHome(); });
    $('resClose').addEventListener('click', () => { closeModal(); enterHome(); });
  }

  function buildCertificateStats() {
    const hi = getHighestClearedStage();
    const totalStars = getTotalStars();
    const stageHeadline = hi >= 10
      ? 'STAGE 10 ALL CLEAR · 야시장 전 구간 제패'
      : (hi > 0 ? `STAGE ${hi} 돌파 · 캠페인 도전 중` : '야시장 푸드트럭 첫 영업 준비 완료');
    const d = new Date();
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    return {
      rankTitle: getRankTitle(),
      stageHeadline,
      totalStars,
      totalCoins: save.totalCoins || 0,
      totalServed: save.totalServed || 0,
      bestCombo: save.bestCombo || 0,
      fireShows: save.fireShows || 0,
      endlessWave: save.endlessBest.wave || 0,
      endlessServed: save.endlessBest.served || 0,
      endlessScore: save.endlessBest.score || 0,
      dateStr
    };
  }

  function openCertificateModal() {
    const wasPlaying = state.mode !== 'home' && !state.paused;
    if (wasPlaying) state.paused = true;

    const certCanvas = window.NightArt.renderCertificate(buildCertificateStats());
    const dataUrl = certCanvas.toDataURL('image/png');

    openModal(`
      <div class="modal-head">
        <h2>야시장 미식 명장 인증서</h2>
        <button class="close-btn" id="certClose" type="button" aria-label="닫기">×</button>
      </div>
      <div class="cert-preview-wrap">
        <img class="cert-preview" src="${dataUrl}" alt="1080x1350 야시장 미식 명장 인증서 미리보기">
      </div>
      <div class="modal-actions">
        <button class="btn-primary" id="btnDownloadCert" type="button">인증서 PNG 저장 (1080×1350)</button>
        <button class="btn-secondary" id="certDone" type="button">닫기</button>
      </div>
    `);

    $('btnDownloadCert').addEventListener('click', () => {
      SOUND.click();
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'night-market-master-certificate.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('야시장 미식 명장 인증서 PNG가 저장되었습니다!');
    });

    const onClose = () => {
      closeModal();
      if (wasPlaying) state.paused = false;
    };
    $('certClose').addEventListener('click', onClose);
    $('certDone').addEventListener('click', onClose);
  }

  function openUpgradesModal() {
    const wasPlaying = state.mode !== 'home' && !state.paused;
    if (wasPlaying) state.paused = true;

    const renderBody = () => {
      const wallet = getWalletCoins();
      const rows = UPGRADES.map(u => {
        const lvl = save.upgrades[u.id] || 0;
        const max = u.costs.length;
        const cost = lvl < max ? u.costs[lvl] : 0;
        const canBuy = lvl < max && wallet >= cost;
        return `
          <div class="upgrade-item">
            <div>
              <h3>${u.name} <span style="color:#ffd166">Lv.${lvl}/${max}</span></h3>
              <p>${u.desc}</p>
            </div>
            <button class="upgrade-buy" data-buy="${u.id}" ${canBuy ? '' : 'disabled'}>
              ${lvl >= max ? '최고 단계' : `₩${cost.toLocaleString('ko-KR')}`}
            </button>
          </div>`;
      }).join('');

      openModal(`
        <div class="modal-head">
          <h2>푸드트럭 업그레이드</h2>
          <button class="close-btn" id="upgClose" type="button" aria-label="닫기">×</button>
        </div>
        <p style="margin:0 0 10px;font-size:13px;color:#ffd166;font-weight:700">보유 매출: ₩${wallet.toLocaleString('ko-KR')}</p>
        <div class="upgrade-list">${rows}</div>
      `);

      el.modalBody.querySelectorAll('[data-buy]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.buy;
          const upg = UPGRADES.find(x => x.id === id);
          const lvl = save.upgrades[id] || 0;
          if (!upg || lvl >= upg.costs.length) return;
          const cost = upg.costs[lvl];
          if (getWalletCoins() < cost) return;
          save.spentCoins += cost;
          save.upgrades[id] = lvl + 1;
          persist();
          refreshFlipWindow();
          updateHeader();
          SOUND.serve(3);
          renderBody();
        });
      });

      $('upgClose').addEventListener('click', () => {
        closeModal();
        if (wasPlaying) state.paused = false;
      });
    };

    renderBody();
  }

  function openHelpModal() {
    const wasPlaying = state.mode !== 'home' && !state.paused;
    if (wasPlaying) state.paused = true;

    openModal(`
      <div class="modal-head">
        <h2>야시장 푸드트럭 영업 방법</h2>
        <button class="close-btn" id="helpClose" type="button" aria-label="닫기">×</button>
      </div>
      <ol class="help-list">
        <li><strong>재료 올리기 (Q / W / E)</strong>: 손님 말풍선의 닭꼬치·염통꼬치·타코야키를 숯불 그릴에 올립니다.</li>
        <li><strong>숯불 화력 조절 (Space / C)</strong>: 화력이 <strong>황금 구간(35~78%)</strong>에 머물도록 부채질·식히기로 조절하세요.</li>
        <li><strong>황금 타이밍 뒤집기 (A / S / D 또는 그릴 탭)</strong>: 앞면 게이지가 노란색 구간에 들어올 때 뒤집으면 <strong>PERFECT</strong> 보너스와 불쇼 게이지가 찹니다.</li>
        <li><strong>소스 4종 바르기 (1 / 2 / 3 / 4)</strong>: 뒷면까지 다 익어 초록색이 되면 주문에 맞는 달콤간장·화끈고추·마늘크림·고소치즈를 발라 자동 서빙하세요!</li>
        <li><strong>주말 인파 러시 &amp; 불쇼 (F)</strong>: 불쇼 게이지 100% 시 발동하면 자동 완벽 뒤집기·타지 않음·매출 2배 효과가 터집니다!</li>
      </ol>
      <div class="modal-actions">
        <button class="btn-primary" id="helpOk" type="button">알겠어요!</button>
      </div>
    `);

    const onClose = () => {
      closeModal();
      if (wasPlaying) state.paused = false;
    };
    $('helpClose').addEventListener('click', onClose);
    $('helpOk').addEventListener('click', onClose);
  }

  function openPauseModal() {
    if (state.mode === 'home') return;
    state.paused = true;
    openModal(`
      <div class="modal-head">
        <h2>일시정지</h2>
        <button class="close-btn" id="pauseResumeX" type="button" aria-label="계속하기">×</button>
      </div>
      <div class="modal-actions">
        <button class="btn-primary" id="pauseResume" type="button">계속 영업하기</button>
        <button class="btn-secondary" id="pauseRetry" type="button">현재 스테이지 즉시 재도전</button>
        <button class="btn-secondary" id="pauseHome" type="button">메인 화면으로</button>
      </div>
    `);
    const resume = () => { closeModal(); state.paused = false; };
    $('pauseResume').addEventListener('click', resume);
    $('pauseResumeX').addEventListener('click', resume);
    $('pauseRetry').addEventListener('click', () => startRun(state.mode, state.stageCfg.id));
    $('pauseHome').addEventListener('click', () => { closeModal(); enterHome(); });
  }

  // Event Bindings
  el.btnPlay.addEventListener('click', () => startRun('stage', Math.min(10, save.unlocked)));
  el.btnStages.addEventListener('click', () => { SOUND.click(); openStageSelectModal(); });
  el.btnEndless.addEventListener('click', () => startRun('endless'));
  el.btnHomeCert.addEventListener('click', () => { SOUND.click(); openCertificateModal(); });
  el.btnCert.addEventListener('click', () => { SOUND.click(); openCertificateModal(); });
  el.btnUpgrades.addEventListener('click', () => { SOUND.click(); openUpgradesModal(); });
  el.btnHelp.addEventListener('click', () => { SOUND.click(); openHelpModal(); });
  el.btnPause.addEventListener('click', () => { SOUND.click(); openPauseModal(); });

  el.btnSound.addEventListener('click', () => {
    save.muted = !save.muted;
    persist();
    updateHeader();
    if (!save.muted) SOUND.click();
  });

  el.btnFan.addEventListener('click', fanHeat);
  el.btnCool.addEventListener('click', coolHeat);
  el.btnFireShow.addEventListener('click', triggerFireShow);

  el.slotBtns.forEach(btn => {
    btn.addEventListener('click', () => interactSlot(Number(btn.dataset.slot)));
  });

  Object.entries(el.foodBtns).forEach(([fid, btn]) => {
    btn.addEventListener('click', () => dropFood(fid));
  });

  Object.entries(el.sauceBtns).forEach(([sid, btn]) => {
    btn.addEventListener('click', () => applySauce(sid));
  });

  // Direct canvas tap/click on 3 grill slots
  el.canvas.addEventListener('pointerdown', e => {
    if (state.mode === 'home' || state.paused) return;
    const rect = el.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const idx = window.NightArt.getSlotAtPoint(x, y);
    if (idx !== -1) {
      interactSlot(idx);
    }
  });

  // Keyboard Controls
  window.addEventListener('keydown', e => {
    if (e.repeat && e.code !== 'Space') return;
    if (e.key === 'm' || e.key === 'M') {
      save.muted = !save.muted;
      persist();
      updateHeader();
      return;
    }
    if (el.modal.open) {
      if (e.key === 'Escape') {
        closeModal();
        if (state.mode !== 'home') state.paused = false;
      }
      return;
    }
    if (state.mode === 'home') {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startRun('stage', Math.min(10, save.unlocked));
      }
      return;
    }

    switch (e.code) {
      case 'KeyQ': dropFood('chicken'); break;
      case 'KeyW': dropFood('heart'); break;
      case 'KeyE': dropFood('tako'); break;
      case 'KeyA': interactSlot(0); break;
      case 'KeyS': interactSlot(1); break;
      case 'KeyD': interactSlot(2); break;
      case 'Digit1': applySauce('soy'); break;
      case 'Digit2': applySauce('spicy'); break;
      case 'Digit3': applySauce('garlic'); break;
      case 'Digit4': applySauce('cheese'); break;
      case 'Space': e.preventDefault(); fanHeat(); break;
      case 'KeyC': coolHeat(); break;
      case 'KeyF': triggerFireShow(); break;
      case 'KeyP':
      case 'Escape': openPauseModal(); break;
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Animation Loop
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    window.NightArt.drawScene(ctx, cw, ch, state, ts / 1000);
    requestAnimationFrame(frame);
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resizeCanvas()).observe(el.stageWrap);
  }

  // Expose lightweight QA inspection hook on window for automated verification
  window.__NIGHT_MARKET__ = {
    getState: () => state,
    getSave: () => save,
    startStage: id => startRun('stage', id),
    startEndless: () => startRun('endless'),
    tick: (dt, render = true) => {
      update(dt);
      if (render) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        window.NightArt.drawScene(ctx, cw, ch, state, performance.now() / 1000);
      }
    }
  };

  // Boot
  updateHeader();
  enterHome();
  requestAnimationFrame(frame);
})();
