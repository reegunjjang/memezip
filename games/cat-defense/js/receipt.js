/* 영수증 스타일 결과 카드 (폭 1080px, 높이는 항목 수에 맞춰 늘어난다) */
(function () {
  'use strict';
  const A = window.Art, MONO = 'ReceiptMono, "Nanum Gothic Coding", "Noto Sans Mono CJK KR", monospace';
  const PAPER = '#fffcf0', RED = '#d6202c';
  function draw(r) {
    const t = I18N.t, groups = [];
    r.broken.forEach((id) => { const g = groups.find((x) => x.id === id); if (g) g.n++; else groups.push({ id, n: 1 }); });
    groups.sort((a, b) => I18N.price(b.id) * b.n - I18N.price(a.id) * a.n);
    const shown = groups.length > 7 ? groups.slice(0, 6) : groups, rest = groups.slice(shown.length);
    const rows = Math.max(1, shown.length + (rest.length ? 1 : 0));
    const W = 1080, top = r.acc ? 372 : 332, H = top + 1288 + rows * 58, L = 76, R = W - 76, inL = L + 56, inR = R - 56;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#23808a'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f7580'; for (let x = 0; x < W; x += 144) c.fillRect(x, 0, 72, H);
    const cat = A.newCat(r.cat, r.acc); A.setFace(cat, r.grade === 'S' || r.grade === 'A' ? 'sulk' : 'smug'); cat.lookY = .5;
    c.save(); c.translate(W / 2, top + 116); c.scale(1.12, 1.12); A.drawCatHead(c, cat, 0); c.restore();
    // 종이
    c.beginPath(); c.moveTo(L, top); c.lineTo(R, top); c.lineTo(R, H - 84); const n = 28, w = (R - L) / n; for (let i = 0; i < n; i++) { c.lineTo(R - (i + .5) * w, H - 58); c.lineTo(R - (i + 1) * w, H - 84); } c.closePath();
    c.save(); c.translate(12, 14); c.fillStyle = 'rgba(20,45,50,.38)'; c.fill(); c.restore(); A.fs(c, PAPER, 6);
    const skin = A.SKINS[r.cat]; for (const s of [-1, 1]) { const x = W / 2 + s * 196; A.ell(c, x, top + 4, 54, 42); A.fs(c, skin.paw[s < 0 ? 0 : 1], 7); A.line(c, [x - 15, top + 20, x - 15, top + 38], A.INK, 6); A.line(c, [x + 15, top + 20, x + 15, top + 38], A.INK, 6); }
    let y = top + 104;
    const txt = (s, x, yy, size, o) => { o = o || {}; c.font = (o.bold ? 'bold ' : '') + size + 'px ' + (o.font || MONO); c.fillStyle = o.color || A.INK; c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic'; if (o.max) { let k = size; while (c.measureText(s).width > o.max && k > 16) { k -= 1; c.font = (o.bold ? 'bold ' : '') + k + 'px ' + (o.font || MONO); } } c.fillText(s, x, yy); };
    const dash = (yy) => { c.save(); c.setLineDash([14, 10]); c.lineCap = 'butt'; c.strokeStyle = A.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(inL, yy); c.lineTo(inR, yy); c.stroke(); c.restore(); };
    const row = (a, b, yy, size, o) => { o = o || {}; txt(b, inR, yy, o.size2 || size, Object.assign({}, o, { align: 'right' })); c.font = 'bold ' + (o.size2 || size) + 'px ' + (o.font || MONO); const bw = c.measureText(b).width; txt(a, inL, yy, size, Object.assign({}, o, { color: o.colorA, max: inR - inL - bw - 24 })); };
    txt(t('docTitle'), W / 2, y, 60, { font: A.DISPLAY, align: 'center', max: inR - inL }); y += 56;
    txt(t('rcTitle'), W / 2, y, 36, { bold: 1, align: 'center' }); y += 54;
    const d = r.date, p2 = (v) => String(v).padStart(2, '0');
    row(d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()), t('rcStaff', { cat: t('cats')[r.cat] }), y, 30); y += 26;
    c.fillStyle = A.INK; c.fillRect(inL, y, inR - inL, 74); c.save(); c.fillStyle = PAPER; const sv = r.best ? t('rcStageVal', { n: r.best }) : t('rcStageNone'); // 최고 돌파 스테이지 띠
    txt(sv, inR - 22, y + 51, 42, { font: A.DISPLAY, align: 'right', color: '#ffd23e' }); const sw = c.measureText(sv).width; txt(t('rcStage'), inL + 22, y + 49, 32, { bold: 1, color: PAPER, max: inR - inL - sw - 70 }); c.restore(); y += 130;
    shown.forEach((g) => { row(t('items')[g.id] + (g.n > 1 ? ' x' + g.n : ''), I18N.money(I18N.price(g.id) * g.n), y, 36, { bold: 1 }); y += 58; });
    if (!shown.length) { row(t('rcNone'), I18N.money(0), y, 36, { bold: 1 }); y += 58; }
    if (rest.length) { row(t('rcMore', { n: rest.reduce((a, g) => a + g.n, 0) }), I18N.money(rest.reduce((a, g) => a + I18N.price(g.id) * g.n, 0)), y, 36, { bold: 1 }); y += 58; }
    y -= 22; dash(y); y += 78;
    row(t('rcTotal'), I18N.money(I18N.sum(r.broken)), y, 44, { font: A.DISPLAY, size2: 76, color: RED, colorA: A.INK }); y += 38; dash(y); y += 54;
    row(t('rcDef'), t('rcCount', { n: r.defended }), y, 36, { bold: 1 }); y += 50;
    row(t('rcSaved'), I18N.money(I18N.sum(r.saved)), y, 32); y += 46; row(t(r.mode === 'stage' ? 'rcTries' : 'rcCombo'), r.mode === 'stage' ? t('rcTimes', { n: r.tries }) : String(r.maxCombo), y, 32); y += 46; row(t('rcWhiff'), t('rcTimes', { n: r.whiffs }), y, 32); y += 32; dash(y);
    // 등급 도장
    const g = t('grades')[r.grade], sy = y + 128;
    c.save(); c.translate(inL + 104, sy); c.rotate(-.13); c.strokeStyle = RED; c.lineWidth = 9; A.ell(c, 0, 0, 98, 98); c.stroke(); c.lineWidth = 3; A.ell(c, 0, 0, 83, 83); c.stroke();
    c.fillStyle = RED; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = (I18N.lang === 'ko' ? 74 : 40) + 'px ' + A.DISPLAY; c.fillText(t('grade', { g: r.grade }), 0, 5); c.restore();
    txt(g[0], inL + 236, sy - 2, 56, { font: A.DISPLAY, max: inR - inL - 240 }); txt(g[1], inL + 236, sy + 48, 30, { max: inR - inL - 240 });
    if (r.newBest) txt('★ ' + t('newBest'), inL + 236, sy - 64, 32, { bold: 1, color: RED });
    y = sy + 124; dash(y); y += 48;
    txt(t('rcPay'), W / 2, y, 28, { align: 'center' }); y += 38; txt(t('rcRefund'), W / 2, y, 28, { align: 'center' }); y += 34;
    let bx = W / 2 - 230, seed = r.defended * 97 + r.broken.length * 31 + 7; c.fillStyle = A.INK; while (bx < W / 2 + 226) { seed = (seed * 1103515245 + 12345) % 2147483648; const bw = 3 + seed % 4 * 2; c.fillRect(bx, y, bw, 58); bx += bw + 4 + (seed >> 8) % 3 * 2; }
    y += 88; txt(t('rcNote'), W / 2, y, 22, { align: 'center', color: '#6d5a55' });
    return cv;
  }
  window.Receipt = { draw };
})();
