// Core game loop, superposition mechanics, input controls, and localStorage persistence
(function () {
  "use strict";

  const STORAGE_KEY = "usb_plug_in_best_v1";
  const ROUND_DURATION = 60.0;
  const ANGLES = [0, 90, 180, 270];

  const FAIL_MSGS_1 = [
    "어? 안 들어가네?",
    "분명 앞면인 줄 알았는데!",
    "홈이 엇갈렸습니다. 끼익!",
    "손전등으로 한 번 더 확인해 보세요!"
  ];
  const FAIL_MSGS_2 = [
    "어?! 뒤집었는데도 안 들어감!",
    "이과가 설명 못 하는 현상 발생!",
    "USB 중첩 상태 발동 중...",
    "이제 원래대로 돌려야 할지도?"
  ];
  const FAIL_MSGS_3 = [
    "전설의 3트 각이 잡혔습니다!",
    "양자역학 시험 중입니다!",
    "일단 침착하게 모양을 맞춰보세요!"
  ];
  const QUANTUM_WARN = "관측 전엔 꽂을 수 없음! (빛 비추기 or 뒤집기)";

  const $ = (id) => document.getElementById(id);
  const canvas = $("game-canvas");
  const stage = $("stage");
  const hud = $("hud");
  const controls = $("controls");
  const overlayTitle = $("overlay-title");
  const overlayResult = $("overlay-result");
  const certPreview = $("cert-preview");
  const certExport = $("cert-export");

  const sfx = new window.SoundFX();
  const renderer = new window.GameRenderer(canvas);

  function loadBest() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { score: 0, maxStreak: 0, oneTry: 0 };
      const parsed = JSON.parse(raw);
      return {
        score: Number(parsed.score) || 0,
        maxStreak: Number(parsed.maxStreak) || 0,
        oneTry: Number(parsed.oneTry) || 0
      };
    } catch (_) {
      return { score: 0, maxStreak: 0, oneTry: 0 };
    }
  }

  function saveBest(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function normAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngleDelta(from, to) {
    let diff = ((to - from + 540) % 360) - 180;
    if (diff < -180) diff += 360;
    return diff;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function computeGrade(stats) {
    const s = stats.score;
    const rate = stats.oneTryRate;
    if (s >= 4200 || (s >= 3200 && rate >= 85)) {
      return { grade: "S+", title: "양자역학 초월 USB 신", comment: "눈 감고도 1트! 단자들이 먼저 줄 서서 꽂힙니다.", css: "tier-splus" };
    }
    if (s >= 2800) {
      return { grade: "S", title: "USB 1트 장인", comment: "전설의 중첩 법칙을 실력으로 정면 돌파했습니다!", css: "" };
    }
    if (s >= 1900) {
      return { grade: "A", title: "어둠 속 손전등 고수", comment: "본체 뒷면에서도 빛나는 눈썰미의 소유자!", css: "" };
    }
    if (s >= 1150) {
      return { grade: "B", title: "평균 2.5트 시민", comment: "두 번째에 꽂히면 양호하죠. 훌륭한 생활력!", css: "" };
    }
    if (s >= 550) {
      return { grade: "C", title: "3번 뒤집기 입문자", comment: "분명 앞면이었는데... 인류 공통의 시련입니다.", css: "tier-low" };
    }
    return { grade: "D", title: "콘센트와 화해 필요", comment: "C타입이 이 세상에 등장한 이유를 증명하셨습니다.", css: "tier-low" };
  }

  const best = loadBest();

  const state = {
    mode: "title", // title | playing | result
    time: 0,
    timeLeft: ROUND_DURATION,
    score: 0,
    streak: 0,
    maxStreak: 0,
    totalPlugged: 0,
    oneTryCount: 0,
    failCount: 0,
    threeTryCount: 0,
    isFever: false,
    lastTickSec: 15,
    sceneIdx: 0,
    scene: window.USB_SCENES[0],
    port: null,
    portSpawnTime: 0,
    // Visual animation states
    displayPlugRot: 0,
    flipPulse: 0,
    insertAnim: "none", // none | success | fail
    insertProgress: 0,
    insertSuccess: false,
    recoilX: 0,
    shake: 0,
    failFlash: 0,
    successFlash: 0,
    particles: [],
    popups: [],
    toast: null,
    // Flashlight tracking
    lightX: 400,
    lightY: 200,
    targetLightX: 400,
    targetLightY: 200,
    lastPointerTime: -10,
    observeHold: 0,
    // Last result stats for certificate export
    lastStats: null
  };

  function syncMuteUI() {
    const m = sfx.muted;
    $("btn-mute-title").classList.toggle("muted", m);
    $("btn-mute-hud").classList.toggle("muted", m);
  }

  function syncBestUI() {
    $("title-best-score").textContent = best.score.toLocaleString("ko-KR");
    $("title-best-streak").textContent = String(best.maxStreak);
    $("title-best-onetry").textContent = String(best.oneTry);
    $("hud-best").textContent = best.score.toLocaleString("ko-KR");
  }

  function setToast(text, kind, duration = 1.45) {
    state.toast = { text, kind, alpha: 1.0, timer: duration, max: duration };
  }

  function addPopup(text, x, y, color, size = 24) {
    state.popups.push({
      text,
      x,
      y,
      vy: -56,
      color,
      size,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function spawnBurst(x, y, count, colorList, speed, shape = "circle") {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3 + Math.random() * 4,
        color: pick(colorList),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0.38 + Math.random() * 0.32,
        maxLife: 0.7,
        shape
      });
    }
  }

  function pickPortType(n) {
    if (n === 0) return "usb_a";
    if (n === 1) return "micro_b";
    if (n === 2) return "hdmi";
    if (n === 3) return "usb_a";
    if (n >= 4 && n % 5 === 4) {
      return pick(["usb_a", "micro_b", "hdmi"]);
    }
    const pool = ["usb_a", "usb_a", "micro_b", "micro_b", "hdmi", "hdmi", "usb_c", "aux"];
    return pick(pool);
  }

  function pickScene(n) {
    if (n === 0) return window.USB_SCENES[1]; // start bright on laptop side so tutorial is crisp!
    if (n === 1) return window.USB_SCENES[0]; // then iconic dark desktop rear with flashlight!
    if (n === 2) return window.USB_SCENES[2]; // nightstand charger
    if (n === 3) return window.USB_SCENES[3]; // monitor rear
    if (n === 4) return window.USB_SCENES[4]; // office strip
    return window.USB_SCENES[(n + Math.floor(Math.random() * 2)) % window.USB_SCENES.length];
  }

  function spawnNextPort() {
    const n = state.totalPlugged;
    const scene = pickScene(n);
    const type = pickPortType(n);
    const targetRot = pick(ANGLES);

    // Ensure starting plug rotation differs from target on non-AUX ports
    let plugRot = pick(ANGLES);
    if (type === "usb_c") {
      if (plugRot % 180 === targetRot % 180) {
        plugRot = normAngle(targetRot + 90);
      }
    } else if (type !== "aux") {
      if (plugRot === targetRot) {
        // Favor the classic 180-degree flip mismatch half the time!
        plugRot = Math.random() < 0.55 ? normAngle(targetRot + 180) : normAngle(targetRot + 90);
      }
    }

    // Superposition special event starting at port #5 (index 4), roughly every 5 ports!
    const isQuantum = n >= 4 && (n % 5 === 4) && type !== "aux" && type !== "usb_c";

    state.scene = scene;
    state.port = {
      type,
      targetRot,
      plugRot,
      attempts: 0,
      isQuantum,
      observed: !isQuantum
    };
    state.portSpawnTime = state.time;
    state.displayPlugRot = plugRot;
    state.insertAnim = "none";
    state.insertProgress = 0;
    state.insertSuccess = false;
    state.recoilX = 0;
    state.observeHold = 0;

    // Slight reset of flashlight away from dead-center on dark scenes to keep exploring fun
    const layout = renderer.getLayout();
    if (scene.dark > 0.5) {
      state.lightX = layout.portX + (Math.random() < 0.5 ? -85 : 85);
      state.lightY = layout.portY + (Math.random() - 0.5) * 40;
      state.targetLightX = state.lightX;
      state.targetLightY = state.lightY;
    }

    $("hud-scene").textContent = scene.shortName;
  }

  function updateHUD() {
    const t = Math.max(0, state.timeLeft);
    $("hud-time").textContent = t.toFixed(1);
    $("hud-score").textContent = state.score.toLocaleString("ko-KR");
    $("hud-best").textContent = Math.max(best.score, state.score).toLocaleString("ko-KR");

    const pct = Math.max(0, Math.min(100, (t / ROUND_DURATION) * 100));
    const fill = $("timer-fill");
    fill.style.width = `${pct}%`;
    fill.classList.toggle("danger", t <= 8);

    const pill = $("timer-pill");
    pill.classList.toggle("warn", t <= 15 && t > 8);
    pill.classList.toggle("danger", t <= 8);

    const streakBadge = $("hud-streak");
    if (state.streak >= 2) {
      streakBadge.classList.remove("hidden");
      streakBadge.classList.toggle("fever", state.isFever);
      streakBadge.textContent = state.isFever ? `FEVER 1트 x${state.streak}` : `1트 x${state.streak}`;
    } else {
      streakBadge.classList.add("hidden");
      streakBadge.classList.remove("fever");
    }
  }

  function observeQuantumPort(reason) {
    if (!state.port || !state.port.isQuantum || state.port.observed) return;
    state.port.observed = true;
    sfx.playObserve();
    const layout = renderer.getLayout();
    spawnBurst(layout.portX, layout.portY, 16, ["#38bdf8", "#fde047", "#f8fafc"], 160);
    addPopup("관측 완료!", layout.portX, layout.portY - 62 * layout.scale, "#7dd3fc", 24);
    setToast(reason || "파동함수 붕괴! 진짜 방향 확정!", "ok", 1.25);
  }

  function pulseButton(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 90);
  }

  function rotatePlug(deltaDeg) {
    if (state.mode !== "playing" || !state.port || state.insertAnim === "success") return;
    sfx.playRotate();
    state.port.plugRot = normAngle(state.port.plugRot + deltaDeg);
    pulseButton(deltaDeg < 0 ? "btn-rot-ccw" : "btn-rot-cw");
    if (state.port.isQuantum && !state.port.observed) {
      observeQuantumPort("관측 완료! 이제 진짜 홈에 맞추세요!");
    }
  }

  function flipPlug() {
    if (state.mode !== "playing" || !state.port || state.insertAnim === "success") return;
    sfx.playFlip();
    state.port.plugRot = normAngle(state.port.plugRot + 180);
    state.flipPulse = 1.0;
    pulseButton("btn-flip");
    if (state.port.isQuantum && !state.port.observed) {
      observeQuantumPort("뒤집기 관측 완료! 방향 확정!");
    }
  }

  function checkMatch(port) {
    if (port.type === "aux") return true;
    if (port.type === "usb_c") return normAngle(port.plugRot) % 180 === normAngle(port.targetRot) % 180;
    return normAngle(port.plugRot) === normAngle(port.targetRot);
  }

  function tryInsert() {
    if (state.mode !== "playing" || !state.port || state.insertAnim !== "none") return;
    pulseButton("btn-insert");
    const port = state.port;
    const layout = renderer.getLayout();

    // Quantum port must be observed first!
    if (port.isQuantum && !port.observed) {
      sfx.playPlugFail();
      state.insertAnim = "fail";
      state.insertProgress = 0;
      state.insertSuccess = false;
      state.shake = 0.65;
      state.failFlash = 0.7;
      setToast(QUANTUM_WARN, "meme", 1.6);
      addPopup("중첩 튕김!", layout.portX, layout.portY + 12, "#7dd3fc", 24);
      spawnBurst(layout.portX, layout.portY, 14, ["#38bdf8", "#f472b6", "#fde047"], 150);
      return;
    }

    if (checkMatch(port)) {
      // SUCCESS!
      state.insertAnim = "success";
      state.insertProgress = 0;
      state.insertSuccess = true;
      state.successFlash = 1.0;

      const isOneTry = port.attempts === 0;
      const isThreeTry = port.attempts === 2;
      const meta = window.USB_PORT_META[port.type];
      const elapsed = state.time - state.portSpawnTime;
      const speedBonus = Math.max(0, Math.round((2.6 - elapsed) * 32));

      let gained = meta.basePoints + speedBonus;
      if (port.isQuantum) gained += 120;

      if (isOneTry) {
        state.oneTryCount += 1;
        state.streak += 1;
        state.maxStreak = Math.max(state.maxStreak, state.streak);
        const wasFever = state.isFever;
        state.isFever = state.streak >= 5;
        const mult = state.isFever ? 1.5 : (1 + Math.min(state.streak - 1, 4) * 0.12);
        gained = Math.round((gained + 100) * mult);
        if (!wasFever && state.isFever) {
          sfx.playFeverStart();
          setToast("FEVER! 1트 신들림 (1.5배 점수!)", "ok", 1.5);
        } else if (port.type === "aux") {
          setToast("둥근 구멍이라 1트 날먹! +속도 보너스", "ok", 1.2);
        } else if (port.type === "usb_c") {
          setToast("양면의 축복! 시원하게 성공!", "ok", 1.2);
        } else if (state.streak >= 3) {
          setToast(`원샷 ${state.streak}연속! USB의 법칙 정복 중!`, "ok", 1.2);
        }
        addPopup(`+${gained} 1트!`, layout.portX, layout.portY - 40 * layout.scale, "#34d399", 28);
      } else {
        state.streak = 0;
        state.isFever = false;
        if (isThreeTry) {
          state.threeTryCount += 1;
          setToast("전설의 3트 완성! (+USB 법칙 증명)", "meme", 1.5);
          addPopup(`+${gained} 3트!`, layout.portX, layout.portY - 40 * layout.scale, "#e879f9", 28);
        } else {
          addPopup(`+${gained}`, layout.portX, layout.portY - 40 * layout.scale, "#fde047", 26);
        }
      }

      state.score += gained;
      state.totalPlugged += 1;
      sfx.playPlugSuccess(state.streak, state.isFever);
      spawnBurst(
        layout.portX,
        layout.portY,
        state.isFever ? 28 : 18,
        ["#34d399", "#fde047", "#38bdf8", "#fff"],
        state.isFever ? 250 : 190,
        "rect"
      );
      updateHUD();
    } else {
      // FAIL! Bounce back with sparks & meme toast
      port.attempts += 1;
      state.failCount += 1;
      state.streak = 0;
      state.isFever = false;
      state.timeLeft = Math.max(0, state.timeLeft - 1.0);
      state.insertAnim = "fail";
      state.insertProgress = 0;
      state.insertSuccess = false;
      state.shake = 0.85;
      state.failFlash = 0.9;
      sfx.playPlugFail();

      const msg = port.attempts === 1
        ? pick(FAIL_MSGS_1)
        : port.attempts === 2
          ? pick(FAIL_MSGS_2)
          : pick(FAIL_MSGS_3);
      setToast(`${msg} (-1.0초)`, "fail", 1.45);
      addPopup("끼익! -1초", layout.portX, layout.portY - 22 * layout.scale, "#fb7185", 26);
      spawnBurst(layout.portX, layout.portY + 14 * scaleOf(), 16, ["#fb923c", "#fde047", "#f43f5e"], 210);
      updateHUD();
    }
  }

  function scaleOf() {
    return renderer.getLayout().scale;
  }

  function startGame() {
    sfx.ensure();
    state.mode = "playing";
    state.timeLeft = ROUND_DURATION;
    state.score = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.totalPlugged = 0;
    state.oneTryCount = 0;
    state.failCount = 0;
    state.threeTryCount = 0;
    state.isFever = false;
    state.lastTickSec = 15;
    state.particles = [];
    state.popups = [];
    state.toast = null;
    state.shake = 0;
    state.failFlash = 0;
    state.successFlash = 0;

    overlayTitle.classList.add("hidden");
    overlayResult.classList.add("hidden");
    hud.classList.remove("hidden");
    controls.classList.remove("hidden");

    resizeCanvas();
    spawnNextPort();
    updateHUD();
    setToast("회전·뒤집기로 홈을 맞춰 1트에 꽂아 보세요!", "ok", 1.8);
  }

  function finishGame() {
    state.mode = "result";
    state.timeLeft = 0;
    state.isFever = false;
    sfx.playGameOver();

    const oneTryRate = state.totalPlugged > 0
      ? Math.round((state.oneTryCount / state.totalPlugged) * 100)
      : 0;

    const isNewBest = state.score > best.score || (state.score === best.score && state.score > 0 && state.maxStreak > best.maxStreak);
    if (state.score > best.score) best.score = state.score;
    if (state.maxStreak > best.maxStreak) best.maxStreak = state.maxStreak;
    if (state.oneTryCount > best.oneTry) best.oneTry = state.oneTryCount;
    saveBest(best);
    syncBestUI();

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
    const serial = String((state.score * 73 + state.totalPlugged * 19 + 1042) % 9999).padStart(4, "0");

    const baseStats = {
      score: state.score,
      plugged: state.totalPlugged,
      oneTryCount: state.oneTryCount,
      oneTryRate,
      maxStreak: state.maxStreak,
      threeTryCount: state.threeTryCount,
      dateStr,
      serial
    };
    const gradeInfo = computeGrade(baseStats);
    const fullStats = {
      ...baseStats,
      grade: gradeInfo.grade,
      rankTitle: gradeInfo.title,
      comment: gradeInfo.comment
    };
    state.lastStats = fullStats;

    // Populate result UI
    const gradeEl = $("result-grade");
    gradeEl.textContent = fullStats.grade;
    gradeEl.className = "grade-stamp" + (gradeInfo.css ? ` ${gradeInfo.css}` : "");

    $("result-new-best").classList.toggle("hidden", !isNewBest);
    $("result-rank").textContent = fullStats.rankTitle;
    $("result-comment").textContent = fullStats.comment;
    $("result-score").textContent = `${fullStats.score.toLocaleString("ko-KR")}점`;
    $("result-plugged").textContent = `${fullStats.plugged}개`;
    $("result-rate").textContent = `${fullStats.oneTryRate}%`;
    $("result-max-streak").textContent = `${fullStats.maxStreak}콤보`;
    $("result-threetry").textContent = `${fullStats.threeTryCount}회`;

    // Render preview + export 1080x1350 certificate canvases
    window.drawUSBCertificate(certPreview, fullStats);
    window.drawUSBCertificate(certExport, fullStats);

    hud.classList.add("hidden");
    controls.classList.add("hidden");
    overlayResult.classList.remove("hidden");
  }

  function downloadCertificate() {
    if (!state.lastStats) return;
    window.drawUSBCertificate(certExport, state.lastStats);
    const dataUrl = certExport.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `usb-1try-certificate-${state.lastStats.score}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    renderer.resize(rect.width, rect.height);
    const layout = renderer.getLayout();
    if (state.time === 0) {
      state.lightX = layout.portX;
      state.lightY = layout.portY;
      state.targetLightX = layout.portX;
      state.targetLightY = layout.portY;
    }
  }

  function update(dt) {
    state.time += dt;

    // Smoothly interpolate plug rotation
    if (state.port) {
      const diff = shortestAngleDelta(state.displayPlugRot, state.port.plugRot);
      state.displayPlugRot += diff * Math.min(1, dt * 18);
    }

    if (state.flipPulse > 0) state.flipPulse = Math.max(0, state.flipPulse - dt * 5.2);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3.8);
    if (state.failFlash > 0) state.failFlash = Math.max(0, state.failFlash - dt * 3.2);
    if (state.successFlash > 0) state.successFlash = Math.max(0, state.successFlash - dt * 2.4);

    // Update toast
    if (state.toast) {
      state.toast.timer -= dt;
      state.toast.alpha = state.toast.timer < 0.35 ? Math.max(0, state.toast.timer / 0.35) : 1;
      if (state.toast.timer <= 0) state.toast = null;
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Update popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    if (state.mode !== "playing") return;

    // Timer countdown
    state.timeLeft -= dt;
    const secCeil = Math.ceil(state.timeLeft);
    if (secCeil <= 10 && secCeil >= 1 && secCeil < state.lastTickSec) {
      state.lastTickSec = secCeil;
      sfx.playTick(secCeil <= 5);
    }
    if (state.timeLeft <= 0) {
      finishGame();
      return;
    }

    // Flashlight gentle idle sweep if user hasn't dragged recently (mobile-friendly!)
    const layout = renderer.getLayout();
    if (state.time - state.lastPointerTime > 1.25 && state.scene.dark > 0.25) {
      state.targetLightX = layout.portX + Math.sin(state.time * 1.4) * 58 * layout.scale;
      state.targetLightY = layout.portY + Math.cos(state.time * 1.9) * 24 * layout.scale;
    }
    state.lightX += (state.targetLightX - state.lightX) * Math.min(1, dt * 11);
    state.lightY += (state.targetLightY - state.lightY) * Math.min(1, dt * 11);

    // Observe quantum superposition port by shining flashlight over it!
    if (state.port && state.port.isQuantum && !state.port.observed) {
      const d = Math.hypot(state.lightX - layout.portX, state.lightY - layout.portY);
      if (d < 85 * layout.scale) {
        state.observeHold += dt;
        if (state.observeHold >= 0.38) {
          observeQuantumPort("손전등 관측 완료! 진짜 방향 확정!");
        }
      } else {
        state.observeHold = Math.max(0, state.observeHold - dt);
      }
    }

    // Insert / fail recoil animation
    if (state.insertAnim === "success") {
      state.insertProgress = Math.min(1, state.insertProgress + dt * 5.8);
      if (state.insertProgress >= 1) {
        spawnNextPort();
      }
    } else if (state.insertAnim === "fail") {
      state.insertProgress += dt * 7.2;
      if (state.insertProgress < 0.72) {
        state.recoilX = Math.sin(state.insertProgress * 22) * 8;
      } else if (state.insertProgress < 1.38) {
        // bounce back
        const t = (state.insertProgress - 0.72) / 0.66;
        state.recoilX = Math.sin(t * Math.PI * 3) * (1 - t) * 18;
      } else {
        state.insertAnim = "none";
        state.insertProgress = 0;
        state.recoilX = 0;
      }
    }

    // Map animation phase cleanly for renderer's 0..1 plug offset
    updateHUD();
  }

  function buildRenderState() {
    let visualProg = 0;
    if (state.insertAnim === "success") {
      visualProg = state.insertProgress;
    } else if (state.insertAnim === "fail") {
      visualProg = state.insertProgress < 0.72
        ? (state.insertProgress / 0.72) * 0.78
        : Math.max(0, 0.78 * (1 - (state.insertProgress - 0.72) / 0.66));
    }
    return {
      ...state,
      insertProgress: visualProg
    };
  }

  let lastFrameTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    update(dt);
    renderer.render(buildRenderState(), dt);
    requestAnimationFrame(loop);
  }

  // Input listeners
  function handlePointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    state.targetLightX = e.clientX - rect.left;
    state.targetLightY = e.clientY - rect.top;
    state.lastPointerTime = state.time;
  }

  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerdown", (e) => {
    if (state.mode !== "playing") return;
    handlePointerMove(e);
    if (e.button === 2) {
      flipPlug();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const layout = renderer.getLayout();
    // Clicking the port or plug attempts to insert (easy intuitive PC & touch feel!)
    if (Math.abs(y - layout.portY) < 92 * layout.scale || Math.abs(y - layout.plugY) < 62 * layout.scale) {
      tryInsert();
    }
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });

  canvas.addEventListener("wheel", (e) => {
    if (state.mode !== "playing") return;
    e.preventDefault();
    rotatePlug(e.deltaY > 0 ? 90 : -90);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (state.mode === "title" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.mode !== "playing") return;
    const k = e.code;
    if (k === "ArrowLeft" || k === "KeyQ" || k === "KeyA") {
      e.preventDefault();
      rotatePlug(-90);
    } else if (k === "ArrowRight" || k === "KeyE" || k === "KeyD" || k === "KeyR") {
      e.preventDefault();
      rotatePlug(90);
    } else if (k === "ArrowUp" || k === "ArrowDown" || k === "KeyF" || k === "KeyW" || k === "KeyS") {
      e.preventDefault();
      flipPlug();
    } else if (k === "Space" || k === "Enter") {
      e.preventDefault();
      tryInsert();
    } else if (k === "KeyM") {
      sfx.toggleMute();
      syncMuteUI();
    }
  });

  // Button bindings
  $("btn-start").addEventListener("click", startGame);
  $("btn-retry").addEventListener("click", startGame);
  $("btn-download-cert").addEventListener("click", downloadCertificate);
  $("btn-rot-ccw").addEventListener("click", () => rotatePlug(-90));
  $("btn-rot-cw").addEventListener("click", () => rotatePlug(90));
  $("btn-flip").addEventListener("click", flipPlug);
  $("btn-insert").addEventListener("click", tryInsert);

  const toggleMute = () => {
    sfx.toggleMute();
    syncMuteUI();
  };
  $("btn-mute-title").addEventListener("click", toggleMute);
  $("btn-mute-hud").addEventListener("click", toggleMute);

  window.addEventListener("resize", resizeCanvas);

  // Initialize title demo port
  state.port = { type: "usb_a", targetRot: 0, plugRot: 180, attempts: 0, isQuantum: false, observed: true };
  state.displayPlugRot = 180;
  syncMuteUI();
  syncBestUI();
  resizeCanvas();

  // Expose tiny read-only state hook for automated QA inspection (does not alter gameplay)
  window.__USB_GAME__ = {
    getState: () => ({
      mode: state.mode,
      timeLeft: Number(state.timeLeft.toFixed(2)),
      score: state.score,
      streak: state.streak,
      maxStreak: state.maxStreak,
      totalPlugged: state.totalPlugged,
      oneTryCount: state.oneTryCount,
      threeTryCount: state.threeTryCount,
      failCount: state.failCount,
      muted: sfx.muted,
      scene: state.scene ? state.scene.id : null,
      port: state.port ? { ...state.port } : null,
      best: { ...best }
    })
  };

  requestAnimationFrame(loop);
})();
