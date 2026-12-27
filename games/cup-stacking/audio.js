/* Web Audio API synthesizer for Cup Stacking (zero external audio files) */
(function () {
  "use strict";

  class CupAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.16);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    setMuted(flag) {
      this.muted = !!flag;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) {
        this.ensure();
        this.playCupUp(1, 0);
      }
      return this.muted;
    }

    playStart() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playCupUp(stepIndex, combo) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const pitchBoost = Math.min(stepIndex * 38 + combo * 10, 320);

      // Hollow paper-cup "tok"
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240 + pitchBoost, now);
      osc.frequency.exponentialRampToValueAtTime(510 + pitchBoost, now + 0.035);
      osc.frequency.exponentialRampToValueAtTime(190 + pitchBoost * 0.5, now + 0.085);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // Paper rustle transient
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1400 + pitchBoost * 2, now);
        filter.Q.setValueAtTime(1.8, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.06);
      }
    }

    playCupDown(stepIndex) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const base = Math.max(180, 420 - stepIndex * 40);

      // Crisp downward zip-clack
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.075);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(900, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.18, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.08);
      }
    }

    playStackComplete() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        gain.gain.setValueAtTime(0.001, now + i * 0.035);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.035 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + 0.12);
      });
    }

    playCycleShift() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.045;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }

    playMistake() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(108, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(600, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playFinish(isNewBest) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Crisp mat slap thump
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(180, now);
      thump.frequency.exponentialRampToValueAtTime(55, now + 0.1);
      tg.gain.setValueAtTime(0.28, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      thump.connect(tg);
      tg.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.13);

      // Fanfare notes
      const notes = isNewBest
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isNewBest ? "triangle" : "sine";
        const t = now + 0.04 + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.42 : 0.22));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    }
  }

  window.CupAudio = CupAudio;
})();
