'use strict';
/* 그림은 전부 코드로 그린다. 토핑의 원점은 바닥 가운데, 위쪽이 음수 */
const C = { ink: '#43202a', milk: '#fffaf0', paper: '#fff3dc', pat: '#7c2a36', patD: '#521924', red: '#d43d48', redD: '#a92a37', mint: '#a6dac9', mintL: '#c9ebdf', mintD: '#3b9384', mintX: '#22665d', mango: '#ffb22b', wood: '#d29a62', woodD: '#a26b3d', steel: '#c9d3d6', steelD: '#8d9ca2', skin: '#f7cfab', skinD: '#e2a981' };
const ICEC = { milk: ['#f4faff', '#bfdcee', '#ffffff', '#8fb9d2'], sesame: ['#a39ba1', '#746b73', '#cfc8cb', '#554c54'], matcha: ['#bcd98c', '#87b055', '#e0f0bb', '#5f8638'] };
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const poly = (g, a) => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
const oval = (g, x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, 7); };
const soft = (g, a) => { g.beginPath(); const n = a.length, m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let s = m(a[n - 1], a[0]); g.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const e = m(a[i], a[(i + 1) % n]); g.quadraticCurveTo(a[i][0], a[i][1], e[0], e[1]); } g.closePath(); };
const fs = (g, f, s, w) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w || 2.4; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } };

