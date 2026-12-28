/* 물리 코어: DOM 없이 동작 (node 검증 가능) */
(function (root) {
'use strict';
const W = 600, H = 800, EXIT = 712, HAND_Y = 930, HEAD = 44, ROUND_TIME = 25;
const KINDS = {
  coin100: { name: '100원 동전', r: 19, damp: 4.2, bounce: .7 },
  coin500: { name: '500원 동전', r: 23, damp: 4.6, bounce: .65 },
  bud:     { name: '무선 이어폰 한쪽', r: 20, damp: 5, bounce: .55 },
  ring:    { name: '반지', r: 18, damp: 2.4, bounce: .9 },
  key:     { name: '차키', r: 27, damp: 7.5, bounce: .3 }
};
const P = (x, y, r) => ({ x, y, r });
const LEVELS = [
  { kind: 'coin100', at: [340, 260], legs: [], gaps: [], dust: [P(150, 430, 24)] },
  { kind: 'bud', at: [175, 210], legs: [], gaps: [], dust: [P(215, 420, 28), P(330, 330, 22)] },
  { kind: 'coin500', at: [430, 180], legs: [P(390, 420, 32)], gaps: [], dust: [P(250, 250, 26), P(500, 520, 24)] },
  { kind: 'ring', at: [280, 180], legs: [P(500, 330, 32)], gaps: [P(120, 430, 46)], dust: [P(370, 350, 26)] },
  { kind: 'key', at: [160, 170], legs: [P(300, 400, 32), P(70, 520, 28)], gaps: [P(420, 270, 46)], dust: [P(180, 300, 28), P(320, 180, 22)] },
  { kind: 'bud', at: [440, 150], legs: [P(300, 310, 30), P(545, 430, 28)], gaps: [P(180, 250, 46), P(300, 540, 40)], dust: [P(420, 340, 28), P(140, 520, 24), P(350, 120, 22)] }
];

function closest(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l));
  return { x: ax + dx * t, y: ay + dy * t, t };
}
function segments(tx, ty, off) {
  const hx = W / 2 + off + (tx - W / 2) * .3;
  let dx = tx - hx, dy = ty - HAND_Y; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
  const nx = -dy, ny = dx;
  return { hx, stick: [hx, HAND_Y, tx, ty, 8], head: [tx - nx * HEAD, ty - ny * HEAD, tx + nx * HEAD, ty + ny * HEAD, 9] };
}
function hitsLeg(seg, legs) {
  return [seg.stick, seg.head].some(s => legs.some(g => {
    const q = closest(g.x, g.y, s[0], s[1], s[2], s[3]);
    return Math.hypot(g.x - q.x, g.y - q.y) < g.r + s[4] - .01;
  }));
}

function create(index) {
  const L = LEVELS[index], k = KINDS[L.kind];
  return {
    index, t: ROUND_TIME, done: null, dirt: 0, dirtCool: 0, events: [],
    item: { x: L.at[0], y: L.at[1], vx: 0, vy: 0, a: 0, kind: L.kind, ...k },
    legs: L.legs, gaps: L.gaps,
    dust: L.dust.map(d => ({ x: d.x, y: d.y, r: d.r, vx: 0, vy: 0 })),
    tip: { x: 300, y: 762, vx: 0, vy: 0 }, target: { x: 300, y: 762 },
    off: 0, offTarget: 0, maxSpeed: 900, blocked: false
  };
}

function moveRuler(s, dt) {
  const T = s.tip, ox = T.x, oy = T.y, oo = s.off;
  s.target.x = Math.max(24, Math.min(W - 24, s.target.x));
  s.target.y = Math.max(16, Math.min(775, s.target.y));
  let dx = s.target.x - T.x, dy = s.target.y - T.y;
  const d = Math.hypot(dx, dy);
  if (d > 0) {
    const step = Math.min(d, Math.min(s.maxSpeed, d * 16 + 30) * dt);
    dx *= step / d; dy *= step / d;
  }
  const doff = Math.max(-260 * dt, Math.min(260 * dt, s.offTarget - s.off));
  const free = (x, y, off) => !hitsLeg(segments(x, y, off), s.legs);
  let blocked = false;
  if (doff) { if (free(T.x, T.y, s.off + doff)) s.off += doff; else blocked = true; }
  if (d > 0) {
    if (free(T.x + dx, T.y + dy, s.off)) { T.x += dx; T.y += dy; }
    else {
      blocked = true;
      if (free(T.x + dx, T.y, s.off)) T.x += dx;
      else if (free(T.x, T.y + dy, s.off)) T.y += dy;
    }
  }
  if (blocked && !s.blocked) s.events.push('thud');
  s.blocked = blocked;
  T.vx = (T.x - ox) / dt; T.vy = (T.y - oy) / dt;
  return { hvx: T.vx * .3 + (s.off - oo) / dt };
}

