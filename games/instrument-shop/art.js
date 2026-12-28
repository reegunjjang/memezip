'use strict';
/* 악기 그림. 전부 벡터로 그린다 */
const Art = (() => {
  const WOOD = {
    koa: { b: '#c9702b', d: '#8a4216', l: '#eda252', neck: '#a5571f', head: '#7d3b14', trim: '#fff1cf', fb: '#4a2a1d' },
    pink: { b: '#f2849b', d: '#c4506c', l: '#ffb7c4', neck: '#dba364', head: '#f2849b', trim: '#fff', fb: '#5b3527' },
    spruce: { b: '#eebb66', d: '#c58432', l: '#ffdf9f', neck: '#a5622c', head: '#6b3517', trim: '#5a2b15', fb: '#3b241d' },
    sunburst: { b: '#ee9a35', d: '#5a1d10', l: '#ffcf62', neck: '#8d4a22', head: '#2b1713', trim: '#fff1cf', fb: '#2f1e1a', burst: 1 },
    ebony: { b: '#2c3a42', d: '#121b21', l: '#4f626c', neck: '#8d5426', head: '#1c262c', trim: '#f4ead2', fb: '#38241c' },
    amber: { b: '#cf6722', d: '#7d300c', l: '#f39d45', neck: '#d58b45', head: '#b9561b', trim: '#4b1c08', fb: '#191a20', burst: 1 },
    cherry: { b: '#a5341d', d: '#5a130c', l: '#d9653a', neck: '#c4743a', head: '#94301b', trim: '#3b0d07', fb: '#17181d', burst: 1 },
    paul: { b: '#c98d4e', d: '#8a5526', l: '#e8b67a', neck: '#6d3517', head: '#6d3517', trim: '#fff1cf', fb: '#c98d4e', cord: '#2f9e8f' },
    aged: { b: '#9c5e30', d: '#5c3015', l: '#c58550', neck: '#3d1d10', head: '#3d1d10', trim: '#f6dfb0', fb: '#9c5e30', cord: '#c9365a' },
    bamboo: { b: '#e3b765', d: '#a8792c', l: '#f8dc9a', neck: '#7a2f1c', head: '#7a2f1c', trim: '#f8e7b8', fb: '#e3b765' },
  };
  const INK = '#101a3c';
  const nx = (I, i) => I.n === 1 ? 0 : -I.nutW / 2 + i * I.nutW / (I.n - 1), bx = (I, i) => -I.brW / 2 + i * I.brW / (I.n - 1);
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const lin = (g, x0, y0, x1, y1, ...c) => { const a = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => a.addColorStop(i / (c.length - 1), v)); return a; };
  /* 오른쪽 반쪽 곡선을 좌우로 뒤집어 완성 */
  function mirror(g, start, seg) { g.beginPath(); g.moveTo(0, start); for (const s of seg) s.length === 2 ? g.lineTo(...s) : g.bezierCurveTo(...s); const pts = [[0, start]]; for (const s of seg) pts.push(...(s.length === 2 ? [s] : [[s[0], s[1]], [s[2], s[3]], [s[4], s[5]]])); let k = pts.length - 1; for (let j = seg.length - 1; j >= 0; j--) { if (seg[j].length === 2) { k--; g.lineTo(-pts[k][0], pts[k][1]); } else { const [a, b, c] = [pts[k - 1], pts[k - 2], pts[k - 3]]; k -= 3; g.bezierCurveTo(-a[0], a[1], -b[0], b[1], -c[0], c[1]); } } g.closePath(); }
  function grain(g, x, y, w, h, col, n, seed = 7) { const R = rng(seed); g.strokeStyle = col; g.lineWidth = 1.3; for (let i = 0; i < n; i++) { const px = x + (i + R() * 0.8) * w / n, a = (R() - 0.5) * w * 0.05; g.beginPath(); g.moveTo(px, y); g.bezierCurveTo(px + a, y + h * 0.33, px - a, y + h * 0.66, px + a * 0.5, y + h); g.stroke(); } }

  function acoustic(g, I, W, top, bot, k, holeY, holeR) {
    const H = bot - top, Y = v => top + v * H, X = v => v * k;
    const path = () => mirror(g, Y(0), [[X(95), Y(-0.012), X(168), Y(0.03), X(172), Y(0.18)], [X(174), Y(0.29), X(134), Y(0.32), X(134), Y(0.41)], [X(134), Y(0.5), X(230), Y(0.53), X(230), Y(0.73)], [X(230), Y(0.92), X(130), Y(1), 0, Y(1)]]);
    g.save(); g.translate(0, 14); path(); g.fillStyle = W.d; g.fill(); g.restore();   /* 옆판 */
    path(); g.fillStyle = W.b; g.fill(); g.save(); g.clip();
    if (W.burst) { const r = g.createRadialGradient(0, Y(0.62), 30, 0, Y(0.62), 300 * k); r.addColorStop(0, W.l); r.addColorStop(0.55, W.b); r.addColorStop(1, W.d); g.fillStyle = r; } else g.fillStyle = lin(g, -230 * k, top, 230 * k, bot, W.l, W.b, W.b, W.d); g.fillRect(-240 * k, top - 10, 480 * k, H + 20);
    g.globalAlpha = 0.22; grain(g, -235 * k, top, 470 * k, H, W.d, 34 * k | 0); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(-120 * k, Y(0.72), 26 * k, 130 * k, 0.12, 0, 7); g.fill(); g.restore();
    path(); g.lineWidth = 7; g.strokeStyle = W.trim; g.stroke(); path(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    if (holeR > 50) { g.fillStyle = '#3a1a10'; g.beginPath(); g.moveTo(holeR * 0.72, holeY - holeR * 0.7); g.bezierCurveTo(holeR * 1.9, holeY - holeR * 0.7, holeR * 2.35, holeY + holeR * 1.3, holeR * 1.55, holeY + holeR * 1.75); g.bezierCurveTo(holeR, holeY + holeR * 1.8, holeR * 1.1, holeY + holeR, holeR * 0.7, holeY + holeR * 0.72); g.fill(); }
    for (const [r, c, w] of [[holeR + 13, W.trim, 3], [holeR + 8, INK, 5], [holeR + 3, W.trim, 3]]) { g.beginPath(); g.arc(0, holeY, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    g.beginPath(); g.arc(0, holeY, holeR, 0, 7); g.fillStyle = '#1b0f0c'; g.fill(); g.save(); g.clip(); g.fillStyle = '#4a2a1b'; g.fillRect(-holeR, holeY + holeR * 0.45, holeR * 2, holeR); g.restore();
    /* 브릿지 판 */
    const w = I.brW / 2 + 40; g.fillStyle = 'rgba(16,26,60,.3)'; rr(g, -w + 2, I.brY - 11, w * 2, 50, 12); g.fill(); g.fillStyle = W.fb; mirror(g, I.brY - 16, [[I.brW / 2 + 12, I.brY - 16], [w - 12, I.brY - 8, w, I.brY - 4, w, I.brY + 8], [w, I.brY + 20, w - 12, I.brY + 26, I.brW / 2 + 12, I.brY + 34], [0, I.brY + 34]]); g.fill();
    for (let i = 0; i < I.n; i++) { g.fillStyle = '#fff6df'; g.beginPath(); g.arc(bx(I, i), I.brY + I.tail, 4.6, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(bx(I, i), I.brY + I.tail, 1.6, 0, 7); g.fill(); }
  }
  function neck(g, I, W, to) { const f = I.fb, w0 = f.w0 / 2, w1 = f.w1 / 2; g.fillStyle = W.neck; g.beginPath(); g.moveTo(-w0 - 3, f.y0 - 8); g.lineTo(w0 + 3, f.y0 - 8); g.lineTo(w1 + 3, to); g.lineTo(-w1 - 3, to); g.fill(); }
  function board(g, I, W, frets, dots) {
    const f = I.fb, w0 = f.w0 / 2, w1 = f.w1 / 2, half = y => w0 + (w1 - w0) * (y - f.y0) / (f.y1 - f.y0), L = I.brY - I.nutY;
    g.beginPath(); g.moveTo(-w0, f.y0); g.lineTo(w0, f.y0); g.lineTo(w1, f.y1 - 5); g.quadraticCurveTo(0, f.y1 + 6, -w1, f.y1 - 5); g.closePath(); g.fillStyle = lin(g, -w1, 0, w1, 0, 'rgba(255,255,255,.14)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.25)'); g.save(); g.fillStyle = W.fb; g.fill(); g.clip(); g.fillStyle = lin(g, -w1, 0, w1, 0, 'rgba(255,255,255,.16)', 'rgba(255,255,255,.02)', 'rgba(0,0,0,.28)'); g.fillRect(-w1, f.y0, w1 * 2, f.y1 - f.y0 + 8); g.globalAlpha = 0.25; grain(g, -w1, f.y0, w1 * 2, f.y1 - f.y0, '#000', 12, 3); g.restore();
    if (frets) { const at = n => I.nutY + L * (1 - Math.pow(2, -n / 12)); for (let n = 1; at(n) < f.y1 - 6; n++) { const y = at(n), h = half(y); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-h, y + 2); g.lineTo(h, y + 2); g.stroke(); g.strokeStyle = '#e6e2d6'; g.lineWidth = 3; g.beginPath(); g.moveTo(-h, y); g.lineTo(h, y); g.stroke(); } g.fillStyle = '#fff1cf'; for (const n of dots) { const y = (at(n) + at(n - 1)) / 2, xs = n === 12 ? [-w0 * 0.5, w0 * 0.5] : [0]; for (const x of xs) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } } }
  }
  const nut = (g, I, w) => { g.fillStyle = '#fff6df'; rr(g, -w / 2, I.nutY - 7, w, 13, 3); g.fill(); g.strokeStyle = 'rgba(16,26,60,.55)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = INK; for (let i = 0; i < I.n; i++) g.fillRect(nx(I, i) - 1.6, I.nutY - 7, 3.2, 6); };

  const DRAW = {
    guitar(g, I, W) { neck(g, I, W, 640); acoustic(g, I, W, 560, 1128, 1, 706, 62); this.head(g, W, 62, 54, 12, I.nutY); board(g, I, W, 1, [3, 5, 7, 9, 12]); nut(g, I, 104); },
    uke(g, I, W) { neck(g, I, W, 520); acoustic(g, I, W, 460, 806, 0.78, 556, 43); this.head(g, W, 54, 47, 16, I.nutY); board(g, I, W, 1, [5, 7, 10]); nut(g, I, 90); },
    head(g, W, a, b, top, y) { const p = () => mirror(g, top + 12, [[a * 0.3, top - 6, a * 0.55, top + 14, a * 0.8, top + 2], [a + 6, top - 4, a + 6, top + 24, a, top + 44], [b, y - 24], [b - 6, y - 8], [0, y - 4]]); g.save(); g.translate(0, 6); p(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); g.restore(); p(); g.fillStyle = W.head; g.fill(); g.save(); g.clip(); g.fillStyle = lin(g, -a, 0, a, 0, 'rgba(255,255,255,.2)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.2)'); g.fillRect(-a - 8, top - 10, a * 2 + 16, y); g.globalAlpha = 0.3; grain(g, -a, top, a * 2, y, W.d, 12, 5); g.restore(); p(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); },
    violin(g, I, W) {
      const s = 1.06, Y = v => 145 + v, path = () => mirror(g, Y(415), [[60 * s, Y(408), 128 * s, Y(430), 130 * s, Y(505)], [131 * s, Y(550), 116 * s, Y(575), 120 * s, Y(592)], [135 * s, Y(606)], [98 * s, Y(626), 88 * s, Y(690), 104 * s, Y(728)], [112 * s, Y(748), 136 * s, Y(752), 150 * s, Y(744)], [148 * s, Y(768), 168 * s, Y(800), 168 * s, Y(862)], [168 * s, Y(945), 95 * s, Y(976), 0, Y(976)]]);
      g.save(); g.translate(0, 12); path(); g.fillStyle = W.d; g.fill(); g.restore(); path(); const r = g.createRadialGradient(-20, Y(690), 20, 0, Y(690), 330); r.addColorStop(0, W.l); r.addColorStop(0.5, W.b); r.addColorStop(1, W.d); g.fillStyle = r; g.fill(); g.save(); g.clip(); g.globalAlpha = 0.2; grain(g, -180, Y(410), 360, 570, W.d, 30, 9); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-112, Y(850), 16, 74, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(-88, Y(500), 12, 44, 0.2, 0, 7); g.fill(); g.restore(); path(); g.lineWidth = 2.5; g.strokeStyle = W.trim; g.stroke(); g.save(); g.scale(0.925, 0.955); g.translate(0, Y(695) * 0.047); path(); g.restore(); g.lineWidth = 2; g.stroke();
      for (const m of [-1, 1]) { g.save(); g.scale(m, 1); g.strokeStyle = '#1b0d08'; g.fillStyle = '#1b0d08'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(58, Y(636)); g.bezierCurveTo(44, Y(676), 88, Y(716), 74, Y(758)); g.stroke(); g.beginPath(); g.arc(52, Y(637), 8, 0, 7); g.arc(82, Y(756), 9.5, 0, 7); g.fill(); g.restore(); }
      /* 줄걸이판, 턱받침 */
      g.fillStyle = 'rgba(16,10,8,.35)'; g.beginPath(); g.ellipse(-86, Y(938), 66, 38, 0.25, 0, 7); g.fill(); g.fillStyle = '#17181d'; g.beginPath(); g.ellipse(-88, Y(930), 66, 38, 0.25, 0, 7); g.fill(); g.fillStyle = '#343842'; g.beginPath(); g.ellipse(-92, Y(924), 44, 22, 0.25, 0, 7); g.fill();
      g.fillStyle = '#17181d'; mirror(g, 902, [[24, 900, 42, 906, 40, 920], [22, 1070], [16, 1086], [0, 1088]]); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-24, 915, 5, 120); g.fillStyle = '#17181d'; g.fillRect(-8, 1084, 16, 42);
      neck(g, I, W, 580);
      const hp = () => mirror(g, 100, [[20, 104], [25, 150, 27, 230, 31, 282], [0, 286]]); hp(); g.fillStyle = W.head; g.fill(); g.lineWidth = 2; g.strokeStyle = W.trim; g.stroke(); g.fillStyle = '#2a0f08'; rr(g, -15, 112, 30, 154, 12); g.fill();
      g.fillStyle = W.head; g.beginPath(); g.ellipse(0, 70, 40, 44, 0, 0, 7); g.fill(); g.stroke(); for (const m of [-1, 1]) { g.fillStyle = W.b; g.beginPath(); g.ellipse(m * 36, 72, 15, 27, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(m * 38, 74, 6, 13, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-14, 30); g.quadraticCurveTo(-20, 70, -10, 110); g.moveTo(14, 30); g.quadraticCurveTo(20, 70, 10, 110); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1;
      board(g, I, W, 0); nut(g, I, 62);
    },
    gaya(g, I, W) {
      const p = () => { g.beginPath(); g.moveTo(-164, 16); g.quadraticCurveTo(0, 6, 164, 16); g.lineTo(168, 1090); g.lineTo(-168, 1090); g.closePath(); };
      /* 양이두 */
      g.fillStyle = W.neck; for (const m of [-1, 1]) { g.save(); g.scale(m, 1); g.beginPath(); g.moveTo(0, 1080); g.lineTo(168, 1080); g.bezierCurveTo(186, 1130, 184, 1200, 150, 1216); g.bezierCurveTo(118, 1226, 112, 1180, 92, 1160); g.bezierCurveTo(66, 1138, 30, 1140, 0, 1140); g.fill(); g.restore(); }
      g.save(); g.translate(0, 10); p(); g.fillStyle = W.d; g.fill(); g.restore(); p(); g.fillStyle = lin(g, -168, 0, 168, 0, W.d, W.b, W.l, W.b, W.d); g.fill(); g.save(); g.clip(); g.globalAlpha = 0.3; grain(g, -168, 10, 336, 1090, W.d, 26, 4); g.globalAlpha = 0.16; g.strokeStyle = W.d; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-30 + i * 26, 640 + i * 24, 16 + i * 22, 110 + i * 90, 0.02, 0, 7); g.stroke(); } g.globalAlpha = 1; g.fillStyle = W.neck; g.fillRect(-170, 0, 340, 112); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-170, 20, 340, 6); g.fillStyle = W.trim; g.fillRect(-170, 108, 340, 4); g.fillRect(-170, 1040, 340, 5); g.restore(); p(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#fff1d0'; rr(g, -160, I.nutY - 8, 320, 15, 6); g.fill(); g.strokeStyle = 'rgba(16,26,60,.5)'; g.lineWidth = 1.5; g.stroke();
      /* 부들 */
      for (let i = 0; i < 12; i++) { const x = nx(I, i); g.strokeStyle = W.cord; g.lineCap = 'round'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, I.tailY + 4); g.lineTo(x * 0.94, 1088); g.bezierCurveTo(x * 0.9, 1150, x * 0.98 + 14, 1168, x * 0.98, 1130 + (i % 3) * 8); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]); g.fillStyle = W.trim; g.beginPath(); g.arc(x, I.tailY + 4, 5.5, 0, 7); g.fill(); }
    },
    hae(g, I, W) {
      /* 공명통 */
      g.fillStyle = 'rgba(16,26,60,.25)'; g.beginPath(); g.ellipse(6, 828, 122, 108, 0, 0, 7); g.fill(); g.fillStyle = W.neck; g.beginPath(); g.ellipse(0, 816, 122, 110, 0, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); const r = g.createRadialGradient(-30, 776, 10, 0, 812, 120); r.addColorStop(0, W.l); r.addColorStop(0.7, W.b); r.addColorStop(1, W.d); g.fillStyle = r; g.beginPath(); g.ellipse(0, 812, 101, 91, 0, 0, 7); g.fill(); g.stroke(); g.save(); g.clip(); g.globalAlpha = 0.22; grain(g, -101, 715, 202, 200, W.d, 18, 8); g.restore();
      /* 입죽 */
      const nk = () => { g.beginPath(); g.moveTo(-46, 716); g.lineTo(-46, 90); g.bezierCurveTo(-46, 40, -26, 12, 8, 18); g.lineTo(6, 42); g.bezierCurveTo(-14, 42, -20, 62, -20, 96); g.lineTo(-20, 716); g.closePath(); }; nk(); g.fillStyle = lin(g, -46, 0, -20, 0, '#5a1f12', '#a8492d', '#5a1f12'); g.fill(); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.4)'; for (const y of [270, 430, 590]) { g.lineWidth = 5; g.beginPath(); g.moveTo(-46, y); g.quadraticCurveTo(-33, y + 6, -20, y); g.stroke(); }
      g.fillStyle = '#dfe3ea'; rr(g, -48, 690, 30, 28, 4); g.fill(); g.fillStyle = '#dfe3ea'; rr(g, -26, 896, 52, 22, 5); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
      /* 산성: 줄을 목에 묶는 매듭 */
      g.strokeStyle = '#2f9e8f'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-47, I.nutY - 9 + k * 6); g.lineTo(18, I.nutY - 9 + k * 6); g.stroke(); }
    },
  };
  function post(g, x, y, a, r = 9) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y + 3, r + 2, 0, 7); g.fill(); g.fillStyle = '#cfd5dd'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = INK; g.fillRect(-r + 2, -1.6, r * 2 - 4, 3.2); g.restore(); }
  /* 줄감개. 옆에서 굴러가는 모양이라 각도에 따라 두께가 바뀐다 */
  function knob(g, I, i, a, o = {}) {
    const [px, py] = I.posts[i], s = I.one ? 1 : px < 0 ? -1 : 1, X = I.knob, c = Math.abs(Math.cos(a)), W = o.W; g.save(); g.translate(0, py); g.scale(s, 1); g.lineWidth = 2; g.strokeStyle = INK;
    if (I.id === 'violin') { g.fillStyle = '#1b1c22'; g.beginPath(); g.moveTo(-26, -5); g.lineTo(62, -9); g.lineTo(62, 9); g.lineTo(-26, 5); g.fill(); g.fillStyle = '#3a3d47'; g.fillRect(24, -4, 38, 3); const h = 10 + 18 * c; g.fillStyle = '#24262d'; g.beginPath(); g.ellipse(X - 6, 0, 28, h, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#4a4e5a'; g.beginPath(); g.ellipse(X - 10, -h * 0.3, 17, h * 0.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff1cf'; g.beginPath(); g.arc(X + 23, 0, 4, 0, 7); g.fill(); }
    else if (I.one) { g.fillStyle = '#5a1f12'; g.fillRect(-64, -9, 134, 18); g.strokeRect(-64, -9, 134, 18); g.fillStyle = lin(g, 0, -40, 0, 40, '#c4623c', '#8a3520', '#4d170c'); g.beginPath(); g.moveTo(62, -16); g.bezierCurveTo(78, -40, 122, -44, 132, -24); g.quadraticCurveTo(142, 0, 132, 24); g.bezierCurveTo(122, 44, 78, 40, 62, 16); g.closePath(); g.fill(); g.stroke(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,220,170,.55)'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { const t = ((k / 9 + a / 6.283) % 1 + 1) % 1, y = -Math.cos(t * Math.PI) * 38; g.beginPath(); g.moveTo(60, y * 0.5); g.quadraticCurveTo(100, y * 1.15, 140, y * 0.6); g.stroke(); } g.restore(); }
    else { const e = Math.abs(px) + 24; g.fillStyle = '#aeb6c2'; g.fillRect(e - 6, -5, X - e - 6, 10); g.strokeRect(e - 6, -5, X - e - 6, 10); g.fillStyle = '#dfe4ea'; g.fillRect(e - 6, -4, X - e - 6, 3); const h = 9 + 17 * c; g.fillStyle = Math.cos(a) * Math.sin(a) > 0 ? '#ece3cd' : '#fff8e6'; rr(g, X - 20, -h, 46, h * 2, Math.min(h, 13)); g.fill(); g.stroke(); g.fillStyle = 'rgba(16,26,60,.13)'; rr(g, X - 14, h * 0.25, 34, h * 0.5, 4); g.fill(); g.fillStyle = '#cfd5dd'; rr(g, X - 27, -9, 10, 18, 3); g.fill(); g.stroke(); }
    if (o.sel) { g.strokeStyle = o.col || '#fff'; g.lineWidth = 4; I.one ? rr(g, 54, -50, 92, 100, 20) : rr(g, X - 34, -33, 70, 66, 18); g.stroke(); }
    g.restore();
  }
  /* 새들·브릿지·원산. dl, dr: 양 끝이 밀린 거리 */
  function bridge(g, I, dl, dr, o = {}) {
    const w = I.brW / 2 + (I.id === 'violin' ? 14 : 10), a = Math.atan2(dr - dl, w * 2), y = I.brY + (dl + dr) / 2; g.save(); g.translate(0, y); g.rotate(a);
    if (I.id === 'violin') { g.fillStyle = 'rgba(60,15,5,.4)'; g.fillRect(-w, 4, w * 2, 13); g.fillStyle = '#f0c98a'; g.strokeStyle = '#7d4a1d'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w + 6, -8); g.quadraticCurveTo(0, -18, w - 6, -8); g.lineTo(w, 10); g.lineTo(w - 24, 10); g.quadraticCurveTo(0, -2, -w + 24, 10); g.lineTo(-w, 10); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -5, 4, 0, 7); g.stroke(); }
    else if (I.one) { g.fillStyle = 'rgba(90,50,10,.4)'; g.fillRect(-w - 4, 4, w * 2 + 8, 10); g.fillStyle = '#7a4a22'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-w - 4, 9); g.quadraticCurveTo(-w, -10, -w + 8, -10); g.lineTo(w - 8, -10); g.quadraticCurveTo(w, -10, w + 4, 9); g.closePath(); g.fill(); g.stroke(); }
    else { g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, -w, -3, w * 2, 11, 4); g.fill(); g.fillStyle = '#fff6df'; rr(g, -w, -6, w * 2, 10, 4); g.fill(); g.strokeStyle = 'rgba(16,26,60,.6)'; g.lineWidth = 1.5; g.stroke(); }
    if (o.grip) for (const m of [-1, 1]) { const hot = o.side === (m < 0 ? 0 : 1); g.save(); g.translate(m * (w + 36), 0); g.rotate(-a); g.fillStyle = hot ? '#e2492f' : '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-m * 30, 0); g.lineTo(-m * 12, -9); g.lineTo(-m * 12, 9); g.closePath(); g.fill(); g.beginPath(); g.arc(m * 6, 0, 23, 0, 7); g.fill(); g.stroke(); g.fillStyle = hot ? '#fff' : INK; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(m * 6, q * 15); g.lineTo(m * 6 - 7, q * 5); g.lineTo(m * 6 + 7, q * 5); g.fill(); } g.restore(); }
    g.restore();
  }
  const anjY = (I, i) => 800 - i * 34;
  function anj(g, x, y, o = {}) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,15,5,.35)'; g.beginPath(); g.ellipse(4, 14, 17, 6, 0, 0, 7); g.fill(); if (o.fell) g.rotate(1.35); g.fillStyle = o.col || '#fff1d0'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -10); g.quadraticCurveTo(0, -14, 4, -10); g.lineTo(15, 14); g.lineTo(6, 14); g.quadraticCurveTo(0, 1, -6, 14); g.lineTo(-15, 14); g.closePath(); g.fill(); g.stroke(); g.restore(); }

  /* 줄 하나. s: { on, amp, ph, dy(안족 이동), bdy(브릿지 이동) } */
  function line(g, pts, w, col) { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [c, k, o] of [['rgba(10,12,30,.38)', w, 3.5], [INK, w + 1.6, 0], [col, w, 0]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); pts.forEach((p, i) => i ? p.length > 2 ? g.quadraticCurveTo(p[2], p[3] + o, p[0], p[1] + o) : g.lineTo(p[0], p[1] + o) : g.moveTo(p[0], p[1] + o)); g.stroke(); } }
  function string(g, I, i, s, anjs) {
    const n = nx(I, i), [px, py] = I.posts[i], col = s.col || I.col[i]; let bX = bx(I, i), bY = I.brY + (s.bdy || 0), tX = I.id === 'violin' ? bX * 0.62 : bX * (I.one ? 0.6 : 1), tY = I.brY + I.tail; if (I.anj) { bX = tX = n; bY = anjs[i]; tY = I.tailY; }
    if (!s.on) return broken(g, I, i, s, n, bX, bY);
    const mx = (n + bX) / 2, my = (I.nutY + bY) / 2, A = s.amp || 0;
    if (A > 0.3) { g.fillStyle = col; g.globalAlpha = 0.3; g.beginPath(); g.moveTo(n, I.nutY); g.quadraticCurveTo(mx + A * 2, my, bX, bY); g.quadraticCurveTo(mx - A * 2, my, n, I.nutY); g.fill(); g.globalAlpha = 1; }
    line(g, [[tX, tY], [bX, bY], [n, I.nutY, mx + Math.sin(s.ph || 0) * A * 2, my], [px, py]], I.w[i], col);
  }
  function broken(g, I, i, s, n, bX, bY) { const c = I.col[i], [px, py] = I.posts[i]; if (s.bare) return; line(g, [[px, py], [px * 0.7 + 14, py + 34, px + 26, py + 6], [px * 0.7 + 4, py + 54, px + 2, py + 52], [px * 0.7 + 20, py + 60, px + 12, py + 74]], I.w[i], c); if (!I.anj) line(g, [[bX, bY + I.tail], [bX, bY], [bX + 22, bY - 52, bX - 10, bY - 30], [bX + 2, bY - 66, bX + 30, bY - 82], [bX + 16, bY - 40, bX - 14, bY - 50]], I.w[i], c); else line(g, [[n, I.tailY], [n + 12, I.tailY - 80, n - 14, I.tailY - 40], [n - 8, I.tailY - 110, n + 22, I.tailY - 120]], I.w[i], c); }

  const tex = {};
  function body(id, wood, k) { const key = id + wood + k.toFixed(2); if (tex[key]) return tex[key]; const I = INST[id], b = I.box, cv = document.createElement('canvas'); cv.width = Math.ceil((b[2] + 40) * k); cv.height = Math.ceil((b[3] + 40) * k); const g = cv.getContext('2d'); g.scale(k, k); g.translate(20 - b[0], 20 - b[1]); DRAW[id](g, I, WOOD[wood]); const keys = Object.keys(tex); if (k > 1 && keys.length > 4) delete tex[keys.find(q => q !== key)]; return tex[key] = { cv, x: b[0] - 20, y: b[1] - 20, w: b[2] + 40, h: b[3] + 40 }; }
  const put = (g, t) => g.drawImage(t.cv, t.x, t.y, t.w, t.h);
  /* 전체 그림 한 장: 진열대·결과·상장용 */
  function whole(g, job, o = {}) { const I = INST[job.inst], W = WOOD[job.wood], anjs = I.anj ? I.f.map((_, i) => anjY(I, i) + (o.off ? (o.off.find(q => q[0] === i) || [0, 0])[1] * 0.6 : 0)) : null; DRAW[job.inst](g, I, W); if (!I.anj) { I.posts.forEach((p, i) => { knob(g, I, i, i * 1.3); }); bridge(g, I, 0, 0); } if (o.dirt && I.fb) dust(g, I, 1); for (let i = 0; i < I.n; i++) { string(g, I, i, { on: !(o.broke || []).includes(i), amp: 0 }, anjs); if (!I.one && !(o.broke || []).includes(i)) post(g, ...I.posts[i], i, I.anj ? 7 : I.id === 'violin' ? 5 : 9); } if (I.anj) for (let i = 0; i < 12; i++) anj(g, nx(I, i), anjs[i]); }
  function dust(g, I, a = 1) { const R = rng(91), f = I.fb; g.save(); const wAt = y => (f.w0 + (f.w1 - f.w0) * (y - f.y0) / (f.y1 - f.y0)) / 2; g.beginPath(); g.moveTo(-f.w0 / 2, f.y0); g.lineTo(f.w0 / 2, f.y0); g.lineTo(f.w1 / 2, f.y1); g.lineTo(-f.w1 / 2, f.y1); g.clip(); g.globalAlpha = a; g.fillStyle = 'rgba(176,178,160,.82)'; g.fillRect(-f.w1 / 2, f.y0, f.w1, f.y1 - f.y0); for (let i = 0; i < 150; i++) { const y = f.y0 + R() * (f.y1 - f.y0), x = (R() * 2 - 1) * wAt(y), r = 3 + R() * 16; g.fillStyle = ['rgba(122,128,96,.5)', 'rgba(214,214,198,.5)', 'rgba(94,88,70,.45)'][i % 3]; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + R() * 0.6), R() * 3, 0, 7); g.fill(); } g.restore(); }
  function thumb(cv, job, o, w, h, rot) { cv.width = w; cv.height = h; const g = cv.getContext('2d'), b = INST[job.inst].box, H = o && o.h || b[3] + 24, W = b[2]; const s = rot ? Math.min(w / H, h / W) : Math.min(h / H, w / W); g.translate(w / 2, h / 2); if (rot) g.rotate(-Math.PI / 2); g.scale(s, s); g.translate(0, -b[3] / 2 - (o && o.h ? 0 : 4)); whole(g, job, o); return cv; }

  /* 계기판 */
  const pos = c => Math.sign(c) * Math.min(1, Math.pow(Math.abs(c) / 140, 0.55));
  function meter(g, w, h, m) {
    const F = '"Shop Text","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif', S = '"Shop Sign",' + F; g.clearRect(0, 0, w, h); g.fillStyle = m.ok ? '#d9ffe4' : '#fffaf0'; rr(g, 0, 0, w, h, 12); g.fill(); g.save(); g.clip();
    const iw = w - (m.inset || 0), cx = iw / 2, R = Math.min(h * 0.92, iw * 0.62), cy = h * 0.3 + R * 0.86, A = 0.88, at = (p, r) => [cx + Math.sin(p * A) * r, cy - Math.cos(p * A) * r];
    const arc = (a, b, col, lw, r = R) => { g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2 + a * A, -Math.PI / 2 + b * A); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'butt'; g.stroke(); };
    const lw = Math.max(9, h * 0.1), wind = m.mode === 'wind'; arc(-1, 1, '#d5dae6', lw); if (wind) { arc(-1, -1 + 2 * m.lo, '#a9b6d8', lw); arc(-1 + 2 * m.lo, -1 + 2 * m.hi, '#22b573', lw); arc(-1 + 2 * m.hi, 1, '#e2492f', lw); } else { const q = pos(m.tol); arc(-q, q, '#22b573', lw); }
    if (!wind) for (const c of [-100, -50, -20, 0, 20, 50, 100]) { const [x0, y0] = at(pos(c), R - lw * 0.7), [x1, y1] = at(pos(c), R - lw * (c ? 1.25 : 1.6)); g.strokeStyle = INK; g.lineWidth = c ? 1.5 : 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    const fs = Math.max(13, Math.min(20, h * 0.12)); g.textBaseline = 'alphabetic'; g.fillStyle = '#4b5675'; g.font = `700 ${fs}px ${F}`; g.textAlign = 'left'; g.fillText(m.lab ? m.lab[0] : '낮음', 10, h - 11); g.textAlign = 'right'; g.fillText(m.lab ? m.lab[1] : '높음', w - 10, h - 11);
    if (m.on) { const [x, y] = at(Math.max(-1.05, Math.min(1.05, m.p)), R + lw * 0.3), [ax, ay] = at(m.p, R * 0.56); g.strokeStyle = '#e2492f'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke(); }
    const bx0 = cx - w * 0.2; g.textAlign = 'center'; g.font = `400 ${Math.min(44, h * 0.27)}px ${S}`; g.fillStyle = INK; const ny = h - 14 - fs * 0.25; g.lineWidth = 7; g.strokeStyle = m.ok ? '#d9ffe4' : '#fffaf0'; g.lineJoin = 'round'; g.strokeText(m.name || '', cx, ny - fs * 0.9); g.fillText(m.name || '', cx, ny - fs * 0.9); g.font = `700 ${fs}px ${F}`; g.fillStyle = m.ok ? '#0c7a49' : m.on ? '#b52f19' : '#4b5675'; g.strokeText(m.txt || '', cx, h - 9); g.fillText(m.txt || '', cx, h - 9); g.restore();
  }
  return { WOOD, INK, nx, bx, knob, post, bridge, anj, anjY, string, line, body, put, whole, dust, thumb, meter, pos, rr };
})();
