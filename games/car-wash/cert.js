'use strict';
/* 1080×1350 상장 */
const Cert = (() => {
  const B = '#1168b3', K = '#0f2a38', R = '#d4351f';
  function draw(cv, d) {
    cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'), T = '"Wash Text","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif', N = '"Wash Sign","Noto Sans KR",sans-serif';
    const t = (s, x, y, px, col = K, al = 'center', fam = T, w = 700) => { g.font = `${w} ${px}px ${fam}`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y); };
    /* 위: 반짝이는 차가 선 세차장 */
    const s = Cars.S[d.job.car], k = 1.12, V = { s: k, x: 540 - 380 * k, y: 536 - 404 * k }; g.save(); g.beginPath(); g.rect(0, 0, 1080, 600); g.clip(); Scene.back(g, 1080, 600, V, { sign: false, awning: false }); g.fillStyle = B; g.fillRect(0, 0, 1080, 122); g.fillStyle = R; g.fillRect(0, 122, 1080, 10); t('동네 손세차장', 540, 88, 70, '#fff', 'center', N, 400);
    g.translate(V.x, V.y); g.scale(k, k); Cars.draw(g, d.job.car, d.job.color, true); Scene.spark(g, 640, s.top + 60, 34); Scene.spark(g, 110, s.top + 46, 24); Scene.spark(g, 420, s.top - 8, 18); g.restore();
    /* 아래: 상장 */
    g.fillStyle = '#fff'; g.fillRect(0, 600, 1080, 750); const n = 18, w = 1080 / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff' : B; g.fillRect(i * w, 1318, w, 32); } g.fillStyle = B; g.fillRect(0, 1312, 1080, 6);
    t('상  장', 540, 706, 84, K, 'center', N, 400); t(d.rank, 540, 764, 38, R);
    const line = (d.name || '').trim() || '이름 없는 세차왕'; let px = 60; g.font = `700 ${px}px ${T}`; while (g.measureText(line).width > 800 && px > 28) g.font = `700 ${--px}px ${T}`; t(line, 540, 848, px); g.fillStyle = '#c5d5d5'; g.fillRect(230, 870, 620, 3);
    ['위 사람은 동네 손세차장에서 진흙은 쏘아 내고', '송진은 결 따라 닦고 물기는 한 번에 밀어', '손님 얼굴이 비치도록 광을 냈기에 이 상을 드립니다.'].forEach((q, i) => t(q, 540, 930 + i * 46, 31, '#26404d', 'center', T, 500));
    [['세차한 손님', d.done + '/10'], ['받은 별', d.stars + '/30'], ['무한 세차 최고', d.best ? d.best.toLocaleString('ko-KR') + '원' : '도전 전']].forEach(([a, b], i) => { const x = 210 + i * 330; t(a, x, 1092, 27, '#4b626d', 'center', T, 500); t(b, x, 1142, 46, K, 'center', N, 400); if (i) { g.fillStyle = '#c5d5d5'; g.fillRect(x - 166, 1066, 2, 80); } });
    const D = new Date(); t(`${D.getFullYear()}년 ${D.getMonth() + 1}월 ${D.getDate()}일`, 96, 1252, 30, '#26404d', 'left', T, 500); t('손세차장 사장', 838, 1252, 34, K, 'right');
    g.save(); g.translate(916, 1238); g.rotate(-.1); g.strokeStyle = R; g.lineWidth = 6; g.beginPath(); g.roundRect(-46, -46, 92, 92, 10); g.stroke(); t('광택', 0, -5, 35, R, 'center', N, 400); t('보증', 0, 33, 35, R, 'center', N, 400); g.restore(); return cv;
  }
  const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  async function save(cv) { const b = await blob(cv), a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '손세차장-상장.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return b; }
  return { draw, save };
})();
