/**
 * 버스 하차벨 타이밍 챌린지 (777번 초록달빛버스)
 * 100% 오리지널 순수 바닐라 JS (외부 네트워크 요청 0건)
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'bus_stop_bell_records_v1';
  const TOTAL_STOPS = 5;
  const SCENE_W = 720;
  const SCENE_H = 440;

  // 100% 창작 정류장 이름 (실존 상호/브랜드/유명인 없음)
  const STOPS_POOL = [
    '떡볶이 골목',
    '잠꾸러기 사거리',
    '고양이 횡단보도',
    '비둘기 분수대',
    '느린우체통 앞',
    '동네오락실 입구',
    '붕어빵 로터리',
    '야근탈출 언덕',
    '새벽빨래방 앞',
    '하품공원 정문',
    '민트초코 삼거리',
    '만두찜기 골목',
    '달빛육교 아래',
    '구름도서관 앞',
    '아침토스트 정류장',
  ];

  // 훼이크 방송 멘트 (이때 누르면 실수!)
  const FAKE_ANNOUNCEMENTS = [
    '안전한 탑승을 위해 손잡이를 잡아주세요.',
    '승차 시 카드를 단말기에 꼭 태그해 주세요.',
    '노약자석은 배려가 필요한 분께 양보합시다.',
    '운행 중에는 창밖으로 손을 내밀지 마세요.',
    '분실물 문의는 초록달빛 차고지로 연락하세요.',
  ];

  // 창작 라이벌 승객 (라운드 1 -> 5 순으로 긴장감 상승)
  const RIVALS = [
    { name: '무념무상 박대리', baseNormal: 380, baseRush: 310, color: '#3b82f6', hair: '#1e293b', accessory: 'tie' },
    { name: '이어폰 쓴 고딩', baseNormal: 335, baseRush: 270, color: '#8b5cf6', hair: '#312e81', accessory: 'phones' },
    { name: '장바구니 김여사', baseNormal: 295, baseRush: 235, color: '#ec4899', hair: '#451a03', accessory: 'perm' },
    { name: '스톱워치 아재', baseNormal: 255, baseRush: 205, color: '#f97316', hair: '#334155', accessory: 'glasses' },
    { name: '전설의 하차 고수', baseNormal: 220, baseRush: 180, color: '#eab308', hair: '#cbd5e1', accessory: 'crown' },
  ];

  // DOM 참조
  const el = {
    ledScreen: document.getElementById('ledScreen'),
    ledTag: document.getElementById('ledTag'),
    ledScore: document.getElementById('ledScore'),
    ledMain: document.getElementById('ledMain'),
    stopProgress: document.getElementById('stopProgress'),
    muteBtn: document.getElementById('muteBtn'),
    muteIcon: document.getElementById('muteIcon'),
    sceneCanvas: document.getElementById('sceneCanvas'),
    announceBubble: document.getElementById('announceBubble'),
    announceText: document.getElementById('announceText'),
    judgeOverlay: document.getElementById('judgeOverlay'),
    judgeBadge: document.getElementById('judgeBadge'),
    judgeDiff: document.getElementById('judgeDiff'),
    judgeSub: document.getElementById('judgeSub'),
    startOverlay: document.getElementById('startOverlay'),
    startBtn: document.getElementById('startBtn'),
    startBestScore: document.getElementById('startBestScore'),
    startBestAvg: document.getElementById('startBestAvg'),
    startPlays: document.getElementById('startPlays'),
    resultOverlay: document.getElementById('resultOverlay'),
    resultRank: document.getElementById('resultRank'),
    resultKicker: document.getElementById('resultKicker'),
    resultTitle: document.getElementById('resultTitle'),
    resultQuip: document.getElementById('resultQuip'),
    newBestBanner: document.getElementById('newBestBanner'),
    resScore: document.getElementById('resScore'),
    resAvg: document.getElementById('resAvg'),
    resFastest: document.getElementById('resFastest'),
    resGolden: document.getElementById('resGolden'),
    resRoundList: document.getElementById('resRoundList'),
    nicknameInput: document.getElementById('nicknameInput'),
    downloadCertBtn: document.getElementById('downloadCertBtn'),
    certPreviewWrap: document.getElementById('certPreviewWrap'),
    certPreviewImg: document.getElementById('certPreviewImg'),
    retryBtn: document.getElementById('retryBtn'),
    homeBtn: document.getElementById('homeBtn'),
    rivalLabel: document.getElementById('rivalLabel'),
    timerPill: document.getElementById('timerPill'),
    liveTimer: document.getElementById('liveTimer'),
    comboLabel: document.getElementById('comboLabel'),
    stopBellBtn: document.getElementById('stopBellBtn'),
    bellRingFx: document.getElementById('bellRingFx'),
    dockStatus: document.getElementById('dockStatus'),
    certCanvas: document.getElementById('certCanvas'),
    app: document.getElementById('app'),
  };

  const ctx = el.sceneCanvas.getContext('2d');
  const audio = new window.BusAudio();

  // 상태 머신
  const state = {
    phase: 'title', // title | riding | fakeout | go | judge | result
    mode: 'normal', // normal | rush
    roundIdx: 0,
    score: 0,
    combo: 0,
    goldenCount: 0,
    selectedStops: [],
    rounds: [],
    currentRival: RIVALS[0],
    currentRivalMs: 320,
    goStartAt: 0,
    bellLockedUntil: 0,
    roundEnded: false,
    timers: [],
    lastSummary: null,
    // 씬 애니메이션 상태
    scrollX: 0,
    busBounce: 0,
    rivalReach: 0,      // 0 ~ 1 (손 뻗기)
    rivalMood: 'idle',  // idle | alert | win | lose | laugh
    flashAlpha: 0,
    sparks: [],
    timeOfDay: 0,       // 0 낮 -> 4 노을/밤
  };

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) throw new Error('empty');
      const d = JSON.parse(raw);
      return {
        bestScore: Number(d.bestScore) || 0,
        bestAvgMs: typeof d.bestAvgMs === 'number' ? d.bestAvgMs : null,
        fastestMs: typeof d.fastestMs === 'number' ? d.fastestMs : null,
        totalPlays: Number(d.totalPlays) || 0,
        nickname: typeof d.nickname === 'string' ? d.nickname.slice(0, 10) : '',
      };
    } catch (_) {
      return { bestScore: 0, bestAvgMs: null, fastestMs: null, totalPlays: 0, nickname: '' };
    }
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  function syncMuteUI() {
    el.muteBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    el.muteIcon.textContent = audio.muted ? '🔇' : '🔊';
  }

  function refreshStartStats() {
    const rec = loadRecords();
    el.startBestScore.textContent = rec.bestScore > 0 ? `${rec.bestScore.toLocaleString()}점` : '-';
    el.startBestAvg.textContent = rec.bestAvgMs !== null ? `${rec.bestAvgMs}ms` : '-';
    el.startPlays.textContent = `${rec.totalPlays}회`;
    if (rec.nickname && !el.nicknameInput.value) {
      el.nicknameInput.value = rec.nickname;
    }
  }

  function clearTimers() {
    state.timers.forEach((id) => clearTimeout(id));
    state.timers = [];
  }

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      state.timers = state.timers.filter((t) => t !== id);
      fn();
    }, ms);
    state.timers.push(id);
    return id;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function updateProgressDots() {
    const dots = el.stopProgress.querySelectorAll('.stop-dot');
    dots.forEach((dot, idx) => {
      dot.className = 'stop-dot';
      if (state.rounds[idx]) {
        const t = state.rounds[idx].tier;
        if (t === 'golden') dot.classList.add('golden');
        else if (t === 'fail') dot.classList.add('fail');
        else dot.classList.add('win');
      } else if (state.phase !== 'title' && state.phase !== 'result' && idx === state.roundIdx) {
        dot.classList.add('active');
      }
    });
  }

  function setLed(tag, main, variant) {
    el.ledTag.textContent = tag;
    el.ledMain.textContent = main;
    el.ledScore.textContent = `${state.score.toLocaleString()} 점`;
    el.ledScreen.classList.remove('state-go', 'state-fake');
    if (variant) el.ledScreen.classList.add(`state-${variant}`);
  }

  function triggerBellFx() {
    el.bellRingFx.classList.remove('boom');
    void el.bellRingFx.offsetWidth;
    el.bellRingFx.classList.add('boom');
    el.stopBellBtn.classList.add('pressed', 'lit');
    setTimeout(() => el.stopBellBtn.classList.remove('pressed'), 120);
  }

  function spawnSparks(count, color) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.4 + Math.random() * 5.2;
      state.sparks.push({
        x: 360 + (Math.random() - 0.5) * 80,
        y: 230 + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 4 + Math.random() * 6,
        alpha: 1,
        color: color || (i % 2 === 0 ? '#facc15' : '#fef08a'),
      });
    }
  }

  function shakeScreen() {
    el.app.classList.remove('shake');
    void el.app.offsetWidth;
    el.app.classList.add('shake');
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  function startGame() {
    clearTimers();
    audio.unlock();
    audio.playClick();
    audio.startEngine();

    state.phase = 'riding';
    state.roundIdx = 0;
    state.score = 0;
    state.combo = 0;
    state.goldenCount = 0;
    state.rounds = [];
    state.selectedStops = shuffle(STOPS_POOL).slice(0, TOTAL_STOPS);
    state.lastSummary = null;
    state.sparks = [];

    el.startOverlay.classList.add('hidden');
    el.resultOverlay.classList.add('hidden');
    el.judgeOverlay.classList.add('hidden');
    el.certPreviewWrap.classList.add('hidden');
    el.comboLabel.textContent = '0';
    el.liveTimer.textContent = '0.000s';
    el.timerPill.classList.remove('running');

    beginRound();
  }

  function goHome() {
    clearTimers();
    audio.stopEngine();
    audio.playClick();
    state.phase = 'title';
    state.rivalMood = 'idle';
    state.rivalReach = 0;
    el.resultOverlay.classList.add('hidden');
    el.judgeOverlay.classList.add('hidden');
    el.announceBubble.classList.add('hidden');
    el.startOverlay.classList.remove('hidden');
    el.stopBellBtn.disabled = true;
    el.stopBellBtn.classList.remove('lit', 'ready-go');
    el.rivalLabel.textContent = '대기 중';
    el.dockStatus.textContent = '출발하기를 눌러 777번 버스에 탑승하세요.';
    setLed('탑승 대기', '버스 하차벨 타이밍 챌린지', null);
    updateProgressDots();
    refreshStartStats();
  }

  function beginRound() {
    clearTimers();
    const idx = state.roundIdx;
    const stopName = state.selectedStops[idx];
    const rival = RIVALS[idx];
    const jitter = Math.floor((Math.random() - 0.5) * 44);
    const rivalMs = Math.max(155, (state.mode === 'rush' ? rival.baseRush : rival.baseNormal) + jitter);

    state.phase = 'riding';
    state.currentRival = rival;
    state.currentRivalMs = rivalMs;
    state.roundEnded = false;
    state.rivalReach = 0;
    state.rivalMood = 'idle';
    state.timeOfDay = idx;
    state.bellLockedUntil = performance.now() + 260;

    el.stopBellBtn.disabled = false;
    el.stopBellBtn.classList.remove('lit', 'ready-go');
    el.judgeOverlay.classList.add('hidden');
    el.announceBubble.classList.add('hidden');
    el.announceBubble.classList.remove('real', 'fake');
    el.timerPill.classList.remove('running');
    el.liveTimer.textContent = '0.000s';
    el.rivalLabel.textContent = rival.name;
    el.dockStatus.textContent = `다음 정류장: ${stopName} · 방송 소리 기다리세요!`;

    setLed(`정거장 ${idx + 1}/${TOTAL_STOPS}`, `주행 중... (${stopName} 방향)`, null);
    updateProgressDots();

    // 훼이크 방송 여부 (2정거장 이후부터 확률 등장, 막차 러시는 더 자주)
    const fakeChance = idx === 0 ? 0 : (state.mode === 'rush' ? 0.65 : 0.42);
    const hasFake = Math.random() < fakeChance;

    const firstDelay = 1350 + Math.random() * 1450;

    if (hasFake) {
      schedule(() => triggerFakeAnnouncement(stopName), firstDelay);
    } else {
      schedule(() => triggerRealAnnouncement(stopName), firstDelay);
    }
  }

  function triggerFakeAnnouncement(stopName) {
    if (state.phase !== 'riding') return;
    state.phase = 'fakeout';
    const fakeText = FAKE_ANNOUNCEMENTS[Math.floor(Math.random() * FAKE_ANNOUNCEMENTS.length)];

    audio.playFakeChime();
    el.announceText.textContent = fakeText;
    el.announceBubble.className = 'announce-bubble fake';
    el.dockStatus.textContent = '잠깐! 이건 일반 안내 방송입니다. 누르지 마세요!';
    setLed('일반 안내 (훼이크!)', '누르지 말고 대기하세요', 'fake');

    const waitMs = 1750 + Math.random() * 900;
    schedule(() => {
      if (state.phase !== 'fakeout') return;
      state.phase = 'riding';
      el.announceBubble.classList.add('hidden');
      setLed(`정거장 ${state.roundIdx + 1}/${TOTAL_STOPS}`, `곧 도착... (${stopName})`, null);
      el.dockStatus.textContent = '잘 참았어요! 이제 진짜 방송이 옵니다!';

      const realDelay = 650 + Math.random() * 1200;
      schedule(() => triggerRealAnnouncement(stopName), realDelay);
    }, waitMs);
  }

  function triggerRealAnnouncement(stopName) {
    if (state.phase !== 'riding') return;
    state.phase = 'go';
    state.goStartAt = performance.now();
    state.rivalMood = 'alert';
    state.flashAlpha = 0.35;

    audio.playAnnounceChime();
    el.announceText.textContent = `딩동! 이번 정류장은 「${stopName}」! 지금 누르세요!`;
    el.announceBubble.className = 'announce-bubble real';
    el.stopBellBtn.classList.add('ready-go');
    el.timerPill.classList.add('running');
    el.dockStatus.textContent = '지금! 라이벌보다 0.1초 먼저 누르세요!';
    setLed('하차 방송 시작!', `이번 정류장: ${stopName}`, 'go');

    // 일정 시간 동안 안 누르면 지나침 처리 (1250ms)
    schedule(() => {
      if (state.phase === 'go' && !state.roundEnded) {
        finishRound({
          playerMs: null,
          reason: 'missed',
        });
      }
    }, 1250);
  }

  function handleBellPress() {
    if (state.phase === 'title' || state.phase === 'result' || state.phase === 'judge') return;
    if (performance.now() < state.bellLockedUntil) return;
    if (state.roundEnded) return;

    audio.unlock();

    if (state.phase === 'riding' || state.phase === 'fakeout') {
      // 부정 출발 / 훼이크 낚임
      const wasFake = state.phase === 'fakeout';
      audio.playFoul();
      triggerBellFx();
      shakeScreen();
      vibrate([80, 40, 80]);
      state.rivalMood = 'laugh';
      finishRound({
        playerMs: null,
        reason: wasFake ? 'fake_trap' : 'early',
      });
      return;
    }

    if (state.phase === 'go') {
      const playerMs = Math.max(1, Math.round(performance.now() - state.goStartAt));
      el.liveTimer.textContent = `${(playerMs / 1000).toFixed(3)}s`;
      vibrate(35);
      finishRound({
        playerMs,
        reason: 'pressed',
      });
    }
  }

  function finishRound({ playerMs, reason }) {
    if (state.roundEnded) return;
    state.roundEnded = true;
    clearTimers();
    state.phase = 'judge';

    el.stopBellBtn.disabled = true;
    el.stopBellBtn.classList.remove('ready-go');
    el.timerPill.classList.remove('running');
    el.announceBubble.classList.add('hidden');

    const rivalMs = state.currentRivalMs;
    const stopName = state.selectedStops[state.roundIdx];
    const mult = state.mode === 'rush' ? 1.3 : 1;

    let tier = 'fail';
    let badgeText = '실패!';
    let shortLabel = '실패';
    let diffText = '';
    let subText = '';
    let basePts = 0;
    let leadMs = null;

    if (reason === 'early') {
      badgeText = '부정 출발!';
      shortLabel = '성급함';
      diffText = '방송 전에 눌러버렸어요 (+0점)';
      subText = `${state.currentRival.name} 웃음 참는 중`;
      state.combo = 0;
    } else if (reason === 'fake_trap') {
      badgeText = '훼이크 낚임!';
      shortLabel = '낚임';
      diffText = '안전 안내 방송에 벨을 눌렀어요 (+0점)';
      subText = '다음엔 「딩동!」 소리를 확인하세요';
      state.combo = 0;
    } else if (reason === 'missed') {
      audio.playRivalWin();
      shakeScreen();
      state.rivalMood = 'win';
      state.rivalReach = 1;
      badgeText = '지나쳤다!';
      shortLabel = '놓침';
      diffText = `${state.currentRival.name}가 여유롭게 먼저 하차`;
      subText = `내 기록 없음 · 라이벌 ${rivalMs}ms`;
      state.combo = 0;
    } else {
      leadMs = rivalMs - playerMs;
      if (leadMs >= 70 && leadMs <= 150) {
        // 목표: 0.1초(100ms) 먼저 정확히!
        tier = 'golden';
        badgeText = '황금 0.1초!';
        shortLabel = '황금★';
        basePts = 400;
        state.goldenCount += 1;
        state.combo += 1;
        state.rivalMood = 'lose';
        audio.playGolden();
        triggerBellFx();
        spawnSparks(28, '#facc15');
        diffText = `완벽! 상대보다 +${leadMs}ms 먼저 적중 (+${Math.round(basePts * mult)}점)`;
      } else if (leadMs > 150) {
        tier = 'fast';
        badgeText = '초광속 선빵!';
        shortLabel = '선빵';
        basePts = 310;
        state.combo += 1;
        state.rivalMood = 'lose';
        audio.playStopBell();
        triggerBellFx();
        spawnSparks(18, '#4ade80');
        diffText = `상대보다 +${leadMs}ms 빠르게 제압 (+${Math.round(basePts * mult)}점)`;
      } else if (leadMs >= 1) {
        tier = 'win';
        badgeText = '아슬아슬 승!';
        shortLabel = '승리';
        basePts = 240;
        state.combo += 1;
        state.rivalMood = 'lose';
        audio.playStopBell();
        triggerBellFx();
        spawnSparks(12, '#38bdf8');
        diffText = `상대보다 +${leadMs}ms 앞서 눌렀어요 (+${Math.round(basePts * mult)}점)`;
      } else {
        tier = 'fail';
        badgeText = '아쉽다!';
        shortLabel = '패배';
        basePts = leadMs >= -90 ? 80 : 30;
        state.combo = 0;
        state.rivalMood = 'win';
        state.rivalReach = 1;
        audio.playRivalWin();
        shakeScreen();
        diffText = `상대가 ${Math.abs(leadMs)}ms 빨랐어요 (+${Math.round(basePts * mult)}점)`;
      }
      subText = `내 기록 ${playerMs}ms · 라이벌 ${rivalMs}ms`;
    }

    const comboBonus = state.combo >= 2 ? (state.combo - 1) * 40 : 0;
    const roundPts = Math.round((basePts + comboBonus) * mult);
    state.score += roundPts;

    state.rounds.push({
      stop: stopName,
      rivalName: state.currentRival.name,
      playerMs,
      rivalMs,
      leadMs,
      tier,
      shortLabel,
      points: roundPts,
    });

    el.comboLabel.textContent = `${state.combo}`;
    el.judgeBadge.className = `judge-badge ${tier}`;
    el.judgeBadge.textContent = badgeText;
    el.judgeDiff.textContent = comboBonus > 0 ? `${diffText} · 콤보 +${comboBonus}` : diffText;
    el.judgeSub.textContent = subText;
    el.judgeOverlay.classList.remove('hidden');

    setLed(
      `정거장 ${state.roundIdx + 1}/${TOTAL_STOPS}`,
      `${stopName}: ${badgeText}`,
      tier === 'golden' || tier === 'fast' ? null : 'fake'
    );
    el.dockStatus.textContent = state.roundIdx + 1 < TOTAL_STOPS
      ? '다음 정류장으로 출발합니다...'
      : '종점 도착! 하차벨 장인 인증서를 발급합니다.';
    updateProgressDots();

    schedule(() => {
      if (state.roundIdx + 1 < TOTAL_STOPS) {
        state.roundIdx += 1;
        beginRound();
      } else {
        showResults();
      }
    }, 1650);
  }

  function evaluateGrade(avgMs, goldenCount, totalScore) {
    if (avgMs !== null && avgMs <= 195 && goldenCount >= 2) {
      return { rank: 'S+', title: '초광속 하차 전설', quip: '옆자리 승객이 벨 보기도 전에 이미 카드 찍고 내리셨습니다.' };
    }
    if (goldenCount >= 2 || (avgMs !== null && avgMs <= 245)) {
      return { rank: 'S', title: '황금 0.1초 장인', quip: '안내 방송 첫 음절과 동시에 손가락이 발사되는 수준입니다.' };
    }
    if (totalScore >= 1200 || (avgMs !== null && avgMs <= 300)) {
      return { rank: 'A', title: '동네 벨지배자', quip: '출근길 버스에서 눈치싸움 패배를 모르는 실력자!' };
    }
    if (totalScore >= 700) {
      return { rank: 'B', title: '눈치빠른 승객', quip: '웬만해선 안 지나치지만 방심하면 아재한테 뺏깁니다.' };
    }
    if (totalScore >= 280) {
      return { rank: 'C', title: '느긋한 창가석', quip: '풍경 감상하다가 한 정거장 더 가는 낭만파입니다.' };
    }
    return { rank: 'D', title: '종점행 단골손님', quip: '괜찮아요, 차고지 구경도 은근히 재밌습니다.' };
  }

  function showResults() {
    clearTimers();
    audio.stopEngine();
    state.phase = 'result';
    el.judgeOverlay.classList.add('hidden');
    el.announceBubble.classList.add('hidden');
    el.stopBellBtn.disabled = true;
    el.stopBellBtn.classList.remove('lit', 'ready-go');

    const validTimes = state.rounds.map((r) => r.playerMs).filter((v) => typeof v === 'number');
    const avgMs = validTimes.length ? Math.round(validTimes.reduce((a, b) => a + b, 0) / validTimes.length) : null;
    const fastestMs = validTimes.length ? Math.min(...validTimes) : null;
    const leads = state.rounds.map((r) => r.leadMs).filter((v) => typeof v === 'number');
    const bestLeadMs = leads.length ? Math.max(...leads) : null;

    const grade = evaluateGrade(avgMs, state.goldenCount, state.score);
    audio.playFinish(grade.rank === 'S+' || grade.rank === 'S');

    // localStorage 기록 갱신
    const prev = loadRecords();
    const isNewBest = state.score > prev.bestScore;
    const nextRec = {
      bestScore: Math.max(prev.bestScore, state.score),
      bestAvgMs: avgMs === null ? prev.bestAvgMs : (prev.bestAvgMs === null ? avgMs : Math.min(prev.bestAvgMs, avgMs)),
      fastestMs: fastestMs === null ? prev.fastestMs : (prev.fastestMs === null ? fastestMs : Math.min(prev.fastestMs, fastestMs)),
      totalPlays: prev.totalPlays + 1,
      nickname: (el.nicknameInput.value || prev.nickname || '').trim().slice(0, 10),
    };
    saveRecords(nextRec);

    const summary = {
      mode: state.mode,
      totalScore: state.score,
      avgMs,
      fastestMs,
      bestLeadMs,
      goldenCount: state.goldenCount,
      rank: grade.rank,
      rankTitle: grade.title,
      quip: grade.quip,
      rounds: state.rounds.slice(),
      nickname: nextRec.nickname || '무명 승객',
      dateStr: new Date().toLocaleDateString('ko-KR'),
    };
    state.lastSummary = summary;

    // UI 반영
    el.resultRank.textContent = grade.rank;
    el.resultKicker.textContent = state.mode === 'rush' ? '777번 막차 러시 판정' : '777번 출근길 공식 판정';
    el.resultTitle.textContent = grade.title;
    el.resultQuip.textContent = grade.quip;
    el.newBestBanner.classList.toggle('hidden', !isNewBest);

    el.resScore.textContent = `${state.score.toLocaleString()}점`;
    el.resAvg.textContent = avgMs !== null ? `${avgMs}ms` : '-';
    el.resFastest.textContent = fastestMs !== null ? `${fastestMs}ms` : '-';
    el.resGolden.textContent = `${state.goldenCount} / ${TOTAL_STOPS}`;

    el.resRoundList.innerHTML = '';
    state.rounds.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'round-row';
      const timeTxt = r.playerMs !== null ? `${r.playerMs}ms / ${r.rivalMs}ms` : `실패 / ${r.rivalMs}ms`;
      row.innerHTML = `
        <span class="round-idx">${idx + 1}</span>
        <span class="round-stop"></span>
        <span class="round-times">${timeTxt}</span>
        <span class="round-tag ${r.tier}">${r.shortLabel}</span>
      `;
      row.querySelector('.round-stop').textContent = r.stop;
      el.resRoundList.appendChild(row);
    });

    el.resultOverlay.classList.remove('hidden');
    setLed('운행 종료', `최종 등급 ${grade.rank} · ${grade.title}`, null);
    el.dockStatus.textContent = '1080×1350 하차벨 장인 인증서를 저장해 친구와 기록 대결하세요!';
    refreshStartStats();
  }

  function downloadCertificate() {
    if (!state.lastSummary) return;
    audio.playClick();
    const nick = (el.nicknameInput.value || '').trim().slice(0, 10) || '무명 승객';
    state.lastSummary.nickname = nick;

    const rec = loadRecords();
    rec.nickname = nick === '무명 승객' ? '' : nick;
    saveRecords(rec);

    const canvas = window.BusCert.generateCertificateCanvas(el.certCanvas, state.lastSummary);
    const dataUrl = canvas.toDataURL('image/png');
    el.certPreviewImg.src = dataUrl;
    el.certPreviewWrap.classList.remove('hidden');

    const safeScore = state.lastSummary.totalScore;
    const link = document.createElement('a');
    link.download = `bus-stop-bell-cert-${safeScore}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // ===== 버스 내부 & 창밖 풍경 캔버스 렌더러 =====
  function renderScene(now) {
    const W = SCENE_W;
    const H = SCENE_H;
    const isMoving = state.phase === 'riding' || state.phase === 'fakeout' || state.phase === 'go' || state.phase === 'title';
    const speed = state.phase === 'go' ? 4.8 : (state.phase === 'title' ? 1.8 : 3.2);
    if (isMoving) state.scrollX += speed;
    state.busBounce = isMoving ? Math.sin(now * 0.014) * 2.2 : 0;

    // GO 상태 시 실시간 타이머 & 라이벌 손 접근 업데이트
    if (state.phase === 'go' && !state.roundEnded) {
      const elapsed = Math.max(0, Math.round(now - state.goStartAt));
      el.liveTimer.textContent = `${(elapsed / 1000).toFixed(3)}s`;
      state.rivalReach = Math.min(1, elapsed / state.currentRivalMs);
      if (elapsed >= state.currentRivalMs && state.rivalMood === 'alert') {
        // 라이벌이 시각적으로 먼저 닿는 연출 (실제 누름은 유예하되 긴장감 폭발)
        state.rivalMood = 'win';
      }
    }

    if (state.flashAlpha > 0.005) {
      state.flashAlpha *= 0.9;
    }

    // 하늘 팔레트 (정류장 진행에 따라 낮 -> 오후 -> 노을 -> 밤)
    const skyPalettes = [
      ['#38bdf8', '#bae6fd'],
      ['#60a5fa', '#e0f2fe'],
      ['#fb923c', '#fde68a'],
      ['#6366f1', '#f9a8d4'],
      ['#0f172a', '#312e81'],
    ];
    const pal = skyPalettes[state.timeOfDay % skyPalettes.length];

    // 1. 버스 천장 & 벽면 배경
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, W, H);

    // 2. 큰 창문 영역
    const winX = 28;
    const winY = 48;
    const winW = W - 56;
    const winH = 228;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 20);
    ctx.clip();

    // 창밖 하늘
    const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
    skyGrad.addColorStop(0, pal[0]);
    skyGrad.addColorStop(1, pal[1]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // 해 / 달
    ctx.fillStyle = state.timeOfDay >= 4 ? '#fef9c3' : '#fde047';
    ctx.beginPath();
    ctx.arc(state.timeOfDay >= 4 ? 590 : 540, 108, 28, 0, Math.PI * 2);
    ctx.fill();

    // 구름 (느린 패럴랙스)
    ctx.fillStyle = state.timeOfDay >= 4 ? 'rgba(148,163,184,0.35)' : 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = winX + ((i * 220 - state.scrollX * 0.25) % (winW + 180) + (winW + 180)) % (winW + 180) - 90;
      const cy = 92 + (i % 2) * 32;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 24, 0, Math.PI * 2);
      ctx.arc(cx + 46, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 멀리 아파트/건물 실루엣 (중간 패럴랙스)
    const bColors = state.timeOfDay >= 4 ? ['#1e293b', '#334155'] : ['#64748b', '#94a3b8'];
    for (let i = 0; i < 10; i++) {
      const bx = winX + ((i * 98 - state.scrollX * 0.65) % 980 + 980) % 980 - 90;
      const bh = 72 + ((i * 37) % 72);
      const by = winY + winH - 42 - bh;
      ctx.fillStyle = bColors[i % 2];
      ctx.fillRect(bx, by, 72, bh);

      // 창문 불빛
      ctx.fillStyle = state.timeOfDay >= 3 ? '#fef08a' : 'rgba(255,255,255,0.5)';
      for (let wy = by + 12; wy < winY + winH - 54; wy += 18) {
        ctx.fillRect(bx + 12, wy, 12, 9);
        ctx.fillRect(bx + 34, wy, 12, 9);
        ctx.fillRect(bx + 54, wy, 10, 9);
      }
    }

    // 가로수 & 가로등 (빠른 패럴랙스)
    for (let i = 0; i < 6; i++) {
      const tx = winX + ((i * 170 - state.scrollX * 1.45) % 1020 + 1020) % 1020 - 120;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx + 12, winY + winH - 72, 10, 42);
      ctx.fillStyle = state.timeOfDay >= 4 ? '#14532d' : '#16a34a';
      ctx.beginPath();
      ctx.arc(tx + 17, winY + winH - 80, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // 인도 & 도로
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(winX, winY + winH - 42, winW, 14);
    ctx.fillStyle = '#334155';
    ctx.fillRect(winX, winY + winH - 28, winW, 28);

    // 도로 점선
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 10; i++) {
      const rx = winX + ((i * 100 - state.scrollX * 3.1) % 1000 + 1000) % 1000 - 80;
      ctx.fillRect(rx, winY + winH - 16, 48, 5);
    }

    // 창문 세로 프레임
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(352, winY, 16, winH);

    // 창문 유리 반사
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(winX + 40, winY);
    ctx.lineTo(winX + 120, winY);
    ctx.lineTo(winX + 40, winY + winH);
    ctx.lineTo(winX - 40, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 창문 테두리
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 20);
    ctx.stroke();

    // 3. 천장 봉 + 흔들리는 손잡이 3개
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 26, W, 10);
    const sway = Math.sin(now * 0.0045) * (isMoving ? 0.12 : 0.03);
    [130, 360, 590].forEach((sx, i) => {
      ctx.save();
      ctx.translate(sx, 36);
      ctx.rotate(sway + (i === 1 ? 0.02 : -0.02));
      ctx.fillStyle = '#334155';
      ctx.fillRect(-3, 0, 6, 36);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 52, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 4. 버스 하단 내부 벽 (초록 투톤)
    const wallY = 280;
    const wallGrad = ctx.createLinearGradient(0, wallY, 0, H);
    wallGrad.addColorStop(0, '#166534');
    wallGrad.addColorStop(1, '#0f3d2e');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, wallY, W, H - wallY);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, wallY, W, 7);

    // 5. 좌석 + 라이벌 승객 + 목표 하차벨
    drawRivalAndSeat(now);

    // 6. 버스 흔들림 미세 노란 봉 (오른쪽 foreground)
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(646, 0, 18, H);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(650, 0, 4, H);
    ctx.restore();

    // 7. 왼쪽 내 손/실루엣 (준비 자세)
    drawPlayerHand(now);

    // 8. GO 플래시 효과
    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(254, 240, 138, ${state.flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 9. 스파크 파티클
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const p = state.sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.alpha -= 0.028;
      if (p.alpha <= 0) {
        state.sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(renderScene);
  }

  function drawRivalAndSeat(now) {
    const r = state.currentRival || RIVALS[0];
    const by = state.busBounce;

    // 버스 시트 등받이 (오른쪽 중앙)
    ctx.save();
    ctx.translate(0, by);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(420, 268, 175, 170, [26, 26, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(434, 282, 147, 150, [20, 20, 0, 0]);
    ctx.fill();

    // 라이벌 몸통
    const rx = 505;
    const ry = 328;
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.roundRect(rx - 52, ry - 18, 104, 130, [42, 42, 0, 0]);
    ctx.fill();

    // 액세서리 (넥타이)
    if (r.accessory === 'tie') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 10);
      ctx.lineTo(rx - 10, ry + 35);
      ctx.lineTo(rx, ry + 48);
      ctx.lineTo(rx + 10, ry + 35);
      ctx.closePath();
      ctx.fill();
    }

    // 머리
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(rx, ry - 64, 44, 0, Math.PI * 2);
    ctx.fill();

    // 머리칼
    ctx.fillStyle = r.hair;
    ctx.beginPath();
    ctx.arc(rx, ry - 74, 44, Math.PI, Math.PI * 2);
    ctx.fill();
    if (r.accessory === 'perm') {
      ctx.beginPath();
      ctx.arc(rx - 32, ry - 82, 16, 0, Math.PI * 2);
      ctx.arc(rx + 32, ry - 82, 16, 0, Math.PI * 2);
      ctx.arc(rx, ry - 104, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    if (r.accessory === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(rx - 26, ry - 104);
      ctx.lineTo(rx - 18, ry - 130);
      ctx.lineTo(rx, ry - 114);
      ctx.lineTo(rx + 18, ry - 130);
      ctx.lineTo(rx + 26, ry - 104);
      ctx.closePath();
      ctx.fill();
    }

    // 이어폰 / 안경
    if (r.accessory === 'phones') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(rx, ry - 72, 46, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(rx - 52, ry - 76, 14, 28, 6);
      ctx.roundRect(rx + 38, ry - 76, 14, 28, 6);
      ctx.fill();
    }
    if (r.accessory === 'glasses') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(rx - 28, ry - 76, 22, 16);
      ctx.strokeRect(rx + 6, ry - 76, 22, 16);
      ctx.beginPath();
      ctx.moveTo(rx - 6, ry - 68);
      ctx.lineTo(rx + 6, ry - 68);
      ctx.stroke();
    }

    // 표정 (idle / alert / win / lose / laugh)
    ctx.fillStyle = '#0f172a';
    if (state.rivalMood === 'alert') {
      // 동공 확장!
      ctx.beginPath();
      ctx.arc(rx - 16, ry - 68, 6, 0, Math.PI * 2);
      ctx.arc(rx + 16, ry - 68, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rx - 14, ry - 70, 2, 0, Math.PI * 2);
      ctx.arc(rx + 18, ry - 70, 2, 0, Math.PI * 2);
      ctx.fill();
      // 땀방울
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(rx + 36, ry - 86, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.rivalMood === 'lose') {
      // 충격 (X 눈)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(rx - 22, ry - 72); ctx.lineTo(rx - 10, ry - 60);
      ctx.moveTo(rx - 10, ry - 72); ctx.lineTo(rx - 22, ry - 60);
      ctx.moveTo(rx + 10, ry - 72); ctx.lineTo(rx + 22, ry - 60);
      ctx.moveTo(rx + 22, ry - 72); ctx.lineTo(rx + 10, ry - 60);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(rx, ry - 44, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.rivalMood === 'win' || state.rivalMood === 'laugh') {
      // 득의양양
      ctx.beginPath();
      ctx.arc(rx - 16, ry - 68, 4, 0, Math.PI * 2);
      ctx.arc(rx + 16, ry - 68, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rx, ry - 52, 16, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      // 기본 평온
      ctx.beginPath();
      ctx.arc(rx - 16, ry - 68, 4, 0, Math.PI * 2);
      ctx.arc(rx + 16, ry - 68, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx - 10, ry - 44);
      ctx.lineTo(rx + 10, ry - 44);
      ctx.stroke();
    }

    // 라이벌 이름표
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath();
    ctx.roundRect(rx - 78, ry + 58, 156, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 15px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, rx, ry + 73);

    // 목표 벨 (중앙 세로 노란 봉 위)
    const bellX = 360;
    const bellY = 230;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bellX - 9, 0, 18, SCENE_H);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.roundRect(bellX - 24, bellY - 38, 48, 76, 12);
    ctx.fill();
    ctx.fillStyle = state.phase === 'go' ? '#fef08a' : '#dc2626';
    ctx.beginPath();
    ctx.roundRect(bellX - 18, bellY - 28, 36, 56, 8);
    ctx.fill();

    // 라이벌 팔 (reach 0 -> 1로 중앙 벨을 향해 뻗음!)
    const armTargetX = bellX + 20;
    const armTargetY = bellY;
    const armRestX = rx - 52;
    const armRestY = ry + 10 + Math.sin(now * 0.008) * 3;
    const ease = 1 - Math.pow(1 - state.rivalReach, 2);
    const handX = armRestX + (armTargetX - armRestX) * ease;
    const handY = armRestY + (armTargetY - armRestY) * ease;

    ctx.strokeStyle = r.color;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx - 44, ry + 4);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(handX, handY, 15, 0, Math.PI * 2);
    ctx.fill();

    // GO 상태일 때 벨 주위 펄스 링
    if (state.phase === 'go') {
      const pulse = (now % 450) / 450;
      ctx.strokeStyle = `rgba(250, 204, 21, ${1 - pulse})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(bellX, bellY, 34 + pulse * 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPlayerHand(now) {
    const idleBob = Math.sin(now * 0.006) * 4;
    const px = state.phase === 'judge' && state.rivalMood === 'lose' ? 305 : 155;
    const py = (state.phase === 'judge' && state.rivalMood === 'lose' ? 236 : 330) + idleBob;

    // 내 팔 (초록 후드 소매)
    ctx.save();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 445);
    ctx.lineTo(px, py);
    ctx.stroke();

    // 손바닥 + 검지 포인팅
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(px + 6, py - 4, 22, 0, Math.PI * 2);
    ctx.fill();

    // "나" 배지
    ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
    ctx.beginPath();
    ctx.roundRect(78, 368, 92, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 15px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('나 (READY)', 124, 383);
    ctx.restore();
  }

  // ===== 이벤트 연결 =====
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      state.mode = btn.dataset.mode === 'rush' ? 'rush' : 'normal';
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  el.muteBtn.addEventListener('click', () => {
    audio.toggleMute();
    syncMuteUI();
  });

  el.startBtn.addEventListener('click', startGame);
  el.retryBtn.addEventListener('click', startGame);
  el.homeBtn.addEventListener('click', goHome);
  el.downloadCertBtn.addEventListener('click', downloadCertificate);

  // 모바일 지연 없는 포인터 입력 (click 중복 방지)
  el.stopBellBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (el.stopBellBtn.disabled) return;
    handleBellPress();
  });

  el.stopBellBtn.addEventListener('click', (e) => {
    // 키보드/보조기기 접근성용 fallback
    if (e.detail === 0 && !el.stopBellBtn.disabled) {
      handleBellPress();
    }
  });

  // 키보드 지원: Space / Enter / B (하차벨), R (재시작), M (음소거)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const key = e.key.toLowerCase();
    if (key === 'm') {
      audio.toggleMute();
      syncMuteUI();
      return;
    }

    if (state.phase === 'title') {
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        startGame();
      }
      return;
    }

    if (state.phase === 'result') {
      if (key === 'r') {
        e.preventDefault();
        startGame();
      }
      return;
    }

    if (key === ' ' || key === 'enter' || key === 'b') {
      e.preventDefault();
      handleBellPress();
    }
  });

  // 초기화
  syncMuteUI();
  refreshStartStats();
  updateProgressDots();
  requestAnimationFrame(renderScene);
})();
