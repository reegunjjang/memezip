/* 화면 배치와 그리기 */
'use strict';
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const V = { W: 0, H: 0, d: 1, L: null, back: null, front: null, floats: [], parts: [], fly: [], shake: 0, press: {}, popT: 0, handShake: 0, touch: matchMedia('(pointer:coarse)').matches, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };

function layout(W, H, nBins) {
  const top = Math.min(H * 0.13, 62) + V.safe, L = { W, H, top, wide: W > H * 1.05 && W > 620 }, A = H - top;
  if (!L.wide) {
    const cw = Math.min(W, 560), x0 = (W - cw) / 2;
    L.yC = top + A * 0.345; L.x0 = x0; L.cw = cw;
    const ih = A * 0.115; L.ice = { x: x0 + 10, y: L.yC + 14, w: cw - 20, h: ih };
    L.slots = [0, 1, 2].map(i => ({ x: L.ice.x + 6 + (L.ice.w - 12) / 3 * i, y: L.ice.y + 4, w: (L.ice.w - 12) / 3, h: ih - 8 }));
    const py = L.ice.y + ih + 8, bh = A * (nBins > 4 ? 0.19 : 0.135), hb = A * 0.085; L.binY = H - bh - 12; const handY = L.binY - hb - 2, ph = handY - py;
    L.pan = { x: W / 2, y: py + ph * 0.56, rx: Math.min(cw * 0.285, ph * 0.72), ry: Math.min(ph * 0.255, cw * 0.17) };
    L.gauge = { x: W / 2 - cw * 0.29, y: py + 16, w: cw * 0.58, h: Math.max(13, ph * 0.09) };
    L.panBox = { x: W / 2 - cw * 0.33, y: py + ph * 0.12, w: cw * 0.66, h: ph * 0.84 };
    L.thermo = { x: x0 + 6, y: py + 2, w: 34, h: ph - 8 };
    const f = Math.min(74, cw * 0.18, ph * 0.5); L.fire = { x: x0 + cw - f - 8, y: py + ph * 0.6 - f / 2, w: f, h: f };
    L.hand = { x: x0 + 10, y: handY, w: cw - 20, h: hb };
    L.binBox = { x: x0 + 10, y: L.binY, w: cw - 20, h: bh };
    L.seatW = cw / 3; L.seatX = [0, 1, 2].map(i => x0 + cw * (i + 0.5) / 3);
  } else {
    const cw = Math.min(W - 28, 1240), x0 = (W - cw) / 2; L.x0 = x0; L.cw = cw;
    L.yC = top + A * 0.445; const y0 = L.yC + 18, h = H - y0 - 14, g = 18, w1 = cw * 0.35, w2 = cw * 0.37, w3 = cw - w1 - w2 - g * 2;
    const hb = h * 0.27; L.hand = { x: x0, y: y0, w: w1, h: hb }; L.binBox = { x: x0, y: y0 + hb + 6, w: w1, h: h - hb - 6 };
    const px = x0 + w1 + g; L.thermo = { x: px + 2, y: y0, w: 38, h };
    const pcx = px + w2 / 2 + 4; L.pan = { x: pcx, y: y0 + h * 0.57, rx: Math.min(w2 * 0.31, h * 0.62), ry: Math.min(h * 0.25, w2 * 0.17) };
    L.gauge = { x: pcx - w2 * 0.3, y: y0 + 20, w: w2 * 0.6, h: Math.max(13, Math.min(22, h * 0.07)) };
    L.panBox = { x: pcx - w2 * 0.34, y: y0 + h * 0.18, w: w2 * 0.68, h: h * 0.8 };
    const f = Math.min(88, w2 * 0.17, h * 0.4); L.fire = { x: px + w2 - f, y: y0 + h * 0.58 - f / 2, w: f, h: f };
    L.ice = { x: px + w2 + g, y: y0, w: w3, h };
    L.slots = [0, 1, 2].map(i => ({ x: L.ice.x + 6, y: y0 + 6 + (h - 12) / 3 * i, w: w3 - 12, h: (h - 12) / 3 }));
    L.seatW = Math.min(cw / 3, 330); L.seatX = [0, 1, 2].map(i => W / 2 + (i - 1) * L.seatW);
  }
  const b = L.binBox, cols = nBins > 4 || (L.wide && nBins > 3) ? Math.ceil(nBins / 2) : nBins, rows = Math.ceil(nBins / cols), gp = 8;
  L.bins = []; for (let i = 0; i < nBins; i++) { const c = i % cols, r = Math.floor(i / cols), w = (b.w - gp * (cols - 1)) / cols, h = (b.h - gp * (rows - 1)) / rows; L.bins.push({ x: b.x + c * (w + gp), y: b.y + r * (h + gp), w, h }); }
  L.handR = Math.min(L.hand.h * 0.36, L.hand.w / skewerLenU(5)); L.panR = Math.min(L.pan.rx * 1.86 / skewerLenU(5), L.pan.ry * 0.62); L.iceR = Math.min(L.slots[0].h * 0.31, L.slots[0].w / skewerLenU(5) * 0.97);
  const sh = L.yC - top; L.head = Math.min(sh * 0.158, L.seatW * 0.27); L.headY = L.yC - L.head * 2.05;
  return L;
}
const skewerLenU = n => n * PITCH + 2.3;

