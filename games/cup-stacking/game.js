/* 종이컵 쌓기 스피드 스태킹 — Pure Vanilla JS Game Logic */
(function () {
  "use strict";

  const STORAGE_KEY = "cup_stacking_records_v1";
  const PENALTY_SEC = 0.25;
  const LANE_NAMES = ["왼쪽", "중앙", "오른쪽"];
  const LANE_KEYS = ["Q", "W", "E"];

  const MODES = {
    "333": {
      id: "333",
      label: "3-3-3",
      short: "3-3-3",
      desc: "9컵 입문",
      thresholds: [3.2, 4.3, 5.8, 7.6, 10.5]
    },
    "363": {
      id: "363",
      label: "3-6-3",
      short: "3-6-3",
      desc: "12컵 공식",
      thresholds: [4.2, 5.6, 7.4, 9.8, 13.5]
    },
    "random": {
      id: "random",
      label: "랜덤 지시",
      short: "랜덤",
      desc: "순서 랜덤",
      thresholds: [4.8, 6.4, 8.5, 11.2, 15.0]
    },
    "cycle": {
      id: "cycle",
      label: "연속 사이클",
      short: "사이클",
      desc: "3-3-3 → 3-6-3",
      thresholds: [8.0, 10.5, 13.8, 18.0, 24.0]
    }
  };

  const RANKS = [
    { rank: "S+", title: "전설의 손목", comment: "손이 잔상으로만 보입니다. CCTV 돌려봐야 함.", color: "#d9462f" },
    { rank: "S",  title: "체육관 에이스", comment: "학교 종이컵 쌓기 부장 출신 확실합니다.", color: "#e88b19" },
    { rank: "A",  title: "종이컵 장인", comment: "편의점 컵라면 진열도 초고속으로 하실 듯.", color: "#1b5e4f" },
    { rank: "B",  title: "바람의 손놀림", comment: "다음 판에 살짝만 더 빨라지면 A/S 직행!", color: "#2579b8" },
    { rank: "C",  title: "두근두근 입문자", comment: "컵을 무너뜨리지 않은 것만으로도 박수 짝짝.", color: "#6c7a74" },
    { rank: "D",  title: "느긋한 티타임", comment: "종이컵에 따뜻한 차 타 드시는 여유로운 속도.", color: "#8c6d53" }
  ];

  // Layout definitions for 3-cup and 6-cup stacks (relative % coordinates)
  function getCupLayout(size, step, isMobile) {
    if (size === 3) {
      const cw = isMobile ? 34 : 58;
      const ch = isMobile ? 38 : 62;
      const nest = isMobile ? 7 : 10;
      const y0 = 6;
      const y1 = y0 + Math.round(ch * 0.86);
      const xL = 26;
      const xC = 50;
      const xR = 74;

      const cups = [];
      let ghost = null;

      if (step === 0) {
        // 3 nested cups waiting at center
        for (let i = 0; i < 3; i++) {
          cups.push({ id: i, x: xC, y: y0 + i * nest, z: 2 + i, cw, ch });
        }
        ghost = { x: xL, y: y0, cw, ch, dir: "up", label: "↑" };
      } else if (step === 1) {
        cups.push({ id: 0, x: xL, y: y0, z: 3, cw, ch });
        cups.push({ id: 1, x: xC, y: y0, z: 2, cw, ch });
        cups.push({ id: 2, x: xC, y: y0 + nest, z: 4, cw, ch });
        ghost = { x: xR, y: y0, cw, ch, dir: "up", label: "↑" };
      } else if (step === 2) {
        cups.push({ id: 0, x: xL, y: y0, z: 2, cw, ch });
        cups.push({ id: 1, x: xR, y: y0, z: 2, cw, ch });
        cups.push({ id: 2, x: xC, y: y0, z: 3, cw, ch });
        ghost = { x: xC, y: y1, cw, ch, dir: "up", label: "↑" };
      } else if (step === 3) {
        cups.push({ id: 0, x: xL, y: y0, z: 2, cw, ch });
        cups.push({ id: 1, x: xR, y: y0, z: 2, cw, ch });
        cups.push({ id: 2, x: xC, y: y1, z: 5, cw, ch });
        ghost = { x: xL, y: y0 + nest + 6, cw, ch, dir: "down", label: "↓" };
      } else if (step === 4) {
        cups.push({ id: 0, x: xL, y: y0, z: 2, cw, ch });
        cups.push({ id: 2, x: xL, y: y0 + nest, z: 4, cw, ch });
        cups.push({ id: 1, x: xR, y: y0, z: 2, cw, ch });
        ghost = { x: xC, y: y0 + nest * 2, cw, ch, dir: "down", label: "↓" };
      } else {
        for (let i = 0; i < 3; i++) {
          cups.push({ id: i, x: xC, y: y0 + i * nest, z: 2 + i, cw, ch });
        }
      }
      return { cups, ghost };
    }

    // 6-cup pyramid (center lane)
    const cw = isMobile ? 27 : 54;
    const ch = isMobile ? 31 : 52;
    const nest = isMobile ? 5.5 : 8.5;
    const y0 = 6;
    const y1 = y0 + Math.round(ch * 0.85);
    const y2 = y1 + Math.round(ch * 0.85);
    const xL = 20;
    const xC = 50;
    const xR = 80;
    const xML = 35;
    const xMR = 65;

    const cups = [];
    let ghost = null;

    if (step === 0) {
      for (let i = 0; i < 6; i++) {
        cups.push({ id: i, x: xC, y: y0 + i * nest, z: 2 + i, cw, ch });
      }
      ghost = { x: xL, y: y0, cw, ch, dir: "up", label: "↑" };
    } else if (step >= 1 && step <= 6) {
      const placed = [
        { x: xL, y: y0, z: 2 },
        { x: xC, y: y0, z: 2 },
        { x: xR, y: y0, z: 2 },
        { x: xML, y: y1, z: 4 },
        { x: xMR, y: y1, z: 4 },
        { x: xC, y: y2, z: 6 }
      ];
      const remaining = 6 - step;
      for (let i = 0; i < remaining; i++) {
        cups.push({ id: 5 - i, x: xC, y: y0 + i * nest, z: 1 + (i * 0.2), cw, ch });
      }
      for (let p = 0; p < step; p++) {
        cups.push({ id: p, x: placed[p].x, y: placed[p].y, z: placed[p].z + p * 0.1, cw, ch });
      }
      if (step < 6) {
        const g = placed[step];
        ghost = { x: g.x, y: g.y, cw, ch, dir: "up", label: "↑" };
      } else {
        ghost = { x: xL, y: y0 + nest * 2, cw, ch, dir: "down", label: "↓" };
      }
    } else if (step === 7) {
      // Top & mid-left collapsed left (3), mid-right collapsed right (2), base center waiting (1)
      cups.push({ id: 0, x: xL, y: y0, z: 2, cw, ch });
      cups.push({ id: 3, x: xL, y: y0 + nest, z: 3, cw, ch });
      cups.push({ id: 5, x: xL, y: y0 + nest * 2, z: 4, cw, ch });
      cups.push({ id: 1, x: xC, y: y0, z: 2, cw, ch });
      cups.push({ id: 2, x: xR, y: y0, z: 2, cw, ch });
      cups.push({ id: 4, x: xR, y: y0 + nest, z: 3, cw, ch });
      ghost = { x: xR, y: y0 + nest * 2, cw, ch, dir: "down", label: "↓" };
    } else if (step === 8) {
      // Two neat stacks of 3 left & 3 right
      for (let i = 0; i < 3; i++) {
        cups.push({ id: i, x: xL, y: y0 + i * nest, z: 2 + i, cw, ch });
      }
      for (let i = 0; i < 3; i++) {
        cups.push({ id: 3 + i, x: xR, y: y0 + i * nest, z: 2 + i, cw, ch });
      }
      ghost = { x: xC, y: y0 + nest * 3, cw, ch, dir: "down", label: "↓" };
    } else {
      for (let i = 0; i < 6; i++) {
        cups.push({ id: i, x: xC, y: y0 + i * nest, z: 2 + i, cw, ch });
      }
    }
    return { cups, ghost };
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function buildTasksForRound(sizes, upOrder, downOrder) {
    const tasks = [];
    upOrder.forEach((lane) => {
      const size = sizes[lane];
      const moves = size === 3 ? 3 : 6;
      tasks.push({ lane, phase: "up", size, moves });
    });
    downOrder.forEach((lane) => {
      const size = sizes[lane];
      const moves = size === 3 ? 2 : 3;
      tasks.push({ lane, phase: "down", size, moves });
    });
    return tasks;
  }

  function formatDateKR(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function formatFileStamp(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  }

  class CupStackingGame {
    constructor() {
      this.audio = new window.CupAudio();
      this.store = this.loadStore();
      this.mode = "333";
      this.theme = this.store.theme || "kraft";
      this.audio.setMuted(!!this.store.muted);

      // Runtime state
      this.state = "ready"; // ready | running | stop_ready | finished
      this.startTime = 0;
      this.endTime = 0;
      this.rafId = 0;
      this.mistakes = 0;
      this.penaltySec = 0;
      this.completedMoves = 0;
      this.totalCupMoves = 0;
      this.combo = 0;
      this.lastFinishedPayload = null;

      // Sub-round management (for cycle mode: [3-3-3, 3-6-3])
      this.rounds = [];
      this.roundIndex = 0;
      this.laneSizes = [3, 3, 3];
      this.laneSteps = [0, 0, 0];
      this.tasks = [];
      this.taskIndex = 0;
      this.taskProgress = 0;
      this.isMobile = window.innerWidth <= 600;

      this.cacheEls();
      this.applyTheme(this.theme);
      this.bindEvents();
      this.syncMuteUI();
      this.updateModeBestBadges();
      this.setupMode(this.mode);
    }

    cacheEls() {
      this.modeChips = Array.from(document.querySelectorAll(".mode-chip"));
      this.swatches = Array.from(document.querySelectorAll(".swatch"));
      this.muteBtn = document.getElementById("muteBtn");
      this.resetBtn = document.getElementById("resetBtn");

      this.timerBlock = document.getElementById("timerBlock");
      this.timerDisplay = document.getElementById("timerDisplay");
      this.phasePill = document.getElementById("phasePill");
      this.bestDisplay = document.getElementById("bestDisplay");
      this.penaltyToast = document.getElementById("penaltyToast");

      this.cpsDisplay = document.getElementById("cpsDisplay");
      this.mistakeDisplay = document.getElementById("mistakeDisplay");
      this.penaltyDisplay = document.getElementById("penaltyDisplay");

      this.instBadge = document.getElementById("instBadge");
      this.instText = document.getElementById("instText");
      this.instStep = document.getElementById("instStep");
      this.sequenceStrip = document.getElementById("sequenceStrip");

      this.stackMat = document.getElementById("stackMat");
      this.matBanner = document.getElementById("matBanner");
      this.lanesEl = document.getElementById("lanes");
      this.laneBtns = [0, 1, 2].map((i) => document.querySelector(`.lane[data-lane="${i}"]`));
      this.cupStages = [0, 1, 2].map((i) => document.getElementById(`cupStage${i}`));
      this.laneBadges = [0, 1, 2].map((i) => document.getElementById(`laneBadge${i}`));
      this.laneDots = [0, 1, 2].map((i) => document.getElementById(`laneDots${i}`));
      this.laneStatuses = [0, 1, 2].map((i) => document.getElementById(`laneStatus${i}`));
      this.particlesLayer = document.getElementById("particlesLayer");

      this.timerPad = document.getElementById("timerPad");
      this.padMainText = document.getElementById("padMainText");
      this.padSubText = document.getElementById("padSubText");

      this.resultOverlay = document.getElementById("resultOverlay");
      this.confettiLayer = document.getElementById("confettiLayer");
      this.newBestBadge = document.getElementById("newBestBadge");
      this.resultModeTag = document.getElementById("resultModeTag");
      this.resultRank = document.getElementById("resultRank");
      this.resultTitle = document.getElementById("resultTitle");
      this.resultComment = document.getElementById("resultComment");
      this.resultTime = document.getElementById("resultTime");
      this.resultBreakdown = document.getElementById("resultBreakdown");
      this.resultBest = document.getElementById("resultBest");
      this.resultCps = document.getElementById("resultCps");
      this.resultMistakes = document.getElementById("resultMistakes");
      this.resultPlays = document.getElementById("resultPlays");
      this.historyBox = document.getElementById("historyBox");
      this.historyList = document.getElementById("historyList");
      this.saveCardBtn = document.getElementById("saveCardBtn");
      this.retryBtn = document.getElementById("retryBtn");
      this.closeResultBtn = document.getElementById("closeResultBtn");
      this.saveFeedback = document.getElementById("saveFeedback");
    }

    loadStore() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            parsed.modes = parsed.modes || {};
            return parsed;
          }
        }
      } catch (e) {
        // Ignore storage errors
      }
      return { theme: "kraft", muted: false, modes: {} };
    }

    saveStore() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store));
      } catch (e) {
        // Ignore storage errors
      }
    }

    getModeRecord(modeId) {
      return this.store.modes[modeId] || {
        bestSec: null,
        plays: 0,
        history: []
      };
    }

    bindEvents() {
      this.modeChips.forEach((chip) => {
        chip.addEventListener("click", () => {
          const modeId = chip.dataset.mode;
          if (modeId) this.setupMode(modeId);
        });
      });

      this.swatches.forEach((sw) => {
        sw.addEventListener("click", () => {
          this.applyTheme(sw.dataset.theme);
          this.audio.playCupUp(2, 0);
        });
      });

      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.store.muted = muted;
        this.saveStore();
        this.syncMuteUI();
      });

      this.resetBtn.addEventListener("click", () => this.setupMode(this.mode));

      this.laneBtns.forEach((btn, idx) => {
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.handleLaneInput(idx);
        });
      });

      this.timerPad.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.handlePadInput();
      });

      this.retryBtn.addEventListener("click", () => {
        this.hideResult();
        this.setupMode(this.mode);
      });

      this.closeResultBtn.addEventListener("click", () => {
        this.hideResult();
      });

      this.saveCardBtn.addEventListener("click", () => this.downloadRecordCard());

      this.resultOverlay.addEventListener("click", (e) => {
        if (e.target === this.resultOverlay) {
          this.hideResult();
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();

        if (key === "m") {
          const muted = this.audio.toggleMute();
          this.store.muted = muted;
          this.saveStore();
          this.syncMuteUI();
          return;
        }
        if (key === "r") {
          e.preventDefault();
          this.hideResult();
          this.setupMode(this.mode);
          return;
        }
        if (key === "escape" && !this.resultOverlay.hidden) {
          this.hideResult();
          return;
        }

        if (this.state === "finished" && !this.resultOverlay.hidden) {
          if (key === " " || key === "enter") {
            e.preventDefault();
            this.hideResult();
            this.setupMode(this.mode);
          }
          return;
        }

        if (key === "q" || key === "a" || key === "1" || key === "arrowleft") {
          e.preventDefault();
          this.handleLaneInput(0);
        } else if (key === "w" || key === "s" || key === "2" || key === "arrowdown" || key === "arrowup") {
          e.preventDefault();
          this.handleLaneInput(1);
        } else if (key === "e" || key === "d" || key === "3" || key === "arrowright") {
          e.preventDefault();
          this.handleLaneInput(2);
        } else if (key === " " || key === "enter") {
          e.preventDefault();
          this.handlePadInput();
        }
      });

      window.addEventListener("resize", () => {
        const nowMobile = window.innerWidth <= 600;
        if (nowMobile !== this.isMobile) {
          this.isMobile = nowMobile;
          this.renderAllLanes(false);
        }
      });
    }

    applyTheme(theme) {
      const valid = ["kraft", "mint", "berry", "soda"].includes(theme) ? theme : "kraft";
      this.theme = valid;
      document.documentElement.setAttribute("data-cup-theme", valid);
      this.swatches.forEach((sw) => {
        sw.classList.toggle("is-active", sw.dataset.theme === valid);
      });
      this.store.theme = valid;
      this.saveStore();
    }

    syncMuteUI() {
      const onIcon = this.muteBtn.querySelector(".sound-on");
      const offIcon = this.muteBtn.querySelector(".sound-off");
      if (onIcon) onIcon.hidden = this.audio.muted;
      if (offIcon) offIcon.hidden = !this.audio.muted;
      this.muteBtn.classList.toggle("is-muted", this.audio.muted);
    }

    updateModeBestBadges() {
      Object.keys(MODES).forEach((modeId) => {
        const el = document.querySelector(`.chip-best[data-best="${modeId}"]`);
        if (!el) return;
        const rec = this.getModeRecord(modeId);
        el.textContent = rec.bestSec !== null ? `${rec.bestSec.toFixed(3)}s` : "—";
      });
      const currentRec = this.getModeRecord(this.mode);
      this.bestDisplay.textContent = currentRec.bestSec !== null ? `${currentRec.bestSec.toFixed(3)}s` : "—";
    }

    buildRounds(modeId) {
      if (modeId === "333") {
        return [{ label: "3-3-3", sizes: [3, 3, 3], up: [0, 1, 2], down: [0, 1, 2] }];
      }
      if (modeId === "363") {
        return [{ label: "3-6-3", sizes: [3, 6, 3], up: [0, 1, 2], down: [0, 1, 2] }];
      }
      if (modeId === "random") {
        const up = shuffle([0, 1, 2]);
        const down = shuffle([0, 1, 2]);
        // Guarantee it isn't always identical to boring 0-1-2 up & down
        if (up.join("") === "012" && down.join("") === "012") {
          up.reverse();
        }
        return [{ label: "랜덤 3-6-3", sizes: [3, 6, 3], up, down }];
      }
      // cycle: 3-3-3 followed immediately by 3-6-3
      return [
        { label: "3-3-3", sizes: [3, 3, 3], up: [0, 1, 2], down: [0, 1, 2] },
        { label: "3-6-3", sizes: [3, 6, 3], up: [0, 1, 2], down: [0, 1, 2] }
      ];
    }

    setupMode(modeId) {
      cancelAnimationFrame(this.rafId);
      this.mode = MODES[modeId] ? modeId : "333";
      this.modeChips.forEach((chip) => {
        const active = chip.dataset.mode === this.mode;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-selected", active ? "true" : "false");
      });

      this.state = "ready";
      this.startTime = 0;
      this.endTime = 0;
      this.mistakes = 0;
      this.penaltySec = 0;
      this.completedMoves = 0;
      this.combo = 0;

      this.rounds = this.buildRounds(this.mode);
      this.roundIndex = 0;
      this.totalCupMoves = this.rounds.reduce((sum, r) => {
        return sum + r.sizes.reduce((rs, s) => rs + (s === 3 ? 5 : 9), 0);
      }, 0);

      this.loadRound(0);
      this.updateModeBestBadges();
      this.hideResult();
      this.updateTimerText(0);
      this.cpsDisplay.textContent = "0.0";
      this.mistakeDisplay.textContent = "0";
      this.penaltyDisplay.textContent = "+0.00";
      this.laneBtns.forEach((btn) => btn.classList.remove("is-wrong"));
      this.renderUI(false);
    }

    loadRound(idx) {
      const round = this.rounds[idx];
      this.laneSizes = round.sizes.slice();
      this.laneSteps = [0, 0, 0];
      this.tasks = buildTasksForRound(round.sizes, round.up, round.down);
      this.taskIndex = 0;
      this.taskProgress = 0;
      this.lanesEl.classList.toggle("is-363", round.sizes[1] === 6);
    }

    getCurrentTask() {
      return this.tasks[this.taskIndex] || null;
    }

    startTimerIfNeeded() {
      if (this.state === "ready") {
        this.state = "running";
        this.startTime = performance.now();
        this.audio.playStart();
        this.tick();
      }
    }

    tick() {
      if (this.state !== "running" && this.state !== "stop_ready") return;
      const elapsed = (performance.now() - this.startTime) / 1000;
      this.updateTimerText(elapsed + this.penaltySec);
      const cps = elapsed > 0.08 ? this.completedMoves / elapsed : 0;
      this.cpsDisplay.textContent = cps.toFixed(1);
      this.rafId = requestAnimationFrame(() => this.tick());
    }

    updateTimerText(sec) {
      this.timerDisplay.innerHTML = `${sec.toFixed(3)}<span class="timer-unit">s</span>`;
    }

    flashBanner(text) {
      this.matBanner.textContent = text;
      this.matBanner.classList.remove("show");
      void this.matBanner.offsetWidth;
      this.matBanner.classList.add("show");
    }

    spawnParticles(laneIdx, color) {
      const stageRect = this.cupStages[laneIdx].getBoundingClientRect();
      const matRect = this.stackMat.getBoundingClientRect();
      const cx = stageRect.left - matRect.left + stageRect.width * 0.5;
      const cy = stageRect.top - matRect.top + stageRect.height * 0.52;

      for (let i = 0; i < 6; i++) {
        const el = document.createElement("span");
        el.className = "puff";
        const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
        const dist = 24 + Math.random() * 24;
        el.style.left = `${cx}px`;
        el.style.top = `${cy}px`;
        el.style.background = color;
        el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
        el.style.setProperty("--dy", `${Math.sin(angle) * dist - 8}px`);
        this.particlesLayer.appendChild(el);
        setTimeout(() => el.remove(), 420);
      }
    }

    triggerMistake(laneIdx) {
      this.mistakes += 1;
      this.penaltySec += PENALTY_SEC;
      this.combo = 0;
      this.mistakeDisplay.textContent = String(this.mistakes);
      this.penaltyDisplay.textContent = `+${this.penaltySec.toFixed(2)}`;
      this.audio.playMistake();

      const lane = this.laneBtns[laneIdx];
      if (lane) {
        lane.classList.remove("is-wrong");
        void lane.offsetWidth;
        lane.classList.add("is-wrong");
        clearTimeout(lane._wrongTimer);
        lane._wrongTimer = setTimeout(() => lane.classList.remove("is-wrong"), 320);
      }

      this.timerBlock.classList.add("is-penalty");
      this.penaltyToast.textContent = `+${PENALTY_SEC.toFixed(2)}s 삐끗!`;
      this.penaltyToast.classList.remove("show");
      void this.penaltyToast.offsetWidth;
      this.penaltyToast.classList.add("show");
      setTimeout(() => this.timerBlock.classList.remove("is-penalty"), 260);
    }

    handleLaneInput(laneIdx) {
      if (this.state === "finished") return;

      if (this.state === "stop_ready") {
        // Gentle nudge: finish pad is ready!
        this.timerPad.focus({ preventScroll: true });
        this.finishRun();
        return;
      }

      const task = this.getCurrentTask();
      if (!task) return;

      // Start clock on very first correct cup tap (ignore mis-click before start or nudge visually)
      if (task.lane !== laneIdx) {
        if (this.state === "ready") {
          const lane = this.laneBtns[laneIdx];
          lane.classList.remove("is-wrong");
          void lane.offsetWidth;
          lane.classList.add("is-wrong");
          clearTimeout(lane._wrongTimer);
          lane._wrongTimer = setTimeout(() => lane.classList.remove("is-wrong"), 320);
          this.audio.playMistake();
          return;
        }
        this.triggerMistake(laneIdx);
        return;
      }

      this.startTimerIfNeeded();

      // Tactile press pulse
      const btn = this.laneBtns[laneIdx];
      btn.classList.add("is-pressed");
      setTimeout(() => btn.classList.remove("is-pressed"), 75);

      // Advance step
      this.laneSteps[laneIdx] += 1;
      this.taskProgress += 1;
      this.completedMoves += 1;
      this.combo += 1;

      if (task.phase === "up") {
        this.audio.playCupUp(this.taskProgress, this.combo);
        this.spawnParticles(laneIdx, "#f4b428");
      } else {
        this.audio.playCupDown(this.taskProgress);
        this.spawnParticles(laneIdx, "#6bd0ff");
      }

      // Check task completion
      if (this.taskProgress >= task.moves) {
        this.taskIndex += 1;
        this.taskProgress = 0;

        if (this.taskIndex >= this.tasks.length) {
          // Round finished!
          if (this.roundIndex + 1 < this.rounds.length) {
            this.roundIndex += 1;
            this.loadRound(this.roundIndex);
            this.audio.playCycleShift();
            this.flashBanner("3-6-3 전환! 계속 쌓기!");
          } else {
            this.state = "stop_ready";
            this.audio.playStackComplete();
            this.flashBanner("스톱 매트 터치!");
          }
        } else {
          const nextTask = this.getCurrentTask();
          if (nextTask && nextTask.phase === "down" && task.phase === "up") {
            this.audio.playStackComplete();
            this.flashBanner("내리기(DOWN) 시작!");
          }
        }
      }

      this.renderUI(true, laneIdx);
    }

    handlePadInput() {
      if (this.state === "stop_ready") {
        this.finishRun();
      } else if (this.state === "ready") {
        // Pressing pad while ready highlights the first active lane and plays a subtle nudge
        const task = this.getCurrentTask();
        if (task) {
          this.handleLaneInput(task.lane);
        }
      }
    }

    finishRun() {
      if (this.state !== "stop_ready") return;
      this.state = "finished";
      this.endTime = performance.now();
      cancelAnimationFrame(this.rafId);

      const rawSec = Math.max(0.05, (this.endTime - this.startTime) / 1000);
      const finalSec = rawSec + this.penaltySec;
      const cps = this.completedMoves / rawSec;

      this.updateTimerText(finalSec);
      this.cpsDisplay.textContent = cps.toFixed(1);

      const modeCfg = MODES[this.mode];
      let rankIdx = modeCfg.thresholds.findIndex((t) => finalSec <= t);
      if (rankIdx === -1) rankIdx = RANKS.length - 1;
      const rankObj = RANKS[rankIdx];

      // Save record
      const rec = this.getModeRecord(this.mode);
      const isNewBest = rec.bestSec === null || finalSec < rec.bestSec;
      if (isNewBest) {
        rec.bestSec = finalSec;
      }
      rec.plays += 1;
      rec.history = [{ sec: finalSec, mistakes: this.mistakes, ts: Date.now() }, ...(rec.history || [])].slice(0, 6);
      this.store.modes[this.mode] = rec;
      this.saveStore();
      this.updateModeBestBadges();

      this.audio.playFinish(isNewBest);

      const now = new Date();
      this.lastFinishedPayload = {
        mode: this.mode,
        modeLabel: modeCfg.label,
        rawSec,
        penaltySec: this.penaltySec,
        finalSec,
        bestSec: rec.bestSec,
        cps,
        mistakes: this.mistakes,
        plays: rec.plays,
        isNewBest,
        rank: rankObj.rank,
        rankTitle: rankObj.title,
        rankComment: rankObj.comment,
        rankColor: rankObj.color,
        theme: this.theme,
        dateText: formatDateKR(now),
        fileStamp: formatFileStamp(now),
        history: rec.history
      };

      this.renderUI(false);
      this.showResult(this.lastFinishedPayload);
    }

    showResult(payload) {
      this.newBestBadge.hidden = !payload.isNewBest;
      this.resultModeTag.textContent = payload.modeLabel;
      this.resultRank.textContent = payload.rank;
      this.resultRank.style.background = payload.rankColor;
      this.resultTitle.textContent = payload.rankTitle;
      this.resultComment.textContent = payload.rankComment;
      this.resultTime.textContent = `${payload.finalSec.toFixed(3)}s`;
      this.resultBreakdown.textContent = `순수 ${payload.rawSec.toFixed(3)}s + 페널티 ${payload.penaltySec.toFixed(2)}s`;
      this.resultBest.textContent = `${payload.bestSec.toFixed(3)}s`;
      this.resultCps.textContent = `${payload.cps.toFixed(1)}/s`;
      this.resultMistakes.textContent = `${payload.mistakes}회`;
      this.resultPlays.textContent = `${payload.plays}회`;
      this.saveFeedback.textContent = "";

      if (payload.history && payload.history.length > 0) {
        this.historyBox.hidden = false;
        this.historyList.innerHTML = payload.history
          .map((h, i) => `<span class="hist-pill ${i === 0 ? "is-latest" : ""}">${h.sec.toFixed(3)}s${h.mistakes ? ` · 실수${h.mistakes}` : ""}</span>`)
          .join("");
      } else {
        this.historyBox.hidden = true;
      }

      this.resultOverlay.hidden = false;
      this.spawnConfetti(payload.isNewBest ? 36 : 20);
    }

    hideResult() {
      this.resultOverlay.hidden = true;
      this.confettiLayer.innerHTML = "";
    }

    spawnConfetti(count) {
      this.confettiLayer.innerHTML = "";
      const colors = ["#e86446", "#f4b428", "#22b573", "#2596d4", "#ff7aa2"];
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        el.className = "confetti";
        el.style.left = `${8 + Math.random() * 84}%`;
        el.style.background = colors[i % colors.length];
        el.style.setProperty("--cx", `${(Math.random() - 0.5) * 140}px`);
        el.style.setProperty("--rot", `${(Math.random() > 0.5 ? 1 : -1) * (240 + Math.random() * 360)}deg`);
        el.style.animationDelay = `${Math.random() * 0.25}s`;
        this.confettiLayer.appendChild(el);
      }
    }

    async downloadRecordCard() {
      if (!this.lastFinishedPayload) return;
      this.saveCardBtn.disabled = true;
      this.saveFeedback.textContent = "기록증 PNG 생성 중...";
      try {
        const blob = await window.CupRecordCard.generateRecordCardBlob(this.lastFinishedPayload);
        if (!blob) throw new Error("Blob failed");
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cup-stacking-${this.lastFinishedPayload.mode}-${this.lastFinishedPayload.fileStamp}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        this.saveFeedback.textContent = "기록증 PNG(1080×1350)가 저장되었습니다!";
      } catch (err) {
        this.saveFeedback.textContent = "이미지 생성에 실패했습니다. 다시 시도해 주세요.";
      } finally {
        this.saveCardBtn.disabled = false;
      }
    }

    renderUI(animateCups, animatedLane) {
      const task = this.getCurrentTask();

      // Phase pill & instruction bar
      this.phasePill.className = "phase-pill";
      this.instBadge.className = "inst-badge";
      this.timerPad.className = "timer-pad";
      this.stackMat.dataset.phase = this.state;

      const roundPrefix = this.rounds.length > 1 ? `[${this.roundIndex + 1}/2 · ${this.rounds[this.roundIndex].label}] ` : "";

      if (this.state === "ready") {
        this.phasePill.textContent = "출발 대기";
        this.instBadge.textContent = "준비";
        this.instText.textContent = `${roundPrefix}${LANE_NAMES[task.lane]} 구역(${LANE_KEYS[task.lane]})을 눌러 바로 출발!`;
        this.padMainText.textContent = "첫 구역을 눌러 출발!";
        this.padSubText.textContent = "터치 · 클릭 · 키보드 Q / W / E";
      } else if (this.state === "running" && task) {
        const isUp = task.phase === "up";
        this.phasePill.textContent = isUp ? "올리기 UP" : "내리기 DOWN";
        this.phasePill.classList.add(isUp ? "is-up" : "is-down");
        this.instBadge.textContent = isUp ? "↑ 쌓기" : "↓ 내리기";
        this.instBadge.classList.add(isUp ? "is-up" : "is-down");
        this.instText.textContent = `${roundPrefix}${LANE_NAMES[task.lane]} ${task.size}컵 · ${isUp ? "피라미드 쌓기" : "한 줄로 내리기"} (${this.taskProgress}/${task.moves})`;
        this.timerPad.classList.add("is-running");
        this.padMainText.textContent = "스태킹 진행 중...";
        this.padSubText.textContent = `지금: ${LANE_NAMES[task.lane]} (${LANE_KEYS[task.lane]}) · 재시작 R`;
      } else if (this.state === "stop_ready") {
        this.phasePill.textContent = "피니시!";
        this.phasePill.classList.add("is-stop");
        this.instBadge.textContent = "✋ 정지";
        this.instBadge.classList.add("is-stop");
        this.instText.textContent = "초록 스톱 매트(또는 Space)를 터치해 기록을 멈추세요!";
        this.timerPad.classList.add("is-ready-stop");
        this.padMainText.textContent = "✋ 스톱 매트 터치! (Space / 클릭)";
        this.padSubText.textContent = "누르는 순간 기록이 확정됩니다";
      } else if (this.state === "finished") {
        this.phasePill.textContent = "완주!";
        this.phasePill.classList.add("is-done");
        this.instBadge.textContent = "완료";
        this.instText.textContent = "기록증을 저장하거나 R / 다시 도전으로 신기록에 도전하세요!";
        this.padMainText.textContent = "완주 완료!";
        this.padSubText.textContent = "R 키 또는 상단 ↻ 버튼으로 재시작";
      }

      this.instStep.textContent = `${this.completedMoves} / ${this.totalCupMoves}`;

      // Sequence strip
      const seqHtml = this.tasks
        .map((t, idx) => {
          const isCurrent = this.state !== "stop_ready" && this.state !== "finished" && idx === this.taskIndex;
          const isDone = idx < this.taskIndex || this.state === "stop_ready" || this.state === "finished";
          const cls = [
            "seq-chip",
            isDone ? "is-done" : "",
            isCurrent ? `is-current is-${t.phase}` : ""
          ].filter(Boolean).join(" ");
          return `<span class="${cls}">${t.phase === "up" ? "↑" : "↓"} ${LANE_NAMES[t.lane]}</span>`;
        })
        .join("") +
        `<span class="seq-chip ${this.state === "stop_ready" ? "is-current is-stop" : (this.state === "finished" ? "is-done" : "")}">✋ 정지</span>`;
      this.sequenceStrip.innerHTML = seqHtml;

      this.renderAllLanes(animateCups, animatedLane);
    }

    renderAllLanes(animateCups, animatedLane) {
      const task = this.getCurrentTask();
      const canShowActive = this.state === "ready" || this.state === "running";

      for (let i = 0; i < 3; i++) {
        const size = this.laneSizes[i];
        const step = this.laneSteps[i];
        const upMoves = size === 3 ? 3 : 6;
        const totalMoves = size === 3 ? 5 : 9;
        const isCurrent = canShowActive && task && task.lane === i;
        const isDownDone = step >= totalMoves;
        const isUpDone = step >= upMoves && step < totalMoves;

        const btn = this.laneBtns[i];
        btn.classList.remove("is-active-up", "is-active-down", "is-complete");
        if (isCurrent) {
          btn.classList.add(task.phase === "up" ? "is-active-up" : "is-active-down");
          this.laneBadges[i].textContent = task.phase === "up" ? "↑ 쌓기" : "↓ 내리기";
        } else if (isDownDone) {
          btn.classList.add("is-complete");
          this.laneBadges[i].textContent = "완료 ✓";
        } else if (isUpDone) {
          this.laneBadges[i].textContent = this.isMobile ? "쌓기✓" : "피라미드 ✓";
        } else {
          this.laneBadges[i].textContent = "대기";
        }

        // Progress dots
        let dotsHtml = "";
        for (let d = 0; d < totalMoves; d++) {
          let cls = "dot";
          if (d < step) {
            cls += d < upMoves ? " is-up" : " is-down";
          }
          if (isDownDone) cls = "dot is-done";
          dotsHtml += `<span class="${cls}"></span>`;
        }
        this.laneDots[i].innerHTML = dotsHtml;
        this.laneStatuses[i].textContent = `${step}/${totalMoves}`;

        // Render cups in stage
        const layout = getCupLayout(size, step, this.isMobile);
        const stage = this.cupStages[i];
        const parts = [];

        layout.cups.forEach((cup) => {
          const isEntering = animateCups && animatedLane === i && cup.id === layout.cups.length - 1;
          parts.push(
            `<div class="cup ${isEntering ? "is-entering" : ""}" style="--x:${cup.x}%;--y:${cup.y}px;--cw:${cup.cw}px;--ch:${cup.ch}px;--z:${Math.round(cup.z * 10)};">` +
              `<div class="cup-body">` +
                `<div class="cup-stripe-1"></div>` +
                `<div class="cup-stripe-2"></div>` +
                `<div class="cup-rim"></div>` +
              `</div>` +
            `</div>`
          );
        });

        if (isCurrent && layout.ghost) {
          const g = layout.ghost;
          parts.push(
            `<div class="cup-ghost ${g.dir === "down" ? "is-down" : ""}" style="--x:${g.x}%;--y:${g.y}px;--cw:${g.cw}px;--ch:${g.ch}px;">` +
              `<span class="cup-ghost-arrow">${g.label}</span>` +
            `</div>`
          );
          const promptText = this.state === "ready"
            ? "👆 여기 터치!"
            : (task.phase === "up" ? `터치 (${this.isMobile ? "↑" : LANE_KEYS[i]})` : `내리기 (${this.isMobile ? "↓" : LANE_KEYS[i]})`);
          parts.push(`<div class="stage-prompt ${task.phase === "down" ? "is-down" : ""}">${promptText}</div>`);
        }

        if (isDownDone) {
          parts.push(`<div class="stage-check">✓</div>`);
        }

        stage.innerHTML = parts.join("");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.__cupStacking = new CupStackingGame();
  });
})();
