'use strict';
const Sfx = (() => {
  let ac = null, noise = null, lastSlide = 0, muted = false;
  try { muted = localStorage.getItem('shoelace-tie-muted') === '1'; } catch (e) {}
  function ctx() {
    if (muted) return null;
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ac = new A();
      noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function hiss(from, to, dur, vol, delay = 0) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur);
  }
  function tone(freq, dur, type, vol, delay = 0, end) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (end) o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur);
  }
  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('shoelace-tie-muted', muted ? '1' : '0'); } catch (e) {}
      if (muted && ac) ac.suspend(); else ctx();
      return muted;
    },
    slide() { const n = performance.now(); if (n - lastSlide < 70) return; lastSlide = n; hiss(1800, 3600, 0.1, 0.22); },
    snag() { tone(130, 0.08, 'square', 0.08); },
    cinch() { hiss(900, 4000, 0.25, 0.3); hiss(3000, 700, 0.18, 0.3, 0.3); tone(180, 0.15, 'triangle', 0.25, 0.5, 70); },
    good() { [660, 880, 1320].forEach((f, i) => tone(f, 0.2, 'triangle', 0.16, i * 0.08)); },
    bad() { tone(220, 0.35, 'sawtooth', 0.1, 0, 90); },
    tick() { tone(1000, 0.04, 'square', 0.05); }
  };
})();
