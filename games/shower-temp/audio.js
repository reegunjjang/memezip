/* Pure Web Audio API procedural sound engine — zero external files */
(function (global) {
  'use strict';

  const STORAGE_MUTE_KEY = 'memezip_shower_temp_mute_v1';

  class ShowerAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.waterGain = null;
      this.waterFilter = null;
      this.waterRunning = false;
      this.muted = this._loadMute();
      this._lastShockAt = 0;
      this._lastTickAt = 0;
    }

    _loadMute() {
      try {
        return localStorage.getItem(STORAGE_MUTE_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    unlock() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._ensureWaterBed();
      return true;
    }

    _ensureWaterBed() {
      if (!this.ctx || this.waterGain) return;
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      // Pink-ish water noise
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
        b6 = white * 0.115926;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.65;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();

      this.waterFilter = filter;
      this.waterGain = gain;
    }

    updateWater(active, temp, inZone) {
      if (!this.ctx || !this.waterGain || !this.waterFilter) return;
      const now = this.ctx.currentTime;
      if (!active) {
        this.waterGain.gain.setTargetAtTime(0.0001, now, 0.09);
        this.waterRunning = false;
        return;
      }
      this.waterRunning = true;
      const tNorm = Math.max(0, Math.min(1, (temp - 4) / 64));
      // Cold sounds sharper/thin, target sounds cozy/full, hot sounds steamy hiss
      const freq = inZone ? 980 : 620 + tNorm * 1450;
      const q = inZone ? 0.55 : 0.75 + Math.abs(tNorm - 0.52) * 0.6;
      const vol = inZone ? 0.28 : 0.36 + Math.abs(tNorm - 0.52) * 0.22;
      this.waterFilter.frequency.setTargetAtTime(freq, now, 0.07);
      this.waterFilter.Q.setTargetAtTime(q, now, 0.07);
      this.waterGain.gain.setTargetAtTime(vol, now, 0.07);
    }

    playHoldTick(progressRatio) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastTickAt < 0.24) return;
      this._lastTickAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const baseFreq = 520 + progressRatio * 380;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.09, now + 0.07);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playHotShock() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastShockAt < 0.85) return;
      this._lastShockAt = now;

      // Yelp pitch spike + sizzle
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.24);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    playColdShock() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastShockAt < 0.85) return;
      this._lastShockAt = now;

      // Shivering icy descending warble
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      lfo.frequency.value = 26;
      lfoGain.gain.value = 38;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.32);
      lfo.stop(now + 0.32);
    }

    playEventWarning(kind) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      const beep = (t, f1, f2, dur, type, vol) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(f1, t);
        if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      };

      if (kind === 'flush') {
        beep(now, 680, 520, 0.11, 'triangle', 0.18);
        beep(now + 0.13, 680, 520, 0.11, 'triangle', 0.18);
      } else if (kind === 'boiler') {
        beep(now, 320, 120, 0.22, 'sawtooth', 0.11);
      } else {
        beep(now, 540, 740, 0.09, 'sine', 0.16);
        beep(now + 0.12, 540, 740, 0.09, 'sine', 0.16);
      }
    }

    playEventHit(kind) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const len = this.ctx.sampleRate * (kind === 'flush' ? 0.55 : 0.35);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = kind === 'boiler' ? 'lowpass' : 'bandpass';
      f.frequency.setValueAtTime(kind === 'flush' ? 950 : kind === 'boiler' ? 240 : 620, now);
      f.frequency.exponentialRampToValueAtTime(kind === 'flush' ? 210 : 1200, now + 0.35);
      const g = this.ctx.createGain();
      g.gain.value = 0.26;
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now);
    }

    playRoundClear() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        const t = now + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playRoundFail() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [330, 277.18, 220].forEach((n, idx) => {
        const t = now + idx * 0.13;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        osc.frequency.setValueAtTime(n, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }

    playFanfare(isGreat) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const seq = isGreat
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [392.0, 440.0, 493.88, 523.25];
      seq.forEach((n, i) => {
        const t = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.52);
      });
    }
  }

  global.ShowerAudio = ShowerAudio;
})(window);
