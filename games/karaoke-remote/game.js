(() => {
  'use strict';

  const STORAGE_KEY_BEST = 'karaoke_remote_best_v1';
  const STORAGE_KEY_MUTED = 'karaoke_remote_muted_v1';
  const GAME_DURATION = 60.0;

  // 100% original fictional songs & artists (no real brands, singers, or songs)
  const SONG_CATALOG = [
    { code: '38412', title: '눈치없는 축가', artist: '이별하객' },
    { code: '10248', title: '월요일엔 칼퇴하고 싶어', artist: '판교거북이' },
    { code: '72905', title: '새벽 두 시 야식 금지령', artist: '배달대기중' },
    { code: '55139', title: '단톡방 읽씹의 정석', artist: '알림끄기' },
    { code: '24680', title: '지갑은 가볍고 마음은 탕진', artist: '카드할부' },
    { code: '61943', title: '에어컨 26도 전쟁', artist: '사무실북극곰' },
    { code: '84217', title: '치킨은 반반 인생은 고반', artist: '무많이' },
    { code: '40725', title: '엘리베이터 닫힘 연타', artist: '출근1분전' },
    { code: '93106', title: '라면 물 맞추다 철학자 됨', artist: '스프먼저' },
    { code: '15834', title: '주말이 월요일보다 짧다', artist: '이불밖위험' },
    { code: '67329', title: '코인 세 개로 울린 발라드', artist: '동전두개' },
    { code: '29571', title: '남자키 내려줘 제발', artist: '고음불가단' },
    { code: '48290', title: '회식 2차는 집으로', artist: '택시호출' },
    { code: '76014', title: '배터리 1%의 기적', artist: '보조배터리' },
    { code: '31492', title: '비밀번호 또 까먹었어', artist: '특수문자' },
    { code: '80563', title: '찍먹 부먹 끝나지 않는 대첩', artist: '소스따로' },
    { code: '52748', title: '지하철 문 닫히기 0.5초', artist: '가방먼저' },
    { code: '19385', title: '우산 챙기면 해가 뜬다', artist: '기상캐스터' },
    { code: '64821', title: '헬스장 등록만 세 번째', artist: '기부천사' },
    { code: '95417', title: '알람 열 개째 무시 중', artist: '오분만더' },
    { code: '37059', title: '집게 잡은 자의 무게', artist: '불판장인' },
    { code: '88241', title: '카페인은 수혈이다', artist: '아이스아메' },
    { code: '21673', title: '택배 뜯다 현타 오는 밤', artist: '언박싱러' },
    { code: '44908', title: '결국 내가 계산하는 엔딩', artist: '총무인생' },
    { code: '70362', title: '고양이한테 간택당한 날', artist: '집사입문' },
    { code: '59127', title: '발표 자료 최종진짜최종', artist: '어젯밤저장' },
    { code: '13974', title: '네잎클로버 찾다 허리 나감', artist: '풀숲탐험가' },
    { code: '82645', title: '박자 놓쳐도 탬버린 1등', artist: '뒷줄열정러' }
  ];

  const FRIENDS = [
    { name: '민수', avatar: '🎤' },
    { name: '지영', avatar: '🎶' },
    { name: '현우', avatar: '🕺' },
    { name: '수빈', avatar: '✨' },
    { name: '도윤', avatar: '🔥' },
    { name: '하은', avatar: '🎧' },
    { name: '부장님', avatar: '👔' },
    { name: '막내', avatar: '🤩' }
  ];

  const RANKS = [
    { min: 2400, grade: 'S+', title: '전설의 노래방 총무신', sub: '손가락이 리모컨에 붙어있네요. 평생 총무 임명!', color: '#ffbe3b' },
    { min: 1800, grade: 'S', title: '인간 예약 자판기', sub: '오타 없는 신들린 터치! 친구들이 박수 칩니다.', color: '#ff54a8' },
    { min: 1200, grade: 'A', title: '눈치 백단 VIP 총무', sub: '남자키 -2에 우선예약까지 센스가 폭발해요.', color: '#2cf4e7' },
    { min: 700, grade: 'B', title: '성실한 회식 총무', sub: '가끔 삐끗해도 분위기만큼은 확실히 살립니다.', color: '#2ee58a' },
    { min: 300, grade: 'C', title: '리모컨 견습생', sub: '배터리 팡팡 치는 법부터 익히면 바로 에이스!', color: '#a78bfa' },
    { min: 0, grade: 'D', title: '예약 금지령 대상', sub: '다음 모임에선 탬버린 전담으로 배정되었습니다.', color: '#ff6b81' }
  ];

  const FADE_POOL = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd0', 'reserve', 'priority', 'key-down', 'key-up'];

  // Web Audio Synth (zero external files)
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = loadMuted();
    }
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    tone(freq, dur, type = 'triangle', vol = 0.08, delay = 0, slideTo = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    noiseBurst(dur = 0.14, freq = 1800, vol = 0.06, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      const now = ctx.currentTime + delay;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }
    digit(d) {
      const base = 560 + Number(d) * 44;
      this.tone(base, 0.065, 'triangle', 0.075);
    }
    erase() { this.tone(360, 0.06, 'sine', 0.06, 0, 260); }
    keyShift(delta) {
      if (delta > 0) { this.tone(520, 0.06, 'sine', 0.07); this.tone(680, 0.07, 'sine', 0.07, 0.045); }
      else { this.tone(480, 0.06, 'sine', 0.07); this.tone(360, 0.07, 'sine', 0.07, 0.045); }
    }
    tempoShift(delta) {
      this.tone(delta > 0 ? 780 : 420, 0.045, 'square', 0.04);
    }
    reserve() {
      this.tone(587.3, 0.09, 'triangle', 0.09, 0);
      this.tone(784.0, 0.11, 'triangle', 0.09, 0.07);
      this.tone(1046.5, 0.18, 'triangle', 0.1, 0.14);
    }
    priority() {
      this.tone(659.3, 0.08, 'triangle', 0.09, 0);
      this.tone(880.0, 0.08, 'triangle', 0.09, 0.065);
      this.tone(1174.7, 0.09, 'triangle', 0.1, 0.13);
      this.tone(1318.5, 0.22, 'triangle', 0.1, 0.195);
    }
    cancel() {
      this.tone(520, 0.08, 'sine', 0.08, 0, 310);
      this.tone(310, 0.12, 'triangle', 0.08, 0.07, 220);
    }
    error() {
      this.tone(190, 0.11, 'sawtooth', 0.08, 0);
      this.tone(150, 0.16, 'sawtooth', 0.08, 0.12);
    }
    weakClick() {
      this.tone(145, 0.045, 'square', 0.055, 0, 90);
    }
    slap() {
      this.noiseBurst(0.08, 1200, 0.11, 0);
      this.tone(240, 0.08, 'triangle', 0.08, 0.04, 620);
      this.tone(880, 0.11, 'sine', 0.07, 0.11);
    }
    fever() {
      [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.07, i * 0.045));
    }
    tick() { this.tone(980, 0.03, 'square', 0.028); }
    finish() {
      const seq = [523.3, 659.3, 784.0, 659.3, 1046.5];
      seq.forEach((f, i) => this.tone(f, i === 4 ? 0.36 : 0.1, 'triangle', 0.09, i * 0.09));
    }
    tambourine() {
      this.noiseBurst(0.09, 4800, 0.08, 0);
      this.noiseBurst(0.11, 5200, 0.07, 0.08);
    }
    applause() {
      for (let i = 0; i < 6; i++) this.noiseBurst(0.07, 1900 + i * 240, 0.05, i * 0.045);
    }
    melody() {
      this.tone(523.3, 0.09, 'sine', 0.07, 0);
      this.tone(659.3, 0.09, 'sine', 0.07, 0.09);
      this.tone(784.0, 0.16, 'sine', 0.07, 0.18);
    }
  }

  function loadBest() {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEY_BEST) || '0');
      return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
    } catch {
      return 0;
    }
  }
  function saveBest(val) {
    try { localStorage.setItem(STORAGE_KEY_BEST, String(Math.floor(val))); } catch {}
  }
  function loadMuted() {
    try { return localStorage.getItem(STORAGE_KEY_MUTED) === '1'; } catch { return false; }
  }
  function saveMuted(flag) {
    try { localStorage.setItem(STORAGE_KEY_MUTED, flag ? '1' : '0'); } catch {}
  }

  // DOM References
  const $ = (id) => document.getElementById(id);
  const el = {
    timerPill: $('timerPill'),
    timerValue: $('timerValue'),
    timeFill: $('timeFill'),
    scoreValue: $('scoreValue'),
    comboPill: $('comboPill'),
    comboValue: $('comboValue'),
    clearedValue: $('clearedValue'),
    restartTopBtn: $('restartTopBtn'),
    muteBtn: $('muteBtn'),
    monitorPanel: $('monitorPanel'),
    monitorBezel: document.querySelector('.monitor-bezel'),
    monitorStatus: $('monitorStatus'),
    feverBadge: $('feverBadge'),
    twistBanner: $('twistBanner'),
    twistIcon: $('twistIcon'),
    twistText: $('twistText'),
    twistActionBtn: $('twistActionBtn'),
    friendAvatar: $('friendAvatar'),
    friendName: $('friendName'),
    friendQuote: $('friendQuote'),
    targetSongBox: $('targetSongBox'),
    missionBadge: $('missionBadge'),
    targetTitle: $('targetTitle'),
    targetArtist: $('targetArtist'),
    targetNumber: $('targetNumber'),
    chipCancel: $('chipCancel'),
    chipDigits: $('chipDigits'),
    chipKey: $('chipKey'),
    chipTempo: $('chipTempo'),
    chipMode: $('chipMode'),
    queueList: $('queueList'),
    bestInlineValue: $('bestInlineValue'),
    monitorToast: $('monitorToast'),
    fxLayer: $('fxLayer'),
    remoteBody: $('remoteBody'),
    irLed: $('irLed'),
    batteryBtn: $('batteryBtn'),
    batLabel: $('batLabel'),
    remoteLcd: $('remoteLcd'),
    lcdKey: $('lcdKey'),
    lcdTempo: $('lcdTempo'),
    lcdStatus: $('lcdStatus'),
    lcdDigits: $('lcdDigits'),
    startOverlay: $('startOverlay'),
    startBestScore: $('startBestScore'),
    startBtn: $('startBtn'),
    resultOverlay: $('resultOverlay'),
    newBestBadge: $('newBestBadge'),
    rankCircle: $('rankCircle'),
    rankTitle: $('rankTitle'),
    rankSub: $('rankSub'),
    finalScore: $('finalScore'),
    finalBest: $('finalBest'),
    statCleared: $('statCleared'),
    statMaxCombo: $('statMaxCombo'),
    statAccuracy: $('statAccuracy'),
    statPerfect: $('statPerfect'),
    statMistakes: $('statMistakes'),
    statTwists: $('statTwists'),
    downloadCertBtn: $('downloadCertBtn'),
    previewCertBtn: $('previewCertBtn'),
    copyScoreBtn: $('copyScoreBtn'),
    retryBtn: $('retryBtn'),
    resultNote: $('resultNote'),
    certOverlay: $('certOverlay'),
    certPreviewImg: $('certPreviewImg'),
    closeCertBtn: $('closeCertBtn'),
    closeCertFooterBtn: $('closeCertFooterBtn'),
    downloadCertModalBtn: $('downloadCertModalBtn')
  };

  const sound = new SoundEngine();

  // Game State
  const state = {
    phase: 'title', // 'title' | 'playing' | 'ended'
    timeLeft: GAME_DURATION,
    elapsed: 0,
    lastFrameTs: 0,
    lastWholeSec: 60,
    rafId: null,
    timerIntervalId: null,
    score: 0,
    best: loadBest(),
    beatBestThisRun: false,
    combo: 0,
    maxCombo: 0,
    cleared: 0,
    perfectClears: 0,
    mistakes: 0,
    attempts: 0,
    twistsSurvived: 0,
    inputDigits: '',
    keyOffset: 0,
    tempoOffset: 0,
    missionUsedError: false,
    missionStartedAt: 0,
    mission: null,
    queue: [],
    usedCodes: new Set(),
    // Twists
    twistType: null, // null | 'battery' | 'fade'
    twistTimeLeft: 0,
    twistNextAt: 11.5,
    batteryPressesLeft: 0,
    lastBatteryType: null,
    pendingDoubleKeyId: null,
    fadedIds: new Set(),
    // Visual timers
    toastTimer: null,
    irTimer: null,
    lastResultData: null,
    certDataUrl: ''
  };

  // Helper utilities
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function signed(n) {
    return n > 0 ? `+${n}` : `${n}`;
  }
  function getRank(score) {
    return RANKS.find((r) => score >= r.min) || RANKS[RANKS.length - 1];
  }

  function updateMuteUI() {
    el.muteBtn.textContent = sound.muted ? '🔇' : '🔊';
    el.muteBtn.title = sound.muted ? '효과음 켜기 (M)' : '효과음 끄기 (M)';
  }

  function updateBestUI() {
    el.bestInlineValue.textContent = state.best.toLocaleString();
    el.startBestScore.textContent = `${state.best.toLocaleString()}점`;
  }

  function checkAndSaveBest() {
    if (state.score > state.best) {
      state.best = state.score;
      state.beatBestThisRun = true;
      saveBest(state.best);
      updateBestUI();
    }
  }

  function showToast(msg, tone = 'info', duration = 1250) {
    el.monitorToast.textContent = msg;
    el.monitorToast.className = `monitor-toast show tone-${tone}`;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.monitorToast.classList.remove('show');
    }, duration);
  }

  function spawnPop(text, color = '#ffe875') {
    const node = document.createElement('div');
    node.className = 'fx-pop';
    node.textContent = text;
    node.style.color = color;
    node.style.left = `${randInt(30, 70)}%`;
    node.style.top = `${randInt(32, 62)}%`;
    el.fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 820);
  }

  function flashIr(isDim = false) {
    el.irLed.classList.remove('on', 'dim');
    void el.irLed.offsetWidth;
    el.irLed.classList.add(isDim ? 'dim' : 'on');
    if (state.irTimer) clearTimeout(state.irTimer);
    state.irTimer = setTimeout(() => {
      el.irLed.classList.remove('on', 'dim');
    }, 120);
  }

  function flashMonitor(type) {
    el.monitorBezel.classList.remove('flash-success', 'flash-error');
    void el.monitorBezel.offsetWidth;
    el.monitorBezel.classList.add(type === 'success' ? 'flash-success' : 'flash-error');
  }

  function getRandomSong(excludeCodes = []) {
    const excluded = new Set(excludeCodes);
    let pool = SONG_CATALOG.filter((s) => !excluded.has(s.code) && !state.usedCodes.has(s.code));
    if (pool.length === 0) {
      state.usedCodes.clear();
      pool = SONG_CATALOG.filter((s) => !excluded.has(s.code));
    }
    const song = pick(pool);
    state.usedCodes.add(song.code);
    return song;
  }

  function seedInitialQueue() {
    const s1 = getRandomSong();
    const s2 = getRandomSong([s1.code]);
    state.queue = [
      { ...s1, mode: 'reserve', key: 0, tempo: 0 },
      { ...s2, mode: 'reserve', key: 0, tempo: 0 }
    ];
  }

  function buildMission() {
    const friend = pick(FRIENDS);
    const tier = state.elapsed < 13 && state.cleared < 3 ? 1 : state.elapsed < 30 ? 2 : 3;
    const queueCodes = state.queue.map((q) => q.code);

    let type = 'reserve';
    if (tier === 1) {
      type = state.cleared === 2 ? 'priority' : 'reserve';
    } else if (tier === 2) {
      const r = Math.random();
      if (r < 0.35) type = 'reserve';
      else if (r < 0.72) type = 'priority';
      else if (state.queue.length > 0) type = 'cancel';
      else type = 'priority';
    } else {
      const r = Math.random();
      if (r < 0.25) type = 'priority';
      else if (r < 0.50 && state.queue.length > 0) type = 'cancel_priority';
      else if (r < 0.72 && state.queue.length > 0) type = 'cancel';
      else type = 'reserve';
    }

    let needCancel = false;
    let cancelSong = null;
    if (type === 'cancel' || type === 'cancel_priority') {
      if (state.queue.length === 0) {
        const filler = getRandomSong();
        state.queue.push({ ...filler, mode: 'reserve', key: 0, tempo: 0 });
      }
      cancelSong = pick(state.queue);
      needCancel = true;
    }

    let targetSong = null;
    let needSong = type !== 'cancel';
    let targetMode = type === 'priority' || type === 'cancel_priority' ? 'priority' : 'reserve';
    let reqKey = 0;
    let reqTempo = 0;

    if (needSong) {
      targetSong = getRandomSong([...queueCodes, cancelSong ? cancelSong.code : '']);
      if (tier >= 2 || state.cleared >= 1) {
        if (Math.random() < (tier === 3 ? 0.65 : 0.45)) {
          reqKey = pick([-3, -2, -1, 1, 2, 3]);
        }
        if (tier >= 2 && Math.random() < (tier === 3 ? 0.45 : 0.28)) {
          reqTempo = pick([-2, -1, 1, 2]);
        }
      }
    }

    // Build witty Korean shout dialogue
    let quote = '';
    if (type === 'cancel') {
      quote = `아 방금 '${cancelSong.title}' 잘못 눌렀어! 얼른 예약취소해줘!`;
    } else if (type === 'cancel_priority') {
      quote = `아까 '${cancelSong.title}' 취소하고 이걸로 우선예약!`;
    } else if (targetMode === 'priority') {
      quote = `나 갈 때 다 됐어! 이거 무조건 우선예약!`;
    } else {
      quote = pick([
        '야 다음 곡 빨리 예약해!',
        '다음 차례 나야! 놓치면 안 돼!',
        '분위기 끊기기 전에 바로 예약 고고!'
      ]);
    }
    if (reqKey !== 0) {
      quote += reqKey < 0 ? ` 남자키 ${signed(reqKey)}!` : ` 여자키 ${signed(reqKey)}!`;
    }
    if (reqTempo !== 0) {
      quote += reqTempo > 0 ? ` 템포 ${signed(reqTempo)} 빠르게!` : ` 템포 ${signed(reqTempo)} 느리게!`;
    }

    state.mission = {
      type,
      friend,
      quote,
      needCancel,
      cancelDone: !needCancel,
      cancelCode: cancelSong ? cancelSong.code : null,
      cancelTitle: cancelSong ? cancelSong.title : null,
      needSong,
      song: targetSong,
      mode: targetMode,
      reqKey,
      reqTempo
    };
    state.inputDigits = '';
    state.keyOffset = 0;
    state.tempoOffset = 0;
    state.missionUsedError = false;
    state.missionStartedAt = state.elapsed;
    renderAll();
  }

  // Twist engine
  function clearTwist(survived = false) {
    if (!state.twistType) return;
    if (survived) state.twistsSurvived += 1;
    state.twistType = null;
    state.twistTimeLeft = 0;
    state.batteryPressesLeft = 0;
    state.pendingDoubleKeyId = null;
    state.fadedIds.clear();
    clearAllKeyMarkers();
    state.twistNextAt = state.elapsed + randInt(10, 14);
    renderTwistUI();
  }

  function clearAllKeyMarkers() {
    document.querySelectorAll('.r-btn').forEach((btn) => {
      btn.classList.remove('needs-double', 'is-faded');
    });
  }

  function triggerTwist() {
    if (state.twistType || state.timeLeft < 6) return;
    const chooseBattery = state.lastBatteryType === 'fade' || (state.lastBatteryType === null && Math.random() < 0.55);
    if (chooseBattery) {
      state.twistType = 'battery';
      state.lastBatteryType = 'battery';
      state.twistTimeLeft = 9.0;
      state.batteryPressesLeft = 3;
      state.pendingDoubleKeyId = null;
      showToast('배터리 약함! 두 번 꾹꾹! (배터리 탁 치기: Space)', 'warn', 2100);
      sound.weakClick();
    } else {
      state.twistType = 'fade';
      state.lastBatteryType = 'fade';
      state.twistTimeLeft = 9.0;
      state.fadedIds.clear();
      const shuffled = [...FADE_POOL].sort(() => Math.random() - 0.5);
      const count = randInt(5, 6);
      for (let i = 0; i < count; i++) state.fadedIds.add(shuffled[i]);
      showToast('손때 묻어 버튼 흐려짐! 위치 감각 발동!', 'warn', 2000);
    }
    renderTwistUI();
  }

  function slapBattery() {
    if (state.phase !== 'playing') return;
    el.remoteBody.classList.remove('is-slapped');
    void el.remoteBody.offsetWidth;
    el.remoteBody.classList.add('is-slapped');
    sound.slap();
    if (state.twistType === 'battery') {
      state.score += 40;
      checkAndSaveBest();
      clearTwist(true);
      spawnPop('탁! 배터리 부활 +40', '#ffbe3b');
      showToast('탁! 배터리 부활! +40점', 'gold', 1200);
      renderHud();
    } else {
      showToast('팡팡! 리모컨은 아직 멀쩡해요', 'info', 900);
    }
  }

  // Rendering
  function renderHud() {
    el.timerValue.textContent = Math.max(0, state.timeLeft).toFixed(1);
    const pct = Math.max(0, Math.min(100, (state.timeLeft / GAME_DURATION) * 100));
    el.timeFill.style.width = `${pct}%`;
    const urgent = state.phase === 'playing' && state.timeLeft <= 10;
    el.timerPill.classList.toggle('is-urgent', urgent);
    el.timeFill.classList.toggle('is-urgent', urgent);

    el.scoreValue.textContent = state.score.toLocaleString();
    el.comboValue.textContent = state.combo;
    el.clearedValue.textContent = state.cleared;

    const isFever = state.phase === 'playing' && state.combo >= 5;
    document.body.classList.toggle('is-fever', isFever);
    el.comboPill.classList.toggle('is-fever', isFever);
    el.feverBadge.hidden = !isFever;
  }

  function renderTwistUI() {
    const isBat = state.twistType === 'battery';
    const isFade = state.twistType === 'fade';
    el.twistBanner.hidden = !state.twistType;
    el.twistBanner.classList.toggle('is-fade', isFade);
    el.batteryBtn.classList.toggle('is-weak', isBat);
    el.remoteLcd.classList.toggle('is-weak', isBat);
    el.batLabel.textContent = isBat ? '탁! 치기' : '정상';

    if (isBat) {
      el.twistIcon.textContent = '🔋';
      el.twistText.textContent = '배터리 약함! 두 번 꾹꾹!';
      el.twistActionBtn.hidden = false;
      el.twistActionBtn.textContent = '탁! 치기';
    } else if (isFade) {
      el.twistIcon.textContent = '🌫️';
      el.twistText.textContent = `손때 묻어 버튼 흐려짐! 감으로 눌러요`;
      el.twistActionBtn.hidden = true;
    }

    document.querySelectorAll('.r-btn').forEach((btn) => {
      const id = btn.dataset.keyId;
      btn.classList.toggle('is-faded', isFade && state.fadedIds.has(id));
      btn.classList.toggle('needs-double', isBat && state.pendingDoubleKeyId === id);
    });
  }

  function renderLcd() {
    const slots = el.lcdDigits.querySelectorAll('.digit-slot');
    for (let i = 0; i < 5; i++) {
      const ch = state.inputDigits[i];
      const slot = slots[i];
      slot.textContent = ch !== undefined ? ch : '_';
      slot.classList.toggle('filled', ch !== undefined);
      slot.classList.toggle('active', i === state.inputDigits.length && state.phase === 'playing');
    }
    el.lcdKey.innerHTML = `키 <strong>${signed(state.keyOffset)}</strong>`;
    el.lcdKey.classList.toggle('lcd-changed', state.keyOffset !== 0);
    el.lcdTempo.innerHTML = `템포 <strong>${signed(state.tempoOffset)}</strong>`;
    el.lcdTempo.classList.toggle('lcd-changed', state.tempoOffset !== 0);

    if (state.phase !== 'playing') {
      el.lcdStatus.textContent = '대기';
    } else if (state.mission && state.mission.needCancel && !state.mission.cancelDone) {
      el.lcdStatus.textContent = '취소 필요!';
    } else if (state.inputDigits.length === 5) {
      el.lcdStatus.textContent = '입력 완료';
    } else {
      el.lcdStatus.textContent = `${state.inputDigits.length}/5`;
    }
  }

  function renderQueue() {
    const list = el.queueList;
    list.innerHTML = '';
    if (state.queue.length === 0) {
      const li = document.createElement('li');
      li.className = 'queue-empty';
      li.textContent = '대기 중인 곡이 없습니다.';
      list.appendChild(li);
      return;
    }
    const cancelTarget = state.mission && state.mission.needCancel && !state.mission.cancelDone
      ? state.mission.cancelCode
      : null;

    state.queue.slice(0, 3).forEach((item, idx) => {
      const li = document.createElement('li');
      const isCancel = cancelTarget && item.code === cancelTarget;
      li.className = `queue-item${isCancel ? ' is-target-cancel' : ''}`;
      const badgeText = isCancel ? '취소대상' : (item.mode === 'priority' ? '우선' : `${idx + 1}순위`);
      const badgeCls = item.mode === 'priority' && !isCancel ? 'q-badge q-pri' : 'q-badge';
      li.innerHTML = `<span class="${badgeCls}">${badgeText}</span><span class="q-code">${item.code}</span><span class="q-title">${escapeHtml(item.title)}</span>`;
      list.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderMission() {
    const m = state.mission;
    if (!m) return;

    el.monitorStatus.textContent = state.phase === 'playing' ? '실시간 요청 중' : '예약 대기 중';
    el.friendAvatar.textContent = m.friend.avatar;
    el.friendName.textContent = m.friend.name;
    el.friendQuote.textContent = m.quote;

    el.targetSongBox.classList.toggle('is-cancel-only', !m.needSong);
    el.targetSongBox.classList.toggle('is-priority', m.needSong && m.mode === 'priority');

    if (m.type === 'cancel') {
      el.missionBadge.textContent = '예약 취소';
      el.missionBadge.className = 'song-tag tag-cancel';
      el.targetTitle.textContent = m.cancelTitle;
      el.targetArtist.textContent = '대기열에서 예약취소 버튼을 누르세요';
      el.targetNumber.textContent = m.cancelCode;
    } else if (m.type === 'cancel_priority') {
      el.missionBadge.textContent = '취소 후 우선예약';
      el.missionBadge.className = 'song-tag tag-combo';
      el.targetTitle.textContent = m.song.title;
      el.targetArtist.textContent = `${m.song.artist} · 먼저 '${m.cancelTitle}' 취소!`;
      el.targetNumber.textContent = m.song.code;
    } else if (m.mode === 'priority') {
      el.missionBadge.textContent = '우선예약';
      el.missionBadge.className = 'song-tag tag-priority';
      el.targetTitle.textContent = m.song.title;
      el.targetArtist.textContent = m.song.artist;
      el.targetNumber.textContent = m.song.code;
    } else {
      el.missionBadge.textContent = '일반 예약';
      el.missionBadge.className = 'song-tag';
      el.targetTitle.textContent = m.song.title;
      el.targetArtist.textContent = m.song.artist;
      el.targetNumber.textContent = m.song.code;
    }

    // Chips
    const cancelBtn = document.querySelector('.act-cancel');
    const needCancelNow = m.needCancel && !m.cancelDone;
    cancelBtn.classList.toggle('is-glow', needCancelNow);

    el.chipCancel.hidden = !m.needCancel;
    if (m.needCancel) {
      el.chipCancel.classList.toggle('is-done', m.cancelDone);
      el.chipCancel.classList.toggle('chip-cancel-need', !m.cancelDone);
      el.chipCancel.querySelector('.chip-mark').textContent = m.cancelDone ? '✓' : '!';
      el.chipCancel.querySelector('.chip-text').textContent = m.cancelDone ? '취소 완료' : `${m.cancelTitle} 취소`;
    }

    el.chipDigits.hidden = !m.needSong;
    if (m.needSong) {
      const lenOk = state.inputDigits === m.song.code;
      el.chipDigits.classList.toggle('is-done', lenOk);
      el.chipDigits.querySelector('.chip-mark').textContent = lenOk ? '✓' : '○';
      el.chipDigits.querySelector('.chip-text').textContent = lenOk ? '번호 일치' : `번호 ${m.song.code}`;
    }

    el.chipKey.hidden = !(m.needSong && m.reqKey !== 0);
    if (!el.chipKey.hidden) {
      const keyOk = state.keyOffset === m.reqKey;
      el.chipKey.classList.toggle('is-done', keyOk);
      el.chipKey.querySelector('.chip-mark').textContent = keyOk ? '✓' : '○';
      el.chipKey.querySelector('.chip-text').textContent = `키 ${signed(m.reqKey)}`;
    }

    el.chipTempo.hidden = !(m.needSong && m.reqTempo !== 0);
    if (!el.chipTempo.hidden) {
      const tempoOk = state.tempoOffset === m.reqTempo;
      el.chipTempo.classList.toggle('is-done', tempoOk);
      el.chipTempo.querySelector('.chip-mark').textContent = tempoOk ? '✓' : '○';
      el.chipTempo.querySelector('.chip-text').textContent = `템포 ${signed(m.reqTempo)}`;
    }

    el.chipMode.className = 'req-chip chip-mode';
    if (!m.needSong) {
      el.chipMode.classList.add('mode-cancel');
      el.chipMode.querySelector('.chip-mark').textContent = '✕';
      el.chipMode.querySelector('.chip-text').textContent = '예약취소 누르기';
    } else if (m.mode === 'priority') {
      el.chipMode.classList.add('mode-priority');
      el.chipMode.querySelector('.chip-mark').textContent = '★';
      el.chipMode.querySelector('.chip-text').textContent = '우선예약';
    } else {
      el.chipMode.querySelector('.chip-mark').textContent = '▶';
      el.chipMode.querySelector('.chip-text').textContent = '예약';
    }
  }

  function renderAll() {
    renderHud();
    renderTwistUI();
    renderMission();
    renderLcd();
    renderQueue();
  }

  // Mistakes & Completions
  function registerMistake(reason, penaltySec = 1.0) {
    state.mistakes += 1;
    state.attempts += 1;
    state.missionUsedError = true;
    state.combo = 0;
    state.timeLeft = Math.max(0, state.timeLeft - penaltySec);
    sound.error();
    flashMonitor('error');
    spawnPop(`삐빅! -${penaltySec.toFixed(1)}s`, '#ff6b81');
    showToast(`오타! ${reason} (-${penaltySec.toFixed(1)}초)`, 'bad', 1350);
    renderAll();
  }

  function completeMission(label, isPriority = false) {
    state.attempts += 1;
    state.cleared += 1;
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    const m = state.mission;
    let base = 100;
    if (m.type === 'cancel_priority') base = 180;
    else if (m.type === 'cancel') base = 120;
    else if (m.mode === 'priority') base = 140;
    if (m.reqKey !== 0) base += 25;
    if (m.reqTempo !== 0) base += 25;

    const perfectBonus = state.missionUsedError ? 0 : 30;
    if (!state.missionUsedError) state.perfectClears += 1;

    const took = state.elapsed - state.missionStartedAt;
    const speedBonus = took <= 2.5 ? 45 : took <= 4.0 ? 25 : took <= 6.0 ? 10 : 0;
    const comboBonus = Math.min(state.combo, 12) * 15;
    const mult = state.combo >= 5 ? 1.5 : 1.0;
    const gained = Math.round((base + perfectBonus + speedBonus + comboBonus) * mult);
    state.score += gained;

    if (state.combo === 5) {
      sound.fever();
      showToast('FEVER 발동! 점수 ×1.5 배!', 'gold', 1500);
    } else if (isPriority) {
      sound.priority();
      showToast(`${label} +${gained}점!`, 'gold', 1000);
    } else {
      sound.reserve();
      showToast(`${label} +${gained}점!`, 'good', 1000);
    }

    if (m.needSong && m.song) {
      const entry = { ...m.song, mode: m.mode, key: state.keyOffset, tempo: state.tempoOffset };
      if (m.mode === 'priority') state.queue.unshift(entry);
      else state.queue.push(entry);
      if (state.queue.length > 4) state.queue.pop();
    }

    if (state.twistType === 'fade' && !state.missionUsedError) {
      // Survived a request under faded buttons counts as bonus twist mastery
      state.twistsSurvived += 1;
    }

    flashMonitor('success');
    spawnPop(`+${gained}${!state.missionUsedError ? ' 완벽!' : ''}`, state.combo >= 5 ? '#ffbe3b' : '#64ffd6');

    checkAndSaveBest();

    buildMission();
  }

  // Handle remote button press (with weak-battery double-tap check!)
  function pressRemoteKey(keyId, handler) {
    if (state.phase !== 'playing') return;

    const btn = document.querySelector(`.r-btn[data-key-id="${keyId}"]`);
    if (btn) {
      btn.classList.remove('is-pressed');
      void btn.offsetWidth;
      btn.classList.add('is-pressed');
      setTimeout(() => btn.classList.remove('is-pressed'), 100);
    }

    if (state.twistType === 'battery') {
      if (state.pendingDoubleKeyId !== keyId) {
        state.pendingDoubleKeyId = keyId;
        sound.weakClick();
        flashIr(true);
        el.remoteBody.classList.remove('is-weak-jitter');
        void el.remoteBody.offsetWidth;
        el.remoteBody.classList.add('is-weak-jitter');
        showToast('틱! 배터리 약함, 같은 버튼 한 번 더!', 'warn', 950);
        renderTwistUI();
        return;
      }
      // Second tap succeeds!
      state.pendingDoubleKeyId = null;
      state.batteryPressesLeft -= 1;
      if (state.batteryPressesLeft <= 0) {
        clearTwist(true);
        showToast('휴! 배터리 겨우 살아났어요!', 'good', 1000);
      } else {
        renderTwistUI();
      }
    }

    flashIr(false);
    handler();
  }

  function handleDigit(d) {
    if (state.inputDigits.length >= 5) {
      sound.error();
      showToast('5자리 다 눌렀어요! 예약 또는 지움(←)', 'warn', 850);
      return;
    }
    state.inputDigits += String(d);
    sound.digit(d);
    renderMission();
    renderLcd();
  }

  function handleBackspace() {
    if (state.inputDigits.length === 0) return;
    state.inputDigits = state.inputDigits.slice(0, -1);
    sound.erase();
    renderMission();
    renderLcd();
  }

  function handleClear() {
    if (state.inputDigits.length === 0) return;
    state.inputDigits = '';
    sound.erase();
    renderMission();
    renderLcd();
  }

  function handleKeyShift(delta) {
    const next = Math.max(-6, Math.min(6, state.keyOffset + delta));
    state.keyOffset = next;
    sound.keyShift(delta);
    renderMission();
    renderLcd();
  }

  function handleTempoShift(delta) {
    const next = Math.max(-4, Math.min(4, state.tempoOffset + delta));
    state.tempoOffset = next;
    sound.tempoShift(delta);
    renderMission();
    renderLcd();
  }

  function handleCancel() {
    const m = state.mission;
    if (!m.needCancel || m.cancelDone) {
      registerMistake('취소할 곡이 없어요', 1.0);
      return;
    }
    // Remove target song from queue
    const idx = state.queue.findIndex((q) => q.code === m.cancelCode);
    if (idx !== -1) state.queue.splice(idx, 1);
    m.cancelDone = true;
    sound.cancel();

    if (!m.needSong) {
      completeMission('예약취소 성공!', false);
    } else {
      showToast(`'${m.cancelTitle}' 취소 완료! 이제 우선예약!`, 'good', 1200);
      spawnPop('취소 ✓', '#ff9eb0');
      renderAll();
    }
  }

  function handleSubmit(submitMode) {
    const m = state.mission;
    if (m.needCancel && !m.cancelDone) {
      registerMistake('먼저 예약취소를 눌러야 해요', 1.0);
      return;
    }
    if (!m.needSong) {
      registerMistake('예약취소 미션이에요', 1.0);
      return;
    }
    if (state.inputDigits.length < 5) {
      registerMistake(`번호 5자리를 모두 입력하세요 (${state.inputDigits.length}/5)`, 0.8);
      return;
    }
    if (state.inputDigits !== m.song.code) {
      state.inputDigits = '';
      registerMistake(`곡 번호 오타! 정답은 ${m.song.code}`, 1.2);
      return;
    }
    if (state.keyOffset !== m.reqKey) {
      registerMistake(`키 설정 확인! (${signed(m.reqKey)} 필요)`, 1.0);
      return;
    }
    if (state.tempoOffset !== m.reqTempo) {
      registerMistake(`템포 설정 확인! (${signed(m.reqTempo)} 필요)`, 1.0);
      return;
    }
    if (submitMode !== m.mode) {
      registerMistake(m.mode === 'priority' ? '우선예약 버튼으로 눌러주세요' : '일반 예약 버튼으로 눌러주세요', 1.0);
      return;
    }

    completeMission(submitMode === 'priority' ? '우선예약 완료!' : '예약 완료!', submitMode === 'priority');
  }

  function handleFlavor(kind) {
    flashIr(false);
    if (kind === 'jump') {
      sound.tone(440, 0.08, 'sine', 0.06);
      showToast('아직 간주 중이 아니에요! 예약부터!', 'info', 900);
    } else if (kind === 'clap') {
      sound.applause();
      spawnPop('👏👏👏', '#ffbe3b');
      showToast('짝짝짝! 분위기 UP!', 'gold', 900);
    } else if (kind === 'tambourine') {
      sound.tambourine();
      spawnPop('찰랑~🎵', '#2cf4e7');
      showToast('탬버린은 역시 총무 옆자리!', 'info', 900);
    } else if (kind === 'melody') {
      sound.melody();
      spawnPop('♪ 띠로리 ♪', '#ff8ac8');
      showToast('흥얼흥얼~ 다음 곡 뭐지?', 'info', 900);
    }
  }

  // Loop & Lifecycle
  function stepClock(ts = performance.now()) {
    if (state.phase !== 'playing') return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min(2.0, Math.max(0, (ts - state.lastFrameTs) / 1000));
    state.lastFrameTs = ts;

    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    const whole = Math.ceil(state.timeLeft);
    if (whole < state.lastWholeSec && whole > 0 && whole <= 10) {
      sound.tick();
    }
    state.lastWholeSec = whole;

    if (state.twistType) {
      state.twistTimeLeft -= dt;
      if (state.twistTimeLeft <= 0) {
        clearTwist(false);
        showToast('리모컨 상태가 돌아왔어요!', 'info', 900);
      }
    } else if (state.elapsed >= state.twistNextAt) {
      triggerTwist();
    }

    renderHud();

    if (state.timeLeft <= 0) {
      endGame();
    }
  }

  function tick(ts) {
    if (state.phase !== 'playing') return;
    stepClock(ts);
    if (state.phase === 'playing') {
      state.rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoops() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.timerIntervalId) {
      clearInterval(state.timerIntervalId);
      state.timerIntervalId = null;
    }
  }

  function startGame() {
    stopLoops();
    sound.ensure();
    state.phase = 'playing';
    state.timeLeft = GAME_DURATION;
    state.elapsed = 0;
    state.lastFrameTs = performance.now();
    state.lastWholeSec = 60;
    state.score = 0;
    state.beatBestThisRun = false;
    state.combo = 0;
    state.maxCombo = 0;
    state.cleared = 0;
    state.perfectClears = 0;
    state.mistakes = 0;
    state.attempts = 0;
    state.twistsSurvived = 0;
    state.usedCodes.clear();
    state.twistType = null;
    state.twistTimeLeft = 0;
    state.twistNextAt = 11.5;
    state.lastBatteryType = null;
    state.pendingDoubleKeyId = null;
    state.fadedIds.clear();
    clearAllKeyMarkers();

    el.startOverlay.hidden = true;
    el.resultOverlay.hidden = true;
    el.certOverlay.hidden = true;
    el.resultNote.textContent = '';

    seedInitialQueue();
    buildMission();
    showToast('60초 시작! 오타 없이 싹 다 예약해요!', 'gold', 1300);
    state.rafId = requestAnimationFrame(tick);
    state.timerIntervalId = setInterval(() => stepClock(performance.now()), 120);
  }

  function endGame() {
    stopLoops();
    state.phase = 'ended';
    clearTwist(false);
    document.body.classList.remove('is-fever');
    sound.finish();

    checkAndSaveBest();
    const isNewBest = state.beatBestThisRun;

    const accuracy = state.attempts > 0 ? Math.round((state.cleared / state.attempts) * 100) : 100;
    const rank = getRank(state.score);

    state.lastResultData = {
      score: state.score,
      best: state.best,
      isNewBest,
      rank,
      cleared: state.cleared,
      maxCombo: state.maxCombo,
      accuracy,
      perfectClears: state.perfectClears,
      mistakes: state.mistakes,
      twistsSurvived: state.twistsSurvived,
      dateText: formatKoreanDate(new Date())
    };

    el.newBestBadge.hidden = !isNewBest;
    el.rankCircle.textContent = rank.grade;
    el.rankCircle.style.background = `linear-gradient(135deg, ${rank.color}, #ff3e9e)`;
    el.rankTitle.textContent = rank.title;
    el.rankSub.textContent = rank.sub;
    el.finalScore.textContent = state.score.toLocaleString();
    el.finalBest.textContent = state.best.toLocaleString();
    el.statCleared.textContent = `${state.cleared}곡`;
    el.statMaxCombo.textContent = `${state.maxCombo}`;
    el.statAccuracy.textContent = `${accuracy}%`;
    el.statPerfect.textContent = `${state.perfectClears}회`;
    el.statMistakes.textContent = `${state.mistakes}회`;
    el.statTwists.textContent = `${state.twistsSurvived}회`;
    el.resultNote.textContent = '';

    // Pre-generate certificate data URL
    state.certDataUrl = generateCertificatePng(state.lastResultData);

    el.resultOverlay.hidden = false;
    renderAll();
  }

  function formatKoreanDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }

  // 1080x1350 Korean Award Certificate PNG Generator
  function generateCertificatePng(data) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    const FONT = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const SERIF = '"Noto Serif CJK KR", "Noto Sans CJK KR", Georgia, serif';

    // Warm ivory certificate base
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(0.5, '#fcf3df');
    bg.addColorStop(1, '#f4e4c1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle geometric diagonal paper sheen
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 140, 56, 0.08)';
    ctx.lineWidth = 2;
    for (let i = -1000; i < 2000; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 560, 1350);
      ctx.stroke();
    }
    ctx.restore();

    // Ornate double gold frame
    ctx.strokeStyle = '#9c6e1e';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, 996, 1266);
    ctx.strokeStyle = '#d4a23d';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, 956, 1226);

    // Corner ornaments
    const corners = [[62, 62, 1, 1], [1018, 62, -1, 1], [62, 1288, 1, -1], [1018, 1288, -1, -1]];
    ctx.fillStyle = '#9c6e1e';
    corners.forEach(([cx, cy, sx, sy]) => {
      ctx.fillRect(cx, cy, sx * 26, sy * 8);
      ctx.fillRect(cx, cy, sx * 8, sy * 26);
    });

    // Top Retro Neon Ribbon Header
    const rib = ctx.createLinearGradient(110, 108, 970, 200);
    rib.addColorStop(0, '#1e0f38');
    rib.addColorStop(0.55, '#3b1557');
    rib.addColorStop(1, '#1a1034');
    roundRect(ctx, 110, 108, 860, 86, 16);
    ctx.fillStyle = rib;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffbe3b';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64ffd6';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('MEMEZIP.ME  ·  노래방 총무 협회 공식 발급', 540, 160);

    // Certificate Title
    ctx.fillStyle = '#221307';
    ctx.font = `900 72px ${SERIF}`;
    ctx.fillText('노래방 예약 총무', 540, 294);
    ctx.fillText('인증서', 540, 380);

    // Gold divider
    ctx.fillStyle = '#c8912a';
    ctx.fillRect(260, 412, 560, 4);
    ctx.fillStyle = '#ff3e9e';
    ctx.fillRect(490, 409, 100, 10);

    // Rank medallion
    const rankGrad = ctx.createRadialGradient(540, 520, 20, 540, 545, 112);
    rankGrad.addColorStop(0, data.rank.color);
    rankGrad.addColorStop(1, '#b92266');
    ctx.beginPath();
    ctx.arc(540, 535, 96, 0, Math.PI * 2);
    ctx.fillStyle = rankGrad;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#9c6e1e';
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText(data.rank.grade, 540, 565);

    // Rank Title & Sub
    ctx.fillStyle = '#1f102e';
    ctx.font = `900 44px ${FONT}`;
    ctx.fillText(data.rank.title, 540, 686);

    ctx.fillStyle = '#5c462c';
    ctx.font = `600 25px ${FONT}`;
    ctx.fillText(data.rank.sub, 540, 730);

    // Score highlight card
    roundRect(ctx, 130, 766, 820, 128, 20);
    ctx.fillStyle = '#1b0f30';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d4a23d';
    ctx.stroke();

    ctx.fillStyle = '#d9c9f5';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('60초 초스피드 예약 최종 점수', 540, 810);
    ctx.fillStyle = '#2cf4e7';
    ctx.font = `900 62px ${FONT}`;
    ctx.fillText(`${data.score.toLocaleString()}점`, 540, 872);

    if (data.isNewBest) {
      roundRect(ctx, 745, 782, 178, 40, 20);
      ctx.fillStyle = '#ffbe3b';
      ctx.fill();
      ctx.fillStyle = '#231000';
      ctx.font = `900 20px ${FONT}`;
      ctx.fillText('★ 신기록 달성', 834, 809);
    }

    // Stats Grid (2x3)
    const statItems = [
      ['완료 곡 수', `${data.cleared}곡`],
      ['최대 콤보', `${data.maxCombo}`],
      ['정확도', `${data.accuracy}%`],
      ['무오타 완벽', `${data.perfectClears}회`],
      ['오타 / 실수', `${data.mistakes}회`],
      ['돌발 변수 돌파', `${data.twistsSurvived}회`]
    ];
    const startX = 130;
    const startY = 922;
    const cellW = 260;
    const cellH = 88;
    const gap = 20;

    statItems.forEach(([k, v], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = startX + col * (cellW + gap);
      const y = startY + row * (cellH + 14);
      roundRect(ctx, x, y, cellW, cellH, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(156,110,30,0.38)';
      ctx.stroke();

      ctx.fillStyle = '#6c5434';
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(k, x + cellW / 2, y + 32);
      ctx.fillStyle = '#24140a';
      ctx.font = `900 32px ${FONT}`;
      ctx.fillText(v, x + cellW / 2, y + 71);
    });

    // Citation paragraph
    ctx.fillStyle = '#3c2a19';
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('위 사람은 빽빽한 노래방 리모컨과 배터리 방전·버튼 흐려짐', 540, 1138);
    ctx.fillText('속에서도 60초간 친구들의 예약을 지켜냈음을 인증합니다.', 540, 1172);

    // Date & Signature line
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4e3924';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`발급일  ${data.dateText}`, 136, 1244);
    ctx.fillStyle = '#8b6a3b';
    ctx.font = `700 21px ${FONT}`;
    ctx.fillText('memezip.me · 노래방 리모컨 60초 챌린지', 136, 1274);

    // Korean square red stamp (직인)
    ctx.save();
    ctx.translate(888, 1234);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#c4212a';
    ctx.lineWidth = 7;
    roundRect(ctx, -50, -50, 100, 100, 10);
    ctx.stroke();
    ctx.lineWidth = 2;
    roundRect(ctx, -40, -40, 80, 80, 6);
    ctx.stroke();
    ctx.fillStyle = '#c4212a';
    ctx.textAlign = 'center';
    ctx.font = `900 31px ${SERIF}`;
    ctx.fillText('총무', 0, -7);
    ctx.fillText('인증', 0, 29);
    ctx.restore();

    return canvas.toDataURL('image/png');
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function downloadCertificate() {
    if (!state.certDataUrl && state.lastResultData) {
      state.certDataUrl = generateCertificatePng(state.lastResultData);
    }
    if (!state.certDataUrl) return;
    const link = document.createElement('a');
    link.href = state.certDataUrl;
    link.download = 'karaoke-remote-certificate.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    el.resultNote.textContent = '인증서 PNG(1080×1350) 저장을 요청했어요!';
  }

  function openCertPreview() {
    if (!state.certDataUrl && state.lastResultData) {
      state.certDataUrl = generateCertificatePng(state.lastResultData);
    }
    if (!state.certDataUrl) return;
    el.certPreviewImg.src = state.certDataUrl;
    el.certOverlay.hidden = false;
  }

  async function copyScoreSummary() {
    const d = state.lastResultData;
    if (!d) return;
    const text = `[노래방 리모컨 60초 챌린지] ${d.rank.grade}등급 「${d.rank.title}」\n점수: ${d.score.toLocaleString()}점 | 완료 ${d.cleared}곡 | 최대콤보 ${d.maxCombo} | 정확도 ${d.accuracy}%\nmemezip.me`;
    try {
      await navigator.clipboard.writeText(text);
      el.resultNote.textContent = '기록 텍스트를 클립보드에 복사했어요!';
    } catch {
      el.resultNote.textContent = '복사가 제한된 환경이에요. 인증서 PNG로 저장해 보세요!';
    }
  }

  // Event Binding
  function bindEvents() {
    el.startBtn.addEventListener('click', startGame);
    el.retryBtn.addEventListener('click', startGame);
    el.restartTopBtn.addEventListener('click', () => {
      if (state.phase === 'title') return;
      startGame();
    });
    el.muteBtn.addEventListener('click', () => {
      sound.muted = !sound.muted;
      saveMuted(sound.muted);
      updateMuteUI();
      if (!sound.muted) sound.digit(5);
    });

    el.batteryBtn.addEventListener('click', slapBattery);
    el.twistActionBtn.addEventListener('click', slapBattery);

    el.downloadCertBtn.addEventListener('click', downloadCertificate);
    el.downloadCertModalBtn.addEventListener('click', downloadCertificate);
    el.previewCertBtn.addEventListener('click', openCertPreview);
    el.copyScoreBtn.addEventListener('click', copyScoreSummary);
    el.closeCertBtn.addEventListener('click', () => { el.certOverlay.hidden = true; });
    el.closeCertFooterBtn.addEventListener('click', () => { el.certOverlay.hidden = true; });

    // Remote buttons (digits, key/tempo, actions)
    document.querySelectorAll('.r-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const keyId = btn.dataset.keyId;
        if (btn.dataset.digit !== undefined) {
          pressRemoteKey(keyId, () => handleDigit(btn.dataset.digit));
          return;
        }
        const act = btn.dataset.action;
        if (act === 'backspace') pressRemoteKey(keyId, handleBackspace);
        else if (act === 'clear') pressRemoteKey(keyId, handleClear);
        else if (act === 'key-down') pressRemoteKey(keyId, () => handleKeyShift(-1));
        else if (act === 'key-up') pressRemoteKey(keyId, () => handleKeyShift(1));
        else if (act === 'tempo-down') pressRemoteKey(keyId, () => handleTempoShift(-1));
        else if (act === 'tempo-up') pressRemoteKey(keyId, () => handleTempoShift(1));
        else if (act === 'cancel') pressRemoteKey(keyId, handleCancel);
        else if (act === 'reserve') pressRemoteKey(keyId, () => handleSubmit('reserve'));
        else if (act === 'priority') pressRemoteKey(keyId, () => handleSubmit('priority'));
      });
    });

    document.querySelectorAll('.f-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.phase === 'playing') handleFlavor(btn.dataset.flavor);
        else sound.digit(3);
      });
    });

    // Keyboard Support (PC)
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;

      if (k === 'm' || k === 'M') {
        sound.muted = !sound.muted;
        saveMuted(sound.muted);
        updateMuteUI();
        return;
      }

      if (state.phase === 'title') {
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (state.phase === 'ended') {
        if (k === 'Escape' && !el.certOverlay.hidden) {
          el.certOverlay.hidden = true;
        }
        return;
      }

      if (/^[0-9]$/.test(k)) {
        e.preventDefault();
        pressRemoteKey(`d${k}`, () => handleDigit(k));
      } else if (k === 'Backspace') {
        e.preventDefault();
        pressRemoteKey('back', handleBackspace);
      } else if (k === 'Escape' || k === 'c' || k === 'C') {
        e.preventDefault();
        pressRemoteKey('clear', handleClear);
      } else if (k === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) pressRemoteKey('priority', () => handleSubmit('priority'));
        else pressRemoteKey('reserve', () => handleSubmit('reserve'));
      } else if (k === 'p' || k === 'P') {
        e.preventDefault();
        pressRemoteKey('priority', () => handleSubmit('priority'));
      } else if (k === 'x' || k === 'X' || k === 'Delete') {
        e.preventDefault();
        pressRemoteKey('cancel', handleCancel);
      } else if (k === 'ArrowDown' || k === '-' || k === '[') {
        e.preventDefault();
        pressRemoteKey('key-down', () => handleKeyShift(-1));
      } else if (k === 'ArrowUp' || k === '=' || k === '+' || k === ']') {
        e.preventDefault();
        pressRemoteKey('key-up', () => handleKeyShift(1));
      } else if (k === 'ArrowLeft' || k === ',') {
        e.preventDefault();
        pressRemoteKey('tempo-down', () => handleTempoShift(-1));
      } else if (k === 'ArrowRight' || k === '.') {
        e.preventDefault();
        pressRemoteKey('tempo-up', () => handleTempoShift(1));
      } else if (k === ' ' || k === 'r' || k === 'R') {
        e.preventDefault();
        slapBattery();
      }
    });
  }

  // Initial Boot
  function init() {
    updateMuteUI();
    updateBestUI();
    seedInitialQueue();
    buildMission();
    el.monitorStatus.textContent = '예약 대기 중';
    bindEvents();
    renderAll();
  }

  init();
})();
