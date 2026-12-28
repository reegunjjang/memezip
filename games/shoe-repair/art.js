'use strict';
/* 구두·손님·연장 그림. 구두는 760×520 좌표, 앞코가 오른쪽, 바닥은 y=457 */
const Art = (() => {
  const P = s => new Path2D(s), TAU = Math.PI * 2;
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const mix = (a, b, t) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = s => Math.round((x >> s & 255) * (1 - t) + (y >> s & 255) * t); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };

  /* ---------- 구두 골격 ---------- */
  const WELT = 'M105 400 L250 400 C322 402 352 422 424 434 C500 444 580 442 656 433 C678 429 690 434 685 443 C676 455 640 457 560 457 C500 458 460 458 420 452 C350 440 320 420 250 419 L105 419 C101 414 101 405 105 400Z';
  const HEEL = 'M106 419 L253 419 L245 457 L111 457Z';
  const TOE = 'C556 340 654 342 673 402 C679 424 668 434 652 435 C580 443 500 445 424 435 C350 424 320 404 250 401 L112 401';
  const LOW = 'M112 401 C96 352 100 292 121 232 C125 221 138 222 148 232 C188 264 244 258 294 212 C303 203 315 206 321 217 C350 264 404 298 470 318 ' + TOE + 'Z';
  const LUG = 'M98 404 L250 404 C322 404 352 424 424 432 C500 440 580 440 660 430 C684 426 696 432 692 444 L682 457 L650 457 L644 449 L618 449 L612 457 L584 457 L578 449 L552 449 L546 457 L518 457 L512 449 L486 449 L480 457 L452 457 L446 449 L420 447 C350 438 320 426 262 424 L98 424Z';
  const LUGHEEL = 'M99 424 L258 424 L254 457 L226 457 L221 449 L200 449 L195 457 L166 457 L161 449 L140 449 L135 457 L104 457Z';
  const low = {
    upper: LOW, sole: WELT, heel: HEEL,
    lining: 'M121 232 C126 220 210 204 300 209 C250 264 188 264 148 232Z',
    lines: ['M560 338 C532 366 528 408 541 441', 'M152 236 C141 290 146 350 158 400', 'M330 412 C372 384 414 352 420 300'],
    laces: [[338, 238, 390, 262], [360, 258, 412, 283], [384, 275, 434, 300], [410, 289, 456, 313]],
    hi: ['M334 244 C362 286 414 314 472 332 C520 344 556 350 590 356', 'M131 250 C119 300 119 346 128 384'],
    toe: [606, 372, 62, 40], grain: [[130, 320, 82], [250, 320, 8], [350, 300, 44], [450, 370, 22], [560, 390, 12], [650, 390, 58]],
    tear: 'M392 424 C440 432 500 438 556 437', top: 205,
  };
  const S = {
    oxford: low,
    derby: { ...low, lines: ['M152 236 C141 290 146 350 158 400', 'M322 412 C340 376 376 352 432 344 C444 340 446 322 438 306', 'M300 230 C330 280 372 312 432 330'], stitch2: 1 },
    wing: { ...low, lines: ['M152 236 C141 290 146 350 158 400', 'M330 412 C372 384 414 352 420 300', 'M112 340 C160 338 196 360 214 401'], wing: 'M500 325 C508 350 520 360 536 356 C520 384 470 404 392 416', perf: 1 },
    loafer: { ...low,
      upper: 'M112 401 C98 360 102 308 122 262 C127 251 141 252 150 261 C200 296 272 294 330 262 C342 256 356 260 366 270 C398 300 432 312 472 322 ' + TOE + 'Z',
      lining: 'M122 262 C130 246 240 232 338 259 C272 294 200 296 150 261Z', laces: null,
      lines: ['M392 298 C430 350 520 372 640 372', 'M156 266 C146 310 150 356 160 400'],
      strap: 'M352 262 C392 296 430 312 470 322 C450 352 440 390 440 437 L380 428 C368 380 356 340 336 300 C332 284 338 268 352 262Z', slot: 'M398 340 L432 350 L430 366 L398 357Z',
      hi: ['M470 336 C520 345 560 352 596 360', 'M131 278 C121 314 121 350 129 384'], tear: 'M448 435 C500 440 560 440 606 437', top: 245 },
    sneaker: { ...low,
      upper: 'M106 416 C92 360 98 300 118 236 C124 222 138 224 148 236 C186 262 240 254 286 206 C296 195 311 198 318 210 C346 262 400 300 464 320 C552 342 654 348 672 416Z',
      sole: 'M96 402 C92 430 98 457 120 457 L640 457 C680 457 696 440 692 410 C689 400 676 402 668 408 C560 420 300 414 96 402Z', heel: null, soleC: '#f4f6f6', soleLine: 'M98 434 C300 442 560 442 690 430',
      patch: 'M106 416 C96 376 98 344 104 306 C150 316 186 350 204 416Z', patchC: '#2f6f9f', lines: ['M560 344 C536 366 530 392 536 416', 'M300 416 C340 380 400 350 428 308'], dots: 1,
      lining: 'M118 236 C130 218 220 200 292 201 C240 256 186 264 148 236Z', tear: 'M392 414 C440 417 500 417 552 415', top: 198 },
    pump: { ...low,
      upper: 'M118 332 C100 298 100 262 114 226 C120 214 132 216 139 226 C166 270 250 330 366 344 C424 350 470 338 506 342 C588 350 668 394 698 432 C703 441 692 446 676 446 C600 451 520 451 458 440 C370 422 300 360 220 341 C180 332 140 334 118 332Z',
      sole: 'M112 330 C150 330 190 332 224 340 C304 358 374 420 460 438 C530 451 600 451 676 445 C694 442 706 440 700 448 C692 457 640 458 560 458 C500 458 460 456 430 446 C350 416 300 368 214 350 C180 343 140 343 112 340Z',
      heel: 'M112 336 C150 336 192 342 216 350 C190 362 172 400 166 457 L134 457 C134 410 124 372 112 336Z', wedge: [134, 166],
      lining: 'M114 226 C122 210 180 262 270 296 C340 322 430 318 506 342 C470 338 424 350 366 344 C250 330 166 270 139 226Z', laces: null, lines: ['M160 262 C146 288 146 312 154 332'],
      hi: ['M400 362 C470 356 530 358 580 374', 'M124 246 C115 280 118 304 128 324'], toe: [622, 398, 50, 30], bow: null,
      grain: [[126, 290, 80], [250, 330, 26], [400, 380, 22], [520, 390, 8], [640, 410, 34]], tear: 'M432 430 C480 442 540 446 596 446', top: 214 },
    chelsea: { ...low,
      upper: 'M112 401 C98 330 114 240 104 118 C103 102 112 94 126 93 L292 84 C306 84 312 92 312 106 C312 184 318 236 354 272 C390 304 430 312 472 320 ' + TOE + 'Z',
      lining: null, laces: null, lines: ['M150 94 C156 200 142 300 158 400', 'M330 412 C330 380 330 340 262 262'],
      gore: 'M178 90 L262 86 C262 160 262 210 250 262 C226 262 206 250 196 236 C186 190 182 140 178 90Z', tab: 'M112 95 C108 60 138 58 138 92 L128 93 C130 76 120 74 121 94Z',
      hi: ['M298 110 C298 190 306 250 350 290 C390 320 440 330 492 338 C540 347 570 352 594 358', 'M118 130 C126 220 116 310 126 380'],
      grain: [[130, 200, 88], [280, 180, 88], [140, 350, 80], [260, 340, 40], [360, 310, 40], [470, 370, 20], [560, 390, 12], [650, 390, 58]], tear: 'M392 424 C440 432 500 438 556 437', top: 60 },
    walker: { ...low, sole: LUG, heel: LUGHEEL, wedge: [104, 254],
      upper: 'M112 403 C98 330 112 240 106 84 C105 70 114 62 128 61 L286 54 C300 54 306 62 306 76 C308 180 318 232 356 270 C392 302 430 312 472 320 ' + TOE + 'Z',
      lining: null, lines: ['M556 338 C524 362 516 408 528 442', 'M150 62 C158 200 142 300 158 402', 'M330 414 C356 380 384 360 420 350', 'M262 58 C262 170 276 260 330 310 C360 332 400 340 424 344', 'M108 100 L304 92'],
      laces: [[268, 100, 312, 98], [270, 140, 314, 138], [274, 180, 320, 178], [284, 220, 332, 214], [304, 258, 352, 246], [334, 288, 382, 272], [370, 308, 414, 290]],
      hi: ['M330 240 C366 296 420 322 480 334 C520 342 556 350 590 356', 'M120 110 C128 220 116 310 126 380'],
      grain: [[130, 200, 88], [280, 180, 88], [140, 350, 80], [260, 340, 40], [360, 310, 40], [470, 370, 20], [560, 390, 12], [650, 390, 58]], tear: 'M392 424 C440 431 500 435 556 435', top: 52 },
    hiking: { ...low, sole: LUG, heel: LUGHEEL, wedge: [104, 254], soleC: '#33363a',
      upper: 'M112 403 C98 340 108 260 104 158 C103 140 112 132 128 130 C180 140 240 132 292 116 C306 112 313 122 314 136 C318 208 326 246 360 276 C394 304 430 312 472 320 ' + TOE + 'Z',
      lining: 'M104 150 C104 128 200 110 300 114 C240 134 180 142 128 130Z', lines: ['M330 414 C356 380 384 360 424 346', 'M124 210 C190 214 240 210 300 190', 'M160 402 C150 340 190 290 280 270'],
      patch: 'M528 442 C516 404 530 362 560 340 C620 346 662 366 673 402 C679 424 668 434 652 435 C610 441 570 443 528 442Z', patchC: '#2e3220',
      laces: [[280, 150, 324, 146], [284, 188, 328, 182], [298, 226, 346, 216], [326, 262, 374, 246], [364, 290, 408, 272], [404, 306, 446, 290]], laceC: '#e0562f',
      hi: ['M336 232 C366 286 420 316 480 332 C510 340 530 343 548 346', 'M118 180 C124 250 116 320 126 380'],
      grain: [[130, 220, 88], [280, 200, 80], [140, 350, 80], [260, 340, 40], [360, 310, 40], [470, 370, 20], [560, 390, 12], [650, 390, 58]], tear: 'M392 424 C440 431 500 435 556 435', top: 112 },
  };
  S.mary = { ...S.pump, strap2: 'M176 268 C210 214 290 214 330 338', buckle: [251, 235] };
  for (const k in S) { const s = S[k]; s.key = k; for (const f of ['upper', 'sole', 'heel', 'lining', 'patch', 'strap', 'slot', 'gore', 'tab', 'wing', 'strap2', 'soleLine', 'tear']) if (typeof s[f] === 'string') s['$' + f] = P(s[f]); s.$lines = s.lines.map(P); s.$hi = s.hi.map(P); }

  const glow = (g, path, w, col, a, n = 8) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.lineWidth = w * (1 - i / n); g.strokeStyle = rgba(col, a / n * 1.6); g.stroke(path); } };
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* state: 'dull' 뿌연 가죽, 'wax' 구두약만 바른 상태, 'shine' 거울 광택 */
  function shoe(g, type, color, o = {}) {
    const s = S[type], c = COLORS[color], st = o.state || 'dull', pale = !!c.pale;
    const dust = pale ? '#a99c80' : '#a7a49c';
    const b = st === 'dull' ? mix(c.b, dust, pale ? 0.42 : 0.3) : st === 'wax' ? mix(c.b, c.d, pale ? 0.12 : 0.25) : c.b;
    const l = st === 'dull' ? mix(c.l, dust, 0.45) : st === 'wax' ? mix(c.l, c.b, 0.6) : c.l;
    const d = st === 'dull' ? mix(c.d, dust, 0.3) : c.d;
    g.save(); g.lineJoin = 'round';
    if (o.shadow !== false) { g.fillStyle = 'rgba(12,20,26,.3)'; g.beginPath(); g.ellipse(395, 460, 312, 13, 0, 0, TAU); g.fill(); }
    if (s.$lining) { g.fillStyle = pale ? '#cdbfa9' : '#c79a63'; g.fill(s.$lining); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 10; g.save(); g.clip(s.$lining); g.stroke(s.$lining); g.restore(); }
    if (s.$tab) { g.fillStyle = d; g.fill(s.$tab); }
    /* 굽 */
    if (s.$heel) {
      const [x0, x1] = s.wedge || [111, 245], w = x1 - x0;
      g.save();
      if (o.worn) { const cut = P(`M0 0 H760 V520 H${x1 - w * 0.12} L${x0 - 14} ${457 - (w < 60 ? 22 : 24)} H0Z`); g.clip(cut); }
      g.fillStyle = pale ? mix(c.b, c.d, 0.5) : mix(c.d, '#1b1411', 0.55); g.fill(s.$heel); g.clip(s.$heel);
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x0 - 30, 300, 22 + w * 0.2, 170);
      g.fillStyle = o.worn ? '#6b6258' : '#17181b'; g.fillRect(90, 447, 200, 12);
      if (!o.worn && o.fresh) { g.fillStyle = '#f2c414'; g.fillRect(90, 445, 200, 2.5); }
      g.restore();
    }
    /* 밑창 */
    g.fillStyle = s.soleC || (pale ? mix(c.b, c.d, 0.6) : '#241a15'); g.fill(s.$sole);
    g.save(); g.clip(s.$sole); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 5; g.stroke(s.$sole); if (st === 'dull' && s.soleC === '#f4f6f6') { g.fillStyle = 'rgba(140,122,86,.38)'; g.fillRect(80, 400, 640, 70); } g.restore();
    if (s.$soleLine) { g.strokeStyle = '#c4202b'; g.lineWidth = 5; g.stroke(s.$soleLine); }
    /* 갑피 */
    const gr = g.createLinearGradient(0, s.top, 60, 446); gr.addColorStop(0, l); gr.addColorStop(0.42, b); gr.addColorStop(1, d);
    g.fillStyle = gr; g.fill(s.$upper);
    g.save(); g.clip(s.$upper);
    if (s.$patch) { g.fillStyle = st === 'dull' ? mix(s.patchC, dust, 0.35) : s.patchC; g.fill(s.$patch); }
    if (s.$wing) { const w = P('M500 325 C508 350 520 360 536 356 C520 384 470 404 392 416 L392 460 L700 460 L700 320Z'); g.fillStyle = rgba(c.d, 0.35); g.fill(w); }
    if (s.$gore) { g.fillStyle = pale ? '#8d8576' : '#1c1d20'; g.fill(s.$gore); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let x = 182; x < 264; x += 7) { g.beginPath(); g.moveTo(x, 86); g.lineTo(x + 6, 264); g.stroke(); } }
    if (s.$strap) { g.fillStyle = rgba(c.d, 0.4); g.fill(s.$strap); g.strokeStyle = rgba(c.d, 0.8); g.lineWidth = 3; g.stroke(s.$strap); g.fillStyle = d; g.fill(s.$slot); }
    glow(g, s.$upper, 58, pale ? '#7d8a94' : '#000000', pale ? 0.3 : 0.42);          // 가장자리 그늘
    for (const p of s.$lines) { g.strokeStyle = rgba(c.d, 0.85); g.lineWidth = 3.5; g.stroke(p); g.save(); g.translate(-5, -3); g.setLineDash([6, 5]); g.lineWidth = 1.6; g.strokeStyle = pale ? 'rgba(120,104,80,.6)' : rgba(mix(c.l, '#ffffff', 0.35), 0.7); g.stroke(p); g.restore(); }
    if (s.$wing) { g.strokeStyle = rgba(c.d, 0.9); g.lineWidth = 4; g.stroke(s.$wing); g.save(); g.setLineDash([0.1, 11]); g.lineCap = 'round'; g.lineWidth = 5; g.translate(10, 6); g.stroke(s.$wing); g.restore(); }
    if (s.dots) { g.fillStyle = rgba('#8fa1aa', 0.7); for (let i = 0; i < 9; i++) g.fillRect(588 + (i % 3) * 14 + (i / 3 | 0) * 4, 364 + (i / 3 | 0) * 12, 5, 5); }
    if (st === 'dull') {
      const r = seeded(type.length * 97 + color.length * 31);
      g.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const x = 110 + r() * 560, y = s.top + r() * (440 - s.top), a = r() * TAU, n = 6 + r() * 26; g.strokeStyle = i % 3 ? `rgba(236,230,214,${pale ? 0.1 : 0.2})` : rgba(pale ? '#6d5a3a' : '#0c0d10', 0.22); g.lineWidth = 1 + r() * 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + n * 0.5, y + 4, x + Math.cos(a) * n, y + Math.sin(a) * n * 0.4); g.stroke(); }
      for (let i = 0; i < 16; i++) { const x = 110 + r() * 560, y = 320 + r() * 120, q = 26 + r() * 44, k = pale ? '110,92,58' : '205,198,180', d2 = g.createRadialGradient(x, y, 0, x, y, q); d2.addColorStop(0, `rgba(${k},.3)`); d2.addColorStop(1, `rgba(${k},0)`); g.fillStyle = d2; g.fillRect(x - q, y - q, q * 2, q * 2); }
    } else if (st === 'wax') {
      g.fillStyle = pale ? 'rgba(255,255,255,.1)' : 'rgba(210,215,220,.09)'; g.fill(s.$upper);
      for (const p of s.$hi) glow(g, p, 40, c.r, pale ? 0.2 : 0.13);
    } else {
      /* 거울 광택: 길쭉한 하이라이트 + 앞코에 비친 역 앞 창문 */
      for (const p of s.$hi) { glow(g, p, 46, c.r, pale ? 0.75 : 0.34); g.lineWidth = 7; g.strokeStyle = rgba(pale ? '#ffffff' : c.r, pale ? 0.95 : 0.78); g.stroke(p); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(p); }
      const [tx, ty, tw, th] = s.toe;
      g.save(); g.translate(tx, ty); g.rotate(0.3);
      const rg = g.createRadialGradient(0, -6, 4, 0, 0, tw * 1.25); rg.addColorStop(0, rgba(c.r, pale ? 0.8 : 0.5)); rg.addColorStop(0.62, rgba(c.r, pale ? 0.35 : 0.16)); rg.addColorStop(1, rgba(c.r, 0));
      g.fillStyle = rg; g.beginPath(); g.ellipse(0, 0, tw * 1.25, th, 0, 0, TAU); g.fill();
      g.fillStyle = pale ? 'rgba(158,196,216,.75)' : 'rgba(255,255,255,.93)';
      for (let i = 0; i < 2; i++) { g.beginPath(); const w = tw * 0.52, h = th * 0.62, x = -tw * 0.56 + i * (w + 5), y = -th * 0.5 + i * 4; g.moveTo(x, y + (i ? 0 : 5)); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y + (i ? 9 : 1)); g.lineTo(x + w * 0.96, y + h * (i ? 0.95 : 1)); g.quadraticCurveTo(x + w / 2, y + h - 5, x + 2, y + h + (i ? 0 : 3)); g.fill(); }
      g.restore();
      const under = P(type === 'pump' || type === 'mary' ? 'M300 366 C370 414 440 432 500 438 C580 446 640 444 680 440' : 'M170 390 C300 386 350 412 430 424 C520 434 600 432 656 420');
      glow(g, under, 16, pale ? '#8fb3c4' : '#7fb0c8', pale ? 0.3 : 0.5); g.lineWidth = 2.5; g.strokeStyle = pale ? 'rgba(143,179,196,.6)' : 'rgba(190,226,240,.7)'; g.stroke(under);
    }
    g.restore();
    g.strokeStyle = rgba(mix(c.d, '#0a0a0c', 0.4), pale ? 0.5 : 0.9); g.lineWidth = pale ? 3 : 2.5; g.stroke(s.$upper);
    if (s.$strap2) { g.lineWidth = 17; g.strokeStyle = d; g.stroke(s.$strap2); g.lineWidth = 12; g.strokeStyle = st === 'dull' ? b : l; g.stroke(s.$strap2); g.strokeStyle = '#e2b13c'; g.lineWidth = 4; g.strokeRect(s.buckle[0] - 12, s.buckle[1] - 9, 22, 20); }
    if (s.laces) for (const [x0, y0, x1, y1] of s.laces) { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 10; g.beginPath(); g.moveTo(x0, y0 + 3); g.lineTo(x1, y1 + 3); g.stroke(); g.strokeStyle = s.laceC || (color === 'white' ? '#fbfcfc' : mix(c.b, '#0c0d10', 0.55)); g.lineWidth = 7.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 3, y0 - 2); g.lineTo(x1 - 3, y1 - 2); g.stroke(); }
    if (o.torn) {
      g.lineCap = 'butt'; g.strokeStyle = '#0b0a0a'; g.lineWidth = 15; g.stroke(s.$tear); g.strokeStyle = '#d9c4a0'; g.lineWidth = 3; g.setLineDash([3, 13]); g.stroke(s.$tear); g.setLineDash([]);
      g.lineWidth = 2.5; g.strokeStyle = '#f3ead6'; g.beginPath(); g.moveTo(470, 432); g.bezierCurveTo(486, 456, 500, 446, 512, 474); g.stroke();
    } else if (o.sewn) { g.strokeStyle = pale ? '#b48b4e' : '#f0dca8'; g.lineWidth = 3.4; g.lineCap = 'round'; g.setLineDash([10, 8]); g.stroke(s.$tear); g.setLineDash([]); }
    g.restore();
  }
  const sparkle = (g, x, y, r, col = '#fff') => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.16 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); };

  /* ---------- 손님: 200×220, 발밑이 아니라 가슴까지 ---------- */
  function person(g, w, mood = 'ok') {
    const dk = mix(w.topC, '#000000', 0.28), hair = w.grey ? '#b9b6b2' : w.hairC, skinD = mix(w.skin, '#8a4a2a', 0.28);
    g.save(); g.lineCap = g.lineJoin = 'round';
    const el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
    const pa = (d, c) => { g.fillStyle = c; g.fill(P(d)); };
    if (w.hair === 'long') pa('M46 84 C40 30 160 30 154 84 C156 130 160 160 164 186 L36 186 C40 160 44 130 46 84Z', hair);
    if (w.hair === 'bob') pa('M44 80 C40 24 160 24 156 80 L160 134 C150 146 50 146 40 134Z', hair);
    if (w.hair === 'bun') el(100, 14, 24, 20, hair);
    if (w.hair === 'perm') for (const [x, y] of [[48, 62], [44, 88], [52, 112], [152, 62], [156, 88], [148, 112]]) el(x, y, 20, 19, hair);
    pa('M10 226 C10 176 44 160 76 156 L124 156 C156 160 190 176 190 226Z', w.topC);
    pa('M82 130 L118 130 L122 162 C112 176 88 176 78 162Z', skinD);
    const t = w.top;
    if (t === 'suit' || t === 'uniform') { pa('M78 158 L100 206 L122 158 L116 154 L84 154Z', '#fbfcfc'); pa('M94 166 L106 166 L110 214 L100 226 L90 214Z', t === 'suit' ? '#c4202b' : '#15181f'); pa('M76 156 L66 176 L92 226 L100 210Z', dk); pa('M124 156 L134 176 L108 226 L100 210Z', dk); if (t === 'uniform') { pa('M22 178 L56 168 L58 176 L24 187Z', '#f2c414'); pa('M178 178 L144 168 L142 176 L176 187Z', '#f2c414'); } }
    if (t === 'shirt' || t === 'blouse') { pa('M76 154 L100 180 L124 154 L134 170 L112 194 L100 182 L88 194 L66 170Z', mix(w.topC, '#ffffff', 0.55)); g.strokeStyle = dk; g.lineWidth = 3; g.beginPath(); g.moveTo(100, 186); g.lineTo(100, 226); g.stroke(); }
    if (t === 'hood') { pa('M62 160 C76 190 124 190 138 160 C150 176 132 206 100 206 C68 206 50 176 62 160Z', dk); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(88, 198); g.lineTo(86, 220); g.moveTo(112, 198); g.lineTo(114, 218); g.stroke(); }
    if (t === 'vest' || t === 'zip') { pa('M76 156 L100 172 L124 156 L118 150 L82 150Z', '#fbfcfc'); g.strokeStyle = t === 'zip' ? '#ffd75e' : dk; g.lineWidth = 4; g.beginPath(); g.moveTo(100, 172); g.lineTo(100, 226); g.stroke(); g.strokeStyle = dk; g.lineWidth = 3; g.strokeRect(46, 194, 34, 24); g.strokeRect(120, 194, 34, 24); }
    if (t === 'cardigan') { pa('M78 156 L100 210 L122 156Z', '#fbfcfc'); g.strokeStyle = dk; g.lineWidth = 6; g.beginPath(); g.moveTo(76, 156); g.lineTo(100, 212); g.lineTo(124, 156); g.stroke(); }
    if (t === 'dress') { pa('M70 158 C80 190 120 190 130 158 L118 152 L82 152Z', w.skin); for (let i = 0; i < 9; i++) el(74 + i * 6.5, 172 + Math.sin(i / 8 * Math.PI) * 14, 3.6, 3.6, '#fffdf4'); }
    if (t === 'apron') { pa('M62 172 L138 172 L146 226 L54 226Z', '#fbfcfc'); g.strokeStyle = '#fbfcfc'; g.lineWidth = 8; g.beginPath(); g.moveTo(68, 174); g.lineTo(78, 156); g.moveTo(132, 174); g.lineTo(122, 156); g.stroke(); }
    el(51, 90, 9, 13, w.skin); el(149, 90, 9, 13, w.skin);
    pa('M52 78 C50 26 150 26 148 78 C150 128 124 150 100 150 C76 150 50 128 52 78Z', w.skin);
    const h = w.hair;
    if (h === 'short') pa('M48 84 C40 20 92 12 112 22 C150 20 160 48 152 84 C146 66 138 58 128 56 C104 64 76 58 66 54 C56 62 52 72 48 84Z', hair);
    if (h === 'part') pa('M48 84 C40 24 86 14 110 20 C150 18 162 50 152 84 C148 64 136 52 120 46 C108 60 72 64 60 60 C54 66 50 74 48 84Z', hair);
    if (h === 'bob' || h === 'long') pa('M46 92 C40 24 160 24 154 92 C148 72 140 62 132 58 C104 66 74 64 66 58 C56 66 50 78 46 92Z', hair);
    if (h === 'bun') pa('M48 82 C42 20 158 20 152 82 C142 56 118 48 100 48 C82 48 58 56 48 82Z', hair);
    if (h === 'perm') for (const [x, y, r] of [[60, 44, 21], [82, 28, 21], [108, 24, 21], [132, 36, 21], [146, 54, 17], [74, 46, 15], [100, 42, 15], [124, 48, 14]]) el(x, y, r, r - 2, hair);
    if (h === 'bald') { pa('M46 88 C44 66 50 58 56 54 C58 70 56 82 54 94Z', hair); pa('M154 88 C156 66 150 58 144 54 C142 70 144 82 146 94Z', hair); el(84, 54, 13, 5, 'rgba(255,255,255,.4)', -0.4); }
    if (h === 'cap' || h === 'visor') { pa('M50 88 C48 76 50 66 54 60 L62 58 L58 90Z', h === 'visor' ? hair : '#241d1c'); pa('M150 88 C152 76 150 66 146 60 L138 58 L142 90Z', h === 'visor' ? hair : '#241d1c'); }
    if (h === 'cap') { pa('M48 58 C48 6 152 6 152 58Z', w.hairC); pa('M44 52 C80 42 130 44 178 60 C182 68 170 70 160 68 C120 60 80 60 48 66Z', mix(w.hairC, '#000000', 0.3)); el(100, 34, 11, 11, '#fff'); }
    if (h === 'visor') { for (const [x, y] of [[62, 34], [84, 22], [110, 20], [134, 32]]) el(x, y, 20, 17, hair); pa('M46 50 C80 38 120 38 154 50 L156 62 C120 52 80 52 44 62Z', '#e0562f'); pa('M52 58 C80 48 120 48 148 58 C162 72 156 80 140 74 C112 64 88 64 60 74 C44 80 40 70 52 58Z', '#26323a'); }
    if (h === 'guard' || h === 'station') { pa('M50 90 C48 78 50 70 54 62 L62 60 L58 92Z', w.grey ? hair : '#2a2526'); pa('M150 90 C152 78 150 70 146 62 L138 60 L142 92Z', w.grey ? hair : '#2a2526'); pa('M36 34 C50 6 150 6 164 34 C160 48 152 52 148 54 L52 54 C46 52 40 48 36 34Z', w.hairC); pa('M50 46 L150 46 L150 60 L50 60Z', h === 'station' ? '#c4202b' : '#15181f'); pa('M48 58 C80 52 120 52 152 58 C150 76 124 72 100 72 C76 72 50 76 48 58Z', '#15181f'); el(100, 38, 9, 9, '#f2c414'); }
    /* 표정 */
    const sad = mood === 'sad', happy = mood === 'happy';
    g.strokeStyle = '#1b1718'; g.lineWidth = 4.5;
    for (const s of [-1, 1]) { const x = 100 + s * 21; if (happy) { g.beginPath(); g.arc(x, 97, 8, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } else el(x, 93, 5, 6.2, '#1b1718'); const o = sad ? 5 : 0; g.beginPath(); g.moveTo(x - s * 9, 78 - o); g.lineTo(x + s * 9, 78 + o * 0.6 + (happy ? -3 : 0)); g.strokeStyle = w.grey ? '#8f8c88' : mix(hair, '#1b1718', 0.5); g.stroke(); g.strokeStyle = '#1b1718'; }
    if (w.glasses) { g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.arc(100 + s * 21, 94, 15, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(94, 93); g.lineTo(106, 93); g.stroke(); }
    g.lineWidth = 3.5; g.strokeStyle = skinD; g.beginPath(); g.moveTo(101, 98); g.quadraticCurveTo(108, 110, 98, 111); g.stroke();
    if (happy) { pa('M84 119 C92 122 108 122 116 119 C114 138 86 138 84 119Z', '#8c2b2b'); el(70, 113, 8, 5, 'rgba(230,90,80,.4)'); el(130, 113, 8, 5, 'rgba(230,90,80,.4)'); }
    else { g.lineWidth = 4; g.strokeStyle = '#7d3630'; g.beginPath(); if (sad) { g.moveTo(88, 129); g.quadraticCurveTo(100, 119, 112, 129); } else { g.moveTo(89, 124); g.quadraticCurveTo(100, 130, 111, 124); } g.stroke(); }
    if (sad) pa('M150 60 C158 74 158 82 150 83 C142 82 143 74 150 60Z', '#6fb4d8');
    g.restore();
  }

  /* ---------- 역 앞 창밖 풍경 ---------- */
  function street(g, W, H, late = 0) {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, late ? '#8b9dc0' : '#a9d3e6'); sky.addColorStop(1, late ? '#f0c3a4' : '#e6f3f5'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const u = H / 220, r = seeded(77);
    g.fillStyle = late ? '#7d86a6' : '#b4ccd6'; for (let x = -10; x < W; ) { const w = (34 + r() * 46) * u, h = (70 + r() * 80) * u; g.fillRect(x, H - h - 30 * u, w, h); x += w + 5 * u; }
    const sx = W * 0.52, sw = Math.max(W * 0.6, 220 * u);
    g.fillStyle = '#fbfcfc'; g.fillRect(sx, H - 104 * u, sw, 76 * u); g.fillStyle = '#2c5f8a'; g.fillRect(sx - 10 * u, H - 118 * u, sw + 20 * u, 22 * u);
    g.fillStyle = late ? '#ffe39a' : '#9fc0cf'; for (let x = sx + 12 * u; x < W; x += 34 * u) g.fillRect(x, H - 82 * u, 24 * u, 40 * u);
    g.fillStyle = '#8b979d'; g.fillRect(0, H - 30 * u, W, 30 * u); g.fillStyle = '#f2c414'; g.fillRect(0, H - 22 * u, W, 9 * u); g.fillStyle = 'rgba(0,0,0,.14)'; for (let x = 0; x < W; x += 9 * u) g.fillRect(x, H - 22 * u, 1.5 * u, 9 * u);
  }

  /* ---------- 연장 ---------- */
  const T = {
    cloth(g) { g.fillStyle = 'rgba(10,18,24,.25)'; g.beginPath(); g.ellipse(8, 12, 46, 34, 0.2, 0, TAU); g.fill(); g.fillStyle = '#f6f3ea'; g.fill(P('M-40 -14 C-34 -40 10 -44 30 -32 C50 -20 46 14 34 26 C12 42 -30 36 -40 14Z')); g.fillStyle = 'rgba(40,24,14,.5)'; g.beginPath(); g.ellipse(-2, 2, 26, 20, 0, 0, TAU); g.fill(); g.strokeStyle = '#cfc7b4'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(P('M-28 -20 C-20 -8 -26 4 -34 10 M20 -30 C16 -18 28 -8 38 -8 M4 34 C6 24 18 20 28 24')); },
    brush(g) { g.fillStyle = 'rgba(10,18,24,.25)'; g.beginPath(); g.ellipse(8, 22, 78, 24, 0, 0, TAU); g.fill(); g.fillStyle = '#2b2422'; g.fill(P('M-70 4 L70 4 L64 32 L-64 32Z')); g.strokeStyle = '#5b4a40'; g.lineWidth = 2; for (let x = -62; x < 66; x += 8) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x * 0.96, 30); g.stroke(); } g.fillStyle = '#d79a4c'; g.fill(P('M-76 6 C-80 -22 -50 -24 -20 -20 C0 -17 10 -17 30 -20 C56 -24 80 -20 76 6Z')); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(P('M-64 -8 C-40 -18 -20 -12 0 -10 C20 -10 44 -18 64 -10 C40 -8 20 -4 0 -4 C-20 -4 -40 -10 -64 -8Z')); },
    soap(g) { g.save(); g.scale(0.72, 0.9); T.brush(g); g.restore(); for (const [x, y, r] of [[-40, 34, 12], [-20, 40, 15], [4, 38, 13], [26, 40, 14], [44, 33, 10]]) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } },
    needle(g) { g.strokeStyle = 'rgba(10,18,24,.3)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, 6); g.lineTo(70, -52); g.stroke(); g.strokeStyle = '#f4f7f8'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, -58); g.stroke(); g.strokeStyle = '#7f8f98'; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 1); g.lineTo(66, -56); g.stroke(); g.strokeStyle = '#33414a'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, -47); g.lineTo(60, -54); g.stroke(); },
    hammer(g) { g.fillStyle = '#c98a3e'; g.fill(P('M-9 -4 L9 -4 L13 150 C10 158 -10 158 -13 150Z')); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-5, 0, 4, 140); g.fillStyle = '#525e66'; g.fill(P('M-34 -34 L26 -34 C40 -34 58 -26 64 -14 L62 -8 C44 -14 32 -8 24 -2 L-34 -2 C-42 -6 -42 -30 -34 -34Z')); g.fillStyle = '#b9c6cd'; g.fill(P('M-46 -38 L-34 -38 L-34 2 L-46 2Z')); },
    tin(g, c) { g.fillStyle = 'rgba(10,18,24,.3)'; g.beginPath(); g.ellipse(5, 7, 52, 50, 0, 0, TAU); g.fill(); g.fillStyle = '#c9d0d4'; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(P('M-30 -12 C-20 -34 14 -36 26 -20 C10 -26 -14 -20 -30 -12Z')); },
  };
  return { S, shoe, person, street, sparkle, tools: T, mix, rgba, seeded, P, glow };
})();
