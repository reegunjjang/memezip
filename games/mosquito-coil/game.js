/* ─────────────────────────────────────────────────────────
   모기향 나선 분리 챌린지 · Core Game Engine
   순수 바닐라 JS · 외부 요청 0건 · Web Audio API · Canvas 2D
   ───────────────────────────────────────────────────────── */
(() => {
  'use strict';

  // ── Storage Keys ──────────────────────────────────────
  const BEST_KEY = 'mosquito_coil_best_v1';
  const MUTE_KEY = 'mosquito_coil_muted_v1';

  // ── Round Configurations (5 Escalating Summer-Night Challenges) ──
  const ROUNDS = [
    {
      id: 1,
      badge: 'R1',
      name: '평상 위 기본향',
      trait: '균일한 저항 · 감 잡기',
      tableStyle: 'porch',
      turns: 2.5,
      coilWidth: 13.5,
      coilColorA: ['#23492c', '#3d7c4a', '#6cb278'],
      coilColorB: ['#285234', '#468a54', '#7bc484'],
      timeLimit: 28,
      baseSpeed: 0.24,        // progress/sec on steady hold
      tensionRise: 18,        // tension/sec on steady hold
      tensionCool: 34,        // tension/sec when resting
      calmCoolBonus: 26,      // extra cooling when actively calming
      errorSensitivity: 1.0,  // off-track multiplier
      speedSensitivity: 1.0,  // fast-drag multiplier
      stickyMode: false,
      wobbleMode: false,
      knots: [0.36, 0.72],
      clearHeading: '평상 위 기본향 완벽 분리!',
      tip: '손가락·마우스로 <b>반짝이는 점</b>을 따라 돌리거나 <b>스페이스바</b>를 길게 눌러 보세요'
    },
    {
      id: 2,
      badge: 'R2',
      name: '바짝 마른 향',
      trait: '바삭하고 잘 부러짐 (장력↑)',
      tableStyle: 'porch_dry',
      turns: 2.75,
      coilWidth: 12.2,
      coilColorA: ['#324d27', '#567c3e', '#8cb068'],
      coilColorB: ['#3b5a2e', '#628a48', '#9bc275'],
      timeLimit: 30,
      baseSpeed: 0.225,
      tensionRise: 27,
      tensionCool: 29,
      calmCoolBonus: 28,
      errorSensitivity: 1.35,
      speedSensitivity: 1.35,
      stickyMode: false,
      wobbleMode: false,
      knots: [0.28, 0.56, 0.82],
      clearHeading: '바삭한 모기향 무사히 통과!',
      tip: '<b>바짝 말라</b> 장력이 빨리 오릅니다. 60% 넘으면 잠깐 쉬어가세요!'
    },
    {
      id: 3,
      badge: 'R3',
      name: '장마철 눅눅한 향',
      trait: '끈적한 저항 구간 · 탄성 스파이크',
      tableStyle: 'humid',
      turns: 2.75,
      coilWidth: 12.4,
      coilColorA: ['#163a2a', '#266146', '#4c9472'],
      coilColorB: ['#1a4431', '#2f7253', '#5ba882'],
      timeLimit: 34,
      baseSpeed: 0.215,
      tensionRise: 24,
      tensionCool: 30,
      calmCoolBonus: 30,
      errorSensitivity: 1.15,
      speedSensitivity: 1.2,
      stickyMode: true,
      wobbleMode: false,
      knots: [0.22, 0.45, 0.67, 0.86],
      clearHeading: '눅눅한 끈적함까지 깔끔 분리!',
      tip: '빗방울 묻은 <b>어두운 매듭</b> 구간에서는 천천히 끊어서 떼세요!'
    },
    {
      id: 4,
      badge: 'R4',
      name: '극세 고급향',
      trait: '얇은 나선 · 좁은 허용 폭',
      tableStyle: 'artisan',
      turns: 3.1,
      coilWidth: 9.2,
      coilColorA: ['#1c3d28', '#336b46', '#67a679'],
      coilColorB: ['#21472f', '#3c7a52', '#78ba8a'],
      timeLimit: 36,
      baseSpeed: 0.20,
      tensionRise: 26,
      tensionCool: 28,
      calmCoolBonus: 32,
      errorSensitivity: 1.85,
      speedSensitivity: 1.45,
      stickyMode: false,
      wobbleMode: false,
      knots: [0.24, 0.48, 0.72, 0.90],
      clearHeading: '극세 고급향! 장인의 손길!',
      tip: '<b>나선이 얇아</b> 궤도를 벗어나면 장력이 급상승합니다. 신중하게!'
    },
    {
      id: 5,
      badge: 'R5',
      name: '흔들리는 캠핑 테이블',
      trait: '주기적 테이블 흔들림 + 모기 습격',
      tableStyle: 'camping',
      turns: 3.0,
      coilWidth: 10.6,
      coilColorA: ['#1d422d', '#34734d', '#68b080'],
      coilColorB: ['#234e35', '#3f855b', '#7bc493'],
      timeLimit: 40,
      baseSpeed: 0.21,
      tensionRise: 25,
      tensionCool: 31,
      calmCoolBonus: 34,
      errorSensitivity: 1.45,
      speedSensitivity: 1.35,
      stickyMode: true,
      wobbleMode: true,
      knots: [0.25, 0.50, 0.74, 0.90],
      clearHeading: '전설의 캠핑 야영 완전 정복!',
      tip: '<b>테이블 흔들림 경고</b>가 뜨면 손을 떼거나 진정 버튼으로 버티세요!'
    }
  ];

  // ── DOM References ────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const bgCanvas = $('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  const gameCanvas = $('game-canvas');
  const ctx = gameCanvas.getContext('2d');
  const certPreviewCanvas = $('cert-preview-canvas');
  const certExportCanvas = $('cert-export-canvas');

  const ui = {
    hud: $('hud'),
    hudRound: $('hud-round'),
    hudLives: $('hud-lives'),
    hudScore: $('hud-score'),
    hudComboWrap: $('hud-combo-wrap'),
    hudCombo: $('hud-combo'),
    hudTimerPill: $('hud-timer-pill'),
    hudTimer: $('hud-timer'),
    btnMute: $('btn-mute'),
    btnMuteTitle: $('btn-mute-title'),
    iconSoundOn: $('icon-sound-on'),
    iconSoundOff: $('icon-sound-off'),
    titleSoundOn: $('title-sound-on'),
    titleSoundOff: $('title-sound-off'),
    roundInfo: $('round-info'),
    roundBadge: $('round-badge'),
    roundName: $('round-name'),
    roundTrait: $('round-trait'),
    wobbleAlert: $('wobble-alert'),
    floatingTip: $('floating-tip'),
    dangerVignette: $('danger-vignette'),
    meters: $('meters'),
    tensionStatus: $('tension-status'),
    tensionBarWrap: $('tension-bar-wrap'),
    tensionFill: $('tension-fill'),
    progressValue: $('progress-value'),
    progressBarWrap: $('progress-bar-wrap'),
    progressFill: $('progress-fill'),
    btnHoldPeel: $('btn-hold-peel'),
    btnHoldCalm: $('btn-hold-calm'),
    screenTitle: $('screen-title'),
    titleBestScore: $('title-best-score'),
    titleBestTitle: $('title-best-title'),
    titleBestCombo: $('title-best-combo'),
    btnStart: $('btn-start'),
    screenRoundClear: $('screen-round-clear'),
    clearBadge: $('clear-badge'),
    clearHeading: $('clear-heading'),
    clearStats: $('clear-stats'),
    btnNextRound: $('btn-next-round'),
    snapToast: $('snap-toast'),
    snapDetail: $('snap-detail'),
    screenResult: $('screen-result'),
    resultRankBadge: $('result-rank-badge'),
    resultStatusTag: $('result-status-tag'),
    resultNewBest: $('result-new-best'),
    resultTitleName: $('result-title-name'),
    resultScore: $('result-score'),
    resultRounds: $('result-rounds'),
    resultBest: $('result-best'),
    resultCombo: $('result-combo'),
    resultTime: $('result-time'),
    btnDownloadCert: $('btn-download-cert'),
    btnRetry: $('btn-retry'),
    downloadFeedback: $('download-feedback')
  };

  // ── Web Audio API Procedural Foley Engine ─────────────
  const Sound = {
    ctx: null,
    noiseBuffer: null,
    muted: loadMuted(),
    lastScratchAt: 0,
    lastCreakAt: 0,
    lastBuzzAt: 0,

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    createNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 1.0;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    },

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch (_) {}
      updateMuteUI();
      if (!this.muted) {
        this.unlock();
        this.playClick();
      }
    },

    playClick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    },

    playScratch(tensionRatio, intensity = 1) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastScratchAt < 0.065) return;
      this.lastScratchAt = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const offset = Math.random() * 0.7;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 + tensionRatio * 2000 + Math.random() * 450, now);
      filter.Q.setValueAtTime(3.2 + tensionRatio * 2.5, now);

      const gain = this.ctx.createGain();
      const vol = Math.min(0.11, (0.032 + tensionRatio * 0.05) * intensity);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, offset, 0.09);
    },

    playCreak(tensionRatio) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastCreakAt < 0.16) return;
      this.lastCreakAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const base = 300 + tensionRatio * 460;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.05);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200 + tensionRatio * 800, now);
      filter.Q.setValueAtTime(5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.03 + (tensionRatio - 0.6) * 0.09, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    },

    playSnap() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Crisp wooden snap transient
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      og.gain.setValueAtTime(0.2, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(og);
      og.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // Dry crumble puff
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(900, now);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.ctx.destination);
        src.start(now, 0.1, 0.2);
      }
    },

    playKnotClear(comboCount) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const freq = scale[Math.min(scale.length - 1, comboCount % scale.length)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    },

    playWobbleWarn() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      [0, 0.14].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 190 : 155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(80, now + offset + 0.08);
        gain.gain.setValueAtTime(0.09, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
    },

    playBuzz() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastBuzzAt < 1.8) return;
      this.lastBuzzAt = now;

      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      lfo.frequency.setValueAtTime(34, now);
      lfoGain.gain.setValueAtTime(28, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(640, now);
      filter.Q.setValueAtTime(2.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.45);
      lfo.stop(now + 0.45);
    },

    playRoundClear() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.085;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    },

    playVictoryFanfare() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const melody = [
        [523.25, 0.0],
        [659.25, 0.09],
        [783.99, 0.18],
        [1046.5, 0.28],
        [880.0, 0.42],
        [1046.5, 0.54],
        [1318.5, 0.68]
      ];
      melody.forEach(([f, delay]) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + delay;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }
  };

  // ── Persistent Best Score Helpers ─────────────────────
  function loadMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; }
  }

  function loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: Number(parsed.bestScore) || 0,
          bestCombo: Number(parsed.bestCombo) || 0,
          bestRounds: Number(parsed.bestRounds) || 0,
          bestTitle: String(parsed.bestTitle || '도전 전'),
          totalClears: Number(parsed.totalClears) || 0
        };
      }
    } catch (_) {}
    return { bestScore: 0, bestCombo: 0, bestRounds: 0, bestTitle: '도전 전', totalClears: 0 };
  }

  function saveBest(data) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(data)); } catch (_) {}
  }

  function updateMuteUI() {
    const muted = Sound.muted;
    ui.iconSoundOn.classList.toggle('hidden', muted);
    ui.iconSoundOff.classList.toggle('hidden', !muted);
    ui.titleSoundOn.classList.toggle('hidden', muted);
    ui.titleSoundOff.classList.toggle('hidden', !muted);
  }

  // ── Rank Evaluator ────────────────────────────────────
  function computeRank(roundsCleared, snaps, score) {
    if (roundsCleared === 5 && snaps === 0 && score >= 8200) {
      return { rank: 'S+', title: '전설의 무파손 장인', motto: '올여름 모든 모기향은 이 손끝 앞에 복종합니다.' };
    }
    if (roundsCleared === 5 && snaps === 0) {
      return { rank: 'S', title: '모기향 분리 장인', motto: '사각사각 완벽한 리듬! 한 톨의 부스러기도 허용치 않았습니다.' };
    }
    if (roundsCleared === 5) {
      return { rank: 'A', title: '여름밤 분리 고수', motto: '흔들리는 야영 테이블까지 돌파한 믿음직한 손끝입니다.' };
    }
    if (roundsCleared >= 3) {
      return { rank: 'B', title: '평상 위 섬세한 손끝', motto: '수박 한 통 얻어먹기 딱 좋은 안정적인 분리 실력입니다.' };
    }
    if (roundsCleared >= 1) {
      return { rank: 'C', title: '조심스러운 캠핑 입문자', motto: '조금만 더 숨을 고르면 장인 반열에 오를 수 있습니다.' };
    }
    return { rank: 'D', title: '모기향 가루 제조기', motto: '똑! 소리는 경쾌했지만 부서진 조각도 불은 잘 붙습니다.' };
  }

  // ── Game State ────────────────────────────────────────
  const LOGICAL_SIZE = 500;
  const CENTER = 250;

  let bestRecord = loadBest();
  let state = {
    mode: 'title',       // title | playing | round_clear | snapped | result
    roundIndex: 0,
    roundsCleared: 0,
    lives: 3,
    score: 0,
    combo: 0,
    maxCombo: 0,
    snapsTotal: 0,
    roundSnaps: 0,
    progress: 0,         // 0..1
    tension: 0,          // 0..100
    peakTensionRound: 0,
    roundTimeLeft: 28,
    totalElapsed: 0,
    roundElapsed: 0,
    separationBloom: 0,  // 0..1 for round clear split animation
    screenShake: 0,
    snapTimer: 0,
    clearAutoTimer: 0,
    lastClearSummary: null,
    isNewBest: false,
    passedKnots: new Set(),
    stickyPhase: 0,
    wobbleState: 'calm', // calm | warn | shake
    wobbleTimer: 3.5,
    wobbleX: 0,
    wobbleY: 0,
    wobbleRot: 0,
    mosquito: { x: 80, y: 70, angle: 0, active: false, swoopT: 0 },
    pointer: { active: false, x: 0, y: 0, lastX: 0, lastY: 0, id: null, smoothVel: 0 },
    keys: { peel: false, calm: false },
    btnPeel: false,
    btnCalm: false,
    crumbs: [],
    floatingTexts: [],
    smokePuffs: [],
    fireflies: [],
    crackSeeds: [],
    lastResultInfo: null
  };

  // Precomputed spiral geometry for current round
  let spiral = {
    pointsA: [],
    pointsB: [],
    seamPoints: [],
    knotIndices: [],
    count: 240,
    r0: 22,
    a: 0.0,
    width: 12
  };

  // Offscreen cached wooden table texture per round style
  const tableCache = new Map();

  // ── Math Helpers ──────────────────────────────────────
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };

  // ── Spiral Geometry Builder ───────────────────────────
  function buildSpiral(round) {
    const turns = round.turns;
    const count = 240;
    const r0 = 22;
    const maxR = 204;
    const thetaMax = turns * Math.PI * 2;
    // Both coils interleaved with pi shift: radial step per turn = 2*pi*a
    // Distance between A(θ) and B(θ) = pi*a
    const a = (maxR - r0) / (thetaMax + Math.PI);

    const pointsA = [];
    const pointsB = [];
    const seamPoints = [];

    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const theta = u * thetaMax;
      const rA = r0 + a * theta;
      // Companion spiral offset by +pi radians (sits snugly between A loops)
      const rB = r0 + a * (theta + Math.PI * 0.96);
      const xA = CENTER + Math.cos(theta) * rA;
      const yA = CENTER + Math.sin(theta) * rA;
      const xB = CENTER + Math.cos(theta + Math.PI) * (r0 + a * theta);
      const yB = CENTER + Math.sin(theta + Math.PI) * (r0 + a * theta);

      // Seam midpoint lies between A(theta) and next B loop
      const rSeam = r0 + a * (theta + Math.PI * 0.5);
      const sx = CENTER + Math.cos(theta) * rSeam;
      const sy = CENTER + Math.sin(theta) * rSeam;
      const tx = -Math.sin(theta) * rSeam + Math.cos(theta) * a;
      const ty = Math.cos(theta) * rSeam + Math.sin(theta) * a;
      const tLen = Math.hypot(tx, ty) || 1;

      pointsA.push({ x: xA, y: yA, theta, r: rA, u });
      pointsB.push({ x: xB, y: yB, theta: theta + Math.PI, r: r0 + a * theta, u });
      seamPoints.push({
        x: sx, y: sy,
        r: rSeam, rB,
        tx: tx / tLen, ty: ty / tLen,
        nx: Math.cos(theta), ny: Math.sin(theta),
        theta, u
      });
    }

    const knotIndices = round.knots.map((k) => clamp(Math.round(k * (count - 1)), 12, count - 10));

    // Prevent adjacent coil turns from ever overlapping regardless of round turn count
    const radialGap = Math.PI * a;
    const safeWidth = Math.min(round.coilWidth, radialGap * 0.86);

    spiral = {
      pointsA,
      pointsB,
      seamPoints,
      knotIndices,
      count,
      r0,
      a,
      width: safeWidth
    };
  }

  function getSeamPointAt(u) {
    const idxFloat = clamp(u, 0, 1) * (spiral.count - 1);
    const i0 = Math.floor(idxFloat);
    const i1 = Math.min(spiral.count - 1, i0 + 1);
    const t = idxFloat - i0;
    const p0 = spiral.seamPoints[i0];
    const p1 = spiral.seamPoints[i1];
    return {
      x: lerp(p0.x, p1.x, t),
      y: lerp(p0.y, p1.y, t),
      tx: lerp(p0.tx, p1.tx, t),
      ty: lerp(p0.ty, p1.ty, t),
      nx: lerp(p0.nx, p1.nx, t),
      ny: lerp(p0.ny, p1.ny, t),
      theta: lerp(p0.theta, p1.theta, t)
    };
  }

  // ── Procedural Wooden Table Texture Cache ─────────────
  function getTableCanvas(style) {
    if (tableCache.has(style)) return tableCache.get(style);
    const c = document.createElement('canvas');
    c.width = LOGICAL_SIZE;
    c.height = LOGICAL_SIZE;
    const tctx = c.getContext('2d');

    const palettes = {
      porch:     { base: '#634129', plankAlt: '#563721', grain: 'rgba(34,18,8,0.2)',  rim: '#2d1a0d' },
      porch_dry: { base: '#785233', plankAlt: '#6b472a', grain: 'rgba(42,22,8,0.18)', rim: '#382110' },
      humid:     { base: '#403429', plankAlt: '#352b22', grain: 'rgba(15,12,8,0.26)', rim: '#1d1611' },
      artisan:   { base: '#4b3123', plankAlt: '#40281b', grain: 'rgba(20,11,6,0.25)', rim: '#26170f' },
      camping:   { base: '#475447', plankAlt: '#3c483c', grain: 'rgba(20,28,20,0.22)', rim: '#202820' }
    };
    const pal = palettes[style] || palettes.porch;

    tctx.fillStyle = pal.base;
    tctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    // Horizontal wood planks or aluminum camp slats
    const plankCount = style === 'camping' ? 7 : 5;
    const ph = LOGICAL_SIZE / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const y = i * ph;
      tctx.fillStyle = i % 2 === 0 ? pal.base : pal.plankAlt;
      tctx.fillRect(0, y, LOGICAL_SIZE, ph);

      // Subtle woodgrain lines
      tctx.strokeStyle = pal.grain;
      tctx.lineWidth = 1.4;
      for (let g = 0; g < 11; g++) {
        const gy = y + ((g + 0.5) / 11) * ph + (Math.sin(i * 3 + g) * 3);
        tctx.beginPath();
        tctx.moveTo(0, gy);
        for (let x = 0; x <= LOGICAL_SIZE; x += 25) {
          tctx.lineTo(x, gy + Math.sin(x * 0.018 + g * 1.4 + i) * 3.5);
        }
        tctx.stroke();
      }

      // Plank seam groove
      tctx.fillStyle = 'rgba(0,0,0,0.28)';
      tctx.fillRect(0, y, LOGICAL_SIZE, 2.5);
      tctx.fillStyle = 'rgba(255,235,200,0.06)';
      tctx.fillRect(0, y + 2.5, LOGICAL_SIZE, 1.5);
    }

    // Subtle mat/coaster underneath the coil
    if (style === 'artisan') {
      // Brass-ringed dark lacquer coaster
      tctx.save();
      tctx.beginPath();
      tctx.arc(CENTER, CENTER, 224, 0, Math.PI * 2);
      tctx.fillStyle = 'rgba(22, 16, 13, 0.55)';
      tctx.fill();
      tctx.lineWidth = 4;
      tctx.strokeStyle = 'rgba(218, 178, 92, 0.55)';
      tctx.stroke();
      tctx.lineWidth = 1.5;
      tctx.beginPath();
      tctx.arc(CENTER, CENTER, 214, 0, Math.PI * 2);
      tctx.strokeStyle = 'rgba(218, 178, 92, 0.28)';
      tctx.stroke();
      tctx.restore();
    } else if (style === 'camping') {
      // Canvas camp tray mat with stitched border
      tctx.save();
      tctx.beginPath();
      tctx.arc(CENTER, CENTER, 224, 0, Math.PI * 2);
      tctx.fillStyle = 'rgba(30, 38, 30, 0.5)';
      tctx.fill();
      tctx.setLineDash([7, 5]);
      tctx.lineWidth = 2.5;
      tctx.strokeStyle = 'rgba(232, 208, 146, 0.45)';
      tctx.stroke();
      tctx.restore();
    } else {
      // Round bamboo/vintage tray shadow
      tctx.save();
      tctx.beginPath();
      tctx.arc(CENTER, CENTER, 224, 0, Math.PI * 2);
      const rg = tctx.createRadialGradient(CENTER - 30, CENTER - 30, 40, CENTER, CENTER, 224);
      rg.addColorStop(0, 'rgba(255, 228, 175, 0.08)');
      rg.addColorStop(1, 'rgba(18, 10, 4, 0.38)');
      tctx.fillStyle = rg;
      tctx.fill();
      tctx.lineWidth = 3;
      tctx.strokeStyle = 'rgba(255, 212, 121, 0.16)';
      tctx.stroke();
      tctx.restore();
    }

    // Damp condensation drops for Round 3 (humid)
    if (style === 'humid') {
      for (let d = 0; d < 28; d++) {
        const dx = (Math.sin(d * 73.1) * 0.5 + 0.5) * LOGICAL_SIZE;
        const dy = (Math.cos(d * 41.7) * 0.5 + 0.5) * LOGICAL_SIZE;
        const dr = 2 + (d % 4) * 1.4;
        tctx.beginPath();
        tctx.arc(dx, dy, dr, 0, Math.PI * 2);
        tctx.fillStyle = 'rgba(170, 220, 210, 0.16)';
        tctx.fill();
        tctx.beginPath();
        tctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.35, 0, Math.PI * 2);
        tctx.fillStyle = 'rgba(240, 255, 255, 0.25)';
        tctx.fill();
      }
    }

    // Warm summer lantern radial lighting + dark rim vignette
    const lg = tctx.createRadialGradient(CENTER - 65, CENTER - 85, 20, CENTER, CENTER, 340);
    lg.addColorStop(0, 'rgba(255, 218, 130, 0.22)');
    lg.addColorStop(0.55, 'rgba(255, 190, 95, 0.04)');
    lg.addColorStop(1, 'rgba(10, 12, 10, 0.54)');
    tctx.fillStyle = lg;
    tctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    tableCache.set(style, c);
    return c;
  }

  // ── Background Fireflies ──────────────────────────────
  function initFireflies() {
    state.fireflies = [];
    for (let i = 0; i < 22; i++) {
      state.fireflies.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.015,
        vy: (Math.random() - 0.5) * 0.012 - 0.004,
        phase: Math.random() * Math.PI * 2,
        size: 1.5 + Math.random() * 2.8
      });
    }
  }

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    bgCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rect = gameCanvas.getBoundingClientRect();
    const size = Math.max(200, Math.floor(Math.min(rect.width || 500, rect.height || 500) * dpr));
    if (gameCanvas.width !== size || gameCanvas.height !== size) {
      gameCanvas.width = size;
      gameCanvas.height = size;
    }
    const scale = gameCanvas.width / LOGICAL_SIZE;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  // ── Particles & Floating Text ─────────────────────────
  function spawnCrumbs(x, y, count, color = '#4f915c', burst = 1) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (35 + Math.random() * 145) * burst;
      state.crumbs.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20 * burst,
        size: 2 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 0.9,
        color: i % 3 === 0 ? '#8bc792' : i % 3 === 1 ? color : '#2b5735'
      });
    }
  }

  function spawnFloatText(x, y, text, color = '#ffe08a', size = 18) {
    state.floatingTexts.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
  }

  function addSmokePuff(x, y) {
    state.smokePuffs.push({
      x: x + (Math.random() - 0.5) * 6,
      y,
      vx: (Math.random() - 0.5) * 12,
      vy: -22 - Math.random() * 18,
      r: 5 + Math.random() * 5,
      life: 2.2,
      maxLife: 2.2
    });
  }

  // ── Round Lifecycle ───────────────────────────────────
  function refreshTitleBest() {
    bestRecord = loadBest();
    ui.titleBestScore.textContent = `${bestRecord.bestScore.toLocaleString()}점`;
    ui.titleBestTitle.textContent = bestRecord.bestTitle || '도전 전';
    ui.titleBestCombo.textContent = `${bestRecord.bestCombo}`;
  }

  function renderLives() {
    ui.hudLives.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const span = document.createElement('span');
      span.className = 'life-coil' + (i >= state.lives ? ' lost' : '');
      ui.hudLives.appendChild(span);
    }
  }

  function updateHUD() {
    const r = ROUNDS[state.roundIndex];
    ui.hudRound.textContent = `${r.id}/${ROUNDS.length}`;
    ui.hudScore.textContent = Math.floor(state.score).toLocaleString();

    if (state.combo >= 1) {
      ui.hudComboWrap.classList.remove('hidden');
      ui.hudCombo.textContent = `x${state.combo}`;
    } else {
      ui.hudComboWrap.classList.add('hidden');
    }

    const t = Math.max(0, state.roundTimeLeft);
    ui.hudTimer.textContent = `${t.toFixed(1)}s`;
    ui.hudTimerPill.classList.toggle('urgent', t <= 7 && state.mode === 'playing');

    renderLives();

    // Tension meter
    const ten = clamp(state.tension, 0, 100);
    ui.tensionFill.style.width = `${ten.toFixed(1)}%`;
    ui.tensionBarWrap.setAttribute('aria-valuenow', Math.round(ten));
    let statusClass = 'safe';
    let statusText = `안정 ${Math.round(ten)}%`;
    if (ten >= 82) {
      statusClass = 'danger';
      statusText = `위험! 곧 똑! ${Math.round(ten)}%`;
      ui.tensionFill.style.background = 'linear-gradient(90deg, #ff7e47 0%, #ff4742 100%)';
      ui.tensionFill.style.boxShadow = '0 0 14px rgba(255, 75, 68, 0.72)';
    } else if (ten >= 60) {
      statusClass = 'warn';
      statusText = `긴장 ${Math.round(ten)}%`;
      ui.tensionFill.style.background = 'linear-gradient(90deg, #e5c64b 0%, #ff9838 100%)';
      ui.tensionFill.style.boxShadow = '0 0 12px rgba(255, 178, 72, 0.55)';
    } else {
      ui.tensionFill.style.background = 'linear-gradient(90deg, #3bbf6d 0%, #86e06b 100%)';
      ui.tensionFill.style.boxShadow = '0 0 10px rgba(110, 224, 142, 0.45)';
    }
    ui.tensionStatus.className = `meter-value ${statusClass}`;
    ui.tensionStatus.textContent = statusText;

    // Danger vignette
    const vig = ten > 60 ? clamp((ten - 60) / 38, 0, 0.92) : 0;
    ui.dangerVignette.style.opacity = state.mode === 'playing' ? vig.toFixed(2) : '0';

    // Progress meter
    const pct = Math.round(clamp(state.progress, 0, 1) * 100);
    ui.progressFill.style.width = `${pct}%`;
    ui.progressBarWrap.setAttribute('aria-valuenow', pct);
    ui.progressValue.textContent = `${pct}%`;

    // Tip disappears cleanly after progress > 15%
    if (state.mode === 'playing' && state.progress < 0.14) {
      ui.floatingTip.classList.remove('hidden');
    } else {
      ui.floatingTip.classList.add('hidden');
    }

    // Wobble alert badge
    ui.wobbleAlert.classList.toggle(
      'hidden',
      !(state.mode === 'playing' && r.wobbleMode && state.wobbleState !== 'calm')
    );
    if (r.wobbleMode && state.wobbleState === 'shake') {
      ui.wobbleAlert.textContent = '테이블 흔들리는 중! 손 떼세요!';
    } else {
      ui.wobbleAlert.textContent = '테이블 흔들림 주의!';
    }
  }

  function setupRound(index, keepRoundSnaps = false) {
    state.roundIndex = index;
    const r = ROUNDS[index];
    buildSpiral(r);
    state.progress = 0;
    state.tension = 0;
    state.peakTensionRound = 0;
    state.roundTimeLeft = r.timeLimit;
    state.roundElapsed = 0;
    state.separationBloom = 0;
    state.passedKnots = new Set();
    state.stickyPhase = Math.random() * Math.PI * 2;
    state.wobbleState = 'calm';
    state.wobbleTimer = 2.6;
    state.wobbleX = 0;
    state.wobbleY = 0;
    state.wobbleRot = 0;
    state.mosquito = { x: 80, y: 80, angle: 0, active: r.wobbleMode, swoopT: 0 };
    if (!keepRoundSnaps) state.roundSnaps = 0;
    state.pointer.active = false;
    state.pointer.smoothVel = 0;
    state.keys.peel = false;
    state.btnPeel = false;
    state.btnCalm = false;
    ui.btnHoldPeel.classList.remove('active');
    ui.btnHoldCalm.classList.remove('active');

    ui.roundBadge.textContent = r.badge;
    ui.roundName.textContent = r.name;
    ui.roundTrait.textContent = r.trait;
    ui.floatingTip.innerHTML = r.tip;

    state.crackSeeds = [];
    for (let i = 0; i < 6; i++) state.crackSeeds.push(Math.random());

    state.mode = 'playing';
    ui.snapToast.classList.add('hidden');
    ui.screenRoundClear.classList.add('hidden');
    updateHUD();
  }

  function startNewGame() {
    Sound.unlock();
    Sound.playClick();
    state.roundIndex = 0;
    state.roundsCleared = 0;
    state.lives = 3;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.snapsTotal = 0;
    state.roundSnaps = 0;
    state.totalElapsed = 0;
    state.isNewBest = false;
    state.crumbs = [];
    state.floatingTexts = [];
    state.lastResultInfo = null;

    ui.screenTitle.classList.add('hidden');
    ui.screenResult.classList.add('hidden');
    ui.screenRoundClear.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.roundInfo.classList.remove('hidden');
    ui.meters.classList.remove('hidden');
    ui.downloadFeedback.classList.add('hidden');

    resizeCanvases();
    setupRound(0, false);
  }

  // ── Core Gameplay Step (Fixed-clamped dt) ─────────────
  function advanceSeparation(deltaProgress, tensionDelta, pos) {
    if (state.mode !== 'playing') return;
    const r = ROUNDS[state.roundIndex];
    const prevP = state.progress;
    state.progress = clamp(state.progress + deltaProgress, 0, 1);

    // Sticky resistance modulation for Round 3 / 5
    let extraTension = 0;
    if (r.stickyMode && deltaProgress > 0.0005) {
      const wave = Math.sin(state.progress * Math.PI * 10 + state.stickyPhase);
      if (wave > 0.55) {
        extraTension = (wave - 0.55) * 44 * deltaProgress * 6;
      }
    }

    // Wobble penalty while peeling on Round 5
    if (r.wobbleMode && state.wobbleState === 'shake' && deltaProgress > 0.0005) {
      extraTension += 95 * deltaProgress * 2.2;
      if (Math.random() < 0.25) {
        spawnFloatText(pos.x, pos.y - 26, '흔들!', '#ff896e', 16);
      }
    }

    state.tension = clamp(state.tension + tensionDelta + extraTension, 0, 100);
    if (state.tension > state.peakTensionRound) state.peakTensionRound = state.tension;

    if (deltaProgress > 0.0008) {
      Sound.playScratch(state.tension / 100, clamp(deltaProgress * 120, 0.5, 1.4));
      if (Math.random() < 0.28) {
        spawnCrumbs(pos.x, pos.y, 1, r.coilColorA[1], 0.45);
      }
      // Score drip for smooth separation
      state.score += deltaProgress * 600;
    }

    if (state.tension > 66) {
      Sound.playCreak(state.tension / 100);
    }

    // Check sticky knot checkpoints!
    for (let k = 0; k < r.knots.length; k++) {
      const knotU = r.knots[k];
      if (!state.passedKnots.has(k) && prevP < knotU && state.progress >= knotU) {
        state.passedKnots.add(k);
        state.combo += 1;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        const knotBonus = state.tension < 78 ? 150 : 75;
        state.score += knotBonus;
        Sound.playKnotClear(state.combo);
        const kp = getSeamPointAt(knotU);
        spawnCrumbs(kp.x, kp.y, 10, '#ffd479', 0.8);
        spawnFloatText(
          kp.x, kp.y - 18,
          state.tension < 78 ? `사각! +${knotBonus}` : `통과! +${knotBonus}`,
          state.tension < 78 ? '#ffe08a' : '#b7e8b5',
          17
        );
      }
    }

    if (state.tension >= 100) {
      triggerSnap(pos);
      return;
    }

    if (state.progress >= 1) {
      triggerRoundClear();
    }
  }

  function triggerSnap(pos) {
    state.mode = 'snapped';
    state.lives -= 1;
    state.snapsTotal += 1;
    state.roundSnaps += 1;
    state.combo = 0;
    state.screenShake = 14;
    state.snapTimer = 1.25;
    state.pointer.active = false;
    state.keys.peel = false;
    state.btnPeel = false;
    ui.btnHoldPeel.classList.remove('active');

    Sound.playSnap();
    const r = ROUNDS[state.roundIndex];
    spawnCrumbs(pos.x, pos.y, 28, r.coilColorA[1], 1.4);
    spawnFloatText(pos.x, pos.y - 20, '똑!', '#ff6b63', 30);

    if (state.lives > 0) {
      ui.snapDetail.textContent = `콤보 초기화 · 남은 기회 ${state.lives}개 (다시 교체 중...)`;
    } else {
      ui.snapDetail.textContent = '모든 모기향이 부러졌습니다... 결과 집계 중!';
    }
    ui.snapToast.classList.remove('hidden');
    updateHUD();
  }

  function triggerRoundClear() {
    state.mode = 'round_clear';
    state.roundsCleared = state.roundIndex + 1;
    state.separationBloom = 0;
    state.pointer.active = false;
    state.keys.peel = false;
    state.btnPeel = false;
    ui.btnHoldPeel.classList.remove('active');

    const r = ROUNDS[state.roundIndex];
    const speedBonus = Math.round(state.roundTimeLeft * 25);
    const noBreakBonus = state.roundSnaps === 0 ? 400 : 0;
    const calmBonus = state.peakTensionRound < 65 ? 300 : 0;

    if (state.roundSnaps === 0) {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    }
    const comboBonus = state.combo * 80;
    const roundTotal = 600 + speedBonus + noBreakBonus + calmBonus + comboBonus;
    state.score += roundTotal;

    const cp = getSeamPointAt(1);
    spawnCrumbs(CENTER, CENTER, 22, '#ffe08a', 1.25);
    spawnCrumbs(cp.x, cp.y, 16, '#8ee8a0', 1.1);
    for (let i = 0; i < 6; i++) addSmokePuff(CENTER - 55, CENTER - 35);

    const isFinal = state.roundIndex >= ROUNDS.length - 1;
    if (isFinal) {
      Sound.playVictoryFanfare();
    } else {
      Sound.playRoundClear();
    }

    ui.clearBadge.textContent = `${r.badge} ${r.name} 깔끔 분리!`;
    ui.clearHeading.textContent = r.clearHeading;
    ui.clearStats.innerHTML = `
      <div class="clear-stat-row"><span>기본 분리 점수</span><strong>+600</strong></div>
      <div class="clear-stat-row"><span>남은 시간 보너스</span><strong>+${speedBonus}</strong></div>
      ${noBreakBonus > 0 ? `<div class="clear-stat-row"><span>무파손 클리어 보너스</span><strong>+${noBreakBonus}</strong></div>` : ''}
      ${calmBonus > 0 ? `<div class="clear-stat-row"><span>신중함 보너스 (장력&lt;65%)</span><strong>+${calmBonus}</strong></div>` : ''}
      <div class="clear-stat-row"><span>콤보 보너스 (x${state.combo})</span><strong>+${comboBonus}</strong></div>
    `;
    ui.btnNextRound.textContent = isFinal ? '장인 인증서 확인하기 →' : `다음 라운드 (${ROUNDS[state.roundIndex + 1].name}) →`;
    ui.screenRoundClear.classList.remove('hidden');
    state.clearAutoTimer = 0;
    updateHUD();
  }

  function finishGame(reason = 'complete') {
    state.mode = 'result';
    ui.screenRoundClear.classList.add('hidden');
    ui.snapToast.classList.add('hidden');
    ui.hud.classList.add('hidden');
    ui.roundInfo.classList.add('hidden');
    ui.meters.classList.add('hidden');
    ui.floatingTip.classList.add('hidden');
    ui.dangerVignette.style.opacity = '0';

    const finalScore = Math.round(state.score);
    const rankInfo = computeRank(state.roundsCleared, state.snapsTotal, finalScore);

    // Update persistent best record in localStorage
    const prevBest = loadBest();
    const isNewBest = finalScore > prevBest.bestScore;
    const nextBest = {
      bestScore: Math.max(prevBest.bestScore, finalScore),
      bestCombo: Math.max(prevBest.bestCombo, state.maxCombo),
      bestRounds: Math.max(prevBest.bestRounds, state.roundsCleared),
      bestTitle: isNewBest ? rankInfo.title : (prevBest.bestTitle || rankInfo.title),
      totalClears: prevBest.totalClears + (state.roundsCleared === 5 ? 1 : 0)
    };
    saveBest(nextBest);
    bestRecord = nextBest;
    state.isNewBest = isNewBest;

    const resultData = {
      score: finalScore,
      bestScore: nextBest.bestScore,
      roundsCleared: state.roundsCleared,
      totalRounds: ROUNDS.length,
      snaps: state.snapsTotal,
      maxCombo: state.maxCombo,
      elapsed: state.totalElapsed,
      rank: rankInfo.rank,
      title: rankInfo.title,
      motto: rankInfo.motto,
      reason,
      dateText: formatKoreanDate(new Date())
    };
    state.lastResultInfo = resultData;

    ui.resultRankBadge.textContent = rankInfo.rank;
    ui.resultStatusTag.textContent =
      state.roundsCleared === 5 ? '5라운드 완주 성공!' :
      reason === 'timeout' ? '시간 초과 종료' : '기회 소진 종료';
    ui.resultNewBest.classList.toggle('hidden', !isNewBest);
    ui.resultTitleName.textContent = rankInfo.title;
    ui.resultScore.textContent = `${finalScore.toLocaleString()}점`;
    ui.resultRounds.textContent = `${state.roundsCleared} / 5`;
    ui.resultBest.textContent = `${nextBest.bestScore.toLocaleString()}점`;
    ui.resultCombo.textContent = `${state.maxCombo}`;
    ui.resultTime.textContent = `${state.totalElapsed.toFixed(1)}s`;

    // Render 1080x1350 export canvas and preview
    drawCertificate(certExportCanvas, resultData);
    const pctx = certPreviewCanvas.getContext('2d');
    pctx.clearRect(0, 0, certPreviewCanvas.width, certPreviewCanvas.height);
    pctx.drawImage(certExportCanvas, 0, 0, certPreviewCanvas.width, certPreviewCanvas.height);

    ui.screenResult.classList.remove('hidden');
  }

  function formatKoreanDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}. ${m}. ${day}.`;
  }

  // ── Input Handlers (PC Mouse / Mobile Touch / Keyboard) ──
  function toLogicalCoords(clientX, clientY) {
    const rect = gameCanvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * LOGICAL_SIZE,
      y: ((clientY - rect.top) / (rect.height || 1)) * LOGICAL_SIZE
    };
  }

  function onPointerDown(e) {
    if (state.mode !== 'playing') return;
    Sound.unlock();
    const pos = toLogicalCoords(e.clientX, e.clientY);
    state.pointer.active = true;
    state.pointer.id = e.pointerId;
    state.pointer.x = pos.x;
    state.pointer.y = pos.y;
    state.pointer.lastX = pos.x;
    state.pointer.lastY = pos.y;
    state.pointer.smoothVel = 0;
    try { gameCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function onPointerMove(e) {
    if (!state.pointer.active || state.pointer.id !== e.pointerId || state.mode !== 'playing') return;
    const pos = toLogicalCoords(e.clientX, e.clientY);
    const dx = pos.x - state.pointer.lastX;
    const dy = pos.y - state.pointer.lastY;
    const moveDist = Math.hypot(dx, dy);

    state.pointer.lastX = pos.x;
    state.pointer.lastY = pos.y;
    state.pointer.x = pos.x;
    state.pointer.y = pos.y;

    if (moveDist < 0.8) return;

    const r = ROUNDS[state.roundIndex];
    const bead = getSeamPointAt(state.progress);

    // Projection along the spiral forward tangent
    const proj = dx * bead.tx + dy * bead.ty;
    // Perpendicular off-track error relative to seam tangent
    const perp = Math.abs(dx * bead.nx + dy * bead.ny);
    const distFromBead = Math.hypot(pos.x - bead.x, pos.y - bead.y);

    // Allow generous thumb tracking (either near the bead or directional drag anywhere)
    const isNear = distFromBead < 110;
    const arcLen = Math.max(260, r.turns * 620);

    // Forward movement advances cleanly
    let dProg = 0;
    let dTen = 0;

    if (proj > 0) {
      dProg = (proj / arcLen) * (isNear ? 2.2 : 1.5);
      // Fast drag spike check
      state.pointer.smoothVel = lerp(state.pointer.smoothVel, moveDist, 0.35);
      const speedExcess = Math.max(0, state.pointer.smoothVel - 12.5);
      dTen += speedExcess * 0.65 * r.speedSensitivity;
      // Gentle normal tension per peel step (reward smooth controlled tracing)
      dTen += dProg * 42 * (r.tensionRise / 22);
    }

    // Off-track radial pull increases tension (more forgiving for mobile thumbs)
    if (isNear && perp > 4.5) {
      dTen += (perp - 4.5) * 0.45 * r.errorSensitivity;
    }

    if (dProg > 0 || dTen > 0) {
      advanceSeparation(dProg, dTen, bead);
    }
  }

  function onPointerUp(e) {
    if (state.pointer.id === e.pointerId) {
      state.pointer.active = false;
      state.pointer.id = null;
      state.pointer.smoothVel = 0;
    }
  }

  // Action buttons (ergonomic mobile / PC click-and-hold!)
  function bindHoldButton(btn, keyName) {
    const start = (e) => {
      e.preventDefault();
      Sound.unlock();
      state[keyName] = true;
      btn.classList.add('active');
    };
    const end = () => {
      state[keyName] = false;
      btn.classList.remove('active');
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('pointerleave', end);
  }

  function onKeyDown(e) {
    if (e.code === 'KeyM') {
      Sound.toggleMute();
      return;
    }
    if (state.mode === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      startNewGame();
      return;
    }
    if (state.mode === 'round_clear' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      goNextFromClear();
      return;
    }
    if (state.mode === 'result' && (e.code === 'KeyR' || e.code === 'Enter')) {
      e.preventDefault();
      startNewGame();
      return;
    }
    if (state.mode === 'playing') {
      if (['Space', 'Enter', 'ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        Sound.unlock();
        state.keys.peel = true;
        ui.btnHoldPeel.classList.add('active');
      } else if (['ArrowLeft', 'KeyA', 'ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault();
        state.keys.calm = true;
        ui.btnHoldCalm.classList.add('active');
      }
    }
  }

  function onKeyUp(e) {
    if (['Space', 'Enter', 'ArrowRight', 'KeyD'].includes(e.code)) {
      state.keys.peel = false;
      if (!state.btnPeel) ui.btnHoldPeel.classList.remove('active');
    } else if (['ArrowLeft', 'KeyA', 'ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      state.keys.calm = false;
      if (!state.btnCalm) ui.btnHoldCalm.classList.remove('active');
    }
  }

  function goNextFromClear() {
    Sound.playClick();
    if (state.roundIndex >= ROUNDS.length - 1) {
      finishGame('complete');
    } else {
      setupRound(state.roundIndex + 1, false);
    }
  }

  // ── 1080×1350 Certificate PNG Renderer ────────────────
  function drawCertificate(canvas, info) {
    const W = canvas.width;
    const H = canvas.height;
    const c = canvas.getContext('2d');

    // Rich summer-night emerald outer mat
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#102624');
    bg.addColorStop(0.5, '#193933');
    bg.addColorStop(1, '#0d1f1d');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Subtle starry lantern glow at top
    const glow = c.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 620);
    glow.addColorStop(0, 'rgba(255, 218, 128, 0.25)');
    glow.addColorStop(1, 'rgba(255, 218, 128, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);

    // Warm ivory certificate parchment
    const pad = 54;
    c.fillStyle = '#faf3e0';
    roundRectPath(c, pad, pad, W - pad * 2, H - pad * 2, 26);
    c.fill();

    // Inner classic gold double border (Korean 상장 style)
    c.strokeStyle = '#c89a45';
    c.lineWidth = 8;
    roundRectPath(c, pad + 24, pad + 24, W - (pad + 24) * 2, H - (pad + 24) * 2, 18);
    c.stroke();

    c.strokeStyle = '#2d5e3c';
    c.lineWidth = 2.5;
    roundRectPath(c, pad + 38, pad + 38, W - (pad + 38) * 2, H - (pad + 38) * 2, 12);
    c.stroke();

    // Corner decorative diamonds
    const corners = [
      [pad + 38, pad + 38], [W - pad - 38, pad + 38],
      [pad + 38, H - pad - 38], [W - pad - 38, H - pad - 38]
    ];
    corners.forEach(([cx, cy]) => {
      c.save();
      c.translate(cx, cy);
      c.rotate(Math.PI / 4);
      c.fillStyle = '#c89a45';
      c.fillRect(-10, -10, 20, 20);
      c.fillStyle = '#faf3e0';
      c.fillRect(-5, -5, 10, 10);
      c.restore();
    });

    // Top vintage ribbon label
    c.fillStyle = '#265336';
    roundRectPath(c, W / 2 - 190, 130, 380, 52, 26);
    c.fill();
    c.fillStyle = '#ffd982';
    c.font = 'bold 24px "Noto Sans CJK KR", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('초록밤 모기향 분리 협회 인증', W / 2, 156);

    // Certificate main heading
    c.fillStyle = '#183324';
    c.font = 'bold 66px "Noto Serif CJK KR", Georgia, serif';
    c.fillText('모기향 분리', W / 2, 248);
    c.fillStyle = '#2d6a42';
    c.fillText('장인 인증서', W / 2, 326);

    // Gold divider
    c.strokeStyle = '#d1a44d';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(190, 375);
    c.lineTo(W - 190, 375);
    c.stroke();

    // Emblem illustration: two cleanly separated green spirals!
    drawCertCoilEmblem(c, W / 2, 535, info.roundsCleared === 5);

    // Rank badge pill
    c.save();
    c.fillStyle = '#e5a93e';
    roundRectPath(c, W / 2 - 220, 688, 440, 74, 37);
    c.fill();
    c.fillStyle = '#231605';
    c.font = 'bold 34px "Noto Sans CJK KR", sans-serif';
    c.fillText(`[ ${info.rank} ]  ${info.title}`, W / 2, 725);
    c.restore();

    // Big Score readout
    c.fillStyle = '#586d60';
    c.font = 'bold 24px "Noto Sans CJK KR", sans-serif';
    c.fillText('최종 획득 점수', W / 2, 816);
    c.fillStyle = '#193d28';
    c.font = 'bold 82px "Noto Sans CJK KR", sans-serif';
    c.fillText(`${info.score.toLocaleString()}점`, W / 2, 892);

    // 4-Stat clean card grid
    const stats = [
      ['통과 라운드', `${info.roundsCleared} / ${info.totalRounds}`],
      ['최고 기록', `${info.bestScore.toLocaleString()}점`],
      ['무파손 콤보', `${info.maxCombo}회`],
      ['파손 / 시간', `${info.snaps}회 · ${info.elapsed.toFixed(1)}s`]
    ];
    const gx = 128;
    const gy = 958;
    const gw = (W - gx * 2 - 22) / 2;
    const gh = 92;

    stats.forEach(([label, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = gx + col * (gw + 22);
      const by = gy + row * (gh + 18);
      c.fillStyle = '#efe6ce';
      c.strokeStyle = '#d1bd92';
      c.lineWidth = 2;
      roundRectPath(c, bx, by, gw, gh, 14);
      c.fill();
      c.stroke();

      c.fillStyle = '#6b6554';
      c.font = 'bold 21px "Noto Sans CJK KR", sans-serif';
      c.textAlign = 'left';
      c.fillText(label, bx + 24, by + 30);

      c.fillStyle = '#1b3d29';
      c.font = 'bold 31px "Noto Sans CJK KR", sans-serif';
      c.fillText(val, bx + 24, by + 66);
    });

    // Witty motto quote
    c.textAlign = 'center';
    c.fillStyle = '#384c40';
    c.font = '24px "Noto Serif CJK KR", serif';
    c.fillText(`“${info.motto}”`, W / 2, 1152);

    // Date & issuer footer (clear of the inner border & seal)
    c.fillStyle = '#5c5848';
    c.font = 'bold 21px "Noto Sans CJK KR", sans-serif';
    c.textAlign = 'left';
    c.fillText(`발급일: ${info.dateText}`, 132, 1218);
    c.textAlign = 'right';
    c.fillText('초록밤 모기향 분리 협회', W - 208, 1218);

    // Red traditional ink stamp seal (인증)
    c.save();
    c.translate(W - 156, 1210);
    c.rotate(-0.08);
    c.strokeStyle = '#c43b31';
    c.lineWidth = 5;
    roundRectPath(c, -34, -34, 68, 68, 10);
    c.stroke();
    c.fillStyle = '#c43b31';
    c.font = 'bold 22px "Noto Serif CJK KR", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('장인', 0, -11);
    c.fillText('인증', 0, 14);
    c.restore();
  }

  function drawCertCoilEmblem(c, cx, cy, isPerfect) {
    // Draw twin separated green coils side by side
    const offsets = isPerfect ? [-115, 115] : [-100, 100];
    offsets.forEach((ox, idx) => {
      c.save();
      c.translate(cx + ox, cy);
      // Soft halo
      c.beginPath();
      c.arc(0, 0, 96, 0, Math.PI * 2);
      c.fillStyle = 'rgba(72, 148, 92, 0.12)';
      c.fill();

      // Spiral body
      c.beginPath();
      const maxT = Math.PI * 2 * 2.55;
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * maxT;
        const r = 10 + t * 4.55;
        const ang = t + (idx === 1 ? Math.PI : 0);
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.lineCap = 'round';
      c.strokeStyle = '#1e4429';
      c.lineWidth = 14;
      c.stroke();
      c.strokeStyle = idx === 0 ? '#3e7f4f' : '#4e965d';
      c.lineWidth = 9.5;
      c.stroke();
      c.strokeStyle = 'rgba(205, 244, 198, 0.35)';
      c.lineWidth = 2.5;
      c.stroke();
      c.restore();
    });

    // Sparkle star in between
    c.save();
    c.translate(cx, cy - 8);
    c.fillStyle = '#e5a93e';
    c.font = 'bold 38px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isPerfect ? '✦' : '•', 0, 0);
    c.restore();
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

  function downloadCertificate() {
    if (!state.lastResultInfo) return;
    Sound.unlock();
    Sound.playClick();
    drawCertificate(certExportCanvas, state.lastResultInfo);
    const filename = `mosquito-coil-certificate-${Date.now()}.png`;
    if (certExportCanvas.toBlob) {
      certExportCanvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        ui.downloadFeedback.textContent = `인증서 저장 완료! (1080×1350 PNG · ${filename})`;
        ui.downloadFeedback.classList.remove('hidden');
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = certExportCanvas.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      ui.downloadFeedback.textContent = '인증서 PNG 저장 완료! (1080×1350)';
      ui.downloadFeedback.classList.remove('hidden');
    }
  }

  // ── Render Background Fireflies ───────────────────────
  function renderBackground(dt, nowSec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.clearRect(0, 0, w, h);

    // Subtle warm lantern cone at top-center
    const flicker = 0.94 + Math.sin(nowSec * 3.1) * 0.04 + Math.sin(nowSec * 7.3) * 0.02;
    const lg = bgCtx.createRadialGradient(w * 0.5, -40, 20, w * 0.5, h * 0.25, Math.max(w, h) * 0.65);
    lg.addColorStop(0, `rgba(255, 210, 118, ${(0.14 * flicker).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255, 210, 118, 0)');
    bgCtx.fillStyle = lg;
    bgCtx.fillRect(0, 0, w, h);

    // Floating summer-night fireflies
    state.fireflies.forEach((f) => {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < -0.05) f.x = 1.05;
      if (f.x > 1.05) f.x = -0.05;
      if (f.y < -0.05) f.y = 1.05;
      if (f.y > 1.05) f.y = -0.05;

      const glow = 0.25 + 0.75 * Math.pow((Math.sin(nowSec * 2.2 + f.phase) + 1) * 0.5, 2);
      const fx = f.x * w;
      const fy = f.y * h;
      const rg = bgCtx.createRadialGradient(fx, fy, 0, fx, fy, f.size * 5);
      rg.addColorStop(0, `rgba(255, 240, 150, ${(0.85 * glow).toFixed(2)})`);
      rg.addColorStop(0.4, `rgba(180, 240, 110, ${(0.35 * glow).toFixed(2)})`);
      rg.addColorStop(1, 'rgba(180, 240, 110, 0)');
      bgCtx.fillStyle = rg;
      bgCtx.beginPath();
      bgCtx.arc(fx, fy, f.size * 5, 0, Math.PI * 2);
      bgCtx.fill();
    });
  }

  // ── Render Active Game Canvas ─────────────────────────
  function strokeSpiralBody(points, width, colors, offsetX, offsetY, progress, isCoilA, shadowExtra, tensionRatio) {
    const n = points.length;
    const bloom = state.separationBloom;
    // Build shifted path points based on how much of each segment has separated!
    const shifted = new Array(n);
    const dirSign = isCoilA ? -1 : 1;

    for (let i = 0; i < n; i++) {
      const p = points[i];
      const u = p.u;
      const sepW = smoothstep(clamp((progress - u) * 6.5 + 0.12, 0, 1));
      const baseSep = (state.mode === 'title')
        ? 4 + Math.sin(performance.now() * 0.0018) * 3
        : lerp(14, 108, bloom);
      const jitter = (tensionRatio > 0.52 && u > progress - 0.1 && u < progress + 0.16 && state.mode === 'playing')
        ? Math.sin(performance.now() * 0.07 + i * 2.1) * (tensionRatio - 0.52) * 5.2
        : 0;

      const spread = sepW * baseSep * dirSign;
      // Subtle 3D lift upward as inner turns peel apart
      const liftY = sepW * (isCoilA ? -3.5 : 3.5) * (1 - bloom * 0.4);
      shifted[i] = {
        x: p.x + spread * 0.92 + offsetX + jitter,
        y: p.y + spread * 0.34 + liftY + offsetY
      };
    }

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(shifted[0].x, shifted[0].y);
      for (let i = 1; i < n; i++) {
        ctx.lineTo(shifted[i].x, shifted[i].y);
      }
    };

    // Cast shadow onto wooden table
    ctx.save();
    ctx.translate(4 + shadowExtra * 0.5, 6 + shadowExtra);
    trace();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = width + 2;
    ctx.stroke();
    ctx.restore();

    // Outer dark matte edge
    trace();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors[0];
    ctx.lineWidth = width;
    ctx.stroke();

    // Main sage-emerald body
    trace();
    ctx.strokeStyle = colors[1];
    ctx.lineWidth = width * 0.78;
    ctx.stroke();

    // Subtle botanical highlight ridge
    ctx.save();
    ctx.translate(-1, -1.2);
    trace();
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = width * 0.28;
    ctx.stroke();
    ctx.restore();

    // Center keyhole end-cap notch (authentic mosquito coil stand hole!)
    const startPt = shifted[0];
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, width * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = colors[0];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, width * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#251a10';
    ctx.fill();

    // Micro-crack lines when tension > 60%
    if (state.mode === 'playing' && tensionRatio > 0.58) {
      const frontIdx = clamp(Math.floor(progress * (n - 1)), 2, n - 3);
      ctx.save();
      ctx.strokeStyle = tensionRatio > 0.82 ? 'rgba(255, 225, 195, 0.92)' : 'rgba(22, 42, 24, 0.85)';
      ctx.lineWidth = 1.6;
      for (let c = 0; c < 3; c++) {
        const idx = clamp(frontIdx + c * 6, 0, n - 1);
        const pt = shifted[idx];
        const ang = state.crackSeeds[c] * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(pt.x - Math.cos(ang) * width * 0.45, pt.y - Math.sin(ang) * width * 0.45);
        ctx.lineTo(pt.x + Math.cos(ang) * width * 0.45, pt.y + Math.sin(ang) * width * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function renderGame(nowSec) {
    const r = ROUNDS[state.roundIndex];
    const table = getTableCanvas(r.tableStyle);

    ctx.save();
    // Apply table wobble & snap screen shake
    let sx = state.wobbleX;
    let sy = state.wobbleY;
    if (state.screenShake > 0.2) {
      sx += (Math.random() - 0.5) * state.screenShake;
      sy += (Math.random() - 0.5) * state.screenShake;
    }
    ctx.translate(CENTER + sx, CENTER + sy);
    ctx.rotate(state.wobbleRot);
    ctx.translate(-CENTER, -CENTER);

    // Draw wooden tray/table background
    ctx.drawImage(table, 0, 0);

    // Gentle idle spin on title screen so the coils look alive!
    if (state.mode === 'title') {
      ctx.save();
      ctx.translate(CENTER, CENTER);
      ctx.rotate(nowSec * 0.08);
      ctx.translate(-CENTER, -CENTER);
    }

    const tensionRatio = clamp(state.tension / 100, 0, 1);
    const shadowExtra = state.mode === 'round_clear' ? lerp(2, 10, state.separationBloom) : 2;

    // Draw unseparated guide track glow behind active seam
    if (state.mode === 'playing') {
      const startIdx = clamp(Math.floor(state.progress * (spiral.count - 1)), 0, spiral.count - 1);
      ctx.save();
      ctx.beginPath();
      for (let i = startIdx; i < Math.min(spiral.count, startIdx + 36); i++) {
        const sp = spiral.seamPoints[i];
        if (i === startIdx) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.35)';
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -nowSec * 28;
      ctx.stroke();
      ctx.restore();
    }

    // Draw Coil B then Coil A so A feels lifted gently
    strokeSpiralBody(spiral.pointsB, spiral.width, r.coilColorB, 0, 0, state.progress, false, shadowExtra, tensionRatio);
    strokeSpiralBody(spiral.pointsA, spiral.width, r.coilColorA, 0, 0, state.progress, true, shadowExtra + 1, tensionRatio);

    // Sticky pinch knots along the unseparated seam
    if (state.mode === 'playing') {
      r.knots.forEach((ku, idx) => {
        if (state.passedKnots.has(idx)) return;
        const kp = getSeamPointAt(ku);
        const pulse = 1 + Math.sin(nowSec * 5 + idx) * 0.2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 7.5 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = r.stickyMode ? 'rgba(130, 232, 198, 0.85)' : 'rgba(255, 212, 110, 0.85)';
        ctx.fill();
        ctx.strokeStyle = '#183324';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });
    }

    // Active glowing separation bead (hand fingertip target!)
    if (state.mode === 'playing') {
      const bead = getSeamPointAt(state.progress);
      const pulse = 1 + Math.sin(nowSec * 7.5) * 0.16;
      const beadColor = tensionRatio > 0.82 ? '#ff645c' : tensionRatio > 0.6 ? '#ffc454' : '#ffe48a';

      // Soft pulsing outer halo
      const rg = ctx.createRadialGradient(bead.x, bead.y, 4, bead.x, bead.y, 32 * pulse);
      rg.addColorStop(0, beadColor);
      rg.addColorStop(0.5, tensionRatio > 0.82 ? 'rgba(255,90,80,0.35)' : 'rgba(255,220,110,0.35)');
      rg.addColorStop(1, 'rgba(255,220,110,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bead.x, bead.y, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Core bead ring
      ctx.beginPath();
      ctx.arc(bead.x, bead.y, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = beadColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1b3021';
      ctx.stroke();

      // Forward directional arrow tip
      const ax = bead.x + bead.tx * 28;
      const ay = bead.y + bead.ty * 28;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.atan2(bead.ty, bead.tx));
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fillStyle = beadColor;
      ctx.fill();
      ctx.restore();
    }

    if (state.mode === 'title') {
      ctx.restore();
      // Gentle glowing tip ember dot for nostalgia on title screen
      const emberX = CENTER + Math.cos(nowSec * 0.08 + 1.1) * 18;
      const emberY = CENTER + Math.sin(nowSec * 0.08 + 1.1) * 18;
      if (Math.random() < 0.08) addSmokePuff(emberX, emberY - 12);
    }

    // Smoke puffs
    state.smokePuffs.forEach((s) => {
      const a = clamp(s.life / s.maxLife, 0, 1);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(225, 240, 232, ${(a * 0.24).toFixed(3)})`;
      ctx.fill();
    });

    // Crumb particles
    state.crumbs.forEach((p) => {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.38, p.size, p.size * 0.76);
      ctx.restore();
    });

    // Round 5 buzzing mosquito silhouette
    if (r.wobbleMode && state.mode === 'playing') {
      const m = state.mosquito;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      const wing = Math.sin(nowSec * 65) * 6;
      ctx.fillStyle = 'rgba(20, 22, 18, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240, 250, 245, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-1, -4 - wing * 0.25, 5, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(-1, 4 + wing * 0.25, 5, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating feedback texts
    state.floatingTexts.forEach((ft) => {
      const a = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${ft.size}px "Noto Sans CJK KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 20, 16, 0.8)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    ctx.restore();
  }

  // ── Main Fixed-Step Animation Loop ────────────────────
  let lastFrameMs = performance.now();

  function tick(nowMs) {
    const dt = clamp((nowMs - lastFrameMs) / 1000, 0.001, 0.05);
    lastFrameMs = nowMs;
    const nowSec = nowMs * 0.001;

    renderBackground(dt, nowSec);

    // Update particles
    for (let i = state.crumbs.length - 1; i >= 0; i--) {
      const p = state.crumbs[i];
      p.life -= dt;
      if (p.life <= 0) { state.crumbs.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.vx *= 0.96;
      p.rot += p.vrot * dt;
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { state.floatingTexts.splice(i, 1); continue; }
      ft.y -= 34 * dt;
    }

    for (let i = state.smokePuffs.length - 1; i >= 0; i--) {
      const s = state.smokePuffs[i];
      s.life -= dt;
      if (s.life <= 0) { state.smokePuffs.splice(i, 1); continue; }
      s.x += (s.vx + Math.sin(nowSec * 1.8 + i) * 9) * dt;
      s.y += s.vy * dt;
      s.r += 10 * dt;
    }

    state.screenShake *= Math.pow(0.06, dt);

    const r = ROUNDS[state.roundIndex];

    if (state.mode === 'playing') {
      state.totalElapsed += dt;
      state.roundElapsed += dt;
      state.roundTimeLeft -= dt;

      // Round 5 table wobble state machine & buzzing mosquito
      if (r.wobbleMode) {
        state.wobbleTimer -= dt;
        if (state.wobbleState === 'calm' && state.wobbleTimer <= 0) {
          state.wobbleState = 'warn';
          state.wobbleTimer = 0.85;
          Sound.playWobbleWarn();
        } else if (state.wobbleState === 'warn' && state.wobbleTimer <= 0) {
          state.wobbleState = 'shake';
          state.wobbleTimer = 1.45;
        } else if (state.wobbleState === 'shake' && state.wobbleTimer <= 0) {
          state.wobbleState = 'calm';
          state.wobbleTimer = 3.1 + Math.random() * 1.2;
        }

        if (state.wobbleState === 'shake') {
          state.wobbleX = Math.sin(nowSec * 36) * 5.8;
          state.wobbleY = Math.cos(nowSec * 29) * 3.8;
          state.wobbleRot = Math.sin(nowSec * 18) * 0.024;
        } else if (state.wobbleState === 'warn') {
          state.wobbleX = Math.sin(nowSec * 24) * 1.6;
          state.wobbleY = 0;
          state.wobbleRot = Math.sin(nowSec * 14) * 0.006;
        } else {
          state.wobbleX = lerp(state.wobbleX, 0, dt * 8);
          state.wobbleY = lerp(state.wobbleY, 0, dt * 8);
          state.wobbleRot = lerp(state.wobbleRot, 0, dt * 8);
        }

        // Mosquito swoop figure-8
        const mt = nowSec * 1.9;
        const targetX = CENTER + Math.sin(mt) * 175 + Math.cos(mt * 2.3) * 35;
        const targetY = CENTER + Math.sin(mt * 1.5) * 140;
        state.mosquito.angle = Math.atan2(targetY - state.mosquito.y, targetX - state.mosquito.x);
        state.mosquito.x = lerp(state.mosquito.x, targetX, dt * 4);
        state.mosquito.y = lerp(state.mosquito.y, targetY, dt * 4);
        if (Math.hypot(state.mosquito.x - CENTER, state.mosquito.y - CENTER) < 95) {
          Sound.playBuzz();
        }
      } else {
        state.wobbleX = 0;
        state.wobbleY = 0;
        state.wobbleRot = 0;
      }

      // Keyboard / Hold-Button peeling control
      const isPeelingHold = state.keys.peel || state.btnPeel;
      const isCalmingHold = state.keys.calm || state.btnCalm;

      if (isPeelingHold && !isCalmingHold) {
        const bead = getSeamPointAt(state.progress);
        const speedMult = r.stickyMode
          ? (Math.sin(state.progress * Math.PI * 10 + state.stickyPhase) > 0.55 ? 0.68 : 1.08)
          : 1.0;
        const dProg = r.baseSpeed * speedMult * dt;
        const dTen = r.tensionRise * dt;
        advanceSeparation(dProg, dTen, bead);
      } else {
        // Cooling down when resting (faster if calming button/key held!)
        const coolRate = r.tensionCool + (isCalmingHold ? r.calmCoolBonus : 0);
        state.tension = clamp(state.tension - coolRate * dt, 0, 100);
      }

      if (state.mode === 'playing' && state.roundTimeLeft <= 0) {
        state.roundTimeLeft = 0;
        finishGame('timeout');
      }
      updateHUD();
    } else if (state.mode === 'snapped') {
      state.snapTimer -= dt;
      if (state.snapTimer <= 0) {
        ui.snapToast.classList.add('hidden');
        if (state.lives > 0) {
          setupRound(state.roundIndex, true);
        } else {
          finishGame('snapped');
        }
      }
    } else if (state.mode === 'round_clear') {
      state.separationBloom = clamp(state.separationBloom + dt * 1.65, 0, 1);
      state.clearAutoTimer += dt;
    }

    renderGame(nowSec);
    requestAnimationFrame(tick);
  }

  // ── Bootstrap & Event Wiring ──────────────────────────
  function init() {
    buildSpiral(ROUNDS[0]);
    initFireflies();
    refreshTitleBest();
    updateMuteUI();
    resizeCanvases();

    window.addEventListener('resize', resizeCanvases);
    ui.btnStart.addEventListener('click', startNewGame);
    ui.btnRetry.addEventListener('click', startNewGame);
    ui.btnNextRound.addEventListener('click', goNextFromClear);
    ui.btnDownloadCert.addEventListener('click', downloadCertificate);
    ui.btnMute.addEventListener('click', () => Sound.toggleMute());
    ui.btnMuteTitle.addEventListener('click', () => Sound.toggleMute());

    gameCanvas.addEventListener('pointerdown', onPointerDown);
    gameCanvas.addEventListener('pointermove', onPointerMove);
    gameCanvas.addEventListener('pointerup', onPointerUp);
    gameCanvas.addEventListener('pointercancel', onPointerUp);

    bindHoldButton(ui.btnHoldPeel, 'btnPeel');
    bindHoldButton(ui.btnHoldCalm, 'btnCalm');

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => {
      state.keys.peel = false;
      state.keys.calm = false;
      state.btnPeel = false;
      state.btnCalm = false;
      state.pointer.active = false;
      ui.btnHoldPeel.classList.remove('active');
      ui.btnHoldCalm.classList.remove('active');
    });

    requestAnimationFrame(tick);
  }

  init();
})();
