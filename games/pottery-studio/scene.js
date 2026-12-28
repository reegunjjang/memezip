'use strict';
/* 작업대와 가마 배경, 불꽃, 온도표를 캔버스에 그린다 */
const SIGN = '"Studio Sign"', BODY = '"Studio Text"';
const C = { wall: '#204a45', wall2: '#2a5a53', deep: '#17342f', ink: '#17302d', paper: '#f3f5f0', wood: '#c98f4f', wood2: '#93602f', wood3: '#6d4522', gold: '#f3b62e', flame: '#e5532d', mint: '#8fd3b4', blue: '#3b7fc4', brick: '#a9553b', brick2: '#8b4330' };
const oval = (g, x, y, a, b, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = f; g.fill(); };
const label = (g, s, x, y, size, col, font = BODY, align = 'center', weight = 700) => { g.font = `${font === SIGN ? '' : weight + ' '}${size}px ${font}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };

function tools(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round';
  g.fillStyle = C.wood2; g.fillRect(-64, -6, 128, 9);
  const peg = (px) => { g.fillStyle = '#e8d3ae'; g.beginPath(); g.arc(px, 0, 3.2, 0, TAU); g.fill(); };
  g.fillStyle = '#c1854a'; g.fillRect(-51, 8, 6, 42); g.strokeStyle = '#cfd8d5'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(-48, 62, 8, 12, 0, 0, TAU); g.stroke(); peg(-48);
  g.fillStyle = '#b5713a'; g.beginPath(); g.ellipse(-14, 36, 11, 21, 0.15, 0, TAU); g.fill(); g.fillStyle = C.wall2; g.beginPath(); g.arc(-15, 25, 3.5, 0, TAU); g.fill(); g.strokeStyle = '#d9c39b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15, 24); g.lineTo(-14, 0); g.stroke(); peg(-14);
  g.strokeStyle = '#cfd8d5'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(15, 14); g.quadraticCurveTo(20, 62, 27, 14); g.stroke(); g.fillStyle = '#e5532d'; g.fillRect(12, 6, 5, 14); g.fillRect(25, 6, 5, 14); peg(21);
  g.fillStyle = '#d9a25e'; g.fillRect(48, 6, 6, 40); g.fillStyle = '#e8ddc8'; g.beginPath(); g.moveTo(45, 46); g.lineTo(57, 46); g.quadraticCurveTo(57, 62, 51, 68); g.quadraticCurveTo(45, 62, 45, 46); g.fill(); peg(51);
  g.restore();
}
function shelf(g, x, y, w, S, picks) {
  g.fillStyle = C.wood3; g.fillRect(x, y, w, 9 * S); g.fillStyle = C.wood2; g.fillRect(x, y, w, 5 * S);
  picks.forEach((n, i) => { const s = STAGES[n]; outline(g, s.r, s.H, x + w * (i + 0.5) / picks.length, y - 3 * S, S * 0.42); g.fillStyle = ['#38716a', '#3f7b72', '#336860'][i % 3]; g.fill(); });
}
/* 물레질과 유약칠에 쓰는 방 */
function room(g, w, h, v) {
  g.fillStyle = C.wall; g.fillRect(0, 0, w, h);
  g.fillStyle = C.wall2; const lx = v.cx - 150 * v.S, lt = v.by - 235 * v.S;
  for (const [dx, dy] of [[0, 0], [66, 0], [0, 84], [66, 84]]) { const x = lx + (dx + dy * 0.28) * v.S, y = lt + dy * v.S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 58 * v.S, y); g.lineTo(x + 79 * v.S, y + 76 * v.S); g.lineTo(x + 21 * v.S, y + 76 * v.S); g.fill(); }
  if (w > 262 * v.S + 170) {
    const side = v.cx - 135 * v.S;
    shelf(g, 0, v.by - 118 * v.S, side, v.S, side > 260 ? [3, 7, 0] : [3, 7]); shelf(g, w - side, v.by - 118 * v.S, side, v.S, side > 260 ? [8, 4, 5] : [8, 4]); if (v.by - 285 * v.S > 56) tools(g, side / 2, v.by - 285 * v.S, v.S * 0.6);
  } else if (v.by - 150 * v.S > 96) tools(g, w - 60 * v.S * 0.62, Math.max(96, v.by - 232 * v.S), v.S * 0.5);
  const ty = v.by - 12 * v.S; g.fillStyle = C.wood; g.fillRect(0, ty, w, h - ty); g.fillStyle = '#dba662'; g.fillRect(0, ty, w, 4 * v.S);
  g.strokeStyle = 'rgba(109,69,34,.35)'; g.lineWidth = Math.max(1, v.S * 0.8);
  for (let i = 1; i < 6; i++) { const y = ty + 4 * v.S + i * i * 3.1 * v.S; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3 * v.S, w * 0.6, y - 3 * v.S, w, y + v.S); g.stroke(); }
}
function wheelDisc(g, v, rot, small) {
  const S = v.S, a = small ? 74 : 104, y = v.by;
  if (!small) { oval(g, v.cx, y + 17 * S, 127 * S, 38 * S, 'rgba(60,34,14,.4)'); oval(g, v.cx, y + 11 * S, 124 * S, 37 * S, '#2c6f80'); oval(g, v.cx, y + 5 * S, 124 * S, 37 * S, '#4f9aa9'); oval(g, v.cx, y + 6 * S, 116 * S, 33 * S, '#235b69'); } else oval(g, v.cx, y + 14 * S, 84 * S, 25 * S, 'rgba(60,34,14,.4)');
  oval(g, v.cx, y + 8 * S, a * S, a * TILT * S, '#66736f'); oval(g, v.cx, y, a * S, a * TILT * S, '#a9b5b0'); oval(g, v.cx, y, (a - 4) * S, (a - 4) * TILT * S, '#98a5a0');
  g.strokeStyle = 'rgba(40,60,56,.35)'; g.lineWidth = S; for (const k of [0.45, 0.62, 0.8]) { g.beginPath(); g.ellipse(v.cx, y, a * k * S, a * k * TILT * S, 0, 0, TAU); g.stroke(); }
  for (let i = 0; i < 3; i++) { const t = -rot + i * TAU / 3, x = v.cx + Math.cos(t) * a * 0.9 * S, yy = y + Math.sin(t) * a * 0.9 * TILT * S; oval(g, x, yy, 4 * S, 1.7 * S, i ? '#7f5a43' : C.gold); }
}
function rib(g, x, y, S, dir) { // 도개(나무 칼)
  g.save(); g.translate(x, y); g.scale(dir, 1); g.fillStyle = C.wood3; g.beginPath(); g.ellipse(17 * S, 1.5 * S, 17 * S, 11 * S, -0.12, 0, TAU); g.fill(); g.fillStyle = '#e2ad68'; g.beginPath(); g.ellipse(17 * S, 0, 17 * S, 10 * S, -0.12, 0, TAU); g.fill(); g.fillStyle = C.wood3; g.beginPath(); g.arc(23 * S, -1 * S, 2.6 * S, 0, TAU); g.fill(); g.restore();
}
function brush(g, x, y, S, rgb, on) {
  g.save(); g.translate(x, y); g.rotate(0.62); g.fillStyle = C.wood3; g.fillRect(-3.4 * S, -78 * S, 6.8 * S, 56 * S); g.fillStyle = '#d9d2c2'; g.fillRect(-7 * S, -25 * S, 14 * S, 9 * S);
  g.fillStyle = '#efe3cb'; g.beginPath(); g.moveTo(-7.5 * S, -16 * S); g.lineTo(7.5 * S, -16 * S); g.quadraticCurveTo(9 * S, -3 * S, on ? 5 * S : 1 * S, 3 * S); g.quadraticCurveTo(-7 * S, 1 * S, -7.5 * S, -16 * S); g.fill();
  g.fillStyle = `rgb(${rgb.map((c) => c | 0)})`; g.beginPath(); g.moveTo(-8 * S, -9 * S); g.lineTo(8 * S, -9 * S); g.quadraticCurveTo(8 * S, -2 * S, on ? 5 * S : 1 * S, 3 * S); g.quadraticCurveTo(-7 * S, 1 * S, -8 * S, -9 * S); g.fill(); g.restore();
}
function tape(g, v, r, H, a, b) { // 비워 둘 띠
  const S = v.S, n = 8; g.beginPath();
  const rr = (t) => radiusAt(r, H, t * H) + 0.6, yy = (t) => v.by - t * H * UP * S;
  g.ellipse(v.cx, yy(b), rr(b) * S, rr(b) * TILT * S, 0, 0, Math.PI);
  for (let i = 1; i <= n; i++) { const t = lerp(b, a, i / n); g.lineTo(v.cx - rr(t) * S, yy(t)); }
  g.ellipse(v.cx, yy(a), rr(a) * S, rr(a) * TILT * S, 0, Math.PI, 0, true);
  for (let i = 1; i <= n; i++) { const t = lerp(a, b, i / n); g.lineTo(v.cx + rr(t) * S, yy(t)); }
  g.closePath(); g.fillStyle = 'rgba(59,127,196,.5)'; g.fill(); g.strokeStyle = '#d5ebff'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
}

/* 가마 */
function kilnBack(g, w, h, k) {
  g.fillStyle = C.deep; g.fillRect(0, 0, w, h);
  const { x, y, s } = k, B = (px, py, pw, ph, f) => { g.fillStyle = f; g.fillRect(x + px * s, y + py * s, pw * s, ph * s); };
  g.fillStyle = '#20443e'; g.fillRect(0, y + 142 * s, w, h);
  B(40, -260, 34, 170, '#7d3d2c'); B(36, -110, 42, 10, '#5f2d20');
  g.save(); g.beginPath(); g.moveTo(x - 128 * s, y + 146 * s); g.lineTo(x - 128 * s, y - 10 * s); g.bezierCurveTo(x - 128 * s, y - 150 * s, x + 128 * s, y - 150 * s, x + 128 * s, y - 10 * s); g.lineTo(x + 128 * s, y + 146 * s); g.closePath(); g.fillStyle = '#6a3426'; g.fill(); g.clip();
  let n = 3; for (let r = 0; r < 19; r++) for (let c = -5; c < 6; c++) { n = (n * 73 + 41) % 101; g.fillStyle = [C.brick, '#b4614a', '#9c4b34', C.brick2][n % 4]; const bx = x + (c * 28 + (r % 2 ? 0 : 14)) * s, by = y + (146 - (r + 1) * 14.6) * s; g.fillRect(bx, by, 26 * s, 12.6 * s); }
  g.restore();
  g.lineWidth = 15 * s; g.strokeStyle = '#4a4f50'; arch(g, x, y, s, 0); g.stroke(); g.lineWidth = 4 * s; g.strokeStyle = '#7b8482'; arch(g, x, y, s, 5); g.stroke();
}
function arch(g, x, y, s, o) { const a = 74 + o; g.beginPath(); g.moveTo(x - a * s, y + (96 + o) * s); g.lineTo(x - a * s, y - 6 * s); g.bezierCurveTo(x - a * s, y - (104 + o) * s, x + a * s, y - (104 + o) * s, x + a * s, y - 6 * s); g.lineTo(x + a * s, y + (96 + o) * s); g.closePath(); }
const mixCol = (T) => { const st = [[0, [26, 17, 16]], [0.25, [82, 20, 14]], [0.5, [176, 48, 18]], [0.75, [238, 122, 30]], [1.05, [255, 214, 120]]]; let i = 0; while (i < 3 && T > st[i + 1][0]) i++; const t = clamp((T - st[i][0]) / (st[i + 1][0] - st[i][0]), 0, 1); return st[i][1].map((v, c) => lerp(v, st[i + 1][1][c], t)); };
let glow = null;
function glowSprite() { if (glow) return glow; glow = document.createElement('canvas'); glow.width = glow.height = 64; const g = glow.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,220,130,.95)'); a.addColorStop(0.35, 'rgba(255,140,40,.55)'); a.addColorStop(1, 'rgba(220,50,10,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return glow; }

/* 온도표: 띠 안에 점을 붙들어 둔다 */
function chart(g, b, f, time) {
  const { x, y, w, h } = b; g.save(); g.beginPath(); g.roundRect(x, y, w, h, 10); g.fillStyle = '#0f2623'; g.fill(); g.clip();
  const L = x + 46, W = w - 46, now = L + W * 0.3, span = 7.5, X = (t) => now + (t - f.t) * W * 0.7 / span, Y = (T) => y + h - 12 - clamp(T, 0, 1.08) / 1.08 * (h - 44);
  g.font = `700 12px ${BODY}`; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const T of [0.25, 0.5, 0.75, 1]) { g.fillStyle = 'rgba(243,245,240,.09)'; g.fillRect(L, Y(T), W, 1); g.fillStyle = '#a9c4bc'; g.fillText(String(Math.round(T * 1300)), L - 7, Y(T)); }
  g.save(); g.beginPath(); g.rect(L, y, W, h); g.clip();
  const t0 = f.t - span * 0.45, t1 = f.t + span + 0.3; g.beginPath();
  for (let t = t0; t <= t1; t += 0.15) g.lineTo(X(t), Y(f.mid(t) + f.half)); for (let t = t1; t >= t0; t -= 0.15) g.lineTo(X(t), Y(f.mid(t) - f.half));
  g.closePath(); g.fillStyle = f.inside ? 'rgba(143,211,180,.5)' : 'rgba(143,211,180,.3)'; g.fill(); g.strokeStyle = C.mint; g.lineWidth = 2; g.stroke();
  for (const [p, n] of [[0, '예열'], [0.32, '본불'], [0.56, '뜸 들이기'], [0.78, '식히기']]) { const px = X(p * f.dur); g.fillStyle = 'rgba(243,245,240,.3)'; g.fillRect(px, y + 6, 1.5, 20); g.fillStyle = C.paper; g.textAlign = 'left'; g.font = `700 13px ${BODY}`; g.fillText(n, px + 7, y + 16); }
  for (const e of f.gusts) { const px = X(e.t); g.fillStyle = 'rgba(229,83,45,.85)'; g.beginPath(); g.roundRect(px - 2, y + 30, 44, 19, 5); g.fill(); g.fillStyle = '#fff'; g.font = `700 12px ${BODY}`; g.textAlign = 'center'; g.fillText(e.d > 0 ? '바람 ↑' : '바람 ↓', px + 20, y + 40); }
  g.beginPath(); f.trace.forEach(([t, T]) => g.lineTo(X(t), Y(T))); g.lineTo(now, Y(f.T)); g.strokeStyle = C.gold; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = 'rgba(243,245,240,.35)'; g.fillRect(now - 0.75, y + 28, 1.5, h);
  const py = Y(f.T); if (!f.inside) oval(g, now, py, 15 + Math.sin(time * 14) * 3, 15 + Math.sin(time * 14) * 3, 'rgba(229,83,45,.45)'); oval(g, now, py, 9.5, 9.5, f.inside ? C.gold : C.flame); oval(g, now, py, 4, 4, '#fff');
  g.restore(); g.restore();
}
