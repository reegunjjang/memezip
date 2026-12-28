/* ============================================================
   동네 사진관: Web Audio API 프로시저럴 효과음 엔진
   셔터 찰칵, 플래시, AF 비프, 보정 팝, 인화 출력음, 팬파레
   ============================================================ */

window.PhotoAudio = (() => {
  let ctx = null;
  let muted = false;

  function loadMutePref() {
    try {
      muted = localStorage.getItem('photoStudioMuted_v1') === '1';
    } catch (_) {
      muted = false;
    }
    return muted;
  }

  function saveMutePref() {
    try {
      localStorage.setItem('photoStudioMuted_v1', muted ? '1' : '0');
    } catch (_) {}
  }

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    saveMutePref();
    if (!muted) {
      ensureCtx();
      playClick();
    }
    return muted;
  }

  function makeNoiseBuffer(ac, duration) {
    const sampleRate = ac.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ac.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playClick() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  function playAFBeep() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [0, 0.065].forEach((offset) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2180, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.055, now + offset + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.048);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    });
  }

  function playShutter() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;

    // 1st curtain mechanical snap
    const noise1 = ac.createBufferSource();
    noise1.buffer = makeNoiseBuffer(ac, 0.055);
    const hp1 = ac.createBiquadFilter();
    hp1.type = 'bandpass';
    hp1.frequency.setValueAtTime(2400, now);
    hp1.Q.setValueAtTime(1.4, now);
    const g1 = ac.createGain();
    g1.gain.setValueAtTime(0.32, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    noise1.connect(hp1).connect(g1).connect(ac.destination);
    noise1.start(now);

    // 2nd curtain click
    const noise2 = ac.createBufferSource();
    noise2.buffer = makeNoiseBuffer(ac, 0.065);
    const bp2 = ac.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(1600, now + 0.055);
    bp2.Q.setValueAtTime(1.2, now + 0.055);
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.24, now + 0.055);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    noise2.connect(bp2).connect(g2).connect(ac.destination);
    noise2.start(now + 0.055);

    // Soft flash capacitor pop + subtle whine
    const osc = ac.createOscillator();
    const go = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now + 0.02);
    osc.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
    go.gain.setValueAtTime(0.025, now + 0.02);
    go.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    osc.connect(go).connect(ac.destination);
    osc.start(now + 0.02);
    osc.stop(now + 0.25);
  }

  function playCropSnap() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  function playRetouchPop(comboStep = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const base = 520 * Math.pow(1.12, Math.min(comboStep, 6));
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.085);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playMiss() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(130, now + 0.11);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function playPrintWhir(grade) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;

    // Thermal photo printer motor whir
    const motor = ac.createOscillator();
    const motorGain = ac.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(112, now);
    motor.frequency.linearRampToValueAtTime(148, now + 0.28);
    motor.frequency.linearRampToValueAtTime(98, now + 0.42);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, now);
    motorGain.gain.setValueAtTime(0.075, now);
    motorGain.gain.linearRampToValueAtTime(0.09, now + 0.2);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    motor.connect(lp).connect(motorGain).connect(ac.destination);
    motor.start(now);
    motor.stop(now + 0.46);

    // Paper slide rustle
    const paper = ac.createBufferSource();
    paper.buffer = makeNoiseBuffer(ac, 0.34);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now + 0.1);
    const pg = ac.createGain();
    pg.gain.setValueAtTime(0.001, now + 0.08);
    pg.gain.linearRampToValueAtTime(0.08, now + 0.18);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    paper.connect(bp).connect(pg).connect(ac.destination);
    paper.start(now + 0.08);

    // Grade chime
    const notes = grade === 'S'
      ? [587.33, 739.99, 880, 1174.66]
      : grade === 'A'
        ? [523.25, 659.25, 783.99]
        : grade === 'B'
          ? [440, 554.37]
          : [330, 293.66];

    notes.forEach((freq, idx) => {
      const t = now + 0.24 + idx * 0.065;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  function playWarningTick() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  function playStageResult(success) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const seq = success
      ? [523.25, 659.25, 783.99, 1046.5]
      : [392.0, 349.23, 311.13, 261.63];
    seq.forEach((freq, i) => {
      const t = now + i * 0.095;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  loadMutePref();

  return {
    isMuted,
    toggleMute,
    playClick,
    playAFBeep,
    playShutter,
    playCropSnap,
    playRetouchPop,
    playMiss,
    playPrintWhir,
    playWarningTick,
    playStageResult
  };
})();
