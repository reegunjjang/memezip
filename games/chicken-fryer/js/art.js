// 모든 그림. 이미지 파일 없이 캔버스로만 그린다.
const Art = (() => {
  const INK = '#2b1710', PAPER = '#fff6e3', RED = '#d8311f', GOLD = '#f5b120', GREEN = '#2fa35a', TEAL = '#1c5a54';
  const TAU = Math.PI * 2;
  const F = (n) => `${n}px Fry, sans-serif`;
  const B = (n, w = 700) => `${w} ${n}px Body, sans-serif`;

  // ---- 도구 ----
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function box(c, x, y, w, h, r, fill, line = INK, lw = 2) { rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } }
  function circ(c, x, y, r, fill, line, lw = 2) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } }
  function ell(c, x, y, a, b, rot, fill, line, lw = 2) { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } }
  function text(c, s, x, y, font, fill, align = 'center', line, lw = 4) {
    c.font = font; c.textAlign = align; c.textBaseline = 'middle';
    if (line) { c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = lw; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }
  function fit(c, s, max, size, fn = F, min = 8) { c.font = fn(size); const w = c.measureText(s).width; return w > max ? Math.max(min, size * max / w) : size; }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function mix(a, b, t) { const p = hex(a), q = hex(b); t = Math.max(0, Math.min(1, t)); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  const seeded = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  // ---- 닭 ----
  // 튀김 단계별 색: 날것, 반죽, 초벌, 재벌, 과하게 익음, 탐
  function doneColor(it) {
    if (!it) return '#d98a24';
    if (it.stage === 0) return mix('#f4b3a2', '#f5e1bd', it.coat / 1.3);
    if (it.stage === 1.5) return '#ecc274';
    if (it.stage === 3) return it.q < 65 ? '#a9641f' : it.q < 90 ? '#c97a22' : '#dd9022';
    const a = it.stage === 1 ? '#f5e1bd' : '#ecc274', b = it.stage === 1 ? '#ecc274' : '#dd9022';
    if (it.p <= 1) return mix(a, b, it.p);
    const late = SIM.FRY[it.stage - 1].late, burn = SIM.FRY[it.stage - 1].burn;
    if (it.p < late) return b;
    if (it.p < burn) return mix(b, '#7c421c', (it.p - late) / (burn - late));
    return '#33241e';
  }
  function blob(rx, ry, pinch, rough, seed) {
    const p = new Path2D();
    for (let i = 0; i <= 44; i++) {
      const a = i / 44 * TAU, k = 1 + rough * (0.055 * Math.sin(9 * a + seed) + 0.04 * Math.sin(16 * a + seed * 2.3));
      const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k * (Math.cos(a) > 0 ? 1 - pinch * Math.cos(a) : 1);
      if (i) p.lineTo(x, y); else p.moveTo(x, y);
    }
    p.closePath(); return p;
  }
  const SHAPE = {};
  [0, 1].forEach((r) => {
    SHAPE['drum' + r] = blob(0.62, 0.5, 0.62, r, 1.3);
    SHAPE['chunk' + r] = blob(0.5, 0.42, 0.12, r, 4.1);
    SHAPE['wingA' + r] = blob(0.46, 0.27, 0.2, r, 2.2);
    SHAPE['wingB' + r] = blob(0.42, 0.22, 0.4, r, 5.2);
  });
  function flecks(c, n, rx, ry, seed, col, r) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = seeded(seed + i) * TAU, d = Math.sqrt(seeded(seed + i + 50)) * 0.8;
      c.beginPath(); c.ellipse(Math.cos(a) * d * rx, Math.sin(a) * d * ry, r * (0.6 + seeded(seed + i + 90)), r * 0.65, a, 0, TAU); c.fill();
    }
  }
  function piece(c, kind, x, y, s, rot, look, seed) {
    const { col, rough, sauce } = look, k = rough ? 1 : 0;
    const base = sauce === 'y' ? '#cf2f1c' : sauce === 's' ? '#71380f' : col;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round'; c.lineWidth = 0.075; c.strokeStyle = INK;
    const body = (path, rx, ry, sd) => {
      c.fillStyle = base; c.fill(path); c.save(); c.clip(path);
      c.fillStyle = mix(base, INK, 0.24); c.beginPath(); c.ellipse(0.05, ry * 0.95, rx * 1.1, ry * 0.7, 0, 0, TAU); c.fill();
      if (rough) { flecks(c, 9, rx, ry, sd, mix(base, '#fff2c8', 0.42), 0.055); flecks(c, 7, rx, ry, sd + 200, mix(base, INK, 0.3), 0.045); }
      if (sauce === 'y') flecks(c, 6, rx, ry, sd + 300, '#ffe9b0', 0.045);
      if (sauce === 's') { flecks(c, 5, rx, ry, sd + 300, '#f3dca6', 0.05); flecks(c, 4, rx, ry, sd + 340, '#6fae4a', 0.05); }
      c.strokeStyle = sauce ? 'rgba(255,240,215,.85)' : 'rgba(255,247,220,.55)'; c.lineWidth = sauce ? 0.08 : 0.06; c.lineCap = 'round';
      c.beginPath(); c.ellipse(-0.04, 0, rx * 0.68, ry * 0.66, 0, Math.PI * 1.12, Math.PI * 1.5); c.stroke();
      c.restore(); c.strokeStyle = INK; c.lineWidth = 0.075; c.stroke(path);
    };
    if (kind === 'drum') {
      c.fillStyle = PAPER; c.beginPath(); c.arc(1.0, -0.1, 0.13, 0, TAU); c.arc(1.02, 0.11, 0.13, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.rect(0.5, -0.09, 0.48, 0.18); c.fill(); c.beginPath(); c.moveTo(0.5, -0.09); c.lineTo(0.92, -0.09); c.moveTo(0.5, 0.09); c.lineTo(0.92, 0.09); c.stroke();
      body(SHAPE['drum' + k], 0.62, 0.5, seed);
    } else if (kind === 'wing') {
      c.save(); c.translate(0.3, 0.12); c.rotate(-0.75); body(SHAPE['wingB' + k], 0.42, 0.22, seed + 9); c.restore();
      c.save(); c.translate(-0.2, 0); c.rotate(0.35); body(SHAPE['wingA' + k], 0.46, 0.27, seed); c.restore();
    } else body(SHAPE['chunk' + k], 0.5, 0.42, seed);
    c.restore();
  }
  // 한 마리 묶음. 그림이 비싸서 색 단계별로 한 번만 그려 둔다.
  const cache = new Map();
  function sprite(key, w, h, dpr, draw) {
    let cv = cache.get(key);
    if (!cv) {
      if (cache.size > 260) cache.clear();
      cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
      const c = cv.getContext('2d'); c.scale(dpr, dpr); c.translate(w / 2, h / 2); draw(c); cache.set(key, cv);
    }
    return cv;
  }
  function look(it) {
    const rough = !!it && !(it.stage === 0 && it.coat < 1.3);
    return { col: doneColor(it), rough };
  }
  function batch(c, x, y, s, it, dpr = 2) {
    const L = look(it), S = Math.round(s), key = `b${S}|${L.col}|${L.rough}|${dpr}`, w = S * 2.7;
    const cv = sprite(key, w, w, dpr, (g) => {
      piece(g, 'chunk', -0.42 * S, -0.35 * S, S * 0.95, 0.3, L, 11);
      piece(g, 'wing', 0.45 * S, -0.34 * S, S * 0.9, -0.2, L, 23);
      piece(g, 'chunk', 0.42 * S, 0.32 * S, S * 0.9, -0.4, L, 37);
      piece(g, 'drum', -0.32 * S, 0.24 * S, S * 0.98, 2.5, L, 41);
    });
    c.drawImage(cv, x - w / 2, y - w / 2, w, w);
  }
  function half(c, x, y, s, it, sauce, side, dpr = 2) {
    const L = { ...look(it), rough: true, sauce: sauce === 'f' ? null : sauce }, S = Math.round(s), key = `h${S}|${L.col}|${sauce}|${side}|${dpr}`, w = S * 2.8;
    const cv = sprite(key, w, w, dpr, (g) => {
      if (side) { piece(g, 'chunk', 0.1 * S, -0.42 * S, S * 0.85, 0.5, L, 61); piece(g, 'wing', -0.02 * S, 0.3 * S, S * 0.98, 0.25, L, 67); } else {
        piece(g, 'chunk', 0.2 * S, -0.42 * S, S * 0.85, -0.3, L, 71); piece(g, 'drum', -0.02 * S, 0.24 * S, S * 0.88, 2.35, L, 83);
      }
    });
    c.drawImage(cv, x - w / 2, y - w / 2, w, w);
  }

  // ---- 곁들이 ----
  function radish(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-0.85, -0.3); c.lineTo(0.85, -0.3); c.lineTo(0.66, 0.75); c.lineTo(-0.66, 0.75); c.closePath(); c.fillStyle = '#e9f5ee'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.14; c.stroke();
    [[-0.45, -0.42, 0.2], [0.1, -0.55, -0.15], [0.52, -0.35, 0.3], [-0.12, -0.2, 0.5]].forEach(([a, b, r]) => { c.save(); c.translate(a, b); c.rotate(r); box(c, -0.24, -0.24, 0.48, 0.48, 0.08, '#ffffff', INK, 0.1); c.restore(); });
    c.fillStyle = '#58b368'; c.fillRect(-0.62, 0.12, 1.24, 0.32); c.restore();
  }
  function can(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    box(c, -0.5, -0.85, 1, 1.7, 0.2, '#3a2a55', INK, 0.14); c.fillStyle = '#ffd34d'; c.fillRect(-0.43, -0.3, 0.86, 0.55);
    circ(c, -0.12, -0.02, 0.1, '#3a2a55'); circ(c, 0.16, -0.12, 0.07, '#3a2a55');
    ell(c, 0, -0.8, 0.42, 0.13, 0, '#d5dbe2', INK, 0.1); c.restore();
  }
  function flame(c, x, y, s, t, on = true) {
    c.save(); c.translate(x, y); c.scale(s, s); const w = on ? Math.sin(t * 13) * 0.08 : 0;
    const shape = (k) => { c.beginPath(); c.moveTo(0, -1 * k); c.bezierCurveTo(0.2 + w, -0.5 * k, 0.75 * k, -0.2 * k, 0.62 * k, 0.35 * k); c.bezierCurveTo(0.5 * k, 0.85 * k, -0.5 * k, 0.85 * k, -0.62 * k, 0.35 * k); c.bezierCurveTo(-0.72 * k, -0.05 * k, -0.3 * k, -0.2 * k, -0.24 * k, -0.5 * k); c.bezierCurveTo(-0.1 * k, -0.4 * k, -0.06 * k, -0.7 * k, 0, -1 * k); c.closePath(); };
    shape(1); c.fillStyle = on ? '#ff6a1f' : '#8e9a98'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.14; c.lineJoin = 'round'; c.stroke();
    if (on) { c.translate(0, 0.28); shape(0.5); c.fillStyle = '#ffd84d'; c.fill(); } c.restore();
  }
  function star(c, x, y, r, fill, line, lw = 2) {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath();
    c.lineJoin = 'round'; if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); }
  }

  // ---- 손님 얼굴. mood 0 기분 좋음, 1 초조, 2 화남 ----
  function face(c, id, x, y, r, mood) {
    c.save(); c.translate(x, y); c.scale(r, r); c.lineJoin = 'round'; c.lineCap = 'round';
    const lw = 0.11, skin = { student: '#ffd9b5', uncle: '#eeb98a', rider: '#f3c69c', granny: '#f6d3b0', office: '#ffdcbc', fan: '#f1bf90' }[id];
    const S = (f) => { c.fillStyle = f; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
    if (id === 'student') { c.beginPath(); c.arc(0, -0.05, 1.0, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(0.92, 0.6); c.lineTo(-0.92, 0.6); c.closePath(); S('#3b2a26'); }
    if (id === 'granny') { [[-0.75, -0.35], [-0.42, -0.8], [0.05, -0.95], [0.5, -0.75], [0.8, -0.3]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 0.36, 0, TAU); S('#d9d5dc'); }); }
    c.beginPath(); c.ellipse(0, 0.08, 0.8, 0.82, 0, 0, TAU); S(mood === 2 ? mix(skin, '#e8452c', 0.38) : skin);
    if (id === 'student') { c.beginPath(); c.moveTo(-0.78, -0.02); c.quadraticCurveTo(-0.7, -0.8, 0, -0.78); c.quadraticCurveTo(0.7, -0.8, 0.78, -0.02); c.quadraticCurveTo(0.3, -0.3, 0.1, -0.42); c.quadraticCurveTo(-0.3, -0.2, -0.78, -0.02); S('#3b2a26'); }
    if (id === 'uncle') { c.beginPath(); c.arc(-0.78, 0.0, 0.2, 0, TAU); S('#2f2a2a'); c.beginPath(); c.arc(0.78, 0.0, 0.2, 0, TAU); S('#2f2a2a'); c.beginPath(); c.moveTo(-0.25, -0.72); c.quadraticCurveTo(0, -1.0, 0.3, -0.76); c.strokeStyle = INK; c.lineWidth = 0.09; c.stroke(); }
    if (id === 'rider') { c.beginPath(); c.arc(0, -0.02, 0.98, Math.PI * 1.0, TAU); c.lineTo(0.98, 0.0); c.lineTo(-0.98, 0.0); c.closePath(); S('#2f8f7d'); c.beginPath(); c.rect(-0.8, -0.34, 1.6, 0.2); S('#c9f1ec'); }
    if (id === 'office') { c.beginPath(); c.moveTo(-0.8, 0.0); c.quadraticCurveTo(-0.85, -0.95, 0.1, -0.9); c.quadraticCurveTo(0.95, -0.85, 0.8, 0.0); c.quadraticCurveTo(0.55, -0.45, 0.2, -0.45); c.lineTo(-0.35, -0.38); c.quadraticCurveTo(-0.65, -0.35, -0.8, 0.0); S('#40312c'); }
    if (id === 'fan') { c.beginPath(); c.arc(0, -0.1, 0.92, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); S('#f0b51d'); c.beginPath(); c.arc(0, -1.02, 0.17, 0, TAU); S(PAPER); c.fillStyle = '#d8311f'; c.fillRect(-0.62, 0.3, 0.26, 0.1); c.fillRect(0.36, 0.3, 0.26, 0.1); }
    // 눈썹, 눈, 입
    c.strokeStyle = INK; c.lineWidth = 0.1; c.fillStyle = INK;
    const ey = 0.08;
    [-1, 1].forEach((d) => {
      if (mood === 2) { c.beginPath(); c.moveTo(d * 0.5, ey - 0.26); c.lineTo(d * 0.18, ey - 0.1); c.stroke(); }
      if (mood === 0) { c.beginPath(); c.arc(d * 0.32, ey + 0.06, 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { c.beginPath(); c.arc(d * 0.32, ey + 0.04, 0.09, 0, TAU); c.fill(); }
    });
    if (id === 'granny' || id === 'office') { c.lineWidth = 0.07; [-0.32, 0.32].forEach((a) => { c.beginPath(); c.arc(a, ey + 0.03, 0.24, 0, TAU); c.stroke(); }); }
    c.lineWidth = 0.1; c.beginPath();
    if (mood === 0) { c.arc(0, 0.36, 0.24, 0.1, Math.PI - 0.1); c.closePath(); c.fillStyle = '#b3261a'; c.fill(); } else if (mood === 1) { c.moveTo(-0.18, 0.5); c.lineTo(0.18, 0.48); } else c.arc(0, 0.64, 0.22, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.restore();
  }

  // ---- 간판 수탉: 왜 웃고 있는지는 아무도 모른다 ----
  function rooster(c, x, y, s, t = 0, blink = true) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 0.055;
    const fs = (f) => { c.fillStyle = f; c.fill(); c.stroke(); };
    // 꼬리
    [[-0.95, -0.55, '#e8a21c'], [-1.08, -0.2, '#d8311f'], [-1.0, 0.15, '#1f7a6c']].forEach(([a, b, f]) => { c.beginPath(); c.moveTo(-0.45, 0.45); c.quadraticCurveTo(a, b + 0.35, a - 0.05, b); c.quadraticCurveTo(a + 0.45, b - 0.15, -0.3, 0.1); c.closePath(); fs(f); });
    // 다리
    c.lineWidth = 0.09; c.strokeStyle = '#d98212'; [-0.2, 0.2].forEach((a) => { c.beginPath(); c.moveTo(a, 0.95); c.lineTo(a, 1.24); c.lineTo(a - 0.12, 1.3); c.moveTo(a, 1.24); c.lineTo(a + 0.14, 1.3); c.stroke(); }); c.strokeStyle = INK; c.lineWidth = 0.055;
    // 몸과 머리
    c.beginPath(); c.moveTo(-0.34, -0.72); c.bezierCurveTo(-0.45, -0.2, -0.78, 0.05, -0.7, 0.5); c.bezierCurveTo(-0.62, 1.1, 0.62, 1.1, 0.68, 0.45); c.bezierCurveTo(0.72, 0.0, 0.42, -0.3, 0.36, -0.72); c.bezierCurveTo(0.28, -1.12, -0.26, -1.12, -0.34, -0.72); c.closePath(); fs('#fffaf0');
    // 볏
    c.beginPath(); c.moveTo(-0.28, -0.92); c.bezierCurveTo(-0.5, -1.3, -0.2, -1.38, -0.12, -1.16); c.bezierCurveTo(-0.1, -1.5, 0.16, -1.46, 0.12, -1.16); c.bezierCurveTo(0.28, -1.36, 0.46, -1.16, 0.26, -0.92); c.quadraticCurveTo(0, -1.06, -0.28, -0.92); c.closePath(); fs(RED);
    // 앞치마
    c.beginPath(); c.moveTo(-0.44, 0.08); c.quadraticCurveTo(0, 0.24, 0.46, 0.08); c.lineTo(0.6, 0.72); c.quadraticCurveTo(0, 1.05, -0.62, 0.72); c.closePath(); fs(RED);
    text(c, '닭', 0, 0.52, F(0.4), '#ffe9b0');
    // 볼과 눈
    circ(c, -0.24, -0.5, 0.09, '#ffb39c');
    const shut = blink && (t % 3.4) < 0.12;
    c.lineWidth = 0.06; [-0.1, 0.22].forEach((a) => { if (shut) { c.beginPath(); c.moveTo(a - 0.07, -0.68); c.lineTo(a + 0.07, -0.68); c.stroke(); } else { circ(c, a, -0.68, 0.08, INK); circ(c, a + 0.025, -0.705, 0.028, '#fff'); } });
    // 부리: 활짝
    c.lineWidth = 0.045; [0.04, 0.2].forEach((a) => { c.beginPath(); c.ellipse(a, -0.27, 0.075, 0.13, 0, 0, TAU); fs(RED); });
    c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.06, -0.52); c.quadraticCurveTo(0.12, -0.62, 0.36, -0.5); c.quadraticCurveTo(0.16, -0.18, -0.06, -0.52); c.closePath(); fs('#a3201a'); c.beginPath(); c.moveTo(-0.08, -0.53); c.quadraticCurveTo(0.12, -0.66, 0.4, -0.5); c.quadraticCurveTo(0.14, -0.4, -0.08, -0.53); c.closePath(); fs('#ffb01f');
    // 엄지 척 날개
    c.save(); c.translate(0.6, 0.12); c.rotate(-0.12 + Math.sin(t * 2.4) * 0.05);
    c.beginPath(); c.moveTo(-0.16, 0.26); c.quadraticCurveTo(0.2, 0.34, 0.4, 0.06); c.lineTo(0.28, -0.12); c.quadraticCurveTo(0.05, 0.0, -0.1, -0.04); c.closePath(); fs('#fffaf0');
    c.beginPath(); c.moveTo(0.36, -0.12); c.bezierCurveTo(0.34, -0.34, 0.4, -0.5, 0.5, -0.5); c.bezierCurveTo(0.62, -0.48, 0.54, -0.3, 0.55, -0.2); c.lineTo(0.72, -0.2); c.bezierCurveTo(0.86, -0.18, 0.84, 0.14, 0.7, 0.16); c.lineTo(0.42, 0.16); c.bezierCurveTo(0.24, 0.14, 0.22, -0.08, 0.36, -0.12); c.closePath(); fs('#fffaf0');
    c.lineWidth = 0.035; [-0.08, 0.04].forEach((b) => { c.beginPath(); c.moveTo(0.62, b); c.lineTo(0.78, b); c.stroke(); }); c.restore();
    // 왼쪽 날개 허리춤
    c.lineWidth = 0.055; c.beginPath(); c.moveTo(-0.58, 0.05); c.bezierCurveTo(-0.95, 0.2, -0.9, 0.55, -0.55, 0.6); c.quadraticCurveTo(-0.7, 0.35, -0.5, 0.25); c.closePath(); fs('#fffaf0');
    c.restore();
  }

  // ---- 간판 ----
  function sign(c, cx, cy, W, lit = 1) {
    const H = W * 0.47, x = cx - W / 2, y = cy - H / 2, u = W / 400;
    box(c, x + 5 * u, y + 7 * u, W, H, 12 * u, INK, null);
    box(c, x, y, W, H, 12 * u, GOLD, INK, 4 * u); box(c, x + 9 * u, y + 9 * u, W - 18 * u, H - 18 * u, 7 * u, null, RED, 3 * u);
    const s1 = fit(c, '전설의 동네 치킨집', W * 0.5, 27 * u);
    box(c, cx - W * 0.31, y + 20 * u, W * 0.62, 38 * u, 6 * u, RED, null); text(c, '전설의 동네 치킨집', cx, y + 40 * u, F(s1 * 1.08), PAPER);
    const s2 = fit(c, '반반무많이', W * 0.84, 82 * u); const ty = y + 106 * u;
    c.save(); c.lineJoin = 'round'; text(c, '반반무많이', cx + 3 * u, ty + 5 * u, F(s2), INK, 'center', INK, 11 * u);
    text(c, '반반무많이', cx, ty, F(s2), PAPER, 'center', INK, 9 * u);
    // 반반답게 앞은 황금색, 뒤는 양념색
    c.font = F(s2); c.textAlign = 'center'; const tw = c.measureText('반반무많이').width;
    c.save(); c.beginPath(); c.rect(cx - tw / 2 - 5, ty - s2, tw * 0.5 + 5, s2 * 2); c.clip(); text(c, '반반무많이', cx, ty, F(s2), '#fff3cf'); c.restore();
    c.save(); c.beginPath(); c.rect(cx, ty - s2, tw, s2 * 2); c.clip(); text(c, '반반무많이', cx, ty, F(s2), RED); c.restore(); c.restore();
    const s3 = 24 * u; text(c, '튀김 마스터', cx, y + 162 * u, F(s3), INK);
    [-1, 1].forEach((d) => { for (let i = 0; i < 3; i++) star(c, cx + d * (82 + i * 24) * u, y + 162 * u, 7 * u, RED); });
    // 테두리 전구
    const n = 16; for (let i = 0; i < n; i++) { const on = (Math.floor(lit * 2) + i) % 2; const bx = x + W * (i + 0.5) / n; circ(c, bx, y + 1 * u, 4 * u, on ? '#fff7cf' : '#b97a10', INK, 1.5 * u); circ(c, bx, y + H - 1 * u, 4 * u, on ? '#b97a10' : '#fff7cf', INK, 1.5 * u); }
  }
  function awning(c, x, y, w, h, n) {
    const sw = w / n;
    for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x + i * sw, y); c.lineTo(x + (i + 1) * sw, y); c.lineTo(x + (i + 1) * sw, y + h * 0.68); c.arc(x + (i + 0.5) * sw, y + h * 0.68, sw / 2, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? PAPER : RED; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
  }
  // 첫 화면과 공유 이미지에 쓰는 가게 앞 밤 풍경
  function street(c, w, h, t, o = {}) {
    c.fillStyle = '#143b41'; c.fillRect(0, 0, w, h);
    const land = w / h > 1.05, gy = o.gy || h * (land ? 0.86 : 0.8);
    circ(c, w * 0.87, h * 0.09, Math.min(w, h) * 0.055, '#ffe9a8');
    for (let i = 0; i < 9; i++) {
      const bw = w / 8, bx = i * bw - bw * 0.4, bh = h * (0.28 + seeded(i + 3) * 0.32); c.fillStyle = i % 2 ? '#0f3036' : '#0c292f'; c.fillRect(bx, gy - bh, bw * 1.05, bh);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 7; b++) if (seeded(i * 31 + a * 7 + b) > 0.62) { c.fillStyle = seeded(i + a + b) > 0.5 ? '#e7b95a' : '#7fb8a8'; c.globalAlpha = 0.55; c.fillRect(bx + bw * (0.16 + a * 0.28), gy - bh + 14 + b * 26, bw * 0.14, 11); c.globalAlpha = 1; }
    }
    c.fillStyle = '#23211f'; c.fillRect(0, gy, w, h - gy); c.fillStyle = '#3a3632'; c.fillRect(0, gy, w, 7);
    const cx = o.cx || w / 2, W = o.W || Math.min(w * 0.92, land ? h * 0.92 : 430), signY = o.signY || h * (land ? 0.27 : 0.27);
    const sh = W * 0.47, top = signY + sh / 2 - 4, bw = W * 0.94;
    box(c, cx - bw / 2, signY - sh * 0.2, bw, gy - signY + sh * 0.2, 4, '#7c3a22', INK, 3);
    // 유리창
    const wy = top + W * 0.13, wh = gy - wy - 14, wx = cx - bw / 2 + 12, ww = bw - 24;
    box(c, wx, wy, ww, wh, 4, '#ffcf6b', INK, 3);
    if (wh > 30) {
      c.save(); rr(c, wx, wy, ww, wh, 4); c.clip(); c.fillStyle = '#ffe09a'; c.fillRect(wx, wy, ww, wh * 0.4);
      const cy = gy - 14 - Math.min(26, wh * 0.18), s = Math.min(ww * 0.13, wh * 0.26);
      c.fillStyle = '#b9552f'; c.fillRect(wx, cy, ww, 60); c.fillStyle = INK; c.fillRect(wx, cy, ww, 3);
      const it = { stage: 3, q: 100 }, dpr = 2;
      for (let k = 0; k < 3; k++) batch(c, wx + ww * (0.13 + k * 0.105), cy - s * 0.75, s * 0.8, it, dpr);
      batch(c, wx + ww * 0.185, cy - s * 1.65, s * 0.8, it, dpr); batch(c, wx + ww * 0.29, cy - s * 1.6, s * 0.8, it, dpr);
      openBox(c, wx + ww * 0.57, cy - s * 0.95, s * 3.3, s * 1.9, { item: it, halves: ['f', 'y'] }, dpr);
      for (let i = 0; i < 3; i++) radish(c, wx + ww * (0.81 + i * 0.07), cy - s * 0.34, s * 0.42);
      radish(c, wx + ww * 0.845, cy - s * 0.95, s * 0.42); radish(c, wx + ww * 0.915, cy - s * 0.95, s * 0.42);
      if (!o.still) for (let i = 0; i < 6; i++) { const p = (t * 0.28 + i / 6) % 1; c.globalAlpha = (1 - p) * 0.4; circ(c, wx + ww * (0.12 + (i % 6) * 0.11) + Math.sin(t + i) * 6, cy - s * 1.8 - p * wh * 0.5, 6 + p * 14, '#fff'); c.globalAlpha = 1; }
      c.restore(); box(c, wx, wy, ww, wh, 4, null, INK, 3);
    }
    awning(c, cx - bw / 2 - 8, top, bw + 16, W * 0.13, 13);
    sign(c, cx, signY, W, o.still ? 0 : t);
    rooster(c, o.rx || cx + W * 0.3, o.ry || signY - sh * 0.5 - W * 0.128, o.rs || W * 0.1, t);
  }

  // ---- 포장 상자(펼친 모습) ----
  function openBox(c, cx, cy, w, h, b, dpr = 2) {
    const x = cx - w / 2, y = cy - h / 2;
    box(c, x - 3, y - 3, w + 6, h + 6, 7, RED, INK, 2.2);
    c.save(); rr(c, x - 3, y - 3, w + 6, h + 6, 7); c.clip(); c.fillStyle = PAPER; for (let i = -1; i < w / 14 + 1; i++) c.fillRect(x + i * 14, y - 3, 7, 5), c.fillRect(x + i * 14, y + h - 2, 7, 5); c.restore();
    box(c, x + 3, y + 3, w - 6, h - 6, 4, '#ffe9bf', INK, 1.6);
    c.save(); rr(c, x + 3, y + 3, w - 6, h - 6, 4); c.clip();
    c.fillStyle = '#f7d79a'; c.fillRect(x + 3, y + h * 0.62, w - 6, h * 0.4);
    const s = Math.min(w * 0.235, h * 0.44);
    half(c, x + w * 0.27, cy + h * 0.02, s, b.item, b.halves[0], 0, dpr); half(c, x + w * 0.735, cy + h * 0.02, s, b.item, b.halves[1], 1, dpr);
    c.restore();
    c.fillStyle = PAPER; c.fillRect(cx - 2, y + 3, 4, h - 6); c.fillStyle = INK; c.fillRect(cx - 3, y + 3, 1.3, h - 6); c.fillRect(cx + 1.7, y + 3, 1.3, h - 6);
  }

  return { INK, PAPER, RED, GOLD, GREEN, TEAL, TAU, F, B, rr, box, circ, ell, text, fit, mix, seeded, doneColor, piece, batch, half, radish, can, flame, star, face, rooster, sign, awning, street, openBox, clear: () => cache.clear() };
})();
