/* 고기, 손님, 불판, 가게를 전부 캔버스 도형으로 직접 그린다. 외부 이미지는 쓰지 않는다. */
(function () {
  'use strict';
  const INK = '#2a1512', TAU = Math.PI * 2;
  const SIGN = '"Black Han Sans", "Do Hyeon", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const UI = '"Do Hyeon", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function fs(c, fill, lw, col) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw !== 0) { c.strokeStyle = col || INK; c.lineWidth = lw || 5; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); }
  function line(c, p, col, lw) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col || INK; c.lineWidth = lw || 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
  function poly(c, p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  function text(c, s, x, y, size, fill, o) {
    o = o || {}; c.font = size + 'px ' + (o.font || UI); c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
    if (o.lw !== 0) { c.lineJoin = 'round'; c.strokeStyle = o.stroke || INK; c.lineWidth = o.lw || size * .24; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  /* 굽기 정도 0(생) .55(익기 시작) .72~1.02(황금) 1.25(탐) 에 따른 색 */
  const KEYS = [0, .5, .74, 1.02, 1.28, 1.6];
  function ramp(cols, d) { d = clamp(d, 0, 1.6); let i = 0; while (i < 4 && d > KEYS[i + 1]) i++; const t = (d - KEYS[i]) / (KEYS[i + 1] - KEYS[i]), a = hex(cols[i]), b = hex(cols[i + 1]); return 'rgb(' + a.map((v, k) => Math.round(lerp(v, b[k], t))).join(',') + ')'; }
  const COL = {
    meat: ['#f0707c', '#e39a86', '#e08a35', '#b85c1c', '#54281a', '#1f1513'], fat: ['#fff0ea', '#fbe6cf', '#ffd27a', '#eda23f', '#70391f', '#2a1c18'],
    beef: ['#d02a3c', '#c0594d', '#b5602f', '#8c421d', '#46221a', '#1c1313'], hang: ['#f59aa4', '#eeb39c', '#eba049', '#c56a22', '#58291a', '#1f1513'],
    kim: ['#e8402c', '#de4426', '#d2481c', '#a8340f', '#4e1c10', '#1c1110'], stem: ['#fff3dc', '#ffe3b8', '#ffc873', '#e08f3a', '#643218', '#241814'],
    gar: ['#fffbe9', '#fff3cb', '#ffd569', '#e09a30', '#6b3a18', '#241814'], mush: ['#fff8ea', '#fbeccd', '#f3c878', '#cf8b3c', '#5f341c', '#231815'], cap: ['#b98a63', '#b07d52', '#a5682f', '#84491d', '#40221a', '#1a1211']
  };

  /* ---------- 재료: 중심이 (0,0), 약 190x96 ---------- */
  function shine(c, d, w, h) { if (d > .7 && d < 1.1) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w * .36, -h * .27); c.lineTo(-w * .14, -h * .3); c.stroke(); } }
  function marks(c, d, w, h, x0) { if (d < .6) return; c.strokeStyle = 'rgba(60,22,10,' + clamp((d - .6) * 1.6, 0, .6) + ')'; c.lineWidth = 7; c.lineCap = 'butt'; for (let x = -120; x < 130; x += 34) { c.beginPath(); c.moveTo(x - x0 + 18, -h); c.lineTo(x - x0 - 18, h); c.stroke(); } }
  function porkSlab(c, w, h, d, x0) {
    const p = () => { c.beginPath(); c.moveTo(-w / 2 + 8, -h / 2 + 3); c.quadraticCurveTo(0, -h / 2 - 5, w / 2 - 8, -h / 2 + 2); c.quadraticCurveTo(w / 2 + 3, -h / 2 + 4, w / 2, 0); c.quadraticCurveTo(w / 2 + 2, h / 2 - 2, w / 2 - 9, h / 2 - 1); c.quadraticCurveTo(0, h / 2 + 5, -w / 2 + 9, h / 2 - 2); c.quadraticCurveTo(-w / 2 - 3, h / 2 - 5, -w / 2, 0); c.quadraticCurveTo(-w / 2 - 2, -h / 2 + 5, -w / 2 + 8, -h / 2 + 3); c.closePath(); };
    p(); c.save(); c.clip(); c.fillStyle = ramp(COL.meat, d); c.fillRect(-w, -h, w * 2, h * 2);
    c.strokeStyle = ramp(COL.fat, d); c.lineCap = 'butt';
    for (const [y, lw, ph] of [[-h * .42, h * .24, 0], [-h * .06, h * .15, 1.4], [h * .25, h * .13, 2.7]]) { c.lineWidth = lw; c.beginPath(); for (let x = -w / 2 - 6; x <= w / 2 + 8; x += 8) { const yy = y + Math.sin((x + x0) * .045 + ph) * h * .055; if (x < -w / 2) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); }
    marks(c, d, w, h, x0); c.restore(); shine(c, d, w, h); p(); fs(c, null, 5);
  }
  function hangSlab(c, w, h, d, x0) {
    const p = () => { rr(c, -w / 2, -h / 2, w, h, [h * .5, h * .36, h * .48, h * .34]); }; p(); c.save(); c.clip(); c.fillStyle = ramp(COL.hang, d); c.fillRect(-w, -h, w * 2, h * 2);
    c.strokeStyle = ramp(COL.fat, d); c.lineWidth = 5; c.lineCap = 'round'; for (let i = -4; i < 5; i++) { const x = i * 23 - x0 * .3; c.beginPath(); c.moveTo(x, -h * .4); c.quadraticCurveTo(x + 18, -h * .1, x - 2, h * .08); c.quadraticCurveTo(x - 14, h * .25, x + 7, h * .42); c.stroke(); }
    marks(c, d, w, h, x0); c.restore(); shine(c, d, w, h); p(); fs(c, null, 5);
  }
  const PIECE = {
    pork(c, d, cut) { if (!cut) return porkSlab(c, 190, 92, d, 0); for (let i = 0; i < 4; i++) { c.save(); c.translate((i - 1.5) * 52, i % 2 ? 5 : -5); c.rotate((i % 2 ? 1 : -1) * .07); porkSlab(c, 44, 90, d, (i - 1.5) * 48); c.restore(); } },
    hang(c, d, cut) { if (!cut) return hangSlab(c, 168, 94, d, 0); for (let i = 0; i < 3; i++) { c.save(); c.translate((i - 1) * 62, i === 1 ? 7 : -4); c.rotate((i - 1) * .12); hangSlab(c, 54, 84, d, (i - 1) * 56); c.restore(); } },
    beef(c, d) { rr(c, -84, -46, 168, 92, 16); c.save(); c.clip(); c.fillStyle = ramp(COL.beef, d); c.fillRect(-90, -50, 180, 100); c.strokeStyle = ramp(COL.fat, d); c.lineCap = 'round'; for (let i = 0; i < 17; i++) { const x = -74 + (i * 47) % 150, y = -36 + (i * 29) % 74; c.lineWidth = 2.5 + i % 3 * 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y + 9 - i % 2 * 15, x + 23, y + 3); c.stroke(); } marks(c, d, 168, 92, 0); c.restore(); shine(c, d, 168, 92); rr(c, -84, -46, 168, 92, 16); fs(c, null, 5); },
    kimchi(c, d) {
      const p = () => { c.beginPath(); c.moveTo(-86, 6); c.bezierCurveTo(-88, -30, -50, -24, -44, -40); c.bezierCurveTo(-26, -58, -8, -36, 8, -46); c.bezierCurveTo(30, -58, 44, -34, 58, -36); c.bezierCurveTo(86, -34, 80, -12, 90, 2); c.bezierCurveTo(92, 26, 62, 22, 52, 38); c.bezierCurveTo(32, 52, 12, 34, -6, 44); c.bezierCurveTo(-28, 54, -44, 34, -58, 34); c.bezierCurveTo(-82, 32, -84, 22, -86, 6); c.closePath(); };
      p(); c.save(); c.clip(); c.fillStyle = ramp(COL.kim, d); c.fillRect(-95, -60, 190, 120); c.beginPath(); c.moveTo(-90, -9); c.quadraticCurveTo(0, -14, 70, 0); c.quadraticCurveTo(0, 15, -90, 13); c.closePath(); c.fillStyle = ramp(COL.stem, d); c.fill();
      for (const q of [[-52, -8, -34, -34], [-14, -9, 6, -36], [24, -5, 44, -26], [-46, 11, -26, 34], [-4, 10, 16, 34], [30, 5, 50, 24]]) line(c, q, ramp(COL.stem, d), 5); for (let i = 0; i < 9; i++) { ell(c, -70 + i * 17, (i * 23) % 56 - 26, 3, 4); fs(c, ramp(COL.meat, d + .3), 0); } marks(c, d, 180, 90, 0); c.restore(); p(); fs(c, null, 5);
    },
    garlic(c, d) {
      c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 1 : .9; c.lineTo(Math.cos(a) * 84 * r, Math.sin(a) * 52 * r); } c.closePath(); fs(c, '#cfd6da', 5); ell(c, 0, 1, 64, 37); fs(c, '#a9a067', 3); ell(c, -8, -4, 48, 24); fs(c, 'rgba(255,240,150,.45)', 0);
      for (const p of [[-36, -8, .3], [-6, -16, -.2], [28, -10, .5], [-20, 13, -.4], [14, 12, .1], [44, 8, -.3]]) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); ell(c, 0, 0, 16, 11); fs(c, ramp(COL.gar, d), 4); line(c, [-6, 0, 5, -1], ramp(COL.fat, d + .2), 3); c.restore(); }
    },
    mush(c, d) { for (let i = -1; i < 2; i++) { c.save(); c.translate(i * 56, i ? 3 : -4); c.rotate(i * .1); c.beginPath(); c.moveTo(-15, -14); c.quadraticCurveTo(-20, 20, -17, 42); c.quadraticCurveTo(0, 50, 17, 42); c.quadraticCurveTo(20, 20, 15, -14); c.closePath(); fs(c, ramp(COL.mush, d), 5); if (d > .55) for (const y of [4, 20]) line(c, [-9, y + 4, 9, y - 3], 'rgba(90,40,14,.5)', 5); c.beginPath(); c.moveTo(-30, -12); c.quadraticCurveTo(-26, -46, 0, -46); c.quadraticCurveTo(26, -46, 30, -12); c.quadraticCurveTo(0, -2, -30, -12); fs(c, ramp(COL.cap, d), 5); c.restore(); } }
  };
  const drawPiece = (c, kind, d, cut) => PIECE[kind](c, d, cut);

  /* ---------- 손님: 식탁 끝이 y=0, 머리 중심 약 -165 ---------- */
  const P = { skin: '#ffd3ad', skin2: '#f7bd92' };
  function face(c, g) {
    // g: mood ok|worry|angry|yum|yuck|happy, blink, chew 0~1, t
    const m = g.mood, y = -8;
    if (m === 'angry' || m === 'yuck') { line(c, [-42, y - 32, -14, y - 20], INK, 8); line(c, [42, y - 32, 14, y - 20], INK, 8); }
    else if (m === 'worry') { line(c, [-40, y - 20, -18, y - 31], INK, 6); line(c, [40, y - 20, 18, y - 31], INK, 6); }
    else if (g.brow) { line(c, [-42, y - 27, -15, y - 27], INK, g.brow); line(c, [42, y - 27, 15, y - 27], INK, g.brow); }
    for (const s of [-1, 1]) {
      if (m === 'yum' || m === 'happy') { c.beginPath(); c.arc(s * 27, y + 5, 12, Math.PI * 1.1, Math.PI * 1.9); fs(c, null, 6); }
      else if (m === 'yuck') { line(c, [s * 37, y - 8, s * 19, y, s * 37, y + 8], INK, 6); }
      else if (g.blink) line(c, [s * 37, y, s * 17, y], INK, 6);
      else { ell(c, s * 27, y, 12, 14); fs(c, '#fff', 4); ell(c, s * 27 + (g.lx || 0) * 4, y + (g.ly === undefined ? 3 : g.ly), 6, 8); fs(c, INK, 0); ell(c, s * 27 + 3, y - 1, 2.2, 2.5); fs(c, '#fff', 0); }
      if (g.tired) line(c, [s * 36, y + 19, s * 18, y + 21], '#b98a86', 4);
    }
    if (g.nose) { ell(c, 0, 13, g.nose === 'red' ? 12 : 8, g.nose === 'red' ? 10 : 7); fs(c, g.nose === 'red' ? '#f2665a' : P.skin2, 4); } else line(c, [-3, 12, 3, 13], INK, 5);
    if (m === 'yum') { const o = Math.sin(g.t * 20); for (const s of [-1, 1]) { ell(c, s * 38, 24, 17 + o * s * 3, 14); fs(c, '#ffb59a', 0); } ell(c, 0, 33, 13 + o * 4, 5 + o * 2); fs(c, '#8e2b2b', 5); }
    else if (m === 'angry') { c.beginPath(); c.moveTo(-20, 40); c.quadraticCurveTo(0, 22, 20, 40); c.closePath(); fs(c, '#8e2b2b', 5); }
    else if (m === 'yuck') { line(c, [-20, 34, -10, 28, 0, 35, 10, 28, 20, 34], INK, 5); c.beginPath(); c.moveTo(3, 34); c.lineTo(3, 48); c.quadraticCurveTo(10, 56, 16, 48); c.lineTo(15, 33); fs(c, '#ff8f9c', 4); }
    else if (m === 'worry') { c.beginPath(); c.arc(0, 40, 11, Math.PI * 1.15, Math.PI * 1.85); fs(c, null, 5); }
    else { c.beginPath(); c.moveTo(-18, 27); c.quadraticCurveTo(0, m === 'happy' ? 50 : 40, 18, 27); if (m === 'happy') c.closePath(); fs(c, m === 'happy' ? '#8e2b2b' : null, 5); }
  }
  function head(c, skin) { for (const s of [-1, 1]) { ell(c, s * 66, 2, 12, 16); fs(c, skin || P.skin, 5); } c.beginPath(); c.moveTo(-64, -14); c.bezierCurveTo(-66, -78, 66, -78, 64, -14); c.bezierCurveTo(68, 42, 36, 64, 0, 64); c.bezierCurveTo(-36, 64, -68, 42, -64, -14); fs(c, skin || P.skin, 6); }
  function torso(c, col, w) { w = w || 92; c.beginPath(); c.moveTo(-w, 30); c.quadraticCurveTo(-w - 4, -86, -34, -98); c.lineTo(34, -98); c.quadraticCurveTo(w + 4, -86, w, 30); c.closePath(); fs(c, col, 6); }
  const neck = (c, skin) => { rr(c, -21, -118, 42, 34, 10); fs(c, skin || P.skin2, 5); };
  function collar(c, col, tie) { poly(c, [-34, -99, 0, -70, -26, -56]); fs(c, col, 5); poly(c, [34, -99, 0, -70, 26, -56]); fs(c, col, 5); if (tie) { poly(c, [-9, -72, 9, -72, 14, -10, 0, 8, -14, -10]); fs(c, tie, 5); } }
  const lanyard = (c, col) => { line(c, [-26, -92, 0, -34, 26, -92], col, 7); rr(c, -19, -36, 38, 44, 5); fs(c, '#fff', 4); rr(c, -10, -28, 20, 18, 3); fs(c, '#9fd3ff', 0); };
  const glasses = (c, col, r) => { for (const s of [-1, 1]) { if (r) ell(c, s * 27, -8, 21, 21); else rr(c, s * 27 - 21, -24, 42, 32, 8); fs(c, 'rgba(255,255,255,.28)', 5, col); } line(c, [-6, -10, 6, -10], col, 5); };
  const GUEST = {
    belly(c, g) { c.save(); c.translate(0, -112 + Math.sin(g.t * 3) * 3); c.beginPath(); c.moveTo(-26, -112); c.lineTo(8, -112); c.bezierCurveTo(6, -78, 30, -74, 62, -66); c.bezierCurveTo(118, -48, 104, 60, 44, 88); c.bezierCurveTo(-6, 112, -84, 96, -92, 34); c.bezierCurveTo(-98, -18, -22, -26, -26, -112); c.closePath(); fs(c, '#ff94a0', 6); c.beginPath(); c.moveTo(72, -34); c.quadraticCurveTo(90, -14, 82, 14); c.strokeStyle = '#ffc4c9'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); for (const p of [[-62, 58], [-44, 72], [-22, 80]]) { ell(c, p[0], p[1], 5, 5); fs(c, '#e8697a', 0); } c.translate(6, 16); face(c, g); c.restore(); },
    me(c, g) { torso(c, '#fff'); neck(c); poly(c, [-50, -72, 50, -72, 66, 30, -66, 30]); fs(c, '#d92b20', 6); line(c, [-48, -72, -30, -98], INK, 12); line(c, [48, -72, 30, -98], INK, 12); text(c, '집게', 0, -28, 34, '#fff', { lw: 0 }); c.translate(0, -165); head(c); c.beginPath(); c.moveTo(-66, -14); c.bezierCurveTo(-70, -88, 70, -88, 66, -14); c.quadraticCurveTo(40, -36, 0, -36); c.quadraticCurveTo(-40, -36, -66, -14); fs(c, '#2c211f', 5); c.beginPath(); c.moveTo(-68, -26); c.quadraticCurveTo(0, -66, 68, -26); c.lineTo(66, -46); c.quadraticCurveTo(0, -88, -66, -46); c.closePath(); fs(c, '#fff', 5); face(c, g); },
    dongi(c, g) { torso(c, '#3f7fd6'); neck(c); c.beginPath(); c.moveTo(-46, -94); c.quadraticCurveTo(0, -44, 46, -94); fs(c, null, 13); c.beginPath(); c.moveTo(-46, -94); c.quadraticCurveTo(0, -44, 46, -94); fs(c, null, 6, '#6da3ee'); line(c, [-12, -64, -12, -34], '#fff', 5); line(c, [12, -64, 12, -38], '#fff', 5); c.translate(0, -165); head(c); poly(c, [-66, -10, -72, -52, -50, -76, -34, -92, -8, -80, 12, -98, 32, -78, 62, -72, 72, -40, 66, -10, 52, -36, 28, -30, 10, -44, -12, -28, -36, -42, -52, -30]); fs(c, '#3a2620', 5); face(c, g); },
    maknae(c, g) { c.save(); c.translate(0, -165); c.beginPath(); c.moveTo(-76, 40); c.bezierCurveTo(-96, -100, 96, -100, 76, 40); c.quadraticCurveTo(60, 60, 40, 50); c.lineTo(-40, 50); c.quadraticCurveTo(-60, 60, -76, 40); fs(c, '#6b3a24', 6); c.restore(); torso(c, '#ffd23e', 84); neck(c); lanyard(c, '#1f9d57'); c.translate(0, -165); head(c); c.beginPath(); c.moveTo(-67, 6); c.bezierCurveTo(-72, -86, 72, -86, 67, 6); c.quadraticCurveTo(58, -26, 46, -32); c.quadraticCurveTo(0, -18, -46, -32); c.quadraticCurveTo(-58, -26, -67, 6); fs(c, '#6b3a24', 5); for (const s of [-1, 1]) { ell(c, s * 46, 20, 11, 7); fs(c, '#ffaaa0', 0); } face(c, g); },
    gwajang(c, g) { torso(c, '#7b5bb0'); c.save(); c.beginPath(); c.moveTo(-92, 30); c.quadraticCurveTo(-96, -86, -34, -98); c.lineTo(34, -98); c.quadraticCurveTo(96, -86, 92, 30); c.clip(); c.fillStyle = '#f2d14c'; for (const y of [-52, -14, 22]) c.fillRect(-100, y, 200, 13); c.restore(); neck(c); collar(c, '#fff'); c.translate(0, -165); head(c); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 66, 2); c.quadraticCurveTo(s * 80, -40, s * 50, -54); c.quadraticCurveTo(s * 56, -24, s * 66, 2); fs(c, '#33231f', 5); } for (const x of [-16, 0, 16]) { c.beginPath(); c.moveTo(x * .7, -60); c.quadraticCurveTo(x * 1.3, -80, x * 1.9 + 8, -76); fs(c, null, 5); } face(c, Object.assign({ nose: 'red' }, g)); glasses(c, INK, 1); },
    bujang(c, g) { torso(c, '#fff', 100); neck(c, '#f0a68c'); collar(c, '#fff'); line(c, [0, -58, 0, 20], '#c9c2be', 4); c.translate(0, -165); head(c, '#ffbfa0'); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 66, 8); c.quadraticCurveTo(s * 84, -34, s * 56, -48); c.quadraticCurveTo(s * 56, -20, s * 66, 8); fs(c, '#33231f', 5); } c.beginPath(); c.moveTo(-60, -42); c.bezierCurveTo(-40, -92, 36, -90, 60, -46); c.quadraticCurveTo(10, -80, -60, -42); fs(c, '#33231f', 5); c.beginPath(); c.moveTo(-66, -26); c.quadraticCurveTo(0, -66, 66, -26); c.lineTo(65, -42); c.quadraticCurveTo(0, -82, -65, -42); c.closePath(); fs(c, '#e23a2e', 5); poly(c, [58, -40, 96, -28 + Math.sin(g.t * 3) * 4, 108, 24, 94, 40, 82, 22, 74, -14]); fs(c, '#e23a2e', 5); line(c, [82, -10, 98, -14], '#ffd23e', 5); line(c, [88, 10, 104, 6], '#ffd23e', 5); for (const s of [-1, 1]) { ell(c, s * 46, 22, 13, 8); fs(c, '#ff8d78', 0); } face(c, Object.assign({ brow: 11, nose: 'big' }, g)); },
    timjang(c, g) { ell(c, 0, -246, 27, 25); fs(c, '#1f1a22', 6); torso(c, '#2c2b3a', 86); neck(c); poly(c, [-26, -98, 26, -98, 0, -34]); fs(c, '#fff', 5); c.translate(0, -165); head(c); c.beginPath(); c.moveTo(-67, 4); c.bezierCurveTo(-74, -84, 74, -84, 67, 4); c.quadraticCurveTo(56, -40, 6, -46); c.quadraticCurveTo(-48, -40, -67, 4); fs(c, '#1f1a22', 5); face(c, g); glasses(c, '#d92b20'); for (const s of [-1, 1]) { ell(c, s * 68, 24, 5, 7); fs(c, '#ffd23e', 3); } },
    daeri(c, g) { torso(c, '#dfe8ee'); neck(c); poly(c, [-62, -86, -30, -94, 0, -40, 30, -94, 62, -86, 70, 30, -70, 30]); fs(c, '#4f7a5b', 5); collar(c, '#fff', '#d98b2b'); c.translate(0, -165); head(c, '#f7d9c0'); poly(c, [-67, 0, -76, -40, -58, -70, -20, -88, 26, -84, 62, -66, 74, -36, 67, 0, 58, -28, 40, -14, 30, -38, 4, -20, -10, -42, -34, -16, -52, -32]); fs(c, '#4a3a34', 5); face(c, Object.assign({ tired: 1 }, g)); },
    daepyo(c, g) { torso(c, '#22335c', 104); neck(c); poly(c, [-34, -98, 34, -98, 0, -30]); fs(c, '#fff', 5); poly(c, [-9, -84, 9, -84, 13, -40, 0, -24, -13, -40]); fs(c, '#ffd23e', 5); ell(c, -58, -46, 8, 8); fs(c, '#ffd23e', 4); c.translate(0, -165); head(c, '#ffcba6'); c.beginPath(); c.moveTo(-68, 10); c.bezierCurveTo(-92, -30, -70, -90, -10, -82); c.bezierCurveTo(50, -98, 92, -40, 68, 10); c.quadraticCurveTo(60, -34, 34, -46); c.quadraticCurveTo(-10, -36, -46, -44); c.quadraticCurveTo(-62, -28, -68, 10); fs(c, '#eceae6', 5); face(c, Object.assign({ brow: 8, nose: 'big' }, g)); glasses(c, '#c8921c', 1); c.beginPath(); c.moveTo(-26, 27); c.quadraticCurveTo(0, 12, 26, 27); c.quadraticCurveTo(0, 26, -26, 27); fs(c, '#eceae6', 4); }
  };
  function drawGuest(c, type, g) { c.save(); GUEST[type](c, g); c.restore(); }

  /* ---------- 소품과 배경 ---------- */
  function bottle(c) { c.beginPath(); c.moveTo(-9, -150); c.lineTo(9, -150); c.lineTo(10, -108); c.quadraticCurveTo(28, -88, 28, -62); c.lineTo(28, -6); c.quadraticCurveTo(28, 0, 20, 0); c.lineTo(-20, 0); c.quadraticCurveTo(-28, 0, -28, -6); c.lineTo(-28, -62); c.quadraticCurveTo(-28, -88, -10, -108); c.closePath(); fs(c, '#23a35a', 5); rr(c, -12, -160, 24, 14, 4); fs(c, '#e9e4d8', 4); rr(c, -28, -62, 56, 42, 2); fs(c, '#f4fff4', 4); text(c, '회식', 0, -40, 24, '#d92b20', { lw: 0 }); line(c, [-16, -92, -18, -70], '#8be0ad', 5); }
  function mug(c) { c.beginPath(); c.ellipse(42, -44, 20, 24, 0, -1.6, 1.6); fs(c, null, 17); c.beginPath(); c.ellipse(42, -44, 20, 24, 0, -1.6, 1.6); fs(c, null, 8, '#e8f3f5'); rr(c, -38, -92, 78, 92, 9); fs(c, '#ffc52e', 5); for (const x of [-18, 2, 22]) line(c, [x, -62, x, -14], '#ffe08a', 7); c.beginPath(); c.moveTo(-44, -84); c.bezierCurveTo(-52, -112, -20, -116, -14, -106); c.bezierCurveTo(-4, -124, 24, -118, 24, -104); c.bezierCurveTo(50, -110, 52, -84, 42, -80); c.quadraticCurveTo(0, -70, -44, -84); fs(c, '#fffdf3', 5); }
  function dish(c, w, h, inner, fn) { ell(c, 0, 0, w, h); fs(c, '#fff', 5); ell(c, 0, -2, w * .78, h * .74); fs(c, inner, 3); if (fn) fn(); }
  function lettuce(c) { for (const p of [[-34, 8, -.5], [30, 10, .5], [0, -12, 0], [-10, 16, .2]]) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.beginPath(); c.moveTo(0, 40); for (let i = 0; i <= 10; i++) { const a = Math.PI * (.86 + i * .128), r = i % 2 ? 48 : 40; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.05); } c.closePath(); fs(c, '#58b947', 5); line(c, [0, 34, 0, -24], '#c9ef9e', 5); line(c, [0, 6, -16, -12], '#c9ef9e', 4); line(c, [0, 6, 16, -12], '#c9ef9e', 4); c.restore(); } }
  const MENU = ['삼겹살', '항정살', '볶음밥', '냉면', '된장찌개', '껍데기'];
  function drawWall(c, W, TY) {
    c.fillStyle = '#7fc7a8'; c.fillRect(0, 0, W, TY + 60); const cx = W / 2; c.strokeStyle = '#6db897'; c.lineWidth = 4;
    for (let y = TY - 20; y > -60; y -= 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } for (let x = cx % 62; x < W; x += 62) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, TY); c.stroke(); }
    const top = Math.max(120, TY - 400), n = Math.floor(W / 150); for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * 150, k = ((i % 6) + 6) % 6; c.save(); c.translate(x, top + (i % 2) * 10); c.rotate((i % 3 - 1) * .02); rr(c, -29, 0, 58, 196, 3); fs(c, i % 2 ? '#fff' : '#ffe14d', 5); [...MENU[k]].forEach((ch, j, a) => text(c, ch, 0, 98 + (j - (a.length - 1) / 2) * 41, 38, i % 2 ? '#d92b20' : '#1b3f8f', { lw: 0 })); c.restore(); }
    c.fillStyle = '#c4482f'; c.fillRect(0, TY - 84, W, 150); line(c, [0, TY - 84, W, TY - 84], INK, 6); for (let x = cx % 90; x < W; x += 90) line(c, [x, TY - 80, x, TY], '#a93a24', 5);
  }
  function drawTable(c, W, H, TY) {
    c.fillStyle = '#c3ccd2'; c.fillRect(0, TY, W, H - TY); c.fillStyle = '#eef3f5'; c.fillRect(0, TY, W, 20); line(c, [0, TY, W, TY], INK, 7); line(c, [0, TY + 22, W, TY + 22], '#93a1aa', 4);
    c.save(); c.globalAlpha = .5; for (let i = 0; i < W / 120; i++) line(c, [i * 130 - 40, H, i * 130 + 120, TY + 60], '#d6dde1', 14); c.restore();
    const cx = W / 2, side = cx - 420; if (side > 120) for (const s of [-1, 1]) {
      const x = cx + s * (420 + Math.min(side, 420) * .5); c.save(); c.translate(x, TY + 190); if (s < 0) dish(c, 110, 66, '#f3f8ea', () => { c.save(); c.scale(1.05, .95); lettuce(c); c.restore(); }); else { c.save(); c.translate(-40, 40); bottle(c); c.translate(86, 14); mug(c); c.restore(); } c.restore();
      c.save(); c.translate(x + s * 26, TY + 400); if (s < 0) { dish(c, 74, 46, '#a33a1c', () => { ell(c, -8, -8, 26, 12); fs(c, '#c95a2c', 0); for (const p of [[-20, 4], [6, 8], [18, -8]]) { ell(c, p[0], p[1], 3, 3); fs(c, '#ffe9b0', 0); } }); } else dish(c, 92, 54, '#dff0c4', () => { for (let i = 0; i < 9; i++) { c.save(); c.translate(-44 + i * 11, (i * 13) % 26 - 14); c.rotate(i); c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 1.3); fs(c, null, 5, '#4f9e3c'); c.restore(); } }); c.restore();
      if (side > 420) { c.save(); c.translate(x + s * 330, TY + 260); dish(c, 100, 60, '#e23f26', () => { c.save(); c.scale(.66, .6); PIECE.kimchi(c, .1); c.restore(); }); c.restore(); }
    }
  }
  function drawGrill(c, w, h) { // 중심이 (0,0)
    rr(c, -w / 2 - 16, -h / 2 - 12, w + 32, h + 34, 74); fs(c, '#8b979f', 7); rr(c, -w / 2 - 6, -h / 2 - 5, w + 12, h + 14, 66); fs(c, '#ff7a1f', 0); rr(c, -w / 2, -h / 2, w, h, 60); fs(c, '#3b3536', 7);
    c.save(); rr(c, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 55); c.clip(); for (let y = -h / 2 + 24; y < h / 2; y += 30) { line(c, [-w / 2, y, w / 2, y], '#2b2627', 9); line(c, [-w / 2, y + 8, w / 2, y + 8], '#514a4b', 4); } c.restore();
    for (const s of [-1, 1]) { rr(c, s * (w / 2 + 14) - 13, -42, 26, 84, 10); fs(c, '#3b3536', 6); } ell(c, 0, h / 2 - 15, 20, 8); fs(c, '#141010', 4);
  }
  function drawGrime(c, w, h, k) { if (k < .08) return; c.save(); c.globalAlpha = clamp(k * .95, 0, .95); for (let i = 0; i < 20; i++) { const x = ((i * .618) % 1 - .5) * w * .9, y = ((i + .5) / 20 - .5) * h * .86, r = (24 + i * 17 % 36) * (.4 + k * .75); c.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, q = r * (j % 2 ? .72 : 1); c.lineTo(x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q * .8); } c.closePath(); c.fillStyle = i % 3 ? '#0f0b0b' : '#2b1a12'; c.fill(); } c.restore(); }
  function scissors(c, open) { for (const s of [-1, 1]) { c.save(); c.rotate(s * open); c.beginPath(); c.moveTo(-6 * s, 6); c.lineTo(-3 * s, 96); c.lineTo(9 * s, 10); c.closePath(); fs(c, '#e7edf0', 5); line(c, [0, 0, s * 10, -26], INK, 15); line(c, [0, 0, s * 10, -26], '#d92b20', 7); ell(c, s * 20, -50, 18, 25, s * -.2); fs(c, null, 17); ell(c, s * 20, -50, 18, 25, s * -.2); fs(c, null, 8, '#d92b20'); c.restore(); } ell(c, 0, 4, 5, 5); fs(c, '#8b979f', 3); }
  function tongs(c, open) { for (const s of [-1, 1]) { c.save(); c.rotate(s * open); c.beginPath(); c.moveTo(0, -150); c.quadraticCurveTo(s * 26, -70, s * 10, 0); fs(c, null, 19); c.beginPath(); c.moveTo(0, -150); c.quadraticCurveTo(s * 26, -70, s * 10, 0); fs(c, null, 9, '#dfe7ea'); c.restore(); } ell(c, 0, -150, 11, 11); fs(c, '#8b979f', 5); }
  function flame(c, t, k) { for (const [q, col] of [[1, '#ff4b1f'], [.68, '#ff9d1f'], [.38, '#ffe45c']]) { c.beginPath(); c.moveTo(-88 * q * k, 40); for (let i = 0; i <= 6; i++) { const x = (-88 + i * 29.3) * q * k, up = (i % 2 ? 122 : 46) * q * k * (1 + Math.sin(t * 17 + i * 2.1) * .16); c.quadraticCurveTo(x - 13 * q, 34 - up * .5, x, 40 - up); } c.lineTo(88 * q * k, 40); c.quadraticCurveTo(0, 62 * q, -88 * q * k, 40); c.closePath(); fs(c, col, q === 1 ? 5 : 0); } }
  function chopsticks(c, x0, y0, x1, y1) { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * 10, ny = Math.cos(a) * 10; for (const s of [-1, 1]) { const q = [x0 + nx * s * 2, y0 + ny * s * 2, x1 + nx * s * .8, y1 + ny * s * .8]; line(c, q, INK, 17); line(c, q, '#c9ced4', 8); } }
  window.Art = { INK, SIGN, UI, TAU, lerp, clamp, fs, rr, ell, line, poly, text, drawPiece, drawGuest, drawWall, drawTable, drawGrill, drawGrime, scissors, tongs, flame, chopsticks, bottle, mug, dish, lettuce };
})();
