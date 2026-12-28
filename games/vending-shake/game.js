/* Main game loop, vending machine physics, timing rhythm, input & UI */
(function () {
  'use strict';

  const { ITEMS, ROUNDS, drawItemSprite, roundRect } = window.VendingData;
  const Sound = window.VendingSound;
  const Cert = window.VendingCert;

  const BEST_KEY = 'vending_shake_best_v1';
  const TOTAL_TIME = 60.0;
  const MAX_ALARMS = 3;

  /* Logical canvas coordinates */
  const CW = 460;
  const CH = 580;

  /* Showcase layout */
  const GLASS = { x: 52, y: 88, w: 292, h: 326 };
  const SHELF_YS = [180, 282, 384];
  const COL_XS = [94, 158, 222, 286];
  const CHUTE = { x: 52, y: 452, w: 292, h: 90 };

  /* DOM refs */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const el = {
    hudRound: document.getElementById('hudRound'),
    hudTime: document.getElementById('hudTime'),
    hudScore: document.getElementById('hudScore'),
    hudBest: document.getElementById('hudBest'),
    hudTarget: document.getElementById('hudTarget'),
    titleBest: document.getElementById('titleBest'),
    alarmFill: document.getElementById('alarmFill'),
    alarmText: document.getElementById('alarmText'),
    alarmTrack: document.querySelector('.alarm-track'),
    sirenDot: document.getElementById('sirenDot'),
    strikeDots: Array.from(document.querySelectorAll('#strikeDots .strike-pip')),
    alarmVignette: document.getElementById('alarmVignette'),
    toast: document.getElementById('toastBanner'),
    timingCursor: document.getElementById('timingCursor'),
    sweetZone: document.getElementById('sweetZone'),
    sweetCore: document.getElementById('sweetCore'),
    timingHint: document.getElementById('timingHint'),
    comboBadge: document.getElementById('comboBadge'),
    muteBtn: document.getElementById('muteBtn'),
    muteIcon: document.getElementById('muteIcon'),
    titleOverlay: document.getElementById('titleOverlay'),
    roundOverlay: document.getElementById('roundOverlay'),
    roundBadge: document.getElementById('roundBadge'),
    roundTitle: document.getElementById('roundTitle'),
    roundSub: document.getElementById('roundSub'),
    roundBonus: document.getElementById('roundBonus'),
    alarmOverlay: document.getElementById('alarmOverlay'),
    alarmSub: document.getElementById('alarmSub'),
    resultOverlay: document.getElementById('resultOverlay'),
    resultBadge: document.getElementById('resultBadge'),
    resultRank: document.getElementById('resultRank'),
    resultRankTitle: document.getElementById('resultRankTitle'),
    resultScore: document.getElementById('resultScore'),
    newBestTag: document.getElementById('newBestTag'),
    statRounds: document.getElementById('statRounds'),
    statRescued: document.getElementById('statRescued'),
    statChain: document.getElementById('statChain'),
    statAlarms: document.getElementById('statAlarms'),
    statPerfect: document.getElementById('statPerfect'),
    statBest: document.getElementById('statBest'),
    certPreview: document.getElementById('certPreview'),
    downloadNote: document.getElementById('downloadNote'),
    startBtn: document.getElementById('startBtn'),
    nextRoundBtn: document.getElementById('nextRoundBtn'),
    retryBtn: document.getElementById('retryBtn'),
    homeBtn: document.getElementById('homeBtn'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    btnLeft: document.getElementById('btnLeft'),
    btnDrop: document.getElementById('btnDrop'),
    btnRight: document.getElementById('btnRight'),
  };

  /* DPR crisp sizing */
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(CW * dpr);
    canvas.height = Math.round(CH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  /* Load persisted best score */
  function loadBest() {
    try {
      const v = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
      return Number.isFinite(v) && v > 0 ? v : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBest(val) {
    try {
      localStorage.setItem(BEST_KEY, String(val));
    } catch (_) {}
  }

  /* Game state */
  const state = {
    mode: 'title', // title | playing | alarmPause | roundClear | result
    roundIndex: 0,
    score: 0,
    best: loadBest(),
    timeLeft: TOTAL_TIME,
    alarm: 0,
    alarms: 0,
    roundAlarms: 0,
    rescuedTotal: 0,
    maxChain: 0,
    perfectHits: 0,
    combo: 0,
    roundsCleared: 0,
    endedByAlarm: false,
    endedByTime: false,

    /* Timing cursor */
    cursor: 0.5,
    cursorDir: 1,
    sweetCenter: 0.5,
    sweetWidth: 0.28,

    /* Machine physics */
    tilt: 0,
    tiltVel: 0,
    shakeX: 0,
    shakeY: 0,
    lastDir: 0,
    resonance: 1.0,
    resonanceTimer: 0,
    flapOpen: 0,
    flapVel: 0,
    sirenFlash: 0,
    sensorPhase: 0,
    sensorHot: false,
    hitstop: 0,
    actionCooldown: 0,
    warnBeepTimer: 0,
    alarmPauseTimer: 0,
    roundClearTimer: 0,
    pendingRoundWait: 0,

    /* Chain drop window */
    chainCount: 0,
    chainWindow: 0,

    /* Entities */
    items: [],
    decor: [],
    particles: [],
    floats: [],
    collectedFlash: [],

    /* UI timers */
    toastTimer: 0,
    lastStats: null,
  };

  function updateMuteUI() {
    const m = Sound.isMuted();
    el.muteIcon.textContent = m ? '🔇' : '🔊';
    el.muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false');
  }
  updateMuteUI();

  function showToast(text, tone) {
    el.toast.textContent = text;
    el.toast.className = 'toast-banner show' + (tone ? ` ${tone}` : '');
    state.toastTimer = 1.65;
  }

  function addFloat(x, y, text, color, scale) {
    state.floats.push({
      x, y, text,
      color: color || '#ffdf6b',
      scale: scale || 1,
      vy: -56,
      life: 1.0,
    });
  }

  function spawnBurst(x, y, color, count, speed) {
    const n = count || 12;
    const spd = speed || 140;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      const v = spd * (0.45 + Math.random() * 0.75);
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v - 45,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 360,
      });
    }
  }

  function spawnRing(x, y, color) {
    state.particles.push({
      ring: true,
      x, y,
      radius: 10,
      color: color || '#ffdf6b',
      life: 0.36,
      maxLife: 0.36,
    });
  }

  function setOverlay(name) {
    el.titleOverlay.classList.toggle('overlay-visible', name === 'title');
    el.roundOverlay.classList.toggle('overlay-visible', name === 'roundClear');
    el.alarmOverlay.classList.toggle('overlay-visible', name === 'alarmPause');
    el.resultOverlay.classList.toggle('overlay-visible', name === 'result');
  }

  function loadRound(idx) {
    const cfg = ROUNDS[idx];
    state.roundIndex = idx;
    state.roundAlarms = 0;
    state.pendingRoundWait = 0;
    state.sweetWidth = cfg.sweetWidth;
    state.sweetCenter = 0.5;
    state.cursor = 0.15;
    state.cursorDir = 1;
    state.alarm = Math.max(0, Math.min(state.alarm * 0.45, 25));
    state.resonance = 1.0;
    state.lastDir = 0;
    state.decor = cfg.decor.map((d) => ({
      type: d.type,
      x: COL_XS[d.col],
      y: SHELF_YS[d.row] - 28,
      row: d.row,
      col: d.col,
    }));

    state.items = cfg.items.map((it, i) => ({
      id: `${idx}-${i}`,
      type: it.type,
      role: it.role, // 'target' | 'upper'
      row: it.row,
      col: it.col,
      x: COL_XS[it.col],
      y: SHELF_YS[it.row] - (it.role === 'upper' ? 24 : 21),
      baseX: COL_XS[it.col],
      baseY: SHELF_YS[it.row] - (it.role === 'upper' ? 24 : 21),
      vx: 0,
      vy: 0,
      angle: it.startTilt || (it.role === 'upper' ? 0.1 : 0.2),
      angVel: 0,
      slip: 0,
      resistance: it.resistance || 110,
      springBack: it.springBack || 4,
      coilSpin: 0,
      status: it.role === 'upper' ? 'upper' : 'jammed', // upper | jammed | falling | collected
      wobbleHit: 0,
      fallGlow: 0,
    }));

    updateSweetBarDOM();
    syncHUD();
    if (state.mode === 'playing') {
      showToast(`${cfg.name} — ${cfg.desc}`, 'mint');
    }
  }

  function updateSweetBarDOM() {
    const leftPct = (state.sweetCenter - state.sweetWidth / 2) * 100;
    const widthPct = state.sweetWidth * 100;
    const coreW = widthPct * 0.36;
    const coreL = (state.sweetCenter * 100) - coreW / 2;
    el.sweetZone.style.left = `${leftPct}%`;
    el.sweetZone.style.width = `${widthPct}%`;
    el.sweetCore.style.left = `${coreL}%`;
    el.sweetCore.style.width = `${coreW}%`;
  }

  function targetItems() {
    return state.items.filter((it) => it.role === 'target');
  }

  function syncHUD() {
    el.hudRound.textContent = `${Math.min(state.roundIndex + 1, ROUNDS.length)}/${ROUNDS.length}`;
    el.hudTime.textContent = Math.max(0, state.timeLeft).toFixed(1);
    el.hudTime.classList.toggle('low', state.timeLeft <= 12 && state.mode === 'playing');
    el.hudScore.textContent = state.score.toLocaleString('ko-KR');
    el.hudBest.textContent = state.best.toLocaleString('ko-KR');
    el.titleBest.textContent = state.best.toLocaleString('ko-KR');

    const targets = targetItems();
    const got = targets.filter((t) => t.status === 'collected').length;
    el.hudTarget.textContent = `${got}/${targets.length}`;

    const pct = Math.round(Math.min(100, Math.max(0, state.alarm)));
    el.alarmFill.style.width = `${pct}%`;
    el.alarmText.textContent = `${pct}%`;
    el.alarmTrack.setAttribute('aria-valuenow', String(pct));
    el.sirenDot.className = 'siren-dot' + (pct >= 75 ? ' danger' : pct >= 48 ? ' warn' : '');

    el.strikeDots.forEach((pip, i) => {
      pip.classList.toggle('active', i < state.alarms);
    });

    if (state.combo >= 2) {
      el.comboBadge.textContent = `${state.combo} COMBO`;
      el.comboBadge.classList.remove('hidden');
    } else {
      el.comboBadge.classList.add('hidden');
    }

    el.alarmVignette.style.opacity =
      state.mode === 'alarmPause'
        ? String(0.55 + Math.sin(performance.now() * 0.025) * 0.25)
        : pct >= 72
          ? String(((pct - 72) / 28) * 0.42)
          : '0';
  }

  function startGame() {
    Sound.unlock();
    state.score = 0;
    state.timeLeft = TOTAL_TIME;
    state.alarm = 0;
    state.alarms = 0;
    state.rescuedTotal = 0;
    state.maxChain = 0;
    state.perfectHits = 0;
    state.combo = 0;
    state.roundsCleared = 0;
    state.endedByAlarm = false;
    state.endedByTime = false;
    state.chainCount = 0;
    state.chainWindow = 0;
    state.particles = [];
    state.floats = [];
    state.collectedFlash = [];
    state.tilt = 0;
    state.tiltVel = 0;
    state.shakeX = 0;
    state.shakeY = 0;
    el.downloadNote.textContent = '';

    setOverlay(null);
    state.mode = 'playing';
    loadRound(0);
    Sound.tapPerfect(0);
  }

  function goHome() {
    state.mode = 'title';
    setOverlay('title');
    loadRound(0);
    syncHUD();
  }

  function evaluateTiming() {
    const dist = Math.abs(state.cursor - state.sweetCenter);
    const halfSweet = state.sweetWidth / 2;
    if (dist <= halfSweet * 0.36) return 'perfect';
    if (dist <= halfSweet) return 'good';
    return 'rough';
  }

  function triggerAlarm() {
    state.alarm = 22;
    state.alarms += 1;
    state.roundAlarms += 1;
    state.combo = 0;
    state.score = Math.max(0, state.score - 150);
    state.sirenFlash = 1.9;
    Sound.siren();
    spawnBurst(200, 42, '#ff3b52', 18, 170);
    el.alarmSub.textContent =
      state.alarms >= MAX_ALARMS
        ? '경보 3회 누적! 경비원 출동으로 도주합니다.'
        : `경비원이 쳐다봤습니다! (-150점 · 경고 ${state.alarms}/${MAX_ALARMS})`;

    if (state.alarms >= MAX_ALARMS) {
      state.endedByAlarm = true;
      state.mode = 'alarmPause';
      state.alarmPauseTimer = 1.35;
      setOverlay('alarmPause');
    } else {
      state.mode = 'alarmPause';
      state.alarmPauseTimer = 1.45;
      setOverlay('alarmPause');
    }
    syncHUD();
  }

  function releaseItem(it, impulseX, impulseY, fromChain) {
    if (it.status === 'falling' || it.status === 'collected') return;
    it.status = 'falling';
    it.slip = it.resistance;
    it.vx = impulseX;
    it.vy = impulseY;
    it.angVel = (impulseX >= 0 ? 1 : -1) * (4.5 + Math.random() * 3.5);
    it.fallGlow = 1.0;

    if (fromChain) {
      state.hitstop = 0.048;
      spawnRing(it.x, it.y, '#ffdf6b');
      spawnBurst(it.x, it.y, '#fff2b0', 14, 165);
      Sound.clank();
    } else {
      spawnBurst(it.x, it.y + 18, '#b5f5ec', 10, 110);
      Sound.spring();
    }

    // Gentle aim assist for falling upper items so chain hits feel awesome & fair
    if (it.role === 'upper') {
      const below = state.items.find(
        (other) => other.status === 'jammed' && other.row > it.row && Math.abs(other.col - it.col) <= 1
      );
      if (below) {
        it.targetRef = below;
      }
    }
  }

  function handleAction(action) {
    if (state.mode === 'title') {
      if (action === 'drop') startGame();
      return;
    }
    if (state.mode === 'roundClear') {
      if (state.roundClearTimer <= 0.1 || action === 'drop') proceedNextRound();
      return;
    }
    if (state.mode !== 'playing') return;
    if (state.actionCooldown > 0) return;

    Sound.unlock();
    const cfg = ROUNDS[state.roundIndex];
    const timing = evaluateTiming();
    state.actionCooldown = 0.095;

    let powerMult = 0.85;
    let alarmMult = 1.38;
    let bonusPts = 0;

    if (timing === 'perfect') {
      powerMult = 1.72;
      alarmMult = 0.42;
      state.combo += 1;
      state.perfectHits += 1;
      bonusPts = 35 * Math.min(state.combo, 8);
      state.score += bonusPts;
      Sound.tapPerfect(state.combo);
      spawnRing(200, 260, '#ffcb47');
    } else if (timing === 'good') {
      powerMult = 1.28;
      alarmMult = 0.72;
      state.combo += 1;
      bonusPts = 15 * Math.min(state.combo, 6);
      state.score += bonusPts;
      Sound.tapPerfect(Math.max(0, state.combo - 2));
    } else {
      state.combo = 0;
      Sound.shake(1.1);
    }

    // Check sensor sweep hazard in R4/R5
    const sweepPenalty = cfg.sensorSweep && state.sensorHot ? 1.55 : 1.0;

    if (action === 'left' || action === 'right') {
      const dir = action === 'left' ? -1 : 1;
      // Alternating L <-> R builds resonance swing!
      if (state.lastDir !== 0 && state.lastDir !== dir && state.resonanceTimer > 0) {
        state.resonance = Math.min(1.65, state.resonance + 0.22);
      } else if (state.lastDir === dir) {
        state.resonance = Math.max(0.95, state.resonance - 0.15);
      }
      state.lastDir = dir;
      state.resonanceTimer = 1.25;

      // Cabinet tilt & rattle
      state.tiltVel += dir * 1.45 * powerMult;
      state.shakeX += dir * (timing === 'perfect' ? 7 : 10);
      state.shakeY += 3;

      const alarmGain = (timing === 'rough' ? 22 : timing === 'good' ? 11.5 : 6.5) * cfg.alarmRate * alarmMult * sweepPenalty;
      state.alarm = Math.min(100, state.alarm + alarmGain);

      // Visual feedback label
      const labelText =
        timing === 'perfect'
          ? `PERFECT! +${bonusPts}`
          : timing === 'good'
            ? `톡! GOOD`
            : sweepPenalty > 1.2
              ? '센서 감지! 덜컹!'
              : '거친 덜컹!';
      const labelColor =
        timing === 'perfect' ? '#ffdf5e' : timing === 'good' ? '#6df3d8' : '#ff8c94';
      addFloat(200 + dir * 48, 128, labelText, labelColor, timing === 'perfect' ? 1.15 : 0.95);

      // Impulse jammed items (and gently nudge upper items)
      const activeJammed = state.items.filter((it) => it.status === 'jammed');
      activeJammed.forEach((it) => {
        const gain = 26 * powerMult * state.resonance * (it.role === 'target' ? 1 : 1.1);
        it.slip += gain;
        it.angVel += -dir * 4.2 * powerMult * state.resonance;
        it.coilSpin += 0.8 * powerMult;
        it.wobbleHit = 1.0;

        if (it.slip >= it.resistance) {
          releaseItem(it, -dir * (38 + Math.random() * 24), -55, false);
        }
      });

      // Side shake also nudges loose upper items slightly
      state.items
        .filter((it) => it.status === 'upper')
        .forEach((it) => {
          it.slip += 14 * powerMult;
          it.angVel += -dir * 3.5 * powerMult;
          it.wobbleHit = 0.8;
          if (it.slip >= it.resistance) {
            releaseItem(it, -dir * 20, -25, false);
          }
        });
    } else if (action === 'drop') {
      // Top bump! Specifically targets loose upper-shelf bonus cans for domino drops
      Sound.topBump();
      state.shakeY += 10;
      state.tiltVel += (Math.random() - 0.5) * 0.9;

      const alarmGain = (timing === 'rough' ? 19 : timing === 'good' ? 10 : 5.8) * cfg.alarmRate * alarmMult * sweepPenalty;
      state.alarm = Math.min(100, state.alarm + alarmGain);

      const uppers = state.items.filter((it) => it.status === 'upper');
      if (uppers.length > 0) {
        const picked = uppers[0];
        const gain = 36 * powerMult;
        picked.slip += gain;
        picked.angVel += (Math.random() < 0.5 ? -1 : 1) * 5.2;
        picked.wobbleHit = 1.0;
        addFloat(
          picked.x,
          picked.y - 36,
          timing === 'perfect' ? '위 칸 폭격! PERFECT!' : '위 칸 톡!',
          timing === 'perfect' ? '#ffdf5e' : '#74e8d2',
          1.1
        );
        if (picked.slip >= picked.resistance) {
          releaseItem(picked, 0, -40, false);
          showToast('연쇄 낙하 찬스! 위 칸 음료 투하!', 'gold');
        }
      } else {
        // No upper items left: give a sharp downward jolt to the closest jammed target
        const jammed = state.items
          .filter((it) => it.status === 'jammed')
          .sort((a, b) => (b.slip / b.resistance) - (a.slip / a.resistance));
        if (jammed.length > 0) {
          const it = jammed[0];
          it.slip += 28 * powerMult;
          it.angVel += (Math.random() < 0.5 ? -1 : 1) * 4.5 * powerMult;
          it.wobbleHit = 1.0;
          addFloat(it.x, it.y - 34, timing === 'perfect' ? '수직 톡! PERFECT!' : '수직 톡!', '#ffdf5e', 1.0);
          if (it.slip >= it.resistance) {
            releaseItem(it, (Math.random() - 0.5) * 40, -35, false);
          }
        }
      }
    }

    // Pulse button visual
    const btnEl = action === 'left' ? el.btnLeft : action === 'right' ? el.btnRight : el.btnDrop;
    btnEl.classList.add('pressed');
    setTimeout(() => btnEl.classList.remove('pressed'), 110);

    if (state.alarm >= 100) {
      triggerAlarm();
    }
    syncHUD();
  }

  function collectItem(it) {
    it.status = 'collected';
    state.rescuedTotal += 1;
    state.chainCount += 1;
    state.chainWindow = 1.75;
    if (state.chainCount > state.maxChain) {
      state.maxChain = state.chainCount;
    }

    const base = it.role === 'target' ? 200 : 150;
    const goldBonus = ITEMS[it.type].bonusGold ? 150 : 0;
    let chainBonus = 0;
    let banner = `+${base + goldBonus}`;
    let color = '#74f2d8';

    if (state.chainCount === 2) {
      chainBonus = 300;
      banner = `1+1 대박! +${base + goldBonus + chainBonus}`;
      color = '#ffdf5e';
      Sound.jackpot(2);
      showToast('🎉 1+1 대박 연쇄 낙하! +300 보너스', '');
      spawnBurst(200, CHUTE.y + 20, '#ffcb47', 22, 200);
    } else if (state.chainCount === 3) {
      chainBonus = 650;
      banner = `3연쇄 초대박! +${base + goldBonus + chainBonus}`;
      color = '#ff9f43';
      Sound.jackpot(3);
      showToast('🔥 3연쇄 초대박!! +650 보너스', '');
      spawnBurst(200, CHUTE.y + 18, '#ff9f43', 28, 220);
    } else if (state.chainCount >= 4) {
      chainBonus = 1000;
      banner = `${state.chainCount}연쇄 전설! +${base + goldBonus + chainBonus}`;
      color = '#ff6b81';
      Sound.jackpot(4);
      showToast(`👑 ${state.chainCount}연쇄 전설!! +1000 보너스`, '');
      spawnBurst(200, CHUTE.y + 18, '#ffcb47', 34, 240);
    } else {
      Sound.dropThud();
      spawnBurst(it.x, CHUTE.y + 16, ITEMS[it.type].body, 12, 130);
    }

    state.score += base + goldBonus + chainBonus;
    state.flapVel += 9.5;
    state.shakeY += 5;
    addFloat(it.x, CHUTE.y - 8, banner, color, state.chainCount >= 2 ? 1.28 : 1.0);
    state.collectedFlash.push({ type: it.type, life: 0.9, maxLife: 0.9, x: it.x });
    syncHUD();
  }

  function finishRound() {
    const cfg = ROUNDS[state.roundIndex];
    state.roundsCleared = Math.max(state.roundsCleared, state.roundIndex + 1);
    const cleanBonus = state.roundAlarms === 0 ? 120 : 0;
    state.score += cleanBonus;
    if (cfg.timeBonus > 0 && state.roundIndex < ROUNDS.length - 1) {
      state.timeLeft = Math.min(99, state.timeLeft + cfg.timeBonus);
    }

    if (state.roundIndex >= ROUNDS.length - 1) {
      finishGame(false);
      return;
    }

    Sound.roundClear();
    state.mode = 'roundClear';
    state.roundClearTimer = 1.9;
    el.roundBadge.textContent = `ROUND ${state.roundIndex + 1} CLEAR`;
    el.roundTitle.textContent = `${cfg.name} 탈출 성공!`;
    el.roundSub.textContent = ROUNDS[state.roundIndex + 1].name + ': ' + ROUNDS[state.roundIndex + 1].desc;
    el.roundBonus.textContent =
      cleanBonus > 0
        ? `무경보 +${cleanBonus}점 · 시간 +${cfg.timeBonus}초`
        : `시간 +${cfg.timeBonus}초 보너스`;
    setOverlay('roundClear');
    syncHUD();
  }

  function proceedNextRound() {
    if (state.mode !== 'roundClear') return;
    setOverlay(null);
    state.mode = 'playing';
    loadRound(state.roundIndex + 1);
  }

  function computeRank(score, endedByAlarm, roundsCleared) {
    if (endedByAlarm) return { rank: 'D', title: '경보 울린 도망자' };
    if (score >= 3400 && roundsCleared >= 5) return { rank: 'S+', title: '전설의 자판기 신의 손' };
    if (score >= 2400) return { rank: 'S', title: '자판기 구조대장' };
    if (score >= 1650) return { rank: 'A', title: '심야 톡톡 장인' };
    if (score >= 950) return { rank: 'B', title: '동전 살린 해결사' };
    return { rank: 'C', title: '자판기 견습 톡톡이' };
  }

  function finishGame(byTime) {
    state.endedByTime = !!byTime;
    state.mode = 'result';
    const isNewBest = state.score > state.best;
    if (isNewBest) {
      state.best = state.score;
      saveBest(state.best);
    }

    const { rank, title } = computeRank(state.score, state.endedByAlarm, state.roundsCleared);
    const stats = {
      rank,
      rankTitle: title,
      score: state.score,
      best: state.best,
      roundsCleared: state.roundsCleared,
      rescued: state.rescuedTotal,
      maxChain: Math.max(1, state.maxChain),
      alarms: state.alarms,
      perfectHits: state.perfectHits,
      date: new Date(),
    };
    state.lastStats = stats;

    el.resultBadge.textContent = state.endedByAlarm
      ? '🚨 경보 3회 도주 엔딩'
      : state.endedByTime
        ? '⏰ 시간 종료!'
        : '🎉 5라운드 완전 정복!';
    el.resultRank.textContent = rank;
    el.resultRankTitle.textContent = title;
    el.resultScore.textContent = state.score.toLocaleString('ko-KR');
    el.newBestTag.classList.toggle('hidden', !isNewBest);
    el.statRounds.textContent = `${state.roundsCleared}/5`;
    el.statRescued.textContent = `${state.rescuedTotal}개`;
    el.statChain.textContent = `${stats.maxChain}연쇄`;
    el.statAlarms.textContent = `${state.alarms}회`;
    el.statPerfect.textContent = `${state.perfectHits}회`;
    el.statBest.textContent = state.best.toLocaleString('ko-KR');

    Cert.renderCertificate(el.certPreview, stats);
    setOverlay('result');
    syncHUD();

    if (state.endedByAlarm) {
      Sound.siren();
    } else {
      Sound.finishWin();
    }
  }

  /* Update simulation */
  function step(dt) {
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) {
        el.toast.classList.remove('show');
      }
    }

    // Spring-back cabinet physics always updates smoothly
    const springK = 140;
    const damp = 11.5;
    state.tiltVel += (-springK * state.tilt - damp * state.tiltVel) * dt;
    state.tilt += state.tiltVel * dt;
    state.shakeX *= Math.pow(0.002, dt);
    state.shakeY *= Math.pow(0.002, dt);

    state.flapVel += (-78 * state.flapOpen - 9 * state.flapVel) * dt;
    state.flapOpen = Math.max(0, state.flapOpen + state.flapVel * dt);

    if (state.sirenFlash > 0) state.sirenFlash = Math.max(0, state.sirenFlash - dt);
    if (state.actionCooldown > 0) state.actionCooldown = Math.max(0, state.actionCooldown - dt);
    if (state.resonanceTimer > 0) {
      state.resonanceTimer -= dt;
      if (state.resonanceTimer <= 0) state.resonance = 1.0;
    }

    // Hitstop pause for juicy chain impact
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }

    if (state.mode === 'alarmPause') {
      state.alarmPauseTimer -= dt;
      if (state.alarmPauseTimer <= 0) {
        if (state.endedByAlarm) {
          finishGame(false);
        } else {
          setOverlay(null);
          state.mode = 'playing';
          syncHUD();
        }
      }
      return;
    }

    if (state.mode === 'roundClear') {
      state.roundClearTimer -= dt;
      updateParticles(dt);
      if (state.roundClearTimer <= 0) {
        proceedNextRound();
      }
      return;
    }

    if (state.mode !== 'playing') {
      // Gentle idle animation on title screen
      state.sensorPhase += dt;
      updateParticles(dt);
      return;
    }

    const cfg = ROUNDS[state.roundIndex];

    // Timer
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finishGame(true);
      return;
    }

    // Timing cursor sweep
    state.cursor += state.cursorDir * cfg.cursorSpeed * dt;
    if (state.cursor >= 1) {
      state.cursor = 1;
      state.cursorDir = -1;
    } else if (state.cursor <= 0) {
      state.cursor = 0;
      state.cursorDir = 1;
    }
    el.timingCursor.style.left = `${state.cursor * 100}%`;

    // Alarm natural cooldown
    state.alarm = Math.max(0, state.alarm - cfg.coolRate * dt);
    if (state.alarm >= 75) {
      state.warnBeepTimer -= dt;
      if (state.warnBeepTimer <= 0) {
        state.warnBeepTimer = 0.55;
        Sound.warnBeep();
      }
    }

    // Sensor sweep in R4/R5
    state.sensorPhase += dt * 1.35;
    state.sensorHot = cfg.sensorSweep && Math.sin(state.sensorPhase) > 0.45;
    if (cfg.sensorSweep) {
      el.timingHint.textContent = state.sensorHot
        ? '🚨 적외선 스캔 중! 잠깐 기다리거나 황금 톡!'
        : '스캔 꺼짐! 지금이 흔들기 찬스!';
    } else {
      el.timingHint.textContent = '황금 구간에서 톡! 누르면 충격 UP · 경보 DOWN';
    }

    // Chain window decay
    if (state.chainWindow > 0) {
      state.chainWindow -= dt;
      if (state.chainWindow <= 0) state.chainCount = 0;
    }

    // Update items
    state.items.forEach((it) => {
      if (it.status === 'collected') return;
      if (it.wobbleHit > 0) it.wobbleHit = Math.max(0, it.wobbleHit - dt * 3.5);

      if (it.status === 'jammed' || it.status === 'upper') {
        // Spring pendulum wobble back toward tilted rest angle
        const rest = it.status === 'upper' ? 0.12 : 0.18 + (it.slip / it.resistance) * 0.42;
        it.angVel += (-44 * (it.angle - rest) - 6.8 * it.angVel) * dt;
        it.angle += it.angVel * dt;
        // Slight spring-back friction on stuck items (R3-R5 tension)
        if (it.status === 'jammed' && it.slip > 0 && it.springBack > 0) {
          it.slip = Math.max(0, it.slip - it.springBack * dt);
        }
        // Visibly inch closer to falling off the shelf!
        const frac = Math.min(1, it.slip / it.resistance);
        it.y = it.baseY + frac * 14;
      } else if (it.status === 'falling') {
        it.vy += 1120 * dt;
        // Gentle homing steer toward target underneath for gratifying dominoes
        if (it.targetRef && it.targetRef.status === 'jammed') {
          const dx = it.targetRef.x - it.x;
          it.vx += Math.sign(dx) * Math.min(Math.abs(dx) * 8.5, 420) * dt;
        }
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.angle += it.angVel * dt;
        it.fallGlow = Math.max(0, it.fallGlow - dt * 1.4);

        // Bounce off showcase glass side walls
        if (it.x < GLASS.x + 22) {
          it.x = GLASS.x + 22;
          it.vx = Math.abs(it.vx) * 0.65;
          Sound.clank();
        } else if (it.x > GLASS.x + GLASS.w - 22) {
          it.x = GLASS.x + GLASS.w - 22;
          it.vx = -Math.abs(it.vx) * 0.65;
          Sound.clank();
        }

        // Check collision against other jammed/upper items for 1+1 chain drops!
        state.items.forEach((other) => {
          if (other === it || (other.status !== 'jammed' && other.status !== 'upper')) return;
          const dx = other.x - it.x;
          const dy = other.y - it.y;
          if (Math.abs(dx) < 38 && Math.abs(dy) < 42) {
            it.targetRef = null;
            releaseItem(other, Math.sign(dx || 1) * 58, -85, true);
            it.vy = Math.max(120, it.vy * 0.58);
            it.vx = -Math.sign(dx || 1) * 62;
            addFloat(other.x, other.y - 26, '연쇄 쾅!', '#ffdf5e', 1.15);
          }
        });

        // Reached pickup chute
        if (it.y >= CHUTE.y + 22) {
          collectItem(it);
        }
      }
    });

    updateParticles(dt);

    // Check round clear (all targets rescued; briefly allow falling upper bonus cans to land)
    const targets = targetItems();
    const allTargetsDone = targets.length > 0 && targets.every((t) => t.status === 'collected');
    if (allTargetsDone) {
      const anyFalling = state.items.some((it) => it.status === 'falling');
      if (!anyFalling) {
        finishRound();
      } else {
        state.pendingRoundWait += dt;
        if (state.pendingRoundWait >= 1.15) {
          finishRound();
        }
      }
    }

    syncHUD();
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      if (p.ring) {
        p.radius += dt * 165;
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = state.floats.length - 1; i >= 0; i--) {
      const f = state.floats[i];
      f.life -= dt * 0.95;
      f.y += f.vy * dt;
      f.vy *= 0.95;
      if (f.life <= 0) state.floats.splice(i, 1);
    }

    for (let i = state.collectedFlash.length - 1; i >= 0; i--) {
      const c = state.collectedFlash[i];
      c.life -= dt;
      if (c.life <= 0) state.collectedFlash.splice(i, 1);
    }
  }

  /* Render crisp vending machine scene */
  function draw(now) {
    ctx.clearRect(0, 0, CW, CH);

    // Floor shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(CW / 2, 560, 198, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Machine transform (pivots near bottom base)
    ctx.save();
    ctx.translate(CW / 2 + state.shakeX, 552 + state.shakeY);
    ctx.rotate(state.tilt * 0.085);
    ctx.translate(-CW / 2, -552);

    // Siren beacon mounted on top
    const sirenHot = state.alarm >= 75 || state.sirenFlash > 0;
    const beaconX = 198;
    const beaconY = 18;
    if (sirenHot) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.022);
      const sg = ctx.createRadialGradient(beaconX, beaconY, 4, beaconX, beaconY, 68 + pulse * 24);
      sg.addColorStop(0, 'rgba(255, 59, 82, 0.85)');
      sg.addColorStop(1, 'rgba(255, 59, 82, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(beaconX, beaconY, 92, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#334155';
    roundRect(ctx, beaconX - 30, 26, 60, 14, 4);
    ctx.fill();
    ctx.fillStyle = sirenHot ? (Math.sin(now * 0.024) > 0 ? '#ff3b52' : '#ff9f43') : '#ffca44';
    roundRect(ctx, beaconX - 20, 6, 40, 22, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(beaconX - 11, 10, 6, 12);

    // Cabinet outer shell (retro coral red + metallic shading)
    const shellGrad = ctx.createLinearGradient(26, 0, 434, 0);
    shellGrad.addColorStop(0, '#9e2624');
    shellGrad.addColorStop(0.14, '#e24943');
    shellGrad.addColorStop(0.5, '#ef5c55');
    shellGrad.addColorStop(0.86, '#cb3631');
    shellGrad.addColorStop(1, '#851b19');
    roundRect(ctx, 26, 36, 408, 520, 22);
    ctx.fillStyle = shellGrad;
    ctx.fill();
    ctx.strokeStyle = '#5c1412';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Rubber feet
    ctx.fillStyle = '#1f2937';
    roundRect(ctx, 56, 552, 46, 12, 5);
    ctx.fill();
    roundRect(ctx, 358, 552, 46, 12, 5);
    ctx.fill();

    // Illuminated top marquee
    roundRect(ctx, 48, 48, 364, 30, 8);
    ctx.fillStyle = '#1b2439';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffe58f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13.5px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('24H 톡톡 자판기  ·  1+1 연쇄 대박!', 230, 63);

    // Showcase recessed frame
    roundRect(ctx, GLASS.x - 5, GLASS.y - 5, GLASS.w + 10, GLASS.h + 10, 12);
    ctx.fillStyle = '#1f293d';
    ctx.fill();

    // Showcase illuminated interior
    ctx.save();
    roundRect(ctx, GLASS.x, GLASS.y, GLASS.w, GLASS.h, 9);
    ctx.clip();

    const intGrad = ctx.createLinearGradient(0, GLASS.y, 0, GLASS.y + GLASS.h);
    intGrad.addColorStop(0, '#eef7fb');
    intGrad.addColorStop(0.55, '#d5eaf2');
    intGrad.addColorStop(1, '#b8d7e4');
    ctx.fillStyle = intGrad;
    ctx.fillRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);

    // Vertical LED strip glow inside glass edges
    const ledLeft = ctx.createLinearGradient(GLASS.x, 0, GLASS.x + 20, 0);
    ledLeft.addColorStop(0, 'rgba(255,255,255,0.65)');
    ledLeft.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ledLeft;
    ctx.fillRect(GLASS.x, GLASS.y, 20, GLASS.h);

    // Back-row shadow recess
    ctx.fillStyle = 'rgba(30, 52, 74, 0.1)';
    SHELF_YS.forEach((sy) => {
      ctx.fillRect(GLASS.x, sy - 64, GLASS.w, 64);
    });

    // Decor (background stock cans/snacks, slightly faded)
    state.decor.forEach((d) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      drawItemSprite(ctx, d.type, 0.92, { alpha: 0.62 });
      ctx.restore();
    });

    // Shelves & spiral coils
    SHELF_YS.forEach((sy, rIdx) => {
      // Shelf tray bar
      const sg = ctx.createLinearGradient(0, sy, 0, sy + 12);
      sg.addColorStop(0, '#62748c');
      sg.addColorStop(0.5, '#96a9bf');
      sg.addColorStop(1, '#3b4a5e');
      ctx.fillStyle = sg;
      ctx.fillRect(GLASS.x, sy, GLASS.w, 11);

      // Price tag strip
      ctx.fillStyle = '#1f2a40';
      ctx.fillRect(GLASS.x, sy + 9, GLASS.w, 13);
      COL_XS.forEach((cx, cIdx) => {
        ctx.fillStyle = '#fde68a';
        ctx.font = '800 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${['A', 'B', 'C'][rIdx]}${cIdx + 1}`, cx, sy + 15.5);

        // Spiral coil rings behind slot
        ctx.strokeStyle = 'rgba(65, 82, 102, 0.52)';
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.arc(cx, sy - 10 - k * 5, 11 - k * 2, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
      });
    });

    // Sensor sweep infrared beam (R4/R5)
    const cfg = ROUNDS[state.roundIndex] || ROUNDS[0];
    if (cfg.sensorSweep && state.mode === 'playing') {
      const scanY = GLASS.y + ((Math.sin(state.sensorPhase) + 1) / 2) * GLASS.h;
      const hot = state.sensorHot;
      ctx.fillStyle = hot ? 'rgba(255, 59, 82, 0.22)' : 'rgba(255, 195, 75, 0.08)';
      ctx.fillRect(GLASS.x, scanY - 18, GLASS.w, 36);
      ctx.fillStyle = hot ? 'rgba(255, 59, 82, 0.88)' : 'rgba(255, 200, 80, 0.35)';
      ctx.fillRect(GLASS.x, scanY - 1.5, GLASS.w, 3);
    }

    // Active interactive items (upper loose, jammed targets, falling)
    state.items.forEach((it) => {
      if (it.status === 'collected') return;

      ctx.save();
      ctx.translate(it.x, it.y);

      // Subtle guide ring behind jammed target / loose upper item
      if (it.status === 'jammed') {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
        ctx.strokeStyle = `rgba(255, 91, 87, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 3]);
        roundRect(ctx, -25, -33, 50, 66, 9);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (it.status === 'upper') {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
        ctx.strokeStyle = `rgba(255, 203, 71, ${0.55 + pulse * 0.45})`;
        ctx.lineWidth = 2.6;
        roundRect(ctx, -24, -32, 48, 64, 9);
        ctx.stroke();
      }

      if (it.fallGlow > 0) {
        ctx.shadowColor = 'rgba(255, 214, 78, 0.8)';
        ctx.shadowBlur = 14 * it.fallGlow;
      }

      ctx.rotate(it.angle);
      drawItemSprite(ctx, it.type, 1.06);
      ctx.restore();

      // Slip progress mini-bar above jammed items
      if (it.status === 'jammed') {
        const frac = Math.min(1, Math.max(0, it.slip / it.resistance));
        const bx = it.x - 20;
        const by = it.y - 42;
        ctx.fillStyle = 'rgba(16, 22, 36, 0.82)';
        roundRect(ctx, bx, by, 40, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = frac > 0.72 ? '#2cd4b2' : frac > 0.35 ? '#ffcb47' : '#ff6b63';
        roundRect(ctx, bx + 1, by + 1, Math.max(3, 38 * frac), 5, 2.5);
        ctx.fill();
      } else if (it.status === 'upper') {
        // Bouncing down arrow badge reminding player Space/Top-bump drops this!
        const bob = Math.sin(now * 0.009) * 3;
        ctx.fillStyle = '#ffcb47';
        ctx.strokeStyle = '#4f2f00';
        ctx.lineWidth = 1.6;
        roundRect(ctx, it.x - 22, it.y - 48 + bob, 44, 15, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#331d00';
        ctx.font = '900 8.5px "Noto Sans CJK KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('▼ 톡!', it.x, it.y - 40.5 + bob);
      }
    });

    // Diagonal glass reflection stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(GLASS.x + 18, GLASS.y);
    ctx.lineTo(GLASS.x + 68, GLASS.y);
    ctx.lineTo(GLASS.x - 10, GLASS.y + 180);
    ctx.lineTo(GLASS.x - 10, GLASS.y + 110);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(GLASS.x + 190, GLASS.y);
    ctx.lineTo(GLASS.x + 218, GLASS.y);
    ctx.lineTo(GLASS.x + 100, GLASS.y + GLASS.h);
    ctx.lineTo(GLASS.x + 72, GLASS.y + GLASS.h);
    ctx.closePath();
    ctx.fill();

    // Inner glass border shadow
    roundRect(ctx, GLASS.x, GLASS.y, GLASS.w, GLASS.h, 9);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();

    // Right side control bezel (digital LED, coin slot, keypad, card reader)
    roundRect(ctx, 356, 88, 66, 326, 10);
    ctx.fillStyle = '#1f283d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // LED segment readout
    roundRect(ctx, 364, 102, 50, 32, 6);
    ctx.fillStyle = '#0c121e';
    ctx.fill();
    ctx.fillStyle = '#2cd4b2';
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`R${Math.min(state.roundIndex + 1, 5)}`, 389, 118);

    // Card tap pad
    roundRect(ctx, 366, 146, 46, 52, 6);
    ctx.fillStyle = '#2e3c5a';
    ctx.fill();
    ctx.fillStyle = '#ffcb47';
    ctx.font = '900 9px sans-serif';
    ctx.fillText('TAP', 389, 165);
    ctx.fillStyle = '#6ee7d2';
    ctx.fillRect(374, 178, 30, 6);

    // Keypad buttons
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = r === 3 && c === 2 ? '#ff5b57' : '#d5deed';
        roundRect(ctx, 367 + c * 16, 212 + r * 18, 12, 13, 3);
        ctx.fill();
      }
    }

    // Coin slot
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, 376, 302, 26, 42, 6);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(387, 310, 4, 24);

    // Return lever
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, 374, 356, 30, 26, 5);
    ctx.fill();

    // Pickup chute flap at bottom
    roundRect(ctx, CHUTE.x - 4, CHUTE.y - 4, CHUTE.w + 8, CHUTE.h + 8, 12);
    ctx.fillStyle = '#182032';
    ctx.fill();

    roundRect(ctx, CHUTE.x, CHUTE.y, CHUTE.w, CHUTE.h, 9);
    ctx.fillStyle = '#090e1a';
    ctx.fill();

    // Collected mini items peeking inside bin
    state.collectedFlash.forEach((cf) => {
      const a = Math.min(1, cf.life / 0.4);
      ctx.save();
      ctx.translate(cf.x, CHUTE.y + 48 + (1 - cf.life / cf.maxLife) * 8);
      ctx.rotate(0.45);
      drawItemSprite(ctx, cf.type, 0.78, { alpha: a });
      ctx.restore();
    });

    // Swinging translucent flap
    const flapLift = Math.min(34, state.flapOpen * 12);
    const fh = Math.max(22, 66 - flapLift);
    const fg = ctx.createLinearGradient(0, CHUTE.y + 8, 0, CHUTE.y + 8 + fh);
    fg.addColorStop(0, 'rgba(180, 210, 232, 0.36)');
    fg.addColorStop(1, 'rgba(90, 124, 152, 0.2)');
    roundRect(ctx, CHUTE.x + 8, CHUTE.y + 8, CHUTE.w - 16, fh, 6);
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '800 13px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('배 출 구  (PUSH)', CHUTE.x + CHUTE.w / 2, CHUTE.y + 18 + Math.min(20, fh * 0.35));

    // Side status sticker
    roundRect(ctx, 356, 452, 66, 90, 10);
    ctx.fillStyle = '#25314b';
    ctx.fill();
    ctx.fillStyle = state.resonance > 1.2 ? '#ffcb47' : '#9fb0cf';
    ctx.font = '900 10px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('리듬탄력', 389, 478);
    ctx.font = '900 18px sans-serif';
    ctx.fillStyle = state.resonance > 1.2 ? '#ffdf6b' : '#fff';
    ctx.fillText(`${state.resonance.toFixed(1)}x`, 389, 506);

    ctx.restore(); // end machine tilt transform

    // Particles (world space)
    state.particles.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Floating callout texts
    state.floats.forEach((f) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
      ctx.translate(f.x, f.y);
      ctx.scale(f.scale, f.scale);
      ctx.font = '900 18px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(12, 16, 28, 0.9)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    });
  }

  /* Main animation loop */
  let lastTs = performance.now();
  function loop(ts) {
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    step(dt);
    draw(ts);
    requestAnimationFrame(loop);
  }

  /* Bind controls */
  function bindButton(btn, action) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleAction(action);
    });
  }
  bindButton(el.btnLeft, 'left');
  bindButton(el.btnDrop, 'drop');
  bindButton(el.btnRight, 'right');

  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    if (ny < 0.36) {
      handleAction('drop');
    } else if (nx < 0.5) {
      handleAction('left');
    } else {
      handleAction('right');
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyM') {
      Sound.toggleMute();
      updateMuteUI();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      handleAction('left');
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      handleAction('right');
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      handleAction('drop');
    } else if (e.code === 'Enter') {
      if (state.mode === 'title') startGame();
      else if (state.mode === 'roundClear') proceedNextRound();
      else if (state.mode === 'result') startGame();
    }
  });

  el.muteBtn.addEventListener('click', () => {
    Sound.toggleMute();
    updateMuteUI();
  });
  el.startBtn.addEventListener('click', startGame);
  el.nextRoundBtn.addEventListener('click', proceedNextRound);
  el.retryBtn.addEventListener('click', startGame);
  el.homeBtn.addEventListener('click', goHome);
  el.downloadCertBtn.addEventListener('click', () => {
    if (!state.lastStats) return;
    Cert.downloadCertificate(state.lastStats, (filename, w, h) => {
      el.downloadNote.textContent = `저장 완료: ${filename} (${w}×${h} PNG)`;
    });
  });

  /* Expose harmless read-only snapshot for automated QA inspection */
  window.__VENDING_DEBUG__ = {
    getState() {
      return {
        mode: state.mode,
        roundIndex: state.roundIndex,
        score: state.score,
        best: state.best,
        timeLeft: state.timeLeft,
        alarm: state.alarm,
        alarms: state.alarms,
        rescuedTotal: state.rescuedTotal,
        maxChain: state.maxChain,
        cursor: state.cursor,
        itemsLeft: state.items.filter((i) => i.status !== 'collected').length,
      };
    },
  };

  /* Initial setup */
  loadRound(0);
  syncHUD();
  requestAnimationFrame(loop);
})();
