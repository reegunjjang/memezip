/* =====================================================================
   audio.js — Zero-dependency Web Audio Synthesizer with Mute Persistence
   ===================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'reverse_arrow_v1_mute';
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(STORAGE_KEY) === '1';
      } catch (_) {
        this.muted = false;
      }
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (!this.muted) {
        this.playClick();
      }
      return this.muted;
    }

    _tone(freq, type, duration, gainPeak, startDelay = 0, freqEnd = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + startDelay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this._tone(620, 'triangle', 0.055, 0.09, 0, 420);
    }

    playCountdown(isGo) {
      if (isGo) {
        this._tone(523.25, 'triangle', 0.14, 0.15, 0, 523.25);
        this._tone(783.99, 'triangle', 0.22, 0.16, 0.07, 1046.5);
      } else {
        this._tone(440, 'triangle', 0.11, 0.12, 0, 420);
      }
    }

    playCorrect(combo, color) {
      const idx = Math.min(SCALE.length - 1, Math.floor(combo / 2));
      const base = SCALE[idx] * (color === 'yellow' ? 1.12 : color === 'red' ? 1.05 : 1.0);
      this._tone(base, 'triangle', 0.095, 0.13, 0, base * 1.18);
      if (combo > 0 && combo % 10 === 0) {
        this._tone(base * 1.25, 'sine', 0.14, 0.11, 0.055);
        this._tone(base * 1.5, 'sine', 0.2, 0.12, 0.11);
      }
    }

    playWrong() {
      this._tone(185, 'sawtooth', 0.18, 0.12, 0, 118);
      this._tone(142, 'square', 0.19, 0.07, 0.03, 96);
    }

    playTickUrgent() {
      this._tone(920, 'sine', 0.045, 0.07, 0, 740);
    }

    playGameOver() {
      this._tone(523.25, 'triangle', 0.13, 0.13, 0);
      this._tone(659.25, 'triangle', 0.13, 0.13, 0.09);
      this._tone(783.99, 'triangle', 0.14, 0.13, 0.18);
      this._tone(1046.5, 'triangle', 0.34, 0.16, 0.28);
    }
  }

  global.ReverseArrowAudio = new SoundEngine();
})(window);
