// 모든 소리는 Web Audio로 즉석 합성합니다 (녹음 파일 없음)
let ctx, master, boilGain, noiseBuf, musicGain, muted = false, step = 0, nextNote = 0, tempo = 0;
try { muted = localStorage.getItem('ramen.muted') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('ramen.muted', v ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(v ? 0 : 0.6, ctx.currentTime, 0.02); }

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 보글보글: 저역 잡음을 불규칙하게 떨리게
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), w = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4; w.gain.value = 0.6; l.frequency.value = 11; lg.gain.value = 0.4; l.connect(lg).connect(w.gain);
  boilGain = ctx.createGain(); boilGain.gain.value = 0; n.connect(f).connect(w).connect(boilGain).connect(master); n.start(); l.start();
  musicGain = ctx.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master);
}
export const suspend = () => ctx && ctx.state === 'running' && ctx.suspend();
export const resume = () => ctx && ctx.state === 'suspended' && ctx.resume();
let lastBub = 0;
export function boiling(count) { if (!ctx) return; boilGain.gain.setTargetAtTime(Math.min(4, count) * 0.055, ctx.currentTime, 0.2); if (count && ctx.currentTime > lastBub) { lastBub = ctx.currentTime + 0.07 + Math.random() * 0.4 / count; const b = 180 + Math.random() * 260; tone(b, 0, 0.07, { vol: 0.035, to: b * 1.9 }); } }

function tone(f, at, dur, { type = 'sine', vol = 0.2, to, out } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out || master); o.start(t); o.stop(t + dur + 0.03);
}
function noise(at, dur, { f = 1200, q = 0.8, vol = 0.2, to, type = 'bandpass', out } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out || master); s.start(t, Math.random()); s.stop(t + dur + 0.03);
}

/* 직접 지은 16박 반복 배경음: 0이면 정지, 숫자는 분당 박자 */
const mid = (n) => 440 * 2 ** ((n - 69) / 12);
const LEAD = [76, 0, 79, 81, 0, 79, 76, 0, 74, 0, 76, 72, 0, 69, 0, 0, 72, 0, 74, 76, 0, 74, 72, 0, 69, 0, 67, 69, 0, 0, 64, 0];
const BASS = [45, 0, 0, 52, 45, 0, 52, 0, 41, 0, 0, 48, 43, 0, 50, 0, 45, 0, 0, 52, 45, 0, 52, 0, 38, 0, 0, 45, 40, 0, 47, 0];
export function setMusic(bpm) { if (bpm && !tempo && ctx) { nextNote = ctx.currentTime + 0.05; step = 0; } tempo = bpm; }
export function musicTick() {
  if (!ctx || !tempo || ctx.state !== 'running') return; if (nextNote < ctx.currentTime - 0.3) nextNote = ctx.currentTime + 0.02;
  while (nextNote < ctx.currentTime + 0.18) {
    const at = nextNote - ctx.currentTime, i = step % 32, b = BASS[i], m = LEAD[i], len = 60 / tempo / 2;
    if (b) tone(mid(b), at, len * 1.7, { type: 'triangle', vol: 0.17, out: musicGain }); if (m) { tone(mid(m), at, len * 1.5, { type: 'triangle', vol: 0.075, out: musicGain }); tone(mid(m + 12), at, len * 0.5, { vol: 0.03, out: musicGain }); }
    if (i % 2) noise(at, 0.035, { f: 7000, vol: 0.028, out: musicGain }); if (i % 8 === 4) noise(at, 0.09, { f: 1800, vol: 0.05, out: musicGain });
    nextNote += len * (step % 2 ? 0.88 : 1.12); step++;
  }
}

