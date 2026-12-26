/* 배경 색(낮·노을·밤), 나무와 오두막, 눈덩이. 납작한 종이 오림에 고운 입자로 그늘을 준다. */
(function () {
  'use strict';
  const SM = window.SM, { TAU, mix, rng, oval, at, speck, shade, dk } = SM.kit;
  const T = {
    day: { name: '맑은 낮', sky: '#aebfc6', far: '#c3d0d4', tree: '#5f7268', cap: '#f6f5f1', orb: '#f4ead0', ground: '#ecebe7', dip: '#cbd0d1', groove: '#d3d6d6', ball: '#f8f7f3', spot: '#d9dcdc', shade: '#c2c9cb', wall: '#a9644b', lit: '#574a44', shadow: '#aab3b6', fleck: '#ffffff', amb: null, mark: '#55534f' },
    dusk: { name: '겨울 노을', sky: '#46515a', far: '#56616a', tree: '#333d42', cap: '#e6dbd0', orb: '#dd8361', ground: '#e0d5cb', dip: '#c0afa5', groove: '#c9bab0', ball: '#efe7de', spot: '#d3c5ba', shade: '#bfaea3', wall: '#7b4638', lit: '#ecb768', shadow: '#a39389', fleck: '#f1e9e0', amb: null, mark: '#5b4d47' },
    night: { name: '별빛 밤', sky: '#191919', far: '#262625', tree: '#39403b', cap: '#d8d7d3', orb: '#e9e6dc', ground: '#dcdbd8', dip: '#bdbcb9', groove: '#c6c5c2', ball: '#ebeae7', spot: '#d2d1ce', shade: '#c0bfbc', wall: '#87493a', lit: '#e8b45f', shadow: '#a3a29f', fleck: '#e9e9e7', amb: null, mark: '#55534f' }
  };

  /* 손으로 오린 듯 살짝 찌그러진 원 */
  const lump = (c, seed, x, y, rx, ry, k) => { const R = rng(seed), a = [R() * 6, R() * 6, R() * 6], q = k === undefined ? 1 : k; c.beginPath(); for (let i = 0; i <= 64; i++) { const t = (i / 64) * TAU, r = 1 + q * (0.024 * Math.sin(t * 2 + a[0]) + 0.018 * Math.sin(t * 3 + a[1]) + 0.006 * Math.sin(t * 6 + a[2])); c.lineTo(x + Math.cos(t) * r * rx, y + Math.sin(t) * r * ry); } c.closePath(); };
  const lumpPath = (seed, x, y, rx, ry, k) => { const p = new Path2D(); lump({ beginPath() {}, lineTo: (a, b) => p.lineTo(a, b), closePath: () => p.closePath() }, seed, x, y, rx, ry, k); return p; };

  const conifer = (c, x, y, h, t, seed) => {
    const R = rng(seed), w = h * (0.25 + R() * 0.06), n = 3; at(c, x, y, (R() - 0.5) * 0.05, 1, () => {
      c.fillStyle = dk(t.tree, 0.4); c.fillRect(-h * 0.025, -h * 0.16, h * 0.05, h * 0.17);
      for (let i = 0; i < n; i++) {
        const b = -h * (0.12 + i * 0.24), p = -h * (0.56 + i * 0.22), q = w * (1 - i * 0.24), j = R() * 0.1; const d = new Path2D();
        d.moveTo(-q * 0.08, p); d.quadraticCurveTo(q * 0.1, p - h * 0.02, q * 0.18, p + h * 0.04); d.lineTo(q, b - h * 0.02); d.quadraticCurveTo(q * (1.04 - j), b + h * 0.02, q * 0.8, b + h * 0.018); d.quadraticCurveTo(0, b + h * 0.05, -q * 0.82, b + h * 0.012); d.quadraticCurveTo(-q * 1.06, b + h * 0.01, -q * 0.96, b - h * 0.03); d.closePath();
        c.fillStyle = t.tree; c.fill(d); shade(c, d, dk(t.tree, 0.45), -q * 0.5, (b + p) / 2, q * 1.7);
        c.fillStyle = t.cap; c.beginPath(); c.moveTo(-q * 0.08, p); c.quadraticCurveTo(q * 0.1, p - h * 0.02, q * 0.18, p + h * 0.04); c.lineTo(q * 0.38, p + h * 0.13); c.quadraticCurveTo(q * 0.12, p + h * 0.1, 0, p + h * 0.17); c.quadraticCurveTo(-q * 0.18, p + h * 0.12, -q * 0.42, p + h * 0.17); c.closePath(); c.fill();
      } });
  };
  const cabin = (c, x, y, s, t) => at(c, x, y, 0, s, () => {
    const wall = new Path2D('M-50 2L-51 -44L-18 -80L62 -78L63 2Z'); c.fillStyle = dk(t.wall, 0.25); c.fillRect(26, -108, 15, 40); c.fillStyle = t.cap; c.beginPath(); c.roundRect(23, -112, 21, 9, 4); c.fill(); c.fillStyle = t.wall; c.fill(wall); shade(c, wall, dk(t.wall, 0.35), -40, -40, 100);
    c.fillStyle = t.lit; c.fill(new Path2D('M-42 -36L-26 -37L-25 -20L-42 -19ZM28 -36L47 -37L48 -19L28 -19Z')); c.fillStyle = dk(t.wall, 0.45); c.beginPath(); c.roundRect(-14, -34, 19, 36, [9, 9, 0, 0]); c.fill();
    const roof = new Path2D('M-19 -96C-18 -98 48 -97 52 -94L78 -44C74 -36 66 -38 60 -42C50 -36 36 -36 24 -42L-17 -78L-54 -36C-60 -34 -66 -38 -64 -44Z'); c.fillStyle = t.cap; c.fill(roof); shade(c, roof, t.shade, -30, -90, 92); c.fillStyle = t.ground; lump(c, 4, 4, 6, 84, 9); c.fill();
  });

  /* ---------- 눈덩이 ---------- */
  const cache = {}, lits = {}, S = 640, M = S / 2.2, E = S / M / 2; const mk = () => { const v = document.createElement('canvas'); v.width = v.height = S; const c = v.getContext('2d'); c.translate(S / 2, S / 2); c.scale(M, M); return [v, c]; }; const [scratch, sc] = mk();
  /* 오른쪽 아래로 갈수록 촘촘해지는 고운 그늘. 경계 없이 점 하나하나의 확률로 번진다 */
  const light = (t) => {
    const [v, l] = mk(), R = rng(77); l.fillStyle = mix(t.shade, t.ball, 0.3);
    for (let i = 0; i < 90000; i++) { const x = R() * 2.2 - 1.1, y = R() * 2.2 - 1.1, d = (Math.hypot(x + 0.26, y + 0.3) - 0.82) / 0.62; if (d <= 0 || R() > d ** 1.35) continue; const q = 0.0045 + R() * 0.0045; l.fillRect(x, y, q, q); } return v;
  };
  const sprite = (seed, id) => {
    const k = seed + id; if (cache[k]) return cache[k]; const t = T[id], R = rng(seed * 13), [tex, c] = mk(); lump(c, seed, 0, 0, 1, 1); c.fillStyle = t.ball; c.fill(); c.clip();
    for (let i = 0; i < 5; i++) { const a = R() * TAU, q = 0.25 + R() * 0.55; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(R() * 6); c.scale(0.0085, 0.0085); [30, 20].forEach((r, j) => oval(c, speck(t.spot, j), 0, 0, r, r * 0.5)); c.restore(); }
    for (let i = 0; i < 16; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 0.9; oval(c, t.spot, Math.cos(a) * q, Math.sin(a) * q, 0.012 + R() * 0.02, 0.009 + R() * 0.01, R() * 3); }
    const lit = lits[id] || (lits[id] = light(t)); const [full, f] = mk(); lump(f, seed, 0, 0, 1, 1); f.fillStyle = t.ball; f.fill(); f.globalCompositeOperation = 'source-atop'; f.drawImage(lit, -E, -E, E * 2, E * 2); return (cache[k] = { tex, lit, full });
  };
  /* spin 이 있으면 구르는 중: 덩어리는 돌고 그늘은 제자리에 있다 */
  const ball = (c, seed, id, x, y, rx, ry, a, spin) => {
    const s = sprite(seed, id); let img = s.full; if (spin !== undefined) { sc.globalCompositeOperation = 'source-over'; sc.clearRect(-2, -2, 4, 4); sc.save(); sc.rotate(spin); sc.drawImage(s.tex, -E, -E, E * 2, E * 2); sc.restore(); sc.globalCompositeOperation = 'source-atop'; sc.drawImage(s.lit, -E, -E, E * 2, E * 2); img = scratch; }
    c.save(); c.translate(x, y); c.rotate(a); c.scale(rx, ry); c.drawImage(img, -E, -E, E * 2, E * 2); c.restore();
  };

  SM.themes = T; SM.drawBall = ball; SM.lump = lump; SM.lumpPath = lumpPath; SM.conifer = conifer; SM.cabin = cabin;
})();
