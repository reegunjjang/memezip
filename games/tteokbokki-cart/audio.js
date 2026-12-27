'use strict';

window.SFX = (() => {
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
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setMuted(val) {
    muted = Boolean(val);
  }

  function isMuted() {
    return muted;
  }

  function playTone(freq, duration, type = 'triangle', gainVal = 0.14, freqEnd = null, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, filterFreq, gainVal = 0.12, q = 2.0, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const sampleRate = c.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = c.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.6));
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  return {
    unlock() {
      ensureContext();
    },
    setMuted,
    isMuted,

    click() {
      playTone(540, 0.055, 'triangle', 0.09, 700);
    },

    sauce(spiceId) {
      if (spiceId === 'mild') {
        playTone(260, 0.14, 'sine', 0.13, 410);
        playNoise(0.11, 900, 0.08, 1.8);
      } else if (spiceId === 'medium') {
        playTone(300, 0.15, 'triangle', 0.14, 520);
        playNoise(0.14, 1500, 0.1, 2.2);
      } else {
        // Lava spice blast
        playTone(180, 0.22, 'sawtooth', 0.11, 560);
        playNoise(0.22, 2400, 0.14, 1.5);
      }
    },

    addItem(itemId) {
      if (itemId === 'twigim') {
        playNoise(0.14, 3400, 0.12, 1.6);
        playTone(620, 0.08, 'triangle', 0.1, 780);
      } else if (itemId === 'egg') {
        playTone(460, 0.09, 'sine', 0.12, 340);
      } else if (itemId === 'sundae') {
        playTone(320, 0.1, 'triangle', 0.12, 440);
      } else {
        playTone(390, 0.09, 'sine', 0.12, 540);
      }
    },

    refill(itemId) {
      if (itemId === 'twigim') {
        // Crisp frying sizzle
        playNoise(0.35, 3200, 0.13, 1.2);
        playNoise(0.25, 4500, 0.08, 1.5, 0.12);
      } else {
        // Broth bubble pop
        playTone(240, 0.11, 'sine', 0.11, 480, 0);
        playTone(320, 0.11, 'sine', 0.11, 590, 0.08);
        playNoise(0.18, 1100, 0.07, 2.0, 0.04);
      }
    },

    clear() {
      playTone(310, 0.1, 'sawtooth', 0.07, 170);
    },

    serve(combo = 1, isVip = false) {
      const pitchBoost = Math.min(combo - 1, 10) * 35;
      playTone(587 + pitchBoost, 0.1, 'triangle', 0.14, null, 0);
      playTone(880 + pitchBoost, 0.15, 'triangle', 0.15, null, 0.07);
      if (isVip) {
        playTone(1174 + pitchBoost, 0.22, 'sine', 0.14, null, 0.14);
      }
    },

    wrong() {
      playTone(220, 0.14, 'sawtooth', 0.11, 175, 0);
      playTone(170, 0.2, 'sawtooth', 0.11, 130, 0.11);
    },

    angry() {
      playTone(190, 0.16, 'square', 0.09, 130, 0);
      playTone(140, 0.26, 'square', 0.09, 95, 0.14);
    },

    fever() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        playTone(n, 0.14, 'triangle', 0.14, null, idx * 0.065);
      });
    },

    upgrade() {
      playTone(440, 0.09, 'triangle', 0.13, null, 0);
      playTone(554, 0.09, 'triangle', 0.13, null, 0.07);
      playTone(659, 0.14, 'triangle', 0.14, null, 0.14);
      playTone(880, 0.22, 'sine', 0.14, null, 0.22);
    },

    stageClear() {
      const melody = [523, 659, 784, 659, 1046];
      const delays = [0, 0.09, 0.18, 0.27, 0.37];
      melody.forEach((n, i) => {
        playTone(n, i === 4 ? 0.36 : 0.12, 'triangle', 0.15, null, delays[i]);
      });
    },

    gameOver() {
      const notes = [392, 349, 311, 261];
      notes.forEach((n, i) => {
        playTone(n, 0.22, 'sawtooth', 0.08, null, i * 0.14);
      });
    }
  };
})();
