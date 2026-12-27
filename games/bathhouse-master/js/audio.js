'use strict';
/* 소리는 전부 즉석에서 만든다. 파일 없음 */
const Snd = {
  ac: null, muted: false, water: null, timer: 0, step: 0, next: 0, tune: false,
  wake() {
    if (!this.ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = this.ac = new A();
      this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; const cp = ac.createDynamicsCompressor(); this.out.connect(cp); cp.connect(ac.destination);
      /* 욕탕 울림 */
      this.echo = ac.createDelay(0.5); this.echo.delayTime.value = 0.13; const fb = ac.createGain(); fb.gain.value = 0.32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; const wet = ac.createGain(); wet.gain.value = 0.3; this.echo.connect(lp); lp.connect(fb); fb.connect(this.echo); lp.connect(wet); wet.connect(this.out);
      const n = ac.sampleRate * 2, b = this.noise = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(); src.buffer = b; src.loop = true; const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = 0.6; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 7; lg.gain.value = 260; lfo.connect(lg); lg.connect(f1.frequency); lfo.start(); this.water = ac.createGain(); this.water.gain.value = 0; src.connect(f1); f1.connect(this.water); this.water.connect(this.out); src.start();
    }
    if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
  },
  mute(m) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ac.currentTime, 0.02); },
  flow(v) { if (this.water) this.water.gain.setTargetAtTime(v, this.ac.currentTime, 0.06); },
  tone(f, f2, len, vol, type, at, wet) { const ac = this.ac; if (!ac || this.muted) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); if (wet) g.connect(this.echo); o.start(t); o.stop(t + len + 0.03); },
  hiss(fr, q, len, vol, at, fr2, wet) { const ac = this.ac; if (!ac || this.muted) return; const t = at || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(fr, t); if (fr2) f.frequency.exponentialRampToValueAtTime(fr2, t + len); f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(this.out); if (wet) g.connect(this.echo); s.start(t, Math.random()); s.stop(t + len + 0.03); },
  bagaji() { this.tone(430, 210, 0.16, 0.5, 'sine', 0, 1); this.tone(1150, 620, 0.05, 0.16, 'triangle', 0, 1); this.hiss(1800, 1.2, 0.05, 0.3, 0, 0, 1); },
  play(k) {
    if (!this.ac || this.muted) return; const t = this.ac.currentTime;
    switch (k) {
      case 'bagaji': this.bagaji(); break;
      case 'splash': this.hiss(700, 0.7, 0.4, 0.42, 0, 2400, 1); this.tone(260, 90, 0.18, 0.2, 'sine', 0, 1); break;
      case 'serve': this.tone(720, 900, 0.07, 0.2, 'triangle'); this.tone(330, 250, 0.07, 0.25, 'sine', 0, 1); break;
      case 'coin': this.tone(1318, 1318, 0.09, 0.13, 'square'); this.tone(1760, 1760, 0.2, 0.11, 'square', t + 0.07); break;
      case 'wrong': this.tone(190, 130, 0.2, 0.22, 'sawtooth'); break;
      case 'empty': this.tone(300, 280, 0.06, 0.2, 'square'); this.tone(300, 280, 0.06, 0.2, 'square', t + 0.09); break;
      case 'fill': this.tone(500, 260, 0.08, 0.22, 'triangle'); this.hiss(3200, 2, 0.16, 0.12); break;
      case 'filled': this.tone(660, 660, 0.07, 0.16, 'triangle'); this.tone(990, 990, 0.12, 0.16, 'triangle', t + 0.07); break;
      case 'rub': this.hiss(2600, 1.6, 0.09, 0.2, 0, 3600); break;
      case 'mopped': this.tone(1200, 1900, 0.12, 0.13, 'sine', 0, 1); this.tone(1900, 2600, 0.12, 0.1, 'sine', t + 0.08, 1); break;
      case 'slip': this.tone(1500, 260, 0.34, 0.2, 'sine'); this.tone(120, 50, 0.22, 0.6, 'sine', t + 0.32); this.hiss(500, 0.8, 0.25, 0.4, t + 0.32); break;
      case 'angry': this.tone(260, 180, 0.13, 0.25, 'sawtooth'); this.tone(200, 120, 0.24, 0.25, 'sawtooth', t + 0.13); break;
      case 'scrub0': this.hiss(1500, 1.4, 0.15, 0.75, 0, 2700); break;
      case 'scrub1': this.hiss(2700, 1.4, 0.15, 0.75, 0, 1500); break;
      case 'ding': this.tone(1567, 1567, 0.1, 0.1, 'triangle'); break;
      case 'air': this.hiss(500, 0.7, 0.1, 0.16); break;
      case 'news': this.tone(784, 784, 0.16, 0.18, 'sine', 0, 1); this.tone(1046, 1046, 0.16, 0.18, 'sine', t + 0.15, 1); this.tone(1318, 1318, 0.3, 0.18, 'sine', t + 0.3, 1); break;
      case 'bang': this.tone(170, 90, 0.2, 0.6, 'square'); this.tone(870, 640, 0.3, 0.14, 'triangle', 0, 1); break;
      case 'off': this.tone(220, 45, 0.8, 0.3, 'sawtooth'); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.24, 0.2, 'triangle', t + i * 0.1, 1)); break;
      case 'lose': [440, 392, 330, 262].forEach((f, i) => this.tone(f, f * 0.98, 0.3, 0.2, 'triangle', t + i * 0.17, 1)); break;
      case 'star': this.tone(1046, 1568, 0.22, 0.2, 'triangle', 0, 1); this.bagaji(); break;
      case 'tap': this.tone(520, 380, 0.05, 0.16, 'triangle'); break;
    }
  },
  /* 뽕짝풍 자작 반주 */
  music(on) {
    this.tune = on; clearInterval(this.timer); this.timer = 0; if (!on || !this.ac) return; this.next = this.ac.currentTime + 0.1; this.step = 0;
    const bass = [45, 52, 45, 52, 50, 57, 50, 57, 52, 47, 52, 47, 45, 52, 45, 52], ch = [[57, 60, 64], [57, 60, 64], [57, 62, 65], [57, 62, 65], [56, 59, 64], [56, 59, 64], [57, 60, 64], [57, 60, 64]];
    const mel = [69, 0, 72, 74, 76, 0, 74, 72, 74, 0, 77, 0, 76, 74, 72, 0, 71, 0, 72, 74, 76, 0, 71, 68, 69, 0, 72, 71, 69, 0, 0, 0], hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const tick = () => { const ac = this.ac; if (!ac || ac.state !== 'running') { this.next = ac.currentTime + 0.1; return; } const e = 60 / 116 / 2; while (this.next < ac.currentTime + 0.35) { const i = this.step % 32, t = this.next, loud = Math.floor(this.step / 32) % 3 !== 2;
      if (i % 2 === 0) this.tone(hz(bass[i / 2]), hz(bass[i / 2]), 0.2, 0.17, 'triangle', t); else ch[i >> 2].forEach(m => this.tone(hz(m), hz(m), 0.07, 0.028, 'square', t));
      if (mel[i] && loud) this.tone(hz(mel[i]), hz(mel[i]) * 1.004, 0.22, 0.04, 'sawtooth', t, 1); this.step++; this.next += e; } };
    this.timer = setInterval(tick, 120);
  }
};
