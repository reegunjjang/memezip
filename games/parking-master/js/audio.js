/* Web Audio 합성음. 파일 없음 */
(function () {
  'use strict';
  const PM = window.PM; let ac, out, eng, engF, engG, rain, nbuf, mute = false;
  const S = PM.Snd = {
    init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      ac = new K(); out = ac.createGain(); out.gain.value = mute ? 0 : .8; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
      nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 42; const e2 = ac.createOscillator(); e2.type = 'square'; e2.frequency.value = 21; engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 160; engG = ac.createGain(); engG.gain.value = 0;
      eng.connect(engF); e2.connect(engF); engF.connect(engG); engG.connect(out); eng.start(); e2.start(); S.e2 = e2;
      const rs = ac.createBufferSource(); rs.buffer = nbuf; rs.loop = true; const rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = .4; rain = ac.createGain(); rain.gain.value = 0; rs.connect(rf); rf.connect(rain); rain.connect(out); rs.start();
    },
    mute(v) { mute = v; if (ac) out.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); },
    engine(v, gas, on) { if (!ac) return; const t = ac.currentTime, f = 40 + Math.abs(v) * 17 + (gas ? 12 : 0); eng.frequency.setTargetAtTime(f, t, .08); S.e2.frequency.setTargetAtTime(f / 2, t, .08); engF.frequency.setTargetAtTime(130 + Math.abs(v) * 70 + (gas ? 90 : 0), t, .08); engG.gain.setTargetAtTime(on ? .1 + (gas ? .05 : 0) : 0, t, .08); },
    rain(on) { if (ac) rain.gain.setTargetAtTime(on ? .05 : 0, ac.currentTime, .3); },
    hush() { S.engine(0, 0, false); S.rain(false); }
  };
  function tone(f, t, d, type, g, f2) { if (!ac || mute) return; const s = ac.currentTime + t, o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(g || .2, s + .008); a.gain.setValueAtTime(g || .2, s + d * .6); a.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(a); a.connect(out); o.start(s); o.stop(s + d + .03); }
  function hiss(t, d, f, q, g, f2) { if (!ac || mute) return; const s = ac.currentTime + t, b = ac.createBufferSource(), k = ac.createBiquadFilter(), a = ac.createGain(); b.buffer = nbuf; b.loop = true; k.type = 'bandpass'; k.frequency.setValueAtTime(f, s); if (f2) k.frequency.exponentialRampToValueAtTime(f2, s + d); k.Q.value = q; a.gain.setValueAtTime(g, s); a.gain.exponentialRampToValueAtTime(.0008, s + d); b.connect(k); k.connect(a); a.connect(out); b.start(s, Math.random() * .5); b.stop(s + d + .02); }
  Object.assign(S, {
    beep(n) { tone(n ? 1250 : 980, 0, .07, 'square', .045); },
    click() { tone(520, 0, .05, 'triangle', .16, 700); },
    gear() { hiss(0, .06, 900, 2, .3); tone(150, 0, .06, 'square', .08); },
    scrape(p) { hiss(0, .42, 2400, 3, .5 + p * .1, 700); hiss(.02, .3, 5200, 6, .3); tone(95, 0, .16, 'square', .3, 50); },
    bump() { tone(110, 0, .1, 'sine', .4, 60); hiss(0, .06, 500, 1, .25); },
    push() { hiss(0, .35, 300, 1, .3, 180); },
    horn(l, me) { const a = me ? 440 : 330; for (const f of [a, a * 1.26]) { tone(f, 0, l || .35, 'sawtooth', .09); tone(f, 0, l || .35, 'square', .04); } },
    toot() { for (const t of [0, .16]) { tone(620, t, .11, 'square', .07); tone(780, t, .11, 'square', .05); } },
    ding() { tone(1320, 0, .12, 'sine', .12); },
    win(n) { [523, 659, 784, 1047].slice(0, n + 1).forEach((f, i) => { tone(f, i * .1, .26, 'triangle', .2); tone(f * 2, i * .1, .14, 'sine', .06); }); hiss(n * .1 + .12, .1, 700, 1, .35); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * .17, .24, 'sawtooth', .1)); },
    stamp() { tone(80, 0, .14, 'sine', .6, 45); hiss(0, .05, 1200, 1, .4); }
  });
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
