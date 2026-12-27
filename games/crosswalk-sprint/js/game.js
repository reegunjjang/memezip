/* Core game engine & 2.5D Canvas renderer for crosswalk-sprint */
(function () {
  const { storage, audio, card } = window.CS;

  // Stage config: wider lanes & faster blinking green as stages escalate
  function getStageConfig(stageNum) {
    const lanes = Math.min(12, 3 + stageNum);
    // Goal steps grow gradually; tight blinking green timer converges toward 1.00s!
    const targetSteps = Math.min(28, 7 + Math.floor(stageNum * 2.1));
    const timeLimit = stageNum === 1
      ? 1.85
      : stageNum === 2
        ? 1.60
        : stageNum === 3
          ? 1.40
          : stageNum === 4
            ? 1.25
            : stageNum === 5
              ? 1.12
              : 1.00;
    const names = [
      '동네 골목 건널목',
      '편의점 앞 4차선',
      '지하철역 출구 앞',
      '출근길 번화가',
      '광폭 8차선 대로',
      '전설의 마의 교차로',
      '무한 폭주 구간'
    ];
    const themes = [
      { sky: '#58b4ff', road: '#252d36', curb: '#808b96', accent: '#00d96f', name: '아침' },
      { sky: '#419dff', road: '#212933', curb: '#778492', accent: '#ffc82c', name: '한낮' },
      { sky: '#f27852', road: '#25212d', curb: '#736877', accent: '#ff9800', name: '노을' },
      { sky: '#182436', road: '#192028', curb: '#4c5968', accent: '#3ef095', name: '야간' }
    ];
    return {
      stage: stageNum,
      lanes,
      targetSteps,
      timeLimit,
      label: names[Math.min(names.length - 1, stageNum - 1)],
      theme: themes[(stageNum - 1) % themes.length]
    };
  }

  function pickComment(summary) {
    if (summary.stumbles >= 4) return '신호등보다 본인 두 발끼리 싸우는 속도가 더 빠름.';
    if (summary.mode === 'onesec') {
      if (summary.distance >= 22) return '단속 카메라 셔터가 못 따라가서 잔상만 찍힘!';
      if (summary.distance >= 16) return '출근길에 이 속도면 지각이라는 단어가 사라짐.';
      if (summary.distance >= 11) return '횡단보도 흰 선 위에서 스파크 튀기며 통과 완료.';
      if (summary.distance >= 7) return '평범하진 않지만 택시 경적은 살짝 맞을 속도.';
      return '거의 산책 중이셨는데 혹시 이어폰 끼고 뛰셨나요?';
    }
    if (summary.cleared >= 8) return '이쯤 되면 신호등이 당신 눈치를 보면서 바뀝니다.';
    if (summary.cleared >= 5) return '치타한테 신발 신겨도 이 기록은 못 깰 듯!';
    if (summary.cleared >= 3) return '초록불 깜빡일 때마다 본능이 깨어나는 타입.';
    if (summary.cleared >= 1) return '간신히 건너긴 했는데 양말은 거의 탔습니다.';
    return '첫 교차로 정지선에서 우아하게 박제되셨습니다.';
  }

  function pickHeadline(summary) {
    if (summary.mode === 'onesec') {
      if (summary.distance >= 20) return '카메라 셔터 증발!';
      if (summary.distance >= 14) return '1초 인간 탄환 달성';
      if (summary.distance >= 8) return '광속 보폭 기록';
      return '1초 순삭 완료!';
    }
    if (summary.cleared >= 8) return '도시를 찢은 보행자!';
    if (summary.cleared >= 4) return '연속 폭주 신기록급!';
    if (summary.cleared >= 1) return '빨간불 정지선 적발!';
    return '정지선 한복판 박제!';
  }

  // DOM refs
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvasFrame = document.getElementById('canvasFrame');
  const hudSignalDot = document.getElementById('hudSignalDot');
  const hudModeChip = document.getElementById('hudModeChip');
  const hudBestPill = document.getElementById('hudBestPill');
  const btnMute = document.getElementById('btnMute');

  const liveHud = document.getElementById('liveHud');
  const hudLeftLabel = document.getElementById('hudLeftLabel');
  const hudLeftVal = document.getElementById('hudLeftVal');
  const hudRightLabel = document.getElementById('hudRightLabel');
  const hudRightVal = document.getElementById('hudRightVal');
  const hudTimerPill = document.getElementById('hudTimerPill');
  const hudTimerVal = document.getElementById('hudTimerVal');
  const startCue = document.getElementById('startCue');
  const cameraFlash = document.getElementById('cameraFlash');

  const startOverlay = document.getElementById('startOverlay');
  const resultOverlay = document.getElementById('resultOverlay');
  const modeStageBtn = document.getElementById('modeStage');
  const modeOneSecBtn = document.getElementById('modeOneSec');
  const btnStart = document.getElementById('btnStart');
  const statBestStage = document.getElementById('statBestStage');
  const statBestDist = document.getElementById('statBestDist');
  const statTotalSteps = document.getElementById('statTotalSteps');

  const resStamp = document.getElementById('resStamp');
  const resModeTag = document.getElementById('resModeTag');
  const resNewTag = document.getElementById('resNewTag');
  const resHeadline = document.getElementById('resHeadline');
  const resMainVal = document.getElementById('resMainVal');
  const resMainUnit = document.getElementById('resMainUnit');
  const resComment = document.getElementById('resComment');
  const resTps = document.getElementById('resTps');
  const resCombo = document.getElementById('resCombo');
  const resSteps = document.getElementById('resSteps');
  const resStumbles = document.getElementById('resStumbles');
  const btnRetry = document.getElementById('btnRetry');
  const btnShowCard = document.getElementById('btnShowCard');
  const btnBackTitle = document.getElementById('btnBackTitle');

  const btnLeft = document.getElementById('btnLeft');
  const btnRight = document.getElementById('btnRight');
  const tempoFill = document.getElementById('tempoFill');
  const liveTpsEl = document.getElementById('liveTps');

  const cardModal = document.getElementById('cardModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const cardPreviewImg = document.getElementById('cardPreviewImg');
  const btnDownloadCard = document.getElementById('btnDownloadCard');
  const btnShareCard = document.getElementById('btnShareCard');
  const cardSaveMsg = document.getElementById('cardSaveMsg');

  // Game state
  let saved = storage.load();
  audio.setMuted(saved.muted);

  const state = {
    phase: 'title', // title | ready | running | stageClear | gameover
    mode: saved.mode || 'stage',
    stage: 1,
    cfg: getStageConfig(1),
    cleared: 0,
    stepsInStage: 0,
    totalSteps: 0,
    distance: 0,
    timeLeft: 1.85,
    timeLimit: 1.85,
    lastFoot: null, // 'L' | 'R' | null
    expectedFoot: null,
    combo: 0,
    maxCombo: 0,
    stumbles: 0,
    stumbleTimer: 0,
    guardTimer: 0,
    clearTimer: 0,
    tapTimes: [],
    peakTps: 0,
    runnerPose: 0,
    runnerX: 0, // 0..1 progress across crosswalk
    runnerVisualX: 0,
    runnerBob: 0,
    shake: 0,
    lastBeepAt: 0,
    blinkPhase: 0,
    particles: [],
    popups: [],
    cars: [],
    lastSummary: null,
    lastCardUrl: null,
    closeCall: false,
    failReason: ''
  };

  let viewW = 600;
  let viewH = 420;
  let dpr = 1;
  let rafId = null;
  let lastFrame = performance.now();

  function initCars() {
    state.cars = [
      { lane: 0, dir: 1, color: '#f5b301', label: '택시', offset: 0, honk: 0 },
      { lane: 1, dir: -1, color: '#eef3f7', label: '00번', offset: 0, honk: 0 },
      { lane: 2, dir: 1, color: '#2dc5b2', label: '번개배송', offset: 0, honk: 0 },
      { lane: 3, dir: -1, color: '#e6504b', label: '', offset: 0, honk: 0 }
    ];
  }

  function updateStaticUI() {
    btnMute.textContent = audio.isMuted() ? '🔇' : '🔊';
    hudModeChip.textContent = state.mode === 'onesec' ? '1초 극한' : '연속 돌파';
    modeStageBtn.classList.toggle('active', state.mode === 'stage');
    modeStageBtn.setAttribute('aria-selected', state.mode === 'stage' ? 'true' : 'false');
    modeOneSecBtn.classList.toggle('active', state.mode === 'onesec');
    modeOneSecBtn.setAttribute('aria-selected', state.mode === 'onesec' ? 'true' : 'false');

    hudBestPill.textContent = state.mode === 'onesec'
      ? 'BEST ' + Number(saved.bestOneSecDist || 0).toFixed(1) + 'm'
      : 'BEST ' + (saved.bestStage || 0) + '개';

    statBestStage.textContent = (saved.bestStage || 0) + '개';
    statBestDist.textContent = Number(saved.bestOneSecDist || 0).toFixed(1) + 'm';
    statTotalSteps.textContent = (saved.totalSteps || 0) + '보';
  }

  function updateExpectedButtons() {
    const canHint = state.phase === 'ready' || state.phase === 'running';
    btnLeft.classList.toggle('expected', canHint && state.expectedFoot === 'L');
    btnRight.classList.toggle('expected', canHint && state.expectedFoot === 'R');
  }

  function updateLiveHud() {
    if (state.mode === 'onesec') {
      hudLeftLabel.textContent = '주파 거리';
      hudLeftVal.textContent = state.distance.toFixed(1) + 'm';
      hudRightLabel.textContent = '콤보';
      hudRightVal.textContent = String(state.combo);
    } else {
      hudLeftLabel.textContent = '교차로';
      hudLeftVal.textContent = state.stage + '차';
      hudRightLabel.textContent = '남은 보';
      hudRightVal.textContent = Math.max(0, state.cfg.targetSteps - state.stepsInStage) + '보';
    }

    hudTimerVal.textContent = Math.max(0, state.timeLeft).toFixed(2);
    const ratio = state.timeLimit > 0 ? state.timeLeft / state.timeLimit : 0;

    hudTimerPill.classList.remove('blink', 'danger', 'off');
    hudSignalDot.classList.remove('amber', 'red');

    if (state.phase === 'gameover') {
      hudTimerPill.classList.add('danger');
      hudSignalDot.classList.add('red');
    } else if (state.phase === 'stageClear') {
      hudSignalDot.classList.remove('amber', 'red');
    } else if (state.phase === 'ready') {
      hudTimerPill.classList.add('blink');
      hudSignalDot.classList.add('amber');
    } else if (state.phase === 'running') {
      if (ratio <= 0.34) {
        hudTimerPill.classList.add('danger');
        hudSignalDot.classList.add('red');
      } else if (ratio <= 0.68) {
        hudTimerPill.classList.add('blink');
        hudSignalDot.classList.add('amber');
      }
    }
  }

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const ang = Math.PI + (Math.random() - 0.5) * 1.6;
      const spd = (0.4 + Math.random() * 0.9) * speed;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 4 + Math.random() * 6,
        life: 0.28 + Math.random() * 0.24,
        maxLife: 0.52,
        color
      });
    }
  }

  function spawnPopup(text, color, relX, relY) {
    state.popups.push({
      text,
      color: color || '#ffe066',
      x: relX !== undefined ? relX : (0.18 + Math.min(0.74, state.runnerVisualX)),
      y: relY !== undefined ? relY : 0.44,
      life: 0.72,
      maxLife: 0.72
    });
  }

  function triggerFlash() {
    cameraFlash.classList.remove('snap');
    void cameraFlash.offsetWidth;
    cameraFlash.classList.add('snap');
  }

  function startNewRun() {
    audio.ensureContext();
    audio.buttonClick();
    state.stage = 1;
    state.cleared = 0;
    state.totalSteps = 0;
    state.distance = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.stumbles = 0;
    state.stumbleTimer = 0;
    state.tapTimes = [];
    state.peakTps = 0;
    state.particles = [];
    state.popups = [];
    state.lastSummary = null;
    state.lastCardUrl = null;
    state.closeCall = false;
    state.failReason = '';
    initCars();

    startOverlay.hidden = true;
    resultOverlay.hidden = true;
    liveHud.hidden = false;

    setupStage(1);
    updateStaticUI();
  }

  function setupStage(stageNum) {
    state.stage = stageNum;
    state.cfg = getStageConfig(stageNum);
    state.stepsInStage = 0;
    state.lastFoot = null;
    state.expectedFoot = null;
    state.runnerX = 0;
    state.runnerVisualX = 0;
    state.stumbleTimer = 0;
    state.guardTimer = stageNum > 1 ? 0.16 : 0;
    state.lastBeepAt = 0;
    state.phase = 'ready';

    if (state.mode === 'onesec') {
      state.timeLimit = 1.00;
      state.timeLeft = 1.00;
      startCue.textContent = '첫 발을 밟는 순간 1.00초 시작! (왼·오 번갈아)';
    } else {
      state.timeLimit = state.cfg.timeLimit;
      state.timeLeft = state.cfg.timeLimit;
      startCue.textContent = stageNum === 1
        ? '첫 발을 밟아 시작! (왼발·오른발 번갈아 연타)'
        : state.cfg.label + ' · ' + state.timeLimit.toFixed(2) + '초!';
    }
    startCue.hidden = false;
    updateExpectedButtons();
    updateLiveHud();
  }

  function handleFootPress(foot) {
    audio.ensureContext();

    // Brief visual press feedback
    const btnEl = foot === 'L' ? btnLeft : btnRight;
    btnEl.classList.add('pressed');
    setTimeout(function () { btnEl.classList.remove('pressed'); }, 80);

    if (state.phase === 'title') {
      return;
    }
    if (state.phase === 'gameover' || state.phase === 'stageClear') {
      return;
    }
    if (state.guardTimer > 0) {
      return;
    }
    if (state.stumbleTimer > 0) {
      // Extra taps while tripped slightly wobble
      state.shake = Math.max(state.shake, 4);
      return;
    }

    const now = performance.now();

    if (state.phase === 'ready') {
      state.phase = 'running';
      startCue.hidden = true;
      state.lastBeepAt = now;
      audio.signalBeep(0.3);
    }

    // Same-foot double tap -> STUMBLE!
    if (state.lastFoot === foot) {
      state.stumbles += 1;
      state.combo = 0;
      state.stumbleTimer = 0.24;
      state.shake = 10;
      btnEl.classList.add('stumble');
      setTimeout(function () { btnEl.classList.remove('stumble'); }, 220);
      audio.stumble();
      spawnPopup('발 꼬임! ㅋ', '#ff5d56', undefined, 0.36);
      spawnParticles(runnerScreenX(), runnerScreenY() + 18, '#ff5d56', 8, 120);
      updateLiveHud();
      return;
    }

    // Good alternating foot step!
    state.lastFoot = foot;
    state.expectedFoot = foot === 'L' ? 'R' : 'L';
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    state.totalSteps += 1;
    state.stepsInStage += 1;
    state.runnerPose = foot === 'L' ? 0 : 1;
    state.runnerBob = 1.0;

    // Record tap timestamp for TPS
    state.tapTimes.push(now);
    const cutoff = now - 1000;
    while (state.tapTimes.length > 0 && state.tapTimes[0] < cutoff) {
      state.tapTimes.shift();
    }
    const curTps = state.tapTimes.length;
    if (curTps > state.peakTps) state.peakTps = curTps;
    liveTpsEl.textContent = curTps.toFixed(1);
    tempoFill.style.height = Math.min(100, (curTps / 16) * 100) + '%';

    audio.step(foot, state.combo);
    state.shake = Math.max(state.shake, Math.min(4.5, 1.5 + state.combo * 0.12));

    // Advance runner
    const comboBoost = 1 + Math.min(0.45, state.combo * 0.025);
    if (state.mode === 'onesec') {
      const strideMeters = 0.72 * comboBoost;
      state.distance += strideMeters;
      state.runnerX = (state.distance % 14) / 14;
      // Keep visual nicely on the track for 1-sec sprint
      if (state.distance < 10) {
        state.runnerX = Math.min(0.86, state.distance / 11);
      } else {
        state.runnerX = 0.62 + Math.sin(state.totalSteps * 0.5) * 0.06;
      }
      if (state.combo === 8) spawnPopup('광속 돌입!', '#00e676');
      else if (state.combo === 16) spawnPopup('치타 빙의!!', '#ffc82c');
      else if (state.combo % 10 === 0) spawnPopup('초광속 ×' + state.combo, '#6ff7b0');
    } else {
      state.runnerX = Math.min(1, state.stepsInStage / state.cfg.targetSteps);
      if (state.combo === 6) spawnPopup('좋았어!', '#00e676');
      else if (state.combo === 12) spawnPopup('광속 질주!', '#ffc82c');
      else if (state.combo === 20) spawnPopup('도로가 탔다!', '#ff9800');
    }

    spawnParticles(
      runnerScreenX() - 16,
      runnerScreenY() + 22,
      state.combo >= 10 ? '#ffe066' : '#e8eef5',
      state.combo >= 10 ? 7 : 4,
      110 + state.combo * 4
    );

    if (state.mode === 'stage' && state.stepsInStage >= state.cfg.targetSteps) {
      completeStage();
    }

    updateExpectedButtons();
    updateLiveHud();
  }

  function completeStage() {
    state.cleared += 1;
    state.phase = 'stageClear';
    state.clearTimer = 0.62;
    state.closeCall = state.timeLeft <= 0.25;
    state.runnerX = 1.05;
    audio.stageClear(state.closeCall);

    spawnPopup(
      state.closeCall ? '세이프! 간신히 통과!' : '통과! +' + state.timeLeft.toFixed(2) + '초',
      state.closeCall ? '#ffc82c' : '#00e676',
      0.52,
      0.34
    );
    spawnParticles(runnerScreenX(), runnerScreenY(), '#00e676', 18, 170);
    updateExpectedButtons();
    updateLiveHud();
  }

  function endRun(reason) {
    state.phase = 'gameover';
    state.failReason = reason;
    startCue.hidden = true;
    triggerFlash();
    state.shake = 14;

    if (reason === 'red') {
      audio.failRed();
      state.cars.forEach(function (c) { c.honk = 1.0; });
      spawnPopup('빨간불! 정지선 적발!', '#ff3e36', 0.5, 0.30);
    } else {
      audio.finishOneSec();
      spawnPopup('1.00초 종료! 찰칵!', '#ffc82c', 0.5, 0.30);
    }

    const summary = {
      mode: state.mode,
      cleared: state.cleared,
      distance: Number(state.distance.toFixed(1)),
      steps: state.totalSteps,
      maxCombo: state.maxCombo,
      stumbles: state.stumbles,
      peakTps: Number(state.peakTps.toFixed(1)),
      lastProgress: state.mode === 'onesec' ? Math.min(0.88, Math.max(0.2, state.distance / 18)) : state.runnerX,
      failReason: reason
    };
    summary.comment = pickComment(summary);
    summary.headline = pickHeadline(summary);
    state.lastSummary = summary;

    const recordRes = storage.recordRun(summary);
    saved = recordRes.data;
    if (recordRes.isNewBest) {
      setTimeout(function () { audio.newBest(); }, 280);
    }

    updateExpectedButtons();
    updateLiveHud();
    updateStaticUI();

    setTimeout(function () {
      showResult(summary, recordRes.isNewBest);
    }, 520);
  }

  function showResult(summary, isNewBest) {
    resModeTag.textContent = summary.mode === 'onesec' ? '1초 극한' : '연속 돌파';
    resNewTag.hidden = !isNewBest;
    resHeadline.textContent = summary.headline;

    if (summary.mode === 'onesec') {
      resStamp.textContent = summary.distance >= 12 ? '광속' : '완료';
      resStamp.classList.add('pass');
      resMainVal.textContent = summary.distance.toFixed(1);
      resMainUnit.textContent = 'm 주파';
    } else {
      resStamp.textContent = summary.cleared >= 3 ? '통과' : '적발';
      resStamp.classList.toggle('pass', summary.cleared >= 3);
      resMainVal.textContent = String(summary.cleared);
      resMainUnit.textContent = '개 교차로 돌파';
    }

    resComment.textContent = summary.comment;
    resTps.textContent = summary.peakTps.toFixed(1) + '/s';
    resCombo.textContent = summary.maxCombo + '연속';
    resSteps.textContent = summary.steps + '보';
    resStumbles.textContent = summary.stumbles + '회';

    resultOverlay.hidden = false;
  }

  function openCardModal() {
    if (!state.lastSummary) return;
    audio.buttonClick();
    if (!state.lastCardUrl) {
      state.lastCardUrl = card.generateCardDataUrl(state.lastSummary);
    }
    cardPreviewImg.src = state.lastCardUrl;
    cardSaveMsg.textContent = 'SNS 스토리·단톡방 자랑용 고화질 1080×1350 PNG';
    btnShareCard.hidden = !navigator.share;
    cardModal.hidden = false;
  }

  function downloadCard() {
    if (!state.lastCardUrl) return;
    const d = new Date();
    const stamp = d.getFullYear()
      + String(d.getMonth() + 1).padStart(2, '0')
      + String(d.getDate()).padStart(2, '0');
    const filename = '폭주보행자_기록증_' + stamp + '.png';
    card.downloadDataUrl(state.lastCardUrl, filename);
    cardSaveMsg.textContent = '저장 요청 완료: ' + filename;
  }

  async function shareCard() {
    if (!state.lastCardUrl || !navigator.share) return;
    try {
      const res = await fetch(state.lastCardUrl);
      const blob = await res.blob();
      const file = new File([blob], '폭주보행자_기록증.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: '폭주 보행자 기록증',
          text: '횡단보도 초록불 1초 연타 달리기 기록 도전해 보세요!',
          files: [file]
        });
      } else {
        downloadCard();
      }
    } catch (e) {
      // User cancelled share
    }
  }

  // Geometry helpers
  function runnerScreenX() {
    const padL = viewW * 0.14;
    const padR = viewW * 0.14;
    return padL + (viewW - padL - padR) * state.runnerVisualX;
  }

  function runnerScreenY() {
    return viewH * 0.62;
  }

  function resizeCanvas() {
    const rect = canvasFrame.getBoundingClientRect();
    viewW = Math.max(260, Math.floor(rect.width));
    viewH = Math.max(260, Math.floor(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Drawing helpers
  function drawSkyAndBuildings(theme) {
    const horizonY = viewH * 0.34;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, theme.sky);
    skyGrad.addColorStop(1, '#dcebff');
    if (theme.name === '야간') {
      skyGrad.addColorStop(0, '#0e1726');
      skyGrad.addColorStop(1, '#263850');
    } else if (theme.name === '노을') {
      skyGrad.addColorStop(0, '#c84b4b');
      skyGrad.addColorStop(1, '#ffc07a');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, horizonY);

    // Distant silhouette buildings (100% generic, zero logos)
    const bColor = theme.name === '야간' ? '#141e2c' : theme.name === '노을' ? '#4a3548' : '#3a4f66';
    ctx.fillStyle = bColor;
    const count = 9;
    const bw = viewW / count;
    for (let i = 0; i < count; i++) {
      const h = 42 + ((i * 37 + state.stage * 19) % 58);
      ctx.fillRect(i * bw + 2, horizonY - h, bw - 4, h);
      // Warm windows
      ctx.fillStyle = theme.name === '야간' ? '#ffd973' : 'rgba(255,255,255,0.28)';
      const cols = 2;
      const rows = Math.floor(h / 18);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((i + r + c) % 3 === 0) {
            ctx.fillRect(i * bw + 10 + c * (bw * 0.35), horizonY - h + 8 + r * 14, 7, 7);
          }
        }
      }
      ctx.fillStyle = bColor;
    }

    // Horizon guardrail
    ctx.fillStyle = '#d3dce4';
    ctx.fillRect(0, horizonY - 5, viewW, 5);
  }

  function drawRoadAndCrosswalk(theme) {
    const roadTop = viewH * 0.34;
    const roadH = viewH - roadTop;

    // Road asphalt
    ctx.fillStyle = theme.road;
    ctx.fillRect(0, roadTop, viewW, roadH);

    // Subtle distance speed scroll for 1-sec sprint
    const scrollPx = state.mode === 'onesec' ? (state.distance * 42) % 90 : 0;

    // Sidewalks left & right
    const sideW = viewW * 0.12;
    ctx.fillStyle = theme.curb;
    ctx.fillRect(0, roadTop, sideW, roadH);
    ctx.fillRect(viewW - sideW, roadTop, sideW, roadH);

    // Tactile yellow warning strips
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(sideW - 10, roadTop, 9, roadH);
    ctx.fillRect(viewW - sideW + 1, roadTop, 9, roadH);

    // Crosswalk corridor
    const cwTop = viewH * 0.48;
    const cwBot = viewH * 0.84;
    const cwH = cwBot - cwTop;
    const startX = sideW + 10;
    const endX = viewW - sideW - 10;
    const cwW = endX - startX;

    // Zebra stripes along vertical crossing bands
    const stripes = 6;
    const stripeH = cwH / (stripes * 2 - 1);
    ctx.fillStyle = theme.name === '야간' ? '#dde6ee' : '#f4f7fa';
    for (let i = 0; i < stripes; i++) {
      const sy = cwTop + i * stripeH * 2;
      ctx.fillRect(startX + 4 - (scrollPx * 0.25), sy, cwW - 8, stripeH * 1.05);
    }

    // Stop lines for approaching cars
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(startX, cwTop - 16, cwW, 6);
    ctx.fillRect(startX, cwBot + 10, cwW, 6);

    // Yellow center line
    ctx.fillStyle = '#ffc82c';
    const midX = viewW * 0.5;
    ctx.fillRect(midX - 3, roadTop, 6, cwTop - roadTop - 16);
    ctx.fillRect(midX - 3, cwBot + 16, 6, viewH - (cwBot + 16));

    // Finish line accent glow in stage mode
    if (state.mode === 'stage') {
      const flash = Math.sin(performance.now() * 0.012) * 0.5 + 0.5;
      ctx.fillStyle = 'rgba(0, 217, 111, ' + (0.25 + flash * 0.25) + ')';
      ctx.fillRect(endX - 10, cwTop - 4, 16, cwH + 8);
    }

    // Waiting parody cars above stop line
    const carAreaW = cwW;
    state.cars.slice(0, 3).forEach(function (car, idx) {
      const cx = startX + (carAreaW / 3) * (idx + 0.5);
      const rev = state.phase === 'running' && (state.timeLeft / state.timeLimit) < 0.45
        ? Math.sin(performance.now() * 0.05 + idx) * 2.5
        : 0;
      const rushY = state.failReason === 'red' ? 28 : 0;
      const cy = cwTop - 44 + rev + rushY;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(cx - 28, cy - 16, 56, 36, 9);
      ctx.fill();
      ctx.strokeStyle = '#18222d';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Windshield
      ctx.fillStyle = '#25394d';
      ctx.fillRect(cx - 21, cy + 2, 42, 11);

      // Headlights
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(cx - 22, cy + 16, 11, 5);
      ctx.fillRect(cx + 11, cy + 16, 11, 5);

      if (car.honk > 0) {
        ctx.fillStyle = '#ff3e36';
        ctx.font = '900 13px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('빵빵!', cx, cy - 22);
      } else if (car.label) {
        ctx.fillStyle = '#141e28';
        ctx.font = '900 10px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(car.label, cx, cy - 3);
      }
    });
    ctx.textAlign = 'left';
  }

  function drawSignalPole() {
    const px = viewW - viewW * 0.065;
    const py = viewH * 0.14;

    // Pole
    ctx.fillStyle = '#475566';
    ctx.fillRect(px - 4, py + 76, 8, viewH * 0.42);

    // Signal housing
    ctx.fillStyle = '#121820';
    ctx.beginPath();
    ctx.roundRect(px - 22, py, 44, 82, 10);
    ctx.fill();
    ctx.strokeStyle = '#6c7c8e';
    ctx.lineWidth = 2;
    ctx.stroke();

    const ratio = state.timeLimit > 0 ? state.timeLeft / state.timeLimit : 0;
    const isRed = state.phase === 'gameover' && state.failReason === 'red';
    const isBlinking = state.phase === 'ready' || (state.phase === 'running' && ratio < 0.78);
    const blinkHz = state.phase === 'ready' ? 4 : (ratio < 0.34 ? 14 : 7);
    const greenOn = !isRed && (!isBlinking || Math.floor(state.blinkPhase * blinkHz) % 2 === 0);

    // Red circle
    ctx.beginPath();
    ctx.arc(px, py + 22, 13, 0, Math.PI * 2);
    ctx.fillStyle = isRed ? '#ff3e36' : '#3a1a1a';
    ctx.fill();
    if (isRed) {
      ctx.save();
      ctx.shadowColor = '#ff3e36';
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.restore();
    }

    // Green circle (always unmistakably green even in off-blink frame)
    ctx.beginPath();
    ctx.arc(px, py + 58, 13, 0, Math.PI * 2);
    ctx.fillStyle = isRed ? '#143323' : (greenOn ? '#00e676' : '#0f6a3c');
    ctx.fill();
    if (!isRed && greenOn) {
      ctx.save();
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.restore();
    }
    if (!isRed) {
      // Running stick icon inside green light
      ctx.strokeStyle = greenOn ? '#062113' : '#00d96f';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py + 53);
      ctx.lineTo(px + 2, py + 60);
      ctx.moveTo(px + 2, py + 60);
      ctx.lineTo(px - 4, py + 65);
      ctx.moveTo(px + 2, py + 60);
      ctx.lineTo(px + 7, py + 64);
      ctx.stroke();
    }
  }

  function drawRunner() {
    const x = runnerScreenX();
    const y = runnerScreenY();
    const bob = state.phase === 'running' ? Math.sin(state.runnerBob * Math.PI) * 9 : Math.sin(performance.now() * 0.008) * 3;
    const isStumble = state.stumbleTimer > 0;
    const isRed = state.phase === 'gameover' && state.failReason === 'red';
    const lean = isStumble ? -0.22 : isRed ? 0.08 : (state.phase === 'running' ? 0.22 + Math.min(0.14, state.combo * 0.01) : 0.05);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y + 36, 26 - bob * 0.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Speed trail lines at high combo
    if (state.phase === 'running' && state.combo >= 6) {
      ctx.strokeStyle = 'rgba(255, 224, 92, 0.6)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const ly = y - 34 + i * 16;
        ctx.beginPath();
        ctx.moveTo(x - 26 - i * 8, ly);
        ctx.lineTo(x - 62 - i * 10, ly);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.translate(x, y - bob);
    ctx.rotate(lean);

    // Legs alternating
    const stride = state.runnerPose === 0 ? 1 : -1;
    ctx.strokeStyle = '#18222d';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-20 * stride, 28);
    ctx.moveTo(6, 4);
    ctx.lineTo(20 * stride, 26);
    ctx.stroke();

    // Sneakers
    ctx.fillStyle = '#00e676';
    ctx.beginPath();
    ctx.ellipse(-21 * stride, 30, 10, 5.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(21 * stride, 28, 10, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.fillStyle = isStumble ? '#ff5d56' : '#ff9800';
    ctx.beginPath();
    ctx.roundRect(-13, -30, 26, 36, 9);
    ctx.fill();
    ctx.strokeStyle = '#121820';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Arms
    ctx.strokeStyle = '#ffdcb8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(8, -18);
    ctx.lineTo(24 * stride, -6 - stride * 8);
    ctx.moveTo(-8, -18);
    ctx.lineTo(-24 * stride, -6 + stride * 8);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffdcb8';
    ctx.beginPath();
    ctx.arc(2, -46, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#121820';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hair & headband
    ctx.fillStyle = '#18222d';
    ctx.beginPath();
    ctx.arc(1, -50, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3e36';
    ctx.fillRect(-13, -53, 30, 5);

    // Eyes
    if (isStumble) {
      ctx.strokeStyle = '#111820';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-3, -47); ctx.lineTo(3, -41);
      ctx.moveTo(3, -47); ctx.lineTo(-3, -41);
      ctx.moveTo(6, -47); ctx.lineTo(12, -41);
      ctx.moveTo(12, -47); ctx.lineTo(6, -41);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#111820';
      ctx.beginPath();
      ctx.arc(8, -44, 2.5, 0, Math.PI * 2);
      ctx.arc(0, -44, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweat drop when urgency is high
    if (state.phase === 'running' && (state.timeLeft / state.timeLimit) < 0.55) {
      ctx.fillStyle = '#53c8ff';
      ctx.beginPath();
      ctx.ellipse(-14, -52, 3.5, 6, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawParticlesAndPopups() {
    state.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.save();
    ctx.textAlign = 'center';
    state.popups.forEach(function (pop) {
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = alpha;
      const px = pop.x * viewW;
      const py = pop.y * viewH;
      ctx.font = '900 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      ctx.strokeStyle = '#0d131a';
      ctx.lineWidth = 5;
      ctx.strokeText(pop.text, px, py);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py);
    });
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function tick(now) {
    const rawDt = Math.max(0.001, (now - lastFrame) / 1000);
    const dt = Math.min(0.05, rawDt);
    const clockDt = Math.min(2.0, rawDt);
    lastFrame = now;

    state.blinkPhase += clockDt;
    state.runnerVisualX += (state.runnerX - state.runnerVisualX) * Math.min(1, clockDt * 18);
    if (state.runnerBob > 0) state.runnerBob = Math.max(0, state.runnerBob - dt * 7);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 32);
    if (state.guardTimer > 0) state.guardTimer = Math.max(0, state.guardTimer - clockDt);
    if (state.stumbleTimer > 0) state.stumbleTimer = Math.max(0, state.stumbleTimer - clockDt);

    state.cars.forEach(function (c) {
      if (c.honk > 0) c.honk = Math.max(0, c.honk - dt * 1.4);
    });

    // TPS live meter decay
    const cutoff = now - 1000;
    while (state.tapTimes.length > 0 && state.tapTimes[0] < cutoff) {
      state.tapTimes.shift();
    }
    const curTps = state.tapTimes.length;
    liveTpsEl.textContent = curTps.toFixed(1);
    tempoFill.style.height = Math.min(100, (curTps / 16) * 100) + '%';

    // Countdown during active run uses true wall-clock elapsed time
    if (state.phase === 'running') {
      state.timeLeft -= clockDt;
      const ratio = state.timeLimit > 0 ? state.timeLeft / state.timeLimit : 0;
      const beepInterval = ratio < 0.34 ? 105 : ratio < 0.68 ? 165 : 260;
      if (now - state.lastBeepAt >= beepInterval && state.timeLeft > 0) {
        state.lastBeepAt = now;
        audio.signalBeep(1 - Math.max(0, ratio));
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        endRun(state.mode === 'onesec' ? 'onesec_done' : 'red');
      }
      updateLiveHud();
    } else if (state.phase === 'stageClear') {
      state.clearTimer -= clockDt;
      if (state.clearTimer <= 0) {
        setupStage(state.stage + 1);
      }
    }

    // Update particles & popups
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y -= dt * 0.09;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    // Render
    ctx.save();
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }
    const theme = state.cfg.theme;
    drawSkyAndBuildings(theme);
    drawRoadAndCrosswalk(theme);
    drawSignalPole();
    drawRunner();
    drawParticlesAndPopups();
    ctx.restore();

    rafId = requestAnimationFrame(tick);
  }

  // Event wiring
  function bindFootButton(el, foot) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      handleFootPress(foot);
    });
  }
  bindFootButton(btnLeft, 'L');
  bindFootButton(btnRight, 'R');

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft' || k === 'z' || k === 'j') {
      if (state.phase === 'ready' || state.phase === 'running') {
        e.preventDefault();
        handleFootPress('L');
      }
    } else if (k === 'd' || k === 'arrowright' || k === 'x' || k === 'l') {
      if (state.phase === 'ready' || state.phase === 'running') {
        e.preventDefault();
        handleFootPress('R');
      }
    } else if ((k === 'enter' || k === ' ') && cardModal.hidden) {
      if (state.phase === 'title') {
        e.preventDefault();
        startNewRun();
      } else if (state.phase === 'gameover' && !resultOverlay.hidden) {
        e.preventDefault();
        startNewRun();
      }
    } else if (k === 'escape' && !cardModal.hidden) {
      cardModal.hidden = true;
    }
  });

  modeStageBtn.addEventListener('click', function () {
    audio.buttonClick();
    state.mode = 'stage';
    saved.mode = 'stage';
    storage.save(saved);
    updateStaticUI();
  });

  modeOneSecBtn.addEventListener('click', function () {
    audio.buttonClick();
    state.mode = 'onesec';
    saved.mode = 'onesec';
    storage.save(saved);
    updateStaticUI();
  });

  btnMute.addEventListener('click', function () {
    const next = !audio.isMuted();
    audio.setMuted(next);
    saved.muted = next;
    storage.save(saved);
    updateStaticUI();
    if (!next) audio.buttonClick();
  });

  btnStart.addEventListener('click', startNewRun);
  btnRetry.addEventListener('click', startNewRun);
  btnShowCard.addEventListener('click', openCardModal);
  btnCloseModal.addEventListener('click', function () { cardModal.hidden = true; });
  btnDownloadCard.addEventListener('click', downloadCard);
  btnShareCard.addEventListener('click', shareCard);

  cardModal.addEventListener('click', function (e) {
    if (e.target === cardModal) cardModal.hidden = true;
  });

  btnBackTitle.addEventListener('click', function () {
    audio.buttonClick();
    state.phase = 'title';
    liveHud.hidden = true;
    startCue.hidden = true;
    resultOverlay.hidden = true;
    startOverlay.hidden = false;
    updateExpectedButtons();
    updateStaticUI();
  });

  window.addEventListener('resize', resizeCanvas);

  // Boot
  initCars();
  resizeCanvas();
  updateStaticUI();
  updateExpectedButtons();
  lastFrame = performance.now();
  rafId = requestAnimationFrame(tick);
})();
