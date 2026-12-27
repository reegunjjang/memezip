/* Procedural Web Audio engine — zero external assets */
(function () {
  'use strict';

  const MUTE_KEY = 'paper_plane_muted_v1';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.windGain = null;
      this.windFilter = null;
      this.windSource = null;
      this.noiseBuffer = null;
      this.muted = this._loadMuted();
      this.lastTick = 0;
      this.lastUpdraft = 0;
    }

    _loadMuted() {
      try {
        return localStorage.getItem(MUTE_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    isMuted() {
      return this.muted;
    }

    setMuted(flag) {
      this.muted = !!flag;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);

        // Precompute 2s soft pink-ish noise buffer
        const len = Math.floor(this.ctx.sampleRate * 2);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.8));
        }
        this.noiseBuffer = buf;

        // Continuous ambient wind loop
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 320;
        filter.Q.value = 1.4;

        const wg = this.ctx.createGain();
        wg.gain.value = 0.0;

        src.connect(filter);
        filter.connect(wg);
        wg.connect(this.master);
        src.start();

        this.windSource = src;
        this.windFilter = filter;
        this.windGain = wg;
      } catch (_) {
        this.ctx = null;
      }
    }

    updateWind(speed, active) {
      if (!this.ctx || !this.windGain || !this.windFilter) return;
      const now = this.ctx.currentTime;
      if (!active || this.muted) {
        this.windGain.gain.setTargetAtTime(0, now, 0.14);
        return;
      }
      const n = Math.max(0, Math.min(1, speed / 55));
      const targetFreq = 260 + n * 1050;
      const targetGain = 0.04 + n * 0.24;
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.windGain.gain.setTargetAtTime(targetGain, now, 0.08);
    }

    playTick(powerNorm) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTick < 0.06) return;
      this.lastTick = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 + powerNorm * 240, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    playLaunch(powerNorm) {
      if (!this.ctx || this.muted || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      // Crisp paper flick + whoosh
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.1;
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.exponentialRampToValueAtTime(1400 + powerNorm * 900, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32 + powerNorm * 0.16, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.48);

      // Soft launch pop
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(480 + powerNorm * 200, now + 0.11);
      og.gain.setValueAtTime(0.11, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(og);
      og.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playRing(combo, isSuper) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const base = scale[Math.min(scale.length - 1, Math.max(0, (combo - 1) % scale.length))];
      const notes = isSuper ? [base, base * 1.25, base * 1.5] : [base, base * 1.25];

      notes.forEach((freq, i) => {
        const t = now + i * 0.045;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = isSuper ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(isSuper ? 0.18 : 0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + (isSuper ? 0.42 : 0.3));
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }

    playUpdraft() {
      if (!this.ctx || this.muted || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastUpdraft < 0.65) return;
      this.lastUpdraft = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.38);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.5);
    }

    playNewRecord() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, idx) => {
        const t = now + idx * 0.075;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    }

    playLand() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Soft thud
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
      og.gain.setValueAtTime(0.18, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(og);
      og.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.24);

      // Paper skid rustle
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 900;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.09, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.25);
      }
    }
  }

  window.SoundEngine = SoundEngine;
})();
