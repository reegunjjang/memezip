(() => {
  const MUTE_KEY = 'perfect_circle_muted_v1';
  let ctx = null;
  let muted = false;
  let drawOsc = null;
  let drawGain = null;
  let drawFilter = null;

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = !!next;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {}
    if (muted) {
      stopDrawTone();
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function startDrawTone() {
    const c = ensureContext();
    if (!c) return;
    stopDrawTone();

    const now = c.currentTime;
    drawOsc = c.createOscillator();
    drawFilter = c.createBiquadFilter();
    drawGain = c.createGain();

    drawOsc.type = 'triangle';
    drawOsc.frequency.setValueAtTime(440, now);

    drawFilter.type = 'lowpass';
    drawFilter.frequency.setValueAtTime(1400, now);

    drawGain.gain.setValueAtTime(0.0001, now);
    drawGain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);

    drawOsc.connect(drawFilter);
    drawFilter.connect(drawGain);
    drawGain.connect(c.destination);
    drawOsc.start(now);

    // Subtle start tick
    playBlip(580, 0.045, 0.04, 'sine');
  }

  function updateDrawTone(accuracyPct) {
    if (muted || !ctx || !drawOsc || !drawGain || !drawFilter) return;
    const now = ctx.currentTime;
    // Map accuracy 40..100 -> 260Hz..740Hz so precision sounds clean and high
    const clamped = Math.max(40, Math.min(100, accuracyPct));
    const norm = (clamped - 40) / 60;
    const freq = 260 + norm * norm * 480;
    const cutoff = 700 + norm * 1700;

    drawOsc.frequency.setTargetAtTime(freq, now, 0.035);
    drawFilter.frequency.setTargetAtTime(cutoff, now, 0.04);
  }

  function stopDrawTone() {
    if (!ctx || !drawOsc || !drawGain) {
      drawOsc = null;
      drawGain = null;
      drawFilter = null;
      return;
    }
    const now = ctx.currentTime;
    const osc = drawOsc;
    const gain = drawGain;
    drawOsc = null;
    drawGain = null;
    drawFilter = null;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.stop(now + 0.055);
    } catch (_) {}
  }

  function playBlip(freq, duration, volume, type = 'sine') {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playSuccess(score, isNewBest) {
    stopDrawTone();
    const c = ensureContext();
    if (!c) return;
    const notes = score >= 90 || isNewBest
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        if (!muted) playBlip(freq, 0.16, 0.06, 'triangle');
      }, idx * 65);
    });
  }

  function playFail() {
    stopDrawTone();
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.22);

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  window.GameAudio = {
    isMuted,
    setMuted,
    toggleMute,
    startDrawTone,
    updateDrawTone,
    stopDrawTone,
    playSuccess,
    playFail
  };
})();
