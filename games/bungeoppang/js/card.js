'use strict';
/* 붕어빵 포장마차 일일 정산표: 1080x1350 캔버스 한 장을 화면과 PNG에 함께 씁니다. */
(function () {
  const BP = window.BP, A = BP.art, INK = A.INK, RED = '#c8281c', SUB = '#7a5a45';
  BP.fonts = () => Promise.all(['40px BPDisplay', '40px BPPen'].map(f => document.fonts.load(f, '붕어빵 정산표 0123').catch(() => {})));
  BP.taste = function (r, c) { const n = r + c; if (!n) return ['아직 한 마리도 못 팔았습니다', .5]; const q = r / n; return [q >= .65 ? '여기는 팥붕파 본점입니다' : q <= .35 ? '여기는 슈붕파 본점입니다' : '팥과 슈크림, 탕평에 성공했습니다', q]; };
  BP.drawCard = function (cv, sv, day) {
    const g = cv.getContext('2d'), W = 1080, H = 1350, X = 96, R = W - 96, T = (s, x, y, z, c, al, o) => A.text(g, s, x, y, z, c || INK, al || 'left', o), P = { f: A.P }; g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#26395c'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = .5; g.beginPath(); g.arc((i * 397) % W, (i * 613) % H, 3 + i % 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    A.box(g, 48, 92, W - 96, H - 132, 10, '#fffaea', 6); g.fillStyle = '#efe3c6'; for (let y = 330; y < H - 60; y += 60) g.fillRect(54, y, W - 108, 2); g.fillStyle = '#f0b8a8'; g.fillRect(78, 98, 3, H - 144);
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 120, 0); g.lineTo(i * 120, 96); g.quadraticCurveTo(i * 120 + 60, 146, i * 120 + 120, 96); g.lineTo(i * 120 + 120, 0); g.closePath(); g.fillStyle = i % 2 ? '#fff3d6' : '#f0642d'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
    T('붕어빵 포장마차', W / 2, 186, 42, SUB, 'center'); T('일일 정산표', W / 2, 252, 82, INK, 'center');
    const d = new Date(); T((sv.name || '이름 없는 사장님') + (sv.name ? ' 사장님' : ''), X, 322, 50, INK, 'left', { ...P, max: 520 }); T(d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.', R, 322, 50, INK, 'right', P);
    /* 총 매출 */
    T('총 매출', X, 398, 38, SUB); T(BP.won(sv.total), R, 420, 118, RED, 'right', { max: 660 }); g.fillStyle = INK; g.fillRect(X, 484, R - X, 5);
    const top = sv.stars.reduce((m, s, i) => s ? i : m, -1), st = sv.stars.reduce((a, b) => a + b, 0), rows = [['최고 돌파', top < 0 ? '아직 영업 준비 중' : (top + 1) + '단계 ' + BP.STAGES[top].n], [day ? '오늘 매출 (' + (day.i + 1) + '단계)' : '하루 최고 매출', BP.won(day ? day.sales : Math.max(0, ...sv.best))], ['판 붕어빵 / 태운 붕어빵', (sv.r + sv.c).toLocaleString('ko-KR') + '마리 / ' + sv.burnt.toLocaleString('ko-KR') + '마리']];
    rows.forEach((q, i) => { const y = 530 + i * 64; T(q[0], X, y, 36, SUB, 'left', { max: 420 }); T(q[1], R, y, 58, INK, 'right', { ...P, max: 500 }); });
    /* 별 달력 */
    BP.STAGES.forEach((s, i) => { const w = (R - X) / 10, x = X + i * w; A.box(g, x + 4, 720, w - 8, 78, 8, sv.stars[i] ? '#ffe9a8' : '#efe6d2', 3); T('12/' + s.d, x + w / 2, 742, 24, sv.stars[i] ? INK : '#8d7c69', 'center'); for (let k = 0; k < 3; k++) A.star(g, x + w / 2 + (k - 1) * 22, 775, 10, k < sv.stars[i] ? '#f0642d' : '#d9ccb2'); });
    /* 팥 대 슈크림: 붕어빵 열 마리 */
    const [msg, q] = BP.taste(sv.r, sv.c), nr = Math.round(q * 10), pr = Math.round(q * 100), any = sv.r + sv.c > 0; T('팥 ' + (any ? pr : 0) + '%', X, 856, 48, '#8a1f26'); T('슈크림 ' + (any ? 100 - pr : 0) + '%', R, 856, 48, '#9a6a00', 'right');
    for (let i = 0; i < 10; i++) A.fish(g, X + 44 + i * (R - X - 88) / 9, 926, 84, any ? .54 : .05, { k: any ? (i < nr ? 'r' : 'c') : null }); T(msg, W / 2, 996, 50, INK, 'center', P);
    /* 등급 */
    const [gr, note] = BP.grade(sv); A.box(g, X, 1036, R - X, 196, 18, '#ffd426', 6); T('사장님 등급', X + 34, 1076, 32, '#6b4a00'); T(gr, X + 34, 1136, 82, INK, 'left', { max: 600 }); T(note, X + 34, 1200, 42, '#5a3a00', 'left', { ...P, max: 640 });
    g.save(); g.translate(R - 108, 1130); g.rotate(-.16); g.globalAlpha = .9; g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.stroke(); T(any ? '완판' : '준비', 0, -18, 54, RED, 'center'); T('별 ' + st + '/30', 0, 32, 32, RED, 'center'); g.restore();
    const host = /^(localhost|\[?::1|[\d.]*)$/.test(location.hostname) ? '' : location.host; T('겨울 붕어빵 포장마차', X, 1272, 32, SUB); if (host) T(host, R, 1272, 30, SUB, 'right', { max: 420 });
    cv.setAttribute('aria-label', '붕어빵 포장마차 일일 정산표. 총 매출 ' + BP.won(sv.total) + ', ' + rows.map(r => r.join(' ')).join(', ') + ', 팥 ' + (any ? pr : 0) + '%, 사장님 등급 ' + gr);
  };
})();
