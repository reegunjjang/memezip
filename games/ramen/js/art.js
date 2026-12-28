// 모든 그림은 캔버스에 직접 그립니다 (이미지 파일 없음)
import { ZONES, BOIL } from './data.js?v=0c357962';

export const INK = '#38231a';
export const FONT = '"Jua","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
const TAU = Math.PI * 2;
export const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

const paint = (g, fill, lw = 3, stroke = INK) => { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
const ell = (g, x, y, rx, ry, fill, lw = 3, rot = 0, stroke) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); paint(g, fill, lw, stroke); };
const poly = (g, pts, fill, lw = 3) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); paint(g, fill, lw); };
const path = (g, d, fill, lw = 3, stroke) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (lw) { g.lineWidth = lw; g.strokeStyle = stroke || INK; g.stroke(p); } };
export function box(g, x, y, w, h, r, fill, lw = 3, stroke) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); paint(g, fill, lw, stroke);
}
export function text(g, s, x, y, size, color = INK, align = 'center', max = 0, outline = 0) {
  g.textAlign = align; g.textBaseline = 'middle';
  do { g.font = `400 ${size}px ${FONT}`; size -= 0.5; } while (max && g.measureText(s).width > max && size > 7);
  if (outline) { g.lineWidth = outline; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}
const at = (g, x, y, s, fn, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; fn(); g.restore(); };

/* ---------- 재료 아이콘: 가운데가 (x,y), 크기 약 s ---------- */
export function item(g, id, x, y, size) {
  at(g, x, y, size / 60, () => {
    if (id === 'water') {
      path(g, 'M-20 -14 L16 -14 L12 24 C12 27 -16 27 -16 24Z', '#d9eef2');
      path(g, 'M-18 0 C-8 -5 4 4 14 -1 L12 24 C12 27 -16 27 -16 24Z', '#5fb4d6', 0);
      path(g, 'M-20 -14 L16 -14 L12 24 C12 27 -16 27 -16 24Z', null);
      path(g, 'M15 -8 C30 -10 30 14 13 14', null, 6); path(g, 'M15 -8 C30 -10 30 14 13 14', null, 2.4, '#d9eef2');
      path(g, 'M-20 -14 L-27 -20', null, 3.5); path(g, 'M-10 6 L-9 16', null, 3, '#fff');
    } else if (id === 'soup') {
      g.rotate(-0.12);
      path(g, 'M-19 -24 L-14 -21 L-8 -24 L-2 -21 L4 -24 L10 -21 L16 -24 L19 -22 L19 24 L-19 24Z', '#d8321f');
      path(g, 'M-19 2 L19 -8 L19 24 L-19 24Z', '#ffc62e', 0); path(g, 'M-19 -24 L-14 -21 L-8 -24 L-2 -21 L4 -24 L10 -21 L16 -24 L19 -22 L19 24 L-19 24Z', null);
      ell(g, 0, 4, 12, 12, '#fff3d6', 2.5); path(g, 'M-2 -4 C8 -2 6 12 -4 11 C2 6 2 1 -2 -4Z', '#d8321f', 2); path(g, 'M-2 -4 C-3 -8 1 -9 3 -8', null, 2.5, '#3c7a3a');
    } else if (id === 'noodle') {
      box(g, -24, -20, 48, 40, 7, '#f6cf6a');
      for (let r = 0; r < 4; r++) { g.beginPath(); for (let k = 0; k <= 20; k++) g.lineTo(-19 + k * 1.9, -12.5 + r * 8.3 + Math.sin(k * 1.55 + r) * 2.6); g.lineWidth = 2.4; g.strokeStyle = '#b9802a'; g.stroke(); }
    } else if (id === 'egg') {
      path(g, 'M0 -25 C15 -25 22 -4 22 6 C22 19 12 26 0 26 C-12 26 -22 19 -22 6 C-22 -4 -15 -25 0 -25Z', '#f3c79c');
      path(g, 'M10 -12 C16 -4 17 8 10 17', null, 4, '#dda574'); ell(g, -8, -6, 4, 7, 'rgba(255,255,255,.65)', 0, 0.4);
    } else if (id === 'pa') {
      g.rotate(0.5);
      path(g, 'M-7 26 L-6 -2 L-17 -26 L-2 -12 L3 -28 L6 -11 L19 -22 L7 0 L7 26Z', '#4c9a4a'); path(g, 'M-7 26 L-6.5 6 L7 6 L7 26Z', '#f2f3dc'); path(g, 'M-4 26 L-6 31 M0 26 L0 32 M4 26 L6 31', null, 2);
    } else if (id === 'cheese') {
      poly(g, [[-25, 2], [2, -17], [26, -3], [-1, 17]], '#ffc62e'); path(g, 'M-25 2 L-25 8 L-1 23 L26 3 L26 -3 L-1 17Z', '#f0962d'); ell(g, -5, 0, 5, 3, '#f0962d', 2); ell(g, 8, -4, 3.5, 2.2, '#f0962d', 2);
    } else if (id === 'mandu') {
      path(g, 'M-27 12 C-24 -16 -10 -22 0 -22 C12 -22 25 -14 27 12 C14 20 -14 20 -27 12Z', '#fbf0d8');
      path(g, 'M-22 0 C-17 -4 -15 -10 -15 -14 M-11 -4 C-8 -8 -7 -13 -8 -18 M0 -5 L0 -20 M11 -4 C8 -8 7 -13 8 -18 M22 0 C17 -4 15 -10 15 -14', null, 2.5, '#c9a978'); path(g, 'M-17 11 C-6 15 6 15 17 11', null, 2.5, '#c9a978');
    } else if (id === 'dump') {
      path(g, 'M-18 -12 L18 -12 L14 25 L-14 25Z', '#8d9a9c'); path(g, 'M-7 -5 L-5 18 M0 -5 L0 18 M7 -5 L5 18', null, 3); box(g, -22, -19, 44, 8, 3, '#b7c2c3'); path(g, 'M-7 -19 C-7 -27 7 -27 7 -19', null, 3.5);
    } else if (id === 'lock') {
      path(g, 'M-10 -2 L-10 -11 C-10 -24 10 -24 10 -11 L10 -2', null, 6); box(g, -17, -3, 34, 27, 5, '#b7c2c3'); ell(g, 0, 9, 3.5, 3.5, INK, 0);
    }
  });
}

export function star(g, x, y, r, on = true, lw = 3) {
  g.beginPath(); g.lineJoin = 'round';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); paint(g, on ? '#ffc62e' : '#cdbfa5', lw);
}

