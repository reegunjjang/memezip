'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다 */
const Sound = (() => {
  let ctx = null, out = null, noise = null, muted = false;
  const loops = {};
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A();
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      makeLoops();
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  function makeLoops() {
    const nz = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { b, g }; };
    loops.belt = nz('bandpass', 2100, 0.8);
    loops.rub = nz('bandpass', 900, 0.7);
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 96; lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = 0;
    o.connect(lp); lp.connect(g); g.connect(out); o.start(); loops.motor = { o, g };
  }
  const on = () => ctx && !muted && ctx.state === 'running';
  const glide = (p, v, t = 0.04) => p.setTargetAtTime(v, ctx.currentTime, t);
  function tone(f, t, dur, vol, type = 'sine', to) {
    if (!on()) return;
    const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02);
  }
  function hiss(f, t, dur, vol, q = 6, type = 'bandpass') {
    if (!on()) return;
    const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random() * 0.5); s.stop(at + dur);
  }
  const bell = (f, t, vol = 0.2, dur = 1.3) => [[1, 1], [2.01, 0.42], [3.02, 0.2]].forEach(([m, v]) => tone(f * m, t, dur / Math.sqrt(m), vol * v));
  return {
    start,
    get muted() { return muted; },
    setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.01); },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    /* 그라인더: motor 0~1 회전, load 0~1 고무가 닿는 정도 */
    grinder(motor, load) {
      if (!ctx) return;
      glide(loops.motor.g.gain, motor * 0.11); glide(loops.motor.o.frequency, 104 - load * 26, 0.08);
      glide(loops.belt.g.gain, motor * 0.03 + load * 0.34); glide(loops.belt.b.frequency, 2500 - load * 900, 0.08);
    },
    /* 솔·천 문지르기: 속도 0~1 */
    rub(v, bright) { if (ctx) { glide(loops.rub.g.gain, v * (bright ? 0.5 : 0.26), 0.025); glide(loops.rub.b.frequency, bright ? 1500 + v * 2600 : 500 + v * 700, 0.03); } },
    quiet() { this.grinder(0, 0); this.rub(0, false); },
    tap() { hiss(2600, 0, 0.04, 0.4); tone(520, 0, 0.06, 0.08, 'triangle'); },
    hammer(n = 0, demo) { const v = demo ? 0.55 : 1; hiss(1700, 0, 0.05, 1.1 * v, 2); tone(150, 0, 0.13, 0.42 * v, 'sine', 70); tone(1180 + n * 90, 0, 0.16, 0.11 * v, 'triangle'); tone(2830 + n * 160, 0, 0.09, 0.05 * v); },
    bent() { tone(700, 0, 0.22, 0.13, 'square', 240); hiss(900, 0, 0.09, 0.6, 2); },
    glue() { hiss(420, 0, 0.16, 1.2, 1.2); tone(190, 0.02, 0.16, 0.3, 'sine', 90); },
    stitch(n) { hiss(3800, 0, 0.03, 0.5, 5); tone(430 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][n % 8]), 0.01, 0.14, 0.13, 'triangle'); hiss(1500, 0.03, 0.11, 0.18, 1.5); },
    prick() { tone(210, 0, 0.16, 0.2, 'square', 130); hiss(700, 0, 0.08, 0.7, 2); },
    burn() { hiss(5200, 0, 0.5, 0.5, 0.8); tone(140, 0, 0.3, 0.2, 'sawtooth', 80); },
    gleam(n = 0) { bell(1320 * Math.pow(1.122, n), 0, 0.07, 0.4); },
    stepDone(q) { [523, 659, 784].slice(0, q >= 90 ? 3 : q >= 60 ? 2 : 1).forEach((f, i) => bell(f, i * 0.09, 0.13, 0.6)); },
    chime() { [587, 740, 880, 1175].forEach((f, i) => bell(f, i * 0.16, 0.17, 1.5)); },
    star(i) { bell(880 * Math.pow(1.19, i), 0, 0.15, 0.8); },
    train() { [784, 622, 698, 523].forEach((f, i) => bell(f, i * 0.26, 0.13, 1.1)); },
    late(n) { tone(n % 2 ? 660 : 880, 0, 0.09, 0.08, 'square'); },
    fail() { hiss(500, 0, 1.4, 0.3, 0.7, 'lowpass'); [392, 330, 262].forEach((f, i) => tone(f, i * 0.2, 0.36, 0.14, 'triangle')); },
    coin() { tone(1480, 0, 0.07, 0.09, 'square'); tone(1976, 0.07, 0.25, 0.09, 'square'); },
  };
})();
