/* Pure Web Audio API Arcade Sound Synthesizer (0 external audio files) */
(function (global) {
  'use strict';

  const STORAGE_MUTE = 'mole_arcade_muted_v1';

  class ArcadeAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(STORAGE_MUTE) === '1';
      } catch (_) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(next) {
      this.muted = Boolean(next);
      try {
        localStorage.setItem(STORAGE_MUTE, this.muted ? '1' : '0');
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    tone(type, freqStart, freqEnd, duration, gainPeak = 0.22, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    /* Classic Korean squeaky plastic hammer "뿅!" */
    playWhack(combo = 1, isFever = false) {
      const boost = Math.min(combo * 18, 220);
      this.tone('triangle', 260 + boost, 760 + boost, 0.09, 0.28, 0);
      this.tone('sine', 820 + boost, 420 + boost, 0.075, 0.22, 0.045);
      if (isFever) {
        this.tone('square', 1046, 1568, 0.07, 0.1, 0.03);
      }
    }

    /* Empty hole tap "톡" */
    playMissTap() {
      this.tone('sine', 165, 92, 0.07, 0.14, 0);
    }

    /* Metallic helmet crack "깡!" */
    playArmorHit() {
      this.tone('square', 680, 940, 0.055, 0.18, 0);
      this.tone('triangle', 1240, 520, 0.11, 0.2, 0.02);
    }

    /* Boss heavy impact */
    playBossHit(defeated = false) {
      this.tone('sawtooth', 190, 95, 0.11, 0.24, 0);
      this.tone('triangle', 520, 880, 0.09, 0.2, 0.03);
      if (defeated) {
        [523, 659, 784, 1046].forEach((f, idx) => {
          this.tone('triangle', f, f * 1.03, 0.14, 0.22, idx * 0.065);
        });
      }
    }

    /* Golden bonus piggy coin chime */
    playGolden() {
      this.tone('sine', 988, 1319, 0.08, 0.22, 0);
      this.tone('sine', 1319, 1760, 0.14, 0.24, 0.07);
    }

    /* Safe salary saved chime */
    playSalarySaved() {
      this.tone('sine', 587, 880, 0.1, 0.13, 0);
    }

    /* Oops! Hit the salary envelope */
    playSalaryHit() {
      this.tone('sawtooth', 310, 170, 0.16, 0.24, 0);
      this.tone('sawtooth', 210, 110, 0.24, 0.24, 0.14);
    }

    /* Mole escaped and stole salary */
    playLeak() {
      this.tone('triangle', 260, 150, 0.12, 0.11, 0);
    }

    /* Fever activation fanfare */
    playFever() {
      const notes = [523, 659, 784, 1046, 1319];
      notes.forEach((n, i) => this.tone('square', n, n, 0.1, 0.13, i * 0.055));
    }

    /* Stage clear victory melody */
    playStageClear() {
      const notes = [523, 659, 784, 1046, 988, 1046];
      notes.forEach((n, i) => this.tone('triangle', n, n * 1.01, 0.14, 0.22, i * 0.08));
    }

    /* Game Over / End of run */
    playGameOver() {
      const notes = [392, 349, 311, 261];
      notes.forEach((n, i) => this.tone('sawtooth', n, n * 0.96, 0.18, 0.16, i * 0.12));
    }

    /* UI button click */
    playClick() {
      this.tone('triangle', 520, 740, 0.045, 0.12, 0);
    }
  }

  global.ArcadeAudio = ArcadeAudio;
})(window);
