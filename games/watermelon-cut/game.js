// 수박 칼로 50:50 딱 쪼개기 - Core Game Engine
// Pure Vanilla JS, Zero external requests, Exact Ellipse Area Cutting Math
(function () {
  "use strict";

  const STORAGE_KEY = "watermelon_cut_best_v1";

  const ROUND_DEFS = [
    { type: "watermelon", label: "수박", rxScale: 1.0, ryScale: 0.9, dir: 1, speedFactor: 0.56, wobble: 0 },
    { type: "chamoe", label: "참외", rxScale: 0.92, ryScale: 0.68, dir: -1, speedFactor: 0.66, wobble: 0 },
    { type: "melon", label: "멜론", rxScale: 0.88, ryScale: 0.86, dir: 1, speedFactor: 0.78, wobble: 0.02 },
    { type: "watermelon", label: "수박", rxScale: 1.03, ryScale: 0.92, dir: -1, speedFactor: 0.88, wobble: 0 },
    { type: "chamoe", label: "참외", rxScale: 0.96, ryScale: 0.7, dir: 1, speedFactor: 0.98, wobble: 0.08 },
    { type: "melon", label: "멜론", rxScale: 0.9, ryScale: 0.88, dir: -1, speedFactor: 1.1, wobble: 0.1 },
    { type: "king", label: "왕수박", rxScale: 1.18, ryScale: 1.02, dir: 1, speedFactor: 1.16, wobble: 0.06 },
  ];

  // Exact fraction of ellipse area to the left of normalized cut u = (cutX - cx) / rx
  function ellipseLeftFraction(u) {
    if (u <= -1) return 0;
    if (u >= 1) return 1;
    return 0.5 + (u * Math.sqrt(Math.max(0, 1 - u * u)) + Math.asin(u)) / Math.PI;
  }

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (typeof data.avgError !== "number") return null;
      return data;
    } catch (_) {
      return null;
    }
  }

  function saveBest(summary) {
    const prev = loadBest();
    const isNew = !prev || summary.avgError < prev.avgError - 0.0001;
    const record = {
      avgError: isNew ? summary.avgError : prev.avgError,
      bestCutError: !prev || summary.bestCutError < prev.bestCutError ? summary.bestCutError : prev.bestCutError,
      plays: (prev && prev.plays ? prev.plays : 0) + 1,
      totalPerfect: (prev && prev.totalPerfect ? prev.totalPerfect : 0) + summary.perfectCount,
      grade: isNew ? summary.grade : prev.grade,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (_) {}
    return { record, isNew };
  }

  function getRank(avgError) {
    if (avgError <= 0.8) {
      return {
        grade: "S+",
        tierClass: "tier-Splus",
        tag: "전설 인증",
        name: "전설의 수박 칼각 신",
        desc: "눈대중이 전자저울을 이겼습니다!",
      };
    }
    if (avgError <= 1.8) {
      return {
        grade: "S",
        tierClass: "tier-S",
        tag: "장인 인증",
        name: "시장통 전설의 수박 장인",
        desc: "칼끝이 살아있는 완벽한 손목 스냅!",
      };
    }
    if (avgError <= 3.5) {
      return {
        grade: "A",
        tierClass: "tier-A",
        tag: "에이스 인증",
        name: "동네 과일가게 에이스",
        desc: "반쪽 싸움 절대 안 나는 깔끔한 칼질!",
      };
    }
    if (avgError <= 6.5) {
      return {
        grade: "B",
        tierClass: "tier-B",
        tag: "합격 인증",
        name: "무난한 집들이 칼잡이",
        desc: "형제자매끼리 안 싸울 정도의 정중앙!",
      };
    }
    if (avgError <= 12.0) {
      return {
        grade: "C",
        tierClass: "tier-C",
        tag: "수습 인증",
        name: "반찬가게 수습생",
        desc: "큰 쪽은 내 거, 작은 쪽은 동생 거!",
      };
    }
    return {
      grade: "D",
      tierClass: "tier-D",
      tag: "노력 인증",
      name: "수박 박살 전문가",
      desc: "일단 화채로 만들면 아무도 모릅니다!",
    };
  }

  function fruitPalette(type) {
    if (type === "melon") {
      return {
        rindOuter: "#5c8248",
        rindLight: "#98ba7e",
        pith: "#eef5d8",
        fleshA: "#c8f0a4",
        fleshB: "#87ca69",
        juice: "#93d872",
        seed: "#e8dfb8",
        barL: "#7ac15f",
        barR: "#bae89f",
      };
    }
    if (type === "chamoe") {
      return {
        rindOuter: "#eab007",
        rindLight: "#ffe14c",
        pith: "#fff9db",
        fleshA: "#fffdf4",
        fleshB: "#f7efcc",
        juice: "#ffd643",
        seed: "#fffdf8",
        barL: "#f5c41f",
        barR: "#fde88a",
      };
    }
    if (type === "king") {
      return {
        rindOuter: "#0f4722",
        rindLight: "#288448",
        pith: "#fffbe6",
        fleshA: "#ff5c6c",
        fleshB: "#d61e36",
        juice: "#ff3e55",
        seed: "#1c1313",
        barL: "#e62c44",
        barR: "#ff8c99",
      };
    }
    return {
      rindOuter: "#175a30",
      rindLight: "#2c8a4f",
      pith: "#f8f6e5",
      fleshA: "#ff5264",
      fleshB: "#d9253b",
      juice: "#ff4757",
      seed: "#241919",
      barL: "#ff4b5c",
      barR: "#ff99a4",
    };
  }

  class WatermelonCutGame {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");
      this.stage = document.getElementById("stage");
      this.sound = new window.SoundEngine();

      // DOM elements
      this.roundDotsEl = document.getElementById("roundDots");
      this.hudAvgEl = document.getElementById("hudAvg");
      this.comboChipEl = document.getElementById("comboChip");
      this.comboTextEl = document.getElementById("comboText");
      this.muteBtn = document.getElementById("muteBtn");
      this.soundOnIcon = document.getElementById("soundOnIcon");
      this.soundOffIcon = document.getElementById("soundOffIcon");
      this.quickRestartBtn = document.getElementById("quickRestartBtn");

      this.startOverlay = document.getElementById("startOverlay");
      this.startBestText = document.getElementById("startBestText");
      this.startBtn = document.getElementById("startBtn");

      this.resultOverlay = document.getElementById("resultOverlay");
      this.gradeMedal = document.getElementById("gradeMedal");
      this.rankTag = document.getElementById("rankTag");
      this.newRecordBadge = document.getElementById("newRecordBadge");
      this.rankName = document.getElementById("rankName");
      this.rankDesc = document.getElementById("rankDesc");
      this.resAvgError = document.getElementById("resAvgError");
      this.resBestCut = document.getElementById("resBestCut");
      this.resPerfect = document.getElementById("resPerfect");
      this.resMaxCombo = document.getElementById("resMaxCombo");
      this.resAccuracy = document.getElementById("resAccuracy");
      this.splitsStrip = document.getElementById("splitsStrip");
      this.saveCertBtn = document.getElementById("saveCertBtn");
      this.retryBtn = document.getElementById("retryBtn");
      this.copyScoreBtn = document.getElementById("copyScoreBtn");
      this.resBestStored = document.getElementById("resBestStored");

      this.tapBar = document.getElementById("tapBar");
      this.chopBtn = document.getElementById("chopBtn");
      this.toastEl = document.getElementById("toast");

      // Layout metrics
      this.width = 640;
      this.height = 480;
      this.dpr = 1;
      this.board = { x: 40, y: 200, w: 560, h: 160, surfaceY: 260 };
      this.bladeX = 320;
      this.baseFruitRadius = 64;

      // State
      this.state = "start"; // start | rolling | split | result
      this.roundIndex = 0;
      this.results = [];
      this.combo = 0;
      this.maxCombo = 0;
      this.lastSummary = null;
      this.resultLockUntil = 0;
      this.toastTimer = null;

      // Active entities
      this.fruit = null;
      this.halves = null;
      this.particles = [];
      this.stains = [];
      this.popups = [];
      this.confetti = [];
      this.knifeY = 0;
      this.knifeState = "idle"; // idle | slam | recoil
      this.knifeTimer = 0;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.flashAlpha = 0;
      this.splitTimer = 0;
      this.demoPhase = 0;
      this.hasChoppedOnce = false;

      // Expose read-only hook for automated QA debugging (safe & tiny)
      this.lastFrameTs = 0;
      this.rafId = null;

      this.initUI();
      this.resize();
      this.renderRoundDots();
      this.updateStartBest();
      this.updateMuteIcons();
      this.bindEvents();

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }

    initUI() {
      this.roundDotsEl.innerHTML = "";
      for (let i = 0; i < ROUND_DEFS.length; i++) {
        const dot = document.createElement("span");
        dot.className = "r-dot";
        dot.dataset.idx = String(i);
        this.roundDotsEl.appendChild(dot);
      }
    }

    bindEvents() {
      window.addEventListener("resize", () => this.resize());

      this.muteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.sound.toggleMute();
        this.updateMuteIcons();
        this.showToast(this.sound.muted ? "효과음 꺼짐" : "효과음 켜짐");
      });

      this.quickRestartBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.startGame();
      });

      this.startBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.startGame();
      });

      this.retryBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.startGame();
      });

      this.saveCertBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (!this.lastSummary) return;
        this.saveCertBtn.disabled = true;
        try {
          await window.CertGenerator.downloadCertificatePNG(this.lastSummary, "watermelon-cut-cert.png");
          this.showToast("수박 칼각 장인 인증서 PNG 저장 완료!");
        } catch (err) {
          this.showToast("PNG 저장 중 오류가 발생했어요.");
        } finally {
          setTimeout(() => {
            this.saveCertBtn.disabled = false;
          }, 400);
        }
      });

      this.copyScoreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!this.lastSummary) return;
        const s = this.lastSummary;
        const text = `[수박 칼로 50:50 딱 쪼개기]\n등급: ${s.grade} · ${s.rankName}\n평균 오차율: ${s.avgError.toFixed(2)}% (최고 컷 ${s.bestCutLabel})\n퍼펙트: ${s.perfectCount}/${s.totalRounds} · 최대 ${s.maxCombo}콤보\nmemezip.me`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            this.showToast("기록 텍스트가 복사되었어요!");
          }).catch(() => this.showToast("복사 권한을 확인할 수 없어요."));
        } else {
          this.showToast("클립보드 복사가 지원되지 않아요.");
        }
      });

      this.chopBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.attemptChop();
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state === "rolling") {
          e.preventDefault();
          this.attemptChop();
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key;
        if (key === "m" || key === "M") {
          this.sound.toggleMute();
          this.updateMuteIcons();
          this.showToast(this.sound.muted ? "효과음 꺼짐" : "효과음 켜짐");
          return;
        }
        if (key === "r" || key === "R") {
          if (this.state === "rolling" || this.state === "split" || this.state === "result") {
            this.startGame();
          }
          return;
        }
        if (key === " " || key === "Enter") {
          if (this.state === "start") {
            e.preventDefault();
            this.startGame();
          } else if (this.state === "rolling") {
            e.preventDefault();
            this.attemptChop();
          } else if (this.state === "result" && performance.now() > this.resultLockUntil) {
            e.preventDefault();
            this.startGame();
          }
        }
      });
    }

    resize() {
      const rect = this.stage.getBoundingClientRect();
      this.width = Math.max(300, Math.floor(rect.width));
      this.height = Math.max(320, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Compute balanced wooden chopping board geometry
      const isCompactH = this.height < 520;
      const boardW = Math.min(this.width - 28, 920);
      const boardH = Math.min(Math.max(108, this.height * 0.23), 162);
      const boardX = (this.width - boardW) / 2;
      const surfaceY = this.height * (isCompactH ? 0.59 : 0.61);
      this.board = {
        x: boardX,
        y: surfaceY - 18,
        w: boardW,
        h: boardH,
        surfaceY,
      };
      this.bladeX = this.width / 2;
      this.baseFruitRadius = Math.min(Math.max(46, Math.min(this.width * 0.14, this.height * 0.13)), 82);
    }

    updateMuteIcons() {
      this.soundOnIcon.classList.toggle("hidden", this.sound.muted);
      this.soundOffIcon.classList.toggle("hidden", !this.sound.muted);
    }

    updateStartBest() {
      const best = loadBest();
      if (best) {
        this.startBestText.textContent = `평균 ${best.avgError.toFixed(2)}% (${best.grade}등급 · ${best.plays}회 도전)`;
      } else {
        this.startBestText.textContent = "첫 도전을 기다리는 중!";
      }
    }

    renderRoundDots() {
      const dots = this.roundDotsEl.children;
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        dot.className = "r-dot";
        if (i < this.results.length) {
          const r = this.results[i];
          if (r.missed || r.error > 6.5) dot.classList.add("done-miss");
          else if (r.error <= 0.8) dot.classList.add("done-perfect");
          else if (r.error <= 3.5) dot.classList.add("done-good");
          else dot.classList.add("done-ok");
        } else if (i === this.roundIndex && (this.state === "rolling" || this.state === "split")) {
          dot.classList.add("active");
        }
      }
    }

    showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove("hidden");
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastEl.classList.add("hidden");
      }, 2200);
    }

    startGame() {
      this.sound.ensureContext();
      this.sound.playStart();
      this.results = [];
      this.roundIndex = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.particles = [];
      this.stains = [];
      this.popups = [];
      this.confetti = [];
      this.halves = null;
      this.knifeState = "idle";
      this.knifeY = 0;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.flashAlpha = 0;
      this.hudAvgEl.textContent = "--%";
      this.comboChipEl.classList.add("hidden");

      this.startOverlay.classList.add("hidden");
      this.resultOverlay.classList.add("hidden");
      this.tapBar.classList.remove("hidden");
      this.quickRestartBtn.classList.remove("hidden");
      this.chopBtn.disabled = false;

      this.spawnRoundFruit();
      this.renderRoundDots();
    }

    spawnRoundFruit() {
      const def = ROUND_DEFS[this.roundIndex];
      const rx = this.baseFruitRadius * def.rxScale;
      const ry = this.baseFruitRadius * def.ryScale;
      const startMargin = rx + 62;
      const startX = def.dir === 1 ? -startMargin : this.width + startMargin;

      // Speed calibrated relative to visible board width so PC & mobile feel equally fair!
      const travelSpan = this.width + startMargin * 2;
      const baseSpeed = travelSpan / 2.95;
      const speed = baseSpeed * def.speedFactor;

      this.fruit = {
        ...def,
        rx,
        ry,
        x: startX,
        y: this.board.surfaceY - ry + 6,
        vx: def.dir * speed,
        angle: 0,
        age: 0,
        cut: false,
      };
      this.halves = null;
      this.knifeState = "idle";
      this.knifeY = 0;
      this.chopBtn.disabled = false;
      this.state = "rolling";
      this.renderRoundDots();
    }

    attemptChop() {
      if (this.state !== "rolling" || !this.fruit || this.fruit.cut) return;
      this.hasChoppedOnce = true;
      this.chopBtn.disabled = true;
      this.fruit.cut = true;

      this.sound.playSwish();
      this.knifeState = "slam";
      this.knifeTimer = 0;

      const f = this.fruit;
      const u = (this.bladeX - f.x) / f.rx;

      if (Math.abs(u) >= 0.995) {
        // Complete swing & miss (wood board chop!)
        this.sound.playWoodMiss();
        this.shakeMag = 9;
        this.combo = 0;
        this.updateComboHUD();
        this.spawnWoodChips(this.bladeX, this.board.surfaceY);
        this.popups.push({
          x: this.bladeX,
          y: this.board.surfaceY - this.baseFruitRadius * 1.45,
          text: "허탕!",
          sub: "오차 50.0%",
          color: "#d9263a",
          life: 1.1,
          maxLife: 1.1,
        });
        this.results.push({
          type: f.type,
          label: f.label,
          leftPct: 0,
          rightPct: 100,
          error: 50.0,
          missed: true,
        });
        this.halves = null;
        this.fruit.missRollingOut = true;
        this.state = "split";
        this.splitTimer = 0.92;
        this.updateAvgHUD();
        this.renderRoundDots();
        return;
      }

      // Compute exact ellipse cross-section area!
      const leftFrac = ellipseLeftFraction(u);
      const leftPct = Math.round(leftFrac * 1000) / 10;
      const rightPct = Math.round((100 - leftPct) * 10) / 10;
      const error = Math.abs(leftFrac * 100 - 50);

      let tier = "miss";
      let badge = "쪽박 컷...";
      let badgeColor = "#d9263a";
      if (error <= 0.8) {
        tier = "perfect";
        badge = "칼각 신의 손!";
        badgeColor = "#d97706";
      } else if (error <= 1.8) {
        tier = "excellent";
        badge = "장인 칼질!";
        badgeColor = "#15803d";
      } else if (error <= 3.5) {
        tier = "great";
        badge = "깔끔한 반갈!";
        badgeColor = "#16a34a";
      } else if (error <= 6.5) {
        tier = "good";
        badge = "무난한 한 컷";
        badgeColor = "#2563eb";
      }

      if (error <= 2.5) {
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      } else {
        this.combo = 0;
      }
      this.updateComboHUD();

      this.sound.playChop(f.type, tier, this.combo);
      this.hitstopTimer = tier === "perfect" ? 0.085 : 0.055;
      this.shakeMag = tier === "perfect" ? 13 : f.type === "king" ? 12 : 8;
      this.flashAlpha = tier === "perfect" ? 0.42 : 0.18;

      // Record result
      this.results.push({
        type: f.type,
        label: f.label,
        leftPct,
        rightPct,
        error,
        missed: false,
      });

      // Spawn cut halves cleanly clipped at bladeX
      const cutOffsetLocal = this.bladeX - f.x;
      this.halves = {
        type: f.type,
        rx: f.rx,
        ry: f.ry,
        angle: f.angle,
        cutOffsetLocal,
        leftPct,
        rightPct,
        error,
        left: { x: f.x, y: f.y, vx: -95 - Math.random() * 25, vy: -90, rot: 0, vrot: -0.62 },
        right: { x: f.x, y: f.y, vx: 95 + Math.random() * 25, vy: -90, rot: 0, vrot: 0.62 },
      };

      const pal = fruitPalette(f.type);
      this.spawnJuiceBurst(this.bladeX, f.y, pal, tier === "perfect" ? 36 : 22);
      if (tier === "perfect") {
        this.spawnGoldConfetti(this.bladeX, f.y - f.ry * 0.4);
      }
      this.stains.push({
        x: this.bladeX + (Math.random() - 0.5) * 20,
        y: this.board.surfaceY + 4 + Math.random() * 14,
        rx: 26 + Math.random() * 24,
        ry: 6 + Math.random() * 4,
        color: pal.juice,
        alpha: 0.45,
      });
      if (this.stains.length > 6) this.stains.shift();

      this.popups.push({
        x: this.bladeX,
        y: f.y - f.ry - 46,
        text: badge,
        sub: `오차 ±${error.toFixed(1)}%${this.combo >= 2 ? ` · ${this.combo}콤보!` : ""}`,
        color: badgeColor,
        life: 1.25,
        maxLife: 1.25,
      });

      this.state = "split";
      this.splitTimer = 1.18;
      this.updateAvgHUD();
      this.renderRoundDots();
    }

    handleAutoMiss() {
      if (!this.fruit || this.fruit.cut) return;
      this.fruit.cut = true;
      this.combo = 0;
      this.updateComboHUD();
      this.sound.playWoodMiss();
      this.results.push({
        type: this.fruit.type,
        label: this.fruit.label,
        leftPct: 0,
        rightPct: 100,
        error: 50.0,
        missed: true,
      });
      this.popups.push({
        x: this.bladeX,
        y: this.board.surfaceY - this.baseFruitRadius * 1.45,
        text: "놓침!",
        sub: "오차 50.0%",
        color: "#d9263a",
        life: 1.0,
        maxLife: 1.0,
      });
      this.state = "split";
      this.splitTimer = 0.85;
      this.updateAvgHUD();
      this.renderRoundDots();
    }

    updateAvgHUD() {
      if (!this.results.length) {
        this.hudAvgEl.textContent = "--%";
        return;
      }
      const avg = this.results.reduce((s, r) => s + r.error, 0) / this.results.length;
      this.hudAvgEl.textContent = `${avg.toFixed(2)}%`;
    }

    updateComboHUD() {
      if (this.combo >= 2) {
        this.comboTextEl.textContent = `${this.combo}콤보!`;
        this.comboChipEl.classList.remove("hidden");
        this.comboChipEl.style.animation = "none";
        void this.comboChipEl.offsetWidth;
        this.comboChipEl.style.animation = "";
      } else {
        this.comboChipEl.classList.add("hidden");
      }
    }

    finishGame() {
      this.state = "result";
      this.resultLockUntil = performance.now() + 450;
      this.tapBar.classList.add("hidden");

      const totalRounds = this.results.length;
      const avgError = this.results.reduce((s, r) => s + r.error, 0) / totalRounds;
      const accuracy = Math.max(0, Math.min(100, 100 - avgError * 2));
      const perfectCount = this.results.filter((r) => !r.missed && r.error <= 0.8).length;

      let bestCut = this.results[0];
      for (const r of this.results) {
        if (r.error < bestCut.error) bestCut = r;
      }
      const bestCutLabel = bestCut.missed ? "허탕" : `${bestCut.leftPct.toFixed(1)} : ${bestCut.rightPct.toFixed(1)}`;
      const rank = getRank(avgError);

      const summary = {
        avgError,
        accuracy,
        perfectCount,
        totalRounds,
        maxCombo: this.maxCombo,
        bestCutError: bestCut.error,
        bestCutLabel,
        results: this.results.slice(),
        rankName: rank.name,
        rankDesc: rank.desc,
        ...rank,
      };
      this.lastSummary = summary;
      this.renderRoundDots();

      const { record, isNew } = saveBest(summary);
      this.updateStartBest();
      this.sound.playFinish(avgError <= 3.5);

      // Populate Result Modal
      this.gradeMedal.textContent = summary.grade;
      this.gradeMedal.className = `grade-medal ${summary.tierClass}`;
      this.rankTag.textContent = summary.tag;
      this.rankName.textContent = summary.name;
      this.rankDesc.textContent = summary.desc;
      this.newRecordBadge.classList.toggle("hidden", !isNew);

      this.resAvgError.textContent = `${summary.avgError.toFixed(2)}%`;
      this.resBestCut.textContent = summary.bestCutLabel;
      this.resPerfect.textContent = `${summary.perfectCount} / ${summary.totalRounds}`;
      this.resMaxCombo.textContent = `${summary.maxCombo}연속`;
      this.resAccuracy.textContent = `칼각 지수 ${summary.accuracy.toFixed(1)}점`;
      this.resBestStored.textContent = `최고 평균: ${record.avgError.toFixed(2)}%`;

      this.splitsStrip.innerHTML = "";
      this.results.forEach((r) => {
        const pal = fruitPalette(r.type);
        const row = document.createElement("div");
        row.className = "split-row";

        const label = document.createElement("span");
        label.className = "split-fruit";
        label.textContent = r.label;

        const bar = document.createElement("div");
        bar.className = "split-bar";
        if (!r.missed) {
          const left = document.createElement("div");
          left.className = "split-bar-left";
          left.style.width = `${r.leftPct}%`;
          left.style.background = pal.barL;
          const right = document.createElement("div");
          right.className = "split-bar-right";
          right.style.background = pal.barR;
          bar.appendChild(left);
          bar.appendChild(right);
        } else {
          bar.style.background = "#fecaca";
        }

        const err = document.createElement("span");
        err.className = "split-err";
        err.textContent = r.missed ? "MISS" : `±${r.error.toFixed(1)}%`;
        err.style.color = r.error <= 0.8 ? "#b77b00" : r.error <= 3.5 ? "#15803d" : "#b91c1c";

        row.appendChild(label);
        row.appendChild(bar);
        row.appendChild(err);
        this.splitsStrip.appendChild(row);
      });

      this.resultOverlay.classList.remove("hidden");
      if (avgError <= 1.8) {
        this.spawnGoldConfetti(this.width / 2, this.height * 0.35);
      }
    }

    spawnJuiceBurst(x, y, pal, count) {
      for (let i = 0; i < count; i++) {
        const isSeed = i % 5 === 0;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 130 + Math.random() * 300;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          r: isSeed ? 4.2 : 3 + Math.random() * 5.5,
          color: isSeed ? pal.seed : i % 3 === 0 ? pal.pith : pal.juice,
          isSeed,
          rot: Math.random() * Math.PI * 2,
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
        });
      }
    }

    spawnWoodChips(x, y) {
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x,
          y: y - 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 2.5 + Math.random() * 4,
          color: i % 2 === 0 ? "#c8965d" : "#e3ba88",
          isSeed: false,
          rot: Math.random() * Math.PI,
          life: 0.4 + Math.random() * 0.3,
          maxLife: 0.7,
        });
      }
    }

    spawnGoldConfetti(x, y) {
      const colors = ["#ffd166", "#ff4b5c", "#34d399", "#ffffff", "#f59e0b"];
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 140 + Math.random() * 280;
        this.confetti.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 120,
          w: 7 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          life: 1.0 + Math.random() * 0.5,
        });
      }
    }

    loop(ts) {
      if (!this.lastFrameTs) this.lastFrameTs = ts;
      const rawDt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
      if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 42);

      if (this.state === "start") {
        this.demoPhase += dt;
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        return;
      }

      // Knife animation
      if (this.knifeState === "slam") {
        this.knifeTimer += dt;
        const progress = Math.min(1, this.knifeTimer / 0.07);
        this.knifeY = progress;
        if (progress >= 1) {
          this.knifeState = "recoil";
          this.knifeTimer = 0;
        }
      } else if (this.knifeState === "recoil") {
        this.knifeTimer += dt;
        const progress = Math.min(1, this.knifeTimer / 0.34);
        this.knifeY = Math.max(0, 1 - progress * progress);
        if (progress >= 1) {
          this.knifeState = "idle";
          this.knifeY = 0;
        }
      }

      // Rolling fruit
      if (this.state === "rolling" && this.fruit) {
        const f = this.fruit;
        f.age += dt;
        const wobbleMult = f.wobble > 0 ? 1 + Math.sin(f.age * 7.2) * f.wobble : 1;
        const dx = f.vx * wobbleMult * dt;
        f.x += dx;
        f.angle += dx / f.rx;

        // Check out of bounds
        const exitPad = f.rx + 110;
        if ((f.vx > 0 && f.x > this.width + exitPad) || (f.vx < 0 && f.x < -exitPad)) {
          this.handleAutoMiss();
        }
      }

      // Split phase
      if (this.state === "split") {
        this.splitTimer -= dt;
        if (this.fruit && this.fruit.missRollingOut) {
          const dx = this.fruit.vx * dt;
          this.fruit.x += dx;
          this.fruit.angle += dx / this.fruit.rx;
        }
        if (this.halves) {
          const floorY = this.board.surfaceY - this.halves.ry + 8;
          ["left", "right"].forEach((side) => {
            const h = this.halves[side];
            h.vy += 680 * dt;
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.vx *= Math.pow(0.22, dt);
            h.rot += h.vrot * dt;
            h.vrot *= Math.pow(0.2, dt);
            if (h.y > floorY) {
              h.y = floorY;
              if (Math.abs(h.vy) > 40) h.vy = -h.vy * 0.25;
              else h.vy = 0;
            }
          });
        }
        if (this.splitTimer <= 0) {
          this.roundIndex += 1;
          if (this.roundIndex >= ROUND_DEFS.length) {
            this.finishGame();
          } else {
            this.spawnRoundFruit();
          }
        }
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 760 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += 5 * dt;
        if (p.y > this.board.surfaceY + 18) {
          p.y = this.board.surfaceY + 18;
          p.vy = -p.vy * 0.22;
          p.vx *= 0.6;
        }
      }

      // Confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.confetti.splice(i, 1);
          continue;
        }
        c.vy += 420 * dt;
        c.vx *= Math.pow(0.65, dt);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
      }

      // Popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life -= dt;
        p.y -= 24 * dt;
        if (p.life <= 0) this.popups.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;

      ctx.save();

      // Subtle screen shake
      if (this.shakeMag > 0.1) {
        const sx = (Math.random() - 0.5) * this.shakeMag;
        const sy = (Math.random() - 0.5) * this.shakeMag;
        ctx.translate(sx, sy);
      }

      // Clear & kitchen backdrop
      ctx.clearRect(-20, -20, W + 40, H + 40);
      this.drawKitchenBackdrop(ctx, W, H);
      this.drawChoppingBoard(ctx);
      this.drawBladeGuide(ctx);

      // Demo rolling watermelon on start screen
      if (this.state === "start") {
        const rx = this.baseFruitRadius * 1.02;
        const ry = this.baseFruitRadius * 0.9;
        const x = W / 2 + Math.sin(this.demoPhase * 1.35) * Math.min(180, W * 0.28);
        const y = this.board.surfaceY - ry + 6;
        const angle = (x - W / 2) / rx;
        this.drawWholeFruit(ctx, "watermelon", x, y, rx, ry, angle);
      } else if (this.state === "rolling" && this.fruit) {
        this.drawWholeFruit(ctx, this.fruit.type, this.fruit.x, this.fruit.y, this.fruit.rx, this.fruit.ry, this.fruit.angle);
        this.drawFruitTag(ctx, this.fruit);
      } else if (this.state === "split") {
        if (this.fruit && this.fruit.missRollingOut) {
          this.drawWholeFruit(ctx, this.fruit.type, this.fruit.x, this.fruit.y, this.fruit.rx, this.fruit.ry, this.fruit.angle);
        }
        if (this.halves) {
          this.drawSplitHalves(ctx, this.halves);
        }
      }

      // Gleaming cleaver blade
      this.drawCleaver(ctx);

      // Particles & confetti
      this.drawParticles(ctx);
      this.drawPopups(ctx);

      // First-round hint right above bottom tap bar
      if (this.state === "rolling" && !this.hasChoppedOnce && this.roundIndex === 0) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(20, 83, 45, 0.85)";
        ctx.font = '800 14px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
        ctx.fillText("과일 정중앙이 점선 위에 올 때 딱! 누르세요", W / 2, this.board.y + this.board.h + 26);
        ctx.restore();
      }

      // Impact flash
      if (this.flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(255, 255, 240, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    drawKitchenBackdrop(ctx, W, H) {
      // Soft sunlight cone from top
      const sun = ctx.createRadialGradient(W / 2, 0, 20, W / 2, this.board.surfaceY, Math.max(W, H) * 0.72);
      sun.addColorStop(0, "rgba(255, 252, 224, 0.92)");
      sun.addColorStop(0.55, "rgba(232, 248, 236, 0.35)");
      sun.addColorStop(1, "rgba(255, 241, 214, 0.0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);

      // Subtle kitchen tile lines on upper wall
      const wallBottom = this.board.surfaceY + 12;
      ctx.save();
      ctx.strokeStyle = "rgba(20, 83, 45, 0.055)";
      ctx.lineWidth = 1;
      const tile = 54;
      for (let x = 0; x < W; x += tile) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, wallBottom);
        ctx.stroke();
      }
      for (let y = 0; y < wallBottom; y += tile) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();

      // Table counter surface below wall
      const tableGrad = ctx.createLinearGradient(0, wallBottom - 26, 0, H);
      tableGrad.addColorStop(0, "#f1e4cd");
      tableGrad.addColorStop(0.35, "#e6d2b1");
      tableGrad.addColorStop(1, "#d7bc92");
      ctx.fillStyle = tableGrad;
      ctx.fillRect(0, wallBottom - 26, W, H - (wallBottom - 26));

      ctx.strokeStyle = "rgba(112, 75, 36, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, wallBottom - 26);
      ctx.lineTo(W, wallBottom - 26);
      ctx.stroke();
    }

    drawChoppingBoard(ctx) {
      const b = this.board;

      // Board contact shadow
      ctx.fillStyle = "rgba(56, 34, 14, 0.22)";
      this.roundRect(ctx, b.x + 6, b.y + 16, b.w, b.h, 24);
      ctx.fill();

      // Side thickness (3D depth)
      ctx.fillStyle = "#8a5a30";
      this.roundRect(ctx, b.x, b.y + 10, b.w, b.h, 22);
      ctx.fill();

      // Top oak wood face
      const wg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      wg.addColorStop(0, "#e3ba88");
      wg.addColorStop(0.28, "#d4a36e");
      wg.addColorStop(1, "#c28d56");
      ctx.fillStyle = wg;
      this.roundRect(ctx, b.x, b.y, b.w, b.h - 4, 22);
      ctx.fill();

      // Wood grain lines
      ctx.save();
      this.roundRect(ctx, b.x, b.y, b.w, b.h - 4, 22);
      ctx.clip();
      ctx.strokeStyle = "rgba(120, 72, 28, 0.14)";
      ctx.lineWidth = 2;
      for (let i = 1; i <= 7; i++) {
        const gy = b.y + (b.h / 8) * i;
        ctx.beginPath();
        ctx.moveTo(b.x, gy);
        ctx.bezierCurveTo(
          b.x + b.w * 0.3, gy + Math.sin(i) * 6,
          b.x + b.w * 0.7, gy - Math.cos(i) * 6,
          b.x + b.w, gy
        );
        ctx.stroke();
      }

      // Juice stains from previous cuts
      for (const s of this.stains) {
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Center subtle notch / cut groove on chopping board
      ctx.strokeStyle = "rgba(74, 42, 14, 0.38)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.bladeX, b.y + 8);
      ctx.lineTo(this.bladeX, b.y + b.h - 14);
      ctx.stroke();

      // Inner juice groove frame
      ctx.strokeStyle = "rgba(120, 72, 28, 0.22)";
      ctx.lineWidth = 3;
      this.roundRect(ctx, b.x + 14, b.y + 12, b.w - 28, b.h - 28, 14);
      ctx.stroke();
      ctx.restore();

      // Board highlight edge
      ctx.strokeStyle = "rgba(255, 244, 214, 0.45)";
      ctx.lineWidth = 2;
      this.roundRect(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 6, 21);
      ctx.stroke();
    }

    drawBladeGuide(ctx) {
      const cx = this.bladeX;
      const topY = 58;
      const botY = this.board.y + this.board.h - 12;

      ctx.save();
      // Dashed laser-crisp 50:50 line
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = "rgba(217, 38, 58, 0.62)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, botY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 50:50 pill right on the front edge of the chopping board
      const badgeY = this.board.y + this.board.h - 24;
      ctx.fillStyle = "#14532d";
      this.roundRect(ctx, cx - 34, badgeY - 12, 68, 22, 11);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '900 11.5px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.fillText("50 : 50", cx, badgeY - 1);

      // Small arrow triangle pointing up to the cut line
      ctx.fillStyle = "#d9263a";
      ctx.beginPath();
      ctx.moveTo(cx, this.board.surfaceY - 2);
      ctx.lineTo(cx - 7, this.board.surfaceY + 10);
      ctx.lineTo(cx + 7, this.board.surfaceY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawWholeFruit(ctx, type, x, y, rx, ry, angle) {
      // Soft contact shadow on wooden board
      ctx.save();
      ctx.fillStyle = "rgba(42, 24, 10, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x, this.board.surfaceY + 8, rx * 0.86, Math.max(8, ry * 0.16), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);

      // King watermelon golden aura
      if (type === "king") {
        ctx.save();
        ctx.shadowColor = "rgba(255, 196, 0, 0.7)";
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + 3, ry + 3, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 215, 64, 0.75)";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      // Outer ellipse clip
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();

      const pal = fruitPalette(type);
      const rg = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.1, 0, 0, Math.max(rx, ry) * 1.12);
      rg.addColorStop(0, pal.rindLight);
      rg.addColorStop(0.68, type === "chamoe" ? "#f5be0b" : pal.rindOuter);
      rg.addColorStop(1, type === "chamoe" ? "#c28804" : pal.rindOuter);
      ctx.fillStyle = rg;
      ctx.fillRect(-rx - 4, -ry - 4, rx * 2 + 8, ry * 2 + 8);

      // Rotating surface pattern!
      ctx.save();
      ctx.rotate(angle);
      if (type === "watermelon" || type === "king") {
        // Wavy dark-green tiger stripes
        ctx.strokeStyle = type === "king" ? "#092b15" : "#0e3e1e";
        ctx.lineWidth = Math.max(8, rx * 0.14);
        ctx.lineCap = "round";
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          const baseX = i * rx * 0.34;
          ctx.moveTo(baseX, -ry * 1.4);
          ctx.bezierCurveTo(
            baseX - rx * 0.12, -ry * 0.45,
            baseX + rx * 0.12, ry * 0.45,
            baseX, ry * 1.4
          );
          ctx.stroke();
        }
      } else if (type === "melon") {
        // Netted cork diamond mesh
        ctx.strokeStyle = "rgba(232, 238, 206, 0.68)";
        ctx.lineWidth = 2.6;
        const step = Math.max(16, rx * 0.3);
        for (let d = -rx * 2; d <= rx * 2; d += step) {
          ctx.beginPath();
          ctx.moveTo(d - ry * 1.3, -ry * 1.3);
          ctx.lineTo(d + ry * 1.3, ry * 1.3);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(d + ry * 1.3, -ry * 1.3);
          ctx.lineTo(d - ry * 1.3, ry * 1.3);
          ctx.stroke();
        }
      } else if (type === "chamoe") {
        // Crisp iconic white longitudinal ribs
        ctx.strokeStyle = "rgba(255, 253, 240, 0.92)";
        ctx.lineWidth = Math.max(5.5, rx * 0.085);
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          const baseY = i * ry * 0.36;
          ctx.moveTo(-rx * 1.3, baseY);
          ctx.quadraticCurveTo(0, baseY + (i * 4), rx * 1.3, baseY);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Glossy top-left shine highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.beginPath();
      ctx.ellipse(-rx * 0.32, -ry * 0.42, rx * 0.34, ry * 0.16, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Bottom inner bounce rim shadow
      const sh = ctx.createRadialGradient(0, ry * 0.1, rx * 0.4, 0, 0, Math.max(rx, ry) * 1.08);
      sh.addColorStop(0.65, "rgba(0,0,0,0)");
      sh.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = sh;
      ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

      ctx.restore(); // end clip

      // Crisp dark outline
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = type === "chamoe" ? "#9b6d00" : type === "melon" ? "#3f5d2f" : "#0b3118";
      ctx.stroke();

      // Little brown stem knob rotating slightly
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = "#5c3a1b";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -ry + 2);
      ctx.quadraticCurveTo(7, -ry - 9, 13, -ry - 5);
      ctx.stroke();
      ctx.restore();

      // Golden crown for king watermelon!
      if (type === "king") {
        ctx.save();
        ctx.translate(0, -ry - 14);
        ctx.fillStyle = "#ffd147";
        ctx.strokeStyle = "#8a5600";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-16, 8);
        ctx.lineTo(-19, -8);
        ctx.lineTo(-7, 0);
        ctx.lineTo(0, -13);
        ctx.lineTo(7, 0);
        ctx.lineTo(19, -8);
        ctx.lineTo(16, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    drawFruitTag(ctx, fruit) {
      const text = fruit.type === "king" ? "★ 특대 왕수박" : fruit.label;
      const y = fruit.y - fruit.ry - (fruit.type === "king" ? 42 : 20);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 13px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = fruit.type === "king" ? "#7c2d12" : "rgba(255,255,255,0.9)";
      this.roundRect(ctx, fruit.x - tw / 2 - 9, y - 11, tw + 18, 22, 11);
      ctx.fill();
      ctx.fillStyle = fruit.type === "king" ? "#ffe066" : "#1b2a1f";
      ctx.fillText(text, fruit.x, y);
      ctx.restore();
    }

    drawSplitHalves(ctx, halves) {
      const { type, rx, ry, cutOffsetLocal, leftPct, rightPct } = halves;
      const pal = fruitPalette(type);

      ["left", "right"].forEach((side) => {
        const h = halves[side];
        const isLeft = side === "left";

        // Shadow
        ctx.fillStyle = "rgba(42, 24, 10, 0.22)";
        ctx.beginPath();
        ctx.ellipse(h.x + (isLeft ? -rx * 0.25 : rx * 0.25), this.board.surfaceY + 8, rx * 0.44, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);

        // Clip to exact side of cutOffsetLocal
        ctx.save();
        ctx.beginPath();
        if (isLeft) {
          ctx.rect(-rx - 14, -ry - 14, cutOffsetLocal + rx + 14, ry * 2 + 28);
        } else {
          ctx.rect(cutOffsetLocal, -ry - 14, rx - cutOffsetLocal + 14, ry * 2 + 28);
        }
        ctx.clip();

        // Outer rind ellipse
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.rindOuter;
        ctx.fill();

        // Pith ring
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.9, ry * 0.88, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.pith;
        ctx.fill();

        // Juicy interior pulp cross-section
        const fg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, Math.max(rx, ry) * 0.88);
        fg.addColorStop(0, pal.fleshA);
        fg.addColorStop(1, pal.fleshB);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.81, ry * 0.78, 0, 0, Math.PI * 2);
        ctx.fillStyle = fg;
        ctx.fill();

        // Inner seed core for melon / chamoe
        if (type === "melon" || type === "chamoe") {
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.28, ry * 0.34, 0, 0, Math.PI * 2);
          ctx.fillStyle = type === "melon" ? "#f4ecd0" : "#ffecb3";
          ctx.fill();
        }

        // Cute symmetrical seeds
        ctx.fillStyle = pal.seed;
        const seedRing = type === "melon" || type === "chamoe" ? 0.16 : 0.44;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          const sx = Math.cos(a) * rx * seedRing;
          const sy = Math.sin(a) * ry * seedRing;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.2, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Crisp rind rim stroke
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = type === "chamoe" ? "#9b6d00" : type === "melon" ? "#3f5d2f" : "#0b3118";
        ctx.stroke();

        ctx.restore(); // end side clip

        // Highlight glossy cut face edge
        const halfChord = Math.sqrt(Math.max(0, 1 - Math.pow(cutOffsetLocal / rx, 2))) * ry;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cutOffsetLocal, -halfChord + 2);
        ctx.lineTo(cutOffsetLocal, halfChord - 2);
        ctx.stroke();

        ctx.restore();

        // Percentage pill above each cut half!
        const pct = isLeft ? leftPct : rightPct;
        const lx = h.x + (isLeft ? Math.min(cutOffsetLocal - 26, -rx * 0.38) : Math.max(cutOffsetLocal + 26, rx * 0.38));
        const ly = h.y - ry - 18;
        ctx.save();
        ctx.fillStyle = halves.error <= 0.8 ? "#b45309" : "#14532d";
        this.roundRect(ctx, lx - 32, ly - 13, 64, 25, 12);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = '900 13px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText(`${pct.toFixed(1)}%`, lx, ly);
        ctx.restore();
      });
    }

    drawCleaver(ctx) {
      const cx = this.bladeX;
      const idleBottomY = Math.max(76, this.board.surfaceY - this.baseFruitRadius * 2.55);
      const slamBottomY = this.board.surfaceY + 8;
      const bladeBottomY = idleBottomY + (slamBottomY - idleBottomY) * this.knifeY;

      // Subtle motion smear when slamming down!
      if (this.knifeState === "slam" && this.knifeY > 0.15) {
        ctx.save();
        const sm = ctx.createLinearGradient(0, idleBottomY, 0, bladeBottomY);
        sm.addColorStop(0, "rgba(255,255,255,0)");
        sm.addColorStop(1, "rgba(255,255,255,0.65)");
        ctx.fillStyle = sm;
        ctx.fillRect(cx - 5, idleBottomY - 30, 10, bladeBottomY - idleBottomY + 30);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, bladeBottomY);

      // Wooden handle pointing straight up
      const handleW = 14;
      const handleH = 38;
      ctx.fillStyle = "#7a441e";
      this.roundRect(ctx, -handleW / 2, -64 - handleH, handleW, handleH + 8, 5);
      ctx.fill();
      ctx.strokeStyle = "#3e1f09";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Metal bolster rivets
      ctx.fillStyle = "#d9e2ec";
      ctx.beginPath();
      ctx.arc(0, -64 - 12, 2.2, 0, Math.PI * 2);
      ctx.arc(0, -64 - 24, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Vertical Chinese cleaver blade silhouette seen edge-on (gleaming narrow front profile)
      const bg = ctx.createLinearGradient(-12, 0, 12, 0);
      bg.addColorStop(0, "#7b8a97");
      bg.addColorStop(0.45, "#f1f5f9");
      bg.addColorStop(0.55, "#ffffff");
      bg.addColorStop(1, "#64748b");
      ctx.fillStyle = bg;

      ctx.beginPath();
      ctx.moveTo(-7, -64);
      ctx.lineTo(7, -64);
      ctx.lineTo(5, -14);
      ctx.lineTo(0, 0);
      ctx.lineTo(-5, -14);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#334155";
      ctx.stroke();

      // Subtle side glint highlight when hovering
      if (this.knifeState === "idle") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.lineTo(0, -8);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isSeed) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.65, p.r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const c of this.confetti) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }
    }

    drawPopups(ctx) {
      for (const p of this.popups) {
        const t = Math.max(0, Math.min(1, p.life / p.maxLife));
        const popScale = t > 0.82 ? 1 + (1 - (t - 0.82) / 0.18) * 0.18 : 1;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 2.2);
        ctx.translate(p.x, p.y);
        ctx.scale(popScale, popScale);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.font = '900 28px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, 0, 0);

        ctx.font = '800 15px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText(p.sub, 0, 26);
        ctx.fillStyle = "#1b2a1f";
        ctx.fillText(p.sub, 0, 26);
        ctx.restore();
      }
    }

    roundRect(ctx, x, y, w, h, r) {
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
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.__WATERMELON_GAME__ = new WatermelonCutGame();
  });
})();
