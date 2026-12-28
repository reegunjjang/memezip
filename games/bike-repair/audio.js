(() => {
  class ShopAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastBubbleAt = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
    }

    isMuted() {
      return this.muted;
    }

    ready() {
      if (this.muted) return false;
      this.init();
      return Boolean(this.ctx);
    }

    makeNoiseBuffer(durationSec) {
      const rate = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(rate * durationSec));
      const buf = this.ctx.createBuffer(1, len, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    playClick() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.045);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    playBubble() {
      if (!this.ready()) return;
      const nowMs = performance.now();
      if (nowMs - this.lastBubbleAt < 130) return;
      this.lastBubbleAt = nowMs;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const base = 360 + Math.random() * 140;
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.1, t + 0.085);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    playScrub() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(0.14);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2200, t);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.14);
    }

    playPatch() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.1);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);

      // crisp seal pop
      const pop = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      pop.type = "triangle";
      pop.frequency.setValueAtTime(420, t + 0.04);
      pop.frequency.exponentialRampToValueAtTime(840, t + 0.12);
      pg.gain.setValueAtTime(0.09, t + 0.04);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      pop.connect(pg).connect(this.ctx.destination);
      pop.start(t + 0.04);
      pop.stop(t + 0.14);
    }

    playPump() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(0.15);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.15);

      const thump = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(150, t);
      thump.frequency.exponentialRampToValueAtTime(65, t + 0.09);
      tg.gain.setValueAtTime(0.12, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      thump.connect(tg).connect(this.ctx.destination);
      thump.start(t);
      thump.stop(t + 0.1);
    }

    playHiss() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(0.16);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(3400, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.16);
    }

    playBurst() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(0.28);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.25);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.28);
    }

    playChainClack() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const freqs = [920, 1480];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? "square" : "triangle";
        osc.frequency.setValueAtTime(f, t + idx * 0.015);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.07 + idx * 0.015);
        gain.gain.setValueAtTime(0.09, t + idx * 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085 + idx * 0.015);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t + idx * 0.015);
        osc.stop(t + 0.095 + idx * 0.015);
      });
    }

    playRatchet() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        const start = t + i * 0.038;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1250 + i * 70, start);
        gain.gain.setValueAtTime(0.055, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.025);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.03);
      }
    }

    playBrakeTest(ok) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      if (ok) {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(640, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.07);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1180, t);
        osc.frequency.linearRampToValueAtTime(860, t + 0.14);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      }
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    playBell() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      [0, 0.14].forEach((offset) => {
        [1860, 2790].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t + offset);
          gain.gain.setValueAtTime(idx === 0 ? 0.11 : 0.05, t + offset);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + offset + 0.42);
          osc.connect(gain).connect(this.ctx.destination);
          osc.start(t + offset);
          osc.stop(t + offset + 0.45);
        });
      });
    }

    playStageClear() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        const start = t + idx * 0.09;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    }

    playFail() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      [330, 277, 220].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        const start = t + idx * 0.12;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.07, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    }
  }

  window.ShopAudio = new ShopAudio();
})();