function resize(nBins) {
  const W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  V.safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--st')) || 0;
  V.W = W; V.H = H; V.d = d; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.__d = d; V.bins = nBins || V.bins || 2; V.L = layout(W, H, V.bins); V.back = null;
}
function layer(fn) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(V.d, V.d); g.__d = V.d; fn(g); return c; }
function caches(theme) {
  if (V.back && V.theme === theme) return; V.theme = theme; const L = V.L;
  V.back = layer(c => street(c, V.W, L.top * 0.6, L.yC, theme));
  V.front = layer(c => { table(c, V.W, L.yC, V.H); troughBox(c, L.ice); rr(c, L.hand.x, L.hand.y + L.hand.h * 0.1, L.hand.w, L.hand.h * 0.84, 14); c.fillStyle = 'rgba(255,253,244,.55)'; c.fill(); awning(c, V.W, L.top - 14, 18); });
}

function pill(c, x, y, txt, bg, fg, s, o) {
  o = o || {}; c.font = s + 'px ' + (o.body ? FB : FD); const w = c.measureText(txt).width + s * 1.3, h = s * 1.75; x = clamp(x, w / 2 + 6, V.W - w / 2 - 6);
  if (o.arrow) { c.beginPath(); const ax = o.ax == null ? x : o.ax; c.moveTo(ax - 7, y + (o.arrow > 0 ? h / 2 - 1 : -h / 2 + 1)); c.lineTo(ax + 7, y + (o.arrow > 0 ? h / 2 - 1 : -h / 2 + 1)); c.lineTo(ax, y + (o.arrow > 0 ? h / 2 + 8 : -h / 2 - 8)); c.closePath(); c.fillStyle = bg; c.fill(); }
  rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = bg; c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + s * 0.06);
}
function floatText(x, y, txt, col, s, dur) { V.floats.push({ x, y, txt, col, s: s || 20, t: 0, dur: dur || 1.1 }); }
function shards(x, y, n, cols, pw) { if (V.calm) n = Math.min(n, 4); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (60 + Math.random() * 170) * (pw || 1); V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 2 + Math.random() * 5, a: Math.random() * 6, col: cols[i % cols.length], t: 0, dur: 0.5 + Math.random() * 0.4 }); } }

