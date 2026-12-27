(() => {
  'use strict';

  const STORAGE_KEY = 'chopstick_split_v1';

  // Stage definitions (purely fictional generic chopstick names — zero real brands)
  const STAGES = [
    {
      name: '일반 나무젓가락',
      shortName: '일반 원목',
      minStreak: 0,
      passSym: 78,
      baseSpeed: 1.55,
      wobbleAmp: 0,
      wobbleFreq: 0,
      surge: 0,
      drift: 0,
      woodTop: '#e7c99b',
      woodBot: '#c9985a',
      woodEdge: '#7b542b',
      grain: 'rgba(110, 72, 34, 0.22)',
      bandColor: '#d9482b',
      wet: false,
      knots: false,
      tip: '가볍게 몸 풀기'
    },
    {
      name: '편의점 젓가락',
      shortName: '편의점',
      minStreak: 2,
      passSym: 82,
      baseSpeed: 2.05,
      wobbleAmp: 0.08,
      wobbleFreq: 2.3,
      surge: 0.12,
      drift: 0,
      woodTop: '#efd8b1',
      woodBot: '#d3a56a',
      woodEdge: '#6e4c28',
      grain: 'rgba(128, 86, 40, 0.26)',
      bandColor: '#2c7a5f',
      wet: false,
      knots: false,
      tip: '살짝 각진 저가형 나무'
    },
    {
      name: '대나무 젓가락',
      shortName: '대나무',
      minStreak: 4,
      passSym: 86,
      baseSpeed: 2.48,
      wobbleAmp: 0.11,
      wobbleFreq: 3.1,
      surge: 0.22,
      drift: 0.03,
      woodTop: '#dfd099',
      woodBot: '#b6a15e',
      woodEdge: '#5b4e23',
      grain: 'rgba(84, 72, 26, 0.25)',
      bandColor: '#1f8a65',
      wet: false,
      knots: true,
      tip: '마디결이 단단한 녀석'
    },
    {
      name: '젖은 젓가락',
      shortName: '젖은 나무',
      minStreak: 6,
      passSym: 88,
      baseSpeed: 2.72,
      wobbleAmp: 0.18,
      wobbleFreq: 2.7,
      surge: 0.38,
      drift: 0.08,
      woodTop: '#c49862',
      woodBot: '#8f6537',
      woodEdge: '#4f3318',
      grain: 'rgba(60, 38, 18, 0.30)',
      bandColor: '#2b77a8',
      wet: true,
      knots: false,
      tip: '국물에 젖어 미끄러움 주의'
    },
    {
      name: '불량 사선 젓가락',
      shortName: '불량 사선',
      minStreak: 8,
      passSym: 90,
      baseSpeed: 3.05,
      wobbleAmp: 0.22,
      wobbleFreq: 3.8,
      surge: 0.45,
      drift: 0.10,
      woodTop: '#d7b489',
      woodBot: '#ab7f4e',
      woodEdge: '#5d3b21',
      grain: 'rgba(92, 56, 26, 0.33)',
      bandColor: '#a33223',
      wet: false,
      knots: true,
      tip: '결이 삐뚤어진 복불복'
    },
    {
      name: '장인 대나무',
      shortName: '장인 대나무',
      minStreak: 10,
      passSym: 92,
      baseSpeed: 3.45,
      wobbleAmp: 0.20,
      wobbleFreq: 4.4,
      surge: 0.55,
      drift: 0.06,
      woodTop: '#e3c78a',
      woodBot: '#b58d42',
      woodEdge: '#4d3616',
      grain: 'rgba(90, 62, 22, 0.28)',
      bandColor: '#d99116',
      wet: false,
      knots: true,
      tip: '흔들림 없는 장인의 50:50'
    },
    {
      name: '전설의 철갑 원목',
      shortName: '철갑 원목',
      minStreak: 13,
      passSym: 93,
      baseSpeed: 3.85,
      wobbleAmp: 0.26,
      wobbleFreq: 5.1,
      surge: 0.68,
      drift: 0.12,
      woodTop: '#a99d8b',
      woodBot: '#6b6052',
      woodEdge: '#2e261f',
      grain: 'rgba(255, 240, 210, 0.22)',
      bandColor: '#c93322',
      wet: true,
      knots: true,
      tip: '야식계의 최종 보스'
    }
  ];

  // Funny Korean titles based on streak / symmetry
  function getTitle(streak, bestSym) {
    if (streak >= 14) return '인간 캘리퍼스 신';
    if (streak >= 10) return '반갈죽 장인';
    if (streak >= 7) return '야식 황금손';
    if (streak >= 5) return '대칭 집착러';
    if (streak >= 3) return '동네 분식집 에이스';
    if (streak >= 1) return '쪼개기 입문자';
    if (bestSym >= 99.5) return '원샷 신의 손';
    return '젓가락 파괴자';
  }

  function getFailComment(sym, skew) {
    if (sym >= 75) return '아깝다! 딱 한 끗 차이로 국물 행입니다.';
    if (sym >= 60) return skew < 0 ? '왼쪽이 살짝 다이어트 당했네요.' : '오른쪽이 너무 얄쌍해졌습니다.';
    if (sym >= 42) return '한쪽은 몽둥이, 한쪽은 이쑤시개 탄생.';
    return '사선 대참사! 그냥 숟가락으로 드세요.';
  }

  function getPassVerdict(sym) {
    if (sym >= 99.0) return { label: '완벽 반갈죽!', color: '#d99116', sub: '신이 내린 50:50' };
    if (sym >= 95.0) return { label: '장인 컷!', color: '#1f8a65', sub: '눈대중이 자 수준' };
    if (sym >= 90.0) return { label: '똑! 깔끔!', color: '#2b77a8', sub: '면치기 준비 완료' };
    return { label: '세이프!', color: '#d9482b', sub: '일단 먹을 만함' };
  }

  // Persistence
  const defaultSave = {
    bestStreak: 0,
    bestSym: 0,
    totalSplits: 0,
    perfectCount: 0,
    muted: false
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultSave };
      const parsed = JSON.parse(raw);
      return {
        bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, Math.floor(parsed.bestStreak)) : 0,
        bestSym: Number.isFinite(parsed.bestSym) ? Math.min(100, Math.max(0, Number(parsed.bestSym))) : 0,
        totalSplits: Number.isFinite(parsed.totalSplits) ? Math.max(0, Math.floor(parsed.totalSplits)) : 0,
        perfectCount: Number.isFinite(parsed.perfectCount) ? Math.max(0, Math.floor(parsed.perfectCount)) : 0,
        muted: Boolean(parsed.muted)
      };
    } catch (_) {
      return { ...defaultSave };
    }
  }

  function writeSave(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota or private mode failures
    }
  }

  // Audio Engine (pure Web Audio synthesis — zero external files)
  class SoundFX {
    constructor(muted) {
      this.ctx = null;
      this.muted = muted;
      this.noiseBuf = null;
    }

    ensure() {
      if (this.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        this.ctx = new AC();
        this._buildNoise();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _buildNoise() {
      if (!this.ctx) return;
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.45);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }

    setMuted(m) {
      this.muted = m;
    }

    playReady() {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    }

    playSnap(quality) {
      // quality: 'perfect' | 'good' | 'fail'
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuf) return;
      const t = ctx.currentTime;

      if (quality === 'fail') {
        // Long jagged splinter tear + comic sad thud
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(980, t);
        bp.frequency.exponentialRampToValueAtTime(340, t + 0.24);
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(t);
        src.stop(t + 0.3);

        // Low crack body
        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'sawtooth';
        body.frequency.setValueAtTime(190, t);
        body.frequency.exponentialRampToValueAtTime(72, t + 0.19);
        bg.gain.setValueAtTime(0.22, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
        body.connect(bg).connect(ctx.destination);
        body.start(t);
        body.stop(t + 0.22);

        // Comic descending notes
        [330, 246].forEach((freq, i) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.type = 'triangle';
          const st = t + 0.15 + i * 0.12;
          o.frequency.setValueAtTime(freq, st);
          o.frequency.exponentialRampToValueAtTime(freq * 0.86, st + 0.11);
          og.gain.setValueAtTime(0.11, st);
          og.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
          o.connect(og).connect(ctx.destination);
          o.start(st);
          o.stop(st + 0.15);
        });
        return;
      }

      // Crisp woody "똑!" transient
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(quality === 'perfect' ? 2450 : 1950, t);
      bp.Q.value = quality === 'perfect' ? 2.8 : 2.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(quality === 'perfect' ? 0.6 : 0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.065);

      // Woody pop knock
      const knock = ctx.createOscillator();
      const kg = ctx.createGain();
      knock.type = 'sine';
      knock.frequency.setValueAtTime(quality === 'perfect' ? 920 : 760, t);
      knock.frequency.exponentialRampToValueAtTime(190, t + 0.045);
      kg.gain.setValueAtTime(0.38, t);
      kg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      knock.connect(kg).connect(ctx.destination);
      knock.start(t);
      knock.stop(t + 0.06);

      // Second tiny dry wood click
      const click2 = ctx.createOscillator();
      const c2g = ctx.createGain();
      click2.type = 'triangle';
      click2.frequency.setValueAtTime(1500, t + 0.018);
      click2.frequency.exponentialRampToValueAtTime(420, t + 0.045);
      c2g.gain.setValueAtTime(0.18, t + 0.018);
      c2g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      click2.connect(c2g).connect(ctx.destination);
      click2.start(t + 0.018);
      click2.stop(t + 0.055);

      if (quality === 'perfect') {
        // Golden sparkle chime
        [880, 1174.66, 1567.98].forEach((freq, i) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.type = 'sine';
          const st = t + 0.03 + i * 0.045;
          o.frequency.setValueAtTime(freq, st);
          og.gain.setValueAtTime(0.11, st);
          og.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
          o.connect(og).connect(ctx.destination);
          o.start(st);
          o.stop(st + 0.3);
        });
      }
    }

    playStageUp() {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        const st = t + i * 0.06;
        o.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.12, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
        o.connect(g).connect(ctx.destination);
        o.start(st);
        o.stop(st + 0.18);
      });
    }
  }

  // DOM References
  const elCanvas = document.getElementById('game-canvas');
  const ctx = elCanvas.getContext('2d');
  const elShell = document.getElementById('canvas-shell');
  const elOverlayStart = document.getElementById('overlay-start');
  const elOverlayResult = document.getElementById('overlay-result');
  const elBtnStart = document.getElementById('btn-start');
  const elBtnRetry = document.getElementById('btn-retry');
  const elBtnSplit = document.getElementById('btn-split');
  const elBtnCert = document.getElementById('btn-cert');
  const elBtnCertMini = document.getElementById('btn-cert-mini');
  const elBtnMute = document.getElementById('btn-mute');
  const elIconOn = document.getElementById('icon-sound-on');
  const elIconOff = document.getElementById('icon-sound-off');

  const elStatStreak = document.getElementById('stat-streak');
  const elStatBestStreak = document.getElementById('stat-best-streak');
  const elStatBestSym = document.getElementById('stat-best-sym');
  const elMatChip = document.getElementById('material-chip');
  const elGoalChip = document.getElementById('goal-chip');
  const elPctLeft = document.getElementById('pct-left');
  const elPctRight = document.getElementById('pct-right');
  const elCenterBadge = document.getElementById('center-badge');
  const elToast = document.getElementById('toast');

  const elResStamp = document.getElementById('result-stamp');
  const elResLastSym = document.getElementById('res-last-sym');
  const elResStreak = document.getElementById('res-streak');
  const elResComment = document.getElementById('res-comment');
  const elResTitle = document.getElementById('res-title');
  const elResBestSym = document.getElementById('res-best-sym');
  const elResBestStreak = document.getElementById('res-best-streak');
  const elResPerfect = document.getElementById('res-perfect-count');

  // State
  const save = loadSave();
  const sfx = new SoundFX(save.muted);

  let dpr = 1;
  let width = 360;
  let height = 420;

  let mode = 'idle'; // 'idle' | 'aiming' | 'splitting' | 'gameover'
  let streak = 0;
  let stageIdx = 0;
  let stageBannerTimer = 0;
  let stageBannerText = '';

  let phase = 0;
  let gaugePos = 50; // 0..100 (50 = dead center 50:50)
  let gaugeDriftSeed = Math.random() * 100;
  let lastFrame = performance.now();

  // Split animation state
  let splitTimer = 0;
  let splitDuration = 0.85;
  let splitResult = null; // { sym, skew, passed, perfect, verdict, stage }
  let lastRunBestSym = 0;
  let lastRunBestSkew = 0;
  let lastRunPerfects = 0;
  let lastDisplaySym = 0;
  let lastDisplaySkew = 0;
  let lastStreakSnapshot = 0;

  let shakeMag = 0;
  let flashAlpha = 0;
  let particles = [];
  let floatingText = null;
  let toastTimer = null;

  // Helpers
  function getStageForStreak(s) {
    let idx = 0;
    for (let i = 0; i < STAGES.length; i++) {
      if (s >= STAGES[i].minStreak) idx = i;
    }
    return idx;
  }

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      elToast.hidden = true;
    }, 2400);
  }

  function updateHUD() {
    const st = STAGES[stageIdx];
    elStatStreak.textContent = String(streak);
    elStatBestStreak.textContent = String(save.bestStreak);
    elStatBestSym.textContent = `${save.bestSym.toFixed(1)}%`;
    elMatChip.textContent = st.name;
    elGoalChip.textContent = `합격 ${st.passSym}%+`;

    elBtnMute.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    elBtnMute.setAttribute('aria-label', save.muted ? '효과음 켜기' : '효과음 끄기');
    elIconOn.hidden = save.muted;
    elIconOff.hidden = !save.muted;
  }

  function updateGaugeDOM(pos) {
    const left = Math.round(100 - pos);
    const right = 100 - left;
    elPctLeft.textContent = String(left);
    elPctRight.textContent = String(right);
    const dist = Math.abs(pos - 50);
    if (dist <= 3.0) {
      elCenterBadge.classList.add('hot');
      elCenterBadge.textContent = dist <= 1.2 ? '지금! 50:50' : '거의 정중앙!';
      elBtnSplit.classList.add('ready-flash');
    } else {
      elCenterBadge.classList.remove('hot');
      elCenterBadge.textContent = '50:50 정중앙';
      elBtnSplit.classList.remove('ready-flash');
    }
  }

  function resize() {
    const rect = elShell.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(240, rect.width);
    height = Math.max(220, rect.height);
    elCanvas.width = Math.round(width * dpr);
    elCanvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Build deterministic crack line from center skew (-50..50)
  function buildCrackProfile(skew, passed) {
    const pts = [];
    const segs = 14;
    // Skew magnitude drives how sharply the split drifts toward the weaker side
    const maxOffset = passed
      ? skew * 0.24
      : skew * 1.15 + Math.sign(skew || 1) * 14;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 = top notch, 1 = bottom butt
      // Early clean split near top, drifting out sharply along grain
      const curve = Math.pow(t, passed ? 1.55 : 1.18);
      const jitter = (Math.sin(i * 4.7 + skew * 0.9) * (passed ? 0.6 : 2.3)) * (t > 0 && t < 1 ? 1 : 0);
      pts.push({ t, offset: maxOffset * curve + jitter });
    }
    return pts;
  }

  function spawnParticles(cx, cy, count, palette, isConfetti) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = isConfetti ? (90 + Math.random() * 210) : (60 + Math.random() * 190);
      particles.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 140,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isConfetti ? 95 : 40),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        size: isConfetti ? (5 + Math.random() * 5) : (3 + Math.random() * 6),
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.48 + Math.random() * 0.45,
        age: 0,
        rect: isConfetti || Math.random() > 0.35
      });
    }
  }

  // Core game controls
  function startGame() {
    sfx.ensure();
    sfx.playReady();
    streak = 0;
    stageIdx = 0;
    lastRunBestSym = 0;
    lastRunBestSkew = 0;
    lastRunPerfects = 0;
    splitResult = null;
    particles = [];
    floatingText = null;
    phase = Math.random() * Math.PI * 2;
    gaugeDriftSeed = Math.random() * 100;
    gaugePos = 50 + Math.sin(phase) * 44;
    mode = 'aiming';
    elOverlayStart.hidden = true;
    elOverlayResult.hidden = true;
    elBtnSplit.disabled = false;
    stageBannerText = `${STAGES[0].name} · 시작!`;
    stageBannerTimer = 1.25;
    updateHUD();
  }

  function attemptSplit() {
    if (mode !== 'aiming') return;

    const st = STAGES[stageIdx];
    const skew = gaugePos - 50; // negative = left lighter, positive = right lighter
    const rawDist = Math.abs(skew);

    // Slight tactile forgiveness right at center so 100.0% is exciting & attainable
    let sym = 100 - rawDist * 2.0;
    if (rawDist <= 0.55) {
      sym = 100.0;
    } else if (rawDist <= 1.15) {
      sym = Math.max(sym, 99.1 + (1.15 - rawDist) * 1.4);
    }
    sym = Math.max(0, Math.min(100, Math.round(sym * 10) / 10));

    const passed = sym >= st.passSym;
    const perfect = passed && sym >= 99.0;
    const verdict = passed ? getPassVerdict(sym) : { label: sym < 45 ? '사선 대참사!' : '짝짝이!', color: '#c93322', sub: getFailComment(sym, skew) };
    const crack = buildCrackProfile(skew, passed);

    save.totalSplits += 1;
    if (sym > save.bestSym) save.bestSym = sym;
    if (sym > lastRunBestSym) {
      lastRunBestSym = sym;
      lastRunBestSkew = skew;
    }
    lastDisplaySym = sym;
    lastDisplaySkew = skew;

    if (perfect) {
      save.perfectCount += 1;
      lastRunPerfects += 1;
    }

    splitResult = {
      sym,
      skew,
      passed,
      perfect,
      verdict,
      stage: st,
      crack
    };

    mode = 'splitting';
    splitTimer = 0;
    splitDuration = passed ? (perfect ? 0.96 : 0.72) : 1.05;
    elBtnSplit.disabled = true;

    const cx = width * 0.5;
    const cy = height * 0.42;

    if (passed) {
      streak += 1;
      if (streak > save.bestStreak) save.bestStreak = streak;
      sfx.playSnap(perfect ? 'perfect' : 'good');
      shakeMag = perfect ? 7 : 4.5;
      flashAlpha = perfect ? 0.42 : 0.22;
      spawnParticles(cx, cy, perfect ? 24 : 10, [st.woodTop, st.woodBot, '#fff6dc'], false);
      if (perfect) {
        spawnParticles(cx, cy - 30, 34, ['#f0a51d', '#d9482b', '#1f8a65', '#fff8e1'], true);
      }
      floatingText = {
        text: `${verdict.label} ${sym.toFixed(1)}%`,
        sub: verdict.sub,
        color: verdict.color,
        age: 0,
        life: splitDuration
      };
    } else {
      lastStreakSnapshot = streak;
      sfx.playSnap('fail');
      shakeMag = 12;
      flashAlpha = 0.26;
      spawnParticles(cx, cy, 26, [st.woodTop, st.woodBot, st.woodEdge, '#a33223'], false);
      floatingText = {
        text: `${verdict.label} ${sym.toFixed(1)}%`,
        sub: '연승 종료',
        color: '#b72d18',
        age: 0,
        life: splitDuration
      };
    }

    writeSave(save);
    updateHUD();
  }

  function advanceAfterSplit() {
    if (!splitResult) return;

    if (splitResult.passed) {
      const nextStageIdx = getStageForStreak(streak);
      if (nextStageIdx > stageIdx) {
        stageIdx = nextStageIdx;
        stageBannerText = `난이도 UP! ${STAGES[stageIdx].name}`;
        stageBannerTimer = 1.6;
        sfx.playStageUp();
      }
      splitResult = null;
      phase = (Math.random() > 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.7;
      gaugeDriftSeed = Math.random() * 100;
      mode = 'aiming';
      elBtnSplit.disabled = false;
      updateHUD();
    } else {
      mode = 'gameover';
      openResultCard();
    }
  }

  function openResultCard() {
    const sym = splitResult ? splitResult.sym : lastDisplaySym;
    const skew = splitResult ? splitResult.skew : lastDisplaySkew;
    const finalStreak = lastStreakSnapshot;
    const title = getTitle(Math.max(finalStreak, 0), save.bestSym);

    elResStamp.textContent = sym >= 75 ? '한 끗 차이 아깝!' : (sym >= 45 ? '짝짝이 탄생' : '사선 대참사');
    elResLastSym.textContent = `${sym.toFixed(1)}%`;
    elResStreak.textContent = `${finalStreak}연승`;
    elResComment.textContent = getFailComment(sym, skew);
    elResTitle.textContent = title;
    elResBestSym.textContent = `${save.bestSym.toFixed(1)}%`;
    elResBestStreak.textContent = `${save.bestStreak}연승`;
    elResPerfect.textContent = `${save.perfectCount}회`;

    elOverlayResult.hidden = false;
    elBtnSplit.disabled = true;
    elBtnRetry.focus({ preventScroll: true });
  }

  // Rendering helpers
  function drawBackground() {
    // Subtle wood-grain table lines on canvas
    ctx.save();
    ctx.fillStyle = '#fbf3e4';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#fffbf2');
    grad.addColorStop(0.75, '#f4e6cd');
    grad.addColorStop(1, '#ead6b5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle tabletop horizontal seam
    const tableY = height * 0.72;
    ctx.fillStyle = 'rgba(130, 92, 46, 0.08)';
    ctx.fillRect(0, tableY, width, height - tableY);
    ctx.strokeStyle = 'rgba(110, 74, 34, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, tableY);
    ctx.lineTo(width, tableY);
    ctx.stroke();

    // Subtle circular napkin coaster behind chopstick
    const cx = width * 0.5;
    const cy = height * 0.43;
    const rad = Math.min(width, height) * 0.31;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(130, 92, 46, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical 50:50 guideline behind chopstick
    ctx.beginPath();
    ctx.setLineDash([4, 6]);
    ctx.moveTo(cx, Math.max(46, cy - rad - 10));
    ctx.lineTo(cx, Math.min(height - 76, cy + rad + 10));
    ctx.strokeStyle = 'rgba(217, 72, 43, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Center label above stick (hidden briefly when stage banner is visible)
    if (stageBannerTimer <= 0.05) {
      ctx.font = '800 11px "Pretendard", "Noto Sans CJK KR", sans-serif';
      ctx.fillStyle = 'rgba(217, 72, 43, 0.72)';
      ctx.textAlign = 'center';
      ctx.fillText('정중앙 기준선', cx, 26);
    }
    ctx.restore();
  }

  function drawChopstickWood(st, cx, topY, botY, halfTopW, halfBotW, crackPts, sepAmount, tiltAngle, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;

    // Draw Left Half and Right Half
    for (const side of [-1, 1]) {
      ctx.save();
      const pivX = cx + side * sepAmount * 0.22;
      const pivY = botY;
      ctx.translate(pivX, pivY);
      ctx.rotate(side * tiltAngle);
      ctx.translate(-cx, -botY);

      ctx.beginPath();
      const topOuterX = cx + side * halfTopW;
      const botOuterX = cx + side * halfBotW;

      ctx.moveTo(topOuterX, topY);
      // Center crack edge down from top to bottom
      if (crackPts && crackPts.length > 0) {
        for (let i = 0; i < crackPts.length; i++) {
          const p = crackPts[i];
          const py = topY + (botY - topY) * p.t;
          const px = cx + p.offset;
          ctx.lineTo(px, py);
        }
      } else {
        ctx.lineTo(cx, topY);
        ctx.lineTo(cx, botY);
      }
      ctx.lineTo(botOuterX, botY);
      ctx.closePath();

      // Wood gradient
      const grad = ctx.createLinearGradient(cx - halfBotW, 0, cx + halfBotW, 0);
      if (side < 0) {
        grad.addColorStop(0, st.woodBot);
        grad.addColorStop(0.55, st.woodTop);
        grad.addColorStop(1, '#fff0d6');
      } else {
        grad.addColorStop(0, '#f5d9ad');
        grad.addColorStop(0.45, st.woodTop);
        grad.addColorStop(1, st.woodBot);
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // Wood grain lines
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = st.grain;
      ctx.lineWidth = 1.4;
      for (let g = 1; g <= 4; g++) {
        const gx = cx + side * (g * 7.2);
        ctx.beginPath();
        ctx.moveTo(gx * 0.995 + cx * 0.005, topY);
        ctx.bezierCurveTo(
          gx + side * 2, topY + (botY - topY) * 0.35,
          gx - side * 2, topY + (botY - topY) * 0.65,
          gx + side * 1, botY
        );
        ctx.stroke();
      }

      // Bamboo knots
      if (st.knots) {
        ctx.strokeStyle = 'rgba(70, 56, 22, 0.35)';
        ctx.lineWidth = 3;
        [0.24, 0.56, 0.84].forEach((ky) => {
          const y = topY + (botY - topY) * ky;
          ctx.beginPath();
          ctx.moveTo(cx - halfBotW - 6, y);
          ctx.lineTo(cx + halfBotW + 6, y);
          ctx.stroke();
        });
      }

      // Decorative paper band near bottom
      const bandTop = botY - (botY - topY) * 0.14;
      const bandBot = botY - (botY - topY) * 0.05;
      ctx.fillStyle = st.bandColor;
      ctx.globalAlpha = 0.82 * alpha;
      ctx.fillRect(cx - halfBotW - 10, bandTop, (halfBotW + 10) * 2, bandBot - bandTop);
      ctx.globalAlpha = alpha;

      // Wet sheen highlight droplets
      if (st.wet) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        [0.18, 0.37, 0.62, 0.78].forEach((wy, idx) => {
          const y = topY + (botY - topY) * wy;
          const x = cx + side * (7 + (idx % 2) * 8);
          ctx.beginPath();
          ctx.ellipse(x, y, 2.2, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();

      // Crisp outline
      ctx.strokeStyle = st.woodEdge;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.restore();
    }

    // Center V-notch at the very top where splitting starts (only before split)
    if (sepAmount < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 5, topY - 1);
      ctx.lineTo(cx, topY + 26);
      ctx.lineTo(cx + 5, topY - 1);
      ctx.fillStyle = '#5a3d20';
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPullHands(cx, cy, forceRatio) {
    // forceRatio: -1 (left heavy) .. 0 (50:50 balanced) .. +1 (right heavy)
    const leftPower = 0.5 - forceRatio * 0.42;
    const rightPower = 0.5 + forceRatio * 0.42;
    const leftDist = 36 + leftPower * 24;
    const rightDist = 36 + rightPower * 24;

    ctx.save();
    // Draw clean cartoon tension arrows showing live L/R pull
    const drawSide = (side, dist, power) => {
      const x = cx + side * dist;
      const arrowLen = 14 + power * 24;
      ctx.save();
      ctx.strokeStyle = Math.abs(forceRatio) < 0.06 ? '#d99116' : (power > 0.62 ? '#d9482b' : '#6e5a47');
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      // Finger pinch pill
      ctx.beginPath();
      ctx.roundRect(x - 10, cy - 12, 20, 24, 10);
      ctx.fillStyle = '#ffe5cc';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#34271c';
      ctx.stroke();

      // Tension arrow pulling outward
      const axStart = x + side * 14;
      const axEnd = axStart + side * arrowLen;
      ctx.beginPath();
      ctx.moveTo(axStart, cy);
      ctx.lineTo(axEnd, cy);
      ctx.strokeStyle = Math.abs(forceRatio) < 0.06 ? '#d99116' : (power > 0.62 ? '#d9482b' : '#6e5a47');
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(axEnd + side * 7, cy);
      ctx.lineTo(axEnd - side * 3, cy - 6);
      ctx.lineTo(axEnd - side * 3, cy + 6);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
      ctx.restore();
    };

    drawSide(-1, leftDist, leftPower);
    drawSide(1, rightDist, rightPower);
    ctx.restore();
  }

  function drawGauge(st) {
    const padX = Math.max(24, width * 0.08);
    const barW = width - padX * 2;
    const barH = 22;
    const barX = padX;
    const barY = height - 48;

    ctx.save();
    // Track shadow
    ctx.fillStyle = '#34271c';
    ctx.beginPath();
    ctx.roundRect(barX, barY + 3, barW, barH, 11);
    ctx.fill();

    // Track base
    ctx.fillStyle = '#efe2cb';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.fill();

    // Pass zone (green-ish soft band centered around 50%)
    const passHalfPct = (100 - st.passSym) / 2;
    const passX = barX + barW * ((50 - passHalfPct) / 100);
    const passW = barW * ((passHalfPct * 2) / 100);
    ctx.fillStyle = '#9fe0c2';
    ctx.fillRect(passX, barY + 2, passW, barH - 4);

    // Perfect zone (golden core)
    const perfHalfPct = 1.6;
    const perfX = barX + barW * ((50 - perfHalfPct) / 100);
    const perfW = barW * ((perfHalfPct * 2) / 100);
    ctx.fillStyle = '#f2b12b';
    ctx.fillRect(perfX, barY + 2, perfW, barH - 4);

    // Center tick line
    const midX = barX + barW * 0.5;
    ctx.strokeStyle = '#d9482b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(midX, barY - 6);
    ctx.lineTo(midX, barY + barH + 6);
    ctx.stroke();

    // Track outline
    ctx.strokeStyle = '#34271c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.stroke();

    // Scale labels
    ctx.font = '800 10px "Pretendard", "Noto Sans CJK KR", sans-serif';
    ctx.fillStyle = '#6e5a47';
    ctx.textAlign = 'center';
    ctx.fillText('0', barX + 6, barY + barH + 15);
    ctx.fillStyle = '#b9341d';
    ctx.fillText('50:50', midX, barY - 10);
    ctx.fillStyle = '#6e5a47';
    ctx.fillText('100', barX + barW - 8, barY + barH + 15);

    // Needle indicator
    const nx = barX + barW * (gaugePos / 100);
    const isHot = Math.abs(gaugePos - 50) <= 3.0;
    ctx.fillStyle = isHot ? '#f0a51d' : '#d9482b';
    ctx.strokeStyle = '#241c14';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(nx - 6.5, barY - 7, 13, barH + 14, 6.5);
    ctx.fill();
    ctx.stroke();

    // White dot inside needle
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(nx, barY + barH * 0.5, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    ctx.save();
    if (shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * shakeMag * 2;
      const sy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawBackground();

    const st = splitResult ? splitResult.stage : STAGES[stageIdx];
    const cx = width * 0.5;
    const stickTop = Math.max(54, height * 0.145);
    const stickBot = Math.min(height - 96, height * 0.72);
    const stickLen = Math.max(116, stickBot - stickTop);
    const halfTopW = Math.min(28, stickLen * 0.088);
    const halfBotW = Math.min(40, stickLen * 0.125);

    let sepAmount = 0;
    let tiltAngle = 0;
    let crackPts = null;

    if (mode === 'splitting' && splitResult) {
      const p = Math.min(1, splitTimer / splitDuration);
      const easeOut = 1 - Math.pow(1 - p, 3);
      sepAmount = easeOut * (splitResult.passed ? 42 : 52);
      tiltAngle = easeOut * (splitResult.passed ? 0.14 : 0.25);
      crackPts = splitResult.crack;

      // Subtle tilt offset reflecting the force skew
      drawChopstickWood(st, cx, stickTop, stickBot, halfTopW, halfBotW, crackPts, sepAmount, tiltAngle, 1);
    } else {
      // Gentle living wobble synced with gauge imbalance during aiming
      const forceRatio = (gaugePos - 50) / 50;
      ctx.save();
      const wobbleRot = mode === 'aiming' ? forceRatio * 0.045 : 0;
      ctx.translate(cx, stickBot);
      ctx.rotate(wobbleRot);
      ctx.translate(-cx, -stickBot);
      drawChopstickWood(st, cx, stickTop, stickBot, halfTopW, halfBotW, null, 0, 0, 1);
      ctx.restore();

      if (mode === 'aiming') {
        drawPullHands(cx, stickTop + stickLen * 0.22, forceRatio);
      }
    }

    // Particles
    for (const pt of particles) {
      const alpha = Math.max(0, 1 - pt.age / pt.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.rect) {
        ctx.fillRect(-pt.size * 0.6, -pt.size * 0.4, pt.size * 1.2, pt.size * 0.8);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Gauge always drawn on canvas
    drawGauge(st);

    // Stage banner pop
    if (stageBannerTimer > 0 && stageBannerText) {
      const a = Math.min(1, stageBannerTimer * 2.2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '900 13px "Pretendard", "Noto Sans CJK KR", sans-serif';
      const tw = ctx.measureText(stageBannerText).width + 24;
      const bx = cx - tw / 2;
      const by = 10;
      ctx.fillStyle = '#241c14';
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#fcedc3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stageBannerText, cx, by + 13.5);
      ctx.restore();
    }

    // Floating split verdict text
    if (floatingText) {
      const p = Math.min(1, floatingText.age / floatingText.life);
      const scale = p < 0.16 ? 0.7 + (p / 0.16) * 0.42 : 1.12 - Math.min(0.12, (p - 0.16) * 0.4);
      const alpha = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
      const fy = stickTop + stickLen * 0.36 - p * 34;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(cx, fy);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.font = '900 28px "Pretendard", "Noto Sans CJK KR", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fffaf0';
      ctx.strokeText(floatingText.text, 0, 0);
      ctx.fillStyle = floatingText.color;
      ctx.fillText(floatingText.text, 0, 0);

      if (floatingText.sub) {
        ctx.font = '800 13px "Pretendard", "Noto Sans CJK KR", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeText(floatingText.sub, 0, 24);
        ctx.fillStyle = '#241c14';
        ctx.fillText(floatingText.sub, 0, 24);
      }
      ctx.restore();
    }

    // Screen flash on impact
    if (flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 245, 214, ${flashAlpha})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;

    if (mode === 'aiming') {
      const st = STAGES[stageIdx];
      // Dynamic speed surge keeps higher stages genuinely lively
      const speedMod = 1 + st.surge * Math.sin(phase * 0.65 + gaugeDriftSeed);
      phase += dt * st.baseSpeed * speedMod;

      const base = Math.sin(phase);
      const harmonic = st.wobbleAmp * Math.sin(phase * st.wobbleFreq + gaugeDriftSeed);
      const drift = st.drift * Math.sin(now * 0.0017 + gaugeDriftSeed);
      const norm = Math.max(-1, Math.min(1, base * 0.88 + harmonic + drift));
      gaugePos = 50 + norm * 47.5;
      updateGaugeDOM(gaugePos);
    } else if (mode === 'splitting') {
      splitTimer += dt;
      if (splitTimer >= splitDuration) {
        advanceAfterSplit();
      }
    } else if (mode === 'idle') {
      // Gentle ambient pendulum on title screen
      phase += dt * 1.1;
      gaugePos = 50 + Math.sin(phase) * 32;
      updateGaugeDOM(gaugePos);
    }

    if (shakeMag > 0.1) shakeMag *= Math.pow(0.04, dt);
    else shakeMag = 0;

    if (flashAlpha > 0.005) flashAlpha *= Math.pow(0.01, dt);
    else flashAlpha = 0;

    if (stageBannerTimer > 0) stageBannerTimer = Math.max(0, stageBannerTimer - dt);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.rot += pt.vrot * dt;
    }

    if (floatingText) {
      floatingText.age += dt;
      if (floatingText.age >= floatingText.life) floatingText = null;
    }

    render();
    requestAnimationFrame(loop);
  }

  // 1080×1350 '반갈죽 장인 인증서' PNG Generator
  function downloadCertificate() {
    const W = 1080;
    const H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    const certBestSym = save.bestSym;
    const certBestStreak = save.bestStreak;
    const certPerfects = save.perfectCount;
    const certStreak = Math.max(lastStreakSnapshot, streak);
    const certTitle = getTitle(certBestStreak, certBestSym);
    const certSkew = lastRunBestSym > 0 ? lastRunBestSkew : lastDisplaySkew;
    const certDate = new Date();
    const dateStr = `${certDate.getFullYear()}.${String(certDate.getMonth() + 1).padStart(2, '0')}.${String(certDate.getDate()).padStart(2, '0')}`;
    const serialNum = String(1000 + ((certBestStreak * 73 + Math.round(certBestSym * 17) + save.totalSplits * 13) % 8999));

    // Hanji background
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fdf7e9');
    bg.addColorStop(1, '#efe0c0');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle vertical paper fiber lines
    g.fillStyle = 'rgba(130, 92, 46, 0.03)';
    for (let x = 0; x < W; x += 28) {
      g.fillRect(x, 0, 3, H);
    }

    // Outer double ornamental frame
    g.strokeStyle = '#34271c';
    g.lineWidth = 10;
    g.strokeRect(42, 42, W - 84, H - 84);
    g.strokeStyle = '#c58b35';
    g.lineWidth = 4;
    g.strokeRect(64, 64, W - 128, H - 128);

    // Corner motifs
    const corners = [
      [64, 64], [W - 64, 64], [64, H - 64], [W - 64, H - 64]
    ];
    for (const [cx, cy] of corners) {
      g.fillStyle = '#d9482b';
      g.beginPath();
      g.arc(cx, cy, 12, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#34271c';
      g.lineWidth = 3;
      g.stroke();
    }

    // Top serial & agency joke
    g.textAlign = 'center';
    g.fillStyle = '#6e5a47';
    g.font = '700 26px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText(`발급번호 NO. CS-${certDate.getFullYear()}-${serialNum}`, W / 2, 134);

    // Pill label
    g.fillStyle = '#d9482b';
    g.beginPath();
    g.roundRect(W / 2 - 190, 166, 380, 50, 25);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '800 26px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText('야식 평화 위원회 공식 인증', W / 2, 200);

    // Main Title
    g.fillStyle = '#241c14';
    g.font = '900 76px "Noto Serif CJK KR", "Pretendard", "Noto Sans CJK KR", serif';
    g.fillText('반갈죽 장인 인증서', W / 2, 312);

    // Divider
    g.strokeStyle = '#c58b35';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(180, 348);
    g.lineTo(W - 180, 348);
    g.stroke();

    // Illustration of the player's split chopstick pair inside a circle badge
    g.save();
    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    g.beginPath();
    g.arc(W / 2, 515, 130, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#d8be92';
    g.lineWidth = 4;
    g.setLineDash([10, 8]);
    g.stroke();
    g.setLineDash([]);

    const certCrack = buildCrackProfile(certSkew, certBestSym >= 78);
    const certStage = STAGES[getStageForStreak(certBestStreak)];
    const drawMiniHalf = (side) => {
      g.save();
      g.translate(W / 2 + side * 18, 616);
      g.rotate(side * 0.13);
      g.translate(-(W / 2), -616);
      g.beginPath();
      g.moveTo(W / 2 + side * 24, 412);
      for (const p of certCrack) {
        g.lineTo(W / 2 + p.offset * 0.65, 412 + (616 - 412) * p.t);
      }
      g.lineTo(W / 2 + side * 34, 616);
      g.closePath();
      g.fillStyle = side < 0 ? certStage.woodTop : certStage.woodBot;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = certStage.bandColor;
      g.fillRect(W / 2 - 44, 584, 88, 16);
      g.restore();
      g.strokeStyle = '#34271c';
      g.lineWidth = 4;
      g.stroke();
      g.restore();
    };
    drawMiniHalf(-1);
    drawMiniHalf(1);
    g.restore();

    // Awarded Title
    g.fillStyle = '#6e5a47';
    g.font = '700 28px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText('위 도전자는 탁월한 50:50 감각으로 아래 등급에 올랐음을 인증합니다.', W / 2, 706);

    g.fillStyle = '#a62f18';
    g.font = '900 54px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText(`「 ${certTitle} 」`, W / 2, 778);

    // Hero metric card: Best Symmetry
    g.fillStyle = '#fffaf0';
    g.strokeStyle = '#34271c';
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(120, 822, W - 240, 178, 28);
    g.fill();
    g.stroke();

    g.fillStyle = '#6e5a47';
    g.font = '800 28px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText('최고 대칭률', W / 2, 876);

    g.fillStyle = '#d9482b';
    g.font = '900 94px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText(`${certBestSym.toFixed(1)}%`, W / 2, 968);

    // Secondary 3-column metrics
    const cols = [
      { label: '최고 연승', val: `${certBestStreak}연승` },
      { label: '완벽 반갈죽', val: `${certPerfects}회` },
      { label: '최근 연승', val: `${certStreak}연승` }
    ];
    const boxW = 256;
    const gap = 36;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;
    cols.forEach((col, i) => {
      const bx = startX + i * (boxW + gap);
      g.fillStyle = i === 0 ? '#fcedc3' : '#fffaf0';
      g.strokeStyle = '#34271c';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(bx, 1028, boxW, 126, 22);
      g.fill();
      g.stroke();

      g.fillStyle = '#6e5a47';
      g.font = '700 24px "Pretendard", "Noto Sans CJK KR", sans-serif';
      g.fillText(col.label, bx + boxW / 2, 1072);

      g.fillStyle = '#241c14';
      g.font = '900 44px "Pretendard", "Noto Sans CJK KR", sans-serif';
      g.fillText(col.val, bx + boxW / 2, 1126);
    });

    // Red official stamp seal (lower right)
    g.save();
    g.translate(848, 1212);
    g.rotate(-0.14);
    g.fillStyle = 'rgba(217, 72, 43, 0.12)';
    g.strokeStyle = '#d9482b';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 52, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, 42, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#d9482b';
    g.textAlign = 'center';
    g.font = '900 20px "Noto Serif CJK KR", "Noto Sans CJK KR", serif';
    g.fillText('반갈죽', 0, -5);
    g.fillText('공인인', 0, 20);
    g.restore();

    // Footer text
    g.textAlign = 'left';
    g.fillStyle = '#6e5a47';
    g.font = '700 23px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText(`발급일: ${dateStr}`, 120, 1204);
    g.font = '600 19px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText('※ 본 인증서는 컵라면 앞에서만 자부심 효력이 있습니다.', 120, 1236);

    g.textAlign = 'center';
    g.fillStyle = '#8b7359';
    g.font = '700 19px "Pretendard", "Noto Sans CJK KR", sans-serif';
    g.fillText('나무젓가락 완벽 반갈죽 챌린지 · memezip.me', W / 2, 1272);

    // Download trigger
    const filename = `chopstick-split-cert-${certBestStreak}win-${Math.round(certBestSym * 10)}.png`;
    const triggerDownload = (url, revoke) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('1080×1350 인증서 PNG 저장 완료!');
    };

    if (c.toBlob) {
      c.toBlob((blob) => {
        if (blob) triggerDownload(URL.createObjectURL(blob), true);
        else triggerDownload(c.toDataURL('image/png'), false);
      }, 'image/png');
    } else {
      triggerDownload(c.toDataURL('image/png'), false);
    }
  }

  // Event Bindings
  elBtnStart.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  elBtnRetry.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  elBtnCert.addEventListener('click', (e) => {
    e.stopPropagation();
    downloadCertificate();
  });

  elBtnCertMini.addEventListener('click', () => {
    downloadCertificate();
  });

  elBtnMute.addEventListener('click', () => {
    save.muted = !save.muted;
    sfx.setMuted(save.muted);
    writeSave(save);
    updateHUD();
    showToast(save.muted ? '효과음 음소거' : '효과음 켜짐');
  });

  // Zero-delay mobile & PC tap handling on split button & canvas area
  elBtnSplit.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    attemptSplit();
  });

  elShell.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.target.closest('.overlay-card')) return;
    if (mode === 'aiming') {
      e.preventDefault();
      attemptSplit();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key;
    if (key === 'm' || key === 'M') {
      elBtnMute.click();
      return;
    }
    if (key === ' ' || key === 'Enter') {
      if (mode === 'aiming') {
        e.preventDefault();
        attemptSplit();
      } else if (mode === 'idle' && document.activeElement !== elBtnMute && document.activeElement !== elBtnCertMini) {
        e.preventDefault();
        startGame();
      } else if (mode === 'gameover' && document.activeElement !== elBtnCert && document.activeElement !== elBtnMute && document.activeElement !== elBtnCertMini) {
        e.preventDefault();
        startGame();
      }
      return;
    }
    if ((key === 'r' || key === 'R') && (mode === 'gameover' || mode === 'idle')) {
      startGame();
    }
  });

  window.addEventListener('resize', resize);

  // Boot
  resize();
  updateHUD();
  requestAnimationFrame(loop);
})();
