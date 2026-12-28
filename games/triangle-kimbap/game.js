(() => {
  'use strict';

  /* =========================================================================
   * Constants & Game Data (No real brands or external assets)
   * ========================================================================= */
  const ROUND_DURATION = 60.0;
  const STORAGE_KEY = 'triangle_kimbap_best_v1';
  const REVEAL_TIME = 0.88;

  const FLAVORS = [
    {
      id: 'tuna-mayo',
      name: '참치마요',
      badge: '고소함 폭발',
      bandColor: '#2f80ed',
      bandDark: '#1c57a8',
      fillColor: '#f3d9a4',
      fillAccent: '#f8f0dc',
      cond: { label: '바삭 클래식', code: 'classic', color: '#149e81', tearMult: 0.9, speedTol: 1.0, angleTol: 1.0, scoreMult: 1.0 }
    },
    {
      id: 'jeonju-bibim',
      name: '전주비빔',
      badge: '매콤달콤',
      bandColor: '#d9483b',
      bandDark: '#9e2a20',
      fillColor: '#d85732',
      fillAccent: '#f3a43b',
      cond: { label: '빡빡한 비닐!', code: 'tight', color: '#d97706', tearMult: 1.18, speedTol: 0.82, angleTol: 0.92, scoreMult: 1.18 }
    },
    {
      id: 'soy-bulgogi',
      name: '간장불고기',
      badge: '단짠 정석',
      bandColor: '#8f5a2b',
      bandDark: '#5f3918',
      fillColor: '#7a4420',
      fillAccent: '#d99a5b',
      cond: { label: '바삭 클래식', code: 'classic', color: '#149e81', tearMult: 0.95, speedTol: 0.96, angleTol: 0.98, scoreMult: 1.05 }
    },
    {
      id: 'roe-mayo',
      name: '명란마요',
      badge: '짭짤 감칠맛',
      bandColor: '#d96b88',
      bandDark: '#a23d59',
      fillColor: '#e87f95',
      fillAccent: '#fff0e6',
      cond: { label: '눅눅한 김 주의!', code: 'soggy', color: '#7c3aed', tearMult: 1.38, speedTol: 0.88, angleTol: 0.85, scoreMult: 1.25 }
    },
    {
      id: 'spicy-cheese',
      name: '매콤치즈닭',
      badge: '화끈 중독성',
      bandColor: '#e07b16',
      bandDark: '#a45208',
      fillColor: '#de4d26',
      fillAccent: '#ffd147',
      cond: { label: '빡빡한 비닐!', code: 'tight', color: '#d97706', tearMult: 1.22, speedTol: 0.80, angleTol: 0.90, scoreMult: 1.22 }
    },
    {
      id: 'ham-kimchi',
      name: '햄김치',
      badge: '실패 없는 맛',
      bandColor: '#b84336',
      bandDark: '#82281e',
      fillColor: '#e3776f',
      fillAccent: '#c43123',
      cond: { label: '눅눅한 김 주의!', code: 'soggy', color: '#7c3aed', tearMult: 1.42, speedTol: 0.85, angleTol: 0.84, scoreMult: 1.28 }
    },
    {
      id: 'egg-soy',
      name: '계란간장',
      badge: '특대 냉장본',
      bandColor: '#c99400',
      bandDark: '#8e6600',
      fillColor: '#f7c948',
      fillAccent: '#8a5a26',
      cond: { label: '냉장 특대 ×1.5', code: 'jumbo', color: '#0284c7', tearMult: 1.48, speedTol: 0.78, angleTol: 0.82, scoreMult: 1.5 }
    }
  ];

  const RANKS = [
    { min: 8500, grade: 'S+', cls: 'rank-sp', title: '편의점 인간 봉지절단기', comment: '공장에서도 스카우트하러 올 전설의 손끝입니다!', seal: '전설 인정' },
    { min: 6000, grade: 'S',  cls: 'rank-s',  title: '삼각김밥 개봉 장인',     comment: '김이 예술 작품처럼 바삭하게 살아있습니다!', seal: '장인 인정' },
    { min: 4000, grade: 'A',  cls: 'rank-a',  title: '야식계의 무결점 손',     comment: '비닐 뜯는 소리만 들어도 믿고 맡길 실력!', seal: '우수 통과' },
    { min: 2400, grade: 'B',  cls: 'rank-b',  title: '적당히 뜯는 자취생',     comment: '모서리 조금쯤이야 맛있게 먹으면 그만입니다.', seal: '무난 합격' },
    { min: 1200, grade: 'C',  cls: 'rank-c',  title: '김 모서리 수집가',       comment: '김의 절반이 비닐 안에 남는 기적을 보여주셨네요.', seal: '분발 요망' },
    { min: 0,    grade: 'D',  cls: 'rank-d',  title: '밥알 폭격 피해자',       comment: '괜찮아요, 젓가락으로 퍼 먹어도 삼각김밥은 삼각김밥!', seal: '재수련' }
  ];

  const DISASTER_QUIPS = [
    '편의점 테이블이 밥밭이 됨',
    '김이 비닐과 영원한 이별...',
    '맨밥으로 먹어도 맛은 있습니다',
    '급할수록 비닐이 이깁니다'
  ];

  /* =========================================================================
   * DOM References
   * ========================================================================= */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = document.getElementById('canvasWrap');

  const hudTime = document.getElementById('hudTime');
  const timerPill = document.getElementById('timerPill');
  const timerFill = document.getElementById('timerFill');
  const hudScore = document.getElementById('hudScore');
  const hudCombo = document.getElementById('hudCombo');
  const hudCount = document.getElementById('hudCount');
  const btnMute = document.getElementById('btnMute');
  const muteIcon = document.getElementById('muteIcon');
  const btnQuickRestart = document.getElementById('btnQuickRestart');

  const playBar = document.getElementById('playBar');
  const stepChips = Array.from(document.querySelectorAll('.step-chip'));
  const hudIntegrity = document.getElementById('hudIntegrity');
  const integrityFill = document.getElementById('integrityFill');
  const hudTensionLabel = document.getElementById('hudTensionLabel');
  const tensionNeedle = document.getElementById('tensionNeedle');
  const actionHint = document.getElementById('actionHint');
  const toastEl = document.getElementById('toast');

  const titleScreen = document.getElementById('titleScreen');
  const titleBest = document.getElementById('titleBest');
  const titleBestScore = document.getElementById('titleBestScore');
  const titleBestMeta = document.getElementById('titleBestMeta');
  const btnStart = document.getElementById('btnStart');

  const resultScreen = document.getElementById('resultScreen');
  const newBestBadge = document.getElementById('newBestBadge');
  const resultRank = document.getElementById('resultRank');
  const resultTitle = document.getElementById('resultTitle');
  const resultComment = document.getElementById('resultComment');
  const resScore = document.getElementById('resScore');
  const resOpened = document.getElementById('resOpened');
  const resMaxCombo = document.getElementById('resMaxCombo');
  const resAvgIntegrity = document.getElementById('resAvgIntegrity');
  const historyList = document.getElementById('historyList');
  const resultBestLine = document.getElementById('resultBestLine');
  const btnDownloadCert = document.getElementById('btnDownloadCert');
  const btnRetry = document.getElementById('btnRetry');
  const btnTitle = document.getElementById('btnTitle');

  /* =========================================================================
   * Storage Helpers
   * ========================================================================= */
  const defaultBest = {
    bestScore: 0,
    bestStreak: 0,
    bestCount: 0,
    bestAvgIntegrity: 0,
    bestRank: '-',
    muted: false,
    updatedAt: null
  };

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultBest };
      const parsed = JSON.parse(raw);
      return { ...defaultBest, ...parsed };
    } catch (_) {
      return { ...defaultBest };
    }
  }

  function saveBest(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota or private mode errors cleanly
    }
  }

  let bestData = loadBest();

  /* =========================================================================
   * Procedural Web Audio SFX Engine (No external audio files)
   * ========================================================================= */
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.muted = Boolean(bestData.muted);
      this.lastRustleAt = 0;
      this.lastTearAt = 0;
      this.lastTickSec = -1;
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    createNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      bestData.muted = this.muted;
      saveBest(bestData);
      this.syncIcon();
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) {
        this.unlock();
        this.snap();
      }
    }

    syncIcon() {
      muteIcon.textContent = this.muted ? '🔇' : '🔊';
      btnMute.setAttribute('aria-label', this.muted ? '소리 켜기' : '소리 끄기');
    }

    ready() {
      return !this.muted && this.ctx && this.ctx.state === 'running';
    }

    rustle(intensity = 0.5) {
      if (!this.ready() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastRustleAt < 0.055) return;
      this.lastRustleAt = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600 + intensity * 2600 + Math.random() * 700;
      filter.Q.value = 2.4;

      const gain = this.ctx.createGain();
      const peak = Math.min(0.11, 0.025 + intensity * 0.075);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.35, 0.06);
    }

    snap() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.065);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    }

    tear() {
      if (!this.ready() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTearAt < 0.09) return;
      this.lastTearAt = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.25, 0.16);
    }

    stepDone(stepNum) {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const freqs = stepNum === 1 ? [523.25, 659.25] : stepNum === 2 ? [587.33, 783.99] : [659.25, 987.77];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        gain.gain.setValueAtTime(0.001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.045 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.19);
      });
    }

    perfect() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    }

    good() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.06;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    }

    disaster() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      [310, 270, 220].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.1;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.linearRampToValueAtTime(freq - 24, t + 0.14);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }

    tick(secLeft) {
      if (!this.ready()) return;
      const s = Math.ceil(secLeft);
      if (s === this.lastTickSec || s > 5 || s <= 0) return;
      this.lastTickSec = s;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(s === 1 ? 980 : 740, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    finish() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    }
  }

  const sfx = new SoundFX();
  sfx.syncIcon();

  /* =========================================================================
   * Game State
   * ========================================================================= */
  let state = 'title'; // 'title' | 'playing' | 'gameover'
  let timeLeft = ROUND_DURATION;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let openedCount = 0;
  let perfectCount = 0;
  let history = []; // [{ name, bandColor, integrity, perfect, fail, pts }]
  let lastRoundSummary = null;
  let lastFlavorId = null;

  let kimbap = null;
  let particles = [];
  let floaters = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let flashAlpha = 0;
  let flashColor = '#ffffff';
  let idleTime = 0;

  // Layout geometry computed on resize
  const geo = {
    w: 400,
    h: 400,
    cx: 200,
    cy: 210,
    size: 210,
    top: { x: 200, y: 90 },
    left: { x: 80, y: 310 },
    right: { x: 320, y: 310 },
    bandHalf: 22
  };

  // Drag / Input state
  const pointer = {
    active: false,
    id: null,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    lastTime: 0,
    grabStep: 0
  };

  const keysHeld = new Set();
  let smoothedTension = 0;
  let toastTimer = null;

  /* =========================================================================
   * Helpers
   * ========================================================================= */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getRank(totalScore) {
    for (const r of RANKS) {
      if (totalScore >= r.min) return r;
    }
    return RANKS[RANKS.length - 1];
  }

  function showToast(msg, ms = 1800) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, ms);
  }

  function refreshTitleBest() {
    if (bestData.bestScore > 0) {
      titleBest.hidden = false;
      titleBestScore.textContent = `${bestData.bestScore.toLocaleString()}점`;
      titleBestMeta.textContent = `${bestData.bestRank}등급 · 최대 ${bestData.bestStreak}콤보 · 평균 ${bestData.bestAvgIntegrity}%`;
    } else {
      titleBest.hidden = true;
    }
  }

  function spawnParticles(x, y, type, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = type === 'sparkle' ? 60 + Math.random() * 190 : 40 + Math.random() * 150;
      const colors = type === 'sparkle'
        ? ['#f5b700', '#149e81', '#e8453c', '#fffdf2', '#38bdf8']
        : type === 'rice'
          ? ['#ffffff', '#f8f3e4', '#ece4cf']
          : ['#1e3124', '#142219', '#2b4734'];
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (type === 'sparkle' ? 95 : 55),
        size: type === 'rice' ? 4 + Math.random() * 3.5 : type === 'sparkle' ? 5 + Math.random() * 4.5 : 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        color: colors[i % colors.length],
        life: 0,
        maxLife: type === 'sparkle' ? 0.55 + Math.random() * 0.4 : 0.48 + Math.random() * 0.35,
        type
      });
    }
  }

  function addFloater(x, y, text, color = '#1b281f', size = 20) {
    floaters.push({ x, y, text, color, size, life: 0, maxLife: 0.95 });
  }

  function addCrack(step) {
    if (!kimbap || kimbap.cracks.length >= 16) return;
    const base = getAnchorForStep(step);
    const len = 18 + Math.random() * 28;
    const segs = [];
    let cx = base.x + (Math.random() - 0.5) * geo.size * 0.32;
    let cy = base.y + (Math.random() - 0.5) * geo.size * 0.24;
    // Clamp gently inside triangle interior
    cx = lerp(cx, geo.cx, 0.35);
    cy = lerp(cy, geo.cy + geo.size * 0.08, 0.35);
    segs.push({ x: cx, y: cy });
    const ang0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < 4; i++) {
      const a = ang0 + (Math.random() - 0.5) * 1.1;
      cx += Math.cos(a) * (len / 3.5);
      cy += Math.sin(a) * (len / 3.5);
      segs.push({ x: cx, y: cy });
    }
    kimbap.cracks.push({ segs, width: 4 + Math.random() * 5 });
  }

  function pickFlavor() {
    const roundIdx = openedCount;
    let pool = FLAVORS;
    if (roundIdx < 2) {
      // Friendly opening flavors
      pool = FLAVORS.filter(f => f.cond.code === 'classic' || f.id === 'jeonju-bibim');
    } else if (roundIdx < 4) {
      pool = FLAVORS.filter(f => f.cond.code !== 'jumbo');
    }
    const candidates = pool.filter(f => f.id !== lastFlavorId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || FLAVORS[0];
    lastFlavorId = chosen.id;
    return chosen;
  }

  function createKimbap(isPreview = false) {
    const flavor = isPreview ? FLAVORS[0] : pickFlavor();
    const isJumbo = !isPreview && flavor.cond.code === 'jumbo';
    return {
      flavor,
      scaleBonus: isJumbo ? 1.07 : 1.0,
      step: 1, // 1, 2, 3, 4 (revealed)
      progress: [0, 0, 0], // step1, step2, step3 (0..1)
      integrity: 100,
      tension: 0,
      cracks: [],
      startedAt: performance.now(),
      enterAnim: isPreview ? 1 : 0,
      revealTimer: 0,
      outcome: null, // { label, sub, color, pts, integrity, perfect, fail }
      riceSeeds: Array.from({ length: 24 }, () => ({
        rx: (Math.random() - 0.5) * 0.65,
        ry: (Math.random() - 0.15) * 0.55,
        r: 2.2 + Math.random() * 1.8
      })),
      noriSpecks: Array.from({ length: 65 }, () => ({
        rx: (Math.random() - 0.5) * 1.5,
        ry: (Math.random() - 0.5) * 1.2,
        r: 1.1 + Math.random() * 2.2,
        a: 0.16 + Math.random() * 0.25
      })),
      lastDamageSound: 0,
      lastTearFloaterAt: 0,
      isPreview
    };
  }

  function updateGeometry() {
    const rect = canvasWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(220, Math.floor(rect.height));

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    geo.w = w;
    geo.h = h;
    geo.cx = w * 0.5;
    // Slightly below middle to leave headroom for flavor badge & reveal banner
    const maxSizeByH = h * 0.60;
    const maxSizeByW = w * 0.56;
    geo.size = clamp(Math.min(maxSizeByH, maxSizeByW), 148, 290);
    geo.cy = h * 0.555;

    const triH = geo.size * 0.88;
    geo.top = { x: geo.cx, y: geo.cy - triH * 0.54 };
    geo.left = { x: geo.cx - geo.size * 0.56, y: geo.cy + triH * 0.44 };
    geo.right = { x: geo.cx + geo.size * 0.56, y: geo.cy + triH * 0.44 };
    geo.bandHalf = Math.max(15, geo.size * 0.088);
  }

  function getTabPositions(kb) {
    if (!kb) return {};
    const s = geo.size;
    const p1 = kb.progress[0];
    const p2 = kb.progress[1];
    const p3 = kb.progress[2];

    const y1Top = geo.top.y + 8;
    const y1Bottom = geo.left.y + 6;
    const tab1 = {
      x: geo.cx,
      y: lerp(y1Top, y1Bottom + s * 0.14, p1)
    };

    const tab2 = {
      x: geo.left.x - 10 - p2 * s * 0.46,
      y: lerp(geo.left.y - 26, geo.left.y + 18, p2)
    };

    const tab3 = {
      x: geo.right.x + 10 + p3 * s * 0.46,
      y: lerp(geo.right.y - 26, geo.right.y + 18, p3)
    };

    return { 1: tab1, 2: tab2, 3: tab3 };
  }

  function getAnchorForStep(step) {
    if (step === 1) return { x: geo.cx, y: lerp(geo.top.y, geo.left.y, kimbap ? kimbap.progress[0] : 0.3) };
    if (step === 2) return { x: geo.left.x + geo.size * 0.22, y: geo.cy + geo.size * 0.12 };
    return { x: geo.right.x - geo.size * 0.22, y: geo.cy + geo.size * 0.12 };
  }

  /* =========================================================================
   * Game Flow Control
   * ========================================================================= */
  function startGame() {
    sfx.unlock();
    sfx.snap();
    sfx.lastTickSec = -1;

    state = 'playing';
    timeLeft = ROUND_DURATION;
    score = 0;
    combo = 0;
    maxCombo = 0;
    openedCount = 0;
    perfectCount = 0;
    history = [];
    lastRoundSummary = null;
    particles = [];
    floaters = [];
    smoothedTension = 0;
    pointer.active = false;
    pointer.grabStep = 0;
    keysHeld.clear();

    kimbap = createKimbap(false);

    titleScreen.hidden = true;
    resultScreen.hidden = true;
    playBar.hidden = false;
    btnQuickRestart.hidden = false;

    updateHUD();
    updatePlayBar();
  }

  function returnToTitle() {
    state = 'title';
    pointer.active = false;
    keysHeld.clear();
    kimbap = createKimbap(true);
    particles = [];
    floaters = [];

    titleScreen.hidden = false;
    resultScreen.hidden = true;
    playBar.hidden = true;
    btnQuickRestart.hidden = true;
    hudCombo.hidden = true;
    timerPill.classList.remove('urgent');
    timerFill.style.width = '100%';
    timerFill.className = 'timer-fill';
    hudTime.textContent = ROUND_DURATION.toFixed(1);
    hudScore.textContent = '0';
    hudCount.textContent = '0';
    refreshTitleBest();
  }

  function finishGame() {
    if (state !== 'playing') return;
    state = 'gameover';
    pointer.active = false;
    keysHeld.clear();
    canvas.classList.remove('dragging');
    sfx.finish();

    const avgIntegrity = history.length
      ? Math.round(history.reduce((sum, h) => sum + h.integrity, 0) / history.length)
      : 0;
    const rank = getRank(score);

    const isNewBest = score > bestData.bestScore;
    if (isNewBest || (bestData.bestScore === 0 && score >= 0)) {
      if (isNewBest) {
        bestData.bestScore = score;
        bestData.bestStreak = maxCombo;
        bestData.bestCount = openedCount;
        bestData.bestAvgIntegrity = avgIntegrity;
        bestData.bestRank = rank.grade;
        bestData.updatedAt = new Date().toISOString();
        saveBest(bestData);
      }
    }

    lastRoundSummary = {
      score,
      openedCount,
      perfectCount,
      maxCombo,
      avgIntegrity,
      rank,
      isNewBest,
      history: [...history],
      dateStr: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
    };

    // Populate Result Screen
    newBestBadge.hidden = !isNewBest;
    resultRank.textContent = rank.grade;
    resultRank.className = `rank-circle ${rank.cls}`;
    resultTitle.textContent = rank.title;
    resultComment.textContent = rank.comment;
    resScore.textContent = `${score.toLocaleString()}점`;
    resOpened.textContent = `${perfectCount} / ${openedCount}개`;
    resMaxCombo.textContent = `${maxCombo}콤보`;
    resAvgIntegrity.textContent = `${avgIntegrity}%`;
    resultBestLine.textContent = `저장된 최고 기록: ${bestData.bestScore.toLocaleString()}점 (${bestData.bestRank}등급 · ${bestData.bestStreak}콤보)`;

    historyList.innerHTML = '';
    if (history.length === 0) {
      const span = document.createElement('span');
      span.className = 'hist-chip';
      span.textContent = '아직 개봉한 삼각김밥이 없어요!';
      historyList.appendChild(span);
    } else {
      history.forEach(item => {
        const chip = document.createElement('span');
        chip.className = `hist-chip ${item.perfect ? 'perf' : item.fail ? 'fail' : ''}`;
        chip.textContent = `${item.name} ${item.integrity}%`;
        historyList.appendChild(chip);
      });
    }

    playBar.hidden = true;
    btnQuickRestart.hidden = true;
    resultScreen.hidden = false;
    refreshTitleBest();
  }

  function advanceStep(deltaProgress, rawSpeedRatio, anglePenalty = 0) {
    if (!kimbap || kimbap.step > 3 || state !== 'playing') return;

    const cond = kimbap.flavor.cond;
    const stepIdx = kimbap.step - 1;

    // Tension target (0..1)
    const targetTension = clamp(rawSpeedRatio, 0, 1.15);
    kimbap.tension = lerp(kimbap.tension, targetTension, 0.38);
    smoothedTension = kimbap.tension;

    if (deltaProgress > 0.001) {
      kimbap.progress[stepIdx] = clamp(kimbap.progress[stepIdx] + deltaProgress, 0, 1);
      sfx.rustle(clamp(targetTension, 0.15, 1));
    }

    // Sweet spot: 0.25 .. 0.72 scaled slightly by flavor tolerance
    const highThreshold = 0.72 * cond.speedTol + 0.08;
    let damage = 0;

    if (targetTension > highThreshold) {
      const over = (targetTension - highThreshold) / (1.0 - highThreshold + 0.18);
      damage += over * 26 * cond.tearMult * deltaProgress * 4.5;
    }

    if (anglePenalty > 0.15) {
      damage += (anglePenalty - 0.15) * 20 * cond.tearMult * (1 / cond.angleTol) * deltaProgress * 3.8;
    }

    // Slight jerky stop penalty on soggy nori
    if (cond.code === 'soggy' && targetTension > 0.62) {
      damage += 4.5 * deltaProgress;
    }

    if (damage > 0.01) {
      kimbap.integrity = clamp(kimbap.integrity - damage, 8, 100);
      shakeTime = Math.max(shakeTime, 0.14);
      shakeMag = Math.max(shakeMag, Math.min(7, 2.2 + damage * 0.9));

      const anchor = getAnchorForStep(kimbap.step);
      if (damage > 1.2 || performance.now() - kimbap.lastDamageSound > 180) {
        sfx.tear();
        addCrack(kimbap.step);
        spawnParticles(anchor.x, anchor.y, 'nori', 3);
        spawnParticles(anchor.x, anchor.y, 'rice', 4);
        kimbap.lastDamageSound = performance.now();
        if (kimbap.integrity < 76 && performance.now() - kimbap.lastTearFloaterAt > 420) {
          addFloater(anchor.x + (Math.random() - 0.5) * 32, anchor.y - 26, '찌익! 김 찢어짐', '#d92d20', 16);
          kimbap.lastTearFloaterAt = performance.now();
        }
      }
    }

    // Check step completion
    if (kimbap.progress[stepIdx] >= 1) {
      const tabs = getTabPositions(kimbap);
      const pos = tabs[kimbap.step] || { x: geo.cx, y: geo.cy };
      sfx.stepDone(kimbap.step);
      spawnParticles(pos.x, pos.y, 'sparkle', 9);
      const stepLabels = ['1번 컷! 똑!', '왼쪽 완료!', '오른쪽 완료!'];
      addFloater(pos.x, pos.y - 24, stepLabels[stepIdx], '#149e81', 18);

      kimbap.step += 1;
      kimbap.tension = 0;
      smoothedTension = 0;
      pointer.grabStep = 0;
      pointer.active = false;
      canvas.classList.remove('dragging');

      if (kimbap.step === 4) {
        completeCurrentKimbap();
      } else {
        updatePlayBar();
      }
    }
  }

  function completeCurrentKimbap() {
    if (!kimbap) return;
    const integrity = Math.round(kimbap.integrity);
    const elapsed = (performance.now() - kimbap.startedAt) / 1000;
    const cond = kimbap.flavor.cond;

    openedCount += 1;
    let outcome;
    let isPerfect = false;
    let isFail = false;

    if (integrity >= 95) {
      isPerfect = true;
      perfectCount += 1;
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const mult = getComboMult(combo);
      const speedBonus = elapsed < 5.5 ? Math.round((5.5 - elapsed) * 55) : 0;
      const flawlessBonus = integrity === 100 ? 400 : 250;
      const pts = Math.round((1000 * Math.pow(integrity / 100, 1.4) * cond.scoreMult + speedBonus + flawlessBonus) * mult);
      score += pts;

      // Time bonus every 3 combo!
      let sub = `+${pts.toLocaleString()}점`;
      if (combo > 0 && combo % 3 === 0) {
        timeLeft = Math.min(ROUND_DURATION, timeLeft + 2.0);
        sub += ' · +2초 보너스!';
      } else if (integrity === 100) {
        sub = `무결점 100%! ${sub}`;
      }

      outcome = { label: integrity === 100 ? '무결점 완벽!!' : '완벽 개봉! ✨', sub, color: '#0f7a63', pts, integrity, perfect: true, fail: false };
      sfx.perfect();
      flashAlpha = 0.24;
      flashColor = '#fef08a';
      spawnParticles(geo.cx, geo.cy, 'sparkle', 26);
    } else if (integrity >= 80) {
      if (integrity >= 85) {
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
      } else {
        combo = 0;
      }
      const mult = getComboMult(combo);
      const speedBonus = elapsed < 5.5 ? Math.round((5.5 - elapsed) * 35) : 0;
      const pts = Math.round((900 * Math.pow(integrity / 100, 1.45) * cond.scoreMult + speedBonus) * mult);
      score += pts;
      outcome = { label: '깔끔 성공!', sub: `김 ${integrity}% · +${pts.toLocaleString()}점`, color: '#149e81', pts, integrity, perfect: false, fail: false };
      sfx.good();
      spawnParticles(geo.cx, geo.cy, 'sparkle', 14);
    } else if (integrity >= 50) {
      combo = 0;
      const pts = Math.round(520 * (integrity / 100) * cond.scoreMult);
      score += pts;
      outcome = { label: '조금 찢어짐...', sub: `김 ${integrity}% · +${pts.toLocaleString()}점`, color: '#d97706', pts, integrity, perfect: false, fail: false };
      sfx.tear();
      spawnParticles(geo.cx, geo.cy, 'rice', 12);
    } else {
      isFail = true;
      combo = 0;
      const pts = Math.round(180 * (integrity / 100));
      score += pts;
      const quip = DISASTER_QUIPS[Math.floor(Math.random() * DISASTER_QUIPS.length)];
      outcome = { label: '대참사! 맨밥 노출', sub: `${quip} · +${pts}점`, color: '#d92d20', pts, integrity, perfect: false, fail: true };
      sfx.disaster();
      shakeTime = 0.35;
      shakeMag = 9;
      flashAlpha = 0.22;
      flashColor = '#fecaca';
      spawnParticles(geo.cx, geo.cy, 'rice', 26);
      spawnParticles(geo.cx, geo.cy, 'nori', 16);
    }

    kimbap.outcome = outcome;
    kimbap.revealTimer = REVEAL_TIME;
    history.push({
      name: kimbap.flavor.name,
      bandColor: kimbap.flavor.bandColor,
      integrity,
      perfect: isPerfect,
      fail: isFail,
      pts: outcome.pts
    });

    updateHUD();
    updatePlayBar();
  }

  function getComboMult(c) {
    if (c >= 7) return 2.2;
    if (c >= 5) return 1.8;
    if (c >= 3) return 1.45;
    if (c >= 2) return 1.2;
    return 1.0;
  }

  function spawnNextKimbap() {
    if (state !== 'playing') return;
    kimbap = createKimbap(false);
    smoothedTension = 0;
    updatePlayBar();
  }

  /* =========================================================================
   * HUD / UI Updates
   * ========================================================================= */
  function updateHUD() {
    hudTime.textContent = Math.max(0, timeLeft).toFixed(1);
    const pct = clamp((timeLeft / ROUND_DURATION) * 100, 0, 100);
    timerFill.style.width = `${pct}%`;
    timerFill.className = `timer-fill ${timeLeft <= 10 ? 'danger' : timeLeft <= 20 ? 'warn' : ''}`;
    timerPill.classList.toggle('urgent', state === 'playing' && timeLeft <= 10);

    hudScore.textContent = score.toLocaleString();
    hudCount.textContent = String(openedCount);

    if (combo >= 2 && state === 'playing') {
      hudCombo.hidden = false;
      hudCombo.textContent = `${combo}콤보 ×${getComboMult(combo).toFixed(1)}`;
    } else {
      hudCombo.hidden = true;
    }
  }

  function updatePlayBar() {
    if (!kimbap) return;
    stepChips.forEach(chip => {
      const s = Number(chip.dataset.step);
      chip.classList.toggle('active', kimbap.step === s);
      chip.classList.toggle('done', kimbap.step > s);
    });

    const integ = Math.round(kimbap.integrity);
    hudIntegrity.textContent = `${integ}%`;
    integrityFill.style.width = `${integ}%`;
    integrityFill.className = `meter-fill integrity-fill ${integ >= 80 ? '' : integ >= 50 ? 'mid' : 'low'}`;

    const tPct = clamp(smoothedTension * 100, 0, 100);
    tensionNeedle.style.left = `${tPct}%`;
    if (smoothedTension < 0.08) {
      hudTensionLabel.textContent = '대기';
      hudTensionLabel.style.color = '#5a6a5f';
    } else if (smoothedTension < 0.30) {
      hudTensionLabel.textContent = '살살';
      hudTensionLabel.style.color = '#2563eb';
    } else if (smoothedTension <= 0.72) {
      hudTensionLabel.textContent = '딱 좋음!';
      hudTensionLabel.style.color = '#0f7a63';
    } else {
      hudTensionLabel.textContent = '위험! 천천히';
      hudTensionLabel.style.color = '#d92d20';
    }

    if (kimbap.step === 1) {
      actionHint.textContent = '① 빨간 1번 탭을 아래로 천천히 뜯어주세요 (↓)';
    } else if (kimbap.step === 2) {
      actionHint.textContent = '② 민트색 2번 탭을 왼쪽으로 쭉 당겨주세요 (←)';
    } else if (kimbap.step === 3) {
      actionHint.textContent = '③ 파란색 3번 탭을 오른쪽으로 쭉 당겨주세요 (→)';
    } else {
      actionHint.textContent = '탭하거나 Space를 누르면 바로 다음 김밥!';
    }
  }

  /* =========================================================================
   * Input Handling (Mouse, Touch Pointer Events & Keyboard)
   * ========================================================================= */
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function hitActiveTab(x, y) {
    if (!kimbap || kimbap.step > 3) return false;
    const tabs = getTabPositions(kimbap);
    const active = tabs[kimbap.step];
    const dist = Math.hypot(x - active.x, y - active.y);
    const hitRadius = Math.max(58, geo.size * 0.31);
    if (dist <= hitRadius) return true;

    // Generous body-zone assist so mobile thumbs never miss
    if (kimbap.step === 1 && Math.abs(x - geo.cx) < geo.bandHalf * 2.4 && y >= geo.top.y - 35 && y <= geo.left.y + 35) return true;
    if (kimbap.step === 2 && x <= geo.cx + 12 && x >= geo.left.x - 75 && y >= geo.top.y + 20 && y <= geo.left.y + 50) return true;
    if (kimbap.step === 3 && x >= geo.cx - 12 && x <= geo.right.x + 75 && y >= geo.top.y + 20 && y <= geo.right.y + 50) return true;

    return false;
  }

  canvas.addEventListener('pointerdown', e => {
    sfx.unlock();
    if (state !== 'playing' || !kimbap) return;

    // Instant skip reveal on tap/click
    if (kimbap.step === 4) {
      spawnNextKimbap();
      return;
    }

    const pos = getCanvasPos(e);
    if (hitActiveTab(pos.x, pos.y)) {
      pointer.active = true;
      pointer.id = e.pointerId;
      pointer.x = pos.x;
      pointer.y = pos.y;
      pointer.prevX = pos.x;
      pointer.prevY = pos.y;
      pointer.lastTime = performance.now();
      pointer.grabStep = kimbap.step;
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch (_) {
        // Ignore browsers/WebViews without active pointer capture
      }
      canvas.classList.add('dragging');
      sfx.rustle(0.3);
    } else {
      // Gentle cue toward the right tab
      const tabs = getTabPositions(kimbap);
      const t = tabs[kimbap.step];
      addFloater(t.x, t.y - 34, `${kimbap.step}번을 먼저 당기세요!`, '#e8453c', 15);
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!pointer.active || e.pointerId !== pointer.id || state !== 'playing' || !kimbap) return;
    if (kimbap.step !== pointer.grabStep || kimbap.step > 3) {
      pointer.active = false;
      canvas.classList.remove('dragging');
      return;
    }

    const now = performance.now();
    const pos = getCanvasPos(e);
    const dx = pos.x - pointer.prevX;
    const dy = pos.y - pointer.prevY;
    const dt = Math.max(8, now - pointer.lastTime) / 1000;

    pointer.prevX = pos.x;
    pointer.prevY = pos.y;
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.lastTime = now;

    const travelLen = kimbap.step === 1 ? geo.size * 0.88 : geo.size * 0.56;
    let usefulDelta = 0;
    let wrongDelta = 0;

    if (kimbap.step === 1) {
      usefulDelta = Math.max(0, dy);
      wrongDelta = Math.abs(dx) * 0.85 + Math.max(0, -dy) * 0.7;
    } else if (kimbap.step === 2) {
      // Left and slightly down is natural
      const proj = -dx * 0.94 + dy * 0.25;
      usefulDelta = Math.max(0, proj);
      wrongDelta = Math.max(0, dx) * 1.15 + Math.max(0, -dy - 4) * 0.7;
    } else if (kimbap.step === 3) {
      // Right and slightly down is natural
      const proj = dx * 0.94 + dy * 0.25;
      usefulDelta = Math.max(0, proj);
      wrongDelta = Math.max(0, -dx) * 1.15 + Math.max(0, -dy - 4) * 0.7;
    }

    const distMoved = Math.hypot(dx, dy);
    if (distMoved < 1.2) return;

    const speedPxPerSec = distMoved / dt;
    // Calibrated so comfortable drag speed (~240..560 px/s) sits right in the sweet spot!
    const sweetRef = Math.max(480, geo.size * 2.95);
    const speedRatio = clamp(speedPxPerSec / sweetRef, 0, 1.2);
    const anglePenalty = distMoved > 3 ? wrongDelta / distMoved : 0;

    const progressGain = usefulDelta / travelLen;
    if (progressGain > 0 || anglePenalty > 0.25) {
      advanceStep(progressGain, speedRatio, anglePenalty);
    }
  });

  function endPointer(e) {
    if (pointer.active && (!e || e.pointerId === pointer.id)) {
      pointer.active = false;
      pointer.grabStep = 0;
      canvas.classList.remove('dragging');
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', e => {
    const code = e.code;
    if (['ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      sfx.toggleMute();
      return;
    }

    if (code === 'Space' || code === 'Enter') {
      if (state === 'title') {
        startGame();
      } else if (state === 'gameover') {
        startGame();
      } else if (state === 'playing' && kimbap && kimbap.step === 4) {
        spawnNextKimbap();
      }
      return;
    }

    keysHeld.add(code);
    if (state === 'playing') sfx.unlock();
  });

  window.addEventListener('keyup', e => {
    keysHeld.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keysHeld.clear();
    endPointer();
  });

  /* Button Listeners */
  btnStart.addEventListener('click', startGame);
  btnRetry.addEventListener('click', startGame);
  btnTitle.addEventListener('click', returnToTitle);
  btnQuickRestart.addEventListener('click', startGame);
  btnMute.addEventListener('click', () => sfx.toggleMute());
  btnDownloadCert.addEventListener('click', downloadCertificate);

  /* =========================================================================
   * Rendering Engine
   * ========================================================================= */
  function drawRoundedTriPath(c, top, left, right, r = 22) {
    const pts = [top, right, left];
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const prev = pts[(i + 2) % 3];
      const curr = pts[i];
      const next = pts[(i + 1) % 3];

      const v1x = prev.x - curr.x;
      const v1y = prev.y - curr.y;
      const l1 = Math.hypot(v1x, v1y);
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l2 = Math.hypot(v2x, v2y);

      const p1x = curr.x + (v1x / l1) * r;
      const p1y = curr.y + (v1y / l1) * r;
      const p2x = curr.x + (v2x / l2) * r;
      const p2y = curr.y + (v2y / l2) * r;

      if (i === 0) c.moveTo(p1x, p1y);
      else c.lineTo(p1x, p1y);
      c.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
    }
    c.closePath();
  }

  function renderBackgroundTray() {
    const { w, h, cx, cy, size } = geo;
    // Soft paper napkin / tray shadow underneath kimbap
    ctx.save();
    ctx.translate(cx, cy + size * 0.415);
    ctx.fillStyle = 'rgba(27, 40, 31, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 6, size * 0.56, size * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle decorative corner marks on mat
    ctx.save();
    ctx.strokeStyle = 'rgba(27, 40, 31, 0.06)';
    ctx.lineWidth = 2;
    const pad = 16;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.restore();
  }

  function renderTopConditionBadge(kb) {
    if (!kb || state === 'title') return;
    const y = Math.max(26, geo.top.y - 46);
    const label = `${kb.flavor.name}`;
    const condLabel = kb.flavor.cond.label;

    ctx.save();
    ctx.font = '800 13px "Pretendard", "Noto Sans CJK KR", sans-serif';
    const w1 = ctx.measureText(label).width + 20;
    ctx.font = '800 11.5px "Pretendard", "Noto Sans CJK KR", sans-serif';
    const w2 = ctx.measureText(condLabel).width + 18;
    const totalW = w1 + w2 + 8;
    const x0 = geo.cx - totalW / 2;

    // Flavor pill
    roundRect(ctx, x0, y - 14, w1, 28, 14);
    ctx.fillStyle = kb.flavor.bandColor;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 13px "Pretendard", "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x0 + w1 / 2, y);

    // Condition pill
    roundRect(ctx, x0 + w1 + 8, y - 13, w2, 26, 13);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = kb.flavor.cond.color;
    ctx.stroke();
    ctx.fillStyle = kb.flavor.cond.color;
    ctx.font = '800 11.5px "Pretendard", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(condLabel, x0 + w1 + 8 + w2 / 2, y);
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function renderKimbap(kb) {
    const { top, left, right, cx, cy, size, bandHalf } = geo;
    const p1 = kb.progress[0];
    const p2 = kb.progress[1];
    const p3 = kb.progress[2];

    const enterOffset = (1 - kb.enterAnim) * (geo.h * 0.42);
    const enterScale = lerp(0.84, kb.scaleBonus, kb.enterAnim);
    const breathe = state === 'title' ? 1 + Math.sin(idleTime * 2.2) * 0.018 : 1;

    let sx = 0, sy = 0;
    if (shakeTime > 0) {
      sx = (Math.random() - 0.5) * 2 * shakeMag;
      sy = (Math.random() - 0.5) * 2 * shakeMag;
    }

    ctx.save();
    ctx.translate(cx + sx, cy + sy + enterOffset);
    ctx.scale(enterScale * breathe, enterScale * breathe);
    ctx.translate(-cx, -cy);

    // 1. Base Crispy Seaweed Triangle (김)
    drawRoundedTriPath(ctx, top, left, right, 22);
    const noriGrad = ctx.createLinearGradient(left.x, top.y, right.x, right.y);
    noriGrad.addColorStop(0, '#273f2e');
    noriGrad.addColorStop(0.5, '#1c2f22');
    noriGrad.addColorStop(1, '#132117');
    ctx.fillStyle = noriGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0e1911';
    ctx.stroke();

    // Clip to triangle interior for rice/nori texture/cracks/filling
    ctx.save();
    drawRoundedTriPath(ctx, top, left, right, 20);
    ctx.clip();

    // Subtle toasted nori specks
    kb.noriSpecks.forEach(sp => {
      ctx.fillStyle = `rgba(92, 138, 86, ${sp.a})`;
      ctx.beginPath();
      ctx.arc(cx + sp.rx * size * 0.48, cy + sp.ry * size * 0.44, sp.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Peek of fluffy rice & filling at bottom corner when revealed or heavily damaged
    if (kb.step === 4) {
      // Cute corner bite/window reveal on completion so flavor pops visually!
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(cx, top.y + size * 0.14, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = kb.flavor.fillColor;
      ctx.beginPath();
      ctx.arc(cx, top.y + size * 0.15, size * 0.105, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = kb.flavor.fillAccent;
      ctx.beginPath();
      ctx.arc(cx - size * 0.03, top.y + size * 0.13, size * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // If disaster, show huge messy rice explosion!
      if (kb.outcome && kb.outcome.fail) {
        ctx.fillStyle = '#fffef8';
        ctx.beginPath();
        ctx.ellipse(cx, cy + size * 0.08, size * 0.34, size * 0.25, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = kb.flavor.fillColor;
        ctx.beginPath();
        ctx.ellipse(cx + 8, cy + size * 0.09, size * 0.16, size * 0.11, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Seaweed cracks (revealing white rice underneath!)
    if (kb.cracks.length > 0) {
      kb.cracks.forEach(cr => {
        ctx.strokeStyle = '#fbf7eb';
        ctx.lineWidth = cr.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        cr.segs.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        // Subtle filling peek inside big crack
        if (kb.integrity < 65 && cr.segs.length > 2) {
          ctx.strokeStyle = kb.flavor.fillColor;
          ctx.lineWidth = cr.width * 0.38;
          ctx.stroke();
        }
      });
    }

    // 2. Left Translucent Vinyl Sleeve (Step 2)
    if (p2 < 0.995) {
      ctx.save();
      const slideX = -p2 * size * 0.62;
      const slideY = p2 * size * 0.08;
      ctx.translate(slideX, slideY);
      ctx.globalAlpha = 1 - p2 * 0.45;

      // Left half vinyl sheet
      ctx.fillStyle = 'rgba(255, 255, 255, 0.27)';
      ctx.beginPath();
      ctx.moveTo(left.x - 40, left.y + 40);
      ctx.lineTo(top.x - 4, top.y - 40);
      ctx.lineTo(cx - 2, left.y + 40);
      ctx.closePath();
      ctx.fill();

      // Glossy diagonal sheen
      const sheen = ctx.createLinearGradient(left.x, top.y, cx, left.y);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.34)');
      sheen.addColorStop(0.6, 'rgba(255,255,255,0.06)');
      sheen.addColorStop(1, 'rgba(255,255,255,0.22)');
      ctx.fillStyle = sheen;
      ctx.fill();

      // Mint inner seam indicator
      ctx.strokeStyle = 'rgba(20, 158, 129, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(cx - 3, top.y + 12);
      ctx.lineTo(cx - 3, left.y + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3. Right Translucent Vinyl Sleeve (Step 3)
    if (p3 < 0.995) {
      ctx.save();
      const slideX = p3 * size * 0.62;
      const slideY = p3 * size * 0.08;
      ctx.translate(slideX, slideY);
      ctx.globalAlpha = 1 - p3 * 0.45;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.27)';
      ctx.beginPath();
      ctx.moveTo(right.x + 40, right.y + 40);
      ctx.lineTo(top.x + 4, top.y - 40);
      ctx.lineTo(cx + 2, right.y + 40);
      ctx.closePath();
      ctx.fill();

      const sheen = ctx.createLinearGradient(cx, top.y, right.x, right.y);
      sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.32)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fill();

      // Blue inner seam indicator
      ctx.strokeStyle = 'rgba(47, 128, 237, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(cx + 3, top.y + 12);
      ctx.lineTo(cx + 3, right.y + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Center Red Tear Ribbon (Step 1) - drawn under front sticker label for crisp readability
    const tearY = lerp(top.y, left.y + 8, p1);
    if (p1 < 0.995) {
      // Exposed perforated seam line behind peeled strip
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, top.y);
      ctx.lineTo(cx, tearY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Unpeeled red vertical band below tearY
      const grad = ctx.createLinearGradient(cx - bandHalf, 0, cx + bandHalf, 0);
      grad.addColorStop(0, '#c73129');
      grad.addColorStop(0.45, '#f05046');
      grad.addColorStop(1, '#c73129');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - bandHalf * 0.62, tearY, bandHalf * 1.24, left.y - tearY + 20);

      // White perforation dots on left/right edges
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      for (let py = tearY + 6; py < left.y + 10; py += 12) {
        ctx.beginPath();
        ctx.arc(cx - bandHalf * 0.62, py, 2.2, 0, Math.PI * 2);
        ctx.arc(cx + bandHalf * 0.62, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Convenience Store Flavor Sticker Band (crisp & readable above red strip while wrapped)
    if (p2 < 0.7 || p3 < 0.7) {
      const bandTop = cy + size * 0.14;
      const bandH = size * 0.18;
      const bandAlpha = Math.max(1 - Math.max(p2, p3) * 0.9, 0.12);
      ctx.save();
      ctx.globalAlpha = bandAlpha;
      ctx.fillStyle = kb.flavor.bandColor;
      ctx.fillRect(left.x, bandTop, right.x - left.x, bandH);
      ctx.fillStyle = kb.flavor.bandDark;
      ctx.fillRect(left.x, bandTop + bandH - 6, right.x - left.x, 6);

      // Crisp sticker label pill centered so flavor name is always readable
      ctx.font = `900 ${Math.round(size * 0.088)}px "Pretendard", "Noto Sans CJK KR", sans-serif`;
      const tw = ctx.measureText(kb.flavor.name).width + 24;
      const ph = bandH * 0.74;
      roundRect(ctx, cx - tw / 2, bandTop + (bandH - 6 - ph) / 2, tw, ph, 10);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
      ctx.fill();
      ctx.fillStyle = kb.flavor.bandDark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.flavor.name, cx, bandTop + (bandH - 6) / 2 + 1);
      ctx.restore();
    }

    // 6. Curling Peeled Red Ribbon Flap hanging down while dragging Step 1
    if (p1 > 0.02 && p1 < 0.995) {
      const curlH = Math.min(82, (tearY - top.y) * 0.58 + 18);
      ctx.fillStyle = '#fff5f4';
      ctx.strokeStyle = '#e8453c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - bandHalf * 0.62, tearY);
      ctx.lineTo(cx + bandHalf * 0.62, tearY);
      ctx.lineTo(cx + bandHalf * 0.72, tearY + curlH);
      ctx.lineTo(cx - bandHalf * 0.72, tearY + curlH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore(); // end triangle clip

    // 7. Crisp sticker-style outer sheen & border
    drawRoundedTriPath(ctx, top, left, right, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle sparkle on perfect reveal
    if (kb.step === 4 && kb.outcome && kb.outcome.perfect) {
      drawSparkle(cx - size * 0.34, cy - size * 0.16, 13, '#f5b700');
      drawSparkle(cx + size * 0.36, cy - size * 0.08, 10, '#149e81');
      drawSparkle(cx + size * 0.24, cy - size * 0.34, 8, '#e8453c');
    }

    // 8. Interactive Pull Tabs (1, 2, 3) & Direction Guide Arrows
    if (state === 'playing' && kb.step <= 3) {
      const tabs = getTabPositions(kb);
      drawTabHandle(tabs[3], '3', '#2f80ed', kb.step === 3, kb.progress[2] >= 1, '→');
      drawTabHandle(tabs[2], '2', '#149e81', kb.step === 2, kb.progress[1] >= 1, '←');
      drawTabHandle(tabs[1], '1', '#e8453c', kb.step === 1, kb.progress[0] >= 1, '↓');
      drawDirectionGuide(kb.step, tabs[kb.step]);
    } else if (state === 'title') {
      const tabs = getTabPositions(kb);
      drawTabHandle(tabs[1], '1', '#e8453c', true, false, '');
    }

    ctx.restore();
  }

  function drawDirectionGuide(step, tabPos) {
    const pulse = (Math.sin(idleTime * 6.2) + 1) / 2;
    const strokeCol = step === 1 ? '#e8453c' : step === 2 ? '#149e81' : '#2f80ed';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const len = 52 + pulse * 14;
    let x1 = tabPos.x;
    let y1 = tabPos.y;
    let x2 = x1;
    let y2 = y1;
    if (step === 1) {
      y1 += 30;
      y2 = y1 + len;
    } else if (step === 2) {
      x1 -= 30;
      x2 = x1 - len;
      y2 = y1 + 12;
    } else {
      x1 += 30;
      x2 = x1 + len;
      y2 = y1 + 12;
    }

    // Crisp white halo underneath so arrow always pops over red/nori surfaces
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.lineWidth = 9;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -idleTime * 36;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead with white outline
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.55) * 16, y2 - Math.sin(ang - 0.55) * 16);
    ctx.lineTo(x2 - Math.cos(ang + 0.55) * 16, y2 - Math.sin(ang + 0.55) * 16);
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fffdf8';
    ctx.stroke();
    ctx.fillStyle = strokeCol;
    ctx.fill();
    ctx.restore();
  }

  function drawTabHandle(pos, num, color, isActive, isDone, keyArrow) {
    if (isDone) return;
    const pulse = isActive ? 1 + Math.sin(idleTime * 7.5) * 0.08 : 0.88;
    const r = (isActive ? 23 : 18) * pulse;

    ctx.save();
    ctx.globalAlpha = isActive ? 1 : 0.5;

    // Outer glow ring for active tab
    if (isActive) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r + 9 + Math.sin(idleTime * 7.5) * 4, 0, Math.PI * 2);
      ctx.fillStyle = color === '#e8453c' ? 'rgba(232,69,60,0.18)' : color === '#149e81' ? 'rgba(20,158,129,0.2)' : 'rgba(47,128,237,0.2)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fffdf8';
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.round(r * 0.95)}px "Pretendard", "Noto Sans CJK KR", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, pos.x, pos.y + 1);

    // Small keycap arrow indicator on active tab
    if (isActive && keyArrow && geo.w >= 460) {
      const kx = pos.x;
      const ky = pos.y - r - 15;
      roundRect(ctx, kx - 13, ky - 10, 26, 20, 6);
      ctx.fillStyle = '#1b281f';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 12px sans-serif';
      ctx.fillText(keyArrow, kx, ky + 0.5);
    }

    ctx.restore();
  }

  function drawSparkle(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.28), Math.sin(a + Math.PI / 4) * (r * 0.28));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderRevealBanner(kb) {
    if (!kb || kb.step !== 4 || !kb.outcome) return;
    const { label, sub, color } = kb.outcome;
    ctx.save();
    const bw = Math.min(geo.w - 36, 308);
    const bh = 68;
    const bx = geo.cx - bw / 2;
    const by = Math.min(geo.h - bh - 12, geo.left.y + 6 - bh);

    roundRect(ctx, bx, by, bw, bh, 20);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '900 22px "Pretendard", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(label, geo.cx, by + 25);

    ctx.fillStyle = '#334137';
    ctx.font = '800 13px "Pretendard", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(sub, geo.cx, by + 49);
    ctx.restore();
  }

  function renderParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.type === 'sparkle' ? 240 : 480) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.type === 'sparkle') {
        drawSparkle(0, 0, p.size, p.color);
      } else if (p.type === 'rice') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#d6ccb5';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
      }
      ctx.restore();
    }
  }

  function renderFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        floaters.splice(i, 1);
        continue;
      }
      f.y -= 34 * dt;
      const alpha = 1 - Math.pow(f.life / f.maxLife, 1.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${f.size}px "Pretendard", "Noto Sans CJK KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fffdf8';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  /* =========================================================================
   * Main Loop
   * ========================================================================= */
  let lastFrame = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    idleTime += dt;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }
    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    }

    if (state === 'playing' && kimbap) {
      timeLeft -= dt;
      sfx.tick(timeLeft);

      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        finishGame();
      } else {
        // Slide-in animation
        if (kimbap.enterAnim < 1) {
          kimbap.enterAnim = Math.min(1, kimbap.enterAnim + dt * 4.5);
        }

        // Keyboard pull handling
        if (kimbap.step <= 3) {
          const fast = keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight');
          const pullRate = fast ? 1.55 : 0.92;
          const speedRatio = fast ? 0.92 : 0.50;
          if (kimbap.step === 1 && (keysHeld.has('ArrowDown') || keysHeld.has('KeyS'))) {
            advanceStep(pullRate * dt, speedRatio, 0);
          } else if (kimbap.step === 2 && (keysHeld.has('ArrowLeft') || keysHeld.has('KeyA'))) {
            advanceStep(pullRate * dt, speedRatio, 0);
          } else if (kimbap.step === 3 && (keysHeld.has('ArrowRight') || keysHeld.has('KeyD'))) {
            advanceStep(pullRate * dt, speedRatio, 0);
          } else if (!pointer.active) {
            smoothedTension = lerp(smoothedTension, 0, Math.min(1, dt * 8));
            kimbap.tension = smoothedTension;
          }
        } else {
          // Reveal countdown -> next kimbap
          kimbap.revealTimer -= dt;
          if (kimbap.revealTimer <= 0) {
            spawnNextKimbap();
          }
        }

        updateHUD();
        updatePlayBar();
      }
    }

    // Draw scene (particles/floaters behind reveal banner so text is always sharp)
    ctx.clearRect(0, 0, geo.w, geo.h);
    renderBackgroundTray();
    if (kimbap) {
      renderTopConditionBadge(kimbap);
      renderKimbap(kimbap);
    }
    renderParticles(dt);
    renderFloaters(dt);
    if (kimbap) {
      renderRevealBanner(kimbap);
    }

    if (flashAlpha > 0) {
      ctx.save();
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, geo.w, geo.h);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  /* =========================================================================
   * 1080×1350 Certificate PNG Generator
   * ========================================================================= */
  function generateCertificateCanvas(summary) {
    const W = 1080;
    const H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    const fontFamily = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", "Malgun Gothic", sans-serif';

    // Warm cream parchment background
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fcf8ee');
    bg.addColorStop(0.5, '#f6efde');
    bg.addColorStop(1, '#ede3cc');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle polka texture
    g.fillStyle = 'rgba(27, 40, 31, 0.032)';
    for (let y = 30; y < H; y += 36) {
      for (let x = 30; x < W; x += 36) {
        g.beginPath();
        g.arc(x, y, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Outer & inner decorative borders
    g.strokeStyle = '#1e3124';
    g.lineWidth = 14;
    roundRect(g, 42, 42, W - 84, H - 84, 34);
    g.stroke();

    g.strokeStyle = '#d4a017';
    g.lineWidth = 4;
    roundRect(g, 68, 68, W - 136, H - 136, 22);
    g.stroke();

    // Corner triangles (nori motif)
    const drawCornerTri = (x, y, dx, dy) => {
      g.fillStyle = '#1e3124';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + dx, y);
      g.lineTo(x, y + dy);
      g.closePath();
      g.fill();
    };
    drawCornerTri(80, 80, 44, 44);
    drawCornerTri(W - 80, 80, -44, 44);
    drawCornerTri(80, H - 80, 44, -44);
    drawCornerTri(W - 80, H - 80, -44, -44);

    // Serial badge
    const serialNum = String(1000 + (summary.score % 8999));
    g.fillStyle = '#e8453c';
    roundRect(g, W / 2 - 190, 118, 380, 48, 24);
    g.fill();
    g.fillStyle = '#fffdf8';
    g.font = `800 22px ${fontFamily}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`제 2026-TK-${serialNum} 호 · 공식 발급`, W / 2, 143);

    // Main title
    g.fillStyle = '#122016';
    g.font = `900 72px ${fontFamily}`;
    g.fillText('삼각김밥 개봉', W / 2, 246);
    g.fillStyle = '#e8453c';
    g.font = `900 80px ${fontFamily}`;
    g.fillText('장인 인증서', W / 2, 332);

    // Subtitle divider
    g.strokeStyle = '#d8ccb2';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(150, 392);
    g.lineTo(W - 150, 392);
    g.stroke();

    // Vector Triangle Kimbap Illustration
    const kcx = W / 2;
    const kcy = 575;
    const ks = 240;
    const top = { x: kcx, y: kcy - ks * 0.56 };
    const left = { x: kcx - ks * 0.62, y: kcy + ks * 0.44 };
    const right = { x: kcx + ks * 0.62, y: kcy + ks * 0.44 };

    // Soft halo
    g.fillStyle = summary.avgIntegrity >= 80 ? 'rgba(20, 158, 129, 0.14)' : 'rgba(232, 69, 60, 0.12)';
    g.beginPath();
    g.arc(kcx, kcy, 170, 0, Math.PI * 2);
    g.fill();

    // Seaweed triangle
    drawRoundedTriPath(g, top, left, right, 28);
    g.fillStyle = '#1d3023';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#0e1911';
    g.stroke();

    // Rice peek at apex
    g.fillStyle = '#fffdf8';
    g.beginPath();
    g.arc(kcx, top.y + 42, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f3d9a4';
    g.beginPath();
    g.arc(kcx, top.y + 45, 20, 0, Math.PI * 2);
    g.fill();

    // Tear line if low integrity
    if (summary.avgIntegrity < 75) {
      g.strokeStyle = '#fffdf8';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(kcx - 42, kcy - 10);
      g.lineTo(kcx - 10, kcy + 14);
      g.lineTo(kcx + 22, kcy - 8);
      g.lineTo(kcx + 46, kcy + 20);
      g.stroke();
    } else {
      // Shiny ribbon & sparkles
      g.fillStyle = '#f5b700';
      roundRect(g, kcx - 104, kcy + 28, 208, 46, 12);
      g.fill();
      g.fillStyle = '#1b281f';
      g.font = `900 24px ${fontFamily}`;
      g.fillText(`보존율 ${summary.avgIntegrity}%`, kcx, kcy + 52);

      // Gold sparkles
      const sp = (sx, sy, sr, col) => {
        g.save();
        g.translate(sx, sy);
        g.fillStyle = col;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
          g.lineTo(Math.cos(a + Math.PI / 4) * (sr * 0.28), Math.sin(a + Math.PI / 4) * (sr * 0.28));
        }
        g.closePath();
        g.fill();
        g.restore();
      };
      sp(kcx - 145, kcy - 65, 24, '#f5b700');
      sp(kcx + 150, kcy - 48, 20, '#149e81');
      sp(kcx + 128, kcy - 125, 14, '#e8453c');
    }

    // Rank Badge on certificate
    const rBadgeColor = (summary.rank.grade === 'S+' || summary.rank.grade === 'S') ? '#e8453c'
      : summary.rank.grade === 'A' ? '#149e81'
      : summary.rank.grade === 'B' ? '#2563eb' : '#64748b';
    g.fillStyle = rBadgeColor;
    roundRect(g, W / 2 - 260, 742, 520, 76, 38);
    g.fill();
    g.fillStyle = '#fffdf8';
    g.font = `900 36px ${fontFamily}`;
    g.fillText(`${summary.rank.grade}등급 · ${summary.rank.title}`, W / 2, 781);

    // Citation sentence
    g.fillStyle = '#2d3b31';
    g.font = `700 28px ${fontFamily}`;
    g.fillText(summary.rank.comment, W / 2, 862);

    // Stats Box
    roundRect(g, 118, 906, W - 236, 214, 24);
    g.fillStyle = '#fffdf8';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#dfd4bc';
    g.stroke();

    const stats = [
      { label: '총점', value: `${summary.score.toLocaleString()}점`, col: '#e8453c' },
      { label: '완벽 / 개봉', value: `${summary.perfectCount} / ${summary.openedCount}개`, col: '#1b281f' },
      { label: '최대 콤보', value: `${summary.maxCombo}콤보`, col: '#d97706' },
      { label: '평균 김 보존율', value: `${summary.avgIntegrity}%`, col: '#0f7a63' }
    ];

    const colW = (W - 236) / 2;
    stats.forEach((st, idx) => {
      const colIdx = idx % 2;
      const rowIdx = Math.floor(idx / 2);
      const sx = 118 + colIdx * colW + colW / 2;
      const sy = 906 + rowIdx * 107 + 53;
      g.fillStyle = '#6c7a70';
      g.font = `700 21px ${fontFamily}`;
      g.fillText(st.label, sx, sy - 18);
      g.fillStyle = st.col;
      g.font = `900 40px ${fontFamily}`;
      g.fillText(st.value, sx, sy + 22);
    });

    // Cross divider inside stats box
    g.strokeStyle = '#ebe2cf';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W / 2, 926);
    g.lineTo(W / 2, 1100);
    g.moveTo(144, 1013);
    g.lineTo(W - 144, 1013);
    g.stroke();

    // Footer issue info
    g.textAlign = 'left';
    g.fillStyle = '#334137';
    g.font = `700 26px ${fontFamily}`;
    g.fillText(`발급일: ${summary.dateStr}`, 132, 1185);
    g.font = `900 30px ${fontFamily}`;
    g.fillStyle = '#1e3124';
    g.fillText('편의점 봉지관리국장', 132, 1230);

    // Official red stamp seal
    const stampX = W - 210;
    const stampY = 1205;
    g.save();
    g.translate(stampX, stampY);
    g.rotate(-0.14);
    g.strokeStyle = '#d9382e';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 58, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, 49, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#d9382e';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 22px ${fontFamily}`;
    const sealParts = summary.rank.seal.split(' ');
    if (sealParts.length >= 2) {
      g.fillText(sealParts[0], 0, -13);
      g.fillText(sealParts[1], 0, 15);
    } else {
      g.fillText(summary.rank.seal, 0, 0);
    }
    g.restore();

    // Subtle bottom watermark
    g.textAlign = 'center';
    g.fillStyle = '#8b8373';
    g.font = `700 20px ${fontFamily}`;
    g.fillText('memezip.me · 삼각김밥 1-2-3 완벽 개봉', W / 2, 1280);

    return c;
  }

  function downloadCertificate() {
    const summary = lastRoundSummary || {
      score,
      openedCount,
      perfectCount,
      maxCombo,
      avgIntegrity: history.length ? Math.round(history.reduce((s, h) => s + h.integrity, 0) / history.length) : 100,
      rank: getRank(score),
      dateStr: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
    };

    const certCanvas = generateCertificateCanvas(summary);
    const filename = `triangle-kimbap-certificate-${summary.rank.grade.replace('+', 'plus')}.png`;

    if (certCanvas.toBlob) {
      certCanvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast('📜 1080×1350 인증서 PNG 저장 완료!');
      }, 'image/png');
    } else {
      const url = certCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('📜 1080×1350 인증서 PNG 저장 완료!');
    }
  }

  /* =========================================================================
   * Boot
   * ========================================================================= */
  kimbap = createKimbap(true);
  updateGeometry();
  refreshTitleBest();

  const ro = new ResizeObserver(() => updateGeometry());
  ro.observe(canvasWrap);
  window.addEventListener('resize', updateGeometry);

  requestAnimationFrame(frame);
})();
