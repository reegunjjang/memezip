'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다. 현은 짧은 잡음을 되먹여 울리는 방식(카플러스 스트롱) */
const Sound = (() => {
  let ctx = null, out = null, noise = null, muted = false, creak = null;
  const bufs = {}, live = {};
  const TONE = { nylon: { damp: 0.9945, soft: 5, len: 2.2, body: 420, vol: 0.9 }, steel: { damp: 0.9972, soft: 1, len: 2.8, body: 210, vol: 0.75 }, pizz: { damp: 0.988, soft: 3, len: 1.5, body: 520, vol: 1 }, silk: { damp: 0.9958, soft: 2, len: 2.6, body: 330, vol: 0.85 } };
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; b.type = 'bandpass'; b.frequency.value = 700; b.Q.value = 5; g.gain.value = 0; o.connect(b); b.connect(g); g.connect(out); o.start(); creak = { o, b, g };
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  const on = () => ctx && !muted && ctx.state === 'running';
  function string(f, tone) {
    const key = tone + f; if (bufs[key]) return bufs[key];
    const T = TONE[tone], sr = ctx.sampleRate, N = Math.round(sr / f - 0.5), len = Math.floor(sr * T.len), b = ctx.createBuffer(1, len, sr), y = b.getChannelData(0), ex = new Float32Array(N);
    for (let i = 0; i < N; i++) ex[i] = Math.random() * 2 - 1;
    for (let k = 0; k < T.soft; k++) for (let i = 0, p = ex[N - 1]; i < N; i++) { const v = ex[i]; ex[i] = (v + p) / 2; p = v; }
    const pk = Math.max(1, Math.round(N * 0.18)); let m = 0, avg = 0; for (let i = 0; i < N; i++) { y[i] = ex[i] - ex[(i + N - pk) % N]; avg += y[i] / N; } for (let i = 0; i < N; i++) { y[i] -= avg; m = Math.max(m, Math.abs(y[i])); } for (let i = 0; i < N; i++) y[i] /= m;
    const damp = Math.pow(T.damp, Math.min(1.6, 220 / f)); y[N] = damp * y[0]; for (let i = N + 1; i < len; i++) y[i] = damp * 0.5 * (y[i - N] + y[i - N - 1]);
    for (let i = 0, q = Math.floor(sr * 0.2); i < q; i++) y[len - 1 - i] *= i / q;
    return bufs[key] = { b, rate: f * (N + 0.5) / sr };   /* 한 바퀴 길이가 정수라 재생 속도로 정확한 음을 맞춘다 */
  }
  const rate = (s, c) => s.rate * Math.pow(2, c / 1200);
  function tone(f, t, dur, vol, type = 'sine', to) { if (!on()) return; const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02); }
  function hiss(f, t, dur, vol, q = 4, type = 'bandpass') { if (!on()) return; const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random() * 0.5); s.stop(at + dur); }
  return {
    start, get muted() { return muted; }, get state() { return ctx ? ctx.state : 'none'; },
    setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.01); },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    pluck(I, i, cents = 0, vol = 1, t = 0) {
      if (!on()) return; const T = TONE[I.tone], s = string(I.f[i], I.tone), src = ctx.createBufferSource(), g = ctx.createGain(), body = ctx.createBiquadFilter(), at = ctx.currentTime + t; src.buffer = s.b; src.playbackRate.value = rate(s, cents);
      body.type = 'peaking'; body.frequency.value = T.body; body.gain.value = 7; body.Q.value = 1; g.gain.value = 0.42 * vol * T.vol; src.connect(body); body.connect(g); g.connect(out);
      const old = live[i]; if (old && !t) { old.g.gain.setTargetAtTime(0, at, 0.015); old.src.stop(at + 0.1); } src.start(at); live[i] = { src, g, s }; src.onended = () => { if (live[i] && live[i].src === src) delete live[i]; };
    },
    bend(i, cents) { const l = live[i]; if (l && ctx) l.src.playbackRate.setTargetAtTime(rate(l.s, cents), ctx.currentTime, 0.015); },
    ref(f) { tone(f, 0, 1.3, 0.16); tone(f * 2, 0, 1.0, 0.05); },
    strain(v) { if (ctx) { creak.g.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.03); creak.o.frequency.setTargetAtTime(26 + v * 60, ctx.currentTime, 0.05); creak.b.frequency.setTargetAtTime(600 + v * 1100, ctx.currentTime, 0.05); } },
    quiet() { this.strain(0); },
    tick(n = 0) { hiss(2300 + n * 60, 0, 0.025, 0.35, 5); }, tap() { hiss(2600, 0, 0.04, 0.35); tone(520, 0, 0.06, 0.07, 'triangle'); },
    snap() { hiss(3400, 0, 0.12, 1.4, 1); tone(1900, 0, 0.35, 0.22, 'sawtooth', 160); hiss(900, 0.09, 0.3, 0.35, 2); },
    alarm() { tone(1180, 0, 0.07, 0.06, 'square'); }, slot() { hiss(1500, 0, 0.05, 0.7, 3); tone(330, 0, 0.09, 0.14, 'triangle'); }, no() { tone(210, 0, 0.17, 0.16, 'square', 140); },
    rub(v) { hiss(1200 + v * 1500, 0, 0.09, 0.1 + v * 0.16, 0.8); }, knock() { hiss(300, 0, 0.08, 1.2, 2); tone(160, 0, 0.1, 0.25, 'sine', 90); },
    good(n = 0) { [880, 1318].forEach((f, i) => tone(f * Math.pow(1.0595, n * 2), i * 0.07, 0.35, 0.09, 'triangle')); },
    chord(I) { const v = Math.min(1, 5 / I.n + 0.2); for (let i = 0; i < I.n; i++) this.pluck(I, i, 0, v, i * (I.n > 6 ? 0.075 : 0.05)); },
    star(i) { tone(1046 * Math.pow(1.19, i), 0, 0.7, 0.12, 'triangle'); }, bell() { [1320, 1760].forEach((f, i) => { tone(f, i * 0.13, 0.9, 0.1); tone(f * 2.76, i * 0.13, 0.3, 0.03); }); },
    fail() { [330, 311, 294, 220].forEach((f, i) => tone(f, i * 0.2, i === 3 ? 0.7 : 0.22, 0.13, 'triangle', i === 3 ? 196 : f)); }, coin() { tone(1480, 0, 0.07, 0.08, 'square'); tone(1976, 0.07, 0.25, 0.08, 'square'); }, late() { tone(760, 0, 0.08, 0.07, 'square'); },
  };
})();
