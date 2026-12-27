'use strict';
/* 효과음과 배경음을 Web Audio로 직접 합성한다 */
const Snd = (() => {
  let ac, out, noise, muted = false, playing = false, next = 0, step = 0, loop, pourNode, tick = 0;
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const now = () => ac.currentTime;
  function tone(f, len, o = {}) {
    if (!ac || muted) return; const t = o.at || now() + (o.d || 0), n = ac.createOscillator(), g = ac.createGain();
    n.type = o.w || 'square'; n.frequency.setValueAtTime(f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .12, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    n.connect(g); g.connect(out); n.start(t); n.stop(t + len + .02);
  }
  function hiss(len, o = {}) {
    if (!ac || muted) return; const t = o.at || now() + (o.d || 0), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noise; n.loop = true; f.type = o.k || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(o.v || .15, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * .5); n.stop(t + len + .02);
  }
  const seq = (a, gap, len, o) => a.forEach((f, i) => f && tone(f, len, { ...o, d: i * gap }));
  const fx = {
    ui: () => tone(620, .06, { v: .08 }), tap: () => tone(420, .05, { v: .07, w: 'triangle' }),
    coin: () => seq([988, 1319], .06, .13, { v: .09 }), charge: () => seq([523, 659, 784, 1047], .05, .1, { v: .08 }),
    bell: () => seq([880, 698], .09, .16, { v: .06, w: 'triangle' }), door: () => seq([784, 1047], .1, .2, { v: .035, w: 'sine' }),
    nope: () => seq([190, 150], .08, .12, { v: .1, w: 'sawtooth' }), wipe: () => hiss(.12, { f: 3200, to: 1400, v: .2 }), clean: () => { hiss(.14, { f: 4500, v: .16 }); seq([1175, 1568], .06, .12, { v: .06, w: 'sine' }); },
    sizzle: () => hiss(.6, { f: 5200, v: .12, k: 'highpass' }), plop: () => tone(300, .12, { to: 120, w: 'sine', v: .25 }), ready: () => seq([1319, 1319], .11, .08, { v: .09 }), mix: () => { hiss(.07, { f: 900, v: .3 }); tone(240, .06, { to: 180, w: 'triangle' }); },
    drain: () => hiss(.4, { f: 1600, to: 500, v: .25 }), burnt: () => { hiss(.5, { f: 700, v: .3 }); tone(160, .4, { to: 70, w: 'sawtooth', v: .1 }); }, spill: () => { hiss(.35, { f: 900, to: 300, v: .4 }); tone(330, .3, { to: 90, w: 'sine', v: .2 }); },
    tray: () => { tone(1500, .05, { w: 'sine', v: .16 }); tone(2100, .08, { w: 'sine', v: .08, d: .03 }); }, trash: () => { hiss(.1, { f: 500, v: .4 }); tone(110, .1, { w: 'sine', v: .3 }); },
    slam: () => { hiss(.09, { f: 1800, v: .35 }); tone(130, .12, { to: 60, w: 'sine', v: .4 }); }, soothe: () => tone(520, .08, { to: 700, w: 'sine', v: .16 }), calm: () => seq([659, 784, 988, 1319], .07, .18, { v: .1, w: 'triangle' }),
    broken: () => { hiss(.5, { f: 2600, to: 400, v: .5 }); for (let i = 0; i < 6; i++) tone(700 + Math.random() * 1600, .05, { d: .04 + i * .05, v: .1 }); }, mad: () => seq([330, 294, 220], .11, .18, { v: .11, w: 'sawtooth' }),
    shoo: () => tone(700, .07, { to: 420, v: .1 }), hop: () => seq([420, 620, 420], .05, .06, { v: .08 }), lag: () => seq([740, 494, 370, 247], .12, .16, { v: .1 }), net: () => seq([523, 784, 1047, 1568], .06, .14, { v: .09 }),
    boss: () => seq([147, 0, 147, 175, 147], .13, .16, { v: .16, w: 'sawtooth' }), snore: () => hiss(.6, { f: 260, to: 140, v: .25, q: 3 }), type: () => hiss(.018, { f: 2600 + Math.random() * 1800, v: .035, q: 2 }),
    win: () => seq([523, 659, 784, 1047, 784, 1047, 1319], .1, .22, { v: .1 }), lose: () => seq([392, 370, 349, 262], .2, .3, { v: .12, w: 'triangle' }), last: () => tone(880, .06, { v: .07 }), print: () => { for (let i = 0; i < 9; i++) hiss(.05, { f: 3000 + (i % 3) * 500, v: .14, d: i * .08 }); }
  };
  /* 새벽 PC방에 어울리는 느긋한 8마디 */
  const BASS = [110, 110, 131, 98, 87, 87, 98, 123], LEAD = [0, 659, 0, 587, 523, 0, 440, 0, 0, 523, 0, 587, 659, 0, 784, 0, 0, 698, 0, 659, 523, 0, 440, 0, 0, 494, 587, 0, 494, 0, 392, 0];
  function music() {
    if (!ac || !playing) return; const sp = .148;
    if (next < now()) next = now() + .05;
    while (next < now() + .25) {
      if (!muted) {
        const b = BASS[(step >> 3) % 8], s = step % 8; if (s === 0 || s === 3 || s === 6) tone(b, .2, { at: next, w: 'triangle', v: .14 }); if (s === 4) hiss(.07, { at: next, f: 1900, v: .05 }); if (step % 2 === 0) hiss(.02, { at: next, f: 8000, v: .025, k: 'highpass' });
        const m = LEAD[step % 32]; if (m && (step >> 5) % 3 !== 2) tone(m, .15, { at: next, v: .022 });
      }
      step++; next += sp;
    }
    if (Math.random() < .5) fx.type(); if (++tick % 3 === 0) { fx.type(); }
  }
  return {
    boot, play: n => { if (ac && fx[n]) fx[n](); }, get muted() { return muted; },
    mute(v) { muted = v; if (out) out.gain.value = v ? 0 : .5; if (v) this.pour(false); },
    music(on) { playing = on; if (on && !loop) loop = setInterval(music, 90); if (!on && loop) { clearInterval(loop); loop = null; } },
    pour(on) {
      if (pourNode) { pourNode.n.stop(); pourNode = null; } if (!on || !ac || muted) return;
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(500, now()); f.frequency.linearRampToValueAtTime(1900, now() + 1.3); g.gain.value = .35; n.connect(f); f.connect(g); g.connect(out); n.start(); pourNode = { n };
    }
  };
})();
