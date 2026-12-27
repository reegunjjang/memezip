// 효과음과 배경 뽕짝. 전부 Web Audio로 그 자리에서 만든다.
const Sound = (() => {
  let ac = null, master, sizz, sizzHi, noise, muted = false, music = null, bubbleAt = 0, level = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, freq, q) => {
      const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return g;
    };
    sizz = loop('bandpass', 2600, 0.5); sizzHi = loop('highpass', 6500, 0.4);
  }
  function tone(f, t = 0, len = 0.12, type = 'sine', vol = 0.2, to = 0) {
    if (!ac || muted) return;
    const at = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + len + 0.02);
  }
  function hiss(t, len, freq, vol, type = 'bandpass', q = 0.8) {
    if (!ac || muted) return;
    const at = ac.currentTime + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f); f.connect(g); g.connect(master); s.start(at, Math.random()); s.stop(at + len + 0.02);
  }
  const FX = {
    bell() { [0, 0.13].forEach((t) => { tone(2093, t, 0.5, 'sine', 0.13); tone(4186, t, 0.25, 'sine', 0.05); tone(5870, t, 0.12, 'sine', 0.03); }); },
    tap() { tone(520, 0, 0.05, 'triangle', 0.12); },
    squish() { hiss(0, 0.12, 700, 0.35); tone(210, 0, 0.1, 'sine', 0.18, 120); },
    drop() { hiss(0, 0.75, 3400, 0.5); hiss(0.02, 0.4, 7000, 0.25, 'highpass'); tone(170, 0, 0.14, 'sine', 0.25, 70); },
    lift() { hiss(0, 0.25, 4800, 0.2); tone(420, 0, 0.1, 'triangle', 0.12, 640); },
    ready() { tone(1319, 0, 0.12, 'triangle', 0.16); tone(1760, 0.09, 0.2, 'triangle', 0.16); },
    good() { [880, 1109, 1319].forEach((f, i) => tone(f, i * 0.05, 0.14, 'triangle', 0.13)); },
    late() { tone(330, 0, 0.18, 'square', 0.05, 240); },
    brush() { hiss(0, 0.16, 1300, 0.4); hiss(0.1, 0.16, 1700, 0.3); },
    plop() { tone(300, 0, 0.09, 'sine', 0.3, 620); },
    can() { tone(1900, 0, 0.05, 'square', 0.05); hiss(0.05, 0.28, 6000, 0.2, 'highpass'); },
    no() { tone(180, 0, 0.09, 'square', 0.07); tone(150, 0.09, 0.12, 'square', 0.07); },
    cash(c = 1) { const k = Math.min(c, 8); tone(988 * (1 + k * 0.03), 0, 0.08, 'square', 0.07); tone(1319 * (1 + k * 0.03), 0.07, 0.3, 'square', 0.07); hiss(0, 0.07, 5200, 0.25); },
    many() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.22, 'square', 0.07)); },
    trash() { hiss(0, 0.2, 420, 0.5); tone(120, 0, 0.18, 'sine', 0.3, 60); },
    angry() { tone(233, 0, 0.22, 'sawtooth', 0.09, 160); tone(220, 0.2, 0.3, 'sawtooth', 0.09, 110); },
    fire() { hiss(0, 1.1, 600, 0.9, 'lowpass'); tone(880, 0, 0.16, 'square', 0.08); tone(880, 0.25, 0.16, 'square', 0.08); },
    lid() { tone(260, 0, 0.16, 'square', 0.1, 190); hiss(0, 0.1, 2200, 0.3); },
    click() { tone(1400, 0, 0.025, 'square', 0.07); hiss(0.02, 0.12, 900, 0.2); },
    chat() { tone(1047, 0, 0.07, 'sine', 0.2); tone(1397, 0.08, 0.12, 'sine', 0.2); },
    whistle() { [0, 0.28].forEach((t) => { tone(2350, t, 0.2, 'square', 0.06, 2450); hiss(t, 0.2, 2500, 0.1, 'bandpass', 8); }); },
    crowd() { hiss(0, 1.9, 900, 0.8, 'bandpass', 0.5); hiss(0.1, 1.5, 1600, 0.4, 'bandpass', 0.6); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, 'sawtooth', 0.05)); },
    rumble() { hiss(0, 1.1, 180, 1.2, 'lowpass'); tone(65, 0, 0.9, 'sine', 0.35, 45); },
    beep() { [0, 0.18, 0.36].forEach((t) => tone(740, t, 0.09, 'square', 0.06)); },
    stamp() { tone(110, 0, 0.16, 'sine', 0.5, 55); hiss(0, 0.07, 1500, 0.4); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.11, 0.24, 'square', 0.07); tone(f / 2, i * 0.11, 0.24, 'triangle', 0.12); }); },
    lose() { [392, 370, 349, 294].forEach((f, i) => tone(f, i * 0.22, 0.34, 'triangle', 0.18)); },
  };
  // 자작 뽕짝: 쿵짝 베이스와 오음계 가락
  const LEAD = [69, 0, 72, 74, 76, 0, 74, 72, 69, 0, 67, 69, 72, 0, 0, 0, 74, 0, 76, 79, 81, 0, 79, 76, 74, 76, 74, 72, 69, 0, 0, 0,
    81, 0, 81, 79, 76, 0, 79, 81, 76, 0, 74, 72, 74, 0, 0, 0, 72, 74, 76, 74, 72, 0, 69, 67, 69, 0, 72, 0, 69, 0, 0, 0];
  const ROOT = [45, 45, 41, 43, 38, 45, 40, 45], hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function tick() {
    if (!music || !ac) return;
    const spb = 60 / music.bpm / 4 * 1;
    while (music.at < ac.currentTime + 0.18) {
      const i = music.i, t = Math.max(0, music.at - ac.currentTime), r = ROOT[Math.floor(i / 8) % 8];
      if (i % 4 === 0) tone(hz(r + (i % 8 ? 7 : 0)), t, 0.16, 'triangle', 0.13);
      if (i % 4 === 2) { tone(hz(r + 24), t, 0.06, 'square', 0.018); tone(hz(r + 31), t, 0.06, 'square', 0.018); hiss(t, 0.04, 7000, 0.05, 'highpass'); }
      const n = LEAD[i % 64]; if (n) tone(hz(n), t, spb * 1.7, 'square', 0.022);
      music.i++; music.at += spb;
    }
  }
  setInterval(tick, 60);
  return {
    init,
    get muted() { return muted; },
    mute(v) { muted = v; if (ac) master.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.02); },
    play(n, a) { if (ac && !muted && FX[n]) FX[n](a); },
    music(bpm) { if (!bpm) { music = null; return; } if (ac) music = { bpm, at: ac.currentTime + 0.05, i: 0 }; },
    // n: 솥 안의 닭 수, hot: 과열 정도 0~1
    sizzle(n, hot, now) {
      if (!ac) return;
      const want = Math.min(1, n * 0.24);
      if (Math.abs(want - level) > 0.01 || n) {
        level += (want - level) * 0.12;
        sizz.gain.setTargetAtTime(level * 0.17, ac.currentTime, 0.05);
        sizzHi.gain.setTargetAtTime(level * (0.04 + hot * 0.1), ac.currentTime, 0.05);
      }
      if (n && now > bubbleAt) { const f = 220 + Math.random() * 420; tone(f, 0, 0.05, 'sine', 0.05 + Math.random() * 0.05, f * 1.9); bubbleAt = now + 0.03 + Math.random() * 0.22 / n; }
    },
    quiet() { level = 0; if (ac) { sizz.gain.setTargetAtTime(0, ac.currentTime, 0.05); sizzHi.gain.setTargetAtTime(0, ac.currentTime, 0.05); } },
    suspend() { if (ac) ac.suspend().catch(() => {}); },
    resume() { if (ac) ac.resume().catch(() => {}); },
  };
})();
