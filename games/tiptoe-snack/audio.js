"use strict";
// 효과음은 전부 Web Audio로 합성 (외부 파일 없음)
const Sfx = (() => {
  let ac = null, out = null, noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem("tiptoe.muted") === "1"; } catch (e) {}
  function unlock() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
  }
  function env(g, t, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, vol, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(freq, q, dur, vol, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    env(g, t, vol, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  }
  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem("tiptoe.muted", muted ? "1" : "0"); } catch (e) {}
      unlock(); if (out) out.gain.value = muted ? 0 : 0.8;
      return muted;
    },
    soft() { hiss(260, 1, 0.12, 0.5); tone("sine", 110, 60, 0.1, 0.25); },
    perfect() { hiss(200, 1, 0.09, 0.3); tone("sine", 880, 1320, 0.14, 0.12, 0.02); },
    creak() {
      tone("sawtooth", 190, 620, 0.16, 0.22); tone("sawtooth", 600, 240, 0.28, 0.2, 0.14);
      tone("square", 97, 143, 0.4, 0.08); hiss(1400, 8, 0.35, 0.35);
    },
    squeak() { tone("sawtooth", 700 + Math.random() * 200, 1100, 0.11, 0.09); },
    snore() { tone("sawtooth", 62, 88, 0.8, 0.14); hiss(170, 3, 0.9, 0.5); tone("sine", 700, 420, 0.5, 0.05, 1.05); },
    rustle() { hiss(900, 0.7, 0.3, 0.25); },
    warn() { tone("triangle", 340, 500, 0.18, 0.16); tone("triangle", 500, 340, 0.2, 0.12, 0.2); },
    fridge() { hiss(500, 2, 0.08, 0.7); tone("sine", 140, 55, 0.18, 0.5); tone("sine", 118, 120, 1.4, 0.07, 0.1); },
    wake() { [0, 0.18, 0.36].forEach(d => tone("square", 520, 260, 0.16, 0.18, d)); tone("sawtooth", 220, 80, 0.7, 0.2, 0.5); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.2, 0.18, i * 0.1)); }
  };
})();
