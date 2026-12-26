/* 1080x1350 탕후루 장인 인증서 */
'use strict';
function rankOf(st) { let r = RANKS[0]; RANKS.forEach(x => { if (st >= x[0]) r = x; }); return r[1]; }
function styleOf(s) {
  const n = s.sold || 0, bad = [['lumpy', '동네 치과 홍보대사'], ['runny', '설탕 워터파크 대표'], ['burnt', '숯불 디저트 개척자'], ['left', '손님 방생 전문가']].map(b => [s[b[0]] || 0, b[1]]).sort((a, b) => b[0] - a[0]);
  if (n < 5) return '아직 설탕도 안 묻은 신인'; if (s.perfect / n >= 0.75) return '깨무는 소리로 먹고사는 사람'; if (bad[0][0] / (n + (s.left || 0)) >= 0.18) return bad[0][1]; if (s.perfect / n >= 0.5) return '바삭과 끈적 사이의 줄타기꾼'; return '맛은 있는데 설명이 필요한 타입';
}
function drawCard(s, name) {
  const v = document.createElement('canvas'); v.width = 1080; v.height = 1350; const c = v.getContext('2d'); c.__d = 1; const stars = s.stars.reduce((a, b) => a + b, 0), rank = rankOf(stars), T = (txt, x, y, px, col, al, f) => { c.font = px + 'px ' + (f || FD); c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'alphabetic'; c.fillText(txt, x, y); };
  const fitT = (txt, x, y, px, max, col) => { c.font = px + 'px ' + FD; const m = c.measureText(txt).width; T(txt, x, y, m > max ? px * max / m : px, col); };
  tiles(c, 0, 0, 1080, 1350, 90); c.save(); c.shadowColor = 'rgba(80,20,20,.35)'; c.shadowBlur = 34; c.shadowOffsetY = 12; rr(c, 56, 56, 968, 1238, 26); c.fillStyle = '#fffaf0'; c.fill(); c.restore();
  rr(c, 82, 82, 916, 1186, 14); c.lineWidth = 9; c.strokeStyle = '#d3213d'; c.stroke(); rr(c, 98, 98, 884, 1154, 8); c.lineWidth = 2.5; c.strokeStyle = '#d3213d'; c.stroke();
  T('탕후루 장인 인증서', 540, 208, 76, '#4a0d1c'); T('한국형 탕후루 장인 · 설탕 코팅 과정', 540, 258, 28, '#8b5a50', 'center', FB);
  skewer(c, 540, 392, 72, [0, 1, 2, 3, 5], 'glass', { rot: -0.06 });
  const who = (name || '').trim() || '이름 없는 사장님'; fitT(who, 540, 582, 66, 760, '#4a0d1c'); c.fillStyle = '#e8cfa6'; c.fillRect(250, 604, 580, 4);
  fitT(rank, 540, 734, 118, 800, '#d3213d'); fitT('유형: ' + styleOf(s), 540, 800, 38, 800, '#4a0d1c');
  const pct = s.sold ? Math.round(s.perfect / s.sold * 100) : 0, rows = [['모은 별', stars + ' / 30'], ['판매한 꼬치', (s.sold || 0).toLocaleString('ko-KR') + '개'], ['바삭 성공률', pct + '%'], ['최고 연속 바삭', (s.combo || 0) + '연속'], ['손님 이 깨뜨림', (s.lumpy || 0) + '회'], ['무한 영업 최고', s.endBest ? s.endBest.toLocaleString('ko-KR') + '원' : '아직 없음']];
  rows.forEach((r, i) => { const x = i % 2 ? 556 : 150, y = 838 + Math.floor(i / 2) * 102; rr(c, x, y, 374, 92, 16); c.fillStyle = '#f8ead0'; c.fill(); T(r[0], x + 22, y + 34, 24, '#8b5a50', 'left', FB); T(r[1], x + 22, y + 76, 38, '#4a0d1c', 'left'); });
  const d = new Date(), ds = d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; T(ds, 150, 1222, 28, '#8b5a50', 'left', FB);
  c.save(); c.translate(856, 1188); c.scale(0.76, 0.76); c.rotate(-0.12); c.globalAlpha = 0.9; rr(c, -84, -66, 168, 132, 16); c.lineWidth = 8; c.strokeStyle = '#d3213d'; c.fillStyle = 'rgba(255,250,240,.7)'; c.fill(); c.stroke(); T('바삭', 0, -2, 58, '#d3213d'); T('인증', 0, 50, 46, '#d3213d'); c.restore();
  return v;
}
