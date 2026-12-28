/* 효과음: 전부 Web Audio로 즉석 합성 */
(function () {
  'use strict';
  const PG = (window.PG = window.PG || {});
  let ac, master, noise, muted = false;
  const loops = {};
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      ac = new A(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.85;
      const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; master.connect(cp); cp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  const now = () => ac.currentTime;
  function env(t, a, peak, dur) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(master); return g; }
  function tone(type, f0, f1, dur, vol, at, a) {
    if (!ac) return; const t = now() + (at || 0), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9);
    o.connect(env(t, a || 0.006, vol, dur)); o.start(t); o.stop(t + dur + 0.03);
  }
  function hiss(freq, q, dur, vol, at, type) {
    if (!ac) return; const t = now() + (at || 0), s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); f.connect(env(t, 0.008, vol, dur)); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  }
  function loop(name, build) {
    if (!ac) return null; if (loops[name]) return loops[name];
    const g = ac.createGain(); g.gain.value = 0; g.connect(master); return (loops[name] = Object.assign({ g }, build(g)));
  }
  const water = () => loop('water', (g) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; s.connect(f); f.connect(g); s.start(); return { f }; });
  const dryer = () => loop('dryer', (g) => {
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; s.connect(f); f.connect(g); s.start();
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 170; const og = ac.createGain(); og.gain.value = 0.16; const lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 700; o.connect(lf); lf.connect(og); og.connect(g); o.start(); return { f, o };
  });
  const S = {
    init,
    get muted() { return muted; },
    setMuted(m) { muted = m; if (ac) { master.gain.cancelScheduledValues(0); master.gain.value = m ? 0 : 0.85; } },
    level() { return master ? master.gain.value : null; },
    state() { return ac ? ac.state : 'none'; },
    suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    resume() { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    water(v, hot) { if (!ac || (!v && !loops.water)) return; const l = water(); l.g.gain.setTargetAtTime(v * 0.2, now(), 0.06); l.f.frequency.setTargetAtTime(1000 + (hot || 0) * 1300, now(), 0.1); },
    dryer(v, heat) { if (!ac || (!v && !loops.dryer)) return; const l = dryer(); l.g.gain.setTargetAtTime(v * 0.2, now(), 0.07); l.o.frequency.setTargetAtTime(165 + (heat || 0) * 95, now(), 0.12); },
    hush() { S.water(0); S.dryer(0); },
    brush(speed) { hiss(2400 + Math.random() * 900, 0.9, 0.13, 0.1 + Math.min(0.14, speed * 0.00012)); hiss(5200, 1.5, 0.07, 0.05); },
    knot() { tone('triangle', 300, 760, 0.13, 0.34); tone('sine', 760, 1180, 0.12, 0.2, 0.07); hiss(3000, 1, 0.08, 0.14); },
    yelp() { tone('sawtooth', 900, 1500, 0.09, 0.13); tone('triangle', 1500, 620, 0.24, 0.3, 0.07); },
    whine() { tone('triangle', 780, 540, 0.42, 0.16, 0, 0.08); },
    bark() { for (const t of [0, 0.19]) { tone('sawtooth', 420, 190, 0.12, 0.2, t); hiss(900, 1.2, 0.1, 0.2, t); } },
    bubble() { const f = 420 + Math.random() * 900; tone('sine', f, f * 1.9, 0.07, 0.12); },
    clip(good) { hiss(4200, 2, 0.035, 0.5); tone('square', 1900, 900, 0.03, 0.14); hiss(2600, 2, 0.05, 0.4, 0.05); if (good) { tone('sine', 1318, 1318, 0.28, 0.2, 0.08); tone('sine', 1976, 1976, 0.34, 0.14, 0.15); } },
    munch() { for (let i = 0; i < 4; i++) hiss(1300 + (i % 2) * 500, 1.4, 0.06, 0.34, i * 0.11); },
    hot() { hiss(6000, 0.6, 0.3, 0.2); },
    splash() { hiss(900, 0.5, 0.5, 0.34); },
    step() { [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.2, 0.2, i * 0.08)); },
    ui() { tone('triangle', 620, 740, 0.06, 0.13); },
    warn() { tone('square', 660, 660, 0.05, 0.07); },
    star(i) { tone('triangle', [784, 988, 1318][i], [784, 988, 1318][i], 0.4, 0.26); tone('sine', [1568, 1976, 2637][i], [1568, 1976, 2637][i], 0.3, 0.1); },
    fanfare() { [[523, 0], [523, 0.13], [523, 0.26], [698, 0.39], [880, 0.62], [784, 0.8], [1047, 0.97]].forEach(([f, t], i) => { const d = i === 6 ? 0.8 : 0.24; tone('sawtooth', f, f, d, 0.09, t, 0.015); tone('triangle', f, f, d, 0.2, t, 0.015); tone('triangle', f * 0.75, f * 0.75, d, 0.1, t, 0.015); }); },
    fail() { [392, 370, 349, 262].forEach((f, i) => tone('triangle', f, i === 3 ? f * 0.84 : f, i === 3 ? 0.7 : 0.2, 0.24, i * 0.21)); },
  };
  PG.sound = S;
})();
