// 모든 소리는 Web Audio로 즉석 합성합니다 (녹음 파일 없음)
let ctx, master, rumble, rumbleGain, noiseBuf, muted = false;
try { muted = localStorage.getItem('seat.muted') === '1'; } catch {}

export const isMuted = () => muted;
export function setMuted(v) {
  muted = v;
  try { localStorage.setItem('seat.muted', v ? '1' : '0'); } catch {}
  if (master) master.gain.setTargetAtTime(v ? 0 : 0.55, ctx.currentTime, 0.02);
}

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  rumble = ctx.createBufferSource();
  rumble.buffer = noiseBuf; rumble.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 170;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
  rumble.connect(lp).connect(rumbleGain).connect(master);
  rumble.start();
}
export const suspend = () => ctx && ctx.state === 'running' && ctx.suspend();
export const resume = () => ctx && ctx.state === 'suspended' && ctx.resume();
export function setSpeed(v) { if (ctx) rumbleGain.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.12); }

function tone(f, at, dur, { type = 'sine', vol = 0.2, to, attack = 0.008 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
}
function noise(at, dur, { f = 1200, q = 0.8, vol = 0.2, to, type = 'bandpass' } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.03);
}
// 가야금 비슷하게 튕기는 소리
const pluck = (f, at, vol = 0.2) => { tone(f, at, 0.75, { type: 'triangle', vol }); tone(f * 2.01, at, 0.3, { vol: vol * 0.35 }); };

const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51, A4: 440, G4: 392 };
export const sfx = {
  // 직접 지은 5음계 도착 멜로디
  arrive() { [['A4', 0], ['D5', 0.17], ['E5', 0.34], ['G5', 0.6], ['E5', 0.77], ['A5', 0.94], ['G5', 1.28], ['E5', 1.45], ['D5', 1.62], ['A5', 1.96]].forEach(([n, t]) => pluck(N[n], t, 0.17)); },
  notice() { pluck(N.G5, 0, 0.13); pluck(N.E5, 0.2, 0.13); pluck(N.C5, 0.4, 0.13); },
  door() { [0, 0.24].forEach((t) => { tone(N.E6, t, 0.2, { vol: 0.12 }); tone(N.C6, t + 0.12, 0.2, { vol: 0.12 }); }); noise(0.42, 0.7, { f: 2600, to: 500, vol: 0.22 }); noise(1.08, 0.09, { f: 200, vol: 0.4 }); },
  close() { noise(0, 0.6, { f: 500, to: 2400, vol: 0.18 }); noise(0.58, 0.1, { f: 160, vol: 0.5 }); },
  clack(v = 1) { noise(0, 0.05, { f: 320, q: 2, vol: 0.32 * v }); noise(0.13, 0.05, { f: 240, q: 2, vol: 0.26 * v }); },
  step() { noise(0, 0.06, { f: 420, vol: 0.3 }); tone(300, 0, 0.08, { type: 'triangle', vol: 0.12, to: 420 }); },
  blocked() { tone(170, 0, 0.12, { type: 'square', vol: 0.07 }); tone(140, 0.12, 0.16, { type: 'square', vol: 0.07 }); },
  alert() { tone(980, 0, 0.07, { type: 'square', vol: 0.06 }); tone(1300, 0.08, 0.1, { type: 'square', vol: 0.06 }); },
  sit(combo = 1) { noise(0, 0.12, { f: 260, vol: 0.4 }); ['C5', 'E5', 'G5', 'C6'].concat(combo > 1 ? ['E6'] : []).forEach((n, i) => tone(N[n] * (1 + Math.min(combo - 1, 6) * 0.03), 0.1 + i * 0.08, 0.26, { type: 'triangle', vol: 0.2 })); },
  steal() { tone(260, 0, 0.16, { to: 1100, vol: 0.2 }); noise(0.15, 0.1, { f: 260, vol: 0.4 }); tone(330, 0.42, 0.24, { type: 'sawtooth', vol: 0.09, to: 300 }); tone(277, 0.68, 0.24, { type: 'sawtooth', vol: 0.09, to: 250 }); tone(220, 0.94, 0.7, { type: 'sawtooth', vol: 0.1, to: 150 }); },
  stamp() { noise(0, 0.12, { f: 140, vol: 0.7 }); tone(90, 0, 0.2, { vol: 0.4, to: 50 }); },
  power() { tone(420, 0, 0.5, { type: 'triangle', vol: 0.12, to: 60 }); noise(0, 0.08, { f: 1800, vol: 0.12 }); },
  tick() { tone(1500, 0, 0.035, { type: 'square', vol: 0.035 }); },
  rustle() { noise(0, 0.14, { f: 3600, vol: 0.035 }); noise(0.16, 0.1, { f: 2900, vol: 0.03 }); },
  pop() { tone(700, 0, 0.05, { vol: 0.05, to: 1100 }); },
  tap() { [0, 0.18, 0.36].forEach((t) => noise(t, 0.03, { f: 900, vol: 0.05 })); },
  plop() { noise(0, 0.1, { f: 240, vol: 0.16 }); },
  gulp() { [0.3, 0.6, 0.9].forEach((t) => tone(240, t, 0.09, { vol: 0.07, to: 130 })); },
};
