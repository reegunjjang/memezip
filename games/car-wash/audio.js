'use strict';
/* 모든 소리는 Web Audio로 즉석 합성 */
const Sound = (() => {
  let ac, out, noise, muted = false; const L = {};
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lp = (k, type, f, q, max) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); L[k] = { g, b, f, max }; };
    lp('water', 'bandpass', 2300, .45, .42); lp('low', 'lowpass', 320, .7, .4); lp('rub', 'bandpass', 950, 1.1, .3); lp('squee', 'bandpass', 3000, 2.4, .2); lp('buff', 'bandpass', 5200, 1.2, .16);
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 820; g.gain.value = 0; o.connect(g).connect(out); o.start(); L.tone = { g, b: o, f: 820, max: .035 };
  }
  function levels(v) { if (!ac) return; const t = ac.currentTime, set = (k, x, f = 1) => { const n = L[k]; n.g.gain.setTargetAtTime((x || 0) * n.max, t, .035); n.b.frequency.setTargetAtTime(n.f * f, t, .05); }; set('water', v.water); set('low', v.water); set('rub', v.rub, v.pitch || 1); set('squee', v.squee); set('buff', v.buff); set('tone', v.squee, .8 + (v.squee || 0) * .5); }
  const quiet = () => levels({});
  function note(f, at, len, vol = .16, type = 'sine', to) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .03); }
  function puff(f, at, len, vol, type = 'bandpass', q = 1) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + .02); }
  const H = {
    tap: () => note(520, 0, .07, .1, 'triangle', 700), squeak: () => { const f = 700 + Math.random() * 500; note(f, 0, .09, .05, 'triangle', f * 1.5); }, scratch: () => { puff(3600, 0, .2, .4, 'bandpass', 5); note(210, 0, .16, .1, 'sawtooth', 120); }, smear: () => note(330, 0, .16, .09, 'triangle', 210),
    warn: () => { note(440, 0, .12, .12, 'square'); note(440, .17, .12, .12, 'square'); }, dip: () => { puff(700, 0, .34, .5, 'lowpass'); note(300, .02, .14, .12, 'sine', 640); note(420, .14, .12, .08, 'sine', 820); }, stage: () => [659, 880].forEach((f, i) => note(f, i * .1, .28, .14)),
    ting: () => { note(2100 + Math.random() * 700, 0, .22, .05); }, gleam: () => [1318, 1760, 2093, 2637].forEach((f, i) => note(f, i * .09, .5, .07)), star: () => { note(1046, 0, .3, .13); note(1568, .07, .4, .1); }, win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => note(f, i * .12, .5, .13, 'triangle')), fail: () => [392, 330, 262].forEach((f, i) => note(f, i * .18, .34, .13, 'triangle')),
    cash: () => { note(1240, 0, .08, .1, 'square'); note(1660, .08, .26, .1, 'square'); }, beep: () => note(880, 0, .07, .09, 'square'),
  };
  return { boot, levels, quiet, hit: k => { if (ac && H[k]) H[k](); }, mute(m) { muted = m; if (ac) { out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .01); } }, get state() { return { ctx: ac ? ac.state : 'none', gain: out ? out.gain.value : null, muted }; }, suspend() { quiet(); if (ac && ac.state === 'running') ac.suspend(); }, resume() { if (ac && ac.state !== 'running') ac.resume(); } };
})();
