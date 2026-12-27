/* 가위바위보 청개구리 (일부러 지기 60초) — Core Game Engine */
(function () {
  'use strict';

  const TOTAL_DURATION_MS = 60000;
  const WARMUP_ROUNDS = 2;
  const WARMUP_LIMIT_MS = 1500;
  const CORE_LIMIT_MS = 800; // Core 0.8s reflex limit
  const FAST_THRESHOLD_MS = 450;
  const WRONG_PENALTY_MS = 1000; // -1.0s penalty on mistake
  const FEEDBACK_PAUSE_MS = 320; // Brief stun on wrong/timeout so brain sees correct answer
  const FEVER_STEP = 10;

  const HANDS = ['scissors', 'rock', 'paper'];
  const HAND_LABEL = {
    scissors: '가위',
    rock: '바위',
    paper: '보'
  };

  // What player hand beats / loses to / draws opponent hand
  const BEATS = {
    scissors: 'rock',
    rock: 'paper',
    paper: 'scissors'
  };
  const LOSES_TO = {
    scissors: 'paper',
    rock: 'scissors',
    paper: 'rock'
  };

  const RULE_META = {
    win: { key: 'win', text: '이겨라!', symbol: '▲', hint: '상대를 이기는 손을 누르세요', color: '#1D6BFF', soft: '#EBF2FF' },
    lose: { key: 'lose', text: '져라!', symbol: '▼', hint: '상대한테 지는 손을 누르세요', color: '#FF3B4E', soft: '#FFECEE' },
    draw: { key: 'draw', text: '비겨라!', symbol: '＝', hint: '상대와 똑같은 손을 누르세요', color: '#E09A00', soft: '#FFF6D1' }
  };

  // Custom thick-outlined cartoon SVG hands (100% original, zero external assets)
  function getHandSvg(hand, variant) {
    const fill = variant === 'opponent' ? '#B8F2C6' : '#FFFDF5';
    const shade = variant === 'opponent' ? '#7EDB9B' : '#FFE8B6';
    const cuff = variant === 'opponent' ? '#32C87A' : '#1D6BFF';

    if (hand === 'rock') {
      return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect x="34" y="88" width="52" height="18" rx="7" fill="${cuff}" stroke="#16241B" stroke-width="5"/>
        <path d="M26 52 C26 32, 94 32, 94 52 L94 74 C94 88, 82 94, 60 94 C38 94, 26 88, 26 74 Z" fill="${fill}" stroke="#16241B" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M32 68 C40 84, 80 84, 88 68" fill="none" stroke="${shade}" stroke-width="6" stroke-linecap="round"/>
        <rect x="30" y="34" width="15" height="24" rx="7" fill="${fill}" stroke="#16241B" stroke-width="4.5"/>
        <rect x="45" y="29" width="15" height="28" rx="7" fill="${fill}" stroke="#16241B" stroke-width="4.5"/>
        <rect x="60" y="29" width="15" height="28" rx="7" fill="${fill}" stroke="#16241B" stroke-width="4.5"/>
        <rect x="75" y="35" width="15" height="23" rx="7" fill="${fill}" stroke="#16241B" stroke-width="4.5"/>
        <path d="M25 60 Q48 48 64 62 Q69 68 62 74 Q42 74 26 70 Z" fill="${fill}" stroke="#16241B" stroke-width="4.5" stroke-linejoin="round"/>
      </svg>`;
    }

    if (hand === 'scissors') {
      return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect x="35" y="90" width="50" height="16" rx="7" fill="${cuff}" stroke="#16241B" stroke-width="5"/>
        <!-- V Fingers -->
        <path d="M34 62 L24 22 C22 14, 36 11, 39 19 L53 56 Z" fill="${fill}" stroke="#16241B" stroke-width="5" stroke-linejoin="round"/>
        <path d="M54 58 L67 19 C70 11, 84 14, 82 22 L72 62 Z" fill="${fill}" stroke="#16241B" stroke-width="5" stroke-linejoin="round"/>
        <!-- Palm -->
        <path d="M28 60 C28 50, 88 50, 90 64 L90 77 C90 90, 78 95, 60 95 C41 95, 28 90, 28 76 Z" fill="${fill}" stroke="#16241B" stroke-width="5.5" stroke-linejoin="round"/>
        <!-- Folded ring/pinky -->
        <rect x="65" y="53" width="13" height="21" rx="6" fill="${shade}" stroke="#16241B" stroke-width="4"/>
        <rect x="77" y="56" width="12" height="19" rx="6" fill="${shade}" stroke="#16241B" stroke-width="4"/>
        <!-- Thumb -->
        <path d="M27 65 Q48 56 62 70 Q66 76 58 80 Q40 81 27 75 Z" fill="${fill}" stroke="#16241B" stroke-width="4.5" stroke-linejoin="round"/>
      </svg>`;
    }

    // paper
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <rect x="37" y="91" width="46" height="15" rx="7" fill="${cuff}" stroke="#16241B" stroke-width="5"/>
      <!-- Spread fingers -->
      <path d="M35 64 L16 49 C10 44, 18 33, 25 38 L44 54 Z" fill="${fill}" stroke="#16241B" stroke-width="4.8" stroke-linejoin="round"/>
      <rect x="31" y="21" width="14" height="39" rx="7" transform="rotate(-11 38 40)" fill="${fill}" stroke="#16241B" stroke-width="4.8"/>
      <rect x="49" y="13" width="14" height="44" rx="7" fill="${fill}" stroke="#16241B" stroke-width="4.8"/>
      <rect x="67" y="17" width="14" height="41" rx="7" transform="rotate(8 74 37)" fill="${fill}" stroke="#16241B" stroke-width="4.8"/>
      <rect x="82" y="29" width="13" height="35" rx="6.5" transform="rotate(17 88 46)" fill="${fill}" stroke="#16241B" stroke-width="4.8"/>
      <!-- Palm -->
      <path d="M31 60 C31 48, 89 48, 89 62 L87 77 C86 90, 75 95, 60 95 C44 95, 32 90, 31 76 Z" fill="${fill}" stroke="#16241B" stroke-width="5.5" stroke-linejoin="round"/>
      <path d="M44 74 Q60 82 76 74" fill="none" stroke="${shade}" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  }

  // DOM References
  const el = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    topBestPill: document.getElementById('topBestPill'),
    muteBtn: document.getElementById('muteBtn'),

    introScreen: document.getElementById('introScreen'),
    playScreen: document.getElementById('playScreen'),
    resultScreen: document.getElementById('resultScreen'),

    startBtn: document.getElementById('startBtn'),
    introBestInfo: document.getElementById('introBestInfo'),

    timerBox: document.getElementById('timerBox'),
    hudTime: document.getElementById('hudTime'),
    hudScore: document.getElementById('hudScore'),
    hudCombo: document.getElementById('hudCombo'),
    comboBox: document.getElementById('comboBox'),
    scoreBox: document.querySelector('.hud-score'),
    globalProgressFill: document.getElementById('globalProgressFill'),
    phaseChip: document.getElementById('phaseChip'),
    feverChip: document.getElementById('feverChip'),
    limitChip: document.getElementById('limitChip'),

    arenaCard: document.getElementById('arenaCard'),
    fxLayer: document.getElementById('fxLayer'),
    twistBadge: document.getElementById('twistBadge'),
    ruleBanner: document.getElementById('ruleBanner'),
    ruleSymbol: document.getElementById('ruleSymbol'),
    ruleText: document.getElementById('ruleText'),
    judgeFrog: document.getElementById('judgeFrog'),
    opponentBubble: document.getElementById('opponentBubble'),
    opponentHandSlot: document.getElementById('opponentHandSlot'),
    opponentHandLabel: document.getElementById('opponentHandLabel'),
    feedbackLine: document.getElementById('feedbackLine'),
    roundTimerFill: document.getElementById('roundTimerFill'),
    roundPromptHint: document.getElementById('roundPromptHint'),
    roundTimerText: document.getElementById('roundTimerText'),

    controlsGrid: document.getElementById('controlsGrid'),
    btnScissors: document.getElementById('btnScissors'),
    btnRock: document.getElementById('btnRock'),
    btnPaper: document.getElementById('btnPaper'),
    miniCounter: document.getElementById('miniCounter'),
    abortBtn: document.getElementById('abortBtn'),

    newRecordBadge: document.getElementById('newRecordBadge'),
    resultGradeStamp: document.getElementById('resultGradeStamp'),
    resultGradeTitle: document.getElementById('resultGradeTitle'),
    resultArchetype: document.getElementById('resultArchetype'),
    resultComment: document.getElementById('resultComment'),
    resultScore: document.getElementById('resultScore'),
    resultBestCompare: document.getElementById('resultBestCompare'),
    resMaxCombo: document.getElementById('resMaxCombo'),
    resAccuracy: document.getElementById('resAccuracy'),
    resAvgMs: document.getElementById('resAvgMs'),
    resFastestMs: document.getElementById('resFastestMs'),
    breakdownList: document.getElementById('breakdownList'),
    scorecardPreviewImg: document.getElementById('scorecardPreviewImg'),
    scorecardCanvas: document.getElementById('scorecardCanvas'),
    downloadCardBtn: document.getElementById('downloadCardBtn'),
    copyResultBtn: document.getElementById('copyResultBtn'),
    retryBtn: document.getElementById('retryBtn'),
    actionToast: document.getElementById('actionToast')
  };

  const HAND_BTNS = {
    scissors: el.btnScissors,
    rock: el.btnRock,
    paper: el.btnPaper
  };

  // Inject custom SVGs into buttons
  document.querySelectorAll('[data-svg-hand]').forEach((node) => {
    node.innerHTML = getHandSvg(node.dataset.svgHand, 'player');
  });

  const sound = new window.SoundEngine();

  // State
  let mode = 'intro'; // 'intro' | 'play' | 'result'
  let rafId = null;
  let lastFrameTs = 0;
  let pauseTimer = null;
  let frogResetTimer = null;
  let toastTimer = null;
  let lastSecondTick = 60;

  let game = null;
  let lastResultPayload = null;

  function createFreshStats() {
    return {
      score: 0,
      combo: 0,
      maxCombo: 0,
      correct: 0,
      wrong: 0,
      timeout: 0,
      roundNum: 0,
      sumMs: 0,
      fastestMs: null,
      avgMs: null,
      rules: {
        win: { total: 0, correct: 0, sumMs: 0 },
        lose: { total: 0, correct: 0, sumMs: 0 },
        draw: { total: 0, correct: 0, sumMs: 0 }
      }
    };
  }

  function getExpectedHand(rule, oppHand) {
    if (rule === 'win') return BEATS[oppHand];
    if (rule === 'lose') return LOSES_TO[oppHand];
    return oppHand;
  }

  function getRoundLimitMs(roundNum, solved) {
    if (roundNum <= WARMUP_ROUNDS) return WARMUP_LIMIT_MS;
    if (solved >= 50) return 680;
    if (solved >= 28) return 740;
    return CORE_LIMIT_MS;
  }

  function pickRule(roundNum, prevRule) {
    // Teach all 3 rules in the first 3 rounds starting with the star twist: 'lose'
    if (roundNum === 1) return 'lose';
    if (roundNum === 2) return 'win';
    if (roundNum === 3) return 'draw';

    const r = Math.random();
    let candidate = r < 0.42 ? 'lose' : r < 0.75 ? 'win' : 'draw';
    // Gently encourage brain-twist variety instead of 4 same rules in a row
    if (candidate === prevRule && Math.random() < 0.55) {
      const others = ['win', 'lose', 'draw'].filter((k) => k !== prevRule);
      candidate = others[Math.floor(Math.random() * others.length)];
    }
    return candidate;
  }

  function pickHand(rule, prevRule, prevHand) {
    let pool = HANDS.slice();
    if (rule === prevRule && prevHand) {
      pool = pool.filter((h) => h !== prevHand);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function updateMuteUI() {
    el.muteBtn.classList.toggle('is-muted', sound.muted);
    el.muteBtn.setAttribute('aria-pressed', String(sound.muted));
    el.muteBtn.setAttribute('aria-label', sound.muted ? '효과음 켜기' : '효과음 끄기');
  }

  function refreshBestBadges() {
    const best = window.RpsRanks.loadBest();
    el.topBestPill.textContent = `BEST ${best.bestScore.toLocaleString('ko-KR')}`;
    if (best.playCount > 0) {
      const msTxt = best.fastestMs ? ` · 최단 ${best.fastestMs}ms` : '';
      el.introBestInfo.textContent = `최고 ${best.bestScore.toLocaleString('ko-KR')}점 (${best.bestGrade}등급)${msTxt} · ${best.playCount}회 도전`;
    } else {
      el.introBestInfo.textContent = '아직 기록 없음 · 첫 성적표를 받아보세요!';
    }
  }

  function setScreen(next) {
    mode = next;
    el.introScreen.classList.toggle('is-active', next === 'intro');
    el.playScreen.classList.toggle('is-active', next === 'play');
    el.resultScreen.classList.toggle('is-active', next === 'result');
    document.body.classList.toggle('is-playing', next === 'play');
    if (next !== 'play') {
      document.body.classList.remove('is-fever');
    }
  }

  function clearTimers() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    if (frogResetTimer) {
      clearTimeout(frogResetTimer);
      frogResetTimer = null;
    }
  }

  function retriggerClass(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function setFrogMood(mood, isFever) {
    el.judgeFrog.classList.toggle('is-happy', mood === 'happy');
    el.judgeFrog.classList.toggle('is-shock', mood === 'shock');
    el.judgeFrog.classList.toggle('is-fever', Boolean(isFever));
    if (mood !== 'normal') {
      clearTimeout(frogResetTimer);
      frogResetTimer = setTimeout(() => {
        el.judgeFrog.classList.remove('is-happy', 'is-shock');
      }, 280);
    }
  }

  function spawnParticles(color, count = 9) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 54 + Math.random() * 58;
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
      p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 320)}deg`);
      p.style.background = i % 2 === 0 ? color : '#FFD43B';
      el.fxLayer.appendChild(p);
      setTimeout(() => p.remove(), 500);
    }
  }

  function spawnFloatText(text, kind) {
    const node = document.createElement('div');
    node.className = 'float-score' + (kind === 'bad' ? ' is-bad' : kind === 'fast' ? ' is-fast' : '');
    node.textContent = text;
    el.fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 540);
  }

  function clearButtonHighlights() {
    HANDS.forEach((h) => {
      HAND_BTNS[h].classList.remove('is-correct-flash', 'is-wrong-flash', 'is-answer-hint', 'is-pressed');
    });
  }

  function updateHud() {
    const sec = Math.max(0, game.timeLeftMs / 1000);
    el.hudTime.textContent = sec.toFixed(1);
    el.hudScore.textContent = game.stats.score.toLocaleString('ko-KR');
    el.hudCombo.textContent = String(game.stats.combo);

    const urgent = sec <= 10.0;
    el.timerBox.classList.toggle('is-urgent', urgent);
    el.globalProgressFill.classList.toggle('is-urgent', urgent);
    el.globalProgressFill.style.transform = `scaleX(${Math.max(0, Math.min(1, game.timeLeftMs / TOTAL_DURATION_MS))})`;

    const isFever = game.stats.combo >= FEVER_STEP;
    el.comboBox.classList.toggle('is-hot', isFever);
    el.feverChip.hidden = !isFever;
    document.body.classList.toggle('is-fever', isFever && mode === 'play');

    el.miniCounter.textContent = `정답 ${game.stats.correct} · 오답 ${game.stats.wrong} · 시간초과 ${game.stats.timeout}`;
  }

  function nextRound() {
    if (!game || mode !== 'play') return;
    if (game.timeLeftMs <= 0) {
      finishGame();
      return;
    }

    clearButtonHighlights();
    const s = game.stats;
    s.roundNum += 1;
    const prevRule = game.rule;
    const prevHand = game.oppHand;

    const rule = pickRule(s.roundNum, prevRule);
    const oppHand = pickHand(rule, prevRule, prevHand);
    const limitMs = getRoundLimitMs(s.roundNum, s.correct);

    game.rule = rule;
    game.oppHand = oppHand;
    game.expectedHand = getExpectedHand(rule, oppHand);
    game.roundLimitMs = limitMs;
    game.roundElapsedMs = 0;
    game.roundStartPerf = performance.now();
    game.roundActive = true;

    const isFlip = prevRule !== null && prevRule !== rule;
    if (isFlip && s.roundNum > 3) {
      sound.playRuleFlip();
      el.twistBadge.hidden = false;
      retriggerClass(el.twistBadge, 'twist-badge');
    } else {
      el.twistBadge.hidden = true;
    }

    const meta = RULE_META[rule];
    el.arenaCard.dataset.rule = rule;
    el.ruleSymbol.textContent = meta.symbol;
    el.ruleText.textContent = meta.text;
    el.roundPromptHint.textContent = meta.hint;
    el.opponentHandSlot.innerHTML = getHandSvg(oppHand, 'opponent');
    el.opponentHandLabel.textContent = HAND_LABEL[oppHand];

    retriggerClass(el.ruleBanner, 'is-pop');
    retriggerClass(el.opponentBubble, 'is-pop');

    if (s.roundNum <= WARMUP_ROUNDS) {
      el.phaseChip.textContent = `워밍업 ${s.roundNum}/${WARMUP_ROUNDS}`;
    } else if (s.correct >= 50) {
      el.phaseChip.textContent = '초가속 구간';
    } else if (s.correct >= 28) {
      el.phaseChip.textContent = '가속 구간';
    } else {
      el.phaseChip.textContent = `라운드 ${s.roundNum}`;
    }
    el.limitChip.textContent = `제한 ${(limitMs / 1000).toFixed(2)}초`;
    el.roundTimerFill.style.transform = 'scaleX(1)';
    el.roundTimerFill.classList.remove('is-low');
    el.roundTimerText.textContent = `${(limitMs / 1000).toFixed(2)}s`;
    el.judgeFrog.classList.toggle('is-fever', s.combo >= FEVER_STEP);
  }

  function handleAnswer(hand) {
    if (mode !== 'play' || !game || !game.roundActive) return;

    game.roundActive = false;
    const perfRt = Math.round(performance.now() - (game.roundStartPerf || performance.now()));
    const rt = Math.max(1, Math.min(game.roundLimitMs, Math.max(Math.round(game.roundElapsedMs), perfRt)));
    const s = game.stats;
    const rBucket = s.rules[game.rule];
    rBucket.total += 1;

    const btn = HAND_BTNS[hand];
    const isCorrect = hand === game.expectedHand;
    const isFeverBefore = s.combo >= FEVER_STEP;

    if (isCorrect) {
      s.correct += 1;
      s.combo += 1;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      s.sumMs += rt;
      if (s.fastestMs === null || rt < s.fastestMs) s.fastestMs = rt;
      rBucket.correct += 1;
      rBucket.sumMs += rt;

      const isFever = s.combo >= FEVER_STEP;
      const isFast = rt <= FAST_THRESHOLD_MS;
      const speedBonus = isFast ? 60 : Math.max(0, Math.round((game.roundLimitMs - rt) / 15));
      const comboBonus = Math.min(180, s.combo * 8);
      const pts = (100 + speedBonus + comboBonus) * (isFever ? 2 : 1);
      s.score += pts;

      btn.classList.add('is-correct-flash');
      retriggerClass(el.arenaCard, 'is-flash-good');
      retriggerClass(el.scoreBox, 'is-bump');
      retriggerClass(el.comboBox, 'is-bump');
      setFrogMood('happy', isFever);

      if (!isFeverBefore && isFever) {
        sound.playFeverEnter();
        spawnParticles('#FFD43B', 14);
        spawnFloatText('🔥 FEVER ×2!', 'fast');
        el.feedbackLine.className = 'feedback-line is-fast';
        el.feedbackLine.textContent = `피버 돌입! +${pts}점 (${rt}ms)`;
      } else {
        sound.playCorrect(s.combo, isFever);
        if (isFast) sound.playFast();
        spawnParticles(RULE_META[game.rule].color, isFever ? 12 : 8);
        spawnFloatText(isFast ? `번개! +${pts}` : `+${pts}`, isFast ? 'fast' : 'good');
        el.feedbackLine.className = 'feedback-line' + (isFast ? ' is-fast' : '');
        el.feedbackLine.textContent = isFast
          ? `⚡ 칼답 ${rt}ms! (+${pts})`
          : `정답! ${rt}ms (+${pts})`;
      }

      updateHud();
      pauseTimer = setTimeout(nextRound, 95);
    } else {
      s.wrong += 1;
      s.combo = 0;
      game.timeLeftMs = Math.max(0, game.timeLeftMs - WRONG_PENALTY_MS);

      sound.playWrong();
      btn.classList.add('is-wrong-flash');
      HAND_BTNS[game.expectedHand].classList.add('is-answer-hint');
      retriggerClass(el.arenaCard, 'is-shake');
      retriggerClass(el.arenaCard, 'is-flash-bad');
      setFrogMood('shock', false);
      spawnFloatText('-1.0초', 'bad');

      el.feedbackLine.className = 'feedback-line is-bad';
      el.feedbackLine.textContent = `앗! ${RULE_META[game.rule].text} 정답은 ‘${HAND_LABEL[game.expectedHand]}’`;

      updateHud();
      pauseTimer = setTimeout(() => {
        if (game && game.timeLeftMs <= 0) finishGame();
        else nextRound();
      }, FEEDBACK_PAUSE_MS);
    }
  }

  function handleTimeout() {
    if (mode !== 'play' || !game || !game.roundActive) return;

    game.roundActive = false;
    const s = game.stats;
    s.timeout += 1;
    s.combo = 0;
    s.rules[game.rule].total += 1;

    sound.playTimeout();
    HAND_BTNS[game.expectedHand].classList.add('is-answer-hint');
    retriggerClass(el.arenaCard, 'is-shake');
    retriggerClass(el.arenaCard, 'is-flash-bad');
    setFrogMood('shock', false);
    spawnFloatText('시간 초과!', 'bad');

    el.feedbackLine.className = 'feedback-line is-bad';
    el.feedbackLine.textContent = `시간 초과! 정답은 ‘${HAND_LABEL[game.expectedHand]}’`;

    updateHud();
    pauseTimer = setTimeout(() => {
      if (game && game.timeLeftMs <= 0) finishGame();
      else nextRound();
    }, FEEDBACK_PAUSE_MS);
  }

  function loop(ts) {
    if (mode !== 'play' || !game) return;
    const dt = Math.min(80, Math.max(0, ts - lastFrameTs));
    lastFrameTs = ts;

    game.timeLeftMs = Math.max(0, game.timeLeftMs - dt);
    const secCeil = Math.ceil(game.timeLeftMs / 1000);
    if (secCeil < lastSecondTick && secCeil <= 5 && secCeil >= 1) {
      sound.playTickUrgent();
    }
    lastSecondTick = secCeil;

    if (game.roundActive) {
      game.roundElapsedMs += dt;
      const rem = Math.max(0, game.roundLimitMs - game.roundElapsedMs);
      const ratio = rem / game.roundLimitMs;
      el.roundTimerFill.style.transform = `scaleX(${ratio})`;
      el.roundTimerFill.classList.toggle('is-low', ratio < 0.34);
      el.roundTimerText.textContent = `${(rem / 1000).toFixed(2)}s`;
      if (rem <= 0) {
        handleTimeout();
      }
    }

    updateHud();

    if (game.timeLeftMs <= 0) {
      finishGame();
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  function startGame() {
    clearTimers();
    sound.unlock();
    sound.playStart();

    game = {
      timeLeftMs: TOTAL_DURATION_MS,
      roundLimitMs: WARMUP_LIMIT_MS,
      roundElapsedMs: 0,
      roundActive: false,
      rule: null,
      oppHand: null,
      expectedHand: null,
      stats: createFreshStats()
    };
    lastSecondTick = 60;

    el.feedbackLine.className = 'feedback-line';
    el.feedbackLine.innerHTML = '&nbsp;';
    el.actionToast.textContent = '';

    setScreen('play');
    updateHud();
    nextRound();

    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function finishGame() {
    if (!game) return;
    clearTimers();

    const s = game.stats;
    s.avgMs = s.correct > 0 ? Math.round(s.sumMs / s.correct) : null;

    const evaluation = window.RpsRanks.evaluateRun(s);
    const recordInfo = window.RpsRanks.saveRun(s, evaluation);
    lastResultPayload = { stats: s, evaluation, recordInfo };

    sound.playFinish(evaluation.tier.grade);
    refreshBestBadges();

    // Populate Result UI
    el.newRecordBadge.hidden = !recordInfo.isNewBest;
    el.resultGradeStamp.textContent = evaluation.tier.grade;
    el.resultGradeStamp.style.background = evaluation.tier.accent;
    el.resultGradeTitle.textContent = evaluation.tier.title;
    el.resultArchetype.textContent = `# ${evaluation.archetype}`;
    el.resultComment.textContent = evaluation.comment;
    el.resultScore.textContent = `${s.score.toLocaleString('ko-KR')}점`;
    el.resultBestCompare.textContent = recordInfo.isNewBest
      ? '역대 최고 기록을 경신했어요!'
      : `역대 최고 ${recordInfo.next.bestScore.toLocaleString('ko-KR')}점`;

    el.resMaxCombo.textContent = `${s.maxCombo}`;
    el.resAccuracy.textContent = `${evaluation.accuracy}%`;
    el.resAvgMs.textContent = s.avgMs ? `${s.avgMs}ms` : '-';
    el.resFastestMs.textContent = s.fastestMs ? `${s.fastestMs}ms` : '-';

    // Rule breakdown bars
    el.breakdownList.innerHTML = ['win', 'lose', 'draw']
      .map((key) => {
        const meta = RULE_META[key];
        const bucket = s.rules[key];
        const rate = evaluation.rates[key];
        const avg = evaluation.avgMsByRule[key];
        return `<div class="bd-row">
          <span>${meta.symbol} ${meta.text.replace('!', '')}</span>
          <span class="bd-bar-track"><span class="bd-bar-fill" style="width:${rate}%;background:${meta.color};display:block;"></span></span>
          <span class="bd-rate">${rate}% (${bucket.correct}/${bucket.total})</span>
          <span class="bd-ms">${avg ? avg + 'ms' : '-'}</span>
        </div>`;
      })
      .join('');

    // Render 1080x1350 Scorecard Canvas & preview image
    window.RpsCard.renderScorecard(el.scorecardCanvas, s, evaluation, recordInfo);
    try {
      el.scorecardPreviewImg.src = el.scorecardCanvas.toDataURL('image/png');
    } catch (_) {}

    setScreen('result');
    window.scrollTo(0, 0);
  }

  function showToast(msg) {
    el.actionToast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.actionToast.textContent = '';
    }, 2400);
  }

  function downloadScorecardPng() {
    if (!lastResultPayload) return;
    const filename = `rps-lose-scorecard-${lastResultPayload.evaluation.tier.grade.replace('+', 'plus')}-${lastResultPayload.stats.score}.png`;
    try {
      if (el.scorecardCanvas.toBlob) {
        el.scorecardCanvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          showToast('성적표 PNG(1080×1350) 저장을 시작했어요!');
        }, 'image/png');
        return;
      }
      const dataUrl = el.scorecardCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('성적표 PNG(1080×1350) 저장을 시작했어요!');
    } catch (_) {
      showToast('이미지를 길게 눌러 저장해 주세요.');
    }
  }

  function copyResultText() {
    if (!lastResultPayload) return;
    const { stats, evaluation } = lastResultPayload;
    const text = [
      `🐸 가위바위보 청개구리 (일부러 지기 60초)`,
      `등급: ${evaluation.tier.grade} [${evaluation.tier.title}]`,
      `점수: ${stats.score.toLocaleString('ko-KR')}점 · 최고 콤보 ${stats.maxCombo}`,
      `정확도: ${evaluation.accuracy}% · 평균 반응 ${stats.avgMs ? stats.avgMs + 'ms' : '-'}`,
      `이겨라 ${evaluation.rates.win}% / 져라 ${evaluation.rates.lose}% / 비겨라 ${evaluation.rates.draw}%`
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast('결과 텍스트를 복사했어요!'))
        .catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('결과 텍스트를 복사했어요!');
    } catch (_) {
      showToast('복사를 지원하지 않는 환경입니다.');
    }
  }

  // Bind UI Events
  updateMuteUI();
  refreshBestBadges();

  el.muteBtn.addEventListener('click', () => {
    sound.toggleMute();
    updateMuteUI();
  });

  el.brandHomeBtn.addEventListener('click', () => {
    clearTimers();
    game = null;
    setScreen('intro');
    refreshBestBadges();
  });

  el.abortBtn.addEventListener('click', () => {
    clearTimers();
    game = null;
    setScreen('intro');
    refreshBestBadges();
  });

  el.startBtn.addEventListener('click', startGame);
  el.retryBtn.addEventListener('click', startGame);
  el.downloadCardBtn.addEventListener('click', downloadScorecardPng);
  el.copyResultBtn.addEventListener('click', copyResultText);

  // Instant pointerdown handling for mobile & mouse + click fallback
  HANDS.forEach((hand) => {
    const btn = HAND_BTNS[hand];
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      btn.classList.add('is-pressed');
      handleAnswer(hand);
    });
    btn.addEventListener('pointerup', () => btn.classList.remove('is-pressed'));
    btn.addEventListener('pointercancel', () => btn.classList.remove('is-pressed'));
    btn.addEventListener('pointerleave', () => btn.classList.remove('is-pressed'));
    // Keyboard accessibility (click triggered by Enter/Space when button focused)
    btn.addEventListener('click', (e) => {
      if (e.detail === 0) {
        handleAnswer(hand);
      }
    });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (key === 'm') {
      sound.toggleMute();
      updateMuteUI();
      return;
    }

    if (mode === 'intro' || mode === 'result') {
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        startGame();
      }
      return;
    }

    if (mode === 'play') {
      if (key === '1' || key === 'a' || key === 'arrowleft' || key === 'j') {
        e.preventDefault();
        HAND_BTNS.scissors.classList.add('is-pressed');
        handleAnswer('scissors');
        setTimeout(() => HAND_BTNS.scissors.classList.remove('is-pressed'), 90);
      } else if (key === '2' || key === 's' || key === 'arrowdown' || key === 'k') {
        e.preventDefault();
        HAND_BTNS.rock.classList.add('is-pressed');
        handleAnswer('rock');
        setTimeout(() => HAND_BTNS.rock.classList.remove('is-pressed'), 90);
      } else if (key === '3' || key === 'd' || key === 'arrowright' || key === 'l') {
        e.preventDefault();
        HAND_BTNS.paper.classList.add('is-pressed');
        handleAnswer('paper');
        setTimeout(() => HAND_BTNS.paper.classList.remove('is-pressed'), 90);
      }
    }
  });
})();
