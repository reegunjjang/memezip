'use strict';
/* 모든 소리는 Web Audio 로 그 자리에서 만든다 */
const Sound = (() => {
  let ctx, out, noise, muted = false, last = {};
  function start() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : .8; out.connect(comp); comp.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }
  const on = () => ctx && !muted && ctx.state === 'running';
  const env = (g, t, v, d, a = .002) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function hiss(f, d, v, { type = 'bandpass', q = 1, to = f, at = 0, a = .002 } = {}) { if (!on()) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, v, d, a); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .8); s.stop(t + d + a + .03); }
  function tone(f, d, v, { type = 'sine', to = f, at = 0, a = .003 } = {}) { if (!on()) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, v, d, a); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + .03); }
  const every = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
  const S = {
    ui() { tone(620, .05, .16, { type: 'triangle', to: 480 }); hiss(3200, .03, .12); },
    tap(k) { tone(150 + k * 40, .09, .3 + k * .4, { to: 70 }); hiss(1500 + k * 900, .05, .25 + k * .35, { q: .7 }); hiss(5200, .03, .18, { at: .012 }); },
    scatter() { for (let i = 0; i < 7; i++) hiss(2400 + Math.random() * 2600, .06, .22, { at: i * .035 }); },
    pull() { hiss(1800, .16, .3, { to: 4600, a: .03 }); },
    notch() { if (every('n', 28)) hiss(4200, .012, .1, { q: 4 }); },
    clamp() { tone(92, .16, .8, { to: 48 }); hiss(420, .1, .5, { q: .8 }); hiss(2600, .03, .22, { q: 5 }); },
    shear(p) { if (every('s', 24)) { hiss(2300 + p * 2400, .045, .32, { q: 1.4, to: 3600 + p * 2600 }); hiss(700, .03, .15); } },
    cut() { hiss(1500, .22, .55, { to: 7200, q: .9 }); tone(118, .13, .7, { to: 52, at: .1 }); hiss(3400, .04, .5, { q: 6, at: .1 }); },
    fall() { hiss(900, .2, .22, { to: 380, a: .03 }); },
    riff(n) { hiss(2600 + (n % 9) * 190, .018, .26, { q: 2.4 }); },
    slide() { hiss(1100, .17, .24, { to: 2500, a: .04 }); },
    jam() { tone(130, .2, .4, { type: 'square', to: 82 }); hiss(320, .16, .5); },
    ratchet() { if (every('r', 34)) hiss(2100, .014, .22, { q: 7 }); },
    punch() { tone(170, .07, .7, { type: 'triangle', to: 80 }); hiss(2700, .035, .7, { q: 3 }); hiss(1300, .06, .5, { at: .035, q: 2 }); tone(1650, .09, .1, { at: .04, to: 1400 }); hiss(3900, .03, .35, { q: 5, at: .15 }); },
    coil(p) { hiss(1500 + p * 1700, .024, .36, { q: 6 }); tone(330 + p * 420, .022, .08, { type: 'square' }); },
    skip() { tone(520, .16, .3, { type: 'sawtooth', to: 140 }); hiss(2600, .09, .4, { q: 4 }); },
    snip() { hiss(5200, .03, .5, { q: 3 }); tone(2300, .06, .18, { to: 1700 }); hiss(3000, .03, .4, { q: 5, at: .07 }); },
    good() { tone(880, .12, .16, { type: 'triangle' }); tone(1318, .2, .16, { type: 'triangle', at: .07 }); },
    chime() { [523, 659, 784, 1046].forEach((f, i) => { tone(f, .5, .2, { type: 'triangle', at: i * .1 }); tone(f * 2.01, .3, .05, { at: i * .1 }); }); },
    star(i) { tone(784 * 1.19 ** i, .3, .22, { type: 'triangle' }); tone(1568 * 1.19 ** i, .24, .07); },
    fail() { tone(330, .24, .26, { type: 'triangle', to: 300 }); tone(247, .42, .26, { type: 'triangle', at: .22, to: 200 }); },
    tick() { hiss(3000, .02, .22, { q: 9 }); tone(1100, .03, .09); },
    bell() { tone(1568, .5, .16); tone(2093, .6, .1, { at: .02 }); }
  };
  const wake = () => start(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return { ...S, mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .8, ctx.currentTime, .01); }, get state() { return { muted, ctx: ctx ? ctx.state : 'none', gain: out ? out.gain.value : null }; } };
})();