export const sfx = {
  pick() { tone(620, 0, 0.05, { type: 'triangle', vol: 0.09, to: 840 }); },
  water() { noise(0, 0.55, { f: 900, to: 420, vol: 0.2, q: 1.2 }); [0.05, 0.16, 0.27, 0.4].forEach((t) => tone(300 + Math.random() * 200, t, 0.08, { vol: 0.06, to: 700 })); },
  soup() { [0, 0.07, 0.14].forEach((t) => noise(t, 0.06, { f: 5200, vol: 0.1 })); },
  noodle() { noise(0, 0.08, { f: 700, vol: 0.28 }); noise(0.07, 0.35, { f: 1500, to: 500, vol: 0.14 }); },
  egg() { noise(0, 0.03, { f: 3200, vol: 0.3 }); noise(0.09, 0.03, { f: 2600, vol: 0.25 }); noise(0.18, 0.3, { f: 2400, to: 900, vol: 0.1 }); },
  pa() { [0, 0.06, 0.12, 0.18].forEach((t) => noise(t, 0.03, { f: 2200, vol: 0.18, q: 2 })); },
  cheese() { tone(210, 0, 0.16, { vol: 0.2, to: 120 }); noise(0, 0.09, { f: 500, vol: 0.14 }); },
  mandu() { [0, 0.1].forEach((t) => { tone(170, t, 0.12, { vol: 0.2, to: 90 }); noise(t, 0.07, { f: 800, vol: 0.14 }); }); },
  dump() { noise(0, 0.4, { f: 1600, to: 300, vol: 0.24 }); tone(120, 0.1, 0.2, { type: 'square', vol: 0.05, to: 70 }); },
  boil() { [0, 0.09].forEach((t) => tone(1250, t, 0.09, { vol: 0.07 })); },
  ready() { tone(1046, 0, 0.1, { type: 'triangle', vol: 0.1 }); tone(1568, 0.08, 0.16, { type: 'triangle', vol: 0.1 }); },
  no() { tone(180, 0, 0.1, { type: 'square', vol: 0.06 }); tone(140, 0.1, 0.13, { type: 'square', vol: 0.06 }); },
  bell() { tone(1864, 0, 0.7, { vol: 0.15 }); tone(2793, 0, 0.45, { vol: 0.06 }); noise(0, 0.02, { f: 6000, vol: 0.1 }); },
  coin(streak = 1) { const k = 1 + Math.min(6, streak - 1) * 0.06; tone(988 * k, 0.16, 0.08, { type: 'square', vol: 0.05 }); tone(1319 * k, 0.24, 0.26, { type: 'square', vol: 0.05 }); },
  meh() { tone(392, 0.16, 0.14, { type: 'triangle', vol: 0.13 }); tone(349, 0.3, 0.2, { type: 'triangle', vol: 0.13 }); },
  bad() { tone(311, 0.14, 0.2, { type: 'sawtooth', vol: 0.06 }); tone(233, 0.34, 0.4, { type: 'sawtooth', vol: 0.06, to: 175 }); },
  slurp() { noise(0.35, 0.4, { f: 900, to: 2600, vol: 0.1, q: 3 }); },
  enter() { tone(784, 0, 0.12, { vol: 0.06 }); tone(1046, 0.1, 0.22, { vol: 0.06 }); },
  cat() { tone(620, 0, 0.32, { type: 'sawtooth', vol: 0.04, to: 860 }); tone(860, 0.2, 0.25, { type: 'sawtooth', vol: 0.03, to: 520 }); },
  hurry() { [0, 0.12].forEach((t) => tone(740, t, 0.07, { type: 'square', vol: 0.05 })); },
  angry() { tone(240, 0, 0.35, { type: 'sawtooth', vol: 0.08, to: 90 }); noise(0.25, 0.12, { f: 200, vol: 0.35 }); },
  burn() { noise(0, 0.9, { f: 4200, to: 1200, vol: 0.15 }); [0, 0.2, 0.4].forEach((t) => tone(1900, t, 0.1, { type: 'square', vol: 0.04 })); },
  boss() { [0, 0.3, 0.6].forEach((t, i) => { tone(82 - i * 5, t, 0.4, { type: 'sawtooth', vol: 0.12 }); noise(t, 0.12, { f: 120, vol: 0.5 }); }); },
  shutter() { for (let i = 0; i < 9; i++) noise(i * 0.06, 0.05, { f: 1500 + (i % 2) * 700, vol: 0.09, q: 2 }); noise(0.56, 0.12, { f: 180, vol: 0.4 }); },
  star(i) { tone([659, 784, 1046][i], 0, 0.35, { type: 'triangle', vol: 0.2 }); tone([1318, 1568, 2093][i], 0, 0.25, { vol: 0.07 }); },
  fail() { [392, 370, 349, 294].forEach((f, i) => tone(f, i * 0.2, i === 3 ? 0.6 : 0.2, { type: 'triangle', vol: 0.14 })); },
  stamp() { noise(0, 0.12, { f: 140, vol: 0.7 }); tone(90, 0, 0.2, { vol: 0.4, to: 50 }); },
};
