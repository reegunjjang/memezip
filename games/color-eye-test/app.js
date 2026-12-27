/**
 * Main game loop, input controller (touch, mouse, keyboard),
 * localStorage records, and result certificate orchestration.
 */
(function () {
  "use strict";

  const GAME_SECONDS = 60.0;
  const WRONG_PENALTY_SEC = 3.0;
  const WRONG_LOCK_MS = 280;
  const REVEAL_DELAY_MS = 1050;
  const RECORDS_KEY = "colorEyeTest.records.v1";
  const THEME_KEY = "colorEyeTest.theme.v1";

  const dom = {
    body: document.body,
    metaThemeColor: document.getElementById("metaThemeColor"),
    themeBtn: document.getElementById("themeBtn"),
    muteBtn: document.getElementById("muteBtn"),

    startView: document.getElementById("startView"),
    gameView: document.getElementById("gameView"),
    resultView: document.getElementById("resultView"),

    heroPreviewGrid: document.getElementById("heroPreviewGrid"),
    modeChips: Array.from(document.querySelectorAll(".mode-chip")),
    homeBestScore: document.getElementById("homeBestScore"),
    homeBestStage: document.getElementById("homeBestStage"),
    homeBestDelta: document.getElementById("homeBestDelta"),
    homePlaysCount: document.getElementById("homePlaysCount"),
    homeTierPills: document.getElementById("homeTierPills"),
    startBtn: document.getElementById("startBtn"),

    hudStage: document.getElementById("hudStage"),
    hudTime: document.getElementById("hudTime"),
    hudScore: document.getElementById("hudScore"),
    hudBest: document.getElementById("hudBest"),
    timeProgress: document.getElementById("timeProgress"),
    timeFill: document.getElementById("timeFill"),
    metaFamily: document.getElementById("metaFamily"),
    metaGrid: document.getElementById("metaGrid"),
    metaDelta: document.getElementById("metaDelta"),
    comboChip: document.getElementById("comboChip"),
    boardWrap: document.getElementById("boardWrap"),
    board: document.getElementById("board"),
    floatLayer: document.getElementById("floatLayer"),
    revealBanner: document.getElementById("revealBanner"),
    liveTip: document.getElementById("liveTip"),
    restartBtn: document.getElementById("restartBtn"),
    homeBtn: document.getElementById("homeBtn"),

    resModeTag: document.getElementById("resModeTag"),
    resNewBest: document.getElementById("resNewBest"),
    resTierName: document.getElementById("resTierName"),
    resTierComment: document.getElementById("resTierComment"),
    resScore: document.getElementById("resScore"),
    resStage: document.getElementById("resStage"),
    resBestDelta: document.getElementById("resBestDelta"),
    resAccSpeed: document.getElementById("resAccSpeed"),
    resSwatchDelta: document.getElementById("resSwatchDelta"),
    resBaseSwatch: document.getElementById("resBaseSwatch"),
    resTargetSwatch: document.getElementById("resTargetSwatch"),
    resBaseHex: document.getElementById("resBaseHex"),
    resTargetHex: document.getElementById("resTargetHex"),
    resStrongFamily: document.getElementById("resStrongFamily"),
    resWeakFamily: document.getElementById("resWeakFamily"),
    downloadPngBtn: document.getElementById("downloadPngBtn"),
    copyResultBtn: document.getElementById("copyResultBtn"),
    retryBtn: document.getElementById("retryBtn"),
    backToStartBtn: document.getElementById("backToStartBtn"),
    saveNote: document.getElementById("saveNote"),
    certPreviewImg: document.getElementById("certPreviewImg"),
    certCanvas: document.getElementById("certCanvas"),
    recordStatus: document.getElementById("recordStatus")
  };

  function defaultRecords() {
    return {
      totalPlays: 0,
      standard: { bestScore: 0, bestStage: 0, bestDelta: null },
      hard: { bestScore: 0, bestStage: 0, bestDelta: null }
    };
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      if (!raw) return defaultRecords();
      const parsed = JSON.parse(raw);
      return {
        totalPlays: Number(parsed.totalPlays) || 0,
        standard: {
          bestScore: Number(parsed.standard?.bestScore) || 0,
          bestStage: Number(parsed.standard?.bestStage) || 0,
          bestDelta: typeof parsed.standard?.bestDelta === "number" ? parsed.standard.bestDelta : null
        },
        hard: {
          bestScore: Number(parsed.hard?.bestScore) || 0,
          bestStage: Number(parsed.hard?.bestStage) || 0,
          bestDelta: typeof parsed.hard?.bestDelta === "number" ? parsed.hard.bestDelta : null
        }
      };
    } catch (_) {
      return defaultRecords();
    }
  }

  function saveRecords() {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(state.records));
      dom.recordStatus.textContent = "기록 자동 저장됨";
    } catch (_) {
      dom.recordStatus.textContent = "저장 공간 제한됨";
    }
  }

  const state = {
    view: "start", // start | playing | revealing | result
    mode: "standard",
    theme: "light",
    records: loadRecords(),
    stage: 1,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    maxGrid: 2,
    timeLeft: GAME_SECONDS,
    lastFrameTs: 0,
    roundStartTs: 0,
    reactionSumMs: 0,
    lastTickSec: 11,
    rafId: 0,
    lockUntil: 0,
    revealTimer: 0,
    heroTimer: 0,
    currentRound: null,
    recentFamilies: [],
    familyStats: {},
    hardestPair: null,
    kbIndex: 0,
    lastResult: null
  };

  function initTheme() {
    let saved = "light";
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === "dark" || t === "light") saved = t;
    } catch (_) {
      // ignore
    }
    applyTheme(saved);
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    dom.body.setAttribute("data-theme", state.theme);
    dom.metaThemeColor.setAttribute("content", state.theme === "dark" ? "#17181c" : "#f3f1ec");
    try {
      localStorage.setItem(THEME_KEY, state.theme);
    } catch (_) {
      // ignore
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  }

  function updateMuteButton() {
    const muted = window.ColorAudio.isMuted();
    dom.muteBtn.classList.toggle("muted", muted);
    dom.muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  }

  function switchView(next) {
    dom.startView.classList.toggle("active", next === "start");
    dom.gameView.classList.toggle("active", next === "playing" || next === "revealing");
    dom.resultView.classList.toggle("active", next === "result");
    state.view = next;
  }

  function renderTierPills() {
    dom.homeTierPills.innerHTML = "";
    window.ColorLab.TIERS.forEach((tier) => {
      const el = document.createElement("span");
      el.className = "tier-pill";
      const dot = document.createElement("i");
      dot.style.backgroundColor = tier.color;
      el.appendChild(dot);
      el.appendChild(document.createTextNode(tier.name));
      dom.homeTierPills.appendChild(el);
    });
  }

  function renderHeroPreview() {
    if (!dom.heroPreviewGrid.children.length) {
      for (let i = 0; i < 9; i++) {
        const d = document.createElement("div");
        d.className = "preview-tile";
        dom.heroPreviewGrid.appendChild(d);
      }
    }
    const sample = window.ColorLab.generateRound(5, "standard", state.recentFamilies);
    state.recentFamilies.push(sample.family.id);
    if (state.recentFamilies.length > 4) state.recentFamilies.shift();
    const oddIdx = Math.floor(Math.random() * 9);
    Array.from(dom.heroPreviewGrid.children).forEach((el, i) => {
      el.style.backgroundColor = i === oddIdx ? sample.oddCss : sample.baseCss;
      el.classList.toggle("is-odd", i === oddIdx);
    });
  }

  function startHeroCycle() {
    stopHeroCycle();
    renderHeroPreview();
    state.heroTimer = window.setInterval(() => {
      if (state.view === "start") renderHeroPreview();
    }, 2400);
  }

  function stopHeroCycle() {
    if (state.heroTimer) {
      clearInterval(state.heroTimer);
      state.heroTimer = 0;
    }
  }

  function refreshHomeStats() {
    const rec = state.records[state.mode];
    dom.homeBestScore.textContent = rec.bestScore.toLocaleString("ko-KR");
    dom.homeBestStage.textContent = rec.bestStage > 0 ? `ST.${rec.bestStage}` : "-";
    dom.homeBestDelta.textContent = rec.bestDelta !== null ? `ΔE ${rec.bestDelta.toFixed(2)}` : "-";
    dom.homePlaysCount.textContent = `누적 플레이 ${state.records.totalPlays}회`;
  }

  function selectMode(mode) {
    state.mode = mode === "hard" ? "hard" : "standard";
    dom.modeChips.forEach((chip) => {
      const active = chip.dataset.mode === state.mode;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-checked", active ? "true" : "false");
    });
    refreshHomeStats();
  }

  function resetFamilyStats() {
    const stats = {};
    window.ColorLab.FAMILIES.forEach((f) => {
      stats[f.id] = { hits: 0, misses: 0 };
    });
    state.familyStats = stats;
  }

  function cancelTimers() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (state.revealTimer) {
      clearTimeout(state.revealTimer);
      state.revealTimer = 0;
    }
  }

  function startGame() {
    cancelTimers();
    stopHeroCycle();
    window.ColorAudio.unlock();
    window.ColorAudio.playStart();

    state.stage = 1;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.hits = 0;
    state.misses = 0;
    state.maxGrid = state.mode === "hard" ? 4 : 2;
    state.timeLeft = GAME_SECONDS;
    state.reactionSumMs = 0;
    state.lastTickSec = 11;
    state.lockUntil = 0;
    state.recentFamilies = [];
    state.hardestPair = null;
    state.kbIndex = 0;
    resetFamilyStats();

    dom.revealBanner.classList.remove("show");
    dom.floatLayer.innerHTML = "";
    dom.liveTip.textContent = "오답 탭 시 -3.0초 · 연속 정답 시 콤보 점수 상승";
    dom.hudBest.textContent = state.records[state.mode].bestScore.toLocaleString("ko-KR");

    switchView("playing");
    loadStage(1);

    state.lastFrameTs = performance.now();
    state.rafId = requestAnimationFrame(tickTimer);
  }

  function loadStage(stage) {
    state.stage = stage;
    const round = window.ColorLab.generateRound(stage, state.mode, state.recentFamilies);
    state.currentRound = round;
    state.recentFamilies.push(round.family.id);
    if (state.recentFamilies.length > 4) state.recentFamilies.shift();
    if (round.grid > state.maxGrid) state.maxGrid = round.grid;
    state.roundStartTs = performance.now();

    // Update board CSS grid
    const gap = round.grid >= 8 ? 4 : round.grid >= 6 ? 5 : round.grid >= 4 ? 7 : 9;
    const radius = round.grid >= 8 ? 6 : round.grid >= 6 ? 8 : round.grid >= 4 ? 10 : 14;
    dom.board.style.gridTemplateColumns = `repeat(${round.grid}, 1fr)`;
    dom.board.style.gridTemplateRows = `repeat(${round.grid}, 1fr)`;
    dom.board.style.gap = `${gap}px`;
    dom.board.innerHTML = "";

    const frag = document.createDocumentFragment();
    for (let i = 0; i < round.total; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile";
      btn.dataset.index = String(i);
      btn.setAttribute("role", "gridcell");
      btn.setAttribute("aria-label", `타일 ${i + 1}`);
      btn.style.backgroundColor = i === round.oddIndex ? round.oddCss : round.baseCss;
      btn.style.borderRadius = `${radius}px`;
      frag.appendChild(btn);
    }
    dom.board.appendChild(frag);

    if (state.kbIndex >= round.total) state.kbIndex = 0;
    updateHud();
  }

  function updateHud() {
    const r = state.currentRound;
    dom.hudStage.textContent = String(state.stage);
    dom.hudScore.textContent = state.score.toLocaleString("ko-KR");
    const shownBest = Math.max(state.records[state.mode].bestScore, state.score);
    dom.hudBest.textContent = shownBest.toLocaleString("ko-KR");

    const t = Math.max(0, state.timeLeft);
    dom.hudTime.textContent = t.toFixed(1);
    const pct = Math.max(0, Math.min(100, (t / GAME_SECONDS) * 100));
    dom.timeFill.style.width = `${pct}%`;
    dom.timeProgress.setAttribute("aria-valuenow", String(Math.ceil(t)));

    const isWarn = t <= 15 && t > 7;
    const isDanger = t <= 7;
    dom.hudTime.classList.toggle("warn", isWarn);
    dom.hudTime.classList.toggle("danger", isDanger);
    dom.timeFill.classList.toggle("warn", isWarn);
    dom.timeFill.classList.toggle("danger", isDanger);

    if (r) {
      dom.metaFamily.textContent = `계열: ${r.family.label}`;
      dom.metaGrid.textContent = `${r.grid}×${r.grid}`;
      dom.metaDelta.textContent = `ΔE ${r.deltaE.toFixed(1)}`;
    }

    dom.comboChip.textContent = `COMBO x${state.combo}`;
    dom.comboChip.classList.toggle("hot", state.combo >= 3);
  }

  function tickTimer(now) {
    if (state.view !== "playing") return;
    const dt = Math.min(0.1, (now - state.lastFrameTs) / 1000);
    state.lastFrameTs = now;
    state.timeLeft -= dt;

    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHud();
      beginRevealPhase();
      return;
    }

    const ceilSec = Math.ceil(state.timeLeft);
    if (ceilSec <= 10 && ceilSec < state.lastTickSec) {
      state.lastTickSec = ceilSec;
      window.ColorAudio.playTick(ceilSec <= 5);
    }

    updateHud();
    state.rafId = requestAnimationFrame(tickTimer);
  }

  function spawnFloatText(tileEl, text, kind) {
    const wrapRect = dom.boardWrap.getBoundingClientRect();
    let x = wrapRect.width / 2;
    let y = wrapRect.height / 2;

    if (tileEl) {
      const rect = tileEl.getBoundingClientRect();
      x = rect.left - wrapRect.left + rect.width / 2;
      y = rect.top - wrapRect.top + rect.height / 2;
    }

    const el = document.createElement("span");
    el.className = `float-pop ${kind}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    dom.floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  function handleTilePick(index, tileEl) {
    if (state.view !== "playing" || !state.currentRound) return;
    const now = performance.now();
    if (now < state.lockUntil) return;

    const r = state.currentRound;
    const famStat = state.familyStats[r.family.id];
    const targetBtn = tileEl || dom.board.children[index];

    if (index === r.oddIndex) {
      const reactionMs = Math.max(80, now - state.roundStartTs);
      state.reactionSumMs += reactionMs;
      state.hits += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      if (famStat) famStat.hits += 1;

      if (!state.hardestPair || r.deltaE < state.hardestPair.deltaE) {
        state.hardestPair = {
          baseCss: r.baseCss,
          oddCss: r.oddCss,
          baseHex: r.baseHex,
          oddHex: r.oddHex,
          deltaE: r.deltaE,
          stage: r.stage,
          familyLabel: r.family.label
        };
      }

      const basePts = 100 + r.stage * 18;
      const comboBonus = Math.min(200, (state.combo - 1) * 16);
      const speedBonus = reactionMs < 1400 ? Math.round((1400 - reactionMs) / 16) : 0;
      const gained = basePts + comboBonus + speedBonus;
      state.score += gained;

      window.ColorAudio.playCorrect(state.combo);
      spawnFloatText(targetBtn, `+${gained}`, "ok");
      loadStage(state.stage + 1);
      return;
    }

    // Wrong answer
    state.misses += 1;
    state.combo = 0;
    if (famStat) famStat.misses += 1;
    state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY_SEC);
    state.lockUntil = now + WRONG_LOCK_MS;

    window.ColorAudio.playWrong();
    spawnFloatText(targetBtn, `-${WRONG_PENALTY_SEC.toFixed(0)}초`, "bad");
    dom.liveTip.textContent = "오답! -3.0초 감점 및 콤보 초기화";

    if (targetBtn) {
      targetBtn.classList.add("wrong-flash");
      setTimeout(() => targetBtn.classList.remove("wrong-flash"), 280);
    }

    dom.boardWrap.classList.remove("shake");
    void dom.boardWrap.offsetWidth;
    dom.boardWrap.classList.add("shake");

    updateHud();
    if (state.timeLeft <= 0) {
      beginRevealPhase();
    }
  }

  function beginRevealPhase() {
    if (state.view === "revealing" || state.view === "result") return;
    cancelTimers();
    state.view = "revealing";

    const r = state.currentRound;
    if (r) {
      Array.from(dom.board.children).forEach((el, idx) => {
        if (idx === r.oddIndex) el.classList.add("correct-reveal");
        else el.classList.add("dimmed");
      });
    }
    dom.revealBanner.classList.add("show");

    state.revealTimer = window.setTimeout(() => {
      finalizeResult();
    }, REVEAL_DELAY_MS);
  }

  function computeFamilyExtremes() {
    const entries = window.ColorLab.FAMILIES.map((f) => {
      const st = state.familyStats[f.id] || { hits: 0, misses: 0 };
      const total = st.hits + st.misses;
      const rate = total > 0 ? st.hits / total : -1;
      const score = total > 0 ? rate * 100 + st.hits * 4 - st.misses * 8 : -999;
      return { family: f, hits: st.hits, misses: st.misses, total, rate, score };
    }).filter((e) => e.total > 0);

    if (!entries.length) {
      return { strong: "측정 전", weak: "측정 전" };
    }
    const sorted = entries.slice().sort((a, b) => b.score - a.score);
    const strong = sorted[0];
    const weak = sorted[sorted.length - 1];
    return {
      strong: `${strong.family.short} (${strong.hits}/${strong.total})`,
      weak: sorted.length === 1 ? "고르게 측정됨" : `${weak.family.short} (${weak.hits}/${weak.total})`
    };
  }

  function finalizeResult() {
    dom.revealBanner.classList.remove("show");

    const bestDelta = state.hardestPair ? state.hardestPair.deltaE : null;
    const totalTaps = state.hits + state.misses;
    const accuracy = totalTaps > 0 ? Math.round((state.hits / totalTaps) * 100) : 0;
    const avgMs = state.hits > 0 ? Math.round(state.reactionSumMs / state.hits) : 0;
    const tier = window.ColorLab.getTier(state.stage, state.mode, bestDelta);
    const extremes = computeFamilyExtremes();

    const rec = state.records[state.mode];
    const isNewBest = state.score > rec.bestScore && state.score > 0;
    state.records.totalPlays += 1;
    if (state.score > rec.bestScore) rec.bestScore = state.score;
    if (state.stage > rec.bestStage) rec.bestStage = state.stage;
    if (bestDelta !== null && (rec.bestDelta === null || bestDelta < rec.bestDelta)) {
      rec.bestDelta = bestDelta;
    }
    saveRecords();

    const now = new Date();
    const dateText = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
    const codeHash = String((state.score * 7 + state.stage * 131 + now.getSeconds() * 19 + 1000) % 9000 + 1000);
    const result = {
      mode: state.mode,
      modeLabel: state.mode === "hard" ? "하드 모드" : "표준 모드",
      score: state.score,
      stage: state.stage,
      maxGrid: state.maxGrid,
      hits: state.hits,
      misses: state.misses,
      maxCombo: state.maxCombo,
      accuracy,
      avgMs,
      bestDelta,
      tier,
      isNewBest,
      hardestPair: state.hardestPair,
      familyStats: state.familyStats,
      strongFamily: extremes.strong,
      weakFamily: extremes.weak,
      dateText,
      serial: `NO. MZ-${now.getFullYear()}-${codeHash}`
    };

    state.lastResult = result;
    renderResultView(result);
    switchView("result");

    if (isNewBest) window.ColorAudio.playNewBest();
    else window.ColorAudio.playFinish();
  }

  function renderResultView(res) {
    dom.resModeTag.textContent = res.modeLabel;
    dom.resNewBest.hidden = !res.isNewBest;
    dom.resTierName.textContent = res.tier.name;
    dom.resTierComment.textContent = res.tier.comment;
    dom.resScore.textContent = res.score.toLocaleString("ko-KR");
    dom.resStage.textContent = `STAGE ${res.stage}`;
    dom.resBestDelta.textContent = res.bestDelta !== null ? `ΔE ${res.bestDelta.toFixed(2)}` : "-";
    dom.resAccSpeed.textContent = res.avgMs > 0 ? `${res.accuracy}% / ${(res.avgMs / 1000).toFixed(2)}s` : `${res.accuracy}%`;

    if (res.hardestPair) {
      dom.resSwatchDelta.textContent = `ΔE ${res.hardestPair.deltaE.toFixed(2)}`;
      dom.resBaseSwatch.style.backgroundColor = res.hardestPair.baseCss;
      dom.resTargetSwatch.style.backgroundColor = res.hardestPair.oddCss;
      dom.resBaseHex.textContent = res.hardestPair.baseHex;
      dom.resTargetHex.textContent = res.hardestPair.oddHex;
    } else {
      dom.resSwatchDelta.textContent = "기록 없음";
      dom.resBaseSwatch.style.backgroundColor = "#d6d4cf";
      dom.resTargetSwatch.style.backgroundColor = "#d6d4cf";
      dom.resBaseHex.textContent = "-";
      dom.resTargetHex.textContent = "-";
    }

    dom.resStrongFamily.textContent = res.strongFamily;
    dom.resWeakFamily.textContent = res.weakFamily;
    dom.saveNote.textContent = "";

    window.ColorCard.renderCertificate(dom.certCanvas, res);
    dom.certPreviewImg.src = dom.certCanvas.toDataURL("image/png");
  }

  function buildShareText(res) {
    const deltaPart = res.bestDelta !== null ? `ΔE ${res.bestDelta.toFixed(2)}` : "-";
    return `[절대색감 테스트 · ${res.modeLabel}]\n티어: ${res.tier.name}\n점수: ${res.score.toLocaleString("ko-KR")}점 (STAGE ${res.stage})\n최소 감지 색차: ${deltaPart} · 정확도 ${res.accuracy}%\nmemezip.me에서 60초 기록에 도전해 보세요!`;
  }

  async function handleDownloadPng() {
    if (!state.lastResult) return;
    const res = state.lastResult;
    const filename = `color-eye-test-${res.mode}-st${res.stage}-${res.score}.png`;
    window.ColorAudio.playSave();
    await window.ColorCard.downloadCanvasPng(dom.certCanvas, filename);
    dom.saveNote.textContent = `진단서 PNG 저장됨 (1080×1350): ${filename}`;
  }

  async function handleCopyText() {
    if (!state.lastResult) return;
    const text = buildShareText(state.lastResult);
    try {
      await navigator.clipboard.writeText(text);
      dom.saveNote.textContent = "결과 문구를 클립보드에 복사했습니다.";
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        dom.saveNote.textContent = "결과 문구를 클립보드에 복사했습니다.";
      } catch (__) {
        dom.saveNote.textContent = "복사를 지원하지 않는 환경입니다.";
      }
      document.body.removeChild(ta);
    }
  }

  function goHome() {
    cancelTimers();
    dom.revealBanner.classList.remove("show");
    refreshHomeStats();
    switchView("start");
    startHeroCycle();
  }

  function updateKeyboardFocus() {
    Array.from(dom.board.children).forEach((el, idx) => {
      el.classList.toggle("kb-focus", idx === state.kbIndex);
    });
  }

  function handleKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;

    if (key === "m" || key === "M") {
      window.ColorAudio.toggleMute();
      updateMuteButton();
      return;
    }
    if (key === "t" || key === "T") {
      toggleTheme();
      return;
    }

    if (state.view === "start") {
      if (key === "Enter" || key === " ") {
        e.preventDefault();
        startGame();
      } else if (key === "1") {
        selectMode("standard");
      } else if (key === "2") {
        selectMode("hard");
      }
      return;
    }

    if (state.view === "result") {
      if (key === "r" || key === "R" || key === "Enter" || key === " ") {
        e.preventDefault();
        startGame();
      } else if (key === "s" || key === "S") {
        e.preventDefault();
        handleDownloadPng();
      } else if (key === "Escape") {
        goHome();
      }
      return;
    }

    if (state.view !== "playing" || !state.currentRound) return;

    if (key === "r" || key === "R") {
      e.preventDefault();
      startGame();
      return;
    }
    if (key === "Escape") {
      goHome();
      return;
    }

    const g = state.currentRound.grid;
    const total = state.currentRound.total;

    if (key === "ArrowLeft" || key === "a" || key === "A") {
      e.preventDefault();
      state.kbIndex = (state.kbIndex - 1 + total) % total;
      updateKeyboardFocus();
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      e.preventDefault();
      state.kbIndex = (state.kbIndex + 1) % total;
      updateKeyboardFocus();
    } else if (key === "ArrowUp" || key === "w" || key === "W") {
      e.preventDefault();
      state.kbIndex = (state.kbIndex - g + total) % total;
      updateKeyboardFocus();
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      e.preventDefault();
      state.kbIndex = (state.kbIndex + g) % total;
      updateKeyboardFocus();
    } else if (key === "Enter" || key === " ") {
      e.preventDefault();
      handleTilePick(state.kbIndex, dom.board.children[state.kbIndex]);
    } else if (/^[1-9]$/.test(key)) {
      const idx = Number(key) - 1;
      if (idx < total && g <= 3) {
        e.preventDefault();
        state.kbIndex = idx;
        handleTilePick(idx, dom.board.children[idx]);
      }
    }
  }

  function bindEvents() {
    dom.themeBtn.addEventListener("click", toggleTheme);
    dom.muteBtn.addEventListener("click", () => {
      window.ColorAudio.toggleMute();
      updateMuteButton();
    });

    dom.modeChips.forEach((chip) => {
      chip.addEventListener("click", () => selectMode(chip.dataset.mode));
    });

    dom.startBtn.addEventListener("click", startGame);
    dom.restartBtn.addEventListener("click", startGame);
    dom.homeBtn.addEventListener("click", goHome);
    dom.retryBtn.addEventListener("click", startGame);
    dom.backToStartBtn.addEventListener("click", goHome);
    dom.downloadPngBtn.addEventListener("click", handleDownloadPng);
    dom.copyResultBtn.addEventListener("click", handleCopyText);

    dom.board.addEventListener("pointerdown", (e) => {
      const tile = e.target.closest(".tile");
      if (!tile) return;
      e.preventDefault();
      const idx = Number(tile.dataset.index);
      if (Number.isInteger(idx)) {
        state.kbIndex = idx;
        handleTilePick(idx, tile);
      }
    });

    // Fallback click for assistive keyboard activation if pointerdown didn't fire
    dom.board.addEventListener("click", (e) => {
      if (e.detail !== 0) return;
      const tile = e.target.closest(".tile");
      if (!tile) return;
      const idx = Number(tile.dataset.index);
      if (Number.isInteger(idx)) handleTilePick(idx, tile);
    });

    window.addEventListener("keydown", handleKeyDown);
  }

  function init() {
    initTheme();
    updateMuteButton();
    renderTierPills();
    selectMode("standard");
    bindEvents();
    startHeroCycle();
  }

  init();
})();
