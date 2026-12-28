'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const W = 720, H = 860, CX = 360, CY = 420, R = 165;
const TAU = Math.PI * 2, CM = 0.025;           // 1° 회전 = 0.025cm
const TIME = 45, BONUS = 5, BEST_KEY = 'tangerinePeel.best', MUTE_KEY = 'tangerinePeel.mute';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const ZONES = {
  normal: { name: '말랑 껍질', tip: '일정하게 빙글빙글',       color: '#8be28b', max: 340, min: 0,   inner: 183, outer: 300 },
  thin:   { name: '얇은 껍질', tip: '천천히! 금방 찢어져요',   color: '#ffe066', max: 190, min: 0,   inner: 183, outer: 300 },
  tight:  { name: '밀착 껍질', tip: '힘 있게! 느리면 안 떨어져', color: '#ff8f8f', max: 360, min: 160, inner: 183, outer: 300 },
  pith:   { name: '속껍질 주의', tip: '바깥쪽으로 살살',        color: '#d9f5ff', max: 270, min: 0,   inner: 262, outer: 318 },
};
// [전체 회전각, 구간 순서]
const FRUITS = [
  [720,  ['normal','normal','normal','normal']],
  [810,  ['normal','thin','normal','normal']],
  [900,  ['normal','normal','tight','normal']],
  [900,  ['normal','pith','normal','thin']],
  [990,  ['thin','normal','tight','pith','normal']],
  [1080, ['normal','tight','thin','normal','pith']],
  [1170, ['thin','tight','pith','thin','tight','normal']],
];

function readStore(k) { try { return localStorage.getItem(k); } catch { return null; } }
function writeStore(k, v) { try { localStorage.setItem(k, v); } catch {} }
let best = Number(readStore(BEST_KEY)) || 0;
let muted = readStore(MUTE_KEY) === '1';

/* ---------- 소리 ---------- */
let ac = null, noiseBuf = null;
function audio() {
  if (muted) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(dur, freq, vol, type = 'bandpass', delay = 0) {
  const a = audio(); if (!a) return;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + delay;
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * 0.2, dur);
}
function tone(f1, f2, dur, vol, type = 'sine', delay = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  peel: () => noise(0.06, 1400 + Math.random() * 1600, 0.16),
  creak: () => tone(210, 290, 0.07, 0.07, 'sawtooth'),
  pop: () => { tone(520, 90, 0.22, 0.3); noise(0.28, 900, 0.3, 'lowpass', 0.03); },
  snap: () => { noise(0.1, 2600, 0.5, 'highpass'); tone(180, 60, 0.2, 0.25, 'square'); },
  chime: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, 0.3, 0.14, 'triangle', i * 0.08)),
  end: () => [523, 392, 523].forEach((f, i) => tone(f, f, 0.25, 0.12, 'triangle', i * 0.14)),
};
function paintMute() {
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}
function toggleMute() {
  muted = !muted; writeStore(MUTE_KEY, muted ? '1' : '0');
  if (muted && ac) ac.suspend(); else if (ac) ac.resume();
  paintMute();
}

