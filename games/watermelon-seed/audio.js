/* Web Audio 합성 효과음 (외부 음원 없음) */
(function (root) {
  'use strict';
  var ctx = null, muted = false, breathNode = null;
  try { muted = localStorage.getItem('wmseed.muted') === '1'; } catch (e) {}

  function ac() {
    if (!ctx) { var C = root.AudioContext || root.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, dur, type, vol, delay, to) {
    var c = ac(); if (!c || muted) return;
    var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, vol, delay) {
    var c = ac(); if (!c || muted) return;
    var n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(c.currentTime + (delay || 0));
  }
  function breathStop() { if (breathNode) { try { breathNode.stop(); } catch (e) {} breathNode = null; } }

  root.Sfx = {
    get muted() { return muted; },
    toggle: function () {
      muted = !muted; if (muted) breathStop();
      try { localStorage.setItem('wmseed.muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    tick: function () { tone(880, 0.08, 'square', 0.08); },
    breathStart: function () {
      var c = ac(); breathStop(); if (!c || muted) return;
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(620, t + 1.6);
      g.gain.value = 0.09; o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2.2); breathNode = o;
    },
    breathStop: breathStop,
    spit: function () { noise(0.18, 1800, 0.7); tone(520, 0.15, 'sine', 0.2, 0, 140); },
    cough: function () { noise(0.14, 500, 0.9); noise(0.2, 420, 0.8, 0.2); },
    plop: function () { tone(220, 0.14, 'sine', 0.25, 0, 70); noise(0.08, 900, 0.3); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'square', 0.08, i * 0.11); }); }
  };
})(this);
