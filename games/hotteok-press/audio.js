/* Pure Web Audio API procedural sound engine for 호떡 뒤집개 누르기 달인 */
(function () {
  'use strict';

  class HotteokAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.sizzleNode = null;
      this.sizzleFilter = null;
      this.sizzleGain = null;
      this.tensionOsc = null;
      this.tensionGain = null;
      this.muted = false;
      this.unlocked = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        this.master.connect(this.ctx.destination);

        // Pre-generate 2s warm noise buffer for sizzling oil & crackle
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          // Mild pink-tinted noise with occasional crisp pops
          b0 = 0.99 * b0 + white * 0.06;
          b1 = 0.95 * b1 + white * 0.1;
          b2 = 0.82 * b2 + white * 0.14;
          const pop = Math.random() < 0.0025 ? (Math.random() * 2 - 1) * 1.4 : 0;
          data[i] = Math.max(-1, Math.min(1, (white * 0.48 + b0 + b1 + b2) * 0.8 + pop));
        }

        this.unlocked = true;
        return true;
      } catch (e) {
        return false;
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, now, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _ensureLoops() {
      if (!this.ctx || this.sizzleNode) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 0.85;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();

      this.sizzleNode = src;
      this.sizzleFilter = filter;
      this.sizzleGain = gain;

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 240;
      const tGain = this.ctx.createGain();
      tGain.gain.value = 0;
      osc.connect(tGain);
      tGain.connect(this.master);
      osc.start();

      this.tensionOsc = osc;
      this.tensionGain = tGain;
    }

    startPress(type) {
      if (!this.init()) return;
      this._ensureLoops();
      const now = this.ctx.currentTime;

      // Crisp metallic clamp tap
      const tap = this.ctx.createOscillator();
      const tapGain = this.ctx.createGain();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(type === 'seed' ? 210 : type === 'cheese' ? 290 : 250, now);
      tap.frequency.exponentialRampToValueAtTime(110, now + 0.075);
      tapGain.gain.setValueAtTime(0.18, now);
      tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      tap.connect(tapGain);
      tapGain.connect(this.master);
      tap.start(now);
      tap.stop(now + 0.09);

      // Immediate sizzle attack
      this.sizzleGain.gain.cancelScheduledValues(now);
      this.sizzleGain.gain.setTargetAtTime(0.16, now, 0.03);
      this.sizzleFilter.frequency.setTargetAtTime(2200, now, 0.05);
    }

    updatePress(progress, dangerRatio, type) {
      if (!this.ctx || !this.sizzleGain) return;
      const now = this.ctx.currentTime;
      const p = Math.max(0, Math.min(1, progress));
      const d = Math.max(0, Math.min(1, dangerRatio));

      const baseFreq = type === 'seed' ? 2400 : type === 'cheese' ? 1900 : 2100;
      const targetFreq = baseFreq + p * 2100 + d * 1400;
      const targetGain = 0.14 + p * 0.16 + d * 0.12;

      this.sizzleFilter.frequency.setTargetAtTime(targetFreq, now, 0.04);
      this.sizzleGain.gain.setTargetAtTime(targetGain, now, 0.04);

      if (d > 0.05) {
        this.tensionOsc.frequency.setTargetAtTime(340 + d * 420, now, 0.04);
        this.tensionGain.gain.setTargetAtTime(d * 0.085, now, 0.04);
      } else {
        this.tensionGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }

    stopPress() {
      if (!this.ctx || !this.sizzleGain) return;
      const now = this.ctx.currentTime;
      this.sizzleGain.gain.setTargetAtTime(0, now, 0.06);
      this.tensionGain.gain.setTargetAtTime(0, now, 0.04);
    }

    playDrop() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      // Soft dough thump on iron plate
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.14);

      // Brief oil puff
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 1800;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.08, now + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(f);
      f.connect(nGain);
      nGain.connect(this.master);
      noise.start(now + 0.01, Math.random() * 0.5, 0.19);
    }

    playGood() {
      if (!this.init()) return;
      this.stopPress();
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25]; // C5 -> E5
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.2, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    }

    playPerfect(streak) {
      if (!this.init()) return;
      this.stopPress();
      const now = this.ctx.currentTime;
      const semitoneBoost = Math.min(streak, 10) * 0.5;
      const factor = Math.pow(2, semitoneBoost / 12);
      const chord = [587.33, 739.99, 880, 1174.66]; // D major sparkle
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 3 ? 'sine' : 'triangle';
        const t = now + idx * 0.04;
        osc.frequency.setValueAtTime(freq * factor, t);
        g.gain.setValueAtTime(idx === 3 ? 0.16 : 0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.38);
      });

      // Crisp golden crust crackle
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 4200;
      f.Q.value = 1.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(f);
      f.connect(nGain);
      nGain.connect(this.master);
      noise.start(now, Math.random() * 0.4, 0.15);
    }

    playBurst() {
      if (!this.init()) return;
      this.stopPress();
      const now = this.ctx.currentTime;

      // Dramatic wet splat hiss
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(900, now);
      f.frequency.exponentialRampToValueAtTime(2800, now + 0.09);
      f.frequency.exponentialRampToValueAtTime(600, now + 0.42);
      f.Q.value = 1.1;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noise.connect(f);
      f.connect(nGain);
      nGain.connect(this.master);
      noise.start(now, Math.random() * 0.3, 0.46);

      // Pop boom
      const boom = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(190, now);
      boom.frequency.exponentialRampToValueAtTime(48, now + 0.25);
      bGain.gain.setValueAtTime(0.28, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      boom.connect(bGain);
      bGain.connect(this.master);
      boom.start(now);
      boom.stop(now + 0.28);

      // Comic descending tone
      const wah = this.ctx.createOscillator();
      const wGain = this.ctx.createGain();
      wah.type = 'triangle';
      wah.frequency.setValueAtTime(340, now + 0.14);
      wah.frequency.exponentialRampToValueAtTime(145, now + 0.56);
      wGain.gain.setValueAtTime(0.18, now + 0.14);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      wah.connect(wGain);
      wGain.connect(this.master);
      wah.start(now + 0.14);
      wah.stop(now + 0.6);
    }

    playUndercooked() {
      if (!this.init()) return;
      this.stopPress();
      const now = this.ctx.currentTime;

      // Doughy muted boing
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(155, now + 0.26);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.44);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.48);
    }

    playUiClick() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.065);
    }
  }

  window.HotteokAudio = new HotteokAudio();
})();
