/* Procedural Web Audio Synthesizer for Egg Fry Timing (0 external files) */
(function (global) {
  'use strict';

  function EggAudio() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.sizzleGain = null;
    this.sizzleFilter = null;
    this.sizzleSrc = null;
    this.sizzleActive = false;
  }

  EggAudio.prototype.setMuted = function (flag) {
    this.muted = !!flag;
    if (this.sizzleGain && this.ctx) {
      var now = this.ctx.currentTime;
      this.sizzleGain.gain.setTargetAtTime(this.muted ? 0 : (this.sizzleActive ? 0.06 : 0), now, 0.04);
    }
  };

  EggAudio.prototype.unlock = function () {
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!this.ctx) {
        this.ctx = new AC();
        this._buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    } catch (_) {
      return false;
    }
  };

  EggAudio.prototype._buildNoiseBuffer = function () {
    if (!this.ctx) return;
    var sr = this.ctx.sampleRate;
    var len = sr * 2;
    var buf = this.ctx.createBuffer(1, len, sr);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      // Sparse crackle spikes blended with white noise for warm pan sizzle
      var base = Math.random() * 2 - 1;
      var spike = Math.random() < 0.008 ? (Math.random() * 2 - 1) * 2.2 : 0;
      data[i] = Math.max(-1, Math.min(1, base * 0.45 + spike));
    }
    this.noiseBuffer = buf;
  };

  EggAudio.prototype.startSizzle = function (intensity) {
    if (!this.unlock() || !this.noiseBuffer) return;
    try {
      if (!this.sizzleSrc) {
        var src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        var filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2600;
        filter.Q.value = 0.7;

        var gain = this.ctx.createGain();
        gain.gain.value = 0;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start();

        this.sizzleSrc = src;
        this.sizzleFilter = filter;
        this.sizzleGain = gain;
      }
      this.sizzleActive = true;
      this.updateSizzle(intensity || 0.25);
    } catch (_) {}
  };

  EggAudio.prototype.updateSizzle = function (intensity) {
    if (!this.ctx || !this.sizzleGain || !this.sizzleFilter) return;
    var t = Math.max(0, Math.min(1.2, intensity));
    var now = this.ctx.currentTime;
    var targetVol = (this.muted || !this.sizzleActive) ? 0 : (0.032 + t * 0.085);
    this.sizzleGain.gain.setTargetAtTime(targetVol, now, 0.06);
    this.sizzleFilter.frequency.setTargetAtTime(2100 + t * 2200, now, 0.08);
  };

  EggAudio.prototype.stopSizzle = function () {
    this.sizzleActive = false;
    if (!this.ctx || !this.sizzleGain) return;
    try {
      this.sizzleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    } catch (_) {}
  };

  EggAudio.prototype._tone = function (freq, dur, type, vol, startDelay, endFreq) {
    if (this.muted || !this.unlock()) return;
    try {
      var now = this.ctx.currentTime + (startDelay || 0);
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) {}
  };

  EggAudio.prototype.playCrack = function () {
    if (this.muted || !this.unlock()) return;
    // Crisp shell snap + wet plop
    this._tone(1600, 0.045, 'triangle', 0.12, 0, 520);
    this._tone(320, 0.11, 'sine', 0.16, 0.03, 140);
    if (this.noiseBuffer) {
      try {
        var src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        var hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800;
        var g = this.ctx.createGain();
        var now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.09);
      } catch (_) {}
    }
  };

  EggAudio.prototype.playLift = function () {
    if (this.muted || !this.unlock()) return;
    // Quick spatula whoosh + soft plate tap
    this._tone(280, 0.12, 'triangle', 0.09, 0, 620);
    this._tone(980, 0.06, 'sine', 0.06, 0.09, 760);
  };

  EggAudio.prototype.playJudge = function (tier, combo) {
    if (this.muted || !this.unlock()) return;
    var boost = Math.pow(1.045, Math.min(6, Math.max(0, (combo || 1) - 1)));
    if (tier === 'perfect') {
      this._tone(523.25 * boost, 0.16, 'triangle', 0.16, 0.02);
      this._tone(659.25 * boost, 0.18, 'triangle', 0.16, 0.08);
      this._tone(783.99 * boost, 0.22, 'sine', 0.18, 0.14);
      this._tone(1046.5 * boost, 0.34, 'sine', 0.16, 0.20);
    } else if (tier === 'great') {
      this._tone(493.88 * boost, 0.15, 'triangle', 0.14, 0.02);
      this._tone(659.25 * boost, 0.24, 'sine', 0.15, 0.09);
    } else if (tier === 'good') {
      this._tone(440, 0.14, 'triangle', 0.12, 0.02);
      this._tone(523.25, 0.18, 'sine', 0.11, 0.09);
    } else if (tier === 'soso') {
      this._tone(310, 0.16, 'triangle', 0.11, 0.02, 260);
    } else {
      // miss / burnt
      this._tone(210, 0.2, 'sawtooth', 0.1, 0.01, 145);
      this._tone(160, 0.34, 'sawtooth', 0.11, 0.18, 95);
    }
  };

  EggAudio.prototype.playBurn = function () {
    if (this.muted || !this.unlock()) return;
    this._tone(150, 0.28, 'sawtooth', 0.12, 0, 75);
    this._tone(110, 0.4, 'square', 0.06, 0.12, 62);
  };

  EggAudio.prototype.playStart = function () {
    if (this.muted || !this.unlock()) return;
    this._tone(392, 0.09, 'triangle', 0.13, 0);
    this._tone(523.25, 0.14, 'triangle', 0.14, 0.08);
  };

  EggAudio.prototype.playFanfare = function (isHigh) {
    if (this.muted || !this.unlock()) return;
    var notes = isHigh
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [392, 440, 523.25, 659.25];
    for (var i = 0; i < notes.length; i++) {
      this._tone(notes[i], 0.28, i === notes.length - 1 ? 'sine' : 'triangle', 0.13, i * 0.09);
    }
  };

  EggAudio.prototype.playShutter = function () {
    if (this.muted || !this.unlock()) return;
    this._tone(1200, 0.05, 'triangle', 0.11, 0, 420);
    this._tone(900, 0.08, 'sine', 0.08, 0.05, 1400);
  };

  global.EggAudio = EggAudio;
})(window);
