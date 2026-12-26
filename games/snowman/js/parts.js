/* 데굴데굴 눈사람 - 파츠 일러스트. 모두 Canvas 경로로 직접 그린다.
   좌표 원점(0,0)은 눈사람에 붙는 지점이고, 오른쪽이 +x, 아래가 +y. */
(function () {
  'use strict';
  const SM = (window.SM = window.SM || {});
  const TAU = Math.PI * 2;

  /* ---------- 색과 붓 ---------- */
  const paths = new Map();
  const P = (d) => {
    if (typeof d !== 'string') return d;
    let p = paths.get(d);
    if (!p) paths.set(d, (p = new Path2D(d)));
    return p;
  };
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixed = new Map();
  const mix = (a, b, t) => {
    const k = a + b + t;
    let v = mixed.get(k);
    if (!v) {
      const x = hex(a), y = hex(b);
      v = '#' + x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, '0')).join('');
      mixed.set(k, v);
    }
    return v;
  };
  const dk = (c, t) => mix(c, '#1c1917', t);
  const lt = (c, t) => mix(c, '#fff4e0', t);
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const fill = (c, col, d) => { c.fillStyle = col; c.fill(P(d)); };
  const line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(P(d)); };
  const oval = (c, col, x, y, rx, ry, rot) => {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry === undefined ? rx : ry, rot || 0, 0, TAU); c.fill();
  };
  const ring = (c, col, w, x, y, rx, ry, rot, a, b) => {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
    c.ellipse(x, y, rx, ry === undefined ? rx : ry, rot || 0, a || 0, b === undefined ? TAU : b); c.stroke();
  };
  const clip = (c, d, fn) => { c.save(); c.clip(P(d)); fn(); c.restore(); };
  const at = (c, x, y, rot, sc, fn) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sc && sc !== 1) c.scale(sc, sc); fn(); c.restore(); };
  /* 고운 입자. 배치(0~3 보통, 4~11 성긴 것)를 한 번만 찍어 두고 색만 입힌다. 겹칠수록 진해진다 */
  const specks = {}, masks = [], GN = 224;
  const mask = (lv) => {
    if (masks[lv]) return masks[lv]; const v = document.createElement('canvas'); v.width = v.height = GN; const g = v.getContext('2d'), R = rng(911 + lv * 37);
    for (let i = 0, n = GN * GN * (lv < 4 ? 0.13 : 0.068); i < n; i++) { const q = 0.9 + R() * 1.1; g.fillRect(R() * GN, R() * GN, q, q * (0.8 + R() * 0.4)); } return (masks[lv] = v);
  };
  const speck = (col, lv) => {
    const k = col + lv; if (specks[k]) return specks[k];
    const v = document.createElement('canvas'); v.width = v.height = GN; const g = v.getContext('2d'); g.drawImage(mask(lv), 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, GN, GN);
    const q = g.createPattern(v, 'repeat'); q.setTransform(new DOMMatrix().scale(0.4)); return (specks[k] = q);
  };
  /* (x,y) 에서 멀어질수록 입자가 촘촘해지는 그늘. 단계 사이를 한 번 더 나눠 부드럽게 잇는다 */
  const shade = (c, d, col, x, y, r, steps) => {
    const s = steps || [0.52, 0.66, 0.8, 0.94]; c.save(); c.clip(P(d));
    for (let i = 0; i < s.length * 2; i++) { const a = s[i >> 1], b = (i >> 1) + 1 < s.length ? s[(i >> 1) + 1] : a + 0.12, f = i % 2 ? (a + b) / 2 : a; c.beginPath(); c.rect(x - 900, y - 900, 1800, 1800); c.arc(x, y, r * f, 0, TAU, true); c.fillStyle = speck(col, 4 + (i % 8)); c.fill(); } c.restore();
  };
  /* 납작한 색 면 + 오른쪽 아래 입자 그늘 */
  const vol = (c, col, d, x, y, r) => { fill(c, col, d); shade(c, d, dk(col, 0.24), x, y, r); };
  const volOval = (c, col, x, y, rx, ry, rot, k) => {
    const p = new Path2D(); p.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    vol(c, col, p, x - rx * 0.35, y - ry * 0.45, Math.max(rx, ry) * 1.75);
  };
  /* 뜨개 느낌만 주는 성긴 바늘땀 */
  const knit = (c, col, x0, y0, x1, y1, st, bend) => {
    c.strokeStyle = col; c.lineWidth = st * 0.2; c.lineCap = 'round'; c.beginPath(); const m = (x0 + x1) / 2, h = (x1 - x0) / 2, g = st * 2; let n = 0;
    for (let y = y0; y < y1; y += g * 0.8, n++) for (let x = x0 + (n % 2) * g * 0.5; x < x1; x += g) { const b = bend ? bend * (1 - ((x - m) / h) ** 2) : 0; c.moveTo(x, y + b); c.lineTo(x + st * 0.12, y + st * 0.6 + b); } c.stroke();
  };
  /* 몽글몽글한 털 띠 */
  const fluff = (c, col, pts, r, seed) => {
    const R = rng(seed || 7), p = new Path2D(); pts.forEach((q) => { const k = r * (0.92 + R() * 0.28), x = q[0] + (R() - 0.5) * 3, y = q[1] + (R() - 0.5) * 3; p.moveTo(x + k, y); p.arc(x, y, k, 0, TAU); }); fill(c, col, p);
    pts.forEach((q, i) => { if (i % 2) oval(c, speck(dk(col, 0.2), i % 4), q[0] + r * 0.1, q[1] + r * 0.45, r * 0.9, r * 0.5); });
  };
  const along = (x0, y0, cx, cy, x1, y1, n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
  });
  const pompom = (c, col, x, y, r, seed) => {
    const R = rng(seed || 3), p = new Path2D(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * TAU, k = r * (i % 2 ? 1.08 : 0.94) * (0.97 + R() * 0.06); p.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } p.closePath(); c.lineJoin = 'round'; vol(c, col, p, x - r * 0.35, y - r * 0.4, r * 1.75);
  };
  /* 가늘어지는 나뭇가지 */
  const limb = (c, a, w0, w1, col) => {
    const pts = along(a[0], a[1], a[2], a[3], a[4], a[5], 18), L = [], R = [];
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, 18)], o = pts[Math.max(i - 1, 0)];
      const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, t = i / 18;
      const w = (w0 + (w1 - w0) * t) * (1 + 0.13 * Math.sin(i * 2.3 + a[4]));
      const nx = -dy / l, ny = dx / l; L.push([p[0] + nx * w / 2, p[1] + ny * w / 2]); R.push([p[0] - nx * w / 2, p[1] - ny * w / 2]);
    });
    c.fillStyle = col; c.beginPath(); L.concat(R.reverse()).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
  };
  const COAL = '#353432', BARK = '#3d3a37', SNOW = '#f1f0ec', LEAF = '#5f7361', RED = '#d97757', GOLD = '#d8a653';
  const pebble = (c, x, y, r, rot, col) => at(c, x, y, rot, r / 10, () => fill(c, col || COAL, 'M-9 -3C-8 -9 -1 -10 5 -8C10 -6 10 1 8 6C4 10 -4 11 -8 6C-10 3 -10 0 -9 -3Z'));
  const holly = (c, x, y, s) => at(c, x, y, 0, s, () => {
    const leaf = 'M0 0C3 -5 6 -4 8 -8C11 -5 14 -7 17 -9C18 -5 21 -4 24 -3C20 0 20 3 18 6C14 4 12 6 9 6C7 3 3 3 0 0Z';
    at(c, 1, 0, -0.35, 1, () => { fill(c, LEAF, leaf); line(c, lt(LEAF, 0.35), 1, 'M2 0L20 -2'); });
    c.save(); c.scale(-1, 1); at(c, 1, 0, -0.35, 1, () => { fill(c, dk(LEAF, 0.18), leaf); line(c, lt(LEAF, 0.25), 1, 'M2 0L20 -2'); }); c.restore();
    [[-4, 2], [4, 3], [0, -4]].forEach((p) => { volOval(c, RED, p[0], p[1], 4.4, 4.4); });
  });
  const bow = (c, col, x, y, s) => at(c, x, y, 0, s, () => {
    fill(c, dk(col, 0.15), 'M-3 2C-10 12 -14 22 -20 30L-8 28C-4 20 0 12 2 4Z'); fill(c, dk(col, 0.22), 'M3 2C9 12 13 22 20 29L8 29C4 20 1 12 -2 4Z');
    vol(c, col, 'M0 0C-10 -16 -28 -18 -30 -8C-32 6 -20 14 0 2Z', -20, -8, 26); vol(c, col, 'M0 0C10 -16 28 -18 30 -8C32 6 20 14 0 2Z', 12, -8, 26);
    line(c, dk(col, 0.3), 1.6, 'M-4 0L-18 -4M4 0L18 -4'); volOval(c, col, 0, 0, 6, 7);
  });

  /* ---------- 파츠 ---------- */
  const parts = [], byId = {};
  const add = (id, cat, name, slot, spot, draw, extra) => {
    const p = Object.assign({ id, cat, name, slot, at: spot, draw, colors: null }, extra);
    parts.push(p); byId[id] = p;
  };
  const face = (v) => ({ ball: 'head', u: 0.08, v, ref: 70 }), head = (v) => ({ ball: 'head', u: 0, v, ref: 70 }); // 얼굴은 살짝 오른쪽을 본다

  /* 눈 */
  const EYE = face(-0.12), DARK = '#2f2e2c';
  const two = (fn) => { fn(-25, 0); fn(25, 1); };
  const spark = (c, x, y, k) => { oval(c, DARK, x, y, 9, 11); oval(c, k, x + 1, y + 5, 5, 3.4); oval(c, '#f1f0ec', x - 2.6, y - 4, 3, 3.4); };
  add('eye-coal', '눈', '콕콕 눈', 'eyes', EYE, (c) => two((x, i) => pebble(c, x * 0.88, 0, 5.6, i ? 0.9 : -0.2)));
  add('eye-pebble', '눈', '숯 눈', 'eyes', EYE, (c) => two((x, i) => pebble(c, x, 0, 9.5, i ? 0.9 : -0.2)));
  add('eye-spark', '눈', '초롱초롱', 'eyes', EYE, (c, k) => two((x) => spark(c, x, 0, k)), { colors: ['#8a5a4a', '#56697a', '#7b8f77'] });
  add('eye-smile', '눈', '눈웃음', 'eyes', EYE, (c) => line(c, DARK, 6, 'M-36 5Q-25 -12 -14 5M14 5Q25 -12 36 5'));
  add('eye-sleep', '눈', '새근새근', 'eyes', EYE, (c) => { line(c, DARK, 5, 'M-37 -2Q-25 11 -13 -2M13 -2Q25 11 37 -2'); line(c, DARK, 3, 'M-34 4L-39 9M-25 6L-25 13M-16 4L-11 9M34 4L39 9M25 6L25 13M16 4L11 9'); });
  add('eye-wink', '눈', '윙크', 'eyes', EYE, (c) => { spark(c, -25, 0, '#8a5a4a'); line(c, DARK, 5.5, 'M36 -9L16 0L36 8'); });
  add('eye-button', '눈', '단추 눈', 'eyes', EYE, (c, k) => two((x, i) => {
    oval(c, dk(k, 0.5), x + 1, 2, 13); volOval(c, k, x, 0, 13, 13); ring(c, dk(k, 0.28), 1.8, x, 0, 9.4);
    at(c, x, 0, i ? 0.4 : -0.3, 1, () => { [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach((h) => oval(c, dk(k, 0.75), h[0], h[1], 1.8)); line(c, '#fff3dc', 1.6, 'M-3 -3L3 3M3 -3L-3 3'); });
  }), { colors: ['#56697a', '#c66045', '#6a5242', '#3a3937'] });
  add('eye-glance', '눈', '힐끗', 'eyes', EYE, (c) => two((x) => { ring(c, DARK, 2.6, x, 0, 13, 13.6); oval(c, '#f6f5f1', x, 0, 13, 13.6); oval(c, DARK, x + 5, 2, 6.4, 7); }));
  add('eye-star', '눈', '별눈', 'eyes', EYE, (c) => two((x) => at(c, x, 0, x * 0.006, 1.05, () => { const st = 'M0 -15L4.4 -5L15 -4L7 3.4L9.4 14L0 8.4L-9.4 14L-7 3.4L-15 -4L-4.4 -5Z'; line(c, GOLD, 3, st); vol(c, GOLD, st, -4, -5, 24); })));
  add('brow-soft', '눈', '순한 눈썹', 'brow', face(-0.4), (c) => { limb(c, [-40, 2, -28, -9, -14, -6], 5, 6.5, COAL); limb(c, [40, 2, 28, -9, 14, -6], 5, 6.5, COAL); });
  add('brow-bold', '눈', '당찬 눈썹', 'brow', face(-0.4), (c) => { limb(c, [-40, -8, -28, -8, -13, 3], 5, 8, COAL); limb(c, [40, -8, 28, -8, 13, 3], 5, 8, COAL); });
  add('blush', '눈', '발그레', 'cheek', face(0.17), (c, k) => [-43, 43].forEach((x) => { [[13, 9], [11, 7.6], [9, 6], [6.4, 4.4]].forEach((r, i) => oval(c, speck(k, i), x, 0, r[0], r[1])); oval(c, rgba(k, 0.35), x, 0, 11.5, 7.8); }), { colors: ['#d97757', '#d9a08e', '#d8a653'] });
  add('glasses', '눈', '동그란 안경', 'glasses', EYE, (c, k) => {
    two((x) => { oval(c, 'rgba(215,235,250,.24)', x, 1, 20); ring(c, dk(k, 0.35), 4.4, x + 0.8, 2, 20); ring(c, k, 3.6, x, 1, 20); });
    line(c, k, 3.6, 'M-5 -1Q0 -6 5 -1M-45 -2L-60 -7M45 -2L60 -7');
  }, { colors: ['#9c8051', '#3a3937', '#c66045'] });

  /* 코 */
  const NOSE = face(0.14), CARROT = '#dc7a56';
  add('nose-carrot', '코', '길쭉 당근', 'nose', NOSE, (c) => { const d = 'M-12 -1C-12 -7 -6 -8 2 -8L42 -7C46 -7 47 -2 43 -1L8 7C-2 9 -12 6 -12 -1Z'; vol(c, CARROT, d, 0, -8, 46); });
  add('nose-stub', '코', '꼬마 당근', 'nose', NOSE, (c) => { fill(c, LEAF, 'M-2 -10C-8 -16 -9 -21 -7 -25C-2 -22 0 -17 0 -12C2 -18 6 -21 10 -21C10 -16 5 -11 1 -9Z'); vol(c, CARROT, 'M-13 -4C-12 -12 12 -13 13 -4C13 5 6 16 1 17C-5 16 -13 5 -13 -4Z', -4, -7, 28); line(c, dk(CARROT, 0.25), 2, 'M-8 2L-2 3M10 -2L5 -1M2 9L6 8'); });
  add('nose-red', '코', '루돌프 코', 'nose', NOSE, (c) => { const d = 'M-14 0C-15 -9 -7 -15 1 -14C9 -14 15 -8 14 1C14 9 7 14 -1 14C-8 14 -14 8 -14 0Z'; vol(c, '#cf5a3b', d, -4, -5, 27); }, { glow: [[0, 0, 54, '#d97757']] });
  const mandarin = (c, r) => at(c, 0, 0, 0, r / 24, () => {
    vol(c, '#dd9350', 'M-24 1C-25 -13 -12 -20 0 -19C13 -20 25 -13 24 1C23 15 12 21 0 21C-12 21 -23 15 -24 1Z', -8, -8, 44); [[-11, 2], [-3, 9], [6, 3], [-6, -7], [12, -6]].forEach((q) => oval(c, dk('#dd9350', 0.25), q[0], q[1], 1.3)); line(c, dk(LEAF, 0.2), 2.6, 'M0 -18L1 -22'); fill(c, LEAF, 'M1 -20C6 -31 18 -33 27 -28C22 -19 11 -15 1 -20Z');
  });
  add('nose-mandarin', '코', '귤 코', 'nose', NOSE, (c) => mandarin(c, 17));
  add('nose-coal', '코', '숯 코', 'nose', NOSE, (c) => pebble(c, 0, 0, 12, 0.3));
  add('nose-cone', '코', '솔방울', 'nose', NOSE, (c) => {
    const d = 'M0 -17C11 -17 17 -9 16 1C15 12 7 21 0 23C-7 21 -15 12 -16 1C-17 -9 -11 -17 0 -17Z'; fill(c, '#503c33', d);
    for (let r = 5; r >= 0; r--) { const y = -13 + r * 6.2, w = 15.5 * Math.sqrt(Math.max(0.06, 1 - ((y - 1) / 21) ** 2)), n = Math.max(1, Math.round(w / 4.4)) + (r % 2 ? 1 : 0);
      for (let i = 0; i < n; i++) { const x = n > 1 ? -w * 0.8 + (i / (n - 1)) * w * 1.6 : 0; at(c, x, y, x * -0.035, 1, () => { fill(c, '#503c33', 'M-5 -3C-5 3 -2 7 0 7C2 7 5 3 5 -3Z'); fill(c, mix('#90715c', '#6a4e41', Math.max(0, x / 22)), 'M-4.2 -3C-4.2 2 -2 5.4 0 5.4C2 5.4 4.2 2 4.2 -3Z'); line(c, '#c4a78d', 1.2, 'M-1.6 3.6Q0 5 1.6 3.6'); }); } }
    fill(c, '#6c5349', 'M-5 -14C-4 -19 4 -19 5 -14Z');
  });
  add('nose-twig', '코', '나뭇가지 코', 'nose', NOSE, (c) => { limb(c, [-5, 1, 18, -4, 46, -9], 9, 5, '#796150'); limb(c, [24, -5, 30, -14, 32, -18], 4, 2.6, '#796150'); oval(c, '#b3967c', 46, -9, 2, 2.8, -0.2); fill(c, '#598063', 'M32 -17C31 -27 37 -33 46 -34C47 -25 41 -18 32 -17Z'); line(c, '#a5c49e', 1, 'M34 -19L43 -31'); });

  /* 입 */
  const MOUTH = face(0.5), LIP = '#3a3330';
  add('mouth-coal', '입', '숯 미소', 'mouth', MOUTH, (c) => [[-28, -7, 4.8], [-17, 2, 5.4], [-5.6, 6.4, 5.8], [6.4, 6.4, 5.6], [17.6, 2, 5.4], [28, -7, 4.6]].forEach((p, i) => pebble(c, p[0], p[1], p[2], i * 0.8)));
  add('mouth-smile', '입', '방긋', 'mouth', MOUTH, (c) => line(c, LIP, 5, 'M-22 -5Q0 16 22 -5M-26 -7Q-23 -8 -20 -6M26 -7Q23 -8 20 -6'));
  add('mouth-laugh', '입', '활짝', 'mouth', MOUTH, (c) => {
    const d = 'M-24 -9C-12 -5 12 -5 24 -9C26 10 14 23 0 23C-14 23 -26 10 -24 -9Z';
    fill(c, '#4f3429', d); clip(c, d, () => { oval(c, '#ca8f79', 0, 21, 15, 10); oval(c, '#dbab99', -3, 17, 6, 3); fill(c, '#fffaf0', 'M-17 -10L17 -10L15 0Q0 4 -15 0Z'); }); line(c, LIP, 3, d);
  });
  add('mouth-o', '입', '호오', 'mouth', MOUTH, (c) => { oval(c, LIP, 0, 2, 9, 11); oval(c, '#be8570', 0, 7, 5.6, 4.6); });
  add('mouth-cat', '입', '고양이 입', 'mouth', MOUTH, (c) => line(c, LIP, 4.6, 'M-20 -3C-18 9 -3 9 0 -3C3 9 18 9 20 -3'));
  add('mouth-tongue', '입', '메롱', 'mouth', MOUTH, (c) => { fill(c, '#cd9079', 'M-1 4C-2 20 2 26 9 25C17 24 18 14 14 2Z'); line(c, '#9e6b58', 2, 'M7 7L8.6 17'); line(c, LIP, 5, 'M-22 -4Q0 14 22 -4'); });
  add('mouth-wobble', '입', '으슬으슬', 'mouth', MOUTH, (c) => line(c, LIP, 4.8, 'M-24 1Q-18 -7 -12 1T0 1T12 1T24 1'));
  add('mouth-pout', '입', '시무룩', 'mouth', MOUTH, (c) => line(c, LIP, 5, 'M-16 6Q0 -9 16 6'));
  add('mustache', '입', '멋쟁이 수염', 'stache', face(0.36), (c, k) => {
    const h = 'M0 -5C8 -14 24 -13 32 -2C38 5 46 4 50 -3C51 9 41 17 28 13C16 12 5 9 0 2Z';
    const half = () => { vol(c, k, h, 12, -8, 44); line(c, dk(k, 0.25), 1.5, 'M5 -3Q22 -6 34 7M4 0Q18 2 30 9'); line(c, lt(k, 0.4), 1.4, 'M8 -7Q22 -10 31 0'); };
    half(); c.save(); c.scale(-1, 1); half(); c.restore();
  }, { colors: ['#5d463c', '#f4f1ea', '#343438'] });

  /* 팔 */
  const ARM = { ball: 'body', u: 0.84, v: -0.18, ref: 95 };
  const dab = (c, x, y, rx, ry, r) => { oval(c, '#cfcecb', x, y + 1.6, rx, ry, r); oval(c, SNOW, x, y, rx, ry, r); };
  const twig = (c) => { limb(c, [-10, 6, 30, 0, 78, -30], 6, 4, BARK); limb(c, [52, -14, 58, -30, 56, -46], 4.4, 3, BARK); limb(c, [62, -20, 80, -20, 92, -14], 4, 2.8, BARK); };
  const twigUp = (c) => { limb(c, [-8, 10, 26, -22, 42, -80], 6, 4, BARK); limb(c, [32, -44, 50, -50, 62, -66], 4.4, 3, BARK); limb(c, [38, -62, 26, -74, 24, -90], 4, 2.8, BARK); };
  const mitt = (c, k, x, y, rot) => at(c, x, y, rot, 1.06, () => {
    const hand = 'M-15 2C-22 -16 -20 -47 -1 -49C18 -50 20 -28 17 -17C24 -26 33 -28 36 -21C38 -13 26 0 15 6Z';
    vol(c, k, hand, -6, -36, 52); clip(c, hand, () => { knit(c, dk(k, 0.22), -24, -52, 40, 8, 6.4); });
    const cuff = 'M-18 0C-6 -5 8 -5 18 0L17 15C6 19 -8 19 -18 15Z'; vol(c, '#ebe8e0', cuff, -8, 2, 36); line(c, 'rgba(120,110,130,.35)', 1.6, 'M-12 1L-12 14M-6 0L-6 16M0 -1L0 16M6 0L6 16M12 1L12 14');
  });
  const MITTS = ['#d97757', '#667a68', '#56697a', '#d8a653', '#8f6f6a'];
  add('arm-twig', '팔', '나뭇가지', 'arms', ARM, twig, { pair: [0.02, -0.06] });
  add('arm-up', '팔', '만세 가지', 'arms', ARM, twigUp, { pair: [0.04, 0] });
  add('arm-mitten', '팔', '벙어리장갑', 'arms', ARM, (c, k) => { limb(c, [-10, 6, 40, 4, 86, -24], 7, 6, BARK); mitt(c, k, 82, -20, 0.95); }, { colors: MITTS, pair: [0.05, -0.05] });
  add('arm-wave', '팔', '안녕 장갑', 'arms', ARM, (c, k) => { limb(c, [-8, 10, 38, -14, 56, -62], 7, 6, BARK); mitt(c, k, 55, -58, 0.18); }, { colors: MITTS, pair: [0.06, 0.95] });
  add('arm-snow', '팔', '눈 팔뚝', 'arms', { ball: 'body', u: 0.9, v: -0.16, ref: 95 }, (c) => vol(c, '#ebeae7', 'M-16 -16C4 -28 28 -20 44 -4C54 6 54 22 42 27C28 32 6 24 -14 14Z', 6, -14, 52), { pair: [0.1, 0.1], behind: 1 });
  const broom = (c) => {
    limb(c, [2, -150, -2, -60, 1, 20], 8, 8, '#8a6b51');
    const d = 'M-9 12C-20 34 -30 58 -33 84C-12 92 14 92 34 84C30 58 20 34 10 12Z';
    vol(c, '#be9e64', d, -8, 26, 84); clip(c, d, () => { c.strokeStyle = '#a07a3c'; c.lineWidth = 1.7; c.beginPath(); for (let i = -8; i <= 8; i += 4) { c.moveTo(i * 0.9, 12); c.quadraticCurveTo(i * 2.6, 44, i * 3.9, 92); } c.stroke(); line(c, '#dbc591', 2, 'M-5 20Q-14 50 -20 84M3 20Q4 50 6 86'); });
    line(c, RED, 5, 'M-13 24Q0 29 14 24'); line(c, dk(RED, 0.2), 4, 'M-17 34Q0 39 18 34');
  };
  add('arm-broom', '팔', '빗자루 든 팔', 'arms', ARM, (c) => { at(c, 92, -22, 0.12, 0.92, () => broom(c)); limb(c, [-10, 6, 40, 6, 90, -28], 6.5, 5, BARK); limb(c, [84, -26, 96, -40, 104, -34], 5, 3, BARK); limb(c, [82, -20, 98, -18, 103, -25], 5, 3, BARK); }, { pair: [0.02, null] });

  /* 모자 */
  const HAT = head(-0.6);
  const HATC = ['#d97757', '#667a68', '#56697a', '#d8a653', '#8f6f6a', '#e6e0d5'];
  add('hat-beanie', '모자', '방울 털모자', 'hat', HAT, (c, k) => {
    const d = 'M-58 -2C-62 -50 -34 -76 0 -76C34 -76 62 -50 58 -2Z', w = k === '#e6e0d5' ? '#c66045' : '#f8f1e4';
    pompom(c, w, 2, -84, 19); vol(c, k, d, -20, -50, 96);
    clip(c, d, () => {
      knit(c, dk(k, 0.22), -64, -78, 64, 0, 8, 6); line(c, w, 3.4, 'M-64 -44Q0 -28 64 -44M-64 -20Q0 -4 64 -20');
      for (let i = -3; i <= 3; i++) { const x = i * 18, y = -24 - 8 * Math.abs(i / 3.4) ** 2 + 0; line(c, w, 2.6, `M${x - 6} ${y - 2}L${x} ${y - 8}L${x + 6} ${y - 2}L${x} ${y + 4}Z`); }
      fill(c, rgba(dk(k, 0.6), 0.28), 'M20 -80C52 -60 50 -20 40 0L70 0L70 -80Z');
    });
    const f = 'M-63 -10C-30 2 30 2 63 -10C67 -2 67 10 62 15C32 27 -32 27 -62 15C-67 10 -67 -2 -63 -10Z';
    vol(c, k, f, -24, -4, 88); clip(c, f, () => { for (let x = -66; x < 68; x += 8) { const b = 11 * (1 - (x / 66) ** 2); line(c, dk(k, 0.3), 2.4, `M${x} ${-10 + b}L${x} ${14 + b}`); line(c, lt(k, 0.3), 1.2, `M${x + 3} ${-9 + b}L${x + 3} ${13 + b}`); } });
  }, { colors: HATC });
  add('hat-santa', '모자', '산타모자', 'hat', HAT, (c, k) => {
    const d = 'M-56 0C-52 -44 -26 -82 14 -88C48 -92 74 -68 84 -30C70 -44 58 -46 50 -40C56 -26 58 -12 57 0Z';
    vol(c, k, d, -14, -54, 104); clip(c, d, () => { fill(c, rgba(dk(k, 0.6), 0.32), 'M50 -40C40 -62 24 -70 6 -70C30 -56 34 -26 34 4L70 4Z'); line(c, rgba(dk(k, 0.6), 0.4), 2.4, 'M-20 -50Q-4 -34 -2 -12M4 -66Q20 -48 22 -26'); line(c, rgba(lt(k, 0.6), 0.5), 4, 'M-40 -30Q-26 -64 6 -76'); });
    fluff(c, '#f7f3ee', along(-58, 0, 0, 18, 58, 0, 11), 13, 5); pompom(c, '#faf6f0', 86, -24, 16, 9);
  }, { colors: ['#d97757', '#667a68', '#56697a', '#d9a08e'] });
  add('hat-fedora', '모자', '중절모', 'hat', head(-0.66), (c, k) => {
    oval(c, dk(k, 0.55), 0, 5, 86, 17); vol(c, k, 'M-88 0C-70 -14 70 -14 88 0C76 22 -76 22 -88 0Z', -30, -6, 120);
    const d = 'M-48 2C-50 -22 -46 -48 -32 -58C-18 -66 -8 -54 0 -54C8 -54 20 -66 34 -57C47 -46 50 -20 48 2C24 12 -24 12 -48 2Z';
    vol(c, k, d, -22, -42, 84); clip(c, d, () => { line(c, rgba(dk(k, 0.7), 0.45), 7, 'M0 -56Q3 -40 -1 -30'); const b = 'M-52 -16C-24 -4 24 -4 52 -16L52 3C24 13 -24 13 -52 3Z'; fill(c, dk(k, 0.62), b); line(c, lt(k, 0.3), 1.6, 'M-52 -16C-24 -4 24 -4 52 -16'); });
    fill(c, '#ba9858', 'M30 -6C32 -26 44 -40 58 -46C58 -28 50 -10 38 0Z'); line(c, '#72582f', 1.6, 'M35 -4Q44 -26 55 -42'); fill(c, RED, 'M26 -4C24 -18 30 -30 38 -36C42 -22 38 -8 33 0Z');
    line(c, lt(k, 0.35), 2, 'M-80 0Q-50 -9 -46 -8');
  }, { colors: ['#675a57', '#454a4f', '#6d5147', '#5c6b5c'] });
  add('hat-top', '모자', '신사 모자', 'hat', head(-0.66), (c, k) => {
    vol(c, k, 'M-76 2C-60 -11 60 -11 76 2C64 20 -64 20 -76 2Z', -30, -4, 104);
    const d = 'M-46 2C-44 -26 -47 -58 -54 -82C-28 -92 30 -92 56 -80C47 -56 45 -26 47 2C24 11 -24 11 -46 2Z';
    vol(c, k, d, -24, -56, 100); oval(c, dk(k, 0.4), 1, -82, 55, 9, 0.02); ring(c, lt(k, 0.25), 1.8, 1, -82, 55, 9, 0.02, Math.PI * 0.95, Math.PI * 1.9);
    clip(c, d, () => { fill(c, RED, 'M-52 -22C-24 -11 24 -11 52 -22L52 1C24 12 -24 12 -52 1Z'); line(c, lt(RED, 0.35), 1.8, 'M-52 -20C-24 -9 24 -9 52 -20'); });
    holly(c, 26, -9, 1.05); line(c, lt(k, 0.3), 1.8, 'M-70 2Q-56 -5 -48 -5');
  }, { colors: ['#55534f', '#56695a', '#5f4339', '#8f9198'] });
  add('hat-bucket', '모자', '양동이', 'hat', head(-0.7), (c, k) => {
    c.save(); c.rotate(0.13);
    ring(c, '#92949a', 3, 2, 2, 64, 108, 0, 0.1, Math.PI - 0.1); oval(c, '#ddd8ce', 2, 110, 11, 4.6);
    const d = 'M-56 0L-42 -76C-20 -84 22 -84 44 -76L58 0C30 13 -28 13 -56 0Z';
    vol(c, k, d, -24, -46, 104); oval(c, dk(k, 0.25), 1, -77, 43, 8); oval(c, dk(k, 0.38), 1, -76, 37, 5.6);
    clip(c, d, () => { line(c, dk(k, 0.3), 3, 'M-54 -46Q0 -34 56 -46M-54 -40Q0 -28 56 -40'); oval(c, rgba(dk(k, 0.5), 0.3), 26, -22, 9, 6, 0.4); });
    const e = 'M-60 -4C-30 9 30 9 62 -4L62 5C30 19 -30 19 -60 5Z'; vol(c, lt(k, 0.12), e, -24, 0, 90); oval(c, '#acaeb3', -55, 0, 4.4); oval(c, '#7f879a', 57, 0, 4.4); c.restore();
  }, { colors: ['#7d93a0', '#d97757', '#a7aaaf', '#d8a653'] });
  add('hat-muffs', '모자', '귀마개', 'hat', head(0.02), (c, k) => {
    ring(c, dk('#d6d7db', 0.25), 9, 0, 0, 74, 78, 0, Math.PI * 1.02, Math.PI * 1.98); ring(c, '#eceef5', 5, 0, -1, 74, 78, 0, Math.PI * 1.05, Math.PI * 1.9);
    [-1, 1].forEach((s) => { volOval(c, dk(k, 0.25), s * 73, 2, 13, 22); pompom(c, k, s * 78, 3, 23, 4 + s); });
  }, { colors: ['#d9a08e', '#f3efe8', '#d97757', '#93a7b1', '#d8a653'] });
  add('hat-gat', '모자', '선비 갓', 'hat', head(-0.62), (c) => {
    line(c, '#2e2e31', 2, 'M-50 8Q-66 60 -46 104M50 8Q66 60 46 104'); for (let i = 0; i < 6; i++) { const t = 0.35 + i * 0.12, y = 8 + t * 96; [-1, 1].forEach((s) => volOval(c, i % 2 ? '#a96a52' : '#c6a363', s * (50 + Math.sin(t * Math.PI) * 9.6 - t * 4), y, 3.8, 4.4)); }
    fill(c, '#4a4946', 'M-106 0C-100 -26 100 -26 106 0C100 26 -100 26 -106 0Z'); oval(c, speck('#2b2a28', 0), 14, 4, 88, 17); oval(c, speck('#2b2a28', 1), 26, 6, 70, 13);
    const d = 'M-42 0C-40 -22 -36 -48 -34 -64C-14 -70 14 -70 34 -64C36 -48 40 -22 42 0C20 9 -20 9 -42 0Z'; vol(c, '#55534f', d, -22, -40, 66); oval(c, '#65635e', 0, -64, 34, 5); clip(c, d, () => line(c, '#2b2a28', 6, 'M-44 -4Q0 13 44 -4'));
  });
  add('hat-antler', '모자', '사슴뿔', 'hat', HAT, (c, k) => {
    const horn = () => { limb(c, [26, -8, 34, -42, 52, -84], 11, 5, '#7b5f4e'); limb(c, [36, -40, 56, -44, 72, -62], 8, 4, '#7b5f4e'); limb(c, [44, -64, 38, -76, 30, -90], 7, 4, '#7b5f4e');
      fill(c, '#9b7a62', 'M48 -4C58 -22 78 -28 92 -20C88 -4 68 8 50 6Z'); fill(c, '#dfb9ad', 'M55 -3C62 -14 74 -19 84 -16C80 -5 66 2 55 2Z'); };
    horn(); c.save(); c.scale(-1, 1); horn(); c.restore();
    const f = 'M-60 -2C-34 -18 34 -18 60 -2L61 8C32 -6 -32 -6 -61 8Z'; vol(c, k, f, -20, -12, 80); bow(c, k, 0, -8, 0.62); volOval(c, GOLD, 0, 6, 8, 8); line(c, dk(GOLD, 0.5), 1.8, 'M-5 7L5 7M0 7L0 12');
  }, { colors: ['#d97757', '#667a68', '#56697a'] });
  add('hat-beret', '모자', '베레모', 'hat', head(-0.66), (c, k) => {
    c.save(); c.rotate(-0.1); line(c, dk(k, 0.2), 5, 'M6 -46Q8 -54 12 -58');
    const d = 'M-52 4C-84 -6 -88 -32 -58 -42C-20 -54 40 -54 68 -36C86 -22 74 0 50 4C20 13 -24 13 -52 4Z'; vol(c, k, d, -34, -36, 124);
    clip(c, d, () => { knit(c, dk(k, 0.14), -88, -54, 88, 12, 7, 4); fill(c, rgba(dk(k, 0.6), 0.3), 'M-60 0C-20 -6 30 -6 80 -22L80 20L-60 20Z'); }); vol(c, dk(k, 0.2), 'M-50 0C-20 9 22 9 50 0L50 9C22 19 -22 19 -50 9Z', -20, 2, 70); c.restore();
  }, { colors: ['#c66045', '#56697a', '#d7cfc0', '#3a3937', '#7b8f77'] });

  /* 옷 */
  const NECK = { ball: 'head', u: 0, v: 0.92, ref: 70 };
  const SCARF = ['#d97757', '#667a68', '#56697a', '#d8a653', '#8f6f6a', '#d8d1c5'];
  const scarf = (mode) => (c, k) => {
    const band = 'M-62 -15C-62 -19 -58 -20 -54 -19C-26 -9 24 -9 52 -21C57 -23 61 -21 62 -17L64 9C64 14 62 16 58 17C26 29 -24 29 -56 18C-61 16 -63 14 -63 10Z', tail = 'M12 20L44 16C49 40 56 62 60 82C61 87 59 89 55 90L30 95C26 96 24 94 23 90C18 68 14 42 12 20Z', dark = dk(k, 0.13), sd = ['#d97757', '#d8a653', '#7b8f77', '#ece6da', '#6b8296', '#d9a08e'];
    const slant = (y, w) => `M4 ${y + 5}L70 ${y - 5}L71 ${y - 5 + w}L5 ${y + 5 + w}Z`, bar = (x, w) => `M${x} -30L${x + w} -30L${x + w - 3} 34L${x - 3} 34Z`;
    vol(c, dark, tail, 24, 40, 84); clip(c, tail, () => { if (mode === 'saek') for (let i = 0; i < 8; i++) fill(c, sd[i % 6], slant(12 + i * 11, 11.4)); else if (mode === 'plaid') { fill(c, dk(k, 0.38), slant(38, 9)); fill(c, dk(k, 0.38), slant(66, 9)); line(c, '#ece6da', 2.4, 'M26 14L42 98'); } else { line(c, dk(dark, 0.18), 2, 'M20 80L62 73'); } [[0, 26], [0, 22]].forEach((q, i) => fill(c, speck(dk(k, 0.5), i), `M0 10L70 4L70 ${q[1]}L0 ${q[1] + 6}Z`)); });
    vol(c, k, band, -22, -6, 100); clip(c, band, () => { if (mode === 'saek') for (let i = 0; i < 12; i++) fill(c, sd[i % 6], bar(-68 + i * 12, 12.4)); else if (mode === 'plaid') { [-52, -20, 12, 44].forEach((x) => fill(c, dk(k, 0.38), bar(x, 9))); line(c, '#ece6da', 2.4, 'M-64 2C-26 14 24 14 64 -2'); } });
  };
  add('scarf-knit', '옷', '손뜨개 목도리', 'neck', NECK, scarf('knit'), { colors: SCARF });
  add('scarf-plaid', '옷', '체크 목도리', 'neck', NECK, scarf('plaid'), { colors: ['#d07050', '#b18d69', '#6b8296', '#7b8f77', '#8c8794'] });
  add('scarf-saek', '옷', '색동 목도리', 'neck', NECK, (c) => scarf('saek')(c, '#b57056'));
  add('bowtie', '옷', '나비넥타이', 'neck', { ball: 'head', u: 0, v: 1.0, ref: 70 }, (c, k) => {
    [-1, 1].forEach((s) => { c.save(); c.scale(s, 1); const d = 'M4 -5C18 -20 34 -24 42 -20C47 -8 47 10 42 21C34 24 18 20 4 6Z'; vol(c, k, d, s > 0 ? 18 : 30, -12, 46); clip(c, d, () => { for (let i = 0; i < 9; i++) line(c, rgba(dk(k, 0.6), 0.5), 3, 'M4 0L22 -5M4 2L20 8'); }); c.restore(); }); vol(c, k, 'M-8 -9Q0 -12 8 -9L8 9Q0 12 -8 9Z', -4, -5, 20);
  }, { colors: ['#d97757', '#56697a', '#667a68', '#d8a653'] });
  const FRONT = { ball: 'body', u: 0, v: 0.12, ref: 95 };
  add('btn-coal', '옷', '숯 단추', 'buttons', FRONT, (c) => { pebble(c, 1, -34, 9, 0.2); pebble(c, -1, 0, 10, 1.4); pebble(c, 1, 34, 9.4, 2.6); });
  add('btn-wood', '옷', '알록 단추', 'buttons', FRONT, (c, k) => [-34, 0, 34].forEach((y, i) => { volOval(c, k, 0, y, 12, 12); ring(c, dk(k, 0.25), 1.8, 0, y, 8.6); at(c, 0, y, i * 0.5, 1, () => { [[-3, 0], [3, 0]].forEach((h) => oval(c, dk(k, 0.7), h[0], h[1], 1.8)); line(c, '#fff3dc', 1.5, 'M-3 0L3 0'); }); }), { colors: ['#d97757', '#92745a', '#56697a', '#667a68', '#d8a653'] });
  /* 몸통 전체를 감싸는 옷: 반지름 100 원에 맞춰 그림 */
  const SUIT = 'M-70 -75Q0 -50 70 -75A103 103 0 0 1 84 60Q0 104 -84 60A103 103 0 0 1 -70 -75Z', FIT = { ball: 'body', u: 0, v: 0, ref: 100 };
  const row = (c, col, w, y, k) => line(c, col, w, `M-106 ${y}Q0 ${y + k} 106 ${y}`);
  const rowY = (x, y, k) => y + (k / 2) * (1 - (x / 106) ** 2);
  const suitShade = (c, k) => shade(c, SUIT, dk(k, 0.3), -34, -34, 128);
  add('sweater', '옷', '노르딕 스웨터', 'suit', FIT, (c, k) => {
    const w = k === '#e2dbcf' ? '#b9593f' : '#f8f1e4';
    fill(c, k, SUIT); clip(c, SUIT, () => {
      knit(c, dk(k, 0.2), -106, -90, 106, 92, 8, 20); row(c, w, 3, -44, 40); row(c, w, 3, 10, 40);
      for (let i = -4; i <= 4; i++) { const x = i * 23, y = rowY(x, -17, 40); at(c, x, y, 0, 1, () => { if (i % 2) { fill(c, w, 'M0 -13L5 -5L12 -5L6 2L9 11L0 6L-9 11L-6 2L-12 -5L-5 -5Z'); } else { line(c, w, 2.6, 'M0 -12L0 12M-10.4 -6L10.4 6M-10.4 6L10.4 -6'); } }); }
      for (let i = -11; i <= 11; i++) { const x = i * 9; oval(c, w, x, rowY(x, -53, 40), 2.2); oval(c, w, x, rowY(x, 20, 40), 2.2); }
      for (let x = -100; x <= 100; x += 7.5) { const y = rowY(x, 42, 44); line(c, dk(k, 0.32), 2.8, `M${x} ${y}L${x} ${y + 24}`); } row(c, dk(k, 0.26), 2.4, 41, 44); suitShade(c, k);
    });
  }, { colors: ['#d07050', '#667a68', '#56697a', '#e2dbcf'], fit: 1 });
  add('santa-coat', '옷', '산타 외투', 'suit', FIT, (c, k) => {
    fill(c, k, SUIT); clip(c, SUIT, () => {
      line(c, rgba(dk(k, 0.6), 0.35), 4, 'M-50 -60Q-42 -20 -50 14M52 -60Q44 -20 52 14'); suitShade(c, k); fluff(c, '#f7f3ee', along(0, -66, 2, 0, 0, 90, 12), 11, 21);
      row(c, '#33312f', 23, 14, 42); row(c, 'rgba(255,255,255,.18)', 3, 6, 42);
      const b = 'M-20 21Q0 25 20 21L20 49Q0 53 -20 49Z'; vol(c, GOLD, b, -10, 26, 44); fill(c, '#33312f', 'M-11 29Q0 32 11 29L11 42Q0 45 -11 42Z'); line(c, '#e1cf9e', 4, 'M0 36L13 36');
    }); fluff(c, '#f7f3ee', along(-82, 62, 0, 104, 82, 62, 15), 12, 8);
  }, { colors: ['#d97757', '#667a68', '#56697a'], fit: 1 });
  add('wreath', '옷', '겨울 리스', null, { ball: 'body', u: 0, v: 0.1, ref: 95 }, (c, k) => {
    const R = rng(44); ring(c, '#504036', 8, 0, 0, 32);
    for (let i = 0; i < 100; i++) { const a = (i / 100) * TAU * 3.02, q = 32 + (R() - 0.5) * 17, t = a + (R() - 0.5) * 1.7 + 1.2; const x = Math.cos(a) * q, y = Math.sin(a) * q; line(c, mix('#27463b', '#6a906f', R() * (x + y < 0 ? 1 : 0.5)), 3, `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.cos(t) * 11).toFixed(1)} ${(y + Math.sin(t) * 11).toFixed(1)}`); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, x = Math.cos(a) * 32, y = Math.sin(a) * 32; volOval(c, i % 3 ? RED : GOLD, x, y, 4.4, 4.4); } bow(c, k, 0, 31, 0.72);
  }, { colors: ['#d97757', '#d8a653', '#e7e0d6'] });
  add('pouch', '옷', '복주머니', null, { ball: 'body', u: 0.42, v: 0.42, ref: 95 }, (c, k) => {
    line(c, '#c4a361', 3, 'M-20 -34C-14 -48 14 -48 20 -34'); const d = 'M-17 -20C-34 -6 -40 14 -34 28C-26 42 26 42 34 28C40 14 34 -6 17 -20Z'; vol(c, k, d, -14, 0, 62);
    vol(c, k, 'M-17 -20C-24 -28 -26 -34 -22 -38C-14 -34 -10 -39 -4 -36C2 -40 8 -34 14 -38C20 -36 26 -34 22 -28L17 -20Z', -8, -34, 34); line(c, '#cbad6c', 4.4, 'M-18 -20Q0 -14 18 -20');
    for (let i = 0; i < 5; i++) at(c, 0, 12, (i * TAU) / 5, 1, () => fill(c, i % 2 ? '#fbe4ea' : '#ecd5cd', 'M0 0C-8 -5 -7 -16 0 -17C7 -16 8 -5 0 0Z')); oval(c, '#d4b771', 0, 12, 4); line(c, '#769e7d', 2.6, 'M-24 24Q-15 15 -12 23M24 24Q15 15 12 23');
    line(c, '#cbad6c', 3, 'M16 -18Q30 -10 26 4M16 -18Q22 -4 18 8'); [[26, 6], [18, 10]].forEach((p) => line(c, '#b57056', 2, `M${p[0]} ${p[1]}L${p[0] - 3} ${p[1] + 13}M${p[0]} ${p[1]}L${p[0]} ${p[1] + 14}M${p[0]} ${p[1]}L${p[0] + 3} ${p[1] + 13}`));
  }, { colors: ['#d97757', '#6b8296', '#d9a08e', '#7b8f77'] });

  /* 소품 */
  const G = (u, v) => ({ ball: 'ground', u, v, ref: 100 });
  add('cocoa', '소품', '핫초코', null, { ball: 'body', u: 1.72, v: -0.32, ref: 95 }, (c, k) => {
    line(c, 'rgba(255,255,255,.62)', 4, 'M-10 -72C-18 -82 -4 -88 -10 -100M8 -72C0 -82 16 -90 8 -104'); ring(c, dk(k, 0.18), 8, 29, -28, 14, 15, 0, -1.5, 1.6);
    const d = 'M-29 -54L-26 -6C-24 2 24 2 26 -6L29 -54Z'; vol(c, k, d, -14, -40, 66); oval(c, lt(k, 0.25), 0, -54, 29, 8.4); oval(c, '#4d332d', 0, -53, 25, 6.4);
    [[-11, -55, 0.2], [3, -58, -0.2], [13, -54, 0.4], [-2, -52, 0]].forEach((p) => at(c, p[0], p[1], p[2], 1, () => { fill(c, '#dfd2cc', 'M-7 -3L7 -3L7 5Q0 8 -7 5Z'); oval(c, '#fffaf4', 0, -3, 7, 3.4); }));
    at(c, 0, -26, 0, 1, () => { line(c, '#fff6ea', 2.8, 'M0 -14L0 14M-12 -7L12 7M-12 7L12 -7M-4 -12L0 -8L4 -12M-4 12L0 8L4 12'); });
  }, { colors: ['#d97757', '#667a68', '#56697a', '#d8a653'] });
  add('bird', '소품', '뱁새', null, { ball: 'body', u: -1.5, v: -0.62, ref: 95 }, (c) => {
    limb(c, [14, -14, 34, -8, 62, -22], 8, 6, '#4b4450'); line(c, '#dfd1cc', 2, 'M24 -13Q40 -11 58 -20'); line(c, '#604e49', 2.4, 'M-6 -4L-7 2M6 -4L7 2');
    const d = 'M-28 -28C-29 -46 -14 -58 2 -56C20 -54 30 -40 28 -24C26 -8 12 -1 -2 -2C-18 -3 -27 -14 -28 -28Z'; vol(c, '#f1f0ec', d, -10, -40, 50);
    fill(c, '#55485a', 'M12 -44C28 -44 32 -26 26 -12C16 -12 8 -24 12 -44Z'); fill(c, '#c9ada3', 'M12 -40C18 -38 20 -28 18 -20C12 -26 10 -34 12 -40Z'); line(c, '#f7efec', 1.8, 'M20 -38Q26 -28 24 -16');
    oval(c, '#212024', -17, -37, 3.2); oval(c, '#212024', 0, -38, 3.2); oval(c, '#fff', -18, -38.4, 1); oval(c, '#fff', -1, -39.4, 1); fill(c, '#38323b', 'M-12 -35L-5 -35.4L-8.6 -30Z'); oval(c, 'rgba(240,130,130,.4)', -22, -31, 4, 2.8); oval(c, 'rgba(240,130,130,.4)', 5, -32, 4, 2.8);
  });
  const BULB = ['#dc8768', '#dbb867', '#68b188', '#94acc3', '#e79bbc'];
  const strand = Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = -92 + t * 184; return [x, -26 + 4 * 44 * t * (1 - t) + 10, i % 5]; });
  add('bulbs', '소품', '꼬마전구', null, { ball: 'body', u: 0, v: -0.1, ref: 95 }, (c) => {
    line(c, '#365145', 3.6, 'M-100 -28Q0 62 100 -28'); strand.forEach((b, i) => at(c, b[0], b[1] - 2, (i - 4) * -0.09, 1, () => { fill(c, '#2a4037', 'M-4 -5L4 -5L4 3L-4 3Z'); vol(c, BULB[b[2]], 'M-5 3C-9 10 -5 20 0 23C5 20 9 10 5 3Z', -2, 8, 18, 0.7); }));
  }, { glow: strand.map((b) => [b[0], b[1] + 10, 30, BULB[b[2]]]), blink: 1 });
  add('nametag', '소품', '이름표', null, { ball: 'body', u: 0, v: 0.36, ref: 95 }, (c, k, o) => {
    line(c, '#9d8465', 2.6, 'M-44 -18Q-30 -52 0 -58Q30 -52 44 -18'); const d = 'M-60 -20C-30 -24 30 -23 60 -19C63 -8 62 10 60 21C30 25 -30 24 -60 21C-63 8 -62 -8 -60 -20Z';
    c.save(); c.translate(2, 4); c.restore(); vol(c, k, d, -24, -14, 96, 0.8); clip(c, d, () => line(c, dk(k, 0.18), 1.5, 'M-62 -10Q0 -15 62 -8M-62 13Q-10 17 62 11M20 -20Q34 -4 62 -2'));
    oval(c, dk(k, 0.5), -46, -14, 2.8); oval(c, dk(k, 0.5), 46, -14, 2.8); const t = (o && o.name) || '이름표'; c.fillStyle = dk(k, 0.72); c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 27; c.font = `${fs}px Bagel, sans-serif`; const w = c.measureText(t).width; if (w > 100) { fs *= 100 / w; c.font = `${fs}px Bagel, sans-serif`; } c.fillText(t, 0, 3);
  }, { colors: ['#bc9b78', '#e7decf', '#90a89c'], text: 1 });
  add('gift', '소품', '선물 상자', null, G(216, -6), (c, k) => {
    const w = k === '#e9e2d5' ? RED : '#eee5d4'; vol(c, k, 'M-46 -56L46 -56L43 0Q0 5 -43 0Z', -22, -44, 96); clip(c, 'M-46 -56L46 -56L43 0Q0 5 -43 0Z', () => { for (let i = 0; i < 14; i++) oval(c, rgba(lt(k, 0.8), 0.5), -38 + (i % 7) * 13, -34 + Math.floor(i / 7) * 20 + (i % 2) * 7, 2); fill(c, 'rgba(20,20,60,.25)', 'M-50 -56L50 -56L50 -46L-50 -44Z'); c.fillStyle = w; c.fillRect(-9, -60, 18, 66); });
    vol(c, k, 'M-52 -74Q0 -78 52 -74L51 -53Q0 -49 -51 -53Z', -26, -72, 92); fill(c, w, 'M-9 -76.5L9 -76.5L9 -50.6L-9 -50.6Z'); bow(c, w === RED ? RED : '#e5d9be', 0, -78, 1);
  }, { colors: ['#667a68', '#d97757', '#56697a', '#e9e2d5'] });
  add('duck', '소품', '눈오리', null, G(-66, 58), (c) => {
    const d = 'M-36 -4C-46 -18 -42 -34 -28 -36C-20 -37 -12 -34 -6 -34C-14 -44 -12 -62 6 -65C22 -67 32 -56 30 -46C38 -45 44 -42 46 -38C42 -33 34 -32 28 -32C34 -22 34 -8 24 0C8 5 -24 5 -36 -4Z';
    vol(c, '#f3f2ee', d, -12, -42, 72);
    line(c, 'rgba(110,140,190,.55)', 3, 'M-22 -20C-10 -10 6 -10 14 -20'); line(c, 'rgba(110,140,190,.35)', 2, 'M27 -40L41 -39'); oval(c, '#9198a5', 15, -51, 3.2); [[-28, -26], [-6, -4], [4, -36], [-18, -8]].forEach((p) => oval(c, 'rgba(130,160,205,.4)', p[0], p[1], 2, 1.3)); dab(c, -32, 0, 9, 4, 0); dab(c, 22, 2, 8, 3.4, 0);
  });
  add('cat', '소품', '동네 고양이', null, G(122, 46), (c, k) => {
    const w = '#fbf4ea', dkk = dk(k, 0.35); c.strokeStyle = k; c.lineWidth = 11; c.lineCap = 'round'; c.stroke(P('M24 -6C48 -2 54 -22 44 -34')); line(c, dkk, 11, 'M47 -29L44 -34');
    vol(c, k, 'M-27 0C-32 -26 -24 -52 0 -54C24 -52 34 -26 29 0Q0 6 -27 0Z', -12, -36, 68); fill(c, w, 'M-14 0C-18 -20 -12 -38 0 -38C12 -38 18 -20 14 0Q0 4 -14 0Z'); line(c, dkk, 3.4, 'M25 -30L17 -28M28 -18L20 -17M-24 -30L-17 -28M-27 -18L-20 -17');
    fill(c, k, 'M-27 -66L-25 -95L-8 -82ZM27 -66L25 -95L8 -82Z'); fill(c, '#dcb5a6', 'M-23 -74L-22 -87L-13 -80ZM23 -74L22 -87L13 -80Z'); volOval(c, k, 0, -63, 30, 24); line(c, dkk, 3.4, 'M0 -86L0 -77M-8 -85L-7 -78M8 -85L7 -78M-29 -62L-22 -61M29 -62L22 -61'); oval(c, w, 0, -53, 13, 9);
    oval(c, '#252429', -11, -64, 3.8, 4.6); oval(c, '#252429', 11, -64, 3.8, 4.6); oval(c, '#fff', -12.2, -66, 1.3); oval(c, '#fff', 9.8, -66, 1.3); fill(c, '#c29280', 'M-3 -57.4L3 -57.4L0 -54Z'); line(c, '#43333d', 1.7, 'M-5 -51Q-2 -49 0 -53Q2 -49 5 -51');
    const s = 'M-22 -44Q0 -34 22 -44L23 -35Q0 -24 -23 -35Z'; vol(c, RED, s, -8, -42, 40); fill(c, dk(RED, 0.1), 'M8 -34L18 -36L20 -16L10 -15Z'); volOval(c, w, -9, 0, 8, 5); volOval(c, w, 9, 0, 8, 5);
  }, { colors: ['#c49562', '#4a4757', '#a7a3ad', '#e6ddcf'] });
  add('tree', '소품', '작은 트리', null, G(-214, -34), (c) => {
    fill(c, '#3d3a37', 'M-9 -26L9 -26L11 0L-11 0Z'); vol(c, RED, 'M-22 -14L22 -14L17 6Q0 10 -17 6Z', -8, -10, 40);
    [[62, -20, -84], [51, -62, -120], [38, -100, -158]].forEach((t, i) => { const w = t[0], b = t[1], p = t[2], d = `M0 ${p}C${w * 0.3} ${p + 26} ${w * 0.6} ${b - 18} ${w} ${b}Q${w * 0.76} ${b + 9} ${w * 0.6} ${b + 1}Q${w * 0.36} ${b + 13} ${w * 0.18} ${b + 4}Q0 ${b + 14} ${-w * 0.2} ${b + 4}Q${-w * 0.4} ${b + 13} ${-w * 0.6} ${b + 1}Q${-w * 0.78} ${b + 9} ${-w} ${b}C${-w * 0.6} ${b - 18} ${-w * 0.3} ${p + 26} 0 ${p}Z`; vol(c, mix('#5f7361', '#587f65', i * 0.25), d, -w * 0.3, p + 30, 96); fill(c, 'rgba(246,251,255,.92)', `M0 ${p}C${-w * 0.3} ${p + 26} ${-w * 0.6} ${b - 18} ${-w} ${b}Q${-w * 0.72} ${b - 2} ${-w * 0.62} ${b - 11}Q${-w * 0.36} ${b - 12} ${-w * 0.34} ${b - 25}Q${-w * 0.06} ${p + 28} 0 ${p}Z`); });
    line(c, '#ceb67b', 2.4, 'M-24 -121Q4 -100 30 -114M-34 -84Q4 -58 44 -74M-46 -42Q4 -12 54 -34'); [[-14, -112, 0], [14, -106, 1], [-22, -72, 2], [6, -66, 3], [32, -71, 0], [-32, -32, 1], [-4, -26, 4], [26, -26, 2]].forEach((b) => { volOval(c, BULB[b[2]], b[0], b[1], 5.4, 5.4); });
    at(c, 0, -162, 0, 1.05, () => { vol(c, '#d4b670', 'M0 -15L4.4 -5L15 -4L7 3.4L9.4 14L0 8.4L-9.4 14L-7 3.4L-15 -4L-4.4 -5Z', -4, -5, 24); });
  }, { behind: 1, glow: [[0, -162, 46, '#e2c885'], [-14, -112, 20, BULB[0]], [14, -106, 20, BULB[1]], [-22, -72, 20, BULB[2]], [6, -66, 20, BULB[3]], [32, -71, 20, BULB[0]], [-32, -32, 20, BULB[1]], [-4, -26, 20, BULB[4]], [26, -26, 20, BULB[2]]], blink: 1 });
  add('lantern', '소품', '등불', null, G(-150, 26), (c, k) => {
    ring(c, dk(k, 0.3), 3.4, 0, -82, 13, 15, 0, Math.PI, TAU); vol(c, k, 'M-21 -70C-14 -82 14 -82 21 -70L25 -63L-25 -63Z', -8, -76, 40); fill(c, '#e8b45f', 'M-19 -63L19 -63L21 -10L-21 -10Z');
    fill(c, '#f5ebd2', 'M-6 -10L-6 -28Q0 -31 6 -28L6 -10Z'); fill(c, '#d79754', 'M0 -48C7 -39 6 -31 0 -29C-6 -31 -7 -39 0 -48Z'); fill(c, '#f0e8bf', 'M0 -41C3 -36 3 -32 0 -30.6C-3 -32 -3 -36 0 -41Z'); line(c, k, 4, 'M-20 -63L-22 -10M20 -63L22 -10M-7 -63L-7.6 -10M7 -63L7.6 -10'); vol(c, k, 'M-26 -12L26 -12L28 0Q0 5 -28 0Z', -10, -9, 44); line(c, lt(k, 0.35), 1.6, 'M-24 -64L20 -64M-22 -10L18 -10');
  }, { colors: ['#45443f', '#b9593f', '#9c8051'], glow: [[0, -34, 130, '#dbad67']] });
  add('cane', '소품', '지팡이 사탕', null, { ball: 'body', u: 1.62, v: 0.2, ref: 95 }, (c, k) => {
    const d = 'M0 0L0 -78C0 -108 -42 -108 -42 -80'; line(c, dk(k, 0.35), 17, d); line(c, '#fff8f0', 14, d); const pts = []; for (let i = 0; i <= 12; i++) pts.push([0, -i * 6.5, 0]); for (let i = 1; i <= 9; i++) { const a = -(i / 9) * Math.PI; pts.push([-21 + Math.cos(a) * 21, -79 + Math.sin(a) * 22, a]); }
    pts.forEach((p, i) => { if (i % 2 === 0) at(c, p[0], p[1], p[2], 1, () => fill(c, k, 'M-7 2.6L7 -4L7 1.6L-7 8Z')); }); bow(c, '#667a68', 0, -52, 0.56);
  }, { colors: ['#d97757', '#667a68', '#d9a08e'] });
  add('bungeo', '소품', '붕어빵', null, { ball: 'body', u: -1.7, v: -0.3, ref: 95 }, (c) => {
    const d = 'M-46 -20C-38 -44 -4 -48 20 -30C30 -38 42 -44 52 -42C48 -32 47 -26 47 -20C47 -12 50 -4 53 4C42 6 30 0 21 -8C-4 10 -40 4 -46 -20Z'; vol(c, '#b58653', d, -18, -34, 76); line(c, '#885e39', 3, d);
    clip(c, d, () => { c.strokeStyle = 'rgba(128,82,48,.65)'; c.lineWidth = 2.2; for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-14 + i * 10, -38 + r * 10 + (i % 2) * 5, 6, -1.2, 1.2); c.stroke(); } line(c, 'rgba(128,82,48,.65)', 2.4, 'M28 -26L46 -34M28 -20L46 -20M28 -14L46 -4'); fill(c, 'rgba(110,56,18,.28)', 'M-50 -8C-20 14 10 4 24 -8L24 20L-50 20Z'); });
    ring(c, 'rgba(128,82,48,.8)', 2.4, -22, -20, 10, 20, 0, -1.3, 1.3); oval(c, '#dfc597', -30, -26, 5.4); oval(c, '#583b26', -30, -26, 3); line(c, '#765233', 2.6, 'M-45 -17Q-39 -13 -35 -15'); 
  });
  add('mandarin', '소품', '귤 하나', null, { ball: 'head', u: 0, v: -1.1, ref: 70 }, (c) => { c.save(); c.translate(0, -20); mandarin(c, 25); c.restore(); });
  add('sled', '소품', '나무 썰매', null, G(208, 66), (c, k) => {
    line(c, '#94969c', 5, 'M-66 0L52 0C72 0 80 -14 70 -24'); line(c, '#c5c7cb', 2, 'M-66 -1.4L52 -1.4C68 -1.4 76 -12 69 -22'); line(c, '#775a47', 6, 'M-46 -2L-42 -24M4 -2L6 -24M40 -2L40 -24'); vol(c, k, 'M-70 -34L58 -34C70 -34 78 -30 82 -24L-68 -22Z', -30, -34, 120); vol(c, lt(k, 0.14), 'M-62 -46L50 -46C62 -45 70 -40 76 -34L-68 -34Z', -20, -44, 110); line(c, dk(k, 0.35), 1.8, 'M-66 -40L66 -40'); line(c, '#d6c9af', 3, 'M74 -30C100 -34 104 -10 92 2'); dab(c, -44, -47, 14, 4.4, 0); dab(c, 10, -47, 20, 4, 0);
  }, { colors: ['#d97757', '#997759', '#56697a'] });
  add('star', '소품', '금빛 별', null, { ball: 'ground', u: 120, v: -470, ref: 100 }, (c) => { const d = 'M0 -30Q3 -28 9 -10Q28 -10 30 -7Q29 -3 14 7Q21 26 18 28Q14 28 0 17Q-14 28 -18 28Q-21 26 -14 7Q-29 -3 -30 -7Q-28 -10 -9 -10Q-3 -28 0 -30Z'; vol(c, '#cfae66', d, -8, -10, 50); }, { glow: [[0, 0, 60, '#e2c885']] });
  add('broom', '소품', '빗자루', null, G(152, -6), (c) => at(c, 0, -84, 0.06, 0.96, () => broom(c)));

  /* ---------- 투명도 지도: 자동 경계 상자와 정확한 터치 판정 ---------- */
  const HALF = 260, K = 0.5, N = HALF * 2 * K, metas = {};
  const meta = (id) => {
    if (metas[id]) return metas[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = N;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(K, 0, 0, K, HALF * K, HALF * K);
    const p = byId[id]; p.draw(c, p.colors && p.colors[0], {});
    const d = c.getImageData(0, 0, N, N).data, a = new Uint8Array(N * N); let x0 = N, y0 = N, x1 = 0, y1 = 0;
    for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 40) { a[i] = 1; const x = i % N, y = (i / N) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const m = { a, x: x0 / K - HALF, y: y0 / K - HALF, w: (x1 - x0 + 1) / K, h: (y1 - y0 + 1) / K };
    m.hit = (x, y, tol) => {
      const cx = (x + HALF) * K, cy = (y + HALF) * K, r = Math.max(1, tol * K);
      for (let q = 0; q <= 1; q += 0.5) for (let i = 0; i < (q ? 10 : 1); i++) { const px = Math.round(cx + Math.cos(i * 0.628) * r * q), py = Math.round(cy + Math.sin(i * 0.628) * r * q); if (px >= 0 && py >= 0 && px < N && py < N && a[py * N + px]) return true; }
      return false;
    };
    return (metas[id] = m);
  };
  SM.parts = parts; SM.part = byId; SM.meta = meta; SM.cats = ['눈', '코', '입', '팔', '모자', '옷', '소품'];
  SM.kit = { TAU, P, mix, dk, lt, rgba, rng, fill, line, oval, ring, clip, at, speck, shade, vol, volOval, limb, along };
})();
