(() => {
  'use strict';

  const GAME_DURATION_MS = 60000;
  const CORRECT_DELAY_MS = 480;
  const WRONG_DELAY_MS = 2300;
  const STORAGE_STATS_KEY = 'office_slang_quiz_stats_v1';
  const STORAGE_MUTE_KEY = 'office_slang_quiz_muted_v1';

  const DEMO_SAMPLES = [
    { surface: '“긍정적으로 검토해 보겠습니다.”', real: '사실상 안 한다는 정중한 거절' },
    { surface: '“급한 건 아니고 편하실 때 주세요.”', real: '오늘 퇴근 전까지는 무조건 달라는 뜻' },
    { surface: '“언제 밥 한 번 먹자!”', real: '훈훈하게 끝내는 헤어짐 인사' },
    { surface: '“아 네~ 알겠습니다.”', real: '감정 절전 모드 진입 신호' },
    { surface: '“딱히 뭐 별일은 아닌데...”', real: '서운한 게 꽤 크니 들어달라는 뜻' },
    { surface: '“점심 뭐 드실래요? 아무거나요.”', real: '국밥·한식 중 하나를 맞혀보라는 시험' }
  ];

  const ALL_QUESTIONS = Array.isArray(window.OFFICE_SLANG_QUESTIONS)
    ? window.OFFICE_SLANG_QUESTIONS
    : [];

  // ==================== 상태 ====================
  const state = {
    selectedCategory: 'ALL',
    phase: 'start', // 'start' | 'play' | 'result'
    muted: false,
    stats: loadStats(),
    deck: [],
    currentIndex: 0,
    currentShuffledOptions: [],
    currentCorrectPos: 0,
    questionStartedAt: 0,
    remainingMs: GAME_DURATION_MS,
    lastTickAt: 0,
    lastWholeSec: 60,
    rafId: null,
    timerPaused: false,
    locked: false,
    advanceTimer: null,
    advanceDeadline: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    solved: 0,
    correctCount: 0,
    mistakes: [],
    catStats: createEmptyCatStats(),
    demoIndex: 0,
    demoInterval: null,
    lastRunMeta: null,
    toastTimer: null
  };

  // ==================== DOM ====================
  const el = {
    startScreen: document.getElementById('startScreen'),
    playScreen: document.getElementById('playScreen'),
    resultScreen: document.getElementById('resultScreen'),
    muteBtns: document.querySelectorAll('.mute-btn'),
    startBestScore: document.getElementById('startBestScore'),
    startBestCombo: document.getElementById('startBestCombo'),
    startPlays: document.getElementById('startPlays'),
    modeChips: document.querySelectorAll('.mode-chip'),
    startBtn: document.getElementById('startBtn'),
    demoSurface: document.getElementById('demoSurface'),
    demoReal: document.getElementById('demoReal'),

    timerStat: document.getElementById('timerStat'),
    timerText: document.getElementById('timerText'),
    timerFill: document.getElementById('timerFill'),
    scoreText: document.getElementById('scoreText'),
    comboStat: document.getElementById('comboStat'),
    comboText: document.getElementById('comboText'),
    quitBtn: document.getElementById('quitBtn'),
    quizCard: document.getElementById('quizCard'),
    categoryBadge: document.getElementById('categoryBadge'),
    roleText: document.getElementById('roleText'),
    dangerBadge: document.getElementById('dangerBadge'),
    progressText: document.getElementById('progressText'),
    surfaceText: document.getElementById('surfaceText'),
    stampOverlay: document.getElementById('stampOverlay'),
    floatScore: document.getElementById('floatScore'),
    optionBtns: Array.from(document.querySelectorAll('.option-btn')),
    feedbackBar: document.getElementById('feedbackBar'),
    feedbackTitle: document.getElementById('feedbackTitle'),
    feedbackTip: document.getElementById('feedbackTip'),
    feedbackProgressFill: document.getElementById('feedbackProgressFill'),
    nextSkipBtn: document.getElementById('nextSkipBtn'),

    resultBadgePill: document.getElementById('resultBadgePill'),
    rankSeal: document.getElementById('rankSeal'),
    resultRank: document.getElementById('resultRank'),
    resultComment: document.getElementById('resultComment'),
    resScore: document.getElementById('resScore'),
    resBestScore: document.getElementById('resBestScore'),
    newScoreBadge: document.getElementById('newScoreBadge'),
    resAccuracy: document.getElementById('resAccuracy'),
    resSolved: document.getElementById('resSolved'),
    resMaxCombo: document.getElementById('resMaxCombo'),
    resBestCombo: document.getElementById('resBestCombo'),
    newComboBadge: document.getElementById('newComboBadge'),
    catBars: document.getElementById('catBars'),
    mistakeTitle: document.getElementById('mistakeTitle'),
    mistakeCount: document.getElementById('mistakeCount'),
    mistakeList: document.getElementById('mistakeList'),
    certCanvas: document.getElementById('certCanvas'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    copyResultBtn: document.getElementById('copyResultBtn'),
    retryBtn: document.getElementById('retryBtn'),
    toastMsg: document.getElementById('toastMsg')
  };

  // ==================== 저장소 ====================
  function createEmptyCatStats() {
    return {
      직장: { total: 0, correct: 0 },
      학교: { total: 0, correct: 0 },
      일상: { total: 0, correct: 0 }
    };
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_STATS_KEY);
      if (!raw) return { bestScore: 0, bestCombo: 0, plays: 0, lastScore: 0 };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        plays: Number(parsed.plays) || 0,
        lastScore: Number(parsed.lastScore) || 0
      };
    } catch {
      return { bestScore: 0, bestCombo: 0, plays: 0, lastScore: 0 };
    }
  }

  function saveStats() {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(state.stats));
    } catch {
      // 사파리 프라이빗 모드 등 저장 실패 무시
    }
  }

  function loadMute() {
    try {
      return localStorage.getItem(STORAGE_MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function saveMute() {
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, state.muted ? '1' : '0');
    } catch {
      // 무시
    }
  }

  // ==================== Web Audio API 효과음 ====================
  const sfx = {
    ctx: null,
    ensure() {
      if (state.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    tone(freq, startOffset, duration, type = 'sine', gainPeak = 0.14, freqEnd = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    click() {
      this.tone(540, 0, 0.055, 'triangle', 0.08, 420);
    },
    start() {
      this.tone(523.25, 0, 0.12, 'triangle', 0.13);
      this.tone(659.25, 0.08, 0.12, 'triangle', 0.13);
      this.tone(783.99, 0.16, 0.22, 'triangle', 0.15);
    },
    correct(combo) {
      const boost = Math.min(combo, 10) * 26;
      this.tone(523.25 + boost, 0, 0.11, 'sine', 0.15);
      this.tone(659.25 + boost, 0.06, 0.18, 'triangle', 0.15);
      if (combo >= 5 && combo % 5 === 0) {
        this.tone(783.99 + boost, 0.12, 0.16, 'triangle', 0.16);
        this.tone(1046.5 + boost, 0.18, 0.28, 'sine', 0.14);
      }
    },
    wrong() {
      this.tone(240, 0, 0.16, 'sawtooth', 0.09, 175);
      this.tone(180, 0.11, 0.22, 'sawtooth', 0.08, 120);
    },
    tick() {
      this.tone(880, 0, 0.04, 'square', 0.035);
    },
    finish(highRank) {
      if (highRank) {
        this.tone(523.25, 0, 0.14, 'triangle', 0.14);
        this.tone(659.25, 0.1, 0.14, 'triangle', 0.14);
        this.tone(783.99, 0.2, 0.14, 'triangle', 0.14);
        this.tone(1046.5, 0.3, 0.42, 'triangle', 0.16);
      } else {
        this.tone(440, 0, 0.16, 'triangle', 0.12);
        this.tone(392, 0.14, 0.16, 'triangle', 0.11);
        this.tone(329.63, 0.28, 0.32, 'triangle', 0.11);
      }
    }
  };

  function syncMuteUI() {
    el.muteBtns.forEach((btn) => {
      btn.classList.toggle('muted', state.muted);
      const icon = btn.querySelector('.mute-icon');
      if (icon) icon.textContent = state.muted ? '🔇' : '🔊';
      btn.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    });
  }

  function toggleMute() {
    state.muted = !state.muted;
    saveMute();
    syncMuteUI();
    if (!state.muted) sfx.click();
  }

  // ==================== 유틸 ====================
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function showScreen(name) {
    state.phase = name;
    el.startScreen.classList.toggle('active', name === 'start');
    el.playScreen.classList.toggle('active', name === 'play');
    el.resultScreen.classList.toggle('active', name === 'result');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function updateStartStatsUI() {
    el.startBestScore.textContent = `${state.stats.bestScore.toLocaleString('ko-KR')}점`;
    el.startBestCombo.textContent = `${state.stats.bestCombo}콤보`;
    el.startPlays.textContent = `${state.stats.plays}회`;
  }

  function showToast(msg) {
    clearTimeout(state.toastTimer);
    el.toastMsg.textContent = msg;
    state.toastTimer = setTimeout(() => {
      el.toastMsg.textContent = '';
    }, 2600);
  }

  function getRankInfo(score, accuracy) {
    if (score >= 2800 || (score >= 2200 && accuracy >= 90)) {
      return {
        tier: 'SSS',
        title: 'K-사회생활 눈치 만렙',
        certTitle: 'K-사회생활 눈치 만렙 인증서',
        seal: '눈치 만렙',
        comment: '행간을 넘어 상대 영혼까지 해독하는 인간 번역기 수준입니다.'
      };
    }
    if (score >= 2000) {
      return {
        tier: 'SS',
        title: '눈치 백단 생존자',
        certTitle: 'K-사회생활 눈치 백단 인증서',
        seal: '눈치 백단',
        comment: '회식 자율 참석과 마침표 "네."의 위험도를 즉시 감지합니다.'
      };
    }
    if (score >= 1450) {
      return {
        tier: 'S',
        title: '인간 뉘앙스 판독기',
        certTitle: 'K-사회생활 눈치 우수 인증서',
        seal: '우수 해독',
        comment: '웬만한 돌려말하기는 씨알도 안 먹히는 단단한 사회생활러입니다.'
      };
    }
    if (score >= 1000) {
      return {
        tier: 'A',
        title: '직장어 통역사',
        certTitle: 'K-사회생활 눈치 통역 인증서',
        seal: '통역 가능',
        comment: '기본적인 돌려말하기는 무리 없이 번역합니다. 가끔만 조심하세요!'
      };
    }
    if (score >= 600) {
      return {
        tier: 'B',
        title: '사회생활 1인분',
        certTitle: 'K-사회생활 눈치 수료 인증서',
        seal: '수료 완료',
        comment: '조금씩 감이 오는 중입니다. "편하실 때"만 잘 기억해도 반은 성공!'
      };
    }
    if (score >= 300) {
      return {
        tier: 'C',
        title: '눈치 입문자',
        certTitle: 'K-사회생활 눈치 입문 인증서',
        seal: '입문 단계',
        comment: '아직 겉말을 꽤 믿어주는 착한 영혼입니다. 오답 팁을 꼭 읽어보세요.'
      };
    }
    return {
      tier: 'D',
      title: '순진한 신입 영혼',
      certTitle: 'K-사회생활 눈치 보호 인증서',
      seal: '보호 필요',
      comment: '세상이 너무 착해 보이는 당신! 오늘부터 마침표 하나도 경계하세요.'
    };
  }

  // ==================== 시작 화면 데모 롤링 ====================
  function startDemoLoop() {
    stopDemoLoop();
    state.demoInterval = setInterval(() => {
      if (state.phase !== 'start') return;
      el.demoSurface.classList.add('demo-fading');
      el.demoReal.classList.add('demo-fading');
      setTimeout(() => {
        state.demoIndex = (state.demoIndex + 1) % DEMO_SAMPLES.length;
        const sample = DEMO_SAMPLES[state.demoIndex];
        el.demoSurface.textContent = sample.surface;
        el.demoReal.textContent = sample.real;
        el.demoSurface.classList.remove('demo-fading');
        el.demoReal.classList.remove('demo-fading');
      }, 240);
    }, 2800);
  }

  function stopDemoLoop() {
    if (state.demoInterval) {
      clearInterval(state.demoInterval);
      state.demoInterval = null;
    }
  }

  // ==================== 게임 진행 ====================
  function buildDeck() {
    const filtered = state.selectedCategory === 'ALL'
      ? ALL_QUESTIONS
      : ALL_QUESTIONS.filter((q) => q.category === state.selectedCategory);
    return shuffle(filtered);
  }

  function startGame() {
    if (!ALL_QUESTIONS.length) return;
    stopDemoLoop();
    clearAdvanceTimer();
    cancelTimerLoop();

    state.deck = buildDeck();
    state.currentIndex = 0;
    state.remainingMs = GAME_DURATION_MS;
    state.lastTickAt = performance.now();
    state.lastWholeSec = 60;
    state.timerPaused = false;
    state.locked = false;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.solved = 0;
    state.correctCount = 0;
    state.mistakes = [];
    state.catStats = createEmptyCatStats();
    state.lastRunMeta = null;

    sfx.ensure();
    sfx.start();

    updateHud();
    showScreen('play');
    renderQuestion();
    startTimerLoop();
  }

  function quitToStart() {
    clearAdvanceTimer();
    cancelTimerLoop();
    updateStartStatsUI();
    showScreen('start');
    startDemoLoop();
  }

  function startTimerLoop() {
    cancelTimerLoop();
    state.lastTickAt = performance.now();
    const tick = (now) => {
      if (state.phase !== 'play') return;
      const dt = Math.min(250, Math.max(0, now - state.lastTickAt));
      state.lastTickAt = now;

      if (!state.timerPaused) {
        state.remainingMs = Math.max(0, state.remainingMs - dt);
        updateTimerUI();

        const wholeSec = Math.ceil(state.remainingMs / 1000);
        if (wholeSec < state.lastWholeSec) {
          state.lastWholeSec = wholeSec;
          if (wholeSec > 0 && wholeSec <= 10) {
            sfx.tick();
          }
        }

        if (state.remainingMs <= 0) {
          finishGame(false);
          return;
        }
      }
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function cancelTimerLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function clearAdvanceTimer() {
    if (state.advanceTimer !== null) {
      clearTimeout(state.advanceTimer);
      state.advanceTimer = null;
    }
  }

  function updateTimerUI() {
    const secs = Math.ceil(state.remainingMs / 1000);
    const pct = Math.max(0, Math.min(100, (state.remainingMs / GAME_DURATION_MS) * 100));
    el.timerText.textContent = String(secs);
    el.timerFill.style.width = `${pct}%`;

    const urgent = state.remainingMs <= 10000;
    const warn = !urgent && state.remainingMs <= 20000;
    el.timerStat.classList.toggle('urgent', urgent);
    el.timerFill.classList.toggle('urgent', urgent);
    el.timerFill.classList.toggle('warn', warn);
  }

  function updateHud() {
    updateTimerUI();
    el.scoreText.textContent = state.score.toLocaleString('ko-KR');
    el.comboText.textContent = String(state.combo);
    el.comboStat.classList.toggle('hot', state.combo >= 3 && state.combo < 5);
    el.comboStat.classList.toggle('fever', state.combo >= 5);
    el.quizCard.classList.toggle('fever-mode', state.combo >= 5);
  }

  function renderDangerDots(level) {
    const clamped = Math.max(1, Math.min(3, Number(level) || 1));
    return `위험도 ${'●'.repeat(clamped)}${'○'.repeat(3 - clamped)}`;
  }

  function renderQuestion() {
    const q = state.deck[state.currentIndex];
    if (!q) {
      finishGame(true);
      return;
    }

    state.locked = false;
    state.timerPaused = false;
    state.questionStartedAt = performance.now();

    el.categoryBadge.textContent = q.category;
    el.categoryBadge.setAttribute('data-cat', q.category);
    el.roleText.textContent = q.role;
    el.dangerBadge.textContent = renderDangerDots(q.danger);
    el.progressText.textContent = `${state.currentIndex + 1} / ${state.deck.length}`;
    el.surfaceText.textContent = q.surface;

    el.stampOverlay.className = 'stamp-overlay';
    el.floatScore.className = 'float-score';
    el.feedbackBar.className = 'feedback-bar';
    el.feedbackTip.textContent = '';
    el.feedbackProgressFill.style.transition = 'none';
    el.feedbackProgressFill.style.transform = 'scaleX(1)';
    el.quizCard.classList.remove('shake');

    // 선택지 섞기
    const indexed = q.options.map((text, origIdx) => ({ text, isCorrect: origIdx === q.answer }));
    const shuffled = shuffle(indexed);
    state.currentShuffledOptions = shuffled;
    state.currentCorrectPos = shuffled.findIndex((o) => o.isCorrect);

    el.optionBtns.forEach((btn, idx) => {
      const opt = shuffled[idx];
      btn.disabled = false;
      btn.className = 'option-btn';
      btn.querySelector('.option-text').textContent = opt ? opt.text : '';
    });
  }

  function handleAnswer(choiceIdx) {
    if (state.phase !== 'play' || state.locked) return;
    if (choiceIdx < 0 || choiceIdx >= state.currentShuffledOptions.length) return;

    const q = state.deck[state.currentIndex];
    const picked = state.currentShuffledOptions[choiceIdx];
    const isCorrect = picked.isCorrect;

    state.locked = true;
    state.solved += 1;
    if (state.catStats[q.category]) {
      state.catStats[q.category].total += 1;
    }

    el.optionBtns.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === state.currentCorrectPos) {
        btn.classList.add('correct');
      } else if (idx === choiceIdx && !isCorrect) {
        btn.classList.add('wrong');
      } else {
        btn.classList.add('dimmed');
      }
    });

    if (isCorrect) {
      state.correctCount += 1;
      if (state.catStats[q.category]) {
        state.catStats[q.category].correct += 1;
      }
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const elapsedSec = (performance.now() - state.questionStartedAt) / 1000;
      const speedBonus = elapsedSec <= 2.2 ? 50 : elapsedSec <= 4.0 ? 25 : 0;
      const comboBonus = Math.min(state.combo, 10) * 20;
      const gained = 100 + speedBonus + comboBonus;
      state.score += gained;

      sfx.correct(state.combo);
      updateHud();

      el.stampOverlay.textContent = state.combo >= 5 ? '눈치 신들림!' : '해독 성공!';
      el.stampOverlay.className = 'stamp-overlay show';
      el.floatScore.textContent = `+${gained}${state.combo >= 2 ? ` (${state.combo}콤보)` : ''}`;
      void el.floatScore.offsetWidth;
      el.floatScore.classList.add('pop');

      el.feedbackBar.className = 'feedback-bar show is-correct';
      el.feedbackTitle.textContent = `✓ 정답! +${gained}점${speedBonus >= 50 ? ' · 칼답 보너스' : ''}`;
      el.feedbackTip.textContent = q.tip;
      el.nextSkipBtn.textContent = '계속 →';

      startFeedbackCountdown(CORRECT_DELAY_MS);
    } else {
      state.combo = 0;
      state.timerPaused = true; // 오답 1줄 해설 팁을 읽을 짧은 여유 부여

      state.mistakes.push({
        id: q.id,
        category: q.category,
        role: q.role,
        surface: q.surface,
        picked: picked.text,
        correct: state.currentShuffledOptions[state.currentCorrectPos].text,
        tip: q.tip
      });

      sfx.wrong();
      updateHud();

      el.quizCard.classList.remove('shake');
      void el.quizCard.offsetWidth;
      el.quizCard.classList.add('shake');

      el.stampOverlay.textContent = '속았음!';
      el.stampOverlay.className = 'stamp-overlay show wrong';

      el.feedbackBar.className = 'feedback-bar show is-wrong';
      el.feedbackTitle.textContent = `✕ 오답! 진짜 속뜻은 ${state.currentCorrectPos + 1}번`;
      el.feedbackTip.textContent = q.tip;
      el.nextSkipBtn.textContent = '다음 문제 →';

      startFeedbackCountdown(WRONG_DELAY_MS);
    }
  }

  function startFeedbackCountdown(delayMs) {
    clearAdvanceTimer();
    el.feedbackProgressFill.style.transition = 'none';
    el.feedbackProgressFill.style.transform = 'scaleX(1)';
    requestAnimationFrame(() => {
      el.feedbackProgressFill.style.transition = `transform ${delayMs}ms linear`;
      el.feedbackProgressFill.style.transform = 'scaleX(0)';
    });
    state.advanceTimer = setTimeout(() => {
      advanceNext();
    }, delayMs);
  }

  function advanceNext() {
    if (state.phase !== 'play') return;
    clearAdvanceTimer();
    if (state.remainingMs <= 0) {
      finishGame(false);
      return;
    }
    state.currentIndex += 1;
    if (state.currentIndex >= state.deck.length) {
      finishGame(true);
      return;
    }
    renderQuestion();
  }

  // ==================== 결과 화면 & 저장 ====================
  function finishGame(clearedAll) {
    clearAdvanceTimer();
    cancelTimerLoop();

    if (clearedAll && state.remainingMs > 0) {
      const clearBonus = Math.round((state.remainingMs / 1000) * 15);
      state.score += clearBonus;
    }

    const accuracy = state.solved > 0 ? Math.round((state.correctCount / state.solved) * 100) : 0;
    const prevBestScore = state.stats.bestScore;
    const prevBestCombo = state.stats.bestCombo;
    const isNewScore = state.score > prevBestScore && state.score > 0;
    const isNewCombo = state.maxCombo > prevBestCombo && state.maxCombo > 0;

    state.stats.plays += 1;
    state.stats.lastScore = state.score;
    if (state.score > state.stats.bestScore) state.stats.bestScore = state.score;
    if (state.maxCombo > state.stats.bestCombo) state.stats.bestCombo = state.maxCombo;
    saveStats();

    const rank = getRankInfo(state.score, accuracy);
    const runMeta = {
      score: state.score,
      accuracy,
      solved: state.solved,
      correctCount: state.correctCount,
      maxCombo: state.maxCombo,
      clearedAll,
      category: state.selectedCategory,
      rank,
      catStats: JSON.parse(JSON.stringify(state.catStats)),
      mistakes: state.mistakes.slice(),
      dateStr: formatKoreanDate(new Date()),
      serialNo: makeSerialNo(state.score, state.maxCombo, state.solved)
    };
    state.lastRunMeta = runMeta;

    sfx.finish(state.score >= 1000);

    // 결과 UI 채우기
    el.resultBadgePill.textContent = clearedAll ? '전 문항 완주!' : '60초 종료';
    el.rankSeal.textContent = `${rank.tier} · ${rank.seal}`;
    el.resultRank.textContent = rank.title;
    el.resultComment.textContent = rank.comment;

    el.resScore.textContent = `${runMeta.score.toLocaleString('ko-KR')}점`;
    el.resBestScore.textContent = `역대 최고 ${state.stats.bestScore.toLocaleString('ko-KR')}점`;
    el.newScoreBadge.hidden = !isNewScore;

    el.resAccuracy.textContent = `${runMeta.accuracy}%`;
    el.resSolved.textContent = `${runMeta.correctCount} / ${runMeta.solved} 정답`;

    el.resMaxCombo.textContent = `${runMeta.maxCombo}`;
    el.resBestCombo.textContent = `역대 최고 ${state.stats.bestCombo}콤보`;
    el.newComboBadge.hidden = !isNewCombo;

    renderCategoryBars(runMeta.catStats);
    renderMistakes(runMeta.mistakes, runMeta.solved);
    drawCertificateCanvas(runMeta);

    el.toastMsg.textContent = '';
    showScreen('result');
  }

  function renderCategoryBars(catStats) {
    const cats = ['직장', '학교', '일상'];
    const html = cats.map((cat) => {
      const info = catStats[cat] || { total: 0, correct: 0 };
      const pct = info.total > 0 ? Math.round((info.correct / info.total) * 100) : 0;
      const statText = info.total > 0 ? `${pct}% (${info.correct}/${info.total})` : '출제 없음';
      return `
        <div class="cat-bar-row">
          <span class="cat-bar-label">${cat}</span>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" data-cat="${cat}" style="width: ${info.total > 0 ? pct : 0}%"></div>
          </div>
          <span class="cat-bar-stat">${statText}</span>
        </div>
      `;
    }).join('');
    el.catBars.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderMistakes(mistakes, solved) {
    el.mistakeCount.textContent = `${mistakes.length}건`;
    if (solved === 0) {
      el.mistakeTitle.textContent = '내가 속은 돌려말하기 요약';
      el.mistakeList.innerHTML = `
        <div class="mistake-item perfect">
          <p class="mistake-quote">아직 번역한 문장이 없습니다.</p>
          <p class="mistake-tip">다시 도전해서 겉말에 속는지 안 속는지 확인해 보세요!</p>
        </div>
      `;
      return;
    }

    if (mistakes.length === 0) {
      el.mistakeTitle.textContent = '내가 속은 돌려말하기 요약';
      el.mistakeList.innerHTML = `
        <div class="mistake-item perfect">
          <p class="mistake-quote">🎉 단 한 번도 속지 않은 철벽 눈치!</p>
          <p class="mistake-tip">풀이한 ${solved}개 문장을 100% 정확하게 해독했습니다.</p>
        </div>
      `;
      return;
    }

    el.mistakeTitle.textContent = '내가 속은 돌려말하기 요약';
    el.mistakeList.innerHTML = mistakes.map((m) => `
      <div class="mistake-item">
        <div class="mistake-meta">${escapeHtml(m.category)} · ${escapeHtml(m.role)}</div>
        <p class="mistake-quote">${escapeHtml(m.surface)}</p>
        <p class="mistake-picked">내 선택: ${escapeHtml(m.picked)}</p>
        <p class="mistake-answer">진짜 속뜻: ${escapeHtml(m.correct)}</p>
        <p class="mistake-tip">${escapeHtml(m.tip)}</p>
      </div>
    `).join('');
  }

  function formatKoreanDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }

  function makeSerialNo(score, combo, solved) {
    const hash = Math.abs((score * 37 + combo * 113 + solved * 17 + 2026) % 900000) + 100000;
    return `MZ-NC-${hash}`;
  }

  // ==================== 1080×1350 인증서 PNG 그리기 ====================
  function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCertificateCanvas(meta) {
    const canvas = el.certCanvas;
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const fontFamily = "'Noto Sans CJK KR', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

    // 배경 크림 한지 톤
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#fcf8ef');
    bgGrad.addColorStop(1, '#f3ebda');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 은은한 도트 패턴
    ctx.fillStyle = 'rgba(20, 33, 61, 0.035)';
    for (let y = 40; y < H; y += 36) {
      for (let x = 40; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 이중 테두리 (네이비 + 골드)
    ctx.strokeStyle = '#14213d';
    ctx.lineWidth = 10;
    roundRect(ctx, 42, 42, W - 84, H - 84, 28);
    ctx.stroke();

    ctx.strokeStyle = '#c59b43';
    ctx.lineWidth = 3;
    roundRect(ctx, 64, 64, W - 128, H - 128, 20);
    ctx.stroke();

    // 모서리 장식
    const corners = [
      [88, 88], [W - 88, 88], [88, H - 88], [W - 88, H - 88]
    ];
    ctx.fillStyle = '#c59b43';
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // 상단 발급 번호 & 날짜
    ctx.fillStyle = '#5a6577';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText(`발급번호 ${meta.serialNo}`, 110, 128);
    ctx.textAlign = 'right';
    ctx.fillText(`발급일 ${meta.dateStr}`, W - 110, 128);

    // 상단 엠블럼 배지
    ctx.fillStyle = '#14213d';
    roundRect(ctx, W / 2 - 236, 168, 472, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#fffdf9';
    ctx.font = `800 25px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('K-돌려말하기 눈치 번역 60초 퀴즈', W / 2, 205);

    // 인증서 제목
    ctx.fillStyle = '#14213d';
    ctx.font = `900 58px ${fontFamily}`;
    ctx.fillText(meta.rank.certTitle, W / 2, 305);

    // 구분선
    ctx.strokeStyle = '#d7cbb5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 342);
    ctx.lineTo(W - 160, 342);
    ctx.stroke();

    // 등급 배지 & 칭호
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 4;
    roundRect(ctx, W / 2 - 135, 378, 270, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.font = `900 28px ${fontFamily}`;
    ctx.fillText(`등급 ${meta.rank.tier} · ${meta.rank.seal}`, W / 2, 415);

    ctx.fillStyle = '#2563eb';
    ctx.font = `900 66px ${fontFamily}`;
    ctx.fillText(meta.rank.title, W / 2, 515);

    // 한줄 코멘트
    ctx.fillStyle = '#334155';
    ctx.font = `700 28px ${fontFamily}`;
    const commentLines = wrapText(ctx, meta.rank.comment, 760);
    commentLines.slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, W / 2, 572 + i * 40);
    });

    // 주요 기록 카드 3개
    const boxY = 665;
    const boxH = 158;
    const boxW = 266;
    const gap = 31;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;

    const tiles = [
      { label: '최종 점수', value: `${meta.score.toLocaleString('ko-KR')}점`, sub: `최고 ${state.stats.bestScore.toLocaleString('ko-KR')}점`, accent: '#2563eb', bg: '#eff6ff' },
      { label: '정답률', value: `${meta.accuracy}%`, sub: `${meta.correctCount} / ${meta.solved} 정답`, accent: '#059669', bg: '#ecfdf5' },
      { label: '최고 콤보', value: `${meta.maxCombo}연속`, sub: `역대 ${state.stats.bestCombo}콤보`, accent: '#d97706', bg: '#fffbeb' }
    ];

    tiles.forEach((t, i) => {
      const x = startX + i * (boxW + gap);
      ctx.fillStyle = t.bg;
      ctx.strokeStyle = '#14213d';
      ctx.lineWidth = 3;
      roundRect(ctx, x, boxY, boxW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = `800 22px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.fillText(t.label, x + boxW / 2, boxY + 42);

      ctx.fillStyle = t.accent;
      ctx.font = `900 44px ${fontFamily}`;
      ctx.fillText(t.value, x + boxW / 2, boxY + 98);

      ctx.fillStyle = '#64748b';
      ctx.font = `700 19px ${fontFamily}`;
      ctx.fillText(t.sub, x + boxW / 2, boxY + 134);
    });

    // 영역별 눈치 지표
    const barCardX = 110;
    const barCardY = 858;
    const barCardW = W - 220;
    const barCardH = 190;
    ctx.fillStyle = '#fffdf9';
    ctx.strokeStyle = '#d5c8b0';
    ctx.lineWidth = 2.5;
    roundRect(ctx, barCardX, barCardY, barCardW, barCardH, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14213d';
    ctx.font = `900 25px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('영역별 눈치 해독률', barCardX + 32, barCardY + 44);

    const catColors = { 직장: '#2563eb', 학교: '#16a34a', 일상: '#ea580c' };
    ['직장', '학교', '일상'].forEach((cat, idx) => {
      const y = barCardY + 86 + idx * 38;
      const info = meta.catStats[cat] || { total: 0, correct: 0 };
      const pct = info.total > 0 ? Math.round((info.correct / info.total) * 100) : 0;

      ctx.fillStyle = '#14213d';
      ctx.font = `800 22px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillText(cat, barCardX + 34, y + 6);

      const trackX = barCardX + 110;
      const trackW = barCardW - 290;
      ctx.fillStyle = '#ede5d6';
      roundRect(ctx, trackX, y - 12, trackW, 20, 10);
      ctx.fill();

      if (info.total > 0 && pct > 0) {
        ctx.fillStyle = catColors[cat];
        roundRect(ctx, trackX, y - 12, Math.max(20, (trackW * pct) / 100), 20, 10);
        ctx.fill();
      }

      ctx.fillStyle = '#475569';
      ctx.font = `800 20px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText(
        info.total > 0 ? `${pct}% (${info.correct}/${info.total})` : '미출제',
        barCardX + barCardW - 32,
        y + 6
      );
    });

    // 내가 속은 대표 돌려말하기 1줄
    const noteY = 1094;
    ctx.fillStyle = '#14213d';
    ctx.font = `800 23px ${fontFamily}`;
    ctx.textAlign = 'center';
    if (meta.mistakes.length > 0) {
      const topMiss = meta.mistakes[0];
      ctx.fillStyle = '#9f1239';
      ctx.fillText('오늘 나를 속인 대표 돌려말하기', W / 2, noteY);
      ctx.fillStyle = '#14213d';
      ctx.font = `900 28px ${fontFamily}`;
      const mText = topMiss.surface.length > 26 ? `${topMiss.surface.slice(0, 26)}…` : topMiss.surface;
      ctx.fillText(mText, W / 2, noteY + 42);
      ctx.fillStyle = '#047857';
      ctx.font = `700 22px ${fontFamily}`;
      const ansText = topMiss.correct.length > 32 ? `${topMiss.correct.slice(0, 32)}…` : topMiss.correct;
      ctx.fillText(`→ ${ansText}`, W / 2, noteY + 78);
    } else if (meta.solved > 0) {
      ctx.fillStyle = '#047857';
      ctx.fillText('오늘의 눈치 기록', W / 2, noteY);
      ctx.fillStyle = '#14213d';
      ctx.font = `900 30px ${fontFamily}`;
      ctx.fillText('단 한 번도 속지 않은 철벽 눈치 달성!', W / 2, noteY + 46);
    }

    // 하단 공식 직인
    const sealX = W - 192;
    const sealY = 1192;
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.font = `900 23px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('눈치', 0, -4);
    ctx.fillText('공인', 0, 25);
    ctx.restore();

    // 서명 및 워터마크
    ctx.textAlign = 'left';
    ctx.fillStyle = '#14213d';
    ctx.font = `800 23px ${fontFamily}`;
    ctx.fillText('위 사람은 60초 동안 겉말과 속뜻을 구분하여', 110, 1204);
    ctx.fillText('본 인증서를 정당하게 취득하였음을 증명합니다.', 110, 1236);

    ctx.fillStyle = '#64748b';
    ctx.font = `700 21px ${fontFamily}`;
    ctx.fillText('memezip.me · K-돌려말하기 눈치 번역소', 110, 1272);
  }

  function downloadCertificatePng() {
    if (!state.lastRunMeta) return;
    sfx.click();
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const filename = `k-nunchi-certificate-${stamp}.png`;

    const triggerDownload = (url, shouldRevoke) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      showToast('1080×1350 인증서 PNG 저장을 시작했습니다!');
    };

    if (el.certCanvas.toBlob) {
      el.certCanvas.toBlob((blob) => {
        if (!blob) {
          triggerDownload(el.certCanvas.toDataURL('image/png'), false);
          return;
        }
        triggerDownload(URL.createObjectURL(blob), true);
      }, 'image/png');
    } else {
      triggerDownload(el.certCanvas.toDataURL('image/png'), false);
    }
  }

  async function copyResultText() {
    if (!state.lastRunMeta) return;
    sfx.click();
    const m = state.lastRunMeta;
    const text = [
      `[K-돌려말하기 눈치 번역 60초 퀴즈]`,
      `등급: ${m.rank.tier} · ${m.rank.title}`,
      `점수: ${m.score.toLocaleString('ko-KR')}점 (정답률 ${m.accuracy}%, 최고 ${m.maxCombo}콤보)`,
      m.mistakes.length > 0 ? `가장 속은 말: ${m.mistakes[0].surface}` : '단 한 번도 속지 않은 철벽 눈치 달성!',
      `#K돌려말하기 #눈치번역퀴즈 #밈집`
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('결과 문구를 클립보드에 복사했습니다!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('결과 문구를 클립보드에 복사했습니다!');
      } catch {
        showToast('복사 권한이 없습니다. 인증서 PNG를 저장해 보세요!');
      }
      ta.remove();
    }
  }

  // ==================== 이벤트 바인딩 ====================
  function bindEvents() {
    el.muteBtns.forEach((btn) => {
      btn.addEventListener('click', toggleMute);
    });

    el.modeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        sfx.click();
        state.selectedCategory = chip.dataset.category || 'ALL';
        el.modeChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle('active', active);
          c.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      });
    });

    el.startBtn.addEventListener('click', startGame);
    el.retryBtn.addEventListener('click', startGame);
    el.quitBtn.addEventListener('click', () => {
      sfx.click();
      quitToStart();
    });

    el.optionBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => handleAnswer(idx));
    });

    el.nextSkipBtn.addEventListener('click', () => {
      sfx.click();
      advanceNext();
    });

    el.downloadCertBtn.addEventListener('click', downloadCertificatePng);
    el.copyResultBtn.addEventListener('click', copyResultText);

    // PC 키보드 지원: 1~4 선택, Enter/Space 시작·넘김, M 음소거
    document.addEventListener('keydown', (e) => {
      const key = e.key;
      if (key === 'm' || key === 'M' || key === 'ㅡ') {
        toggleMute();
        return;
      }

      if (state.phase === 'start') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (state.phase === 'play') {
        if (!state.locked && ['1', '2', '3', '4'].includes(key)) {
          e.preventDefault();
          handleAnswer(Number(key) - 1);
          return;
        }
        if (state.locked && (key === 'Enter' || key === ' ')) {
          e.preventDefault();
          advanceNext();
        }
        return;
      }

      if (state.phase === 'result') {
        if (key === 'Enter') {
          e.preventDefault();
          startGame();
        }
      }
    });
  }

  // ==================== 초기화 ====================
  function init() {
    state.muted = loadMute();
    syncMuteUI();
    updateStartStatsUI();
    bindEvents();
    startDemoLoop();
  }

  init();
})();
