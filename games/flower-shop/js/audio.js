/* ==========================================================================
   동네 꽃집 — Web Audio API Procedural Sound Engine
   Zero external audio files · Safe unlock on first user interaction
   ========================================================================== */

(function (global) {
  'use strict';

  const MUTE_KEY = 'flower_shop_muted_v1';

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
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      const next = this.setMuted(!this.muted);
      if (!next) {
        this.playClick();
      }
      return next;
    }

    playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoise(duration, filterType, freq, volume = 0.12, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frameCount * 0.45));
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;

      const gain = ctx.createGain();
      const now = ctx.currentTime + delay;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
    }

    playClick() {
      this.playTone(540, 0.06, 'triangle', 0.08, 0, 620);
    }

    playPickFlower(flowerId) {
      const pitchMap = {
        rose: 523.25,       // C5
        tulip: 587.33,      // D5
        babysbreath: 659.25,// E5
        sunflower: 783.99   // G5
      };
      const f = pitchMap[flowerId] || 587.33;
      this.playTone(f, 0.11, 'triangle', 0.13, 0, f * 1.06);
      this.playTone(f * 1.5, 0.08, 'sine', 0.06, 0.02);
    }

    playSnip() {
      // Crisp florist shears snip
      this.playNoise(0.075, 'highpass', 3200, 0.16, 0);
      this.playTone(1350, 0.045, 'square', 0.05, 0, 720);
      this.playTone(980, 0.05, 'triangle', 0.08, 0.015, 1480);
    }

    playWrap() {
      // Soft kraft paper rustle
      this.playNoise(0.16, 'bandpass', 1400, 0.14, 0);
      this.playNoise(0.11, 'bandpass', 2200, 0.09, 0.05);
      this.playTone(340, 0.08, 'sine', 0.05, 0.02, 420);
    }

    playRibbon() {
      // Silky ascending bow shimmer
      [587.33, 739.99, 880, 1174.66].forEach((n, idx) => {
        this.playTone(n, 0.14, 'sine', 0.09, idx * 0.04);
      });
    }

    playDeliverPerfect(combo = 1) {
      const boost = Math.min(combo, 6) * 28;
      // Warm shop bell + bright coin chord
      this.playTone(523.25 + boost, 0.18, 'triangle', 0.14, 0);
      this.playTone(659.25 + boost, 0.2, 'triangle', 0.13, 0.06);
      this.playTone(783.99 + boost, 0.24, 'sine', 0.14, 0.12);
      this.playTone(1046.5 + boost, 0.34, 'sine', 0.12, 0.18);
    }

    playDeliverGood() {
      this.playTone(440, 0.14, 'triangle', 0.11, 0);
      this.playTone(554.37, 0.2, 'sine', 0.11, 0.07);
    }

    playError() {
      this.playTone(230, 0.13, 'sawtooth', 0.08, 0, 175);
      this.playTone(185, 0.18, 'triangle', 0.1, 0.09, 140);
    }

    playFever() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.playTone(f, 0.22, 'triangle', 0.12, i * 0.055);
      });
    }

    playStageClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
      notes.forEach((f, i) => {
        this.playTone(f, 0.28, 'triangle', 0.14, times[i]);
      });
    }

    playTick() {
      this.playTone(880, 0.035, 'sine', 0.05, 0);
    }
  }

  global.FlowerAudio = new SoundEngine();
})(window);
