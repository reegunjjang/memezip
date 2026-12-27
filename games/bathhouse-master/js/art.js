'use strict';
/* 손으로 그린 부품들: 간식, 손님, 간판 글자판 */
const C = { ink: '#16324a', wall: '#7cc4be', wallLine: '#68b1ac', floor: '#e9f0e6', floorLine: '#cfddd2', white: '#fbfdf8', cobalt: '#24549c', red: '#d9412f',
  banana: '#f5cd45', wood: '#c1834a', woodDark: '#8f5a2e', green: '#4fa35f', mitt: '#3f9d63', led: '#ff5a3c' };
const SIGN = '"Bath Sign","Noto Serif CJK KR",serif', BODY = '"Bath Body","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif';
const TONES = ['#f6cfa9', '#eebd92', '#dda478', '#f9dabb'], CLOTHS = ['#fdfdf7', '#f3b4a2', '#a9d3e8', '#f6dd8a', '#b8dcae'];
const TAU = Math.PI * 2;

function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
function oval(g, x, y, a, b, rot) { g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, TAU); }
function paint(g, fill, stroke, lw) { if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); } }
function line(g, pts, stroke, lw) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }

/* 간식과 도구 아이콘. 중심 (x,y), 한 변 s */
function icon(g, k, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.lineJoin = g.lineCap = 'round';
  if (k === 'milk') {
    g.beginPath(); g.moveTo(-6, -13); g.lineTo(-6, -8); g.quadraticCurveTo(-11, -4, -11, 2); g.lineTo(-11, 14); g.quadraticCurveTo(-11, 18, -7, 18); g.lineTo(7, 18); g.quadraticCurveTo(11, 18, 11, 14); g.lineTo(11, 2); g.quadraticCurveTo(11, -4, 6, -8); g.lineTo(6, -13); g.closePath(); paint(g, '#fbe48c', C.ink, 2.4);
    g.beginPath(); g.moveTo(-6, 1); g.quadraticCurveTo(-4, 11, 7, 8); g.quadraticCurveTo(0, 7, -2, 0); g.closePath(); paint(g, '#eeb21f', C.ink, 1.6);
    rr(g, -8, -19, 16, 7, 2.5); paint(g, C.red, C.ink, 2.2); line(g, [[-8, 4], [-8, 12]], 'rgba(255,255,255,.9)', 2);
  } else if (k === 'egg') {
    g.save(); g.translate(6, -3); g.rotate(0.3); oval(g, 0, 0, 10, 13); paint(g, '#a8683a', C.ink, 2.2); g.restore();
    g.save(); g.translate(-5, 4); g.rotate(-0.18); g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(8, -13, 12, -2, 11, 4); g.bezierCurveTo(10, 11, 5, 14, 0, 14); g.bezierCurveTo(-5, 14, -10, 11, -11, 4); g.bezierCurveTo(-12, -2, -8, -13, 0, -14); g.closePath(); paint(g, '#cf8f55', C.ink, 2.4);
    line(g, [[-8, 2], [-4, -2], [0, 3], [4, -1], [8, 3]], '#7d4a24', 1.8); g.fillStyle = 'rgba(255,255,255,.55)'; oval(g, -4, -7, 2, 3.4, 0.4); g.fill(); g.restore();
  } else if (k === 'sik') {
    g.beginPath(); g.moveTo(-12, -11); g.lineTo(-9, 16); g.quadraticCurveTo(-8.6, 18, -6, 18); g.lineTo(6, 18); g.quadraticCurveTo(8.6, 18, 9, 16); g.lineTo(12, -11); g.closePath(); paint(g, '#f4f8f4', C.ink, 2.4);
    g.beginPath(); g.moveTo(-10.4, -5); g.lineTo(-8, 15); g.quadraticCurveTo(-8, 16.4, -6, 16.4); g.lineTo(6, 16.4); g.quadraticCurveTo(8, 16.4, 8, 15); g.lineTo(10.4, -5); g.closePath(); paint(g, '#d9b27a');
    g.fillStyle = '#fff8e6'; [[-5, -3], [1, -4], [6, -2], [-2, 0], [4, 2], [-5, 12], [0, 13], [5, 12], [-1, 9]].forEach(p => { oval(g, p[0], p[1], 2.3, 1.2, p[0]); g.fill(); });
    line(g, [[3, -9], [7, -20]], C.cobalt, 3); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-7, 0, 2, 9);
  } else if (k === 'mitt') {
    g.save(); g.rotate(0.12); rr(g, -12, -15, 24, 31, 5); paint(g, C.mitt, C.ink, 2.4);
    g.beginPath(); for (let i = -10; i < 13; i += 5) { g.moveTo(-11, i); g.lineTo(11, i - 4); } g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.7; g.stroke(); rr(g, -12, 10, 24, 6, 2); paint(g, '#fff', C.ink, 2); g.restore();
  } else if (k === 'key') {
    circ(g, 0, -7, 9); paint(g, C.banana, C.ink, 2.4); circ(g, 0, -7, 3); paint(g, C.ink); line(g, [[0, 2], [0, 17]], C.ink, 5); line(g, [[0, 15], [6, 15]], C.ink, 3.4); line(g, [[0, 9], [5, 9]], C.ink, 3.4);
  } else if (k === 'steam') {
    g.strokeStyle = C.red; g.lineWidth = 4; [-9, 0, 9].forEach((px, i) => { const h = i === 1 ? 18 : 13; g.beginPath(); g.moveTo(px, 5); g.bezierCurveTo(px - 6, -h * 0.3, px + 6, -h * 0.5, px, -h); g.stroke(); }); g.beginPath(); g.arc(0, 4, 15, 0.25, Math.PI - 0.25); g.stroke();
  }
  g.restore();
}

