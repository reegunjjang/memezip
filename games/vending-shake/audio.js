/* Pure Web Audio API procedural sound engine (zero external assets) */
(function (global) {
  'use strict';

  const MUTE_KEY = 'vending_shake_muted_v1';
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function makeNoiseBuffer(audioCtx, duration) {
    const length = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playTone(c, opts) {
    const now = c.currentTime + (opts.delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + opts.dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.vol || 0.16, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  function playNoise(c, opts) {
    const now = c.currentTime + (opts.delay || 0);
    const src = c.createBufferSource();
    src.buffer = makeNoiseBuffer(c, opts.dur + 0.02);
    const filter = c.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.freq || 800, now);
    filter.Q.setValueAtTime(opts.q || 1.2, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.vol || 0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(now);
    src.stop(now + opts.dur + 0.03);
  }

  const Sound = {
    unlock() {
      ensureContext();
    },

    isMuted() {
      return muted;
    },

    setMuted(val) {
      muted = !!val;
      try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch (_) {}
      return muted;
    },

    toggleMute() {
      return Sound.setMuted(!muted);
    },

    /* Soft rhythmic cabinet tap (Sweet/Perfect) */
    tapPerfect(combo) {
      const c = ensureContext();
      if (!c) return;
      const boost = Math.min(combo || 0, 10) * 32;
      playTone(c, { type: 'triangle', freq: 520 + boost, endFreq: 760 + boost, dur: 0.09, vol: 0.16 });
      playTone(c, { type: 'sine', freq: 185, endFreq: 90, dur: 0.07, vol: 0.14 });
      playNoise(c, { filterType: 'bandpass', freq: 2100, q: 2.5, dur: 0.05, vol: 0.07 });
    },

    /* Heavy rattle cabinet shake */
    shake(intensity) {
      const c = ensureContext();
      if (!c) return;
      const k = Math.min(1.4, Math.max(0.5, intensity || 1));
      playTone(c, { type: 'sawtooth', freq: 118, endFreq: 54, dur: 0.12, vol: 0.12 * k });
      playNoise(c, { filterType: 'lowpass', freq: 720, q: 0.9, dur: 0.11, vol: 0.16 * k });
      playNoise(c, { filterType: 'highpass', freq: 2400, q: 1.5, dur: 0.06, vol: 0.05 * k });
    },

    /* Upper-shelf bump sound */
    topBump() {
      const c = ensureContext();
      if (!c) return;
      playTone(c, { type: 'triangle', freq: 240, endFreq: 110, dur: 0.11, vol: 0.18 });
      playNoise(c, { filterType: 'bandpass', freq: 1200, q: 1.4, dur: 0.08, vol: 0.12 });
    },

    /* Coil spring twang */
    spring() {
      const c = ensureContext();
      if (!c) return;
      playTone(c, { type: 'sine', freq: 620, endFreq: 310, dur: 0.14, vol: 0.07 });
    },

    /* Metallic can-on-can clank for chain collisions */
    clank() {
      const c = ensureContext();
      if (!c) return;
      playTone(c, { type: 'triangle', freq: 980, endFreq: 690, dur: 0.09, vol: 0.14 });
      playTone(c, { type: 'square', freq: 1460, endFreq: 1020, dur: 0.05, vol: 0.06 });
      playNoise(c, { filterType: 'bandpass', freq: 3100, q: 3.2, dur: 0.06, vol: 0.09 });
    },

    /* Heavy chute drop thud ("텅!") */
    dropThud() {
      const c = ensureContext();
      if (!c) return;
      playTone(c, { type: 'sine', freq: 160, endFreq: 52, dur: 0.18, vol: 0.28 });
      playTone(c, { type: 'triangle', freq: 410, endFreq: 190, dur: 0.09, vol: 0.11, delay: 0.025 });
      playNoise(c, { filterType: 'lowpass', freq: 950, q: 1, dur: 0.12, vol: 0.18 });
      playNoise(c, { filterType: 'bandpass', freq: 2600, q: 2, dur: 0.07, vol: 0.08, delay: 0.04 });
    },

    /* High alarm warning beep ("삐빅") */
    warnBeep() {
      const c = ensureContext();
      if (!c) return;
      playTone(c, { type: 'square', freq: 1220, dur: 0.06, vol: 0.06 });
      playTone(c, { type: 'square', freq: 1520, dur: 0.06, vol: 0.055, delay: 0.08 });
    },

    /* Full theft alarm siren */
    siren() {
      const c = ensureContext();
      if (!c) return;
      for (let i = 0; i < 3; i++) {
        const d = i * 0.34;
        playTone(c, { type: 'sawtooth', freq: 760, endFreq: 1180, dur: 0.17, vol: 0.11, delay: d });
        playTone(c, { type: 'sawtooth', freq: 1180, endFreq: 760, dur: 0.17, vol: 0.11, delay: d + 0.17 });
      }
    },

    /* 1+1 / Chain jackpot fanfare */
    jackpot(chainCount) {
      const c = ensureContext();
      if (!c) return;
      const notes = chainCount >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        playTone(c, { type: 'triangle', freq: f, dur: 0.22, vol: 0.14, delay: idx * 0.065 });
      });
      playNoise(c, { filterType: 'highpass', freq: 3800, q: 1.5, dur: 0.2, vol: 0.05, delay: 0.12 });
    },

    /* Round clear jingle */
    roundClear() {
      const c = ensureContext();
      if (!c) return;
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        playTone(c, { type: 'triangle', freq: f, dur: 0.24, vol: 0.13, delay: i * 0.075 });
      });
    },

    /* Final victory fanfare */
    finishWin() {
      const c = ensureContext();
      if (!c) return;
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => {
        playTone(c, {
          type: i === 5 ? 'square' : 'triangle',
          freq: f,
          dur: i === 5 ? 0.38 : 0.16,
          vol: i === 5 ? 0.09 : 0.14,
          delay: i * 0.095,
        });
      });
    },
  };

  global.VendingSound = Sound;
})(window);
