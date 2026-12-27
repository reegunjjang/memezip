// Pure Web Audio API Procedural Sound Engine (Zero external assets)
(function () {
  const MUTE_KEY = "watermelon_cut_muted_v1";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === "1";
      } catch (_) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.45);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    setMuted(flag) {
      this.muted = !!flag;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    playSwish() {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.09);
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.11);
    }

    playChop(fruitType, accuracyTier, combo) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      // 1. Crisp fleshy crunch burst
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      if (fruitType === "watermelon" || fruitType === "king") {
        bp.frequency.setValueAtTime(1600, now);
        bp.frequency.exponentialRampToValueAtTime(340, now + 0.14);
        bp.Q.value = 0.85;
      } else if (fruitType === "melon") {
        bp.frequency.setValueAtTime(1250, now);
        bp.frequency.exponentialRampToValueAtTime(290, now + 0.12);
        bp.Q.value = 1.1;
      } else {
        // chamoe: crisp snappy crack
        bp.frequency.setValueAtTime(2600, now);
        bp.frequency.exponentialRampToValueAtTime(750, now + 0.09);
        bp.Q.value = 1.4;
      }

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(fruitType === "king" ? 0.34 : 0.28, now + 0.008);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.17);

      // 2. Cutting-board woody thump
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      const baseFreq = fruitType === "king" ? 132 : fruitType === "chamoe" ? 195 : 155;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.13);

      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.32, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(tGain);
      tGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // 3. Feedback harmonic chime based on precision & combo
      if (accuracyTier === "perfect") {
        const pitchBoost = Math.min(combo, 6) * 1.045;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          const o = ctx.createOscillator();
          o.type = "sine";
          o.frequency.setValueAtTime(f * (pitchBoost > 1 ? 1 + (combo - 1) * 0.03 : 1), now + idx * 0.035);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now + idx * 0.035);
          g.gain.linearRampToValueAtTime(0.11, now + idx * 0.035 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.36);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(now + idx * 0.035);
          o.stop(now + idx * 0.035 + 0.38);
        });
      } else if (accuracyTier === "excellent" || accuracyTier === "great") {
        const base = accuracyTier === "excellent" ? 660 : 540;
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(base * (1 + Math.min(combo, 5) * 0.04), now + 0.03);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + 0.03);
        g.gain.linearRampToValueAtTime(0.1, now + 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + 0.03);
        o.stop(now + 0.3);
      } else if (accuracyTier === "miss") {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(160, now + 0.02);
        o.frequency.exponentialRampToValueAtTime(98, now + 0.2);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.06, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + 0.02);
        o.stop(now + 0.24);
      }
    }

    playWoodMiss() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 380;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playStart() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [392.0, 523.25, 659.25].forEach((freq, i) => {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.055);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.055 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.2);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.055);
        o.stop(now + i * 0.055 + 0.22);
      });
    }

    playFinish(isGreat) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const seq = isGreat ? [523.25, 659.25, 783.99, 1046.5] : [440, 493.88, 523.25];
      seq.forEach((freq, i) => {
        const o = ctx.createOscillator();
        o.type = isGreat ? "triangle" : "sine";
        o.frequency.setValueAtTime(freq, now + i * 0.09);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + i * 0.09);
        g.gain.linearRampToValueAtTime(0.13, now + i * 0.09 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.45);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.09);
        o.stop(now + i * 0.09 + 0.48);
      });
    }
  }

  window.SoundEngine = SoundEngine;
})();