/* ---------- 상태 ---------- */
let S = fresh();
function fresh() {
  return { phase: 'idle', time: TIME, idx: 0, total: 0, perfect: 0, longest: 0, results: [],
    prog: 0, dir: 0, rot: 0, v: 0, pend: 0, rad: 240, tension: 0, juice: 0, tick: 0, creakAt: 0,
    wait: 0, msg: '', msgColor: '#fff', drops: [], endAt: 0 };
}
// 7번째 이후에는 어려운 귤 4종이 돌아가며 계속 나온다
const fruit = () => FRUITS[S.idx < FRUITS.length ? S.idx : 3 + (S.idx - 3) % 4];
function zoneAt(prog) {
  const [len, zs] = fruit();
  return zs[Math.min(zs.length - 1, Math.floor(prog / len * zs.length))];
}
function start() {
  audio();
  S = fresh(); S.phase = 'play';
  keys.pull = false; keys.v = 0; ptr = null;
  $('start').hidden = true; $('end').hidden = true;
  document.activeElement && document.activeElement.blur();
  say('고리를 따라 빙글!', '#fff'); hud();
}
function finishFruit(how) {
  const len = fruit()[0], cm = Math.min(S.prog, len) * CM;
  // 끊기거나 터진 껍질은 절반만 인정 (마구 돌리고 넘기기 방지)
  const got = how === 'ok' ? cm : cm / 2;
  S.results.push({ cm: got, how });
  S.total += got + (how === 'ok' ? BONUS : 0); S.longest = Math.max(S.longest, cm);
  if (how === 'ok') { S.perfect++; sfx.chime(); say('한 줄 성공! ' + cm.toFixed(1) + 'cm +' + BONUS, '#8be28b'); }
  else if (how === 'snap') { sfx.snap(); say('뚝! 절반만 인정 ' + got.toFixed(1) + 'cm', '#ff8f8f'); }
  else { sfx.pop(); say('톡! 절반만 인정 ' + got.toFixed(1) + 'cm', '#ffb347'); splash(); }
  // 누르고 있는 손가락은 유지해서 다음 귤로 바로 이어진다
  S.phase = 'between'; S.wait = how === 'ok' ? 0.7 : 1.8; S.pend = 0; hud();
}
function nextFruit() {
  S.idx++; S.phase = 'play';
  S.prog = S.dir = S.v = S.pend = S.tension = S.juice = S.tick = 0; S.rad = 240; keys.v = 0;
  say((S.idx + 1) + '번째 귤!', '#fff'); hud();
}
function gradeOf(cm) {
  if (cm >= 260) return '전설의 귤껍질 장인';
  if (cm >= 200) return '이불 속 국가대표';
  if (cm >= 130) return '귤 한 박스 순삭러';
  if (cm >= 70) return '손톱 노란 견습생';
  if (cm >= 30) return '껍질 조각 수집가';
  return '귤즙 착즙기';
}
function endGame() {
  if (S.phase === 'play' && S.prog > 0) {
    const cm = S.prog * CM; S.results.push({ cm, how: 'time' }); S.total += cm; S.longest = Math.max(S.longest, cm);
  }
  S.phase = 'over'; S.endAt = performance.now();
  const score = Math.round(S.total * 10) / 10, isNew = score > best;
  if (isNew) { best = score; writeStore(BEST_KEY, String(best)); }
  S.score = score; S.grade = gradeOf(score); S.isNew = isNew;
  $('endwhy').textContent = '⏰ "밥 먹어~!" 시간 끝';
  $('grade').textContent = S.grade;
  $('score').textContent = score.toFixed(1) + 'cm';
  $('detail').textContent = `한 줄 성공 ${S.perfect}개 · 가장 긴 껍질 ${S.longest.toFixed(1)}cm` + (isNew ? ' · 🎉 신기록!' : ` · 최고 ${best.toFixed(1)}cm`);
  $('end').hidden = false; sfx.end(); hud();
}
function say(m, c) { S.msg = m; S.msgColor = c; }
function splash() {
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * TAU, sp = 150 + Math.random() * 450;
    S.drops.push({ x: CX, y: CY, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, r: 4 + Math.random() * 9, life: 0.9 });
  }
}
function hud() {
  $('time').textContent = Math.ceil(S.time);
  $('round').textContent = (S.idx + 1) + '번째';
  const live = S.phase === 'play' ? S.prog * CM : 0;
  $('total').textContent = (S.total + live).toFixed(1) + 'cm';
  $('best').textContent = best.toFixed(1) + 'cm';
}

