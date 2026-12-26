(() => {
  'use strict';

  const STORAGE_MUTE = 'bunsik_merge_muted_v1';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem(STORAGE_MUTE) === '1';
      this.lastThudAt = 0;
      this.lastWarnAt = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      localStorage.setItem(STORAGE_MUTE, this.muted ? '1' : '0');
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playDrop() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(145, t + 0.09);

      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    playImpact(speed) {
      if (this.muted || !this.ctx) return;
      const now = performance.now();
      if (now - this.lastThudAt < 75) return;
      this.lastThudAt = now;

      const vol = Math.min(0.11, Math.max(0.02, (speed - 160) / 1400));
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.06);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    }

    playMerge(tier, combo) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const baseNotes = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0];
      const root = baseNotes[Math.min(tier, baseNotes.length - 1)] * (1 + Math.min(combo - 1, 5) * 0.06);

      // Pop bubble
      const pop = this.ctx.createOscillator();
      const popG = this.ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(root * 0.72, t);
      pop.frequency.exponentialRampToValueAtTime(root * 1.48, t + 0.075);
      popG.gain.setValueAtTime(0.18, t);
      popG.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      pop.connect(popG);
      popG.connect(this.ctx.destination);
      pop.start(t);
      pop.stop(t + 0.095);

      // Bright marimba overtone
      const bell = this.ctx.createOscillator();
      const bellG = this.ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(root * 1.5, t + 0.025);
      bellG.gain.setValueAtTime(0.12, t + 0.025);
      bellG.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      bell.connect(bellG);
      bellG.connect(this.ctx.destination);
      bell.start(t + 0.025);
      bell.stop(t + 0.24);
    }

    playKingCelebrate() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = t + idx * 0.065;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.35);
      });
    }

    playWarn() {
      if (this.muted || !this.ctx) return;
      const now = performance.now();
      if (now - this.lastWarnAt < 650) return;
      this.lastWarnAt = now;

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    playGameOver() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const notes = [440, 392, 329.6, 261.6];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = t + idx * 0.11;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.23);
      });
    }

    playReceipt() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.14);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    }
  }

  window.BunsikAudio = new SoundEngine();
})();
