/* ============================================================
   동네 사진관: 증명사진 3초 보정·인화 마스터 - 메인 게임 엔진
   Stage 1~10 캠페인 + 무한 러시 + PC/모바일 + localStorage 저장
   ============================================================ */

(() => {
  const SAVE_KEY = 'photoStudioSave_v1';
  const LOGICAL_W = 520;
  const LOGICAL_H = 560;

  // ==================== SAVE STATE ====================
  function defaultSave() {
    return {
      unlockedStage: 1,
      stageStars: {},     // { "1": 3, "2": 2, ... }
      stageBest: {},      // { "1": 3420, ... }
      endlessBestScore: 0,
      endlessBestStreak: 0,
      totalPrinted: 0,
      totalPerfect: 0,
      ownerName: '햇살사진관 사장님'
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...defaultSave(),
        ...parsed,
        stageStars: { ...(parsed.stageStars || {}) },
        stageBest: { ...(parsed.stageBest || {}) }
      };
    } catch (_) {
      return defaultSave();
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function getStatsSummary() {
    let totalStars = 0;
    let clearedStages = 0;
    for (const s of window.PhotoData.STAGES) {
      const st = save.stageStars[String(s.id)] || 0;
      totalStars += st;
      if (st > 0) clearedStages++;
    }
    return {
      totalStars,
      clearedStages,
      endlessBestScore: save.endlessBestScore,
      endlessBestStreak: save.endlessBestStreak,
      totalPrinted: save.totalPrinted,
      totalPerfect: save.totalPerfect
    };
  }

  let save = loadSave();

  // ==================== DOM REFS ====================
  const $ = (id) => document.getElementById(id);

  const screenLobby = $('screen-lobby');
  const screenGame = $('screen-game');
  const stageGrid = $('stage-grid');

  const canvas = $('studio-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = $('canvas-wrap');
  const flashOverlay = $('flash-overlay');
  const floatFeedback = $('float-feedback');
  const printOverlay = $('print-overlay');
  const printPreviewCanvas = $('print-preview-canvas');

  const sliderZoom = $('slider-zoom');
  const sliderBright = $('slider-bright');
  const sliderWarmth = $('slider-warmth');

  const modalResult = $('modal-result');
  const modalCert = $('modal-cert');
  const modalHelp = $('modal-help');
  const certCanvas = $('cert-canvas');
  const certOwnerInput = $('cert-owner-input');

  // ==================== RUNTIME STATE ====================
  let rafId = null;
  let lastFrameMs = 0;
  let lastBeepSec = -1;
  let lastAFLocked = false;
  let samplePhotoDataUrl = null;

  const game = {
    active: false,
    paused: false,
    mode: 'campaign', // 'campaign' | 'endless'
    stageId: 1,
    stageCfg: null,
    timeLeft: 60,
    maxTime: 60,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfectCount: 0,
    printedCount: 0,
    customerIdx: 0,
    customerTarget: 3,

    step: 1, // 1:shutter, 2:crop, 3:retouch, 4:tone, 5:printing
    subject: null,
    liveTime: 0,
    blinkCycle: 0,
    blinkPhase: 0,
    livePose: { blink: 0, tiltDeg: 0, shiftX: 0, shiftY: 0, gazeX: 0, mouthState: 'smile' },
    capturedPose: null,
    afScore: 0,

    // Step scores
    shutterScore: 0,
    cropScore: 0,
    retouchScore: 0,
    toneScore: 0,

    // Crop controls
    cropX: 0,
    cropY: 0,
    cropScale: 1,
    cropAccuracy: 70,

    // Tone controls
    bright: 0,
    warmth: 0,
    toneAccuracy: 70,

    // Dragging state
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOrigCropX: 0,
    dragOrigCropY: 0,

    particles: [],
    customerGrades: [],
    printTimeout: null
  };

  // ==================== CANVAS DPR SETUP ====================
  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_W * dpr);
    canvas.height = Math.round(LOGICAL_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ==================== LOBBY RENDERING ====================
  function renderLobby() {
    const stats = getStatsSummary();
    const rank = window.PhotoData.getRank(stats.totalStars, stats.endlessBestScore);

    $('stat-rank').textContent = rank.title;
    $('stat-stars').textContent = `★ ${stats.totalStars} / 30`;
    $('stat-endless-score').textContent = `${stats.endlessBestScore.toLocaleString()}점`;
    $('stat-endless-streak').textContent = `${stats.endlessBestStreak}명`;
    $('stat-total-prints').textContent = `${stats.totalPrinted}장`;
    certOwnerInput.value = save.ownerName || '햇살사진관 사장님';

    stageGrid.innerHTML = '';
    for (const st of window.PhotoData.STAGES) {
      const unlocked = st.id <= save.unlockedStage;
      const earnedStars = save.stageStars[String(st.id)] || 0;
      const best = save.stageBest[String(st.id)] || 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-card${unlocked ? '' : ' locked'}${earnedStars > 0 ? ' cleared' : ''}`;
      btn.setAttribute('role', 'listitem');
      btn.disabled = !unlocked;
      btn.dataset.stage = String(st.id);

      const uniqueTypes = [...new Set(st.types)].map((tid) => window.PhotoData.CUSTOMER_TYPES[tid].label);
      const starsHtml = [1, 2, 3]
        .map((n) => `<span class="${n <= earnedStars ? 'on' : ''}">★</span>`)
        .join('');

      btn.innerHTML = `
        <div class="stage-top">
          <span class="stage-num">STAGE ${st.id}</span>
          <span class="stage-stars" aria-label="별 ${earnedStars}개">${unlocked ? starsHtml : '🔒'}</span>
        </div>
        <div class="stage-title">${st.title}</div>
        <div class="stage-meta">손님 ${st.customers}명 · ${st.timeLimit}초</div>
        <div class="stage-tags">
          ${uniqueTypes.slice(0, 3).map((t) => `<span class="mini-tag">${t}</span>`).join('')}
        </div>
        ${best > 0 ? `<div class="stage-best">최고 ${best.toLocaleString()}점</div>` : ''}
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          window.PhotoAudio.playClick();
          startCampaignStage(st.id);
        });
      }
      stageGrid.appendChild(btn);
    }

    syncMuteButtons();
  }

  function syncMuteButtons() {
    const icon = window.PhotoAudio.isMuted() ? '🔇' : '🔊';
    $('btn-lobby-mute').textContent = icon;
    $('btn-game-mute').textContent = icon;
  }

  function showScreen(target) {
    screenLobby.classList.toggle('active', target === 'lobby');
    screenGame.classList.toggle('active', target === 'game');
  }

  // ==================== START GAME ====================
  function startCampaignStage(stageId) {
    const cfg = window.PhotoData.STAGES.find((s) => s.id === stageId) || window.PhotoData.STAGES[0];
    clearPendingPrint();
    game.active = true;
    game.paused = false;
    game.mode = 'campaign';
    game.stageId = cfg.id;
    game.stageCfg = cfg;
    game.timeLeft = cfg.timeLimit;
    game.maxTime = cfg.timeLimit;
    game.score = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.perfectCount = 0;
    game.printedCount = 0;
    game.customerIdx = 0;
    game.customerTarget = cfg.customers;
    game.customerGrades = [];
    game.particles = [];
    lastBeepSec = -1;

    $('hud-mode-badge').textContent = `STAGE ${cfg.id}`;
    $('hud-mode-badge').className = 'badge badge-amber';
    $('hud-stage-name').textContent = cfg.title;

    closeAllModals();
    showScreen('game');
    setupCanvasResolution();
    spawnNextCustomer();
    updateHUD();
    startLoop();
  }

  function startEndlessMode() {
    clearPendingPrint();
    game.active = true;
    game.paused = false;
    game.mode = 'endless';
    game.stageId = 0;
    game.stageCfg = window.PhotoData.getEndlessConfig(0);
    game.timeLeft = 36;
    game.maxTime = 50;
    game.score = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.perfectCount = 0;
    game.printedCount = 0;
    game.customerIdx = 0;
    game.customerTarget = Infinity;
    game.customerGrades = [];
    game.particles = [];
    lastBeepSec = -1;

    $('hud-mode-badge').textContent = '무한 러시';
    $('hud-mode-badge').className = 'badge badge-crimson';
    $('hud-stage-name').textContent = '끝없는 동네 사진관 대기줄';

    closeAllModals();
    showScreen('game');
    setupCanvasResolution();
    spawnNextCustomer();
    updateHUD();
    startLoop();
  }

  function clearPendingPrint() {
    if (game.printTimeout) {
      clearTimeout(game.printTimeout);
      game.printTimeout = null;
    }
    printOverlay.classList.add('hidden');
  }

  // ==================== CUSTOMER SPAWN & STEPS ====================
  function currentDifficulty() {
    return game.mode === 'endless'
      ? window.PhotoData.getEndlessConfig(game.customerIdx)
      : game.stageCfg;
  }

  function spawnNextCustomer() {
    const diff = currentDifficulty();
    const typeId = diff.types[game.customerIdx % diff.types.length];
    game.subject = window.PortraitRenderer.createSubject(typeId, diff.defectCount);

    game.step = 1;
    game.liveTime = Math.random() * 10;
    game.blinkCycle = 0;
    game.capturedPose = null;
    game.shutterScore = 0;
    game.cropScore = 0;
    game.retouchScore = 0;
    game.toneScore = 0;
    lastAFLocked = false;

    // Populate Customer Order Ticket
    const t = game.subject.type;
    const badge = $('ticket-type-badge');
    badge.textContent = t.label;
    badge.className = `badge ${t.badgeClass}`;
    $('ticket-customer-name').textContent = `${game.subject.name} 손님`;
    $('ticket-seq').textContent = `#${String(game.customerIdx + 1).padStart(2, '0')}`;
    $('ticket-quote').textContent = game.subject.quote;
    $('monitor-spec-tag').textContent = t.specLabel;

    const reqWrap = $('ticket-reqs');
    reqWrap.innerHTML = t.reqs.map((r) => `<span class="req-pill">${r}</span>`).join('');

    setStepUI(1);
    updateHUD();
    renderTrayDots();
  }

  function setStepUI(step) {
    game.step = step;
    document.querySelectorAll('.step-item').forEach((el) => {
      const n = Number(el.dataset.step);
      el.classList.toggle('active', n === step);
      el.classList.toggle('done', n < step);
    });

    $('ctrl-shutter').classList.toggle('active', step === 1);
    $('ctrl-crop').classList.toggle('active', step === 2);
    $('ctrl-retouch').classList.toggle('active', step === 3);
    $('ctrl-tone').classList.toggle('active', step === 4);

    canvasWrap.style.cursor = step === 2 ? 'grab' : step === 3 ? 'pointer' : 'crosshair';

    if (step === 2) {
      initCropStep();
    } else if (step === 3) {
      initRetouchStep();
    } else if (step === 4) {
      initToneStep();
    }
  }

  // ==================== STEP 1: SHUTTER ====================
  function updateLivePose(dt) {
    const diff = currentDifficulty();
    game.liveTime += dt;
    const t = game.liveTime;

    // Periodic head sway with smooth natural pause near center
    const rawTilt = Math.sin(t * diff.swaySpeed * 1.45) * diff.swayAmp
      + Math.sin(t * diff.swaySpeed * 0.65) * (diff.swayAmp * 0.35);
    const shiftX = Math.sin(t * diff.swaySpeed * 0.95) * (game.subject.isPet ? 24 : 11);
    const shiftY = Math.cos(t * diff.swaySpeed * 1.15) * (game.subject.isPet ? 10 : 5);

    // Blink wave: brief sharp blinks interspersed with clear open eyes
    const period = Math.max(1.45, 2.75 - diff.blinkRate * 2.2);
    const phase = (t % period) / period;
    let blink = 0;
    if (phase > 0.78 && phase < 0.96) {
      const norm = (phase - 0.78) / 0.18;
      blink = Math.sin(norm * Math.PI);
    }

    // Gaze wander (pets & impatient customers look slightly aside briefly)
    const gazeWave = Math.sin(t * diff.swaySpeed * 1.15 + 1.2);
    const gazeX = Math.abs(gazeWave) > 0.78 ? Math.sign(gazeWave) * 3.8 : 0;

    // Mouth state
    let mouthState = 'smile';
    const mouthWave = Math.sin(t * diff.swaySpeed * 0.85 + 2.4);
    if (mouthWave > 0.83) mouthState = 'open';
    else if (mouthWave < -0.84) mouthState = 'awkward';

    game.livePose = { blink, tiltDeg: rawTilt, shiftX, shiftY, gazeX, mouthState };

    // Calculate AF Score (0..100)
    const eyeScore = Math.max(0, 100 - blink * 125);
    const poseErr = Math.abs(rawTilt) / 14 + Math.abs(shiftX) / 40;
    const poseScore = Math.max(0, Math.min(100, 100 - poseErr * 58));
    const exprScore = mouthState === 'open' ? 28 : mouthState === 'awkward' ? 62 : Math.abs(gazeX) > 2 ? 70 : 100;

    const totalAF = Math.round(eyeScore * 0.45 + poseScore * 0.35 + exprScore * 0.20);
    game.afScore = totalAF;

    // Update Step 1 UI meters
    updateMeter('meter-eyes', eyeScore);
    updateMeter('meter-pose', poseScore);
    updateMeter('meter-expr', exprScore);

    const locked = totalAF >= 82 && blink < 0.4;
    if (locked && !lastAFLocked) {
      window.PhotoAudio.playAFBeep();
    }
    lastAFLocked = locked;

    $('btn-shutter').classList.toggle('ready', locked);
    setMonitorStatus(
      locked ? 'good' : totalAF >= 58 ? 'warn' : 'bad',
      locked ? `AF-LOCK 완료 (${totalAF}%) · 지금 찰칵!` : `셔터 타이밍 포착 중 (${totalAF}%)`
    );
  }

  function updateMeter(id, pct) {
    const el = $(id);
    if (!el) return;
    const clamped = Math.max(4, Math.min(100, Math.round(pct)));
    el.style.width = `${clamped}%`;
    el.style.backgroundColor = clamped >= 80 ? '#1D9A73' : clamped >= 52 ? '#D9822B' : '#DC493A';
  }

  function triggerShutter() {
    if (!game.active || game.paused || game.step !== 1) return;

    window.PhotoAudio.playShutter();
    flashOverlay.classList.remove('firing');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('firing');

    game.capturedPose = { ...game.livePose };
    game.shutterScore = Math.max(25, Math.min(100, game.afScore));

    if (game.shutterScore >= 88) {
      showFloat('📸 퍼펙트 셔터!', 'good');
    } else if (game.shutterScore >= 68) {
      showFloat('📸 나이스 타이밍!', 'gold');
    } else if (game.capturedPose.blink > 0.55) {
      showFloat('🙈 눈 감은 컷!', 'warn');
    } else {
      showFloat('📸 고개 살짝 흔들림!', 'warn');
    }

    setStepUI(2);
  }

  // ==================== STEP 2: SPEC CROP ====================
  function initCropStep() {
    // Randomize initial offset so player aligns face into spec guide
    const dirX = Math.random() < 0.5 ? -1 : 1;
    const dirY = Math.random() < 0.5 ? -1 : 1;
    game.cropX = Math.round(dirX * (26 + Math.random() * 28));
    game.cropY = Math.round(dirY * (22 + Math.random() * 26));
    game.cropScale = Math.random() < 0.5
      ? Number((0.80 + Math.random() * 0.08).toFixed(2))
      : Number((1.16 + Math.random() * 0.12).toFixed(2));

    sliderZoom.value = String(game.cropScale);
    $('val-zoom').textContent = `${Math.round(game.cropScale * 100)}%`;
    recalcCropAccuracy();
  }

  function recalcCropAccuracy() {
    const diff = currentDifficulty();
    const tol = diff.cropTol;
    const dx = Math.abs(game.cropX) / (58 * tol);
    const dy = Math.abs(game.cropY) / (54 * tol);
    const ds = Math.abs(game.cropScale - 1.0) / (0.24 * tol);
    const err = Math.sqrt(dx * dx * 0.45 + dy * dy * 0.45 + ds * ds * 0.55);
    const acc = Math.round(Math.max(15, Math.min(100, 100 - err * 62)));
    game.cropAccuracy = acc;

    $('crop-acc-val').textContent = `${acc}%`;
    const bar = $('crop-acc-bar');
    bar.style.width = `${acc}%`;
    bar.style.backgroundColor = acc >= 88 ? '#1D9A73' : acc >= 68 ? '#D9822B' : '#DC493A';

    setMonitorStatus(
      acc >= 88 ? 'good' : acc >= 68 ? 'warn' : 'bad',
      acc >= 88 ? `규격 완벽 일치 (${acc}%) · 확정하세요!` : `드래그·확대로 얼굴을 가이드에 맞추세요 (${acc}%)`
    );
  }

  function nudgeCrop(dx, dy) {
    if (!game.active || game.paused || game.step !== 2) return;
    game.cropX = clamp(game.cropX + dx, -120, 120);
    game.cropY = clamp(game.cropY + dy, -120, 120);
    recalcCropAccuracy();
  }

  function adjustZoom(delta) {
    if (!game.active || game.paused || game.step !== 2) return;
    game.cropScale = Number(clamp(game.cropScale + delta, 0.72, 1.45).toFixed(2));
    sliderZoom.value = String(game.cropScale);
    $('val-zoom').textContent = `${Math.round(game.cropScale * 100)}%`;
    recalcCropAccuracy();
  }

  function confirmCrop() {
    if (!game.active || game.paused || game.step !== 2) return;
    window.PhotoAudio.playCropSnap();
    game.cropScore = game.cropAccuracy;
    showFloat(
      game.cropScore >= 90 ? '✂️ 칼규격 크롭!' : game.cropScore >= 72 ? '✂️ 규격 통과!' : '✂️ 규격 살짝 벗어남',
      game.cropScore >= 90 ? 'good' : game.cropScore >= 72 ? 'gold' : 'warn'
    );
    setStepUI(3);
  }

  // ==================== STEP 3: 1-CLICK RETOUCH ====================
  function initRetouchStep() {
    renderRetouchChips();
    updateRetouchStatus();
  }

  function renderRetouchChips() {
    const wrap = $('retouch-chips');
    wrap.innerHTML = '';
    for (const d of game.subject.defects) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `retouch-chip${d.fixed ? ' fixed' : ''}`;
      btn.disabled = d.fixed;
      btn.innerHTML = `<span class="chip-key">${d.id}</span><span>${d.label}</span>`;
      btn.addEventListener('click', () => fixDefectById(d.id));
      wrap.appendChild(btn);
    }
  }

  function updateRetouchStatus() {
    const total = game.subject.defects.length;
    const fixed = game.subject.defects.filter((d) => d.fixed).length;
    $('retouch-count').textContent = `${fixed} / ${total} 완료`;
    setMonitorStatus(
      fixed === total ? 'good' : 'warn',
      fixed === total ? '모든 잡티·잔머리 보정 완료!' : `보정 포인트 ${total - fixed}개 남음 · 톡톡 터치!`
    );
  }

  function fixDefectById(id) {
    if (!game.active || game.paused || game.step !== 3) return;
    const d = game.subject.defects.find((item) => item.id === id && !item.fixed);
    if (!d) return;

    d.fixed = true;
    const fixedCount = game.subject.defects.filter((item) => item.fixed).length;
    window.PhotoAudio.playRetouchPop(fixedCount);

    const rect = window.PortraitRenderer.getFrameRect(game.subject.type.aspect, LOGICAL_W, LOGICAL_H);
    const pos = window.PortraitRenderer.getDefectScreenPos(d, game, rect);
    spawnSparkles(pos.x, pos.y, '#24D692');

    renderRetouchChips();
    updateRetouchStatus();

    if (fixedCount === game.subject.defects.length) {
      showFloat('✨ 1초 원클릭 보정 완료!', 'good');
      setTimeout(() => {
        if (game.active && game.step === 3) {
          finishRetouchStep();
        }
      }, 210);
    }
  }

  function handleRetouchCanvasTap(lx, ly) {
    const rect = window.PortraitRenderer.getFrameRect(game.subject.type.aspect, LOGICAL_W, LOGICAL_H);
    let best = null;
    let bestDist = 44; // Generous hit radius for mobile fingers & fast clicks
    for (const d of game.subject.defects) {
      if (d.fixed) continue;
      const pos = window.PortraitRenderer.getDefectScreenPos(d, game, rect);
      const dist = Math.hypot(lx - pos.x, ly - pos.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    if (best) {
      fixDefectById(best.id);
    } else {
      window.PhotoAudio.playMiss();
      spawnSparkles(lx, ly, '#E04A3A');
    }
  }

  function finishRetouchStep() {
    if (!game.active || game.paused || game.step !== 3) return;
    const total = Math.max(1, game.subject.defects.length);
    const fixed = game.subject.defects.filter((d) => d.fixed).length;
    game.retouchScore = Math.round((fixed / total) * 100);
    if (fixed < total) {
      window.PhotoAudio.playClick();
      showFloat(`보정 ${fixed}/${total} 처리`, 'warn');
    }
    setStepUI(4);
  }

  // ==================== STEP 4: TONE BALANCE & PRINT ====================
  function initToneStep() {
    const t = game.subject.type;
    const diff = currentDifficulty();

    // Start sliders noticeably away from target so player tunes them
    const offsetB = (Math.random() < 0.5 ? -1 : 1) * (16 + Math.floor(Math.random() * 14));
    const offsetW = (Math.random() < 0.5 ? -1 : 1) * (16 + Math.floor(Math.random() * 14));
    game.bright = clamp(t.targetBright + offsetB, -38, 38);
    game.warmth = clamp(t.targetWarmth + offsetW, -38, 38);

    sliderBright.value = String(game.bright);
    sliderWarmth.value = String(game.warmth);

    positionTargetBand('target-zone-bright', t.targetBright, diff.toneTol);
    positionTargetBand('target-zone-warmth', t.targetWarmth, diff.toneTol);

    recalcToneAccuracy();
  }

  function positionTargetBand(elId, centerVal, tol) {
    const el = $(elId);
    const leftPct = ((clamp(centerVal - tol, -40, 40) + 40) / 80) * 100;
    const rightPct = ((clamp(centerVal + tol, -40, 40) + 40) / 80) * 100;
    el.style.left = `${leftPct}%`;
    el.style.width = `${Math.max(8, rightPct - leftPct)}%`;
  }

  function recalcToneAccuracy() {
    const t = game.subject.type;
    const diff = currentDifficulty();
    const tol = diff.toneTol;

    $('val-bright').textContent = game.bright > 0 ? `+${game.bright}` : String(game.bright);
    $('val-warmth').textContent = game.warmth > 0 ? `+${game.warmth}` : String(game.warmth);

    const db = Math.abs(game.bright - t.targetBright) / tol;
    const dw = Math.abs(game.warmth - t.targetWarmth) / tol;
    const avgErr = (db + dw) / 2;

    let acc;
    if (db <= 1.0 && dw <= 1.0) {
      acc = Math.round(92 + (1 - avgErr) * 8);
    } else {
      acc = Math.round(Math.max(20, 90 - (avgErr - 0.7) * 38));
    }
    acc = clamp(acc, 20, 100);
    game.toneAccuracy = acc;

    $('tone-acc-val').textContent = `${acc}%`;
    const bar = $('tone-acc-bar');
    bar.style.width = `${acc}%`;
    bar.style.backgroundColor = acc >= 88 ? '#1D9A73' : acc >= 68 ? '#D9822B' : '#DC493A';

    setMonitorStatus(
      acc >= 88 ? 'good' : acc >= 68 ? 'warn' : 'bad',
      acc >= 88 ? `색감 밸런스 완벽 (${acc}%) · 즉시 인화!` : `밝기·색감을 초록 타깃 구간에 맞추세요 (${acc}%)`
    );
  }

  function triggerPrint() {
    if (!game.active || game.paused || game.step !== 4) return;
    game.step = 5;
    game.toneScore = game.toneAccuracy;

    const avg = Math.round(
      game.shutterScore * 0.28 +
      game.cropScore * 0.26 +
      game.retouchScore * 0.24 +
      game.toneScore * 0.22
    );

    const grade = avg >= 90 ? 'S' : avg >= 78 ? 'A' : avg >= 62 ? 'B' : 'C';

    if (grade === 'S' || grade === 'A') {
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
    } else {
      game.combo = 0;
    }

    if (grade === 'S') {
      game.perfectCount++;
      save.totalPerfect++;
    }

    const vipMult = game.subject.type.bonusMultiplier || 1;
    const comboBonus = Math.min(game.combo, 8) * 60;
    const basePoints = Math.round(avg * 10 * vipMult);
    const earnedPoints = basePoints + comboBonus;

    game.score += earnedPoints;
    game.printedCount++;
    save.totalPrinted++;
    game.customerGrades.push(grade);

    // Endless mode time extension reward
    let bonusSec = 0;
    if (game.mode === 'endless') {
      bonusSec = grade === 'S' ? 13 : grade === 'A' ? 10 : grade === 'B' ? 7 : 4;
      game.timeLeft = Math.min(game.maxTime, game.timeLeft + bonusSec);
    }

    // Persist running endless/total records immediately
    if (game.mode === 'endless') {
      if (game.score > save.endlessBestScore) save.endlessBestScore = game.score;
      if (game.printedCount > save.endlessBestStreak) save.endlessBestStreak = game.printedCount;
    }
    persistSave();

    // Render 4-cut photo sheet & play print audio
    const photoUrl = window.PortraitRenderer.renderPrintSheet(printPreviewCanvas, game);
    if (!samplePhotoDataUrl || grade === 'S' || grade === 'A') {
      samplePhotoDataUrl = photoUrl;
    }
    window.PhotoAudio.playPrintWhir(grade);

    // Update print overlay card
    $('print-sheet-spec').textContent = `${game.subject.type.label} · ${game.subject.type.specLabel}`;
    const stamp = $('print-grade-stamp');
    stamp.textContent = grade;
    stamp.className = `grade-stamp grade-${grade}`;
    $('print-bd-shutter').textContent = `셔터 ${game.shutterScore}`;
    $('print-bd-crop').textContent = `규격 ${game.cropScore}`;
    $('print-bd-retouch').textContent = `보정 ${game.retouchScore}`;
    $('print-bd-tone').textContent = `색감 ${game.toneScore}`;

    const praise = grade === 'S'
      ? '완벽한 인생샷!'
      : grade === 'A'
        ? '손님 대만족!'
        : grade === 'B'
          ? '무난한 통과!'
          : '재촬영 위기 모면!';
    $('print-score-line').textContent = bonusSec > 0
      ? `+${earnedPoints.toLocaleString()}점 · +${bonusSec}초 · ${praise}`
      : `+${earnedPoints.toLocaleString()}점 · ${praise}`;

    printOverlay.classList.remove('hidden');
    updateHUD();
    renderTrayDots();

    game.printTimeout = setTimeout(() => {
      printOverlay.classList.add('hidden');
      if (!game.active) return;

      game.customerIdx++;
      if (game.mode === 'campaign' && game.customerIdx >= game.customerTarget) {
        finishSession(true);
      } else {
        spawnNextCustomer();
      }
    }, 1150);
  }

  // ==================== FINISH SESSION ====================
  function finishSession(cleared) {
    clearPendingPrint();
    game.active = false;
    stopLoop();

    let isNewRecord = false;
    let earnedStars = 0;

    if (game.mode === 'campaign') {
      const cfg = game.stageCfg;
      if (cleared) {
        // Time remaining bonus!
        const timeBonus = Math.round(game.timeLeft * 12);
        game.score += timeBonus;

        earnedStars = 1;
        if (game.score >= cfg.stars[1]) earnedStars = 2;
        if (game.score >= cfg.stars[2]) earnedStars = 3;

        const key = String(cfg.id);
        if (earnedStars > (save.stageStars[key] || 0)) {
          save.stageStars[key] = earnedStars;
        }
        if (game.score > (save.stageBest[key] || 0)) {
          save.stageBest[key] = game.score;
          isNewRecord = true;
        }
        if (cfg.id >= save.unlockedStage && cfg.id < window.PhotoData.STAGES.length) {
          save.unlockedStage = cfg.id + 1;
        }
        persistSave();
      }
      window.PhotoAudio.playStageResult(cleared);

      $('res-ribbon').textContent = cleared ? `STAGE ${cfg.id} CLEAR!` : 'TIME OVER';
      $('res-ribbon').className = `res-ribbon${cleared ? '' : ' fail'}`;
      $('res-title').textContent = cleared ? '영업 대성공!' : '마감 시간이 지났어요!';
      $('res-subtitle').textContent = cleared
        ? `잔여 시간 보너스 포함! 동네에 인생샷 소문이 퍼졌습니다.`
        : `손님 ${game.printedCount}/${cfg.customers}명 인화 완료 · 바로 재도전해 보세요!`;

      const starNodes = $('res-stars').querySelectorAll('.star');
      $('res-stars').classList.remove('hidden');
      starNodes.forEach((node, idx) => {
        node.classList.toggle('earned', cleared && idx < earnedStars);
      });

      const hasNext = cleared && cfg.id < window.PhotoData.STAGES.length;
      $('btn-res-next').classList.toggle('hidden', !hasNext);
    } else {
      // Endless Mode finished
      if (game.score > save.endlessBestScore) {
        save.endlessBestScore = game.score;
        isNewRecord = true;
      }
      if (game.printedCount > save.endlessBestStreak) {
        save.endlessBestStreak = game.printedCount;
        isNewRecord = true;
      }
      persistSave();
      window.PhotoAudio.playStageResult(game.printedCount >= 3);

      $('res-ribbon').textContent = 'ENDLESS FINISH';
      $('res-ribbon').className = 'res-ribbon';
      $('res-title').textContent = `연속 ${game.printedCount}명 인화 달성!`;
      $('res-subtitle').textContent = `최고 점수 ${save.endlessBestScore.toLocaleString()}점 · 최대 연속 ${save.endlessBestStreak}명`;
      $('res-stars').classList.add('hidden');
      $('btn-res-next').classList.add('hidden');
    }

    $('res-score').textContent = `${game.score.toLocaleString()}점`;
    $('res-customers').textContent = `${game.printedCount}명`;
    $('res-combo').textContent = `${game.maxCombo}연속`;
    $('res-perfect').textContent = `${game.perfectCount}장`;
    $('res-record-banner').classList.toggle('hidden', !isNewRecord);

    modalResult.classList.remove('hidden');
    renderLobby();
  }

  // ==================== HUD & FEEDBACK HELPERS ====================
  function updateHUD() {
    const pct = clamp((game.timeLeft / game.maxTime) * 100, 0, 100);
    $('timer-bar').style.width = `${pct}%`;
    $('hud-timer').textContent = `${Math.max(0, game.timeLeft).toFixed(1)}s`;
    $('timer-box').classList.toggle('urgent', game.timeLeft <= 8);

    $('hud-customers').textContent = game.mode === 'campaign'
      ? `${Math.min(game.customerIdx + 1, game.customerTarget)} / ${game.customerTarget}`
      : `${game.printedCount}명 완료`;

    $('hud-score').textContent = game.score.toLocaleString();

    const comboWrap = $('hud-combo-wrap');
    if (game.combo >= 2) {
      comboWrap.classList.remove('hidden');
      $('hud-combo').textContent = `${game.combo}연속!`;
    } else {
      comboWrap.classList.add('hidden');
    }
  }

  function renderTrayDots() {
    const tray = $('tray-dots');
    tray.innerHTML = '';
    const count = game.mode === 'campaign' ? game.customerTarget : Math.max(6, game.customerGrades.length + 1);
    const startIdx = game.mode === 'endless' && game.customerGrades.length > 7 ? game.customerGrades.length - 7 : 0;
    for (let i = startIdx; i < count; i++) {
      const g = game.customerGrades[i];
      const dot = document.createElement('span');
      dot.className = `tray-dot${g ? ` grade-${g}` : ''}`;
      dot.textContent = g || String(i + 1);
      tray.appendChild(dot);
    }
  }

  function setMonitorStatus(level, text) {
    const dot = $('monitor-status-dot');
    dot.className = `status-led${level === 'good' ? ' good' : level === 'bad' ? ' bad' : ''}`;
    $('monitor-status-text').textContent = text;
  }

  function showFloat(text, variant = 'good') {
    const el = document.createElement('div');
    el.className = `float-pill ${variant}`;
    el.textContent = text;
    floatFeedback.appendChild(el);
    setTimeout(() => el.remove(), 860);
  }

  function spawnSparkles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 80;
      game.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 3.5,
        life: 1,
        color
      });
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 2.4;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
  }

  // ==================== MAIN ANIMATION LOOP ====================
  function startLoop() {
    stopLoop();
    lastFrameMs = performance.now();
    const tick = (now) => {
      if (!game.active) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
      lastFrameMs = now;

      if (!game.paused) {
        // Countdown clock (paused during brief print celebration so player isn't cheated)
        if (game.step !== 5) {
          game.timeLeft -= dt;
          if (game.timeLeft <= 5 && game.timeLeft > 0) {
            const sec = Math.ceil(game.timeLeft);
            if (sec !== lastBeepSec) {
              lastBeepSec = sec;
              window.PhotoAudio.playWarningTick();
            }
          }
          if (game.timeLeft <= 0) {
            game.timeLeft = 0;
            updateHUD();
            finishSession(false);
            return;
          }
          updateHUD();
        }

        if (game.step === 1) {
          updateLivePose(dt);
        }

        updateParticles(dt);
      }

      if (game.subject) {
        window.PortraitRenderer.renderStage(ctx, game, now);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // ==================== POINTER / TOUCH INPUT ON CANVAS ====================
  function clientToLogical(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * LOGICAL_W,
      y: ((clientY - r.top) / r.height) * LOGICAL_H
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!game.active || game.paused) return;
    const pt = clientToLogical(e.clientX, e.clientY);

    if (game.step === 1) {
      triggerShutter();
    } else if (game.step === 2) {
      game.dragging = true;
      game.dragStartX = pt.x;
      game.dragStartY = pt.y;
      game.dragOrigCropX = game.cropX;
      game.dragOrigCropY = game.cropY;
      canvasWrap.style.cursor = 'grabbing';
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    } else if (game.step === 3) {
      handleRetouchCanvasTap(pt.x, pt.y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!game.dragging || game.step !== 2 || !game.active || game.paused) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    game.cropX = clamp(Math.round(game.dragOrigCropX + (pt.x - game.dragStartX)), -120, 120);
    game.cropY = clamp(Math.round(game.dragOrigCropY + (pt.y - game.dragStartY)), -120, 120);
    recalcCropAccuracy();
  });

  function endDrag() {
    if (game.dragging) {
      game.dragging = false;
      if (game.step === 2) canvasWrap.style.cursor = 'grab';
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    if (!game.active || game.paused || game.step !== 2) return;
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 0.03 : -0.03);
  }, { passive: false });

  // ==================== CONTROL EVENTS ====================
  $('btn-start-endless').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    startEndlessMode();
  });

  $('btn-shutter').addEventListener('click', triggerShutter);
  $('btn-crop-confirm').addEventListener('click', confirmCrop);
  $('btn-retouch-done').addEventListener('click', finishRetouchStep);
  $('btn-print-now').addEventListener('click', triggerPrint);

  sliderZoom.addEventListener('input', () => {
    game.cropScale = Number(sliderZoom.value);
    $('val-zoom').textContent = `${Math.round(game.cropScale * 100)}%`;
    recalcCropAccuracy();
  });

  document.querySelectorAll('.btn-nudge').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.PhotoAudio.playClick();
      nudgeCrop(Number(btn.dataset.dx) * 8, Number(btn.dataset.dy) * 8);
    });
  });

  sliderBright.addEventListener('input', () => {
    game.bright = Number(sliderBright.value);
    recalcToneAccuracy();
  });

  sliderWarmth.addEventListener('input', () => {
    game.warmth = Number(sliderWarmth.value);
    recalcToneAccuracy();
  });

  // Top bar & modal actions
  function toggleMute() {
    window.PhotoAudio.toggleMute();
    syncMuteButtons();
  }
  $('btn-lobby-mute').addEventListener('click', toggleMute);
  $('btn-game-mute').addEventListener('click', toggleMute);

  $('btn-game-home').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    returnToLobby();
  });

  $('btn-game-pause').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    openHelpModal(true);
  });

  $('btn-lobby-help').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    openHelpModal(false);
  });

  $('btn-help-close').addEventListener('click', closeHelpModal);
  $('btn-help-resume').addEventListener('click', closeHelpModal);
  $('btn-help-restart').addEventListener('click', () => {
    closeHelpModal();
    retryCurrentMode();
  });

  $('btn-res-retry').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    retryCurrentMode();
  });

  $('btn-res-next').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    if (game.stageId < window.PhotoData.STAGES.length) {
      startCampaignStage(game.stageId + 1);
    }
  });

  $('btn-res-lobby').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    returnToLobby();
  });

  // Certificate Modal
  function openCertificateModal() {
    window.PhotoAudio.playClick();
    certOwnerInput.value = save.ownerName || '햇살사진관 사장님';
    refreshCertificateCanvas();
    modalCert.classList.remove('hidden');
  }

  function refreshCertificateCanvas() {
    save.ownerName = (certOwnerInput.value || '햇살사진관 사장님').trim();
    persistSave();
    window.CertificateGenerator.render(
      certCanvas,
      getStatsSummary(),
      save.ownerName,
      samplePhotoDataUrl
    );
  }

  $('btn-lobby-cert').addEventListener('click', openCertificateModal);
  $('btn-res-cert').addEventListener('click', openCertificateModal);
  $('btn-cert-refresh').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    refreshCertificateCanvas();
  });
  $('btn-cert-download').addEventListener('click', () => {
    window.PhotoAudio.playClick();
    refreshCertificateCanvas();
    window.CertificateGenerator.downloadPNG(certCanvas);
  });
  $('btn-cert-close').addEventListener('click', () => modalCert.classList.add('hidden'));
  $('btn-cert-done').addEventListener('click', () => modalCert.classList.add('hidden'));

  function openHelpModal(inGame) {
    if (inGame && game.active) game.paused = true;
    $('btn-help-restart').classList.toggle('hidden', !inGame);
    modalHelp.classList.remove('hidden');
  }

  function closeHelpModal() {
    modalHelp.classList.add('hidden');
    if (game.active) {
      game.paused = false;
      lastFrameMs = performance.now();
    }
  }

  function closeAllModals() {
    modalResult.classList.add('hidden');
    modalCert.classList.add('hidden');
    modalHelp.classList.add('hidden');
  }

  function returnToLobby() {
    clearPendingPrint();
    game.active = false;
    game.paused = false;
    stopLoop();
    closeAllModals();
    renderLobby();
    showScreen('lobby');
  }

  function retryCurrentMode() {
    if (game.mode === 'endless') startEndlessMode();
    else startCampaignStage(game.stageId);
  }

  // ==================== KEYBOARD SHORTCUTS ====================
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (e.key === 'Enter' && document.activeElement === certOwnerInput) {
        refreshCertificateCanvas();
      }
      return;
    }

    const key = e.key.toLowerCase();

    if (key === 'm') {
      toggleMute();
      return;
    }

    if (!modalResult.classList.contains('hidden')) {
      if (key === 'r') {
        e.preventDefault();
        retryCurrentMode();
      }
      return;
    }

    if (!modalCert.classList.contains('hidden')) {
      if (e.key === 'Escape') modalCert.classList.add('hidden');
      return;
    }

    if (!modalHelp.classList.contains('hidden')) {
      if (e.key === 'Escape' || key === 'p') closeHelpModal();
      return;
    }

    if (!game.active) return;

    if (e.key === 'Escape' || key === 'p') {
      e.preventDefault();
      openHelpModal(true);
      return;
    }

    if (game.paused) return;

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (game.step === 1) triggerShutter();
      else if (game.step === 2) confirmCrop();
      else if (game.step === 3) finishRetouchStep();
      else if (game.step === 4) triggerPrint();
      return;
    }

    if (game.step === 2) {
      if (e.key === 'ArrowLeft' || key === 'a') { e.preventDefault(); nudgeCrop(-6, 0); }
      else if (e.key === 'ArrowRight' || key === 'd') { e.preventDefault(); nudgeCrop(6, 0); }
      else if (e.key === 'ArrowUp' || key === 'w') { e.preventDefault(); nudgeCrop(0, -6); }
      else if (e.key === 'ArrowDown' || key === 's') { e.preventDefault(); nudgeCrop(0, 6); }
      else if (key === 'e' || e.key === '+' || e.key === '=') { e.preventDefault(); adjustZoom(0.03); }
      else if (key === 'q' || e.key === '-') { e.preventDefault(); adjustZoom(-0.03); }
    } else if (game.step === 3) {
      if (/^[1-6]$/.test(e.key)) {
        e.preventDefault();
        fixDefectById(Number(e.key));
      }
    } else if (game.step === 4) {
      if (e.key === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        game.bright = clamp(game.bright - 2, -40, 40);
        sliderBright.value = String(game.bright);
        recalcToneAccuracy();
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        game.bright = clamp(game.bright + 2, -40, 40);
        sliderBright.value = String(game.bright);
        recalcToneAccuracy();
      } else if (e.key === 'ArrowUp' || key === 'w') {
        e.preventDefault();
        game.warmth = clamp(game.warmth + 2, -40, 40);
        sliderWarmth.value = String(game.warmth);
        recalcToneAccuracy();
      } else if (e.key === 'ArrowDown' || key === 's') {
        e.preventDefault();
        game.warmth = clamp(game.warmth - 2, -40, 40);
        sliderWarmth.value = String(game.warmth);
        recalcToneAccuracy();
      }
    }
  });

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ==================== INIT ====================
  window.addEventListener('resize', () => {
    if (game.active) setupCanvasResolution();
  });

  setupCanvasResolution();
  renderLobby();
})();
