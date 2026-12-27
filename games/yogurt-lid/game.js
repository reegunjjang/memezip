/* 요거트 뚜껑 안 찢고 완벽 개봉 - Core Game Engine & 2.5D Foil Physics */
(function () {
  const SAVE_KEY = 'yogurt_lid_master_v1';
  const CW = 600;
  const CH = 720;
  const CUP_CX = 300;
  const CUP_CY = 326;

  // DOM refs
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hudStreak = document.getElementById('hudStreak');
  const hudScore = document.getElementById('hudScore');
  const hudBest = document.getElementById('hudBest');
  const muteBtn = document.getElementById('muteBtn');
  const introPanel = document.getElementById('introPanel');
  const overPanel = document.getElementById('overPanel');
  const startBtn = document.getElementById('startBtn');
  const introCertBtn = document.getElementById('introCertBtn');
  const introBest = document.getElementById('introBest');
  const retryBtn = document.getElementById('retryBtn');
  const certBtn = document.getElementById('certBtn');
  const overTag = document.getElementById('overTag');
  const overTitle = document.getElementById('overTitle');
  const overComment = document.getElementById('overComment');
  const resStreak = document.getElementById('resStreak');
  const resScore = document.getElementById('resScore');
  const resAvg = document.getElementById('resAvg');
  const resBestStreak = document.getElementById('resBestStreak');
  const resRank = document.getElementById('resRank');
  const resNewBest = document.getElementById('resNewBest');
  const statusTip = document.getElementById('statusTip');

  const audio = new window.LidAudio();

  // Persistent save
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          bestStreak: Number(d.bestStreak) || 0,
          bestScore: Number(d.bestScore) || 0,
          bestAvgNeatness: Number(d.bestAvgNeatness) || 0,
          totalOpened: Number(d.totalOpened) || 0,
          muted: !!d.muted,
          bestCounts: d.bestCounts || { yogurt: 0, pudding: 0, jelly: 0, family: 0 }
        };
      }
    } catch (_) {}
    return {
      bestStreak: 0,
      bestScore: 0,
      bestAvgNeatness: 0,
      totalOpened: 0,
      muted: false,
      bestCounts: { yogurt: 0, pudding: 0, jelly: 0, family: 0 }
    };
  }

  let save = loadSave();
  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  audio.setMuted(save.muted);
  muteBtn.textContent = save.muted ? '🔇' : '🔊';

  // Game state
  let mode = 'intro'; // 'intro' | 'playing' | 'win_anim' | 'fail_anim' | 'over'
  let stage = null;
  let streak = 0;
  let score = 0;
  let neatnessSum = 0;
  let counts = { yogurt: 0, pudding: 0, jelly: 0, family: 0 };

  // Current cup peel physics
  let progress = 0;        // 0..1 peeled fraction
  let peelSpeed = 0;       // current instantaneous speed
  let tension = 0;         // 0..1 tension gauge
  let angleOffset = 0;     // -1..+1 relative pull angle drift
  let tear = 0;            // 0..1 accumulated rip damage
  let redHoldTime = 0;     // time spent pinned at tension >= 0.99
  let residueDots = [];    // clinging cream specks on underside
  let currentNeatness = 100;
  let sweetBonus = 0;      // accumulated golden zone bonus
  let ripAngle = 0;        // visual crack direction
  let inSticky = false;
  let animTimer = 0;
  let cupSlideX = 0;       // incoming slide offset
  let lidFly = null;       // flying lid on win
  let shake = 0;
  let hitstop = 0;
  let floatTexts = [];
  let particles = [];
  let lastResult = null;
  let timeSec = 0;

  // Input state (drag + hold + keyboard)
  let pointerActive = false;
  let pointerId = null;
  let pointerLast = { x: 0, y: 0 };
  let pointerStart = { x: 0, y: 0 };
  let pointerDownAt = 0;
  let pointerDragDist = 0;
  let pointerHoldTime = 0;
  let dragVel = { x: 0, y: 0 };
  let keys = { space: false, left: false, right: false };

  function updateHud() {
    hudStreak.textContent = String(streak);
    hudScore.textContent = score.toLocaleString();
    hudBest.textContent = String(save.bestStreak);
  }

  function updateIntroRecord() {
    if (save.bestStreak > 0 || save.bestScore > 0) {
      introBest.textContent = `내 최고 기록: ${save.bestStreak}연승 · ${save.bestScore.toLocaleString()}점`;
      introCertBtn.classList.remove('hidden');
    } else {
      introBest.textContent = '';
      introCertBtn.classList.add('hidden');
    }
  }

  function setupStage(stageNum, slideIn = true) {
    stage = window.CupCatalog.makeStage(stageNum);
    progress = 0;
    peelSpeed = 0;
    tension = 0;
    angleOffset = 0;
    tear = 0;
    redHoldTime = 0;
    residueDots = [];
    currentNeatness = 100;
    sweetBonus = 0;
    ripAngle = 0;
    inSticky = false;
    lidFly = null;
    cupSlideX = slideIn ? 560 : 0;
    mode = 'playing';
    if (slideIn) audio.playSlide();

    const hintMap = {
      yogurt: '손잡이를 위로 천천히 당겨서 퐁! 떼어보세요',
      jelly: '컵젤리는 미끄러워요! 각도 바늘을 초록색에 유지하세요',
      pudding: '푸딩의 주황색 찐득 구간에서는 속도를 살짝 줄여요',
      family: '대용량 팩 등장! 3개의 접착 구간을 조심히 넘기세요'
    };
    statusTip.textContent = hintMap[stage.type] || '천천히 당겨보세요';
  }

  function startGame() {
    audio.init();
    streak = 0;
    score = 0;
    neatnessSum = 0;
    counts = { yogurt: 0, pudding: 0, jelly: 0, family: 0 };
    particles = [];
    floatTexts = [];
    introPanel.classList.add('hidden');
    overPanel.classList.add('hidden');
    updateHud();
    setupStage(1, false);
  }

  function spawnParticles(x, y, count, colors, speedMin, speedMax, sizeMin, sizeMax, grav = 420) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.45,
        age: 0,
        grav,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9
      });
    }
  }

  function addFloatText(text, x, y, color = '#2c241d', size = 28) {
    floatTexts.push({ text, x, y, color, size, age: 0, life: 1.05 });
  }

  function checkSticky(p) {
    for (const z of stage.stickyZones) {
      if (p >= z.start && p <= z.end) return z.mult;
    }
    return 1;
  }

  function getDirVectors(s = stage) {
    const dx = Math.cos(s.peelAngle);
    const dy = Math.sin(s.peelAngle);
    // perpendicular right vector
    const px = -dy;
    const py = dx;
    return { dx, dy, px, py };
  }

  function triggerWin() {
    mode = 'win_anim';
    animTimer = 0;
    progress = 1;
    pointerActive = false;
    audio.silencePeel();

    const neat = Math.max(40, Math.min(100, Math.round(currentNeatness)));
    const isPerfect = neat >= 95 && tear < 0.08;
    const basePts = 100 + Math.round(neat * 2);
    const famBonus = stage.type === 'family' ? 120 : 0;
    const perfBonus = isPerfect ? 150 : 0;
    const earned = basePts + famBonus + perfBonus + Math.round(sweetBonus);

    streak += 1;
    score += earned;
    neatnessSum += neat;
    counts[stage.type] = (counts[stage.type] || 0) + 1;
    save.totalOpened += 1;

    updateHud();
    audio.playPop(isPerfect, stage.type === 'family');

    const { dx, dy } = getDirVectors();
    lidFly = {
      x: CUP_CX + dx * stage.ry * 0.65,
      y: CUP_CY + dy * stage.ry * 0.65,
      vx: dx * 180 + (Math.random() - 0.5) * 90,
      vy: -360,
      rot: 0,
      vrot: (Math.random() > 0.5 ? 1 : -1) * 5.2,
      scale: 1,
      alpha: 1
    };

    const sparkColors = isPerfect
      ? ['#fbbf24', '#fef08a', '#1ea884', '#fb7185', '#ffffff']
      : ['#60a5fa', '#fbbf24', '#34d399', '#ffffff'];
    spawnParticles(CUP_CX, CUP_CY - 12, isPerfect ? 38 : 24, sparkColors, 90, 320, 4, 10, 380);

    const comment = isPerfect
      ? `퍼펙트 퐁! +${earned}`
      : `깔끔함 ${neat}%! +${earned}`;
    addFloatText(comment, CUP_CX, CUP_CY - 96, isPerfect ? '#b45309' : '#0f766e', isPerfect ? 34 : 29);

    const witty = window.CupCatalog.WIN_COMMENTS[Math.floor(Math.random() * window.CupCatalog.WIN_COMMENTS.length)];
    statusTip.textContent = isPerfect ? `✨ ${witty}` : `${streak}연승 성공! 다음 컵이 들어옵니다`;
    shake = isPerfect ? 5 : 3;
  }

  function triggerFail(reason) {
    mode = 'fail_anim';
    animTimer = 0;
    pointerActive = false;
    tear = 1;
    ripAngle = angleOffset >= 0 ? 1 : -1;
    audio.silencePeel();
    audio.playRip();
    hitstop = 0.08;
    shake = 14;

    // Splash cream / jelly drops
    const splashColors = [stage.flavor.fill, stage.flavor.fill2, '#e2e8f0', '#94a3b8'];
    spawnParticles(CUP_CX, CUP_CY, 30, splashColors, 120, 360, 4, 11, 520);

    const msg = reason === 'angle' ? '삐딱 찢어짐!' : '장력 초과 찢어짐!';
    addFloatText(msg, CUP_CX, CUP_CY - 82, '#e11d48', 32);

    const avg = streak > 0 ? Math.round(neatnessSum / streak) : Math.max(0, Math.round(currentNeatness * 0.4));
    let isNewBest = false;
    if (streak > save.bestStreak) {
      save.bestStreak = streak;
      save.bestCounts = { ...counts };
      isNewBest = true;
    }
    if (score > save.bestScore) {
      save.bestScore = score;
      isNewBest = true;
    }
    if (streak > 0 && avg > save.bestAvgNeatness) {
      save.bestAvgNeatness = avg;
    }
    persistSave();
    updateHud();
    updateIntroRecord();

    const failPreset = reason === 'angle'
      ? window.CupCatalog.FAIL_COMMENTS[2]
      : window.CupCatalog.FAIL_COMMENTS[Math.floor(Math.random() * window.CupCatalog.FAIL_COMMENTS.length)];

    lastResult = {
      streak,
      score,
      avgNeatness: avg,
      bestStreak: save.bestStreak,
      counts: { ...counts },
      isNewBest,
      failTitle: failPreset.title,
      failSub: failPreset.sub
    };
  }

  function showGameOver() {
    mode = 'over';
    const r = lastResult;
    const rank = window.CupCatalog.getRank(r.streak);
    overTag.textContent = r.streak >= 5 ? `${r.streak}연승 대기록 마감!` : '뚜껑 찢어짐!';
    overTitle.textContent = r.failTitle;
    overComment.textContent = r.failSub;
    resStreak.textContent = `${r.streak}연승`;
    resScore.textContent = `${r.score.toLocaleString()}점`;
    resAvg.textContent = `${r.avgNeatness}%`;
    resBestStreak.textContent = `${r.bestStreak}연승`;
    resRank.textContent = rank.title;
    resNewBest.classList.toggle('hidden', !r.isNewBest);
    overPanel.classList.remove('hidden');
  }

  // Coordinate mapping from client event to logical 600×720 canvas coordinates
  function toCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / CW, rect.height / CH);
    const drawW = CW * scale;
    const drawH = CH * scale;
    const offX = rect.left + (rect.width - drawW) / 2;
    const offY = rect.top + (rect.height - drawH) / 2;
    return {
      x: (clientX - offX) / scale,
      y: (clientY - offY) / scale
    };
  }

  function handlePointerDown(e) {
    if (mode !== 'playing') return;
    if (pointerActive) return;
    audio.init();
    const p = toCanvasPos(e.clientX, e.clientY);
    // Generous hitbox anywhere in the playfield card area
    if (p.y < 60 || p.y > 620) return;

    pointerActive = true;
    pointerId = e.pointerId;
    pointerStart = { ...p };
    pointerLast = { ...p };
    pointerDownAt = performance.now();
    pointerDragDist = 0;
    pointerHoldTime = 0;
    dragVel = { x: 0, y: 0 };
    canvas.classList.add('grabbing');
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function handlePointerMove(e) {
    if (!pointerActive || e.pointerId !== pointerId) return;
    const p = toCanvasPos(e.clientX, e.clientY);
    const dx = p.x - pointerLast.x;
    const dy = p.y - pointerLast.y;
    pointerLast = { ...p };
    pointerDragDist += Math.hypot(dx, dy);

    // Accumulate velocity impulse (smoothed in update)
    dragVel.x += dx;
    dragVel.y += dy;
  }

  function handlePointerUp(e) {
    if (!pointerActive || e.pointerId !== pointerId) return;
    pointerActive = false;
    pointerId = null;
    canvas.classList.remove('grabbing');
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
      if (mode === 'playing') {
        e.preventDefault();
        audio.init();
        keys.space = true;
      } else if (mode === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        startGame();
      } else if (mode === 'over' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        startGame();
      }
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') keys.space = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  muteBtn.addEventListener('click', () => {
    audio.init();
    save.muted = !save.muted;
    audio.setMuted(save.muted);
    muteBtn.textContent = save.muted ? '🔇' : '🔊';
    persistSave();
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);

  certBtn.addEventListener('click', () => {
    if (!lastResult) return;
    window.LidCard.downloadCertificate(lastResult);
    certBtn.textContent = '인증서 저장 완료!';
    setTimeout(() => { certBtn.textContent = '뚜껑 개봉 장인 인증서 PNG 저장'; }, 1600);
  });

  introCertBtn.addEventListener('click', () => {
    window.LidCard.downloadCertificate({
      streak: save.bestStreak,
      score: save.bestScore,
      avgNeatness: save.bestAvgNeatness || 90,
      bestStreak: save.bestStreak,
      counts: save.bestCounts || { yogurt: save.bestStreak, pudding: 0, jelly: 0, family: 0 }
    });
    introCertBtn.textContent = '인증서 저장 완료!';
    setTimeout(() => { introCertBtn.textContent = '내 최고 기록 인증서 저장'; }, 1600);
  });

  // Main simulation step
  function update(dt) {
    timeSec += dt;

    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }

    if (shake > 0) {
      shake = Math.max(0, shake - dt * 36);
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
    }

    // Update floating text
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.age += dt;
      if (ft.age >= ft.life) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y -= 36 * dt;
    }

    // Incoming cup slide
    if (cupSlideX > 0.5) {
      cupSlideX *= Math.pow(0.001, dt);
      if (cupSlideX < 1) cupSlideX = 0;
    }

    if (mode === 'win_anim') {
      animTimer += dt;
      if (lidFly) {
        lidFly.x += lidFly.vx * dt;
        lidFly.y += lidFly.vy * dt;
        lidFly.vy += 680 * dt;
        lidFly.rot += lidFly.vrot * dt;
        lidFly.scale += dt * 0.25;
        lidFly.alpha = Math.max(0, 1 - animTimer / 0.85);
      }
      if (animTimer >= 0.92) {
        setupStage(stage.stageNum + 1, true);
      }
      return;
    }

    if (mode === 'fail_anim') {
      animTimer += dt;
      if (animTimer >= 0.88) {
        showGameOver();
      }
      return;
    }

    if (mode !== 'playing' || !stage) {
      audio.silencePeel();
      return;
    }

    const { dx, dy, px, py } = getDirVectors();
    const stickyMult = checkSticky(progress);
    inSticky = stickyMult > 1.05;

    // Extract drag forward & lateral impulse
    const dragFwd = dragVel.x * dx + dragVel.y * dy;
    const dragLat = dragVel.x * px + dragVel.y * py;
    dragVel.x = 0;
    dragVel.y = 0;

    let pulling = false;
    let frameAdvance = 0;

    if (pointerActive) {
      pointerHoldTime += dt;
      // Direct drag advance
      if (dragFwd > 0.1) {
        pulling = true;
        // Slightly damp very fast flicks so player feels resistance
        const rawAdvance = dragFwd / stage.peelDistance;
        frameAdvance += Math.min(rawAdvance, 0.095);
        // Lateral pull steers angleOffset directly
        angleOffset += (dragLat / 135) * 1.15;
      } else if (dragFwd < -2) {
        // Pulling slightly back relaxes tension
        tension = Math.max(0, tension - dt * 1.4);
      }

      // Stationary hold fallback (if user presses and holds without dragging much)
      if (pointerHoldTime > 0.14 && dragFwd < 1.2 && Math.abs(dragLat) < 1.5) {
        pulling = true;
        const holdRate = (inSticky ? 0.30 : 0.44);
        frameAdvance += holdRate * dt;
        // Gentle rim wobble keeps hold engaging
        angleOffset += Math.sin(timeSec * 3.8 + stage.stageNum) * stage.wobbleAmp * dt;
      } else if (Math.abs(dragLat) >= 1.5 && dragFwd <= 0.1) {
        angleOffset += (dragLat / 160) * 0.9;
      }
    }

    // Keyboard hold mode (Space / Up / Enter)
    if (keys.space) {
      pulling = true;
      const kbRate = inSticky ? 0.32 : 0.46;
      frameAdvance += kbRate * dt;
      const wobble = Math.sin(timeSec * 4.4 + stage.stageNum * 1.7) * (stage.wobbleAmp * 1.65);
      angleOffset += wobble * dt;
      if (keys.left) angleOffset -= 1.35 * dt;
      if (keys.right) angleOffset += 1.35 * dt;
    }

    // Clamp angleOffset smoothly
    angleOffset = Math.max(-1, Math.min(1, angleOffset));

    // When not pulling, elastic return cools tension & gently centers angle
    if (!pulling) {
      tension = Math.max(0, tension - dt * 1.32);
      angleOffset *= Math.pow(0.08, dt);
      peelSpeed = Math.max(0, peelSpeed - dt * 3.5);
      redHoldTime = Math.max(0, redHoldTime - dt * 2.0);
    } else {
      // Advance peel progress
      const effSpeed = frameAdvance / Math.max(dt, 0.008);
      peelSpeed = peelSpeed * 0.6 + effSpeed * 0.4;
      progress = Math.min(1, progress + frameAdvance);

      // Tension climbs faster when speed is high, in sticky zones, or angled poorly
      const anglePenalty = Math.max(0, Math.abs(angleOffset) - stage.angleTol * 0.55) * 1.45;
      const tensionRise = (peelSpeed * 1.25 * stickyMult + anglePenalty * 0.85) * stage.tensionScale;
      const cool = inSticky ? 0.24 : 0.36;
      tension = Math.max(0, Math.min(1, tension + (tensionRise - cool) * dt));

      // Sweet spot reward (golden gauge band 0.42..0.74 and good angle)
      if (tension >= 0.40 && tension <= 0.74 && Math.abs(angleOffset) <= stage.angleTol * 0.85) {
        sweetBonus += dt * 45;
      }

      // Residue & neatness impact on jerky/high tension or off-angle
      if (tension > 0.72 || Math.abs(angleOffset) > stage.angleTol) {
        const drop = (tension > 0.72 ? (tension - 0.72) * 32 : 0) + (Math.abs(angleOffset) > stage.angleTol ? 18 : 0);
        currentNeatness = Math.max(40, currentNeatness - drop * dt);
        if (Math.random() < dt * 7 && residueDots.length < 28) {
          residueDots.push({
            u: (Math.random() - 0.5) * 1.35,
            v: Math.max(0.08, progress - Math.random() * 0.08),
            r: 2 + Math.random() * 4.5
          });
        }
      }
    }

    // Angle & Tension red-zone tear accumulation
    const isTensionRed = tension >= 0.76;
    const isAngleRed = Math.abs(angleOffset) >= stage.angleTol;

    if (pulling && isTensionRed) {
      tear += ((tension - 0.74) * 2.15 + (inSticky ? 0.35 : 0)) * dt;
    }
    if (pulling && isAngleRed) {
      tear += (Math.abs(angleOffset) - stage.angleTol) * 2.35 * dt;
    }

    // Gentle relief for very minor edge stress when pulling smoothly in green/gold
    if (pulling && !isTensionRed && !isAngleRed && tear > 0 && tear < 0.14) {
      tear = Math.max(0, tear - dt * 0.04);
    }

    if (tension >= 0.985 && pulling) {
      redHoldTime += dt;
    } else {
      redHoldTime = Math.max(0, redHoldTime - dt * 1.5);
    }

    // Update live peel ASMR audio
    audio.updatePeel(peelSpeed, tension, inSticky, isTensionRed || isAngleRed, dt);

    // Check failure / win
    if (tear >= 1 || redHoldTime >= 0.18) {
      triggerFail(isAngleRed && !isTensionRed ? 'angle' : 'tension');
      return;
    }
    if (progress >= 0.965) {
      triggerWin();
      return;
    }
  }

  // --- Rendering helpers ---
  function traceCupShape(c, s, pad = 0) {
    const rx = s.rx + pad;
    const ry = s.ry + pad;
    c.beginPath();
    if (s.shape === 'rect') {
      const r = 46 + pad * 0.3;
      const x = -rx;
      const y = -ry;
      const w = rx * 2;
      const h = ry * 2;
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    } else {
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    }
  }

  function drawTableBg() {
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, '#fffdf9');
    grad.addColorStop(0.75, '#fff6eb');
    grad.addColorStop(1, '#f7e9d8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    // Soft pastel kitchen tile lines
    ctx.strokeStyle = 'rgba(216, 186, 152, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 60; x < CW; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 548);
      ctx.stroke();
    }
    for (let y = 60; y < 548; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CW, y);
      ctx.stroke();
    }

    // Soft radial spotlight behind cup
    const spot = ctx.createRadialGradient(CUP_CX, CUP_CY, 30, CUP_CX, CUP_CY, 260);
    spot.addColorStop(0, 'rgba(255,255,255,0.92)');
    spot.addColorStop(1, 'rgba(255,246,235,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 60, CW, 490);
  }

  function drawTopBanner() {
    if (!stage) return;
    const y = 18;
    // Stage chip
    ctx.fillStyle = stage.chipBg;
    ctx.strokeStyle = stage.accent;
    ctx.lineWidth = 2;
    roundRectPath(ctx, 24, y, 168, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = stage.accent;
    ctx.font = '900 18px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${stage.stageNum} · ${stage.label}`, 108, y + 23);

    // Flavor name
    ctx.fillStyle = '#3d3024';
    ctx.font = '900 22px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stage.flavor.name, 308, y + 23);

    // Neatness live badge
    const neat = Math.round(currentNeatness);
    const neatColor = neat >= 92 ? '#158b6d' : neat >= 72 ? '#b45309' : '#e11d48';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = neatColor;
    ctx.lineWidth = 2;
    roundRectPath(ctx, 456, y, 120, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = neatColor;
    ctx.font = '900 17px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.fillText(`깔끔 ${neat}%`, 516, y + 23);

    // Sticky warning pill when inside or near sticky zone
    if (mode === 'playing') {
      const nearSticky = stage.stickyZones.some((z) => progress >= z.start - 0.08 && progress <= z.end);
      if (nearSticky) {
        const pulse = 0.85 + Math.sin(timeSec * 14) * 0.15;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = inSticky ? '#fff7ed' : '#fefce8';
        ctx.strokeStyle = inSticky ? '#ea580c' : '#eab308';
        ctx.lineWidth = 2;
        roundRectPath(ctx, 210, 72, 180, 32, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = inSticky ? '#c2410c' : '#a16207';
        ctx.font = '900 15px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
        ctx.fillText(inSticky ? '찐득! 천천히!' : '잠시 후 찐득 구간', 300, 89);
        ctx.restore();
      }
    }
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawFoodContents(s) {
    const { fill, fill2, swirl, specks } = s.flavor;
    traceCupShape(ctx, s, -s.rimWidth * 0.55);
    const rg = ctx.createRadialGradient(-28, -28, 12, 0, 0, Math.max(s.rx, s.ry));
    rg.addColorStop(0, fill);
    rg.addColorStop(1, fill2);
    ctx.fillStyle = rg;
    ctx.fill();

    ctx.save();
    ctx.clip();

    if (s.shape === 'pudding') {
      // Dark caramel / syrup pool ring
      ctx.fillStyle = swirl;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(0, 0, s.rx * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, s.rx * 0.62, 0, Math.PI * 2);
      ctx.fill();
      // Subtle glossy jiggle wobble highlight
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.beginPath();
      ctx.ellipse(-30, -34, 42, 18, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.shape === 'jelly') {
      // Translucent jewel rings & suspended bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(-28, -30, 56, 22, -0.45, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const ang = i * 2.39;
        const dist = 24 + (i % 4) * 20;
        const bx = Math.cos(ang) * dist;
        const by = Math.sin(ang) * dist + Math.sin(timeSec * 3 + i) * 2;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(bx, by, 4 + (i % 3) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Creamy yogurt / greek yogurt swirl ridges
      ctx.strokeStyle = swirl;
      ctx.lineWidth = s.shape === 'rect' ? 14 : 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 3.8; t += 0.12) {
        const rad = t * (s.shape === 'rect' ? 10 : 8.5);
        const sx = Math.cos(t) * rad * (s.shape === 'rect' ? 1.15 : 1);
        const sy = Math.sin(t) * rad * 0.88;
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Fruit specks if berry/strawberry
      if (specks) {
        ctx.fillStyle = specks;
        for (let i = 0; i < 16; i++) {
          const a = i * 1.9 + 0.4;
          const r = 18 + (i * 7) % 88;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, 5, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Glossy top dab
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(-26, -24, 34, 15, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCup() {
    if (!stage) return;
    const s = stage;
    ctx.save();
    ctx.translate(CUP_CX + cupSlideX, CUP_CY);

    // Table shadow
    ctx.save();
    ctx.translate(0, 18);
    traceCupShape(ctx, s, 14);
    ctx.fillStyle = 'rgba(72, 44, 18, 0.15)';
    ctx.fill();
    ctx.restore();

    // Outer plastic lip rim
    traceCupShape(ctx, s, 10);
    const rimGrad = ctx.createLinearGradient(-s.rx, -s.ry, s.rx, s.ry);
    rimGrad.addColorStop(0, '#ffffff');
    rimGrad.addColorStop(0.5, '#eef2f6');
    rimGrad.addColorStop(1, '#d3dce6');
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner recessed lip shadow
    traceCupShape(ctx, s, -3);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Food contents underneath
    drawFoodContents(s);

    // Draw the unpeeled + curling 2.5D foil lid (if not flying away yet)
    if (!lidFly && mode !== 'win_anim') {
      drawFoilLid(s);
    }

    ctx.restore();
  }

  function drawFoilLid(s) {
    const rot = s.peelAngle + Math.PI / 2; // rotate so "peel direction" points UP (-y)
    const h = s.ry;
    // foldY goes from +h (bottom/tab edge) to -h (top/opposite edge)
    const p = Math.max(0, Math.min(1, progress));
    const foldY = h - p * (h * 2);

    // Vibration jitter in red zone
    const isRed = tension > 0.74 || Math.abs(angleOffset) > s.angleTol;
    const jitter = isRed ? Math.sin(timeSec * 85) * (2.5 + tension * 3) : 0;

    ctx.save();
    ctx.rotate(rot);

    // 1. Sticky heat-seal band indicators visible only on the unpeeled lid (y <= foldY)
    for (const z of s.stickyZones) {
      const zy1 = h - z.end * (h * 2);
      const zy2 = h - z.start * (h * 2);
      if (zy1 > foldY) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-s.rx - 40, -s.ry - 40, (s.rx + 40) * 2, (foldY + s.ry + 40));
      ctx.clip();
      traceCupShape(ctx, s, 4);
      ctx.clip();
      ctx.fillStyle = 'rgba(234, 88, 12, 0.14)';
      ctx.fillRect(-s.rx - 20, zy1, (s.rx + 20) * 2, zy2 - zy1);
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(-s.rx - 10, zy2);
      ctx.lineTo(s.rx + 10, zy2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Unpeeled flat foil (y <= foldY)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-s.rx - 40, -s.ry - 40, (s.rx + 40) * 2, (foldY + s.ry + 40));
    ctx.clip();

    // Clip to cup lid shape + rim
    traceCupShape(ctx, s, 4);
    const sheen = ctx.createLinearGradient(-s.rx, -s.ry, s.rx, s.ry);
    sheen.addColorStop(0, '#cbd5e1');
    sheen.addColorStop(0.28, '#f8fafc');
    sheen.addColorStop(0.5, '#cbd5e1');
    sheen.addColorStop(0.72, '#ffffff');
    sheen.addColorStop(1, '#94a3b8');
    ctx.fillStyle = sheen;
    ctx.fill();

    // Printed fictional flavor band across the silver lid
    ctx.save();
    ctx.clip();
    ctx.fillStyle = s.flavor.lidTop;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-s.rx - 10, -48, (s.rx + 10) * 2, 96);
    ctx.globalAlpha = 1;

    ctx.fillStyle = s.flavor.lidAccent;
    ctx.fillRect(-s.rx - 10, 38, (s.rx + 10) * 2, 12);

    // Subtle specular foil stripe moving as you peel
    const specX = Math.sin(p * 3.5 + timeSec * 0.8) * 65;
    const spGrad = ctx.createLinearGradient(specX - 50, -s.ry, specX + 50, s.ry);
    spGrad.addColorStop(0, 'rgba(255,255,255,0)');
    spGrad.addColorStop(0.5, 'rgba(255,255,255,0.48)');
    spGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spGrad;
    ctx.fillRect(-s.rx, -s.ry, s.rx * 2, s.ry * 2);

    // Brand-free fictional label typography
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.flavor.name, 0, -6);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '800 14px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.fillText(`FRESH · ${s.flavor.badge}`, 0, 22);

    // On-lid sticky band subtle shimmer
    for (const z of s.stickyZones) {
      const zy1 = h - z.end * (h * 2);
      const zy2 = h - z.start * (h * 2);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.fillRect(-s.rx, zy1, s.rx * 2, zy2 - zy1);
    }

    ctx.restore();

    // Metallic rim stroke
    traceCupShape(ctx, s, 4);
    ctx.strokeStyle = isRed ? '#e11d48' : '#64748b';
    ctx.lineWidth = isRed ? 4 : 3;
    ctx.stroke();
    ctx.restore();

    // 3. Tear crack jagged visualization when tear > 0.04
    if (tear > 0.04) {
      const side = angleOffset >= 0 ? 1 : -1;
      const edgeX = side * (s.rx * 0.72);
      const crackLen = tear * 66;
      ctx.save();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(edgeX, foldY);
      ctx.lineTo(edgeX - side * crackLen * 0.35, foldY - crackLen * 0.35);
      ctx.lineTo(edgeX - side * crackLen * 0.22, foldY - crackLen * 0.62);
      ctx.lineTo(edgeX - side * crackLen * 0.72, foldY - crackLen * 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Cast shadow from curled flap onto revealed yogurt surface
    if (p > 0.01) {
      const shadowDepth = Math.min(48, 12 + p * 56);
      const sh = ctx.createLinearGradient(0, foldY, 0, foldY + shadowDepth);
      sh.addColorStop(0, 'rgba(30, 41, 59, 0.32)');
      sh.addColorStop(1, 'rgba(30, 41, 59, 0)');
      ctx.save();
      traceCupShape(ctx, s, 2);
      ctx.clip();
      ctx.fillStyle = sh;
      ctx.fillRect(-s.rx - 10, foldY, (s.rx + 10) * 2, shadowDepth);
      ctx.restore();
    }

    // 5. Peeled curled underside flap (2.5D reflection across foldY)
    const flapSkew = angleOffset * 24 + jitter;
    if (p > 0.005) {
      ctx.save();
      // Mirror vertically across foldY with slight foreshortening for realistic curl
      const curlScale = 0.78 + p * 0.14;
      ctx.translate(flapSkew * 0.35, foldY);
      ctx.transform(1, 0, angleOffset * 0.12, -curlScale, 0, 0);
      ctx.translate(0, -foldY);

      ctx.beginPath();
      ctx.rect(-s.rx - 40, foldY, (s.rx + 40) * 2, s.ry - foldY + 50);
      ctx.clip();

      traceCupShape(ctx, s, 4);
      const underGrad = ctx.createLinearGradient(0, foldY, 0, s.ry);
      underGrad.addColorStop(0, '#ffffff');
      underGrad.addColorStop(0.55, '#e2e8f0');
      underGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = underGrad;
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tiny clinging cream residue dots on the underside
      if (residueDots.length > 0) {
        ctx.fillStyle = s.flavor.fill2;
        ctx.globalAlpha = 0.85;
        for (const d of residueDots) {
          const rx = d.u * s.rx * 0.52;
          const ry = h - d.v * (h * 2);
          ctx.beginPath();
          ctx.arc(rx, ry, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // Fold ridge highlight line
      const ridge = ctx.createLinearGradient(-s.rx, foldY - 4, -s.rx, foldY + 6);
      ridge.addColorStop(0, 'rgba(255,255,255,0.95)');
      ridge.addColorStop(1, 'rgba(100,116,139,0.35)');
      ctx.save();
      traceCupShape(ctx, s, 4);
      ctx.clip();
      ctx.fillStyle = ridge;
      ctx.fillRect(-s.rx - 10, foldY - 4, (s.rx + 10) * 2, 10);
      ctx.restore();
    }

    // 6. Silver pull tab (손잡이) anchored at bottom edge (curls upward with fold!)
    const tabBaseY = p <= 0.005 ? h + 2 : foldY - (h - foldY) * 0.78;
    const tabX = flapSkew * 0.65;
    const tabFlip = p > 0.08 ? -1 : 1;
    ctx.save();
    ctx.translate(tabX, tabBaseY);

    // Subtle pulsing guide ring when waiting to be grabbed
    if (p < 0.04 && mode === 'playing') {
      const pulseR = 30 + Math.sin(timeSec * 5.2) * 8;
      ctx.strokeStyle = `rgba(224, 90, 40, ${0.55 - Math.sin(timeSec * 5.2) * 0.25})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 18, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.scale(1, tabFlip);
    const tabGrad = ctx.createLinearGradient(-32, 0, 32, 42);
    tabGrad.addColorStop(0, '#f8fafc');
    tabGrad.addColorStop(0.45, '#cbd5e1');
    tabGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = tabGrad;
    ctx.strokeStyle = isRed ? '#e11d48' : '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.quadraticCurveTo(30, 36, 0, 42);
    ctx.quadraticCurveTo(-30, 36, -26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grip lines on tab
    ctx.strokeStyle = 'rgba(71,85,105,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 16);
    ctx.lineTo(11, 16);
    ctx.moveTo(-9, 23);
    ctx.lineTo(9, 23);
    ctx.stroke();
    ctx.restore();

    // 7. Directional peel arrow cue on unstarted lid + fixed top-corner % pill
    if (mode === 'playing') {
      if (p < 0.14) {
        const ay = foldY - 36 - Math.sin(timeSec * 6) * 8;
        ctx.save();
        ctx.strokeStyle = '#e05a28';
        ctx.fillStyle = '#e05a28';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, ay + 24);
        ctx.lineTo(0, ay - 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-10, ay + 8);
        ctx.lineTo(0, ay - 6);
        ctx.lineTo(10, ay + 8);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();

    // Unrotated fixed progress pill cleanly tucked at bottom-right above gauges
    if (mode === 'playing' && progress >= 0.04) {
      const pct = Math.min(99, Math.round(progress * 100));
      ctx.save();
      ctx.fillStyle = 'rgba(44, 36, 29, 0.86)';
      roundRectPath(ctx, 200, 178, 72, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 16px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct}%`, 236, 195);
      ctx.restore();
    }
  }

  function drawFlyingLid() {
    if (!lidFly || !stage) return;
    ctx.save();
    ctx.globalAlpha = lidFly.alpha;
    ctx.translate(lidFly.x, lidFly.y);
    ctx.rotate(lidFly.rot);
    ctx.scale(lidFly.scale, lidFly.scale * 0.65);

    const g = ctx.createLinearGradient(-stage.rx, 0, stage.rx, 0);
    g.addColorStop(0, '#cbd5e1');
    g.addColorStop(0.35, '#ffffff');
    g.addColorStop(0.7, '#94a3b8');
    g.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = g;
    traceCupShape(ctx, stage, 0);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.restore();
  }

  function drawGauges() {
    const px = 22;
    const py = 556;
    const pw = CW - 44;
    const ph = 144;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#ead8c4';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, px, py, pw, ph, 22);
    ctx.fill();
    ctx.stroke();

    const s = stage || window.CupCatalog.makeStage(1);

    // --- LEFT: Angle Protractor Gauge ---
    const gx = 148;
    const gy = py + 104;
    const gr = 56;
    const startA = Math.PI * 1.1;
    const endA = Math.PI * 1.9;
    const span = endA - startA;

    ctx.fillStyle = '#5c4d40';
    ctx.font = '900 15px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('당김 각도', gx, py + 22);

    // Red outer track
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, startA, endA);
    ctx.stroke();

    // Amber warning shoulder
    const tolFrac = s.angleTol;
    const safeHalf = span * 0.5 * tolFrac;
    const midA = (startA + endA) / 2;
    ctx.strokeStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, midA - safeHalf * 1.15, midA + safeHalf * 1.15);
    ctx.stroke();

    // Green sweet spot fan
    ctx.strokeStyle = '#1ea884';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, midA - safeHalf * 0.85, midA + safeHalf * 0.85);
    ctx.stroke();

    // Live needle
    const needleA = midA + angleOffset * (span * 0.5);
    const angleBad = Math.abs(angleOffset) > s.angleTol;
    ctx.strokeStyle = angleBad ? '#e11d48' : '#2c241d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleA) * (gr - 6), gy + Math.sin(needleA) * (gr - 6));
    ctx.stroke();
    ctx.fillStyle = angleBad ? '#e11d48' : '#2c241d';
    ctx.beginPath();
    ctx.arc(gx, gy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = angleBad ? '#e11d48' : '#158b6d';
    ctx.font = '800 13px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.fillText(angleBad ? '삐딱! 위험' : '정방향 유지', gx, py + 128);

    // Divider
    ctx.strokeStyle = '#efe1d1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(270, py + 18);
    ctx.lineTo(270, py + ph - 18);
    ctx.stroke();

    // --- RIGHT: Tension Horizontal Bar ---
    const tx = 294;
    const tw = 260;
    const ty = py + 48;
    const th = 26;
    const tRed = tension >= 0.74;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5c4d40';
    ctx.font = '900 15px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.fillText('장력 게이지', tx, py + 24);

    ctx.textAlign = 'right';
    ctx.fillStyle = tRed ? '#e11d48' : tension >= 0.4 ? '#b45309' : '#158b6d';
    ctx.font = '900 16px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    const tLabel = tRed ? '위험!' : tension >= 0.4 ? '최적 쾌감' : '안전';
    ctx.fillText(`${Math.round(tension * 100)}% · ${tLabel}`, tx + tw, py + 24);

    // Background zone segments (mint / gold / red)
    ctx.save();
    roundRectPath(ctx, tx, ty, tw, th, 13);
    ctx.clip();
    ctx.fillStyle = '#d1fae5';
    ctx.fillRect(tx, ty, tw * 0.42, th);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(tx + tw * 0.42, ty, tw * 0.32, th);
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(tx + tw * 0.74, ty, tw * 0.26, th);

    // Live tension fill
    const fillColor = tRed ? '#e11d48' : tension >= 0.42 ? '#eab308' : '#1ea884';
    ctx.fillStyle = fillColor;
    ctx.fillRect(tx, ty, tw * tension, th);

    // Zone markers
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx + tw * 0.42, ty);
    ctx.lineTo(tx + tw * 0.42, ty + th);
    ctx.moveTo(tx + tw * 0.74, ty);
    ctx.lineTo(tx + tw * 0.74, ty + th);
    ctx.stroke();
    ctx.restore();

    roundRectPath(ctx, tx, ty, tw, th, 13);
    ctx.strokeStyle = tRed ? '#e11d48' : '#d6c5b3';
    ctx.lineWidth = tRed ? 3 : 2;
    ctx.stroke();

    // Mini Tear / Damage Bar below Tension
    const dy = py + 102;
    ctx.textAlign = 'left';
    ctx.fillStyle = tear > 0.05 ? '#e11d48' : '#8b7a69';
    ctx.font = '800 13px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    ctx.fillText('찢김 위험도', tx, dy - 12);

    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(tear * 100)}%`, tx + tw, dy - 12);

    roundRectPath(ctx, tx, dy, tw, 12, 6);
    ctx.fillStyle = '#f3e8dc';
    ctx.fill();
    if (tear > 0.01) {
      roundRectPath(ctx, tx, dy, Math.max(12, tw * tear), 12, 6);
      ctx.fillStyle = '#e11d48';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawParticles() {
    for (const pt of particles) {
      const a = Math.max(0, 1 - pt.age / pt.life);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFloatTexts() {
    for (const ft of floatTexts) {
      const a = Math.max(0, 1 - ft.age / ft.life);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${ft.size}px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    drawTableBg();
    drawTopBanner();
    drawCup();
    drawFlyingLid();
    drawGauges();
    drawParticles();
    drawFloatTexts();

    ctx.restore();
  }

  // Initial decorative cup behind intro overlay
  stage = window.CupCatalog.makeStage(1);
  updateHud();
  updateIntroRecord();

  // Fixed-timestep safe loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
