/* Web Audio API Sound Synthesizer for 「지하철 개찰구 교통카드 0.1초 태그 러시」 */
(function () {
  'use strict';

  const MUTE_KEY = 'transit_card_tag_muted_v1';

  class TransitSound {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      } catch (_) {}
    }

    ensure() {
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

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (!this.muted) {
        this.playClick();
      }
      return this.muted;
    }

    _tone(freq, dur, type = 'sine', vol = 0.18, delay = 0, freqEnd = null) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;

      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    _noise(dur, filterFreq = 1800, vol = 0.12, delay = 0) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;

      const t0 = ctx.currentTime + delay;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, t0);
      filter.Q.setValueAtTime(1.4, t0);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t0);
      noise.stop(t0 + dur + 0.02);
    }

    playClick() {
      this._tone(740, 0.05, 'triangle', 0.12);
    }

    /* Classic Korean transit "삑!" beep */
    playTagNormal(combo = 1) {
      const pitchBoost = Math.min(260, (combo - 1) * 14);
      this._tone(960 + pitchBoost * 0.45, 0.11, 'sine', 0.22);
      this._tone(1920 + pitchBoost * 0.6, 0.07, 'triangle', 0.06);
      this.playFlapOpen(0.05);
    }

    /* Lightning fast < 0.8s tag */
    playTagPerfect(combo = 1) {
      const boost = Math.min(220, combo * 10);
      this._tone(1046 + boost * 0.4, 0.09, 'sine', 0.22);
      this._tone(1568 + boost * 0.4, 0.14, 'triangle', 0.16, 0.045);
      this.playFlapOpen(0.06);
    }

    /* Bright "환승입니다!" rising chime */
    playTagTransfer() {
      this._tone(784, 0.12, 'triangle', 0.22, 0);
      this._tone(988, 0.12, 'triangle', 0.22, 0.075);
      this._tone(1319, 0.22, 'sine', 0.24, 0.15);
      this._tone(1976, 0.18, 'sine', 0.08, 0.18);
      this.playFlapOpen(0.09);
    }

    /* Dreaded double "삐빅!" wrong card buzz */
    playErrorBeep() {
      this._tone(310, 0.085, 'sawtooth', 0.14, 0, 290);
      this._tone(275, 0.11, 'sawtooth', 0.16, 0.11, 240);
      this._tone(150, 0.12, 'square', 0.06, 0.11);
    }

    /* "잔액이 부족합니다!" descending alert */
    playLowBalance() {
      this._tone(620, 0.11, 'square', 0.08, 0);
      this._tone(440, 0.18, 'square', 0.08, 0.12, 360);
    }

    /* "이미 처리된 카드입니다!" triple warning tick */
    playAlreadyUsed() {
      this._tone(520, 0.07, 'sawtooth', 0.11, 0);
      this._tone(520, 0.07, 'sawtooth', 0.11, 0.095);
      this._tone(360, 0.15, 'sawtooth', 0.12, 0.19);
    }

    /* Paper/card slide when peeling overlapping card */
    playPeelCard() {
      this._noise(0.11, 2100, 0.18, 0);
      this._tone(420, 0.08, 'sine', 0.12, 0.02, 760);
    }

    /* Recharge tap coin chime (1 -> 2 -> 3) */
    playRechargeTap(step) {
      const notes = [660, 880, 1175];
      const f = notes[Math.min(notes.length - 1, Math.max(0, step - 1))];
      this._tone(f, 0.12, 'triangle', 0.18, 0);
      this._tone(f * 1.5, 0.09, 'sine', 0.08, 0.03);
    }

    /* Recharge complete jingle */
    playRechargeDone() {
      this._tone(784, 0.09, 'triangle', 0.18, 0);
      this._tone(1046, 0.09, 'triangle', 0.18, 0.065);
      this._tone(1319, 0.16, 'sine', 0.22, 0.13);
      this.playFlapOpen(0.08);
    }

    /* Turnstile flap mechanical whoosh */
    playFlapOpen(delay = 0.04) {
      this._noise(0.09, 900, 0.07, delay);
    }

    /* Impatient crowd bump */
    playCrowdPush() {
      this._tone(140, 0.18, 'triangle', 0.22, 0, 58);
      this._tone(240, 0.1, 'sawtooth', 0.09, 0.05, 170);
    }

    /* Last 5 seconds tick */
    playCountdownTick(urgent = false) {
      this._tone(urgent ? 1020 : 800, 0.06, 'sine', urgent ? 0.16 : 0.11);
    }

    /* Game start chime (station door closing alert feel) */
    playStart() {
      this._tone(587, 0.09, 'triangle', 0.18, 0);
      this._tone(784, 0.09, 'triangle', 0.18, 0.09);
      this._tone(1046, 0.22, 'sine', 0.22, 0.18);
    }

    /* Game over station arrival melody */
    playGameOver() {
      const seq = [
        [784, 0.14, 0],
        [659, 0.14, 0.14],
        [523, 0.16, 0.28],
        [659, 0.14, 0.44],
        [784, 0.16, 0.58],
        [1046, 0.36, 0.74]
      ];
      seq.forEach(([f, d, t]) => this._tone(f, d, 'triangle', 0.18, t));
    }

    /* Fever milestone fanfare */
    playFever() {
      this._tone(659, 0.08, 'triangle', 0.16, 0);
      this._tone(880, 0.08, 'triangle', 0.16, 0.07);
      this._tone(1175, 0.08, 'triangle', 0.18, 0.14);
      this._tone(1568, 0.24, 'sine', 0.2, 0.21);
    }
  }

  window.TransitSound = TransitSound;
})();
