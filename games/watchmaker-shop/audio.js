'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다 */
const Sound = (() => {
  let ctx = null, out = null, noise = null, muted = false;
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A();
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  const on = () => ctx && !muted && ctx.state !== 'closed';
  function tone(f, t, dur, vol, type = 'sine', to) {
    if (!on()) return;
    const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02);
  }
  function click(f, t, dur, vol, q = 6) {
    if (!on()) return;
    const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random() * 0.3); s.stop(at + dur);
  }
  const bell = (f, t, vol = 0.2, dur = 1.5) => [[1, 1], [2.01, 0.5], [2.98, 0.28], [4.2, 0.14]].forEach(([m, v]) => tone(f * m, t, dur / Math.sqrt(m), vol * v));
  return {
    start,
    get muted() { return muted; },
    setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.01); },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    pick() { click(3200, 0, 0.05, 0.5); tone(1700, 0, 0.05, 0.06, 'triangle'); },
    drop() { click(2100, 0, 0.06, 0.5); tone(620, 0, 0.09, 0.12, 'triangle', 420); },
    mesh(n) { for (let i = 0; i < 4; i++) click(2400 + i * 260, i * 0.045, 0.04, 0.6, 9); tone(780 + n * 130, 0.02, 0.3, 0.12, 'triangle'); },
    clash() { for (let i = 0; i < 7; i++) click(700 + (i % 2) * 500, i * 0.035, 0.05, 1.1, 2); tone(150, 0, 0.28, 0.2, 'sawtooth', 80); },
    ratchet(t) { click(1500 + t * 1500, 0, 0.035, 0.9, 5); tone(260 + t * 420, 0, 0.035, 0.07, 'square'); },
    slip() { for (let i = 0; i < 3; i++) click(1300 - i * 180, i * 0.05, 0.04, 0.5); },
    snap() { click(900, 0, 0.2, 1.4, 1); for (let i = 0; i < 9; i++) tone(900 - i * 70, i * 0.05, 0.09, 0.12, 'triangle', 300); },
    lock() { click(1800, 0, 0.05, 1); tone(988, 0.03, 0.2, 0.14, 'triangle'); tone(1318, 0.13, 0.32, 0.14, 'triangle'); },
    tick(n) { click(n % 2 ? 2600 : 3300, 0, 0.028, 0.7, 11); },
    turn() { click(3600, 0, 0.018, 0.25, 10); },
    ring() { for (let i = 0; i < 12; i++) bell(i % 2 ? 1500 : 1330, i * 0.065, 0.09, 0.35); },
    chime() { [659, 523, 587, 392].forEach((f, i) => bell(f, i * 0.34, 0.2, 1.7)); },
    star(i) { bell(784 * Math.pow(1.19, i), 0, 0.16, 0.8); },
    fail() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.17, 0.34, 0.14, 'triangle')); },
  };
})();
