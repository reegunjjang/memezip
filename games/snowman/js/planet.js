/* 데굴데굴 눈사람 - 동그란 눈 행성. 땅 위의 자리(x, y)는 끝없이 이어지는 좌표이고 한 바퀴를 돌면 제자리다.
   보는 곳(cam)을 중심으로 진짜 공처럼 휘어 보이게 옮겨 그린다. 화면 기준 좌표(X, Y)는 보는 곳이 (0,0). */
(function () {
  'use strict';
  const SM = window.SM, { TAU, mix, rng, oval, at, speck, dk, line, fill } = SM.kit, T = SM.themes, RHO = 0.25, R0 = 800;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (d, c) => d - c * Math.round(d / c);

  /* 반지름마다 내려다보는 각도를 정한다. 행성이 커져도 지평선은 비슷한 높이에 걸린다 */
  const shape = (R) => {
    const D = R / RHO, high = 178 * (R / R0) ** 0.3, S = (e) => (R * Math.sqrt(1 - RHO * RHO) * (D - R * Math.cos(e))) / (D - R * RHO); let a = 0.1, b = 1.31; for (let i = 0; i < 40; i++) { const e = (a + b) / 2; if (S(e) - R * Math.sin(e) > high) a = e; else b = e; }
    const e = (a + b) / 2, s = Math.sin(e), c = Math.cos(e), Dn = D - R * c; return { R, k: R / R0, s, c, D, Dn, S: S(e), cy: R * s, q: c - (R * s * s) / Dn, W: TAU * R, H: 4.4 * R };
  };
  /* 땅의 자리 → 화면. a: 서 있는 것이 기우는 각도, m: 원근, f: 납작해 보이는 정도, up: 키가 줄어 보이는 정도, back: 지평선 너머 */
  const proj = (g, dx, dy) => {
    dx = wrap(dx, g.W); dy = wrap(dy, g.H); const u = dx / g.R, v = -dy / (g.R * g.q), d = Math.hypot(u, v), k = d < 1e-6 ? 1 : Math.sin(d) / d, x = k * u, w = k * v, f = Math.cos(d), y = f * g.s + w * g.c, z = f * g.c - w * g.s, m = g.Dn / (g.D - g.R * z), b = y + 0.8 * Math.max(0, z - RHO);
    return { X: g.R * x * m, Y: g.cy - g.R * y * m, m, a: Math.atan2(x, b), up: clamp(Math.hypot(x, b) / 0.45, 0, 1), f: clamp(z / g.c, 0.02, 1.25), z, back: z < RHO, far: d > 2.1 || z < -0.45 };
  };
  /* 화면 → 땅의 자리(보는 곳에서 잰 거리). 하늘이면 null */
  const unproj = (g, X, Y) => {
    const y = g.cy - Y, A = X * X + y * y + g.Dn * g.Dn, B = g.D * g.Dn, q = B * B - A * (g.D * g.D - g.R * g.R); if (q < 0) return null; const t = (B - Math.sqrt(q)) / A, px = (t * X) / g.R, py = (t * y) / g.R, pz = (g.D - t * g.Dn) / g.R;
    const f = clamp(py * g.s + pz * g.c, -1, 1), w = py * g.c - pz * g.s, d = Math.acos(f), k = d < 1e-6 ? 1 : d / Math.sin(d); return [k * px * g.R, -k * w * g.R * g.q];
  };

  /* ---------- 행성 위의 풍경: 넓이에 맞춰 늘고 준다 ---------- */
  const TREES = (() => { const R = rng(1225), a = []; let c = [0, 0]; for (let i = 0; i < 1100; i++) { if (i % 5 === 0) c = [R() - 0.5, R() - 0.5]; const u = wrap(c[0] + (R() - 0.5) * 0.075, 1), v = wrap(c[1] + (R() - 0.5) * 0.09, 1); if (Math.hypot(u * 5.0, v * 3.5) > 0.36) a.push({ k: 'tree', u, v, h: 116 + R() * 92, n: i % 9 }); } return a; })();
  /* 시작 자리 둘레는 비우고 뒤쪽에 숲과 오두막을 세워 둔다 */
  TREES.unshift(...[[-0.118, -0.085, 168, 1], [-0.094, -0.105, 132, 4], [0.088, -0.09, 150, 2], [0.112, -0.112, 184, 5], [0.142, -0.07, 126, 7], [-0.15, -0.05, 190, 3], [0.03, -0.14, 120, 6]].map((q) => ({ k: 'tree', u: q[0], v: q[1], h: q[2], n: q[3] })));
  const HUTS = (() => { const R = rng(77), a = [{ k: 'hut', u: -0.052, v: -0.082, h: 0.82 }]; for (let i = 0; i < 30; i++) a.push({ k: 'hut', u: wrap(0.42 + i * 0.381966 + R() * 0.05, 1), v: R() - 0.5, h: 0.74 + R() * 0.12 }); return a; })();
  const MARKS = (() => { const R = rng(88), a = []; for (let i = 0; i < 1100; i++) a.push({ u: R() - 0.5, v: R() - 0.5, k: i % 4, r: R(), s: 0.8 + R() * 0.7 }); return a; })();
  const DUNES = (() => { const R = rng(31), a = []; for (let i = 0; i < 260; i++) a.push({ u: wrap(i * 0.381966 + R() * 0.1, 1), v: R() - 0.5, w: 260 + R() * 260, h: 30 + R() * 22, d: i }); return a; })();
  const PONDS = (() => { const R = rng(9), a = []; for (let i = 0; i < 24; i++) a.push({ u: wrap(0.2 + i * 0.618034, 1), v: wrap(0.18 + R() * 0.7, 1), w: 150 + R() * 70, d: i }); return a; })();
  const POLE = { k: 'pole', u: 0.47, v: 0.2, h: 1 };
  /* 넓이에 비례하는 개수. 소수점은 막 돋아나는 중 */
  const many = (n, g, cap) => Math.min(cap, n * g.k * g.k);

  const sprites = {}; const sprite = (key, w, h, fn) => { if (!sprites[key]) { const v = document.createElement('canvas'); v.width = w * 2; v.height = h * 2; const c = v.getContext('2d'); c.scale(2, 2); c.translate(w / 2, h - 16); fn(c); sprites[key] = v; } return sprites[key]; };
  const pole = (c, t) => { oval(c, speck(t.dip, 1), 0, 0, 34, 8); c.save(); c.beginPath(); c.roundRect(-7, -128, 14, 130, 4); c.clip(); c.fillStyle = '#efebe2'; c.fillRect(-8, -130, 16, 134); for (let i = 0; i < 8; i++) fill(c, '#c8553d', `M-8 ${-120 + i * 19}L8 ${-130 + i * 19}L8 ${-120 + i * 19}L-8 ${-110 + i * 19}Z`); oval(c, speck('#2a2522', 1), 6, -60, 5, 74); c.restore(); oval(c, '#d8a653', 0, -136, 11); oval(c, speck(dk('#d8a653', 0.3), 1), 3, -133, 8); at(c, 0, -96, 0.05, 1, () => { fill(c, '#7a5a44', 'M-30 -12L26 -13L38 0L26 13L-30 12Z'); c.fillStyle = '#efebe2'; c.font = '17px Bagel, Gowun, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('북극', 0, 0); }); c.fillStyle = t.ground; SM.lump(c, 4, 0, 5, 24, 7); c.fill(); };
  /* 보이는 곳에 서 있는 것들. r: 화면에서 이만큼 안쪽만 */
  const standing = (g, cam, r) => {
    const out = [], add = (o, n, i) => { const dx = wrap(o.u * g.W - cam.x, g.W), dy = wrap(o.v * g.H - cam.y, g.H); if (Math.abs(dx) > g.R * 2 || Math.abs(dy) > g.R * 1.9) return; const p = proj(g, dx, dy); if (p.far || Math.abs(p.X) > r) return; p.o = o; p.g = clamp(n - i, 0, 1); p.dx = dx; p.dy = dy; out.push(p); };
    const nt = many(150, g, TREES.length), nh = many(3, g, HUTS.length); for (let i = 0; i < nt; i++) add(TREES[i], nt, i); for (let i = 0; i < nh; i++) add(HUTS[i], nh, i); add(POLE, 1, 0); return out;
  };
  const drawStand = (c, p, id) => {
    const o = p.o, t = T[id], s = p.m * p.g * (o.k === 'tree' ? o.h / 200 : o.h); if (s < 0.02) return; let img, w, h;
    if (o.k === 'tree') { w = 170; h = 236; img = sprite('t' + o.n + id, w, h, (c2) => SM.conifer(c2, 0, 0, 200, t, o.n * 7 + 3)); } else if (o.k === 'hut') { w = 190; h = 146; img = sprite('h' + id, w, h, (c2) => SM.cabin(c2, 0, 0, 1, t)); } else { w = 110; h = 170; img = sprite('p' + id, w, h, (c2) => pole(c2, t)); }
    c.save(); c.translate(p.X, p.Y); c.rotate(p.a); c.scale(s, s * p.up); c.drawImage(img, -w / 2, -h + 16, w, h); c.restore();
  };

  const STARS = (() => { const R = rng(2412); return Array.from({ length: 150 }, () => ({ x: R(), y: R() ** 1.15, r: 0.8 + R() ** 3 * 1.7, p: R() * TAU, z: 0.03 + R() * 0.05 })); })();
  const rim = (c, x, y, r0, r1, col, lv) => { c.fillStyle = speck(col, lv); c.beginPath(); c.arc(x, y, r1, 0, TAU); c.arc(x, y, r0, 0, TAU, true); c.fill(); };
  /* 하늘, 지평선 언덕, 둥근 땅과 바닥 무늬. orb: 해나 달 [x, y, r] */
  const paint = (c, W, H, v, id, dpr, g, cam, orb) => {
    const t = T[id], s = v.s, x0 = -v.ox / s - 4, x1 = (W - v.ox) / s + 4, y0 = -v.oy / s - 4, y1 = (H - v.oy) / s + 4, R = Math.max(-x0, x1) + 60, spin = cam.x / g.R; c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = t.sky; c.fillRect(0, 0, W, H);
    if (id === 'night') { const sw = W + 40, sh = Math.max(H, 700); c.fillStyle = '#e9e9e7'; STARS.forEach((q) => { const x = (((q.x * sw - cam.x * q.z) % sw) + sw) % sw - 20, y = (((q.y * sh - cam.y * q.z * 0.6) % sh) + sh) % sh; if (y > H) return; c.globalAlpha = 0.3 + q.r * 0.2; at(c, x, y, q.p, 1, () => { c.beginPath(); c.roundRect(-q.r, -q.r * 0.62, q.r * 2, q.r * 1.24, q.r * 0.6); c.fill(); }); }); c.globalAlpha = 1; }
    c.setTransform(dpr * s, 0, 0, dpr * s, v.ox * dpr, v.oy * dpr);
    const disc = new Path2D(); disc.addPath((() => { const p = new Path2D(); SM.lump({ beginPath() {}, lineTo: (a, b) => p.lineTo(a, b), closePath: () => p.closePath() }, 6, orb[0], orb[1], orb[2], orb[2], 0.6); return p; })()); c.fillStyle = t.orb; c.fill(disc); SM.kit.shade(c, disc, dk(t.orb, 0.18), orb[0] - orb[2] * 0.3, orb[1] - orb[2] * 0.4, orb[2] * 1.5);
    if (id === 'day') { const z = orb[3] || 1; [[-300, -520, 1.3, 2], [430, -430, 1.5, 7], [-960, -360, 1.6, 9], [1100, -560, 1.4, 11]].forEach((k) => { const x = wrap(k[0] - cam.x * 0.3, 2900) * z, y = k[1] * z; if (x + 160 * z < x0 || x - 160 * z > x1) return; const p = new Path2D(); p.addPath(SM.lumpPath(k[3], x, y, 62 * k[2] * z, 17 * k[2] * z)); p.addPath(SM.lumpPath(k[3] + 1, x - 14 * k[2] * z, y - 15 * k[2] * z, 30 * k[2] * z, 21 * k[2] * z)); c.fillStyle = '#f0f0ec'; c.fill(p); }); }
    /* 공기층과 지평선 너머 언덕 */
    const S = g.S, cy = g.cy, air = mix(t.sky, t.far, 0.7); [[120, 9], [84, 7], [54, 5], [30, 1]].forEach((q) => rim(c, 0, cy, S - 2, S + q[0] * 1.3, id === 'night' ? '#2c2c2a' : air, q[1]));
    [[mix(t.far, t.sky, 0.5), 74, 3], [t.far, 40, 5]].forEach(([col, h, n]) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 240; i++) { const a = (i / 240) * TAU, b = a + spin, r = S + h * (0.55 + 0.3 * Math.sin(b * n * 2 + n) + 0.22 * Math.sin(b * n * 5) + 0.1 * Math.sin(b * n * 11 + 2)); c.lineTo(Math.sin(a) * r, cy - Math.cos(a) * r); } c.fill(); });
    c.fillStyle = t.ground; c.beginPath(); c.arc(0, cy, S, 0, TAU); c.fill(); c.save(); c.clip();
    const near = (o, r, fn) => { const dx = wrap(o.u * g.W - cam.x, g.W), dy = wrap(o.v * g.H - cam.y, g.H); if (Math.abs(dx) > g.R * 1.9 || Math.abs(dy) > g.R * 1.7) return; const p = proj(g, dx, dy); if (p.z < RHO * 0.7 || p.z < 0 || Math.abs(p.X) > R + r || p.Y - r > y1) return; c.save(); c.translate(p.X, p.Y); c.rotate(p.a); c.scale(p.m, p.m); fn(p.f, p); c.restore(); };
    for (let i = 0, n = many(30, g, DUNES.length); i < n; i++) near(DUNES[i], 600, (f) => { const { w, h, d } = DUNES[i]; c.scale(1, f); [46, 32, 19, 9].forEach((up, j) => { c.fillStyle = speck(t.dip, j); c.beginPath(); c.moveTo(-w, h); c.bezierCurveTo(-w * 0.5, -h * 0.4 - up, w * 0.2, -h * 0.7 - up, w, h); c.lineTo(-w, h); c.fill(); }); c.fillStyle = t.ground; c.beginPath(); c.moveTo(-w, h); c.bezierCurveTo(-w * 0.5, -h * 0.4, w * 0.2, -h * 0.7, w, h); c.quadraticCurveTo((d % 3) * 40, h * 2.4, -w, h); c.fill(); });
    for (let i = 0, n = many(3, g, PONDS.length); i < n; i++) near(PONDS[i], 260, (f) => { const { w, d } = PONDS[i], ice = mix(t.sky, '#8fb0bd', id === 'night' ? 0.42 : 0.55); c.scale(1, f); c.fillStyle = speck(t.dip, 1); SM.lump(c, d + 3, 0, 4, w * 1.08, w * 0.47, 1.6); c.fill(); c.fillStyle = ice; SM.lump(c, d + 3, 0, 0, w, w * 0.42, 1.6); c.fill(); c.save(); c.clip(); oval(c, speck(dk(ice, 0.35), 1), w * 0.35, w * 0.16, w * 0.8, w * 0.3); line(c, mix(ice, '#ffffff', 0.45), 3, `M${-w * 0.5} ${-w * 0.08}Q${-w * 0.2} ${-w * 0.2} ${w * 0.1} ${-w * 0.16}M${-w * 0.3} ${w * 0.1}Q0 ${w * 0.02} ${w * 0.4} ${w * 0.08}`); c.restore(); });
    for (let i = 0, n = many(230, g, MARKS.length); i < n; i++) { const m = MARKS[i]; if (m.u * m.u * 25 + m.v * m.v * 12 < 0.006) continue; near(m, 80, (f) => { c.scale(m.s, m.s); if (m.k === 0) { c.strokeStyle = mix(t.tree, t.ground, 0.25); c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); [[-7, -13], [-2, -20], [4, -15], [9, -9]].forEach((q) => { c.moveTo(q[0] * 0.4, 0); c.quadraticCurveTo(q[0] * 0.5, q[1] * 0.6, q[0], q[1]); }); c.stroke(); }
      else if (m.k === 1) { c.scale(1, f); c.rotate(m.r * 6); for (let j = 0; j < 6; j++) { oval(c, t.groove, j * 17, j % 2 ? 6 : -6, 5, 3.4); oval(c, t.groove, j * 17 + 7, (j % 2 ? 6 : -6) - 2, 1.6, 1.4); } }
      else if (m.k === 2) { const p = SM.lumpPath(9 + ((m.r * 20) | 0), 0, -9, 17, 13); oval(c, speck(t.dip, 1), 5, 2, 23, 5); c.save(); c.fillStyle = mix(t.tree, t.shade, 0.4); c.fill(p); c.clip(p); c.fillStyle = speck(mix(t.tree, '#141414', 0.3), 1); c.fillRect(2, -24, 20, 30); c.fillStyle = t.ball; c.fill(SM.lumpPath(5, -3, -21, 17, 7)); c.restore(); }
      else { c.scale(1, f); oval(c, speck(t.dip, 1), 0, 0, 46, 11); oval(c, speck(t.dip, 2), 6, 2, 30, 7); } }); }
    /* 공의 둥근 그늘 */
    const lx = -S * 0.34, ly = cy - S * 0.5, far = S * 1.6; [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95].forEach((k, i) => { c.globalAlpha = Math.min(1, 0.25 + i * 0.12); c.fillStyle = speck(t.dip, 4 + (i % 8)); c.beginPath(); c.arc(0, cy, S + 3, 0, TAU); c.arc(lx, ly, far * k, 0, TAU, true); c.fill(); }); c.globalAlpha = 1;
    c.restore(); c.restore();
  };
  SM.planet = { shape, proj, unproj, wrap, standing, drawStand, paint, R0 };
})();
