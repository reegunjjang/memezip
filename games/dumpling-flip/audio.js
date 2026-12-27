'use strict';
/* Web Audio 합성 효과음. 파일 없음. */
const Sound = (() => {
  let ac, master, sizzle, noise;
  let muted = false;
  try { muted = localStorage.getItem('dumplingFlip.muted') === '1'; } catch (e) {}
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .02 ? 1 : .25);
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, dur, type = 'sine', vol = .25, delay = 0, to) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(dur, vol, freq) {
    if (!ac || muted) return;
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
  }
  return {
    init,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('dumplingFlip.muted', muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.value = muted ? 0 : .5;
      return muted;
    },
    sizzle(on) {
      if (sizzle) { sizzle.stop(); sizzle = null; }
      if (!on || !ac) return;
      sizzle = ac.createBufferSource(); sizzle.buffer = noise; sizzle.loop = true;
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'highpass'; f.frequency.value = 3500; g.gain.value = .12;
      sizzle.connect(f); f.connect(g); g.connect(master); sizzle.start();
    },
    beat(n) { tone(n % 4 ? 180 : 130, .07, 'triangle', n % 4 ? .07 : .14, 0, 70); },
    ready() { tone(988, .09, 'sine', .1); },
    perfect(combo) {
      const f = 523 * Math.pow(2, Math.min(combo, 16) / 16);
      hiss(.22, .5, 2500); tone(f, .14, 'square', .1); tone(f * 1.5, .2, 'sine', .22, .06);
    },
    good() { hiss(.18, .4, 2200); tone(440, .14, 'triangle', .22); },
    early() { tone(200, .2, 'square', .14, 0, 140); },
    burn() { hiss(.45, .5, 900); tone(240, .5, 'sawtooth', .18, 0, 60); },
    serve() { [659, 784, 1047].forEach((f, i) => tone(f, .14, 'sine', .18, .08 + i * .07)); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, .25, 'triangle', .22, i * .18)); }
  };
})();
