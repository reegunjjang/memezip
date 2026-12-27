/* 위에서 내려다본 골목 그리기. ctx는 이미 미터 단위로 스케일되어 있다. */
(function () {
  'use strict';
  const PM = window.PM, A = PM.Art = {}, TAU = Math.PI * 2;
  const rnd = PM.mulberry;
  const R = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  A.shade = shade;

  // ── 자동차 ─────────────────────────────
  A.car = function (c, o) {
    const t = o.type || 'sedan', L = o.l, W = o.w, x = L / 2, y = W / 2, col = o.col || '#d9dcdc', truck = t === 'truck', van = t === 'van';
    c.save(); c.translate(o.x, o.y);
    if (!o.noShadow) { c.save(); c.translate(.13, .17); c.rotate(o.a); c.fillStyle = 'rgba(14,18,26,.34)'; R(c, -x, -y, L, W, .42); c.fill(); c.restore(); }
    c.rotate(o.a);
    // 바퀴
    c.fillStyle = '#17191c';
    const wx = x - .86, rx = -x + .82;
    for (const s of [-1, 1]) {
      c.save(); c.translate(wx, s * (y - .1)); c.rotate(o.steer || 0); R(c, -.32, -.12, .64, .24, .06); c.fill(); c.restore();
      R(c, rx - .32, s * (y - .1) - .12, .64, .24, .06); c.fill();
    }
    // 사이드미러
    if (!truck) { c.fillStyle = shade(col, -.32); for (const s of [-1, 1]) { R(c, x * .32, s > 0 ? y - .04 : -y - .13, .2, .17, .05); c.fill(); } }
    const g = c.createLinearGradient(0, -y, 0, y);
    g.addColorStop(0, shade(col, .16)); g.addColorStop(.18, col); g.addColorStop(.8, shade(col, -.05)); g.addColorStop(1, shade(col, -.26));
    if (truck || van) {
      const cab = truck ? 1.45 : 1.5;
      c.fillStyle = truck ? '#2f5f9e' : g; c.strokeStyle = 'rgba(10,14,20,.35)'; c.lineWidth = .04;
      R(c, x - cab, -y + .06, cab, W - .12, [.1, .3, .3, .1]); c.fill(); c.stroke();
      c.fillStyle = '#1d2a35'; c.beginPath(); c.moveTo(x - .22, -y + .24); c.quadraticCurveTo(x - .08, 0, x - .22, y - .24); c.lineTo(x - .56, y - .3); c.lineTo(x - .56, -y + .3); c.fill();
      if (truck) {
        R(c, -x, -y, L - cab - .1, W, .05); c.fillStyle = '#3b6cad'; c.fill(); R(c, -x + .1, -y + .1, L - cab - .3, W - .2, .03); c.fillStyle = '#5f6a70'; c.fill();
        c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = .03; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-x + .1, -y + .1 + i * (W - .2) / 6); c.lineTo(x - cab - .2, -y + .1 + i * (W - .2) / 6); c.stroke(); }
        const boxes = [['#c49a62', -x + .25, -.6, .8, .6], ['#b98d55', -x + 1.15, -.65, .7, .75], ['#d2ab75', -x + .3, .1, .65, .55], ['#e7e3d8', -x + 2.05, .02, .9, .62]];
        for (const b of boxes) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(b[1] + .05, b[2] + .06, b[3], b[4]); c.fillStyle = b[0]; c.fillRect(b[1], b[2], b[3], b[4]); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(b[1], b[2] + b[4] / 2 - .04, b[3], .08); }
      } else {
        R(c, -x, -y, L - cab + .05, W, .08); c.fillStyle = '#e8ebe9'; c.fill(); c.stroke();
        c.strokeStyle = 'rgba(40,52,60,.2)'; c.lineWidth = .025; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-x + i * .53, -y + .08); c.lineTo(-x + i * .53, y - .08); c.stroke(); }
      }
    } else {
      const nose = t === 'supercar' ? .34 : .26;
      c.beginPath();
      c.moveTo(-x + .22, -y); c.lineTo(x - .7, -y); c.quadraticCurveTo(x - .1, -y + .04, x - .06, -y + nose + .22);
      c.quadraticCurveTo(x + .03, 0, x - .06, y - nose - .22); c.quadraticCurveTo(x - .1, y - .04, x - .7, y);
      c.lineTo(-x + .22, y); c.quadraticCurveTo(-x, y - .02, -x, y - .3); c.lineTo(-x, -y + .3); c.quadraticCurveTo(-x, -y + .02, -x + .22, -y);
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(10,14,20,.4)'; c.lineWidth = .04; c.stroke();
      const f0 = x - (t === 'kei' ? .92 : t === 'supercar' ? 1.45 : 1.2), r0 = -x + (t === 'suv' || t === 'kei' ? .22 : t === 'supercar' ? .95 : .62);
      // 보닛 주름
      c.strokeStyle = shade(col, -.18); c.lineWidth = .03; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(f0 + .1, s * y * .55); c.lineTo(x - .3, s * y * .42); c.stroke(); }
      // 유리
      c.fillStyle = '#1b2732';
      c.beginPath(); c.moveTo(f0, -y + .2); c.quadraticCurveTo(f0 + .22, 0, f0, y - .2); c.lineTo(f0 - .62, y - .3); c.lineTo(f0 - .62, -y + .3); c.fill();
      c.beginPath(); c.moveTo(r0, -y + .24); c.lineTo(r0 + .42, -y + .32); c.lineTo(r0 + .42, y - .32); c.lineTo(r0, y - .24); c.quadraticCurveTo(r0 - .07, 0, r0, -y + .24); c.fill();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(f0 - .22, s * (y - .1)); c.lineTo(r0 + .2, s * (y - .1)); c.lineTo(r0 + .5, s * (y - .24)); c.lineTo(f0 - .62, s * (y - .24)); c.fill(); }
      c.fillStyle = 'rgba(190,220,240,.28)'; c.beginPath(); c.moveTo(f0 + .02, -y + .28); c.lineTo(f0 + .08, -.2); c.lineTo(f0 - .52, -.02); c.lineTo(f0 - .56, -y + .36); c.fill();
      // 지붕
      R(c, r0 + .42, -y + .26, f0 - .62 - r0 - .42, W - .52, .1); c.fillStyle = shade(col, col === '#f1f1ec' ? -.03 : .1); c.fill();
      if (t === 'suv') { c.strokeStyle = 'rgba(20,24,30,.5)'; c.lineWidth = .05; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(r0 + .5, s * (y - .32)); c.lineTo(f0 - .75, s * (y - .32)); c.stroke(); } }
      if (t === 'taxi') { c.fillStyle = '#f5b921'; R(c, -.12, -.3, .3, .6, .06); c.fill(); c.strokeStyle = '#7a5600'; c.lineWidth = .03; c.stroke(); }
      if (t === 'supercar') { c.fillStyle = '#c8a24a'; for (const s of [-.16, .16]) c.fillRect(-x + .1, s - .05, L - .25, .1); c.fillStyle = shade(col, -.4); R(c, -x - .05, -y + .1, .24, W - .2, .05); c.fill(); }
    }
    // 등화
    for (const s of [-1, 1]) {
      c.fillStyle = o.lamp ? '#fffbe0' : '#eef4f4'; R(c, x - .3, s * (y - .34) - .13, .2, .26, .07); c.fill();
      c.fillStyle = o.brakeOn ? '#ff2a1c' : '#a3271f'; R(c, -x + .02, s * (y - .3) - .16, .11, .32, .04); c.fill();
      if (o.revOn) { c.fillStyle = '#fff'; R(c, -x + .02, s * (y - .62) - .09, .1, .18, .03); c.fill(); }
    }
    if (o.me) {
      // 초보운전 스티커
      c.save(); c.translate(-x + .3, 0); c.rotate(Math.PI / 2); c.fillStyle = '#ffd62e'; R(c, -.52, -.16, 1.04, .32, .04); c.fill(); c.fillStyle = '#1c1c1c'; c.font = "400 .27px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('초보운전', 0, .01); c.restore();
      if (o.dents) for (const d of o.dents) { const s = rnd(Math.round(d[0] * 999 + d[1] * 77)); c.save(); const lx = Math.max(-x + .12, Math.min(x - .12, d[0] - PM.CAR.C)), ly = Math.max(-y + .08, Math.min(y - .08, d[1])); c.translate(lx, ly); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#e9e4da' : '#5b1812'; c.lineWidth = .035; const a = s() * .5, k = .16 + s() * .2; c.beginPath(); c.moveTo((s() - .5) * .3 - k, (s() - .5) * .16); c.lineTo((s() - .5) * .3 + k, (s() - .5) * .16 + a * .1); c.stroke(); } c.restore(); }
    }
    if (o.locked) { c.fillStyle = '#fff'; c.save(); c.translate(x - 1.0, .1); c.rotate(Math.PI / 2); c.fillRect(-.26, -.16, .52, .32); c.fillStyle = '#c3322a'; c.font = "400 .17px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('연락처 없음', 0, 0, .48); c.restore(); }
    c.restore();
  };

  A.moped = function (c, m, t) {
    c.save(); c.translate(m.x, m.y); c.save(); c.translate(.1, .14); c.rotate(m.a); c.fillStyle = 'rgba(0,0,0,.35)'; R(c, -.95, -.3, 1.9, .6, .2); c.fill(); c.restore();
    c.rotate(m.a); c.fillStyle = '#17191c'; R(c, .5, -.08, .5, .16, .06); c.fill(); R(c, -.95, -.08, .5, .16, .06); c.fill();
    c.fillStyle = '#e0e4e2'; R(c, -.5, -.2, 1.2, .4, .16); c.fill(); c.strokeStyle = '#23272c'; c.lineWidth = .07; c.beginPath(); c.moveTo(.52, -.36); c.lineTo(.46, 0); c.lineTo(.52, .36); c.stroke();
    c.fillStyle = '#f07c1e'; R(c, -1, -.34, .68, .68, .06); c.fill(); c.fillStyle = '#fff'; c.save(); c.translate(-.66, 0); c.rotate(Math.PI / 2); c.font = "400 .26px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('배달', 0, 0); c.restore();
    c.fillStyle = '#31475e'; c.beginPath(); c.ellipse(.02, 0, .2, .32, 0, 0, TAU); c.fill(); c.fillStyle = '#f3f3ee'; c.beginPath(); c.arc(.1, 0, .17, 0, TAU); c.fill(); c.fillStyle = '#1b2732'; c.beginPath(); c.arc(.14, 0, .13, -.9, .9); c.fill();
    c.restore();
  };

  // ── 길바닥 ─────────────────────────────
  let grain;
  function noise() {
    if (grain) return grain;
    grain = document.createElement('canvas'); grain.width = grain.height = 160; const c = grain.getContext('2d'), r = rnd(7);
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < .5 ? `rgba(255,255,255,${.03 + r() * .07})` : `rgba(0,0,0,${.04 + r() * .09})`; const s = r() < .9 ? 1 : 2; c.fillRect(r() * 160, r() * 160, s, s); }
    return grain;
  }
  function ground(c, V, col, ppm) {
    c.fillStyle = col; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    const p = c.createPattern(noise(), 'repeat'); p.setTransform(new DOMMatrix().scale(1 / ppm)); c.fillStyle = p; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
  }
  function patches(c, V, r, col, n) {
    for (let i = 0; i < n; i++) { const x = V.x0 + r() * (V.x1 - V.x0), y = V.y0 + r() * (V.y1 - V.y0); c.fillStyle = col; c.save(); c.translate(x, y); c.rotate((r() - .5) * .1); c.fillRect(0, 0, 1 + r() * 2.6, .7 + r() * 2); c.restore(); }
    c.strokeStyle = 'rgba(20,24,28,.22)'; c.lineWidth = .035;
    for (let i = 0; i < n; i++) { let x = V.x0 + r() * (V.x1 - V.x0), y = V.y0 + r() * (V.y1 - V.y0); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 1.1; y += r() * .7; c.lineTo(x, y); } c.stroke(); }
  }
  // 세로로 길쭉한 노면 글씨
  A.roadText = function (c, txt, x, y, w, stretch, col, seed, rot) {
    const S = 200, k = document.createElement('canvas'), t = k.getContext('2d'); t.font = `400 ${S}px 'Do Hyeon'`; const tw = t.measureText(txt).width;
    k.width = Math.ceil(tw + 20); k.height = S * 1.12; const q = k.getContext('2d'); q.font = `400 ${S}px 'Do Hyeon'`; q.fillStyle = col || '#f4f3ec'; q.textBaseline = 'middle'; q.fillText(txt, 10, S * .57);
    q.globalCompositeOperation = 'destination-out'; const r = rnd(seed || 3), n = k.width * 2.4;
    for (let i = 0; i < n; i++) { q.globalAlpha = .25 + r() * .6; const s = r() * r() * 5; q.fillRect(r() * k.width, r() * k.height, s + .6, s * (1 + r()) + .6); }
    q.globalAlpha = .5; for (let i = 0; i < 4; i++) { q.lineWidth = 1 + r() * 2; q.beginPath(); let a = r() * k.width, b = 0; q.moveTo(a, b); while (b < k.height) { a += (r() - .5) * 40; b += 24; q.lineTo(a, b); } q.stroke(); }
    const h = w * k.height / k.width * stretch; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(k, -w / 2, -h / 2, w, h); c.restore(); return h;
  };
  const line = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  function hedge(c, x, y, w, h, r) {
    c.fillStyle = 'rgba(14,18,26,.3)'; c.fillRect(x + .1, y + .14, w, h); c.fillStyle = '#c9c8c0'; c.fillRect(x, y, w, h); c.fillStyle = '#5b4a3b'; c.fillRect(x + .1, y + .1, w - .2, h - .2);
    const step = .42; for (let i = x + .3; i < x + w - .15; i += step) for (let j = y + .3; j < y + h - .1; j += step) { const g = ['#3f7d4c', '#4b8f58', '#356c42', '#5aa066'][Math.floor(r() * 4)]; c.fillStyle = g; c.beginPath(); c.arc(i + (r() - .5) * .12, j + (r() - .5) * .12, .27 + r() * .08, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(i - .07, j - .08, .1, 0, TAU); c.fill(); }
  }
  A.tree = function (c, x, y, s, r, col) {
    c.fillStyle = 'rgba(14,18,26,.28)'; c.beginPath(); c.ellipse(x + s * .28, y + s * .34, s, s * .95, 0, 0, TAU); c.fill();
    const cs = col || ['#3a7a4a', '#478c57', '#59a167'];
    cs.forEach((k, i) => { c.fillStyle = k; for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + i, q = s * (.68 - i * .22); c.beginPath(); c.arc(x + Math.cos(a) * q - i * s * .07, y + Math.sin(a) * q - i * s * .08, s * (.36 - i * .05), 0, TAU); c.fill(); } });
  };
  // 옥상: 초록 방수 페인트, 노란 물탱크, 계단실
  function roof(c, x, y, w, h, r, street) {
    const cols = ['#4d9b78', '#4d9b78', '#438a6b', '#a9aba6', '#b9b1a2', '#8d959a'], col = cols[Math.floor(r() * cols.length)], wall = ['#9c4d3c', '#a85a45', '#b9b4a8', '#8b4334'][Math.floor(r() * 4)];
    c.fillStyle = 'rgba(12,16,24,.36)'; c.fillRect(x + .5, y + .6, w, h);
    c.fillStyle = wall; c.fillRect(x, y, w, h);
    const sx = street > 0 ? x + w - .3 : x; c.fillStyle = 'rgba(0,0,0,.18)'; for (let j = y + .2; j < y + h; j += .22) c.fillRect(sx, j, .3, .03);
    const ix = x + (street > 0 ? .1 : .3), iw = w - .4; c.fillStyle = '#d8d5ca'; c.fillRect(ix, y + .1, iw, h - .2); c.fillStyle = col; c.fillRect(ix + .22, y + .32, iw - .44, h - .64);
    c.fillStyle = 'rgba(10,14,20,.2)'; c.fillRect(ix + .22, y + .32, iw - .44, .3); c.fillRect(ix + .22, y + .32, .24, h - .64);
    c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 4; i++) c.fillRect(ix + .5 + r() * (iw - 2), y + .8 + r() * (h - 2), .6 + r() * 1.2, .3 + r());
    const near = street > 0 ? ix + iw : ix, dir = street > 0 ? -1 : 1;
    const X = d => near + dir * d;
    if (h > 3.4) {
      const tx = X(1.15), ty = y + 1.4 + r() * (h - 2.8), blue = r() < .4; c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(tx + .18, ty + .22, .66, 0, TAU); c.fill(); c.fillStyle = blue ? '#2f7fc4' : '#f0b429'; c.beginPath(); c.arc(tx, ty, .66, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = .04; for (const k of [.5, .3]) { c.beginPath(); c.arc(tx, ty, k, 0, TAU); c.stroke(); } c.fillStyle = shade(blue ? '#2f7fc4' : '#f0b429', .35); c.beginPath(); c.arc(tx - .12, ty - .14, .16, 0, TAU); c.fill();
      const hx = X(3.2) - 1, hy = y + .7 + r() * Math.max(.1, h - 3.4); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(hx + .3, hy + .35, 2, 1.7); c.fillStyle = '#cfccc1'; c.fillRect(hx, hy, 2, 1.7); c.fillStyle = shade(wall, .1); c.fillRect(hx + .15, hy + .15, 1.7, 1.4);
      if (r() < .6) { const lx = X(5.2), ly = y + 1; c.strokeStyle = '#e8e8e2'; c.lineWidth = .03; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, y + h - 1); c.stroke(); let j = ly + .2; while (j < y + h - 1.5) { c.fillStyle = ['#e9e6dc', '#d7604d', '#5c8fc2', '#f1d06b'][Math.floor(r() * 4)]; const q = .4 + r() * .4; c.fillRect(lx - .28, j, .56, q); j += q + .12; } }
      for (let i = 0; i < 2; i++) { const ax = X(.75), ay = y + .7 + r() * (h - 1.6); if (Math.abs(ay - ty) > 1.2) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(ax - .3, ay - .2, .75, .55); c.fillStyle = '#e4e6e3'; c.fillRect(ax - .37, ay - .27, .74, .54); c.fillStyle = '#6c7479'; c.beginPath(); c.arc(ax - .1, ay, .2, 0, TAU); c.fill(); } }
    }
  }
  function blocks(c, V, x0, x1, r, street) {
    let y = V.y0 - r() * 3; while (y < V.y1) { const h = 5.5 + r() * 4; const w = Math.min(x1 - x0, 9.5); roof(c, street > 0 ? x1 - w : x0, y, w, h - .5, r, street); if (x1 - x0 > w + .5) { let k = w + .7; while (k < x1 - x0) { const q = Math.min(9, x1 - x0 - k + 3); roof(c, street > 0 ? x1 - k - q : x0 + k, y + .3, q, h - .9, r, street); k += q + .7; } } y += h; }
  }
  function sidewalk(c, x0, x1, V, r, red) {
    c.fillStyle = red ? '#b58272' : '#b4b2a9'; c.fillRect(x0, V.y0, x1 - x0, V.y1 - V.y0); c.fillStyle = 'rgba(40,30,30,.16)'; const y0 = Math.floor(V.y0); for (let y = y0; y < V.y1; y += .3) c.fillRect(x0, y, x1 - x0, .025);
    for (let x = x0; x < x1; x += .6) c.fillRect(x, V.y0, .025, V.y1 - V.y0);
  }
  function curbLine(c, x, V, side) { c.fillStyle = '#d6d5cd'; c.fillRect(side > 0 ? x : x - .22, V.y0, .22, V.y1 - V.y0); c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = Math.floor(V.y0); y < V.y1; y += 1) c.fillRect(side > 0 ? x : x - .22, y, .22, .035); if (side < 0) { c.fillStyle = 'rgba(12,16,24,.22)'; c.fillRect(x, V.y0, .1, V.y1 - V.y0); } }

  function rows(c, st, line1, V, fill) {
    for (const r of st.rows || []) {
      const reps = [0]; if (!fill) { for (let k = 1; k < 5; k++) reps.push(k, -k); }
      for (const k of reps) {
        const x = r.x + k * r.n * r.w; if (x > V.x1 || x + r.n * r.w < V.x0) continue;
        if (fill) { c.fillStyle = fill; c.fillRect(x, r.y, r.n * r.w, r.l); }
        c.fillStyle = line1; for (let i = 0; i <= r.n; i++) c.fillRect(x + i * r.w - .05, r.y, .1, r.l); c.fillRect(x - .05, r.open === 'd' ? r.y : r.y + r.l - .1, r.n * r.w + .1, .1);
        for (let i = 0; i < r.n; i++) { const sx = x + (i + .5) * r.w, sy = r.open === 'd' ? r.y + .75 : r.y + r.l - .75; for (const s of [-1, 1]) { c.fillStyle = '#2b2d30'; c.fillRect(sx + s * .5 - .28, sy - .08, .56, .16); c.fillStyle = '#f2c230'; c.fillRect(sx + s * .5 - .1, sy - .08, .12, .16); } }
      }
    }
  }
  function prop(c, o, r) {
    const x = o.x - o.l / 2, y = o.y - o.w / 2;
    if (o.kind === 'planter') hedge(c, x, y, o.l, o.w, r);
    else if (o.kind === 'pillar') { c.fillStyle = 'rgba(10,14,20,.35)'; c.fillRect(x + .14, y + .18, o.l, o.w); c.fillStyle = '#e8e6dd'; c.fillRect(x, y, o.l, o.w); c.save(); c.beginPath(); c.rect(x, y, o.l, o.w); c.rect(x + .16, y + .16, o.l - .32, o.w - .32); c.clip('evenodd'); c.fillStyle = '#f2c230'; c.fillRect(x, y, o.l, o.w); c.strokeStyle = '#1d1d1d'; c.lineWidth = .11; for (let k = -2; k < 5; k++) { c.beginPath(); c.moveTo(x + k * .28, y); c.lineTo(x + k * .28 + 1, y + 1); c.stroke(); } c.restore(); c.fillStyle = '#2c6a50'; c.font = "400 .34px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.x < 8 ? 'A7' : 'A8', o.x, o.y + .02); }
    else if (o.kind === 'cart') { c.save(); c.translate(o.x, o.y); c.rotate(.3); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-.26, -.42, .7, 1.04); c.strokeStyle = '#dfe5e8'; c.lineWidth = .035; for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(-.33 + i * .13, -.5); c.lineTo(-.33 + i * .13, .45); c.stroke(); } for (let i = 0; i <= 7; i++) { c.beginPath(); c.moveTo(-.33, -.5 + i * .135); c.lineTo(.33, -.5 + i * .135); c.stroke(); } c.fillStyle = '#d8402f'; c.fillRect(-.36, .44, .72, .1); c.restore(); }
    else if (o.kind === 'bin') { ['#3e8f5a', '#2f74b8', '#e0a32c'].forEach((k, i) => { const w = o.l / 3; c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + i * w + .1, y + .14, w - .08, o.w); c.fillStyle = k; R(c, x + i * w, y, w - .08, o.w, .06); c.fill(); c.fillStyle = shade(k, .25); c.fillRect(x + i * w + .08, y + .12, w - .24, .3); c.fillStyle = '#fff'; c.font = "400 .24px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['병', '캔', '종이'][i], x + i * w + w / 2 - .04, y + .68); }); }
    else if (o.kind === 'pole') { c.strokeStyle = 'rgba(12,16,24,.3)'; c.lineWidth = .2; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + 1.6, o.y + 2); c.stroke(); c.fillStyle = '#f2c230'; c.beginPath(); c.arc(o.x, o.y, o.r0 + .05, 0, TAU); c.fill(); c.fillStyle = '#1d1d1d'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(o.x, o.y); c.arc(o.x, o.y, o.r0 + .05, i * TAU / 4, i * TAU / 4 + .7); c.fill(); } c.fillStyle = '#c4c2b9'; c.beginPath(); c.arc(o.x, o.y, o.r0 - .03, 0, TAU); c.fill(); }
    else if (o.kind === 'cone') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(o.x + .16, o.y + .2, .3, .2, .8, 0, TAU); c.fill(); c.fillStyle = '#d8481f'; R(c, o.x - .25, o.y - .25, .5, .5, .06); c.fill(); for (const [k, q] of [['#f06a2f', .2], ['#fff', .14], ['#f06a2f', .09]]) { c.fillStyle = k; c.beginPath(); c.arc(o.x, o.y, q, 0, TAU); c.fill(); } }
    else if (o.kind === 'tub') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(o.x + .1, o.y + .14, o.r0, 0, TAU); c.fill(); c.fillStyle = '#b5392c'; c.beginPath(); c.arc(o.x, o.y, o.r0, 0, TAU); c.fill(); c.fillStyle = '#4e3a2c'; c.beginPath(); c.arc(o.x, o.y, o.r0 - .07, 0, TAU); c.fill(); for (let i = 0; i < 7; i++) { c.fillStyle = ['#6fb35e', '#59a04c', '#84c26d'][i % 3]; const a = i * .9; c.beginPath(); c.ellipse(o.x + Math.cos(a) * .15, o.y + Math.sin(a) * .15, .14, .06, a, 0, TAU); c.fill(); } }
  }
  A.person = function (c, x, y, a, t, col) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(.1, .13, .3, .22, 0, 0, TAU); c.fill(); c.rotate(a); const w = Math.sin(t * 5) * .35;
    c.strokeStyle = col || '#f08a24'; c.lineWidth = .13; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * .22); c.lineTo(.3, s * (.36 + w * .3)); c.stroke(); }
    c.strokeStyle = '#ff3d2e'; c.lineWidth = .08; c.beginPath(); c.moveTo(.32, .36 + w * .3); c.lineTo(.68, .3 + w * .8); c.stroke();
    c.fillStyle = col || '#f08a24'; c.beginPath(); c.ellipse(0, 0, .17, .31, 0, 0, TAU); c.fill(); c.fillStyle = '#e9e45a'; c.fillRect(-.12, -.05, .24, .1); c.fillStyle = '#2a2b2f'; c.beginPath(); c.arc(.02, 0, .16, 0, TAU); c.fill(); c.fillStyle = '#dcdcd4'; c.beginPath(); c.arc(.05, 0, .11, 0, TAU); c.fill(); c.restore();
  };

  const COL = { mart: '#8d9399', apt: '#80868b', street: '#747a80', alley: '#8b8880', night: '#5a636e', base: '#4f9c7b', base2: '#c98a4b', tower: '#97968f', slope: '#b3afa5', title: '#6d747b' };

  // 스테이지의 움직이지 않는 것 전부
  A.scene = function (c, st, V, ppm) {
    const r = rnd(st.play[1] * 13 + st.name.length * 91), [W, H] = st.play, th = st.theme;
    ground(c, V, COL[th], ppm);
    if (th === 'mart' || th === 'apt') {
      patches(c, V, r, 'rgba(40,46,52,.12)', 12); rows(c, st, '#f3f2ea', V);
      const y0 = st.rows[0].y, yb = st.rows[1] ? st.rows[1].y + 5.1 : H;
      // 화면 밖까지 이어지는 줄과 차
      for (const q of st.rows) for (const k of [-1, 1, -2, 2]) for (let i = 0; i < q.n; i++) { const x = q.x + (k * q.n + i + .5) * q.w; if (x < V.x0 - 2 || x > V.x1 + 2 || (x > -.9 && x < W + .9)) continue; if (r() < .8) { const t = ['sedan', 'suv', 'kei', 'van'][Math.floor(r() * 4)]; const z = PM.SIZE[t]; A.car(c, { type: t, x, y: q.y + 2.55, l: z[0], w: z[1], a: (r() < .5 ? 1 : -1) * Math.PI / 2, col: ['#f1f1ec', '#b4babd', '#50575d', '#2b2f35', '#d9dcdc'][Math.floor(r() * 5)] }); } }
      if (th === 'mart') {
        if (V.y0 < 0) { c.fillStyle = 'rgba(12,16,24,.3)'; c.fillRect(V.x0, 0, V.x1 - V.x0, .7); c.fillStyle = '#e6e2d6'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, -V.y0); c.fillStyle = '#d2482f'; c.fillRect(V.x0, -.9, V.x1 - V.x0, .9); c.fillStyle = 'rgba(0,0,0,.08)'; for (let x = Math.floor(V.x0); x < V.x1; x += 1.2) c.fillRect(x, V.y0, .06, -V.y0 - .9); if (V.y0 < -.5) { c.fillStyle = '#fff'; c.font = "400 .7px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let x = W / 2; x < V.x1; x += 14) { c.fillText('왕창마트 주차 2시간 무료', x, -.42); if (x !== W / 2) c.fillText('왕창마트 주차 2시간 무료', W - x, -.42); } } }
        const ay = st.rows[1] ? (y0 + 5.1 + st.rows[1].y) / 2 : 9; for (const x of [W * .5 - 11.6, W * .5 + 11.6]) A.roadText(c, '서행', x, ay, 2.6, 1.5, '#eceade', 5);
        if (!st.rows[1]) { A.roadText(c, '천천히', 8.1, 13.4, 3.6, 1.7, '#eceade', 9); for (let x = V.x0; x < V.x1; x += 1) if (r() < .3 && (x < 0 || x > W)) A.tree(c, x, 19.6, .9, r); }
      } else { const ay = (y0 + 5.1 + st.rows[1].y) / 2; for (const x of [-4, 8, 20]) A.roadText(c, '어린이 조심', x, ay, 4.4, 1.25, '#f0d765', 6); }
      for (const o of st.obs) if (o.kind === 'planter') { hedge(c, V.x0, o.y - o.w / 2, V.x1 - V.x0, o.w, r); }
      if (yb < H || V.y1 > H) { c.fillStyle = '#b9b5a8'; c.fillRect(V.x0, H, V.x1 - V.x0, Math.max(0, V.y1 - H)); c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = H; y < V.y1; y += .5) c.fillRect(V.x0, y, V.x1 - V.x0, .03); }
      for (let x = V.x0 + 1; x < V.x1; x += 3.4 + r() * 2) if (r() < .75) A.tree(c, x, H + .35, .8 + r() * .3, r);
      if (V.y0 < -1 && th === 'apt') { c.fillStyle = '#cdc8ba'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, -V.y0 - .2); for (let x = V.x0; x < V.x1; x += 4) A.tree(c, x + r() * 2, -1, .9, r); }
    } else if (th === 'base' || th === 'base2') {
      const bay = th === 'base' ? '#a7aeab' : '#aeb1b3'; c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 9; i++) c.fillRect(V.x0, 6.4 + i * .62, V.x1 - V.x0, .05);
      rows(c, st, '#f3f2ea', V, bay);
      const ay = (st.rows[0].y + 5.1 + st.rows[st.rows.length - 1].y) / 2;
      A.roadText(c, st.label, 13.2, ay + .4, 1.8, 1.3, '#f3f2ea', 4);
      c.fillStyle = '#f3f2ea'; for (const x of [8.6, 10.6]) { c.beginPath(); c.moveTo(x, ay + .28); c.lineTo(x + .9, ay + .28); c.lineTo(x + .9, ay - .05); c.lineTo(x + 1.6, ay + .4); c.lineTo(x + .9, ay + .85); c.lineTo(x + .9, ay + .52); c.lineTo(x, ay + .52); c.fill(); }
      // 콘크리트 벽과 바깥
      c.fillStyle = '#5a5f62'; const wx0 = st.endless ? 0 : .3, wx1 = th === 'base' && !st.endless ? 14.6 : 16;
      c.fillRect(V.x0, V.y0, V.x1 - V.x0, -V.y0 + .4); c.fillRect(V.x0, H - (th === 'base' ? .6 : .4), V.x1 - V.x0, V.y1); if (th === 'base' && !st.endless) { c.fillRect(V.x0, V.y0, -V.x0 + wx0, V.y1 - V.y0); c.fillRect(wx1, V.y0, V.x1 - wx1, V.y1 - V.y0); c.fillStyle = '#ddd9cc'; c.fillRect(wx0 - .18, .22, .18, H - .7); c.fillRect(wx1, .22, .18, H - .7); c.fillStyle = '#f2c230'; for (let y = .6; y < H - .8; y += .8) c.fillRect(wx1, y, .18, .4); }
      else { c.fillStyle = 'rgba(16,20,24,.55)'; c.fillRect(V.x0, V.y0, -V.x0, V.y1 - V.y0); c.fillRect(W, V.y0, V.x1 - W, V.y1 - V.y0); }
      c.fillStyle = '#ddd9cc'; c.fillRect(V.x0 > 0 ? V.x0 : wx0, .22, (wx1 - wx0), .18); c.fillRect(wx0, H - (th === 'base' ? .6 : .4), wx1 - wx0, .18);
      // 형광등 빛
      c.save(); c.beginPath(); c.rect(wx0, .4, wx1 - wx0, H - .9); c.clip();
      for (const y of [ay - 1.6, ay + 1.6]) for (let x = 2; x < 16; x += 4) { const g = c.createRadialGradient(x, y, .1, x, y, 2.6); g.addColorStop(0, 'rgba(255,255,235,.2)'); g.addColorStop(1, 'rgba(255,255,235,0)'); c.fillStyle = g; c.fillRect(x - 3, y - 3, 6, 6); }
      c.restore();
    } else if (th === 'tower') {
      patches(c, V, r, 'rgba(60,60,55,.14)', 10);
      c.fillStyle = '#f3f2ea'; for (let x = Math.floor(V.x0); x < V.x1; x += 2.2) c.fillRect(x, 10.4, 1.2, .12);
      sidewalkH(c, V, 13.8, V.y1, r); blocksH(c, V, 16.4, r);
      // 타워 건물
      c.fillStyle = 'rgba(12,16,24,.34)'; c.fillRect(V.x0, 7, V.x1 - V.x0, .55);
      c.fillStyle = '#7d878d'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, 7 - V.y0); c.strokeStyle = 'rgba(20,26,32,.25)'; c.lineWidth = .05; for (let x = Math.floor(V.x0); x < V.x1; x += .55) { c.beginPath(); c.moveTo(x, V.y0); c.lineTo(x, 6.4); c.stroke(); }
      c.fillStyle = '#2f5f9e'; c.fillRect(V.x0, 6.3, V.x1 - V.x0, .7); c.fillStyle = '#fff'; c.font = "400 .52px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('아슬 주차타워', 3.4, 6.67); c.fillText('월주차 문의', 12.6, 6.67); if (V.x0 < -4) { c.fillText('기계식 주차', -4, 6.67); c.fillText('운전자 하차', 20, 6.67); }
      c.fillStyle = '#23272b'; c.fillRect(6.8, 1, 2.4, 6); c.fillStyle = '#8b9296'; c.fillRect(6.98, 1.2, 2.04, 5.4); c.fillStyle = '#6d7479'; c.fillRect(7.15, 1.2, .5, 5.4); c.fillRect(8.35, 1.2, .5, 5.4); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 1.3; y < 6.5; y += .22) { c.fillRect(7.15, y, .5, .05); c.fillRect(8.35, y, .5, .05); }
      for (const x of [6.62, 9.2]) { c.fillStyle = '#f2c230'; c.fillRect(x, 5.7, .18, 1.3); c.fillStyle = '#1d1d1d'; for (let y = 5.8; y < 7; y += .4) c.fillRect(x, y, .18, .2); }
      A.roadText(c, '진입', 8, 9.1, 1.7, 1.5, '#f0d765', 8);
    } else {
      // 세로 골목
      const [a, b] = st.road, k = th === 'slope';
      patches(c, V, r, th === 'night' ? 'rgba(20,24,30,.18)' : 'rgba(50,48,44,.13)', 9);
      if (k) { // 미끄럼 방지 동그라미 콘크리트
        c.lineWidth = .1; for (let y = Math.floor(V.y0) - 1; y < V.y1 + 1; y += .78) for (let x = a + .4, i = 0; x < b; x += .78, i++) { const yy = y + (i % 2) * .39; c.strokeStyle = 'rgba(70,64,54,.36)'; c.beginPath(); c.arc(x, yy, .25, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = .03; c.beginPath(); c.arc(x + .03, yy + .04, .3, 0, TAU); c.stroke(); c.lineWidth = .1; }
        c.fillStyle = 'rgba(255,255,255,.85)'; for (const y of [3.2, 12.4]) { const x = a + 1.75; c.beginPath(); c.moveTo(x, y); c.lineTo(x + .55, y + 1.1); c.lineTo(x + .2, y + 1.1); c.lineTo(x + .2, y + 2.2); c.lineTo(x - .2, y + 2.2); c.lineTo(x - .2, y + 1.1); c.lineTo(x - .55, y + 1.1); c.fill(); }
        A.roadText(c, '급경사', a + 1.8, 7.8, 2.5, 1.5, '#f3f2ea', 3);
      } else if (th === 'street' || th === 'title' || th === 'night') {
        c.fillStyle = '#f0c93a'; if (st.mid) { for (const d of [-.14, .06]) c.fillRect(st.mid + d, V.y0, .09, V.y1 - V.y0); }
        c.fillStyle = '#f3f2ea';
      }
      if (th === 'street' && !st.endless) A.roadText(c, '천천히', 7.6, 4.2, 2.3, 1.9, '#f3f2ea', 3);
      if (th === 'night' && !st.endless) { c.fillStyle = '#e9e7dd'; for (let y = Math.floor(V.y0); y < V.y1; y += 2.4) c.fillRect(8.1, y, .1, 1.2); A.roadText(c, '일방통행', 6.2, 4.4, 2.5, 1.7, '#e9e7dd', 3); }
      if (th === 'alley' && !st.endless) A.roadText(c, '주차금지', 5, 3.6, 2.3, 1.7, '#f0d765', 3);
      if (th === 'alley' || k) {
        blocks(c, V, V.x0 - 1, a, r, 1); blocks(c, V, b, V.x1 + 1, r, -1);
        c.fillStyle = 'rgba(12,16,24,.24)'; c.fillRect(a, V.y0, .5, V.y1 - V.y0);
      } else {
        sidewalk(c, Math.max(V.x0, a - 2), a, V, r, th !== 'night'); sidewalk(c, b, Math.min(V.x1, b + 2), V, r, th !== 'night'); curbLine(c, a, V, -1); curbLine(c, b, V, 1);
        if (V.x0 < a - 2) blocks(c, V, V.x0 - 1, a - 2, r, 1); if (V.x1 > b + 2) blocks(c, V, b + 2, V.x1 + 1, r, -1);
        const tc = th === 'night' ? ['#2f6a45', '#3b7a50', '#4b8c5e'] : ['#d9962c', '#e6a93b', '#f0bf58'];
        for (let y = V.y0 + 1.5; y < V.y1; y += 5.4) { A.tree(c, a - 1.15, y + r(), .85, r, tc); A.tree(c, b + 1.2, y + 2 + r(), .85, r, tc); }
      }
      // 주차구획선
      if (st.slot && th !== 'title') { const s = st.slot, x = s.x - s.w / 2; c.fillStyle = 'rgba(243,242,234,.9)'; c.fillRect(s.x < (a + b) / 2 ? x + s.w : x - .08, V.y0, .08, V.y1 - V.y0); }
    }
    // 단지 입구 막음 표시(플레이 영역 양 끝)
    const vertical = !!st.road;
    if (th !== 'title') { const put = (x, y, h) => { c.save(); c.translate(x, y); if (h) c.rotate(Math.PI / 2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-.7 + .1, .02, 1.4, .24); c.fillStyle = '#f3f2ea'; c.fillRect(-.7, -.12, 1.4, .24); c.fillStyle = '#e0572a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-.7 + i * .38, .12); c.lineTo(-.52 + i * .38, -.12); c.lineTo(-.34 + i * .38, -.12); c.lineTo(-.52 + i * .38, .12); c.fill(); } c.restore(); };
      if (vertical) for (let x = st.road[0] + 1; x < st.road[1] - .5; x += 1.9) { put(x, -.35); put(x, H + .35); }
      else { const y0 = th === 'tower' ? 7.8 : st.rows[0].y + 5.4, y1 = th === 'tower' ? 13.6 : st.rows[1] ? st.rows[1].y - .2 : H - 1.2; for (let y = y0 + .8; y < y1; y += 1.9) { if (!(th === 'base' && !st.endless)) { put(-.35, y, 1); put(W + .35, y, 1); } } } }
    for (const o of st.obs) if (!o.type && o.kind !== 'planter') prop(c, o, r);
    for (const o of st.obs) if (o.type && !o.neutral) A.car(c, o);
  };
  function sidewalkH(c, V, y0, y1) { c.fillStyle = '#b58272'; c.fillRect(V.x0, y0, V.x1 - V.x0, y1 - y0); c.fillStyle = 'rgba(40,30,30,.16)'; for (let y = y0; y < y1; y += .3) c.fillRect(V.x0, y, V.x1 - V.x0, .025); for (let x = Math.floor(V.x0); x < V.x1; x += .6) c.fillRect(x, y0, .025, y1 - y0); c.fillStyle = '#d6d5cd'; c.fillRect(V.x0, y0, V.x1 - V.x0, .22); }
  function blocksH(c, V, y, r) { let x = V.x0 - 2; while (x < V.x1) { const w = 6 + r() * 3; roof(c, x, y, w - .5, Math.max(6, V.y1 - y + 1), r, 1); x += w; } }
  A.rr = R;
})();