/* ---------- 냄비 안 내용물 (타원 rx, ry 안쪽) ---------- */
function broth(g, p, rx, ry, t, zone) {
  const soup = p.soup, hot = p.state === 'cook' || p.t >= BOIL;
  g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip();
  g.fillStyle = zone === 'burnt' || p.ruined ? '#3a2a22' : soup ? (zone === 'soggy' ? '#b8451f' : '#e0531f') : '#a9d8e6'; g.fillRect(-rx, -ry, rx * 2, ry * 2);
  g.fillStyle = soup ? 'rgba(255,190,90,.35)' : 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-rx * 0.3, -ry * 0.35, rx * 0.5, ry * 0.3, 0, 0, TAU); g.fill();
  if (p.state === 'cook') {
    const c = Math.max(0, p.cook), melt = Math.min(1, c / 3.2), fat = zone === 'soggy' ? 1.75 : zone === 'soft' ? 1.3 : 1, dark = p.ruined;
    if (melt < 1) { g.save(); g.globalAlpha = 1 - melt; g.scale(1, ry / rx); g.rotate(0.3); box(g, -rx * 0.45, -rx * 0.45, rx * 0.9, rx * 0.9, rx * 0.1, '#f6cf6a', rx * 0.04); g.restore(); }
    g.globalAlpha = 0.25 + melt * 0.75; g.lineCap = 'round';
    for (let r = 0; r < 7; r++) {
      const y0 = (r - 3) * ry * 0.26, w = rx * Math.sqrt(Math.max(0.05, 1 - (y0 / ry) ** 2)) * 0.9;
      g.beginPath();
      for (let k = 0; k <= 26; k++) g.lineTo(-w + (k / 26) * w * 2, y0 + Math.sin(k * 0.95 + r * 1.7 + (hot ? t * 1.6 : 0)) * ry * 0.13);
      g.lineWidth = rx * 0.12 * fat; g.strokeStyle = dark ? '#1d1512' : '#a8641c'; g.stroke();
      g.lineWidth = rx * 0.075 * fat; g.strokeStyle = dark ? '#4a382c' : zone === 'soggy' ? '#f3dfae' : '#ffd873'; g.stroke();
    }
    g.globalAlpha = 1;
  }
  // 거품
  if (hot && !p.ruined) for (let i = 0; i < 9; i++) {
    const q = (t * (0.9 + hash(i) * 0.8) + hash(i + 20)) % 1, a = hash(i + Math.floor(t * (0.9 + hash(i) * 0.8) + hash(i + 20)) * 7) * TAU, d = 0.35 + hash(i * 3) * 0.55;
    g.beginPath(); g.ellipse(Math.cos(a) * rx * d, Math.sin(a) * ry * d, rx * 0.09 * (0.4 + q), ry * 0.13 * (0.4 + q), 0, 0, TAU);
    g.globalAlpha = 1 - q * 0.6; g.fillStyle = soup ? '#ffb27a' : '#fff'; g.fill(); g.lineWidth = rx * 0.018; g.strokeStyle = soup ? '#a5361a' : '#5b9db4'; g.stroke(); g.globalAlpha = 1;
  }
  g.restore();
}
function toppings(g, tops, rx, ry, pre = false) {
  const n = {};
  for (const x of tops) {
    const k = (n[x.id] = (n[x.id] || 0) + 1) - 1;
    if (x.id === 'cheese') at(g, rx * (-0.18 + k * 0.4), ry * (-0.1 + k * 0.3), rx / 60, () => {
      const m = Math.min(1, x.t / 5), w = 23 + m * 8;
      g.beginPath(); g.moveTo(-w, -4); g.quadraticCurveTo(-w * 0.2, -17 - m * 3, w * 0.8, -8); g.quadraticCurveTo(w * 1.1, 4 + m * 4, w * 0.5, 12); g.quadraticCurveTo(-w * 0.2, 16 + m * 8, -w * 0.9, 9); g.closePath(); paint(g, '#ffc62e', 2.6); path(g, 'M-12 -4 C-4 -9 6 -9 12 -5', null, 3, '#ffe48a');
    }, 0.12);
    if (x.id === 'mandu') for (let j = 0; j < 2; j++) at(g, rx * (j ? 0.52 : -0.55), ry * (0.36 - k * 0.7), rx / 105, () => item(g, 'mandu', 0, 0, 60), j ? 0.2 : -0.2);
    if (x.id === 'egg') at(g, rx * (0.3 - k * 0.62), ry * (-0.28 + k * 0.1), rx / 62, () => {
      const c = Math.min(1, x.t / 2.5);
      g.globalAlpha = 0.45 + c * 0.55; path(g, 'M-20 0 C-22 -11 -8 -14 0 -12 C10 -16 23 -9 21 1 C24 10 8 13 0 11 C-10 15 -22 9 -20 0Z', '#fff', 2.4); g.globalAlpha = 1; ell(g, 0, -1, 9, 6.5, c < 1 ? '#ffb21c' : '#ff9d1c', 2.2); ell(g, -3, -3, 2.5, 1.6, '#fff', 0);
    });
    if (x.id === 'pa') for (let j = 0; j < 11; j++) { const a = hash(j + k * 31) * TAU, d = Math.sqrt(hash(j + 50 + k * 17)) * 0.8; ell(g, Math.cos(a) * rx * d, Math.sin(a) * ry * d, rx * 0.065, ry * 0.085, j % 3 ? '#4fae4b' : '#c9e6a0', rx * 0.02, 0, '#22592a'); }
  }
}

