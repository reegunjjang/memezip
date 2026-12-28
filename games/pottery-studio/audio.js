'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다 */
const Sound = (() => {
  let ctx = null, out = null, noise = null, muted = false, loops = null;
  const LEVEL = 0.8;
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = muted ? 0 : LEVEL; out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q, trem) => {
        const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
        s.connect(b); let last = b;
        if (trem) { const t = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain(); t.gain.value = 0.65; l.frequency.value = trem; a.gain.value = 0.35; l.connect(a); a.connect(t.gain); l.start(); b.connect(t); last = t; }
        last.connect(g); g.connect(out); s.start(); return { g: g.gain, f: b.frequency };
      };
      loops = { wheel: loop('lowpass', 210, 2, 1.9), clay: loop('bandpass', 520, 1.6, 3.8), brush: loop('bandpass', 2900, 0.9, 5), fire: loop('lowpass', 420, 0.8, 7) };
      const hum = ctx.createOscillator(), hg = ctx.createGain(); hum.type = 'triangle'; hum.frequency.value = 58; hg.gain.value = 0; hum.connect(hg); hg.connect(out); hum.start(); loops.hum = { g: hg.gain, f: hum.frequency };
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  const on = () => ctx && !muted && ctx.state !== 'closed';
  const set = (k, v, f) => { if (!loops) return; loops[k].g.setTargetAtTime(v, ctx.currentTime, 0.06); if (f) loops[k].f.setTargetAtTime(f, ctx.currentTime, 0.08); };
  function tone(f, t, dur, vol, type = 'sine', to) {
    if (!on()) return;
    const at = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.02);
  }
  function puff(f, t, dur, vol, q = 2, type = 'bandpass') {
    if (!on()) return;
    const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random() * 1.5); s.stop(at + dur);
  }
  /* 도자기를 손톱으로 튕긴 소리: 배음이 정수배가 아니라 맑게 들린다 */
  const ring = (f, t, vol = 0.2, dur = 2.4) => { [[1, 1, 1], [2.71, 0.42, 0.55], [5.15, 0.2, 0.3], [8.4, 0.1, 0.16]].forEach(([m, v, d]) => tone(f * m, t, dur * d, vol * v)); puff(f * 3, t, 0.02, vol, 3); };
  return {
    start, get muted() { return muted; }, get state() { return ctx ? ctx.state : 'none'; }, get gain() { return out ? out.gain.value : 0; },
    setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LEVEL, ctx.currentTime, 0.01); },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    wheel(v) { set('wheel', v * 0.24); set('hum', v * 0.05); }, clay(v) { set('clay', Math.min(0.5, v * 0.5), 380 + v * 420); },
    brush(v) { set('brush', v * 0.11); }, fire(v) { set('fire', v * 0.85, 240 + v * 620); }, quiet() { ['wheel', 'hum', 'clay', 'brush', 'fire'].forEach((k) => set(k, 0)); },
    pop() { puff(900 + Math.random() * 2400, 0, 0.03 + Math.random() * 0.04, 0.35, 5); },
    tap() { tone(520, 0, 0.07, 0.1, 'triangle', 380); puff(1800, 0, 0.03, 0.2); },
    water() { for (let i = 0; i < 9; i++) { tone(700 + Math.random() * 1100, i * 0.035, 0.07, 0.05, 'sine', 1500 + Math.random() * 900); puff(3600, i * 0.03, 0.07, 0.16, 1); } },
    scoop(i) { puff(2200, 0, 0.12, 0.4, 0.8); tone(330 * 1.12 ** i, 0.05, 0.18, 0.12, 'triangle'); }, rinse() { puff(1200, 0, 0.35, 0.3, 0.6); },
    done() { tone(660, 0, 0.16, 0.12, 'triangle'); tone(990, 0.1, 0.3, 0.12, 'triangle'); },
    warn() { tone(240, 0, 0.12, 0.14, 'square', 190); }, wind() { puff(700, 0, 0.9, 0.5, 0.5); },
    flop() { puff(260, 0, 0.5, 1.4, 0.7, 'lowpass'); tone(170, 0, 0.45, 0.3, 'sine', 55); puff(500, 0.22, 0.25, 0.7, 0.8); },
    crack() { puff(3400, 0, 0.05, 1, 3); puff(1900, 0.05, 0.07, 0.8, 4); }, smash() { for (let i = 0; i < 14; i++) { puff(1500 + Math.random() * 4500, i * 0.028, 0.08, 0.9, 5); tone(1200 + Math.random() * 2800, i * 0.035, 0.2, 0.07); } },
    ding(q) { const f = 620 + q * 420; ring(f, 0, 0.24, 2.8); if (q > 0.7) ring(f * 1.5, 0.34, 0.14, 2.2); }, star(i) { ring(784 * 1.189 ** (i * 2), 0, 0.15, 1.1); },
    sorry() { [330, 294, 233].forEach((f, i) => tone(f, i * 0.18, 0.34, 0.13, 'triangle')); }, meow() { tone(560, 0, 0.16, 0.12, 'sawtooth', 880); tone(880, 0.14, 0.34, 0.11, 'sawtooth', 430); },
  };
})();
