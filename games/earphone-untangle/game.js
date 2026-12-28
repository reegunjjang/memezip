(function () {
  "use strict";

  const BEST_STORAGE_KEY = "memezip_earphone_untangle_best_v1";
  const TOTAL_ROUNDS = window.EarphonePuzzle.ROUND_CONFIGS.length;
  const AUTO_NEXT_MS = 1800;

  // DOM
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const hudRound = document.getElementById("hud-round");
  const hudTime = document.getElementById("hud-time");
  const hudTimerCard = document.getElementById("hud-timer-card");
  const hudCross = document.getElementById("hud-crossings");
  const hudCrossCard = document.getElementById("hud-cross-card");
  const hudMoves = document.getElementById("hud-moves");
  const hudCombo = document.getElementById("hud-combo");
  const hudScore = document.getElementById("hud-score");
  const timerFill = document.getElementById("timer-fill");
  const toastEl = document.getElementById("status-toast");

  const overlayTitle = document.getElementById("overlay-title");
  const overlayClear = document.getElementById("overlay-round-clear");
  const overlayResult = document.getElementById("overlay-result");

  const btnStart = document.getElementById("btn-start");
  const btnNextRound = document.getElementById("btn-next-round");
  const btnCert = document.getElementById("btn-cert");
  const btnRetryRound = document.getElementById("btn-retry-round");
  const btnRestart = document.getElementById("btn-restart");
  const btnHint = document.getElementById("btn-hint");
  const hintCountEl = document.getElementById("hint-count");
  const btnRescramble = document.getElementById("btn-rescramble");
  const btnHome = document.getElementById("btn-home");
  const btnMute = document.getElementById("btn-mute");
  const muteIcon = document.getElementById("mute-icon");
  const muteLabel = document.getElementById("mute-label");

  const titleBestScore = document.getElementById("title-best-score");
  const titleBestTime = document.getElementById("title-best-time");
  const titleBestMoves = document.getElementById("title-best-moves");
  const resBestScore = document.getElementById("res-best-score");
  const resBestTime = document.getElementById("res-best-time");
  const resBestMoves = document.getElementById("res-best-moves");

  // State
  const state = {
    mode: "title", // title | playing | round_clear | result
    roundIndex: 0,
    puzzle: null,
    nodes: [],
    analysis: { totalCrossings: 0, edgeCrossed: [], crossingPoints: [], nodeCrossingCount: [] },
    timeLimit: 30,
    timeLeft: 30,
    lastTickSec: 30,
    roundElapsed: 0,
    totalElapsed: 0,
    roundMoves: 0,
    totalMoves: 0,
    combo: 0,
    maxCombo: 0,
    score: 0,
    hintsLeft: 1,
    hintTarget: null, // { nodeIndex, targetX, targetY, expiresAt }
    clearedRounds: 0,
    lastResultPayload: null,
    drag: {
      active: false,
      pointerId: null,
      nodeIndex: -1,
      startX: 0,
      startY: 0,
      startCrossings: 0
    },
    selectedNode: -1,
    hoverNode: -1,
    particles: [],
    floatingTexts: [],
    toastTimer: null,
    autoNextStart: 0,
    autoNextTimer: null,
    pulsePhase: 0,
    clearGlow: 0,
    viewport: { w: 600, h: 420, dpr: 1, padX: 40, padY: 40, nodeR: 20 }
  };

  function loadBest() {
    try {
      const raw = localStorage.getItem(BEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: Number(parsed.bestScore) || 0,
          bestTime: parsed.bestTime > 0 ? Number(parsed.bestTime) : null,
          bestMoves: parsed.bestMoves > 0 ? Number(parsed.bestMoves) : null,
          bestRank: parsed.bestRank || null,
          plays: Number(parsed.plays) || 0
        };
      }
    } catch (_err) {}
    return { bestScore: 0, bestTime: null, bestMoves: null, bestRank: null, plays: 0 };
  }

  function saveBest(rec) {
    try {
      localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(rec));
    } catch (_err) {}
  }

  let bestRecord = loadBest();

  function refreshBestDisplays() {
    const scoreText = bestRecord.bestScore > 0 ? `${bestRecord.bestScore.toLocaleString()}점` : "-";
    const timeText = bestRecord.bestTime !== null ? `${bestRecord.bestTime.toFixed(1)}s` : "-";
    const movesText = bestRecord.bestMoves !== null ? `${bestRecord.bestMoves}회` : "-";
    titleBestScore.textContent = scoreText;
    titleBestTime.textContent = timeText;
    titleBestMoves.textContent = movesText;
    resBestScore.textContent = scoreText;
    resBestTime.textContent = timeText;
    resBestMoves.textContent = movesText;
  }

  function updateMuteButton() {
    const muted = window.EarphoneAudio.muted;
    muteIcon.textContent = muted ? "🔇" : "🔊";
    muteLabel.textContent = muted ? "음소거" : "효과음";
    btnMute.classList.toggle("muted", muted);
  }

  function showToast(msg, duration = 1200) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, duration);
  }

  function computeLayoutMetrics() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const minDim = Math.min(w, h);
    const nodeR = Math.max(15, Math.min(24, Math.round(minDim * 0.048)));
    const padX = Math.max(nodeR + 12, Math.round(w * 0.06));
    const padY = Math.max(nodeR + 12, Math.round(h * 0.07));
    state.viewport = { w, h, dpr, padX, padY, nodeR };
  }

  function normToPx(p) {
    const { w, h, padX, padY } = state.viewport;
    return {
      x: padX + p.x * (w - padX * 2),
      y: padY + p.y * (h - padY * 2)
    };
  }

  function pxToNorm(x, y) {
    const { w, h, padX, padY } = state.viewport;
    return {
      x: Math.max(0.02, Math.min(0.98, (x - padX) / Math.max(1, w - padX * 2))),
      y: Math.max(0.02, Math.min(0.98, (y - padY) / Math.max(1, h - padY * 2)))
    };
  }

  function spawnBurst(normX, normY, color, count = 12) {
    const pos = normToPx({ x: normX, y: normY });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 145;
      state.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        r: 3 + Math.random() * 3.5,
        color
      });
    }
  }

  function spawnFloatText(normX, normY, text, color) {
    const pos = normToPx({ x: normX, y: normY });
    state.floatingTexts.push({
      x: pos.x,
      y: pos.y - 18,
      vy: -54,
      text,
      color,
      life: 0.9,
      maxLife: 0.9
    });
  }

  function recalcAnalysis() {
    if (!state.puzzle) return;
    state.analysis = window.EarphonePuzzle.analyzeCrossings(state.nodes, state.puzzle.edges);
    updateHud();
  }

  function updateHud() {
    const r = Math.min(state.roundIndex + 1, TOTAL_ROUNDS);
    hudRound.textContent = `${r} / ${TOTAL_ROUNDS}`;
    hudTime.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    hudCross.textContent = `${state.analysis.totalCrossings}`;
    hudMoves.textContent = `${state.roundMoves}`;
    hudCombo.textContent = `${state.combo}x`;
    hudCombo.classList.toggle("hot", state.combo >= 3);
    hudScore.textContent = state.score.toLocaleString();
    hintCountEl.textContent = String(state.hintsLeft);
    btnHint.disabled = state.mode !== "playing" || state.hintsLeft <= 0;
    btnRescramble.disabled = state.mode !== "playing";

    const ratio = state.timeLimit > 0 ? Math.max(0, Math.min(1, state.timeLeft / state.timeLimit)) : 0;
    timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    timerFill.classList.toggle("warn", ratio <= 0.45 && ratio > 0.22);
    timerFill.classList.toggle("danger", ratio <= 0.22);
    hudTimerCard.classList.toggle("danger", state.mode === "playing" && state.timeLeft <= 6);

    const zero = state.puzzle && state.analysis.totalCrossings === 0;
    hudCrossCard.classList.toggle("clear", !!zero);
    hudCrossCard.classList.toggle("tangled", !!state.puzzle && !zero);
  }

  function setOverlay(which) {
    overlayTitle.classList.toggle("hidden", which !== "title");
    overlayClear.classList.toggle("hidden", which !== "round_clear");
    overlayResult.classList.toggle("hidden", which !== "result");
  }

  function cancelAutoNext() {
    if (state.autoNextTimer) {
      clearTimeout(state.autoNextTimer);
      state.autoNextTimer = null;
    }
    state.autoNextStart = 0;
  }

  function startRound(index) {
    cancelAutoNext();
    state.roundIndex = index;
    state.puzzle = window.EarphonePuzzle.generateRound(index);
    state.nodes = state.puzzle.initial.map((p) => ({ x: p.x, y: p.y }));
    state.timeLimit = state.puzzle.config.timeLimit;
    state.timeLeft = state.timeLimit;
    state.lastTickSec = Math.ceil(state.timeLimit);
    state.roundElapsed = 0;
    state.roundMoves = 0;
    state.hintsLeft = 1;
    state.hintTarget = null;
    state.drag.active = false;
    state.drag.nodeIndex = -1;
    state.selectedNode = 0;
    state.clearGlow = 0;
    state.mode = "playing";
    setOverlay(null);
    recalcAnalysis();
    showToast(`${index + 1}R · ${state.puzzle.config.name} (교차 ${state.analysis.totalCrossings}개)`, 1500);
    canvas.focus({ preventScroll: true });
  }

  function startNewGame() {
    window.EarphoneAudio.ensureContext();
    window.EarphoneAudio.playButton();
    state.score = 0;
    state.totalElapsed = 0;
    state.totalMoves = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.clearedRounds = 0;
    state.lastResultPayload = null;
    startRound(0);
  }

  function getRank(clearedAll, score, clearedRounds) {
    if (!clearedAll) {
      return { rank: `R${clearedRounds}`, title: "주머니 속 탐험가" };
    }
    if (score >= 4900) return { rank: "S+", title: "주머니 마법 해체자" };
    if (score >= 4200) return { rank: "S", title: "출근길 유선 수호자" };
    if (score >= 3500) return { rank: "A", title: "매듭 감정사" };
    if (score >= 2800) return { rank: "B", title: "이어폰 평화주의자" };
    return { rank: "C", title: "줄풀기 수련생" };
  }

  function handleRoundClear() {
    if (state.mode !== "playing") return;
    state.mode = "round_clear";
    state.drag.active = false;
    state.hintTarget = null;
    state.clearGlow = 1.0;

    const cfg = state.puzzle.config;
    const timeBonus = Math.round(state.timeLeft * 25);
    const effBonus = Math.max(0, (cfg.parMoves - state.roundMoves) * 40 + 150);
    const comboBonus = state.combo * 35;
    const roundPoints = 200 * (state.roundIndex + 1) + timeBonus + effBonus + comboBonus;

    state.score += roundPoints;
    state.clearedRounds = state.roundIndex + 1;
    state.totalElapsed += state.roundElapsed;
    state.totalMoves += state.roundMoves;

    // Celebratory bursts at every node
    state.nodes.forEach((n) => spawnBurst(n.x, n.y, "#10b981", 10));

    if (state.roundIndex + 1 >= TOTAL_ROUNDS) {
      window.EarphoneAudio.playVictory();
      setTimeout(() => showFinalResult(true), 520);
      updateHud();
      return;
    }

    window.EarphoneAudio.playRoundClear();
    document.getElementById("clear-title").textContent = `${state.roundIndex + 1}라운드 탈출 성공!`;
    document.getElementById("clear-time-left").textContent = `+${state.timeLeft.toFixed(1)}s`;
    document.getElementById("clear-moves").textContent = `${state.roundMoves}회`;
    document.getElementById("clear-points").textContent = `+${roundPoints.toLocaleString()}`;
    setOverlay("round_clear");
    updateHud();

    state.autoNextStart = performance.now();
    state.autoNextTimer = setTimeout(() => {
      if (state.mode === "round_clear") {
        startRound(state.roundIndex + 1);
      }
    }, AUTO_NEXT_MS);
  }

  function showFinalResult(clearedAll) {
    cancelAutoNext();
    state.mode = "result";
    state.drag.active = false;
    state.hintTarget = null;

    if (!clearedAll) {
      state.totalElapsed += state.roundElapsed;
      state.totalMoves += state.roundMoves;
      window.EarphoneAudio.playTimeout();
    }

    const { rank, title } = getRank(clearedAll, state.score, state.clearedRounds);

    // Check & persist best record
    let isNewRecord = false;
    bestRecord.plays = (bestRecord.plays || 0) + 1;
    if (state.score > bestRecord.bestScore) {
      bestRecord.bestScore = state.score;
      isNewRecord = true;
    }
    if (clearedAll) {
      if (bestRecord.bestTime === null || state.totalElapsed < bestRecord.bestTime) {
        bestRecord.bestTime = Number(state.totalElapsed.toFixed(2));
        isNewRecord = true;
      }
      if (bestRecord.bestMoves === null || state.totalMoves < bestRecord.bestMoves) {
        bestRecord.bestMoves = state.totalMoves;
        isNewRecord = true;
      }
      bestRecord.bestRank = rank;
    }
    saveBest(bestRecord);
    refreshBestDisplays();

    const dateStr = new Date().toISOString().slice(0, 10);
    const serial = String(1000 + ((bestRecord.plays * 37 + state.score) % 8999));

    state.lastResultPayload = {
      clearedAll,
      clearedRounds: state.clearedRounds,
      totalRounds: TOTAL_ROUNDS,
      rank,
      rankTitle: title,
      score: state.score,
      totalTime: state.totalElapsed,
      totalMoves: state.totalMoves,
      maxCombo: state.maxCombo,
      dateStr,
      serial
    };

    const rankEl = document.getElementById("result-rank");
    rankEl.textContent = rank;
    rankEl.classList.toggle("rank-fail", !clearedAll);
    document.getElementById("result-kicker").textContent = clearedAll
      ? "전 5라운드 교차 0개 완주!"
      : `${state.roundIndex + 1}라운드 시간 초과!`;
    document.getElementById("result-heading").textContent = title;
    document.getElementById("result-new-record").classList.toggle("hidden", !isNewRecord || state.score === 0);
    document.getElementById("res-score").textContent = state.score.toLocaleString();
    document.getElementById("res-time").textContent = `${state.totalElapsed.toFixed(1)}s`;
    document.getElementById("res-moves").textContent = `${state.totalMoves}회`;
    document.getElementById("res-combo").textContent = `${state.maxCombo}x`;
    btnRetryRound.classList.toggle("hidden", clearedAll);
    document.getElementById("cert-note").textContent = "1080×1350 마스터 인증서 PNG가 즉시 저장됩니다.";

    setOverlay("result");
    updateHud();
  }

  function applyMoveEnd(nodeIndex, startX, startY, startCrossings) {
    const movedDist = Math.hypot(state.nodes[nodeIndex].x - startX, state.nodes[nodeIndex].y - startY);
    if (movedDist < 0.018) {
      return;
    }

    state.roundMoves++;
    recalcAnalysis();
    const delta = state.analysis.totalCrossings - startCrossings;

    if (delta < 0) {
      state.combo++;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      const gain = Math.abs(delta) * 25 + state.combo * 10;
      state.score += gain;
      spawnBurst(state.nodes[nodeIndex].x, state.nodes[nodeIndex].y, "#10b981", 8);
      spawnFloatText(
        state.nodes[nodeIndex].x,
        state.nodes[nodeIndex].y,
        state.combo >= 2 ? `-${Math.abs(delta)} 교차 · ${state.combo}x!` : `-${Math.abs(delta)} 교차`,
        "#059669"
      );
    } else if (delta > 0) {
      state.combo = 0;
      spawnFloatText(state.nodes[nodeIndex].x, state.nodes[nodeIndex].y, `+${delta} 엉킴`, "#e11d48");
    }

    window.EarphoneAudio.playDrop(delta, state.combo);
    updateHud();

    if (state.analysis.totalCrossings === 0) {
      handleRoundClear();
    }
  }

  function triggerHint() {
    if (state.mode !== "playing" || state.hintsLeft <= 0 || !state.puzzle) return;
    // Find node with the highest crossing count
    let bestIdx = 0;
    let maxCross = -1;
    for (let i = 0; i < state.nodes.length; i++) {
      const c = state.analysis.nodeCrossingCount[i] || 0;
      if (c > maxCross) {
        maxCross = c;
        bestIdx = i;
      }
    }
    state.hintsLeft--;
    state.hintTarget = {
      nodeIndex: bestIdx,
      targetX: state.puzzle.solved[bestIdx].x,
      targetY: state.puzzle.solved[bestIdx].y,
      expiresAt: performance.now() + 4500
    };
    state.selectedNode = bestIdx;
    window.EarphoneAudio.playHint();
    showToast("반짝이는 점선 원 쪽으로 옮겨보세요!", 1800);
    updateHud();
  }

  function rescrambleCurrentRound() {
    if (state.mode !== "playing" || !state.puzzle) return;
    window.EarphoneAudio.playButton();
    const fresh = window.EarphonePuzzle.scramblePositions(
      state.puzzle.solved,
      state.puzzle.edges,
      state.puzzle.config.minCrossings
    );
    state.nodes = fresh.map((p) => ({ x: p.x, y: p.y }));
    state.combo = 0;
    state.hintTarget = null;
    state.roundMoves++;
    recalcAnalysis();
    showToast(`줄을 다시 꼬았습니다 (교차 ${state.analysis.totalCrossings}개)`, 1100);
  }

  // Hit test
  function findNodeAt(px, py) {
    const hitR = Math.max(state.viewport.nodeR + 18, 34);
    let bestIdx = -1;
    let bestD = hitR;
    for (let i = state.nodes.length - 1; i >= 0; i--) {
      const pos = normToPx(state.nodes[i]);
      const d = Math.hypot(px - pos.x, py - pos.y);
      if (d <= bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  canvas.addEventListener("pointerdown", (ev) => {
    if (state.mode !== "playing") return;
    window.EarphoneAudio.ensureContext();
    const pt = getCanvasCoords(ev);
    const idx = findNodeAt(pt.x, pt.y);
    if (idx === -1) return;

    ev.preventDefault();
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (_err) {}
    state.drag = {
      active: true,
      pointerId: ev.pointerId,
      nodeIndex: idx,
      startX: state.nodes[idx].x,
      startY: state.nodes[idx].y,
      startCrossings: state.analysis.totalCrossings
    };
    state.selectedNode = idx;
    canvas.classList.add("dragging");
    window.EarphoneAudio.playGrab();
  });

  canvas.addEventListener("pointermove", (ev) => {
    const pt = getCanvasCoords(ev);
    if (state.drag.active && ev.pointerId === state.drag.pointerId) {
      ev.preventDefault();
      const nPos = pxToNorm(pt.x, pt.y);
      state.nodes[state.drag.nodeIndex].x = nPos.x;
      state.nodes[state.drag.nodeIndex].y = nPos.y;
      recalcAnalysis();
      return;
    }
    if (state.mode === "playing") {
      state.hoverNode = findNodeAt(pt.x, pt.y);
    } else {
      state.hoverNode = -1;
    }
  });

  function finishPointerDrag(ev) {
    if (!state.drag.active || (ev.pointerId !== undefined && ev.pointerId !== state.drag.pointerId)) {
      return;
    }
    const { nodeIndex, startX, startY, startCrossings } = state.drag;
    state.drag.active = false;
    state.drag.nodeIndex = -1;
    canvas.classList.remove("dragging");
    try {
      if (ev.pointerId !== undefined) canvas.releasePointerCapture(ev.pointerId);
    } catch (_err) {}
    applyMoveEnd(nodeIndex, startX, startY, startCrossings);
  }

  canvas.addEventListener("pointerup", finishPointerDrag);
  canvas.addEventListener("pointercancel", finishPointerDrag);

  // Keyboard support
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "m" || ev.key === "M") {
      window.EarphoneAudio.toggleMute();
      updateMuteButton();
      return;
    }
    if (state.mode === "round_clear" && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      startRound(state.roundIndex + 1);
      return;
    }
    if (state.mode === "title" && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      startNewGame();
      return;
    }
    if (state.mode !== "playing" || !state.nodes.length) return;

    if (ev.key === "Tab" || ev.key === "]" || ev.key === "[") {
      ev.preventDefault();
      const dir = ev.shiftKey || ev.key === "[" ? -1 : 1;
      state.selectedNode = (state.selectedNode + dir + state.nodes.length) % state.nodes.length;
      window.EarphoneAudio.playGrab();
      return;
    }
    if (ev.key === "h" || ev.key === "H") {
      triggerHint();
      return;
    }
    if (ev.key === "r" || ev.key === "R") {
      rescrambleCurrentRound();
      return;
    }

    const step = ev.shiftKey ? 0.08 : 0.04;
    let dx = 0;
    let dy = 0;
    if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") dx = -step;
    else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") dx = step;
    else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") dy = -step;
    else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") dy = step;

    if (dx !== 0 || dy !== 0) {
      ev.preventDefault();
      const idx = Math.max(0, state.selectedNode);
      const sx = state.nodes[idx].x;
      const sy = state.nodes[idx].y;
      const sc = state.analysis.totalCrossings;
      state.nodes[idx].x = Math.max(0.04, Math.min(0.96, sx + dx));
      state.nodes[idx].y = Math.max(0.04, Math.min(0.96, sy + dy));
      applyMoveEnd(idx, sx, sy, sc);
    }
  });

  // Buttons
  btnStart.addEventListener("click", startNewGame);
  btnNextRound.addEventListener("click", () => {
    window.EarphoneAudio.playButton();
    startRound(state.roundIndex + 1);
  });
  btnRestart.addEventListener("click", startNewGame);
  btnRetryRound.addEventListener("click", () => {
    window.EarphoneAudio.playButton();
    startRound(state.roundIndex);
  });
  btnHint.addEventListener("click", triggerHint);
  btnRescramble.addEventListener("click", rescrambleCurrentRound);
  btnHome.addEventListener("click", () => {
    cancelAutoNext();
    window.EarphoneAudio.playButton();
    state.mode = "title";
    setOverlay("title");
    updateHud();
  });
  btnMute.addEventListener("click", () => {
    window.EarphoneAudio.toggleMute();
    updateMuteButton();
  });
  btnCert.addEventListener("click", () => {
    if (!state.lastResultPayload) return;
    window.EarphoneAudio.playButton();
    const res = window.EarphoneCertificate.downloadCertificate(state.lastResultPayload);
    document.getElementById("cert-note").textContent =
      `저장 완료: ${res.filename} (${res.width}×${res.height})`;
    showToast("인증서 PNG 저장 완료!", 1800);
  });

  // Drawing
  function drawBackgroundAccent(ctx, w, h) {
    // Subtle corner pocket stitching
    ctx.save();
    ctx.strokeStyle = "rgba(30, 58, 95, 0.12)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.setLineDash([]);
    ctx.restore();

    // Watermark round text in corner
    if (state.puzzle) {
      ctx.save();
      ctx.fillStyle = "rgba(30, 41, 59, 0.14)";
      ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(`R${state.roundIndex + 1} · ${state.puzzle.config.name}`, 24, h - 22);
      ctx.restore();
    }
  }

  function drawWire(p1, p2, crossed, isHighlighted) {
    ctx.save();
    ctx.lineCap = "round";

    // Soft cast shadow on cream paper
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 4);
    ctx.lineTo(p2.x, p2.y + 4);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.12)";
    ctx.lineWidth = isHighlighted ? 9.5 : 8;
    ctx.stroke();

    // Outer insulated rubber sleeve
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    if (crossed) {
      ctx.strokeStyle = "#be123c";
    } else {
      ctx.strokeStyle = "#047857";
    }
    ctx.lineWidth = isHighlighted ? 8.5 : 7;
    ctx.stroke();

    // Core color wire
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = crossed ? "#ff4d6d" : "#10b981";
    ctx.lineWidth = isHighlighted ? 5.5 : 4.4;
    ctx.stroke();

    // Specular sheen highlight (earphone rubber cord look)
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - 1);
    ctx.lineTo(p2.x, p2.y - 1);
    ctx.strokeStyle = crossed ? "rgba(255, 228, 230, 0.55)" : "rgba(209, 250, 229, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  function drawNode(index, pos, r, kind, crossCount, isDragged, isSelected, isHover) {
    ctx.save();
    const scale = isDragged ? 1.16 : isHover ? 1.07 : 1;
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // Selection or drag aura
    if (isDragged || isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = isDragged ? "rgba(2, 132, 199, 0.6)" : "rgba(2, 132, 199, 0.35)";
      ctx.lineWidth = isDragged ? 3.5 : 2.5;
      if (!isDragged) ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Drop shadow
    ctx.beginPath();
    ctx.arc(0, isDragged ? 7 : 3, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.fill();

    // Body based on themed earphone part
    let strokeCol = crossCount > 0 ? "#e11d48" : "#059669";
    let fillCol = "#ffffff";
    let textCol = "#0f172a";

    if (kind.type === "earbud-l") {
      strokeCol = "#0284c7";
      textCol = "#0369a1";
      fillCol = "#f0f9ff";
    } else if (kind.type === "earbud-r") {
      strokeCol = "#e11d48";
      textCol = "#be123c";
      fillCol = "#fff1f2";
    } else if (kind.type === "plug") {
      strokeCol = "#334155";
      fillCol = "#1e293b";
      textCol = "#fbbf24";
    } else if (kind.type === "remote") {
      strokeCol = "#475569";
      fillCol = "#f8fafc";
      textCol = "#0f172a";
    } else if (kind.type === "splitter") {
      strokeCol = "#d97706";
      fillCol = "#fef3c7";
      textCol = "#92400e";
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.lineWidth = isDragged ? 4.2 : 3.4;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    // Small status ring if tangled on generic knot
    if (kind.type === "knot" && crossCount > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(244, 63, 94, 0.25)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Icon detail for 3.5mm plug tip
    if (kind.type === "plug") {
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-5, -r - 6, 10, 7);
    }

    // Label
    ctx.fillStyle = textCol;
    ctx.font = `900 ${Math.round(r * 0.66)}px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(kind.label, 0, 1);

    // Small badge showing crossings attached to this node
    if (crossCount > 0 && state.mode === "playing") {
      ctx.beginPath();
      ctx.arc(r * 0.72, -r * 0.72, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f43f5e";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "900 9px sans-serif";
      ctx.fillText(String(Math.min(9, crossCount)), r * 0.72, -r * 0.72 + 0.5);
    }

    ctx.restore();
  }

  function renderFrame(dt) {
    const { w, h, dpr, nodeR } = state.viewport;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    drawBackgroundAccent(ctx, w, h);

    if (state.puzzle && state.nodes.length) {
      // Clear glow flash
      if (state.clearGlow > 0.01) {
        ctx.fillStyle = `rgba(16, 185, 129, ${state.clearGlow * 0.16})`;
        ctx.fillRect(0, 0, w, h);
        state.clearGlow = Math.max(0, state.clearGlow - dt * 1.4);
      }

      // Draw untangled (green) wires first, then tangled (red) wires on top for crystal clarity
      const drawPass = (wantCrossed) => {
        state.puzzle.edges.forEach(([u, v], i) => {
          const crossed = !!state.analysis.edgeCrossed[i];
          if (crossed !== wantCrossed) return;
          const isHighlighted =
            state.drag.active && (u === state.drag.nodeIndex || v === state.drag.nodeIndex);
          drawWire(normToPx(state.nodes[u]), normToPx(state.nodes[v]), crossed, isHighlighted);
        });
      };
      drawPass(false);
      drawPass(true);

      // Draw intersection X spark markers
      const pulse = 1 + Math.sin(state.pulsePhase * 6) * 0.14;
      for (const hit of state.analysis.crossingPoints) {
        const hp = normToPx(hit);
        ctx.save();
        ctx.translate(hp.x, hp.y);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 241, 242, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "#e11d48";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-3, -3);
        ctx.lineTo(3, 3);
        ctx.moveTo(3, -3);
        ctx.lineTo(-3, 3);
        ctx.stroke();
        ctx.restore();
      }

      // Draw hint guide arrow/ring if active
      if (state.hintTarget && performance.now() < state.hintTarget.expiresAt) {
        const from = normToPx(state.nodes[state.hintTarget.nodeIndex]);
        const to = normToPx({ x: state.hintTarget.targetX, y: state.hintTarget.targetY });
        ctx.save();
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(to.x, to.y, nodeR + 4 + Math.sin(state.pulsePhase * 8) * 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(14, 165, 233, 0.15)";
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (state.hintTarget) {
        state.hintTarget = null;
      }

      // Draw nodes (dragged node always on top)
      for (let i = 0; i < state.nodes.length; i++) {
        if (state.drag.active && i === state.drag.nodeIndex) continue;
        drawNode(
          i,
          normToPx(state.nodes[i]),
          nodeR,
          state.puzzle.kinds[i],
          state.analysis.nodeCrossingCount[i] || 0,
          false,
          state.mode === "playing" && i === state.selectedNode,
          state.mode === "playing" && i === state.hoverNode
        );
      }
      if (state.drag.active && state.drag.nodeIndex >= 0) {
        const i = state.drag.nodeIndex;
        drawNode(
          i,
          normToPx(state.nodes[i]),
          nodeR,
          state.puzzle.kinds[i],
          state.analysis.nodeCrossingCount[i] || 0,
          true,
          true,
          false
        );
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '900 14px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  let lastTs = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    state.pulsePhase += dt;

    if (state.mode === "playing") {
      state.timeLeft -= dt;
      state.roundElapsed += dt;
      const ceilSec = Math.ceil(state.timeLeft);
      if (ceilSec <= 5 && ceilSec > 0 && ceilSec < state.lastTickSec) {
        window.EarphoneAudio.playTick(ceilSec <= 3);
      }
      state.lastTickSec = ceilSec;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        showFinalResult(false);
      } else {
        updateHud();
      }
    } else if (state.mode === "round_clear" && state.autoNextStart > 0) {
      const pct = Math.min(100, ((ts - state.autoNextStart) / AUTO_NEXT_MS) * 100);
      document.getElementById("auto-next-fill").style.width = `${pct.toFixed(1)}%`;
    }

    renderFrame(dt);
    requestAnimationFrame(tick);
  }

  // Expose read-only snapshot for diagnostics / testing
  window.__EARPHONE_STATE__ = {
    getSnapshot() {
      const rect = canvas.getBoundingClientRect();
      return {
        mode: state.mode,
        roundIndex: state.roundIndex,
        totalRounds: TOTAL_ROUNDS,
        score: state.score,
        timeLeft: state.timeLeft,
        roundMoves: state.roundMoves,
        totalMoves: state.totalMoves,
        combo: state.combo,
        maxCombo: state.maxCombo,
        crossings: state.analysis.totalCrossings,
        muted: window.EarphoneAudio.muted,
        bestRecord: { ...bestRecord },
        canvasRect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
        nodesPx: state.nodes.map((n) => {
          const p = normToPx(n);
          return { x: rect.left + p.x, y: rect.top + p.y };
        }),
        solvedPx: state.puzzle
          ? state.puzzle.solved.map((n) => {
              const p = normToPx(n);
              return { x: rect.left + p.x, y: rect.top + p.y };
            })
          : []
      };
    }
  };

  // Init
  function init() {
    updateMuteButton();
    refreshBestDisplays();
    computeLayoutMetrics();
    // Show a decorative live tangled graph behind the title overlay
    state.puzzle = window.EarphonePuzzle.generateRound(1);
    state.nodes = state.puzzle.initial.map((p) => ({ x: p.x, y: p.y }));
    recalcAnalysis();
    setOverlay("title");

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => computeLayoutMetrics());
      ro.observe(canvas);
    }
    window.addEventListener("resize", computeLayoutMetrics);
    requestAnimationFrame(tick);
  }

  init();
})();
