/* Procedural Web Audio Sound Engine: Campfire Crackle, Rain, Tarp, BBQ Sizzle & SFX */
window.CAMP_AUDIO = (function () {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let noiseBuffer = null;

  // Ambient continuous nodes
  let fireGain = null;
  let fireFilter = null;
  let rainGain = null;
  let rainFilter = null;
  let ambRunning = false;
  let crackleTimer = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended' && !muted) {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);

      // Pre-build 2-second white noise buffer
      const sr = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      setupAmbience();
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  function setupAmbience() {
    if (!ctx || !noiseBuffer || ambRunning) return;
    ambRunning = true;

    // 1. Warm Hearth Low Rumble
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = noiseBuffer;
    fireSrc.loop = true;

    fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 240;

    fireGain = ctx.createGain();
    fireGain.gain.value = 0.0;

    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(masterGain);
    fireSrc.start();

    // 2. Rain Shower Continuous Ambience
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;

    rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.65;

    rainGain = ctx.createGain();
    rainGain.gain.value = 0.0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.04);
    }
  }

  function isMuted() {
    return muted;
  }

  // Update dynamic ambient mix every frame (fireTemp 0..100, rainLevel 0..1.5, tarpUp bool, active bool)
  function updateAmbience(dt, fireTemp, rainLevel, tarpUp, isPlaying) {
    if (!ctx || !ambRunning || muted) return;
    const now = ctx.currentTime;
    const scale = isPlaying ? 1.0 : 0.45;

    // Hearth rumble scales with fire heat
    const fireVol = Math.max(0, Math.min(1, fireTemp / 100)) * 0.16 * scale;
    fireGain.gain.setTargetAtTime(fireVol, now, 0.12);
    fireFilter.frequency.setTargetAtTime(160 + fireTemp * 2.2, now, 0.12);

    // Rain volume & tone (tarp creates cozy muffled patter; uncovered rain hisses sharper)
    const rNorm = Math.max(0, Math.min(1.5, rainLevel));
    const rVol = rNorm * (tarpUp ? 0.13 : 0.19) * scale;
    rainGain.gain.setTargetAtTime(rVol, now, 0.12);
    rainFilter.frequency.setTargetAtTime(tarpUp ? 720 : 2400, now, 0.12);

    // Random wood crackle ("타닥타닥") pops
    if (fireTemp > 14) {
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        const rate = 0.12 + (1 - Math.min(1, fireTemp / 100)) * 0.35;
        crackleTimer = rate * (0.45 + Math.random() * 1.15);
        playCracklePop(fireTemp, scale);
      }
    }
  }

  function playCracklePop(fireTemp, scale) {
    if (!ctx || !noiseBuffer || muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1700 + Math.random() * 2800;
    filter.Q.value = 2.8;

    const g = ctx.createGain();
    const peak = (0.045 + Math.random() * 0.08) * (0.5 + fireTemp / 160) * scale;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.025 + Math.random() * 0.03);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);

    const offset = Math.random() * 1.5;
    src.start(now, offset, 0.07);
  }

  function playWoodAdd() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    // Hollow wood thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.13);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    // Quick ember spark burst
    playCracklePop(95, 1.3);
  }

  function playFan() {
    if (!ensureContext() || muted || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.25);
    filter.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now, Math.random() * 1.2, 0.28);
  }

  function playTarp(isOpen) {
    if (!ensureContext() || muted || !noiseBuffer) return;
    const now = ctx.currentTime;
    // Fabric snap
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isOpen ? 600 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(isOpen ? 1200 : 420, now + 0.16);
    filter.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now, 0.2, 0.2);

    // Pole click tone
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isOpen ? 460 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(isOpen ? 680 : 210, now + 0.09);
    og.gain.setValueAtTime(0.14, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(og);
    og.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playPlaceFood() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playGoldenReady() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function playPerfectPull(combo) {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const base = 523.25 * Math.pow(1.06, Math.min(8, combo)); // C5 climbing with combo
    const notes = [base, base * 1.25, base * 1.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  function playUnderCooked() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.linearRampToValueAtTime(210, now + 0.14);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playBurn() {
    if (!ensureContext() || muted || !noiseBuffer) return;
    const now = ctx.currentTime;
    // Harsh hiss
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now, 0.1, 0.38);

    // Sad descending saw
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.32);
    og.gain.setValueAtTime(0.14, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(og);
    og.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  function playRainAlert() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    // Gentle double chime + soft distant thunder
    [587.33, 440].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  function playStageClear() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  function playGameOver() {
    if (!ensureContext() || muted) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.13;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }

  return {
    unlock,
    setMuted,
    isMuted,
    updateAmbience,
    playWoodAdd,
    playFan,
    playTarp,
    playPlaceFood,
    playGoldenReady,
    playPerfectPull,
    playUnderCooked,
    playBurn,
    playRainAlert,
    playStageClear,
    playGameOver
  };
})();
