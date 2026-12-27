'use strict';
const Sfx = (() => {
  let ctx, master, cutGain, muted = false;
  try { muted = localStorage.getItem('parcelUnbox.mute') === '1'; } catch (e) {}
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
    // 테이프 찢는 소리: 루프 노이즈를 긋는 속도에 맞춰 키운다
    const src = ctx.createBufferSource(); src.buffer = noise(1); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .8;
    cutGain = ctx.createGain(); cutGain.gain.value = 0;
    src.connect(f); f.connect(cutGain); cutGain.connect(master); src.start();
  }
  function noise(sec) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .3 ? 1 : .4);
    return b;
  }
  function tone(freq, dur, type, vol, delay, to) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
  }
  return {
    init,
    cut(level) { if (ctx) cutGain.gain.setTargetAtTime(Math.min(.7, level), ctx.currentTime, .02); },
    success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .4, i * .07)); },
    scratch() { tone(180, .12, 'sawtooth', .3, 0, 90); },
    smash() {
      if (!ctx) return;
      for (let i = 0; i < 14; i++) tone(1500 + Math.random() * 3500, .08 + Math.random() * .3, 'square', .08, Math.random() * .18);
      tone(120, .35, 'sawtooth', .5, 0, 40);
    },
    timeout() { tone(440, .5, 'square', .3, 0, 110); },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : .5;
      try { localStorage.setItem('parcelUnbox.mute', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    get muted() { return muted; }
  };
})();