/* ---------- 양은냄비: (x,y)는 테두리 중심, R은 테두리 반지름 ---------- */
export function pot(g, x, y, R, p, t, zone) {
  const ry = R * 0.44, h = R * 0.52, lw = Math.max(2, R * 0.05);
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  if (p.shake) g.translate(Math.sin(t * 60) * p.shake * R * 0.06, 0);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 0.94, -R * 0.02); g.quadraticCurveTo(s * R * 1.34, -R * 0.1, s * R * 1.3, R * 0.1); g.quadraticCurveTo(s * R * 1.24, R * 0.26, s * R * 0.92, R * 0.16); g.lineWidth = lw * 3.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = lw * 1.7; g.strokeStyle = '#d9972a'; g.stroke(); }
  g.beginPath(); g.moveTo(-R, 0); g.bezierCurveTo(-R, h * 1.1, -R * 0.72, h + ry * 0.62, 0, h + ry * 0.66); g.bezierCurveTo(R * 0.72, h + ry * 0.62, R, h * 1.1, R, 0); g.closePath();
  const gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, '#c98a22'); gr.addColorStop(0.28, '#ffe07a'); gr.addColorStop(0.42, '#f7bf3c'); gr.addColorStop(1, '#b87419'); paint(g, gr, lw);
  g.save(); g.clip(); g.globalAlpha = 0.35; for (const [dx, dy, r] of [[-0.55, 0.5, 0.1], [0.3, 0.62, 0.13], [0.68, 0.42, 0.07]]) ell(g, dx * R, dy * R, r * R, r * R * 0.6, '#8f5a14', 0); g.restore();
  ell(g, 0, 0, R, ry, '#ffd764', lw); ell(g, 0, R * 0.015, R * 0.88, ry * 0.86, '#a8701d', lw * 0.8);
  if (p.state !== 'empty') { g.translate(0, R * 0.05); broth(g, p, R * 0.84, ry * 0.8, t, zone); if (!p.ruined) toppings(g, p.tops, R * 0.8, ry * 0.76); }
  else { g.save(); g.beginPath(); g.ellipse(0, R * 0.05, R * 0.8, ry * 0.74, 0, 0, TAU); g.fillStyle = '#e0a93a'; g.fill(); g.restore(); }
  g.restore();
}

