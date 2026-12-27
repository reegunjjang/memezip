'use strict';
// 달그락 효과음: 파일 없이 Web Audio로 합성
const Sound = (() => {
  let ac = null, muted = false;
  try { muted = localStorage.getItem('gonggi.muted') === '1'; } catch (e) {}
  function ctx() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!ac) ac = new C();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, at, dur, vol, type) {
    const c = ctx(); if (!c || muted) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.7, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
  }
  const clack = (at, f) => { tone(f, at, 0.05, 0.22, 'square'); tone(f * 1.9, at, 0.03, 0.1); };
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('gonggi.muted', muted ? '1' : '0'); } catch (e) {} return muted; },
    unlock: ctx,
    toss() { tone(330, 0, 0.14, 0.15, 'sine'); tone(520, 0.05, 0.12, 0.1, 'sine'); },
    pick(n) { clack(0, 1100 + n * 170); clack(0.045, 1500 + n * 120); },
    catch() { clack(0, 800); clack(0.03, 1250); clack(0.075, 950); },
    fail() { tone(220, 0, 0.25, 0.2, 'sawtooth'); tone(140, 0.16, 0.35, 0.2, 'sawtooth'); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2, 0.18)); }
  };
})();
