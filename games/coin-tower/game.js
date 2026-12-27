(() => {
  'use strict';

  const STORAGE_KEY = 'memezip_coin_tower_v1';

  // Logical coordinate system
  const VW = 480;
  const VH = 760;
  const CENTER_X = VW / 2;
  const BASE_Y = 638;
  const PEDESTAL_W = 148;
  const PEDESTAL_H = 26;
  const COIN_W = 104;
  const COIN_HALF_W = COIN_W / 2;
  const COIN_H = 19;
  const DROP_CLEAR = 158;
  const GRAVITY = 2480;
  const FONT_STACK = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  // Stability thresholds (support radius slightly forgiving on pedestal)
  const BASE_SUPPORT_HALF = 62;
  const COIN_SUPPORT_HALF = 47;
  const PERFECT_DX = 6;
  const GOOD_DX = 19;
  const CATCH_FACTOR = 1.48; // relative to COIN_HALF_W

  // DOM refs
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const muteBtn = document.getElementById('muteBtn');
  const muteIcon = document.getElementById('muteIcon');
  const muteLabel = document.getElementById('muteLabel');

  const hudFloors = document.getElementById('hudFloors');
  const hudAmount = document.getElementById('hudAmount');
  const hudBest = document.getElementById('hudBest');
  const hudBestAmt = document.getElementById('hudBestAmt');
  const hudTotal = document.getElementById('hudTotal');
  const hudPlays = document.getElementById('hudPlays');

  const balanceWrap = document.getElementById('balanceWrap');
  const balanceState = document.getElementById('balanceState');
  const balanceMeter = document.getElementById('balanceMeter');
  const balanceDot = document.getElementById('balanceDot');

  const titleOverlay = document.getElementById('titleOverlay');
  const titleBestBox = document.getElementById('titleBestBox');
  const titleBestFloors = document.getElementById('titleBestFloors');
  const titleTotalAmt = document.getElementById('titleTotalAmt');
  const startBtn = document.getElementById('startBtn');

  const resultOverlay = document.getElementById('resultOverlay');
  const newRecordBadge = document.getElementById('newRecordBadge');
  const rankBadge = document.getElementById('rankBadge');
  const resultTitle = document.getElementById('resultTitle');
  const resultAmount = document.getElementById('resultAmount');
  const resultReason = document.getElementById('resultReason');
  const resBest = document.getElementById('resBest');
  const resTotal = document.getElementById('resTotal');
  const resPerfect = document.getElementById('resPerfect');
  const resTilt = document.getElementById('resTilt');
  const retryBtn = document.getElementById('retryBtn');
  const savePngBtn = document.getElementById('savePngBtn');
  const toastMsg = document.getElementById('toastMsg');

  // Persistent data
  const defaultSave = () => ({
    bestFloors: 0,
    bestAmount: 0,
    totalCoins: 0,
    totalAmount: 0,
    plays: 0,
    bestPerfectStreak: 0,
    muted: false,
  });

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return {
        bestFloors: Math.max(0, Number(parsed.bestFloors) || 0),
        bestAmount: Math.max(0, Number(parsed.bestAmount) || 0),
        totalCoins: Math.max(0, Number(parsed.totalCoins) || 0),
        totalAmount: Math.max(0, Number(parsed.totalAmount) || 0),
        plays: Math.max(0, Number(parsed.plays) || 0),
        bestPerfectStreak: Math.max(0, Number(parsed.bestPerfectStreak) || 0),
        muted: Boolean(parsed.muted),
      };
    } catch {
      return defaultSave();
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage errors (private mode, quota)
    }
  }

  const save = loadSave();

  // Audio synthesizer (Web Audio API, zero external assets)
  class CoinAudio {
    constructor() {
      this.ctx = null;
      this.noiseBuf = null;
      this.lastWobbleAt = 0;
    }

    ensure() {
      if (save.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.noiseBuf = this.makeNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    makeNoiseBuffer(ac) {
      const len = Math.floor(ac.sampleRate * 0.25);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    playRelease() {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playClink(pitchScale = 1, volume = 0.22, bright = false) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const jitter = 0.96 + Math.random() * 0.08;
      const base = pitchScale * jitter;

      // Metallic inharmonic partials resembling nickel-silver 100-won coin
      const partials = bright
        ? [2680, 4120, 5690, 7420]
        : [2320, 3680, 5140, 6680];
      const amps = [0.46, 0.34, 0.22, 0.12];
      const decays = bright ? [0.28, 0.22, 0.16, 0.11] : [0.18, 0.14, 0.1, 0.07];

      partials.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * base, now);
        osc.frequency.exponentialRampToValueAtTime(freq * base * 0.992, now + decays[i]);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume * amps[i], now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + decays[i] + 0.02);
      });

      // Tiny contact click noise
      if (this.noiseBuf) {
        const src = ac.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 4200 * base;
        filter.Q.value = 2.6;
        const ng = ac.createGain();
        ng.gain.setValueAtTime(volume * 0.32, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        src.connect(filter).connect(ng).connect(ac.destination);
        src.start(now);
        src.stop(now + 0.03);
      }
    }

    playPerfect(streak) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
      const f = scale[Math.min(Math.max(0, streak - 1), scale.length - 1)];
      [1, 1.5].forEach((mult, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.035;
        osc.frequency.setValueAtTime(f * mult, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.12 : 0.06, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(gain).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playWobble(intensity = 0.5) {
      const ac = this.ensure();
      if (!ac) return;
      const ms = performance.now();
      if (ms - this.lastWobbleAt < 260) return;
      this.lastWobbleAt = ms;
      this.playClink(0.76 + intensity * 0.08, 0.08 + intensity * 0.06, false);
    }

    playCollapse(coinCount) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;

      // Low table thump
      const thud = ac.createOscillator();
      const tg = ac.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(145, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      tg.gain.setValueAtTime(0.28, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      thud.connect(tg).connect(ac.destination);
      thud.start(now);
      thud.stop(now + 0.3);

      // Cascading clatter of falling coins
      const hits = Math.min(28, Math.max(8, Math.round(coinCount * 1.15 + 6)));
      for (let i = 0; i < hits; i++) {
        const delay = 0.06 + i * (0.025 + Math.random() * 0.045) + Math.random() * 0.12;
        const vol = Math.max(0.035, 0.18 * (1 - i / (hits * 1.28)));
        const pitch = 0.72 + Math.random() * 0.62;
        setTimeout(() => {
          if (!save.muted && this.ctx) {
            this.playClink(pitch, vol, Math.random() > 0.78);
          }
        }, delay * 1000);
      }
    }

    playRecordFanfare() {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = [659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const t = now + i * 0.095;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(gain).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
  }

  const audio = new CoinAudio();

  // Rank & Altitude definitions
  function getRank(floors) {
    if (floors <= 0) return { title: '동전 구경꾼', quote: '일단 한 층부터 올려 봅시다!' };
    if (floors <= 4) return { title: '저금통 입문자', quote: '소중한 첫 백원 탑이 시작됐어요.' };
    if (floors <= 9) return { title: '거스름돈 정리러', quote: '편의점 카운터에서 박수 나올 실력!' };
    if (floors <= 14) return { title: '책상 위 수전증', quote: '손끝의 떨림까지 예술로 승화 중.' };
    if (floors <= 21) return { title: '백원탑 견습 장인', quote: '무게중심 감각이 깨어나기 시작했어요.' };
    if (floors <= 29) return { title: '외줄타기 균형사', quote: '아슬아슬함이 곧 짜릿함의 증거.' };
    if (floors <= 39) return { title: '전설의 동전 균형사', quote: '숨 참고 쌓는 진정한 손끝의 달인.' };
    if (floors <= 54) return { title: '중력 무시 도사', quote: '물리 법칙이 잠시 눈을 감았습니다.' };
    return { title: '인간 수평계 지존', quote: '이 탑을 보러 동네 사람들이 몰려듭니다.' };
  }

  const MILESTONES = [
    { floors: 10, label: '창문 높이 돌파!' },
    { floors: 20, label: '지붕 위로 진입!' },
    { floors: 30, label: '구름 위 도전!' },
    { floors: 45, label: '우주 대기권 진입!' },
    { floors: 60, label: '전설의 성층권!' },
  ];

  // Utility helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const formatWon = (n) => `${n.toLocaleString('ko-KR')}원`;

  function colorLerp(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  // Atmospheric particles (dust motes & stars)
  const dustMotes = Array.from({ length: 24 }, () => ({
    x: Math.random() * VW,
    y: Math.random() * VH,
    r: 1 + Math.random() * 2.1,
    vy: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.14 + Math.random() * 0.25,
  }));

  const stars = Array.from({ length: 46 }, () => ({
    x: Math.random() * VW,
    y: Math.random() * (VH * 0.85),
    r: 0.8 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
  }));

  // Game state
  const state = {
    mode: 'title', // 'title' | 'playing' | 'tipping' | 'collapsed' | 'result'
    time: 0,
    coins: [], // { x, localDx, seed, shiny, squash, squashVel, edgeSeed, isPerfect }
    joints: [], // { ratio, comX, supportX, dir }
    worstRatio: 0, // signed (-1..+1+): negative leans left, positive leans right
    worstJointIdx: -1, // -1 means pedestal joint
    maxDangerPct: 0,
    leanAngle: 0,
    leanVel: 0,
    cameraY: 0,
    targetCameraY: 0,
    shake: 0,
    hitStop: 0,

    // Hand & active falling coin
    handPhase: 0,
    handX: CENTER_X,
    handCenter: CENTER_X,
    handOpen: 0, // 0 closed pinching, 1 open released
    falling: null, // { x, y, vy, angle, seed, shiny }
    nextSeed: 1,

    // Scoring & streaks
    floors: 0,
    perfectStreak: 0,
    bestPerfectThisRun: 0,
    isNewRecord: false,
    failReason: '',
    failDir: 1,
    breakJoint: -1,
    lastRunSnapshot: null, // for PNG certificate generation

    // Tipping & collapse physics
    tipTimer: 0,
    tipAngle: 0,
    tipVel: 0,
    collapseTimer: 0,
    debris: [], // { x, y, vx, vy, angle, vAngle, spin, vSpin, seed, shiny, bounces, resting }

    // FX
    particles: [],
    popups: [],
    shownMilestones: new Set(),
  };

  function makeCoinAppearance() {
    const seed = Math.random();
    return {
      seed,
      // Subtle metallic patina variation (mint shiny, neutral silver, slightly warm vintage)
      shiny: seed > 0.72 ? 1 : seed < 0.2 ? -1 : 0,
      edgeTickOffset: Math.floor(Math.random() * 14),
    };
  }

  let currentHandCoin = makeCoinAppearance();

  function recomputeBalance() {
    const n = state.coins.length;
    state.joints = [];
    if (n === 0) {
      state.worstRatio = 0;
      state.worstJointIdx = -1;
      return;
    }

    let worstAbs = 0;
    let worstSigned = 0;
    let worstIdx = -1;

    let sumX = 0;
    let count = 0;

    // Walk top-to-bottom to calculate exact center of mass above each supporting joint
    for (let k = n - 2; k >= -1; k--) {
      const aboveCoin = state.coins[k + 1];
      sumX += aboveCoin.x;
      count += 1;

      const comX = sumX / count;
      const supportX = k === -1 ? CENTER_X : state.coins[k].x;
      const supportHalf = k === -1 ? BASE_SUPPORT_HALF : COIN_SUPPORT_HALF;
      const ratio = (comX - supportX) / supportHalf;
      state.joints[k + 1] = { ratio, comX, supportX, dir: ratio >= 0 ? 1 : -1 };

      if (Math.abs(ratio) > worstAbs) {
        worstAbs = Math.abs(ratio);
        worstSigned = ratio;
        worstIdx = k;
      }
    }

    state.worstRatio = worstSigned;
    state.worstJointIdx = worstIdx;
    const pct = Math.min(100, Math.round(worstAbs * 100));
    if (pct > state.maxDangerPct && worstAbs < 1) {
      state.maxDangerPct = pct;
    }
  }

  function updateHUD() {
    hudFloors.textContent = `${state.floors}층`;
    hudAmount.textContent = formatWon(state.floors * 100);
    hudBest.textContent = `${save.bestFloors}층`;
    hudBestAmt.textContent = formatWon(save.bestAmount);
    hudTotal.textContent = formatWon(save.totalAmount);
    hudPlays.textContent = `도전 ${save.plays}회`;

    // Balance bar
    const absR = Math.abs(state.worstRatio);
    const clampedR = clamp(state.worstRatio, -1.05, 1.05);
    const dotPct = 50 + clamp(clampedR, -1, 1) * 44;
    balanceDot.style.left = `${dotPct}%`;
    const meterVal = Math.round(clamp(state.worstRatio, -1, 1) * 100);
    balanceMeter.setAttribute('aria-valuenow', String(meterVal));

    balanceWrap.classList.remove('is-warn', 'is-danger');
    if (absR >= 0.72) {
      balanceWrap.classList.add('is-danger');
      balanceState.textContent = state.worstRatio < 0 ? '위험! ←' : '위험! →';
    } else if (absR >= 0.44) {
      balanceWrap.classList.add('is-warn');
      balanceState.textContent = state.worstRatio < 0 ? '기움 ←' : '기움 →';
    } else {
      balanceState.textContent = state.floors === 0 ? '대기' : '안정';
    }

    if (save.plays > 0) {
      titleBestBox.hidden = false;
      titleBestFloors.textContent = `${save.bestFloors}층`;
      titleTotalAmt.textContent = formatWon(save.totalAmount);
    } else {
      titleBestBox.hidden = true;
    }
  }

  function updateMuteUI() {
    muteBtn.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', save.muted ? '효과음 켜기' : '효과음 끄기');
    muteIcon.textContent = save.muted ? '🔇' : '🔊';
    muteLabel.textContent = save.muted ? '음소거' : '소리';
  }

  // World positions for coin stack (resting top surface height)
  function stackTopY() {
    return BASE_Y - state.coins.length * COIN_H;
  }

  function coinVisualTransform(idx) {
    const n = state.coins.length;
    const coin = state.coins[idx];
    const baseY = BASE_Y - idx * COIN_H - COIN_H / 2;

    // Height factor for smooth curved sway
    const h = idx + 1;
    const normH = Math.max(1, n);
    const flex = Math.pow(h / Math.max(6, normH), 1.35);

    // Additional localized tipping bend above break joint during tipping animation
    let tipShiftX = 0;
    let tipShiftY = 0;
    let tipRot = 0;

    if (state.mode === 'tipping' && idx > state.breakJoint) {
      const pivotY = state.breakJoint === -1
        ? BASE_Y
        : BASE_Y - (state.breakJoint + 1) * COIN_H;
      const pivotX = state.breakJoint === -1
        ? CENTER_X
        : state.coins[state.breakJoint].x;
      const dx = coin.x - pivotX;
      const dy = baseY - pivotY;
      const cos = Math.cos(state.tipAngle);
      const sin = Math.sin(state.tipAngle);
      tipShiftX = (dx * cos - dy * sin) - dx;
      tipShiftY = (dx * sin + dy * cos) - dy;
      tipRot = state.tipAngle;
    }

    const leanShift = Math.sin(state.leanAngle) * (h * COIN_H * 0.48 + flex * 8);
    const rot = state.leanAngle * (0.28 + 0.72 * flex) + tipRot;
    const squashOffset = (1 - coin.squash) * 6;

    return {
      x: coin.x + leanShift + tipShiftX,
      y: baseY + tipShiftY + squashOffset,
      rot,
      squash: coin.squash,
    };
  }

  function addPopup(text, x, y, color = '#ffe08a', size = 20, life = 0.9) {
    state.popups.push({ text, x, y, vy: -52, color, size, life, maxLife: life });
  }

  function addSparks(x, y, count = 10, gold = false) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI;
      const speed = 75 + Math.random() * 190;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        r: 2 + Math.random() * 3.2,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color: gold
          ? (Math.random() > 0.35 ? '#ffe38e' : '#ffbd3a')
          : (Math.random() > 0.5 ? '#eef5fc' : '#ffd573'),
      });
    }
  }

  function startGame() {
    audio.ensure();
    state.mode = 'playing';
    state.coins = [];
    state.joints = [];
    state.worstRatio = 0;
    state.worstJointIdx = -1;
    state.maxDangerPct = 0;
    state.leanAngle = 0;
    state.leanVel = 0;
    state.cameraY = 0;
    state.targetCameraY = 0;
    state.shake = 0;
    state.hitStop = 0;
    state.handPhase = Math.random() * Math.PI * 2;
    state.handCenter = CENTER_X;
    state.handX = CENTER_X;
    state.handOpen = 0;
    state.falling = null;
    state.floors = 0;
    state.perfectStreak = 0;
    state.bestPerfectThisRun = 0;
    state.isNewRecord = false;
    state.failReason = '';
    state.breakJoint = -1;
    state.tipTimer = 0;
    state.tipAngle = 0;
    state.tipVel = 0;
    state.collapseTimer = 0;
    state.debris = [];
    state.particles = [];
    state.popups = [];
    state.shownMilestones.clear();
    currentHandCoin = makeCoinAppearance();

    titleOverlay.hidden = true;
    resultOverlay.hidden = true;
    toastMsg.hidden = true;
    updateHUD();
  }

  function dropCoin() {
    if (state.mode !== 'playing' || state.falling) return;
    audio.playRelease();
    const dropY = stackTopY() - DROP_CLEAR;
    state.falling = {
      x: state.handX,
      y: dropY,
      vy: 140,
      angle: 0,
      ...currentHandCoin,
    };
    state.handOpen = 1;
    currentHandCoin = makeCoinAppearance();
  }

  function triggerTipping(reason, dir, jointIdx) {
    state.mode = 'tipping';
    state.failReason = reason;
    state.failDir = dir >= 0 ? 1 : -1;
    state.breakJoint = jointIdx;
    state.tipTimer = 0;
    state.tipAngle = state.leanAngle * 0.4;
    state.tipVel = state.failDir * 1.15;
    state.shake = 7;
    audio.playWobble(1);
    addPopup('어어?!', CENTER_X + state.failDir * 44, stackTopY() - 56, '#ff8d70', 26, 0.75);
  }

  function spawnDebrisFromStack(extraCoin = null) {
    state.debris = [];
    const n = state.coins.length;
    const baseBreak = Math.max(0, state.breakJoint);

    for (let i = 0; i < n; i++) {
      const t = coinVisualTransform(i);
      const isUpper = i > state.breakJoint;
      const heightRatio = (i + 1) / Math.max(1, n);
      const sideBoost = isUpper
        ? state.failDir * (140 + heightRatio * 230 + Math.random() * 90)
        : state.failDir * (28 + Math.random() * 110) * (0.4 + (i - baseBreak + 4) * 0.08);
      state.debris.push({
        x: t.x,
        y: t.y,
        vx: sideBoost + (Math.random() - 0.5) * 140,
        vy: -(80 + Math.random() * 170) - (isUpper ? heightRatio * 90 : 0),
        angle: t.rot,
        vAngle: (Math.random() - 0.5) * 11 + state.failDir * (2.5 + Math.random() * 5),
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 9),
        shiny: state.coins[i].shiny,
        edgeTickOffset: state.coins[i].edgeTickOffset,
        bounces: 0,
        resting: false,
      });
    }

    if (extraCoin) {
      state.debris.push({
        x: extraCoin.x,
        y: extraCoin.y,
        vx: extraCoin.vx,
        vy: extraCoin.vy,
        angle: extraCoin.angle || 0,
        vAngle: extraCoin.vAngle || 9,
        spin: 0.4,
        vSpin: 10,
        shiny: extraCoin.shiny,
        edgeTickOffset: extraCoin.edgeTickOffset,
        bounces: 0,
        resting: false,
      });
    }

    // Clear logical stack so debris takes over rendering
    state.coins = [];
  }

  function enterCollapse(extraCoin = null, stableOffsets = null) {
    state.mode = 'collapsed';
    state.collapseTimer = 0;
    state.shake = 14;
    state.hitStop = 0.055;
    const savedOffsets = stableOffsets || state.coins.map((c) => c.x - CENTER_X);
    const coinCount = state.floors;
    audio.playCollapse(coinCount);
    spawnDebrisFromStack(extraCoin);
    addPopup('와르르!', CENTER_X, Math.max(stackTopY() - 20, BASE_Y - state.cameraY - 220), '#ff7e5f', 36, 1.15);

    // Finalize stats & save BEFORE snapshotting for the PNG certificate
    const prevBest = save.bestFloors;
    state.isNewRecord = state.floors > prevBest && state.floors > 0;
    if (state.isNewRecord) {
      save.bestFloors = state.floors;
      save.bestAmount = state.floors * 100;
    }
    save.totalCoins += state.floors;
    save.totalAmount = save.totalCoins * 100;
    save.plays += 1;
    if (state.bestPerfectThisRun > save.bestPerfectStreak) {
      save.bestPerfectStreak = state.bestPerfectThisRun;
    }
    persistSave();
    updateHUD();

    state.lastRunSnapshot = {
      floors: state.floors,
      amount: state.floors * 100,
      bestFloors: save.bestFloors,
      totalAmount: save.totalAmount,
      perfectStreak: state.bestPerfectThisRun,
      maxDangerPct: state.maxDangerPct,
      isNewRecord: state.isNewRecord,
      reason: state.failReason,
      offsets: savedOffsets,
      date: new Date(),
    };
  }

  function showResult() {
    state.mode = 'result';
    const rank = getRank(state.floors);
    newRecordBadge.hidden = !state.isNewRecord;
    rankBadge.textContent = rank.title;
    resultTitle.textContent = `${state.floors}층`;
    resultAmount.textContent = `탑 금액 ${formatWon(state.floors * 100)}`;
    resultReason.textContent = state.failReason || '무게중심이 무너졌습니다';
    resBest.textContent = `${save.bestFloors}층`;
    resTotal.textContent = formatWon(save.totalAmount);
    resPerfect.textContent = `${state.bestPerfectThisRun}회`;
    resTilt.textContent = `${state.maxDangerPct}%`;
    resultOverlay.hidden = false;
    toastMsg.hidden = true;
    if (state.isNewRecord) {
      audio.playRecordFanfare();
    }
  }

  function handleCoinLanding(coin) {
    const n = state.coins.length;
    const targetY = BASE_Y - n * COIN_H - COIN_H / 2;
    const supportX = n === 0 ? CENTER_X : state.coins[n - 1].x;
    const dx = coin.x - supportX;
    const absDx = Math.abs(dx);

    // Total miss or rim graze that flies straight off
    if (absDx > COIN_HALF_W * CATCH_FACTOR) {
      const dir = dx >= 0 ? 1 : -1;
      const reason = n === 0
        ? '받침대 밖으로 빗나갔어요!'
        : (dir < 0 ? '왼쪽으로 빗나가며 탑이 붕괴!' : '오른쪽으로 빗나가며 탑이 붕괴!');
      state.failReason = reason;
      state.failDir = dir;
      state.breakJoint = Math.max(-1, n - 4);
      addSparks(coin.x, targetY, 8, false);
      enterCollapse({
        x: coin.x,
        y: targetY,
        vx: dir * (160 + absDx * 1.4),
        vy: -190,
        angle: 0.2 * dir,
        vAngle: 12 * dir,
        shiny: coin.shiny,
        edgeTickOffset: coin.edgeTickOffset,
      });
      return;
    }

    // Coin lands onto the tower
    const isPerfect = absDx <= PERFECT_DX;
    const isGood = !isPerfect && absDx <= GOOD_DX;

    const placed = {
      x: isPerfect ? lerp(coin.x, supportX, 0.35) : coin.x,
      localDx: dx,
      shiny: coin.shiny,
      edgeTickOffset: coin.edgeTickOffset,
      squash: 0.72,
      squashVel: 0,
      isPerfect,
    };

    state.coins.push(placed);
    state.floors = state.coins.length;

    // Feedback & streak
    const pitchScale = 0.94 + Math.min(state.floors, 40) * 0.014;
    if (isPerfect) {
      state.perfectStreak += 1;
      if (state.perfectStreak > state.bestPerfectThisRun) {
        state.bestPerfectThisRun = state.perfectStreak;
      }
      state.leanVel *= 0.3;
      state.leanAngle *= 0.55;
      audio.playClink(pitchScale * 1.06, 0.24, true);
      audio.playPerfect(state.perfectStreak);
      addSparks(placed.x, targetY - COIN_H * 0.3, 14, true);
      const label = state.perfectStreak >= 2 ? `칼각 ×${state.perfectStreak}!` : '칼각 +100원!';
      addPopup(label, placed.x, targetY - 26, '#ffe07a', 21, 0.85);
    } else if (isGood) {
      state.perfectStreak = 0;
      audio.playClink(pitchScale, 0.21, false);
      addSparks(placed.x, targetY - COIN_H * 0.2, 6, false);
      addPopup('+100원', placed.x, targetY - 22, '#eaf2fa', 16, 0.62);
    } else {
      state.perfectStreak = 0;
      audio.playClink(pitchScale * 0.92, 0.24, false);
      addSparks(placed.x, targetY - COIN_H * 0.2, 8, false);
      addPopup('아슬!', placed.x, targetY - 24, '#ffab78', 18, 0.72);
    }

    // Impact torque impulse
    state.leanVel += (dx / COIN_HALF_W) * (0.48 + Math.min(state.floors, 30) * 0.016);
    state.shake = Math.min(6, 1.8 + absDx * 0.08);

    // Check altitude milestones
    for (const ms of MILESTONES) {
      if (state.floors === ms.floors && !state.shownMilestones.has(ms.floors)) {
        state.shownMilestones.add(ms.floors);
        addPopup(`${ms.floors}층 · ${ms.label}`, CENTER_X, targetY - 62, '#ffe89c', 22, 1.45);
      }
    }

    recomputeBalance();
    updateHUD();

    // Update hand orbit center smoothly toward top of stack so drops stay fair
    const desiredCenter = clamp(placed.x * 0.52 + CENTER_X * 0.48, 165, VW - 165);
    state.handCenter = desiredCenter;

    // Trigger collapse if center of mass crossed any joint edge!
    if (Math.abs(state.worstRatio) >= 1.0) {
      const dir = state.worstRatio >= 0 ? 1 : -1;
      const reason = state.worstJointIdx === -1
        ? (dir < 0 ? '바닥 무게중심이 왼쪽으로 무너졌어요!' : '바닥 무게중심이 오른쪽으로 무너졌어요!')
        : (dir < 0 ? `${state.worstJointIdx + 1}층에서 왼쪽으로 붕괴!` : `${state.worstJointIdx + 1}층에서 오른쪽으로 붕괴!`);
      triggerTipping(reason, dir, state.worstJointIdx);
      return;
    }

    // Warning rattle when close to tipping
    if (Math.abs(state.worstRatio) >= 0.72) {
      audio.playWobble(Math.abs(state.worstRatio));
    }

    // Smooth camera scroll up as tower climbs
    const desiredCam = Math.max(0, state.floors * COIN_H - 250);
    state.targetCameraY = desiredCam;
  }

  // Main update loop
  function update(dt) {
    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return;
    }

    state.time += dt;

    // Dust motes drift
    for (const m of dustMotes) {
      m.y -= m.vy * dt;
      m.x += Math.sin(state.time * 0.8 + m.phase) * 8 * dt;
      if (m.y < -20) {
        m.y = VH + 10;
        m.x = Math.random() * VW;
      }
    }

    // Camera follow
    const camTarget = (state.mode === 'collapsed' || state.mode === 'result')
      ? Math.max(0, state.cameraY - dt * 190)
      : state.targetCameraY;
    if (state.mode === 'collapsed' || state.mode === 'result') {
      state.cameraY = lerp(state.cameraY, 0, Math.min(1, dt * 2.2));
    } else {
      state.cameraY = lerp(state.cameraY, camTarget, Math.min(1, dt * 5.2));
    }

    // Screen shake decay
    state.shake = Math.max(0, state.shake - dt * 32);

    // Squash spring recovery on stacked coins
    for (const c of state.coins) {
      const f = (1 - c.squash) * 210;
      c.squashVel = (c.squashVel + f * dt) * Math.pow(0.08, dt);
      c.squash += c.squashVel * dt;
    }

    // Hand swing animation (also lively on title screen!)
    if (state.mode === 'title' || state.mode === 'playing') {
      const difficulty = state.mode === 'title' ? 0 : Math.min(1, state.floors / 32);
      const speed = state.mode === 'title'
        ? 1.55
        : 1.62 + difficulty * 1.65 + (state.floors >= 20 ? Math.sin(state.time * 0.7) * 0.18 : 0);
      const amp = state.mode === 'title'
        ? 105
        : 120 + Math.min(54, state.floors * 2.1);

      state.handPhase += dt * speed;
      const jitter = (state.mode === 'playing' && state.floors >= 14)
        ? Math.sin(state.time * 13.5) * Math.min(5.5, (state.floors - 13) * 0.35)
        : 0;
      state.handX = clamp(
        state.handCenter + Math.sin(state.handPhase) * amp + jitter,
        58,
        VW - 58
      );
      state.handOpen = Math.max(0, state.handOpen - dt * 4.5);
    }

    // Tower lean spring-damper physics
    if (state.mode === 'playing' || state.mode === 'title') {
      const absR = Math.abs(state.worstRatio);
      const targetLean = state.worstRatio * (0.045 + absR * 0.085);
      const stiffness = Math.max(8, 28 - absR * 16);
      const damping = 0.06;
      const accel = (targetLean - state.leanAngle) * stiffness;
      state.leanVel = (state.leanVel + accel * dt) * Math.pow(damping, dt);
      state.leanAngle += state.leanVel * dt;

      // Subtle breathing sway when near danger
      if (absR >= 0.55) {
        state.leanAngle += Math.sin(state.time * (5 + absR * 6)) * (absR - 0.5) * 0.012;
      }
    }

    // Falling coin physics
    if (state.falling) {
      const fc = state.falling;
      fc.vy += GRAVITY * dt;
      fc.y += fc.vy * dt;
      const targetY = BASE_Y - state.coins.length * COIN_H - COIN_H / 2;
      if (fc.y >= targetY) {
        fc.y = targetY;
        state.falling = null;
        handleCoinLanding(fc);
      }
    }

    // Tipping phase before explosion
    if (state.mode === 'tipping') {
      state.tipTimer += dt;
      state.tipVel += state.failDir * (4.6 + Math.abs(state.tipAngle) * 14) * dt;
      state.tipAngle += state.tipVel * dt;
      if (Math.abs(state.tipAngle) >= 0.58 || state.tipTimer >= 0.42) {
        enterCollapse(null);
      }
    }

    // Debris scatter physics ("와르르" collapse)
    if (state.mode === 'collapsed' || state.mode === 'result') {
      state.collapseTimer += dt;
      for (const d of state.debris) {
        if (d.resting) continue;
        d.vy += GRAVITY * 0.88 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.angle += d.vAngle * dt;
        d.spin += d.vSpin * dt;

        // Side wall bounce
        if (d.x < 28) {
          d.x = 28;
          d.vx = Math.abs(d.vx) * 0.55;
        } else if (d.x > VW - 28) {
          d.x = VW - 28;
          d.vx = -Math.abs(d.vx) * 0.55;
        }

        // Desk floor bounce
        const floorY = BASE_Y + 12 + (d.bounces % 2 === 0 ? 0 : 3);
        if (d.y >= floorY) {
          d.y = floorY;
          if (Math.abs(d.vy) > 95 && d.bounces < 4) {
            d.vy = -Math.abs(d.vy) * (0.38 + Math.random() * 0.14);
            d.vx *= 0.72;
            d.vAngle *= 0.65;
            d.vSpin *= 0.72;
            d.bounces += 1;
          } else {
            d.vy = 0;
            d.vx *= 0.82;
            d.vAngle *= 0.72;
            d.vSpin *= 0.72;
            d.angle *= 0.85;
            if (Math.abs(d.vx) < 12 && Math.abs(d.vAngle) < 0.8) {
              d.resting = true;
            }
          }
        }
      }

      if (state.mode === 'collapsed' && state.collapseTimer >= 1.25) {
        showResult();
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.vy += 680 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Floating popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.2, dt);
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
  }

  // Full-bleed edge extension variables in logical coords
  let viewLeft = 0;
  let viewRight = VW;
  let viewTop = 0;
  let viewBottom = VH;

  // Rendering helpers
  function drawBackground() {
    const bw = viewRight - viewLeft;
    const bh = viewBottom - viewTop;

    // Altitude transitions smoothly from warm desk -> night window -> dusk sky -> space!
    const altFloors = state.mode === 'collapsed' || state.mode === 'result'
      ? Math.max(0, state.cameraY / COIN_H)
      : state.floors;
    const t = clamp(altFloors / 45, 0, 1);

    let topColor;
    let midColor;
    let botColor;
    if (t < 0.35) {
      const k = t / 0.35;
      topColor = colorLerp('#1a1511', '#1a2030', k);
      midColor = colorLerp('#2d2219', '#2b2d3f', k);
      botColor = colorLerp('#1a1410', '#1d1c22', k);
    } else if (t < 0.72) {
      const k = (t - 0.35) / 0.37;
      topColor = colorLerp('#1a2030', '#141d3c', k);
      midColor = colorLerp('#2b2d3f', '#243054', k);
      botColor = colorLerp('#1d1c22', '#262438', k);
    } else {
      const k = (t - 0.72) / 0.28;
      topColor = colorLerp('#141d3c', '#090d1f', k);
      midColor = colorLerp('#243054', '#131b38', k);
      botColor = colorLerp('#262438', '#15192e', k);
    }

    const bgGrad = ctx.createLinearGradient(0, viewTop, 0, viewBottom);
    bgGrad.addColorStop(0, topColor);
    bgGrad.addColorStop(0.58, midColor);
    bgGrad.addColorStop(1, botColor);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(viewLeft, viewTop, bw, bh);

    // Stars appear gently from 12 floors upward
    const starAlpha = clamp((altFloors - 10) / 18, 0, 1);
    if (starAlpha > 0.02) {
      for (const s of stars) {
        const twinkle = 0.5 + 0.5 * Math.sin(state.time * 2.2 + s.phase);
        const sy = (s.y + state.cameraY * 0.08) % (VH * 0.85);
        ctx.fillStyle = `rgba(255, 244, 214, ${starAlpha * (0.25 + twinkle * 0.65)})`;
        ctx.beginPath();
        ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft clouds at 18~42 floors
    const cloudAlpha = clamp(Math.sin(clamp((altFloors - 14) / 30, 0, 1) * Math.PI), 0, 1) * 0.14;
    if (cloudAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 241, 218, ${cloudAlpha})`;
      const cyBase = (state.cameraY * 0.22) % 360;
      drawCloud(80, 180 + cyBase, 1.05);
      drawCloud(390, 310 + cyBase * 0.7, 0.9);
      drawCloud(190, 60 + cyBase * 0.4, 0.75);
    }

    // Warm pendant spotlight cone behind the tower
    const spotAlpha = lerp(0.24, 0.08, t);
    const spotGrad = ctx.createRadialGradient(CENTER_X, 180, 10, CENTER_X, 340, 380);
    spotGrad.addColorStop(0, `rgba(255, 214, 138, ${spotAlpha})`);
    spotGrad.addColorStop(0.55, `rgba(255, 190, 100, ${spotAlpha * 0.36})`);
    spotGrad.addColorStop(1, 'rgba(255, 190, 100, 0)');
    ctx.fillStyle = spotGrad;
    ctx.fillRect(viewLeft, viewTop, bw, bh);

    // Subtle desk background shelves (scroll out of view as you climb)
    const shelfOffset = state.cameraY * 0.75;
    if (shelfOffset < 420) {
      ctx.save();
      ctx.globalAlpha = clamp(1 - shelfOffset / 340, 0, 1);
      // Window frame silhouette
      ctx.fillStyle = 'rgba(255, 232, 188, 0.035)';
      ctx.fillRect(36, 150 + shelfOffset, 108, 220);
      ctx.strokeStyle = 'rgba(255, 232, 188, 0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 150 + shelfOffset, 108, 220);
      ctx.beginPath();
      ctx.moveTo(90, 150 + shelfOffset);
      ctx.lineTo(90, 370 + shelfOffset);
      ctx.moveTo(36, 260 + shelfOffset);
      ctx.lineTo(144, 260 + shelfOffset);
      ctx.stroke();

      // Right-side wall clock circle (no brand!)
      ctx.strokeStyle = 'rgba(255, 232, 188, 0.09)';
      ctx.beginPath();
      ctx.arc(412, 230 + shelfOffset, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(412, 230 + shelfOffset);
      ctx.lineTo(412, 208 + shelfOffset);
      ctx.moveTo(412, 230 + shelfOffset);
      ctx.lineTo(428, 236 + shelfOffset);
      ctx.stroke();
      ctx.restore();
    }

    // Floating dust motes
    for (const m of dustMotes) {
      ctx.fillStyle = `rgba(255, 236, 198, ${m.alpha * (1 - t * 0.6)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Altitude ruler ticks every 5 floors
    ctx.save();
    ctx.translate(0, state.cameraY);
    const startFloor = Math.max(5, Math.floor((state.cameraY - 120) / COIN_H / 5) * 5);
    const endFloor = startFloor + 45;
    ctx.font = `700 11px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let f = startFloor; f <= endFloor; f += 5) {
      const y = BASE_Y - f * COIN_H;
      if (y + state.cameraY < 75 || y + state.cameraY > VH - 40) continue;
      ctx.strokeStyle = 'rgba(255, 230, 180, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(74, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 224, 165, 0.42)';
      ctx.fillText(`${f}층`, 22, y - 9);
    }

    // Best record dashed line in world space!
    if (save.bestFloors > 0) {
      const bestY = BASE_Y - save.bestFloors * COIN_H;
      if (bestY + state.cameraY > 68 && bestY + state.cameraY < VH - 40) {
        ctx.strokeStyle = 'rgba(245, 184, 61, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(24, bestY);
        ctx.lineTo(VW - 24, bestY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffd978';
        ctx.fillText(`최고 ${save.bestFloors}층`, VW - 24, bestY - 10);
      }
    }
    ctx.restore();
  }

  function drawCloud(x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 28 * s, 0, Math.PI * 2);
    ctx.arc(x + 28 * s, y - 8 * s, 32 * s, 0, Math.PI * 2);
    ctx.arc(x + 62 * s, y, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDeskAndPedestal() {
    // Desk surface (full width bleed)
    const deskTop = BASE_Y + 10;
    const deskLeft = Math.min(0, viewLeft);
    const deskWidth = Math.max(VW, viewRight - deskLeft);
    const deskGrad = ctx.createLinearGradient(0, deskTop, 0, deskTop + 180);
    deskGrad.addColorStop(0, '#5c3c24');
    deskGrad.addColorStop(0.12, '#472d1a');
    deskGrad.addColorStop(1, '#26170d');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(deskLeft, deskTop, deskWidth, Math.max(260, viewBottom - deskTop + 40));

    // Subtle wood grain lines
    ctx.strokeStyle = 'rgba(255, 210, 160, 0.055)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const gy = deskTop + 16 + i * 21;
      ctx.beginPath();
      ctx.moveTo(deskLeft, gy);
      ctx.bezierCurveTo(CENTER_X - 120, gy + (i % 2 === 0 ? 4 : -4), CENTER_X + 120, gy - (i % 2 === 0 ? 3 : -3), deskLeft + deskWidth, gy);
      ctx.stroke();
    }

    // Desk edge highlight
    ctx.fillStyle = 'rgba(255, 224, 178, 0.16)';
    ctx.fillRect(deskLeft, deskTop, deskWidth, 2.5);

    // Green desk coaster / stacking mat beneath the tower
    const px = CENTER_X - PEDESTAL_W / 2;
    const py = BASE_Y - 1;

    // Pedestal drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(CENTER_X, BASE_Y + PEDESTAL_H - 1, PEDESTAL_W * 0.56, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden coaster rim side
    const rimGrad = ctx.createLinearGradient(px, py, px + PEDESTAL_W, py);
    rimGrad.addColorStop(0, '#3e2613');
    rimGrad.addColorStop(0.28, '#8d5b32');
    rimGrad.addColorStop(0.55, '#b67d4a');
    rimGrad.addColorStop(0.84, '#7a4d28');
    rimGrad.addColorStop(1, '#341f0f');
    ctx.fillStyle = rimGrad;
    roundRectPath(px, py + 4, PEDESTAL_W, PEDESTAL_H - 2, 10);
    ctx.fill();

    // Coaster top felt surface
    ctx.fillStyle = '#2f5a44';
    ctx.beginPath();
    ctx.ellipse(CENTER_X, py + 4, PEDESTAL_W / 2, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 150, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(CENTER_X, py + 4, PEDESTAL_W / 2 - 4, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Live Center-of-Mass plumb marker on coaster edge
    if (state.coins.length > 0 && (state.mode === 'playing' || state.mode === 'tipping')) {
      const markerX = CENTER_X + clamp(state.worstRatio, -1.05, 1.05) * (PEDESTAL_W * 0.42);
      const absR = Math.abs(state.worstRatio);
      const color = absR >= 0.72 ? '#ff6b4a' : absR >= 0.44 ? '#f5b83d' : '#65d896';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(markerX, py + 12);
      ctx.lineTo(markerX - 5, py + 21);
      ctx.lineTo(markerX + 5, py + 21);
      ctx.closePath();
      ctx.fill();
    }

    // Center tick
    ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.fillRect(CENTER_X - 1, py + 11, 2, 7);

    // Shadow of bottom coin on felt coaster
    if (state.coins.length > 0) {
      const baseCoinX = coinVisualTransform(0).x;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(baseCoinX, py + 4, COIN_HALF_W * 0.96, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Draw a crisp metallic 100-won coin in side-profile cylinder view
  function drawSideCoin(x, y, rot, squash, shiny, edgeTickOffset, highlightTop = false, isWarning = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const sx = 1 + (1 - squash) * 0.12;
    const sy = squash;
    ctx.scale(sx, sy);

    const hw = COIN_HALF_W;
    const hh = COIN_H / 2;
    const ellRy = 5.4;

    // Color tones based on subtle mint/vintage patina
    const cDark = shiny > 0 ? '#657587' : shiny < 0 ? '#6a6257' : '#5e6b78';
    const cMid = shiny > 0 ? '#d8e3ee' : shiny < 0 ? '#bdb5a6' : '#c0ccd7';
    const cHi = shiny > 0 ? '#ffffff' : shiny < 0 ? '#e6dccb' : '#f2f7fc';
    const cRim = shiny > 0 ? '#9eb0c2' : shiny < 0 ? '#918778' : '#8d9ba8';

    // Side cylinder metallic gradient
    const sideGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
    sideGrad.addColorStop(0, cDark);
    sideGrad.addColorStop(0.16, cMid);
    sideGrad.addColorStop(0.32, cHi);
    sideGrad.addColorStop(0.55, cMid);
    sideGrad.addColorStop(0.82, cRim);
    sideGrad.addColorStop(1, '#434d58');

    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(-hw, -hh);
    ctx.lineTo(-hw, hh);
    ctx.ellipse(0, hh, hw, ellRy, 0, Math.PI, 0, true);
    ctx.lineTo(hw, -hh);
    ctx.closePath();
    ctx.fill();

    // Subtle reeded edge ridges along coin circumference
    ctx.strokeStyle = 'rgba(42, 52, 64, 0.34)';
    ctx.lineWidth = 1;
    const ticks = 22;
    for (let i = 1; i < ticks; i++) {
      const a = Math.PI * (i / ticks);
      const tx = -Math.cos(a) * (hw - 1.5);
      const yOff = Math.sin(a) * (ellRy - 0.5);
      ctx.beginPath();
      ctx.moveTo(tx, -hh + yOff * 0.45 + 1);
      ctx.lineTo(tx, hh + yOff - 0.8);
      ctx.stroke();
    }

    // Center glint line
    ctx.strokeStyle = shiny > 0 ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hw + 3, -hh + 2.5);
    ctx.lineTo(hw - 3, -hh + 2.5);
    ctx.stroke();

    // Subtle bottom seam shadow
    ctx.strokeStyle = isWarning ? 'rgba(255, 107, 74, 0.88)' : 'rgba(30, 38, 46, 0.55)';
    ctx.lineWidth = isWarning ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.ellipse(0, hh, hw, ellRy, 0, 0, Math.PI);
    ctx.stroke();

    // Top face ellipse (shows rim & subtle fictional "100" hint)
    const topGrad = ctx.createLinearGradient(-hw, -hh - ellRy, hw, -hh + ellRy);
    topGrad.addColorStop(0, cRim);
    topGrad.addColorStop(0.35, cHi);
    topGrad.addColorStop(0.75, cMid);
    topGrad.addColorStop(1, cDark);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(0, -hh, hw, ellRy, 0, 0, Math.PI * 2);
    ctx.fill();

    if (highlightTop) {
      // Crisp engraved rim line on top coin
      ctx.strokeStyle = 'rgba(72, 86, 102, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -hh, hw - 6, ellRy - 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp side edge badge ("100" engraved softly every coin)
    ctx.fillStyle = 'rgba(42, 52, 66, 0.55)';
    ctx.font = `800 9.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', 0, 2);

    ctx.restore();
  }

  // Draw a stylized round 100-won coin face (for hand-held & falling coin, NO real brand/person!)
  function drawFaceCoin(x, y, radius, angle = 0, shiny = 0, scaleX = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scaleX, 1);

    // Metallic thickness rim
    ctx.fillStyle = '#53606e';
    ctx.beginPath();
    ctx.arc(0, 3, radius, 0, Math.PI * 2);
    ctx.fill();

    // Main face
    const faceGrad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.32, radius * 0.1, 0, 0, radius);
    if (shiny > 0) {
      faceGrad.addColorStop(0, '#ffffff');
      faceGrad.addColorStop(0.5, '#d9e5f0');
      faceGrad.addColorStop(1, '#7c8d9e');
    } else if (shiny < 0) {
      faceGrad.addColorStop(0, '#eee4d2');
      faceGrad.addColorStop(0.55, '#c2b8a6');
      faceGrad.addColorStop(1, '#766d5e');
    } else {
      faceGrad.addColorStop(0, '#f4f8fc');
      faceGrad.addColorStop(0.52, '#c5d1dc');
      faceGrad.addColorStop(1, '#748391');
    }
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner milled ring
    ctx.strokeStyle = 'rgba(52, 64, 76, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    // Tiny decorative crown/star dots (fictional mint design!)
    ctx.fillStyle = 'rgba(56, 68, 82, 0.55)';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * 0.92, Math.sin(a) * radius * 0.92, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center "100" + "백원"
    ctx.fillStyle = '#2d3742';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(radius * 0.62)}px ${FONT_STACK}`;
    ctx.fillText('100', 0, -2);
    ctx.font = `700 ${Math.round(radius * 0.25)}px ${FONT_STACK}`;
    ctx.fillStyle = 'rgba(45, 55, 66, 0.72)';
    ctx.fillText('백원', 0, radius * 0.43);

    // Specular sheen arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, -Math.PI * 0.78, -Math.PI * 0.28);
    ctx.stroke();

    ctx.restore();
  }

  // Draw playful illustrated swinging hand holding the next coin
  function drawHandAndCoin() {
    if (state.mode !== 'playing' && state.mode !== 'title') return;
    const topY = stackTopY();
    const dropY = topY - DROP_CLEAR;
    const hx = state.handX;
    const handWorldY = dropY - 22;

    // Subtle vertical drop guide line
    if (state.mode === 'playing' && !state.falling) {
      const guideAlpha = clamp(0.45 - state.floors * 0.005, 0.14, 0.45);
      const grad = ctx.createLinearGradient(0, dropY + 14, 0, topY);
      grad.addColorStop(0, `rgba(255, 232, 165, ${guideAlpha})`);
      grad.addColorStop(1, `rgba(255, 232, 165, ${guideAlpha * 0.25})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(hx, dropY + 14);
      ctx.lineTo(hx, topY - 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny landing reticle on top surface
      const targetX = state.coins.length === 0 ? CENTER_X : coinVisualTransform(state.coins.length - 1).x;
      const dx = Math.abs(hx - targetX);
      const isCenter = dx <= PERFECT_DX;
      ctx.fillStyle = isCenter ? 'rgba(255, 224, 118, 0.85)' : 'rgba(255, 240, 210, 0.36)';
      ctx.beginPath();
      ctx.ellipse(hx, topY - 2, isCenter ? 14 : 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Coin pinched in hand (shown when not currently falling)
    if (!state.falling) {
      drawSideCoin(hx, dropY, Math.sin(state.handPhase) * 0.04, 1, currentHandCoin.shiny, currentHandCoin.edgeTickOffset, true, false);
    }

    // Illustrated arm & sleeve coming continuously down from top edge
    ctx.save();
    ctx.translate(hx, handWorldY);
    const swingTilt = Math.cos(state.handPhase) * 0.075;
    ctx.rotate(swingTilt);

    const openSpread = state.handOpen * 12;

    // Back thumb/index finger hint
    ctx.fillStyle = '#d99e75';
    roundRectPath(-24 - openSpread, 6, 11, 26, 5);
    ctx.fill();

    // Wrist & rolled sleeve
    ctx.fillStyle = '#f2be96';
    roundRectPath(-21, -46, 42, 56, 19);
    ctx.fill();

    // Sleeve extends all the way up past top of viewport (no floating stub!)
    ctx.fillStyle = '#364d68';
    roundRectPath(-25, -720, 50, 678, 12);
    ctx.fill();
    // Subtle left/right sleeve shading
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(-19, -720, 11, 676);
    ctx.fillStyle = 'rgba(10, 18, 28, 0.18)';
    ctx.fillRect(14, -720, 11, 676);

    ctx.fillStyle = '#476484';
    roundRectPath(-24, -52, 48, 14, 5);
    ctx.fill();
    // Cute cuff stripe
    ctx.fillStyle = '#f5b83d';
    ctx.fillRect(-24, -48, 48, 3.2);

    // Wristwatch strap hint
    ctx.fillStyle = '#2a221c';
    ctx.fillRect(-21, -33, 42, 7);
    ctx.fillStyle = '#f2e8d5';
    ctx.beginPath();
    ctx.arc(0, -29.5, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Front fingers pinching left & right edges (wider so "100" stays readable!)
    ctx.fillStyle = '#f6c7a1';
    ctx.strokeStyle = '#c48960';
    ctx.lineWidth = 1.2;
    // Left thumb
    roundRectPath(-30 - openSpread, 2, 13, 27, 6);
    ctx.fill();
    ctx.stroke();
    // Right index finger
    roundRectPath(17 + openSpread, 2, 13, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Knuckle highlight
    ctx.fillStyle = 'rgba(255, 240, 224, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-23.5 - openSpread, 11, 3.3, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(23.5 + openSpread, 11.5, 3.3, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    ctx.save();
    // Micro screen shake
    if (state.shake > 0.1) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake * 0.7;
      ctx.translate(sx, sy);
    }

    drawBackground();

    // World space
    ctx.save();
    ctx.translate(0, state.cameraY);

    drawDeskAndPedestal();

    // Draw stacked coins bottom-to-top
    const n = state.coins.length;
    for (let i = 0; i < n; i++) {
      const c = state.coins[i];
      const t = coinVisualTransform(i);
      const isJointDanger = Math.abs(state.worstRatio) >= 0.72 && i === state.worstJointIdx;
      drawSideCoin(t.x, t.y, t.rot, t.squash, c.shiny, c.edgeTickOffset, i === n - 1, isJointDanger);
    }

    // Subtle Center-of-Mass plumb guide line on the leaning tower when danger >= 48%
    if (n >= 2 && (state.mode === 'playing' || state.mode === 'tipping') && Math.abs(state.worstRatio) >= 0.48) {
      const topT = coinVisualTransform(n - 1);
      const jointY = state.worstJointIdx === -1
        ? BASE_Y
        : coinVisualTransform(state.worstJointIdx).y - COIN_H * 0.45;
      const j = state.joints[state.worstJointIdx + 1];
      if (j) {
        ctx.strokeStyle = Math.abs(state.worstRatio) >= 0.72
          ? 'rgba(255, 107, 74, 0.72)'
          : 'rgba(245, 184, 61, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(j.comX + Math.sin(state.leanAngle) * 14, topT.y - 6);
        ctx.lineTo(j.comX, jointY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Falling coin with tiny motion streak
    if (state.falling) {
      const fc = state.falling;
      ctx.strokeStyle = 'rgba(255, 244, 210, 0.35)';
      ctx.lineWidth = 2;
      for (const ox of [-34, 0, 34]) {
        ctx.beginPath();
        ctx.moveTo(fc.x + ox, fc.y - 12);
        ctx.lineTo(fc.x + ox, fc.y - 12 - Math.min(44, fc.vy * 0.04));
        ctx.stroke();
      }
      drawSideCoin(fc.x, fc.y, fc.angle, 1, fc.shiny, fc.edgeTickOffset, true, false);
    }

    // Swinging hand & next coin
    drawHandAndCoin();

    // Collapsed tumbling coins ("와르르")
    for (const d of state.debris) {
      const scaleX = 0.35 + 0.65 * Math.abs(Math.cos(d.spin));
      if (Math.abs(Math.sin(d.spin)) > 0.55) {
        drawFaceCoin(d.x, d.y, 26, d.angle, d.shiny, scaleX);
      } else {
        drawSideCoin(d.x, d.y, d.angle, 0.92, d.shiny, d.edgeTickOffset, true, false);
      }
    }

    // Spark particles
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating popups
    for (const pop of state.popups) {
      const alpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.78)';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  // DPR Canvas sizing
  function resizeCanvas() {
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    // Scale logical VW×VH cleanly into actual canvas covering/containing cleanly
    const scaleX = cw / VW;
    const scaleY = ch / VH;
    const scale = Math.min(scaleX, scaleY);
    const offX = (cw - VW * scale) / 2;
    const offY = (ch - VH * scale) / 2;

    viewLeft = -offX / scale - 24;
    viewRight = (cw - offX) / scale + 24;
    viewTop = -offY / scale - 24;
    viewBottom = (ch - offY) / scale + 24;

    ctx.setTransform(scale, 0, 0, scale, offX, offY);
  }

  // Certificate PNG Generator (1080×1350 '동전 탑 장인 기록증')
  function generateCertificatePNG() {
    const snap = state.lastRunSnapshot || {
      floors: state.floors,
      amount: state.floors * 100,
      bestFloors: save.bestFloors,
      totalAmount: save.totalAmount,
      perfectStreak: state.bestPerfectThisRun,
      maxDangerPct: state.maxDangerPct,
      isNewRecord: state.isNewRecord,
      offsets: [],
      date: new Date(),
    };

    const CW = 1080;
    const CH = 1350;
    const off = document.createElement('canvas');
    off.width = CW;
    off.height = CH;
    const c = off.getContext('2d');

    // Warm ivory certificate background
    const bg = c.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#fbf5e8');
    bg.addColorStop(0.5, '#f5ebda');
    bg.addColorStop(1, '#ede0c8');
    c.fillStyle = bg;
    c.fillRect(0, 0, CW, CH);

    // Subtle concentric watermark coin rings
    c.save();
    c.strokeStyle = 'rgba(160, 128, 72, 0.08)';
    c.lineWidth = 3;
    for (let r = 140; r <= 560; r += 70) {
      c.beginPath();
      c.arc(CW / 2, 540, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();

    // Ornate outer & inner frames
    c.strokeStyle = '#332519';
    c.lineWidth = 10;
    c.strokeRect(42, 42, CW - 84, CH - 84);

    c.strokeStyle = '#c49642';
    c.lineWidth = 4;
    c.strokeRect(62, 62, CW - 124, CH - 124);

    // Corner brass squares
    const corners = [
      [62, 62], [CW - 88, 62],
      [62, CH - 88], [CW - 88, CH - 88],
    ];
    for (const [cx, cy] of corners) {
      c.fillStyle = '#c49642';
      c.fillRect(cx, cy, 26, 26);
      c.fillStyle = '#fbf5e8';
      c.fillRect(cx + 6, cy + 6, 14, 14);
    }

    // Header pill
    c.fillStyle = '#332519';
    roundRectOn(c, CW / 2 - 170, 114, 340, 50, 25);
    c.fill();
    c.fillStyle = '#ffe08a';
    c.font = `800 22px ${FONT_STACK}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('백원 균형 챌린지 공식 인증', CW / 2, 139);

    // Main title
    c.fillStyle = '#261a10';
    c.font = `900 68px ${FONT_STACK}`;
    c.fillText('동전 탑 장인 기록증', CW / 2, 232);

    // Decorative gold divider
    c.strokeStyle = '#c49642';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(150, 286);
    c.lineTo(CW - 150, 286);
    c.stroke();

    // Miniature illustration of player's actual tower!
    const towerBoxTop = 318;
    const towerBoxH = 300;
    const towerBaseY = towerBoxTop + towerBoxH - 28;
    const towerCenterX = CW / 2;

    c.fillStyle = 'rgba(51, 37, 25, 0.05)';
    roundRectOn(c, 130, towerBoxTop, CW - 260, towerBoxH, 24);
    c.fill();
    c.strokeStyle = 'rgba(196, 150, 66, 0.35)';
    c.lineWidth = 2;
    c.stroke();

    // Coaster base inside mini showcase
    c.fillStyle = '#3e5e4b';
    c.beginPath();
    c.ellipse(towerCenterX, towerBaseY + 6, 128, 12, 0, 0, Math.PI * 2);
    c.fill();

    const offsets = snap.offsets && snap.offsets.length > 0 ? snap.offsets : [];
    if (offsets.length > 0) {
      const coinH = Math.min(18, Math.max(5, Math.floor((towerBoxH - 72) / offsets.length)));
      const coinW = Math.min(168, Math.max(96, 168 - offsets.length * 0.4));
      const scaleX = 1.45;
      offsets.forEach((dx, i) => {
        const x = towerCenterX + clamp(dx * scaleX, -220, 220);
        const y = towerBaseY - i * coinH - coinH / 2;
        const g = c.createLinearGradient(x - coinW / 2, y, x + coinW / 2, y);
        g.addColorStop(0, '#697888');
        g.addColorStop(0.28, '#f0f6fc');
        g.addColorStop(0.65, '#bcc8d4');
        g.addColorStop(1, '#4b5763');
        c.fillStyle = g;
        roundRectOn(c, x - coinW / 2, y - coinH / 2, coinW, coinH, Math.min(5, coinH * 0.45));
        c.fill();
        c.strokeStyle = 'rgba(40, 50, 60, 0.35)';
        c.lineWidth = 1;
        c.stroke();
      });
    } else {
      // Emblem coin if 0 floors
      drawCertCoinEmblem(c, towerCenterX, towerBoxTop + towerBoxH / 2 - 8, 84);
    }

    // Hero floating coin emblem at right shoulder
    drawCertCoinEmblem(c, CW - 190, 396, 56);

    // Big floor count & rank
    const rank = getRank(snap.floors);
    c.fillStyle = '#8b5e18';
    c.font = `800 28px ${FONT_STACK}`;
    c.fillText(snap.isNewRecord ? '★ 개인 신기록 달성 ★' : '칭호', CW / 2, 668);

    c.fillStyle = '#24170e';
    c.font = `900 124px ${FONT_STACK}`;
    c.fillText(`${snap.floors}층`, CW / 2, 756);

    c.fillStyle = '#5c4128';
    c.font = `800 36px ${FONT_STACK}`;
    c.fillText(`탑 금액 ${formatWon(snap.amount)}`, CW / 2, 848);

    // Rank pill
    c.fillStyle = '#c48f29';
    roundRectOn(c, CW / 2 - 220, 888, 440, 64, 32);
    c.fill();
    c.fillStyle = '#fff9ec';
    c.font = `900 30px ${FONT_STACK}`;
    c.fillText(rank.title, CW / 2, 920);

    // 2×2 Stats Grid
    const stats = [
      ['최고 기록', `${snap.bestFloors}층`],
      ['누적 총 금액', formatWon(snap.totalAmount)],
      ['연속 칼각', `${snap.perfectStreak}회`],
      ['최대 기울기', `${snap.maxDangerPct}%`],
    ];
    const gx0 = 112;
    const gy0 = 986;
    const gw = 412;
    const gh = 92;
    const gap = 32;

    stats.forEach(([label, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = gx0 + col * (gw + gap);
      const sy = gy0 + row * (gh + 20);
      c.fillStyle = 'rgba(255, 252, 244, 0.88)';
      roundRectOn(c, sx, sy, gw, gh, 18);
      c.fill();
      c.strokeStyle = 'rgba(196, 150, 66, 0.45)';
      c.lineWidth = 2;
      c.stroke();

      c.fillStyle = '#7e664b';
      c.font = `700 20px ${FONT_STACK}`;
      c.fillText(label, sx + gw / 2, sy + 30);

      c.fillStyle = '#24170e';
      c.font = `900 32px ${FONT_STACK}`;
      c.fillText(val, sx + gw / 2, sy + 64);
    });

    // Quote & date
    c.fillStyle = '#5f4934';
    c.font = `700 24px ${FONT_STACK}`;
    c.fillText(`“${rank.quote}”`, CW / 2, 1218);

    const d = snap.date instanceof Date ? snap.date : new Date();
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    c.fillStyle = '#8b755b';
    c.font = `600 20px ${FONT_STACK}`;
    c.fillText(`발급 일시: ${dateStr} · 100원 동전 탑 최대한 높게 쌓기`, CW / 2, 1262);

    // Traditional vermilion stamp seal (clear of stat cards)
    c.save();
    c.translate(CW - 156, 1218);
    c.rotate(-0.14);
    c.strokeStyle = '#c83e2b';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 48, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 41, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#c83e2b';
    c.font = `900 22px ${FONT_STACK}`;
    c.fillText('장인', 0, -12);
    c.fillText('인증', 0, 15);
    c.restore();

    const filename = `coin-tower-record-${snap.floors}f.png`;
    if (off.toBlob) {
      off.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast('기록증 PNG(1080×1350)가 저장되었어요!');
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = off.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('기록증 PNG(1080×1350)가 저장되었어요!');
    }
  }

  function roundRectOn(targetCtx, x, y, w, h, r) {
    targetCtx.beginPath();
    targetCtx.moveTo(x + r, y);
    targetCtx.lineTo(x + w - r, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + r);
    targetCtx.lineTo(x + w, y + h - r);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    targetCtx.lineTo(x + r, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - r);
    targetCtx.lineTo(x, y + r);
    targetCtx.quadraticCurveTo(x, y, x + r, y);
    targetCtx.closePath();
  }

  function drawCertCoinEmblem(targetCtx, x, y, r) {
    targetCtx.save();
    targetCtx.translate(x, y);
    const g = targetCtx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#cad6e2');
    g.addColorStop(1, '#758596');
    targetCtx.fillStyle = g;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, r, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.strokeStyle = '#536270';
    targetCtx.lineWidth = 3;
    targetCtx.stroke();

    targetCtx.strokeStyle = 'rgba(255,255,255,0.6)';
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    targetCtx.stroke();

    targetCtx.fillStyle = '#2a333d';
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.font = `900 ${Math.round(r * 0.6)}px ${FONT_STACK}`;
    targetCtx.fillText('100', 0, -4);
    targetCtx.font = `700 ${Math.round(r * 0.24)}px ${FONT_STACK}`;
    targetCtx.fillText('백원', 0, r * 0.44);
    targetCtx.restore();
  }

  let toastTimer = null;
  function showToast(text) {
    toastMsg.textContent = text;
    toastMsg.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastMsg.hidden = true;
    }, 3200);
  }

  // Event handlers
  stageEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.overlay')) return;
    e.preventDefault();
    audio.ensure();
    if (state.mode === 'playing') {
      dropCoin();
    } else if (state.mode === 'collapsed' && state.collapseTimer > 0.45) {
      showResult();
    }
  });

  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  retryBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  savePngBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    generateCertificatePNG();
  });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    save.muted = !save.muted;
    persistSave();
    updateMuteUI();
    if (!save.muted) {
      audio.playClink(1.15, 0.14, true);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
      if (e.target && e.target.tagName === 'BUTTON') {
        // Allow native Enter/Space click on focused button except keep Space restarting cleanly
        if (e.code === 'Space' && state.mode === 'playing') {
          e.preventDefault();
          dropCoin();
        }
        return;
      }
      e.preventDefault();
      audio.ensure();
      if (state.mode === 'title') {
        startGame();
      } else if (state.mode === 'playing') {
        dropCoin();
      } else if (state.mode === 'collapsed' && state.collapseTimer > 0.45) {
        showResult();
      } else if (state.mode === 'result') {
        startGame();
      }
    } else if (e.code === 'KeyM') {
      save.muted = !save.muted;
      persistSave();
      updateMuteUI();
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Subtle ambient tower on title screen (3 gleaming coins)
  function seedTitleShowcase() {
    state.coins = [
      { x: CENTER_X, localDx: 0, shiny: 0, edgeTickOffset: 2, squash: 1, squashVel: 0, isPerfect: false },
      { x: CENTER_X + 6, localDx: 6, shiny: 1, edgeTickOffset: 7, squash: 1, squashVel: 0, isPerfect: false },
      { x: CENTER_X - 3, localDx: -9, shiny: -1, edgeTickOffset: 11, squash: 1, squashVel: 0, isPerfect: false },
      { x: CENTER_X + 4, localDx: 7, shiny: 0, edgeTickOffset: 4, squash: 1, squashVel: 0, isPerfect: false },
    ];
    state.floors = 0;
    state.worstRatio = 0.14;
    state.worstJointIdx = -1;
  }

  // Initialization & main RAF loop
  updateMuteUI();
  updateHUD();
  seedTitleShowcase();
  resizeCanvas();

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
