/* =========================================================
   한국 맞춤법·띄어쓰기 60초 팩트체크 - Game Logic
   Pure Vanilla JS · Zero External Dependencies
   Web Audio SFX · localStorage Persistence · 1080x1350 PNG Cert
   ========================================================= */

(function () {
  "use strict";

  const ROUND_DURATION_MS = 60000;
  const FEEDBACK_OK_MS = 380;
  const FEEDBACK_BAD_MS = 1250;
  const INPUT_LOCK_MS = 160;
  const STORAGE_KEY = "k_spelling_quiz_v1";

  const MODE_LABELS = {
    all: "전체 80문항",
    spelling: "맞춤법·표기",
    spacing: "띄어쓰기"
  };

  // ---------------- DOM References ----------------
  const els = {
    startScreen: document.getElementById("startScreen"),
    playScreen: document.getElementById("playScreen"),
    resultScreen: document.getElementById("resultScreen"),

    brandHomeBtn: document.getElementById("brandHomeBtn"),
    muteBtn: document.getElementById("muteBtn"),
    headerBestScore: document.getElementById("headerBestScore"),
    headerBestCombo: document.getElementById("headerBestCombo"),

    bankCountBadge: document.getElementById("bankCountBadge"),
    modeBtns: Array.from(document.querySelectorAll(".mode-btn")),
    startBtn: document.getElementById("startBtn"),
    startBestScore: document.getElementById("startBestScore"),
    startBestCombo: document.getElementById("startBestCombo"),
    startPlaysCount: document.getElementById("startPlaysCount"),

    timerFill: document.getElementById("timerFill"),
    timerText: document.getElementById("timerText"),
    scoreText: document.getElementById("scoreText"),
    comboText: document.getElementById("comboText"),
    categoryBadge: document.getElementById("categoryBadge"),
    questionNum: document.getElementById("questionNum"),
    liveCorrect: document.getElementById("liveCorrect"),
    liveWrong: document.getElementById("liveWrong"),
    questionCard: document.getElementById("questionCard"),
    questionSentence: document.getElementById("questionSentence"),
    floatingPop: document.getElementById("floatingPop"),
    choiceLeft: document.getElementById("choiceLeft"),
    choiceRight: document.getElementById("choiceRight"),
    choiceLeftText: document.getElementById("choiceLeftText"),
    choiceRightText: document.getElementById("choiceRightText"),
    feedbackBanner: document.getElementById("feedbackBanner"),
    fbBadge: document.getElementById("fbBadge"),
    fbAnswer: document.getElementById("fbAnswer"),
    fbRule: document.getElementById("fbRule"),
    spacingHintText: document.getElementById("spacingHintText"),
    abortBtn: document.getElementById("abortBtn"),

    resultModeTag: document.getElementById("resultModeTag"),
    newBestTag: document.getElementById("newBestTag"),
    tierGrade: document.getElementById("tierGrade"),
    tierStamp: document.getElementById("tierStamp"),
    resultTitle: document.getElementById("resultTitle"),
    resultComment: document.getElementById("resultComment"),
    finalScore: document.getElementById("finalScore"),
    finalRatio: document.getElementById("finalRatio"),
    finalAccuracy: document.getElementById("finalAccuracy"),
    finalMaxCombo: document.getElementById("finalMaxCombo"),
    finalBestScore: document.getElementById("finalBestScore"),
    wrongCountBadge: document.getElementById("wrongCountBadge"),
    wrongList: document.getElementById("wrongList"),
    nicknameInput: document.getElementById("nicknameInput"),
    downloadCertBtn: document.getElementById("downloadCertBtn"),
    copyShareBtn: document.getElementById("copyShareBtn"),
    retryBtn: document.getElementById("retryBtn"),
    toastMsg: document.getElementById("toastMsg"),

    certCanvas: document.getElementById("certCanvas"),
    confettiLayer: document.getElementById("confettiLayer")
  };

  const ALL_QUESTIONS = Array.isArray(window.SPELLING_QUESTIONS) ? window.SPELLING_QUESTIONS : [];

  // ---------------- Persistent Storage ----------------
  function loadStore() {
    const fallback = {
      bestScore: 0,
      bestCombo: 0,
      plays: 0,
      muted: false,
      nickname: ""
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        plays: Number(parsed.plays) || 0,
        muted: Boolean(parsed.muted),
        nickname: typeof parsed.nickname === "string" ? parsed.nickname.slice(0, 10) : ""
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      // Ignore storage quota or private mode failures
    }
  }

  const store = loadStore();

  // ---------------- Web Audio API SFX ----------------
  const AudioFX = (function () {
    let ctx = null;

    function ensureContext() {
      if (store.muted) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!ctx) {
        try {
          ctx = new Ctx();
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, type, startOffset, duration, gainPeak, freqEnd) {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime + startOffset;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (typeof freqEnd === "number") {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    return {
      unlock() {
        ensureContext();
      },
      start() {
        tone(523.25, "triangle", 0, 0.14, 0.14);
        tone(659.25, "triangle", 0.09, 0.14, 0.14);
        tone(783.99, "triangle", 0.18, 0.22, 0.16);
      },
      correct(combo) {
        const semitones = Math.min(Math.max(combo - 1, 0), 10);
        const base = 523.25 * Math.pow(2, semitones / 12);
        tone(base, "triangle", 0, 0.11, 0.16);
        tone(base * 1.25, "sine", 0.06, 0.16, 0.12);
        if (combo > 0 && combo % 5 === 0) {
          tone(base * 1.5, "triangle", 0.12, 0.24, 0.13);
        }
      },
      wrong() {
        tone(220, "sawtooth", 0, 0.14, 0.09, 155);
        tone(165, "triangle", 0.09, 0.18, 0.11, 118);
      },
      tick() {
        tone(960, "square", 0, 0.035, 0.03);
      },
      finish(isNewBest) {
        const seq = isNewBest
          ? [523.25, 659.25, 783.99, 1046.5]
          : [523.25, 659.25, 783.99];
        seq.forEach((f, i) => {
          tone(f, "triangle", i * 0.095, 0.28, 0.14);
        });
      }
    };
  })();

  // ---------------- Game State ----------------
  const state = {
    phase: "start", // "start" | "play" | "result"
    mode: "all",
    deck: [],
    deckIdx: 0,
    currentQ: null,
    correctSide: 0, // 0=left, 1=right
    qCount: 0,
    correctCount: 0,
    wrongCount: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    wrongList: [],
    wrongIds: new Set(),
    startTime: 0,
    remainingMs: ROUND_DURATION_MS,
    lastTickSec: -1,
    rafId: 0,
    intervalId: 0,
    feedbackTimer: 0,
    isFeedback: false,
    lastResult: null,
    inputUnlockAt: 0,
    toastTimer: 0
  };

  // ---------------- Helpers ----------------
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function getPool(mode) {
    if (mode === "all") return ALL_QUESTIONS;
    return ALL_QUESTIONS.filter((q) => q.group === mode);
  }

  function getTier(score, accuracy, total) {
    if (total === 0) {
      return {
        grade: "연수",
        title: "워밍업 준비 중!",
        comment: "아직 판별한 문항이 없어요. 바로 다시 도전해 보세요.",
        sealColor: "#727C8F"
      };
    }
    if (score >= 4500 || (score >= 3400 && accuracy >= 95)) {
      return {
        grade: "특급",
        title: "인간 맞춤법 교정기",
        comment: "국립국어원에서도 스카우트 제의가 올 법한 압도적 실력!",
        sealColor: "#B8860B"
      };
    }
    if (score >= 2800) {
      return {
        grade: "1급",
        title: "한글 맞춤법 수호자",
        comment: "웬만한 오타와 띄어쓰기 함정은 눈앞에서 즉시 차단합니다.",
        sealColor: "#E63946"
      };
    }
    if (score >= 1800) {
      return {
        grade: "2급",
        title: "빨간펜 에이스 교열러",
        comment: "상위권 감각! 헷갈린 공식 몇 개만 챙기면 곧 특급입니다.",
        sealColor: "#0F9D7A"
      };
    }
    if (score >= 900) {
      return {
        grade: "3급",
        title: "안심 맞춤법 실무러",
        comment: "일상 대화는 문제없지만 함정 문항에 몇 번 걸리셨군요.",
        sealColor: "#2563EB"
      };
    }
    return {
      grade: "준급",
      title: "맞춤법 재입문 연수생",
      comment: "괜찮아요! ‘돼 = 되어’와 오답노트만 봐도 점수가 수직 상승합니다.",
      sealColor: "#E63946"
    };
  }

  function setScreen(name) {
    state.phase = name;
    els.startScreen.classList.toggle("active", name === "start");
    els.playScreen.classList.toggle("active", name === "play");
    els.resultScreen.classList.toggle("active", name === "result");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function syncMuteUI() {
    els.muteBtn.classList.toggle("muted", store.muted);
    els.muteBtn.setAttribute("aria-pressed", String(store.muted));
    els.muteBtn.setAttribute("aria-label", store.muted ? "효과음 켜기" : "효과음 끄기");
  }

  function syncRecordsUI() {
    const scoreFmt = store.bestScore.toLocaleString("ko-KR");
    els.headerBestScore.textContent = scoreFmt;
    els.headerBestCombo.textContent = `${store.bestCombo}콤보`;
    els.startBestScore.textContent = `${scoreFmt}점`;
    els.startBestCombo.textContent = `${store.bestCombo}콤보`;
    els.startPlaysCount.textContent = `${store.plays.toLocaleString("ko-KR")}회`;
  }

  function updateModeCounts() {
    const allCount = ALL_QUESTIONS.length;
    const spellingCount = getPool("spelling").length;
    const spacingCount = getPool("spacing").length;
    MODE_LABELS.all = `전체 ${allCount}문항`;
    MODE_LABELS.spelling = `맞춤법 ${spellingCount}문항`;
    MODE_LABELS.spacing = `띄어쓰기 ${spacingCount}문항`;
    els.bankCountBadge.textContent = `총 ${allCount}문항`;
    els.modeBtns.forEach((btn) => {
      const m = btn.dataset.mode;
      if (m === "all") btn.textContent = `전체 ${allCount}`;
      if (m === "spelling") btn.textContent = `맞춤법·표기 ${spellingCount}`;
      if (m === "spacing") btn.textContent = `띄어쓰기 ${spacingCount}`;
    });
  }

  function showToast(text, isError) {
    clearTimeout(state.toastTimer);
    els.toastMsg.textContent = text;
    els.toastMsg.style.color = isError ? "#BA2230" : "#0A775C";
    state.toastTimer = setTimeout(() => {
      els.toastMsg.textContent = "";
    }, 3000);
  }

  function spawnConfetti(count) {
    const colors = ["#E63946", "#0F9D7A", "#FFE066", "#2563EB", "#FF8A00"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "confetti-piece";
      p.style.left = `${20 + Math.random() * 60}%`;
      p.style.backgroundColor = colors[i % colors.length];
      p.style.setProperty("--tx", `${(Math.random() - 0.5) * 260}px`);
      p.style.setProperty("--ty", `${-60 + Math.random() * 240}px`);
      p.style.setProperty("--rot", `${(Math.random() - 0.5) * 540}deg`);
      frag.appendChild(p);
      setTimeout(() => p.remove(), 950);
    }
    els.confettiLayer.appendChild(frag);
  }

  function showFloatingPop(text, isBad) {
    const el = els.floatingPop;
    el.textContent = text;
    el.className = "floating-pop" + (isBad ? " bad" : "");
    void el.offsetWidth;
    el.classList.add("show");
  }

  // ---------------- Gameplay Loops ----------------
  function stopTimers() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (state.intervalId) {
      clearInterval(state.intervalId);
      state.intervalId = 0;
    }
    if (state.feedbackTimer) {
      clearTimeout(state.feedbackTimer);
      state.feedbackTimer = 0;
    }
  }

  function updateTimerUI(ms) {
    const clamped = Math.max(0, ms);
    const sec = clamped / 1000;
    const ratio = clamped / ROUND_DURATION_MS;

    els.timerText.textContent = sec.toFixed(1);
    els.timerFill.style.transform = `scaleX(${ratio})`;

    const isWarn = sec <= 15 && sec > 7;
    const isDanger = sec <= 7;
    els.timerFill.classList.toggle("warn", isWarn);
    els.timerFill.classList.toggle("danger", isDanger);
    els.timerText.classList.toggle("warn", isWarn);
    els.timerText.classList.toggle("danger", isDanger);

    const whole = Math.ceil(sec);
    if (isDanger && whole > 0 && whole !== state.lastTickSec) {
      state.lastTickSec = whole;
      AudioFX.tick();
    }
  }

  function tickClock() {
    if (state.phase !== "play") return;
    const elapsed = performance.now() - state.startTime;
    state.remainingMs = Math.max(0, ROUND_DURATION_MS - elapsed);
    updateTimerUI(state.remainingMs);
    if (state.remainingMs <= 0) {
      finishGame();
    }
  }

  function rafLoop() {
    if (state.phase !== "play") return;
    tickClock();
    if (state.phase === "play") {
      state.rafId = requestAnimationFrame(rafLoop);
    }
  }

  function updateHudStats() {
    els.scoreText.textContent = state.score.toLocaleString("ko-KR");
    els.comboText.textContent = `x${state.combo}`;
    els.comboText.classList.toggle("hot", state.combo >= 5 && state.combo < 10);
    els.comboText.classList.toggle("fever", state.combo >= 10);
    els.questionCard.classList.toggle("fever-mode", state.combo >= 10);
    els.liveCorrect.textContent = `✓ ${state.correctCount}`;
    els.liveWrong.textContent = `✗ ${state.wrongCount}`;
  }

  function nextQuestion() {
    if (state.phase !== "play") return;
    clearTimeout(state.feedbackTimer);
    state.feedbackTimer = 0;
    state.isFeedback = false;

    if (state.deckIdx >= state.deck.length) {
      state.deck = shuffle(getPool(state.mode));
      state.deckIdx = 0;
    }

    const q = state.deck[state.deckIdx++];
    state.currentQ = q;
    state.qCount += 1;
    state.correctSide = Math.random() < 0.5 ? 0 : 1;
    state.inputUnlockAt = performance.now() + INPUT_LOCK_MS;

    // Meta row
    els.categoryBadge.textContent = q.category;
    els.categoryBadge.className = "cat-badge";
    if (q.group === "spacing") els.categoryBadge.classList.add("spacing");
    if (q.category === "외래어") els.categoryBadge.classList.add("loanword");
    els.questionNum.textContent = `Q${state.qCount}`;

    // Spacing hint cue
    els.questionCard.classList.toggle("is-spacing", q.group === "spacing");
    els.spacingHintText.textContent =
      q.group === "spacing" ? "띄어쓰기(빈 칸) 유무를 잘 보세요!" : "";

    // Render sentence safely with blank slot
    const parts = q.sentence.split("[ ]");
    els.questionSentence.innerHTML = "";
    const before = document.createTextNode(parts[0] || "");
    const blank = document.createElement("span");
    blank.className = "blank-slot";
    blank.id = "blankSlot";
    blank.textContent = "?";
    const after = document.createTextNode(parts[1] || "");
    els.questionSentence.appendChild(before);
    els.questionSentence.appendChild(blank);
    els.questionSentence.appendChild(after);

    // Populate choices
    const leftText = state.correctSide === 0 ? q.correct : q.wrong;
    const rightText = state.correctSide === 1 ? q.correct : q.wrong;
    els.choiceLeftText.textContent = leftText;
    els.choiceRightText.textContent = rightText;

    [els.choiceLeft, els.choiceRight].forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove("is-correct", "is-wrong", "is-dim");
    });

    // Reset feedback banner
    els.feedbackBanner.className = "feedback-banner";
    els.questionCard.classList.remove("flash-correct", "flash-wrong");
  }

  function startGame() {
    if (ALL_QUESTIONS.length === 0) return;
    stopTimers();
    AudioFX.unlock();
    AudioFX.start();

    state.deck = shuffle(getPool(state.mode));
    state.deckIdx = 0;
    state.currentQ = null;
    state.qCount = 0;
    state.correctCount = 0;
    state.wrongCount = 0;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.wrongList = [];
    state.wrongIds = new Set();
    state.isFeedback = false;
    state.remainingMs = ROUND_DURATION_MS;
    state.lastTickSec = -1;
    state.startTime = performance.now();

    setScreen("play");
    updateHudStats();
    updateTimerUI(ROUND_DURATION_MS);
    nextQuestion();

    state.rafId = requestAnimationFrame(rafLoop);
    state.intervalId = setInterval(tickClock, 120);
  }

  function answerChoice(side) {
    if (state.phase !== "play" || !state.currentQ) return;
    if (state.isFeedback) {
      // Allow skipping wrong feedback instantly
      nextQuestion();
      return;
    }
    if (performance.now() < state.inputUnlockAt) return;

    const q = state.currentQ;
    const isCorrect = side === state.correctSide;
    const pickedBtn = side === 0 ? els.choiceLeft : els.choiceRight;
    const otherBtn = side === 0 ? els.choiceRight : els.choiceLeft;
    const rightBtn = state.correctSide === 0 ? els.choiceLeft : els.choiceRight;
    const pickedText = side === 0 ? els.choiceLeftText.textContent : els.choiceRightText.textContent;
    const blank = document.getElementById("blankSlot");

    state.isFeedback = true;
    els.choiceLeft.disabled = true;
    els.choiceRight.disabled = true;

    if (isCorrect) {
      state.correctCount += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      const bonus = Math.min(state.combo - 1, 10) * 20;
      const gained = 100 + bonus;
      state.score += gained;

      pickedBtn.classList.add("is-correct");
      otherBtn.classList.add("is-dim");
      if (blank) {
        blank.textContent = q.correct;
        blank.classList.add("filled-ok");
      }

      els.questionCard.classList.remove("flash-wrong");
      void els.questionCard.offsetWidth;
      els.questionCard.classList.add("flash-correct");

      els.scoreText.classList.add("bump");
      setTimeout(() => els.scoreText.classList.remove("bump"), 170);

      showFloatingPop(bonus > 0 ? `+${gained} (${state.combo}콤보!)` : `+${gained}`, false);
      els.fbBadge.textContent = "정답!";
      els.fbAnswer.textContent = q.correct;
      els.fbRule.textContent = q.rule;
      els.feedbackBanner.className = "feedback-banner visible ok";

      AudioFX.correct(state.combo);
      if (state.combo > 0 && state.combo % 5 === 0) {
        spawnConfetti(14);
      }

      updateHudStats();
      state.feedbackTimer = setTimeout(nextQuestion, FEEDBACK_OK_MS);
    } else {
      state.wrongCount += 1;
      state.combo = 0;

      if (!state.wrongIds.has(q.id)) {
        state.wrongIds.add(q.id);
        state.wrongList.push({
          id: q.id,
          category: q.category,
          sentence: q.sentence,
          picked: pickedText,
          correct: q.correct,
          rule: q.rule
        });
      }

      pickedBtn.classList.add("is-wrong");
      rightBtn.classList.add("is-correct");
      if (blank) {
        blank.textContent = q.correct;
        blank.classList.add("filled-fix");
      }

      els.questionCard.classList.remove("flash-correct");
      void els.questionCard.offsetWidth;
      els.questionCard.classList.add("flash-wrong");

      showFloatingPop("오답! 콤보 초기화", true);
      els.fbBadge.textContent = "오답!";
      els.fbAnswer.textContent = `정답: ${q.correct}`;
      els.fbRule.textContent = q.rule;
      els.feedbackBanner.className = "feedback-banner visible bad";

      AudioFX.wrong();
      updateHudStats();
      state.feedbackTimer = setTimeout(nextQuestion, FEEDBACK_BAD_MS);
    }
  }

  function finishGame() {
    if (state.phase === "result") return;
    stopTimers();

    const total = state.correctCount + state.wrongCount;
    const accuracy = total > 0 ? Math.round((state.correctCount / total) * 100) : 0;
    const tier = getTier(state.score, accuracy, total);

    const prevBestScore = store.bestScore;
    const isNewBest = state.score > prevBestScore && state.score > 0;

    if (state.score > store.bestScore) store.bestScore = state.score;
    if (state.maxCombo > store.bestCombo) store.bestCombo = state.maxCombo;
    store.plays += 1;
    saveStore();
    syncRecordsUI();

    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, "0")}월 ${String(now.getDate()).padStart(2, "0")}일`;

    state.lastResult = {
      score: state.score,
      correct: state.correctCount,
      wrong: state.wrongCount,
      total,
      accuracy,
      maxCombo: state.maxCombo,
      bestScore: store.bestScore,
      modeLabel: MODE_LABELS[state.mode],
      tier,
      isNewBest,
      wrongList: state.wrongList.slice(),
      dateStr
    };

    // Populate Result Screen
    els.resultModeTag.textContent = MODE_LABELS[state.mode];
    els.newBestTag.classList.toggle("hidden", !isNewBest);
    els.tierGrade.textContent = tier.grade;
    els.tierStamp.style.borderColor = tier.sealColor;
    els.tierStamp.style.color = tier.sealColor;
    els.resultTitle.textContent = tier.title;
    els.resultComment.textContent = tier.comment;
    els.finalScore.textContent = state.score.toLocaleString("ko-KR");
    els.finalRatio.textContent = `${state.correctCount} / ${total}`;
    els.finalAccuracy.textContent = `${accuracy}%`;
    els.finalMaxCombo.textContent = `${state.maxCombo}콤보`;
    els.finalBestScore.textContent = `${store.bestScore.toLocaleString("ko-KR")}점`;

    // Wrong-Answer Notebook
    els.wrongCountBadge.textContent = `${state.wrongList.length}건`;
    els.wrongList.innerHTML = "";
    if (state.wrongList.length === 0) {
      const empty = document.createElement("div");
      empty.className = "notebook-empty";
      empty.textContent = total > 0
        ? "틀린 문항이 하나도 없어요! 완벽한 한글 수호자입니다."
        : "풀이한 문항이 없습니다. 다음 판에서 도전해 보세요!";
      els.wrongList.appendChild(empty);
    } else {
      const frag = document.createDocumentFragment();
      state.wrongList.forEach((item) => {
        const card = document.createElement("div");
        card.className = "wrong-item";

        const top = document.createElement("div");
        top.className = "wrong-top";

        const cat = document.createElement("span");
        cat.className = "wrong-cat";
        cat.textContent = item.category;

        const picked = document.createElement("span");
        picked.className = "wrong-picked";
        picked.textContent = item.picked;

        const arrow = document.createElement("span");
        arrow.className = "wrong-arrow";
        arrow.textContent = "→";

        const ok = document.createElement("span");
        ok.className = "wrong-correct";
        ok.textContent = item.correct;

        top.append(cat, picked, arrow, ok);

        const rule = document.createElement("div");
        rule.className = "wrong-rule";
        rule.textContent = item.rule;

        card.append(top, rule);
        frag.appendChild(card);
      });
      els.wrongList.appendChild(frag);
    }

    els.nicknameInput.value = store.nickname;
    els.toastMsg.textContent = "";

    setScreen("result");
    AudioFX.finish(isNewBest);
    if (isNewBest || accuracy >= 90 && total >= 5) {
      spawnConfetti(26);
    }
  }

  function abortToStart() {
    stopTimers();
    setScreen("start");
    syncRecordsUI();
  }

  // ---------------- 1080x1350 Certificate PNG ----------------
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const test = current ? current + " " + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawCertificate() {
    const r = state.lastResult;
    if (!r) return null;

    const rawName = (els.nicknameInput.value || "").trim().slice(0, 10);
    const holderName = rawName || "익명 교열러";
    store.nickname = rawName;
    saveStore();

    const canvas = els.certCanvas;
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    const W = 1080;
    const H = 1350;
    const sans = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const serif = '"Noto Serif CJK KR", "AppleMyungjo", "Batang", Georgia, serif';

    // 1. Cream paper background + subtle grid
    ctx.fillStyle = "#FAF6EE";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(23, 32, 51, 0.055)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2. Soft top & bottom decorative color bands
    ctx.fillStyle = "#172033";
    ctx.fillRect(0, 0, W, 22);
    ctx.fillRect(0, H - 22, W, 22);

    // 3. Outer & Inner Certificate Frame
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, 56, 56, W - 112, H - 112, 26);
    ctx.fill();
    ctx.strokeStyle = "#172033";
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.strokeStyle = "#D99B00";
    ctx.lineWidth = 3;
    roundRect(ctx, 78, 78, W - 156, H - 156, 18);
    ctx.stroke();

    // Corner gold diamonds
    const corners = [
      [96, 96], [W - 96, 96], [96, H - 96], [W - 96, H - 96]
    ];
    ctx.fillStyle = "#D99B00";
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fill();
    });

    // 4. Header Pill
    ctx.fillStyle = "#E63946";
    roundRect(ctx, W / 2 - 190, 128, 380, 52, 26);
    ctx.fill();
    ctx.strokeStyle = "#172033";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `900 24px ${sans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("국립국어원 기준 · 60초 팩트체크", W / 2, 155);

    // 5. Main Title
    ctx.fillStyle = "#172033";
    ctx.font = `900 66px ${serif}`;
    ctx.fillText("한글 맞춤법 수호자", W / 2, 260);
    ctx.font = `900 58px ${serif}`;
    ctx.fillText("인 증 서", W / 2, 336);

    // Gold underline
    ctx.fillStyle = "#FFE066";
    ctx.fillRect(W / 2 - 220, 368, 440, 14);
    ctx.strokeStyle = "#172033";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 220, 382);
    ctx.lineTo(W / 2 + 220, 382);
    ctx.stroke();

    // 6. Recipient Name
    ctx.fillStyle = "#4B5568";
    ctx.font = `700 28px ${sans}`;
    ctx.fillText("성명 / 교열명", W / 2, 438);

    ctx.fillStyle = "#172033";
    ctx.font = `900 56px ${sans}`;
    ctx.fillText(`${holderName} 님`, W / 2, 502);

    ctx.strokeStyle = "#D3C9B7";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(220, 540);
    ctx.lineTo(W - 220, 540);
    ctx.stroke();
    ctx.setLineDash([]);

    // 7. Citation copy
    ctx.fillStyle = "#334155";
    ctx.font = `600 27px ${sans}`;
    ctx.fillText("위 사람은 「한국 맞춤법·띄어쓰기 60초 팩트체크」에서", W / 2, 594);
    ctx.fillText(`아래와 같이 탁월한 한글 교정 실력을 입증하였기에`, W / 2, 636);
    ctx.fillText("이 인증서를 수여합니다.", W / 2, 678);

    // 8. Score Panel + Red Seal Stamp
    ctx.fillStyle = "#FFF7D6";
    roundRect(ctx, 130, 728, W - 260, 178, 22);
    ctx.fill();
    ctx.strokeStyle = "#172033";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#B8860B";
    ctx.font = `800 24px ${sans}`;
    ctx.fillText(`부여 등급 · ${r.tier.title}`, 176, 774);

    ctx.fillStyle = "#172033";
    ctx.font = `900 78px ${sans}`;
    ctx.fillText(`${r.score.toLocaleString("ko-KR")}점`, 176, 850);

    // Angled Red Grade Seal inside panel
    ctx.save();
    ctx.translate(822, 816);
    ctx.rotate(-0.19);
    ctx.fillStyle = "rgba(253, 236, 238, 0.9)";
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = r.tier.sealColor;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = r.tier.sealColor;
    ctx.textAlign = "center";
    ctx.font = `900 36px ${serif}`;
    ctx.fillText(r.tier.grade, 0, -4);
    ctx.font = `800 18px ${sans}`;
    ctx.fillText("검증필", 0, 28);
    ctx.restore();

    // 9. 3 Stats Row
    const stats = [
      { label: "정답 / 풀이", value: `${r.correct} / ${r.total}` },
      { label: "정확도", value: `${r.accuracy}%` },
      { label: "최고 콤보", value: `${r.maxCombo}콤보` }
    ];
    const boxW = 258;
    const gap = 23;
    const startX = 130;
    stats.forEach((s, i) => {
      const bx = startX + i * (boxW + gap);
      ctx.fillStyle = "#F3ECE0";
      roundRect(ctx, bx, 932, boxW, 102, 16);
      ctx.fill();
      ctx.strokeStyle = "#172033";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#4B5568";
      ctx.font = `700 22px ${sans}`;
      ctx.fillText(s.label, bx + boxW / 2, 964);

      ctx.fillStyle = "#172033";
      ctx.font = `900 34px ${sans}`;
      ctx.fillText(s.value, bx + boxW / 2, 1004);
    });

    // 10. Mini Missed-Rules Box
    ctx.fillStyle = "#FFFDF8";
    roundRect(ctx, 130, 1052, W - 260, 114, 16);
    ctx.fill();
    ctx.strokeStyle = "#D3C9B7";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#BA2230";
    ctx.font = `800 22px ${sans}`;
    if (r.wrongList.length === 0) {
      ctx.fillStyle = "#0A775C";
      ctx.fillText("오늘의 교정 노트", 162, 1084);
      ctx.fillStyle = "#172033";
      ctx.font = `800 24px ${sans}`;
      ctx.fillText("전 문항 무결점 통과! 흔들림 없는 맞춤법 실력입니다.", 162, 1126);
    } else {
      ctx.fillText(`오늘의 핵심 복습 (${r.wrongList.length}건 중 상위 ${Math.min(2, r.wrongList.length)}건)`, 162, 1082);
      ctx.fillStyle = "#334155";
      ctx.font = `700 21px ${sans}`;
      const picks = r.wrongList.slice(0, 2);
      picks.forEach((w, idx) => {
        const line = `• ${w.correct} — ${w.rule}`;
        const clipped = wrapLines(ctx, line, W - 340)[0];
        ctx.fillText(clipped, 162, 1114 + idx * 30);
      });
    }

    // 11. Footer Date & Square Stamp (comfortably inside gold border y<=1272)
    ctx.textAlign = "center";
    ctx.fillStyle = "#172033";
    ctx.font = `800 26px ${serif}`;
    ctx.fillText(r.dateStr, W / 2, 1204);

    ctx.fillStyle = "#727C8F";
    ctx.font = `700 20px ${sans}`;
    ctx.fillText(`한국 맞춤법·띄어쓰기 60초 팩트체크  |  출제: ${r.modeLabel}`, W / 2, 1238);

    // Square red ink seal bottom-right
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, 848, 1180, 92, 68, 10);
    ctx.fill();
    ctx.strokeStyle = "#E63946";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#E63946";
    ctx.font = `900 22px ${serif}`;
    ctx.fillText("한글", 894, 1203);
    ctx.fillText("수호", 894, 1228);

    return canvas;
  }

  function downloadCertificate() {
    const canvas = drawCertificate();
    if (!canvas) return;

    const triggerDownload = (url) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = "hangul-spelling-certificate.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("인증서 PNG(1080×1350)를 저장했습니다!");
    };

    try {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            triggerDownload(canvas.toDataURL("image/png"));
            return;
          }
          const url = URL.createObjectURL(blob);
          triggerDownload(url);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }, "image/png");
      } else {
        triggerDownload(canvas.toDataURL("image/png"));
      }
    } catch (_) {
      showToast("이미지 저장에 실패했습니다. 다시 시도해 주세요.", true);
    }
  }

  async function copyShareText() {
    const r = state.lastResult;
    if (!r) return;
    const text = [
      `[한국 맞춤법·띄어쓰기 60초 팩트체크]`,
      `등급: ${r.tier.grade} · ${r.tier.title}`,
      `점수: ${r.score.toLocaleString("ko-KR")}점 (정답 ${r.correct}/${r.total}, 정확도 ${r.accuracy}%, 최고 ${r.maxCombo}콤보)`,
      r.wrongList.length > 0
        ? `오답 체크: ${r.wrongList.slice(0, 3).map((w) => w.correct).join(", ")}`
        : `전 문항 무결점 통과!`
    ].join("\n");

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast("결과 텍스트를 클립보드에 복사했습니다!");
        return;
      }
    } catch (_) {
      // Fallback below
    }

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("결과 텍스트를 복사했습니다!");
    } catch (_) {
      showToast("복사를 지원하지 않는 환경입니다.", true);
    }
  }

  // ---------------- Event Bindings ----------------
  els.modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode || "all";
      els.modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    });
  });

  els.startBtn.addEventListener("click", startGame);
  els.retryBtn.addEventListener("click", startGame);
  els.brandHomeBtn.addEventListener("click", abortToStart);
  els.abortBtn.addEventListener("click", abortToStart);

  els.muteBtn.addEventListener("click", () => {
    store.muted = !store.muted;
    saveStore();
    syncMuteUI();
    if (!store.muted) AudioFX.unlock();
  });

  els.choiceLeft.addEventListener("click", () => answerChoice(0));
  els.choiceRight.addEventListener("click", () => answerChoice(1));
  els.feedbackBanner.addEventListener("click", () => {
    if (state.phase === "play" && state.isFeedback) {
      nextQuestion();
    }
  });

  els.downloadCertBtn.addEventListener("click", downloadCertificate);
  els.copyShareBtn.addEventListener("click", copyShareText);
  els.nicknameInput.addEventListener("input", () => {
    store.nickname = els.nicknameInput.value.slice(0, 10);
    saveStore();
  });

  // Keyboard support: ArrowLeft/1, ArrowRight/2, Enter/Space, M
  window.addEventListener("keydown", (e) => {
    if (e.target && e.target.tagName === "INPUT") return;

    const key = e.key;
    if (key === "m" || key === "M") {
      els.muteBtn.click();
      return;
    }

    if (state.phase === "start") {
      if (key === "Enter" || key === " ") {
        e.preventDefault();
        startGame();
      }
      return;
    }

    if (state.phase === "play") {
      if (key === "ArrowLeft" || key === "1") {
        e.preventDefault();
        answerChoice(0);
      } else if (key === "ArrowRight" || key === "2") {
        e.preventDefault();
        answerChoice(1);
      } else if ((key === "Enter" || key === " ") && state.isFeedback) {
        e.preventDefault();
        nextQuestion();
      }
      return;
    }

    if (state.phase === "result") {
      if (key === "Enter") {
        e.preventDefault();
        startGame();
      }
    }
  });

  // Init
  updateModeCounts();
  syncMuteUI();
  syncRecordsUI();
})();
