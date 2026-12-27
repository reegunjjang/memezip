(() => {
  'use strict';

  /* =========================================================
     Configuration: 10 Rounds (4x4 -> 8x8)
     ========================================================= */
  const ROUNDS = [
    { round: 1,  size: 4, minLen: 5,  maxLen: 7,  minTurns: 1, revealMs: 3000 },
    { round: 2,  size: 4, minLen: 7,  maxLen: 9,  minTurns: 2, revealMs: 3000 },
    { round: 3,  size: 5, minLen: 8,  maxLen: 11, minTurns: 3, revealMs: 3000 },
    { round: 4,  size: 5, minLen: 10, maxLen: 13, minTurns: 4, revealMs: 3000 },
    { round: 5,  size: 6, minLen: 12, maxLen: 15, minTurns: 4, revealMs: 3000 },
    { round: 6,  size: 6, minLen: 14, maxLen: 17, minTurns: 5, revealMs: 3000 },
    { round: 7,  size: 7, minLen: 16, maxLen: 20, minTurns: 6, revealMs: 3000 },
    { round: 8,  size: 7, minLen: 18, maxLen: 23, minTurns: 7, revealMs: 3000 },
    { round: 9,  size: 8, minLen: 21, maxLen: 26, minTurns: 8, revealMs: 3000 },
    { round: 10, size: 8, minLen: 24, maxLen: 30, minTurns: 9, revealMs: 3000 }
  ];

  const MAX_LIVES = 3;
  const HINT_REVEAL_MS = 1000;
  const STORAGE_KEY = 'memezip_memory_maze_v1';
  const DIRS = [
    { dr: -1, dc: 0 },
    { dr: 1,  dc: 0 },
    { dr: 0,  dc: -1 },
    { dr: 0,  dc: 1 }
  ];

  /* =========================================================
     DOM References
     ========================================================= */
  const el = {
    boardFrame: document.getElementById('boardFrame'),
    board: document.getElementById('board'),
    pathOverlay: document.getElementById('pathOverlay'),
    particleLayer: document.getElementById('particleLayer'),
    countdownBadge: document.getElementById('countdownBadge'),
    toastBanner: document.getElementById('toastBanner'),
    startOverlay: document.getElementById('startOverlay'),
    startBtn: document.getElementById('startBtn'),
    startBestRound: document.getElementById('startBestRound'),
    startBestTime: document.getElementById('startBestTime'),
    bestVal: document.getElementById('bestVal'),
    muteBtn: document.getElementById('muteBtn'),
    roundVal: document.getElementById('roundVal'),
    gridVal: document.getElementById('gridVal'),
    timerVal: document.getElementById('timerVal'),
    heartsWrap: document.getElementById('heartsWrap'),
    progressRail: document.getElementById('progressRail'),
    statusText: document.getElementById('statusText'),
    countdownFill: document.getElementById('countdownFill'),
    hintBtn: document.getElementById('hintBtn'),
    hintCount: document.getElementById('hintCount'),
    stepVal: document.getElementById('stepVal'),
    restartBtn: document.getElementById('restartBtn'),
    resultModal: document.getElementById('resultModal'),
    resultBadge: document.getElementById('resultBadge'),
    resultTitle: document.getElementById('resultTitle'),
    resultSub: document.getElementById('resultSub'),
    resRound: document.getElementById('resRound'),
    resTime: document.getElementById('resTime'),
    resBestRound: document.getElementById('resBestRound'),
    resBestTime: document.getElementById('resBestTime'),
    resultMeta: document.getElementById('resultMeta'),
    certPreviewImg: document.getElementById('certPreviewImg'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    saveNote: document.getElementById('saveNote')
  };

  /* =========================================================
     Persistent Storage
     ========================================================= */
  function loadRecords() {
    const fallback = {
      bestRound: 0,
      bestClearTimeMs: null,
      bestRoundTimeMs: null,
      muted: false
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const data = JSON.parse(raw);
      return {
        bestRound: Number.isFinite(data.bestRound) ? Math.max(0, Math.min(10, data.bestRound)) : 0,
        bestClearTimeMs: Number.isFinite(data.bestClearTimeMs) ? data.bestClearTimeMs : null,
        bestRoundTimeMs: Number.isFinite(data.bestRoundTimeMs) ? data.bestRoundTimeMs : null,
        muted: Boolean(data.muted)
      };
    } catch {
      return fallback;
    }
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch {
      // Storage unavailable (private mode etc.)
    }
  }

  const records = loadRecords();

  /* =========================================================
     Web Audio Synthesizer (Zero external files)
     ========================================================= */
  const Sound = (() => {
    let ctx = null;
    const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

    function ensure() {
      if (records.muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type = 'sine', gainVal = 0.14, delay = 0, freqEnd = null) {
      const ac = ensure();
      if (!ac) return;
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noiseWhoosh(dur = 0.24, gainVal = 0.07) {
      const ac = ensure();
      if (!ac) return;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, ac.currentTime);
      filter.frequency.exponentialRampToValueAtTime(220, ac.currentTime + dur);
      filter.Q.value = 1.4;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(gainVal, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    }

    return {
      unlock() {
        ensure();
      },
      countdown(n) {
        tone(n === 1 ? 740 : 520, 0.11, 'triangle', 0.12);
      },
      lightsOut() {
        noiseWhoosh(0.28, 0.08);
        tone(340, 0.22, 'sine', 0.09, 0, 140);
      },
      step(stepIndex) {
        const freq = SCALE[stepIndex % SCALE.length];
        tone(freq, 0.16, 'triangle', 0.15, 0, freq * 1.015);
        tone(freq * 2, 0.08, 'sine', 0.05, 0.01);
      },
      invalid() {
        tone(170, 0.07, 'sine', 0.06, 0, 120);
      },
      trap() {
        tone(155, 0.26, 'sawtooth', 0.11, 0, 62);
        tone(110, 0.22, 'square', 0.06, 0.03, 55);
      },
      hint() {
        tone(659.25, 0.22, 'sine', 0.11, 0);
        tone(880, 0.26, 'sine', 0.1, 0.06);
        tone(1174.66, 0.34, 'triangle', 0.08, 0.12);
      },
      roundClear() {
        tone(523.25, 0.16, 'triangle', 0.13, 0);
        tone(659.25, 0.16, 'triangle', 0.13, 0.08);
        tone(783.99, 0.18, 'triangle', 0.14, 0.16);
        tone(1046.5, 0.34, 'triangle', 0.15, 0.24);
      },
      victory() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        notes.forEach((f, i) => tone(f, i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.14, i * 0.09));
        tone(1046.5, 0.6, 'sine', 0.09, 0.38);
      },
      gameOver() {
        tone(330, 0.2, 'sawtooth', 0.09, 0, 310);
        tone(294, 0.2, 'sawtooth', 0.09, 0.16, 270);
        tone(247, 0.38, 'sawtooth', 0.09, 0.32, 165);
      }
    };
  })();

  /* =========================================================
     Maze Safe-Path Generator (Strict Non-Touching Self-Avoiding)
     Guarantees crisp silhouette, zero 2x2 blobs, always solvable.
     ========================================================= */
  function countTurns(path) {
    let turns = 0;
    for (let i = 2; i < path.length; i++) {
      const d1r = path[i - 1].r - path[i - 2].r;
      const d1c = path[i - 1].c - path[i - 2].c;
      const d2r = path[i].r - path[i - 1].r;
      const d2c = path[i].c - path[i - 1].c;
      if (d1r !== d2r || d1c !== d2c) turns++;
    }
    return turns;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function keyOf(r, c) {
    return `${r},${c}`;
  }

  function generatePath(cfg) {
    const N = cfg.size;

    for (let attempt = 0; attempt < 260; attempt++) {
      const startCol = Math.floor(Math.random() * N);
      const path = [{ r: N - 1, c: startCol }];
      const visited = new Set([keyOf(N - 1, startCol)]);

      function dfs() {
        const curr = path[path.length - 1];
        if (curr.r === 0 && path.length >= cfg.minLen && countTurns(path) >= cfg.minTurns) {
          return true;
        }
        if (path.length >= cfg.maxLen) return false;

        // Gather strict non-adjacent-to-earlier-path neighbors
        const candidates = [];
        for (const d of DIRS) {
          const nr = curr.r + d.dr;
          const nc = curr.c + d.dc;
          if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
          const nk = keyOf(nr, nc);
          if (visited.has(nk)) continue;

          // Ensure candidate does not touch any visited cell except curr
          let touchesOther = false;
          for (const d2 of DIRS) {
            const ar = nr + d2.dr;
            const ac = nc + d2.dc;
            if (ar === curr.r && ac === curr.c) continue;
            if (visited.has(keyOf(ar, ac))) {
              touchesOther = true;
              break;
            }
          }
          if (touchesOther) continue;

          // Avoid hitting row 0 too early
          if (nr === 0 && path.length + 1 < cfg.minLen) continue;

          candidates.push({ r: nr, c: nc });
        }

        shuffle(candidates);
        // Slightly prefer winding upward once we have enough length
        if (path.length > cfg.minLen * 0.72) {
          candidates.sort((a, b) => a.r - b.r + (Math.random() - 0.5) * 2.2);
        }

        for (const next of candidates) {
          const nk = keyOf(next.r, next.c);
          path.push(next);
          visited.add(nk);
          if (dfs()) return true;
          path.pop();
          visited.delete(nk);
        }
        return false;
      }

      if (dfs()) return path;
    }

    // Guaranteed valid fallback: clean serpentine path from bottom to top
    const fallback = [];
    for (let r = N - 1; r >= 0; r -= 2) {
      const goRight = Math.floor((N - 1 - r) / 2) % 2 === 0;
      if (goRight) {
        for (let c = 0; c < N; c++) fallback.push({ r, c });
        if (r - 1 >= 0) {
          fallback.push({ r: r - 1, c: N - 1 });
          if (r - 2 >= 0) fallback.push({ r: r - 2, c: N - 1 });
        }
      } else {
        for (let c = N - 1; c >= 0; c--) fallback.push({ r, c });
        if (r - 1 >= 0) {
          fallback.push({ r: r - 1, c: 0 });
          if (r - 2 >= 0) fallback.push({ r: r - 2, c: 0 });
        }
      }
      if (fallback.length >= cfg.minLen && fallback[fallback.length - 1].r === 0) break;
    }
    return fallback;
  }

  /* =========================================================
     Game State
     ========================================================= */
  const state = {
    phase: 'idle', // idle | reveal | play | hint | roundClear | won | lost
    roundIdx: 0,
    clearedRounds: 0,
    lives: MAX_LIVES,
    hintsLeft: 1,
    hintsUsed: 0,
    mistakes: 0,
    roundMistakes: 0,
    roundResults: [], // 'done' | 'perfect'
    size: 4,
    path: [],
    safeSet: new Set(),
    visitedSet: new Set(),
    trapSet: new Set(),
    pos: { r: 0, c: 0 },
    look: { x: 0, y: -1 },
    maxStepReached: 0,
    activeElapsedMs: 0,
    activeStartPerf: null,
    timerRaf: null,
    revealTimer: null,
    countdownInterval: null,
    transitionTimer: null,
    flickerTimer: null,
    toastTimer: null,
    tileEls: [],
    lastCertUrl: null,
    lastCertBlob: null,
    lastCertFilename: 'memory-maze-certificate.png'
  };

  /* =========================================================
     Formatting & Helpers
     ========================================================= */
  function formatTime(ms) {
    if (ms === null || !Number.isFinite(ms)) return '-';
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function clearTimers() {
    if (state.revealTimer) { clearTimeout(state.revealTimer); state.revealTimer = null; }
    if (state.countdownInterval) { clearInterval(state.countdownInterval); state.countdownInterval = null; }
    if (state.transitionTimer) { clearTimeout(state.transitionTimer); state.transitionTimer = null; }
    if (state.flickerTimer) { clearTimeout(state.flickerTimer); state.flickerTimer = null; }
  }

  function stopActiveTimer() {
    if (state.activeStartPerf !== null) {
      state.activeElapsedMs += performance.now() - state.activeStartPerf;
      state.activeStartPerf = null;
    }
    if (state.timerRaf) {
      cancelAnimationFrame(state.timerRaf);
      state.timerRaf = null;
    }
    el.timerVal.textContent = formatTime(state.activeElapsedMs);
  }

  function startActiveTimer() {
    if (state.activeStartPerf !== null) return;
    state.activeStartPerf = performance.now();
    const tick = () => {
      if (state.activeStartPerf === null) return;
      const now = state.activeElapsedMs + (performance.now() - state.activeStartPerf);
      el.timerVal.textContent = formatTime(now);
      state.timerRaf = requestAnimationFrame(tick);
    };
    state.timerRaf = requestAnimationFrame(tick);
  }

  function getTotalElapsedMs() {
    return state.activeElapsedMs + (state.activeStartPerf !== null ? performance.now() - state.activeStartPerf : 0);
  }

  function showToast(text, tone = '', durationMs = 850) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    el.toastBanner.textContent = text;
    el.toastBanner.className = `toast-banner${tone ? ' ' + tone : ''}`;
    el.toastBanner.hidden = false;
    state.toastTimer = setTimeout(() => {
      el.toastBanner.hidden = true;
    }, durationMs);
  }

  function updateMuteUI() {
    el.muteBtn.classList.toggle('muted', records.muted);
    el.muteBtn.setAttribute('aria-pressed', String(records.muted));
  }

  function updateRecordUI() {
    if (records.bestRound > 0) {
      const roundStr = `R${records.bestRound}/10`;
      const timeStr = records.bestClearTimeMs !== null
        ? formatTime(records.bestClearTimeMs)
        : formatTime(records.bestRoundTimeMs);
      el.bestVal.textContent = records.bestClearTimeMs !== null
        ? `완주 ${timeStr}`
        : `${roundStr}`;
      el.startBestRound.textContent = `${records.bestRound} / 10`;
      el.startBestTime.textContent = records.bestClearTimeMs !== null
        ? `완주 ${formatTime(records.bestClearTimeMs)}`
        : timeStr;
    } else {
      el.bestVal.textContent = '-';
      el.startBestRound.textContent = '-';
      el.startBestTime.textContent = '-';
    }
  }

  function renderProgressRail() {
    el.progressRail.innerHTML = '';
    for (let i = 0; i < ROUNDS.length; i++) {
      const seg = document.createElement('div');
      seg.className = 'progress-seg';
      if (state.roundResults[i] === 'perfect') seg.classList.add('perfect');
      else if (state.roundResults[i] === 'done') seg.classList.add('done');
      else if (i === state.roundIdx && state.phase !== 'idle' && state.phase !== 'won' && state.phase !== 'lost') {
        seg.classList.add('active');
      }
      el.progressRail.appendChild(seg);
    }
  }

  function renderHearts(hitIndex = -1) {
    const hearts = el.heartsWrap.querySelectorAll('.heart');
    hearts.forEach((h, i) => {
      h.classList.remove('hit');
      const lost = i >= state.lives;
      h.classList.toggle('lost', lost);
      if (i === hitIndex) {
        void h.offsetWidth;
        h.classList.add('hit');
      }
    });
    el.heartsWrap.setAttribute('aria-label', `남은 생명 ${state.lives}개`);
  }

  function setStatus(text, tone = '') {
    el.statusText.textContent = text;
    el.statusText.className = `status-text${tone ? ' ' + tone : ''}`;
  }

  function updateControls() {
    const canHint = state.phase === 'play' && state.hintsLeft > 0;
    el.hintBtn.disabled = !canHint;
    el.hintCount.textContent = String(state.hintsLeft);
    el.restartBtn.disabled = state.phase === 'idle';
    el.stepVal.textContent = `${state.maxStepReached} / ${Math.max(0, state.path.length - 1)}`;
  }

  /* =========================================================
     Board Rendering & Effects
     ========================================================= */
  function createExitSVG() {
    return `<span class="exit-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.6 5.9L21 9l-4.7 4.4L17.6 20 12 16.8 6.4 20l1.3-6.6L3 9l6.4-1.1L12 2z"/>
      </svg>
    </span>`;
  }

  function createPlayerOrb() {
    const orb = document.createElement('div');
    orb.className = 'player-orb';
    orb.style.setProperty('--look-x', `${state.look.x * 2.2}px`);
    orb.style.setProperty('--look-y', `${state.look.y * 2.2}px`);
    const e1 = document.createElement('span');
    e1.className = 'player-eye';
    const e2 = document.createElement('span');
    e2.className = 'player-eye';
    orb.append(e1, e2);
    return orb;
  }

  function getTileEl(r, c) {
    return state.tileEls[r]?.[c] || null;
  }

  function drawPathLine(show) {
    if (!show || state.path.length < 2) {
      el.pathOverlay.classList.remove('show');
      return;
    }
    const boardRect = el.board.getBoundingClientRect();
    const w = boardRect.width;
    const h = boardRect.height;
    if (w === 0 || h === 0) return;

    el.pathOverlay.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const pts = state.path.map(({ r, c }) => {
      const tile = getTileEl(r, c);
      if (!tile) return null;
      const tr = tile.getBoundingClientRect();
      return `${(tr.left - boardRect.left + tr.width / 2).toFixed(1)},${(tr.top - boardRect.top + tr.height / 2).toFixed(1)}`;
    }).filter(Boolean);

    el.pathOverlay.innerHTML =
      `<polyline points="${pts.join(' ')}" fill="none" stroke="rgba(255,244,196,0.9)" stroke-width="${Math.max(4, Math.round(w * 0.015))}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 10"/>`;
    el.pathOverlay.classList.add('show');
  }

  function spawnParticles(r, c, color, count = 12) {
    const tile = getTileEl(r, c);
    if (!tile) return;
    const frameRect = el.boardFrame.getBoundingClientRect();
    const tr = tile.getBoundingClientRect();
    const cx = tr.left - frameRect.left + tr.width / 2;
    const cy = tr.top - frameRect.top + tr.height / 2;

    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = 24 + Math.random() * 44;
      const size = 4 + Math.random() * 5;
      s.style.left = `${cx}px`;
      s.style.top = `${cy}px`;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.background = color;
      s.style.boxShadow = `0 0 8px ${color}`;
      s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      s.style.setProperty('--dur', `${0.42 + Math.random() * 0.3}s`);
      el.particleLayer.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }
  }

  function spawnCelebrationConfetti() {
    const colors = ['#34e8b0', '#ffc857', '#ff9f1c', '#7ce7ff', '#ffffff'];
    const rect = el.boardFrame.getBoundingClientRect();
    for (let i = 0; i < 28; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      const cx = rect.width * (0.2 + Math.random() * 0.6);
      const cy = rect.height * (0.15 + Math.random() * 0.35);
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 120;
      const size = 5 + Math.random() * 6;
      const color = colors[i % colors.length];
      s.style.left = `${cx}px`;
      s.style.top = `${cy}px`;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.background = color;
      s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(angle) * dist + 40}px`);
      s.style.setProperty('--dur', `${0.65 + Math.random() * 0.4}s`);
      el.particleLayer.appendChild(s);
      setTimeout(() => s.remove(), 1100);
    }
  }

  function buildBoardDOM() {
    const N = state.size;
    el.board.innerHTML = '';
    el.board.className = `board size-${N}`;
    el.board.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    el.board.style.gridTemplateRows = `repeat(${N}, 1fr)`;
    state.tileEls = [];

    const exit = state.path[state.path.length - 1];
    for (let r = 0; r < N; r++) {
      const rowEls = [];
      for (let c = 0; c < N; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tile';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.setAttribute('aria-label', `${r + 1}행 ${c + 1}열`);

        if (r === exit.r && c === exit.c) {
          btn.classList.add('exit');
          btn.innerHTML = createExitSVG();
        }
        el.board.appendChild(btn);
        rowEls.push(btn);
      }
      state.tileEls.push(rowEls);
    }
  }

  function syncBoardVisuals({ revealSafe = false, flicker = false, showAnswer = false } = {}) {
    const N = state.size;
    const exit = state.path[state.path.length - 1];

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const tile = state.tileEls[r][c];
        const k = keyOf(r, c);
        const isSafe = state.safeSet.has(k);
        const isVisited = state.visitedSet.has(k);
        const isTrapHit = state.trapSet.has(k);
        const isPlayer = state.pos.r === r && state.pos.c === c;
        const isExit = exit.r === r && exit.c === c;
        const isAdjacent =
          state.phase === 'play' &&
          Math.abs(r - state.pos.r) + Math.abs(c - state.pos.c) === 1;

        tile.classList.toggle('reveal-safe', revealSafe && isSafe && !isExit);
        tile.classList.toggle('flicker', revealSafe && flicker && isSafe && !isExit);
        tile.classList.toggle('answer-safe', showAnswer && isSafe && !isExit && !isVisited);
        tile.classList.toggle('visited', isVisited && !isExit);
        tile.classList.toggle('trap-hit', isTrapHit);
        tile.classList.toggle('has-player', isPlayer);
        tile.classList.toggle('adjacent', isAdjacent && !isTrapHit);

        // Manage inner orb / exit mark cleanly
        const existingOrb = tile.querySelector('.player-orb');
        if (isPlayer) {
          if (!existingOrb) {
            tile.appendChild(createPlayerOrb());
          } else {
            existingOrb.style.setProperty('--look-x', `${state.look.x * 2.2}px`);
            existingOrb.style.setProperty('--look-y', `${state.look.y * 2.2}px`);
          }
        } else if (existingOrb) {
          existingOrb.remove();
        }
      }
    }

    drawPathLine(revealSafe || showAnswer);
  }

  /* =========================================================
     Countdown Bar Animation
     ========================================================= */
  function startCountdownBar(durationMs) {
    el.countdownFill.style.transition = 'none';
    el.countdownFill.style.transform = 'scaleX(1)';
    void el.countdownFill.offsetWidth;
    el.countdownFill.style.transition = `transform ${durationMs}ms linear`;
    el.countdownFill.style.transform = 'scaleX(0)';
  }

  function resetCountdownBar() {
    el.countdownFill.style.transition = 'none';
    el.countdownFill.style.transform = 'scaleX(0)';
  }

  /* =========================================================
     Core Round & Game Flow
     ========================================================= */
  function startNewGame() {
    Sound.unlock();
    clearTimers();
    stopActiveTimer();

    state.roundIdx = 0;
    state.clearedRounds = 0;
    state.lives = MAX_LIVES;
    state.hintsLeft = 1;
    state.hintsUsed = 0;
    state.mistakes = 0;
    state.roundResults = [];
    state.activeElapsedMs = 0;

    el.startOverlay.hidden = true;
    el.resultModal.hidden = true;
    el.saveNote.textContent = '';
    el.timerVal.textContent = '0.0s';

    renderHearts();
    startRound(0);
  }

  function startRound(idx) {
    clearTimers();
    stopActiveTimer();

    const cfg = ROUNDS[idx];
    state.roundIdx = idx;
    state.size = cfg.size;
    state.path = generatePath(cfg);
    state.safeSet = new Set(state.path.map((p) => keyOf(p.r, p.c)));
    state.pos = { ...state.path[0] };
    state.look = { x: 0, y: -1 };
    state.visitedSet = new Set([keyOf(state.pos.r, state.pos.c)]);
    state.trapSet = new Set();
    state.roundMistakes = 0;
    state.maxStepReached = 0;
    state.phase = 'reveal';

    el.roundVal.textContent = `${cfg.round} / ${ROUNDS.length}`;
    el.gridVal.textContent = `${cfg.size}×${cfg.size}`;
    renderProgressRail();
    buildBoardDOM();
    syncBoardVisuals({ revealSafe: true });
    updateControls();

    el.boardFrame.classList.add('reveal-glow');
    el.boardFrame.classList.remove('clear-glow');
    setStatus(`R${cfg.round} · 안전한 길을 3초간 외우세요!`, 'reveal');

    // Countdown badge: 3 -> 2 -> 1
    let secLeft = Math.ceil(cfg.revealMs / 1000);
    el.countdownBadge.textContent = String(secLeft);
    el.countdownBadge.hidden = false;
    el.countdownBadge.classList.remove('tick');
    void el.countdownBadge.offsetWidth;
    el.countdownBadge.classList.add('tick');
    Sound.countdown(secLeft);

    startCountdownBar(cfg.revealMs);

    state.countdownInterval = setInterval(() => {
      secLeft -= 1;
      if (secLeft > 0) {
        el.countdownBadge.textContent = String(secLeft);
        el.countdownBadge.classList.remove('tick');
        void el.countdownBadge.offsetWidth;
        el.countdownBadge.classList.add('tick');
        Sound.countdown(secLeft);
      }
    }, 1000);

    // Subtle warning flicker for last 600ms
    state.flickerTimer = setTimeout(() => {
      if (state.phase === 'reveal') {
        syncBoardVisuals({ revealSafe: true, flicker: true });
      }
    }, Math.max(400, cfg.revealMs - 600));

    // Drop into dark play phase
    state.revealTimer = setTimeout(() => {
      clearTimers();
      el.countdownBadge.hidden = true;
      el.boardFrame.classList.remove('reveal-glow');
      resetCountdownBar();
      state.phase = 'play';
      syncBoardVisuals({ revealSafe: false });
      updateControls();
      setStatus('기억을 따라 빛나는 ★ 출구까지 이동하세요!', 'play');
      showToast('GO! 출발!', '', 620);
      Sound.lightsOut();
      startActiveTimer();
    }, cfg.revealMs);
  }

  function triggerHint() {
    if (state.phase !== 'play' || state.hintsLeft <= 0) return;
    Sound.unlock();
    Sound.hint();
    stopActiveTimer();

    state.hintsLeft -= 1;
    state.hintsUsed += 1;
    state.phase = 'hint';
    updateControls();

    el.boardFrame.classList.add('reveal-glow');
    setStatus('랜턴이 켜졌습니다! 1초 동안 길을 확인하세요.', 'reveal');
    syncBoardVisuals({ revealSafe: true });
    startCountdownBar(HINT_REVEAL_MS);

    state.revealTimer = setTimeout(() => {
      el.boardFrame.classList.remove('reveal-glow');
      resetCountdownBar();
      state.phase = 'play';
      syncBoardVisuals({ revealSafe: false });
      updateControls();
      setStatus('다시 출발! 함정을 피해 이동하세요.', 'play');
      startActiveTimer();
    }, HINT_REVEAL_MS);
  }

  function tryMoveTo(r, c) {
    if (state.phase !== 'play') return;
    const N = state.size;
    if (r < 0 || r >= N || c < 0 || c >= N) {
      Sound.invalid();
      return;
    }

    const dr = r - state.pos.r;
    const dc = c - state.pos.c;
    const dist = Math.abs(dr) + Math.abs(dc);

    if (dist !== 1) {
      Sound.invalid();
      const tile = getTileEl(r, c);
      if (tile) {
        tile.classList.remove('invalid-tap');
        void tile.offsetWidth;
        tile.classList.add('invalid-tap');
      }
      // Friendly brief hint
      setStatus('현재 위치와 붙어 있는 상·하·좌·우 칸만 이동할 수 있어요.', '');
      return;
    }

    Sound.unlock();
    state.look = { x: dc, y: dr };
    const k = keyOf(r, c);

    // Already known trap? Don't double-punish
    if (state.trapSet.has(k)) {
      Sound.invalid();
      setStatus('이미 확인한 함정이에요! 다른 길을 선택하세요.', 'danger');
      return;
    }

    if (state.safeSet.has(k)) {
      // Valid safe step!
      state.pos = { r, c };
      state.visitedSet.add(k);

      const pathIdx = state.path.findIndex((p) => p.r === r && p.c === c);
      if (pathIdx > state.maxStepReached) {
        state.maxStepReached = pathIdx;
      }

      spawnParticles(r, c, '#34e8b0', 10);
      Sound.step(Math.max(0, pathIdx - 1));
      syncBoardVisuals({ revealSafe: false });
      updateControls();

      const exit = state.path[state.path.length - 1];
      if (r === exit.r && c === exit.c) {
        handleRoundClear();
      } else {
        setStatus('좋아요! 다음 안전 발판을 기억해 보세요.', 'play');
      }
    } else {
      // Stepped on a trap!
      state.trapSet.add(k);
      state.mistakes += 1;
      state.roundMistakes += 1;
      state.lives -= 1;

      spawnParticles(r, c, '#ff5470', 16);
      Sound.trap();
      el.boardFrame.classList.remove('shake');
      void el.boardFrame.offsetWidth;
      el.boardFrame.classList.add('shake');
      renderHearts(state.lives);
      syncBoardVisuals({ revealSafe: false });

      if (state.lives <= 0) {
        handleGameOver();
      } else {
        setStatus(`앗, 함정! 생명 ${state.lives}개 남음`, 'danger');
        showToast(`함정! -1 ♥`, 'danger', 650);
      }
    }
  }

  function handleRoundClear() {
    stopActiveTimer();
    state.clearedRounds = state.roundIdx + 1;
    const isPerfect = state.roundMistakes === 0;
    state.roundResults[state.roundIdx] = isPerfect ? 'perfect' : 'done';
    renderProgressRail();

    el.boardFrame.classList.add('clear-glow');
    spawnCelebrationConfetti();
    syncBoardVisuals({ showAnswer: true });

    if (state.roundIdx + 1 >= ROUNDS.length) {
      // All 10 rounds cleared!
      state.phase = 'won';
      Sound.victory();
      showToast('10라운드 완전 탈출!!', 'gold', 1200);
      setStatus('전설의 기억력! 모든 미로를 탈출했습니다!', 'reveal');
      updateControls();
      state.transitionTimer = setTimeout(() => {
        finishAndShowResult(true);
      }, 1150);
    } else {
      state.phase = 'roundClear';
      Sound.roundClear();
      showToast(isPerfect ? `R${state.roundIdx + 1} 퍼펙트!` : `R${state.roundIdx + 1} 클리어!`, isPerfect ? 'gold' : '', 850);
      setStatus(`R${state.roundIdx + 1} 돌파! 다음 미로가 열립니다...`, 'reveal');
      updateControls();
      state.transitionTimer = setTimeout(() => {
        startRound(state.roundIdx + 1);
      }, 980);
    }
  }

  function handleGameOver() {
    stopActiveTimer();
    state.phase = 'lost';
    Sound.gameOver();
    syncBoardVisuals({ showAnswer: true });
    showToast('탈락! 정답 길을 확인하세요', 'danger', 1200);
    setStatus('아깝다! 초록색 안전 길이 정답이었어요.', 'danger');
    updateControls();

    state.transitionTimer = setTimeout(() => {
      finishAndShowResult(false);
    }, 1250);
  }

  /* =========================================================
     Ranking & Result Handling
     ========================================================= */
  function getRank(cleared, mistakes, hintsUsed) {
    if (cleared >= 10 && mistakes === 0 && hintsUsed === 0) {
      return {
        grade: 'S+급',
        title: '전설의 미궁 지배자',
        desc: '단 3초 만에 8×8 미로까지 노미스·노힌트 완주!',
        comment: '두뇌에 고화질 스크린샷 기능이 탑재된 수준입니다.',
        stamp: '전설'
      };
    }
    if (cleared >= 10) {
      return {
        grade: 'S급',
        title: '길찾기 천재',
        desc: '10라운드 모든 미로를 기억력만으로 돌파했습니다!',
        comment: '어둠 속에서도 길 잃을 일 없는 인간 지도 인정!',
        stamp: '천재'
      };
    }
    if (cleared >= 8) {
      return {
        grade: 'A급',
        title: '기억력 마스터',
        desc: '거의 다 왔습니다! 8×8 최종 문턱까지 도달!',
        comment: '손가락만 안 미끄러졌어도 전설 등극이었는데!',
        stamp: '우수'
      };
    }
    if (cleared >= 6) {
      return {
        grade: 'B급',
        title: '인간 내비게이션',
        desc: '6×6 복잡한 미로도 척척 외우는 탄탄한 기억력!',
        comment: '초행길에서도 절대 유턴 안 할 실력자입니다.',
        stamp: '통과'
      };
    }
    if (cleared >= 4) {
      return {
        grade: 'C급',
        title: '골목길 생존자',
        desc: '5×5 미로까지 무난하게 빠져나왔습니다!',
        comment: '눈을 조금 더 크게 뜨면 8×8도 보입니다.',
        stamp: '성장'
      };
    }
    if (cleared >= 2) {
      return {
        grade: 'D급',
        title: '깜빡이 탐험가',
        desc: '방금 본 길도 잠깐 딴생각하면 아찔해지는 구간!',
        comment: '커피 한 잔 마시고 재도전하면 기록 갱신 각!',
        stamp: '분발'
      };
    }
    return {
      grade: 'F급',
      title: '금붕어 수습생',
      desc: '3초가 생각보다 엄청 짧죠? 워밍업은 끝났습니다!',
      comment: '발판이 꺼지기 전에 눈으로 한 번 더 찍어보세요.',
      stamp: '재도전'
    };
  }

  function finishAndShowResult(won) {
    const elapsedMs = Math.round(getTotalElapsedMs());
    const cleared = state.clearedRounds;
    let isNewBest = false;

    if (cleared > records.bestRound) {
      records.bestRound = cleared;
      records.bestRoundTimeMs = elapsedMs;
      isNewBest = true;
    } else if (cleared === records.bestRound && cleared > 0) {
      if (records.bestRoundTimeMs === null || elapsedMs < records.bestRoundTimeMs) {
        records.bestRoundTimeMs = elapsedMs;
        isNewBest = true;
      }
    }

    if (won) {
      if (records.bestClearTimeMs === null || elapsedMs < records.bestClearTimeMs) {
        records.bestClearTimeMs = elapsedMs;
        isNewBest = true;
      }
    }

    saveRecords(records);
    updateRecordUI();

    const rank = getRank(cleared, state.mistakes, state.hintsUsed);
    el.resultBadge.textContent = isNewBest ? `${rank.grade} · NEW!` : rank.grade;
    el.resultTitle.textContent = rank.title;
    el.resultSub.textContent = rank.desc;
    el.resRound.textContent = `${cleared} / 10`;
    el.resTime.textContent = formatTime(elapsedMs);
    el.resBestRound.textContent = `${records.bestRound} / 10`;
    el.resBestTime.textContent = records.bestClearTimeMs !== null
      ? formatTime(records.bestClearTimeMs)
      : formatTime(records.bestRoundTimeMs);
    el.resultMeta.textContent = `실수 ${state.mistakes}회 · ${state.hintsUsed === 0 ? '랜턴 미사용' : `랜턴 ${state.hintsUsed}회 사용`}`;
    el.saveNote.textContent = isNewBest ? '최고 기록이 브라우저에 저장되었습니다!' : '';

    // Generate 1080x1350 certificate PNG & preview
    renderCertificatePNG({
      won,
      cleared,
      elapsedMs,
      mistakes: state.mistakes,
      hintsUsed: state.hintsUsed,
      rank,
      size: state.size,
      path: state.path
    });

    el.resultModal.hidden = false;
  }

  /* =========================================================
     1080 x 1350 PNG Certificate Generator
     ========================================================= */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderCertificatePNG(info) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const fontFamily = '"Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#091021');
    bgGrad.addColorStop(0.5, '#121d38');
    bgGrad.addColorStop(1, '#091122');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Ambient radial glows
    const g1 = ctx.createRadialGradient(W * 0.5, 180, 20, W * 0.5, 180, 520);
    g1.addColorStop(0, 'rgba(255, 200, 87, 0.22)');
    g1.addColorStop(1, 'rgba(255, 200, 87, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, 720);

    const g2 = ctx.createRadialGradient(W * 0.5, 920, 20, W * 0.5, 920, 540);
    g2.addColorStop(0, 'rgba(52, 232, 176, 0.16)');
    g2.addColorStop(1, 'rgba(52, 232, 176, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 420, W, 930);

    // Subtle grid texture
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Double ornate border
    roundRect(ctx, 44, 44, W - 88, H - 88, 36);
    ctx.strokeStyle = 'rgba(255, 200, 87, 0.72)';
    ctx.lineWidth = 5;
    ctx.stroke();

    roundRect(ctx, 62, 62, W - 124, H - 124, 26);
    ctx.strokeStyle = 'rgba(52, 232, 176, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner diamonds
    const corners = [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]];
    ctx.fillStyle = '#ffc857';
    for (const [cx, cy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }

    // Header pill
    roundRect(ctx, W / 2 - 220, 108, 440, 54, 27);
    ctx.fillStyle = 'rgba(52, 232, 176, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 232, 176, 0.52)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#34e8b0';
    ctx.font = `800 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('MEMEZIP.ME · 공식 기억력 검정', W / 2, 144);

    // Certificate main title
    ctx.fillStyle = '#ffe59c';
    ctx.font = `900 78px ${fontFamily}`;
    ctx.fillText('길찾기 천재 인증서', W / 2, 268);

    ctx.fillStyle = '#9db3d9';
    ctx.font = `700 28px ${fontFamily}`;
    ctx.fillText('3초 기억력 미로 탈출 (4×4 → 8×8)', W / 2, 320);

    // Rank badge ribbon
    const badgeGrad = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
    badgeGrad.addColorStop(0, '#ff9f1c');
    badgeGrad.addColorStop(0.5, '#ffd46a');
    badgeGrad.addColorStop(1, '#34e8b0');
    roundRect(ctx, W / 2 - 260, 362, 520, 82, 41);
    ctx.fillStyle = badgeGrad;
    ctx.fill();

    ctx.fillStyle = '#0e1726';
    ctx.font = `900 38px ${fontFamily}`;
    ctx.fillText(`${info.rank.grade}  |  ${info.rank.title}`, W / 2, 416);

    // Mini maze preview card (rendered directly from actual final round!)
    const mapSize = 310;
    const mapX = W / 2 - mapSize / 2;
    const mapY = 482;
    roundRect(ctx, mapX - 24, mapY - 24, mapSize + 48, mapSize + 48, 28);
    ctx.fillStyle = 'rgba(13, 21, 39, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 87, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const N = Math.max(4, info.size);
    const gap = Math.max(5, Math.round(12 - N));
    const cell = (mapSize - gap * (N - 1)) / N;
    const pSet = new Set(info.path.map((p) => keyOf(p.r, p.c)));
    const startCell = info.path[0] || { r: N - 1, c: 0 };
    const exitCell = info.path[info.path.length - 1] || { r: 0, c: N - 1 };

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const tx = mapX + c * (cell + gap);
        const ty = mapY + r * (cell + gap);
        const k = keyOf(r, c);
        roundRect(ctx, tx, ty, cell, cell, Math.max(4, cell * 0.18));
        if (r === exitCell.r && c === exitCell.c) {
          ctx.fillStyle = '#ffc857';
        } else if (r === startCell.r && c === startCell.c) {
          ctx.fillStyle = '#7ce7ff';
        } else if (pSet.has(k)) {
          ctx.fillStyle = '#34e8b0';
        } else {
          ctx.fillStyle = '#1b2742';
        }
        ctx.fill();
      }
    }

    // Caption under mini maze
    ctx.fillStyle = '#93a8cf';
    ctx.font = `700 22px ${fontFamily}`;
    ctx.fillText(`최종 도전 미로 (${N}×${N})`, W / 2, mapY + mapSize + 58);

    // 2x2 Stats Grid
    const cards = [
      { label: '돌파 라운드', value: `${info.cleared} / 10`, color: '#34e8b0' },
      { label: '기록 시간', value: formatTime(info.elapsedMs), color: '#ffc857' },
      { label: '최고 라운드', value: `${records.bestRound} / 10`, color: '#eef3ff' },
      { label: '최단 시간', value: records.bestClearTimeMs !== null ? formatTime(records.bestClearTimeMs) : formatTime(records.bestRoundTimeMs), color: '#eef3ff' }
    ];

    const gx = 104;
    const gy = 900;
    const cw = 420;
    const ch = 122;
    const gGap = 32;

    cards.forEach((card, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = gx + col * (cw + gGap);
      const y = gy + row * (ch + 20);
      roundRect(ctx, x, y, cw, ch, 20);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 178, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#93a4c8';
      ctx.font = `700 22px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.fillText(card.label, x + cw / 2, y + 44);

      ctx.fillStyle = card.color;
      ctx.font = `900 44px ${fontFamily}`;
      ctx.fillText(card.value, x + cw / 2, y + 98);
    });

    // Meta line
    ctx.fillStyle = '#cfe0ff';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(`실수 ${info.mistakes}회 · ${info.hintsUsed === 0 ? '랜턴 미사용 클린' : `랜턴 ${info.hintsUsed}회 사용`}`, W / 2, 1196);

    ctx.fillStyle = '#ffc857';
    ctx.font = `700 22px ${fontFamily}`;
    ctx.fillText(`"${info.rank.comment}"`, W / 2, 1238);

    // Date & Serial
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const serial = `MZ-${String(info.cleared).padStart(2, '0')}${String(info.elapsedMs % 997).padStart(3, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = 'rgba(147, 164, 200, 0.78)';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText(`발급일: ${dateStr}   인증번호: ${serial}`, 104, 1282);

    // Official Circular Seal Stamp
    const sx = W - 180;
    const sy = 1200;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 84, 112, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#ff6b81';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 107, 129, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ff8496';
    ctx.font = `900 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(info.rank.stamp, 0, 2);
    ctx.font = `800 14px ${fontFamily}`;
    ctx.fillText('CERTIFIED', 0, 24);
    ctx.restore();

    // Update preview + downloadable blob
    if (state.lastCertUrl) {
      URL.revokeObjectURL(state.lastCertUrl);
      state.lastCertUrl = null;
    }

    const dataUrl = canvas.toDataURL('image/png');
    el.certPreviewImg.src = dataUrl;
    state.lastCertFilename = `memory-maze-R${info.cleared}-${Date.now().toString(36)}.png`;

    canvas.toBlob((blob) => {
      if (!blob) return;
      state.lastCertBlob = blob;
      state.lastCertUrl = URL.createObjectURL(blob);
    }, 'image/png');
  }

  function downloadCertificate() {
    Sound.unlock();
    const url = state.lastCertUrl || el.certPreviewImg.src;
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    a.download = state.lastCertFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    el.saveNote.textContent = '1080×1350 인증서 PNG 저장을 시작했습니다!';
  }

  /* =========================================================
     Input Handling: Click / Touch / Swipe / Keyboard
     ========================================================= */
  el.board.addEventListener('click', (e) => {
    const tile = e.target.closest('.tile');
    if (!tile || state.phase !== 'play') return;
    const r = Number(tile.dataset.r);
    const c = Number(tile.dataset.c);
    tryMoveTo(r, c);
  });

  // Swipe support for smooth one-handed mobile play
  let touchStart = null;
  el.boardFrame.addEventListener('touchstart', (e) => {
    if (state.phase !== 'play' || e.touches.length !== 1) {
      touchStart = null;
      return;
    }
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  el.boardFrame.addEventListener('touchend', (e) => {
    if (!touchStart || state.phase !== 'play' || e.changedTouches.length !== 1) {
      touchStart = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 28) return; // normal tap handled by click

    e.preventDefault();
    if (Math.abs(dx) > Math.abs(dy)) {
      tryMoveTo(state.pos.r, state.pos.c + (dx > 0 ? 1 : -1));
    } else {
      tryMoveTo(state.pos.r + (dy > 0 ? 1 : -1), state.pos.c);
    }
  }, { passive: false });

  // Keyboard support
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'm') {
      toggleMute();
      return;
    }
    if (key === 'h' && state.phase === 'play') {
      triggerHint();
      return;
    }
    if ((key === 'enter' || key === ' ') && (state.phase === 'idle' || !el.resultModal.hidden)) {
      e.preventDefault();
      startNewGame();
      return;
    }
    if (state.phase !== 'play') return;

    const moves = {
      arrowup: [-1, 0], w: [-1, 0],
      arrowdown: [1, 0], s: [1, 0],
      arrowleft: [0, -1], a: [0, -1],
      arrowright: [0, 1], d: [0, 1]
    };
    if (moves[key]) {
      e.preventDefault();
      const [dr, dc] = moves[key];
      tryMoveTo(state.pos.r + dr, state.pos.c + dc);
    }
  });

  function toggleMute() {
    records.muted = !records.muted;
    saveRecords(records);
    updateMuteUI();
    if (!records.muted) Sound.step(2);
  }

  // Buttons
  el.startBtn.addEventListener('click', startNewGame);
  el.restartBtn.addEventListener('click', startNewGame);
  el.playAgainBtn.addEventListener('click', startNewGame);
  el.hintBtn.addEventListener('click', triggerHint);
  el.muteBtn.addEventListener('click', toggleMute);
  el.downloadCertBtn.addEventListener('click', downloadCertificate);

  // Keep SVG connecting line aligned on resize/orientation change
  window.addEventListener('resize', () => {
    if (state.phase === 'reveal' || state.phase === 'hint') {
      drawPathLine(true);
    } else if (state.phase === 'roundClear' || state.phase === 'won' || state.phase === 'lost') {
      drawPathLine(true);
    }
  });

  /* =========================================================
     Initial Idle Render
     ========================================================= */
  updateMuteUI();
  updateRecordUI();
  renderProgressRail();
  renderHearts();
  state.size = 4;
  state.path = [
    { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 2, c: 1 },
    { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 0, c: 2 }
  ];
  state.safeSet = new Set(state.path.map((p) => keyOf(p.r, p.c)));
  state.pos = { r: 3, c: 0 };
  buildBoardDOM();
  syncBoardVisuals({ revealSafe: true });
  updateControls();
})();
