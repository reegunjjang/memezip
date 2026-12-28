(() => {
  'use strict';

  /* =========================================================================
   * Constants & Storage
   * ========================================================================= */
  const STORAGE_KEY = 'memezip_label_erase_v1';
  const GAME_DURATION = 60; // seconds
  const LOGICAL_W = 680;
  const LOGICAL_H = 490;
  const LABEL_X = 68;
  const LABEL_Y = 36;
  const LABEL_W = 544;
  const LABEL_H = 418;
  const GRID_CELL = 8;
  const ZONE_CLEAR_THRESHOLD = 0.89; // feels cleanly 100% covered without invisible-pixel frustration

  const FONT_STACK = '"Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", -apple-system, sans-serif';

  // Strictly fictional couriers, names, 010-0000-XXXX phones, fictional addresses
  const COURIERS = [
    { name: '종이박스 물류', slogan: '구김 없는 상상배송', color: '#1f2b4d', code: 'PB' },
    { name: '도토리 운송', slogan: '안전한 가상택배', color: '#8f4f20', code: 'DT' },
    { name: '구름익스프레스', slogan: '가벼운 밈배송', color: '#1b6f8a', code: 'CR' },
    { name: '토끼포스트', slogan: '깡총 가상물류', color: '#9c2f48', code: 'TK' },
    { name: '보름달 택배', slogan: '밤새 달리는 종이상자', color: '#394078', code: 'BM' },
  ];

  const FAKE_NAMES = [
    '김밈집', '박종이', '이구름', '최도토리', '정다람',
    '한모래', '오토끼', '송고래', '윤보리', '임호빵',
    '강소라', '조밤톨', '서비누', '신감자', '홍마루',
  ];

  const FAKE_SENDERS = [
    '상상스토어 (가상몰)', '종이컵공방 밈점', '보들담요 마켓',
    '꿀잠베개 팩토리', '바삭쿠키 아뜰리에', '동네문방구 온라인',
  ];

  const FAKE_ITEMS = [
    '폭신한 구름 쿠션 1EA', '재활용 테이프 커터기 2SET',
    '귀여운 고양이 머그컵 1EA', '두툼한 크라프트 노트 3권',
    '무소음 키보드 키캡 세트', '미니 데스크 정리함 1EA',
    '따뜻한 수면양말 4켤레', '감성 우드 코스터 2EA',
  ];

  const FAKE_PHONES = [
    '010-0000-0000', '010-0000-0001', '010-0000-0007', '010-0000-0012',
    '010-0000-0024', '010-0000-0042', '010-0000-0077', '010-0000-0088',
    '010-0000-0099', '050-0000-0000', '050-0000-0033', '050-0000-0055',
  ];

  const FAKE_ADDRESSES = [
    ['가상시 밈구 행복로 00길 00', '상상빌라 000동 000호'],
    ['판타지시 종이구 골판지로 00', '테이프아파트 000동 000호'],
    ['동화시 구름구 솜사탕길 00-0', '무지개오피스텔 000호'],
    ['하늘시 별빛구 은하수로 00', '달빛맨션 00층 000호'],
    ['초원시 토끼구 당근대로 00', '클로버하우스 000호'],
    ['바다시 모래구 파도길 00번지', '등대타운 000동 000호'],
    ['숲속시 도토리구 솔잎로 00', '다람쥐빌리지 000호'],
  ];

  const FAKE_MEMOS = [
    '공동현관 #0000* · 문앞 보관',
    '벨 누르지 말고 #0000 종!',
    '가상보관함 비밀번호 0000',
    '경비실 없음 · 코드 #0000#',
  ];

  const LABEL_TYPES = {
    normal: {
      id: 'normal',
      badge: '일반 감열지',
      tip: '어느 도구로도 OK! 넓은 바코드는 보안 롤러 추천',
      cssClass: '',
      scoreMult: 1.0,
      bestTool: 'roller',
      rates: { roller: 1.08, marker: 0.96, wipe: 1.05 },
    },
    tiny: {
      id: 'tiny',
      badge: '초소형 주소',
      tip: '작은 글씨 구석구석! 검정 매직으로 정밀하게',
      cssClass: 'type-tiny',
      scoreMult: 1.25,
      bestTool: 'marker',
      rates: { roller: 0.78, marker: 1.38, wipe: 0.95 },
    },
    coated: {
      id: 'coated',
      badge: '코팅 송장',
      tip: '반짝 비닐 코팅! 여러 번 꾹꾹 문질러야 지워져요',
      cssClass: 'type-coated',
      scoreMult: 1.35,
      bestTool: 'marker',
      rates: { roller: 0.44, marker: 0.78, wipe: 0.56 },
    },
    wet: {
      id: 'wet',
      badge: '젖은 송장',
      tip: '물기 가득! 물티슈로 문지르면 잉크가 싹 녹아요',
      cssClass: 'type-wet',
      scoreMult: 1.25,
      bestTool: 'wipe',
      rates: { roller: 0.54, marker: 0.48, wipe: 1.65 },
    },
    'coated-tiny': {
      id: 'coated-tiny',
      badge: '코팅+초소형',
      tip: '고난도 송장! 검정 매직으로 꼼꼼히 덧칠하세요',
      cssClass: 'type-coated-tiny',
      scoreMult: 1.5,
      bestTool: 'marker',
      rates: { roller: 0.40, marker: 0.86, wipe: 0.54 },
    },
    vip: {
      id: 'vip',
      badge: 'VIP 5구역 송장',
      tip: 'QR·현관 메모까지 5곳! 롤러+매직 콤보 추천',
      cssClass: 'type-vip',
      scoreMult: 1.6,
      bestTool: 'roller',
      rates: { roller: 0.92, marker: 0.96, wipe: 0.88 },
    },
  };

  const TOOLS = {
    roller: { id: 'roller', name: '보안 롤러', radius: 29, stampSpacing: 16 },
    marker: { id: 'marker', name: '검정 매직', radius: 19, stampSpacing: 6 },
    wipe:   { id: 'wipe',   name: '물티슈',   radius: 26, stampSpacing: 9 },
  };

  const RANKS = [
    { min: 7000, title: '개인정보 철벽 수호자', sub: '전설의 완벽 마스킹 마스터!', grade: 'SSS', color: '#df4938' },
    { min: 4800, title: '롤러의 달인', sub: '이 구역 분리수거 쓱싹 장인!', grade: 'SS', color: '#c73526' },
    { min: 3000, title: '현관 보안관', sub: '택배기사님도 못 읽을 완벽 차단!', grade: 'S', color: '#0e9665' },
    { min: 1700, title: '분리수거 모범생', sub: '주소·번호 모두 꼼꼼히 가렸어요!', grade: 'A', color: '#1e9db6' },
    { min: 700,  title: '쓱싹 수련생', sub: '손맛이 살아나고 있어요!', grade: 'B', color: '#d98a10' },
    { min: 0,    title: '송장 입문자', sub: '테이프 한 조각 뗀 느낌! 한 번 더!', grade: 'C', color: '#5a6270' },
  ];

  /* =========================================================================
   * DOM Refs
   * ========================================================================= */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const certPreviewCanvas = document.getElementById('certPreviewCanvas');
  const floatLayer = document.getElementById('floatLayer');
  const scrubCue = document.getElementById('scrubCue');

  const scoreVal = document.getElementById('scoreVal');
  const clearedVal = document.getElementById('clearedVal');
  const comboPill = document.getElementById('comboPill');
  const comboVal = document.getElementById('comboVal');
  const timerBlock = document.querySelector('.timer-block');
  const timerVal = document.getElementById('timerVal');
  const timerTrack = document.getElementById('timerTrack');
  const timerFill = document.getElementById('timerFill');
  const bestVal = document.getElementById('bestVal');
  const muteBtn = document.getElementById('muteBtn');
  const restartBtn = document.getElementById('restartBtn');

  const labelTypeBadge = document.getElementById('labelTypeBadge');
  const labelTip = document.getElementById('labelTip');
  const boxNumBadge = document.getElementById('boxNumBadge');
  const zoneChipsEl = document.getElementById('zoneChips');

  const toolButtons = Array.from(document.querySelectorAll('.tool-btn'));
  const startOverlay = document.getElementById('startOverlay');
  const resultOverlay = document.getElementById('resultOverlay');
  const startBestVal = document.getElementById('startBestVal');
  const startBestBoxes = document.getElementById('startBestBoxes');
  const startBtn = document.getElementById('startBtn');
  const retryBtn = document.getElementById('retryBtn');
  const downloadCertBtn = document.getElementById('downloadCertBtn');
  const copyShareBtn = document.getElementById('copyShareBtn');
  const toastEl = document.getElementById('toast');

  const resultKicker = document.getElementById('resultKicker');
  const resultTitle = document.getElementById('resultTitle');
  const resultSubtitle = document.getElementById('resultSubtitle');
  const gradeSeal = document.getElementById('gradeSeal');
  const finalScoreVal = document.getElementById('finalScoreVal');
  const newBestTag = document.getElementById('newBestTag');
  const finalBoxesVal = document.getElementById('finalBoxesVal');
  const finalComboVal = document.getElementById('finalComboVal');
  const finalAvgVal = document.getElementById('finalAvgVal');
  const finalToolVal = document.getElementById('finalToolVal');
  const finalBestVal = document.getElementById('finalBestVal');
  const finalZonesVal = document.getElementById('finalZonesVal');

  /* =========================================================================
   * Offscreen Canvases (Label Paper, Masking Overlay, Roller Tile)
   * ========================================================================= */
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = LABEL_W;
  labelCanvas.height = LABEL_H;
  const labelCtx = labelCanvas.getContext('2d');

  // Stores the user-drawn mask/ink strokes (roller pattern + black marker)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = LABEL_W;
  maskCanvas.height = LABEL_H;
  const maskCtx = maskCanvas.getContext('2d');

  // Stores clean paper background to reveal when wet wipe dissolves thermal ink
  const blankPaperCanvas = document.createElement('canvas');
  blankPaperCanvas.width = LABEL_W;
  blankPaperCanvas.height = LABEL_H;
  const blankPaperCtx = blankPaperCanvas.getContext('2d');

  // Stores wet-wipe erased mask (composited on top of thermal text)
  const wipeCanvas = document.createElement('canvas');
  wipeCanvas.width = LABEL_W;
  wipeCanvas.height = LABEL_H;
  const wipeCtx = wipeCanvas.getContext('2d');

  // Roller privacy pattern tile
  const rollerTile = document.createElement('canvas');
  rollerTile.width = 72;
  rollerTile.height = 48;
  const rtCtx = rollerTile.getContext('2d');
  rtCtx.fillStyle = '#1d2740';
  rtCtx.fillRect(0, 0, 72, 48);
  rtCtx.fillStyle = 'rgba(215, 226, 250, 0.72)';
  rtCtx.font = `bold 11px ${FONT_STACK}`;
  const glyphs = '가나■다라◆마바※01●사아▲';
  for (let y = 11; y < 48; y += 13) {
    let row = '';
    for (let i = 0; i < 8; i++) {
      row += glyphs[(i * 3 + y) % glyphs.length];
    }
    rtCtx.fillText(row, 2, y);
  }
  const rollerPattern = maskCtx.createPattern(rollerTile, 'repeat');

  /* =========================================================================
   * Audio Engine (Web Audio API - zero external files)
   * ========================================================================= */
  const audio = {
    ctx: null,
    noiseBuf: null,
    muted: false,
    lastScrubAt: 0,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        const len = this.ctx.sampleRate * 0.4;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playScrub(tool, isCoated) {
      const c = this.ensure();
      if (!c || !this.noiseBuf) return;
      const now = c.currentTime;
      if (now - this.lastScrubAt < (tool === 'roller' ? 0.085 : 0.065)) return;
      this.lastScrubAt = now;

      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = c.createBiquadFilter();
      const gain = c.createGain();

      if (tool === 'roller') {
        filter.type = 'bandpass';
        filter.frequency.value = 620 + Math.random() * 200;
        filter.Q.value = 1.6;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        src.connect(filter).connect(gain).connect(c.destination);
        src.start(now, Math.random() * 0.12, 0.1);

        // tiny roller click
        const osc = c.createOscillator();
        const g2 = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160 + Math.random() * 40, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.03);
        g2.gain.setValueAtTime(0.04, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(g2).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (tool === 'marker') {
        filter.type = 'bandpass';
        filter.frequency.value = isCoated ? 2400 + Math.random() * 500 : 1500 + Math.random() * 420;
        filter.Q.value = isCoated ? 3.5 : 2.2;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(isCoated ? 0.045 : 0.065, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        src.connect(filter).connect(gain).connect(c.destination);
        src.start(now, Math.random() * 0.2, 0.08);
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 1150 + Math.random() * 260;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.07, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        src.connect(filter).connect(gain).connect(c.destination);
        src.start(now, Math.random() * 0.15, 0.12);
      }
    },
    playZoneClear(comboCount) {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      const base = 523.25 * Math.pow(1.06, Math.min(comboCount, 6));
      [base, base * 1.25].forEach((freq, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.055 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
        osc.connect(g).connect(c.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.24);
      });
    },
    playBoxComplete(combo) {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      // Stamp thud
      const thud = c.createOscillator();
      const tg = c.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(140, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.12);
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thud.connect(tg).connect(c.destination);
      thud.start(now);
      thud.stop(now + 0.15);

      // Ding-dong chime
      const notes = combo >= 3 ? [659.25, 830.61, 1046.5] : [587.33, 880.0];
      notes.forEach((f, idx) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = idx === notes.length - 1 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, now + 0.05 + idx * 0.085);
        g.gain.setValueAtTime(0.001, now + 0.05 + idx * 0.085);
        g.gain.linearRampToValueAtTime(0.13, now + 0.065 + idx * 0.085);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42 + idx * 0.085);
        o.connect(g).connect(c.destination);
        o.start(now + 0.05 + idx * 0.085);
        o.stop(now + 0.45 + idx * 0.085);
      });
    },
    playTick() {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(860, now);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.035);
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g).connect(c.destination);
      o.start(now);
      o.stop(now + 0.05);
    },
    playToolSwitch() {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(440, now);
      o.frequency.exponentialRampToValueAtTime(620, now + 0.045);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      o.connect(g).connect(c.destination);
      o.start(now);
      o.stop(now + 0.07);
    },
    playGameOver() {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, idx) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        const t = now + idx * 0.075;
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + 0.58);
      });
    },
  };

  /* =========================================================================
   * Persistent Storage
   * ========================================================================= */
  let saved = { bestScore: 0, bestBoxes: 0, muted: false };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      saved.bestScore = Number(parsed.bestScore) || 0;
      saved.bestBoxes = Number(parsed.bestBoxes) || 0;
      saved.muted = Boolean(parsed.muted);
    }
  } catch (_) {}

  audio.muted = saved.muted;
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (_) {}
  }

  /* =========================================================================
   * Game State
   * ========================================================================= */
  let mode = 'start'; // 'start' | 'playing' | 'transition' | 'result'
  let timeLeft = GAME_DURATION;
  let lastTickSecond = GAME_DURATION;
  let lastFrameAt = 0;

  let score = 0;
  let boxesCleared = 0;
  let totalZonesCleared = 0;
  let combo = 0;
  let maxCombo = 0;
  let boxIndex = 0;
  let boxStartedAt = 0;
  let boxClearTimes = [];
  let toolUsage = { roller: 0, marker: 0, wipe: 0 };
  let hasScrubbedOnce = false;

  let currentTool = 'roller';
  let currentLabel = null;
  let stampAnim = 0; // 0..1 when box complete stamp slams
  let slideOffset = 0; // -1..1 for cardboard slide in/out
  let slideState = 'none'; // 'none' | 'in' | 'out'
  let shakeMag = 0;
  let transitionTimer = 0;

  let pointerDown = false;
  let pointerPos = { x: LOGICAL_W / 2, y: LOGICAL_H / 2, inside: false };
  let lastScrubPos = null;
  let rollerDistanceAccum = 0;

  // Keyboard scrub cursor
  const keysHeld = new Set();
  let kbCursorActive = false;

  // Particles
  let particles = [];

  // Last result cache for cert download & clipboard copy
  let lastResult = null;

  /* =========================================================================
   * Helper Functions
   * ========================================================================= */
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function formatNumber(n) {
    return Math.round(n).toLocaleString('ko-KR');
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 1900);
  }

  function spawnFloat(logicalX, logicalY, text, cls = 'good') {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / LOGICAL_W;
    const scaleY = rect.height / LOGICAL_H;
    const el = document.createElement('div');
    el.className = `float-pop ${cls}`;
    el.textContent = text;
    el.style.left = `${logicalX * scaleX}px`;
    el.style.top = `${logicalY * scaleY}px`;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function spawnParticles(x, y, color, count = 8, kind = 'circle') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'confetti' ? 80 : 30),
        size: kind === 'confetti' ? 5 + Math.random() * 5 : 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.45 + Math.random() * 0.35,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        kind,
      });
    }
  }

  function chooseLabelType(idx) {
    // Curated progression for great pacing inside 60s
    if (idx === 1) return 'normal';
    if (idx === 2) return 'tiny';
    if (idx === 3) return 'coated';
    if (idx === 4) return 'wet';
    if (idx === 5) return 'vip';
    const pool = ['coated', 'wet', 'tiny', 'coated-tiny', 'vip', 'normal'];
    return pool[(idx + Math.floor(Math.random() * 3)) % pool.length];
  }

  function buildZoneGrid(zone) {
    const cols = Math.max(2, Math.ceil(zone.w / GRID_CELL));
    const rows = Math.max(2, Math.ceil(zone.h / GRID_CELL));
    return {
      cols,
      rows,
      cells: new Float32Array(cols * rows),
      covered: 0,
      pct: 0,
      done: false,
      lastTool: 'roller',
    };
  }

  /* =========================================================================
   * Procedural Shipping Label Generator & Renderer
   * ========================================================================= */
  function generateLabel(idx) {
    const typeKey = chooseLabelType(idx);
    const type = LABEL_TYPES[typeKey];
    const courier = pick(COURIERS);
    const name = pick(FAKE_NAMES);
    const phone = pick(FAKE_PHONES);
    const addr = pick(FAKE_ADDRESSES);
    const sender = pick(FAKE_SENDERS);
    const item = pick(FAKE_ITEMS);
    const memo = pick(FAKE_MEMOS);
    const tracking = `0000-0000-${String(1000 + Math.floor(Math.random() * 8999))}`;
    const routeCode = `${courier.code}-${String(10 + Math.floor(Math.random() * 89))}`;
    const hubCode = `G${Math.floor(Math.random() * 9)}`;
    const tilt = ((Math.random() - 0.5) * 0.036); // subtle organic sticker angle

    // Define PII zones in label-local coordinates (544 x 418)
    let zones;
    if (typeKey === 'tiny' || typeKey === 'coated-tiny') {
      zones = [
        { id: 'name',    label: '이름',   x: 24,  y: 94,  w: 150, h: 36, text: name },
        { id: 'phone',   label: '전화',   x: 218, y: 94,  w: 224, h: 36, text: phone },
        { id: 'address', label: '주소',   x: 24,  y: 148, w: 356, h: 52, text: `${addr[0]}\n${addr[1]}` },
        { id: 'barcode', label: '바코드', x: 34,  y: 294, w: 476, h: 84, text: tracking },
      ];
    } else if (typeKey === 'vip') {
      zones = [
        { id: 'name',    label: '이름',   x: 24,  y: 90,  w: 162, h: 42, text: name },
        { id: 'phone',   label: '전화',   x: 204, y: 90,  w: 216, h: 42, text: phone },
        { id: 'address', label: '주소',   x: 24,  y: 148, w: 386, h: 64, text: `${addr[0]}\n${addr[1]}` },
        { id: 'memo',    label: '현관/QR',x: 424, y: 90,  w: 96,  h: 122, text: memo },
        { id: 'barcode', label: '바코드', x: 28,  y: 294, w: 488, h: 86, text: tracking },
      ];
    } else {
      zones = [
        { id: 'name',    label: '이름',   x: 24,  y: 92,  w: 186, h: 46, text: name },
        { id: 'phone',   label: '전화',   x: 228, y: 92,  w: 288, h: 46, text: phone },
        { id: 'address', label: '주소',   x: 24,  y: 154, w: 492, h: 68, text: `${addr[0]}\n${addr[1]}` },
        { id: 'barcode', label: '바코드', x: 28,  y: 292, w: 488, h: 90, text: tracking },
      ];
    }

    zones.forEach((z) => {
      z.grid = buildZoneGrid(z);
    });

    // Random wet droplets (visual flavor)
    const droplets = [];
    if (typeKey === 'wet') {
      for (let i = 0; i < 22; i++) {
        droplets.push({
          x: 26 + Math.random() * (LABEL_W - 52),
          y: 26 + Math.random() * (LABEL_H - 52),
          r: 6 + Math.random() * 16,
        });
      }
    }

    const label = {
      index: idx,
      typeKey,
      type,
      courier,
      name,
      phone,
      addr,
      sender,
      item,
      memo,
      tracking,
      routeCode,
      hubCode,
      tilt,
      zones,
      droplets,
    };

    renderLabelBase(label);
    return label;
  }

  function renderLabelBase(label) {
    // 1. Blank thermal paper (revealed under wet wipe)
    const bp = blankPaperCtx;
    bp.clearRect(0, 0, LABEL_W, LABEL_H);
    bp.fillStyle = label.typeKey === 'wet' ? '#f3f7fa' : '#fdfcf8';
    bp.fillRect(0, 0, LABEL_W, LABEL_H);
    // Subtle paper fiber noise
    for (let i = 0; i < 420; i++) {
      bp.fillStyle = `rgba(140, 125, 100, ${Math.random() * 0.045})`;
      bp.fillRect(Math.random() * LABEL_W, Math.random() * LABEL_H, 2, 1.5);
    }
    // Outer thermal border
    bp.strokeStyle = '#c5bfb4';
    bp.lineWidth = 2;
    bp.strokeRect(10, 10, LABEL_W - 20, LABEL_H - 20);

    // 2. Full printed label
    const lc = labelCtx;
    lc.clearRect(0, 0, LABEL_W, LABEL_H);
    lc.drawImage(blankPaperCanvas, 0, 0);

    // Header band (fictional courier branding)
    lc.fillStyle = label.courier.color;
    lc.fillRect(10, 10, LABEL_W - 20, 62);

    // Big route code box on left
    lc.fillStyle = 'rgba(255,255,255,0.16)';
    lc.fillRect(20, 18, 92, 46);
    lc.fillStyle = '#ffffff';
    lc.font = `900 22px ${FONT_STACK}`;
    lc.textAlign = 'center';
    lc.textBaseline = 'middle';
    lc.fillText(label.routeCode, 66, 42);

    lc.textAlign = 'left';
    lc.font = `900 21px ${FONT_STACK}`;
    lc.fillText(label.courier.name, 126, 33);
    lc.font = `700 12px ${FONT_STACK}`;
    lc.fillStyle = 'rgba(255,255,255,0.82)';
    lc.fillText(`${label.courier.slogan} · 가상 송장 (실존 정보 아님)`, 126, 54);

    // Hub badge
    lc.fillStyle = '#fef3c7';
    lc.fillRect(LABEL_W - 88, 20, 64, 42);
    lc.fillStyle = '#1f2b4d';
    lc.textAlign = 'center';
    lc.font = `900 24px ${FONT_STACK}`;
    lc.fillText(label.hubCode, LABEL_W - 56, 42);

    // Structural horizontal lines
    lc.strokeStyle = '#363c48';
    lc.lineWidth = 1.6;
    lc.beginPath();
    lc.moveTo(18, 82); lc.lineTo(LABEL_W - 18, 82);
    lc.moveTo(18, 228); lc.lineTo(LABEL_W - 18, 228);
    lc.moveTo(18, 282); lc.lineTo(LABEL_W - 18, 282);
    lc.stroke();

    // Non-PII product & sender strip
    lc.textAlign = 'left';
    lc.textBaseline = 'top';
    lc.fillStyle = '#5a6270';
    lc.font = `800 11px ${FONT_STACK}`;
    lc.fillText('보내는곳', 26, 236);
    lc.fillStyle = '#1f2b4d';
    lc.font = `700 13.5px ${FONT_STACK}`;
    lc.fillText(label.sender, 84, 235);

    lc.fillStyle = '#5a6270';
    lc.font = `800 11px ${FONT_STACK}`;
    lc.fillText('상품정보', 26, 258);
    lc.fillStyle = '#1f2b4d';
    lc.font = `700 13.5px ${FONT_STACK}`;
    lc.fillText(label.item, 84, 257);

    // Safe badge on right
    lc.fillStyle = '#e7edf5';
    lc.fillRect(LABEL_W - 122, 236, 98, 38);
    lc.strokeStyle = '#8b9ab2';
    lc.lineWidth = 1.2;
    lc.strokeRect(LABEL_W - 122, 236, 98, 38);
    lc.fillStyle = '#334155';
    lc.textAlign = 'center';
    lc.font = `900 11px ${FONT_STACK}`;
    lc.fillText('취급주의', LABEL_W - 73, 242);
    lc.font = `700 10.5px ${FONT_STACK}`;
    lc.fillText('분리수거 필수', LABEL_W - 73, 258);

    // Draw each PII zone content
    const isTiny = label.typeKey === 'tiny' || label.typeKey === 'coated-tiny';
    label.zones.forEach((z) => {
      lc.fillStyle = '#fff9f7';
      lc.fillRect(z.x, z.y, z.w, z.h);

      lc.textAlign = 'left';
      lc.textBaseline = 'top';

      if (z.id === 'name') {
        lc.fillStyle = '#b91c1c';
        lc.font = `800 10px ${FONT_STACK}`;
        lc.fillText('받는분', z.x + 8, z.y + 5);
        lc.fillStyle = '#141820';
        lc.font = `900 ${isTiny ? 15 : 22}px ${FONT_STACK}`;
        lc.fillText(label.name, z.x + 8, z.y + (isTiny ? 16 : 18));
      } else if (z.id === 'phone') {
        lc.fillStyle = '#b91c1c';
        lc.font = `800 10px ${FONT_STACK}`;
        lc.fillText('연락처', z.x + 8, z.y + 5);
        lc.fillStyle = '#141820';
        lc.font = `900 ${isTiny ? 14 : 21}px ${FONT_STACK}`;
        lc.fillText(label.phone, z.x + 8, z.y + (isTiny ? 17 : 19));
      } else if (z.id === 'address') {
        lc.fillStyle = '#b91c1c';
        lc.font = `800 10px ${FONT_STACK}`;
        lc.fillText('상세주소', z.x + 8, z.y + 5);
        lc.fillStyle = '#141820';
        lc.font = `800 ${isTiny ? 12.5 : 17}px ${FONT_STACK}`;
        lc.fillText(label.addr[0], z.x + 8, z.y + (isTiny ? 18 : 20));
        lc.font = `700 ${isTiny ? 11.5 : 15.5}px ${FONT_STACK}`;
        lc.fillText(label.addr[1], z.x + 8, z.y + (isTiny ? 34 : 42));
      } else if (z.id === 'memo') {
        // Fake QR pixel matrix + entrance code
        lc.fillStyle = '#b91c1c';
        lc.font = `800 9.5px ${FONT_STACK}`;
        lc.textAlign = 'center';
        lc.fillText('현관 / QR', z.x + z.w / 2, z.y + 4);
        const qSize = 62;
        const qx = z.x + (z.w - qSize) / 2;
        const qy = z.y + 20;
        lc.fillStyle = '#141820';
        const cell = 6;
        for (let r = 0; r < 10; r++) {
          for (let c = 0; c < 10; c++) {
            const isCorner = (r < 3 && c < 3) || (r < 3 && c > 6) || (r > 6 && c < 3);
            if (isCorner || ((r * 7 + c * 11 + label.index) % 3 === 0)) {
              lc.fillRect(qx + c * cell, qy + r * cell, cell - 1, cell - 1);
            }
          }
        }
        lc.font = `800 9.5px ${FONT_STACK}`;
        lc.fillStyle = '#1f2b4d';
        lc.fillText('코드 #0000*', z.x + z.w / 2, z.y + 92);
        lc.fillText('문앞 보관', z.x + z.w / 2, z.y + 105);
      } else if (z.id === 'barcode') {
        // Clean 1D barcode
        const bx = z.x + 22;
        const bw = z.w - 44;
        const by = z.y + 10;
        const bh = z.h - 32;
        lc.fillStyle = '#111419';
        let cursor = bx;
        let seed = 17 + label.index * 31;
        while (cursor < bx + bw - 3) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          const barW = 2 + (seed % 5);
          const gapW = 2 + ((seed >> 4) % 4);
          if (cursor + barW <= bx + bw) {
            lc.fillRect(cursor, by, barW, bh);
          }
          cursor += barW + gapW;
        }
        lc.textAlign = 'center';
        lc.font = `900 13.5px ${FONT_STACK}`;
        lc.fillStyle = '#1a1f29';
        lc.fillText(`운송장 ${label.tracking}`, z.x + z.w / 2, by + bh + 6);
      }
    });

    // Footer micro caption
    lc.textAlign = 'center';
    lc.fillStyle = '#6b7280';
    lc.font = `700 10px ${FONT_STACK}`;
    lc.fillText('※ 밈집(memezip.me) 가상 택배 송장 · 실제 개인정보가 아닙니다', LABEL_W / 2, LABEL_H - 28);

    // Clear masking overlays for new label
    maskCtx.clearRect(0, 0, LABEL_W, LABEL_H);
    wipeCtx.clearRect(0, 0, LABEL_W, LABEL_H);
  }

  /* =========================================================================
   * Zone Chips UI
   * ========================================================================= */
  function renderZoneChips() {
    zoneChipsEl.innerHTML = '';
    if (!currentLabel) return;
    currentLabel.zones.forEach((z) => {
      const chip = document.createElement('div');
      chip.className = 'zone-chip';
      chip.dataset.zoneId = z.id;
      chip.innerHTML = `<div class="zone-chip-bg"></div><span>${z.label}</span><strong>0%</strong>`;
      zoneChipsEl.appendChild(chip);
    });
  }

  function updateZoneChip(zone) {
    const chip = zoneChipsEl.querySelector(`[data-zone-id="${zone.id}"]`);
    if (!chip) return;
    const bg = chip.querySelector('.zone-chip-bg');
    const pctEl = chip.querySelector('strong');
    const pct = zone.done ? 100 : Math.min(99, Math.round(zone.grid.pct * 100));
    bg.style.width = `${pct}%`;
    pctEl.textContent = zone.done ? '✓' : `${pct}%`;
    chip.classList.toggle('done', zone.done);
    chip.classList.toggle('almost', !zone.done && zone.grid.pct >= 0.72);
  }

  function updateMetaUI() {
    if (!currentLabel) return;
    const t = currentLabel.type;
    labelTypeBadge.textContent = t.badge;
    labelTypeBadge.className = `label-type-badge ${t.cssClass}`;
    labelTip.textContent = t.tip;
    boxNumBadge.textContent = `#${currentLabel.index}`;

    toolButtons.forEach((btn) => {
      btn.classList.toggle('recommended', btn.dataset.tool === t.bestTool);
    });
  }

  function updateHudUI() {
    scoreVal.textContent = formatNumber(score);
    clearedVal.textContent = formatNumber(boxesCleared);
    comboVal.textContent = combo;
    comboPill.classList.toggle('active', combo >= 2);

    bestVal.textContent = formatNumber(Math.max(saved.bestScore, score));
    startBestVal.textContent = formatNumber(saved.bestScore);
    startBestBoxes.textContent = formatNumber(saved.bestBoxes);

    const clamped = Math.max(0, timeLeft);
    timerVal.textContent = clamped.toFixed(1);
    const pct = (clamped / GAME_DURATION) * 100;
    timerFill.style.width = `${pct}%`;
    timerTrack.setAttribute('aria-valuenow', String(Math.ceil(clamped)));
    timerBlock.classList.toggle('warn', clamped <= 15 && clamped > 8);
    timerBlock.classList.toggle('danger', clamped <= 8 && mode === 'playing');
  }

  /* =========================================================================
   * Scrubbing & Coverage Engine
   * ========================================================================= */
  function canvasToLabel(lx, ly) {
    // Inverse transform of label centering + slight tilt
    const cx = LOGICAL_W / 2;
    const cy = LOGICAL_H / 2;
    const dx = lx - cx;
    const dy = ly - cy;
    const ang = -(currentLabel ? currentLabel.tilt : 0);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const rx = dx * cos - dy * sin + LABEL_W / 2;
    const ry = dx * sin + dy * cos + LABEL_H / 2;
    return { x: rx, y: ry };
  }

  function labelToCanvas(rx, ry) {
    const cx = LOGICAL_W / 2;
    const cy = LOGICAL_H / 2;
    const dx = rx - LABEL_W / 2;
    const dy = ry - LABEL_H / 2;
    const ang = currentLabel ? currentLabel.tilt : 0;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    return {
      x: dx * cos - dy * sin + cx,
      y: dx * sin + dy * cos + cy,
    };
  }

  function stampVisualAndGrid(px, py, isSegmentStart) {
    if (!currentLabel || mode !== 'playing') return;
    const tool = TOOLS[currentTool];
    const rate = currentLabel.type.rates[currentTool];
    const isCoated = currentLabel.typeKey === 'coated' || currentLabel.typeKey === 'coated-tiny';
    const isWet = currentLabel.typeKey === 'wet';

    if (!hasScrubbedOnce) {
      hasScrubbedOnce = true;
      scrubCue.classList.add('hidden');
    }

    // Clamp drawing strictly inside label borders for clean look
    if (px < -tool.radius || py < -tool.radius || px > LABEL_W + tool.radius || py > LABEL_H + tool.radius) {
      return;
    }

    if (currentTool === 'roller') {
      maskCtx.save();
      maskCtx.globalAlpha = isCoated ? 0.34 : isWet ? 0.42 : 0.88;
      maskCtx.fillStyle = rollerPattern;
      maskCtx.beginPath();
      maskCtx.roundRect(px - 28, py - 15, 56, 30, 5);
      maskCtx.fill();
      // Subtle edge stamp line
      maskCtx.strokeStyle = 'rgba(20, 28, 48, 0.25)';
      maskCtx.lineWidth = 1;
      maskCtx.stroke();
      maskCtx.restore();
    } else if (currentTool === 'marker') {
      maskCtx.save();
      maskCtx.globalAlpha = isWet ? 0.40 : isCoated ? 0.56 : 0.94;
      maskCtx.fillStyle = isWet ? '#232a36' : '#12151c';
      maskCtx.beginPath();
      maskCtx.ellipse(px, py, tool.radius, tool.radius * 0.78, -0.3, 0, Math.PI * 2);
      maskCtx.fill();
      maskCtx.restore();
    } else {
      // Wet wipe reveals clean white paper layer over thermal text
      wipeCtx.save();
      wipeCtx.globalAlpha = isWet ? 0.95 : isCoated ? 0.44 : 0.82;
      const grad = wipeCtx.createRadialGradient(px, py, 2, px, py, tool.radius);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.72, 'rgba(244, 251, 253, 0.9)');
      grad.addColorStop(1, 'rgba(244, 251, 253, 0)');
      wipeCtx.fillStyle = grad;
      wipeCtx.beginPath();
      wipeCtx.arc(px, py, tool.radius, 0, Math.PI * 2);
      wipeCtx.fill();
      wipeCtx.restore();
    }

    // Also spawn subtle tactile particles
    if (isSegmentStart || Math.random() < 0.32) {
      const cPos = labelToCanvas(px, py);
      if (currentTool === 'wipe') {
        spawnParticles(cPos.x, cPos.y, '#7bd9ec', 2, 'circle');
      } else if (currentTool === 'marker' && isCoated) {
        spawnParticles(cPos.x, cPos.y, '#f8d47b', 1, 'circle');
      } else if (currentTool === 'roller') {
        spawnParticles(cPos.x, cPos.y, '#33487d', 1, 'circle');
      }
    }

    audio.playScrub(currentTool, isCoated);
    toolUsage[currentTool] = (toolUsage[currentTool] || 0) + 1;

    // Update coverage grids for overlapping PII zones
    const rEff = tool.radius * 1.06;
    const r2 = rEff * rEff;
    const wearDelta = (isSegmentStart ? 0.72 : 0.44) * rate;

    currentLabel.zones.forEach((z) => {
      if (z.done) return;
      if (px + rEff < z.x || px - rEff > z.x + z.w || py + rEff < z.y || py - rEff > z.y + z.h) {
        return;
      }
      const g = z.grid;
      const startCol = Math.max(0, Math.floor((px - rEff - z.x) / GRID_CELL));
      const endCol = Math.min(g.cols - 1, Math.floor((px + rEff - z.x) / GRID_CELL));
      const startRow = Math.max(0, Math.floor((py - rEff - z.y) / GRID_CELL));
      const endRow = Math.min(g.rows - 1, Math.floor((py + rEff - z.y) / GRID_CELL));

      let sum = 0;
      for (let r = startRow; r <= endRow; r++) {
        const cy = z.y + r * GRID_CELL + GRID_CELL / 2;
        const dy = cy - py;
        for (let c = startCol; c <= endCol; c++) {
          const cx = z.x + c * GRID_CELL + GRID_CELL / 2;
          const dx = cx - px;
          const d2 = dx * dx + dy * dy;
          if (d2 <= r2) {
            const idx = r * g.cols + c;
            if (g.cells[idx] < 1) {
              const falloff = d2 < r2 * 0.5 ? 1 : 0.68;
              g.cells[idx] = Math.min(1, g.cells[idx] + wearDelta * falloff);
              z.lastTool = currentTool;
            }
          }
        }
      }

      // Compute total coverage fraction
      const totalCells = g.cells.length;
      for (let i = 0; i < totalCells; i++) {
        sum += g.cells[i];
      }
      g.pct = sum / totalCells;

      if (g.pct >= ZONE_CLEAR_THRESHOLD) {
        completeZone(z);
      } else {
        updateZoneChip(z);
      }
    });
  }

  function scrubMove(lx, ly, isStart) {
    if (!currentLabel || mode !== 'playing') return;
    const p = canvasToLabel(lx, ly);
    if (isStart || !lastScrubPos) {
      stampVisualAndGrid(p.x, p.y, true);
      lastScrubPos = p;
      rollerDistanceAccum = 0;
      return;
    }

    const dx = p.x - lastScrubPos.x;
    const dy = p.y - lastScrubPos.y;
    const dist = Math.hypot(dx, dy);
    const step = TOOLS[currentTool].stampSpacing;

    if (dist < 1) return;
    if (currentTool === 'roller') {
      rollerDistanceAccum += dist;
      if (rollerDistanceAccum >= step * 0.55) {
        const count = Math.min(10, Math.max(1, Math.floor(dist / (step * 0.85))));
        for (let i = 1; i <= count; i++) {
          const t = i / count;
          stampVisualAndGrid(lastScrubPos.x + dx * t, lastScrubPos.y + dy * t, false);
        }
        rollerDistanceAccum = 0;
        lastScrubPos = p;
      }
    } else {
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        stampVisualAndGrid(lastScrubPos.x + dx * t, lastScrubPos.y + dy * t, false);
      }
      lastScrubPos = p;
    }
  }

  function completeZone(zone) {
    if (zone.done) return;
    zone.done = true;
    zone.grid.pct = 1;
    totalZonesCleared += 1;

    // Auto-finish visual mask cleanly so zero tiny specks remain!
    if (zone.lastTool === 'wipe') {
      wipeCtx.save();
      wipeCtx.globalAlpha = 1;
      wipeCtx.fillStyle = '#fdfcf8';
      wipeCtx.fillRect(zone.x - 2, zone.y - 2, zone.w + 4, zone.h + 4);
      wipeCtx.restore();
    } else if (zone.lastTool === 'roller') {
      maskCtx.save();
      maskCtx.globalAlpha = 0.96;
      maskCtx.fillStyle = rollerPattern;
      maskCtx.fillRect(zone.x - 2, zone.y - 2, zone.w + 4, zone.h + 4);
      maskCtx.restore();
    } else {
      maskCtx.save();
      maskCtx.globalAlpha = 0.97;
      maskCtx.fillStyle = '#141821';
      maskCtx.fillRect(zone.x - 2, zone.y - 2, zone.w + 4, zone.h + 4);
      maskCtx.restore();
    }

    const matchBonus = zone.lastTool === currentLabel.type.bestTool ? 45 : 0;
    const pts = Math.round(120 * currentLabel.type.scoreMult) + matchBonus;
    score += pts;

    updateZoneChip(zone);
    updateHudUI();
    audio.playZoneClear(combo);

    const center = labelToCanvas(zone.x + zone.w / 2, zone.y + zone.h / 2);
    spawnParticles(center.x, center.y, '#0e9665', 14, 'confetti');
    spawnFloat(center.x, center.y, matchBonus ? `+${pts} 궁합!` : `+${pts} 깔끔!`, matchBonus ? 'bonus' : 'good');
    if (navigator.vibrate) navigator.vibrate(14);

    // Check if ALL zones cleared
    if (currentLabel.zones.every((z) => z.done)) {
      completeBox();
    }
  }

  function completeBox() {
    mode = 'transition';
    boxesCleared += 1;
    combo += 1;
    if (combo > maxCombo) maxCombo = combo;

    const elapsedSec = Math.max(0.4, (performance.now() - boxStartedAt) / 1000);
    boxClearTimes.push(elapsedSec);

    const speedBonus = Math.max(0, Math.round((11 - elapsedSec) * 24));
    const comboBonus = combo * 80;
    const baseBonus = Math.round(300 * currentLabel.type.scoreMult);
    const totalBoxBonus = baseBonus + speedBonus + comboBonus;
    score += totalBoxBonus;

    // Reward every 3-combo streak with +2s bonus time!
    let timeBonusText = '';
    if (combo > 0 && combo % 3 === 0) {
      timeLeft = Math.min(GAME_DURATION, timeLeft + 2.0);
      timeBonusText = ' +2초!';
    }

    stampAnim = 1.0;
    shakeMag = 7;
    transitionTimer = 0.56;
    comboPill.classList.remove('pop');
    void comboPill.offsetWidth;
    comboPill.classList.add('pop');

    audio.playBoxComplete(combo);
    if (navigator.vibrate) navigator.vibrate([20, 30, 28]);

    spawnParticles(LOGICAL_W / 2, LOGICAL_H / 2, '#df4938', 16, 'confetti');
    spawnParticles(LOGICAL_W / 2, LOGICAL_H / 2, '#0e9665', 16, 'confetti');
    spawnParticles(LOGICAL_W / 2, LOGICAL_H / 2, '#f59e0b', 14, 'confetti');
    spawnFloat(LOGICAL_W / 2, LOGICAL_H / 2 - 42, `완벽 차단! +${totalBoxBonus}${timeBonusText}`, 'combo');

    updateHudUI();
  }

  function loadNextBox() {
    boxIndex += 1;
    currentLabel = generateLabel(boxIndex);
    boxStartedAt = performance.now();
    slideState = 'in';
    slideOffset = 1;
    stampAnim = 0;
    lastScrubPos = null;
    updateMetaUI();
    renderZoneChips();
    updateHudUI();
  }

  /* =========================================================================
   * Rendering Main Canvas
   * ========================================================================= */
  function drawCardboardBackground(c) {
    // Rich corrugated cardboard base
    const grad = c.createLinearGradient(0, 0, LOGICAL_W, LOGICAL_H);
    grad.addColorStop(0, '#d2a679');
    grad.addColorStop(0.5, '#c69565');
    grad.addColorStop(1, '#b68352');
    c.fillStyle = grad;
    c.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle flute corrugation lines
    c.fillStyle = 'rgba(92, 58, 28, 0.055)';
    for (let y = 0; y < LOGICAL_H; y += 7) {
      c.fillRect(0, y, LOGICAL_W, 2.5);
    }

    // Packing tape strips (top/bottom edges of box)
    c.fillStyle = 'rgba(236, 212, 168, 0.48)';
    c.fillRect(0, LOGICAL_H / 2 - 34, LOGICAL_W, 68);
    c.strokeStyle = 'rgba(130, 92, 52, 0.14)';
    c.lineWidth = 1;
    c.strokeRect(0, LOGICAL_H / 2 - 34, LOGICAL_W, 68);

    // Box crease line in center
    c.strokeStyle = 'rgba(84, 52, 24, 0.25)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, LOGICAL_H / 2);
    c.lineTo(LOGICAL_W, LOGICAL_H / 2);
    c.stroke();

    // Small eco recycling icon watermark in bottom-left corner
    c.save();
    c.translate(36, LOGICAL_H - 34);
    c.strokeStyle = 'rgba(72, 46, 22, 0.24)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 14, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(72, 46, 22, 0.24)';
    c.font = `900 10px ${FONT_STACK}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('종이', 0, 1);
    c.restore();
  }

  function renderFrame(now) {
    ctx.save();
    // Apply micro screen shake
    if (shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      ctx.translate(sx, sy);
    }

    drawCardboardBackground(ctx);

    if (currentLabel) {
      const easeSlide = slideState === 'in'
        ? slideOffset * slideOffset * LOGICAL_W * 0.9
        : slideState === 'out'
          ? -slideOffset * slideOffset * LOGICAL_W * 0.95
          : 0;

      ctx.save();
      ctx.translate(LOGICAL_W / 2 + easeSlide, LOGICAL_H / 2);
      ctx.rotate(currentLabel.tilt);

      // Sticker paper shadow
      ctx.save();
      ctx.shadowColor = 'rgba(42, 24, 10, 0.28)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#fdfcf8';
      ctx.fillRect(-LABEL_W / 2, -LABEL_H / 2, LABEL_W, LABEL_H);
      ctx.restore();

      const ox = -LABEL_W / 2;
      const oy = -LABEL_H / 2;

      // Base shipping label
      ctx.drawImage(labelCanvas, ox, oy);

      // Wet wipe clean erasure layer (composites blank white paper softly over thermal ink)
      ctx.drawImage(wipeCanvas, ox, oy);

      // Roller & marker blackout mask layer
      ctx.drawImage(maskCanvas, ox, oy);

      // Special surface overlays (coated glossy sheen / wet droplets)
      if (currentLabel.typeKey === 'coated' || currentLabel.typeKey === 'coated-tiny') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, LABEL_W, LABEL_H);
        ctx.clip();
        const sheen = ctx.createLinearGradient(ox, oy, ox + LABEL_W, oy + LABEL_H);
        const shift = ((now * 0.00028) % 1) * 0.4;
        sheen.addColorStop(Math.max(0, 0.05 + shift), 'rgba(255,255,255,0)');
        sheen.addColorStop(Math.max(0.05, 0.24 + shift), 'rgba(255,255,255,0.44)');
        sheen.addColorStop(Math.max(0.1, 0.34 + shift), 'rgba(200,235,255,0.22)');
        sheen.addColorStop(Math.max(0.15, 0.48 + shift), 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(ox, oy, LABEL_W, LABEL_H);
        ctx.restore();
      } else if (currentLabel.typeKey === 'wet') {
        ctx.save();
        currentLabel.droplets.forEach((d) => {
          const g = ctx.createRadialGradient(ox + d.x - d.r * 0.3, oy + d.y - d.r * 0.3, 1, ox + d.x, oy + d.y, d.r);
          g.addColorStop(0, 'rgba(255,255,255,0.68)');
          g.addColorStop(0.7, 'rgba(130,210,235,0.24)');
          g.addColorStop(1, 'rgba(20,130,170,0.3)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox + d.x, oy + d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Draw PII zone guide outlines (dashed coral -> amber pulse -> emerald done check!)
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      currentLabel.zones.forEach((z) => {
        if (z.done) {
          ctx.save();
          ctx.strokeStyle = 'rgba(14, 150, 101, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(ox + z.x, oy + z.y, z.w, z.h);
          // Emerald clear badge
          const bx = ox + z.x + z.w - 14;
          const by = oy + z.y + 14;
          ctx.fillStyle = '#0e9665';
          ctx.beginPath();
          ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          ctx.moveTo(bx - 4.5, by + 0.5);
          ctx.lineTo(bx - 1.2, by + 3.8);
          ctx.lineTo(bx + 5, by - 3.6);
          ctx.stroke();
          ctx.restore();
        } else {
          const almost = z.grid.pct >= 0.72;
          ctx.save();
          ctx.setLineDash(almost ? [5, 3] : [7, 5]);
          ctx.lineWidth = almost ? 2.8 : 2;
          ctx.strokeStyle = almost
            ? `rgba(217, 138, 16, ${0.65 + pulse * 0.35})`
            : `rgba(223, 73, 56, ${0.52 + pulse * 0.25})`;
          ctx.strokeRect(ox + z.x, oy + z.y, z.w, z.h);
          ctx.setLineDash([]);
          ctx.restore();
        }
      });

      // Semi-transparent scotch tape on top two corners of label
      ctx.save();
      ctx.fillStyle = 'rgba(245, 232, 198, 0.55)';
      ctx.strokeStyle = 'rgba(150, 128, 86, 0.2)';
      ctx.lineWidth = 1;
      ctx.translate(ox + 18, oy + 6);
      ctx.rotate(-0.42);
      ctx.fillRect(-30, -10, 60, 20);
      ctx.strokeRect(-30, -10, 60, 20);
      ctx.restore();

      ctx.save();
      ctx.fillStyle = 'rgba(245, 232, 198, 0.55)';
      ctx.strokeStyle = 'rgba(150, 128, 86, 0.2)';
      ctx.lineWidth = 1;
      ctx.translate(ox + LABEL_W - 18, oy + 8);
      ctx.rotate(0.42);
      ctx.fillRect(-30, -10, 60, 20);
      ctx.strokeRect(-30, -10, 60, 20);
      ctx.restore();

      // Big rubber stamp slam on box complete!
      if (stampAnim > 0.01) {
        ctx.save();
        const s = 1 + (1 - Math.min(1, stampAnim)) * 0.9;
        const alpha = Math.min(1, stampAnim * 1.4);
        ctx.globalAlpha = alpha;
        ctx.rotate(-0.16);
        ctx.scale(s, s);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.strokeStyle = '#0e9665';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(-142, -52, 284, 104, 16);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(14, 150, 101, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-130, -40, 260, 80, 10);
        ctx.stroke();
        ctx.fillStyle = '#0e9665';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 38px ${FONT_STACK}`;
        ctx.fillText('완벽 차단!', 0, -4);
        ctx.font = `800 14px ${FONT_STACK}`;
        ctx.fillText(`${combo}연속 마스킹 성공`, 0, 27);
        ctx.restore();
      }

      ctx.restore();
    }

    // Particles
    particles.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Active tool preview reticle (when hovering or using keyboard cursor)
    if (mode === 'playing' && (pointerPos.inside || kbCursorActive)) {
      const t = TOOLS[currentTool];
      ctx.save();
      ctx.translate(pointerPos.x, pointerPos.y);
      if (currentTool === 'roller') {
        ctx.strokeStyle = pointerDown ? '#1f2b4d' : 'rgba(31,43,77,0.7)';
        ctx.lineWidth = pointerDown ? 3 : 2;
        ctx.strokeRect(-28, -15, 56, 30);
        ctx.fillStyle = 'rgba(31,43,77,0.12)';
        ctx.fillRect(-28, -15, 56, 30);
      } else if (currentTool === 'marker') {
        ctx.strokeStyle = pointerDown ? '#000' : 'rgba(18,21,28,0.75)';
        ctx.lineWidth = pointerDown ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(18,21,28,0.14)';
        ctx.fill();
      } else {
        ctx.strokeStyle = pointerDown ? '#0e8ca3' : 'rgba(30,157,182,0.8)';
        ctx.lineWidth = pointerDown ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(123,217,236,0.22)';
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /* =========================================================================
   * Main Game Loop
   * ========================================================================= */
  function loop(now) {
    if (!lastFrameAt) lastFrameAt = now;
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;

    if (mode === 'playing') {
      timeLeft -= dt;
      if (timeLeft <= 8 && timeLeft > 0) {
        const sec = Math.ceil(timeLeft);
        if (sec < lastTickSecond) {
          lastTickSecond = sec;
          audio.playTick();
        }
      }

      // Keyboard cursor movement & scrubbing
      let kx = 0;
      let ky = 0;
      if (keysHeld.has('ArrowLeft') || keysHeld.has('KeyA')) kx -= 1;
      if (keysHeld.has('ArrowRight') || keysHeld.has('KeyD')) kx += 1;
      if (keysHeld.has('ArrowUp') || keysHeld.has('KeyW')) ky -= 1;
      if (keysHeld.has('ArrowDown') || keysHeld.has('KeyS')) ky += 1;
      if (kx !== 0 || ky !== 0) {
        kbCursorActive = true;
        const speed = 380;
        const mag = Math.hypot(kx, ky);
        pointerPos.x = Math.max(LABEL_X, Math.min(LABEL_X + LABEL_W, pointerPos.x + (kx / mag) * speed * dt));
        pointerPos.y = Math.max(LABEL_Y, Math.min(LABEL_Y + LABEL_H, pointerPos.y + (ky / mag) * speed * dt));
        if (keysHeld.has('Space') || keysHeld.has('KeyE')) {
          scrubMove(pointerPos.x, pointerPos.y, false);
        } else {
          lastScrubPos = null;
        }
      } else if (kbCursorActive && (keysHeld.has('Space') || keysHeld.has('KeyE'))) {
        scrubMove(pointerPos.x, pointerPos.y, true);
      }

      if (timeLeft <= 0) {
        timeLeft = 0;
        finishGame();
      }
      updateHudUI();
    } else if (mode === 'transition') {
      transitionTimer -= dt;
      if (transitionTimer < 0.22) {
        slideState = 'out';
        slideOffset = Math.min(1, slideOffset + dt * 5.2);
      }
      if (transitionTimer <= 0) {
        mode = 'playing';
        loadNextBox();
      }
    }

    if (slideState === 'in') {
      slideOffset = Math.max(0, slideOffset - dt * 5.4);
      if (slideOffset === 0) slideState = 'none';
    }
    if (stampAnim > 0 && mode !== 'transition') {
      stampAnim = Math.max(0, stampAnim - dt * 2.5);
    }
    shakeMag = Math.max(0, shakeMag - dt * 28);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    renderFrame(now);
    requestAnimationFrame(loop);
  }

  /* =========================================================================
   * Game Lifecycle
   * ========================================================================= */
  function startGame() {
    audio.ensure();
    score = 0;
    boxesCleared = 0;
    totalZonesCleared = 0;
    combo = 0;
    maxCombo = 0;
    boxIndex = 0;
    boxClearTimes = [];
    toolUsage = { roller: 0, marker: 0, wipe: 0 };
    timeLeft = GAME_DURATION;
    lastTickSecond = GAME_DURATION;
    hasScrubbedOnce = false;
    particles = [];
    lastScrubPos = null;
    pointerDown = false;
    kbCursorActive = false;
    pointerPos = { x: LOGICAL_W / 2, y: LOGICAL_H / 2 - 40, inside: false };

    selectTool('roller', false);
    startOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    scrubCue.classList.remove('hidden');

    mode = 'playing';
    loadNextBox();
  }

  function getRank(s) {
    return RANKS.find((r) => s >= r.min) || RANKS[RANKS.length - 1];
  }

  function getTopToolName() {
    const entries = Object.entries(toolUsage).sort((a, b) => b[1] - a[1]);
    if (!entries.length || entries[0][1] === 0) return '보안 롤러';
    return TOOLS[entries[0][0]].name;
  }

  function finishGame() {
    mode = 'result';
    pointerDown = false;
    scrubCue.classList.add('hidden');
    audio.playGameOver();

    const isNewBest = score > saved.bestScore;
    if (isNewBest) saved.bestScore = score;
    if (boxesCleared > saved.bestBoxes) saved.bestBoxes = boxesCleared;
    persist();

    const rank = getRank(score);
    const avgSec = boxClearTimes.length
      ? `${(boxClearTimes.reduce((a, b) => a + b, 0) / boxClearTimes.length).toFixed(1)}초`
      : '-';
    const topTool = getTopToolName();
    const serial = `MZ-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const todayStr = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });

    lastResult = {
      score,
      boxesCleared,
      totalZonesCleared,
      maxCombo,
      avgSec,
      topTool,
      rank,
      isNewBest,
      bestScore: saved.bestScore,
      serial,
      dateStr: todayStr,
    };

    // Populate result overlay
    resultKicker.textContent = isNewBest ? '🎉 개인 최고 기록 경신!' : '60초 분리수거 챌린지 완료!';
    resultTitle.textContent = rank.title;
    resultSubtitle.textContent = rank.sub;
    gradeSeal.textContent = rank.grade;
    gradeSeal.style.borderColor = rank.color;
    gradeSeal.style.color = rank.color;

    finalScoreVal.textContent = formatNumber(score);
    newBestTag.classList.toggle('hidden', !isNewBest);
    finalBoxesVal.textContent = `${boxesCleared}장`;
    finalComboVal.textContent = `${maxCombo}연속`;
    finalAvgVal.textContent = avgSec;
    finalToolVal.textContent = topTool;
    finalBestVal.textContent = `${formatNumber(saved.bestScore)}점`;
    finalZonesVal.textContent = `${totalZonesCleared}칸`;

    updateHudUI();
    drawCertificate(certPreviewCanvas, lastResult);
    resultOverlay.classList.remove('hidden');
  }

  /* =========================================================================
   * 1080×1350 Award Certificate PNG Generator
   * ========================================================================= */
  function drawCertificate(targetCanvas, res) {
    const W = 1080;
    const H = 1350;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const c = off.getContext('2d');

    // Cream parchment background
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fffdf7');
    bg.addColorStop(0.5, '#fbf6ea');
    bg.addColorStop(1, '#f3ebda');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Subtle diagonal security watermark pattern
    c.save();
    c.fillStyle = 'rgba(31, 43, 77, 0.025)';
    c.font = `900 32px ${FONT_STACK}`;
    c.rotate(-0.24);
    for (let y = -100; y < H + 300; y += 110) {
      for (let x = -300; x < W + 200; x += 280) {
        c.fillText('MEMEZIP 인증', x, y);
      }
    }
    c.restore();

    // Ornate double certificate border
    c.strokeStyle = '#1f2b4d';
    c.lineWidth = 14;
    c.strokeRect(42, 42, W - 84, H - 84);
    c.strokeStyle = '#c89b6e';
    c.lineWidth = 5;
    c.strokeRect(66, 66, W - 132, H - 132);
    c.strokeStyle = 'rgba(31, 43, 77, 0.25)';
    c.lineWidth = 2;
    c.strokeRect(78, 78, W - 156, H - 156);

    // Corner decorative squares
    [[66, 66], [W - 94, 66], [66, H - 94], [W - 94, H - 94]].forEach(([x, y]) => {
      c.fillStyle = '#c89b6e';
      c.fillRect(x, y, 28, 28);
      c.fillStyle = '#1f2b4d';
      c.fillRect(x + 7, y + 7, 14, 14);
    });

    // Top serial & ribbon
    c.textAlign = 'center';
    c.fillStyle = '#8b6a46';
    c.font = `800 24px ${FONT_STACK}`;
    c.fillText(`발급번호 제 ${res.serial} 호`, W / 2, 138);

    // Award ribbon pill
    c.fillStyle = '#df4938';
    c.beginPath();
    c.roundRect(W / 2 - 220, 174, 440, 56, 28);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = `900 26px ${FONT_STACK}`;
    c.fillText('택배 송장 개인정보 60초 쓱싹 챌린지', W / 2, 211);

    // Main title
    c.fillStyle = '#1f2b4d';
    c.font = `900 68px ${FONT_STACK}`;
    c.fillText('개인정보 철벽 수호자', W / 2, 322);
    c.fillStyle = '#b45309';
    c.font = `900 58px ${FONT_STACK}`;
    c.fillText('인 증 서', W / 2, 398);

    // Divider line
    c.strokeStyle = '#c89b6e';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(220, 446);
    c.lineTo(W - 220, 446);
    c.stroke();

    // Grade & Rank Banner
    c.fillStyle = '#ffffff';
    c.strokeStyle = res.rank.color;
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(140, 486, W - 280, 180, 26);
    c.fill();
    c.stroke();

    c.fillStyle = res.rank.color;
    c.font = `900 30px ${FONT_STACK}`;
    c.fillText(`보안 등급  ${res.rank.grade}`, W / 2, 542);
    c.fillStyle = '#1f2b4d';
    c.font = `900 52px ${FONT_STACK}`;
    c.fillText(res.rank.title, W / 2, 610);
    c.fillStyle = '#5a6270';
    c.font = `700 25px ${FONT_STACK}`;
    c.fillText(res.rank.sub, W / 2, 646);

    // Stats Box (2x3 clean grid)
    const stats = [
      ['최종 점수', `${formatNumber(res.score)}점`],
      ['최고 기록', `${formatNumber(res.bestScore)}점`],
      ['완벽 처리', `${res.boxesCleared}장`],
      ['최대 콤보', `${res.maxCombo}연속`],
      ['평균 속도', res.avgSec],
      ['주력 도구', res.topTool],
    ];
    const gx = 130;
    const gy = 716;
    const cw = 258;
    const ch = 128;
    const gap = 23;
    stats.forEach(([label, val], idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = gx + col * (cw + gap);
      const y = gy + row * (ch + gap);
      c.fillStyle = 'rgba(255,255,255,0.92)';
      c.strokeStyle = 'rgba(31, 43, 77, 0.16)';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(x, y, cw, ch, 18);
      c.fill();
      c.stroke();

      c.fillStyle = '#64748b';
      c.font = `800 23px ${FONT_STACK}`;
      c.fillText(label, x + cw / 2, y + 44);
      c.fillStyle = idx === 0 ? '#df4938' : '#1f2b4d';
      c.font = `900 36px ${FONT_STACK}`;
      c.fillText(val, x + cw / 2, y + 94);
    });

    // Cute mini masked parcel label illustration
    c.save();
    c.translate(154, 996);
    c.rotate(-0.04);
    c.fillStyle = '#c99b6d';
    c.beginPath();
    c.roundRect(0, 0, 230, 148, 16);
    c.fill();
    c.fillStyle = '#fdfcf8';
    c.fillRect(20, 16, 190, 116);
    c.fillStyle = '#1f2b4d';
    c.fillRect(20, 16, 190, 22);
    // Masked bars
    c.fillStyle = '#1e2740';
    c.fillRect(34, 52, 90, 16);
    c.fillRect(132, 52, 62, 16);
    c.fillStyle = '#141821';
    c.fillRect(34, 78, 160, 18);
    c.fillRect(34, 102, 160, 18);
    // Green check stamp
    c.fillStyle = '#0e9665';
    c.beginPath();
    c.arc(186, 102, 23, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(177, 102);
    c.lineTo(183, 109);
    c.lineTo(196, 94);
    c.stroke();
    c.restore();

    // Citation text
    c.textAlign = 'left';
    c.fillStyle = '#1f2b4d';
    c.font = `800 28px ${FONT_STACK}`;
    c.fillText('위 사람은 분리수거 전', 442, 1026);
    c.fillText('택배 송장의 소중한 개인정보를', 442, 1066);
    c.fillText('빈틈없이 지워낸 공로를', 442, 1106);
    c.fillText('공식 인증합니다.', 442, 1146);

    // Date & Official footer (safely inside inner border y <= 1272)
    c.textAlign = 'center';
    c.fillStyle = '#475569';
    c.font = `800 24px ${FONT_STACK}`;
    c.fillText(res.dateStr, W / 2 - 40, 1196);
    c.fillStyle = '#1f2b4d';
    c.font = `900 30px ${FONT_STACK}`;
    c.fillText('밈집 분리수거 보안본부', W / 2 - 40, 1236);

    // Embossed crimson seal stamp
    c.save();
    c.translate(W - 196, 1188);
    c.rotate(-0.12);
    c.strokeStyle = '#d63628';
    c.fillStyle = 'rgba(214, 54, 40, 0.1)';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, 58, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, 48, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#d63628';
    c.font = `900 26px ${FONT_STACK}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('밈집', 0, -14);
    c.fillText('인증', 0, 18);
    c.restore();

    if (targetCanvas) {
      const tCtx = targetCanvas.getContext('2d');
      tCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      tCtx.drawImage(off, 0, 0, targetCanvas.width, targetCanvas.height);
    }
    return off;
  }

  function downloadCertificate() {
    if (!lastResult) return;
    const off = drawCertificate(null, lastResult);
    const filename = `privacy-guardian-cert-${lastResult.score}.png`;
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
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('인증서 PNG (1080×1350) 저장 완료!');
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = off.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('인증서 PNG (1080×1350) 저장 완료!');
    }
  }

  /* =========================================================================
   * Tool Selection & Input Handling
   * ========================================================================= */
  function selectTool(toolKey, withSound = true) {
    if (!TOOLS[toolKey]) return;
    currentTool = toolKey;
    toolButtons.forEach((btn) => {
      const active = btn.dataset.tool === toolKey;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (withSound) audio.playToolSwitch();
  }

  function getLogicalPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const scaleY = LOGICAL_H / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'playing') return;
    e.preventDefault();
    audio.ensure();
    canvas.setPointerCapture(e.pointerId);
    kbCursorActive = false;
    pointerDown = true;
    const pt = getLogicalPoint(e.clientX, e.clientY);
    pointerPos = { x: pt.x, y: pt.y, inside: true };
    scrubMove(pt.x, pt.y, true);
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = getLogicalPoint(e.clientX, e.clientY);
    pointerPos.x = pt.x;
    pointerPos.y = pt.y;
    pointerPos.inside = true;
    kbCursorActive = false;
    if (pointerDown && mode === 'playing') {
      e.preventDefault();
      scrubMove(pt.x, pt.y, false);
    }
  });

  const endPointer = (e) => {
    pointerDown = false;
    lastScrubPos = null;
    if (e && e.type === 'pointerleave') pointerPos.inside = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', endPointer);

  toolButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.ensure();
      selectTool(btn.dataset.tool);
    });
  });

  function toggleMute() {
    audio.muted = !audio.muted;
    saved.muted = audio.muted;
    persist();
    muteBtn.classList.toggle('muted', audio.muted);
    muteBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', audio.muted ? '효과음 켜기' : '효과음 끄기');
  }

  muteBtn.classList.toggle('muted', audio.muted);
  muteBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
  muteBtn.addEventListener('click', toggleMute);

  restartBtn.addEventListener('click', () => {
    startGame();
  });
  startBtn.addEventListener('click', () => {
    startGame();
  });
  retryBtn.addEventListener('click', () => {
    startGame();
  });
  downloadCertBtn.addEventListener('click', downloadCertificate);
  copyShareBtn.addEventListener('click', () => {
    if (!lastResult) return;
    const text = `[택배 송장 개인정보 60초 쓱싹 챌린지]\n등급: ${lastResult.rank.grade} (${lastResult.rank.title})\n점수: ${formatNumber(lastResult.score)}점 | 처리: ${lastResult.boxesCleared}장 | 최대 콤보: ${lastResult.maxCombo}연속`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('결과 문구가 복사됐어요!'))
        .catch(() => showToast('복사 권한이 없어 실패했어요'));
    } else {
      showToast('브라우저에서 복사를 지원하지 않아요');
    }
  });

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keysHeld.add(e.code);

    if (e.code === 'Digit1') selectTool('roller');
    else if (e.code === 'Digit2') selectTool('marker');
    else if (e.code === 'Digit3') selectTool('wipe');
    else if (e.code === 'KeyM') toggleMute();
    else if (e.code === 'KeyR' && mode !== 'start') startGame();
    else if (e.code === 'Space' && (mode === 'start' || mode === 'result')) {
      startGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') {
      lastScrubPos = null;
    }
  });

  /* =========================================================================
   * Boot Preview Box
   * ========================================================================= */
  currentLabel = generateLabel(1);
  updateMetaUI();
  renderZoneChips();
  updateHudUI();
  requestAnimationFrame(loop);
})();