/* 초록 점박이 멜라민 그릇에 담긴 라면 */
export function bowl(g, x, y, R, tops, zone = 'mid', t = 0) {
  const ry = R * 0.4, lw = Math.max(1.6, R * 0.07);
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-R, 0); g.bezierCurveTo(-R * 0.95, R * 0.6, -R * 0.55, R * 0.85, -R * 0.42, R * 0.86); g.lineTo(R * 0.42, R * 0.86); g.bezierCurveTo(R * 0.55, R * 0.85, R * 0.95, R * 0.6, R, 0); g.closePath(); paint(g, '#58a87a', lw);
  g.save(); g.clip(); for (let i = 0; i < 26; i++) ell(g, (hash(i) * 2 - 1) * R, hash(i + 9) * R * 0.85, R * 0.035, R * 0.028, '#e6f5dc', 0); g.restore();
  ell(g, 0, 0, R, ry, '#7cc79a', lw); broth(g, { state: 'cook', soup: true, cook: 9, t: 9, tops: [] }, R * 0.84, ry * 0.8, t, zone); toppings(g, tops.map((q) => ({ id: q.id || q, t: 9 })), R * 0.8, ry * 0.76);
  g.restore();
}

/* ---------- 손님: (x,y)는 카운터 윗선 가운데 ---------- */
const SKIN = { worker: '#f2c59d', student: '#f9dcc0', rider: '#eab98c', granny: '#eec39c', streamer: '#fbdcc4', drunk: '#f2ad8c', guard: '#d9a074', boss: '#f0bd92' };
function face(g, who, mood, t, skin) {
  const blink = (t * 0.27 + hash(who.length * 3.3)) % 1 > 0.965, eat = mood === 'eat', happy = mood === 'perfect' || eat, mad = mood === 'angry' || mood === 'bad', hurry = mood === 'hurry';
  for (const s of [-1, 1]) {
    const x = s * 12.5;
    if (happy || blink) path(g, `M${x - 6} -60 Q${x} ${happy ? -68 : -57} ${x + 6} -60`, null, 3.6);
    else { ell(g, x, -61, 5, mad ? 5 : 6.8, INK, 0); ell(g, x - 1.6, -64, 1.9, 2.3, '#fff', 0); }
    path(g, mad ? `M${x - s * 7} -69 L${x + s * 6} -76` : hurry ? `M${x - s * 7} -76 L${x + s * 6} -72` : `M${x - 6} -74 Q${x} -78 ${x + 6} -74`, null, 3.4);
    ell(g, s * 20, -50, 5, 3.4, who === 'drunk' ? 'rgba(214,60,40,.75)' : 'rgba(226,90,70,.4)', 0);
  }
  if (eat) { const m = Math.sin(t * 16); ell(g, 0, -47, 6 + m, 4.5 - m, '#8c2a1c', 2.6); for (let i = -1; i <= 1; i++) path(g, `M${i * 3.4} -44 Q${i * 4 + m} -34 ${i * 3} -24`, null, 2.8, '#ffd873'); }
  else if (mood === 'perfect') path(g, 'M-10 -52 Q0 -34 10 -52 Z', '#8c2a1c', 3);
  else if (mood === 'good') path(g, 'M-8 -50 Q0 -43 8 -50', null, 3.2);
  else if (mood === 'bad' || mood === 'angry') path(g, 'M-9 -45 Q-4 -52 0 -47 Q4 -42 9 -48', null, 3.2);
  else if (hurry) path(g, 'M-7 -47 L7 -47', null, 3.4);
  else path(g, 'M-6 -49 Q0 -45 6 -49', null, 3.2);
  if (hurry || mood === 'angry') path(g, 'M27 -78 C22 -70 24 -66 28 -66 C32 -66 33 -71 27 -78Z', '#7cc6ee', 2);
}
export function guest(g, who, x, y, s, mood, t, bowlTops) {
  const bob = mood === 'eat' ? Math.sin(t * 9) * 1.6 : mood === 'hurry' ? Math.sin(t * 22) * 1.1 : mood === 'angry' ? Math.sin(t * 40) * 1.6 : Math.sin(t * 2 + who.length) * 1.2;
  at(g, x + (mood === 'hurry' || mood === 'angry' ? bob * s : 0), y, s * (who === 'boss' ? 1.18 : 1), () => {
    g.save(); g.translate(0, mood === 'hurry' || mood === 'angry' ? 0 : bob);
    const skin = SKIN[who];
    const body = (c, w = 40) => path(g, `M${-w} 6 C${-w} -22 ${-w * 0.6} -30 0 -30 C${w * 0.6} -30 ${w} -22 ${w} 6Z`, c);
    const head = (rx = 30, ry = 29) => { ell(g, -rx, -58, 6, 7, skin); ell(g, rx, -58, 6, 7, skin); ell(g, 0, -60, rx, ry, skin); };
    if (who === 'cat') {
      const m = mood === 'eat' ? 'eat' : mood;
      path(g, 'M-31 6 C-34 -20 -20 -34 0 -34 C20 -34 34 -20 31 6Z', '#e79a45'); path(g, 'M-12 6 C-12 -14 12 -14 12 6Z', '#fff3dc', 0);
      path(g, 'M34 0 C52 -8 46 -34 56 -40', null, 13); path(g, 'M34 0 C52 -8 46 -34 56 -40', null, 7.5, '#e79a45');
      path(g, 'M-30 -62 L-31 -98 L-10 -84 Z M30 -62 L31 -98 L10 -84Z', '#e79a45'); path(g, 'M-26 -78 L-26 -89 L-18 -83Z M26 -78 L26 -89 L18 -83Z', '#f2a7a0', 0);
      ell(g, 0, -57, 35, 29, '#e79a45'); path(g, 'M-20 -40 C-18 -56 18 -56 20 -40 C14 -29 -14 -29 -20 -40Z', '#fff3dc', 0); path(g, 'M0 -86 L0 -74 M-9 -84 L-7 -75 M9 -84 L7 -75', null, 4, '#a85d1e');
      for (const k of [-1, 1]) { if (m === 'perfect' || m === 'eat') path(g, `M${k * 14 - 6} -60 Q${k * 14} -68 ${k * 14 + 6} -60`, null, 3.6); else { ell(g, k * 14, -61, 6.5, m === 'angry' || m === 'bad' ? 4.5 : 7, '#f7e26b', 2.6); ell(g, k * 14, -61, m === 'hurry' ? 4 : 2.2, 5.5 * (m === 'angry' ? 0.7 : 1), INK, 0); } path(g, `M${k * 24} -50 L${k * 42} -54 M${k * 24} -46 L${k * 42} -44`, null, 2.2); }
      path(g, 'M-4 -51 L4 -51 L0 -47Z', '#d9605a', 2); path(g, m === 'angry' ? 'M-8 -40 Q0 -48 8 -40' : 'M-7 -44 Q-3 -40 0 -46 Q3 -40 7 -44', null, 2.8);
      ell(g, -18, 1, 11, 8, '#fff3dc'); ell(g, 18, 1, 11, 8, '#fff3dc');
    } else {
      if (who === 'worker') {
        body('#e9eef0'); path(g, 'M-11 -30 L0 -16 L11 -30', '#fff'); path(g, 'M-4 -20 L4 -20 L8 2 L0 8 L-6 3Z', '#2f6b8f', 2.6); head();
        path(g, 'M-31 -58 C-38 -92 -8 -98 4 -92 C26 -98 38 -80 31 -58 C28 -66 26 -72 20 -76 C6 -70 -12 -70 -20 -78 C-26 -72 -28 -66 -31 -58Z', '#2b2320'); path(g, 'M2 -92 C2 -102 10 -104 14 -100 M-8 -92 C-12 -100 -18 -100 -20 -97', null, 3.6);
        path(g, 'M-18 -52 q5 4 10 0 M8 -52 q5 4 10 0', null, 2.4, '#a8705a');
      } else if (who === 'student') {
        path(g, 'M-34 -62 C-42 -28 -34 -10 -26 -8 L26 -8 C34 -10 42 -28 34 -62Z', '#6a3a26'); body('#3f7f6a'); path(g, 'M-14 -30 C-8 -20 8 -20 14 -30', '#f6efdc'); head();
        path(g, 'M-31 -56 C-38 -96 38 -96 31 -56 C30 -66 26 -72 22 -74 L-22 -74 C-26 -72 -30 -66 -31 -56Z', '#6a3a26'); path(g, 'M-29 -73 C-20 -87 20 -87 29 -73', null, 8); path(g, 'M-29 -73 C-20 -87 20 -87 29 -73', null, 3.5, '#ffc62e');
        for (const k of [-1, 1]) ell(g, k * 12.5, -61, 11, 10.5, 'rgba(255,255,255,.3)', 2.6); path(g, 'M-2 -61 L2 -61', null, 2.6);
      } else if (who === 'rider') {
        body('#3b4a52', 42); path(g, 'M-41 -4 L41 -4 L41 3 L-41 3Z', '#d8f04a', 2.6); path(g, 'M0 -30 L0 6', null, 2.6); head();
        path(g, 'M-36 -58 C-40 -104 40 -104 36 -58 L30 -58 C28 -72 20 -78 0 -78 C-20 -78 -28 -72 -30 -58Z', '#2fa39a'); path(g, 'M-33 -82 C-20 -92 20 -92 33 -82 L30 -73 C16 -81 -16 -81 -30 -73Z', '#1c5f63'); path(g, 'M-6 -101 L6 -101 L5 -90 L-5 -90Z', '#fff', 2.4); path(g, 'M-33 -50 C-28 -34 -14 -30 0 -30', null, 3.4);
      } else if (who === 'granny') {
        body('#c25573'); for (const [a, b] of [[-24, -8], [-8, -18], [10, -10], [26, -16], [-14, 0], [22, 1]]) { ell(g, a, b, 4.6, 4.6, '#f7d9a0', 0); ell(g, a, b, 1.7, 1.7, '#c25573', 0); }
        ell(g, 0, -96, 13, 11, '#d8d5d0'); head(); path(g, 'M-31 -56 C-38 -96 38 -96 31 -56 C28 -72 14 -80 0 -80 C-14 -80 -28 -72 -31 -56Z', '#d8d5d0'); path(g, 'M-17 -100 L18 -92', null, 3.6, '#2f8f6a');
        path(g, 'M-26 -56 l-4 -2 M-26 -52 l-4 1 M26 -56 l4 -2 M26 -52 l4 1', null, 2, '#a8705a');
      } else if (who === 'streamer') {
        body('#f29a38'); path(g, 'M-16 -29 C-12 -14 12 -14 16 -29', '#d8782a'); head();
        path(g, 'M-31 -56 C-40 -98 40 -98 31 -56 C32 -70 24 -76 14 -78 C8 -68 -20 -66 -31 -56Z', '#4a2f3a'); path(g, 'M-33 -62 C-36 -102 36 -102 33 -62', null, 8.5); path(g, 'M-33 -62 C-36 -102 36 -102 33 -62', null, 4, '#e94f3a'); box(g, -40, -70, 12, 22, 5, '#e94f3a'); box(g, 28, -70, 12, 22, 5, '#e94f3a'); path(g, 'M-34 -48 C-32 -40 -22 -38 -15 -41', null, 3); ell(g, -14, -41, 3.4, 3, '#444', 2);
      } else if (who === 'drunk') {
        body('#5b6470'); path(g, 'M-13 -30 L0 -10 L13 -30', '#f3efe4'); head(); path(g, 'M-31 -62 C-36 -88 -20 -94 -12 -90 C0 -86 20 -90 26 -84 C32 -78 32 -70 31 -62 C26 -72 20 -78 8 -78 C-8 -80 -26 -76 -31 -62Z', '#3a302b');
        path(g, 'M-33 -76 C-14 -84 14 -84 33 -76 L32 -69 C14 -77 -14 -77 -32 -69Z', '#c8372a', 2.8); path(g, 'M30 -74 L46 -60 L42 -40 L33 -52 Z', '#c8372a', 2.8); path(g, 'M36 -66 L44 -58 M35 -58 L43 -50', null, 2.6, '#ffc62e');
      } else if (who === 'guard') {
        body('#2f4a6b', 42); path(g, 'M-12 -30 L0 -18 L12 -30', '#dfe7ea'); path(g, 'M-3 -20 L3 -20 L4 4 L-4 4Z', '#1c2b40', 2.2); ell(g, 24, -10, 6, 6, '#ffc62e', 2.6); head(); path(g, 'M-32 -72 C-30 -102 30 -102 32 -72Z', '#2f4a6b'); path(g, 'M-36 -72 C-20 -80 20 -80 36 -72 C24 -66 -24 -66 -36 -72Z', '#182436'); ell(g, 0, -86, 6, 6, '#ffc62e', 2.6); path(g, 'M-9 -53 C-5 -57 5 -57 9 -53', null, 5, '#6b5a4c');
      } else if (who === 'boss') {
        path(g, 'M-62 6 C-64 -26 -34 -36 0 -36 C34 -36 64 -26 62 6Z', '#3a2f3a'); path(g, 'M-20 -36 L0 -4 L20 -36', '#fff'); path(g, 'M-24 -34 L24 -34 L17 6 L-17 6Z', '#fff7e2'); path(g, 'M-6 -20 L6 -20 L0 -8Z', '#d8321f', 2.4);
        ell(g, -40, -58, 7, 8, skin); ell(g, 40, -58, 7, 8, skin); path(g, 'M-39 -62 C-39 -90 -24 -98 0 -98 C24 -98 39 -90 39 -62 C44 -40 26 -28 0 -28 C-26 -28 -44 -40 -39 -62Z', skin); path(g, 'M-39 -66 C-44 -104 -14 -112 6 -106 C34 -108 44 -92 39 -66 C36 -80 28 -88 10 -90 C-10 -92 -32 -88 -39 -66Z', '#26201f'); path(g, 'M-14 -100 C0 -106 18 -102 26 -94', null, 3.5, '#6b625f');
      }
      face(g, who, mood, t, skin);
      if (who === 'boss') { if (mood !== 'eat') path(g, 'M0 -53 C-6 -58 -16 -56 -20 -49 C-12 -50 -6 -49 0 -51 C6 -49 12 -50 20 -49 C16 -56 6 -58 0 -53Z', '#26201f', 2); for (const k of [-1, 1]) ell(g, k * 13, -62, 11, 9.5, 'rgba(255,225,130,.25)', 3, 0, '#c8902a'); path(g, 'M-3 -62 L3 -62', null, 3, '#c8902a'); }
    }
    g.restore();
    if (bowlTops) { bowl(g, 0, -12, 25, bowlTops, 'mid', t); if (who !== 'cat') { ell(g, -25, -2, 7, 6, skin, 2.8); path(g, 'M25 -4 L6 -34 M29 -8 L11 -36', null, 5); path(g, 'M25 -4 L6 -34 M29 -8 L11 -36', null, 2.2, '#e8c08a'); ell(g, 27, -3, 7, 6, skin, 2.8); } }
  });
}

