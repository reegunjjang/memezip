/* 고양이, 물건, 고무장갑, 부엌을 전부 캔버스 도형으로 직접 그린다. 외부 이미지는 쓰지 않는다. */
(function () {
  'use strict';
  const INK = '#2b1b1e';
  const TAU = Math.PI * 2;
  const DISPLAY = 'Jua, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function fs(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw !== 0) { c.strokeStyle = INK; c.lineWidth = lw || 5; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function line(c, pts, color, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = color || INK; c.lineWidth = lw || 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); }
  function outlined(c, text, x, y, size, fill, opt) {
    opt = opt || {};
    c.font = (opt.weight || '') + ' ' + size + 'px ' + (opt.font || DISPLAY);
    c.textAlign = opt.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = opt.stroke || INK; c.lineWidth = opt.lw || size * .22;
    c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y);
  }

  /* ---------- 물건: 바닥 중앙이 (0,0) ---------- */
  const DRAW = {
    water(c) {
      c.beginPath(); c.moveTo(-32, -92); c.lineTo(32, -92); c.lineTo(25, -3); c.lineTo(-25, -3); c.closePath(); fs(c, '#e9fbff', 0);
      c.beginPath(); c.moveTo(-29, -62); c.quadraticCurveTo(-14, -70, 0, -62); c.quadraticCurveTo(14, -54, 29, -62); c.lineTo(25, -3); c.lineTo(-25, -3); c.closePath(); fs(c, '#5cc3ee', 0);
      c.beginPath(); c.moveTo(-32, -92); c.lineTo(32, -92); c.lineTo(25, -3); c.lineTo(-25, -3); c.closePath(); fs(c);
      line(c, [-19, -78, -15, -22], '#fff', 6);
    },
    mug(c) {
      c.beginPath(); c.ellipse(36, -40, 20, 22, 0, -1.7, 1.7); c.strokeStyle = INK; c.lineWidth = 21; c.stroke(); c.strokeStyle = '#f04e3e'; c.lineWidth = 11; c.stroke();
      rr(c, -40, -78, 74, 76, [6, 6, 20, 20]); fs(c, '#f04e3e');
      ell(c, -3, -78, 37, 9); fs(c, '#5a2f22');
      c.beginPath(); c.moveTo(-3, -22); c.bezierCurveTo(-40, -44, -18, -64, -3, -48); c.bezierCurveTo(12, -64, 34, -44, -3, -22); fs(c, '#fff', 0);
    },
    buds(c) {
      rr(c, -14, -92, 9, 40, 5); fs(c, '#fff', 4); rr(c, 8, -92, 9, 40, 5); fs(c, '#fff', 4);
      ell(c, -13, -92, 12, 12); fs(c, '#fff', 4); ell(c, 16, -92, 12, 12); fs(c, '#fff', 4);
      ell(c, -16, -92, 4, 6); fs(c, INK, 0); ell(c, 19, -92, 4, 6); fs(c, INK, 0);
      rr(c, -42, -62, 84, 60, 24); fs(c, '#fdfdfb'); line(c, [-40, -42, 40, -42], INK, 4);
      ell(c, 0, -26, 4, 4); fs(c, '#38c172', 0);
    },
    phone(c) {
      c.save(); c.rotate(-.05);
      rr(c, -30, -112, 60, 110, 13); fs(c, '#3a3f52');
      rr(c, -23, -104, 46, 94, 8); fs(c, '#ffd23e', 0);
      ell(c, 0, -52, 17, 14); fs(c, '#f59a36', 0);
      c.beginPath(); c.moveTo(-16, -58); c.lineTo(-15, -76); c.lineTo(-3, -65); c.moveTo(16, -58); c.lineTo(15, -76); c.lineTo(3, -65); fs(c, '#f59a36', 0);
      ell(c, -6, -54, 2.5, 3); fs(c, INK, 0); ell(c, 6, -54, 2.5, 3); fs(c, INK, 0);
      rr(c, -10, -101, 20, 6, 3); fs(c, INK, 0);
      outlined(c, '9:41', 0, -86, 13, '#fff', { lw: 3 });
      c.restore();
    },
    plant(c) {
      const leaf = (r, l, f) => { c.save(); c.translate(0, -48); c.rotate(r); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-20, -l * .55, 0, -l); c.quadraticCurveTo(20, -l * .55, 0, 0); fs(c, f, 4.5); c.restore(); };
      leaf(-1.05, 48, '#2f9e5b'); leaf(1.05, 48, '#2f9e5b'); leaf(-.5, 62, '#46bd72'); leaf(.5, 62, '#46bd72'); leaf(0, 70, '#5fd088');
      c.beginPath(); c.moveTo(-32, -44); c.lineTo(32, -44); c.lineTo(23, -2); c.lineTo(-23, -2); c.closePath(); fs(c, '#d9673b');
      rr(c, -37, -54, 74, 16, 5); fs(c, '#ee8150');
    },
    console(c) {
      rr(c, -56, -62, 112, 60, 14); fs(c, '#f1503f');
      c.save(); rr(c, -56, -62, 112, 60, 14); c.clip(); c.fillStyle = '#22b8cf'; c.fillRect(-60, -70, 26, 80); c.restore();
      rr(c, -56, -62, 112, 60, 14); fs(c);
      rr(c, -34, -58, 68, 52, 4); fs(c, '#262b3d', 4);
      c.fillStyle = '#77d05f'; c.fillRect(-31, -20, 62, 11);
      rr(c, -20, -34, 12, 14, 3); fs(c, '#ffd23e', 0); ell(c, 14, -40, 5, 5); fs(c, '#ffd23e', 0);
      ell(c, -45, -43, 5, 5); fs(c, INK, 0); ell(c, 45, -22, 5, 5); fs(c, INK, 0);
      ell(c, 45, -46, 3, 3); fs(c, INK, 0); ell(c, -45, -22, 3, 3); fs(c, INK, 0);
    },
    laptop(c) {
      rr(c, -54, -86, 108, 78, 8); fs(c, '#c9ced8'); rr(c, -46, -78, 92, 62, 3); fs(c, '#26324d', 0);
      line(c, [-36, -66, -10, -66], '#7be0a4', 5); line(c, [-28, -55, 14, -55], '#ffd23e', 5); line(c, [-28, -44, 2, -44], '#ff8fb0', 5); line(c, [-36, -33, -16, -33], '#7be0a4', 5);
      rr(c, -62, -12, 124, 11, [2, 2, 8, 8]); fs(c, '#e4e7ec'); 
    },
    ramen(c) {
      line(c, [6, -52, 44, -106], INK, 11); line(c, [6, -52, 44, -106], '#c98a4b', 5); line(c, [20, -50, 56, -98], INK, 11); line(c, [20, -50, 56, -98], '#c98a4b', 5);
      ell(c, 0, -52, 52, 15); fs(c, '#f0672c');
      c.strokeStyle = '#ffe08a'; c.lineWidth = 4.5; for (let i = -1; i < 2; i++) { c.beginPath(); c.arc(i * 17 - 5, -50, 10, Math.PI, TAU); c.stroke(); }
      ell(c, -20, -55, 13, 8); fs(c, '#fff', 3); ell(c, -20, -56, 6, 4); fs(c, '#ffb52e', 0);
      c.beginPath(); c.moveTo(-52, -50); c.bezierCurveTo(-50, -10, -30, -2, -20, -2); c.lineTo(20, -2); c.bezierCurveTo(30, -2, 50, -10, 52, -50); c.bezierCurveTo(30, -34, -30, -34, -52, -50); fs(c, '#ffcf3d');
    },
    cake(c) {
      line(c, [0, -72, 0, -94], INK, 11); line(c, [0, -72, 0, -94], '#6ac7f0', 5);
      c.beginPath(); c.moveTo(0, -114); c.quadraticCurveTo(10, -100, 0, -96); c.quadraticCurveTo(-10, -100, 0, -114); fs(c, '#ffd23e', 3);
      rr(c, -44, -68, 88, 60, 10); fs(c, '#f7c98b');
      c.beginPath(); c.moveTo(-44, -44); c.lineTo(-44, -60); c.quadraticCurveTo(-44, -70, -34, -70); c.lineTo(34, -70); c.quadraticCurveTo(44, -70, 44, -60); c.lineTo(44, -44);
      c.quadraticCurveTo(33, -28, 22, -44); c.quadraticCurveTo(11, -30, 0, -44); c.quadraticCurveTo(-11, -28, -22, -44); c.quadraticCurveTo(-33, -30, -44, -44); fs(c, '#fff');
      ell(c, -24, -74, 9, 9); fs(c, '#ef3e4a', 4); ell(c, 24, -74, 9, 9); fs(c, '#ef3e4a', 4);
      rr(c, -52, -10, 104, 9, 4); fs(c, '#fff', 4);
    },
    robot(c) {
      rr(c, -40, -14, 80, 12, 4); fs(c, '#3a3f52');
      rr(c, -25, -34, 18, 22, 3); fs(c, '#4b6bdc'); rr(c, 7, -34, 18, 22, 3); fs(c, '#4b6bdc');
      rr(c, -42, -70, 15, 34, 6); fs(c, '#ef4444'); rr(c, 27, -70, 15, 34, 6); fs(c, '#ef4444');
      rr(c, -28, -72, 56, 42, 7); fs(c, '#f4f4f0'); c.beginPath(); c.moveTo(-14, -62); c.lineTo(14, -62); c.lineTo(0, -44); c.closePath(); fs(c, '#ffd23e', 4);
      rr(c, -19, -104, 38, 32, 7); fs(c, '#f4f4f0'); rr(c, -14, -94, 28, 10, 3); fs(c, '#22d3a7', 3.5);
      line(c, [-10, -106, -22, -120], '#ffd23e', 7); line(c, [10, -106, 22, -120], '#ffd23e', 7);
    }
  };
  const ITEMS = {
    water: { half: 34, h: 96, bits: ['#bdeefd', '#e9fbff', '#5cc3ee'], wet: '#5cc3ee', w: 1 },
    ramen: { half: 54, h: 108, bits: ['#ffcf3d', '#ffe08a', '#f0672c'], wet: '#f0672c', w: 1 },
    mug: { half: 46, h: 88, bits: ['#f04e3e', '#c93a2c', '#fff'], wet: '#5a2f22', w: 1 },
    cake: { half: 50, h: 114, bits: ['#fff', '#f7c98b', '#ef3e4a'], wet: '#ffe7ef', w: .8 },
    plant: { half: 40, h: 116, bits: ['#d9673b', '#46bd72', '#6b4329'], wet: null, w: 1 },
    robot: { half: 42, h: 122, bits: ['#ef4444', '#4b6bdc', '#f4f4f0', '#ffd23e'], wet: null, w: .8 },
    buds: { half: 42, h: 104, bits: ['#fff', '#e5e5e0', '#38c172'], wet: null, w: 1 },
    console: { half: 56, h: 64, bits: ['#f1503f', '#22b8cf', '#262b3d'], wet: null, w: 1 },
    phone: { half: 34, h: 114, bits: ['#3a3f52', '#ffd23e', '#c7e8ff'], wet: null, w: 1 },
    laptop: { half: 62, h: 88, bits: ['#c9ced8', '#26324d', '#e4e7ec'], wet: null, w: .9 }
  };
  function drawItem(c, id) { DRAW[id](c); }
  function drawTag(c, text) {
    c.font = '25px ' + DISPLAY; const w = c.measureText(text).width + 30;
    line(c, [0, -6, 0, 16], INK, 3);
    rr(c, -w / 2, 12, w, 38, 8); fs(c, '#fffdf4', 4);
    c.fillStyle = '#d6202c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 32);
  }

  /* ---------- 고양이 ---------- */
  const SKINS = {
    cheese: { base: '#f79b37', light: '#ffe9c8', mark: '#dd6f1b', paw: ['#ffe9c8', '#ffe9c8'], arm: ['#f79b37', '#f79b37'], iris: '#c9ea5a', lid: ['#f79b37', '#f79b37'], collar: '#2b8a9b' },
    tuxedo: { base: '#3d3a52', light: '#fffaf0', mark: '#3d3a52', paw: ['#fffaf0', '#fffaf0'], arm: ['#3d3a52', '#3d3a52'], iris: '#ffd84a', lid: ['#3d3a52', '#3d3a52'], collar: '#ef3e4a' },
    calico: { base: '#fff4e2', light: '#fffdf7', mark: '#f08a35', paw: ['#f08a35', '#4a4152'], arm: ['#fff4e2', '#fff4e2'], iris: '#7fd8e8', lid: ['#f08a35', '#fff4e2'], collar: '#e64980' }
  };
  /* 표정: lid 윗눈꺼풀 0~1, brow 눈꺼풀 기울기, open 눈 크기, pupil 동공 폭, eye 특수 눈 */
  const FACES = {
    smug:  { open: 1, lid: .42, brow: .05, pupil: .5, mouth: 'smirk', ear: 0, blush: 0 },
    plain: { open: 1, lid: .16, brow: 0, pupil: .62, mouth: 'w', ear: 0, blush: 0 },
    stare: { open: 1.16, lid: 0, brow: 0, pupil: .3, mouth: 'flat', ear: .1, blush: 0 },
    cute:  { open: 1.2, lid: 0, brow: -.05, pupil: .92, mouth: 'o', ear: -.1, blush: 1 },
    evil:  { open: 1.12, lid: .32, brow: .42, pupil: .2, mouth: 'grin', ear: .35, blush: 0 },
    groom: { open: 1, lid: 0, brow: 0, pupil: .6, mouth: 'tongue', ear: -.1, blush: .6, eye: 'calm' },
    laugh: { open: 1, lid: 0, brow: 0, pupil: .6, mouth: 'laugh', ear: -.15, blush: .8, eye: 'happy' },
    ouch:  { open: 1, lid: 0, brow: 0, pupil: .6, mouth: 'grr', ear: .8, blush: 0, eye: 'squeeze' },
    sulk:  { open: 1, lid: .5, brow: .3, pupil: .6, mouth: 'grr', ear: .6, blush: 0 }
  };
  const head = new Path2D('M-60,-94 C-28,-104 28,-104 60,-94 C104,-84 134,-40 132,6 C130,58 78,88 0,88 C-78,88 -130,58 -132,6 C-134,-40 -104,-84 -60,-94 Z');
  const body = new Path2D('M-78,-196 C-120,-150 -150,-70 -140,24 L140,24 C150,-70 120,-150 78,-196 Z');

  function ear(c, s, skin, tilt, k) {
    c.save(); c.translate(s * 84, -66); c.scale(s, 1); c.rotate(tilt * .55);
    c.beginPath(); c.moveTo(-42, -10); c.quadraticCurveTo(-8, -92, 22, -82); c.quadraticCurveTo(44, -60, 40, 34); c.closePath();
    fs(c, k === 'calico' ? (s < 0 ? '#f08a35' : '#4a4152') : skin.base, 6);
    c.beginPath(); c.moveTo(-18, -18); c.quadraticCurveTo(4, -66, 16, -60); c.quadraticCurveTo(26, -44, 24, 4); c.closePath(); fs(c, '#ff9fa8', 0);
    c.restore();
  }
  function eye(c, s, f, st, skin) {
    const x = s * 54, y = -8;
    c.save(); c.translate(x, y);
    if (f.eye) {
      if (f.eye === 'happy') { c.beginPath(); c.arc(0, 12, 25, Math.PI * 1.12, Math.PI * 1.88); }
      if (f.eye === 'calm') { c.beginPath(); c.arc(0, -14, 26, Math.PI * .14, Math.PI * .86); }
      if (f.eye === 'squeeze') { c.beginPath(); c.moveTo(s * 20, -20); c.lineTo(-s * 14, 0); c.lineTo(s * 20, 18); }
      c.strokeStyle = st.k === 'tuxedo' ? '#fff' : INK; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.restore(); return;
    }
    const rx = 31 * Math.sqrt(st.open), ry = 34 * st.open * (1 - st.blink * .94);
    ell(c, 0, 0, rx, ry); c.save(); c.clip();
    c.fillStyle = skin.iris; c.fillRect(-50, -60, 100, 120);
    c.fillStyle = 'rgba(43,27,30,.13)'; c.fillRect(-50, -60, 100, 34);
    const px = st.lookX * 13, py = st.lookY * 11;
    ell(c, px, py, 25 * st.pupil, 25); fs(c, INK, 0);
    ell(c, px + 7, py - 11, 4 + 4 * st.pupil, 5 + 4 * st.pupil); fs(c, '#fff', 0);
    if (st.pupil > .75) { ell(c, px - 9, py + 9, 5, 5); fs(c, '#fff', 0); }
    if (st.lid > .02 || Math.abs(st.brow) > .1) {
      const ly = -ry + 2 * ry * st.lid; c.save(); c.translate(0, ly); c.rotate(s * -st.brow);
      c.fillStyle = skin.lid[s < 0 ? 0 : 1]; c.fillRect(-60, -90, 120, 90); line(c, [-60, 0, 60, 0], INK, 7); c.restore();
    }
    c.restore(); ell(c, 0, 0, rx, ry); fs(c, null, 6); c.restore();
  }
  function mouth(c, kind, t) {
    c.save(); c.translate(0, 38);
    c.beginPath(); c.moveTo(-11, -14); c.quadraticCurveTo(0, -19, 11, -14); c.quadraticCurveTo(6, -2, 0, -1); c.quadraticCurveTo(-6, -2, -11, -14); fs(c, '#ff7f8f', 4);
    const w = (dy) => { c.beginPath(); c.moveTo(-24, 6 + dy); c.quadraticCurveTo(-12, 20, 0, 4); c.quadraticCurveTo(12, 20, 24, 6 - dy); fs(c, null, 5); };
    if (kind === 'w') w(0);
    else if (kind === 'smirk') { c.beginPath(); c.moveTo(-16, 10); c.quadraticCurveTo(-7, 17, 0, 5); c.quadraticCurveTo(14, 22, 34, -2); fs(c, null, 5); }
    else if (kind === 'flat') { line(c, [0, 0, 0, 8], INK, 5); line(c, [-17, 11, 17, 11], INK, 5); }
    else if (kind === 'o') { ell(c, 0, 13, 8, 9); fs(c, '#8c2f3b', 4); }
    else if (kind === 'grr') { line(c, [-24, 14, -14, 6, -5, 14, 5, 6, 14, 14, 24, 6], INK, 5); }
    else if (kind === 'tongue') { c.beginPath(); c.moveTo(-9, 9); c.lineTo(-9, 24); c.quadraticCurveTo(0, 36, 9, 24); c.lineTo(9, 9); fs(c, '#ff8fa0', 4.5); w(0); }
    else if (kind === 'grin') {
      c.beginPath(); c.moveTo(-46, -6); c.quadraticCurveTo(-24, 12, 0, 3); c.quadraticCurveTo(24, 12, 46, -6); c.quadraticCurveTo(34, 38, 0, 38); c.quadraticCurveTo(-34, 38, -46, -6); fs(c, '#7d2230', 5);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 32, 3); c.lineTo(s * 25, 21); c.lineTo(s * 16, 7); c.closePath(); fs(c, '#fff', 3.5); }
      ell(c, 0, 32, 15, 6); fs(c, '#ff8fa0', 0);
    } else if (kind === 'laugh') {
      const o = 26 + Math.sin(t * 22) * 5;
      c.beginPath(); c.moveTo(-32, 5); c.quadraticCurveTo(0, 14, 32, 5); c.quadraticCurveTo(28, 10 + o * 1.3, 0, 10 + o * 1.3); c.quadraticCurveTo(-28, 10 + o * 1.3, -32, 5); fs(c, '#7d2230', 5);
      ell(c, 0, 4 + o, 14, 8); fs(c, '#ff8fa0', 0);
    }
    c.restore();
  }
  function arm(c, s, p, skin) {
    const sx = s * 86, sy = -118, col = skin.arm[s < 0 ? 0 : 1];
    const mx = (sx + p.x) / 2 + s * 10, my = Math.min(sy, p.y) * .5 + Math.max(sy, p.y) * .5 - 34 * (1 - clamp(Math.abs(p.x - sx) / 200, 0, 1)) + 22;
    const path = () => { c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, p.x, p.y); };
    c.lineCap = 'round';
    path(); c.strokeStyle = INK; c.lineWidth = 60; c.stroke();
    path(); c.strokeStyle = col; c.lineWidth = 48; c.stroke();
    ell(c, sx - s * 6, sy + 2, 25, 26); fs(c, col, 0);
    c.save(); c.translate(p.x, p.y); c.rotate((p.rot || 0));
    ell(c, 0, 0, 36, 31); fs(c, skin.paw[s < 0 ? 0 : 1], 6);
    if (p.beans > .5) {
      ell(c, 0, 9, 14, 10); fs(c, '#ff93a1', 0);
      for (let i = -1; i < 2; i++) { ell(c, i * 15, -10 + Math.abs(i) * 5, 6, 7); fs(c, '#ff93a1', 0); }
    } else { line(c, [-10, 12, -10, 25], INK, 4.5); line(c, [10, 12, 10, 25], INK, 4.5); }
    c.restore();
  }
  function drawCatBody(c, st, t) {
    const skin = SKINS[st.k];
    c.save(); c.translate(0, st.drop || 0);
    c.save(); c.translate(112, -40);
    const wag = Math.sin(t * (st.wag || 2.2)) * 26;
    const tail = () => { c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(70, 20, 60, -60, 74 + wag, -128); };
    c.lineCap = 'round'; tail(); c.strokeStyle = INK; c.lineWidth = 46; c.stroke(); tail(); c.strokeStyle = st.k === 'calico' ? '#4a4152' : skin.base; c.lineWidth = 34; c.stroke();
    c.restore();
    c.save(); c.scale(1 + (st.squash || 0) * .05, 1 - (st.squash || 0) * .05 + Math.sin(t * 2.4) * .006);
    c.fillStyle = skin.base; c.fill(body);
    c.save(); c.clip(body);
    if (st.k === 'cheese') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, [s * 150, -104 + i * 36, s * 104, -98 + i * 36], skin.mark, 13); }
    if (st.k === 'calico') { ell(c, -120, -30, 62, 60); fs(c, '#f08a35', 0); ell(c, 124, -96, 54, 58); fs(c, '#4a4152', 0); }
    ell(c, 0, -40, 78, 96); fs(c, skin.light, 0);
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 6; c.stroke(body); c.restore();
    c.restore();
  }
  /* 스테이지별 머리 소품. 머리 중심 기준 좌표 */
  const ACC = {
    sprout(c) { line(c, [0, -98, 0, -128], INK, 13); line(c, [0, -98, 0, -128], '#46bd72', 6); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -126); c.quadraticCurveTo(s * 12, -158, s * 42, -150); c.quadraticCurveTo(s * 36, -120, 0, -126); fs(c, '#5fd088', 5); } },
    towel(c) { c.beginPath(); c.moveTo(-74, -78); c.quadraticCurveTo(-66, -150, 0, -148); c.quadraticCurveTo(66, -150, 74, -78); c.quadraticCurveTo(0, -112, -74, -78); fs(c, '#ffb4cb', 6); for (const p of [[-34, -114], [0, -126], [34, -114]]) { ell(c, p[0], p[1], 7, 7); fs(c, '#fff', 0); } },
    monocle(c) { ell(c, 54, -8, 42, 42); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); ell(c, 54, -8, 42, 42); c.strokeStyle = '#ffd23e'; c.lineWidth = 7; c.stroke(); c.beginPath(); c.moveTo(92, 10); c.quadraticCurveTo(124, 50, 104, 96); c.strokeStyle = '#ffd23e'; c.lineWidth = 4; c.stroke(); },
    band(c) { c.save(); c.clip(head); c.beginPath(); c.moveTo(-140, -44); c.quadraticCurveTo(0, -86, 140, -44); c.lineTo(140, -70); c.quadraticCurveTo(0, -114, -140, -70); c.closePath(); fs(c, '#ef3e4a', 6); ell(c, 0, -80, 11, 11); fs(c, '#fff', 0); c.restore(); for (const y of [0, 26]) { c.beginPath(); c.moveTo(118, -56); c.quadraticCurveTo(150, -66 + y, 176, -48 + y); c.lineTo(168, -28 + y); c.quadraticCurveTo(142, -46 + y, 118, -42); c.closePath(); fs(c, '#ef3e4a', 5); } },
    beret(c) { c.beginPath(); c.moveTo(-70, -84); c.bezierCurveTo(-120, -150, 60, -176, 84, -112); c.quadraticCurveTo(84, -88, 54, -88); c.quadraticCurveTo(-8, -104, -70, -84); fs(c, '#e64980', 6); line(c, [0, -146, 6, -162], INK, 9); },
    shades(c) { for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s < 0 ? -72 : 8, -98, 64, 38, [8, 8, 20, 20]); fs(c, '#262b3d', 6); line(c, [s < 0 ? -58 : 22, -88, s < 0 ? -44 : 36, -74], '#8fdcff', 6); } line(c, [-8, -88, 8, -88], INK, 8); },
    cowboy(c) { c.beginPath(); c.moveTo(-56, -98); c.quadraticCurveTo(-56, -176, -22, -168); c.quadraticCurveTo(0, -152, 22, -168); c.quadraticCurveTo(56, -176, 56, -98); c.closePath(); fs(c, '#b86f3c', 6); c.beginPath(); c.moveTo(-54, -108); c.lineTo(54, -108); c.strokeStyle = '#ef3e4a'; c.lineWidth = 13; c.stroke(); c.beginPath(); c.moveTo(-122, -118); c.quadraticCurveTo(-60, -92, 0, -96); c.quadraticCurveTo(60, -92, 122, -118); c.quadraticCurveTo(84, -70, 0, -76); c.quadraticCurveTo(-84, -70, -122, -118); fs(c, '#c98544', 6); },
    tophat(c) { rr(c, -46, -186, 92, 98, [8, 8, 0, 0]); fs(c, '#3d3a52', 6); c.fillStyle = '#b14bd0'; c.fillRect(-43, -116, 86, 18); rr(c, -80, -98, 160, 19, 9); fs(c, '#3d3a52', 6); },
    crown(c) { c.beginPath(); c.moveTo(-62, -84); c.lineTo(-74, -150); c.lineTo(-34, -122); c.lineTo(0, -168); c.lineTo(34, -122); c.lineTo(74, -150); c.lineTo(62, -84); c.quadraticCurveTo(0, -102, -62, -84); fs(c, '#ffd23e', 6); ell(c, 0, -118, 10, 12); fs(c, '#ef3e4a', 4); for (const s of [-1, 1]) { ell(c, s * 42, -108, 7, 8); fs(c, '#22b8cf', 4); } }
  };
  function drawCatHead(c, st, t) {
    const skin = SKINS[st.k], f = FACES[st.face] || FACES.plain;
    c.save(); c.translate(st.headX, -226 + st.headY + (st.drop || 0)); c.rotate(st.tilt); const q = st.squash || 0; c.scale(1 + q * .1, 1 - q * .1);
    ear(c, -1, skin, st.ear, st.k); ear(c, 1, skin, st.ear, st.k);
    c.fillStyle = skin.base; c.fill(head);
    c.save(); c.clip(head);
    if (st.k === 'cheese') {
      line(c, [0, -100, 0, -58], skin.mark, 15); line(c, [-28, -104, -24, -68], skin.mark, 13); line(c, [28, -104, 24, -68], skin.mark, 13);
      for (const s of [-1, 1]) { line(c, [s * 140, 0, s * 108, 6], skin.mark, 12); line(c, [s * 140, 28, s * 104, 28], skin.mark, 12); }
    }
    if (st.k === 'tuxedo') { c.beginPath(); c.moveTo(0, -56); c.quadraticCurveTo(14, 6, 58, 24); c.lineTo(96, 100); c.lineTo(-96, 100); c.lineTo(-58, 24); c.quadraticCurveTo(-14, 6, 0, -56); fs(c, skin.light, 0); }
    if (st.k === 'calico') { ell(c, -88, -46, 82, 70, .3); fs(c, '#f08a35', 0); ell(c, 100, -88, 62, 46, -.3); fs(c, '#4a4152', 0); }
    ell(c, -23, 50, 36, 30); fs(c, skin.light, 0); ell(c, 23, 50, 36, 30); fs(c, skin.light, 0);
    c.restore();
    if (st.blush > .05) { c.globalAlpha = .75 * st.blush; ell(c, -88, 34, 19, 11); fs(c, '#ff8a8a', 0); ell(c, 88, 34, 19, 11); fs(c, '#ff8a8a', 0); c.globalAlpha = 1; }
    c.strokeStyle = INK; c.lineWidth = 6; c.stroke(head);
    eye(c, -1, f, st, skin); eye(c, 1, f, st, skin); mouth(c, f.mouth, t);
    if (st.acc && ACC[st.acc]) ACC[st.acc](c);
    for (const s of [-1, 1]) { line(c, [s * 72, 48, s * 148, 38 + st.ear * 10], INK, 3.5); line(c, [s * 72, 58, s * 146, 64], INK, 3.5); }
    c.restore();
    c.save(); c.translate(st.headX * .5, -134 + (st.drop || 0) + st.headY * .5);
    if (st.k === 'tuxedo') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 36, -18); c.lineTo(s * 36, 20); c.closePath(); fs(c, skin.collar, 5); } ell(c, 0, 1, 9, 10); fs(c, skin.collar, 5); }
    else { ell(c, 0, 6, 15, 15); fs(c, '#ffd23e', 5); line(c, [-8, 8, 8, 8], INK, 4); ell(c, 0, 13, 2.5, 2.5); fs(c, INK, 0); }
    c.restore();
  }
  function drawCatArms(c, st) { const skin = SKINS[st.k]; c.save(); c.translate(0, st.drop || 0); arm(c, -1, st.paws[0], skin); arm(c, 1, st.paws[1], skin); c.restore(); }
  function newCat(k, acc) {
    return { k, acc: acc || null, face: 'smug', open: 1, lid: .4, brow: 0, pupil: .5, ear: 0, blush: 0, blink: 0, lookX: 0, lookY: 0, headX: 0, headY: 0, tilt: 0, squash: 0, drop: 0, wag: 2.2,
      paws: [{ x: -58, y: -20, rot: 0, beans: 0 }, { x: 58, y: -20, rot: 0, beans: 0 }] };
  }
  function setFace(st, name) { const f = FACES[name]; st.face = name; st.open = f.open; st.lid = f.lid; st.brow = f.brow; st.pupil = f.pupil; st.ear = f.ear; st.blush = f.blush; }

  /* ---------- 집사 고무장갑: 손바닥 중심이 (0,0), s=-1 왼손 ---------- */
  function drawGlove(c, s, limp, shame, len) {
    c.save(); c.scale(-s, 1);
    const L = limp, fill = shame > .05 ? '#ff5f86' : '#ff86ab';
    const fingers = [[-26, -26, -34, -70], [-9, -34, -11, -86], [10, -34, 13, -84], [27, -26, 34, -66]];
    const draw = (grow, col) => {
      c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
      fingers.forEach((f, i) => { c.lineWidth = 20 + grow; c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo(lerp(f[2], f[2] - 4, L), lerp(f[3], f[3] * .72, L), lerp(f[2], f[2] + (i - 1.5) * 12, L), lerp(f[3], f[1] + 4, L)); c.stroke(); });
      c.lineWidth = 22 + grow; c.beginPath(); c.moveTo(24, 22); c.quadraticCurveTo(50, 14, lerp(58, 52, L), lerp(-16, 34, L)); c.stroke();
      c.beginPath(); c.roundRect(-37 - grow / 2, -40 - grow / 2, 74 + grow, 84 + grow, 26); c.fill();
      c.beginPath(); c.moveTo(-28 - grow / 2, 30); c.lineTo(28 + grow / 2, 30); c.lineTo(40 + grow / 2, 128); c.lineTo(-40 - grow / 2, 128); c.closePath(); c.fill();
    };
    c.beginPath(); c.moveTo(-34, 118); c.lineTo(34, 118); c.lineTo(52, len); c.lineTo(-52, len); c.closePath(); fs(c, '#5b7bd5', 6);
    for (let y = 176; y < len; y += 62) line(c, [-40 - (y - 118) * .02, y, 40 + (y - 118) * .02, y], '#86a2ee', 10);
    draw(11, INK); draw(0, fill);
    rr(c, -44, 112, 88, 24, 10); fs(c, '#ffb4cb', 5.5);
    c.beginPath(); c.arc(2, 14, 20, .3, 2); fs(c, null, 4);
    line(c, [-24, -14, -24, 8], '#ffc6d8', 6);
    if (shame > .05) { c.globalAlpha = Math.min(1, shame); for (const p of [[-58, -30], [66, -52], [-64, 16]]) { c.beginPath(); c.moveTo(p[0], p[1] - 16); c.quadraticCurveTo(p[0] + 13, p[1] + 6, p[0], p[1] + 9); c.quadraticCurveTo(p[0] - 13, p[1] + 6, p[0], p[1] - 16); fs(c, '#8fdcff', 4); } c.globalAlpha = 1; }
    c.restore();
  }

  /* ---------- 배경 ---------- */
  function drawRoom(c, W, H, T) {
    const cx = W / 2, floor = T + 250;
    c.fillStyle = '#23808a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1f7580'; for (let x = cx % 112 - 112; x < W; x += 112) c.fillRect(x, 0, 56, floor);
    c.fillStyle = '#2b919b';
    for (let j = 0, y = 70; y < floor - 60; y += 104, j++) for (let x = cx % 112 - 84 + (j % 2) * 56; x < W + 60; x += 112) { ell(c, x, y, 13, 7); c.fill(); c.beginPath(); c.moveTo(x + 10, y); c.lineTo(x + 23, y - 8); c.lineTo(x + 23, y + 8); c.fill(); }
    // 창문
    const frame = (x, y, w, h, bg) => { rr(c, x, y, w, h, 10); fs(c, '#ffe2a8', 6); rr(c, x + 14, y + 14, w - 28, h - 28, 4); fs(c, bg, 5); };
    const wx = Math.max(-W / 2 + 26, -390) + cx, top = T - 420 - Math.min(150, Math.max(0, (T - 640) * .5));
    frame(wx, top, 168, 210, '#243a6b');
    c.save(); rr(c, wx + 14, top + 14, 140, 182, 4); c.clip(); ell(c, wx + 104, top + 66, 27, 27); fs(c, '#ffe58a', 0); ell(c, wx + 116, top + 58, 23, 23); fs(c, '#243a6b', 0);
    c.fillStyle = '#17264a'; c.fillRect(wx + 14, top + 142, 44, 60); c.fillRect(wx + 64, top + 122, 36, 80); c.fillRect(wx + 108, top + 152, 50, 50);
    c.fillStyle = '#ffd23e'; for (const p of [[26, 154], [42, 168], [74, 136], [86, 156], [74, 172], [122, 166]]) c.fillRect(wx + p[0], top + p[1], 8, 9); c.restore();
    line(c, [wx + 84, top + 14, wx + 84, top + 196], INK, 6); line(c, [wx + 14, top + 105, wx + 154, top + 105], INK, 6);
    // 증명사진 액자
    const px = cx + Math.min(W / 2 - 168, 246);
    c.save(); c.translate(px + 66, top + 86); c.rotate(.045); c.translate(-66, -86); frame(0, 0, 132, 158, '#ffb84d');
    c.save(); rr(c, 14, 14, 104, 130, 4); c.clip(); c.translate(66, 160); c.scale(.42, .42); const p = newCat('cheese'); setFace(p, 'stare'); drawCatBody(c, p, 0); drawCatHead(c, p, 0); c.restore(); c.restore();
    // 바닥
    c.fillStyle = '#c96f4a'; c.fillRect(0, floor, W, H - floor); c.fillStyle = '#b9603d'; for (let i = 0, y = floor; y < H; y += 74, i++) for (let x = cx % 148 - 148 + (i % 2) * 74; x < W; x += 148) c.fillRect(x, y, 74, 74);
    c.fillStyle = '#ffe2a8'; c.fillRect(0, floor - 26, W, 26); line(c, [0, floor - 26, W, floor - 26], INK, 5); line(c, [0, floor, W, floor], INK, 5);
  }
  function drawTable(c, floorY) {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 252, 40); c.lineTo(s * 206, 40); c.lineTo(s * 214, floorY); c.lineTo(s * 238, floorY); c.closePath(); fs(c, '#c98544', 6); }
    c.save(); c.translate(0, floorY); // 밥그릇
    ell(c, 0, -34, 52, 14); fs(c, '#8a4f2c', 5); for (let i = -2; i < 3; i++) { ell(c, i * 17, -42 - (2 - Math.abs(i)) * 5, 12, 9); fs(c, '#b86f3c', 4); }
    c.beginPath(); c.moveTo(-54, -34); c.quadraticCurveTo(0, -14, 54, -34); c.lineTo(66, 2); c.lineTo(-66, 2); c.closePath(); fs(c, '#ffd23e', 6); c.restore();
    c.beginPath(); c.moveTo(-252, -34); c.lineTo(252, -34); c.lineTo(286, 10); c.lineTo(-286, 10); c.closePath(); fs(c, '#ffd99a', 6);
    line(c, [-190, -16, -60, -16], '#f0bd74', 5); line(c, [70, -4, 214, -4], '#f0bd74', 5);
    rr(c, -288, 8, 576, 36, 9); fs(c, '#e39a4f', 6); line(c, [-272, 18, 272, 18], '#f3b36b', 5);
  }

  window.Art = { INK, DISPLAY, ITEMS, FACES, SKINS, drawItem, drawTag, newCat, setFace, drawCatBody, drawCatHead, drawCatArms, drawGlove, drawRoom, drawTable, outlined, rr, fs, line, ell, lerp, clamp, TAU };
})();
