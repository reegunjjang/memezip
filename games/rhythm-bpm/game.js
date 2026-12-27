(() => {
  'use strict';

  const GUIDE_BEATS = 4;
  const BLIND_BEATS = 16;
  const STORAGE_KEY = 'memezip_rhythm_bpm_v1';
  const MAX_SWING_DEG = 30;
  const TAP_KEYS = new Set(['Space', 'Enter', 'KeyJ', 'KeyF', 'KeyZ', 'KeyX']);

  const GRADES = [
    {
      id: 'S+',
      maxMae: 15,
      title: '인간 원자 메트로놈',
      quote: '소름... 혹시 손목 안에 수정진동자 숨기셨나요?',
      sealBg: '#f6d57a',
      sealEdge: '#9b640e',
      sealInk: '#1c1205',
      barAccent: '#38b580',
    },
    {
      id: 'S',
      maxMae: 28,
      title: '마스터 드루머',
      quote: '녹음실 엔지니어가 울고 갈 황금 박자감입니다.',
      sealBg: '#f2c15a',
      sealEdge: '#8a5811',
      sealInk: '#1c1205',
      barAccent: '#38b580',
    },
    {
      id: 'A',
      maxMae: 45,
      title: '무대 체질 리듬러',
      quote: '합주실 첫 박부터 바로 투입 가능한 탄탄한 그루브!',
      sealBg: '#66c99b',
      sealEdge: '#1e6e49',
      sealInk: '#0a2618',
      barAccent: '#38b580',
    },
    {
      id: 'B',
      maxMae: 70,
      title: '후렴구 박수 에이스',
      quote: '박수는 완벽! 어깨 힘만 살짝 빼면 프로급이에요.',
      sealBg: '#7fb2eb',
      sealEdge: '#27548c',
      sealInk: '#0c1f36',
      barAccent: '#5294e2',
    },
    {
      id: 'C',
      maxMae: 105,
      title: '밀당의 고수',
      quote: '자신만의 자유로운 루바토 세계를 구축하셨군요.',
      sealBg: '#f0b26d',
      sealEdge: '#8f5213',
      sealInk: '#261404',
      barAccent: '#e6a22e',
    },
    {
      id: 'D',
      maxMae: Infinity,
      title: '야생의 재즈 영혼',
      quote: '메트로놈이 당신의 박자를 따라가기로 결정했습니다.',
      sealBg: '#ed8475',
      sealEdge: '#8e271a',
      sealInk: '#2b0905',
      barAccent: '#e24d3a',
    },
  ];

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const screens = {
    intro: $('introScreen'),
    play: $('playScreen'),
    result: $('resultScreen'),
  };

  const els = {
    bestChip: $('bestChip'),
    bestDetail: $('bestDetail'),
    muteBtn: $('muteBtn'),
    muteIcon: $('muteIcon'),
    muteLabel: $('muteLabel'),
    bpmBtns: Array.from(document.querySelectorAll('.bpm-btn')),
    startBtn: $('startBtn'),
    abortBtn: $('abortBtn'),
    phaseBadge: $('phaseBadge'),
    bpmReadout: $('bpmReadout'),
    metronomeStage: $('metronomeStage'),
    pendulumArm: $('pendulumArm'),
    beatRing: $('beatRing'),
    guideNumber: $('guideNumber'),
    blindCurtain: $('blindCurtain'),
    blindCountNum: $('blindCountNum'),
    blindSub: $('blindSub'),
    guideDots: Array.from(document.querySelectorAll('#guideDots .g-dot')),
    progressRow: $('progressRow'),
    tapPad: $('tapPad'),
    tapRipple: $('tapRipple'),
    tapLabelMain: $('tapLabelMain'),
    tapLabelSub: $('tapLabelSub'),
    playHint: $('playHint'),
    resBpmTag: $('resBpmTag'),
    newRecordTag: $('newRecordTag'),
    gradeSeal: $('gradeSeal'),
    resultGradeTitle: $('resultGradeTitle'),
    resultQuote: $('resultQuote'),
    kpiMae: $('kpiMae'),
    kpiAcc: $('kpiAcc'),
    kpiEstBpm: $('kpiEstBpm'),
    errorChart: $('errorChart'),
    replayBtn: $('replayBtn'),
    replayNote: $('replayNote'),
    statBias: $('statBias'),
    statBestBeat: $('statBestBeat'),
    statWorstBeat: $('statWorstBeat'),
    retryBtn: $('retryBtn'),
    downloadBtn: $('downloadBtn'),
    previewCertBtn: $('previewCertBtn'),
    copyBtn: $('copyBtn'),
    homeBtn: $('homeBtn'),
    certModal: $('certModal'),
    closeModalBtn: $('closeModalBtn'),
    modalDownloadBtn: $('modalDownloadBtn'),
    certCanvas: $('certCanvas'),
    toast: $('toast'),
  };

  // Persistent state
  let store = loadStore();
  let selectedMode = '100'; // '80' | '100' | '120' | '140' | 'random'
  let phase = 'intro'; // 'intro' | 'guide' | 'blind' | 'finishing' | 'result'
  let currentBpm = 100;
  let isRandomRound = false;
  let intervalMs = 600;
  let startPerf = 0;
  let lastGuideBeatShown = -1;
  let blindActivated = false;
  let taps = []; // elapsed ms relative to startPerf
  let lastTapPerf = -Infinity;
  let rafId = 0;
  let finishTimer = 0;
  let toastTimer = 0;
  let latestResult = null;

  // Audio state
  let audioCtx = null;
  let guideOscNodes = [];
  let replayTimer = 0;
  let replayActive = false;
  let replayStartPerf = 0;
  let replayIndex = -1;
  let replayAudioTimers = [];

  // Build 16 progress pills once
  const progressDots = [];
  for (let i = 0; i < BLIND_BEATS; i++) {
    const dot = document.createElement('span');
    dot.className = 'p-dot';
    els.progressRow.appendChild(dot);
    progressDots.push(dot);
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { muted: false, bestMae: null, bestBpm: null, bestByMode: {}, plays: 0 };
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed.muted),
        bestMae: typeof parsed.bestMae === 'number' ? parsed.bestMae : null,
        bestBpm: typeof parsed.bestBpm === 'number' ? parsed.bestBpm : null,
        bestByMode: parsed.bestByMode && typeof parsed.bestByMode === 'object' ? parsed.bestByMode : {},
        plays: Number.isFinite(parsed.plays) ? parsed.plays : 0,
      };
    } catch {
      return { muted: false, bestMae: null, bestBpm: null, bestByMode: {}, plays: 0 };
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(msg, duration = 2200) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, duration);
  }

  function updateMuteUI() {
    els.muteBtn.setAttribute('aria-pressed', String(store.muted));
    els.muteIcon.textContent = store.muted ? '🔇' : '🔊';
    els.muteLabel.textContent = store.muted ? '무음' : '소리';
  }

  function updateBestUI() {
    if (store.bestMae !== null) {
      els.bestChip.textContent = `최고 ${store.bestMae.toFixed(1)}ms`;
      const modeKey = selectedMode;
      const modeBest = store.bestByMode[modeKey];
      if (typeof modeBest === 'number') {
        els.bestDetail.textContent = `선택 모드 최고 ${modeBest.toFixed(1)}ms · 전체 ${store.bestMae.toFixed(1)}ms (${store.plays}회 도전)`;
      } else {
        els.bestDetail.textContent = `전체 최고 ${store.bestMae.toFixed(1)}ms (${store.bestBpm} BPM) · ${store.plays}회 도전`;
      }
    } else {
      els.bestChip.textContent = '최고 --';
      els.bestDetail.textContent = '아직 기록 없음 · 첫 도전을 시작하세요';
    }
  }

  function switchScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
  }

  // Web Audio API synthesizer
  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playWoodblock(time, accent, gainScale = 1) {
    if (!audioCtx || store.muted) return;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    const baseFreq = accent ? 1240 : 880;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.68, time + 0.045);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 1.92, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 1.15, time);
    filter.Q.setValueAtTime(3.2, time);

    const peak = (accent ? 0.42 : 0.28) * gainScale;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + 0.095);
    osc2.stop(time + 0.095);
    guideOscNodes.push(osc, osc2);
  }

  function playTapSound(gainScale = 1) {
    if (store.muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm tactile drum-pad thud (neutral timbre, gives zero pitch clue about BPM)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.065);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32 * gainScale, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  function playReplayTapAt(time) {
    if (!audioCtx || store.muted) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, time);
    osc.frequency.exponentialRampToValueAtTime(120, time + 0.055);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.075);
  }

  function playResultChord(gradeId) {
    if (store.muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + 0.02;
    const chords = {
      'S+': [523.25, 659.25, 783.99, 1046.5],
      S: [523.25, 659.25, 783.99],
      A: [440, 554.37, 659.25],
      B: [392, 493.88, 587.33],
      C: [349.23, 440, 493.88],
      D: [293.66, 349.23, 415.3],
    };
    const notes = chords[gradeId] || chords.B;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  function stopScheduledAudio() {
    guideOscNodes.forEach((node) => {
      try { node.stop(); } catch {}
    });
    guideOscNodes = [];
  }

  function stopReplay() {
    replayActive = false;
    cancelAnimationFrame(replayTimer);
    replayAudioTimers.forEach((id) => clearTimeout(id));
    replayAudioTimers = [];
    els.replayBtn.classList.remove('playing');
    els.replayBtn.textContent = '▶ 비교 듣기';
    els.replayNote.classList.add('hidden');
    if (latestResult) {
      drawErrorChart(latestResult, -1, 1);
    }
  }

  function clearRunTimers() {
    cancelAnimationFrame(rafId);
    clearTimeout(finishTimer);
    stopScheduledAudio();
    stopReplay();
  }

  function pickBpm() {
    if (selectedMode === 'random') {
      isRandomRound = true;
      // Clean integers between 76 and 148 in steps of 2
      return 76 + Math.floor(Math.random() * 37) * 2;
    }
    isRandomRound = false;
    return Number(selectedMode);
  }

  function startRound() {
    clearRunTimers();
    els.certModal.classList.add('hidden');

    currentBpm = pickBpm();
    intervalMs = 60000 / currentBpm;
    taps = [];
    lastTapPerf = -Infinity;
    lastGuideBeatShown = -1;
    blindActivated = false;
    phase = 'guide';

    // Reset play screen UI
    els.phaseBadge.className = 'phase-badge guide';
    els.phaseBadge.textContent = '가이드 4박자';
    els.bpmReadout.textContent = isRandomRound ? '?? BPM' : `${currentBpm} BPM`;
    els.metronomeStage.classList.remove('hidden-blind');
    els.blindCurtain.classList.remove('visible');
    els.blindCountNum.textContent = '0';
    els.blindSub.textContent = '소리 OFF · 머릿속 박자만 믿으세요';
    els.guideNumber.textContent = '1';
    els.pendulumArm.style.transform = `rotate(${MAX_SWING_DEG}deg)`;
    els.guideDots.forEach((d) => d.classList.remove('active', 'done'));
    progressDots.forEach((d) => d.classList.remove('filled'));

    els.tapPad.className = 'tap-pad locked';
    els.tapLabelMain.textContent = '가이드 청취';
    els.tapLabelSub.textContent = '1·2·3·4 박자를 외우세요';
    els.playHint.textContent = '4박자가 끝나면 화면과 소리가 모두 꺼집니다';

    switchScreen('play');

    // Prepare audio and anchor startPerf
    const ctx = ensureAudio();
    const prepSec = 0.16;
    const nowPerf = performance.now();
    startPerf = nowPerf + prepSec * 1000;

    if (ctx && !store.muted) {
      const startAudio = ctx.currentTime + prepSec;
      for (let i = 0; i < GUIDE_BEATS; i++) {
        playWoodblock(startAudio + (i * intervalMs) / 1000, i === 0, 1);
      }
    }

    rafId = requestAnimationFrame(tickPlayLoop);
  }

  function triggerGuideBeatVisual(beatIdx) {
    els.guideNumber.textContent = String(beatIdx + 1);
    els.guideNumber.classList.remove('pop');
    void els.guideNumber.offsetWidth;
    els.guideNumber.classList.add('pop');

    els.beatRing.classList.remove('flash', 'accent');
    void els.beatRing.offsetWidth;
    if (beatIdx === 0) els.beatRing.classList.add('accent');
    els.beatRing.classList.add('flash');

    els.guideDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === beatIdx);
      dot.classList.toggle('done', i < beatIdx);
    });
  }

  function enterBlindMode() {
    if (blindActivated) return;
    blindActivated = true;
    phase = 'blind';

    els.guideDots.forEach((d) => {
      d.classList.remove('active');
      d.classList.add('done');
    });
    els.metronomeStage.classList.add('hidden-blind');
    els.blindCurtain.classList.add('visible');

    els.phaseBadge.className = 'phase-badge blind';
    els.phaseBadge.textContent = '무음 블라인드 16박';

    els.tapPad.className = 'tap-pad ready';
    els.tapLabelMain.textContent = 'TAP!';
    els.tapLabelSub.textContent = '같은 박자로 16번 탭하세요';
    els.playHint.textContent = '터치 · 클릭 · Space / Enter / J / F';
  }

  function tickPlayLoop() {
    if (phase !== 'guide' && phase !== 'blind') return;
    const elapsed = performance.now() - startPerf;

    if (!blindActivated) {
      if (elapsed >= 0) {
        const beatFloat = elapsed / intervalMs;
        // Swing pendulum from +MAX_SWING_DEG at beat 0 to -MAX_SWING_DEG at beat 1, etc.
        const angle = Math.cos(beatFloat * Math.PI) * MAX_SWING_DEG;
        els.pendulumArm.style.transform = `rotate(${angle.toFixed(2)}deg)`;

        const currentBeat = Math.floor(beatFloat);
        if (currentBeat >= 0 && currentBeat < GUIDE_BEATS && currentBeat !== lastGuideBeatShown) {
          lastGuideBeatShown = currentBeat;
          triggerGuideBeatVisual(currentBeat);
        }

        // Hide guide smoothly after beat 4 so player relies purely on internal pulse
        if (elapsed >= (GUIDE_BEATS - 0.52) * intervalMs) {
          enterBlindMode();
        }
      } else {
        // Gentle ready position before beat 1 strikes
        els.pendulumArm.style.transform = `rotate(${MAX_SWING_DEG}deg)`;
      }
    } else if (taps.length === 0 && elapsed > (GUIDE_BEATS + 2.5) * intervalMs) {
      els.blindSub.textContent = '지금 탭을 시작하세요! (총 16박)';
    }

    rafId = requestAnimationFrame(tickPlayLoop);
  }

  function handleTap(sourcePerf) {
    if (phase !== 'guide' && phase !== 'blind') return;

    const now = typeof sourcePerf === 'number' ? sourcePerf : performance.now();
    const elapsed = now - startPerf;

    // Only accept blind beat #1 starting ~0.55 beat before expected blind beat 1
    const acceptStart = (GUIDE_BEATS - 0.55) * intervalMs;
    if (elapsed < acceptStart) {
      // Gentle nudge without recording
      els.tapLabelSub.textContent = '아직 가이드 중! 4박자 직후부터 탭';
      return;
    }

    // Bounce protection for accidental double taps
    const minGap = Math.min(140, intervalMs * 0.28);
    if (now - lastTapPerf < minGap) return;
    lastTapPerf = now;

    if (!blindActivated) enterBlindMode();

    taps.push(elapsed);
    const count = taps.length;
    playTapSound(1);

    // Visual tap feedback (strictly player-driven, no BPM hint)
    els.tapPad.classList.add('hit');
    setTimeout(() => els.tapPad.classList.remove('hit'), 85);

    els.tapRipple.classList.remove('burst');
    void els.tapRipple.offsetWidth;
    els.tapRipple.classList.add('burst');

    els.blindCountNum.textContent = String(count);
    if (count - 1 < progressDots.length) {
      progressDots[count - 1].classList.add('filled');
    }

    if (count < BLIND_BEATS) {
      const remain = BLIND_BEATS - count;
      els.blindSub.textContent = remain <= 4 ? `마지막 ${remain}박! 집중!` : '소리 OFF · 머릿속 박자만 믿으세요';
      els.tapLabelMain.textContent = `${count} / 16`;
      els.tapLabelSub.textContent = remain <= 4 ? '거의 다 왔어요!' : '일정한 속도를 유지하세요';
    } else {
      // Done!
      phase = 'finishing';
      cancelAnimationFrame(rafId);
      els.tapPad.className = 'tap-pad locked';
      els.tapLabelMain.textContent = '측정 완료!';
      els.tapLabelSub.textContent = '박자 오차를 분석 중...';
      els.blindSub.textContent = '16박자 기록 완료!';
      finishTimer = setTimeout(() => {
        finalizeRound();
      }, 280);
    }
  }

  function pickGrade(mae) {
    return GRADES.find((g) => mae <= g.maxMae) || GRADES[GRADES.length - 1];
  }

  function computeResult() {
    const errors = taps.map((t, i) => {
      const expected = (GUIDE_BEATS + i) * intervalMs;
      return t - expected;
    });

    const absErrors = errors.map((e) => Math.abs(e));
    const mae = absErrors.reduce((a, b) => a + b, 0) / errors.length;
    const meanBias = errors.reduce((a, b) => a + b, 0) / errors.length;

    // Linear regression (OLS) of tapTime vs index to estimate player's internal tempo
    const n = taps.length;
    const meanX = (n - 1) / 2;
    const meanY = taps.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const dx = i - meanX;
      num += dx * (taps[i] - meanY);
      den += dx * dx;
    }
    const estInterval = den > 0 ? Math.max(120, num / den) : intervalMs;
    const estBpm = 60000 / estInterval;

    // Best and worst beats
    let bestIdx = 0;
    let worstIdx = 0;
    for (let i = 1; i < errors.length; i++) {
      if (absErrors[i] < absErrors[bestIdx]) bestIdx = i;
      if (absErrors[i] > absErrors[worstIdx]) worstIdx = i;
    }

    // Score percentage (0..100), calibrated so 0ms = 100%, 15ms = 93.7%, 100ms = 58.0%
    const accuracy = Math.max(0, Math.min(100, 100 - mae * 0.42));
    const grade = pickGrade(mae);

    // Deterministic certificate serial
    const codeHash = Math.abs(Math.round(mae * 17 + currentBpm * 13 + estBpm * 7 + store.plays * 31)) % 9000 + 1000;
    const nowDate = new Date();
    const dateStr = `${nowDate.getFullYear()}.${String(nowDate.getMonth() + 1).padStart(2, '0')}.${String(nowDate.getDate()).padStart(2, '0')}`;

    return {
      bpm: currentBpm,
      isRandom: isRandomRound,
      modeKey: selectedMode,
      intervalMs,
      taps: taps.slice(),
      errors,
      mae,
      meanBias,
      estBpm,
      accuracy,
      bestBeat: bestIdx + 1,
      bestErr: errors[bestIdx],
      worstBeat: worstIdx + 1,
      worstErr: errors[worstIdx],
      grade,
      certCode: `MZ-BPM-${currentBpm}-${codeHash}`,
      dateStr,
    };
  }

  function formatSignedMs(val) {
    const rounded = Math.round(val);
    if (rounded === 0) return '0ms';
    return `${rounded > 0 ? '+' : ''}${rounded}ms`;
  }

  function finalizeRound() {
    const res = computeResult();
    latestResult = res;
    phase = 'result';

    const prevBest = store.bestMae;
    const isNewOverall = prevBest === null || res.mae < prevBest;
    const prevModeBest = store.bestByMode[res.modeKey];
    const isNewMode = typeof prevModeBest !== 'number' || res.mae < prevModeBest;

    store.plays += 1;
    if (isNewOverall) {
      store.bestMae = res.mae;
      store.bestBpm = res.bpm;
    }
    if (isNewMode) {
      store.bestByMode[res.modeKey] = res.mae;
    }
    saveStore();
    updateBestUI();

    // Populate result DOM
    els.resBpmTag.textContent = res.isRandom ? `랜덤 정체: ${res.bpm} BPM` : `${res.bpm} BPM`;
    els.newRecordTag.classList.toggle('hidden', !(isNewOverall || isNewMode));
    els.newRecordTag.textContent = isNewOverall ? '★ 전체 최고 기록 갱신' : '★ 이 템포 최고 기록';

    els.gradeSeal.textContent = res.grade.id;
    els.gradeSeal.style.background = res.grade.sealBg;
    els.gradeSeal.style.borderColor = res.grade.sealEdge;
    els.gradeSeal.style.color = res.grade.sealInk;

    els.resultGradeTitle.textContent = res.grade.title;
    els.resultQuote.textContent = res.grade.quote;
    els.kpiMae.textContent = `${res.mae.toFixed(1)} ms`;
    els.kpiAcc.textContent = `${res.accuracy.toFixed(1)}%`;
    els.kpiEstBpm.textContent = `${res.estBpm.toFixed(1)}`;

    let biasLabel = '정박 균형';
    if (res.meanBias < -8) biasLabel = `빨라짐 ${formatSignedMs(res.meanBias)}`;
    else if (res.meanBias > 8) biasLabel = `느려짐 ${formatSignedMs(res.meanBias)}`;
    else biasLabel = `거의 정박 ${formatSignedMs(res.meanBias)}`;

    els.statBias.textContent = biasLabel;
    els.statBestBeat.textContent = `${res.bestBeat}박 (${formatSignedMs(res.bestErr)})`;
    els.statWorstBeat.textContent = `${res.worstBeat}박 (${formatSignedMs(res.worstErr)})`;

    switchScreen('result');
    playResultChord(res.grade.id);

    // Animate 16-beat error chart
    animateErrorChart(res);

    // Render 1080x1350 certificate PNG canvas
    renderCertificate(els.certCanvas, res);
  }

  function animateErrorChart(res) {
    const start = performance.now();
    const duration = 560;
    function frame(now) {
      if (phase !== 'result' || replayActive) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      drawErrorChart(res, -1, eased);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function barColorForErr(absMs) {
    if (absMs <= 25) return '#38b580';
    if (absMs <= 60) return '#e6a22e';
    return '#e24d3a';
  }

  function drawErrorChart(res, highlightIdx, progress) {
    const canvas = els.errorChart;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#14100d';
    ctx.fillRect(0, 0, W, H);

    const padL = 48;
    const padR = 16;
    const padT = 22;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const midY = padT + plotH / 2;

    const maxAbs = Math.max(60, Math.ceil(Math.max(...res.errors.map(Math.abs)) / 20) * 20);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    [-maxAbs, -maxAbs / 2, maxAbs / 2, maxAbs].forEach((val) => {
      const y = midY - (val / maxAbs) * (plotH / 2 - 4);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
    });

    // Perfect ±25ms band
    const bandPx = (Math.min(25, maxAbs) / maxAbs) * (plotH / 2 - 4);
    ctx.fillStyle = 'rgba(56, 181, 128, 0.08)';
    ctx.fillRect(padL, midY - bandPx, plotW, bandPx * 2);

    // Center zero line
    ctx.strokeStyle = 'rgba(245, 208, 120, 0.55)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, midY);
    ctx.lineTo(W - padR, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Y axis labels
    ctx.fillStyle = '#8d806e';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${maxAbs}`, padL - 8, padT + 4);
    ctx.fillText('0ms', padL - 8, midY);
    ctx.fillText(`-${maxAbs}`, padL - 8, H - padB - 4);

    // Bars
    const step = plotW / BLIND_BEATS;
    const barW = Math.max(12, step * 0.58);
    res.errors.forEach((err, i) => {
      const x = padL + i * step + (step - barW) / 2;
      const clamped = Math.max(-maxAbs, Math.min(maxAbs, err));
      const barH = (clamped / maxAbs) * (plotH / 2 - 4) * progress;

      const isHi = i === highlightIdx;
      ctx.fillStyle = isHi ? '#f5d078' : barColorForErr(Math.abs(err));
      const drawH = Math.abs(barH) < 3 ? (barH >= 0 ? 3 : -3) : barH;
      const y = drawH >= 0 ? midY - drawH : midY;
      roundRect(ctx, x, y, barW, Math.abs(drawH), 4);
      ctx.fill();

      // Highlight column glow during replay
      if (isHi) {
        ctx.strokeStyle = 'rgba(245, 208, 120, 0.75)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, padT, barW + 4, plotH);
      }

      // Beat number labels
      ctx.fillStyle = isHi ? '#f5d078' : '#8d806e';
      ctx.font = isHi ? '800 11px sans-serif' : '600 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i + 1), x + barW / 2, H - padB + 8);
    });
  }

  function startReplay() {
    if (!latestResult) return;
    if (replayActive) {
      stopReplay();
      return;
    }

    const res = latestResult;
    replayActive = true;
    replayIndex = -1;
    els.replayBtn.classList.add('playing');
    els.replayBtn.textContent = '■ 정지';

    if (store.muted) {
      els.replayNote.classList.remove('hidden');
    } else {
      els.replayNote.classList.add('hidden');
      ensureAudio();
    }

    const prepMs = 120;
    replayStartPerf = performance.now() + prepMs;
    const baseExpected = GUIDE_BEATS * res.intervalMs;

    if (audioCtx && !store.muted) {
      const startAudio = audioCtx.currentTime + prepMs / 1000;
      for (let i = 0; i < BLIND_BEATS; i++) {
        // True metronome tick
        playWoodblock(startAudio + (i * res.intervalMs) / 1000, i % 4 === 0, 0.52);
        // Player tap sound at actual relative offset (clamped >= 0)
        const relSec = Math.max(0, (res.taps[i] - baseExpected) / 1000);
        playReplayTapAt(startAudio + relSec);
      }
    }

    const totalMs = BLIND_BEATS * res.intervalMs + 300;
    function tick() {
      if (!replayActive) return;
      const elapsed = performance.now() - replayStartPerf;
      const idx = Math.floor(elapsed / res.intervalMs);
      if (idx !== replayIndex && idx >= 0 && idx < BLIND_BEATS) {
        replayIndex = idx;
        drawErrorChart(res, replayIndex, 1);
      }
      if (elapsed >= totalMs) {
        stopReplay();
        return;
      }
      replayTimer = requestAnimationFrame(tick);
    }
    replayTimer = requestAnimationFrame(tick);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  // Render 1080 x 1350 Official Human Metronome Certificate PNG
  function renderCertificate(canvas, res) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const sans = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const serif = '"Noto Serif CJK KR", "AppleMyungjo", Georgia, serif';

    // Warm parchment background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fcf8ef');
    bg.addColorStop(0.5, '#f6eedc');
    bg.addColorStop(1, '#ede1c8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper grain stripes
    ctx.fillStyle = 'rgba(130, 95, 40, 0.025)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 1);
    }

    // Soft radial vignette
    const vig = ctx.createRadialGradient(W / 2, H * 0.42, 180, W / 2, H * 0.5, 760);
    vig.addColorStop(0, 'rgba(255,255,255,0.28)');
    vig.addColorStop(1, 'rgba(120,84,28,0.12)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Double brass/ink frame
    ctx.strokeStyle = '#b9821e';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    ctx.strokeStyle = '#261e16';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    // Corner brass squares
    const corners = [
      [64, 64], [W - 88, 64], [64, H - 88], [W - 88, H - 88],
    ];
    ctx.fillStyle = '#b9821e';
    corners.forEach(([cx, cy]) => {
      ctx.fillRect(cx, cy, 24, 24);
      ctx.fillStyle = '#fcf8ef';
      ctx.fillRect(cx + 6, cy + 6, 12, 12);
      ctx.fillStyle = '#b9821e';
    });

    // Top miniature metronome emblem
    ctx.save();
    ctx.translate(W / 2, 152);
    ctx.fillStyle = '#241b13';
    ctx.beginPath();
    ctx.moveTo(-34, 42);
    ctx.lineTo(-15, -40);
    ctx.lineTo(15, -40);
    ctx.lineTo(34, 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c28b22';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#f5d078';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(22, -32);
    ctx.stroke();

    ctx.fillStyle = '#e24d3a';
    ctx.beginPath();
    ctx.arc(14, -10, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c28b22';
    roundRect(ctx, -40, 38, 80, 12, 5);
    ctx.fill();
    ctx.restore();

    // Header label
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a6b17';
    ctx.font = `700 24px ${sans}`;
    ctx.fillText('OFFICIAL RHYTHM CERTIFICATION', W / 2, 238);

    // Main title
    ctx.fillStyle = '#1f1710';
    ctx.font = `900 72px ${serif}`;
    ctx.fillText('인간 메트로놈 인증서', W / 2, 326);

    // Divider with diamond
    ctx.strokeStyle = '#c28b22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 362);
    ctx.lineTo(W / 2 - 24, 362);
    ctx.moveTo(W / 2 + 24, 362);
    ctx.lineTo(W - 160, 362);
    ctx.stroke();
    ctx.fillStyle = '#c28b22';
    ctx.save();
    ctx.translate(W / 2, 362);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();

    // Metadata line
    ctx.fillStyle = '#6c5c46';
    ctx.font = `600 22px ${sans}`;
    ctx.fillText(`발급번호 ${res.certCode}   |   발급일 ${res.dateStr}   |   4박 가이드 · 무음 16박 측정`, W / 2, 408);

    // Grade Medallion
    const sealY = 532;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, sealY, 84, 0, Math.PI * 2);
    ctx.fillStyle = res.grade.sealEdge;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(W / 2, sealY, 74, 0, Math.PI * 2);
    ctx.fillStyle = res.grade.sealBg;
    ctx.fill();

    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = res.grade.sealEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, sealY, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = res.grade.sealInk;
    ctx.font = `900 72px ${serif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(res.grade.id, W / 2, sealY + 4);
    ctx.restore();

    // Grade Title & Quote
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#1f1710';
    ctx.font = `900 48px ${sans}`;
    ctx.fillText(res.grade.title, W / 2, 678);

    ctx.fillStyle = '#5a4b37';
    ctx.font = `600 25px ${sans}`;
    ctx.fillText(`“${res.grade.quote}”`, W / 2, 726);

    // Hero KPI Box
    roundRect(ctx, 108, 764, W - 216, 152, 20);
    ctx.fillStyle = '#201811';
    ctx.fill();
    ctx.strokeStyle = '#c28b22';
    ctx.lineWidth = 3;
    ctx.stroke();

    const kpis = [
      { label: '평균 절대 오차 (MAE)', value: `${res.mae.toFixed(1)} ms`, color: '#f5d078' },
      { label: '박자 정확도', value: `${res.accuracy.toFixed(1)}%`, color: '#fcf8ef' },
      { label: '목표 / 체감 BPM', value: `${res.bpm} / ${res.estBpm.toFixed(1)}`, color: '#fcf8ef' },
    ];
    const colW = (W - 216) / 3;
    kpis.forEach((k, idx) => {
      const cx = 108 + colW * idx + colW / 2;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(245,208,120,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(108 + colW * idx, 792);
        ctx.lineTo(108 + colW * idx, 888);
        ctx.stroke();
      }
      ctx.fillStyle = '#c5b49b';
      ctx.font = `700 20px ${sans}`;
      ctx.fillText(k.label, cx, 816);
      ctx.fillStyle = k.color;
      ctx.font = `900 40px ${sans}`;
      ctx.fillText(k.value, cx, 876);
    });

    // 16-beat error chart on certificate
    const chX = 108;
    const chY = 934;
    const chW = W - 216;
    const chH = 212;
    roundRect(ctx, chX, chY, chW, chH, 16);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    ctx.strokeStyle = '#d4c3a3';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4e3f2b';
    ctx.font = `800 21px ${sans}`;
    ctx.fillText('16박자 정박 대비 오차 (ms)', chX + 24, chY + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#847158';
    ctx.font = `600 18px ${sans}`;
    ctx.fillText('위: 느림(+)  ·  아래: 빠름(-)', chX + chW - 24, chY + 32);

    const pL = chX + 64;
    const pR = chX + chW - 24;
    const pT = chY + 52;
    const pB = chY + chH - 34;
    const pW = pR - pL;
    const pH = pB - pT;
    const midY = pT + pH / 2;
    const maxAbs = Math.max(60, Math.ceil(Math.max(...res.errors.map(Math.abs)) / 20) * 20);

    // ±25ms green band
    const band = (Math.min(25, maxAbs) / maxAbs) * (pH / 2 - 4);
    ctx.fillStyle = 'rgba(46, 158, 107, 0.12)';
    ctx.fillRect(pL, midY - band, pW, band * 2);

    ctx.strokeStyle = '#b9821e';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(pL, midY);
    ctx.lineTo(pR, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7e6c54';
    ctx.font = `600 16px ${sans}`;
    ctx.fillText(`+${maxAbs}`, pL - 10, pT + 4);
    ctx.fillText('0', pL - 10, midY);
    ctx.fillText(`-${maxAbs}`, pL - 10, pB - 4);

    const step = pW / BLIND_BEATS;
    const bW = step * 0.58;
    res.errors.forEach((err, i) => {
      const bx = pL + i * step + (step - bW) / 2;
      const clamped = Math.max(-maxAbs, Math.min(maxAbs, err));
      const bh = (clamped / maxAbs) * (pH / 2 - 4);
      const drawH = Math.abs(bh) < 4 ? (bh >= 0 ? 4 : -4) : bh;
      const by = drawH >= 0 ? midY - drawH : midY;
      ctx.fillStyle = Math.abs(err) <= 25 ? '#2e9e6b' : Math.abs(err) <= 60 ? '#d98e1e' : '#d64533';
      roundRect(ctx, bx, by, bW, Math.abs(drawH), 4);
      ctx.fill();

      if (i === 0 || i === 3 || i === 7 || i === 11 || i === 15) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#6f5e48';
        ctx.font = `700 16px ${sans}`;
        ctx.fillText(`${i + 1}`, bx + bW / 2, pB + 7);
      }
    });

    // Secondary stat line
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const biasTxt = res.meanBias < -8 ? `빨라짐 ${formatSignedMs(res.meanBias)}` : res.meanBias > 8 ? `느려짐 ${formatSignedMs(res.meanBias)}` : `거의 정박 ${formatSignedMs(res.meanBias)}`;
    ctx.fillStyle = '#4a3d2b';
    ctx.font = `700 22px ${sans}`;
    ctx.fillText(`성향: ${biasTxt}   ·   최고 정박: ${res.bestBeat}박 (${formatSignedMs(res.bestErr)})`, 112, 1188);

    ctx.fillStyle = '#7e6c54';
    ctx.font = `600 19.5px ${sans}`;
    ctx.fillText('위 사람은 무음 블라인드 16박자 테스트를 성실히 완수하였음을 인증합니다.', 112, 1222);

    // Official red stamp rotated
    ctx.save();
    ctx.translate(888, 1204);
    ctx.rotate(-0.2);
    ctx.strokeStyle = 'rgba(204, 52, 42, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(204, 52, 42, 0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 20px ${serif}`;
    ctx.fillText('밈집', 0, -11);
    ctx.font = `900 16px ${serif}`;
    ctx.fillText('공식인증', 0, 12);
    ctx.restore();

    // Watermark footer cleanly inside inner border
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9b876a';
    ctx.font = `700 18px ${sans}`;
    ctx.fillText('memezip.me  ·  인간 메트로놈 박자감 테스트', W / 2, 1264);
  }

  function downloadCertificate() {
    if (!latestResult) return;
    renderCertificate(els.certCanvas, latestResult);
    const filename = `human-metronome-${latestResult.bpm}bpm-${Math.round(latestResult.mae)}ms.png`;
    els.certCanvas.toBlob((blob) => {
      if (!blob) {
        // Fallback dataURL
        const link = document.createElement('a');
        link.download = filename;
        link.href = els.certCanvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        link.remove();
        showToast('인증서 PNG를 저장했습니다!');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('인증서 PNG를 저장했습니다!');
    }, 'image/png');
  }

  function copyResultText() {
    if (!latestResult) return;
    const r = latestResult;
    const text = [
      `[인간 메트로놈 박자감 테스트]`,
      `등급: ${r.grade.id} · ${r.grade.title}`,
      `목표: ${r.bpm} BPM (체감 ${r.estBpm.toFixed(1)} BPM)`,
      `평균 오차: ${r.mae.toFixed(1)}ms | 정확도: ${r.accuracy.toFixed(1)}%`,
      `최고 정박: ${r.bestBeat}박 (${formatSignedMs(r.bestErr)})`,
      `도전: memezip.me`,
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast('결과를 클립보드에 복사했어요!'))
        .catch(() => showToast('복사에 실패했습니다. 직접 캡처해 주세요.'));
    } else {
      showToast('복사를 지원하지 않는 환경입니다.');
    }
  }

  // Event wiring
  els.bpmBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.bpm;
      els.bpmBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateBestUI();
    });
  });

  els.muteBtn.addEventListener('click', () => {
    store.muted = !store.muted;
    saveStore();
    updateMuteUI();
    if (store.muted) {
      stopScheduledAudio();
    } else {
      ensureAudio();
      playTapSound(0.6);
    }
  });

  els.startBtn.addEventListener('click', startRound);
  els.retryBtn.addEventListener('click', startRound);
  els.abortBtn.addEventListener('click', () => {
    clearRunTimers();
    phase = 'intro';
    switchScreen('intro');
    updateBestUI();
  });
  els.homeBtn.addEventListener('click', () => {
    clearRunTimers();
    phase = 'intro';
    switchScreen('intro');
    updateBestUI();
  });

  // Instant pointerdown response for mobile & desktop
  els.tapPad.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    handleTap(performance.now());
  });

  els.replayBtn.addEventListener('click', startReplay);
  els.downloadBtn.addEventListener('click', downloadCertificate);
  els.modalDownloadBtn.addEventListener('click', downloadCertificate);
  els.previewCertBtn.addEventListener('click', () => {
    if (!latestResult) return;
    renderCertificate(els.certCanvas, latestResult);
    els.certModal.classList.remove('hidden');
  });
  els.closeModalBtn.addEventListener('click', () => els.certModal.classList.add('hidden'));
  els.certModal.addEventListener('click', (e) => {
    if (e.target === els.certModal) els.certModal.classList.add('hidden');
  });
  els.copyBtn.addEventListener('click', copyResultText);

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (!els.certModal.classList.contains('hidden')) {
      if (e.code === 'Escape') els.certModal.classList.add('hidden');
      return;
    }
    if (phase === 'guide' || phase === 'blind') {
      if (TAP_KEYS.has(e.code)) {
        e.preventDefault();
        handleTap(performance.now());
      } else if (e.code === 'Escape') {
        clearRunTimers();
        phase = 'intro';
        switchScreen('intro');
        updateBestUI();
      }
      return;
    }
    if (phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement !== els.startBtn) return;
      e.preventDefault();
      startRound();
      return;
    }
    if (phase === 'result' && e.code === 'Space') {
      e.preventDefault();
      startRound();
    }
  });

  // Expose tiny read-only debug getter for automated sanity checks
  window.__rhythmBpmState = () => ({
    phase,
    bpm: currentBpm,
    intervalMs,
    tapsCount: taps.length,
    blindActivated,
    muted: store.muted,
    latestResult: latestResult ? {
      grade: latestResult.grade.id,
      mae: Number(latestResult.mae.toFixed(2)),
      estBpm: Number(latestResult.estBpm.toFixed(2)),
    } : null,
  });

  // Init
  updateMuteUI();
  updateBestUI();
})();
