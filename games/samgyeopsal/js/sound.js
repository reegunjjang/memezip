/* 모든 소리는 Web Audio API로 즉석에서 합성한다. */
(function () {
  'use strict';
  let ac = null, out = null, noise = null, siz = null, muted = false, music = false, next = 0, beat = 0, level = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 지글지글: 고음 잡음 위에 불규칙하게 튀는 기름 알갱이를 섞는다
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), q = b.getChannelData(0); let e = 0; for (let i = 0; i < q.length; i++) { if (Math.random() < .0011) e = .5 + Math.random() * .9; e *= .9965; q[i] = (Math.random() * 2 - 1) * (.16 + e); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createBiquadFilter(); siz = ac.createGain(); siz.gain.value = 0; s.buffer = b; s.loop = true; f.type = 'highpass'; f.frequency.value = 2300; g.type = 'peaking'; g.frequency.value = 5200; g.gain.value = 7; s.connect(f); f.connect(g); g.connect(siz); siz.connect(out); s.start();
  }
  function env(g, t, a, v, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); }
  function tone(type, f0, f1, d, v, at) { if (!ac) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, .005, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03); }
  function hiss(type, f0, f1, q, d, v, at) { if (!ac) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .006, v, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .03); }
  const S = {
    put() { hiss('highpass', 1800, 5200, .6, .55, .55); tone('sine', 170, 90, .09, .3); }, flip() { tone('sine', 300, 620, .09, .22); hiss('highpass', 2400, 6000, .7, .42, .6, .07); },
    snip() { for (const a of [0, .13, .26]) { hiss('bandpass', 5200, 7400, 5, .045, .8, a); hiss('bandpass', 3000, 2200, 4, .05, .7, a + .05); tone('triangle', 2600, 1900, .04, .13, a + .05); } },
    serve(n) { tone('triangle', 660, 660, .1, .22); tone('triangle', 880, 880, .16, .22, .07); if (n) tone('triangle', 1046 + Math.min(8, n) * 60, 1046 + Math.min(8, n) * 60, .24, .22, .15); }, yum() { for (let i = 0; i < 3; i++) hiss('bandpass', 900, 500, 3, .07, .4, i * .14); },
    bad() { tone('square', 220, 200, .16, .1); tone('square', 165, 120, .32, .11, .17); }, burn() { tone('square', 1180, 1180, .07, .07); tone('square', 1180, 1180, .07, .07, .13); hiss('lowpass', 900, 300, .6, .4, .5); }, toss() { tone('sine', 420, 120, .2, .25); hiss('bandpass', 700, 300, 1, .12, .4, .15); },
    whack() { tone('square', 900, 300, .06, .25); hiss('bandpass', 2600, 900, 1.5, .09, .9); tone('sine', 240, 80, .12, .5); }, thief() { tone('sine', 520, 700, .12, .16); tone('sine', 700, 940, .14, .16, .13); }, fire() { hiss('bandpass', 260, 1200, .8, .6, .9); }, out() { hiss('highpass', 5200, 1500, .5, .4, .55); },
    talk() { for (let i = 0; i < 6; i++) tone('sawtooth', 130 + (i * 37) % 60, 120, .08, .13, i * .1); }, nod() { tone('triangle', 520, 700, .08, .2); }, clink() { [2093, 2794, 3520].forEach((f, i) => tone('sine', f, f * .995, .55, .17, i * .012)); }, bell() { tone('sine', 1568, 1568, .5, .28); tone('sine', 3136, 3136, .28, .1); }, plate() { tone('triangle', 330, 90, .2, .4); hiss('lowpass', 1400, 300, 1, .25, .8); },
    order() { tone('triangle', 740, 880, .07, .1); }, click() { tone('triangle', 560, 760, .06, .22); }, stamp() { tone('sine', 160, 50, .16, .8); hiss('lowpass', 900, 200, .7, .1, .8); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, i === 5 ? .5 : .15, .24, i * .11)); }, over() { [392, 370, 330, 262].forEach((f, i) => tone('triangle', f, i === 3 ? f * .8 : f, i === 3 ? .7 : .25, .25, i * .23)); }
  };
  const BASS = [110, 165, 110, 165, 147, 110, 165, 123], MEL = [440, 0, 523, 587, 659, 0, 587, 523, 440, 0, 392, 440, 523, 440, 392, 0, 330, 0, 392, 440, 523, 0, 440, 392, 330, 392, 440, 0, 440, 0, 0, 0];
  setInterval(() => { // 쿵짝 쿵짝
    if (!ac || !music || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .28) { const at = next - ac.currentTime, h = beat % 2; if (!h) tone('triangle', BASS[(beat >> 1) % 8], BASS[(beat >> 1) % 8], .2, .2, at); else { hiss('highpass', 6500, 8000, .5, .04, .06, at); tone('square', 330, 330, .05, .022, at); tone('square', 440, 440, .05, .022, at); } const m = MEL[beat % 32]; if (m && (beat >> 5) % 2 === 0) tone('triangle', m, m, .2, .055, at); next += .225; beat++; }
  }, 90);
  window.Sound = {
    init, play(n, a) { if (ac && ac.state === 'running' && !muted) S[n](a); }, music(v) { music = v; }, sizzle(v) { if (!siz || Math.abs(v - level) < .01) return; level = v; siz.gain.setTargetAtTime(v, ac.currentTime, .12); },
    get muted() { return muted; }, set muted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .01); }, get state() { return ac ? ac.state : 'none'; }, suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }
  };
})();