/* 7칸 전광 숫자 */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
function led(g, str, x, y, h, on) {
  const w = h * 0.54, t = h * 0.13, gap = h * 0.17;
  for (const ch of str) {
    if (ch === '.') { g.fillStyle = on; g.fillRect(x - gap * 0.55, y + h - t, t, t); x += t * 0.9; continue; }
    const s = SEG[ch] || ''; const seg = (k, a, b, c, d) => { g.fillStyle = s.includes(k) ? on : 'rgba(255,255,255,.07)'; g.fillRect(a, b, c, d); };
    seg('a', x + t * 0.6, y, w - t * 1.2, t); seg('g', x + t * 0.6, y + (h - t) / 2, w - t * 1.2, t); seg('d', x + t * 0.6, y + h - t, w - t * 1.2, t);
    seg('f', x, y + t * 0.5, t, h / 2 - t * 0.6); seg('b', x + w - t, y + t * 0.5, t, h / 2 - t * 0.6); seg('e', x, y + h / 2 + t * 0.1, t, h / 2 - t * 0.6); seg('c', x + w - t, y + h / 2 + t * 0.1, t, h / 2 - t * 0.6);
    x += w + gap;
  }
}

function face(g, f, look, t) {
  const y = -45; g.strokeStyle = g.fillStyle = C.ink; g.lineWidth = 2; g.lineCap = 'round';
  g.save(); g.globalAlpha = f === 'cold' ? 0 : f === 'hot' ? 0.75 : 0.45; g.fillStyle = f === 'hot' || f === 'angry' ? '#ef4a32' : '#ef8a74'; oval(g, -8, y + 4, 3.4, 2.2); g.fill(); oval(g, 8, y + 4, 3.4, 2.2); g.fill(); g.restore();
  g.fillStyle = C.ink;
  if (f === 'happy') { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 5.2, y + 1.5, 2.8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.beginPath(); g.arc(0, y + 3.6, 3.4, 0.15, Math.PI - 0.15); g.closePath(); paint(g, '#b8352a', C.ink, 1.4); }
  else if (f === 'hot') { for (const s of [-1, 1]) line(g, [[s * 7.6, y - 2.4], [s * 3.6, y], [s * 7.6, y + 2]], C.ink, 1.9); oval(g, 0, y + 7, 2.8, 3.4); paint(g, '#7d1f19'); }
  else if (f === 'cold') { for (const s of [-1, 1]) { circ(g, s * 5, y, 1.7); g.fill(); } const j = Math.sin(t * 40) * 0.5; line(g, [[-5, y + 7 + j], [-2.5, y + 5.4], [0, y + 7 + j], [2.5, y + 5.4], [5, y + 7 + j]], C.ink, 1.7); }
  else if (f === 'angry') { for (const s of [-1, 1]) { line(g, [[s * 8, y - 5], [s * 3, y - 2.6]], C.ink, 2.2); circ(g, s * 5, y + 0.6, 1.7); g.fillStyle = C.ink; g.fill(); } g.beginPath(); g.arc(0, y + 9, 3.6, Math.PI * 1.15, Math.PI * 1.85); g.strokeStyle = C.ink; g.stroke(); }
  else if (f === 'dizzy') { for (const s of [-1, 1]) { line(g, [[s * 5 - 2.2, y - 2.2], [s * 5 + 2.2, y + 2.2]], C.ink, 1.9); line(g, [[s * 5 + 2.2, y - 2.2], [s * 5 - 2.2, y + 2.2]], C.ink, 1.9); } oval(g, 0, y + 6.4, 2.6, 3.2); paint(g, '#7d1f19'); }
  else { const b = (t * 0.37 + look.length) % 1 > 0.95; for (const s of [-1, 1]) { if (b) line(g, [[s * 5 - 2, y], [s * 5 + 2, y]], C.ink, 1.8); else { circ(g, s * 5, y, 1.8); g.fillStyle = C.ink; g.fill(); } } line(g, [[-2, y + 5.6], [2, y + 5.6]], C.ink, 1.8); }
}
function sheepTowel(g, col) {
  for (const s of [-1, 1]) { circ(g, s * 15.5, -52, 7); paint(g, col, C.ink, 2); g.beginPath(); g.arc(s * 15.5, -52, 3.2, 0.4, Math.PI * 1.75); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke(); }
  g.beginPath(); g.moveTo(-14, -49); g.quadraticCurveTo(-14, -63, 0, -63); g.quadraticCurveTo(14, -63, 14, -49); g.quadraticCurveTo(0, -54, -14, -49); g.closePath(); paint(g, col, C.ink, 2);
}
function head(g, look, tone, f, t) {
  const skin = f === 'hot' ? '#f39a7c' : f === 'cold' ? '#c3d6e6' : TONES[tone];
  if (look === 'bob') { rr(g, -16, -60, 32, 27, 13); paint(g, '#3a2a28', C.ink, 2); }
  if (look === 'perm') { [[-12, -40], [12, -40]].forEach(p => { circ(g, p[0], p[1], 6); paint(g, '#5b3a34', C.ink, 2); }); }
  for (const s of [-1, 1]) { circ(g, s * 12.6, -44, 3); paint(g, skin, C.ink, 1.8); }
  oval(g, 0, -46, 13.2, 12.8); paint(g, skin, C.ink, 2.2);
  if (look === 'sheep') sheepTowel(g, '#fdfdf8');
  else if (look === 'perm') { [[-11, -53], [-6, -59], [1, -61], [7, -58], [12, -52]].forEach(p => { circ(g, p[0], p[1], 5.6); paint(g, '#5b3a34', C.ink, 2); }); g.fillStyle = '#5b3a34'; oval(g, 0, -56, 11, 4); g.fill(); }
  else if (look === 'crop' || look === 'bun' || look === 'bob') { const col = look === 'crop' ? '#2c2c33' : '#3a2a28'; if (look === 'bun') { circ(g, 0, -63, 6); paint(g, col, C.ink, 2); } g.beginPath(); g.moveTo(-13.6, -47); g.quadraticCurveTo(-13, -60, 0, -60.4); g.quadraticCurveTo(13, -60, 13.6, -47); g.quadraticCurveTo(9, -54, 0, -53.6); g.quadraticCurveTo(-9, -54, -13.6, -47); g.closePath(); paint(g, col, C.ink, 2); }
  else if (look === 'kid') { g.beginPath(); g.moveTo(-13.8, -46); g.quadraticCurveTo(-14, -61, 0, -61); g.quadraticCurveTo(14, -61, 13.8, -46); g.lineTo(9, -51); g.lineTo(-9, -51); g.closePath(); paint(g, '#2c2c33', C.ink, 2); }
  else if (look === 'hiker') { [[-12, -46], [12, -46]].forEach(p => { circ(g, p[0], p[1], 4.4); paint(g, '#5b3a34', C.ink, 1.8); }); g.beginPath(); g.arc(0, -52, 13, Math.PI, 0); g.closePath(); paint(g, '#5b3a34', C.ink, 2); rr(g, -14, -56, 28, 5, 2); paint(g, '#fff', C.ink, 1.8); g.beginPath(); g.moveTo(-15, -52); g.quadraticCurveTo(0, -60, 15, -52); g.quadraticCurveTo(19, -46, 13, -47); g.quadraticCurveTo(0, -53, -13, -47); g.quadraticCurveTo(-19, -46, -15, -52); g.closePath(); paint(g, 'rgba(217,65,47,.92)', C.ink, 2); }
  else { g.fillStyle = 'rgba(255,255,255,.7)'; oval(g, -5, -55, 3.4, 1.8, -0.5); g.fill(); }
  if (look === 'elder') { for (const s of [-1, 1]) { circ(g, s * 12.5, -49, 4); paint(g, '#f4f4ef', C.ink, 1.8); } rr(g, -9, -64, 18, 7, 2); paint(g, '#fff', C.ink, 2); line(g, [[-8, -60.5], [8, -60.5]], C.cobalt, 1.6); }
  face(g, f, look, t);
  if (look === 'elder') { for (const s of [-1, 1]) line(g, [[s * 8, -50.4], [s * 3, -49.4]], '#fff', 3); g.beginPath(); g.moveTo(-6, -38.6); g.quadraticCurveTo(0, -43.6, 6, -38.6); g.quadraticCurveTo(0, -39.6, -6, -38.6); g.closePath(); paint(g, '#fff', C.ink, 1.5); }
  if (f === 'hot') { g.fillStyle = '#7cc9ea'; [[-15, -56], [15, -58]].forEach((p, i) => { oval(g, p[0], p[1] + (t * 14 + i * 5) % 9, 1.8, 2.8); g.fill(); }); }
}
/* 발끝이 (x,y)인 손님 */
function person(g, o) {
  const k = o.s * (o.look === 'kid' ? 0.82 : 1), t = o.t || 0, f = o.face || 'ok'; g.save(); g.translate(o.x, o.y); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const cloth = CLOTHS[o.cloth], skin = TONES[o.tone];
  if (o.pose === 'bath') {
    g.save(); g.beginPath(); g.rect(-40, -90, 80, 84 + Math.sin(t * 2 + o.x) * 1.2); g.clip(); g.translate(0, 24);
    g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(-18, -34, 0, -35); g.quadraticCurveTo(18, -34, 18, -8); g.closePath(); paint(g, f === 'hot' ? '#f39a7c' : skin, C.ink, 2); head(g, o.look, o.tone, f, t); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; oval(g, 0, -5, 21 + Math.sin(t * 3 + o.x) * 1.5, 4.5); g.stroke(); g.restore(); return;
  }
  if (o.pose === 'lie') {
    g.save(); g.rotate(-Math.PI / 2); g.translate(0, 24); g.scale(0.86, 0.86);
    rr(g, -13, -34, 26, 46, 11); paint(g, skin, C.ink, 2.2); rr(g, -14, -8, 28, 20, 6); paint(g, cloth, C.ink, 2.2); for (const s of [-1, 1]) { rr(g, s * 6.5 - 4, 11, 8, 13, 4); paint(g, skin, C.ink, 2); } head(g, o.look, o.tone, f, t); g.restore(); g.restore(); return;
  }
  if (o.pose === 'slip') { g.translate(0, -14); g.rotate(-1.25 + Math.sin(t * 16) * 0.12); g.translate(0, 26); }
  g.fillStyle = 'rgba(22,50,74,.16)'; if (o.pose !== 'slip') { oval(g, 0, 0, 14, 4); g.fill(); }
  const w = o.pose === 'walk' ? Math.sin(t * 11 + o.x * 0.02) : 0, bob = o.pose === 'walk' ? -Math.abs(w) * 2 : 0;
  if (o.pose === 'slip') { line(g, [[-5, -10], [-13, 0]], C.ink, 9); line(g, [[-5, -10], [-13, 0]], skin, 5.4); line(g, [[5, -10], [15, -2]], C.ink, 9); line(g, [[5, -10], [15, -2]], skin, 5.4); }
  else for (const s of [-1, 1]) { const fy = -Math.max(0, w * s) * 5; line(g, [[s * 5.5, -12], [s * 5.5 + w * s * 1.6, fy - 2]], C.ink, 9); line(g, [[s * 5.5, -12], [s * 5.5 + w * s * 1.6, fy - 2]], skin, 5.4); }
  g.translate(0, bob);
  const up = f === 'happy' && o.cheer;
  for (const s of [-1, 1]) { const ax = up ? 19 : o.pose === 'slip' ? 21 : 15.5, ay = up ? -44 : o.pose === 'slip' ? -38 : -16 + w * s * 3; line(g, [[s * 10, -29], [s * ax, ay]], C.ink, 9); line(g, [[s * 10, -29], [s * ax, ay]], skin, 5.4); }
  g.beginPath(); g.moveTo(-9, -35); g.quadraticCurveTo(0, -37, 9, -35); g.lineTo(13.5, -9); g.quadraticCurveTo(0, -5, -13.5, -9); g.closePath(); paint(g, cloth, C.ink, 2.2);
  line(g, [[-12, -13], [12, -13]], o.cloth ? 'rgba(255,255,255,.8)' : C.cobalt, 2); line(g, [[4, -34], [-2, -24]], 'rgba(22,50,74,.35)', 1.6);
  head(g, o.look, o.tone, f, t); g.restore();
}

