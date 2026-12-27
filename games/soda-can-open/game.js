/* Core simulation, waveform physics, high-DPI renderer, and input handler for Soda Can Open. */
(function () {
  'use strict';

  const STORAGE_KEY = 'soda_can_open_v1';
  const LOGICAL_W = 600;
  const LOGICAL_H = 720;
  const CAN_CX = 300;
  const CAN_CY = 290;
  const CAN_W = 186;
  const CAN_H = 278;

  const OSC_X = 36;
  const OSC_Y = 486;
  const OSC_W = 528;
  const OSC_H = 200;
  const OSC_CURSOR_X = OSC_X + OSC_W - 88;
  const WAVE_SPAN = OSC_CURSOR_X - (OSC_X + 18);

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const els = {
    hudStreak: document.getElementById('hudStreak'),
    hudScore: document.getElementById('hudScore'),
    hudBest: document.getElementById('hudBest'),
    hudGrade: document.getElementById('hudGrade'),
    muteBtn: document.getElementById('muteBtn'),
    introPanel: document.getElementById('introPanel'),
    introBestStrip: document.getElementById('introBestStrip'),
    startBtn: document.getElementById('startBtn'),
    resultPanel: document.getElementById('resultPanel'),
    resReason: document.getElementById('resReason'),
    resGradeBadge: document.getElementById('resGradeBadge'),
    resTitle: document.getElementById('resTitle'),
    resQuote: document.getElementById('resQuote'),
    resStreak: document.getElementById('resStreak'),
    resScore: document.getElementById('resScore'),
    resPerfect: document.getElementById('resPerfect'),
    resBest: document.getElementById('resBest'),
    certPreview: document.getElementById('certPreview'),
    saveCertBtn: document.getElementById('saveCertBtn'),
    retryBtn: document.getElementById('retryBtn'),
    saveToast: document.getElementById('saveToast'),
    tapBtn: document.getElementById('tapBtn'),
    openBtn: document.getElementById('openBtn')
  };

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        return {
          bestStreak: Number(obj.bestStreak) || 0,
          bestScore: Number(obj.bestScore) || 0,
          bestGrade: typeof obj.bestGrade === 'string' ? obj.bestGrade : '-',
          totalOpened: Number(obj.totalOpened) || 0,
          totalPerfect: Number(obj.totalPerfect) || 0,
          muted: !!obj.muted
        };
      }
    } catch (_) {}
    return { bestStreak: 0, bestScore: 0, bestGrade: '-', totalOpened: 0, totalPerfect: 0, muted: false };
  }

  function saveStats() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (_) {}
  }

  const saved = loadStats();
  window.SODA_AUDIO.setMuted(saved.muted);

  // Dynamic game state
  let mode = 'intro'; // 'intro' | 'playing' | 'opening' | 'exploding' | 'result'
  let streak = 0;
  let score = 0;
  let perfectCount = 0;
  let tapCount = 0;
  let lastFlavorId = null;
  let currentFlavor = window.SODA_DATA.FLAVORS[0];
  let cfg = window.SODA_DATA.getCanConfig(0);
  let lastOpenedFlavor = currentFlavor;
  let resultInfo = null;
  let resultShownAt = 0;

  // Per-can live physics
  let wavePhase = 0;
  let waveHistory = [];
  let baseline = 60;
  let amp = 24;
  let targetBaseline = 60;
  let targetAmp = 24;
  let canTime = 0;
  let currentPressure = 70;
  let currentSafeMin = 12;
  let currentSafeMax = 45;
  let currentPerfectCenter = 28;
  let currentPerfectHalf = 5;
  let calmTapCount = 0;

  // Animations & juice
  let slideOffset = 0; // incoming / outgoing horizontal offset
  let tabAngle = 0; // 0 = closed, 1 = popped
  let tapAnim = 0;
  let tapSide = 1;
  let shakeMag = 0;
  let phaseTimer = 0;
  let phaseStartMs = 0;
  let explosionReason = '';
  let lastTapAt = 0;
  let rapidTapPenaltyFlash = 0;
  let statusMessage = '';
  let statusColor = '#0284c7';
  let statusTimer = 0;
  let canScaleY = 1;
  let canScaleX = 1;
  let redVignette = 0;
  let flashAlpha = 0;
  let canRotation = 0;
  let canLiftY = 0;

  let particles = [];
  let droplets = [];
  let splatter = [];
  let popups = [];
  let ambientBubbles = [];

  // Pre-seed ambient background bubbles
  for (let i = 0; i < 24; i++) {
    ambientBubbles.push({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      r: 4 + Math.random() * 14,
      sp: 12 + Math.random() * 28,
      wob: Math.random() * Math.PI * 2,
      a: 0.14 + Math.random() * 0.22
    });
  }

  function seedCondensation() {
    droplets = [];
    for (let i = 0; i < 20; i++) {
      let ox = 0;
      let oy = 0;
      for (let tries = 0; tries < 12; tries++) {
        ox = (Math.random() - 0.5) * (CAN_W - 22);
        oy = (Math.random() - 0.5) * (CAN_H - 56) + 12;
        // Keep central label text crisp and unobstructed
        if (Math.abs(oy) > 54 || Math.abs(ox) > 64) break;
      }
      droplets.push({
        ox,
        oy,
        r: 2.2 + Math.random() * 3.8,
        vx: 0,
        vy: 0,
        flying: false,
        alpha: 0.72 + Math.random() * 0.25
      });
    }
  }

  function updateHud() {
    els.hudStreak.textContent = streak;
    els.hudScore.textContent = score.toLocaleString();
    els.hudBest.textContent = saved.bestStreak;
    els.hudGrade.textContent = streak > 0 || mode === 'result' ? window.SODA_DATA.getGrade(streak).code : saved.bestGrade;
    els.introBestStrip.innerHTML = `최고 기록: <b>${saved.bestStreak}연승</b> · 최고 등급 <b>${saved.bestGrade}</b>`;
    els.muteBtn.textContent = saved.muted ? '🔇' : '🔊';
    els.muteBtn.classList.toggle('muted', saved.muted);
  }

  function spawnCan(isFirst) {
    currentFlavor = window.SODA_DATA.pickFlavor(streak, lastFlavorId);
    lastFlavorId = currentFlavor.id;
    cfg = window.SODA_DATA.getCanConfig(streak);
    baseline = cfg.startBaseline;
    amp = cfg.startAmp;
    targetBaseline = baseline;
    targetAmp = amp;
    wavePhase = Math.random() * Math.PI * 2;
    canTime = 0;
    calmTapCount = 0;
    tabAngle = 0;
    tapAnim = 0;
    canRotation = 0;
    canLiftY = 0;
    slideOffset = isFirst ? 0 : 420;
    splatter = [];
    waveHistory = [];
    seedCondensation();

    // Prime waveform history so the oscilloscope is immediately alive
    const steps = 110;
    for (let i = steps; i >= 0; i--) {
      const fakePhase = wavePhase - i * 0.058 * cfg.waveSpeed;
      const val = evalWave(fakePhase, -i * 0.02);
      waveHistory.push(val);
    }

    if (!isFirst) {
      window.SODA_AUDIO.playNextCan();
    }
    setStatus(cfg.isGold ? '★ 황금 캔! 침착하게 진정시키세요' : '톡톡 두드려 파형을 낮추세요!', cfg.isGold ? '#d97706' : '#0284c7', 1.6);
  }

  function evalWave(phase, tOffset) {
    const t = Math.max(0, canTime + (tOffset || 0));
    const wobble =
      Math.sin(phase) * 1.0 +
      Math.sin(phase * 2.13 + 0.7) * cfg.secondHarmonic +
      Math.sin(phase * 3.71 + t * 1.9) * cfg.thirdHarmonic;
    const raw = baseline + wobble * amp;
    return Math.max(3, Math.min(99, raw));
  }

  function updateSafeBounds() {
    const drift = cfg.safeDriftAmp ? Math.sin(canTime * cfg.safeDriftSpeed) * cfg.safeDriftAmp : 0;
    currentSafeMin = Math.max(6, cfg.safeMin + drift);
    currentSafeMax = Math.min(58, cfg.safeMax + drift);
    currentPerfectCenter = currentSafeMin + (currentSafeMax - currentSafeMin) * 0.48;
    currentPerfectHalf = cfg.perfectWidth * 0.5;
  }

  function getZone(pressure) {
    if (Math.abs(pressure - currentPerfectCenter) <= currentPerfectHalf) return 'perfect';
    if (pressure >= currentSafeMin && pressure <= currentSafeMax) return 'safe';
    return 'danger';
  }

  function setStatus(msg, color, duration) {
    statusMessage = msg;
    statusColor = color || '#0284c7';
    statusTimer = duration || 1.2;
  }

  function spawnPopup(x, y, text, color, scale) {
    popups.push({
      x,
      y,
      text,
      color: color || '#0f172a',
      vy: -68,
      life: 0.95,
      maxLife: 0.95,
      scale: scale || 1
    });
  }

  function spawnTapParticles(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 110;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        r: 2.5 + Math.random() * 3.5,
        color: '#ffffff',
        life: 0.38 + Math.random() * 0.2,
        maxLife: 0.58,
        gravity: 220,
        kind: 'ring'
      });
    }
    // Knock loose a couple condensation droplets
    let knocked = 0;
    for (const d of droplets) {
      if (!d.flying && knocked < 3 && Math.random() < 0.42) {
        d.flying = true;
        d.vx = (d.ox > 0 ? 1 : -1) * (55 + Math.random() * 90);
        d.vy = -50 - Math.random() * 80;
        knocked++;
      }
    }
  }

  function spawnFizzBurst(isPerfect) {
    const count = isPerfect ? 44 : 34;
    for (let i = 0; i < count; i++) {
      const spread = isPerfect ? 0.55 : 0.72;
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const sp = 140 + Math.random() * (isPerfect ? 260 : 210);
      particles.push({
        x: CAN_CX + (Math.random() - 0.5) * 26,
        y: CAN_CY - CAN_H / 2 + 8,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: isPerfect ? (3 + Math.random() * 6) : (4 + Math.random() * 8),
        color: isPerfect && i % 3 === 0 ? '#fde047' : currentFlavor.foam,
        life: 0.6 + Math.random() * 0.45,
        maxLife: 1.05,
        gravity: isPerfect ? 180 : 260,
        kind: isPerfect && i % 4 === 0 ? 'spark' : 'foam'
      });
    }
  }

  function spawnExplosionGeyser() {
    // Huge upward foam fountain
    for (let i = 0; i < 76; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      const sp = 220 + Math.random() * 520;
      particles.push({
        x: CAN_CX + (Math.random() - 0.5) * 42,
        y: CAN_CY - CAN_H / 2 + 12,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: 7 + Math.random() * 19,
        color: i % 5 === 0 ? currentFlavor.bodyA : (i % 3 === 0 ? '#f8fafc' : '#ffffff'),
        life: 1.0 + Math.random() * 0.8,
        maxLife: 1.8,
        gravity: 340,
        kind: 'blob'
      });
    }
    // Screen lens foam splatters with slow gravity drips
    splatter = [];
    for (let i = 0; i < 20; i++) {
      splatter.push({
        x: 30 + Math.random() * (LOGICAL_W - 60),
        y: 25 + Math.random() * (LOGICAL_H - 180),
        r: 16 + Math.random() * 44,
        dripLen: 0,
        dripSpeed: 12 + Math.random() * 42,
        color: i % 6 === 0 ? currentFlavor.bodyA : '#ffffff',
        alpha: 0.88 + Math.random() * 0.12
      });
    }
  }

  function handleTap() {
    if (mode !== 'playing') return;
    window.SODA_AUDIO.unlock();

    const now = performance.now();
    const dtTap = now - lastTapAt;
    lastTapAt = now;

    // Gentle penalty only if player keeps frantically hammering an already-calm can
    const isCalm = targetBaseline <= cfg.minCalmBaseline + 3 && targetAmp <= cfg.minCalmAmp + 2;
    tapCount++;
    calmTapCount++;
    tapSide = calmTapCount % 2 === 0 ? 1 : -1;
    tapAnim = 1;
    canScaleX = 1.06;
    canScaleY = 0.94;

    if (isCalm && calmTapCount >= 6 && dtTap < 260) {
      // Over-tapping a calm can repeatedly shakes foam back up slightly
      targetBaseline = Math.min(82, targetBaseline + 10);
      targetAmp = Math.min(34, targetAmp + 5.5);
      shakeMag = 8;
      rapidTapPenaltyFlash = 0.8;
      window.SODA_AUDIO.playRebound();
      setStatus('너무 세게 흔들었어요! 잠깐 멈춰요', '#ef4444', 0.9);
      spawnPopup(CAN_CX + tapSide * 48, CAN_CY - 20, '재흔들림!', '#dc2626', 0.95);
      return;
    }

    targetBaseline = Math.max(cfg.minCalmBaseline, targetBaseline - cfg.calmStepBaseline);
    targetAmp = Math.max(cfg.minCalmAmp, targetAmp - cfg.calmStepAmp);

    const calmRatio = Math.max(0, Math.min(1, 1 - (targetBaseline - cfg.minCalmBaseline) / Math.max(1, cfg.startBaseline - cfg.minCalmBaseline)));
    shakeMag = Math.max(shakeMag, 3.8);
    window.SODA_AUDIO.playTap(calmRatio);

    const hitX = CAN_CX + tapSide * (CAN_W * 0.42);
    const hitY = CAN_CY + (Math.random() - 0.5) * 40;
    spawnTapParticles(hitX, hitY);
    spawnPopup(hitX + tapSide * 14, hitY - 12, calmRatio >= 0.88 ? '진정 완료!' : '톡!', calmRatio >= 0.88 ? '#059669' : '#0284c7', 0.92);

    if (targetBaseline <= cfg.safeMax + 2) {
      setStatus('안전 구간 진입 대기! 찰나에 Space / 고리 당기기!', '#059669', 1.5);
    }

    els.tapBtn.classList.add('pressed');
    setTimeout(() => els.tapBtn.classList.remove('pressed'), 100);
  }

  function handleOpen() {
    if (mode !== 'playing') return;
    window.SODA_AUDIO.unlock();

    els.openBtn.classList.add('pressed');
    setTimeout(() => els.openBtn.classList.remove('pressed'), 120);

    const zone = getZone(currentPressure);
    if (zone === 'danger') {
      triggerExplosion(currentPressure > currentSafeMax ? '고압 거품 폭발!' : '조기 개봉 흔들림 폭발!');
      return;
    }

    // Success!
    mode = 'opening';
    phaseTimer = 0;
    phaseStartMs = performance.now();
    tabAngle = 1;
    lastOpenedFlavor = currentFlavor;
    const isPerfect = zone === 'perfect';
    const isClose = !isPerfect && (currentPressure - currentSafeMin < 3.5 || currentSafeMax - currentPressure < 3.5);

    streak++;
    if (isPerfect) perfectCount++;
    const bonus = (cfg.isGold ? 2 : 1) * (isPerfect ? 200 : isClose ? 130 : 100) + Math.min(streak * 10, 150);
    score += bonus;

    window.SODA_AUDIO.playOpenSuccess(isPerfect);
    spawnFizzBurst(isPerfect);
    shakeMag = isPerfect ? 5 : 4;
    flashAlpha = isPerfect ? 0.45 : 0.2;
    canLiftY = -12;

    if (isPerfect) {
      spawnPopup(CAN_CX, CAN_CY - 12, `완벽! +${bonus}`, '#d97706', 1.32);
      setStatus('완벽한 치익! 거품 한 방울 안 샜어요!', '#d97706', 1.0);
    } else if (isClose) {
      spawnPopup(CAN_CX, CAN_CY - 12, `아슬아슬! +${bonus}`, '#0284c7', 1.18);
      setStatus('휴! 간신히 거품을 참았습니다!', '#0284c7', 1.0);
    } else {
      spawnPopup(CAN_CX, CAN_CY - 12, `치익! 안전 +${bonus}`, '#059669', 1.18);
      setStatus('깔끔한 개봉 성공!', '#059669', 1.0);
    }

    // Update running best immediately so HUD stays honest
    const grade = window.SODA_DATA.getGrade(streak);
    if (streak > saved.bestStreak) saved.bestStreak = streak;
    if (score > saved.bestScore) saved.bestScore = score;
    if ((window.SODA_DATA.GRADE_RANK[grade.code] || 0) > (window.SODA_DATA.GRADE_RANK[saved.bestGrade] || 0)) {
      saved.bestGrade = grade.code;
    }
    saved.totalOpened++;
    if (isPerfect) saved.totalPerfect++;
    saveStats();
    updateHud();
  }

  function triggerExplosion(reason) {
    mode = 'exploding';
    phaseTimer = 0;
    phaseStartMs = performance.now();
    tabAngle = 1;
    explosionReason = reason || '거품 폭발!';
    lastOpenedFlavor = currentFlavor;
    shakeMag = 20;
    redVignette = 0.85;
    flashAlpha = 0.6;
    canLiftY = -36;
    canRotation = (Math.random() > 0.5 ? 1 : -1) * 0.28;
    window.SODA_AUDIO.playExplosion();
    spawnExplosionGeyser();
    spawnPopup(CAN_CX, CAN_CY - 80, '콰아앙! 폭발!', '#dc2626', 1.5);
    setStatus(explosionReason, '#dc2626', 1.6);

    els.tapBtn.disabled = true;
    els.openBtn.disabled = true;
    els.openBtn.classList.remove('safe-ready', 'perfect-ready');
  }

  function showResult() {
    mode = 'result';
    resultShownAt = performance.now();
    const grade = window.SODA_DATA.getGrade(streak);

    if (streak > saved.bestStreak) saved.bestStreak = streak;
    if (score > saved.bestScore) saved.bestScore = score;
    if ((window.SODA_DATA.GRADE_RANK[grade.code] || 0) > (window.SODA_DATA.GRADE_RANK[saved.bestGrade] || 0)) {
      saved.bestGrade = grade.code;
    }
    saveStats();
    updateHud();

    resultInfo = {
      streak,
      score,
      perfectCount,
      tapCount,
      bestStreak: saved.bestStreak,
      bestGrade: saved.bestGrade,
      grade,
      lastFlavor: lastOpenedFlavor
    };

    els.resReason.textContent = explosionReason || '거품 폭발!';
    els.resGradeBadge.textContent = grade.code;
    els.resGradeBadge.className = `grade-badge ${grade.css}`;
    els.resTitle.textContent = grade.title;
    els.resQuote.textContent = grade.quote;
    els.resStreak.textContent = `${streak}캔`;
    els.resScore.textContent = score.toLocaleString();
    els.resPerfect.textContent = `${perfectCount}회`;
    els.resBest.textContent = `${saved.bestStreak}캔`;
    els.saveToast.classList.add('hidden');

    window.SODA_CARD.drawCertificate(els.certPreview, resultInfo);
    els.resultPanel.classList.remove('hidden');
  }

  function startGame() {
    window.SODA_AUDIO.unlock();
    window.SODA_AUDIO.playUiClick();
    streak = 0;
    score = 0;
    perfectCount = 0;
    tapCount = 0;
    particles = [];
    popups = [];
    splatter = [];
    redVignette = 0;
    flashAlpha = 0;
    mode = 'playing';

    els.introPanel.classList.add('hidden');
    els.resultPanel.classList.add('hidden');
    els.tapBtn.disabled = false;
    els.openBtn.disabled = false;
    updateHud();
    spawnCan(true);
  }

  // Rendering helpers
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFlavorArt(icon, cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    if (icon === 'lemon' || icon === 'slice') {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
        ctx.stroke();
      }
    } else if (icon === 'grape' || icon === 'berry') {
      const pts = [[-10, -8], [10, -8], [0, -14], [-10, 6], [10, 6], [0, 14], [0, 0]];
      for (const [px, py] of pts) {
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (icon === 'crystal' || icon === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 27 : 12;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (icon === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(6, -26);
      ctx.lineTo(-14, 4);
      ctx.lineTo(2, 4);
      ctx.lineTo(-6, 26);
      ctx.lineTo(15, -6);
      ctx.lineTo(-1, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (icon === 'burst') {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 26 : 14;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (icon === 'wave') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let row = -12; row <= 12; row += 12) {
        ctx.beginPath();
        ctx.moveTo(-24, row);
        ctx.bezierCurveTo(-12, row - 9, 12, row + 9, 24, row);
        ctx.stroke();
      }
    } else {
      // bubble default
      const bs = [[-10, 6, 12], [11, -10, 10], [8, 12, 7], [-12, -12, 6]];
      for (const [bx, by, br] of bs) {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBackground() {
    // Crisp bright soda studio backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bg.addColorStop(0, '#c8f0ff');
    bg.addColorStop(0.56, '#f0fbff');
    bg.addColorStop(0.58, '#d5ecfa');
    bg.addColorStop(1, '#b7dcf2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle radial glow behind the can
    const glow = ctx.createRadialGradient(CAN_CX, CAN_CY - 10, 20, CAN_CX, CAN_CY - 10, 250);
    const zone = getZone(currentPressure);
    if (mode === 'exploding') {
      glow.addColorStop(0, 'rgba(255, 80, 70, 0.34)');
    } else if (mode === 'playing' && zone === 'perfect') {
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.48)');
    } else if (mode === 'playing' && zone === 'safe') {
      glow.addColorStop(0, 'rgba(16, 185, 129, 0.32)');
    } else if (baseline > 52 && mode === 'playing') {
      glow.addColorStop(0, 'rgba(239, 68, 68, 0.22)');
    } else {
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    }
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LOGICAL_W, 470);

    // Floating background bubbles
    for (const b of ambientBubbles) {
      ctx.fillStyle = `rgba(255, 255, 255, ${b.a})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${b.a * 1.4})`;
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tabletop horizon line & highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(0, 412, LOGICAL_W, 6);
    ctx.fillStyle = '#0f3047';
    ctx.globalAlpha = 0.06;
    ctx.fillRect(0, 418, LOGICAL_W, 48);
    ctx.globalAlpha = 1;
  }

  function drawStageHeader() {
    // Flavor badge (left)
    roundRect(28, 22, 234, 52, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 36, 55, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Color swatch dot
    ctx.fillStyle = currentFlavor.bodyB;
    ctx.beginPath();
    ctx.arc(54, 48, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f2940';
    ctx.font = '900 18px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(currentFlavor.name, 76, 40);
    ctx.fillStyle = currentFlavor.isGold ? '#b45309' : '#4b6479';
    ctx.font = '700 12px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(`캔 #${streak + 1} · ${currentFlavor.badge}`, 76, 59);

    // Timer bar (right)
    const timeRemain = Math.max(0, cfg.timeLimit - canTime);
    const ratio = mode === 'playing' ? timeRemain / cfg.timeLimit : 1;
    roundRect(386, 22, 186, 52, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = ratio < 0.28 ? '#dc2626' : 'rgba(16, 36, 55, 0.14)';
    ctx.lineWidth = ratio < 0.28 ? 2.5 : 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4b6479';
    ctx.font = '800 11.5px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText('재폭발까지', 402, 37);

    ctx.textAlign = 'right';
    ctx.fillStyle = ratio < 0.28 ? '#dc2626' : '#0f2940';
    ctx.font = '900 14px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(`${timeRemain.toFixed(1)}s`, 556, 37);

    // Bar track
    roundRect(402, 50, 154, 12, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    if (ratio > 0) {
      roundRect(402, 50, Math.max(8, 154 * ratio), 12, 6);
      ctx.fillStyle = ratio < 0.28 ? '#ef4444' : ratio < 0.55 ? '#f59e0b' : '#0ea5e9';
      ctx.fill();
    }

    // Center transient status pill
    if (statusMessage && (statusTimer > 0 || mode === 'playing')) {
      ctx.save();
      ctx.font = '900 15px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
      const tw = ctx.measureText(statusMessage).width;
      const pw = Math.min(480, tw + 28);
      roundRect(LOGICAL_W / 2 - pw / 2, 84, pw, 30, 15);
      ctx.fillStyle = statusColor;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(statusMessage, LOGICAL_W / 2, 100);
      ctx.restore();
    }
  }

  function drawCan() {
    const jitterAmp = mode === 'playing' ? Math.max(0, (baseline - 34) * 0.085) + (canTime / cfg.timeLimit) * 1.4 : 0;
    const jx = (Math.random() - 0.5) * jitterAmp * 2;
    const jy = (Math.random() - 0.5) * jitterAmp * 1.3;
    const cx = CAN_CX + slideOffset + jx;
    const cy = CAN_CY + canLiftY + jy;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(12, 42, 68, 0.19)';
    ctx.beginPath();
    ctx.ellipse(cx, CAN_CY + CAN_H / 2 + 12, CAN_W * 0.52, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(canRotation);
    ctx.scale(canScaleX, canScaleY);

    // Subtle danger halo when overpressured
    if (mode === 'playing' && baseline > 50) {
      const pulse = 0.5 + Math.sin(performance.now() * 0.014) * 0.5;
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.22 + pulse * 0.35})`;
      ctx.lineWidth = 6 + pulse * 6;
      roundRect(-CAN_W / 2 - 4, -CAN_H / 2 - 2, CAN_W + 8, CAN_H + 4, 28);
      ctx.stroke();
    }

    // Main metallic cylinder gradient
    const g = ctx.createLinearGradient(-CAN_W / 2, 0, CAN_W / 2, 0);
    g.addColorStop(0, currentFlavor.bodyC);
    g.addColorStop(0.22, currentFlavor.bodyA);
    g.addColorStop(0.46, '#ffffff');
    g.addColorStop(0.52, currentFlavor.bodyA);
    g.addColorStop(0.78, currentFlavor.bodyB);
    g.addColorStop(1, currentFlavor.bodyC);

    // Lower rim curve (bulges slightly when pressure is high!)
    const bulge = mode === 'playing' ? Math.max(0, (baseline - 35) * 0.08) : 0;
    roundRect(-CAN_W / 2 - bulge * 0.5, -CAN_H / 2 + 16, CAN_W + bulge, CAN_H - 18, 22);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0f2940';
    ctx.stroke();

    // Aluminum bottom lip
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(0, CAN_H / 2 - 4, CAN_W * 0.44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f2940';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Decorative diagonal label band
    ctx.save();
    roundRect(-CAN_W / 2 + 3, -CAN_H / 2 + 18, CAN_W - 6, CAN_H - 22, 20);
    ctx.clip();

    ctx.fillStyle = currentFlavor.band;
    ctx.beginPath();
    ctx.moveTo(-CAN_W / 2 - 6, -54);
    ctx.lineTo(CAN_W / 2 + 6, -84);
    ctx.lineTo(CAN_W / 2 + 6, 62);
    ctx.lineTo(-CAN_W / 2 - 6, 92);
    ctx.closePath();
    ctx.fill();

    // Flavor icon behind text
    ctx.globalAlpha = 0.28;
    drawFlavorArt(currentFlavor.icon, 52, 4, currentFlavor.accent);
    ctx.globalAlpha = 1;

    // Can branding typography (100% fictional!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = currentFlavor.ink;
    ctx.font = '900 13px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(currentFlavor.sub, 0, -32);

    ctx.font = '900 28px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(currentFlavor.name, 0, 4);

    // Mini pill badge
    roundRect(-42, 28, 84, 24, 12);
    ctx.fillStyle = currentFlavor.ink;
    ctx.fill();
    ctx.fillStyle = currentFlavor.band;
    ctx.font = '900 12px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(currentFlavor.badge, 0, 40.5);

    // Vertical glossy reflection bars
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(-CAN_W / 2 + 24, -CAN_H / 2, 18, CAN_H);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(CAN_W / 2 - 36, -CAN_H / 2, 9, CAN_H);

    // Gold edition shimmer
    if (currentFlavor.isGold) {
      const shX = ((performance.now() * 0.14) % (CAN_W * 2)) - CAN_W;
      const sg = ctx.createLinearGradient(shX - 30, 0, shX + 30, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.5, 'rgba(255,255,255,0.5)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(-CAN_W / 2, -CAN_H / 2, CAN_W, CAN_H);
    }

    // Bottom specs text
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.font = '800 11px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText('355mL · 밈집 음료 연구소', 0, CAN_H / 2 - 26);

    ctx.restore();

    // Top silver rim
    const topY = -CAN_H / 2 + 16;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(0, topY, CAN_W * 0.48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0f2940';
    ctx.stroke();

    // Inner recessed lid
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(0, topY + 1, CAN_W * 0.41, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(0, topY + 3, CAN_W * 0.37, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Opening hole dark slot
    ctx.fillStyle = tabAngle > 0.2 ? '#0f172a' : 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, topY + 7, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Interactive Pull-Tab Ring!
    const zone = getZone(currentPressure);
    ctx.save();
    ctx.translate(0, topY - 1);
    if (tabAngle > 0) {
      ctx.rotate(-tabAngle * 0.9);
      ctx.translate(-12 * tabAngle, -14 * tabAngle);
    }

    // Highlight glow around pull tab when safe/perfect!
    if (mode === 'playing' && (zone === 'safe' || zone === 'perfect')) {
      const p = 0.55 + Math.sin(performance.now() * 0.015) * 0.45;
      ctx.shadowColor = zone === 'perfect' ? '#f59e0b' : '#10b981';
      ctx.shadowBlur = 18 + p * 12;
    }

    roundRect(-16, -24, 32, 26, 10);
    ctx.fillStyle = zone === 'perfect' && mode === 'playing' ? '#fef08a' : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f2940';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Ring cutout
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(0, -13, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f2940';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Condensation droplets
    for (const d of droplets) {
      if (d.flying) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha})`;
      ctx.beginPath();
      ctx.ellipse(d.ox, d.oy, d.r * 0.85, d.r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      ctx.beginPath();
      ctx.arc(d.ox + d.r * 0.2, d.oy + d.r * 0.45, d.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tap ripple ring effect
    if (tapAnim > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${tapAnim * 0.85})`;
      ctx.lineWidth = 4;
      const rx = tapSide * (CAN_W * 0.38);
      const ry = 0;
      ctx.beginPath();
      ctx.arc(rx, ry, 14 + (1 - tapAnim) * 44, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Diegetic tap/pull guidance arrows on can #1 (very brief visual hint, zero text clutter)
    if (mode === 'playing' && streak === 0) {
      const bob = Math.sin(performance.now() * 0.008) * 6;
      const readyToOpen = targetBaseline <= cfg.safeMax + 2;
      ctx.save();
      if (!readyToOpen) {
        // Point to can body for tapping
        const hx = CAN_CX + CAN_W / 2 + 54 + bob;
        const hy = CAN_CY + 14;
        roundRect(hx - 48, hy - 20, 96, 40, 14);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 14px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👈 톡톡!', hx, hy + 1);
      } else {
        // Point to pull tab for opening!
        const hx = CAN_CX + 86 + bob * 0.4;
        const hy = CAN_CY - CAN_H / 2 - 4;
        roundRect(hx - 54, hy - 20, 108, 40, 14);
        ctx.fillStyle = '#059669';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 13.5px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👈 지금 따기!', hx, hy + 1);
      }
      ctx.restore();
    }
  }

  function drawOscilloscope() {
    // Monitor outer casing
    roundRect(OSC_X, OSC_Y, OSC_W, OSC_H, 22);
    ctx.fillStyle = '#0b1929';
    ctx.fill();
    ctx.strokeStyle = rapidTapPenaltyFlash > 0 ? '#ef4444' : '#334e68';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner grid area
    const gx = OSC_X + 14;
    const gy = OSC_Y + 34;
    const gw = OSC_W - 102;
    const gh = OSC_H - 48;

    const valToY = (v) => gy + gh - (Math.max(0, Math.min(100, v)) / 100) * gh;

    ctx.save();
    roundRect(gx, gy, gw, gh, 12);
    ctx.clip();

    // Dark screen base
    ctx.fillStyle = '#08131f';
    ctx.fillRect(gx, gy, gw, gh);

    // Danger top tint
    const dangerTopY = valToY(100);
    const dangerBotY = valToY(currentSafeMax);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.fillRect(gx, dangerTopY, gw, dangerBotY - dangerTopY);

    // Safe green band
    const safeTopY = valToY(currentSafeMax);
    const safeBotY = valToY(currentSafeMin);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
    ctx.fillRect(gx, safeTopY, gw, safeBotY - safeTopY);

    // Perfect golden core
    const perfTopY = valToY(currentPerfectCenter + currentPerfectHalf);
    const perfBotY = valToY(currentPerfectCenter - currentPerfectHalf);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.fillRect(gx, perfTopY, gw, perfBotY - perfTopY);

    // Crisp horizontal gridlines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let v = 20; v <= 80; v += 20) {
      const y = valToY(v);
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }

    // Safe boundary dashed lines
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, safeTopY);
    ctx.lineTo(gx + gw, safeTopY);
    ctx.moveTo(gx, safeBotY);
    ctx.lineTo(gx + gw, safeBotY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Trigger vertical cursor line on the right edge
    const cursorX = gx + gw - 8;
    const cursorY = valToY(currentPressure);
    const traceSpan = cursorX - (gx + 4);

    // Live scrolling waveform trace
    if (waveHistory.length > 1) {
      const stepX = traceSpan / (waveHistory.length - 1);
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const zone = getZone(currentPressure);
      const waveCol = zone === 'perfect' ? '#fde047' : zone === 'safe' ? '#34d399' : '#ff6b6b';
      ctx.strokeStyle = waveCol;
      ctx.shadowColor = waveCol;
      ctx.shadowBlur = 10;

      ctx.beginPath();
      for (let i = 0; i < waveHistory.length; i++) {
        const px = gx + 4 + i * stepX;
        const py = valToY(waveHistory[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cursorX, gy);
    ctx.lineTo(cursorX, gy + gh);
    ctx.stroke();

    // Glowing live dot
    const zone = getZone(currentPressure);
    const dotColor = zone === 'perfect' ? '#fde047' : zone === 'safe' ? '#34d399' : '#ff5252';
    ctx.fillStyle = dotColor;
    ctx.shadowColor = dotColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#08131f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Mini labels inside screen
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 10.5px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillStyle = 'rgba(254, 202, 202, 0.85)';
    ctx.fillText('폭발 위험', gx + 8, Math.max(gy + 12, safeTopY - 12));
    ctx.fillStyle = 'rgba(167, 243, 208, 0.95)';
    ctx.fillText('안전 구간', gx + 8, safeTopY + 12);
    ctx.restore();

    // Monitor Header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 12px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText('실시간 캔 내부 압력 파형', OSC_X + 18, OSC_Y + 18);

    // Right readout column
    const rx = OSC_X + OSC_W - 44;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '800 10px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText('압력', rx, OSC_Y + 56);

    const bar = (1.0 + (currentPressure / 100) * 4.2).toFixed(1);
    ctx.fillStyle = zone === 'perfect' ? '#fde047' : zone === 'safe' ? '#34d399' : '#ff6b6b';
    ctx.font = '900 22px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(`${bar}`, rx, OSC_Y + 86);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 11px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText('BAR', rx, OSC_Y + 106);

    // Zone status pill
    roundRect(rx - 34, OSC_Y + 124, 68, 36, 10);
    ctx.fillStyle = zone === 'perfect' ? '#f59e0b' : zone === 'safe' ? '#10b981' : '#dc2626';
    ctx.fill();
    ctx.fillStyle = zone === 'perfect' ? '#451a03' : '#ffffff';
    ctx.font = '900 14px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    ctx.fillText(zone === 'perfect' ? '완벽!' : zone === 'safe' ? '안전!' : '위험', rx, OSC_Y + 143);
  }

  function drawParticles() {
    // Flying condensation droplets
    for (const d of droplets) {
      if (!d.flying) continue;
      ctx.fillStyle = `rgba(255,255,255,${d.alpha})`;
      ctx.beginPath();
      ctx.arc(CAN_CX + d.ox, CAN_CY + d.oy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Foam & sparks
    for (const p of particles) {
      const t = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 6);
        ctx.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (p.kind === 'blob' ? (1.15 - t * 0.25) : 1), 0, Math.PI * 2);
        ctx.fill();
        if (p.kind === 'blob') {
          ctx.strokeStyle = 'rgba(14,165,233,0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Foam lens splatters during explosion
    for (const s of splatter) {
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.dripLen > 1) {
        roundRect(s.x - s.r * 0.22, s.y, s.r * 0.44, s.dripLen, s.r * 0.22);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(14,165,233,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating score/feedback popups
    for (const pop of popups) {
      const t = Math.max(0, pop.life / pop.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.font = '900 24px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  function step(dt) {
    // Ambient bubbles drift
    for (const b of ambientBubbles) {
      b.y -= b.sp * dt;
      b.x += Math.sin(performance.now() * 0.001 + b.wob) * 8 * dt;
      if (b.y < -20) {
        b.y = LOGICAL_H + 20;
        b.x = Math.random() * LOGICAL_W;
      }
    }

    // Smooth scale/animation decay
    tapAnim = Math.max(0, tapAnim - dt * 4.5);
    rapidTapPenaltyFlash = Math.max(0, rapidTapPenaltyFlash - dt * 2.4);
    canScaleX += (1 - canScaleX) * Math.min(1, dt * 16);
    canScaleY += (1 - canScaleY) * Math.min(1, dt * 16);
    shakeMag = Math.max(0, shakeMag - dt * 28);
    redVignette = Math.max(0, redVignette - dt * 1.4);
    flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
    if (statusTimer > 0) statusTimer -= dt;

    // Slide incoming can
    if (mode === 'playing') {
      slideOffset *= Math.pow(0.002, dt);
      if (Math.abs(slideOffset) < 0.8) slideOffset = 0;

      canTime += dt;
      // Mild pressure creep back up if player waits too long
      targetBaseline = Math.min(84, targetBaseline + cfg.creepRate * dt);
      baseline += (targetBaseline - baseline) * Math.min(1, dt * 10);
      amp += (targetAmp - amp) * Math.min(1, dt * 10);

      updateSafeBounds();
      wavePhase += cfg.waveSpeed * dt;
      currentPressure = evalWave(wavePhase, 0);

      waveHistory.push(currentPressure);
      if (waveHistory.length > 112) waveHistory.shift();

      // Highlight open button when wave is inside safe/perfect zone!
      const zone = getZone(currentPressure);
      els.openBtn.classList.toggle('safe-ready', zone === 'safe');
      els.openBtn.classList.toggle('perfect-ready', zone === 'perfect');

      // Timeout overpressure explosion!
      if (canTime >= cfg.timeLimit) {
        triggerExplosion('시간 초과! 과압 폭발!');
      }
    } else if (mode === 'intro') {
      // Gentle idle live animation behind intro card
      updateSafeBounds();
      wavePhase += 2.2 * dt;
      currentPressure = evalWave(wavePhase, 0);
      waveHistory.push(currentPressure);
      if (waveHistory.length > 112) waveHistory.shift();
    } else if (mode === 'opening') {
      phaseTimer += dt;
      const elapsedMs = performance.now() - phaseStartMs;
      canLiftY *= Math.pow(0.02, dt);
      if (phaseTimer > 0.55 || elapsedMs > 550) {
        slideOffset -= 920 * dt;
      }
      if (phaseTimer >= 1.0 || elapsedMs >= 1000) {
        mode = 'playing';
        spawnCan(false);
      }
      els.openBtn.classList.remove('safe-ready', 'perfect-ready');
    } else if (mode === 'exploding') {
      phaseTimer += dt;
      const elapsedMs = performance.now() - phaseStartMs;
      canLiftY += (0 - canLiftY) * Math.min(1, dt * 5);
      for (const s of splatter) {
        s.dripLen = Math.min(160, s.dripLen + s.dripSpeed * dt);
      }
      if (phaseTimer >= 1.35 || elapsedMs >= 1350) {
        showResult();
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update flying droplets
    for (const d of droplets) {
      if (!d.flying) continue;
      d.vy += 420 * dt;
      d.ox += d.vx * dt;
      d.oy += d.vy * dt;
      d.alpha = Math.max(0, d.alpha - dt * 1.4);
    }

    // Update popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.18, dt);
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function render() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    // Fit 600x720 logical canvas cleanly over matching seamless backdrop
    ctx.clearRect(0, 0, targetW, targetH);

    const scale = Math.min(targetW / LOGICAL_W, targetH / LOGICAL_H);
    const offX = (targetW - LOGICAL_W * scale) / 2;
    const offY = (targetH - LOGICAL_H * scale) / 2;
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    if (shakeMag > 0.3) {
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    drawBackground();
    drawStageHeader();
    drawCan();
    drawOscilloscope();
    drawParticles();

    if (redVignette > 0.01) {
      const vg = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H / 2, 120, LOGICAL_W / 2, LOGICAL_H / 2, 460);
      vg.addColorStop(0, 'rgba(239,68,68,0)');
      vg.addColorStop(1, `rgba(220,38,38,${redVignette * 0.55})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    if (flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    ctx.restore();
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Convert pointer event coordinates to logical 600x720 space
  function getLogicalPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / LOGICAL_W, rect.height / LOGICAL_H);
    const offX = (rect.width - LOGICAL_W * scale) / 2;
    const offY = (rect.height - LOGICAL_H * scale) / 2;
    return {
      x: (ev.clientX - rect.left - offX) / scale,
      y: (ev.clientY - rect.top - offY) / scale
    };
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (mode !== 'playing') return;
    ev.preventDefault();
    const pt = getLogicalPoint(ev);
    // Top pull-tab zone opens the can; anywhere else taps to calm!
    const tabZoneTop = CAN_CY - CAN_H / 2 - 42;
    const tabZoneBottom = CAN_CY - CAN_H / 2 + 54;
    if (pt.y >= tabZoneTop && pt.y <= tabZoneBottom && Math.abs(pt.x - CAN_CX) <= 95) {
      handleOpen();
    } else {
      handleTap();
    }
  });

  els.tapBtn.addEventListener('click', handleTap);
  els.openBtn.addEventListener('click', handleOpen);
  els.startBtn.addEventListener('click', startGame);
  els.retryBtn.addEventListener('click', startGame);

  els.muteBtn.addEventListener('click', () => {
    saved.muted = !saved.muted;
    window.SODA_AUDIO.setMuted(saved.muted);
    saveStats();
    updateHud();
    if (!saved.muted) window.SODA_AUDIO.playUiClick();
  });

  els.saveCertBtn.addEventListener('click', async () => {
    if (!resultInfo) return;
    window.SODA_AUDIO.playUiClick();
    const out = await window.SODA_CARD.downloadCertificate(resultInfo);
    els.saveToast.textContent = `저장 완료: ${out.filename} (${out.width}×${out.height})`;
    els.saveToast.classList.remove('hidden');
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const key = ev.code;
    if (mode === 'intro') {
      if (key === 'Space' || key === 'Enter') {
        ev.preventDefault();
        startGame();
      }
      return;
    }
    if (mode === 'result') {
      if ((key === 'Space' || key === 'Enter') && performance.now() - resultShownAt > 450) {
        ev.preventDefault();
        startGame();
      }
      return;
    }
    if (mode === 'playing') {
      if (key === 'Space' || key === 'Enter') {
        ev.preventDefault();
        handleOpen();
      } else if (key === 'KeyT' || key === 'KeyF' || key === 'KeyZ' || key === 'ArrowDown' || key === 'ShiftLeft' || key === 'ShiftRight') {
        ev.preventDefault();
        handleTap();
      }
    }
  });

  // Prime intro screen waveform
  updateHud();
  waveHistory = [];
  for (let i = 110; i >= 0; i--) {
    waveHistory.push(evalWave(-i * 0.06 * cfg.waveSpeed, 0));
  }
  updateSafeBounds();
  requestAnimationFrame(loop);
})();
