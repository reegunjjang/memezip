'use strict';
/* 가죽, 쇠장식, 연장 그림. 모두 캔버스로 그린다 */
const Art = (() => {
  const TAU = Math.PI * 2, MAT = '#1f4f46', MATLINE = '#34695e', PAPER = '#f1f3ee', INK = '#17231f', THREAD = '#ff7a3d';
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);

  /* 가죽 결: 잔주름 알갱이를 이음매 없이 찍는다 */
  let grain = null;
  function tile() {
    if (grain) return grain; const S = 256, c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(77); c.width = c.height = S;
    const cell = 8; for (let y = 0; y < S / cell; y++) for (let x = 0; x < S / cell; x++) {
      const px = (x + (y % 2) * 0.5 + (r() - 0.5) * 0.7) * cell, py = (y + 0.5 + (r() - 0.5) * 0.7) * cell, a = r() * 3, w = 3 + r() * 2.2, h = 2.4 + r() * 1.6;
      for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { if (px + ox < -8 || px + ox > S + 8 || py + oy < -8 || py + oy > S + 8) continue;
        g.lineWidth = 1.1; g.strokeStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(px + ox + 0.5, py + oy + 0.7, w, h, a, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(px + ox - 0.5, py + oy - 0.5, w * 0.8, h * 0.8, a, 0, TAU); g.stroke(); }
    }
    for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.03)'; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { g.beginPath(); g.ellipse(x + ox, y + oy, 30, 18, i, 0, TAU); g.fill(); } }
    return grain = c;
  }
  const pats = new WeakMap(); const pattern = g => { if (!pats.has(g)) pats.set(g, (q => (q.setTransform(new DOMMatrix([0.62, 0, 0, 0.62, 0, 0])), q))(g.createPattern(tile(), 'repeat'))); return pats.get(g); };

  /* 실제로 자른 모양 */
  const edgeAt = (o, w, i) => { const k = ((i % o.N) + o.N) % o.N, d = w && w.dev ? w.dev[k] : 0; return [o.p[k][0] + o.n[k][0] * d, o.p[k][1] + o.n[k][1] * d]; };
  function poly(g, o, w, dx = 0, dy = 0) { g.moveTo(...((q) => [q[0] + dx, q[1] + dy])(edgeAt(o, w, 0))); for (let i = 1; i < o.N; i++) { const q = edgeAt(o, w, i); g.lineTo(q[0] + dx, q[1] + dy); } g.closePath(); }
  const shape = (g, o, w, dx, dy) => { g.beginPath(); poly(g, o, w, dx, dy); };

  function mat(g, x0, y0, x1, y1, px = 1) {
    g.fillStyle = MAT; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.strokeStyle = MATLINE;
    for (const [st, lw] of [[40, 1], [200, 2.2]]) { g.lineWidth = lw * px; g.beginPath(); for (let x = Math.ceil(x0 / st) * st; x < x1; x += st) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = Math.ceil(y0 / st) * st; y < y1; y += st) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); }
  }
  /* 가죽 면: 색, 결, 비스듬한 빛 */
  function leather(g, path, color, box, hole) {
    g.save(); path(); g.fillStyle = color; g.fill(hole ? 'evenodd' : 'nonzero'); g.clip(hole ? 'evenodd' : 'nonzero'); g.fillStyle = pattern(g); g.fillRect(box[0] - 90, box[1] - 90, box[2] - box[0] + 180, box[3] - box[1] + 180);
    const l = g.createLinearGradient(box[0], box[1], box[0] + (box[2] - box[0]) * 0.7, box[3]); l.addColorStop(0, 'rgba(255,255,255,.2)'); l.addColorStop(0.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = l; g.fillRect(box[0] - 90, box[1] - 90, box[2] - box[0] + 180, box[3] - box[1] + 180); g.restore();
  }
  function press(g, color, draw, w = 3) { g.save(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = 'rgba(255,255,255,.2)'; g.save(); g.translate(1.2, 1.6); g.beginPath(); draw(g); g.stroke(); g.restore(); g.strokeStyle = mix(color, '#000000', 0.42); g.beginPath(); draw(g); g.stroke(); g.restore(); }

  const brass = (g, x0, y0, x1, y1) => { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, '#fbe9ab'); l.addColorStop(0.35, '#d3a53c'); l.addColorStop(0.62, '#8c6417'); l.addColorStop(1, '#e6c566'); return l; };
  function ringHw(g, x, y, out) {
    g.save(); g.lineCap = 'round'; const a = Math.atan2(out[1], out[0]); g.translate(x, y); g.rotate(a); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 9; g.beginPath(); g.arc(30, 5, 36, 0, TAU); g.stroke();
    g.strokeStyle = brass(g, -10, -36, 60, 36); g.lineWidth = 9; g.beginPath(); g.arc(28, 0, 36, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(28, 0, 37.5, 3.6, 5.2); g.stroke(); g.restore();
  }
  function eyelet(g, x, y, r = 11) { g.fillStyle = brass(g, x - r, y - r, x + r, y + r); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#15120d'; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); }

  /* 뒤에 깔리는 부속 */
  function behind(g, j) {
    const b = j.o.box;
    if (j.hw === 'cards') { const T = j.shape === 'wave' ? [[-150, -176, 300, 220, '#f4f1e6'], [-140, -156, 300, 200, j.thread === '#8e1f3c' ? '#3fa796' : '#ff7a3d']] : [[-168, -170, 330, 200, '#f4f1e6'], [-160, -150, 330, 200, '#ff7a3d']];
      for (const [x, y, w, h, c] of T) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.roundRect(x + 4, y + 5, w, h, 16); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill(); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 22, y + 13, w * 0.34, 6); } }
    if (j.hw === 'bag') { const y = b[1] + 22; g.lineCap = 'round'; for (const [dx, dy, c, w] of [[5, 8, 'rgba(0,0,0,.25)', 24], [0, 0, mix(j.skin, '#000000', 0.32), 24], [-1, -2, j.skin, 16]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-96 + dx, y + dy); g.bezierCurveTo(-96 + dx, y - 172 + dy, 96 + dx, y - 172 + dy, 96 + dx, y + dy); g.stroke(); }
      g.setLineDash([9, 6]); g.strokeStyle = j.thread; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-96, y); g.bezierCurveTo(-96, y - 172, 96, y - 172, 96, y); g.stroke(); g.setLineDash([]); }
  }
  /* 가죽 위 눌러 찍은 무늬 */
  function deboss(g, j) {
    const c = j.skin;
    if (j.shape === 'fish') { press(g, c, q => { q.moveTo(-86, -58); q.quadraticCurveTo(-58, 0, -86, 58); for (const [x, y] of [[-34, -34], [-34, 8], [6, -56], [6, -14], [6, 28], [46, -34], [46, 8]]) { q.moveTo(x, y); q.quadraticCurveTo(x + 24, y + 13, x, y + 27); } q.moveTo(136, -22); q.lineTo(168, -46); q.moveTo(136, 22); q.lineTo(168, 46); }, 4); g.fillStyle = mix(c, '#000000', 0.6); g.beginPath(); g.arc(-112, -22, 8, 0, TAU); g.fill(); }
    if (j.shape === 'cat') { press(g, c, q => { q.moveTo(-8, 40); q.quadraticCurveTo(-24, 58, -38, 44); q.moveTo(8, 40); q.quadraticCurveTo(24, 58, 38, 44); q.moveTo(0, 30); q.lineTo(-4, 40); q.moveTo(0, 30); q.lineTo(4, 40); for (const s of [-1, 1]) { q.moveTo(s * 62, 26); q.lineTo(s * 102, 18); q.moveTo(s * 62, 38); q.lineTo(s * 100, 42); } }, 4); for (const s of [-1, 1]) { g.fillStyle = '#ffc94d'; g.beginPath(); g.ellipse(s * 50, -4, 19, 17, 0, 0, TAU); g.fill(); g.fillStyle = '#121317'; g.beginPath(); g.ellipse(s * 50, -4, 6, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 50 - 5, -10, 3.4, 0, TAU); g.fill(); } g.fillStyle = '#ff9d8a'; g.beginPath(); g.moveTo(-8, 24); g.lineTo(8, 24); g.lineTo(0, 33); g.closePath(); g.fill(); }
    if (j.hw === 'cards') { const y = j.shape === 'wave' ? 34 : -34; press(g, c, q => { q.moveTo(-150, y); q.lineTo(-58, y); q.quadraticCurveTo(-46, y, -40, y + 12); q.quadraticCurveTo(0, y + 52, 40, y + 12); q.quadraticCurveTo(46, y, 58, y); q.lineTo(150, y); }, 4); }
    if (j.shape === 'drop') press(g, c, q => { q.moveTo(0, 2); q.bezierCurveTo(-26, 40, -34, 52, -34, 66); q.arc(0, 66, 34, Math.PI, 0, true); q.bezierCurveTo(34, 52, 26, 40, 0, 2); }, 4);
    if (j.shape === 'rodeo') press(g, c, q => { for (const x of [-60, 180]) { q.moveTo(x - 26, 0); q.quadraticCurveTo(x, -26, x + 26, 0); q.quadraticCurveTo(x, 26, x - 26, 0); } }, 3.4);
    if (j.hw === 'bag') { const sad = j.shape === 'saddle', b = j.o.box, x = sad ? 156 : 146; const f = q => { q.moveTo(-x, b[1] + 18); q.bezierCurveTo(-x - 6, 0, sad ? -70 : -120, sad ? 6 : 40, 0, sad ? 66 : 40); q.bezierCurveTo(sad ? 70 : 120, sad ? 6 : 40, x + 6, 0, x, b[1] + 18); }; press(g, c, f, 5); }
  }
  function front(g, j, w) {
    const b = j.o.box;
    if (j.hw === 'ring') { const [x, y] = j.ring, out = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, -1]; eyelet(g, x, y); ringHw(g, x + out[0] * 6, y + out[1] * 6, out); }
    if (j.hw === 'buckle') { for (const x of j.shape === 'belt' ? [120, 160, 200, 240] : [118, 238]) eyelet(g, x, 0, 8);
      g.save(); g.translate(b[0] + 14, 0); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.roundRect(-58, -62, 92, 136, 22); g.roundRect(-40, -42, 56, 96, 10); g.fill('evenodd'); g.fillStyle = brass(g, -60, -66, 40, 66); g.beginPath(); g.roundRect(-62, -68, 92, 136, 22); g.roundRect(-44, -48, 56, 96, 10); g.fill('evenodd'); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.roundRect(-58, -64, 84, 128, 19); g.stroke(); g.strokeStyle = brass(g, -50, -8, 30, 8); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 0); g.lineTo(-52, 0); g.stroke(); g.restore(); }
    if (j.hw === 'bag') { const y = j.shape === 'saddle' ? 50 : 30; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(-25, y - 17, 56, 46, 9); g.fill(); g.fillStyle = brass(g, -28, y - 22, 28, y + 24); g.beginPath(); g.roundRect(-28, y - 22, 56, 46, 9); g.fill(); g.fillStyle = mix('#8c6417', '#000000', 0.25); g.beginPath(); g.arc(0, y + 1, 12, 0, TAU); g.fill(); g.fillStyle = brass(g, -5, y - 14, 5, y + 16); g.beginPath(); g.roundRect(-4, y - 14, 8, 30, 4); g.fill(); for (const s of [-1, 1]) eyelet(g, s * 96, b[1] + 24, 9); }
  }

  function hole(g, x, y, a, r = 1) { g.save(); g.translate(x, y); g.rotate(a + 0.75); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(0.8, 1, 4.6 * r, 2.4 * r, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(12,8,5,.85)'; g.beginPath(); g.ellipse(0, 0, 4.4 * r, 2.1 * r, 0, 0, TAU); g.fill(); g.restore(); }
  /* 한 땀. t 는 당긴 세기: 1 이 알맞다 */
  function stitch(g, a, b, color, t = 1, th = 5.2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, loose = Math.max(0, 0.86 - t), hard = Math.max(0, t - 1.16);
    if (hard > 0) { g.strokeStyle = `rgba(0,0,0,${Math.min(0.3, 0.14 + hard * 0.5)})`; g.lineWidth = 2; g.beginPath(); for (const s of [-1, 1]) for (const u of [0.25, 0.75]) { g.moveTo(a[0] + dx * u + nx * s * 5, a[1] + dy * u + ny * s * 5); g.lineTo(a[0] + dx * u + nx * s * (11 + hard * 10), a[1] + dy * u + ny * s * (11 + hard * 10)); } g.stroke(); }
    const w = th * (1 + loose * 0.25 - Math.min(0.35, hard * 0.8)), s = 2.6, bow = loose * 26, p = [a[0] + dx * 0.07 - nx * s, a[1] + dy * 0.07 - ny * s], q = [b[0] - dx * 0.07 + nx * s, b[1] - dy * 0.07 + ny * s], c = [(p[0] + q[0]) / 2 + nx * bow, (p[1] + q[1]) / 2 + ny * bow];
    g.lineCap = 'round'; const go = (ox, oy) => { g.beginPath(); g.moveTo(p[0] + ox, p[1] + oy); g.quadraticCurveTo(c[0] + ox, c[1] + oy, q[0] + ox, q[1] + oy); g.stroke(); };
    g.strokeStyle = 'rgba(0,0,0,.36)'; g.lineWidth = w + 0.6; go(1 + loose * 4, 2.4 + loose * 6); g.strokeStyle = mix(color, '#000000', 0.2); g.lineWidth = w; go(0, 0); g.strokeStyle = color; g.lineWidth = w * 0.62; go(-0.5, -0.8); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = w * 0.2; go(-0.8, -1.5);
  }
  /* 단면에 바른 물감: 두께 th 를 굵기로 */
  function edgeCoat(g, o, w, color, wet) {
    if (!w.thick) return; const lv = [0.14, 0.4, 0.62, 1, 1.45, 1.9, 2.5]; g.lineCap = 'round'; g.lineJoin = 'round';
    const run = (test, col, lw, dx, dy) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); let on = false; for (let i = 0; i <= o.N; i++) { const k = i % o.N, q = edgeAt(o, w, k); if (test(w.thick[k])) { on ? g.lineTo(q[0] + dx, q[1] + dy) : g.moveTo(q[0] + dx, q[1] + dy); on = true; } else { if (on) g.lineTo(q[0] + dx, q[1] + dy); on = false; } } g.stroke(); };
    for (let l = 0; l < lv.length; l++) { const lo = lv[l], hi = lv[l + 1] || 99; run(t => t >= lo && t < hi, l === 0 ? rgba(color, 0.35) : l === 1 ? rgba(color, 0.7) : color, [4, 5, 6.5, 7.5, 9, 12, 15][l], 0, 0); }
    run(t => t > 0.62, wet ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.24)', 1.6, -1, -1.6);
  }
  const angles = (s, h) => h.map(u => { const d = s.dir(u); return Math.atan2(d[1], d[0]); });

  /* 작품 한 점. w: {dev, holes, ten, thick}, o: {shadow, hw, crease, wet, stitches} */
  function piece(g, j, w, o = {}) {
    const O = j.o, S = j.s;
    if (o.hw) behind(g, j);
    if (o.shadow !== false) for (const [d, a] of [[14, 0.1], [9, 0.12], [5, 0.16]]) { g.fillStyle = `rgba(4,16,13,${a})`; shape(g, O, w, d * 0.6, d); g.fill(); }
    g.fillStyle = mix('#c79a6a', j.skin, 0.25); shape(g, O, w, 0.6, 3.4); g.fill();
    leather(g, () => shape(g, O, w), j.skin, O.box);
    g.save(); shape(g, O, w); g.clip(); g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.12)'; g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.16)'; g.stroke(); g.restore();
    { g.lineWidth = 2.4; g.strokeStyle = '#e2bf95'; shape(g, O, w); g.stroke(); }
    deboss(g, j);
    if (o.crease || (w && w.holes)) { g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.2)'; g.beginPath(); S.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
    if (w && w.holes) {
      const H = w.holes, A = angles(S, H), n = o.stitches ?? (w.ten ? w.ten.length : 0);
      if (w.scars) for (const u of w.scars) { const q = S.at(u), d = S.dir(u); hole(g, q[0], q[1], Math.atan2(d[1], d[0]), 0.75); }
      for (let i = 0; i < H.length; i++) { const q = S.at(H[i]); hole(g, q[0], q[1], A[i]); }
      for (let i = 0; i < n && i < H.length - 1; i++) stitch(g, S.at(H[i]), S.at(H[i + 1]), j.thread, w.ten[i]);
    }
    if (w && w.thick) edgeCoat(g, O, w, j.edge, o.wet);
    if (o.hw) front(g, j, w);
  }
  /* 흠 없는 견본 */
  function sample(j) { const holes = [], p = j.s.L / j.n; for (let i = 0; i <= j.n; i++) holes.push(i * p); return { dev: null, holes, ten: Array(j.n).fill(1), thick: new Float32Array(j.o.N).fill(1) }; }
  const extent = j => { const b = j.o.box.slice(); if (j.hw === 'cards') b[1] = Math.min(b[1], -178); if (j.hw === 'bag') b[1] -= 122; if (j.hw === 'buckle') { b[0] -= 52; b[1] = Math.min(b[1], -70); b[3] = Math.max(b[3], 76); } if (j.hw === 'ring') { if (Math.abs(j.ring[0]) > 60) b[0] -= 40; else b[1] = Math.min(b[1], j.ring[1] - 76); } return b; };
  function fitTo(g, j, x, y, w, h, max = 9) { const b = extent(j), s = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1]), max); g.translate(x + w / 2 - (b[0] + b[2]) / 2 * s, y + h / 2 - (b[1] + b[3]) / 2 * s); g.scale(s, s); return s; }
  /* 아직 안 만든 주문: 종이 본 */
  function paperPattern(g, j, locked, s = 1) {
    const O = j.o;
    if (locked) { g.setLineDash([7 / s, 6 / s]); g.lineWidth = 2 / s; g.strokeStyle = 'rgba(214,236,226,.5)'; shape(g, O); g.stroke(); g.setLineDash([]); return; }
    g.fillStyle = 'rgba(4,16,13,.3)'; shape(g, O, null, 5, 8); g.fill(); g.fillStyle = PAPER; shape(g, O); g.fill(); g.strokeStyle = '#8fa39b'; g.lineWidth = 2.4; shape(g, O); g.stroke();
    g.setLineDash([9, 9]); g.strokeStyle = THREAD; g.lineWidth = 4; g.beginPath(); j.s.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); g.setLineDash([]);
  }

  /* 간판: 이름을 불박으로 찍은 가죽 판 */
  function sign(cv, w, h, lines, D, px) {
    cv.width = w * D; cv.height = h * D; const g = cv.getContext('2d'); g.scale(D, D); const m = 7, path = (ox = 0, oy = 0) => { g.beginPath(); g.roundRect(m + ox, m + oy, w - m * 2, h - m * 2 - 6, 18); };
    g.fillStyle = 'rgba(4,16,13,.16)'; path(3, 8); g.fill(); g.fillStyle = 'rgba(4,16,13,.24)'; path(1, 5); g.fill(); g.fillStyle = '#a8743f'; path(0, 3); g.fill(); leather(g, () => path(), '#cb8b4c', [m, m, w - m, h - m]);
    seamRect(g, m + 13, m + 13, w - m * 2 - 26, h - m * 2 - 32, 10, THREAD, 17, 4);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${px}px "Atelier Sign",sans-serif`; const lh = px * 1.12; lines.forEach((t, i) => { const y = (h - 6) / 2 + (i - (lines.length - 1) / 2) * lh + px * 0.04; g.fillStyle = 'rgba(255,226,186,.6)'; g.fillText(t, w / 2 + 0.6, y + 1.6); g.fillStyle = '#4c2811'; g.fillText(t, w / 2, y); });
  }
  /* 네모를 두르는 새들스티치 */
  function seamRect(g, x, y, w, h, r, color, pitch, th) {
    const per = [], q = Math.PI / 2; const arc = (cx, cy, a) => { for (let i = 0; i <= 6; i++) per.push([cx + Math.cos(a + q * i / 6) * r, cy + Math.sin(a + q * i / 6) * r]); }; arc(x + w - r, y + r, -q); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, q); arc(x + r, y + r, q * 2); per.push(per[0]);
    let L = 0; const ac = [0]; for (let i = 1; i < per.length; i++) ac.push(L += Math.hypot(per[i][0] - per[i - 1][0], per[i][1] - per[i - 1][1])); const n = Math.round(L / pitch), at = s => { let k = 0; while (k < per.length - 2 && ac[k + 1] < s) k++; const f = (s - ac[k]) / (ac[k + 1] - ac[k] || 1); return [per[k][0] + (per[k + 1][0] - per[k][0]) * f, per[k][1] + (per[k + 1][1] - per[k][1]) * f]; };
    const pts = []; for (let i = 0; i <= n; i++) pts.push(at(L * i / n)); for (let i = 0; i < n; i++) { const d = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); hole(g, pts[i][0], pts[i][1], d, th / 5); } for (let i = 0; i < n; i++) stitch(g, pts[i], pts[i + 1], color, 1, th);
  }

  /* 연장: (0,0) 이 일하는 끝, 진행 방향은 +x */
  const steel = (g, y0, y1) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, '#f6fafb'); l.addColorStop(0.45, '#b7c3c8'); l.addColorStop(0.55, '#8b999f'); l.addColorStop(1, '#d6dfe2'); return l; };
  const wood = (g, y0, y1, a = '#e0503a', b = '#8f2416') => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, mix(a, '#ffffff', 0.35)); l.addColorStop(0.35, a); l.addColorStop(1, b); return l; };
  const tool = {
    knife(g) { g.save(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.roundRect(-190, 4, 138, 24, 12); g.fill(); g.fillStyle = steel(g, -9, 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(-22, -11); g.lineTo(-66, -9); g.lineTo(-66, 9); g.lineTo(-14, 7); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-15, 6); g.lineTo(-64, 7.6); g.stroke(); g.fillStyle = '#caa04a'; g.fillRect(-74, -11, 12, 22); g.fillStyle = wood(g, -13, 13); g.beginPath(); g.roundRect(-196, -13, 124, 26, 12); g.fill(); g.restore(); },
    /* 옆에서 본 치즐: 날이 +y 를 향한다 */
    chisel(g, n, pitch, lift) { const w = (n - 1) * pitch, h = 74; g.save(); g.translate(0, -lift); g.fillStyle = steel(g, -h, 0); g.beginPath(); g.moveTo(-pitch * 0.42, -h); g.lineTo(w + pitch * 0.42, -h); g.lineTo(w + pitch * 0.42, -22); for (let i = n - 1; i >= 0; i--) { const x = i * pitch; g.lineTo(x + pitch * 0.3, -18); g.lineTo(x, 0); g.lineTo(x - pitch * 0.3, -18); if (i) g.lineTo(x - pitch * 0.5, -22); } g.lineTo(-pitch * 0.42, -22); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,34,38,.55)'; g.lineWidth = 1.4; g.stroke(); const s = g.createLinearGradient(w / 2 - 13, 0, w / 2 + 13, 0); s.addColorStop(0, '#8b999f'); s.addColorStop(0.4, '#eef3f4'); s.addColorStop(1, '#7c898f'); g.fillStyle = s; g.beginPath(); g.roundRect(w / 2 - 13, -h - 62, 26, 66, 4); g.fill(); g.fillStyle = 'rgba(20,34,38,.4)'; g.fillRect(w / 2 - 13, -h - 14, 26, 2); g.fillRect(w / 2 - 13, -h - 8, 26, 2); g.restore(); },
    /* 망치 머리 아랫면이 (0,0) */
    mallet(g, rot) { g.save(); g.rotate(rot); g.fillStyle = wood(g, -30, -8, '#dcb27c', '#8a5a2a'); g.beginPath(); g.roundRect(30, -29, 150, 18, 8); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(34, -14, 140, 3); const l = g.createLinearGradient(-36, 0, 40, 0); l.addColorStop(0, '#f7f7f2'); l.addColorStop(0.5, '#d9ddd6'); l.addColorStop(1, '#a9b1aa'); g.fillStyle = l; g.beginPath(); g.roundRect(-36, -46, 74, 46, 9); g.fill(); g.fillStyle = '#e0503a'; g.fillRect(-36, -34, 74, 6); g.fillRect(-36, -18, 74, 6); g.restore(); },
    needle(g) { g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(-26, 7, 32, 2.6, 0, 0, TAU); g.fill(); g.fillStyle = steel(g, -4, 4); g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(-20, -4.6, -56, -4); g.arc(-56, 0, 4, -Math.PI / 2, Math.PI / 2, true); g.quadraticCurveTo(-20, 4.6, 8, 0); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(-52, 0, 4.6, 1.4, 0, 0, TAU); g.fill(); },
    brush(g, color, load) { g.save(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.roundRect(-176, 6, 120, 18, 9); g.fill(); g.fillStyle = wood(g, -9, 9, '#3fa796', '#1b5d52'); g.beginPath(); g.moveTo(-46, -10); g.lineTo(-90, -7); g.quadraticCurveTo(-150, -11, -178, -5); g.arc(-178, 0, 5, -Math.PI / 2, Math.PI / 2, true); g.quadraticCurveTo(-150, 11, -90, 7); g.lineTo(-46, 10); g.closePath(); g.fill(); g.fillStyle = steel(g, -12, 12); g.fillRect(-52, -12, 22, 24); g.fillStyle = '#d8c7a3'; g.beginPath(); g.moveTo(-30, -12); g.quadraticCurveTo(-8, -13, 4, 0); g.quadraticCurveTo(-8, 13, -30, 12); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = color; g.fillRect(4 - 34 * load, -14, 40, 28); g.restore(); g.restore(); },
  };
  return { MAT, PAPER, INK, THREAD, mix, rgba, rng, tile, mat, leather, shape, poly, edgeAt, piece, edgeCoat, sample, extent, fitTo, paperPattern, sign, seamRect, stitch, hole, tool };
})();