const PAINT = {
  pat(g) {
    const r = seeded(4), sh = () => soft(g, [[-58, 2], [-59, -9], [-47, -19], [-30, -26], [-10, -27.5], [12, -27.5], [32, -25], [48, -18], [59, -8], [58, 2], [0, 3]]);
    sh(); fs(g, C.patD); g.save(); g.clip();
    const cs = ['#8e3341', '#7a2835', '#9d4350', '#6d222e']; let i = 0;
    for (const [y, n, w] of [[-24, 5, 30], [-17, 7, 43], [-9.5, 9, 52], [-2, 9, 54]]) for (let k = 0; k < n; k++) { const x = -w + 2 * w * k / (n - 1) + (r() - 0.5) * 4, a = (r() - 0.5) * 1.2; oval(g, x, y + (r() - 0.5) * 3, 7.6, 5.4, a); fs(g, cs[i++ % 4], '#48131d', 1.1); oval(g, x - 2, y - 2, 2.4, 1.2, a); fs(g, '#e0a0a4'); }
    g.restore(); sh(); fs(g, 0, C.ink);
  },
  inj(g) {
    const r = seeded(9), cube = (x, w, h, a) => { g.save(); g.translate(x, 0); g.rotate(a); rr(g, -w / 2, -h, w, h, 6); fs(g, '#e8bf83'); g.save(); g.clip(); g.fillStyle = '#f8e2b4'; g.beginPath(); g.moveTo(-w, -h - 2); g.lineTo(w, -h - 2); g.lineTo(w, -h + 9); g.quadraticCurveTo(0, -h + 14, -w, -h + 9); g.fill(); g.fillStyle = '#cf9c5b'; g.fillRect(-w, -5, w * 2, 6); for (let i = 0; i < 20; i++) { g.fillStyle = i % 3 ? '#b98344' : '#fff0cc'; oval(g, (r() - 0.5) * w, -r() * h, 1 + r(), 0.8 + r() * 0.6); g.fill(); } g.restore(); rr(g, -w / 2, -h, w, h, 6); fs(g, 0, C.ink); g.restore(); };
    cube(-35, 34, 32, -0.03); cube(35, 34, 32, 0.03); cube(0, 37, 33, 0);
  },
  mango(g) {
    const cube = (x, y, w, h, a) => { g.save(); g.translate(x, y); g.rotate(a); rr(g, -w / 2, -h, w, h, 4); fs(g, '#ffa91c'); g.save(); g.clip(); g.fillStyle = '#ffd454'; g.fillRect(-w, -h - 2, w * 2, 8); g.fillStyle = '#ef8413'; g.fillRect(w / 2 - 5, -h + 6, 8, h); g.restore(); rr(g, -w / 2, -h, w, h, 4); fs(g, 0, C.ink, 2.2); g.beginPath(); g.moveTo(-w / 2 + 5, -h + 11); g.lineTo(-w / 2 + 5, -h + 15); fs(g, 0, '#fff3c0', 2.4); g.restore(); };
    cube(-24, -11, 23, 19, -0.12); cube(1, -12, 24, 20, 0.06); cube(25, -11, 22, 19, 0.14); cube(-38, 0, 24, 18, -0.05); cube(-13, 0, 25, 18, 0.03); cube(13, 0, 24, 18, -0.04); cube(38, 0, 24, 18, 0.05);
  },
  tteok(g) {
    const sh = () => soft(g, [[-24, 1], [-35, -8], [-33, -24], [-17, -37], [6, -39], [26, -31], [35, -14], [28, 1], [0, 2]]); const r = seeded(5);
    sh(); fs(g, '#fff6ec'); g.save(); g.clip(); oval(g, 6, 2, 40, 13); fs(g, '#f3c7bf'); oval(g, 14, -4, 34, 12); fs(g, 'rgba(255,224,214,.8)'); for (let i = 0; i < 26; i++) { oval(g, (r() - 0.5) * 60, -r() * 36, 1.3, 1); fs(g, i % 2 ? '#fff' : '#ecd3c4'); } g.restore(); sh(); fs(g, 0, C.ink); g.beginPath(); g.moveTo(-20, -19); g.quadraticCurveTo(-17, -28, -8, -31); fs(g, 0, '#fff', 4);
  },
  berry(g) {
    const one = (x, a, s) => { g.save(); g.translate(x, 0); g.rotate(a); g.scale(s, s); const o = () => soft(g, [[-9, 1], [-19, -7], [-17, -20], [-7, -32], [0, -35], [7, -32], [17, -20], [19, -7], [9, 1]]); o(); fs(g, '#e2364b', C.ink, 2.5); soft(g, [[-6, -3], [-12, -9], [-10, -19], [0, -28], [10, -19], [12, -9], [6, -3]]); fs(g, '#ff9da0'); soft(g, [[-3, -7], [-5, -13], [0, -21], [5, -13], [3, -7]]); fs(g, '#fff0ea'); g.fillStyle = '#ffd98a'; for (const [u, v] of [[-14, -9], [-13, -18], [-7, -27], [14, -9], [13, -18], [7, -27], [0, -31]]) { oval(g, u, v, 1.1, 1.7); g.fill(); } g.restore(); };
    one(-32, -0.09, 0.93); one(32, 0.09, 0.93); one(0, 0, 0.98);
  },
  cream(g) {
    soft(g, [[-32, -12], [-32, -30], [-16, -43], [0, -45], [16, -43], [32, -30], [32, -12], [0, -6]]); fs(g, '#a87bd0', C.ink); g.save(); g.clip(); oval(g, 14, -14, 26, 28); fs(g, '#9163bd'); oval(g, -5, -28, 24, 22); fs(g, '#a87bd0'); oval(g, -13, -33, 9, 5, -0.6); fs(g, '#d9bdf2'); g.fillStyle = '#7a4da6'; for (const [x, y] of [[8, -36], [20, -26], [-2, -21], [-20, -20], [12, -17]]) { oval(g, x, y, 1.8, 1.3); g.fill(); } g.restore();
    soft(g, [[-42, 0], [-44, -9], [-36, -15], [-27, -11], [-18, -16], [-8, -11], [2, -16], [12, -11], [22, -16], [31, -11], [40, -14], [44, -6], [40, 1], [0, 2]]); fs(g, '#b98fdd', C.ink);
  },
  wafer(g) {
    rr(g, -65, -15, 130, 15, 3); fs(g, '#e9a95c'); g.fillStyle = '#fff1cf'; g.fillRect(-64, -9, 128, 4); g.beginPath(); for (let x = -56; x < 64; x += 11) { g.moveTo(x, -14); g.lineTo(x, -10); g.moveTo(x + 5, -4); g.lineTo(x + 5, -1); } fs(g, 0, '#b87431', 1.8); rr(g, -65, -15, 130, 15, 3); fs(g, 0, C.ink);
  },
  milk(g, hw) {
    const w = hw || 48; g.beginPath(); g.moveTo(-w, 1); g.quadraticCurveTo(-w, -6, -w * 0.6, -6); g.lineTo(w * 0.6, -6); g.quadraticCurveTo(w, -6, w, 1);
    const d = [9, 17, 6, 13, 22, 8, 15, 7], n = d.length, st = 2 * w / n; for (let i = 0; i < n; i++) { const x = w - i * st; g.bezierCurveTo(x, d[i] + 4, x - st, d[i] + 4, x - st, i === n - 1 ? 1 : 2); } g.closePath(); fs(g, '#fff4d2', '#b98d62', 1.8); g.beginPath(); g.moveTo(-w * 0.7, -2.5); g.lineTo(w * 0.2, -2.5); fs(g, 0, '#fff', 2.4);
  }
};
const SPR = {}, SQ = 3, SP = 12;
const sprite = k => { if (SPR[k]) return SPR[k]; const T = TOP[k], w = T.hw * 2 + SP * 2 + 10, h = T.h + SP + 34, c = document.createElement('canvas'); c.width = w * SQ; c.height = h * SQ; const g = c.getContext('2d'); g.scale(SQ, SQ); g.translate(w / 2, T.h + SP); PAINT[k](g); return SPR[k] = { c, w, h, oy: T.h + SP }; };
const putTop = (g, k, x, y, a, s) => { const S = sprite(k); g.save(); g.translate(x, y); if (a) g.rotate(a); if (s) g.scale(s[0], s[1]); g.drawImage(S.c, -S.w / 2, -S.oy, S.w, S.h); g.restore(); };