function bubble(c, g, x, L, k, hk) {
  const all = g.orders.map((q, i) => i), left = all.filter(i => !g.done[i]), rows = (g.orders.length > 3 ? left.slice(0, 3) : all);
  const w = Math.min(L.seatW - 8, L.wide ? 240 : 190), nMax = Math.max(...rows.map(i => g.orders[i].length), 3), extra = g.orders.length > 3 && left.length > 3 ? 14 : 0, bot = L.headY - L.head * 1.42;
  const r = clamp((bot - L.top - 28 - extra) / Math.max(1, rows.length) / 2.3, 6, Math.min((w - 12) / skewerLenU(nMax), 17)), rh = r * 2.3, h = rows.length * rh + 20 + extra;
  const y = Math.max(L.top + 8, bot - h), a = g.state === 'in' ? clamp(g.st / 0.45, 0, 1) : g.state === 'out' ? clamp(1 - g.st * 4, 0, 1) : 1;
  if (a <= 0) return; c.save(); c.globalAlpha = a;
  c.shadowColor = 'rgba(60,10,25,.28)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.fillStyle = '#fffdf7'; c.beginPath(); c.moveTo(x - 8, y + h - 2); c.lineTo(x, y + h + 9); c.lineTo(x + 8, y + h - 2); c.fill(); rr(c, x - w / 2, y, w, h, 13); c.fill(); c.shadowColor = 'transparent';
  rows.forEach((i, row) => {
    const q = g.orders[i], cy = y + 6 + rh * (row + 0.5), key = q.join(''), fin = g.done[i];
    const hot = !fin && hk && key.startsWith(hk) && !g.busy[i];
    if (hot) { rr(c, x - w / 2 + 4, cy - rh / 2 + 1, w - 8, rh - 2, 9); c.fillStyle = '#ffe89a'; c.fill(); }
    skewer(c, x, cy, r, q, null, { alpha: fin ? 0.25 : g.busy[i] ? 0.5 : 1 });
    const fx = n => x - skewerLenU(q.length) * r / 2 + (1.55 + PITCH * (n + 0.5)) * r;
    if (hot && hk.length < q.length) { const nx = fx(hk.length); c.beginPath(); c.moveTo(nx - 4, cy + rh / 2 + 1); c.lineTo(nx + 4, cy + rh / 2 + 1); c.lineTo(nx, cy + rh / 2 - 5); c.fillStyle = '#d3213d'; c.fill(); }
    if (fin) { c.strokeStyle = '#2f7d42'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 7, cy); c.lineTo(x - 1, cy + 6); c.lineTo(x + 9, cy - 7); c.stroke(); }
    else if (g.busy[i]) { c.font = Math.max(10, r * 0.95) + 'px ' + FD; const m = c.measureText('조리 중').width + 10; rr(c, x - m / 2, cy - r * 0.8, m, r * 1.6, 6); c.fillStyle = 'rgba(74,13,28,.82)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('조리 중', x, cy + 1); }
  });
  if (extra) { c.font = '11px ' + FB; c.fillStyle = '#7a4a52'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('그리고 ' + (left.length - 3) + '개 더', x, y + 6 + rows.length * rh + 6); }
  const p = clamp(g.pat / g.max, 0, 1), bw = w - 18; rr(c, x - bw / 2, y + h - 11, bw, 6, 3); c.fillStyle = '#ecdcc8'; c.fill(); if (p > 0.02) { rr(c, x - bw / 2, y + h - 11, bw * p, 6, 3); c.fillStyle = p > 0.5 ? '#4aa35c' : p > 0.25 ? '#f0a025' : '#e0263f'; c.fill(); }
  c.restore();
}

