'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다 */
const Sound = (() => {
  let ctx = null, out = null, noise = null, muted = false; const loops = {}, count = {};
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const nz = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { b, g }; };
      loops.cut = nz('bandpass', 2400, 0.9); loops.hide = nz('lowpass', 340, 0.6); loops.pull = nz('bandpass', 1500, 5); loops.wet = nz('bandpass', 620, 1.1);
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  const on = k => { count[k] = (count[k] || 0) + 1; return ctx && !muted && ctx.state === 'running'; };
  const glide = (p, v, t = 0.03) => p.setTargetAtTime(v, ctx.currentTime, t);
  function tone(f, t, dur, vol, type = 'sine', to) { const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02); }
  function hiss(f, t, dur, vol, q = 4, type = 'bandpass') { const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random()); s.stop(at + dur); }
  const bell = (f, t, vol = 0.16, dur = 1.2) => [[1, 1], [2.01, 0.4], [3.03, 0.16]].forEach(([m, v]) => tone(f * m, t, dur / Math.sqrt(m), vol * v));
  return {
    start, count, get muted() { return muted; }, get state() { return ctx ? ctx.state : 'none'; }, get gain() { return out ? out.gain.value : null; },
    setMuted(v) { muted = v; if (out) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.01); } },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    /* 칼이 가죽을 지나는 소리: 빠를수록 높고 크다 */
    cut(v) { if (ctx) { if (v > 0.05) count.cut = (count.cut || 0) + 1; glide(loops.cut.g.gain, v * 0.3); glide(loops.cut.b.frequency, 1500 + v * 2100); glide(loops.hide.g.gain, v * 0.5); } },
    /* 밀랍 먹인 실이 조여지는 소리 */
    pull(v, t) { if (ctx) { if (v > 0.05) count.pull = (count.pull || 0) + 1; glide(loops.pull.g.gain, v * (0.24 + t * 0.4), 0.02); glide(loops.pull.b.frequency, 700 + t * 1700); } },
    brush(v) { if (ctx) { if (v > 0.05) count.brush = (count.brush || 0) + 1; glide(loops.wet.g.gain, v * 0.34, 0.05); glide(loops.wet.b.frequency, 420 + v * 620, 0.05); } },
    quiet() { this.cut(0); this.pull(0, 0); this.brush(0); },
    tap() { if (!on('tap')) return; hiss(2200, 0, 0.035, 0.34); tone(420, 0, 0.05, 0.07, 'triangle'); },
    slip() { if (!on('slip')) return; hiss(900, 0, 0.16, 0.7, 1.4); tone(190, 0, 0.18, 0.2, 'square', 110); },
    /* 탁, 탁: 두 번째는 가죽을 뚫고 매트까지 들어간다 */
    chisel(n, deep) { if (!on('chisel')) return; hiss(2600, 0, 0.03, 0.9, 1.5); tone(1650 + n * 120, 0, 0.09, 0.1, 'triangle'); tone(3300, 0, 0.05, 0.05); tone(deep ? 120 : 190, 0, deep ? 0.16 : 0.09, deep ? 0.6 : 0.34, 'sine', deep ? 58 : 120); if (deep) hiss(420, 0.004, 0.09, 1, 1.2); },
    lock(q, n) { if (!on('lock')) return; hiss(q ? 1900 : 700, 0, 0.05, 0.55, 2.4); if (q) tone(392 * Math.pow(1.0595, [0, 2, 4, 7, 9, 7, 4, 2][n % 8]), 0.01, 0.17, 0.13, 'triangle'); else tone(170, 0, 0.12, 0.17, 'triangle', 120); },
    dip() { if (!on('dip')) return; tone(260, 0, 0.12, 0.2, 'sine', 520); tone(330, 0.09, 0.1, 0.14, 'sine', 640); hiss(500, 0, 0.14, 0.5, 1); },
    done(q) { if (!on('done')) return; [523, 659, 784].slice(0, q >= 90 ? 3 : q >= 60 ? 2 : 1).forEach((f, i) => bell(f, i * 0.09, 0.12, 0.6)); },
    chime() { if (!on('chime')) return; [587, 740, 880, 1175].forEach((f, i) => bell(f, i * 0.15, 0.15, 1.5)); },
    star(i) { if (on('star')) { bell(880 * Math.pow(1.19, i), 0, 0.14, 0.7); hiss(1800, 0, 0.04, 0.5, 2); } },
    door() { if (on('door')) { bell(1568, 0, 0.09, 0.9); bell(2093, 0.12, 0.08, 1); } },
    late(n) { if (on('late')) tone(n % 2 ? 660 : 880, 0, 0.08, 0.07, 'square'); },
    fail() { if (on('fail')) [392, 330, 262].forEach((f, i) => tone(f, i * 0.2, 0.36, 0.14, 'triangle')); },
    coin() { if (on('coin')) { tone(1480, 0, 0.07, 0.08, 'square'); tone(1976, 0.07, 0.24, 0.08, 'square'); } },
  };
})();
