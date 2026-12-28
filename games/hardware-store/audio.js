// audio.js — Pure Web Audio API procedural sound engine
(() => {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur, vol = 0.09, filterFreq = 2000, filterType = 'bandpass', delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    playKeyCut(depth = 1) {
      // Metallic brass grinding zzzip
      this.noise(0.09, 0.12, 3400 + depth * 280, 'bandpass');
      this.tone(880 + depth * 110, 0.07, 'sawtooth', 0.06, 620 + depth * 80);
    }

    playKeyUnlock() {
      // Cylinder click-clunk
      this.tone(420, 0.06, 'triangle', 0.16, 640);
      this.tone(760, 0.1, 'sine', 0.14, 920, 0.06);
    }

    playScrewTick(progress = 0.5) {
      // Ratchet click rising in pitch with torque
      const base = 300 + progress * 520;
      this.tone(base, 0.035, 'square', 0.055, base * 1.15);
    }

    playScrewSnap() {
      // Crisp torque wrench click!
      this.tone(1100, 0.05, 'triangle', 0.18, 1650);
      this.tone(1560, 0.09, 'sine', 0.14, 1560, 0.04);
    }

    playScrewStrip() {
      // Stripped thread metallic slip
      this.noise(0.16, 0.12, 1600, 'highpass');
      this.tone(240, 0.18, 'sawtooth', 0.12, 110);
    }

    playTapeWrap(step = 1) {
      // Crisp Teflon tape pull swish
      this.noise(0.07, 0.08, 2200 + step * 180, 'bandpass');
      this.tone(440 + step * 55, 0.055, 'sine', 0.07, 520 + step * 60);
    }

    playWaterStop() {
      // Satisfying seal pop + pressure check ok
      this.tone(360, 0.08, 'sine', 0.16, 780);
      this.tone(880, 0.11, 'triangle', 0.14, 1120, 0.07);
    }

    playWireSnap() {
      // Brass terminal snap
      this.tone(740, 0.05, 'triangle', 0.14, 980);
      this.tone(1180, 0.06, 'sine', 0.09, 1320, 0.03);
    }

    playSpark() {
      // Short circuit buzz
      this.noise(0.14, 0.15, 4200, 'bandpass');
      this.tone(160, 0.16, 'sawtooth', 0.13, 95);
    }

    playStamp() {
      // Heavy rubber stamp thud + cash register chime
      this.tone(140, 0.09, 'triangle', 0.22, 65);
      this.noise(0.05, 0.1, 600, 'lowpass');
      this.tone(1046.5, 0.12, 'sine', 0.13, 1046.5, 0.09);
      this.tone(1318.5, 0.18, 'sine', 0.15, 1318.5, 0.16);
    }

    playDoorbell() {
      this.tone(784, 0.12, 'sine', 0.09, 784);
      this.tone(659.25, 0.18, 'sine', 0.09, 659.25, 0.12);
    }

    playTick(urgent = false) {
      this.tone(urgent ? 920 : 620, 0.045, 'square', urgent ? 0.08 : 0.04);
    }

    playStageClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, 0.22, 'triangle', 0.15, n, i * 0.1);
      });
    }

    playFail() {
      this.tone(330, 0.16, 'sawtooth', 0.12, 260, 0);
      this.tone(240, 0.28, 'sawtooth', 0.12, 160, 0.15);
    }

    playError() {
      this.tone(220, 0.12, 'sawtooth', 0.11, 165);
    }

    playClick() {
      this.tone(540, 0.03, 'triangle', 0.07, 680);
    }
  }

  window.HWSound = new SoundEngine();
})();
