/* 샤워기 물 온도 딱 38도 맞추기 챌린지 — pure vanilla JS */
(function () {
  'use strict';

  const STORAGE_BEST_KEY = 'memezip_shower_temp_best_v1';

  const ROUNDS = [
    {
      num: 1,
      name: '워밍업 샤워',
      desc: '살살 돌리면 괜찮아요. 아마도요.',
      target: 38.0,
      tol: 1.0,
      holdReq: 2.3,
      timeLimit: 18,
      steepness: 1.9,
      lag: 0.14,
      startKnob: -0.52,
      bias: 0.05,
      events: ['dish']
    },
    {
      num: 2,
      name: '동생이 화장실 감',
      desc: '물 내리는 소리가 들리면 찬물 쪽으로!',
      target: 38.0,
      tol: 0.85,
      holdReq: 2.7,
      timeLimit: 20,
      steepness: 2.3,
      lag: 0.16,
      startKnob: 0.56,
      bias: -0.09,
      events: ['flush', 'dish']
    },
    {
      num: 3,
      name: '엄마 설거지 타임',
      desc: '수압이 춤추기 시작합니다.',
      target: 37.5,
      tol: 0.75,
      holdReq: 3.0,
      timeLimit: 22,
      steepness: 2.6,
      lag: 0.17,
      startKnob: -0.64,
      bias: 0.11,
      events: ['dish', 'flush']
    },
    {
      num: 4,
      name: '한파 보일러 변덕',
      desc: '보일러가 잠깐 정신을 놓을 예정입니다.',
      target: 39.0,
      tol: 0.65,
      holdReq: 3.3,
      timeLimit: 24,
      steepness: 2.9,
      lag: 0.18,
      startKnob: 0.68,
      bias: -0.14,
      events: ['boiler', 'washer', 'downstairs']
    },
    {
      num: 5,
      name: '극악의 온수 1mm',
      desc: '숨 참고 미세 조절! 최후의 승부입니다.',
      target: 38.0,
      tol: 0.55,
      holdReq: 3.6,
      timeLimit: 26,
      steepness: 3.2,
      lag: 0.19,
      startKnob: -0.74,
      bias: 0.16,
      events: ['flush', 'boiler', 'slip']
    }
  ];

  const EVENT_DEFS = {
    flush: {
      icon: '🚽',
      title: '누가 변기 물 내림!',
      desc: '수압 급락 → 곧 용암물 급습 (+12°C)',
      duration: 3.2,
      delta: 12.0,
      style: 'hot-alert',
      kind: 'flush'
    },
    dish: {
      icon: '🍽️',
      title: '주방 설거지 시작!',
      desc: '온수 빼앗김 → 차가워짐 (-9.5°C)',
      duration: 3.2,
      delta: -9.5,
      style: 'cold-alert',
      kind: 'dish'
    },
    boiler: {
      icon: '❄️',
      title: '보일러 순간 꺼짐!',
      desc: '으악! 냉수 폭격 예고 (-14.5°C)',
      duration: 2.9,
      delta: -14.5,
      style: 'cold-alert',
      kind: 'boiler'
    },
    washer: {
      icon: '🌀',
      title: '윗집 세탁기 탈수!',
      desc: '배관 진동으로 온도가 출렁입니다',
      duration: 3.4,
      delta: 0,
      wobble: 5.2,
      style: 'wobble-alert',
      kind: 'washer'
    },
    downstairs: {
      icon: '🚿',
      title: '아랫집 샤워기 ON!',
      desc: '갑자기 뜨거워질 수 있어요 (+8.5°C)',
      duration: 2.8,
      delta: 8.5,
      style: 'hot-alert',
      kind: 'flush'
    },
    slip: {
      icon: '🔧',
      title: '수도꼭지가 살짝 헛돔!',
      desc: '손잡이가 미세하게 밀립니다',
      duration: 2.6,
      delta: 0,
      drift: 0.055,
      style: 'wobble-alert',
      kind: 'boiler'
    }
  };

  // DOM
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  const certCanvas = $('certCanvas');
  const certCtx = certCanvas.getContext('2d');

  const stageCard = $('stageCard');
  const roundPill = $('roundPill');
  const heartsDisplay = $('heartsDisplay');
  const scoreDisplay = $('scoreDisplay');
  const bestMini = $('bestMini');
  const muteBtn = $('muteBtn');

  const eventBanner = $('eventBanner');
  const eventIcon = $('eventIcon');
  const eventTitle = $('eventTitle');
  const eventDesc = $('eventDesc');
  const eventTimer = $('eventTimer');
  const floatingBadge = $('floatingBadge');

  const targetDisplay = $('targetDisplay');
  const tolDisplay = $('tolDisplay');
  const holdDisplay = $('holdDisplay');
  const holdFill = $('holdFill');
  const timeDisplay = $('timeDisplay');

  const sliderRail = $('sliderRail');
  const railThumb = $('railThumb');
  const railTargetMarker = $('railTargetMarker');
  const sweetHint = $('sweetHint');

  const titleOverlay = $('titleOverlay');
  const titleBestScore = $('titleBestScore');
  const titleBestMeta = $('titleBestMeta');
  const roundClearOverlay = $('roundClearOverlay');
  const roundFailOverlay = $('roundFailOverlay');
  const resultOverlay = $('resultOverlay');

  const certModal = $('certModal');
  const certPreviewImg = $('certPreviewImg');
  const resultToast = $('resultToast');

  const audio = new window.ShowerAudio();

  // Game State
  let best = loadBest();
  const state = {
    phase: 'title', // title | playing | round_clear | round_fail | result
    roundIdx: 0,
    hearts: 3,
    score: 0,
    roundsCleared: 0,
    knob: 0, // -1 .. 1
    waterTemp: 30,
    holdTime: 0,
    timeLeft: 18,
    eventQueue: [],
    activeEvent: null, // { def, phase: 'warn'|'active', timer }
    eventTempOffset: 0,
    eventsSurvivedTotal: 0,
    eventsSurvivedRound: 0,
    errorSumTotal: 0,
    errorCountTotal: 0,
    errorSumRound: 0,
    errorCountRound: 0,
    shocksRound: 0,
    shocksTotal: 0,
    lastShockFlag: 0, // -1 cold, 0 none, +1 hot
    inZone: false,
    wasInZone: false,
    isNewRecord: false,
    lastCertUrl: '',
    animTime: 0,
    particles: [],
    steams: [],
    splashRings: [],
    keysDown: new Set(),
    lastFrameAt: 0,
    floatHideAt: 0,
    draggingSlider: false,
    draggingCanvas: false,
    canvasDragStartX: 0,
    canvasDragStartKnob: 0
  };

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_BEST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.highScore === 'number') {
          return parsed;
        }
      }
    } catch (_) {}
    return {
      highScore: 0,
      bestRoundsCleared: 0,
      bestAvgError: null,
      totalPlays: 0
    };
  }

  function saveBest() {
    try {
      localStorage.setItem(STORAGE_BEST_KEY, JSON.stringify(best));
    } catch (_) {}
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function currentRound() {
    return ROUNDS[clamp(state.roundIdx, 0, ROUNDS.length - 1)];
  }

  function knobToTemp(knob, round) {
    const u = clamp(knob - round.bias, -1, 1);
    const s = round.steepness;
    const curved = 0.48 * u + 0.52 * (Math.tanh(u * s) / Math.tanh(s));
    return 38 + curved * 28;
  }

  function idealKnobForTemp(temp, round) {
    // Binary search inversion for target marker visual hint
    let lo = -1, hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) * 0.5;
      if (knobToTemp(mid, round) < temp) lo = mid;
      else hi = mid;
    }
    return clamp((lo + hi) * 0.5, -1, 1);
  }

  function syncMuteUI() {
    muteBtn.textContent = audio.muted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-label', audio.muted ? '소리 켜기' : '소리 끄기');
  }

  function syncBestUI() {
    bestMini.textContent = `🏆 ${best.highScore.toLocaleString()}`;
    titleBestScore.textContent = `${best.highScore.toLocaleString()}점`;
    if (best.totalPlays > 0) {
      const errTxt = best.bestAvgError !== null ? ` · 오차 ±${best.bestAvgError.toFixed(2)}°C` : '';
      titleBestMeta.textContent = `최고 ${best.bestRoundsCleared}/5R${errTxt}`;
    } else {
      titleBestMeta.textContent = '아직 도전 전';
    }
  }

  function syncHeartsUI() {
    const full = '❤️'.repeat(Math.max(0, state.hearts));
    const empty = '🤍'.repeat(Math.max(0, 3 - state.hearts));
    heartsDisplay.textContent = full + empty;
  }

  function showOverlay(name) {
    titleOverlay.classList.toggle('hidden', name !== 'title');
    roundClearOverlay.classList.toggle('hidden', name !== 'round_clear');
    roundFailOverlay.classList.toggle('hidden', name !== 'round_fail');
    resultOverlay.classList.toggle('hidden', name !== 'result');
  }

  function showFloating(text, cls) {
    floatingBadge.textContent = text;
    floatingBadge.className = 'floating-badge' + (cls ? ' ' + cls : '');
    state.floatHideAt = state.animTime + 1.1;
  }

  function scheduleRoundEvents(round) {
    const list = round.events.slice();
    const total = list.length;
    const queue = [];
    list.forEach((key, idx) => {
      const minT = 2.6 + idx * ((round.timeLimit - 8.5) / Math.max(1, total));
      const jitter = (Math.random() - 0.5) * 1.1;
      queue.push({
        key,
        triggerAtElapsed: clamp(minT + jitter, 2.4, round.timeLimit - 5.2),
        fired: false
      });
    });
    return queue;
  }

  function startNewGame() {
    audio.unlock();
    state.roundIdx = 0;
    state.hearts = 3;
    state.score = 0;
    state.roundsCleared = 0;
    state.eventsSurvivedTotal = 0;
    state.errorSumTotal = 0;
    state.errorCountTotal = 0;
    state.shocksTotal = 0;
    state.isNewRecord = false;
    state.lastCertUrl = '';
    best.totalPlays = (best.totalPlays || 0) + 1;
    saveBest();
    syncBestUI();
    syncHeartsUI();
    scoreDisplay.textContent = '0';
    beginRound(0);
  }

  function beginRound(idx) {
    audio.unlock();
    state.roundIdx = idx;
    const round = currentRound();
    state.phase = 'playing';
    state.knob = round.startKnob;
    state.waterTemp = knobToTemp(state.knob, round);
    state.holdTime = 0;
    state.timeLeft = round.timeLimit;
    state.eventQueue = scheduleRoundEvents(round);
    state.activeEvent = null;
    state.eventTempOffset = 0;
    state.eventsSurvivedRound = 0;
    state.errorSumRound = 0;
    state.errorCountRound = 0;
    state.shocksRound = 0;
    state.lastShockFlag = 0;
    state.inZone = false;
    state.wasInZone = false;
    state.particles = [];
    state.steams = [];
    state.splashRings = [];

    hideEventBanner();
    stageCard.classList.remove('shake-soft', 'shake-hard');
    showOverlay('none');

    roundPill.textContent = `R${round.num} / ${ROUNDS.length}`;
    targetDisplay.textContent = `${round.target.toFixed(1)}°C`;
    tolDisplay.textContent = `±${round.tol.toFixed(2).replace(/0$/, '')}°C`;
    sweetHint.textContent = `${round.name}`;

    // Subtle approximate target zone hint on the rail (does NOT give away pressure shifts)
    const approxKnob = idealKnobForTemp(round.target, round);
    const pct = ((approxKnob + 1) * 0.5) * 100;
    // Keep it slightly wider / offset hint on higher rounds for challenge
    const markerPct = round.num <= 2 ? pct : 50 + (approxKnob > 0 ? 12 : -12);
    railTargetMarker.style.left = `${clamp(markerPct, 12, 88)}%`;
    railTargetMarker.style.opacity = round.num <= 3 ? '0.9' : '0.32';

    updateSliderDOM();
    updateMetricsDOM();
    showFloating(`R${round.num}: ${round.target.toFixed(1)}°C에 맞추세요!`, '');
  }

  function hideEventBanner() {
    eventBanner.classList.add('hidden');
    eventBanner.classList.remove('cold-alert', 'wobble-alert', 'active-now');
  }

  function updateSliderDOM() {
    const pct = ((state.knob + 1) * 0.5) * 100;
    railThumb.style.left = `${pct}%`;
    sliderRail.setAttribute('aria-valuenow', String(Math.round(state.knob * 100)));
  }

  function updateMetricsDOM() {
    const round = currentRound();
    const holdPct = clamp((state.holdTime / round.holdReq) * 100, 0, 100);
    holdFill.style.width = `${holdPct}%`;
    holdDisplay.textContent = `${state.holdTime.toFixed(1)} / ${round.holdReq.toFixed(1)}s`;
    timeDisplay.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    timeDisplay.style.color = state.timeLeft < 5 ? '#e11d48' : '#0f172a';
    canvas.setAttribute('aria-label', `샤워기 온도 ${state.waterTemp.toFixed(1)}도, 목표 ${round.target.toFixed(1)}도`);
  }

  function handleRoundClear() {
    const round = currentRound();
    state.phase = 'round_clear';
    audio.updateWater(false, state.waterTemp, false);
    audio.playRoundClear();
    hideEventBanner();
    stageCard.classList.remove('shake-soft', 'shake-hard');

    const avgErr = state.errorCountRound > 0 ? state.errorSumRound / state.errorCountRound : 0.25;
    const basePts = 1000;
    const timeBonus = Math.round(state.timeLeft * 42);
    const eventBonus = state.eventsSurvivedRound * 160;
    const precisionBonus = Math.round(Math.max(0, 1 - avgErr / (round.tol * 1.1)) * 320);
    const shockPenalty = Math.min(250, state.shocksRound * 35);
    const totalRoundPts = Math.max(400, basePts + timeBonus + eventBonus + precisionBonus - shockPenalty);

    state.score += totalRoundPts;
    state.roundsCleared += 1;
    state.eventsSurvivedTotal += state.eventsSurvivedRound;
    state.errorSumTotal += state.errorSumRound;
    state.errorCountTotal += state.errorCountRound;
    state.shocksTotal += state.shocksRound;
    scoreDisplay.textContent = state.score.toLocaleString();

    $('clearTag').textContent = `ROUND ${round.num} CLEAR!`;
    const praises = ['개운하게 샤워 성공!', '수압 지배자 등장!', '뜨겁지도 차갑지도 않은 황금 온도!', '동네 욕실 전설 달성!', '신이 내린 1mm 손목!'];
    $('clearTitle').textContent = praises[round.num - 1] || '완벽한 온도!';
    $('clearDesc').textContent = state.roundIdx < ROUNDS.length - 1
      ? `방해 ${state.eventsSurvivedRound}회 돌파 · 다음은 더 매운 수압이 옵니다.`
      : '모든 5라운드를 돌파했습니다! 인증서를 확인하세요.';
    $('clearError').textContent = `±${avgErr.toFixed(2)}°C`;
    $('clearTime').textContent = `${state.timeLeft.toFixed(1)}s`;
    $('clearPoints').textContent = `+${totalRoundPts.toLocaleString()}`;
    $('nextRoundBtn').textContent = state.roundIdx < ROUNDS.length - 1 ? `R${round.num + 1} 도전하기` : '최종 결과 & 인증서 보기';

    showOverlay('round_clear');
  }

  function handleRoundFail() {
    state.phase = 'round_fail';
    audio.updateWater(false, state.waterTemp, false);
    audio.playRoundFail();
    hideEventBanner();
    stageCard.classList.remove('shake-soft', 'shake-hard');

    state.hearts -= 1;
    state.shocksTotal += state.shocksRound;
    state.errorSumTotal += state.errorSumRound;
    state.errorCountTotal += state.errorCountRound;
    state.eventsSurvivedTotal += state.eventsSurvivedRound;
    syncHeartsUI();

    if (state.hearts <= 0) {
      finishGame();
      return;
    }

    $('failTag').textContent = `멘탈 -1 (남은 멘탈 ${state.hearts})`;
    $('failTitle').textContent = state.waterTemp > 44 ? '으악! 뜨거워 시간 초과!' : state.waterTemp < 31 ? '덜덜… 얼어서 시간 초과!' : '시간이 살짝 부족했어요!';
    $('failDesc').textContent = '심호흡하고 미세 조절 버튼(± 미세)도 활용해보세요.';
    showOverlay('round_fail');
  }

  function computeGradeAndTitle() {
    const cleared = state.roundsCleared;
    const score = state.score;
    const avgErr = state.errorCountTotal > 0 ? state.errorSumTotal / state.errorCountTotal : 9.9;

    if (cleared === 5 && score >= 7600) {
      return { grade: 'S', title: '전설의 샤워 온도 조율사', comment: '1mm의 오차도 허락하지 않는 황금 손목! 변기 물 내림도 두렵지 않네요.' };
    }
    if (cleared === 5) {
      return { grade: 'A', title: '수압 위기 극복 마스터', comment: '온갖 집안 방해를 뚫고 5라운드 완주! 오늘 샤워는 완벽합니다.' };
    }
    if (cleared >= 3) {
      return { grade: 'B', title: '미온수 밸런스 장인', comment: '웬만한 샤워기는 척 보면 감이 오는 실력! 조금만 더 가면 전설입니다.' };
    }
    if (cleared >= 1) {
      return { grade: 'C', title: '냉탕·온탕 서바이벌 도전가', comment: '앗 뜨거! 어우 차가워! 그래도 굴하지 않고 버텨냈습니다.' };
    }
    return {
      grade: 'C',
      title: '북극과 마그마의 여행자',
      comment: avgErr > 5 ? '샤워기가 유난히 사나운 날이었습니다. 재도전 추천!' : '아슬아슬했어요! 다음엔 딱 38°C 잡을 수 있습니다.'
    };
  }

  function finishGame() {
    state.phase = 'result';
    audio.updateWater(false, state.waterTemp, false);
    hideEventBanner();
    stageCard.classList.remove('shake-soft', 'shake-hard');

    const avgErr = state.errorCountTotal > 0 ? state.errorSumTotal / state.errorCountTotal : 0;
    const info = computeGradeAndTitle();
    audio.playFanfare(state.roundsCleared >= 4);

    // Update Best Record
    let newRec = false;
    if (state.score > best.highScore) {
      best.highScore = state.score;
      newRec = true;
    }
    if (state.roundsCleared > best.bestRoundsCleared) {
      best.bestRoundsCleared = state.roundsCleared;
    }
    if (state.roundsCleared > 0 && (best.bestAvgError === null || avgErr < best.bestAvgError)) {
      best.bestAvgError = Number(avgErr.toFixed(2));
    }
    saveBest();
    syncBestUI();
    state.isNewRecord = newRec;

    $('newRecordPill').classList.toggle('hidden', !newRec);
    const gb = $('gradeBadge');
    gb.textContent = info.grade;
    gb.className = `grade-badge grade-${info.grade}`;
    $('resultTitle').textContent = info.title;
    $('resultComment').textContent = info.comment;
    $('resScore').textContent = `${state.score.toLocaleString()}점`;
    $('resRounds').textContent = `${state.roundsCleared} / ${ROUNDS.length}`;
    $('resError').textContent = state.errorCountTotal > 0 ? `±${avgErr.toFixed(2)}°C` : '측정 전';
    $('resEvents').textContent = `${state.eventsSurvivedTotal}회`;
    $('resBestScore').textContent = `${best.highScore.toLocaleString()}점`;
    resultToast.classList.add('hidden');

    showOverlay('result');
    renderCertificatePNG();
  }

  // ---- 1080x1350 Certificate PNG Generator ----
  function renderCertificatePNG() {
    const w = 1080;
    const h = 1350;
    const c = certCtx;
    const avgErr = state.errorCountTotal > 0 ? state.errorSumTotal / state.errorCountTotal : 0;
    const info = computeGradeAndTitle();

    // Background ivory-mint paper gradient
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f4fbfc');
    bg.addColorStop(0.5, '#fffdf7');
    bg.addColorStop(1, '#eaf6f9');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle bathroom tile grid watermark
    c.strokeStyle = 'rgba(14, 116, 144, 0.06)';
    c.lineWidth = 2;
    for (let x = 0; x <= w; x += 90) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    }
    for (let y = 0; y <= h; y += 90) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }

    // Outer double border
    c.strokeStyle = '#0e7490';
    c.lineWidth = 14;
    c.strokeRect(42, 42, w - 84, h - 84);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 4;
    c.strokeRect(64, 64, w - 128, h - 128);

    // Corner ornaments
    const drawCorner = (cx, cy, sx, sy) => {
      c.save();
      c.translate(cx, cy);
      c.scale(sx, sy);
      c.fillStyle = '#0e7490';
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(44, 0); c.lineTo(44, 10); c.lineTo(10, 10); c.lineTo(10, 44); c.lineTo(0, 44);
      c.closePath();
      c.fill();
      c.restore();
    };
    drawCorner(76, 76, 1, 1);
    drawCorner(w - 76, 76, -1, 1);
    drawCorner(76, h - 76, 1, -1);
    drawCorner(w - 76, h - 76, -1, -1);

    // Header pill
    roundRectPath(c, w / 2 - 220, 128, 440, 52, 26);
    c.fillStyle = '#0e7490';
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = 'bold 26px "Noto Sans CJK KR", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('동네 욕실 평화위원회 공식 인증', w / 2, 155);

    // Title
    c.fillStyle = '#0f172a';
    c.font = '900 72px "Noto Sans CJK KR", sans-serif';
    c.fillText('샤워 온도 조율사', w / 2, 265);
    c.fillStyle = '#0e7490';
    c.font = '900 80px "Noto Sans CJK KR", sans-serif';
    c.fillText('인 증 서', w / 2, 355);

    // Decorative thermometer bar
    const barX = 160, barY = 420, barW = w - 320, barH = 26;
    const tGrad = c.createLinearGradient(barX, 0, barX + barW, 0);
    tGrad.addColorStop(0, '#0284c7');
    tGrad.addColorStop(0.45, '#10b981');
    tGrad.addColorStop(0.55, '#fbbf24');
    tGrad.addColorStop(1, '#ef4444');
    roundRectPath(c, barX, barY, barW, barH, 13);
    c.fillStyle = tGrad;
    c.fill();
    // 38.0 pin
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(w / 2, barY + barH / 2, 18, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(w / 2, barY + barH / 2, 9, 0, Math.PI * 2);
    c.fill();

    // Grade Seal
    const gradeColors = {
      S: ['#f59e0b', '#dc2626'],
      A: ['#10b981', '#047857'],
      B: ['#0ea5e9', '#1d4ed8'],
      C: ['#64748b', '#334155']
    };
    const gc = gradeColors[info.grade] || gradeColors.C;
    const gGrad = c.createLinearGradient(w / 2 - 90, 480, w / 2 + 90, 660);
    gGrad.addColorStop(0, gc[0]);
    gGrad.addColorStop(1, gc[1]);
    c.save();
    c.shadowColor = 'rgba(15, 23, 42, 0.22)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    c.beginPath();
    c.arc(w / 2, 575, 92, 0, Math.PI * 2);
    c.fillStyle = gGrad;
    c.fill();
    c.restore();
    c.lineWidth = 8;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.arc(w / 2, 575, 92, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '900 108px "Noto Sans CJK KR", sans-serif';
    c.fillText(info.grade, w / 2, 582);

    // Awarded Title
    c.fillStyle = '#0f172a';
    c.font = '900 50px "Noto Sans CJK KR", sans-serif';
    c.fillText(info.title, w / 2, 725);

    // Comment wrapped
    c.fillStyle = '#334155';
    c.font = '500 30px "Noto Sans CJK KR", sans-serif';
    wrapCenterText(c, info.comment, w / 2, 788, 760, 44);

    // Stat cards (2x2)
    const stats = [
      { label: '최종 기록 점수', value: `${state.score.toLocaleString()}점`, color: '#0c4a6e' },
      { label: '통과 라운드', value: `${state.roundsCleared} / ${ROUNDS.length}`, color: '#047857' },
      { label: '평균 온도 오차', value: state.errorCountTotal > 0 ? `±${avgErr.toFixed(2)}°C` : '측정 전', color: '#b45309' },
      { label: '방어한 수압 방해', value: `${state.eventsSurvivedTotal}회`, color: '#be123c' }
    ];
    const boxW = 396, boxH = 136, gap = 36;
    const startX = (w - (boxW * 2 + gap)) / 2;
    const startY = 838;
    stats.forEach((st, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = startX + col * (boxW + gap);
      const by = startY + row * (boxH + 22);
      roundRectPath(c, bx, by, boxW, boxH, 22);
      c.fillStyle = '#ffffff';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(14, 116, 144, 0.22)';
      c.stroke();

      c.fillStyle = '#64748b';
      c.font = 'bold 25px "Noto Sans CJK KR", sans-serif';
      c.fillText(st.label, bx + boxW / 2, by + 44);

      c.fillStyle = st.color;
      c.font = '900 46px "Noto Sans CJK KR", sans-serif';
      c.fillText(st.value, bx + boxW / 2, by + 96);
    });

    // Red Stamp Seal (clear separation from stat card)
    c.save();
    c.translate(w - 196, 1208);
    c.rotate(-0.14);
    c.strokeStyle = '#dc2626';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 52, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 44, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#dc2626';
    c.font = '900 22px "Noto Sans CJK KR", sans-serif';
    c.fillText('온수', 0, -12);
    c.fillText('인증', 0, 14);
    c.restore();

    // Footer Date & Watermark (aligned safely inside corner brackets)
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    c.textAlign = 'left';
    c.fillStyle = '#475569';
    c.font = 'bold 25px "Noto Sans CJK KR", sans-serif';
    c.fillText(`발급일: ${dateStr}`, 138, 1188);
    c.fillStyle = '#0e7490';
    c.font = 'bold 23px "Noto Sans CJK KR", sans-serif';
    c.fillText('샤워기 물 온도 딱 38도 맞추기 챌린지 · memezip.me', 138, 1228);

    state.lastCertUrl = certCanvas.toDataURL('image/png');
    return state.lastCertUrl;
  }

  function wrapCenterText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? line + ' ' + words[i] : words[i];
      if (context.measureText(testLine).width > maxWidth && line) {
        context.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) context.fillText(line, x, curY);
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function downloadCertificate() {
    const url = state.lastCertUrl || renderCertificatePNG();
    const a = document.createElement('a');
    a.href = url;
    a.download = `shower-temp-certificate-${state.score}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    resultToast.textContent = '1080×1350 인증서 PNG가 저장되었습니다!';
    resultToast.classList.remove('hidden');
  }

  function openCertPreview() {
    const url = state.lastCertUrl || renderCertificatePNG();
    certPreviewImg.src = url;
    certModal.classList.remove('hidden');
  }

  // ---- Input Handling ----
  function setKnob(val) {
    state.knob = clamp(val, -1, 1);
    updateSliderDOM();
  }

  function knobFromClientX(clientX) {
    const rect = sliderRail.getBoundingClientRect();
    const pad = 22;
    const usable = Math.max(1, rect.width - pad * 2);
    const ratio = clamp((clientX - (rect.left + pad)) / usable, 0, 1);
    return ratio * 2 - 1;
  }

  sliderRail.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    state.draggingSlider = true;
    sliderRail.setPointerCapture(e.pointerId);
    setKnob(knobFromClientX(e.clientX));
  });

  sliderRail.addEventListener('pointermove', (e) => {
    if (!state.draggingSlider || state.phase !== 'playing') return;
    setKnob(knobFromClientX(e.clientX));
  });

  sliderRail.addEventListener('pointerup', (e) => {
    state.draggingSlider = false;
    try { sliderRail.releasePointerCapture(e.pointerId); } catch (_) {}
  });
  sliderRail.addEventListener('pointercancel', () => { state.draggingSlider = false; });

  // Direct Canvas Drag (grab the shower faucet lever or drag anywhere)
  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    state.draggingCanvas = true;
    state.canvasDragStartX = e.clientX;
    state.canvasDragStartKnob = state.knob;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.draggingCanvas || state.phase !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const dx = e.clientX - state.canvasDragStartX;
    // Responsive fine drag across the shower area
    const sensitivity = 1.45 / Math.max(220, rect.width);
    setKnob(state.canvasDragStartKnob + dx * sensitivity);
  });

  canvas.addEventListener('pointerup', (e) => {
    state.draggingCanvas = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointercancel', () => { state.draggingCanvas = false; });

  // Nudge buttons (click + hold repeat)
  document.querySelectorAll('.nudge-btn').forEach((btn) => {
    const delta = parseFloat(btn.dataset.delta);
    btn.addEventListener('click', () => {
      if (state.phase !== 'playing') return;
      audio.unlock();
      setKnob(state.knob + delta);
    });
  });

  // Keyboard support
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
      if (e.target === document.body || e.target === sliderRail || e.target === canvas) {
        e.preventDefault();
      }
    }
    const isFresh = !state.keysDown.has(e.key);
    state.keysDown.add(e.key);

    // Instant crisp nudge on fresh tap (for quick single-tap keyboard play)
    if (state.phase === 'playing' && isFresh) {
      const stepAmt = e.shiftKey ? 0.008 : 0.025;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        audio.unlock();
        setKnob(state.knob - stepAmt);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        audio.unlock();
        setKnob(state.knob + stepAmt);
      }
    }

    if (e.key === 'Enter' || e.key === ' ') {
      if (state.phase === 'title') {
        startNewGame();
      } else if (state.phase === 'round_clear') {
        advanceAfterClear();
      } else if (state.phase === 'round_fail') {
        beginRound(state.roundIdx);
      }
    }
    if (e.key === 'Escape' && !certModal.classList.contains('hidden')) {
      certModal.classList.add('hidden');
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keysDown.delete(e.key);
  });

  function advanceAfterClear() {
    if (state.roundIdx < ROUNDS.length - 1) {
      beginRound(state.roundIdx + 1);
    } else {
      finishGame();
    }
  }

  // Buttons
  $('startBtn').addEventListener('click', startNewGame);
  $('nextRoundBtn').addEventListener('click', advanceAfterClear);
  $('retryRoundBtn').addEventListener('click', () => beginRound(state.roundIdx));
  $('restartBtn').addEventListener('click', startNewGame);
  $('downloadCertBtn').addEventListener('click', downloadCertificate);
  $('previewCertBtn').addEventListener('click', openCertPreview);
  $('modalDownloadCertBtn').addEventListener('click', downloadCertificate);
  $('closeCertModalBtn').addEventListener('click', () => certModal.classList.add('hidden'));
  certModal.addEventListener('click', (e) => {
    if (e.target === certModal) certModal.classList.add('hidden');
  });

  muteBtn.addEventListener('click', () => {
    audio.unlock();
    audio.toggleMute();
    syncMuteUI();
  });

  $('resetBestBtn').addEventListener('click', () => {
    best = { highScore: 0, bestRoundsCleared: 0, bestAvgError: null, totalPlays: 0 };
    saveBest();
    syncBestUI();
    showFloating('최고 기록을 초기화했습니다', '');
  });

  // ---- Simulation Loop ----
  function step(dt) {
    state.animTime += dt;

    if (state.floatHideAt > 0 && state.animTime > state.floatHideAt) {
      floatingBadge.classList.add('hidden');
      state.floatHideAt = 0;
    }

    if (state.phase === 'playing') {
      const round = currentRound();

      // Keyboard movement
      const fine = state.keysDown.has('Shift');
      const speed = fine ? 0.24 : 0.72;
      let move = 0;
      if (state.keysDown.has('ArrowLeft') || state.keysDown.has('a') || state.keysDown.has('A')) move -= 1;
      if (state.keysDown.has('ArrowRight') || state.keysDown.has('d') || state.keysDown.has('D')) move += 1;
      if (move !== 0) {
        setKnob(state.knob + move * speed * dt);
      }

      // Countdown
      state.timeLeft -= dt;
      const elapsed = round.timeLimit - state.timeLeft;

      // Event scheduling
      if (!state.activeEvent) {
        const nextEv = state.eventQueue.find((ev) => !ev.fired && elapsed >= ev.triggerAtElapsed);
        if (nextEv) {
          nextEv.fired = true;
          const def = EVENT_DEFS[nextEv.key];
          state.activeEvent = { def, phase: 'warn', timer: 1.15 };
          eventIcon.textContent = def.icon;
          eventTitle.textContent = def.title;
          eventDesc.textContent = def.desc;
          eventTimer.textContent = '예고 1.1s';
          eventBanner.className = `event-banner ${def.style}`;
          stageCard.classList.add('shake-soft');
          audio.playEventWarning(def.kind);
        }
      } else {
        state.activeEvent.timer -= dt;
        const ev = state.activeEvent;
        if (ev.phase === 'warn') {
          eventTimer.textContent = `예고 ${Math.max(0, ev.timer).toFixed(1)}s`;
          if (ev.timer <= 0) {
            ev.phase = 'active';
            ev.timer = ev.def.duration;
            eventBanner.classList.add('active-now');
            stageCard.classList.remove('shake-soft');
            stageCard.classList.add('shake-hard');
            audio.playEventHit(ev.def.kind);
          }
        } else {
          eventTimer.textContent = `지속 ${Math.max(0, ev.timer).toFixed(1)}s`;
          if (ev.def.wobble) {
            state.eventTempOffset = Math.sin(state.animTime * 9.5) * ev.def.wobble;
          } else if (ev.def.drift) {
            setKnob(state.knob + ev.def.drift * Math.sin(state.animTime * 3.1) * dt * 2.1);
            state.eventTempOffset = 0;
          } else {
            state.eventTempOffset += (ev.def.delta - state.eventTempOffset) * Math.min(1, dt * 6);
          }

          if (ev.timer <= 0) {
            state.activeEvent = null;
            state.eventsSurvivedRound += 1;
            hideEventBanner();
            stageCard.classList.remove('shake-soft', 'shake-hard');
            showFloating('수압 방해 돌파! +160', '');
          }
        }
      }

      if (!state.activeEvent) {
        state.eventTempOffset += (0 - state.eventTempOffset) * Math.min(1, dt * 4);
      }

      // Thermal water simulation with pipe lag
      const desired = clamp(knobToTemp(state.knob, round) + state.eventTempOffset, 4, 72);
      const alpha = 1 - Math.exp(-dt / round.lag);
      state.waterTemp += (desired - state.waterTemp) * alpha;

      // Zone check
      const diff = Math.abs(state.waterTemp - round.target);
      state.errorSumRound += diff;
      state.errorCountRound += 1;

      state.inZone = diff <= round.tol;
      if (state.inZone) {
        state.holdTime = Math.min(round.holdReq, state.holdTime + dt);
        audio.playHoldTick(state.holdTime / round.holdReq);
        if (!state.wasInZone) {
          showFloating('오오~ 딱 좋아요! 유지!', '');
        }
      } else {
        // Gentle decay so brief wobbles hurt but don't erase all progress unfairly
        state.holdTime = Math.max(0, state.holdTime - dt * 0.65);
      }
      state.wasInZone = state.inZone;

      // Shock feedback
      if (state.waterTemp >= 49.5) {
        if (state.lastShockFlag !== 1) {
          state.shocksRound += 1;
          state.lastShockFlag = 1;
          audio.playHotShock();
          showFloating('앗뜨거!! 용암물이다!!', 'hot');
        }
      } else if (state.waterTemp <= 21.5) {
        if (state.lastShockFlag !== -1) {
          state.shocksRound += 1;
          state.lastShockFlag = -1;
          audio.playColdShock();
          showFloating('으악!! 북극 얼음물!!', 'cold');
        }
      } else if (Math.abs(state.waterTemp - round.target) < 6) {
        state.lastShockFlag = 0;
      }

      audio.updateWater(true, state.waterTemp, state.inZone);
      updateMetricsDOM();

      if (state.holdTime >= round.holdReq) {
        handleRoundClear();
      } else if (state.timeLeft <= 0) {
        handleRoundFail();
      }
    } else {
      // Gentle idle animation on title
      const idleWave = 38 + Math.sin(state.animTime * 0.8) * 14;
      if (state.phase === 'title') {
        state.waterTemp = idleWave;
      }
      audio.updateWater(false, state.waterTemp, false);
    }

    updateParticles(dt);
  }

  function tempToColor(temp) {
    if (temp <= 18) return { main: '#0284c7', soft: '#7dd3fc', tint: 'rgba(14,165,233,0.18)' };
    if (temp <= 31) return { main: '#0ea5e9', soft: '#bae6fd', tint: 'rgba(56,189,248,0.14)' };
    if (temp <= 36.8) return { main: '#06b6d4', soft: '#a5f3fc', tint: 'rgba(6,182,212,0.12)' };
    if (temp <= 39.5) return { main: '#10b981', soft: '#6ee7b7', tint: 'rgba(16,185,129,0.12)' };
    if (temp <= 46) return { main: '#f97316', soft: '#fdba74', tint: 'rgba(249,115,22,0.14)' };
    return { main: '#ef4444', soft: '#fca5a5', tint: 'rgba(239,68,68,0.2)' };
  }

  function updateParticles(dt) {
    const col = tempToColor(state.waterTemp);
    // Spawn water droplets from showerhead
    const spawnCount = state.phase === 'playing' ? 4 : 2;
    for (let i = 0; i < spawnCount; i++) {
      const spread = (Math.random() - 0.5) * 86;
      state.particles.push({
        x: 220 + spread * 0.6,
        y: 86,
        vx: spread * 1.1 + (Math.random() - 0.5) * 18,
        vy: 195 + Math.random() * 110,
        len: 10 + Math.random() * 11,
        color: state.inZone ? '#34d399' : col.soft,
        alpha: 0.78
      });
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > 325) {
        if (Math.random() < 0.25) {
          state.splashRings.push({ x: p.x, y: 325, r: 2, maxR: 12 + Math.random() * 10, a: 0.5 });
        }
        state.particles.splice(i, 1);
      }
    }

    for (let i = state.splashRings.length - 1; i >= 0; i--) {
      const s = state.splashRings[i];
      s.r += 38 * dt;
      s.a -= 1.15 * dt;
      if (s.a <= 0) state.splashRings.splice(i, 1);
    }

    // Steam or frost puffs depending on temperature
    if (state.waterTemp > 38.5 && Math.random() < (state.waterTemp > 46 ? 0.45 : 0.16)) {
      state.steams.push({
        x: 130 + Math.random() * 180,
        y: 255 + Math.random() * 55,
        vy: -(24 + Math.random() * 28),
        r: 12 + Math.random() * 16,
        a: state.waterTemp > 46 ? 0.42 : 0.22,
        kind: 'steam'
      });
    } else if (state.waterTemp < 24 && Math.random() < 0.25) {
      state.steams.push({
        x: 120 + Math.random() * 200,
        y: 120 + Math.random() * 180,
        vy: 12 + Math.random() * 18,
        r: 5 + Math.random() * 6,
        a: 0.55,
        kind: 'frost'
      });
    }

    for (let i = state.steams.length - 1; i >= 0; i--) {
      const st = state.steams[i];
      st.y += st.vy * dt;
      st.r += (st.kind === 'steam' ? 14 : 0) * dt;
      st.a -= (st.kind === 'steam' ? 0.28 : 0.35) * dt;
      if (st.a <= 0) state.steams.splice(i, 1);
    }
  }

  // ---- Canvas Renderer ----
  function render() {
    const w = canvas.width;
    const h = canvas.height;
    const round = currentRound();
    const col = tempToColor(state.waterTemp);

    // 1. Bathroom tile wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, '#eef7fa');
    wallGrad.addColorStop(1, '#d7ebf0');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Tile lines
    ctx.strokeStyle = 'rgba(14, 116, 144, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= w; x += 55) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 330); ctx.stroke();
    }
    for (let y = 0; y <= 330; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Thermal mood tint
    ctx.fillStyle = col.tint;
    ctx.fillRect(0, 0, w, h);

    // 2. Floor / Drain basin
    const floorGrad = ctx.createLinearGradient(0, 322, 0, h);
    floorGrad.addColorStop(0, '#b9dce6');
    floorGrad.addColorStop(1, '#8fb8c6');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 322, w, h - 322);

    // Drain circle
    ctx.fillStyle = '#5f8796';
    ctx.beginPath();
    ctx.ellipse(220, 342, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334e59';
    for (let dx = -22; dx <= 22; dx += 11) {
      ctx.beginPath();
      ctx.arc(220 + dx, 342, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Water Stream & Splash Rings
    ctx.save();
    for (const p of state.particles) {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.032, p.y - p.len);
      ctx.stroke();
    }
    ctx.restore();

    for (const s of state.splashRings) {
      ctx.strokeStyle = state.inZone ? '#10b981' : col.soft;
      ctx.globalAlpha = Math.max(0, s.a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r, s.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4. Character Face Reacting in the Shower
    drawBatherFace(220, 252, round);

    // 5. Steam / Frost Overlay Particles
    for (const st of state.steams) {
      ctx.globalAlpha = Math.max(0, st.a);
      if (st.kind === 'steam') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(st.x, st.y - st.r);
        ctx.lineTo(st.x + st.r * 0.7, st.y);
        ctx.lineTo(st.x, st.y + st.r);
        ctx.lineTo(st.x - st.r * 0.7, st.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 6. Chrome Showerhead & Pipe
    drawShowerHead(220, 56);

    // 7. Big Digital Thermometer Readout (top-left)
    drawTempBadge(20, 22, round, col);

    // 8. Vertical Thermometer Gauge (right side)
    drawVerticalThermometer(w - 50, 54, 24, 250, round);

    // 9. Interactive Chrome Faucet Lever (bottom center)
    drawFaucetKnob(220, 382);
  }

  function drawShowerHead(cx, cy) {
    // Wall pipe
    ctx.fillStyle = '#64748b';
    roundRectPath(ctx, cx - 10, 0, 20, cy - 8, 6);
    ctx.fill();
    const pipeG = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
    pipeG.addColorStop(0, '#94a3b8');
    pipeG.addColorStop(0.45, '#f8fafc');
    pipeG.addColorStop(1, '#475569');
    ctx.fillStyle = pipeG;
    roundRectPath(ctx, cx - 8, 0, 16, cy - 4, 5);
    ctx.fill();

    // Head dome
    const headG = ctx.createLinearGradient(cx - 64, cy, cx + 64, cy + 32);
    headG.addColorStop(0, '#94a3b8');
    headG.addColorStop(0.35, '#f8fafc');
    headG.addColorStop(0.7, '#cbd5e1');
    headG.addColorStop(1, '#475569');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 6);
    ctx.lineTo(cx + 14, cy - 6);
    ctx.quadraticCurveTo(cx + 62, cy + 4, cx + 62, cy + 24);
    ctx.lineTo(cx - 62, cy + 24);
    ctx.quadraticCurveTo(cx - 62, cy + 4, cx - 14, cy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Nozzle strip
    ctx.fillStyle = '#334155';
    roundRectPath(ctx, cx - 56, cy + 22, 112, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    for (let x = -46; x <= 46; x += 13) {
      ctx.beginPath();
      ctx.arc(cx + x, cy + 26.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBatherFace(cx, cy, round) {
    const t = state.waterTemp;
    const isHot = t > round.target + 4.5;
    const isLava = t > 48;
    const isCold = t < round.target - 4.5;
    const isIce = t < 22;

    const jitterX = (isLava || isIce) ? Math.sin(state.animTime * 48) * 3.5 : (isHot || isCold) ? Math.sin(state.animTime * 24) * 1.4 : 0;
    const jitterY = (isLava || isIce) ? Math.cos(state.animTime * 41) * 2.2 : 0;

    ctx.save();
    ctx.translate(cx + jitterX, cy + jitterY);

    // Aura ring when in golden zone
    if (state.inZone && state.phase === 'playing') {
      const pulse = 58 + Math.sin(state.animTime * 10) * 6;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.fill();
      // Little golden halo
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -54, 28, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shoulders
    ctx.fillStyle = isLava ? '#fca5a5' : isIce ? '#bae6fd' : '#fde2c4';
    ctx.beginPath();
    ctx.ellipse(0, 56, 62, 34, 0, Math.PI, 0, false);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Head
    ctx.fillStyle = isLava ? '#ff9b9b' : isIce ? '#a8dcf8' : state.inZone ? '#ffe7cc' : '#ffdfb8';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.14)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Towel / Hair cap
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -10, 44, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, -40, -24, 80, 14, 7);
    ctx.fill();

    // Cheeks
    ctx.fillStyle = isHot ? 'rgba(239,68,68,0.45)' : isCold ? 'rgba(14,165,233,0.38)' : 'rgba(251,113,133,0.3)';
    ctx.beginPath(); ctx.ellipse(-22, 10, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, 10, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

    // Eyes & mouth expressions
    ctx.strokeStyle = '#1e293b';
    ctx.fillStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    if (state.inZone) {
      // Blissful closed curves ^_^
      ctx.beginPath(); ctx.arc(-15, 2, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(15, 2, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 13, 10, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else if (isLava) {
      // Screaming > < eyes and open O mouth
      ctx.beginPath(); ctx.moveTo(-21, -4); ctx.lineTo(-10, 2); ctx.lineTo(-21, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(21, -4); ctx.lineTo(10, 2); ctx.lineTo(21, 7); ctx.stroke();
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.ellipse(0, 20, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    } else if (isIce) {
      // Shivering wavy mouth + tiny wide eyes
      ctx.beginPath(); ctx.arc(-15, 1, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(15, 1, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-14, -1, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -1, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      for (let mx = -14; mx <= 14; mx += 4) {
        const my = 20 + (mx % 8 === 0 ? -3 : 3);
        if (mx === -14) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      }
      ctx.stroke();
    } else {
      // Focused determined face
      ctx.beginPath(); ctx.arc(-15, 2, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(15, 2, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, 19); ctx.lineTo(9, 19);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTempBadge(x, y, round, col) {
    ctx.save();
    roundRectPath(ctx, x, y, 134, 68, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.lineWidth = state.inZone ? 3 : 2;
    ctx.strokeStyle = state.inZone ? '#10b981' : col.main;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.inZone ? '● 적정 온도 유지!' : '현재 물 온도', x + 13, y + 20);

    ctx.fillStyle = state.inZone ? '#059669' : col.main;
    ctx.font = '900 30px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(`${state.waterTemp.toFixed(1)}°C`, x + 12, y + 53);
    ctx.restore();
  }

  function drawVerticalThermometer(x, y, w, h, round) {
    ctx.save();
    // Housing
    roundRectPath(ctx, x - 6, y - 6, w + 12, h + 12, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,116,144,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Scale 4..72°C
    const minT = 4, maxT = 72;
    const tToY = (t) => y + h - clamp((t - minT) / (maxT - minT), 0, 1) * h;

    // Background gradient tube
    const tubeG = ctx.createLinearGradient(0, y, 0, y + h);
    tubeG.addColorStop(0, '#fecaca');
    tubeG.addColorStop(0.5, '#fef3c7');
    tubeG.addColorStop(1, '#bae6fd');
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = tubeG;
    ctx.fill();

    // Target sweet band
    const topY = tToY(round.target + round.tol);
    const botY = tToY(round.target - round.tol);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.fillRect(x - 3, Math.min(topY, botY), w + 6, Math.max(8, Math.abs(botY - topY)));
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, Math.min(topY, botY), w + 6, Math.max(8, Math.abs(botY - topY)));

    // Current mercury marker arrow
    const curY = tToY(state.waterTemp);
    ctx.fillStyle = state.inZone ? '#059669' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(x - 14, curY);
    ctx.lineTo(x - 2, curY - 7);
    ctx.lineTo(x - 2, curY + 7);
    ctx.closePath();
    ctx.fill();

    // Mercury dot
    roundRectPath(ctx, x + 2, curY - 3, w - 4, 6, 3);
    ctx.fill();

    // Label 38
    ctx.fillStyle = '#047857';
    ctx.font = 'bold 10px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${round.target.toFixed(1)}`, x - 16, (topY + botY) / 2 + 4);
    ctx.restore();
  }

  function drawFaucetKnob(cx, cy) {
    ctx.save();
    // Base plate
    const plateG = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, 42);
    plateG.addColorStop(0, '#f8fafc');
    plateG.addColorStop(0.6, '#cbd5e1');
    plateG.addColorStop(1, '#64748b');
    ctx.fillStyle = plateG;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cold / Hot dots on base plate
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.arc(cx - 22, cy - 6, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(cx + 22, cy - 6, 4.5, 0, Math.PI * 2); ctx.fill();

    // Rotating handle lever
    const angle = state.knob * 1.15; // radians
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const leverG = ctx.createLinearGradient(-10, -40, 10, 8);
    leverG.addColorStop(0, '#ffffff');
    leverG.addColorStop(0.5, '#e2e8f0');
    leverG.addColorStop(1, '#64748b');
    ctx.fillStyle = leverG;
    roundRectPath(ctx, -9, -46, 18, 52, 9);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Helper caption
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.font = 'bold 11px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('레버를 좌우로 드래그', cx, cy + 44);
  }

  function loop(ts) {
    if (!state.lastFrameAt) state.lastFrameAt = ts;
    const dt = Math.min(0.05, (ts - state.lastFrameAt) / 1000);
    state.lastFrameAt = ts;
    step(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Init
  syncMuteUI();
  syncBestUI();
  syncHeartsUI();
  showOverlay('title');
  requestAnimationFrame(loop);
})();
