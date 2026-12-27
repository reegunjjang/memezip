/* 1~25 초고속 숫자 터치 - Web Audio 음계 상승 효과음 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'speed_1to25_muted_v1';

  // 밝고 시원한 C 메이저 펜타토닉 확장 음계 (1~25 상승 시 쾌감 극대화)
  const SCALE_RATIOS = [
    1, 9 / 8, 5 / 4, 3 / 2, 5 / 3,
    2, 9 / 4, 5 / 2, 3, 10 / 3,
    4,
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(STORAGE_KEY) === '1';
      } catch (_) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    isMuted() {
      return this.muted;
    }

    setMuted(next) {
      this.muted = Boolean(next);
      try {
        localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      const next = this.setMuted(!this.muted);
      if (!next) {
        this.playUiClick();
      }
      return next;
    }

    playUiClick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playHit(number, maxNumber) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const progress = Math.max(0, Math.min(1, (number - 1) / Math.max(1, maxNumber - 1)));
      // 단계적으로 높아지는 음정 (약 261Hz ~ 1046Hz, 펜타토닉 스냅)
      const step = Math.round(progress * (SCALE_RATIOS.length - 1));
      const baseFreq = 261.63 * SCALE_RATIOS[step];
      const isMilestone = number % 5 === 0 && number < maxNumber;

      // 메인 마림바 톤
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.015, now + 0.04);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isMilestone ? 0.22 : 0.13));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isMilestone ? 0.24 : 0.14));

      // 선명한 어택 하모닉스
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(baseFreq * (isMilestone ? 1.5 : 2), now);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(isMilestone ? 0.09 : 0.045, now + 0.005);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + (isMilestone ? 0.26 : 0.075));
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + (isMilestone ? 0.28 : 0.085));
    }

    playWrong() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.12);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.145);
    }

    playFinish(isNewBest) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = isNewBest
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : [523.25, 659.25, 783.99, 1046.5];

      notes.forEach((freq, idx) => {
        const start = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.17 : 0.14, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === notes.length - 1 ? 0.65 : 0.34));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + (idx === notes.length - 1 ? 0.68 : 0.36));
      });
    }
  }

  global.SpeedAudio = new SoundEngine();
})(window);
