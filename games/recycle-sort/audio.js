'use strict';

(function (global) {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(opts) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + (opts.delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + opts.dur);
    }
    const peak = opts.vol == null ? 0.14 : opts.vol;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  const Sound = {
    setMuted: function (m) { muted = Boolean(m); },
    isMuted: function () { return muted; },
    unlock: function () { ensureContext(); },
    start: function () {
      tone({ freq: 523.25, dur: 0.11, type: 'triangle', vol: 0.14, delay: 0 });
      tone({ freq: 659.25, dur: 0.11, type: 'triangle', vol: 0.14, delay: 0.07 });
      tone({ freq: 783.99, dur: 0.22, type: 'triangle', vol: 0.16, delay: 0.14 });
    },
    correct: function (combo) {
      const step = Math.min(combo || 1, 10);
      const base = 520 + step * 36;
      tone({ freq: base, dur: 0.09, type: 'triangle', vol: 0.14, delay: 0 });
      tone({ freq: base * 1.25, dur: 0.16, type: 'sine', vol: 0.15, delay: 0.045 });
      if (combo >= 5 && combo % 5 === 0) {
        tone({ freq: base * 1.5, dur: 0.24, type: 'sine', vol: 0.13, delay: 0.095 });
      }
    },
    wrong: function () {
      tone({ freq: 210, endFreq: 135, dur: 0.18, type: 'sawtooth', vol: 0.11, delay: 0 });
      tone({ freq: 155, endFreq: 98, dur: 0.22, type: 'square', vol: 0.07, delay: 0.07 });
    },
    tick: function (urgent) {
      tone({ freq: urgent ? 1040 : 760, dur: 0.045, type: 'sine', vol: urgent ? 0.09 : 0.045 });
    },
    finish: function (high) {
      if (high) {
        tone({ freq: 523.25, dur: 0.14, type: 'triangle', vol: 0.14, delay: 0 });
        tone({ freq: 659.25, dur: 0.14, type: 'triangle', vol: 0.14, delay: 0.09 });
        tone({ freq: 783.99, dur: 0.16, type: 'triangle', vol: 0.15, delay: 0.18 });
        tone({ freq: 1046.5, dur: 0.38, type: 'sine', vol: 0.17, delay: 0.27 });
      } else {
        tone({ freq: 523.25, dur: 0.14, type: 'triangle', vol: 0.12, delay: 0 });
        tone({ freq: 392.0,  dur: 0.26, type: 'triangle', vol: 0.12, delay: 0.12 });
      }
    },
    click: function () {
      tone({ freq: 620, dur: 0.04, type: 'sine', vol: 0.06 });
    }
  };

  global.RECYCLE_SOUND = Sound;
})(window);
