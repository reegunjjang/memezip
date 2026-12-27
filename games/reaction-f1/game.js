(() => {
  const TOTAL_ROUNDS = 5;
  const LIGHT_STEP_MS = 820;
  const HOLD_MIN_MS = 950;
  const HOLD_MAX_MS = 3150;
  const BEST_AVG_KEY = "reaction_f1_best_avg";
  const BEST_SINGLE_KEY = "reaction_f1_best_single";

  const TIERS = [
    { max: 174, code: "S+", title: "프로게이머 신계", color: "#00e5ff", desc: "손가락이 빛보다 빠릅니다. 상위 0.1% 괴물 반응속도!" },
    { max: 209, code: "S", title: "F1 현역 드라이버", color: "#00e676", desc: "그리드 최선두감! 우승 후보도 긴장할 클러치 스타트." },
    { max: 244, code: "A", title: "PC방 랭커", color: "#4dd0e1", desc: "피지컬 살아있네! 웬만한 반응 싸움에선 지지 않습니다." },
    { max: 289, code: "B", title: "모범 택시 베테랑", color: "#ffd54f", desc: "안정적인 도심 주행 실력! 신호 바뀌자마자 부드럽게 출발." },
    { max: 359, code: "C", title: "신호등 1초 컷", color: "#ffb020", desc: "뒤차가 빵빵거리기 직전! 카페인 수혈이 조금 필요합니다." },
    { max: Infinity, code: "D", title: "느긋한 거북이", color: "#ff6b6b", desc: "출발은 남들보다 늦어도 인생은 장거리 레이스... 맞죠?" }
  ];

  // DOM
  const raceStage = document.getElementById("raceStage");
  const pods = Array.from(document.querySelectorAll("#gantry .pod"));
  const statusLed = document.getElementById("statusLed");
  const touchZone = document.getElementById("touchZone");
  const idleView = document.getElementById("idleView");
  const activeView = document.getElementById("activeView");
  const bigReadout = document.getElementById("bigReadout");
  const subReadout = document.getElementById("subReadout");
  const roundActionRow = document.getElementById("roundActionRow");
  const nextRoundBtn = document.getElementById("nextRoundBtn");
  const startBtn = document.getElementById("startBtn");

  const roundPills = Array.from(document.querySelectorAll("#roundPills .r-pill"));
  const jumpBadge = document.getElementById("jumpBadge");
  const jumpCountDisplay = document.getElementById("jumpCountDisplay");
  const bestAvgDisplay = document.getElementById("bestAvgDisplay");
  const bestSingleFoot = document.getElementById("bestSingleFoot");

  const resultView = document.getElementById("resultView");
  const tierKicker = document.getElementById("tierKicker");
  const tierTitle = document.getElementById("tierTitle");
  const tierDesc = document.getElementById("tierDesc");
  const newRecordBadge = document.getElementById("newRecordBadge");
  const finalAvgMs = document.getElementById("finalAvgMs");
  const finalBestMs = document.getElementById("finalBestMs");
  const finalJumps = document.getElementById("finalJumps");
  const splitsChart = document.getElementById("splitsChart");
  const previewCanvas = document.getElementById("previewCanvas");
  const saveCardBtn = document.getElementById("saveCardBtn");
  const restartBtn = document.getElementById("restartBtn");

  const muteBtn = document.getElementById("muteBtn");
  const helpBtn = document.getElementById("helpBtn");
  const helpModal = document.getElementById("helpModal");
  const helpBackdrop = document.getElementById("helpBackdrop");
  const closeHelpBtn = document.getElementById("closeHelpBtn");
  const toastEl = document.getElementById("toast");

  // State
  let state = "idle"; // idle | sequence | holding | go | jumpstart | round_result | final_result
  let currentRound = 0; // 0..4
  let roundTimes = [];
  let jumpStarts = 0;
  let timers = [];
  let goTimestamp = 0;
  let lockoutUntil = 0;
  let latestSummary = null;
  let toastTimer = null;

  function readBest(key) {
    try {
      const raw = localStorage.getItem(key);
      const val = raw ? Number(raw) : NaN;
      return Number.isFinite(val) && val > 0 ? val : null;
    } catch (_) {
      return null;
    }
  }

  function writeBest(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function refreshBestDisplays() {
    const bestAvg = readBest(BEST_AVG_KEY);
    const bestSingle = readBest(BEST_SINGLE_KEY);
    bestAvgDisplay.textContent = bestAvg ? `${bestAvg} ms` : "-- ms";
    bestSingleFoot.textContent = `최고 단일 기록: ${bestSingle ? `${bestSingle} ms` : "-- ms"}`;
  }

  function clearAllTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function setState(next) {
    state = next;
    raceStage.setAttribute("data-state", next);
  }

  function setLitCount(count) {
    pods.forEach((pod, idx) => {
      pod.classList.toggle("is-lit", idx < count);
    });
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2400);
  }

  function updateTelemetryStrip() {
    roundPills.forEach((pill, idx) => {
      const valEl = pill.querySelector(".r-val");
      pill.classList.remove("is-current", "is-done");
      if (idx < roundTimes.length) {
        pill.classList.add("is-done");
        valEl.textContent = `${roundTimes[idx]}ms`;
      } else if (idx === currentRound && state !== "idle") {
        pill.classList.add("is-current");
        valEl.textContent = "대기";
      } else {
        valEl.textContent = "--";
      }
    });

    jumpCountDisplay.textContent = `${jumpStarts}회`;
    jumpBadge.classList.toggle("has-jumps", jumpStarts > 0);
  }

  function resetChallenge() {
    clearAllTimers();
    currentRound = 0;
    roundTimes = [];
    jumpStarts = 0;
    latestSummary = null;
    setLitCount(0);
    setState("idle");
    statusLed.textContent = "STANDBY";

    touchZone.classList.remove("hidden");
    resultView.classList.add("hidden");
    idleView.classList.remove("hidden");
    activeView.classList.add("hidden");
    updateTelemetryStrip();
  }

  function startRound() {
    clearAllTimers();
    window.ReactionAudio.unlock();

    idleView.classList.add("hidden");
    resultView.classList.add("hidden");
    touchZone.classList.remove("hidden");
    activeView.classList.remove("hidden");
    roundActionRow.classList.add("hidden");

    setLitCount(0);
    setState("sequence");
    lockoutUntil = performance.now() + 90;
    statusLed.textContent = `ROUND ${currentRound + 1} / ${TOTAL_ROUNDS}`;
    bigReadout.textContent = `ROUND ${currentRound + 1}`;
    subReadout.textContent = "신호등이 차례로 켜집니다. 불이 꺼질 때까지 기다리세요!";
    updateTelemetryStrip();

    // Turn on 5 lights sequentially
    for (let i = 0; i < 5; i++) {
      const tid = setTimeout(() => {
        if (state !== "sequence") return;
        setLitCount(i + 1);
        window.ReactionAudio.lightBeep(i);

        if (i === 4) {
          setState("holding");
          statusLed.textContent = "HOLD · READY";
          bigReadout.textContent = "집중!";
          subReadout.textContent = "불이 모두 꺼지는 순간 즉시 터치 / Space!";

          const randomHold = HOLD_MIN_MS + Math.random() * (HOLD_MAX_MS - HOLD_MIN_MS);
          const goTid = setTimeout(() => {
            if (state !== "holding") return;
            requestAnimationFrame(() => {
              if (state !== "holding") return;
              setLitCount(0);
              goTimestamp = performance.now();
              setState("go");
              statusLed.textContent = "LIGHTS OUT · GO!";
              bigReadout.textContent = "출발! GO!";
              subReadout.textContent = "지금 바로 누르세요!";
              window.ReactionAudio.lightsOut();
            });
          }, randomHold);
          timers.push(goTid);
        }
      }, 280 + i * LIGHT_STEP_MS);
      timers.push(tid);
    }
  }

  function triggerJumpStart() {
    clearAllTimers();
    jumpStarts += 1;
    setState("jumpstart");
    lockoutUntil = performance.now() + 460;
    statusLed.textContent = "JUMP START!";
    bigReadout.textContent = "부정 출발!";
    subReadout.textContent = `불이 꺼지기 전에 눌렀습니다 (누적 ${jumpStarts}회). 다시 집중해서 R${currentRound + 1}에 재도전하세요!`;
    nextRoundBtn.textContent = `R${currentRound + 1} 다시 출발`;
    roundActionRow.classList.remove("hidden");
    window.ReactionAudio.jumpStart();
    updateTelemetryStrip();
  }

  function getRoundComment(ms) {
    if (ms < 170) return "인간 반사신경의 한계 돌파!";
    if (ms < 210) return "완벽한 F1 드라이버급 스타트!";
    if (ms < 250) return "날카로운 출발! 아주 빠릅니다.";
    if (ms < 300) return "안정적인 스타트입니다.";
    return "조금 늦었어요! 다음 라운드에 더 집중!";
  }

  function completeRound(reactionMs) {
    clearAllTimers();
    roundTimes.push(reactionMs);
    window.ReactionAudio.roundClear(reactionMs);

    if (roundTimes.length >= TOTAL_ROUNDS) {
      updateTelemetryStrip();
      showFinalResult();
      return;
    }

    setState("round_result");
    lockoutUntil = performance.now() + 320;
    statusLed.textContent = `R${currentRound + 1} · ${reactionMs} ms`;
    bigReadout.textContent = `${reactionMs} ms`;
    subReadout.textContent = getRoundComment(reactionMs);

    currentRound += 1;
    nextRoundBtn.textContent = `다음 라운드 (R${currentRound + 1} / ${TOTAL_ROUNDS})`;
    roundActionRow.classList.remove("hidden");
    updateTelemetryStrip();
  }

  function resolveTier(avgMs) {
    return TIERS.find((t) => avgMs <= t.max) || TIERS[TIERS.length - 1];
  }

  function showFinalResult() {
    setState("final_result");
    setLitCount(0);
    statusLed.textContent = "CHALLENGE COMPLETE";

    const sum = roundTimes.reduce((a, b) => a + b, 0);
    const avgMs = Math.round(sum / roundTimes.length);
    const bestSingleMs = Math.min(...roundTimes);
    const tier = resolveTier(avgMs);

    const prevBestAvg = readBest(BEST_AVG_KEY);
    const isNewRecord = prevBestAvg === null || avgMs < prevBestAvg;
    if (isNewRecord) {
      writeBest(BEST_AVG_KEY, avgMs);
    }

    const prevBestSingle = readBest(BEST_SINGLE_KEY);
    if (prevBestSingle === null || bestSingleMs < prevBestSingle) {
      writeBest(BEST_SINGLE_KEY, bestSingleMs);
    }

    refreshBestDisplays();
    const personalBestAvg = readBest(BEST_AVG_KEY) || avgMs;

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;

    latestSummary = {
      avgMs,
      bestSingleMs,
      jumpStarts,
      rounds: [...roundTimes],
      tier,
      isNewRecord,
      personalBestAvg,
      dateStr
    };

    tierKicker.textContent = `TIER ${tier.code} · 5라운드 완주`;
    tierKicker.style.color = tier.color;
    tierTitle.textContent = tier.title;
    tierDesc.textContent = jumpStarts > 0
      ? `${tier.desc} (부정 출발 ${jumpStarts}회 기록)`
      : tier.desc;
    newRecordBadge.classList.toggle("hidden", !isNewRecord);

    finalAvgMs.textContent = `${avgMs} ms`;
    finalBestMs.textContent = `${bestSingleMs} ms`;
    finalJumps.textContent = `${jumpStarts}회`;

    // Render split bars
    const maxVal = Math.max(380, ...roundTimes);
    splitsChart.innerHTML = "";
    roundTimes.forEach((ms, idx) => {
      const row = document.createElement("div");
      row.className = "split-row" + (ms === bestSingleMs ? " is-best" : "");
      const pct = Math.min(100, Math.max(10, Math.round((ms / maxVal) * 100)));
      row.innerHTML = `
        <span class="s-lbl">R${idx + 1}</span>
        <div class="split-track"><div class="split-bar" style="width:${pct}%"></div></div>
        <span class="s-val">${ms} ms</span>
      `;
      splitsChart.appendChild(row);
    });

    window.ReactionCard.drawPreview(previewCanvas, latestSummary);

    touchZone.classList.add("hidden");
    resultView.classList.remove("hidden");
    window.ReactionAudio.finishFanfare();
  }

  function handleZonePress(now) {
    if (now < lockoutUntil) return;

    if (state === "idle") {
      startRound();
      return;
    }
    if (state === "sequence" || state === "holding") {
      triggerJumpStart();
      return;
    }
    if (state === "go") {
      const reactionMs = Math.max(1, Math.round(now - goTimestamp));
      completeRound(reactionMs);
      return;
    }
    if (state === "jumpstart" || state === "round_result") {
      startRound();
    }
  }

  // Pointerdown for lowest-latency mobile & desktop reaction
  touchZone.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("button")) return; // button handlers below handle explicit button clicks
    handleZonePress(performance.now());
  });

  startBtn.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    if (state === "idle") startRound();
  });

  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state === "idle") startRound();
  });

  nextRoundBtn.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    if (performance.now() < lockoutUntil) return;
    if (state === "jumpstart" || state === "round_result") startRound();
  });

  nextRoundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < lockoutUntil) return;
    if (state === "jumpstart" || state === "round_result") startRound();
  });

  // Keyboard Space / Enter support
  window.addEventListener("keydown", (e) => {
    if (!helpModal.classList.contains("hidden")) {
      if (e.key === "Escape") closeHelp();
      return;
    }
    if (e.repeat) return;
    if (e.code === "Space" || e.code === "Enter") {
      if (state === "final_result") return;
      if (e.target && e.target.tagName === "BUTTON" && e.code === "Enter") return;
      e.preventDefault();
      handleZonePress(performance.now());
    }
  });

  // Result buttons
  saveCardBtn.addEventListener("click", () => {
    if (!latestSummary) return;
    window.ReactionCard.downloadPng(latestSummary);
    showToast("1080×1350 반응속도 성적표 PNG 저장 완료!");
  });

  restartBtn.addEventListener("click", () => {
    resetChallenge();
    startRound();
  });

  // Sound toggle
  function syncMuteUI() {
    const isMuted = window.ReactionAudio.isMuted();
    muteBtn.setAttribute("aria-pressed", String(isMuted));
    muteBtn.setAttribute("aria-label", isMuted ? "효과음 켜기" : "효과음 끄기");
  }

  muteBtn.addEventListener("click", () => {
    const next = !window.ReactionAudio.isMuted();
    window.ReactionAudio.setMuted(next);
    syncMuteUI();
    showToast(next ? "효과음 꺼짐" : "효과음 켜짐");
  });

  // Help modal
  function openHelp() {
    helpModal.classList.remove("hidden");
  }
  function closeHelp() {
    helpModal.classList.add("hidden");
  }

  helpBtn.addEventListener("click", openHelp);
  closeHelpBtn.addEventListener("click", closeHelp);
  helpBackdrop.addEventListener("click", closeHelp);

  // Init
  syncMuteUI();
  refreshBestDisplays();
  resetChallenge();

  // Expose tiny read-only debug hook for automated QA verification if needed
  window.__F1_STATE__ = () => ({
    state,
    currentRound,
    roundTimes: [...roundTimes],
    jumpStarts,
    goTimestamp
  });
})();
