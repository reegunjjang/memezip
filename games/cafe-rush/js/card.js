'use strict';
/* 바리스타 생존 증명서 1080×1350 PNG */
const Card = (() => {
  const W = 1080, H = 1350, INK = '#2b1712', BLUE = '#1e4fd6', RED = '#e23a22';
  const load = svg => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const people = ids => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="330" viewBox="0 0 480 165"><rect width="480" height="165" fill="#d9ebf2"/><circle cx="110" cy="46" r="34" fill="#ffe6a3"/><path d="M20 165V74h60v91zM150 165V48h54v117zM268 165V66h70v99zM400 165V40h58v125z" fill="#bcd6e1"/>${ids.map((id, i) => `<g transform="translate(${240 + (i - (ids.length - 1) / 2) * 104 - 66} 24) scale(1.1)">${Art.person(id, 'alive')}</g>`).join('')}</svg>`;
  function title(stars) { return TITLES.filter(t => stars >= t[0]).pop()[1]; }

  async function draw(cv, s) {
    cv.width = W; cv.height = H; const x = cv.getContext('2d');
    await Promise.all(['88px Bagel', '600 40px CafeUI', '800 40px CafeUI'].map(f => document.fonts.load(f, '바리스타 생존 증명서 0123')));
    const pic = await load(people(s.faces));
    const text = (t, px, py, font, col = INK, al = 'center', max) => { x.font = font; x.fillStyle = col; x.textAlign = al; if (max) { let n = parseInt(font.match(/(\d+)px/)[1]); while (x.measureText(t).width > max && n > 18) { n -= 2; x.font = font.replace(/\d+px/, n + 'px'); } } x.fillText(t, px, py); };
    x.fillStyle = BLUE; x.fillRect(0, 0, W, H); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(34, 34, W - 68, H - 68, 10); x.fill();
    /* 위조 방지 물결 테두리 */
    x.lineWidth = 2; x.strokeStyle = BLUE; for (let k = 0; k < 4; k++) { x.beginPath(); const m = 62; const wave = (ax, ay, bx, by, first) => { const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, turns = Math.round(L / 46); for (let i = 0; i <= L; i += 3) { const o = Math.sin(i / L * turns * Math.PI * 2 + k * Math.PI / 4) * 11, px = ax + (bx - ax) * i / L + nx * o, py = ay + (by - ay) * i / L + ny * o; i || !first ? x.lineTo(px, py) : x.moveTo(px, py); } }; wave(m, m, W - m, m, 1); wave(W - m, m, W - m, H - m); wave(W - m, H - m, m, H - m); wave(m, H - m, m, m); x.closePath(); x.stroke(); }
    x.fillStyle = BLUE; [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 17, 0, 7); x.fill(); });
    /* 컵 자국 */
    x.save(); x.globalAlpha = .13; x.strokeStyle = '#7a3d1c'; x.lineWidth = 15; x.beginPath(); x.arc(884, 252, 108, .5, 6.1); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(884, 252, 94, 2, 5.4); x.stroke(); x.restore();
    text(`제 ${s.no}호`, 112, 136, '600 26px CafeUI', INK, 'left'); text('바리스타', 540, 226, '84px Bagel', INK); text('생존 증명서', 540, 332, '104px Bagel', BLUE);
    x.save(); x.beginPath(); x.roundRect(100, 372, 880, 302, 8); x.clip(); x.drawImage(pic, 100, 372, 880, 302.5); x.restore();
    const row = (k, v, y, col = INK) => { text(k, 120, y, '600 32px CafeUI', '#7b655c', 'left'); text(v, 320, y, '800 42px CafeUI', col, 'left', 640); };
    row('성명', s.nick, 746); row('칭호', title(s.stars), 810, RED); row('근무지', '출근길 사거리 K-카페', 874);
    const cell = (k, v, i) => { const cx = 100 + i * 220, cw = 220; x.fillStyle = i % 2 ? '#e6eef9' : '#dbe7f8'; x.fillRect(cx, 912, cw, 128); text(k, cx + cw / 2, 954, '600 25px CafeUI', '#4a5a72'); text(v, cx + cw / 2, 1012, '46px Bagel', INK, 'center', cw - 24); };
    [['살려낸 직장인', s.served + '명'], ['말아 낸 아아', s.aa + '잔'], ['캠페인 별', s.stars + '/30'], ['무한 러시', s.rush ? s.rush + '명' : '미도전']].forEach((c, i) => cell(c[0], c[1], i));
    text('위 사람은 출근길 손님이 몰아치는 가운데 얼음을 푸고,', 120, 1102, '600 32px CafeUI', INK, 'left', 690); text(`샷 ${s.shot}번을 내리고도 앞치마를 벗어 던지지 않고`, 120, 1150, '600 32px CafeUI', INK, 'left', 690); text('끝까지 살아남았음을 증명합니다.', 120, 1198, '600 32px CafeUI', INK, 'left');
    text(s.date, 120, 1266, '600 28px CafeUI', INK, 'left'); text('밈집 · 아아 폭주', 540, 1266, '800 28px CafeUI', BLUE);
    x.save(); x.translate(896, 1172); x.rotate(-.2); x.globalAlpha = .88; x.strokeStyle = RED; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke(); text('생존', 0, 20, '56px Bagel', RED); x.restore();
    return cv;
  }
  const blob = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));
  async function save(cv) { const b = await blob(cv), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '바리스타-생존-증명서.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return b.size; }
  async function share(cv) { const f = new File([await blob(cv)], 'barista-certificate.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: '바리스타 생존 증명서' }); } catch (e) { if (e.name !== 'AbortError') return save(cv); } } else return save(cv); }
  return { draw, save, share, title };
})();
