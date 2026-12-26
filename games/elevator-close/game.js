(function () {
  "use strict";

  const STORAGE_KEY = "k_elevator_close_v1";

  const RUNNER_TYPES = [
    {
      id: "delivery",
      name: "택배기사님",
      warnText: "잠시만요!! 택배요!!",
      savedText: "감사합니다! 복 받으세요~",
      failText: "으악!! 택배 박스 찌그러졌네!!",
      svg: `
        <svg viewBox="0 0 110 128" width="112" height="128">
          <!-- legs -->
          <path d="M40 94 L30 120 M66 94 L78 118" stroke="#1e293b" stroke-width="10" stroke-linecap="round"/>
          <!-- body blue vest -->
          <rect x="30" y="48" width="44" height="48" rx="12" fill="#2563eb"/>
          <rect x="37" y="54" width="30" height="36" rx="6" fill="#1d4ed8"/>
          <!-- head + cap -->
          <circle cx="52" cy="30" r="16" fill="#fde68a"/>
          <path d="M35 25 Q52 8 69 25 Z" fill="#1e40af"/>
          <rect x="52" y="21" width="22" height="5" rx="2.5" fill="#1d4ed8"/>
          <!-- eyes -->
          <circle cx="47" cy="31" r="2.2" fill="#0f172a"/>
          <circle cx="58" cy="31" r="2.2" fill="#0f172a"/>
          <path d="M48 39 Q53 42 58 38" stroke="#0f172a" stroke-width="2" fill="none" stroke-linecap="round"/>
          <!-- stacked parcel boxes -->
          <rect x="64" y="44" width="34" height="24" rx="3" fill="#d97706" stroke="#78350f" stroke-width="2"/>
          <rect x="68" y="24" width="28" height="20" rx="3" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
          <line x1="77" y1="44" x2="85" y2="44" stroke="#fef3c7" stroke-width="3"/>
          <line x1="78" y1="24" x2="85" y2="24" stroke="#fef3c7" stroke-width="3"/>
        </svg>
      `
    },
    {
      id: "grandma",
      name: "할머니",
      warnText: "아이고~ 잠깐만 같이 타자~",
      savedText: "아유 착해라~ 고마워~",
      failText: "아이고 허리야.. 문이 왜 이리 빨라!",
      svg: `
        <svg viewBox="0 0 110 128" width="112" height="128">
          <!-- legs -->
          <path d="M43 96 L35 120 M63 96 L72 120" stroke="#334155" stroke-width="9" stroke-linecap="round"/>
          <!-- floral cardigan -->
          <rect x="31" y="50" width="44" height="48" rx="14" fill="#be185d"/>
          <circle cx="43" cy="64" r="3.5" fill="#fbcfe8"/>
          <circle cx="61" cy="74" r="3.5" fill="#fde047"/>
          <circle cx="46" cy="82" r="3" fill="#fbcfe8"/>
          <!-- curly grey hair + face -->
          <circle cx="53" cy="28" r="19" fill="#cbd5e1"/>
          <circle cx="40" cy="22" r="7" fill="#e2e8f0"/>
          <circle cx="66" cy="22" r="7" fill="#e2e8f0"/>
          <circle cx="53" cy="33" r="15" fill="#fde68a"/>
          <!-- glasses -->
          <circle cx="47" cy="33" r="4.5" fill="none" stroke="#334155" stroke-width="1.8"/>
          <circle cx="59" cy="33" r="4.5" fill="none" stroke="#334155" stroke-width="1.8"/>
          <line x1="51.5" y1="33" x2="54.5" y2="33" stroke="#334155" stroke-width="1.8"/>
          <!-- rolling cart -->
          <rect x="74" y="64" width="24" height="34" rx="4" fill="#10b981" stroke="#065f46" stroke-width="2"/>
          <line x1="74" y1="54" x2="74" y2="96" stroke="#94a3b8" stroke-width="3"/>
          <circle cx="80" cy="103" r="5" fill="#1e293b"/>
          <circle cx="94" cy="103" r="5" fill="#1e293b"/>
        </svg>
      `
    },
    {
      id: "boss",
      name: "부장님",
      warnText: "어 김대리!! 나도 타!!",
      savedText: "역시 김대리 눈치 빠르네~",
      failText: "김대리.. 지금 내 얼굴 보고 닫은 거지?!",
      svg: `
        <svg viewBox="0 0 110 128" width="112" height="128">
          <!-- legs -->
          <path d="M41 96 L31 120 M64 96 L76 118" stroke="#1e293b" stroke-width="10" stroke-linecap="round"/>
          <!-- suit -->
          <rect x="30" y="48" width="46" height="50" rx="10" fill="#334155"/>
          <polygon points="48,48 58,48 53,68" fill="#ffffff"/>
          <polygon points="51,54 55,54 56,82 53,87 50,82" fill="#ef4444"/>
          <!-- head + sweat -->
          <circle cx="53" cy="30" r="16" fill="#fed7aa"/>
          <path d="M38 24 Q53 12 68 24" fill="#1e293b" stroke="#1e293b" stroke-width="5"/>
          <path d="M44 27 L50 29 M62 27 L56 29" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="47" cy="32" r="2" fill="#0f172a"/>
          <circle cx="59" cy="32" r="2" fill="#0f172a"/>
          <ellipse cx="53" cy="40" rx="4" ry="3" fill="#7f1d1d"/>
          <path d="M72 22 Q77 28 72 32 Q67 28 72 22 Z" fill="#38bdf8"/>
          <!-- iced americano -->
          <rect x="76" y="58" width="16" height="24" rx="3" fill="#78350f" stroke="#e2e8f0" stroke-width="2"/>
          <line x1="84" y1="48" x2="84" y2="62" stroke="#22c55e" stroke-width="2.5"/>
        </svg>
      `
    }
  ];

  const el = {
    floorText: document.getElementById("floorText"),
    timerText: document.getElementById("timerText"),
    cpsText: document.getElementById("cpsText"),
    mannerText: document.getElementById("mannerText"),
    statusBanner: document.getElementById("statusBanner"),
    muteBtn: document.getElementById("muteBtn"),
    elevatorFrame: document.querySelector(".elevator-frame"),
    alertLamp: document.getElementById("alertLamp"),
    alertLampText: document.getElementById("alertLampText"),
    doorLeft: document.getElementById("doorLeft"),
    doorRight: document.getElementById("doorRight"),
    closeMeterBar: document.getElementById("closeMeterBar"),
    runner: document.getElementById("runner"),
    runnerBubble: document.getElementById("runnerBubble"),
    runnerArt: document.getElementById("runnerArt"),
    fxLayer: document.getElementById("fxLayer"),
    scoreText: document.getElementById("scoreText"),
    hitsText: document.getElementById("hitsText"),
    comboText: document.getElementById("comboText"),
    openBtn: document.getElementById("openBtn"),
    closeBtn: document.getElementById("closeBtn"),
    startOverlay: document.getElementById("startOverlay"),
    resultOverlay: document.getElementById("resultOverlay"),
    modeBtns: Array.from(document.querySelectorAll(".mode-btn")),
    bestCpsPreview: document.getElementById("bestCpsPreview"),
    bestScorePreview: document.getElementById("bestScorePreview"),
    bestMannerPreview: document.getElementById("bestMannerPreview"),
    startBtn: document.getElementById("startBtn"),
    retryBtn: document.getElementById("retryBtn"),
    saveCardBtn: document.getElementById("saveCardBtn"),
    resultModeBadge: document.getElementById("resultModeBadge"),
    newRecordBadge: document.getElementById("newRecordBadge"),
    rankEmoji: document.getElementById("rankEmoji"),
    rankTitle: document.getElementById("rankTitle"),
    rankComment: document.getElementById("rankComment"),
    resAvgCps: document.getElementById("resAvgCps"),
    resPeakCps: document.getElementById("resPeakCps"),
    resScore: document.getElementById("resScore"),
    resManner: document.getElementById("resManner"),
    resDetailLine: document.getElementById("resDetailLine"),
    saveToast: document.getElementById("saveToast")
  };

  const audio = new window.ElevatorAudio();

  const state = {
    phase: "idle", // idle | playing | ended
    duration: 15,
    startTime: 0,
    remaining: 15,
    rafId: null,

    floor: 1,
    doorProgress: 0, // 0 (half open) -> 100 (closed)
    doorSlamUntil: 0,

    score: 0,
    hits: 0,
    closedDoors: 0,
    manner: 100,
    rescued: 0,
    failed: 0,

    tapTimestamps: [],
    peakCps: 0,
    lastTapAt: 0,

    runnerSchedule: [],
    nextScheduleIdx: 0,
    activeEvent: null, // { type, phase: 'warning'|'active'|'resolved', startAt, activeAt, endAt, resolvedAt }
    lastResult: null
  };

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      15: { bestScore: 0, bestAvgCps: 0, bestPeakCps: 0, bestManner: 0, plays: 0 },
      30: { bestScore: 0, bestAvgCps: 0, bestPeakCps: 0, bestManner: 0, plays: 0 }
    };
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function updateMuteIcon() {
    el.muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  }

  function refreshBestPreview() {
    const store = loadStore();
    const rec = store[state.duration] || { bestScore: 0, bestAvgCps: 0, bestManner: 0 };
    el.bestCpsPreview.textContent = rec.bestAvgCps > 0 ? `${rec.bestAvgCps.toFixed(1)}` : "-";
    el.bestScorePreview.textContent = rec.bestScore > 0 ? `${rec.bestScore}점` : "-";
    el.bestMannerPreview.textContent = rec.plays > 0 ? `${rec.bestManner}점` : "-";
  }

  function buildSchedule(duration) {
    if (duration === 15) {
      return [
        3.2 + Math.random() * 0.8,
        8.2 + Math.random() * 0.9,
        12.1 + Math.random() * 0.6
      ];
    }
    return [
      3.5 + Math.random() * 0.8,
      8.5 + Math.random() * 0.9,
      13.6 + Math.random() * 1.0,
      19.0 + Math.random() * 1.0,
      24.6 + Math.random() * 0.9
    ];
  }

  function setDoorsVisual(openRatio) {
    // openRatio: 0 = fully shut, 1 = wide open
    const pct = Math.max(0, Math.min(1, openRatio)) * 78;
    el.doorLeft.style.transform = `translate3d(-${pct}%, 0, 0)`;
    el.doorRight.style.transform = `translate3d(${pct}%, 0, 0)`;
  }

  function setStatus(text, tone) {
    el.statusBanner.textContent = text;
    el.statusBanner.className = "status-banner" + (tone ? " " + tone : "");
  }

  function setLamp(text, mode) {
    el.alertLampText.textContent = text;
    el.alertLamp.className = "alert-lamp" + (mode ? " " + mode : "");
  }

  function spawnFx(text, kind, xPct, yPct) {
    const node = document.createElement("div");
    node.className = `fx-pop ${kind}`;
    node.textContent = text;
    node.style.left = `${xPct}%`;
    node.style.top = `${yPct}%`;
    el.fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 680);
  }

  function triggerShake() {
    el.elevatorFrame.classList.remove("shake");
    void el.elevatorFrame.offsetWidth;
    el.elevatorFrame.classList.add("shake");
  }

  function pulseBtn(btn) {
    btn.classList.add("pressed");
    setTimeout(() => btn.classList.remove("pressed"), 85);
  }

  function getLiveCps(now) {
    const cutoff = now - 1000;
    while (state.tapTimestamps.length && state.tapTimestamps[0] < cutoff) {
      state.tapTimestamps.shift();
    }
    return state.tapTimestamps.length;
  }

  function startRunnerEvent(now) {
    const type = RUNNER_TYPES[Math.floor(Math.random() * RUNNER_TYPES.length)];
    const warningMs = 600;
    const activeMs = 1450;

    state.activeEvent = {
      type,
      phase: "warning",
      startAt: now,
      activeAt: now + warningMs,
      endAt: now + warningMs + activeMs,
      resolvedAt: 0
    };

    el.runnerArt.innerHTML = type.svg;
    el.runnerBubble.textContent = type.warnText;
    el.runner.className = "runner approach";
    el.openBtn.classList.add("urgent");
    setLamp(`⚠️ ${type.name} 접근 중!`, "warning");
    setStatus(`${type.name}: "${type.warnText}" → 열림(◀▶) 준비!`, "warn");
    audio.playWarning();
  }

  function resolveRunner(outcome, now) {
    const ev = state.activeEvent;
    if (!ev || ev.phase === "resolved") return;

    ev.phase = "resolved";
    ev.resolvedAt = now + 520;
    el.openBtn.classList.remove("urgent");

    if (outcome === "saved") {
      state.rescued += 1;
      state.manner = Math.min(100, state.manner + 5);
      state.score += 25;
      el.runner.className = "runner saved";
      el.runnerBubble.textContent = ev.type.savedText;
      setDoorsVisual(0.95);
      setLamp("😇 탑승 완료! 매너 최고", "safe");
      setStatus(`${ev.type.name} 탑승 성공! (+25점)`, "good");
      spawnFx("매너 +25!", "good", 50, 42);
      audio.playOpenSaved();
    } else {
      state.failed += 1;
      state.manner = Math.max(0, state.manner - (outcome === "closed" ? 25 : 20));
      state.score = Math.max(0, state.score - 15);
      el.runner.className = "runner bonked";
      el.runnerBubble.textContent = ev.type.failText;
      setDoorsVisual(0);
      setLamp("💥 매너 위반! 문전박대", "urgent");
      setStatus(`앗! ${ev.type.name} 문전박대! (매너 감점)`, "danger");
      spawnFx("매너 위반! -15", "bad", 50, 42);
      triggerShake();
      audio.playMannerFail();
    }
  }

  function clearRunner(now) {
    state.activeEvent = null;
    el.runner.className = "runner hidden";
    el.openBtn.classList.remove("urgent");
    setLamp("정상 운행 중", "");
    setStatus("닫힘(▶◀)을 빠르게 연타하세요!", "");
    state.doorProgress = 0;
    state.doorSlamUntil = now + 50;
  }

  function handleClosePress() {
    if (state.phase !== "playing") return;
    const now = performance.now();
    pulseBtn(el.closeBtn);

    state.hits += 1;
    state.tapTimestamps.push(now);
    const liveCps = getLiveCps(now);
    if (liveCps > state.peakCps) state.peakCps = liveCps;

    // If runner event is in active danger zone, pressing Close causes a fail!
    if (state.activeEvent && state.activeEvent.phase === "active") {
      resolveRunner("closed", now);
      updateHud(now);
      return;
    }

    // Even during warning grace window (600ms) or resolved cooldown, taps count as speed without penalizing
    state.score += 1;
    state.doorProgress += 8.5;
    audio.playTapClose(liveCps);

    const rx = 38 + Math.random() * 24;
    const ry = 35 + Math.random() * 26;
    spawnFx("+1", "hit", rx, ry);

    if (state.doorProgress >= 100 && (!state.activeEvent || state.activeEvent.phase === "warning")) {
      state.doorProgress = 0;
      state.closedDoors += 1;
      state.floor += 1;
      state.score += 10;
      state.doorSlamUntil = now + 130;
      audio.playDoorClosed();
      spawnFx(`🚪 ${state.floor}F 닫힘! +10`, "slam", 50, 28);
    }

    updateHud(now);
  }

  function handleOpenPress() {
    if (state.phase !== "playing") return;
    const now = performance.now();
    pulseBtn(el.openBtn);

    if (state.activeEvent && (state.activeEvent.phase === "warning" || state.activeEvent.phase === "active")) {
      resolveRunner("saved", now);
      updateHud(now);
      return;
    }

    // Pressing open when nobody is there just opens the door slightly & resets doorProgress
    state.doorProgress = Math.max(0, state.doorProgress - 20);
    setStatus("지금은 복도에 아무도 없어요! 닫힘(▶◀) 연타!", "");
    audio.playTapClose(2);
    updateHud(now);
  }

  function computeRank(avgCps, peakCps, manner, rescued) {
    if (manner < 50 && avgCps >= 6.0) {
      return {
        emoji: "😈",
        title: "야수의 심장 닫힘충",
        comment: "사람이 뛰어오든 말든 일단 문부터 닫고 보는 K-빌런! 부장님도 막지 못합니다."
      };
    }
    if (manner < 50) {
      return {
        emoji: "🙈",
        title: "눈치 0단 문전박대러",
        comment: "손가락이 그렇게 빠른 것도 아닌데 복도 사람들을 전부 돌려보내셨네요!"
      };
    }
    if ((avgCps >= 8.5 || peakCps >= 12) && manner >= 80) {
      return {
        emoji: "👑",
        title: "K-성급함 전설",
        comment: "0.1초를 아끼는 빛의 손가락에 홍익인간 눈치까지 겸비한 엘리베이터의 신!"
      };
    }
    if (avgCps >= 7.0 && manner >= 60) {
      return {
        emoji: "⚡",
        title: "빛의 손가락 직장인",
        comment: "엘리베이터 센서가 반응하기도 전에 이미 닫힘 버튼을 10번은 더 눌렀습니다."
      };
    }
    if (manner === 100 && rescued >= 2) {
      return {
        emoji: "😇",
        title: "홍익인간 에티켓왕",
        comment: "택배기사님·할머니·부장님 모두 감동하고 내린 대한민국 1등 모범 탑승객!"
      };
    }
    if (avgCps >= 4.8) {
      return {
        emoji: "🔥",
        title: "출근 1분 전 프로탑승러",
        comment: "적당히 급하고 적당히 눈치 빠른 대한민국 표준 엘리베이터 고수입니다."
      };
    }
    return {
      emoji: "🐢",
      title: "여유만만 산책러",
      comment: "급할 게 뭐 있나요, 인생은 1층부터 천천히 올라가는 법이죠."
    };
  }

  function updateHud(now) {
    el.floorText.textContent = `${state.floor}F`;
    el.timerText.textContent = state.remaining.toFixed(2);
    el.cpsText.textContent = getLiveCps(now).toFixed(1);
    el.mannerText.textContent = `${state.manner}`;
    el.scoreText.textContent = `${state.score}`;
    el.hitsText.textContent = `${state.hits}`;
    el.comboText.textContent = `${state.closedDoors}`;
    el.closeMeterBar.style.width = `${Math.min(100, state.doorProgress)}%`;
  }

  function tick(now) {
    if (state.phase !== "playing") return;

    const elapsed = (now - state.startTime) / 1000;
    state.remaining = Math.max(0, state.duration - elapsed);

    if (state.remaining <= 0) {
      finishGame();
      return;
    }

    // Check scheduled runner spawns
    if (
      !state.activeEvent &&
      state.nextScheduleIdx < state.runnerSchedule.length &&
      elapsed >= state.runnerSchedule[state.nextScheduleIdx]
    ) {
      state.nextScheduleIdx += 1;
      startRunnerEvent(now);
    }

    // Update active runner event state machine
    const ev = state.activeEvent;
    if (ev) {
      if (ev.phase === "warning" && now >= ev.activeAt) {
        ev.phase = "active";
        el.runner.className = "runner close-up";
        setLamp("🚨 지금 열림(◀▶) 누르세요!", "urgent");
        setStatus(`🚨 ${ev.type.name} 도착 직전! ◀▶ 열림 클릭!`, "danger");
      } else if (ev.phase === "active" && now >= ev.endAt) {
        resolveRunner("timeout", now);
      } else if (ev.phase === "resolved" && now >= ev.resolvedAt) {
        clearRunner(now);
      }
    }

    // Update doors visual
    if (ev && ev.phase === "resolved") {
      // keep resolved door position
    } else if (now < state.doorSlamUntil) {
      setDoorsVisual(0);
    } else {
      // Base open ratio 0.48 -> closes to 0 as doorProgress approaches 100
      const openRatio = 0.48 * (1 - Math.min(100, state.doorProgress) / 100);
      setDoorsVisual(openRatio);
    }

    updateHud(now);
    state.rafId = requestAnimationFrame(tick);
  }

  function startGame() {
    if (state.rafId) cancelAnimationFrame(state.rafId);

    const now = performance.now();
    state.phase = "playing";
    state.startTime = now;
    state.remaining = state.duration;
    state.floor = 1;
    state.doorProgress = 0;
    state.doorSlamUntil = 0;
    state.score = 0;
    state.hits = 0;
    state.closedDoors = 0;
    state.manner = 100;
    state.rescued = 0;
    state.failed = 0;
    state.tapTimestamps = [];
    state.peakCps = 0;
    state.runnerSchedule = buildSchedule(state.duration);
    state.nextScheduleIdx = 0;
    state.activeEvent = null;

    el.runner.className = "runner hidden";
    el.openBtn.classList.remove("urgent");
    el.startOverlay.classList.add("hidden");
    el.resultOverlay.classList.add("hidden");
    el.saveToast.textContent = "";
    setLamp("정상 운행 중", "");
    setStatus("닫힘(▶◀)을 미친 듯이 연타하세요!", "");
    setDoorsVisual(0.48);
    updateHud(now);

    audio.ensureContext();
    state.rafId = requestAnimationFrame(tick);
  }

  function finishGame() {
    state.phase = "ended";
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }

    el.openBtn.classList.remove("urgent");
    el.runner.className = "runner hidden";
    setDoorsVisual(0);
    setLamp("운행 종료", "");
    audio.playGameOver();

    const avgCps = state.hits / state.duration;
    const peakCps = Math.max(avgCps, state.peakCps);
    const rank = computeRank(avgCps, peakCps, state.manner, state.rescued);

    // Save records to localStorage
    const store = loadStore();
    const prev = store[state.duration] || {
      bestScore: 0,
      bestAvgCps: 0,
      bestPeakCps: 0,
      bestManner: 0,
      plays: 0
    };
    const isNewRecord = state.score > prev.bestScore || avgCps > prev.bestAvgCps;
    store[state.duration] = {
      bestScore: Math.max(prev.bestScore, state.score),
      bestAvgCps: Math.max(prev.bestAvgCps, Number(avgCps.toFixed(2))),
      bestPeakCps: Math.max(prev.bestPeakCps, Number(peakCps.toFixed(2))),
      bestManner: Math.max(prev.bestManner, state.manner),
      plays: (prev.plays || 0) + 1
    };
    saveStore(store);

    state.lastResult = {
      duration: state.duration,
      score: state.score,
      hits: state.hits,
      avgCps,
      peakCps,
      manner: state.manner,
      closedDoors: state.closedDoors,
      rescued: state.rescued,
      failed: state.failed,
      rankEmoji: rank.emoji,
      rankTitle: rank.title,
      rankComment: rank.comment
    };

    el.resultModeBadge.textContent =
      state.duration === 15 ? "15초 스프린트 결과" : "30초 마라톤 결과";
    el.newRecordBadge.classList.toggle("hidden", !isNewRecord);
    el.rankEmoji.textContent = rank.emoji;
    el.rankTitle.textContent = rank.title;
    el.rankComment.textContent = rank.comment;
    el.resAvgCps.textContent = `${avgCps.toFixed(1)} /초`;
    el.resPeakCps.textContent = `${peakCps.toFixed(1)} /초`;
    el.resScore.textContent = `${state.hits}회 · ${state.score}점`;
    el.resManner.textContent = `${state.manner}점`;
    el.resDetailLine.textContent = `닫은 문 ${state.closedDoors}회 · 태운 사람 ${state.rescued}명 · 문전박대 ${state.failed}명`;

    el.timerText.textContent = "0.00";
    el.resultOverlay.classList.remove("hidden");
    refreshBestPreview();
  }

  // Event bindings
  el.modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      el.modeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.duration = Number(btn.dataset.duration) || 15;
      el.timerText.textContent = state.duration.toFixed(2);
      refreshBestPreview();
    });
  });

  el.startBtn.addEventListener("click", startGame);
  el.retryBtn.addEventListener("click", startGame);

  el.muteBtn.addEventListener("click", () => {
    audio.toggleMute();
    updateMuteIcon();
  });

  // Zero-latency pointerdown for mobile & desktop click without double-firing
  el.closeBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    handleClosePress();
  });

  el.openBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    handleOpenPress();
  });

  // Keyboard support (prevent held-key repeat cheating!)
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (state.phase !== "playing") return;

    if (e.code === "Space" || e.code === "KeyJ" || e.code === "ArrowRight" || e.code === "Enter") {
      e.preventDefault();
      handleClosePress();
    } else if (e.code === "KeyF" || e.code === "ArrowLeft") {
      e.preventDefault();
      handleOpenPress();
    }
  });

  el.saveCardBtn.addEventListener("click", async () => {
    if (!state.lastResult) return;
    el.saveCardBtn.disabled = true;
    const res = await window.ElevatorCard.downloadResultCard(state.lastResult);
    el.saveCardBtn.disabled = false;
    if (res.ok) {
      el.saveToast.textContent = `✅ 1080×1350 PNG 카드 저장 완료 (${Math.round(res.size / 1024)}KB)`;
    } else {
      el.saveToast.textContent = "⚠️ 이미지 저장에 실패했습니다. 다시 시도해 주세요.";
    }
  });

  // Init
  updateMuteIcon();
  refreshBestPreview();
  setDoorsVisual(0.48);
})();
