'use strict';
/* 차 그림. 좌표계 760×440, 바닥 y=404, 오른쪽이 앞 */
const Cars = (() => {
  const W = 760, H = 440, INK = '#0f2a38', P = s => new Path2D(s);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /* body 외곽, glass 유리창들, belt 지붕선, sill 하단선, seams 문 경계, ang 결 방향(도): 지붕, 하단, 구간별, 유리 */
  const S = {
    mini: { top: 54, wheels: [178, 582], r: 56,
      body: P('M58 352Q42 348 42 326L46 232Q48 204 70 188L96 104Q108 62 154 58L400 54Q452 54 484 92L556 178Q646 184 688 212Q716 232 718 288L718 330Q716 352 694 354L74 354Z'),
      glass: ['M118 178L138 108Q143 90 164 88L292 86L292 178Z', 'M310 86L398 85Q430 86 450 110L504 170Q508 178 498 178L310 178Z'], belt: 86, sill: 314, seams: [128, 301, 506], ang: { roof: 0, sill: 0, seg: [90, 0, 0, 15], glass: 90 },
      lampF: 'M668 222Q706 230 712 266Q690 268 668 250Z', lampR: 'M50 214L70 206L74 258L47 262Z', handles: [[250, 212], [452, 212]], mirror: [520, 176] },
    sedan: { top: 104, wheels: [168, 590], r: 56,
      body: P('M58 354Q38 350 38 322L40 252Q42 228 68 222L156 212Q204 136 266 116Q340 100 426 116Q486 132 546 208Q664 218 702 246Q722 262 722 300L722 330Q720 352 698 354Z'),
      glass: ['M196 206Q236 152 276 140Q308 130 340 129L340 206Z', 'M358 129Q420 129 452 146Q486 166 516 206L358 206Z'], belt: 132, sill: 314, seams: [186, 349, 526], ang: { roof: 0, sill: 0, seg: [90, 0, 0, 8], glass: 90 },
      lampF: 'M664 238Q704 246 716 272Q686 276 660 262Z', lampR: 'M40 246L82 240L82 268L39 274Z', handles: [[302, 236], [478, 236]], mirror: [528, 206] },
    suv: { top: 58, wheels: [172, 590], r: 62, clad: 1, rails: 1,
      body: P('M66 350Q40 348 40 322L40 200Q42 178 60 168L84 92Q92 62 126 60L420 58Q462 58 486 84L558 162L678 178Q714 184 718 222L720 322Q718 348 694 350Z'),
      glass: ['M106 158L124 100Q127 92 136 92L198 91L198 158Z', 'M214 91L334 90L334 158L214 158Z', 'M350 90L416 90Q440 90 456 108L504 158L350 158Z'], belt: 88, sill: 300, seams: [206, 342, 508], ang: { roof: 0, sill: 0, seg: [90, 0, 0, 10], glass: 90 },
      lampF: 'M672 192L708 200Q714 220 714 236L676 230Z', lampR: 'M42 196L64 188L64 256L41 258Z', handles: [[302, 186], [462, 186]], mirror: [522, 156] },
    truck: { top: 48, wheels: [168, 612], r: 56, box: [34, 48, 452, 250],
      body: (() => { const p = P('M502 354L502 112Q502 86 528 86L616 86Q646 86 658 110L696 204Q720 210 722 240L722 330Q720 352 700 354Z'); p.addPath(P('M42 48L478 48Q486 48 486 56L486 298L34 298L34 56Q34 48 42 48Z')); p.addPath(P('M44 298L502 298L502 340L44 340Z')); return p; })(),
      glass: ['M532 114L610 114Q624 114 630 126L662 198L532 198Z'], belt: 0, sill: 314, seams: [186, 338, 494], ang: { roof: 0, sill: 0, seg: [90, 90, 90, 0], glass: 90 },
      lampF: 'M680 236L718 240L720 278L684 274Z', lampR: 'M44 306L66 306L66 332L44 332Z', handles: [[548, 230]], mirror: [676, 150] },
    van: { top: 62, wheels: [162, 600], r: 56, stripe: 1,
      body: P('M62 354Q38 350 38 326L38 110Q40 68 82 64L560 62Q614 64 642 106L692 200Q720 208 722 242L722 328Q720 352 698 354Z'),
      glass: ['M66 110Q67 94 82 94L176 93L176 174L64 174Z', 'M194 93L318 92L318 174L194 174Z', 'M336 92L456 92L456 174L336 174Z', 'M476 92L560 92Q592 93 608 116L640 174L476 174Z'], belt: 90, sill: 314, seams: [185, 327, 466], ang: { roof: 0, sill: 0, seg: [0, 90, 0, 90], glass: 90 },
      lampF: 'M682 226Q712 230 718 262L686 264Z', lampR: 'M39 200L58 200L58 262L39 262Z', handles: [[352, 202], [494, 202]], mirror: [656, 172] },
    coupe: { top: 116, wheels: [172, 588], r: 54, chrome: 1,
      body: P('M60 348Q38 346 38 322L42 240Q43 226 60 224L176 212L228 132Q236 120 252 119L424 117Q440 117 450 128L524 208L698 224Q720 228 722 250L722 322Q722 346 698 348Z'),
      glass: ['M206 206L250 142Q254 136 262 136L330 135L330 206Z', 'M346 135L420 134Q430 134 438 142L494 206L346 206Z'], belt: 134, sill: 306, seams: [196, 338, 508], ang: { roof: 0, sill: 0, seg: [90, 0, 45, 0], glass: 90 },
      lampF: 'M682 234L716 238L717 268L682 266Z', lampR: 'M42 240L88 236L88 266L41 268Z', handles: [[458, 232]], mirror: [512, 204] },
  };
  for (const k in S) S[k].panes = S[k].glass.map(P);
  function wheel(g, x, r, gloss) {
    const y = 404 - r; g.save(); g.translate(x, y);
    g.fillStyle = '#1b2226'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = gloss ? '#59666d' : '#3c4549'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - 8, 0, 7); g.stroke();
    g.fillStyle = gloss ? '#e6edef' : '#a5aca9'; g.beginPath(); g.arc(0, 0, r * .64, 0, 7); g.fill(); g.fillStyle = gloss ? '#33424b' : '#4a5254';
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(-r * .1, -r * .22); g.lineTo(-r * .19, -r * .53); g.quadraticCurveTo(0, -r * .62, r * .19, -r * .53); g.lineTo(r * .1, -r * .22); g.fill(); g.restore(); }
    g.fillStyle = gloss ? '#fff' : '#bcc2bf'; g.beginPath(); g.arc(0, 0, r * .15, 0, 7); g.fill();
    if (gloss) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r - 14, 3.6, 4.5); g.stroke(); }
    g.restore();
  }
  const refl = (g, y, h) => { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(180, y - 14, 300, y + 12, 440, y - 2); g.bezierCurveTo(560, y - 14, 660, y + 8, 760, y); g.lineTo(760, y + h); g.bezierCurveTo(600, y + h + 10, 420, y + h - 12, 240, y + h + 6); g.lineTo(0, y + h); g.closePath(); };
  function draw(g, kind, color, gloss) {
    const s = S[kind], top = s.top, dc = gloss ? color : mix(mix(color, '#8f918a', .42), '#c9c8c0', .1); g.save(); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = 'rgba(9,34,38,.34)'; g.beginPath(); g.ellipse(380, 404, 356, 17, 0, 0, 7); g.fill();
    if (s.rails) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(136, 60); g.lineTo(148, 46); g.lineTo(396, 45); g.lineTo(410, 58); g.stroke(); }
    /* 차체 */
    g.save(); g.clip(s.body);
    const gr = g.createLinearGradient(0, top, 0, 354);
    if (gloss) { gr.addColorStop(0, mix(color, '#ffffff', .5)); gr.addColorStop(.12, mix(color, '#ffffff', .12)); gr.addColorStop(.42, color); gr.addColorStop(1, mix(color, '#081a24', .42)); }
    else { gr.addColorStop(0, mix(dc, '#ffffff', .08)); gr.addColorStop(1, mix(dc, '#20282a', .2)); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (s.box) { const [x, y, w, h] = s.box, b = g.createLinearGradient(0, y, 0, y + h); if (gloss) { b.addColorStop(0, '#ffffff'); b.addColorStop(.55, '#eef4f4'); b.addColorStop(1, '#c6d6da'); } else { b.addColorStop(0, '#cfcfc6'); b.addColorStop(1, '#b3b4ab'); } g.fillStyle = b; g.fillRect(x, y, w, h); g.fillStyle = dc; g.fillRect(x, y + 176, w, 34); g.fillStyle = gloss ? '#24333b' : '#454c4d'; g.fillRect(34, 298, 468, 44); }
    if (s.stripe) { g.fillStyle = gloss ? '#fff' : '#cfcec4'; g.fillRect(0, 226, W, 26); g.fillStyle = gloss ? '#d4351f' : '#9a6a5e'; g.fillRect(0, 252, W, 9); }
    if (gloss) {
      const ry = s.box ? 262 : s.sill - 62; g.fillStyle = 'rgba(255,255,255,.2)'; refl(g, (s.glass ? 0 : 0) + (s.box ? 214 : s.belt + (s.sill - s.belt) * .5), 20); g.fill();
      g.fillStyle = 'rgba(6,24,34,.24)'; refl(g, ry, 34); g.fill(); g.fillStyle = 'rgba(255,255,255,.24)'; refl(g, s.sill - 22, 9); g.fill();
    }
    if (s.clad) { g.fillStyle = gloss ? '#27343b' : '#4d5452'; g.fillRect(0, 308, W, 60); }
    else if (!s.box) { g.fillStyle = 'rgba(8,26,36,.3)'; g.fillRect(0, 334, W, 30); }
    /* 바퀴 집 */
    for (const x of s.wheels) { g.fillStyle = '#101a1f'; g.beginPath(); g.arc(x, 404 - s.r, s.r + 11, 0, 7); g.fill(); if (s.clad) { g.strokeStyle = gloss ? '#27343b' : '#4d5452'; g.lineWidth = 13; g.beginPath(); g.arc(x, 404 - s.r, s.r + 16, Math.PI, 0); g.stroke(); } }
    g.restore();
    /* 유리 */
    s.panes.forEach(p => { g.save(); g.fillStyle = gloss ? '#17384a' : '#5b6a6d'; g.fill(p); g.clip(p); if (gloss) { const q = g.createLinearGradient(0, s.belt, 0, 210); q.addColorStop(0, '#6fa9c4'); q.addColorStop(1, 'rgba(23,56,74,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 230); g.fillStyle = 'rgba(255,255,255,.42)'; for (const x of [120, 300, 440, 580]) { g.beginPath(); g.moveTo(x, 220); g.lineTo(x + 66, 70); g.lineTo(x + 92, 70); g.lineTo(x + 26, 220); g.fill(); g.beginPath(); g.moveTo(x + 38, 220); g.lineTo(x + 104, 70); g.lineTo(x + 112, 70); g.lineTo(x + 46, 220); g.fill(); } } g.restore(); g.strokeStyle = s.chrome ? (gloss ? '#e9eef0' : '#a3a8a4') : INK; g.lineWidth = 5; g.stroke(p); });
    /* 문선, 손잡이, 등 */
    g.save(); g.clip(s.body); g.strokeStyle = 'rgba(8,26,36,.55)'; g.lineWidth = 3;
    if (s.box) { g.beginPath(); for (const x of [147, 260, 373]) { g.moveTo(x, 56); g.lineTo(x, 218); } g.stroke(); g.beginPath(); g.moveTo(502, 60); g.lineTo(502, 354); g.moveTo(34, 298); g.lineTo(502, 298); g.moveTo(516, 210); g.lineTo(516, 330); g.lineTo(546, 330); g.moveTo(664, 210); g.lineTo(664, 280); g.stroke(); }
    else { g.beginPath(); s.seams.slice(kind === 'coupe' ? 1 : 0).forEach(x => { const y0 = s.glass.length && x < 520 ? s.belt + 8 : s.belt + 70; g.moveTo(x, Math.max(y0, 190)); g.lineTo(x, s.sill); }); g.moveTo(s.seams[0], s.sill); g.lineTo(s.seams[2], s.sill); g.stroke(); }
    g.restore();
    g.fillStyle = s.chrome ? (gloss ? '#f4f8f9' : '#aeb3af') : mix(dc, '#081a24', .45); s.handles.forEach(([x, y]) => { g.beginPath(); g.roundRect(x - 17, y - 4, 34, 9, 4); g.fill(); });
    if (s.chrome) { g.fillStyle = gloss ? '#f0f5f6' : '#a3a8a4'; g.fillRect(50, 280, 660, 6); g.beginPath(); g.roundRect(30, 314, 70, 18, 8); g.roundRect(664, 314, 66, 18, 8); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
    const lamp = (d, c) => { const p = P(d); g.fillStyle = c; g.fill(p); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(p); };
    lamp(s.lampF, gloss ? '#fff6d2' : '#b9b6a4'); lamp(s.lampR, gloss ? '#e9402c' : '#8f554b');
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke(s.body);
    if (s.box) { g.fillStyle = gloss ? INK : '#5d6663'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 62px "Wash Sign","Noto Sans KR",sans-serif'; g.fillText('새벽 배달', 260, 142); }
    if (s.stripe) { g.fillStyle = gloss ? INK : '#5d6663'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 30px "Wash Sign","Noto Sans KR",sans-serif'; g.fillText('어린이가 타고 있어요', 330, 288); }
    if (gloss) { g.save(); g.clip(s.body); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.translate(0, 8); g.stroke(s.body); g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(s.body); }
    { const [x, y] = s.mirror; g.fillStyle = s.chrome ? '#e9eef0' : dc; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 13, y - 14, 26, 22, 8); g.fill(); g.stroke(); }
    s.wheels.forEach(x => wheel(g, x, s.r, gloss)); g.restore();
  }
  return { W, H, S, INK, draw, mix };
})();
