/* Web Audio API procedural sound synthesizer for Night Market Food Truck */
(() => {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuf = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      // Create reusable 1.2s white noise buffer for sizzle/steam/flames
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * 1.2);
      const buf = this.ctx.createBuffer(1, len, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
      return this.ctx;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    _noise(duration, filterType, freqStart, freqEnd, gainPeak, q = 1.2) {
      if (this.muted) return;
      const ctx = this.init();
      if (!ctx || !this.noiseBuf) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.03, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    _tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
      if (this.muted) return;
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + duration);
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    sizzle() {
      // Crisp hot grill sizzle when raw food hits charcoal
      this._noise(0.34, 'bandpass', 3600, 1900, 0.16, 1.4);
      this._noise(0.22, 'highpass', 5200, 4200, 0.08, 0.8);
    }

    fan() {
      // Fanning charcoal embers: warm low whoosh + spark crackle
      this._noise(0.26, 'bandpass', 420, 1200, 0.18, 1.0);
      this._tone('triangle', 140, 230, 0.14, 0.09);
      setTimeout(() => this._noise(0.07, 'highpass', 4800, 6200, 0.06, 1.2), 60);
    }

    cool() {
      // Water splash on hot coals: steam hiss
      this._noise(0.38, 'highpass', 2800, 6400, 0.14, 0.7);
      this._tone('sine', 520, 220, 0.16, 0.05);
    }

    flip(perfect) {
      // Skewer / takoyaki flip flick
      this._noise(0.18, 'bandpass', 2800, 1500, 0.11, 1.3);
      if (perfect) {
        this._tone('triangle', 587, 880, 0.12, 0.14, 0);
        this._tone('sine', 880, 1175, 0.16, 0.12, 0.06);
      } else {
        this._tone('triangle', 360, 480, 0.1, 0.09, 0);
      }
    }

    sauce() {
      // Brushing glossy sauce
      this._noise(0.15, 'bandpass', 1100, 2600, 0.11, 1.8);
      this._tone('sine', 420, 680, 0.09, 0.09, 0.02);
    }

    serve(combo = 1) {
      // Satisfying coin chime scaling slightly with combo
      const mult = Math.min(1.45, 1 + (combo - 1) * 0.06);
      this._tone('sine', 784 * mult, 1046 * mult, 0.13, 0.13, 0);
      this._tone('triangle', 1046 * mult, 1318 * mult, 0.18, 0.13, 0.07);
    }

    fireShow() {
      // Dramatic flame pillar roar + celebratory pentatonic brassy hit
      this._noise(0.95, 'lowpass', 180, 1900, 0.28, 0.9);
      this._noise(0.75, 'bandpass', 950, 2600, 0.16, 1.1);
      const notes = [392, 494, 587, 784];
      notes.forEach((f, idx) => {
        this._tone('sawtooth', f, f * 1.01, 0.26, 0.07, idx * 0.06);
      });
    }

    rush() {
      // Festival drum + bright gong call for Weekend Crowd Rush
      this._tone('sine', 130, 65, 0.22, 0.22, 0);
      this._tone('sine', 130, 65, 0.22, 0.2, 0.16);
      this._tone('triangle', 523, 659, 0.28, 0.14, 0.3);
      this._tone('triangle', 659, 784, 0.34, 0.14, 0.42);
    }

    burn() {
      // Burnt food / wrong sauce / angry customer
      this._noise(0.28, 'lowpass', 700, 260, 0.13, 1.0);
      this._tone('sawtooth', 190, 115, 0.24, 0.11, 0);
    }

    clear() {
      const melody = [523, 659, 784, 1046];
      melody.forEach((f, i) => {
        this._tone('triangle', f, f, 0.22, 0.14, i * 0.09);
      });
    }

    fail() {
      const notes = [392, 349, 311, 261];
      notes.forEach((f, i) => {
        this._tone('triangle', f, f * 0.96, 0.24, 0.12, i * 0.11);
      });
    }

    click() {
      this._tone('sine', 620, 740, 0.05, 0.06);
    }
  }

  window.NightSound = new SoundEngine();
})();
