/* 모든 소리는 Web Audio로 그 자리에서 만듭니다. */
'use strict';
const Sound = (() => {
  let ac, out, noise, boil, siz, muted = false, nextBub = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8;
    const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return g; };
    boil = loop('lowpass', 420, 0.8); siz = loop('highpass', 3800, 0.4);
  }
  const on = () => ac && !muted && ac.state === 'running';
  function tone(f, dur, o) {
    if (!on()) return; o = o || {}; const t = ac.currentTime + (o.at || 0), s = ac.createOscillator(), g = ac.createGain();
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.v || 0.2, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.03);
  }
  function burst(f, dur, o) {
    if (!on()) return; o = o || {}; const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + dur); b.Q.value = o.q || 1;
    g.gain.setValueAtTime(o.v || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  const S = {
    init, get muted() { return muted; },
    mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.02); },
    suspend() { if (ac && ac.state === 'running') ac.suspend(); }, resume() { if (ac && ac.state === 'suspended') ac.resume(); },
    /* 보글보글: 온도가 높을수록 잦고 높은 거품 */
    ambience(T, dip, live) {
      if (!ac) return; const k = live ? clamp((T - 118) / 55, 0, 1.2) : 0, t = ac.currentTime;
      boil.gain.setTargetAtTime(0.05 * k, t, 0.15); siz.gain.setTargetAtTime(dip ? 0.085 : 0, t, 0.05);
      if (live && k > 0 && t > nextBub) { nextBub = t + (0.05 + Math.random() * 0.2) / (0.4 + k); const f = 170 + Math.random() * 260 + k * 120; tone(f, 0.07, { to: f * 1.9, v: 0.035 + Math.random() * 0.035 }); }
    },
    click() { tone(620, 0.05, { type: 'triangle', v: 0.12 }); },
    stick(n) { burst(900, 0.05, { v: 0.25, q: 2 }); tone(260 + n * 62, 0.1, { to: 180 + n * 60, v: 0.22 }); },
    pop() { tone(420, 0.09, { to: 150, v: 0.18 }); },
    nope() { tone(170, 0.12, { type: 'square', v: 0.07 }); tone(140, 0.16, { type: 'square', v: 0.07, at: 0.1 }); },
    dip() { burst(2600, 0.35, { to: 900, v: 0.3, q: 0.7 }); },
    lift() { burst(1200, 0.16, { to: 3200, v: 0.14 }); },
    ice() { burst(5200, 0.4, { type: 'highpass', v: 0.16 }); [0.06, 0.16, 0.31].forEach((a, i) => { burst(4200 + i * 900, 0.035, { at: a, v: 0.4, q: 5 }); tone(2300 + i * 500, 0.09, { at: a, v: 0.06 }); }); },
    ready() { tone(1568, 0.16, { v: 0.1 }); tone(2093, 0.24, { v: 0.1, at: 0.07 }); },
    /* 바사삭: 짧은 파열음 여러 겹 */
    crunch() { for (let i = 0; i < 9; i++) burst(2400 + Math.random() * 4200, 0.022 + Math.random() * 0.03, { at: i * 0.026 + Math.random() * 0.014 + (i > 4 ? 0.09 : 0), v: 0.55 - i * 0.035, q: 1.6 }); burst(700, 0.06, { v: 0.35 }); },
    munch() { burst(1500, 0.07, { v: 0.25 }); burst(1300, 0.07, { v: 0.2, at: 0.11 }); },
    clonk() { tone(190, 0.18, { type: 'square', v: 0.13, to: 80 }); burst(3000, 0.03, { v: 0.6, q: 3 }); tone(1800, 0.3, { at: 0.1, to: 1200, v: 0.07 }); },
    drip() { [0, 0.12, 0.26].forEach(a => tone(700, 0.12, { at: a, to: 260, v: 0.13 })); },
    burnt() { burst(500, 0.5, { v: 0.25, q: 0.6 }); tone(150, 0.3, { type: 'sawtooth', to: 90, v: 0.07 }); },
    coin(c) { const f = 1046 * Math.pow(1.0595, Math.min(c, 7) * 2); tone(f, 0.08, { type: 'triangle', v: 0.13, at: 0.16 }); tone(f * 1.5, 0.28, { type: 'triangle', v: 0.13, at: 0.23 }); },
    door() { tone(1318, 0.35, { v: 0.06 }); tone(1046, 0.4, { v: 0.06, at: 0.12 }); },
    angry() { tone(330, 0.16, { type: 'sawtooth', v: 0.08 }); tone(233, 0.3, { type: 'sawtooth', v: 0.08, at: 0.15 }); },
    fire(u) { burst(u ? 400 : 1200, 0.3, { to: u ? 1500 : 300, v: 0.26, q: 0.6 }); },
    wind() { burst(400, 1.6, { to: 1300, v: 0.24, q: 2.4 }); }, surge() { [0, 0.22, 0.44].forEach(a => tone(880, 0.12, { type: 'square', v: 0.06, at: a })); },
    boss() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'square', v: 0.06, at: i * 0.1 })); },
    star(i) { tone([784, 988, 1318][i], 0.4, { type: 'triangle', v: 0.2 }); burst(5000, 0.05, { v: 0.3 }); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, { type: 'triangle', v: 0.13, at: i * 0.11 })); }, lose() { [392, 349, 311, 233].forEach((f, i) => tone(f, 0.34, { type: 'triangle', v: 0.13, at: i * 0.17 })); },
    stamp() { tone(110, 0.2, { to: 50, v: 0.5 }); burst(600, 0.09, { v: 0.5 }); }
  };
  return S;
})();
