'use strict';
/* Web Audio 합성 효과음. 외부 파일 없음. */
const Sound = (() => {
  let ctx = null, muted = false;
  try { muted = localStorage.getItem('rlk_muted') === '1'; } catch (e) {}

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(freq, dur, type = 'square', vol = 0.12, delay = 0, slideTo = 0) {
    if (muted || !ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const melody = [392, 440, 392, 523, 440, 392, 440, 330, 392, 392];
  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('rlk_muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    chant(i, dur) { tone(melody[i % melody.length], Math.min(dur * 0.85, 0.3), 'triangle', 0.2); },
    step() { tone(130, 0.05, 'sine', 0.1, 0, 70); },
    creak() { tone(220, 0.18, 'sawtooth', 0.07, 0, 330); },
    look() { tone(880, 0.09, 'square', 0.12); tone(1175, 0.16, 'square', 0.1, 0.09); },
    shave() { [988, 1319, 1760].forEach((f, i) => tone(f, 0.08, 'square', 0.08, i * 0.05)); },
    caught() { tone(300, 0.6, 'sawtooth', 0.2, 0, 55); tone(150, 0.6, 'square', 0.12, 0.05, 40); },
    clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.1, i * 0.09)); }
  };
})();