/* 눈꽃 결 */
const FLK = (() => { const r = seeded(77), a = []; for (let i = 0; i < 300; i++) a.push({ u: r() * 2 - 1, v: Math.pow(r(), 1.5), a: (r() - 0.5) * 1.8, l: 5 + r() * 8, t: i % 3 }); return a; })();
const JIT = (() => { const r = seeded(21), a = []; for (let i = 0; i < COLS; i++) a.push((r() - 0.5) * 5); return a; })();
const heightAt = (b, u) => { const i = clamp((u + 1) / 2 * COLS - 0.5, 0, COLS - 1.001), j = Math.floor(i), f = i - j; return b.h[j] * (1 - f) + b.h[j + 1] * f; };
function drawMound(g, b, lite) {
  const col = ICEC[b.ice || 'milk'], k = b.sink(), y = i => -RIM - (b.h[i] > 0 ? b.h[i] * k + JIT[i] * Math.min(1, b.h[i] / 14) : b.h[i]);
  const line = () => { g.beginPath(); g.moveTo(-R - 1, -RIM + DIP); for (let i = 0; i < COLS; i++) { const x = (i + 0.5) / COLS * 2 * R - R, px = x - 2 * R / COLS; if (!i) g.lineTo(x, y(0)); else g.quadraticCurveTo(px, y(i - 1), (x + px) / 2, (y(i) + y(i - 1)) / 2); } g.lineTo(R + 1, -RIM + DIP); };
  line(); g.closePath(); fs(g, col[0]); if (lite) { line(); fs(g, 0, C.ink, 3); return; }
  g.save(); g.clip();
  for (let t = 0; t < 3; t++) { g.beginPath(); for (const f of FLK) { if (f.t !== t) continue; const h = heightAt(b, f.u) * k; if (h < 3) continue; const x = f.u * R * 0.98, yy = -RIM - h * (1 - f.v) + 4, c = Math.cos(f.a) * f.l, s = Math.sin(f.a) * f.l; g.moveTo(x - c / 2, yy - s / 2); g.quadraticCurveTo(x + s * 0.5, yy - c * 0.5, x + c / 2, yy + s / 2); } fs(g, 0, [col[1], col[2], col[1]][t], [1.6, 2.6, 2.4][t]); }
  g.restore(); line(); fs(g, 0, C.ink);
}
const BOWLS = [['#fffdf6', '#d43d48', '#e9dfcd'], ['#d7f0ef', '#2f8ba0', '#aed7da'], ['#bfe0c6', '#fffaf0', '#93c0a0'], ['#e8bf55', '#8f5f16', '#c4943a']];
function drawBowl(g, lv, melt) {
  const [a, b, d] = BOWLS[lv || 0], sh = () => { g.beginPath(); g.moveTo(-108, -RIM); g.bezierCurveTo(-104, -28, -70, -12, -40, -9); g.lineTo(-44, 0); g.lineTo(44, 0); g.lineTo(40, -9); g.bezierCurveTo(70, -12, 104, -28, 108, -RIM); g.closePath(); };
  sh(); fs(g, a); g.save(); g.clip(); g.beginPath(); g.moveTo(112, -RIM); g.bezierCurveTo(100, -20, 60, -8, 20, -6); g.lineTo(60, 4); g.lineTo(130, 0); g.closePath(); fs(g, d);
  g.beginPath(); g.moveTo(-110, -48); for (let x = -110; x < 110; x += 11) g.quadraticCurveTo(x + 5.5, -40, x + 11, -48); fs(g, 0, b, 3.4);
  g.fillStyle = b; g.font = '25px Gasoek, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('빙수', 0, -25); g.restore(); sh(); fs(g, 0, C.ink, 2.8);
  rr(g, -114, -RIM - 5, 228, 10, 5); fs(g, a, C.ink, 2.6); g.beginPath(); g.moveTo(-104, -RIM - 1); g.lineTo(-40, -RIM - 1); fs(g, 0, lv === 3 ? '#fff0b0' : '#ffffff', 2.6);
}
/* 그릇 하나를 통째로. 원점은 굽 바닥 */
function drawBingsu(g, b, o) {
  o = o || {}; const melt = b.used ? 1 - b.fresh : 0, col = ICEC[b.ice || 'milk'];
  if (melt > 0.12 && !o.lite) { oval(g, 0, 1, 46 + melt * 95, 3 + melt * 7); fs(g, col[0], col[3], 1.6); }
  if (b.used) drawMound(g, b, o.lite);
  drawBowl(g, o.lv);
  if (melt > 0.2 && !o.lite) { for (const [x, m] of [[-78, 0.2], [64, 0.32], [-34, 0.45], [96, 0.55], [18, 0.68]]) if (melt > m) { const l = (melt - m) * 60 + 8; rr(g, x - 4, -RIM - 2, 8, l, 4); fs(g, col[0], col[3], 1.4); } }
  const pl = b.places(o.sway || 0); let hw = 66;
  for (const p of pl.list) { const y = -RIM - p.y + 4, a = clamp((o.sway || 0) * 0.006 * (p.y / 100) + b.lean * 0.4, -0.25, 0.25); if (p.k === 'milk') { g.save(); g.translate(p.cx, y); g.rotate(a); PAINT.milk(g, hw * 0.9); g.restore(); } else { let s = null; if (p.p.sq > 0) s = [1 + p.p.sq * 0.16, 1 - p.p.sq * 0.24]; putTop(g, p.k, p.cx, y, a, s); hw = TOP[p.k].hw; } }
  return pl;
}
/* 주문표에 그릴 완성 예시 */
function sample(o) { const b = new Bowl(); b.ice = o.ice; for (let i = 0; i < COLS; i++) b.h[i] = domeAt(i, o.big); b.stack = o.layers.map(k => ({ k, d: 0, q: 1, perf: true })); return b; }

