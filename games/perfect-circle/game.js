(() => {
  const BEST_KEY = 'perfect_circle_best_v1';
  const TRIES_KEY = 'perfect_circle_tries_v1';

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');

  const bestScoreEl = document.getElementById('best-score');
  const muteBtn = document.getElementById('mute-btn');
  const soundOnIcon = document.getElementById('icon-sound-on');
  const soundOffIcon = document.getElementById('icon-sound-off');

  const idleGuide = document.getElementById('idle-guide');
  const liveReadout = document.getElementById('live-readout');
  const livePercentEl = document.getElementById('live-percent');
  const liveTagEl = document.getElementById('live-tag');

  const resultPanel = document.getElementById('result-panel');
  const resultBadgeEl = document.getElementById('result-badge');
  const newBestPill = document.getElementById('new-best-pill');
  const resultScoreEl = document.getElementById('result-score');
  const resultCommentEl = document.getElementById('result-comment');
  const resultMetaEl = document.getElementById('result-meta');
  const metaTimeEl = document.getElementById('meta-time');
  const metaDevEl = document.getElementById('meta-dev');
  const metaTriesEl = document.getElementById('meta-tries');
  const retryBtn = document.getElementById('retry-btn');
  const certBtn = document.getElementById('cert-btn');
  const toastEl = document.getElementById('toast');

  let viewW = 0;
  let viewH = 0;
  let cx = 0;
  let cy = 0;
  let dpr = 1;

  let bestScore = loadNumber(BEST_KEY, 0);
  let totalTries = loadNumber(TRIES_KEY, 0);

  let state = 'idle'; // 'idle' | 'drawing' | 'result'
  let activePointerId = null;
  let points = [];
  let refRadius = 0;
  let sumR = 0;
  let prevTheta = 0;
  let unwrappedAngle = 0;
  let totalPathLen = 0;
  let weightedErrSq = 0;
  let totalWeight = 0;
  let maxErrSeen = 0;
  let minRadiusSeen = Infinity;
  let startTime = 0;
  let lastMoveTime = 0;
  let lastResult = null;
  let toastTimer = null;
  let slowCheckTimer = null;
  let pulsePhase = 0;
  let rafId = 0;

  const FAIL_COPY = {
    too_small: [
      '점 찍으셨어요? 🔬 현미경으로도 원이 안 보입니다!',
      '너무 쪼그라들었어요! 🤏 좁쌀만 한 원은 반칙입니다.',
      '개미 전용 회전교차로인가요? 중앙 점 바깥에서 크게 그려보세요!'
    ],
    too_slow: [
      '거북이도 하품했어요 🐢 한 번에 휙! 속도를 조금만 내보세요.',
      '조심성 만점, 속도 0점! ⏳ 커피 식기 전에 그려주세요.',
      '슬로우 모션 챌린지가 아닙니다! 조금만 더 과감하게!'
    ],
    not_closed: [
      '마지막 마무리가 아쉬워요! 🚪 문 좀 꼭 닫고 나가세요.',
      '원이 아니라 C자 컵이 됐네요 ☕ 끝까지 이어주세요!',
      '아! 99% 왔는데 시작점과 못 만났어요 😭'
    ],
    off_center: [
      '중앙 점(●)을 감싸서 그려야 해요! 점이 외로워합니다 🎯',
      '중앙 점 관통은 반칙! 점을 중심으로 둥글게 감싸주세요.'
    ],
    over_loop: [
      '한 바퀴만 그리세요! 🌀 팽이 돌리기 대회가 아닙니다.'
    ]
  };

  function loadNumber(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0 ? num : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveNumber(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (_) {}
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2400);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  // Green (#22e58a) -> Yellow (#ffd23f) -> Red (#ff4d5a)
  function errorToColor(err) {
    const G = [34, 229, 138];
    const Y = [255, 210, 63];
    const R = [255, 77, 90];
    if (err <= 0.024) return 'rgb(34, 229, 138)';
    if (err <= 0.078) {
      return lerpColor(G, Y, (err - 0.024) / (0.078 - 0.024));
    }
    if (err <= 0.165) {
      return lerpColor(Y, R, (err - 0.078) / (0.165 - 0.078));
    }
    return 'rgb(255, 77, 90)';
  }

  function accuracyToColor(pct) {
    if (pct >= 91) return '#22e58a';
    if (pct >= 80) return '#ffd23f';
    return '#ff4d5a';
  }

  function getGrade(score) {
    if (score >= 97.5) {
      return {
        code: 'S+',
        title: '인간 컴퍼스',
        comment: '다빈치도 울고 갈 절대 손목! 혹시 자 대고 그리셨나요?'
      };
    }
    if (score >= 94.0) {
      return {
        code: 'S',
        title: '1급 정밀 장인',
        comment: '수전증? 그게 뭐죠? 카페인 0% 고요한 손끝입니다.'
      };
    }
    if (score >= 90.0) {
      return {
        code: 'A',
        title: '달고나 마스터',
        comment: '꽤 동그랗습니다! 아메리카노 한 모금 참으면 95% 각.'
      };
    }
    if (score >= 82.0) {
      return {
        code: 'B',
        title: '평범한 K-직장인',
        comment: '약간 찌그러진 호빵 감성. 손목 스트레칭이 시급합니다.'
      };
    }
    if (score >= 70.0) {
      return {
        code: 'C',
        title: '수전증 의심 단계',
        comment: '원보다는 감자에 가까워요 🥔 손에 힘 좀 빼세요!'
      };
    }
    return {
      code: 'F',
      title: '지진파 화백',
      comment: '리히터 규모 5.2 감지 ⚡ 당장 커피부터 끊고 재도전하세요!'
    };
  }

  function syncMuteUI() {
    const muted = window.GameAudio.isMuted();
    soundOnIcon.classList.toggle('hidden', muted);
    soundOffIcon.classList.toggle('hidden', !muted);
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? '효과음 켜기' : '효과음 끄기');
  }

  function updateBestHUD() {
    bestScoreEl.textContent = bestScore > 0 ? `${bestScore.toFixed(1)}%` : '--.-%';
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    viewW = rect.width;
    viewH = rect.height;
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = viewW / 2;
    cy = viewH / 2;
    drawScene();
  }

  function getLiveAccuracy(closurePenalty = 0) {
    if (totalWeight <= 0) return 99.9;
    const rmsErr = Math.sqrt(weightedErrSq / totalWeight);
    const raw = 100 * Math.exp(-2.2 * rmsErr) - closurePenalty;
    return Math.max(0, Math.min(99.9, raw));
  }

  function getMinRadius() {
    return Math.max(36, Math.min(viewW, viewH) * 0.08);
  }

  function resetToIdle() {
    state = 'idle';
    activePointerId = null;
    points = [];
    refRadius = 0;
    lastResult = null;
    clearInterval(slowCheckTimer);
    slowCheckTimer = null;
    window.GameAudio.stopDrawTone();

    idleGuide.classList.remove('hidden');
    liveReadout.classList.add('hidden');
    resultPanel.classList.add('hidden');
    resultPanel.classList.remove('is-fail');
    drawScene();
  }

  function startStroke(e) {
    if (activePointerId !== null) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - cx;
    const dy = y - cy;
    const r = Math.hypot(dx, dy);

    if (r < 18) {
      showToast('중앙 점 바깥에서부터 그려주세요!');
      return;
    }

    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    state = 'drawing';
    lastResult = null;
    points = [];
    refRadius = r;
    sumR = r;
    prevTheta = Math.atan2(dy, dx);
    unwrappedAngle = 0;
    totalPathLen = 0;
    weightedErrSq = 0;
    totalWeight = 0;
    maxErrSeen = 0;
    minRadiusSeen = r;
    startTime = performance.now();
    lastMoveTime = startTime;

    points.push({ dx, dy, r, theta: prevTheta, err: 0, t: 0 });

    idleGuide.classList.add('hidden');
    resultPanel.classList.add('hidden');
    resultPanel.classList.remove('is-fail');
    liveReadout.classList.remove('hidden');
    livePercentEl.textContent = '99.9%';
    livePercentEl.style.color = '#22e58a';
    liveTagEl.textContent = '좋은 출발!';

    window.GameAudio.startDrawTone();

    clearInterval(slowCheckTimer);
    slowCheckTimer = setInterval(() => {
      if (state !== 'drawing') return;
      const now = performance.now();
      if (now - startTime > 7000 || now - lastMoveTime > 2100) {
        triggerFail('too_slow');
      }
    }, 120);

    drawScene();
  }

  function moveStroke(e) {
    if (state !== 'drawing' || e.pointerId !== activePointerId) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - cx;
    const dy = y - cy;
    const r = Math.hypot(dx, dy);
    const now = performance.now();

    const prev = points[points.length - 1];
    const stepDist = Math.hypot(dx - prev.dx, dy - prev.dy);
    if (stepDist < 2.2) return;

    lastMoveTime = now;
    totalPathLen += stepDist;
    if (r < minRadiusSeen) minRadiusSeen = r;

    const theta = Math.atan2(dy, dx);
    let dTheta = theta - prevTheta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;
    prevTheta = theta;
    unwrappedAngle += dTheta;

    // Lock reference radius after initial 6 points so target dashed circle stays steady
    if (points.length < 6) {
      sumR += r;
      refRadius = sumR / (points.length + 1);
    }

    const err = Math.abs(r - refRadius) / Math.max(refRadius, 1);
    if (err > maxErrSeen) maxErrSeen = err;

    const weight = Math.max(Math.abs(dTheta), 0.005);
    weightedErrSq += weight * err * err;
    totalWeight += weight;

    points.push({ dx, dy, r, theta, err, t: now - startTime });

    const liveAcc = getLiveAccuracy(0);
    livePercentEl.textContent = `${liveAcc.toFixed(1)}%`;
    livePercentEl.style.color = accuracyToColor(liveAcc);

    const sweepRatio = Math.abs(unwrappedAngle) / (Math.PI * 2);
    if (sweepRatio >= 0.94 && Math.hypot(dx - points[0].dx, dy - points[0].dy) <= Math.max(46, refRadius * 0.42)) {
      liveTagEl.textContent = '✓ 원 완성! 손 떼세요';
    } else if (liveAcc >= 93) {
      liveTagEl.textContent = '인간 컴퍼스 페이스';
    } else if (liveAcc >= 82) {
      liveTagEl.textContent = '조금 흔들려요';
    } else {
      liveTagEl.textContent = '수전증 경보!';
    }

    window.GameAudio.updateDrawTone(liveAcc);

    if (now - startTime > 7000) {
      triggerFail('too_slow');
      return;
    }
    if (Math.abs(unwrappedAngle) > Math.PI * 2 * 1.45) {
      triggerFail('over_loop');
      return;
    }

    drawScene();
  }

  function endStroke(e) {
    if (state !== 'drawing' || e.pointerId !== activePointerId) return;
    finishAttempt();
  }

  function finishAttempt() {
    clearInterval(slowCheckTimer);
    slowCheckTimer = null;
    activePointerId = null;

    const elapsedMs = performance.now() - startTime;
    const absSweep = Math.abs(unwrappedAngle);
    const minRadius = getMinRadius();
    const first = points[0];
    const last = points[points.length - 1];
    const closureGap = first && last ? Math.hypot(last.dx - first.dx, last.dy - first.dy) : Infinity;

    if (points.length < 10 || totalPathLen < 90 || refRadius < minRadius) {
      triggerFail('too_small');
      return;
    }
    if (minRadiusSeen < 16) {
      triggerFail('off_center');
      return;
    }
    if (elapsedMs > 6500) {
      triggerFail('too_slow');
      return;
    }
    if (absSweep > Math.PI * 2 * 1.38) {
      triggerFail('over_loop');
      return;
    }
    if (absSweep < Math.PI * 1.15 && totalPathLen > refRadius * 3.2) {
      triggerFail('off_center');
      return;
    }
    if (absSweep < Math.PI * 2 * 0.87 || closureGap > Math.max(46, refRadius * 0.42)) {
      triggerFail('not_closed');
      return;
    }

    // Valid circle!
    const gapPenalty = Math.min(3.5, (closureGap / Math.max(refRadius, 1)) * 10);
    const rawScore = getLiveAccuracy(gapPenalty);
    const score = Math.max(0, Math.min(99.9, Math.round(rawScore * 10) / 10));

    totalTries += 1;
    saveNumber(TRIES_KEY, totalTries);

    const isNewBest = score > bestScore;
    if (isNewBest) {
      bestScore = score;
      saveNumber(BEST_KEY, bestScore);
      updateBestHUD();
    }

    const grade = getGrade(score);
    const durationSec = elapsedMs / 1000;
    const maxDevPct = maxErrSeen * 100;

    lastResult = {
      ok: true,
      score,
      bestScore,
      isNewBest,
      gradeCode: grade.code,
      gradeTitle: grade.title,
      comment: grade.comment,
      durationSec,
      maxDevPct,
      refRadius,
      points: points.slice()
    };

    state = 'result';
    liveReadout.classList.add('hidden');
    resultPanel.classList.remove('hidden', 'is-fail');
    resultBadgeEl.textContent = `${grade.code} · ${grade.title}`;
    newBestPill.classList.toggle('hidden', !isNewBest);
    resultScoreEl.textContent = `${score.toFixed(1)}%`;
    resultScoreEl.style.color = accuracyToColor(score);
    resultCommentEl.textContent = grade.comment;
    resultMetaEl.classList.remove('hidden');
    metaTimeEl.textContent = `${durationSec.toFixed(2)}초`;
    metaDevEl.textContent = `±${maxDevPct.toFixed(1)}%`;
    metaTriesEl.textContent = `${totalTries}회`;
    certBtn.classList.remove('hidden');

    window.GameAudio.playSuccess(score, isNewBest);
    drawScene();
  }

  function triggerFail(reason) {
    clearInterval(slowCheckTimer);
    slowCheckTimer = null;
    activePointerId = null;

    totalTries += 1;
    saveNumber(TRIES_KEY, totalTries);

    const titles = {
      too_small: '원이 너무 작아요!',
      too_slow: '너무 느려요!',
      not_closed: '원을 닫지 못했어요!',
      off_center: '중앙 점 이탈!',
      over_loop: '너무 많이 돌았어요!'
    };

    state = 'result';
    lastResult = { ok: false, reason };
    liveReadout.classList.add('hidden');
    resultPanel.classList.remove('hidden');
    resultPanel.classList.add('is-fail');
    newBestPill.classList.add('hidden');
    resultBadgeEl.textContent = '판정 불가 · 재도전';
    resultScoreEl.textContent = titles[reason] || '실패!';
    resultScoreEl.style.color = '#ff4d5a';
    resultCommentEl.textContent = pickRandom(FAIL_COPY[reason] || FAIL_COPY.not_closed);
    resultMetaEl.classList.add('hidden');
    certBtn.classList.add('hidden');

    window.GameAudio.playFail();
    drawScene();
  }

  function drawScene() {
    ctx.clearRect(0, 0, viewW, viewH);

    // Subtle polar radar rings
    const maxR = Math.min(viewW, viewH) * 0.44;
    ctx.save();
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR / 4) * i, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Center crosshairs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy + 24);
    ctx.stroke();
    ctx.restore();

    // Idle guide ring
    if (state === 'idle') {
      const idleR = Math.min(viewW, viewH) * 0.25;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -pulsePhase * 18;
      ctx.arc(cx, cy, idleR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 229, 138, 0.24)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Ideal dashed reference circle while drawing or showing result
    if ((state === 'drawing' || state === 'result') && refRadius > 16) {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8, 8]);
      ctx.arc(cx, cy, refRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // User's colored stroke
    if (points.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const color = errorToColor(b.err);
        ctx.beginPath();
        ctx.moveTo(cx + a.dx, cy + a.dy);
        ctx.lineTo(cx + b.dx, cy + b.dy);
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 6.5;
        ctx.stroke();
      }
      ctx.restore();

      // Start marker
      const first = points[0];
      ctx.beginPath();
      ctx.arc(cx + first.dx, cy + first.dy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Center target dot
    const glowR = 11 + Math.sin(pulsePhase * 3) * 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 229, 138, 0.16)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  function animate(ts) {
    pulsePhase = ts * 0.001;
    if (state === 'idle') {
      drawScene();
    }
    rafId = requestAnimationFrame(animate);
  }

  // Event wiring
  canvas.addEventListener('pointerdown', startStroke);
  canvas.addEventListener('pointermove', moveStroke);
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  muteBtn.addEventListener('click', () => {
    const muted = window.GameAudio.toggleMute();
    syncMuteUI();
    showToast(muted ? '효과음이 꺼졌습니다' : '효과음이 켜졌습니다');
  });

  retryBtn.addEventListener('click', () => {
    resetToIdle();
  });

  certBtn.addEventListener('click', () => {
    if (!lastResult || !lastResult.ok) return;
    window.CertGenerator.downloadCertificate(lastResult, errorToColor, () => {
      showToast('K-컴퍼스 인증서 PNG가 저장되었습니다!');
    });
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('blur', () => {
    if (state === 'drawing') {
      window.GameAudio.stopDrawTone();
    }
  });

  // Expose lightweight debug hook for verification without affecting gameplay
  window.__PERFECT_CIRCLE__ = {
    getState: () => ({ state, bestScore, totalTries, lastResult })
  };

  syncMuteUI();
  updateBestHUD();
  resizeCanvas();
  rafId = requestAnimationFrame(animate);
})();
