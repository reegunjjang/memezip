(function (global) {
  "use strict";

  const MUTE_KEY = "k_elevator_close_muted_v1";

  class ElevatorAudio {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem(MUTE_KEY) === "1";
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    playTapClose(cps) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pitchBoost = Math.min(280, Math.max(0, (cps || 0) * 16));

      osc.type = "triangle";
      osc.frequency.setValueAtTime(320 + pitchBoost, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playDoorClosed() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Low metallic thud
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = "sine";
      thud.frequency.setValueAtTime(125, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.14);
      thudGain.gain.setValueAtTime(0.26, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.16);

      // Quick elevator ding
      const ding = ctx.createOscillator();
      const dingGain = ctx.createGain();
      ding.type = "sine";
      ding.frequency.setValueAtTime(1046.5, now + 0.04);
      dingGain.gain.setValueAtTime(0.001, now);
      dingGain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      dingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      ding.connect(dingGain);
      dingGain.connect(ctx.destination);
      ding.start(now + 0.04);
      ding.stop(now + 0.25);
    }

    playWarning() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [0, 0.13].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(idx === 0 ? 780 : 980, now + offset);
        gain.gain.setValueAtTime(0.09, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });
    }

    playOpenSaved() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Pleasant 2-note chime "Ding-Dong"
      const notes = [659.25, 880];
      notes.forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    }

    playMannerFail() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.26);
      gain.gain.setValueAtTime(0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    }

    playGameOver() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  global.ElevatorAudio = ElevatorAudio;
})(window);