/* ---------- 가게 배경 (한 번 그려 두고 재사용) ---------- */
export function room(g, L, day) {
  const { W, H, top, counterY, stoveY, cx, cw } = L;
  g.fillStyle = day ? '#cfe6d6' : '#a9cbbd'; g.fillRect(0, 0, W, counterY + 4);
  // 타일 벽
  const ts = Math.max(24, Math.min(40, (counterY - top) / 6)); g.strokeStyle = day ? '#b3d3c0' : '#8eb5a6'; g.lineWidth = 2;
  for (let y = counterY; y > 0; y -= ts) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); const odd = Math.round((counterY - y) / ts) % 2; for (let x = odd * ts; x < W; x += ts * 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - ts); g.stroke(); } }
  // 창문
  const zh = counterY - top, ww = Math.min(cw * 0.5, zh * 1.5), wh = zh * 0.62, wx = cx + cw / 2 - ww / 2, wy = top + zh * 0.06;
  box(g, wx - 8, wy - 8, ww + 16, wh + 16, 6, '#a9683a', 4); box(g, wx, wy, ww, wh, 2, day ? '#a6dbea' : '#1c2c42', 3);
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  if (day) { ell(g, wx + ww * 0.8, wy + wh * 0.25, wh * 0.13, wh * 0.13, '#ffd34d', 0); g.fillStyle = '#fff'; for (const [a, b] of [[0.2, 0.25], [0.5, 0.15]]) { g.beginPath(); g.ellipse(wx + ww * a, wy + wh * b, ww * 0.1, wh * 0.05, 0, 0, TAU); g.fill(); } }
  else { ell(g, wx + ww * 0.82, wy + wh * 0.22, wh * 0.11, wh * 0.11, '#f7e9b0', 0); ell(g, wx + ww * 0.82 - wh * 0.05, wy + wh * 0.2, wh * 0.1, wh * 0.1, '#1c2c42', 0); }
  for (let i = 0; i < 9; i++) { const bh = wh * (0.3 + hash(i) * 0.34), bx = wx + (i * ww) / 9; g.fillStyle = day ? ['#d9b48a', '#c9cfc4', '#b98d74'][i % 3] : ['#2c4058', '#263850', '#35495f'][i % 3]; g.fillRect(bx, wy + wh - bh, ww / 9 + 1, bh); for (let k = 0; k < 8; k++) if (hash(i * 9 + k) > 0.45) { g.fillStyle = day ? '#7f95a0' : '#ffd36b'; g.fillRect(bx + ww * (0.018 + (k % 2) * 0.05), wy + wh - bh + 8 + Math.floor(k / 2) * wh * 0.09, ww * 0.028, wh * 0.045); } }
  g.restore(); g.fillStyle = '#a9683a'; g.fillRect(wx + ww / 2 - 4, wy, 8, wh); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(wx + ww / 2 - 4, wy, 8, wh);
  // 벽 차림표
  const papers = [['라면', '4,000'], ['계란', '500'], ['치즈', '1,000'], ['만두', '1,500'], ['외상', '사절'], ['셀프', '김치']];
  const pw = Math.max(26, Math.min(46, zh * 0.17)), ph = zh * 0.42;
  papers.forEach(([a, b], i) => { const side = i % 2, k = Math.floor(i / 2), x = side ? wx + ww + 26 + k * (pw + 8) : wx - 26 - pw - k * (pw + 8); if (x < 4 || x + pw > W - 4) return; g.save(); g.translate(x + pw / 2, top + zh * 0.08); g.rotate((hash(i + 3) - 0.5) * 0.08); box(g, -pw / 2, 0, pw, ph, 2, i === 4 ? '#ffd9d0' : '#fff6de', 2.5); [...a].forEach((ch, j) => text(g, ch, 0, pw * 0.5 + j * pw * 0.62, pw * 0.58, i === 4 ? '#c8301e' : INK)); text(g, b, 0, ph - pw * 0.34, pw * 0.34, '#c8301e', 'center', pw - 6); g.restore(); });
  // 밤이면 전등 불빛
  if (!day) { const lg = g.createRadialGradient(W / 2, top, 10, W / 2, top, Math.max(cw * 0.6, zh)); lg.addColorStop(0, 'rgba(255,214,120,.42)'); lg.addColorStop(1, 'rgba(20,34,50,.34)'); g.fillStyle = lg; g.fillRect(0, 0, W, counterY); }
  // 카운터: 초록 점박이 상판
  const ch = stoveY - counterY; g.fillStyle = '#4f9a70'; g.fillRect(0, counterY, W, ch * 0.62); g.fillStyle = '#dff2d6'; for (let i = 0; i < W / 5; i++) g.fillRect(hash(i) * W, counterY + 3 + hash(i + 70) * ch * 0.5, 2.4, 1.8);
  g.fillStyle = '#326b4c'; g.fillRect(0, counterY + ch * 0.62, W, ch * 0.38); g.strokeStyle = INK; g.lineWidth = 3; for (const y of [counterY, counterY + ch * 0.62, stoveY]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // 스테인리스 조리대
  const sg = g.createLinearGradient(0, stoveY, 0, H); sg.addColorStop(0, '#c3cccc'); sg.addColorStop(0.5, '#a5b0b1'); sg.addColorStop(1, '#8b9799'); g.fillStyle = sg; g.fillRect(0, stoveY, W, H - stoveY);
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; for (let y = stoveY + 9; y < H; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 2); g.stroke(); }
}