function gauge(c, k, L, t) {
  const b = L.gauge, p = k.pan, live = p && p.state === 'dip', fit = p ? p.fit : heatFit(k.T), h = k.halves(fit), X = v => b.x + clamp(v / TH_MAX, 0, 1) * b.w;
  c.save(); if (!p) c.globalAlpha = 0.72;
  rr(c, b.x - 4, b.y - 4, b.w + 8, b.h + 8, b.h); c.fillStyle = '#fffaf0'; c.fill();
  rr(c, b.x, b.y, b.w, b.h, b.h / 2); c.save(); c.clip();
  c.fillStyle = '#9ed3e6'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#d98b2b'; c.fillRect(X(CENTER), b.y, b.w, b.h);
  if (h.g) { c.fillStyle = '#ffe07a'; c.fillRect(X(CENTER - h.g), b.y, X(CENTER + h.g) - X(CENTER - h.g), b.h); c.fillStyle = '#3fae5a'; c.fillRect(X(CENTER - h.p), b.y, X(CENTER + h.p) - X(CENTER - h.p), b.h); }
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(b.x, b.y, b.w, b.h * 0.35); c.restore();
  const s = Math.min(13, b.h * 0.8); c.font = s + 'px ' + FD; c.textBaseline = 'middle'; c.fillStyle = '#1d5269'; c.textAlign = 'left'; c.fillText('줄줄', b.x + 9, b.y + b.h / 2 + 1); c.fillStyle = '#5a2b05'; c.textAlign = 'right'; c.fillText('덩어리', b.x + b.w - 9, b.y + b.h / 2 + 1);
  if (p) {
    const x = X(p.th), inn = h.g && Math.abs(p.th - CENTER) <= h.p, z = inn && live ? 1.25 + Math.sin(t * 24) * 0.08 : 1; c.save(); c.translate(x, b.y + b.h / 2); c.scale(z, z);
    c.shadowColor = 'rgba(60,10,25,.4)'; c.shadowBlur = 5; rr(c, -5, -b.h * 0.85, 10, b.h * 1.7, 5); c.fillStyle = inn ? '#1f7a38' : '#4a0d1c'; c.fill(); c.shadowColor = 'transparent'; rr(c, -2, -b.h * 0.6, 4, b.h * 1.2, 2); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
  c.restore();
}

function drawGame(k, t, hint) {
  const c = cx, L = V.L, sx = V.shake > 0 && !V.calm ? (Math.random() - 0.5) * V.shake * 14 : 0;
  caches(k.endless ? ['day', 'dusk', 'night', 'snow'][(k.day - 1) % 4] : k.cfg.sky);
  c.setTransform(V.d, 0, 0, V.d, sx * V.d, 0); c.drawImage(V.back, 0, 0, V.W, V.H);
  /* 진행 중인 주문 표시 */
  k.seats.forEach(g => { if (g) g.busy = g.orders.map(() => false); }); const open = k.openOrders(), free = k.freeOrders(); open.forEach(o => { if (!free.some(f => f.g === o.g && f.k === o.k)) o.g.busy[o.k] = true; });
  if (k.cfg.sky === 'snow' && !k.endless || (k.ev && k.ev.type === 'wind')) { const w = k.ev && k.ev.type === 'wind' ? 3.2 : 1; c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 46; i++) { const r = seeded(i); const px = ((r() * V.W + t * (18 + r() * 40) * w * 1.8) % (V.W + 20)) - 10, py = L.top + ((r() * 300 + t * (30 + r() * 30)) % (L.yC - L.top)); el(c, px, py, 1.3 + r() * 2); c.fill(); } }
  c.save(); c.beginPath(); c.rect(-20, 0, V.W + 40, L.yC - 12); c.clip();
  k.seats.forEach((g, i) => {
    if (!g) return; let x = L.seatX[i], y = L.headY, side = i === 0 ? -1 : 1;
    if (g.state === 'in') { const e = 1 - Math.pow(1 - clamp(g.st / 0.45, 0, 1), 3); y += (1 - e) * L.head * 4; }
    if (g.state === 'out') { const e = clamp((g.st - 0.55) / 0.6, 0, 1); x += side * e * e * L.seatW * 0.7; y += e * L.head * 3.4; }
    const p = g.pat / g.max, face = g.faceT > 0 ? g.face : g.state === 'out' ? (g.happy ? 'good' : 'mad') : p < 0.25 ? 'mad' : p < 0.5 ? 'wary' : null;
    y += Math.sin(t * 2.1 + i * 2) * 1.6 + (p < 0.25 && g.state === 'wait' && !V.calm ? Math.sin(t * 30) * 1.3 : 0) - (g.faceT > 0 && g.face === 'perfect' ? Math.abs(Math.sin(g.faceT * 9)) * L.head * 0.2 : 0);
    person(c, g.type, x, y, L.head * (g.boss ? 1.08 : 1), face, t, false);
  });
  c.restore();
  c.drawImage(V.front, 0, 0, V.W, V.H);
  const hk = k.hand.join(''); k.seats.forEach((g, i) => { if (g) bubble(c, g, L.seatX[i], L, k, hk); });
  /* 얼음물 */
  const p0 = k.pan;
  iceCubes(c, L.ice, t);
  L.slots.forEach((b, i) => {
    const s = k.ice[i], X = b.x + b.w / 2, Y = b.y + b.h / 2;
    if (!s) { if (k.pan && k.pan.state === 'lift') { rr(c, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 10); c.setLineDash([6, 5]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,' + (0.65 + 0.35 * Math.sin(t * 9)) + ')'; c.stroke(); c.setLineDash([]); } return; }
    const e = clamp(s.t / 0.16, 0, 1), x = lerp(L.pan.x, X, e), y = lerp(L.pan.y, Y, e) + (s.ready ? Math.sin(t * 4 + i) * 1.5 : 0), r = lerp(L.panR, L.iceR, e);
    if (s.ready) { const m = open.some(o => o.key === s.key); rr(c, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 11); c.fillStyle = m ? 'rgba(255,241,176,' + (0.72 + 0.2 * Math.sin(t * 6)) + ')' : 'rgba(255,255,255,.6)'; c.fill(); }
    skewer(c, x, y, r, s.fruits, COAT_OF[s.grade], { alpha: s.soggy ? 0.75 : 1 });
    if (!s.ready) { const w = b.w * 0.62; rr(c, X - w / 2, b.y + b.h - 11, w, 5, 3); c.fillStyle = 'rgba(20,70,95,.45)'; c.fill(); rr(c, X - w / 2, b.y + b.h - 11, w * clamp(s.t / k.coolTime, 0.05, 1), 5, 3); c.fillStyle = '#fff'; c.fill(); }
    else if (!open.some(o => o.key === s.key)) pill(c, X, b.y + b.h - 9, '떨이 500원', '#4a0d1c', '#fff', 11);
  });
  if (!k.ice.some(Boolean) && !(p0 && p0.state === 'lift')) pill(c, L.ice.x + L.ice.w / 2, L.ice.y + L.ice.h / 2, '얼음물', 'rgba(255,255,255,.82)', '#1c5f7d', Math.min(17, L.ice.h * 0.24));
  /* 냄비 */
  const P = L.pan, p = k.pan, auto = !k.cfg.fire; pan(c, P.x, P.y, P.rx, P.ry, k.T, t, auto ? 0.45 : k.flame ? 1 : 0.2);
  if (p) {
    const e = clamp(V.dipT / 0.12, 0, 1), dip = p.state === 'dip', g = k.grade(), coat = p.th < 0.12 ? null : p.burn > 0.6 ? 'burnt' : g === 'lumpy' ? 'lump' : g === 'runny' ? (p.th > 0.25 ? 'thin' : null) : 'glass';
    const x = lerp(L.hand.x + L.hand.w * 0.4, P.x, e) + (dip ? Math.sin(t * 11) * 3 : 0), y = lerp(L.hand.y, P.y, e) + (dip ? Math.sin(t * 15) * 2 + 3 : -P.ry * 1.05);
    skewer(c, x, y, L.panR, p.fruits, coat);
    if (dip) { c.save(); el(c, P.x, P.y + 5, P.rx * 0.95, P.ry * 0.8); c.clip(); c.globalAlpha = 0.55; c.fillStyle = syrupColor(k.T); c.beginPath(); c.moveTo(P.x - P.rx, y + 3); for (let i = 0; i <= 12; i++) c.lineTo(P.x - P.rx + i / 12 * P.rx * 2, y + L.panR * 0.18 + Math.sin(i * 1.7 + t * 9) * 2.2); c.lineTo(P.x + P.rx, P.y + P.ry); c.lineTo(P.x - P.rx, P.y + P.ry); c.fill(); c.restore(); }
    else for (let i = 0; i < 4; i++) { const f = (t * 1.1 + i * 0.27) % 1; el(c, P.x + (i - 1.5) * L.panR * 1.7, y + L.panR + f * f * P.ry * 0.9, 2.2, 4); c.fillStyle = 'rgba(246,185,76,' + (1 - f) + ')'; c.fill(); }
  } else if (k.handState() === 'ready' && !(hint && hint.pan)) pill(c, P.x, P.y + 4, '꾹 눌러 담그기', 'rgba(74,13,28,.86)', '#fff', Math.min(17, P.ry * 0.36));
  if (k.T > 170) { for (let i = 0; i < 6; i++) { const f = (t * 0.5 + i / 6) % 1; el(c, P.x + Math.sin(i * 2.4 + t) * P.rx * 0.5, P.y - f * 80, 10 + f * 16); c.fillStyle = 'rgba(70,50,45,' + 0.3 * (1 - f) + ')'; c.fill(); } }
  else for (let i = 0; i < 4; i++) { const f = (t * 0.35 + i / 4) % 1; el(c, P.x + Math.sin(i * 2.4 + t * 0.7) * P.rx * 0.5, P.y - P.ry * 0.4 - f * 40, 8 + f * 12); c.fillStyle = 'rgba(255,255,255,' + 0.2 * (1 - f) + ')'; c.fill(); }
  gauge(c, k, L, t); thermo(c, L.thermo, k.T, auto); if (!auto) fireBtn(c, L.fire, k.flame, V.press.fire);
  /* 손에 든 꼬치 */
  const st = k.handState(), hb = L.hand, hs = V.handShake > 0 ? Math.sin(V.handShake * 60) * 6 : 0, r = L.handR;
  if (V.drag && V.drag.on) skewer(c, V.drag.x, V.drag.y - r, r, k.hand, null, {});
  else {
    skewer(c, hb.x + hb.w * 0.42 + hs, hb.y + hb.h * 0.52, r, k.hand, null, { slots: 5, pop: V.popT > 0 ? { i: k.hand.length - 1, s: 1 + V.popT * 1.6 } : null });
    const bx = hb.x + hb.w * 0.9;
    if (st === 'wrong') pill(c, bx - 6, hb.y + hb.h * 0.52, '빼기', '#d3213d', '#fff', Math.min(16, hb.h * 0.26)); else if (st === 'ready') pill(c, bx - 6, hb.y + hb.h * 0.52, '완성', '#2f7d42', '#fff', Math.min(16, hb.h * 0.26));
  }
  /* 과일 통 */
  const next = hint && hint.fruit; L.bins.forEach((b, i) => binBox(c, b, i, V.press['b' + i] > 0, next === i ? 0.55 + 0.45 * Math.sin(t * 8) : 0, !V.touch));
  /* 사건 알림 */
  if (k.ev) { const w = k.ev.type === 'wind', a = k.ev.t < 1.5; const s = Math.min(18, V.W * 0.043); pill(c, V.W / 2, L.yC - (document.getElementById('live').className === 'row' && !document.getElementById('live').hidden ? 36 : 6), w ? (a ? '문이 열린다! 곧 찬바람' : '찬바람! 냄비가 식어요') : (a ? '가스 압력이 이상해요' : '가스 폭주! 온도가 치솟아요'), w ? '#1c6f93' : '#c23a12', '#fff', s); }
  /* 날아가는 꼬치, 파편, 글자 */
  V.fly.forEach(f => { const e = clamp(f.t / f.dur, 0, 1); skewer(c, lerp(f.x0, f.x1, e), lerp(f.y0, f.y1, e) - Math.sin(e * Math.PI) * 34, lerp(L.iceR, L.head * 0.34, e), f.list, f.coat, { rot: -e * 0.5 }); });
  V.parts.forEach(q => { const a = 1 - q.t / q.dur; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.globalAlpha = a; c.fillStyle = q.col; c.beginPath(); c.moveTo(-q.r, q.r * 0.6); c.lineTo(q.r * 0.2, -q.r); c.lineTo(q.r, q.r * 0.5); c.closePath(); c.fill(); c.restore(); });
  if (hint && hint.txt) { const y = hint.y + (V.calm ? 0 : Math.sin(t * 5) * 3); pill(c, hint.x, y, hint.txt, '#d3213d', '#fff', Math.min(17, V.W * 0.042), { arrow: hint.dir || 1, ax: hint.x }); }
  V.floats.forEach(f => { const e = f.t / f.dur; c.globalAlpha = e > 0.7 ? (1 - e) / 0.3 : 1; const z = e < 0.12 ? 0.6 + e / 0.12 * 0.4 : 1; pill(c, f.x, f.y - e * 26, f.txt, f.col, '#fff', f.s * z); c.globalAlpha = 1; });
}
function tickView(dt) {
  V.shake = Math.max(0, V.shake - dt * 2.4); V.popT = Math.max(0, V.popT - dt); V.handShake = Math.max(0, V.handShake - dt); V.dipT = (V.dipT || 0) + dt;
  for (const k in V.press) if (k !== 'pan') V.press[k] = Math.max(0, V.press[k] - dt);
  V.floats = V.floats.filter(f => (f.t += dt) < f.dur); V.fly = V.fly.filter(f => (f.t += dt) < f.dur);
  V.parts = V.parts.filter(p => { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 7; return p.t < p.dur; });
}

/* 타일 벽 앞 진열대. 첫 화면, 공유 그림, 인증서가 같이 씁니다. */
function tiles(c, x, y, w, h, s) {
  c.fillStyle = '#f6e3b8'; c.fillRect(x, y, w, h); const r = seeded(7);
  for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) { const v = r(); c.fillStyle = v < 0.08 ? '#f4c9b4' : v < 0.16 ? '#cfe6d6' : v < 0.5 ? '#fff3d6' : '#fdeccb'; rr(c, x + i * s + 1.5, y + j * s + 1.5, s - 3, s - 3, s * 0.09); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + i * s + s * 0.12, y + j * s + s * 0.12, s * 0.3, s * 0.05); }
}
const SHOW = [[0, 0, 0, 0], [1, 2, 1, 2], [0, 5, 3, 1, 4], [3, 3, 1, 3], [2, 4, 2, 0]];
function display(c, xc, yb, r, sets, t) {
  const n = sets.length, gap = r * 2.35, w = gap * n + r * 1.2; 
  sets.forEach((s, i) => { const L = skewerLen(s.length, r), x = xc + (i - (n - 1) / 2) * gap; skewer(c, x + Math.sin((t || 0) * 0.9 + i) * r * 0.03, yb - L / 2 + r * 0.7, r, s, 'glass', { rot: -Math.PI / 2 + (i - (n - 1) / 2) * 0.035, turn: Math.PI / 2 }); });
  c.save(); c.shadowColor = 'rgba(60,20,30,.35)'; c.shadowBlur = r * 0.5; c.shadowOffsetY = r * 0.18; rr(c, xc - w / 2, yb - r * 0.1, w, r * 1.15, r * 0.2); c.fillStyle = lin(c, 0, yb, 0, yb + r, [[0, '#f3f7f8'], [0.5, '#c3ced3'], [1, '#8fa0a8']]); c.fill(); c.restore();
  sets.forEach((s, i) => { el(c, xc + (i - (n - 1) / 2) * gap, yb + r * 0.06, r * 0.3, r * 0.09); c.fillStyle = '#5c6a71'; c.fill(); });
}
function drawTitle(t) {
  const c = cx, W = V.W, H = V.H, wide = W > H * 1.05; c.setTransform(V.d, 0, 0, V.d, 0, 0);
  if (!V.tile || V.tile.w !== W || V.tile.h !== H) { const im = layer(g => { tiles(g, 0, 0, W, H, clamp(W / 9, 44, 78)); g.fillStyle = lin(g, 0, 0, 0, H, [[0, 'rgba(120,40,20,.12)'], [0.4, 'rgba(120,40,20,0)'], [1, 'rgba(120,40,20,.16)']]); g.fillRect(0, 0, W, H); const y = wide ? H * 0.86 : H * 0.665; table(g, W, y, H); awning(g, W, H * 0.035, 22); }); V.tile = { w: W, h: H, im }; }
  c.drawImage(V.tile.im, 0, 0, W, H);
  if (wide) display(c, W * 0.7, H * 0.86, Math.min(H * 0.074, W * 0.038), SHOW, V.calm ? 0 : t); else display(c, W / 2, H * 0.665 + 6, Math.min(W * 0.075, H * 0.041), SHOW, V.calm ? 0 : t);
}
