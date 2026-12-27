/* 계란 프라이 반숙·완숙 딱 맞추기 — Pure Vanilla Canvas 2D Game */
(function () {
  'use strict';

  var STORAGE_KEY = 'egg_fry_timing_v1';
  var TOTAL_ORDERS = 7;
  var PERFECT_ERR = 2.6;
  var GREAT_ERR = 6.2;
  var GOOD_ERR = 11.2;
  var SOSO_ERR = 18.0;
  var BURN_AT = 105;

  var DONENESS_TYPES = {
    soft: {
      key: 'soft',
      name: '반숙',
      target: 30,
      badgeClass: 'target-soft',
      color: '#ffbf24',
      desc: '노른자가 사르르 흐르게!'
    },
    jammy: {
      key: 'jammy',
      name: '촉촉',
      target: 60,
      badgeClass: 'target-jammy',
      color: '#f27416',
      desc: '쫀득하고 윤기 좔좔!'
    },
    hard: {
      key: 'hard',
      name: '완숙',
      target: 88,
      badgeClass: 'target-hard',
      color: '#d4a62a',
      desc: '단단하고 고소하게!'
    }
  };

  var CUSTOMERS = [
    { avatar: '😴', name: '졸린 야근러', lines: { soft: '밥에 비벼 먹게 반숙 딱!', jammy: '촉촉해야 살아남습니다.', hard: '흘릴 힘도 없어요 완숙!' } },
    { avatar: '🍞', name: '토스트 집사', lines: { soft: '식빵 찍어 먹게 살살!', jammy: '샌드위치용 촉촉한 황금!', hard: '안 흐르는 완숙으로 줘요!' } },
    { avatar: '🍜', name: '야식 끓이는 이웃', lines: { soft: '국물에 풀 반숙 부탁해요.', jammy: '면 위에 올릴 촉촉 계란!', hard: '고명으로 깔끔한 완숙!' } },
    { avatar: '💪', name: '새벽 운동 아재', lines: { soft: '단백질은 후루룩 반숙이지!', jammy: '식감 살아있는 촉촉파!', hard: '깔끔하게 완숙 굽고 가요!' } },
    { avatar: '🚕', name: '아침 첫차 기사님', lines: { soft: '빨리 한 입! 촉촉 반숙!', jammy: '운전 전 든든하게 촉촉!', hard: '손에 안 묻게 완숙 딱!' } },
    { avatar: '🐱', name: '브런치 냥이', lines: { soft: '노른자 톡 터지게 다오냥.', jammy: '보석 같은 촉촉함이냥.', hard: '고소한 완숙이 최고냥!' } },
    { avatar: '🧐', name: '철판 심사위원', lines: { soft: '마지막 심사! 완벽한 반숙.', jammy: '최종 관문! 촉촉의 정석.', hard: '결승 주문! 완숙의 극치.' } }
  ];

  var GRADES = [
    { min: 900, code: 'S+', css: 'grade-Splus', title: '황금 노른자 신', comment: '프라이팬과 영혼이 하나 된 경지!', stamp: '신급 인증' },
    { min: 780, code: 'S',  css: 'grade-S',     title: '동네 철판 명장', comment: '옆집에서 비법 훔치러 줄 설 실력!', stamp: '장인 인증' },
    { min: 640, code: 'A',  css: 'grade-A',     title: '반숙 수문장',     comment: '이 집 계란 때문에 밥 두 공기 순삭!', stamp: '합격 인증' },
    { min: 480, code: 'B',  css: 'grade-B',     title: '믿음의 손목러',   comment: '가끔은 예술, 가끔은 밥도둑!', stamp: '준장인' },
    { min: 300, code: 'C',  css: 'grade-C',     title: '눈대중 수습생',   comment: '주문과 달라도 일단 케첩 뿌리면 맛있음!', stamp: '수습 인증' },
    { min: 0,   code: 'F',  css: 'grade-F',     title: '숯검댕 연금술사', comment: '계란에게 진심으로 사과하시기 바랍니다.', stamp: '재수강' }
  ];

  var audio = new window.EggAudio();

  // DOM References
  var dom = {
    canvas: document.getElementById('game-canvas'),
    hudScore: document.getElementById('hud-score'),
    hudBest: document.getElementById('hud-best'),
    muteBtn: document.getElementById('mute-btn'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    orderRound: document.getElementById('order-round'),
    orderHeat: document.getElementById('order-heat'),
    orderCustomer: document.getElementById('order-customer'),
    orderLine: document.getElementById('order-line'),
    customerAvatar: document.getElementById('customer-avatar'),
    targetBadge: document.getElementById('target-badge'),
    targetName: document.getElementById('target-name'),
    targetPct: document.getElementById('target-pct'),
    orderDots: document.getElementById('order-dots'),
    comboChip: document.getElementById('combo-chip'),
    judgeBanner: document.getElementById('judge-banner'),
    judgeTitle: document.getElementById('judge-title'),
    judgeSub: document.getElementById('judge-sub'),
    titleOverlay: document.getElementById('title-overlay'),
    titleBestText: document.getElementById('title-best-text'),
    startBtn: document.getElementById('start-btn'),
    gaugeGood: document.getElementById('gauge-good-zone'),
    gaugePerfect: document.getElementById('gauge-perfect-zone'),
    gaugeTargetPin: document.getElementById('gauge-target-pin'),
    gaugeNeedle: document.getElementById('gauge-needle'),
    gaugeReadout: document.getElementById('gauge-readout'),
    gaugeModeHint: document.getElementById('gauge-mode-hint'),
    gaugeLiveStatus: document.getElementById('gauge-live-status'),
    actionBtn: document.getElementById('action-btn'),
    actionLabel: document.getElementById('action-btn-label'),
    actionSub: document.getElementById('action-btn-sub'),
    resultModal: document.getElementById('result-modal'),
    newRecordBadge: document.getElementById('new-record-badge'),
    resultGrade: document.getElementById('result-grade'),
    resultScore: document.getElementById('result-score'),
    resultTitle: document.getElementById('result-title'),
    statErr: document.getElementById('stat-err'),
    statPerfect: document.getElementById('stat-perfect'),
    statCombo: document.getElementById('stat-combo'),
    certPreview: document.getElementById('cert-preview'),
    resultBreakdown: document.getElementById('result-breakdown'),
    downloadCertBtn: document.getElementById('download-cert-btn'),
    copyResultBtn: document.getElementById('copy-result-btn'),
    retryBtn: document.getElementById('retry-btn'),
    toast: document.getElementById('toast'),
    certCanvas: document.getElementById('cert-canvas')
  };

  var ctx = dom.canvas.getContext('2d');
  var viewW = 600;
  var viewH = 400;
  var dpr = 1;

  // Persistent Store
  var store = loadStore();

  // Game State
  var state = {
    phase: 'title', // 'title' | 'intro' | 'frying' | 'reveal' | 'result'
    orders: [],
    orderIdx: 0,
    results: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    doneness: 0,
    phaseTimer: 0,
    fryElapsed: 0,
    eggWobble: 0,
    eggWobbleVel: 0,
    shake: 0,
    liftProgress: 0,
    sliceProgress: 0,
    burnTriggered: false,
    idleTime: 0,
    lastFrame: 0,
    lastResultSummary: null,
    certDataUrl: '',
    certSerial: 'MEME-0001'
  };

  var particles = [];
  var steam = [];
  var bubbles = [];
  var toastTimer = null;

  function loadStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: 0, bestGrade: '', bestAvgErr: null, plays: 0, maxCombo: 0, muted: false };
      var p = JSON.parse(raw);
      return {
        bestScore: Number(p.bestScore) || 0,
        bestGrade: typeof p.bestGrade === 'string' ? p.bestGrade : '',
        bestAvgErr: typeof p.bestAvgErr === 'number' ? p.bestAvgErr : null,
        plays: Number(p.plays) || 0,
        maxCombo: Number(p.maxCombo) || 0,
        muted: !!p.muted
      };
    } catch (_) {
      return { bestScore: 0, bestGrade: '', bestAvgErr: null, plays: 0, maxCombo: 0, muted: false };
    }
  }

  function saveStore() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.hidden = true;
    }, 2100);
  }

  function updateMuteUI() {
    audio.setMuted(store.muted);
    dom.muteBtn.setAttribute('aria-pressed', String(store.muted));
    dom.iconSoundOn.hidden = store.muted;
    dom.iconSoundOff.hidden = !store.muted;
  }

  function updateBestUI() {
    dom.hudBest.textContent = store.bestScore.toLocaleString('ko-KR');
    if (store.bestScore > 0) {
      var errTxt = store.bestAvgErr !== null ? ' · 평균 ±' + store.bestAvgErr.toFixed(1) + '%' : '';
      dom.titleBestText.textContent = '내 최고 기록: ' + store.bestScore.toLocaleString('ko-KR') + '점 (' + (store.bestGrade || '-') + ')' + errTxt;
    } else {
      dom.titleBestText.textContent = '아직 기록 없음 · 첫 장인에 도전!';
    }
  }

  function resizeCanvas() {
    var rect = dom.canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(280, Math.round(rect.width));
    viewH = Math.max(210, Math.round(rect.height));
    dom.canvas.width = Math.round(viewW * dpr);
    dom.canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildOrders() {
    // Guarantee balanced mix of soft/jammy/hard in first 6, plus exciting finale
    var pool = ['soft', 'soft', 'jammy', 'jammy', 'hard', 'hard'];
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    var keys = ['soft', 'jammy', 'hard'];
    pool.push(keys[Math.floor(Math.random() * keys.length)]);

    var heats = [
      { label: '약불', cls: '', speed: 18.5 },
      { label: '중불', cls: 'heat-mid', speed: 21.0 },
      { label: '중불+', cls: 'heat-mid', speed: 23.0 },
      { label: '강불', cls: 'heat-high', speed: 25.0 },
      { label: '강불+', cls: 'heat-high', speed: 27.5 },
      { label: '폭주불', cls: 'heat-max', speed: 30.0 },
      { label: '최종화력', cls: 'heat-max', speed: 32.5 }
    ];

    var list = [];
    for (var k = 0; k < TOTAL_ORDERS; k++) {
      var type = DONENESS_TYPES[pool[k]];
      var cust = CUSTOMERS[k];
      list.push({
        index: k,
        type: type,
        target: type.target,
        heat: heats[k],
        hidePct: k >= 3,
        customer: cust.name,
        avatar: cust.avatar,
        line: cust.lines[pool[k]]
      });
    }
    return list;
  }

  function renderOrderDots() {
    dom.orderDots.innerHTML = '';
    for (var i = 0; i < TOTAL_ORDERS; i++) {
      var d = document.createElement('span');
      d.className = 'order-dot';
      if (state.results[i]) {
        d.classList.add(state.results[i].tier);
      } else if (state.phase !== 'title' && state.phase !== 'result' && i === state.orderIdx) {
        d.classList.add('active');
      }
      dom.orderDots.appendChild(d);
    }
  }

  function applyOrderUI(order) {
    dom.orderRound.textContent = (order.index + 1) + ' / ' + TOTAL_ORDERS;
    dom.orderHeat.textContent = order.heat.label;
    dom.orderHeat.className = 'heat-chip ' + order.heat.cls;
    dom.orderCustomer.textContent = order.customer;
    dom.customerAvatar.textContent = order.avatar;
    dom.orderLine.textContent = order.line;

    dom.targetBadge.className = 'target-badge ' + order.type.badgeClass;
    dom.targetName.textContent = order.type.name;
    dom.targetPct.textContent = order.target + '%';

    // Update gauge target zones (0..100%)
    var gLeft = Math.max(0, order.target - GOOD_ERR);
    var gWidth = Math.min(100, order.target + GOOD_ERR) - gLeft;
    dom.gaugeGood.style.left = gLeft + '%';
    dom.gaugeGood.style.width = gWidth + '%';

    var pLeft = Math.max(0, order.target - PERFECT_ERR);
    var pWidth = Math.min(100, order.target + PERFECT_ERR) - pLeft;
    dom.gaugePerfect.style.left = pLeft + '%';
    dom.gaugePerfect.style.width = pWidth + '%';

    dom.gaugeTargetPin.style.left = order.target + '%';

    if (order.hidePct) {
      dom.gaugeModeHint.textContent = '눈대중 테스트! 노른자 색과 소리로 맞추세요';
      dom.gaugeLiveStatus.textContent = '숫자 숨김';
      dom.gaugeLiveStatus.classList.add('mystery');
    } else {
      dom.gaugeModeHint.textContent = 'TIP: 탭 / 클릭 / Space 로 건지기!';
      dom.gaugeLiveStatus.textContent = '굽는 중';
      dom.gaugeLiveStatus.classList.remove('mystery');
    }
  }

  function updateGaugeNeedle(val, revealExact) {
    var clamped = Math.max(0, Math.min(100, val));
    dom.gaugeNeedle.style.left = clamped + '%';
    var order = state.orders[state.orderIdx];
    if (order && order.hidePct && state.phase === 'frying' && !revealExact) {
      dom.gaugeReadout.textContent = '??%';
    } else {
      dom.gaugeReadout.textContent = Math.round(Math.min(100, Math.max(0, val))) + '%';
    }
  }

  function updateScoreHUD() {
    dom.hudScore.textContent = state.score.toLocaleString('ko-KR');
    if (state.combo >= 2 && state.phase !== 'title') {
      dom.comboChip.hidden = false;
      dom.comboChip.textContent = state.combo + '연속!';
    } else {
      dom.comboChip.hidden = true;
    }
  }

  function startGame() {
    audio.unlock();
    audio.playStart();
    dom.resultModal.hidden = true;
    dom.titleOverlay.hidden = true;
    dom.judgeBanner.hidden = true;

    state.orders = buildOrders();
    state.orderIdx = 0;
    state.results = [];
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.burnTriggered = false;
    particles = [];

    updateScoreHUD();
    beginOrder(0);
  }

  function beginOrder(idx) {
    state.orderIdx = idx;
    var order = state.orders[idx];
    state.phase = 'intro';
    state.phaseTimer = 0;
    state.fryElapsed = 0;
    state.doneness = 0;
    state.liftProgress = 0;
    state.sliceProgress = 0;
    state.burnTriggered = false;
    state.eggWobble = 0.28;
    state.eggWobbleVel = 0;
    dom.judgeBanner.hidden = true;

    applyOrderUI(order);
    renderOrderDots();
    updateGaugeNeedle(0, false);

    dom.actionBtn.disabled = false;
    dom.actionBtn.classList.add('hot');
    dom.actionLabel.textContent = '건지기!';
    dom.actionSub.textContent = order.type.name + ' (' + order.target + '%) 타이밍에 터치 / Space';

    audio.playCrack();
    audio.startSizzle(0.2 + idx * 0.12);
    spawnOilSplash(viewW * 0.5, viewH * 0.52, 10);
  }

  function triggerPull() {
    if (state.phase === 'title') {
      startGame();
      return;
    }
    if (state.phase === 'result') {
      startGame();
      return;
    }
    // Allow quick skip into frying from intro? Wait: protect against double-tap pulling at 0%
    if (state.phase === 'intro') return;
    if (state.phase === 'frying' && state.fryElapsed < 0.14) return;
    if (state.phase !== 'frying') return;

    evaluateOrder(false);
  }

  function evaluateOrder(isBurnt) {
    var order = state.orders[state.orderIdx];
    var actual = isBurnt ? 100 : Math.min(100, state.doneness);
    var err = Math.abs(actual - order.target);
    var tier, label, basePts, react;

    if (isBurnt) {
      tier = 'miss';
      label = '숯검댕! 불에 탔어요';
      basePts = 0;
      react = '완전 탔음';
      audio.playBurn();
      state.shake = 12;
      spawnSmokeBurst(viewW * 0.5, viewH * 0.5, 18);
    } else if (err <= PERFECT_ERR) {
      tier = 'perfect';
      label = '칼타이밍! PERFECT';
      basePts = 100;
      react = '예술!';
      state.shake = 7;
      spawnConfetti(viewW * 0.5, viewH * 0.44, 24);
    } else if (err <= GREAT_ERR) {
      tier = 'great';
      label = '장인 손맛! GREAT';
      basePts = 85;
      react = '딱 좋아요';
      state.shake = 4;
      spawnConfetti(viewW * 0.5, viewH * 0.46, 12);
    } else if (err <= GOOD_ERR) {
      tier = 'good';
      label = '무난해요! GOOD';
      basePts = 65;
      react = '맛있음';
    } else if (err <= SOSO_ERR) {
      tier = 'soso';
      label = actual < order.target ? '살짝 덜 익음' : '조금 더 익음';
      basePts = 35;
      react = '아쉬움';
    } else {
      tier = 'miss';
      label = actual < order.target ? '생계란이에요!' : '너무 익었어요!';
      basePts = 0;
      react = '실패';
      state.shake = 9;
    }

    if (tier === 'perfect' || tier === 'great') {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    } else {
      state.combo = 0;
    }

    if (!isBurnt) {
      audio.playLift();
      audio.playJudge(tier, state.combo);
    }
    audio.stopSizzle();

    var record = {
      orderIdx: state.orderIdx,
      typeKey: order.type.key,
      typeName: order.type.name,
      target: order.target,
      actual: actual,
      err: err,
      isBurnt: isBurnt,
      tier: tier,
      label: label,
      pts: basePts,
      react: react
    };
    state.results.push(record);

    // Compute live running score (base + preview streak bonus)
    var runningBase = 0;
    for (var i = 0; i < state.results.length; i++) runningBase += state.results[i].pts;
    state.score = runningBase;
    updateScoreHUD();
    renderOrderDots();
    updateGaugeNeedle(actual, true);

    dom.judgeBanner.className = 'judge-banner tier-' + tier;
    dom.judgeTitle.textContent = label;
    dom.judgeSub.textContent = (isBurnt ? '100%+' : actual.toFixed(1) + '%') + ' · 목표 ' + order.target + '% (오차 ±' + err.toFixed(1) + '%)';
    dom.judgeBanner.hidden = false;

    dom.gaugeLiveStatus.textContent = react;
    dom.gaugeLiveStatus.classList.remove('mystery');

    dom.actionBtn.disabled = true;
    dom.actionBtn.classList.remove('hot');
    dom.actionLabel.textContent = state.orderIdx + 1 < TOTAL_ORDERS ? '다음 주문 준비 중…' : '심사 결과 집계 중…';
    dom.actionSub.textContent = '단면을 확인하는 중입니다';

    state.phase = 'reveal';
    state.phaseTimer = 0;
    state.eggWobble = 0.25;
  }

  function finishGame() {
    state.phase = 'result';
    audio.stopSizzle();

    var baseSum = 0;
    var errSum = 0;
    var perfectCount = 0;
    for (var i = 0; i < state.results.length; i++) {
      baseSum += state.results[i].pts;
      errSum += state.results[i].err;
      if (state.results[i].tier === 'perfect') perfectCount++;
    }
    var avgErr = errSum / TOTAL_ORDERS;
    var streakBonus = Math.min(150, state.maxCombo * 22);
    var precisionBonus = Math.round(Math.max(0, 150 * (1 - avgErr / 22)));
    var total = Math.min(1000, baseSum + streakBonus + precisionBonus);

    var gradeObj = GRADES[GRADES.length - 1];
    for (var g = 0; g < GRADES.length; g++) {
      if (total >= GRADES[g].min) {
        gradeObj = GRADES[g];
        break;
      }
    }

    var isNewRecord = total > store.bestScore;
    store.plays += 1;
    if (isNewRecord) {
      store.bestScore = total;
      store.bestGrade = gradeObj.code;
      store.bestAvgErr = avgErr;
    } else if (store.bestAvgErr === null || avgErr < store.bestAvgErr) {
      store.bestAvgErr = avgErr;
    }
    if (state.maxCombo > store.maxCombo) {
      store.maxCombo = state.maxCombo;
    }
    saveStore();
    updateBestUI();

    state.score = total;
    updateScoreHUD();
    audio.playFanfare(total >= 640);

    var serialNum = String((store.plays * 137 + total) % 9000 + 1000);
    state.certSerial = 'MEME-' + serialNum;
    state.lastResultSummary = {
      total: total,
      baseSum: baseSum,
      streakBonus: streakBonus,
      precisionBonus: precisionBonus,
      avgErr: avgErr,
      perfectCount: perfectCount,
      maxCombo: state.maxCombo,
      grade: gradeObj,
      isNewRecord: isNewRecord,
      serial: state.certSerial,
      dateText: formatKoreanDate(new Date()),
      results: state.results.slice()
    };

    // Populate Modal UI
    dom.newRecordBadge.hidden = !isNewRecord;
    dom.resultGrade.textContent = gradeObj.code;
    dom.resultGrade.className = 'grade-stamp ' + gradeObj.css;
    dom.resultScore.textContent = total.toLocaleString('ko-KR');
    dom.resultTitle.textContent = gradeObj.title + ' · ' + gradeObj.comment;
    dom.statErr.textContent = '±' + avgErr.toFixed(1) + '%';
    dom.statPerfect.textContent = perfectCount + ' / ' + TOTAL_ORDERS;
    dom.statCombo.textContent = state.maxCombo + '연속';

    dom.resultBreakdown.innerHTML = '';
    for (var b = 0; b < state.results.length; b++) {
      var r = state.results[b];
      var cell = document.createElement('div');
      cell.className = 'b-cell ' + r.tier;
      cell.innerHTML = '<b>' + r.typeName + '</b>' + (r.isBurnt ? '탄!' : Math.round(r.actual) + '%') + '<br><small>목' + r.target + '</small>';
      dom.resultBreakdown.appendChild(cell);
    }

    // Generate 1080x1350 PNG Certificate
    generateCertificate(state.lastResultSummary);
    dom.resultModal.hidden = false;
  }

  function formatKoreanDate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + day;
  }

  /* ──────────────────────────────────────────────
   * Particle & Visual FX Helpers
   * ────────────────────────────────────────────── */
  function spawnOilSplash(x, y, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 55 + Math.random() * 140;
      particles.push({
        kind: 'oil',
        x: x + Math.cos(a) * 28,
        y: y + Math.sin(a) * 24,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        r: 2.5 + Math.random() * 4,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        color: Math.random() < 0.5 ? '#ffd666' : '#fff5cf'
      });
    }
  }

  function spawnConfetti(x, y, count) {
    var palette = ['#ffaa00', '#ff5722', '#ffe14d', '#2ecc71', '#3498db', '#ffffff'];
    for (var i = 0; i < count; i++) {
      var a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      var sp = 110 + Math.random() * 220;
      particles.push({
        kind: 'confetti',
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 10,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 4,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.45,
        color: palette[i % palette.length]
      });
    }
  }

  function spawnSmokeBurst(x, y, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 30 + Math.random() * 90;
      particles.push({
        kind: 'smoke',
        x: x + Math.cos(a) * 30,
        y: y + Math.sin(a) * 18,
        vx: Math.cos(a) * sp * 0.6,
        vy: -55 - Math.random() * 75,
        r: 12 + Math.random() * 18,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5,
        color: '#2d2422'
      });
    }
  }

  /* ──────────────────────────────────────────────
   * Color Interpolation Helpers
   * ────────────────────────────────────────────── */
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(t) {
    return Math.max(0, Math.min(1, t));
  }

  function lerpColor(c1, c2, t) {
    t = clamp01(t);
    var r = Math.round(lerp(c1[0], c2[0], t));
    var g = Math.round(lerp(c1[1], c2[1], t));
    var b = Math.round(lerp(c1[2], c2[2], t));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function getYolkColors(doneness) {
    var d = Math.max(0, Math.min(105, doneness));
    if (d < 35) {
      var t1 = d / 35;
      return {
        outer: lerpColor([255, 130, 0], [255, 146, 0], t1),
        inner: lerpColor([255, 186, 12], [255, 194, 18], t1),
        gloss: lerp(0.95, 0.88, t1)
      };
    } else if (d < 70) {
      var t2 = (d - 35) / 35;
      return {
        outer: lerpColor([255, 146, 0], [238, 122, 16], t2),
        inner: lerpColor([255, 194, 18], [248, 178, 38], t2),
        gloss: lerp(0.88, 0.45, t2)
      };
    } else if (d < 96) {
      var t3 = (d - 70) / 26;
      return {
        outer: lerpColor([238, 122, 16], [212, 174, 58], t3),
        inner: lerpColor([248, 178, 38], [240, 214, 102], t3),
        gloss: lerp(0.45, 0.14, t3)
      };
    } else {
      var t4 = clamp01((d - 96) / 9);
      return {
        outer: lerpColor([212, 174, 58], [62, 42, 30], t4),
        inner: lerpColor([240, 214, 102], [86, 62, 44], t4),
        gloss: lerp(0.14, 0.0, t4)
      };
    }
  }

  /* ──────────────────────────────────────────────
   * Main Loop & Rendering
   * ────────────────────────────────────────────── */
  function update(dt) {
    state.idleTime += dt;

    // Spring physics for yolk wobble
    var k = 110;
    var damp = 7.5;
    var acc = -k * state.eggWobble - damp * state.eggWobbleVel;
    state.eggWobbleVel += acc * dt;
    state.eggWobble += state.eggWobbleVel * dt;

    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 28);
    }

    // Spawn ambient steam
    var steamRate = state.phase === 'frying' ? (0.35 + state.doneness * 0.014) : 0.18;
    if (Math.random() < steamRate * dt * 16) {
      var panR = Math.min(viewW, viewH) * 0.36;
      steam.push({
        x: viewW * 0.5 + (Math.random() - 0.5) * panR * 1.15,
        y: viewH * 0.52 + (Math.random() - 0.5) * panR * 0.7,
        vx: (Math.random() - 0.5) * 18,
        vy: -38 - Math.random() * 44,
        r: 10 + Math.random() * 14,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.7,
        burnt: state.phase === 'frying' && state.doneness > 94
      });
    }

    // Spawn sizzling bubbles
    if ((state.phase === 'frying' || state.phase === 'title') && Math.random() < dt * (state.phase === 'frying' ? 14 + state.doneness * 0.12 : 4)) {
      var pr = Math.min(viewW, viewH) * 0.36;
      var ang = Math.random() * Math.PI * 2;
      var dist = pr * (0.58 + Math.random() * 0.3);
      bubbles.push({
        x: viewW * 0.5 + Math.cos(ang) * dist,
        y: viewH * 0.52 + Math.sin(ang) * dist * 0.88,
        r: 2 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.35
      });
    }

    // Update particles
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 380 * dt;
        p.rot += p.rotV * dt;
      } else if (p.kind === 'oil') {
        p.vy += 260 * dt;
      } else if (p.kind === 'smoke') {
        p.r += 22 * dt;
      }
    }

    for (var s = steam.length - 1; s >= 0; s--) {
      var st = steam[s];
      st.life += dt;
      if (st.life >= st.maxLife) {
        steam.splice(s, 1);
        continue;
      }
      st.x += (st.vx + Math.sin(st.life * 4 + s) * 14) * dt;
      st.y += st.vy * dt;
      st.r += 14 * dt;
    }

    for (var b = bubbles.length - 1; b >= 0; b--) {
      bubbles[b].life += dt;
      if (bubbles[b].life >= bubbles[b].maxLife) bubbles.splice(b, 1);
    }

    // Phase logic
    if (state.phase === 'intro') {
      state.phaseTimer += dt;
      if (state.phaseTimer >= 0.32) {
        state.phase = 'frying';
        state.phaseTimer = 0;
        state.fryElapsed = 0;
      }
    } else if (state.phase === 'frying') {
      var order = state.orders[state.orderIdx];
      state.fryElapsed += dt;
      state.doneness += order.heat.speed * dt;
      audio.updateSizzle(0.2 + (state.doneness / 100) * 0.85);
      updateGaugeNeedle(state.doneness, false);

      if (state.doneness >= BURN_AT && !state.burnTriggered) {
        state.burnTriggered = true;
        evaluateOrder(true);
      }
    } else if (state.phase === 'reveal') {
      state.phaseTimer += dt;
      state.liftProgress = clamp01(state.phaseTimer / 0.28);
      state.sliceProgress = clamp01((state.phaseTimer - 0.32) / 0.35);

      if (state.phaseTimer >= 1.25) {
        if (state.orderIdx + 1 < TOTAL_ORDERS) {
          beginOrder(state.orderIdx + 1);
        } else {
          finishGame();
        }
      }
    }
  }

  function drawEggOnCanvas(c, cx, cy, scale, doneness, wobble, sliceProgress, timeSec) {
    c.save();
    c.translate(cx, cy);
    var sx = scale * (1 + wobble * 0.14);
    var sy = scale * (1 - wobble * 0.12);
    c.scale(sx, sy);

    var d = Math.max(0, Math.min(105, doneness));
    var cookedWhite = clamp01(d / 32);
    var crispAmt = clamp01((d - 52) / 40);
    var burnAmt = clamp01((d - 92) / 13);

    // Organic egg white path
    var drawBlob = function (radiusScale) {
      c.beginPath();
      var n = 48;
      for (var i = 0; i <= n; i++) {
        var a = (i / n) * Math.PI * 2;
        var wave = Math.sin(a * 3 + 0.55) * 10 + Math.cos(a * 5 - 0.35) * 6 + Math.sin(a * 7 + 1.1) * 3;
        var r = (92 + wave) * radiusScale;
        var px = Math.cos(a) * r;
        var py = Math.sin(a) * r * 0.9;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    };

    // Soft drop shadow
    c.save();
    c.translate(0, 6);
    drawBlob(1.02);
    c.fillStyle = 'rgba(0, 0, 0, 0.2)';
    c.fill();
    c.restore();

    // Crispy browned / burnt outer lace rim
    if (crispAmt > 0.01) {
      drawBlob(1.04 + crispAmt * 0.02);
      c.fillStyle = burnAmt > 0.02
        ? lerpColor([178, 102, 26], [34, 24, 20], burnAmt)
        : lerpColor([236, 198, 118], [178, 102, 26], crispAmt);
      c.fill();
    }

    // Main egg white (translucent glassy -> creamy white -> lightly browned -> charcoal)
    drawBlob(1.0);
    if (burnAmt > 0.1) {
      c.fillStyle = lerpColor([248, 240, 218], [58, 42, 34], burnAmt);
    } else {
      c.fillStyle = 'rgba(' +
        Math.round(lerp(222, 255, cookedWhite)) + ',' +
        Math.round(lerp(218, 252, cookedWhite)) + ',' +
        Math.round(lerp(205, 238, cookedWhite)) + ',' +
        lerp(0.55, 0.99, cookedWhite) + ')';
    }
    c.fill();

    // Inner plump egg white cushion
    if (burnAmt < 0.7) {
      drawBlob(0.76);
      c.fillStyle = 'rgba(255, 255, 250,' + (lerp(0.28, 0.85, cookedWhite) * (1 - burnAmt)) + ')';
      c.fill();
    }

    // Subtle crisp tiny edge bubbles when crispy
    if (crispAmt > 0.25 && burnAmt < 0.8) {
      c.fillStyle = 'rgba(204, 128, 36,' + (crispAmt * 0.55) + ')';
      for (var k = 0; k < 10; k++) {
        var ba = k * 0.63 + 0.2;
        var br = 88 + Math.sin(ba * 3) * 8;
        c.beginPath();
        c.arc(Math.cos(ba) * br, Math.sin(ba) * br * 0.88, 3.5 + (k % 3) * 1.4, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Pepper specks
    c.fillStyle = burnAmt > 0.4 ? 'rgba(20,16,14,0.6)' : 'rgba(68,50,38,0.65)';
    var specks = [[-54, -28], [-46, 36], [52, -32], [58, 26], [8, 56], [-22, 60], [34, -58], [-12, -56]];
    for (var sp = 0; sp < specks.length; sp++) {
      c.beginPath();
      c.ellipse(specks[sp][0], specks[sp][1], 2.2, 1.6, sp, 0, Math.PI * 2);
      c.fill();
    }

    // Yolk!
    var yx = -4 + Math.sin(timeSec * 3.1) * wobble * 8;
    var yy = -4 + Math.cos(timeSec * 2.5) * wobble * 5;
    var yr = 43;
    var yc = getYolkColors(d);

    // If reveal slice opened on a soft egg, draw oozing golden river!
    if (sliceProgress > 0.05 && d < 52) {
      var ooze = sliceProgress * lerp(46, 16, clamp01(d / 52));
      c.save();
      c.fillStyle = '#ff9d00';
      c.beginPath();
      c.ellipse(yx + ooze * 0.45, yy + ooze * 0.55, 18 + ooze * 0.45, 12 + ooze * 0.25, 0.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffd038';
      c.beginPath();
      c.ellipse(yx + ooze * 0.42, yy + ooze * 0.52, 11 + ooze * 0.25, 7 + ooze * 0.14, 0.4, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Yolk shadow ring
    c.beginPath();
    c.arc(yx, yy + 4, yr + 2, 0, Math.PI * 2);
    c.fillStyle = 'rgba(180, 128, 36, 0.28)';
    c.fill();

    // Yolk radial dome gradient
    var grad = c.createRadialGradient(yx - 14, yy - 14, 6, yx, yy, yr);
    grad.addColorStop(0, yc.inner);
    grad.addColorStop(0.82, yc.outer);
    grad.addColorStop(1, yc.outer);
    c.beginPath();
    c.arc(yx, yy, yr, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();

    // Glossy liquid highlight (shrinks as yolk hardens!)
    if (yc.gloss > 0.05) {
      c.save();
      c.globalAlpha = yc.gloss;
      c.fillStyle = '#fffce6';
      c.beginPath();
      c.ellipse(yx - 15, yy - 15, 11, 6, -0.55, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(yx - 22, yy - 3, 3.8, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Subtle matte dry dome / slice mark during reveal
    if (sliceProgress > 0.08) {
      c.save();
      c.globalAlpha = sliceProgress;
      c.strokeStyle = d > 95 ? '#201815' : (d < 48 ? '#e86c00' : '#b87614');
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(yx - 22, yy + 10);
      c.lineTo(yx + 22, yy - 10);
      c.stroke();

      // Inner jammy/firm peek color
      c.strokeStyle = d > 95 ? '#4e392d' : (d < 48 ? '#ffd83d' : (d < 74 ? '#ff9914' : '#f4e08a'));
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(yx - 18, yy + 8);
      c.lineTo(yx + 18, yy - 8);
      c.stroke();
      c.restore();
    }

    c.restore();
  }

  function render() {
    var w = viewW;
    var h = viewH;
    var cx = w * 0.5;
    var cy = h * 0.52;
    var panR = Math.min(w, h) * 0.36;

    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // Warm stove countertop background
    var bgGrad = ctx.createRadialGradient(cx, cy, panR * 0.4, cx, cy, Math.max(w, h) * 0.72);
    bgGrad.addColorStop(0, '#f2d091');
    bgGrad.addColorStop(1, '#e0bc7e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle stove burner ring & dynamic flames underneath skillet
    var heatLv = 0.25;
    if (state.phase === 'frying' || state.phase === 'intro') {
      heatLv = 0.34 + state.orderIdx * 0.11;
    }
    var flameCount = 14;
    for (var f = 0; f < flameCount; f++) {
      var fa = (f / flameCount) * Math.PI * 2 + state.idleTime * 0.45;
      var flick = 0.8 + Math.sin(state.idleTime * 16 + f * 1.7) * 0.25;
      var fr = panR + 10 + heatLv * 24 * flick;
      var fx = cx + Math.cos(fa) * (panR + 3);
      var fy = cy + Math.sin(fa) * (panR + 3) * 0.96;
      var tx = cx + Math.cos(fa) * fr;
      var ty = cy + Math.sin(fa) * fr * 0.96;
      ctx.beginPath();
      ctx.strokeStyle = heatLv > 0.68 ? 'rgba(255, 92, 24, 0.88)' : 'rgba(56, 152, 255, 0.78)';
      ctx.lineWidth = 8 + heatLv * 6;
      ctx.lineCap = 'round';
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    // Cast iron handle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.58);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.roundRect(panR - 18, -12, panR * 0.85, 36, 16);
    ctx.fill();
    ctx.fillStyle = '#25252d';
    ctx.beginPath();
    ctx.roundRect(panR - 22, -18, panR * 0.85, 36, 16);
    ctx.fill();
    ctx.fillStyle = '#474754';
    ctx.beginPath();
    ctx.roundRect(panR - 10, -11, panR * 0.68, 9, 5);
    ctx.fill();
    ctx.restore();

    // Skillet shadow
    ctx.fillStyle = 'rgba(62, 34, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 12, panR + 12, panR * 0.95 + 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skillet rim
    ctx.fillStyle = '#23232a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, panR + 11, panR * 0.95 + 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#575765';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, panR + 6, panR * 0.95 + 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cooking pan surface
    var panGrad = ctx.createRadialGradient(cx - panR * 0.2, cy - panR * 0.2, panR * 0.1, cx, cy, panR);
    panGrad.addColorStop(0, '#444149');
    panGrad.addColorStop(1, '#2a2930');
    ctx.fillStyle = panGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, panR - 3, panR * 0.95 - 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm oil sheen ring
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.18)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, panR * 0.84, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();

    // Sizzling oil bubbles
    for (var b = 0; b < bubbles.length; b++) {
      var bb = bubbles[b];
      var bt = bb.life / bb.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.sin(bt * Math.PI) * 0.8;
      ctx.fillStyle = '#ffe18c';
      ctx.beginPath();
      ctx.arc(bb.x, bb.y, bb.r * (0.7 + bt * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active egg on pan (or lifted onto white plate during reveal!)
    var eggScale = (panR / 145) * 1.02;
    if (state.phase === 'title') {
      // Lively idle demo egg softly shifting around jammy-soft perfection!
      var demoD = 32 + Math.sin(state.idleTime * 0.9) * 18;
      drawEggOnCanvas(ctx, cx, cy, eggScale * 0.98, demoD, Math.sin(state.idleTime * 4) * 0.04, 0, state.idleTime);
    } else if (state.phase === 'intro') {
      var dropT = clamp01(state.phaseTimer / 0.28);
      var dropScale = lerp(1.38, eggScale, dropT);
      drawEggOnCanvas(ctx, cx, cy - (1 - dropT) * 28, dropScale, 0, (1 - dropT) * 0.35, 0, state.idleTime);
    } else if (state.phase === 'frying') {
      drawEggOnCanvas(ctx, cx, cy, eggScale, state.doneness, state.eggWobble, 0, state.idleTime);
    } else if (state.phase === 'reveal' || state.phase === 'result') {
      var lastRes = state.results[state.results.length - 1];
      var resDoneness = lastRes ? (lastRes.isBurnt ? 105 : lastRes.actual) : 30;
      var lift = state.phase === 'result' ? 1 : state.liftProgress;
      var ease = 1 - Math.pow(1 - lift, 3);

      // Ceramic white serving plate slides in under the lifted egg
      var plateY = cy + lerp(12, 0, ease);
      ctx.save();
      ctx.globalAlpha = ease;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, plateY + 10, panR * 0.96, panR * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(cx, plateY, panR * 0.95, panR * 0.87, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2d7c1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, plateY, panR * 0.78, panR * 0.71, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Subtle spatula sliding away
      if (ease < 0.96) {
        ctx.save();
        ctx.globalAlpha = 1 - ease * 0.85;
        ctx.translate(cx + ease * panR * 1.1, cy + ease * 25);
        ctx.fillStyle = '#cfd4dc';
        ctx.strokeStyle = '#2b1d12';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-45, -24, 72, 48, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      drawEggOnCanvas(
        ctx,
        cx,
        cy - Math.sin(ease * Math.PI) * 26,
        eggScale * (1 + Math.sin(ease * Math.PI) * 0.14),
        resDoneness,
        state.eggWobble,
        state.phase === 'result' ? 1 : state.sliceProgress,
        state.idleTime
      );
    }

    // Steam & smoke wisps
    for (var s = 0; s < steam.length; s++) {
      var st = steam[s];
      var stT = st.life / st.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.sin(stT * Math.PI) * (st.burnt ? 0.55 : 0.34);
      ctx.fillStyle = st.burnt ? '#332926' : '#ffffff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles (oil, confetti, burn smoke)
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var pt = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - pt;
      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle live visual hint label inside bottom of canvas during blind rounds
    if (state.phase === 'frying' && state.orders[state.orderIdx].hidePct) {
      ctx.save();
      ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
      ctx.beginPath();
      ctx.roundRect(cx - 88, h - 34, 176, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#ffe680';
      ctx.font = '800 11.5px "Noto Sans CJK KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('눈대중 구간! 숫자 숨김', cx, h - 22);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!state.lastFrame) state.lastFrame = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - state.lastFrame) / 1000));
    state.lastFrame = ts;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  /* ──────────────────────────────────────────────
   * 1080×1350 '계란 장인 인증서' PNG Generator
   * ────────────────────────────────────────────── */
  function generateCertificate(summary) {
    var c = dom.certCanvas.getContext('2d');
    var W = 1080;
    var H = 1350;
    var fontStack = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

    c.clearRect(0, 0, W, H);

    // Cream parchment background with subtle checkerboard border
    c.fillStyle = '#fff6e0';
    c.fillRect(0, 0, W, H);

    var tile = 48;
    c.fillStyle = '#ffebc0';
    for (var ty = 0; ty < H; ty += tile) {
      for (var tx = 0; tx < W; tx += tile) {
        if (((tx / tile) + (ty / tile)) % 2 === 0) {
          c.fillRect(tx, ty, tile, tile);
        }
      }
    }

    // Inner ivory certificate card
    c.save();
    c.fillStyle = '#fffdf7';
    c.strokeStyle = '#2b1d12';
    c.lineWidth = 10;
    c.beginPath();
    c.roundRect(56, 56, W - 112, H - 112, 42);
    c.fill();
    c.stroke();

    // Inner amber decorative border
    c.strokeStyle = '#e59a24';
    c.lineWidth = 4;
    c.setLineDash([16, 10]);
    c.beginPath();
    c.roundRect(82, 82, W - 164, H - 164, 30);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // Top ribbon banner
    c.save();
    c.fillStyle = '#e45c16';
    c.strokeStyle = '#2b1d12';
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(210, 114, W - 420, 68, 34);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '900 30px ' + fontStack;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('OFFICIAL EGG CERTIFICATE', W / 2, 149);
    c.restore();

    // Certificate main title
    c.fillStyle = '#2b1d12';
    c.font = '900 72px ' + fontStack;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.fillText('계란 장인 인증서', W / 2, 212);

    c.fillStyle = '#70553c';
    c.font = '700 28px ' + fontStack;
    c.fillText('계란 프라이 반숙·완숙 딱 맞추기 공식 검정', W / 2, 304);

    // Center hero skillet & egg illustration reflecting player's grade!
    var heroDoneness = summary.grade.code === 'F' ? 102 : (summary.grade.code === 'S+' || summary.grade.code === 'S' ? 32 : 58);
    var ecx = W / 2;
    var ecy = 515;

    // Skillet circle
    c.save();
    c.fillStyle = 'rgba(43,29,18,0.14)';
    c.beginPath();
    c.arc(ecx + 6, ecy + 14, 152, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#23232a';
    c.beginPath();
    c.arc(ecx, ecy, 150, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#5c5c6b';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(ecx, ecy, 138, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#38353c';
    c.beginPath();
    c.arc(ecx, ecy, 128, 0, Math.PI * 2);
    c.fill();

    drawEggOnCanvas(c, ecx, ecy, 1.02, heroDoneness, 0, 0, 0.5);
    c.restore();

    // Red official round ink stamp overlapping top-right of egg
    c.save();
    c.translate(ecx + 168, ecy - 88);
    c.rotate(-0.14);
    c.fillStyle = 'rgba(255, 248, 232, 0.92)';
    c.strokeStyle = '#d63222';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, 74, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 62, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#d63222';
    c.font = '900 28px ' + fontStack;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(summary.grade.stamp, 0, -10);
    c.font = '800 20px ' + fontStack;
    c.fillText(summary.grade.code + ' 등급', 0, 22);
    c.restore();

    // Grade & Title box
    c.save();
    c.fillStyle = summary.grade.code === 'F' ? '#5c463e' : '#ffcf4d';
    c.strokeStyle = '#2b1d12';
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(140, 694, W - 280, 122, 28);
    c.fill();
    c.stroke();

    c.fillStyle = summary.grade.code === 'F' ? '#fff' : '#2b1d12';
    c.font = '900 50px ' + fontStack;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(summary.grade.code + ' · ' + summary.grade.title, W / 2, 740);
    c.font = '700 24px ' + fontStack;
    c.fillText(summary.grade.comment, W / 2, 788);
    c.restore();

    // Big Score readout
    c.fillStyle = '#2b1d12';
    c.font = '900 108px ' + fontStack;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.fillText(summary.total.toLocaleString('ko-KR') + '점', W / 2, 838);

    c.fillStyle = '#70553c';
    c.font = '700 24px ' + fontStack;
    c.fillText('기본 ' + summary.baseSum + ' + 연속 보너스 ' + summary.streakBonus + ' + 정밀 보너스 ' + summary.precisionBonus, W / 2, 956);

    // 3 Stat Pills
    var stats = [
      { label: '평균 오차', val: '±' + summary.avgErr.toFixed(1) + '%' },
      { label: '칼타이밍', val: summary.perfectCount + ' / ' + TOTAL_ORDERS },
      { label: '최고 콤보', val: summary.maxCombo + '연속' }
    ];
    var bw = 270;
    var gap = 25;
    var sxStart = (W - (bw * 3 + gap * 2)) / 2;
    for (var si = 0; si < stats.length; si++) {
      var bx = sxStart + si * (bw + gap);
      c.fillStyle = '#fff3d4';
      c.strokeStyle = '#2b1d12';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(bx, 1004, bw, 94, 20);
      c.fill();
      c.stroke();

      c.fillStyle = '#70553c';
      c.font = '800 21px ' + fontStack;
      c.textAlign = 'center';
      c.textBaseline = 'top';
      c.fillText(stats[si].label, bx + bw / 2, 1018);

      c.fillStyle = '#2b1d12';
      c.font = '900 34px ' + fontStack;
      c.fillText(stats[si].val, bx + bw / 2, 1048);
    }

    // 7-Order plate strip
    var cellW = 114;
    var cellGap = 12;
    var stripStart = (W - (cellW * 7 + cellGap * 6)) / 2;
    var tierColors = {
      perfect: '#ffe57a',
      great: '#bdf2d0',
      good: '#cce5ff',
      soso: '#ffd9b3',
      miss: '#ffc4be'
    };
    for (var rIdx = 0; rIdx < summary.results.length; rIdx++) {
      var rr = summary.results[rIdx];
      var rx = stripStart + rIdx * (cellW + cellGap);
      c.fillStyle = tierColors[rr.tier] || '#fff';
      c.strokeStyle = '#2b1d12';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(rx, 1110, cellW, 92, 16);
      c.fill();
      c.stroke();

      c.fillStyle = '#2b1d12';
      c.font = '900 20px ' + fontStack;
      c.textAlign = 'center';
      c.fillText(rr.typeName, rx + cellW / 2, 1122);
      c.font = '900 24px ' + fontStack;
      c.fillText(rr.isBurnt ? '탄!' : Math.round(rr.actual) + '%', rx + cellW / 2, 1149);
      c.fillStyle = '#5c432c';
      c.font = '700 16px ' + fontStack;
      c.fillText('목표 ' + rr.target + '%', rx + cellW / 2, 1178);
    }

    // Issuance footer & watermark
    c.fillStyle = '#70553c';
    c.font = '700 21px ' + fontStack;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('발급일 ' + summary.dateText + ' · 인증번호 #' + summary.serial, 116, 1236);

    c.textAlign = 'right';
    c.fillStyle = '#e45c16';
    c.font = '900 22px ' + fontStack;
    c.fillText('memezip.me · 계란 프라이 딱 맞추기', W - 116, 1236);

    try {
      state.certDataUrl = dom.certCanvas.toDataURL('image/png');
      dom.certPreview.src = state.certDataUrl;
    } catch (_) {}
  }

  function downloadCertificate() {
    if (!state.lastResultSummary) return;
    audio.playShutter();
    var fileName = 'egg-master-certificate-' + state.lastResultSummary.total + '.png';

    var triggerDownload = function (url, revoke) {
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) {
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      }
      showToast('인증서 PNG 저장 완료! (1080×1350)');
    };

    if (dom.certCanvas.toBlob) {
      dom.certCanvas.toBlob(function (blob) {
        if (blob) {
          triggerDownload(URL.createObjectURL(blob), true);
        } else if (state.certDataUrl) {
          triggerDownload(state.certDataUrl, false);
        }
      }, 'image/png');
    } else if (state.certDataUrl) {
      triggerDownload(state.certDataUrl, false);
    }
  }

  function copyResultText() {
    if (!state.lastResultSummary) return;
    var s = state.lastResultSummary;
    var txt = '🍳 계란 프라이 반숙·완숙 딱 맞추기\n' +
      s.grade.code + '등급 [' + s.grade.title + '] · ' + s.total + '/1,000점\n' +
      '평균 오차 ±' + s.avgErr.toFixed(1) + '% | 칼타이밍 ' + s.perfectCount + '/7 | 최고 ' + s.maxCombo + '연속\n' +
      '나도 도전하기 👉 memezip.me';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        showToast('결과 문구가 복사됐습니다!');
      }).catch(function () {
        showToast('복사 권한이 없어 실패했습니다.');
      });
    } else {
      showToast('이 브라우저에서는 자동 복사를 지원하지 않습니다.');
    }
  }

  /* ──────────────────────────────────────────────
   * Event Listeners
   * ────────────────────────────────────────────── */
  dom.startBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    startGame();
  });

  dom.retryBtn.addEventListener('click', startGame);
  dom.downloadCertBtn.addEventListener('click', downloadCertificate);
  dom.copyResultBtn.addEventListener('click', copyResultText);

  dom.muteBtn.addEventListener('click', function () {
    store.muted = !store.muted;
    saveStore();
    updateMuteUI();
    showToast(store.muted ? '효과음 음소거' : '효과음 켜짐');
  });

  // Pointerdown gives crisp zero-delay touch & click response on mobile and PC
  dom.actionBtn.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (!dom.actionBtn.disabled) triggerPull();
  });

  dom.canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (state.phase === 'frying') {
      triggerPull();
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyM') {
      store.muted = !store.muted;
      saveStore();
      updateMuteUI();
      showToast(store.muted ? '효과음 음소거' : '효과음 켜짐');
      return;
    }
    if (e.code === 'KeyR' && (state.phase === 'result' || state.phase === 'frying')) {
      e.preventDefault();
      startGame();
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (e.repeat) return;
      var activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (state.phase === 'result' && activeTag === 'BUTTON' && document.activeElement !== dom.retryBtn) {
        return;
      }
      e.preventDefault();
      triggerPull();
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Initialize
  updateMuteUI();
  updateBestUI();
  renderOrderDots();
  resizeCanvas();
  requestAnimationFrame(loop);
})();
