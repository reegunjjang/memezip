/* Procedural Web Audio synthesizer: foil peel ASMR, crackle, pop, rip */
(function () {
  class LidAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.peelGain = null;
      this.peelFilter = null;
      this.peelSubGain = null;
      this.peelSubFilter = null;
      this.noiseBuf = null;
      this.crackleTimer = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Reusable 2s white noise buffer
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;

      // Continuous foil peel loop (layer 1: sticky hiss "찌이익")
      const src1 = this.ctx.createBufferSource();
      src1.buffer = buf;
      src1.loop = true;
      const bp1 = this.ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 1800;
      bp1.Q.value = 2.6;
      const g1 = this.ctx.createGain();
      g1.gain.value = 0;
      src1.connect(bp1).connect(g1).connect(this.ctx.destination);
      src1.start();

      // Layer 2: thin metallic crinkle ("바사삭")
      const src2 = this.ctx.createBufferSource();
      src2.buffer = buf;
      src2.loop = true;
      const hp2 = this.ctx.createBiquadFilter();
      hp2.type = 'highpass';
      hp2.frequency.value = 4200;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0;
      src2.connect(hp2).connect(g2).connect(this.ctx.destination);
      src2.start();

      this.peelFilter = bp1;
      this.peelGain = g1;
      this.peelSubFilter = hp2;
      this.peelSubGain = g2;
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.muted) this.silencePeel();
    }

    silencePeel() {
      if (!this.ctx || !this.peelGain) return;
      const t = this.ctx.currentTime;
      this.peelGain.gain.setTargetAtTime(0, t, 0.03);
      this.peelSubGain.gain.setTargetAtTime(0, t, 0.03);
    }

    // Update continuous peel sound every frame
    updatePeel(speed, tension, isSticky, isRed, dt) {
      if (this.muted || !this.ctx || !this.peelGain) return;
      if (this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;

      const active = Math.min(1, Math.max(0, speed * 3.8));
      const baseFreq = isSticky ? 1150 : 1950;
      const freq = baseFreq + tension * 2100 + Math.sin(t * 27) * 160;
      const gain1 = active * (0.045 + tension * 0.06 + (isSticky ? 0.03 : 0));
      const gain2 = active * (0.014 + (isRed ? 0.055 : tension * 0.02));

      this.peelFilter.frequency.setTargetAtTime(freq, t, 0.03);
      this.peelFilter.Q.setTargetAtTime(isSticky ? 4.2 : 2.3, t, 0.04);
      this.peelGain.gain.setTargetAtTime(gain1, t, 0.025);

      this.peelSubFilter.frequency.setTargetAtTime(3400 + tension * 2600, t, 0.04);
      this.peelSubGain.gain.setTargetAtTime(gain2, t, 0.02);

      // Periodic warning micro-crackle ticks in red zone
      if (isRed && active > 0.08) {
        this.crackleTimer -= dt;
        if (this.crackleTimer <= 0) {
          this.crackleTimer = 0.045 + Math.random() * 0.07;
          this.playCrackle(0.5 + tension * 0.5);
        }
      } else {
        this.crackleTimer = 0;
      }
    }

    playCrackle(intensity = 0.6) {
      if (this.muted || !this.ctx || !this.noiseBuf) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3000 + Math.random() * 2500;
      bp.Q.value = 1.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08 * intensity, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(t, Math.random() * 1.4, 0.04);
    }

    // Clean suction "퐁!" pop + sparkling chime
    playPop(perfect = false, isFamily = false) {
      if (this.muted || !this.ctx) return;
      this.silencePeel();
      const t = this.ctx.currentTime;

      // Suction pop (warm rising-then-falling sine)
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = isFamily ? 150 : 210;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 3.1, t + 0.048);
      osc.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.14);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);

      // Tiny air release puff
      if (this.noiseBuf) {
        const ns = this.ctx.createBufferSource();
        ns.buffer = this.noiseBuf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 2600;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.09, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        ns.connect(hp).connect(ng).connect(this.ctx.destination);
        ns.start(t, Math.random(), 0.08);
      }

      // Celebratory chime
      const notes = perfect ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = 'triangle';
        const st = t + 0.065 + idx * 0.055;
        o.frequency.setValueAtTime(f, st);
        og.gain.setValueAtTime(0.001, st);
        og.gain.linearRampToValueAtTime(perfect ? 0.13 : 0.09, st + 0.014);
        og.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
        o.connect(og).connect(this.ctx.destination);
        o.start(st);
        o.stop(st + 0.3);
      });
    }

    // Dramatic foil rip failure
    playRip() {
      if (this.muted || !this.ctx) return;
      this.silencePeel();
      const t = this.ctx.currentTime;

      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, t);
        bp.frequency.exponentialRampToValueAtTime(520, t + 0.34);
        bp.Q.value = 1.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        src.connect(bp).connect(g).connect(this.ctx.destination);
        src.start(t, Math.random() * 0.5, 0.38);
      }

      // Sad comedic "띠옹..."
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      o.frequency.setValueAtTime(260, t + 0.08);
      o.frequency.exponentialRampToValueAtTime(112, t + 0.42);
      og.gain.setValueAtTime(0.001, t + 0.08);
      og.gain.linearRampToValueAtTime(0.11, t + 0.11);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(lp).connect(og).connect(this.ctx.destination);
      o.start(t + 0.08);
      o.stop(t + 0.47);
    }

    // Soft cup arrival clink
    playSlide() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(180, t + 0.075);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + 0.09);
    }
  }

  window.LidAudio = LidAudio;
})();
