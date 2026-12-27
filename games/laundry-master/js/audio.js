// 소리는 전부 Web Audio로 만든다: 스팀 치익, 솔질 쓱싹, 세탁기 웅웅, 가게 라디오 멜로디.
const Sound = (() => {
  let ac = null, out, noise, muted = false, brush, glide, hum, humOsc, tune = null;
  const loops = () => {
    const mk = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { g, b }; };
    brush = mk('bandpass', 1500, 0.9); glide = mk('highpass', 5200, 0.5); hum = mk('lowpass', 220, 1.2);
    humOsc = ac.createOscillator(); const hg = ac.createGain(); humOsc.type = 'triangle'; humOsc.frequency.value = 58; hg.gain.value = 0; humOsc.connect(hg); hg.connect(out); humOsc.start(); hum.o = hg;
  };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.85; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loops();
  }
  function note(f, t, len, type, vol, to) {
    const at = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.03);
  }
  function puff(t, len, f1, f2, vol, type = 'bandpass', q = 0.7, rise = 0.01) {
    const at = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f1, at); b.frequency.exponentialRampToValueAtTime(f2, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random()); s.stop(at + len + 0.03);
  }
  const FX = {
    steam() { puff(0, 0.13, 9000, 7000, 0.55, 'highpass'); puff(0.1, 1.25, 7600, 3000, 0.6, 'bandpass', 0.5, 0.05); puff(0.12, 0.9, 3200, 1500, 0.25, 'bandpass', 0.6, 0.06); note(95, 0, 0.14, 'sine', 0.25, 60); },
    tap() { note(660, 0, 0.05, 'triangle', 0.13); },
    paper() { puff(0, 0.09, 3400, 5200, 0.3); puff(0.06, 0.08, 4600, 2600, 0.2); },
    pump() { puff(0, 0.1, 900, 2400, 0.35, 'bandpass', 2); note(260, 0, 0.09, 'sine', 0.2, 520); },
    bell() { [0, 0.14].forEach((t) => { note(1760, t, 0.6, 'sine', 0.12); note(3520, t, 0.3, 'sine', 0.05); note(4690, t, 0.16, 'sine', 0.03); }); },
    door() { note(150, 0, 0.13, 'square', 0.12, 80); puff(0, 0.1, 700, 400, 0.4); puff(0.14, 0.7, 500, 1100, 0.22, 'bandpass', 0.8, 0.2); },
    ding() { [1047, 1319, 1568, 2093].forEach((f, i) => note(f, i * 0.09, 0.32, 'sine', 0.13)); },
    clean() { note(1200, 0, 0.09, 'sine', 0.16, 2300); note(1800, 0.08, 0.2, 'sine', 0.13, 2700); },
    spread() { note(330, 0, 0.28, 'sawtooth', 0.09, 140); puff(0, 0.24, 600, 260, 0.5, 'lowpass'); },
    pleat() { note(880, 0, 0.1, 'triangle', 0.16); note(1320, 0.07, 0.22, 'triangle', 0.16); },
    fuzz() { puff(0, 0.16, 2600, 1800, 0.3, 'bandpass', 3); },
    burn() { puff(0, 0.9, 5200, 900, 0.8, 'bandpass', 0.6); puff(0, 0.7, 420, 160, 0.9, 'lowpass'); note(740, 0, 0.13, 'square', 0.09); note(740, 0.2, 0.13, 'square', 0.09); },
    warn() { note(1480, 0, 0.06, 'square', 0.06); },
    no() { note(190, 0, 0.09, 'square', 0.08); note(150, 0.1, 0.13, 'square', 0.08); },
    cash(k) { const m = 1 + Math.min(k, 8) * 0.035; note(1175 * m, 0, 0.07, 'square', 0.07); note(1568 * m, 0.07, 0.28, 'square', 0.07); puff(0, 0.05, 6000, 8000, 0.3, 'highpass'); },
    shut() { note(294, 0, 0.2, 'sawtooth', 0.09, 196); note(220, 0.18, 0.32, 'sawtooth', 0.09, 110); },
    stamp() { note(120, 0, 0.18, 'sine', 0.55, 50); puff(0, 0.07, 1800, 900, 0.5); },
    star(i) { note([784, 988, 1319][i], 0, 0.4, 'triangle', 0.2); note([1568, 1976, 2637][i], 0, 0.3, 'sine', 0.08); },
    win() { [587, 740, 880, 1175, 880, 1175, 1480].forEach((f, i) => { note(f, i * 0.12, 0.26, 'triangle', 0.16); note(f / 2, i * 0.12, 0.24, 'sine', 0.12); }); },
    lose() { [440, 415, 370, 294].forEach((f, i) => note(f, i * 0.23, 0.36, 'triangle', 0.18)); },
  };
  // 자작 3박자 가게 라디오 가락. 0은 쉼표
  const LEAD = [74, 0, 78, 81, 0, 78, 79, 0, 76, 74, 0, 0, 73, 0, 76, 79, 0, 76, 78, 0, 74, 69, 0, 0, 71, 0, 74, 79, 0, 83, 81, 0, 78, 74, 0, 78, 76, 0, 74, 73, 0, 76, 74, 0, 0, 0, 0, 0];
  const BASS = [50, 43, 45, 50, 43, 50, 45, 50], hz = (m) => 440 * 2 ** ((m - 69) / 12);
  setInterval(() => {
    if (!tune || !ac || muted || ac.state !== 'running') { if (tune && ac) tune.at = Math.max(tune.at, ac.currentTime); return; }
    const beat = 60 / tune.bpm / 2;
    while (tune.at < ac.currentTime + 0.2) {
      const i = tune.i % 48, t = Math.max(0, tune.at - ac.currentTime), b = BASS[Math.floor(i / 6)];
      if (i % 6 === 0) note(hz(b), t, beat * 1.9, 'triangle', 0.1);
      if (i % 6 === 2 || i % 6 === 4) { note(hz(b + 16), t, 0.09, 'triangle', 0.035); note(hz(b + 19), t, 0.09, 'triangle', 0.035); }
      if (LEAD[i]) note(hz(LEAD[i]), t, beat * 1.7, 'sine', 0.06);
      tune.i++; tune.at += beat;
    }
  }, 70);
  const set = (p, v, k = 0.04) => p.setTargetAtTime(v, ac.currentTime, k);
  return {
    init, get muted() { return muted; }, get ready() { return !!ac; },
    mute(v) { muted = v; if (ac) set(out.gain, v ? 0 : 0.85, 0.02); },
    play(n, a) { if (ac && !muted && FX[n]) FX[n](a); },
    music(bpm) { tune = bpm && ac ? { bpm, at: ac.currentTime + 0.08, i: tune ? tune.i : 0 } : null; },
    // 매 프레임 상태에 맞춰 이어지는 소리: 솔질 세기, 다리미 접촉, 과열, 돌아가는 세탁기 수
    flow(scrub, iron, heat, washers) {
      if (!ac) return; set(brush.g.gain, scrub * 0.5, 0.03); if (scrub > 0.02) set(brush.b.frequency, 1100 + scrub * 1500, 0.03);
      set(glide.g.gain, iron ? 0.05 + heat * 0.14 : 0, 0.06); set(hum.g.gain, washers ? 0.1 + washers * 0.05 : 0, 0.25); set(hum.o.gain, washers ? 0.05 : 0, 0.25);
    },
  };
})();