function collideRuler(s, o, seg, hvx, isItem) {
  for (const [isHead, c] of [[false, seg.stick], [true, seg.head]]) {
    const q = closest(o.x, o.y, c[0], c[1], c[2], c[3]);
    let nx = o.x - q.x, ny = o.y - q.y, d = Math.hypot(nx, ny);
    const min = o.r + c[4];
    if (d >= min) continue;
    if (d < .001) { nx = 0; ny = 1; d = 1; o.x = q.x; o.y = q.y + min; }
    else { nx /= d; ny /= d; o.x = q.x + nx * min; o.y = q.y + ny * min; }
    const bx = isHead ? s.tip.vx : hvx + (s.tip.vx - hvx) * q.t;
    const by = isHead ? s.tip.vy : s.tip.vy * q.t;
    const vb = bx * nx + by * ny, vi = o.vx * nx + o.vy * ny;
    if (vi < vb) {
      const hard = vb > 380;
      const e = hard && isItem ? o.bounce : 0;
      const j = vb * (1 + e) - vi;
      o.vx += nx * j; o.vy += ny * j;
      if (isItem && vb > 70) s.events.push(hard ? 'hit' : 'tick');
    }
  }
}

function walls(o, b) {
  if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx) * b; }
  if (o.x > W - o.r) { o.x = W - o.r; o.vx = -Math.abs(o.vx) * b; }
  if (o.y < o.r) { o.y = o.r; o.vy = Math.abs(o.vy) * b; }
  if (o.y > H - o.r) { o.y = H - o.r; o.vy = -Math.abs(o.vy) * b; }
}
function legs(s, o, b) {
  for (const g of s.legs) {
    let nx = o.x - g.x, ny = o.y - g.y; const d = Math.hypot(nx, ny) || 1, min = o.r + g.r;
    if (d >= min) continue;
    nx /= d; ny /= d; o.x = g.x + nx * min; o.y = g.y + ny * min;
    const v = o.vx * nx + o.vy * ny;
    if (v < 0) { o.vx -= (1 + b) * v * nx; o.vy -= (1 + b) * v * ny; if (v < -90) s.events.push('thud'); }
  }
}

function sub(s, dt) {
  const { hvx } = moveRuler(s, dt), seg = segments(s.tip.x, s.tip.y, s.off), it = s.item;
  const move = (o, damp) => { o.x += o.vx * dt; o.y += o.vy * dt; const f = Math.exp(-damp * dt); o.vx *= f; o.vy *= f; };
  move(it, it.damp + s.dirt * .5);
  it.a += (it.vx - it.vy * .4) / it.r * dt;
  collideRuler(s, it, seg, hvx, true); legs(s, it, .45); walls(it, .5);
  s.dirtCool -= dt;
  for (const u of s.dust) {
    move(u, 7); collideRuler(s, u, seg, hvx, false); legs(s, u, .1); walls(u, .1);
    let nx = it.x - u.x, ny = it.y - u.y; const d = Math.hypot(nx, ny) || 1, min = it.r + u.r * .85;
    if (d < min) {
      nx /= d; ny /= d; const push = min - d;
      it.x += nx * push * .35; it.y += ny * push * .35; u.x -= nx * push * .65; u.y -= ny * push * .65;
      it.vx *= .985; it.vy *= .985;
      if (s.dirtCool <= 0 && s.dirt < 5) { s.dirt++; s.dirtCool = 1.2; s.events.push('dust'); }
    }
  }
  if (s.gaps.some(g => Math.hypot(it.x - g.x, it.y - g.y) < g.r - it.r * .25)) s.done = 'gap';
  else if (it.y > EXIT) s.done = 'win';
}

function step(s, dt) {
  if (s.done) return;
  const n = Math.ceil(dt / (1 / 480));
  for (let i = 0; i < n && !s.done; i++) sub(s, dt / n);
  s.t -= dt;
  if (!s.done && s.t <= 0) { s.t = 0; s.done = 'time'; }
}

function points(s) {
  if (s.done !== 'win') return { total: 0, base: 0, time: 0, clean: 0 };
  const base = 100, time = Math.min(100, Math.round(s.t / ROUND_TIME * 125)), clean = Math.max(0, 50 - s.dirt * 10);
  return { total: base + time + clean, base, time, clean };
}

root.Sofa = { W, H, EXIT, HEAD, HAND_Y, ROUND_TIME, KINDS, LEVELS, create, step, segments, points };
if (typeof module !== 'undefined') module.exports = root.Sofa;
})(typeof window !== 'undefined' ? window : globalThis);
