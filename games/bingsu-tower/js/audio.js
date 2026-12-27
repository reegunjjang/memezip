'use strict';
/* 소리는 전부 그 자리에서 합성한다 */
const Snd = {
  ac: null, muted: false, timer: 0,
  wake() {
    if (!this.ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = this.ac = new A();
      this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; const cp = ac.createDynamicsCompressor(); this.out.connect(cp); cp.connect(ac.destination);
      const n = ac.sampleRate * 2, b = this.noise = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const loop = (f, q, type) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), am = ac.createGain(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(am); am.connect(g); g.connect(this.out); s.start(); return { fl, am, g }; };
      const lfo = (f, d, p) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = d; o.connect(g); g.connect(p); o.start(); return o; };
      this.grind = loop(2600, 0.8, 'bandpass'); lfo(23, 0.45, this.grind.am.gain); this.hum = ac.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 82; const hg = ac.createGain(), hl = ac.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 420; hg.gain.value = 0.35; this.hum.connect(hl); hl.connect(hg); hg.connect(this.grind.g); this.hum.start();
      this.cic = loop(5200, 9, 'bandpass'); lfo(31, 0.6, this.cic.am.gain); lfo(0.21, 0.5, this.cic.am.gain);
      this.drip = loop(900, 3, 'bandpass'); lfo(9, 260, this.drip.fl.frequency); this.rum = loop(90, 0.7, 'lowpass'); lfo(13, 0.4, this.rum.am.gain);
    }
    if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
  },
  set(n, v) { if (this.ac && this[n].v !== v) { this[n].v = v; this[n].g.gain.setTargetAtTime(v, this.ac.currentTime, 0.05); } },
  hush() { for (const n of ['grind', 'cic', 'drip', 'rum']) this.set(n, 0); },
  mute(m) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ac.currentTime, 0.02); },
  tone(f, f2, len, vol, type, at) { const ac = this.ac; if (!ac || this.muted) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.03); },
  hiss(fr, q, len, vol, at, fr2) { const ac = this.ac; if (!ac || this.muted) return; const t = at || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(fr, t); if (fr2) f.frequency.exponentialRampToValueAtTime(fr2, t + len); f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + len + 0.03); },
  bell(t, v) { for (const [m, k] of [[1, 1], [2.76, 0.45], [5.4, 0.2]]) this.tone(1180 * m, 1180 * m, 0.7 / m + 0.1, v * k, 'sine', t); },
  play(k, a) {
    if (!this.ac || this.muted) return; const t = this.ac.currentTime + 0.001;
    switch (k) {
      case 'pick': this.tone(520, 700, 0.07, 0.16, 'triangle'); this.tone(1500, 1500, 0.03, 0.05, 'square'); break;
      case 'release': this.hiss(1200, 1, 0.12, 0.14, 0, 500); break;
      case 'land': this.tone(210, 95, 0.13, 0.5, 'sine'); this.hiss(1500, 0.8, 0.08, 0.3); break;
      case 'perfect': { const n = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, a - 1)], f = 659 * Math.pow(2, n / 12); this.tone(190, 80, 0.12, 0.5, 'sine'); this.tone(f, f, 0.16, 0.24, 'triangle'); this.tone(f * 2, f * 2, 0.28, 0.12, 'sine', t + 0.05); break; }
      case 'miss': this.tone(900, 180, 0.3, 0.2, 'sine'); this.hiss(500, 0.8, 0.2, 0.4, t + 0.34); this.tone(130, 60, 0.16, 0.5, 'sine', t + 0.34); break;
      case 'topple': for (let i = 0; i < 6; i++) { this.tone(260 - i * 26, 80, 0.12, 0.35, 'triangle', t + i * 0.075); this.hiss(900 + i * 200, 0.9, 0.1, 0.3, t + i * 0.075); } this.tone(330, 110, 0.55, 0.16, 'sawtooth', t + 0.4); break;
      case 'milk': this.tone(780, 1170, 0.14, 0.18, 'sine'); this.tone(1170, 1560, 0.16, 0.14, 'sine', t + 0.09); break;
      case 'tamp': this.hiss(1900, 0.7, 0.13, 0.5); this.hiss(1500, 0.7, 0.13, 0.4, t + 0.13); break;
      case 'crank': this.hiss(2300, 1, 0.16, 0.5, 0, 3200); this.tone(120, 90, 0.08, 0.25, 'square'); break;
      case 'scoop': this.hiss(1700, 1.2, 0.12, 0.3, 0, 3000); break;
      case 'dump': this.hiss(1300, 0.6, 0.4, 0.5, 0, 260); break;
      case 'freeze': this.tone(420, 260, 0.08, 0.3, 'square'); this.hiss(4200, 1.5, 0.35, 0.2, t + 0.05, 2200); break;
      case 'bell': this.bell(t, 0.3); break;
      case 'pay': this.tone(1318, 1318, 0.08, 0.12, 'square', t + 0.4); this.tone(1760, 1760, 0.2, 0.11, 'square', t + 0.47); break;
      case 'S': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.2, 0.17, 'triangle', t + 0.42 + i * 0.06)); break;
      case 'refuse': this.tone(230, 150, 0.2, 0.25, 'sawtooth'); this.tone(180, 100, 0.3, 0.25, 'sawtooth', t + 0.17); break;
      case 'angry': this.tone(300, 190, 0.14, 0.25, 'sawtooth'); this.tone(230, 120, 0.28, 0.25, 'sawtooth', t + 0.14); break;
      case 'come': this.tone(988, 988, 0.12, 0.1, 'sine'); this.tone(1318, 1318, 0.22, 0.1, 'sine', t + 0.09); break;
      case 'no': this.tone(240, 200, 0.09, 0.2, 'square'); break;
      case 'warn': for (let i = 0; i < 3; i++) this.tone(740, 560, 0.17, 0.2, 'square', t + i * 0.22); break;
      case 'off': this.tone(240, 38, 0.8, 0.35, 'sawtooth'); break;
      case 'melting': this.tone(1200, 700, 0.12, 0.18, 'sine'); this.tone(900, 500, 0.16, 0.18, 'sine', t + 0.13); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.28, 0.2, 'triangle', t + i * 0.1)); this.bell(t + 0.55, 0.2); break;
      case 'lose': [440, 392, 330, 262].forEach((f, i) => this.tone(f, f * 0.98, 0.3, 0.2, 'triangle', t + i * 0.17)); break;
      case 'star': this.tone(1046, 1568, 0.2, 0.2, 'triangle'); this.tone(170, 80, 0.12, 0.4, 'sine'); break;
      case 'tap': this.tone(620, 440, 0.05, 0.16, 'triangle'); break;
    }
  },
  /* 튕기는 줄 소리로 만든 느긋한 여름 반주 (자작) */
  music(on) {
    clearInterval(this.timer); this.timer = 0; if (!on || !this.ac) return; let step = 0, next = this.ac.currentTime + 0.1; const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const ch = [[60, 64, 67, 69], [57, 60, 64, 67], [62, 65, 69, 72], [59, 62, 65, 67], [60, 64, 67, 71], [64, 67, 71, 74], [57, 60, 65, 69], [59, 62, 67, 71]], bass = [36, 33, 38, 43, 36, 40, 41, 43], hit = [1, 0, 0, 1, 0, 0, 1, 0], mel = [76, 0, 0, 79, 0, 76, 74, 0, 72, 0, 0, 69, 0, 72, 0, 0, 74, 0, 77, 0, 76, 74, 0, 72, 71, 0, 74, 0, 0, 0, 67, 0, 76, 0, 0, 79, 0, 83, 81, 0, 79, 0, 0, 76, 0, 74, 0, 0, 72, 0, 77, 0, 81, 0, 79, 77, 74, 0, 71, 0, 0, 0, 0, 0];
    this.timer = setInterval(() => { const ac = this.ac; if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; } const e = 60 / 104 / 2; while (next < ac.currentTime + 0.35) { const i = step % 64, b = i >> 3, q = i % 8, t = next + (q % 2 ? e * 0.12 : 0);
      if (q === 0 || q === 5) this.tone(hz(bass[b] + (q ? 7 : 0)), hz(bass[b] + (q ? 7 : 0)), 0.32, 0.15, 'triangle', t); if (hit[q]) ch[b].forEach((m, j) => this.tone(hz(m), hz(m), 0.17, 0.034, 'triangle', t + j * 0.011)); if (q % 2) this.hiss(7000, 1, 0.035, 0.035, t);
      if (mel[i] && (step >> 6) % 3 !== 2) this.tone(hz(mel[i]), hz(mel[i]), 0.26, 0.05, 'sine', t); step++; next += e; } }, 120);
  }
};
