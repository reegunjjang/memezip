'use strict';
/* 화면 속 화면: 전부 캔버스로 직접 그립니다. */
(function () {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const S = DP.scenes = {};

  /* 크기에 맞춰 해상도를 조절하는 캔버스 */
  S.fit = function (cv) {
    const r = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return null;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
    return { g, w, h };
  };
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  S.rr = rr;

  /* ---------- 숏폼 1: 슬라임 자르기 ---------- */
  const SL = [['#ff8fb8', '#ff5f97', '#ffe3ee', '#ffd6c9'], ['#6fe3c4', '#25bd97', '#dcfff5', '#fff0b8'], ['#ffc84a', '#ff9d1c', '#fff3cf', '#cfeeff']];
  function slime(g, w, h, t, seed) {
    const c = SL[seed % 3];
    g.fillStyle = c[3]; g.fillRect(0, 0, w, h);
    const ty = h * .74; g.fillStyle = '#f7f3ea'; g.fillRect(0, ty, w, h - ty); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, ty, w, 3);
    const n = 6, x0 = w * .1, sw = w * .7 / n, sh = Math.min(h * .46, w * .95), cut = t / .95;
    for (let k = 0; k < n; k++) {
      const i = n - 1 - k, done = clamp(cut - k - .5, 0, 9), fall = ease(done / .7), cutting = clamp(1 - Math.abs(cut - k - .5) * 3, 0, 1);
      g.save();
      const wob = Math.sin(done * 9) * Math.exp(-done * 3) * .06;
      g.translate(x0 + i * sw + sw + fall * sw * .55, ty + 4); g.rotate(fall * .16 + wob); g.scale(1 + wob, 1 - cutting * .06 - wob);
      const gr = g.createLinearGradient(0, -sh, 0, 0); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      g.fillStyle = gr; rr(g, -sw, -sh, sw + (done ? -2 : .6), sh, done ? 5 : 1); g.fill();
      g.fillStyle = c[2]; g.globalAlpha = .75; rr(g, -sw + 2, -sh + 3, sw - 5, sh * .09, 4); g.fill();
      for (let j = 0; j < 7; j++) { g.globalAlpha = .85; g.fillStyle = j % 2 ? '#fff' : c[2]; g.beginPath(); g.arc(-sw + 4 + rnd(i * 9 + j) * (sw - 9), -sh * (.12 + rnd(i * 5 + j * 3) * .8), 1 + rnd(j + i) * 2.2, 0, TAU); g.fill(); }
      g.restore();
    }
    const k = Math.min(Math.floor(cut), n - 1), p = cut < n ? cut - k : 1, down = Math.sin(clamp(p, 0, 1) * Math.PI);
    const kx = x0 + (n - 1 - k) * sw, ky = ty - sh - h * .16 + down * (sh + h * .13);
    g.save(); g.translate(kx, ky); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(4, -h * .3, 6, h * .32);
    g.fillStyle = '#e9edf2'; g.beginPath(); g.moveTo(-3, -h * .5); g.lineTo(9, -h * .5); g.lineTo(9, -6); g.lineTo(-1, 3); g.closePath(); g.fill();
    g.fillStyle = '#b5bfca'; g.fillRect(6, -h * .5, 3, h * .5 - 6); g.restore();
  }
  /* ---------- 숏폼 2: 유압프레스 ---------- */
  function press(g, w, h, t, seed) {
    const c = [['#ff5a3c', '#ffb199'], ['#2f7bff', '#a9cbff'], ['#27b45f', '#a8ebc2']][seed % 3];
    g.fillStyle = '#39414d'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c333d'; for (let i = 0; i < 5; i++) g.fillRect(w * (.05 + i * .22), 0, w * .03, h);
    const ty = h * .78, cyc = (t % 3) / 3, d = cyc < .55 ? ease(cyc / .55) : cyc < .8 ? 1 : 1 - ease((cyc - .8) / .2), R = Math.min(w * .22, h * .2);
    const top = ty - R * 2.6 + d * R * 2.1, objH = Math.min(R * 2, ty - top), sq = objH / (R * 2), wide = R / Math.sqrt(Math.max(sq, .16));
    if (d > .5) for (let i = 0; i < 12; i++) { const a = (d - .5) * 2, dir = i % 2 ? 1 : -1, l = wide + rnd(i + seed) * w * .22 * a; g.fillStyle = i % 3 ? c[0] : c[1]; rr(g, w / 2 + (dir > 0 ? 0 : -l), ty - 5 - rnd(i * 3) * objH * .8, l, 6 + rnd(i) * 5, 6); g.fill(); }
    g.fillStyle = c[0]; g.beginPath(); g.ellipse(w / 2, ty - objH / 2, wide, objH / 2, 0, 0, TAU); g.fill();
    g.fillStyle = c[1]; g.beginPath(); g.ellipse(w / 2 - wide * .35, ty - objH * .7, wide * .25, objH * .12, -.3, 0, TAU); g.fill();
    g.fillStyle = '#8d99a8'; g.fillRect(0, ty, w, h - ty); g.fillStyle = '#c7d0da'; g.fillRect(0, ty, w, 5);
    g.fillStyle = '#c7d0da'; g.fillRect(w / 2 - w * .08, 0, w * .16, top); g.fillStyle = '#97a3b1'; g.fillRect(w / 2 + w * .02, 0, w * .06, top);
    g.fillStyle = '#ffd400'; g.fillRect(w * .16, top - h * .07, w * .68, h * .07); g.fillStyle = '#1c2128';
    for (let i = 0; i < 6; i++) { const x = w * .16 + i * w * .68 / 6; g.beginPath(); g.moveTo(x, top); g.lineTo(x + w * .05, top - h * .07); g.lineTo(x + w * .1, top - h * .07); g.lineTo(x + w * .05, top); g.fill(); }
  }
  S.feed = function (cv, t) {
    const f = S.fit(cv); if (!f) return 0; const { g, w, h } = f, L = 6.6, n = Math.floor(t / L), p = t - n * L, sw = ease((p - (L - .45)) / .45);
    const draw = (i, tt) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); (i % 2 ? press : slime)(g, w, h, tt, i >> 1); g.restore(); };
    g.save(); g.translate(0, -sw * h); draw(n, p); g.restore();
    if (sw > 0) { g.save(); g.translate(0, h - sw * h); draw(n + 1, 0); g.restore(); }
    return n;
  };

  /* ---------- 숏폼 아래쪽: 지하철 질주 ---------- */
  const LINE = ['#00a84d', '#ef7c1c', '#00a5de', '#c8102e'];
  let px = 0, pAir = 0;
  S.subway = function (cv, t, dt) {
    const f = S.fit(cv); if (!f) return; const { g, w, h } = f, hy = h * .3, cx = w / 2, D = t * 9;
    const P = (x, z) => { const s = 1 / (1 + Math.max(z, -.6) * .32); return [cx + x * w * .36 * s, hy + (h * 1.02 - hy) * s, s]; };
    const quad = (a, b, c, d, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
    const sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, '#4db8ff'); sky.addColorStop(1, '#ffe9c2'); g.fillStyle = sky; g.fillRect(0, 0, w, hy + 1);
    for (let i = 0; i < 14; i++) { const bw = w / 11, bx = i * bw - (t * 3 % bw), bh = hy * (.25 + rnd(i) * .5); g.fillStyle = i % 2 ? '#7f97b8' : '#93a9c6'; g.fillRect(bx, hy - bh, bw - 2, bh); }
    g.fillStyle = '#c9a26a'; g.fillRect(0, hy, w, h - hy);
    quad(P(-2.9, 60), P(-1.6, 60), P(-1.6, -.4), P(-3.6, -.4), '#6fbf5a'); quad(P(1.6, 60), P(2.9, 60), P(3.6, -.4), P(1.6, -.4), '#6fbf5a');
    for (let l = -1; l <= 1; l++) {
      for (let i = 16; i >= 0; i--) { const z = i * 1.5 - D % 1.5; if (z < -.5) continue; quad(P(l - .42, z + .35), P(l + .42, z + .35), P(l + .42, z), P(l - .42, z), '#8a6238'); }
      for (const o of [-.26, .26]) quad(P(l + o - .015, 40), P(l + o + .015, 40), P(l + o + .03, -.4), P(l + o - .03, -.4), '#e6edf3');
    }
    const gap = 11, first = Math.ceil((D - 5) / gap); let tgt = 0;
    const free = n => Math.floor(rnd(n * 3 + 1) * 3) - 1;
    for (let n = first; n < first + 2; n++) if (n * gap - D > -3.4) { tgt = free(n); break; }
    px += (tgt - px) * Math.min(1, dt * 9); pAir = Math.abs(tgt - px) > .1 ? Math.min(1, pAir + dt * 6) : Math.max(0, pAir - dt * 6);
    let drew = false;
    const hero = () => {
      drew = true; const [x, y, s] = P(px, .9), u = h * .058 * s * 1.3, r = Math.sin(t * 16), by = y - pAir * u * 1.2; g.save(); g.translate(x, by);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, pAir * u * 1.2, u * 1.3, u * .3, 0, 0, TAU); g.fill();
      g.strokeStyle = '#22314f'; g.lineWidth = u * .62; g.lineCap = 'round'; g.beginPath(); g.moveTo(-u * .4, -u * 1.7); g.lineTo(-u * .5, -u * (.3 + Math.max(0, r) * .8)); g.moveTo(u * .4, -u * 1.7); g.lineTo(u * .5, -u * (.3 + Math.max(0, -r) * .8)); g.stroke();
      g.strokeStyle = '#e8001c'; g.lineWidth = u * .5; g.beginPath(); g.moveTo(-u * .9, -u * 3.2); g.lineTo(-u * 1.5, -u * (2.4 + r * .5)); g.moveTo(u * .9, -u * 3.2); g.lineTo(u * 1.5, -u * (2.4 - r * .5)); g.stroke();
      g.fillStyle = '#ff2740'; rr(g, -u, -u * 3.8, u * 2, u * 2.3, u * .5); g.fill(); g.fillStyle = '#ffd400'; rr(g, -u * .62, -u * 3.5, u * 1.24, u * 1.5, u * .3); g.fill();
      g.fillStyle = '#2a1b14'; g.beginPath(); g.arc(0, -u * 4.6, u * .95, 0, TAU); g.fill(); g.fillStyle = '#fff'; rr(g, -u, -u * 5.1, u * 2, u * .45, u * .2); g.fill(); g.restore();
    };
    for (let n = first + 3; n >= first; n--) {
      const z = n * gap - D, f0 = free(n);
      if (z < .9 && !drew) hero();
      for (let l = -1; l <= 1; l++) {
        if (l === f0) { for (let c = 4; c >= 0; c--) { const zz = z + c * 1.1 - 2; if (zz < 1 || zz > 34) continue; const [x, y, s] = P(l, zz), r = h * .05 * s; g.fillStyle = '#c98500'; g.beginPath(); g.ellipse(x, y - r * 2, r * Math.abs(Math.cos(t * 5 + c)) + 1, r, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd93b'; g.beginPath(); g.ellipse(x - 1, y - r * 2, r * .8 * Math.abs(Math.cos(t * 5 + c)) + .6, r * .8, 0, 0, TAU); g.fill(); } continue; }
        if (z < -.55 || z > 36) continue;
        const col = LINE[(n + l + 40) % 4], a = P(l - .4, z), b = P(l + .4, z), A2 = P(l - .4, z + 7), B2 = P(l + .4, z + 7), H = h * .5, up = (p, k) => [p[0], p[1] - H * p[2] * (k || 1)];
        quad(up(A2), up(B2), up(b), up(a), '#dfe6ec');
        if (l > px - .2) quad(up(A2), up(a), a, A2, '#a9b6c1'); if (l < px + .2) quad(up(b), up(B2), B2, b, '#a9b6c1');
        const fw = b[0] - a[0], ft = up(a)[1], fh = a[1] - ft; g.fillStyle = '#f3f6f8'; rr(g, a[0], ft, fw, fh, fw * .1); g.fill();
        g.fillStyle = col; g.fillRect(a[0], ft + fh * .56, fw, fh * .16); g.fillRect(a[0], ft + fh * .04, fw, fh * .06);
        g.fillStyle = '#1d2733'; rr(g, a[0] + fw * .1, ft + fh * .16, fw * .8, fh * .34, fw * .06); g.fill();
        g.fillStyle = '#fff6c9'; for (const q of [.2, .8]) { g.beginPath(); g.arc(a[0] + fw * q, ft + fh * .84, fw * .07, 0, TAU); g.fill(); }
      }
    }
    if (!drew) hero();
  };

  /* ---------- 떡상 차트 (한국식: 상승 빨강, 하락 파랑) ---------- */
  const C = S.coin = { k: [], p: 1000, acc: 0, bias: 0 };
  for (let i = 0; i < 34; i++) stepCoin();
  function stepCoin() { const o = C.p, v = o * .05, c = Math.max(50, o + (Math.random() - .44 + C.bias) * v * 2); C.k.push([o, c, Math.max(o, c) + Math.random() * v * .6, Math.min(o, c) - Math.random() * v * .6]); if (C.k.length > 34) C.k.shift(); C.p = c; if (C.p > 9e6) { const m = 1000 / C.p; C.k = C.k.map(a => a.map(x => x * m)); C.p = 1000; } }
  S.chart = function (cv, dt) {
    C.acc += dt; while (C.acc > .4) { C.acc -= .4; stepCoin(); }
    const f = S.fit(cv); if (!f) return; const { g, w, h } = f; g.fillStyle = '#10151d'; g.fillRect(0, 0, w, h);
    let hi = -1e9, lo = 1e9; for (const a of C.k) { hi = Math.max(hi, a[2]); lo = Math.min(lo, a[3]); } const Y = v => 6 + (h - 12) * (1 - (v - lo) / (hi - lo || 1)), bw = (w - 6) / C.k.length;
    g.fillStyle = '#1d2530'; for (let i = 1; i < 4; i++) g.fillRect(0, h * i / 4, w, 1);
    C.k.forEach((a, i) => { const x = 3 + i * bw, up = a[1] >= a[0]; g.fillStyle = up ? '#ff3b4e' : '#3d8bff'; g.fillRect(x + bw / 2 - .75, Y(a[2]), 1.5, Y(a[3]) - Y(a[2])); g.fillRect(x + 1, Math.min(Y(a[0]), Y(a[1])), Math.max(2, bw - 2), Math.max(1.5, Math.abs(Y(a[0]) - Y(a[1])))); });
    const y = Y(C.p); g.strokeStyle = '#ffd400'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]);
  };
  S.coinPct = () => Math.round((C.p / C.k[0][0] - 1) * 100);

  /* ---------- 라이브 방송인 ---------- */
  S.live = function (cv, t, hype) {
    const f = S.fit(cv); if (!f) return; const { g, w, h } = f, u = Math.min(w / 5.4, h / 4.6), b = Math.sin(t * (3 + hype * 4)) * u * (.05 + hype * .1);
    g.fillStyle = '#17324a'; g.fillRect(0, 0, w, h); g.fillStyle = '#20476a'; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) g.fillRect(i * w / 9, j * h / 5, w / 9, h / 5);
    g.save(); g.translate(w / 2, h * .62 + b);
    g.fillStyle = '#e8e8ea'; rr(g, -u * 1.5, u * .3, u * 3, u * 3, u * .8); g.fill(); g.fillStyle = '#e8001c'; g.fillRect(-u * 1.5, u * 1.1, u * 3, u * .3);
    const up = hype * u * 1.3; g.strokeStyle = '#ffcf9f'; g.lineWidth = u * .42; g.lineCap = 'round'; g.beginPath(); g.moveTo(-u * 1.5, u * 1.2); g.lineTo(-u * 1.95, u * .7 - up); g.moveTo(u * 1.5, u * 1.2); g.lineTo(u * 1.95, u * .7 - up); g.stroke();
    g.fillStyle = '#ffcf9f'; g.fillRect(-u * .3, -u * .1, u * .6, u * .6); rr(g, -u * .95, -u * 1.75, u * 1.9, u * 2, u * .85); g.fill();
    g.fillStyle = '#2b1d17'; g.beginPath(); g.moveTo(-u, -u * .95); g.quadraticCurveTo(-u * 1.05, -u * 2.1, 0, -u * 2.05); g.quadraticCurveTo(u * 1.05, -u * 2.1, u, -u * .95); g.lineTo(u * .6, -u * 1.35); g.lineTo(u * .2, -u * 1.1); g.lineTo(-u * .3, -u * 1.4); g.closePath(); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = u * .18; g.beginPath(); g.arc(0, -u * .95, u * 1.1, Math.PI, 0); g.stroke(); g.fillStyle = '#ffd400'; rr(g, -u * 1.3, -u * 1.1, u * .42, u * .75, u * .15); g.fill(); rr(g, u * .88, -u * 1.1, u * .42, u * .75, u * .15); g.fill();
    const e = u * (.13 + hype * .13); for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * u * .4, -u * .75, e * 1.5, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(s * u * .4, -u * .75, e * .8, 0, TAU); g.fill(); }
    g.fillStyle = '#7c1420'; g.beginPath(); g.ellipse(0, -u * .2, u * (.2 + hype * .14), u * (.06 + hype * .24 + Math.abs(Math.sin(t * 7)) * .06), 0, 0, TAU); g.fill();
    if (hype > .5) { g.fillStyle = '#5ec8ff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * u * .55, -u * (.42 - (t * 1.4 % 1) * .5), u * .08, u * .14, 0, 0, TAU); g.fill(); } }
    g.restore();
  };

  /* ---------- 룰렛 ---------- */
  S.wheel = function (cv) {
    const g = cv.getContext('2d'), R = cv.width / 2, n = DP.WHEEL.length, col = ['#1b1b1b', '#e8001c', '#fee500', '#0a7cff', '#1b1b1b', '#00a84d', '#ff7a00', '#00a84d']; g.clearRect(0, 0, 2 * R, 2 * R); g.save(); g.translate(R, R);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - .5) * TAU / n; g.fillStyle = col[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - 18, a, a + TAU / n); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
      g.save(); g.rotate(i * TAU / n); g.fillStyle = i === 2 ? '#2b1d17' : '#fff'; g.font = '38px DPDisplay, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const p = DP.WHEEL[i].t.split(' '); p.forEach((s, j) => g.fillText(s, 0, -R * .68 + j * 38)); g.restore();
    }
    g.strokeStyle = '#8f0011'; g.lineWidth = 18; g.beginPath(); g.arc(0, 0, R - 11, 0, TAU); g.stroke(); g.fillStyle = '#ffd400'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(Math.cos(i * TAU / 16 + .2) * (R - 11), Math.sin(i * TAU / 16 + .2) * (R - 11), 5, 0, TAU); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.fillStyle = '#e8001c'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.restore();
  };
})();
