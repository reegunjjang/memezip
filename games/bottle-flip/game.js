(() => {
  'use strict';

  // -----------------------------
  // Constants & Storage
  // -----------------------------
  const STORAGE_KEY = 'bottle_flip_challenge_v1';
  const MUTE_KEY = 'bottle_flip_muted_v1';

  const GRAVITY = 1480;
  const FLOOR_Y = 0;

  // Bottle geometry (local origin at geometric center)
  const BOTTLE_H = 94;
  const BOTTLE_HALF_H = BOTTLE_H / 2; // 47
  const BOTTLE_W = 38;
  const BOTTLE_HALF_W = BOTTLE_W / 2; // 19
  const CAP_W = 18;
  const CAP_HALF_W = CAP_W / 2; // 9

  const MAX_VX = 680;
  const MAX_VY = 1120;
  const MIN_DRAG_PX = 22;

  const SURFACE_TYPES = [
    { id: 'desk', label: '원목 책상', short: '책상', material: 'wood', top: '#d6a46c', side: '#b88248', trim: '#f2cfa0', accent: '#6d4723', baseY: -138, minW: 138, maxW: 176, bounciness: 0.24, friction: 0.80 },
    { id: 'shelf', label: '거실 선반', short: '선반', material: 'wood', top: '#e2bd8d', side: '#be915b', trim: '#f7dec0', accent: '#5f4935', baseY: -206, minW: 118, maxW: 148, bounciness: 0.26, friction: 0.78 },
    { id: 'fridge', label: '미니 냉장고', short: '미니냉장고', material: 'metal', top: '#d8f0ec', side: '#9ed0c9', trim: '#eefaf8', accent: '#426e69', baseY: -242, minW: 120, maxW: 152, bounciness: 0.34, friction: 0.70 },
    { id: 'table', label: '주방 식탁', short: '식탁', material: 'wood', top: '#c98e59', side: '#a36b3c', trim: '#e7bd93', accent: '#5c391c', baseY: -148, minW: 126, maxW: 162, bounciness: 0.23, friction: 0.82 },
    { id: 'bookshelf', label: '책장 위', short: '책장', material: 'wood', top: '#b98b63', side: '#8d6442', trim: '#dfc0a4', accent: '#4d3624', baseY: -264, minW: 108, maxW: 134, bounciness: 0.25, friction: 0.79 },
    { id: 'sill', label: '창가 선반', short: '창가선반', material: 'tile', top: '#f2ece1', side: '#d3c8b6', trim: '#ffffff', accent: '#6d6558', baseY: -214, minW: 104, maxW: 128, bounciness: 0.30, friction: 0.75 },
    { id: 'tallfridge', label: '양문 냉장고', short: '냉장고', material: 'metal', top: '#dce9f2', side: '#9db8cc', trim: '#f2f8fc', accent: '#435e73', baseY: -304, minW: 106, maxW: 134, bounciness: 0.36, friction: 0.68 },
  ];

  // -----------------------------
  // DOM Elements
  // -----------------------------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hudStreakEl = document.getElementById('hudStreak');
  const hudBestEl = document.getElementById('hudBest');
  const hudScoreEl = document.getElementById('hudScore');
  const hudCapPillEl = document.getElementById('hudCapPill');
  const hudCapsEl = document.getElementById('hudCaps');
  const stageBadgeEl = document.getElementById('stageBadge');
  const stageNameEl = document.getElementById('stageName');
  const toastEl = document.getElementById('toast');

  const muteBtn = document.getElementById('muteBtn');
  const iconSoundOn = document.getElementById('iconSoundOn');
  const iconSoundOff = document.getElementById('iconSoundOff');

  const startOverlay = document.getElementById('startOverlay');
  const startBtn = document.getElementById('startBtn');
  const startBestLine = document.getElementById('startBestLine');

  const resultOverlay = document.getElementById('resultOverlay');
  const resultNewBest = document.getElementById('resultNewBest');
  const resultTitleTag = document.getElementById('resultTitleTag');
  const resultStreak = document.getElementById('resultStreak');
  const resultBestStreak = document.getElementById('resultBestStreak');
  const resultScore = document.getElementById('resultScore');
  const resultCaps = document.getElementById('resultCaps');
  const resultSurface = document.getElementById('resultSurface');
  const retryBtn = document.getElementById('retryBtn');
  const saveCardBtn = document.getElementById('saveCardBtn');

  // -----------------------------
  // Persistent State
  // -----------------------------
  function loadRecord() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestStreak: 0, bestScore: 0, totalFlips: 0, totalCapLandings: 0 };
      const parsed = JSON.parse(raw);
      return {
        bestStreak: Number(parsed.bestStreak) || 0,
        bestScore: Number(parsed.bestScore) || 0,
        totalFlips: Number(parsed.totalFlips) || 0,
        totalCapLandings: Number(parsed.totalCapLandings) || 0,
      };
    } catch {
      return { bestStreak: 0, bestScore: 0, totalFlips: 0, totalCapLandings: 0 };
    }
  }

  function saveRecord(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadMuted() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function saveMuted(val) {
    try {
      localStorage.setItem(MUTE_KEY, val ? '1' : '0');
    } catch {
      // Ignore
    }
  }

  const record = loadRecord();
  let muted = loadMuted();

  // -----------------------------
  // Web Audio Synth SFX
  // -----------------------------
  let audioCtx = null;
  let noiseBuffer = null;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      const sr = audioCtx.sampleRate;
      const len = Math.floor(sr * 0.45);
      noiseBuffer = audioCtx.createBuffer(1, len, sr);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playWhoosh(power = 0.7) {
    const ac = ensureAudio();
    if (!ac || !noiseBuffer) return;
    const now = ac.currentTime;

    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    const startFreq = 280 + power * 180;
    const peakFreq = 950 + power * 700;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(peakFreq, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.28);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 + power * 0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);

    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(now);
    src.stop(now + 0.32);

    // Subtle slosh bubble pop
    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now + 0.02);
    osc.frequency.exponentialRampToValueAtTime(390 + power * 120, now + 0.11);
    og.gain.setValueAtTime(0.001, now + 0.02);
    og.gain.linearRampToValueAtTime(0.045, now + 0.05);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(og).connect(ac.destination);
    osc.start(now + 0.02);
    osc.stop(now + 0.16);
  }

  function playLandThud(material = 'wood', intensity = 1, isCap = false) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const vol = clamp(0.14 + intensity * 0.14, 0.08, 0.34);

    // Body thump
    const osc = ac.createOscillator();
    const g = ac.createGain();
    if (material === 'metal') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isCap ? 460 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(isCap ? 170 : 120, now + 0.12);
    } else if (material === 'tile') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isCap ? 520 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isCap ? 390 : 230, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.10);
    }
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    // Crisp plastic tap click
    if (noiseBuffer) {
      const n = ac.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = material === 'metal' ? 2100 : isCap ? 2600 : 1450;
      bp.Q.value = 2.5;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(vol * 0.65, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      n.connect(bp).connect(ng).connect(ac.destination);
      n.start(now);
      n.stop(now + 0.055);
    }
  }

  function playSuccessChime(streak, isCap, isPerfect) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const semitoneShift = Math.min(streak, 10) * 0.5;
    const pitchMul = Math.pow(2, semitoneShift / 12);

    const notes = isCap
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : isPerfect
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];

    notes.forEach((freq, i) => {
      const t = now + i * (isCap ? 0.055 : 0.06);
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = isCap ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * (isCap ? 1 : pitchMul), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(isCap ? 0.14 : 0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + (isCap ? 0.34 : 0.22));
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  function playFailSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.32);

    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;

    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(lp).connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  function syncMuteUI() {
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', muted ? '효과음 켜기' : '효과음 끄기');
    iconSoundOn.classList.toggle('hidden', muted);
    iconSoundOff.classList.toggle('hidden', !muted);
  }

  // -----------------------------
  // Helpers
  // -----------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function normalizeAngle(a) {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getRankTitle(streak, caps) {
    let base = '생수병 뚜껑 탐험가';
    if (streak >= 17) base = '우주 최강 보틀플립 신';
    else if (streak >= 12) base = '전설의 수평 수호자';
    else if (streak >= 8) base = '냉장고 등반 장인';
    else if (streak >= 5) base = '선반 정복 물리학자';
    else if (streak >= 3) base = '책상 위 중력 조련사';
    else if (streak >= 1) base = '방구석 플립 입문자';
    if (caps >= 2 && streak >= 2) return '거꾸로 착지 마스터';
    return base;
  }

  let toastTimer = 0;
  function showToast(msg, ms = 1800) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  // -----------------------------
  // Game State
  // -----------------------------
  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;

  // Phase: 'menu' | 'aiming' | 'flying' | 'wobble' | 'settling' | 'falling' | 'gameover'
  let phase = 'menu';
  let streak = 0;
  let score = 0;
  let capLandings = 0;
  let maxFlips = 0;
  let highestSurfaceLabel = '책상';
  let highestSurfaceY = 0;
  let isNewBest = false;
  let hasLaunchedOnce = false;
  let hitstopTimer = 0;
  let failTimer = 0;
  let settleTimer = 0;
  let shakeMag = 0;
  let time = 0;

  let platforms = [];
  let startPlat = null;
  let targetPlat = null;
  let platIdCounter = 0;

  // Camera (world coordinates at screen center)
  const cam = { x: 140, y: -210, zoom: 1, targetX: 140, targetY: -210, targetZoom: 1 };

  // Bottle physics object
  const bottle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    omega: 0,
    totalSpin: 0,
    waterAngle: 0,
    waterVel: 0,
    squashX: 1,
    squashY: 1,
    landedType: 'upright', // 'upright' | 'cap'
    wobbleTarget: 0,
    wobbleTimer: 0,
    wobbleDir: 1,
    wobbleLandType: 'upright',
    bonkCooldown: 0,
    bounceCount: 0,
    trail: [],
    restingOn: null,
  };

  // Drag / swipe state
  const drag = {
    active: false,
    pointerId: null,
    sx: 0,
    sy: 0,
    cx: 0,
    cy: 0,
    vx: 0,
    vy: 0,
    omega: 0,
    power: 0,
    valid: false,
    estFlips: 0,
  };

  // Visual FX
  let particles = [];
  let floatTexts = [];
  let rings = [];

  // Background props generated per platform segment
  function makePlatformProps(type, w) {
    const props = [];
    if (type.id === 'desk') {
      props.push({ kind: 'mug', offset: -w * 0.34 });
      if (w > 155) props.push({ kind: 'note', offset: w * 0.34 });
    } else if (type.id === 'bookshelf') {
      props.push({ kind: 'books', count: 5 });
    } else if (type.id === 'shelf') {
      props.push({ kind: 'brackets' });
    } else if (type.id === 'fridge' || type.id === 'tallfridge') {
      props.push({ kind: 'fridgeDoor' });
    } else if (type.id === 'sill') {
      props.push({ kind: 'windowFrame' });
    }
    return props;
  }

  function pickSurfaceForStreak(s) {
    if (s === 0) return SURFACE_TYPES[0]; // desk
    if (s === 1) return SURFACE_TYPES[1]; // shelf
    if (s === 2) return SURFACE_TYPES[2]; // mini fridge
    if (s === 3) return SURFACE_TYPES[3]; // kitchen table
    if (s === 4) return SURFACE_TYPES[4]; // bookshelf
    if (s === 5) return SURFACE_TYPES[5]; // window sill
    if (s === 6) return SURFACE_TYPES[6]; // tall fridge
    const pool = SURFACE_TYPES.slice(1);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createPlatform(prev, stageIndex) {
    const type = pickSurfaceForStreak(stageIndex);
    const diff = clamp(stageIndex / 14, 0, 1);

    let w = lerp(type.maxW, type.minW, diff * 0.85 + Math.random() * 0.15);
    w = Math.round(clamp(w, type.minW - 8, type.maxW));

    const gap = Math.round(rand(lerp(135, 165, diff), lerp(185, 250, diff)));
    const x = prev ? prev.x + prev.w + gap : -Math.round(w / 2);

    let y = type.baseY + Math.round(rand(-18, 18));
    if (prev) {
      // Guarantee comfortable reachability vertically
      y = clamp(y, prev.y - 165, prev.y + 135);
      y = clamp(y, -335, -120);
    } else {
      y = -138;
    }

    return {
      id: ++platIdCounter,
      type,
      x,
      y,
      w,
      h: FLOOR_Y - y,
      props: makePlatformProps(type, w),
      glow: 0,
    };
  }

  function placeBottleOnPlatform(plat, upsideDown = false) {
    bottle.x = plat.x + plat.w * 0.5;
    bottle.y = plat.y - BOTTLE_HALF_H;
    bottle.vx = 0;
    bottle.vy = 0;
    bottle.angle = upsideDown ? Math.PI : 0;
    bottle.omega = 0;
    bottle.totalSpin = 0;
    bottle.waterAngle = 0;
    bottle.waterVel = 0;
    bottle.squashX = 1;
    bottle.squashY = 1;
    bottle.landedType = upsideDown ? 'cap' : 'upright';
    bottle.bonkCooldown = 0;
    bottle.bounceCount = 0;
    bottle.trail = [];
    bottle.restingOn = plat;
  }

  function updateCameraTargets(instant = false) {
    if (!startPlat || !targetPlat) return;
    const leftX = startPlat.x + startPlat.w * 0.15;
    const rightX = targetPlat.x + targetPlat.w * 0.85;
    const spanX = Math.max(360, rightX - leftX);
    const minY = Math.min(startPlat.y, targetPlat.y) - 270;
    const maxY = FLOOR_Y + 46;
    const spanY = maxY - minY;

    const zoomX = (viewW * 0.86) / spanX;
    const zoomY = (viewH * 0.84) / spanY;
    const desiredZoom = clamp(Math.min(zoomX, zoomY), 0.58, viewW > 700 ? 1.08 : 0.94);

    cam.targetZoom = desiredZoom;
    cam.targetX = (leftX + rightX) * 0.5;
    cam.targetY = (minY + maxY) * 0.5 + 16;

    if (instant) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
    }
  }

  function syncHUD() {
    hudStreakEl.textContent = String(streak);
    hudBestEl.textContent = String(record.bestStreak);
    hudScoreEl.textContent = score.toLocaleString('ko-KR');
    hudCapsEl.textContent = String(capLandings);
    hudCapPillEl.classList.toggle('hidden', capLandings === 0);
    startBestLine.textContent = `최고 연승 기록: ${record.bestStreak}연승` + (record.bestScore > 0 ? ` · 최고 ${record.bestScore.toLocaleString('ko-KR')}점` : '');

    if (targetPlat && phase !== 'menu' && phase !== 'gameover') {
      stageBadgeEl.classList.remove('hidden');
      stageNameEl.textContent = `목표: ${targetPlat.type.label}`;
    } else {
      stageBadgeEl.classList.add('hidden');
    }
  }

  function resetWorld(toAiming) {
    streak = 0;
    score = 0;
    capLandings = 0;
    maxFlips = 0;
    highestSurfaceLabel = '책상';
    highestSurfaceY = 0;
    isNewBest = false;
    hitstopTimer = 0;
    failTimer = 0;
    settleTimer = 0;
    shakeMag = 0;
    particles = [];
    floatTexts = [];
    rings = [];
    drag.active = false;
    drag.valid = false;

    platIdCounter = 0;
    const p0 = createPlatform(null, 0);
    p0.x = -Math.round(p0.w / 2);
    const p1 = createPlatform(p0, 1);
    const p2 = createPlatform(p1, 2);
    platforms = [p0, p1, p2];
    startPlat = p0;
    targetPlat = p1;

    placeBottleOnPlatform(startPlat, false);
    highestSurfaceY = startPlat.y;
    highestSurfaceLabel = startPlat.type.short;

    phase = toAiming ? 'aiming' : 'menu';
    updateCameraTargets(true);
    syncHUD();
  }

  function startGame() {
    ensureAudio();
    startOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    resetWorld(true);
    if (!hasLaunchedOnce) {
      showToast('물병을 위로 길게 스와이프해 던져보세요!', 2200);
    }
  }

  function advanceToNextPlatform() {
    startPlat = targetPlat;
    const idx = platforms.indexOf(targetPlat);
    if (idx >= 0 && idx + 1 < platforms.length) {
      targetPlat = platforms[idx + 1];
    } else {
      targetPlat = createPlatform(startPlat, streak + 1);
      platforms.push(targetPlat);
    }
    // Always keep one ahead for visual depth
    const last = platforms[platforms.length - 1];
    if (platforms.indexOf(targetPlat) === platforms.length - 1) {
      platforms.push(createPlatform(last, streak + 2));
    }
    // Prune far-left platforms
    while (platforms.length > 5 && platforms[0] !== startPlat && platforms[0].x + platforms[0].w < startPlat.x - 450) {
      platforms.shift();
    }

    phase = 'aiming';
    updateCameraTargets(false);
    syncHUD();
  }

  // -----------------------------
  // Launch Physics Calculation
  // -----------------------------
  function computeLaunchFromDrag(dx, dy) {
    const ref = clamp(Math.min(viewW, viewH) * 0.36, 140, 230);
    const nx = dx / ref;
    const ny = dy / ref;
    const rawPower = Math.hypot(nx, ny);
    const power = clamp(rawPower, 0, 1.38);

    // Require predominantly upward flick
    const valid = dy < -MIN_DRAG_PX && rawPower > 0.14;
    if (!valid) {
      return { valid: false, vx: 0, vy: 0, omega: 0, power: 0, estFlips: 0 };
    }

    // Map drag directly: up -> lift, right/left -> horizontal push
    const vx = clamp(nx * MAX_VX * 0.92, -160, MAX_VX);
    const vy = clamp(ny * MAX_VY * 0.90, -MAX_VY, -340);

    // Angular velocity tuned for intuitive 1x (upright), 1.5x (cap!), 2x (upright) flips
    const spinBase = 4.6 + power * 6.9 + Math.max(0, -ny) * 1.25;
    const omega = clamp(spinBase, 4.5, 16.8);

    // Estimate flight time to target Y for helpful rotation readout
    const startY = bottle.y;
    const targetY = targetPlat ? targetPlat.y - BOTTLE_HALF_H : startY;
    const deltaY = targetY - startY;
    const disc = Math.max(0, vy * vy + 2 * GRAVITY * deltaY);
    const tEst = clamp((-vy + Math.sqrt(disc)) / GRAVITY, 0.35, 1.6);
    const estFlips = (omega * tEst) / (Math.PI * 2);

    return { valid: true, vx, vy, omega, power, estFlips };
  }

  function launchBottle(vx, vy, omega, power) {
    hasLaunchedOnce = true;
    bottle.vx = vx;
    bottle.vy = vy;
    bottle.omega = omega;
    bottle.totalSpin = 0;
    bottle.squashX = 0.86;
    bottle.squashY = 1.16;
    bottle.waterVel += clamp(omega * 0.5, 2, 7);
    bottle.bonkCooldown = 0;
    bottle.bounceCount = 0;
    bottle.trail = [];
    bottle.restingOn = null;
    phase = 'flying';

    record.totalFlips += 1;
    saveRecord(record);

    playWhoosh(power);
    spawnLaunchBurst(bottle.x, bottle.y + BOTTLE_HALF_H);
  }

  // -----------------------------
  // Geometry & Collision
  // -----------------------------
  function getBottleCorners(x, y, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const pts = [
      { lx: -BOTTLE_HALF_W, ly: BOTTLE_HALF_H, kind: 'base' },
      { lx: BOTTLE_HALF_W, ly: BOTTLE_HALF_H, kind: 'base' },
      { lx: -CAP_HALF_W, ly: -BOTTLE_HALF_H, kind: 'cap' },
      { lx: CAP_HALF_W, ly: -BOTTLE_HALF_H, kind: 'cap' },
    ];
    return pts.map((p) => ({
      wx: x + p.lx * c - p.ly * s,
      wy: y + p.lx * s + p.ly * c,
      kind: p.kind,
    }));
  }

  function lowestCorner(corners) {
    let best = corners[0];
    for (let i = 1; i < corners.length; i++) {
      if (corners[i].wy > best.wy) best = corners[i];
    }
    return best;
  }

  function evaluateLandingOnPlatform(plat, fromStartPlat) {
    const a = normalizeAngle(bottle.angle);
    const absA = Math.abs(a);
    const c = Math.cos(bottle.angle);
    const s = Math.sin(bottle.angle);

    // World X of bottom center & cap center
    const baseX = bottle.x + (-BOTTLE_HALF_H) * s;
    const capX = bottle.x + (BOTTLE_HALF_H) * s;

    const baseOver = baseX >= plat.x + 6 && baseX <= plat.x + plat.w - 6;
    const capOver = capX >= plat.x + 6 && capX <= plat.x + plat.w - 6;

    // Upright landing window (~34 deg)
    if (absA <= 0.59 && baseOver) {
      if (fromStartPlat) {
        // Forgiving return to starting platform
        placeBottleOnPlatform(plat, false);
        bottle.squashX = 1.18;
        bottle.squashY = 0.84;
        playLandThud(plat.type.material, 0.7, false);
        phase = 'aiming';
        spawnDust(bottle.x, plat.y, 7, '#d9d2c5');
        showToast('살짝 짧았어요! 조금 더 힘차게 위로 던져보세요', 1500);
        return;
      }

      if (absA <= 0.34) {
        commitSuccess(plat, 'upright', absA <= 0.14);
      } else {
        // Suspenseful edge wobble!
        phase = 'wobble';
        bottle.wobbleLandType = 'upright';
        bottle.wobbleTarget = 0;
        bottle.wobbleDir = a >= 0 ? 1 : -1;
        bottle.wobbleTimer = 0.42;
        bottle.y = plat.y - BOTTLE_HALF_H;
        bottle.vx = 0;
        bottle.vy = 0;
        bottle.omega = 0;
        bottle.squashX = 1.16;
        bottle.squashY = 0.86;
        playLandThud(plat.type.material, 0.85, false);
        addFloatText(bottle.x, plat.y - 108, '아슬아슬...!', '#f59e0b', 20);
      }
      return;
    }

    // Upside-down cap landing window (~26 deg)!
    const capErr = Math.abs(absA - Math.PI);
    if (!fromStartPlat && capErr <= 0.46 && capOver) {
      if (capErr <= 0.25) {
        commitSuccess(plat, 'cap', capErr <= 0.11);
      } else {
        phase = 'wobble';
        bottle.wobbleLandType = 'cap';
        bottle.wobbleTarget = Math.PI;
        bottle.wobbleDir = a >= 0 ? 1 : -1;
        bottle.wobbleTimer = 0.48;
        bottle.y = plat.y - BOTTLE_HALF_H;
        bottle.vx = 0;
        bottle.vy = 0;
        bottle.omega = 0;
        bottle.squashX = 1.14;
        bottle.squashY = 0.88;
        playLandThud(plat.type.material, 0.9, true);
        addFloatText(bottle.x, plat.y - 110, '어어?! 뚜껑?!', '#f05d4f', 22);
      }
      return;
    }

    // Otherwise bounce & tumble off realistically
    bottle.vy = -Math.max(120, Math.abs(bottle.vy) * plat.type.bounciness);
    bottle.vx = bottle.vx * 0.62 + (a >= 0 ? 48 : -48);
    bottle.omega = clamp(bottle.omega * 0.45 + (a >= 0 ? 5.2 : -5.2), -11, 11);
    bottle.bounceCount += 1;
    bottle.bonkCooldown = 0.08;
    shakeMag = Math.max(shakeMag, 4.5);
    playLandThud(plat.type.material, clamp(Math.abs(bottle.vy) / 360, 0.4, 1), false);
    spawnDust(bottle.x, plat.y, 6, '#e6dcc8');

    if (fromStartPlat && bottle.bounceCount >= 1) {
      triggerFail('앗, 넘어가 버렸어요!');
    } else if (!fromStartPlat) {
      triggerFail('아깝다! 각도를 조금 조절해 보세요');
    }
  }

  function commitSuccess(plat, landType, isPerfect) {
    const isCap = landType === 'cap';
    const flipsDone = bottle.totalSpin / (Math.PI * 2);
    const multiSpin = flipsDone >= 1.72;
    if (flipsDone > maxFlips) maxFlips = flipsDone;

    placeBottleOnPlatform(plat, isCap);
    // Keep slight x offset near where it landed if cleanly inside platform
    bottle.x = clamp(bottle.x, plat.x + 24, plat.x + plat.w - 24);
    bottle.squashX = isCap ? 1.24 : 1.22;
    bottle.squashY = isCap ? 0.78 : 0.80;
    bottle.waterVel += isCap ? 8.5 : 5.2;

    streak += 1;
    if (isCap) capLandings += 1;

    const basePts = isCap ? 300 : 100;
    const perfectBonus = isPerfect ? 50 : 0;
    const spinBonus = multiSpin ? 100 : 0;
    const comboMul = Math.min(1 + Math.floor(streak / 3), 5);
    const earned = (basePts + perfectBonus + spinBonus) * (isCap ? 1 : comboMul) + (isCap ? streak * 30 : 0);
    score += earned;

    if (plat.y <= highestSurfaceY) {
      highestSurfaceY = plat.y;
      highestSurfaceLabel = plat.type.short;
    }

    plat.glow = 1;

    let brokeBest = false;
    if (streak > record.bestStreak) {
      record.bestStreak = streak;
      brokeBest = true;
      isNewBest = true;
    }
    if (score > record.bestScore) {
      record.bestScore = score;
    }
    if (isCap) record.totalCapLandings += 1;
    saveRecord(record);

    // Juice!
    if (isCap) {
      hitstopTimer = 0.085;
      shakeMag = 9;
      spawnCelebration(bottle.x, plat.y - 44, true);
      rings.push({ x: bottle.x, y: plat.y, r: 10, maxR: 118, color: '#f59e0b', life: 0.48, maxLife: 0.48 });
      addFloatText(bottle.x, plat.y - 122, `거꾸로 착지! +${earned}`, '#e8493a', 26);
      addFloatText(bottle.x, plat.y - 154, 'BONUS ×3 ★', '#d97706', 18);
    } else {
      hitstopTimer = isPerfect ? 0.045 : 0;
      shakeMag = isPerfect ? 5.5 : 3.5;
      spawnCelebration(bottle.x, plat.y - 20, false);
      rings.push({ x: bottle.x, y: plat.y, r: 8, maxR: 84, color: '#29b6f6', life: 0.36, maxLife: 0.36 });
      const msg = isPerfect ? `완벽 수직! +${earned}` : multiSpin ? `2회전 성공! +${earned}` : `탁! +${earned}`;
      addFloatText(bottle.x, plat.y - 116, msg, isPerfect ? '#0d7db0' : '#1e2a38', 22);
      if (multiSpin && isPerfect) {
        addFloatText(bottle.x, plat.y - 144, '더블 플립!', '#d97706', 17);
      }
    }

    if (brokeBest && streak > 1) {
      addFloatText(bottle.x, plat.y - (isCap ? 182 : 168), 'NEW BEST!', '#e8493a', 19);
    }

    playLandThud(plat.type.material, isCap ? 1.15 : 0.95, isCap);
    playSuccessChime(streak, isCap, isPerfect);

    phase = 'settling';
    settleTimer = isCap ? 0.56 : 0.36;
    syncHUD();
  }

  function triggerFail(reasonText) {
    if (phase === 'falling' || phase === 'gameover') return;
    phase = 'falling';
    failTimer = 0.72;
    playFailSound();
    if (reasonText) {
      addFloatText(bottle.x, bottle.y - 72, reasonText, '#c2352b', 18);
    }
  }

  function openResultOverlay() {
    phase = 'gameover';
    const title = getRankTitle(streak, capLandings);
    resultNewBest.classList.toggle('hidden', !isNewBest);
    resultTitleTag.textContent = title;
    resultStreak.textContent = String(streak);
    resultBestStreak.textContent = `${record.bestStreak}연승`;
    resultScore.textContent = `${score.toLocaleString('ko-KR')}점`;
    resultCaps.textContent = `${capLandings}회`;
    resultSurface.textContent = highestSurfaceLabel;
    stageBadgeEl.classList.add('hidden');
    resultOverlay.classList.remove('hidden');
    syncHUD();
  }

  // -----------------------------
  // Particle FX
  // -----------------------------
  function spawnLaunchBurst(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + rand(-0.9, 0.9);
      const sp = rand(40, 130);
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.4 - 20,
        r: rand(3, 6),
        color: i % 2 === 0 ? '#ffffff' : '#bfeaff',
        life: rand(0.22, 0.38),
        maxLife: 0.38,
        gravity: 260,
        shape: 'circle',
      });
    }
  }

  function spawnDust(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + rand(-14, 14),
        y: y - rand(0, 4),
        vx: rand(-90, 90),
        vy: rand(-80, -20),
        r: rand(3, 6),
        color,
        life: rand(0.25, 0.45),
        maxLife: 0.45,
        gravity: 200,
        shape: 'circle',
      });
    }
  }

  function spawnCelebration(x, y, isCap) {
    const palette = isCap
      ? ['#fbbf24', '#f97316', '#ef4444', '#38bdf8', '#fde047']
      : ['#38bdf8', '#7dd3fc', '#fde68a', '#ffffff', '#fb923c'];
    const count = isCap ? 34 : 18;
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const sp = rand(isCap ? 150 : 90, isCap ? 390 : 250);
      particles.push({
        x: x + rand(-12, 12),
        y: y + rand(-10, 6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(20, 90),
        r: rand(isCap ? 5 : 4, isCap ? 9 : 7),
        color: palette[i % palette.length],
        life: rand(0.45, isCap ? 0.95 : 0.65),
        maxLife: isCap ? 0.95 : 0.65,
        gravity: 560,
        shape: isCap && i % 3 === 0 ? 'star' : 'rect',
        rot: rand(0, Math.PI * 2),
        rotV: rand(-9, 9),
      });
    }
  }

  function addFloatText(x, y, text, color, size = 20) {
    floatTexts.push({ x, y, vy: -52, text, color, size, life: 0.95, maxLife: 0.95 });
  }

  // -----------------------------
  // Physics Step
  // -----------------------------
  function stepPhysics(dt) {
    if (hitstopTimer > 0) {
      hitstopTimer -= dt;
      return;
    }

    time += dt;

    // Platform glow decay
    for (const p of platforms) {
      if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 2.2);
    }

    // Camera smooth follow
    const camRate = clamp(dt * 5.2, 0, 1);
    cam.x = lerp(cam.x, cam.targetX, camRate);
    cam.y = lerp(cam.y, cam.targetY, camRate);
    cam.zoom = lerp(cam.zoom, cam.targetZoom, camRate);

    // Squash & stretch recovery
    bottle.squashX = lerp(bottle.squashX, 1, clamp(dt * 14, 0, 1));
    bottle.squashY = lerp(bottle.squashY, 1, clamp(dt * 14, 0, 1));

    // Shake decay
    shakeMag = Math.max(0, shakeMag - dt * 28);

    // Water slosh pendulum
    const accelInfluence = (phase === 'flying' || phase === 'falling') ? clamp(bottle.omega * 0.08, -1.2, 1.2) : 0;
    const targetWater = clamp(-normalizeAngle(bottle.angle) * 0.65 + accelInfluence, -0.95, 0.95);
    const k = 28;
    const damp = 5.4;
    const waterAcc = (targetWater - bottle.waterAngle) * k - bottle.waterVel * damp;
    bottle.waterVel += waterAcc * dt;
    bottle.waterAngle = clamp(bottle.waterAngle + bottle.waterVel * dt, -1.15, 1.15);

    if (phase === 'flying' || phase === 'falling') {
      const substeps = 6;
      const h = dt / substeps;
      if (bottle.bonkCooldown > 0) bottle.bonkCooldown -= dt;

      for (let s = 0; s < substeps; s++) {
        bottle.vy += GRAVITY * h;
        bottle.x += bottle.vx * h;
        bottle.y += bottle.vy * h;
        bottle.angle += bottle.omega * h;
        bottle.totalSpin += Math.abs(bottle.omega) * h;

        const corners = getBottleCorners(bottle.x, bottle.y, bottle.angle);
        const low = lowestCorner(corners);

        // Floor collision
        if (low.wy >= FLOOR_Y) {
          const pen = low.wy - FLOOR_Y;
          bottle.y -= pen;
          if (Math.abs(bottle.vy) > 65) {
            playLandThud('wood', clamp(Math.abs(bottle.vy) / 520, 0.25, 0.9), false);
            shakeMag = Math.max(shakeMag, Math.min(6, Math.abs(bottle.vy) / 140));
            spawnDust(low.wx, FLOOR_Y, 5, '#d5c7b2');
          }
          bottle.vy = -bottle.vy * 0.28;
          if (Math.abs(bottle.vy) < 42) bottle.vy = 0;
          bottle.vx *= 0.78;
          bottle.omega *= 0.76;
          if (phase === 'flying') {
            triggerFail('바닥에 쿵!');
          }
        }

        // Platform collisions (only check active start & target + next)
        for (const plat of platforms) {
          const top = plat.y;
          const left = plat.x;
          const right = plat.x + plat.w;

          // Broadphase
          if (bottle.x < left - BOTTLE_HALF_H - 12 || bottle.x > right + BOTTLE_HALF_H + 12) continue;

          // Side bonk against vertical wall of platform
          if (bottle.y + 18 > top + 12 && bottle.y - 18 < FLOOR_Y) {
            if (bottle.vx > 0 && bottle.x + 18 > left && bottle.x < left + 16 && bottle.bonkCooldown <= 0) {
              bottle.x = left - 18;
              bottle.vx = -bottle.vx * 0.42;
              bottle.omega = -bottle.omega * 0.55 - 2.2;
              bottle.bonkCooldown = 0.14;
              shakeMag = Math.max(shakeMag, 5);
              playLandThud(plat.type.material, 0.75, false);
              spawnDust(left, bottle.y, 5, '#e8e0d2');
              if (phase === 'flying') {
                triggerFail('모서리에 부딪혔어요!');
              }
              continue;
            }
          }

          // Top surface landing check
          if (phase === 'flying' && bottle.vy > 0 && bottle.bonkCooldown <= 0) {
            const withinX = bottle.x >= left - 4 && bottle.x <= right + 4;
            if (withinX && low.wy >= top && low.wy - bottle.vy * h <= top + 24) {
              bottle.y -= (low.wy - top);
              if (plat === targetPlat) {
                evaluateLandingOnPlatform(plat, false);
                break;
              } else if (plat === startPlat) {
                evaluateLandingOnPlatform(plat, true);
                break;
              } else if (bottle.y < top) {
                // Random neighbor platform: bounce safely to fail
                bottle.vy = -Math.abs(bottle.vy) * 0.3;
                triggerFail('조금 벗어났어요!');
              }
            }
          } else if (phase === 'falling' && bottle.vy > 0) {
            if (bottle.x >= left + 2 && bottle.x <= right - 2 && low.wy >= top && low.wy - bottle.vy * h <= top + 20) {
              bottle.y -= (low.wy - top);
              if (Math.abs(bottle.vy) > 80) {
                playLandThud(plat.type.material, 0.45, false);
              }
              bottle.vy = -bottle.vy * 0.25;
              bottle.vx *= plat.type.friction;
              bottle.omega *= 0.8;
            }
          }
        }
        if (phase !== 'flying' && phase !== 'falling') break;
      }

      // Trail points while airborne
      if (phase === 'flying') {
        bottle.trail.push({ x: bottle.x, y: bottle.y, a: bottle.angle });
        if (bottle.trail.length > 14) bottle.trail.shift();
      }

      // Off-screen far right fail safety
      if (phase === 'flying' && targetPlat && (bottle.x > targetPlat.x + targetPlat.w + 340 || bottle.x < startPlat.x - 300)) {
        triggerFail('너무 멀리 날아갔어요!');
      }

      if (phase === 'falling') {
        failTimer -= dt;
        if (failTimer <= 0) {
          openResultOverlay();
        }
      }
    } else if (phase === 'wobble') {
      bottle.wobbleTimer -= dt;
      const t = 1 - Math.max(0, bottle.wobbleTimer) / 0.45;
      const osc = Math.sin(t * Math.PI * 5.2) * (1 - t) * 0.28;
      bottle.angle = bottle.wobbleTarget + osc * bottle.wobbleDir;
      bottle.waterVel += Math.cos(t * Math.PI * 5.2) * 0.45;
      if (bottle.wobbleTimer <= 0) {
        const isCap = bottle.wobbleLandType === 'cap';
        commitSuccess(targetPlat, isCap ? 'cap' : 'upright', false);
      }
    } else if (phase === 'settling') {
      settleTimer -= dt;
      if (settleTimer <= 0) {
        advanceToNextPlatform();
      }
    }

    // Update FX
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += p.rotV * dt;
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      r.r = lerp(8, r.maxR, 1 - Math.pow(1 - p, 2));
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.life -= dt;
      if (f.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }
  }

  // -----------------------------
  // Rendering
  // -----------------------------
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(300, Math.round(rect.width));
    viewH = Math.max(300, Math.round(rect.height));
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateCameraTargets(true);
  }

  function drawRoomBackground() {
    // Warm sunlit wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    wallGrad.addColorStop(0, '#fff7e8');
    wallGrad.addColorStop(0.58, '#fcead1');
    wallGrad.addColorStop(1, '#f4d9b5');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle parallax daylight window & room silhouettes
    const px = -cam.x * 0.14;
    ctx.save();
    // Large soft sunlit window panes
    const winW = 190;
    const winH = 220;
    const winY = viewH * 0.14;
    for (let i = -1; i <= 2; i++) {
      const wx = ((i * 460 + px) % (460 * 4) + 460 * 4) % (460 * 4) - 320;
      // Window frame
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      roundRectPath(wx, winY, winW, winH, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 184, 146, 0.55)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Sky hint inside window
      ctx.fillStyle = 'rgba(201, 236, 252, 0.45)';
      roundRectPath(wx + 12, winY + 12, winW - 24, winH - 24, 8);
      ctx.fill();

      // Mullion cross
      ctx.fillStyle = 'rgba(255, 252, 245, 0.72)';
      ctx.fillRect(wx + winW / 2 - 4, winY + 8, 8, winH - 16);
      ctx.fillRect(wx + 8, winY + winH * 0.52, winW - 16, 8);

      // Diagonal sunbeam
      ctx.fillStyle = 'rgba(255, 250, 224, 0.24)';
      ctx.beginPath();
      ctx.moveTo(wx, winY + winH);
      ctx.lineTo(wx + winW, winY + winH);
      ctx.lineTo(wx + winW + 220, viewH);
      ctx.lineTo(wx + 110, viewH);
      ctx.closePath();
      ctx.fill();
    }

    // Distant framed poster silhouette
    const artX = (((220 - cam.x * 0.22) % 900) + 900) % 900 - 120;
    const artY = viewH * 0.22;
    ctx.fillStyle = '#fffaf0';
    roundRectPath(artX, artY, 82, 102, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 149, 114, 0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(116, 184, 212, 0.35)';
    ctx.beginPath();
    ctx.arc(artX + 41, artY + 46, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(241, 179, 107, 0.42)';
    ctx.fillRect(artX + 18, artY + 74, 46, 12);

    ctx.restore();
  }

  function drawWorldFloor() {
    const left = cam.x - (viewW / cam.zoom) * 0.8;
    const right = cam.x + (viewW / cam.zoom) * 0.8;
    const w = right - left;

    // Baseboard
    ctx.fillStyle = '#f8ecd9';
    ctx.fillRect(left, FLOOR_Y - 22, w, 22);
    ctx.strokeStyle = '#d3b996';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, FLOOR_Y - 22);
    ctx.lineTo(right, FLOOR_Y - 22);
    ctx.stroke();

    // Hardwood floor
    const fGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, FLOOR_Y + 260);
    fGrad.addColorStop(0, '#c89563');
    fGrad.addColorStop(1, '#9d6d41');
    ctx.fillStyle = fGrad;
    ctx.fillRect(left, FLOOR_Y, w, 400);

    // Floor line
    ctx.strokeStyle = '#1e2a38';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(left, FLOOR_Y);
    ctx.lineTo(right, FLOOR_Y);
    ctx.stroke();

    // Subtle wood plank seams
    ctx.strokeStyle = 'rgba(92, 57, 28, 0.25)';
    ctx.lineWidth = 2;
    const startPlank = Math.floor(left / 120) * 120;
    for (let x = startPlank; x < right; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.lineTo(x - 36, FLOOR_Y + 120);
      ctx.stroke();
    }
  }

  function drawPlatform(plat, isTarget) {
    const t = plat.type;
    const { x, y, w, h } = plat;

    ctx.save();

    // Floor shadow (softer for floating wall shelves)
    const isFloating = t.id === 'shelf' || t.id === 'sill';
    ctx.fillStyle = isFloating ? 'rgba(40, 26, 14, 0.08)' : 'rgba(40, 26, 14, 0.18)';
    ctx.fillRect(x + 8, FLOOR_Y - 2, w + 4, isFloating ? 8 : 10);

    // Body based on surface type
    if (t.id === 'shelf' || t.id === 'sill') {
      // Floating shelf with L-brackets
      ctx.strokeStyle = '#1e2a38';
      ctx.lineWidth = 3;
      if (t.id === 'shelf') {
        const bPositions = [x + 22, x + w - 22];
        for (const bx of bPositions) {
          ctx.fillStyle = '#4c5d70';
          ctx.beginPath();
          ctx.moveTo(bx - 5, y + 20);
          ctx.lineTo(bx + 5, y + 20);
          ctx.lineTo(bx + 5, y + 54);
          ctx.lineTo(bx - 16, y + 20);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Window sill apron below
        ctx.fillStyle = '#ded4c3';
        roundRectPath(x + 8, y + 18, w - 16, 26, 4);
        ctx.fill();
        ctx.stroke();
      }
      // Shelf plank
      ctx.fillStyle = t.side;
      roundRectPath(x, y, w, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = t.top;
      roundRectPath(x, y, w, 12, 5);
      ctx.fill();
    } else if (t.id === 'fridge' || t.id === 'tallfridge') {
      // Fridge body
      ctx.fillStyle = t.side;
      roundRectPath(x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = '#1e2a38';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Top lid bevel
      ctx.fillStyle = t.top;
      roundRectPath(x + 2, y + 2, w - 4, 24, 8);
      ctx.fill();
      ctx.fillStyle = t.trim;
      ctx.fillRect(x + 12, y + 6, w - 24, 6);

      // Door split & handles
      ctx.strokeStyle = 'rgba(30, 42, 56, 0.35)';
      ctx.lineWidth = 2.5;
      if (t.id === 'tallfridge') {
        ctx.beginPath();
        ctx.moveTo(x + w * 0.5, y + 32);
        ctx.lineTo(x + w * 0.5, FLOOR_Y - 10);
        ctx.stroke();
        // Two handles
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1e2a38';
        ctx.lineWidth = 2;
        roundRectPath(x + w * 0.5 - 16, y + 64, 7, 52, 3);
        ctx.fill(); ctx.stroke();
        roundRectPath(x + w * 0.5 + 9, y + 64, 7, 52, 3);
        ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 36);
        ctx.lineTo(x + w - 10, y + 36);
        ctx.stroke();
        // Mini fridge handle + blank memo magnet
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1e2a38';
        ctx.lineWidth = 2;
        roundRectPath(x + 18, y + 52, 9, 44, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe599';
        ctx.fillRect(x + w - 46, y + 66, 26, 28);
        ctx.strokeRect(x + w - 46, y + 66, 26, 28);
        ctx.fillStyle = '#f05d4f';
        ctx.beginPath();
        ctx.arc(x + w - 33, y + 69, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.id === 'bookshelf') {
      // Cabinet frame
      ctx.fillStyle = t.side;
      roundRectPath(x, y, w, h, 4);
      ctx.fill();
      ctx.strokeStyle = '#1e2a38';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Top rim
      ctx.fillStyle = t.top;
      roundRectPath(x - 4, y, w + 8, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Inner book cavities
      const shelves = 2;
      const shelfColors = ['#4ea8de', '#e07a5f', '#81b29a', '#f2cc8f', '#6d597a'];
      for (let s = 0; s < shelves; s++) {
        const sy = y + 32 + s * 86;
        if (sy + 68 > FLOOR_Y) break;
        ctx.fillStyle = '#62442c';
        ctx.fillRect(x + 10, sy, w - 20, 68);
        // Books
        let bx = x + 14;
        let idx = s * 2;
        while (bx < x + w - 26) {
          const bw = 11 + ((idx * 7) % 7);
          const bh = 44 + ((idx * 11) % 18);
          ctx.fillStyle = shelfColors[idx % shelfColors.length];
          ctx.fillRect(bx, sy + 68 - bh, bw, bh);
          ctx.strokeStyle = 'rgba(30,42,56,0.5)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, sy + 68 - bh, bw, bh);
          bx += bw + 3;
          idx++;
        }
      }
    } else {
      // Wooden desk / table with sturdy legs
      ctx.strokeStyle = '#1e2a38';
      ctx.lineWidth = 3.2;
      const legW = 14;
      ctx.fillStyle = t.accent;
      ctx.fillRect(x + 14, y + 20, legW, h - 20);
      ctx.strokeRect(x + 14, y + 20, legW, h - 20);
      ctx.fillRect(x + w - 14 - legW, y + 20, legW, h - 20);
      ctx.strokeRect(x + w - 14 - legW, y + 20, legW, h - 20);

      // Drawer panel for desk
      if (t.id === 'desk') {
        ctx.fillStyle = t.side;
        ctx.fillRect(x + 14, y + 20, w - 28, 30);
        ctx.strokeRect(x + 14, y + 20, w - 28, 30);
        ctx.fillStyle = '#f2cfa0';
        roundRectPath(x + w * 0.5 - 16, y + 32, 32, 6, 3);
        ctx.fill();
      }

      // Tabletop
      ctx.fillStyle = t.side;
      roundRectPath(x - 4, y, w + 8, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = t.top;
      roundRectPath(x - 2, y + 1, w + 4, 11, 5);
      ctx.fill();
    }

    // Top sheen highlight line
    ctx.fillStyle = t.trim;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x + 6, y + 2, w - 12, 4);
    ctx.globalAlpha = 1;

    // Target landing indicator pulse
    if (isTarget && (phase === 'aiming' || phase === 'flying' || phase === 'menu')) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
      ctx.save();
      ctx.strokeStyle = `rgba(30, 167, 225, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 1);
      ctx.lineTo(x + w - 8, y + 1);
      ctx.stroke();

      // Tiny bouncing down chevron above target
      if (phase === 'aiming') {
        const ay = y - 16 - pulse * 7;
        const cx = x + w * 0.5;
        ctx.strokeStyle = '#1698d4';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 10, ay - 7);
        ctx.lineTo(cx, ay + 2);
        ctx.lineTo(cx + 10, ay - 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Landing success glow
    if (plat.glow > 0) {
      ctx.fillStyle = `rgba(56, 189, 248, ${plat.glow * 0.35})`;
      roundRectPath(x - 2, y - 4, w + 4, 14, 6);
      ctx.fill();
    }

    // Label pill right on surface front
    const labelText = t.short;
    const labelY = t.id === 'fridge' || t.id === 'tallfridge' ? y + 18 : y + 13;
    ctx.fillStyle = t.id === 'fridge' || t.id === 'tallfridge' ? 'rgba(30, 42, 56, 0.72)' : 'rgba(255, 252, 245, 0.90)';
    ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (t.id === 'fridge' || t.id === 'tallfridge') {
      ctx.fillText(labelText, x + w * 0.5, labelY);
    } else {
      const tw = ctx.measureText(labelText).width;
      ctx.fillStyle = 'rgba(30, 42, 56, 0.72)';
      roundRectPath(x + w * 0.5 - tw * 0.5 - 6, labelY - 7, tw + 12, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#fffdf7';
      ctx.fillText(labelText, x + w * 0.5, labelY + 0.5);
    }

    ctx.restore();
  }

  function bottleSilhouettePath(c) {
    // Local coordinates centered at (0, 0), height 94 (-47 to +47)
    c.beginPath();
    // Cap top left
    c.moveTo(-CAP_HALF_W, -47);
    c.lineTo(CAP_HALF_W, -47);
    c.lineTo(CAP_HALF_W, -35);
    // Neck flare
    c.lineTo(10, -28);
    // Smooth shoulder right
    c.quadraticCurveTo(BOTTLE_HALF_W, -22, BOTTLE_HALF_W, -8);
    // Right body (slight waist indentation like classic water bottle)
    c.lineTo(BOTTLE_HALF_W, 12);
    c.quadraticCurveTo(BOTTLE_HALF_W - 2.5, 22, BOTTLE_HALF_W, 32);
    c.lineTo(BOTTLE_HALF_W, 42);
    // Rounded flat base
    c.quadraticCurveTo(BOTTLE_HALF_W, 47, BOTTLE_HALF_W - 5, 47);
    c.lineTo(-BOTTLE_HALF_W + 5, 47);
    c.quadraticCurveTo(-BOTTLE_HALF_W, 47, -BOTTLE_HALF_W, 42);
    // Left body
    c.lineTo(-BOTTLE_HALF_W, 32);
    c.quadraticCurveTo(-BOTTLE_HALF_W + 2.5, 22, -BOTTLE_HALF_W, 12);
    c.lineTo(-BOTTLE_HALF_W, -8);
    // Shoulder left
    c.quadraticCurveTo(-BOTTLE_HALF_W, -22, -10, -28);
    c.lineTo(-CAP_HALF_W, -35);
    c.closePath();
  }

  function drawWaterBottle(c, x, y, angle, waterAngle, sx, sy, alpha = 1) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(angle);
    c.scale(sx, sy);

    // Bottle clear plastic base fill
    bottleSilhouettePath(c);
    const bodyGrad = c.createLinearGradient(-BOTTLE_HALF_W, 0, BOTTLE_HALF_W, 0);
    bodyGrad.addColorStop(0, 'rgba(220, 244, 255, 0.85)');
    bodyGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.92)');
    bodyGrad.addColorStop(0.72, 'rgba(205, 238, 252, 0.78)');
    bodyGrad.addColorStop(1, 'rgba(170, 222, 245, 0.85)');
    c.fillStyle = bodyGrad;
    c.fill();

    // Clipped dynamic sloshing water (~40% fill)
    c.save();
    bottleSilhouettePath(c);
    c.clip();

    // Water rotates opposite bottle angle + slosh angle so gravity feels alive!
    c.save();
    c.rotate(-angle + waterAngle);
    const waterTopY = 8; // lower half filled
    const wGrad = c.createLinearGradient(0, waterTopY, 0, 56);
    wGrad.addColorStop(0, '#5fd0ff');
    wGrad.addColorStop(0.35, '#25a7ea');
    wGrad.addColorStop(1, '#0e78b8');
    c.fillStyle = wGrad;
    c.beginPath();
    c.moveTo(-76, waterTopY);
    for (let wx = -76; wx <= 76; wx += 12) {
      const wave = Math.sin(wx * 0.08 + time * 8 + bottle.waterVel * 2) * (2.2 + Math.min(4, Math.abs(bottle.waterVel) * 0.7));
      c.lineTo(wx, waterTopY + wave);
    }
    c.lineTo(76, 86);
    c.lineTo(-76, 86);
    c.closePath();
    c.fill();

    // Meniscus bright foam crest
    c.strokeStyle = 'rgba(235, 250, 255, 0.85)';
    c.lineWidth = 2.6;
    c.beginPath();
    for (let wx = -64; wx <= 64; wx += 12) {
      const wave = Math.sin(wx * 0.08 + time * 8 + bottle.waterVel * 2) * (2.2 + Math.min(4, Math.abs(bottle.waterVel) * 0.7));
      if (wx === -64) c.moveTo(wx, waterTopY + wave);
      else c.lineTo(wx, waterTopY + wave);
    }
    c.stroke();

    // Tiny water bubbles
    c.fillStyle = 'rgba(255, 255, 255, 0.55)';
    c.beginPath(); c.arc(-7, waterTopY + 14, 2.2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(9, waterTopY + 21, 1.8, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(2, waterTopY + 30, 1.4, 0, Math.PI * 2); c.fill();
    c.restore();

    // Horizontal bottle structural ribs
    c.strokeStyle = 'rgba(130, 195, 224, 0.45)';
    c.lineWidth = 1.6;
    for (const ry of [18, 28, 38]) {
      c.beginPath();
      c.moveTo(-BOTTLE_HALF_W + 3, ry);
      c.lineTo(BOTTLE_HALF_W - 3, ry);
      c.stroke();
    }

    // Generic brand-free aqua wave band label
    c.fillStyle = 'rgba(30, 167, 225, 0.90)';
    c.fillRect(-BOTTLE_HALF_W, -6, BOTTLE_W, 18);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-BOTTLE_HALF_W, 5);
    c.quadraticCurveTo(-8, -1, 0, 5);
    c.quadraticCurveTo(8, 11, BOTTLE_HALF_W, 5);
    c.lineTo(BOTTLE_HALF_W, 12);
    c.lineTo(-BOTTLE_HALF_W, 12);
    c.closePath();
    c.fill();
    c.restore(); // end clip

    // Crisp outer outline
    bottleSilhouettePath(c);
    c.strokeStyle = '#1e2a38';
    c.lineWidth = 3;
    c.stroke();

    // Specular plastic highlight streak
    c.fillStyle = 'rgba(255, 255, 255, 0.72)';
    roundRectPath(-12, -16, 4.5, 56, 2.5, c);
    c.fill();

    // Solid blue screw cap (no brand)
    c.fillStyle = '#168ad0';
    roundRectPath(-CAP_HALF_W, -47, CAP_W, 13, 3, c);
    c.fill();
    c.strokeStyle = '#1e2a38';
    c.lineWidth = 2.6;
    c.stroke();
    // Cap ridge lines
    c.strokeStyle = '#0d5f94';
    c.lineWidth = 1.4;
    for (let rx = -5; rx <= 5; rx += 5) {
      c.beginPath();
      c.moveTo(rx, -46);
      c.lineTo(rx, -35);
      c.stroke();
    }
    // Neck collar ring
    c.fillStyle = '#0e78b8';
    c.fillRect(-10, -35, 20, 3.5);

    c.restore();
  }

  function drawAimPreview() {
    if (phase === 'aiming' && !drag.active && !hasLaunchedOnce) {
      // Friendly animated swipe-up cue right near the bottle
      const wave = (time * 1.15) % 1;
      const sx = bottle.x + 28;
      const sy = bottle.y + 8;
      const ex = sx + 54;
      const ey = sy - 92;
      const px = lerp(sx, ex, wave);
      const py = lerp(sy, ey, wave) - Math.sin(wave * Math.PI) * 28;

      ctx.save();
      ctx.strokeStyle = `rgba(30, 167, 225, ${0.75 * (1 - wave * 0.4)})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 10, sy - 76, ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving dot pointer
      ctx.fillStyle = `rgba(255, 255, 255, ${0.95 - wave * 0.35})`;
      ctx.strokeStyle = '#0f78ab';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1e2a38';
      ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('위로 스와이프 ↗', ex + 8, ey - 16);
      ctx.restore();
    }

    if (!drag.active || !drag.valid) return;

    // Draw first ~62% of simulated parabolic arc
    ctx.save();
    let px = bottle.x;
    let py = bottle.y;
    let vx = drag.vx;
    let vy = drag.vy;
    const dt = 0.038;
    const dots = 15;
    for (let i = 1; i <= dots; i++) {
      vy += GRAVITY * dt;
      px += vx * dt;
      py += vy * dt;
      const alpha = (1 - i / (dots + 2)) * 0.85;
      const radius = lerp(6.2, 2.8, i / dots);
      ctx.fillStyle = `rgba(22, 152, 212, ${alpha})`;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rotation readout badge near bottle
    const est = drag.estFlips;
    const isCapZone = est >= 1.28 && est <= 1.72;
    const label = isCapZone
      ? `↻ ${est.toFixed(1)}회전 · 거꾸로 기회!`
      : `↻ ${est.toFixed(1)}회전`;

    const bx = bottle.x;
    const by = bottle.y - 78;
    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = tw + 20;
    const ph = 26;
    ctx.fillStyle = isCapZone ? '#fff2cc' : 'rgba(255, 252, 245, 0.94)';
    ctx.strokeStyle = '#1e2a38';
    ctx.lineWidth = 2.4;
    roundRectPath(bx - pw / 2, by - ph / 2, pw, ph, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isCapZone ? '#b45309' : '#0f78ab';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 1);
    ctx.restore();
  }

  function drawFX() {
    // Bottle motion trail
    if (phase === 'flying' && bottle.trail.length > 1) {
      for (let i = 0; i < bottle.trail.length - 1; i++) {
        const pt = bottle.trail[i];
        const a = (i / bottle.trail.length) * 0.14;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.a);
        ctx.fillStyle = `rgba(41, 182, 246, ${a})`;
        roundRectPath(-14, -36, 28, 72, 10);
        ctx.fill();
        ctx.restore();
      }
    }

    // Expanding rings
    for (const r of rings) {
      const a = r.life / r.maxLife;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 4.5 * a;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.rot !== undefined) ctx.rotate(p.rot);
      if (p.shape === 'rect') {
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.65);
      } else if (p.shape === 'star') {
        drawStar(ctx, 0, 0, 5, p.r * 0.9, p.r * 0.42);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating score / callout text
    for (const f of floatTexts) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.4);
      ctx.font = `900 ${f.size}px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#fffdf7';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawBottleShadow() {
    // Project soft contact shadow on the platform beneath bottle (or floor)
    let shadowY = FLOOR_Y;
    for (const p of platforms) {
      if (bottle.x >= p.x + 2 && bottle.x <= p.x + p.w - 2 && bottle.y <= p.y + 4) {
        if (p.y < shadowY) shadowY = p.y;
      }
    }
    const dist = Math.max(0, shadowY - (bottle.y + BOTTLE_HALF_H));
    const scale = clamp(1 - dist / 340, 0.25, 1);
    ctx.save();
    ctx.fillStyle = `rgba(30, 42, 56, ${0.22 * scale})`;
    ctx.beginPath();
    ctx.ellipse(bottle.x, shadowY + 1, 24 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function roundRectPath(x, y, w, h, r, targetCtx = ctx) {
    const rr = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + rr, y);
    targetCtx.arcTo(x + w, y, x + w, y + h, rr);
    targetCtx.arcTo(x + w, y + h, x, y + h, rr);
    targetCtx.arcTo(x, y + h, x, y, rr);
    targetCtx.arcTo(x, y, x + w, y, rr);
    targetCtx.closePath();
  }

  function drawStar(c, cx, cy, spikes, outerR, innerR) {
    let rot = -Math.PI / 2;
    const step = Math.PI / spikes;
    c.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      c.lineTo(cx + Math.cos(rot) * r, cy + Math.sin(rot) * r);
      rot += step;
    }
    c.closePath();
  }

  function render() {
    drawRoomBackground();

    ctx.save();
    const sx = shakeMag > 0.2 ? rand(-shakeMag, shakeMag) : 0;
    const sy = shakeMag > 0.2 ? rand(-shakeMag, shakeMag) : 0;
    ctx.translate(viewW * 0.5 + sx, viewH * 0.5 + sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    drawWorldFloor();

    for (const p of platforms) {
      drawPlatform(p, p === targetPlat);
    }

    drawBottleShadow();
    drawAimPreview();

    const menuBob = phase === 'menu' ? Math.sin(time * 2.5) * 4 : 0;
    drawWaterBottle(
      ctx,
      bottle.x,
      bottle.y + menuBob,
      bottle.angle + (phase === 'menu' ? Math.sin(time * 1.4) * 0.04 : 0),
      bottle.waterAngle,
      bottle.squashX,
      bottle.squashY
    );

    drawFX();

    ctx.restore();
  }

  // -----------------------------
  // Pointer Events (Mobile Swipe + PC Drag)
  // -----------------------------
  function onPointerDown(e) {
    if (phase !== 'aiming') return;
    if (drag.active) return;
    ensureAudio();
    canvas.setPointerCapture?.(e.pointerId);
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.sx = e.clientX;
    drag.sy = e.clientY;
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    drag.valid = false;
    drag.power = 0;
  }

  function onPointerMove(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    const dx = drag.cx - drag.sx;
    const dy = drag.cy - drag.sy;
    const res = computeLaunchFromDrag(dx, dy);
    drag.valid = res.valid;
    drag.vx = res.vx;
    drag.vy = res.vy;
    drag.omega = res.omega;
    drag.power = res.power;
    drag.estFlips = res.estFlips;
  }

  function onPointerUp(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    const res = computeLaunchFromDrag(dx, dy);
    drag.active = false;
    drag.valid = false;
    drag.pointerId = null;

    if (phase !== 'aiming') return;
    if (res.valid) {
      launchBottle(res.vx, res.vy, res.omega, res.power);
    } else if (Math.hypot(dx, dy) > 10 && dy >= -MIN_DRAG_PX) {
      showToast('위로 스와이프해서 던져보세요! ↗', 1400);
    }
  }

  function onPointerCancel() {
    drag.active = false;
    drag.valid = false;
    drag.pointerId = null;
  }

  // -----------------------------
  // 1080×1350 '보틀플립 장인 기록증' PNG Export
  // -----------------------------
  function roundedRectOn(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function generateCertificatePNG() {
    const W = 1080;
    const H = 1350;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const c = out.getContext('2d');

    const font = '"Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

    // Warm cream certificate backdrop
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffbf2');
    bg.addColorStop(0.55, '#fff3de');
    bg.addColorStop(1, '#f8e2bd');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Subtle sunlit diagonal bands
    c.save();
    c.fillStyle = 'rgba(255, 255, 255, 0.38)';
    c.beginPath();
    c.moveTo(0, 120); c.lineTo(W, -120); c.lineTo(W, 200); c.lineTo(0, 440); c.closePath();
    c.fill();
    c.restore();

    // Outer & inner decorative borders
    c.strokeStyle = '#1e2a38';
    c.lineWidth = 10;
    roundedRectOn(c, 42, 42, W - 84, H - 84, 36);
    c.stroke();

    c.strokeStyle = '#e0a534';
    c.lineWidth = 4;
    roundedRectOn(c, 64, 64, W - 128, H - 128, 24);
    c.stroke();

    // Top ribbon header
    c.fillStyle = '#1e2a38';
    roundedRectOn(c, W / 2 - 200, 108, 400, 56, 28);
    c.fill();
    c.fillStyle = '#ffdf75';
    c.font = `900 24px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('물병 세우기 플립 챌린지', W / 2, 136);

    // Main title
    c.fillStyle = '#1e2a38';
    c.font = `900 68px ${font}`;
    c.fillText('보틀플립 장인 기록증', W / 2, 238);

    // Subtitle divider
    c.strokeStyle = '#1ea7e1';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(220, 294);
    c.lineTo(W - 220, 294);
    c.stroke();

    // Center hero badge circle + illustrated bottle
    c.save();
    c.fillStyle = '#e4f6ff';
    c.strokeStyle = '#1e2a38';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(W / 2, 470, 138, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Sparkles around circle
    c.fillStyle = '#f59e0b';
    drawStar(c, W / 2 - 148, 378, 5, 22, 9); c.fill();
    drawStar(c, W / 2 + 150, 412, 5, 18, 8); c.fill();
    drawStar(c, W / 2 + 124, 574, 5, 15, 6); c.fill();
    drawStar(c, W / 2 - 134, 558, 5, 14, 6); c.fill();

    // Scaled crisp bottle (upright, or upside-down crown if cap landings > 0!)
    c.save();
    c.translate(W / 2, 476);
    c.scale(1.95, 1.95);
    const showFlip = capLandings > 0 && streak > 0;
    if (showFlip) {
      drawWaterBottle(c, 0, 2, Math.PI, -0.05, 1, 1, 1);
    } else {
      drawWaterBottle(c, 0, 2, 0.08, -0.06, 1, 1, 1);
    }
    c.restore();
    c.restore();

    // Big streak readout
    const titleText = getRankTitle(streak, capLandings);
    c.fillStyle = '#0f78ab';
    c.font = `900 132px ${font}`;
    c.fillText(`${streak}연승`, W / 2, 704);

    // Rank pill
    c.fillStyle = '#fff2cc';
    c.strokeStyle = '#1e2a38';
    c.lineWidth = 5;
    roundedRectOn(c, W / 2 - 230, 778, 460, 68, 34);
    c.fill();
    c.stroke();
    c.fillStyle = '#9a4a06';
    c.font = `900 32px ${font}`;
    c.fillText(`칭호: ${titleText}`, W / 2, 813);

    // Stats 2×2 grid
    const stats = [
      { label: '최고 연승', val: `${record.bestStreak}연승`, color: '#b45309' },
      { label: '최종 점수', val: `${score.toLocaleString('ko-KR')}점`, color: '#0f78ab' },
      { label: '거꾸로 착지', val: `${capLandings}회`, color: '#c2352b' },
      { label: '최고 단수', val: highestSurfaceLabel, color: '#1e2a38' },
    ];
    const gx = 120;
    const gy = 888;
    const gw = 400;
    const gh = 118;
    const gap = 40;
    stats.forEach((st, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = gx + col * (gw + gap);
      const by = gy + row * (gh + 26);
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#1e2a38';
      c.lineWidth = 4.5;
      roundedRectOn(c, bx, by, gw, gh, 22);
      c.fill();
      c.stroke();

      c.fillStyle = '#5a6b7d';
      c.font = `800 23px ${font}`;
      c.fillText(st.label, bx + gw / 2, by + 38);

      c.fillStyle = st.color;
      c.font = `900 40px ${font}`;
      c.fillText(st.val, bx + gw / 2, by + 84);
    });

    // Official red stamp seal
    c.save();
    c.translate(W - 190, 1212);
    c.rotate(-0.18);
    c.strokeStyle = '#d9483b';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, 58, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 47, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#d9483b';
    c.font = `900 22px ${font}`;
    c.fillText('공인', 0, -14);
    c.fillText('장인인증', 0, 16);
    c.restore();

    // Footer metadata
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    c.textAlign = 'left';
    c.fillStyle = '#4c5d70';
    c.font = `700 24px ${font}`;
    c.fillText(`발급일: ${dateStr}`, 110, 1202);
    c.fillStyle = '#1e2a38';
    c.font = `900 28px ${font}`;
    c.fillText('memezip.me · 물병 세우기 플립 챌린지', 110, 1244);

    return out;
  }

  function downloadCertificate() {
    const out = generateCertificatePNG();
    const filename = `bottle-flip-record-${streak}streak.png`;

    const triggerLink = (href) => {
      const a = document.createElement('a');
      a.download = filename;
      a.href = href;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`기록증 PNG(${filename})를 저장했어요!`, 2400);
    };

    if (out.toBlob) {
      out.toBlob((blob) => {
        if (!blob) {
          triggerLink(out.toDataURL('image/png'));
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerLink(url);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }, 'image/png');
    } else {
      triggerLink(out.toDataURL('image/png'));
    }
  }

  // -----------------------------
  // Wire Events & Main Loop
  // -----------------------------
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    saveMuted(muted);
    syncMuteUI();
    if (!muted) {
      ensureAudio();
      playLandThud('wood', 0.5, false);
    }
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  saveCardBtn.addEventListener('click', downloadCertificate);

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && phase === 'gameover') {
      e.preventDefault();
      startGame();
    }
  });

  // Expose tiny read-only state hook for automated verification if needed (no cheats)
  window.__BOTTLE_FLIP_DEBUG__ = () => ({
    phase,
    streak,
    score,
    capLandings,
    bestStreak: record.bestStreak,
    targetSurface: targetPlat ? targetPlat.type.label : null,
    bottleX: Math.round(bottle.x),
    bottleY: Math.round(bottle.y),
    muted,
  });

  // Initialize
  syncMuteUI();
  resizeCanvas();
  resetWorld(false);

  let lastTs = performance.now();
  function loop(ts) {
    const dt = clamp((ts - lastTs) / 1000, 0.001, 0.05);
    lastTs = ts;
    stepPhysics(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
