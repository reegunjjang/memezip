'use strict';
const INK = { c: '#0095d6', m: '#e3176f', y: '#ffd21a', k: '#1d2124', mat: '#125a4d', mat2: '#1b6b5c', line: '#37857488', paper: '#fdfdfb' };
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, easeOut = t => 1 - (1 - t) ** 3;
const Art = (() => {
  const box = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } };
  const dot = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
  const poly = (c, pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
  const line = (c, pts, s, w) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
  const text = (c, s, x, y, size, f, al = 'left', fam = 'Sign') => { c.font = (fam === 'Sign' ? '400 ' : fam === 'b' ? '700 ' : '500 ') + size + 'px ' + (fam === 'Sign' ? '"Print Sign"' : '"Print Text"') + ',sans-serif'; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = f; c.fillText(s, x, y); };

  /* ---------- 표지 12종. 좌표는 mm, 원점은 왼쪽 위 ---------- */
  const COVER = {
    intro(c, w, h) { c.fillStyle = INK.y; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'multiply'; dot(c, w * .62, h * .6, 74, '#27b6ea'); dot(c, w * .36, h * .74, 56, '#f2559a'); c.globalCompositeOperation = 'source-over'; text(c, '대학생활과', 18, 58, 37, INK.k); text(c, '나', 18, 98, 37, INK.k); text(c, '교양 리포트', 19, h - 18, 12, INK.k, 'left', 'b'); },
    team(c, w, h) {
      c.fillStyle = '#0d9d63'; c.fillRect(0, 0, w, h); text(c, '우리 동네', 18, 52, 33, '#fff'); text(c, '분리배출 조사', 18, 86, 27, '#fff');
      for (let i = 0; i < 4; i++) { const x = 34 + i * 47, on = i === 1; c.lineWidth = 2.6; c.setLineDash(on ? [] : [6, 5]); c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, 172, 15, 0, TAU); c.moveTo(x - 20, 238); c.lineTo(x - 20, 212); c.arc(x, 212, 20, Math.PI, 0); c.lineTo(x + 20, 238); c.closePath(); if (on) { c.fillStyle = INK.y; c.fill(); } else c.stroke(); }
      c.setLineDash([]); c.fillStyle = '#fff'; c.fillRect(0, 238, w, 3); text(c, '4조 일동', 18, h - 20, 13, '#fff', 'left', 'b');
    },
    noodle(c, w, h) {
      c.fillStyle = '#1b2a63'; c.fillRect(0, 0, w, h); dot(c, w * .5, 100, 36, '#fff'); dot(c, w * .54, 97, 17, '#ffb21a');
      c.strokeStyle = '#ffd772'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(28 + i * 18, 152); c.bezierCurveTo(22 + i * 18, 140, 44 + i * 14, 140, 38 + i * 15, 128); c.stroke(); }
      c.beginPath(); c.moveTo(14, 150); c.lineTo(w - 14, 150); c.quadraticCurveTo(w - 20, 198, w * .5 + 24, 198); c.lineTo(w * .5 - 24, 198); c.quadraticCurveTo(20, 198, 14, 150); c.fillStyle = '#e2352f'; c.fill(); text(c, '야식의 시', w / 2, 42, 27, '#fff', 'center');
    },
    folio(c, w, h) { c.fillStyle = '#ff5b35'; c.fillRect(0, 0, w, h); c.beginPath(); c.moveTo(18, 112); c.quadraticCurveTo(w / 2, 20, w - 18, 112); c.quadraticCurveTo(w / 2, 204, 18, 112); c.fillStyle = '#fff'; c.fill(); dot(c, w / 2, 112, 38, INK.k); dot(c, w / 2 + 13, 99, 11, '#fff'); poly(c, [[w - 52, 0], [w, 0], [w, 52]], INK.k); text(c, '보는 사람', 16, h - 14, 20, INK.k); },
    recipe(c, w, h) {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8413c66'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 8, h); for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 8); box(c, 18, 20, w - 36, h - 40, 3, '#fff');
      c.save(); c.translate(w / 2 + 3, 147); c.rotate(.28); c.scale(.9, .9); c.beginPath(); c.moveTo(-23, -34); c.quadraticCurveTo(0, -46, 23, -34); c.quadraticCurveTo(34, 14, 4, 66); c.quadraticCurveTo(0, 72, -4, 66); c.quadraticCurveTo(-34, 14, -23, -34); c.fillStyle = '#f4f1e2'; c.fill(); c.strokeStyle = INK.k; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.moveTo(-23, -34); c.quadraticCurveTo(0, -46, 23, -34); c.quadraticCurveTo(28, -14, 25, 2); c.quadraticCurveTo(0, 12, -25, 2); c.quadraticCurveTo(-28, -14, -23, -34); c.fillStyle = '#9cc94a'; c.fill();
      for (const [a, l] of [[-.6, 40], [-.2, 50], [.2, 48], [.6, 38]]) { c.save(); c.translate(0, -38); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-13, -l * .6, 0, -l); c.quadraticCurveTo(13, -l * .6, 0, 0); c.fillStyle = '#238a45'; c.fill(); c.restore(); } c.restore();
      text(c, '우리 집 반찬', w / 2, 56, 23, INK.k, 'center'); text(c, '간장은 눈대중', w / 2, h - 30, 10, '#c7302b', 'center', 'b');
    },
    exam(c, w, h) { c.fillStyle = '#d8232a'; c.fillRect(0, 0, w, h); text(c, '1200', w / 2 + 4, 148, 70, '#fff', 'center'); c.fillStyle = INK.k; c.fillRect(0, 170, w, 40); text(c, '기출 총정리', w / 2, 198, 24, INK.y, 'center'); text(c, '오늘 밤 다 푼다', 16, 34, 15, '#fff', 'left', 'b'); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(26 + i * 32, 234, 10, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (i === 2) { c.fillStyle = '#fff'; c.fill(); } text(c, String(i + 1), 26 + i * 32, 238, 11, i === 2 ? '#d8232a' : '#fff', 'center', 'b'); } },
    plan(c, w, h) {
      c.fillStyle = '#1259a8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff26'; c.lineWidth = .8; c.beginPath(); for (let x = 9; x < w; x += 14) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 7; y < h; y += 14) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
      const P = (x, y, z) => [168 + (x - y) * .87, 150 + (x + y) * .42 - z], L = (...a) => line(c, a.map(p => P(...p)), '#fff', 2); c.lineJoin = 'round';
      for (const [x, y, z, a, b, d] of [[-50, -50, 0, 100, 100, 26], [-34, -50, 26, 84, 78, 24], [-10, -50, 50, 60, 52, 22]]) { const X = x + a, Y = y + b, Z = z + d; poly(c, [P(x, y, Z), P(X, y, Z), P(X, Y, Z), P(x, Y, Z)], '#2a74c6'); poly(c, [P(x, Y, z), P(X, Y, z), P(X, Y, Z), P(x, Y, Z)], '#1259a8'); poly(c, [P(X, y, z), P(X, Y, z), P(X, Y, Z), P(X, y, Z)], '#0f4c92'); L([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [x, y, Z]); L([x, Y, Z], [x, Y, z], [X, Y, z], [X, Y, Z]); L([X, Y, z], [X, y, z], [X, y, Z]); for (let i = 1; i < 6; i++) L([x + a * i / 6, Y, z + 6], [x + a * i / 6, Y, Z - 6]); }
      text(c, '언덕 위', 18, 40, 25, '#fff'); text(c, '작은 도서관', 18, 68, 25, '#fff'); text(c, '축척 1:200', 18, h - 16, 11, '#fff', 'left', 'b');
    },
    swing(c, w, h) { c.fillStyle = '#8edbe4'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7c76b'; c.fillRect(0, 238, w, h - 238); c.lineCap = 'round'; line(c, [[30, 246], [54, 120], [78, 246]], '#e2352f', 7); line(c, [[132, 246], [156, 120], [180, 246]], '#e2352f', 7); line(c, [[50, 120], [160, 120]], '#e2352f', 8); line(c, [[82, 122], [104, 206]], INK.k, 2.4); line(c, [[112, 122], [134, 198]], INK.k, 2.4); line(c, [[102, 208], [137, 197]], INK.k, 7); c.lineCap = 'butt'; text(c, '그네 교체의 건', 18, 50, 27, INK.k); text(c, '주민 회의 안건 1', 19, 74, 12, INK.k, 'left', 'b'); },
    catpark(c, w, h) {
      c.fillStyle = '#ffd21a'; c.fillRect(0, 0, w, h); box(c, 16, 58, w - 32, 122, 10, '#1b62b8'); text(c, 'P', 44, 158, 104, '#fff'); 
      c.fillStyle = INK.k; c.beginPath(); c.moveTo(76, 180); c.quadraticCurveTo(70, 128, 92, 116); c.lineTo(90, 92); c.lineTo(102, 103); c.lineTo(114, 103); c.lineTo(125, 92); c.lineTo(125, 118); c.quadraticCurveTo(142, 134, 136, 180); c.fill(); dot(c, 100, 116, 3.4, '#ffd21a'); dot(c, 116, 116, 3.4, '#ffd21a'); poly(c, [[106, 122], [110, 122], [108, 125]], '#ff8fb0');
      text(c, '주차장 고양이', 16, 36, 20, INK.k); text(c, '급식소 설치안', 16, 201, 13, INK.k, 'left', 'b');
    },
    final(c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const T = ['최종', '진짜 최종', '최종 수정 3', '이게 최종']; T.forEach((t, i) => { const y = 72 + i * 38, last = i === 3; if (last) { c.fillStyle = INK.y; c.fillRect(14, y - 31, 150, 40); } text(c, t, 20, y, 31, last ? INK.k : '#9aa0a3'); if (!last) { c.font = '400 31px "Print Sign",sans-serif'; line(c, [[16, y - 9], [24 + c.measureText(t).width, y - 13]], INK.m, 3.4); } }); c.fillStyle = INK.k; c.fillRect(0, 238, w, h - 238); text(c, '석사 학위 심사본', 20, 274, 15, '#fff', 'left', 'b'); },
    talk(c, w, h) { c.fillStyle = '#e3176f'; c.fillRect(0, 0, w, h); [36, 58, 50, 86, 118].forEach((v, i) => { c.fillStyle = i === 4 ? INK.y : '#fff'; c.fillRect(120 + i * 32, h - 26 - v, 24, v); }); text(c, '발표 자료', 20, 54, 35, '#fff'); text(c, '질문은', 20, 158, 16, '#fff', 'left', 'b'); text(c, '살살', 20, 180, 16, '#fff', 'left', 'b'); },
    thesis(c, w, h) { c.fillStyle = '#5d1026'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e6bb5c'; c.lineWidth = 2; c.strokeRect(13, 13, w - 26, h - 26); text(c, '졸업', w / 2, 90, 48, '#f0c96c', 'center'); c.save(); c.translate(w / 2, 152); poly(c, [[-42, -4], [0, -22], [42, -4], [0, 14]], '#f0c96c'); poly(c, [[-23, 9], [0, 19], [23, 9], [23, 24], [0, 34], [-23, 24]], '#f0c96c'); line(c, [[36, -5], [36, 24]], '#f0c96c', 2.4); dot(c, 36, 27, 4, '#f0c96c'); c.restore(); text(c, '석사 학위 논문', w / 2, 222, 14, '#f0c96c', 'center', 'b'); }
  };
  const cache = {};
  function cover(id) {
    if (cache[id]) return cache[id]; const [w, h] = SIZE[COVER_SIZE[id]], k = 2.6, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); COVER[id](c, w, h); return cache[id] = cv;
  }
  /* 재단 전 인쇄지. m = 변마다 남은 여백(mm), marks = 재단선이 찍힌 변 */
  function sheet(c, id, w, h, m, marks) {
    const x = -w / 2, y = -h / 2; c.fillStyle = INK.paper; c.fillRect(x - m.L, y - m.T, w + m.L + m.R, h + m.T + m.B);
    const b = { L: Math.min(3, m.L), R: Math.min(3, m.R), T: Math.min(3, m.T), B: Math.min(3, m.B) }; c.drawImage(cover(id), x - b.L, y - b.T, w + b.L + b.R, h + b.T + b.B);
    /* 재단선은 자를 변의 양 끝 10mm 에 찍힌다. 어떤 표지 위에서도 보이게 흰 테를 두른다 */
    const X = x + w, Y = y + h, L = 11, segs = { R: [[X, y, X, y + L], [X, Y - L, X, Y]], B: [[x, Y, x + L, Y], [X - L, Y, X, Y]], T: [[x, y, x + L, y], [X - L, y, X, y]] };
    for (const s of ['R', 'B', 'T']) if (marks[s] && m[s] > 0) for (const [wd, col] of [[1.7, '#fff'], [.5, INK.k]]) { c.beginPath(); for (const q of segs[s]) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); } c.strokeStyle = col; c.lineWidth = wd; c.stroke(); }
  }
  /* 스프링. u 는 바퀴 수, front 는 종이 앞쪽 반 바퀴 */
  function coil(c, x0, pitch, yc, A, from, to, color, front, wire = 3, spin = 0) {
    const hi = color === '#f3f4f1' ? '#ffffff' : '#ffffff88', lo = color === '#f3f4f1' ? '#a9b0ad' : color; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = Math.floor(from); i <= to; i++) {
      const a = Math.max(from, i + (front ? 0 : .5)), b = Math.min(to, i + (front ? .5 : 1)); if (b <= a) continue;
      const path = (s, t) => { c.beginPath(); for (let k = 0; k <= 8; k++) { const u = s + (t - s) * k / 8, X = x0 + u * pitch, Y = yc - A * Math.cos(u * TAU); k ? c.lineTo(X, Y) : c.moveTo(X, Y); } };
      path(a, b); c.strokeStyle = front ? '#00000055' : '#0000'; c.lineWidth = wire + 1.4; c.stroke(); c.strokeStyle = front ? color : shade(lo, -.35); c.lineWidth = wire; c.stroke();
      if (front) { const q = ((spin % 1) + 1) % 1 * .5, s = Math.max(a, i + q - .07), t = Math.min(b, i + q + .07); if (t > s) { path(s, t); c.strokeStyle = hi; c.lineWidth = wire * .5; c.stroke(); } }
    }
    c.lineCap = 'butt';
  }
  const shades = {};
  function shade(hex, k) { const key = hex + k; if (shades[key]) return shades[key]; const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return shades[key] = '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
  /* 다 된 책. 원점은 가운데, H 는 그려질 높이 */
  function book(c, id, k, coilColor, o = {}) {
    const [w, h] = SIZE[COVER_SIZE[id]], T = o.thick || 6, n = Math.floor((h - 6) / 11), d = T * .55; c.save(); c.scale(k, k); c.translate(-w / 2, -h / 2);
    c.fillStyle = '#00000038'; c.beginPath(); c.roundRect(5 + d, 7 + d, w + 1, h + 1, 3); c.fill();
    for (let i = 4; i > 0; i--) { c.fillStyle = i % 2 ? '#e3e5e1' : '#f8f8f5'; c.fillRect(d * i / 4, d * i / 4, w, h); }
    if (o.flip > 0) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = '#c9ced0'; c.fillRect(26, 30 + i * 20, (w - 50) * (i % 4 === 3 ? .55 : 1), 4); } }
    c.save(); if (o.flip > 0) { const f = Math.cos(o.flip * Math.PI); c.transform(f, -.12 * Math.sin(o.flip * Math.PI), 0, 1, 0, 0); if (f < 0) { c.fillStyle = '#f2f3f0'; c.fillRect(0, 0, w, h); } else c.drawImage(cover(id), 0, 0, w, h); } else c.drawImage(cover(id), 0, 0, w, h);
    if (!o.flip) { if (o.err > .9) { c.fillStyle = '#fff'; poly(c, [[w, 0], [w - o.err * .6, 0], [w - o.err * 2.6, h], [w, h]], '#fff'); } c.fillStyle = '#ffffff24'; c.fillRect(0, 0, 14, h); c.fillStyle = '#0000001c'; c.fillRect(14, 0, 1.2, h); } c.restore();
    const col = COIL[coilColor || 'black'][1], A = 7 + T * .35; for (let i = 0; i <= n; i++) { const y = (h - n * 11) / 2 + i * 11; dot(c, 8, y, 2.3, '#0009'); c.beginPath(); c.moveTo(8, y); c.bezierCurveTo(-2, y - 8, -A - 3, y - 3, -A * .7, y + 4); c.strokeStyle = '#0005'; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.3; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.moveTo(1, y - 5); c.lineTo(-4, y - 5.6); c.strokeStyle = '#ffffff88'; c.lineWidth = 1.2; c.stroke(); c.lineCap = 'butt'; }
    c.restore();
  }
  /* 아직 못 푼 주문: 갈색 포장지에 노끈 */
  function bundle(c, id, k) { const [w, h] = SIZE[COVER_SIZE[id]], x = -w / 2, y = -h / 2; c.save(); c.scale(k, k); c.fillStyle = '#0003'; c.fillRect(x + 9, y + 12, w, h); c.fillStyle = '#a87b45'; c.fillRect(x + 5, y + 6, w, h); c.fillStyle = '#cda066'; c.fillRect(x, y, w, h); poly(c, [[x, y], [x + w, y], [x + w * .5, y + h * .13]], '#dab27c'); poly(c, [[x, y + h], [x + w, y + h], [x + w * .5, y + h * .87]], '#bd8f55'); c.fillStyle = '#b98a50'; c.fillRect(x + w * .3, y, 1.6, h); line(c, [[x + w * .66, y], [x + w * .66, y + h + 6]], '#fff6de', 4); line(c, [[x, y + h * .4], [x + w + 5, y + h * .4]], '#fff6de', 4); const bx = x + w * .66, by = y + h * .4; c.strokeStyle = '#fff6de'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx + s * 34, by - 28, bx + s * 40, by + 10, bx, by); c.moveTo(bx, by); c.quadraticCurveTo(bx + s * 10, by + 14, bx + s * 18, by + 32); c.stroke(); } dot(c, bx, by, 5, '#fff6de'); c.restore(); }
  /* 재단용 고무판 */
  function mat(c, x0, y0, x1, y1, step = 20) {
    c.fillStyle = INK.mat; c.fillRect(x0, y0, x1 - x0, y1 - y0); const gx = Math.ceil(x0 / step), gy = Math.ceil(y0 / step);
    for (const big of [0, 1]) { c.beginPath(); for (let i = gx; i * step < x1; i++) if ((i % 5 === 0) == big) { c.moveTo(i * step, y0); c.lineTo(i * step, y1); } for (let i = gy; i * step < y1; i++) if ((i % 5 === 0) == big) { c.moveTo(x0, i * step); c.lineTo(x1, i * step); } c.strokeStyle = big ? '#5aa08f88' : '#2f7d6c77'; c.lineWidth = big ? 1.1 : .7; c.stroke(); }
  }
  function knob(c, x, y, r, hot) { dot(c, x + 2, y + 5, r, '#0004'); dot(c, x, y, r, hot ? INK.m : '#3a4146'); dot(c, x, y, r * .74, hot ? '#f2438e' : '#4d565c'); c.beginPath(); c.arc(x, y, r * .5, 3.5, 5); c.strokeStyle = '#ffffff99'; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt'; }
  return { forget: id => delete cache[id], box, dot, poly, line, text, cover, sheet, coil, shade, book, bundle, mat, knob, COVER };
})();

