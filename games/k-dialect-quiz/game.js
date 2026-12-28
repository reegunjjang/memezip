/* 전국 팔도 사투리 60초 번역 퀴즈 - 게임 엔진, Web Audio, localStorage, PNG 인증서 */
(function () {
  "use strict";

  const DATA = window.DIALECT_DATA;
  const REGIONS = DATA.regions;
  const REGION_MAP = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
  const GAME_DURATION_MS = 60000;
  const WRONG_HOLD_MS = 1550;
  const CORRECT_HOLD_MS = 460;
  const STORAGE_KEY = "k_dialect_quiz_v1";

  /* ---------------- Audio Engine (Web Audio API) ---------------- */
  const Sound = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    tone(freq, dur, type, gainPeak, startOffset = 0, endFreq = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    click() {
      this.tone(420, 0.055, "triangle", 0.08, 0, 260);
    },
    correct(combo) {
      const boost = Math.min(combo, 10) * 18;
      this.tone(523.25 + boost, 0.14, "triangle", 0.14, 0);
      this.tone(659.25 + boost, 0.18, "triangle", 0.15, 0.065);
      if (combo >= 5) {
        this.tone(783.99 + boost, 0.22, "sine", 0.11, 0.13);
      }
    },
    wrong() {
      this.tone(240, 0.14, "sawtooth", 0.065, 0, 175);
      this.tone(175, 0.22, "sawtooth", 0.065, 0.09, 130);
    },
    tick() {
      this.tone(980, 0.04, "sine", 0.045, 0, 620);
    },
    stamp(isHigh) {
      this.tone(150, 0.18, "sine", 0.2, 0, 58);
      if (isHigh) {
        this.tone(523.25, 0.16, "triangle", 0.12, 0.1);
        this.tone(659.25, 0.16, "triangle", 0.12, 0.19);
        this.tone(783.99, 0.22, "triangle", 0.13, 0.28);
        this.tone(1046.5, 0.34, "sine", 0.13, 0.38);
      } else {
        this.tone(440, 0.18, "triangle", 0.1, 0.1);
        this.tone(523.25, 0.28, "triangle", 0.1, 0.2);
      }
    }
  };

  /* ---------------- LocalStorage ---------------- */
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: 0, bestCombo: 0, playCount: 0, muted: false };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
        bestCombo: Number.isFinite(parsed.bestCombo) ? Math.max(0, Math.floor(parsed.bestCombo)) : 0,
        playCount: Number.isFinite(parsed.playCount) ? Math.max(0, Math.floor(parsed.playCount)) : 0,
        muted: Boolean(parsed.muted)
      };
    } catch (_) {
      return { bestScore: 0, bestCombo: 0, playCount: 0, muted: false };
    }
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      /* ignore quota / privacy errors */
    }
  }

  const store = loadStore();
  Sound.muted = store.muted;

  /* ---------------- DOM References ---------------- */
  const $ = (id) => document.getElementById(id);

  const screens = {
    start: $("screen-start"),
    play: $("screen-play"),
    result: $("screen-result")
  };

  const dom = {
    btnHome: $("btn-home"),
    btnMute: $("btn-mute"),
    iconSoundOn: $("icon-sound-on"),
    iconSoundOff: $("icon-sound-off"),
    startRegionChips: $("start-region-chips"),
    startBestScore: $("start-best-score"),
    startBestCombo: $("start-best-combo"),
    startPlayCount: $("start-play-count"),
    btnStart: $("btn-start"),

    hudQnum: $("hud-qnum"),
    hudCombo: $("hud-combo"),
    hudScore: $("hud-score"),
    scorePop: $("score-pop"),
    timerBar: $("timer-bar"),
    timerStatus: $("timer-status"),
    timerText: $("timer-text"),
    questionCard: $("question-card"),
    qRegionBadge: $("q-region-badge"),
    qCategory: $("q-category"),
    qWord: $("q-word"),
    qSubFeedback: $("q-sub-feedback"),
    choicesGrid: $("choices-grid"),
    choiceButtons: Array.from(document.querySelectorAll(".choice-btn")),
    explainBanner: $("explain-banner"),
    explainBadge: $("explain-badge"),
    explainText: $("explain-text"),
    explainProgress: $("explain-progress"),
    btnNextNow: $("btn-next-now"),
    btnFinishEarly: $("btn-finish-early"),

    resultGradeTitle: $("result-grade-title"),
    resultGradeDesc: $("result-grade-desc"),
    newRecordBadge: $("new-record-badge"),
    resultStamp: $("result-stamp"),
    resScore: $("res-score"),
    resBestScore: $("res-best-score"),
    resCorrect: $("res-correct"),
    resAcc: $("res-acc"),
    resCombo: $("res-combo"),
    resBestCombo: $("res-best-combo"),
    regionBars: $("region-bars"),
    missedCount: $("missed-count"),
    missedList: $("missed-list"),
    btnDownloadCert: $("btn-download-cert"),
    btnRetry: $("btn-retry"),
    btnCopyResult: $("btn-copy-result"),
    toast: $("toast")
  };

  /* ---------------- Game State ---------------- */
  let state = "start"; // start | playing | holding | result
  let deck = [];
  let deckCursor = 0;
  let currentQ = null;
  let currentOptionMap = []; // [{ text, isCorrect }]
  let qIndex = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let correctCount = 0;
  let answeredCount = 0;
  let regionStats = {};
  let missed = [];
  let timeLeftMs = GAME_DURATION_MS;
  let endTimeTs = 0;
  let lastTickSec = 99;
  let rafId = null;
  let holdTimeout = null;
  let toastTimer = null;
  let lastSummary = null;

  /* ---------------- Helpers ---------------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * 5개 지역이 고르게 섞이도록 라운드-로빈 계층 셔플(stratified shuffle)을 생성합니다.
   * 짧은 플레이에서도 모든 지역이 리포트에 고르게 등장합니다.
   */
  function buildStratifiedDeck() {
    const byRegion = {};
    REGIONS.forEach((r) => {
      byRegion[r.id] = shuffle(DATA.questions.filter((q) => q.region === r.id));
    });
    const maxLen = Math.max(...REGIONS.map((r) => byRegion[r.id].length));
    const result = [];
    for (let round = 0; round < maxLen; round++) {
      const order = shuffle(REGIONS.map((r) => r.id));
      for (const rid of order) {
        if (byRegion[rid][round]) {
          result.push(byRegion[rid][round]);
        }
      }
    }
    return result;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove("show"), 2200);
  }

  function setScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle("active", k === name);
    });
  }

  function syncMuteUI() {
    dom.iconSoundOn.classList.toggle("hidden", Sound.muted);
    dom.iconSoundOff.classList.toggle("hidden", !Sound.muted);
    dom.btnMute.classList.toggle("muted", Sound.muted);
    dom.btnMute.setAttribute("aria-pressed", String(Sound.muted));
    dom.btnMute.setAttribute("aria-label", Sound.muted ? "효과음 켜기" : "효과음 끄기");
  }

  function renderStartScreen() {
    const counts = {};
    REGIONS.forEach((r) => {
      counts[r.id] = DATA.questions.filter((q) => q.region === r.id).length;
    });
    dom.startRegionChips.innerHTML = "";
    REGIONS.forEach((r) => {
      const chip = document.createElement("span");
      chip.className = "region-chip-pill";
      chip.style.color = r.color;
      chip.style.background = r.bg;
      chip.innerHTML = `<span class="region-chip-dot"></span>${r.short} ${counts[r.id]}`;
      dom.startRegionChips.appendChild(chip);
    });
    dom.startBestScore.textContent = `${store.bestScore.toLocaleString()}점`;
    dom.startBestCombo.textContent = `${store.bestCombo}콤보`;
    dom.startPlayCount.textContent = `${store.playCount}회`;
  }

  function getGrade(s) {
    for (const g of DATA.grades) {
      if (s >= g.minScore) return g;
    }
    return DATA.grades[DATA.grades.length - 1];
  }

  function updateMiniMap(activeRegionId) {
    REGIONS.forEach((r) => {
      const pin = document.getElementById(`mini-pin-${r.id}`);
      if (!pin) return;
      if (r.id === activeRegionId) {
        pin.setAttribute("fill", r.color);
        pin.setAttribute("r", "12");
      } else {
        pin.setAttribute("fill", "#D8CFBE");
        pin.setAttribute("r", "8.5");
      }
    });
  }

  function popScore(text, isBad = false) {
    dom.scorePop.textContent = text;
    dom.scorePop.style.color = isBad ? "#C93B3B" : "#1D8256";
    dom.scorePop.classList.remove("show");
    void dom.scorePop.offsetWidth;
    dom.scorePop.classList.add("show");
  }

  /* ---------------- Timer Loop ---------------- */
  function updateTimerDisplay(ms) {
    const clamped = Math.max(0, ms);
    const ratio = clamped / GAME_DURATION_MS;
    const secStr = (clamped / 1000).toFixed(1);
    dom.timerBar.style.transform = `scaleX(${ratio})`;
    dom.timerText.textContent = `${secStr}초`;

    const isDanger = clamped <= 8000;
    const isWarn = !isDanger && clamped <= 18000;
    dom.timerBar.classList.toggle("danger", isDanger);
    dom.timerBar.classList.toggle("warn", isWarn);
    dom.timerText.classList.toggle("danger", isDanger);
    dom.timerStatus.textContent = isDanger ? "서두르세요!" : "남은 시간";

    const wholeSec = Math.ceil(clamped / 1000);
    if (isDanger && wholeSec < lastTickSec && wholeSec > 0) {
      lastTickSec = wholeSec;
      Sound.tick();
    }
  }

  function timerLoop() {
    if (state !== "playing" && state !== "holding") return;
    timeLeftMs = Math.max(0, endTimeTs - performance.now());
    updateTimerDisplay(timeLeftMs);
    if (timeLeftMs <= 0) {
      finishGame();
      return;
    }
    rafId = requestAnimationFrame(timerLoop);
  }

  function stopTimers() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (holdTimeout) {
      clearTimeout(holdTimeout);
      holdTimeout = null;
    }
  }

  /* ---------------- Gameplay Flow ---------------- */
  function startGame() {
    stopTimers();
    Sound.ensure();
    Sound.click();

    deck = buildStratifiedDeck();
    deckCursor = 0;
    qIndex = 0;
    score = 0;
    combo = 0;
    maxCombo = 0;
    correctCount = 0;
    answeredCount = 0;
    missed = [];
    regionStats = {};
    REGIONS.forEach((r) => {
      regionStats[r.id] = { total: 0, correct: 0 };
    });

    timeLeftMs = GAME_DURATION_MS;
    lastTickSec = 99;
    endTimeTs = performance.now() + GAME_DURATION_MS;

    dom.hudScore.textContent = "0";
    dom.hudCombo.classList.add("hidden");
    dom.explainBanner.classList.add("hidden");
    dom.qSubFeedback.textContent = "";
    dom.qSubFeedback.classList.remove("bad");

    state = "playing";
    setScreen("play");
    showNextQuestion();
    updateTimerDisplay(GAME_DURATION_MS);
    rafId = requestAnimationFrame(timerLoop);
  }

  function showNextQuestion() {
    if (timeLeftMs <= 0) {
      finishGame();
      return;
    }
    if (deckCursor >= deck.length) {
      deck = buildStratifiedDeck();
      deckCursor = 0;
    }
    currentQ = deck[deckCursor++];
    qIndex += 1;

    const rMeta = REGION_MAP[currentQ.region];
    dom.hudQnum.textContent = `Q${qIndex}`;
    dom.qRegionBadge.textContent = rMeta.name;
    dom.qRegionBadge.style.background = rMeta.color;
    dom.qCategory.textContent = currentQ.category;
    dom.qWord.textContent = `"${currentQ.word}"`;
    dom.qSubFeedback.textContent = "";
    dom.qSubFeedback.classList.remove("bad");
    dom.questionCard.classList.remove("shake", "correct-flash");
    dom.explainBanner.classList.add("hidden");
    updateMiniMap(currentQ.region);

    currentOptionMap = shuffle(
      currentQ.options.map((text, idx) => ({ text, isCorrect: idx === currentQ.answer }))
    );

    dom.choiceButtons.forEach((btn, idx) => {
      btn.disabled = false;
      btn.className = "choice-btn";
      btn.querySelector(".choice-text").textContent = currentOptionMap[idx].text;
    });

    state = "playing";
  }

  function handleAnswer(btnIdx) {
    if (state !== "playing" || !currentQ) return;
    if (btnIdx < 0 || btnIdx >= currentOptionMap.length) return;

    state = "holding";
    answeredCount += 1;
    regionStats[currentQ.region].total += 1;

    const chosen = currentOptionMap[btnIdx];
    const rMeta = REGION_MAP[currentQ.region];
    const correctBtnIdx = currentOptionMap.findIndex((o) => o.isCorrect);
    const correctText = currentOptionMap[correctBtnIdx].text;

    dom.choiceButtons.forEach((btn, i) => {
      btn.disabled = true;
      if (i === correctBtnIdx) {
        btn.classList.add("correct");
      } else if (i === btnIdx && !chosen.isCorrect) {
        btn.classList.add("wrong");
      } else {
        btn.classList.add("dimmed");
      }
    });

    let holdMs = CORRECT_HOLD_MS;

    if (chosen.isCorrect) {
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      correctCount += 1;
      regionStats[currentQ.region].correct += 1;

      const comboBonus = Math.min(combo - 1, 10) * 20;
      const gained = 100 + comboBonus;
      score += gained;

      dom.hudScore.textContent = score.toLocaleString();
      popScore(`+${gained}`);
      Sound.correct(combo);

      if (combo >= 2) {
        dom.hudCombo.textContent = `${combo}콤보`;
        dom.hudCombo.classList.remove("hidden", "pop");
        void dom.hudCombo.offsetWidth;
        dom.hudCombo.classList.add("pop");
      } else {
        dom.hudCombo.classList.add("hidden");
      }

      dom.qSubFeedback.textContent = `정답! ${rMeta.praise}`;
      dom.qSubFeedback.classList.remove("bad");
      dom.questionCard.classList.add("correct-flash");
      holdMs = CORRECT_HOLD_MS;
    } else {
      combo = 0;
      dom.hudCombo.classList.add("hidden");
      Sound.wrong();
      popScore("오답", true);

      missed.push({
        region: currentQ.region,
        word: currentQ.word,
        correctText,
        chosenText: chosen.text,
        explain: currentQ.explain
      });

      dom.qSubFeedback.textContent = `정답은 "${correctText}"`;
      dom.qSubFeedback.classList.add("bad");
      dom.questionCard.classList.add("shake");

      // Immediate 1-line explanation banner
      dom.explainBadge.textContent = `${rMeta.name} 1줄 해설`;
      dom.explainBadge.style.background = rMeta.color;
      dom.explainText.textContent = currentQ.explain;
      dom.explainBanner.classList.remove("hidden");
      dom.explainProgress.style.transition = "none";
      dom.explainProgress.style.transform = "scaleX(1)";
      void dom.explainProgress.offsetWidth;
      dom.explainProgress.style.transition = `transform ${WRONG_HOLD_MS}ms linear`;
      dom.explainProgress.style.transform = "scaleX(0)";

      holdMs = WRONG_HOLD_MS;
    }

    holdTimeout = setTimeout(() => {
      holdTimeout = null;
      if (state === "holding") {
        showNextQuestion();
      }
    }, holdMs);
  }

  function skipHold() {
    if (state !== "holding") return;
    if (holdTimeout) {
      clearTimeout(holdTimeout);
      holdTimeout = null;
    }
    showNextQuestion();
  }

  /* ---------------- Finish & Result Screen ---------------- */
  function finishGame() {
    stopTimers();
    state = "result";

    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    const isNewBestScore = score > store.bestScore;
    const isNewBestCombo = maxCombo > store.bestCombo;
    const isNewRecord = isNewBestScore || isNewBestCombo;

    if (score > store.bestScore) store.bestScore = score;
    if (maxCombo > store.bestCombo) store.bestCombo = maxCombo;
    store.playCount += 1;
    saveStore(store);

    const gradeInfo = getGrade(score);
    const regionBreakdown = REGIONS.map((r) => {
      const st = regionStats[r.id] || { total: 0, correct: 0 };
      const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : null;
      return { ...r, total: st.total, correct: st.correct, pct };
    });

    lastSummary = {
      score,
      correctCount,
      answeredCount,
      accuracy,
      maxCombo,
      bestScore: store.bestScore,
      bestCombo: store.bestCombo,
      isNewRecord,
      gradeInfo,
      regionBreakdown,
      missed: missed.slice(),
      finishedAt: new Date()
    };

    Sound.stamp(gradeInfo.grade === "S" || gradeInfo.grade === "A");

    dom.resultGradeTitle.textContent = gradeInfo.title;
    dom.resultGradeDesc.textContent = gradeInfo.desc;
    dom.resultStamp.textContent = gradeInfo.grade;
    dom.resultStamp.style.animation = "none";
    void dom.resultStamp.offsetWidth;
    dom.resultStamp.style.animation = "";

    dom.newRecordBadge.classList.toggle("hidden", !isNewRecord);
    dom.resScore.textContent = `${score.toLocaleString()}점`;
    dom.resBestScore.textContent = `최고 ${store.bestScore.toLocaleString()}점`;
    dom.resCorrect.textContent = `${correctCount}/${answeredCount}`;
    dom.resAcc.textContent = `정답률 ${accuracy}%`;
    dom.resCombo.textContent = `${maxCombo}콤보`;
    dom.resBestCombo.textContent = `역대 ${store.bestCombo}콤보`;

    // Render 5-region bars
    dom.regionBars.innerHTML = "";
    regionBreakdown.forEach((rb) => {
      const row = document.createElement("div");
      row.className = "region-bar-row";
      const statText = rb.total > 0
        ? `${rb.correct}/${rb.total} (${rb.pct}%)`
        : "미출제";
      const labelNote = rb.pct === null ? "" : rb.pct >= 80 ? " · 원어민급" : rb.pct >= 50 ? " · 무난" : " · 연수 필요";
      row.innerHTML = `
        <div class="region-bar-top">
          <span class="region-bar-name">
            <span class="r-dot" style="background:${rb.color}"></span>
            <span>${rb.name}</span>
          </span>
          <span class="region-bar-stat">${statText}${labelNote}</span>
        </div>
        <div class="region-bar-track">
          <div class="region-bar-fill" style="background:${rb.color}; width:0%"></div>
        </div>
      `;
      dom.regionBars.appendChild(row);
      const fill = row.querySelector(".region-bar-fill");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fill.style.width = `${rb.pct !== null ? rb.pct : 0}%`;
        });
      });
    });

    // Render missed dialect summary
    dom.missedCount.textContent = `${missed.length}개`;
    dom.missedList.innerHTML = "";
    if (answeredCount === 0) {
      dom.missedList.innerHTML = `<div class="missed-empty" style="background:#FFF7E2;border-color:#C97A0A;color:#6A4205;">아직 푼 문제가 없습니다. 한 판 도전해 보세요!</div>`;
    } else if (missed.length === 0) {
      dom.missedList.innerHTML = `<div class="missed-empty">오답 제로! 완벽한 전국 팔도 해독 실력입니다!</div>`;
    } else {
      missed.forEach((m) => {
        const rm = REGION_MAP[m.region];
        const card = document.createElement("div");
        card.className = "missed-item";
        card.innerHTML = `
          <div class="missed-head">
            <span class="missed-rbadge" style="background:${rm.color}">${rm.short}</span>
            <span class="missed-word">"${m.word}"</span>
            <span class="missed-arrow">→</span>
            <span class="missed-ans">${m.correctText}</span>
          </div>
          <p class="missed-exp">${m.explain}</p>
        `;
        dom.missedList.appendChild(card);
      });
    }

    setScreen("result");
  }

  /* ---------------- 1080×1350 Certificate PNG Generator ---------------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildCertificateCanvas(summary) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const fontStack = `"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;

    // Paper background
    ctx.fillStyle = "#FBF6EC";
    ctx.fillRect(0, 0, W, H);

    // Subtle polka texture
    ctx.fillStyle = "rgba(30,36,48,0.035)";
    for (let y = 26; y < H; y += 34) {
      for (let x = 26; x < W; x += 34) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer card border with hard shadow
    ctx.fillStyle = "#1E2430";
    roundRect(ctx, 56, 56, W - 104, H - 104, 34);
    ctx.fill();

    ctx.fillStyle = "#FFFDF8";
    roundRect(ctx, 44, 44, W - 104, H - 104, 34);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#1E2430";
    ctx.stroke();

    // Inner dashed certificate frame
    ctx.save();
    ctx.strokeStyle = "#D45A23";
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    roundRect(ctx, 78, 78, W - 172, H - 172, 24);
    ctx.stroke();
    ctx.restore();

    // Corner decorative circles
    const corners = [
      [108, 108], [W - 124, 108], [108, H - 124], [W - 124, H - 124]
    ];
    ctx.fillStyle = "#C93B3B";
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Top eyebrow pill
    ctx.fillStyle = "#F3ECDC";
    roundRect(ctx, 320, 118, 424, 52, 26);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1E2430";
    ctx.stroke();

    ctx.fillStyle = "#1E2430";
    ctx.font = `800 24px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("전국 팔도 언어능력평가 · 공식 인증서", 532, 145);

    // Title
    ctx.fillStyle = "#1E2430";
    ctx.font = `900 58px ${fontStack}`;
    ctx.fillText("전국 팔도 사투리", 532, 246);
    ctx.fillStyle = "#C93B3B";
    ctx.font = `900 66px ${fontStack}`;
    ctx.fillText("통역관 인증서", 532, 322);

    // Subtitle divider
    ctx.strokeStyle = "rgba(30,36,48,0.22)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(140, 382);
    ctx.lineTo(924, 382);
    ctx.stroke();

    // Grade title & description + rotated stamp seal
    ctx.textAlign = "left";
    ctx.fillStyle = "#556070";
    ctx.font = `800 26px ${fontStack}`;
    ctx.fillText("부여 등급", 136, 434);

    ctx.fillStyle = "#1E2430";
    ctx.font = `900 52px ${fontStack}`;
    ctx.fillText(summary.gradeInfo.title, 136, 496);

    ctx.fillStyle = "#556070";
    ctx.font = `700 24px ${fontStack}`;
    const descWords = summary.gradeInfo.desc.split(" ");
    const descLines = [];
    let curLine = "";
    for (const w of descWords) {
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width > 580 && curLine) {
        descLines.push(curLine);
        curLine = w;
      } else {
        curLine = test;
      }
    }
    if (curLine) descLines.push(curLine);
    descLines.slice(0, 2).forEach((ln, li) => {
      ctx.fillText(ln, 136, 548 + li * 34);
    });

    // Stamp Seal
    ctx.save();
    ctx.translate(838, 494);
    ctx.rotate(-0.18);
    ctx.fillStyle = "rgba(201,59,59,0.08)";
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#C93B3B";
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#C93B3B";
    ctx.textAlign = "center";
    ctx.font = `900 84px ${fontStack}`;
    ctx.fillText(summary.gradeInfo.grade, 0, -2);
    ctx.font = `900 22px ${fontStack}`;
    ctx.fillText("공인 인증", 0, 48);
    ctx.restore();

    // 3 KPI Cards
    const kpis = [
      { label: "최종 점수", value: `${summary.score.toLocaleString()}점`, sub: `최고 ${summary.bestScore.toLocaleString()}점`, bg: "#FFF3D4" },
      { label: "정답 / 풀이", value: `${summary.correctCount}/${summary.answeredCount}`, sub: `정답률 ${summary.accuracy}%`, bg: "#F3ECDC" },
      { label: "최고 콤보", value: `${summary.maxCombo}콤보`, sub: `역대 ${summary.bestCombo}콤보`, bg: "#F3ECDC" }
    ];

    const cardW = 246;
    const cardGap = 24;
    const startX = 136;
    const kpiY = 626;
    kpis.forEach((k, idx) => {
      const x = startX + idx * (cardW + cardGap);
      ctx.fillStyle = k.bg;
      roundRect(ctx, x, kpiY, cardW, 134, 20);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#1E2430";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#556070";
      ctx.font = `800 22px ${fontStack}`;
      ctx.fillText(k.label, x + cardW / 2, kpiY + 34);

      ctx.fillStyle = "#1E2430";
      ctx.font = `900 40px ${fontStack}`;
      ctx.fillText(k.value, x + cardW / 2, kpiY + 78);

      ctx.fillStyle = "#556070";
      ctx.font = `700 20px ${fontStack}`;
      ctx.fillText(k.sub, x + cardW / 2, kpiY + 112);
    });

    // 5-Region Comprehension Bars Panel
    const panelY = 796;
    ctx.fillStyle = "#F3ECDC";
    roundRect(ctx, 136, panelY, 788, 286, 22);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#1E2430";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#1E2430";
    ctx.font = `900 28px ${fontStack}`;
    ctx.fillText("5개 지역별 사투리 해독률", 172, panelY + 42);

    summary.regionBreakdown.forEach((rb, i) => {
      const ry = panelY + 88 + i * 40;
      ctx.fillStyle = rb.color;
      ctx.beginPath();
      ctx.arc(182, ry, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1E2430";
      ctx.textAlign = "left";
      ctx.font = `800 24px ${fontStack}`;
      ctx.fillText(rb.name, 204, ry + 1);

      const barX = 316;
      const barW = 410;
      const barH = 22;
      ctx.fillStyle = "#FFFDF8";
      roundRect(ctx, barX, ry - barH / 2, barW, barH, 11);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#1E2430";
      ctx.stroke();

      const fillPct = rb.pct !== null ? rb.pct : 0;
      if (fillPct > 0) {
        const fw = Math.max(22, (barW - 4) * (fillPct / 100));
        ctx.fillStyle = rb.color;
        roundRect(ctx, barX + 2, ry - barH / 2 + 2, fw, barH - 4, 9);
        ctx.fill();
      }

      ctx.textAlign = "right";
      ctx.fillStyle = "#1E2430";
      ctx.font = `800 22px ${fontStack}`;
      const label = rb.total > 0 ? `${rb.correct}/${rb.total} (${rb.pct}%)` : "미출제";
      ctx.fillText(label, 888, ry + 1);
    });

    // Missed Dialect Mini Review
    ctx.fillStyle = "#FFF7E2";
    roundRect(ctx, 136, 1098, 788, 88, 18);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1E2430";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#C93B3B";
    ctx.font = `900 22px ${fontStack}`;
    if (summary.missed.length === 0 && summary.answeredCount > 0) {
      ctx.fillStyle = "#1D8256";
      ctx.fillText("오답 복습 메모 · 전 문항 무결점 해독 성공!", 168, 1130);
      ctx.fillStyle = "#1E2430";
      ctx.font = `700 22px ${fontStack}`;
      ctx.fillText("전국 팔도 어디서나 통하는 완벽한 귀를 가지셨습니다.", 168, 1162);
    } else if (summary.missed.length > 0) {
      ctx.fillText("놓친 사투리 복습", 168, 1130);
      const preview = summary.missed
        .slice(0, 3)
        .map((m) => `${m.word}(${m.correctText})`)
        .join(" · ");
      ctx.fillStyle = "#1E2430";
      ctx.font = `800 21px ${fontStack}`;
      ctx.fillText(preview.length > 36 ? preview.slice(0, 35) + "…" : preview, 168, 1162);
    } else {
      ctx.fillStyle = "#556070";
      ctx.fillText("도전 메모 · 다음 판에는 더 많은 사투리에 도전해 보세요!", 168, 1144);
    }

    // Footer Date & Serial (cleanly inside dashed frame)
    const d = summary.finishedAt;
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
    const serial = String(((summary.score * 37 + summary.answeredCount * 13 + d.getMinutes() * 7) % 8999) + 1000);

    ctx.textAlign = "left";
    ctx.fillStyle = "#556070";
    ctx.font = `800 22px ${fontStack}`;
    ctx.fillText(`발급일 ${dateStr}  |  제 ${serial} 호`, 136, 1218);

    ctx.textAlign = "right";
    ctx.fillStyle = "#1E2430";
    ctx.font = `900 22px ${fontStack}`;
    ctx.fillText("전국 팔도 사투리 60초 번역 퀴즈", 924, 1218);

    return canvas;
  }

  function downloadCertificate() {
    if (!lastSummary) return;
    Sound.click();
    const canvas = buildCertificateCanvas(lastSummary);
    const filename = "k-dialect-certificate.png";

    const triggerDownload = (url, revoke) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      showToast("인증서 PNG(1080×1350) 저장 완료!");
    };

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) {
          triggerDownload(URL.createObjectURL(blob), true);
        } else {
          triggerDownload(canvas.toDataURL("image/png"), false);
        }
      }, "image/png");
    } else {
      triggerDownload(canvas.toDataURL("image/png"), false);
    }
  }

  function copyResultText() {
    if (!lastSummary) return;
    Sound.click();
    const lines = [
      `[전국 팔도 사투리 60초 번역 퀴즈]`,
      `등급: ${lastSummary.gradeInfo.grade} (${lastSummary.gradeInfo.title})`,
      `점수: ${lastSummary.score.toLocaleString()}점 · 정답 ${lastSummary.correctCount}/${lastSummary.answeredCount} (${lastSummary.accuracy}%) · 최고 ${lastSummary.maxCombo}콤보`,
      lastSummary.regionBreakdown
        .map((rb) => `${rb.short} ${rb.pct !== null ? rb.pct + "%" : "-"}`)
        .join(" | ")
    ].join("\n");

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(lines)
        .then(() => showToast("결과 문구를 복사했습니다!"))
        .catch(() => fallbackCopy(lines));
    } else {
      fallbackCopy(lines);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast("결과 문구를 복사했습니다!");
    } catch (_) {
      showToast("복사를 지원하지 않는 환경입니다.");
    }
    ta.remove();
  }

  /* ---------------- Event Binding ---------------- */
  dom.btnStart.addEventListener("click", startGame);
  dom.btnRetry.addEventListener("click", startGame);
  dom.btnDownloadCert.addEventListener("click", downloadCertificate);
  dom.btnCopyResult.addEventListener("click", copyResultText);
  dom.btnNextNow.addEventListener("click", skipHold);

  dom.btnFinishEarly.addEventListener("click", () => {
    Sound.click();
    finishGame();
  });

  dom.btnHome.addEventListener("click", () => {
    Sound.click();
    stopTimers();
    state = "start";
    renderStartScreen();
    setScreen("start");
  });

  dom.btnMute.addEventListener("click", () => {
    Sound.muted = !Sound.muted;
    store.muted = Sound.muted;
    saveStore(store);
    syncMuteUI();
    if (!Sound.muted) {
      Sound.ensure();
      Sound.click();
    }
  });

  dom.choiceButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => handleAnswer(idx));
  });

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();

    if (key === "m") {
      dom.btnMute.click();
      return;
    }

    if (state === "start" && (key === "enter" || key === " ")) {
      e.preventDefault();
      startGame();
      return;
    }

    if (state === "playing") {
      if (["1", "2", "3", "4"].includes(key)) {
        e.preventDefault();
        handleAnswer(Number(key) - 1);
      }
      return;
    }

    if (state === "holding" && (key === "enter" || key === " ")) {
      e.preventDefault();
      skipHold();
      return;
    }

    if (state === "result" && key === "r") {
      startGame();
    }
  });

  /* ---------------- Init ---------------- */
  syncMuteUI();
  renderStartScreen();
  setScreen("start");

  // Expose minimal read-only state hook for automated diagnostics
  window.__DIALECT_QUIZ_INFO__ = () => ({
    totalQuestions: DATA.questions.length,
    regions: REGIONS.map((r) => ({
      id: r.id,
      name: r.name,
      count: DATA.questions.filter((q) => q.region === r.id).length
    })),
    state,
    score,
    combo,
    maxCombo,
    answeredCount,
    correctCount
  });
})();
