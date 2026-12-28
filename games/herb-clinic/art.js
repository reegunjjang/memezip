/* 그림: 약재 조각, 약장, 약저울, 약탕기, 봉지, 손님. 전부 코드로 그립니다. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const C = {
    lacquer: '#3f1a16', frame: '#54241c', wood: '#94502f', woodHi: '#ad6540', woodLo: '#7a3f25',
    wall: '#cfe0d8', wallLo: '#b9d0c5', paper: '#fbf8ee', paperLo: '#e6dfca', ink: '#231a17',
    red: '#c4301c', brass: '#e0ab3e', brassLo: '#a87420', jade: '#1f7a63', brew: '#5b2c14'
  };
  const SIGN = '"HC Sign","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo",Batang,serif';
  const TEXT = '"HC Text","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

  function rng(seed) { let s = (seed * 9301 + 49297) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function blob(g, r, rand, wob, sx, sy) {
    const n = 9, p = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (1 - wob / 2 + rand() * wob); p.push([Math.cos(a) * k * (sx || 1), Math.sin(a) * k * (sy || 1)]); }
    g.beginPath();
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) { const z = p[n - 1]; g.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } g.quadraticCurveTo(a[0], a[1], mx, my); }
    g.closePath();
  }

  /* 약재 한 조각. 반지름 약 20 단위로 그림 */
  const DRAW = {
    gamcho: function (g, R) {
      blob(g, 18, R, 0.12, 1, 0.72); g.fillStyle = '#8a5a26'; g.fill();
      blob(g, 15.4, R, 0.1, 1, 0.72); g.fillStyle = '#efc451'; g.fill();
      g.strokeStyle = '#c8922d'; g.lineWidth = 1.2;
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R(); g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 2.2); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 8.6); g.stroke(); }
    },
    danggwi: function (g, R) {
      blob(g, 19, R, 0.4); g.fillStyle = '#7d5a3a'; g.fill();
      blob(g, 15.5, R, 0.36); g.fillStyle = '#ead9b4'; g.fill();
      blob(g, 6.5, R, 0.4); g.fillStyle = '#c7a06a'; g.fill();
    },
    hwanggi: function (g, R) {
      g.rotate(-0.5); rr(g, -20, -6, 40, 12, 5); g.fillStyle = '#b98f4d'; g.fill();
      rr(g, -18.5, -4, 37, 8, 3.5); g.fillStyle = '#f6e6ad'; g.fill();
      g.strokeStyle = '#dcbf72'; g.lineWidth = 1.2;
      [-1.6, 1.6].forEach(function (y) { g.beginPath(); g.moveTo(-16, y); g.quadraticCurveTo(0, y + R() * 2 - 1, 16, y); g.stroke(); });
    },
    gyepi: function (g, R) {
      g.rotate(0.35); rr(g, -20, -9, 40, 18, 8); g.fillStyle = '#7a3a1c'; g.fill();
      rr(g, -19, -8.5, 38, 8, 5); g.fillStyle = '#a6562b'; g.fill();
      g.fillStyle = '#53230f'; g.beginPath(); g.ellipse(18, 0, 4, 8.6, 0, 0, TAU); g.fill();
      g.strokeStyle = '#c9814a'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(18, 0, 2, 4.8, 0, 0.4, 5.4); g.stroke();
    },
    saenggang: function (g, R) {
      g.fillStyle = '#b98a4c';
      [[-8, 2, 11], [6, -3, 12], [13, 7, 7], [-2, -9, 6]].forEach(function (c) { g.beginPath(); g.ellipse(c[0], c[1], c[2], c[2] * 0.82, R(), 0, TAU); g.fill(); });
      g.fillStyle = '#f3dc86'; g.beginPath(); g.ellipse(4, -2, 9, 7, 0.2, 0, TAU); g.fill();
      g.strokeStyle = '#d6b455'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(4, -2, 5.4, 4, 0.2, 0, TAU); g.stroke();
    },
    daechu: function (g, R) {
      g.rotate(0.3); g.beginPath(); g.ellipse(0, 0, 18, 13, 0, 0, TAU); g.fillStyle = '#8f2016'; g.fill();
      g.beginPath(); g.ellipse(-2, -3, 13, 7, -0.1, 0, TAU); g.fillStyle = '#b8352a'; g.fill();
      g.strokeStyle = '#6a130c'; g.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { const y = -7 + i * 4.6; g.beginPath(); g.moveTo(-11 + R() * 4, y); g.quadraticCurveTo(0, y + 4 * R(), 10 - R() * 4, y + 1); g.stroke(); }
    },
    insam: function (g, R) {
      g.strokeStyle = '#c79c5a'; g.lineCap = 'round';
      function limb(w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-15, -3); g.quadraticCurveTo(-4, -5, 2, 0); g.moveTo(2, 0); g.quadraticCurveTo(10, 3, 19, 10); g.moveTo(1, -1); g.quadraticCurveTo(10, -6, 19, -8); g.stroke(); }
      limb(10, '#c08f4c'); limb(7.4, '#f4dfae');
      g.strokeStyle = '#d9b777'; g.lineWidth = 1.2; [-11, -7, -3].forEach(function (x) { g.beginPath(); g.moveTo(x, -6.5); g.lineTo(x + 1, -0.5); g.stroke(); });
    },
    jinpi: function (g, R) {
      g.rotate(R() * 0.5); g.beginPath(); g.moveTo(-18, 8); g.quadraticCurveTo(-10, -16, 8, -13); g.quadraticCurveTo(20, -10, 18, 3); g.quadraticCurveTo(10, -4, 2, -1); g.quadraticCurveTo(-8, 2, -18, 8); g.closePath();
      g.fillStyle = '#e07b1f'; g.fill();
      g.beginPath(); g.moveTo(-18, 8); g.quadraticCurveTo(-8, -1, 2, -4); g.quadraticCurveTo(11, -7, 18, 3); g.quadraticCurveTo(10, -3, 2, 0); g.quadraticCurveTo(-8, 3, -18, 8); g.fillStyle = '#ffe0ac'; g.fill();
      g.fillStyle = '#b95d10'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-8 + R() * 20, -11 + R() * 5, 0.9, 0, TAU); g.fill(); }
    },
    jakyak: function (g, R) {
      blob(g, 17, R, 0.1, 1, 0.9); g.fillStyle = '#b77f74'; g.fill();
      blob(g, 14.8, R, 0.08, 1, 0.9); g.fillStyle = '#f7e3da'; g.fill();
      g.strokeStyle = '#dfb3a6'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * 13, Math.sin(a) * 11.5); g.stroke(); }
    },
    cheongung: function (g, R) {
      function wing(k, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 12 * k); g.bezierCurveTo(-8 * k, 6 * k, -24 * k, 10 * k, -19 * k, -4 * k); g.bezierCurveTo(-17 * k, -18 * k, -4 * k, -14 * k, 0, -6 * k); g.bezierCurveTo(4 * k, -14 * k, 17 * k, -18 * k, 19 * k, -4 * k); g.bezierCurveTo(24 * k, 10 * k, 8 * k, 6 * k, 0, 12 * k); g.fill(); }
      wing(1, '#6f5236'); wing(0.84, '#d8bd8b'); g.fillStyle = '#a98552';
      for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-11 + R() * 22, -7 + R() * 9, 1.3, 0, TAU); g.fill(); }
    },
    omija: function (g, R) {
      [[-6, 3], [6, 4], [0, -6]].forEach(function (p) {
        g.fillStyle = '#6d0f1e'; g.beginPath(); g.arc(p[0], p[1], 7.6, 0, TAU); g.fill();
        g.fillStyle = '#a81c33'; g.beginPath(); g.arc(p[0] - 1, p[1] - 1.4, 5.6, 0, TAU); g.fill();
        g.fillStyle = '#ef8d96'; g.beginPath(); g.arc(p[0] - 2.8, p[1] - 3.4, 1.4, 0, TAU); g.fill();
      });
    },
    gugija: function (g, R) {
      [[-5, -4, 0.5], [5, 5, 0.9]].forEach(function (p) {
        g.save(); g.translate(p[0], p[1]); g.rotate(p[2]);
        g.fillStyle = '#b52a10'; g.beginPath(); g.ellipse(0, 0, 11, 5.6, 0, 0, TAU); g.fill();
        g.fillStyle = '#f0582d'; g.beginPath(); g.ellipse(-0.6, -1, 8.6, 3.4, 0, 0, TAU); g.fill();
        g.restore();
      });
    }
  };
  const cache = {};
  function sprite(id, v) {
    const k = id + (v % 4);
    if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.translate(48, 48); g.scale(2, 2);
    DRAW[id](g, rng((v % 4) * 77 + id.length * 13 + 5));
    return (cache[k] = c);
  }
  const FLIP = [0, 1.1, 2.4, 3.9, 5.2];
  function herb(g, id, x, y, s, v) {
    g.save(); g.translate(x, y); g.rotate(FLIP[v % 5]); g.drawImage(sprite(id, v), -s * 1.2, -s * 1.2, s * 2.4, s * 2.4); g.restore();
  }
  // 더미: i번째 조각 위치 (-1..1, 아래 0 에서 위로 음수)
  const HEAP = (function () {
    const R = rng(41), a = []; let i = 0, layer = 0;
    while (i < 70) { const n = Math.max(3, 9 - layer); for (let j = 0; j < n && i < 70; j++, i++) a.push([((j + 0.5) / n * 2 - 1) * (1 - layer * 0.105) * 0.94 + (R() - 0.5) * 0.12, -layer * 0.17 - R() * 0.06]); layer++; }
    return a;
  })();

  function grain(g, x, y, w, h, seed, col) {
    const R = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = col; g.lineWidth = 1;
    const n = Math.max(3, Math.round(h / 9));
    for (let i = 0; i < n; i++) { const yy = y + (i + R()) * h / n; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + (R() - 0.5) * 8, x + w * 0.65, yy + (R() - 0.5) * 8, x + w, yy + (R() - 0.5) * 5); g.stroke(); }
    g.restore();
  }

  /* 서랍 앞판 */
  function drawerFace(g, x, y, w, h, label, o) {
    o = o || {};
    rr(g, x, y, w, h, 3); g.fillStyle = o.hot ? C.woodHi : C.wood; g.fill();
    grain(g, x + 2, y + 2, w - 4, h - 4, Math.round(x * 3 + y * 7), 'rgba(63,26,22,.17)');
    g.fillStyle = 'rgba(255,214,160,.34)'; g.fillRect(x + 2, y + 1, w - 4, 2);
    g.fillStyle = 'rgba(40,12,8,.35)'; g.fillRect(x + 1, y + h - 3, w - 2, 3);
    const flat = h < 56 && w > h * 1.25;
    const fs = flat ? Math.min(h * 0.44, (w - 34) / (label.length + 0.7)) : Math.min(h * 0.32, w * (label.length > 2 ? 0.235 : 0.27), 42), lw = Math.min(w - 12, fs * (label.length + 0.9)), lh = fs * 1.5, ly = flat ? y + (h - lh) / 2 : y + h * 0.12, mx = flat ? x + 5 + lw / 2 : x + w / 2;
    g.fillStyle = C.lacquer; g.fillRect(mx - lw / 2 - 2, ly - 2, lw + 4, lh + 4);
    g.fillStyle = o.done ? '#d9e8dc' : C.paper; g.fillRect(mx - lw / 2, ly, lw, lh);
    g.fillStyle = C.ink; g.font = '700 ' + fs + 'px ' + SIGN; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, mx, ly + lh * 0.52);
    const rx = flat ? x + w - 13 : x + w / 2, ry = flat ? y + h / 2 + 2 : Math.min(y + h - 9, ly + lh + h * 0.17), r = flat ? 6 : Math.min(h * 0.11, 14);
    g.fillStyle = C.brassLo; g.beginPath(); g.arc(rx, ry - r * 0.7, r * 0.55, 0, TAU); g.fill();
    g.strokeStyle = C.brass; g.lineWidth = Math.max(2, r * 0.36); g.beginPath(); g.arc(rx, ry, r, 0, TAU); g.stroke();
    if (o.done) {
      g.strokeStyle = C.jade; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + w - 19, y + h - 13); g.lineTo(x + w - 14, y + h - 8); g.lineTo(x + w - 6, y + h - 19); g.stroke();
    }
    if (o.focus) { g.strokeStyle = '#fff'; g.lineWidth = 3; rr(g, x + 1.5, y + 1.5, w - 3, h - 3, 3); g.stroke(); }
  }

  /* 약탕기 몸통. (x,y) 는 몸통 중심, r 은 반지름 */
  function pot(g, x, y, r, o) {
    o = o || {};
    g.save(); g.translate(x, y); g.rotate(o.tilt || 0);
    // 손잡이
    g.strokeStyle = '#6b3a20'; g.lineWidth = r * 0.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 0.8, -r * 0.12); g.lineTo(r * 1.52, -r * 0.42); g.stroke();
    g.strokeStyle = '#8d5230'; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(r * 0.9, -r * 0.22); g.lineTo(r * 1.46, -r * 0.46); g.stroke();
    // 주둥이
    g.fillStyle = '#6b3a20'; g.beginPath(); g.moveTo(-r * 0.78, -r * 0.05); g.lineTo(-r * 1.32, -r * 0.56); g.lineTo(-r * 1.12, -r * 0.66); g.lineTo(-r * 0.6, -r * 0.5); g.closePath(); g.fill();
    // 몸통
    function body() { g.beginPath(); g.moveTo(-r * 0.6, -r * 0.74); g.bezierCurveTo(-r * 1.22, -r * 0.42, -r * 1.16, r * 0.62, -r * 0.62, r * 0.82); g.lineTo(r * 0.62, r * 0.82); g.bezierCurveTo(r * 1.16, r * 0.62, r * 1.22, -r * 0.42, r * 0.6, -r * 0.74); g.closePath(); }
    body(); g.fillStyle = '#7f4526'; g.fill();
    g.save(); body(); g.clip();
    g.fillStyle = '#5c2e19'; g.fillRect(-r * 1.3, r * 0.3, r * 2.6, r);
    g.fillStyle = '#94552f'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.28, r * 0.62, r * 0.42, -0.4, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,226,178,.55)'; g.beginPath(); g.ellipse(-r * 0.52, -r * 0.32, r * 0.09, r * 0.26, 0.45, 0, TAU); g.fill();
    g.fillStyle = '#e8d9b4'; g.font = '700 ' + r * 0.6 + 'px ' + SIGN; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('藥', r * 0.12, r * 0.02);
    g.restore();
    // 입구
    g.fillStyle = '#4b2413'; g.beginPath(); g.ellipse(0, -r * 0.74, r * 0.64, r * 0.15, 0, 0, TAU); g.fill();
    if (o.liquid) { g.fillStyle = '#8a4a1c'; g.beginPath(); g.ellipse(0, -r * 0.72, r * 0.52, r * 0.09, 0, 0, TAU); g.fill(); }
    // 한지 뚜껑
    if (o.lid !== false) {
      const ly = -r * 0.78 - (o.lift || 0) * r, la = (o.lift || 0) * -0.35;
      g.translate(0, ly); g.rotate(la);
      g.fillStyle = C.paper; g.beginPath(); g.moveTo(-r * 0.7, r * 0.05); g.quadraticCurveTo(-r * 0.5, -r * 0.24, 0, -r * 0.26); g.quadraticCurveTo(r * 0.5, -r * 0.24, r * 0.7, r * 0.05);
      for (let i = 0; i < 7; i++) g.lineTo(r * (0.72 - i * 0.24), r * (i % 2 ? 0.1 : 0.22)); g.closePath(); g.fill();
      g.strokeStyle = C.paperLo; g.lineWidth = 1.5; [-0.36, 0, 0.36].forEach(function (k) { g.beginPath(); g.moveTo(r * k * 0.3, -r * 0.24); g.lineTo(r * k, r * 0.04); g.stroke(); });
      g.strokeStyle = C.red; g.lineWidth = r * 0.055; g.beginPath(); g.ellipse(0, r * 0.02, r * 0.66, r * 0.08, 0, 0, Math.PI); g.stroke();
    }
    g.restore();
  }

  /* 화로 */
  function stove(g, x, y, w, h) {
    g.fillStyle = '#4a4f4e'; g.beginPath(); g.moveTo(x - w * 0.5, y); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.42, y + h); g.lineTo(x - w * 0.42, y + h); g.closePath(); g.fill();
    g.fillStyle = '#5f6664'; g.fillRect(x - w * 0.54, y - h * 0.08, w * 1.08, h * 0.2);
    g.fillStyle = '#2b2f2e'; rr(g, x - w * 0.24, y + h * 0.34, w * 0.48, h * 0.42, 6); g.fill();
  }
  function flames(g, x, y, w, f, t) {
    if (f <= 0.02) return;
    const n = 7, h = w * (0.1 + f * 0.5);
    for (let pass = 0; pass < 2; pass++) {
      g.fillStyle = pass ? '#ffd45e' : '#ee6a24';
      for (let i = 0; i < n; i++) {
        const px = x + (i - (n - 1) / 2) * w / n, k = (0.62 + 0.38 * Math.sin(t * (7 + i % 3) + i * 1.9)) * (1 - Math.abs(i - 3) * 0.1), hh = h * k * (pass ? 0.55 : 1), ww = w / n * (pass ? 0.34 : 0.62);
        g.beginPath(); g.moveTo(px - ww, y); g.quadraticCurveTo(px - ww * 0.9, y - hh * 0.5, px + Math.sin(t * 9 + i) * 3, y - hh); g.quadraticCurveTo(px + ww * 0.9, y - hh * 0.45, px + ww, y); g.closePath(); g.fill();
      }
    }
  }

  /* 약포지 봉지. fold 0..1, lv 는 채운 양(1 = 정량) */
  function pouch(g, x, y, w, h, lv, fold, o) {
    o = o || {};
    const top = h * 0.2, fh = top * fold;
    g.fillStyle = 'rgba(35,26,23,.16)'; g.beginPath(); g.ellipse(x + w / 2, y + h, w * 0.54, 5, 0, 0, TAU); g.fill();
    g.fillStyle = C.paper; g.beginPath(); g.moveTo(x, y + fh * 1.0); g.lineTo(x + w, y + fh * 1.0); g.lineTo(x + w * 0.97, y + h); g.lineTo(x + w * 0.03, y + h); g.closePath(); g.fill();
    g.strokeStyle = C.paperLo; g.lineWidth = 1.5; g.stroke();
    const wx = x + w * 0.2, ww = w * 0.6, wy = y + h * 0.27, wh = h * 0.63, cap = 1.4;
    g.fillStyle = '#dfe9e2'; rr(g, wx, wy, ww, wh, 5); g.fill();
    if (lv > 0) {
      const lh = Math.min(1, lv / cap) * wh; g.save(); rr(g, wx, wy, ww, wh, 5); g.clip();
      g.fillStyle = C.brew; g.fillRect(wx, wy + wh - lh, ww, lh); g.fillStyle = '#8d4c22'; g.fillRect(wx, wy + wh - lh, ww, 3); g.restore();
    }
    if (o.line) { const ly = wy + wh - wh / cap; g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x + 3, ly); g.lineTo(x + w - 3, ly); g.stroke(); g.setLineDash([]); }
    if (fold > 0) {
      g.fillStyle = C.paperLo; g.beginPath(); g.moveTo(x - 1, y + fh); g.lineTo(x + w + 1, y + fh); g.lineTo(x + w * 0.99, y + fh + top * fold); g.lineTo(x + w * 0.01, y + fh + top * fold); g.closePath(); g.fill();
      if (fold > 0.95) { g.fillStyle = C.red; g.fillRect(x + w * 0.4, y + fh + top * 0.3, w * 0.2, top * 0.95); }
    } else {
      g.fillStyle = '#4b2413'; g.beginPath(); g.ellipse(x + w / 2, y + 1, w * 0.46, 4, 0, 0, TAU); g.fill();
    }
  }

  /* 약저울 (대저울). a: 기울기(rad), 양수면 추 쪽이 내려감 */
  function scale(g, b, a, o) {
    const fx = b.fx, fy = b.fy, L1 = b.L1, L2 = b.L2, s = b.s;
    // 받침대
    g.fillStyle = C.lacquer; g.fillRect(fx - 6 * s, fy - 34 * s, 12 * s, b.base - fy + 34 * s);
    rr(g, fx - 48 * s, b.base - 10 * s, 96 * s, 14 * s, 4); g.fill();
    // 눈금판
    const gy = fy - 30 * s, gr = 34 * s;
    g.fillStyle = C.paper; g.beginPath(); g.arc(fx, gy, gr, Math.PI, 0); g.closePath(); g.fill();
    g.strokeStyle = C.lacquer; g.lineWidth = 3 * s; g.stroke();
    g.fillStyle = o.ok ? C.jade : '#9fc4b4'; g.beginPath(); g.moveTo(fx, gy); g.arc(fx, gy, gr - 4 * s, -Math.PI / 2 - 0.13, -Math.PI / 2 + 0.13); g.closePath(); g.fill();
    g.save(); g.translate(fx, gy); g.rotate(Math.max(-1.35, Math.min(1.35, a * 4.2))); g.strokeStyle = C.red; g.lineWidth = 3.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -gr + 7 * s); g.stroke(); g.restore();
    // 저울대
    g.save(); g.translate(fx, fy); g.rotate(a);
    g.fillStyle = '#6f3a20'; g.beginPath(); g.moveTo(-L1 - 8 * s, -6 * s); g.lineTo(L2, -3 * s); g.lineTo(L2, 3 * s); g.lineTo(-L1 - 8 * s, 6 * s); g.closePath(); g.fill();
    g.fillStyle = C.brass; g.fillRect(-L1 - 11 * s, -7 * s, 8 * s, 14 * s); g.fillRect(L2 - 5 * s, -4 * s, 7 * s, 8 * s);
    for (let i = 1; i < 16; i++) { g.beginPath(); g.arc(L2 * i / 16, 0, (i % 5 ? 1.2 : 2.2) * s, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(0, 0, 6 * s, 0, TAU); g.fill();
    g.restore();
    // 추
    const wx = fx + Math.cos(a) * L2 * o.wpos, wy = fy + Math.sin(a) * L2 * o.wpos;
    g.strokeStyle = C.red; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx, wy + 26 * s); g.stroke();
    g.fillStyle = C.brassLo; g.beginPath(); g.moveTo(wx - 8 * s, wy + 26 * s); g.lineTo(wx + 8 * s, wy + 26 * s); g.lineTo(wx + 14 * s, wy + 54 * s); g.lineTo(wx - 14 * s, wy + 54 * s); g.closePath(); g.fill();
    g.fillStyle = C.brass; g.fillRect(wx - 7 * s, wy + 28 * s, 5 * s, 24 * s);
    // 접시
    const px = fx - Math.cos(a) * L1, py0 = fy - Math.sin(a) * L1, py = py0 + b.hang, pr = b.pr;
    g.strokeStyle = '#6b5a4a'; g.lineWidth = 1.6 * s;
    [-0.96, 0.96].forEach(function (k) { g.beginPath(); g.moveTo(px, py0); g.lineTo(px + pr * k, py); g.stroke(); });
    return { x: px, y: py, r: pr };
  }
  function panBack(g, p) { g.fillStyle = C.brassLo; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.17, 0, 0, TAU); g.fill(); }
  function panFront(g, p) {
    g.fillStyle = C.brass; g.beginPath(); g.moveTo(p.x - p.r, p.y); g.bezierCurveTo(p.x - p.r * 0.8, p.y + p.r * 0.46, p.x + p.r * 0.8, p.y + p.r * 0.46, p.x + p.r, p.y); g.quadraticCurveTo(p.x, p.y + p.r * 0.32, p.x - p.r, p.y); g.fill();
    g.fillStyle = '#c98f2c'; g.beginPath(); g.moveTo(p.x - p.r, p.y); g.bezierCurveTo(p.x - p.r * 0.8, p.y + p.r * 0.46, p.x + p.r * 0.8, p.y + p.r * 0.46, p.x + p.r, p.y); g.quadraticCurveTo(p.x, p.y + p.r * 0.4, p.x - p.r, p.y); g.fill();
  }
  function heap(g, p, id, n, s) { for (let i = 0; i < Math.min(n, 70); i++) herb(g, id, p.x + HEAP[i][0] * p.r * 0.72, p.y + p.r * 0.07 + HEAP[i][1] * p.r * 0.9, s, i * 3 + 1); }

  function scoop(g, x, y, s, id, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = '#7a4526'; rr(g, -78 * s, -6 * s, 52 * s, 11 * s, 5 * s); g.fill();
    if (id) for (let i = 0; i < 6; i++) herb(g, id, (-20 + i * 7) * s, (-7 - (i % 2) * 5) * s, 9 * s, i);
    g.fillStyle = '#a76a3d'; g.beginPath(); g.moveTo(-32 * s, -8 * s); g.lineTo(30 * s, -6 * s); g.quadraticCurveTo(20 * s, 15 * s, -8 * s, 14 * s); g.quadraticCurveTo(-28 * s, 12 * s, -32 * s, -8 * s); g.fill();
    g.restore();
  }

  /* 손님 SVG */
  function person(p, mood) {
    const s = p.skin, h = p.hc, e = p.extra; let o = '';
    if (p.hair === 'long') o += '<path d="M52 82c-4-52 100-52 96 0l6 72H46z" fill="' + h + '"/>';
    if (p.hair === 'bun') o += '<circle cx="100" cy="24" r="19" fill="' + h + '"/>';
    o += '<path d="M22 200c2-38 34-52 78-52s76 14 78 52z" fill="' + p.top + '"/>';
    if (e === 'hood') o += '<path d="M56 156c10 26 78 26 88 0l-10-12H66z" fill="#454d55"/><path d="M84 168v22M116 168v22" stroke="#f4f4f0" stroke-width="4" stroke-linecap="round"/>';
    if (e === 'vest') o += '<path d="M58 154 48 200h26l6-48zM142 154l10 46h-26l-6-48z" fill="#e0ab3e"/>';
    if (e === 'apron') o += '<path d="M66 152v48h68v-48l-14 10H80z" fill="#c4301c"/>';
    o += '<path d="M82 128h36v24c-4 14-32 14-36 0z" fill="' + s + '"/><path d="M82 136c10 10 26 10 36 0v8c-10 9-26 9-36 0z" fill="#231a17" opacity=".14"/>';
    if (e === 'tie') o += '<path d="M80 150l20 16 20-16 8 10-22 18-6-8-6 8-22-18z" fill="#cfd4d2"/><path d="M94 166h12l6 34H88z" fill="#c4301c"/>';
    o += '<circle cx="54" cy="92" r="10" fill="' + s + '"/><circle cx="146" cy="92" r="10" fill="' + s + '"/><path d="M54 78c0-34 92-34 92 0v24c0 48-92 48-92 0z" fill="' + s + '"/>';
    const H = {
      perm: '<g fill="' + h + '"><circle cx="58" cy="66" r="17"/><circle cx="68" cy="46" r="18"/><circle cx="90" cy="36" r="18"/><circle cx="114" cy="37" r="18"/><circle cx="134" cy="48" r="18"/><circle cx="143" cy="67" r="16"/><path d="M62 62c20-16 56-16 76 0V44H62z"/></g>',
      bowl: '<path d="M48 88C42 22 158 22 152 88l-8-8c-28 6-60 6-88 0z" fill="' + h + '"/>',
      helmet: '<path d="M46 74c0-58 108-58 108 0z" fill="' + h + '"/><path d="M42 72h116v9H42z" fill="#231a17"/><path d="M92 32h16v40H92z" fill="#fbf8ee"/>',
      bun: '<path d="M52 84c-6-60 102-60 96 0-6-20-22-28-48-30-26 2-42 10-48 30z" fill="' + h + '"/>',
      hat: '<path d="M52 66c2-46 94-46 96 0z" fill="' + h + '"/><path d="M34 64h132c4 10-136 10-132 0z" fill="#8d2012"/>',
      bald: '<path d="M52 92c-8-18 0-30 6-32-2 12-2 20-2 30zM148 92c8-18 0-30-6-32 2 12 2 20 2 30z" fill="' + h + '"/><path d="M84 42c10-4 22-4 32 0" stroke="' + h + '" stroke-width="4" fill="none" stroke-linecap="round"/>',
      side: '<path d="M52 82c-8-56 100-66 96 0-4-14-10-20-14-24-20 8-46 6-62-6-10 8-16 16-20 30z" fill="' + h + '"/>',
      scarf: '<path d="M50 76c0-58 100-58 100 0-30-14-70-14-100 0z" fill="' + h + '"/><g fill="#fbf8ee"><circle cx="78" cy="50" r="4"/><circle cx="102" cy="42" r="4"/><circle cx="124" cy="54" r="4"/></g>',
      long: '<path d="M52 90c-6-66 102-66 96 0-8-18-16-28-20-34-20 14-50 16-64 12-6 6-10 12-12 22z" fill="' + h + '"/>'
    };
    o += H[p.hair] || '';
    const sad = mood === 'bad', joy = mood === 'great';
    const brow = sad ? 'M70 84l16-6M130 84l-16-6' : joy ? 'M70 80q8-6 16 0M114 80q8-6 16 0' : 'M70 82l16-3M130 82l-16-3';
    if (p.hair !== 'helmet' && p.hair !== 'bowl') o += '<path d="' + brow + '" stroke="#4a3a32" stroke-width="4" fill="none" stroke-linecap="round"/>';
    if (joy) o += '<path d="M69 97q9-10 18 0M113 97q9-10 18 0" stroke="#231a17" stroke-width="5" fill="none" stroke-linecap="round"/>';
    else o += '<g class="eyes" fill="#231a17"><circle cx="78" cy="95" r="5.4"/><circle cx="122" cy="95" r="5.4"/></g>';
    if (e === 'tired' && !joy) o += '<path d="M70 104q8 5 16 0M114 104q8 5 16 0" stroke="#231a17" stroke-opacity=".32" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (e === 'glasses') o += '<g fill="none" stroke="#231a17" stroke-width="3.4"><circle cx="78" cy="95" r="14"/><circle cx="122" cy="95" r="14"/><path d="M92 95h16"/></g>';
    o += '<path d="M97 104q3 4 6 0" stroke="#231a17" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (e === 'mustache') o += '<path d="M82 113q18-10 36 0-18 5-36 0z" fill="#4a3a32"/>';
    o += joy ? '<path d="M84 115q16 18 32 0z" fill="#8c1d14"/>' : sad ? '<path d="M88 122q12-9 24 0" stroke="#231a17" stroke-width="4.4" fill="none" stroke-linecap="round"/>' : '<path d="M90 118q10 5 20 0" stroke="#231a17" stroke-width="4.4" fill="none" stroke-linecap="round"/>';
    if (joy) o += '<g fill="#e2553c" opacity=".35"><circle cx="66" cy="110" r="8"/><circle cx="134" cy="110" r="8"/></g>';
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' + o + '</svg>';
  }

  window.HCArt = { C, SIGN, TEXT, rr, rng, grain, sprite, herb, HEAP, drawerFace, pot, stove, flames, pouch, scale, panBack, panFront, heap, scoop, person };
})();
