// audio.js — 순수 Web Audio API 절차적 효과음 엔진 (외부 오디오 파일 0건)

(function (global) {
  'use strict';

  class LibraryAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    isMuted() {
      return this.muted;
    }

    unlock() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    }

    getNoiseBuffer(ctx) {
      if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
        return this.noiseBuffer;
      }
      const len = Math.floor(ctx.sampleRate * 0.45);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return buf;
    }

    playClick() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playSortSuccess(combo, isFast) {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;

      // 1) 서가 꽂힘 나무 타격음
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(175, now);
      thud.frequency.exponentialRampToValueAtTime(68, now + 0.075);
      thudGain.gain.setValueAtTime(0.18, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.085);

      // 2) 콤보에 따라 올라가는 맑은 실로폰/차임벨 음계
      const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
      const idx = Math.min(Math.max(0, (combo || 1) - 1), scale.length - 1);
      const baseFreq = scale[idx];

      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(baseFreq, now + 0.02);
      bellGain.gain.setValueAtTime(0.001, now + 0.015);
      bellGain.gain.linearRampToValueAtTime(0.15, now + 0.032);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      bell.connect(bellGain);
      bellGain.connect(ctx.destination);
      bell.start(now + 0.015);
      bell.stop(now + 0.25);

      // 3) 3초 컷 보너스 반짝임 하모닉
      if (isFast) {
        const spark = ctx.createOscillator();
        const sparkGain = ctx.createGain();
        spark.type = 'sine';
        spark.frequency.setValueAtTime(baseFreq * 1.5, now + 0.065);
        sparkGain.gain.setValueAtTime(0.001, now + 0.065);
        sparkGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
        sparkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        spark.connect(sparkGain);
        sparkGain.connect(ctx.destination);
        spark.start(now + 0.065);
        spark.stop(now + 0.29);
      }
    }

    playStamp() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;

      // 고무도장 쾅! 타격음
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // 잉크 패드 파열 노이즈
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.07);
    }

    playTape() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;

      // 테이프 찌익— 붙이는 소리
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(4200, now + 0.14);
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.18);
    }

    playShush() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;

      // "쉿!" 고역 호흡음 + 정숙 완료 벨
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3400, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.24);

      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(880, now + 0.12);
      chime.frequency.setValueAtTime(1174.66, now + 0.19);
      cGain.gain.setValueAtTime(0.12, now + 0.12);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now + 0.12);
      chime.stop(now + 0.36);
    }

    playNoiseAlert() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [440, 554.37];
      notes.forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.085);
      });
    }

    playError() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      [196, 155].forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }

    playStageClear() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const melody = [523.25, 659.25, 783.99, 1046.5];
      melody.forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.095;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }

    playGameOver() {
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const melody = [392.0, 349.23, 311.13, 261.63];
      melody.forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    }
  }

  global.LibraryAudio = LibraryAudio;
})(window);
