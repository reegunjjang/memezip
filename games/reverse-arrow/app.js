/* =====================================================================
   app.js — 화살표 청기백기 반대로 누르기 Game Controller
   ===================================================================== */
(function () {
  'use strict';

  const GAME_DURATION = 60.0;
  const STORAGE_KEY = 'reverse_arrow_v1';
  const Rules = window.ReverseArrowRules;
  const Audio = window.ReverseArrowAudio;
  const Card = window.ReverseArrowCard;

  const $ = (id) => document.getElementById(id);

  const dom = {
    screenTitle: $('screenTitle'),
    screenPlay: $('screenPlay'),
    screenResult: $('screenResult'),
    brandHomeBtn: $('brandHomeBtn'),
    muteBtn: $('muteBtn'),
    topbarBestScore: $('topbarBestScore'),
    titleBestScore: $('titleBestScore'),
    titleBestCombo: $('titleBestCombo'),
    titlePlays: $('titlePlays'),
    startBtn: $('startBtn'),

    demoArrowBox: $('demoArrowBox'),
    demoArrowSvg: $('demoArrowSvg'),
    demoRuleChip: $('demoRuleChip'),
    demoFormula: $('demoFormula'),

    hudScore: $('hudScore'),
    hudTimer: $('hudTimer'),
    hudCombo: $('hudCombo'),
    hudMult: $('hudMult'),
    hudAccuracy: $('hudAccuracy'),
    phaseLabel: $('phaseLabel'),
    timerFill: $('timerFill'),
    liveReact: $('liveReact'),
    legendItems: Array.from(document.querySelectorAll('.legend-item')),

    swipeStage: $('swipeStage'),
    fxCanvas: $('fxCanvas'),
    ruleBadge: $('ruleBadge'),
    ruleBadgeSymbol: $('ruleBadgeSymbol'),
    ruleBadgeText: $('ruleBadgeText'),
    arrowCard: $('arrowCard'),
    arrowRotator: $('arrowRotator'),
    srPrompt: $('srPrompt'),
    feedbackPop: $('feedbackPop'),
    streakBanner: $('streakBanner'),
    countdownOverlay: $('countdownOverlay'),
    countdownNum: $('countdownNum'),
    countdownSub: $('countdownSub'),
    dpadButtons: Array.from(document.querySelectorAll('.dpad-btn')),
    restartMidBtn: $('restartMidBtn'),

    resGradePill: $('resGradePill'),
    newRecordPill: $('newRecordPill'),
    resTierTitle: $('resTierTitle'),
    resComment: $('resComment'),
    resScore: $('resScore'),
    resMaxCombo: $('resMaxCombo'),
    resAccuracy: $('resAccuracy'),
    resAvgMs: $('resAvgMs'),
    resLeftPct: $('resLeftPct'),
    resRightPct: $('resRightPct'),
    balanceLeftFill: $('balanceLeftFill'),
    balanceRightFill: $('balanceRightFill'),
    colorBreakdown: $('colorBreakdown'),
    scorecardCanvas: $('scorecardCanvas'),
    downloadPngBtn: $('downloadPngBtn'),
    copyResultBtn: $('copyResultBtn'),
    replayBtn: $('replayBtn'),
    toastMsg: $('toastMsg')
  };

  /* ---------------- Persistent Record Storage ---------------- */
  function loadRecord() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: 0, bestCombo: 0, plays: 0 };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        plays: Number(parsed.plays) || 0
      };
    } catch (_) {
      return { bestScore: 0, bestCombo: 0, plays: 0 };
    }
  }

  function saveRecord(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  let record = loadRecord();

  function syncRecordUI() {
    dom.topbarBestScore.textContent = record.bestScore.toLocaleString();
    dom.titleBestScore.textContent = `${record.bestScore.toLocaleString()}점`;
    dom.titleBestCombo.textContent = `${record.bestCombo}콤보`;
    dom.titlePlays.textContent = `${record.plays}회`;
  }

  function syncMuteUI() {
    const muted = Audio.isMuted();
    dom.muteBtn.classList.toggle('is-muted', muted);
    dom.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    dom.muteBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  }

  /* ---------------- Screen Management ---------------- */
  let currentScreen = 'title';

  function showScreen(name) {
    currentScreen = name;
    dom.screenTitle.classList.toggle('is-active', name === 'title');
    dom.screenPlay.classList.toggle('is-active', name === 'play');
    dom.screenResult.classList.toggle('is-active', name === 'result');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------------- Title Demo Loop ---------------- */
  const DEMO_SEQ = [
    { color: 'blue', dir: 'up', deg: 0, rule: '파랑 = 그대로', ans: '↑ 누르기!' },
    { color: 'red', dir: 'right', deg: 90, rule: '빨강 = 정반대', ans: '← 누르기!' },
    { color: 'yellow', dir: 'up', deg: 0, rule: '노랑 = 시계 90°', ans: '→ 누르기!' },
    { color: 'red', dir: 'down', deg: 180, rule: '빨강 = 정반대', ans: '↑ 누르기!' },
    { color: 'yellow', dir: 'right', deg: 90, rule: '노랑 = 시계 90°', ans: '↓ 누르기!' }
  ];
  let demoIndex = 0;

  function tickDemo() {
    if (currentScreen !== 'title') return;
    const item = DEMO_SEQ[demoIndex % DEMO_SEQ.length];
    demoIndex++;
    dom.demoArrowBox.className = `demo-arrow-box is-${item.color}`;
    dom.demoArrowSvg.style.transform = `rotate(${item.deg}deg)`;
    dom.demoRuleChip.className = `demo-chip is-${item.color}`;
    dom.demoRuleChip.textContent = item.rule;
    dom.demoFormula.innerHTML =
      `<span class="dir-tag">${Rules.DIR_META[item.dir].glyph}</span>` +
      `<span class="eq-arrow">→</span>` +
      `<span class="dir-tag is-answer">${item.ans}</span>`;
  }

  tickDemo();
  setInterval(tickDemo, 1550);

  /* ---------------- Lightweight Particle FX ---------------- */
  const fxCtx = dom.fxCanvas.getContext('2d');
  let particles = [];
  let fxRaf = null;

  function resizeFxCanvas() {
    const rect = dom.swipeStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    dom.fxCanvas.width = Math.round(rect.width * dpr);
    dom.fxCanvas.height = Math.round(rect.height * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnBurst(colorHex, count = 12) {
    const rect = dom.swipeStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 2.6 + Math.random() * 4.4;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.0,
        r: 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#151828' : colorHex,
        alpha: 1,
        life: 0.34 + Math.random() * 0.16
      });
    }
    if (!fxRaf) runFxLoop();
  }

  let fxLastTs = 0;
  function runFxLoop(ts = performance.now()) {
    const dt = Math.min(0.05, Math.max(0.008, (ts - (fxLastTs || ts)) / 1000));
    fxLastTs = ts;
    const rect = dom.swipeStage.getBoundingClientRect();
    fxCtx.clearRect(0, 0, rect.width || 600, rect.height || 400);

    particles = particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.alpha -= dt / p.life;
      if (p.alpha <= 0) return false;
      fxCtx.globalAlpha = Math.max(0, p.alpha);
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxCtx.fill();
      return true;
    });
    fxCtx.globalAlpha = 1;

    if (particles.length > 0) {
      fxRaf = requestAnimationFrame(runFxLoop);
    } else {
      fxRaf = null;
      fxLastTs = 0;
    }
  }

  /* ---------------- Core Game State ---------------- */
  let state = null;
  let gameRaf = null;
  let countdownTimers = [];
  let lockUntil = 0;
  let lastReport = null;
  let resultEnteredAt = 0;

  function createEmptyState() {
    return {
      status: 'countdown', // 'countdown' | 'playing' | 'ended'
      startTime: 0,
      remaining: GAME_DURATION,
      lastUrgentSec: 6,
      score: 0,
      combo: 0,
      maxCombo: 0,
      totalCorrect: 0,
      totalAttempts: 0,
      responseTimes: [],
      byColor: {
        blue: { correct: 0, total: 0, times: [] },
        red: { correct: 0, total: 0, times: [] },
        yellow: { correct: 0, total: 0, times: [] }
      },
      prompt: null,
      promptShownAt: 0,
      promptCount: 0,
      prevColor: null,
      prevDir: null,
      samePromptStreak: 0
    };
  }

  function clearCountdownTimers() {
    countdownTimers.forEach((t) => clearTimeout(t));
    countdownTimers = [];
  }

  function stopLoop() {
    if (gameRaf) {
      cancelAnimationFrame(gameRaf);
      gameRaf = null;
    }
  }

  function weightedPickColor(weights) {
    const r = Math.random();
    if (r < weights.blue) return 'blue';
    if (r < weights.blue + weights.red) return 'red';
    return 'yellow';
  }

  function generateNextPrompt() {
    const elapsed = GAME_DURATION - state.remaining;
    const phase = Rules.getPhase(elapsed);

    let color = weightedPickColor(phase.weights);
    let dir = Rules.DIRS[Math.floor(Math.random() * 4)];

    // Occasionally trigger fun brain-melt trap: same direction, DIFFERENT color!
    if (state.prevDir && state.promptCount >= 3 && Math.random() < 0.28) {
      dir = state.prevDir;
      const others = ['blue', 'red', 'yellow'].filter((c) => c !== state.prevColor);
      color = others[Math.floor(Math.random() * others.length)];
    }

    // Avoid exact same (color, dir) twice when possible, strictly never 3x
    if (color === state.prevColor && dir === state.prevDir) {
      const otherDirs = Rules.DIRS.filter((d) => d !== dir);
      dir = otherDirs[Math.floor(Math.random() * otherDirs.length)];
    }

    state.prevColor = color;
    state.prevDir = dir;
    state.promptCount += 1;
    state.prompt = {
      color,
      dir,
      expected: Rules.getExpectedDir(color, dir),
      phase
    };
    state.promptShownAt = performance.now();
    renderPrompt();
  }

  function renderPrompt() {
    if (!state || !state.prompt) return;
    const { color, dir, phase } = state.prompt;
    const rule = Rules.RULE_META[color];
    const dirMeta = Rules.DIR_META[dir];

    dom.arrowCard.classList.remove('is-blue', 'is-red', 'is-yellow', 'is-spawn');
    void dom.arrowCard.offsetWidth; // trigger crisp replay
    dom.arrowCard.classList.add(`is-${color}`, 'is-spawn');
    dom.arrowRotator.style.transform = `rotate(${dirMeta.deg}deg)`;

    dom.ruleBadge.className = `rule-badge is-${color}`;
    dom.ruleBadgeSymbol.textContent = rule.symbol;
    dom.ruleBadgeText.textContent = phase.compactBadge ? rule.shortRule : rule.badgeText;

    dom.legendItems.forEach((el) => {
      el.classList.toggle('is-current', el.dataset.color === color);
    });

    dom.phaseLabel.textContent = phase.label;
    const dirWord = dirMeta.label.endsWith('쪽') ? dirMeta.label : `${dirMeta.label}쪽`;
    dom.srPrompt.textContent = `${rule.name} 화살표 ${dirWord}, ${rule.shortRule}`;
  }

  function showFeedback(text, isOk) {
    dom.feedbackPop.className = 'feedback-pop';
    void dom.feedbackPop.offsetWidth;
    dom.feedbackPop.textContent = text;
    dom.feedbackPop.classList.add(isOk ? 'is-ok' : 'is-bad');
  }

  function flashButton(dir, isOk) {
    const btn = dom.dpadButtons.find((b) => b.dataset.dir === dir);
    if (!btn) return;
    const cls = isOk ? 'is-flash-ok' : 'is-flash-bad';
    btn.classList.remove('is-flash-ok', 'is-flash-bad');
    void btn.offsetWidth;
    btn.classList.add(cls);
    setTimeout(() => btn.classList.remove(cls), 140);
  }

  function syncHud() {
    if (!state) return;
    dom.hudScore.textContent = state.score.toLocaleString();
    const mult = Rules.getMultiplier(state.combo);
    dom.hudCombo.innerHTML = `${state.combo}<small id="hudMult">x${mult.toFixed(1)}</small>`;
    dom.hudCombo.parentElement.classList.toggle('is-hot', state.combo >= 10);

    const acc = state.totalAttempts > 0
      ? Math.round((state.totalCorrect / state.totalAttempts) * 100)
      : 100;
    dom.hudAccuracy.textContent = `${acc}%`;

    const avgMs = state.responseTimes.length > 0
      ? Math.round(state.responseTimes.reduce((a, b) => a + b, 0) / state.responseTimes.length)
      : 0;
    dom.liveReact.textContent = avgMs > 0 ? `평균 반응 ${avgMs}ms` : '평균 반응 --ms';

    if (state.combo >= 10) {
      dom.streakBanner.textContent = `COMBO ×${mult.toFixed(1)}`;
      dom.streakBanner.classList.add('is-visible');
    } else {
      dom.streakBanner.classList.remove('is-visible');
    }
  }

  function updateTimerVisual() {
    const rem = Math.max(0, state.remaining);
    dom.hudTimer.textContent = rem.toFixed(1);
    const pct = (rem / GAME_DURATION) * 100;
    dom.timerFill.style.width = `${pct}%`;

    const isDanger = rem <= 10;
    const isWarn = rem <= 20 && !isDanger;
    dom.timerFill.classList.toggle('is-danger', isDanger);
    dom.timerFill.classList.toggle('is-warn', isWarn);
    dom.hudTimer.parentElement.classList.toggle('is-danger', isDanger);

    if (rem <= 5 && rem > 0) {
      const ceilSec = Math.ceil(rem);
      if (ceilSec < state.lastUrgentSec) {
        state.lastUrgentSec = ceilSec;
        Audio.playTickUrgent();
      }
    }
  }

  function startGameLoop() {
    stopLoop();
    const tick = (now) => {
      if (!state || state.status !== 'playing') return;
      const elapsed = (now - state.startTime) / 1000;
      state.remaining = Math.max(0, GAME_DURATION - elapsed);
      updateTimerVisual();
      if (state.remaining <= 0) {
        finishGame();
        return;
      }
      gameRaf = requestAnimationFrame(tick);
    };
    gameRaf = requestAnimationFrame(tick);
  }

  function beginGame() {
    Audio.ensure();
    clearCountdownTimers();
    stopLoop();
    lockUntil = 0;

    state = createEmptyState();
    showScreen('play');
    resizeFxCanvas();

    dom.hudTimer.textContent = '60.0';
    dom.timerFill.style.width = '100%';
    dom.timerFill.className = 'timer-fill';
    dom.hudTimer.parentElement.classList.remove('is-danger');
    dom.phaseLabel.textContent = '준비';
    dom.swipeStage.classList.remove('is-hit-bad', 'is-hit-ok');
    dom.feedbackPop.className = 'feedback-pop';
    dom.feedbackPop.textContent = '';
    dom.streakBanner.classList.remove('is-visible');
    syncHud();

    // Render an initial hidden placeholder arrow so layout is steady
    dom.arrowCard.className = 'arrow-card is-blue';
    dom.arrowRotator.style.transform = 'rotate(0deg)';
    dom.ruleBadge.className = 'rule-badge is-blue';
    dom.ruleBadgeSymbol.textContent = '=';
    dom.ruleBadgeText.textContent = '준비!';

    // Snappy countdown: 3 (240ms) -> 2 (240ms) -> 1 (240ms) -> GO! (180ms)
    dom.countdownOverlay.classList.add('is-active');
    const seq = [
      { txt: '3', delay: 0, go: false },
      { txt: '2', delay: 280, go: false },
      { txt: '1', delay: 560, go: false },
      { txt: '시작!', delay: 840, go: true }
    ];

    seq.forEach((step) => {
      const t = setTimeout(() => {
        if (!state || state.status !== 'countdown') return;
        dom.countdownNum.textContent = step.txt;
        dom.countdownNum.style.animation = 'none';
        void dom.countdownNum.offsetWidth;
        dom.countdownNum.style.animation = '';
        Audio.playCountdown(step.go);
      }, step.delay);
      countdownTimers.push(t);
    });

    const startT = setTimeout(() => {
      if (!state || state.status !== 'countdown') return;
      dom.countdownOverlay.classList.remove('is-active');
      state.status = 'playing';
      state.startTime = performance.now();
      generateNextPrompt();
      startGameLoop();
    }, 1060);
    countdownTimers.push(startT);
  }

  function handleDirectionInput(dir) {
    if (!state || state.status !== 'playing' || !state.prompt) return;
    const now = performance.now();
    if (now < lockUntil) return;

    const { color, expected } = state.prompt;
    const reactMs = Math.max(40, Math.round(now - state.promptShownAt));
    state.totalAttempts += 1;
    state.byColor[color].total += 1;

    if (dir === expected) {
      state.totalCorrect += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const rule = Rules.RULE_META[color];
      const mult = Rules.getMultiplier(state.combo);
      const speedBonus = Math.max(0, Math.round((1500 - reactMs) / 18));
      const gained = Math.round((rule.basePoints + speedBonus) * mult);
      state.score += gained;

      state.responseTimes.push(reactMs);
      state.byColor[color].correct += 1;
      state.byColor[color].times.push(reactMs);

      Audio.playCorrect(state.combo, color);
      flashButton(dir, true);
      showFeedback(`+${gained}`, true);
      spawnBurst(rule.color, state.combo % 10 === 0 ? 20 : 10);

      dom.hudCombo.parentElement.classList.remove('is-pop');
      void dom.hudCombo.parentElement.offsetWidth;
      dom.hudCombo.parentElement.classList.add('is-pop');

      if (navigator.vibrate) {
        try { navigator.vibrate(10); } catch (_) {}
      }

      syncHud();
      generateNextPrompt();
    } else {
      state.combo = 0;
      lockUntil = now + 240;

      Audio.playWrong();
      flashButton(dir, false);

      const expectedGlyph = Rules.DIR_META[expected].glyph;
      const hint = color === 'yellow'
        ? `시계90° → ${expectedGlyph}`
        : color === 'red'
          ? `반대로 → ${expectedGlyph}`
          : `그대로 → ${expectedGlyph}`;
      showFeedback(`앗! ${hint}`, false);

      dom.swipeStage.classList.remove('is-hit-bad');
      void dom.swipeStage.offsetWidth;
      dom.swipeStage.classList.add('is-hit-bad');
      setTimeout(() => dom.swipeStage.classList.remove('is-hit-bad'), 300);

      if (navigator.vibrate) {
        try { navigator.vibrate([25, 20, 25]); } catch (_) {}
      }

      syncHud();
      setTimeout(() => {
        if (state && state.status === 'playing') {
          generateNextPrompt();
        }
      }, 240);
    }
  }

  function finishGame() {
    if (!state || state.status === 'ended') return;
    state.status = 'ended';
    stopLoop();
    clearCountdownTimers();
    Audio.playGameOver();

    const report = Rules.computeReport(state);
    lastReport = report;

    const isNewBest = report.score > record.bestScore;
    record.plays += 1;
    if (report.score > record.bestScore) record.bestScore = report.score;
    if (report.maxCombo > record.bestCombo) record.bestCombo = report.maxCombo;
    saveRecord(record);
    syncRecordUI();

    renderResultScreen(report, isNewBest);
    resultEnteredAt = performance.now();
    showScreen('result');
  }

  function renderResultScreen(report, isNewBest) {
    dom.resGradePill.textContent = report.tier.grade;
    dom.newRecordPill.classList.toggle('is-hidden', !isNewBest);
    dom.resTierTitle.textContent = report.tier.title;
    dom.resComment.textContent = report.weaknessLine;

    dom.resScore.textContent = report.score.toLocaleString();
    dom.resMaxCombo.textContent = `${report.maxCombo}`;
    dom.resAccuracy.textContent = `${report.accuracy}%`;
    dom.resAvgMs.textContent = report.avgMs ? `${report.avgMs}ms` : '--';

    dom.resLeftPct.textContent = `${report.leftPct}%`;
    dom.resRightPct.textContent = `${report.rightPct}%`;
    dom.balanceLeftFill.style.width = `${report.leftPct}%`;
    dom.balanceRightFill.style.width = `${report.rightPct}%`;

    const colorItems = [
      { key: 'blue', name: '파랑 그대로' },
      { key: 'red', name: '빨강 반대로' },
      { key: 'yellow', name: '노랑 시계90°' }
    ];
    dom.colorBreakdown.innerHTML = colorItems.map((c) => {
      const s = report.colorSummary[c.key];
      const dotColor = Rules.RULE_META[c.key].color;
      return (
        `<div class="cb-item">` +
          `<div class="cb-head"><i class="lg-dot" style="background:${dotColor};display:inline-block;"></i>${c.name}</div>` +
          `<strong>${s.accuracy}%</strong>` +
          `<small>${s.total > 0 ? `${s.correct}/${s.total} · ${s.avgMs}ms` : '미출제'}</small>` +
        `</div>`
      );
    }).join('');

    Card.renderScorecard(dom.scorecardCanvas, report, {
      isNewBest,
      bestScore: record.bestScore
    });
    dom.toastMsg.textContent = '';
  }

  /* ---------------- Event Bindings ---------------- */
  dom.startBtn.addEventListener('click', () => {
    Audio.playClick();
    beginGame();
  });

  dom.replayBtn.addEventListener('click', () => {
    Audio.playClick();
    beginGame();
  });

  dom.restartMidBtn.addEventListener('click', () => {
    Audio.playClick();
    beginGame();
  });

  dom.brandHomeBtn.addEventListener('click', () => {
    Audio.playClick();
    clearCountdownTimers();
    stopLoop();
    state = null;
    dom.countdownOverlay.classList.remove('is-active');
    showScreen('title');
  });

  dom.muteBtn.addEventListener('click', () => {
    Audio.toggleMute();
    syncMuteUI();
  });

  // D-Pad pointer events (zero tap delay)
  dom.dpadButtons.forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('is-pressed');
      handleDirectionInput(btn.dataset.dir);
    });
    const clear = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerup', clear);
    btn.addEventListener('pointercancel', clear);
    btn.addEventListener('pointerleave', clear);
  });

  // Swipe gestures on arrow stage
  let swipeStart = null;
  dom.swipeStage.addEventListener('pointerdown', (e) => {
    if (currentScreen !== 'play') return;
    swipeStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });

  dom.swipeStage.addEventListener('pointerup', (e) => {
    if (!swipeStart || e.pointerId !== swipeStart.id) return;
    const dx = e.clientX - swipeStart.x;
    const dy = e.clientY - swipeStart.y;
    swipeStart = null;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 26) return;
    const dir = absX > absY ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    handleDirectionInput(dir);
  });

  dom.swipeStage.addEventListener('pointercancel', () => {
    swipeStart = null;
  });

  // Keyboard support (Arrow keys + WASD + Space/Enter + M)
  const KEY_TO_DIR = {
    ArrowUp: 'up',    KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right'
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      Audio.toggleMute();
      syncMuteUI();
      return;
    }

    if (currentScreen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      beginGame();
      return;
    }

    if (currentScreen === 'result' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR')) {
      if (performance.now() - resultEnteredAt > 450) {
        e.preventDefault();
        beginGame();
      }
      return;
    }

    const dir = KEY_TO_DIR[e.code];
    if (dir && currentScreen === 'play') {
      e.preventDefault();
      if (e.repeat) return;
      handleDirectionInput(dir);
    }
  });

  // PNG Download
  dom.downloadPngBtn.addEventListener('click', async () => {
    if (!lastReport) return;
    Audio.playClick();
    const filename = await Card.downloadScorecard(dom.scorecardCanvas, lastReport.score);
    dom.toastMsg.textContent = `성적표 저장 완료: ${filename}`;
  });

  // Copy summary text
  dom.copyResultBtn.addEventListener('click', async () => {
    if (!lastReport) return;
    Audio.playClick();
    const text =
      `[화살표 청기백기 반대로 누르기]\n` +
      `등급 ${lastReport.tier.grade} · ${lastReport.tier.title}\n` +
      `점수 ${lastReport.score.toLocaleString()}점 | 최대 콤보 ${lastReport.maxCombo} | 정확도 ${lastReport.accuracy}% | 평균 ${lastReport.avgMs}ms\n` +
      `좌뇌 ${lastReport.leftPct}% : 우뇌 ${lastReport.rightPct}% (${lastReport.brainType})\n` +
      `"${lastReport.weaknessLine}"`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        dom.toastMsg.textContent = '기록 텍스트를 복사했어요!';
      } else {
        throw new Error('no clipboard');
      }
    } catch (_) {
      dom.toastMsg.textContent = '성적표 PNG 저장 버튼을 이용해 주세요.';
    }
  });

  window.addEventListener('resize', () => {
    if (currentScreen === 'play') resizeFxCanvas();
  });

  // Initialize
  syncRecordUI();
  syncMuteUI();
})();
