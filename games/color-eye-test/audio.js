/**
 * Pure Web Audio API synthesizer for Color Eye Test.
 * Zero external audio files required.
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "colorEyeTest.muted.v1";
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = this._loadMuted();
    }

    _loadMuted() {
      try {
        return global.localStorage.getItem(STORAGE_KEY) === "1";
      } catch (_) {
        return false;
      }
    }

    _saveMuted() {
      try {
        global.localStorage.setItem(STORAGE_KEY, this.muted ? "1" : "0");
      } catch (_) {
        // Ignore storage restrictions
      }
    }

    unlock() {
      if (typeof global.AudioContext === "undefined" && typeof global.webkitAudioContext === "undefined") {
        return null;
      }
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        try {
          this.ctx = new AC();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._saveMuted();
      if (!this.muted) {
        this.unlock();
        this._tone(659.25, 0.08, "triangle", 0.08, 0);
      }
      return this.muted;
    }

    _tone(freq, duration, type, gainPeak, delay, endFreq) {
      if (this.muted) return;
      const ctx = this.unlock();
      if (!ctx) return;

      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.1, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playStart() {
      this._tone(440, 0.12, "triangle", 0.1, 0);
      this._tone(659.25, 0.18, "triangle", 0.11, 0.08);
    }

    playCorrect(combo) {
      const idx = Math.min(Math.max(0, (combo || 1) - 1), PENTATONIC.length - 1);
      const freq = PENTATONIC[idx];
      this._tone(freq, 0.13, "sine", 0.12, 0);
      this._tone(freq * 1.5, 0.16, "triangle", 0.055, 0.025);
    }

    playWrong() {
      this._tone(165, 0.12, "sawtooth", 0.06, 0, 128);
      this._tone(120, 0.16, "triangle", 0.09, 0.06, 92);
    }

    playTick(urgent) {
      this._tone(urgent ? 980 : 760, 0.04, "sine", urgent ? 0.055 : 0.032, 0);
    }

    playFinish() {
      this._tone(392.0, 0.35, "triangle", 0.09, 0);
      this._tone(493.88, 0.35, "triangle", 0.08, 0.08);
      this._tone(587.33, 0.45, "sine", 0.1, 0.16);
    }

    playNewBest() {
      this._tone(523.25, 0.18, "triangle", 0.1, 0);
      this._tone(659.25, 0.18, "triangle", 0.1, 0.09);
      this._tone(783.99, 0.2, "triangle", 0.11, 0.18);
      this._tone(1046.5, 0.42, "sine", 0.12, 0.27);
    }

    playSave() {
      this._tone(880, 0.06, "sine", 0.07, 0);
      this._tone(1174.66, 0.11, "sine", 0.07, 0.055);
    }
  }

  global.ColorAudio = new SoundEngine();
})(window);
