'use strict';
/* 녹음 파일 없이 Web Audio로만 만드는 카페 소리 */
const Snd = (() => {
  let ac, out, bus, noise, muted = false, timer = null, at = 0, beat = 0, hot = false;
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K(); out = ac.createGain(); out.gain.value = muted ? 0 : .6; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .5; bus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f, len, { d = 0, t = ac.currentTime + d, w = 'sine', v = .15, to, a = .005, dst = out } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(dst); o.start(t); o.stop(t + len + .03);
  }
  function air(len, { d = 0, t = ac.currentTime + d, k = 'bandpass', f = 2000, to, q = 1, v = .2, a = .005, dst = out } = {}) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = k; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b).connect(g).connect(dst); s.start(t, Math.random() * .6); s.stop(t + len + .03);
  }
  const run = (ns, gap, len, o) => ns.forEach((n, i) => tone(n, len, { ...o, d: i * gap }));
  const fx = {
    ui: () => tone(720, .06, { w: 'triangle', v: .12 }), sel: () => tone(540, .04, { w: 'triangle', v: .08 }),
    ice: () => { for (let i = 0; i < 4; i++) { const p = 2300 + Math.random() * 1900; tone(p, .07, { d: i * .035, v: .1 }); tone(p * 1.51, .04, { d: i * .035, v: .05 }); } },
    water: () => { air(.42, { f: 700, to: 2100, q: 4, v: .4 }); tone(260, .36, { to: 620, v: .06 }); }, milk: () => { air(.4, { f: 480, to: 1300, q: 4, v: .4 }); tone(200, .34, { to: 470, v: .08 }); },
    smooth: () => { air(.5, { f: 340, to: 800, q: 3, v: .5 }); tone(140, .4, { to: 260, v: .12 }); }, steamin: () => { air(.4, { f: 900, to: 1800, q: 3, v: .35 }); },
    shot: () => { tone(420, .16, { to: 180, v: .2 }); air(.18, { f: 1100, q: 3, v: .25 }); },
    press: () => { air(.9, { f: 3600, to: 1500, q: .8, v: .13, a: .1 }); tone(98, .8, { w: 'sawtooth', v: .035 }); }, hiss: () => air(1.6, { k: 'highpass', f: 3800, v: .14, a: .2 }), whirr: () => { tone(150, 1.7, { w: 'sawtooth', to: 260, v: .05, a: .15 }); air(1.6, { f: 1300, q: .7, v: .16, a: .1 }); }, lever: () => { air(.05, { f: 1700, v: .4 }); tone(170, .08, { v: .25 }); },
    ding: () => run([1319, 1760], .07, .22, { v: .09 }), grind: () => { for (let i = 0; i < 9; i++) air(.16, { d: i * .16, f: 800 + (i % 3) * 260, q: 1.4, v: .28 }); }, filled: () => run([523, 784], .07, .14, { w: 'triangle', v: .13 }),
    plate: () => { tone(1850, .09, { v: .13 }); tone(2480, .12, { d: .02, v: .07 }); }, cream: () => air(.16, { f: 500, to: 260, q: 2, v: .5 }), trash: () => { air(.13, { f: 420, v: .5 }); tone(120, .12, { v: .3 }); }, dump: () => { air(.3, { f: 1100, to: 300, v: .35 }); },
    bad: () => run([311, 233], .1, .18, { w: 'sawtooth', v: .06 }), no: () => tone(165, .13, { w: 'square', v: .06 }), wrong: () => run([294, 277, 220], .09, .16, { w: 'square', v: .06 }),
    serve: () => run([784, 1047], .06, .14, { w: 'triangle', v: .15 }), full: () => run([784, 988, 1319], .06, .16, { w: 'triangle', v: .15 }),
    call: () => { for (let i = 0; i < 3; i++) { tone(92, .19, { d: i * .27, w: 'square', v: .1 }); air(.19, { d: i * .27, f: 240, q: 2, v: .4 }); } }, deaf: () => run([440, 370], .14, .2, { w: 'triangle', v: .1 }),
    pay: () => { run([1047, 1319, 1568, 2093], .05, .2, { v: .1 }); air(.05, { f: 6000, v: .12 }); }, in: () => run([988, 784], .11, .3, { v: .06 }), miss: () => run([392, 330, 262, 196], .12, .24, { w: 'triangle', v: .15 }),
    boost: () => { tone(110, .7, { w: 'sawtooth', to: 880, v: .09 }); run([523, 659, 784, 1047, 1319], .06, .2, { d: .1, w: 'square', v: .05 }); }, calm: () => tone(660, .4, { to: 220, v: .1 }),
    star: () => run([1319, 1976], .07, .4, { v: .13 }), win: () => run([523, 659, 784, 659, 784, 1047], .11, .3, { w: 'triangle', v: .15 }), lose: () => run([392, 349, 311, 262], .2, .4, { w: 'triangle', v: .14 }), stamp: () => { tone(110, .16, { to: 50, v: .5 }); air(.08, { f: 700, v: .5 }); },
  };
  /* 아침 카페 보사노바: ii–V–I 진행 네 마디, 폭주하면 빨라진다 */
  const CH = [[146.8, [349.2, 440, 523.3]], [98, [349.2, 440, 493.9]], [130.8, [329.6, 392, 493.9]], [110, [329.6, 392, 523.3]]], TUNE = [0, 0, 880, 0, 784, 0, 698.5, 0, 0, 659.3, 0, 587.3, 0, 0, 0, 0, 0, 0, 784, 0, 659.3, 0, 587.3, 0, 523.3, 0, 0, 0, 659.3, 0, 0, 0];
  function tick() {
    if (ac.state !== 'running') return; if (at < ac.currentTime) at = ac.currentTime + .05;
    while (at < ac.currentTime + .3) {
      const s = beat % 16, bar = (beat >> 4) % 4, [b, ch] = CH[bar], o = { t: at, dst: bus };
      if (s === 0 || s === 8) tone(b, .3, { ...o, w: 'triangle', v: .24 }); if (s === 6 || s === 14) tone(b * 1.5, .22, { ...o, w: 'triangle', v: .16 });
      if ([0, 3, 6, 10, 12].includes(s)) ch.forEach(f => tone(f, .16, { ...o, v: .045 })); if (s % 2 === 0) air(.03, { ...o, k: 'highpass', f: 7500, v: s % 4 ? .04 : .07 }); if ([0, 3, 6, 10, 13].includes(s)) tone(1700, .025, { ...o, w: 'square', v: .025 });
      const n = TUNE[beat % 32]; if (n && (beat >> 6) % 2) tone(n, .2, { ...o, w: 'triangle', v: .07 }); beat++; at += hot ? .082 : .115;
    }
  }
  return {
    boot, play(n) { if (ac && !muted && fx[n]) fx[n](); }, get muted() { return muted; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : .6; }, hot(v) { hot = v; },
    music(on) { if (timer) clearInterval(timer); timer = null; if (on && ac) timer = setInterval(tick, 100); },
  };
})();
