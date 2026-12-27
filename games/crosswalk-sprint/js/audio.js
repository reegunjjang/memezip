/* Pure Web Audio synthesizer for crosswalk-sprint */
(function () {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  function tone(freqStart, freqEnd, duration, type, volume, delay) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume || 0.14, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, freq, volume, delay) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const bufferSize = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq || 1100, t0);
    filter.Q.setValueAtTime(1.4, t0);

    const gain = c.createGain();
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  function step(foot, combo) {
    const pitchBoost = Math.min(260, combo * 10);
    const base = foot === 'L' ? 190 : 240;
    tone(base + pitchBoost * 0.45, 78, 0.055, 'triangle', 0.15, 0);
    noiseBurst(0.045, foot === 'L' ? 950 : 1280, 0.11, 0);
  }

  function stumble() {
    tone(220, 72, 0.21, 'sawtooth', 0.14, 0);
    tone(140, 58, 0.18, 'square', 0.07, 0.04);
    noiseBurst(0.09, 460, 0.11, 0.02);
  }

  function signalBeep(urgency) {
    const f = urgency > 0.7 ? 2150 : urgency > 0.4 ? 1850 : 1580;
    tone(f, f * 0.96, 0.05, 'square', urgency > 0.7 ? 0.065 : 0.045, 0);
  }

  function stageClear(closeCall) {
    tone(523, 523, 0.08, 'triangle', 0.16, 0);
    tone(659, 659, 0.09, 'triangle', 0.16, 0.07);
    tone(784, 784, 0.14, 'triangle', 0.18, 0.14);
    if (closeCall) {
      tone(1046, 1174, 0.18, 'sine', 0.16, 0.22);
    }
  }

  function failRed() {
    // Car honk (double horn chord)
    tone(392, 386, 0.22, 'sawtooth', 0.11, 0);
    tone(494, 488, 0.22, 'sawtooth', 0.10, 0);
    tone(392, 382, 0.34, 'sawtooth', 0.12, 0.26);
    tone(494, 482, 0.34, 'sawtooth', 0.11, 0.26);
    // Traffic camera shutter
    noiseBurst(0.06, 2600, 0.16, 0.05);
    tone(1400, 320, 0.05, 'square', 0.05, 0.05);
  }

  function newBest() {
    const notes = [523, 659, 784, 1046];
    notes.forEach(function (n, idx) {
      tone(n, n, 0.12, 'triangle', 0.14, idx * 0.075);
    });
  }

  function buttonClick() {
    tone(640, 480, 0.04, 'sine', 0.08, 0);
  }

  function finishOneSec() {
    tone(880, 880, 0.12, 'square', 0.08, 0);
    tone(1174, 1174, 0.22, 'triangle', 0.16, 0.08);
    noiseBurst(0.06, 2400, 0.13, 0.02);
  }

  window.CS = window.CS || {};
  window.CS.audio = {
    ensureContext,
    setMuted,
    isMuted,
    step,
    stumble,
    signalBeep,
    stageClear,
    failRed,
    newBest,
    buttonClick,
    finishOneSec
  };
})();
