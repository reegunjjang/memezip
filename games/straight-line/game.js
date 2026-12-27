(function () {
  'use strict';

  const STORAGE_KEY = 'human-ruler-straight-line-v1';
  const TOTAL_ROUNDS = 3;
  const ROUND_META = [
    { id: 0, name: '수평', full: '1라운드 · 수평 직선', tip: '오른쪽 B까지 흔들림 없이 그어보세요' },
    { id: 1, name: '수직', full: '2라운드 · 수직 직선', tip: '아래쪽 B까지 수직으로 내려 그어보세요' },
    { id: 2, name: '대각선', full: '3라운드 · 대각선 직선', tip: '대각선 끝점 B까지 한 번에 연결하세요' },
  ];

  const GRADES = [
    { min: 99.0, code: 'SSS', title: '인간 레이저', tone: 'good', comment: '혹시 화면에 진짜 자 대고 그으셨어요? 양심 자수 요망.' },
    { min: 95.0, code: 'S+', title: '수석 제도사', tone: 'good', comment: '자 없이 이 정도면 손목에 수평계 이식된 수준입니다.' },
    { min: 90.0, code: 'S', title: '강철 손목', tone: 'good', comment: '미세 떨림까지 예술. 건축 도면 바로 맡겨도 됩니다.' },
    { min: 82.0, code: 'A', title: '반듯한 인간', tone: 'good', comment: '연필심 멀쩡합니다. 숨 한 번 참고 다시 도전해 보세요!' },
    { min: 72.0, code: 'B', title: '평범한 손떨림', tone: 'mid', comment: '카페인 한 잔 더 마시기 전까지는 꽤 봐줄 만합니다.' },
    { min: 58.0, code: 'C', title: '출근길 붓글씨', tone: 'mid', comment: '만원 지하철에서 서서 그리신 건 아니죠?' },
    { min: 40.0, code: 'D', title: '심전도 전문가', tone: 'bad', comment: '직선 긋기인데 맥박 그래프를 제출하셨습니다.' },
    { min: 0.0, code: 'F', title: '자유로운 면발', tone: 'bad', comment: '훌륭한 라면 면발입니다. 자 하나 빌려드릴까요?' },
  ];

  function getGrade(score) {
    for (const g of GRADES) {
      if (score >= g.min) return g;
    }
    return GRADES[GRADES.length - 1];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  // Storage helpers
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : null,
          bestGrade: typeof parsed.bestGrade === 'string' ? parsed.bestGrade : null,
          bestRounds: Array.isArray(parsed.bestRounds) ? parsed.bestRounds : [null, null, null],
          plays: typeof parsed.plays === 'number' ? parsed.plays : 0,
        };
      }
    } catch (_) {}
    return { bestScore: null, bestGrade: null, bestRounds: [null, null, null], plays: 0 };
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  // DOM references
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const bestScoreEl = document.getElementById('best-score');
  const bestGradeEl = document.getElementById('best-grade');
  const muteBtn = document.getElementById('mute-btn');
  const iconOn = document.getElementById('icon-sound-on');
  const iconOff = document.getElementById('icon-sound-off');

  const roundPills = Array.from(document.querySelectorAll('.round-pill'));
  const liveDot = document.getElementById('live-dot');
  const liveLabel = document.getElementById('live-label');
  const livePercent = document.getElementById('live-percent');

  const toastEl = document.getElementById('toast');
  const roundCard = document.getElementById('round-card');
  const roundBadge = document.getElementById('round-badge');
  const roundNewBest = document.getElementById('round-new-best');
  const roundScoreEl = document.getElementById('round-score');
  const metaMax = document.getElementById('meta-max');
  const metaRms = document.getElementById('meta-rms');
  const metaTime = document.getElementById('meta-time');
  const roundComment = document.getElementById('round-comment');
  const retryRoundBtn = document.getElementById('retry-round-btn');
  const nextRoundBtn = document.getElementById('next-round-btn');

  const summaryModal = document.getElementById('summary-modal');
  const sumGradeBadge = document.getElementById('sum-grade-badge');
  const sumNewBest = document.getElementById('sum-new-best');
  const sumAvgScore = document.getElementById('sum-avg-score');
  const sumComment = document.getElementById('sum-comment');
  const sumMaxDev = document.getElementById('sum-max-dev');
  const sumRmsDev = document.getElementById('sum-rms-dev');
  const sumTotalTime = document.getElementById('sum-total-time');
  const saveCertBtn = document.getElementById('save-cert-btn');
  const copyResultBtn = document.getElementById('copy-result-btn');
  const restartAllBtn = document.getElementById('restart-all-btn');
  const closeSummaryBtn = document.getElementById('close-summary-btn');

  const quickCertBtn = document.getElementById('quick-cert-btn');
  const resetBoardBtn = document.getElementById('reset-board-btn');

  const audio = window.HumanRulerAudio;

  // Game state
  let persist = loadState();
  let width = 600;
  let height = 420;
  let dpr = 1;

  let currentRound = 0;
  let diagonalSign = -1; // -1 = bottom-left to top-right, 1 = top-left to bottom-right
  let phase = 'idle'; // 'idle' | 'drawing' | 'result'
  let activePointerId = null;

  let targetA = { x: 100, y: 200 };
  let targetB = { x: 500, y: 200 };
  let targetLen = 400;

  let rawPoints = []; // { x, y, t, absD, signedD, u, zone }
  let drawStartTime = 0;
  let lastEval = null;
  let roundResults = [null, null, null];

  // Visual juice
  let pulsePhase = 0;
  let previewFade = 1; // 1 while idle, fades to 0 while drawing
  let scoreAnimStart = 0;
  let scoreAnimTarget = 0;
  let shakeTime = 0;
  let toastTimer = null;
  let particles = [];
  let rafId = null;

  // Sync mute button UI
  function syncMuteUI() {
    const muted = audio.isMuted();
    iconOn.classList.toggle('hidden', muted);
    iconOff.classList.toggle('hidden', !muted);
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? '효과음 켜기' : '효과음 끄기');
  }

  function syncBestUI() {
    if (persist.bestScore !== null) {
      bestScoreEl.textContent = `${persist.bestScore.toFixed(1)}%`;
      bestGradeEl.textContent = persist.bestGrade || getGrade(persist.bestScore).code;
      bestGradeEl.classList.remove('hidden');
    } else {
      bestScoreEl.textContent = '--.-%';
      bestGradeEl.classList.add('hidden');
    }
  }

  function syncRoundPills() {
    roundPills.forEach((pill, i) => {
      pill.classList.toggle('active', i === currentRound);
      const res = roundResults[i];
      pill.classList.toggle('done', !!res);
      const scoreSpan = document.getElementById(`pill-score-${i}`);
      if (scoreSpan) {
        scoreSpan.textContent = res ? `${res.score.toFixed(1)}%` : '—';
      }
    });
    const anyDone = roundResults.some(Boolean);
    quickCertBtn.classList.toggle('hidden', !anyDone);
  }

  function showToast(msg, duration = 2000) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, duration);
  }

  function setLiveChip(label, percentText, zone) {
    liveLabel.textContent = label;
    if (percentText === null) {
      livePercent.classList.add('hidden');
    } else {
      livePercent.textContent = percentText;
      livePercent.classList.remove('hidden');
    }
    liveDot.classList.remove('good', 'mid', 'bad');
    if (zone) liveDot.classList.add(zone);
  }

  // Geometry layout per round
  function computeTargets() {
    const padX = Math.max(46, Math.min(92, width * 0.13));
    const padY = Math.max(58, Math.min(96, height * 0.17));
    const usableW = Math.max(120, width - padX * 2);
    const usableH = Math.max(120, height - padY * 2);
    const cx = width / 2;
    const cy = height / 2 - (phase === 'result' ? Math.min(height > width ? 88 : 44, height * (height > width ? 0.13 : 0.06)) : 0);

    if (currentRound === 0) {
      // Horizontal
      const len = clamp(usableW * 0.9, 180, 680);
      targetA = { x: cx - len / 2, y: cy };
      targetB = { x: cx + len / 2, y: cy };
    } else if (currentRound === 1) {
      // Vertical
      const len = clamp(usableH * 0.88, 180, 480);
      targetA = { x: cx, y: cy - len / 2 };
      targetB = { x: cx, y: cy + len / 2 };
    } else {
      // Diagonal
      const spanX = clamp(usableW * 0.78, 160, 520);
      const spanY = clamp(usableH * 0.78, 140, 380);
      if (diagonalSign < 0) {
        targetA = { x: cx - spanX / 2, y: cy + spanY / 2 };
        targetB = { x: cx + spanX / 2, y: cy - spanY / 2 };
      } else {
        targetA = { x: cx - spanX / 2, y: cy - spanY / 2 };
        targetB = { x: cx + spanX / 2, y: cy + spanY / 2 };
      }
    }
    targetLen = dist(targetA, targetB);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    computeTargets();
    renderFrame(performance.now());
  }

  // Projection onto target segment A -> B
  function projectPoint(x, y) {
    const dx = targetB.x - targetA.x;
    const dy = targetB.y - targetA.y;
    const len2 = dx * dx + dy * dy;
    const u = ((x - targetA.x) * dx + (y - targetA.y) * dy) / len2;
    const signedD = ((x - targetA.x) * dy - (y - targetA.y) * dx) / targetLen;
    let absD;
    if (u < 0) {
      absD = Math.hypot(x - targetA.x, y - targetA.y);
    } else if (u > 1) {
      absD = Math.hypot(x - targetB.x, y - targetB.y);
    } else {
      absD = Math.abs(signedD);
    }
    return { u, signedD, absD };
  }

  function zoneForDeviation(absD) {
    const norm = absD / targetLen;
    if (norm <= 0.011 || absD <= 3.2) return 'good';
    if (norm <= 0.029 || absD <= 10.5) return 'mid';
    return 'bad';
  }

  function zoneColorHex(zone) {
    if (zone === 'good') return '#0d9f6e';
    if (zone === 'mid') return '#d97706';
    return '#dc2626';
  }

  // Resample polyline uniformly by arc length so pauses don't bias RMS
  function resamplePoints(pts, sampleCount) {
    if (pts.length < 2) return pts.slice();
    const cum = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(total);
    }
    if (total < 1) return pts.slice();
    const out = [];
    let j = 1;
    for (let k = 0; k < sampleCount; k++) {
      const targetD = (k / (sampleCount - 1)) * total;
      while (j < cum.length - 1 && cum[j] < targetD) j++;
      const d0 = cum[j - 1];
      const d1 = cum[j];
      const t = d1 > d0 ? (targetD - d0) / (d1 - d0) : 0;
      out.push({
        x: pts[j - 1].x + (pts[j].x - pts[j - 1].x) * t,
        y: pts[j - 1].y + (pts[j].y - pts[j - 1].y) * t,
      });
    }
    return out;
  }

  function evaluateStroke(pts, elapsedSec) {
    let pathLen = 0;
    let maxU = -1;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) pathLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const pr = projectPoint(pts[i].x, pts[i].y);
      if (pr.u > maxU) maxU = pr.u;
    }

    const lastPt = pts[pts.length - 1];
    const endDist = dist(lastPt, targetB);
    const startDist = dist(pts[0], targetA);

    // Uniformly resample 120 points for fair RMS and peak deviation
    const sampled = resamplePoints(pts, 120);
    let sqSum = 0;
    let maxDev = 0;
    let worstPt = { x: pts[0].x, y: pts[0].y, u: 0, signedD: 0, absD: 0 };

    for (const sp of sampled) {
      const pr = projectPoint(sp.x, sp.y);
      sqSum += pr.absD * pr.absD;
      if (pr.absD > maxDev) {
        maxDev = pr.absD;
        worstPt = { x: sp.x, y: sp.y, u: pr.u, signedD: pr.signedD, absD: pr.absD };
      }
    }

    const rms = Math.sqrt(sqSum / sampled.length);
    const rmsNorm = rms / targetLen;
    const maxNorm = maxDev / targetLen;
    const rawErr = rmsNorm * 0.72 + maxNorm * 0.28;

    let score = 100 * Math.exp(-5.4 * rawErr);

    // Gentle penalty for zigzag backtracking
    const detourRatio = pathLen / targetLen;
    if (detourRatio > 1.035) {
      score -= Math.min(28, (detourRatio - 1.035) * 90);
    }

    // Small penalty if stopped short or overshot B beyond generous tolerance
    const endTol = Math.max(14, targetLen * 0.04);
    if (endDist > endTol) {
      score -= ((endDist - endTol) / targetLen) * 85;
    }
    // Small penalty if started slightly off A
    const startTol = Math.max(14, targetLen * 0.04);
    if (startDist > startTol) {
      score -= ((startDist - startTol) / targetLen) * 40;
    }

    score = Math.round(clamp(score, 0, 100) * 10) / 10;

    // Normalize points relative to AB for resize-safe rendering & certificate export
    const ux = (targetB.x - targetA.x) / targetLen;
    const uy = (targetB.y - targetA.y) / targetLen;
    const nx = -uy;
    const ny = ux;
    const normPts = resamplePoints(pts, 96).map((p) => {
      const rx = p.x - targetA.x;
      const ry = p.y - targetA.y;
      return {
        u: (rx * ux + ry * uy) / targetLen,
        v: (rx * nx + ry * ny) / targetLen,
      };
    });

    const worstProj = projectPoint(worstPt.x, worstPt.y);
    const closestX = targetA.x + (targetB.x - targetA.x) * clamp(worstProj.u, 0, 1);
    const closestY = targetA.y + (targetB.y - targetA.y) * clamp(worstProj.u, 0, 1);

    return {
      score,
      grade: getGrade(score),
      rmsPx: rms,
      maxDevPx: maxDev,
      elapsedSec: Math.max(0.1, elapsedSec),
      pathLen,
      maxU,
      endDist,
      normPts,
      worstNorm: {
        u: worstProj.u,
        v: ((worstPt.x - targetA.x) * nx + (worstPt.y - targetA.y) * ny) / targetLen,
      },
      worstPt,
      worstClosest: { x: closestX, y: closestY },
    };
  }

  function quickLiveScore(pts) {
    if (pts.length < 2) return 100;
    let sqSum = 0;
    let maxD = 0;
    for (const p of pts) {
      sqSum += p.absD * p.absD;
      if (p.absD > maxD) maxD = p.absD;
    }
    const rms = Math.sqrt(sqSum / pts.length);
    const rawErr = (rms / targetLen) * 0.72 + (maxD / targetLen) * 0.28;
    return clamp(100 * Math.exp(-5.4 * rawErr), 0, 100);
  }

  // Particles for laser-straight feedback
  function spawnSpark(x, y, color) {
    if (particles.length > 50) return;
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 44,
      vy: (Math.random() - 0.5) * 44 - 10,
      life: 1,
      size: 2 + Math.random() * 2.5,
      color,
    });
  }

  function spawnFinishBurst(x, y, score) {
    const count = score >= 90 ? 22 : score >= 72 ? 12 : 6;
    const colors = score >= 90 ? ['#0d9f6e', '#d4a135', '#183153'] : score >= 72 ? ['#d97706', '#183153'] : ['#dc2626', '#4a607d'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 65 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        size: 3 + Math.random() * 3.5,
        color: colors[i % colors.length],
      });
    }
  }

  // Pointer handling
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (!summaryModal.classList.contains('hidden')) return;
    if (phase === 'drawing') return;

    const pos = getCanvasPos(e);
    const startRadius = Math.max(42, Math.min(58, targetLen * 0.16));

    // If result card is open and user clicks near A, let them immediately redraw!
    if (phase === 'result') {
      if (dist(pos, targetA) > startRadius) return;
      roundCard.classList.add('hidden');
      computeTargets();
    }

    if (dist(pos, targetA) > startRadius) {
      shakeTime = 0.28;
      audio.playHint();
      showToast('파란 시작점 A에서 출발해 B까지 그어주세요!');
      return;
    }

    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    activePointerId = e.pointerId;
    phase = 'drawing';
    rawPoints = [];
    lastEval = null;
    drawStartTime = performance.now();
    roundCard.classList.add('hidden');
    toastEl.classList.add('hidden');

    const pr = projectPoint(pos.x, pos.y);
    const zone = zoneForDeviation(pr.absD);
    rawPoints.push({ x: pos.x, y: pos.y, t: drawStartTime, ...pr, zone });

    audio.playStartPin();
    audio.startScratch();
    setLiveChip('측정 중', '100.0%', 'good');
  }

  function handlePointerMove(e) {
    if (phase !== 'drawing' || e.pointerId !== activePointerId) return;
    e.preventDefault();

    const pos = getCanvasPos(e);
    const now = performance.now();
    const prev = rawPoints[rawPoints.length - 1];
    const segDist = Math.hypot(pos.x - prev.x, pos.y - prev.y);
    if (segDist < 1.2) return;

    const dt = Math.max(1, now - prev.t) / 1000;
    const speed = segDist / dt;

    const pr = projectPoint(pos.x, pos.y);
    const zone = zoneForDeviation(pr.absD);
    rawPoints.push({ x: pos.x, y: pos.y, t: now, ...pr, zone });

    audio.updateScratch(speed, zone);

    const live = quickLiveScore(rawPoints);
    setLiveChip('측정 중', `${live.toFixed(1)}%`, zone);

    if (zone === 'good' && Math.random() < 0.35) {
      spawnSpark(pos.x, pos.y, '#0d9f6e');
    } else if (zone === 'bad' && Math.random() < 0.2) {
      spawnSpark(pos.x, pos.y, '#dc2626');
    }
  }

  function finishStroke(e) {
    if (phase !== 'drawing') return;
    if (e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
    audio.stopScratch();
    activePointerId = null;

    if (e && e.pointerId !== undefined) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }

    const elapsedSec = (performance.now() - drawStartTime) / 1000;
    let totalLen = 0;
    let maxU = 0;
    for (let i = 0; i < rawPoints.length; i++) {
      if (i > 0) totalLen += Math.hypot(rawPoints[i].x - rawPoints[i - 1].x, rawPoints[i].y - rawPoints[i - 1].y);
      if (rawPoints[i].u > maxU) maxU = rawPoints[i].u;
    }

    // Require genuine attempt reaching near B
    if (rawPoints.length < 4 || maxU < 0.7 || totalLen < targetLen * 0.65) {
      phase = 'idle';
      rawPoints = [];
      previewFade = 1;
      shakeTime = 0.28;
      audio.playHint();
      setLiveChip('A → B 드래그', null, null);
      showToast('끝점 B까지 한 번에 이어 그어주세요!');
      return;
    }

    const evalRes = evaluateStroke(rawPoints, elapsedSec);
    lastEval = evalRes;
    roundResults[currentRound] = evalRes;
    phase = 'result';

    // Update persistent per-round best
    let isNewBest = false;
    const prevRoundBest = persist.bestRounds[currentRound];
    if (prevRoundBest === null || evalRes.score > prevRoundBest) {
      persist.bestRounds[currentRound] = evalRes.score;
      if (persist.bestScore === null || evalRes.score > persist.bestScore) {
        isNewBest = true;
      }
      saveState(persist);
    }

    // Update overall best when all 3 rounds complete; on first partial round show it until 3-round run finishes
    if (roundResults.every(Boolean)) {
      const avg = roundResults.reduce((s, r) => s + r.score, 0) / TOTAL_ROUNDS;
      const roundedAvg = Math.round(avg * 10) / 10;
      const wasFirstFullRun = persist.plays === 0;
      persist.plays += 1;
      if (wasFirstFullRun || persist.bestScore === null || roundedAvg > persist.bestScore) {
        persist.bestScore = roundedAvg;
        persist.bestGrade = getGrade(roundedAvg).code;
        isNewBest = true;
      }
      saveState(persist);
      syncBestUI();
    } else if (persist.plays === 0 && (persist.bestScore === null || evalRes.score > persist.bestScore)) {
      persist.bestScore = evalRes.score;
      persist.bestGrade = evalRes.grade.code;
      saveState(persist);
      syncBestUI();
    }

    syncRoundPills();
    audio.playVerdict(evalRes.score);
    spawnFinishBurst(targetB.x, targetB.y, evalRes.score);

    // Populate round result card
    roundBadge.textContent = `${evalRes.grade.code} · ${evalRes.grade.title}`;
    roundBadge.className = `grade-badge ${evalRes.grade.tone}`;
    roundNewBest.classList.toggle('hidden', !isNewBest);
    roundComment.textContent = evalRes.grade.comment;
    metaMax.textContent = `±${evalRes.maxDevPx.toFixed(1)}px`;
    metaRms.textContent = `${evalRes.rmsPx.toFixed(1)}px`;
    metaTime.textContent = `${evalRes.elapsedSec.toFixed(1)}초`;

    const allDone = roundResults.every(Boolean);
    if (allDone) {
      nextRoundBtn.textContent = '종합 인증서 보기 →';
    } else if (currentRound < TOTAL_ROUNDS - 1) {
      nextRoundBtn.textContent = `${ROUND_META[currentRound + 1].name} 라운드 →`;
    } else {
      const firstEmpty = roundResults.findIndex((r) => !r);
      nextRoundBtn.textContent = firstEmpty >= 0 ? `${ROUND_META[firstEmpty].name} 라운드 →` : '종합 인증서 보기 →';
    }

    scoreAnimStart = performance.now();
    scoreAnimTarget = evalRes.score;
    roundScoreEl.textContent = `${evalRes.score.toFixed(1)}%`;
    roundCard.classList.remove('hidden');
    setLiveChip('측정 완료', `${evalRes.score.toFixed(1)}%`, evalRes.grade.tone);
  }

  function resetCurrentRound() {
    audio.stopScratch();
    phase = 'idle';
    rawPoints = [];
    lastEval = null;
    activePointerId = null;
    previewFade = 1;
    particles = [];
    roundCard.classList.add('hidden');
    computeTargets();
    setLiveChip('A → B 드래그', null, null);
  }

  function switchRound(index) {
    currentRound = clamp(index, 0, TOTAL_ROUNDS - 1);
    const existing = roundResults[currentRound];
    roundCard.classList.add('hidden');
    audio.stopScratch();
    activePointerId = null;
    particles = [];

    if (existing) {
      phase = 'result';
      lastEval = existing;
      rawPoints = [];
      computeTargets();
      roundBadge.textContent = `${existing.grade.code} · ${existing.grade.title}`;
      roundBadge.className = `grade-badge ${existing.grade.tone}`;
      roundNewBest.classList.add('hidden');
      roundScoreEl.textContent = `${existing.score.toFixed(1)}%`;
      roundComment.textContent = existing.grade.comment;
      metaMax.textContent = `±${existing.maxDevPx.toFixed(1)}px`;
      metaRms.textContent = `${existing.rmsPx.toFixed(1)}px`;
      metaTime.textContent = `${existing.elapsedSec.toFixed(1)}초`;
      scoreAnimStart = 0;
      const allDone = roundResults.every(Boolean);
      nextRoundBtn.textContent = allDone ? '종합 인증서 보기 →' : `${ROUND_META[(currentRound + 1) % TOTAL_ROUNDS].name} 라운드 →`;
      roundCard.classList.remove('hidden');
      setLiveChip('측정 완료', `${existing.score.toFixed(1)}%`, existing.grade.tone);
    } else {
      resetCurrentRound();
    }
    syncRoundPills();
  }

  function buildCertificatePayload() {
    const done = roundResults.filter(Boolean);
    const avgScore = done.length
      ? Math.round((done.reduce((s, r) => s + r.score, 0) / done.length) * 10) / 10
      : 0;
    const maxDevPx = done.length ? Math.max(...done.map((r) => r.maxDevPx)) : 0;
    const avgRmsPx = done.length ? done.reduce((s, r) => s + r.rmsPx, 0) / done.length : 0;
    const totalTime = done.reduce((s, r) => s + r.elapsedSec, 0);
    const bestScore = Math.max(avgScore, persist.bestScore || 0);
    return {
      avgScore,
      grade: getGrade(avgScore),
      maxDevPx,
      avgRmsPx,
      totalTime,
      bestScore,
      rounds: roundResults,
      completedCount: done.length,
    };
  }

  function drawSummaryMiniCanvases(payload) {
    const kinds = [0, 1, 2];
    kinds.forEach((idx) => {
      const box = document.getElementById(`sum-r-${idx}`);
      if (!box) return;
      const mc = box.querySelector('.mini-canvas');
      const scoreEl = box.querySelector('.sr-score');
      const rData = payload.rounds[idx];
      scoreEl.textContent = rData ? `${rData.score.toFixed(1)}%` : '미측정';

      const mctx = mc.getContext('2d');
      const mw = mc.width;
      const mh = mc.height;
      mctx.clearRect(0, 0, mw, mh);
      mctx.fillStyle = '#f6f2e9';
      mctx.fillRect(0, 0, mw, mh);

      // Subtle grid
      mctx.strokeStyle = 'rgba(24, 49, 83, 0.08)';
      mctx.lineWidth = 1;
      for (let gx = 20; gx < mw; gx += 20) {
        mctx.beginPath();
        mctx.moveTo(gx, 0);
        mctx.lineTo(gx, mh);
        mctx.stroke();
      }
      for (let gy = 20; gy < mh; gy += 20) {
        mctx.beginPath();
        mctx.moveTo(0, gy);
        mctx.lineTo(mw, gy);
        mctx.stroke();
      }

      let ax, ay, bx, by;
      if (idx === 0) {
        ax = 20; ay = mh / 2; bx = mw - 20; by = mh / 2;
      } else if (idx === 1) {
        ax = mw / 2; ay = 14; bx = mw / 2; by = mh - 14;
      } else {
        ax = 28; ay = mh - 16; bx = mw - 28; by = 16;
      }
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      // Dashed ideal
      mctx.save();
      mctx.strokeStyle = 'rgba(24, 49, 83, 0.42)';
      mctx.lineWidth = 1.5;
      mctx.setLineDash([4, 4]);
      mctx.beginPath();
      mctx.moveTo(ax, ay);
      mctx.lineTo(bx, by);
      mctx.stroke();
      mctx.restore();

      if (rData && rData.normPts && rData.normPts.length > 1) {
        const vScale = len * 0.9;
        mctx.lineCap = 'round';
        mctx.lineWidth = 3;
        for (let i = 1; i < rData.normPts.length; i++) {
          const p0 = rData.normPts[i - 1];
          const p1 = rData.normPts[i];
          const x0 = ax + ux * (p0.u * len) + nx * (p0.v * vScale);
          const y0 = ay + uy * (p0.u * len) + ny * (p0.v * vScale);
          const x1 = ax + ux * (p1.u * len) + nx * (p1.v * vScale);
          const y1 = ay + uy * (p1.u * len) + ny * (p1.v * vScale);
          const err = Math.max(Math.abs(p0.v), Math.abs(p1.v));
          mctx.strokeStyle = err <= 0.011 ? '#0d9f6e' : err <= 0.029 ? '#d97706' : '#dc2626';
          mctx.beginPath();
          mctx.moveTo(x0, y0);
          mctx.lineTo(x1, y1);
          mctx.stroke();
        }
      }

      mctx.fillStyle = '#183153';
      mctx.beginPath();
      mctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#dc2626';
      mctx.beginPath();
      mctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      mctx.fill();
    });
  }

  function openSummary() {
    const payload = buildCertificatePayload();
    if (payload.completedCount === 0) {
      showToast('먼저 한 번 이상 직선을 그어주세요!');
      return;
    }

    const isBest = payload.completedCount === TOTAL_ROUNDS &&
      persist.bestScore !== null &&
      payload.avgScore >= persist.bestScore;

    sumGradeBadge.textContent = `${payload.grade.code} · ${payload.grade.title}`;
    sumGradeBadge.className = `grade-badge lg ${payload.grade.tone}`;
    sumNewBest.classList.toggle('hidden', !isBest);
    sumAvgScore.textContent = `${payload.avgScore.toFixed(1)}%`;
    sumComment.textContent = payload.grade.comment;
    sumMaxDev.textContent = `±${payload.maxDevPx.toFixed(1)}px`;
    sumRmsDev.textContent = `${payload.avgRmsPx.toFixed(1)}px`;
    sumTotalTime.textContent = `${payload.totalTime.toFixed(1)}초`;

    drawSummaryMiniCanvases(payload);
    summaryModal.classList.remove('hidden');
  }

  function restartAll() {
    roundResults = [null, null, null];
    diagonalSign = -diagonalSign;
    summaryModal.classList.add('hidden');
    currentRound = 0;
    resetCurrentRound();
    syncRoundPills();
    showToast('새 챌린지 시작! A → B 직선을 그어보세요');
  }

  // Drawing helpers
  function drawGrid() {
    ctx.fillStyle = '#fbf9f4';
    ctx.fillRect(0, 0, width, height);

    const minor = 20;
    const major = 100;

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.06)';
    ctx.beginPath();
    for (let x = 0; x < width; x += minor) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y < height; y += minor) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(24, 49, 83, 0.13)';
    ctx.beginPath();
    for (let x = 0; x < width; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y < height; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // Subtle corner registration marks (drafting sheet vibe)
    const m = 12;
    const l = 14;
    ctx.strokeStyle = 'rgba(24, 49, 83, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
    ctx.moveTo(width - m - l, m); ctx.lineTo(width - m, m); ctx.lineTo(width - m, m + l);
    ctx.moveTo(m, height - m - l); ctx.lineTo(m, height - m); ctx.lineTo(m + l, height - m);
    ctx.moveTo(width - m - l, height - m); ctx.lineTo(width - m, height - m); ctx.lineTo(width - m, height - m - l);
    ctx.stroke();
  }

  function drawStageHeader() {
    const info = ROUND_META[currentRound];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(24, 49, 83, 0.8)';
    ctx.font = '800 14px "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(info.full, width / 2, 16);

    if (phase === 'idle') {
      ctx.fillStyle = 'rgba(74, 96, 125, 0.9)';
      ctx.font = '600 12.5px "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.fillText(info.tip, width / 2, 37);
    }
    ctx.restore();
  }

  function drawPin(pt, label, fillColor, isPulsing) {
    if (isPulsing) {
      const r = 16 + Math.sin(pulsePhase) * 6;
      const alpha = 0.25 + (Math.sin(pulsePhase) + 1) * 0.1;
      ctx.save();
      ctx.fillStyle = fillColor;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = fillColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Main pin circle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = fillColor;
    ctx.stroke();

    ctx.fillStyle = fillColor;
    ctx.font = '900 13px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pt.x, pt.y + 0.5);
  }

  function drawPencilTip(pt, zone) {
    const color = zoneColorHex(zone);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    // Crisp ring indicator
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    // Tilted pencil silhouette above touch point
    ctx.globalAlpha = 0.92;
    ctx.rotate(-0.68);
    // Graphite tip
    ctx.fillStyle = '#1f242d';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(4, -10);
    ctx.lineTo(-4, -10);
    ctx.closePath();
    ctx.fill();
    // Wood cone
    ctx.fillStyle = '#ebd1a7';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(4, -10);
    ctx.lineTo(6, -18);
    ctx.lineTo(-6, -18);
    ctx.closePath();
    ctx.fill();
    // Yellow body
    ctx.fillStyle = '#e5b84b';
    ctx.fillRect(-6, -42, 12, 24);
    ctx.strokeStyle = '#183153';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-6, -42, 12, 24);
    // Eraser ferrule
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(-6, -46, 12, 4);
    ctx.fillStyle = '#e07a7a';
    ctx.fillRect(-6, -52, 12, 6);
    ctx.restore();
  }

  function getStrokeScreenPointsFromEval(ev) {
    const ux = (targetB.x - targetA.x) / targetLen;
    const uy = (targetB.y - targetA.y) / targetLen;
    const nx = -uy;
    const ny = ux;
    return ev.normPts.map((np) => ({
      x: targetA.x + ux * (np.u * targetLen) + nx * (np.v * targetLen),
      y: targetA.y + uy * (np.u * targetLen) + ny * (np.v * targetLen),
      absD: Math.abs(np.v) * targetLen,
      zone: zoneForDeviation(Math.abs(np.v) * targetLen),
    }));
  }

  function renderFrame(now) {
    pulsePhase += 0.08;
    if (phase === 'idle') {
      previewFade = Math.min(1, previewFade + 0.08);
    } else if (phase === 'drawing') {
      previewFade = Math.max(0, previewFade - 0.14);
    }

    // Score roll-up animation
    if (phase === 'result' && scoreAnimStart > 0) {
      const t = Math.min(1, (now - scoreAnimStart) / 420);
      const ease = 1 - Math.pow(1 - t, 3);
      roundScoreEl.textContent = `${(scoreAnimTarget * ease).toFixed(1)}%`;
      if (t >= 1) scoreAnimStart = 0;
    }

    ctx.save();
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - 0.016);
      const mag = shakeTime * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawGrid();
    drawStageHeader();

    // Ideal preview line (faint while idle, hidden while drawing so you can't cheat by tracing, crisp dashed on result)
    if (phase === 'idle' && previewFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = previewFade * 0.24;
      ctx.strokeStyle = '#183153';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(targetA.x, targetA.y);
      ctx.lineTo(targetB.x, targetB.y);
      ctx.stroke();
      ctx.restore();

      // Subtle directional chevron hint in center
      const mx = (targetA.x + targetB.x) / 2;
      const my = (targetA.y + targetB.y) / 2;
      const ang = Math.atan2(targetB.y - targetA.y, targetB.x - targetA.x);
      ctx.save();
      ctx.translate(mx + Math.cos(ang) * Math.sin(pulsePhase * 0.7) * 8, my + Math.sin(ang) * Math.sin(pulsePhase * 0.7) * 8);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.28 * previewFade;
      ctx.strokeStyle = '#183153';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -7);
      ctx.lineTo(4, 0);
      ctx.lineTo(-6, 7);
      ctx.stroke();
      ctx.restore();
    }

    if (phase === 'drawing' && rawPoints.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      for (let i = 1; i < rawPoints.length; i++) {
        const p0 = rawPoints[i - 1];
        const p1 = rawPoints[i];
        ctx.strokeStyle = zoneColorHex(p1.zone);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (phase === 'result' && lastEval) {
      const pts = getStrokeScreenPointsFromEval(lastEval);

      // Subtle translucent error polygon fill between stroke and ideal line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(targetA.x, targetA.y);
      for (const p of pts) ctx.lineTo(p.x, p.y);
      ctx.lineTo(targetB.x, targetB.y);
      ctx.closePath();
      ctx.fillStyle = lastEval.score >= 90 ? 'rgba(13, 159, 110, 0.10)' : 'rgba(220, 38, 38, 0.10)';
      ctx.fill();
      ctx.restore();

      // Dashed ideal reference line
      ctx.save();
      ctx.strokeStyle = 'rgba(24, 49, 83, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(targetA.x, targetA.y);
      ctx.lineTo(targetB.x, targetB.y);
      ctx.stroke();
      ctx.restore();

      // Player's stroke color-coded
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5.5;
      for (let i = 1; i < pts.length; i++) {
        ctx.strokeStyle = zoneColorHex(pts[i].zone);
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      ctx.restore();

      // Worst error perpendicular whisker & callout
      if (lastEval.maxDevPx >= 1.0 && lastEval.worstNorm) {
        const ux = (targetB.x - targetA.x) / targetLen;
        const uy = (targetB.y - targetA.y) / targetLen;
        const nx = -uy;
        const ny = ux;
        const wu = lastEval.worstNorm.u;
        const wv = lastEval.worstNorm.v;
        const wx = targetA.x + ux * (wu * targetLen) + nx * (wv * targetLen);
        const wy = targetA.y + uy * (wu * targetLen) + ny * (wv * targetLen);
        const cx = targetA.x + ux * (clamp(wu, 0, 1) * targetLen);
        const cy = targetA.y + uy * (clamp(wu, 0, 1) * targetLen);

        ctx.save();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(wx, wy);
        ctx.stroke();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
        ctx.fill();

        const label = `±${lastEval.maxDevPx.toFixed(1)}px`;
        ctx.font = '800 11.5px "Noto Sans CJK KR", sans-serif';
        const tw = ctx.measureText(label).width + 12;
        const ox = wx + (wv >= 0 ? nx : -nx) * 20;
        const oy = wy + (wv >= 0 ? ny : -ny) * 20;
        const lx = clamp(ox, tw / 2 + 8, width - tw / 2 - 8);
        const ly = clamp(oy, 56, height - 180);

        ctx.fillStyle = '#183153';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(lx - tw / 2, ly - 10, tw, 20, 6) : ctx.rect(lx - tw / 2, ly - 10, tw, 20);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx, ly + 0.5);
        ctx.restore();
      }
    }

    // Pins A & B
    drawPin(targetA, 'A', '#183153', phase === 'idle');
    drawPin(targetB, 'B', '#dc2626', phase === 'drawing');

    // Pencil nib while drawing
    if (phase === 'drawing' && rawPoints.length > 0) {
      const tip = rawPoints[rawPoints.length - 1];
      drawPencilTip(tip, tip.zone);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * 0.016;
      pt.y += pt.vy * 0.016;
      pt.life -= 0.035;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * pt.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  // Event listeners
  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove, { passive: false });
  window.addEventListener('pointerup', finishStroke);
  window.addEventListener('pointercancel', finishStroke);

  muteBtn.addEventListener('click', () => {
    audio.toggleMute();
    syncMuteUI();
  });

  roundPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = Number(pill.dataset.round);
      switchRound(idx);
    });
  });

  retryRoundBtn.addEventListener('click', () => {
    resetCurrentRound();
  });

  nextRoundBtn.addEventListener('click', () => {
    if (roundResults.every(Boolean)) {
      openSummary();
      return;
    }
    const nextIdx = roundResults.findIndex((r, idx) => idx > currentRound && !r);
    if (nextIdx >= 0) {
      switchRound(nextIdx);
    } else {
      const anyEmpty = roundResults.findIndex((r) => !r);
      if (anyEmpty >= 0) switchRound(anyEmpty);
      else openSummary();
    }
  });

  saveCertBtn.addEventListener('click', async () => {
    const payload = buildCertificatePayload();
    audio.playStamp();
    saveCertBtn.disabled = true;
    const origText = saveCertBtn.innerHTML;
    saveCertBtn.textContent = '인증서 생성 중...';
    try {
      const info = await window.HumanRulerCert.downloadCertificate(payload);
      showToast(`인증서 저장 완료 (${info.filename})`);
    } catch (_) {
      showToast('이미지 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      saveCertBtn.disabled = false;
      saveCertBtn.innerHTML = origText;
    }
  });

  copyResultBtn.addEventListener('click', async () => {
    const p = buildCertificatePayload();
    const lines = [
      `[인간 자: 100% 직선 긋기 챌린지]`,
      `종합 정확도: ${p.avgScore.toFixed(1)}% (${p.grade.code} · ${p.grade.title})`,
      `수평 ${p.rounds[0] ? p.rounds[0].score.toFixed(1) + '%' : '-'} / 수직 ${p.rounds[1] ? p.rounds[1].score.toFixed(1) + '%' : '-'} / 대각선 ${p.rounds[2] ? p.rounds[2].score.toFixed(1) + '%' : '-'}`,
      `"${p.grade.comment}"`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      showToast('결과 문구가 복사되었습니다!');
    } catch (_) {
      showToast('복사를 지원하지 않는 환경입니다.');
    }
  });

  restartAllBtn.addEventListener('click', restartAll);
  closeSummaryBtn.addEventListener('click', () => {
    summaryModal.classList.add('hidden');
  });

  quickCertBtn.addEventListener('click', openSummary);
  resetBoardBtn.addEventListener('click', () => {
    resetCurrentRound();
    showToast('현재 라운드 초기화 완료');
  });

  // Keyboard shortcuts for desktop convenience
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
      syncMuteUI();
    } else if (e.key === 'r' || e.key === 'R') {
      if (summaryModal.classList.contains('hidden')) resetCurrentRound();
    } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'result' && summaryModal.classList.contains('hidden')) {
      e.preventDefault();
      nextRoundBtn.click();
    } else if (e.key === 'Escape' && !summaryModal.classList.contains('hidden')) {
      summaryModal.classList.add('hidden');
    }
  });

  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(canvas);
  }

  // Expose minimal state getter for quick inspection without cheating
  window.__humanRulerState = () => ({
    currentRound,
    phase,
    targetA,
    targetB,
    roundScores: roundResults.map((r) => (r ? r.score : null)),
    bestScore: persist.bestScore,
    muted: audio.isMuted(),
  });

  // Boot
  syncMuteUI();
  syncBestUI();
  syncRoundPills();
  resize();
  if (!rafId) rafId = requestAnimationFrame(loop);
})();
