'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const all = sel => [...document.querySelectorAll(sel)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const SAVE_KEY = 'metro.stopmaster.v1';

  // 10 Original Campaign Stages (Fictional Korean Metro Stations, zero real brands)
  const STAGES = [
    { id: 1,  station: '솔바람역',   theme: 'day',    dist: 340, initKmh: 0,  targetSec: 32, maxSec: 40, grade: 0,   rain: false, crowd: false, delay: false, tolCm: 250, desc: '신입 기관사 첫 운행 · 맑은 지상 구간' },
    { id: 2,  station: '능소화역',   theme: 'tunnel', dist: 420, initKmh: 46, targetSec: 29, maxSec: 36, grade: 0,   rain: false, crowd: false, delay: false, tolCm: 220, desc: '지하 터널 고속 진입 구간' },
    { id: 3,  station: '물빛나루역', theme: 'rain',   dist: 460, initKmh: 50, targetSec: 31, maxSec: 39, grade: 0,   rain: true,  crowd: false, delay: false, tolCm: 200, desc: '빗길 강변 고가 · 제동 거리 증가 주의' },
    { id: 4,  station: '단풍고개역', theme: 'sunset', dist: 430, initKmh: 0,  targetSec: 34, maxSec: 42, grade: 24,  rain: false, crowd: false, delay: false, tolCm: 180, desc: '+24‰ 오르막 급구배 · 정지선 전 멈춤 주의' },
    { id: 5,  station: '구름다리역', theme: 'sunset', dist: 500, initKmh: 54, targetSec: 31, maxSec: 38, grade: -24, rain: false, crowd: false, delay: false, tolCm: 170, desc: '-24‰ 내리막 급구배 · 타력에서도 가속!' },
    { id: 6,  station: '은행나무역', theme: 'day',    dist: 520, initKmh: 0,  targetSec: 29, maxSec: 34, grade: 0,   rain: false, crowd: true,  delay: true,  tolCm: 160, desc: '출근 만원 열차 · 8초 지연 만회!' },
    { id: 7,  station: '달빛공원역', theme: 'night',  dist: 520, initKmh: 56, targetSec: 30, maxSec: 37, grade: -18, rain: true,  crowd: false, delay: false, tolCm: 150, desc: '야간 빗길 내리막 · 이른 부드러운 제동 필수' },
    { id: 8,  station: '별내림역',   theme: 'tunnel', dist: 560, initKmh: 60, targetSec: 30, maxSec: 36, grade: -28, rain: false, crowd: true,  delay: false, tolCm: 135, desc: '지하 대심도 -28‰ 급경사 + 만원 열차' },
    { id: 9,  station: '새벽시장역', theme: 'night',  dist: 580, initKmh: 58, targetSec: 30, maxSec: 35, grade: -22, rain: true,  crowd: false, delay: true,  tolCm: 120, desc: '퇴근 폭우 + 지연 만회 + 내리막 복합' },
    { id: 10, station: '하늘마루역', theme: 'rain',   dist: 620, initKmh: 64, targetSec: 31, maxSec: 36, grade: -32, rain: true,  crowd: true,  delay: true,  tolCm: 100, desc: '최종 시험 · 폭우·급구배·만원·지연 만회' }
  ];

  const ENDLESS_STATIONS = [
    '솔바람역', '능소화역', '물빛나루역', '단풍고개역', '구름다리역',
    '은행나무역', '달빛공원역', '별내림역', '새벽시장역', '하늘마루역',
    '은하수역', '꽃가람역', '청솔밭역', '바람언덕역'
  ];

  const NOTCH_INFO = {
    '-5': { label: 'EB · 비상제동', accel: -3.80 },
    '-4': { label: 'B4 · 최대상용', accel: -2.75 },
    '-3': { label: 'B3 · 강제동',   accel: -1.95 },
    '-2': { label: 'B2 · 보통제동', accel: -1.25 },
    '-1': { label: 'B1 · 약제동',   accel: -0.65 },
    '0':  { label: 'N · 타력주행',  accel: 0.00 },
    '1':  { label: 'P1 · 약가속',   accel: 0.75 },
    '2':  { label: 'P2 · 보통가속', accel: 1.35 },
    '3':  { label: 'P3 · 풀가속',   accel: 2.05 }
  };

  const PASSENGER_QUOTES = [
    '앗! 손잡이 놓칠 뻔!',
    '으악, 너무 급정거예요!',
    '커피 쏟을 뻔했잖아요!',
    '어지러워요! 살살 멈춰주세요!'
  ];

  const data = {
    stars: Array(10).fill(0),
    bestErrCm: null,
    bestEndless: 0,
    totalStops: 0,
    muted: false
  };

  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (Array.isArray(raw.stars) && raw.stars.length === 10) data.stars = raw.stars.map(n => clamp(Number(n) || 0, 0, 3));
    if (typeof raw.bestErrCm === 'number' && Number.isFinite(raw.bestErrCm)) data.bestErrCm = raw.bestErrCm;
    if (typeof raw.bestEndless === 'number') data.bestEndless = Math.max(0, Math.floor(raw.bestEndless));
    if (typeof raw.totalStops === 'number') data.totalStops = Math.max(0, Math.floor(raw.totalStops));
    if (typeof raw.muted === 'boolean') data.muted = raw.muted;
  } catch {}

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      $('storageNotice').textContent = '브라우저 저장 공간이 부족해 이번 세션에서만 기록돼요.';
      $('storageNotice').hidden = false;
    }
  }

  const clearedCount = () => data.stars.filter(s => s > 0).length;
  const totalStars = () => data.stars.reduce((a, b) => a + b, 0);
  const nextStageId = () => Math.min(10, clearedCount() + 1);

  // Runtime state
  let screenMode = 'home'; // home | play | paused | stopping | result
  let modalMode = '';
  let run = null;
  let lastResultArgs = null;
  let rafId = 0;
  let homeRafId = 0;
  let lastTs = 0;
  let bannerTimer = 0;
  let toastTimer = 0;
  let doorAnim = 0; // 0 closed -> 1 open

  const cabCanvas = $('cabCanvas');
  const cabCtx = cabCanvas.getContext('2d');
  const homeBg = $('homeBg');
  const homeCtx = homeBg.getContext('2d');
  const modal = $('modal');

  // Raindrop pool
  const raindrops = Array.from({ length: 48 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 0.04 + Math.random() * 0.07,
    spd: 0.9 + Math.random() * 0.8
  }));

  function updateSoundButtons() {
    const m = data.muted;
    window.SubwayAudio.setMuted(m);
    for (const btn of all('.sound-btn')) {
      btn.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="${m ? 'M16 9l5 6M21 9l-5 6' : 'M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13'}"/></svg>`;
    }
  }

  function toggleSound() {
    data.muted = !data.muted;
    updateSoundButtons();
    save();
    if (!data.muted) window.SubwayAudio.notchClick(0);
  }

  function resizeCanvas(canvas) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.floor(rect.width * dpr));
    const h = Math.max(2, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  // Subtle animated home background (metro tunnel lights & rails)
  function drawHomeBg(ts) {
    if (screenMode !== 'home') return;
    const { w, h } = resizeCanvas(homeBg);
    const ctx = homeCtx;
    const t = ts * 0.001;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a1424');
    grad.addColorStop(0.52, '#132642');
    grad.addColorStop(1, '#0b111c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const vx = w * 0.5;
    const vy = h * 0.48;

    // Perspective speed lines & tunnel arches
    for (let i = 0; i < 9; i++) {
      const z = ((i / 9) + (t * 0.28) % (1 / 9));
      const scale = Math.pow(z, 2.2);
      const rx = w * 0.08 + scale * w * 0.65;
      const ry = h * 0.05 + scale * h * 0.58;
      ctx.strokeStyle = `rgba(56, 182, 255, ${0.06 + scale * 0.22})`;
      ctx.lineWidth = Math.max(1, scale * 4);
      ctx.beginPath();
      ctx.ellipse(vx, vy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }

    // Tracks
    ctx.strokeStyle = 'rgba(170, 205, 240, 0.28)';
    ctx.lineWidth = 3;
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.moveTo(vx + side * w * 0.015, vy);
      ctx.lineTo(vx + side * w * 0.28, h);
      ctx.stroke();
    });

    // Ties
    for (let i = 0; i < 16; i++) {
      const p = ((i / 16) + (t * 0.45) % (1 / 16));
      const y = vy + Math.pow(p, 2.3) * (h - vy);
      const spread = w * 0.018 + Math.pow(p, 2.3) * w * 0.30;
      ctx.strokeStyle = `rgba(120, 155, 195, ${0.12 + p * 0.25})`;
      ctx.lineWidth = Math.max(1.5, p * 5);
      ctx.beginPath();
      ctx.moveTo(vx - spread, y);
      ctx.lineTo(vx + spread, y);
      ctx.stroke();
    }

    // Green station signal glow in distance
    const glow = ctx.createRadialGradient(vx, vy, 2, vx, vy, w * 0.14);
    glow.addColorStop(0, 'rgba(38, 217, 140, 0.45)');
    glow.addColorStop(1, 'rgba(38, 217, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(vx - w * 0.14, vy - w * 0.14, w * 0.28, w * 0.28);

    homeRafId = requestAnimationFrame(drawHomeBg);
  }

  function refreshHome() {
    cancelAnimationFrame(rafId);
    window.SubwayAudio.stopLoop();
    closeModal();
    screenMode = 'home';
    $('home').hidden = false;
    $('game').hidden = true;

    const c = clearedCount();
    $('statCleared').textContent = `${c} / 10`;
    $('statBestErr').textContent = data.bestErrCm === null ? '-' : `±${data.bestErrCm}cm`;
    $('statEndless').textContent = `${data.bestEndless}역`;
    $('startLabel').textContent = c === 0 ? '1단계 운행 시작' : c === 10 ? '10단계 마스터 재도전' : `${nextStageId()}단계 운행 시작`;

    cancelAnimationFrame(homeRafId);
    homeRafId = requestAnimationFrame(drawHomeBg);
  }

  function showModal(type, title, bodyHtml, closable = true) {
    modalMode = type;
    $('modalCard').innerHTML =
      `<h2 class="modal-title" id="modalTitle">${title}</h2>` +
      (closable ? '<button class="modal-close" type="button" aria-label="닫기" data-act="close">×</button>' : '') +
      bodyHtml;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }

  function closeModal() {
    if (modal.open) modal.close();
    modalMode = '';
  }

  function showBanner(msg, kind = '', ms = 1800) {
    const el = $('banner');
    el.textContent = msg;
    el.className = kind;
    el.hidden = false;
    clearTimeout(bannerTimer);
    if (ms > 0) bannerTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  function showPassengerToast(msg) {
    const el = $('passengerToast');
    el.textContent = `😵 ${msg}`;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 1400);
  }

  function makeEndlessStage(legIndex) {
    const station = ENDLESS_STATIONS[legIndex % ENDLESS_STATIONS.length];
    const diff = Math.min(1, legIndex / 12);
    const themes = ['day', 'tunnel', 'sunset', 'night', 'rain'];
    const rain = legIndex >= 1 && Math.random() < (0.28 + diff * 0.35);
    const theme = rain ? (Math.random() < 0.45 ? 'night' : 'rain') : themes[legIndex % 4];
    const gradePool = [0, 0, -16, 18, -24, 24, -30];
    const grade = legIndex === 0 ? 0 : gradePool[Math.floor(Math.random() * Math.min(gradePool.length, 3 + legIndex))];
    const crowd = legIndex >= 2 && Math.random() < (0.3 + diff * 0.3);
    const delay = legIndex >= 3 && Math.random() < (0.25 + diff * 0.35);
    const dist = 380 + Math.floor(Math.random() * 220);
    const initKmh = legIndex === 0 ? 0 : 42 + Math.floor(Math.random() * 22);
    const baseSec = Math.round(dist / 17.5 + (initKmh === 0 ? 7 : 2) - (delay ? 2.5 : 0));
    const tolCm = Math.max(95, Math.round(210 - legIndex * 11));
    return {
      id: 0,
      leg: legIndex + 1,
      station,
      theme,
      dist,
      initKmh,
      targetSec: clamp(baseSec, 24, 35),
      maxSec: clamp(baseSec + 6, 30, 41),
      grade,
      rain,
      crowd,
      delay,
      tolCm,
      desc: `무한 순환선 ${legIndex + 1}번째 정차역`
    };
  }

  function startRun(stageId, endlessLeg = 0, endlessStreak = 0, endlessErrSum = 0) {
    cancelAnimationFrame(homeRafId);
    cancelAnimationFrame(rafId);
    closeModal();

    const isEndless = stageId === 0;
    const cfg = isEndless ? makeEndlessStage(endlessLeg) : STAGES[clamp(stageId, 1, 10) - 1];
    if (!isEndless && stageId > nextStageId()) return refreshHome();

    run = {
      isEndless,
      cfg,
      leg: endlessLeg,
      streak: endlessStreak,
      errSum: endlessErrSum,
      dist: cfg.dist,        // remaining meters to 0cm stop line (negative = overrun)
      traveled: 0,
      speedMs: cfg.initKmh / 3.6,
      notch: 0,
      prevAccel: 0,
      elapsed: 0,
      comfort: 100,
      stopHold: 0,
      shake: 0,
      wiperPhase: 0,
      warnCooldown: 0,
      shortStopHinted: false,
      arrivedChimePlayed: false,
      finalizing: false,
      failReason: ''
    };

    doorAnim = 0;
    screenMode = 'play';
    $('home').hidden = true;
    $('game').hidden = false;
    $('banner').hidden = true;
    $('passengerToast').hidden = true;

    // HUD setup
    const stageTag = $('hudStage');
    stageTag.textContent = isEndless ? `무한 ${endlessLeg + 1}역` : `${cfg.id}단계`;
    stageTag.className = isEndless ? 'stage-tag endless' : 'stage-tag';
    $('hudStation').textContent = cfg.station;

    const badges = [];
    if (cfg.rain) badges.push('<span class="cond-badge cond-rain">🌧 우천 미끄럼</span>');
    if (cfg.grade !== 0) badges.push(`<span class="cond-badge cond-grade">${cfg.grade > 0 ? '▲ 오르막' : '▼ 내리막'} ${cfg.grade > 0 ? '+' : ''}${cfg.grade}‰</span>`);
    if (cfg.crowd) badges.push('<span class="cond-badge cond-crowd">👥 만원 열차</span>');
    if (cfg.delay) badges.push('<span class="cond-badge cond-delay">⏱ 지연 만회</span>');
    if (!badges.length) badges.push('<span class="cond-badge" style="background:rgba(38,217,140,.14);color:#7ef5c0;border-color:rgba(38,217,140,.35)">☀ 쾌적 정상 운행</span>');
    $('hudConditions').innerHTML = badges.join('');

    $('ledText').textContent = `이번 역은 ${cfg.station}입니다 · 허용 오차 ±${cfg.tolCm}cm · ${cfg.desc}`;

    setNotch(cfg.initKmh === 0 ? 2 : 0, false);
    window.SubwayAudio.resetTrack();
    window.SubwayAudio.departureBell();
    showBanner(`${cfg.station} 행 출발! 0cm 정지선에 정차하세요`, 'good', 1700);

    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function setNotch(n, playSound = true) {
    if (!run || (screenMode !== 'play')) return;
    const next = clamp(Math.round(n), -5, 3);
    if (next === run.notch && playSound) return;

    const delta = Math.abs(next - run.notch);
    run.notch = next;

    // Sudden slam into EB or large brake jump while moving causes passenger jolt
    if (playSound && run.speedMs > 3.5) {
      if (next === -5) {
        applyJolt(run.cfg.crowd ? 22 : 15, '비상제동! 승객들이 휘청거려요!');
      } else if (next <= -4 && delta >= 3) {
        applyJolt(run.cfg.crowd ? 10 : 6, PASSENGER_QUOTES[Math.floor(Math.random() * PASSENGER_QUOTES.length)]);
      }
    }

    $('valNotch').textContent = NOTCH_INFO[String(next)].label;
    for (const btn of all('#notchRail .notch')) {
      const isAct = Number(btn.dataset.notch) === next;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', String(isAct));
    }
    if (playSound) window.SubwayAudio.notchClick(next);
  }

  function applyJolt(dmg, msg) {
    if (!run) return;
    run.comfort = clamp(run.comfort - dmg, 0, 100);
    run.shake = Math.min(14, run.shake + 6 + dmg * 0.25);
    if (run.warnCooldown <= 0) {
      run.warnCooldown = 1.1;
      window.SubwayAudio.joltWarning();
      showPassengerToast(msg);
    }
  }

  function stepPhysics(dt) {
    const cfg = run.cfg;
    run.elapsed += dt;
    run.warnCooldown = Math.max(0, run.warnCooldown - dt);
    run.shake = Math.max(0, run.shake - dt * 28);
    if (cfg.rain) run.wiperPhase += dt * 3.4;

    const nInfo = NOTCH_INFO[String(run.notch)];
    const massFactor = cfg.crowd ? 0.87 : 1.0; // heavier train responds slightly slower
    const wetBrakeFactor = (cfg.rain && run.notch < 0) ? 0.68 : 1.0;

    let cmdAccel = nInfo.accel * massFactor * wetBrakeFactor;

    // Top speed cap around 88 km/h (24.4 m/s)
    if (cmdAccel > 0 && run.speedMs > 24.4) cmdAccel = 0;

    // Gravity component from grade (‰): positive grade = uphill slows train, negative = downhill accelerates
    const gradeAccel = -9.81 * (cfg.grade / 1000) * 1.45;

    // Rolling + aerodynamic drag
    const drag = run.speedMs > 0.01 ? -(0.028 + 0.00075 * run.speedMs * run.speedMs) : 0;

    let netAccel = cmdAccel + gradeAccel + drag;

    // Prevent backward rolling when stopped and braking or neutral on small grade
    if (run.speedMs <= 0.02 && run.notch <= 0) {
      if (netAccel < 0) netAccel = 0;
      if (run.notch < 0) {
        // Holding brakes prevents downhill creep from standstill
        netAccel = 0;
        run.speedMs = 0;
      }
    }

    // Comfort drain from sustained harsh braking / jerk
    const actualDecel = Math.max(0, -netAccel);
    const crowdMult = cfg.crowd ? 1.45 : 1.0;
    if (run.speedMs > 0.5) {
      if (run.notch === -5) {
        run.comfort -= 24 * crowdMult * dt;
        run.shake = Math.max(run.shake, 4.5);
      } else if (run.notch === -4 && actualDecel > 2.1) {
        run.comfort -= 10.5 * crowdMult * dt;
      } else if (run.notch === -3 && run.speedMs < 3.5) {
        // Braking hard right as train halts causes classic subway lurch
        run.comfort -= 9 * crowdMult * dt;
      }
      // Subtle comfort recovery during smooth coasting/gentle driving
      if (run.notch >= -2 && run.notch <= 2 && run.comfort < 100) {
        run.comfort = Math.min(100, run.comfort + 1.2 * dt);
      }
    }

    // Check harsh final halt shock
    const prevSpeed = run.speedMs;
    run.speedMs = Math.max(0, run.speedMs + netAccel * dt);

    if (prevSpeed > 0.6 && run.speedMs === 0 && run.notch <= -3) {
      const shock = run.notch === -5 ? 20 : run.notch === -4 ? 14 : 7;
      applyJolt(shock * crowdMult, '정차 직전엔 B1~B2로 부드럽게 풀어주세요!');
    }

    run.comfort = clamp(run.comfort, 0, 100);
    run.prevAccel = netAccel;

    const moved = ((prevSpeed + run.speedMs) * 0.5) * dt;
    run.dist -= moved;
    run.traveled += moved;

    // Arrival chime when entering station platform (< 95m)
    if (!run.arrivedChimePlayed && run.dist <= 95) {
      run.arrivedChimePlayed = true;
      window.SubwayAudio.arrivalChime();
      $('ledText').textContent = `잠시 후 ${cfg.station}에 정차합니다 · 0cm 정지선에 맞춰주세요!`;
    }

    // Failure checks
    if (run.comfort <= 0.1) {
      return finishRun(false, '승객 멀미 발생! 급정거를 줄이고 B1~B2로 부드럽게 감속하세요.');
    }
    if (run.elapsed >= cfg.maxSec) {
      return finishRun(false, '운행 시간 초과! 지연이 너무 커져 운행이 중단됐어요.');
    }
    if (run.dist < -15.0) {
      return finishRun(false, '정지선 대폭 초과(오버런)! 더 일찍 제동을 시작하세요.');
    }

    // Stop detection
    if (run.speedMs <= 0.04 && run.notch <= 0) {
      run.stopHold += dt;
      if (run.dist > 15.0) {
        if (!run.shortStopHinted && run.stopHold > 0.45) {
          run.shortStopHinted = true;
          showBanner('정지선 전이에요! P1으로 조금 더 앞으로 진입하세요', '', 2000);
        }
      } else if (run.stopHold >= 0.42) {
        // Stopped inside station stop-evaluation zone (-15m ~ +15m)
        return evaluateStop();
      }
    } else {
      run.stopHold = 0;
      if (run.dist <= 15) run.shortStopHinted = false;
    }

    window.SubwayAudio.updateDrive(run.speedMs * 3.6, run.notch, run.traveled);
  }

  function evaluateStop() {
    const cfg = run.cfg;
    const errCm = Math.round(Math.abs(run.dist) * 100);
    const signedCm = Math.round(run.dist * 100); // + short, - overrun
    const comfort = Math.round(run.comfort);
    const delaySec = Math.max(0, +(run.elapsed - cfg.targetSec).toFixed(1));

    const passed = errCm <= cfg.tolCm && comfort >= 40;
    if (!passed) {
      const reason = errCm > cfg.tolCm
        ? `정위치 오차 ${signedCm >= 0 ? '+' : ''}${signedCm}cm (허용 ±${cfg.tolCm}cm 초과)`
        : `승객 승차감 ${comfort}% (합격 기준 40% 미만)`;
      return finishRun(false, reason, { errCm, signedCm, comfort, delaySec });
    }

    let stars = 1;
    if (errCm <= 35 && comfort >= 80 && delaySec <= 0) stars = 3;
    else if (errCm <= Math.min(95, cfg.tolCm * 0.6) && comfort >= 60) stars = 2;

    finishRun(true, '', { errCm, signedCm, comfort, delaySec, stars });
  }

  function finishRun(ok, failReason, metrics = null) {
    screenMode = 'stopping';
    window.SubwayAudio.stopLoop();

    const cfg = run.cfg;
    const errCm = metrics ? metrics.errCm : Math.round(Math.abs(run.dist) * 100);
    const signedCm = metrics ? metrics.signedCm : Math.round(run.dist * 100);
    const comfort = metrics ? metrics.comfort : Math.round(run.comfort);
    const delaySec = metrics ? metrics.delaySec : Math.max(0, +(run.elapsed - cfg.targetSec).toFixed(1));
    const stars = metrics?.stars || 0;

    if (ok) {
      window.SubwayAudio.doorOpen();
      data.totalStops++;
      if (data.bestErrCm === null || errCm < data.bestErrCm) data.bestErrCm = errCm;
      if (!run.isEndless) {
        data.stars[cfg.id - 1] = Math.max(data.stars[cfg.id - 1], stars);
      } else {
        run.streak++;
        run.errSum += errCm;
        data.bestEndless = Math.max(data.bestEndless, run.streak);
      }
      save();
      showBanner(`정위치 정차 성공! 오차 ${errCm}cm · 스크린도어 열림`, 'good', 1600);
    } else {
      window.SubwayAudio.failBuzz();
      showBanner('운행 실패 · 즉시 재도전할 수 있어요', 'bad', 1600);
    }

    // Play brief door-opening animation before showing result dialog
    const startAnim = performance.now();
    const waitMs = ok ? 950 : 650;

    function animFinish(now) {
      const p = clamp((now - startAnim) / waitMs, 0, 1);
      doorAnim = ok ? p : 0;
      renderCab();
      if (p < 1) {
        rafId = requestAnimationFrame(animFinish);
      } else {
        screenMode = 'result';
        lastResultArgs = [ok, failReason, { errCm, signedCm, comfort, delaySec, stars }];
        showResultModal(ok, failReason, { errCm, signedCm, comfort, delaySec, stars });
      }
    }
    rafId = requestAnimationFrame(animFinish);
  }

  function rankLabel(errCm, ok) {
    if (!ok) return '정차 실패';
    if (errCm <= 5) return '신의 손 0cm 칼정차!';
    if (errCm <= 20) return '스크린도어 완벽 맞춤 장인';
    if (errCm <= 50) return '베테랑 정시 기관사';
    if (errCm <= 120) return '안정적인 쾌적 정차';
    return '아슬아슬 문열림 정차';
  }

  function showResultModal(ok, failReason, m) {
    const cfg = run.cfg;
    const signTxt = m.signedCm === 0 ? '0cm (완벽!)' : `${m.signedCm > 0 ? '앞으로 ' : '초과 '}${m.errCm}cm`;
    const timeTxt = `${run.elapsed.toFixed(1)}s ${m.delaySec > 0 ? `(+${m.delaySec}s 지연)` : '(정시)'}`;

    if (run.isEndless) {
      if (ok) {
        const avgErr = Math.round(run.errSum / run.streak);
        showModal('result', `${cfg.station} 정차 성공!`, `
          <div class="result-hero">
            <div class="result-stars">${'★'.repeat(m.stars)}${'☆'.repeat(3 - m.stars)}</div>
            <div class="result-rank">${rankLabel(m.errCm, true)}</div>
            <p class="modal-desc" style="margin-top:6px">무한 순환선 <strong>${run.streak}역 연속</strong> 정차! (최고 ${data.bestEndless}역)</p>
          </div>
          <div class="result-grid">
            <div class="r-item"><span>정차 오차</span><strong>${signTxt}</strong></div>
            <div class="r-item"><span>승객 승차감</span><strong>${m.comfort}%</strong></div>
            <div class="r-item"><span>도착 시간</span><strong>${timeTxt}</strong></div>
            <div class="r-item"><span>평균 오차</span><strong>±${avgErr}cm</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn primary" type="button" data-act="endlessNext">다음 순환역 출발 (${run.leg + 2}번째 역)</button>
            <div class="modal-row">
              <button class="btn secondary" type="button" data-act="home">첫 화면</button>
              <button class="btn accent" type="button" data-act="cert">면허증 발급</button>
            </div>
          </div>
        `, false);
      } else {
        showModal('result', '무한 순환선 운행 종료', `
          <div class="result-hero">
            <div class="result-rank fail">${failReason}</div>
            <p class="modal-desc" style="margin-top:8px">이번 기록 <strong>${run.streak}역 연속</strong> · 역대 최고 <strong>${data.bestEndless}역</strong></p>
          </div>
          <div class="result-grid">
            <div class="r-item"><span>마지막 역</span><strong>${cfg.station}</strong></div>
            <div class="r-item"><span>정차 오차</span><strong>${signTxt}</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn primary" type="button" data-act="endlessRestart">무한 순환선 다시 도전</button>
            <div class="modal-row">
              <button class="btn secondary" type="button" data-act="home">첫 화면</button>
              <button class="btn accent" type="button" data-act="cert">면허증 발급</button>
            </div>
          </div>
        `, false);
      }
      return;
    }

    // Campaign Stage Result
    const title = ok
      ? (cfg.id === 10 ? '전 노선 마스터 완주!' : `${cfg.id}단계 · ${cfg.station} 정차 성공!`)
      : `${cfg.id}단계 · ${cfg.station} 정차 실패`;
    const sub = ok
      ? (cfg.id === 10 ? '10개 노선을 모두 정복했습니다! 베스트 기관사 면허증을 저장해 보세요.' : `${cfg.id + 1}단계 · ${STAGES[cfg.id].station} 노선이 해금됐어요!`)
      : failReason;

    const primaryBtn = ok
      ? (cfg.id < 10
        ? `<button class="btn primary" type="button" data-act="next">다음 노선 (${cfg.id + 1}단계 · ${STAGES[cfg.id].station})</button>`
        : '<button class="btn primary" type="button" data-act="endlessRestart">∞ 무한 순환선 도전</button>')
      : '<button class="btn primary" type="button" data-act="retry">이 노선 즉시 재도전</button>';

    showModal('result', title, `
      <div class="result-hero">
        ${ok ? `<div class="result-stars">${'★'.repeat(m.stars)}${'☆'.repeat(3 - m.stars)}</div>` : ''}
        <div class="result-rank ${ok ? '' : 'fail'}">${rankLabel(m.errCm, ok)}</div>
        <p class="modal-desc" style="margin-top:6px">${sub}</p>
      </div>
      <div class="result-grid">
        <div class="r-item"><span>정차 오차</span><strong>${signTxt}</strong></div>
        <div class="r-item"><span>승객 승차감</span><strong>${m.comfort}%</strong></div>
        <div class="r-item"><span>도착 시간</span><strong>${timeTxt}</strong></div>
        <div class="r-item"><span>허용 기준</span><strong>±${cfg.tolCm}cm</strong></div>
      </div>
      <div class="modal-actions">
        ${primaryBtn}
        ${ok ? '<button class="btn secondary" type="button" data-act="retry">별점 갱신 재도전</button>' : ''}
        <div class="modal-row">
          <button class="btn secondary" type="button" data-act="home">첫 화면</button>
          <button class="btn accent" type="button" data-act="cert">면허증 발급</button>
        </div>
      </div>
    `, false);
  }

  function updateHud() {
    const cfg = run.cfg;
    const kmh = run.speedMs * 3.6;
    $('valSpeed').textContent = kmh.toFixed(1);
    $('barSpeed').style.width = `${clamp((kmh / 88) * 100, 0, 100)}%`;

    if (Math.abs(run.dist) < 10) {
      const cm = Math.round(run.dist * 100);
      $('valDist').textContent = (cm > 0 ? '+' : '') + cm;
      $('unitDist').textContent = 'cm';
      $('valDist').style.color = Math.abs(cm) <= 35 ? '#26d98c' : Math.abs(cm) <= cfg.tolCm ? '#ffb52e' : '#ff4757';
    } else {
      $('valDist').textContent = run.dist.toFixed(1);
      $('unitDist').textContent = 'm';
      $('valDist').style.color = '';
    }

    const leftTarget = cfg.targetSec - run.elapsed;
    const timeEl = $('valTime');
    if (leftTarget >= 0) {
      timeEl.textContent = `${leftTarget.toFixed(1)}s`;
      timeEl.className = '';
    } else {
      timeEl.textContent = `지연 +${Math.abs(leftTarget).toFixed(1)}s`;
      timeEl.className = 'late';
    }

    $('valGrade').textContent = cfg.grade === 0 ? '0‰ 평지' : `${cfg.grade > 0 ? '+' : ''}${cfg.grade}‰ ${cfg.grade > 0 ? '▲' : '▼'}`;

    const c = Math.round(run.comfort);
    $('valComfort').textContent = `${c}%`;
    $('barComfort').style.width = `${c}%`;
    $('barComfort').style.background = c >= 70 ? '#26d98c' : c >= 40 ? '#ffb52e' : '#ff4757';
    $('faceComfort').textContent = c >= 75 ? '😊' : c >= 45 ? '😬' : '😵';
  }

  // First-person 3D-projected cab view renderer
  function renderCab() {
    const { w, h, dpr } = resizeCanvas(cabCanvas);
    const ctx = cabCtx;
    const cfg = run.cfg;

    ctx.save();
    if (run.shake > 0.2) {
      const sx = (Math.random() - 0.5) * run.shake * dpr;
      const sy = (Math.random() - 0.5) * run.shake * dpr;
      ctx.translate(sx, sy);
    }

    const vx = w * 0.5;
    const vy = h * 0.44;

    // 1. Sky / Tunnel backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, vy);
    if (cfg.theme === 'day') {
      sky.addColorStop(0, '#1e6ec4');
      sky.addColorStop(1, '#7fc8f8');
    } else if (cfg.theme === 'sunset') {
      sky.addColorStop(0, '#362759');
      sky.addColorStop(0.55, '#b84b5c');
      sky.addColorStop(1, '#f7a454');
    } else if (cfg.theme === 'night') {
      sky.addColorStop(0, '#070d1a');
      sky.addColorStop(1, '#182847');
    } else if (cfg.theme === 'rain') {
      sky.addColorStop(0, '#223142');
      sky.addColorStop(1, '#4c6278');
    } else {
      // tunnel
      sky.addColorStop(0, '#070a10');
      sky.addColorStop(1, '#121926');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, vy + 2);

    // Distant city skyline for outdoor themes
    if (cfg.theme !== 'tunnel') {
      ctx.fillStyle = cfg.theme === 'night' ? '#0c1526' : cfg.theme === 'sunset' ? '#3d2846' : cfg.theme === 'rain' ? '#2c3d4f' : '#4a7ba6';
      const bCount = 14;
      for (let i = 0; i < bCount; i++) {
        const bx = (i / bCount) * w;
        const bw = w / bCount + 2;
        const bh = h * (0.08 + ((i * 37) % 10) * 0.015);
        ctx.fillRect(bx, vy - bh, bw, bh);
        if (cfg.theme === 'night' || cfg.theme === 'sunset') {
          ctx.fillStyle = 'rgba(255, 224, 130, 0.45)';
          for (let wy = vy - bh + 8 * dpr; wy < vy - 6 * dpr; wy += 12 * dpr) {
            for (let wx = bx + 6 * dpr; wx < bx + bw - 8 * dpr; wx += 10 * dpr) {
              if ((Math.floor(wx + wy + i) % 3) !== 0) ctx.fillRect(wx, wy, 4 * dpr, 5 * dpr);
            }
          }
          ctx.fillStyle = cfg.theme === 'night' ? '#0c1526' : '#3d2846';
        }
      }
    }

    // 2. Ground / Trackbed
    const ground = ctx.createLinearGradient(0, vy, 0, h);
    if (cfg.theme === 'tunnel') {
      ground.addColorStop(0, '#101620');
      ground.addColorStop(1, '#1f2837');
    } else {
      ground.addColorStop(0, '#2a3442');
      ground.addColorStop(1, '#171f2b');
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0, vy, w, h - vy);

    // Perspective projection helper: zMeters from camera (camera at 0, horizon at 180m)
    const proj = z => {
      const depth = Math.max(0.6, z);
      const scale = 14 / (depth + 12);
      return {
        scale,
        y: vy + (h - vy) * scale
      };
    };

    // 3. Tunnel arches OR outdoor catenary poles
    const spacing = cfg.theme === 'tunnel' ? 14 : 26;
    const firstZ = spacing - (run.traveled % spacing);
    for (let z = 140; z >= 1; z -= spacing) {
      const zPos = Math.floor(z / spacing) * spacing + firstZ;
      if (zPos <= 1.2 || zPos > 155) continue;
      const p = proj(zPos);
      if (cfg.theme === 'tunnel') {
        const rx = w * 0.62 * p.scale + w * 0.06;
        const ry = h * 0.52 * p.scale + h * 0.04;
        ctx.strokeStyle = `rgba(110, 140, 180, ${0.12 + p.scale * 0.35})`;
        ctx.lineWidth = Math.max(1.5, 8 * p.scale * dpr);
        ctx.beginPath();
        ctx.ellipse(vx, vy + ry * 0.12, rx, ry, 0, Math.PI, 0);
        ctx.stroke();

        // Warm tunnel ceiling light
        ctx.fillStyle = `rgba(255, 224, 150, ${0.25 + p.scale * 0.55})`;
        ctx.fillRect(vx - 10 * p.scale * dpr, vy - ry * 0.85, 20 * p.scale * dpr, 4 * p.scale * dpr);
      } else {
        // Viaduct catenary mast
        const xOff = w * 0.44 * p.scale + w * 0.04;
        const poleH = h * 0.56 * p.scale;
        ctx.strokeStyle = `rgba(155, 180, 210, ${0.25 + p.scale * 0.55})`;
        ctx.lineWidth = Math.max(1, 5 * p.scale * dpr);
        ctx.beginPath();
        ctx.moveTo(vx - xOff, p.y);
        ctx.lineTo(vx - xOff, p.y - poleH);
        ctx.lineTo(vx + xOff, p.y - poleH);
        ctx.lineTo(vx + xOff, p.y);
        ctx.stroke();
      }
    }

    // 4. Ties & Twin Steel Rails
    const tieSpacing = 2.6;
    const tieOff = tieSpacing - (run.traveled % tieSpacing);
    for (let i = 34; i >= 0; i--) {
      const z = i * tieSpacing + tieOff;
      if (z < 1) continue;
      const p = proj(z);
      const halfW = w * 0.28 * p.scale + w * 0.008;
      ctx.strokeStyle = `rgba(120, 138, 162, ${0.18 + p.scale * 0.5})`;
      ctx.lineWidth = Math.max(1, 5 * p.scale * dpr);
      ctx.beginPath();
      ctx.moveTo(vx - halfW, p.y);
      ctx.lineTo(vx + halfW, p.y);
      ctx.stroke();
    }

    // Rails
    [-1, 1].forEach(side => {
      ctx.strokeStyle = cfg.rain ? '#84c5f4' : '#c9d7ea';
      ctx.lineWidth = Math.max(2, 3.5 * dpr);
      ctx.beginPath();
      ctx.moveTo(vx + side * w * 0.014, vy);
      ctx.lineTo(vx + side * w * 0.24, h);
      ctx.stroke();
    });

    // Overhead catenary wire
    ctx.strokeStyle = 'rgba(200, 220, 245, 0.35)';
    ctx.lineWidth = Math.max(1, 1.5 * dpr);
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx, vy - h * 0.04);
    ctx.stroke();

    // 5. Distance marker signs along left trackside (300m, 200m, 100m, 50m, 20m)
    const markers = [500, 400, 300, 200, 150, 100, 50, 25];
    for (const m of markers) {
      const z = run.dist - m;
      if (z > 1.5 && z < 130) {
        const p = proj(z);
        const sx = vx - (w * 0.34 * p.scale + w * 0.03);
        const bw = Math.max(22, 64 * p.scale * dpr);
        const bh = Math.max(12, 30 * p.scale * dpr);
        ctx.fillStyle = m <= 50 ? '#ff4757' : '#ffb52e';
        ctx.fillRect(sx - bw * 0.5, p.y - bh * 1.8, bw, bh);
        ctx.fillStyle = m <= 50 ? '#fff' : '#111827';
        ctx.font = `900 ${Math.max(8, Math.round(14 * p.scale * dpr))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${m}m`, sx, p.y - bh * 1.3);
      }
    }

    // 6. Station Platform & Screen Doors (PSD) on the RIGHT side when approaching!
    // Platform spans from dist = +110m down to dist = -25m
    const platNearZ = Math.max(0.8, run.dist - 110);
    const platFarZ = Math.min(160, run.dist + 22);
    if (platFarZ > 1.2 && platNearZ < 150) {
      const zStart = Math.max(0.8, run.dist - 110);
      const zEnd = Math.min(155, run.dist + 18);
      if (zEnd > zStart) {
        const pNear = proj(zStart);
        const pFar = proj(zEnd);

        const edgeX = p => vx + w * 0.25 * p.scale + w * 0.025;
        const deckY = p => p.y - h * 0.06 * p.scale;

        // Platform floor slab
        ctx.fillStyle = '#d7dfe9';
        ctx.beginPath();
        ctx.moveTo(edgeX(pFar), deckY(pFar));
        ctx.lineTo(w, deckY(pFar));
        ctx.lineTo(w, deckY(pNear));
        ctx.lineTo(edgeX(pNear), deckY(pNear));
        ctx.closePath();
        ctx.fill();

        // Yellow safety tactile strip
        ctx.strokeStyle = '#ffcb38';
        ctx.lineWidth = Math.max(2, 7 * pNear.scale * dpr);
        ctx.beginPath();
        ctx.moveTo(edgeX(pFar) + 4 * pFar.scale * dpr, deckY(pFar));
        ctx.lineTo(edgeX(pNear) + 12 * pNear.scale * dpr, deckY(pNear));
        ctx.stroke();

        // Screen Door (PSD) wall panels along platform
        const doorSpacing = 12;
        for (let off = -12; off <= 108; off += doorSpacing) {
          const z1 = run.dist - off;
          const z2 = run.dist - (off - 9);
          if (z1 <= 1.0 || z2 >= 150) continue;
          const pa = proj(Math.max(1.0, z1));
          const pb = proj(Math.min(150, z2));
          const x1 = edgeX(pa), y1 = deckY(pa), h1 = h * 0.42 * pa.scale;
          const x2 = edgeX(pb), y2 = deckY(pb), h2 = h * 0.42 * pb.scale;

          // Glass PSD body (slides open when doorAnim > 0!)
          const slide = doorAnim * 0.42;
          const gx1 = x1 + (x2 - x1) * slide;
          const gy1 = y1 + (y2 - y1) * slide;

          ctx.fillStyle = 'rgba(150, 215, 255, 0.32)';
          ctx.beginPath();
          ctx.moveTo(gx1, gy1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x2, y2 - h2);
          ctx.lineTo(gx1, gy1 - h1 * (1 - slide) - h2 * slide);
          ctx.closePath();
          ctx.fill();

          // Emerald Metro Line stripe across PSD
          ctx.strokeStyle = '#26d98c';
          ctx.lineWidth = Math.max(2, 6 * pa.scale * dpr);
          ctx.beginPath();
          ctx.moveTo(x1, y1 - h1 * 0.45);
          ctx.lineTo(x2, y2 - h2 * 0.45);
          ctx.stroke();

          // Door frame post
          ctx.strokeStyle = '#334863';
          ctx.lineWidth = Math.max(1, 3 * pa.scale * dpr);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1, y1 - h1);
          ctx.stroke();
        }

        // Station signboard hanging above platform near 0m stop zone
        const signZ = run.dist + 6;
        if (signZ > 2 && signZ < 120) {
          const ps = proj(signZ);
          const sx = edgeX(ps) + w * 0.16 * ps.scale;
          const sy = deckY(ps) - h * 0.48 * ps.scale;
          const sw = Math.max(54, 175 * ps.scale * dpr);
          const sh = Math.max(20, 48 * ps.scale * dpr);
          ctx.fillStyle = '#0f2933';
          ctx.strokeStyle = '#26d98c';
          ctx.lineWidth = Math.max(1.5, 3 * ps.scale * dpr);
          ctx.fillRect(sx - sw * 0.5, sy - sh * 0.5, sw, sh);
          ctx.strokeRect(sx - sw * 0.5, sy - sh * 0.5, sw, sh);
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.max(10, Math.round(18 * ps.scale * dpr))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cfg.station, sx, sy);
        }
      }
    }

    // 7. STOP 0m Target Line & Illuminated Stop Pole right at z = run.dist!
    if (run.dist > 0.6 && run.dist < 135) {
      const ps = proj(run.dist);
      const trackHalf = w * 0.25 * ps.scale + w * 0.02;

      // Glowing red/emerald stop laser across track
      const nearOk = Math.abs(run.dist) <= cfg.tolCm / 100;
      ctx.strokeStyle = nearOk ? '#26d98c' : '#ff4757';
      ctx.lineWidth = Math.max(2, 6 * ps.scale * dpr);
      ctx.beginPath();
      ctx.moveTo(vx - trackHalf, ps.y);
      ctx.lineTo(vx + trackHalf * 1.4, ps.y);
      ctx.stroke();

      // Prominent STOP 0m board on right side
      const poleX = vx + trackHalf * 1.12;
      const poleH = h * 0.34 * ps.scale;
      ctx.strokeStyle = '#e2ebf8';
      ctx.lineWidth = Math.max(2, 4 * ps.scale * dpr);
      ctx.beginPath();
      ctx.moveTo(poleX, ps.y);
      ctx.lineTo(poleX, ps.y - poleH);
      ctx.stroke();

      const bw = Math.max(30, 82 * ps.scale * dpr);
      const bh = Math.max(16, 40 * ps.scale * dpr);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(poleX - bw * 0.5, ps.y - poleH - bh * 0.6, bw, bh);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, 2 * ps.scale * dpr);
      ctx.strokeRect(poleX - bw * 0.5, ps.y - poleH - bh * 0.6, bw, bh);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(9, Math.round(15 * ps.scale * dpr))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('STOP 0m', poleX, ps.y - poleH - bh * 0.1);
    }

    // 8. Rain streaks & sweeping windshield wiper
    if (cfg.rain) {
      ctx.strokeStyle = 'rgba(185, 224, 255, 0.45)';
      ctx.lineWidth = Math.max(1, 1.4 * dpr);
      const speedBoost = 1 + run.speedMs * 0.08;
      for (const r of raindrops) {
        r.y += 0.018 * r.spd * speedBoost;
        r.x -= 0.004 * r.spd;
        if (r.y > 1.1) { r.y = -0.1; r.x = Math.random(); }
        if (r.x < -0.05) r.x = 1.05;
        ctx.beginPath();
        ctx.moveTo(r.x * w, r.y * h);
        ctx.lineTo((r.x - 0.012) * w, (r.y + r.len) * h);
        ctx.stroke();
      }
      // Wiper arm
      const angle = -Math.PI * 0.5 + Math.sin(run.wiperPhase) * 0.68;
      const pivX = w * 0.5;
      const pivY = h * 1.02;
      const wLen = h * 0.72;
      ctx.strokeStyle = 'rgba(18, 24, 34, 0.85)';
      ctx.lineWidth = 5 * dpr;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pivX, pivY);
      ctx.lineTo(pivX + Math.cos(angle) * wLen, pivY + Math.sin(angle) * wLen);
      ctx.stroke();
    }

    // 9. Precision Alignment Guide Bar (appears within 35m of 0cm stop line!)
    if (run.dist <= 35) {
      const barW = Math.min(w * 0.86, 460 * dpr);
      const barH = 38 * dpr;
      const bx = (w - barW) * 0.5;
      const by = h - barH - 10 * dpr;

      ctx.fillStyle = 'rgba(10, 16, 26, 0.88)';
      ctx.strokeStyle = 'rgba(147, 166, 196, 0.45)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, 10 * dpr);
      ctx.fill();
      ctx.stroke();

      // Scale: +20m (left) -> 0m (75% along bar) -> -6.6m (right)
      const rangeM = run.dist <= 8 ? 8 : 26; // auto-zoom in last 8m!
      const zeroX = bx + barW * 0.72;
      const pxPerM = (barW * 0.66) / rangeM;

      // Tolerance band
      const tolM = cfg.tolCm / 100;
      ctx.fillStyle = 'rgba(255, 181, 46, 0.28)';
      ctx.fillRect(zeroX - tolM * pxPerM, by + 4 * dpr, tolM * 2 * pxPerM, barH - 8 * dpr);

      // 3-star golden band (±35cm)
      const goldM = 0.35;
      ctx.fillStyle = 'rgba(38, 217, 140, 0.55)';
      ctx.fillRect(zeroX - goldM * pxPerM, by + 4 * dpr, goldM * 2 * pxPerM, barH - 8 * dpr);

      // Exact 0cm line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.moveTo(zeroX, by + 2 * dpr);
      ctx.lineTo(zeroX, by + barH - 2 * dpr);
      ctx.stroke();

      // Train nose position marker
      const noseX = clamp(zeroX - run.dist * pxPerM, bx + 12 * dpr, bx + barW - 12 * dpr);
      ctx.fillStyle = Math.abs(run.dist) <= goldM ? '#26d98c' : Math.abs(run.dist) <= tolM ? '#ffb52e' : '#38b6ff';
      ctx.beginPath();
      ctx.moveTo(noseX, by + 7 * dpr);
      ctx.lineTo(noseX - 8 * dpr, by + barH - 7 * dpr);
      ctx.lineTo(noseX + 8 * dpr, by + barH - 7 * dpr);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = '#eef4ff';
      ctx.font = `800 ${11 * dpr}px "Noto Sans CJK KR", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(rangeM === 8 ? '초정밀 줌' : '접근 가이드', bx + 10 * dpr, by + barH * 0.5);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#26d98c';
      ctx.fillText('0cm', zeroX - 4 * dpr, by + 11 * dpr);
    }

    // 10. Subtle Cab Windshield Frame Vignette
    ctx.strokeStyle = 'rgba(10, 15, 24, 0.9)';
    ctx.lineWidth = 10 * dpr;
    ctx.strokeRect(0, 0, w, h);

    ctx.restore();
  }

  function loop(ts) {
    if (screenMode !== 'play') return;
    let rem = clamp((ts - lastTs) / 1000, 0.001, 0.55);
    lastTs = ts;
    while (rem > 0 && screenMode === 'play') {
      const step = Math.min(0.02, rem);
      stepPhysics(step);
      rem -= step;
    }
    if (screenMode === 'play') {
      updateHud();
      renderCab();
      rafId = requestAnimationFrame(loop);
    }
  }

  function pauseGame() {
    if (screenMode !== 'play') return;
    screenMode = 'paused';
    cancelAnimationFrame(rafId);
    window.SubwayAudio.stopLoop();
    showModal('pause', '운행 일시정지', `
      <p class="modal-desc">${run.cfg.station} 구간 운행이 잠시 멈췄어요.<br>현재까지 달성한 노선 기록은 자동 저장되어 있습니다.</p>
      <div class="modal-actions">
        <button class="btn primary" type="button" data-act="resume">운행 계속하기</button>
        <button class="btn secondary" type="button" data-act="retry">이 역 처음부터 재도전</button>
        <button class="btn secondary" type="button" data-act="home">첫 화면으로</button>
      </div>
    `, false);
  }

  function resumeGame() {
    if (screenMode !== 'paused') return;
    closeModal();
    screenMode = 'play';
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function openStagesModal() {
    const unlocked = nextStageId();
    const cards = STAGES.map(s => {
      const st = data.stars[s.id - 1];
      const locked = s.id > unlocked;
      const isNext = s.id === unlocked;
      const conds = [
        s.rain ? '🌧우천' : '',
        s.grade ? `${s.grade > 0 ? '▲' : '▼'}${Math.abs(s.grade)}‰` : '',
        s.crowd ? '👥만원' : '',
        s.delay ? '⏱지연' : ''
      ].filter(Boolean).join(' · ') || '☀평지';
      return `<button class="stage-btn ${isNext ? 'next' : ''}" type="button" data-act="stage-${s.id}" ${locked ? 'disabled' : ''}>
        <div class="s-top"><span>${s.id}단계 · ${s.station}</span><span class="s-stars">${locked ? '🔒' : st ? '★'.repeat(st) + '☆'.repeat(3 - st) : '도전'}</span></div>
        <div class="s-sub">${conds} · 허용 ±${s.tolCm}cm</div>
      </button>`;
    }).join('');

    showModal('stages', '노선 선택 (Stage 1~10)', `
      <p class="modal-desc">모은 별 <strong>${totalStars()} / 30 ★</strong> · 돌파 노선 <strong>${clearedCount()} / 10</strong></p>
      <div class="stage-grid">${cards}</div>
      <div class="modal-actions">
        <button class="btn accent" type="button" data-act="cert">🪪 베스트 기관사 면허증 보기</button>
      </div>
    `);
  }

  function openHelpModal() {
    showModal('help', '운행 안내', `
      <div class="help-list">
        <div><b>1. 마스콘 조절</b>: <b>P1~P3</b>로 가속, <b>N</b>으로 관성 타력주행, <b>B1~B4</b>로 제동해요.</div>
        <div><b>2. 0cm 정위치 정차</b>: 35m 이내로 들어오면 하단 정밀 가이드가 켜져요. 초록 구간(±35cm)에 세우면 ★★★!</div>
        <div><b>3. 승객 멀미 주의</b>: <b>EB(비상제동)</b>나 정차 직전 강제동(B3~B4)은 승차감을 크게 깎아요. 멈추기 전 <b>B1~B2</b>로 부드럽게 풀어주세요.</div>
        <div><b>4. 특수 구간</b>: 우천(제동거리 증가), 내리막(타력 가속), 오르막(감속), 만원 열차(관성·멀미 민감), 지연 만회(빠른 다이아).</div>
        <div><b>5. 조작키</b>: PC <b>↑/↓</b> 또는 <b>W/S</b> 단수, <b>Space</b> 타력(N), <b>E</b> 비상제동, <b>R</b> 재도전, <b>Esc</b> 일시정지 · 모바일은 마스콘 터치/드래그!</div>
      </div>
      <div class="modal-actions">
        <button class="btn primary" type="button" data-act="close">운행 준비 완료!</button>
      </div>
    `);
  }

  // 1080x1350 Official License PNG Generator
  function openCertificateModal() {
    showModal('cert', '베스트 기관사 면허증', `
      <canvas id="licenseCanvas" width="1080" height="1350" aria-label="베스트 기관사 면허증"></canvas>
      <div class="modal-actions">
        <button class="btn primary" type="button" data-act="savePng">PNG 면허증 저장 (1080×1350)</button>
      </div>
    `);
    drawLicense($('licenseCanvas'));
  }

  function drawLicense(canvas) {
    const ctx = canvas.getContext('2d');
    const W = 1080, H = 1350;

    // Background card
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0d1b2e');
    bg.addColorStop(1, '#10243d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Outer emerald frame
    ctx.strokeStyle = '#26d98c';
    ctx.lineWidth = 14;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Inner parchment-clean official panel
    ctx.fillStyle = '#f4f8fc';
    ctx.beginPath();
    ctx.roundRect(66, 66, W - 132, H - 132, 26);
    ctx.fill();

    // Header band
    ctx.fillStyle = '#0f2842';
    ctx.beginPath();
    ctx.roundRect(66, 66, W - 132, 230, [26, 26, 0, 0]);
    ctx.fill();

    // Emerald metro stripe
    ctx.fillStyle = '#26d98c';
    ctx.fillRect(66, 286, W - 132, 16);

    ctx.fillStyle = '#7bf5be';
    ctx.font = '800 34px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('도심순환철도 · 공식 운전 면허', W / 2, 138);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('베스트 기관사 면허증', W / 2, 224);

    // Custom vector metro front illustration badge
    const cx = W / 2, cy = 480;
    ctx.fillStyle = '#e5f0fb';
    ctx.beginPath();
    ctx.roundRect(cx - 210, cy - 135, 420, 270, 28);
    ctx.fill();
    ctx.strokeStyle = '#b9d1ea';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Train body
    ctx.fillStyle = '#1d3452';
    ctx.beginPath();
    ctx.roundRect(cx - 115, cy - 102, 230, 196, 30);
    ctx.fill();
    // Emerald waist stripe
    ctx.fillStyle = '#26d98c';
    ctx.fillRect(cx - 115, cy + 16, 230, 22);
    // Cab windshield
    ctx.fillStyle = '#89d4ff';
    ctx.beginPath();
    ctx.roundRect(cx - 90, cy - 78, 180, 74, 14);
    ctx.fill();
    // LED destination on train
    ctx.fillStyle = '#0c1522';
    ctx.fillRect(cx - 56, cy - 94, 112, 22);
    ctx.fillStyle = '#ffb52e';
    ctx.font = '800 15px monospace';
    ctx.fillText('0cm MASTER', cx, cy - 78);
    // Headlights
    ctx.fillStyle = '#ffe57f';
    ctx.beginPath();
    ctx.arc(cx - 68, cy + 62, 16, 0, Math.PI * 2);
    ctx.arc(cx + 68, cy + 62, 16, 0, Math.PI * 2);
    ctx.fill();
    // Rails below train
    ctx.strokeStyle = '#607896';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 82, cy + 94); ctx.lineTo(cx - 130, cy + 132);
    ctx.moveTo(cx + 82, cy + 94); ctx.lineTo(cx + 130, cy + 132);
    ctx.stroke();

    // Rank Ribbon
    const c = clearedCount();
    const best = data.bestErrCm;
    let rankTitle = '수습 기관사';
    if (c === 10 && best !== null && best <= 15) rankTitle = '전설의 0cm 칼정차 마스터';
    else if (c === 10) rankTitle = '1급 도심순환 마스터 기관사';
    else if (c >= 6) rankTitle = '2급 정시 운행 베테랑';
    else if (c >= 3) rankTitle = '3급 스크린도어 정차 기사';

    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.roundRect(126, 650, W - 252, 92, 16);
    ctx.fill();
    ctx.fillStyle = '#1e1300';
    ctx.font = '900 44px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(rankTitle, W / 2, 711);

    // Stats Table
    const rows = [
      ['돌파 노선', `${c} / 10 역`],
      ['획득 별점', `${totalStars()} / 30 ★`],
      ['최고 정밀도', best === null ? '기록 없음' : `±${best} cm`],
      ['무한 순환 최고', `${data.bestEndless}역 연속`],
      ['누적 정위치 정차', `${data.totalStops.toLocaleString('ko-KR')}회`]
    ];

    rows.forEach(([k, v], idx) => {
      const y = 824 + idx * 78;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#475c77';
      ctx.font = '700 36px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(k, 145, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0f2842';
      ctx.font = '900 40px "Noto Sans CJK KR", monospace';
      ctx.fillText(v, W - 145, y);

      ctx.strokeStyle = '#cfdeee';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(140, y + 24);
      ctx.lineTo(W - 140, y + 24);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Footer + Official Stamp
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5a708a';
    ctx.font = '700 28px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('지하철 기관사: 스크린도어 정위치 정차 마스터', 140, 1222);

    ctx.save();
    ctx.translate(872, 1208);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#d93245';
    ctx.lineWidth = 8;
    ctx.strokeRect(-72, -52, 144, 104);
    ctx.fillStyle = '#d93245';
    ctx.textAlign = 'center';
    ctx.font = '900 34px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('정차 인증', 0, 12);
    ctx.restore();
  }

  function downloadLicense() {
    const canvas = $('licenseCanvas');
    if (!canvas) return;
    canvas.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.download = '베스트-기관사-면허증.png';
      a.href = URL.createObjectURL(blob);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }, 'image/png');
  }

  // Event bindings
  $('btnStart').addEventListener('click', () => startRun(nextStageId()));
  $('btnStages').addEventListener('click', openStagesModal);
  $('btnEndless').addEventListener('click', () => startRun(0, 0, 0, 0));
  $('btnCertHome').addEventListener('click', openCertificateModal);
  $('btnHelpHome').addEventListener('click', openHelpModal);
  $('btnPause').addEventListener('click', pauseGame);
  $('btnRetryQuick').addEventListener('click', () => {
    $('btnRetryQuick').blur();
    if (!run) return;
    if (run.isEndless) startRun(0, 0, 0, 0);
    else startRun(run.cfg.id);
  });

  for (const btn of all('.sound-btn')) btn.addEventListener('click', toggleSound);

  $('btnStepBrake').addEventListener('click', () => run && setNotch(run.notch - 1));
  $('btnStepNeutral').addEventListener('click', () => run && setNotch(0));
  $('btnStepPower').addEventListener('click', () => run && setNotch(run.notch + 1));

  // Master controller rail: tap OR slide finger/mouse across notches
  const rail = $('notchRail');
  let draggingRail = false;

  function pickNotchAtPoint(clientX, clientY) {
    const el = document.elementFromPoint(clientX, clientY)?.closest?.('.notch');
    if (el && rail.contains(el)) setNotch(Number(el.dataset.notch));
  }

  rail.addEventListener('pointerdown', e => {
    draggingRail = true;
    pickNotchAtPoint(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', e => {
    if (!draggingRail || screenMode !== 'play') return;
    pickNotchAtPoint(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { draggingRail = false; });
  window.addEventListener('pointercancel', () => { draggingRail = false; });

  // Modal delegated clicks
  modal.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    const act = btn.dataset.act;
    if (act === 'close') {
      if (modalMode === 'pause') resumeGame();
      else if (modalMode === 'cert' && screenMode === 'result' && lastResultArgs) showResultModal(...lastResultArgs);
      else closeModal();
    } else if (act === 'resume') resumeGame();
    else if (act === 'home') refreshHome();
    else if (act === 'retry') startRun(run.cfg.id);
    else if (act === 'next') startRun(run.cfg.id + 1);
    else if (act === 'endlessNext') startRun(0, run.leg + 1, run.streak, run.errSum);
    else if (act === 'endlessRestart') startRun(0, 0, 0, 0);
    else if (act === 'cert') openCertificateModal();
    else if (act === 'savePng') downloadLicense();
    else if (act.startsWith('stage-')) startRun(Number(act.slice(6)));
  });

  modal.addEventListener('cancel', e => {
    e.preventDefault();
    if (modalMode === 'pause') resumeGame();
    else if (modalMode === 'cert' && screenMode === 'result' && lastResultArgs) showResultModal(...lastResultArgs);
    else if (modalMode !== 'result') closeModal();
  });

  // Keyboard support
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;

    if (modal.open) {
      if (k === 'Escape' && modalMode === 'pause') { e.preventDefault(); resumeGame(); }
      return;
    }

    if (screenMode === 'home') {
      if ((k === 'Enter' || k === ' ') && document.activeElement === document.body) {
        e.preventDefault();
        startRun(nextStageId());
      }
      return;
    }

    if (screenMode !== 'play') return;

    if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); setNotch(run.notch + 1); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); setNotch(run.notch - 1); }
    else if (k === ' ') { e.preventDefault(); setNotch(0); }
    else if (k === 'e' || k === 'E' || k === 'b' || k === 'B') { e.preventDefault(); setNotch(-5); }
    else if (k === 'r' || k === 'R') { e.preventDefault(); startRun(run.isEndless ? 0 : run.cfg.id); }
    else if (k === 'Escape') { e.preventDefault(); pauseGame(); }
    else if (k === '1') setNotch(1);
    else if (k === '2') setNotch(2);
    else if (k === '3') setNotch(3);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screenMode === 'play') pauseGame();
  });

  window.addEventListener('resize', () => {
    if (screenMode === 'play' || screenMode === 'paused' || screenMode === 'result') renderCab();
  });

  updateSoundButtons();
  refreshHome();
})();
