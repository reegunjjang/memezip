'use strict';
/* 1080×1350 'PC방 알바 명세서' PNG */
const Slip = (() => {
  const W = 1080, H = 1350, INK = '#1b212c', won = n => n.toLocaleString('ko-KR') + '원';
  const LABEL = { base: '기본급', tips: '손님 팁', star: '별점 수당', combo: '최고 콤보 수당', broken: '키보드 변상·순찰 벌금', waste: '태우고 쏟은 음식값' };
  const img = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  function star(c, x, y, r, on) {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fillStyle = on ? '#ffd23f' : '#d8d2c0'; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
  }
  function box(c, x, y, w, h, f, hi, lo) {
    c.fillStyle = INK; c.fillRect(x, y, w, h); c.fillStyle = f; c.fillRect(x + 4, y + 4, w - 8, h - 8);
    if (hi) { c.fillStyle = hi; c.fillRect(x + 4, y + 4, w - 8, 5); c.fillRect(x + 4, y + 4, 5, h - 8); c.fillStyle = lo; c.fillRect(x + 4, y + h - 9, w - 8, 5); c.fillRect(x + w - 9, y + 4, 5, h - 8); }
  }
  async function draw(d) {
    await Promise.all(['700 40px Pixel', '500 30px UI', '700 30px UI'].map(f => document.fonts.load(f, '명세서 0원').catch(() => {})));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const T = (s, x, y, size, o = {}) => {
      let z = size; const set = () => { c.font = `${o.w || 700} ${z}px ${o.ui ? 'UI' : 'Pixel'}, "Noto Sans KR", sans-serif`; }; set();
      while (o.max && z > 14 && c.measureText(s).width > o.max) { z -= 1; set(); }
      c.textAlign = o.a || 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = o.c || INK; c.fillText(s, x, y); return c.measureText(s).width;
    };
    c.fillStyle = '#17323a'; c.fillRect(0, 0, W, H); c.fillStyle = '#1d424b'; for (let x = 0; x < W; x += 90) c.fillRect(x, 0, 45, H);
    c.fillStyle = '#0c1f25'; c.fillRect(56, 56, 1000, 1270); box(c, 36, 36, 1000, 1270, '#ddd7c7', '#faf6ea', '#9b9482');
    c.fillStyle = '#1c5560'; c.fillRect(50, 50, 972, 58); T('알바명세서_최종_진짜최종', 72, 90, 28, { c: '#fff' }); box(c, 964, 57, 50, 44, '#ddd7c7', '#faf6ea', '#9b9482'); T('×', 989, 92, 34, { a: 'center' });
    c.fillStyle = '#fffdf4'; c.fillRect(66, 124, 940, 1166); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(66, 124, 940, 1166);

    T('PC방 알바 명세서', 100, 214, 72, { max: 640 }); for (let i = 0; i < 3; i++) if (!d.endless) star(c, 800 + i * 76, 188, 34, i < d.stars);
    if (d.endless) T('무한 야근', 972, 208, 36, { a: 'right', c: '#d8392b' });
    c.fillStyle = INK; c.fillRect(100, 240, 872, 5);
    T(d.title, 100, 286, 30, { ui: 1, max: 560 }); T(d.date, 972, 286, 28, { ui: 1, w: 500, a: 'right' });

    /* 유형 */
    box(c, 100, 312, 872, 284, '#24343d'); c.save(); c.beginPath(); c.rect(104, 316, 864, 276); c.clip(); c.fillStyle = '#2e424c'; c.fillRect(104, 316, 864, 168);
    const [me, guest] = await Promise.all([img(Art.portrait('alba', d.fired ? 'mad' : 'happy', { box: '-50 -4 100 120', size: 'width="500" height="600"' })), img(Art.portrait(d.guest || 'vet', 'rage', { box: '-52 -4 104 120', size: 'width="520" height="600"' }))]);
    c.drawImage(guest, 292, 338, 226, 261); c.drawImage(me, 96, 306, 254, 305); c.fillStyle = '#8a6446'; c.fillRect(104, 570, 420, 26); c.fillStyle = INK; c.fillRect(104, 566, 420, 5); c.fillStyle = '#1a272e'; c.fillRect(520, 316, 448, 276); c.fillStyle = INK; c.fillRect(516, 316, 4, 276); c.restore();
    T('오늘의 알바 유형', 540, 368, 28, { ui: 1, c: '#9fe0d3' });
    const words = d.kind[0].split(' '), rows = []; let cur = ''; c.font = '700 54px Pixel'; for (const w of words) { const n = cur ? cur + ' ' + w : w; if (cur && c.measureText(n).width > 400) { rows.push(cur); cur = w; } else cur = n; } rows.push(cur);
    rows.forEach((r, i) => T(r, 540, 432 + i * 60, 54, { c: '#ffd23f', max: 410 }));
    const ds = d.kind[1].split(' '); let l = '', y = 432 + rows.length * 60 - 8; c.font = '500 27px UI'; for (const w of ds) { const n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > 405) { T(l, 540, y, 27, { ui: 1, w: 500, c: '#fff' }); y += 36; l = w; c.font = '500 27px UI'; } else l = n; } T(l, 540, y, 27, { ui: 1, w: 500, c: '#fff' });

    /* 내역 */
    y = 648; T('매출', 100, y, 32, { ui: 1 }); T(won(d.money), 972, y, 36, { a: 'right' }); y += 18; c.fillStyle = INK; c.fillRect(100, y, 872, 3); y += 44;
    for (const k in LABEL) { const v = d.lines[k], bad = v < 0; T(LABEL[k], 100, y, 30, { ui: 1, w: 500 }); T((bad ? '−' : '') + won(Math.abs(v)), 972, y, 32, { a: 'right', c: bad ? '#c4271c' : INK }); y += 46; }
    c.setLineDash([14, 10]); c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.moveTo(100, y - 16); c.lineTo(972, y - 16); c.stroke(); c.setLineDash([]);
    T('실수령액', 100, y + 68, 44); const w = T(won(d.wage), 972, y + 80, 92, { a: 'right', c: '#d8392b', max: 600 }); c.fillStyle = '#d8392b'; c.fillRect(972 - w, y + 95, w, 6);
    const s = d.stat, cells = [['조리', s.cook], ['충전', s.charge], ['청소', s.clean], ['진정', s.calm]]; y += 126;
    cells.forEach(([k, v], i) => { const x = 100 + i * 156; box(c, x, y, 146, 92, '#efe8d5'); T(k, x + 73, y + 36, 24, { ui: 1, a: 'center' }); T(v + '번', x + 73, y + 74, 32, { a: 'center' }); });

    /* 도장 */
    c.save(); c.translate(880, y + 44); c.rotate(-.2); c.strokeStyle = c.fillStyle = '#d8392b'; c.globalAlpha = .88; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 78, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 67, 0, 7); c.stroke();
    T(d.fired ? '내일부터' : '수고했다', 0, -2, 30, { a: 'center', c: '#d8392b' }); T(d.fired ? '쉬어라' : '사장', 0, 36, 28, { a: 'center', c: '#d8392b' }); c.restore();
    T('너도 30분만 버텨 봐', 100, 1264, 28, { ui: 1 }); T('memezip.me', 972, 1264, 28, { a: 'right', c: '#1c7a70' });
    return cv;
  }
  const blob = d => draw(d).then(c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png')));
  return { draw, blob, LABEL, won };
})();
