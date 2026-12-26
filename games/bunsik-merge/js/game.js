(() => {
  'use strict';

  const { ITEMS, pickNextDropTier, getRankTitle } = window.BunsikItems;
  const { WORLD_W, SPAWN_Y, PhysicsWorld } = window.BunsikPhysics;
  const { drawItemIcon, GameRenderer } = window.BunsikRenderer;
  const { generateReceiptCanvas } = window.BunsikReceipt;
  const Audio = window.BunsikAudio;

  const STORAGE_BEST_SCORE = 'bunsik_merge_best_score_v1';
  const STORAGE_BEST_TIER = 'bunsik_merge_best_tier_v1';

  const canvas = document.getElementById('gameCanvas');
  const nextSideCanvas = document.getElementById('nextSideCanvas');
  const nextMiniCanvas = document.getElementById('nextMiniCanvas');
  const nextSideName = document.getElementById('nextSideName');
  const scoreVal = document.getElementById('scoreVal');
  const bestVal = document.getElementById('bestVal');
  const curMaxName = document.getElementById('curMaxName');
  const bestMaxName = document.getElementById('bestMaxName');
  const mergeCountVal = document.getElementById('mergeCountVal');
  const comboTag = document.getElementById('comboTag');
  const dangerBanner = document.getElementById('dangerBanner');
  const btnMute = document.getElementById('btnMute');
  const btnRestart = document.getElementById('btnRestart');
  const evoList = document.getElementById('evoList');
  const mobileEvoTrack = document.getElementById('mobileEvoTrack');

  const gameOverModal = document.getElementById('gameOverModal');
  const receiptPreview = document.getElementById('receiptPreview');
  const finalScoreEl = document.getElementById('finalScore');
  const finalBestItemEl = document.getElementById('finalBestItem');
  const finalHighScoreEl = document.getElementById('finalHighScore');
  const finalRankTextEl = document.getElementById('finalRankText');
  const newRecordBadge = document.getElementById('newRecordBadge');
  const btnDownloadReceipt = document.getElementById('btnDownloadReceipt');
  const btnPlayAgain = document.getElementById('btnPlayAgain');

  const renderer = new GameRenderer(canvas);
  const evoRowEls = [];
  const mobileEvoEls = [];

  const state = {
    score: 0,
    highScore: parseInt(localStorage.getItem(STORAGE_BEST_SCORE) || '0', 10) || 0,
    bestTierEver: parseInt(localStorage.getItem(STORAGE_BEST_TIER) || '-1', 10),
    bestTierInRun: 0,
    totalMerges: 0,
    mergeCounts: new Array(ITEMS.length).fill(0),
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    currentTier: 0,
    nextTier: 1,
    aimX: WORLD_W / 2,
    canDrop: true,
    canDropAt: 0,
    isNewRecord: false,
    receiptCanvas: null,
    keys: { left: false, right: false },
    activeTouchId: null
  };

  const world = new PhysicsWorld(ITEMS, {
    onMerge: handleMerge,
    onImpact: (speed) => Audio.playImpact(speed)
  });

  function buildEvolutionCharts() {
    evoList.innerHTML = '';
    mobileEvoTrack.innerHTML = '';
    evoRowEls.length = 0;
    mobileEvoEls.length = 0;

    ITEMS.forEach((item, idx) => {
      // Desktop side row
      const li = document.createElement('li');
      li.className = 'evo-item';
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      drawItemIcon(c, idx);

      const step = document.createElement('span');
      step.className = 'evo-step';
      step.textContent = `${idx + 1}`;

      const name = document.createElement('span');
      name.className = 'evo-name';
      name.textContent = item.name;

      const pts = document.createElement('span');
      pts.className = 'evo-pts';
      pts.textContent = `+${item.score}`;

      li.append(step, c, name, pts);
      evoList.appendChild(li);
      evoRowEls.push(li);

      // Mobile bottom chip
      const chip = document.createElement('div');
      chip.className = 'm-evo-chip';
      const mc = document.createElement('canvas');
      mc.width = 40;
      mc.height = 40;
      drawItemIcon(mc, idx);
      const label = document.createElement('span');
      label.textContent = item.name;
      chip.append(mc, label);
      mobileEvoTrack.appendChild(chip);
      mobileEvoEls.push(chip);
    });
  }

  function updateEvoHighlights() {
    for (let i = 0; i < ITEMS.length; i++) {
      const unlocked = i <= state.bestTierInRun;
      evoRowEls[i].classList.toggle('unlocked', unlocked);
      mobileEvoEls[i].classList.toggle('unlocked', unlocked);
    }
  }

  function syncHud() {
    scoreVal.textContent = state.score.toLocaleString();
    bestVal.textContent = state.highScore.toLocaleString();
    curMaxName.textContent = ITEMS[state.bestTierInRun].name;
    bestMaxName.textContent = state.bestTierEver >= 0 ? ITEMS[state.bestTierEver].name : '-';
    mergeCountVal.textContent = `${state.totalMerges}회`;

    if (state.combo >= 2 && state.comboTimer > 0) {
      comboTag.hidden = false;
      comboTag.textContent = `${state.combo}연속 콤보!`;
    } else {
      comboTag.hidden = true;
    }

    drawItemIcon(nextSideCanvas, state.nextTier);
    drawItemIcon(nextMiniCanvas, state.nextTier);
    nextSideName.textContent = ITEMS[state.nextTier].name;
    updateEvoHighlights();
  }

  function updateMuteUI() {
    btnMute.setAttribute('aria-pressed', Audio.muted ? 'true' : 'false');
  }

  function handleMerge({ fromTier, toTier, x, y, isMaxClear }) {
    state.totalMerges += 1;
    state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
    state.comboTimer = 1.45;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    const basePts = isMaxClear ? 1200 : ITEMS[toTier].score;
    const comboMult = 1 + Math.min(state.combo - 1, 8) * 0.25;
    const gained = Math.round(basePts * comboMult);
    state.score += gained;

    if (!isMaxClear) {
      state.mergeCounts[toTier] += 1;
      if (toTier > state.bestTierInRun) state.bestTierInRun = toTier;
    } else {
      state.mergeCounts[ITEMS.length - 1] += 1;
    }

    if (state.score > state.highScore) {
      state.highScore = state.score;
      state.isNewRecord = true;
      localStorage.setItem(STORAGE_BEST_SCORE, String(state.highScore));
    }

    if (state.bestTierInRun > state.bestTierEver) {
      state.bestTierEver = state.bestTierInRun;
      localStorage.setItem(STORAGE_BEST_TIER, String(state.bestTierEver));
    }

    let popup = `+${gained}`;
    if (isMaxClear) {
      popup = `왕족발 플렉스! +${gained}`;
      Audio.playKingCelebrate();
    } else if (toTier === ITEMS.length - 1) {
      popup = `왕족발 완성! +${gained}`;
      Audio.playKingCelebrate();
    } else {
      if (state.combo >= 2) popup = `${state.combo}연속! +${gained}`;
      Audio.playMerge(toTier, state.combo);
    }

    renderer.spawnMergeBurst(x, y, toTier, popup, isMaxClear || toTier === ITEMS.length - 1);
    syncHud();
  }

  function clampAimX(rawX, tier) {
    const r = ITEMS[tier].radius;
    return Math.max(r + 2, Math.min(WORLD_W - r - 2, rawX));
  }

  function dropCurrentItem() {
    const now = performance.now();
    if (world.gameOver || state.currentTier === null || now < state.canDropAt) return;

    const tier = state.currentTier;
    const x = clampAimX(state.aimX, tier);
    state.aimX = x;

    world.spawnBody(tier, x, SPAWN_Y, {
      vy: 60,
      graceSec: 1.05,
      startScale: 0.85,
      scaleVel: 2.8
    });
    if (tier > state.bestTierInRun) {
      state.bestTierInRun = tier;
    }
    if (state.bestTierInRun > state.bestTierEver) {
      state.bestTierEver = state.bestTierInRun;
      localStorage.setItem(STORAGE_BEST_TIER, String(state.bestTierEver));
    }

    Audio.playDrop();
    state.canDrop = false;
    state.canDropAt = now + 380;
    state.currentTier = state.nextTier;
    state.nextTier = pickNextDropTier();
    state.aimX = clampAimX(state.aimX, state.currentTier);
    syncHud();
  }

  function clientToWorldX(clientX) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return WORLD_W / 2;
    return ((clientX - rect.left) / rect.width) * WORLD_W;
  }

  function bindInputs() {
    canvas.addEventListener('pointerdown', (e) => {
      if (world.gameOver) return;
      Audio.unlock();
      state.aimX = clampAimX(clientToWorldX(e.clientX), state.currentTier);

      if (e.pointerType === 'touch') {
        state.activeTouchId = e.pointerId;
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
      } else if (e.button === 0) {
        dropCurrentItem();
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (world.gameOver) return;
      if (e.pointerType === 'touch' && state.activeTouchId !== e.pointerId) return;
      state.aimX = clampAimX(clientToWorldX(e.clientX), state.currentTier);
    });

    const endTouch = (e) => {
      if (e.pointerType === 'touch' && state.activeTouchId === e.pointerId) {
        state.aimX = clampAimX(clientToWorldX(e.clientX), state.currentTier);
        state.activeTouchId = null;
        dropCurrentItem();
      }
    };
    canvas.addEventListener('pointerup', endTouch);
    canvas.addEventListener('pointercancel', () => {
      state.activeTouchId = null;
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        state.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        state.keys.right = true;
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        if (!world.gameOver && document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          Audio.unlock();
          dropCurrentItem();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        Audio.toggleMute();
        updateMuteUI();
      } else if (e.key === 'r' || e.key === 'R') {
        restartGame();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        state.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        state.keys.right = false;
      }
    });

    btnMute.addEventListener('click', () => {
      Audio.unlock();
      Audio.toggleMute();
      updateMuteUI();
    });

    btnRestart.addEventListener('click', () => {
      Audio.unlock();
      restartGame();
    });

    btnPlayAgain.addEventListener('click', () => {
      Audio.unlock();
      restartGame();
    });

    btnDownloadReceipt.addEventListener('click', downloadReceiptPng);
  }

  function downloadReceiptPng() {
    if (!state.receiptCanvas) return;
    Audio.playReceipt();
    const filename = `k-bunsik-receipt-${state.score}.png`;

    if (state.receiptCanvas.toBlob) {
      state.receiptCanvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = state.receiptCanvas.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  function showGameOver() {
    Audio.playGameOver();
    dangerBanner.hidden = true;

    const receiptCanvas = generateReceiptCanvas({
      score: state.score,
      highScore: state.highScore,
      bestTier: state.bestTierInRun,
      totalMerges: state.totalMerges,
      maxCombo: Math.max(1, state.maxCombo),
      mergeCounts: state.mergeCounts,
      isNewRecord: state.isNewRecord
    });

    state.receiptCanvas = receiptCanvas;
    receiptPreview.src = receiptCanvas.toDataURL('image/png');
    finalScoreEl.textContent = `${state.score.toLocaleString()}점`;
    finalBestItemEl.textContent = ITEMS[state.bestTierInRun].name;
    finalHighScoreEl.textContent = `${state.highScore.toLocaleString()}점`;
    finalRankTextEl.textContent = getRankTitle(state.score, state.bestTierInRun);
    newRecordBadge.hidden = !state.isNewRecord;

    gameOverModal.hidden = false;
  }

  function restartGame() {
    world.reset();
    renderer.particles.length = 0;
    renderer.popups.length = 0;

    state.score = 0;
    state.bestTierInRun = 0;
    state.totalMerges = 0;
    state.mergeCounts.fill(0);
    state.combo = 0;
    state.maxCombo = 0;
    state.comboTimer = 0;
    state.currentTier = pickNextDropTier();
    state.nextTier = pickNextDropTier();
    state.aimX = WORLD_W / 2;
    state.canDrop = true;
    state.canDropAt = 0;
    state.isNewRecord = false;
    state.receiptCanvas = null;

    dangerBanner.hidden = true;
    gameOverModal.hidden = true;
    syncHud();
  }

  let lastTime = performance.now();
  let modalOpened = false;

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!world.gameOver) {
      modalOpened = false;

      if (state.keys.left) {
        state.aimX = clampAimX(state.aimX - 285 * dt, state.currentTier);
      }
      if (state.keys.right) {
        state.aimX = clampAimX(state.aimX + 285 * dt, state.currentTier);
      }

      state.canDrop = now >= state.canDropAt;

      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) {
          state.combo = 0;
          syncHud();
        }
      }

      world.step(dt);

      if (world.isDanger) {
        dangerBanner.hidden = false;
        Audio.playWarn();
      } else {
        dangerBanner.hidden = true;
      }

      if (world.gameOver && !modalOpened) {
        modalOpened = true;
        showGameOver();
      }
    }

    renderer.updateEffects(dt);
    renderer.render(world, state);
    requestAnimationFrame(loop);
  }

  // Expose light read-only debug hooks for automated QA verification
  window.__bunsikDebug = {
    getState: () => ({
      score: state.score,
      highScore: state.highScore,
      bestTierInRun: state.bestTierInRun,
      totalMerges: state.totalMerges,
      bodyCount: world.bodies.length,
      gameOver: world.gameOver,
      canDrop: state.canDrop
    }),
    forceTestGameOver: () => {
      if (!world.gameOver) {
        world.gameOver = true;
        modalOpened = true;
        showGameOver();
      }
    }
  };

  buildEvolutionCharts();
  updateMuteUI();
  bindInputs();
  restartGame();
  requestAnimationFrame(loop);
})();