/* ---------- 입력 ---------- */
let ptr = null;
const keys = { pull: false, out: false, in: false, v: 0 };
function polar(e) {
  const b = cv.getBoundingClientRect();
  const x = (e.clientX - b.left) * W / b.width - CX, y = (e.clientY - b.top) * H / b.height - CY;
  return { a: Math.atan2(y, x) * 180 / Math.PI, r: Math.hypot(x, y) };
}
cv.addEventListener('pointerdown', e => {
  if (S.phase !== 'play' || ptr || e.button > 0) return;
  e.preventDefault(); audio();
  try { cv.setPointerCapture(e.pointerId); } catch {}
  const p = polar(e); ptr = { id: e.pointerId, a: p.a }; S.rad = p.r;
});
cv.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = polar(e);
  if (S.phase === 'play') S.pend += ((p.a - ptr.a + 540) % 360) - 180;
  ptr.a = p.a; S.rad = p.r;
});
const up = e => { if (ptr && e.pointerId === ptr.id) ptr = null; };
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target.tagName === 'BUTTON';
  if (e.code === 'KeyM') return toggleMute();
  if (e.code === 'KeyR' && S.phase !== 'idle') return start();
  if (S.phase === 'idle' || S.phase === 'over') {
    // 연타하던 스페이스로 결과가 바로 넘어가지 않게 잠깐 잠금
    if ((e.code === 'Enter' || e.code === 'Space') && !onButton && !e.repeat && performance.now() - S.endAt > 800) { e.preventDefault(); start(); }
    return;
  }
  if (e.code === 'Space' || e.code === 'ArrowRight') { e.preventDefault(); keys.pull = true; audio(); }
  if (e.code === 'ArrowUp') { e.preventDefault(); keys.out = true; }
  if (e.code === 'ArrowDown') { e.preventDefault(); keys.in = true; }
});
addEventListener('keyup', e => {
  if (e.code === 'Space' || e.code === 'ArrowRight') keys.pull = false;
  if (e.code === 'ArrowUp') keys.out = false;
  if (e.code === 'ArrowDown') keys.in = false;
});
function release() { ptr = null; keys.pull = keys.out = keys.in = false; S.pend = 0; }
addEventListener('blur', release);
$('go').onclick = start;
$('again').onclick = start;
$('mute').onclick = e => { toggleMute(); e.currentTarget.blur(); };

/* ---------- 진행 ---------- */
function update(dt) {
  for (const d of S.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 900 * dt; d.life -= dt; }
  S.drops = S.drops.filter(d => d.life > 0);
  if (S.phase !== 'play' && S.phase !== 'between') return;
  S.time -= dt;
  if (S.time <= 0) { S.time = 0; return endGame(); }
  if (S.phase === 'between') { S.wait -= dt; if (S.wait <= 0) nextFruit(); return hud(); }

  // 키보드: 누르고 있으면 당기는 속도가 점점 붙는다
  keys.v = keys.pull ? Math.min(420, keys.v + 330 * dt) : Math.max(0, keys.v - 900 * dt);
  if (keys.out) S.rad = Math.min(360, S.rad + 130 * dt);
  if (keys.in) S.rad = Math.max(150, S.rad - 130 * dt);

  let delta = clamp(S.pend, -40, 40); S.pend = 0;
  if (!ptr && keys.v > 0) delta = keys.v * dt * (S.dir || 1);
  const active = ptr !== null || keys.v > 0;
  if (!S.dir && Math.abs(delta) > 0.5) S.dir = Math.sign(delta);
  const fwd = delta * (S.dir || 1);
  S.v += (Math.abs(delta) / dt - S.v) * Math.min(1, dt / 0.14);
  S.rot += delta;

  const zn = zoneAt(S.prog), z = ZONES[zn], [len] = fruit();
  let stuck = false;
  if (fwd > 0) {
    stuck = z.min > 0 && S.v < z.min;
    const add = fwd * (stuck ? 0.3 : 1);
    S.prog += add; S.tick += add;
    if (S.tick >= 24) { S.tick = 0; sfx.peel(); }
  }
  // 장력: 과속 · 고리 바깥 · 거꾸로 돌리기
  let dT = -55;
  if (active && S.v > z.max) dT = 60 + (S.v / z.max - 1) * 300;
  if (active && S.rad > z.outer) dT = Math.max(dT, 0) + 50 + (S.rad - z.outer);
  if (fwd < -0.3) dT = Math.max(dT, 0) + 90;
  S.tension = clamp(S.tension + dT * dt, 0, 100);
  // 과즙: 귤 쪽으로 깊게 누름 (가만히 있으면 천천히)
  const deep = z.inner - S.rad;
  const dJ = active && deep > 0 ? (Math.abs(delta) > 0.2 ? 60 : 25) + deep * 1.4 : -45;
  S.juice = clamp(S.juice + dJ * dt, 0, 100);

  S.creakAt -= dt;
  if (Math.max(S.tension, S.juice) > 60 && S.creakAt <= 0) { sfx.creak(); S.creakAt = 0.14; }

  if (S.prog >= len) { S.prog = len; return finishFruit('ok'); }
  if (S.tension >= 100) return finishFruit('snap');
  if (S.juice >= 100) return finishFruit('pop');

  if (active) {
    if (deep > 0) say('너무 깊어! 바깥으로', '#ffb347');
    else if (S.rad > z.outer) say('너무 벌어졌어! 안쪽으로', '#ff8f8f');
    else if (fwd < -0.3) say('거꾸로 돌리면 끊겨요', '#ff8f8f');
    else if (S.v > z.max) say('빨라! 천천히', '#ff8f8f');
    else if (stuck) say('안 떨어져! 더 힘 있게', '#ffe066');
    else say(z.tip, z.color);
  }
  hud();
}