/* ---------- 손님 얼굴. 100×100 칸, 원점은 왼쪽 위 ---------- */
const People = (() => {
  const { box, dot, poly, line } = Art;
  const P = {
    fresh: { skin: '#f6cfae', hair: '#5b3520', top: '#ffd21a', style: 'bob', acc: 'strap', bg: '#8fdcf2' },
    leader: { skin: '#eebd96', hair: '#20242b', top: '#0d9d63', style: 'pony', acc: 'glass', bg: '#ffd9a0' },
    poet: { skin: '#f2c6a2', hair: '#33253f', top: '#1b2a63', style: 'curl', acc: 'scarf', bg: '#f5b7cf' },
    art: { skin: '#f4cbaa', hair: '#12a0a6', top: '#1d2124', style: 'beret', acc: 'ring', bg: '#ffb39b' },
    granny: { skin: '#eec09c', hair: '#dfe2e2', top: '#c9417a', style: 'perm', acc: 'wrinkle', bg: '#cfe8a9' },
    exam: { skin: '#f0c39e', hair: '#2b2b2e', top: '#7f8b92', style: 'hood', acc: 'band', bg: '#ffe27a' },
    arch: { skin: '#e8b78f', hair: '#26211f', top: '#1259a8', style: 'mess', acc: 'dark', bg: '#c5d5f0' },
    chief: { skin: '#e5b088', hair: '#4a4f52', top: '#4b6b57', style: 'side', acc: 'badge', bg: '#bfe6dc' },
    grad: { skin: '#f1c7a5', hair: '#1f1c22', top: '#efeff0', style: 'long', acc: 'glassdark', bg: '#d8c9a2' }
  };
  function draw(c, id, mood = 0, t = 0) { /* mood -1 울상, 0 보통, 1 활짝 */
    const p = P[id], H = p.hair, y = Math.sin(t * 2.2) * .8 + (mood > 0 ? -Math.abs(Math.sin(t * 7)) * 3 : 0); c.save(); c.fillStyle = p.bg; c.fillRect(0, 0, 100, 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); c.translate(0, y);
    if (p.style === 'long') box(c, 23, 26, 54, 62, 22, H); if (p.style === 'bob') box(c, 23, 24, 54, 46, 20, H); if (p.style === 'pony') { c.beginPath(); c.ellipse(80, 40, 9, 20, -.35, 0, TAU); c.fillStyle = H; c.fill(); }
    if (p.style === 'hood') { c.beginPath(); c.ellipse(50, 50, 34, 38, 0, 0, TAU); c.fillStyle = Art.shade(p.top, -.12); c.fill(); }
    c.beginPath(); c.moveTo(10, 112); c.quadraticCurveTo(12, 80, 38, 77); c.lineTo(62, 77); c.quadraticCurveTo(88, 80, 90, 112); c.fillStyle = p.top; c.fill(); box(c, 42, 66, 16, 18, 7, Art.shade(p.skin, -.12));
    if (p.acc === 'scarf') box(c, 33, 73, 34, 12, 6, '#e2352f'); if (p.acc === 'strap') line(c, [[26, 80], [36, 104]], '#1d7fb8', 6); if (p.acc === 'badge') { poly(c, [[50, 80], [42, 78], [46, 104], [54, 104], [58, 78]], '#fff'); poly(c, [[47, 80], [53, 80], [55, 104], [45, 104]], '#d8232a'); }
    dot(c, 28, 50, 5, p.skin); dot(c, 72, 50, 5, p.skin); c.beginPath(); c.moveTo(29, 40); c.quadraticCurveTo(29, 22, 50, 22); c.quadraticCurveTo(71, 22, 71, 40); c.quadraticCurveTo(72, 74, 50, 75); c.quadraticCurveTo(28, 74, 29, 40); c.fillStyle = p.skin; c.fill();
    c.fillStyle = H; c.beginPath();
    if (p.style === 'perm') { for (const [x, yy, r] of [[30, 32, 11], [38, 22, 11], [50, 18, 12], [62, 22, 11], [70, 32, 11], [27, 43, 7], [73, 43, 7]]) dot(c, x, yy, r, H); }
    else if (p.style === 'curl') { for (const [x, yy, r] of [[31, 31, 10], [41, 24, 11], [53, 22, 11], [64, 27, 10], [71, 37, 7], [28, 41, 7]]) dot(c, x, yy, r, H); }
    else if (p.style === 'mess') poly(c, [[26, 44], [24, 28], [32, 30], [33, 16], [42, 22], [50, 11], [56, 21], [68, 15], [67, 27], [77, 28], [73, 44], [67, 33], [58, 37], [50, 31], [41, 37], [34, 33]], H);
    else if (p.style === 'side') { c.moveTo(27, 44); c.quadraticCurveTo(24, 17, 54, 18); c.quadraticCurveTo(76, 20, 73, 44); c.quadraticCurveTo(70, 32, 62, 30); c.quadraticCurveTo(46, 34, 36, 29); c.quadraticCurveTo(30, 33, 27, 44); c.fill(); }
    else { c.moveTo(26, 46); c.quadraticCurveTo(24, 17, 50, 17); c.quadraticCurveTo(76, 17, 74, 46); c.quadraticCurveTo(70, 34, 60, 32); c.quadraticCurveTo(46, 40, 34, 34); c.quadraticCurveTo(29, 38, 26, 46); c.fill(); }
    if (p.style === 'beret') { c.beginPath(); c.ellipse(46, 21, 29, 11, -.18, 0, TAU); c.fillStyle = '#e2352f'; c.fill(); line(c, [[46, 12], [45, 6]], '#e2352f', 3); }
    if (p.acc === 'band') { c.fillStyle = '#fff'; c.fillRect(28.5, 32, 43, 8); dot(c, 50, 36, 3, '#d8232a'); }
    c.strokeStyle = c.fillStyle = INK.k; c.lineWidth = 2.6; c.lineCap = 'round'; const blink = t % 3.7 > 3.58;
    for (const x of [40, 60]) { c.beginPath(); if (mood > 0) { c.arc(x, 50, 4.4, Math.PI, 0); c.stroke(); } else if (blink) { c.moveTo(x - 4, 49); c.lineTo(x + 4, 49); c.stroke(); } else dot(c, x, 49, 3.1, INK.k); if (mood < 0) line(c, [[x - 5, x < 50 ? 43 : 39], [x + 5, x < 50 ? 39 : 43]], INK.k, 2.4); }
    if (p.acc === 'dark' || p.acc === 'glassdark') for (const x of [40, 60]) { c.beginPath(); c.arc(x, 51, 6, .4, 2.74); c.strokeStyle = '#8a5a6a88'; c.lineWidth = 2.6; c.stroke(); }
    if (p.acc === 'glass' || p.acc === 'glassdark') { c.strokeStyle = INK.k; c.lineWidth = 1.8; for (const x of [40, 60]) { c.beginPath(); c.arc(x, 49, 8.2, 0, TAU); c.stroke(); } line(c, [[48, 48], [52, 48]], INK.k, 1.8); }
    if (p.acc === 'wrinkle') for (const [x, d] of [[30.5, 1], [69.5, -1]]) line(c, [[x, 55], [x + d * 4, 58]], '#b9805f', 1.6);
    if (p.acc === 'ring') dot(c, 72, 57, 2.4, INK.y);
    if (mood > 0 || p.acc === 'wrinkle') for (const x of [35, 65]) { c.beginPath(); c.ellipse(x, 58, 4, 2.4, 0, 0, TAU); c.fillStyle = '#f0708088'; c.fill(); }
    c.beginPath(); c.strokeStyle = INK.k; c.lineWidth = 2.6; if (mood > 0) { c.moveTo(42, 60); c.quadraticCurveTo(50, 73, 58, 60); c.closePath(); c.fillStyle = '#a3243b'; c.fill(); c.stroke(); } else if (mood < 0) { c.arc(50, 68, 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); poly(c, [[74, 30], [79, 40], [69, 40]], '#5cc3f0'); dot(c, 74, 41, 5, '#5cc3f0'); } else { c.moveTo(45, 63); c.quadraticCurveTo(50, 66, 55, 63); c.stroke(); }
    c.restore();
  }
  return { draw, P };
})();