/* 화구 받침과 불꽃 */
export function burner(g, x, y, R, t, on, fire) {
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  ell(g, 0, R * 0.74, R * 1.12, R * 0.36, '#4b5355', Math.max(2, R * 0.05)); ell(g, 0, R * 0.72, R * 0.8, R * 0.24, '#23282a', 0);
  if (on) for (let i = 0; i < 9; i++) { const a = (i - 4) / 4, fx = a * R * 0.72, h = R * (0.3 + 0.1 * Math.sin(t * 17 + i * 2.1)) * (fire > 1 ? 1.7 : 1), y0 = R * (0.93 - 0.12 * a * a); for (const [q, c] of [[1, fire > 1 ? '#f0641f' : '#2f8fe0'], [0.55, fire > 1 ? '#ffd34d' : '#bfe8ff']]) { g.beginPath(); g.moveTo(fx - R * 0.09 * q, y0); g.quadraticCurveTo(fx - R * 0.1 * q, y0 - h * q * 0.6, fx + a * R * 0.05, y0 - h * q); g.quadraticCurveTo(fx + R * 0.1 * q, y0 - h * q * 0.6, fx + R * 0.09 * q, y0); g.fillStyle = c; g.fill(); } }
  g.restore();
}

/* 익힘 막대 */
export function gauge(g, x, y, w, h, p, want) {
  const lw = 2.5;
  if (p.state === 'empty') return;
  if (p.state === 'water') {
    const q = Math.min(1, p.t / BOIL), hot = q >= 1; box(g, x, y, w, h, h / 2, '#24303a', lw); g.save(); g.beginPath(); g.rect(x + 2, y + 2, (w - 4) * q, h - 4); g.clip(); box(g, x + 2, y + 2, w - 4, h - 4, h / 2, hot ? '#e8502a' : '#5fb4d6', 0); g.restore();
    text(g, p.ruined ? '졸아붙음!' : hot ? (p.soup ? '끓는다! 면 투하' : '끓는다! 스프 먼저') : '물 끓이는 중', x + w / 2, y + h / 2 + 0.5, h * 0.72, '#fff', 'center', w - 10); return;
  }
  const max = 20, X = (t) => x + (Math.min(max, Math.max(0, t)) / max) * w; let a = 0;
  g.save(); box(g, x, y, w, h, h / 2, '#fff', 0); g.clip(); for (const z of ZONES) { const b = Math.min(max, z.to); if (b > a) { g.fillStyle = z.color; g.fillRect(X(a), y, X(b) - X(a), h); } a = b; } g.restore();
  a = 0; for (const z of ZONES) { const b = Math.min(max, z.to); if (z.id === want) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeRect(X(a) + 1.5, y + 3, X(b) - X(a) - 3, h - 6); text(g, z.name[0] === '딱' ? '딱!' : z.name.slice(0, 2), (X(a) + X(b)) / 2, y + h / 2 + 0.5, h * 0.66, want === 'mid' ? '#fff' : INK, 'center', X(b) - X(a) - 6); } a = b; }
  box(g, x, y, w, h, h / 2, null, lw);
  const nx = X(p.cook); g.beginPath(); g.moveTo(nx - h * 0.42, y - h * 0.5); g.lineTo(nx + h * 0.42, y - h * 0.5); g.lineTo(nx, y + h * 0.22); g.closePath(); paint(g, p.ruined ? '#2a2522' : '#fff', 2.4); g.beginPath(); g.moveTo(nx, y); g.lineTo(nx, y + h); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
}
