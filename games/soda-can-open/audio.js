/* Procedural Web Audio synthesizer for Soda Can Open. Zero external files. */
(function (root) {
  'use strict';

  let ctx = null;
  let noiseBuf = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf && ctx) {
      const len = ctx.sampleRate * 2.0;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuf = buf;
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  function playTap(calmRatio) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const t = Math.max(0, Math.min(1, calmRatio || 0));

    // Metallic aluminum hollow knock (pitch subtly lifts as foam settles)
    const baseFreq = 420 + t * 240;
    const osc = c.createOscillator();
    const osc2 = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.18, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.045);
    osc2.frequency.setValueAtTime(baseFreq * 2.42, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.08, now);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.11);
    osc2.stop(now + 0.11);

    // Subtle fingernail click transient
    if (noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 3200 + t * 1400;
      filt.Q.value = 4.5;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.025);
      src.connect(filt).connect(ng).connect(c.destination);
      src.start(now);
      src.stop(now + 0.03);
    }
  }

  function playRebound() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    osc.connect(lp).connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playTabSnap() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    // Crisp aluminum latch snap ("딱!")
    if (noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2600;
      const g = c.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
      src.connect(hp).connect(g).connect(c.destination);
      src.start(now);
      src.stop(now + 0.05);
    }

    const ping = c.createOscillator();
    const pg = c.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(2150, now);
    ping.frequency.exponentialRampToValueAtTime(1320, now + 0.075);
    pg.gain.setValueAtTime(0.15, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    ping.connect(pg).connect(c.destination);
    ping.start(now);
    ping.stop(now + 0.085);
  }

  function playFizz(duration, intensity) {
    const c = ensureContext();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const dur = Math.max(0.25, duration || 0.7);
    const amp = Math.max(0.05, Math.min(0.45, intensity || 0.24));

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.75;
    bp.frequency.setValueAtTime(6400, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.025);
    g.gain.exponentialRampToValueAtTime(amp * 0.48, now + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(bp).connect(g).connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Subtle rising micro-bubble crackles
    const pops = Math.floor(dur * 14);
    for (let i = 0; i < pops; i++) {
      const t = now + 0.06 + Math.random() * (dur - 0.1);
      const b = c.createOscillator();
      const bg = c.createGain();
      b.type = 'sine';
      const f = 900 + Math.random() * 1900;
      b.frequency.setValueAtTime(f, t);
      b.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.022);
      bg.gain.setValueAtTime(0.022 * (amp / 0.25), t);
      bg.gain.exponentialRampToValueAtTime(0.0005, t + 0.025);
      b.connect(bg).connect(c.destination);
      b.start(t);
      b.stop(t + 0.03);
    }
  }

  function playOpenSuccess(isPerfect) {
    playTabSnap();
    setTimeout(() => playFizz(isPerfect ? 0.62 : 0.75, isPerfect ? 0.21 : 0.28), 35);
    if (isPerfect) {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime + 0.08;
      const notes = [587.33, 739.99, 880, 1174.66]; // D5 F#5 A5 D6 sparkle
      notes.forEach((n, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n, now + idx * 0.055);
        g.gain.setValueAtTime(0.0001, now + idx * 0.055);
        g.gain.linearRampToValueAtTime(0.11, now + idx * 0.055 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.055 + 0.34);
        osc.connect(g).connect(c.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.36);
      });
    } else {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime + 0.06;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.075);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  function playExplosion() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    playTabSnap();

    // Heavy low-end boom
    const boom = c.createOscillator();
    const bg = c.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(165, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    bg.gain.setValueAtTime(0.55, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    boom.connect(bg).connect(c.destination);
    boom.start(now);
    boom.stop(now + 0.46);

    // Massive pressurized foam geyser roar
    if (noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(7500, now);
      lp.frequency.exponentialRampToValueAtTime(1100, now + 1.35);

      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.46, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.24, now + 0.45);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

      src.connect(lp).connect(ng).connect(c.destination);
      src.start(now);
      src.stop(now + 1.48);
    }

    // Frantic splash bubble pops
    for (let i = 0; i < 22; i++) {
      const t = now + 0.04 + Math.random() * 1.1;
      const p = c.createOscillator();
      const pg = c.createGain();
      p.type = 'sine';
      const f = 350 + Math.random() * 1200;
      p.frequency.setValueAtTime(f, t);
      p.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.045);
      pg.gain.setValueAtTime(0.055, t);
      pg.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
      p.connect(pg).connect(c.destination);
      p.start(t);
      p.stop(t + 0.055);
    }
  }

  function playNextCan() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.065);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  function playUiClick() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.035);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  root.SODA_AUDIO = {
    unlock,
    setMuted,
    isMuted,
    playTap,
    playRebound,
    playTabSnap,
    playFizz,
    playOpenSuccess,
    playExplosion,
    playNextCan,
    playUiClick
  };
})(window);
