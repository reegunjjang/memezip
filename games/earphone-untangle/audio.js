(function () {
  "use strict";

  const STORAGE_MUTE_KEY = "memezip_earphone_untangle_muted_v1";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === "1";
      } catch (_err) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(flag) {
      this.muted = !!flag;
      try {
        localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? "1" : "0");
      } catch (_err) {}
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) {
        this.playGrab();
      }
      return this.muted;
    }

    tone(freq, duration, type, volume, delay = 0, freqEnd = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playGrab() {
      this.tone(360, 0.06, "triangle", 0.09, 0, 520);
    }

    playDrop(deltaCrossings, combo) {
      if (deltaCrossings < 0) {
        const boost = Math.min(combo, 8) * 35;
        this.tone(440 + boost, 0.11, "sine", 0.11, 0, 620 + boost);
        if (Math.abs(deltaCrossings) >= 2) {
          this.tone(660 + boost, 0.13, "triangle", 0.09, 0.055, 880 + boost);
        }
      } else if (deltaCrossings > 0) {
        this.tone(240, 0.1, "sawtooth", 0.04, 0, 175);
      } else {
        this.tone(280, 0.05, "sine", 0.05, 0, 230);
      }
    }

    playHint() {
      this.tone(660, 0.11, "sine", 0.08, 0, 740);
      this.tone(880, 0.16, "sine", 0.08, 0.09, 990);
    }

    playTick(urgent) {
      this.tone(urgent ? 920 : 620, 0.055, urgent ? "square" : "triangle", urgent ? 0.05 : 0.035);
    }

    playRoundClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.tone(n, 0.18, "triangle", 0.11, idx * 0.065);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.5];
      const delays = [0, 0.08, 0.16, 0.25, 0.34, 0.45];
      notes.forEach((n, idx) => {
        this.tone(n, idx === notes.length - 1 ? 0.45 : 0.16, "triangle", 0.12, delays[idx]);
      });
    }

    playTimeout() {
      this.tone(330, 0.18, "sawtooth", 0.06, 0, 260);
      this.tone(220, 0.32, "sawtooth", 0.06, 0.14, 140);
    }

    playButton() {
      this.tone(520, 0.06, "sine", 0.07, 0, 620);
    }
  }

  window.EarphoneAudio = new SoundEngine();
})();
