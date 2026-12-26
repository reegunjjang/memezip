'use strict';
/* 모든 소리는 Web Audio로 그 자리에서 합성합니다. */
(function () {
  let ctx, out, comp, muted = false, on = false, layer = 0, fast = false, timer = 0, step = 0, next = 0;
  const last = {};
  const A = DP.audio = {
    start() {
      if (ctx) return;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C(); out = ctx.createGain(); comp = ctx.createDynamicsCompressor();
      out.gain.value = muted ? 0 : .5; out.connect(comp); comp.connect(ctx.destination);
      on = true; if (ctx.state === 'suspended') ctx.resume();
    },
    get ready() { return on; },
    get level() { return out ? out.gain.value : 0; },
    mute(v) { muted = v; if (out) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? 0 : .5, ctx.currentTime, .01); } },
    hide(h) { if (ctx && on) h ? ctx.suspend() : ctx.resume(); },
    music(l, f) { layer = l; fast = f; if (on && l && !timer) { next = ctx.currentTime + .05; timer = setInterval(sched, 60); } },
    off() { /* 전원 내려가는 소리 뒤 완전한 침묵 */
      clearInterval(timer); timer = 0;
      if (!ctx) return;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(muted ? 0 : .5, t);
      tone(420, .55, 'sawtooth', .16, 28); out.gain.setTargetAtTime(0, t + .45, .05); on = false;
      setTimeout(() => ctx.close().catch(() => {}), 1200);
    }
  };
  function ok(k, gap) { if (!on || muted || ctx.state !== 'running') return false; const t = performance.now(); if (t - (last[k] || -1e9) < gap) return false; last[k] = t; return true; }
  function tone(f, d, type, v, to, at) {
    const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v || .2, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
  }
  let nb;
  function noise(d, v, hz, at) {
    if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const t = at || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nb; f.type = 'highpass'; f.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d);
  }
  const seq = (ns, gap, type, v, d) => ns.forEach((n, i) => tone(n, d || .12, type, v, 0, ctx.currentTime + i * gap));
  A.pop = c => { if (ok('pop', 45)) { const b = 420 * Math.pow(2, Math.min(c, 48) / 24); tone(b, .09, 'sine', .3, b * 2.1); } };
  A.coin = () => { if (ok('coin', 90)) seq([988, 1319], .07, 'square', .07, .16); };
  A.buy = () => { if (ok('buy', 90)) seq([523, 659, 784, 1047], .06, 'triangle', .2, .18); };
  A.talk = () => { if (ok('talk', 260)) { tone(740, .08, 'triangle', .22, 620); tone(1180, .12, 'triangle', .22, 1040, ctx.currentTime + .1); } };
  A.door = () => { if (ok('door', 500)) { tone(784, .5, 'sine', .2); tone(622, .7, 'sine', .2, 0, ctx.currentTime + .28); } };
  A.tick = () => { if (ok('tick', 35)) noise(.03, .16, 3000); };
  A.win = () => { if (ok('win', 200)) seq([784, 988, 1175, 1568, 1976], .075, 'square', .06, .2); };
  A.lose = () => { if (ok('lose', 200)) seq([392, 370, 349, 294], .13, 'triangle', .16, .2); };
  A.alarm = () => { if (ok('alarm', 500)) seq([880, 1175, 880, 1175], .12, 'square', .05, .11); };
  /* 자극이 늘수록 겹이 쌓이는 배경 루프 */
  const BASS = [110, 0, 110, 0, 131, 0, 110, 0, 87.31, 0, 87.31, 0, 98, 0, 123.5, 0], ARP = [440, 523, 659, 880, 659, 523, 440, 659, 349, 440, 523, 698, 392, 494, 587, 784];
  function sched() {
    if (!on || ctx.state !== 'running') { if (ctx) next = ctx.currentTime + .05; return; }
    if (next < ctx.currentTime) next = ctx.currentTime + .02;
    while (next < ctx.currentTime + .15) {
      const i = step++ % 16;
      if (!muted) {
        if (i % 4 === 2 || (layer > 2 && i % 2)) noise(.04, .035, 6000, next);
        if (layer > 1 && BASS[i]) tone(BASS[i], .16, 'triangle', .13, 0, next);
        if (layer > 1 && i % 4 === 0) tone(140, .12, 'sine', .22, 45, next);
        if (layer > 2) tone(ARP[i], .1, 'square', .022, 0, next);
        if (layer > 3 && i % 2 === 0) tone(ARP[(i + 5) % 16] * 2, .08, 'square', .015, 0, next);
      }
      next += 60 / (fast ? 172 : 126) / 4;
    }
  }
})();
