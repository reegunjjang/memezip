(() => {
  const Data = window.BikeRepairData;
  const Audio = window.ShopAudio;
  const Cert = window.BikeCertificate;

  const LOGICAL_W = 900;
  const LOGICAL_H = 460;

  // DOM Elements
  const el = {
    screenTitle: document.getElementById("screen-title"),
    screenGame: document.getElementById("screen-game"),
    hudModeLabel: document.getElementById("hud-mode-label"),
    hudPlayStats: document.getElementById("hud-play-stats"),
    hudQueue: document.getElementById("hud-queue"),
    hudTimerPill: document.getElementById("hud-timer-pill"),
    hudTimer: document.getElementById("hud-timer"),
    hudScore: document.getElementById("hud-score"),
    hudComboPill: document.getElementById("hud-combo-pill"),
    hudCombo: document.getElementById("hud-combo"),
    timerFill: document.getElementById("timer-fill"),

    btnHome: document.getElementById("btn-home"),
    btnCertTop: document.getElementById("btn-cert-top"),
    btnMute: document.getElementById("btn-mute"),
    iconSoundOn: document.getElementById("icon-sound-on"),
    iconSoundOff: document.getElementById("icon-sound-off"),

    btnPlayCampaign: document.getElementById("btn-play-campaign"),
    nextStageNum: document.getElementById("next-stage-num"),
    btnPlayEndless: document.getElementById("btn-play-endless"),
    btnOpenCertLobby: document.getElementById("btn-open-cert-lobby"),
    lobbyStars: document.getElementById("lobby-stars"),
    lobbyEndlessScore: document.getElementById("lobby-endless-score"),
    lobbyEndlessStreak: document.getElementById("lobby-endless-streak"),
    lobbyRank: document.getElementById("lobby-rank"),
    stageGrid: document.getElementById("stage-grid"),

    bikeIconBox: document.getElementById("bike-icon-box"),
    ticketBikeName: document.getElementById("ticket-bike-name"),
    ticketTag: document.getElementById("ticket-tag"),
    ticketQuote: document.getElementById("ticket-quote"),
    taskPills: document.getElementById("task-pills"),
    stepBadge: document.getElementById("step-badge"),
    stepTitle: document.getElementById("step-title"),
    stepSubhint: document.getElementById("step-subhint"),
    canvas: document.getElementById("bench-canvas"),
    floatFeedback: document.getElementById("float-feedback"),
    benchControls: document.getElementById("bench-controls"),

    modalResult: document.getElementById("modal-result"),
    resultKicker: document.getElementById("result-kicker"),
    resultTitle: document.getElementById("result-title"),
    resultStars: document.getElementById("result-stars"),
    resultMessage: document.getElementById("result-message"),
    resultMetrics: document.getElementById("result-metrics"),
    btnResultPrimary: document.getElementById("btn-result-primary"),
    btnResultRetry: document.getElementById("btn-result-retry"),
    btnResultCert: document.getElementById("btn-result-cert"),
    btnResultHome: document.getElementById("btn-result-home"),

    modalCert: document.getElementById("modal-cert"),
    certNameInput: document.getElementById("cert-name-input"),
    btnCertRefresh: document.getElementById("btn-cert-refresh"),
    certCanvas: document.getElementById("cert-canvas"),
    btnCertDownload: document.getElementById("btn-cert-download"),
    btnCertClose: document.getElementById("btn-cert-close"),
    btnCertCloseBottom: document.getElementById("btn-cert-close-bottom")
  };

  const ctx = el.canvas.getContext("2d");

  let save = Data.loadSave();
  Audio.setMuted(save.soundMuted);

  const state = {
    view: "title", // 'title' | 'game'
    mode: "campaign", // 'campaign' | 'endless'
    stageId: 1,
    stageConfig: null,
    running: false,
    paused: false,
    transitioning: false,

    timeLeft: 60,
    maxTime: 60,
    score: 0,
    combo: 0,
    maxCombo: 0,
    mistakes: 0,
    bikesDone: 0,
    bikesTarget: 2,

    currentBike: null,
    tasks: [],
    taskIndex: 0,
    taskState: null,

    particles: [],
    bubbles: [],
    pointer: {
      down: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      x: 0,
      y: 0,
      moved: false,
      draggingTarget: null
    },
    keysHeld: new Set(),
    rafId: null,
    lastFrameTs: 0,
    toastTimer: null
  };

  // ---------- Utility ----------
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function normAngle(a) {
    let r = a % (Math.PI * 2);
    if (r < 0) r += Math.PI * 2;
    return r;
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  function showToast(text, tone = "neutral") {
    el.floatFeedback.innerHTML = "";
    const chip = document.createElement("div");
    chip.className = `toast-chip ${tone === "good" ? "good" : tone === "warn" ? "warn" : ""}`;
    chip.textContent = text;
    el.floatFeedback.appendChild(chip);
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.floatFeedback.innerHTML = "";
    }, 1350);
  }

  function syncMuteUI() {
    const muted = Audio.isMuted();
    el.iconSoundOn.classList.toggle("hidden", muted);
    el.iconSoundOff.classList.toggle("hidden", !muted);
    el.btnMute.setAttribute("aria-pressed", String(muted));
    el.btnMute.title = muted ? "소리 켜기" : "소리 끄기";
  }

  function makeBikeSvg(color) {
    return `<svg viewBox="0 0 40 40" width="32" height="32" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="10.5" cy="27.5" r="6.5"/>
      <circle cx="29.5" cy="27.5" r="6.5"/>
      <path d="M10.5 27.5L17 15h8l4.5 12.5M17 15l-2-4h-3.5M25 15l2-4.5h4"/>
      <circle cx="20" cy="27.5" r="2.2" fill="${color}"/>
    </svg>`;
  }

  // ---------- Lobby Rendering ----------
  function renderLobby() {
    const totalStars = Data.getTotalStars(save);
    const nextStage = clamp(save.unlockedStage || 1, 1, Data.STAGES.length);

    el.nextStageNum.textContent = String(nextStage);
    el.lobbyStars.textContent = `${totalStars} / 30`;
    el.lobbyEndlessScore.textContent = `${(save.endlessBestScore || 0).toLocaleString("ko-KR")}점`;
    el.lobbyEndlessStreak.textContent = `${save.endlessBestStreak || 0}대`;
    el.lobbyRank.textContent = Data.getRankTitle(save);

    el.stageGrid.innerHTML = "";
    Data.STAGES.forEach((st) => {
      const unlocked = st.id <= (save.unlockedStage || 1);
      const stars = Number(save.stageStars[st.id] || 0);
      const best = Number(save.stageBestScores[st.id] || 0);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `stage-card${stars > 0 ? " cleared" : ""}${!unlocked ? " locked" : ""}`;
      btn.disabled = !unlocked;
      btn.setAttribute("role", "listitem");

      const starHtml = [1, 2, 3]
        .map((n) => `<span class="${n <= stars ? "star-on" : "star-off"}">★</span>`)
        .join("");

      btn.innerHTML = `
        <div class="stage-card-top">
          <span class="stage-num">STAGE ${st.id}</span>
          <span class="stage-stars" aria-label="별 ${stars}개">${unlocked ? starHtml : "잠김"}</span>
        </div>
        <div class="stage-name">${st.name}</div>
        <div class="stage-meta">${st.subtitle} · ${st.bikes}대${best > 0 ? ` · ${best.toLocaleString("ko-KR")}점` : ""}</div>
      `;
      if (unlocked) {
        btn.addEventListener("click", () => {
          Audio.playClick();
          startCampaignStage(st.id);
        });
      }
      el.stageGrid.appendChild(btn);
    });
  }

  function showTitleScreen() {
    state.view = "title";
    state.running = false;
    state.paused = false;
    el.modalResult.classList.add("hidden");
    el.screenGame.classList.add("hidden");
    el.screenTitle.classList.remove("hidden");
    el.hudPlayStats.classList.add("hidden");
    el.hudModeLabel.textContent = "펑크 때우기 · 체인 걸기 마스터";
    renderLobby();
  }

  // ---------- Game Flow ----------
  function startCampaignStage(stageId) {
    const cfg = Data.STAGES.find((s) => s.id === stageId) || Data.STAGES[0];
    state.view = "game";
    state.mode = "campaign";
    state.stageId = cfg.id;
    state.stageConfig = cfg;
    state.running = true;
    state.paused = false;
    state.transitioning = false;

    state.timeLeft = cfg.timeLimit;
    state.maxTime = cfg.timeLimit;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.mistakes = 0;
    state.bikesDone = 0;
    state.bikesTarget = cfg.bikes;
    state.particles = [];
    state.bubbles = [];

    el.modalResult.classList.add("hidden");
    el.screenTitle.classList.add("hidden");
    el.screenGame.classList.remove("hidden");
    el.hudPlayStats.classList.remove("hidden");
    el.hudModeLabel.textContent = `Stage ${cfg.id} · ${cfg.name}`;

    Audio.playBell();
    spawnNextBike();
    updateHud();
    ensureLoop();
  }

  function startEndlessMode() {
    state.view = "game";
    state.mode = "endless";
    state.stageId = 0;
    state.stageConfig = null;
    state.running = true;
    state.paused = false;
    state.transitioning = false;

    state.timeLeft = 52;
    state.maxTime = 65;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.mistakes = 0;
    state.bikesDone = 0;
    state.bikesTarget = Infinity;
    state.particles = [];
    state.bubbles = [];

    el.modalResult.classList.add("hidden");
    el.screenTitle.classList.add("hidden");
    el.screenGame.classList.remove("hidden");
    el.hudPlayStats.classList.remove("hidden");
    el.hudModeLabel.textContent = "무한 러시 모드 · 최고 기록 도전";

    Audio.playBell();
    spawnNextBike();
    updateHud();
    ensureLoop();
  }

  function buildEndlessDifficulty(bikesDone) {
    const tier = Math.floor(bikesDone / 2);
    const taskTemplates = [
      ["puncture", "pump"],
      ["pump", "chain"],
      ["puncture", "pump", "chain"],
      ["chain", "brake", "pump"],
      ["puncture", "pump", "chain", "brake"]
    ];
    let tasks;
    if (bikesDone === 0) tasks = taskTemplates[0];
    else if (bikesDone === 1) tasks = taskTemplates[2];
    else if (bikesDone < 4) tasks = pickRandom([taskTemplates[2], taskTemplates[3]]);
    else tasks = taskTemplates[4];

    return {
      tasks: [...tasks],
      punctureCount: bikesDone >= 3 ? 2 : 1,
      needSandpaper: bikesDone >= 4,
      psiTolerance: Math.max(8, 13 - tier),
      chainHooks: bikesDone >= 2 ? 3 : 2,
      brakeZoneWidth: Math.max(9, 15 - tier),
      bikePool: Data.BIKE_TYPES.map((b) => b.id)
    };
  }

  function spawnNextBike() {
    const spec = state.mode === "campaign" ? state.stageConfig : buildEndlessDifficulty(state.bikesDone);
    const bikeId = spec.bikePool[state.bikesDone % spec.bikePool.length] || pickRandom(spec.bikePool);
    const bike = Data.getBikeById(bikeId);
    const quote = bike.quotes[state.bikesDone % bike.quotes.length];

    state.currentBike = {
      ...bike,
      quote,
      spec
    };
    state.tasks = [...spec.tasks];
    state.taskIndex = 0;

    el.bikeIconBox.innerHTML = makeBikeSvg(bike.color);
    el.ticketBikeName.textContent = bike.name;
    el.ticketTag.textContent = state.mode === "campaign"
      ? `Stage ${state.stageId} · ${state.bikesDone + 1}/${state.bikesTarget}대`
      : `무한 러시 · ${state.bikesDone + 1}번째 손님`;
    el.ticketQuote.textContent = `"${quote}"`;

    initCurrentTask();
    renderTaskPills();
  }

  function renderTaskPills() {
    el.taskPills.innerHTML = "";
    state.tasks.forEach((tId, idx) => {
      const meta = Data.TASK_META[tId];
      const pill = document.createElement("span");
      const status = idx < state.taskIndex ? "done" : idx === state.taskIndex ? "active" : "";
      pill.className = `task-pill ${status}`.trim();
      pill.textContent = `${idx < state.taskIndex ? "✓ " : `${idx + 1}. `}${meta.short}`;
      el.taskPills.appendChild(pill);
    });
  }

  function initCurrentTask() {
    const taskId = state.tasks[state.taskIndex];
    const spec = state.currentBike.spec;
    state.bubbles = [];

    if (taskId === "puncture") {
      const count = spec.punctureCount || 1;
      const punctures = [];
      // Place leaks away from bottom initially so player rotates to find them, yet easily reachable
      const baseAngles = count === 1
        ? [randRange(-2.3, -0.8)]
        : [randRange(-2.5, -1.7), randRange(-0.8, 0.1)];
      baseAngles.forEach((ang, idx) => {
        punctures.push({
          id: idx,
          angle: normAngle(ang),
          scrubbed: !spec.needSandpaper,
          patched: false,
          bubbleCooldown: 0
        });
      });

      state.taskState = {
        type: "puncture",
        tubeAngle: 0,
        needSandpaper: Boolean(spec.needSandpaper),
        punctures,
        wavePhase: 0
      };

      el.stepBadge.textContent = `공정 ${state.taskIndex + 1} · 펑크 패치`;
      el.stepTitle.textContent = spec.needSandpaper
        ? "튜브를 돌려 기포 위치를 찾고, 사포질 후 패치를 붙이세요"
        : "튜브를 돌려 물속 기포가 올라오는 구멍에 패치를 붙이세요";
      el.stepSubhint.textContent = "물통 드래그 또는 ←/→ 회전 · 기포 클릭 또는 Space";
    } else if (taskId === "pump") {
      const bike = state.currentBike;
      const center = Math.round((bike.psiMin + bike.psiMax) / 2);
      const half = Math.max(4, Math.floor((spec.psiTolerance || 12) / 2));
      const targetMin = Math.max(22, center - half);
      const targetMax = Math.min(106, center + half);
      const dangerPsi = Math.min(118, targetMax + 15);
      const pumpGain = center >= 75 ? 11.5 : center >= 55 ? 9.5 : 7.5;

      state.taskState = {
        type: "pump",
        psi: 12,
        displayPsi: 12,
        targetMin,
        targetMax,
        dangerPsi,
        pumpGain,
        handlePos: 0, // 0 = up, 1 = pressed down
        handleVel: 0,
        steadyTimer: 0,
        burstFlash: 0
      };

      el.stepBadge.textContent = `공정 ${state.taskIndex + 1} · 공기압`;
      el.stepTitle.textContent = `적정 공기압(${targetMin}~${targetMax} PSI)에 맞춰 밸브를 잠그세요`;
      el.stepSubhint.textContent = "펌프 클릭·드래그 또는 Space · 빼기 V · 완료 Enter";
    } else if (taskId === "chain") {
      const hooksNeeded = spec.chainHooks || 2;
      const hookAngles = hooksNeeded === 2
        ? [-Math.PI * 0.68, -Math.PI * 0.15]
        : [-Math.PI * 0.78, -Math.PI * 0.42, -Math.PI * 0.04];

      state.taskState = {
        type: "chain",
        phase: "hook", // 'hook' | 'pedal'
        hooksNeeded,
        hooked: 0,
        hookAngles,
        dragPos: null,
        crankAngle: 0,
        targetCrankAngle: 0,
        pedalSpins: 0,
        spinsNeeded: 3
      };

      el.stepBadge.textContent = `공정 ${state.taskIndex + 1} · 체인 걸기`;
      el.stepTitle.textContent = "빠진 체인을 빛나는 기어 이빨에 차례대로 걸어주세요";
      el.stepSubhint.textContent = "체인 드래그·목표 클릭 또는 Space / ↑";
    } else if (taskId === "brake") {
      const width = spec.brakeZoneWidth || 14;
      const targetCenter = Math.round(randRange(34, 68));
      const zoneMin = targetCenter - width / 2;
      const zoneMax = targetCenter + width / 2;
      // Start noticeably loose or tight
      const startLoose = Math.random() < 0.6;
      const startTension = startLoose
        ? clamp(zoneMin - randRange(16, 26), 6, 28)
        : clamp(zoneMax + randRange(14, 24), 72, 94);

      state.taskState = {
        type: "brake",
        tension: Math.round(startTension),
        zoneMin,
        zoneMax,
        rimSpin: 0,
        squeezeAnim: 0,
        stopped: false
      };

      el.stepBadge.textContent = `공정 ${state.taskIndex + 1} · 브레이크`;
      el.stepTitle.textContent = "브레이크 장력을 초록 구간에 맞추고 레버를 테스트하세요";
      el.stepSubhint.textContent = "슬라이더·←/→ 조절 · 레버 클릭 또는 Space/Enter";
    }

    renderBenchControls();
  }

  function renderBenchControls() {
    const ts = state.taskState;
    if (!ts) return;

    if (ts.type === "puncture") {
      el.benchControls.innerHTML = `
        <div class="control-group">
          <button id="ctrl-rot-left" class="ctrl-btn" type="button">
            <span>◀ 왼쪽 돌리기</span><span class="keycap">←</span>
          </button>
          <button id="ctrl-rot-right" class="ctrl-btn" type="button">
            <span>오른쪽 돌리기 ▶</span><span class="keycap">→</span>
          </button>
        </div>
        <div class="control-group right">
          <button id="ctrl-patch-action" class="ctrl-btn primary" type="button">
            <span id="ctrl-patch-label">${ts.needSandpaper ? "사포질 / 패치 붙이기" : "기포 위치 패치 붙이기"}</span>
            <span class="keycap">Space</span>
          </button>
        </div>
      `;
      bindHoldButton("ctrl-rot-left", () => rotateTube(-0.18));
      bindHoldButton("ctrl-rot-right", () => rotateTube(0.18));
      document.getElementById("ctrl-patch-action").addEventListener("click", () => {
        attemptPatchActiveLeak();
      });
    } else if (ts.type === "pump") {
      el.benchControls.innerHTML = `
        <div class="control-group">
          <button id="ctrl-pump" class="ctrl-btn primary" type="button">
            <span>펌프질 (+PSI)</span><span class="keycap">Space</span>
          </button>
          <button id="ctrl-bleed" class="ctrl-btn" type="button">
            <span>공기 빼기 (-5)</span><span class="keycap">V</span>
          </button>
        </div>
        <div class="control-group right">
          <button id="ctrl-lock-valve" class="ctrl-btn confirm" type="button">
            <span>밸브 잠그기 (완료)</span><span class="keycap">Enter</span>
          </button>
        </div>
      `;
      document.getElementById("ctrl-pump").addEventListener("click", doPumpStroke);
      document.getElementById("ctrl-bleed").addEventListener("click", doBleedAir);
      document.getElementById("ctrl-lock-valve").addEventListener("click", () => attemptLockPsi(false));
    } else if (ts.type === "chain") {
      el.benchControls.innerHTML = `
        <div class="control-group">
          <button id="ctrl-chain-action" class="ctrl-btn primary" type="button">
            <span id="ctrl-chain-label">기어에 체인 걸기 (0/${ts.hooksNeeded})</span>
            <span class="keycap">Space</span>
          </button>
        </div>
      `;
      document.getElementById("ctrl-chain-action").addEventListener("click", doChainStepAction);
    } else if (ts.type === "brake") {
      el.benchControls.innerHTML = `
        <div class="control-group">
          <button id="ctrl-brake-minus" class="ctrl-btn" type="button">
            <span>− 풀기</span><span class="keycap">←</span>
          </button>
          <div class="brake-slider-wrap">
            <label for="ctrl-brake-range">장력</label>
            <input id="ctrl-brake-range" type="range" min="0" max="100" step="1" value="${ts.tension}">
          </div>
          <button id="ctrl-brake-plus" class="ctrl-btn" type="button">
            <span>+ 조이기</span><span class="keycap">→</span>
          </button>
        </div>
        <div class="control-group right">
          <button id="ctrl-brake-test" class="ctrl-btn confirm" type="button">
            <span>브레이크 레버 테스트</span><span class="keycap">Space</span>
          </button>
        </div>
      `;
      bindHoldButton("ctrl-brake-minus", () => adjustBrakeTension(-2));
      bindHoldButton("ctrl-brake-plus", () => adjustBrakeTension(2));
      const slider = document.getElementById("ctrl-brake-range");
      slider.addEventListener("input", (e) => {
        if (state.taskState && state.taskState.type === "brake") {
          state.taskState.tension = Number(e.target.value);
        }
      });
      document.getElementById("ctrl-brake-test").addEventListener("click", doBrakeTest);
    }
  }

  function bindHoldButton(id, fn) {
    const btn = document.getElementById(id);
    if (!btn) return;
    let interval = null;
    const start = (e) => {
      e.preventDefault();
      fn();
      interval = setInterval(fn, 65);
    };
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", stop);
    btn.addEventListener("pointerleave", stop);
    btn.addEventListener("pointercancel", stop);
  }

  // ---------- Task Actions ----------
  function addScore(basePoints, label) {
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    const mult = Math.min(3.0, 1 + Math.floor(state.combo / 2) * 0.25);
    const gained = Math.round(basePoints * mult);
    state.score += gained;
    if (label) {
      showToast(`${label} +${gained}`, "good");
    }
    updateHud();
  }

  function applyMistake(msg, penaltySec = 1.5) {
    state.mistakes += 1;
    state.combo = 0;
    state.timeLeft = Math.max(0.5, state.timeLeft - penaltySec);
    showToast(`${msg} (-${penaltySec.toFixed(1)}초)`, "warn");
    updateHud();
  }

  function completeCurrentTask() {
    if (state.transitioning || !state.running) return;
    state.transitioning = true;
    state.taskIndex += 1;
    renderTaskPills();

    setTimeout(() => {
      if (!state.running) return;
      state.transitioning = false;
      if (state.taskIndex < state.tasks.length) {
        initCurrentTask();
        renderTaskPills();
      } else {
        completeCurrentBike();
      }
    }, 320);
  }

  function completeCurrentBike() {
    state.bikesDone += 1;
    save.totalBikesRepaired = (save.totalBikesRepaired || 0) + 1;
    Audio.playBell();
    addScore(320, "자전거 출고 완료! 따르릉!");

    if (state.mode === "endless") {
      const timeBonus = Math.max(9, 16 - Math.floor(state.bikesDone / 3));
      state.timeLeft = Math.min(state.maxTime, state.timeLeft + timeBonus);
      showToast(`${state.bikesDone}연속 출고! +${timeBonus}초`, "good");
      if (state.score > (save.endlessBestScore || 0)) {
        save.endlessBestScore = state.score;
      }
      if (state.bikesDone > (save.endlessBestStreak || 0)) {
        save.endlessBestStreak = state.bikesDone;
      }
      Data.persistSave(save);
      spawnNextBike();
      updateHud();
      return;
    }

    // Campaign mode
    Data.persistSave(save);
    if (state.bikesDone >= state.bikesTarget) {
      finishCampaignStage(true);
    } else {
      spawnNextBike();
      updateHud();
    }
  }

  // --- 1. Puncture Mechanics ---
  function getTubeGeom() {
    return { cx: 450, cy: 205, r: 140, waterY: 238 };
  }

  function getPuncturePos(p, tubeAngle) {
    const g = getTubeGeom();
    const a = p.angle + tubeAngle;
    return {
      x: g.cx + Math.cos(a) * g.r,
      y: g.cy + Math.sin(a) * g.r,
      submerged: Math.sin(a) > 0.28
    };
  }

  function rotateTube(delta) {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "puncture") return;
    ts.tubeAngle = normAngle(ts.tubeAngle + delta);
  }

  function hitPuncture(p) {
    const ts = state.taskState;
    const pos = getPuncturePos(p, ts.tubeAngle);
    if (!p.scrubbed) {
      p.scrubbed = true;
      Audio.playScrub();
      spawnParticles(pos.x, pos.y, "#C6BEB0", 10);
      showToast("사포질 완료! 한 번 더 눌러 패치 붙이기", "good");
      updatePunctureButtonLabel();
      return;
    }
    p.patched = true;
    Audio.playPatch();
    spawnParticles(pos.x, pos.y, "#D9531E", 16);
    addScore(180, "펑크 완벽 밀봉!");
    updatePunctureButtonLabel();

    if (ts.punctures.every((item) => item.patched)) {
      completeCurrentTask();
    }
  }

  function attemptPatchActiveLeak() {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "puncture") return;

    const submergedLeaks = ts.punctures
      .filter((p) => !p.patched)
      .map((p) => ({ p, pos: getPuncturePos(p, ts.tubeAngle) }))
      .filter((item) => item.pos.submerged);

    if (submergedLeaks.length === 0) {
      Audio.playClick();
      applyMistake("물속에서 기포가 올라오는 위치를 먼저 찾으세요!", 1.0);
      return;
    }

    // Pick leak closest to bottom center
    submergedLeaks.sort((a, b) => Math.abs(a.pos.x - 450) - Math.abs(b.pos.x - 450));
    hitPuncture(submergedLeaks[0].p);
  }

  function updatePunctureButtonLabel() {
    const label = document.getElementById("ctrl-patch-label");
    const ts = state.taskState;
    if (!label || !ts || ts.type !== "puncture") return;
    const active = ts.punctures.find((p) => !p.patched && getPuncturePos(p, ts.tubeAngle).submerged);
    if (active && !active.scrubbed) {
      label.textContent = "1단계: 사포로 문지르기";
    } else if (active) {
      label.textContent = "2단계: 패치 꾹 붙이기";
    } else {
      label.textContent = ts.needSandpaper ? "사포질 / 패치 붙이기" : "기포 위치 패치 붙이기";
    }
  }

  // --- 2. Pump Mechanics ---
  function doPumpStroke() {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "pump") return;

    Audio.playPump();
    ts.handlePos = 1;
    ts.steadyTimer = 0;
    ts.psi = Math.min(125, ts.psi + ts.pumpGain + randRange(-1.1, 1.4));
    spawnParticles(755, 190, "#1F6E5C", 6);

    if (ts.psi >= ts.dangerPsi) {
      Audio.playBurst();
      ts.burstFlash = 0.6;
      ts.psi = 16;
      ts.displayPsi = 16;
      spawnParticles(240, 235, "#D9531E", 24);
      applyMistake("과압으로 튜브가 터졌습니다! 다시 펌프질하세요", 3.0);
    }
  }

  function doBleedAir() {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "pump") return;

    Audio.playHiss();
    ts.psi = Math.max(8, ts.psi - 5);
    ts.steadyTimer = 0;
    spawnParticles(500, 355, "#8AB8C9", 8);
  }

  function attemptLockPsi(isAuto = false) {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "pump") return;

    const val = Math.round(ts.psi);
    if (val >= ts.targetMin && val <= ts.targetMax) {
      Audio.playPatch();
      spawnParticles(500, 230, "#1F6E5C", 18);
      addScore(isAuto ? 200 : 250, isAuto ? "적정 공기압 완료!" : "칼맞춤 밸브 잠금!");
      completeCurrentTask();
    } else if (val < ts.targetMin) {
      Audio.playClick();
      applyMistake(`공기압 부족 (${val} PSI) — 조금 더 펌프질하세요`, 1.0);
    } else {
      Audio.playHiss();
      applyMistake(`공기압 과다 (${val} PSI) — 공기를 조금 빼세요`, 1.0);
    }
  }

  // --- 3. Chain Mechanics ---
  function getChainGeom() {
    return {
      rearX: 255,
      rearY: 228,
      rearR: 50,
      frontX: 600,
      frontY: 228,
      frontR: 96
    };
  }

  function getChainAnchorPos(idx) {
    const ts = state.taskState;
    const g = getChainGeom();
    const ang = ts.hookAngles[idx];
    return {
      x: g.frontX + Math.cos(ang) * (g.frontR + 4),
      y: g.frontY + Math.sin(ang) * (g.frontR + 4)
    };
  }

  function doChainStepAction() {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "chain") return;

    if (ts.phase === "hook") {
      const targetPos = getChainAnchorPos(ts.hooked);
      ts.hooked += 1;
      Audio.playChainClack();
      spawnParticles(targetPos.x, targetPos.y, "#D9531E", 14);

      if (ts.hooked >= ts.hooksNeeded) {
        ts.phase = "pedal";
        el.stepTitle.textContent = "이제 페달을 3번 돌려 체인을 완전히 안착시키세요";
        el.stepSubhint.textContent = "크랭크 클릭 또는 Space / Enter 연타";
        showToast("체인 장착! 페달을 돌려 확인하세요", "good");
      } else {
        showToast(`기어 이빨 ${ts.hooked}/${ts.hooksNeeded} 걸림!`, "good");
      }
      updateChainButtonLabel();
    } else {
      ts.pedalSpins += 1;
      ts.targetCrankAngle += (Math.PI * 2) / 3;
      Audio.playRatchet();
      const g = getChainGeom();
      spawnParticles(g.frontX, g.frontY, "#1F6E5C", 10);
      updateChainButtonLabel();

      if (ts.pedalSpins >= ts.spinsNeeded) {
        addScore(240, "체인 완벽 안착! 철컥!");
        completeCurrentTask();
      }
    }
  }

  function updateChainButtonLabel() {
    const label = document.getElementById("ctrl-chain-label");
    const btn = document.getElementById("ctrl-chain-action");
    const ts = state.taskState;
    if (!label || !btn || !ts || ts.type !== "chain") return;
    if (ts.phase === "hook") {
      label.textContent = `기어에 체인 걸기 (${ts.hooked}/${ts.hooksNeeded})`;
      btn.className = "ctrl-btn primary";
    } else {
      label.textContent = `페달 돌려 안착 (${ts.pedalSpins}/${ts.spinsNeeded})`;
      btn.className = "ctrl-btn confirm";
    }
  }

  // --- 4. Brake Mechanics ---
  function adjustBrakeTension(delta) {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "brake") return;
    ts.tension = clamp(ts.tension + delta, 0, 100);
    const slider = document.getElementById("ctrl-brake-range");
    if (slider) slider.value = String(ts.tension);
  }

  function doBrakeTest() {
    if (!state.running || state.transitioning) return;
    const ts = state.taskState;
    if (!ts || ts.type !== "brake") return;

    ts.squeezeAnim = 1;
    if (ts.tension >= ts.zoneMin && ts.tension <= ts.zoneMax) {
      ts.stopped = true;
      Audio.playBrakeTest(true);
      spawnParticles(450, 235, "#1F6E5C", 18);
      addScore(240, "제동력 칼세팅 완료!");
      completeCurrentTask();
    } else if (ts.tension < ts.zoneMin) {
      Audio.playBrakeTest(false);
      applyMistake("너무 헐거워요! 장력을 더 조이세요 (+)", 1.5);
    } else {
      Audio.playBrakeTest(false);
      applyMistake("패드가 림에 스쳐요! 장력을 조금 푸세요 (−)", 1.5);
    }
  }

  // ---------- Stage / Endless End ----------
  function finishCampaignStage(cleared) {
    state.running = false;
    const cfg = state.stageConfig;
    const timeBonus = cleared ? Math.round(state.timeLeft * 25) : 0;
    const finalScore = state.score + timeBonus;

    let stars = 0;
    if (cleared) {
      stars = 1;
      if (finalScore >= cfg.starThresholds[1]) stars = 2;
      if (finalScore >= cfg.starThresholds[2]) stars = 3;

      const prevStars = Number(save.stageStars[cfg.id] || 0);
      if (stars > prevStars) save.stageStars[cfg.id] = stars;
      const prevBest = Number(save.stageBestScores[cfg.id] || 0);
      if (finalScore > prevBest) save.stageBestScores[cfg.id] = finalScore;
      if (cfg.id < Data.STAGES.length && (save.unlockedStage || 1) <= cfg.id) {
        save.unlockedStage = cfg.id + 1;
      }
      Data.persistSave(save);
      Audio.playStageClear();
    } else {
      Audio.playFail();
    }

    el.resultKicker.textContent = cleared ? `STAGE ${cfg.id} CLEAR` : `STAGE ${cfg.id} TIME OVER`;
    el.resultKicker.classList.toggle("fail", !cleared);
    el.resultTitle.textContent = cleared ? `${cfg.name} 클리어` : "영업 마감 시간 초과";
    el.resultStars.innerHTML = [1, 2, 3]
      .map((n) => `<span class="${n <= stars ? "star-on" : "star-off"}">★</span>`)
      .join("");
    el.resultMessage.textContent = cleared
      ? (stars === 3
        ? "완벽한 손놀림! 동네 단골들 사이에 소문이 자자합니다."
        : "모든 손님의 자전거를 안전하게 출고했습니다.")
      : "시간이 조금 모자랐습니다. 바로 재도전해 보세요.";

    el.resultMetrics.innerHTML = `
      <div class="metric-box"><span class="metric-k">최종 점수</span><span class="metric-v">${finalScore.toLocaleString("ko-KR")}점</span></div>
      <div class="metric-box"><span class="metric-k">남은 시간 보너스</span><span class="metric-v">+${timeBonus.toLocaleString("ko-KR")}점</span></div>
      <div class="metric-box"><span class="metric-k">출고 대수</span><span class="metric-v">${state.bikesDone} / ${state.bikesTarget}대</span></div>
      <div class="metric-box"><span class="metric-k">최대 콤보 / 실수</span><span class="metric-v">${state.maxCombo}콤보 · ${state.mistakes}회</span></div>
    `;

    const hasNext = cleared && cfg.id < Data.STAGES.length;
    el.btnResultPrimary.classList.toggle("hidden", !hasNext);
    el.btnResultPrimary.textContent = hasNext ? `다음 Stage ${cfg.id + 1}` : "다음 스테이지";
    el.btnResultPrimary.onclick = () => {
      Audio.playClick();
      startCampaignStage(cfg.id + 1);
    };
    el.btnResultRetry.onclick = () => {
      Audio.playClick();
      startCampaignStage(cfg.id);
    };

    el.modalResult.classList.remove("hidden");
  }

  function finishEndlessRun() {
    state.running = false;
    Audio.playFail();

    let isNewRecord = false;
    if (state.score > (save.endlessBestScore || 0)) {
      save.endlessBestScore = state.score;
      isNewRecord = true;
    }
    if (state.bikesDone > (save.endlessBestStreak || 0)) {
      save.endlessBestStreak = state.bikesDone;
      isNewRecord = true;
    }
    Data.persistSave(save);

    el.resultKicker.textContent = isNewRecord ? "ENDLESS NEW RECORD" : "ENDLESS MODE FINISH";
    el.resultKicker.classList.remove("fail");
    el.resultTitle.textContent = isNewRecord ? "무한 러시 신기록 달성" : "오늘의 무한 영업 종료";
    el.resultStars.innerHTML = `<span class="star-on">${state.bikesDone}대 연속 수리</span>`;
    el.resultMessage.textContent = "자동 저장되었습니다. 명의 인증서 PNG로 기록을 남길 수 있습니다.";

    el.resultMetrics.innerHTML = `
      <div class="metric-box"><span class="metric-k">이번 점수</span><span class="metric-v">${state.score.toLocaleString("ko-KR")}점</span></div>
      <div class="metric-box"><span class="metric-k">역대 최고 점수</span><span class="metric-v">${save.endlessBestScore.toLocaleString("ko-KR")}점</span></div>
      <div class="metric-box"><span class="metric-k">연속 수리</span><span class="metric-v">${state.bikesDone}대</span></div>
      <div class="metric-box"><span class="metric-k">최대 연속 기록</span><span class="metric-v">${save.endlessBestStreak}대</span></div>
    `;

    el.btnResultPrimary.classList.add("hidden");
    el.btnResultRetry.onclick = () => {
      Audio.playClick();
      startEndlessMode();
    };
    el.modalResult.classList.remove("hidden");
  }

  // ---------- HUD ----------
  function updateHud() {
    el.hudQueue.textContent = state.mode === "campaign"
      ? `${Math.min(state.bikesDone + 1, state.bikesTarget)}/${state.bikesTarget}`
      : `${state.bikesDone}대 완료`;
    el.hudTimer.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    el.hudScore.textContent = state.score.toLocaleString("ko-KR");

    const ratio = clamp(state.timeLeft / state.maxTime, 0, 1);
    el.timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;

    const isDanger = state.timeLeft <= 10;
    const isWarn = !isDanger && state.timeLeft <= 20;
    el.timerFill.classList.toggle("warning", isWarn);
    el.timerFill.classList.toggle("danger", isDanger);
    el.hudTimerPill.classList.toggle("warning", isWarn);
    el.hudTimerPill.classList.toggle("danger", isDanger);

    const mult = Math.min(3.0, 1 + Math.floor(state.combo / 2) * 0.25);
    if (state.combo >= 2) {
      el.hudComboPill.classList.remove("hidden");
      el.hudCombo.textContent = `x${mult.toFixed(2)}`;
    } else {
      el.hudComboPill.classList.add("hidden");
    }
  }

  // ---------- Main Update & Render Loop ----------
  function ensureLoop() {
    if (state.rafId) return;
    state.lastFrameTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - state.lastFrameTs) / 1000);
      state.lastFrameTs = now;

      if (state.view === "game") {
        updateGame(dt);
        renderBench();
      }

      if (state.view === "game") {
        state.rafId = requestAnimationFrame(tick);
      } else {
        state.rafId = null;
      }
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function updateGame(dt) {
    if (state.running && !state.paused && !state.transitioning) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHud();
        if (state.mode === "campaign") finishCampaignStage(false);
        else finishEndlessRun();
        return;
      }
      updateHud();

      // Continuous keyboard input
      const ts = state.taskState;
      if (ts && ts.type === "puncture") {
        if (state.keysHeld.has("ArrowLeft") || state.keysHeld.has("KeyA")) rotateTube(-2.1 * dt);
        if (state.keysHeld.has("ArrowRight") || state.keysHeld.has("KeyD")) rotateTube(2.1 * dt);
      } else if (ts && ts.type === "brake") {
        if (state.keysHeld.has("ArrowLeft") || state.keysHeld.has("KeyA")) adjustBrakeTension(-34 * dt);
        if (state.keysHeld.has("ArrowRight") || state.keysHeld.has("KeyD")) adjustBrakeTension(34 * dt);
      }
    }

    // Update task animations
    const ts = state.taskState;
    if (ts) {
      if (ts.type === "puncture") {
        ts.wavePhase += dt * 3.2;
        ts.punctures.forEach((p) => {
          if (p.patched) return;
          const pos = getPuncturePos(p, ts.tubeAngle);
          if (pos.submerged) {
            p.bubbleCooldown -= dt;
            if (p.bubbleCooldown <= 0) {
              p.bubbleCooldown = 0.09 + Math.random() * 0.07;
              state.bubbles.push({
                x: pos.x + randRange(-5, 5),
                y: pos.y - 4,
                vy: -68 - Math.random() * 48,
                r: 3 + Math.random() * 4.5,
                wobble: Math.random() * Math.PI * 2
              });
              if (state.running) Audio.playBubble();
            }
          }
        });
        updatePunctureButtonLabel();
      } else if (ts.type === "pump") {
        ts.displayPsi += (ts.psi - ts.displayPsi) * Math.min(1, dt * 14);
        if (ts.handlePos > 0) {
          ts.handlePos = Math.max(0, ts.handlePos - dt * 4.5);
        }
        if (ts.burstFlash > 0) ts.burstFlash = Math.max(0, ts.burstFlash - dt);

        const inZone = ts.psi >= ts.targetMin && ts.psi <= ts.targetMax;
        if (inZone && state.running && !state.transitioning) {
          ts.steadyTimer += dt;
          if (ts.steadyTimer >= 1.25) {
            attemptLockPsi(true);
          }
        } else {
          ts.steadyTimer = 0;
        }
      } else if (ts.type === "chain") {
        ts.crankAngle += (ts.targetCrankAngle - ts.crankAngle) * Math.min(1, dt * 12);
      } else if (ts.type === "brake") {
        if (!ts.stopped) {
          const rubFactor = ts.tension > ts.zoneMax ? 0.35 : 1;
          ts.rimSpin = (ts.rimSpin + dt * 260 * rubFactor) % 48;
        }
        if (ts.squeezeAnim > 0) {
          ts.squeezeAnim = Math.max(0, ts.squeezeAnim - dt * 3.2);
        }
      }
    }

    // Update bubbles
    for (let i = state.bubbles.length - 1; i >= 0; i--) {
      const b = state.bubbles[i];
      b.y += b.vy * dt;
      b.wobble += dt * 7;
      b.x += Math.sin(b.wobble) * 16 * dt;
      if (b.y < 238) {
        state.bubbles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  // ---------- Canvas Rendering ----------
  function renderBench() {
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle workbench mat surface
    ctx.fillStyle = "#EAE4D7";
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Workshop ruler markings along bottom edge
    ctx.fillStyle = "rgba(29, 36, 43, 0.08)";
    ctx.fillRect(0, LOGICAL_H - 22, LOGICAL_W, 22);
    ctx.strokeStyle = "rgba(29, 36, 43, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 20; x < LOGICAL_W; x += 20) {
      const h = x % 100 === 0 ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(x, LOGICAL_H - 22);
      ctx.lineTo(x, LOGICAL_H - 22 + h);
      ctx.stroke();
    }

    const ts = state.taskState;
    if (ts) {
      if (ts.type === "puncture") renderPunctureBench(ts);
      else if (ts.type === "pump") renderPumpBench(ts);
      else if (ts.type === "chain") renderChainBench(ts);
      else if (ts.type === "brake") renderBrakeBench(ts);
    }

    // Particles on top
    state.particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function renderPunctureBench(ts) {
    const g = getTubeGeom();
    const tubX = 140;
    const tubY = 230;
    const tubW = 620;
    const tubH = 190;

    // Back rim of stainless water tub
    ctx.fillStyle = "#B7C1C9";
    ctx.strokeStyle = "#48545E";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tubX, tubY, tubW, tubH, 20);
    ctx.fill();
    ctx.stroke();

    // Inner tub depth
    ctx.fillStyle = "#D4EEF6";
    ctx.beginPath();
    ctx.roundRect(tubX + 10, tubY + 10, tubW - 20, tubH - 20, 14);
    ctx.fill();

    // Rubber inner tube
    ctx.save();
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
    ctx.strokeStyle = "#242A30";
    ctx.lineWidth = 32;
    ctx.stroke();

    // Tube highlight stripe + rotation ticks
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 28]);
    ctx.lineDashOffset = -ts.tubeAngle * g.r;
    ctx.stroke();
    ctx.setLineDash([]);

    // Valve stem on tube (rotates with tube)
    const vAng = ts.tubeAngle - Math.PI / 2;
    const vx1 = g.cx + Math.cos(vAng) * (g.r - 16);
    const vy1 = g.cy + Math.sin(vAng) * (g.r - 16);
    const vx2 = g.cx + Math.cos(vAng) * (g.r - 36);
    const vy2 = g.cy + Math.sin(vAng) * (g.r - 36);
    ctx.strokeStyle = "#B98A32";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(vx1, vy1);
    ctx.lineTo(vx2, vy2);
    ctx.stroke();
    ctx.restore();

    // Draw punctures / patches on tube
    ts.punctures.forEach((p) => {
      const pos = getPuncturePos(p, ts.tubeAngle);
      const a = p.angle + ts.tubeAngle;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(a + Math.PI / 2);

      if (p.patched) {
        // Classic orange-edged black bike patch
        ctx.fillStyle = "#D9531E";
        ctx.beginPath();
        ctx.roundRect(-18, -11, 36, 22, 6);
        ctx.fill();
        ctx.fillStyle = "#2B323A";
        ctx.beginPath();
        ctx.roundRect(-12, -7, 24, 14, 3);
        ctx.fill();
      } else if (pos.submerged) {
        if (p.scrubbed && ts.needSandpaper) {
          // Chalky roughened rubber spot
          ctx.fillStyle = "rgba(220, 214, 200, 0.75)";
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Tiny leak pinhole
        ctx.fillStyle = "#FF6B4A";
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Interactive pulse target ring
        const pulse = 18 + Math.sin(ts.wavePhase * 2.5) * 4;
        ctx.strokeStyle = p.scrubbed ? "#D9531E" : "#E09B1B";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Translucent water overlay over bottom of tube
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tubX + 10, tubY + 12, tubW - 20, tubH - 22, 12);
    ctx.clip();

    ctx.fillStyle = "rgba(28, 133, 168, 0.34)";
    ctx.beginPath();
    ctx.moveTo(tubX, g.waterY);
    for (let x = tubX; x <= tubX + tubW; x += 24) {
      const y = g.waterY + Math.sin(x * 0.03 + ts.wavePhase) * 3.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(tubX + tubW, tubY + tubH);
    ctx.lineTo(tubX, tubY + tubH);
    ctx.closePath();
    ctx.fill();

    // Waterline specular stroke
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = tubX + 10; x <= tubX + tubW - 10; x += 24) {
      const y = g.waterY + Math.sin(x * 0.03 + ts.wavePhase) * 3.5;
      if (x === tubX + 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Rising bubbles
    state.bubbles.forEach((b) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.strokeStyle = "#166E8C";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    // Remaining punctures status card
    const remain = ts.punctures.filter((p) => !p.patched).length;
    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = "rgba(29, 36, 43, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 20, 210, 62, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#525D68";
    ctx.font = "700 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("남은 펑크 구멍", 40, 44);
    ctx.fillStyle = "#1D242B";
    ctx.font = "800 20px sans-serif";
    ctx.fillText(`${remain}곳 / 총 ${ts.punctures.length}곳`, 40, 68);

    // Hint card right
    if (ts.needSandpaper) {
      ctx.fillStyle = "#FFF4E3";
      ctx.strokeStyle = "rgba(201, 130, 18, 0.35)";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_W - 246, 20, 222, 62, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9C6108";
      ctx.font = "700 13px sans-serif";
      ctx.fillText("고급 튜브 정비 모드", LOGICAL_W - 230, 44);
      ctx.fillStyle = "#1D242B";
      ctx.font = "600 13px sans-serif";
      ctx.fillText("기포 1회 사포질 → 2회 패치", LOGICAL_W - 230, 66);
    }
  }

  function renderPumpBench(ts) {
    // Burst flash overlay
    if (ts.burstFlash > 0) {
      ctx.fillStyle = `rgba(197, 48, 48, ${ts.burstFlash * 0.25})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    // 1. Left: Live Inflating Tire Wheel
    const wx = 205;
    const wy = 232;
    const firmness = clamp((ts.displayPsi - 10) / (ts.targetMax - 10), 0, 1.25);
    const rx = 104 + Math.min(1, firmness) * 14;
    const ry = 86 + Math.min(1, firmness) * 32; // visibly plumps from flat oval to firm circle

    // Shadow
    ctx.fillStyle = "rgba(29, 36, 43, 0.1)";
    ctx.beginPath();
    ctx.ellipse(wx, wy + ry + 14, rx * 0.78, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tire outer
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(wx, wy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#22282F";
    ctx.lineWidth = 24;
    ctx.stroke();

    // Rim
    ctx.beginPath();
    ctx.ellipse(wx, wy, rx - 14, ry - 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#9AA6B2";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = "rgba(72, 84, 94, 0.5)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * (rx - 16), wy + Math.sin(a) * (ry - 16));
      ctx.stroke();
    }
    ctx.fillStyle = state.currentBike ? state.currentBike.color : "#1F6E5C";
    ctx.beginPath();
    ctx.arc(wx, wy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#525D68";
    ctx.font = "700 13px sans-serif";
    ctx.fillText(firmness < 0.45 ? "말랑한 상태" : firmness <= 1.05 ? "탄탄한 타이어" : "과압 주의!", wx, 390);

    // Air hose connecting pump to gauge to wheel
    ctx.strokeStyle = "#353D46";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(735, 382);
    ctx.quadraticCurveTo(605, 428, 500, 365);
    ctx.quadraticCurveTo(370, 420, wx + 22, wy + ry - 8);
    ctx.stroke();

    // 2. Center: Large Analog PSI Dial Gauge
    const gx = 495;
    const gy = 225;
    const gr = 128;

    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = "#2E3740";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const startA = Math.PI * 0.78;
    const endA = Math.PI * 2.22;
    const psiToAngle = (val) => startA + (clamp(val, 0, 120) / 120) * (endA - startA);

    // Base track arc
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 22, startA, endA);
    ctx.strokeStyle = "#DED8CA";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.stroke();

    // Green target zone arc
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 22, psiToAngle(ts.targetMin), psiToAngle(ts.targetMax));
    ctx.strokeStyle = "#1F6E5C";
    ctx.lineWidth = 18;
    ctx.lineCap = "butt";
    ctx.stroke();

    // Red danger arc
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 22, psiToAngle(ts.dangerPsi), endA);
    ctx.strokeStyle = "#C53030";
    ctx.lineWidth = 16;
    ctx.stroke();

    // Gauge tick numbers
    ctx.fillStyle = "#525D68";
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let v = 0; v <= 120; v += 20) {
      const a = psiToAngle(v);
      ctx.fillText(String(v), gx + Math.cos(a) * (gr - 45), gy + Math.sin(a) * (gr - 45));
    }

    // Auto-lock progress ring if in green zone
    const inZone = ts.psi >= ts.targetMin && ts.psi <= ts.targetMax;
    if (inZone && ts.steadyTimer > 0) {
      const prog = clamp(ts.steadyTimer / 1.25, 0, 1);
      ctx.beginPath();
      ctx.arc(gx, gy, gr + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.strokeStyle = "#1F6E5C";
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Needle
    const needleA = psiToAngle(ts.displayPsi);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(needleA);
    ctx.strokeStyle = "#D9531E";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(gr - 30, 0);
    ctx.stroke();
    ctx.fillStyle = "#1D242B";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Numeric PSI readout inside dial
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = inZone ? "#1F6E5C" : ts.psi > ts.targetMax ? "#C53030" : "#1D242B";
    ctx.font = "800 32px monospace";
    ctx.fillText(`${Math.round(ts.displayPsi)}`, gx, gy + 54);
    ctx.fillStyle = "#525D68";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("PSI", gx, gy + 72);

    // Target Pill above gauge
    ctx.fillStyle = inZone ? "#E3F2EE" : "#FAF8F3";
    ctx.strokeStyle = inZone ? "#1F6E5C" : "rgba(29, 36, 43, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx - 110, 26, 220, 40, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = inZone ? "#1F6E5C" : "#1D242B";
    ctx.font = "800 15px sans-serif";
    ctx.fillText(inZone ? "적정 구간! 잠그기(Enter)" : `목표: ${ts.targetMin} ~ ${ts.targetMax} PSI`, gx, 51);

    // 3. Right: Tactile Floor Pump
    const px = 760;
    const baseY = 390;
    const handleY = 92 + ts.handlePos * 120;

    // Pump base footplate
    ctx.fillStyle = "#2E3740";
    ctx.beginPath();
    ctx.roundRect(px - 62, baseY - 12, 124, 18, 6);
    ctx.fill();

    // Piston rod
    ctx.fillStyle = "#B8C2CC";
    ctx.fillRect(px - 7, handleY + 14, 14, 210);

    // Pump cylinder body
    ctx.fillStyle = "#D9531E";
    ctx.strokeStyle = "#8C2E0B";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px - 22, 200, 44, 182, 8);
    ctx.fill();
    ctx.stroke();

    // T-Handle
    ctx.fillStyle = "#1D242B";
    ctx.beginPath();
    ctx.roundRect(px - 68, handleY, 136, 22, 10);
    ctx.fill();
    ctx.fillStyle = "#4D5863";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("클릭 / 드래그 펌프질", px, handleY - 12);
  }

  function renderChainBench(ts) {
    const g = getChainGeom();

    // Frame stay bars
    ctx.strokeStyle = state.currentBike ? state.currentBike.color : "#1F6E5C";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(g.rearX, g.rearY);
    ctx.lineTo(g.frontX, g.frontY);
    ctx.moveTo(g.rearX, g.rearY);
    ctx.lineTo(420, 74);
    ctx.moveTo(g.frontX, g.frontY);
    ctx.lineTo(495, 74);
    ctx.stroke();

    // Helper: toothed sprocket
    function drawGear(cx, cy, r, teeth, rot, fill) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#2B323A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (Math.PI * 2 * i) / (teeth * 2);
        const rad = i % 2 === 0 ? r + 7 : r - 2;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner cutouts
      ctx.fillStyle = "#EAE4D7";
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r * 0.56), Math.sin(a) * (r * 0.56), r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = "#2E3740";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawGear(g.rearX, g.rearY, g.rearR, 12, ts.crankAngle * 1.8, "#8A95A0");
    drawGear(g.frontX, g.frontY, g.frontR, 20, ts.crankAngle, "#B4BDC6");

    // Chain rendering
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (ts.phase === "pedal") {
      // Properly seated taut chain!
      ctx.strokeStyle = "#252B31";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(g.rearX, g.rearY - g.rearR - 2);
      ctx.lineTo(g.frontX, g.frontY - g.frontR - 2);
      ctx.arc(g.frontX, g.frontY, g.frontR + 2, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(g.rearX, g.rearY + g.rearR + 2);
      ctx.arc(g.rearX, g.rearY, g.rearR + 2, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.stroke();

      ctx.strokeStyle = "#C6CED6";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -ts.crankAngle * g.frontR;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Partially hooked / sagging derailed chain
      const pts = [{ x: g.rearX, y: g.rearY - g.rearR - 2 }];
      for (let i = 0; i < ts.hooked; i++) {
        pts.push(getChainAnchorPos(i));
      }
      const handlePoint = ts.dragPos || {
        x: g.frontX - 24 + ts.hooked * 42,
        y: g.frontY + g.frontR + 48 - ts.hooked * 28
      };
      pts.push(handlePoint);
      pts.push({ x: g.frontX - 10, y: g.frontY + g.frontR + 26 });
      pts.push({ x: g.rearX, y: g.rearY + g.rearR + 2 });

      ctx.strokeStyle = "#252B31";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = "#A9B3BD";
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw draggable chain master link handle
      ctx.fillStyle = "#D9531E";
      ctx.strokeStyle = "#FAF8F3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(handlePoint.x, handlePoint.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("체인", handlePoint.x, handlePoint.y);
      ctx.textBaseline = "alphabetic";

      // Draw sprocket tooth anchor targets
      for (let i = 0; i < ts.hooksNeeded; i++) {
        const ap = getChainAnchorPos(i);
        const done = i < ts.hooked;
        const isNext = i === ts.hooked;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, isNext ? 22 : 15, 0, Math.PI * 2);
        ctx.fillStyle = done ? "#1F6E5C" : isNext ? "rgba(217, 83, 30, 0.22)" : "rgba(29, 36, 43, 0.08)";
        ctx.fill();
        ctx.strokeStyle = done ? "#1F6E5C" : isNext ? "#D9531E" : "#525D68";
        ctx.lineWidth = isNext ? 3.5 : 2;
        ctx.stroke();

        ctx.fillStyle = done ? "#FFFFFF" : "#1D242B";
        ctx.font = "800 14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(done ? "✓" : String(i + 1), ap.x, ap.y);
        ctx.textBaseline = "alphabetic";
      }
    }
    ctx.restore();

    // Crank arm & Pedal
    const pedalX = g.frontX + Math.cos(ts.crankAngle + 0.4) * 116;
    const pedalY = g.frontY + Math.sin(ts.crankAngle + 0.4) * 116;
    ctx.strokeStyle = "#3A444F";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(g.frontX, g.frontY);
    ctx.lineTo(pedalX, pedalY);
    ctx.stroke();

    ctx.fillStyle = ts.phase === "pedal" ? "#D9531E" : "#1D242B";
    ctx.strokeStyle = "#FAF8F3";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(pedalX - 24, pedalY - 12, 48, 24, 6);
    ctx.fill();
    ctx.stroke();

    // Status Banner top-left
    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = "rgba(29, 36, 43, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 20, 260, 62, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#525D68";
    ctx.font = "700 13px sans-serif";
    ctx.fillText(ts.phase === "hook" ? "1단계: 기어 이빨 걸기" : "2단계: 페달 회전 확인", 40, 44);
    ctx.fillStyle = ts.phase === "pedal" ? "#1F6E5C" : "#1D242B";
    ctx.font = "800 19px sans-serif";
    ctx.fillText(
      ts.phase === "hook"
        ? `${ts.hooked} / ${ts.hooksNeeded} 포인트 장착`
        : `${ts.pedalSpins} / ${ts.spinsNeeded} 회전 완료`,
      40,
      68
    );
  }

  function renderBrakeBench(ts) {
    const cx = 450;

    // 1. Top Precision Tension Bar
    const barX = 180;
    const barY = 58;
    const barW = 540;
    const barH = 26;

    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = "rgba(29, 36, 43, 0.24)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 13);
    ctx.fill();
    ctx.stroke();

    // Green target zone
    const z1 = barX + (ts.zoneMin / 100) * barW;
    const z2 = barX + (ts.zoneMax / 100) * barW;
    ctx.fillStyle = "#1F6E5C";
    ctx.beginPath();
    ctx.roundRect(z1, barY + 3, z2 - z1, barH - 6, 8);
    ctx.fill();

    // Too tight red warning tail
    ctx.fillStyle = "rgba(197, 48, 48, 0.25)";
    ctx.beginPath();
    ctx.roundRect(z2 + 2, barY + 3, barX + barW - z2 - 5, barH - 6, 6);
    ctx.fill();

    // Tension marker knob
    const knobX = barX + (ts.tension / 100) * barW;
    const inZone = ts.tension >= ts.zoneMin && ts.tension <= ts.zoneMax;
    ctx.fillStyle = inZone ? "#1F6E5C" : "#D9531E";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(knobX, barY + barH / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#525D68";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("헐거움 (제동 약함)", barX, barY - 10);
    ctx.textAlign = "center";
    ctx.fillStyle = "#1F6E5C";
    ctx.fillText("적정 유격 (1.5~2.0mm)", (z1 + z2) / 2, barY - 10);
    ctx.textAlign = "right";
    ctx.fillStyle = "#C53030";
    ctx.fillText("과장력 (림 마찰)", barX + barW, barY - 10);

    // 2. Center Spinning Tire & Aluminum Rim
    const rimW = 76;
    ctx.fillStyle = "#262C33";
    ctx.fillRect(cx - rimW / 2 - 14, 128, rimW + 28, 300);

    // Tire tread animation
    ctx.fillStyle = "#3B444E";
    for (let y = 128 + (ts.rimSpin % 32) - 32; y < 428; y += 32) {
      ctx.fillRect(cx - rimW / 2 - 10, y, rimW + 20, 12);
    }

    // Metallic braking track (rim sides)
    ctx.fillStyle = "#CFD6DE";
    ctx.fillRect(cx - rimW / 2, 128, 12, 300);
    ctx.fillRect(cx + rimW / 2 - 12, 128, 12, 300);

    // 3. Caliper Arms & Brake Pads
    // Gap shrinks as tension rises; squeezeAnim pulls pads in
    const baseGap = clamp((100 - ts.tension) * 0.56 - 10, 0, 44);
    const padGap = Math.max(0, baseGap - ts.squeezeAnim * 18);

    // Pivot crown
    ctx.fillStyle = "#48545E";
    ctx.beginPath();
    ctx.roundRect(cx - 40, 114, 80, 26, 8);
    ctx.fill();

    // Left & Right Caliper Arms
    ctx.strokeStyle = "#6C7884";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 24, 127);
    ctx.quadraticCurveTo(cx - 124, 175, cx - rimW / 2 - 20 - padGap, 274);
    ctx.moveTo(cx + 24, 127);
    ctx.quadraticCurveTo(cx + 124, 175, cx + rimW / 2 + 20 + padGap, 274);
    ctx.stroke();

    // Left & Right Rubber Brake Pads
    const padColor = ts.tension > ts.zoneMax ? "#C53030" : inZone ? "#1F6E5C" : "#1D242B";
    ctx.fillStyle = padColor;
    ctx.beginPath();
    ctx.roundRect(cx - rimW / 2 - 22 - padGap, 248, 22, 54, 5);
    ctx.roundRect(cx + rimW / 2 + padGap, 248, 22, 54, 5);
    ctx.fill();

    // Rub sparks if over-tight
    if (ts.tension > ts.zoneMax && !ts.stopped) {
      ctx.fillStyle = "#F59E0B";
      for (let i = 0; i < 4; i++) {
        const sy = 256 + ((ts.rimSpin * 3 + i * 17) % 44);
        ctx.beginPath();
        ctx.arc(cx - rimW / 2 - 2, sy, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + rimW / 2 + 2, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Right Interactive Brake Lever Button on Canvas
    const lx = 740;
    const ly = 248;
    ctx.fillStyle = inZone ? "#1F6E5C" : "#353D46";
    ctx.strokeStyle = "#FAF8F3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lx - 86, ly - 44, 172, 88, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 16px sans-serif";
    ctx.fillText("브레이크 테스트", lx, ly - 4);
    ctx.font = "600 12px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("클릭 또는 Space", lx, ly + 20);

    // 5. Left Status Readout
    const statusText = ts.tension < ts.zoneMin
      ? "너무 헐거움 (+ 조이기)"
      : ts.tension > ts.zoneMax
        ? "림에 마찰 (− 풀기)"
        : "적정 유격! 테스트 가능";
    ctx.fillStyle = "#FAF8F3";
    ctx.strokeStyle = inZone ? "#1F6E5C" : "rgba(29, 36, 43, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(42, 204, 212, 88, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#525D68";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("현재 장력 수치", 58, 232);
    ctx.fillStyle = inZone ? "#1F6E5C" : "#1D242B";
    ctx.font = "800 22px monospace";
    ctx.fillText(`${Math.round(ts.tension)} / 100`, 58, 259);
    ctx.font = "700 12px sans-serif";
    ctx.fillStyle = inZone ? "#1F6E5C" : "#C53030";
    ctx.fillText(statusText, 58, 280);
  }

  // ---------- Pointer / Touch Input on Canvas ----------
  function getCanvasCoords(e) {
    const rect = el.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  el.canvas.addEventListener("pointerdown", (e) => {
    if (!state.running || state.transitioning) return;
    Audio.init();
    el.canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e);
    state.pointer.down = true;
    state.pointer.startX = pt.x;
    state.pointer.startY = pt.y;
    state.pointer.lastX = pt.x;
    state.pointer.lastY = pt.y;
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
    state.pointer.moved = false;
    state.pointer.draggingTarget = null;

    const ts = state.taskState;
    if (!ts) return;

    if (ts.type === "chain" && ts.phase === "hook") {
      state.pointer.draggingTarget = "chain";
    } else if (ts.type === "brake" && pt.y < 120) {
      state.pointer.draggingTarget = "brakeBar";
      const val = clamp(((pt.x - 180) / 540) * 100, 0, 100);
      ts.tension = Math.round(val);
      const slider = document.getElementById("ctrl-brake-range");
      if (slider) slider.value = String(ts.tension);
    }
  });

  el.canvas.addEventListener("pointermove", (e) => {
    if (!state.pointer.down || !state.running || state.transitioning) return;
    const pt = getCanvasCoords(e);
    const dx = pt.x - state.pointer.lastX;
    const dy = pt.y - state.pointer.lastY;
    const totalDist = Math.hypot(pt.x - state.pointer.startX, pt.y - state.pointer.startY);
    if (totalDist > 10) state.pointer.moved = true;
    state.pointer.lastX = pt.x;
    state.pointer.lastY = pt.y;
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;

    const ts = state.taskState;
    if (!ts) return;

    if (ts.type === "puncture" && state.pointer.moved) {
      rotateTube(dx * 0.0085);
    } else if (ts.type === "pump" && pt.x > 640 && dy > 16) {
      // Drag downward on pump handle
      if (ts.handlePos < 0.2) doPumpStroke();
    } else if (ts.type === "chain" && ts.phase === "hook" && state.pointer.draggingTarget === "chain") {
      ts.dragPos = { x: pt.x, y: pt.y };
      const targetPos = getChainAnchorPos(ts.hooked);
      if (Math.hypot(pt.x - targetPos.x, pt.y - targetPos.y) < 42) {
        ts.dragPos = null;
        doChainStepAction();
      }
    } else if (ts.type === "brake") {
      if (state.pointer.draggingTarget === "brakeBar") {
        const val = clamp(((pt.x - 180) / 540) * 100, 0, 100);
        ts.tension = Math.round(val);
        const slider = document.getElementById("ctrl-brake-range");
        if (slider) slider.value = String(ts.tension);
      } else if (state.pointer.moved) {
        adjustBrakeTension(dx * 0.22);
      }
    }
  });

  function handlePointerEnd(e) {
    if (!state.pointer.down) return;
    const pt = getCanvasCoords(e);
    const wasTap = !state.pointer.moved;
    state.pointer.down = false;
    state.pointer.draggingTarget = null;

    const ts = state.taskState;
    if (ts && ts.type === "chain") ts.dragPos = null;

    if (!wasTap || !state.running || state.transitioning || !ts) return;

    // Handle direct canvas taps
    if (ts.type === "puncture") {
      // Check if user tapped near a submerged puncture
      for (const p of ts.punctures) {
        if (p.patched) continue;
        const pos = getPuncturePos(p, ts.tubeAngle);
        if (pos.submerged && Math.hypot(pt.x - pos.x, pt.y - pos.y) < 58) {
          hitPuncture(p);
          return;
        }
      }
      // Tapping left or right side nudges tube rotation
      if (pt.x < 350) rotateTube(-0.32);
      else if (pt.x > 550) rotateTube(0.32);
      else attemptPatchActiveLeak();
    } else if (ts.type === "pump") {
      if (pt.x >= 620) {
        doPumpStroke();
      } else if (pt.x >= 350 && pt.x < 620 && pt.y < 140) {
        attemptLockPsi(false);
      } else if (pt.x >= 350 && pt.x < 620 && pt.y > 320) {
        doBleedAir();
      } else {
        doPumpStroke();
      }
    } else if (ts.type === "chain") {
      if (ts.phase === "hook") {
        const targetPos = getChainAnchorPos(ts.hooked);
        if (Math.hypot(pt.x - targetPos.x, pt.y - targetPos.y) < 65 || pt.x > 460) {
          doChainStepAction();
        }
      } else {
        doChainStepAction();
      }
    } else if (ts.type === "brake") {
      if (pt.x >= 640 && pt.y >= 170 && pt.y <= 320) {
        doBrakeTest();
      }
    }
  }

  el.canvas.addEventListener("pointerup", handlePointerEnd);
  el.canvas.addEventListener("pointercancel", handlePointerEnd);

  // ---------- Keyboard Controls ----------
  window.addEventListener("keydown", (e) => {
    if (el.modalCert && !el.modalCert.classList.contains("hidden")) {
      if (e.code === "Escape") closeCertModal();
      return;
    }
    if (!state.running || state.view !== "game") return;

    if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
      e.preventDefault();
    }
    state.keysHeld.add(e.code);

    const ts = state.taskState;
    if (!ts || state.transitioning) return;

    if (e.code === "Space") {
      if (ts.type === "puncture") attemptPatchActiveLeak();
      else if (ts.type === "pump") doPumpStroke();
      else if (ts.type === "chain") doChainStepAction();
      else if (ts.type === "brake") doBrakeTest();
    } else if (e.code === "Enter") {
      if (ts.type === "pump") attemptLockPsi(false);
      else if (ts.type === "chain") doChainStepAction();
      else if (ts.type === "brake") doBrakeTest();
      else if (ts.type === "puncture") attemptPatchActiveLeak();
    } else if (e.code === "KeyV" && ts.type === "pump") {
      doBleedAir();
    } else if (e.code === "ArrowUp" && ts.type === "chain") {
      doChainStepAction();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keysHeld.delete(e.code);
  });

  // ---------- Certificate Modal ----------
  function openCertModal() {
    Audio.playClick();
    el.certNameInput.value = save.shopName || "동네 수리방 사장님";
    Cert.renderCertificate(el.certCanvas, save, el.certNameInput.value);
    el.modalCert.classList.remove("hidden");
  }

  function closeCertModal() {
    el.modalCert.classList.add("hidden");
  }

  function refreshCertificate() {
    const val = el.certNameInput.value.trim() || "동네 수리방 사장님";
    save.shopName = val;
    Data.persistSave(save);
    Cert.renderCertificate(el.certCanvas, save, val);
  }

  // ---------- Wire Global Buttons ----------
  el.btnHome.addEventListener("click", () => {
    Audio.playClick();
    showTitleScreen();
  });

  el.btnMute.addEventListener("click", () => {
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    save.soundMuted = next;
    Data.persistSave(save);
    syncMuteUI();
    if (!next) Audio.playClick();
  });

  el.btnPlayCampaign.addEventListener("click", () => {
    Audio.init();
    Audio.playClick();
    const nextStage = clamp(save.unlockedStage || 1, 1, Data.STAGES.length);
    startCampaignStage(nextStage);
  });

  el.btnPlayEndless.addEventListener("click", () => {
    Audio.init();
    Audio.playClick();
    startEndlessMode();
  });

  el.btnCertTop.addEventListener("click", openCertModal);
  el.btnOpenCertLobby.addEventListener("click", openCertModal);
  el.btnResultCert.addEventListener("click", openCertModal);
  el.btnResultHome.addEventListener("click", () => {
    Audio.playClick();
    showTitleScreen();
  });

  el.btnCertClose.addEventListener("click", closeCertModal);
  el.btnCertCloseBottom.addEventListener("click", closeCertModal);
  el.btnCertRefresh.addEventListener("click", () => {
    Audio.playClick();
    refreshCertificate();
  });
  el.certNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      refreshCertificate();
    }
  });
  el.btnCertDownload.addEventListener("click", () => {
    Audio.playBell();
    refreshCertificate();
    Cert.downloadCertificatePng(el.certCanvas, el.certNameInput.value);
  });

  // Expose debug-free read-only state inspection helper if needed for QA
  window.__bikeRepairApp = {
    getState: () => ({
      view: state.view,
      mode: state.mode,
      stageId: state.stageId,
      running: state.running,
      score: state.score,
      bikesDone: state.bikesDone,
      taskType: state.taskState ? state.taskState.type : null,
      taskState: state.taskState,
      save
    })
  };

  // Boot
  syncMuteUI();
  renderLobby();
})();
