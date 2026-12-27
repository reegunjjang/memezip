// 그림은 전부 코드로 그린다. 옷은 360×400 상자, 다른 물건은 호출부가 크기를 정한다.
const Art = (() => {
  const NAVY = '#20315c', RED = '#df3b2c', YEL = '#ffdc7c', PAPER = '#fffdf5', MINT = '#d9ebe5', TAU = Math.PI * 2;
  const F = (s) => `${s}px Sign, sans-serif`, B = (s) => `700 ${s}px Text, sans-serif`;
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const text = (x, s, a, b, font, col, al = 'center') => { x.font = font; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const line = (x, col, w, ...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
  const curve = (x, col, w, a, b, c, d, e, f) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const PATHS = {};
  function path(type) {
    if (PATHS[type]) return PATHS[type];
    const h = GARMENTS[type].half, p = [...h.map(([x, y, r]) => [180 + x, y, r]), ...h.slice().reverse().filter(([x]) => x).map(([x, y, r]) => [180 - x, y, r])];
    const o = new Path2D(), n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(p[n - 1], p[0]); o.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], m = mid(a, b); if (a[2]) o.arcTo(a[0], a[1], m[0], m[1], a[2]); else o.lineTo(a[0], a[1]); o.lineTo(m[0], m[1]); }
    o.closePath(); return (PATHS[type] = o);
  }
  const btn = (x, a, b, c = '#fff', r = 4.2) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = 'rgba(32,49,92,.45)'; x.lineWidth = 1.2; x.stroke(); };
  const both = (x, f) => { f(1); x.save(); x.translate(360, 0); x.scale(-1, 1); f(-1); x.restore(); };
  const stitch = (x, ...p) => { x.save(); x.setLineDash([5, 4]); line(x, 'rgba(32,49,92,.3)', 1.3, ...p); x.restore(); };
  const S = 'rgba(32,49,92,.38)', SH = 'rgba(32,49,92,.09)';
  const DETAIL = {
    shirt(x, c) {
      if (c === 1) { x.globalAlpha = 0.5; for (let i = 20; i < 350; i += 13) line(x, '#9fc0e6', 2, i, 0, i, 400); x.globalAlpha = 1; }
      both(x, () => { x.fillStyle = SH; x.beginPath(); x.moveTo(270, 124); x.lineTo(258, 70); x.lineTo(300, 268); x.fill(); curve(x, S, 1.8, 276, 44, 258, 84, 269, 126); line(x, S, 1.8, 299, 238, 338, 226); stitch(x, 297, 232, 336, 220); btn(x, 326, 238); });
      line(x, S, 1.6, 170, 60, 170, 384); line(x, S, 1.6, 190, 60, 190, 384); for (let y = 92; y < 370; y += 48) btn(x, 180, y);
      x.fillStyle = 'rgba(255,255,255,.35)'; rr(x, 208, 122, 44, 48, [2, 2, 10, 10]); x.fill(); x.strokeStyle = S; x.lineWidth = 1.6; x.stroke(); stitch(x, 210, 130, 250, 130); collar(x, '#fff'); stitch(x, 92, 370, 268, 370);
    },
    uniform(x) {
      both(x, () => { curve(x, S, 1.8, 276, 44, 262, 86, 271, 130); x.fillStyle = NAVY; x.beginPath(); x.moveTo(301, 165); x.lineTo(345, 131); x.lineTo(352, 141); x.lineTo(307, 176); x.fill(); });
      line(x, S, 1.6, 170, 60, 170, 384); line(x, S, 1.6, 190, 60, 190, 384); for (let y = 160; y < 370; y += 48) btn(x, 180, y);
      x.fillStyle = 'rgba(255,255,255,.4)'; rr(x, 206, 128, 48, 50, [2, 2, 10, 10]); x.fill(); x.strokeStyle = S; x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#ffd44d'; rr(x, 208, 110, 44, 13, 2); x.fill(); text(x, '반듯이', 230, 117, B(9.5), NAVY);
      collar(x, '#fff'); x.fillStyle = NAVY; x.beginPath(); x.moveTo(171, 60); x.lineTo(189, 60); x.lineTo(186, 76); x.lineTo(174, 76); x.fill(); x.beginPath(); x.moveTo(174, 77); x.lineTo(186, 77); x.lineTo(196, 150); x.lineTo(180, 168); x.lineTo(164, 150); x.fill();
      x.save(); x.clip(); [96, 118, 140].forEach((y) => { line(x, '#f2c23e', 4, 156, y + 14, 204, y - 8); }); x.restore(); stitch(x, 88, 366, 272, 366);
    },
    pants(x) {
      line(x, S, 1.8, 98, 42, 262, 42); x.fillStyle = 'rgba(32,49,92,.07)'; x.fillRect(90, 10, 180, 32); both(x, () => { rr(x, 218, 12, 7, 34, 2); x.fillStyle = 'rgba(32,49,92,.28)'; x.fill(); curve(x, S, 1.8, 232, 44, 236, 76, 262, 84); stitch(x, 230, 382, 284, 377); });
      btn(x, 180, 28, '#5c4a3a', 5.5); line(x, S, 1.8, 180, 42, 180, 128); curve(x, S, 1.4, 192, 42, 194, 88, 181, 108); x.fillStyle = SH; x.beginPath(); x.moveTo(180, 126); x.lineTo(216, 390); x.lineTo(234, 390); x.fill(); x.beginPath(); x.moveTo(180, 126); x.lineTo(144, 390); x.lineTo(126, 390); x.fill();
    },
    skirt(x, c) {
      const k = c ? ['#8c4a4a', '#efe7da'] : ['#40588c', '#eaf1fb'];
      x.save(); x.globalAlpha = 0.55; for (let i = 0; i < 6; i++) { const y = 100 + i * 46; curve(x, k[0], 11, 10, y - 8 + i * 2, 180, y + 16 + i * 3, 350, y - 8 + i * 2); curve(x, k[1], 2.5, 10, y + 12 + i * 2, 180, y + 36 + i * 3, 350, y + 12 + i * 2); }
      for (let i = -7; i <= 7; i++) { line(x, k[0], i % 2 ? 3 : 9, 180 + i * 11.4, 76, 180 + i * 24, 360); } x.restore();
      both(x, () => { [[8, 16], [36, 72], [74, 146]].forEach(([a, b]) => { x.fillStyle = 'rgba(32,49,92,.13)'; x.beginPath(); x.moveTo(180 + a, 78); x.lineTo(180 + b, 360); x.lineTo(180 + b + 15, 360); x.fill(); }); });
      x.fillStyle = c ? '#7b4040' : '#354a78'; x.fillRect(90, 40, 180, 38); stitch(x, 100, 71, 260, 71); btn(x, 246, 59, '#fff', 5);
    },
    blouse(x) {
      both(x, () => { curve(x, S, 1.8, 272, 44, 250, 88, 264, 134); [0, 1, 2].forEach((i) => curve(x, 'rgba(32,49,92,.16)', 2, 288 + i * 13, 74 + i * 13, 322 + i * 5, 150, 304 + i * 9, 230)); x.fillStyle = SH; x.fillRect(292, 228, 44, 20); line(x, S, 1.6, 296, 230, 334, 230); curve(x, 'rgba(32,49,92,.14)', 2, 240, 160, 228, 250, 246, 372); });
      line(x, S, 1.6, 180, 110, 180, 384); for (let y = 176; y < 370; y += 34) btn(x, 188, y, '#fff6d8', 3.4); collar(x, '#fff8');
      x.fillStyle = 'rgba(255,255,255,.75)'; x.strokeStyle = S; x.lineWidth = 1.6; [[-1, 44, 26], [1, 44, 26]].forEach(([s, a, b]) => { x.beginPath(); x.moveTo(180, 84); x.bezierCurveTo(180 + s * a * 0.6, 84 - b, 180 + s * a * 1.3, 84 - b * 0.4, 180 + s * a, 92); x.bezierCurveTo(180 + s * a, 110, 180 + s * 14, 100, 180, 88); x.fill(); x.stroke(); x.beginPath(); x.moveTo(180, 90); x.quadraticCurveTo(180 + s * 10, 130, 180 + s * 26, 164); x.lineTo(180 + s * 8, 160); x.quadraticCurveTo(180, 124, 180, 90); x.fill(); x.stroke(); }); btn(x, 180, 88, '#fff', 8);
    },
    jacket(x) {
      x.fillStyle = '#fbfcff'; x.beginPath(); x.moveTo(146, 20); x.lineTo(180, 206); x.lineTo(214, 20); x.fill(); x.fillStyle = '#c33a36'; x.beginPath(); x.moveTo(171, 48); x.lineTo(189, 48); x.lineTo(185, 64); x.lineTo(192, 150); x.lineTo(180, 190); x.lineTo(168, 150); x.lineTo(175, 64); x.fill();
      both(x, () => { x.fillStyle = 'rgba(32,49,92,.2)'; x.beginPath(); x.moveTo(214, 14); x.lineTo(248, 60); x.lineTo(238, 92); x.lineTo(254, 104); x.lineTo(181, 214); x.quadraticCurveTo(206, 120, 214, 14); x.fill(); x.strokeStyle = S; x.lineWidth = 1.8; x.stroke(); curve(x, S, 1.8, 290, 48, 268, 92, 278, 150); x.fillStyle = 'rgba(32,49,92,.16)'; rr(x, 214, 286, 58, 17, 4); x.fill(); x.strokeStyle = S; x.stroke(); [0, 1, 2].forEach((i) => btn(x, 322 + i * 2.4, 256 + i * 9, '#3c4968', 3.2)); });
      line(x, S, 2, 180, 210, 180, 384); btn(x, 190, 232, '#3c4968', 6); btn(x, 190, 276, '#3c4968', 6); rr(x, 226, 132, 36, 9, 2); x.fillStyle = '#fff'; x.fill();
    },
    hanbok(x, c) {
      const k = ['#d8415a', '#3f63ad', '#3a8f77'][c]; x.fillStyle = k; both(x, () => { x.beginPath(); x.moveTo(326, 110); x.lineTo(362, 110); x.lineTo(362, 240); x.lineTo(330, 240); x.fill(); curve(x, S, 1.6, 262, 92, 262, 140, 272, 198); });
      curve(x, S, 1.8, 172, 150, 200, 210, 212, 312); x.fillStyle = k; x.beginPath(); x.moveTo(140, 74); x.quadraticCurveTo(158, 112, 196, 168); x.lineTo(182, 182); x.quadraticCurveTo(140, 128, 126, 82); x.fill(); x.beginPath(); x.moveTo(220, 74); x.quadraticCurveTo(210, 112, 178, 146); x.lineTo(168, 134); x.quadraticCurveTo(196, 104, 206, 76); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(146, 80); x.quadraticCurveTo(166, 116, 184, 138); x.moveTo(214, 80); x.quadraticCurveTo(204, 108, 184, 130); x.stroke();
      x.fillStyle = k; x.beginPath(); x.moveTo(196, 166); x.quadraticCurveTo(222, 220, 214, 298); x.lineTo(234, 298); x.quadraticCurveTo(240, 220, 204, 162); x.fill(); x.beginPath(); x.moveTo(190, 168); x.quadraticCurveTo(196, 224, 184, 270); x.lineTo(202, 270); x.quadraticCurveTo(212, 222, 200, 166); x.fill(); x.beginPath(); x.ellipse(224, 166, 30, 9, -0.25, 0, TAU); x.fill(); btn(x, 197, 167, k, 8);
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => { x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(118 + a * 7, 220 + b * 7, 6, 0, TAU); x.fill(); }); x.fillStyle = k; x.beginPath(); x.arc(118, 220, 4, 0, TAU); x.fill();
    },
    dress(x) {
      x.fillStyle = 'rgba(214,190,140,.28)'; x.beginPath(); x.moveTo(110, 30); x.lineTo(250, 30); x.lineTo(234, 164); x.quadraticCurveTo(180, 186, 126, 164); x.fill();
      x.strokeStyle = 'rgba(190,160,100,.6)'; x.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(180 + i * 15, 52); x.quadraticCurveTo(180 + i * 9, 110, 180 + i * 11, 170); x.stroke(); }
      for (let i = 0; i < 26; i++) { const a = i * 2.4; x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(180 + Math.cos(a) * (10 + i * 1.5), 108 + Math.sin(a) * (8 + i * 1.7), 3, 0, TAU); x.fill(); }
      x.fillStyle = '#e8d7b3'; x.beginPath(); x.moveTo(122, 156); x.quadraticCurveTo(180, 178, 238, 156); x.lineTo(240, 170); x.quadraticCurveTo(180, 192, 120, 170); x.fill();
      for (let i = -5; i <= 5; i++) curve(x, 'rgba(120,105,70,.17)', 3, 180 + i * 9, 184, 180 + i * 15, 280, 180 + i * 31, 396);
      both(x, () => { x.strokeStyle = 'rgba(190,160,100,.55)'; x.lineWidth = 2; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i < 7; i++) x.arc(192 + i * 26, 376 - k * 34 - i * (k ? 3.4 : 1.6), 13, Math.PI, 0, true); x.stroke(); } });
    },
  };
  function collar(x, c) {
    x.fillStyle = 'rgba(32,49,92,.2)'; x.beginPath(); x.ellipse(180, 40, 36, 20, 0, 0, TAU); x.fill();
    both(x, () => { x.beginPath(); x.moveTo(180, 62); x.lineTo(208, 98); x.lineTo(232, 54); x.lineTo(214, 18); x.quadraticCurveTo(208, 46, 180, 62); x.fillStyle = c; x.fill(); x.strokeStyle = S; x.lineWidth = 1.8; x.stroke(); });
  }
  const CACHE = new Map();
  function garment(type, col, s) {
    const q = Math.max(0.1, Math.round(s * 20) / 20), key = `${type}|${col}|${q}`; if (CACHE.has(key)) return CACHE.get(key);
    const c = mk(360 * q, 400 * q), x = c.getContext('2d'); x.scale(q, q); x.lineJoin = 'round'; x.lineCap = 'round'; const p = path(type);
    x.save(); x.clip(p); x.fillStyle = GARMENTS[type].cols[col]; x.fillRect(0, 0, 360, 400);
    const g = x.createLinearGradient(0, 0, 360, 0); g.addColorStop(0, 'rgba(32,49,92,.16)'); g.addColorStop(0.3, 'rgba(255,255,255,.12)'); g.addColorStop(0.62, 'rgba(32,49,92,.02)'); g.addColorStop(1, 'rgba(32,49,92,.2)');
    DETAIL[type](x, col); x.fillStyle = g; x.fillRect(0, 0, 360, 400); x.restore(); x.strokeStyle = 'rgba(32,49,92,.5)'; x.lineWidth = 2.2; x.stroke(p);
    if (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value); CACHE.set(key, c); return c;
  }
  // 다리미 바닥판 모양. 위가 코
  function sole(x, a, b, s) { x.beginPath(); x.moveTo(a, b - 46 * s); x.bezierCurveTo(a + 22 * s, b - 30 * s, a + 35 * s, b, a + 32 * s, b + 40 * s); x.quadraticCurveTo(a, b + 50 * s, a - 32 * s, b + 40 * s); x.bezierCurveTo(a - 35 * s, b, a - 22 * s, b - 30 * s, a, b - 46 * s); x.closePath(); }
  function scorch(x, a, b, s = 1) {
    x.save(); sole(x, a, b, s); x.fillStyle = 'rgba(104,54,18,.72)'; x.fill(); x.lineWidth = 7 * s; x.strokeStyle = 'rgba(58,26,8,.6)'; x.stroke(); x.lineWidth = 16 * s; x.strokeStyle = 'rgba(180,110,40,.22)'; x.stroke();
    x.fillStyle = 'rgba(255,226,170,.5)'; [[0, -22], [-13, -4], [13, -4], [-18, 16], [0, 12], [18, 16], [-9, 30], [9, 30]].forEach(([u, v]) => { x.beginPath(); x.arc(a + u * s, b + v * s, 3.2 * s, 0, TAU); x.fill(); }); x.restore();
  }
  function stain(x, q) {
    const K = STAINS[q.k]; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    if (q.k === 'pen') { for (let i = 1; i < q.drops.length; i++) { const a = q.drops[i - 1], b = q.drops[i], v = Math.min(a.a, b.a); if (v <= 0) continue; x.globalAlpha = v * 0.9; line(x, K.c, 4.2, a.x, a.y, b.x, b.y); } const e = q.drops[0]; x.globalAlpha = e.a * 0.85; x.fillStyle = K.d; x.beginPath(); x.arc(e.x, e.y, 6.5, 0, TAU); x.fill(); } else if (q.k === 'lip') {
      let v = 0; q.drops.forEach((d) => { v += d.a; }); v /= q.drops.length; const g = 1 + q.grow * 0.13; x.translate(q.x, q.y); x.rotate(-0.22); x.scale(1.15 * g, 1.15 * g);
      q.drops.forEach((d) => { if (d.a > 0 && d.a < 1) { x.globalAlpha = d.a * 0.18; x.fillStyle = K.c; x.beginPath(); x.arc((d.x - q.x) / 1.4, (d.y - q.y) / 1.4, d.r, 0, TAU); x.fill(); } });
      x.globalAlpha = v * 0.92; x.fillStyle = K.c; x.beginPath(); x.moveTo(-32, 0); x.bezierCurveTo(-20, -20, -8, -22, 0, -13); x.bezierCurveTo(8, -22, 20, -20, 32, 0); x.bezierCurveTo(14, -5, -14, -5, -32, 0); x.fill(); x.beginPath(); x.moveTo(-30, 5); x.bezierCurveTo(-14, 1, 14, 1, 30, 5); x.bezierCurveTo(16, 27, -16, 27, -30, 5); x.fill();
      x.globalAlpha = v * 0.35; for (let i = -3; i <= 3; i++) { line(x, '#fff', 1.4, i * 7, -14, i * 6, -5); line(x, '#fff', 1.4, i * 6, 6, i * 6.6, 16); }
    } else q.drops.forEach((d, i) => {
      if (d.a <= 0) return; const r = d.r * (0.7 + d.a * 0.3); x.globalAlpha = d.a * (q.k === 'oil' ? 0.6 : 0.78); x.fillStyle = K.c; x.beginPath(); x.arc(d.x, d.y, r, 0, TAU); x.fill(); x.globalAlpha = d.a * 0.6; x.strokeStyle = K.d; x.lineWidth = q.k === 'coffee' ? 3 : 1.6; x.stroke();
      if (q.k === 'kimchi' && i % 2 === 0) { x.fillStyle = '#7f1503'; x.globalAlpha = d.a; x.fillRect(d.x - 2, d.y - 3, 5, 3); x.fillRect(d.x + 4, d.y + 3, 3, 4); } if (q.k === 'oil') { x.globalAlpha = d.a * 0.7; x.fillStyle = '#fff3c4'; x.beginPath(); x.ellipse(d.x - r * 0.3, d.y - r * 0.35, r * 0.28, r * 0.16, -0.6, 0, TAU); x.fill(); }
    });
    if (q.k === 'coffee') { const v = Math.min(...q.drops.map((d) => d.a)); x.globalAlpha = v * 0.7; x.strokeStyle = K.d; x.lineWidth = 3.5; x.beginPath(); x.arc(q.x + 5, q.y - 3, 29, 0.4, 5.3); x.stroke(); } x.restore();
  }
  function crease(x, c, damp = 1) {
    const k = c.a * damp; if (k <= 0) return; const mx = c.x + c.bend * (-c.dy) / 40, my = c.y + c.bend * c.dx / 40, a = c.x - c.dx, b = c.y - c.dy, e = c.x + c.dx, f = c.y + c.dy, h = c.hard ? 1.55 : 1; x.lineCap = 'round';
    x.globalAlpha = k * 0.13 * h; curve(x, NAVY, 13, a, b, mx, my, e, f); x.globalAlpha = Math.min(1, k * 0.42 * h); curve(x, NAVY, c.hard ? 3.4 : 2.2, a, b, mx, my, e, f); x.globalAlpha = k * 0.95; curve(x, '#fff', 2.6, a + 2, b + 3.4, mx + 2, my + 3.4, e + 1, f + 3);
    x.globalAlpha = k * 0.3 * h; curve(x, NAVY, 1.6, mx, my, mx + c.dy * 0.3, my - c.dx * 0.3, mx + c.dy * 0.55 + c.dx * 0.2, my - c.dx * 0.55 + c.dy * 0.2); x.globalAlpha = 1;
  }
  // 작업대 위의 옷 한 벌. x는 이미 옷 좌표로 변환돼 있다
  function order(x, o, s, t, labels) {
    x.drawImage(garment(o.type, o.col, s), 0, 0, 360, 400); x.save(); x.clip(path(o.type)); const wet = o.phase === 'iron';
    if (o.cold) { x.fillStyle = 'rgba(120,125,95,.16)'; x.fillRect(0, 0, 360, 400); }
    if (wet) for (let j = 0; j < GRID.ny; j++) for (let i = 0; i < GRID.nx; i++) { const h = o.heat[j * GRID.nx + i]; if (h > 0.4) { x.fillStyle = `rgba(214,142,40,${Math.min(0.55, (h - 0.4) * 0.8)})`; x.beginPath(); x.arc(i * 20 + 10, j * 20 + 10, 17, 0, TAU); x.fill(); } }
    o.stains.forEach((q) => stain(x, q)); o.creases.forEach((c) => crease(x, c, wet ? 1 : 0.45));
    if (o.wear > 0) { x.fillStyle = 'rgba(90,90,110,.5)'; const n = Math.round(o.wear * 60); for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i * 97 + 31) % 330 + 15, (i * 151 + 60) % 340 + 30, 1.6 + i % 3 * 0.6, 0, TAU); x.fill(); } }
    if (wet) o.pleats.forEach((l) => { x.lineCap = 'butt'; [['rgba(32,49,92,.6)', 0], ['#fff', 2.6]].forEach(([c, d]) => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; x.globalAlpha = Math.min(a.a, b.a); line(x, c, 2.6, a.x + d, a.y, b.x + d, b.y); } }); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], v = Math.min(a.a, b.a); x.globalAlpha = 1 - v; if (v < 1) { x.setLineDash([7, 7]); x.lineDashOffset = -t * 14; line(x, RED, 3, a.x, a.y, b.x, b.y); x.setLineDash([]); } } x.globalAlpha = 1; });
    o.burns.forEach((b) => scorch(x, b.x, b.y)); if (o.foam) o.foam.forEach((f) => { x.globalAlpha = Math.min(1, f.life) * 0.9; x.fillStyle = '#fff'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, TAU); x.fill(); x.strokeStyle = f.c; x.lineWidth = 1.2; x.stroke(); }); x.globalAlpha = 1; x.restore();
    if (labels) o.stains.forEach((q) => { let v = 0; q.drops.forEach((d) => { v += d.a; }); if (v / q.drops.length < 0.3) return; const n = STAINS[q.k].n; x.font = B(14); const w = x.measureText(n).width + 14, y = q.y - 50 < 14 ? q.y + 50 : q.y - 50; rr(x, q.x - w / 2, y - 12, w, 24, 12); x.fillStyle = STAINS[q.k].d; x.fill(); text(x, n, q.x, y + 1, B(14), '#fff'); });
  }
  function iron(x, a, b, s, down, hot, t, steam) {
    x.save(); x.translate(a, b); x.lineJoin = 'round'; x.lineCap = 'round'; const up = down ? 0 : 9 * s; x.fillStyle = 'rgba(20,32,64,.22)'; sole(x, 5 * s, 8 * s + up, s * 1.04); x.fill(); x.translate(0, -up); if (hot > 0.6) x.translate(Math.sin(t * 60) * 1.5, 0);
    sole(x, 0, 0, s * 1.05); x.fillStyle = '#aebccb'; x.fill(); x.strokeStyle = '#6b7c93'; x.lineWidth = 2 * s; x.stroke(); sole(x, 0, 1 * s, s * 0.9); x.fillStyle = hot > 0.55 ? '#e8642c' : RED; x.fill(); sole(x, -3 * s, -1 * s, s * 0.72); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill();
    x.fillStyle = NAVY; rr(x, -11 * s, -17 * s, 22 * s, 56 * s, 11 * s); x.fill(); x.fillStyle = '#34497f'; rr(x, -7 * s, -12 * s, 8 * s, 44 * s, 4 * s); x.fill(); x.fillStyle = steam ? '#7fe0ff' : '#ffdc7c'; x.beginPath(); x.arc(0, -27 * s, 4.6 * s, 0, TAU); x.fill();
    x.strokeStyle = NAVY; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(0, 38 * s); x.bezierCurveTo(6 * s, 66 * s, 34 * s, 54 * s, 40 * s, 80 * s); x.stroke(); x.restore();
  }
  function brush(x, a, b, s, down, det, ang) {
    x.save(); x.translate(a, b); x.rotate(ang); const u = down ? 0 : 8 * s; x.fillStyle = 'rgba(20,32,64,.2)'; rr(x, -38 * s, -14 * s + u, 82 * s, 40 * s, 18 * s); x.fill(); x.translate(0, -u);
    x.fillStyle = det < 0 ? '#eef3f7' : '#fff'; rr(x, -36 * s, -6 * s, 72 * s, 26 * s, 7 * s); x.fill(); x.fillStyle = det < 0 ? '#c4d1dc' : DETS[det].c; for (let i = 0; i < 9; i++) x.fillRect((-33 + i * 7.6) * s, 6 * s, 4 * s, 13 * s);
    x.fillStyle = '#d99a55'; rr(x, -40 * s, -20 * s, 80 * s, 26 * s, 13 * s); x.fill(); x.fillStyle = '#edb878'; rr(x, -32 * s, -16 * s, 64 * s, 8 * s, 4 * s); x.fill(); x.restore();
  }
  function washer(x, a, b, w, h, o, t) {
    const n = o && o.phase === 'wash', done = o && o.phase === 'ready', late = done && o.idle > RULE.idleGrace, sh = n ? Math.sin(t * 40) * 0.8 : 0; x.save(); x.translate(a + sh, b);
    x.fillStyle = 'rgba(32,49,92,.18)'; rr(x, 3, 5, w, h, 9); x.fill(); x.fillStyle = '#f7fafb'; rr(x, 0, 0, w, h, 9); x.fill(); x.fillStyle = '#c9d8df'; rr(x, 0, 0, w, h * 0.17, [9, 9, 0, 0]); x.fill();
    x.fillStyle = n ? '#36c77b' : done ? (late ? RED : '#ffb300') : '#9fb2bd'; x.beginPath(); x.arc(w - 12, h * 0.085, 3.6, 0, TAU); x.fill(); x.fillStyle = NAVY; rr(x, 9, h * 0.05, 22, h * 0.07, 2); x.fill();
    const cx = w / 2, cy = h * 0.56, r = Math.min(w * 0.36, h * 0.35); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = done ? (late ? RED : '#ffb300') : '#8fa5b3'; x.fill(); x.beginPath(); x.arc(cx, cy, r * 0.82, 0, TAU); x.fillStyle = '#33507a'; x.fill();
    if (o) { x.save(); x.clip(); x.translate(cx, cy); x.save(); x.rotate(n ? t * 5 : 0.6); const c = GARMENTS[o.type].cols[o.col]; for (let i = 0; i < 4; i++) { x.rotate(1.57); x.fillStyle = i % 2 ? c : '#fff'; x.beginPath(); x.ellipse(r * 0.34, r * 0.1, r * 0.44, r * 0.26, 0.5, 0, TAU); x.fill(); } x.restore();
      if (n) { x.fillStyle = 'rgba(140,205,240,.5)'; x.beginPath(); x.moveTo(-r, r); for (let i = -10; i <= 10; i++) x.lineTo(i * r / 10, r * 0.25 + Math.sin(i * 0.8 + t * 7) * r * 0.07); x.lineTo(r, r); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = '#fff'; x.beginPath(); x.arc(Math.sin(i * 2.1 + t) * r * 0.6, r * 0.3 - (i % 3) * 5, 2 + i % 3, 0, TAU); x.fill(); } } x.restore();
      if (n) { x.beginPath(); x.arc(cx, cy, r * 0.91, -1.57, -1.57 + TAU * Math.min(1, o.sent / o.need)); x.strokeStyle = '#36c77b'; x.lineWidth = r * 0.16; x.stroke(); }
      const s = n ? `${Math.ceil(o.need - o.sent)}초` : late ? '구겨져요!' : '꺼내기'; x.font = F(Math.max(13, h * 0.15)); const tw = x.measureText(s).width + 14, th = Math.max(20, h * 0.21); rr(x, cx - tw / 2, h - th - 3, tw, th, th / 2); x.fillStyle = n ? NAVY : late ? RED : '#ffb300'; x.fill(); text(x, s, cx, h - th / 2 - 2, F(Math.max(13, h * 0.15)), n || late ? '#fff' : NAVY);
    } else { x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.25, r * 0.13, -0.7, 0, TAU); x.fill(); }
    x.restore();
  }
  function wall(x, w, h) { x.fillStyle = MINT; x.fillRect(0, 0, w, h); x.strokeStyle = '#c5ddd5'; x.lineWidth = 2; const u = 38; x.beginPath(); for (let i = 0; i <= w; i += u) { x.moveTo(i, 0); x.lineTo(i, h); } for (let j = 0; j <= h; j += u) { x.moveTo(0, j); x.lineTo(w, j); } x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; for (let j = 0; j < h; j += u) for (let i = 0; i < w; i += u) if ((i * 7 + j * 3) / u % 5 < 1) x.fillRect(i + 3, j + 3, u - 6, u - 6); }
  function bench(x, r, ironing) {
    x.save(); x.fillStyle = 'rgba(32,49,92,.16)'; rr(x, r.x + 3, r.y + 6, r.w, r.h, 20); x.fill(); rr(x, r.x, r.y, r.w, r.h, 20); x.fillStyle = ironing ? '#8fb0c9' : '#a7d3d8'; x.fill(); x.clip();
    if (ironing) { x.globalAlpha = 0.35; x.strokeStyle = '#fff'; x.lineWidth = 2; for (let i = -r.h; i < r.w; i += 24) { x.beginPath(); x.moveTo(r.x + i, r.y); x.lineTo(r.x + i + r.h, r.y + r.h); x.moveTo(r.x + i + r.h, r.y); x.lineTo(r.x + i, r.y + r.h); x.stroke(); } } else { x.globalAlpha = 0.5; x.fillStyle = '#c5e6e8'; for (let j = 0; j < r.h; j += 22) x.fillRect(r.x, r.y + j, r.w, 9); }
    x.globalAlpha = 1; x.restore(); rr(x, r.x + 2.5, r.y + 2.5, r.w - 5, r.h - 5, 18); x.strokeStyle = ironing ? '#d9e4ec' : '#6fb0b8'; x.lineWidth = 5; x.stroke();
  }
  function face(x, a, b, r, seed, mood) {
    const skin = ['#ffd9b8', '#f4c39b', '#ffe3c9'][seed % 3], hair = ['#2b2430', '#5b3a26', '#403a4c', '#8a5a34'][(seed >> 3) % 4], st = (seed >> 6) % 4; x.save(); x.translate(a, b); x.scale(r / 20, r / 20); x.lineCap = 'round';
    x.fillStyle = hair; x.beginPath(); if (st === 1) x.ellipse(0, 3, 21, 21, 0, 0, TAU); else x.arc(0, -3, 19, 0, TAU); x.fill(); x.fillStyle = skin; x.beginPath(); x.ellipse(0, 2, 16, 17, 0, 0, TAU); x.fill(); x.fillStyle = hair; x.beginPath(); x.moveTo(-17, -2); x.quadraticCurveTo(st === 2 ? 8 : -6, st === 3 ? -20 : -8, 17, -2); x.quadraticCurveTo(14, -21, 0, -20); x.quadraticCurveTo(-15, -20, -17, -2); x.fill(); if (st === 3) { x.beginPath(); x.arc(0, -21, 7, 0, TAU); x.fill(); }
    x.strokeStyle = NAVY; x.fillStyle = NAVY; x.lineWidth = 2.2; if (mood > 1) { [-6, 6].forEach((i) => { x.beginPath(); x.arc(i, 3, 3, Math.PI, 0); x.stroke(); }); x.beginPath(); x.arc(0, 8, 6, 0, Math.PI); x.fill(); } else { [-6, 6].forEach((i) => { x.beginPath(); x.arc(i, 2, 1.9, 0, TAU); x.fill(); }); x.beginPath(); if (mood === 1) x.arc(0, 7, 4.5, 0.2, 2.9); else x.arc(0, 14, 5, Math.PI + 0.3, -0.3); x.stroke(); if (!mood) { line(x, NAVY, 2.2, -10, -3, -4, -1); line(x, NAVY, 2.2, 10, -3, 4, -1); } } x.restore();
  }
  function star(x, a, b, r, on) { x.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * 0.46 : r, g = i * Math.PI / 5 - Math.PI / 2; x.lineTo(a + Math.cos(g) * k, b + Math.sin(g) * k); } x.closePath(); x.lineJoin = 'round'; x.fillStyle = on ? '#ffc02e' : '#d3dadf'; x.fill(); }
  // 김: 여러 겹의 흐린 동그라미
  function cloud(x, a, b, r, al, c = '#fff') { x.globalAlpha = al; x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.arc(a + r * 0.8, b + r * 0.2, r * 0.7, 0, TAU); x.arc(a - r * 0.8, b + r * 0.25, r * 0.65, 0, TAU); x.fill(); x.globalAlpha = 1; }
  // 이동식 옷걸이 레일. 옷이 천천히 지나간다
  const HANG = [['shirt', 1], ['hanbok', 0], ['jacket', 0], ['skirt', 0], ['uniform', 0], ['dress', 0], ['pants', 0], ['blouse', 1], ['hanbok', 1], ['shirt', 2]];
  function rail(x, w, y, s, t, list = HANG) {
    x.fillStyle = '#7d91a6'; x.fillRect(0, y, w, 7); x.fillStyle = '#c7d4df'; x.fillRect(0, y, w, 2.5); const gap = 330 * s, span = gap * list.length, n = Math.ceil(w / gap) + 2;
    for (let i = 0; i < n; i++) { const off = t * 26, k = Math.floor(off / gap) + i, g = list[((k % list.length) + list.length) % list.length], px = k * gap - off - gap * 0.2, sw = Math.sin(t * 1.6 + k) * 0.025; if (px > w + gap || px < -gap * 1.3) continue; const cx = px + 180 * s;
      x.save(); x.translate(cx, y + 5); x.rotate(sw); x.strokeStyle = '#64788e'; x.lineWidth = 3; x.beginPath(); x.arc(0, 6, 6, -2.6, 1.2); x.lineTo(0, 22); x.stroke(); const top = g[0] === 'hanbok' ? -62 : g[0] === 'pants' || g[0] === 'skirt' ? 10 : -4; x.drawImage(garment(g[0], g[1], s * 2 > 1 ? s * 1.6 : s * 2), -180 * s, 18 + top * s, 360 * s, 400 * s);
      x.fillStyle = YEL; x.save(); x.translate(28 * s, 24 + 60 * s); x.rotate(0.14); rr(x, 0, 0, 40 * s, 54 * s, 3); x.fill(); x.fillStyle = RED; x.fillRect(6 * s, 14 * s, 28 * s, 4 * s); x.fillRect(6 * s, 26 * s, 20 * s, 4 * s); x.restore(); x.restore(); } void span;
  }
  // 구겨진 글자 천이 다리미가 지나간 만큼 펴진다. p: 0~1
  function banner(x, src, a, b, w, h, p, t) {
    const n = Math.ceil(w / 3), sw = src.width / n; for (let i = 0; i < n; i++) { const u = i / n, k = Math.max(0, Math.min(1, (u - p) * 7)); const dy = k * (Math.sin(u * 23) * h * 0.055 + Math.sin(u * 51 + 1) * h * 0.03), sc = 1 - k * 0.1 * (1 + Math.sin(u * 37)); x.drawImage(src, i * sw, 0, sw + 1, src.height, a + i * w / n, b + dy + h * (1 - sc) / 2, w / n + 0.8, h * sc); if (k > 0) { x.fillStyle = `rgba(32,49,92,${0.09 * k * (1 + Math.sin(u * 46))})`; x.fillRect(a + i * w / n, b + dy + h * (1 - sc) / 2, w / n + 0.6, h * sc); } } void t;
  }
  return { NAVY, RED, YEL, PAPER, MINT, F, B, rr, text, line, mk, path, garment, sole, scorch, stain, crease, order, iron, brush, washer, wall, bench, face, star, cloud, rail, banner, TAU };
})();