/* ---------- 그리기 ---------- */
function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
function leaf(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#4f9a42';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -38, 68, -18); c.quadraticCurveTo(36, 12, 0, 0); c.fill(); c.restore();
}
// 위에서 본 귤: 꼭지에서 바깥으로 나선형으로 벗겨진다
function drawFruit(c, x, y, r, frac, laps, rot) {
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  g.addColorStop(0, '#ffc04d'); g.addColorStop(.7, '#ff8f14'); g.addColorStop(1, '#d96800');
  circle(c, x, y, r, g);
  c.save(); c.translate(x, y); c.rotate(rot);
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 70) * r * .94; circle(c, Math.cos(a) * d, Math.sin(a) * d, r * .012, '#b9560055'); }
  const band = r / laps;
  const spiral = (width, color) => {
    c.beginPath();
    const n = Math.max(2, Math.ceil(frac * laps * 48));
    for (let i = 0; i <= n; i++) {
      const t = i / n * frac * laps, a = t * TAU, d = Math.max(0, Math.min(r - band / 2, t * band));
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
    }
    c.lineWidth = width; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.stroke();
  };
  if (frac > 0) { spiral(band * 1.02, '#ffe3b0'); spiral(band * .8, '#ffb13b'); spiral(2, '#fff3d6'); }
  c.restore();
  c.save(); c.translate(x, y); c.rotate(rot);
  if (frac <= 0) { circle(c, 0, 0, r * .07, '#6f8f2e'); leaf(c, 0, 0, r / 140); }
  c.restore();
}
// 떨어져 나온 껍질 한 줄: 이불 위에 꼬불꼬불 쌓인다
function drawStrip(c, x0, y0, cm, maxW, broken) {
  const n = Math.floor(cm * 9);
  if (n < 2) return;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const s = i / 9, x = x0 + (s / 30) * maxW;
    pts.push([x + Math.sin(s * 1.9) * 15, y0 - Math.cos(s * 1.9) * 24 + 24]);
  }
  for (const [w, col] of [[21, '#ffe3b0'], [15, '#ff8f14']]) {
    c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke();
  }
  if (broken) { c.font = '34px system-ui'; c.fillText('✂️', pts[n][0] + 6, pts[n][1]); }
}
function text(c, t, x, y, size, color, weight = 800, maxW) {
  c.font = `${weight} ${size}px system-ui, "Noto Sans CJK KR", "Noto Serif CJK KR", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y, maxW);
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  // 누비이불
  ctx.fillStyle = '#5b3f6e'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffffff17'; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
  for (let i = -H; i < W + H; i += 110) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.moveTo(i, 0); ctx.lineTo(i - H, H); ctx.stroke();
  }
  ctx.setLineDash([]);
  const [len, zs] = fruit(), zn = zoneAt(Math.min(S.prog, len - .01)), z = ZONES[zn];

  // 손끝 고리
  ctx.beginPath(); ctx.arc(CX, CY, z.outer, 0, TAU); ctx.arc(CX, CY, z.inner, 0, TAU, true);
  ctx.fillStyle = z.color + '33'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = z.color; ctx.setLineDash([14, 12]);
  for (const r of [z.inner, z.outer]) { ctx.beginPath(); ctx.arc(CX, CY, r, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]);

  const shake = Math.max(S.tension, S.juice) > 55 ? Math.sin(performance.now() / 18) * 4 : 0;
  drawFruit(ctx, CX + shake, CY, R, Math.min(1, S.prog / len), len / 360, S.rot * Math.PI / 180);

  if (S.phase === 'play') {
    const a = (ptr ? ptr.a : S.rot - 90) * Math.PI / 180, r = clamp(S.rad, 40, 330);
    const fx = CX + Math.cos(a) * r, fy = CY + Math.sin(a) * r;
    circle(ctx, fx, fy, 27, '#ffd9bddd'); circle(ctx, fx, fy, 11, z.color);
    if (!ptr && !S.prog) text(ctx, '↻ 고리를 따라 빙글', CX, CY + 245, 30, '#fff');
  }

  // 구간 진행 막대
  const bx = 60, bw = 600, by = 14, seg = bw / zs.length;
  zs.forEach((k, i) => { ctx.fillStyle = ZONES[k].color + '55'; ctx.fillRect(bx + i * seg + 2, by, seg - 4, 24); text(ctx, ZONES[k].name.split(' ')[0], bx + (i + .5) * seg, by + 13, 17, '#fff', 700, seg - 8); });
  ctx.fillStyle = '#fff'; ctx.fillRect(bx, by + 28, bw * Math.min(1, S.prog / len), 8);

  // 게이지
  const gauge = (x, label, v, color) => {
    ctx.fillStyle = '#0006'; ctx.fillRect(x, 750, 280, 22);
    ctx.fillStyle = v > 60 ? '#ff4d4d' : color; ctx.fillRect(x, 750, 2.8 * v, 22);
    text(ctx, label, x + 140, 762, 18, '#fff');
  };
  gauge(60, '껍질 장력', S.tension, '#e0a800'); gauge(380, '과즙 압력', S.juice, '#d96800');
  if (S.phase !== 'idle') {
    ctx.fillStyle = '#0005'; ctx.fillRect(20, 54, 680, 48);
    text(ctx, S.msg, CX, 79, 32, S.msgColor, 800, 660);
    drawStrip(ctx, 50, 794, Math.min(S.prog, len) * CM, 600, S.phase === 'between' && S.prog < len);
    text(ctx, (Math.min(S.prog, len) * CM).toFixed(1) + 'cm / ' + (len * CM).toFixed(1) + 'cm', CX, CY + R + 40, 24, '#fffa');
  }
  for (const d of S.drops) circle(ctx, d.x, d.y, d.r, '#ffb13b');
}

/* ---------- 인증서 / OG ---------- */
function certificate() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = '#fff6e3'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#e8780c'; g.lineWidth = 18; g.strokeRect(38, 38, 1004, 1274);
  g.lineWidth = 3; g.strokeRect(66, 66, 948, 1218);
  text(g, '제 2026-겨울-귤 호', 540, 135, 30, '#8a6a45', 600);
  text(g, '귤껍질 인증서', 540, 225, 92, '#4a2a08', 900);
  text(g, '위 사람은 이불 속에서 손톱이 노래지도록', 540, 335, 34, '#4a2a08', 500);
  text(g, '귤을 깐 결과 아래 기록을 세웠기에 인증함', 540, 385, 34, '#4a2a08', 500);
  drawFruit(g, 540, 585, 140, .6, 3, -.4);
  text(g, S.grade, 540, 795, 60, '#d25f00', 900, 880);
  text(g, S.score.toFixed(1) + 'cm', 540, 915, 140, '#4a2a08', 900);
  text(g, `한 줄 성공 ${S.perfect}개  ·  가장 긴 껍질 ${S.longest.toFixed(1)}cm`, 540, 1025, 38, '#4a2a08', 700, 900);
  const shown = S.results.slice(-12), gap = Math.min(125, 900 / shown.length), k = Math.min(1, gap / 90);
  shown.forEach((r, i) => {
    const x = 540 + (i - (shown.length - 1) / 2) * gap;
    circle(g, x, 1105, 40 * k, r.how === 'ok' ? '#ff8f14' : '#d8c3a5');
    text(g, r.how === 'ok' ? '✓' : r.how === 'pop' ? '톡' : r.how === 'snap' ? '뚝' : '…', x, 1107, 34 * k, '#fff', 900);
    text(g, r.cm.toFixed(0) + 'cm', x, 1170, 26 * k, '#8a6a45', 600);
  });
  text(g, '전국 이불속 귤까기 협회 (가상)', 540, 1240, 32, '#8a6a45', 700);
  return c;
}
$('save').onclick = () => {
  if (S.phase !== 'over') return;
  certificate().toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = `tangerine-peel-${S.score.toFixed(1)}cm.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
};

/* ---------- 루프 ---------- */
function fit() {
  const s = $('stage'), k = Math.min(s.clientWidth / W, s.clientHeight / H);
  cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
}
addEventListener('resize', fit);
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
  update(dt); draw(); requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { release(); last = performance.now(); });
paintMute(); hud(); fit(); requestAnimationFrame(loop);
})();
