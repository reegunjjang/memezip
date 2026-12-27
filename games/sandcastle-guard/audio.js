'use strict';
const Sound = (() => {
  let ac, noise, muted = false;
  try { muted = localStorage.getItem('sandcastle-mute') === '1'; } catch (e) {}
  function ready() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    if (!ac) {
      ac = new C();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function env(node, vol, attack, dur) {
    const g = ac.createGain(), t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g); g.connect(ac.destination);
  }
  function hiss(type, from, to, vol, attack, dur) {
    if (muted || !ready()) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime;
    s.buffer = noise; f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(f); env(f, vol, attack, dur);
    s.start(t); s.stop(t + dur);
  }
  function tone(freq, dur, vol, type, delay = 0) {
    if (muted || !ready()) return;
    setTimeout(() => {
      if (muted) return;
      const o = ac.createOscillator();
      o.type = type; o.frequency.value = freq; env(o, vol, 0.01, dur);
      o.start(); o.stop(ac.currentTime + dur);
    }, delay);
  }
  return {
    unlock: ready,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('sandcastle-mute', muted ? '1' : '0'); } catch (e) {}
      if (ac) muted ? ac.suspend() : ac.resume();
      return muted;
    },
    sand() { hiss('bandpass', 2400, 1200, 0.18, 0.005, 0.09); },
    pat() { hiss('lowpass', 900, 200, 0.35, 0.005, 0.1); },
    floor() { tone(520, 0.12, 0.12, 'triangle'); tone(780, 0.16, 0.12, 'triangle', 70); },
    wave(p) { hiss('lowpass', 1800, 180, 0.25 + p / 250, 0.15, 1.3); },
    perfect() { [660, 880, 1320].forEach((f, i) => tone(f, 0.2, 0.12, 'sine', i * 80)); },
    crumble() { hiss('lowpass', 500, 60, 0.6, 0.02, 0.7); tone(110, 0.4, 0.2, 'sawtooth'); },
    alert() { tone(440, 0.09, 0.07, 'square'); tone(440, 0.09, 0.07, 'square', 140); }
  };
})();
