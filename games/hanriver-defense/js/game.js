'use strict';

(function () {
  const DATA = window.HR_DATA;
  const AUDIO = window.HR_AUDIO;
  const CERT = window.HR_CERT;

  const SAVE_KEY = 'hr_defense_save_v1';

  const DEFAULT_SAVE = {
    unlockedStage: 1,
    stageStars: {},
    stageBestScore: {},
    totalRepelled: 0,
    pigeonsRepelled: 0,
    seagullsRepelled: 0,
    hazardsRepelled: 0,
    bestCombo: 0,
    totalScore: 0,
    endlessBestScore: 0,
    endlessBestWave: 0,
    playerName: '한강 치맥러'
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SAVE, { stageStars: {}, stageBestScore: {} });
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_SAVE, parsed, {
        stageStars: Object.assign({}, parsed.stageStars || {}),
        stageBestScore: Object.assign({}, parsed.stageBestScore || {})
      });
    } catch (e) {
      return Object.assign({}, DEFAULT_SAVE, { stageStars: {}, stageBestScore: {} });
    }
  }

  let save = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function getTotalStars() {
    let sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum += save.stageStars[i] || 0;
    }
    return sum;
  }

  function getHighestCleared() {
    let max = 0;
    for (let i = 1; i <= 10; i++) {
      if ((save.stageStars[i] || 0) > 0) max = i;
    }
    return max;
  }

  // ===== DOM REFERENCES =====
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hudTop = document.getElementById('hudTop');
  const hudSubStrip = document.getElementById('hudSubStrip');
  const hudBottom = document.getElementById('hudBottom');
  const bossBarWrap = document.getElementById('bossBarWrap');
  const bossNameEl = document.getElementById('bossName');
  const bossHpTextEl = document.getElementById('bossHpText');
  const bossHpFillEl = document.getElementById('bossHpFill');
  const waveToast = document.getElementById('waveToast');

  const hudStageBadge = document.getElementById('hudStageBadge');
  const hudStageName = document.getElementById('hudStageName');
  const hudTimerLabel = document.getElementById('hudTimerLabel');
  const hudWaveInfo = document.getElementById('hudWaveInfo');
  const hudProgressFill = document.getElementById('hudProgressFill');
  const hudPoints = document.getElementById('hudPoints');
  const hudScore = document.getElementById('hudScore');

  const meterChicken = document.getElementById('meterChicken');
  const meterRamen = document.getElementById('meterRamen');
  const meterBeer = document.getElementById('meterBeer');
  const fillChicken = document.getElementById('fillChicken');
  const fillRamen = document.getElementById('fillRamen');
  const fillBeer = document.getElementById('fillBeer');
  const comboBadge = document.getElementById('comboBadge');
  const comboCountEl = document.getElementById('comboCount');

  const btnBurst = document.getElementById('btnBurst');
  const burstFill = document.getElementById('burstFill');
  const btnMute = document.getElementById('btnMute');
  const btnTitleMute = document.getElementById('btnTitleMute');

  const screenTitle = document.getElementById('screenTitle');
  const screenPause = document.getElementById('screenPause');
  const screenResult = document.getElementById('screenResult');
  const screenCert = document.getElementById('screenCert');

  const stageGrid = document.getElementById('stageGrid');
  const sumStars = document.getElementById('sumStars');
  const sumCleared = document.getElementById('sumCleared');
  const sumRepelled = document.getElementById('sumRepelled');
  const sumEndless = document.getElementById('sumEndless');
  const btnPlayNext = document.getElementById('btnPlayNext');
  const btnPlayNextText = document.getElementById('btnPlayNextText');
  const btnEndless = document.getElementById('btnEndless');
  const btnEndlessText = document.getElementById('btnEndlessText');

  const resultBadge = document.getElementById('resultBadge');
  const resultTitle = document.getElementById('resultTitle');
  const resultStars = document.getElementById('resultStars');
  const resultFlavor = document.getElementById('resultFlavor');
  const resHp = document.getElementById('resHp');
  const resRepelled = document.getElementById('resRepelled');
  const resCombo = document.getElementById('resCombo');
  const resScore = document.getElementById('resScore');
  const btnResultNext = document.getElementById('btnResultNext');

  const certPreviewCanvas = document.getElementById('certPreviewCanvas');
  const certPlayerName = document.getElementById('certPlayerName');
  const certStatus = document.getElementById('certStatus');

  // ===== VIEWPORT & MAT GEOMETRY =====
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const mat = {
    cx: 0,
    cy: 0,
    w: 220,
    h: 150,
    riverY: 120
  };

  function resizeCanvas() {
    const shell = document.getElementById('app');
    viewW = (shell && shell.clientWidth) || document.documentElement.clientWidth || window.innerWidth;
    viewH = (shell && shell.clientHeight) || document.documentElement.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';

    const isMobile = viewW < 680;
    mat.riverY = isMobile ? Math.max(108, viewH * 0.17) : Math.max(115, viewH * 0.2);
    mat.cx = viewW * 0.5;
    mat.cy = viewH * (isMobile ? 0.54 : 0.56);
    mat.w = isMobile ? Math.min(206, viewW * 0.56) : Math.min(276, viewW * 0.3);
    mat.h = isMobile ? 138 : 172;
    positionFoods();
  }

  // ===== RUNTIME STATE =====
  let mode = 'title'; // 'title' | 'playing' | 'paused' | 'result'
  let isEndless = false;
  let currentStageIndex = 0; // 0..9
  let stageConfig = DATA.STAGES[0];
  let endlessWave = 1;
  let endlessTimer = 0;

  let elapsed = 0;
  let points = 30;
  let score = 0;
  let combo = 0;
  let comboTimer = 0;
  let maxComboRun = 0;
  let repelledRun = 0;
  let pigeonsRun = 0;
  let seagullsRun = 0;
  let hazardsRun = 0;

  let burstCharge = 100; // 0..100
  let shakeTime = 0;
  let shakeAmp = 0;
  let toastTimeout = null;
  let bgTime = 0;

  let upgrades = { tent: 0, windbreak: 0, umbrella: 0, scarecrow: 0 };
  let scarecrowTimer = 0;
  let umbrellaTimer = 0;
  let umbrellaSpin = 0;

  const foods = [
    { id: 'chicken', name: '치킨', hp: 40, maxHp: 40, x: 0, y: 0, hurtFlash: 0 },
    { id: 'ramen', name: '한강 라면', hp: 30, maxHp: 30, x: 0, y: 0, hurtFlash: 0 },
    { id: 'beer', name: '생맥주', hp: 30, maxHp: 30, x: 0, y: 0, hurtFlash: 0 }
  ];

  function positionFoods() {
    foods[0].x = mat.cx - mat.w * 0.25;
    foods[0].y = mat.cy - mat.h * 0.04;
    foods[1].x = mat.cx + mat.w * 0.03;
    foods[1].y = mat.cy + mat.h * 0.14;
    foods[2].x = mat.cx + mat.w * 0.27;
    foods[2].y = mat.cy - mat.h * 0.08;
  }

  let enemies = [];
  let fleeing = [];
  let particles = [];
  let floatTexts = [];
  let rings = [];
  let swipeTrail = [];
  let spawnTimer = 0;
  let flockTriggered = false;
  let bossRef = null;
  let bossSpawned = false;
  let nextEnemyId = 1;

  // Ambient grass tufts & clouds
  const grassSeeds = [];
  for (let i = 0; i < 42; i++) {
    grassSeeds.push({
      rx: Math.random(),
      ry: 0.24 + Math.random() * 0.72,
      size: 6 + Math.random() * 8,
      phase: Math.random() * Math.PI * 2
    });
  }

  // ===== UTILITY HELPERS =====
  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.001) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function showToast(msg, durationMs) {
    waveToast.textContent = msg;
    waveToast.classList.remove('hidden');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(function () {
      waveToast.classList.add('hidden');
    }, durationMs || 2800);
  }

  function addFloatText(x, y, text, color, scale) {
    floatTexts.push({
      x: x,
      y: y,
      vy: -56,
      text: text,
      color: color || '#fff',
      scale: scale || 1,
      life: 0.85,
      maxLife: 0.85
    });
  }

  function addRing(x, y, maxR, color) {
    rings.push({
      x: x,
      y: y,
      r: 8,
      maxR: maxR || 54,
      color: color || '#fff6d1',
      life: 0.32,
      maxLife: 0.32
    });
  }

  function spawnFeathers(x, y, color, count) {
    const n = count || 8;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        size: 5 + Math.random() * 6,
        color: color || '#ffffff',
        kind: 'feather',
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function triggerShake(amp, dur) {
    shakeAmp = Math.max(shakeAmp, amp);
    shakeTime = Math.max(shakeTime, dur);
  }

  function getTotalFoodHp() {
    return foods[0].hp + foods[1].hp + foods[2].hp;
  }

  function getAliveFoods() {
    return foods.filter(function (f) { return f.hp > 0; });
  }

  function pickTargetFood(x, y) {
    const alive = getAliveFoods();
    if (!alive.length) return foods[0];
    let best = alive[0];
    let bestD = Infinity;
    for (let i = 0; i < alive.length; i++) {
      const d = dist(x, y, alive[i].x, alive[i].y);
      if (d < bestD) {
        bestD = d;
        best = alive[i];
      }
    }
    return best;
  }

  // ===== SPAWNING =====
  function pickWeightedEnemyType(pool) {
    let total = 0;
    for (let i = 0; i < pool.length; i++) total += pool[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].weight;
      if (r <= 0) return pool[i].type;
    }
    return pool[0].type;
  }

  function spawnEnemy(typeId, opts) {
    const def = DATA.ENEMY_TYPES[typeId];
    if (!def) return null;
    opts = opts || {};

    let x = 0;
    let y = 0;
    const pad = 38;

    if (opts.x !== undefined && opts.y !== undefined) {
      x = opts.x;
      y = opts.y;
    } else if (typeId === 'seagull' || typeId === 'dashSeagull' || typeId === 'bossSeagull') {
      // Swoop from the Han River top or upper corners
      x = pad + Math.random() * (viewW - pad * 2);
      y = -32;
    } else if (typeId === 'gust') {
      // Wind blows horizontally from left or right
      const fromLeft = Math.random() < 0.5;
      x = fromLeft ? -40 : viewW + 40;
      y = mat.riverY + 30 + Math.random() * (viewH - mat.riverY - 120);
    } else if (typeId === 'trespasser') {
      // From grass sides or bottom park path
      const side = Math.floor(Math.random() * 3);
      if (side === 0) {
        x = -34;
        y = mat.cy + (Math.random() - 0.5) * 220;
      } else if (side === 1) {
        x = viewW + 34;
        y = mat.cy + (Math.random() - 0.5) * 220;
      } else {
        x = pad + Math.random() * (viewW - pad * 2);
        y = viewH + 34;
      }
    } else {
      // Pigeons walk/flutter from all sides
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        x = pad + Math.random() * (viewW - pad * 2);
        y = mat.riverY - 10;
      } else if (edge === 1) {
        x = viewW + 30;
        y = mat.riverY + 20 + Math.random() * (viewH - mat.riverY - 90);
      } else if (edge === 2) {
        x = pad + Math.random() * (viewW - pad * 2);
        y = viewH + 30;
      } else {
        x = -30;
        y = mat.riverY + 20 + Math.random() * (viewH - mat.riverY - 90);
      }
    }

    const scaleSpeed = isEndless ? (1 + Math.min(0.65, (endlessWave - 1) * 0.08)) : 1;
    const hpBoost = isEndless && typeId === 'bossSeagull' ? Math.floor((endlessWave - 1) * 4) : 0;

    const e = {
      uid: nextEnemyId++,
      type: typeId,
      name: def.name,
      category: def.category,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      hp: def.hp + hpBoost,
      maxHp: def.hp + hpBoost,
      speed: def.speed * scaleSpeed,
      damage: def.damage,
      points: def.points,
      score: def.score,
      radius: def.radius,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      attackCooldown: 0,
      dashState: typeId === 'dashSeagull' ? 'approach' : 'none',
      dashTimer: 0,
      bossState: typeId === 'bossSeagull' ? 'patrol' : 'none',
      bossTimer: 2.2,
      bossDir: 1,
      variant: Math.random() < 0.5 ? 'ball' : 'foot',
      lastSwipeId: -1
    };

    enemies.push(e);
    if (typeId === 'seagull' || typeId === 'dashSeagull') {
      if (Math.random() < 0.35) AUDIO.playScreech();
    }
    return e;
  }

  function spawnBoss() {
    bossSpawned = true;
    bossRef = spawnEnemy('bossSeagull', { x: viewW * 0.5, y: -55 });
    bossBarWrap.classList.remove('hidden');
    bossNameEl.textContent = isEndless
      ? "무한 대왕 갈매기 '갈매킹' Lv." + Math.max(1, Math.floor(endlessWave / 3))
      : "여의도 대왕 갈매기 '갈매킹'";
    updateBossHud();
    AUDIO.playScreech();
    showToast("경보! 대왕 갈매기 '갈매킹' 출현!", 2600);
    triggerShake(8, 0.35);
  }

  // ===== DAMAGE & REPELLING =====
  function damageEnemy(e, dmg, source, kbX, kbY) {
    if (!e || e.hp <= 0) return false;
    let finalDmg = dmg;

    // Counter bonus on dashSeagull telegraph
    let isCounter = false;
    if (e.type === 'dashSeagull' && e.dashState === 'telegraph') {
      finalDmg += 2;
      isCounter = true;
    }

    e.hp -= finalDmg;
    e.hitFlash = 0.16;

    // Knockback away from mat
    const ang = Math.atan2(e.y - mat.cy, e.x - mat.cx);
    const push = e.type === 'bossSeagull' ? 14 : (source === 'swipe' ? 46 : 30);
    e.x += (kbX !== undefined ? kbX : Math.cos(ang)) * push;
    e.y += (kbY !== undefined ? kbY : Math.sin(ang)) * push;

    if (e.type === 'bossSeagull') {
      updateBossHud();
    }

    if (e.hp <= 0) {
      repelEnemy(e, source, isCounter);
      return true;
    } else {
      addRing(e.x, e.y, e.radius + 14, '#ffe184');
      addFloatText(e.x, e.y - 18, isCounter ? '카운터!' : '퍽!', '#ffe184', 0.95);
      if (source === 'tap') AUDIO.playSlap();
      return false;
    }
  }

  function repelEnemy(e, source, isCounter) {
    const idx = enemies.indexOf(e);
    if (idx !== -1) enemies.splice(idx, 1);

    combo += 1;
    comboTimer = 2.6;
    if (combo > maxComboRun) maxComboRun = combo;

    const comboMult = 1 + Math.min(1.5, Math.floor(combo / 4) * 0.15);
    const gainedPts = Math.round(e.points * (isCounter ? 1.4 : 1));
    const gainedScore = Math.round(e.score * comboMult * (isCounter ? 1.5 : 1));

    points += gainedPts;
    score += gainedScore;
    repelledRun += 1;

    if (e.category === 'pigeon') pigeonsRun += 1;
    else if (e.category === 'seagull') seagullsRun += 1;
    else hazardsRun += 1;

    burstCharge = Math.min(100, burstCharge + (e.type === 'bossSeagull' ? 45 : 7));

    // Sound effects
    if (e.type === 'gust') {
      AUDIO.playWind();
    } else if (e.category === 'pigeon' || e.category === 'seagull') {
      AUDIO.playFlap();
      if (combo > 0 && combo % 5 === 0) {
        AUDIO.playWhistle(1 + Math.min(0.25, combo * 0.01));
      }
    } else {
      AUDIO.playSlap();
    }

    // Visual scatter
    const featherCol = e.category === 'pigeon' ? '#cfd8e3' : (e.category === 'seagull' ? '#ffffff' : '#bfefff');
    spawnFeathers(e.x, e.y, featherCol, e.type === 'bossSeagull' ? 28 : 9);
    addRing(e.x, e.y, e.radius + 26, isCounter ? '#ff8b3d' : '#fff6d1');

    // Fleeing silhouette flying off-screen
    if (e.category === 'pigeon' || e.category === 'seagull') {
      const ang = Math.atan2(e.y - mat.cy, e.x - mat.cx) + (Math.random() - 0.5) * 0.5;
      fleeing.push({
        type: e.type,
        x: e.x,
        y: e.y,
        vx: Math.cos(ang) * 340,
        vy: Math.sin(ang) * 340 - 110,
        life: 0.9,
        maxLife: 0.9,
        radius: e.radius
      });
    }

    const label = isCounter
      ? '카운터! +' + gainedPts + 'P'
      : (e.type === 'bossSeagull'
        ? '갈매킹 격퇴!! +' + gainedPts + 'P'
        : (e.type === 'gust' ? '칼바람 차단! +' + gainedPts + 'P' : (source === 'swipe' ? '푸드덕! +' + gainedPts + 'P' : '훠이! +' + gainedPts + 'P')));
    addFloatText(e.x, e.y - 16, label, isCounter ? '#ffcf48' : '#fff', e.type === 'bossSeagull' ? 1.35 : 1);

    if (e.type === 'bossSeagull') {
      bossRef = null;
      bossBarWrap.classList.add('hidden');
      triggerShake(12, 0.45);
      if (!isEndless && stageConfig.bossStage) {
        // Boss defeated = Stage 10 Clear!
        finishStage(true);
      } else if (isEndless) {
        showToast("갈매킹 격퇴! 보너스 +120P & 음식 회복!", 2200);
        points += 120;
        healAllFoods(12);
      }
    }

    updateHud();
  }

  function healAllFoods(amount) {
    foods.forEach(function (f) {
      if (f.hp > 0) {
        f.hp = Math.min(f.maxHp, f.hp + amount);
      }
    });
  }

  function damageFood(food, rawDmg, attacker) {
    if (!food || food.hp <= 0) return;

    let dmg = rawDmg;
    // Tent reduces aerial seagull damage
    if ((attacker.category === 'seagull') && upgrades.tent > 0) {
      dmg *= (1 - upgrades.tent * 0.22);
    }
    // Windbreak reduces gust and trespasser damage
    if ((attacker.type === 'gust' || attacker.type === 'trespasser') && upgrades.windbreak > 0) {
      dmg *= (1 - upgrades.windbreak * 0.26);
    }
    dmg = Math.max(2, Math.round(dmg));

    food.hp = Math.max(0, food.hp - dmg);
    food.hurtFlash = 0.28;
    combo = 0;
    comboTimer = 0;
    AUDIO.playHurt();
    triggerShake(6, 0.2);
    addFloatText(food.x, food.y - 24, '-' + dmg + ' ' + food.name, '#ff5b4d', 1.08);
    spawnFeathers(food.x, food.y, '#ffd166', 6);

    if (food.hp === 0) {
      showToast(food.name + '이(가) 초토화됐습니다!!', 1900);
    }

    updateHud();

    if (getTotalFoodHp() <= 0) {
      finishStage(false);
    }
  }

  // ===== UPGRADES & ACTIVE BURST =====
  function buyUpgrade(id) {
    if (mode !== 'playing') return;
    const def = DATA.UPGRADES[id];
    if (!def) return;
    const lv = upgrades[id];
    if (lv >= def.maxLevel) return;
    const cost = def.costs[lv];
    if (points < cost) return;

    points -= cost;
    upgrades[id] = lv + 1;
    AUDIO.playUpgrade();
    addRing(mat.cx, mat.cy, Math.max(mat.w, mat.h) * 0.72, '#ffd15c');
    addFloatText(mat.cx, mat.cy - mat.h * 0.52, def.name + ' Lv.' + upgrades[id] + ' 설치!', '#ffe680', 1.15);

    if (id === 'umbrella') {
      healAllFoods(5);
    }
    updateHud();
    updateUpgradeButtons();
  }

  function triggerChimaekBurst() {
    if (mode !== 'playing' || burstCharge < 100) return;
    burstCharge = 0;
    AUDIO.playCanOpen();
    AUDIO.playWhistle(1.12);
    triggerShake(10, 0.35);
    addRing(mat.cx, mat.cy, Math.max(viewW, viewH) * 0.55, '#ffd452');
    addFloatText(mat.cx, mat.cy - 40, '치이익—! 시원한 치맥 파동!', '#fff5b8', 1.3);

    const snapshot = enemies.slice();
    snapshot.forEach(function (e) {
      const dmg = e.type === 'bossSeagull' ? 5 : 4;
      damageEnemy(e, dmg, 'burst');
    });
    healAllFoods(4);
    updateHud();
  }

  // ===== INPUT: TAP & SWIPE GESTURES =====
  let pointerDown = false;
  let pointerStart = { x: 0, y: 0, t: 0 };
  let lastPointer = { x: 0, y: 0 };
  let isSwiping = false;
  let activeSwipeId = 1;

  function getCanvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  function handleTap(x, y) {
    addRing(x, y, 48, '#fff7cf');
    let hitAny = false;
    const hitRadius = 48;
    const snap = enemies.slice();
    for (let i = 0; i < snap.length; i++) {
      const e = snap[i];
      if (dist(x, y, e.x, e.y) <= e.radius + hitRadius) {
        damageEnemy(e, 1, 'tap');
        hitAny = true;
      }
    }
    if (!hitAny) {
      AUDIO.playSlap();
    }
  }

  function handleSwipeSegment(x1, y1, x2, y2) {
    const snap = enemies.slice();
    let hitCount = 0;
    for (let i = 0; i < snap.length; i++) {
      const e = snap[i];
      if (e.lastSwipeId === activeSwipeId) continue;
      const d = pointToSegmentDist(e.x, e.y, x1, y1, x2, y2);
      if (d <= e.radius + 34) {
        e.lastSwipeId = activeSwipeId;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        damageEnemy(e, 2, 'swipe', dx / len, dy / len);
        hitCount++;
      }
    }
    if (hitCount >= 2) {
      AUDIO.playWhistle(1.05);
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (mode !== 'playing') return;
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {}
    const p = getCanvasPos(ev);
    pointerDown = true;
    isSwiping = false;
    activeSwipeId++;
    pointerStart = { x: p.x, y: p.y, t: performance.now() };
    lastPointer = { x: p.x, y: p.y };
    swipeTrail.push({ x: p.x, y: p.y, life: 0.22 });
  });

  canvas.addEventListener('pointermove', function (ev) {
    if (!pointerDown || mode !== 'playing') return;
    const p = getCanvasPos(ev);
    const moved = dist(lastPointer.x, lastPointer.y, p.x, p.y);
    if (moved < 4) return;
    if (!isSwiping && dist(pointerStart.x, pointerStart.y, p.x, p.y) > 18) {
      isSwiping = true;
    }
    if (isSwiping) {
      handleSwipeSegment(lastPointer.x, lastPointer.y, p.x, p.y);
      swipeTrail.push({ x: p.x, y: p.y, life: 0.24 });
    }
    lastPointer = { x: p.x, y: p.y };
  });

  function endPointer(ev) {
    if (!pointerDown) return;
    pointerDown = false;
    if (mode === 'playing' && !isSwiping) {
      const p = getCanvasPos(ev);
      handleTap(p.x, p.y);
    }
    isSwiping = false;
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Keyboard shortcuts
  window.addEventListener('keydown', function (ev) {
    if (screenCert && !screenCert.classList.contains('hidden')) {
      if (ev.key === 'Escape') closeCertModal();
      return;
    }

    if (ev.key === 'm' || ev.key === 'M') {
      toggleMuteUI();
      return;
    }

    if (mode === 'playing') {
      if (ev.key === '1') buyUpgrade('tent');
      else if (ev.key === '2') buyUpgrade('windbreak');
      else if (ev.key === '3') buyUpgrade('umbrella');
      else if (ev.key === '4') buyUpgrade('scarecrow');
      else if (ev.code === 'Space') {
        ev.preventDefault();
        triggerChimaekBurst();
      } else if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Escape') {
        pauseGame();
      }
    } else if (mode === 'paused') {
      if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Escape') {
        resumeGame();
      }
    } else if (mode === 'result') {
      if (ev.key === 'r' || ev.key === 'R') {
        retryCurrentStage();
      }
    }
  });

  // ===== STAGE LIFECYCLE =====
  function startStage(stageNum) {
    isEndless = false;
    currentStageIndex = Math.max(0, Math.min(DATA.STAGES.length - 1, stageNum - 1));
    stageConfig = DATA.STAGES[currentStageIndex];
    resetRunState(stageConfig.startPoints);

    hudStageBadge.textContent = 'STAGE ' + stageConfig.id;
    hudStageName.textContent = stageConfig.name;
    hudWaveInfo.textContent = stageConfig.bossStage ? '보스 격퇴!' : '치맥 사수 중';
    showToast(stageConfig.introToast, 3200);
    AUDIO.playCanOpen();

    if (stageConfig.bossStage) {
      setTimeout(function () {
        if (mode === 'playing' && !isEndless && stageConfig.bossStage && !bossSpawned) {
          spawnBoss();
        }
      }, 2200);
    }
  }

  function startEndlessMode() {
    isEndless = true;
    endlessWave = 1;
    endlessTimer = 0;
    stageConfig = {
      id: 99,
      name: '무한 피크닉',
      theme: 'afternoon',
      duration: 9999,
      startPoints: 90,
      spawnInterval: 1.05,
      maxConcurrent: 14,
      pool: [
        { type: 'pigeon', weight: 4 },
        { type: 'chonkyPigeon', weight: 2 },
        { type: 'seagull', weight: 4 },
        { type: 'dashSeagull', weight: 2 },
        { type: 'gust', weight: 2 },
        { type: 'trespasser', weight: 2 }
      ]
    };
    resetRunState(stageConfig.startPoints);
    hudStageBadge.textContent = '무한 모드';
    hudStageName.textContent = 'WAVE 1';
    hudWaveInfo.textContent = '끝없는 한강 피크닉';
    showToast('∞ 무한 피크닉 시작! 3웨이브마다 대왕 갈매기가 찾아옵니다!', 3000);
    AUDIO.playCanOpen();
  }

  function resetRunState(startPts) {
    mode = 'playing';
    elapsed = 0;
    points = startPts;
    score = 0;
    combo = 0;
    comboTimer = 0;
    maxComboRun = 0;
    repelledRun = 0;
    pigeonsRun = 0;
    seagullsRun = 0;
    hazardsRun = 0;
    burstCharge = 100;
    upgrades = { tent: 0, windbreak: 0, umbrella: 0, scarecrow: 0 };
    scarecrowTimer = 0;
    umbrellaTimer = 0;
    spawnTimer = 0.6;
    flockTriggered = false;
    bossRef = null;
    bossSpawned = false;

    enemies = [];
    fleeing = [];
    particles = [];
    floatTexts = [];
    rings = [];
    swipeTrail = [];

    foods[0].hp = foods[0].maxHp;
    foods[1].hp = foods[1].maxHp;
    foods[2].hp = foods[2].maxHp;
    foods.forEach(function (f) { f.hurtFlash = 0; });
    positionFoods();

    screenTitle.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenResult.classList.add('hidden');
    screenCert.classList.add('hidden');
    bossBarWrap.classList.add('hidden');

    hudTop.classList.remove('hidden');
    hudSubStrip.classList.remove('hidden');
    hudBottom.classList.remove('hidden');

    updateHud();
    updateUpgradeButtons();
  }

  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused';
    screenPause.classList.remove('hidden');
  }

  function resumeGame() {
    if (mode !== 'paused') return;
    mode = 'playing';
    screenPause.classList.add('hidden');
  }

  function retryCurrentStage() {
    if (isEndless) startEndlessMode();
    else startStage(stageConfig.id);
  }

  function returnToTitle() {
    mode = 'title';
    hudTop.classList.add('hidden');
    hudSubStrip.classList.add('hidden');
    hudBottom.classList.add('hidden');
    bossBarWrap.classList.add('hidden');
    waveToast.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenResult.classList.add('hidden');
    screenTitle.classList.remove('hidden');
    renderTitleScreen();
  }

  function finishStage(won) {
    if (mode === 'result') return;
    mode = 'result';
    bossBarWrap.classList.add('hidden');

    const totalHp = getTotalFoodHp();
    let stars = 0;
    if (won) {
      if (totalHp >= 80) stars = 3;
      else if (totalHp >= 45) stars = 2;
      else stars = 1;
      score += totalHp * 10 + stars * 200;
    }

    // Update persistent save
    save.totalRepelled += repelledRun;
    save.pigeonsRepelled += pigeonsRun;
    save.seagullsRepelled += seagullsRun;
    save.hazardsRepelled += hazardsRun;
    if (maxComboRun > save.bestCombo) save.bestCombo = maxComboRun;
    save.totalScore += score;

    if (isEndless) {
      if (score > save.endlessBestScore) save.endlessBestScore = score;
      if (endlessWave > save.endlessBestWave) save.endlessBestWave = endlessWave;
    } else if (won) {
      const stId = stageConfig.id;
      if ((save.stageStars[stId] || 0) < stars) {
        save.stageStars[stId] = stars;
      }
      if ((save.stageBestScore[stId] || 0) < score) {
        save.stageBestScore[stId] = score;
      }
      if (stId >= save.unlockedStage && stId < 10) {
        save.unlockedStage = stId + 1;
      }
    }
    persistSave();

    // Populate Result Modal
    if (isEndless) {
      AUDIO.playVictory();
      resultBadge.textContent = '무한 피크닉 기록 달성!';
      resultTitle.textContent = 'WAVE ' + endlessWave + '까지 치맥 사수!';
      resultStars.textContent = '∞';
      resultFlavor.textContent = '최고 점수 ' + save.endlessBestScore.toLocaleString() + '점! 한강 피크닉 수호증을 발급해 보세요.';
      btnResultNext.classList.add('hidden');
    } else if (won) {
      AUDIO.playVictory();
      const allCleared = stageConfig.id === 10;
      resultBadge.textContent = allCleared ? 'ALL 10 STAGES CLEAR!' : 'STAGE ' + stageConfig.id + ' CLEAR!';
      resultTitle.textContent = allCleared ? '한강 치맥 자리 완전 사수!' : stageConfig.name + ' 사수 성공!';
      resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      resultFlavor.textContent = stageConfig.clearFlavor;
      if (stageConfig.id < 10) {
        btnResultNext.textContent = (stageConfig.id + 1) + '단계 도전하기 →';
        btnResultNext.classList.remove('hidden');
      } else {
        btnResultNext.textContent = '∞ 무한 피크닉 모드 도전 →';
        btnResultNext.classList.remove('hidden');
      }
    } else {
      AUDIO.playFail();
      resultBadge.textContent = '치맥 강탈당함...';
      resultTitle.textContent = stageConfig.name + ' 사수 실패';
      resultStars.textContent = '☆☆☆';
      resultFlavor.textContent = '갈매기와 닭둘기가 치킨 상자를 물고 도망갔습니다! 업그레이드를 챙겨 즉시 재도전하세요.';
      btnResultNext.classList.add('hidden');
    }

    resHp.textContent = totalHp + '%';
    resRepelled.textContent = repelledRun + '회';
    resCombo.textContent = maxComboRun + '연타';
    resScore.textContent = score.toLocaleString();

    screenResult.classList.remove('hidden');
  }

  // ===== HUD & TITLE RENDERING =====
  function updateHud() {
    hudPoints.textContent = String(points);
    hudScore.textContent = score.toLocaleString();

    fillChicken.style.width = (foods[0].hp / foods[0].maxHp) * 100 + '%';
    fillRamen.style.width = (foods[1].hp / foods[1].maxHp) * 100 + '%';
    fillBeer.style.width = (foods[2].hp / foods[2].maxHp) * 100 + '%';
    meterChicken.classList.toggle('lost', foods[0].hp <= 0);
    meterRamen.classList.toggle('lost', foods[1].hp <= 0);
    meterBeer.classList.toggle('lost', foods[2].hp <= 0);

    if (combo >= 2) {
      comboBadge.classList.remove('hidden');
      comboCountEl.textContent = String(combo);
    } else {
      comboBadge.classList.add('hidden');
    }

    if (isEndless) {
      hudTimerLabel.textContent = 'WAVE ' + endlessWave;
      hudProgressFill.style.width = Math.min(100, (endlessTimer / 20) * 100) + '%';
      hudStageName.textContent = 'WAVE ' + endlessWave;
    } else if (stageConfig.bossStage) {
      hudTimerLabel.textContent = bossRef ? '보스 체력 ' + Math.ceil((bossRef.hp / bossRef.maxHp) * 100) + '%' : '보스 접근 중...';
      hudProgressFill.style.width = bossRef ? ((1 - bossRef.hp / bossRef.maxHp) * 100) + '%' : '5%';
    } else {
      const rem = Math.max(0, Math.ceil(stageConfig.duration - elapsed));
      hudTimerLabel.textContent = '남은 시간 ' + rem + 's';
      hudProgressFill.style.width = Math.min(100, (elapsed / stageConfig.duration) * 100) + '%';
    }

    // Burst button
    burstFill.style.transform = 'scaleY(' + (burstCharge / 100) + ')';
    btnBurst.disabled = burstCharge < 100;
    btnBurst.classList.toggle('ready', burstCharge >= 100);

    updateUpgradeButtons();
  }

  function updateBossHud() {
    if (!bossRef) return;
    const pct = Math.max(0, Math.round((bossRef.hp / bossRef.maxHp) * 100));
    bossHpTextEl.textContent = pct + '%';
    bossHpFillEl.style.width = pct + '%';
  }

  function updateUpgradeButtons() {
    Object.keys(DATA.UPGRADES).forEach(function (id) {
      const def = DATA.UPGRADES[id];
      const lv = upgrades[id];
      const btn = document.querySelector('.upg-btn[data-upg="' + id + '"]');
      const lvEl = document.getElementById('lv-' + id);
      const costEl = document.getElementById('cost-' + id);
      if (!btn) return;
      lvEl.textContent = 'Lv.' + lv;
      if (lv >= def.maxLevel) {
        costEl.textContent = 'MAX';
        btn.disabled = true;
        btn.classList.remove('affordable');
        btn.classList.add('maxed');
      } else {
        const cost = def.costs[lv];
        costEl.textContent = cost + 'P';
        const canBuy = points >= cost;
        btn.disabled = !canBuy;
        btn.classList.toggle('affordable', canBuy);
        btn.classList.remove('maxed');
      }
    });
  }

  function renderTitleScreen() {
    const totalStars = getTotalStars();
    const highest = getHighestCleared();
    sumStars.textContent = totalStars + ' / 30';
    sumCleared.textContent = highest + ' / 10';
    sumRepelled.textContent = save.totalRepelled.toLocaleString() + '회';
    sumEndless.textContent = save.endlessBestScore.toLocaleString() + '점';

    const nextStage = Math.min(10, save.unlockedStage);
    btnPlayNextText.textContent = highest >= 10
      ? '10단계 보스전 다시 도전'
      : nextStage + '단계 · ' + DATA.STAGES[nextStage - 1].shortName + ' 시작';

    const endlessUnlocked = highest >= 10;
    btnEndless.disabled = !endlessUnlocked;
    btnEndlessText.textContent = endlessUnlocked
      ? '∞ 무한 피크닉 모드 시작'
      : '∞ 무한 피크닉 (10단계 클리어 시 해금)';

    stageGrid.innerHTML = '';
    DATA.STAGES.forEach(function (st) {
      const unlocked = st.id <= save.unlockedStage;
      const stars = save.stageStars[st.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-tile' +
        (stars > 0 ? ' cleared' : '') +
        (st.id === save.unlockedStage ? ' current' : '') +
        (!unlocked ? ' locked' : '');
      btn.disabled = !unlocked;
      btn.innerHTML =
        '<span class="st-num">STAGE ' + st.id + '</span>' +
        '<span class="st-name">' + st.shortName + '</span>' +
        '<span class="st-stars">' + (unlocked ? ('★'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒') + '</span>';
      if (unlocked) {
        btn.addEventListener('click', function () {
          startStage(st.id);
        });
      }
      stageGrid.appendChild(btn);
    });
  }

  function syncMuteIcons() {
    const icon = AUDIO.isMuted() ? '🔇' : '🔊';
    btnMute.textContent = icon;
    btnTitleMute.textContent = icon;
  }

  function toggleMuteUI() {
    AUDIO.toggleMute();
    syncMuteIcons();
  }

  // ===== CERTIFICATE MODAL =====
  function getCertPayload() {
    const totalStars = getTotalStars();
    const highest = getHighestCleared();
    return {
      playerName: save.playerName || '한강 치맥러',
      rankTitle: DATA.getRankTitle(totalStars, highest, save.endlessBestScore),
      highestCleared: highest,
      totalStars: totalStars,
      totalRepelled: save.totalRepelled,
      pigeonsRepelled: save.pigeonsRepelled,
      seagullsRepelled: save.seagullsRepelled,
      hazardsRepelled: save.hazardsRepelled,
      bestCombo: save.bestCombo,
      totalScore: save.totalScore,
      endlessBestScore: save.endlessBestScore
    };
  }

  function openCertModal() {
    certPlayerName.value = save.playerName || '한강 치맥러';
    certStatus.textContent = '';
    CERT.render(certPreviewCanvas, getCertPayload());
    screenCert.classList.remove('hidden');
  }

  function closeCertModal() {
    screenCert.classList.add('hidden');
  }

  function redrawCertFromInput() {
    const val = certPlayerName.value.trim() || '한강 치맥러';
    save.playerName = val;
    persistSave();
    CERT.render(certPreviewCanvas, getCertPayload());
    certStatus.textContent = '수호자 이름이 적용되었습니다.';
  }

  // ===== GAME UPDATE LOOP =====
  function updatePlaying(dt) {
    elapsed += dt;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 0;
        comboBadge.classList.add('hidden');
      }
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    // Passive slow burst recharge
    burstCharge = Math.min(100, burstCharge + dt * 3.8);

    // Endless progression
    if (isEndless) {
      endlessTimer += dt;
      const themes = ['afternoon', 'sunset', 'storm', 'night'];
      stageConfig.theme = themes[(endlessWave - 1) % themes.length];
      if (endlessTimer >= 20) {
        endlessTimer = 0;
        endlessWave++;
        stageConfig.spawnInterval = Math.max(0.45, 1.05 - (endlessWave - 1) * 0.06);
        stageConfig.maxConcurrent = Math.min(22, 14 + endlessWave);
        points += 35;
        showToast('∞ WAVE ' + endlessWave + ' 돌입! 보너스 +35P', 2000);
        if (endlessWave % 3 === 0 && !bossRef) {
          spawnBoss();
        }
      }
    } else if (!stageConfig.bossStage) {
      // Stage 5 flock event
      if (stageConfig.flockEvent && !flockTriggered && elapsed >= stageConfig.duration * 0.45) {
        flockTriggered = true;
        showToast('비둘기 대군단 출현! 스와이프로 쓸어내세요!', 2200);
        AUDIO.playFlap();
        for (let k = 0; k < 5; k++) {
          spawnEnemy(k % 2 === 0 ? 'pigeon' : 'chonkyPigeon');
        }
      }
      if (elapsed >= stageConfig.duration) {
        finishStage(true);
        return;
      }
    }

    // Spawner
    spawnTimer -= dt;
    if (spawnTimer <= 0 && enemies.length < stageConfig.maxConcurrent) {
      const nextType = pickWeightedEnemyType(stageConfig.pool);
      spawnEnemy(nextType);
      spawnTimer = stageConfig.spawnInterval * (0.82 + Math.random() * 0.36);
    }

    // Upgrade: Auto Scarecrow (허수아비)
    if (upgrades.scarecrow > 0 && enemies.length > 0) {
      const interval = [99, 1.65, 1.1, 0.72][upgrades.scarecrow];
      scarecrowTimer += dt;
      if (scarecrowTimer >= interval) {
        scarecrowTimer = 0;
        // Find closest enemy to mat
        let nearest = null;
        let minD = Infinity;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          const d = dist(mat.cx, mat.cy, e.x, e.y);
          if (d < minD) {
            minD = d;
            nearest = e;
          }
        }
        if (nearest && minD < Math.max(viewW, viewH) * 0.55) {
          const sx = mat.cx - mat.w * 0.62;
          const sy = mat.cy - mat.h * 0.25;
          addRing(sx, sy, 44, '#ff7849');
          addRing(nearest.x, nearest.y, 38, '#ffd452');
          damageEnemy(nearest, upgrades.scarecrow >= 3 ? 2 : 1, 'scarecrow');
        }
      }
    }

    // Upgrade: Umbrella Shield (장우산)
    if (upgrades.umbrella > 0) {
      umbrellaSpin += dt * (2.2 + upgrades.umbrella * 0.8);
      umbrellaTimer += dt;
      const pulseInterval = [99, 4.2, 3.1, 2.2][upgrades.umbrella];
      if (umbrellaTimer >= pulseInterval) {
        umbrellaTimer = 0;
        const ux = mat.cx + mat.w * 0.58;
        const uy = mat.cy + mat.h * 0.16;
        const rad = 92 + upgrades.umbrella * 22;
        addRing(ux, uy, rad, '#48c6ef');
        const snap = enemies.slice();
        snap.forEach(function (e) {
          if (dist(ux, uy, e.x, e.y) <= rad + e.radius) {
            damageEnemy(e, 1, 'umbrella');
          }
        });
        healAllFoods(1);
      }
    }

    // Update Foods hurt flash
    foods.forEach(function (f) {
      if (f.hurtFlash > 0) f.hurtFlash = Math.max(0, f.hurtFlash - dt);
    });

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e) continue;
      e.phase += dt * 7;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const target = pickTargetFood(e.x, e.y);
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const d = Math.hypot(dx, dy) || 1;

      if (e.type === 'bossSeagull') {
        updateBossAI(e, dt, target);
      } else if (e.type === 'dashSeagull') {
        if (e.dashState === 'approach') {
          const slow = upgrades.tent > 0 ? (1 - upgrades.tent * 0.12) : 1;
          e.x += (dx / d) * e.speed * slow * dt;
          e.y += (dy / d) * e.speed * slow * dt;
          if (d < 210) {
            e.dashState = 'telegraph';
            e.dashTimer = 0.72;
          }
        } else if (e.dashState === 'telegraph') {
          e.dashTimer -= dt;
          e.x += Math.sin(e.phase * 4) * 1.4;
          if (e.dashTimer <= 0) {
            e.dashState = 'dash';
            e.vx = (dx / d) * e.speed * 2.55;
            e.vy = (dy / d) * e.speed * 2.55;
            AUDIO.playScreech();
          }
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      } else if (e.type === 'seagull') {
        const slow = upgrades.tent > 0 ? (1 - upgrades.tent * 0.14) : 1;
        const perpX = -dy / d;
        const perpY = dx / d;
        const curve = Math.sin(e.phase * 0.65) * 44;
        e.x += ((dx / d) * e.speed * slow + perpX * curve) * dt;
        e.y += ((dy / d) * e.speed * slow + perpY * curve) * dt;
      } else if (e.type === 'gust') {
        const slow = upgrades.windbreak > 0 ? (1 - upgrades.windbreak * 0.2) : 1;
        e.x += ((dx / d) * e.speed * slow) * dt;
        e.y += ((dy / d) * e.speed * slow + Math.sin(e.phase * 1.2) * 32) * dt;
      } else {
        // Pigeon / chonkyPigeon / trespasser
        const slow = (e.type === 'trespasser' && upgrades.windbreak > 0) ? (1 - upgrades.windbreak * 0.18) : 1;
        e.x += (dx / d) * e.speed * slow * dt;
        e.y += (dy / d) * e.speed * slow * dt;
      }

      // Check Windbreak border bounce for gusts/trespassers
      if ((e.type === 'gust' || e.type === 'trespasser') && upgrades.windbreak > 0) {
        const halfW = mat.w * 0.56;
        const halfH = mat.h * 0.56;
        if (Math.abs(e.x - mat.cx) < halfW && Math.abs(e.y - mat.cy) < halfH && e.attackCooldown <= 0) {
          e.attackCooldown = 0.85;
          addRing(e.x, e.y, 34, '#67e8f9');
          damageEnemy(e, 1, 'windbreak');
          if (e.hp <= 0) continue;
        }
      }

      // Contact with target food
      if (dist(e.x, e.y, target.x, target.y) <= e.radius + 20 && e.attackCooldown <= 0) {
        damageFood(target, e.damage, e);
        if (e.type === 'bossSeagull') {
          e.attackCooldown = 1.4;
          e.bossState = 'patrol';
          e.bossTimer = 2.6;
        } else if (e.type === 'gust') {
          // Gust dissipates after hitting the mat
          enemies.splice(i, 1);
          spawnFeathers(e.x, e.y, '#c7f4ff', 8);
          continue;
        } else {
          // Bird bounces back a bit before pecking again
          e.attackCooldown = 1.1;
          e.x -= (dx / d) * 42;
          e.y -= (dy / d) * 42;
          if (e.type === 'dashSeagull') {
            e.dashState = 'approach';
          }
        }
      }
    }

    updateParticlesAndFX(dt);
    updateHud();
  }

  function updateBossAI(boss, dt, target) {
    const patrolY = mat.riverY + 46;
    if (boss.bossState === 'patrol') {
      boss.y += (patrolY - boss.y) * Math.min(1, dt * 3.5);
      boss.x += boss.bossDir * 115 * dt;
      if (boss.x < 95) boss.bossDir = 1;
      if (boss.x > viewW - 95) boss.bossDir = -1;

      boss.bossTimer -= dt;
      if (boss.bossTimer <= 0) {
        boss.bossState = 'telegraph';
        boss.bossTimer = 0.9;
        // Summon escort gulls
        spawnEnemy('seagull', { x: Math.max(40, boss.x - 65), y: boss.y + 12 });
        spawnEnemy('seagull', { x: Math.min(viewW - 40, boss.x + 65), y: boss.y + 12 });
        addFloatText(boss.x, boss.y - 44, '갈매기 편대 돌격!!', '#ff7b54', 1.15);
      }
    } else if (boss.bossState === 'telegraph') {
      boss.bossTimer -= dt;
      boss.x += Math.sin(boss.phase * 5) * 2.5;
      if (boss.bossTimer <= 0) {
        boss.bossState = 'swoop';
        const dx = target.x - boss.x;
        const dy = target.y - boss.y;
        const d = Math.hypot(dx, dy) || 1;
        boss.vx = (dx / d) * 240;
        boss.vy = (dy / d) * 240;
        AUDIO.playScreech();
      }
    } else if (boss.bossState === 'swoop') {
      boss.x += boss.vx * dt;
      boss.y += boss.vy * dt;
      if (boss.y > mat.cy + mat.h * 0.5 || boss.x < 20 || boss.x > viewW - 20) {
        boss.bossState = 'patrol';
        boss.bossTimer = 2.4;
      }
    }
  }

  function updateParticlesAndFX(dt) {
    for (let i = fleeing.length - 1; i >= 0; i--) {
      const f = fleeing[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) fleeing.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.y += t.vy * dt;
      t.vy *= 0.94;
      t.life -= dt;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      const progress = 1 - r.life / r.maxLife;
      r.r = 10 + (r.maxR - 10) * progress;
      if (r.life <= 0) rings.splice(i, 1);
    }

    for (let i = swipeTrail.length - 1; i >= 0; i--) {
      swipeTrail[i].life -= dt;
      if (swipeTrail[i].life <= 0) swipeTrail.splice(i, 1);
    }
  }

  // ===== CANVAS RENDERER =====
  function getThemePalette(theme) {
    if (theme === 'sunset') {
      return {
        riverTop: '#245d9c',
        riverBot: '#d97a4a',
        grassTop: '#6d9b42',
        grassBot: '#466f2f',
        sunCol: '#ffd082',
        sparkle: 'rgba(255, 224, 158, 0.55)',
        bridgeCol: 'rgba(54, 42, 66, 0.55)'
      };
    }
    if (theme === 'storm') {
      return {
        riverTop: '#17486b',
        riverBot: '#296c87',
        grassTop: '#4c8049',
        grassBot: '#2f5934',
        sunCol: 'rgba(210, 232, 245, 0.4)',
        sparkle: 'rgba(210, 244, 255, 0.45)',
        bridgeCol: 'rgba(26, 44, 58, 0.65)'
      };
    }
    if (theme === 'night') {
      return {
        riverTop: '#0d2244',
        riverBot: '#1b3e72',
        grassTop: '#245139',
        grassBot: '#183728',
        sunCol: '#fff3c4',
        sparkle: 'rgba(130, 224, 255, 0.5)',
        bridgeCol: 'rgba(16, 28, 52, 0.85)',
        rainbow: true
      };
    }
    return {
      riverTop: '#1666b3',
      riverBot: '#2e93db',
      grassTop: '#67b350',
      grassBot: '#458739',
      sunCol: '#fff2b8',
      sparkle: 'rgba(255, 255, 255, 0.55)',
      bridgeCol: 'rgba(34, 72, 114, 0.42)'
    };
  }

  function drawEnvironment(theme) {
    const pal = getThemePalette(theme);
    const ry = mat.riverY;

    // Han River Water
    const rGrad = ctx.createLinearGradient(0, 0, 0, ry);
    rGrad.addColorStop(0, pal.riverTop);
    rGrad.addColorStop(1, pal.riverBot);
    ctx.fillStyle = rGrad;
    ctx.fillRect(0, 0, viewW, ry);

    // Distant Bridge & Seoul Skyline Silhouette
    ctx.fillStyle = pal.bridgeCol;
    const bridgeY = ry * 0.52;
    ctx.fillRect(0, bridgeY, viewW, 7);
    for (let bx = 40; bx < viewW; bx += 110) {
      ctx.fillRect(bx, bridgeY, 8, ry - bridgeY);
    }
    // 63 building + Namsan tower hints
    ctx.fillRect(viewW * 0.16, bridgeY - 46, 22, 46);
    ctx.fillRect(viewW * 0.78, bridgeY - 38, 6, 38);
    ctx.fillRect(viewW * 0.78 - 7, bridgeY - 30, 20, 9);

    // Banpo Bridge Rainbow Fountain lights on night theme!
    if (pal.rainbow) {
      const colors = ['#ff5e7e', '#ffbe3d', '#4ce0b3', '#4ea8ff', '#b37cff'];
      for (let i = 0; i < 12; i++) {
        const fx = (viewW / 12) * (i + 0.5);
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65 + Math.sin(bgTime * 3 + i) * 0.2;
        ctx.beginPath();
        ctx.moveTo(fx, bridgeY + 7);
        ctx.quadraticCurveTo(fx + Math.sin(bgTime * 2 + i) * 8, bridgeY + 24, fx, ry - 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // River Ripples
    ctx.strokeStyle = pal.sparkle;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 137 + bgTime * (16 + (i % 4) * 5)) % (viewW + 60)) - 30;
      const sy = 16 + ((i * 29) % Math.max(24, ry - 26));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 26 + (i % 3) * 10, sy);
      ctx.stroke();
    }

    // Riverside Concrete Promenade Strip
    ctx.fillStyle = theme === 'night' ? '#3a4654' : '#d6d2c4';
    ctx.fillRect(0, ry - 6, viewW, 18);
    ctx.fillStyle = theme === 'night' ? '#2c3642' : '#bdb8a8';
    ctx.fillRect(0, ry + 10, viewW, 5);

    // Park Lawn Grass
    const gGrad = ctx.createLinearGradient(0, ry + 14, 0, viewH);
    gGrad.addColorStop(0, pal.grassTop);
    gGrad.addColorStop(1, pal.grassBot);
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, ry + 14, viewW, viewH - ry);

    // Animated grass tufts & tiny daisies
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i < grassSeeds.length; i++) {
      const g = grassSeeds[i];
      const gx = g.rx * viewW;
      const gy = g.ry * viewH;
      if (gy < ry + 26) continue;
      const sway = Math.sin(bgTime * 2.4 + g.phase) * (stageConfig.windStorm ? 7 : 2.5);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + sway - 3, gy - g.size);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + sway + 4, gy - g.size * 0.85);
      ctx.stroke();
    }

    // Wind streaks during Stage 8 storm
    if (stageConfig.windStorm && mode === 'playing') {
      ctx.strokeStyle = 'rgba(220, 245, 255, 0.25)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const wx = ((bgTime * 420 + i * 210) % (viewW + 160)) - 80;
        const wy = ry + 35 + (i * 83) % (viewH - ry - 70);
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 68, wy - 8);
        ctx.stroke();
      }
    }

    // Night picnic lantern warm aura around mat
    if (theme === 'night') {
      const glow = ctx.createRadialGradient(mat.cx, mat.cy, 20, mat.cx, mat.cy, Math.max(mat.w, mat.h) * 1.15);
      glow.addColorStop(0, 'rgba(255, 204, 102, 0.26)');
      glow.addColorStop(1, 'rgba(255, 204, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mat.cx, mat.cy, Math.max(mat.w, mat.h) * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPicnicMat() {
    const x = mat.cx - mat.w / 2;
    const y = mat.cy - mat.h / 2;

    // Mat drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(12, 32, 16, 0.28)';
    roundRect(ctx, x + 6, y + 9, mat.w, mat.h, 16);
    ctx.fill();

    // Base cream mat
    ctx.beginPath();
    roundRect(ctx, x, y, mat.w, mat.h, 14);
    ctx.fillStyle = '#fff5e1';
    ctx.fill();
    ctx.save();
    ctx.clip();

    // Classic red gingham check pattern
    const cell = 24;
    ctx.fillStyle = 'rgba(217, 65, 54, 0.28)';
    for (let cx = x; cx < x + mat.w; cx += cell * 2) {
      ctx.fillRect(cx, y, cell, mat.h);
    }
    for (let cy = y; cy < y + mat.h; cy += cell * 2) {
      ctx.fillRect(x, cy, mat.w, cell);
    }
    ctx.restore();

    // Mat stitched trim
    ctx.strokeStyle = '#d94136';
    ctx.lineWidth = 4;
    roundRect(ctx, x, y, mat.w, mat.h, 14);
    ctx.stroke();

    // Corner anchor weights
    const corners = [
      [x + 8, y + 8],
      [x + mat.w - 8, y + 8],
      [x + 8, y + mat.h - 8],
      [x + mat.w - 8, y + mat.h - 8]
    ];
    ctx.fillStyle = '#2d3f50';
    corners.forEach(function (c) {
      ctx.beginPath();
      ctx.arc(c[0], c[1], 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Windbreak Upgrade (방풍벽)
    if (upgrades.windbreak > 0) {
      const pad = 12;
      ctx.strokeStyle = upgrades.windbreak >= 3 ? '#22d3ee' : '#67e8f9';
      ctx.lineWidth = 4 + upgrades.windbreak * 1.5;
      ctx.setLineDash([14, 6]);
      roundRect(ctx, x - pad, y - pad, mat.w + pad * 2, mat.h + pad * 2, 20);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Foods on the Mat
    drawFoods();

    // Shade Tent Upgrade (그늘막) translucent canopy arches
    if (upgrades.tent > 0) {
      ctx.save();
      const alpha = 0.18 + upgrades.tent * 0.08;
      ctx.fillStyle = 'rgba(34, 158, 217, ' + alpha + ')';
      roundRect(ctx, x - 8, y - 14, mat.w + 16, mat.h * 0.56, 22);
      ctx.fill();
      ctx.strokeStyle = '#1b85bd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + mat.h * 0.42);
      ctx.quadraticCurveTo(mat.cx, y - 34, x + mat.w + 6, y + mat.h * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // Umbrella Upgrade (장우산)
    if (upgrades.umbrella > 0) {
      const ux = mat.cx + mat.w * 0.58;
      const uy = mat.cy + mat.h * 0.16;
      const ur = 22 + upgrades.umbrella * 4;
      ctx.save();
      ctx.translate(ux, uy);
      ctx.rotate(umbrellaSpin);
      const slices = 6;
      for (let s = 0; s < slices; s++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, ur, (s * Math.PI * 2) / slices, ((s + 1) * Math.PI * 2) / slices);
        ctx.closePath();
        ctx.fillStyle = s % 2 === 0 ? '#f59e0b' : '#ffffff';
        ctx.fill();
      }
      ctx.strokeStyle = '#c77200';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ur, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Auto Scarecrow / Wavy Tube Man Upgrade (허수아비)
    if (upgrades.scarecrow > 0) {
      const sx = mat.cx - mat.w * 0.62;
      const sy = mat.cy - mat.h * 0.1;
      const wave = Math.sin(bgTime * (6 + upgrades.scarecrow * 2)) * 9;
      ctx.save();
      ctx.translate(sx, sy);
      // Base blower
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10, 14, 20, 10);
      // Wavy tube body
      ctx.strokeStyle = upgrades.scarecrow >= 3 ? '#ef4444' : '#f97316';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(wave, -6, -wave * 0.7, -28);
      ctx.stroke();
      // Waving arms
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-wave * 0.3, -12);
      ctx.lineTo(-18 - wave, -24);
      ctx.moveTo(-wave * 0.3, -12);
      ctx.lineTo(18 + wave, -24);
      ctx.stroke();
      // Cute face
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-wave * 0.7 - 3, -29, 2.2, 0, Math.PI * 2);
      ctx.arc(-wave * 0.7 + 3, -29, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawFoods() {
    foods.forEach(function (f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.hurtFlash > 0) {
        ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      }

      const ratio = f.hp / f.maxHp;
      ctx.globalAlpha = ratio <= 0 ? 0.38 : 1;

      if (f.id === 'chicken') {
        // Golden Fried Chicken Box
        ctx.fillStyle = '#e53935';
        roundRect(ctx, -28, -18, 56, 36, 7);
        ctx.fill();
        ctx.fillStyle = '#fff5e0';
        roundRect(ctx, -23, -13, 46, 26, 4);
        ctx.fill();
        if (ratio > 0) {
          const pieces = Math.max(1, Math.ceil(ratio * 4));
          const offsets = [[-11, -2], [8, -4], [-2, 6], [12, 6]];
          for (let p = 0; p < pieces; p++) {
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.ellipse(offsets[p][0], offsets[p][1], 9, 6, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.ellipse(offsets[p][0] - 1, offsets[p][1] - 1, 6, 4, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (f.id === 'ramen') {
        // Han River Foil Ramen Bowl
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ratio > 0 ? '#d9381e' : '#64748b';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        if (ratio > 0) {
          // Noodles & egg yolk
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(-3, 2, 10, 0.2, 2.7);
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(4, -3, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(-10, -7, 6, 3);
        }
      } else if (f.id === 'beer') {
        // Cold Beer Cans + Foam Cup
        ctx.fillStyle = '#16a34a';
        roundRect(ctx, -18, -18, 16, 30, 4);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-18, -18, 16, 5);
        // Foam mug
        ctx.fillStyle = '#fbbf24';
        roundRect(ctx, 2, -13, 18, 25, 4);
        ctx.fill();
        if (ratio > 0) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(7, -14, 6, 0, Math.PI * 2);
          ctx.arc(15, -14, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Tiny food HP bar underneath
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      roundRect(ctx, -20, 22, 40, 5, 3);
      ctx.fill();
      ctx.fillStyle = ratio > 0.5 ? '#4ade80' : (ratio > 0.25 ? '#fbbf24' : '#ef4444');
      roundRect(ctx, -20, 22, 40 * ratio, 5, 3);
      ctx.fill();

      ctx.restore();
    });
  }

  function drawEnemy(e, isFleeing) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (isFleeing) {
      ctx.globalAlpha = Math.max(0, e.life / e.maxLife);
    }

    const facingLeft = (isFleeing ? e.vx < 0 : e.x > mat.cx);
    if (facingLeft) ctx.scale(-1, 1);

    const wingFlap = Math.sin((e.phase || bgTime * 14) * 1.9) * 11;

    if (e.type === 'pigeon' || e.type === 'chonkyPigeon') {
      const s = e.type === 'chonkyPigeon' ? 1.24 : 1.0;
      ctx.scale(s, s);
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = e.hitFlash > 0 ? '#ffe082' : (e.type === 'chonkyPigeon' ? '#64748b' : '#8595a6');
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Iridescent green neck patch
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(10, -4, 7, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(13, -10 + Math.sin(e.phase || 0) * 2, 8, 0, Math.PI * 2);
      ctx.fill();
      // Wing
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(-4, 0 + wingFlap * 0.22, 12, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Eye & Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(15, -11, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(20, -10);
      ctx.lineTo(27, -8);
      ctx.lineTo(20, -6);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'seagull' || e.type === 'dashSeagull' || e.type === 'bossSeagull') {
      const s = e.type === 'bossSeagull' ? 2.1 : (e.type === 'dashSeagull' ? 1.12 : 1.0);
      ctx.scale(s, s);
      // Wings
      ctx.strokeStyle = e.hitFlash > 0 ? '#ffe082' : '#ffffff';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, -4 - wingFlap * 0.7);
      ctx.quadraticCurveTo(-8, -14, 0, 0);
      ctx.quadraticCurveTo(8, -14, 22, -4 - wingFlap * 0.7);
      ctx.stroke();
      // Grey wingtips
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-22, -4 - wingFlap * 0.7);
      ctx.lineTo(-16, -7 - wingFlap * 0.5);
      ctx.moveTo(22, -4 - wingFlap * 0.7);
      ctx.lineTo(16, -7 - wingFlap * 0.5);
      ctx.stroke();
      // White torpedo body
      ctx.fillStyle = e.hitFlash > 0 ? '#ffe082' : '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(2, 2, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sharp yellow beak with red spot
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(26, 3);
      ctx.lineTo(15, 6);
      ctx.closePath();
      ctx.fill();
      // Fierce eyebrow & eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(11, -1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (e.type === 'dashSeagull' || e.type === 'bossSeagull') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(7, -5);
        ctx.lineTo(15, -3);
        ctx.stroke();
      }
      // Crown on Boss Seagull
      if (e.type === 'bossSeagull') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(4, -8);
        ctx.lineTo(6, -18);
        ctx.lineTo(10, -12);
        ctx.lineTo(13, -19);
        ctx.lineTo(17, -12);
        ctx.lineTo(20, -17);
        ctx.lineTo(19, -8);
        ctx.closePath();
        ctx.fill();
      }
    } else if (e.type === 'gust') {
      // Swirling Han River Wind Vortex + Flying Delivery Flyer
      ctx.rotate(e.phase * 0.7);
      ctx.strokeStyle = e.hitFlash > 0 ? '#fff59d' : 'rgba(204, 245, 255, 0.88)';
      ctx.lineWidth = 4;
      for (let a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.arc(0, 0, 12 + a * 8, a * 1.4, a * 1.4 + Math.PI * 1.25);
        ctx.stroke();
      }
      // Flying chicken delivery flyer inside vortex
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-7, -5, 14, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-5, -3, 10, 3);
    } else if (e.type === 'trespasser') {
      if (e.variant === 'ball') {
        // Rolling soccer ball invading the mat
        ctx.rotate(e.phase * 0.8);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-14, -3, 6, 6);
        ctx.fillRect(8, -3, 6, 6);
      } else {
        // Neighbor mat sneaker / slipper sliding in
        ctx.fillStyle = '#ef4444';
        roundRect(ctx, -18, -11, 36, 22, 10);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, -10, 8, 20);
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2;
        roundRect(ctx, -18, -11, 36, 22, 10);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Telegraph exclamation mark for Dash Seagull & Boss
    if (!isFleeing && (e.dashState === 'telegraph' || e.bossState === 'telegraph')) {
      ctx.save();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(e.x, e.y - e.radius - 14, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', e.x, e.y - e.radius - 13);
      ctx.restore();
    }

    // Mini HP pips for multi-HP non-boss enemies
    if (!isFleeing && e.maxHp > 1 && e.type !== 'bossSeagull') {
      const w = 28;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w * (e.hp / e.maxHp), 4);
    }
  }

  function drawFX() {
    // Shock rings
    rings.forEach(function (r) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Swipe trail (towel whip wind arc)
    if (swipeTrail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < swipeTrail.length; i++) {
        const a = swipeTrail[i - 1];
        const b = swipeTrail[i];
        const alpha = Math.max(0, b.life / 0.24);
        ctx.strokeStyle = 'rgba(255, 248, 200, ' + alpha + ')';
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Feather / crumb particles
    particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating texts
    floatTexts.forEach(function (t) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = '900 ' + Math.round(16 * t.scale) + 'px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    });
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function renderFrame() {
    ctx.save();
    ctx.scale(dpr, dpr);

    if (shakeTime > 0) {
      const mag = shakeAmp * (shakeTime / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const theme = mode === 'title' ? 'afternoon' : stageConfig.theme;
    drawEnvironment(theme);
    drawPicnicMat();

    // Fleeing birds behind active enemies
    fleeing.forEach(function (f) {
      drawEnemy(f, true);
    });

    // Active enemies sorted by Y for natural overlap
    const sorted = enemies.slice().sort(function (a, b) { return a.y - b.y; });
    sorted.forEach(function (e) {
      drawEnemy(e, false);
    });

    drawFX();
    ctx.restore();
  }

  // ===== MAIN RAF LOOP (with low-FPS fallback) =====
  let lastTs = performance.now();
  function step(now) {
    let rawDt = (now - lastTs) / 1000;
    if (rawDt < 0.004) return;
    lastTs = now;
    // Sub-step large gaps cleanly while avoiding spiral-of-death
    const capped = Math.min(0.2, rawDt);
    let rem = capped;
    while (rem > 0) {
      const sub = Math.min(0.033, rem);
      rem -= sub;
      bgTime += sub;
      if (mode === 'playing') {
        updatePlaying(sub);
      } else if (mode === 'title') {
        updateParticlesAndFX(sub);
      }
    }
    renderFrame();
  }

  function loop(ts) {
    step(ts);
    requestAnimationFrame(loop);
  }

  setInterval(function () {
    const now = performance.now();
    if (now - lastTs >= 60) {
      step(now);
    }
  }, 33);

  // ===== BUTTON WIRING =====
  document.getElementById('btnBackMenu').addEventListener('click', returnToTitle);
  document.getElementById('btnPause').addEventListener('click', pauseGame);
  btnMute.addEventListener('click', toggleMuteUI);
  btnTitleMute.addEventListener('click', toggleMuteUI);
  btnBurst.addEventListener('click', triggerChimaekBurst);

  document.querySelectorAll('.upg-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      buyUpgrade(btn.getAttribute('data-upg'));
    });
  });

  btnPlayNext.addEventListener('click', function () {
    const highest = getHighestCleared();
    startStage(highest >= 10 ? 10 : Math.min(10, save.unlockedStage));
  });

  btnEndless.addEventListener('click', function () {
    if (!btnEndless.disabled) startEndlessMode();
  });

  document.getElementById('btnTitleCert').addEventListener('click', openCertModal);
  document.getElementById('btnResume').addEventListener('click', resumeGame);
  document.getElementById('btnPauseRetry').addEventListener('click', retryCurrentStage);
  document.getElementById('btnPauseMenu').addEventListener('click', returnToTitle);

  btnResultNext.addEventListener('click', function () {
    if (stageConfig.id < 10) startStage(stageConfig.id + 1);
    else startEndlessMode();
  });
  document.getElementById('btnResultRetry').addEventListener('click', retryCurrentStage);
  document.getElementById('btnResultCert').addEventListener('click', openCertModal);
  document.getElementById('btnResultMenu').addEventListener('click', returnToTitle);

  document.getElementById('btnCloseCert').addEventListener('click', closeCertModal);
  document.getElementById('btnCloseCertBottom').addEventListener('click', closeCertModal);
  document.getElementById('btnCertRedraw').addEventListener('click', redrawCertFromInput);
  certPlayerName.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') redrawCertFromInput();
  });

  document.getElementById('btnDownloadPng').addEventListener('click', function () {
    redrawCertFromInput();
    CERT.download(certPreviewCanvas, 'hanriver-picnic-certificate.png').then(function (res) {
      certStatus.textContent = '1080×1350 PNG 저장 완료! (' + Math.round(res.size / 1024) + 'KB)';
      AUDIO.playUpgrade();
    });
  });

  // Expose minimal read-only inspection / gameplay handle for QA verification
  window.HR_GAME = {
    getState: function () {
      return {
        mode: mode,
        isEndless: isEndless,
        stageId: stageConfig.id,
        stageName: stageConfig.name,
        elapsed: elapsed,
        duration: stageConfig.duration,
        points: points,
        score: score,
        totalFoodHp: getTotalFoodHp(),
        upgrades: Object.assign({}, upgrades),
        enemyCount: enemies.length,
        hasBoss: !!bossRef,
        bossHp: bossRef ? bossRef.hp : 0,
        save: JSON.parse(JSON.stringify(save)),
        enemies: enemies.map(function (e) {
          return { x: e.x, y: e.y, type: e.type, hp: e.hp, radius: e.radius };
        }),
        mat: Object.assign({}, mat)
      };
    },
    startStage: startStage,
    startEndlessMode: startEndlessMode,
    buyUpgrade: buyUpgrade,
    triggerBurst: triggerChimaekBurst
  };

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  syncMuteIcons();
  renderTitleScreen();
  requestAnimationFrame(loop);
})();