/* 제빙기. 원점은 얼음이 떨어지는 구멍, 아래로 drop만큼 내려가면 조리대 */
function drawMachine(g, o) {
  const m = o.lv || 0, body = ['#2f9a8c', '#2f7fa8', '#c23a48', '#3a3340'][m], hi = ['#6fc9b8', '#74b9db', '#ec7d80', '#7b6f86'][m], col = ICEC[o.ice || 'milk'], a = o.ang || 0;
  rr(g, 118, -176, 26, 176 + o.drop - 8, 8); fs(g, body, C.ink, 2.8); g.fillStyle = hi; g.fillRect(123, -160, 5, 150 + o.drop);
  rr(g, 74, o.drop - 14, 92, 14, 5); fs(g, body, C.ink, 2.8);
  /* 얼음 덩이 */
  rr(g, -43, -78, 86, 62, 7); fs(g, col[0]); g.save(); g.clip(); g.globalAlpha = 0.75; for (let i = 0; i < 4; i++) { const u = ((a * 0.16 + i / 4) % 1 + 1) % 1, x = Math.cos(u * Math.PI) * 46; g.fillStyle = i % 2 ? col[2] : col[1]; g.fillRect(x - 6, -80, 12, 66); } g.restore(); rr(g, -43, -78, 86, 62, 7); fs(g, 0, C.ink, 2.6);
  rr(g, -8, -150, 16, 66, 3); fs(g, C.steel, C.ink, 2.4); g.beginPath(); for (let y = -144; y < -90; y += 8) { g.moveTo(-7, y + (a * 6 % 8)); g.lineTo(7, y + 4 + (a * 6 % 8)); } fs(g, 0, C.steelD, 2);
  rr(g, -36, -90, 72, 13, 5); fs(g, C.steelD, C.ink, 2.4);
  /* 칼판 */
  poly(g, [[-66, -17], [130, -17], [130, -4], [30, -4], [18, 5], [-18, 5], [-30, -4], [-66, -4]]); fs(g, C.steel, C.ink, 2.8); g.fillStyle = '#fff'; g.fillRect(-60, -14, 150, 3);
  /* 머리 */
  rr(g, -52, -188, 196, 44, 15); fs(g, body, C.ink, 2.8); g.fillStyle = hi; rr(g, -40, -182, 150, 6, 3); g.fill();
  rr(g, -38, -171, 96, 21, 4); fs(g, C.paper, C.ink, 2); g.fillStyle = C.redD; g.font = '14px Gasoek, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('눈꽃 ' + (m + 1) + '호', 10, -159.5);
  /* 바퀴 */
  g.save(); g.translate(100, -164); g.rotate(a); g.beginPath(); g.arc(0, 0, 36, 0, 7); fs(g, 0, C.ink, 12); fs(g, 0, C.steel, 7); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.571) * 33, Math.sin(i * 1.571) * 33); } fs(g, 0, C.ink, 7); fs(g, 0, C.steel, 3); oval(g, 0, 0, 8, 8); fs(g, C.red, C.ink, 2.4); oval(g, 0, -36, 9, 9); fs(g, C.red, C.ink, 2.4); g.restore();
  if (o.dark) { rr(g, 58, -112, 46, 24, 5); fs(g, '#ffd95a', C.ink, 2.4); g.fillStyle = C.ink; g.font = '700 14px Plex, sans-serif'; g.fillText('정전', 81, -99.5); }
}

