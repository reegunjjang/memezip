// Pure Web Audio API Sound Engine for 동네 미용실
(function () {
  class SalonAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.activeLoop = null;
      this.lastSnipAt = 0;
      this.lastBrushAt = 0;
    }

    init() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = this.ctx.sampleRate * 1.5;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.muted) this.stopLoop();
    }

    // Crisp metallic "싹둑!" scissors snip
    playSnip(isThinning = false) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      if (now - this.lastSnipAt < (isThinning ? 0.055 : 0.045)) return;
      this.lastSnipAt = now;

      // Metallic blade click (high-pass filtered noise burst)
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(isThinning ? 4800 : 3400, now);
      hp.frequency.exponentialRampToValueAtTime(isThinning ? 6800 : 1800, now + 0.055);
      hp.Q.value = isThinning ? 3.5 : 2.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(isThinning ? 0.16 : 0.24, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isThinning ? 0.048 : 0.068));

      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.08);

      // Subtle steel ping
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isThinning ? 2900 : 2100 + Math.random() * 240, now);
      osc.frequency.exponentialRampToValueAtTime(isThinning ? 1900 : 1150, now + 0.04);
      og.gain.setValueAtTime(isThinning ? 0.035 : 0.06, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    // Soft "쓱쓱" dye brush stroke
    playBrush() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      if (now - this.lastBrushAt < 0.09) return;
      this.lastBrushAt = now;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 + Math.random() * 250, now);
      bp.Q.value = 1.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.11);
    }

    // Start continuous loop for 'clipper' or 'dryer'
    startLoop(kind) {
      if (this.muted) return;
      if (this.activeLoop && this.activeLoop.kind === kind) return;
      this.stopLoop();

      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (kind === 'clipper') {
        // Electric clipper "위이이잉—"
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(118, now);

        const osc2 = ctx.createOscillator();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(236, now);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(520, now);
        filter.Q.value = 1.8;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.04);

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc2.start(now);

        this.activeLoop = {
          kind,
          stop: () => {
            const t = ctx.currentTime;
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(g.gain.value, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
            osc.stop(t + 0.06);
            osc2.stop(t + 0.06);
          }
        };
      } else if (kind === 'dryer') {
        // Warm blow dryer "슈우우웅—"
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.setValueAtTime(760, now);
        lp.Q.value = 0.85;

        const hum = ctx.createOscillator();
        hum.type = 'sine';
        hum.frequency.setValueAtTime(185, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.17, now + 0.08);

        const humG = ctx.createGain();
        humG.gain.setValueAtTime(0.045, now);

        src.connect(lp);
        lp.connect(g);
        hum.connect(humG);
        humG.connect(g);
        g.connect(ctx.destination);

        src.start(now);
        hum.start(now);

        this.activeLoop = {
          kind,
          stop: () => {
            const t = ctx.currentTime;
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(g.gain.value, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            src.stop(t + 0.11);
            hum.stop(t + 0.11);
          }
        };
      }
    }

    stopLoop() {
      if (this.activeLoop) {
        try {
          this.activeLoop.stop();
        } catch (_) {}
        this.activeLoop = null;
      }
    }

    // Comedic overcut shock sting
    playOvercut() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.24);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    // Sneeze warning & achoo
    playSneezeWarning() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      [0, 0.18].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640 + i * 160, now + offset);
        g.gain.setValueAtTime(0.08, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    }

    playSneeze() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.24);
    }

    playClick() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playResult(stars) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const notes = stars >= 3
        ? [523.25, 659.25, 783.99, 1046.5]
        : stars >= 1
          ? [440, 554.37, 659.25]
          : [349.23, 311.13, 261.63];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = stars >= 1 ? 'triangle' : 'sawtooth';
        const t = now + idx * 0.11;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(stars >= 1 ? 0.14 : 0.09, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  window.SalonAudio = new SalonAudio();
})();