/* 타일 산수화: 벽 그림, 제목, 자격증에서 함께 쓴다 */
function mural(g, x, y, w, h, cell) {
  const nx = Math.ceil(w / cell), ny = Math.ceil(h / cell); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const ridge = (u, a, b, c) => a + Math.sin(u * 5.1 + b) * c + Math.sin(u * 11.7 + b * 2) * c * 0.4;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = i / nx * (w / h) * 0.55, v = j / ny; let col = v < 0.3 ? '#fbe6c0' : '#fdf0d6';
    const dx = (i + 0.5) * cell - w * 0.76, dy = (j + 0.5) * cell - h * 0.26; if (dx * dx + dy * dy < h * h * 0.022) col = '#e2553c';
    if (v > ridge(u, 0.44, 0.5, 0.1)) col = '#9fcfc9'; if (v > ridge(u, 0.56, 2.4, 0.09)) col = '#5fa8a8'; if (v > ridge(u, 0.68, 4.1, 0.06)) col = '#2f7f8c';
    if (v > 0.8) col = (i * 3 + j * 5) % 7 < 2 ? '#8fc7dd' : '#3f7fb8';
    const n = ((i * 73 + j * 151 + i * j * 7) % 17) / 17 - 0.5; g.fillStyle = col; g.fillRect(x + i * cell, y + j * cell, cell, cell); g.fillStyle = n > 0 ? `rgba(255,255,255,${n * 0.22})` : `rgba(22,50,74,${-n * 0.12})`; g.fillRect(x + i * cell, y + j * cell, cell, cell);
  }
  g.beginPath(); for (let i = 0; i <= nx; i++) { g.moveTo(x + i * cell, y); g.lineTo(x + i * cell, y + h); } for (let j = 0; j <= ny; j++) { g.moveTo(x, y + j * cell); g.lineTo(x + w, y + j * cell); } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Math.max(0.6, cell * 0.09); g.stroke(); g.restore();
}
function tiles(g, x, y, w, h, c, base, ln, lw) {
  g.fillStyle = base; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.beginPath();
  for (let i = 0; i <= w; i += c) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); } for (let j = 0; j <= h; j += c) { g.moveTo(x, y + j); g.lineTo(x + w, y + j); } g.strokeStyle = ln; g.lineWidth = lw; g.stroke(); g.restore();
}
