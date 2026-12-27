'use strict';
const $ = id => document.getElementById(id);
const C = 360, R = 290, TAU = Math.PI * 2;
const ROUNDS = [
  { n: 2, food: 'pizza', mode: 'line' },
  { n: 3, food: 'cake',  mode: 'ray' },
  { n: 4, food: 'jeon',  mode: 'line' },
  { n: 5, food: 'pizza', mode: 'ray' },
  { n: 6, food: 'cake',  mode: 'ray' },
  { n: 8, food: 'jeon',  mode: 'ray' }
];
const NAME = { pizza: '피자', cake: '생크림 케이크', jeon: '파전' };

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const BEST = 'cakeDivide.best', MUTE = 'cakeDivide.mute';
const best = () => parseFloat(store.get(BEST)) || 0;

/* ---------- sound ---------- */
let actx = null, muted = store.get(MUTE) === '1';
function audio() {
  if (muted) return null;
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  if (!actx) actx = new A();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function slice() {
  const a = audio(); if (!a) return;
  const len = 0.22, buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(6000, a.currentTime);
  f.frequency.exponentialRampToValueAtTime(1400, a.currentTime + len);
  g.gain.value = 0.55;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
function tone(freq, delay) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.26);
}

/* ---------- geometry (convex shapes) ---------- */
const area = p => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
};
const centroid = p => {
  let x = 0, y = 0, s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], c = a.x * b.y - b.x * a.y;
    s += c; x += (a.x + b.x) * c; y += (a.y + b.y) * c;
  }
  return { x: x / (3 * s), y: y / (3 * s) };
};
function hull(pts) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = list => {
    const h = [];
    for (const q of list) {
      while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop(); return h;
  };
  return half(p).concat(half(p.reverse()));
}
function makeShape(food) {
  const pts = [], n = 360;
  const p1 = Math.random() * TAU, p2 = Math.random() * TAU, rot = Math.random() * TAU;
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU;
    let x = Math.cos(t) * R, y = Math.sin(t) * R;
    if (food === 'jeon') {
      const k = 1 + 0.055 * Math.sin(2 * t + p1) + 0.03 * Math.sin(3 * t + p2);
      const ex = Math.cos(t) * R * 1.04 * k, ey = Math.sin(t) * R * 0.86 * k;
      x = ex * Math.cos(rot) - ey * Math.sin(rot);
      y = ex * Math.sin(rot) + ey * Math.cos(rot);
    }
    pts.push({ x: C + x, y: C + y });
  }
  return food === 'jeon' ? hull(pts) : pts;
}
/* keep the side where (p - o)·n >= 0 */
function clip(poly, o, n) {
  const out = [], side = p => (p.x - o.x) * n.x + (p.y - o.y) * n.y;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}
function splitByLine(pieces, o, n) {
  const res = [];
  for (const p of pieces) {
    for (const q of [clip(p, o, n), clip(p, o, { x: -n.x, y: -n.y })])
      if (q.length > 2 && area(q) > 0.5) res.push(q);
  }
  return res;
}
const norm = a => ((a % TAU) + TAU) % TAU;
function rayHit(poly, o, ang) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x, ey = b.y - a.y, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a.x - o.x) * ey - (a.y - o.y) * ex) / den;
    const u = ((a.x - o.x) * dy - (a.y - o.y) * dx) / den;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return { x: o.x + dx * t, y: o.y + dy * t };
  }
  return { x: o.x + dx * R, y: o.y + dy * R };
}
function sectors(poly, o, angles) {
  const s = angles.slice().sort((a, b) => a - b);
  return s.map((from, i) => {
    const span = norm(s[(i + 1) % s.length] - from) || TAU;
    const mid = poly.map(p => ({ p, d: norm(Math.atan2(p.y - o.y, p.x - o.x) - from) }))
      .filter(v => v.d > 0 && v.d < span).sort((a, b) => a.d - b.d).map(v => v.p);
    return [o, rayHit(poly, o, from), ...mid, rayHit(poly, o, from + span)];
  });
}

