'use strict';
const Sound = (() => {
  let ac, src, gain, filt, muted = false;
  try { muted = localStorage.getItem('tps-mute') === '1'; } catch (e) {}
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin(i / 130));
      src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      filt = ac.createBiquadFilter(); filt.type = 'bandpass'; filt.Q.value = 1.4;
      gain = ac.createGain(); gain.gain.value = 0;
      src.connect(filt).connect(gain).connect(ac.destination); src.start();
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function squish(flow, pressure) {
    if (!ac) return;
    gain.gain.setTargetAtTime(muted || flow <= 0 ? 0 : Math.min(0.28, 0.05 + flow * 0.3), ac.currentTime, 0.03);
    filt.frequency.setTargetAtTime(350 + pressure * 1500, ac.currentTime, 0.05);
  }
  function tone(f0, f1, dur, type, vol, delay = 0) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  return {
    init, squish,
    pop() { tone(420, 90, 0.18, 'square', 0.2); },
    burst() { tone(220, 40, 0.5, 'sawtooth', 0.35); tone(900, 60, 0.3, 'square', 0.2); },
    good() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.22, i * 0.09)); },
    bad() { tone(300, 140, 0.35, 'triangle', 0.25); },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('tps-mute', muted ? '1' : '0'); } catch (e) {}
      if (muted && gain) gain.gain.value = 0;
      return muted;
    }
  };
})();
