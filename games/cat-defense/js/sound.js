/* 모든 소리는 Web Audio API로 즉석에서 합성한다. */
(function () {
  'use strict';
  let ac = null, out = null, noise = null, muted = false, musicOn = false, nextBeat = 0, beat = 0, bpm = 104;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  function tone(type, f0, f1, dur, vol, at, pan) {
    if (!ac) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, .005, vol, dur);
    o.connect(g); route(g, pan); o.start(t); o.stop(t + dur + .03);
  }
  function hiss(type, f0, f1, q, dur, vol, at, pan) {
    if (!ac) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, .006, vol, dur);
    s.connect(f); f.connect(g); route(g, pan); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
  }
  function route(g, pan) { if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); }
  /* 냐옹: 톱니파를 두 개의 포먼트 필터에 통과시키고 음높이를 올렸다 내린다 */
  function meow(base, dur, vol, bend) {
    if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base * .8, t); o.frequency.linearRampToValueAtTime(base * (bend || 1.35), t + dur * .35); o.frequency.linearRampToValueAtTime(base * .72, t + dur);
    v.frequency.value = 7; vg.gain.value = base * .025; v.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .18); g.gain.setValueAtTime(vol, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    [[700, 1500, 800, 5, 1], [1700, 2500, 1300, 7, .7]].forEach((p) => { const f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'bandpass'; f.Q.value = p[3]; f.frequency.setValueAtTime(p[0], t); f.frequency.linearRampToValueAtTime(p[1], t + dur * .4); f.frequency.linearRampToValueAtTime(p[2], t + dur); a.gain.value = p[4] * 2.4; o.connect(f); f.connect(a); a.connect(g); });
    g.connect(out); o.start(t); v.start(t); o.stop(t + dur + .05); v.stop(t + dur + .05);
  }
  const S = {
    tok(p) { tone('sine', 880, 420, .07, .4, 0, p); tone('triangle', 1700, 900, .03, .16, 0, p); },
    shove(p) { hiss('bandpass', 500, 2600, 1.4, .24, .5, 0, p); tone('sawtooth', 190, 420, .16, .13, 0, p); },
    block(p, combo) { hiss('lowpass', 2600, 300, .7, .11, .8, 0, p); tone('sine', 210, 70, .13, .7, 0, p); const n = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, combo % 8)]; tone('triangle', 523 * Math.pow(2, n / 12), 523 * Math.pow(2, n / 12), .16, .22, .03); },
    perfect() { [1047, 1319, 1568].forEach((f, i) => tone('triangle', f, f, .2, .2, .04 + i * .055)); },
    whiff(p) { hiss('bandpass', 1500, 500, 1, .16, .3, 0, p); tone('square', 233, 220, .16, .1, .12); tone('square', 175, 140, .34, .11, .3); },
    crash(p) { hiss('highpass', 2200, 4200, .6, .5, .75, 0, p); hiss('bandpass', 900, 300, .8, .22, .8, 0, p); tone('sine', 130, 45, .22, .7, 0, p); for (let i = 0; i < 11; i++) { const f = 2100 + Math.random() * 4600; tone('sine', f, f * .97, .1 + Math.random() * .3, .13, .02 + Math.random() * .38, p); } },
    meow() { meow(430 + Math.random() * 90, .52, .3); }, mrrp() { meow(560, .17, .24, 1.6); }, yowl() { meow(610, .3, .3, 1.1); },
    laugh() { for (let i = 0; i < 4; i++) setTimeout(() => meow(520 + i * 25, .13, .24, 1.2), i * 135); },
    lick() { hiss('bandpass', 1900, 3000, 3, .09, .16); }, heart() { tone('sine', 78, 48, .13, .6); tone('sine', 70, 42, .15, .45, .17); },
    heal() { [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, .22, .2, i * .08)); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, i === 5 ? .5 : .15, .24, i * .1)); [262, 330, 392].forEach((f) => tone('sawtooth', f, f, .5, .05, .5)); },
    tier() { [196, 247, 294, 392].forEach((f, i) => tone('sawtooth', f, f, .16, .1, i * .09)); },
    over() { [392, 370, 349, 294].forEach((f, i) => tone('triangle', f, i === 3 ? f * .8 : f, i === 3 ? .7 : .26, .25, i * .24)); },
    print() { for (let i = 0; i < 12; i++) hiss('bandpass', 2600, 2300, 5, .045, .2, i * .075); }, click() { tone('triangle', 660, 880, .07, .22); }
  };
  const BASS = [110, 0, 130.8, 0, 146.8, 138.6, 130.8, 0, 110, 0, 164.8, 0, 146.8, 130.8, 123.5, 0];
  setInterval(() => {
    if (!ac || !musicOn || ac.state !== 'running') return;
    if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + .05;
    while (nextBeat < ac.currentTime + .25) { const at = nextBeat - ac.currentTime, n = BASS[beat % 16]; if (n) tone('triangle', n, n * .985, .19, .17, at); if (beat % 4 === 2) hiss('highpass', 7000, 8000, .5, .035, .05, at); if (beat % 32 === 14) tone('sine', 880, 660, .1, .05, at); nextBeat += 30 / bpm; beat++; }
  }, 90);
  window.Sound = { init, play(n, a, b) { if (ac && ac.state === 'running' && !muted) S[n](a, b); }, music(on, tempo) { musicOn = on; if (tempo) bpm = tempo; }, get muted() { return muted; }, set muted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .01); }, get state() { return ac ? ac.state : 'none'; }, suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); } };
})();