/* ---------- drawing ---------- */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function path(g, p) {
  g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath();
}
function disc(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function drawFood(g, food, shape, seed) {
  const r = rng(seed);
  g.save();
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  path(g, shape);
  g.fillStyle = food === 'pizza' ? '#d8913c' : food === 'cake' ? '#fffaf0' : '#b9862f';
  g.fill();
  g.restore();
  g.save(); path(g, shape); g.clip();
  const scatter = (count, max, fn) => {
    for (let i = 0; i < count; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * max;
      fn(C + Math.cos(a) * d, C + Math.sin(a) * d, r() * TAU);
    }
  };
  if (food === 'pizza') {
    disc(g, C, C, R - 30, '#c9432b'); disc(g, C, C, R - 40, '#f6c453');
    scatter(70, R - 60, (x, y) => disc(g, x, y, 10 + r() * 18, 'rgba(255,232,150,.55)'));
    scatter(24, R - 70, (x, y) => { disc(g, x, y, 24, '#b5301f'); disc(g, x - 5, y - 4, 5, '#d8553a'); });
    scatter(22, R - 55, (x, y, a) => {
      g.strokeStyle = '#3f7d34'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 9, a, a + 2.4); g.stroke();
    });
  } else if (food === 'cake') {
    g.strokeStyle = '#f1e3c8'; g.lineWidth = 5;
    for (let q = 60; q < R - 60; q += 48) { g.beginPath(); g.arc(C, C, q, r() * 6, r() * 6 + 4); g.stroke(); }
    scatter(90, R - 50, (x, y, a) => {
      g.fillStyle = ['#ff7f9f', '#ffd166', '#7ec8e3', '#9bd67d'][Math.floor(a * 10) % 4];
      g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-6, -2, 12, 4); g.restore();
    });
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, x = C + Math.cos(a) * (R - 26), y = C + Math.sin(a) * (R - 26);
      disc(g, x, y + 3, 22, '#eedfc4'); disc(g, x, y, 20, '#fff'); disc(g, x, y, 8, '#f6ecd9');
    }
    scatter(9, R - 100, (x, y, a) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = '#e8334f'; g.beginPath(); g.moveTo(0, 26);
      g.bezierCurveTo(-34, -2, -18, -28, 0, -15); g.bezierCurveTo(18, -28, 34, -2, 0, 26); g.fill();
      disc(g, 0, -17, 7, '#4f9a3a'); disc(g, -7, -4, 2, '#ffd9a0'); disc(g, 7, 2, 2, '#ffd9a0');
      g.restore();
    });
  } else {
    scatter(130, R, (x, y) => disc(g, x, y, 10 + r() * 34, r() < .5 ? 'rgba(238,190,74,.55)' : 'rgba(150,92,28,.28)'));
    g.lineCap = 'round';
    scatter(55, R - 30, (x, y, a) => {
      const l = 30 + r() * 40;
      g.strokeStyle = r() < .6 ? '#4c7c2a' : '#b9d77a'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
      g.quadraticCurveTo(x + 8, y - 8, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    });
    scatter(16, R - 60, (x, y, a) => { g.strokeStyle = '#ee7550'; g.lineWidth = 13; g.beginPath(); g.arc(x, y, 14, a, a + 3.6); g.stroke(); });
    scatter(11, R - 60, (x, y) => { disc(g, x, y, 11, '#d93a2b'); disc(g, x, y, 5, '#f6d7a0'); });
  }
  g.restore();
}
function knife(g, a, b, width) {
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(60,25,10,.85)'; g.lineWidth = width + 4;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = width;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
}
function label(g, p, text, size) {
  g.font = `900 ${size}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size / 4; g.lineJoin = 'round'; g.strokeStyle = '#2b1d17';
  g.strokeText(text, p.x, p.y); g.fillStyle = '#fff'; g.fillText(text, p.x, p.y);
}

/* ---------- game ---------- */
const board = $('board'), bg = board.getContext('2d');
let idx = 0, results = [], st = null, drag = null;

function show(id) {
  for (const s of ['start', 'play', 'end']) $(s).hidden = s !== id;
  window.scrollTo(0, 0);
}
function newGame() { idx = 0; results = []; show('play'); newRound(); }
function newRound() {
  const conf = ROUNDS[idx], shape = makeShape(conf.food);
  st = {
    ...conf, shape, seed: 1 + Math.floor(Math.random() * 1e9),
    pivot: centroid(shape), lines: [], angles: [], pieces: [shape], done: false, fr: null
  };
  drag = null;
  $('roundLabel').textContent = `라운드 ${idx + 1} / ${ROUNDS.length}`;
  $('mission').textContent = `${NAME[st.food]} ${st.n}등분!`;
  $('hint').textContent = st.mode === 'ray'
    ? `가운데 점에서 칼이 나갑니다. 바깥으로 ${st.n}번 긋기`
    : st.n === 2 ? '끝에서 끝까지 한 번에 쓱 (칼은 직선으로 끝까지 잘라요)'
      : '직선으로 끝까지 잘립니다. 4조각을 만드세요';
  $('result').hidden = true;
  status();
  draw();
}
function status(msg) {
  if (msg) { $('status').textContent = msg; return; }
  $('status').textContent = st.mode === 'ray'
    ? `남은 칼질 ${st.n - st.angles.length}번`
    : `현재 ${st.pieces.length}조각 / 목표 ${st.n}조각`;
}
function draw() {
  bg.clearRect(0, 0, 720, 720);
  disc(bg, C, C, 352, '#e9e2d6'); disc(bg, C, C, 328, '#f7f3ea');
  drawFood(bg, st.food, st.shape, st.seed);
  if (st.done) {
    st.pieces.forEach((p, i) => {
      path(bg, p);
      bg.fillStyle = i % 2 ? 'rgba(40,20,10,.22)' : 'rgba(255,255,255,.1)'; bg.fill();
    });
  }
  if (st.mode === 'line') st.lines.forEach(l => knife(bg, l[0], l[1], 5));
  else {
    st.angles.forEach(a => knife(bg, st.pivot, rayHit(st.shape, st.pivot, a), 5));
    disc(bg, st.pivot.x, st.pivot.y, 13, '#2b1d17'); disc(bg, st.pivot.x, st.pivot.y, 7, '#ffb23e');
  }
  if (st.done) st.pieces.forEach((p, i) => {
    const c = centroid(p);
    label(bg, c, (st.fr[i] * 100).toFixed(1) + '%', st.n > 5 ? 30 : 38);
  });
  if (drag) {
    bg.setLineDash([14, 10]);
    if (st.mode === 'ray') {
      const a = Math.atan2(drag.b.y - st.pivot.y, drag.b.x - st.pivot.x);
      if (Math.hypot(drag.b.x - st.pivot.x, drag.b.y - st.pivot.y) > 40) knife(bg, st.pivot, rayHit(st.shape, st.pivot, a), 4);
    } else knife(bg, drag.a, drag.b, 4);
    bg.setLineDash([]);
  }
}
function extend(a, b) {
  const l = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
  const n = { x: -uy, y: ux };
  /* chord of the shape along this line, for drawing */
  let lo = Infinity, hi = -Infinity;
  const half = clip(st.shape, a, n);
  for (const p of half) {
    if (Math.abs((p.x - a.x) * n.x + (p.y - a.y) * n.y) < 0.5) {
      const t = (p.x - a.x) * ux + (p.y - a.y) * uy;
      lo = Math.min(lo, t); hi = Math.max(hi, t);
    }
  }
  if (!(hi > lo)) return null;
  return { n, ends: [{ x: a.x + ux * lo, y: a.y + uy * lo }, { x: a.x + ux * hi, y: a.y + uy * hi }] };
}
function cut(a, b) {
  if (st.done) return;
  if (st.mode === 'ray') {
    const far = Math.hypot(b.x - st.pivot.x, b.y - st.pivot.y);
    if (far < 60) return status('가운데에서 바깥쪽으로 더 길게 그어주세요');
    const ang = norm(Math.atan2(b.y - st.pivot.y, b.x - st.pivot.x));
    if (st.angles.some(x => Math.min(norm(x - ang), norm(ang - x)) < 0.07)) return status('거긴 이미 잘랐어요!');
    st.angles.push(ang); slice();
    if (st.angles.length === st.n) return finish(sectors(st.shape, st.pivot, st.angles));
  } else {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 60) return status('좀 더 길게 쓱 그어주세요');
    const e = extend(a, b);
    if (!e) return status('빗나갔어요! 음식 위를 지나가게 그어주세요');
    const next = splitByLine(st.pieces, a, e.n);
    if (next.length === st.pieces.length) return status('빗나갔어요! 음식 위를 지나가게 그어주세요');
    const total = area(st.shape);
    if (next.some(p => area(p) / total < 0.015)) return status('부스러기가 생겨요. 다시 그어주세요');
    if (next.length > st.n) return status(`그렇게 자르면 ${next.length}조각! 다시 그어주세요`);
    st.lines.push(e.ends); st.pieces = next; slice();
    if (next.length === st.n) return finish(next);
  }
  status(); draw();
}
function accuracy(fr) {
  const off = fr.reduce((s, f) => s + Math.abs(f - 1 / fr.length), 0) / 2;
  return Math.max(0, Math.round((1 - off) * 1000) / 10);
}
const say = v => v >= 99 ? '자로 잰 거 아니죠? 🤯' : v >= 97 ? '칼각! 제사상 맡겨도 됩니다 ✨'
  : v >= 94 ? '싸움은 안 나겠네요 👍' : v >= 88 ? '큰 조각 노리는 눈치게임 시작 👀'
    : v >= 78 ? '동생이 울고 있어요 😢' : '이건 분배가 아니라 독식입니다 🚨';
function finish(pieces) {
  const total = area(st.shape);
  st.pieces = pieces; st.fr = pieces.map(p => area(p) / total); st.done = true; drag = null;
  const score = accuracy(st.fr);
  const snap = document.createElement('canvas'); snap.width = snap.height = 720;
  draw();
  snap.getContext('2d').drawImage(board, 0, 0);
  results.push({ n: st.n, food: st.food, score, snap, max: Math.max(...st.fr), min: Math.min(...st.fr) });
  $('status').textContent = `목표 ${(100 / st.n).toFixed(1)}% · 가장 큰 조각 ${(Math.max(...st.fr) * 100).toFixed(1)}% · 작은 조각 ${(Math.min(...st.fr) * 100).toFixed(1)}%`;
  $('score').textContent = `정확도 ${score.toFixed(1)}%`;
  $('comment').textContent = say(score);
  $('next').textContent = idx === ROUNDS.length - 1 ? '인증서 받기 🏅' : '다음 라운드 →';
  $('result').hidden = false;
  tone(score >= 94 ? 660 : 330); tone(score >= 94 ? 990 : 250, 0.12);
  $('next').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ---------- certificate ---------- */
const grade = v => v >= 98.5 ? '칼각 분배의 신' : v >= 96 ? '칼각 분배 장인' : v >= 92 ? '믿고 맡기는 칼잡이'
  : v >= 85 ? '눈대중 수련생' : v >= 75 ? '삐뚤빼뚤 새내기' : '큰 조각 독식가';
function certificate() {
  const avg = Math.round(results.reduce((s, r) => s + r.score, 0) / results.length * 10) / 10;
  const prev = best(), record = avg > prev;
  if (record) store.set(BEST, avg.toFixed(1));
  const c = $('cert'), g = c.getContext('2d');
  g.fillStyle = '#fbf3e1'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 16; g.strokeRect(30, 30, 1020, 1290);
  g.lineWidth = 3; g.strokeRect(54, 54, 972, 1242);
  const text = (t, y, size, color, weight) => {
    g.font = `${weight || 900} ${size}px system-ui,"Noto Sans KR",sans-serif`;
    g.fillStyle = color || '#3a2416'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(t, 540, y);
  };
  text('칼각 분배 장인 인증서', 165, 78);
  text('위 사람의 눈대중 칼질 실력을 다음과 같이 인증함', 222, 32, '#8a6a50', 600);
  text(avg.toFixed(1) + '%', 405, 170, '#c9432b');
  text('평균 정확도', 455, 34, '#8a6a50', 700);
  text(`「 ${grade(avg)} 」`, 540, 60);
  results.forEach((r, i) => {
    const x = 90 + (i % 3) * 310, y = 562 + Math.floor(i / 3) * 310;
    g.drawImage(r.snap, x, y, 280, 280);
    g.font = '800 30px system-ui,"Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#3a2416';
    g.fillText(`${r.n}등분  ${r.score.toFixed(1)}%`, x + 140, y + 312);
  });
  text(record ? '🎉 개인 최고 기록 경신!' : `개인 최고 ${prev.toFixed(1)}%`, 1236, 34, '#c9432b', 800);
  text('너도 N등분 해볼래?  memezip.me', 1280, 30, '#8a6a50', 700);
  $('roundLabel').textContent = '결과 발표';
  show('end');
  tone(523); tone(659, .12); tone(784, .24);
}
function save() {
  $('cert').toBlob(b => {
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'kalgak-certificate.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

/* ---------- input ---------- */
const at = e => {
  const r = board.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 720 / r.width, y: (e.clientY - r.top) * 720 / r.height };
};
board.addEventListener('pointerdown', e => {
  if (!st || st.done || drag || e.button > 0) return;
  e.preventDefault(); audio();
  try { board.setPointerCapture(e.pointerId); } catch (_) {}
  const p = at(e); drag = { id: e.pointerId, a: p, b: p }; draw();
});
board.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.b = at(e); draw();
});
board.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const a = drag.a, b = at(e); drag = null; cut(a, b);
  if (!st.done) draw();
});
board.addEventListener('pointercancel', () => { drag = null; if (st) draw(); });

function paintMute() { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', muted); }
function showBest() { $('bestStart').textContent = best() ? `내 최고 평균 정확도 ${best().toFixed(1)}%` : ''; }
$('mute').onclick = () => { muted = !muted; store.set(MUTE, muted ? '1' : '0'); paintMute(); if (!muted) slice(); };
$('go').onclick = () => { audio(); newGame(); };
$('next').onclick = () => { if (!st.done) return; if (++idx < ROUNDS.length) newRound(); else { st.done = false; certificate(); } };
$('again').onclick = newGame;
$('save').onclick = save;
paintMute(); showBest();
