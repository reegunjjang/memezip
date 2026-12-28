/* 모든 효과음은 Web Audio로 즉석 합성합니다. 음원 파일 없음. */
(function () {
  'use strict';
  let ac = null, master = null, noiseBuf = null, muted = false, pourNode = null;

  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(function () {}); return ac; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ac = new C(); } catch (e) { return null; }
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  function ready() { return ac && !muted && ac.state === 'running'; }

  function tone(f, t0, dur, vol, type, f2) {
    const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t0, dur, vol, type, f, f2, q) {
    const t = ac.currentTime + t0, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    b.type = type; b.Q.value = q || 1;
    b.frequency.setValueAtTime(f, t);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.6, dur + 0.05);
  }

  const FX = {
    tap: function () { tone(520, 0, 0.05, 0.12, 'triangle'); },
    drawer: function () { noise(0, 0.2, 0.3, 'bandpass', 380, 900, 1.6); tone(130, 0.17, 0.12, 0.35, 'triangle', 80); noise(0.17, 0.04, 0.2, 'lowpass', 1200); },
    shut: function () { noise(0, 0.12, 0.2, 'bandpass', 800, 350, 1.6); tone(110, 0.1, 0.12, 0.4, 'triangle', 70); },
    herb: function () { noise(0, 0.035, 0.16, 'bandpass', 1800 + Math.random() * 1800, 0, 3); },
    click: function () { tone(1900, 0, 0.03, 0.14, 'square'); tone(2600, 0.045, 0.05, 0.1, 'sine'); },
    level: function () { tone(1320, 0, 0.3, 0.14); tone(1980, 0.02, 0.24, 0.07); },
    into: function () { for (let i = 0; i < 6; i++) noise(i * 0.035, 0.05, 0.18, 'bandpass', 900 + Math.random() * 900, 0, 2); tone(180, 0.2, 0.18, 0.25, 'sine', 120); },
    wrong: function () { tone(220, 0, 0.14, 0.2, 'square', 180); tone(165, 0.13, 0.2, 0.2, 'square', 120); },
    bubble: function (h) { const f = 180 + Math.random() * 220 + (h || 0) * 160; tone(f, 0, 0.08, 0.1 + (h || 0) * 0.1, 'sine', f * 1.9); },
    crackle: function () { noise(0, 0.018, 0.12, 'highpass', 2600); },
    lid: function () { tone(740, 0, 0.12, 0.16, 'triangle', 640); tone(1130, 0.01, 0.16, 0.08); noise(0.02, 0.4, 0.12, 'highpass', 3200, 5200); },
    overflow: function () { noise(0, 0.9, 0.34, 'highpass', 2200, 6000); for (let i = 0; i < 7; i++) tone(260 + Math.random() * 300, i * 0.05, 0.09, 0.12, 'sine', 700); },
    gust: function () { noise(0, 1.1, 0.28, 'bandpass', 300, 900, 2.4); },
    phase: function () { tone(660, 0, 0.18, 0.16, 'triangle'); tone(880, 0.12, 0.26, 0.16, 'triangle'); },
    fold: function () { noise(0, 0.07, 0.3, 'highpass', 2600, 5200); noise(0.06, 0.05, 0.24, 'bandpass', 1900, 0, 2); },
    spill: function () { noise(0, 0.09, 0.14, 'bandpass', 900, 500, 1); },
    chime: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.09, 0.55, 0.15); tone(f * 2.01, i * 0.09, 0.3, 0.04); }); },
    star: function (i) { tone(880 * Math.pow(1.19, i || 0), 0, 0.4, 0.18, 'triangle'); },
    leave: function () { tone(392, 0, 0.2, 0.2, 'triangle'); tone(330, 0.18, 0.2, 0.2, 'triangle'); tone(262, 0.36, 0.4, 0.2, 'triangle'); }
  };

  function pour(on) {
    if (!on || !ready()) {
      if (pourNode) {
        const p = pourNode; pourNode = null;
        try { p.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.03); p.s.stop(ac.currentTime + 0.2); } catch (e) {}
      }
      return;
    }
    if (pourNode) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    b.type = 'bandpass'; b.frequency.value = 1100; b.Q.value = 1.4;
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.13, ac.currentTime, 0.04);
    s.connect(b); b.connect(g); g.connect(master); s.start();
    pourNode = { s: s, g: g };
  }

  window.HCAudio = {
    unlock: boot,
    play: function (n, a) { if (ready() && FX[n]) FX[n](a); },
    pour: pour,
    setMuted: function (m) {
      muted = !!m;
      if (muted) pour(false);
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ac.currentTime, 0.01);
    },
    info: function () { return { muted: muted, state: ac ? ac.state : 'none', gain: master ? master.gain.value : null }; }
  };
})();
