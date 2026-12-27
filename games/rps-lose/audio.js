/* Pure Web Audio API sound synthesizer — zero external audio files */
(function (global) {
  'use strict';

  const MUTE_KEY = 'rps_lose_mute_v1';
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      } catch (_) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.01);
      } catch (_) {}
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    _tone({ freq, endFreq, type = 'triangle', duration = 0.12, gainPeak = 0.16, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playStart() {
      this._tone({ freq: 392, endFreq: 523.25, type: 'triangle', duration: 0.11, gainPeak: 0.15, delay: 0 });
      this._tone({ freq: 523.25, endFreq: 659.25, type: 'triangle', duration: 0.11, gainPeak: 0.15, delay: 0.08 });
      this._tone({ freq: 783.99, type: 'sine', duration: 0.18, gainPeak: 0.16, delay: 0.16 });
    }

    playCorrect(combo, isFever) {
      const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (combo - 1) % PENTATONIC.length));
      const base = PENTATONIC[idx] * (combo >= 16 ? 1.12 : 1);
      this._tone({ freq: base, type: 'triangle', duration: 0.11, gainPeak: 0.16 });
      if (isFever) {
        this._tone({ freq: base * 1.5, type: 'sine', duration: 0.13, gainPeak: 0.09, delay: 0.03 });
      }
    }

    playFast() {
      this._tone({ freq: 1174.66, type: 'sine', duration: 0.09, gainPeak: 0.09, delay: 0.045 });
    }

    playFeverEnter() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._tone({ freq: n, type: 'triangle', duration: 0.16, gainPeak: 0.14, delay: i * 0.055 });
      });
    }

    playRuleFlip() {
      this._tone({ freq: 680, endFreq: 420, type: 'square', duration: 0.04, gainPeak: 0.04 });
    }

    playWrong() {
      this._tone({ freq: 240, endFreq: 130, type: 'sawtooth', duration: 0.18, gainPeak: 0.12, delay: 0 });
      this._tone({ freq: 180, endFreq: 95, type: 'triangle', duration: 0.22, gainPeak: 0.14, delay: 0.09 });
    }

    playTimeout() {
      this._tone({ freq: 310, endFreq: 175, type: 'square', duration: 0.12, gainPeak: 0.08, delay: 0 });
      this._tone({ freq: 205, endFreq: 120, type: 'square', duration: 0.15, gainPeak: 0.07, delay: 0.09 });
    }

    playTickUrgent() {
      this._tone({ freq: 920, type: 'sine', duration: 0.045, gainPeak: 0.06 });
    }

    playFinish(grade) {
      const high = grade === 'S+' || grade === 'S' || grade === 'A';
      const seq = high
        ? [523.25, 659.25, 783.99, 1046.5]
        : [392.0, 493.88, 587.33];
      seq.forEach((n, i) => {
        this._tone({ freq: n, type: 'triangle', duration: 0.22, gainPeak: 0.14, delay: i * 0.09 });
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
