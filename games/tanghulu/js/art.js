/* 과일, 설탕 코팅, 꼬치, 가게 배경. 전부 코드로 그립니다. */
'use strict';
const TAU = Math.PI * 2;
const FD = '"Bagel", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const FB = '"PlexKR", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function el(c, x, y, a, b, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b == null ? a : b), rot || 0, 0, TAU); }
function rad(c, x, y, r0, x1, y1, r1, st) { const g = c.createRadialGradient(x, y, r0, x1, y1, r1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; }
function lin(c, x, y, x1, y1, st) { const g = c.createLinearGradient(x, y, x1, y1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; }
function seeded(n) { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; }

/* 과일 윤곽: 반지름 1 기준, 꼬치 방향은 오른쪽 */
function fruitPath(c, id, k) {
  c.beginPath();
  if (id === 'straw') {
    c.moveTo(-0.66 * k, -0.5 * k);
    c.bezierCurveTo(-0.5 * k, -1.06 * k, 0.42 * k, -0.86 * k, 0.86 * k, -0.24 * k);
    c.bezierCurveTo(1.0 * k, -0.06 * k, 1.0 * k, 0.06 * k, 0.86 * k, 0.24 * k);
    c.bezierCurveTo(0.42 * k, 0.86 * k, -0.5 * k, 1.06 * k, -0.66 * k, 0.5 * k);
    c.bezierCurveTo(-0.8 * k, 0.2 * k, -0.8 * k, -0.2 * k, -0.66 * k, -0.5 * k);
  } else if (id === 'musc') c.ellipse(0, 0, 0.92 * k, 0.83 * k, 0, 0, TAU);
  else if (id === 'mand') c.ellipse(0, 0, 0.86 * k, 0.9 * k, 0, 0, TAU);
  else if (id === 'sapph') {
    c.moveTo(-0.9 * k, 0); c.bezierCurveTo(-0.9 * k, -0.8 * k, 0.55 * k, -0.84 * k, 0.94 * k, -0.34 * k);
    c.bezierCurveTo(0.84 * k, -0.1 * k, 0.84 * k, 0.1 * k, 0.94 * k, 0.34 * k); c.bezierCurveTo(0.55 * k, 0.84 * k, -0.9 * k, 0.8 * k, -0.9 * k, 0);
  } else if (id === 'tom') c.ellipse(0, 0, 0.84 * k, 0.86 * k, 0, 0, TAU);
  else {
    const q = 0.16 * k;
    c.moveTo(-0.62 * k + q, -0.62 * k); c.lineTo(0.7 * k - q, -0.88 * k); c.quadraticCurveTo(0.76 * k, -0.9 * k, 0.76 * k, -0.7 * k);
    c.lineTo(0.76 * k, 0.7 * k); c.quadraticCurveTo(0.76 * k, 0.9 * k, 0.7 * k - q, 0.88 * k); c.lineTo(-0.62 * k + q, 0.62 * k);
    c.quadraticCurveTo(-0.7 * k, 0.6 * k, -0.7 * k, 0.44 * k); c.lineTo(-0.7 * k, -0.44 * k); c.quadraticCurveTo(-0.7 * k, -0.6 * k, -0.62 * k + q, -0.62 * k);
  }
  c.closePath();
}
function leaf(c, a, len, w, col) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -w, len, 0); c.quadraticCurveTo(len * 0.5, w, 0, 0); c.fillStyle = col; c.fill(); c.restore(); }
function paintFruit(c, id) {
  c.save(); fruitPath(c, id, 1);
  const G = {
    straw: [[0, '#ff8a78'], [0.3, '#f5333f'], [0.75, '#cf1230'], [1, '#8d0826']],
    musc: [[0, '#fbffd6'], [0.35, '#d3ea74'], [0.8, '#9cc53a'], [1, '#6c9a26']],
    mand: [[0, '#ffd27a'], [0.35, '#ffa62b'], [0.8, '#f58311'], [1, '#c85a06']],
    sapph: [[0, '#8f86d6'], [0.3, '#4a3f98'], [0.72, '#231b55'], [1, '#110b30']],
    tom: [[0, '#ffb08a'], [0.3, '#ff5a34'], [0.75, '#e22d17'], [1, '#9c150c']],
    pine: [[0, '#fff3a6'], [0.4, '#ffdd4d'], [0.85, '#f5b91f'], [1, '#d18d0c']]
  }[id];
  c.fillStyle = rad(c, -0.25, -0.38, 0.05, 0, 0, 1.12, G); c.fill(); c.clip();
  if (id === 'straw') {
    const seeds = [[-0.35, -0.5], [0.05, -0.55], [0.42, -0.3], [-0.12, -0.2], [0.22, -0.06], [0.62, 0.02], [-0.42, 0.05], [-0.1, 0.22], [0.3, 0.32], [-0.32, 0.5], [0.06, 0.58]];
    seeds.forEach(([x, y]) => { el(c, x, y + 0.02, 0.075, 0.05, 0.1); c.fillStyle = 'rgba(110,0,20,.55)'; c.fill(); el(c, x + 0.01, y, 0.052, 0.034, 0.1); c.fillStyle = '#ffd98c'; c.fill(); });
  } else if (id === 'musc') {
    el(c, 0.15, 0.3, 0.6, 0.36, 0); c.fillStyle = 'rgba(250,255,190,.42)'; c.fill();
    c.strokeStyle = 'rgba(255,255,220,.35)'; c.lineWidth = 0.04; [-0.4, 0, 0.4].forEach(y => { c.beginPath(); c.moveTo(-0.85, y * 0.3); c.quadraticCurveTo(0, y * 1.7, 0.85, y * 0.3); c.stroke(); });
  } else if (id === 'mand') {
    c.strokeStyle = 'rgba(255,238,205,.8)'; c.lineWidth = 0.05; c.lineCap = 'round';
    [-1.25, -0.78, -0.27, 0.27, 0.78, 1.25].forEach(y => { c.beginPath(); c.moveTo(-0.84, y * 0.08); c.quadraticCurveTo(0, y * 1.02, 0.84, y * 0.08); c.stroke(); });
    c.fillStyle = 'rgba(255,240,210,.55)'; [[-0.3, -0.45], [0.2, 0.12], [-0.1, 0.52], [0.4, -0.3]].forEach(([x, y]) => { el(c, x, y, 0.09, 0.02, 0.6); c.fill(); });
  } else if (id === 'sapph') {
    el(c, -0.1, -0.36, 0.62, 0.22, 0.02); c.fillStyle = 'rgba(180,178,240,.3)'; c.fill();
    el(c, 0.93, 0, 0.12, 0.26); c.fillStyle = 'rgba(8,4,24,.85)'; c.fill();
  } else if (id === 'pine') {
    c.strokeStyle = 'rgba(214,146,14,.55)'; c.lineWidth = 0.05; c.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-0.6, i * 0.15); c.lineTo(0.62, i * 0.25); c.stroke(); }
    c.fillStyle = '#c98a1c'; [-0.55, -0.05, 0.45].forEach(y => { el(c, 0.74, y, 0.1, 0.15); c.fill(); });
    c.fillStyle = 'rgba(255,250,200,.6)'; c.fillRect(-0.7, -0.5, 0.14, 1);
  }
  c.fillStyle = lin(c, 0, 0.2, 0, 1, [[0, 'rgba(60,0,20,0)'], [1, 'rgba(60,0,20,.28)']]); c.fillRect(-1.2, 0, 2.4, 1.2);
  c.restore();
  if (id === 'straw') { c.save(); c.translate(-0.68, 0); [-1.25, -0.62, 0, 0.62, 1.25].forEach((a, i) => leaf(c, a, i % 2 ? 0.5 : 0.42, 0.17, i % 2 ? '#4f9a35' : '#3a7f2a')); c.restore(); }
  if (id === 'tom') { c.save(); c.translate(-0.78, 0); [-1.3, -0.7, 0, 0.7, 1.3].forEach(a => leaf(c, a, 0.44, 0.08, '#3d8a2e')); c.restore(); }
}
/* 코팅 껍질: glass 바삭, thin 줄줄, lump 덩어리, burnt 탄 설탕 */
function paintCoat(c, id, coat, turn) {
  const spec = (a, b) => {
    c.save(); c.rotate(turn || 0);
    c.fillStyle = 'rgba(255,255,255,' + a + ')';
    c.save(); c.rotate(-0.35); rr(c, -0.5, -0.74, 0.5, 0.2, 0.1); c.fill(); c.restore();
    el(c, 0.3, -0.56, 0.09, 0.07); c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + b + ')'; c.lineWidth = 0.07; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 0.86, 0.5, 1.35); c.stroke(); c.restore();
  };
  if (coat === 'glass' || coat === 'thin') {
    const k = coat === 'glass' ? 1.13 : 1.05;
    fruitPath(c, id, k); c.fillStyle = rad(c, -0.2, -0.3, 0.3, 0, 0, 1.15, [[0, 'rgba(255,235,190,.06)'], [0.75, 'rgba(255,205,120,.2)'], [1, 'rgba(255,226,165,.62)']]); c.fill();
    c.strokeStyle = coat === 'glass' ? 'rgba(255,248,226,.95)' : 'rgba(255,240,205,.5)'; c.lineWidth = 0.055; c.stroke();
    spec(coat === 'glass' ? 0.93 : 0.6, 0.7);
  }
  if (coat === 'thin') {
    [[-0.4, 0.75, 0.55], [0.1, 0.85, 0.85], [0.5, 0.6, 0.45]].forEach(([x, y, h]) => {
      c.beginPath(); c.moveTo(x - 0.13, y - 0.12); c.quadraticCurveTo(x - 0.05, y + h * 0.5, x - 0.11, y + h); c.arc(x, y + h, 0.12, Math.PI, 0, true); c.quadraticCurveTo(x + 0.05, y + h * 0.5, x + 0.13, y - 0.12); c.closePath();
      c.fillStyle = 'rgba(255,196,92,.82)'; c.fill(); el(c, x - 0.03, y + h, 0.03, 0.05); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
    });
  }
  if (coat === 'lump') {
    const r = seeded(id.length * 7 + 3), pts = [];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r() * 0.3; pts.push([Math.cos(a) * 0.84, Math.sin(a) * 0.86, 0.3 + r() * 0.24]); }
    c.save(); c.globalAlpha = 0.86;
    c.fillStyle = '#e39a2b'; pts.forEach(p => { el(c, p[0], p[1] + 0.05, p[2]); c.fill(); });
    c.fillStyle = '#f9bf52'; pts.forEach(p => { el(c, p[0] - 0.02, p[1] - 0.03, p[2] * 0.86); c.fill(); });
    c.restore(); fruitPath(c, id, 1.05); c.fillStyle = 'rgba(247,180,66,.42)'; c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; pts.forEach(p => { el(c, p[0] - p[2] * 0.28, p[1] - p[2] * 0.36, p[2] * 0.22, p[2] * 0.13, -0.5); c.fill(); });
  }
  if (coat === 'burnt') {
    fruitPath(c, id, 1.12); c.fillStyle = rad(c, -0.2, -0.3, 0.1, 0, 0, 1.2, [[0, 'rgba(140,72,20,.55)'], [0.6, 'rgba(92,42,12,.75)'], [1, 'rgba(40,16,6,.95)']]); c.fill();
    c.fillStyle = 'rgba(25,8,2,.6)'; [[-0.3, 0.2, 0.2], [0.35, -0.3, 0.16], [0.2, 0.5, 0.22], [-0.5, -0.4, 0.12]].forEach(p => { el(c, p[0], p[1], p[2], p[2] * 0.8); c.fill(); });
    spec(0.4, 0.2);
  }
}
const COAT_OF = { perfect: 'glass', good: 'glass', runny: 'thin', lumpy: 'lump', burnt: 'burnt' };
const sprites = {};
function sprite(id, coat, px, turn) {
  const R = px > 70 ? 150 : px > 30 ? 74 : 36, key = id + (coat || '') + R + (turn ? 'v' : '');
  if (sprites[key]) return sprites[key];
  const v = document.createElement('canvas'); v.width = v.height = Math.ceil(R * 3.4); const c = v.getContext('2d');
  c.translate(v.width / 2, v.height / 2); c.scale(R, R); paintFruit(c, id);
  if (coat) paintCoat(c, id, coat, turn);
  else { c.fillStyle = 'rgba(255,255,255,.5)'; c.save(); c.rotate(-0.4); el(c, -0.2, -0.6, 0.26, 0.09); c.fill(); c.restore(); }
  return sprites[key] = v;
}
function fruit(c, id, x, y, r, coat, rot, a, turn) {
  const s = sprite(id, coat, r * (c.__d || 2), turn), w = r * 3.4;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (a != null) c.globalAlpha *= a; c.drawImage(s, -w / 2, -w / 2, w, w); c.restore();
}
/* 가로 꼬치. x는 전체 중심 */
const PITCH = 1.7;
function skewerLen(n, r) { return (n * PITCH + 2.3) * r; }
function skewer(c, x, y, r, list, coat, o) {
  o = o || {}; const n = o.slots || list.length, L = skewerLen(n, r);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.alpha != null) c.globalAlpha *= o.alpha;
  const x0 = -L / 2, th = Math.max(1.6, r * 0.17);
  c.beginPath(); c.moveTo(x0, -th / 2); c.lineTo(L / 2 - r * 0.3, -th / 2); c.lineTo(L / 2, 0); c.lineTo(L / 2 - r * 0.3, th / 2); c.lineTo(x0, th / 2); c.closePath();
  c.fillStyle = lin(c, 0, -th / 2, 0, th / 2, [[0, '#f3d79c'], [1, '#b98645']]); c.fill();
  const fx = i => x0 + (1.55 + PITCH * (i + 0.5)) * r;
  if (o.slots) for (let i = list.length; i < n; i++) { el(c, fx(i), 0, r * 0.76); c.setLineDash([r * 0.24, r * 0.2]); c.lineWidth = Math.max(1, r * 0.07); c.strokeStyle = 'rgba(90,20,40,.3)'; c.stroke(); c.setLineDash([]); }
  for (let i = list.length - 1; i >= 0; i--) {
    const pop = o.pop && o.pop.i === i ? o.pop.s : 1;
    fruit(c, FRUITS[list[i]].id, fx(i), (o.bob ? Math.sin(o.bob + i) * r * 0.05 : 0), r * pop, coat, 0, null, o.turn);
  }
  c.restore(); return fx;
}

