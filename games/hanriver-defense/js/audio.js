'use strict';

window.HR_AUDIO = (function () {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  try {
    muted = localStorage.getItem('hr_defense_muted') === '1';
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (!noiseBuf && ctx) {
      const len = ctx.sampleRate * 1.2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    try {
      localStorage.setItem('hr_defense_muted', muted ? '1' : '0');
    } catch (e) {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  // 푸드덕! (Bird wing flap / scatter)
  function playFlap() {
    const c = ensureContext();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const flaps = 3;
    for (let i = 0; i < flaps; i++) {
      const t = now + i * 0.055;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 + i * 110, t);
      filter.Q.setValueAtTime(1.8, t);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t);
      src.stop(t + 0.06);
    }
  }

  // 휘파람! (Crisp whistle for swipe combo & burst)
  function playWhistle(pitchScale) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const mult = pitchScale || 1;

    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320 * mult, now);
    osc.frequency.exponentialRampToValueAtTime(2150 * mult, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(1680 * mult, now + 0.24);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  // 시원한 캔따기! (Crisp beer can pop + effervescent fizz)
  function playCanOpen() {
    const c = ensureContext();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;

    // 1) Metallic tab snap
    const snap = c.createOscillator();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1950, now);
    snap.frequency.exponentialRampToValueAtTime(420, now + 0.032);
    const snapGain = c.createGain();
    snapGain.gain.setValueAtTime(0.24, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    snap.connect(snapGain);
    snapGain.connect(c.destination);
    snap.start(now);
    snap.stop(now + 0.04);

    // 2) Second metallic pop
    const pop = c.createOscillator();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(880, now + 0.038);
    pop.frequency.exponentialRampToValueAtTime(260, now + 0.075);
    const popGain = c.createGain();
    popGain.gain.setValueAtTime(0.18, now + 0.038);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    pop.connect(popGain);
    popGain.connect(c.destination);
    pop.start(now + 0.038);
    pop.stop(now + 0.085);

    // 3) Crisp fizz tail (치이익!)
    const fizz = c.createBufferSource();
    fizz.buffer = noiseBuf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4600, now + 0.04);
    const fizzGain = c.createGain();
    fizzGain.gain.setValueAtTime(0.001, now + 0.04);
    fizzGain.gain.linearRampToValueAtTime(0.16, now + 0.07);
    fizzGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    fizz.connect(hp);
    hp.connect(fizzGain);
    fizzGain.connect(c.destination);
    fizz.start(now + 0.04);
    fizz.stop(now + 0.45);
  }

  // Tap slap / shoo impact
  function playSlap() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  // Wind gust disperse
  function playWind() {
    const c = ensureContext();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.24);
    filter.Q.setValueAtTime(2.5, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
    src.stop(now + 0.26);
  }

  // Seagull screech
  function playScreech() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.linearRampToValueAtTime(1120, now + 0.14);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Food hit thud
  function playHurt() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Upgrade chime
  function playUpgrade() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach(function (freq, idx) {
      const t = now + idx * 0.055;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  // Stage Clear fanfare + can pop
  function playVictory() {
    playCanOpen();
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + 0.08;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function (freq, idx) {
      const t = now + idx * 0.09;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  // Game Over descending tone
  function playFail() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const notes = [392, 349.23, 293.66, 220];
    notes.forEach(function (freq, idx) {
      const t = now + idx * 0.11;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  return {
    isMuted,
    setMuted,
    toggleMute,
    playFlap,
    playWhistle,
    playCanOpen,
    playSlap,
    playWind,
    playScreech,
    playHurt,
    playUpgrade,
    playVictory,
    playFail
  };
})();
