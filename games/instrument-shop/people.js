'use strict';
/* 손님 얼굴. 200×200 칸, 바닥이 어깨 */
function drawPerson(g, p, mood = 'ok', blink) {
  const K = '#101a3c', el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, H = p.hairC, S = p.skin, path = (d, c, w) => { const q = new Path2D(d); if (w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(q); } else { g.fillStyle = c; g.fill(q); } };
  /* 뒷머리 */
  if (p.hair === 'bob') path('M50 88Q48 28 100 28T150 88L154 138Q128 146 122 128H78Q72 146 46 138Z', H);
  if (p.hair === 'long') path('M48 88Q46 26 100 26T152 88L160 176H40Z', H);
  if (p.hair === 'wave') path('M50 84Q44 28 100 28T150 84Q170 108 154 126Q168 146 146 158L54 158Q32 146 46 126Q30 108 50 84Z', H);
  if (p.hair === 'pony') { path('M138 52Q184 48 176 104Q174 132 156 142Q164 100 138 82Z', H); }
  if (p.hair === 'bun') el(100, 24, 25, 22, H); if (p.hair === 'jjok') { el(100, 126, 40, 14, H); g.fillStyle = '#e7b93c'; g.fillRect(44, 122, 112, 6); el(44, 125, 7, 7, '#e2492f'); }
  if (p.hair === 'braid') { path('M132 100Q156 130 146 178', H, 21); path('M140 146l18-6M142 166l18-6', 'rgba(255,255,255,.22)', 3); el(148, 184, 9, 9, '#e2492f'); }
  if (p.hair === 'perm') for (const [x, y] of [[52, 88], [54, 62], [72, 42], [100, 34], [128, 42], [146, 62], [148, 88]]) el(x, y, 23, 22, H);
  /* 몸 */
  path('M18 206Q20 152 66 146L84 138H116L134 146Q180 152 182 206Z', p.top); path('M84 124H116V146Q100 162 84 146Z', S); g.globalAlpha = 0.16; path('M84 132Q100 146 116 132V140Q100 152 84 140Z', '#5a1f12'); g.globalAlpha = 1;
  if (p.deco === 'apron') path('M66 146L74 206H126L134 146L122 143L118 172H82L78 143Z', '#fffaf0'); if (p.deco === 'tie') { path('M84 142L100 158L116 142L124 148L102 178L98 178L76 148Z', '#fff'); path('M94 158H106L110 206H90Z', '#e2492f'); }
  if (p.deco === 'hood') { path('M68 146Q100 186 132 146', 'rgba(16,26,60,.35)', 9); path('M88 164V186M112 164V186', '#fff', 4); } if (p.deco === 'ribbon') { path('M80 144L100 160L120 144L128 156L100 172L72 156Z', '#fff'); path('M100 166L82 156V178ZM100 166L118 156V178Z', '#e2492f'); }
  if (p.deco === 'jeogori') { path('M80 140L104 176M122 140L92 184', '#fff', 11); path('M100 176L84 206M102 176L112 206', '#c9365a', 7); } if (p.deco === 'vest') { path('M82 142L100 190L118 142L140 148L136 206H64L60 148Z', '#6f7f9e'); } if (p.deco === 'pearl') for (let i = -4; i <= 4; i++) el(100 + i * 7.4, 158 - i * i * 0.75, 4.4, 4.4, '#fff');
  /* 얼굴 */
  el(54, 90, 10, 13, S); el(146, 90, 10, 13, S); path('M54 80Q54 38 100 38T146 80Q146 134 100 136Q54 134 54 80Z', S);
  g.globalAlpha = 0.5; el(70, 106, 10, 6, '#f0806c'); el(130, 106, 10, 6, '#f0806c'); g.globalAlpha = 1;
  const eye = p.hair === 'grand' || p.hair === 'perm'; if (blink || mood === 'happy') path('M70 90Q78 80 86 90M114 90Q122 80 130 90', K, 4.6); else if (eye) path('M70 89Q78 86 86 90M114 90Q122 86 130 89', K, 4.6); else { el(78, 89, 5.2, 7, K); el(122, 89, 5.2, 7, K); el(80, 86, 1.8, 2.2, '#fff'); el(124, 86, 1.8, 2.2, '#fff'); }
  if (mood === 'sad') path('M66 76L86 70M134 76L114 70', H === '#eceef0' ? '#aab' : H, 5); else if (mood === 'ouch') path('M68 68L86 76M132 68L114 76', H === '#eceef0' ? '#aab' : H, 5); else path('M67 72Q77 66 87 71M113 71Q123 66 133 72', H === '#eceef0' ? '#aab' : H, 5);
  path('M98 97Q102 103 97 105', 'rgba(120,50,25,.55)', 3);
  if (mood === 'happy') { path('M82 112H118Q116 130 100 130T82 112Z', '#8a2318'); path('M86 113H114V118H86Z', '#fff'); } else if (mood === 'sad') path('M88 122Q100 112 112 122', '#8a2318', 4.6); else if (mood === 'ouch') { el(100, 119, 8, 9, '#8a2318'); } else path('M89 115Q100 122 111 115', '#8a2318', 4.6);
  /* 앞머리 */
  const cap = { crop: 'M52 78Q48 32 100 30T148 78Q142 56 126 54Q100 60 74 54Q58 56 52 78Z', part: 'M52 82Q44 30 104 28Q156 32 148 82Q142 60 128 56Q92 60 76 44Q74 60 52 82Z', bun: 'M52 84Q46 30 100 30T148 84Q146 62 118 48Q84 66 52 84Z', bob: 'M52 86Q46 30 100 30T148 86L146 72H54Z', pony: 'M52 86Q46 30 100 30T148 86Q140 58 108 50Q74 54 52 86Z', braid: 'M52 84Q46 30 100 30T148 84Q136 52 100 46Q64 52 52 84Z', jjok: 'M52 84Q46 28 100 28T148 84Q138 50 100 42Q62 50 52 84Z', wave: 'M50 90Q42 30 100 28T150 90Q146 66 122 56Q88 72 78 54Q70 74 50 90Z', long: 'M50 92Q44 28 100 28T150 92Q148 60 104 44Q56 60 50 92Z', grand: 'M52 84Q46 60 58 52Q60 66 54 84ZM148 84Q154 60 142 52Q140 66 146 84Z', perm: 'M54 76Q50 44 100 40T146 76Q132 56 116 62Q100 50 84 62Q68 54 54 76Z' }[p.hair]; path(cap, H);
  if (p.hair === 'grand') path('M84 111Q100 102 116 111Q100 114 84 111Z', '#eceef0'); if (p.deco === 'pin') { g.fillStyle = '#ffd34d'; g.fillRect(118, 52, 22, 7); } if (p.deco === 'beanie') { path('M48 70Q46 16 100 16T152 70Z', '#ffd34d'); path('M46 58H154V74H46Z', '#e2a51e'); }
  if (mood === 'ouch') { path('M34 70L22 64M32 86H18M166 70L178 64M168 86H182', '#e2492f', 4); }
}