/* ── 배경 ─────────────────────────────────── */
const SKIES = {
  day: { sky: ['#8fd3ea', '#e4f5ef'], wall: ['#f3b8a0', '#f7dfa8', '#a9d3c0', '#c9b3a1'], lit: 0, road: '#c9cdc6' },
  dusk: { sky: ['#f28f6b', '#ffdca0'], wall: ['#b86a62', '#d99a68', '#7f8f86', '#9b7568'], lit: 0.7, road: '#a58e85' },
  snow: { sky: ['#b8cbd6', '#eef3f2'], wall: ['#c79a92', '#dccba9', '#9db8b1', '#b0a39a'], lit: 0.4, road: '#eef2f2' },
  night: { sky: ['#1d2550', '#5a3d68'], wall: ['#3c3558', '#54415c', '#2f4254', '#46364a'], lit: 1, road: '#3a3650' }
};
function shopSign(c, x, y, w, h, bg, fg, txt, lit) {
  if (lit > 0.5) { c.save(); c.shadowColor = bg; c.shadowBlur = h * 0.9; rr(c, x, y, w, h, 4); c.fillStyle = bg; c.fill(); c.restore(); }
  rr(c, x, y, w, h, 4); c.fillStyle = bg; c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  let s = h * 0.66; c.font = s + 'px ' + FD; const m = c.measureText(txt).width; if (m > w - 8) { s *= (w - 8) / m; c.font = s + 'px ' + FD; }
  c.fillText(txt, x + w / 2, y + h / 2 + s * 0.05);
}
function street(c, W, y0, y1, theme) {
  const S = SKIES[theme] || SKIES.day, H = y1 - y0;
  c.fillStyle = lin(c, 0, y0, 0, y1, [[0, S.sky[0]], [1, S.sky[1]]]); c.fillRect(0, y0, W, H);
  if (theme === 'night') { c.fillStyle = '#ffeec2'; el(c, W * 0.82, y0 + H * 0.2, H * 0.06); c.fill(); }
  const shops = [['치과', '#ffffff', '#1c7fb5'], ['마라탕', '#d3222b', '#ffe27a'], ['코인노래방', '#4b2f8f', '#ffd9ef'], ['무인 문구', '#ffd23f', '#5a2b00'], ['피시방', '#12806a', '#eafff4'], ['헬스장', '#23262e', '#ff6a3d'], ['버블티', '#f3a7b5', '#6b1f35'], ['24시 치과', '#ffffff', '#1c7fb5']];
  const bw = clamp(W / 3.1, 116, 190), n = Math.ceil(W / bw) + 1, r = seeded(5); let x = -bw * 0.18;
  for (let i = 0; i < n; i++) {
    const w = bw * (0.92 + r() * 0.12), top = y0 + H * (0.1 + r() * 0.2), col = S.wall[i % S.wall.length];
    c.fillStyle = col; c.fillRect(x, top, w, y1 - top); c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(x + w - 6, top, 6, y1 - top); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - 2, top - 4, w + 4, 6);
    if (theme === 'snow') { c.fillStyle = '#fff'; rr(c, x - 4, top - 9, w + 8, 11, 6); c.fill(); }
    const cols = 3, ww = w / (cols * 1.7), hh = H * 0.075;
    for (let a = 0; a < cols; a++) for (let b = 0; b < 2; b++) {
      const wx = x + w * (a + 0.5) / cols - ww / 2, wy = top + H * 0.07 + b * H * 0.115; if (wy > y0 + H * 0.4) continue;
      c.fillStyle = r() < 0.2 + S.lit * 0.6 && S.lit ? '#ffe08a' : 'rgba(40,60,80,.32)'; c.fillRect(wx, wy, ww, hh); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(wx, wy, ww * 0.3, hh);
    }
    const s = shops[i % shops.length], sy = y0 + H * 0.45;
    shopSign(c, x + w * 0.08, sy, w * 0.84, H * 0.13, s[1], s[2], s[0], S.lit);
    c.fillStyle = S.lit ? '#ffe9b0' : 'rgba(255,255,255,.55)'; c.fillRect(x + w * 0.12, sy + H * 0.16, w * 0.76, H * 0.4);
    c.fillStyle = 'rgba(60,40,50,.2)'; c.fillRect(x + w * 0.48, sy + H * 0.16, 3, H * 0.4); x += w;
  }
  c.fillStyle = S.road; c.fillRect(0, y1 - H * 0.13, W, H * 0.13);
  c.fillStyle = 'rgba(255,255,255,' + (theme === 'night' ? 0.05 : 0.2) + ')'; c.fillRect(0, y0, W, H);
}
function awning(c, W, y, h) {
  const n = Math.max(7, Math.round(W / 46)) | 1, w = W / n;
  c.save(); c.shadowColor = 'rgba(60,10,25,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
  for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(i * w, 0); c.lineTo((i + 1) * w, 0); c.lineTo((i + 1) * w, y + h * 0.4); c.arc((i + 0.5) * w, y + h * 0.4, w / 2, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? '#fff4e0' : '#d3213d'; c.fill(); }
  c.restore();
  c.fillStyle = lin(c, 0, 0, 0, y + h, [[0, 'rgba(60,0,20,.28)'], [0.6, 'rgba(60,0,20,0)']]); c.fillRect(0, 0, W, y + h * 0.4);
}
function table(c, W, y, H) {
  c.fillStyle = lin(c, 0, y, 0, H, [[0, '#bfe0d0'], [0.4, '#a9d3c2'], [1, '#8cbfac']]); c.fillRect(0, y, W, H - y);
  const r = seeded(11); for (let i = 0; i < W * (H - y) / 900; i++) { el(c, r() * W, y + r() * (H - y), 0.8 + r() * 1.7); c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.45)' : 'rgba(40,100,85,.25)'; c.fill(); }
  c.fillStyle = lin(c, 0, y - 14, 0, y + 8, [[0, '#fff6e6'], [0.7, '#eed9b8'], [1, '#c9a673']]); c.fillRect(0, y - 14, W, 20);
  c.fillStyle = 'rgba(70,20,30,.18)'; c.fillRect(0, y + 6, W, 7);
}