/* 사람. 원점은 창틀, 키 약 120 */
function face(g, mood, y, o) {
  o = o || {}; const dx = o.dx || 11, t = o.t || 0, blink = (t % 3.4) < 0.12; g.fillStyle = C.ink;
  if (mood === 'happy') { g.beginPath(); g.arc(-dx, y + 1, 4.5, Math.PI, 0); g.moveTo(dx + 4.5, y + 1); g.arc(dx, y + 1, 4.5, 0, Math.PI, true); fs(g, 0, C.ink, 2.6); }
  else { for (const s of [-1, 1]) { oval(g, s * dx, y, 2.9, blink ? 0.7 : 3.8); g.fill(); } if (mood !== 'ok') { const k = mood === 'mad' ? 4 : 1.5; g.beginPath(); g.moveTo(-dx - 6, y - 9 - (k > 2 ? 2 : 0)); g.lineTo(-dx + 5, y - 9 + k); g.moveTo(dx + 6, y - 9 - (k > 2 ? 2 : 0)); g.lineTo(dx - 5, y - 9 + k); fs(g, 0, C.ink, 2.6); } }
  const my = y + (o.my || 12); if (mood === 'happy') { g.beginPath(); g.arc(0, my - 2, 7.500, 0, Math.PI); g.closePath(); fs(g, '#b8323f', C.ink, 2.2); } else { g.beginPath(); if (mood === 'ok') { g.arc(0, my - 3, 5, 0.3, Math.PI - 0.3); } else if (mood === 'bored') { g.moveTo(-5, my); g.lineTo(5, my); } else { g.arc(0, my + 5, 6, Math.PI + 0.3, -0.3); } fs(g, 0, C.ink, 2.4); }
  if (!o.fur) { g.fillStyle = mood === 'mad' ? 'rgba(220,60,60,.45)' : 'rgba(240,120,110,.4)'; oval(g, -dx - 7, y + 8, 5, 3); g.fill(); oval(g, dx + 7, y + 8, 5, 3); g.fill(); }
  if (mood === 'mad') { g.beginPath(); g.moveTo(24, y - 26); g.lineTo(30, y - 20); g.moveTo(31, y - 28); g.lineTo(24, y - 18); fs(g, 0, C.red, 3); }
}
const torso = (g, w, h, c, d) => { g.beginPath(); g.moveTo(-w, 6); g.quadraticCurveTo(-w, -h, -w * 0.45, -h); g.lineTo(w * 0.45, -h); g.quadraticCurveTo(w, -h, w, 6); g.closePath(); fs(g, c, C.ink); if (d) { g.save(); g.clip(); d(); g.restore(); g.beginPath(); g.moveTo(-w, 6); g.quadraticCurveTo(-w, -h, -w * 0.45, -h); g.lineTo(w * 0.45, -h); g.quadraticCurveTo(w, -h, w, 6); fs(g, 0, C.ink); } };
const headR = (g, y, a, b, c) => { oval(g, -a, y + 3, 5, 6.5); fs(g, c || C.skin, C.ink, 2.2); oval(g, a, y + 3, 5, 6.5); fs(g, c || C.skin, C.ink, 2.2); soft(g, [[-a * 0.75, y - b], [-a * 1.12, y - b * 0.35], [-a * 1.06, y + b * 0.55], [-a * 0.55, y + b * 1.08], [a * 0.55, y + b * 1.08], [a * 1.06, y + b * 0.55], [a * 1.12, y - b * 0.35], [a * 0.75, y - b]]); fs(g, c || C.skin, C.ink); };
const PEOPLE = {
  granny(g, m, t) { torso(g, 42, 40, '#c65b8a', () => { for (const [x, y] of [[-28, -14], [-12, -26], [10, -10], [26, -22], [-6, -4], [32, -4]]) { g.fillStyle = '#ffd9e4'; for (let i = 0; i < 5; i++) { oval(g, x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 2.6, 2.6); g.fill(); } g.fillStyle = C.mango; oval(g, x, y, 2, 2); g.fill(); } }); headR(g, -66, 26, 25); g.fillStyle = '#cfc9cf'; const pf = [[-27, -72], [-26, -86], [-15, -96], [0, -99], [15, -96], [26, -86], [27, -72], [-9, -90], [9, -90]]; for (const [x, y] of pf) { oval(g, x, y, 11, 10); fs(g, '#d8d2d8', C.ink, 2.2); } for (const [x, y] of pf) { oval(g, x, y, 9.6, 8.6); fs(g, '#d8d2d8'); g.beginPath(); g.arc(x, y, 4, 0.5, 3.6); fs(g, 0, '#a9a1ab', 1.8); } face(g, m, -64, { t }); g.beginPath(); g.arc(-11, -63, 8.5, 0, 7); g.moveTo(19.5, -63); g.arc(11, -63, 8.5, 0, 7); g.moveTo(-2.5, -63); g.lineTo(2.5, -63); fs(g, 0, '#8a5a2b', 2); },
  kid(g, m, t) { g.save(); g.scale(0.9, 0.9); torso(g, 34, 36, '#ffd24a', () => { g.fillStyle = '#2f7fa8'; g.fillRect(-27, -50, 11, 70); g.fillRect(16, -50, 11, 70); }); headR(g, -62, 27, 26); g.beginPath(); g.moveTo(-31, -58); g.quadraticCurveTo(-36, -100, 0, -100); g.quadraticCurveTo(36, -100, 31, -58); g.quadraticCurveTo(26, -76, 20, -76); g.lineTo(-20, -76); g.quadraticCurveTo(-26, -76, -31, -58); g.closePath(); fs(g, '#3b2a33', C.ink); face(g, m, -60, { t, dx: 11 }); g.fillStyle = C.ink; g.fillRect(-3, -40, 4, 3); g.restore(); },
  office(g, m, t) { torso(g, 42, 42, '#f3f6fa', () => { poly(g, [[-6, -44], [6, -44], [9, 6], [-9, 6]]); fs(g, '#2f7fa8'); g.beginPath(); g.moveTo(-20, -44); g.lineTo(-10, -4); g.moveTo(20, -44); g.lineTo(-6, -4); fs(g, 0, '#d43d48', 2.6); rr(g, -18, -6, 20, 14, 2); fs(g, '#fff', C.ink, 1.8); }); headR(g, -68, 25, 26); g.beginPath(); g.moveTo(-28, -66); g.quadraticCurveTo(-34, -102, -4, -102); g.quadraticCurveTo(32, -104, 28, -66); g.quadraticCurveTo(24, -82, 14, -84); g.quadraticCurveTo(-8, -84, -14, -92); g.quadraticCurveTo(-24, -84, -28, -66); g.closePath(); fs(g, '#4b3530', C.ink); face(g, m, -66, { t }); g.beginPath(); g.moveTo(-15, -59); g.lineTo(-7, -59); g.moveTo(7, -59); g.lineTo(15, -59); fs(g, 0, '#c99a86', 2); },
  rider(g, m, t) { torso(g, 44, 42, '#38424c', () => { g.fillStyle = '#ffcf3a'; g.fillRect(-60, -18, 120, 7); }); headR(g, -66, 25, 25); g.beginPath(); g.moveTo(-33, -56); g.quadraticCurveTo(-38, -106, 0, -106); g.quadraticCurveTo(38, -106, 33, -56); g.lineTo(26, -50); g.quadraticCurveTo(27, -80, 18, -81); g.lineTo(-18, -81); g.quadraticCurveTo(-27, -80, -26, -50); g.closePath(); fs(g, '#e8643c', C.ink); g.beginPath(); g.moveTo(-24, -92); g.quadraticCurveTo(0, -104, 24, -92); fs(g, 0, '#fff', 4); rr(g, -27, -87, 54, 9, 4); fs(g, '#53616b', C.ink, 2.2); face(g, m, -63, { t }); g.beginPath(); g.moveTo(-25, -50); g.quadraticCurveTo(0, -34, 25, -50); fs(g, 0, C.ink, 2.6); },
  jock(g, m, t) { torso(g, 52, 46, '#f6f1e4', () => { poly(g, [[-24, -50], [24, -50], [0, -14]]); fs(g, C.skin, C.ink, 2); g.beginPath(); g.moveTo(-26, -50); g.lineTo(8, 0); g.moveTo(26, -50); g.lineTo(-8, 0); fs(g, 0, C.ink, 9); fs(g, 0, '#fffdf6', 5.5); g.fillStyle = '#2b2230'; g.fillRect(-60, -3, 120, 12); }); rr(g, -14, -56, 28, 18, 5); fs(g, C.skinD); headR(g, -74, 26, 26); g.beginPath(); g.moveTo(-27, -78); g.quadraticCurveTo(-30, -106, 0, -106); g.quadraticCurveTo(30, -106, 27, -78); g.lineTo(20, -90); g.lineTo(-20, -90); g.closePath(); fs(g, '#2b2230', C.ink); face(g, m, -72, { t }); rr(g, 6, -86, 12, 6, 2); fs(g, '#ffe9c8', C.ink, 1.4); },
  poet(g, m, t) { g.beginPath(); g.moveTo(-32, -10); g.quadraticCurveTo(-40, -96, 0, -96); g.quadraticCurveTo(40, -96, 32, -10); g.closePath(); fs(g, '#7a4a32', C.ink); torso(g, 38, 38, '#5f8a5a'); headR(g, -66, 24, 25); g.beginPath(); g.moveTo(-27, -62); g.quadraticCurveTo(-26, -90, 0, -88); g.quadraticCurveTo(26, -90, 27, -62); g.quadraticCurveTo(18, -76, 0, -79); g.quadraticCurveTo(-18, -76, -27, -62); g.closePath(); fs(g, '#7a4a32', C.ink, 2.2); g.save(); g.translate(4, -92); g.rotate(0.14); oval(g, 0, 0, 33, 11); fs(g, C.red, C.ink); g.fillStyle = C.ink; g.fillRect(-2, -16, 4, 7); g.restore(); face(g, m, -64, { t, dx: 10 }); g.beginPath(); g.moveTo(-26, -38); g.quadraticCurveTo(0, -26, 26, -38); fs(g, 0, C.ink, 14); fs(g, 0, C.mango, 9.5); },
  cat(g, m, t) { const fl = Math.sin(t * 2.3) * 3; g.beginPath(); g.moveTo(30, 6); g.bezierCurveTo(62, -4, 50 + fl, -40, 60 + fl, -50); fs(g, 0, C.ink, 14); fs(g, 0, '#f09a3e', 9); torso(g, 34, 40, '#f2a24a', () => { oval(g, 0, -4, 16, 26); fs(g, '#fff1dc'); }); poly(g, [[-32, -70], [-30, -106], [-8, -90]]); fs(g, '#f2a24a', C.ink); poly(g, [[32, -70], [30, -106], [8, -90]]); fs(g, '#f2a24a', C.ink); poly(g, [[-27, -80], [-26, -97], [-15, -88]]); fs(g, '#ffb9b0'); poly(g, [[27, -80], [26, -97], [15, -88]]); fs(g, '#ffb9b0'); soft(g, [[-22, -92], [-38, -72], [-36, -48], [-16, -36], [16, -36], [36, -48], [38, -72], [22, -92]]); fs(g, '#f2a24a', C.ink); g.beginPath(); g.moveTo(-7, -90); g.lineTo(-6, -80); g.moveTo(0, -91); g.lineTo(0, -78); g.moveTo(7, -90); g.lineTo(6, -80); fs(g, 0, '#c26a1e', 3.4); oval(g, 0, -51, 16, 10); fs(g, '#fff1dc'); face(g, m, -64, { t, dx: 14, my: 14, fur: 1 }); poly(g, [[-4, -57], [4, -57], [0, -53]]); fs(g, '#e2646a', C.ink, 1.6); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 20, -53); g.lineTo(s * 40, -57); g.moveTo(s * 20, -49); g.lineTo(s * 40, -47); } fs(g, 0, C.ink, 1.6); },
  judge(g, m, t) { torso(g, 44, 42, '#4a4f73', () => { poly(g, [[-14, -46], [14, -46], [0, 0]]); fs(g, '#fff', C.ink, 2); }); poly(g, [[0, -36], [-13, -43], [-13, -29]]); fs(g, C.red, C.ink, 2); poly(g, [[0, -36], [13, -43], [13, -29]]); fs(g, C.red, C.ink, 2); headR(g, -68, 25, 26); for (const s of [-1, 1]) { soft(g, [[s * 28, -60], [s * 31, -80], [s * 20, -94], [s * 18, -80]]); fs(g, '#e8e4ea', C.ink, 2.2); } face(g, m, -68, { t, my: 16 }); g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(-8, -66, -17, -57); g.quadraticCurveTo(-7, -54, 0, -57); g.quadraticCurveTo(7, -54, 17, -57); g.quadraticCurveTo(8, -66, 0, -60); fs(g, '#e8e4ea', C.ink, 1.8); g.save(); g.translate(34, -10); g.rotate(0.12); rr(g, -12, -20, 26, 32, 3); fs(g, C.wood, C.ink, 2.2); g.fillStyle = '#fff'; g.fillRect(-8, -15, 18, 24); g.restore(); }
};
