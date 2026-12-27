/* 호떡 뒤집개 누르기 달인 — 순수 바닐라 HTML5 Canvas 게임 */
(function () {
  'use strict';

  const STORAGE_KEY = 'hotteok_press_master_v1';

  const TYPES = {
    honey: {
      id: 'honey',
      name: '꿀 호떡',
      chipLabel: '꿀',
      fillSpeed: 0.58,
      baseSweet: 0.25,
      perfectFrac: 0.34,
      doughRaw: '#f4e0b8',
      doughMid: '#e19f40',
      doughCooked: '#b95d16',
      filling: '#6e2806',
      fillingGlow: '#e87f1e',
      splatColor: '#7a2b08',
      splatHighlight: '#e89535',
      burstTitle: '꿀 화산 폭발!',
      burstComments: [
        '달콤한 용암이 철판을 덮었습니다!',
        '꿀이 너무 뜨거워서 가출했어요.',
        '손님 바지 대신 철판이 당 충전 완료!'
      ]
    },
    seed: {
      id: 'seed',
      name: '씨앗 호떡',
      chipLabel: '씨앗',
      fillSpeed: 0.49,
      baseSweet: 0.22,
      perfectFrac: 0.32,
      doughRaw: '#eed8af',
      doughMid: '#cf933e',
      doughCooked: '#a15019',
      filling: '#5e2b0d',
      fillingGlow: '#d49a4c',
      splatColor: '#693210',
      splatHighlight: '#e0b776',
      burstTitle: '씨앗 유탄 발사!',
      burstComments: [
        '해바라기씨가 사방으로 탈출했습니다!',
        '고소함이 너무 폭발해버렸어요.',
        '견과류 폭죽 쇼 개막! 다음엔 살살!'
      ]
    },
    cheese: {
      id: 'cheese',
      name: '치즈 호떡',
      chipLabel: '치즈',
      fillSpeed: 0.72,
      baseSweet: 0.20,
      perfectFrac: 0.32,
      doughRaw: '#f8e9c6',
      doughMid: '#e9ad3e',
      doughCooked: '#c96b18',
      filling: '#ffcf38',
      fillingGlow: '#ffe985',
      splatColor: '#ffcb2b',
      splatHighlight: '#fff4b8',
      burstTitle: '치즈 대참사!',
      burstComments: [
        '치즈가 철판 위에서 춤을 추고 있어요!',
        '민감한 치즈 성격을 살짝 놓쳤네요.',
        '쭉 늘어날 뻔했는데 팡 터졌어요!'
      ]
    }
  };

  const UNDERCOOK_COMMENTS = [
    '반죽이 아직 살아 숨 쉬고 있어요!',
    '너무 얌전하게 눌렀어요. 조금만 더 꾹!',
    '아직 빵빵해요! 황금빛까지 기다려보세요.'
  ];

  const GRADES = [
    { min: 23, title: '국보급 호떡 장인', badge: '전설', desc: '겨울밤을 지배한 절대 화력' },
    { min: 15, title: '전설의 누르개 마스터', badge: '달인', desc: '철판이 먼저 인사하는 손맛' },
    { min: 10, title: '겨울밤 철판 지배자', badge: '고수', desc: '줄 서서 먹는 황금 비율' },
    { min: 6,  title: '포장마차 에이스', badge: '에이스', desc: '꿀 안 흘리는 안정된 압력' },
    { min: 3,  title: '동네 골목 대장', badge: '인기', desc: '냄새만으로 동네를 모으는 실력' },
    { min: 1,  title: '종이컵 알바생', badge: '입문', desc: '첫 황금 호떡 성공! 감이 와요' },
    { min: 0,  title: '철판 견습생', badge: '새싹', desc: '누르개와 친해지는 중이에요' }
  ];

  function getGrade(streak) {
    for (const g of GRADES) {
      if (streak >= g.min) return g;
    }
    return GRADES[GRADES.length - 1];
  }

  function loadStats() {
    const defaults = {
      bestStreak: 0,
      bestGrade: '철판 견습생',
      bestScore: 0,
      totalBaked: 0,
      totalPlays: 0,
      perfectCount: 0,
      muted: false,
      counts: { honey: 0, seed: 0, cheese: 0 }
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        counts: { ...defaults.counts, ...(parsed.counts || {}) }
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch (e) {
      // ignore storage errors
    }
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(a.r, b.r, k));
    const g = Math.round(lerp(a.g, b.g, k));
    const bl = Math.round(lerp(a.b, b.b, k));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  // DOM References
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hudEl = document.getElementById('hud');
  const streakValueEl = document.getElementById('streakValue');
  const typePillEl = document.getElementById('typePill');
  const typeNameEl = document.getElementById('typeName');
  const hudBestEl = document.getElementById('hudBest');
  const muteBtn = document.getElementById('muteBtn');
  const iconSoundOn = document.getElementById('iconSoundOn');
  const iconSoundOff = document.getElementById('iconSoundOff');

  const playFooterEl = document.getElementById('playFooter');
  const gaugeSweetEl = document.getElementById('gaugeSweet');
  const gaugePerfectEl = document.getElementById('gaugePerfect');
  const gaugeDangerEl = document.getElementById('gaugeDanger');
  const gaugeFillEl = document.getElementById('gaugeFill');
  const gaugeNeedleEl = document.getElementById('gaugeNeedle');
  const pressBtn = document.getElementById('pressBtn');
  const pressBtnText = document.getElementById('pressBtnText');
  const pressBtnSub = document.getElementById('pressBtnSub');

  const titleOverlay = document.getElementById('titleOverlay');
  const titleBestStreakEl = document.getElementById('titleBestStreak');
  const titleBestGradeEl = document.getElementById('titleBestGrade');
  const startBtn = document.getElementById('startBtn');
  const titleCertBtn = document.getElementById('titleCertBtn');

  const resultOverlay = document.getElementById('resultOverlay');
  const newRecordRibbon = document.getElementById('newRecordRibbon');
  const failBadgeEl = document.getElementById('failBadge');
  const failCommentEl = document.getElementById('failComment');
  const resultStreakEl = document.getElementById('resultStreak');
  const resultGradeEl = document.getElementById('resultGrade');
  const resultBestEl = document.getElementById('resultBest');
  const resultPerfectEl = document.getElementById('resultPerfect');
  const resultScoreEl = document.getElementById('resultScore');
  const bbHoneyEl = document.getElementById('bbHoney');
  const bbSeedEl = document.getElementById('bbSeed');
  const bbCheeseEl = document.getElementById('bbCheese');
  const retryBtn = document.getElementById('retryBtn');
  const downloadCertBtn = document.getElementById('downloadCertBtn');
  const backTitleBtn = document.getElementById('backTitleBtn');
  const toastEl = document.getElementById('toast');

  const audio = window.HotteokAudio;
  const saved = loadStats();
  audio.setMuted(saved.muted);

  // Layout state
  let W = 0;
  let H = 0;
  let dpr = 1;
  let griddleCX = 0;
  let griddleCY = 0;
  let griddleR = 160;
  let staticCanvas = null;
  let staticCtx = null;

  // Game state machine: 'title' | 'dropping' | 'ready' | 'pressing' | 'success' | 'failing' | 'gameover'
  const state = {
    mode: 'title',
    time: 0,
    dt: 0,
    streak: 0,
    score: 0,
    perfects: 0,
    runCounts: { honey: 0, seed: 0, cheese: 0 },
    isNewRecord: false,
    failType: null, // 'burst' | 'under'
    failTitle: '',
    failComment: '',
    failAt: 0,
    resultGuardUntil: 0,
    hitStop: 0,
    shake: 0,
    flash: 0,
    flashColor: 'rgba(255,220,120,0.4)',
    currentType: TYPES.honey,
    pressure: 0,
    sweetStart: 0.56,
    sweetEnd: 0.80,
    perfectStart: 0.64,
    perfectEnd: 0.72,
    fillSpeed: 0.58,
    presserY: 0, // 0 = hovering high, 1 = fully down on dough
    doughDrop: 0, // 0 = in air, 1 = landed
    doughSlide: 0, // 0 = centered, 1 = slid off right
    doughBounce: 0,
    seeds: [],
    splats: [],
    particles: [],
    steam: [],
    floatTexts: [],
    snow: [],
    oilGlints: [],
    lastResultKind: null, // 'perfect' | 'good'
    phaseTimer: 0,
    cheeseStrings: [],
    activePointerId: null,
    keyDown: false,
    previewPhase: 0
  };

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2200);
  }

  function updateMuteUI() {
    iconSoundOn.classList.toggle('hidden', audio.muted);
    iconSoundOff.classList.toggle('hidden', !audio.muted);
    muteBtn.setAttribute('aria-pressed', String(audio.muted));
  }

  function syncTitleBestUI() {
    hudBestEl.textContent = String(saved.bestStreak);
    titleBestStreakEl.textContent = `${saved.bestStreak}연승`;
    titleBestGradeEl.textContent = getGrade(saved.bestStreak).title;
    titleCertBtn.classList.toggle('hidden', saved.bestStreak <= 0 && saved.totalPlays <= 0);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    griddleCX = W * 0.5;
    // Place griddle slightly higher to leave generous breathing room above the bottom gauge
    const topSafe = 66;
    const bottomReserve = state.mode === 'title' ? 40 : (H < 680 ? 168 : 206);
    const usableH = Math.max(220, H - topSafe - bottomReserve);
    griddleCY = topSafe + usableH * 0.52;
    griddleR = clamp(Math.min(W * 0.41, usableH * 0.43), 112, 212);

    if (state.snow.length === 0) initAmbient();
    buildStaticLayer();
  }

  function buildStaticLayer() {
    staticCanvas = document.createElement('canvas');
    staticCanvas.width = Math.round(W * dpr);
    staticCanvas.height = Math.round(H * dpr);
    staticCtx = staticCanvas.getContext('2d');
    staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Warm winter night stall backdrop
    const bgGrad = staticCtx.createRadialGradient(
      griddleCX, griddleCY - griddleR * 0.55, griddleR * 0.2,
      griddleCX, griddleCY, Math.max(W, H) * 0.82
    );
    bgGrad.addColorStop(0, '#4a2a16');
    bgGrad.addColorStop(0.45, '#251712');
    bgGrad.addColorStop(1, '#100c0b');
    staticCtx.fillStyle = bgGrad;
    staticCtx.fillRect(0, 0, W, H);

    // Warm tungsten light cone onto griddle
    const lampGrad = staticCtx.createRadialGradient(
      griddleCX, griddleCY - griddleR * 0.25, 10,
      griddleCX, griddleCY, griddleR * 1.55
    );
    lampGrad.addColorStop(0, 'rgba(255, 204, 118, 0.18)');
    lampGrad.addColorStop(0.55, 'rgba(255, 162, 65, 0.05)');
    lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    staticCtx.fillStyle = lampGrad;
    staticCtx.fillRect(0, 0, W, H);

    // Subtle lantern glow spots
    for (const side of [0.16, 0.84]) {
      const lx = W * side;
      const ly = Math.max(58, H * 0.08);
      const lg = staticCtx.createRadialGradient(lx, ly, 4, lx, ly, 86);
      lg.addColorStop(0, 'rgba(255, 205, 105, 0.22)');
      lg.addColorStop(1, 'rgba(255, 160, 50, 0)');
      staticCtx.fillStyle = lg;
      staticCtx.beginPath();
      staticCtx.arc(lx, ly, 86, 0, Math.PI * 2);
      staticCtx.fill();
    }

    // Cast-iron griddle base
    const cx = griddleCX;
    const cy = griddleCY;
    const r = griddleR;

    staticCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    staticCtx.beginPath();
    staticCtx.ellipse(cx, cy + 16, r * 1.07, r * 0.94, 0, 0, Math.PI * 2);
    staticCtx.fill();

    const rimGrad = staticCtx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, '#5a4e46');
    rimGrad.addColorStop(0.5, '#2b2421');
    rimGrad.addColorStop(1, '#191412');
    staticCtx.fillStyle = rimGrad;
    staticCtx.beginPath();
    staticCtx.ellipse(cx, cy + 5, r * 1.04, r * 0.89, 0, 0, Math.PI * 2);
    staticCtx.fill();

    const plateGrad = staticCtx.createRadialGradient(
      cx - r * 0.18, cy - r * 0.22, r * 0.08,
      cx, cy, r * 1.02
    );
    plateGrad.addColorStop(0, '#3a312c');
    plateGrad.addColorStop(0.55, '#241f1d');
    plateGrad.addColorStop(1, '#151211');
    staticCtx.fillStyle = plateGrad;
    staticCtx.beginPath();
    staticCtx.ellipse(cx, cy, r * 0.98, r * 0.83, 0, 0, Math.PI * 2);
    staticCtx.fill();

    staticCtx.strokeStyle = 'rgba(255, 224, 175, 0.045)';
    staticCtx.lineWidth = 1.5;
    for (const f of [0.35, 0.58, 0.80, 0.94]) {
      staticCtx.beginPath();
      staticCtx.ellipse(cx, cy, r * f, r * f * 0.84, 0, 0, Math.PI * 2);
      staticCtx.stroke();
    }

    // Griddle side ears/handles (positioned outside the iron rim)
    staticCtx.fillStyle = '#312925';
    staticCtx.strokeStyle = '#6c5d52';
    staticCtx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      staticCtx.beginPath();
      const hx = dir === 1 ? cx + r * 1.00 - 4 : cx - r * 1.00 - 20;
      staticCtx.roundRect(hx, cy - 17, 24, 34, 10);
      staticCtx.fill();
      staticCtx.stroke();
    }
  }

  function initAmbient() {
    state.snow = [];
    for (let i = 0; i < 34; i++) {
      state.snow.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.2 + Math.random() * 2.5,
        vy: 18 + Math.random() * 28,
        vx: -10 + Math.random() * 20,
        alpha: 0.18 + Math.random() * 0.42,
        wobble: Math.random() * Math.PI * 2
      });
    }
    state.oilGlints = [];
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 0.25 + Math.random() * 0.68;
      state.oilGlints.push({
        a,
        dist,
        size: 3 + Math.random() * 9,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function generateSeeds(typeId) {
    const arr = [];
    const count = typeId === 'seed' ? 20 : (typeId === 'honey' ? 0 : 0);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 0.15 + Math.pow(Math.random(), 0.72) * 0.72;
      arr.push({
        a,
        dist,
        rot: Math.random() * Math.PI,
        kind: i % 3 === 0 ? 'sunflower' : (i % 3 === 1 ? 'pumpkin' : 'nut'),
        scale: 0.8 + Math.random() * 0.5
      });
    }
    return arr;
  }

  function chooseNextType(streak) {
    if (streak < 2) return TYPES.honey;
    if (streak === 2) return TYPES.seed;
    if (streak === 3) return TYPES.cheese;
    const r = Math.random();
    if (streak < 7) {
      if (r < 0.42) return TYPES.honey;
      if (r < 0.74) return TYPES.seed;
      return TYPES.cheese;
    }
    if (r < 0.34) return TYPES.honey;
    if (r < 0.67) return TYPES.seed;
    return TYPES.cheese;
  }

  function prepareHotteok() {
    const t = chooseNextType(state.streak);
    state.currentType = t;
    state.pressure = 0;
    state.doughDrop = 0;
    state.doughSlide = 0;
    state.doughBounce = 0;
    state.presserY = 0;
    state.splats = [];
    state.cheeseStrings = [];
    state.seeds = generateSeeds(t.id);

    // Progressive fairness curve
    const level = Math.min(state.streak, 18);
    const shrink = Math.min(0.085, level * 0.0052);
    const sweetWidth = Math.max(0.135, t.baseSweet - shrink);

    // Randomize target position slightly after streak 3 so player watches the gauge & dough!
    let center = 0.68;
    if (state.streak >= 3) {
      const jitter = Math.min(0.14, 0.05 + state.streak * 0.007);
      center = 0.66 + (Math.random() * 2 - 1) * jitter;
    }
    center = clamp(center, 0.50, 0.77);

    state.sweetStart = clamp(center - sweetWidth / 2, 0.34, 0.72);
    state.sweetEnd = clamp(state.sweetStart + sweetWidth, 0.50, 0.90);

    const perfWidth = sweetWidth * t.perfectFrac;
    const mid = (state.sweetStart + state.sweetEnd) / 2;
    state.perfectStart = mid - perfWidth / 2;
    state.perfectEnd = mid + perfWidth / 2;

    const speedRamp = 1 + Math.min(0.68, level * 0.036);
    state.fillSpeed = t.fillSpeed * speedRamp;

    // Update HUD & Gauge DOM
    typePillEl.dataset.type = t.id;
    typeNameEl.textContent = t.name;
    gaugeSweetEl.style.left = `${state.sweetStart * 100}%`;
    gaugeSweetEl.style.width = `${(state.sweetEnd - state.sweetStart) * 100}%`;
    gaugePerfectEl.style.left = `${state.perfectStart * 100}%`;
    gaugePerfectEl.style.width = `${(state.perfectEnd - state.perfectStart) * 100}%`;
    gaugeDangerEl.style.left = `${state.sweetEnd * 100}%`;
    updateGaugeVisual();

    state.mode = 'dropping';
    state.phaseTimer = 0;
  }

  function updateGaugeVisual() {
    const pct = clamp(state.pressure * 100, 0, 100);
    gaugeFillEl.style.width = `${pct}%`;
    gaugeNeedleEl.style.left = `${pct}%`;
    const isDanger = state.pressure > state.sweetEnd;
    gaugeFillEl.classList.toggle('danger', isDanger);
  }

  function startGame() {
    audio.init();
    audio.playUiClick();

    state.streak = 0;
    state.score = 0;
    state.perfects = 0;
    state.runCounts = { honey: 0, seed: 0, cheese: 0 };
    state.isNewRecord = false;
    state.failType = null;
    state.particles = [];
    state.floatTexts = [];
    state.steam = [];
    state.hitStop = 0;
    state.shake = 0;
    state.activePointerId = null;
    state.keyDown = false;

    streakValueEl.textContent = '0';
    hudEl.classList.remove('hud-title');
    titleOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    playFooterEl.classList.remove('hidden');
    pressBtnText.textContent = '꾹 눌러서 굽기';
    pressBtnSub.textContent = '길게 누르기 / 스페이스바';
    resize();

    prepareHotteok();
  }

  function backToTitle() {
    audio.playUiClick();
    audio.stopPress();
    state.mode = 'title';
    state.splats = [];
    state.cheeseStrings = [];
    state.pressure = 0;
    state.presserY = 0;
    playFooterEl.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    hudEl.classList.add('hud-title');
    titleOverlay.classList.remove('hidden');
    syncTitleBestUI();
    resize();
  }

  function beginPress() {
    if (state.mode !== 'ready' && state.mode !== 'dropping') return;
    if (state.mode === 'dropping' && state.doughDrop < 0.72) return;
    state.doughDrop = 1;
    state.mode = 'pressing';
    pressBtn.classList.add('pressing');
    pressBtnText.textContent = '황금빛에서 떼세요!';
    pressBtnSub.textContent = '너무 오래 누르면 터져요!';
    audio.startPress(state.currentType.id);
    // Tiny initial squash spark
    spawnOilBurst(griddleCX, griddleCY, 6, 95);
    state.shake = Math.max(state.shake, 3);
  }

  function endPress() {
    if (state.mode !== 'pressing') return;
    pressBtn.classList.remove('pressing');
    pressBtnText.textContent = '꾹 눌러서 굽기';
    pressBtnSub.textContent = '길게 누르기 / 스페이스바';
    audio.stopPress();

    const p = state.pressure;
    if (p > state.sweetEnd) {
      triggerFail('burst');
    } else if (p < state.sweetStart) {
      triggerFail('under');
    } else {
      const isPerfect = p >= state.perfectStart && p <= state.perfectEnd;
      triggerSuccess(isPerfect);
    }
  }

  function triggerSuccess(isPerfect) {
    state.mode = 'success';
    state.phaseTimer = 0;
    state.lastResultKind = isPerfect ? 'perfect' : 'good';
    state.streak += 1;
    state.runCounts[state.currentType.id] += 1;

    const bonus = isPerfect ? 150 + state.streak * 15 : 100 + state.streak * 10;
    state.score += bonus;
    if (isPerfect) state.perfects += 1;

    // Update persistent best record immediately
    saved.totalBaked += 1;
    saved.counts[state.currentType.id] = (saved.counts[state.currentType.id] || 0) + 1;
    if (isPerfect) saved.perfectCount += 1;
    if (state.streak > saved.bestStreak) {
      saved.bestStreak = state.streak;
      saved.bestGrade = getGrade(saved.bestStreak).title;
      state.isNewRecord = true;
    }
    if (state.score > saved.bestScore) {
      saved.bestScore = state.score;
    }
    saveStats(saved);

    streakValueEl.textContent = String(state.streak);
    streakValueEl.classList.remove('pop');
    void streakValueEl.offsetWidth;
    streakValueEl.classList.add('pop');
    hudBestEl.textContent = String(saved.bestStreak);

    if (isPerfect) {
      audio.playPerfect(state.streak);
      state.hitStop = 0.055;
      state.shake = 7;
      state.flash = 0.42;
      state.flashColor = 'rgba(255, 224, 115, 0.45)';
      spawnGoldSparkles(griddleCX, griddleCY, 26);
      spawnFloatText(state.streak >= 5 ? `완벽! ×${state.streak}` : '완벽 황금!', griddleCX, griddleCY - griddleR * 0.62, '#fff1a8', 34);
    } else {
      audio.playGood();
      state.hitStop = 0.025;
      state.shake = 4;
      state.flash = 0.2;
      state.flashColor = 'rgba(255, 198, 95, 0.3)';
      spawnGoldSparkles(griddleCX, griddleCY, 12);
      spawnFloatText('좋아요!', griddleCX, griddleCY - griddleR * 0.58, '#ffd478', 27);
    }

    spawnSteamPuff(griddleCX, griddleCY, isPerfect ? 14 : 9);
  }

  function triggerFail(kind) {
    state.mode = 'failing';
    state.phaseTimer = 0;
    state.failType = kind;
    pressBtn.classList.remove('pressing');
    pressBtnText.textContent = '꾹 눌러서 굽기';
    pressBtnSub.textContent = '길게 누르기 / 스페이스바';

    saved.totalPlays += 1;
    if (state.streak > saved.bestStreak) {
      saved.bestStreak = state.streak;
      saved.bestGrade = getGrade(saved.bestStreak).title;
      state.isNewRecord = true;
    }
    if (state.score > saved.bestScore) {
      saved.bestScore = state.score;
    }
    saveStats(saved);
    hudBestEl.textContent = String(saved.bestStreak);

    if (kind === 'burst') {
      const t = state.currentType;
      state.failTitle = t.burstTitle;
      state.failComment = pick(t.burstComments);
      audio.playBurst();
      state.hitStop = 0.075;
      state.shake = 18;
      state.flash = 0.55;
      state.flashColor = t.id === 'cheese' ? 'rgba(255, 214, 65, 0.45)' : 'rgba(255, 92, 42, 0.48)';
      createBurstSplats(t);
      spawnFloatText(t.burstTitle, griddleCX, griddleCY - griddleR * 0.55, '#ff8e66', 32);
    } else {
      state.failTitle = '반죽 부활! (설익음)';
      state.failComment = pick(UNDERCOOK_COMMENTS);
      audio.playUndercooked();
      state.shake = 6;
      state.doughBounce = 1;
      spawnSteamPuff(griddleCX, griddleCY, 5);
      spawnFloatText('덜 익었어요!', griddleCX, griddleCY - griddleR * 0.55, '#f0dec0', 28);
    }
  }

  function showGameOver() {
    state.mode = 'gameover';
    state.resultGuardUntil = performance.now() + 420;
    playFooterEl.classList.add('hidden');

    const grade = getGrade(state.streak);
    newRecordRibbon.classList.toggle('hidden', !state.isNewRecord || state.streak === 0);
    failBadgeEl.textContent = state.failTitle;
    failCommentEl.textContent = state.failComment;
    resultStreakEl.textContent = String(state.streak);
    resultGradeEl.textContent = grade.title;
    resultBestEl.textContent = `${saved.bestStreak}연승`;
    resultPerfectEl.textContent = `${state.perfects}회`;
    resultScoreEl.textContent = `${state.score.toLocaleString()}점`;
    bbHoneyEl.textContent = String(state.runCounts.honey);
    bbSeedEl.textContent = String(state.runCounts.seed);
    bbCheeseEl.textContent = String(state.runCounts.cheese);

    resultOverlay.classList.remove('hidden');
  }

  function createBurstSplats(t) {
    state.splats = [];
    const count = 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const dist = griddleR * (0.45 + Math.random() * 0.36);
      state.splats.push({
        a,
        dist,
        rx: 14 + Math.random() * 26,
        ry: 9 + Math.random() * 14,
        rot: a,
        color: t.splatColor,
        highlight: t.splatHighlight
      });
    }
    // Flying particles
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 290;
      const isSeed = t.id === 'seed' && i % 2 === 0;
      state.particles.push({
        x: griddleCX + Math.cos(a) * griddleR * 0.25,
        y: griddleCY + Math.sin(a) * griddleR * 0.2,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        r: isSeed ? 4 : (3 + Math.random() * 6),
        life: 0.7 + Math.random() * 0.55,
        maxLife: 1.25,
        color: isSeed ? '#e8c488' : (i % 3 === 0 ? t.splatHighlight : t.splatColor),
        gravity: 480,
        shape: isSeed ? 'seed' : 'drop'
      });
    }
    spawnSteamPuff(griddleCX, griddleCY, 18);
  }

  function spawnOilBurst(x, y, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.85);
      state.particles.push({
        x: x + Math.cos(a) * griddleR * 0.32,
        y: y + Math.sin(a) * griddleR * 0.22,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 2 + Math.random() * 2.8,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        color: '#ffe28f',
        gravity: 260,
        shape: 'circle'
      });
    }
  }

  function spawnGoldSparkles(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 80,
        r: 3.5 + Math.random() * 5,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        color: i % 2 === 0 ? '#fff5b8' : '#ffb838',
        gravity: 200,
        shape: 'star'
      });
    }
  }

  function spawnSteamPuff(x, y, count) {
    for (let i = 0; i < count; i++) {
      state.steam.push({
        x: x + (Math.random() - 0.5) * griddleR * 0.72,
        y: y + (Math.random() - 0.5) * griddleR * 0.42,
        vx: (Math.random() - 0.5) * 28,
        vy: -36 - Math.random() * 44,
        r: 12 + Math.random() * 18,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
        alpha: 0.22 + Math.random() * 0.16
      });
    }
  }

  function spawnFloatText(text, x, y, color, size) {
    state.floatTexts.push({
      text,
      x,
      y,
      color,
      size,
      life: 0.92,
      maxLife: 0.92
    });
  }

  // Input listeners
  function isOverlayBlocking() {
    return !titleOverlay.classList.contains('hidden') || !resultOverlay.classList.contains('hidden');
  }

  function handlePointerDown(e) {
    if (isOverlayBlocking()) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    audio.init();
    if (state.activePointerId !== null) return;
    state.activePointerId = e.pointerId !== undefined ? e.pointerId : 'mouse';
    beginPress();
  }

  function handlePointerUp(e) {
    const id = e.pointerId !== undefined ? e.pointerId : 'mouse';
    if (state.activePointerId !== null && state.activePointerId !== id) return;
    state.activePointerId = null;
    if (state.mode === 'pressing') {
      endPress();
    }
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);

  pressBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    handlePointerDown(e);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
      if (e.code === 'Space' || e.code === 'ArrowDown') e.preventDefault();
      if (e.repeat) return;

      if (state.mode === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      if (state.mode === 'gameover' && (e.code === 'Space' || e.code === 'Enter')) {
        if (performance.now() >= state.resultGuardUntil) startGame();
        return;
      }
      if (!isOverlayBlocking() && !state.keyDown) {
        state.keyDown = true;
        audio.init();
        beginPress();
      }
    } else if (e.code === 'KeyM') {
      const m = audio.toggleMute();
      saved.muted = m;
      saveStats(saved);
      updateMuteUI();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
      if (state.keyDown) {
        state.keyDown = false;
        if (state.mode === 'pressing') {
          endPress();
        }
      }
    }
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  backTitleBtn.addEventListener('click', backToTitle);

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const m = audio.toggleMute();
    saved.muted = m;
    saveStats(saved);
    updateMuteUI();
    if (!m) audio.playUiClick();
  });

  titleCertBtn.addEventListener('click', () => {
    audio.playUiClick();
    downloadCertificate({
      streak: saved.bestStreak,
      score: saved.bestScore,
      perfects: saved.perfectCount,
      counts: saved.counts,
      modeLabel: '누적 최고 기록'
    });
  });

  downloadCertBtn.addEventListener('click', () => {
    audio.playUiClick();
    const useBest = saved.bestStreak > state.streak && state.streak === 0;
    downloadCertificate({
      streak: useBest ? saved.bestStreak : state.streak,
      score: useBest ? saved.bestScore : state.score,
      perfects: useBest ? saved.perfectCount : state.perfects,
      counts: useBest ? saved.counts : state.runCounts,
      modeLabel: useBest ? '최고 기록 인증' : (state.failTitle || '겨울 철판 챌린지')
    });
  });

  window.addEventListener('resize', resize);

  // Simulation update
  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    state.time += dt;

    // Ambient snow
    for (const f of state.snow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(state.time * 1.4 + f.wobble) * 14) * dt;
      if (f.y > H + 10) {
        f.y = -10;
        f.x = Math.random() * W;
      }
      if (f.x < -10) f.x = W + 10;
      if (f.x > W + 10) f.x = -10;
    }

    // Decay screen shake & flash
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 42);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);

    // Hit-stop freeze frame for juicy impact
    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return;
    }

    // Update particles & steam
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = state.steam.length - 1; i >= 0; i--) {
      const s = state.steam[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.steam.splice(i, 1);
        continue;
      }
      s.x += (s.vx + Math.sin(state.time * 3 + i) * 8) * dt;
      s.y += s.vy * dt;
      s.r += dt * 22;
    }

    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatTexts.splice(i, 1);
        continue;
      }
      ft.y -= dt * 46;
    }

    // Gentle idle steam on title & active griddle
    if (Math.random() < dt * (state.mode === 'pressing' ? 11 : 2.6)) {
      spawnSteamPuff(griddleCX, griddleCY, 1);
    }

    if (state.mode === 'title') {
      state.previewPhase += dt;
      const wave = (Math.sin(state.previewPhase * 1.2) + 1) * 0.5;
      state.presserY = lerp(0.15, 0.72, wave * wave);
      state.pressure = lerp(0.25, 0.66, wave);
      state.doughDrop = 1;
      state.doughSlide = 0;
      return;
    }

    if (state.mode === 'dropping') {
      state.phaseTimer += dt;
      const dur = 0.28;
      const t = clamp(state.phaseTimer / dur, 0, 1);
      // Ease out bounce
      state.doughDrop = t < 0.72 ? (t / 0.72) * (t / 0.72) : 1 - Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.08;
      state.presserY = lerp(state.presserY, 0.05, dt * 10);
      if (t >= 0.72 && state.phaseTimer - dt < dur * 0.72) {
        audio.playDrop();
        spawnOilBurst(griddleCX, griddleCY, 5, 70);
        state.shake = 2.5;
      }
      if (t >= 1) {
        state.doughDrop = 1;
        state.mode = 'ready';
      }
      return;
    }

    if (state.mode === 'ready') {
      state.presserY = lerp(state.presserY, 0.04 + Math.sin(state.time * 3.4) * 0.025, dt * 8);
      return;
    }

    if (state.mode === 'pressing') {
      state.presserY = lerp(state.presserY, 1, dt * 18);
      state.pressure += state.fillSpeed * dt;
      updateGaugeVisual();

      const dangerRatio = state.pressure > state.sweetEnd
        ? clamp((state.pressure - state.sweetEnd) / (1 - state.sweetEnd), 0, 1)
        : 0;
      audio.updatePress(state.pressure, dangerRatio, state.currentType.id);

      // Sizzling oil droplets while pressing
      if (Math.random() < dt * (7 + state.pressure * 14)) {
        spawnOilBurst(griddleCX, griddleCY, 1, 80 + dangerRatio * 70);
      }

      if (dangerRatio > 0.08) {
        state.shake = Math.max(state.shake, 1.5 + dangerRatio * 4.5);
      }

      // Auto-burst if held all the way to 100%
      if (state.pressure >= 1.0) {
        state.pressure = 1.0;
        updateGaugeVisual();
        audio.stopPress();
        triggerFail('burst');
      }
      return;
    }

    if (state.mode === 'success') {
      state.phaseTimer += dt;
      state.presserY = lerp(state.presserY, 0.02, dt * 11);
      if (state.phaseTimer > 0.16) {
        const s = clamp((state.phaseTimer - 0.16) / 0.34, 0, 1);
        state.doughSlide = s * s;
      }
      if (state.phaseTimer >= 0.56) {
        prepareHotteok();
      }
      return;
    }

    if (state.mode === 'failing') {
      state.phaseTimer += dt;
      state.presserY = lerp(state.presserY, 0.08, dt * 6);
      if (state.failType === 'under') {
        state.doughBounce = Math.max(0, state.doughBounce - dt * 1.4);
      }
      if (state.phaseTimer >= 0.88) {
        showGameOver();
      }
    }
  }

  // Drawing
  function draw() {
    ctx.save();

    // Screen shake offset
    if (state.shake > 0.1) {
      const sx = (Math.random() * 2 - 1) * state.shake;
      const sy = (Math.random() * 2 - 1) * state.shake;
      ctx.translate(sx, sy);
    }

    // 1. Cached backdrop + tungsten lamp + cast-iron griddle
    if (staticCanvas) {
      ctx.drawImage(staticCanvas, 0, 0, W, H);
    }

    // Dynamic ambient snow & subtle griddle shimmer
    drawAwningAndSnow();
    drawGriddle();

    // 3. On-griddle radial timing ring (only during play)
    if (state.mode === 'ready' || state.mode === 'pressing' || state.mode === 'dropping') {
      drawRadialRing();
    }

    // 4. Splats (under/around burst dough)
    if (state.splats.length > 0) {
      drawSplats();
    }

    // 5. Hotteok dough
    drawHotteok();

    // 6. Stainless presser
    drawPresser();

    // 7. Steam, particles, floating labels
    drawSteam();
    drawParticles();
    drawFloatTexts();

    // Flash overlay
    if (state.flash > 0.01) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flash;
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawAwningAndSnow() {
    // Drifting snowflakes
    for (const f of state.snow) {
      ctx.fillStyle = `rgba(255, 248, 232, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGriddle() {
    const cx = griddleCX;
    const cy = griddleCY;
    const r = griddleR;

    // Subtle warm heat halo around hot center
    const heatPulse = 0.08 + Math.sin(state.time * 4.5) * 0.025 + (state.streak >= 5 ? 0.06 : 0);
    ctx.fillStyle = `rgba(255, 130, 35, ${heatPulse})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.52, r * 0.43, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shimmering cooking oil glints
    for (const g of state.oilGlints) {
      const gx = cx + Math.cos(g.a) * r * g.dist;
      const gy = cy + Math.sin(g.a) * r * g.dist * 0.78;
      const a = 0.04 + (Math.sin(state.time * 2.2 + g.phase) + 1) * 0.035;
      ctx.fillStyle = `rgba(255, 214, 130, ${a})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, g.size, g.size * 0.62, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRadialRing() {
    const cx = griddleCX;
    const cy = griddleCY;
    const rx = griddleR * 0.76;
    const ry = griddleR * 0.64;

    const startAngle = Math.PI * 0.78;
    const totalArc = Math.PI * 1.44;

    ctx.save();
    ctx.lineCap = 'round';

    // Track
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.14)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, startAngle, startAngle + totalArc);
    ctx.stroke();

    // Sweet zone
    const swA = startAngle + state.sweetStart * totalArc;
    const swB = startAngle + state.sweetEnd * totalArc;
    ctx.strokeStyle = 'rgba(255, 206, 82, 0.62)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, swA, swB);
    ctx.stroke();

    // Perfect zone
    const pA = startAngle + state.perfectStart * totalArc;
    const pB = startAngle + state.perfectEnd * totalArc;
    ctx.strokeStyle = '#fff19c';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, pA, pB);
    ctx.stroke();

    // Current pressure arc
    if (state.pressure > 0.005) {
      const curB = startAngle + clamp(state.pressure, 0, 1) * totalArc;
      const danger = state.pressure > state.sweetEnd;
      ctx.strokeStyle = danger ? '#ff5530' : (state.pressure >= state.sweetStart ? '#ffe26a' : '#ffd089');
      ctx.lineWidth = danger ? 13 : 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, startAngle, curB);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawSplats() {
    const cx = griddleCX;
    const cy = griddleCY;
    for (const sp of state.splats) {
      const sx = cx + Math.cos(sp.a) * sp.dist;
      const sy = cy + Math.sin(sp.a) * sp.dist * 0.78;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sp.rot);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.rx, sp.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = sp.highlight;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(-sp.rx * 0.25, -sp.ry * 0.22, sp.rx * 0.35, sp.ry * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHotteok() {
    const t = state.currentType;
    const p = clamp(state.pressure, 0, 1);

    // Slide off after success
    const slideX = state.doughSlide * (W * 0.55 + griddleR);
    const dropOffsetY = (1 - state.doughDrop) * -130;
    const bounceY = state.doughBounce > 0 ? -Math.abs(Math.sin(state.time * 18)) * 18 * state.doughBounce : 0;

    // Tremble when close to bursting
    const isDanger = state.mode === 'pressing' && p > state.sweetEnd;
    const tremble = isDanger ? (Math.random() * 2 - 1) * (4 + (p - state.sweetEnd) * 18) : 0;

    const cx = griddleCX + slideX + tremble;
    const cy = griddleCY + dropOffsetY + bounceY;

    // Shape flattens & widens as pressure builds!
    const flatten = clamp(p * 1.15, 0, 1);
    const baseR = griddleR * 0.36;
    const radX = lerp(baseR * 0.88, griddleR * 0.59, flatten);
    const radY = lerp(baseR * 0.76, griddleR * 0.45, flatten);
    const thickness = lerp(28, 9, flatten) + (state.doughBounce > 0 ? Math.sin(state.time * 18) * 6 * state.doughBounce : 0);

    // Color transitions raw -> golden -> caramelized
    let crustColor;
    if (p < 0.55) {
      crustColor = lerpColor(t.doughRaw, t.doughMid, p / 0.55);
    } else {
      crustColor = lerpColor(t.doughMid, t.doughCooked, (p - 0.55) / 0.45);
    }
    const edgeColor = lerpColor('#b98446', '#692a09', clamp(p * 1.1, 0, 1));

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + thickness * 0.58 + 6, radX * 1.03, radY * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sweet-spot golden aura directly under dough
    if (state.mode === 'pressing' && p >= state.sweetStart && p <= state.sweetEnd) {
      const aura = 0.28 + Math.sin(state.time * 18) * 0.1;
      ctx.strokeStyle = `rgba(255, 232, 118, ${aura})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, radX + 8, radY + 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cheese oozing side rings before burst
    if (t.id === 'cheese' && p > 0.35) {
      const ooze = clamp((p - 0.35) / 0.55, 0, 1);
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, radX + ooze * 11, radY + ooze * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dough side thickness
    ctx.fillStyle = edgeColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + thickness * 0.45, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dough top surface
    const topGrad = ctx.createRadialGradient(
      cx - radX * 0.2, cy - radY * 0.26, radX * 0.08,
      cx, cy - thickness * 0.2, radX * 1.05
    );
    topGrad.addColorStop(0, lerpColor('#fff1cc', '#f6ba50', clamp(p * 0.85, 0, 1)));
    topGrad.addColorStop(0.55, crustColor);
    topGrad.addColorStop(1, edgeColor);

    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - thickness * 0.2, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Toasted caramelized swirl patches
    if (p > 0.28) {
      const patchAlpha = clamp((p - 0.28) / 0.55, 0, 0.55);
      ctx.fillStyle = t.id === 'cheese' ? `rgba(210, 125, 22, ${patchAlpha})` : `rgba(128, 52, 12, ${patchAlpha})`;
      ctx.beginPath();
      ctx.ellipse(cx - radX * 0.18, cy - thickness * 0.22 - radY * 0.1, radX * 0.42, radY * 0.34, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + radX * 0.22, cy - thickness * 0.18 + radY * 0.16, radX * 0.32, radY * 0.24, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Seeds for 씨앗 호떡
    if (t.id === 'seed') {
      for (const sd of state.seeds) {
        const sx = cx + Math.cos(sd.a) * radX * sd.dist;
        const sy = (cy - thickness * 0.2) + Math.sin(sd.a) * radY * sd.dist;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sd.rot);
        ctx.fillStyle = sd.kind === 'sunflower' ? '#d8b779' : (sd.kind === 'pumpkin' ? '#7b8c48' : '#a87038');
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2 * sd.scale, 2.7 * sd.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Glossy oil sheen
    ctx.fillStyle = `rgba(255, 248, 220, ${0.18 + p * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(cx - radX * 0.24, cy - thickness * 0.28 - radY * 0.22, radX * 0.28, radY * 0.14, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Danger crack glow when over-pressing!
    if (isDanger || (state.mode === 'failing' && state.failType === 'burst')) {
      const intensity = state.mode === 'failing' ? 1 : clamp((p - state.sweetEnd) / (1 - state.sweetEnd), 0, 1);
      ctx.save();
      ctx.strokeStyle = t.fillingGlow;
      ctx.lineWidth = 3 + intensity * 4;
      ctx.shadowColor = t.fillingGlow;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(cx + radX * 0.45, cy - thickness * 0.1);
      ctx.lineTo(cx + radX * 0.72, cy + radY * 0.14);
      ctx.lineTo(cx + radX * 0.94, cy + radY * 0.08);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - radX * 0.52, cy + radY * 0.1);
      ctx.lineTo(cx - radX * 0.85, cy + radY * 0.28);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle flavor trait badge below dough so presser never covers it
    if (state.mode === 'ready' || state.mode === 'dropping') {
      const bob = Math.sin(state.time * 4) * 2;
      const trait = t.id === 'cheese' ? '치즈 · 민감!' : (t.id === 'seed' ? '씨앗 · 묵직!' : '꿀 · 기본');
      ctx.fillStyle = 'rgba(255, 232, 175, 0.85)';
      ctx.font = '800 13px "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(trait, cx, cy + radY + 26 + bob);
    }
  }

  function drawPresser() {
    const p = clamp(state.pressure, 0, 1);
    const downAmount = state.presserY;
    const hoverHigh = griddleCY - griddleR * 0.84;
    const pressLow = griddleCY - lerp(28, 12, p);
    const py = lerp(hoverHigh, pressLow, downAmount);
    const px = griddleCX + (state.mode === 'pressing' && p > state.sweetEnd ? (Math.random() - 0.5) * 4 : 0);

    const plateRX = griddleR * 0.53;
    const plateRY = griddleR * 0.29;

    // Presser shadow on dough/griddle
    const shadowAlpha = lerp(0.14, 0.42, downAmount);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(griddleCX, griddleCY + 4, plateRX * lerp(0.76, 1.0, downAmount), plateRY * lerp(0.9, 1.15, downAmount), 0, 0, Math.PI * 2);
    ctx.fill();

    // Only draw semi-transparent when fully hovering? No, keep solid metallic so it looks awesome!
    ctx.save();
    // Keep plate crisp and angled slightly so player still sees the golden dough edge peeking around
    const liftTilt = (1 - downAmount) * 0.08;
    ctx.translate(px, py);
    ctx.rotate(liftTilt);
    ctx.globalAlpha = lerp(0.92, 0.96, downAmount);

    // Metallic rim underside
    ctx.fillStyle = '#6f777f';
    ctx.beginPath();
    ctx.ellipse(0, 6, plateRX, plateRY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brushed stainless top disc
    const discGrad = ctx.createLinearGradient(-plateRX, -plateRY, plateRX, plateRY);
    discGrad.addColorStop(0, '#eef2f6');
    discGrad.addColorStop(0.32, '#c5ccd4');
    discGrad.addColorStop(0.65, '#8c96a0');
    discGrad.addColorStop(1, '#dce3ea');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, plateRX, plateRY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Center brass ring collar
    ctx.fillStyle = '#b98944';
    ctx.beginPath();
    ctx.ellipse(0, -2, plateRX * 0.24, plateRY * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e7c178';
    ctx.beginPath();
    ctx.ellipse(0, -4, plateRX * 0.19, plateRY * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle length proportioned cleanly
    const handleH = clamp(griddleR * 0.44, 58, 86);
    const stemGrad = ctx.createLinearGradient(-13, 0, 13, 0);
    stemGrad.addColorStop(0, '#5a3118');
    stemGrad.addColorStop(0.45, '#a06232');
    stemGrad.addColorStop(1, '#4c2611');
    ctx.fillStyle = stemGrad;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.quadraticCurveTo(-14, -handleH * 0.6, -15, -handleH + 10);
    ctx.arc(0, -handleH + 10, 15, Math.PI, 0, false);
    ctx.quadraticCurveTo(14, -handleH * 0.6, 9, -4);
    ctx.closePath();
    ctx.fill();

    // Handle wood highlight
    ctx.fillStyle = 'rgba(255, 224, 175, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-4, -handleH * 0.52, 3.5, handleH * 0.34, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Top handle cap
    ctx.fillStyle = '#6c3b1d';
    ctx.beginPath();
    ctx.ellipse(0, -handleH + 10, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSteam() {
    for (const s of state.steam) {
      const k = s.life / s.maxLife;
      ctx.fillStyle = `rgba(255, 245, 228, ${s.alpha * k})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles() {
    for (const p of state.particles) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.shape === 'star') {
        ctx.rotate(state.time * 5 + p.x);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.lineTo(Math.cos(a) * p.r * 1.4, Math.sin(a) * p.r * 1.4);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * p.r * 0.48, Math.sin(a + Math.PI / 4) * p.r * 0.48);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'seed') {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFloatTexts() {
    for (const ft of state.floatTexts) {
      const k = clamp(ft.life / ft.maxLife, 0, 1);
      const pop = k > 0.8 ? lerp(1.3, 1.0, (1 - k) / 0.2) : 1.0;
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, k * 1.4);
      ctx.font = `900 ${ft.size}px "Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(32, 16, 6, 0.88)';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  // 1080x1350 '겨울 호떡 장인 인증서' PNG Generator
  function renderCertificateCanvas(data) {
    const cw = 1080;
    const ch = 1350;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');

    const grade = getGrade(data.streak);
    const today = new Date();
    const dateStr = `${today.getFullYear()}. ${String(today.getMonth() + 1).padStart(2, '0')}. ${String(today.getDate()).padStart(2, '0')}`;
    const ff = '"Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

    // Warm hanji cream paper background
    const bg = g.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, '#fff7e6');
    bg.addColorStop(0.5, '#f9ebd0');
    bg.addColorStop(1, '#efd7b0');
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);

    // Subtle hanji fibers
    g.strokeStyle = 'rgba(155, 110, 58, 0.08)';
    g.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const fx = Math.random() * cw;
      const fy = Math.random() * ch;
      const fl = 22 + Math.random() * 68;
      const fa = Math.random() * Math.PI * 2;
      g.beginPath();
      g.moveTo(fx, fy);
      g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
      g.stroke();
    }

    // Double crimson-gold border
    g.strokeStyle = '#9e2e1d';
    g.lineWidth = 10;
    g.strokeRect(42, 42, cw - 84, ch - 84);

    g.strokeStyle = '#c88c32';
    g.lineWidth = 3;
    g.strokeRect(62, 62, cw - 124, ch - 124);

    // Gold corner diamonds
    g.fillStyle = '#c88c32';
    for (const [cx, cy] of [[62, 62], [cw - 62, 62], [62, ch - 62], [cw - 62, ch - 62]]) {
      g.save();
      g.translate(cx, cy);
      g.rotate(Math.PI / 4);
      g.fillRect(-10, -10, 20, 20);
      g.restore();
    }

    // Top badge pill
    g.fillStyle = '#9e2e1d';
    roundRectPath(g, cw / 2 - 200, 108, 400, 54, 27);
    g.fill();
    g.fillStyle = '#fff5dd';
    g.font = `800 26px ${ff}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('호떡 뒤집개 누르기 달인', cw / 2, 136);

    // Main title
    g.fillStyle = '#3b1d0d';
    g.font = `900 72px ${ff}`;
    g.fillText('겨울 호떡 장인 인증서', cw / 2, 232);

    g.fillStyle = '#7d4f28';
    g.font = `700 28px ${ff}`;
    g.fillText('WINTER HOTTEOK MASTER CERTIFICATE', cw / 2, 288);

    // Divider line
    g.strokeStyle = '#c88c32';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(160, 328);
    g.lineTo(cw - 160, 328);
    g.stroke();

    // Central illustrated golden hotteok emblem
    const ex = cw / 2;
    const ey = 520;
    // Griddle circle backing
    const emblemBg = g.createRadialGradient(ex, ey, 20, ex, ey, 165);
    emblemBg.addColorStop(0, '#3e2d24');
    emblemBg.addColorStop(1, '#1d1715');
    g.fillStyle = emblemBg;
    g.beginPath();
    g.arc(ex, ey, 152, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#c88c32';
    g.lineWidth = 7;
    g.stroke();

    // Golden hotteok
    const hGrad = g.createRadialGradient(ex - 28, ey - 12, 12, ex, ey + 18, 118);
    hGrad.addColorStop(0, '#ffe8a1');
    hGrad.addColorStop(0.58, '#e39632');
    hGrad.addColorStop(1, '#9e4710');
    g.fillStyle = '#73320b';
    g.beginPath();
    g.ellipse(ex, ey + 28, 108, 72, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = hGrad;
    g.beginPath();
    g.ellipse(ex, ey + 14, 104, 68, 0, 0, Math.PI * 2);
    g.fill();
    // Toasted swirl
    g.fillStyle = 'rgba(130, 52, 12, 0.35)';
    g.beginPath();
    g.ellipse(ex - 16, ey + 10, 44, 26, -0.25, 0, Math.PI * 2);
    g.fill();
    // Highlight
    g.fillStyle = 'rgba(255, 248, 215, 0.45)';
    g.beginPath();
    g.ellipse(ex - 36, ey - 10, 28, 12, -0.35, 0, Math.PI * 2);
    g.fill();

    // Presser above hotteok
    g.fillStyle = '#a06232';
    roundRectPath(g, ex - 16, ey - 134, 32, 68, 14);
    g.fill();
    const pGrad = g.createLinearGradient(ex - 78, ey - 68, ex + 78, ey - 40);
    pGrad.addColorStop(0, '#eef2f6');
    pGrad.addColorStop(0.5, '#adb6bf');
    pGrad.addColorStop(1, '#e1e7ed');
    g.fillStyle = pGrad;
    g.beginPath();
    g.ellipse(ex, ey - 54, 78, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d4a253';
    g.beginPath();
    g.ellipse(ex, ey - 58, 20, 9, 0, 0, Math.PI * 2);
    g.fill();

    // Steam curls
    g.strokeStyle = 'rgba(255, 244, 215, 0.72)';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (const ox of [-92, 92]) {
      g.beginPath();
      g.moveTo(ex + ox, ey - 10);
      g.quadraticCurveTo(ex + ox + 12, ey - 38, ex + ox - 4, ey - 64);
      g.stroke();
    }

    // Streak Hero Number
    g.fillStyle = '#75411c';
    g.font = `800 32px ${ff}`;
    g.fillText('기록된 연속 성공', cw / 2, 738);

    g.fillStyle = '#9e2e1d';
    g.font = `900 144px ${ff}`;
    g.fillText(`${data.streak}연승`, cw / 2, 858);

    // Grade Banner
    g.fillStyle = '#3b1d0d';
    roundRectPath(g, cw / 2 - 280, 938, 560, 82, 41);
    g.fill();
    g.strokeStyle = '#d89c3a';
    g.lineWidth = 4;
    roundRectPath(g, cw / 2 - 280, 938, 560, 82, 41);
    g.stroke();
    g.fillStyle = '#ffe59c';
    g.font = `900 40px ${ff}`;
    g.fillText(grade.title, cw / 2, 981);

    g.fillStyle = '#6f4827';
    g.font = `700 28px ${ff}`;
    g.fillText(`“${grade.desc}”`, cw / 2, 1054);

    // Stats Box
    g.fillStyle = 'rgba(255, 250, 238, 0.85)';
    roundRectPath(g, 118, 1082, cw - 236, 106, 22);
    g.fill();
    g.strokeStyle = 'rgba(180, 128, 58, 0.5)';
    g.lineWidth = 2.5;
    roundRectPath(g, 118, 1082, cw - 236, 106, 22);
    g.stroke();

    const cols = [
      { k: '꿀 호떡', v: `${(data.counts && data.counts.honey) || 0}개` },
      { k: '씨앗 호떡', v: `${(data.counts && data.counts.seed) || 0}개` },
      { k: '치즈 호떡', v: `${(data.counts && data.counts.cheese) || 0}개` },
      { k: '완벽 성공', v: `${data.perfects || 0}회` }
    ];
    cols.forEach((col, i) => {
      const colW = (cw - 236) / 4;
      const cx2 = 118 + colW * i + colW / 2;
      g.fillStyle = '#8b6239';
      g.font = `700 22px ${ff}`;
      g.fillText(col.k, cx2, 1118);
      g.fillStyle = '#3b1d0d';
      g.font = `900 32px ${ff}`;
      g.fillText(col.v, cx2, 1158);
    });

    // Footer statement & date (cleanly above inner gold border at y=1288)
    g.fillStyle = '#5c371c';
    g.font = `700 23px ${ff}`;
    g.textAlign = 'left';
    g.fillText(`발급일: ${dateStr}`, 120, 1226);
    g.fillText(`점수: ${(data.score || 0).toLocaleString()}점 · ${data.modeLabel || '겨울 철판 인증'}`, 120, 1258);

    // Traditional red square seal stamp
    const sx = cw - 208;
    const sy = 1196;
    g.save();
    g.translate(sx + 42, sy + 36);
    g.rotate(-0.08);
    g.fillStyle = 'rgba(182, 42, 28, 0.9)';
    roundRectPath(g, -42, -42, 84, 84, 12);
    g.fill();
    g.strokeStyle = '#fff3da';
    g.lineWidth = 3;
    roundRectPath(g, -34, -34, 68, 68, 8);
    g.stroke();
    g.fillStyle = '#fff4de';
    g.font = `900 26px ${ff}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('겨울', 0, -13);
    g.fillText('호떡', 0, 15);
    g.restore();

    return c;
  }

  function roundRectPath(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function downloadCertificate(data) {
    const certCanvas = renderCertificateCanvas(data);
    const filename = `hotteok-master-${data.streak}streak.png`;

    if (certCanvas.toBlob) {
      certCanvas.toBlob((blob) => {
        if (!blob) {
          fallbackDownload(certCanvas.toDataURL('image/png'), filename);
          return;
        }
        const url = URL.createObjectURL(blob);
        fallbackDownload(url, filename, () => URL.revokeObjectURL(url));
      }, 'image/png');
    } else {
      fallbackDownload(certCanvas.toDataURL('image/png'), filename);
    }
  }

  function fallbackDownload(url, filename, cleanup) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (cleanup) setTimeout(cleanup, 1500);
    showToast('겨울 호떡 장인 인증서 PNG 저장 완료!');
  }

  // Main Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Boot
  hudEl.classList.add('hud-title');
  updateMuteUI();
  syncTitleBestUI();
  resize();
  requestAnimationFrame(loop);
})();