/* ── 가게 도구 ─────────────────────────────── */
function troughBox(c, b) {
  c.save(); c.shadowColor = 'rgba(20,60,55,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 4; rr(c, b.x, b.y, b.w, b.h, 14); c.fillStyle = '#dfe7ea'; c.fill(); c.restore();
  rr(c, b.x, b.y, b.w, b.h, 14); c.fillStyle = lin(c, 0, b.y, 0, b.y + b.h, [[0, '#fbfdfd'], [0.5, '#c5d1d6'], [1, '#94a6ae']]); c.fill();
  rr(c, b.x + 6, b.y + 6, b.w - 12, b.h - 12, 9); c.fillStyle = lin(c, 0, b.y, 0, b.y + b.h, [[0, '#4fa9c9'], [1, '#a7e2ee']]); c.fill();
}
function iceCubes(c, b, t) {
  c.save(); rr(c, b.x + 6, b.y + 6, b.w - 12, b.h - 12, 9); c.clip(); const r = seeded(23), n = Math.round(b.w * b.h / 1500);
  for (let i = 0; i < n; i++) {
    const s = 11 + r() * 12, x = b.x + 12 + r() * (b.w - 24), y = b.y + 10 + r() * (b.h - 20) + Math.sin(t * 1.3 + i) * 1.4, a = r() * 1.5 + Math.sin(t * 0.7 + i * 2) * 0.06;
    c.save(); c.translate(x, y); c.rotate(a); rr(c, -s / 2, -s / 2, s, s, 4); c.fillStyle = 'rgba(235,251,255,.5)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.3; c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, -s * 0.32, -s * 0.34, s * 0.34, s * 0.14, 2); c.fill(); c.restore();
  }
  c.restore();
}
function syrupColor(T) { return T < 150 ? mix('#fbe3a6', '#f6b94c', clamp((T - 125) / 25, 0, 1)) : T < 168 ? mix('#f6b94c', '#e8932a', (T - 150) / 18) : mix('#e8932a', '#5b2609', clamp((T - 168) / 18, 0, 1)); }
function flames(c, x, y, w, k, t) {
  const n = 11; for (let i = 0; i < n; i++) {
    const fx = x - w + (i + 0.5) * w * 2 / n, h = (9 + 15 * k) * (0.75 + 0.25 * Math.sin(t * 17 + i * 2.1)) * (1 - 0.35 * Math.abs(i / (n - 1) - 0.5));
    [['#3f7be0', 1], ['#8fd0ff', 0.55]].concat(k > 0.5 ? [['#ff9d3c', 0.36]] : []).forEach(([col, s]) => { c.beginPath(); c.moveTo(fx - 6 * s, y); c.quadraticCurveTo(fx - 5 * s, y - h * 0.6 * s, fx, y - h * s); c.quadraticCurveTo(fx + 5 * s, y - h * 0.6 * s, fx + 6 * s, y); c.closePath(); c.fillStyle = col; c.globalAlpha = 0.9; c.fill(); }); c.globalAlpha = 1;
  }
}
/* 넓고 얕은 구리 냄비 */
function pan(c, x, y, rx, ry, T, t, k) {
  el(c, x, y + ry * 0.75, rx * 1.02, ry * 0.7); c.fillStyle = 'rgba(20,55,50,.28)'; c.fill();
  rr(c, x - rx * 0.86, y + ry * 0.86, rx * 1.72, ry * 0.32, 8); c.fillStyle = '#37414a'; c.fill();
  flames(c, x, y + ry * 1.12, rx * 0.72, k, t);
  [-1, 1].forEach(s => { c.beginPath(); c.ellipse(x + s * rx * 1.06, y + 2, rx * 0.12, ry * 0.3, 0, 0, TAU); c.lineWidth = 7; c.strokeStyle = '#7e3d1c'; c.stroke(); });
  c.beginPath(); c.ellipse(x, y, rx * 1.05, ry, 0, 0, Math.PI); c.bezierCurveTo(x - rx, y + ry * 1.2, x + rx, y + ry * 1.2, x + rx * 1.05, y); c.closePath(); c.fillStyle = lin(c, x - rx, 0, x + rx, 0, [[0, '#8f4420'], [0.25, '#e59a63'], [0.5, '#c06a37'], [0.8, '#efb07c'], [1, '#7d3a1b']]); c.fill();
  el(c, x, y, rx * 1.05, ry); c.fillStyle = lin(c, x - rx, y - ry, x + rx, y + ry, [[0, '#ffd3a8'], [0.5, '#c97643'], [1, '#ffcf9f']]); c.fill();
  el(c, x, y + 2, rx * 0.97, ry * 0.88); c.fillStyle = '#8a431d'; c.fill();
  const col = syrupColor(T); el(c, x, y + 5, rx * 0.95, ry * 0.8); c.fillStyle = col; c.fill();
  c.save(); el(c, x, y + 5, rx * 0.95, ry * 0.8); c.clip();
  c.fillStyle = rad(c, x - rx * 0.3, y - ry * 0.3, 5, x, y, rx, [[0, 'rgba(255,255,235,.5)'], [0.5, 'rgba(255,255,255,.05)'], [1, 'rgba(120,50,0,.25)']]); c.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  const boil = clamp((T - 118) / 50, 0.1, 1.25), n = Math.round(10 + boil * 22);
  for (let i = 0; i < n; i++) {
    const r = seeded(i * 13 + 1), sp = 0.7 + r() * 0.9, ph = (t * sp * (0.5 + boil) + r() * 9), f = ph % 1, q = seeded(i * 31 + Math.floor(ph) * 7), a = q() * TAU, d = Math.sqrt(q()), bx = x + Math.cos(a) * d * rx * 0.86, by = y + 5 + Math.sin(a) * d * ry * 0.68, s = (2.5 + q() * 6) * (0.5 + boil * 0.6) * Math.sin(f * Math.PI);
    el(c, bx, by, s, s * 0.78); c.fillStyle = 'rgba(255,246,214,.34)'; c.fill(); c.strokeStyle = 'rgba(255,252,236,.75)'; c.lineWidth = 1.1; c.stroke(); el(c, bx - s * 0.3, by - s * 0.3, s * 0.22, s * 0.16); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
  }
  c.restore();
}
function thermo(c, b, T, auto) {
  const lo = 125, hi = 185, bulb = b.w * 0.36, y0 = b.y + 8, y1 = b.y + b.h - bulb * 2 - 2, X = b.x + b.w / 2, Y = v => y1 - (clamp(v, lo, hi) - lo) / (hi - lo) * (y1 - y0), w = b.w * 0.36;
  rr(c, X - w / 2 - 3, y0 - 6, w + 6, y1 - y0 + bulb + 8, w); c.fillStyle = '#fffaf0'; c.fill();
  rr(c, X - w / 2, y0 - 2, w, y1 - y0 + bulb, w / 2); c.fillStyle = '#ead9c6'; c.fill();
  c.fillStyle = '#58b368'; c.fillRect(X - w / 2, Y(165), w, Y(145) - Y(165));
  c.fillStyle = T > 168 ? '#8f1d14' : '#e0263f'; c.fillRect(X - w * 0.22, Y(T), w * 0.44, y1 - Y(T) + bulb);
  el(c, X, y1 + bulb, bulb); c.fillStyle = '#fffaf0'; c.fill(); el(c, X, y1 + bulb, bulb - 3); c.fillStyle = T > 168 ? '#8f1d14' : '#e0263f'; c.fill();
  const ok = T >= 145 && T <= 165; c.beginPath(); c.moveTo(X + w / 2 + 2, Y(T)); c.lineTo(X + w / 2 + 11, Y(T) - 6); c.lineTo(X + w / 2 + 11, Y(T) + 6); c.closePath(); c.fillStyle = '#4a0d1c'; c.fill();
  c.font = '15px ' + FD; const s = Math.round(T) + '°', tw = c.measureText(s).width + 12; rr(c, X + w / 2 + 10, Y(T) - 11, tw, 22, 8); c.fillStyle = ok ? '#2f7d42' : T > 165 ? '#a61b1b' : '#2f6f9e'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, X + w / 2 + 10 + tw / 2, Y(T) + 1);
}
function fireBtn(c, b, on, press) {
  const x = b.x + b.w / 2, y = b.y + b.h / 2 + (press ? 3 : 0), r = Math.min(b.w, b.h) / 2 - 3;
  el(c, x, b.y + b.h / 2 + 5, r); c.fillStyle = '#6d1126'; c.fill();
  el(c, x, y, r); c.fillStyle = on ? lin(c, 0, y - r, 0, y + r, [[0, '#ff8a3c'], [1, '#e2402a']]) : lin(c, 0, y - r, 0, y + r, [[0, '#fff6e6'], [1, '#ead2ae']]); c.fill();
  const s = r * (on ? 0.62 : 0.46), fy = y - r * 0.12; c.beginPath(); c.moveTo(x, fy - s); c.bezierCurveTo(x + s * 0.2, fy - s * 0.3, x + s, fy - s * 0.1, x + s * 0.62, fy + s * 0.55); c.bezierCurveTo(x + s * 0.4, fy + s * 0.95, x - s * 0.4, fy + s * 0.95, x - s * 0.62, fy + s * 0.55); c.bezierCurveTo(x - s * 0.85, fy + s * 0.05, x - s * 0.3, fy - s * 0.1, x, fy - s); c.fillStyle = on ? '#fff1c4' : '#3f7be0'; c.fill();
  c.font = Math.round(r * 0.4) + 'px ' + FD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = on ? '#fff' : '#4a0d1c'; c.fillText(on ? '강불' : '약불', x, y + r * 0.62);
}
function binBox(c, b, i, press, glow, key) {
  const y = b.y + (press ? 3 : 0);
  rr(c, b.x, b.y + 5, b.w, b.h - 3, 14); c.fillStyle = 'rgba(25,75,65,.45)'; c.fill();
  rr(c, b.x, y, b.w, b.h - 4, 14); c.fillStyle = lin(c, 0, y, 0, y + b.h, [[0, '#fffdf6'], [1, '#f1e2c6']]); c.fill();
  if (glow) { c.lineWidth = 3.5; c.strokeStyle = 'rgba(224,38,63,' + glow + ')'; c.stroke(); }
  c.save(); c.clip(); const h = b.h - 4, name = Math.min(15, h * 0.24), r = Math.min(b.w / 4.6, (h - name - 8) / 2.35), cy = y + (h - name) / 2, id = FRUITS[i].id;
  fruit(c, id, b.x + b.w / 2 - r * 1.18, cy + r * 0.18, r * 0.82, null, -0.5); fruit(c, id, b.x + b.w / 2 + r * 1.18, cy + r * 0.2, r * 0.82, null, 0.5); fruit(c, id, b.x + b.w / 2, cy, r, null, -0.1);
  c.restore(); c.fillStyle = '#4a0d1c'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = name + 'px ' + FD; c.fillText(FRUITS[i].name, b.x + b.w / 2, y + h - 7);
  if (key) { rr(c, b.x + 7, y + 7, 20, 20, 6); c.fillStyle = 'rgba(74,13,28,.12)'; c.fill(); c.fillStyle = '#4a0d1c'; c.font = '13px ' + FD; c.textBaseline = 'middle'; c.fillText(i + 1, b.x + 17, y + 18); }
}
