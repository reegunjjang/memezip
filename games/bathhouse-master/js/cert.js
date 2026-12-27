'use strict';
const GRADES = [[30, '특급', '목욕탕 명장'], [20, '1급', '동네 명물 사장'], [10, '2급', '단골 부자 사장'], [1, '3급', '견습 사장']];
const gradeOf = n => GRADES.find(g => n >= g[0]);
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
function starPath(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
/* 1080x1350 자격증 */
function drawCert(cv, d) {
  cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'); g.lineJoin = g.lineCap = 'round'; const W = 1080, H = 1350;
  tiles(g, 0, 0, W, H, 45, C.cobalt, 'rgba(255,255,255,.3)', 2.5); for (let i = 0; i < 24; i++) for (let j = 0; j < 30; j++) if ((i + j) % 2 === 0 && (i < 1 || i > 22 || j < 1 || j > 28)) { g.fillStyle = '#fbfdf8'; g.fillRect(i * 45 + 2, j * 45 + 2, 41, 41); }
  rr(g, 62, 62, W - 124, H - 124, 18); paint(g, '#fdfcf4', C.ink, 6); rr(g, 78, 78, W - 156, H - 156, 10); g.strokeStyle = C.red; g.lineWidth = 3; g.stroke();
  mural(g, 96, 96, W - 192, 300, 20); g.strokeStyle = C.ink; g.lineWidth = 5; g.strokeRect(96, 96, W - 192, 300);
  /* 탕에 몸을 담근 사장님 */
  const px = 300; rr(g, px - 170, 330, 340, 128, 26); paint(g, C.cobalt, C.ink, 5); rr(g, px - 152, 344, 304, 70, 18); paint(g, '#93d9d0', C.ink, 4); person(g, { x: px, y: 408, s: 3, look: d.grade[0] === 30 ? 'elder' : 'sheep', tone: 0, cloth: 0, pose: 'bath', face: 'happy', t: 0.4 }); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(px - 160 + i * 19, 420); g.lineTo(px - 160 + i * 19, 454); g.stroke(); }
  icon(g, 'milk', 540, 402, 120); icon(g, 'egg', 646, 414, 104); icon(g, 'sik', 752, 402, 120);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = C.ink; g.font = `112px ${SIGN}`; g.fillText('목욕탕 명장 자격증', W / 2, 582);
  g.font = `800 34px ${BODY}`; g.fillStyle = C.red; g.fillText(`${d.grade[1]}  ${d.grade[2]}`, W / 2, 650);
  g.fillStyle = C.ink; g.textAlign = 'center'; let fs = 84; do { g.font = `${fs}px "Bath Name",${SIGN}`; fs -= 4; } while (g.measureText(d.nick).width > 640 && fs > 30); g.fillText(d.nick, W / 2, 756); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(230, 776); g.lineTo(850, 776); g.stroke();
  const rows = [['성공한 영업', `${d.cleared} / 10단계`], ['모은 별', `${d.stars} / 30개`], ['누적 매출', won(d.total)], ['모신 손님', `${d.served.toLocaleString('ko-KR')}명`], ['무한 영업 최고', d.endless ? won(d.endless) : '도전 전']];
  rows.forEach((r, i) => { const y = 836 + i * 54; g.font = `500 32px ${BODY}`; g.textAlign = 'left'; g.fillStyle = '#4b6072'; g.fillText(r[0], 190, y); g.textAlign = 'right'; g.font = `800 34px ${BODY}`; g.fillStyle = C.ink; g.fillText(r[1], 890, y); g.strokeStyle = 'rgba(22,50,74,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(190, y + 15); g.lineTo(890, y + 15); g.stroke(); });
  for (let i = 0; i < 10; i++) { const s = d.each[i] || 0, x = 190 + i * 51.5 + 18, y = 1128; starPath(g, x, y, 19); paint(g, s >= 3 ? C.banana : s ? '#fbeeb8' : '#fff', C.ink, 2.6); g.fillStyle = s ? C.ink : '#8b99a5'; g.font = `800 15px ${BODY}`; g.textAlign = 'center'; g.fillText(i + 1, x, y + 42); }
  g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `500 28px ${BODY}`; g.fillText('물 온도와 매점과 동네 민심을 지켰기에', 190, 1212); g.fillText('이 자격증을 드립니다.', 190, 1250); 
  /* 도장 */
  g.save(); g.translate(822, 1190); g.rotate(-0.12); g.globalAlpha = 0.92; circ(g, 0, 0, 74); g.strokeStyle = C.red; g.lineWidth = 7; g.stroke(); circ(g, 0, 0, 62); g.lineWidth = 2.5; g.stroke(); g.fillStyle = C.red; g.textAlign = 'center'; g.font = `46px ${SIGN}`; g.fillText('동네', 0, -6); g.fillText('목욕탕', 0, 38); g.restore();
  g.textAlign = 'right'; g.fillStyle = '#4b6072'; g.font = `500 24px ${BODY}`; g.fillText(d.date, 716, 1250);
}
