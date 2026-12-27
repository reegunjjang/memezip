/* 1~25 초고속 숫자 터치 - 핵심 게임 로직 */
(function () {
  'use strict';

  const { MODES, PENALTY_MS, getTier, formatTime, formatDateKR } = window.SpeedTiers;
  const audio = window.SpeedAudio;
  const card = window.SpeedCard;

  const STORAGE_BEST_PREFIX = 'speed_1to25_best_v1_';
  const STORAGE_HISTORY_PREFIX = 'speed_1to25_hist_v1_';
  const STORAGE_NICK = 'speed_1to25_nick_v1';

  // DOM 참조
  const dom = {
    body: document.body,
    fxCanvas: document.getElementById('fxCanvas'),
    startScreen: document.getElementById('startScreen'),
    playScreen: document.getElementById('playScreen'),
    resultScreen: document.getElementById('resultScreen'),

    muteBtn: document.getElementById('muteBtn'),
    iconSoundOn: document.getElementById('iconSoundOn'),
    iconSoundOff: document.getElementById('iconSoundOff'),
    tierModalBtn: document.getElementById('tierModalBtn'),
    tierModal: document.getElementById('tierModal'),
    closeTierModal: document.getElementById('closeTierModal'),
    tabNormal: document.getElementById('tabNormal'),
    tabHard: document.getElementById('tabHard'),
    tierList: document.getElementById('tierList'),

    modeCards: Array.from(document.querySelectorAll('.mode-card')),
    bestNormalLabel: document.getElementById('bestNormalLabel'),
    bestHardLabel: document.getElementById('bestHardLabel'),
    startBtn: document.getElementById('startBtn'),
    startBtnLabel: document.getElementById('startBtnLabel'),

    targetBadge: document.getElementById('targetBadge'),
    timerDisplay: document.getElementById('timerDisplay'),
    penaltyFloat: document.getElementById('penaltyFloat'),
    progressText: document.getElementById('progressText'),
    mistakeText: document.getElementById('mistakeText'),
    playBestText: document.getElementById('playBestText'),
    progressFill: document.getElementById('progressFill'),
    readyBanner: document.getElementById('readyBanner'),
    board: document.getElementById('board'),
    homeBtn: document.getElementById('homeBtn'),
    switchModeBtn: document.getElementById('switchModeBtn'),
    shuffleBtn: document.getElementById('shuffleBtn'),

    newBestPill: document.getElementById('newBestPill'),
    resultModeLabel: document.getElementById('resultModeLabel'),
    resultTime: document.getElementById('resultTime'),
    resultTierPill: document.getElementById('resultTierPill'),
    resultComment: document.getElementById('resultComment'),
    resultSubline: document.getElementById('resultSubline'),
    statBest: document.getElementById('statBest'),
    statAvg: document.getElementById('statAvg'),
    statAcc: document.getElementById('statAcc'),
    statMistake: document.getElementById('statMistake'),
    splitsBars: document.getElementById('splitsBars'),
    fastestSplitLabel: document.getElementById('fastestSplitLabel'),
    nickInput: document.getElementById('nickInput'),
    certPreview: document.getElementById('certPreview'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    retryBtn: document.getElementById('retryBtn'),
    copyResultBtn: document.getElementById('copyResultBtn'),
    resultSwitchBtn: document.getElementById('resultSwitchBtn'),

    toast: document.getElementById('toast'),
  };

  // 게임 상태
  const state = {
    screen: 'start', // start | play | result
    modeId: 'normal',
    nextNumber: 1,
    running: false,
    finished: false,
    startTimePerf: 0,
    endTimePerf: 0,
    mistakes: 0,
    totalTaps: 0,
    wave2Queue: [],
    splitMarks: [], // 각 마일스톤(예: 5,10,15,20,25) 도달 시 누적 ms
    tileButtons: [],
    rafId: null,
    lastResult: null,
    modalTab: 'normal',
  };

  // 파티클/컨페티 캔버스
  const fxCtx = dom.fxCanvas.getContext('2d');
  let particles = [];
  let fxRaf = null;
  let toastTimer = null;

  function resizeFxCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.fxCanvas.width = Math.floor(window.innerWidth * dpr);
    dom.fxCanvas.height = Math.floor(window.innerHeight * dpr);
    dom.fxCanvas.style.width = window.innerWidth + 'px';
    dom.fxCanvas.style.height = window.innerHeight + 'px';
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 80 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 3 + Math.random() * 4,
        color,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.16,
        gravity: 340,
        shape: 'circle',
      });
    }
    kickFxLoop();
  }

  function spawnConfetti() {
    const palette = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ea580c'];
    const w = window.innerWidth;
    for (let i = 0; i < 64; i++) {
      particles.push({
        x: w * 0.15 + Math.random() * w * 0.7,
        y: -15 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 240,
        vy: 140 + Math.random() * 220,
        size: 5 + Math.random() * 6,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 1.5 + Math.random() * 0.9,
        gravity: 260,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 10,
        shape: 'rect',
      });
    }
    kickFxLoop();
  }

  let lastFxTime = 0;
  function kickFxLoop() {
    if (fxRaf !== null) return;
    lastFxTime = performance.now();
    fxRaf = requestAnimationFrame(stepFx);
  }

  function stepFx(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFxTime) / 1000));
    lastFxTime = now;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.fillStyle = p.color;
      if (p.shape === 'rect') {
        p.rot += p.vRot * dt;
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    if (particles.length > 0) {
      fxRaf = requestAnimationFrame(stepFx);
    } else {
      fxRaf = null;
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  // 저장소 헬퍼
  function loadBest(modeId) {
    try {
      const raw = localStorage.getItem(STORAGE_BEST_PREFIX + modeId);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.totalMs === 'number' && Number.isFinite(parsed.totalMs) && parsed.totalMs > 0) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  function saveBest(modeId, record) {
    try {
      localStorage.setItem(STORAGE_BEST_PREFIX + modeId, JSON.stringify(record));
    } catch (_) {}
  }

  function pushHistory(modeId, entry) {
    try {
      const key = STORAGE_HISTORY_PREFIX + modeId;
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      const next = Array.isArray(list) ? list : [];
      next.unshift(entry);
      localStorage.setItem(key, JSON.stringify(next.slice(0, 12)));
    } catch (_) {}
  }

  function loadNick() {
    try {
      return localStorage.getItem(STORAGE_NICK) || '';
    } catch (_) {
      return '';
    }
  }

  function saveNick(val) {
    try {
      localStorage.setItem(STORAGE_NICK, val.trim().slice(0, 14));
    } catch (_) {}
  }

  // 유틸
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function range(start, end) {
    const out = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove('show');
    }, 2200);
  }

  function updateMuteUI() {
    const muted = audio.isMuted();
    dom.muteBtn.classList.toggle('muted', muted);
    dom.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    dom.iconSoundOn.style.display = muted ? 'none' : 'block';
    dom.iconSoundOff.style.display = muted ? 'block' : 'none';
  }

  function showScreen(name) {
    state.screen = name;
    dom.startScreen.classList.toggle('active', name === 'start');
    dom.playScreen.classList.toggle('active', name === 'play');
    dom.resultScreen.classList.toggle('active', name === 'result');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function refreshBestLabels() {
    ['normal', 'hard'].forEach((id) => {
      const el = id === 'normal' ? dom.bestNormalLabel : dom.bestHardLabel;
      const best = loadBest(id);
      if (best) {
        const tier = getTier(id, best.totalMs / 1000);
        el.textContent = '최고 ' + formatTime(best.totalMs) + '초 (' + tier.code + ')';
        el.classList.remove('empty');
      } else {
        el.textContent = '최고 기록: 아직 없음';
        el.classList.add('empty');
      }
    });

    const curBest = loadBest(state.modeId);
    dom.playBestText.textContent = curBest ? '최고 ' + formatTime(curBest.totalMs) + '초' : '최고 --';
  }

  function setMode(modeId, silent) {
    if (!MODES[modeId]) return;
    state.modeId = modeId;
    dom.body.dataset.mode = modeId;

    dom.modeCards.forEach((btn) => {
      const isSel = btn.dataset.mode === modeId;
      btn.classList.toggle('selected', isSel);
      btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
    });

    const mode = MODES[modeId];
    const other = modeId === 'normal' ? MODES.hard : MODES.normal;
    dom.startBtnLabel.textContent = mode.label + ' 시작하기';
    dom.switchModeBtn.textContent = other.label;
    dom.resultSwitchBtn.textContent = other.label + ' 도전';
    refreshBestLabels();

    if (!silent) audio.playUiClick();
  }

  // 타이머 루프
  function stopTimerLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function renderTimer(ms) {
    dom.timerDisplay.innerHTML = formatTime(ms) + '<small>초</small>';
  }

  function getLiveElapsedMs() {
    if (!state.running) {
      return state.finished ? (state.endTimePerf - state.startTimePerf + state.mistakes * PENALTY_MS) : 0;
    }
    return Math.max(0, performance.now() - state.startTimePerf) + state.mistakes * PENALTY_MS;
  }

  function tickTimer() {
    if (!state.running) return;
    renderTimer(getLiveElapsedMs());
    state.rafId = requestAnimationFrame(tickTimer);
  }

  function flashPenaltyBadge() {
    dom.penaltyFloat.classList.remove('show');
    void dom.penaltyFloat.offsetWidth;
    dom.penaltyFloat.classList.add('show');
  }

  // 게임 보드 생성 / 초기화
  function startRound(modeId) {
    if (modeId) setMode(modeId, true);
    stopTimerLoop();

    const mode = MODES[state.modeId];
    state.nextNumber = 1;
    state.running = false;
    state.finished = false;
    state.startTimePerf = 0;
    state.endTimePerf = 0;
    state.mistakes = 0;
    state.totalTaps = 0;
    state.splitMarks = [];
    state.wave2Queue = state.modeId === 'hard' ? shuffle(range(26, 50)) : [];

    // 보드 타일 렌더링
    const firstWave = shuffle(range(1, 25));
    dom.board.innerHTML = '';
    state.tileButtons = [];

    firstWave.forEach((num) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile';
      if (num === 1) btn.classList.add('start-hint');
      btn.dataset.num = String(num);
      btn.textContent = String(num);
      btn.setAttribute('aria-label', '숫자 ' + num);
      btn.setAttribute('role', 'gridcell');

      // pointerdown 으로 모바일 터치 지연 제거 + ghost click 방지
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        handleTileTap(btn, e);
      });

      // 키보드 접근성 지원 (Enter/Space)
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTileTap(btn, null);
        }
      });

      dom.board.appendChild(btn);
      state.tileButtons.push(btn);
    });

    // HUD 초기화
    dom.targetBadge.textContent = '1';
    renderTimer(0);
    dom.progressText.textContent = '0 / ' + mode.max;
    dom.mistakeText.textContent = '오타 0';
    dom.mistakeText.classList.remove('warn');
    dom.progressFill.style.width = '0%';
    dom.readyBanner.classList.remove('hidden');
    refreshBestLabels();

    showScreen('play');
  }

  function handleTileTap(btn, pointerEvent) {
    if (state.finished || btn.classList.contains('done')) return;

    const val = Number(btn.dataset.num);
    const mode = MODES[state.modeId];
    state.totalTaps += 1;

    if (val !== state.nextNumber) {
      // 시작 전에 1번 외의 타일을 누르면 부드러운 안내만 (오타 페널티 없음)
      if (!state.running) {
        btn.classList.remove('wrong');
        void btn.offsetWidth;
        btn.classList.add('wrong');
        setTimeout(() => btn.classList.remove('wrong'), 300);
        audio.playWrong();
        state.totalTaps -= 1;
        return;
      }

      state.mistakes += 1;
      dom.mistakeText.textContent = '오타 ' + state.mistakes;
      dom.mistakeText.classList.add('warn');
      btn.classList.remove('wrong');
      void btn.offsetWidth;
      btn.classList.add('wrong');
      setTimeout(() => btn.classList.remove('wrong'), 300);
      flashPenaltyBadge();
      audio.playWrong();
      if (navigator.vibrate) {
        try { navigator.vibrate(25); } catch (_) {}
      }
      return;
    }

    // 첫 숫자 '1' 터치 시 즉시 계측 시작
    if (!state.running && val === 1) {
      state.running = true;
      state.startTimePerf = performance.now();
      dom.readyBanner.classList.add('hidden');
      btn.classList.remove('start-hint');
      kickFxLoop();
      tickTimer();
    }

    const hitElapsedMs = Math.max(0, performance.now() - state.startTimePerf);

    // 터치 위치 파티클
    const rect = btn.getBoundingClientRect();
    const px = pointerEvent && pointerEvent.clientX ? pointerEvent.clientX : rect.left + rect.width / 2;
    const py = pointerEvent && pointerEvent.clientY ? pointerEvent.clientY : rect.top + rect.height / 2;
    spawnBurst(px, py, val > 25 ? '#ea580c' : mode.accent, val % 5 === 0 ? 12 : 6);

    audio.playHit(val, mode.max);

    // 구간 기록 (5단위 또는 10단위)
    if (val % mode.splitStep === 0) {
      state.splitMarks.push(hitElapsedMs);
    }

    // 타일 업데이트: 하드 모드 1~25는 26~50으로 즉시 교체
    if (state.modeId === 'hard' && val <= 25 && state.wave2Queue.length > 0) {
      const nextVal = state.wave2Queue.pop();
      btn.dataset.num = String(nextVal);
      btn.textContent = String(nextVal);
      btn.setAttribute('aria-label', '숫자 ' + nextVal);
      btn.classList.remove('wave2-in');
      void btn.offsetWidth;
      btn.classList.add('wave2', 'wave2-in');
    } else {
      btn.textContent = '';
      btn.classList.remove('wave2', 'wave2-in', 'start-hint');
      btn.classList.add('done', 'hit-flash');
      btn.disabled = true;
      btn.setAttribute('aria-label', '완료됨 ' + val);
    }

    // 진행률 업데이트
    dom.progressText.textContent = val + ' / ' + mode.max;
    dom.progressFill.style.width = ((val / mode.max) * 100).toFixed(1) + '%';

    // 완주 체크
    if (val >= mode.max) {
      finishRound();
      return;
    }

    state.nextNumber = val + 1;
    dom.targetBadge.textContent = String(state.nextNumber);
    dom.targetBadge.classList.remove('bump');
    void dom.targetBadge.offsetWidth;
    dom.targetBadge.classList.add('bump');
  }

  function buildSplits(mode) {
    const step = mode.splitStep;
    const splits = [];
    let prev = 0;
    for (let i = 0; i < state.splitMarks.length; i++) {
      const mark = state.splitMarks[i];
      const segMs = Math.max(0, mark - prev);
      prev = mark;
      const from = i * step + 1;
      const to = (i + 1) * step;
      splits.push({ label: from + '~' + to, ms: segMs, isFastest: false });
    }
    if (splits.length > 0) {
      let minIdx = 0;
      for (let i = 1; i < splits.length; i++) {
        if (splits[i].ms < splits[minIdx].ms) minIdx = i;
      }
      splits[minIdx].isFastest = true;
    }
    return splits;
  }

  function finishRound() {
    state.running = false;
    state.finished = true;
    state.endTimePerf = performance.now();
    stopTimerLoop();

    const mode = MODES[state.modeId];
    const pureMs = Math.max(10, Math.round(state.endTimePerf - state.startTimePerf));
    const penaltyMs = state.mistakes * PENALTY_MS;
    const totalMs = pureMs + penaltyMs;
    const accuracy = state.totalTaps > 0 ? Math.round((mode.max / state.totalTaps) * 100) : 100;
    const avgPerTileMs = Math.round(pureMs / mode.max);
    const tier = getTier(state.modeId, totalMs / 1000);
    const splits = buildSplits(mode);
    const dateStr = formatDateKR(new Date());

    const prevBest = loadBest(state.modeId);
    const isNewBest = !prevBest || totalMs < prevBest.totalMs;
    const bestMs = isNewBest ? totalMs : prevBest.totalMs;

    if (isNewBest) {
      saveBest(state.modeId, {
        totalMs,
        pureMs,
        mistakes: state.mistakes,
        tierCode: tier.code,
        dateStr,
      });
    }

    pushHistory(state.modeId, {
      totalMs,
      mistakes: state.mistakes,
      tierCode: tier.code,
      dateStr,
    });

    const resultPayload = {
      mode,
      tier,
      nickname: dom.nickInput.value || loadNick() || '무명 독수리',
      totalMs,
      pureMs,
      penaltyMs,
      mistakes: state.mistakes,
      bestMs,
      isNewBest,
      splits,
      accuracy,
      avgPerTileMs,
      dateStr,
    };

    state.lastResult = resultPayload;
    renderResultScreen(resultPayload);
    refreshBestLabels();
    audio.playFinish(isNewBest);
    spawnConfetti();
    showScreen('result');
  }

  function renderResultScreen(res) {
    dom.newBestPill.classList.toggle('show', res.isNewBest);
    dom.resultModeLabel.textContent = res.mode.label + ' 완주 · 예상 상위 ' + res.tier.estPercent + '%';
    dom.resultTime.innerHTML = formatTime(res.totalMs) + '<small>초</small>';
    dom.resultTierPill.textContent = res.tier.code + ' 등급 · ' + res.tier.name;
    dom.resultTierPill.style.background = res.tier.badge;
    dom.resultComment.textContent = res.tier.comment;

    const subParts = [];
    if (res.mistakes > 0) {
      subParts.push('순수 ' + formatTime(res.pureMs) + '초 + 오타 페널티 ' + formatTime(res.penaltyMs) + '초');
    } else {
      subParts.push('무오타 퍼펙트 완주!');
    }
    if (res.tier.nextGoal !== null) {
      const diff = (res.totalMs / 1000) - res.tier.nextGoal;
      subParts.push(res.tier.nextName + '까지 ' + Math.max(0.01, diff).toFixed(2) + '초 단축');
    } else {
      subParts.push('최고 등급 달성!');
    }
    dom.resultSubline.textContent = subParts.join(' · ');

    dom.statBest.textContent = formatTime(res.bestMs) + '초';
    dom.statAvg.textContent = formatTime(res.avgPerTileMs) + '초';
    dom.statAcc.textContent = res.accuracy + '%';
    dom.statMistake.textContent = res.mistakes + '회';

    // 구간별 페이스 바
    dom.splitsBars.innerHTML = '';
    const maxMs = Math.max(1, ...res.splits.map((s) => s.ms));
    let fastest = null;
    res.splits.forEach((s) => {
      if (s.isFastest) fastest = s;
      const col = document.createElement('div');
      col.className = 'split-col' + (s.isFastest ? ' fastest' : '');

      const val = document.createElement('span');
      val.className = 'split-val';
      val.textContent = formatTime(s.ms) + 's';

      const bar = document.createElement('div');
      bar.className = 'split-bar';
      bar.style.height = Math.max(8, Math.round((s.ms / maxMs) * 42)) + 'px';

      const lbl = document.createElement('span');
      lbl.className = 'split-lbl';
      lbl.textContent = s.label;

      col.appendChild(val);
      col.appendChild(bar);
      col.appendChild(lbl);
      dom.splitsBars.appendChild(col);
    });
    dom.fastestSplitLabel.textContent = fastest
      ? '최속 ' + fastest.label + ' (' + formatTime(fastest.ms) + '초)'
      : '최속 구간 --';

    // 인증서 미리보기 캔버스 렌더
    card.renderCertificate(dom.certPreview, res);
  }

  // 티어 기준표 모달
  function renderTierModalList(tabModeId) {
    state.modalTab = tabModeId;
    dom.tabNormal.classList.toggle('active', tabModeId === 'normal');
    dom.tabHard.classList.toggle('active', tabModeId === 'hard');

    const mode = MODES[tabModeId];
    dom.tierList.innerHTML = '';
    let prev = null;
    mode.tiers.forEach((t) => {
      const row = document.createElement('div');
      row.className = 'tier-row';

      const left = document.createElement('div');
      left.className = 'tier-row-left';

      const dot = document.createElement('span');
      dot.className = 'tier-dot';
      dot.style.background = t.badge;
      dot.textContent = t.code;

      const name = document.createElement('strong');
      name.textContent = t.name;

      left.appendChild(dot);
      left.appendChild(name);

      const req = document.createElement('span');
      req.className = 'tier-time-req';
      if (Number.isFinite(t.maxSec)) {
        req.textContent = prev === null ? t.maxSec.toFixed(0) + '초 미만' : prev.toFixed(0) + ' ~ ' + t.maxSec.toFixed(0) + '초';
      } else {
        req.textContent = prev.toFixed(0) + '초 이상';
      }
      prev = t.maxSec;

      row.appendChild(left);
      row.appendChild(req);
      dom.tierList.appendChild(row);
    });
  }

  function openTierModal() {
    audio.playUiClick();
    renderTierModalList(state.modeId);
    dom.tierModal.classList.add('open');
  }

  function closeTierModal() {
    dom.tierModal.classList.remove('open');
  }

  // 결과 복사
  function copyShareText() {
    if (!state.lastResult) return;
    const r = state.lastResult;
    const text =
      '[1~25 초고속 숫자 터치] ' + r.mode.label + '\n' +
      '기록: ' + formatTime(r.totalMs) + '초 (' + r.tier.code + ' · ' + r.tier.name + ')\n' +
      '오타 ' + r.mistakes + '회 · 정확도 ' + r.accuracy + '% · 예상 상위 ' + r.tier.estPercent + '%\n' +
      '나보다 빠르면 인정 👀 memezip.me';

    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
      showToast('기록 문구를 복사했어요!');
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('기록 문구를 복사했어요!'),
        fallbackCopy
      );
    } else {
      fallbackCopy();
    }
    audio.playUiClick();
  }

  // 이벤트 바인딩
  function bindEvents() {
    window.addEventListener('resize', resizeFxCanvas);

    dom.muteBtn.addEventListener('click', () => {
      const muted = audio.toggleMute();
      updateMuteUI();
      showToast(muted ? '효과음을 껐어요' : '효과음을 켰어요');
    });

    dom.tierModalBtn.addEventListener('click', openTierModal);
    dom.closeTierModal.addEventListener('click', closeTierModal);
    dom.tierModal.addEventListener('click', (e) => {
      if (e.target === dom.tierModal) closeTierModal();
    });
    dom.tabNormal.addEventListener('click', () => {
      audio.playUiClick();
      renderTierModalList('normal');
    });
    dom.tabHard.addEventListener('click', () => {
      audio.playUiClick();
      renderTierModalList('hard');
    });

    dom.modeCards.forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode, false));
    });

    dom.startBtn.addEventListener('click', () => {
      audio.playUiClick();
      startRound(state.modeId);
    });

    dom.homeBtn.addEventListener('click', () => {
      audio.playUiClick();
      stopTimerLoop();
      state.running = false;
      refreshBestLabels();
      showScreen('start');
    });

    dom.switchModeBtn.addEventListener('click', () => {
      const next = state.modeId === 'normal' ? 'hard' : 'normal';
      audio.playUiClick();
      startRound(next);
    });

    dom.shuffleBtn.addEventListener('click', () => {
      audio.playUiClick();
      startRound(state.modeId);
    });

    dom.retryBtn.addEventListener('click', () => {
      audio.playUiClick();
      startRound(state.modeId);
    });

    dom.resultSwitchBtn.addEventListener('click', () => {
      const next = state.modeId === 'normal' ? 'hard' : 'normal';
      audio.playUiClick();
      startRound(next);
    });

    dom.nickInput.addEventListener('input', () => {
      const val = dom.nickInput.value.slice(0, 14);
      saveNick(val);
      if (state.lastResult) {
        state.lastResult.nickname = val.trim() || '무명 독수리';
        card.renderCertificate(dom.certPreview, state.lastResult);
      }
    });

    dom.downloadCertBtn.addEventListener('click', async () => {
      if (!state.lastResult) return;
      audio.playUiClick();
      const res = await card.downloadCertificate(state.lastResult);
      if (res.ok) {
        showToast('독수리 눈 인증서 PNG 저장 완료!');
      } else {
        showToast('이미지 생성에 실패했어요. 다시 시도해 주세요.');
      }
    });

    dom.copyResultBtn.addEventListener('click', copyShareText);

    // 전역 키보드 단축키
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }

      if (e.key === 'Escape') {
        if (dom.tierModal.classList.contains('open')) {
          closeTierModal();
          return;
        }
        if (state.screen === 'play') {
          stopTimerLoop();
          state.running = false;
          refreshBestLabels();
          showScreen('start');
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        const muted = audio.toggleMute();
        updateMuteUI();
        showToast(muted ? '효과음을 껐어요' : '효과음을 켰어요');
        return;
      }

      if (lower === 'r' && (state.screen === 'play' || state.screen === 'result')) {
        audio.playUiClick();
        startRound(state.modeId);
        return;
      }

      if (state.screen === 'start') {
        if (e.key === '1') setMode('normal', false);
        if (e.key === '2') setMode('hard', false);
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          audio.playUiClick();
          startRound(state.modeId);
        }
      }
    });
  }

  // 초기화
  function init() {
    resizeFxCanvas();
    updateMuteUI();
    dom.nickInput.value = loadNick();
    setMode('normal', true);
    bindEvents();
  }

  init();
})();
