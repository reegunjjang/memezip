/* Web Audio 합성음. 음원 파일 없음. */
(function (root) {
  'use strict';
  const NS = root.NS; let ac = null, out = null, mus = null, muted = false, timer = 0, step = 0, next = 0, on = false;
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const C = root.AudioContext || root.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .8;
    const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; mus.connect(lp); lp.connect(out);
  }
  function tone(f, d, o) {
    o = o || {}; const t = ac.currentTime + (o.at || 0), g = ac.createGain(), s = ac.createOscillator();
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    const v = o.v || .2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .005)); if (o.hold) g.gain.setValueAtTime(v, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(g); g.connect(o.dest || out); s.start(t); s.stop(t + d + .02);
  }
  function noise(d, o) {
    o = o || {}; const t = ac.currentTime + (o.at || 0), n = Math.ceil(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 900, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(o.v || .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(o.dest || out); s.start(t);
  }
  const FX = {
    beep: () => tone(1980, .09, { type: 'square', v: .11, hold: 1 }),
    flip: () => noise(.07, { type: 'highpass', f: 1800, v: .12 }),
    door: () => { tone(784, .5, { v: .2 }); tone(622, .75, { at: .24, v: .2 }); },
    pay: () => { tone(1175, .08, { type: 'triangle', v: .2 }); tone(1568, .22, { type: 'triangle', at: .07, v: .22 }); noise(.05, { type: 'highpass', f: 4000, v: .07, at: .06 }); },
    good: () => { tone(880, .1, { type: 'triangle', v: .18 }); tone(1320, .16, { type: 'triangle', at: .07, v: .18 }); },
    bad: () => { tone(196, .16, { type: 'sawtooth', v: .15 }); tone(147, .28, { type: 'sawtooth', at: .13, v: .15 }); },
    deny: () => tone(240, .09, { type: 'square', v: .07 }),
    tap: () => tone(520, .05, { type: 'triangle', v: .16, to: 380 }),
    bag: () => { noise(.14, { type: 'bandpass', f: 2600, v: .25 }); noise(.1, { type: 'bandpass', f: 3400, v: .2, at: .1 }); },
    ding: () => { tone(2093, .7, { v: .2 }); tone(4186, .35, { v: .06 }); tone(2093, .7, { at: .2, v: .14 }); },
    oven: () => { tone(110, .45, { type: 'sawtooth', v: .06, hold: 1 }); tone(1400, .05, { type: 'square', v: .07 }); },
    boom: () => { noise(.7, { f: 1200, to: 60, v: .8 }); tone(90, .5, { to: 32, v: .5 }); },
    box: () => { tone(130, .14, { to: 70, v: .4 }); noise(.08, { f: 700, v: .25 }); },
    stamp: () => { tone(180, .08, { to: 90, v: .35 }); noise(.05, { f: 2000, v: .18 }); },
    trash: () => { noise(.18, { type: 'bandpass', f: 1300, to: 500, v: .3 }); tone(660, .1, { type: 'triangle', at: .1, v: .14 }); },
    tug: () => tone(300 + Math.random() * 120, .06, { type: 'triangle', v: .2, to: 500 }),
    warn: () => { for (let i = 0; i < 3; i++) { tone(740, .11, { type: 'square', at: i * .24, v: .08 }); tone(554, .11, { type: 'square', at: i * .24 + .12, v: .08 }); } },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .35, { type: 'triangle', at: i * .11, v: .2 })),
    lose: () => [392, 349, 311, 233].forEach((f, i) => tone(f, .4, { type: 'triangle', at: i * .2, v: .2 })),
    print: () => { for (let i = 0; i < 9; i++) noise(.045, { type: 'bandpass', f: 2300, v: .13, at: i * .075 }); },
    star: () => tone(1568, .3, { type: 'triangle', v: .2 })
  };
  /* 새벽 매장 방송: 느린 네 마디 */
  const CH = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2], [164.8, 196, 246.9, 293.7]];
  const MEL = [659, 0, 587, 523, 0, 440, 0, 0, 523, 0, 587, 0, 440, 0, 392, 0, 494, 0, 587, 659, 0, 587, 0, 0, 494, 0, 440, 0, 392, 0, 0, 0];
  function tick() {
    if (!on || !ac || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .4) {
      const at = next - ac.currentTime, c = CH[(step >> 3) & 3];
      if (step % 8 === 0) c.forEach((f, i) => tone(f, 2.3, { at: at + i * .02, v: .07, a: .05, type: 'triangle', dest: mus }));
      if (step % 4 === 0) tone(c[0] / 2, .5, { at, v: .22, dest: mus });
      if (step % 4 === 2) noise(.05, { at, type: 'highpass', f: 5000, v: .06, dest: mus });
      const m = MEL[step % 32]; if (m) tone(m, .5, { at, v: .09, dest: mus, a: .01 });
      step++; next += step % 2 ? .33 : .27;
    }
  }
  NS.Snd = {
    boot, play(n) { if (!ac || muted || !FX[n]) return; try { FX[n](); } catch (e) { /* 오디오 장치가 없으면 조용히 진행 */ } },
    mute(v) { muted = v; if (ac) out.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); },
    music(v) { on = v; clearInterval(timer); if (v) timer = setInterval(tick, 120); }
  };
})(window);
