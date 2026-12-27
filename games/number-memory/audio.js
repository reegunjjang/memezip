(function (global) {
  'use strict';

  var DIGIT_FREQS = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];

  function createAudio(initialMuted) {
    var ctx = null;
    var muted = !!initialMuted;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playTone(freq, duration, type, volume, delay, endFreq) {
      var c = ensureCtx();
      if (!c) return;
      try {
        var start = c.currentTime + (delay || 0);
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        if (endFreq && endFreq > 0) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume || 0.08, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(start);
        osc.stop(start + duration + 0.02);
      } catch (e) {
        // Ignore audio scheduling errors in restricted environments
      }
    }

    return {
      isMuted: function () {
        return muted;
      },
      setMuted: function (next) {
        muted = !!next;
        if (!muted) {
          playTone(523.25, 0.09, 'triangle', 0.06, 0, 659.25);
        }
      },
      toggleMute: function () {
        this.setMuted(!muted);
        return muted;
      },
      unlock: function () {
        ensureCtx();
      },
      startGame: function () {
        playTone(392.0, 0.1, 'triangle', 0.07, 0);
        playTone(523.25, 0.12, 'triangle', 0.08, 0.06);
        playTone(783.99, 0.18, 'sine', 0.07, 0.12);
      },
      flashStart: function (digits) {
        var base = Math.min(680, 420 + digits * 18);
        playTone(base, 0.11, 'sine', 0.06, 0, base * 1.25);
      },
      countdownTick: function () {
        playTone(310, 0.045, 'square', 0.022, 0, 240);
      },
      flashHide: function () {
        playTone(460, 0.08, 'triangle', 0.045, 0, 210);
      },
      digitPress: function (digitChar) {
        var idx = parseInt(digitChar, 10);
        var freq = Number.isFinite(idx) && DIGIT_FREQS[idx] ? DIGIT_FREQS[idx] : 440;
        playTone(freq, 0.065, 'triangle', 0.06, 0);
      },
      backspace: function () {
        playTone(220, 0.055, 'sine', 0.05, 0, 150);
      },
      clear: function () {
        playTone(280, 0.06, 'sine', 0.045, 0, 160);
        playTone(190, 0.07, 'sine', 0.04, 0.045, 130);
      },
      roundClear: function () {
        playTone(523.25, 0.11, 'triangle', 0.08, 0);
        playTone(659.25, 0.11, 'triangle', 0.08, 0.065);
        playTone(783.99, 0.18, 'sine', 0.09, 0.13);
      },
      tierUp: function () {
        playTone(523.25, 0.12, 'triangle', 0.08, 0);
        playTone(659.25, 0.12, 'triangle', 0.08, 0.07);
        playTone(783.99, 0.12, 'triangle', 0.08, 0.14);
        playTone(1046.5, 0.34, 'sine', 0.1, 0.21);
      },
      fail: function () {
        playTone(300, 0.16, 'sawtooth', 0.05, 0, 240);
        playTone(210, 0.28, 'sawtooth', 0.055, 0.14, 155);
      },
      certReady: function () {
        playTone(659.25, 0.12, 'sine', 0.065, 0);
        playTone(987.77, 0.22, 'sine', 0.075, 0.08);
      }
    };
  }

  global.NumberMemoryAudio = {
    createAudio: createAudio
  };
})(window);
