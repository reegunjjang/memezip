/* 가게 배경과 미용 도구 그리기 */
(function () {
  'use strict';
  const PG = window.PG, TAU = Math.PI * 2;
  const INK = '#17324d';
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  function tiles(g, W, H, size) {
    g.fillStyle = '#79c3b3'; g.fillRect(0, 0, W, H);
    const rnd = PG.rng(4);
    for (let y = 0, r = 0; y < H; y += size / 2, r++) for (let x = r % 2 ? -size / 2 : 0; x < W; x += size) { const v = rnd(); g.fillStyle = v < 0.18 ? '#6fbaaa' : v > 0.86 ? '#86ccbd' : '#79c3b3'; g.fillRect(x + 1, y + 1, size - 2, size / 2 - 2); }
    g.strokeStyle = '#9ad6c9'; g.lineWidth = 2; g.beginPath();
    for (let y = 0, r = 0; y < H; y += size / 2, r++) { g.moveTo(0, y); g.lineTo(W, y); for (let x = r % 2 ? -size / 2 : 0; x < W; x += size) { g.moveTo(x, y); g.lineTo(x, y + size / 2); } }
    g.stroke();
  }
  function bottle(g, x, y, s, col, kind) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = col; rr(g, -13, -48, 26, 48, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.88)'; rr(g, -13, -34, 26, 20, 0); g.fill();
    g.fillStyle = INK; if (kind) { g.fillRect(-4, -58, 8, 10); g.fillRect(-14, -64, 20, 7); } else { rr(g, -8, -58, 16, 11, 3); g.fill(); }
    g.fillStyle = col; g.beginPath(); g.arc(0, -23, 4, 0, TAU); g.arc(-5, -28, 2, 0, TAU); g.arc(0, -30, 2, 0, TAU); g.arc(5, -28, 2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-10, -45, 4, 42); g.restore();
  }
  function shelf(g, x, y, w, flip) {
    g.fillStyle = 'rgba(16,62,66,.2)'; g.fillRect(x, y + 10, w, 9);
    const cols = ['#e8412f', '#f6c12d', '#2f6fd0', '#ffffff', '#ef6aa0']; let i = flip ? 2 : 0;
    for (let q = x + 24; q < x + w - 14; q += 40, i++) bottle(g, q, y, 0.92 + (i % 3) * 0.12, cols[i % 5], i % 2);
    g.fillStyle = '#f7fafa'; g.fillRect(x, y, w, 10); g.fillStyle = INK; g.fillRect(x + 14, y + 10, 6, 16); g.fillRect(x + w - 20, y + 10, 6, 16);
  }
  function towel(g, x, y, col) {
    g.fillStyle = INK; g.fillRect(x - 8, y - 6, 76, 6); g.fillStyle = col; g.fillRect(x, y - 3, 60, 96); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x, y + 66, 60, 7); g.fillRect(x, y + 78, 60, 3); g.fillStyle = 'rgba(20,40,60,.12)'; g.fillRect(x + 40, y, 6, 93);
  }
  // 배경 전체. base: 테이블 윗면 y
  function shop(g, W, H, base, kind, side) {
    tiles(g, W, H, W > 700 ? 76 : 58);
    if (W > 760) {
      const l = side + 26, r = W - 26;
      shelf(g, r - 214, H * 0.36, 214, 1); if (W - side > 900) { shelf(g, l, H * 0.36, 176, 0); towel(g, l + 40, H * 0.52, '#ef6aa0'); }
      towel(g, r - 130, H * 0.52, '#f6c12d');
    }
    else if (H > 640) shelf(g, W - 196, 262, 172, 1);
    if (kind === 'nails') return;
    g.fillStyle = '#0f4a4d'; g.globalAlpha = 0.16; g.fillRect(0, base + 24, W, H); g.globalAlpha = 1;
    // 스테인리스 작업대
    g.fillStyle = '#dfe8ec'; g.fillRect(0, base - 6, W, 30); g.fillStyle = '#f8fbfc'; g.fillRect(0, base - 6, W, 5); g.fillStyle = '#a9bcc6'; g.fillRect(0, base + 20, W, 5);
    g.fillStyle = '#c2d1d8'; g.fillRect(0, base + 25, W, H - base);
    g.fillStyle = '#b3c5cd'; for (let x = 40; x < W; x += 180) g.fillRect(x, base + 25, 3, H);
  }
  function mat(g, cx, base, w) { g.fillStyle = INK; rr(g, cx - w / 2, base - 9, w, 15, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; for (let x = cx - w / 2 + 14; x < cx + w / 2 - 14; x += 16) g.fillRect(x, base - 5, 7, 3); }
  function tub(g, cx, base, w, h) { // 앞판
    g.fillStyle = 'rgba(15,60,70,.18)'; g.fillRect(cx - w / 2 + 8, base, w - 16, 12);
    g.fillStyle = '#cfdce2'; g.beginPath(); g.moveTo(cx - w / 2, base - h); g.lineTo(cx + w / 2, base - h); g.lineTo(cx + w / 2 - 16, base + 4); g.lineTo(cx - w / 2 + 16, base + 4); g.fill();
    g.fillStyle = '#e8f0f3'; g.beginPath(); g.moveTo(cx - w / 2 + 16, base - h); g.lineTo(cx - w / 2 + 66, base - h); g.lineTo(cx - w / 2 + 60, base + 4); g.lineTo(cx - w / 2 + 28, base + 4); g.fill();
    g.fillStyle = '#f9fcfd'; rr(g, cx - w / 2 - 9, base - h - 9, w + 18, 15, 7); g.fill(); g.fillStyle = '#a9bcc6'; g.fillRect(cx - w / 2 + 2, base - h + 6, w - 4, 3);
  }
  // ---------- 도구 (원점 = 닿는 지점) ----------
  function brush(g, a, s, press) {
    g.save(); g.rotate(a); g.scale(s, s);
    g.fillStyle = 'rgba(20,40,60,.2)'; rr(g, -26, -30, 60, 72, 10); g.fill();
    g.strokeStyle = '#8a9aa6'; g.lineWidth = 2; for (let i = -26; i <= 26; i += 6) { g.beginPath(); g.moveTo(-10, i); g.lineTo(-20 + press * 5, i); g.stroke(); }
    g.fillStyle = '#2f6fd0'; g.beginPath(); rr(g, -12, -34, 26, 68, 8); g.fill(); g.fillStyle = '#5d95ea'; g.fillRect(-8, -28, 5, 56);
    g.fillStyle = '#f6c12d'; rr(g, 12, -10, 78, 20, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; rr(g, 22, -6, 50, 5, 2); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(80, 0, 4, 0, TAU); g.fill();
    g.restore();
  }
  function shower(g, s, flow, hot, t) {
    g.save(); g.scale(s, s);
    if (flow > 0.05) { g.lineCap = 'round'; g.lineWidth = 3.4; g.strokeStyle = hot > 0.72 ? '#ffd0c4' : '#d8f2ff'; for (let i = 0; i < 9; i++) { const p = (t * 3.2 + i * 0.37) % 1, x = -30 + i * 7.4; g.globalAlpha = 0.9 * flow; g.beginPath(); g.moveTo(x - p * 6, -36 + p * 60); g.lineTo(x - p * 8, -36 + p * 60 + 18); g.stroke(); } g.globalAlpha = 1; }
    g.strokeStyle = '#8ea3af'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, -66); g.quadraticCurveTo(70, -96, 78, -170); g.stroke(); g.strokeStyle = '#c3d2da'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#e8412f'; g.save(); g.translate(20, -64); g.rotate(-0.5); rr(g, -8, -9, 56, 18, 9); g.fill(); g.restore();
    g.fillStyle = '#f4f9fb'; g.beginPath(); g.moveTo(-38, -40); g.quadraticCurveTo(-32, -72, 6, -74); g.quadraticCurveTo(34, -70, 36, -40); g.fill(); g.fillStyle = '#a9bcc6'; rr(g, -40, -43, 78, 8, 4); g.fill(); g.restore();
  }
  function dryer(g, s, on, heat, t) {
    g.save(); g.scale(s, s);
    if (on) { g.lineCap = 'round'; g.lineWidth = 4; const c = heat > 0.72 ? '255,92,60' : heat > 0.35 ? '255,190,90' : '255,255,255'; for (let i = 0; i < 5; i++) { const p = (t * 2.4 + i * 0.23) % 1; g.strokeStyle = `rgba(${c},${0.75 * (1 - p)})`; g.beginPath(); const x = 38 - p * 66, y = 30 - p * 52 + (i - 2) * 10; g.moveTo(x, y); g.quadraticCurveTo(x - 8, y - 12, x - 20, y - 12); g.stroke(); } }
    g.translate(48, 40); g.rotate(0.68);
    g.fillStyle = INK; g.save(); g.translate(52, 14); g.rotate(-0.3); rr(g, -11, 0, 24, 66, 9); g.fill(); g.fillStyle = '#f6c12d'; rr(g, -4, 14, 10, 18, 5); g.fill(); g.restore();
    g.fillStyle = '#ef6aa0'; rr(g, 6, -24, 80, 46, 22); g.fill(); g.fillStyle = '#ffa2c6'; rr(g, 18, -18, 52, 8, 4); g.fill();
    g.fillStyle = INK; g.beginPath(); g.moveTo(12, -19); g.lineTo(-10, -23); g.lineTo(-10, 21); g.lineTo(12, 17); g.fill(); g.fillStyle = '#c84a80'; g.beginPath(); g.arc(68, -1, 13, 0, TAU); g.fill();
    g.restore();
  }
  function clipper(g, s, open) { // 원점: 발톱 중심, 날이 양옆
    g.save(); g.scale(s, s); const o = 15 + open * 11; g.lineJoin = 'round';
    for (const sd of [-1, 1]) {
      g.save(); g.scale(sd, 1); g.fillStyle = '#dbe5ea'; g.beginPath(); g.moveTo(o, 0); g.quadraticCurveTo(o + 6, -13, o + 28, -13); g.lineTo(o + 28, 9); g.lineTo(o + 6, 5); g.fill(); g.fillStyle = '#93a7b3'; g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 26, 2); g.lineTo(o + 28, 9); g.lineTo(o + 6, 5); g.fill();
      g.fillStyle = '#e8412f'; g.beginPath(); g.moveTo(o + 20, -15); g.lineTo(o + 50, -13); g.quadraticCurveTo(o + 60, 20, o + 36 - open * 4, 74); g.quadraticCurveTo(o + 28, 84, o + 21, 74); g.quadraticCurveTo(o + 40, 26, o + 20, 11); g.fill(); g.restore();
    }
    g.restore();
  }
  PG.scene = { rr, tiles, shop, mat, tub, brush, shower, dryer, clipper, bottle, shelf, towel, INK };
})();
