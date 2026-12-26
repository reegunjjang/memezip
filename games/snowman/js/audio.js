/* 모든 소리는 Web Audio 로 즉석에서 합성한다. 음원 파일 없음. */
(function () {
  'use strict';
  const SM = window.SM; let ac, out, noise, muted = false, box = null;
  const boot = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (ac.state === 'suspended') ac.resume(); return true;
  };
  const env = (t, a, peak, d) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; };
  const hiss = (t, f, q, peak, d, type) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, 0.004, peak, d)); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05); };
  const tone = (t, f0, f1, peak, d, type, a) => { const o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.7); o.connect(env(t, a || 0.003, peak, d)); o.start(t); o.stop(t + d + 0.06); };
  const chime = (t, f, p) => { tone(t, f, f, p, 1.1); tone(t, f * 2, f * 2, p * 0.35, 0.6); tone(t, f * 5.4, f * 5.4, p * 0.12, 0.12); };
  const wrap = (fn) => (...a) => { if (!muted && boot()) fn(ac.currentTime + 0.005, ...a); };
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  let n = 0;

  /* 고요한 밤(1818, 공유 저작물). [음, 박] */
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46 };
  const TUNE = 'G4 3 A4 1 G4 2 E4 6 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 B4 6 C5 4 C5 2 G4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 F5 3 D5 1 B4 2 C5 6 E5 6 C5 2 G4 2 E4 2 G4 3 F4 1 D4 2 C4 12'.split(' ');
  const CH = { C: [130.81, 196, 261.63], F: [174.61, 220, 261.63], G: [98, 196, 246.94] }, BARS = 'CCCCGGCCFFCCFFCCGGCCCGCC';
  const E8 = 0.31;
  const music = {
    on: false,
    toggle() { music.on ? music.stop() : music.start(); return music.on; },
    start() { if (!boot()) return; music.on = true; const g = ac.createGain(); g.gain.value = 0.55; g.connect(out); const ev = []; let t = 0; for (let i = 0; i < TUNE.length; i += 2) { ev.push([t, N[TUNE[i]] * 2, 0.13]); t += +TUNE[i + 1]; } BARS.split('').forEach((c, b) => [0, 1, 2, 1, 2, 1].forEach((k, i) => ev.push([b * 6 + i, CH[c][k] * 2, i ? 0.035 : 0.06]))); ev.sort((a, b) => a[0] - b[0]);
      box = { g, ev, i: 0, t0: ac.currentTime + 0.1, len: 24 * 6 + 6 }; box.id = setInterval(music.tick, 120); music.tick(); },
    tick() { if (!box) return; while (true) { if (box.i >= box.ev.length) { box.i = 0; box.t0 += box.len * E8; } const e = box.ev[box.i], t = box.t0 + e[0] * E8; if (t > ac.currentTime + 0.4) break; box.i++; if (t < ac.currentTime - 0.1) continue; [[1, 1, 1.5], [3.01, 0.16, 0.4], [6.2, 0.05, 0.12]].forEach((h) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = e[1] * h[0]; q.gain.setValueAtTime(0.0001, t); q.gain.linearRampToValueAtTime(e[2] * h[1], t + 0.004); q.gain.exponentialRampToValueAtTime(0.0001, t + h[2]); o.connect(q); q.connect(box.g); o.start(t); o.stop(t + h[2] + 0.05); }); } },
    stop() { music.on = false; if (!box) return; clearInterval(box.id); const b = box; box = null; b.g.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => b.g.disconnect(), 900); }
  };

  SM.sound = {
    boot, music,
    get muted() { return muted; },
    mute(v) { muted = v; if (ac) out.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.03); },
    get state() { return ac ? ac.state : 'none'; },
    /* 뽀드득: 짧은 눈 알갱이 소리를 촘촘히 겹친다 */
    crunch: wrap((t, size) => { for (let i = 0; i < 4; i++) hiss(t + i * 0.017 + Math.random() * 0.012, 2300 - size * 11 + Math.random() * 900, 1.6, 0.1 + Math.random() * 0.07, 0.035); hiss(t, 420, 0.8, 0.09, 0.07); }),
    thump: wrap((t, size) => { tone(t, 150 - size * 0.4, 48, 0.55, 0.26); hiss(t, 700, 0.6, 0.34, 0.15, 'lowpass'); for (let i = 0; i < 5; i++) hiss(t + 0.05 + i * 0.03, 2600, 1.4, 0.06, 0.04); }),
    stick: wrap((t) => { const f = 560 + (n++ % 4) * 70; tone(t, f, f * 0.52, 0.3, 0.09, 'triangle'); hiss(t, 3000, 1, 0.12, 0.03); }),
    lift: wrap((t) => { tone(t, 340, 560, 0.14, 0.08); hiss(t, 3600, 1, 0.05, 0.03); }),
    puff: wrap((t) => { hiss(t, 900, 0.5, 0.2, 0.17, 'lowpass'); tone(t, 420, 170, 0.12, 0.13); }),
    tick: wrap((t) => { tone(t, 900, 700, 0.07, 0.04, 'triangle'); }),
    ding: wrap((t, i) => chime(t, PENTA[(i || 0) % 8], 0.13)),
    scene: wrap((t) => [0, 2, 4, 7].forEach((i, k) => chime(t + k * 0.09, PENTA[i], 0.08))),
    shutter: wrap((t) => { hiss(t, 4200, 2, 0.28, 0.03); hiss(t + 0.09, 2600, 2, 0.24, 0.04); [3, 5, 7].forEach((i, k) => chime(t + 0.22 + k * 0.1, PENTA[i], 0.09)); }),
    bell: wrap((t) => { chime(t, 2093, 0.05); chime(t + 0.07, 2637, 0.04); }),
    ho: wrap((t) => { for (let i = 0; i < 3; i++) { tone(t + i * 0.23, 215 - i * 12, 140, 0.26, 0.15, 'triangle', 0.02); hiss(t + i * 0.23, 620, 2, 0.08, 0.1); } }),
    yelp: wrap((t) => { tone(t, 480, 980, 0.13, 0.12, 'triangle'); tone(t + 0.12, 980, 330, 0.12, 0.34, 'triangle'); }),
    knock: wrap((t) => { tone(t, 230, 120, 0.4, 0.07, 'triangle'); hiss(t, 900, 1, 0.14, 0.03); }),
    sneeze: wrap((t) => { tone(t, 300, 470, 0.08, 0.2, 'triangle', 0.08); hiss(t + 0.2, 2300, 0.6, 0.4, 0.24); tone(t + 0.2, 520, 200, 0.18, 0.16, 'triangle'); }),
    yawn: wrap((t) => { tone(t, 300, 170, 0.12, 0.8, 'triangle', 0.25); }),
    chirp: wrap((t) => { for (let i = 0; i < 3; i++) tone(t + i * 0.1, 2300, 3100, 0.05, 0.06); }),
    sleigh: wrap((t) => { for (let i = 0; i < 9; i++) { chime(t + i * 0.16, 2093, 0.028); chime(t + i * 0.16 + 0.04, 2637, 0.022); } })
  };
})();
