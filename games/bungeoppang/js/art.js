'use strict';
/* 모든 그림은 캔버스로 직접 그린 오리지널입니다. */
(function () {
  const BP = window.BP, Z = BP.Z, TAU = Math.PI * 2, INK = '#3b1f14', A = BP.art = { INK };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  A.clamp = clamp; A.F = 'BPDisplay, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'; A.P = 'BPPen, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return 'rgb(' + p.map((v, i) => Math.round(lerp(v, q[i], t))).join(',') + ')'; };
  const rr = A.rr = (g, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const box = A.box = (g, x, y, w, h, r, fill, lw, ink) => { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = ink || INK; g.stroke(); } };
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
  A.text = (g, s, x, y, z, c, al, o = {}) => { g.font = z + 'px ' + (o.f || A.F); g.textAlign = al || 'center'; g.textBaseline = 'middle'; if (o.max) while (z > 9 && g.measureText(s).width > o.max) { z--; g.font = z + 'px ' + (o.f || A.F); } if (o.st) { g.lineJoin = 'round'; g.lineWidth = o.sw || 5; g.strokeStyle = o.st; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };

  /* ---------- 붕어빵 ---------- */
  function fishPath(g) {
    g.beginPath(); g.moveTo(-1, .05); g.bezierCurveTo(-1, -.4, -.58, -.57, -.1, -.56); g.bezierCurveTo(.25, -.55, .44, -.32, .6, -.15);
    g.lineTo(.88, -.45); g.quadraticCurveTo(1.04, -.5, 1.01, -.32); g.quadraticCurveTo(.88, .01, 1.01, .35); g.quadraticCurveTo(1.04, .52, .88, .47); g.lineTo(.6, .18);
    g.bezierCurveTo(.44, .37, .2, .56, -.12, .56); g.bezierCurveTo(-.6, .57, -1, .46, -1, .05); g.closePath();
  }
  const BR = [[0, '#f8e7bd'], [.46, '#f0bb58'], [.7, '#cf7d2b'], [.9, '#8d471b'], [1, '#2c211d']];
  const bread = A.bread = d => { d = clamp(d, 0, 1); for (let i = 1; i < BR.length; i++) if (d <= BR[i][0]) return mix(BR[i - 1][1], BR[i][1], (d - BR[i - 1][0]) / (BR[i][0] - BR[i - 1][0])); return BR[4][1]; };
  /* 비늘, 눈, 지느러미: 빵에도 무쇠 틀에도 같은 무늬를 씁니다 */
  function fishLines(g, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
    g.moveTo(-.42, -.42); g.quadraticCurveTo(-.24, 0, -.42, .43);
    for (const [x, y] of [[-.14, -.26], [-.14, .02], [-.14, .3], [.1, -.14], [.1, .16], [.32, 0]]) { g.moveTo(x, y - .12); g.quadraticCurveTo(x + .17, y, x, y + .12); }
    for (const y of [-.2, .01, .22]) { g.moveTo(.72, y * .8); g.lineTo(.92, y * 1.25); }
    g.moveTo(-.98, .16); g.quadraticCurveTo(-.86, .24, -.76, .18); g.stroke();
  }
  A.fish = function (g, x, y, w, d, o = {}) {
    const s = w / 2; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(s, s * (o.sy === undefined ? 1 : o.sy)); const base = bread(d);
    fishPath(g); g.lineJoin = 'round'; if (!o.flat) { g.strokeStyle = INK; g.lineWidth = Math.max(.07, 5 / s); g.stroke(); }
    g.fillStyle = base; g.fill(); g.save(); g.clip();
    g.fillStyle = bread(clamp(d + .13, 0, 1)); g.beginPath(); g.ellipse(.1, .62, 1.2, .3, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,248,214,' + (d > .95 ? .06 : .42) + ')'; g.beginPath(); g.ellipse(-.2, -.4, .5, .09, -.06, 0, TAU); g.fill(); g.restore();
    fishLines(g, bread(clamp(d + .24, 0, 1)), .045);
    if (o.k) { g.fillStyle = o.k.toLowerCase() === 'r' ? '#6d1f24' : '#ffd84a'; g.strokeStyle = bread(clamp(d + .2, 0, 1)); g.lineWidth = .05; g.beginPath(); g.ellipse(.02, .3, .24, .13, .1, 0, TAU); g.fill(); g.stroke(); }
    if (d >= 1) { g.strokeStyle = '#d9cfc6'; g.lineWidth = .06; g.beginPath(); for (const a of [-1, 1]) { g.moveTo(-.72, -.16 - a * .08); g.lineTo(-.56, -.16 + a * .08); } g.stroke(); }
    else { dot(g, -.64, -.15, .095, '#fff6dd'); dot(g, -.65, -.14, .055, INK); }
    g.restore();
  };

  /* ---------- 틀 한 칸 ---------- */
  A.gauge = function (g, x, y, w, h, d) {
    const seg = [[0, Z.GOLD, '#fbeecb'], [Z.GOLD, Z.CRISP, '#ffc22e'], [Z.CRISP, Z.WARN, '#b9611f'], [Z.WARN, 1, '#e02b1d']];
    box(g, x - 2, y - 2, w + 4, h + 4, h, INK); g.save(); rr(g, x, y, w, h, h / 2); g.clip(); for (const [a, b, c] of seg) { g.fillStyle = c; g.fillRect(x + a * w, y, (b - a) * w + 1, h); } g.restore();
    const nx = x + clamp(d, 0, 1) * w; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(nx, y + h * .35); g.lineTo(nx - h * .62, y - h * .75); g.lineTo(nx + h * .62, y - h * .75); g.closePath(); g.fill(); g.stroke();
  };
  A.chip = function (g, s, x, y, z, hot) { g.font = z + 'px ' + A.F; const w = g.measureText(s).width + z * 1.1, h = z * 1.7; box(g, x - w / 2, y - h / 2, w, h, h / 2, hot ? '#ffd426' : '#fff8e6', 2.5); A.text(g, s, x, y + 1, z, INK); };
  /* 변하지 않는 무쇠 그림은 한 번만 그려 두고 재사용 */
  let stamps = new Map(); const stamp = (g, key, w, h, f) => { const k = g.getTransform().a || 1, id = key + '|' + w + '|' + h + '|' + k; let c = stamps.get(id); if (!c) { c = document.createElement('canvas'); c.width = Math.ceil((w + 8) * k); c.height = Math.ceil((h + 8) * k); const q = c.getContext('2d'); q.scale(k, k); q.translate(4, 4); f(q); stamps.set(id, c); } g.drawImage(c, -4, -4, c.width / k, c.height / k); };
  /* v: 화면 효과 {lid, flip, pour, shake} 0~1 */
  A.mold = function (g, c, m, next, v, t, label) {
    const { x, y, w, h } = c, up = h > w * 1.1, gh = clamp(h * .07, 8, 11), cx = x + w / 2, cy = y + (h - gh - 10) / 2 + 2, fw = up ? Math.min((h - gh - 26) * .94, w * 1.6) : Math.min(w * .84, (h - gh - 24) * 1.7), rot = up ? Math.PI / 2 : 0;
    const d = m.st === 'A' ? m.a : m.b, hot = next === 'flip' || next === 'take', warn = hot && d >= Z.WARN;
    g.save(); if (v.shake > 0) g.translate(Math.sin(t * 60) * 3 * v.shake, 0); if (warn) g.translate(Math.sin(t * 38) * 1.2, 0);
    const cav = (q, fill, lines, lw) => { q.save(); q.translate(cx - x, cy - y); q.rotate(rot); q.scale(fw / 2 * 1.07, fw / 2 * 1.1); fishPath(q); q.fillStyle = fill; q.fill(); q.lineWidth = .05; q.strokeStyle = lines; q.stroke(); fishLines(q, lines, lw || .04); q.restore(); };
    g.save(); g.translate(x, y); stamp(g, 'cell', w, h, q => { box(q, 0, 0, w, h, 10, '#565c63', 3, '#1d1a1a'); q.fillStyle = '#6d747b'; rr(q, 4, 4, w - 8, 5, 3); q.fill(); cav(q, '#2e3136', '#1f2125'); }); g.restore();
    const lidTop = sy => { /* 무쇠 뚜껑 */
      if (sy < .02) return; g.save(); g.translate(x, cy); g.scale(1, sy); g.translate(0, y - cy); stamp(g, 'lid', w, h, q => { const lh = h - gh - 16; box(q, 5, 5, w - 10, lh, 9, '#7d858c', 3, '#1d1a1a'); q.fillStyle = '#99a1a8'; rr(q, 9, 9, w - 18, 5, 3); q.fill(); cav(q, '#6a7178', '#474d53', .05); box(q, w / 2 - 13, lh - 5, 26, 11, 5, '#c25b28', 2.5, '#1d1a1a'); }); g.restore(); };
    if (m.st === 'batter' || m.st === 'filled') {
      const k = v.pour; g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(fw / 2 * k, fw / 2 * k); fishPath(g); g.fillStyle = '#f6e2b2'; g.fill(); g.fillStyle = '#fff3d2'; g.beginPath(); g.ellipse(-.3, -.26, .3, .1, -.1, 0, TAU); g.fill();
      if (m.st === 'filled') { const q = v.fill, r = m.k === 'r'; g.fillStyle = r ? '#5d181e' : '#e8a91c'; g.beginPath(); g.ellipse(-.08, .05, .46 * q, .26 * q, 0, 0, TAU); g.fill(); g.fillStyle = r ? '#7f2a30' : '#ffd84a'; g.beginPath(); g.ellipse(-.12, -.01, .38 * q, .18 * q, 0, 0, TAU); g.fill(); if (r) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#4a1015' : '#a14a4d'; g.beginPath(); g.ellipse(-.36 + i * .1, .02 + (i % 3 - 1) * .08, .055, .04, i, 0, TAU); g.fill(); } else { g.fillStyle = '#fff0a8'; g.beginPath(); g.ellipse(-.24, -.06, .12, .05, 0, 0, TAU); g.fill(); } }
      g.restore();
    } else if (m.st === 'A') lidTop(lerp(.1, 1, v.lid));
    else if (m.st === 'B') { if (v.flip < .5) lidTop(1 - v.flip * 2); else A.fish(g, cx, cy, fw, m.a, { rot, sy: 1, k: null }); }
    else if (m.st === 'burnt') A.fish(g, cx, cy, fw, 1, { rot });
    if (m.st === 'A' || m.st === 'B') A.gauge(g, x + w * .1, y + h - gh - 7, w * .8, gh, d);
    if (hot && !warn) { rr(g, x + 1.5, y + 1.5, w - 3, h - 3, 10); g.lineWidth = 4; g.strokeStyle = d >= Z.CRISP ? '#ff9a3c' : '#ffd426'; g.stroke(); }
    if (warn) { rr(g, x + 1.5, y + 1.5, w - 3, h - 3, 10); g.lineWidth = 5; g.strokeStyle = '#ff4a33'; g.stroke(); }
    if (label) A.chip(g, label, cx, m.st === 'empty' ? cy : y + h - gh - (hot || m.st === 'A' || m.st === 'B' ? 27 : 13), clamp(w * .13, 13, 17), hot);
    g.restore();
  };

  /* ---------- 손님 ---------- */
  const SK = ['#ffd9b5', '#f7c79c', '#eab889'];
  const LOOK = [
    { hair: 'short', hc: '#2d211c', hat: 'beanie', hac: '#e2483a', coat: '#2f6fb3', scarf: '#ffd24a', kid: 1 }, { hair: 'pony', hc: '#5a3420', coat: '#f2a7b5', scarf: '#ffffff', kid: 1 },
    { hair: 'short', hc: '#241c1a', coat: '#3d4a5f', tie: '#c23b3b', glass: 1 }, { hair: 'perm', hc: '#8f8a86', coat: '#7d4f8e', scarf: '#f0b64a' },
    { hat: 'hood', hac: '#23262b', hair: 'short', hc: '#241c1a', coat: '#23262b' }, { hair: 'long', hc: '#6b3d22', hat: 'ear', hac: '#fff1e0', coat: '#d9b48a', scarf: '#b23a48' },
    { hair: 'short', hc: '#b9b3ad', hat: 'cap', hac: '#4c6b4a', coat: '#6a7a4c', scarf: '#d8d0bd' }, { hair: 'bob', hc: '#1f1a1c', coat: '#2f8f83', scarf: '#ffe7ea', glass: 1 },
    { cat: 1, coat: '#e39a45', scarf: '#d0332f' }, { hair: 'long', hc: '#2b1d17', hat: 'beanie', hac: '#f3efe4', coat: '#a8324a', scarf: '#f3efe4' }
  ];
  const SANTA = { hair: 'short', hc: '#f7f3ea', hat: 'santa', hac: '#d3281f', coat: '#d3281f', scarf: '#ffffff', beard: 1 };
  A.look = (n, eve) => eve && n % 7 === 0 ? SANTA : LOOK[n % LOOK.length];
  A.QUIP = ['꼬리부터 먹는 파예요', '계좌이체 되죠?', '붕세권 이사 왔어요', '얼죽아지만 이건 뜨겁게', '가슴속에 삼천 원 있어요', '집에 가는 길에 못 참고', '봉투째 품고 갈게요', '냄새 맡고 두 정거장 걸었어요', '머리부터 먹는 게 예의죠', '엄마 몰래 먹을 거예요', '이거 찾아 삼만 리였어요', '현금 뽑아 왔습니다'];
  A.CAT = ['야옹. (급함)', '냐. (팥 말고 생선이라며)', '골골골골'];
  A.person = function (g, x, by, s, L, p, t, o = {}) {
    if (L.kid) s *= .86; const u = s / 10, hy = -6.1 * u, sad = p < .3, meh = p < .6, ln = Math.max(2, u * .24);
    g.save(); g.translate(x, by + Math.sin(t * (sad ? 7 : 2.2) + x) * u * (sad ? .12 : .16)); if (o.sx) g.scale(o.sx, 1); g.lineWidth = ln; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round';
    const fs = c => { g.fillStyle = c; g.fill(); g.stroke(); }, skin = L.cat ? L.coat : SK[(L.coat.charCodeAt(2) || 0) % 3];
    /* 뒷머리 */
    if (L.hair === 'long') { rr(g, -2.5 * u, hy - 1.6 * u, 5 * u, 5.4 * u, 1.6 * u); fs(L.hc); } if (L.hair === 'pony') { g.beginPath(); g.ellipse(2.7 * u, hy + .2 * u, .9 * u, 1.5 * u, -.5, 0, TAU); fs(L.hc); }
    /* 몸 */
    g.beginPath(); g.moveTo(-3.9 * u, u); g.lineTo(-3.7 * u, -1.6 * u); g.quadraticCurveTo(-3.4 * u, -3.7 * u, -1.2 * u, -3.9 * u); g.lineTo(1.2 * u, -3.9 * u); g.quadraticCurveTo(3.4 * u, -3.7 * u, 3.7 * u, -1.6 * u); g.lineTo(3.9 * u, u); g.closePath(); fs(L.coat);
    if (L.hat === 'hood') { g.strokeStyle = '#4a4f58'; g.beginPath(); for (const y of [-2.4, -1.1, .1]) { g.moveTo(-3.5 * u, y * u); g.lineTo(3.5 * u, y * u); } g.stroke(); g.strokeStyle = INK; }
    if (L.tie) { g.beginPath(); g.moveTo(-1.1 * u, -3.8 * u); g.lineTo(0, -1.9 * u); g.lineTo(1.1 * u, -3.8 * u); fs('#fff'); g.beginPath(); g.moveTo(-.35 * u, -3.3 * u); g.lineTo(.35 * u, -3.3 * u); g.lineTo(.5 * u, -.8 * u); g.lineTo(0, -.2 * u); g.lineTo(-.4 * u, -.8 * u); g.closePath(); fs(L.tie); }
    /* 머리 */
    if (L.cat) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 2.2 * u, hy - .7 * u); g.lineTo(q * 2.15 * u, hy - 3.2 * u); g.lineTo(q * .6 * u, hy - 1.9 * u); g.closePath(); fs(L.coat); } g.beginPath(); g.ellipse(0, hy, 2.6 * u, 2.2 * u, 0, 0, TAU); fs(L.coat); g.fillStyle = '#fff4e2'; g.beginPath(); g.ellipse(0, hy + .9 * u, 1.3 * u, .95 * u, 0, 0, TAU); g.fill(); g.strokeStyle = '#a8601f'; g.beginPath(); for (const q of [-.6, 0, .6]) { g.moveTo(q * u, hy - 2 * u); g.lineTo(q * u, hy - 1.3 * u); } g.stroke(); g.strokeStyle = INK; }
    else { if (L.hat === 'hood') { g.beginPath(); g.arc(0, hy - .1 * u, 3 * u, 0, TAU); fs(L.hac); } g.beginPath(); g.ellipse(0, hy, 2.25 * u, 2.35 * u, 0, 0, TAU); fs(skin); }
    if (L.beard) { g.beginPath(); g.moveTo(-2.2 * u, hy + .2 * u); g.quadraticCurveTo(-2 * u, hy + 3.4 * u, 0, hy + 3.3 * u); g.quadraticCurveTo(2 * u, hy + 3.4 * u, 2.2 * u, hy + .2 * u); g.quadraticCurveTo(0, hy + 1.5 * u, -2.2 * u, hy + .2 * u); fs('#fff'); }
    /* 앞머리 */
    if (L.hair && L.hat !== 'hood') { g.beginPath(); if (L.hair === 'perm') { for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; g.moveTo(Math.cos(a) * 2.1 * u + .95 * u, hy - .3 * u + Math.sin(a) * 2 * u); g.arc(Math.cos(a) * 2.1 * u, hy - .3 * u + Math.sin(a) * 2 * u, .95 * u, 0, TAU); } } else { g.moveTo(-2.45 * u, hy + (L.hair === 'bob' ? 1.5 : .1) * u); g.quadraticCurveTo(-2.7 * u, hy - 2.7 * u, 0, hy - 2.65 * u); g.quadraticCurveTo(2.7 * u, hy - 2.7 * u, 2.45 * u, hy + (L.hair === 'bob' ? 1.5 : .1) * u); if (L.hair === 'bob') { g.lineTo(1.75 * u, hy + 1.4 * u); g.lineTo(1.8 * u, hy - .7 * u); g.lineTo(-1.8 * u, hy - .7 * u); g.lineTo(-1.75 * u, hy + 1.4 * u); } else { g.quadraticCurveTo(1.9 * u, hy - 1.1 * u, .7 * u, hy - 1.3 * u); g.quadraticCurveTo(-1 * u, hy - .7 * u, -2.45 * u, hy + .1 * u); } g.closePath(); } fs(L.hc); }
    if (L.hat === 'beanie' || L.hat === 'santa') { g.beginPath(); g.moveTo(-2.4 * u, hy - 1.1 * u); if (L.hat === 'santa') { g.quadraticCurveTo(-1.6 * u, hy - 4.2 * u, 1.8 * u, hy - 3.9 * u); g.lineTo(3 * u, hy - 2 * u); g.lineTo(2.2 * u, hy - 1.5 * u); } else g.quadraticCurveTo(0, hy - 5 * u, 2.4 * u, hy - 1.1 * u); g.closePath(); fs(L.hac); rr(g, -2.6 * u, hy - 1.7 * u, 5.2 * u, 1.05 * u, .5 * u); fs(L.hat === 'santa' ? '#fff' : mix(L.hac, '#ffffff', .35)); g.beginPath(); g.arc(L.hat === 'santa' ? 3 * u : 0, hy - (L.hat === 'santa' ? 1.7 : 3.4) * u, .68 * u, 0, TAU); fs('#fff'); }
    if (L.hat === 'cap') { g.beginPath(); g.moveTo(-2.4 * u, hy - .9 * u); g.quadraticCurveTo(-2.2 * u, hy - 3.2 * u, 0, hy - 3.1 * u); g.quadraticCurveTo(2.2 * u, hy - 3.2 * u, 2.4 * u, hy - .9 * u); g.closePath(); fs(L.hac); rr(g, -2.7 * u, hy - 1.3 * u, 5.4 * u, .75 * u, .35 * u); fs(L.hac); }
    if (L.hat === 'ear') { g.lineWidth = ln * 2; g.beginPath(); g.arc(0, hy - .2 * u, 2.7 * u, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.lineWidth = ln; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 2.5 * u, hy + .2 * u, .95 * u, 0, TAU); fs(L.hac); } }
    /* 얼굴 */
    const ey = hy + .15 * u, bl = Math.sin(t * 1.3 + x * 7) > .985; for (const q of [-1, 1]) { if (p > .985 && o.joy || bl) { g.beginPath(); g.arc(q * .95 * u, ey + .1 * u, .38 * u, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else dot(g, q * .95 * u, ey, .3 * u, INK); g.fillStyle = sad ? '#f0563c' : '#ff9d86'; g.globalAlpha = .55; g.beginPath(); g.ellipse(q * 1.5 * u, ey + .75 * u, .45 * u, .28 * u, 0, 0, TAU); g.fill(); g.globalAlpha = 1; if (sad) { g.beginPath(); g.moveTo(q * 1.5 * u, ey - .95 * u); g.lineTo(q * .5 * u, ey - .5 * u); g.stroke(); } }
    g.beginPath(); if (o.joy) { g.arc(0, ey + .85 * u, .6 * u, 0, Math.PI); g.closePath(); g.fillStyle = '#9c2b24'; g.fill(); g.stroke(); } else if (sad) { g.arc(0, ey + 1.6 * u, .55 * u, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } else if (meh) { g.moveTo(-.45 * u, ey + 1.15 * u); g.lineTo(.45 * u, ey + 1.15 * u); g.stroke(); } else { g.arc(0, ey + .75 * u, .55 * u, .25, Math.PI - .25); g.stroke(); }
    if (L.cat) { g.beginPath(); for (const q of [-1, 1]) for (const a of [-.2, .25]) { g.moveTo(q * 1.4 * u, ey + (.8 + a) * u); g.lineTo(q * 2.9 * u, ey + (.7 + a * 2) * u); } g.stroke(); }
    if (L.glass) { g.beginPath(); for (const q of [-1, 1]) { g.moveTo(q * .95 * u + .75 * u, ey); g.arc(q * .95 * u, ey, .75 * u, 0, TAU); } g.moveTo(-.2 * u, ey); g.lineTo(.2 * u, ey); g.stroke(); }
    if (L.scarf) { rr(g, -2.1 * u, -4.35 * u, 4.2 * u, 1.35 * u, .65 * u); fs(L.scarf); rr(g, .5 * u, -3.5 * u, 1.2 * u, 2.4 * u, .3 * u); fs(L.scarf); }
    if (o.bag) A.bag(g, 0, -.4 * u, 3.6 * u, o.bag);
    g.restore();
  };

  /* ---------- 봉투, 말풍선 ---------- */
  A.bag = function (g, cx, by, w, list) {
    const h = w * 1.05, n = list.length; for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - .5 : 0; A.fish(g, cx + q * w * .62, by - h + (i % 2 ? w * .02 : -w * .08), w * .6, list[i].d, { rot: Math.PI / 2 + q * .5 }); }
    g.beginPath(); g.moveTo(cx - w * .5, by - h * .86); for (let i = 0; i <= 8; i++) g.lineTo(cx - w * .5 + w * i / 8, by - h * (i % 2 ? .93 : .85)); g.lineTo(cx + w * .43, by); g.lineTo(cx - w * .43, by); g.closePath(); g.fillStyle = '#fbf3dc'; g.fill(); g.save(); g.clip(); g.fillStyle = '#f0642d'; for (let i = 0; i < 4; i++) g.fillRect(cx - w * .4 + i * w * .235, by - h, w * .085, h); g.restore(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w * .035); g.lineJoin = 'round'; g.stroke();
  };
  /* 말풍선 높이: 자리가 좁으면 줄 간격을 줄입니다 */
  A.bubbleH = (w, o, quip, low) => 12 + (o.crisp ? (low ? 18 : 23) : 0) + (w > 175 || !o.r || !o.c ? 1 : 2) * (low ? 21 : 27) + (quip ? 19 : 0) + 15;
  A.bubble = function (g, cx, top, w, o, p, ready, quip, low) {
    const rows = [['r', o.r], ['c', o.c]].filter(r => r[1]), wide = w > 175 && rows.length > 1, rh = low ? 21 : 27, h = A.bubbleH(w, o, quip, low), x = cx - w / 2;
    g.lineJoin = 'round'; const shape = () => { rr(g, x, top, w, h, 13); g.moveTo(cx - 9, top + h - 1); g.lineTo(cx, top + h + 11); g.lineTo(cx + 9, top + h - 1); };
    shape(); g.strokeStyle = ready ? '#16a34a' : INK; g.lineWidth = ready ? 9 : 5; g.stroke(); shape(); g.fillStyle = '#fffdf4'; g.fill(); let y = top + 9;
    if (o.crisp) { const q = low ? 16 : 20; box(g, cx - 35, y - (low ? 2 : 0), 70, q, 10, '#a85a1f'); A.text(g, '바삭하게!', cx, y + q / 2 + (low ? -1 : 1), low ? 13 : 14, '#fff'); y += low ? 18 : 23; }
    rows.forEach((r, i) => { const rx = wide ? x + w * (i ? .73 : .27) : cx, ry = y + (wide ? 0 : i * rh) + rh / 2; A.fish(g, rx - 24, ry, low ? 31 : 36, o.crisp ? .8 : .52, { k: r[0] }); A.text(g, (r[0] === 'r' ? '팥' : '슈') + ' ' + r[1], rx - 1, ry + 1, low ? 18 : 19, r[0] === 'r' ? '#8a1f26' : '#9a6a00', 'left'); });
    y += (wide ? 1 : rows.length) * rh; if (quip) { A.text(g, quip, cx, y + 8, 14, '#6b4a38', 'center', { max: w - 16 }); y += 19; }
    const bw = w - 24; box(g, cx - bw / 2, y + 2, bw, 7, 4, '#e8dcc4'); g.save(); rr(g, cx - bw / 2, y + 2, bw, 7, 4); g.clip(); g.fillStyle = p > .6 ? '#37a862' : p > .3 ? '#f59a1b' : '#e02b1d'; g.fillRect(cx - bw / 2, y + 2, bw * clamp(p, 0, 1), 7); g.restore();
    return h;
  };

  /* ---------- 배경: 포장마차 안에서 내다본 골목 ---------- */
  const SKY = { day: ['#8fcdea', '#fdeccb', '#dba585', '#c4826a', 0], dusk: ['#46598f', '#f79a5c', '#5d4a5f', '#473a52', .5], snow: ['#2b4163', '#8fa9c4', '#3d506d', '#2c3c57', .7], night: ['#141d3b', '#3b4a7a', '#26305a', '#1a2246', .8], eve: ['#101a38', '#3f4a86', '#232c57', '#171f42', .95] };
  A.street = function (g, L, sky) {
    const [c0, c1, b1, b2, lit] = SKY[sky], w = L.w, y0 = L.hud, y1 = L.counter, h = y1 - y0, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, w, y1);
    if (sky === 'day') dot(g, w * .8, y0 + h * .3, 24, '#fff4c2'); else if (sky !== 'snow') { dot(g, w * .82, y0 + h * .28, 17, '#fff3c9'); for (let i = 0; i < 30; i++) dot(g, rnd(i) * w, y0 + rnd(i + 50) * h * .45, .8 + rnd(i + 9), 'rgba(255,255,255,.7)'); }
    const bw = clamp(w / 8, 62, 140), white = sky === 'snow' || sky === 'eve';
    for (let i = -1; i < w / bw + 1; i++) { const bh = h * (.42 + rnd(i + 3) * .32), x = i * bw + rnd(i) * 12, y = y1 - bh; g.fillStyle = i % 2 ? b1 : b2; g.fillRect(x, y, bw - 5, bh); if (white) { g.fillStyle = '#eef4fb'; rr(g, x - 3, y - 6, bw + 1, 10, 5); g.fill(); } for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { const on = rnd(i * 31 + r * 7 + q) < lit; g.fillStyle = on ? '#ffd77a' : sky === 'day' ? 'rgba(255,250,235,.62)' : 'rgba(255,255,255,.13)'; g.fillRect(x + bw * (.15 + q * .27), y + 14 + r * 24, bw * .16, 13); } }
    const sg = [['미용실', '#d94f70'], ['분식', '#e07b1f'], ['세탁소', '#2f7f86'], ['치킨', '#c0392b']]; for (let i = 0; i < Math.min(4, Math.floor(w / 190) + 1); i++) { const x = w * (i + .5) / Math.min(4, Math.floor(w / 190) + 1) - 38 + rnd(i) * 30, y = y1 - h * .36; box(g, x, y, 76, 26, 4, sg[i][1], 2.5); A.text(g, sg[i][0], x + 38, y + 14, 17, '#fff'); }
    g.fillStyle = white ? '#e8f0f8' : sky === 'day' ? '#d9cdbd' : '#55506e'; g.fillRect(0, y1 - h * .13, w, h * .13); if (white) { g.fillStyle = '#fff'; for (let i = 0; i < w / 60 + 1; i++) { g.beginPath(); g.ellipse(i * 60, y1 - h * .13, 44, 9, 0, 0, TAU); g.fill(); } }
    if (sky === 'eve') { const x = w * (w > 700 ? .5 : .52), b = y1 - h * .08, q = h * .72; g.lineWidth = 3; g.strokeStyle = INK; for (let i = 2; i >= 0; i--) { const tw = q * (.2 + i * .085), ty = b - q * (.86 - i * .23); g.beginPath(); g.moveTo(x, ty); g.lineTo(x - tw, ty + q * .36); g.lineTo(x + tw, ty + q * .36); g.closePath(); g.fillStyle = i % 2 ? '#1f7a4c' : '#26935b'; g.fill(); g.stroke(); } for (let i = 0; i < 13; i++) { const f = .12 + i / 15; dot(g, x + (rnd(i + 2) - .5) * q * .5 * f, b - q * .86 + f * q * .76, 3.6, ['#ffd426', '#ff5a4a', '#7fd4ff'][i % 3]); } A.star(g, x, b - q * .88, 13, '#ffd426', 2.5); }
  };
  A.star = function (g, x, y, r, c, lw) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; if (lw) { g.lineWidth = lw * 2; g.strokeStyle = INK; g.stroke(); } g.fillStyle = c; g.fill(); };
  A.stall = function (g, L, price) {
    const { w, h, counter: y1, hud } = L;
    /* 천막 */
    const n = Math.max(7, Math.round(w / 58)) | 1, sw = w / n, th = L.awn; g.lineWidth = 3; g.strokeStyle = INK;
    for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * sw, 0); g.lineTo(i * sw, hud + th - 9); g.quadraticCurveTo(i * sw + sw / 2, hud + th + 12, (i + 1) * sw, hud + th - 9); g.lineTo((i + 1) * sw, 0); g.closePath(); g.fillStyle = i % 2 ? '#fff3d6' : '#f0642d'; g.fill(); g.stroke(); }
    if (L.land) for (const x of [0, w - 14]) box(g, x, hud, 14, y1 - hud, 0, '#b8c2c6', 3);
    /* 조리대 */
    const gr = g.createLinearGradient(0, y1, 0, h); gr.addColorStop(0, '#d5dde0'); gr.addColorStop(1, '#9caab0'); g.fillStyle = gr; g.fillRect(0, y1, w, h - y1); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) g.fillRect(0, y1 + 30 + i * (h - y1) / 5, w, 2);
    box(g, -6, y1 - 7, w + 12, 20, 0, '#c98544', 3); g.fillStyle = '#e2a765'; g.fillRect(0, y1 - 4, w, 5);
    /* 화구 */
    const q = L.grill; box(g, q.x, q.y, q.w, q.h, 16, '#2a2728', 4, '#161313'); g.fillStyle = '#3c3839'; rr(g, q.x + 7, q.y + 6, q.w - 14, 5, 3); g.fill();
    if (L.board) { const b = L.board; box(g, b.x, b.y, b.w, b.h, 8, '#2f5a4c', 5, '#7a4a26'); A.text(g, '차림표', b.x + b.w / 2, b.y + 20, 18, '#ffe9a8'); A.text(g, '팥  1,000원', b.x + b.w / 2, b.y + 46, 18, '#fff'); if (price > 1) A.text(g, '슈크림  1,200원', b.x + b.w / 2, b.y + 70, 18, '#fff', 'center', { max: b.w - 16 }); }
  };
  A.flame = function (g, L, t, on) { const q = L.grill, n = Math.floor(q.w / 26); for (let i = 0; i < n; i++) { const x = q.x + 18 + i * (q.w - 36) / (n - 1), a = on ? 5 + Math.sin(t * 17 + i * 2) * 2 : 3; g.fillStyle = '#3aa0ff'; g.beginPath(); g.moveTo(x - 5, q.y + q.h - 5); g.quadraticCurveTo(x, q.y + q.h - 9 - a * 1.6, x + 5, q.y + q.h - 5); g.fill(); } };

  /* ---------- 진열대, 앙금 통 ---------- */
  const NAME = { r: '팥', c: '슈크림', R: '바삭 팥', C: '바삭 슈' };
  A.bin = function (g, c, k, n, low) {
    const { x, y, w, h } = c, lh = 23; box(g, x, y, w, h, 9, '#b57438', 3); box(g, x + 5, y + 5, w - 10, h - lh - 6, 6, '#7b4a22');
    const fw = Math.min(w * .5, (h - lh) * .8), iw = w - 14 - fw; g.save(); rr(g, x + 5, y + 5, w - 10, h - lh - 6, 6); g.clip(); for (let i = 0; i < n; i++) { const col = i % 3, row = Math.floor(i / 3); A.fish(g, x + 7 + fw / 2 + col * iw / 2, y + h - lh - 10 - fw * .24 - row * (h - lh) * .2, fw, k === k.toUpperCase() ? .82 : .54, { k }); } g.restore();
    A.text(g, NAME[k] + ' ' + n, x + w / 2, y + h - lh / 2 - 1, 17, n ? '#fff6dd' : '#ecc99a', 'center', { max: w - 8 }); if (low) { rr(g, x + 1, y + 1, w - 2, h - 2, 9); g.lineWidth = 4; g.strokeStyle = '#ffd426'; g.stroke(); }
  };
  A.pot = function (g, c, k, sel, t) {
    const { x, y, w, h } = c, r = k === 'r'; box(g, x, y, w, h, 14, sel ? '#fff3c4' : '#eef1f1', sel ? 5 : 3, sel ? '#f0642d' : INK);
    const side = w > h * 1.5, pw = side ? Math.min(h * .95, w * .44) : Math.min(w * .7, h * .75), px = side ? x + 12 + pw / 2 : x + w / 2, py = side ? y + h / 2 : y + h * .4, ph = pw * .56; g.lineWidth = 3; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(px - pw * .45, py - ph * .25); g.lineTo(px - pw * .36, py + ph * .55); g.lineTo(px + pw * .36, py + ph * .55); g.lineTo(px + pw * .45, py - ph * .25); g.closePath(); g.fillStyle = '#a9b4b9'; g.fill(); g.stroke(); g.beginPath(); g.ellipse(px, py - ph * .25, pw * .47, ph * .3, 0, 0, TAU); g.fillStyle = r ? '#6d1f24' : '#ffd84a'; g.fill(); g.stroke(); g.fillStyle = r ? '#8f363b' : '#fff0a8'; g.beginPath(); g.ellipse(px - pw * .1, py - ph * .32, pw * .22, ph * .11, -.1, 0, TAU); g.fill();
    g.lineWidth = 5; g.beginPath(); g.moveTo(px + pw * .1, py - ph * .3); g.lineTo(px + pw * .36, py - ph * .95); g.stroke();
    const tx = side ? x + 14 + pw + (w - pw - 20) / 2 : x + w / 2; A.text(g, r ? '팥' : '슈크림', tx, side ? y + h / 2 - (sel ? 9 : 0) : y + h * .77, 21, INK, 'center', { max: side ? w - pw - 22 : w - 10 }); if (sel) A.text(g, '넣는 중', tx, side ? y + h / 2 + 13 : y + h * .77 + 20, 14, '#c2410c');
  };

  /* ---------- 배치 ---------- */
  A.layout = function (w, h, core) {
    stamps = new Map();
    const n = core.molds.length, slots = core.s.slots, keys = core.binKeys(), land = w > h * 1.05 && w >= 640, tiny = land && h < 480, L = { w, h, land, tiny }, cols = n / 2, grid = (q, pad, gap, bot) => { const cw = (q.w - pad * 2 - gap * (cols - 1)) / cols, ch = (q.h - pad * 2 - bot - gap) / 2; return Array.from({ length: n }, (_, i) => ({ x: q.x + pad + (i % cols) * (cw + gap), y: q.y + pad + Math.floor(i / cols) * (ch + gap), w: cw, h: ch })); };
    let cx0 = 0, cw = w;
    if (land) {
      L.hud = tiny ? 46 : 66; L.awn = tiny ? 14 : 26; L.counter = Math.round(L.hud + (h - L.hud) * (tiny ? .44 : .43)); const W = Math.min(w - 32, 1240), x = (w - W) / 2, y = L.counter + (tiny ? 18 : 28), H = h - y - (tiny ? 8 : 20), a = W * .27, c = W * .19, gp = 18;
      L.grill = { x: x + a + gp, y, w: W - a - c - gp * 2, h: H }; L.molds = grid(L.grill, 13, 9, 9);
      const bh = H * .5, rows = keys.length > 2 ? 2 : 1, bw = (a - 10 * (keys.length > 2 ? 1 : keys.length - 1)) / (keys.length > 2 ? 2 : keys.length); L.bins = keys.map((k, i) => ({ k, x: x + (keys.length > 2 ? i % 2 : i) * (bw + 10), y: y + (keys.length > 2 ? Math.floor(i / 2) : 0) * ((bh - 8) / rows + 8), w: bw, h: rows > 1 ? (bh - 8) / 2 : bh })); L.bag = { x, y: y + bh + 10, w: a, h: H - bh - 10 };
      const rx = x + W - c, ph = (H - 10) / 2; L.pots = core.s.cream ? [{ k: 'r', x: rx, y, w: c, h: ph }, { k: 'c', x: rx, y: y + ph + 10, w: c, h: ph }] : [{ k: 'r', x: rx, y, w: c, h: ph }]; if (!core.s.cream) L.coach = { x: rx, y: y + ph + 10, w: c, h: ph };
      cx0 = x; cw = W; if (w > 1000 && !tiny) { L.board = { x: x, y: L.hud + 52, w: 156, h: 90 }; cx0 = x + 176; cw = W - 176; }
    } else {
      L.hud = 88; L.awn = 20; const free = h - L.hud, low = h < 720, tool = clamp(free * .105, low ? 52 : 60, 84), bin = clamp(free * .145, low ? 74 : 84, 124), gr = clamp(free * (low ? .345 : .4), 184, 400), p = 10, bot = 10; L.counter = Math.round(h - bot - tool - 8 - gr - 8 - bin - 18);
      const by = L.counter + 18, bagw = clamp(w * .24, 80, 130), bw = (w - p * 2 - bagw - 8 * keys.length) / keys.length; L.bins = keys.map((k, i) => ({ k, x: p + i * (bw + 8), y: by, w: bw, h: bin })); L.bag = { x: w - p - bagw, y: by, w: bagw, h: bin };
      L.grill = { x: p, y: by + bin + 8, w: w - p * 2, h: gr }; L.molds = grid(L.grill, 9, 6, 7); const ty = h - bot - tool, half = (w - p * 2 - 8) / 2; L.pots = core.s.cream ? [{ k: 'r', x: p, y: ty, w: half, h: tool }, { k: 'c', x: p + half + 8, y: ty, w: half, h: tool }] : [{ k: 'r', x: p, y: ty, w: half * .72, h: tool }]; if (!core.s.cream) L.coach = { x: p + half * .72 + 8, y: ty, w: w - p * 2 - half * .72 - 8, h: tool };
    }
    const sh = L.counter - L.hud - L.awn, sw = cw / slots; L.ps = Math.min(sh * (sh < 200 ? .5 : land ? .62 : .56), sw * 1.12, 230); L.cust = Array.from({ length: slots }, (_, j) => ({ x: cx0 + sw * j, y: L.hud + L.awn, w: sw, h: sh, cx: cx0 + sw * (j + .5) })); L.side = sh < 150 && sw > 170; L.low = !land && sh < 190; return L;
  };
})();
