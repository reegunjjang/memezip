'use strict';
/* 치이익, 종소리, 음악까지 전부 Web Audio로 합성합니다. */
(function () {
  let c, out, siz, nb, muted = false, timer = 0, next = 0, step = 0, play = false, bells = false; const last = {};
  const S = BP.audio = {
    start() {
      if (c) { if (c.state === 'suspended' && !document.hidden) c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      c = new C(); out = c.createGain(); out.gain.value = muted ? 0 : .55; const k = c.createDynamicsCompressor(); out.connect(k); k.connect(c.destination); if (c.state === 'suspended') c.resume();
      nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (.6 + (Math.random() > .997 ? 1.6 : 0));
      const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .7; siz = c.createGain(); siz.gain.value = 0; s.connect(f); f.connect(siz); siz.connect(out); s.start(); if (play) S.music(true, bells);
    },
    get level() { return out ? out.gain.value : 0; }, get state() { return c ? c.state : 'none'; },
    mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .55, c.currentTime, .012); },
    hide(h) { if (c) h ? c.suspend() : c.resume(); },
    /* 굽는 틀 수에 따라 커지는 치이익 */
    sizzle(n) { if (siz) siz.gain.setTargetAtTime(n ? .035 + Math.min(n, 8) * .014 : 0, c.currentTime, .12); },
    music(on, b) { play = on; bells = b; if (on && c && !timer) { next = c.currentTime + .1; timer = setInterval(sched, 80); } if (!on) { clearInterval(timer); timer = 0; } }
  };
  const ok = (k, gap) => { if (!c || muted || c.state !== 'running') return false; const t = performance.now(); if (t - (last[k] || -1e9) < gap) return false; last[k] = t; return true; };
  function tone(f, d, type, v, to, at) { const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
  function noise(d, v, hz, type, at) { const t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; f.type = type || 'bandpass'; f.frequency.value = hz; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .02); }
  const bell = (f, v, at) => { tone(f, .9, 'sine', v, 0, at); tone(f * 2.76, .45, 'sine', v * .35, 0, at); tone(f * 5.4, .2, 'sine', v * .16, 0, at); }, T = x => c.currentTime + x;
  S.pour = () => { if (ok('pour', 40)) { tone(230, .16, 'sine', .2, 460); noise(.22, .16, 3600); } };
  S.fill = () => { if (ok('fill', 40)) tone(320, .1, 'sine', .28, 130); };
  S.lid = () => { if (ok('lid', 40)) { tone(190, .09, 'square', .09, 90); tone(1450, .1, 'triangle', .07); noise(.4, .3, 5600); } };
  S.flip = z => { if (ok('flip', 40)) { noise(.13, .16, 1300); tone(260, .1, 'square', .09, 120, T(.12)); tone(1700, .12, 'triangle', .08, 0, T(.12)); noise(.6, .34, 5600, 'bandpass', T(.14)); if (z < 3) tone(1320, .18, 'sine', .1, 0, T(.2)); } };
  S.take = p => { if (ok('take', 40)) { tone(420, .09, 'sine', .22, 840); if (p) { tone(1175, .1, 'triangle', .13, 0, T(.07)); tone(1568, .2, 'triangle', .13, 0, T(.14)); } } };
  S.put = () => { if (ok('put', 30)) { noise(.07, .2, 2400); tone(600, .06, 'sine', .12, 760); } };
  S.come = () => { if (ok('come', 300)) { bell(1318, .12); bell(1047, .12, T(.17)); } };
  S.sale = n => { if (ok('sale', 60)) { const b = 1 + Math.min(n, 8) * .03; [784, 988, 1319].forEach((f, i) => tone(f * b, .13, 'square', .05, 0, T(i * .06))); bell(2093 * b, .1, T(.2)); noise(.06, .12, 7000, 'highpass', T(.2)); } };
  S.no = () => { if (ok('no', 120)) { tone(220, .11, 'square', .07); tone(185, .16, 'square', .07, 0, T(.12)); } };
  S.wait = () => { if (ok('wait', 80)) tone(150, .06, 'square', .06); };
  S.leave = () => { if (ok('leave', 150)) [392, 330, 262].forEach((f, i) => tone(f, .17, 'triangle', .15, f * .94, T(i * .13))); };
  S.burn = () => { if (ok('burn', 100)) { noise(.8, .4, 2600); tone(180, .4, 'sawtooth', .07, 60); } };
  S.warn = () => { if (ok('warn', 160)) { tone(1568, .06, 'square', .04); tone(1568, .06, 'square', .04, 0, T(.1)); } };
  S.star = i => { if (ok('star' + i, 60)) bell([1047, 1319, 1568][i], .18); };
  S.end = w => { if (ok('end', 300)) (w ? [523, 659, 784, 1047, 1319] : [440, 392, 349, 330]).forEach((f, i) => tone(f, .24, 'triangle', .16, 0, T(i * .13))); };
  S.tap = () => { if (ok('tap', 40)) tone(660, .05, 'sine', .12, 880); };
  /* 겨울밤 오르골 왈츠 (직접 지은 가락) */
  const MEL = [76, 0, 79, 83, 0, 81, 79, 0, 76, 74, 0, 0, 72, 0, 76, 81, 0, 79, 76, 0, 72, 74, 0, 0, 77, 0, 81, 84, 0, 83, 81, 0, 77, 76, 0, 79, 74, 0, 77, 76, 74, 71, 72, 0, 0, 0, 67, 71], BAS = [48, 43, 45, 45, 41, 48, 43, 48], hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function sched() { if (!c || c.state !== 'running') return; if (next < c.currentTime) next = c.currentTime + .03; while (next < c.currentTime + .2) { const i = step++ % 48, b = BAS[Math.floor(i / 6)]; if (!muted) { if (MEL[i]) { tone(hz(MEL[i]), .5, 'sine', .055, 0, next); tone(hz(MEL[i]) * 3, .16, 'sine', .012, 0, next); } if (i % 6 === 0) tone(hz(b), .5, 'triangle', .07, 0, next); else if (i % 2 === 0) { tone(hz(b + 16), .2, 'triangle', .025, 0, next); tone(hz(b + 19), .2, 'triangle', .025, 0, next); } if (bells && i % 2 === 0) noise(.05, .035, 8500, 'highpass', next); } next += bells ? .165 : .19; } }
})();
